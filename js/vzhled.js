/* Úpravy vzhledu ze Správy obsahu (OBSAH.vzhled): barvy, rámečky, texty, obrázky, ikony, skrývání, pořadí a vlastní karty.
   Kód obrazovek se nemění. Po každém vykreslení se úpravy přiloží na hotovou stránku; prvek, který už neexistuje, se přeskočí.

   vzhled = { celek:{sv:{ovb,accent,bg,card,text}, tm:{…}, r, pismo, nazev, logo},
              prvky:[{r:obrazovka|"*", k:kořen, m:nadpis okna, c:cesta, vsude, n:popis, styl:{…}, sv:{bg,fg,bc}, tm:{…}, skryt, text:{z,na}, ikona, img, foto}],
              karty:[{id, r, za:klíč sourozence|"", nadpis, text, img, odkaz, tlac}],
              poradi:[{r, k, c:cesta k rodiči, po:[kroky dětí]}], home:{main:[…], side:[…]} }
   cesta = kroky od kořene (KOREN). Krok {s:"section.card", t:"Odkazy", n:0}: značka s třídami, nadpis uvnitř, pořadí mezi stejnými ("*" = všechny). */
(function(){
const KOREN={view:"#view",nav:"#nav",modal:"#modalCard",shell:"#shell"}, STAVY=new Set(["on","active","hidden","fxin","drop","sel","open","vz-karta","vzS","vzH"]);
const HEX=/^#[0-9a-f]{6}$/i, OBR=/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/, ODKAZ=/^(https:\/\/|mailto:|tel:|#\/)\S+$/i;
const PISMA={"":"", patkove:'Georgia,"Times New Roman",serif', playfair:'"Playfair Display",Georgia,serif', kulate:'ui-rounded,"SF Pro Rounded","Arial Rounded MT Bold",system-ui,sans-serif', uzke:'"Arial Narrow","Roboto Condensed",Arial,sans-serif'};
const STINY={zadny:"none",jemny:"0 2px 8px rgba(15,42,74,.14)",vyrazny:"0 14px 34px -8px rgba(15,42,74,.45)"}, CARY=["solid","dashed","dotted","double"], ZAR=["left","center","right"];
let V={}, css=null, hlidac=null, texty=new WeakMap(), mista=new WeakMap(), nadpisy=new WeakMap();
const $=s=>document.querySelector(s), cis=(v,a,b)=>typeof v==="number"&&Number.isFinite(v)? Math.min(b,Math.max(a,v)) : null;
const trasa=()=>{ const p=location.hash.replace(/^#\/?/,"").split("/"); const r=p[0]||"home"; return ["kalkulacky","partneri","nastaveni","proces"].includes(r)&&p[1]? r+"/"+p[1] : r; }; // bez ID osob

/* ---- adresa prvku ---- */
const pevny=e=>e.id&&!/\d{3}|^fx|^c?tmp/.test(e.id)? "#"+e.id : e.dataset.karta? `[data-karta="${e.dataset.karta}"]` : e.dataset.blk? `[data-blk="${e.dataset.blk}"]` : e.dataset.nav? `[data-nav="${e.dataset.nav}"]` : e.dataset.kc? `[data-kc="${e.dataset.kc}"]` : "";
const tvar=e=>e.tagName.toLowerCase()+[...e.classList].filter(c=>!STAVY.has(c)&&/^[a-z][\w-]*$/i.test(c)).map(c=>"."+c).join("");
const cisty=e=>(nadpisy.get(e)||e.textContent||"").replace(/\s+/g," ").trim();
function nadpis(e){ if(/^(H[1-3]|SUMMARY|A|BUTTON|LABEL|TH)$/.test(e.tagName)) return cisty(e).slice(0,80); const h=e.querySelector("h1,h2,h3,summary"); return h? cisty(h).slice(0,80) : ""; }
const sourozenci=e=>[...e.parentElement.children].sort((a,b)=>(mista.get(a)??1e6)-(mista.get(b)??1e6)); // pořadí před přesunutím
function krok(e, staticky){ const p=pevny(e); if(p) return {s:p}; const s=tvar(e), st=sourozenci(e).filter(x=>!pevny(x)&&tvar(x)===s), t=nadpis(e), k={s};
  if(t && staticky(t) && st.filter(x=>nadpis(x)===t).length===1){ if(st.length>1) k.t=t; } else k.n=Math.max(0,st.indexOf(e)); if(st.length===1) delete k.n; return k; }
function cesta(e, staticky){ const c=[]; let x=e; while(x){ const K=Object.keys(KOREN).find(k=>$(KOREN[k])===x); if(K) return {k:K,c}; c.unshift(krok(x,staticky||(()=>false))); x=x.parentElement; } return null; }
function sedi(rodic, k){ const d=[...rodic.children]; if(/^[#[]/.test(k.s)) return d.filter(x=>pevny(x)===k.s);
  let L=d.filter(x=>!pevny(x)&&tvar(x)===k.s); if(k.t) return L.filter(x=>nadpis(x)===k.t).slice(0,1); if(k.n==="*") return L;
  L=L.sort((a,b)=>(mista.get(a)??1e6)-(mista.get(b)??1e6)); return L.slice(k.n||0,(k.n||0)+1); }
function najdi(p){ if(p.r!=="*" && p.r!==trasa()) return [];
  if(p.vsude) return ["#shell","#modalCard"].flatMap(s=>{ const k=$(s); return k? [...k.getElementsByTagName(p.c[0].s.split(".")[0])].filter(x=>tvar(x)===p.c[0].s) : []; });
  const K=$(KOREN[p.k||"view"]); if(p.k==="modal" && (!p.m || !K || nadpis(K)!==p.m)) return []; let L=K?[K]:[]; for(const k of p.c||[]) L=L.flatMap(x=>sedi(x,k)); return L; }

/* ---- styly ---- */
function deklarace(p){ const s=p.styl||{}, o=[]; let v;
  if((v=cis(s.bw,0,20))!=null) o.push(`border-width:${v}px`,`border-style:${v?(CARY.includes(s.bs)?s.bs:"solid"):"none"}`); else if(CARY.includes(s.bs)) o.push("border-style:"+s.bs);
  if((v=cis(s.r,0,60))!=null) o.push(`border-radius:${v}px`); if((v=cis(s.fs,9,60))!=null) o.push(`font-size:${v}px`); if((v=cis(s.pad,0,60))!=null) o.push(`padding:${v}px`);
  if((v=cis(s.op,10,100))!=null) o.push(`opacity:${v/100}`); if((v=cis(s.w,10,1200))!=null) o.push(`width:${v}px`,"max-width:100%"); if((v=cis(s.h,10,1200))!=null) o.push(`height:${v}px`,"max-height:none");
  if(typeof s.b==="boolean") o.push("font-weight:"+(s.b?700:400)); if(typeof s.i==="boolean") o.push("font-style:"+(s.i?"italic":"normal")); if(ZAR.includes(s.al)) o.push("text-align:"+s.al);
  if(Object.hasOwn(STINY,s.st||"-")) o.push("box-shadow:"+STINY[s.st]); if(PISMA[s.ff]) o.push("font-family:"+PISMA[s.ff]);
  if(OBR.test(p.foto||"")) o.push(`background-image:url("${p.foto}")`,"background-size:cover","background-position:center"); return o; }
const barvy=(b,foto)=>{ b=b||{}; const o=[]; if(HEX.test(b.bg||"")) o.push("background-color:"+b.bg, ...(foto?[]:["background-image:none"])); if(HEX.test(b.fg||"")) o.push("color:"+b.fg); if(HEX.test(b.bc||"")) o.push("border-color:"+b.bc); return o; };
const dul=L=>L.map(x=>x+"!important").join(";");
const TM=':root[data-theme="dark"]';
// "auto" = podle zařízení: světlá i tmavá sada se zapíše dvakrát
const rezim=(sel,sv,tm)=>(sv.length?`:root[data-theme="light"] ${sel}{${dul(sv)}}@media not all and (prefers-color-scheme:dark){:root[data-theme="auto"] ${sel}{${dul(sv)}}}`:"")+(tm.length?`${TM} ${sel}{${dul(tm)}}@media(prefers-color-scheme:dark){:root[data-theme="auto"] ${sel}{${dul(tm)}}}`:"");
const naKoren=t=>t.replace(/(\[data-theme="\w+"\]) \{/g,"$1{");
const tmavsi=(h,k)=>"#"+[1,3,5].map(i=>Math.round(parseInt(h.slice(i,i+2),16)*k).toString(16).padStart(2,"0")).join("");
function celek(){ const C=V.celek||{}, one=b=>{ const g={k:[],nav:[],tl:[],pil:[]}; b=b||{};
    if(HEX.test(b.ovb||"")){ g.k.push("--ovb:"+b.ovb,"--ovb2:"+b.ovb,"--navy:"+b.ovb,"--navy2:"+b.ovb); g.nav.push(`background:linear-gradient(180deg,${b.ovb},${tmavsi(b.ovb,.75)})`); }
    if(HEX.test(b.accent||"")){ g.k.push("--accent:"+b.accent,`--accent2:${b.accent}1f`); g.tl.push(`background:${b.accent}`); g.pil.push(`background:${b.accent}`); }
    if(HEX.test(b.bg||"")) g.k.push("--bg:"+b.bg,"--bgfx:none"); if(HEX.test(b.card||"")) g.k.push("--card:"+b.card,"--solid:"+b.card);
    if(HEX.test(b.text||"")) g.k.push("--text:"+b.text); if(HEX.test(b.muted||"")) g.k.push("--muted:"+b.muted); if(HEX.test(b.line||"")) g.k.push("--line:"+b.line); return g; };
  const s=one(C.sv), t=one(C.tm); let o=naKoren(rezim("",s.k,t.k))+rezim(".nav",s.nav,t.nav)+rezim(".btn.primary",s.tl,t.tl)+rezim(".fab",s.tl,t.tl)+rezim(".progress>i",s.pil,t.pil)+rezim(".modal-card",HEX.test((C.sv||{}).card||"")?["--solid:"+C.sv.card]:[],HEX.test((C.tm||{}).card||"")?["--solid:"+C.tm.card]:[]);
  const r=cis(C.r,0,40); if(r!=null) o+=`:root{--r:${r}px!important}.btn,input,select,textarea,.link,.pcard,.idea{border-radius:${Math.round(r*.66)}px!important}`;
  if(PISMA[C.pismo]) o+=`body,h1,h2,h3{font-family:${PISMA[C.pismo]}!important}`; return o; }
const maHodnoty=p=>deklarace(p).length||barvy(p.sv).length||barvy(p.tm).length||p.skryt;
function pisCss(){ let o=celek(); (V.prvky||[]).forEach((p,i)=>{ if(!maHodnoty(p)) return; const s=`[data-vz~="v${i}"]`, d=deklarace(p); if(d.length) o+=`${s}{${dul(d)}}`; o+=rezim(s,barvy(p.sv,p.foto),barvy(p.tm,p.foto)); if(p.skryt) o+=`:root:not([data-vzskryte]) ${s}{display:none!important}:root[data-vzskryte] ${s}{opacity:.35!important;outline:2px dashed #d9822b}`; });
  if(!css){ css=document.createElement("style"); css.id="vzhledCss"; document.head.append(css); } css.textContent=o+KARTA; }
const KARTA=`.vz-karta{margin-bottom:14px}.vz-karta img{display:block;max-width:100%;max-height:320px;border-radius:12px;margin:0 0 12px}.vz-karta p{margin:0 0 12px;white-space:pre-line}.vz-karta>:last-child{margin-bottom:0}`;

/* ---- obsah prvků ---- */
const prosty=e=>{ const t=[...e.childNodes].filter(n=>n.nodeType===3&&n.data.trim()); return t.length===1? t[0] : null; };
function pouzij(p,i,e){
  if(maHodnoty(p)){ const a=new Set((e.dataset.vz||"").split(" ").filter(Boolean)); if(!a.has("v"+i)){ a.add("v"+i); e.dataset.vz=[...a].join(" "); } }
  if(p.text && typeof p.text.na==="string"){ const n=prosty(e); const ted=n&&n.data.replace(/\s+/g," ").trim(); if(n && ted!==p.text.na && (ted===p.text.z || texty.get(n)===p.text.z)){ for(let x=e;x&&x.id!=="shell"&&x.id!=="modalCard";x=x.parentElement) if(!nadpisy.has(x)&&/^(H[1-3]|SUMMARY|A|BUTTON|LABEL|TH)$/.test(x.tagName)) nadpisy.set(x,cisty(x)); // adresa zůstává podle původního textu
    texty.set(n,p.text.z); n.data=n.data.replace(/\S[\s\S]*\S|\S/,()=>p.text.na); } }
  if(p.ikona && e.matches("svg.ic")){ if(window.ICONS && Object.hasOwn(ICONS,p.ikona) && e.dataset.ik!==p.ikona){ e.innerHTML=ICONS[p.ikona]; e.dataset.ik=p.ikona; } }
  if(OBR.test(p.img||"") && e.tagName==="IMG" && e.getAttribute("src")!==p.img){ e.src=p.img; } }
function novaKarta(k){ const s=document.createElement("section"), el=(t,x,c)=>{ const e=document.createElement(t); if(x) e.textContent=x; if(c) e.className=c; s.append(e); return e; };
  s.className="card vz-karta"; s.dataset.karta=k.id; s.dataset.ob=JSON.stringify([k.nadpis,k.text,k.odkaz,k.tlac,(k.img||"").length]);
  if(OBR.test(k.img||"")) el("img").src=k.img; if(s.firstChild) s.firstChild.alt=""; if(k.nadpis) el("h2",k.nadpis); if(k.text) el("p",k.text);
  if(ODKAZ.test(k.odkaz||"")){ const a=el("a",k.tlac||"Otevřít","btn primary"); a.href=k.odkaz; if(/^https/i.test(k.odkaz)){ a.target="_blank"; a.rel="noopener"; } } return s; }
/* kam vlastní karta patří: rodič, ve kterém leží karty obrazovky */
const plocha=()=>{ const v=$("#view"); return trasa()==="home"? v.querySelector(".hmain")||(v.querySelector('.hlblock[data-blk="weekrev"],.hlblock')||{}).parentElement||v : v; };
function karty(){ const r=trasa(); if(!$("#view")||!$("#view").firstElementChild) return; let P=null;
  (V.karty||[]).filter(k=>k.r===r).forEach(k=>{ P=P||plocha(); let e=$(`[data-karta="${CSS.escape(k.id)}"]`), n=novaKarta(k); if(e && e.dataset.ob!==n.dataset.ob){ e.remove(); e=null; } if(e) return;
    const po=k.za? sedi(P,k.za)[0] : null; if(po) po.after(n); else if(k.za==="") P.prepend(n); else P.append(n); }); }
function razeni(){ (V.poradi||[]).forEach(p=>najdi(p).forEach(rod=>{ [...rod.children].forEach((e,i)=>{ if(!mista.has(e)) mista.set(e,i); });
    const znama=(p.po||[]).map(k=>sedi(rod,k)[0]).filter(Boolean), M=new Set(znama), deti=[...rod.children]; let i=0; const cil=deti.map(e=>M.has(e)? znama[i++] : e);
    if(cil.some((e,j)=>e!==deti[j])) rod.append(...cil); })); }
function znacka(){ const C=V.celek||{}; const b=$("#nav .brand span"); if(b && C.nazev && b.textContent!==C.nazev) b.textContent=C.nazev; if(C.nazev && document.title!==C.nazev) document.title=C.nazev;
  if(OBR.test(C.logo||"")) document.querySelectorAll("#nav .brand img,#lock>img").forEach(e=>{ if(e.getAttribute("src")!==C.logo){ e.src=C.logo; } }); }
function proved(){ if(!hlidac) return; hlidac.disconnect(); try{ znacka(); karty(); (V.prvky||[]).forEach((p,i)=>{ try{ najdi(p).forEach(e=>pouzij(p,i,e)); }catch(e){} }); razeni(); }catch(e){ console.warn("Úprava vzhledu nejde použít",e); } sleduj(); }
function sleduj(){ ["#lock","#nav","#view","#modalCard"].forEach(s=>{ const e=$(s); if(e) hlidac.observe(e,{childList:true,subtree:true,characterData:true}); }); }
const prazdny=v=>!v||!Object.values(v).some(x=>x&&(Array.isArray(x)?x.length:Object.keys(x).length));
function nastav(v){ V=v||{}; if(prazdny(V)&&!css) return; document.querySelectorAll("[data-vz]").forEach(e=>delete e.dataset.vz); pisCss(); if(!hlidac) hlidac=new MutationObserver(proved); proved(); }
window.VZHLED={nastav, proved, najdi, cesta, krok, trasa, tvar, prosty, nadpis, plocha, ODKAZ, OBR, puvodniText:n=>texty.get(n)||n.data.replace(/\s+/g," ").trim(),
  poradiHome(kind,vych){ const h=(V.home||{})[kind]; return Array.isArray(h)&&h.length===vych.length&&h.every(x=>vych.includes(x))? h : null; }};
const spust=()=>nastav(window.OBSAH&&OBSAH.vzhled); if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",spust); else spust();
})();
