/* Úložiště a připomínky přes Google: data na Google Disku, připomínky v Google Tasks.
   Aplikace vidí jen soubory, které sama vytvořila (oprávnění drive.file), nic jiného na tvém Disku.
   Tento soubor je jediné místo, které řeší vzdálené úložiště – při přechodu na vlastní server se vymění jen on. */
(function(){
const C=Object.assign({},window.APP_CONFIG); if(window.TEST) C.googleClientId=""; // testovací režim se na Google nikdy nepřipojí
const SCOPES="https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/tasks email";
// Kalendář (narozeniny a svátky) – žádá se jen, když si ho zapneš v Nastavení
const CAL_SCOPES="https://www.googleapis.com/auth/calendar.calendarlist.readonly https://www.googleapis.com/auth/calendar.events";
const LS_SC="ovbk.g.scopes", LS_CALWANT="ovbk.g.calwant";
const wantCal=()=>localStorage.getItem(LS_CALWANT)==="1";
const DRIVE="https://www.googleapis.com/drive/v3", UPLOAD="https://www.googleapis.com/upload/drive/v3";
const LS_TOK="ovbk.g.tok", LS_OK="ovbk.g.ok", LS_FILE="ovbk.g.file", LS_EMAIL="ovbk.g.email";
let client=null, waiting=[], syncing=false, pending=false, lastError="";
const statusListeners=[];
function setStatus(s){ SYNC.status=s; statusListeners.forEach(f=>f(s)); }

/* ---------- Přihlášení Google (Google Identity Services) ---------- */
const G = {
  configured(){ return !!C.googleClientId && !(window.OBSAH && OBSAH.nahled); },
  init(){
    if(!this.configured() || (window.google&&google.accounts)) return;
    const s=document.createElement("script"); s.src="https://accounts.google.com/gsi/client"; s.async=true;
    s.onload=()=>{ client=google.accounts.oauth2.initTokenClient({ client_id:C.googleClientId, scope:SCOPES,
      callback:async r=>{
        if(r.access_token){
          localStorage.setItem(LS_TOK, JSON.stringify({t:r.access_token, exp:Date.now()+(r.expires_in-120)*1000}));
          localStorage.setItem(LS_OK,"1"); if(r.scope) localStorage.setItem(LS_SC, r.scope);
          if(!localStorage.getItem(LS_EMAIL)){ try{ const u=await (await fetch("https://www.googleapis.com/oauth2/v3/userinfo",{headers:{Authorization:"Bearer "+r.access_token}})).json(); if(u.email) localStorage.setItem(LS_EMAIL,u.email); }catch(e){} }
        }
        const w=waiting; waiting=[]; w.forEach(f=>f(r.access_token?null:new Error(r.error||"Google přihlášení zrušeno")));
      },
      error_callback:e=>{ const w=waiting; waiting=[]; w.forEach(f=>f(new Error(e && e.type==="popup_closed"?"Okno Google bylo zavřeno":"Google přihlášení selhalo"))); }
    }); };
    document.head.appendChild(s);
  },
  everSignedIn(){ return !!localStorage.getItem(LS_OK); },
  email(){ return localStorage.getItem(LS_EMAIL)||""; },
  valid(){ try{ const t=JSON.parse(localStorage.getItem(LS_TOK)||"null"); return t && Date.now()<t.exp ? t.t : null; }catch(e){ return null; } },
  // Přihlášení brzy vyprší (do 15 min) → obnoví se při nejbližším ťuknutí, dřív než synchronizace narazí
  soon(){ try{ const t=JSON.parse(localStorage.getItem(LS_TOK)||"null"); return !t || t.exp-Date.now() < 15*60000; }catch(e){ return true; } },
  // Musí se volat z kliknutí (prohlížeč jinak okno Google zablokuje)
  request(){
    return new Promise((res,rej)=>{
      if(!client) return rej(new Error("Google se ještě načítá, zkus to za chvilku"));
      waiting.push(err=>err?rej(err):res(G.valid()));
      const o={prompt: G.everSignedIn()? "" : "consent", scope: SCOPES+(wantCal()?" "+CAL_SCOPES:""), include_granted_scopes:true}; if(G.email()) o.login_hint=G.email(); client.requestAccessToken(o);
    });
  },
  async token(){ return G.valid() || G.request(); },
  hasCal(){ const s=localStorage.getItem(LS_SC)||""; return s.includes("calendar.events") && s.includes("calendar.calendarlist"); },
  setWantCal(v){ v? localStorage.setItem(LS_CALWANT,"1") : localStorage.removeItem(LS_CALWANT); },
  signOut(){
    const t=G.valid(); if(t && window.google) try{ google.accounts.oauth2.revoke(t,()=>{}); }catch(e){}
    [LS_TOK,LS_OK,LS_FILE,LS_EMAIL,LS_SC].forEach(k=>localStorage.removeItem(k));
  }
};

async function api(url, opt, raw){
  const t=G.valid(); if(!t) throw Object.assign(new Error("Je potřeba obnovit přihlášení Google"),{needTap:true});
  const r=await fetch(url, Object.assign({}, opt, {headers:Object.assign({Authorization:"Bearer "+t}, (opt&&opt.headers)||{})}));
  if(r.status===401){ localStorage.removeItem(LS_TOK); throw Object.assign(new Error("Přihlášení Google vypršelo"),{needTap:true}); }
  if(r.status===204) return null;
  if(!r.ok){ let msg=""; try{ const j=await r.json(); msg=(j.error&&(j.error.message||j.error))||""; }catch(e){}
    const svc=url.includes("calendar")?"Google Kalendář":url.includes("tasks.")?"Google Tasks":"Google Disk";
    if(/has not been used|is disabled|accessNotConfigured/i.test(msg)) throw Object.assign(new Error(svc+": služba není v Google Cloud zapnutá (API)"),{apiOff:true});
    if(r.status===403 && /insufficient|scope/i.test(msg)) throw Object.assign(new Error(svc+": chybí povolení – v Nastavení klikni na Povolit kalendář"),{needScope:true});
    throw new Error(svc+": "+r.status+(msg?" – "+String(msg).slice(0,120):"")); }
  return raw? r : r.json();
}

/* ---------- Google Disk ---------- */
async function findOrCreateFile(){
  let id=localStorage.getItem(LS_FILE);
  if(id){ try{ await api(`${DRIVE}/files/${id}?fields=id,trashed`).then(f=>{ if(f.trashed) id=null; }); }catch(e){ if(e.needTap) throw e; id=null; } }
  if(id) return id;
  const q=encodeURIComponent(`appProperties has { key='ovbk' and value='data' } and trashed=false`);
  const l=await api(`${DRIVE}/files?q=${q}&fields=files(id,modifiedTime)&orderBy=modifiedTime desc&spaces=drive`);
  if(l.files && l.files.length){ id=l.files[0].id; }
  else{
    const fq=encodeURIComponent(`appProperties has { key='ovbk' and value='folder' } and trashed=false`);
    const fl=await api(`${DRIVE}/files?q=${fq}&fields=files(id)&spaces=drive`);
    let folder=fl.files&&fl.files[0]&&fl.files[0].id;
    if(!folder) folder=(await api(`${DRIVE}/files?fields=id`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:C.folderName||"OVB kontakty (aplikace)",mimeType:"application/vnd.google-apps.folder",appProperties:{ovbk:"folder"}})})).id;
    id=(await api(`${DRIVE}/files?fields=id`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:C.dataFileName||"kontakty-data.json",mimeType:"application/json",parents:[folder],appProperties:{ovbk:"data"}})})).id;
  }
  localStorage.setItem(LS_FILE,id);
  return id;
}

