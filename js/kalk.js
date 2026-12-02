/* Kalkulačky: investice, cíl, renta, DPS a DIP, důchod, invalidita, nemocenská, nezaměstnanost, hypotéka, stavební spoření.
   Parametry státních dávek jsou v PAR a aktualizují se každý leden. Výsledky jsou orientační. */
(function(){
const h=D.esc;
const num=v=>{ const n=parseFloat(String(v??"").replace(/\s/g,"").replace(",",".")); return isFinite(n)? n : 0; };
const nf=n=>Math.round(n).toLocaleString("cs-CZ").replace(/ /g," ");
const kc=n=>nf(n)+" Kč";
const PAR={ year:2026,
  // nemocenské: redukční hranice denního VZ (sdělení MPSV 397/2025 Sb.), sazby ČSSZ
  nem:{rh:[1633,2449,4897], pct:[60,66,72]},
  // náhrada mzdy: hodinové redukční hranice 2026
  nm:{rh:[285.78,428.58,856.98], hoursMonth:40*52/12},
  // podpora v nezaměstnanosti od 1. 1. 2026 (MPSV): max 38 537 Kč, 80/50/40 %
  unemp:{max:38537, tiers:{a:[80,80,50,50,40], b:[80,80,80,50,50,50,40,40], c:[80,80,80,50,50,50,40,40,40,40,40]}},
  ss:{maxSupport:1000, rate:5, tax:15},
  inv:{pct:{1:0.5,2:0.75,3:1.5}}
};
const CALCS=[
  ["invest","Investice","📈"],["cil","Kolik spořit na cíl","🎯"],["renta","Důchodová mezera","🪑"],["dps","DPS a DIP","🏦"],
  ["duchod","Státní důchod","👴"],["invalid","Invalidní důchod","♿"],["nemoc","Nemocenská","🤒"],["nezam","Nezaměstnanost","💼"],
  ["hypo","Hypotéka","🏠"],["ss","Stavební spoření","🧱"]
];
const LS="ovbk.kalk";
let vals={}; try{ vals=JSON.parse(localStorage.getItem(LS)||"{}"); }catch(e){}
const V=(k,d)=> vals[k]!=null? vals[k] : d;
const inp=(k,label,d,o)=>{ o=o||{}; return `<div><label>${label}</label>${o.sel?`<select data-k="${k}">${o.sel.map(([v,n])=>`<option value="${v}" ${String(V(k,d))===String(v)?"selected":""}>${n}</option>`).join("")}</select>`:`<input data-k="${k}" inputmode="decimal" value="${h(V(k,d))}">`}</div>`; };
const res=(rows)=>`<div class="kres">${rows.map(([l,v,b])=>`<div class="${b?"big":""}"><span>${l}</span><b>${v}</b></div>`).join("")}</div>`;
const note=t=>`<p class="small muted" style="margin-top:10px">${t}</p>`;

/* ---------- výpočty ---------- */
const mrate=r=>Math.pow(1+num(r)/100,1/12)-1;
function fv(monthly, lump, years, rate, feePct){
  const f=1-num(feePct)/100, n=Math.round(num(years)*12), r=mrate(rate), g=Math.pow(1+r,n), m=num(monthly)*f, L=num(lump)*f;
  return r? L*g + m*(g-1)/r : L+m*n;
}
function series(monthly,lump,years,rate,fee){ const out=[]; for(let y=0;y<=Math.round(num(years));y++) out.push({y, v:fv(monthly,lump,y,rate,fee), paid:num(lump)+num(monthly)*12*y}); return out; }
function chart(pts){
  if(pts.length<2) return "";
  const W=600,H=180,P=30, max=Math.max(...pts.map(p=>p.v),1), x=i=>P+(W-2*P)*i/(pts.length-1), y=v=>H-P-(H-2*P)*v/max;
  const line=k=>pts.map((p,i)=>`${i?"L":"M"}${x(i).toFixed(1)},${y(k==="v"?p.v:p.paid).toFixed(1)}`).join("");
  return `<svg viewBox="0 0 ${W} ${H}" class="kchart"><path d="${line("paid")}" fill="none" stroke="var(--muted)" stroke-width="2" stroke-dasharray="5 4"/><path d="${line("v")}" fill="none" stroke="var(--accent)" stroke-width="3"/>
    <text x="${P}" y="14" font-size="11" fill="currentColor">${nf(max)} Kč</text><text x="${P}" y="${H-8}" font-size="11" fill="currentColor">0</text><text x="${W-P}" y="${H-8}" font-size="11" text-anchor="end" fill="currentColor">${pts.length-1} let</text></svg>
    <div class="small muted"><span style="color:var(--accent)">━</span> hodnota &nbsp; <span>┅</span> vloženo</div>`;
}
const stateDps=own=>own<500? 0 : Math.min(340, Math.round(own*0.2));
// důchodový věk podle reformy 2024 (orientačně): ročník do 1965 → 65, pak +1 měsíc za ročník, od 1989 → 67
function retireAge(by){ by=num(by); if(by<=1965) return {y:65,m:0}; const add=Math.min(24, by-1965); return {y:65+Math.floor(add/12), m:add%12}; }
function redDaily(d){ const [a,b,c]=PAR.nem.rh; return Math.min(d,a)*0.9 + Math.max(0,Math.min(d,b)-a)*0.6 + Math.max(0,Math.min(d,c)-b)*0.3; }
function redHour(x){ const [a,b,c]=PAR.nm.rh; return Math.min(x,a)*0.9 + Math.max(0,Math.min(x,b)-a)*0.6 + Math.max(0,Math.min(x,c)-b)*0.3; }
function annuity(P, ratePct, years){ const r=num(ratePct)/100/12, n=Math.round(num(years)*12); return r? P*r/(1-Math.pow(1+r,-n)) : P/n; }

/* ---------- jednotlivé kalkulačky ---------- */
const C={
  invest(){ const m=num(V("i_m",2000)), l=num(V("i_l",0)), y=num(V("i_y",20)), r=num(V("i_r",8)), f=num(V("i_f",0));
    const v=fv(m,l,y,r,f), paid=l+m*12*y;
    return `<div class="grid g3">${inp("i_m","Měsíčně (Kč)",2000)}${inp("i_l","Jednorázově (Kč)",0)}${inp("i_y","Doba (let)",20)}${inp("i_r","Výnos (% ročně)",8)}${inp("i_f","Vstupní poplatek (%)",0)}</div>
      ${res([["Hodnota na konci",kc(v),1],["Vloženo",kc(paid)],["Výnos",kc(v-paid)],["Poplatky",kc(paid*f/100)]])}${chart(series(m,l,y,r,f))}
      ${note("Modelové výnosy: akciové fondy 8 %, realitní fond 7 %, DPS dynamická 6 %, konzervativní 4 % ročně. Výnosy nejsou zaručené.")}`; },
  cil(){ const t=num(V("c_t",2000000)), y=num(V("c_y",30)), r=num(V("c_r",6)), have=num(V("c_h",0));
    const n=y*12, mr=mrate(r), g=Math.pow(1+mr,n), need=Math.max(0,t-have*g), m=mr? need*mr/(g-1) : need/n;
    const ages=[10,20,30,40].map(yy=>{ const gg=Math.pow(1+mr,yy*12); return [yy, mr? t*mr/(gg-1) : t/(yy*12)]; });
    return `<div class="grid g3">${inp("c_t","Cílová částka (Kč)",2000000)}${inp("c_y","Za kolik let",30)}${inp("c_r","Výnos (% ročně)",6)}${inp("c_h","Už mám naspořeno (Kč)",0)}</div>
      ${res([["Potřebuješ odkládat",kc(m)+" / měs.",1],["Vložíš celkem",kc(m*n+have)],["Výnos udělá",kc(t-m*n-have)]])}
      <table class="t" style="margin-top:10px"><tr><th>Když začneš</th><th>Měsíčně na ${nf(t)} Kč</th></tr>${ages.map(([a,b])=>`<tr><td>${a} let před cílem</td><td>${kc(b)}</td></tr>`).join("")}</table>
      ${note("Čím dřív začneš, tím víc práce udělá výnos. Výnosy nejsou zaručené.")}`; },
  renta(){ const want=num(V("r_w",30000)), st=num(V("r_s",20000)), y=num(V("r_y",30)), pay=num(V("r_p",20)), inf=num(V("r_i",2)), r=num(V("r_r",6)), rp=num(V("r_rp",4));
    const gap=Math.max(0,want-st), gapF=gap*Math.pow(1+inf/100,y), rr=mrate(rp), n=pay*12, cap= rr? gapF*(1-Math.pow(1+rr,-n))/rr : gapF*n;
    const mr=mrate(r), g=Math.pow(1+mr,y*12), m= mr? cap*mr/(g-1) : cap/(y*12);
    return `<div class="grid g3">${inp("r_w","Chci v důchodu (Kč/měs., dnešní ceny)",30000)}${inp("r_s","Stát dá (Kč/měs.)",20000)}${inp("r_y","Do důchodu zbývá (let)",30)}${inp("r_p","Renta po dobu (let)",20)}${inp("r_i","Inflace (%)",2)}${inp("r_r","Výnos při spoření (%)",6)}${inp("r_rp","Výnos při výplatě (%)",4)}</div>
      ${res([["Chybí měsíčně (dnes)",kc(gap)],["Chybí měsíčně (v roce odchodu)",kc(gapF)],["Potřebný kapitál",kc(cap),1],["Odkládat měsíčně",kc(m),1]])}
      ${note("Odhad státního důchodu spočítá kalkulačka Státní důchod. Výnosy nejsou zaručené.")}`; },
  dps(){ const o=num(V("d_o",1700)), e=num(V("d_e",0)), y=num(V("d_y",30)), r=num(V("d_r",6)), dip=num(V("d_dip",0)), rd=num(V("d_rd",8));
    const st=stateDps(o), ded=Math.min(48000, Math.max(0,o-1700)*12 + dip*12), tax=ded*0.15;
    const v1=fv(o+e+st,0,y,r), v2=fv(dip,0,y,rd);
    return `<div class="grid g3">${inp("d_o","Vlastní vklad DPS (Kč/měs.)",1700)}${inp("d_e","Zaměstnavatel (Kč/měs.)",0)}${inp("d_dip","DIP vlastní (Kč/měs.)",0)}${inp("d_y","Doba (let)",30)}${inp("d_r","Výnos DPS (%)",6)}${inp("d_rd","Výnos DIP (%)",8)}</div>
      ${res([["Státní příspěvek",kc(st)+" / měs."],["Odpočet ze základu daně",kc(ded)+" / rok"],["Daň zpět",kc(tax)+" / rok",1],["DPS na konci",kc(v1),1],["DIP na konci",kc(v2)]])}
      ${note("Státní příspěvek: 20 % z vkladu od 500 Kč, max. 340 Kč (při vkladu 1 700 Kč). Odpočet: vklad DPS nad 1 700 Kč měsíčně + DIP, dohromady max. 48 000 Kč ročně, daň 15 %. Příspěvek zaměstnavatele do 50 000 Kč ročně je bez daně a odvodů (společný limit pro DPS, DIP a pojištění).")}`; },
  duchod(){ const by=num(V("p_b",1990)), g=num(V("p_g",45000)), yrs=V("p_y",""), kids=num(V("p_k",0));
    const ra=retireAge(by), p=PLAN.pension({birthYear:by, retireAge:ra.y, gross:g, insYears:yrs, kids});
    return `<div class="grid g3">${inp("p_b","Rok narození",1990)}${inp("p_g","Průměrná hrubá mzda (Kč/měs.)",45000)}${inp("p_y","Roky pojištění (prázdné = věk − 20)","")}${inp("p_k","Vychované děti",0)}</div>
      ${p?res([["Důchodový věk (orientačně)",`${ra.y} let${ra.m?" a "+ra.m+" měs.":""}`],["Odchod v roce",String(p.R)],["Základní výměra",kc(p.zv)],["Procentní výměra",kc(p.pv)],["Výchovné",kc(p.vy)],["Odhad důchodu (dnešní ceny)",kc(p.total),1],["Proti hrubé mzdě",Math.round(p.total/g*100)+" %"]]):"<p class='muted'>Vyplň hrubou mzdu.</p>"}
      ${note(`Vzorec ČSSZ s parametry ${PLAN.PENSION.year}: redukční hranice ${nf(PLAN.PENSION.rh1)} a ${nf(PLAN.PENSION.rh2)} Kč, 1. pásmo ${p?p.b1:99} %, 2. pásmo 26 %, ${p?String(p.pct).replace(".",","):"1,495"} % za rok pojištění. Důchodový věk podle reformy 2024 orientačně (ročníky do 1965 se mohou lišit, hlavně ženy s dětmi). Přesný údaj: ePortál ČSSZ, Informativní osobní list důchodového pojištění.`)}`; },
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
    const pay=annuity(P,r,y), total=pay*y*12, pay2=x? annuity(P,r+x,y) : 0;
    return `<div class="grid g3">${inp("h_p","Výše úvěru (Kč)",4000000)}${inp("h_r","Úrok (% ročně)",4.9)}${inp("h_y","Splatnost (let)",30)}${inp("h_x","Test: úrok vyšší o (p. b.)",0)}</div>
      ${res([["Měsíční splátka",kc(pay),1],["Zaplatíš celkem",kc(total)],["Z toho úroky",kc(total-P)]].concat(x?[["Splátka při úroku "+String(r+x).replace(".",",")+" %",kc(pay2)],["Rozdíl",kc(pay2-pay)+" / měs."]]:[]))}
      ${note("Anuitní splátka. Banka chce, aby splátky všech úvěrů nepřesáhly zhruba 45–50 % čistého příjmu domácnosti (podle doporučení ČNB a interních pravidel bank).")}`; },
  ss(){ const m=num(V("s_m",1700)), y=num(V("s_y",6)), r=num(V("s_r",1)), fee=num(V("s_f",380));
    let bal=0, own=0, sup=0, tax=0; for(let i=0;i<Math.round(y);i++){ const dep=m*12; own+=dep; const s=Math.min(PAR.ss.maxSupport, dep*PAR.ss.rate/100); const it=bal*r/100 + dep*r/100*5.5/12; const t=it*PAR.ss.tax/100; bal+=dep+s+it-t-fee; sup+=s; tax+=t; }
    return `<div class="grid g3">${inp("s_m","Měsíční vklad (Kč)",1700)}${inp("s_y","Doba (let)",6)}${inp("s_r","Úrok (% ročně)",1)}${inp("s_f","Poplatky (Kč ročně)",380)}</div>
      ${res([["Naspoříš",kc(bal),1],["Vlastní vklady",kc(own)],["Státní podpora",kc(sup)],["Daň z úroků",kc(tax)],["Poplatky",kc(fee*Math.round(y))]])}
      ${note("Státní podpora 5 % z ročních vkladů, max. 1 000 Kč ročně (vklad 20 000 Kč). Nárok na podporu po 6 letech spoření. Úroky se daní 15 %.")}`; }
};
function view(id){
  id=id && C[id]? id : "invest"; const c=CALCS.find(x=>x[0]===id);
  return `<h1>Kalkulačky</h1><div class="tabs">${CALCS.map(([k,n,i])=>`<button data-kc="${k}" class="${k===id?"on":""}">${i} ${n}</button>`).join("")}</div>
    <div class="card"><h2 style="margin-top:0">${c[2]} ${c[1]}</h2><div id="kBody">${C[id]()}</div></div>
    <p class="small muted" style="margin-top:10px">Výsledky jsou orientační a nenahrazují výpočet instituce. Parametry dávek platí pro rok ${PAR.year}.</p>`;
}
function bind(id){
  id=id && C[id]? id : "invest";
  document.querySelectorAll("[data-kc]").forEach(b=>b.onclick=()=>{ location.hash="#/kalkulacky/"+b.dataset.kc; });
  const wire=()=>document.querySelectorAll("#kBody [data-k]").forEach(e=>e.addEventListener(e.tagName==="SELECT"?"change":"input",()=>{
    vals[e.dataset.k]=e.value; try{ localStorage.setItem(LS,JSON.stringify(vals)); }catch(x){}
    const k=e.dataset.k, pos=e.selectionStart; document.getElementById("kBody").innerHTML=C[id](); wire();
    const n=document.querySelector(`#kBody [data-k="${k}"]`); if(n){ n.focus(); if(n.setSelectionRange&&pos!=null) try{ n.setSelectionRange(pos,pos); }catch(x){} } }));
  wire();
}
window.KALK={view, bind, fv, retireAge, PAR, calc:C};
})();
