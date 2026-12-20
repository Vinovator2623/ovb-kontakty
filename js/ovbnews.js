/* Zprávy z OVB (tržní příležitosti, akce, novinky) – šifrované.
   Soubor data/ovb-news.enc.json je na veřejném GitHubu zašifrovaný: náhodný klíč AES-GCM, ten zašifrovaný veřejným klíčem RSA-OAEP.
   Soukromý klíč vznikne v aplikaci (Nastavení → Zprávy z OVB), uloží se do nastavení (synchronizuje se přes tvůj Google Disk)
   a nikdy neopouští tvoje zařízení a Disk. Veřejný klíč je v data/ovb-pub.json, podle něj se zprávy šifrují. */
(function(){
const h=D.esc, S=()=>STORE.settings();
const ALG={name:"RSA-OAEP", hash:"SHA-256"};
const ub64=s=>Uint8Array.from(atob(s), c=>c.charCodeAt(0));
const TYPES={prilezitost:["Tržní příležitosti","trending"], akce:["Akce a eventy","calendar"], novinka:["Novinky z OVB","sparkles"]};
let cache=null, err="";

async function genKey(){
  const k=await crypto.subtle.generateKey(Object.assign({modulusLength:2048, publicExponent:new Uint8Array([1,0,1])},ALG), true, ["encrypt","decrypt"]);
  const priv=await crypto.subtle.exportKey("jwk",k.privateKey), pub=await crypto.subtle.exportKey("jwk",k.publicKey);
  S().ovbKey={priv, pub:{kty:pub.kty, n:pub.n, e:pub.e, alg:pub.alg}, created:D.now()}; STORE.settingsChanged();
}
// Klíče: od 3.14 týmové (v týmovém obsahu, dostane je každý aktivní člen), jinak vlastní z nastavení
async function teamKeys(){ try{ const c=window.TEAM && (TEAM.content() || await TEAM.ready()); return (c && c.newsKeys)||[]; }catch(e){ return []; } }
async function decrypt(blob){
  const keys=[...(await teamKeys()), ...(S().ovbKey? [S().ovbKey.priv] : [])]; if(!keys.length) throw new Error("nokey");
  let raw=null;
  for(const jwk of keys){ try{ const priv=await crypto.subtle.importKey("jwk", jwk, ALG, false, ["decrypt"]); raw=await crypto.subtle.decrypt({name:"RSA-OAEP"}, priv, ub64(blob.ek)); break; }catch(e){} }
  if(!raw) throw new Error("badkey");
  const aes=await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]);
  const pt=await crypto.subtle.decrypt({name:"AES-GCM", iv:ub64(blob.iv)}, aes, ub64(blob.ct));
  return JSON.parse(new TextDecoder().decode(pt));
}
async function load(){
  if(window.PREVIEW) return window.OVBN_SAMPLE||{items:[]};
  const blob=await fetch("data/ovb-news.enc.json",{cache:"no-store"}).then(r=>r.ok?r.json():null).catch(()=>null);
  if(!blob || !blob.ct) return {items:[]};
  try{ return await decrypt(blob); }catch(e){ throw new Error(e.message==="nokey"? "nokey" : "badkey"); }
}
const visible=items=>{ const t=D.today(); return (items||[]).filter(x=>!(x.until && x.until<t) && !(x.type==="akce" && x.date && (x.dateTo||x.date)<t)); };
function listHtml(d){
  if(err==="nokey") return `<p class="small muted">Zprávy jsou šifrované. Odemknou se, jakmile správce zapne osobní kódy.</p>`;
  if(err==="badkey") return `<p class="small muted">Zprávy nejdou odemknout tímhle klíčem. Zkontroluj Nastavení → Zprávy z OVB.</p>`;
  const L=visible(d&&d.items); if(!L.length) return `<p class="small muted">Zatím nic nového.</p>`;
  return Object.keys(TYPES).map(t=>{ const xs=L.filter(x=>x.type===t).sort((a,b)=>t==="akce"? String(a.date||"").localeCompare(String(b.date||"")) : String(b.added||"").localeCompare(String(a.added||"")));
    if(!xs.length) return ""; return `<h3 class="ovbh">${ic(TYPES[t][1])} ${TYPES[t][0]}</h3>`+xs.map(x=>`<details class="ovbi"><summary><b>${h(x.title)}</b>${x.date?`<span class="small muted"> · ${h(D.fmtDate(x.date))}${x.dateTo&&x.dateTo!==x.date?"–"+h(D.fmtDate(x.dateTo)):""}${x.place?" · "+h(x.place):""}</span>`:""}${x.until?`<span class="small muted"> · do ${h(D.fmtDate(x.until))}</span>`:""}</summary>
      <div class="small" style="margin-top:4px;white-space:pre-line">${h(x.text||"")}</div>${x.link&&/^https:\/\//.test(x.link)?`<a class="small" href="${h(x.link)}" target="_blank" rel="noopener">Více ${ic("external")}</a>`:""}</details>`).join(""); }).join("");
}
function block(){ return `<section class="card side-card"><h2>Z OVB: příležitosti a akce</h2><div id="ovbn">${cache? listHtml(cache) : `<p class="muted small">Načítám…</p>`}</div></section>`; }
function bind(){ load().then(d=>{ cache=d; err=""; }).catch(e=>{ err=e.message; cache={items:[]}; }).then(()=>{ const el=document.getElementById("ovbn"); if(el) el.innerHTML=listHtml(cache); }); }

