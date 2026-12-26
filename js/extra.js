/* Koho dnes oslovit, doporučení, výroční servis, úspěšnost a šablony zpráv */
(function(){
const h=D.esc, S=()=>STORE.settings(), rod=SKLON.rod;
const LS_DONE="ovbk.today.done";

/* ---------- pomocné ---------- */
const addMonths=(iso,n)=>{ const d=new Date(iso+"T12:00:00Z"); const day=d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth()+n); const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate(); d.setUTCDate(Math.min(day,last)); return d.toISOString().slice(0,10); };
const telOf=p=>String(p.phone||"").replace(/[^\d+]/g,"");
const intlOf=p=>{ const t=telOf(p); return t.startsWith("+")? t.slice(1) : (t.length===9? "420"+t : t); };
// Poslední kontakt s člověkem (historie, hovory, zprávy)
function lastContact(p){
  let d=""; (p.history||[]).forEach(x=>{ if(x.date>d) d=x.date; }); (p.calls||[]).forEach(c=>{ const x=(c.at||"").slice(0,10); if(x>d) d=x; });
  return d || (p.createdAt||"").slice(0,10);
}
const isMyClient=p=>(p.products||[]).some(x=>x.origin==="moje" && D.prodActive(x));
// Klient pro počítání doporučení: je v poslední fázi procesu Klienti, nebo má aktivní produkt sjednaný mnou
const isCollabNow=p=>{ const st=S().pipelines.nabor.stages, n=p.roles&&p.roles.nabor; return !!(n&&st.length&&n.stage===st[st.length-1].id); };
const isClientNow=p=>{ const st=S().pipelines.klient.stages, k=p.roles&&p.roles.klient; return isMyClient(p) || !!(k&&st.length&&k.stage===st[st.length-1].id); };

/* ---------- Výroční servis ---------- */
function serviceDue(p){
  if(!isMyClient(p)) return null;
  const months=+S().serviceMonths||12;
  let base=p.lastService||"";
  if(!base) (p.products||[]).forEach(x=>{ if(x.origin!=="moje"||!D.prodActive(x)) return; const d=x.anniversary||x.addedAt||""; if(d>base) base=d; });
  if(!base) return null;
  return addMonths(base, months);
}

/* ---------- Doporučení ---------- */
const referrals=p=>STORE.people().filter(x=>x.referredBy===p.id);
function refBox(p){
  const by=p.referredBy? STORE.person(p.referredBy) : null, list=referrals(p), cl=list.filter(isClientNow).length, co=list.filter(isCollabNow).length;
  return `<section class="card" style="margin-top:14px"><h2>Doporučení</h2>
    <div class="row between" style="gap:8px;flex-wrap:wrap;margin-top:6px"><span><span class="small muted">${by?rod(by,"Doporučil","Doporučila"):"Doporučil"} ${rod(p,"ho","ji")}:</span> ${by?`<a href="#/osoba/${by.id}"><b>${h(D.fullName(by))}</b></a>`:`<span class="muted">nikdo nevybrán</span>`}</span>
      <span class="row" style="gap:6px">${by?`<button class="btn small ghost" data-act="refByClear" title="Zrušit">${ic("x")}</button>`:""}<button class="btn small" data-act="refBySet">${by?"Změnit":"Vybrat"}</button></span></div>
    <div class="row between" style="gap:8px;flex-wrap:wrap;margin-top:14px"><b>${rod(p,"Koho doporučil on","Koho doporučila ona")}</b><span class="row" style="gap:6px;flex-wrap:wrap"><button class="btn small" data-act="refLink">+ Propojit existující kontakt</button><button class="btn small" data-act="refAdd">+ Přidat doporučený kontakt</button></span></div>
    ${list.length?`<p class="small"><b>${list.length}</b> ${list.length===1?"doporučený kontakt":list.length<5?"doporučené kontakty":"doporučených kontaktů"}, z toho <b>${cl}</b> ${cl===1?"klient":cl>1&&cl<5?"klienti":"klientů"} a <b>${co}</b> ${co===1?"spolupracovník":co>1&&co<5?"spolupracovníci":"spolupracovníků"}.</p>
      <div class="list">${list.map(x=>`<div class="item"><a class="t" href="#/osoba/${x.id}" style="color:inherit;text-decoration:none"><b>${h(D.fullName(x))}</b><span class="small muted">${V.chips(x)}</span></a>${isMyClient(x)?`<span class="chip">klient</span>`:""}<button class="btn small ghost" data-refunlink="${x.id}" title="Odpojit">${ic("x")}</button></div>`).join("")}</div>`
      :`<p class="small muted">Zatím ti nikoho ${rod(p,"nedoporučil","nedoporučila")}.</p>`}</section>`;
}
// Výběr kontaktu ze seznamu (hledání podle jména, telefonu, města)
function pickPerson(title, exclude, onPick){
  const all=STORE.people().filter(x=>!x.deleted && !exclude.has(x.id)).sort((a,b)=>D.fullName(a).localeCompare(D.fullName(b),"cs"));
  APP.modal(`<h2>${h(title)}</h2><input id="pkQ" placeholder="Hledat jméno, telefon, město…" autocomplete="off"><div id="pkL" class="list" style="max-height:55vh;overflow:auto;margin-top:8px"></div>
    <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn" id="pkX">Zavřít</button></div>`, c=>{
    const q=c.querySelector("#pkQ"), L=c.querySelector("#pkL");
    const draw=()=>{ const n=D.norm(q.value), xs=all.filter(x=>!n||D.norm(D.fullName(x)+" "+(x.phone||"")+" "+(x.city||"")).includes(n)).slice(0,60);
      L.innerHTML=xs.map(x=>`<a class="item" href="#" data-pk="${x.id}"><span class="t"><b>${h(D.fullName(x))}</b><span class="small muted">${h([x.phone,x.city,x.category].filter(Boolean).join(" · "))}</span></span></a>`).join("")||`<p class="muted small">Nic nenalezeno.</p>`;
      L.querySelectorAll("[data-pk]").forEach(a=>a.onclick=e=>{ e.preventDefault(); onPick(STORE.person(a.dataset.pk)); APP.close(); APP.render(); }); };
    q.oninput=draw; draw(); setTimeout(()=>q.focus(),50); c.querySelector("#pkX").onclick=APP.close;
  });
}
// Kdo je nad p v řetězu doporučení (aby nevznikl kruh)
const upline=p=>{ const s=new Set(); let x=p; while(x&&x.referredBy&&!s.has(x.referredBy)){ s.add(x.referredBy); x=STORE.person(x.referredBy); } return s; };
const downline=p=>{ const s=new Set(), st=[p.id]; while(st.length){ const id=st.pop(); STORE.people().forEach(x=>{ if(x.referredBy===id&&!s.has(x.id)){ s.add(x.id); st.push(x.id); } }); } return s; };
function serviceBox(p){
  const due=serviceDue(p); if(!due && !p.lastService) return "";
  const dd=due? D.daysTo(due) : null;
  return `<section class="card" style="margin-top:14px"><h2>Výroční servis</h2>
    ${p.lastService?`<p class="small">Poslední servisní schůzka: <b>${D.fmtDate(p.lastService)}</b></p>`:""}
    ${due?`<p>Další servis: <b>${D.fmtDate(due)}</b> ${dd<0?`<span class="chip warn">po termínu ${-dd} d</span>`:dd<=30?`<span class="chip warn">za ${dd} d</span>`:""}</p>`:""}
    <button class="btn" data-act="svcDone">${ic("check")} Servisní schůzka proběhla dnes</button></section>`;
}
function bindPerson(p){
  const b=(n,f)=>document.querySelectorAll(`[data-act="${n}"]`).forEach(x=>x.onclick=f);
  b("refAdd",()=>APP.personForm(null,{referredBy:p.id, category:"Doporučení", source:"Doporučení: "+D.fullName(p), roles:{klient:{stage:S().pipelines.klient.stages[0].id}}}));
  b("refBySet",()=>pickPerson(rod(p,"Kdo ho doporučil?","Kdo ji doporučil?"), new Set([p.id,...downline(p)]), x=>{ p.referredBy=x.id; p.history.unshift({id:D.uid(),date:D.today(),text:rod(x,"Doporučil","Doporučila")+rod(p," ho: "," ji: ")+D.fullName(x)}); STORE.touch(p); }));
  b("refByClear",()=>{ p.referredBy=""; STORE.touch(p); APP.render(); });
  b("refLink",()=>pickPerson(D.fullName(p)+": koho "+rod(p,"doporučil","doporučila")+"?", new Set([p.id,...upline(p),...referrals(p).map(x=>x.id)]), x=>{
    if(x.referredBy && x.referredBy!==p.id){ const o=STORE.person(x.referredBy); if(!confirm(`${D.fullName(x)} má jako doporučitele ${o?D.fullName(o):"někoho jiného"}. Přepsat?`)) return; }
    x.referredBy=p.id; x.history=x.history||[]; x.history.unshift({id:D.uid(),date:D.today(),text:rod(p,"Doporučil","Doporučila")+rod(x," ho: "," ji: ")+D.fullName(p)}); STORE.touch(x); }));
  document.querySelectorAll("[data-refunlink]").forEach(x=>x.onclick=()=>{ const o=STORE.person(x.dataset.refunlink); if(!o||!confirm(`${D.fullName(o)}: odpojit od doporučitele?`)) return; o.referredBy=""; STORE.touch(o); APP.render(); });
  b("svcDone",()=>{ p.lastService=D.today(); p.history.unshift({id:D.uid(),date:D.today(),text:"Servisní schůzka"}); STORE.touch(p); APP.toast("Zapsáno, další servis za "+(+S().serviceMonths||12)+" měsíců"); APP.render(); });
  document.querySelectorAll("[data-msg]").forEach(x=>x.onclick=e=>{ e.preventDefault(); compose(p, x.dataset.msg, x.dataset.tpl||""); });
}

/* ---------- Koho dnes oslovit ---------- */
function doneSet(){ try{ return JSON.parse(localStorage.getItem(LS_DONE)||"{}"); }catch(e){ return {}; } }
function markDone(key){ const s=doneSet(), t=D.today(); Object.keys(s).forEach(k=>{ if(s[k]<t) delete s[k]; }); s[key]=t; try{ localStorage.setItem(LS_DONE,JSON.stringify(s)); }catch(e){} }
function todayItems(){
  const t=D.today(), done=doneSet(), out=new Map(), add=(p,reason,tpl,prio)=>{ const k=p.id+"|"+reason.k; if(done[k]===t) return;
    const e=out.get(p.id)||{p,reasons:[],prio:99,tpl:""}; e.reasons.push(Object.assign({key:k},reason)); if(prio<e.prio){ e.prio=prio; e.tpl=tpl; } out.set(p.id,e); };
  const people=STORE.people(), noDays=+S().noContactDays||90;
  people.forEach(p=>{
    if(p.nextContact && p.nextContact<=t){ const d=-D.daysTo(p.nextContact); add(p,{k:"nc", txt:(p.nextContactNote||"Slíbený kontakt")+(d>0?` (po termínu ${d} d)`:""), cls:"warn"},"",1); }
    (p.products||[]).filter(D.prodActive).forEach(pr=>{ const n=V.nextAnniv(pr.anniversary); if(n && D.daysTo(n)<=14) add(p,{k:"ann"+pr.id, txt:`Výročí ${pr.type} ${D.daysTo(n)===0?"dnes":"za "+D.daysTo(n)+" d"}`},"vyroci",3); });
    const sd=serviceDue(p); if(sd && D.daysTo(sd)<=14) add(p,{k:"svc", txt:`Výroční servis ${D.daysTo(sd)<0?"po termínu":"do "+D.fmtDate(sd)}`},"servis",4);
  });
  BDAY.upcoming(1).forEach(e=>add(e.p,{k:e.kind, ic:e.kind==="bday"?"cake":"flower", txt:(e.kind==="bday"?"Narozeniny":"Svátek")+(e.inDays===0?" dnes":" zítra")},e.kind==="bday"?"narozeniny":"svatek",2));
  if(window.GROW) GROW.todayExtra(add);
  // Dlouho bez kontaktu (jen lidé v procesu, kteří nemají „NECHCE“ a nemají naplánovaný kontakt)
  const quiet=people.filter(p=>(p.roles.klient||p.roles.nabor) && ["klient","nabor"].some(r=>p.roles[r]&&D.interestOf(p,r)!=="NECHCE") && !(p.nextContact && p.nextContact>t) && !out.has(p.id))
    .map(p=>({p, d:-D.daysTo(lastContact(p))})).filter(x=>x.d>=noDays).sort((a,b)=>b.d-a.d);
  quiet.slice(0,+S().quietPerDay||5).forEach(x=>add(x.p,{k:"quiet", txt:`Bez kontaktu ${x.d} dní`},"",5));
  return {items:[...out.values()].sort((a,b)=>a.prio-b.prio), quietTotal:quiet.length};
}
function todayCard(){
  const {items,quietTotal}=todayItems();
  return `<section class="card todaycard" style="margin-bottom:14px"><div class="row between"><h2>Koho dnes oslovit ${items.length?`<span class="muted small">(${items.length})</span>`:""}</h2><a class="small" href="#/navod">jak to funguje</a></div>
    ${items.length? `<div class="list">${items.map(e=>{ const p=e.p;
      return `<div class="item todo"><span class="dot ${p.personality&&p.personality.type||""}"></span><span class="t"><a href="#/osoba/${p.id}"><b>${h(D.fullName(p))}</b></a>
        <span class="row" style="gap:4px">${e.reasons.map(r=>`<span class="chip ${r.cls||"grey"}">${r.ic?ic(r.ic)+" ":""}${h(r.txt)}</span>`).join("")}</span></span>
        <span class="row acts" style="gap:4px;justify-content:flex-end">${telOf(p)?`<button class="btn small primary" data-call="${p.id}" title="Zavolat">${ic("phone")}</button><button class="btn small" data-tmsg="${p.id}|sms|${e.tpl}" title="SMS / WhatsApp">${ic("message")}</button>`:""}${p.email?`<button class="btn small" data-tmsg="${p.id}|email|${e.tpl}" title="E-mail">${ic("mail")}</button>`:""}
        <button class="btn small ghost" data-tdone="${e.reasons.map(r=>r.key).join(",")}" title="Hotovo / dnes už ne">${ic("check")}</button></span></div>`; }).join("")}</div>
      ${quietTotal>(+S().quietPerDay||5)?`<p class="small muted" style="margin-top:6px">Dalších ${quietTotal-(+S().quietPerDay||5)} lidí je dlouho bez kontaktu. Ukážu je postupně v dalších dnech.</p>`:""}`
    : `<p class="muted small">Na dnešek nic. Můžeš projít Myšlenkovou mapu a vymyslet nové kontakty.</p>`}</section>`;
}
function bindToday(){
  document.querySelectorAll("[data-tdone]").forEach(b=>b.onclick=()=>{ b.dataset.tdone.split(",").forEach(k=>{ markDone(k);
    const [pid,rk]=k.split("|"); if(rk&&rk.startsWith("ref")){ const p=STORE.person(pid); if(p){ p.refAsked=p.refAsked||{}; p.refAsked[rk.slice(3)]=D.today(); STORE.touch(p); } } }); APP.render(); });
  document.querySelectorAll("[data-tmsg]").forEach(b=>b.onclick=()=>{ const [id,ch,tpl]=b.dataset.tmsg.split("|"); const p=STORE.person(id); if(p) compose(p,ch,tpl); });
}

/* ---------- Šablony zpráv ---------- */
const DEFAULT_TPL=[
  {id:"doporuceni", name:"Prosba o doporučení", ch:"sms", subject:"", body:"Ahoj {jmeno}, ještě jednou díky za důvěru. Jsi s tím, co jsme nastavili, spokojený? Pokud ano, napadá tě někdo z rodiny nebo kamarádů, komu bych mohl taky pomoct? Stačí mi jméno a číslo, ozvu se sám a v klidu. {moje_jmeno}"},
  {id:"fixace", name:"Konec fixace hypotéky", ch:"sms", subject:"", body:"Ahoj {jmeno}, blíží se konec fixace tvé hypotéky. Banka ti pošle nabídku, ale často není nejlepší. Rád ti porovnám nabídky a ohlídám, ať zbytečně nepřeplácíš. Kdy by se ti hodilo to probrat? {moje_jmeno}"},
  {id:"pozvanka", name:"Pozvánka na analýzu", ch:"sms", subject:"", body:"Ahoj {jmeno}, tady {moje_jmeno}. Jak jsme se bavili, rád bych ti ukázal, jak si nastavit finance, aby ti na konci měsíce zbylo víc. Zabere to asi hodinu a je to nezávazné. Hodilo by se ti to tento nebo příští týden?"},
  {id:"pripominka", name:"Připomenutí schůzky", ch:"sms", subject:"", body:"Ahoj {jmeno}, jen připomínám naši schůzku. Kdyby se něco změnilo, dej mi prosím vědět. Těším se! {moje_jmeno}"},
  {id:"narozeniny", name:"Přání k narozeninám", ch:"sms", subject:"", body:"Ahoj {jmeno}, všechno nejlepší k narozeninám! Hlavně zdraví, radost a ať se ti daří. {moje_jmeno}"},
  {id:"svatek", name:"Přání k svátku", ch:"sms", subject:"", body:"Ahoj {jmeno}, přeju ti krásný svátek! {moje_jmeno}"},
  {id:"dekuji", name:"Poděkování za doporučení", ch:"sms", subject:"", body:"Ahoj {jmeno}, moc děkuju za doporučení, vážím si toho. Dám ti vědět, jak to dopadlo. {moje_jmeno}"},
  {id:"shrnuti", name:"Shrnutí po schůzce", ch:"email", subject:"Shrnutí naší schůzky", body:"Dobrý den, {jmeno},\n\nděkuji za dnešní schůzku. Posílám krátké shrnutí:\n\n• Co jsme probrali: \n• Na čem jsme se domluvili: \n• Další krok: \n\nKdybyste měl jakýkoli dotaz, klidně se ozvěte.\n\nS pozdravem\n{moje_jmeno}\n{muj_telefon}\n{muj_email}"},
  {id:"servis", name:"Roční servisní schůzka", ch:"email", subject:"Roční kontrola Vašich financí", body:"Dobrý den, {jmeno},\n\nje to zhruba rok od našeho posledního setkání, a proto bych Vám rád nabídl krátkou kontrolu Vašich smluv a financí. Za rok se často změní příjmy, bydlení nebo rodina a smlouvy je dobré tomu přizpůsobit.\n\nHodil by se Vám termín v příštích dvou týdnech?\n\nS pozdravem\n{moje_jmeno}\n{muj_telefon}\n{muj_email}"},
  {id:"vyroci", name:"Výročí smlouvy", ch:"email", subject:"Blíží se výročí Vaší smlouvy", body:"Dobrý den, {jmeno},\n\nblíží se výročí Vaší smlouvy. Je to dobrá příležitost zkontrolovat, jestli Vám stále vyhovuje a jestli neexistuje lepší varianta.\n\nMůžeme se na to krátce podívat? Stačí odpovědět na tento e-mail nebo mi zavolat.\n\nS pozdravem\n{moje_jmeno}\n{muj_telefon}\n{muj_email}"}
];
function templates(){ const s=S(); if(!Array.isArray(s.templates)) s.templates=JSON.parse(JSON.stringify(DEFAULT_TPL));
  // nové výchozí šablony doplnit jednou (smazanou už znovu nepřidávat)
  s.tplAdded=s.tplAdded||[]; ["doporuceni","fixace"].forEach(id=>{ if(s.tplAdded.includes(id)) return; s.tplAdded.push(id); if(!s.templates.some(t=>t.id===id)) s.templates.push(JSON.parse(JSON.stringify(DEFAULT_TPL.find(t=>t.id===id)))); });
  return s.templates; }
const fill=(txt,p)=>SKLON.fill(txt,p);
function compose(p, ch, tplId){
  const list=templates(); ch=ch||"sms";
  let tpl=list.find(t=>t.id===tplId) || list.find(t=>t.ch===ch) || list[0] || {subject:"",body:""};
  const me=S().me||{};
  APP.modal(`<h2>Zpráva – ${h(D.fullName(p))}</h2>
    <label>Šablona</label><select id="mTpl">${list.map(t=>`<option value="${t.id}" ${t===tpl?"selected":""}>${h(t.name)}${t.ch==="email"?" (e-mail)":""}</option>`).join("")}<option value="">— bez šablony —</option></select>
    <div id="mSubjW"><label>Předmět e-mailu</label><input id="mSubj"></div>
    <label>Text (můžeš upravit)</label><textarea id="mBody" rows="9"></textarea>
    ${!me.name?`<p class="small muted">Tip: své jméno, telefon a e-mail do podpisu nastavíš v Nastavení → Můj profil.</p>`:""}
    <div class="row" style="margin-top:12px;flex-wrap:wrap">${telOf(p)?`<button class="btn primary" data-send="sms">SMS</button><button class="btn" data-send="wa">WhatsApp</button>`:""}${p.email?`<button class="btn primary" data-send="email">${ic("mail")} E-mail</button>`:`<span class="small muted">E-mail u kontaktu chybí.</span>`}<button class="btn" data-send="copy">Kopírovat</button><span class="grow"></span><button class="btn ghost" id="mClose">Zavřít</button></div>`,
  c=>{
    const sel=c.querySelector("#mTpl"), sub=c.querySelector("#mSubj"), body=c.querySelector("#mBody");
    const load=()=>{ const t=list.find(x=>x.id===sel.value)||{subject:"",body:""}; sub.value=fill(t.subject,p); body.value=fill(t.body,p); };
    sel.onchange=load; load();
    c.querySelector("#mClose").onclick=APP.close;
    c.querySelectorAll("[data-send]").forEach(b=>b.onclick=async()=>{
      const kind=b.dataset.send, txt=body.value, name=(list.find(x=>x.id===sel.value)||{name:"zpráva"}).name;
      if(kind==="copy"){ try{ await navigator.clipboard.writeText(txt); APP.toast("Zkopírováno"); }catch(e){ body.select(); APP.toast("Označeno, zkopíruj Ctrl+C"); } return; }
      let url="";
      if(kind==="sms") url=`sms:${telOf(p)}${/iPhone|iPad|Mac/.test(navigator.userAgent)?"&":"?"}body=${encodeURIComponent(txt)}`;
      if(kind==="wa") url=`https://wa.me/${intlOf(p)}?text=${encodeURIComponent(txt)}`;
      if(kind==="email") url=`mailto:${encodeURIComponent(p.email)}?subject=${encodeURIComponent(sub.value)}&body=${encodeURIComponent(txt)}`;
      p.history.unshift({id:D.uid(), date:D.today(), text:`Zpráva (${kind==="wa"?"WhatsApp":kind==="email"?"e-mail":"SMS"}): ${name}`}); STORE.touch(p);
      APP.close();
      if(window.TEST) TESTM.noCall(); else if(kind==="wa") window.open(url,"_blank","noopener"); else location.href=url;
      setTimeout(()=>APP.render(),300);
    });
  });
}
/* ---------- Můj profil (poradce) ---------- */
// settings.me = {firstName, lastName, name (celé jméno, kvůli starším částem), phone, email}
function meOf(){ const m=Object.assign({}, S().me||{}); if(!m.firstName && !m.lastName && m.name){ const p=m.name.trim().split(/\s+/); m.firstName=p.slice(0,-1).join(" ")||p[0]||""; m.lastName=p.length>1?p[p.length-1]:""; } return m; }
function meFields(){ const m=meOf();
  return `<div class="grid g2"><div><label>Jméno</label><input data-me="firstName" value="${h(m.firstName||"")}" autocomplete="given-name"></div><div><label>Příjmení</label><input data-me="lastName" value="${h(m.lastName||"")}" autocomplete="family-name"></div>
    <div><label>Telefon</label><input data-me="phone" type="tel" value="${h(m.phone||"")}" autocomplete="tel"></div><div><label>E-mail</label><input data-me="email" type="email" value="${h(m.email||"")}" autocomplete="email"></div></div>`; }
function saveMe(root){ const s=S(), m=meOf(); root.querySelectorAll("[data-me]").forEach(e=>m[e.dataset.me]=e.value.trim()); m.name=[m.firstName,m.lastName].filter(Boolean).join(" "); s.me=m; }
function bindMe(root, sv){ root.querySelectorAll("[data-me]").forEach(e=>e.onchange=()=>{ saveMe(root); sv(); }); }
// Při prvním spuštění: zeptat se na údaje poradce (jen jednou na zařízení, a jen když nejsou nastavené)
function askProfile(force){
  const m=meOf(); if(!force){ let asked=null; try{ asked=localStorage.getItem("ovbk.profileAsked"); }catch(e){} if(asked || m.name || m.firstName) return; }
  try{ localStorage.setItem("ovbk.profileAsked","1"); }catch(e){}
  APP.modal(`<h2>Tvoje údaje</h2><p class="small muted">Jako poradce. Propíšou se do finančních plánů a podpisu zpráv. Změníš je kdykoli v Nastavení → Můj profil.</p>${meFields()}
    <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn" id="meLater">Později</button><button class="btn primary" id="meOk">Uložit</button></div>`, c=>{
    c.querySelector("#meLater").onclick=APP.close;
    c.querySelector("#meOk").onclick=()=>{ saveMe(c); STORE.settingsChanged(); APP.close(); APP.toast("Uloženo"); APP.render(); };
  });
}
// Nastavení: profil + šablony
function settingsSection(){
  const me=S().me||{}, list=templates();
  return `<details class="sec" id="sec-profil"><summary>Můj profil (poradce)</summary><div class="in">
    <p class="small muted">Tyto údaje se propíšou do finančních plánů a do šablon zpráv ({moje_jmeno}, {muj_telefon}, {muj_email}).</p>
    ${meFields()}</div></details>
  <details class="sec" id="sec-sablony"><summary>Šablony zpráv (SMS, WhatsApp, e-mail)</summary><div class="in">
    <p class="small muted">V textu můžeš použít: {jmeno} (Terezo), {osloveni} (paní Malá, pane Nováku), {prijmeni}, {cele_jmeno}, {moje_jmeno}, {muj_telefon}, {muj_email}. Doplní se samy, oslovení v 5. pádě.</p>
    <p class="small muted">Text piš v mužském rodě. U ženy se sám změní (Byl jsi spokojený → Byla jsi spokojená) podle pohlaví na kartě kontaktu. Když chceš tvar určit ručně, napiš {spokojený|spokojená}.</p>
    <p class="small muted">Tvoje jméno, telefon a e-mail do podpisu se berou z části Můj profil (poradce) výše.</p>
    <h3>Šablony</h3>
    <div class="list">${list.map((t,i)=>`<div class="item"><span class="t"><b>${h(t.name)}</b><span class="small muted">${t.ch==="email"?"E-mail":"SMS / WhatsApp"} · ${h(t.body.slice(0,70))}…</span></span><span class="row" style="gap:4px"><button class="btn small" data-tpledit="${i}">Upravit</button><button class="btn small ghost" data-tpldel="${i}" title="Smazat">${ic("x")}</button></span></div>`).join("")}</div>
    <div class="row" style="margin-top:8px"><button class="btn small primary" id="tplNew">+ Nová šablona</button><button class="btn small" id="tplDef">Doplnit doporučené</button></div>
  </div></details>`;
}
function tplForm(i){
  const list=templates(), t= i==null? {id:D.uid(), name:"", ch:"sms", subject:"", body:""} : Object.assign({},list[i]);
  APP.modal(`<h2>${i==null?"Nová šablona":"Upravit šablonu"}</h2>
    <label>Název</label><input id="t_name" value="${h(t.name)}" placeholder="např. Pozvánka na ÚR">
    <label>Pro</label><select id="t_ch"><option value="sms" ${t.ch!=="email"?"selected":""}>SMS / WhatsApp</option><option value="email" ${t.ch==="email"?"selected":""}>E-mail</option></select>
    <div id="t_subW" class="${t.ch==="email"?"":"hidden"}"><label>Předmět</label><input id="t_sub" value="${h(t.subject)}"></div>
    <label>Text</label><textarea id="t_body" rows="10">${h(t.body)}</textarea>
    <p class="small muted">Proměnné: {jmeno} (v 5. pádě), {osloveni} (pane Nováku), {prijmeni}, {cele_jmeno}, {moje_jmeno}, {muj_telefon}, {muj_email}. Piš v mužském rodě, u ženy se text změní sám.</p>
    <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn" id="tCancel">Zrušit</button><button class="btn primary" id="tSave">Uložit</button></div>`,
  c=>{ const ch=c.querySelector("#t_ch"); ch.onchange=()=>c.querySelector("#t_subW").classList.toggle("hidden",ch.value!=="email");
    c.querySelector("#tCancel").onclick=APP.close;
    c.querySelector("#tSave").onclick=()=>{ t.name=c.querySelector("#t_name").value.trim()||"Šablona"; t.ch=ch.value; t.subject=c.querySelector("#t_sub").value; t.body=c.querySelector("#t_body").value;
      if(i==null) list.push(t); else list[i]=t; STORE.settingsChanged(); APP.close(); APP.render(); }; });
}
function bindSettings(rerender){
  const s=S(), sv=()=>STORE.settingsChanged();
  bindMe(document, sv);
  document.querySelectorAll("[data-tpledit]").forEach(b=>b.onclick=()=>tplForm(+b.dataset.tpledit));
  document.querySelectorAll("[data-tpldel]").forEach(b=>b.onclick=()=>{ const l=templates(), t=l[+b.dataset.tpldel]; if(!confirm(`Smazat šablonu „${t.name}“?`)) return; l.splice(+b.dataset.tpldel,1); sv(); rerender(); });
  const n=document.getElementById("tplNew"); if(n) n.onclick=()=>tplForm(null);
  const d=document.getElementById("tplDef"); if(d) d.onclick=()=>{ const l=templates(); let k=0; DEFAULT_TPL.forEach(t=>{ if(!l.some(x=>x.id===t.id)){ l.push(JSON.parse(JSON.stringify(t))); k++; } }); sv(); APP.toast(k?`Doplněno ${k} šablon`:"Všechny doporučené už máš"); rerender(); };
}

/* ---------- Úspěšnost a plán na cíl BJ ---------- */
function statsCard(gbj, bjNow, daysLeft){
  const from=D.addDays(D.today(),-182), ev=STORE.state.events.filter(e=>!e.deleted && e.date>=from);
  const c=m=>ev.filter(e=>e.metric===m).length;
  const O=c("osloveni"), PA=c("pozvani_analyza"), A=c("analyza"), P=c("produkt"), PU=c("pozvani_ur"), U=c("ur"), SP=c("spolupracovnik");
  const pct=(a,b)=>b? Math.round(a/b*100)+" %" : "–";
  const prods=[]; STORE.people().forEach(p=>(p.products||[]).forEach(x=>{ if(x.origin==="moje" && +x.bj>0 && (x.anniversary||x.addedAt||"")>=D.addDays(D.today(),-365)) prods.push(+x.bj); }));
  const avg=prods.length? prods.reduce((a,b)=>a+b,0)/prods.length : 0;
  const row=(n,a,b,r)=> !b? "" : `<tr><td>${n}</td><td style="text-align:right"><b>${a}</b> z ${b}</td><td style="text-align:right">${r}</td></tr>`;
  let plan="";
  const rem=Math.max(0,gbj-bjNow);
  if(!gbj) plan=`<p class="small muted">Nastav si cíl BJ v Nastavení → Měsíční cíle a spočítám, kolik lidí oslovit.</p>`;
  else if(rem===0) plan=`<p><b>Cíl BJ je splněný.</b> ${ic("sparkles")}</p>`;
  else if(!avg || !A || !O || !P) plan=`<p class="small muted">Na výpočet zatím nemám dost dat. Potřebuju za posledních 6 měsíců aspoň nějaké oslovení, analýzu a sjednaný produkt s BJ.</p>`;
  else{
    const nP=Math.ceil(rem/avg), nA=Math.ceil(nP/(P/A)), nO=Math.ceil(nA/(A/O)), wk=Math.max(1,daysLeft/7);
    plan=`<p class="small">Zbývá <b>${D.fmtBJ(rem)} BJ</b>. Průměrně máš <b>${D.fmtBJ(avg)} BJ</b> na produkt.</p>
      <ol class="small" style="padding-left:20px;margin:6px 0">
      <li>Produkty: ${D.fmtBJ(rem)} BJ ÷ ${D.fmtBJ(avg)} BJ/produkt = <b>${nP}</b> ${nP===1?"produkt":nP<5?"produkty":"produktů"}</li>
      <li>Analýzy: ${nP} ÷ ${pct(P,A)} úspěšnost = <b>${nA}</b> ${nA===1?"analýza":nA<5?"analýzy":"analýz"}</li>
      <li>Oslovení: ${nA} ÷ ${pct(A,O)} úspěšnost = <b>${nO}</b> lidí</li></ol>
      ${daysLeft>=7?`<p class="small">Do uzávěrky zbývá ${daysLeft} dní, to je zhruba <b>${Math.ceil(nO/wk)} oslovení</b> a <b>${Math.ceil(nA/wk)} analýz</b> týdně.</p>`:`<p class="small">Do uzávěrky ${daysLeft===0?"zbývá poslední den":daysLeft===1?"zbývá 1 den":`zbývají ${daysLeft} dny`}, takže nové oslovení se projeví spíš v dalším měsíci. Soustřeď se na domluvené analýzy.</p>`}
      <p class="small muted">Je to odhad z tvých výsledků za posledních 6 měsíců, ne jistota.</p>`;
  }
  return `<section class="card" style="margin-top:14px"><h2>Úspěšnost (posledních 6 měsíců)</h2>
    <table class="t">${row("Oslovení → analýza",A,O,pct(A,O))}${row("Pozvání → analýza",A,PA,pct(A,PA))}${row("Analýza → produkt",P,A,pct(P,A))}${row("Oslovení → ÚR",U,O,pct(U,O))}${row("ÚR → pozvání na ÚR",U,PU,pct(U,PU))}${row("ÚR → spolupracovník",SP,U,pct(SP,U))}</table>
    <h3 style="margin-top:14px">Kolik oslovit na cíl BJ</h3>${plan}</section>`;
}

window.EXTRA={ pickPerson, askProfile, meOf, todayCard, bindToday, todayItems, refBox, serviceBox, bindPerson, serviceDue, compose, templates, settingsSection, bindSettings, statsCard, lastContact, DEFAULT_TPL, addMonths };
})();
