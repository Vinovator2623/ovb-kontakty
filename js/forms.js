/* Formulář analýzy: běží v rámu (formular.html), data se ukládají ke kontaktu (p.analyza) */
(function(){
const h=D.esc, S=()=>STORE.settings();
let curId=null;
const FORMS={
  view(id){
    const p=STORE.person(id); if(!p) return `<p>Kontakt nenalezen. <a href="#/lide">Zpět</a></p>`;
    curId=id;
    const upd=p.analyza&&p.analyza.updatedAt?` · naposledy upraveno ${D.fmtDate(String(p.analyza.updatedAt).slice(0,10))}`:"";
    return `<div class="row" style="align-items:center;margin-bottom:8px"><a href="#/osoba/${h(id)}" class="btn small ghost">← Zpět</a><h1 style="margin:0;font-size:22px">Analýza · ${h(D.fullName(p))}</h1><span class="muted" style="font-size:13px">${upd}</span></div>
    <iframe id="ovbf" src="formular.html" title="Formulář analýzy" style="width:100%;height:calc(100vh - 150px);min-height:560px;border:0;border-radius:14px;background:#EEF1F6"></iframe>`;
  },
  bind(){},
  active(){ return /^#\/analyza\//.test(location.hash) && !!document.getElementById("ovbf"); }
};
window.addEventListener("message",e=>{
  if(e.origin!==location.origin) return;
  const f=document.getElementById("ovbf"); if(!f || e.source!==f.contentWindow) return;
  const m=e.data||{}, p=STORE.person(curId); if(!p) return;
  if(m.type==="ovbf:ready"){
    const age=p.birthDate? Math.floor((Date.now()-new Date(p.birthDate))/31557600000) : "";
    f.contentWindow.postMessage({type:"ovbf:init", name:D.fullName(p), age, by:p.birthDate?+p.birthDate.slice(0,4):"", state:p.analyza?p.analyza.state:null, me:S().formMe||(window.EXTRA&&EXTRA.meOf&&EXTRA.meOf().name? {name:EXTRA.meOf().name} : null), demo:!!window.PREVIEW && !p.analyza}, location.origin);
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
window.FORMS=FORMS;
})();
