/* Týmový přístup: aplikaci a týmový obsah (dokumenty, partnerské materiály, námitky) odemkne přístupový kód.
   Od 3.14 má každý svůj osobní kód (meta.json v:2). Z kódu se odvodí osobní klíč (PBKDF2-SHA256),
   jím je v meta.json zabalený klíč obsahu (rotuje se při každé změně v Správě týmu, takže pozastavený člověk ztratí přístup).
   V obsahu (content.bin) je klíč k souborům (fk) a klíče ke zprávám z OVB (newsKeys).
   Na zařízení se uloží osobní klíč a klíč obsahu (kvůli offline), samotný kód ne.
   Osobní klíč se uloží i do nastavení (teamAccess), takže na dalším zařízení stačí přihlásit se Googlem.
   Starý formát (v:1, jeden společný kód) funguje, dokud správce nespustí osobní kódy. */
(function(){
const LS="ovbk.teamkey", LK="ovbk.teamkek", LR="ovbk.teamrev", LA="ovbk.teamadm", BASE="docs/enc/";
let key=null, content=null, meta=null, kekRaw=null, admRaw=null, inbox=[], fkey=null, reason="";
const hex=s=>new Uint8Array(s.match(/../g).map(x=>parseInt(x,16)));
const tohex=u=>[...new Uint8Array(u)].map(b=>b.toString(16).padStart(2,"0")).join("");
const b64=u=>{ let s=""; const a=new Uint8Array(u); for(let i=0;i<a.length;i+=0x8000) s+=String.fromCharCode.apply(null,a.subarray(i,i+0x8000)); return btoa(s); };
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const norm=c=>String(c||"").toUpperCase().replace(/[^A-Z0-9]/g,"");
const lsGet=k=>{ try{ return localStorage.getItem(k); }catch(e){ return null; } };
const lsSet=(k,v)=>{ try{ v==null? localStorage.removeItem(k) : localStorage.setItem(k,v); }catch(e){} };
const today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);

/* ---- kryptografie (sdílí ji i Správa týmu) ---- */
const aes=(raw,use)=>crypto.subtle.importKey("raw", raw, "AES-GCM", false, use||["decrypt"]);
async function dec(k, buf){ const u=new Uint8Array(buf); return crypto.subtle.decrypt({name:"AES-GCM", iv:u.slice(0,12)}, k, u.slice(12)); }
async function enc(raw, data){ const iv=crypto.getRandomValues(new Uint8Array(12)); const ct=await crypto.subtle.encrypt({name:"AES-GCM", iv}, await aes(raw,["encrypt"]), data); const o=new Uint8Array(12+ct.byteLength); o.set(iv); o.set(new Uint8Array(ct),12); return o; }
async function deriveRaw(code, saltHex, iter){
  const base=await crypto.subtle.importKey("raw", new TextEncoder().encode(norm(code)), "PBKDF2", false, ["deriveBits"]);
  return crypto.subtle.deriveBits({name:"PBKDF2", hash:"SHA-256", salt:hex(saltHex), iterations:iter}, base, 256);
}
async function tagOf(raw){ const t=new TextEncoder().encode("OVBK-TAG"), u=new Uint8Array(t.length+32); u.set(t); u.set(new Uint8Array(raw),t.length); return tohex(await crypto.subtle.digest("SHA-256",u)).slice(0,16); }
const unwrap=async(raw, h)=>new Uint8Array(await dec(await aes(raw), hex(h)));
const CR={hex, tohex, b64, unb64, norm, enc, dec, aes, deriveRaw, tagOf, unwrap, rand:n=>crypto.getRandomValues(new Uint8Array(n))};

/* ---- meta a ověření ---- */
async function getMeta(fresh){ if(meta && !fresh) return meta; let r; try{ r=await fetch(BASE+"meta.json?t="+Date.now(),{cache:"no-store"}); }catch(e){ throw new Error("meta offline"); } if(!r.ok) throw new Error("meta "+r.status); meta=await r.json(); return meta; }
async function check(k){ try{ await dec(k, hex((await getMeta()).check)); return true; }catch(e){ if(e&&e.message&&/meta/.test(e.message)) throw e; return false; } }
const isOffline=e=>/meta/.test((e&&e.message)||"");
// Najde v meta záznam pro osobní klíč a odemkne klíč obsahu. Vrací true / důvod neúspěchu.
async function openWith(kraw, m){
  const t=await tagOf(kraw), e=(m.users||[]).find(x=>x.t===t);
  const rev=+(lsGet(LR)||0);
  if(!e){ if((m.rev||0)<rev && lsGet(LS)) return useStored(); return "paused"; }
  if(e.u && e.u<today()) return "expired";
  if((m.rev||0)<rev && lsGet(LS)) return useStored(); // stará kopie meta z mezipaměti
  const kc=await unwrap(kraw, e.w); const k=await aes(kc);
  if(!(await check(k))) return "paused";
  key=k; kekRaw=new Uint8Array(kraw); lsSet(LS, b64(kc)); lsSet(LK, b64(kraw)); lsSet(LR, String(m.rev||0));
  inbox=[]; if(e.m){ try{ inbox=JSON.parse(new TextDecoder().decode(await unwrap(kraw, e.m))); }catch(x){} }
  admRaw=null; const a=(m.admins||[]).find(x=>x.t===t); if(a){ try{ admRaw=await unwrap(kraw, a.w); }catch(x){} }
  lsSet(LA, admRaw? b64(admRaw) : null);
  return true;
}
async function useStored(){ key=await aes(unb64(lsGet(LS))); const a=lsGet(LA); admRaw=a? unb64(a) : null; const k=lsGet(LK); kekRaw=k? unb64(k) : null; return true; }
async function fromStore(){
  const s=lsGet(LS), k=lsGet(LK); if(!s && !k) return false;
  let m; try{ m=await getMeta(); }catch(e){ if(s){ await useStored(); return true; } return false; } // offline: věříme uloženému klíči
  try{
    if(m.v!==2 && k){ if(s){ await useStored(); return true; } reason="wait"; return false; } // osobní kódy už běží, jen zastaralá kopie meta
    if(m.v!==2){ const kk=await aes(unb64(s||"")); if(await check(kk)){ key=kk; return true; } lsSet(LS,null); return false; }
    if(!k){ lsSet(LS,null); reason="personal"; return false; } // zařízení se starým společným kódem
    const r=await openWith(unb64(k), m); if(r===true) return true;
    reason=r; lsSet(LS,null); lsSet(LA,null); return false;
  }catch(e){ if(isOffline(e) && s){ await useStored(); return true; } return false; }
}
// Ověření kódu zadaného na zamykací obrazovce
async function tryCode(code){
  const m=await getMeta(true);
  if(m.v!==2){ const bits=await deriveRaw(code, m.salt, m.iter), kk=await aes(bits); if(!(await check(kk))) return "bad"; key=kk; lsSet(LS, b64(bits)); return true; }
  const bits=await deriveRaw(code, m.salt, m.iter), r=await openWith(bits, m);
  return r==="paused"? "bad" : r;
}

/* ---- zamykací obrazovka ---- */
const MSG={wait:"Přístup se právě aktualizuje. Zkus aplikaci za pár minut znovu otevřít, kód zadávat nemusíš.", personal:"Aplikace teď používá osobní kódy. Požádej svého vedoucího o svůj kód.", paused:"Tvůj přístup je pozastavený. Ozvi se svému vedoucímu.", expired:"Platnost tvého přístupu skončila. Ozvi se svému vedoucímu.", bad:"Neplatný kód"};
function screen(done){
  const L=document.getElementById("lock"); L.classList.remove("hidden");
  const draw=err=>{ const google=window.SYNC && SYNC.configured && SYNC.configured(); L.innerHTML=`<img src="icons/icon-192.png" alt=""><h2>Přístupový kód</h2>
    <p class="small" style="max-width:300px;text-align:center;opacity:.85;margin:0 0 12px">Aplikaci mohou používat jen schválení členové týmu. Svůj kód dostaneš od vedoucího. Zadáváš ho jen jednou.</p>
    <input id="teamCode" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXXX-XXXXX" style="max-width:260px;text-align:center;font-size:20px;letter-spacing:2px">
    <div class="err">${err||""}</div><button class="btn primary" id="teamGo" style="min-width:200px">Pokračovat</button>
    ${google?`<button class="btn ghost" id="teamG" style="min-width:200px;margin-top:10px;color:#fff;border:1px solid rgba(255,255,255,.45);background:transparent">Už aplikaci používám jinde · přihlásit Googlem</button>`:""}`;
    const i=L.querySelector("#teamCode"), go=L.querySelector("#teamGo"); setTimeout(()=>i.focus(),50);
    const fin=()=>{ L.innerHTML=""; done(); };
    const sub=async()=>{ if(!norm(i.value)) return; go.disabled=true; go.textContent="Ověřuji…";
      try{ const r=await tryCode(i.value); if(r===true) fin(); else draw(MSG[r]||MSG.bad); }
      catch(e){ draw("Kód teď nejde ověřit. Připoj se k internetu a zkus to znovu."); } };
    go.onclick=sub; i.onkeydown=e=>{ if(e.key==="Enter") sub(); };
    const g=L.querySelector("#teamG"); if(g) g.onclick=()=>viaGoogle(fin, draw);
  };
  draw(MSG[reason]||"");
}
// Nové zařízení: přístup se vezme z nastavení na Google Disku (uložil ho tam jiné zařízení)
let pendingPass=null;
async function viaGoogle(fin, draw){
  const L=document.getElementById("lock");
  L.innerHTML=`<img src="icons/icon-192.png" alt=""><h2>Přihlašuji…</h2><p class="small">Potvrď přihlášení v okně Google.</p>`;
  try{
    let r=await SYNC.peekRemote();
    if(r && r.encrypted){
      const pass=await new Promise(res=>{ L.innerHTML=`<img src="icons/icon-192.png" alt=""><h2>Šifrovací heslo</h2><p class="small" style="max-width:300px;text-align:center">Data na tvém Disku jsou zašifrovaná. Zadej šifrovací heslo, které používáš na svém prvním zařízení.</p>
        <input type="password" id="tgP" style="max-width:260px" autocomplete="current-password"><div class="err" id="tgE"></div><button class="btn primary" id="tgGo" style="min-width:200px">Odemknout</button><button class="btn ghost" id="tgX" style="min-width:200px;margin-top:8px">Zpět</button>`;
        const p=L.querySelector("#tgP"); setTimeout(()=>p.focus(),50);
        L.querySelector("#tgGo").onclick=()=>res(p.value); p.onkeydown=e=>{ if(e.key==="Enter") res(p.value); }; L.querySelector("#tgX").onclick=()=>res(null); });
      if(pass==null){ draw(); return; }
      try{ r={settings:await r.open(pass)}; pendingPass=pass; }catch(e){ draw("Šifrovací heslo nesedí"); return; }
    }
    const ta=r && r.settings && r.settings.teamAccess;
    if(!ta || !ta.kek){ draw("Na tvém Google účtu zatím není uložený přístup. Zadej svůj kód (stačí jednou)."); return; }
    const m=await getMeta(true);
    if(m.v!==2){ draw("Přihlášení Googlem půjde, až správce zapne osobní kódy. Zatím zadej kód."); return; }
    const res=await openWith(unb64(ta.kek), m);
    if(res===true) fin(); else draw(MSG[res]||MSG.bad);
  }catch(e){ draw(e.message? "Přihlášení se nepovedlo: "+e.message : "Přihlášení se nepovedlo"); }
}

async function loadContent(){ const r=await fetch(BASE+"content.bin?t="+Date.now(),{cache:"no-store"}); if(!r.ok) throw new Error("content "+r.status); content=JSON.parse(new TextDecoder().decode(await dec(key, await r.arrayBuffer())));
  if(window.OBSAH && OBSAH.nahled && OBSAH.nahled.tym) Object.assign(content, OBSAH.nahled.tym); // náhled námitek a dokumentů ze Správy obsahu
  fkey=content.fk? await aes(unb64(content.fk)) : key; return content; }
const TEAM={
  // Zavolá done(), až je přístup odemčený (hned, pokud už kód na zařízení je)
  async ensure(done){ let ok=false; try{ ok=await fromStore(); }catch(e){} if(ok){ loadContent().catch(()=>{}); done(); } else screen(()=>{ loadContent().catch(()=>{}); done(); }); },
  content(){ return content; },
  async ready(){ return content || (key? loadContent() : null); },
  unlocked(){ return !!key; },
  async file(id){ if(!fkey) await TEAM.ready(); const r=await fetch(BASE+id+".bin"); if(!r.ok) throw new Error("Soubor se nepodařilo stáhnout ("+r.status+")"); return dec(fkey||key, await r.arrayBuffer()); },
  forget(){ [LS,LK,LR,LA].forEach(k=>lsSet(k,null)); key=null; content=null; },
  // osobní kódy
  personal(){ return !!(meta && meta.v===2); },
  isAdmin(){ return !!admRaw; },
  admKey(){ return admRaw; },
  kek(){ return kekRaw; },
  legacyRaw(){ const s=lsGet(LS); return s? unb64(s) : null; },
  meta:getMeta,
  inbox(){ return inbox; },
  crypto:CR,
  // po správě týmu: nové klíče platí hned na tomhle zařízení
  async adopt(m, kraw){ meta=m; content=null; const r=await openWith(kraw||kekRaw, m); if(r===true) await loadContent().catch(()=>{}); return r; },
  contentKeyRaw(){ const s=lsGet(LS); return s? unb64(s) : null; },
  // Po první úspěšné synchronizaci: osobní klíč do nastavení, ať se ostatní zařízení přihlásí Googlem; heslo z nového zařízení předat šifrování
  afterSync(){
    if(pendingPass && window.SYNC && SYNC.e2eUnlock){ const p=pendingPass; pendingPass=null; SYNC.e2eUnlock(p).catch(()=>{}); return; }
    const k=lsGet(LK); if(!k || !window.STORE || !STORE.isUnlocked()) return; const S=STORE.settings();
    if(!S.teamAccess || S.teamAccess.kek!==k){ S.teamAccess={kek:k, at:new Date().toISOString().slice(0,10)}; STORE.settingsChanged(); }
  }
};
window.TEAM=TEAM;
})();
