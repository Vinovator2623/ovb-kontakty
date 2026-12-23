/* Call time: volání z aplikace, záznam po hovoru, historie hovorů.
   Webová aplikace nevidí do telefonu, takže konec hovoru pozná podle toho, že se do ní vrátíš.
   Délka hovoru je proto jen odhad (doba mimo aplikaci). */
(function(){
const h=D.esc, S=()=>STORE.settings(), $=s=>document.querySelector(s);
const SS="ovbk.call.pending";
const RESULTS=[["dovolano","Dovoláno"],["nezveda","Nezvedá"],["pozdeji","Zavolat později"],["nezajem","Nemá zájem"],["spatne","Špatné číslo"]];
const MEET=["Analýza","ÚR","Servis","Doporučení","Jiné"];
const resName=id=>(RESULTS.find(r=>r[0]===id)||[,id])[1];
let callFilter="dnes", hiddenSince=0;

const telOf=p=>String(p.phone||"").replace(/[^\d+]/g,"");
const pending=()=>{ try{ return JSON.parse(sessionStorage.getItem(SS)||"null"); }catch(e){ return null; } };
const setPending=v=>{ try{ v? sessionStorage.setItem(SS,JSON.stringify(v)) : sessionStorage.removeItem(SS); }catch(e){} };

function start(p){
  const tel=telOf(p); if(!tel){ APP.toast("Kontakt nemá telefon"); return; }
  setPending({personId:p.id, start:Date.now(), away:0, wasHidden:false});
  hiddenSince=0;
  location.href="tel:"+tel;
  setTimeout(()=>APP.refresh(),600); // ukáže lištu „Zapsat hovor“
}
// Volá se při návratu do aplikace (a po odemčení PINem)
function onVisible(){
  const c=pending(); if(!c || !STORE.isUnlocked()) return;
  if(c.wasHidden && Date.now()-c.start>3000) openLog(c.personId);
}
document.addEventListener("visibilitychange",()=>{
  const c=pending(); if(!c) return;
  if(document.hidden){ c.wasHidden=true; hiddenSince=Date.now(); setPending(c); }
  else { if(hiddenSince){ c.away=(c.away||0)+(Date.now()-hiddenSince); hiddenSince=0; setPending(c); } setTimeout(onVisible,400); }
});

function banner(){
  const c=pending(); if(!c) return "";
  const p=STORE.person(c.personId); if(!p){ setPending(null); return ""; }
  return `<div class="callbar"><span>${ic("phone")} Hovor: <b>${h(D.fullName(p))}</b></span><span class="row" style="gap:6px"><button class="btn small primary" data-calllog="${p.id}">Zapsat hovor</button><button class="btn small ghost" data-callx title="Zavřít">${ic("x")}</button></span></div>`;
}

function openLog(personId, editId){
  const p=STORE.person(personId); if(!p){ setPending(null); return; }
  const c=pending(); const ex=editId? (p.calls||[]).find(x=>x.id===editId) : null;
  const durMin= ex? ex.dur : (c && c.personId===personId && c.away? Math.max(1,Math.round(c.away/60000)) : "");
  const stSel=role=> p.roles[role]? `<div><label>${S().pipelines[role].name}: fáze</label><select id="cl_st_${role}">${S().pipelines[role].stages.map(s=>`<option value="${s.id}" ${p.roles[role].stage===s.id?"selected":""}>${h(s.name)}</option>`).join("")}</select></div>` : "";
  APP.modal(`<h2>${ex?"Upravit hovor":"Záznam hovoru"} – ${h(D.fullName(p))}</h2>
    <label>Jak to dopadlo</label><div class="checks" id="cl_res">${RESULTS.map(([k,n],i)=>`<label class="${(ex?ex.result===k:i===0)?"on":""}"><input type="radio" name="clr" value="${k}" ${(ex?ex.result===k:i===0)?"checked":""}>${n}</label>`).join("")}</div>
    <label>Co jsme řešili, na čem jsme se domluvili</label><textarea id="cl_note" rows="4">${h(ex?ex.note:"")}</textarea>
    ${(()=>{ const mg=ex&&ex.meeting; return `<label class="toggle" style="margin-top:10px"><input type="checkbox" id="cl_meet" ${mg?"checked":""}> Domluvená schůzka</label>
    <div id="cl_meetW" class="${mg?"":"hidden"}"><div class="grid g3"><div><label>Datum</label><input type="date" id="cl_md" value="${mg?h(mg.date):D.addDays(D.today(),3)}"></div><div><label>Čas</label><input type="time" id="cl_mt" value="${mg?h(mg.time):"17:00"}"></div>
      <div><label>Typ</label><select id="cl_mty">${MEET.map(m=>`<option ${mg&&mg.type===m?"selected":""}>${m}</option>`).join("")}</select></div></div>
      <label>Místo (nepovinné)</label><input id="cl_mp" value="${mg?h(mg.place||""):""}" placeholder="kancelář, kavárna, online…"></div>`; })()}
    ${ex?"":`<div id="cl_nextW"><label>Další kontakt</label><div class="row" style="gap:6px"><input type="date" id="cl_nd" value="${h(p.nextContact||"")}" style="max-width:170px">
      ${[["Zítra",1],["Za 3 dny",3],["Za týden",7],["Za měsíc",30]].map(([n,d])=>`<button class="btn small" data-cln="${d}">${n}</button>`).join("")}</div></div>
    <div class="grid g2">${stSel("klient")}${stSel("nabor")}</div>`}
    <label>Délka hovoru (min)</label><input type="number" id="cl_dur" min="0" value="${h(durMin)}" style="max-width:120px">
    ${ex||!durMin?"":`<div class="small muted">Odhad podle doby, kdy jsi byl mimo aplikaci. Můžeš ho opravit.</div>`}
    <div class="row between" style="margin-top:14px">${ex?`<button class="btn danger" id="clDel">Smazat</button>`:`<button class="btn ghost" id="clSkip">Nezapisovat</button>`}<div class="row"><button class="btn" id="clCancel">Zavřít</button><button class="btn primary" id="clSave">Uložit</button></div></div>`,
  m=>{
    m.querySelectorAll(".checks input").forEach(i=>i.onchange=()=>m.querySelectorAll("#cl_res label").forEach(l=>l.classList.toggle("on",l.querySelector("input").checked)));
    const mt=m.querySelector("#cl_meet"); if(mt) mt.onchange=()=>{ m.querySelector("#cl_meetW").classList.toggle("hidden",!mt.checked); const nw=m.querySelector("#cl_nextW"); if(nw) nw.classList.toggle("hidden",mt.checked); };
    m.querySelectorAll("[data-cln]").forEach(b=>b.onclick=()=>{ m.querySelector("#cl_nd").value=D.addDays(D.today(),+b.dataset.cln); });
    m.querySelector("#clCancel").onclick=()=>APP.close();
    const sk=m.querySelector("#clSkip"); if(sk) sk.onclick=()=>{ setPending(null); APP.close(); APP.render(); };
    const dl=m.querySelector("#clDel"); if(dl) dl.onclick=()=>{ if(!confirm("Smazat záznam hovoru?")) return; p.calls=p.calls.filter(x=>x.id!==ex.id); STORE.touch(p); APP.close(); APP.render(); };
    m.querySelector("#clSave").onclick=async()=>{
      const res=(m.querySelector('input[name="clr"]:checked')||{}).value||"dovolano";
      const note=m.querySelector("#cl_note").value.trim(), dur=+m.querySelector("#cl_dur").value||0;
      if(ex){
        const old=ex.meeting? JSON.stringify(ex.meeting) : "";
        Object.assign(ex,{result:res,note,dur});
        if(mt.checked){ ex.meeting={date:m.querySelector("#cl_md").value, time:m.querySelector("#cl_mt").value, type:m.querySelector("#cl_mty").value, place:m.querySelector("#cl_mp").value.trim()}; } else delete ex.meeting;
        STORE.touch(p); APP.close(); preview(p.id, ex.id);
        const mg=ex.meeting;
        if(mg && JSON.stringify(mg)!==old && (!p.nextContact || /^Schůzka/.test(p.nextContactNote||""))){
          p.nextContact=mg.date; p.nextContactNote=`Schůzka ${mg.type} ${mg.time}${mg.place?" – "+mg.place:""}`; STORE.touch(p);
          if(GT.configured()){ try{ p.nextTaskId=await GT.upsert(p.nextTaskId, `Schůzka ${mg.type} ${mg.time}: ${D.fullName(p)}${mg.place?" ("+mg.place+")":""}`, `Tel: ${p.phone||"-"}${note?"\n"+note:""}`, mg.date); STORE.touch(p); APP.toast("Schůzka upravena i v Google Tasks"); }catch(e){ APP.toast("Uloženo, Google Tasks selhal: "+e.message); } }
        }
        return; }
      const call={id:D.uid(), at:new Date(c&&c.personId===p.id?c.start:Date.now()).toISOString(), result:res, note, dur};
      p.calls=p.calls||[];
      let taskTitle="", taskDate="";
      if(mt && mt.checked){
        const md=m.querySelector("#cl_md").value, tm=m.querySelector("#cl_mt").value, ty=m.querySelector("#cl_mty").value, pl=m.querySelector("#cl_mp").value.trim();
        call.meeting={date:md, time:tm, type:ty, place:pl};
        p.nextContact=md; p.nextContactNote=`Schůzka ${ty} ${tm}${pl?" – "+pl:""}`;
        taskTitle=`Schůzka ${ty} ${tm}: ${D.fullName(p)}${pl?" ("+pl+")":""}`; taskDate=md;
      } else {
        const nd=m.querySelector("#cl_nd").value;
        if(nd && nd!==p.nextContact){ p.nextContact=nd; p.nextContactNote= res==="nezveda"? SKLON.rod(p,"Zavolat znovu (nezvedal)","Zavolat znovu (nezvedala)") : "Zavolat"; taskTitle=`${p.nextContactNote}: ${D.fullName(p)}`; taskDate=nd; }
      }
      p.calls.unshift(call);
      p.history.unshift({id:D.uid(), date:D.today(), text:`Hovor – ${resName(res)}${dur?` (${dur} min)`:""}${note?": "+note:""}${call.meeting?`\nDomluvena schůzka: ${call.meeting.type} ${D.fmtDate(call.meeting.date)} ${call.meeting.time}${call.meeting.place?", "+call.meeting.place:""}`:""}`});
      ["klient","nabor"].forEach(role=>{ const s=m.querySelector("#cl_st_"+role); if(s && p.roles[role] && s.value!==p.roles[role].stage) STORE.setStage(p,role,s.value); });
      setPending(null); STORE.touch(p); APP.close(); APP.render(); APP.toast("Hovor zapsán");
      if(taskTitle && GT.configured()){
        try{ p.nextTaskId=await GT.upsert(p.nextTaskId, taskTitle, `Tel: ${p.phone||"-"}${note?"\n"+note:""}`, taskDate); STORE.touch(p); APP.toast("Hovor zapsán, termín je v Google Tasks"); }
        catch(e){ APP.toast("Zapsáno, ale Google Tasks selhal: "+e.message); }
      }
    };
  });
}

// Náhled hovoru: všechno, co jsi zapsal, a tlačítko Upravit
function preview(personId, callId){
  const p=STORE.person(personId); const c=p&&(p.calls||[]).find(x=>x.id===callId); if(!c) return;
  const tm=new Date(c.at).toLocaleTimeString("cs-CZ",{hour:"2-digit",minute:"2-digit"}), mg=c.meeting;
  const row=(k,v)=>v?`<dt>${k}</dt><dd>${v}</dd>`:"";
  APP.modal(`<h2>Hovor – ${h(D.fullName(p))}</h2>
    <dl class="kv">${row("Kdy",`${D.fmtDate(c.at.slice(0,10))} ${tm}`)}${row("Výsledek",`<span class="chip ${c.result==="dovolano"?"":"grey"}">${h(resName(c.result))}</span>`)}${row("Délka",c.dur?c.dur+" min":"")}
      ${row("Schůzka",mg?`<b>${h(mg.type)}</b> ${D.fmtDate(mg.date)} v ${h(mg.time)}${mg.place?`<br>${h(mg.place)}`:""}`:"")}</dl>
    <h3>Co jsme řešili</h3><div class="callnote">${c.note?h(c.note):`<span class="muted">Nic nezapsáno.</span>`}</div>
    <div class="row between" style="margin-top:16px"><a class="btn ghost" href="#/osoba/${p.id}" id="cpCard">Karta kontaktu</a><div class="row"><button class="btn" id="cpClose">Zavřít</button><button class="btn primary" id="cpEdit">${ic("pencil")} Upravit</button></div></div>`,
  m=>{ m.querySelector("#cpClose").onclick=()=>APP.close(); m.querySelector("#cpEdit").onclick=()=>openLog(p.id,c.id); m.querySelector("#cpCard").onclick=()=>APP.close(); });
}

function callRow(p, extra){
  const last=(p.calls||[])[0];
  return `<div class="item callrow"><span class="t"><a href="#/osoba/${p.id}" style="color:inherit;text-decoration:none"><b>${h(D.fullName(p))}</b></a>
    <span class="small muted">${h(p.phone||"bez telefonu")}${last?` · naposledy ${D.fmtDate(last.at.slice(0,10))} – ${h(resName(last.result))}`:""}</span>${extra||""}</span>
    ${telOf(p)?`<button class="btn primary small" data-call="${p.id}">${ic("phone")} Zavolat</button>`:""}</div>`;
}
function view(){
  const people=STORE.people(), t=D.today();
  const first=role=>S().pipelines[role].stages.slice(0,1).concat(S().pipelines[role].stages.filter(s=>D.norm(s.name)===D.norm("Osloven znovu"))).map(s=>s.id);
  const lists={
    dnes: people.filter(p=>p.nextContact && p.nextContact<=t).sort((a,b)=>a.nextContact.localeCompare(b.nextContact)),
    neosloveni: people.filter(p=>["klient","nabor"].some(r=>p.roles[r] && first(r).includes(p.roles[r].stage)) && !(p.calls||[]).some(c=>c.at.slice(0,10)===t)),
    vsichni: people.filter(p=>telOf(p)).sort((a,b)=>(a.lastName||"").localeCompare(b.lastName||"","cs"))
  };
  const today=[]; people.forEach(p=>(p.calls||[]).forEach(c=>{ if(c.at.slice(0,10)===t) today.push({p,c}); })); today.sort((a,b)=>b.c.at.localeCompare(a.c.at));
  const recent=[]; people.forEach(p=>(p.calls||[]).forEach(c=>recent.push({p,c}))); recent.sort((a,b)=>b.c.at.localeCompare(a.c.at));
  const k=(n,l)=>`<div class="stat"><b>${n}</b><span>${l}</span></div>`;
  const L=lists[callFilter];
  const extra=p=> callFilter==="dnes"? `<span class="small ${p.nextContact<t?"danger":""}">${p.nextContact<t?"po termínu · ":""}${h(p.nextContactNote||"")}</span>` : "";
  return `<h1>Call time</h1>
  <div class="stats">${k(today.length,"hovorů dnes")}${k(today.filter(x=>x.c.result==="dovolano").length,"dovoláno")}${k(today.filter(x=>x.c.meeting).length,"domluvených schůzek")}${k(today.reduce((s,x)=>s+(x.c.dur||0),0)+" min","na telefonu")}</div>
  <section class="card" style="margin-top:14px"><div class="tabs">${[["dnes",`Naplánované (${lists.dnes.length})`],["neosloveni",`Neoslovení (${lists.neosloveni.length})`],["vsichni","Všichni"]].map(([id,n])=>`<button data-callf="${id}" class="${callFilter===id?"on":""}">${n}</button>`).join("")}</div>
    <p class="small muted">Klikni na Zavolat. Až hovor skončí a vrátíš se do aplikace, otevře se okno na zápis.</p>
    <div class="list">${L.map(p=>callRow(p,extra(p))).join("")||`<p class="muted">Nikdo tu není.</p>`}</div></section>
  <section class="card" style="margin-top:14px"><h2>Historie hovorů</h2>
    <div class="list">${recent.slice(0,40).map(({p,c})=>`<div class="item" data-calledit="${p.id}|${c.id}"><span class="t"><b>${h(D.fullName(p))}</b><span class="small muted">${D.fmtDate(c.at.slice(0,10))} ${c.at.slice(11,16)?new Date(c.at).toLocaleTimeString("cs-CZ",{hour:"2-digit",minute:"2-digit"}):""} · ${h(resName(c.result))}${c.dur?` · ${c.dur} min`:""}${c.meeting?` · schůzka ${D.fmtDate(c.meeting.date)} ${h(c.meeting.time)}`:""}</span>${c.note?`<span class="small" style="white-space:pre-wrap">${h(c.note)}</span>`:""}</span></div>`).join("")||`<p class="muted">Zatím žádné hovory.</p>`}</div></section>`;
}
function personCalls(p){
  const cs=p.calls||[];
  return `<section class="card"><div class="row between"><h2>Hovory</h2>${telOf(p)?`<button class="btn primary small" data-call="${p.id}">${ic("phone")} Zavolat</button>`:""}</div>
    <div class="list">${cs.map(c=>`<div class="item" data-calledit="${p.id}|${c.id}"><span class="t"><b class="small">${D.fmtDate(c.at.slice(0,10))} ${new Date(c.at).toLocaleTimeString("cs-CZ",{hour:"2-digit",minute:"2-digit"})} · ${h(resName(c.result))}${c.dur?` · ${c.dur} min`:""}</b>
      ${c.meeting?`<span class="small">Schůzka: ${h(c.meeting.type)} ${D.fmtDate(c.meeting.date)} ${h(c.meeting.time)}${c.meeting.place?", "+h(c.meeting.place):""}</span>`:""}${c.note?`<span class="small muted" style="white-space:pre-wrap">${h(c.note)}</span>`:""}</span></div>`).join("")||`<p class="muted">Zatím žádné hovory. Zavolej přes tlačítko Zavolat a po hovoru se otevře zápis.</p>`}</div>
    <div class="row" style="margin-top:8px"><button class="btn small" data-calllog="${p.id}">+ Zapsat hovor ručně</button></div></section>`;
}
// Společné navázání tlačítek (volá se po každém vykreslení)
function bindAll(){
  document.querySelectorAll("[data-call]").forEach(b=>b.onclick=e=>{ e.preventDefault(); const p=STORE.person(b.dataset.call); if(p) start(p); });
  document.querySelectorAll("[data-calllog]").forEach(b=>b.onclick=()=>openLog(b.dataset.calllog));
  document.querySelectorAll("[data-calledit]").forEach(b=>b.onclick=e=>{ if(e.target.closest("a")) return; const [pid,cid]=b.dataset.calledit.split("|"); preview(pid,cid); });
  document.querySelectorAll("[data-callx]").forEach(b=>b.onclick=()=>{ setPending(null); APP.render(); });
  document.querySelectorAll("[data-callf]").forEach(b=>b.onclick=()=>{ callFilter=b.dataset.callf; APP.render(); });
}
window.CALLS={view, personCalls, banner, bindAll, onVisible, openLog, preview};
})();
