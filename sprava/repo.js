/* Správa obsahu: čtení a zápis do repozitáře na GitHubu, přihlášení a šifrování.
   Záměrně nepoužívá kód aplikace (store.js, team.js, admin.js), aby šla starší verze vrátit i s rozbitou aplikací.
   Formáty jsou s aplikací společné: data v zařízení viz js/store.js, docs/enc/ viz js/team.js a js/admin.js.
   Historie obsahu: docs/enc/verze/<id>.bin + index.bin, šifrované klíčem verKey z admin.bin (čtou ji jen správci). */
(function(){
const REPO="Vinovator2623/ovb-kontakty", BR="main", OBSAH="data/obsah.js", ENC="docs/enc/", VERZE=ENC+"verze/", MAX_HISTORIE=40;
let token="", kek=null;
const te=new TextEncoder(), td=new TextDecoder();
const hex=s=>new Uint8Array((s.match(/../g)||[]).map(x=>parseInt(x,16))), tohex=u=>[...new Uint8Array(u)].map(b=>b.toString(16).padStart(2,"0")).join("");
const b64=u=>{ let s=""; const a=new Uint8Array(u); for(let i=0;i<a.length;i+=0x8000) s+=String.fromCharCode.apply(null,a.subarray(i,i+0x8000)); return btoa(s); };
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const rand=n=>crypto.getRandomValues(new Uint8Array(n));
const aes=(raw,use)=>crypto.subtle.importKey("raw",raw,"AES-GCM",false,[use]);
async function dec(raw,buf){ const u=new Uint8Array(buf); return new Uint8Array(await crypto.subtle.decrypt({name:"AES-GCM",iv:u.slice(0,12)}, await aes(raw,"decrypt"), u.slice(12))); }
async function enc(raw,data){ const iv=rand(12), ct=await crypto.subtle.encrypt({name:"AES-GCM",iv}, await aes(raw,"encrypt"), data), o=new Uint8Array(12+ct.byteLength); o.set(iv); o.set(new Uint8Array(ct),12); return o; }
const decJson=async(raw,buf)=>JSON.parse(td.decode(await dec(raw,buf))), encJson=(raw,o)=>enc(raw,te.encode(JSON.stringify(o)));
async function pbkdf2(txt,salt,iterations){ const k=await crypto.subtle.importKey("raw",te.encode(txt),"PBKDF2",false,["deriveBits"]); return new Uint8Array(await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt,iterations},k,256)); }
async function tagOf(raw){ const t=te.encode("OVBK-TAG"), u=new Uint8Array(t.length+32); u.set(t); u.set(raw,t.length); return tohex(await crypto.subtle.digest("SHA-256",u)).slice(0,16); }
const chyba=(m,k)=>Object.assign(new Error(m),{kod:k});

/* ---- GitHub ---- */
async function gh(path, opt, raw){
  let r; try{ r=await fetch("https://api.github.com/repos/"+REPO+path, Object.assign({cache:"no-store"}, opt, {headers:{Authorization:"Bearer "+token, Accept: raw?"application/vnd.github.raw+json":"application/vnd.github+json", "X-GitHub-Api-Version":"2022-11-28"}})); }
  catch(e){ throw chyba("GitHub neodpovídá. Zkontroluj připojení k internetu.","sit"); }
  if(!r.ok){ let m=""; try{ m=(await r.json()).message||""; }catch(e){}
    throw Object.assign(chyba(r.status===401?"Token je neplatný nebo vypršel. Vytvoř nový ve Správě týmu → Nastavení.": r.status===403||(r.status===404&&opt)?"Token nemá právo zápisu do repozitáře (Contents: Read and write).":"GitHub: "+r.status+" "+m),{status:r.status}); }
  return raw? r.arrayBuffer() : r.json();
}
const post=(path,o,method)=>gh(path,{method:method||"POST",body:JSON.stringify(o)});
const raw=(p,ref)=>gh(`/contents/${p}?ref=${ref}`,null,true), text=async(p,ref)=>td.decode(await raw(p,ref));
const hlava=async()=>{ const sha=(await gh(`/git/ref/heads/${BR}`)).object.sha; return {sha, tree:(await gh(`/git/commits/${sha}`)).tree.sha}; };
const blob=async data=>(await post("/git/blobs", typeof data==="string"? {content:data,encoding:"utf-8"} : {content:b64(data),encoding:"base64"})).sha;
// Zapíše vše jedním commitem. Vrací false, když mezitím přibyl jiný commit (třeba kurzy) a je potřeba zkusit to znovu.
async function commit(h, tree, message, base_tree){
  const t=await post("/git/trees",{base_tree:base_tree||h.tree, tree}), c=await post("/git/commits",{message, tree:t.sha, parents:[h.sha]});
  try{ await post(`/git/refs/heads/${BR}`,{sha:c.sha},"PATCH"); return c.sha; }catch(e){ if(e.status===422||e.status===409) return false; throw e; }
}
async function opakuj(f){ for(let i=0;i<4;i++){ const r=await f(); if(r) return r; } throw chyba("Zápis se nepovedl, na GitHubu se zrovna něco mění. Zkus to za chvíli."); }
const zaznam=(path,sha)=>({path, mode:"100644", type:"blob", sha});