/* Vlastní dokumenty: soubory na tvém Google Disku ve složce aplikace (podsložka Dokumenty) */
async function appFolder(){
  const fq=encodeURIComponent(`appProperties has { key='ovbk' and value='folder' } and trashed=false`);
  const fl=await api(`${DRIVE}/files?q=${fq}&fields=files(id)&spaces=drive`);
  return (fl.files&&fl.files[0]&&fl.files[0].id) || (await api(`${DRIVE}/files?fields=id`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:C.folderName||"OVB kontakty (aplikace)",mimeType:"application/vnd.google-apps.folder",appProperties:{ovbk:"folder"}})})).id;
}
async function docsFolder(){
  const fq=encodeURIComponent(`appProperties has { key='ovbk' and value='docs' } and trashed=false`);
  const fl=await api(`${DRIVE}/files?q=${fq}&fields=files(id)&spaces=drive`);
  if(fl.files&&fl.files[0]) return fl.files[0].id;
  const parent=await appFolder();
  return (await api(`${DRIVE}/files?fields=id`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:"Dokumenty",mimeType:"application/vnd.google-apps.folder",parents:[parent],appProperties:{ovbk:"docs"}})})).id;
}
const FILES_API={
  // Musí začít kliknutím (kvůli případnému přihlášení Google)
  async upload(file){
    await G.token(); const folder=await docsFolder();
    const meta={name:file.name, parents:[folder], appProperties:{ovbk:"doc"}}, b="ovbk"+Math.random().toString(36).slice(2);
    const body=new Blob([`--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${b}\r\nContent-Type: ${file.type||"application/octet-stream"}\r\n\r\n`, file, `\r\n--${b}--`]);
    return api(`${UPLOAD}/files?uploadType=multipart&fields=id,size,webViewLink`,{method:"POST",headers:{"Content-Type":"multipart/related; boundary="+b},body});
  },
  async get(id){ await G.token(); const r=await api(`${DRIVE}/files/${encodeURIComponent(id)}?alt=media`,{},true); return r.arrayBuffer(); },
  async trash(id){ await G.token(); try{ await api(`${DRIVE}/files/${encodeURIComponent(id)}?fields=id`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({trashed:true})}); }catch(e){ if(e.needTap) throw e; } }
};

