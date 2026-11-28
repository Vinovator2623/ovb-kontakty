/* Synchronizace s OneDrive (Microsoft Graph) a připomínky v Google Tasks */
(function(){
const C=window.APP_CONFIG||{};
const SCOPES=["Files.ReadWrite","User.Read"];
const GRAPH="https://graph.microsoft.com/v1.0";
let msal=null, msalReady=null, syncing=false, pending=false, lastError="";
const statusListeners=[];

function setStatus(s){ SYNC.status=s; statusListeners.forEach(f=>f(s)); }

function initMsal(){
  if(!C.msClientId || !window.msal) return Promise.resolve(null);
  if(msalReady) return msalReady;
  msal=new window.msal.PublicClientApplication({
    auth:{ clientId:C.msClientId, authority:"https://login.microsoftonline.com/common",
           redirectUri: location.origin+location.pathname },
    cache:{ cacheLocation:"localStorage" }
  });
  msalReady=msal.initialize().then(()=>msal.handleRedirectPromise()).then(res=>{
    if(res && res.account) msal.setActiveAccount(res.account);
    else { const a=msal.getAllAccounts(); if(a.length) msal.setActiveAccount(a[0]); }
    return msal;
  }).catch(e=>{ lastError=String(e.message||e); return msal; });
  return msalReady;
}

async function token(){
  await initMsal(); if(!msal) throw new Error("Microsoft není nastavený");
  const account=msal.getActiveAccount(); if(!account) throw new Error("Nepřihlášeno");
  try{ return (await msal.acquireTokenSilent({scopes:SCOPES, account})).accessToken; }
  catch(e){ await msal.acquireTokenRedirect({scopes:SCOPES, account}); throw e; }
}
const itemUrl = () => `${GRAPH}/me/drive/root:/${encodeURI(C.dataPath)}`;

function mergeById(a, b){
  const m=new Map(); (a||[]).forEach(x=>m.set(x.id,x));
  (b||[]).forEach(x=>{ const y=m.get(x.id); if(!y || (x.updatedAt||"")>(y.updatedAt||"")) m.set(x.id,x); });
  return [...m.values()];
}
function merge(local, remote){
  if(!remote) return local;
  const out=Object.assign({}, local);
  out.people=mergeById(local.people, remote.people);
  out.events=mergeById(local.events, remote.events);
  out.settings=((remote.settings&&remote.settings.updatedAt)||"")>((local.settings&&local.settings.updatedAt)||"") ? Object.assign({}, D.defaultSettings(), remote.settings) : local.settings;
  return out;
}
const payload = s => JSON.stringify({version:s.version, savedAt:D.now(), settings:s.settings, people:s.people, events:s.events});

const SYNC = {
  status:"off",
  configured(){ return !!C.msClientId; },
  onStatus(f){ statusListeners.push(f); },
  init(){ return initMsal(); },
  account(){ return msal && msal.getActiveAccount(); },
  async login(){ await initMsal(); if(!msal) throw new Error("Chybí msClientId v config.js"); await msal.loginRedirect({scopes:SCOPES, prompt:"select_account"}); },
  async logout(){ await initMsal(); if(msal){ const a=msal.getActiveAccount(); await msal.logoutRedirect({account:a, postLogoutRedirectUri:location.origin+location.pathname}); } },
  lastError(){ return lastError; },
  async sync(){
    if(!STORE.isUnlocked()) return;
    await initMsal();
    if(!msal || !msal.getActiveAccount()){ setStatus(this.configured()?"signedout":"off"); return; }
    if(!navigator.onLine){ setStatus("offline"); return; }
    if(syncing){ pending=true; return; }
    syncing=true; setStatus("syncing");
    try{
      for(let attempt=0; attempt<3; attempt++){
        const t=await token();
        let remote=null, etag=null;
        const meta=await fetch(itemUrl(), {headers:{Authorization:"Bearer "+t}});
        if(meta.ok){
          const j=await meta.json(); etag=j.eTag;
          const dl=await fetch(j["@microsoft.graph.downloadUrl"]);
          remote=await dl.json();
        } else if(meta.status!==404) throw new Error("OneDrive: "+meta.status);
        const merged=merge(STORE.state, remote);
        Object.assign(STORE.state, {people:merged.people, events:merged.events, settings:merged.settings});
        const body=payload(STORE.state);
        const remoteBody = remote ? payload(Object.assign({}, remote, {version:remote.version})) : null;
        const same = remote && JSON.stringify({s:remote.settings,p:remote.people,e:remote.events})===JSON.stringify({s:STORE.state.settings,p:STORE.state.people,e:STORE.state.events});
        if(!same){
          const h={Authorization:"Bearer "+t, "Content-Type":"application/json"};
          if(etag) h["If-Match"]=etag;
          const put=await fetch(itemUrl()+":/content", {method:"PUT", headers:h, body});
          if(put.status===412) continue; // mezitím změna z jiného zařízení → znovu sloučit
          if(!put.ok) throw new Error("OneDrive uložení: "+put.status);
        }
        STORE.state.sync.last=D.now(); await STORE.persist();
        lastError=""; setStatus("ok"); break;
      }
      if(window.APP && APP.refresh) APP.refresh();
    }catch(e){ lastError=String(e.message||e); setStatus("error"); }
    finally{ syncing=false; if(pending){ pending=false; setTimeout(()=>this.sync(),500); } }
  }
};

/* ---------- Google Tasks ---------- */
let gTok=null, gExp=0, gClient=null, gWaiting=[], gListId=null;
function loadGis(){
  if(!C.googleClientId || window.google&&google.accounts) return;
  const s=document.createElement("script"); s.src="https://accounts.google.com/gsi/client"; s.async=true; s.defer=true;
  s.onload=()=>{ gClient=google.accounts.oauth2.initTokenClient({ client_id:C.googleClientId, scope:"https://www.googleapis.com/auth/tasks",
      callback:(r)=>{ if(r.access_token){ gTok=r.access_token; gExp=Date.now()+(r.expires_in-60)*1000; } const w=gWaiting; gWaiting=[]; w.forEach(f=>f(r.access_token?null:new Error(r.error||"Google odmítl"))); } }); };
  document.head.appendChild(s);
}
function gToken(){
  return new Promise((res,rej)=>{
    if(gTok && Date.now()<gExp) return res(gTok);
    if(!gClient) return rej(new Error("Google není nastavený nebo se ještě načítá"));
    gWaiting.push(err=>err?rej(err):res(gTok));
    gClient.requestAccessToken({prompt: localStorage.getItem("ovbk.g.ok")?"":"consent"});
  });
}
async function gfetch(path, opt){
  const t=await gToken(); localStorage.setItem("ovbk.g.ok","1");
  const r=await fetch("https://tasks.googleapis.com/tasks/v1/"+path, Object.assign({}, opt, {headers:{Authorization:"Bearer "+t,"Content-Type":"application/json"}}));
  if(r.status===204) return null;
  if(!r.ok) throw new Error("Google Tasks: "+r.status);
  return r.json();
}
async function listId(){
  if(gListId) return gListId;
  const l=await gfetch("users/@me/lists?maxResults=100");
  const f=(l.items||[]).find(x=>x.title===C.tasksListName);
  gListId = f? f.id : (await gfetch("users/@me/lists",{method:"POST",body:JSON.stringify({title:C.tasksListName})})).id;
  return gListId;
}
const GT = {
  configured(){ return !!C.googleClientId; },
  init: loadGis,
  // Vytvoří nebo aktualizuje úkol; vrací id úkolu
  async upsert(taskId, title, notes, dateIso){
    const lid=await listId();
    const body=JSON.stringify({title, notes, due:dateIso+"T00:00:00.000Z"});
    if(taskId){
      try{ const r=await gfetch(`lists/${lid}/tasks/${taskId}`,{method:"PATCH",body}); return r.id; }catch(e){ /* smazaný → vytvořit nový */ }
    }
    return (await gfetch(`lists/${lid}/tasks`,{method:"POST",body})).id;
  },
  async complete(taskId){ if(!taskId) return; const lid=await listId(); await gfetch(`lists/${lid}/tasks/${taskId}`,{method:"PATCH",body:JSON.stringify({status:"completed"})}); },
  async remove(taskId){ if(!taskId) return; const lid=await listId(); try{ await gfetch(`lists/${lid}/tasks/${taskId}`,{method:"DELETE"}); }catch(e){} }
};

window.SYNC=SYNC; window.GT=GT; window.SYNC_MERGE=merge;
})();
