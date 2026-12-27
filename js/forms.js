/* Formulář analýzy: běží v rámu (formular.html), data se ukládají ke kontaktu (p.analyza) */
(function(){
const h=D.esc, S=()=>STORE.settings();
let curId=null;
const FORMS={
  view(id){
    const p=STORE.person(id); if(!p) return `<p>Kontakt nenalezen. <a href="#/lide">Zpět</a></p>`;
    if(RELAY.on) RELAY.stop();
    curId=id;
    const upd=p.analyza&&p.analyza.updatedAt?` · naposledy upraveno ${D.fmtDate(String(p.analyza.updatedAt).slice(0,10))}`:"";
    return `<div class="row" style="align-items:center;margin-bottom:8px"><a href="#/osoba/${h(id)}" class="btn small ghost">← Zpět</a><h1 style="margin:0;font-size:22px">Analýza · ${h(D.fullName(p))}</h1><span class="muted" style="font-size:13px">${upd}</span></div>
    <iframe id="ovbf" src="formular.html" title="Formulář analýzy" style="width:100%;height:calc(100vh - 150px);min-height:560px;border:0;border-radius:14px;background:#EEF1F6"></iframe>`;
  },
  screen(){
    curId=null;
    return `<div class="row" style="align-items:center;margin-bottom:8px"><a href="#/nastaveni" class="btn small ghost">← Zpět</a><h1 style="margin:0;font-size:22px">Obrazovka pro klienta</h1><span class="muted" style="font-size:13px">Ukazuje, co máš otevřené v analýze na druhém zařízení.</span></div>
    <iframe id="ovbf" src="formular.html?klient" title="Obrazovka pro klienta" style="width:100%;height:calc(100vh - 130px);min-height:520px;border:0;border-radius:14px;background:#EEF1F6"></iframe>`;
  },
  bind(){},
  bindScreen(){ RELAY.start("k"); },
  active(){ return /^#\/(analyza|obrazovka)/.test(location.hash) && !!document.getElementById("ovbf"); }
};

/* Přenos mezi dvěma zařízeními přes malý soubor na Google Disku (v náhledu bez Googlu přes kanál v prohlížeči) */
const RELAY={
  on:false, me:Math.random().toString(36).slice(2), last:null, timer:null, pend:null, wt:null, busy:false, bc:null,
  frame(){ return document.getElementById("ovbf"); },
  tell(msg,on){ const f=this.frame(); if(f) f.contentWindow.postMessage({type:"ovbf:rstate",msg,on},location.origin); },
  deliver(m){ const f=this.frame(); if(f) f.contentWindow.postMessage({type:"ovbf:bc",m},location.origin); },
  drive(){ return window.SYNC && SYNC.screen && SYNC.screen.ok() && !window.PREVIEW && !window.TEST; },
  async start(role){
    this.stop(true); this.on=true; this.role=role; this.last=null; this.t0=Date.now()-(role==="k"?3*3600e3:0);
    if(!this.drive()){
      if(!window.PREVIEW && !window.TEST){ this.tell("Nejdřív se v Nastavení přihlas Google účtem, přenos jde přes tvůj Google Disk", false); this.on=false; return; }
      try{ this.bc=new BroadcastChannel("ovbf-remote"); this.bc.onmessage=e=>{ const o=e.data||{}; if(o.from!==this.me) this.deliver(o.m); }; }catch(e){}
      this.tell(role==="k"?"Ukázka: spojení přes druhou kartu prohlížeče":"Připojeno (ukázka: druhá karta prohlížeče)"); return;
    }
    try{ await SYNC.screen.id(); this.tell(role==="k"?"Připojeno, čekám na poradce":"Připojeno přes Google Disk"); }
    catch(e){ this.tell("Google Disk: "+(e.message||e), false); this.on=false; return; }
    const tick=async()=>{ if(!this.on) return;
      if(!document.getElementById("ovbf")){ this.stop(); return; }
      if(!this.busy && navigator.onLine){ try{ const o=await SYNC.screen.read();
        if(o && o.id && o.id!==this.last){ const fresh=(o.at||0)>=this.t0; this.last=o.id; if(o.from!==this.me && fresh) this.deliver(o.m); }
      }catch(e){ if(e.needTap) this.tell("Přihlášení Google vypršelo, ťukni do aplikace"); } }
      this.timer=setTimeout(tick, 1800);
    };
    tick();
  },
  send(m){
    if(!this.on) return;
    const o={id:Math.random().toString(36).slice(2), from:this.me, at:Date.now(), m};
    if(this.bc){ this.bc.postMessage(o); return; }
    this.pend=o; clearTimeout(this.wt);
    this.wt=setTimeout(async()=>{ const x=this.pend; if(!x) return; this.pend=null; this.busy=true;
      try{ await SYNC.screen.write(x); this.last=x.id; }catch(e){ this.tell("Nepodařilo se odeslat: "+(e.message||e)); }
      this.busy=false; }, 350);
  },
  stop(silent){
    clearTimeout(this.timer); this.timer=null;
    if(this.on && !silent && this.role==="p" && this.drive()){ SYNC.screen.write({id:"x"+Date.now(), from:this.me, at:Date.now(), m:{t:"bye"}}).catch(()=>{}); }
    if(this.bc){ try{ this.bc.close(); }catch(e){} this.bc=null; }
    this.on=false;
  }
};
window.addEventListener("pagehide",()=>{ if(RELAY.on) RELAY.stop(); });
window.addEventListener("hashchange",()=>{ if(RELAY.on && !/^#\/(analyza|obrazovka)/.test(location.hash)) RELAY.stop(); });
window.addEventListener("message",e=>{
  if(e.origin!==location.origin) return;
  const f=document.getElementById("ovbf"); if(!f || e.source!==f.contentWindow) return;
  const m=e.data||{};
  if(m.type==="ovbf:bc"){ RELAY.send(m.m); return; }
  if(m.type==="ovbf:remote"){ if(m.on) RELAY.start("p"); else RELAY.stop(); return; }
  const p=STORE.person(curId); if(!p) return;
  if(m.type==="ovbf:c"){ cAct(p, m, f); return; }
  if(m.type==="ovbf:ready"){
    const age=p.birthDate? Math.floor((Date.now()-new Date(p.birthDate))/31557600000) : "";
    f.contentWindow.postMessage({type:"ovbf:init", name:D.fullName(p), g:D.genderOf(p), osl:SKLON.first(p), ag:SKLON.meG(), age, by:p.birthDate?+p.birthDate.slice(0,4):"", state:p.analyza?p.analyza.state:null, me:S().formMe||(window.EXTRA&&EXTRA.meOf&&EXTRA.meOf().name? {name:EXTRA.meOf().name} : null), demo:!!window.PREVIEW && !window.TEST && !p.analyza}, location.origin);
  }
  if(m.type==="ovbf:save" && m.state){
    const st=m.state;
    if(st.me){ if(JSON.stringify(st.me)!==JSON.stringify(S().formMe||null)){ S().formMe=st.me; STORE.settingsChanged(); } delete st.me; }
    const first=!p.analyza;
    p.analyza={state:st, updatedAt:D.now()};
    if(first){ p.history=p.history||[]; p.history.unshift({id:D.uid(), date:D.today(), text:"Analýza založena"}); }
    STORE.touch(p);
  }
});
/* Varianta C: odkaz na dotazník před schůzkou (js/dotaznik.js) */
function cState(p, extra){
  const q=p.dotaznik||null, D_=window.DOTAZNIK;
  return Object.assign({type:"ovbf:cstate", cfg:!!(D_&&D_.configured()), osl:(q&&q.osl)||SKLON.first(p), phone:(p.phone||"").replace(/\s/g,""),
    q:q? {status:q.status, created:q.created, answeredAt:q.answeredAt||"", takenAt:q.takenAt||""} : null,
    link:q&&q.t&&D_&&D_.configured()? D_.link(q.t) : "", sms:q&&q.t&&D_&&D_.configured()? D_.sms(p, q.osl) : ""}, extra||{});
}
async function cAct(p, m, f){
  const send=x=>f.contentWindow.postMessage(cState(p, x), location.origin);
  try{
    if(m.a==="settings"){ location.hash="#/nastaveni/dotaznik"; return; }
    if(m.a==="state"){ send(); if(p.dotaznik&&["čeká","vyplněno"].includes(p.dotaznik.status)&&DOTAZNIK.configured()) m={a:"check"}; else return; }
    if(m.a==="create"){ send({busy:"Vytvářím odkaz…"}); const q=await DOTAZNIK.create(p, String(m.osl||"").slice(0,40)); q.osl=String(m.osl||""); STORE.touch(p); send(); return; }
    if(m.a==="check"){ send({busy:"Kontroluji odpovědi…"}); const j=await DOTAZNIK.check(p); send({data:j&&j.done&&j.data? j.data : null}); return; }
    if(m.a==="taken"){ await DOTAZNIK.taken(p); send(); return; }
    if(m.a==="drop"){ if(p.dotaznik){ try{ await DOTAZNIK.taken(p); }catch(e){} p.dotaznik=null; STORE.touch(p); } send(); return; }
  }catch(e){ send({err:e.message||String(e)}); }
}
window.FORMS=FORMS;
})();
