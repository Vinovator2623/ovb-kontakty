/* Kontrola aplikace: npm test
   1) soubory pro offline režim sedí  2) všechny obrazovky se vykreslí bez chyby na počítači i mobilu  3) výpočty dávají stejné výsledky jako v testy/vypocty.json
   Když je změna výpočtu záměr: npm run vypocty (přepíše vypocty.json) a rozdíl zkontroluj v porovnání změn. Snímky obrazovek jsou v testy/vystup/. */
const {chromium}=require("playwright"), http=require("http"), fs=require("fs"), path=require("path");
const R=path.resolve(__dirname,".."), VYSTUP=path.join(__dirname,"vystup"), VZOR=path.join(__dirname,"vypocty.json"), ULOZ=process.argv.includes("--uloz");
const OBRAZOVKY=["","lide","lide/seznam","proces","proces/nabor","volani","dokumenty","partneri","partneri/conseq","namitky","navrh","argumenty","argumenty/ja","argumenty/spoluprace","argumenty/produkty/dps","ur","cile","navod","nastaveni","import","mapa","osoba","plan"];
const CAS=new Date("2027-01-15T10:00:00+01:00"); // pevné datum, ať výsledky nezávisí na dni spuštění
let ok=0, bad=0; const T=(n,c,x)=>{ c?ok++:bad++; if(!c) console.log("CHYBA "+n+(x===undefined?"":"\n      "+(typeof x==="string"?x:JSON.stringify(x)))); };
const TYP={html:"text/html",js:"text/javascript",css:"text/css",json:"application/json",svg:"image/svg+xml",png:"image/png",webp:"image/webp"};
const srv=http.createServer((q,r)=>{ let p=decodeURIComponent(new URL(q.url,"http://x").pathname); if(p.endsWith("/")) p+="index.html"; const f=path.join(R,p);
  if(p==="/data/obsah.js"){ r.writeHead(200,{"content-type":TYP.js}); return r.end("window.OBSAH_UPRAVY={};"); } // úpravy ze Správy obsahu výsledky neovlivní
  if(!f.startsWith(R+path.sep)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200,{"content-type":TYP[f.split(".").pop()]||"application/octet-stream"}); r.end(fs.readFileSync(f)); });
function soubory(){ const ix=fs.readFileSync(R+"/index.html","utf8"), sw=fs.readFileSync(R+"/sw.js","utf8"), F=JSON.parse(/const FILES=(\[[\s\S]*?\]);/.exec(sw)[1]);
  const js=[...ix.matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]); T("skripty z index.html jsou v sw.js",js.every(x=>F.includes(x)),js.filter(x=>!F.includes(x)));
  const chybi=F.filter(x=>x!=="./"&&!fs.existsSync(path.join(R,x))); T("soubory ze sw.js existují (jinak se aplikace neaktualizuje)",!chybi.length,chybi); T("číslo cache v sw.js",/const CACHE="ovbk-v\d+"/.test(sw)); }
const hlidej=(p,E)=>{ p.on("pageerror",e=>E.push(e.message+" "+((/\/(js|sprava)\/[\w-]+\.js:\d+/.exec(e.stack||"")||[""])[0]))); p.setDefaultTimeout(10000); };
async function otevri(b,o){ const x=await b.newContext(Object.assign({serviceWorkers:"block",locale:"cs-CZ",timezoneId:"Europe/Prague"},o)); await x.route(u=>u.hostname!=="localhost",r=>r.abort()); const p=await x.newPage(), E=[]; hlidej(p,E); await p.clock.setFixedTime(CAS);
  await p.goto(`http://localhost:${srv.address().port}/index.html?ukazka=1`); await p.waitForFunction(()=>window.UKAZKA_HOTOVA); return [p,E]; }
async function projdi(b,jmeno,okno){ const [p,E]=await otevri(b,{viewport:okno}); const K=await p.evaluate(()=>Object.keys(KALK.calc).map(k=>"kalkulacky/"+k));
  for(const r of [...OBRAZOVKY,...K]){ E.length=0; await p.evaluate(r=>{ location.hash="#/"+(r==="osoba"||r==="plan"?r+"/"+STORE.people()[0].id:r); },r); await p.waitForTimeout(90);
    const s=await p.evaluate(()=>{ const v=document.querySelector("#view"); return {t:v.innerText.trim().length, d:/\bundefined\b|\bNaN\b|\[object Object\]/.exec(v.innerText)?.[0]||"", pres:document.documentElement.scrollWidth-innerWidth}; });
    T(`${jmeno} #/${r}: bez chyby`,!E.length,E.join(" | ")); T(`${jmeno} #/${r}: něco zobrazuje`,s.t>20,s.t); T(`${jmeno} #/${r}: žádné undefined/NaN`,!s.d,s.d); T(`${jmeno} #/${r}: nepřetéká do strany`,s.pres<=1,s.pres+" px");
    if(["","lide","navrh","kalkulacky/hypo","kalkulacky/dps","osoba"].includes(r)) await p.screenshot({path:`${VYSTUP}/${jmeno}-${(r||"prehled").replace("/","-")}.png`}); }
  await p.close(); }
