/* Úložiště a připomínky přes Google: data na Google Disku, připomínky v Google Tasks.
   Aplikace vidí jen soubory, které sama vytvořila (oprávnění drive.file), nic jiného na tvém Disku.
   Tento soubor je jediné místo, které řeší vzdálené úložiště – při přechodu na vlastní server se vymění jen on. */
(function(){
const C=window.APP_CONFIG||{};
const SCOPES="https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/tasks email";
const DRIVE="https://www.googleapis.com/drive/v3", UPLOAD="https://www.googleapis.com/upload/drive/v3";
const LS_TOK="ovbk.g.tok", LS_OK="ovbk.g.ok", LS_FILE="ovbk.g.file", LS_EMAIL="ovbk.g.email";
let client=null, waiting=[], syncing=false, pending=false, lastError="";
const statusListeners=[];
function setStatus(s){ SYNC.status=s; statusListeners.forEach(f=>f(s)); }

/* ---------- Přihlášení Google (Google Identity Services) ---------- */
const G = {
  configured(){ return !!C.googleClientId; },
  init(){
    if(!this.configured() || (window.google&&google.accounts)) return;
    const s=document.createElement("script"); s.src="https://accounts.google.com/gsi/client"; s.async=true;
    s.onload=()=>{ client=google.accounts.oauth2.initTokenClient({ client_id:C.googleClientId, scope:SCOPES,
      callback:async r=>{
        if(r.access_token){
          localStorage.setItem(LS_TOK, JSON.stringify({t:r.access_token, exp:Date.now()+(r.expires_in-120)*1000}));
          localStorage.setItem(LS_OK,"1");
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
  // Musí se volat z kliknutí (prohlížeč jinak okno Google zablokuje)
  request(){
    return new Promise((res,rej)=>{
      if(!client) return rej(new Error("Google se ještě načítá, zkus to za chvilku"));
      waiting.push(err=>err?rej(err):res(G.valid()));
      client.requestAccessToken({prompt: G.everSignedIn()? "" : "consent"});
    });
  },
  async token(){ return G.valid() || G.request(); },
  signOut(){
    const t=G.valid(); if(t && window.google) try{ google.accounts.oauth2.revoke(t,()=>{}); }catch(e){}
    [LS_TOK,LS_OK,LS_FILE,LS_EMAIL].forEach(k=>localStorage.removeItem(k));
  }
};

async function api(url, opt, raw){
  const t=G.valid(); if(!t) throw Object.assign(new Error("Je potřeba obnovit přihlášení Google"),{needTap:true});
  const r=await fetch(url, Object.assign({}, opt, {headers:Object.assign({Authorization:"Bearer "+t}, (opt&&opt.headers)||{})}));
  if(r.status===401){ localStorage.removeItem(LS_TOK); throw Object.assign(new Error("Přihlášení Google vypršelo"),{needTap:true}); }
  if(r.status===204) return null;
  if(!r.ok) throw new Error("Google Disk: "+r.status);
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

function mergeById(a, b){
  const m=new Map(); (a||[]).forEach(x=>m.set(x.id,x));
  (b||[]).forEach(x=>{ const y=m.get(x.id); if(!y || (x.updatedAt||"")>(y.updatedAt||"")) m.set(x.id,x); });
  return [...m.values()];
}
function merge(local, remote){
  if(!remote || !remote.people) return local;
  const out=Object.assign({}, local);
  out.people=mergeById(local.people, remote.people);
  out.events=mergeById(local.events, remote.events);
  out.settings=((remote.settings&&remote.settings.updatedAt)||"")>((local.settings&&local.settings.updatedAt)||"") ? Object.assign({}, D.defaultSettings(), remote.settings) : local.settings;
  return out;
}
const core = s => JSON.stringify({s:s.settings,p:s.people,e:s.events});

const SYNC = {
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
        const merged=merge(STORE.state, remote);
        Object.assign(STORE.state, {people:merged.people, events:merged.events, settings:merged.settings});
        if(!remote || core(remote)!==core(STORE.state)){
          const v2=(await api(`${DRIVE}/files/${id}?fields=version`)).version;
          if(v2!==v1) continue; // mezitím uložilo jiné zařízení → znovu sloučit
          await api(`${UPLOAD}/files/${id}?uploadType=media&fields=id`,{method:"PATCH",headers:{"Content-Type":"application/json"},
            body:JSON.stringify({version:1, savedAt:D.now(), settings:STORE.state.settings, people:STORE.state.people, events:STORE.state.events})});
        }
        break;
      }
      STORE.state.sync.last=D.now(); await STORE.persist();
      lastError=""; setStatus("ok");
      if(window.APP && APP.refresh) APP.refresh();
    }catch(e){ lastError=String(e.message||e); setStatus(e.needTap?"needtap":"error"); }
    finally{ syncing=false; if(pending){ pending=false; setTimeout(()=>this.sync(),500); } }
  },
  // Po vypršení přihlášení: první ťuknutí kamkoli v aplikaci ho obnoví (okno Google se mihne a zavře)
  async tapRefresh(){ try{ await G.request(); await this.sync(); }catch(e){ lastError=e.message; setStatus("needtap"); } }
};

/* ---------- Google Tasks ---------- */
let listIdCache=null;
async function gt(path, opt){
  if(!G.valid()) await G.request();
  return api("https://tasks.googleapis.com/tasks/v1/"+path, Object.assign({}, opt, {headers:{"Content-Type":"application/json"}}));
}
async function listId(){
  if(listIdCache) return listIdCache;
  const l=await gt("users/@me/lists?maxResults=100");
  const f=(l.items||[]).find(x=>x.title===C.tasksListName);
  listIdCache = f? f.id : (await gt("users/@me/lists",{method:"POST",body:JSON.stringify({title:C.tasksListName})})).id;
  return listIdCache;
}
const GT = {
  configured(){ return G.configured(); },
  init(){},
  async upsert(taskId, title, notes, dateIso){
    const lid=await listId();
    const body=JSON.stringify({title, notes, due:dateIso+"T00:00:00.000Z", status:"needsAction"});
    if(taskId){ try{ return (await gt(`lists/${lid}/tasks/${taskId}`,{method:"PATCH",body})).id; }catch(e){ if(e.needTap) throw e; } }
    return (await gt(`lists/${lid}/tasks`,{method:"POST",body})).id;
  },
  async complete(taskId){ if(!taskId) return; const lid=await listId(); await gt(`lists/${lid}/tasks/${taskId}`,{method:"PATCH",body:JSON.stringify({status:"completed"})}); },
  async remove(taskId){ if(!taskId) return; const lid=await listId(); try{ await gt(`lists/${lid}/tasks/${taskId}`,{method:"DELETE"}); }catch(e){} }
};

window.SYNC=SYNC; window.GT=GT; window.GAUTH=G; window.SYNC_MERGE=merge;
})();