/* ---- přihlášení ---- */
const LS=k=>{ try{ return localStorage.getItem(k); }catch(e){ return null; } };
function idbGet(k){ return new Promise((res,rej)=>{ const r=indexedDB.open("ovbk",1); r.onupgradeneeded=()=>r.result.createObjectStore("kv"); r.onerror=()=>rej(r.error);
  r.onsuccess=()=>{ const q=r.result.transaction("kv","readonly").objectStore("kv").get(k); q.onsuccess=()=>{ r.result.close(); res(q.result); }; q.onerror=()=>rej(q.error); }; }); }
const maPin=()=>{ try{ return !!JSON.parse(LS("ovbk.meta.v1")||"null").salt; }catch(e){ return false; } };
// PIN aplikace: z jejích dat v tomhle zařízení se vezme jen GitHub token a osobní klíč
async function pin(p){
  const salt=unb64(JSON.parse(LS("ovbk.meta.v1")).salt), data=(await idbGet("ovbk.data.v1").catch(()=>null)) || LS("ovbk.data.v1"); if(!data) throw chyba("V tomhle prohlížeči nejsou data aplikace. Použij kód a token.","data");
  const {iv,ct}=JSON.parse(data), k=await pbkdf2(p,salt,200000); let st;
  try{ st=JSON.parse(td.decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:unb64(iv)}, await aes(k,"decrypt"), unb64(ct)))); }catch(e){ throw chyba("Nesprávný PIN","pin"); }
  const s=st.settings||{}; token=(s.admin&&s.admin.token)||""; const kk=(s.teamAccess&&s.teamAccess.kek)||LS("ovbk.teamkek");
  if(!token) throw chyba("V aplikaci není uložený GitHub token. Vlož ho ve Správě týmu → Nastavení, nebo použij kód a token.","token");
  if(!kk) throw chyba("V aplikaci chybí tvůj osobní přístup. Použij kód a token.","kek"); kek=unb64(kk);
}
async function kod(code, tok){
  token=tok.trim(); const h=await hlava(), m=JSON.parse(await text(ENC+"meta.json",h.sha));
  kek=await pbkdf2(code.toUpperCase().replace(/[^A-Z0-9]/g,""), hex(m.salt), m.iter);
}
/* ---- týmový obsah ---- */
async function klice(sha){
  const m=JSON.parse(await text(ENC+"meta.json",sha)), t=await tagOf(kek), u=(m.users||[]).find(x=>x.t===t), a=(m.admins||[]).find(x=>x.t===t);
  if(!u) throw chyba("Osobní kód nepatří žádnému aktivnímu uživateli.","kod"); if(!a) throw chyba("Správu obsahu může používat jen správce.","kod");
  const kc=await dec(kek,hex(u.w)), ka=await dec(kek,hex(a.w));
  return {kc, ka, content:await decJson(kc, await raw(ENC+"content.bin",sha)), adm:await decJson(ka, await raw(ENC+"admin.bin",sha))};
}
const tymZ=c=>({objections:c.objections||[], docs:c.docs||[]});
const ctiUpravy=s=>{ const m=/window\.OBSAH_UPRAVY=([\s\S]*?);\s*$/.exec(s); if(!m) throw chyba("Soubor data/obsah.js má nečekaný tvar."); return JSON.parse(m[1]); };
const pisUpravy=u=>`/* Úpravy ze Správy obsahu. Ručně neměň, soubor přepisuje program (sprava/). */\nwindow.OBSAH_UPRAVY=${JSON.stringify(u,null,1)};\n`;
const chybi=e=>{ if(e.status===404) return null; throw e; };
const historie=async(K,sha)=>{ if(!K.adm.verKey) return []; const b=await raw(VERZE+"index.bin",sha).catch(chybi); return b? decJson(unb64(K.adm.verKey), b) : []; };
async function nacti(){
  const h=await hlava(), [o,v,K]=await Promise.all([text(OBSAH,h.sha).catch(chybi), text("js/version.js",h.sha), klice(h.sha)]);
  return {upravy:o? ctiUpravy(o) : {}, bezObsahu:!o, tym:tymZ(K.content), verze:verzeZ(v), historie:await historie(K,h.sha)};
}
async function starsi(id){ const h=await hlava(), K=await klice(h.sha); return decJson(unb64(K.adm.verKey), await raw(VERZE+id+".bin",h.sha)); }