function mergeById(a, b){
  const m=new Map(); (a||[]).forEach(x=>m.set(x.id,x));
  (b||[]).forEach(x=>{ const y=m.get(x.id); if(!y || (x.updatedAt||"")>(y.updatedAt||"")) m.set(x.id,x); });
  return [...m.values()];
}
// Když se mění sada fází, přemapuje lidi podle názvu fáze (ID, která v nové sadě nejsou)
function remapStages(people, oldS, newS){
  if(!oldS || !newS || !newS.pipelines) return people;
  return people.map(p=>{
    let changed=false; const roles=Object.assign({}, p.roles);
    ["klient","nabor"].forEach(r=>{
      if(!roles[r] || !newS.pipelines[r] || !oldS.pipelines || !oldS.pipelines[r]) return;
      const ids=newS.pipelines[r].stages.map(x=>x.id);
      if(ids.includes(roles[r].stage)) return;
      const old=oldS.pipelines[r].stages.find(x=>x.id===roles[r].stage); if(!old) return;
      const nw=newS.pipelines[r].stages.find(x=>D.norm(x.name)===D.norm(old.name));
      if(nw){ roles[r]=Object.assign({}, roles[r], {stage:nw.id}); changed=true; }
    });
    return changed? Object.assign({}, p, {roles, updatedAt:D.now()}) : p;
  });
}
// Sloučí nastavení: ostatní pole vyhrává novější, ale fáze se SJEDNOTÍ (žádná fáze, ke které někdo patří, se neztratí)
function mergeSettings(L, R, used){
  const clone=o=>JSON.parse(JSON.stringify(o));
  if(!R) return L;
  const lu=(L&&L.updatedAt)||"", ru=R.updatedAt||"";
  const remoteWins=!L || !lu || ru>lu;
  const W=remoteWins? Object.assign({}, D.defaultSettings(), clone(R)) : L, O=remoteWins? L : R;
  const oPristine=!(O&&O.updatedAt); // nikdy neupravené výchozí nastavení (nové zařízení) – fáze z něj jen pokud v nich někdo je
  D.migrateSettings(W);
  if(!O) return W;
  const tomb=new Set([...(W.deletedStages||[]), ...(O.deletedStages||[])]);
  W.deletedStages=[...tomb];
  W.stageArchive=Object.assign({}, O.stageArchive||{}, W.stageArchive||{});
  ["klient","nabor"].forEach(r=>{
    const PW=W.pipelines&&W.pipelines[r], PO=O.pipelines&&O.pipelines[r]; if(!PW||!PO) return;
    PO.stages.forEach((st,i)=>{
      if(tomb.has(st.id) || PW.stages.some(x=>x.id===st.id)) return;
      if(oPristine && !(used&&used.has(st.id))) return;
      W.stageArchive[st.id]={role:r, name:st.name};
      if(PW.stages.some(x=>D.norm(x.name)===D.norm(st.name))) return; // stejný název → lidi přemapuje remapOrphans
      const prev=i>0? PW.stages.findIndex(x=>x.id===PO.stages[i-1].id) : -1;
      PW.stages.splice(prev>=0? prev+1 : PW.stages.length, 0, Object.assign({}, st));
    });
  });
  D.archiveStages(W);
  return W;
}
// Lidé s fází, která v nastavení není: přiřadí podle názvu (z paměti fází), případně fázi vrátí do procesu
function remapOrphans(people, S){
  const A=S.stageArchive||{};
  return people.map(p=>{
    let changed=false; const roles=Object.assign({}, p.roles);
    ["klient","nabor"].forEach(r=>{
      const P=S.pipelines&&S.pipelines[r]; if(!roles[r]||!P) return;
      const id=roles[r].stage; if(P.stages.some(x=>x.id===id)) return;
      const a=A[id]; if(!a) return;
      let nw=P.stages.find(x=>D.norm(x.name)===D.norm(a.name));
      if(!nw){ P.stages.push({id, name:a.name, metric:""}); S.deletedStages=(S.deletedStages||[]).filter(x=>x!==id); return; }
      roles[r]=Object.assign({}, roles[r], {stage:nw.id}); changed=true;
    });
    return changed? Object.assign({}, p, {roles, updatedAt:D.now()}) : p;
  });
}
function merge(local, remote){
  if(!remote || !remote.people) return local;
  const out=Object.assign({}, local);
  out.people=mergeById(local.people, remote.people);
  out.events=mergeById(local.events, remote.events);
  const used=new Set(); out.people.forEach(p=>["klient","nabor"].forEach(r=>{ if(p.roles&&p.roles[r]) used.add(p.roles[r].stage); }));
  out.settings=mergeSettings(local.settings, remote.settings, used);
  out.people=remapStages(out.people, local.settings, out.settings);
  out.people=remapOrphans(out.people, out.settings);
  // fáze smazané na jiném zařízení odebrat, pokud v nich nikdo není
  const tomb=new Set(out.settings.deletedStages||[]);
  if(tomb.size) ["klient","nabor"].forEach(r=>{ const P=out.settings.pipelines[r]; if(!P) return;
    const used=new Set(out.people.filter(p=>p.roles&&p.roles[r]).map(p=>p.roles[r].stage));
    const keep=P.stages.filter(x=>!tomb.has(x.id)||used.has(x.id)); if(keep.length && keep.length!==P.stages.length) P.stages=keep; });
  return out;
}
const core = s => JSON.stringify({s:s.settings,p:s.people,e:s.events});