// Karta každého ukázkového člověka na mobilu, i když má telefon širší písmo
async function karty(b){ const [p,E]=await otevri(b,{viewport:{width:390,height:844}}); for(const css of ["","*{letter-spacing:.05em!important}"]){ if(css) await p.addStyleTag({content:css});
    const siroke=await p.evaluate(async()=>{ const o=[]; for(const q of STORE.people()){ location.hash="#/osoba/"+q.id; await new Promise(r=>setTimeout(r,60)); const x=document.documentElement.scrollWidth-innerWidth; if(x>1) o.push(D.fullName(q)+" o "+x+" px"); } return o; });
    T("karty všech lidí se vejdou na mobil"+(css?" (širší písmo)":""),!siroke.length,siroke.join(", ")); }
  T("karty všech lidí bez chyby",!E.length,E.join(" | ")); await p.close(); }
async function vypocty(b){ const [p,E]=await otevri(b,{}); const V=await p.evaluate(()=>{ const o={}, cisty=x=>{ const d=document.createElement("div"); d.innerHTML=String(x).replace(/<(style|script|svg|button)[\s\S]*?<\/\1>/g," ").replace(/<\/(p|div|tr|h\d|li|label|td|th|span)>/g,"$& "); d.querySelectorAll("select").forEach(s=>s.replaceWith("["+(s.selectedOptions[0]||{textContent:""}).textContent+"]")); d.querySelectorAll("input").forEach(i=>i.replaceWith("["+i.getAttribute("value")+"]")); return d.textContent.replace(/\s+/g," ").trim(); };
    for(const k of Object.keys(KALK.calc)) o["kalkulačka "+k]=cisty(KALK.calc[k]());
    o["státní příspěvek DPS podle vkladu"]=[0,300,499,500,1000,1700,3000].map(x=>x+" → "+PLAN.stateDps(x)).join(", ");
    for(const [y,g,i,d] of [[1965,35000,38,2],[1980,50000,40,2],[1995,90000,42,0]]) o[`důchod: ročník ${y}, hrubá ${g}, pojištění ${i} let, děti ${d}`]=JSON.stringify(PLAN.pension({birthYear:y,gross:g,insYears:i,kids:d}));
    let n=0; const uid=D.uid; D.uid=()=>"u"+(++n); for(const [jm,rok] of [["mladý klient",2002],["starší klient",1980]]){ const P=PLAN.blank({firstName:"Jan",lastName:"Zkušební",birthDate:rok+"-05-05"}), c=P.people[0]; Object.assign(c,{net:35000,gross:45000,insYears:5,want:30000}); P.people.push(Object.assign({},c,{id:"dite",kind:"child",name:"Dítě",birthYear:2015})); P.debts=[{n:"Hypotéka",v:2000000}]; P.risks={[c.id]:{death:1e6,inv:2e6,pn:500}};
      ["dps","dip","zivot","ss","invest","rezerva"].forEach((kind,j)=>P.products.push({id:"p"+j,kind,partner:Object.keys(FPTPL.partners)[j],who:c.id,title:kind,monthly:1700,monthlyPlus:"",employer:500,lump:0,years:20,rate:6,strategy:"",wish:"",goal:"duchod",params:"",why:"",note:"",partnerName:""})); o["finanční plán: "+jm]=cisty(new DOMParser().parseFromString(PLAN.docHtml(P,{}),"text/html").body.innerHTML); } D.uid=uid; return o; });
  // Lepší penzijko: vyšší příspěvek podle věku
  await p.evaluate(()=>location.hash="#/kalkulacky/dps"); for(const [vek,vklad] of [[10,100],[17,500],[22,1000],[29,1700],[30,1700],[45,3000]]){ await p.fill('[data-k="d_a"]',String(vek)); await p.fill('[data-k="d_o"]',String(vklad)); await p.evaluate(()=>document.activeElement.blur()); V[`DPS: věk ${vek}, vklad ${vklad}`]=await p.evaluate(()=>{ const d=document.createElement("div"); d.innerHTML=KALK.calc.dps().replace(/<(script|svg|button)[\s\S]*?<\/\1>/g," ").replace(/<\/(p|div|tr|td|th|span|b)>/g,"$& "); return d.textContent.replace(/\s+/g," ").trim(); }); }
  T("výpočty bez chyby",!E.length,E.join(" | ")); await p.close();
  if(ULOZ){ fs.writeFileSync(VZOR,JSON.stringify(V,null,1)+"\n"); console.log("Uloženo "+Object.keys(V).length+" výpočtů do testy/vypocty.json"); return; }
  const Z=JSON.parse(fs.readFileSync(VZOR,"utf8")); for(const k of new Set([...Object.keys(Z),...Object.keys(V)])){ const a=Z[k], c=V[k]; let i=0; while(a&&c&&i<a.length&&a[i]===c[i]) i++; T("výsledek se změnil: "+k,a===c, a&&c? `bylo:  …${a.slice(Math.max(0,i-60),i+80)}\n      je:    …${c.slice(Math.max(0,i-60),i+80)}` : a?"chybí":"nový výpočet, spusť npm run vypocty"); } }
(async()=>{ fs.rmSync(VYSTUP,{recursive:true,force:true}); fs.mkdirSync(VYSTUP,{recursive:true}); await new Promise(r=>srv.listen(0,r)); soubory(); const b=await chromium.launch();
  await Promise.all([vypocty(b), ...(ULOZ?[]:[projdi(b,"pocitac",{width:1280,height:800}), projdi(b,"mobil",{width:390,height:844}), karty(b)])]);
  await b.close(); srv.close(); console.log(`Aplikace: ${ok} v pořádku, ${bad} chyb`); process.exit(bad?1:0); })().catch(e=>{ console.log("PÁD "+e.message); process.exit(1); });
