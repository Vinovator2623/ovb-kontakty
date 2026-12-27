/* Lokální úložiště šifrované PINem (AES-GCM, klíč z PINu přes PBKDF2) */
(function(){
const LS_DATA="ovbk.data.v1", LS_META="ovbk.meta.v1";
const enc=new TextEncoder(), dec=new TextDecoder();
// Po částech: při stovkách kontaktů by jedno velké volání spadlo a data by se neuložila
const b64=buf=>{ let s=""; const a=new Uint8Array(buf); for(let i=0;i<a.length;i+=0x8000) s+=String.fromCharCode.apply(null,a.subarray(i,i+0x8000)); return btoa(s); };
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
let key=null, saveTimer=null;
// IndexedDB – bez limitu 5 MB (localStorage zůstává jen pro malé „meta“)
const idb=(()=>{ let dbp=null;
  const db=()=> dbp || (dbp=new Promise((res,rej)=>{ const r=indexedDB.open(window.TEST?"ovbk-test":"ovbk",1); r.onupgradeneeded=()=>r.result.createObjectStore("kv"); r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); }));
  const tx=(mode,fn)=>db().then(d=>new Promise((res,rej)=>{ const t=d.transaction("kv",mode); const st=t.objectStore("kv"); const r=fn(st); t.oncomplete=()=>res(r&&r.result); t.onerror=()=>rej(t.error); }));
  return { get:k=>tx("readonly",s=>s.get(k)), set:(k,v)=>tx("readwrite",s=>s.put(v,k)), del:k=>tx("readwrite",s=>s.delete(k)) };
})();
async function readData(){
  try{ const v=await idb.get(LS_DATA); if(v) return v; }catch(e){}
  const old=localStorage.getItem(LS_DATA); // starší verze ukládala do localStorage
  return old || null;
}
async function writeData(v){
  try{ await idb.set(LS_DATA, v); localStorage.removeItem(LS_DATA); }
  catch(e){ localStorage.setItem(LS_DATA, v); }
}
const listeners=[];

const store = {
  state:null,
  meta(){ try{ return JSON.parse(localStorage.getItem(LS_META)||"null"); }catch(e){ return null; } },
  hasPin(){ const m=this.meta(); return !!(m && m.salt); },
  async deriveKey(pin, salt){
    const base=await crypto.subtle.importKey("raw", enc.encode(pin), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({name:"PBKDF2", salt, iterations:200000, hash:"SHA-256"}, base, {name:"AES-GCM", length:256}, false, ["encrypt","decrypt"]);
  },
  async setup(pin){
    const salt=crypto.getRandomValues(new Uint8Array(16));
    key=await this.deriveKey(pin, salt);
    const meta={salt:b64(salt), created:D.now()};
    localStorage.setItem(LS_META, JSON.stringify(meta));
    if(!this.state) this.state=this.empty();
    await this.persist();
  },
  async unlock(pin){
    const m=this.meta(); if(!m) return false;
    const k=await this.deriveKey(pin, unb64(m.salt));
    const raw=await readData();
    if(!raw){ key=k; this.state=this.empty(); return true; }
    try{
      const {iv,ct}=JSON.parse(raw);
      const pt=await crypto.subtle.decrypt({name:"AES-GCM", iv:unb64(iv)}, k, unb64(ct));
      key=k; this.state=this.upgrade(JSON.parse(dec.decode(pt)));
      return true;
    }catch(e){ return false; }
  },
  async changePin(pin){ const st=this.state; await this.setup(pin); this.state=st; await this.persist(); if(window.BIO) BIO.disable(); },
  // Ověří PIN bez změny stavu (pro zapnutí odemykání otiskem)
  async checkPin(pin){
    const m=this.meta(); if(!m) return false;
    const k=await this.deriveKey(pin, unb64(m.salt)); const raw=await readData(); if(!raw) return true;
    try{ const {iv,ct}=JSON.parse(raw); await crypto.subtle.decrypt({name:"AES-GCM", iv:unb64(iv)}, k, unb64(ct)); return true; }catch(e){ return false; }
  },
  lock(){ key=null; this.state=null; },
  isUnlocked(){ return !!key && !!this.state; },
  wipe(){ if(window.BIO) BIO.disable(); localStorage.removeItem(LS_DATA); localStorage.removeItem(LS_META); key=null; this.state=null; return idb.del(LS_DATA).catch(()=>{}); },
  empty(){ const st=D.defaultSettings(); D.migrateSettings(st); return { version:1, settings:st, people:[], events:[], sync:{} }; },
  upgrade(s){
    const d=D.defaultSettings();
    s.settings=Object.assign({}, d, s.settings||{});
    s.people=s.people||[]; s.events=s.events||[]; s.sync=s.sync||{};
    D.migrateSettings(s.settings);
    return s;
  },
  async persist(){
    if(!key||!this.state) return;
    if(window.OBSAH && OBSAH.nahled) return; // náhled ze Správy obsahu nesmí nic uložit
    const iv=crypto.getRandomValues(new Uint8Array(12));
    const ct=await crypto.subtle.encrypt({name:"AES-GCM", iv}, key, enc.encode(JSON.stringify(this.state)));
    await writeData(JSON.stringify({iv:b64(iv), ct:b64(ct)}));
  },
  // Uloží (s malým zpožděním) a ohlásí změnu synchronizaci
  changed(){
    clearTimeout(saveTimer);
    saveTimer=setTimeout(()=>{ this.persist(); listeners.forEach(f=>f()); }, 400);
  },
  onChange(f){ listeners.push(f); },

  // --- Práce s daty ---
  people(){ return this.state.people.filter(p=>!p.deleted); },
  person(id){ return this.state.people.find(p=>p.id===id && !p.deleted); },
  touch(p){ p.updatedAt=D.now(); this.changed(); },
  addPerson(p){
    const np=D.newPerson(p); this.state.people.push(np);
    this.logEvent(np.id,"novy_kontakt");
    this.changed(); return np;
  },
  deletePerson(id){ const p=this.state.people.find(x=>x.id===id); if(p){ p.deleted=true; this.touch(p); } },
  stage(role, id){ return this.state.settings.pipelines[role].stages.find(s=>s.id===id); },
  setStage(p, role, stageId){
    if(!p.roles[role]) p.roles[role]={stage:stageId};
    else if(p.roles[role].interest===undefined) p.roles[role].interest=D.interestOf(p,role); // zafixovat starší společný zájem před změnou fáze
    const old=p.roles[role].stage; p.roles[role].stage=stageId;
    if(old!==stageId){
      p.roles[role].since=D.today();
      const sts=this.state.settings.pipelines[role].stages, st=this.stage(role,stageId);
      const oi=sts.findIndex(s=>s.id===old), ni=sts.findIndex(s=>s.id===stageId);
      p.history.unshift({id:D.uid(), date:D.today(), text:`${this.state.settings.pipelines[role].name}: ${st?st.name:"?"}`});
      // Do cílů jen posun dopředu a každý cíl u člověka max. jednou za měsíc (i když je v obou procesech)
      if(st && st.metric && ni>oi){
        const ym=D.today().slice(0,7);
        if(!this.state.events.some(e=>!e.deleted && e.personId===p.id && e.metric===st.metric && e.date.slice(0,7)===ym)) this.logEvent(p.id, st.metric);
      }
    }
    this.touch(p);
  },
  logEvent(personId, metric, date, keyExtra){
    date=date||D.today();
    const key=personId+metric+date+(keyExtra||"");
    if(this.state.events.some(e=>e.key===key && !e.deleted)) return;
    this.state.events.push({id:D.uid(), key, personId, metric, date, updatedAt:D.now()});
  },
  // Vynulované cíle: ID událostí, které se v daném měsíci nepočítají (karta osoby a historie se nemění)
  monthCount(metric, ym){ const ex=new Set(((this.state.settings.goalReset||{})[ym])||[]); return this.state.events.filter(e=>!e.deleted && e.metric===metric && e.date.slice(0,7)===ym && !ex.has(e.id)).length; },
  resetMonth(ym){ const R=this.state.settings.goalReset=this.state.settings.goalReset||{}; R[ym]=[...new Set([...(R[ym]||[]), ...this.state.events.filter(e=>!e.deleted && e.date.slice(0,7)===ym).map(e=>e.id)])]; this.settingsChanged(); },
  undoResetMonth(ym){ const R=this.state.settings.goalReset||{}; delete R[ym]; this.settingsChanged(); },
  settings(){ return this.state.settings; },
  settingsChanged(){ this.state.settings.updatedAt=D.now(); D.archiveStages(this.state.settings); this.changed(); }
};
window.STORE=store;
})();
