/* Obrazovky aplikace */
(function(){
const h=D.esc;
const S=()=>STORE.settings();
const roleName={klient:"Klient", nabor:"Nábor"};
const ROLES=["klient","nabor"];

function stageName(role,id){ const s=STORE.stage(role,id); return s?s.name:"?"; }
function typeOf(p){ return p.personality && p.personality.type || ""; }
function nextAnniv(iso){
  if(!iso) return null;
  const t=D.today(); const md=iso.slice(5,10); let y=+t.slice(0,4);
  let c=`${y}-${md}`; if(md==="02-29" && !(y%4===0&&(y%100!==0||y%400===0))) c=`${y}-02-28`;
  if(c<t) c=`${y+1}-${md==="02-29"?"02-28":md}`;
  return c;
}
function chips(p){
  let s="";
  const ic=r=>{ const i=D.interestOf(p,r); return i?`<span class="chip ${i==="NECHCE"?"warn":"grey"}" title="Zájem – ${r==="klient"?"klient":"nábor"}">${h(i)}</span> `:""; };
  if(p.roles.klient) s+=`<span class="chip k" title="Klient">K: ${h(stageName("klient",p.roles.klient.stage))}</span> `+ic("klient");
  if(p.roles.nabor) s+=`<span class="chip n" title="Nábor">N: ${h(stageName("nabor",p.roles.nabor.stage))}</span> `+ic("nabor");
  return s;
}
function ncDone(p){
  p.history.unshift({id:D.uid(), date:D.today(), text:"Hotovo: "+(p.nextContactNote||"kontakt")});
  const tid=p.nextTaskId; p.nextContact=""; p.nextContactNote=""; p.nextTaskId=""; STORE.touch(p);
  if(tid && window.GT && GT.configured()) GT.complete(tid).catch(()=>{});
}
// Fajfka u úkolu v „Dnes a tento týden“ (klik = hotovo, odkaz na kartu se neotevře)
document.addEventListener("click",e=>{ const b=e.target.closest("[data-ncdone]"); if(!b) return; e.preventDefault(); e.stopPropagation(); const p=STORE.person(b.dataset.ncdone); if(p){ ncDone(p); APP.toast&&APP.toast("Hotovo: "+D.fullName(p)); APP.render(); } }, true);
function personRow(p, extra, task){
  const nc=p.nextContact? D.daysTo(p.nextContact) : null;
  const ncTxt = nc==null? "" : nc<0? `<span class="chip warn">po termínu ${-nc} d</span>` : nc===0? `<span class="chip warn">dnes</span>` : `<span class="small muted">${D.fmtDate(p.nextContact)}</span>`;
  const tel=String(p.phone||"").replace(/[^\d+]/g,"");
  return `<a class="item" href="#/osoba/${p.id}" data-sw="1"${tel?` data-tel="${h(tel)}"`:""}>${task?`<button class="taskck" data-ncdone="${p.id}" title="Hotovo">${ic("circle",null,false)}</button>`:""}<span title="${h(typeOf(p)||"typ nezjištěn")}">${FX.avatar(p, typeOf(p))}</span>
    <span class="t"><b>${h(D.fullName(p))}</b><span class="small muted">${h([p.phone,p.category,p.company].filter(Boolean).join(" · "))}</span></span>
    <span class="row" style="gap:4px;justify-content:flex-end">${extra||chips(p)} ${ncTxt}</span></a>`;
}
function searchPeople(q){
  q=D.norm(q); if(!q) return [];
  const qp=q.replace(/\D/g,"");
  return STORE.people().filter(p=>{
    const hay=D.norm([p.firstName,p.lastName,p.company,p.city,p.category,p.notes,p.email,(p.tags||[]).join(" ")].join(" "));
    return hay.includes(q) || (qp.length>=3 && String(p.phone).replace(/\D/g,"").includes(qp));
  });
}
function ym(d){ return (d||D.today()).slice(0,7); }
function monthLabel(ym){ const [y,m]=ym.split("-"); return ["leden","únor","březen","duben","květen","červen","červenec","srpen","září","říjen","listopad","prosinec"][+m-1]+" "+y; }
function shiftMonth(ymv, n){ const [y,m]=ymv.split("-").map(Number); const d=new Date(y,m-1+n,1); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0"); }

/* ---------- PŘEHLED ---------- */
// Logo odkazu: vlastní (nahrané, data URL), nebo vestavěné podle adresy
const LINK_LOGOS=[[/(^|\.)ovb(portal)?\.cz$/,"img/odkazy/ovb.svg"],[/(^|\.)(profiplanportal|profifp)\.cz$/,"img/odkazy/profifp.svg"]];
function linkLogo(l){ if(l.logo) return l.logo; if(l.noLogo) return ""; let host=""; try{ host=new URL(l.url).hostname.replace(/^www\./,""); }catch(e){} const m=LINK_LOGOS.find(([re])=>re.test(host)); return m? m[1] : ""; }
/* Přehled: vlastní pořadí a skrytí karet (settings.homeLayout = {order:[], hidden:[]}) */
const HOME_BLOCKS=[["weekrev","Týden v číslech (pá–ne)",1],["links","Odkazy",1],["week","Dnes a tento týden",1],["close","Uzávěrka a BJ",1],["plan","Plán na dnes",1],["today","Koho dnes oslovit",1],["goals","Cíle měsíce",0],["funK","Proces – klienti",0],["funN","Proces – nábor",0]];
const SIDE_BLOCKS=[["ovb","Z OVB: příležitosti a akce",1],["rates","Kurzy",1],["ideas","Náměty k oslovení",1],["news","Novinky ze světa financí",1]];
const LAYOUTS={main:[HOME_BLOCKS,"homeLayout"], side:[SIDE_BLOCKS,"sideLayout"]};
let homeEdit=false;
function homeOrder(kind){ kind=kind||"main"; const [B,key]=LAYOUTS[kind], L=S()[key]||{}, ids=B.map(b=>b[0]); const o=(L.order||[]).filter(x=>ids.includes(x)); ids.forEach((x,i)=>{ if(o.includes(x)) return; const prev=ids.slice(0,i).reverse().find(y=>o.includes(y)); o.splice(prev? o.indexOf(prev)+1 : 0, 0, x); }); return {order:o, hidden:new Set(L.hidden||[])}; }
function homeLayoutHtml(BL, kind){
  kind=kind||"main"; const BB=LAYOUTS[kind][0], {order,hidden}=homeOrder(kind), full=id=>(BB.find(b=>b[0]===id)||[])[2];
  let out="", half=[];
  const flush=()=>{ if(half.length){ out+=`<div class="grid g2 hgrid">${half.join("")}</div>`; half=[]; } };
  order.forEach((id,i)=>{
    const hid=hidden.has(id); if(hid && !homeEdit) return;
    const name=(BB.find(b=>b[0]===id)||[])[1];
    const tools=homeEdit? `<div class="hltools"><b>${h(name)}</b><span class="row" style="gap:4px"><button class="btn small" data-hlmove="${kind}|${id}|-1" ${i===0?"disabled":""} title="Nahoru">${ic("arrow-up")}</button><button class="btn small" data-hlmove="${kind}|${id}|1" ${i===order.length-1?"disabled":""} title="Dolů">${ic("arrow-down")}</button><button class="btn small ${hid?"":"ghost"}" data-hlhide="${kind}|${id}">${hid?"Zobrazit":"Skrýt"}</button></span></div>` : "";
    const body=hid? `<section class="card muted small">Skryto</section>` : (BL[id]||"");
    const html=homeEdit? `<div class="hlblock${hid?" hlhidden":""}" data-blk="${id}">${tools}${body}</div>` : `<div class="hlblock" data-blk="${id}">${body}</div>`;
    if(full(id)){ flush(); out+=html; } else half.push(html);
  });
  flush(); return out;
}
function home(){
  const people=STORE.people(), t=D.today(), wk=D.addDays(t,7);
  const calls=people.filter(p=>p.nextContact && p.nextContact<=wk).sort((a,b)=>a.nextContact.localeCompare(b.nextContact));
  const ann=[]; people.forEach(p=>(p.products||[]).filter(D.prodActive).forEach(pr=>{ const n=nextAnniv(pr.anniversary); if(n && D.daysTo(n)<=(pr.remindDays??S().remindDays)+0) ann.push({p,pr,n}); }));
  ann.sort((a,b)=>a.n.localeCompare(b.n));
  const m=ym(), G=S().goals;
  const goals=(D.GOAL_METRICS.some(x=>G[x.id]>0)? `<div class="rings">${D.GOAL_METRICS.filter(x=>G[x.id]>0).map(x=>FX.ring(STORE.monthCount(x.id,m), G[x.id], x.name, icMetric(x.id,x.name))).join("")}</div>` : "") || `<p class="muted small">Nastav si cíle v Nastavení → Cíle.</p>`;
  const funnel=role=>{
    const st=S().pipelines[role].stages, cnt=st.map(s=>people.filter(p=>p.roles[role]&&p.roles[role].stage===s.id).length), mx=Math.max(1,...cnt);
    return `<div class="funnel">${st.map((s,i)=>`<a class="fbar ${role==="nabor"?"n":""}" href="#/proces/${role}"><span>${icStage(s.name)} ${h(s.name)}</span><span class="b"><i style="width:${cnt[i]/mx*100}%"></i></span><b>${cnt[i]}</b></a>`).join("")}</div>`;
  };
  const rule=S().closeRule||"firstNext", per=D.closePeriod(t,rule), dl=D.daysTo(per.end), bj=D.bjInPeriod(people,per), gbj=+G.bj||0;
  const nd=NAMEDAYS.on(t), bdays=BDAY.upcoming(14);
  const evRow=e=>`<a class="item" href="#/osoba/${e.p.id}"><span class="dot ${typeOf(e.p)}"></span><span class="t"><b>${h(D.fullName(e.p))}</b><span class="small muted">${e.kind==="bday"?`${ic("cake")} narozeniny${e.age>0&&e.age<120?` (${e.age} let)`:""}`:`${ic("flower")} svátek`}</span></span><span class="chip ${e.inDays===0?"warn":""}">${e.inDays===0?"dnes":e.inDays===1?"zítra":D.fmtDate(e.date)}</span></a>`;
  const BL={
    links:`  <section class="card" style="margin-bottom:14px"><div class="row between"><h2>Odkazy</h2><a class="small" href="#/nastaveni/odkazy">upravit</a></div>
    <div class="links">${S().links.map(l=>{ const lg=linkLogo(l); return lg? `<a class="link haslogo" href="${h(l.url)}" target="_blank" rel="noopener"><img src="${h(lg)}" alt=""><span>${h(l.name)}</span></a>` : `<a class="link${S().links.some(linkLogo)?" haslogo":""}" href="${h(l.url)}" target="_blank" rel="noopener"><span class="ico">${h((l.name||"?")[0])}</span><span>${h(l.name)}</span></a>`; }).join("")}</div>
  </section>`,
    week:`    <section class="card"><h2>Dnes a tento týden</h2>
      <div class="list">${calls.length? calls.map(p=>personRow(p, `<span class="small muted">${h(p.nextContactNote||"")}</span>`, true)).join("") : `<p class="muted small">Na tento týden nemáš naplánovaný žádný kontakt.</p>`}</div>
      <h3>Narozeniny a svátky</h3>
      <div class="list">${bdays.length? bdays.slice(0,12).map(evRow).join("") : `<p class="muted small">V příštích 14 dnech nikdo. Datum narození doplníš v kartě kontaktu → Upravit.</p>`}</div>
      <h3>Blížící se výročí</h3>
      <div class="list">${ann.length? ann.slice(0,12).map(a=>`<a class="item" href="#/osoba/${a.p.id}"><span class="pic">${icProd(a.pr.type)}</span><span class="t"><b>${h(D.fullName(a.p))}</b><span class="small muted">${h(a.pr.type)}${a.pr.institution?" · "+h(a.pr.institution):""}</span></span><span class="chip">${D.fmtDate(a.n)} (${D.daysTo(a.n)} d)</span></a>`).join("") : `<p class="muted small">Žádné výročí v nejbližší době.</p>`}</div>
    </section>`,
    close:`  <section class="card closecard"><div class="cc"><div><span class="small muted">Do uzávěrky</span><b>${dl===0?"dnes":dl===1?"1 den":dl<5?dl+" dny":dl+" dní"}</b><span class="small muted">út ${D.fmtDate(per.end).replace(/ \d{4}$/,"")}</span></div>
    <div><span class="small muted">BJ v měsíci</span><b>${D.fmtBJ(bj)}${gbj?` <span class="muted small">/ ${D.fmtBJ(gbj)}</span>`:""}</b><span class="small muted">od ${D.fmtDate(per.start).replace(/ \d{4}$/,"")}</span></div>
    ${gbj?`<div><span class="small muted">Zbývá do cíle</span><b class="${bj>=gbj?"ok":""}">${bj>=gbj?"splněno "+ic("check"):D.fmtBJ(gbj-bj)+" BJ"}</b></div>`:`<div><span class="small muted">Cíl BJ</span><a class="small" href="#/nastaveni/cile">nastavit</a></div>`}</div>
    ${gbj?`<div class="progress" style="margin-top:8px"><i style="width:${Math.min(100,bj/gbj*100)}%"></i></div>`:""}</section>`,
    today:EXTRA.todayCard(),
    plan:GROW.planCard(),
    weekrev:GROW.weekCard(),
    goals:`    <section class="card"><div class="row between"><h2>Cíle – ${monthLabel(m)}</h2><a class="small" href="#/cile">detail</a></div>${goals}</section>`,
    funK:`    <section class="card"><h2>Proces – klienti</h2>${funnel("klient")}</section>`,
    funN:`    <section class="card"><h2>Proces – nábor</h2>${funnel("nabor")}</section>`
  };
  return `
  <div class="row between"><div><h1 style="margin-bottom:2px" class="fxhello">${h(FX.greet())}</h1><div class="row small" style="gap:10px">${FX.streakChip()}<a href="#" id="verLink" class="small muted" style="text-decoration:none">Přehled · verze ${h(VER.VERSION)} · co je nového</a></div></div><div class="row"><a class="btn small" href="#/navod">${ic("help")} Návod</a><a class="btn small" href="#/nastaveni">${ic("settings")} Nastavení</a></div></div>
  <div class="today small">${nd.length?`Dnes má svátek <b>${nd.map(h).join(", ")}</b>`:"Dnes nemá svátek nikdo z kalendáře"}${bdays.filter(e=>e.inDays===0).length?` · <b>${bdays.filter(e=>e.inDays===0).map(e=>h(D.fullName(e.p))+" "+ic(e.kind==="bday"?"cake":"flower")).join(", ")}</b>`:""}</div>
  ${annCard()}
  <div class="search"><input id="homeSearch" type="search" placeholder="Hledat jméno, telefon, firmu, poznámku…" autocomplete="off"></div>
  <div id="homeResults" class="card hidden" style="margin-bottom:14px"></div>
  <div class="row" style="justify-content:flex-end;margin:-6px 0 8px"><button class="btn small ghost" id="hlEdit">${homeEdit?ic("check")+" Hotovo":ic("settings")+" Upravit rozložení"}</button></div>
  <div class="homegrid"><div class="hmain">${homeLayoutHtml(BL,"main")}</div>
  <aside class="hside">${homeLayoutHtml(Object.assign(MARKET.blocks(),{ovb:OVBN.block()}),"side")}</aside></div>
`;
}
function annCard(){ const seen=new Set(S().annSeen||[]), L=(TEAM.inbox()||[]).filter(a=>!seen.has(a.id)); if(!L.length) return "";
  return L.map(a=>`<section class="card anncard"><div class="row between" style="gap:8px"><b>${ic("megaphone")} ${h(a.title)}</b><button class="btn small ghost" data-annok="${h(a.id)}" title="Přečteno">${ic("check")}</button></div>${a.text?`<div class="small" style="white-space:pre-line;margin-top:4px">${h(a.text)}</div>`:""}<div class="small muted" style="margin-top:4px">${h(D.fmtDate(a.date))}</div></section>`).join(""); }
function homeBind(){
  EXTRA.bindToday();
  document.querySelectorAll("[data-annok]").forEach(b=>b.onclick=()=>{ const s=S(); s.annSeen=[...new Set([...(s.annSeen||[]), b.dataset.annok])].slice(-200); STORE.settingsChanged(); APP.render(); });
  const he=document.getElementById("hlEdit"); if(he) he.onclick=()=>{ homeEdit=!homeEdit; APP.render(); };
  const save=(kind,order,hidden)=>{ S()[LAYOUTS[kind][1]]={order, hidden:[...hidden]}; STORE.settingsChanged(); APP.render(); };
  document.querySelectorAll("[data-hlmove]").forEach(b=>b.onclick=()=>{ const [kind,id,d]=b.dataset.hlmove.split("|"), {order,hidden}=homeOrder(kind), i=order.indexOf(id), j=i+(+d); if(j<0||j>=order.length) return; [order[i],order[j]]=[order[j],order[i]]; save(kind,order,hidden); });
  document.querySelectorAll("[data-hlhide]").forEach(b=>b.onclick=()=>{ const [kind,id]=b.dataset.hlhide.split("|"), {order,hidden}=homeOrder(kind); hidden.has(id)? hidden.delete(id) : hidden.add(id); save(kind,order,hidden); });
  MARKET.bind(); OVBN.bind();
  const vl=document.getElementById("verLink"); if(vl) vl.onclick=e=>{ e.preventDefault(); APP.showChanges(); };
  const i=document.getElementById("homeSearch"), r=document.getElementById("homeResults");
  i.addEventListener("input",()=>{ const res=searchPeople(i.value); r.classList.toggle("hidden",!i.value); r.innerHTML=res.length? `<div class="list">${res.slice(0,30).map(p=>personRow(p)).join("")}</div>` : `<p class="muted">Nic nenalezeno.</p>`; });
}

/* ---------- LIDÉ ---------- */
let lideState={role:"klient", stage:[], cat:[], interest:[], gender:[], q:"", sort:"name", open:""};
function lide(){
  const s=lideState, role=s.role;
  let list=STORE.people();
  if(role!=="vse") list=list.filter(p=>p.roles[role]);
  // Vícenásobný filtr: v rámci jedné skupiny stačí jedna shoda (nebo), mezi skupinami musí platit všechny (a)
  if(role!=="vse" && s.stage.length) list=list.filter(p=>s.stage.includes(p.roles[role].stage));
  if(s.cat.length) list=list.filter(p=>s.cat.includes(p.category||"-"));
  if(s.gender.length) list=list.filter(p=>s.gender.includes(D.genderOf(p)||"-"));
  if(s.interest.length) list=list.filter(p=>s.interest.some(i=>{ const want=i==="-"?"":i; return role!=="vse"? D.interestOf(p,role)===want : ["klient","nabor"].some(r=>p.roles[r]&&D.interestOf(p,r)===want); }));
  if(s.q){ const ids=new Set(searchPeople(s.q).map(p=>p.id)); list=list.filter(p=>ids.has(p.id)); }
  const by={ name:(a,b)=>(a.lastName+a.firstName).localeCompare(b.lastName+b.firstName,"cs"), next:(a,b)=>(a.nextContact||"9").localeCompare(b.nextContact||"9"), new:(a,b)=>b.createdAt.localeCompare(a.createdAt) };
  list.sort(by[s.sort]);
  const stages= role==="vse"? [] : S().pipelines[role].stages;
  return `<h1>Lidé</h1>
  <div class="tabs"><a href="#/lide"><button class="on">Seznam</button></a><a href="#/mapa"><button>Myšlenková mapa</button></a></div>
  <div class="tabs">${[["klient","Klienti"],["nabor","Nábor"],["vse","Všichni"]].map(([k,n])=>`<button data-role="${k}" class="${role===k?"on":""}">${n} (${k==="vse"?STORE.people().length:STORE.people().filter(p=>p.roles[k]).length})</button>`).join("")}</div>
  <div class="search"><input id="lq" type="search" placeholder="Hledat…" value="${h(s.q)}"></div>
  <div class="grid g3" style="margin-bottom:12px">
    ${role!=="vse"?msel("stage","Fáze",stages.map(x=>[x.id,x.name,icStage(x.name)])):""}
    ${msel("cat","Kategorie",S().categories.map(c=>[c,c]).concat([["-","bez kategorie"]]))}
    ${msel("interest","Zájem",S().decisions.map(c=>[c,c]).concat([["-","neuvedeno"]]))}
    ${msel("gender","Pohlaví",[["m","Muž",ic("user",null,"#3B82F6")],["z","Žena",ic("user",null,"#EC4899")],["-","nezjištěno"]])}
    <select id="fSort"><option value="name" ${s.sort==="name"?"selected":""}>Řadit: příjmení</option><option value="next" ${s.sort==="next"?"selected":""}>Řadit: další kontakt</option><option value="new" ${s.sort==="new"?"selected":""}>Řadit: nejnovější</option></select>
  </div>
  ${(()=>{ const act=[["stage",stages.map(x=>[x.id,x.name])],["cat",S().categories.map(c=>[c,c]).concat([["-","bez kategorie"]])],["interest",S().decisions.map(c=>[c,c]).concat([["-","zájem neuveden"]])],["gender",[["m","Muž"],["z","Žena"],["-","pohlaví nezjištěno"]]]].flatMap(([k,opts])=>s[k].map(v=>[k,v,(opts.find(o=>o[0]===v)||[v,v])[1]]));
    return act.length? `<div class="fchips">${act.map(([k,v,n])=>`<button class="chip" data-funset="${k}|${h(v)}" title="Zrušit">${h(n)} ${ic("x",null,false)}</button>`).join("")}<button class="chip grey" data-fclear="1">Zrušit filtry</button></div>` : ""; })()}
  <div class="card"><div class="small muted" style="margin-bottom:6px">${list.length} lidí</div><div class="list">${list.map(p=>personRow(p)).join("")||`<p class="muted">Nikdo tu není.</p>`}</div></div>`;
}
function msel(k, label, opts){
  const s=lideState, sel=s[k], names=opts.filter(o=>sel.includes(o[0])).map(o=>o[1]);
  return `<div class="msel" data-msel="${k}"><button class="btn" type="button" data-mtog="${k}"><span>${h(label)}: ${sel.length? (sel.length>1? `${sel.length} vybrané` : h(names[0]||sel[0])) : "vše"}</span>${ic(s.open===k?"chevron-up":"chevron-down",null,false)}</button>
    ${s.open===k?`<div class="pop">${opts.map(([v,n,i])=>`<label><input type="checkbox" data-mopt="${k}" value="${h(v)}" ${sel.includes(v)?"checked":""}>${i||""} ${h(n)}</label>`).join("")}</div>`:""}</div>`;
}
document.addEventListener("click",e=>{ if(!lideState.open || !/^#\/lide/.test(location.hash)) return; if(!e.target.closest(".msel")){ lideState.open=""; APP.render(); } });
function lideBind(){
  document.querySelectorAll("[data-role]").forEach(b=>b.onclick=()=>{ lideState.role=b.dataset.role; lideState.stage=[]; APP.render(); });
  const set=(id,k)=>{ const e=document.getElementById(id); if(e) e.onchange=()=>{ lideState[k]=e.value; APP.render(); }; };
  set("fSort","sort");
  document.querySelectorAll("[data-mtog]").forEach(b=>b.onclick=()=>{ const k=b.dataset.mtog; lideState.open= lideState.open===k? "" : k; APP.render(); });
  document.querySelectorAll("[data-mopt]").forEach(i=>i.onchange=()=>{ const k=i.dataset.mopt, a=lideState[k]; if(i.checked){ if(!a.includes(i.value)) a.push(i.value); } else lideState[k]=a.filter(x=>x!==i.value); APP.render(); });
  document.querySelectorAll("[data-funset]").forEach(b=>b.onclick=()=>{ const [k,...v]=b.dataset.funset.split("|"); lideState[k]=lideState[k].filter(x=>x!==v.join("|")); APP.render(); });
  document.querySelectorAll("[data-fclear]").forEach(b=>b.onclick=()=>{ ["stage","cat","interest","gender"].forEach(k=>lideState[k]=[]); APP.render(); });
  const q=document.getElementById("lq"); let tm; q.oninput=()=>{ clearTimeout(tm); tm=setTimeout(()=>{ lideState.q=q.value; APP.render(); const n=document.getElementById("lq"); if(!n) return; n.focus(); n.setSelectionRange(n.value.length,n.value.length); },250); };
}

/* ---------- PROCES (kanban) ---------- */
function proces(role){
  role=role||"klient";
  const st=S().pipelines[role].stages, people=STORE.people().filter(p=>p.roles[role]), conv=GROW.conversion(role);
  return `<h1>Proces</h1>
  <div class="tabs">${ROLES.map(k=>`<a href="#/proces/${k}"><button class="${role===k?"on":""}">${h(S().pipelines[k].name)}</button></a>`).join("")}</div>
  <p class="small muted">Na počítači přetáhni kartu do jiného sloupce, na mobilu změň fázi v rozbalovacím seznamu na kartě.</p>
  <div class="ktop"><button class="btn sm" data-kscroll="-1" title="Posunout doleva">${ic("chevron-left")}</button><div class="kbar"><div></div></div><button class="btn sm" data-kscroll="1" title="Posunout doprava">${ic("chevron-right")}</button></div>
  <div class="kanban" data-role="${role}">${(()=>{ const orph=people.filter(p=>!st.some(x=>x.id===p.roles[role].stage)); if(!orph.length) return "";
    return `<div class="col" data-stage="${st[0].id}" style="border-color:var(--danger)"><h3><span>${ic("alert")} Bez fáze</span><span class="muted">${orph.length}</span></h3><p class="small muted">Fáze se nenašla. Vyber ji v seznamu, nebo v Nastavení použij „Obnovit fáze“.</p>
      ${orph.map(p=>`<div class="kc" draggable="true" data-id="${p.id}"><span class="dot ${typeOf(p)}"></span><span class="t"><a href="#/osoba/${p.id}" style="color:inherit;text-decoration:none"><b>${h(D.fullName(p))}</b></a>
        <select data-move="${p.id}"><option value="">— vyber —</option>${st.map(x=>`<option value="${x.id}">${h(x.name)}</option>`).join("")}</select></span></div>`).join("")}</div>`; })()}${st.map(s=>{
    const ps=people.filter(p=>p.roles[role].stage===s.id);
    // První fáze (Kontakt): zvlášť lidé, které jsi ještě vůbec neoslovil, a lidé oslovení na druhou roli
    const other=role==="klient"?"nabor":"klient", oFirst=(S().pipelines[other].stages[0]||{}).id;
    const elsewhere=p=>p.roles[other] && p.roles[other].stage && p.roles[other].stage!==oFirst;
    const isFirst=s.id===st[0].id, grpA=isFirst? ps.filter(p=>!elsewhere(p)) : ps, grpB=isFirst? ps.filter(elsewhere) : [];
    const card=p=>`<div class="kc" draggable="true" data-id="${p.id}"><span class="dot ${typeOf(p)}"></span><span class="t"><a href="#/osoba/${p.id}" style="color:inherit;text-decoration:none"><b>${h(D.fullName(p))}</b></a>
        ${(i=>i?`<span class="chip ${i==="NECHCE"?"warn":"grey"}">${h(i)}</span>`:"")(D.interestOf(p,role))}
        ${(d=>d?`<span class="chip warn" title="Ve fázi déle než ${+S().stuckDays||14} dní">${ic("hourglass")} ${d} d</span>`:"")(GROW.stuckDays(p,role))}
        ${role==="nabor"&&GROW.inOnboarding(p)?(o=>`<span class="chip grey" title="Zapracování">${ic("check")} ${o.done}/${o.all}</span>`)(GROW.onboardProgress(p)):""}
        ${isFirst&&elsewhere(p)?`<span class="chip ${other==="klient"?"k":"n"}">${other==="klient"?"K":"N"}: ${h(stageName(other,p.roles[other].stage))}</span>`:""}
        <select data-move="${p.id}">${st.map(x=>`<option value="${x.id}" ${x.id===s.id?"selected":""}>${h(x.name)}</option>`).join("")}</select></span></div>`;
    return `<div class="col" data-stage="${s.id}"><h3><span>${icStage(s.name)} ${h(s.name)}</span><span class="muted">${ps.length}</span></h3>${GROW.convLine(conv[st.indexOf(s)])}
      ${isFirst&&grpB.length?`<div class="kgrp">Neoslovení (${grpA.length})</div>`:""}${grpA.map(card).join("")}
      ${grpB.length?`<div class="kgrp">Oslovení ${other==="nabor"?"na spolupráci":"jako klient"} (${grpB.length})</div>${grpB.map(card).join("")}`:""}
    </div>`; }).join("")}</div>`;
}
let kResize=null;
function procesBind(){
  const k=document.querySelector(".kanban"); if(!k) return; const role=k.dataset.role;
  // Na počítači: nástěnka na výšku okna (sloupce se posouvají samy), posuvník do stran nahoře i dole, šipky
  const bar=document.querySelector(".kbar"), inner=bar&&bar.firstElementChild;
  const fit=()=>{ if(!document.body.contains(k)) { window.removeEventListener("resize",kResize); return; }
    if(innerWidth>700){ k.style.height=Math.max(320, innerHeight-(k.getBoundingClientRect().top+window.scrollY)-16)+"px"; } else k.style.height="";
    if(inner){ inner.style.width=k.scrollWidth+"px"; bar.parentElement.style.display=k.scrollWidth>k.clientWidth+4?"":"none"; } };
  if(kResize) window.removeEventListener("resize",kResize); kResize=fit; window.addEventListener("resize",fit); fit();
  if(bar){ let lock=false;
    bar.onscroll=()=>{ if(lock){lock=false;return;} lock=true; k.scrollLeft=bar.scrollLeft; };
    k.addEventListener("scroll",()=>{ if(lock){lock=false;return;} lock=true; bar.scrollLeft=k.scrollLeft; }); }
  document.querySelectorAll("[data-kscroll]").forEach(b=>b.onclick=()=>k.scrollBy({left:+b.dataset.kscroll*Math.max(260,k.clientWidth*0.8), behavior:"smooth"}));
  // při přetahování karty u okraje posouvat nástěnku
  k.addEventListener("dragover",e=>{ const r=k.getBoundingClientRect(), z=70;
    if(e.clientX<r.left+z) k.scrollLeft-=18; else if(e.clientX>r.right-z) k.scrollLeft+=18;
    const col=e.target.closest&&e.target.closest(".col"); if(col){ const c=col.getBoundingClientRect(); if(e.clientY<c.top+50) col.scrollTop-=14; else if(e.clientY>c.bottom-50) col.scrollTop+=14; } });
  k.querySelectorAll("[data-move]").forEach(sel=>sel.onchange=()=>{ if(!sel.value) return; STORE.setStage(STORE.person(sel.dataset.move),role,sel.value); APP.render(); });
  k.querySelectorAll(".kc").forEach(c=>c.addEventListener("dragstart",e=>{ e.dataTransfer.setData("text/plain",c.dataset.id); }));
  k.querySelectorAll(".col").forEach(col=>{
    col.addEventListener("dragover",e=>{ e.preventDefault(); col.classList.add("drop"); });
    col.addEventListener("dragleave",()=>col.classList.remove("drop"));
    col.addEventListener("drop",e=>{ e.preventDefault(); col.classList.remove("drop"); const id=e.dataTransfer.getData("text/plain"); const p=STORE.person(id); if(p){ STORE.setStage(p,role,col.dataset.stage); APP.render(); } });
  });
}

/* ---------- OSOBA ---------- */
let personTab="prehled";
function osoba(id){
  const p=STORE.person(id); if(!p) return `<p>Kontakt nenalezen. <a href="#/lide">Zpět</a></p>`;
  const tel=String(p.phone||"").replace(/[^\d+]/g,""); const intl= tel.startsWith("+")? tel.slice(1) : (tel.length===9? "420"+tel : tel);
  const tabs=[["prehled","Přehled"],["portfolio",`Portfolio (${(p.products||[]).filter(D.prodActive).length})`],["hovory",`Hovory (${(p.calls||[]).length})`],["osobnost","Osobnost"],["historie","Historie"]];
  let body="";
  if(personTab==="prehled") body=personOverview(p);
  if(personTab==="portfolio") body=personPortfolio(p);
  if(personTab==="osobnost") body=personPersonality(p);
  if(personTab==="historie") body=personHistory(p);
  if(personTab==="hovory") body=CALLS.personCalls(p);
  return `<div class="row"><a href="javascript:history.back()" class="btn small ghost">← Zpět</a></div>
  <div class="phead"><div class="avatar ${typeOf(p)}">${h(D.initials(p))}</div>
    <div class="grow"><h1 style="margin:0">${h(D.fullName(p))}</h1><div class="row" style="gap:4px;margin-top:4px">${chips(p)}</div></div>
    <button class="btn" data-act="edit">${ic("pencil")} Upravit</button></div>
  <div class="row" style="margin-bottom:12px">
    ${tel?`<a class="btn primary" href="tel:${h(tel)}" data-call="${p.id}">${ic("phone")} Zavolat</a><a class="btn" href="#" data-msg="sms">${ic("message")} SMS / WhatsApp</a>`:""}
    ${p.email&&D.fieldOn("email")?`<a class="btn" href="#" data-msg="email">${ic("mail")} E-mail</a>`:""}
    <a class="btn" href="#/analyza/${p.id}">${ic("clipboard")} Analýza${p.analyza?" "+ic("check"):""}</a>
    <a class="btn" href="#/plan/${p.id}">${ic("chart")} Finanční plán</a>
    <button class="btn" data-act="prep">${ic("note")} Před schůzkou</button>
  </div>
  <div class="tabs">${tabs.map(([k,n])=>`<button data-ptab="${k}" class="${personTab===k?"on":""}">${n}</button>`).join("")}</div>
  ${body}`;
}
function personOverview(p){
  const cf=S().customFields.map(f=>{ const v=(p.custom||{})[f.id]; if(v===undefined||v===""||v===false) return ""; return `<dt>${h(f.name)}</dt><dd>${f.type==="checkbox"?"ano":f.type==="date"?D.fmtDate(v):h(v)}</dd>`; }).join("");
  const on=(k,x)=>D.fieldOn(k)? x : "", row=(k,v)=>v?`<dt>${k}</dt><dd>${v}</dd>`:"";
  return `<div class="grid g2">
  <section class="card"><h2>Údaje</h2><dl class="kv">
    ${row("Telefon",h(p.phone))}${on("email",row("E-mail",h(p.email)))}${on("city",row("Město",h(p.city)))}${on("address",row("Adresa",h(p.address)))}
    ${on("company",row("Firma / škola",h(p.company)))}${on("status",row("Status",h(p.status)))}${on("gender",row("Pohlaví",D.GENDER[D.genderOf(p)]? D.GENDER[D.genderOf(p)]+(p.gender?"":` <span class="small muted">(odhad podle jména)</span>`) : ""))}${on("category",row("Kategorie",h(p.category)))}
    ${on("tags",row("Povaha",(p.tags||[]).map(t=>`<span class="chip grey">${h(t)}</span>`).join(" ")))}${row("Zájem – klient",p.roles.klient?h(D.interestOf(p,"klient")):"")}${row("Zájem – nábor",p.roles.nabor?h(D.interestOf(p,"nabor")):"")}${cf}
    ${row("Přidán",D.fmtDate(p.createdAt))}
  </dl>${p.notes&&D.fieldOn("notes")?`<h3>Poznámky</h3><div style="white-space:pre-wrap">${h(p.notes)}</div>`:""}</section>
  <section class="card"><h2>Další kontakt</h2>
    <label>Datum</label><input type="date" id="ncDate" value="${h(p.nextContact)}">
    <label>Co udělat</label><input id="ncNote" value="${h(p.nextContactNote)}" placeholder="např. zavolat kvůli doporučení">
    <div class="row" style="margin-top:10px"><button class="btn primary" data-act="ncSave">Uložit${GT.configured()?" + Google Tasks":""}</button>
    ${p.nextContact?`<button class="btn" data-act="ncDone">${ic("check")} Hotovo</button>`:""}</div>
    <div class="row small muted" style="margin-top:6px">${[["Zítra",1],["Za 3 dny",3],["Za týden",7],["Za 14 dní",14],["Za měsíc",30]].map(([n,d])=>`<button class="btn small" data-nc="${d}">${n}</button>`).join("")}</div>
    <h2 style="margin-top:18px">Fáze</h2>
    ${ROLES.map(role=>`<div style="margin-bottom:10px"><label class="toggle"><input type="checkbox" data-roletoggle="${role}" ${p.roles[role]?"checked":""}> ${roleName[role]==="Klient"?"Potenciální klient":"Nábor (spolupracovník)"}</label>
      ${p.roles[role]?`<select data-stagesel="${role}">${S().pipelines[role].stages.map(s=>`<option value="${s.id}" ${p.roles[role].stage===s.id?"selected":""}>${h(s.name)}</option>`).join("")}</select>
      <label>Zájem – ${role==="klient"?"klient":"spolupráce"}</label><select data-interest="${role}"><option value="">—</option>${S().decisions.map(d=>`<option ${D.interestOf(p,role)===d?"selected":""}>${h(d)}</option>`).join("")}</select>`:""}</div>`).join("")}
    <h3>Rychlá poznámka do historie</h3>
    <div class="row"><input id="histTxt" class="grow" placeholder="např. volal jsem, nezvedá"><button class="btn" data-act="histAdd">Přidat</button></div>
  </section></div>
  <div class="grid g2">${on("referredBy",EXTRA.refBox(p))}${EXTRA.serviceBox(p)}</div>
  <div class="grid g2 hgrid">${GROW.personBoxes(p)}${OBJ.personBox(p)}</div>`;
}
function personPortfolio(p){
  const card=pr=>{ const act=D.prodActive(pr), n=act? nextAnniv(pr.anniversary) : null;
    return `<div class="prod ${act?"":"inactive"}"><span class="pic">${icProd(pr.type)}</span><div class="grow"><b>${h(pr.type)}</b> ${pr.institution?(D.instLogo(pr.institution)?`<img class="instlogo" src="${D.instLogo(pr.institution)}" alt="${h(pr.institution)}" title="${h(pr.institution)}">`:`<span class="muted">· ${h(pr.institution)}</span>`):""}${+pr.bj?` <b class="bj">${D.fmtBJ(+pr.bj)} BJ</b>`:""}
      <div class="row" style="gap:4px;margin-top:4px"><span class="chip ${pr.origin==="moje"?"":"grey"}">${pr.origin==="moje"?"Sjednáno mnou":"Stávající (jinde)"}</span>
      ${act? "" : `<span class="chip warn">${h(D.PROD_STATUS[pr.status]||pr.status)}${pr.endDate?" "+D.fmtDate(pr.endDate):""}</span>`}
      ${n?`<span class="chip k">výročí ${D.fmtDate(n)}</span>`:""}${act&&pr.fixEnd?`<span class="chip ${D.daysTo(pr.fixEnd)<=183?"warn":"grey"}">konec fixace ${D.fmtDate(pr.fixEnd)}</span>`:""}${pr.remind&&n?`<span class="small muted">připomenout ${pr.remindDays??S().remindDays} dní předem</span>`:""}</div>
      ${pr.note?`<div class="small muted">${h(pr.note)}</div>`:""}</div>
      <button class="btn small" data-prod="${pr.id}">Upravit</button></div>`; };
  const all=p.products||[], act=all.filter(D.prodActive), ina=all.filter(x=>!D.prodActive(x)), bj=D.bjSum(p);
  return `<section class="card"><div class="row between"><h2>Aktivní produkty${act.length?` <span class="muted small">(${act.length})</span>`:""}</h2><button class="btn primary small" data-prod="new">+ Přidat produkt</button></div>
    ${act.length? `<div class="bjsum">Celkem za aktivní produkty: <b>${D.fmtBJ(bj)} BJ</b></div>`:""}
    ${act.map(card).join("")||`<p class="muted">Zatím žádné aktivní produkty. Přidej sjednané produkty i stávající portfolio, které má klient jinde.</p>`}</section>
    ${ina.length?`<details class="sec" style="margin-top:14px"><summary>Neaktivní produkty – vypovězené a zrušené (${ina.length})</summary><div class="in">
      <p class="small muted">Nepočítají se do BJ ani do výročí.</p>${ina.map(card).join("")}</div></details>`:""}`;
}
function personHistory(p){
  const ev=STORE.state.events.filter(e=>e.personId===p.id && !e.deleted).sort((a,b)=>b.date.localeCompare(a.date));
  const metricName=id=>(D.METRICS.find(m=>m.id===id)||{}).name||id;
  return `<div class="grid g2"><section class="card"><h2>Historie</h2>
    <textarea id="histTxt" rows="3" placeholder="Nový záznam – co jste řešili, na čem jste se domluvili…" style="width:100%"></textarea>
    <div class="row" style="margin:6px 0 12px"><input id="histDate" type="date" value="${D.today()}" style="max-width:170px"><button class="btn primary" data-act="histAdd">Přidat záznam</button></div>
    <div class="hist">${(p.history||[]).slice().sort((a,b)=>b.date.localeCompare(a.date)).map(x=>`<div><b class="small">${D.fmtDate(x.date)}</b> – ${h(x.text)} <button class="btn small ghost" data-histdel="${x.id}" title="Smazat">${ic("x")}</button></div>`).join("")||`<p class="muted">Prázdné.</p>`}</div></section>
    <section class="card"><h2>Započítáno do cílů</h2><p class="small muted">Tyto záznamy se počítají do měsíčních cílů. Když něco nesedí, smaž to.</p>
    <table class="t">${ev.map(e=>`<tr><td>${D.fmtDate(e.date)}</td><td>${h(metricName(e.metric))}</td><td><button class="btn small ghost" data-evdel="${e.id}" title="Smazat">${ic("x")}</button></td></tr>`).join("")||"<tr><td class='muted'>Nic</td></tr>"}</table>
    <div class="row" style="margin-top:8px"><select id="evMetric">${D.METRICS.map(m=>`<option value="${m.id}">${h(m.name)}</option>`).join("")}</select><input id="evDate" type="date" value="${D.today()}"><button class="btn small" data-act="evAdd">+ Započítat</button></div></section></div>`;
}

let quizDraft=null;
function personPersonality(p){
  const per=p.personality||{};
  if(!quizDraft || quizDraft.id!==p.id) quizDraft={id:p.id, answers:(per.answers||T.QUESTIONS.map(()=>null)).slice(), maslow:per.maslow||"", note:per.note||""};
  const sc=T.score(quizDraft.answers), cl=T.classify(sc.tempo, sc.orient);
  const tc=cl? T.TYPES[cl.primary] : null, t2=cl&&cl.secondary? T.TYPES[cl.secondary] : null;
  const pct=cl? Object.entries(cl.blend).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<span class="chip grey"><span class="dot ${k}" style="display:inline-block;width:8px;height:8px"></span> ${T.TYPES[k].name} ${Math.round(v*100)} %</span>`).join(" ") : "";
  const list=(arr)=>`<ul>${arr.map(x=>`<li>${h(SKLON.forP(x,p))}</li>`).join("")}</ul>`;
  const ms=T.MASLOW.find(m=>m.id===quizDraft.maslow);
  const hint=(p.tags||[]).length? `<p class="small muted">Tvoje dřívější poznámky o povaze: ${(p.tags||[]).map(h).join(", ")}</p>` : "";
  return `<div class="grid g2">
  <section class="card"><h2>Dotazník (vyplňuješ ty podle pozorování)</h2>${hint}
    <p class="small muted">U každé otázky vyber, ke kterému konci má člověk blíž. Když nevíš, nech to prázdné. Výsledek se zpřesňuje s každou odpovědí.</p>
    ${T.QUESTIONS.map((q,i)=>`<div class="q"><b class="small">${i+1}. ${h(q.q)}</b><div class="scale">${[1,2,3,4,5].map(v=>`<button data-qa="${i}" data-v="${v}" class="${quizDraft.answers[i]===v?"on":""}">${v===3?"·":v<3?"◀".repeat(3-v):"▶".repeat(v-3)}</button>`).join("")}</div>
      <div class="ends"><span>${h(q.a)}</span><span style="text-align:right">${h(q.b)}</span></div></div>`).join("")}
    <label>Poznámka k povaze</label><textarea id="perNote">${h(quizDraft.note)}</textarea>
    <div class="row" style="margin-top:10px"><button class="btn primary" data-act="perSave">Uložit profil</button><button class="btn" data-act="perReset">Vymazat odpovědi</button></div>
  </section>
  <section class="card"><h2>Výsledek</h2>
    <div style="text-align:center">${T.chart(sc.tempo, sc.orient, 320)}</div>
    <p class="small muted">Zodpovězeno: tempo ${sc.nT}/6, orientace ${sc.nO}/6. ${sc.nT<3||sc.nO<3?"Pro spolehlivý výsledek odpověz aspoň na 3 otázky z každé osy.":""}</p>
    ${tc?`<div class="row" style="gap:4px;margin-bottom:10px">${pct}</div>
    <div class="typecard ${cl.primary}"><h2>${tc.name} <span class="muted small">(${tc.alias}, DISC ${tc.disc})</span>${t2?` <span class="small muted">s prvky: ${t2.name}</span>`:""}</h2>
      <h3>Jak ${SKLON.rod(p,"ho","ji")} poznáš</h3>${list(tc.poznas)}
      <h3>${SKLON.rod(p,"Jak s ním jednat, co na něj funguje","Jak s ní jednat, co na ni funguje")}</h3>${list(tc.jednani)}
      <h3>Na co si dát pozor</h3>${list(tc.pozor)}
      <h3>Na schůzce / analýze (tip)</h3>${list(tc.analyza)}
      <h3>Jako spolupracovník a leader</h3>${list(tc.nabor)}
    </div>
    ${t2?`<div class="typecard ${cl.secondary}"><h3>Druhý typ: ${t2.name}</h3>${list(t2.jednani.slice(0,2))}</div>`:""}`:`<p class="muted">Odpověz na pár otázek a uvidíš typ.</p>`}
    <h2 style="margin-top:16px">Motivace (Maslow)</h2>
    <p class="small muted">Co ${SKLON.rod(p,"ho","ji")} teď nejvíc pohání? Hodí se hlavně při náboru.</p>
    <div class="maslow">${T.MASLOW.map((m,i)=>`<button data-maslow="${m.id}" class="${quizDraft.maslow===m.id?"on":""}" style="background:${m.color};width:${40+i*15}%">${h(m.name)}</button>`).join("")}</div>
    ${ms?`<div style="margin-top:10px"><h3>Jak to poznáš</h3>${list(ms.poznas)}<h3>Čím ${SKLON.rod(p,"ho","ji")} oslovíš</h3>${list(ms.argumenty)}</div>`:""}
  </section></div>`;
}
function osobaBind(id){
  const p=STORE.person(id); if(!p) return;
  const $=s=>document.querySelector(s);
  document.querySelectorAll("[data-ptab]").forEach(b=>b.onclick=()=>{ personTab=b.dataset.ptab; APP.render(); });
  GROW.bindPerson(p);
  OBJ.bindPerson(p);
  const act=(name,fn)=>document.querySelectorAll(`[data-act="${name}"]`).forEach(b=>b.onclick=fn);
  act("edit",()=>APP.personForm(p));
  EXTRA.bindPerson(p);
  document.querySelectorAll("[data-nc]").forEach(b=>b.onclick=()=>{ $("#ncDate").value=D.addDays(D.today(),+b.dataset.nc); });
  act("ncSave", async()=>{
    p.nextContact=$("#ncDate").value; p.nextContactNote=$("#ncNote").value; STORE.touch(p);
    if(GT.configured() && p.nextContact){
      try{ p.nextTaskId=await GT.upsert(p.nextTaskId, `${p.nextContactNote||"Kontaktovat"}: ${D.fullName(p)}`, `Tel: ${p.phone||"-"}`, p.nextContact); STORE.touch(p); APP.toast("Uloženo i do Google Tasks"); }
      catch(e){ APP.toast("Uloženo, ale Google Tasks selhal: "+e.message); }
    } else APP.toast("Uloženo");
    APP.render();
  });
  act("ncDone", async()=>{
    ncDone(p);
    APP.render();
  });
  document.querySelectorAll("[data-roletoggle]").forEach(c=>c.onchange=()=>{
    const role=c.dataset.roletoggle;
    if(c.checked) STORE.setStage(p, role, S().pipelines[role].stages[0].id); else { delete p.roles[role]; STORE.touch(p); }
    APP.render();
  });
  document.querySelectorAll("[data-stagesel]").forEach(s=>s.onchange=()=>{ STORE.setStage(p, s.dataset.stagesel, s.value); APP.render(); });
  document.querySelectorAll("[data-interest]").forEach(sel=>sel.onchange=()=>{ const r=sel.dataset.interest; p.roles[r].interest=sel.value; p.history.unshift({id:D.uid(),date:D.today(),text:`Zájem (${r==="klient"?"klient":"nábor"}): `+(sel.value||"—")}); STORE.touch(p); APP.render(); });
  act("histAdd",()=>{ const t=$("#histTxt").value.trim(); if(!t) return; const d=$("#histDate"); p.history.unshift({id:D.uid(), date:d?d.value:D.today(), text:t}); STORE.touch(p); APP.render(); });
  document.querySelectorAll("[data-histdel]").forEach(b=>b.onclick=()=>{ p.history=p.history.filter(x=>x.id!==b.dataset.histdel); STORE.touch(p); APP.render(); });
  document.querySelectorAll("[data-evdel]").forEach(b=>b.onclick=()=>{ const e=STORE.state.events.find(x=>x.id===b.dataset.evdel); if(e){ e.deleted=true; e.updatedAt=D.now(); STORE.changed(); } APP.render(); });
  act("evAdd",()=>{ const m=$("#evMetric").value, d=$("#evDate").value||D.today(); STORE.state.events.push({id:D.uid(), key:p.id+m+d+D.uid(), personId:p.id, metric:m, date:d, updatedAt:D.now()}); STORE.changed(); APP.render(); });
  document.querySelectorAll("[data-prod]").forEach(b=>b.onclick=()=>APP.productForm(p, b.dataset.prod));
  // Dotazník
  document.querySelectorAll("[data-qa]").forEach(b=>b.onclick=()=>{ const i=+b.dataset.qa, v=+b.dataset.v; quizDraft.answers[i]= quizDraft.answers[i]===v? null : v; quizDraft.note=($("#perNote")||{}).value||quizDraft.note; const y=window.scrollY; APP.render(); window.scrollTo(0,y); });
  document.querySelectorAll("[data-maslow]").forEach(b=>b.onclick=()=>{ quizDraft.maslow= quizDraft.maslow===b.dataset.maslow? "" : b.dataset.maslow; quizDraft.note=($("#perNote")||{}).value||quizDraft.note; const y=window.scrollY; APP.render(); window.scrollTo(0,y); });
  act("perReset",()=>{ quizDraft.answers=T.QUESTIONS.map(()=>null); APP.render(); });
  act("perSave",()=>{
    const sc=T.score(quizDraft.answers), cl=T.classify(sc.tempo,sc.orient);
    p.personality={answers:quizDraft.answers.slice(), tempo:sc.tempo, orient:sc.orient, type:cl?cl.primary:"", secondary:cl?cl.secondary:"", maslow:quizDraft.maslow, note:$("#perNote").value, date:D.today()};
    STORE.touch(p); APP.toast("Profil uložen"); APP.render();
  });
}

/* ---------- CÍLE ---------- */
let goalMonth=null;
function cile(){
  goalMonth=goalMonth||ym();
  const G=S().goals, months=[...Array(6)].map((_,i)=>shiftMonth(goalMonth,i-5));
  const rule=S().closeRule||"firstNext", perOf=x=>({ym:x, start:D.addDays(D.closeDate(D.shiftYm(x,-1),rule),1), end:D.closeDate(x,rule)});
  const bjOf=x=>D.bjInPeriod(STORE.people(), perOf(x)), bjNow=bjOf(goalMonth), gbj=+G.bj||0, pr=perOf(goalMonth);
  const withG=D.GOAL_METRICS.filter(m=>(G[m.id]||0)>0), noG=D.GOAL_METRICS.filter(m=>!((G[m.id]||0)>0));
  const rows=`<div class="small muted" style="margin:-4px 0 8px">BJ za období ${D.fmtDate(pr.start).replace(/ \d{4}$/,"")}–${D.fmtDate(pr.end)}</div><div class="rings">${gbj?FX.ring(bjNow,gbj,"BJ",icMetric("bj","BJ"),D.fmtBJ):`<div class="kpi"><div class="row between"><span>${icMetric("bj","BJ")} BJ</span><b>${D.fmtBJ(bjNow)}</b></div></div>`}${withG.map(m=>FX.ring(STORE.monthCount(m.id,goalMonth), G[m.id], m.name, icMetric(m.id,m.name))).join("")}</div>
    ${noG.map(m=>`<div class="kpi"><div class="row between"><span>${icMetric(m.id,m.name)} ${h(m.name)}</span><b>${STORE.monthCount(m.id,goalMonth)}</b></div></div>`).join("")}`;
  const tbl=`<table class="t"><tr><th></th>${months.map(x=>`<th>${monthLabel(x).split(" ")[0].slice(0,3)}</th>`).join("")}</tr>
    <tr><td><b>BJ</b></td>${months.map(x=>{ const c=bjOf(x); return `<td style="${gbj&&c>=gbj?"color:var(--accent);font-weight:700":""}">${D.fmtBJ(c)}</td>`; }).join("")}</tr>
    ${D.GOAL_METRICS.map(m=>`<tr><td>${icMetric(m.id,m.name)} ${h(m.name)}</td>${months.map(x=>{ const c=STORE.monthCount(m.id,x), g=G[m.id]||0; return `<td style="${g&&c>=g?"color:var(--accent);font-weight:700":""}">${c}</td>`; }).join("")}</tr>`).join("")}</table>`;
  return `<h1>Měsíční cíle</h1>
  <div class="row" style="margin-bottom:12px"><button class="btn small" data-gm="-1" title="Předchozí měsíc">${ic("chevron-left")}</button><b>${monthLabel(goalMonth)}</b><button class="btn small" data-gm="1" title="Další měsíc">${ic("chevron-right")}</button><span class="grow"></span><a class="btn small" href="#/nastaveni/cile">Nastavit cíle</a></div>
  <div class="grid g2"><section class="card"><h2>Plnění</h2>${rows}<p class="small muted">Počítá se automaticky ze změn fází (např. přesun do „Osloven“) a z přidaných produktů. Ručně to upravíš v kartě osoby → Historie.</p>
    ${goalMonth===ym()? `<div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn small ghost" id="goalReset">Vynulovat plnění za tento měsíc</button>${(S().goalReset||{})[goalMonth]?`<button class="btn small ghost" id="goalUndo">Vrátit vynulování</button>`:""}</div>`:""}</section>
  <section class="card"><h2>Posledních 6 měsíců</h2>${tbl}</section></div>
  ${goalMonth===ym()? `<div class="grid g2" style="margin-top:14px">${GROW.weekCard(true)}${GROW.planCard()}</div>`+EXTRA.statsCard(gbj, bjNow, Math.max(0,D.daysTo(pr.end)))+FX.badgesCard() : ""}`;
}
function cileBind(){ document.querySelectorAll("[data-gm]").forEach(b=>b.onclick=()=>{ goalMonth=shiftMonth(goalMonth,+b.dataset.gm); APP.render(); });
  const gr=document.getElementById("goalReset"); if(gr) gr.onclick=()=>APP.modal(`<h2>Vynulovat plnění cílů?</h2><p>Počty za ${h(monthLabel(goalMonth))} (oslovení, analýzy, ÚR…) začnou znovu od nuly. Fáze, historie a karty kontaktů zůstanou beze změny. BJ se počítají z produktů a vynulováním se nemění.</p><p class="small muted">Vynulování můžeš vrátit tlačítkem „Vrátit vynulování“.</p><div class="row" style="justify-content:flex-end;gap:8px;margin-top:12px"><button class="btn" id="grNo">Zrušit</button><button class="btn primary" id="grYes">Vynulovat</button></div>`, m=>{ m.querySelector("#grNo").onclick=()=>APP.close(); m.querySelector("#grYes").onclick=()=>{ STORE.resetMonth(goalMonth); APP.close(); APP.toast("Plnění cílů vynulováno"); APP.render(); }; });
  const gu=document.getElementById("goalUndo"); if(gu) gu.onclick=()=>{ STORE.undoResetMonth(goalMonth); APP.toast("Vynulování vráceno"); APP.render(); };
}

window.V={ home, homeBind, linkLogo, lide, lideBind, proces, procesBind, osoba, osobaBind, cile, cileBind, nextAnniv, chips, resetPersonTab(){ personTab="prehled"; quizDraft=null; } };
})();