/* ---------- Šifrování dat na Disku vlastním heslem (end-to-end) ---------- */
const te=new TextEncoder(), td=new TextDecoder();
const b64=buf=>{ let s=""; const a=new Uint8Array(buf); for(let i=0;i<a.length;i+=0x8000) s+=String.fromCharCode.apply(null,a.subarray(i,i+0x8000)); return btoa(s); };
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const E2E_ITER=600000;
async function deriveRaw(pass, saltB64, iter){
  const base=await crypto.subtle.importKey("raw", te.encode(pass), "PBKDF2", false, ["deriveBits"]);
  return b64(await crypto.subtle.deriveBits({name:"PBKDF2", salt:unb64(saltB64), iterations:iter||E2E_ITER, hash:"SHA-256"}, base, 256));
}
const aesKey=rawB64=>crypto.subtle.importKey("raw", unb64(rawB64), {name:"AES-GCM"}, false, ["encrypt","decrypt"]);
async function encryptPayload(obj, e2e){
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const ct=await crypto.subtle.encrypt({name:"AES-GCM", iv}, await aesKey(e2e.key), te.encode(JSON.stringify(obj)));
  return {ovbkEncrypted:1, kdf:"PBKDF2-SHA256", iter:e2e.iter||E2E_ITER, salt:e2e.salt, iv:b64(iv), ct:b64(ct), savedAt:D.now()};
}
async function decryptPayload(file, keyB64){
  const pt=await crypto.subtle.decrypt({name:"AES-GCM", iv:unb64(file.iv)}, await aesKey(keyB64), unb64(file.ct));
  return JSON.parse(td.decode(pt));
}

/* Obrazovka pro klienta na druhém zařízení: jeden malý soubor ve složce aplikace, přes který se předává stav analýzy */
let screenId=null;
const SCREEN_API={
  ok(){ return G.configured() && G.everSignedIn(); },
  async id(){
    if(screenId) return screenId; await G.token();
    const q=encodeURIComponent(`appProperties has { key='ovbk' and value='screen' } and trashed=false`);
    const l=await api(`${DRIVE}/files?q=${q}&fields=files(id)&spaces=drive`);
    if(l.files&&l.files[0]) return screenId=l.files[0].id;
    const folder=await appFolder();
    return screenId=(await api(`${DRIVE}/files?fields=id`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:"obrazovka-klienta.json",mimeType:"application/json",parents:[folder],appProperties:{ovbk:"screen"}})})).id;
  },
  // Když je zapnuté šifrování heslem, šifruje se i tenhle soubor stejným klíčem.
  async write(obj){ const id=await this.id(), e2e=STORE.state.sync&&STORE.state.sync.e2e; const body=e2e&&e2e.enabled&&e2e.key? await encryptPayload(obj, e2e) : obj;
    await api(`${UPLOAD}/files/${id}?uploadType=media&fields=id`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}); },
  async read(){ const id=await this.id(); const t=await (await api(`${DRIVE}/files/${id}?alt=media`,null,true)).text(); let o=null; try{ o=t? JSON.parse(t) : null; }catch(e){ return null; }
    if(o && o.ovbkEncrypted){ const e2e=STORE.state.sync&&STORE.state.sync.e2e; if(!e2e||!e2e.key||e2e.salt!==o.salt) return null; try{ o=await decryptPayload(o, e2e.key); }catch(e){ return null; } }
    return o; }
};

