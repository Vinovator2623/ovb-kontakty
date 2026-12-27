/* Spojí výchozí obsah (js/obsah-vychozi.js) s úpravami ze Správy obsahu (data/obsah.js) → window.OBSAH.
   Používá ho aplikace i Správa (sprava/). Neplatná úprava se přeskočí, aplikace pak ukáže výchozí hodnotu.
   Úpravy: {cisla:{"par.nem.rh.0":1633}, tips:{"kalkulačky|vzor":{nadpis,text}},
            ideas|templates:{zmeny:{id:{…}}, nove:[{…}], skryte:[id]}, partners:{klíč:{…}},
            vzhled:{…} viz js/vzhled.js} */
(function(){
const kopie=v=> v instanceof RegExp? v : Array.isArray(v)? v.map(kopie) : v&&typeof v==="object"? Object.fromEntries(Object.entries(v).map(([k,x])=>[k,kopie(x)])) : v;
const tipKlic=t=>t[0]+"|"+t[1].source;
function cislo(o, cesta, v){ const k=cesta.split("."), last=k.pop(); for(const x of k){ if(!o || !Object.hasOwn(o,x)) return; o=o[x]; } if(o && Object.hasOwn(o,last) && typeof o[last]===typeof v && (typeof v==="string" || Number.isFinite(v))) o[last]=v; }
function seznam(def, u){ u=u||{}; const pryc=new Set(u.skryte||[]), z=u.zmeny||{}; return def.filter(x=>!pryc.has(x.id)).map(x=>Object.hasOwn(z,x.id)? Object.assign({},x,z[x.id],{id:x.id}) : x).concat((u.nove||[]).filter(x=>x&&x.id)); }
function spoj(def, u){
  const o=kopie(def); u=u||{};
  Object.entries(u.cisla||{}).forEach(([k,v])=>cislo(o,k,v));
  o.tips.forEach(t=>{ const e=(u.tips||{})[tipKlic(t)]; if(e){ if(e.nadpis) t[2]=e.nadpis; if(e.text) t[3]=e.text; } });
  o.ideas=seznam(o.ideas, u.ideas); o.templates=seznam(o.templates, u.templates);
  Object.entries(u.partners||{}).forEach(([k,e])=>{ if(o.partners[k]) Object.assign(o.partners[k], e); });
  o.vzhled=kopie(u.vzhled||{});
  return o;
}
window.OBSAH_SPOJ=spoj; window.OBSAH_TIPKLIC=tipKlic;
// Náhled před vydáním: Správa otevře index.html?nahled=1 a rozepsané úpravy předá přes localStorage. V náhledu se nic neukládá ani nesynchronizuje.
// ?ukazka=1: totéž se smyšlenými kontakty (sprava/ukazka.js). Skutečná data ani nastavení zařízení se vůbec nečtou, úložiště je jen v paměti stránky.
let nahled=null; const ukazka=/[?&]ukazka=1/.test(location.search); try{ if(ukazka || /[?&]nahled=1/.test(location.search)) nahled=JSON.parse(localStorage.getItem("ovbk.nahled")||"null"); }catch(e){}
if(ukazka){ nahled=Object.assign(nahled||{upravy:window.OBSAH_UPRAVY},{ukazka:true});
  ["localStorage","sessionStorage"].forEach(n=>{ const m=new Map(); Object.defineProperty(window,n,{configurable:true,value:{getItem:k=>m.has(String(k))?m.get(String(k)):null,setItem:(k,v)=>{m.set(String(k),String(v));},removeItem:k=>{m.delete(String(k));},clear:()=>m.clear(),key:i=>[...m.keys()][i]??null,get length(){return m.size;}}}); }); }
const upravy=nahled? nahled.upravy : window.OBSAH_UPRAVY; let hotovo;
try{ hotovo=spoj(OBSAH_VYCHOZI, upravy); }catch(e){ console.warn("Úpravy obsahu nejdou použít, platí výchozí",e); hotovo=spoj(OBSAH_VYCHOZI); }
window.OBSAH=Object.assign(hotovo, {vychozi:OBSAH_VYCHOZI, nahled});
if(nahled && window.parent===window) document.addEventListener("DOMContentLoaded",()=>{ const b=document.createElement("div"); b.textContent="NÁHLED před vydáním · nic se neukládá";
  b.style.cssText="position:fixed;left:50%;top:6px;transform:translateX(-50%);z-index:9999;background:#d9822b;color:#fff;font:600 12px system-ui;padding:4px 12px;border-radius:20px;pointer-events:none;white-space:nowrap"; document.body.appendChild(b); });
})();
