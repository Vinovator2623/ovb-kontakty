/* Finanční plán klienta: rozpočet, cíle a spoření, zajištění, důchod, časová osa, graf příjmů. Export do PDF přes tisk. */
(function(){
const h=D.esc, S=()=>STORE.settings();
const CATS={
  duchod:{n:"Důchodové spoření", c:"#2f7fd1"}, rizika:{n:"Zajištění zdravotních rizik", c:"#e8892b"}, bydleni:{n:"Bydlení", c:"#3aa457"},
  rezerva:{n:"Rezerva", c:"#7b4fb8"}, deti:{n:"Děti", c:"#d4498a"}, investice:{n:"Investice", c:"#1a9a9a"}, auto:{n:"Auto", c:"#5c6f84"}, jine:{n:"Jiný cíl", c:"#8a7a52"}
};
const kc=n=>(isFinite(n)? Math.round(n) : 0).toLocaleString("cs-CZ")+" Kč";
const kcS=n=>{ n=+n||0; return Math.abs(n)>=1e6? (Math.round(n/1e5)/10).toLocaleString("cs-CZ")+" mil. Kč" : kc(n); };
const num=v=>{ const x=+String(v==null?"":v).replace(/\s/g,"").replace(",","."); return isFinite(x)? x : 0; };
const yearNow=()=>+D.today().slice(0,4);

function newPlan(p){
  const age=p.birthDate? Math.floor((Date.now()-new Date(p.birthDate).getTime())/(365.25*864e5)) : "";
  return { id:D.uid(), title:"Finanční plán", date:D.today(), createdAt:D.now(), updatedAt:D.now(),
    client:{name:D.fullName(p), age, retireAge:65, household:""},
    budget:{income:"", income2:"", items:[{n:"Bydlení a energie",v:""},{n:"Jídlo a domácnost",v:""},{n:"Doprava",v:""},{n:"Splátky úvěrů",v:""},{n:"Pojištění a spoření (stávající)",v:""},{n:"Ostatní (zábava, oblečení…)",v:""}]},
    retire:{statePension:"", wanted:"", payoutYears:20, rate:5},
    risks:{pnPct:60, invPct:40, items:[{n:"Smrt",sum:"",now:""},{n:"Invalidita",sum:"",now:""},{n:"Závažná onemocnění",sum:"",now:""},{n:"Trvalé následky úrazu",sum:"",now:""},{n:"Pracovní neschopnost (denně)",sum:"",now:""}], premium:""},
    goals:[], events:[], note:"" };
}
function calcGoal(g){
  const n=Math.round(num(g.years)*12), y=num(g.rate)/100, r=Math.pow(1+y,1/12)-1, pm=num(g.monthly)+num(g.contrib), L=num(g.lump);
  const f=Math.pow(1+r,n), fv= r? L*f + pm*(f-1)/r : L+pm*n, paid=L+pm*n;
  const M=Math.round(num(g.payoutYears)*12), rent= M? (r? fv*r/(1-Math.pow(1+r,-M)) : fv/M) : 0;
  const tgt=num(g.target), need= tgt&&n? (r? Math.max(0,(tgt-L*f)*r/(f-1)) : Math.max(0,(tgt-L)/n)) : 0;
  return {fv, paid, gain:fv-paid, rent, need, n};
}
function calcRetire(P){
  const inc=num(P.budget.income), st=num(P.retire.statePension), want=num(P.retire.wanted)||Math.round(inc*0.7);
  const gap=Math.max(0,want-st), M=num(P.retire.payoutYears)*12, y=num(P.retire.rate)/100, r=Math.pow(1+y,1/12)-1;
  const capital= M? (r? gap*(1-Math.pow(1+r,-M))/r : gap*M) : 0;
  const yrs=Math.max(0,num(P.client.retireAge)-num(P.client.age)), n=yrs*12, f=Math.pow(1+r,n);
  const have=P.goals.filter(g=>g.cat==="duchod").reduce((s,g)=>s+calcGoal(g).fv,0);
  const missing=Math.max(0,capital-have), monthly= n? (r? missing*r/(f-1) : missing/n) : 0;
  return {inc, st, want, gap, capital, yrs, have, missing, monthly};
}

/* ---------- SVG grafy ---------- */
function timelineSvg(P){
  const y0=yearNow(), age=num(P.client.age), ra=num(P.client.retireAge)||65;
  const ends=[...P.goals.map(g=>y0+Math.ceil(num(g.years))), ...P.events.map(e=>num(e.year)).filter(Boolean)];
  if(age) ends.push(y0+(ra-age)+5);
  const y1=Math.max(y0+10, ...ends)+1, W=900, L=20, R=880, X=yr=>L+(yr-y0)/(y1-y0)*(R-L);
  const bars=P.goals.filter(g=>num(g.years)>0), bh=16, top=150;
  const H=top+bars.length*(bh+6)+20;
  let s=`<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" font-family="Inter,Arial,sans-serif" class="tl">`;
  s+=`<line x1="${L}" y1="100" x2="${R}" y2="100" stroke="#20354f" stroke-width="3"/><polygon points="${R},94 ${R+12},100 ${R},106" fill="#20354f"/>`;
  const step=(y1-y0)>30?5:(y1-y0)>12?2:1;
  for(let y=y0;y<=y1;y+=step){ const x=X(y); s+=`<line x1="${x}" y1="94" x2="${x}" y2="106" stroke="#20354f"/><text x="${x}" y="122" font-size="11" text-anchor="middle" fill="#20354f">${y}</text>${age?`<text x="${x}" y="136" font-size="10" text-anchor="middle" fill="#7a8699">${age+(y-y0)} let</text>`:""}`; }
  const evs=P.events.filter(e=>num(e.year)).map(e=>({y:num(e.year), t:e.label||"", c:"#20354f"}));
  if(age) evs.push({y:y0+(ra-age), t:"Důchod ("+ra+" let)", c:"#2f7fd1"});
  evs.sort((a,b)=>a.y-b.y).forEach((e,i)=>{ const x=X(e.y), up=i%2===0, ty=up? 30+(i%4===0?0:18) : 62+(i%4===1?0:-14);
    s+=`<line x1="${x}" y1="${ty+6}" x2="${x}" y2="100" stroke="${e.c}" stroke-dasharray="3 3"/><circle cx="${x}" cy="100" r="6" fill="#fff" stroke="${e.c}" stroke-width="3"/>
      <text x="${Math.min(R-4,Math.max(L+4,x))}" y="${ty}" font-size="12" font-weight="700" text-anchor="${x<L+60?"start":x>R-60?"end":"middle"}" fill="${e.c}">${h(e.t)} · ${e.y}</text>`; });
  s+=`<circle cx="${X(y0)}" cy="100" r="7" fill="#20354f"/><text x="${X(y0)}" y="84" font-size="11" fill="#20354f">dnes</text>`;
  bars.forEach((g,i)=>{ const c=(CATS[g.cat]||CATS.jine).c, x2=X(y0+num(g.years)), y=top+i*(bh+6), r=calcGoal(g);
    s+=`<rect x="${X(y0)}" y="${y}" width="${Math.max(4,x2-X(y0))}" height="${bh}" rx="5" fill="${c}" opacity=".9"/><text x="${X(y0)+6}" y="${y+12}" font-size="11" fill="#fff" font-weight="600">${h(g.name||CATS[g.cat].n)}</text>
      <text x="${Math.min(R,x2+6)}" y="${y+12}" font-size="11" fill="#20354f" text-anchor="${x2>R-120?"end":"start"}" ${x2>R-120?`dx="-${R-x2+10}"`:""}>${x2>R-120?"":kcS(r.fv)}</text>`; });
  return s+"</svg>";
}
function incomeSvg(P){
  const inc=num(P.budget.income); if(!inc) return `<p class="small muted">Vyplň čistý měsíční příjem v rozpočtu.</p>`;
  const pn=inc*num(P.risks.pnPct)/100, inv=inc*num(P.risks.invPct)/100, st=num(P.retire.statePension);
  const rows=[["Dnes (práce)",inc],["Pracovní neschopnost",pn],["Invalidita",inv],["Důchod od státu",st]];
  const W=900, bw=150, gap=60, H=260, base=220, sc=v=>v/inc*170;
  let s=`<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" font-family="Inter,Arial,sans-serif">`;
  s+=`<line x1="40" y1="${base-170}" x2="${W-20}" y2="${base-170}" stroke="#e05252" stroke-dasharray="6 4"/><text x="${W-20}" y="${base-176}" font-size="11" text-anchor="end" fill="#e05252">potřeba domácnosti 100 %</text>`;
  rows.forEach(([n,v],i)=>{ const x=70+i*(bw+gap), hh=sc(v);
    s+=`<rect x="${x}" y="${base-170}" width="${bw}" height="170" fill="#fde8e8" rx="6"/><rect x="${x}" y="${base-hh}" width="${bw}" height="${hh}" fill="${i?"#2f7fd1":"#3aa457"}" rx="6"/>
      <text x="${x+bw/2}" y="${base-hh-6}" font-size="13" font-weight="700" text-anchor="middle" fill="#20354f">${kc(v)}</text>
      ${i?`<text x="${x+bw/2}" y="${base-150}" font-size="11" text-anchor="middle" fill="#c03535">chybí ${kc(Math.max(0,inc-v))}</text>`:""}
      <text x="${x+bw/2}" y="${base+18}" font-size="12" text-anchor="middle" fill="#20354f">${n}</text>`; });
  return s+`</svg>`;
}
function houseSvg(P){
  const inc=num(P.budget.income)+num(P.budget.income2), exp=P.budget.items.reduce((s,x)=>s+num(x.v),0);
  const by=k=>P.goals.filter(g=>g.cat===k).reduce((s,g)=>s+num(g.monthly),0);
  const longT=by("duchod")+by("investice")+by("deti"), midT=by("bydleni")+by("auto")+by("jine"), res=by("rezerva"), risk=by("rizika")+num(P.risks.premium);
  const rows=[["Dlouhodobá přání",longT],["Střednědobá přání",midT],["Rezerva",res],["Osobní spotřeba (výdaje)",exp]];
  let s=`<svg viewBox="0 0 600 330" xmlns="http://www.w3.org/2000/svg" font-family="Inter,Arial,sans-serif"><polygon points="300,10 540,80 60,80" fill="#c62e3a"/>`;
  rows.forEach(([n,v],i)=>{ const y=88+i*44; s+=`<rect x="90" y="${y}" width="420" height="38" fill="#fff" stroke="#8a1f2a" stroke-width="2"/><text x="100" y="${y+25}" font-size="17" fill="#20354f">${n}</text><text x="496" y="${y+25}" font-size="17" font-weight="700" text-anchor="end" fill="#20354f">${kc(v)}</text>`; });
  s+=`<rect x="60" y="270" width="480" height="40" fill="#f6c443"/><text x="74" y="295" font-size="17" font-weight="700" fill="#20354f">ZAJIŠTĚNÍ PŘÍJMŮ</text><text x="526" y="296" font-size="17" font-weight="700" text-anchor="end" fill="#20354f">${kc(risk)}</text></svg>`;
  const free=inc-exp-longT-midT-res-risk;
  return {svg:s, inc, exp, free};
}

/* ---------- dokument (náhled = PDF) ---------- */
function doc(P, p){
  const me=S().me||{}, R=calcRetire(P), hs=houseSvg(P);
  const goalRows=P.goals.map(g=>{ const c=CATS[g.cat]||CATS.jine, r=calcGoal(g);
    return `<div class="pg-goal" style="--gc:${c.c}"><div class="pg-gh">${h(c.n)}${g.name&&g.name!==c.n?` – ${h(g.name)}`:""}</div>
      <div class="pg-gb"><span><b>${kc(num(g.monthly))}</b>/měs.${num(g.contrib)?` + ${kc(num(g.contrib))} příspěvek`:""}${num(g.lump)?` + ${kc(num(g.lump))} jednorázově`:""}</span>
      ${num(g.years)?`<span>${num(g.years)} let${num(g.rate)?` (${num(g.rate).toLocaleString("cs-CZ")} % ročně)`:""}</span><span>naspořeno <b>${kcS(r.fv)}</b></span>`:""}
      ${r.rent?`<span>renta ${num(g.payoutYears)} let: <b>${kc(r.rent)}/měs.</b></span>`:""}
      ${num(g.target)?`<span>cíl ${kcS(num(g.target))}${r.fv<num(g.target)?` · na cíl potřeba ${kc(r.need)}/měs.`:" · ✓ splněno"}</span>`:""}</div>
      ${g.product||g.note?`<div class="pg-gn">${h([g.product,g.note].filter(Boolean).join(" · "))}</div>`:""}</div>`; }).join("");
  const totalM=P.goals.reduce((s,g)=>s+num(g.monthly),0)+num(P.risks.premium);
  return `<div class="plandoc">
  <header class="pg-head"><div><div class="pg-kicker">F I N A N Č N Í &nbsp; P L Á N</div><h1>${h(P.client.name||D.fullName(p))}</h1>
    <div class="pg-sub">${D.fmtDate(P.date)}${num(P.client.age)?` · ${num(P.client.age)} let`:""}${P.client.household?` · ${h(P.client.household)}`:""}</div></div>
    <div class="pg-adv">${me.name?`<b>${h(me.name)}</b><br>`:""}finanční poradce${me.phone?`<br>${h(me.phone)}`:""}${me.email?`<br>${h(me.email)}`:""}</div></header>

  <section class="pg-sec"><h2>1. Rozpočet domácnosti</h2><div class="pg-2">
    <div>${hs.svg}</div>
    <table class="pg-t"><tr><td>Čisté příjmy</td><td><b>${kc(hs.inc)}</b></td></tr>${P.budget.items.filter(x=>num(x.v)).map(x=>`<tr><td>${h(x.n)}</td><td>${kc(num(x.v))}</td></tr>`).join("")}
      <tr><td>Výdaje celkem</td><td><b>${kc(hs.exp)}</b></td></tr><tr><td>Plán (spoření a pojištění)</td><td><b>${kc(totalM)}</b></td></tr>
      <tr class="${hs.free<0?"neg":"pos"}"><td>Zbývá volně</td><td><b>${kc(hs.free)}</b></td></tr></table></div></section>

  <section class="pg-sec"><h2>2. Cíle a spoření</h2>${goalRows||`<p class="muted">Zatím bez cílů.</p>`}
    ${P.goals.length?`<p class="pg-tot">Celkem měsíčně do plánu: <b>${kc(totalM)}</b></p>`:""}</section>

  <section class="pg-sec"><h2>3. Časová osa</h2>${timelineSvg(P)}</section>

  <section class="pg-sec"><h2>4. Zajištění příjmů a zdraví</h2>
    <p class="pg-small">Kolik peněz by domácnosti zůstalo, kdyby se něco stalo (orientačně: pracovní neschopnost ${num(P.risks.pnPct)} %, invalidita ${num(P.risks.invPct)} % příjmu).</p>
    ${incomeSvg(P)}
    ${P.risks.items.some(x=>num(x.sum)||num(x.now))?`<table class="pg-t"><tr><th>Riziko</th><th>Doporučená částka</th><th>Má teď</th></tr>${P.risks.items.filter(x=>num(x.sum)||num(x.now)).map(x=>`<tr><td>${h(x.n)}</td><td><b>${kc(num(x.sum))}</b></td><td>${kc(num(x.now))}</td></tr>`).join("")}${num(P.risks.premium)?`<tr><td>Pojistné</td><td colspan="2"><b>${kc(num(P.risks.premium))}/měs.</b></td></tr>`:""}</table>`:""}</section>

  <section class="pg-sec"><h2>5. Důchod</h2>
    ${R.inc?`<div class="pg-ret"><div><span>Chceš v důchodu</span><b>${kc(R.want)}</b></div><div><span>Od státu (odhad)</span><b>${kc(R.st)}</b></div><div class="neg"><span>Chybí měsíčně</span><b>${kc(R.gap)}</b></div></div>
    <p>Na ${num(P.retire.payoutYears)} let renty je potřeba naspořit <b>${kcS(R.capital)}</b>. Z plánu bude <b>${kcS(R.have)}</b>${R.missing>0?`, chybí <b>${kcS(R.missing)}</b>, to je zhruba <b>${kc(R.monthly)}/měs.</b> po dobu ${R.yrs} let`:" – <b>cíl je pokrytý ✓</b>"}.</p>`:`<p class="muted">Vyplň příjem a odhad důchodu.</p>`}</section>

  ${P.note?`<section class="pg-sec"><h2>6. Doporučení</h2><div style="white-space:pre-wrap">${h(P.note)}</div></section>`:""}
  <footer class="pg-foot">Výpočty jsou orientační a nezahrnují inflaci, daně ani poplatky. Výnosy investic nejsou zaručené.${me.name?` · ${h(me.name)}`:""}${me.phone?` · ${h(me.phone)}`:""}</footer>
  </div>`;
}

/* ---------- editor ---------- */
let cur=null; // {pid, planId}
function list(p){
  const plans=(p.plans||[]).slice().sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));
  return `<div class="row"><a href="#/osoba/${p.id}" class="btn small ghost">← ${h(D.fullName(p))}</a></div>
  <h1>Finanční plány</h1>
  <div class="row" style="margin-bottom:12px"><button class="btn primary" id="plNew">+ Nový plán</button></div>
  <div class="list">${plans.map(x=>`<a class="item" href="#/plan/${p.id}/${x.id}"><span class="t"><b>${h(x.title)}</b><span class="small muted">${D.fmtDate(x.date)} · ${x.goals.length} cílů</span></span><span class="small muted">upravit →</span></a>`).join("")||`<p class="muted">Zatím žádný plán. Vytvoř první.</p>`}</div>`;
}
const field=(path,label,val,opt)=>`<div><label>${label}</label><input data-pf="${path}" value="${h(val??"")}" ${opt&&opt.num!==false?'inputmode="decimal"':""} ${opt&&opt.ph?`placeholder="${h(opt.ph)}"`:""}></div>`;
function editor(p,P){
  const goal=(g,i)=>`<div class="plgoal" style="border-left:5px solid ${(CATS[g.cat]||CATS.jine).c}">
    <div class="grid g3"><div><label>Typ cíle</label><select data-pf="goals.${i}.cat">${Object.entries(CATS).map(([k,c])=>`<option value="${k}" ${g.cat===k?"selected":""}>${c.n}</option>`).join("")}</select></div>
    ${field(`goals.${i}.name`,"Název",g.name,{num:false,ph:"např. Vlastní byt"})}${field(`goals.${i}.product`,"Produkt / instituce",g.product,{num:false,ph:"např. DIP – Conseq"})}
    ${field(`goals.${i}.monthly`,"Měsíčně (Kč)",g.monthly)}${field(`goals.${i}.contrib`,"Příspěvek zaměstnavatele/státu (Kč/měs.)",g.contrib)}${field(`goals.${i}.lump`,"Jednorázově (Kč)",g.lump)}
    ${field(`goals.${i}.years`,"Doba (let)",g.years)}${field(`goals.${i}.rate`,"Výnos (% ročně)",g.rate)}${field(`goals.${i}.target`,"Cílová částka (Kč, nepovinné)",g.target)}
    ${field(`goals.${i}.payoutYears`,"Renta – vyplácet let (nepovinné)",g.payoutYears)}${field(`goals.${i}.note`,"Poznámka",g.note,{num:false})}</div>
    <div class="row between small" style="margin-top:6px"><span class="muted" data-gres="${i}"></span><span><button class="btn small" data-gup="${i}">↑</button> <button class="btn small danger" data-gdel="${i}">Smazat</button></span></div></div>`;
  return `<div class="row noprint"><a href="#/plan/${p.id}" class="btn small ghost">← Plány: ${h(D.fullName(p))}</a><span class="grow"></span><button class="btn primary" id="plPdf">⬇ Export do PDF</button></div>
  <div class="planwrap"><div class="planedit noprint">
    <details class="sec" open><summary>Klient</summary><div class="in"><div class="grid g2">
      ${field("title","Název plánu",P.title,{num:false})}<div><label>Datum</label><input type="date" data-pf="date" value="${h(P.date)}"></div>
      ${field("client.name","Jméno klienta",P.client.name,{num:false})}${field("client.household","Domácnost",P.client.household,{num:false,ph:"např. partner, 1 dítě"})}
      ${field("client.age","Věk",P.client.age)}${field("client.retireAge","Důchod ve věku",P.client.retireAge)}</div></div></details>
    <details class="sec"><summary>Rozpočet</summary><div class="in"><div class="grid g2">
      ${field("budget.income","Čistý příjem (Kč/měs.)",P.budget.income)}${field("budget.income2","Příjem partnera (Kč/měs.)",P.budget.income2)}
      ${P.budget.items.map((x,i)=>field(`budget.items.${i}.v`,h(x.n),x.v)).join("")}</div></div></details>
    <details class="sec" open><summary>Cíle a spoření (${P.goals.length})</summary><div class="in">
      ${P.goals.map(goal).join("")}
      <div class="row" style="flex-wrap:wrap;gap:6px">${Object.entries(CATS).map(([k,c])=>`<button class="btn small" data-gadd="${k}" style="border-left:4px solid ${c.c}">+ ${c.n}</button>`).join("")}</div></div></details>
    <details class="sec"><summary>Zajištění rizik</summary><div class="in"><div class="grid g3">
      ${P.risks.items.map((x,i)=>`<div><label>${h(x.n)} – doporučeno</label><input data-pf="risks.items.${i}.sum" inputmode="decimal" value="${h(x.sum)}"></div><div><label>má teď</label><input data-pf="risks.items.${i}.now" inputmode="decimal" value="${h(x.now)}"></div><div></div>`).join("")}
      ${field("risks.premium","Pojistné (Kč/měs.)",P.risks.premium)}${field("risks.pnPct","Příjem při neschopnosti (% příjmu)",P.risks.pnPct)}${field("risks.invPct","Příjem při invaliditě (% příjmu)",P.risks.invPct)}</div></div></details>
    <details class="sec"><summary>Důchod</summary><div class="in"><div class="grid g2">
      ${field("retire.statePension","Odhad důchodu od státu (Kč/měs.)",P.retire.statePension)}${field("retire.wanted","Chce v důchodu (Kč/měs.)",P.retire.wanted,{ph:"prázdné = 70 % příjmu"})}
      ${field("retire.payoutYears","Renta po dobu (let)",P.retire.payoutYears)}${field("retire.rate","Výnos (% ročně)",P.retire.rate)}</div>
      <p class="small muted">Odhad státního důchodu najdeš v ePortálu ČSSZ (Informativní osobní list důchodového pojištění).</p></div></details>
    <details class="sec"><summary>Časová osa – události (${P.events.length})</summary><div class="in">
      ${P.events.map((e,i)=>`<div class="row" style="gap:6px;margin-bottom:6px"><input data-pf="events.${i}.year" inputmode="numeric" value="${h(e.year)}" style="max-width:90px" placeholder="rok"><input data-pf="events.${i}.label" class="grow" value="${h(e.label)}" placeholder="např. svatba, dítě, nové auto"><button class="btn small danger" data-edel="${i}">✕</button></div>`).join("")}
      <button class="btn small" id="evAddPl">+ Přidat událost</button></div></details>
    <details class="sec"><summary>Doporučení poradce</summary><div class="in"><textarea data-pf="note" rows="6" placeholder="Shrnutí, priority, další kroky…">${h(P.note)}</textarea></div></details>
    <div class="row" style="margin-top:10px"><button class="btn danger small" id="plDel">Smazat plán</button><button class="btn small" id="plCopy">Duplikovat</button></div>
  </div>
  <div class="planprev" id="planPrev">${doc(P,p)}</div></div>`;
}
function view(pid, planId){
  const p=STORE.person(pid); if(!p) return `<p>Kontakt nenalezen.</p>`;
  if(!planId){ cur={pid}; return list(p); }
  const P=(p.plans||[]).find(x=>x.id===planId); if(!P) return `<p>Plán nenalezen. <a href="#/plan/${p.id}">Zpět</a></p>`;
  cur={pid, planId}; return editor(p,P);
}
function setPath(o,path,v){ const k=path.split("."); let x=o; for(let i=0;i<k.length-1;i++) x=x[k[i]]; x[k[k.length-1]]=v; }
let saveT=null;
function bind(){
  if(!cur) return; const p=STORE.person(cur.pid); if(!p) return;
  const nb=document.getElementById("plNew"); if(nb) nb.onclick=()=>{ const P=newPlan(p); p.plans=p.plans||[]; p.plans.push(P); p.history.unshift({id:D.uid(),date:D.today(),text:"Finanční plán vytvořen"}); STORE.touch(p); location.hash=`#/plan/${p.id}/${P.id}`; };
  if(!cur.planId) return;
  const P=p.plans.find(x=>x.id===cur.planId); if(!P) return;
  const save=()=>{ P.updatedAt=D.now(); clearTimeout(saveT); saveT=setTimeout(()=>STORE.touch(p),500); };
  const prev=()=>{ document.getElementById("planPrev").innerHTML=doc(P,p); res(); };
  const res=()=>document.querySelectorAll("[data-gres]").forEach(e=>{ const g=P.goals[+e.dataset.gres]; if(!g) return; const r=calcGoal(g); e.textContent= g.cat==="rizika"? `Pojistné ${kc(num(g.monthly))}/měs.` : num(g.years)? `Vloženo ${kcS(r.paid)}, naspořeno ${kcS(r.fv)}${r.rent?`, renta ${kc(r.rent)}/měs.`:""}` : "Doplň dobu spoření."; });
  res();
  const rerender=()=>{ const open=[...document.querySelectorAll(".planedit details")].map(d=>d.open), y=window.scrollY; APP.render(); document.querySelectorAll(".planedit details").forEach((d,i)=>{ if(open[i]!=null) d.open=open[i]; }); window.scrollTo(0,y); };
  document.querySelectorAll("[data-pf]").forEach(e=>{ const ev= e.tagName==="SELECT"||e.type==="date"? "change" : "input";
    e.addEventListener(ev,()=>{ setPath(P,e.dataset.pf,e.value); save(); prev(); if(e.tagName==="SELECT") rerender(); }); });
  document.querySelectorAll("[data-gadd]").forEach(b=>b.onclick=()=>{ const k=b.dataset.gadd;
    const def={duchod:{years:Math.max(5,num(P.client.retireAge)-num(P.client.age))||30,rate:5,payoutYears:20}, rizika:{years:"",rate:""}, rezerva:{years:3,rate:3}, bydleni:{years:5,rate:3}, investice:{years:10,rate:6}, deti:{years:18,rate:5}, auto:{years:4,rate:3}, jine:{years:5,rate:3}}[k]||{};
    P.goals.push(Object.assign({id:D.uid(), cat:k, name:"", monthly:"", contrib:"", lump:"", years:"", rate:"", target:"", payoutYears:"", product:"", note:""}, def)); save(); rerender(); });
  document.querySelectorAll("[data-gdel]").forEach(b=>b.onclick=()=>{ if(!confirm("Smazat tento cíl?")) return; P.goals.splice(+b.dataset.gdel,1); save(); rerender(); });
  document.querySelectorAll("[data-gup]").forEach(b=>b.onclick=()=>{ const i=+b.dataset.gup; if(i>0){ [P.goals[i-1],P.goals[i]]=[P.goals[i],P.goals[i-1]]; save(); rerender(); } });
  document.querySelectorAll("[data-edel]").forEach(b=>b.onclick=()=>{ P.events.splice(+b.dataset.edel,1); save(); rerender(); });
  const ea=document.getElementById("evAddPl"); if(ea) ea.onclick=()=>{ P.events.push({year:yearNow()+5,label:""}); save(); rerender(); };
  document.getElementById("plPdf").onclick=()=>{ STORE.touch(p); const t=document.title; document.title=`Financni-plan-${(P.client.name||"klient").replace(/\s+/g,"-")}-${P.date}`;
    let pa=document.getElementById("printArea"); if(!pa){ pa=document.createElement("div"); pa.id="printArea"; document.body.appendChild(pa); }
    pa.innerHTML=doc(P,p); document.body.classList.add("print-plan");
    const done=()=>{ document.body.classList.remove("print-plan"); pa.innerHTML=""; document.title=t; window.removeEventListener("afterprint",done); };
    window.addEventListener("afterprint",done); APP.toast("V okně tisku zvol „Uložit jako PDF“"); setTimeout(()=>window.print(),300); };
  document.getElementById("plDel").onclick=()=>{ if(!confirm("Smazat celý plán?")) return; p.plans=p.plans.filter(x=>x.id!==P.id); STORE.touch(p); location.hash=`#/plan/${p.id}`; };
  document.getElementById("plCopy").onclick=()=>{ const c=JSON.parse(JSON.stringify(P)); c.id=D.uid(); c.title=P.title+" (kopie)"; c.date=D.today(); c.updatedAt=D.now(); p.plans.push(c); STORE.touch(p); location.hash=`#/plan/${p.id}/${c.id}`; };
}
window.PLAN={view, bind, calcGoal, calcRetire, newPlan};
})();