const SYNC = {
  files:FILES_API,
  screen:SCREEN_API,
  status:"off",
  configured(){ return G.configured(); },
  onStatus(f){ statusListeners.push(f); },
  init(){ G.init(); },
  account(){ return G.everSignedIn()? {username:G.email()||"Google účet"} : null; },
  async login(){ await G.request(); return this.sync(); },
  logout(){ G.signOut(); setStatus("signedout"); },
  lastError(){ return lastError; },
  async sync(){
    if(!STORE.isUnlocked()) return;
    if(!G.configured()){ setStatus("off"); return; }
    if(!G.everSignedIn()){ setStatus("signedout"); return; }
    if(!G.valid()){ setStatus("needtap"); return; }
    if(!navigator.onLine){ setStatus("offline"); return; }
    if(syncing){ pending=true; return; }
    syncing=true; setStatus("syncing");
    try{
      const id=await findOrCreateFile();
      for(let attempt=0; attempt<3; attempt++){
        const v1=(await api(`${DRIVE}/files/${id}?fields=version`)).version;
        const txt=await (await api(`${DRIVE}/files/${id}?alt=media`,null,true)).text();
        let remote=null; try{ remote=txt? JSON.parse(txt) : null; }catch(e){ remote=null; }
        const sy=STORE.state.sync;
        if(remote && remote.ovbkEncrypted){
          if(!sy.e2e || !sy.e2e.key || sy.e2e.salt!==remote.salt){ setStatus("needkey"); lastError="Data na Disku jsou zašifrovaná – zadej šifrovací heslo v Nastavení"; syncing=false; return; }
          try{ remote=await decryptPayload(remote, sy.e2e.key); }
          catch(e){ setStatus("needkey"); lastError="Šifrovací heslo nesedí – zadej ho znovu v Nastavení"; syncing=false; return; }
        } else if(remote && remote.e2eDisabledAt && sy.e2e && sy.e2e.enabled && remote.e2eDisabledAt>(sy.e2e.changedAt||"")){
          sy.e2e=Object.assign({}, sy.e2e, {enabled:false, changedAt:remote.e2eDisabledAt}); // šifrování bylo vypnuto na jiném zařízení
        }
        const merged=merge(STORE.state, remote);
        Object.assign(STORE.state, {people:merged.people, events:merged.events, settings:merged.settings});
        const wantEnc=!!(sy.e2e && sy.e2e.enabled);
        if(!remote || core(remote)!==core(STORE.state) || wantEnc!==!!(txt && txt.indexOf('"ovbkEncrypted"')>=0)){
          const v2=(await api(`${DRIVE}/files/${id}?fields=version`)).version;
          if(v2!==v1) continue; // mezitím uložilo jiné zařízení → znovu sloučit
          await api(`${UPLOAD}/files/${id}?uploadType=media&fields=id`,{method:"PATCH",headers:{"Content-Type":"application/json"},
            body:JSON.stringify(await (async()=>{ const obj={version:1, savedAt:D.now(), settings:STORE.state.settings, people:STORE.state.people, events:STORE.state.events}; if(!wantEnc && sy.e2e && sy.e2e.changedAt) obj.e2eDisabledAt=sy.e2e.changedAt; return wantEnc? encryptPayload(obj, sy.e2e) : obj; })())});
        }
        break;
      }
      STORE.state.sync.last=D.now(); await STORE.persist();
      lastError=""; setStatus("ok");
      this.autoBackup().catch(()=>{ STORE.state.sync.backupCheck=""; });
      if(window.APP && APP.refresh) APP.refresh();
    }catch(e){ lastError=String(e.message||e); setStatus(e.needTap?"needtap":"error"); }
    finally{ syncing=false; if(pending){ pending=false; setTimeout(()=>this.sync(),500); } }
  },
  // Lidé, jejichž fáze v aktuálním nastavení neexistuje
  orphanCount(){ const S=STORE.state.settings; let n=0; STORE.people().forEach(p=>["klient","nabor"].forEach(r=>{ if(p.roles[r] && !S.pipelines[r].stages.some(x=>x.id===p.roles[r].stage)) n++; })); return n; },
  // Najde ve starších verzích souboru na Disku fáze, ke kterým lidé patří, a vrátí je (nic stávajícího nemaže)
  async repairStages(){
    const S=STORE.state.settings; D.archiveStages(S);
    const missing=()=>{ const m=new Set(); STORE.people().forEach(p=>["klient","nabor"].forEach(r=>{ if(p.roles[r] && !S.pipelines[r].stages.some(x=>x.id===p.roles[r].stage) && !S.stageArchive[p.roles[r].stage]) m.add(p.roles[r].stage); })); return m; };
    const before=this.orphanCount();
    let need=missing(); const found={};
    if(need.size){
      const id=await findOrCreateFile(), sy=STORE.state.sync;
      const revs=((await api(`${DRIVE}/files/${id}/revisions?fields=revisions(id,modifiedTime)&pageSize=200`)).revisions||[]).reverse();
      let checked=0;
      for(const rv of revs){
        if(!need.size || checked++>120) break;
        try{
          let f=JSON.parse(await (await api(`${DRIVE}/files/${id}/revisions/${rv.id}?alt=media`,null,true)).text());
          if(f.ovbkEncrypted){ if(!sy.e2e || !sy.e2e.key || sy.e2e.salt!==f.salt) continue; f=await decryptPayload(f, sy.e2e.key); }
          if(!f.settings || !f.settings.pipelines) continue;
          ["klient","nabor"].forEach(r=>{ const P=f.settings.pipelines[r]; if(!P) return;
            P.stages.forEach((st,i)=>{ if(need.has(st.id)){ found[st.id]={role:r, name:st.name, metric:st.metric||"", prev:P.stages.slice(0,i).map(x=>x.id).reverse()}; need.delete(st.id); } }); });
        }catch(e){ if(e.needTap) throw e; }
      }
    }
    // nalezené fáze: stejný název už je → jen paměť (lidé se přemapují); jinak fázi vrátit na původní místo
    Object.entries(found).forEach(([sid,f])=>{
      S.stageArchive[sid]={role:f.role, name:f.name};
      const P=S.pipelines[f.role]; if(P.stages.some(x=>D.norm(x.name)===D.norm(f.name))) return;
      const pi=f.prev.map(id=>P.stages.findIndex(x=>x.id===id)).find(i=>i>=0);
      P.stages.splice(pi>=0? pi+1 : P.stages.length, 0, {id:sid, name:f.name, metric:f.metric});
      S.deletedStages=(S.deletedStages||[]).filter(x=>x!==sid);
    });
    STORE.state.people=remapOrphans(STORE.state.people, S);
    const left=this.orphanCount();
    if(left!==before){ STORE.settingsChanged(); await this.sync(); }
    return {fixed:before-left, left};
  },
  // ---- Týdenní zálohy (samostatné soubory ve složce aplikace) ----
  async backups(){
    const q=encodeURIComponent(`appProperties has { key='ovbk' and value='backup' } and trashed=false`);
    const l=await api(`${DRIVE}/files?q=${q}&fields=files(id,name,createdTime)&orderBy=createdTime desc&spaces=drive&pageSize=50`);
    return (l.files||[]).map(f=>Object.assign(f,{label:new Date(f.createdTime).toLocaleString("cs-CZ",{day:"numeric",month:"numeric",year:"numeric",hour:"2-digit",minute:"2-digit"})}));
  },
  async backupNow(){
    const id=await findOrCreateFile(), sy=STORE.state.sync;
    const parent=((await api(`${DRIVE}/files/${id}?fields=parents`)).parents||[])[0];
    const obj={version:1, savedAt:D.now(), backup:true, settings:STORE.state.settings, people:STORE.state.people, events:STORE.state.events};
    const body=JSON.stringify(sy.e2e && sy.e2e.enabled? await encryptPayload(obj, sy.e2e) : obj);
    const nf=await api(`${DRIVE}/files?fields=id`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:`zaloha-${D.today()}.json`,mimeType:"application/json",parents:parent?[parent]:undefined,appProperties:{ovbk:"backup"}})});
    await api(`${UPLOAD}/files/${nf.id}?uploadType=media&fields=id`,{method:"PATCH",headers:{"Content-Type":"application/json"},body});
    sy.lastBackup=D.now(); STORE.changed();
    const all=await this.backups(); for(const f of all.slice(8)){ try{ await api(`${DRIVE}/files/${f.id}`,{method:"DELETE"}); }catch(e){} }
    return nf.id;
  },
  async autoBackup(){
    const sy=STORE.state.sync; if(sy.backupCheck===D.today()) return; sy.backupCheck=D.today();
    const l=await this.backups(); const last=l[0]? l[0].createdTime : "";
    if(!last || Date.now()-new Date(last).getTime() > 7*864e5) await this.backupNow();
  },
  async restoreBackup(fileId){
    const sy=STORE.state.sync;
    let f=JSON.parse(await (await api(`${DRIVE}/files/${fileId}?alt=media`,null,true)).text());
    if(f.ovbkEncrypted){ if(!sy.e2e || !sy.e2e.key || sy.e2e.salt!==f.salt) throw new Error("záloha je zašifrovaná jiným heslem"); f=await decryptPayload(f, sy.e2e.key); }
    if(!f.people) throw new Error("soubor není záloha");
    await this.backupNow(); // současný stav pro jistotu
    const t=D.now(), byId=new Map(STORE.state.people.map(p=>[p.id,p]));
    f.people.forEach(p=>byId.set(p.id, Object.assign({}, p, {updatedAt:t})));
    const ev=new Map(STORE.state.events.map(e=>[e.id,e])); (f.events||[]).forEach(e=>ev.set(e.id, Object.assign({}, e, {updatedAt:t})));
    const bs=Object.assign({}, f.settings||{}, {updatedAt:t});
    STORE.state.settings=mergeSettings(STORE.state.settings, bs, new Set());
    STORE.state.people=remapOrphans([...byId.values()], STORE.state.settings);
    STORE.state.events=[...ev.values()];
    STORE.changed(); await this.sync();
    return f.people.filter(p=>!p.deleted).length;
  },
  e2eEnabled(){ const e=STORE.state.sync.e2e; return !!(e && e.enabled); },
  async e2eEnable(pass){
    const salt=b64(crypto.getRandomValues(new Uint8Array(16)));
    STORE.state.sync.e2e={enabled:true, changedAt:D.now(), salt, iter:E2E_ITER, key:await deriveRaw(pass, salt, E2E_ITER)};
    await STORE.persist(); return this.sync();
  },
  // Zadání hesla na dalším zařízení: sůl vezme ze souboru na Disku a ověří dešifrováním
  async e2eUnlock(pass){
    const id=await findOrCreateFile();
    const file=JSON.parse(await (await api(`${DRIVE}/files/${id}?alt=media`,null,true)).text());
    if(!file.ovbkEncrypted) throw new Error("Data na Disku nejsou zašifrovaná");
    const key=await deriveRaw(pass, file.salt, file.iter);
    await decryptPayload(file, key); // vyhodí chybu při špatném hesle
    STORE.state.sync.e2e={enabled:true, changedAt:D.now(), salt:file.salt, iter:file.iter, key};
    await STORE.persist(); return this.sync();
  },
  // Nové zařízení (zamykací obrazovka): přihlásit Googlem a přečíst nastavení z Disku, bez zápisu a bez lokálních dat
  async peekRemote(){
    await G.request();
    const q=encodeURIComponent(`appProperties has { key='ovbk' and value='data' } and trashed=false`);
    const l=await api(`${DRIVE}/files?q=${q}&fields=files(id)&orderBy=modifiedTime desc&spaces=drive`);
    const id=l.files&&l.files[0]&&l.files[0].id; if(!id) return null;
    localStorage.setItem(LS_FILE,id);
    const t=await (await api(`${DRIVE}/files/${id}?alt=media`,null,true)).text(); let o=null; try{ o=t? JSON.parse(t) : null; }catch(e){ return null; }
    if(o && o.ovbkEncrypted) return {encrypted:true, open:async pass=>(await decryptPayload(o, await deriveRaw(pass, o.salt, o.iter))).settings||{}};
    return o? {settings:o.settings||{}} : null;
  },
  async e2eDisable(){ STORE.state.sync.e2e=Object.assign({}, STORE.state.sync.e2e, {enabled:false, changedAt:D.now()}); await STORE.persist(); return this.sync(); },
  // Po vypršení přihlášení: první ťuknutí kamkoli v aplikaci ho obnoví (okno Google se mihne a zavře)
  async tapRefresh(){ try{ await G.request(); await this.sync(); }catch(e){ lastError=e.message; setStatus("needtap"); } }
};

