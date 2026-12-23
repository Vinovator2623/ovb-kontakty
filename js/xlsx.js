/* Čtení tabulek (.xlsx, .xlsm, .csv, .txt) přímo v zařízení, bez cizích knihoven a bez odesílání kamkoliv.
   XL.read(soubor) → [{name, rows:[[text,…],…]}]; data vrací jako RRRR-MM-DD, čísla bez exponentu. */
(function(){
const MAX_ROWS=20000, MAX_COLS=200, MAX_BYTES=120e6;
const fail=m=>{ throw new Error(m); };

/* ---- ZIP ---- */
async function inflate(u8){
  if(typeof DecompressionStream==="undefined") fail("Tenhle prohlížeč neumí Excel otevřít. Aktualizuj ho, nebo tabulku ulož jako CSV UTF-8.");
  return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
}
function unzip(buf){
  const u=new Uint8Array(buf), d=new DataView(buf), files={};
  let e=-1; for(let i=u.length-22;i>=Math.max(0,u.length-65600);i--) if(d.getUint32(i,true)===0x06054b50){ e=i; break; }
  if(e<0) fail("Soubor je poškozený, nejde ho otevřít.");
  let p=d.getUint32(e+16,true); const n=d.getUint16(e+10,true);
  for(let i=0;i<n && p+46<=u.length && d.getUint32(p,true)===0x02014b50;i++){
    const nl=d.getUint16(p+28,true), name=new TextDecoder().decode(u.subarray(p+46,p+46+nl));
    files[name.replace(/^\//,"").toLowerCase()]={m:d.getUint16(p+10,true), c:d.getUint32(p+20,true), size:d.getUint32(p+24,true), o:d.getUint32(p+42,true)};
    p+=46+nl+d.getUint16(p+30,true)+d.getUint16(p+32,true);
  }
  return async name=>{
    const f=files[name.toLowerCase()]; if(!f) return null;
    if(f.size>MAX_BYTES) fail("Tabulka je příliš velká.");
    const s=f.o+30+d.getUint16(f.o+26,true)+d.getUint16(f.o+28,true), raw=u.subarray(s,s+f.c);
    const x=new DOMParser().parseFromString(new TextDecoder().decode(f.m===0? raw : await inflate(raw)),"application/xml");
    if(x.getElementsByTagName("parsererror").length) fail("Soubor je poškozený, nejde ho přečíst.");
    return x;
  };
}

/* ---- XLSX ---- */
const els=(n,t)=>[...n.getElementsByTagNameNS("*",t)];
const colNo=ref=>{ let n=0; for(const c of ref){ const k=c.charCodeAt(0); if(k<65||k>90) break; n=n*26+k-64; } return n-1; };
const numText=v=>{ const n=Number(v); if(!isFinite(n)) return String(v); return Number.isInteger(n)&&Math.abs(n)<1e21? n.toFixed(0) : String(+n.toPrecision(15)); };
const textOf=n=>els(n,"t").filter(t=>t.parentNode.localName!=="rPh").map(t=>t.textContent).join("");
const isDateFmt=(id,code)=> (id>=14&&id<=17)||id===22||(id>=27&&id<=36)||(id>=50&&id<=58) || (!!code && /[dy]/i.test(code.replace(/"[^"]*"|\\.|\[[^\]]*\]/g,"")));
function serialDate(v,d1904){
  const n=Math.floor(Number(v)); if(!(n>0&&n<2958466)) return "";
  return new Date(Date.UTC(1899,11,30)+(n+(d1904?1462:(n<60?1:0)))*864e5).toISOString().slice(0,10);
}
async function readXlsx(buf){
  const get=unzip(buf), wb=await get("xl/workbook.xml"); if(!wb) fail("Tohle není tabulka Excelu (.xlsx).");
  const rel={}; els(await get("xl/_rels/workbook.xml.rels")||wb,"Relationship").forEach(r=>rel[r.getAttribute("Id")]=r.getAttribute("Target"));
  const sst=await get("xl/sharedStrings.xml"), strs=sst? els(sst,"si").map(textOf) : [];
  const sty=await get("xl/styles.xml"), codes={}; let dateXf=[];
  if(sty){ els(sty,"numFmt").forEach(f=>codes[f.getAttribute("numFmtId")]=f.getAttribute("formatCode"));
    const xfs=els(sty,"cellXfs")[0]; if(xfs) dateXf=els(xfs,"xf").map(x=>{ const id=+x.getAttribute("numFmtId")||0; return isDateFmt(id,codes[id]); }); }
  const pr=els(wb,"workbookPr")[0], d1904=!!pr && /^(1|true)$/.test(pr.getAttribute("date1904")||"");
  const out=[];
  for(const s of els(wb,"sheet")){
    if(/hidden/i.test(s.getAttribute("state")||"")) continue;
    const id=[...s.attributes].find(a=>a.localName==="id"&&a.name!=="sheetId"), t=id&&rel[id.value]; if(!t) continue;
    const x=await get(t.startsWith("/")? t.slice(1) : "xl/"+t.replace(/^\.\//,"")); if(!x) continue;
    const rows=[];
    for(const r of els(x,"row")){
      if(rows.length>=MAX_ROWS) break;
      const row=[]; let j=-1;
      for(const c of els(r,"c")){
        const ref=c.getAttribute("r"); j= ref? colNo(ref) : j+1; if(j>=MAX_COLS) continue;
        const ty=c.getAttribute("t")||"n", ve=els(c,"v")[0], v=ve? ve.textContent : "";
        let val="";
        if(ty==="s") val=strs[+v]||"";
        else if(ty==="inlineStr") val=textOf(c);
        else if(ty==="b") val=v==="1"?"ano":"ne";
        else if(ty==="e") val="";
        else if(ty==="d") val=v.slice(0,10);
        else if(ty==="str") val=v;
        else if(v!=="") val= dateXf[+c.getAttribute("s")||0]? (serialDate(v,d1904)||numText(v)) : numText(v);
        row[j]=val.replace(/\u00a0/g," ").trim();
      }
      rows.push(Array.from(row,z=>z||""));
    }
    out.push({name:s.getAttribute("name")||"List", rows});
  }
  return out;
}

/* ---- CSV ---- */
function decode(buf){
  const u=new Uint8Array(buf);
  if(u[0]===0xFF&&u[1]===0xFE) return new TextDecoder("utf-16le").decode(u);
  if(u[0]===0xFE&&u[1]===0xFF) return new TextDecoder("utf-16be").decode(u);
  try{ return new TextDecoder("utf-8",{fatal:true}).decode(u); }catch(e){ return new TextDecoder("windows-1250").decode(u); } // starší český Excel
}
function parseCSV(text){
  text=text.replace(/^\ufeff/,""); let delim="";
  const sep=text.match(/^sep=(.)\r?\n/i); if(sep){ delim=sep[1]; text=text.slice(sep[0].length); }
  if(!delim){ const first=(text.split(/\r?\n/).find(l=>l.trim())||"").replace(/"[^"]*"/g,""); delim=[";","\t",",","|"].map(d=>[d,first.split(d).length]).sort((a,b)=>b[1]-a[1])[0][0]; }
  const rows=[]; let row=[], f="", q=false; const cell=()=>{ row.push(f.replace(/\u00a0/g," ").trim()); f=""; };
  for(let i=0;i<text.length;i++){ const c=text[i];
    if(q){ if(c==='"'){ if(text[i+1]==='"'){ f+='"'; i++; } else q=false; } else f+=c; }
    else if(c==='"' && !f.trim()) { q=true; f=""; }
    else if(c===delim) cell();
    else if(c==="\n"||c==="\r"){ if(c==="\r"&&text[i+1]==="\n") i++; cell(); rows.push(row); row=[]; if(rows.length>=MAX_ROWS) return rows; }
    else f+=c; }
  if(f||row.length){ cell(); rows.push(row); }
  return rows;
}

async function read(file){
  const buf=await file.arrayBuffer(), u=new Uint8Array(buf);
  let sheets;
  if(u[0]===0x50&&u[1]===0x4B) sheets=await readXlsx(buf);
  else if(u[0]===0xD0&&u[1]===0xCF) fail("Soubor je ve starém formátu .xls, nebo je chráněný heslem. V Excelu ho otevři a dej Uložit jako → Sešit Excelu (.xlsx) bez hesla.");
  else if(/\.(csv|txt|tsv)$/i.test(file.name)) sheets=[{name:file.name, rows:parseCSV(decode(buf))}];
  else fail("Tenhle typ souboru neumím. Vyber Excel (.xlsx) nebo CSV.");
  sheets=sheets.filter(s=>s.rows.some(r=>r.some(Boolean)));
  if(!sheets.length) fail("V souboru nejsou žádná data.");
  return sheets;
}
window.XL={ read, parseCSV, decode };
})();