/* ---- vydání ---- */
const verzeZ=s=>{ const m=/const CHANGES=\[\s*\{v:"([\d.]+)"/.exec(s); if(!m) throw chyba("V js/version.js nejde najít číslo verze. Opravit to musí programátor."); return m[1]; };
const dalsi=v=>{ const p=v.split(".").map(Number); while(p.length<3) p.push(0); p[2]++; return p.join("."); };
const datum=()=>{ const d=new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); };
const zvysCache=(sw,min)=>{ let ok=false; const r=sw.replace(/const CACHE="ovbk-v(\d+)"/,(_,n)=>{ ok=true; return `const CACHE="ovbk-v${Math.max(+n,min||0)+1}"`; }); if(!ok) throw chyba("V sw.js nejde najít číslo mezipaměti. Opravit to musí programátor."); return r; };
const cisloCache=sw=>+((/const CACHE="ovbk-v(\d+)"/.exec(sw)||[])[1]||0);
const stejne=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const noveId=()=>new Date().toISOString().replace(/\D/g,"").slice(0,14)+tohex(rand(2));
/* zaklad = stav načtený na začátku. Když ho mezitím změnil někdo jiný, nic se nepřepíše. novinky = řádky do „Co je nového“ (veřejné). */
async function vydej({zaklad, upravy, tym, soubory, novinky, postup}){
  const hotove=new Map(); // nahrané dokumenty: při opakování se neposílají znovu
  return opakuj(async()=>{
    postup("Kontroluji, co je teď zveřejněné…");
    const h=await hlava(), [o,ver,sw,K]=await Promise.all([text(OBSAH,h.sha).catch(chybi), text("js/version.js",h.sha), text("sw.js",h.sha), klice(h.sha)]);
    if(!stejne(o? ctiUpravy(o) : {}, zaklad.upravy) || !stejne(tymZ(K.content), zaklad.tym)) throw chyba("Obsah mezitím změnil někdo jiný (nebo ty na jiném zařízení). Nic jsem nepřepsal. Načti stránku znovu a úpravy zopakuj.","konflikt");
    const fk=unb64(K.content.fk), tree=[], docs=tym.docs.map(x=>Object.assign({},x));
    let i=0; for(const s of soubory){ i++;
      if(!hotove.has(s)){ postup(`Šifruji a nahrávám dokument ${i} z ${soubory.length}…`); const c=new Uint8Array(32+s.data.length); c.set(fk); c.set(s.data,32); const fid=tohex(await crypto.subtle.digest("SHA-256",c)).slice(0,16); hotove.set(s,{fid, sha:await blob(await enc(fk,s.data))}); }
      const x=hotove.get(s), d=docs.find(d=>d.id===s.doc); if(!d) continue; d[s.pole]=x.fid; tree.push(zaznam(ENC+x.fid+".bin", x.sha)); }
    if(docs.some(d=>!d.orig)) throw chyba("U některého dokumentu chybí soubor.");
    const T={objections:tym.objections, docs}, v=dalsi(verzeZ(ver)), dnes=datum();
    postup("Ukládám novou verzi…");
    const zapis=async(p,data)=>tree.push(zaznam(p, await blob(data)));
    await zapis(OBSAH, pisUpravy(upravy));
    if(!stejne(T,tymZ(K.content))) await zapis(ENC+"content.bin", await encJson(K.kc, Object.assign({},K.content,T)));
    const nv=ver.replace(/const CHANGES=\[\n?/, m=>m.trimEnd()+`\n  {v:${JSON.stringify(v)}, date:${JSON.stringify(dnes)}, items:${JSON.stringify(novinky)}},\n`);
    if(verzeZ(nv)!==v) throw chyba("Záznam o verzi se nepovedlo vložit."); new Function(nv); // jen kontrola zápisu, nespouští se
    await zapis("js/version.js", nv); await zapis("sw.js", zvysCache(sw));
    // historie
    const prvni=!K.adm.verKey; if(prvni){ K.adm.verKey=b64(rand(32)); await zapis(ENC+"admin.bin", await encJson(K.ka,K.adm)); }
    const vk=unb64(K.adm.verKey); let ix=prvni? [] : await historie(K,h.sha);
    const snimek=async(z,data)=>{ await zapis(VERZE+z.id+".bin", await encJson(vk,data)); ix.unshift(z); };
    if(prvni) await snimek({id:noveId()+"0", date:dnes, v:verzeZ(ver), pozn:["Stav před první úpravou ve Správě obsahu"]}, {upravy:zaklad.upravy, tym:zaklad.tym});
    await snimek({id:noveId()+"1", date:dnes, v, pozn:novinky}, {upravy, tym:T});
    ix.slice(MAX_HISTORIE).forEach(z=>tree.push({path:VERZE+z.id+".bin",mode:"100644",type:"blob",sha:null})); ix=ix.slice(0,MAX_HISTORIE);
    await zapis(VERZE+"index.bin", await encJson(vk,ix));
    postup("Zveřejňuji…");
    return await commit(h, tree, `Správa obsahu: verze ${v}`) && {v, historie:ix, upravy, tym:T};
  });
}
/* ---- nouzový návrat celé aplikace ---- */
const verzeAplikace=async()=>(await gh(`/commits?sha=${BR}&path=js/version.js&per_page=20`)).map(c=>({sha:c.sha, date:c.commit.committer.date, text:c.commit.message.split("\n")[0]}));
// Kód se vrátí na vybraný commit. Obsah, data, přístupy týmu, automatická úloha a tahle Správa zůstanou, jak jsou teď.
async function vratAplikaci(sha){
  return opakuj(async()=>{
    const h=await hlava(), cil=(await gh(`/git/commits/${sha}`)).tree.sha, [ted,stare,tedJs]=await Promise.all([gh(`/git/trees/${h.tree}`), gh(`/git/trees/${cil}?recursive=1`), gh(`/git/trees/${h.tree}?recursive=1`)]);
    const tree=ted.tree.filter(x=>["data","docs","sprava",".github"].includes(x.path)).map(({path,mode,type,sha})=>({path,mode,type,sha}));
    ["js/obsah-vychozi.js","js/obsah.js"].forEach(p=>{ const x=tedJs.tree.find(z=>z.path===p); if(x && !stare.tree.some(z=>z.path===p)) tree.push(zaznam(p,x.sha)); }); // starší verze je neměla, Správa je potřebuje
    tree.push(zaznam("sw.js", await blob(zvysCache(await text("sw.js",sha), cisloCache(await text("sw.js",h.sha))))));
    return commit(h, tree, `Návrat aplikace ke stavu ${sha.slice(0,7)}`, cil);
  });
}
async function dokument(fid){ const h=await hlava(), K=await klice(h.sha); return dec(unb64(K.content.fk), await raw(ENC+fid+".bin",h.sha)); }
window.REPO_API={maPin, pin, kod, nacti, starsi, vydej, verzeAplikace, vratAplikaci, dokument, dalsi};
})();