/* ---------- Google Tasks ---------- */
let listIdCache=null;
async function gt(path, opt){
  if(!G.valid()) await G.request();
  return api("https://tasks.googleapis.com/tasks/v1/"+path, Object.assign({}, opt, {headers:{"Content-Type":"application/json"}}));
}
function chosenList(){ const t=STORE.state&&STORE.state.settings&&STORE.state.settings.tasksList; return t&&t.id? t : null; }
async function listId(){
  const ch=chosenList(); if(ch) return ch.id;
  if(listIdCache) return listIdCache;
  const l=await gt("users/@me/lists?maxResults=100");
  const f=(l.items||[]).find(x=>x.title===C.tasksListName);
  listIdCache = f? f.id : (await gt("users/@me/lists",{method:"POST",body:JSON.stringify({title:C.tasksListName})})).id;
  return listIdCache;
}
// Přesune jeden úkol do jiného seznamu (Tasks API move, jinak kopie + smazání). Vrací nové ID nebo "" když úkol už neexistuje.
async function moveTask(from, to, id){
  try{ const r=await gt(`lists/${from}/tasks/${id}/move?destinationTasklist=${encodeURIComponent(to)}`,{method:"POST"}); if(r&&r.id) return r.id; }catch(e){ if(e.needTap) throw e; }
  let t; try{ t=await gt(`lists/${from}/tasks/${id}`); }catch(e){ if(e.needTap) throw e; return ""; }
  if(!t||t.deleted) return "";
  const n=await gt(`lists/${to}/tasks`,{method:"POST",body:JSON.stringify({title:t.title,notes:t.notes,due:t.due,status:t.status})});
  try{ await gt(`lists/${from}/tasks/${id}`,{method:"DELETE"}); }catch(e){}
  return n.id;
}
const GT = {
  configured(){ return G.configured(); },
  init(){},
  current(){ const ch=chosenList(); return ch? ch.title : C.tasksListName; },
  async lists(){ const l=await gt("users/@me/lists?maxResults=100"); return (l.items||[]).map(x=>({id:x.id,title:x.title})); },
  // Přepne seznam a přesune do něj všechny úkoly, které aplikace vytvořila
  async switchList(id, title){
    const from=await listId(); let moved=0, gone=0;
    if(from!==id){
      for(const p of STORE.state.people){ if(p.deleted) continue; let ch=false;
        if(p.nextTaskId){ const n=await moveTask(from,id,p.nextTaskId); n?moved++:gone++; p.nextTaskId=n; ch=true; }
        for(const pr of (p.products||[])) if(pr.taskId){ const n=await moveTask(from,id,pr.taskId); n?moved++:gone++; pr.taskId=n; ch=true; }
        if(ch) p.updatedAt=D.now();
      }
    }
    STORE.state.settings.tasksList={id,title}; listIdCache=null; STORE.settingsChanged();
    return {moved, gone};
  },
  async upsert(taskId, title, notes, dateIso){
    const lid=await listId();
    const body=JSON.stringify({title, notes, due:dateIso+"T00:00:00.000Z", status:"needsAction"});
    if(taskId){ try{ return (await gt(`lists/${lid}/tasks/${taskId}`,{method:"PATCH",body})).id; }catch(e){ if(e.needTap) throw e; } }
    return (await gt(`lists/${lid}/tasks`,{method:"POST",body})).id;
  },
  async complete(taskId){ if(!taskId) return; const lid=await listId(); await gt(`lists/${lid}/tasks/${taskId}`,{method:"PATCH",body:JSON.stringify({status:"completed"})}); },
  async remove(taskId){ if(!taskId) return; const lid=await listId(); try{ await gt(`lists/${lid}/tasks/${taskId}`,{method:"DELETE"}); }catch(e){} }
};

/* ---------- Google Kalendář ---------- */
const CAL="https://www.googleapis.com/calendar/v3";
const GCAL={
  async lists(){ if(!G.valid()) await G.request(); const l=await api(`${CAL}/users/me/calendarList?minAccessRole=writer&maxResults=250`); return (l.items||[]).map(x=>({id:x.id,title:x.summaryOverride||x.summary,primary:!!x.primary})); },
  async upsert(calId, eventId, body){
    if(!G.valid()) await G.request();
    const base=`${CAL}/calendars/${encodeURIComponent(calId)}/events`;
    if(eventId){ try{ return (await api(`${base}/${encodeURIComponent(eventId)}`,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)})).id; }catch(e){ if(e.needTap||e.needScope||e.apiOff) throw e; } }
    return (await api(base,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)})).id;
  },
  async remove(calId, eventId){ if(!eventId) return; if(!G.valid()) await G.request(); try{ await api(`${CAL}/calendars/${encodeURIComponent(calId)}/events/${encodeURIComponent(eventId)}`,{method:"DELETE"}); }catch(e){ if(e.needTap) throw e; } }
};

window.SYNC=SYNC; window.GT=GT; window.GCAL=GCAL; window.GAUTH=G; window.SYNC_MERGE=merge;
})();
