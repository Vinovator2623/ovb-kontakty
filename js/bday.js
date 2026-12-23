/* Narozeniny a svátky: přehled na úvodní stránce + volitelný zápis do Google Kalendáře
   (každoročně se opakující celodenní události ve vybraném kalendáři). */
(function(){
const S=()=>STORE.settings();
const cfg=()=>Object.assign({enabled:false, calendarId:"", calendarName:"", bday:true, svatek:true}, S().gcal||{});
const md=d=>String(d||"").slice(5,10);
const nameDayMD=p=>NAMEDAYS.of(p.firstName);
function nameDayLabel(p){ const m=nameDayMD(p); return m? `${+m.slice(3)}. ${+m.slice(0,2)}.` : ""; }

// Kdo má v příštích `days` dnech narozeniny nebo svátek (dnes = 0)
function upcoming(days){
  const out=[], t=D.today();
  for(let i=0;i<=days;i++){ const d=D.addDays(t,i), m=md(d);
    STORE.people().forEach(p=>{
      if(p.birthDate && (md(p.birthDate)===m || (md(p.birthDate)==="02-29" && m==="02-28" && !isLeap(+d.slice(0,4))))) out.push({p, date:d, kind:"bday", age:+d.slice(0,4)-+p.birthDate.slice(0,4), inDays:i});
      if(nameDayMD(p)===m) out.push({p, date:d, kind:"svatek", inDays:i});
    }); }
  return out;
}
const isLeap=y=>(y%4===0&&y%100!==0)||y%400===0;

function bodies(p){
  const c=cfg(), res={}, name=D.fullName(p), tel=p.phone?`\nTel: ${p.phone}`:"";
  if(c.bday && p.birthDate){
    const feb29=md(p.birthDate)==="02-29";
    res.bday={summary:`🎂 Narozeniny – ${name}`, description:`Kontakty OVB · ${SKLON.rod(p,"narozen","narozena")} ${D.fmtDate(p.birthDate)}${tel}`,
      start:{date:p.birthDate}, end:{date:D.addDays(p.birthDate,1)}, recurrence:[feb29?"RRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1":"RRULE:FREQ=YEARLY"],
      transparency:"transparent", extendedProperties:{private:{ovbk:p.id, kind:"bday"}}};
  }
  const nd=nameDayMD(p);
  if(c.svatek && nd){
    const y=+D.today().slice(0,4)-1, st=`${y}-${nd}`;
    res.svatek={summary:`🌸 Svátek – ${name}`, description:`Kontakty OVB · ${p.firstName} má svátek${tel}`,
      start:{date:st}, end:{date:D.addDays(st,1)}, recurrence:["RRULE:FREQ=YEARLY"],
      transparency:"transparent", extendedProperties:{private:{ovbk:p.id, kind:"svatek"}}};
  }
  return res;
}

// Zapíše / upraví / smaže události jednoho kontaktu. Vrací text pro toast nebo "".
async function syncPerson(p){
  const c=cfg(); if(!c.enabled || !c.calendarId || !GCAL || !SYNC.account()) return "";
  const want=bodies(p); p.gcal=p.gcal||{}; let n=0;
  for(const kind of ["bday","svatek"]){
    const cur=p.gcal[kind], b=want[kind];
    const key=b? JSON.stringify([c.calendarId,b.summary,b.start.date,b.description]) : "";
    if(cur && (!b || cur.cal!==c.calendarId)){ await GCAL.remove(cur.cal, cur.id); delete p.gcal[kind]; n++; }
    if(b && (!p.gcal[kind] || p.gcal[kind].k!==key)){
      const id=await GCAL.upsert(c.calendarId, p.gcal[kind]&&p.gcal[kind].id, b);
      p.gcal[kind]={id, k:key, cal:c.calendarId}; n++;
    }
  }
  if(n){ STORE.touch(p); return "Narozeniny a svátek jsou v Google Kalendáři"; }
  return "";
}
async function removePerson(p){ for(const k of ["bday","svatek"]){ const e=p.gcal&&p.gcal[k]; if(e){ await GCAL.remove(e.cal,e.id); delete p.gcal[k]; } } }
async function syncAll(progress){
  const ps=STORE.people(); let done=0, changed=0;
  for(const p of ps){ if(await syncPerson(p)) changed++; done++; if(progress) progress(done,ps.length); }
  return changed;
}
async function removeAll(progress){
  const ps=STORE.state.people.filter(p=>p.gcal&&(p.gcal.bday||p.gcal.svatek)); let done=0;
  for(const p of ps){ await removePerson(p); p.updatedAt=D.now(); done++; if(progress) progress(done,ps.length); }
  STORE.changed(); return done;
}
window.BDAY={cfg, upcoming, nameDayLabel, nameDayMD, syncPerson, removePerson, syncAll, removeAll};
})();
