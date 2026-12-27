/* Kalkulačky: investice, cíl, důchodová mezera, DPS a DIP, důchod, invalidita, nemocenská, nezaměstnanost, hypotéka.
   Spořicí vzorce jsou v js/fin.js (stejné jako Excel „Investiční kalkulačka na vše“ a Finanční plán).
   Parametry státních dávek jsou v PAR a aktualizují se každý leden. Výsledky jsou orientační. */
(function(){
const h=D.esc, num=FIN.num;
const nf=n=>Math.round(n).toLocaleString("cs-CZ").replace(/ /g," ");
const kc=n=>nf(n)+" Kč";
const pc=n=>(Math.round(n*100)/100).toLocaleString("cs-CZ")+" %";
const short=n=>{ const a=Math.abs(n); return a>=1e6? (Math.round(n/1e5)/10).toLocaleString("cs-CZ")+" mil." : a>=1e3? Math.round(n/1e3).toLocaleString("cs-CZ")+" tis." : nf(n); };
const PAR={ year:2026,
  // nemocenské: redukční hranice denního VZ (sdělení MPSV 397/2025 Sb.), sazby ČSSZ
  nem:{rh:[1633,2449,4897], pct:[60,66,72]},
  // náhrada mzdy: hodinové redukční hranice 2026
  nm:{rh:[285.78,428.58,856.98], hoursMonth:40*52/12},
  // podpora v nezaměstnanosti od 1. 1. 2026 (MPSV): max 38 537 Kč, 80/50/40 %
  unemp:{max:38537, tiers:{a:[80,80,50,50,40], b:[80,80,80,50,50,50,40,40], c:[80,80,80,50,50,50,40,40,40,40,40]}},
  inv:{pct:{1:0.5,2:0.75,3:1.5}},
  dip:{limit:48000, tax:15},
  // předčasný důchod (§ 31, § 36 z. 155/1995 Sb.): max 3 roky dříve, 40 let pojištění, krácení 1,5 % VZ (0,75 % při 45 letech) za každých započatých 90 dní
  early:{maxM:36, minY:40, halfY:45, pct:1.5, half:0.75},
  // předdůchod z DPS: max 5 let dříve, min. 2 roky výplaty, min. splátka 30 % průměrné mzdy (2026 orientačně 14 452 Kč), min. 5 let spoření
  pre:{maxY:5, minY:2, min:14452},
  // bonita: závazný strop LTV 80 % (do 36 let na vlastní bydlení 90 %), DTI/DSTI závazně vypnuté (ČNB 25. 11. 2026).
  // Doporučení ČNB (Věstník 17/2025): zvýšená obezřetnost nad DTI 8 a DSTI 40 % (i se sazbou +2 p. b.), splatnost zpravidla do 30 let, investiční úvěr LTV 70 % a DTI 7.
  bon:{ltv:80, ltvY:90, young:36, dti:8, dsti:40, stress:2, maxY:30, inv:{ltv:70, dti:7}},
  // životní minimum (MPSV, stav 10/2026), Kč/měs.
  zm:{single:5500, first:5000, next:3750, kids:[2480,3050,3490]}
};
const CALCS=[
  ["invest","Investice",ic("trending")],["cil","Kolik spořit na cíl",ic("target")],["renta","Důchodová mezera",ic("armchair")],["dps","DPS a DIP",ic("landmark")],
  ["duchod","Státní důchod",ic("wallet")],["predcasny","Předčasný důchod",ic("forward")],["predduchod","Předdůchod",ic("sunset")],["invalid","Invalidní důchod",ic("accessibility")],["nemoc","Nemocenská",ic("thermometer")],["nezam","Nezaměstnanost",ic("briefcase")],["pojist","Porovnání pojistek",ic("shield")],
  ["hypo","Hypotéka",ic("home")],["hypo4","Bonita k hypotéce",ic("home"),1],["hypo2","Rozjetá hypotéka",ic("home"),1],["hypo3","Hypotéka + investice",ic("home"),1]
];
// Styl finančního plánu: barva kapitoly, ilustrace (FPTPL.icons), oblast a krátký popis
const KMETA={
  invest:["blue","chart","Investice","Kolik naspoříš pravidelným i jednorázovým investováním a co ti to může vyplácet."],
  cil:["teal","target","Spoření na cíl","Kolik měsíčně odkládat, abys měl peníze na svůj cíl včas."],
  renta:["violet","chair","Důchod","Kolik bude chybět mezi státním důchodem a příjmem, na který jsi zvyklý."],
  dps:["violet","piggy","Důchod","Státní příspěvek, příspěvek zaměstnavatele a daňová úleva na penzijko a DIP."],
  duchod:["violet","wallet","Důchod","Odhad státního starobního důchodu a věku odchodu do důchodu."],
  predcasny:["violet","hourglass","Důchod","O kolik se sníží důchod při odchodu před řádným věkem."],
  predduchod:["violet","cal","Důchod","Kolik naspořit v penzijku, aby šlo jít do předdůchodu."],
  invalid:["coral","shield","Zajištění příjmu","Jaký invalidní důchod by stát vyplácel a kolik by chybělo do příjmu."],
  nemoc:["coral","umbrella","Zajištění příjmu","Kolik dostaneš od státu při pracovní neschopnosti a o kolik přijdeš."],
  nezam:["coral","wallet","Zajištění příjmu","Podpora v nezaměstnanosti a jak dlouho by vydržela rezerva."],
  pojist:["coral","shield","Zajištění příjmu","Co kryje dosavadní smlouva, co nová a jaký je mezi nimi rozdíl."],
  hypo:["amber","house","Bydlení","Měsíční splátka, úroky celkem a průběh splácení nové hypotéky."],
  hypo4:["amber","house","Bydlení","Jestli úvěr projde podle pravidel ČNB, kolik si půjčit nejvíc a co udělá vyšší úrok."],
  hypo2:["amber","house","Bydlení","Zbývající dluh, refixace a mimořádné splátky u hypotéky, kterou už splácíš."],
  hypo3:["amber","house","Bydlení","Porovnání: mimořádně splácet hypotéku, nebo rozdíl investovat."]
};
const ill=(id,cls)=>`<svg class="${cls||"kill"}" viewBox="0 0 64 64" aria-hidden="true"><use href="#i-${id}"/></svg>`;
function ensureArt(){ if(!document.getElementById("kArt") && window.FPTPL){ const d=document.createElement("div"); d.id="kArt"; d.setAttribute("aria-hidden","true"); d.innerHTML=FPTPL.icons; document.body.appendChild(d); } }
const HSUB=[["hypo","Nová hypotéka"],["hypo4","Bonita"],["hypo2","Rozjetá hypotéka"],["hypo3","Hypotéka + investice"]];
const mlab=m=>{ if(!isFinite(m)) return "nikdy"; m=Math.round(m); const y=Math.floor(m/12), r=m%12; return ((y?y+" "+(y===1?"rok":y<5?"roky":"let"):"")+(y&&r?" a ":"")+(r?r+" měs.":""))||"0 měs."; };
const whenM=m=>{ const d=new Date(); d.setMonth(d.getMonth()+Math.round(m)); return (d.getMonth()+1)+"/"+d.getFullYear(); };
const pr=v=>String(v).replace(".",",");
const PERS=[["m","měsíčně"],["q","čtvrtletně"],["y","ročně"]];
const LS="ovbk.kalk";
const saveVals=()=>{ try{ localStorage.setItem(LS,JSON.stringify(vals)); }catch(x){} };
let vals={}; try{ vals=JSON.parse(localStorage.getItem(LS)||"{}"); }catch(e){}
const V=(k,d)=> vals[k]!=null? vals[k] : d;
const inp=(k,label,d,o)=>{ o=o||{}; return `<div><label>${label}</label>${o.sel?`<select data-k="${k}">${o.sel.map(([v,n])=>`<option value="${v}" ${String(V(k,d))===String(v)?"selected":""}>${n}</option>`).join("")}</select>`:`<input data-k="${k}" ${o.txt?"":'inputmode="decimal" '}value="${h(V(k,d))}"${o.ph?` placeholder="${h(o.ph)}"`:""}>`}</div>`; };
// Výsledky: hlavní čísla (3. prvek = 1) jako dlaždice nahoře, ostatní jako řádky s částkou zarovnanou vpravo
const klist=rows=>`<div class="klist">${rows.map(([l,v,c])=>`<div class="${c||""}"><span>${l}</span><b>${v}</b></div>`).join("")}</div>`;
const res=rows=>{ rows=rows.filter(Boolean); const big=rows.filter(r=>r[2]), other=rows.filter(r=>!r[2]);
  return (big.length? `<div class="kres">${big.map(([l,v])=>`<div class="big"><span>${l}</span><b>${v}</b></div>`).join("")}</div>`:"")+(other.length? klist(other):""); };
// Skupiny částek: [nadpis, řádky]; řádek s třídou "sum" je součet skupiny
const kgroups=gs=>`<div class="kgroups">${gs.filter(Boolean).map(([t,rows])=>`<div class="kgroup"><h4>${t}</h4>${klist(rows.filter(Boolean))}</div>`).join("")}</div>`;
// Pruh složení částky: [název, částka, barva]
const kbar=parts=>{ parts=parts.filter(p=>p[1]>0); const t=parts.reduce((a,p)=>a+p[1],0); if(!t) return "";
  return `<div class="kbar">${parts.map(p=>`<i style="width:${(p[1]/t*100).toFixed(2)}%;background:${p[2]}"></i>`).join("")}</div><div class="kbarl">${parts.map(p=>`<span><i style="background:${p[2]}"></i>${p[0]} ${Math.round(p[1]/t*100)} %</span>`).join("")}</div>`; };
const note=t=>`<p class="small muted" style="margin-top:10px">${t}</p>`;
const sub=t=>`<h3 class="ksub">${t}</h3>`;
const year0=()=>new Date().getFullYear();

/* ---------- graf s osami ---------- */
// rows: [{y, ...}], ser: [{k, n, c, dash, fill, w}]
function chart(rows, ser, o){
  o=o||{}; if(!rows || rows.length<2) return "";
  const nar=(window.innerWidth||800)<600, W=nar?380:640,H=nar?230:240,L=nar?50:58,R=12,T=14,B=36, X0=rows[0].y, X1=rows[rows.length-1].y;
  const max=Math.max(1,...rows.flatMap(r=>ser.map(s=>r[s.k]||0)));
  const step=[1,2,5,10,20,50].find(s=>(X1-X0)/s<=(nar?7:10))||100;
  const mag=Math.pow(10,Math.floor(Math.log10(max/4))), ystep=[1,2,2.5,5,10].map(m=>m*mag).find(s=>max/s<=5)||mag*10, ymax=Math.ceil(max/ystep)*ystep;
  const x=v=>L+(W-L-R)*(v-X0)/Math.max(1,X1-X0), y=v=>H-B-(H-T-B)*v/ymax;
  let g="";
  for(let v=0; v<=ymax+1e-9; v+=ystep) g+=`<line x1="${L}" x2="${W-R}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke="var(--line)"/><text x="${L-6}" y="${(y(v)+4).toFixed(1)}" font-size="11" text-anchor="end" fill="currentColor">${short(v)}</text>`;
  for(let v=Math.ceil(X0/step)*step; v<=X1; v+=step) g+=`<line x1="${x(v).toFixed(1)}" x2="${x(v).toFixed(1)}" y1="${H-B}" y2="${H-B+5}" stroke="currentColor"/><text x="${x(v).toFixed(1)}" y="${H-B+18}" font-size="11" text-anchor="middle" fill="currentColor">${v}</text>`;
  g+=`<line x1="${L}" x2="${W-R}" y1="${H-B}" y2="${H-B}" stroke="currentColor"/><text x="${(L+W-R)/2}" y="${H-3}" font-size="11" text-anchor="middle" fill="currentColor">${o.xlabel||"roky od začátku"}</text>`;
  const path=k=>rows.map((r,i)=>`${i?"L":"M"}${x(r.y).toFixed(1)},${y(r[k]||0).toFixed(1)}`).join("");
  ser.forEach(s=>{ if(s.fill) g+=`<path d="${path(s.k)}L${x(X1).toFixed(1)},${y(0)}L${x(X0).toFixed(1)},${y(0)}Z" fill="${s.c}" opacity=".16"/>`; g+=`<path d="${path(s.k)}" fill="none" stroke="${s.c}" stroke-width="${s.w||2.5}" ${s.dash?'stroke-dasharray="5 4"':""}/>`; });
  if(o.mark!=null) g+=`<line x1="${x(o.mark).toFixed(1)}" x2="${x(o.mark).toFixed(1)}" y1="${T}" y2="${H-B}" stroke="var(--warn)" stroke-dasharray="3 3"/><text x="${(x(o.mark)-4).toFixed(1)}" y="${T+10}" font-size="11" text-anchor="end" fill="var(--warn)">${h(o.markLabel||"")}</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" class="kchart" role="img">${g}</svg>
    <div class="small muted klegend">${ser.map(s=>`<span><i style="border-top:3px ${s.dash?"dashed":"solid"} ${s.c}"></i>${s.n}</span>`).join("")}</div>`;
}
// tabulka po letech
function yearTable(rows, cols, o){
  o=o||{}; const y0=year0();
  return `<details class="sec ktable" ${o.closed?"":"open"}><summary>${o.title||"Průběh po letech"}</summary><div class="in" style="overflow-x:auto">
    <table class="t num"><tr><th>Rok</th><th>Kalendářně</th>${cols.map(c=>`<th>${c[1]}</th>`).join("")}</tr>
    ${rows.filter(r=>r.y>0).map(r=>`<tr${r.pause?' class="kpause"':""}><td>${r.y}.${r.pause?' <span class="small muted">bez vkladu</span>':""}</td><td>${y0+r.y}</td>${cols.map(c=>`<td>${kc(c[2]? c[2](r) : r[c[0]])}</td>`).join("")}</tr>`).join("")}</table></div></details>`;
}
const SAVE_SER=[{k:"v",n:"hodnota",c:"var(--accent)",fill:1,w:3},{k:"paid",n:"vloženo",c:"var(--navy2)",fill:1,dash:1}];
const SAVE_COLS=[["paid","Vloženo celkem"],["gain","Výnos",r=>r.v-r.paid],["v","Hodnota"]];

const stateDps=own=>own<500? 0 : Math.min(340, Math.round(Math.min(own,1700)/5));
// Novela „Lepší penzijko“ (sněmovní tisk 285, Sněmovna 9. 12. 2026, čeká na Senát, navržená účinnost 1. 4. 2027):
// do 30. narozenin 40 % z vkladu (strop vkladu 1 700 Kč → max. 680 Kč), do 18 let nárok už od 100 Kč, od 30 let beze změny.
const stateDpsNew=(own,age)=>{ const young=age!=null && age<30, minV=age!=null && age<18? 100 : 500; return own<minV? 0 : Math.round(Math.min(own,1700)*(young?0.4:0.2)); };
// důchodový věk podle reformy 2024 (orientačně): ročník do 1965 → 65, pak +1 měsíc za ročník, od 1989 → 67
function retireAge(by){ by=num(by); if(by<=1965) return {y:65,m:0}; const add=Math.min(24, by-1965); return {y:65+Math.floor(add/12), m:add%12}; }
function redDaily(d){ const [a,b,c]=PAR.nem.rh; return Math.min(d,a)*0.9 + Math.max(0,Math.min(d,b)-a)*0.6 + Math.max(0,Math.min(d,c)-b)*0.3; }
function redHour(x){ const [a,b,c]=PAR.nm.rh; return Math.min(x,a)*0.9 + Math.max(0,Math.min(x,b)-a)*0.6 + Math.max(0,Math.min(x,c)-b)*0.3; }
// zkratka: měsíční vklad, jednorázově, roky, výnos, poplatek
const fv=(monthly, lump, years, rate, fee)=>FIN.invest({pay:monthly, lump, years, rate, fee, feeL:fee}).end;

/* ---------- jednotlivé kalkulačky ---------- */
const C={
  invest(){
    const o={pay:V("i_m",2000), per:V("i_per","m"), lump:V("i_l",0), years:V("i_y",20), rate:V("i_r",8), fee:V("i_f",0), feeL:V("i_fl",0), pause:V("i_p",0), rateP:V("i_rp","")};
    const x=FIN.invest(o), yrs=num(o.years), k=x.k, dip=V("i_dip","ne")==="ano";
    const eff= x.fees>0.5? FIN.effRate(o, x.endSave) : null;
    const ded=dip? Math.min(PAR.dip.limit, num(o.pay)*k) : 0, back=ded*PAR.dip.tax/100, backT=back*yrs;
    const w=num(V("i_w","")), rw=V("i_rw","")===""? o.rate : V("i_rw",""), wd=w? FIN.payout(x.end, w, rw) : 0;
    return `<div class="grid g3">${inp("i_m","Pravidelný vklad (Kč)",2000)}${inp("i_per","Periodicita","m",{sel:PERS})}${inp("i_l","Jednorázově (Kč)",0)}${inp("i_y","Doba vkladů (let)",20)}${inp("i_r","Výnos (% ročně)",8)}${inp("i_f","Vstupní poplatek z pravidelných (%)",0)}${inp("i_fl","Vstupní poplatek z jednorázového (%)",0)}${inp("i_dip","Je to DIP (odpočet z daní)?","ne",{sel:[["ne","Ne"],["ano","Ano"]]})}</div>
      ${sub("Po skončení vkladů (nepovinné)")}
      <div class="grid g3">${inp("i_p","Období bez vkladů (let)",0)}${inp("i_rp","Výnos bez vkladů (%)","",{ph:"stejný: "+num(o.rate)})}${inp("i_w","Pak výběry po dobu (let)","",{ph:"nevybírat"})}${inp("i_rw","Výnos při výběrech (%)","",{ph:"stejný: "+num(o.rate)})}</div>
      ${res([["Hodnota na konci"+(num(o.pause)?" (po "+nf(num(o.pause))+" letech bez vkladů)":""),kc(x.end),1],
        num(o.pause)? ["Hodnota na konci vkladů",kc(x.endSave)] : null,
        ["Placeno celkem",kc(x.paid)],["Vstupní poplatky",kc(x.fees)],["Investováno",kc(x.invested)],["Výnos",kc(x.end-x.paid)],
        eff!=null? ["Skutečná výnosnost p.a. po poplatcích",pc(eff)] : null,
        dip? ["Odpočet ze základu daně",kc(ded)+" / rok"] : null, dip? ["Vráceno na dani",kc(back)+" / rok"] : null,
        dip? ["Celkem + vrácená daň",kc(x.end+backT),1] : null,
        w? [`Měsíční výběr po ${nf(w)} let`,kc(wd)+" / měs.",1] : null])}
      ${chart(x.rows, SAVE_SER, num(o.pause)? {mark:Math.ceil(yrs), markLabel:"konec vkladů"} : null)}
      ${yearTable(x.rows, SAVE_COLS)}
      ${note("Vklad na začátku každého období, investuje se částka po odečtení poplatku. Modelové výnosy: akciové fondy 8 %, realitní fond 7 %, DPS dynamická 6 %, konzervativní 4 % ročně."+(dip?" DIP: odpočet max. 48 000 Kč ročně, společný limit s DPS a životním pojištěním, daň 15 %. Vrácená daň se nepřičítá k investici, je to peníz navíc.":""))}`; },
  cil(){ const t=num(V("c_t",2000000)), y=num(V("c_y",30)), r=num(V("c_r",6)), have=num(V("c_h",0));
    const haveF=have*Math.pow(1+r/100,y), need=Math.max(0,t-haveF), m=FIN.needPay(need,y,r), x=FIN.invest({pay:m, years:y, rate:r, have});
    const ages=[10,20,30,40].map(yy=>[yy, FIN.needPay(t,yy,r)]);
    return `<div class="grid g3">${inp("c_t","Cílová částka (Kč)",2000000)}${inp("c_y","Za kolik let",30)}${inp("c_r","Výnos (% ročně)",6)}${inp("c_h","Už mám naspořeno (Kč)",0)}</div>
      ${res([["Potřebuješ odkládat",kc(m)+" / měs.",1],have? ["Naspořené vyroste na",kc(haveF)] : null,["Vložíš celkem",kc(m*Math.round(y*12)+have)],["Výnos udělá",kc(t-m*Math.round(y*12)-have)]])}
      ${chart(x.rows, SAVE_SER)}
      <table class="t" style="margin-top:10px"><tr><th>Když začneš</th><th>Měsíčně na ${nf(t)} Kč</th></tr>${ages.map(([a,b])=>`<tr><td>${a} let před cílem</td><td>${kc(b)}</td></tr>`).join("")}</table>
      ${yearTable(x.rows, SAVE_COLS, {closed:1})}
      ${note("Čím dřív začneš, tím víc práce udělá výnos. Vklad na začátku měsíce.")}`; },
  renta(){ const want=num(V("r_w",30000)), st=num(V("r_s",20000)), y=num(V("r_y",30)), pay=num(V("r_p",20)), inf=num(V("r_i",2)), r=num(V("r_r",6)), rp=num(V("r_rp",4)), have=num(V("r_h",0));
    const gap=Math.max(0,want-st), gapF=gap*Math.pow(1+inf/100,y), rr=FIN.prate(rp,12), n=pay*12, cap= rr? gapF*(1-Math.pow(1+rr,-n))/rr : gapF*n;
    const haveF=have*Math.pow(1+r/100,y), need=Math.max(0,cap-haveF), m=FIN.needPay(need,y,r), x=FIN.invest({pay:m, years:y, rate:r, have});
    return `<div class="grid g3">${inp("r_w","Chci v důchodu (Kč/měs., dnešní ceny)",30000)}${inp("r_s","Stát dá (Kč/měs.)",20000)}${inp("r_y","Do důchodu zbývá (let)",30)}${inp("r_p","Renta po dobu (let)",20)}${inp("r_i","Inflace (%)",2)}${inp("r_r","Výnos při spoření (%)",6)}${inp("r_rp","Výnos při výplatě (%)",4)}${inp("r_h","Kolik mám naspořeno (Kč)",0)}</div>
      ${res([["Chybí měsíčně (dnes)",kc(gap)],["Chybí měsíčně (v roce odchodu)",kc(gapF)],["Potřebný kapitál",kc(cap),1],have? ["Naspořené do důchodu vyroste na",kc(haveF)] : null,have? ["Zbývá naspořit",kc(need)] : null,["Odkládat měsíčně",kc(m),1]])}
      ${chart(x.rows, SAVE_SER)}
      ${yearTable(x.rows, SAVE_COLS, {closed:1})}
      ${note("Odhad státního důchodu spočítá kalkulačka Státní důchod. Naspořené peníze počítám se stejným výnosem jako spoření.")}`; },
  // only: "dps" nebo "dip" = výpočet jen pro jeden produkt (samostatné PDF), jinak obojí dohromady
  dps(only){ const A=only!=="dip", B=only!=="dps", oAll=num(V("d_o",1700)), dipAll=num(V("d_dip",0));
    const o=A? oAll : 0, e=A? num(V("d_e",0)) : 0, y=num(V("d_y",30)), r=V("d_r",6), dip=B? dipAll : 0, rd=V("d_rd",8), fd=V("d_df",0);
    const hv=A? V("d_h",0) : 0, hd=B? V("d_hd",0) : 0, pause=V("d_p",0), rP=V("d_rp","");
    const law=V("d_law","nove"), ageS=V("d_a",""), age=ageS===""? null : num(ageS), nw=law==="nove";
    // státní příspěvek: podle novely se mění v 18 a ve 30 letech (počítá se po celých letech)
    const dedA=Math.min(PAR.dip.limit, Math.max(0,oAll-1700)*12), dedB=Math.min(PAR.dip.limit-dedA, dipAll*12), ded=(A?dedA:0)+(B?dedB:0), tax=ded*PAR.dip.tax/100, taxT=tax*y;
    const ph=[]; if(nw && age!=null){ let t=0; for(const lim of [18,30,999]){ const len=Math.max(0, Math.min(y, lim-age)-t); if(len>0){ ph.push({len, st:stateDpsNew(o, age+t)}); t+=len; } } }
    else ph.push({len:y, st: nw? stateDpsNew(o,null) : stateDps(o)});
    for(let i=ph.length-1;i>0;i--) if(ph[i].st===ph[i-1].st){ ph[i-1].len+=ph[i].len; ph.splice(i,1); }
    let a=null, base=0, off=0;
    ph.forEach((f,i)=>{ const last=i===ph.length-1, x=FIN.invest({pay:o+e+f.st, years:f.len, rate:r, have: a? a.endSave : hv, pause: last? pause : 0, rateP:rP});
      const rows=a? x.rows.slice(1).map(z=>({y:z.y+off, pause:z.pause, paid:z.paid-a.endSave+base, v:z.v})) : x.rows;
      a={endSave:x.endSave, end:x.end, rows:(a? a.rows:[]).concat(rows)}; base=a.rows.filter(z=>!z.pause).slice(-1)[0].paid; off+=f.len; });
    const stT=ph.reduce((t,f)=>t+f.st*12*f.len,0), st1=ph[0].st, stYoung=ph.some(f=>f.st>340);
    let acc=0; const stTiles=ph.map((f,i)=>{ const from=age!=null? age+acc : null; acc+=f.len; return [ph.length>1? (i===0? `Státní příspěvek do ${age+acc} let` : `Státní příspěvek od ${from} let`) : "Státní příspěvek", kc(f.st)+" / měs.", f.st>340]; });
    const b=FIN.invest({pay:dip, years:y, rate:rd, fee:fd, have:hd, pause, rateP:rP});
    const rows=a.rows.map((x,i)=>({y:x.y, pause:x.pause, paid:x.paid+((b.rows[i]||b.rows[b.rows.length-1])||{}).paid, v:x.v+((b.rows[i]||b.rows[b.rows.length-1])||{}).v}));
    const pyS=V("d_w",""), py=Math.max(0,num(pyS)), prt=num(V("d_rw",0)), ann=v=>FIN.payout(v,py,prt), rA=py?ann(a.end):0, rB=py?ann(b.end):0; // renta: naspořené se vyplatí za zadaný počet let
    const own=(o+dip)*12*y, emp=e*12*y, had=num(hv)+num(hd), endAll=a.end+b.end, gain=endAll-own-emp-stT-had;
    return `${A?`${sub("Penzijko (DPS)")}<div class="grid g3">${inp("d_o","Vlastní vklad (Kč/měs.)",1700)}${inp("d_e","Zaměstnavatel (Kč/měs.)",0)}${inp("d_r","Výnos (% ročně)",6)}${inp("d_a","Věk při začátku spoření","",{ph:"např. 25"})}${inp("d_law","Pravidla státního příspěvku","nove",{sel:[["nove","Lepší penzijko (návrh, od 4/2027)"],["dnes","Současná (2026)"]]})}${inp("d_h","Už naspořeno (Kč)",0)}</div>
      ${nw && age==null?`<p class="small konly" style="margin:8px 0 0;color:var(--warn)">Zadej věk, ať kalkulačka pozná, jestli má nárok na vyšší příspěvek pro mladé do 30 let.</p>`:""}`:""}
      ${B?`${sub("DIP")}<div class="grid g3">${inp("d_dip","Vlastní vklad (Kč/měs.)",0)}${inp("d_rd","Výnos (% ročně)",8)}${inp("d_df","Vstupní poplatek (%)",0)}${inp("d_hd","Už naspořeno (Kč)",0)}</div>`:""}
      ${sub("Doba spoření")}<div class="grid g3">${inp("d_y","Doba vkladů (let)",30)}${inp("d_p","Pak období bez vkladů (let)",0)}${inp("d_rp","Výnos bez vkladů (%)","",{ph:"stejný"})}</div>
      ${sub("Renta z naspořeného (nepovinné)")}<div class="grid g3">${inp("d_w","Vyplácet po dobu (let)","",{ph:"např. 20"})}${inp("d_rw","Výnos při výplatě (% ročně)",0)}</div>
      ${sub("Výsledek")}
      ${res([["Na konci máš"+(only? "" : dip||num(hd)?" (DPS + DIP)":""),kc(endAll),1],[A?"Dostaneš navíc od státu":"Vrácená daň celkem",kc(stT+taxT),1],["Tvoje vklady celkem",kc(own),1],py?[`Měsíční renta po dobu ${nf(py)} ${py===1?"roku":"let"}`,kc(rA+rB),1]:null])}
      ${kbar([["Tvoje vklady",own,"var(--c)"],["Stát",stT,"var(--teal)"],["Zaměstnavatel",emp,"var(--blue)"],["Už naspořeno",had,"var(--muted)"],["Výnos",gain,"var(--amber)"]])}
      ${kgroups([
        ["Každý měsíc",[A?["Ty do DPS",kc(o)]:null,dip?["Ty do DIP",kc(dip)]:null,e?["Zaměstnavatel",kc(e)]:null,...(A?stTiles:[]).map(([l,v])=>[l,v.replace(" / měs.","")]),["Jde na spoření"+(ph.length>1?" (na začátku)":""),kc(o+dip+e+st1),"sum"]]],
        ["Z čeho se to složí za "+nf(y)+" let",[["Tvoje vklady",kc(own)],A?["Státní příspěvky",kc(stT)]:null,e?["Od zaměstnavatele",kc(emp)]:null,had?["Už naspořeno na začátku",kc(had)]:null,["Výnos"+(num(fd)&&dip?" po poplatku":""),kc(gain)],["Na konci",kc(endAll),"sum"]]],
        ded? ["Vrácená daň",[["Odpočet ze základu daně",kc(ded)+" / rok"],["Daň zpět každý rok",kc(tax)],["Vráceno za celou dobu",kc(taxT),"sum"]]] : null,
        py&&A&&B&&(dip||num(hd))? [`Renta po dobu ${nf(py)} ${py===1?"roku":"let"}`,[["Z DPS měsíčně",kc(rA)],["Z DIP měsíčně",kc(rB)],["Dohromady měsíčně",kc(rA+rB),"sum"]]] : null,
        only==="dip"? (taxT? ["Na konci",[["DIP",kc(b.end)],["Vrácená daň",kc(taxT)],["Celkem i s daní",kc(endAll+taxT),"sum"]]] : null) :
        dip||num(hd)? ["Na konci",[["DPS",kc(a.end)],["DIP",kc(b.end)],["Vrácená daň",kc(taxT)],["Celkem i s daní",kc(endAll+taxT),"sum"]]] : taxT? ["Na konci",[["DPS",kc(a.end)],["Vrácená daň",kc(taxT)],["Celkem i s daní",kc(endAll+taxT),"sum"]]] : null
      ])}
      ${chart(rows, SAVE_SER, num(pause)? {mark:Math.ceil(y), markLabel:"konec vkladů"} : null)}
      ${yearTable(rows, [["paid",A?"Vloženo vč. státu a zaměstn.":"Vloženo"],["gain","Výnos",r=>r.v-r.paid],["v",only? only.toUpperCase() : "DPS + DIP"]])}
      ${note((!A? "" : nw? "Lepší penzijko (novela schválená Sněmovnou 9. 12. 2026, čeká na Senát, navržená účinnost 1. 4. 2027): do 30. narozenin státní příspěvek 40 % z vkladu, nejvýše z 1 700 Kč (max. 680 Kč měsíčně). Do 18 let nárok už od vkladu 100 Kč, jinak od 500 Kč. Od 30 let beze změny: 20 %, max. 340 Kč. Kalkulačka počítá vyšší příspěvek po celých letech do 30. Novela dále ruší poplatek za zhodnocení a poplatek za správu omezuje na 0,5 % ročně. Do 36 let půjde po 10 letech spoření jednou vybrat až třetinu vlastních vkladů a jejich výnosu." : "Současná pravidla: státní příspěvek 20 % z vkladu od 500 Kč, max. 340 Kč (při vkladu 1 700 Kč).")+" Vklad na začátku měsíce. Odpočet: "+(only==="dip"?"vklad do DIP":only==="dps"?"vklad nad 1 700 Kč měsíčně":"vklad DPS nad 1 700 Kč měsíčně + DIP")+", dohromady za všechny produkty na stáří max. 48 000 Kč ročně, daň 15 %."+(only==="dip"&&dedB<dipAll*12?" Část limitu už využívá penzijko, proto se tady odpočet počítá jen ze zbytku.":"")+" Vrácená daň se nepřičítá k investici. Příspěvek zaměstnavatele do 50 000 Kč ročně je bez daně a odvodů (společný limit pro DPS, DIP a pojištění)."+(py?` Renta: naspořená částka rozdělená na ${nf(py*12)} stejných měsíčních výplat, při výplatě počítám výnos ${pr(prt)} % ročně, před zdaněním a v budoucích cenách.${A&&py<10?" U renty z DPS kratší než 10 let se z výnosů platí daň 15 %.":""}`:""))}`; },
  duchod(){ const by=num(V("p_b",1990)), g=num(V("p_g",45000)), yrs=V("p_y",""), kids=num(V("p_k",0));
    const ra=retireAge(by), auto=Math.max(0,ra.y-20), p=PLAN.pension({birthYear:by, retireAge:ra.y, gross:g, insYears:yrs, kids});
    const empty=!num(yrs);
    return `<div class="grid g3">${inp("p_b","Rok narození",1990)}${inp("p_g","Průměrná hrubá mzda (Kč/měs.)",45000)}${inp("p_y","Doba pojištění do důchodu (let)","",{ph:"nevím = "+auto+" let"})}${inp("p_k","Vychované děti",0)}</div>
      ${p?res([["Důchodový věk (orientačně)",`${ra.y} let${ra.m?" a "+ra.m+" měs.":""}`],["Odchod v roce",String(p.R)],["Doba pojištění ve výpočtu",nf(p.yrs)+" let"+(empty?" (odhad)":"")],["Základní výměra",kc(p.zv)],["Procentní výměra",kc(p.pv)],["Výchovné",kc(p.vy)],["Odhad důchodu (dnešní ceny)",kc(p.total),1],["Proti hrubé mzdě",Math.round(p.total/g*100)+" %"]]):"<p class='muted'>Vyplň hrubou mzdu.</p>"}
      ${note(`<b>Doba pojištění</b> jsou všechny roky, kdy se platí důchodové pojištění: zaměstnání, podnikání, ale i mateřská a rodičovská, evidence na úřadu práce nebo péče o blízkého. Studium po 18. roce se nepočítá. <span class="konly">Když pole necháš prázdné, počítám s prací od 20 let až do důchodového věku (${ra.y} − 20 = ${auto} let).</span> Přesný údaj ukáže Informativní osobní list důchodového pojištění na ePortálu ČSSZ.`)}
      ${note(`Vzorec ČSSZ s parametry ${PLAN.PENSION.year}: redukční hranice ${nf(PLAN.PENSION.rh1)} a ${nf(PLAN.PENSION.rh2)} Kč, 1. pásmo ${p?p.b1:99} %, 2. pásmo 26 %, ${p?String(p.pct).replace(".",","):"1,495"} % za rok pojištění. Důchodový věk podle reformy 2024 orientačně (ročníky do 1965 se mohou lišit, hlavně ženy s dětmi).`)}`; },
  predcasny(){ const by=num(V("e_b",1964)), g=num(V("e_g",45000)), yrs=num(V("e_y",42)), mo=Math.min(PAR.early.maxM,Math.max(1,Math.round(num(V("e_m",24))))), kids=num(V("e_k",0));
    const ra=retireAge(by), cont=PLAN.pension({birthYear:by, retireAge:ra.y, gross:g, insYears:yrs+mo/12, kids}), early=PLAN.pension({birthYear:by, retireAge:ra.y, gross:g, insYears:yrs, kids});
    if(!cont) return "<p class='muted'>Vyplň hrubou mzdu.</p>";
    const days=Math.round(mo*365.25/12), cyc=Math.ceil(days/90), half=yrs>=PAR.early.halfY, rate=half? PAR.early.half : PAR.early.pct;
    const cut=Math.round(early.vz*rate*cyc/100), pvE=Math.max(0,early.pv-cut), totE=early.zv+pvE+early.vy, loss=cont.total-totE, got=totE*mo, be=loss>0? got/loss : Infinity;
    const ok=yrs>=PAR.early.minY;
    return `<div class="grid g3">${inp("e_b","Rok narození",1964)}${inp("e_g","Průměrná hrubá mzda (Kč/měs.)",45000)}${inp("e_y","Doba pojištění v den odchodu (let)",42)}${inp("e_m","O kolik měsíců dřív (max. 36)",24)}${inp("e_k","Vychované děti",0)}</div>
      ${ok?"":`<p class="warnbox">Na předčasný důchod je potřeba aspoň <b>${PAR.early.minY} let</b> pojištění. S ${nf(yrs)} lety nárok nevzniká.</p>`}
      ${res([["Řádný důchodový věk",`${ra.y} let${ra.m?" a "+ra.m+" měs.":""}`],["Krácení",`${cyc} × ${pr(rate)} % výpočtového základu = ${pr(Math.round(rate*cyc*100)/100)} %`+(half?" (45+ let, poloviční)":"")],
        ["Důchod při práci do řádného věku",kc(cont.total)],["Předčasný důchod",kc(totE),1],["Méně každý měsíc",kc(loss),1],
        [`Dostaneš navíc za ${mo} měs. dřív`,kc(got)],["Kdy se to vyrovná",isFinite(be)?`po ${mlab(be)} od řádného věku (asi v ${ra.y+Math.floor((ra.m+be)/12)} letech)`:"–"]])}
      ${note(`Výpočet: ${mo} měsíců je asi ${days} dní, tedy ${cyc} započatých 90denních období. Každé krátí procentní výměru o ${pr(rate)} % výpočtového základu (${kc(early.vz)}). Krácení je <b>trvalé</b>. Řádný důchod počítá s tím, že bys ty měsíce pracoval a získal ${nf(mo/12)} roku pojištění navíc.`)}
      ${note(`<b>Na co upozornit:</b> do řádného věku se procentní výměra nevalorizuje, roste jen základní výměra, takže rozdíl je ve skutečnosti ještě větší. Do řádného věku se důchod nevyplácí v měsících, kdy pracuješ na smlouvu zakládající pojištění, a nejde ho pobírat s podporou v nezaměstnanosti. Pravidla ${PAR.year}: nejvýš 3 roky dříve, aspoň 40 let pojištění, při 45 letech poloviční krácení. Důchodový věk ročníků do 1965 počítám orientačně jako 65 let, skutečný může být o pár měsíců nižší (hlavně u žen s dětmi), ověř ho na ePortálu ČSSZ. Orientační odhad, přesně spočítá ČSSZ.`)}`; },
  predduchod(){ const by=num(V("q_b",1970)), g=num(V("q_g",45000)), L=Math.min(PAR.pre.maxY,Math.max(PAR.pre.minY,num(V("q_l",3)))), have=num(V("q_h",150000)), pay=num(V("q_p",1700)), r=num(V("q_r",4)), rp=num(V("q_rp",2));
    const ra=retireAge(by), startAge=ra.y+ra.m/12-L, yNow=new Date().getFullYear(), toStart=Math.max(0, by+startAge-yNow);
    const st=stateDps(pay), cap=FIN.invest({pay:pay+st, per:"m", years:toStart, rate:r, have}).end, n=Math.round(L*12);
    const mPay=FIN.payout(cap, L, rp), need=PAR.pre.min*n, ok=mPay>=PAR.pre.min;
    const gap=Math.max(0, need-cap), extra=gap>0 && toStart>0? FIN.needPay(gap, toStart, r) : 0;
    const p=PLAN.pension({birthYear:by, retireAge:ra.y, gross:g, insYears:Math.max(0,ra.y-20), kids:0}), lostPv=p? Math.round(p.vz*p.pct/100*L) : 0;
    return `<div class="grid g3">${inp("q_b","Rok narození",1970)}${inp("q_l","Kolik let před důchodem (2–5)",3)}${inp("q_h","V DPS mám dnes (Kč)",150000)}${inp("q_p","Měsíční vklad do DPS (Kč)",1700)}${inp("q_r","Výnos do předdůchodu (% ročně)",4)}${inp("q_rp","Výnos během výplaty (% ročně)",2)}${inp("q_g","Hrubá mzda (Kč/měs.)",45000)}</div>
      ${res([["Řádný důchodový věk",`${ra.y} let${ra.m?" a "+ra.m+" měs.":""}`],["Předdůchod od",`${Math.floor(startAge)} let${Math.round((startAge%1)*12)?" a "+Math.round((startAge%1)*12)+" měs.":""} (za ${nf(Math.round(toStart*10)/10)} let)`],
        [`Naspoříš (vč. státního příspěvku ${kc(st)}/měs.)`,kc(cap)],["Předdůchod měsíčně",kc(mPay),1],["Minimum zákona",kc(PAR.pre.min)+" / měs."],
        ["Potřeba na "+L+" "+(L<5?"roky":"let")+" minima",kc(need)],ok? ["Splníš minimum","ano ✓",1] : ["Chybí",kc(gap),1], !ok&&extra? ["Na minimum přidej k vkladu",kc(extra)+" / měs."] : null,
        lostPv? ["Pokud v předdůchodu nepracuješ, důchod nižší asi o",kc(lostPv)+" / měs."] : null])}
      ${note(`<b>Výhody:</b> starobní důchod se nekrátí, za předdůchodce platí zdravotní pojištění stát, můžeš si přivydělat bez omezení. Doba předdůchodu se ve výpočtu důchodu vyloučí, ale <b>nepřibývají roky pojištění</b>: pokud nepracuješ, přijdeš asi o ${pr(p?Math.round(p.pct*1000)/1000:1.495)} % výpočtového základu za každý rok, tady ${kc(lostPv)} měsíčně.`)}
      ${note(`Pravidla ${PAR.year}: výplata nejdřív 5 let před důchodovým věkem, nejméně 2 roky, měsíční splátka aspoň 30 % průměrné mzdy (orientačně ${kc(PAR.pre.min)}), smlouva aspoň 5 let (u novějších smluv možná 10 let, ověř u penzijní společnosti). Jen z DPS, transformovaný fond je potřeba převést. Výplata se počítá jako rovnoměrné čerpání s výnosem ${pr(rp)} %. Orientační odhad.`)}`; },
  invalid(){ const age=num(V("v_a",35)), g=num(V("v_g",45000)), yrs=num(V("v_y",13)), deg=num(V("v_d",3)), by=new Date().getFullYear()-age;
    const ra=retireAge(by), dop=Math.max(0, ra.y+ra.m/12-age), total=yrs+dop;
    const vz=Math.min(g,PLAN.PENSION.rh1)*0.99 + Math.max(0,Math.min(g,PLAN.PENSION.rh2)-PLAN.PENSION.rh1)*0.26;
    const pv=vz*PAR.inv.pct[deg]/100*total, tot=PLAN.PENSION.zv+pv;
    return `<div class="grid g3">${inp("v_a","Věk dnes",35)}${inp("v_g","Průměrná hrubá mzda (Kč/měs.)",45000)}${inp("v_y","Odpracované roky (pojištění)",13)}${inp("v_d","Stupeň invalidity","3",{sel:[[1,"I. stupeň"],[2,"II. stupeň"],[3,"III. stupeň"]]})}</div>
      ${res([["Započtená doba",nf(total)+" let"],["Základní výměra",kc(PLAN.PENSION.zv)],["Procentní výměra",kc(pv)],["Odhad invalidního důchodu",kc(tot),1],["Proti hrubé mzdě",Math.round(tot/g*100)+" %"]])}
      ${note("Orientační odhad: procentní výměra 0,5 / 0,75 / 1,5 % výpočtového základu za rok pojištění (I. / II. / III. stupeň), včetně dopočtené doby do důchodového věku. Neověřil jsem, zda se na invalidní důchod uplatní snížené 1. pásmo z reformy 2024. Přesný výpočet: ČSSZ.")}`; },
  nemoc(){ const g=num(V("n_g",45000)), net=num(V("n_n",35000));
    const day=g*12/365, rd=redDaily(day), nd=[0,1,2].map(i=>rd*PAR.nem.pct[i]/100);
    const hr=g/PAR.nm.hoursMonth, nmh=redHour(hr)*0.6, nm14=nmh*80;
    const m1=nm14+nd[0]*16, gap1=Math.max(0,net-m1), m2=nd[1]*30, m3=nd[2]*30;
    return `<div class="grid g3">${inp("n_g","Hrubá mzda (Kč/měs.)",45000)}${inp("n_n","Čistý příjem (Kč/měs.)",35000)}</div>
      <table class="t" style="margin-top:10px"><tr><th>Období</th><th>Dávka</th><th>Za měsíc</th></tr>
      <tr><td>1.–14. den (náhrada mzdy od zaměstnavatele)</td><td>${kc(nmh)}/hod.</td><td rowspan="2">${kc(m1)}<br><span class="small" style="color:var(--danger)">chybí ${kc(gap1)}</span></td></tr>
      <tr><td>15.–30. den (nemocenské 60 %)</td><td>${kc(nd[0])}/den</td></tr>
      <tr><td>31.–60. den (66 %)</td><td>${kc(nd[1])}/den</td><td>${kc(m2)} <span class="small" style="color:var(--danger)">chybí ${kc(Math.max(0,net-m2))}</span></td></tr>
      <tr><td>od 61. dne (72 %)</td><td>${kc(nd[2])}/den</td><td>${kc(m3)} <span class="small" style="color:var(--danger)">chybí ${kc(Math.max(0,net-m3))}</span></td></tr></table>
      ${res([["Doporučené denní odškodné z pojištění",kc(Math.max(0,net-m2)/30)+" / den",1]])}
      ${note(`Parametry ${PAR.year}: redukční hranice denního základu ${PAR.nem.rh.map(nf).join(" / ")} Kč (90 / 60 / 30 %), náhrada mzdy 60 % redukovaného hodinového výdělku (hranice ${PAR.nm.rh.map(x=>String(x).replace(".",",")).join(" / ")} Kč). Náhrada za 10 pracovních dní po 8 hodinách, výdělek z ${nf(PAR.nm.hoursMonth)} hodin měsíčně. OSVČ náhradu mzdy nedostávají a nemocenské jen při dobrovolném pojištění.`)}`; },
  nezam(){ const net=num(V("u_n",35000)), age=num(V("u_a",30));
    const t= age<52? PAR.unemp.tiers.a : age<=57? PAR.unemp.tiers.b : PAR.unemp.tiers.c, ms=t.map(p=>Math.min(PAR.unemp.max, net*p/100)), sum=ms.reduce((a,b)=>a+b,0);
    return `<div class="grid g3">${inp("u_n","Průměrný čistý příjem (Kč/měs.)",35000)}${inp("u_a","Věk",30)}</div>
      <table class="t" style="margin-top:10px"><tr><th>Měsíc</th><th>%</th><th>Podpora</th><th>Chybí do příjmu</th></tr>${ms.map((m,i)=>`<tr><td>${i+1}.</td><td>${t[i]} %</td><td>${kc(m)}</td><td style="color:var(--danger)">${kc(Math.max(0,net-m))}</td></tr>`).join("")}</table>
      ${res([["Podpora celkem",kc(sum),1],["Délka",t.length+" měsíců"]])}
      ${note(`Od 1. 1. 2026: 80 % čistého výdělku v prvních měsících, pak 50 % a 40 %. Maximum ${kc(PAR.unemp.max)} měsíčně. Do 52 let 5 měsíců, 52–57 let 8 měsíců, nad 57 let 11 měsíců. Podmínka: aspoň 12 měsíců pojištění za poslední 2 roky. Zdroj: MPSV.`)}`; },
  hypo(){ const P=num(V("h_p",4000000)), r=num(V("h_r",4.9)), y=num(V("h_y",30)), x=num(V("h_x",0));
    const L=FIN.loan(P,r,y), L2=x? FIN.loan(P,r+x,y) : null, first=L.rows[0]||{interest:0,principal:0};
    const half=L.rows.find(z=>z.balance<=P/2);
    const rows=[{y:0,balance:P,intTotal:0}].concat(L.rows);
    return `<div class="grid g3">${inp("h_p","Výše úvěru (Kč)",4000000)}${inp("h_r","Úrok (% ročně)",4.9)}${inp("h_y","Splatnost (let)",30)}${inp("h_x","Test: úrok vyšší o (p. b.)",0)}</div>
      ${res([["Měsíční splátka",kc(L.pay),1],["Zaplatíš celkem",kc(L.total)],["Z toho úroky",kc(L.interest)],["Úroky v 1. roce",kc(first.interest)],["Jistina splacená v 1. roce",kc(first.principal)],half? ["Polovinu dluhu splatíš",`po ${half.y} letech`] : null]
        .concat(L2?[["Splátka při úroku "+String(r+x).replace(".",",")+" %",kc(L2.pay)],["Rozdíl",kc(L2.pay-L.pay)+" / měs."],["Úroky navíc celkem",kc(L2.interest-L.interest)]]:[]))}
      ${chart(rows, [{k:"balance",n:"zbývá splatit",c:"var(--navy2)",fill:1,w:3},{k:"intTotal",n:"zaplacené úroky celkem",c:"var(--danger)",dash:1}])}
      ${yearTable(L.rows, [["interest","Úroky za rok"],["principal","Splaceno z jistiny"],["balance","Zbývá dluh"]], {closed:1})}
      ${note(`Proč jsou úroky tak vysoké: úrok ${String(r).replace(".",",")} % ročně se platí z dluhu, který ještě zbývá. Na začátku dlužíš skoro celou částku, a tak jde většina splátky na úrok (v 1. roce ${Math.round(first.interest/(L.pay*12||1)*100)} %). Za ${nf(y)} let tak úroky dají dohromady ${kc(L.interest)}. Výpočet je správně, stejně počítá banka. Úroky sníží kratší splatnost, mimořádné splátky (obvykle bez poplatku při konci fixace) nebo nižší úrok.`)}
      ${note("Anuitní splátka, úrok po celou dobu stejný (ve skutečnosti se mění s každou fixací). ČNB doporučuje bankám zvýšenou obezřetnost, když splátky všech úvěrů přesáhnou 40 % čistého příjmu. Jestli úvěr projde, ukáže záložka Bonita.")}`; },
  // Bonita podle pravidel ČNB (obecně, ne podle konkrétní banky)
  hypo4(){ const B=PAR.bon, Z=PAR.zm, P=num(V("h_p",4000000)), r=num(V("h_r",4.9)), y=num(V("h_y",30)), v=num(V("b_v",5000000)), inv=V("b_u","vl")==="inv", age=num(V("b_a",30));
    const I=num(V("b_i",60000)), s=num(V("b_s",0)), d=num(V("b_d",0)), e=num(V("b_e",15000)), ad=Math.max(1,Math.round(num(V("b_ad",1)))), kids=[0,1,2].map(i=>Math.max(0,Math.round(num(V("b_k"+i,0)))));
    const form=`${sub("Úvěr a nemovitost")}<div class="grid g3">${inp("h_p","Výše úvěru (Kč)",4000000)}${inp("h_r","Úrok (% ročně)",4.9)}${inp("h_y","Splatnost (let)",30)}${inp("b_v","Hodnota nemovitosti (Kč)",5000000)}${inp("b_u","Účel","vl",{sel:[["vl","Vlastní bydlení"],["inv","Investice (pronájem, 3. a další)"]]})}${inp("b_a","Věk žadatele (u páru mladší)",30)}</div>
      ${sub("Domácnost")}<div class="grid g3">${inp("b_i","Čistý příjem všech žadatelů (Kč/měs.)",60000)}${inp("b_e","Běžné výdaje bez splátek (Kč/měs.)",15000)}${inp("b_s","Splátky ostatních úvěrů (Kč/měs.)",0)}${inp("b_d","Ostatní dluhy celkem (Kč)",0)}${inp("b_ad","Dospělí v domácnosti",1)}${inp("b_k0","Děti do 6 let",0)}${inp("b_k1","Děti 6–15 let",0)}${inp("b_k2","Děti 15–26 let (studující)",0)}</div>`;
    if(!(I>0 && v>0 && P>0 && y>0)) return form+`<p class="muted" style="margin-top:12px">Vyplň výši úvěru, splatnost, hodnotu nemovitosti a příjem.</p>`;
    const nk=kids.reduce((a,b)=>a+b,0), zm=(ad+nk===1? Z.single : Z.first+(ad-1)*Z.next)+kids.reduce((a,k,i)=>a+k*Z.kids[i],0), ex=Math.max(e,zm);
    const lLtv=inv? B.inv.ltv : age>0&&age<B.young? B.ltvY : B.ltv, lDti=inv? B.inv.dti : B.dti, q=B.dsti/100, rS=r+B.stress;
    const pay=FIN.annuity(P,r,y*12), payS=FIN.annuity(P,rS,y*12), f=FIN.annuity(1,rS,y*12);
    const ltv=P/v*100, dti=(P+d)/(I*12), dsti=(pay+s)/I*100, dstiS=(payS+s)/I*100, left=I-ex-s-pay, leftS=I-ex-s-payS;
    // nejvyšší úvěr, který splní všechny hranice; DSTI a rozpočet rozhoduje vyšší sazba
    const caps=[["LTV",v*lLtv/100],["DTI",lDti*12*I-d],["DSTI při vyšším úroku",(I*q-s)/f],["rozpočet domácnosti",(I-ex-s)/f]].map(c=>[c[0],Math.max(0,c[1])]).sort((a,b)=>a[1]-b[1]);
    const max=Math.floor(caps[0][1]/10000)*10000, needI=Math.max((payS+s)/q, (P+d)/(lDti*12), payS+s+ex);
    const eps=1e-6, ok={ltv:ltv<=lLtv+eps, dti:dti<=lDti+eps, dsti:dsti<=B.dsti+eps, dstiS:dstiS<=B.dsti+eps, y:y<=B.maxY, left:left>=0, leftS:leftS>=0};
    const lv= !ok.ltv||!ok.left? 2 : Object.values(ok).every(Boolean)? 0 : 1;
    const over=[!ok.dti?"DTI":"",!ok.dsti?"DSTI":!ok.dstiS?"DSTI při vyšším úroku":"",!ok.y?"splatnost":"",!ok.leftS?"rozpočet při vyšším úroku":""].filter(Boolean).join(", ");
    const verdict=lv===2? ["Takhle to nevychází", !ok.ltv? `Úvěr je ${pc(Math.round(ltv*10)/10)} hodnoty nemovitosti, hranice je ${lLtv} %. Potřebuješ ${kc(P-v*lLtv/100)} vlastních peněz navíc nebo další zástavu.` : `Po splátkách a výdajích chybí ${kc(-left)} měsíčně.`]
      : lv===1? ["Hraniční", `Nad doporučenou hranicí: ${over}. Banka bude žádost posuzovat přísněji a může ji zamítnout.`] : ["Podle pravidel ČNB vychází", "Všechny ukazatele jsou v mezích. Konečné slovo má banka."];
    const one=n=>(Math.round(n*10)/10).toLocaleString("cs-CZ"), tr=(n,x,l,o,bad)=>`<tr><td>${n}</td><td><b>${x}</b></td><td>${l}</td><td><span class="kst ${o?"ok":"bad"}">${o?"v mezích":bad||"nad hranicí"}</span></td></tr>`;
    return `${form}${sub("Výsledek")}
      <div class="kverd v${lv}"><b>${verdict[0]}</b><span>${verdict[1]}</span></div>
      ${res([["Měsíční splátka",kc(pay),1],["Nejvyšší úvěr v mezích",kc(max),1],["Příjem potřebný na tento úvěr",kc(Math.ceil(needI/100)*100),1]])}
      <table class="t kbon"><tr><th>Ukazatel</th><th>Vychází</th><th>Hranice</th><th>Výsledek</th></tr>
      ${tr("<b>LTV</b> · úvěr k hodnotě nemovitosti",one(ltv)+" %",lLtv+" %",ok.ltv)}
      ${tr("<b>DTI</b> · dluhy k ročnímu příjmu",one(dti)+"×",lDti+"×",ok.dti)}
      ${tr("<b>DSTI</b> · splátky k příjmu",one(dsti)+" %",B.dsti+" %",ok.dsti)}
      ${tr(`<b>DSTI při úroku ${one(rS)} %</b>`,one(dstiS)+" %",B.dsti+" %",ok.dstiS)}
      ${tr("<b>Splatnost</b>",nf(y)+" let","30 let",ok.y)}</table>
      ${kgroups([
        ["Rozpočet při úroku "+one(r)+" %",[["Čistý příjem",kc(I)],["Výdaje domácnosti","− "+kc(ex)],s?["Ostatní splátky","− "+kc(s)]:null,["Splátka hypotéky","− "+kc(pay)],["Zbude měsíčně",kc(left),"sum"+(left<0?" neg":"")]]],
        ["Zátěžový test: úrok "+one(rS)+" %",[["Čistý příjem",kc(I)],["Výdaje domácnosti","− "+kc(ex)],s?["Ostatní splátky","− "+kc(s)]:null,["Splátka hypotéky","− "+kc(payS)],["Zbude měsíčně",kc(leftS),"sum"+(leftS<0?" neg":"")]]]
      ])}
      ${note(`Nejvyšší úvěr omezuje <b>${caps[0][0]}</b>. `+(e<zm? `Zadané výdaje jsou pod životním minimem domácnosti, počítám proto s ním (${kc(zm)}).` : `Životní minimum domácnosti je ${kc(zm)}, počítám s vyššími zadanými výdaji.`)+(age>0 && age+y>67? ` Na konci splácení bude žadateli ${nf(age+y)} let. Splatnost nemá přesáhnout dobu, kdy bude mít příjem z práce, banka ji může zkrátit.`:"")+(d>0&&!s?" Máš zadané dluhy, ale žádné splátky, doplň je.":s>0&&!d?" Máš zadané splátky, ale žádné dluhy, doplň je kvůli DTI.":""))}
      ${note(inv? "Investiční úvěr (pronájem, třetí a další nemovitost): ČNB od 1. 4. 2026 doporučuje LTV nejvýš 70 % a DTI nejvýš 7. Závazný strop LTV je 80 %." : "Závazný je jen strop LTV: 80 %, při věku do 36 let a vlastním bydlení 90 %. Banka smí strop překročit u 5 % objemu nových úvěrů.")}
      ${note("DTI a DSTI teď závazné nejsou. ČNB ale bankám doporučuje být velmi obezřetné nad DTI 8 a nad DSTI 40 %, a to i při úroku o 2 p. b. vyšším. Zákon 257/2016 Sb. bance ukládá posoudit, jestli klient zvládne splácet. Do ostatních dluhů patří i nevyčerpané úvěry, banky obvykle počítají i limity karet a kontokorentů. Příjem z podnikání, provizí a pronájmu si každá banka upravuje podle sebe. Pravidla ČNB ke dni 25. 11. 2026.")}`; },
  // Rozjetá hypotéka: kolik zbývá, kdy splatím, refixace, mimořádná splátka
  hypo2(){ const P=num(V("h2_p",4000000)), r=num(V("h2_r",4.9)), y=num(V("h2_y",30)), done=num(V("h2_d",10)), bal=V("h2_b",""), r2s=V("h2_r2",""), E=num(V("h2_e",0)), mode=V("h2_m","doba");
    const k=Math.round(done*12), n=Math.round(y*12), left=Math.max(0,n-k), S=FIN.loanBalance(P,r,y,k), B=num(bal)||S.balance, r2=r2s===""? r : num(r2s);
    const pay=left? FIN.annuity(B,r2,left) : 0, base=FIN.loanRun(B,r2,pay);
    const B2=Math.max(0,B-E), pay2= E? (mode==="doba"? pay : FIN.annuity(B2,r2,left)) : pay, after=E? FIN.loanRun(B2,r2,pay2) : null;
    const cur=after||base, past=FIN.loan(P,r,y).rows.filter(z=>z.y<done);
    const rows=[{y:0,balance:P}].concat(past.map(z=>({y:z.y,balance:z.balance}))).concat([{y:done,balance:B2}]).concat(cur.rows.map(z=>({y:done+z.y,balance:z.balance})));
    return `${sub("Původní hypotéka")}<div class="grid g3">${inp("h2_p","Původní výše úvěru (Kč)",4000000)}${inp("h2_r","Úrok (% ročně)",4.9)}${inp("h2_y","Původní splatnost (let)",30)}${inp("h2_d","Splácím už (let)",10)}${inp("h2_b","Zůstatek podle banky (Kč)","",{ph:"dopočítám: "+nf(S.balance)})}</div>
      ${sub("Co dál (nepovinné)")}<div class="grid g3">${inp("h2_r2","Nový úrok po refixaci (%)","",{ph:"stejný: "+pr(r)})}${inp("h2_e","Mimořádná splátka teď (Kč)",0)}${inp("h2_m","Po mimořádné splátce","doba",{sel:[["doba","zkrátit dobu splácení"],["splatka","snížit splátku"]]})}</div>
      ${res([["Zbývá dluh",kc(B),1],["Splaceno z jistiny",kc(Math.max(0,P-B))],num(bal)? null : ["Zaplacené úroky dosud",kc(S.interest)],["Měsíční splátka"+(r2s===""?"":" po refixaci"),kc(pay)+(Math.abs(pay-S.pay)>1?` (dosud ${kc(S.pay)})`:"")],
        ["Splatíš za",mlab(base.months)+" ("+whenM(base.months)+")",1],["Zbývající úroky",kc(base.interest)]]
        .concat(E?[["Po mimořádné splátce dluh",kc(B2)],mode==="doba"?["Splatíš za",mlab(after.months)+" ("+whenM(after.months)+")",1]:["Nová splátka",kc(pay2),1],["Ušetříš na úrocích",kc(base.interest-after.interest),1],mode==="doba"?["Dřív o",mlab(base.months-after.months)]:["Splátka nižší o",kc(pay-pay2)+" / měs."]]:[]))}
      ${chart(rows,[{k:"balance",n:"zbývá splatit",c:"var(--navy2)",fill:1,w:3}],{mark:done,markLabel:"dnes",xlabel:"roky od začátku hypotéky"})}
      ${yearTable(cur.rows, [["interest","Úroky za rok"],["principal","Splaceno z jistiny"],["balance","Zbývá dluh"]], {title:"Splácení od dneška po letech"})}
      ${note("Zůstatek dopočítám z původního úvěru, jako by byl úrok celou dobu stejný. Po refixacích se liší, proto je přesnější zadat zůstatek z výpisu nebo internetového bankovnictví. Při refixaci banka obvykle nechá zbývající dobu a přepočítá splátku. Mimořádnou splátku bez poplatku jde udělat hlavně ke konci fixace, jinak podle smlouvy a zákona o spotřebitelském úvěru (banka smí účtovat jen skutečné náklady).")}`; },
  // Hypotéka + investice: mimořádné splátky, nebo investovat a splatit najednou?
  hypo3(){ const B=num(V("h3_b",3000000)), r=num(V("h3_r",4.9)), yl=num(V("h3_y",20)), X=num(V("h3_x",3000)), R=num(V("h3_i",8)), fee=num(V("h3_f",0));
    const n=Math.round(yl*12), pay=FIN.annuity(B,r,n), i=r/100/12, rm=FIN.prate(R,12), net=v=>v/(1+fee/100);
    const sim=kind=>{ let b=B, inv=0, intT=0, off=null, free=0; const rows=[{y:0,b:B,inv:0}];
      for(let m=1;m<=n;m++){
        let dep=0;
        if(b>0){ const it=b*i; intT+=it; const p= kind==="extra"? pay+X : pay; if(p-it>=b){ dep+=p-it-b; b=0; off=m; } else b-=p-it; if(kind!=="extra") dep+=X; }
        else { dep=X; free+=pay; }
        inv=(inv+net(dep))*(1+rm);
        if(kind==="invest"&&b>0&&inv>=b){ inv-=b; b=0; off=m; }
        if(m%12===0||m===n) rows.push({y:Math.ceil(m/12), b, inv});
      } return {off:off||n, interest:intT, end:inv, free, total:inv+free, rows}; };
    const A=sim("normal"), Bx=sim("extra"), Cx=sim("invest");
    const vars=[["Mimořádné splátky",Bx],["Investovat a splatit najednou",Cx],["Investovat, hypotéku splácet dál",A]].sort((a,b)=>b[1].total-a[1].total);
    const rows=A.rows.map((z,j)=>({y:z.y, bE:Bx.rows[j].b, bI:Cx.rows[j].b, inv:Cx.rows[j].inv}));
    const line=(nm,x)=>`<tr><td><b>${nm}</b></td><td>${mlab(x.off)}<br><span class="small muted">${whenM(x.off)}</span></td><td>${kc(x.interest)}</td><td>${kc(x.end)}</td><td>${kc(x.free)}</td><td><b>${kc(x.total)}</b></td></tr>`;
    return `<div class="grid g3">${inp("h3_b","Zbývá dluh (Kč)",3000000)}${inp("h3_r","Úrok hypotéky (%)",4.9)}${inp("h3_y","Zbývá splácet (let)",20)}${inp("h3_x","Navíc měsíčně (Kč)",3000)}${inp("h3_i","Výnos investice (% ročně)",8)}${inp("h3_f","Vstupní poplatek investice (%)",0)}</div>
      ${res([["Měsíční splátka hypotéky",kc(pay)],["Investuješ / splácíš navíc",kc(X)+" / měs."],["Nejlépe vychází",vars[0][0],1],["Náskok proti nejslabší variantě",kc(vars[0][1].total-vars[2][1].total)]])}
      <div style="overflow-x:auto"><table class="t" style="margin-top:12px"><tr><th>Varianta</th><th>Hypotéka splacena za</th><th>Zaplacené úroky</th><th>Investice za ${nf(yl)} let</th><th>Ušetřené splátky</th><th>Celkem</th></tr>
      ${line("Mimořádné splátky",Bx)}${line("Investovat a splatit najednou",Cx)}${line("Investovat, hypotéku splácet dál",A)}</table></div>
      <ul class="small" style="margin:8px 0 0;padding-left:18px"><li><b>Mimořádné splátky:</b> ${kc(X)} měsíčně navíc do hypotéky. Po splacení se dál investuje jen ${kc(X)} měsíčně, splátka ${kc(pay)} zůstane tobě.</li><li><b>Investovat a splatit najednou:</b> ${kc(X)} měsíčně do investice. Jakmile investice dorovná dluh, hypotéka se jednorázově splatí a dál se investuje jen ${kc(X)} měsíčně, splátka ${kc(pay)} zůstane tobě.</li><li><b>Investovat, hypotéku splácet dál:</b> Hypotéka běží do konce, ${kc(X)} měsíčně se investuje.</li></ul>
      ${chart(rows,[{k:"bE",n:"dluh při mimořádných splátkách",c:"var(--danger)",w:2.5},{k:"bI",n:"dluh při investování",c:"var(--navy2)",dash:1},{k:"inv",n:"investice (splatit najednou)",c:"var(--accent)",fill:1,w:3}])}
      ${note(`Po splacení hypotéky se investuje jen ${kc(X)} měsíčně. Ušetřené splátky (${kc(pay)} za každý měsíc po splacení) se nikam neinvestují, jen se sečtou. Celkem = hodnota investice + ušetřené splátky na konci původní doby, kdy už žádná varianta nemá dluh. Investice vychází lépe, když je její výnos po poplatcích vyšší než úrok hypotéky. Výnos ale není zaručený a hodnota investice kolísá. Mimořádná splátka má jistý „výnos“ ve výši úroku hypotéky.`)}
      ${note("Pozor: jednorázové splacení a mimořádné splátky jdou bez poplatku hlavně ke konci fixace, jinak podle smlouvy (banka smí účtovat jen skutečné náklady). Zisk z podílových fondů je při držbě nad 3 roky osvobozený od daně (časový test). Výpočet nezahrnuje daně, inflaci ani změnu úroku při refixaci.")}`; }
};

/* ---------- porovnání dvou pojistek ---------- */
// řádky: {k, n, u (vlastní riziko), a, b (stará, nová), pa, pb (progrese), note}
const zList=()=>vals.z_l||(vals.z_l=PLAN.RISKSTD.map(k=>({k})));
const zRows=()=>zList().map(x=>{ const d=PLAN.RISKDEF[x.k]||{}; return {k:x.k, own:!PLAN.RISKDEF[x.k], n:d.n||x.n||"", u:d.u||x.u||"Kč", a:num(x.a), b:num(x.b), pa:x.k==="tn"?num(x.pa):0, pb:x.k==="tn"?num(x.pb):0, note:x.note||""}; });
C.pojist=print=>{ const L=zRows(), raw=zList(), hi=V("z_hi","ano")==="ano", pa=num(V("z_pa","")), pb=num(V("z_pb","")), na=V("z_na","")||"Stará", nb=V("z_nb","")||"Nová";
  const F=L.filter(r=>r.a||r.b), D=F.map(FPG.diff), up=D.filter(d=>d.d>0).length, dn=D.filter(d=>d.d<0).length, pd=pb-pa;
  const tiles=F.length? res([["Nová kryje víc",`${up} z ${F.length}`,1],["Nová kryje míň",`${dn} z ${F.length}`,1],pa&&pb?["Rozdíl v platbě",pd?(pd>0?"+":"−")+kc(Math.abs(pd))+" / měs.":"stejná",1]:null]) : "";
  const foot=note(`${dn&&!print?"<b>Pozor, v některých rizicích je nová smlouva horší.</b> ":""}Částky v Kč.${FPG.progNote(F)} Porovnání ukazuje jen částky a cenu. Rozhoduje i rozsah krytí, výluky, čekací doby a zdravotní stav. Stará smlouva se ruší až ve chvíli, kdy platí nová.`);
  if(print) return `${FPG.compare(F.map(r=>Object.assign({},r,{n:r.n||"Další riziko"})),{la:na, lb:nb, hi, pay:[pa,pb]})}${tiles}${foot}`;
  const left=Object.keys(PLAN.RISKDEF).filter(k=>!L.some(r=>r.k===k)), win=(r,k)=>hi&&FPG.diff(r).win===k?" win":"";
  const cell=(r,i,k,l)=>`<div class="zc${win(r,k)}" data-l="${l}"><input data-k="z.${i}.${k}" inputmode="decimal" value="${h(raw[i][k]||"")}" placeholder="–" aria-label="${h(l+": "+r.n)}">${r.k==="tn"?`<select data-k="z.${i}.p${k}" aria-label="${l}: progrese">${FPG.PROG.map(([v,t])=>`<option value="${v}" ${String(raw[i]["p"+k]||"")===v?"selected":""}>${t}</option>`).join("")}</select>`:""}</div>`;
  const pw=hi&&pa&&pb&&pa!==pb? (pa<pb?"a":"b") : "";
  return `<div class="grid g3">${inp("z_na","Stará pojistka","",{txt:1,ph:"např. pojišťovna"})}${inp("z_nb","Nová pojistka","",{txt:1,ph:"např. pojišťovna"})}${inp("z_hi","Zvýraznit výhodnější částku","ano",{sel:[["ano","Ano"],["ne","Ne"]]})}</div>
    <div class="ztab"><div class="zr zh"><span>Riziko</span><span>Stará</span><span>Nová</span><span>Rozdíl</span><span>Poznámka</span><span></span></div>
    <div id="zList">${L.map((r,i)=>{ const x=FPG.diff(r); return `<div class="zr" data-zk="${h(r.k)}"><div class="zn"><span class="nogrip" aria-hidden="true">${ic("grip")}</span>${r.own?`<span class="zown"><input data-k="z.${i}.n" value="${h(r.n)}" placeholder="Název rizika" aria-label="Název rizika"><select data-k="z.${i}.u" aria-label="Jednotka">${PLAN.UNITS.map(u=>`<option ${u===r.u?"selected":""}>${u}</option>`).join("")}</select></span>`:`<span>${r.n} <span class="small muted">${r.u}</span></span>`}</div>
      ${cell(r,i,"a","Stará")}${cell(r,i,"b","Nová")}<div class="zd ${x.d>0?"up":x.d<0?"dn":""}">${!r.a&&!r.b?"":!x.d?"stejné":(x.d>0?"+":"−")+FPG.unit(r.u,Math.abs(x.d))}${x.prog&&x.d?`<small>v nejvyšším plnění</small>`:""}</div>
      <input class="zt" data-k="z.${i}.note" value="${h(r.note)}" placeholder="poznámka do PDF" aria-label="${h("Poznámka: "+r.n)}">
      <div class="zb"><button type="button" class="btn small ghost" data-zmv="-1" ${i?"":"disabled"} aria-label="${h(r.n)}: posunout nahoru">${ic("arrow-up")}</button><button type="button" class="btn small ghost" data-zmv="1" ${i<L.length-1?"":"disabled"} aria-label="${h(r.n)}: posunout dolů">${ic("arrow-down")}</button><button type="button" class="btn small ghost" data-zdel aria-label="${h(r.n)}: odebrat" title="Odebrat">${ic("x")}</button></div></div>`; }).join("")}</div>
    <div class="zr zp"><div class="zn"><b>Platba měsíčně</b> <span class="small muted">Kč</span></div>${[["a",pa],["b",pb]].map(([k])=>`<div class="zc${pw===k?" win":""}" data-l="${k==="a"?"Stará":"Nová"}"><input data-k="z_p${k}" inputmode="decimal" value="${h(V("z_p"+k,""))}" placeholder="–" aria-label="Platba měsíčně, ${k==="a"?"stará":"nová"}"></div>`).join("")}<div class="zd">${pa&&pb?(pd?(pd>0?"+":"−")+kc(Math.abs(pd)):"stejná"):""}</div></div></div>
    <div class="row zadd"><select id="zNew" aria-label="Které riziko přidat">${left.map(k=>`<option value="${k}">${PLAN.RISKDEF[k].n}</option>`).join("")}<option value="">Vlastní riziko…</option></select><button type="button" class="btn small" data-zadd>+ Přidat riziko</button><span class="grow"></span><button type="button" class="btn small ghost" data-zclr>Vymazat vše</button></div>
    ${tiles}${foot}<p class="small muted konly">Rozepsané porovnání zůstane jen v tomto zařízení. Do poznámek nepiš jméno klienta ani číslo smlouvy.</p>`; };
// tlačítka porovnání; redraw překreslí kalkulačku
function bindZ(redraw){
  const box=document.getElementById("zList"); if(!box) return; const body=document.getElementById("kBody"), keep=()=>{ saveVals(); redraw(); }, keys=()=>[...box.children].map(e=>e.dataset.zk);
  body.onclick=e=>{ const b=e.target.closest("[data-zmv],[data-zdel],[data-zadd],[data-zclr]"); if(!b) return; const L=zList(), r=b.closest(".zr"), i=r?L.findIndex(x=>x.k===r.dataset.zk):-1, ask=t=>{ if(b.dataset.sure) return true; b.dataset.sure=1; b.textContent=t; return false; };
    if(b.dataset.zmv){ const d=+b.dataset.zmv, k=L[i].k; [L[i],L[i+d]]=[L[i+d],L[i]]; keep(); const n=[...document.querySelectorAll("#zList .zr")].find(x=>x.dataset.zk===k), t=n.querySelector(`[data-zmv="${d}"]`); (t.disabled? n.querySelector("[data-zmv]:not(:disabled)") : t).focus(); }
    else if(b.dataset.zdel!=null){ if(!ask("Odebrat?")) return; L.splice(i,1); keep(); }
    else if(b.dataset.zadd!=null){ const k=document.getElementById("zNew").value; L.push(k?{k}:{k:"own-"+D.uid(),n:"",u:"Kč"}); keep(); const t=document.querySelector("#zList .zr:last-child input"); if(t) t.focus(); }
    else { if(!ask("Opravdu vymazat?")) return; Object.keys(vals).filter(k=>k.startsWith("z_")).forEach(k=>delete vals[k]); keep(); } };
  NAVO.drag(box,()=>{ const L=zList(); vals.z_l=keys().map(k=>L.find(x=>x.k===k)); keep(); });
}

/* ---------- export do PDF (tisk) ---------- */
const dpsScope=()=>["dps","dip"].includes(vals.d_pdf)? vals.d_pdf : "";
const DPS_PDF={dps:["Doplňkové penzijní spoření","Státní příspěvek, příspěvek zaměstnavatele a daňová úleva."],dip:["Dlouhodobý investiční produkt","Investice na stáří s daňovou úlevou a možným příspěvkem zaměstnavatele."]};
const pdfTitle=id=>{ const x=id==="dps"&&DPS_PDF[dpsScope()]; return x? x[0] : CALCS.find(c=>c[0]===id)[1]; };
/* Zadané údaje v PDF: přehledný seznam po skupinách místo polí. Prázdné a nulové údaje se vynechají,
   stejně tak ty, které bez jiného údaje nic neznamenají (NEEDS: pole → aspoň jedno z těchto musí být vyplněné). */
const NEEDS={d_e:["d_o","d_e"],d_r:["d_o","d_e","d_h"],d_a:["d_o","d_h"],d_law:["d_o"],d_rd:["d_dip","d_hd"],d_df:["d_dip","d_hd"],d_rp:["d_p"],d_rw:["d_w"],i_per:["i_m"],i_f:["i_m"],i_fl:["i_l"],i_rp:["i_p"],i_rw:["i_w"],h2_m:["h2_e"]};
const plur=(v,a,b,c)=>{ const n=num(v); return n===1? a : n>1&&n<5&&Number.isInteger(n)? b : c; };
function printInputs(b){
  const filled=k=>{ const e=b.querySelector(`[data-k="${k}"]`); return !!(e&&num(e.value)); };
  const line=e=>{ const k=e.dataset.k, v=String(e.value||"").trim(), sel=e.tagName==="SELECT"; if(!v || v==="ne" || (!sel&&/^[\d\s.,]+$/.test(v)&&!num(v)) || (NEEDS[k]&&!NEEDS[k].some(filled))) return "";
    let lab=(e.previousElementSibling||{textContent:""}).textContent.trim(), u=""; const m=lab.match(/\s*\((Kč(?:\/měs\.)?|%(?: ročně)?|let|p\. b\.)(?:, ([^)]*))?\)$/); if(m){ lab=lab.slice(0,m.index)+(m[2]?` (${m[2]})`:""); u=m[1]; }
    const year=/^Rok /.test(lab), txt=sel? e.options[e.selectedIndex].text : /^[\d\s.,]+$/.test(v)? (year? v : num(v).toLocaleString("cs-CZ",{maximumFractionDigits:2})) : v;
    return `<div><span>${h(lab)}</span><b>${h(txt+(u==="let"? " "+plur(v,"rok","roky","let") : u? " "+u : ""))}</b></div>`; };
  const grids=[...b.querySelectorAll(".grid")].filter(g=>g.querySelector("[data-k]")), data=grids.map(g=>[...g.querySelectorAll("[data-k]")].map(line).filter(Boolean));
  let box=null; grids.forEach((g,i)=>{ const t=g.previousElementSibling, head=t&&t.classList.contains("ksub")? t : null, first=head||g, prev=first.previousElementSibling;
    if(!box || prev!==box){ box=document.createElement("div"); box.className="kzad"; first.before(box); }
    if(data[i].length) box.insertAdjacentHTML("beforeend",`<div class="kz"><h4>${head? head.innerHTML.replace(/\s*\(nepovinné\)/,"") : "Zadané údaje"}</h4>${data[i].join("")}</div>`);
    if(head) head.remove(); g.remove(); });
  b.querySelectorAll(".kzad").forEach(x=>{ if(!x.children.length) x.remove(); else if(x.children.length===1) x.classList.add("one"); });
}
function printDoc(id){
  const M=KMETA[id]||KMETA.invest, sc=id==="dps"? dpsScope() : "", T=pdfTitle(id), lead=sc? DPS_PDF[sc][1] : M[3], src=document.getElementById("kBody"); if(!src || !window.FPTPL) return "";
  let b=src.cloneNode(true); if(sc){ b=document.createElement("div"); b.innerHTML=C.dps(sc); } if(id==="pojist"){ b=document.createElement("div"); b.innerHTML=C.pojist(true); } b.querySelectorAll(".kq,.kpop").forEach(e=>e.remove());
  b.querySelectorAll("button,.tabs,.konly").forEach(e=>e.remove());
  printInputs(b);
  // nulové řádky u nepovinných položek (nic se nezadalo)
  b.querySelectorAll(".klist>div,.kres>div").forEach(e=>{ if(/^0 Kč/.test(e.querySelector("b").textContent.trim()) && /^(Vstupní poplatky|Výchovné|Stát|Od zaměstnavatele|Zaměstnavatel|Už naspořeno|Naspořené|Ty do|Z D|DPS|DIP|Dostaneš)/.test(e.textContent.trim())) e.remove(); });
  const det=[...b.querySelectorAll("details")]; det.forEach(d=>{ d.setAttribute("open",""); d.remove(); });
  if(det.length) b.querySelectorAll(".kgroups").forEach(g=>{ g.remove(); det.unshift(g); }); // podrobné rozdělení částek na druhou stranu
  const me=(window.EXTRA&&EXTRA.meOf())||{}, adv=[me.name,me.phone,me.email].filter(Boolean).map(h).join(" · "), dt=new Date().toLocaleDateString("cs-CZ");
  let pg=0; const foot=()=>`<div class="foot"><img src="img/partneri/logo_profifp.svg" alt="ProfiFP"><span>Modelový výpočet · ${dt}${adv?" · "+adv:""}</span><span class="pg">${++pg}</span></div>`;
  const st=`--c:var(--${M[0]});--cs:var(--${M[0]}s)`;
  const css=FPTPL.css+FPG.css+`
    .pin{--accent:var(--c);--accent2:var(--cs);--navy2:var(--navy);--warn:var(--amber);--danger:var(--red);--bg:#F6F7FA}
    .pin .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:2.5mm 4mm;margin-bottom:2mm}
    .kzad{columns:2;column-gap:10mm} .kz{break-inside:avoid;padding-bottom:4mm} .kz h4{margin:0 0 .5mm;font-size:8pt;text-transform:uppercase;letter-spacing:.09em;color:var(--c);font-weight:700}
    .kz>div{display:flex;justify-content:space-between;align-items:baseline;gap:4mm;padding:1.35mm 0;border-bottom:.25mm solid var(--line);font-size:9.2pt;break-inside:avoid} .kz span{color:var(--muted)} .kz b{color:var(--navy);text-align:right;font-variant-numeric:tabular-nums}
    .kzad.one{columns:auto} .kzad.one .kz{display:grid;grid-template-columns:1fr 1fr;column-gap:10mm} .kzad.one h4{grid-column:1/-1}
    .ksub,.flow h3{font-family:'Playfair Display',Georgia,serif;font-size:13pt;color:var(--navy);margin:5mm 0 2.5mm;font-weight:600}
    .kres{display:grid;grid-template-columns:repeat(3,1fr);gap:3mm;margin-top:4mm}
    .kres div{background:#F6F7FA;border-radius:4mm;padding:3.5mm 4mm;break-inside:avoid}
    .kres span{display:block;font-size:7.3pt;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);font-weight:600;line-height:1.3}
    .kres b{font-family:'Playfair Display',serif;font-size:15pt;color:var(--navy);font-weight:600;line-height:1.25}
    .kres .big{background:var(--cs)} .kres .big b{font-size:18pt}
    .klist{margin-top:3mm;display:grid;grid-template-columns:1fr 1fr;column-gap:8mm} .kgroup .klist{display:block;margin:0}
    .klist div{display:flex;justify-content:space-between;gap:4mm;padding:1.5mm 0;border-bottom:.25mm solid var(--line);font-size:9pt;break-inside:avoid} .klist span{color:var(--muted)} .klist b{color:var(--navy);text-align:right;font-variant-numeric:tabular-nums}
    .klist .sum{border-bottom:0;border-top:.5mm solid var(--c)} .klist .sum span{color:var(--navy);font-weight:600} .klist .neg b{color:var(--red)}
    .kgroups{display:grid;grid-template-columns:1fr 1fr;gap:4mm;margin-top:4mm} .kgroup{border:.35mm solid var(--line);border-radius:4mm;padding:3mm 4mm;break-inside:avoid} .kgroup h4{margin:0 0 1mm;font-size:9.5pt;color:var(--navy)}
    .kbar{display:flex;height:4mm;border-radius:2mm;overflow:hidden;margin-top:4mm} .kbar i{display:block} .kbarl{font-size:8pt;color:var(--muted);margin-top:1.5mm} .kbarl span{margin-right:5mm} .kbarl i{display:inline-block;width:2.5mm;height:2.5mm;border-radius:50%;margin-right:1.2mm}
    .kverd{border-radius:4mm;padding:3.5mm 5mm;background:#E2F3F0} .kverd b{display:block;font-size:13pt;color:var(--navy)} .kverd span{font-size:9pt} .kverd.v1{background:#FCF1DF} .kverd.v2{background:#FCEBE5}
    .kbon{width:100%;margin-top:4mm;font-size:9pt} .kst.ok{color:#1d7a6e;font-weight:600} .kst.bad{color:#b8432f;font-weight:600}
    .kchart{width:100%;height:auto;margin-top:5mm;color:var(--muted);display:block} .kchart text{font-family:Inter,sans-serif}
    .klegend{font-size:8pt;color:var(--muted)} .klegend span{margin-right:5mm} .klegend i{display:inline-block;width:6mm;margin-right:1.5mm;vertical-align:middle}
    .small{font-size:8pt} .muted{color:var(--muted)} p.small{margin-top:3mm}
    .kwhy{margin-top:5mm;break-inside:avoid} .kwhy.two{display:grid;grid-template-columns:1fr 1fr;gap:0 8mm} .kwhy h3{font-family:'Playfair Display',Georgia,serif;font-size:13pt;color:var(--navy);margin:0 0 1mm;font-weight:600} .kwhy .tick{font-size:9.2pt;padding:1.7mm 0} .kwhy.solo{margin-top:0} .kwhy.solo .tick{font-size:11pt;padding:2.6mm 0} .kwhy.solo h3{font-size:16pt;margin-bottom:2mm}
    .head svg.ill{background:#fff;border-radius:50%;padding:4mm;width:42mm;height:42mm}
    .page.flow{height:auto;min-height:297mm;overflow:visible;padding-top:14mm;padding-bottom:22mm;-webkit-box-decoration-break:clone;box-decoration-break:clone}
    .flow summary{list-style:none;font-family:'Playfair Display',Georgia,serif;font-size:13pt;color:var(--navy);margin:2mm 0 3mm} .flow summary::-webkit-details-marker{display:none}
    .flow table{font-size:8.5pt} .flow table td,.flow table th{padding:1.5mm 2mm;line-height:1.3} .flow table.num td:not(:first-child),.flow table.num th:not(:first-child){text-align:right} .flow tr{break-inside:avoid}`;
  const head=`<div class="head"><span class="num">${h(M[2].toUpperCase())}</span><h2>${h(T)}</h2><p>${h(lead)}</p><svg class="ill" viewBox="0 0 64 64"><use href="#i-${M[1]}"/></svg></div>`;
  const disc=`<p class="note">Výsledky jsou orientační a nenahrazují výpočet instituce ani smluvní dokumentaci. Výnosy nejsou zaručené. Parametry státních dávek platí pro rok ${PAR.year}.</p>`;
  let out=`<section class="page" style="${st}">${head}<div class="pin">${b.innerHTML}${window.WHY?WHY.kalkPrint(id,sc?[sc]:null):""}${disc}</div>${foot()}</section>`;
  if(det.length) out+=`<section class="page flow" style="${st}"><div class="pin">${det.map(d=>d.outerHTML).join("")}</div>${foot()}</section>`;
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>${h(T)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>${css}</style></head><body>${FPTPL.icons}${out}</body></html>`;
}
// Když by se první strana kvůli důvodům moc zmenšila, přesunou se na další stranu
function moveWhy(doc, mm){ const w=doc.querySelector(".page:not(.flow) .pin>.kwhy"); if(!w) return;
  const pin=w.parentNode, pg=pin.closest(".page"), avail=pg.clientHeight-pin.offsetTop-26*mm; const flow=doc.querySelector(".page.flow .pin"); if(pin.scrollHeight<=avail/(flow? .88 : .8)) return; // kvůli pár řádkům se nová strana nezakládá
  if(flow){ flow.prepend(w); return; }
  const n=pg.cloneNode(false), box=doc.createElement("div"), foot=pg.querySelector(".foot").cloneNode(true); n.classList.add("flow"); box.className="pin"; w.classList.add("solo"); box.append(w); foot.querySelector(".pg").textContent="2"; n.append(box,foot); pg.after(n); }
function fitPages(doc){ const mm=doc.defaultView.innerWidth? 96/25.4 : 3.78; moveWhy(doc,mm);
  doc.querySelectorAll(".page:not(.flow) .pin").forEach(pin=>{ const pgEl=pin.closest(".page"), avail=pgEl.clientHeight-pin.offsetTop-26*mm, hh=pin.scrollHeight; if(hh<=avail) return; let z=Math.max(.55, avail/hh); pin.style.zoom=z.toFixed(3);
    const lim=()=>pgEl.querySelector(".foot").getBoundingClientRect().top-2*mm; for(let i=0;i<4 && z>.55 && pin.getBoundingClientRect().bottom>lim();i++){ z=Math.max(.55,z*.985); pin.style.zoom=z.toFixed(3); } });
  PDFV.fitFlow(doc); }
function pdf(id){
  if(id==="dps"){ const sc=dpsScope(), z=k=>!num(V(k,k==="d_o"?1700:0)); // prázdný produkt nemá smysl tisknout
    if(sc==="dip" && z("d_dip") && z("d_hd")) return APP.toast("Vyplň nejdřív vklad do DIP");
    if(sc==="dps" && z("d_o") && z("d_h")) return APP.toast("Vyplň nejdřív vklad do penzijka"); }
  if(id==="pojist" && !zRows().some(x=>x.a||x.b)) return APP.toast("Vyplň nejdřív částky aspoň u jednoho rizika");
  const html=printDoc(id); if(!html) return;
  PDFV.open(html,{title:pdfTitle(id), prep:fitPages, print:()=>printFrame(html)});
}
function printFrame(html){
  let f=document.getElementById("kPrintFrame"); if(f) f.remove();
  f=document.createElement("iframe"); f.id="kPrintFrame"; f.title="Tisk"; f.style.cssText="position:fixed;right:0;bottom:0;width:820px;height:600px;border:0;opacity:0;pointer-events:none";
  document.body.appendChild(f);
  f.onload=()=>{ const w=f.contentWindow, d=w.document; void d.body.offsetHeight; const go=()=>{ try{ fitPages(d); w.focus(); w.print(); }catch(e){ APP.toast("Tisk se nepodařil: "+e.message); } };
    let done=false; const once=()=>{ if(!done){ done=true; go(); } }; if(d.fonts&&d.fonts.ready) d.fonts.ready.then(once); setTimeout(once,2500); };
  f.srcdoc=html;
}

/* Vlastní pořadí karet kalkulaček (settings.kalkOrder); nová kalkulačka se zařadí za svou výchozí sousedku */
const KSET=()=>STORE.settings();
let kEdit=false;
function kOrder(){ const ids=CALCS.filter(x=>!x[3]).map(x=>x[0]), o=[...new Set(KSET().kalkOrder||[])].filter(x=>ids.includes(x)); ids.forEach((x,i)=>{ if(o.includes(x)) return; const p=ids.slice(0,i).reverse().find(y=>o.includes(y)); o.splice(p? o.indexOf(p)+1 : 0,0,x); }); return o; }
function tabsHtml(id){ const c=CALCS.find(x=>x[0]===id), O=kOrder();
  return O.map((k,i)=>{ const n=CALCS.find(x=>x[0]===k)[1], m=KMETA[k], st=`style="--c:var(--${m[0]});--cs:var(--${m[0]}s)"`;
    return kEdit? `<div class="kchip" data-kid="${k}" ${st}>${ill(m[1],"kti")}<span>${n}</span><button data-kmv="-1" ${i?"":"disabled"} aria-label="${n}: posunout dopředu">${ic("arrow-up")}</button><button data-kmv="1" ${i<O.length-1?"":"disabled"} aria-label="${n}: posunout dozadu">${ic("arrow-down")}</button></div>`
      : `<button data-kc="${k}" class="${k===id||(c[3]&&k==="hypo")?"on":""}" ${st}>${ill(m[1],"kti")}${n}</button>`; }).join(""); }
function saveOrder(o){ if(o) KSET().kalkOrder=o; else delete KSET().kalkOrder; STORE.settingsChanged(); }
function bindOrder(id){
  document.getElementById("kOrd").onclick=()=>{ kEdit=!kEdit; APP.render(); };
  if(!kEdit) return;
  document.getElementById("kOrd0").onclick=()=>{ saveOrder(null); APP.render(); };
  const box=document.querySelector(".ktabs"), now=()=>[...box.querySelectorAll(".kchip")].map(e=>e.dataset.kid);
  const draw=()=>{ box.innerHTML=tabsHtml(id); };
  box.onclick=e=>{ const b=e.target.closest("[data-kmv]"); if(!b) return; const k=b.closest(".kchip").dataset.kid, d=+b.dataset.kmv, o=now(), i=o.indexOf(k), j=i+d; if(j<0||j>=o.length) return;
    [o[i],o[j]]=[o[j],o[i]]; saveOrder(o); draw(); const c=box.querySelector(`[data-kid="${k}"]`), n=c.querySelector(`[data-kmv="${d}"]`); (n.disabled? c.querySelector("[data-kmv]:not(:disabled)") : n).focus(); };
  // tažení myší i prstem
  box.onpointerdown=e=>{ const c=e.target.closest(".kchip"); if(!c || e.target.closest("button") || e.button>0 || (e.pointerType==="touch" && !e.target.closest(".kti"))) return; e.preventDefault(); const before=now().join(); c.classList.add("drag"); box.setPointerCapture(e.pointerId);
    box.onpointermove=m=>{ const t=document.elementsFromPoint(m.clientX,m.clientY).map(x=>x.closest(".kchip")).find(x=>x&&x!==c&&box.contains(x)); if(!t) return; const r=t.getBoundingClientRect(), all=[...box.children], fwd=all.indexOf(t)>all.indexOf(c);
      const half=getComputedStyle(box).flexDirection==="column"? m.clientY>r.top+r.height/2 : m.clientX>r.left+r.width/2; if(fwd&&half) t.after(c); else if(!fwd&&!half) t.before(c); };
    box.onpointerup=box.onpointercancel=()=>{ box.onpointermove=box.onpointerup=box.onpointercancel=null; const o=now(); if(o.join()!==before) saveOrder(o); draw(); }; };
}
function view(id){
  id=id && C[id]? id : kOrder()[0]; const c=CALCS.find(x=>x[0]===id), M=KMETA[id]||KMETA.invest; ensureArt();
  return `<div class="kp" style="--c:var(--${M[0]});--cs:var(--${M[0]}s)"><div class="kttl"><h1>Kalkulačky</h1><span class="row">${kEdit?`<button class="btn small ghost" id="kOrd0">Výchozí pořadí</button>`:""}<button class="btn small ${kEdit?"":"ghost"}" id="kOrd">${kEdit?ic("check")+" Hotovo":ic("settings")+" Upravit pořadí"}</button></span></div>
    ${kEdit?`<p class="small muted" style="margin:0 0 8px">Kartu přetáhni (prstem ji chyť za obrázek), nebo ji posuň šipkami. Pořadí platí jen pro tebe. Při přihlášení Googlem se přenese i na tvoje další zařízení.</p>`:""}
    <div class="ktabs${kEdit?" kedit":""}">${tabsHtml(id)}</div>
    <div class="card ksheet"><div class="khead"><div class="kht"><span class="kn">${h(M[2])}</span><h2>${h(c[1])}</h2><p>${h(M[3])}</p>
      <button class="btn" id="kPdf" title="Ukáže PDF tak, jak se vytiskne, a pak ho uložíš">${ic("eye")} PDF pro klienta</button>${id==="dps"?`<div class="tabs kpdfsel" role="group" aria-label="Co má být v PDF"><span class="small muted">V PDF:</span>${[["","DPS i DIP"],["dps","Jen DPS"],["dip","Jen DIP"]].map(([k,n])=>`<button data-kpdf="${k}" class="${dpsScope()===k?"on":""}" aria-pressed="${dpsScope()===k}">${n}</button>`).join("")}</div>`:""}</div>${ill(M[1])}</div>
    <div class="kin">${id.startsWith("hypo")?`<div class="tabs ksubtabs">${HSUB.map(([k,n])=>`<button data-kc="${k}" class="${k===id?"on":""}">${n}</button>`).join("")}</div>`:""}<div id="kBody">${C[id]()}</div></div></div>
    ${window.WHY?WHY.kalkCard(id):""}
    <p class="small muted" style="margin-top:10px">Výsledky jsou orientační a nenahrazují výpočet instituce. Parametry dávek platí pro rok ${PAR.year}. PDF pro klienta nejdřív ukáže náhled. Uložíš ho v okně tisku volbou Uložit jako PDF.</p></div>`;
}
function bind(id){
  id=id && C[id]? id : kOrder()[0]; bindOrder(id);
  document.querySelectorAll("[data-kc]").forEach(b=>b.onclick=()=>{ location.hash="#/kalkulacky/"+b.dataset.kc; });
  document.getElementById("kPdf").onclick=()=>pdf(id);
  document.querySelectorAll("[data-kpdf]").forEach(b=>b.onclick=()=>{ vals.d_pdf=b.dataset.kpdf; try{ localStorage.setItem(LS,JSON.stringify(vals)); }catch(x){}
    document.querySelectorAll("[data-kpdf]").forEach(x=>{ x.classList.toggle("on",x===b); x.setAttribute("aria-pressed",x===b); }); });
  if(window.WHY) document.querySelectorAll(".wysec").forEach(e=>{ WHY.bind(e); ARG.bindBoxes(e); });
  const openState=()=>[...document.querySelectorAll("#kBody details")].map(d=>d.open);
  const redraw=()=>{ const op=openState(); document.getElementById("kBody").innerHTML=C[id]();
    document.querySelectorAll("#kBody details").forEach((d,i)=>{ if(op[i]!=null) d.open=op[i]; }); if(window.KTIPS) KTIPS.apply(id); wire(); };
  const wire=()=>{ bindZ(redraw); document.querySelectorAll("#kBody [data-k]").forEach(e=>e.addEventListener(e.tagName==="SELECT"?"change":"input",()=>{
    const k=e.dataset.k, pos=e.selectionStart, z=k.match(/^z\.(\d+)\.(\w+)$/); if(z) zList()[+z[1]][z[2]]=e.value; else vals[k]=e.value; saveVals(); redraw();
    const n=document.querySelector(`#kBody [data-k="${k}"]`); if(n){ n.focus(); if(n.setSelectionRange&&pos!=null) try{ n.setSelectionRange(pos,pos); }catch(x){} } })); };
  if(window.KTIPS) KTIPS.apply(id);
  wire();
}
window.KALK={ill, ensureArt, view, bind, fv, retireAge, PAR, calc:C, pdf, printDoc, fitPages};
})();