function settingsSection(){ const k=S().ovbKey;
  if(window.TEAM && TEAM.personal && TEAM.personal()) return `<details class="sec"><summary>Zprávy z OVB (šifrované)</summary><div class="in"><p class="small">Tržní příležitosti a akce z Finreportu jsou šifrované pro celý tým. Klíč k nim máš díky svému osobnímu kódu, nic nastavovat nemusíš.</p></div></details>`;
  return `<details class="sec"><summary>Zprávy z OVB (šifrované)</summary><div class="in">
    <p class="small">Tržní příležitosti a akce z Finreportu jsou na GitHubu zašifrované. Přečíst je umí jen aplikace s tvým klíčem. Klíč se uloží do nastavení a přes Google Disk se přenese na tvoje další zařízení.</p>
    ${k? `<p class="small">${ic("check-circle")} Klíč je nastavený (${h(D.fmtDate(String(k.created||"").slice(0,10)))}).</p>
      <label class="small muted">Veřejný klíč (není tajný, pošli ho Claudovi, aby mohl zprávy šifrovat)</label><textarea id="ovbPub" rows="3" readonly style="width:100%;font-size:11px">${h(JSON.stringify(k.pub))}</textarea>
      <div class="row" style="gap:6px;margin-top:6px"><button class="btn small" id="ovbCopy">${ic("copy")} Kopírovat veřejný klíč</button><button class="btn small ghost" id="ovbNew">Vytvořit nový klíč</button></div>`
    : `<button class="btn primary" id="ovbGen">Vytvořit klíč</button>`}</div></details>`; }
function bindSettings(rerender){
  const g=document.getElementById("ovbGen"); if(g) g.onclick=async()=>{ try{ await genKey(); APP.toast("Klíč vytvořen"); rerender(); }catch(e){ APP.toast("Nepodařilo se: "+e.message); } };
  const c=document.getElementById("ovbCopy"); if(c) c.onclick=()=>{ const t=document.getElementById("ovbPub"); (navigator.clipboard? navigator.clipboard.writeText(t.value) : Promise.reject()).then(()=>APP.toast("Zkopírováno")).catch(()=>{ t.select(); APP.toast("Označeno, zkopíruj Ctrl+C"); }); };
  const n=document.getElementById("ovbNew"); if(n) n.onclick=()=>APP.modal(`<h2>Vytvořit nový klíč?</h2><p>Dosavadní zprávy z OVB půjde přečíst až poté, co Claudovi pošleš nový veřejný klíč a on je znovu zašifruje.</p><div class="row" style="justify-content:flex-end;gap:8px"><button class="btn" id="onX">Zrušit</button><button class="btn danger" id="onY">Vytvořit nový</button></div>`, m=>{
    m.querySelector("#onX").onclick=APP.close; m.querySelector("#onY").onclick=async()=>{ APP.close(); await genKey(); rerender(); }; });
}
window.OVBN={block, bind, settingsSection, bindSettings, decrypt};
})();
