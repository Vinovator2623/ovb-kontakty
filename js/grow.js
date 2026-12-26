/* Rozvoj obchodu (verze 3.7):
   plán aktivity z cíle BJ, žádost o doporučení po sjednání, uvízlí lidé, konverze v Procesu,
   zapracování nováčků, konec fixace hypotéky, mezery v zajištění, karta před schůzkou, domácnost, týdenní vyhodnocení. */
(function(){
const h=D.esc, S=()=>STORE.settings();
const DEF_RATIOS={k:{osl:20, an:12, por:8, kl:5, bj:150}, n:{osl:20, ur:12, kurz:7, sp:3}};
const DEF_ONBOARD=["Smlouva a registrace","Úvodní školení","Odborná zkouška (ČNB)","Seznam jmen (aspoň 100)","První 3 analýzy s mentorem","První vlastní klient","První sjednané BJ","První pozvaný na ÚR"];
const pl=(n,a,b,c)=>n===1?a:(n>1&&n<5?b:c);
const isoDay=iso=>new Date(iso+"T12:00:00Z").getUTCDay(); // 0 = neděle
const startOfWeek=t=>{ const d=isoDay(t); return D.addDays(t, d===0? -6 : 1-d); };
function workdays(a,b){ let n=0; for(let d=a; d<=b; d=D.addDays(d,1)){ const w=isoDay(d); if(w>0&&w<6) n++; } return n; }

/* ---------- Poměry ---------- */
function ratios(){ const r=S().ratios||{}; return {k:Object.assign({},DEF_RATIOS.k,r.k||{}), n:Object.assign({},DEF_RATIOS.n,r.n||{})}; }
const myProds=p=>(p.products||[]).filter(x=>x.origin==="moje");
const signDate=pr=>pr.anniversary&&pr.anniversary<=D.today()? pr.anniversary : (pr.addedAt||pr.anniversary||"");
// Skutečné poměry za posledních 6 měsíců. Přepne se na ně, až je dost dat.
function realRatios(){
  const from=D.addDays(D.today(),-182), ev=STORE.state.events.filter(e=>!e.deleted && e.date>=from), c=m=>ev.filter(e=>e.metric===m).length;
  let kl=0, bj=0;
  STORE.people().forEach(p=>{ const ps=myProds(p); if(!ps.length) return; const first=ps.map(signDate).filter(Boolean).sort()[0]||""; if(first>=from){ kl++; bj+=ps.filter(x=>signDate(x)>=from).reduce((a,x)=>a+(+x.bj||0),0); } });
  const O=c("osloveni"), A=c("analyza"), U=c("ur"), K=c("kurz"), SP=c("spolupracovnik"), R=ratios();
  return { kOk:O>=30 && A>=5 && kl>=3 && bj>0, nOk:O>=30 && U>=5 && SP>=1,
    k:{osl:O, an:A, por:A*R.k.por/R.k.an, kl, bj:kl? bj/kl : 0}, n:{osl:O, ur:U, kurz:K, sp:SP}, O };
}

/* ---------- 1. Plán aktivity ---------- */
function plan(){
  const G=S().goals, t=D.today(), per=D.closePeriod(t,S().closeRule||"firstNext");
  const R=ratios(), RR=realRatios(), rk=RR.kOk? RR.k : R.k, rn=RR.nOk? RR.n : R.n;
  const gbj=+G.bj||0, gsp=+G.spolupracovnik||0;
  if(!gbj && !gsp) return null;
  const kl=gbj? gbj/rk.bj : 0, nk=x=>kl*x/rk.kl, nn=x=>gsp*x/rn.sp;
  const need={osl:Math.ceil(nk(rk.osl)+nn(rn.osl)), an:Math.ceil(nk(rk.an)), por:Math.ceil(nk(rk.por)), kl:Math.ceil(kl), ur:Math.ceil(nn(rn.ur)), kurz:Math.ceil(nn(rn.kurz))};
  const ev=STORE.state.events.filter(e=>!e.deleted && e.date>=per.start && e.date<=per.end);
  const done=(m,before)=>ev.filter(e=>e.metric===m && (before? e.date<t : true)).length;
  let start=t; while(isoDay(start)===0||isoDay(start)===6) start=D.addDays(start,1);
  const wdLeft=Math.max(1, workdays(start, per.end)), wkEnd=D.addDays(startOfWeek(t),4), wdWeek=Math.max(0, workdays(start, wkEnd<per.end? wkEnd : per.end));
  const isWork=start===t;
  const rows=[["osloveni","Oslovení","osl"],["analyza","Analýzy","an"],["ur","ÚR","ur"]].filter(r=>need[r[2]]>0).map(([m,name,k])=>{
    const n=need[k], dAll=done(m), dBefore=done(m,true), dToday=dAll-dBefore, remSod=Math.max(0,n-dBefore);
    const todayTarget=isWork? Math.ceil(remSod/wdLeft) : 0, todayLeft=Math.max(0,todayTarget-dToday);
    const week=Math.min(Math.max(0,n-dAll), Math.ceil(Math.max(0,n-dAll)/wdLeft*Math.max(wdWeek,1)));
    return {m, name, need:n, done:dAll, todayLeft, todayTarget, week}; });
  return {rows, need, per, wdLeft, gbj, gsp, real:{k:RR.kOk, n:RR.nOk}, rk, rn, O:RR.O, isWork};
}
function planCard(){
  const P=plan();
  if(!P) return `<section class="card"><h2>Plán na dnes</h2><p class="small muted">Nastav si cíl BJ (nebo spolupracovníků) v Nastavení → Měsíční cíle a spočítám, kolik denně oslovit.</p></section>`;
  const f=x=>Math.round(x*10)/10;
  return `<section class="card plancard"><div class="row between"><h2>Plán na dnes</h2><a class="small" href="#/nastaveni/cile">poměry</a></div>
    <table class="t plan"><tr><th></th><th>Dnes</th><th>Týden</th><th>Uzávěrka</th></tr>
    ${P.rows.map(r=>`<tr><td>${h(r.name)}</td><td><b class="${r.todayLeft?"":"ok"}">${!P.isWork?"–":r.todayLeft? r.todayLeft : "✓"}</b></td><td>${r.week}</td><td>${r.done} / ${r.need}</td></tr>`).join("")}</table>
    <p class="small muted" style="margin:8px 0 0">${P.gbj?`${D.fmtBJ(P.gbj)} BJ ÷ ${f(P.rk.bj)} BJ na klienta = ${P.need.kl} ${pl(P.need.kl,"klient","klienti","klientů")}. Poměr ${f(P.rk.osl)} oslovení → ${f(P.rk.an)} analýz → ${f(P.rk.por)} poradek → ${f(P.rk.kl)} klientů (${P.real.k?"tvoje skutečná čísla za 6 měsíců":"tvůj odhad"}). `:""}${P.gsp?`Nábor: ${P.gsp} ${pl(P.gsp,"spolupracovník","spolupracovníci","spolupracovníků")} = ${P.need.osl&&P.gbj?"další ":""}oslovení podle poměru ${f(P.rn.osl)} → ${f(P.rn.ur)} ÚR → ${f(P.rn.sp)} (${P.real.n?"skutečná čísla":"odhad"}). `:""}Do uzávěrky ${D.fmtDate(P.per.end)} zbývá ${P.wdLeft} ${pl(P.wdLeft,"pracovní den","pracovní dny","pracovních dnů")}.${!P.real.k?` Až budeš mít 30 oslovení za půl roku (teď ${P.O}), přepnu na tvoje skutečná čísla.`:""}</p></section>`;
}

/* ---------- 11. Týdenní vyhodnocení ---------- */
function weekStats(ws){
  const we=D.addDays(ws,6), ev=STORE.state.events.filter(e=>!e.deleted && e.date>=ws && e.date<=we), c=m=>ev.filter(e=>e.metric===m).length;
  let calls=0, meet=0, bj=0;
  STORE.people().forEach(p=>{ (p.calls||[]).forEach(x=>{ const d=(x.at||"").slice(0,10); if(d>=ws&&d<=we){ calls++; if(x.meeting) meet++; } });
    myProds(p).forEach(x=>{ const d=signDate(x); if(d>=ws&&d<=we) bj+=+x.bj||0; }); });
  return {calls, meet, bj, osl:c("osloveni"), an:c("analyza"), ur:c("ur")};
}
function weekCard(force){
  const t=D.today(), dw=isoDay(t);
  if(!force && !(dw===5||dw===6||dw===0)) return "";
  const ws=startOfWeek(t), W=weekStats(ws), L=weekStats(D.addDays(ws,-7)), P=plan(), G=S().goals;
  const per=P? P.per : D.closePeriod(t,S().closeRule||"firstNext"), weeks=Math.max(1,(D.daysTo(per.end)-D.daysTo(per.start)+1)/7);
  const tgt={osl:P?Math.ceil(P.need.osl/weeks):0, an:P?Math.ceil(P.need.an/weeks):0, ur:P?Math.ceil(P.need.ur/weeks):0, bj:G.bj? Math.round(G.bj/weeks):0};
  const rows=[["Hovory","calls",0],["Domluvené schůzky","meet",0],["Oslovení","osl",tgt.osl],["Analýzy","an",tgt.an],["ÚR","ur",tgt.ur],["BJ","bj",tgt.bj]];
  const gap=rows.filter(r=>r[2]>0).map(r=>({n:r[0], miss:(r[2]-W[r[1]])/r[2]})).sort((a,b)=>b.miss-a.miss)[0];
  const tip= !gap? "Nastav si měsíční cíle a ukážu ti, jak jsi na tom proti plánu." : gap.miss<=0? "Tento týden máš všechno podle plánu. Skvělá práce, takhle dál." : `Nejvíc ti chybí <b>${h(gap.n.toLowerCase())}</b>. Příští týden si na ně blokni čas hned v pondělí dopoledne.`;
  return `<section class="card weekcard"><h2>Týden v číslech <span class="small muted">${D.fmtDate(ws).replace(/ \d{4}$/,"")} – ${D.fmtDate(D.addDays(ws,6))}</span></h2>
    <table class="t"><tr><th></th><th>Tento týden</th><th>Plán</th><th>Minulý</th></tr>
    ${rows.map(([n,k,g])=>`<tr><td>${n}</td><td><b class="${g&&W[k]>=g?"ok":""}">${k==="bj"?D.fmtBJ(W[k]):W[k]}</b></td><td>${g?(k==="bj"?D.fmtBJ(g):g):"–"}</td><td>${k==="bj"?D.fmtBJ(L[k]):L[k]}</td></tr>`).join("")}</table>
    <p class="small" style="margin:8px 0 0">${tip}</p></section>`;
}

/* ---------- 3. Uvízlí lidé ---------- */
// Od kdy je člověk v aktuální fázi: roles[role].since, jinak poslední zápis změny fáze v historii
function stageSince(p, role){
  const r=p.roles[role]; if(!r) return "";
  if(r.since) return r.since;
  const P=S().pipelines[role], st=P.stages.find(s=>s.id===r.stage), txt=`${P.name}: ${st?st.name:""}`;
  const e=(p.history||[]).filter(x=>x.text===txt).sort((a,b)=>b.date.localeCompare(a.date))[0];
  return e? e.date : (p.createdAt||"").slice(0,10);
}
function stuckDays(p, role){
  const st=S().pipelines[role].stages, r=p.roles[role]; if(!r) return 0;
  const i=st.findIndex(s=>s.id===r.stage); if(i<=0 || i>=st.length-1) return 0; // ne Kontakt a ne poslední fáze
  if(D.interestOf(p,role)==="NECHCE") return 0;
  if(p.nextContact && p.nextContact>=D.today()) return 0;
  const since=stageSince(p,role); if(!since) return 0;
  const d=-D.daysTo(since), lim=+S().stuckDays||14;
  return d>=lim? d : 0;
}

/* ---------- 4. Konverze v Procesu ---------- */
function conversion(role){
  const P=S().pipelines[role], st=P.stages, people=STORE.people().filter(p=>p.roles[role]);
  const idx=p=>st.findIndex(s=>s.id===p.roles[role].stage);
  const reached=st.map((s,i)=>people.filter(p=>idx(p)>=i).length);
  // průměrná doba ve fázi z historie změn fází
  const dur=st.map(()=>[]), byName={}; st.forEach((s,i)=>byName[`${P.name}: ${s.name}`]=i);
  people.forEach(p=>{ const hs=(p.history||[]).filter(x=>byName[x.text]!==undefined).sort((a,b)=>a.date.localeCompare(b.date));
    for(let j=0;j<hs.length-1;j++){ const i=byName[hs[j].text]; dur[i].push(D.daysTo(hs[j+1].date)-D.daysTo(hs[j].date)); } });
  return st.map((s,i)=>({ pct: i<st.length-1 && reached[i]? Math.round(reached[i+1]/reached[i]*100) : null, avg: dur[i].length? Math.round(dur[i].reduce((a,b)=>a+b,0)/dur[i].length) : null, n:dur[i].length }));
}
function convLine(c){
  if(!c || (c.pct==null && c.avg==null)) return "";
  return `<div class="kconv">${c.pct!=null?`<span title="Kolik lidí z této fáze se dostalo dál">→ ${c.pct} % dál</span>`:""}${c.avg!=null?`<span title="Průměrná doba ve fázi (z ${c.n} přesunů)">Ø ${c.avg} d</span>`:""}</div>`;
}

/* ---------- 5. Zapracování nováčků ---------- */
const onboardSteps=()=> Array.isArray(S().onboardSteps)&&S().onboardSteps.length? S().onboardSteps : DEF_ONBOARD;
function inOnboarding(p){
  const r=p.roles.nabor; if(!r) return false;
  const st=S().pipelines.nabor.stages, i=st.findIndex(s=>s.id===r.stage), k=st.findIndex(s=>s.metric==="kurz");
  return k>=0 && i>=k;
}
function onboardProgress(p){ const o=p.onboard||{}, L=onboardSteps(); return {done:L.filter(x=>o[x]).length, all:L.length}; }
function onboardBox(p){
  if(!inOnboarding(p)) return "";
  const o=p.onboard||{}, L=onboardSteps(), pr=onboardProgress(p);
  return `<section class="card" style="margin-top:14px"><div class="row between"><h2>Zapracování</h2><span class="chip ${pr.done===pr.all?"":"grey"}">${pr.done} / ${pr.all}</span></div>
    <div class="progress" style="margin:6px 0 10px"><i style="width:${pr.all?pr.done/pr.all*100:0}%"></i></div>
    ${L.map(x=>`<label class="toggle onb"><input type="checkbox" data-onb="${h(x)}" ${o[x]?"checked":""}> ${h(x)}${o[x]?` <span class="small muted">${D.fmtDate(o[x])}</span>`:""}</label>`).join("")}
    <p class="small muted">Kroky upravíš v Nastavení → Měsíční cíle.</p></section>`;
}

/* ---------- 7. Konec fixace hypotéky ---------- */
const isMortgage=pr=>/^hypot/i.test(pr.type||"");
function fixDue(p){ const out=[]; (p.products||[]).filter(D.prodActive).filter(isMortgage).forEach(pr=>{ if(pr.fixEnd){ const d=D.daysTo(pr.fixEnd); if(d<=183 && d>=-31) out.push({pr, d}); } }); return out; }

/* ---------- 2. Žádost o doporučení ---------- */
function refAsk(p){ return myProds(p).filter(D.prodActive).filter(pr=>{ const d=-D.daysTo(signDate(pr)||"2000-01-01"); return d>=7 && d<=21 && !(p.refAsked||{})[pr.id]; }); }

/* ---------- 8. Mezery v zajištění ---------- */
function gaps(p){
  if(!p.roles.klient && !(p.products||[]).length) return [];
  const act=(p.products||[]).filter(D.prodActive), has=re=>act.some(x=>re.test(x.type||"")), cf=p.custom||{}, out=[];
  const age=p.birthDate? Math.floor(-D.daysTo(p.birthDate)/365.25) : null;
  const life=has(/^životní/i);
  if(has(/^(hypot|úvěr)/i) && !life) out.push({t:"Má hypotéku nebo úvěr, ale nemá životní pojištění", why:"Při nemoci nebo úrazu by splátky zůstaly na rodině."});
  if(cf.deti && !life) out.push({t:"Má děti, ale nemá životní pojištění", why:"Rodina je závislá na "+SKLON.rod(p,"jeho","jejím")+" příjmu."});
  if(cf.deti && !has(/^(investice|stavební|dps)/i)) out.push({t:"Má děti, ale nespoří na jejich budoucnost", why:"Spoření od malička vytvoří start do života."});
  if(cf.nemovitost && !has(/^majetek/i)) out.push({t:"Vlastní nemovitost bez pojištění majetku", why:"Škoda na bydlení bývá největší finanční riziko domácnosti."});
  if(cf.auto && !has(/^pov/i)) out.push({t:"Má auto, ale nemá u tebe povinné ručení", why:"Srovnání ceny je snadný důvod k hovoru."});
  if(!has(/^odpovědnost/i)) out.push({t:"Nemá pojištění odpovědnosti", why:"Levné pojištění, které kryje škody v běžném životě."});
  if((age==null || (age>=18 && age<60)) && !has(/^(dps|dip)/i)) out.push({t:"Nespoří na důchod (DPS nebo DIP)", why:"Státní příspěvek nebo daňová úleva, o které přichází."});
  if(!has(/^(investice|dps|dip|stavební)/i) && act.length) out.push({t:"Nemá žádné spoření ani investice", why:"Peníze na účtu ztrácí hodnotu inflací."});
  return out;
}
function gapsBox(p){
  const G=gaps(p); if(!G.length) return "";
  return `<section class="card" style="margin-top:14px"><h2>Mezery v zajištění <span class="small muted">(${G.length})</span></h2>
    <div class="list">${G.map(g=>`<div class="item gap"><span class="t"><b>${h(g.t)}</b><span class="small muted">${h(g.why)}</span></span></div>`).join("")}</div>
    <p class="small muted">Počítá se z aktivních produktů (tvých i sjednaných jinde) a z polí Děti, Auto a Nemovitost. Je to vodítko k rozhovoru, ne doporučení produktu.</p></section>`;
}

/* ---------- 10. Domácnost ---------- */
const REL={partner:["Partner/ka","partner"], dite:["Dítě","rodic"], rodic:["Rodič","dite"], sourozenec:["Sourozenec","sourozenec"]};
function family(p){ return (p.family||[]).map(f=>({f, x:STORE.person(f.id)})).filter(o=>o.x && !o.x.deleted); }
function linkFamily(a, b, rel){
  a.family=(a.family||[]).filter(f=>f.id!==b.id); b.family=(b.family||[]).filter(f=>f.id!==a.id);
  a.family.push({id:b.id, rel}); b.family.push({id:a.id, rel:REL[rel][1]});
  STORE.touch(a); STORE.touch(b);
}
function unlinkFamily(a, b){ a.family=(a.family||[]).filter(f=>f.id!==b.id); b.family=(b.family||[]).filter(f=>f.id!==a.id); STORE.touch(a); STORE.touch(b); }
function familyBox(p){
  const F=family(p), all=[p,...F.map(o=>o.x)], prods=all.reduce((a,x)=>a+(x.products||[]).filter(D.prodActive).length,0), gp=all.reduce((a,x)=>a+gaps(x).length,0);
  return `<section class="card" style="margin-top:14px"><div class="row between"><h2>Domácnost</h2><button class="btn small" data-act="famAdd">+ Propojit člena rodiny</button></div>
    ${F.length? `<div class="list">${F.map(o=>`<div class="item"><a class="t" href="#/osoba/${o.x.id}" style="color:inherit;text-decoration:none"><b>${h(D.fullName(o.x))}</b><span class="small muted">${h((REL[o.f.rel]||[o.f.rel])[0])} · ${(n=>n+" "+pl(n,"produkt","produkty","produktů"))((o.x.products||[]).filter(D.prodActive).length)}${(g=>g?` · ${g} ${pl(g,"mezera","mezery","mezer")}`:"")(gaps(o.x).length)}</span></a><button class="btn small ghost" data-famun="${o.x.id}" title="Odpojit">${ic("x")}</button></div>`).join("")}</div>
      <p class="small">Celá domácnost: <b>${all.length}</b> ${pl(all.length,"člověk","lidé","lidí")}, <b>${prods}</b> ${pl(prods,"aktivní produkt","aktivní produkty","aktivních produktů")}, <b>${gp}</b> ${pl(gp,"mezera","mezery","mezer")} v zajištění.</p>`
      : `<p class="small muted">Propoj partnera, děti nebo rodiče. Uvidíš zajištění celé domácnosti.</p>`}</section>`;
}
function pickRel(onPick){
  APP.modal(`<h2>Kým je pro tohoto člověka?</h2><div class="row" style="gap:6px;flex-wrap:wrap">${Object.entries(REL).map(([k,v])=>`<button class="btn" data-rel="${k}">${v[0]}</button>`).join("")}</div>
    <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn ghost" id="relX">Zrušit</button></div>`, m=>{
    m.querySelectorAll("[data-rel]").forEach(b=>b.onclick=()=>onPick(b.dataset.rel)); m.querySelector("#relX").onclick=APP.close; });
}

/* ---------- 9. Karta před schůzkou ---------- */
function prepModal(p){
  const tp=p.personality&&p.personality.type? T.TYPES[p.personality.type] : null;
  const hist=(p.history||[]).slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,6);
  const calls=(p.calls||[]).slice().sort((a,b)=>(b.at||"").localeCompare(a.at||"")).filter(c=>c.note).slice(0,3);
  const act=(p.products||[]).filter(D.prodActive), G=gaps(p), F=family(p);
  const li=a=>`<ul class="small">${a.map(x=>`<li>${h(x)}</li>`).join("")}</ul>`;
  APP.modal(`<h2>Před schůzkou: ${h(D.fullName(p))}</h2>
    <div class="row" style="gap:4px;margin-bottom:8px">${V.chips(p)}</div>
    ${tp?`<h3>${h(tp.name)} (${h(tp.alias)}): jak jednat</h3>${li(tp.jednani.slice(0,3).map(x=>SKLON.forP(x,p)))}${tp.pozor&&tp.pozor.length?`<p class="small"><b>Pozor:</b> ${h(SKLON.forP(tp.pozor.join(" · "),p))}</p>`:""}`:`<p class="small muted">Typ osobnosti zatím nevyplněný (záložka Osobnost).</p>`}
    ${p.personality&&p.personality.maslow?`<p class="small"><b>Motivace:</b> ${h((T.MASLOW.find(m=>m.id===p.personality.maslow)||{}).name||"")}</p>`:""}
    ${p.roles.klient&&WHY.picked("ja").length?`<h3>Proč řešit finance se mnou</h3>${li(WHY.picked("ja"))}`:""}
    <h3>Produkty (${act.length})</h3>${act.length? li(act.map(x=>x.type+(x.institution?" · "+x.institution:"")+(x.origin==="moje"?"":" (jinde)"))) : `<p class="small muted">Žádné.</p>`}
    ${G.length?`<h3>Mezery k probrání</h3>${li(G.map(g=>g.t))}`:""}
    ${F.length?`<h3>Domácnost</h3>${li(F.map(o=>(REL[o.f.rel]||[o.f.rel])[0]+": "+D.fullName(o.x)))}`:""}
    ${p.notes?`<h3>Poznámky</h3><div class="small" style="white-space:pre-wrap">${h(p.notes)}</div>`:""}
    ${calls.length?`<h3>Z posledních hovorů</h3>${li(calls.map(c=>D.fmtDate((c.at||"").slice(0,10))+": "+c.note))}`:""}
    <h3>Poslední záznamy</h3>${hist.length? li(hist.map(x=>D.fmtDate(x.date)+": "+x.text)) : `<p class="small muted">Žádné.</p>`}
    <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn" id="prepX">Zavřít</button></div>`, m=>{ m.querySelector("#prepX").onclick=APP.close; });
}

/* ---------- Napojení na kartu osoby ---------- */
function personBoxes(p){ return `${gapsBox(p)}${familyBox(p)}${onboardBox(p)}`; }
function bindPerson(p){
  const b=(n,f)=>document.querySelectorAll(`[data-act="${n}"]`).forEach(x=>x.onclick=f);
  b("prep",()=>prepModal(p));
  b("famAdd",()=>{ const ex=new Set([p.id,...(p.family||[]).map(f=>f.id)]);
    EXTRA.pickPerson("Propojit domácnost: "+D.fullName(p), ex, x=>{ setTimeout(()=>pickRel(rel=>{ linkFamily(p,x,rel); p.history.unshift({id:D.uid(),date:D.today(),text:`Domácnost: ${REL[rel][0]} ${D.fullName(x)}`}); APP.close(); APP.render(); }),0); }); });
  document.querySelectorAll("[data-famun]").forEach(x=>x.onclick=()=>{ const o=STORE.person(x.dataset.famun); if(o){ unlinkFamily(p,o); APP.render(); } });
  document.querySelectorAll("[data-onb]").forEach(x=>x.onchange=()=>{ p.onboard=p.onboard||{}; const k=x.dataset.onb; if(x.checked){ p.onboard[k]=D.today(); p.history.unshift({id:D.uid(),date:D.today(),text:"Zapracování: "+k}); } else delete p.onboard[k]; STORE.touch(p); APP.render(); });
}

/* ---------- Položky do „Koho dnes oslovit“ ---------- */
function todayExtra(add){
  const people=STORE.people(), lim=+S().quietPerDay||5; let stuck=[];
  people.forEach(p=>{
    refAsk(p).forEach(pr=>add(p,{k:"ref"+pr.id, txt:`Požádat o doporučení (sjednáno ${D.fmtDate(signDate(pr))})`, cls:"k", refProd:pr.id},"doporuceni",3));
    fixDue(p).forEach(({pr,d})=>add(p,{k:"fix"+pr.id, txt:d<0?`Fixace hypotéky skončila ${D.fmtDate(pr.fixEnd)}`:`Konec fixace za ${d} d (${D.fmtDate(pr.fixEnd)})`, cls:"warn"},"fixace",2));
    ["klient","nabor"].forEach(r=>{ const d=stuckDays(p,r); if(d) stuck.push({p,r,d}); });
  });
  stuck.sort((a,b)=>b.d-a.d).slice(0,lim).forEach(x=>add(x.p,{k:"stuck"+x.r, txt:`${x.r==="klient"?"K":"N"}: ${stageName(x.r,x.p.roles[x.r].stage)} už ${x.d} dní`},"",4));
}
const stageName=(role,id)=>((S().pipelines[role].stages.find(s=>s.id===id))||{}).name||"?";

/* ---------- Nastavení ---------- */
function settingsHtml(){
  const R=ratios(), RR=realRatios(), f=x=>Math.round(x*10)/10;
  const inp=(g,k,v)=>`<input type="number" min="0" step="any" data-ratio="${g}.${k}" value="${v}" style="max-width:90px">`;
  return `<h3 style="margin-top:16px">Poměry pro plán na dnes</h3>
    <p class="small muted">Z kolika oslovení ti obvykle vznikne kolik analýz, poradek a klientů. Až nasbíráš dost dat (30 oslovení za půl roku), plán použije tvoje skutečná čísla.</p>
    <div class="row ratios" style="gap:6px;flex-wrap:wrap;align-items:center"><b class="small">Klienti:</b> ${inp("k","osl",R.k.osl)} oslovení → ${inp("k","an",R.k.an)} analýz → ${inp("k","por",R.k.por)} poradek → ${inp("k","kl",R.k.kl)} klientů, ${inp("k","bj",R.k.bj)} BJ na klienta</div>
    <div class="row ratios" style="gap:6px;flex-wrap:wrap;align-items:center;margin-top:6px"><b class="small">Nábor:</b> ${inp("n","osl",R.n.osl)} oslovení → ${inp("n","ur",R.n.ur)} ÚR → ${inp("n","kurz",R.n.kurz)} v kurzu → ${inp("n","sp",R.n.sp)} spolupracovníků</div>
    <p class="small muted">Tvoje skutečná čísla za 6 měsíců: ${RR.O} oslovení, ${f(RR.k.an)} analýz, ${RR.k.kl} nových klientů${RR.k.kl?`, ${f(RR.k.bj)} BJ na klienta`:""}, ${RR.n.ur} ÚR, ${RR.n.sp} spolupracovníků.</p>
    <div class="grid g2"><div><label>Uvízlý člověk: ve stejné fázi déle než (dní)</label><input type="number" min="3" id="stuckDays" value="${+S().stuckDays||14}"></div></div>
    <label>Kroky zapracování nováčka (každý na nový řádek)</label><textarea id="onbSteps" rows="6">${h(onboardSteps().join("\n"))}</textarea>`;
}
function bindSettings(){
  const s=S(), sv=()=>STORE.settingsChanged();
  document.querySelectorAll("[data-ratio]").forEach(e=>e.onchange=()=>{ const [g,k]=e.dataset.ratio.split("."), v=+String(e.value).replace(",",".");
    if(!(v>0)){ APP.toast("Zadej kladné číslo"); return; } s.ratios=s.ratios||{}; s.ratios[g]=Object.assign({},s.ratios[g]||{}, {[k]:v}); sv(); });
  const sd=document.getElementById("stuckDays"); if(sd) sd.onchange=()=>{ s.stuckDays=Math.max(3,+sd.value||14); sv(); };
  const ob=document.getElementById("onbSteps"); if(ob) ob.onchange=()=>{ const L=ob.value.split("\n").map(x=>x.trim()).filter(Boolean); s.onboardSteps=L.length? L : null; sv(); };
}

window.GROW={ planCard, weekCard, stuckDays, conversion, convLine, inOnboarding, onboardProgress, personBoxes, bindPerson, prepModal, todayExtra, settingsHtml, bindSettings, gaps, isMortgage, REL };
})();
