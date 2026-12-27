/* Generátor finančního plánu (design v6).
   Formulář po sekcích → HTML dokument A4 → náhled v iframe → export do PDF (tisk).
   Čísla smluv a platební údaje pro QR se zadávají jen při exportu a nikam se neukládají. */
(function(){
const h=D.esc, S=()=>STORE.settings(), T=()=>window.FPTPL;
const IMG="img/partneri/";
const num=v=>{ const x=+String(v==null?"":v).replace(/\s/g,"").replace(",","."); return isFinite(x)? x : 0; };
const kc=n=>Math.round(num(n)).toLocaleString("cs-CZ")+" Kč";
const nf=n=>Math.round(num(n)).toLocaleString("cs-CZ");
const mil=n=>{ n=num(n); const a=Math.abs(n); return a>=1e6? (Math.round(n/1e4)/100).toLocaleString("cs-CZ")+" mil." : a>=1e3? Math.round(n/1e3).toLocaleString("cs-CZ")+" tis." : nf(n); };
const yearNow=()=>+D.today().slice(0,4);
const MONTHS=["leden","únor","březen","duben","květen","červen","červenec","srpen","září","říjen","listopad","prosinec"];

/* ---------- Parametry (ověřit každý leden, čísla v js/obsah-vychozi.js) ---------- */
const PENSION=OBSAH.pension, SRC_PENSION="ČSSZ, parametry pro rok "+PENSION.year;
// pro důchody přiznané v roce R: podíl 1. pásma a procento za rok pojištění (reforma 2024, § 15 a § 34 zák. 155/1995 Sb.)
const band1=R=>Math.max(90, 99-Math.max(0,R-2026));
const pctYear=R=>Math.max(1.45, 1.495-0.005*Math.max(0,R-2026));
const CARE=OBSAH.care;
const stateDps=FIN.stateDps, DPS=OBSAH.par.dps, DIP=OBSAH.par.dip, czk=n=>Math.round(n).toLocaleString("cs-CZ").replace(/\s/g," ")+" Kč";

/* ---------- Druhy produktů ---------- */
const KINDS={
  zivot:{n:"Životní pojištění", goal:"rizika", why:["Invalidita pojištěná už od 1. stupně","Úvěry splacené i při nejhorším scénáři","Pojištění se upraví při změně v životě (dítě, hypotéka)","Platí 24 hodin denně, doma i v zahraničí"]},
  dps:{n:"Doplňkové penzijní spoření", goal:"duchod", rate:6, strategy:"dynamická", why:[`Stát přidá až ${czk(stateDps(DPS.cap))} měsíčně`,"Příspěvek zaměstnavatele je bez daně",`Vklad nad ${czk(DPS.cap)} měsíčně snižuje daň`,"Dynamická strategie dlouhodobě vydělává víc"]},
  dip:{n:"Dlouhodobý investiční produkt (DIP)", goal:"duchod", rate:8, strategy:"dynamická", why:["Každá investovaná koruna snižuje daň (až "+czk(DIP.limit)+" ročně)","Zaměstnavatel může přispívat bez daně","Výnosy se při splnění podmínek nedaní","Nákup rozložený v čase snižuje riziko"]},
  invest:{n:"Investice", goal:"investice", rate:8, strategy:"dynamická", why:["Výnosy po 3 letech nedaníte","Peníze lze kdykoli vybrat","Nákup rozložený v čase snižuje riziko","Investice od 500 Kč měsíčně"]},
  rezerva:{n:"Finanční rezerva", goal:"rezerva", rate:7, why:["Peníze dostupné do pár dní","Výnos lepší než na běžném účtu","Stabilní fond s nízkým kolísáním","Po naplnění pokračuje jako dlouhodobá investice"]},
  ss:{n:"Stavební spoření", goal:"bydleni", rate:1, why:["Garantovaný úrok a státní podpora","Nárok na úvěr ze stavebního spoření","Bezpečné peníze pro střednědobý cíl","Vklady jsou pojištěné"]},
  hypo:{n:"Hypotéka a úvěr", goal:"bydleni", why:["Porovnáme nabídky více bank","Vyřízení s poradcem, bez chození po bankách","Mimořádné splátky podle podmínek banky","Hlídáme konec fixace"]},
  majetek:{n:"Pojištění majetku", goal:"rizika", why:["Pojištění na novou cenu","Kryje živel, vodu i krádež","Odpovědnost pro celou domácnost","Asistence 24 hodin denně"]},
  auto:{n:"Pojištění vozidla", goal:"auto", why:["Vysoké limity povinného ručení","Auto pojištěné i proti krádeži","Asistence při poruše","Bonus se převede do další smlouvy"]},
  odpovednost:{n:"Pojištění odpovědnosti", goal:"rizika", why:["Kryje škodu způsobenou v práci","Platí i při práci z domova","Za cenu jedné kávy měsíčně"]},
  cestovni:{n:"Cestovní pojištění", goal:"rizika", why:["Jedna smlouva na všechny cesty v roce","Asistence v češtině 24 hodin denně","Storno zájezdu při nemoci"]},
  pece:{n:"Pojištění dlouhodobé péče", goal:"pece", why:["Renta při ztrátě soběstačnosti","Doplní příspěvek na péči od státu","Chrání příjem rodiny, která by se starala"]},
  ucet:{n:"Účet a spořicí účet", goal:"rezerva", rate:3, why:["Hotovost po ruce","Bez poplatků","Vše v mobilní aplikaci"]},
  jine:{n:"Jiný produkt", goal:"jine", rate:4, why:[]}
};
// strategie v seznamu; prázdná se v PDF nezobrazí, dřívější vlastní text zůstane jako další možnost
const STRAT=["konzervativní","vyvážená","dynamická","velmi dynamická"];
const stratOpts=v=>[["","nezobrazovat"],...STRAT.map(x=>[x,x]),...(v&&!STRAT.includes(v)?[[v,v+" (původní text)"]]:[])];
/* ---------- Rizika v kroku Zajištění ---------- */
const RISKDEF={ death:{n:"Úmrtí",u:"Kč",why:"splacení úvěrů, příjem rodiny"}, inv:{n:"Invalidita (max.)",pdf:"Invalidita 1.–3. st.",u:"Kč",why:"úvěry a příjem až do penze"}, tn:{n:"Trvalé následky",pdf:"Trvalé následky úrazu",u:"Kč",why:"úprava bydlení, auta, rehabilitace"},
  zo:{n:"Závažná onemocnění",u:"Kč",why:"léčba, výpadek příjmu"}, pn:{n:"Pracovní neschopnost",u:"Kč/den",why:"dorovnání nemocenské"}, hosp:{n:"Hospitalizace",u:"Kč/den",why:"rodič s dítětem v nemocnici"}, ltc:{n:"Dlouhodobá péče",pdf:"Dlouhodobá péče (renta)",u:"Kč/měs.",why:"ztráta soběstačnosti"},
  invr:{n:"Invalidita (měsíční renta)",u:"Kč/měs.",why:"pravidelná náhrada příjmu"}, uraz:{n:"Denní odškodné za úraz",u:"Kč/den",why:"výdaje a výpadek při léčení úrazu"}, smrtu:{n:"Úmrtí úrazem",u:"Kč",why:"příjem rodiny po úrazu"}, oper:{n:"Operace",u:"Kč",why:"rekonvalescence, nadstandardní péče"},
  osetr:{n:"Ošetřování dítěte",u:"Kč/den",why:"rodič zůstane s dítětem doma"}, uver:{n:"Neschopnost splácet úvěr",u:"Kč/měs.",why:"splátky při nemoci nebo ztrátě práce"}, odp:{n:"Odpovědnost v občanském životě",u:"Kč",why:"škoda způsobená někomu jinému"} };
const RISKSTD=["death","inv","tn","zo","pn","hosp","ltc"], UNITS=["Kč","Kč/den","Kč/měs."];
const riskList=P=>(P.riskList||RISKSTD.map(k=>({k}))).map(r=>Object.assign({n:"",u:"Kč",why:""},RISKDEF[r.k],r));
const ownRisks=P=>P.riskList||(P.riskList=RISKSTD.map(k=>({k})));
const rokyG=n=>{ n=num(n); return String(n).replace(".",",")+" "+(n===1||!Number.isInteger(n)?"roku":"let"); };
const riskFmt=(r,v,p)=>!num(v)? "–" : FPG.amount(r.u,num(v),r.k==="tn"?num(p):0);
const roky=n=>{ n=num(n); return String(n).replace(".",",")+" "+(n===1?"rok":n>1&&n<5&&Number.isInteger(n)?"roky":Number.isInteger(n)?"let":"roku"); };
const nowOf=(P,id)=>(P.risksNow||{})[id]||{};
const hasNow=P=>P.people.some(x=>x.kind!=="parent" && riskList(P).some(r=>num(nowOf(P,x.id)[r.k])));
const GOALS={ rizika:{n:"Zajištění rodiny", ic:"umbrella", c:"coral"}, rezerva:{n:"Finanční rezerva", ic:"piggy", c:"blue"}, bydleni:{n:"Bydlení", ic:"house", c:"leaf"},
  deti:{n:"Děti", ic:"cap", c:"amber"}, duchod:{n:"Důchod", ic:"chair", c:"violet"}, investice:{n:"Investice", ic:"chart", c:"teal"}, auto:{n:"Auto", ic:"wallet", c:"blue"}, pece:{n:"Dlouhodobá péče", ic:"care", c:"teal"}, jine:{n:"Jiný cíl", ic:"target", c:"amber"} };
const COLS=[["coral","corals"],["violet","violets"],["blue","blues"],["teal","teals"],["amber","ambers"],["leaf","leafs"]];
const HEX={coral:"#E76F51",violet:"#7B6CB0",blue:"#1BA3D9",teal:"#2A9D8F",amber:"#E39B2D",leaf:"#4C9F70",navy:"#1B2A5C"};

/* ---------- Model plánu ---------- */
function blank(p){
  const me=S().me||{};
  return { v:3, id:D.uid(), title:"Finanční plán", date:D.today(), createdAt:D.now(), updatedAt:D.now(),
    names:D.fullName(p), subtitle:"", adviser:{name:me.name||"", phone:me.phone||"", email:me.email||""},
    people:[{id:D.uid(), kind:"adult", name:p.firstName||"", birthYear:p.birthDate? +p.birthDate.slice(0,4) : "", net:"", gross:"", insYears:"", retireAge:65, kids:"", want:""}],
    otherIncome:"", expenses:[{n:"Bydlení a energie",v:""},{n:"Jídlo a domácnost",v:""},{n:"Doprava",v:""},{n:"Splátky úvěrů",v:""},{n:"Děti",v:""},{n:"Ostatní",v:""}],
    reserveNow:"", assets:[], debts:[], goals:[],
    risks:{}, riskNote:"", altPartner:"", showCare:true, showParents:true, careRent:"", payoutYears:20, inflation:2,
    est:{pn:60, inv1:25, inv3:45, death:20},
    products:[], reviewMonths:6, reminders:[], note:"", extraPartners:[], hiddenPartners:[] };
}
// převod plánu z verze 2.3 (jednoduchý plán)
function migrate(old, p){
  if(old.v===3) return old;
  const P=blank(p); P.id=old.id; P.title=old.title||P.title; P.date=old.date||P.date; P.createdAt=old.createdAt||P.createdAt;
  if(old.client){ P.names=old.client.name||P.names; P.subtitle=old.client.household||""; P.people[0].birthYear= old.client.age? yearNow()-num(old.client.age) : P.people[0].birthYear; P.people[0].retireAge=num(old.client.retireAge)||65; }
  if(old.budget){ P.people[0].net=old.budget.income||""; if(num(old.budget.income2)) P.people.push(Object.assign(blankPerson("adult"),{name:"Partner",net:old.budget.income2})); P.expenses=(old.budget.items||[]).map(x=>({n:x.n,v:x.v})); }
  if(old.retire){ P.people[0].want=old.retire.wanted||""; P.payoutYears=num(old.retire.payoutYears)||20; }
  if(old.risks && old.risks.items){ const rk={}, m=[["Smrt","death"],["Invalidita","inv"],["Závažná","zo"],["Trvalé","tn"],["Pracovní","pn"]];
    old.risks.items.forEach(x=>{ const f=m.find(([a])=>String(x.n||"").startsWith(a)); if(f && num(x.sum)) rk[f[1]]=x.sum; }); if(Object.keys(rk).length) P.risks[P.people[0].id]=rk; }
  const map={duchod:"dps",rizika:"zivot",bydleni:"ss",rezerva:"rezerva",deti:"invest",investice:"invest",auto:"invest",jine:"jine"};
  (old.goals||[]).forEach(g=>{ const kind=map[g.cat]||"jine"; P.products.push(Object.assign(blankProduct(kind),{title:g.name||"", monthly:g.monthly, employer:g.contrib, lump:g.lump, years:g.years, rate:g.rate, note:[g.product,g.note].filter(Boolean).join(" · "), goal:g.cat||KINDS[kind].goal}));
    if(num(g.target)) P.goals.push({id:D.uid(), cat:g.cat||"jine", name:g.name||(GOALS[g.cat]||GOALS.jine).n, desc:"", amount:g.target, year:yearNow()+Math.round(num(g.years)), when:""}); });
  (old.events||[]).forEach(e=>P.reminders.push({date:e.year? e.year+"-01-01":"", text:e.label||""}));
  P.note=old.note||""; P.updatedAt=D.now();
  return P;
}
const blankPerson=kind=>({id:D.uid(), kind, name:"", birthYear:"", net:"", gross:"", insYears:"", retireAge:65, kids:"", want:""});
const blankProduct=kind=>({id:D.uid(), kind, partner:"", partnerName:"", title:"", who:"rodina", monthly:"", monthlyPlus:"", employer:"", lump:"", years:"", rate:(KINDS[kind]||{}).rate??"", strategy:(KINDS[kind]||{}).strategy||"", wish:"", goal:(KINDS[kind]||KINDS.jine).goal, params:"", why:"", note:""});

/* ---------- Výpočty ---------- */
const adults=P=>P.people.filter(x=>x.kind==="adult");
const ageOf=x=>num(x.birthYear)? yearNow()-num(x.birthYear) : "";
const personName=(P,id)=>{ if(id==="rodina") return "rodina"; if(id==="rodice") return "rodiče"; const x=P.people.find(y=>y.id===id); return x? (x.name||"?") : (id||"rodina"); };
// Stejné vzorce jako Kalkulačky a Excel „Investiční kalkulačka na vše“ (js/fin.js): poplatek placená ÷ (1 + poplatek), vklad na začátku měsíce
/* Frekvence placení: částka v poli „monthly“ platí za zvolené období. Do měsíčních výdajů a součtů jde jen měsíční platba. */
const FREQ=[["m","měsíčně","/měs."],["q","čtvrtletně","/čtvrtletí"],["h","pololetně","/půl roku"],["y","ročně","/rok"],["o","jednorázově"," jednorázově"]];
const FPER={m:12,q:4,h:2,y:1,o:0};
const freqOf=x=>FREQ.find(f=>f[0]===x.freq)||FREQ[0], payM=x=>freqOf(x)[0]==="m"? num(x.monthly) : 0;
const payAmt=(x,plus)=>num(plus && num(x.monthlyPlus)? x.monthlyPlus : x.monthly);
const payTxt=(x,plus)=>payAmt(x,plus)? kc(payAmt(x,plus))+freqOf(x)[2] : "–";
const payMix=(L,plus)=>FREQ.map(f=>{ const v=L.filter(x=>freqOf(x)===f).reduce((s,x)=>s+payAmt(x,plus),0); return v? kc(v)+f[2] : ""; }).filter(Boolean).join(" + ")||kc(0)+"/měs.";
const offPay=P=>P.products.filter(x=>x.kind!=="hypo"&&freqOf(x)[0]!=="m"&&num(x.monthly));
// vývoj spoření: vlastní vklad v zadané frekvenci, příspěvky státu a zaměstnavatele měsíčně
function prodSim(x, plus){ const c=prodBase(x,plus), o={years:x.years, rate:x.rate, fee:x.fee, feeL:x.fee}, f=freqOf(x)[0];
  if(f==="m") return FIN.invest(Object.assign({pay:c.total, lump:x.lump},o));
  const a=FIN.invest(Object.assign({pay:f==="o"?0:payAmt(x,plus), per:f, lump:num(x.lump)+(f==="o"?payAmt(x,plus):0)},o)), b=FIN.invest(Object.assign({pay:c.emp+c.st},o));
  return {end:a.end+b.end, gain:a.gain+b.gain, rows:a.rows.map((q,i)=>({y:q.y, v:q.v+b.rows[i].v, paid:q.paid+b.rows[i].paid}))}; }
// renta z naspořených peněz: rovnoměrná výplata, bez dalšího výnosu
const rentYears=(P,x)=>x.rentY===""||x.rentY==null? num(P.payoutYears)||20 : num(x.rentY);
const rentOf=(P,x)=>{ const y=rentYears(P,x), v=["dps","dip"].includes(x.kind)&&y>0? prodCalc(x).fv/(y*12) : 0; return v>0? {y, v} : null; };
function prodCalc(pr, plus){ const b=prodBase(pr,plus); return Object.assign(b,{fv: num(pr.years)>0 && !["zivot","majetek","auto","odpovednost","cestovni","pece","hypo"].includes(pr.kind)? prodSim(pr,plus).end : 0}); }
// own = vlastní vklad přepočtený na měsíc
function prodBase(pr, plus){
  const own=payAmt(pr,plus)*FPER[freqOf(pr)[0]]/12, emp=num(pr.employer), st= pr.kind==="dps"? stateDps(own) : 0;
  return {own, emp, st, total:own+emp+st};
}
// Odpočet ze základu daně (DPS nad hranici příspěvku + DIP), roční strop na osobu
function taxBack(P, plus){
  let back=0;
  adults(P).forEach(a=>{ let d=0; P.products.filter(x=>x.who===a.id).forEach(x=>{ const c=prodCalc(x,plus); if(x.kind==="dps") d+=Math.max(0,c.own-DPS.cap)*12; if(x.kind==="dip") d+=c.own*12; }); back+=Math.min(DIP.limit,d)*DIP.tax/100; });
  return Math.round(back);
}
// Odhad starobního důchodu v dnešních cenách
function pension(a){
  const R=num(a.birthYear)? num(a.birthYear)+num(a.retireAge||65) : yearNow()+30;
  const g=num(a.gross), yrs=num(a.insYears)|| Math.max(0, num(a.retireAge||65)-20);
  if(!g) return null;
  const vz=Math.min(g,PENSION.rh1)*band1(R)/100 + Math.max(0,Math.min(g,PENSION.rh2)-PENSION.rh1)*PENSION.band2/100;
  const pv=Math.round(vz*pctYear(R)/100*yrs), vy=num(a.kids)*PENSION.vychovne;
  return {R, vz:Math.round(vz), pv, zv:PENSION.zv, vy, total:PENSION.zv+pv+vy, yrs, pct:pctYear(R), b1:band1(R)};
}
// Splátky závazků patří do výdajů samy; ručně zapsaný řádek „Splátky úvěrů“ platí, jen když je vyšší (nesčítá se s nimi)
const debtPay=P=>P.debts.reduce((s,x)=>s+num(x.pay),0), isPayRow=x=>/splátk/i.test(x.n||"");
function expRows(P){ const d=debtPay(P), i=P.expenses.findIndex(isPayRow), L=P.expenses.map((x,j)=>j===i? {n:x.n, v:Math.max(num(x.v),d)} : x); return i<0&&d? L.concat([{n:"Splátky úvěrů",v:d}]) : L; }
/* Peníze, které klient má dnes. Když pole chybí, vezme se majetek se stejným názvem (plány z dřívějška). */
const MONEY=[["free","Volné peníze",/^volné peníze|^hotovost/i],["pension","Úspory na důchod",/na důchod|penzijní/i],["invest","Investice",/invest|fondy|akcie/i]];
const moneyAuto=(P,k)=>P.assets.filter(x=>MONEY.find(m=>m[2].test(x.n||""))===MONEY.find(m=>m[0]===k)).reduce((s,x)=>s+num(x.v),0);
const moneyOf=(P,k)=>{ const v=(P.money||{})[k]; return v===""||v==null? moneyAuto(P,k) : num(v); };
function totals(P){
  const net=adults(P).reduce((s,a)=>s+num(a.net),0)+num(P.otherIncome), exp=expRows(P).reduce((s,x)=>s+num(x.v),0);
  const own=P.products.filter(x=>x.kind!=="hypo").reduce((s,x)=>s+payM(x),0);
  const bonus=P.products.reduce((s,x)=>{ const c=prodCalc(x); return s+c.emp+c.st; },0);
  const assets=P.assets.reduce((s,x)=>s+num(x.v),0), debts=P.debts.reduce((s,x)=>s+num(x.balance),0);
  return {net, exp, own, bonus, free:net-exp-own, assets, debts, worth:assets-debts, tax:taxBack(P)};
}
function partnersOf(P){
  const keys=[]; P.products.forEach(x=>{ const k=x.partner||(x.partnerName?"x:"+x.partnerName:""); if(k && !keys.includes(k)) keys.push(k); });
  (P.extraPartners||[]).forEach(k=>{ if(!keys.includes(k)) keys.push(k); });
  return keys.filter(k=>!(P.hiddenPartners||[]).includes(k));
}
// Produkty bez partnera mají vlastní stránku podle druhu ("k:dps"); jde skrýt stejně jako stránka partnera
const ownPartner=x=>x.partner||(x.partnerName?"x:"+x.partnerName:"");
const kindPages=P=>[...new Set(P.products.filter(x=>!ownPartner(x)).map(x=>"k:"+x.kind))].filter(k=>!(P.hiddenPartners||[]).includes(k));
const partnerInfo=k=>{ if(!k) return null; if(k.startsWith("x:")) return {n:k.slice(2), logo:"", about:[]}; return T().partners[k]||null; };
function logoHtml(k, style){ const p=partnerInfo(k); if(!p) return ""; return p.logo? `<img src="${IMG}${p.logo}" alt="${h(p.n)}" ${style?`style="${style}"`:""}>` : `<span>${h(p.n)}</span>`; }

/* ---------- QR (QR Platba / SPAYD) ---------- */
function toIBAN(acc){
  const s=String(acc||"").replace(/\s/g,"").toUpperCase();
  if(/^CZ\d{22}$/.test(s)) return s;
  const m=s.match(/^(?:(\d{1,6})-)?(\d{2,10})\/(\d{4})$/); if(!m) return "";
  const bban=m[3]+(m[1]||"").padStart(6,"0")+m[2].padStart(10,"0");
  const rem=BigInt(bban+"123500")%97n; return "CZ"+String(98n-rem).padStart(2,"0")+bban;
}
function spayd(q){
  const iban=toIBAN(q.acc); if(!iban) return "";
  const clean=v=>String(v||"").replace(/\*/g,"").normalize("NFD").replace(/[̀-ͯ]/g,"").slice(0,60);
  let s=`SPD*1.0*ACC:${iban}`; if(num(q.amt)) s+=`*AM:${num(q.amt).toFixed(2)}`; s+="*CC:CZK";
  if(q.vs) s+=`*X-VS:${String(q.vs).replace(/\D/g,"").slice(0,10)}`; if(q.ss) s+=`*X-SS:${String(q.ss).replace(/\D/g,"").slice(0,10)}`; if(q.ks) s+=`*X-KS:${String(q.ks).replace(/\D/g,"").slice(0,4)}`;
  if(q.msg) s+=`*MSG:${clean(q.msg)}`; return s;
}
function qrSvg(text){ if(!text || !window.qrcode) return ""; const q=qrcode(0,"M"); q.addData(text); q.make(); return q.createSvgTag({cellSize:4, margin:0, scalable:true}); }

/* ---------- Stránky dokumentu ---------- */
/* Když se obsah stránky nevejde (hodně produktů, dlouhý text), zmenší se, aby nepřekryl patičku. */
const FIT=`(function(){ function fit(){ var mm=document.createElement("div"); mm.style.height="100mm"; document.body.appendChild(mm); var MM=mm.getBoundingClientRect().height/100; mm.remove();
  document.querySelectorAll(".page").forEach(function(pg){ var pin=pg.querySelector(":scope>.pin");
    if(!pin){ pin=document.createElement("div"); pin.className="pin"; [].slice.call(pg.children).filter(function(c){ return !c.classList.contains("head")&&!c.classList.contains("foot"); }).forEach(function(c){ pin.appendChild(c); }); pg.insertBefore(pin, pg.querySelector(":scope>.foot")); }
    pin.style.zoom=1; pin.style.width="";
    var w0=pin.offsetWidth, limit=pg.getBoundingClientRect().bottom-23*MM, r=pin.getBoundingClientRect(); if(r.bottom<=limit) return;
    var s=Math.max(.62,(limit-r.top)/r.height); for(var i=0;i<3;i++){ pin.style.zoom=s; pin.style.width=(w0/s)+"px"; r=pin.getBoundingClientRect(); if(r.bottom<=limit) break; s=Math.max(.62,s*(limit-r.top)/r.height-.01); } }); }
  window.FPFIT=fit; if(document.fonts&&document.fonts.ready) document.fonts.ready.then(fit); window.addEventListener("load",fit); fit(); })();`;
/* Stránky plánu v pořadí pro tisk: [{k, n, html, off}]. Čísla stránek a kapitol se doplní až po seřazení. */
function docPages(P, ex){
  ex=ex||{}; const t=totals(P), A=adults(P), kids=P.people.filter(x=>x.kind==="child");
  const mm=+P.date.slice(5,7), yy=P.date.slice(0,4), foottxt=`${h(P.names)} · ${String(mm).padStart(2,"0")}/${yy}`;
  const me=(window.EXTRA&&EXTRA.meOf())||{}, a0=P.adviser||{}, adv={name:a0.name||me.name||"", phone:a0.phone||me.phone||"", email:a0.email||me.email||""}, aw=adv.name.trim().split(/\s+/), advF=!!adv.name && D.genderOf({firstName:aw.slice(0,-1).join(" ")||aw[0], lastName:aw.length>1?aw[aw.length-1]:""})==="z";
  const foot=()=>`<div class="foot"><img src="${IMG}logo_profifp.svg" alt=""><span>${foottxt}</span><span class="pg">@@PG@@</span></div>`;
  const head=(title,sub,icon,numTxt)=>`<div class="head"><span class="num">${numTxt||"@@CH@@"}</span><h2>${title}</h2><p>${sub}</p>${icon?`<svg class="ill" viewBox="0 0 64 64"><use href="#i-${icon}"/></svg>`:""}</div>`;
  const page=(col,inner)=>`<section class="page" style="--c:var(--${col});--cs:var(--${col}s)">${inner}${foot()}</section>`;
  const pages=[], add=(k,n,html,off)=>pages.push({k,n,html,off:!!off||(P.hiddenPages||[]).includes(k)});

  /* 1 titulka */
  const chips=[["teal","wallet","Rozpočet a rezerva"],["coral","umbrella","Zajištění rodiny"],["violet","chair","Důstojný důchod"],["amber","hourglass","Plán v čase"]];
  add("cover","Titulní strana",`<section class="page cover"><div class="top"></div><div class="txt">
    <span style="display:inline-block;background:var(--blue);color:#fff;font-weight:700;font-size:8pt;letter-spacing:.15em;padding:1mm 3mm;border-radius:4mm;margin-bottom:6mm">${MONTHS[mm-1].toUpperCase()} ${yy}</span>
    <h1>Váš<br>finanční<br>plán</h1><div class="who">${h(P.names)}</div>${P.subtitle?`<div style="color:var(--muted);margin-top:1mm">${h(P.subtitle)}</div>`:""}</div>
    <svg class="ill" viewBox="0 0 200 170"><circle cx="112" cy="80" r="74" fill="#fff"/><g transform="translate(58,18) scale(1.7)" style="--c:#1B2A5C;--cs:#BFE3F4"><use href="#i-house" width="64" height="64"/></g><g transform="translate(28,92) scale(1.15)" style="--c:#2A9D8F;--cs:#E2F3F0"><use href="#i-family" width="64" height="64"/></g><g transform="translate(130,100) scale(.9)" style="--c:#E76F51;--cs:#FCEBE5"><use href="#i-piggy" width="64" height="64"/></g><rect x="10" y="164" width="190" height="4" rx="2" fill="#1B2A5C" opacity=".15"/></svg>
    <div class="chips">${chips.map(([c,i,n])=>`<div class="chip" style="background:var(--${c}s);--c:var(--${c});--cs:#fff"><svg><use href="#i-${i}"/></svg>${n}</div>`).join("")}</div>
    <div class="motto">„Pojďme přinést maximálnímu počtu klientů<br>profesionální finanční poradenství.“</div>
    <div class="bottom"><img src="${IMG}logo_profifp.svg" alt="ProfiFP"><div class="adv"><b>${h(adv.name||"")}</b><br>${advF?"finanční poradkyně ProfiFP<br>vázaná zástupkyně registrovaná u ČNB":"finanční poradce ProfiFP<br>vázaný zástupce registrovaný u ČNB"}<br>${[adv.phone,adv.email].filter(Boolean).map(h).join(" · ")}<br>www.profifp.cz</div></div></section>`);

  /* 2 cíle */
  const hh=P.people.filter(x=>x.name).map(x=>h(x.name)+(ageOf(x)!==""?" "+ageOf(x):"")).join(" · ");
  const have=[["Rezerva",num(P.reserveNow)],["Volné peníze",moneyOf(P,"free")],["Úspory na důchod",moneyOf(P,"pension")],["Aktuální investice",moneyOf(P,"invest")]].filter(x=>x[1]>0);
  const goals=P.goals.slice().sort((a,b)=>(num(a.prio)||99)-(num(b.prio)||99));
  add("cile","Vaše cíle",page("blue", head("Vaše cíle","Co je pro vás důležité a v jakém pořadí to budeme řešit.","target")+`
    <div class="grid3" style="margin-bottom:${have.length?4:7}mm">
      <div class="card tint" style="--cs:var(--teals)"><div class="row"><svg class="ic" style="--c:var(--teal);--cs:#fff;width:11mm;height:11mm"><use href="#i-family"/></svg><div><div class="lab">Domácnost</div><div style="font-weight:700;color:var(--navy)">${hh||h(P.names)}</div></div></div></div>
      <div class="card tint" style="--cs:var(--leafs)"><div class="row"><svg class="ic" style="--c:var(--leaf);--cs:#fff;width:11mm;height:11mm"><use href="#i-wallet"/></svg><div><div class="lab">Čisté příjmy</div><div style="font-weight:700;color:var(--navy)">${kc(t.net)} / měsíc</div></div></div></div>
      <div class="card tint" style="--cs:var(--violets)"><div class="row"><svg class="ic" style="--c:var(--violet);--cs:#fff;width:11mm;height:11mm"><use href="#i-house"/></svg><div><div class="lab">Výdaje</div><div style="font-weight:700;color:var(--navy)">${kc(t.exp)} / měsíc</div></div></div></div></div>
    ${have.length?`<div style="display:grid;grid-template-columns:repeat(${have.length},1fr);gap:4mm;margin-bottom:7mm">${have.map(([n,v])=>`<div class="card line" style="padding:3.5mm 3.5mm"><div class="lab" style="font-size:6.6pt;letter-spacing:.04em;white-space:nowrap">${n}</div><div class="val" style="font-size:14pt">${kc(v)}</div></div>`).join("")}</div>`:""}
    ${goals.map((g,i)=>{ const G=GOALS[g.cat]||GOALS.jine; return `<div class="goal" style="background:var(--${G.c}s);--c:var(--${G.c});--cs:#fff"><div class="prio" style="background:var(--${G.c})">${i+1}</div>${GICONS.draw(g,G.ic,"ic")}<div><div class="t">${h(g.name||G.n)}</div><div class="s">${h(g.desc||"")}</div></div><div class="amt">${num(g.amount)?kc(g.amount):h(g.when||"")}<small>${num(g.year)?"v roce "+num(g.year):h(num(g.amount)?g.when||"":"")}</small></div></div>`; }).join("")||`<p class="note">Cíle doplníme na schůzce.</p>`}
    ${P.debts.length?`<div style="margin-top:6mm">
      <div class="card line"><div class="lab">Závazky</div><div class="val" style="font-size:15pt">${mil(t.debts)} Kč</div><div class="sub">${P.debts.map(x=>`${h(x.n)}${num(x.rate)?" "+String(x.rate).replace(".",",")+" %":""}${num(x.pay)?", splátka "+kc(x.pay):""}${x.fixTo?", fixace do "+D.fmtDate(x.fixTo):""}`).join(" · ")}</div></div></div>`:""}`));

  /* 3 rozpočet */
  const sumG=gs=>P.products.filter(x=>gs.includes(x.goal) && x.kind!=="hypo").reduce((s,x)=>s+payM(x),0);
  // když se skupina platí jen ročně, čtvrtletně apod., ukáže se tato platba místo nuly
  const sumTxt=(gs,v)=>{ const L=offPay(P).filter(x=>gs.includes(x.goal)); return v||!L.length? kc(v) : payMix(L); };
  const longT=sumG(["duchod","deti","investice"]), midT=sumG(["bydleni","auto","jine"]), res=sumG(["rezerva"]), base=sumG(["rizika","pece"]);
  const descOf=gs=>[...new Set(P.products.filter(x=>gs.includes(x.goal)&&x.kind!=="hypo"&&num(x.monthly)).map(x=>(x.title||KINDS[x.kind].n.replace(/ \(.*\)/,"")).toLowerCase()))].slice(0,3).join(", ").replace(/^(.{52}).+$/,"$1…");
  const ex2=expRows(P).filter(x=>num(x.v)>0).sort((a,b)=>num(b.v)-num(a.v)), exTot=ex2.reduce((s,x)=>s+num(x.v),0)||1, barCols=["#1B2A5C","#2A9D8F","#1BA3D9","#E39B2D","#7B6CB0","#9AA3B2","#4C9F70","#E76F51"];
  let bx=0; const bars=ex2.map((x,i)=>{ const w=num(x.v)/exTot*520, s=`<rect x="${bx}" y="0" width="${Math.max(1,w-2)}" height="24" fill="${barCols[i%8]}"/>${w>70?`<text x="${bx+8}" y="16" fill="#fff" font-weight="600">${h(x.n.split(" ")[0])} ${nf(x.v)}</text>`:""}`; bx+=w; return s; }).join("");
  const resMonths=t.net? num(P.reserveNow)/t.net : 0, inPlan=t.own, pctPlan=t.net? Math.round(inPlan/t.net*100) : 0;
  const row=(y,fill,dot,title,desc,v)=>`<rect x="64" y="${y}" width="392" height="38" rx="8" fill="${fill}"/><circle cx="86" cy="${y+19}" r="9" fill="${dot}"/><text x="104" y="${y+16}" fill="#1B2A5C" font-weight="700">${title}</text><text x="104" y="${y+31}" fill="#717A8C" font-size="10.5">${h(desc)}</text><text x="440" y="${y+24}" text-anchor="end" fill="#1B2A5C" font-weight="700" font-size="14">${v}</text>`;
  add("rozp","Rozpočtový domeček",page("teal", head("Váš rozpočtový domeček","Nejdřív pevné základy, pak rezerva, a teprve potom přání.","wallet")+`
    <svg viewBox="0 0 520 330" width="100%" style="display:block;margin:0 0 5mm"><g font-family="Inter">
      <polygon points="260,6 504,96 16,96" fill="#1B2A5C"/><rect x="370" y="22" width="26" height="44" fill="#1B2A5C"/>
      <text x="260" y="70" text-anchor="middle" fill="#fff" font-size="14" font-weight="700" letter-spacing="1.5">PŘÍJEM ${kc(t.net)}</text>
      <rect x="44" y="96" width="432" height="188" fill="#F6F7FA"/><g font-size="13">
      ${row(108,"#EEEBF7","#7B6CB0","Dlouhodobá přání",descOf(["duchod","deti","investice"])||"důchod, děti, investice",sumTxt(["duchod","deti","investice"],longT))}
      ${row(152,"#E5F3EB","#4C9F70","Střednědobá přání",descOf(["bydleni","auto","jine"])||"bydlení, auto, větší nákupy",sumTxt(["bydleni","auto","jine"],midT))}
      ${row(196,"#E2F2FA","#1BA3D9","Rezerva",descOf(["rezerva"])||"dostupná do pár dní",sumTxt(["rezerva"],res))}
      ${row(240,"#ECEEF2","#9AA3B2","Osobní spotřeba",ex2.slice(0,4).map(x=>x.n.toLowerCase()).join(", ").replace(/^(.{52}).+$/,"$1…"),kc(t.exp))}</g>
      <rect x="20" y="284" width="480" height="40" rx="6" fill="#2A9D8F"/><text x="40" y="309" fill="#fff" font-size="13" font-weight="700" letter-spacing="1.2">ZÁKLADY · ZAJIŠTĚNÍ PŘÍJMŮ A MAJETKU</text><text x="480" y="309" text-anchor="end" fill="#fff" font-size="14" font-weight="700">${sumTxt(["rizika","pece"],base)}</text></g></svg>
    ${ex2.length?`<h3 style="margin-top:0">Kam jdou peníze z osobní spotřeby</h3><svg viewBox="0 0 520 26" width="100%" style="display:block"><g font-family="Inter" font-size="10.5">${bars}</g></svg><div class="fpleg">${ex2.map((x,i)=>`<span><i style="width:2.4mm;height:2.4mm;border-radius:50%;background:${barCols[i%8]}"></i>${h(x.n.toLowerCase())} ${nf(x.v)}</span>`).join("")}</div>`:""}
    <div class="grid3" style="margin-top:4mm">
      <div class="card tint"><div class="lab">Do plánu</div><div class="val">${kc(inPlan)}</div><div class="sub">${pctPlan} % příjmu, ideál 10 až 20 %${offPay(P).length?"<br>mimo to "+payMix(offPay(P)):""}</div></div>
      <div class="card ${t.free<0?"warn":"ok"}"><div class="lab">Zůstává volně</div><div class="val">${kc(t.free)}</div><div class="sub">${t.free<0?"výdaje a plán převyšují příjem":"část na účet jako hotovost po ruce"}</div></div>
      <div class="card ${resMonths>=3?"ok":"warn"}"><div class="lab">Rezerva dnes</div><div class="val">${resMonths.toLocaleString("cs-CZ",{maximumFractionDigits:1})}× příjem</div><div class="sub">${t.net?`máte ${kc(P.reserveNow)}, doporučeno ${kc(t.net*3)} (3 čisté měsíční příjmy)`:"doporučené jsou 3 čisté měsíční příjmy"}</div></div></div>`));

  /* 4 graf života */
  const main=A.find(a=>num(a.net))||A[0];
  if(main && num(main.net)){
    const need=num(main.net), pen=pension(main), est=P.est, want=num(main.want)||Math.round(need*0.7);
    const rows=[["Pracovní neschopnost",need*est.pn/100,need],["Invalidita 1. stupně",need*est.inv1/100,need],["Invalidita 3. stupně",need*est.inv3/100,need],["Úmrtí (rodina)",need*est.death/100,need]];
    if(pen) rows.push(["Důchod",pen.total,want]);
    const bar=(r,i)=>{ const w=Math.max(4,Math.min(200,r[1]/r[2]*200)); return `<g transform="translate(0,${i*34})"><text x="0" y="16" fill="#243047" font-weight="600">${r[0]}</text><rect x="170" y="4" width="200" height="16" rx="4" fill="${r[0]==="Důchod"?"#EEEBF7":"#E2F2FA"}"/><rect x="170" y="4" width="${w}" height="16" rx="4" fill="${r[0]==="Důchod"?"#7B6CB0":"#1BA3D9"}"/><text x="520" y="16" text-anchor="end" fill="#D9614C" font-weight="700">${r[2]-r[1]>0?"chybí "+kc(r[2]-r[1]):"pokryto"}</text></g>`; };
    const debtPay=P.debts.reduce((s,x)=>s+num(x.pay),0);
    add("zivot","Graf života",page("coral", head("Graf života","Příjem roste s prací. Nemoc, úraz, invalidita nebo úmrtí ho ale mohou <b>kdykoliv přerušit</b>.","chart")+`
      ${FPG.life({net:need, pn:need*num(est.pn)/100, inv1:need*num(est.inv1)/100, inv3:need*num(est.inv3)/100, death:need*num(est.death)/100, care:[CARE[2][1],CARE[3][1]], pen:pen?pen.total:0, debts:t.debts})}
      <h3>Kolik by ${h(main.name||"vám")} chybělo každý měsíc</h3>
      <svg viewBox="0 0 520 ${rows.length*34+16}" width="100%" style="display:block"><g font-family="Inter" font-size="10.5">${rows.map(bar).join("")}
        <text x="170" y="${rows.length*34+12}" fill="#717A8C" font-size="9"><tspan fill="#1BA3D9">■</tspan> dá stát<tspan dx="14" fill="#C9D3E0">■</tspan> potřeba ${kc(need)}${pen?` (v důchodu ${kc(want)})`:""}</text></g></svg>
      <p class="note">${debtPay?`A k tomu stále běží splátky úvěrů ${kc(debtPay)}. `:""}Částky od státu jsou orientační odhad podle současných pravidel.</p>`));
  }

  /* 5 zajištění */
  const RISKS=riskList(P).map(r=>[r.k,r.pdf||r.n||"Další riziko",r.why,r]);
  const ins=P.people.filter(x=>x.kind!=="parent");
  const rv=(pid,k)=>((P.risks||{})[pid]||{})[k];
  const usedRisks=RISKS.filter(([k])=>ins.some(x=>num(rv(x.id,k))));
  if(usedRisks.length){
    const lifeP=P.products.filter(x=>x.kind==="zivot");
    const perWho={}; lifeP.forEach(x=>{ (perWho[x.who]=perWho[x.who]||[]).push(x); });
    const recP=[...new Set([...lifeP.map(x=>x.partner||(x.partnerName?"x:"+x.partnerName:"")).filter(Boolean), P.altPartner].filter(Boolean))].slice(0,3);
    add("zaj","Co je potřeba zajistit",page("coral", head("Co je potřeba zajistit","Hlavně to, co by rodinu finančně položilo: úvěry a příjem až do penze.","umbrella")+`
      <table style="font-size:9.3pt"><tr><th>Riziko</th>${ins.map(x=>`<th class="r">${h(x.name||"?")}</th>`).join("")}<th>Proč</th></tr>
      ${usedRisks.map(([k,n,why,R])=>`<tr><td><span class="dot"></span><b>${h(n)}</b>${(P.recNotes||{})[k]?`<div style="font-size:7.8pt;color:var(--muted);line-height:1.35;white-space:pre-wrap;max-width:60mm;margin-left:4.6mm">${h(P.recNotes[k])}</div>`:""}</td>${ins.map(x=>`<td class="r">${k==="inv"&&num(rv(x.id,k))?"až ":""}${riskFmt(R,rv(x.id,k),rv(x.id,"tnp"))}</td>`).join("")}<td>${h(why)}</td></tr>`).join("")}</table>
      <p class="note" style="margin-top:2mm">Částky v Kč.${P.showCare?" Dlouhodobá péče má v plánu vlastní stránku.":""}${P.riskNote?" "+h(P.riskNote):""}</p>
      ${Object.keys(perWho).length?`<div class="grid3" style="margin-top:5mm">${Object.entries(perWho).slice(0,3).map(([w,v])=>`<div class="card tint" style="text-align:center"><div class="lab">${h(personName(P,w))}</div><div class="val" ${v.some(x=>freqOf(x)[0]!=="m")?'style="font-size:13pt"':""}>${v.some(x=>freqOf(x)[0]!=="m")?payMix(v):kc(v.reduce((s,x)=>s+num(x.monthly),0))}</div><div class="sub">${v.some(x=>freqOf(x)[0]!=="m")?"platba":"měsíčně"}</div></div>`).join("")}</div>`:""}
      <p style="margin-top:5mm;font-size:9pt;color:var(--muted)">Dá se pojistit i víc: hospitalizace, denní odškodné za úraz, pojištění na cesty, auto, odpovědnost v zaměstnání nebo pojištění schopnosti splácet úvěr.</p>
      ${recP.length?`<h3 style="margin-top:4mm">Doporučení partneři</h3><div class="grid2">${recP.map((k,i)=>`<div class="card line" style="display:flex;gap:4mm;align-items:center">${logoHtml(k,"height:12mm;max-width:30mm")}<div style="font-size:8.6pt"><b style="color:var(--navy)">${h(partnerInfo(k).n)}</b><br>${i===0&&lifeP.length?"navržené řešení, detail na stránce produktu":"alternativa s podobným krytím pro porovnání"}</div></div>`).join("")}</div>`:""}`));
  }

  /* porovnání se současnou pojistkou: jen když jsou vyplněné její částky */
  if(hasNow(P)){
    const who=ins.filter(x=>RISKS.some(([k])=>num(nowOf(P,x.id)[k])));
    const all=[], fam=P.products.filter(y=>y.kind==="zivot"&&y.who==="rodina"&&num(y.monthly));
    add("porov","Porovnání se současnou pojistkou",page("coral", head("Vaše pojistka dnes a náš návrh",P.nowName?`Současná smlouva: ${h(P.nowName)}. Kde stačí a kde by peníze chyběly.`:"Kde současná smlouva stačí a kde by peníze chyběly.","shield")+who.map((x,i)=>{
      const N=nowOf(P,x.id), L=RISKS.filter(([k])=>num(N[k])||num(rv(x.id,k))), own=P.products.filter(y=>y.kind==="zivot"&&y.who===x.id&&num(y.monthly)), odd=own.some(y=>freqOf(y)[0]!=="m"), pay=odd?0:own.reduce((s,y)=>s+num(y.monthly),0);
      const rows=L.map(([k,n,,R])=>({n, u:R.u, a:num(N[k]), b:num(rv(x.id,k)), pa:k==="tn"?num(N.tnp):0, pb:k==="tn"?num(rv(x.id,"tnp")):0, note:(P.riskNotes||{})[k]})); all.push(...rows);
      return `<h3 style="margin-top:${i?6:0}mm">${h(x.name||"?")}</h3>${FPG.compare(rows,{la:"Dnes", lb:"Doporučeno", plan:true, hi:P.cmpHi!==false, pay:num(N.pay)?[num(N.pay), pay, odd?payMix(own):fam.length?"celá rodina "+payMix(fam):""]:null})}`; }).join("")+`
      <p class="note">Částky v Kč podle údajů ze současné smlouvy.${FPG.progNote(all)} Samotné částky nestačí: před změnou porovnáme i rozsah krytí, výluky, čekací doby a zdravotní stav. Současnou smlouvu neukončujte dřív, než začne platit nová.</p>`));
  }

  /* 6 dlouhodobá péče */
  {
    add("pece","Dlouhodobá péče",page("teal", head("Dlouhodobá péče","Co když někdo z rodiny přestane být soběstačný? Péče stojí desítky tisíc měsíčně a stát pokryje jen část.","care")+`
      <div class="grid3"><div class="card"><div class="lab">Domov pro seniory</div><div class="val">30–100 tis.</div><div class="sub">Kč měsíčně podle typu a místa</div></div>
      <div class="card"><div class="lab">Pečovatelská služba</div><div class="val">15–25 tis.</div><div class="sub">Kč měsíčně</div></div>
      <div class="card ok"><div class="lab">Příspěvek na péči</div><div class="val">až 27 tis.</div><div class="sub">Kč, IV. stupeň, péče doma</div></div></div>
      <h3>Příspěvek na péči od státu (dospělí)</h3>
      <div class="grid3" style="grid-template-columns:repeat(4,1fr);gap:3mm">${CARE.map(([n,v],i)=>`<div class="card" style="padding:3mm 4mm"><div class="lab">${n}</div><div class="val" style="font-size:14pt">${kc(v)}</div>${i===3?`<div class="sub">v zařízení 23 000 Kč</div>`:""}</div>`).join("")}</div>
      <h3>Kdo to dnes zaplatí?</h3>
      <svg viewBox="0 0 520 70" width="100%" style="display:block"><g font-family="Inter" font-size="11"><rect x="0" y="10" width="520" height="30" rx="8" fill="#ECEEF2"/><rect x="0" y="10" width="171" height="30" rx="8" fill="#2A9D8F"/><text x="12" y="30" fill="#fff" font-weight="700">stát 14 800 Kč</text><text x="183" y="30" fill="#D9614C" font-weight="700">rodina doplácí 30 200 Kč: úspory, partner, děti</text><text x="0" y="62" fill="#717A8C" font-size="9.5">Příklad: domov za 45 000 Kč měsíčně, příspěvek ve III. stupni.</text></g></svg>
      <div class="grid2" style="margin-top:6mm">
        <div class="card tint"><div class="row" style="margin-bottom:2mm"><svg style="width:12mm;height:12mm;flex:none;--c:var(--teal);--cs:#fff"><use href="#i-shield"/></svg><div class="lab">${h(A.map(a=>a.name).filter(Boolean).join(" a ")||"Vy")}</div></div>
          <p style="margin:0 0 2mm">Zajistit <b>rentu ${kc(num(P.careRent)||15000)} měsíčně</b> při ztrátě soběstačnosti.</p></div>
        ${P.showParents?`<div class="card" style="background:var(--ambers)"><div class="row" style="margin-bottom:2mm"><svg style="width:12mm;height:12mm;flex:none;--c:var(--amber);--cs:#fff"><use href="#i-family"/></svg><div class="lab">A co vaši rodiče?</div></div>
          <p style="margin:0">Když rodič přestane být soběstačný, péče většinou padne na vás. Kvůli tomu pak jeden z vás zkrátí úvazek nebo odejde z práce. Pojištění dlouhodobé péče pro rodiče chrání <b>váš příjem</b>. Rádi to s nimi probereme.</p></div>`:""}</div>
      <p class="note">Výši příspěvku na péči a ceny služeb vždy ověřujeme podle aktuálního roku.</p>`), !P.showCare);
  }

  /* 7 důchod */
  const pens=A.map(a=>({a, p:pension(a), want:num(a.want)})).filter(x=>x.p||x.want);
  if(pens.length){
    const gap=x=>Math.max(0,x.want-(x.p?x.p.total:0)), gapT=pens.reduce((s,x)=>s+gap(x),0), sumW=pens.reduce((s,x)=>s+x.want,0), sumS=pens.reduce((s,x)=>s+(x.p?x.p.total:0),0);
    const Rmax=Math.max(...pens.map(x=>x.p? x.p.R : yearNow()+30)), years=Rmax-yearNow();
    const cap=gapT*12*num(P.payoutYears), capInf=cap*Math.pow(1+num(P.inflation)/100, years);
    const dprods=P.products.filter(x=>x.goal==="duchod");
    const line=(x,plus)=>{ const c=prodCalc(x,plus); return `<tr><td>${h((x.title||KINDS[x.kind].n.split(" (")[0]))} · ${h(personName(P,x.who))}: ${freqOf(x)[0]==="m"?nf(c.own):payTxt(x,plus)}${c.emp?" + "+nf(c.emp)+" zaměstn.":""}${c.st?" + "+nf(c.st)+" stát":""}</td><td class="r">${mil(c.fv)}</td></tr>`; };
    const sum=plus=>dprods.reduce((s,x)=>s+prodCalc(x,plus).fv,0);
    const hasPlus=dprods.some(x=>num(x.monthlyPlus)), pB=capInf? sum(false)/capInf*100 : 0, pP=capInf? sum(true)/capInf*100 : 0;
    const card=(plus,cls)=>`<div class="card ${cls}"><div class="lab">${plus?"Varianta Plus":"Základní plán"} · ${payMix(dprods,plus)}</div><table style="font-size:8.8pt;margin-top:1mm">${dprods.map(x=>line(x,plus)).join("")}<tr class="sum"><td>Naspořeno</td><td class="r">${mil(sum(plus))}</td></tr>${num(P.payoutYears)&&sum(plus)?`<tr><td>Renta po dobu ${rokyG(P.payoutYears)}</td><td class="r"><b>${kc(sum(plus)/num(P.payoutYears)/12)}/měs.</b></td></tr>`:""}</table>
      <div style="margin-top:2mm"><div style="height:4mm;background:${plus?"#fff":"#EEEBF7"};border-radius:2mm"><div style="width:${Math.min(100,plus?pP:pB)}%;height:4mm;background:var(--${plus?"green":"violet"});border-radius:2mm"></div></div><div class="sub" style="margin-top:1mm"><b style="color:var(--${plus?"green":"navy"})">${Math.round(plus?pP:pB)} %</b> cíle${plus&&taxBack(P,true)?`, navíc ${kc(taxBack(P,true))} ročně zpět na dani`:""}</div></div></div>`;
    add("duch","Důchod",page("violet", head("Klidný a důstojný důchod","V roce 2045 připadnou na jednoho důchodce jen 2 pracující. V roce 1980 jich bylo přes 4.","chair")+`
      <table><tr><th></th>${pens.map(x=>`<th class="r">${h(x.a.name||"?")}${x.p?` (${x.p.R})`:""}</th>`).join("")}${pens.length>1?`<th class="r">Celkem</th>`:""}</tr>
      <tr><td>Chcete měsíčně (dnešní ceny)</td>${pens.map(x=>`<td class="r">${kc(x.want)}</td>`).join("")}${pens.length>1?`<td class="r">${kc(sumW)}</td>`:""}</tr>
      <tr><td>Stát dá (odhad)</td>${pens.map(x=>`<td class="r">${x.p?kc(x.p.total):"–"}</td>`).join("")}${pens.length>1?`<td class="r">${kc(sumS)}</td>`:""}</tr>
      <tr class="sum"><td>Chybí měsíčně</td>${pens.map(x=>`<td class="r red">${kc(gap(x))}</td>`).join("")}${pens.length>1?`<td class="r red">${kc(gapT)}</td>`:""}</tr></table>
      <h3>Kolik naspořit, krok za krokem</h3>
      <div class="step"><div class="b"><div class="n">1 · RENTA ${num(P.payoutYears)} LET</div><div class="v">${mil(cap)} Kč</div><div class="d">${nf(gapT)} × 12 × ${num(P.payoutYears)}</div></div><div class="ar">→</div>
        <div class="b"><div class="n">2 · INFLACE ${String(num(P.inflation)).replace(".",",")} %</div><div class="v">${mil(capInf)} Kč</div><div class="d">v cenách roku ${Rmax}</div></div></div>
      ${dprods.length?`<div class="grid2" style="margin-top:6mm">${card(false,"")}${hasPlus?card(true,"ok"):""}</div>
      ${hasPlus?`<p style="font-size:9pt;margin-top:4mm">Doporučujeme začít rovnou Variantou Plus. Pozdější navyšování se odkládá a každý rok bez spoření se pak dohání draze.</p>`:""}`:""}
      <p class="note">Státní důchod: orientační výpočet podle zákona o důchodovém pojištění (${SRC_PENSION}: základní výměra ${nf(PENSION.zv)} Kč, redukční hranice ${nf(PENSION.rh1)} a ${nf(PENSION.rh2)} Kč, ${pens.filter(x=>x.p).map(x=>`${h(x.a.name)} ${x.p.yrs} let pojištění × ${x.p.pct.toLocaleString("cs-CZ",{maximumFractionDigits:3})} %`).join(", ")}), v dnešních cenách. Skutečný důchod závisí na výdělcích za celou kariéru. Modelové zhodnocení: DPS 6 %, akciové fondy 8 % ročně, výnosy nejsou zaručené.${dprods.length?" Renta je naspořená částka rozdělená na stejné měsíční výplaty, bez dalšího výnosu, před zdaněním a v budoucích cenách.":""}</p>`));
  }

  /* 8 plán v čase */
  const tl=P.products.filter(x=>num(x.monthly)||num(x.lump));
  if(tl.length){
    const end=x=>yearNow()+Math.max(1,Math.round(num(x.years)||Math.max(1,(Math.max(...adults(P).map(a=>num(a.birthYear)?num(a.birthYear)+num(a.retireAge||65):0))||yearNow()+30)-yearNow())));
    const y1=Math.max(yearNow()+5,...tl.map(end)), y0=yearNow(), W=500, X=y=>(y-y0)/(y1-y0)*478;
    const ticks=[y0]; const st=Math.max(1,Math.round((y1-y0)/4)); for(let y=y0+st;y<y1-1;y+=st) ticks.push(y); ticks.push(y1);
    const arrows=tl.slice(0,8).map(x=>{ const G=GOALS[x.goal]||GOALS.jine, gl=P.goals.filter(g=>g.cat===x.goal), col=HEX[G.c]||HEX.navy, xe=Math.max(40,X(end(x))), c=prodCalc(x), inside=xe>300;
      const label=x.wish||(KINDS[x.kind]||KINDS.jine).n;
      return `<div class="arw"><div class="lg">${logoHtml(x.partner||(x.partnerName?"x:"+x.partnerName:""))}</div><div><div class="meta"><span><b>${h(personName(P,x.who))}</b> · ${num(x.monthly)?payTxt(x):kc(x.lump)+" jednorázově"}${c.emp+c.st?` + ${kc(c.emp+c.st)}${freqOf(x)[0]==="m"?"":"/měs."} příspěvky`:""}${x.strategy?" · "+h(x.strategy):""}</span><span><b>${h(osaNote(x))}</b></span></div>
        <svg viewBox="0 0 500 30" width="100%"><path d="M0,3 H${xe-22} L${xe},15 L${xe-22},27 H0 Z" fill="${col}"/><text x="${inside?12:xe+10}" y="19" fill="${inside?"#fff":"#1B2A5C"}" font-family="Inter" font-size="10.5">${h(label)}</text></svg></div>
        ${x.icon||x.img? `<span style="--c:var(--${G.c})">${GICONS.draw(x,G.ic,"goalic")}</span>` : gl.length===1&&(gl[0].icon||gl[0].img)? `<span style="--c:var(--${G.c})">${GICONS.draw(gl[0],G.ic,"goalic")}</span>` : `<svg class="goalic" style="--c:var(--${G.c});--cs:var(--${G.c}s)"><use href="#i-${G.ic}"/></svg>`}</div>`; }).join("");
    add("cas","Finanční plán v čase",page("amber", head("Finanční plán v čase","Každá šipka je jeden produkt. Na jejím konci je vaše splněné přání nebo potřeba.","hourglass")+`
      <div class="arw" style="margin-bottom:3mm"><div></div><svg viewBox="0 0 500 22" width="100%"><g font-family="Inter" font-size="10" fill="#717A8C"><line x1="0" y1="6" x2="500" y2="6" stroke="#1B2A5C" stroke-width="1.5"/>${ticks.map((y,i)=>`<circle cx="${i===ticks.length-1?496:X(y)+(i?0:4)}" cy="6" r="${i===0||i===ticks.length-1?4:3}" fill="#1B2A5C"/><text x="${i===ticks.length-1?500:X(y)}" y="21" text-anchor="${i===0?"start":i===ticks.length-1?"end":"middle"}">${y}</text>`).join("")}</g></svg><div></div></div>
      ${arrows}
      <div class="card tint" style="margin-top:3mm"><div class="lab">Celkem pro splnění vašich potřeb</div><div style="display:flex;align-items:baseline;gap:4mm;flex-wrap:wrap;margin-top:1mm">
        <span class="val" style="font-size:20pt">${kc(t.own)}</span><span style="color:var(--muted)">měsíčně</span>
        ${offPay(P).length?`<span class="val" style="font-size:13pt">+ ${payMix(offPay(P))}</span>`:""}
        ${t.bonus?`<span class="val" style="font-size:15pt;color:var(--green)">+ ${kc(t.bonus)}</span><span style="color:var(--muted)">od státu a zaměstnavatele</span>`:""}
        ${t.tax?`<span class="val" style="font-size:15pt;color:var(--green)">+ ${kc(t.tax)}</span><span style="color:var(--muted)">ročně zpět na dani</span>`:""}</div></div>
      <p class="note">Modelové zhodnocení podle produktu (DPS 6 %, akciové fondy 8 %, realitní fond 7 %, konzervativní fond 4 % ročně), výnosy nejsou zaručené.${t.free>0?` Hotovostní rezervu na účtu si odkládáte ze zbývajících ${kc(t.free)}.`:""}</p>`));
  }

  /* stránky produktů: podle partnera, bez partnera podle druhu. Důvody jsou vždy na stránce svého produktu. */
  const ticks=l=>l.map(w=>`<div class="tick"><svg><use href="#i-check"/></svg><span>${h(w)}</span></div>`).join("");
  const whyGroups=ps=>{ const m=new Map(); ps.forEach(x=>{ const l=WHY.texts(x); if(!l.length) return; const k=x.kind+"|"+l.join("|"), g=m.get(k); if(!g) m.set(k,{n:KINDS[x.kind].n.split(" (")[0], x, l}); }); return [...m.values()]; };
  const riskNote=ps=>ps.some(x=>["dps","dip","invest","rezerva"].includes(x.kind))?`<p class="note">Hodnota investic kolísá a výnosy nejsou zaručené. Daňové výhody a státní příspěvky platí při splnění zákonných podmínek.</p>`:"";
  const graphs=ps=>{ const L=ps.filter(x=>["dps","dip","invest","rezerva"].includes(x.kind)&&prodCalc(x).fv>0).slice(0,4), half=L.length>1; if(!L.length) return "";
    return `<div class="${half?"grid2":""}" style="${half?"gap:4mm 6mm;":""}margin-top:5mm">${L.map(x=>{ const c=prodCalc(x), R=prodSim(x), m=Math.round(num(x.years)*12);
      return `<div><div class="lab" style="font-size:8pt;font-weight:700;color:var(--navy);margin-bottom:1mm">${h(x.title||KINDS[x.kind].n.split(" (")[0])} · ${h(personName(P,x.who))}: jak peníze porostou</div>${FPG.curve(R.rows,yearNow(),half)}${FPG.bar([["vaše vklady",c.own*m+num(x.lump),"#1B2A5C"],["stát",c.st*m,"#4C9F70"],["zaměstnavatel",c.emp*m,"#E39B2D"],["výnos",R.gain,"#1BA3D9"]])}</div>`; }).join("")}</div>`; };
  const P0=Object.assign({},P,{hiddenPartners:[]});
  [...partnersOf(P0),...kindPages(P0)].forEach((k,i)=>{ const off=(P.hiddenPartners||[]).includes(k);
    const solo=k.startsWith("k:"), info=solo? {n:"", about:[]} : partnerInfo(k); if(!info) return;
    const prods=P.products.filter(x=>solo? !ownPartner(x) && x.kind===k.slice(2) : ownPartner(x)===k);
    const [c]=COLS[i%COLS.length], e=(ex.partners||{})[k]||{};
    const kinds=[...new Set(prods.map(x=>x.kind))], title=prods.length===1? (prods[0].title||KINDS[prods[0].kind].n) : kinds.map(x=>KINDS[x].n.split(" (")[0]).slice(0,2).join(" a ")||info.n;
    const sub=[...new Set(prods.map(x=>personName(P,x.who)))].join(", ");
    let table="";
    const life=prods.filter(x=>x.kind==="zivot");
    if(life.length){ const RR=RISKS.filter(([kk])=>ins.some(x=>num(rv(x.id,kk))));
      const cols=ins.filter(x=>RR.some(([kk])=>num(rv(x.id,kk))));
      table+=`<table style="font-size:9.2pt"><tr><th>Krytí</th>${cols.map(x=>`<th class="r">${h(x.name)}</th>`).join("")}</tr>${RR.map(([kk,n,,R])=>`<tr><td>${h(n)}</td>${cols.map(x=>`<td class="r">${riskFmt(R,rv(x.id,kk),rv(x.id,"tnp"))}</td>`).join("")}</tr>`).join("")}
        ${life.some(x=>num(x.years))?`<tr><td>Doba trvání</td><td class="r" colspan="${Math.max(1,cols.length)}">${[...new Set(life.filter(x=>num(x.years)).map(x=>(life.length>1?h(personName(P,x.who))+" ":"")+roky(x.years)))].join(", ")}</td></tr>`:""}
        <tr class="sum"><td>Platba</td><td class="r" colspan="${Math.max(1,cols.length)}">${payMix(life)}</td></tr></table>`; }
    const other=prods.filter(x=>x.kind!=="zivot");
    if(other.length){
      const rowsDef=[["Osoba",x=>personName(P,x.who)],["Vlastní vklad",x=>payTxt(x)],["Varianta Plus",x=>num(x.monthlyPlus)?payTxt(x,true):""],["Zaměstnavatel",x=>num(x.employer)?kc(x.employer)+"/měs.":""],["Státní příspěvek",x=>prodCalc(x).st?kc(prodCalc(x).st)+"/měs.":""],["Jednorázově",x=>num(x.lump)?kc(x.lump):""],["Strategie",x=>x.strategy||""],["Doba trvání",x=>num(x.years)?roky(x.years):""],["Daňový odpočet",x=>{ const o=prodCalc(x).own; return x.kind==="dip"&&o?kc(Math.min(DIP.limit,o*12))+"/rok":x.kind==="dps"&&o>DPS.cap?kc(Math.min(DIP.limit,(o-DPS.cap)*12))+"/rok":""; }]];
      const extra=[]; other.forEach((x,j)=>String(x.params||"").split("\n").forEach(l=>{ const m=l.split(":"); if(m.length>1&&m[0].trim()){ let r=extra.find(e=>e[0]===m[0].trim()); if(!r){ r=[m[0].trim(),other.map(()=>"")]; extra.push(r); } r[1][j]=m.slice(1).join(":").trim(); } }));
      const used=rowsDef.filter(([,f])=>other.some(x=>f(x)));
      table+=`<table style="font-size:9.2pt;${life.length?"margin-top:4mm":""}"><tr><th></th>${other.map(x=>`<th class="r">${h(x.title||KINDS[x.kind].n.split(" (")[0])}</th>`).join("")}</tr>
        ${used.map(([n,f])=>`<tr><td>${n}</td>${other.map(x=>`<td class="r">${h(f(x)||"–")}</td>`).join("")}</tr>`).join("")}
        ${extra.map(([n,vals])=>`<tr><td>${h(n)}</td>${vals.map(v=>`<td class="r">${h(v||"–")}</td>`).join("")}</tr>`).join("")}
        ${other.some(x=>prodCalc(x).fv)?`<tr class="sum"><td>Model na konci</td>${other.map(x=>{ const v=prodCalc(x).fv; return `<td class="r">${v?mil(v)+" Kč ("+(yearNow()+Math.round(num(x.years)))+")":"–"}</td>`; }).join("")}</tr>${other.some(x=>rentOf(P,x))?`<tr><td>Renta z naspořeného</td>${other.map(x=>{ const q=rentOf(P,x); return `<td class="r">${q?`<b>${kc(q.v)}/měs.</b> po dobu ${rokyG(q.y)}`:"–"}</td>`; }).join("")}</tr>`:""}`:`<tr class="sum"><td>Platba</td>${other.map(x=>`<td class="r">${payTxt(x)}</td>`).join("")}</tr>`}</table>${other.some(x=>rentOf(P,x))?`<p class="note" style="margin-top:2mm">Renta: naspořená částka rozdělená na stejné měsíční výplaty, bez dalšího výnosu, před zdaněním a v budoucích cenách.</p>`:""}`;
    }
    const why=whyGroups(prods);
    if(solo){ const G=GOALS[prods[0].goal]||GOALS.jine;
      add("p:"+k,title,page(G.c, head(h(title), h("Pro: "+sub), G.ic, "PRODUKT")+`
      ${table}
      ${graphs(prods)}
      ${why.map(g=>`<h3 style="margin-top:8mm">Proč právě tohle${why.length>1?`: ${h(g.x.title||personName(P,g.x.who))}`:""}</h3><div class="grid2" style="gap:0 8mm">${ticks(g.l)}</div>`).join("")}
      ${prods.some(x=>prodCalc(x).fv)?`<p class="note">Model počítá s uvedeným ročním výnosem a zahrnuje aktuální poplatky. Hodnota investic kolísá a výnosy nejsou zaručené. Daňové výhody a státní příspěvky platí při splnění zákonných podmínek.</p>`:riskNote(prods)}`),off); return; }
    const q=qrSvg(e.spayd);
    add("p:"+k,info.n+(kinds.length?": "+title:""),page(c, `<div class="head"><span class="num">PARTNER</span><h2 style="max-width:100mm">${h(title)}</h2><p>${h(sub? "Pro: "+sub : info.n)}</p></div>
      <div class="partner-logo">${info.logo?`<img src="${IMG}${info.logo}" alt="${h(info.n)}">`:`<div style="font-weight:800;font-size:15pt;color:var(--navy);padding:2mm 1mm">${h(info.n)}</div>`}</div>
      ${table||`<p class="note">Parametry doplníme po schůzce.</p>`}
      ${graphs(prods)}
      <div class="grid2" style="margin-top:6mm"><div>${why.length?`<h3 style="margin-top:0">Proč právě tohle</h3>${why.map(g=>`${why.length>1?`<div class="lab" style="margin-top:2mm">${h(g.n)}</div>`:""}${ticks(g.l)}`).join("")}`:""}</div>
        <div>${info.about.length?`<h3 style="margin-top:0">O společnosti</h3>${info.about.map(a=>`<div class="tick" style="font-size:9pt"><span class="dot" style="margin-top:1.3mm;flex:none"></span>${h(a)}</div>`).join("")}`:""}
        ${q?`<div class="row" style="margin-top:4mm"><div class="qr real">${q}</div><div style="font-size:8.3pt"><b>QR platba</b><br>${num(e.amt)?kc(e.amt):""}${e.vs?"<br>VS "+h(e.vs):""}</div></div>`:""}
        <div class="card line" style="margin-top:3mm"><div class="lab">${prods.length>1?"Čísla smluv":"Číslo smlouvy"}</div>${e.contract?`<div class="cn">${h(e.contract)}</div>`:`<div style="margin-top:3mm;border-bottom:.3mm solid var(--muted)"></div>`}</div></div></div>
      ${prods.some(x=>prodCalc(x).fv)?`<p class="note">Model počítá s uvedeným ročním výnosem a zahrnuje aktuální poplatky. Výnosy nejsou zaručené.</p>`:""}`),off);
  });

  /* shrnutí */
  const rem=[...P.debts.filter(x=>x.fixTo).map(x=>({date:D.addDays(x.fixTo,-90), text:`3 měsíce před koncem fixace (${h(x.n)}, ${D.fmtDate(x.fixTo)})`})), ...P.reminders.filter(x=>x.text)].sort((a,b)=>String(a.date).localeCompare(String(b.date)));
  const firstRev=EXTRA.addMonths(P.date, num(P.reviewMonths)||6);
  add("shr","Shrnutí a další kroky",page("leaf", `<div class="head" style="min-height:44mm"><span class="num">@@CH@@</span><h2>Shrnutí a další kroky</h2><p>Co jsme dohodli a kdy se znovu uvidíme.</p><svg class="ill" viewBox="0 0 64 64" style="width:34mm;height:34mm"><use href="#i-cal"/></svg></div>
    <table style="font-size:9pt"><tr><th></th><th>Krok</th><th>Pro koho</th><th>Partner</th><th class="r">Platba</th></tr>
    ${P.products.map(x=>`<tr><td style="width:7mm"><svg style="width:4.5mm;height:4.5mm"><use href="#i-check"/></svg></td><td>${h(x.title||KINDS[x.kind].n)}</td><td>${h(personName(P,x.who))}</td><td>${h((partnerInfo(x.partner||(x.partnerName?"x:"+x.partnerName:""))||{n:"–"}).n)}</td><td class="r">${payTxt(x)}</td></tr>`).join("")}
    <tr class="sum"><td></td><td colspan="3">Celkem z vlastních peněz</td><td class="r">${payMix(P.products.filter(x=>x.kind!=="hypo"))}</td></tr></table>
    <div class="grid2" style="margin-top:5mm"><div class="card tint"><div class="lab">Kontroly plánu</div><div class="val" style="font-size:15pt">${num(P.reviewMonths)===12?"jednou ročně":"každých "+(num(P.reviewMonths)||6)+" měsíců"}</div><div class="sub">první v ${MONTHS[+firstRev.slice(5,7)-1].replace(/en$/,"nu").replace(/ec$/,"ci").replace(/ad$/,"adu").replace(/or$/,"oru").replace(/ezen$/,"eznu")} ${firstRev.slice(0,4)}</div></div>
      <div class="card"><div class="lab">Nezapomeňte se ozvat</div><div style="font-size:8.6pt;margin-top:1.5mm">${rem.length? rem.slice(0,4).map(r=>`<b>${r.date?D.fmtDate(r.date):""}</b>: ${r.text}`).join("<br>") : "kdykoli se ve vašem životě něco změní: dítě, bydlení, práce"}</div></div></div>
    ${P.note?`<div class="card" style="margin-top:4mm"><div class="lab">Doporučení poradce</div><div style="white-space:pre-wrap;font-size:9pt;margin-top:1mm">${h(P.note)}</div></div>`:""}
    <div class="card line" style="margin-top:5mm"><div class="lab">Jak hodnotíte tento plán a moji službu?</div><div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:4mm;margin-top:2mm;font-size:8.6pt">
      <div>Líbí se vám?<div style="font-size:13pt;letter-spacing:2mm;color:#C9CFDA">☆☆☆☆☆</div></div><div>Je pro vás užitečný?<div style="font-size:13pt;letter-spacing:2mm;color:#C9CFDA">☆☆☆☆☆</div></div><div>Komu by pomohl?<div style="border-bottom:.3mm solid var(--muted);margin-top:5mm"></div></div></div></div>
    <div class="card" style="margin-top:4mm;background:var(--corals)"><div class="row"><svg style="width:12mm;height:12mm;flex:none;--c:var(--coral);--cs:#fff"><use href="#i-family"/></svg>
      <div><b style="color:var(--navy)">Seznamte mě se svými blízkými a pomozte jim k lepší budoucnosti</b><br><span style="color:var(--muted);font-size:8.6pt">rodiče, sourozenci, další rodina, přátelé a známí, kolegové, sousedé…</span></div></div>
      <table style="margin-top:1mm;background:#fff;border-radius:2mm"><tr><th>Jméno</th><th>Kontakt</th><th>Odkud se znáte</th></tr><tr><td style="height:7mm"></td><td></td><td></td></tr><tr><td style="height:7mm"></td><td></td><td></td></tr></table></div>
    <div class="grid2"><div class="sig" style="margin-top:9mm">Datum a podpis klienta</div><div class="sig" style="margin-top:9mm">${h(adv.name||"Finanční poradce")}, ${advF?"finanční poradkyně":"finanční poradce"} ProfiFP</div></div>
    <p class="note" style="margin-top:2mm">Plán je orientační a nenahrazuje smluvní dokumentaci. Výnosy investic nejsou zaručené. ${h(adv.name||"Poradce")}, ${advF?"vázaná zástupkyně":"vázaný zástupce"} OVB Allfinanz, a.s., ${advF?"registrovaná":"registrovaný"} u ČNB.</p>`));

  return orderPages(P,pages);
}
// uložené pořadí (P.pageOrder); nová stránka se zařadí za svou výchozí sousedku, titulka je vždy první
function orderPages(P,L){
  const ids=L.map(x=>x.k), o=[...new Set(P.pageOrder||[])].filter(k=>ids.includes(k)&&k!=="cover"); if(!o.length) return L; o.unshift("cover");
  ids.forEach((k,i)=>{ if(o.includes(k)) return; const p=ids.slice(0,i).reverse().find(x=>o.includes(x)); o.splice(o.indexOf(p)+1,0,k); });
  return o.map(k=>L.find(x=>x.k===k));
}
function docHtml(P, ex){
  ex=ex||{}; let ch=0;
  const pages=docPages(P,ex).filter(x=>!x.off).map((x,i)=>x.html.replace("@@CH@@",()=>String(++ch).padStart(2,"0")).replace("@@PG@@",i+1));
  const baseHref=location.href.replace(/[#?].*$/,"").replace(/[^/]*$/,"");
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><base href="${baseHref}"><title>Finanční plán – ${h(P.names)}</title>
    <link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Playfair+Display:wght@400;500;600;700&display=swap" rel="stylesheet">
    <style>${T().css}${FPG.css}.gimg{object-fit:cover;border-radius:22%}${ex.preview?"html,body{background:#c9ced6}":"@media print{html,body{background:#fff}}"}</style></head><body>${T().icons}${GICONS.symbols}${pages.join("\n")}<script>${FIT}</script></body></html>`;
}

/* ---------- Editor ---------- */
let cur=null, saveT=null, prevT=null;
const F=(path,label,val,o)=>{ o=o||{}; return `<div ${o.wide?'style="grid-column:1/-1"':""}><label>${label}</label>${o.ta?`<textarea data-pf="${path}" rows="${o.ta}" placeholder="${h(o.ph||"")}">${h(val??"")}</textarea>`:`<input data-pf="${path}" value="${h(val??"")}" ${o.type?`type="${o.type}"`:""} ${o.txt?"":'inputmode="decimal"'} placeholder="${h(o.ph||"")}">`}</div>`; };
const SEL=(path,label,val,opts)=>`<div><label>${label}</label><select data-pf="${path}">${opts.map(([v,n])=>`<option value="${h(v)}" ${String(val)===String(v)?"selected":""}>${h(n)}</option>`).join("")}</select></div>`;
const DEL=(list,i,t)=>`<button class="btn small danger" data-ldel="${list}|${i}" title="Odebrat">${ic("x")}${t?" "+t:""}</button>`;
function listView(p){
  const plans=(p.plans||[]).slice().sort((a,b)=>String(b.updatedAt).localeCompare(String(a.updatedAt)));
  return `<div class="row"><a href="#/osoba/${p.id}" class="btn small ghost">← ${h(D.fullName(p))}</a></div>
  <h1>Finanční plány</h1><p class="muted small">Vyplníš údaje po sekcích a aplikace z nich vytvoří plán v designu ProfiFP. Export do PDF, čísla smluv a QR platby zadáš až při exportu.</p>
  <div class="row" style="margin-bottom:12px"><button class="btn primary" id="plNew">+ Nový plán</button></div>
  <div class="list">${plans.map(x=>`<a class="item" href="#/plan/${p.id}/${x.id}"><span class="t"><b>${h(x.title)}</b><span class="small muted">${D.fmtDate(x.date)}${x.v===3?` · ${x.products.length} produktů`:" · starší plán, převede se po otevření"}</span></span><span class="small muted">otevřít →</span></a>`).join("")||`<p class="muted">Zatím žádný plán.</p>`}</div>`;
}
/* Editor po krocích: vždy je vidět jen jeden krok, nahoře živý souhrn plánu */
const STEPS=[["zakl","Základ","cal","blue","Co bude na titulní straně."],["dom","Domácnost","family","coral","Koho se plán týká a kolik domácnost vydělává."],["rozp","Rozpočet","wallet","teal","Kam peníze odcházejí, co domácnost má a co dluží."],["cile","Cíle","target","blue","Čeho chce klient dosáhnout a kdy."],["zaj","Zajištění","umbrella","coral","Doporučené částky, když někdo onemocní, má úraz nebo zemře."],["duch","Důchod","chair","violet","Podklady pro odhad státního důchodu a rentu."],["prod","Produkty","piggy","leaf","Co konkrétně navrhuješ. Každý produkt si rozbalíš zvlášť."],["shr","Shrnutí","check","amber","Tvoje doporučení, další kroky a stránky v PDF."]];
/* ---------- Přenos z analýzy ---------- */
const CILE=[["auto",/auto|motork/i],["bydleni",/byt|bydlen|dům|dum|rekonstrukc|kuchyn|koupeln|chat/i],["deti",/dít|dět|škol|studi/i],["rezerva",/rezerv/i],["duchod",/důchod|penz/i]];
const grossFromNet=net=>!net?0:Math.round((net<=0.884*17134? net/0.884 : (net-2570)/0.734)/100)*100; // zaměstnanec 2026, jen sleva na poplatníka; stejný výpočet jako v analýze
// co jde z vyplněné analýzy přenést: jen údaje, které se od plánu liší
function analyzaItems(p,P){
  const st=(p.analyza||{}).state; if(!st) return []; const d=st.d||{}, rec=st.rec||{}, out=[], y=yearNow();
  let A=P.people.find(x=>x.kind==="adult"); const A0=A||{};
  const me=()=>A||(P.people.unshift(A=blankPerson("adult")), A.name=p.firstName||"", A);
  const it=(g,n,val,now,set,note)=>out.push({g,n,val,now,set,note,on:!now});
  const fld=(g,n,k,v,f)=>{ v=num(v); if(v && v!==num(A0[k])) it(g,n,f?f(v):String(v), num(A0[k])?(f?f(num(A0[k])):String(A0[k])):"", ()=>{ me()[k]=v; }); };
  fld("Klient","Rok narození","birthYear",d.by); fld("Klient","Čistý příjem","net",d.prijem,kc);
  if(d.typ==="zaměstnanec"&&!num(A0.gross)) it("Klient","Hrubá mzda",kc(grossFromNet(num(d.prijem))),"",()=>{ me().gross=grossFromNet(num(d.prijem)); },"dopočtená z čisté, bez slev na děti");
  if(!num(d.prijem) && out.length && out[out.length-1].n==="Hrubá mzda") out.pop();
  fld("Důchod","Důchod ve věku","retireAge",d.vek); fld("Důchod","Chce v důchodu","want",d.duchod,kc); fld("Důchod","Roky pojištění","insYears",d.ins); fld("Důchod","Vychované děti","kids",d.kids);
  const hyp=d.bydli==="vlastní s hypotékou"||num(d.hypoZust)>0, byd=num(d.bydNaklad), vyd=num(d.vydaje), rest=vyd>=byd? vyd-byd : vyd;
  const rows=()=>P.expenses.filter(x=>!isPayRow(x)), cur=rows().reduce((s,x)=>s+num(x.v),0), want=(hyp?0:byd)+rest;
  if(want && want!==cur) it("Rozpočet","Výdaje domácnosti",kc(want),cur?kc(cur):"",()=>{ rows().forEach(x=>x.v=""); const put=(re,n,v)=>{ if(!v) return; let x=rows().find(x=>re.test(x.n)); if(!x) P.expenses.push(x={n,v:""}); x.v=v; }; if(!hyp) put(/bydlen/i,"Bydlení a energie",byd); put(/ostatn/i,"Ostatní",rest); },
    [byd&&!hyp?`bydlení ${kc(byd)}, ostatní ${kc(rest)}`:"", hyp&&byd&&vyd>=byd?`bez splátky hypotéky ${kc(byd)}, ta je v závazcích`:"", cur?"přepíše rozepsané výdaje":""].filter(Boolean).join("; "));
  if(num(d.rezerva)&&num(d.rezerva)!==num(P.reserveNow)) it("Rozpočet","Rezerva dnes",kc(d.rezerva),num(P.reserveNow)?kc(P.reserveNow):"",()=>{ P.reserveNow=num(d.rezerva); });
  const same=(a,b)=>D.norm(a||"")===D.norm(b||"");
  [["free","Volné peníze",d.volne],["pension","Úspory na důchod",d.nasporeno]].forEach(([k,n,v])=>{ v=num(v); const o=moneyOf(P,k); if(v&&v!==o) it("Peníze dnes",n,kc(v),o?kc(o):"",()=>{ (P.money=P.money||{})[k]=v; }); });
  if(hyp && (num(d.hypoZust)||byd)){ const x=P.debts.find(x=>/hypot/i.test(x.n)); const n={balance:num(d.hypoZust)||"",pay:byd||"",rate:d.hypoUrok||""}, tx=o=>[num(o.balance)?"zůstatek "+kc(o.balance):"",num(o.pay)?"splátka "+kc(o.pay):"",num(o.rate)?String(o.rate).replace(".",",")+" %":""].filter(Boolean).join(", ");
    if(!x || Object.keys(n).some(k=>num(n[k])&&num(n[k])!==num(x[k]))) it("Závazky","Hypotéka",tx(n),x?tx(x):"",()=>{ const t=x||(P.debts.push({n:"Hypotéka",balance:"",rate:"",pay:"",fixTo:""}),P.debts[P.debts.length-1]); Object.keys(n).forEach(k=>{ if(num(n[k])) t[k]=n[k]; }); }, d.fixDo?`fixace končí v roce ${h(d.fixDo)}, přesné datum doplň ručně`:""); }
  const jz=num(d.zavazky)-num(d.hypoZust); if(jz>0){ const x=P.debts.find(x=>same(x.n,"Ostatní závazky")); if(!x||num(x.balance)!==jz) it("Závazky","Ostatní závazky","zůstatek "+kc(jz),x?kc(x.balance):"",()=>{ if(x) x.balance=jz; else P.debts.push({n:"Ostatní závazky",balance:jz,rate:"",pay:"",fixTo:""}); },"splátku doplň ručně, v analýze není"); }
  const goal=(cat,name,amount,year,icon)=>{ amount=num(amount); if(!name||!amount) return; const x=P.goals.find(x=>same(x.name,name)), t=o=>[kc(o.amount),o.year].filter(Boolean).join(", "); if(!x||num(x.amount)!==amount||num(x.year)!==year) it("Cíle",name,t({amount,year}),x?t(x):"",()=>{ if(x){ x.amount=amount; x.year=year; } else P.goals.push({id:D.uid(),cat,icon,name,desc:"",amount,year,when:"",prio:P.goals.length+1}); }); };
  (st.kids||[]).forEach(k=>{ if(!k.n && !num(k.vek)) return; const n=k.n||"Dítě", by=y-num(k.vek), x=P.people.find(x=>x.kind==="child"&&same(x.name,n)); if(!x) it("Děti",n,num(k.vek)?`${num(k.vek)} ${num(k.vek)===1?"rok":num(k.vek)>1&&num(k.vek)<5?"roky":"let"}`:"věk neuveden","",()=>P.people.push(Object.assign(blankPerson("child"),{name:n,birthYear:num(k.vek)?by:""})));
    goal("deti","Start do života: "+n,k.cil,y+Math.max(0,(num(k.cv)||18)-num(k.vek))); });
  if(num(d.bydCena)) goal("bydleni","Vlastní bydlení",d.bydCena,y+num(d.bydKdy));
  (st.w||[]).forEach(w=>goal((CILE.find(([,re])=>re.test(w.n||""))||["jine"])[0],w.n,w.kolik,y+num(w.kdy),w.ic));
  // doporučené částky: stejná pravidla jako v analýze, ruční úprava má přednost
  const r12=num(d.prijem)*12, rk=(P.risks||{})[A0.id]||{}, R=(k,ak,n,rule,f,note)=>{ const v=Math.round(f? f(num(rec[ak])||rule) : num(rec[ak])||rule); if(v>0 && (num(d.prijem)||num(rec[ak])) && v!==num(rk[k])) it("Zajištění",n,kc(v)+(k==="pn"?" denně":""),num(rk[k])?kc(rk[k]):"",()=>{ const a=me(); P.risks=P.risks||{}; (P.risks[a.id]=P.risks[a.id]||{})[k]=v; if(P.riskList&&!P.riskList.some(r=>r.k===k)) P.riskList.push({k}); },note); };
  R("death","smrt","Úmrtí",num(d.zavazky)+r12*2); R("tn","tn","Trvalé následky",r12*10); R("zo","zo","Závažná onemocnění",r12*2); R("pn","pn","Pracovní neschopnost",vyd,v=>Math.ceil(v/30/10)*10,"měsíční částka z analýzy dělená 30");
  return out;
}
function analyzaDialog(p,P,done){
  const L=analyzaItems(p,P), G=[...new Set(L.map(x=>x.g))];
  APP.modal(`<h2>Přenést z analýzy</h2><p class="small muted">Prázdná místa v plánu jsou předvybraná. Co už v plánu máš jinak, se přepíše, jen když to zaškrtneš.</p>
    ${G.map(g=>`<h3 class="fpah">${g}</h3>${L.map((x,i)=>x.g!==g?"":`<label class="fpai"><input type="checkbox" data-ai="${i}" ${x.on?"checked":""}><span><b>${h(x.n)}</b>${x.note?`<span class="small muted">${x.note}</span>`:""}</span><span class="fpav"><b>${h(x.val)}</b>${x.now?`<span class="small muted">v plánu ${h(x.now)}</span>`:""}</span></label>`).join("")}`).join("")}
    ${L.some(x=>x.g==="Zajištění")?`<p class="small muted">Invaliditu a dlouhodobou péči doplň ručně: analýza je počítá jako měsíční částku podle jiných pravidel než plán.</p>`:""}
    <div class="row between" style="margin-top:14px"><button class="btn" id="anAll">Vybrat vše</button><button class="btn primary" id="anOk">Přenést vybrané</button></div>`, c=>{
    const ch=[...c.querySelectorAll("[data-ai]")]; c.querySelector("#anAll").onclick=()=>ch.forEach(x=>x.checked=true);
    c.querySelector("#anOk").onclick=()=>{ const s=ch.filter(x=>x.checked).map(x=>L[+x.dataset.ai]); if(!s.length){ APP.toast("Nic není vybrané"); return; } s.forEach(x=>x.set()); APP.close(); done(); APP.toast(`Přeneseno z analýzy: ${s.length}`); };
  });
}
function analyzaBar(p,P){
  if(!p.analyza) return `<div class="fpan"><span>${ic("clipboard")} Když vyplníš analýzu, údaje sem přeneseš kliknutím.</span><a class="btn small" href="#/analyza/${p.id}">Otevřít analýzu</a></div>`;
  const L=analyzaItems(p,P); if(!L.length) return `<div class="fpan ok"><span>${ic("check")} Plán odpovídá analýze.</span><a class="btn small" href="#/analyza/${p.id}">Otevřít analýzu</a></div>`;
  return `<div class="fpan"><span>${ic("clipboard")} Z analýzy jde přenést nebo aktualizovat údaje: <b>${L.length}</b></span><button class="btn small primary" id="fpAn">Přenést z analýzy</button></div>`;
}
// obrázek vpravo na časové ose: vlastní u produktu, jinak obrázek cíle
const osaArt=(P,x,cls)=>{ const G=GOALS[x.goal]||GOALS.jine, gl=P.goals.filter(g=>g.cat===x.goal); return GICONS.draw(x.icon||x.img? x : gl.length===1&&(gl[0].icon||gl[0].img)? gl[0] : {icon:"",name:""}, G.ic, cls); };
let step="zakl", stepPlan="", openNew="";
const stepDone=(P,k)=>({zakl:()=>!!(P.names&&P.adviser.name), dom:()=>P.people.some(x=>x.kind==="adult"&&num(x.net)), rozp:()=>totals(P).exp>0, cile:()=>P.goals.some(g=>g.name), zaj:()=>Object.values(P.risks||{}).some(r=>Object.values(r||{}).some(num)), duch:()=>P.people.some(x=>x.kind==="adult"&&num(x.gross)), prod:()=>P.products.length>0, shr:()=>!!(P.note||P.reminders.length)})[k]();
const PICON={zivot:"family",dps:"piggy",dip:"chart",invest:"chart",rezerva:"wallet",ss:"house",hypo:"house",majetek:"house",auto:"shield",odpovednost:"shield",cestovni:"umbrella",pece:"care",ucet:"wallet",jine:"target"};
const cv=c=>`style="--c:var(--${c});--cs:var(--${c}s)"`, gcol=g=>(GOALS[g]||GOALS.jine).c;
const penText=a=>{ const r=pension(a); return r? `Odhad státního důchodu: <b>${kc(r.total)}</b> (základní ${nf(r.zv)} + procentní ${nf(r.pv)}${r.vy?" + výchovné "+nf(r.vy):""}), odchod ${r.R}, ${r.yrs} let pojištění.` : "Pro odhad důchodu vyplň hrubou mzdu."; };
const statTiles=P=>{ const t=totals(P); return [["Čistý příjem",kc(t.net)],["Výdaje",kc(t.exp)],["Do plánu",kc(t.own)],["Zbývá",kc(t.free),t.free<0]]; };
const osaNote=x=>{ if(x.osaNote) return x.osaNote; const c=prodCalc(x); return c.fv? mil(c.fv)+" Kč" : "jistota"; };
const offNote=P=>offPay(P).length? `Mimo měsíční platby: <b>${payMix(offPay(P))}</b>. Do měsíčních výdajů ani do součtu „Do plánu“ se to nepočítá.` : "";
const prodResult=(x,P)=>{ const c=prodCalc(x), q=rentOf(P,x); return [c.st?`státní příspěvek ${kc(c.st)}`:"", c.fv?`naspoří ${mil(c.fv)} Kč`:"", q?`renta ${kc(q.v)}/měs. po dobu ${rokyG(q.y)}`:"", x.kind==="dip"?`odpočet ${nf(c.own*12)} Kč/rok`:""].filter(Boolean).join(" · "); };
const goalLine=g=>[num(g.amount)?kc(g.amount):"", g.year||g.when||""].filter(Boolean).join(" · ")||"doplň částku a rok";
const personTitle=x=>x.name||({child:"Dítě",parent:"Rodič"}[x.kind]||"Dospělý");
const payNote=P=>{ const d=debtPay(P), x=P.expenses.find(isPayRow), own=num((x||{}).v); return !d? "" : own>d? `Splátky závazků ${kc(d)} jsou součástí řádku ${x.n} (${kc(own)}).` : `Splátky závazků <b>${kc(d)}</b> měsíčně se započítaly samy. Do bydlení je už nepiš, jinak by se počítaly dvakrát.`; };
const partnerName=x=>x.partner? (partnerInfo(x.partner)||{n:x.partner}).n : x.partnerName||"";
function editor(p,P){
  if(stepPlan!==P.id){ stepPlan=P.id; step="zakl"; }
  const who=[["rodina","rodina"],...P.people.map(x=>[x.id,x.name||"(bez jména)"]),["rodice","rodiče"]];
  const partnerOpts=[["","— vyber —"],...Object.entries(T().partners).map(([k,v])=>[k,v.n]),["x","Jiný (napiš název)"]];
  const more=(id,title,body,open)=>`<details class="fpmore" data-fps="${id}" ${open?"open":""}><summary>${title}</summary><div>${body}</div></details>`;
  const box=(title,body,hint)=>`<section class="fpbox"><h3>${title}</h3>${hint?`<p class="small muted">${hint}</p>`:""}${body}</section>`;
  const add=(arg,label)=>`<button type="button" class="btn small" data-ladd="${arg}">+ ${label}</button>`;
  // rozbalovací karta položky (cíl, produkt): nahoře to hlavní, uvnitř úprava
  const item=(id,c,art,title,sub,right,body)=>`<details class="fpitem" data-fps="${id}" ${cv(c)} ${openNew===id?"open":""}><summary>${art[0]==="<"?art:KALK.ill(art,"kti")}<span class="fpt"><b>${title}</b><span class="small muted">${sub}</span></span><span class="fpr">${right}</span></summary><div class="fpin">${body}</div></details>`;
  const adults=P.people.map((x,i)=>[x,i]).filter(([x])=>x.kind==="adult"), insured=P.people.filter(x=>x.kind!=="parent");
  const money=(list,x,i,ph)=>`<div class="fpmoney"><input data-pf="${list}.${i}.n" value="${h(x.n)}" placeholder="${ph}" aria-label="Název"><span class="fpkc"><input data-pf="${list}.${i}.v" inputmode="decimal" value="${h(x.v)}" placeholder="${list==="expenses"&&isPayRow(x)&&debtPay(P)?nf(debtPay(P)):0}" aria-label="Částka v Kč"><i>Kč</i></span>${DEL(list,i)}</div>`;
  const body={
  zakl:()=>`${box("Titulní strana",`<div class="grid g2">${F("names","Jména na titulce",P.names,{txt:1,ph:"Jan a Petra Novákovi"})}${F("subtitle","Podtitul",P.subtitle,{txt:1,ph:"s dcerou Emičkou"})}${F("title","Název plánu",P.title,{txt:1})}${F("date","Datum",P.date,{type:"date",txt:1})}</div>`)}
    ${more("poradce",`Poradce v plánu <span class="small muted">${h([P.adviser.name,P.adviser.phone].filter(Boolean).join(" · ")||"doplň údaje")}</span>`,`<p class="small muted">Nové plány se předvyplní z <a href="#/nastaveni">Nastavení → Můj profil</a>.</p><div class="grid g3">${F("adviser.name","Jméno",P.adviser.name,{txt:1})}${F("adviser.phone","Telefon",P.adviser.phone,{txt:1})}${F("adviser.email","E-mail",P.adviser.email,{txt:1})}</div>`,!P.adviser.name)}`,
  dom:()=>`${P.people.map((x,i)=>`<section class="fpbox"><div class="row between"><h3 data-pname="${i}">${h(personTitle(x))}</h3>${DEL("people",i)}</div><div class="grid ${x.kind==="adult"?"g4":"g3"}">${F(`people.${i}.name`,"Jméno",x.name,{txt:1})}${SEL(`people.${i}.kind`,"Kdo",x.kind,[["adult","Dospělý"],["child","Dítě"],["parent","Rodič (péče)"]])}${F(`people.${i}.birthYear`,"Rok narození",x.birthYear)}${x.kind==="adult"?F(`people.${i}.net`,"Čistý příjem (Kč/měs.)",x.net):""}</div></section>`).join("")}
    <div class="row">${add("people|adult","Dospělý")}${add("people|child","Dítě")}${add("people|parent","Rodič")}</div>
    ${box("Domácnost dohromady",`<div class="grid g2">${F("otherIncome","Další příjmy (Kč/měs.)",P.otherIncome,{ph:"např. pronájem, rodičovská"})}</div>`)}`,
  rozp:()=>`<div class="fpcols">${box("Měsíční výdaje",`${P.expenses.map((x,i)=>money("expenses",x,i,"např. bydlení")).join("")}${add("expenses","Výdaj")}<p class="fpnote" data-paynote ${payNote(P)?"":"hidden"}>${payNote(P)}</p>`)}${box("Peníze, které má dnes",`<div class="grid g2">${F("reserveNow","Rezerva (Kč)",P.reserveNow)}${MONEY.map(([k,n])=>F("money."+k,(k==="invest"?"Aktuální investice":n)+" (Kč)",(P.money||{})[k],{ph:moneyAuto(P,k)?nf(moneyAuto(P,k)):""})).join("")}</div>`,"V PDF jsou nahoře nad cíli. Co necháš prázdné, se neukáže.")}</div>
    ${box("Závazky",`${P.debts.map((x,i)=>`<div class="fpdebt"><div class="grid g5">${F(`debts.${i}.n`,"Název",x.n,{txt:1,ph:"hypotéka"})}${F(`debts.${i}.balance`,"Zůstatek (Kč)",x.balance)}${F(`debts.${i}.pay`,"Splátka (Kč/měs.)",x.pay)}${F(`debts.${i}.rate`,"Úrok (%)",x.rate)}${F(`debts.${i}.fixTo`,"Konec fixace",x.fixTo,{type:"date",txt:1})}</div>${DEL("debts",i)}</div>`).join("")||`<p class="small muted">Bez závazků.</p>`}${add("debts","Závazek")}`,"Konec fixace se sám přidá mezi připomínky v závěru plánu.")}
    ${more("majetek",`Další majetek <span class="small muted">jen pro tebe, v PDF není</span>`,`${P.assets.map((x,i)=>money("assets",x,i,"byt, auto…")).join("")}${add("assets","Majetek")}`)}`,
  cile:()=>`${P.goals.map((g,i)=>item("goal-"+g.id,gcol(g.cat),`<button type="button" class="gibtn" data-gpick="${i}" title="Změnit obrázek" aria-label="Změnit obrázek cíle">${GICONS.draw(g,(GOALS[g.cat]||GOALS.jine).ic,"kti")}<i>${ic("pencil")}</i></button>`,`<span data-gname="${i}">${h(g.name||(GOALS[g.cat]||GOALS.jine).n)}</span>`,`<span data-gsum="${i}">${h(goalLine(g))}</span>`,"",`<div class="grid g3">${F(`goals.${i}.name`,"Název",g.name,{txt:1})}${SEL(`goals.${i}.cat`,"Typ",g.cat,Object.entries(GOALS).map(([k,v])=>[k,v.n]))}${F(`goals.${i}.amount`,"Částka (Kč)",g.amount)}${F(`goals.${i}.year`,"Rok",g.year)}${F(`goals.${i}.when`,"Nebo text (např. ihned)",g.when,{txt:1})}${F(`goals.${i}.prio`,"Pořadí v plánu",g.prio)}${F(`goals.${i}.desc`,"Popis pro klienta",g.desc,{txt:1,wide:1})}</div><div class="row between fpend"><button type="button" class="btn small" data-gpick="${i}">${ic("pencil")} Změnit obrázek</button>${DEL("goals",i,"Odebrat cíl")}</div>`)).join("")||`<p class="muted">Zatím žádný cíl. Začni tím, který klient řeší nejvíc.</p>`}
    <div class="row">${add("goals","Cíl")}</div>`,
  zaj:()=>{ const RL=riskList(P), th=`<tr><th></th>${insured.map(x=>`<th>${h(x.name||"?")}</th>`).join("")}`, nt=(base,r)=>`<td><input class="fpnt" data-pf="${base}.${r.k}" value="${h((P[base]||{})[r.k]||"")}" placeholder="nepovinné" aria-label="${h("Poznámka: "+r.n)}"></td>`, left=Object.keys(RISKDEF).filter(k=>!RL.some(r=>r.k===k));
    const inp=(base,x,k,n)=>`<td><input data-pf="${base}.${x.id}.${k}" inputmode="decimal" value="${h(((P[base]||{})[x.id]||{})[k]||"")}" placeholder="–" aria-label="${h(n+" "+(x.name||""))}">${k==="tn"?`<select data-pf="${base}.${x.id}.tnp" class="fpprg" aria-label="${h("Progrese "+(x.name||""))}">${FPG.PROG.map(([v,t])=>`<option value="${v}" ${String(((P[base]||{})[x.id]||{}).tnp||"")===v?"selected":""}>${t}</option>`).join("")}</select>`:""}</td>`;
    return `${box("Doporučené částky",`<div class="fpscroll"><table class="t fprisk"><thead>${th}<th class="l">Poznámka do PDF</th><th></th></tr></thead><tbody id="fpRisks">${RL.map((r,i)=>`<tr data-rk="${h(r.k)}"><td><div class="fprn"><span class="nogrip" title="Přetáhni pro změnu pořadí" aria-hidden="true">${ic("grip")}</span>${RISKDEF[r.k]? `<span>${r.n}<span class="small muted">${r.u}</span></span>` : `<div class="fpown"><input data-pf="riskList.${i}.n" value="${h(r.n)}" placeholder="Název rizika" aria-label="Název rizika"><select data-pf="riskList.${i}.u" aria-label="Jednotka">${UNITS.map(u=>`<option ${u===r.u?"selected":""}>${u}</option>`).join("")}</select><input data-pf="riskList.${i}.why" value="${h(r.why)}" placeholder="Proč (do PDF)" aria-label="Proč"></div>`}</div></td>${insured.map(x=>inp("risks",x,r.k,r.n)).join("")}${nt("recNotes",r)}
      <td class="fprx"><button type="button" class="btn small ghost" data-rmv="-1" ${i?"":"disabled"} aria-label="${h(r.n)}: posunout nahoru">${ic("arrow-up")}</button><button type="button" class="btn small ghost" data-rmv="1" ${i<RL.length-1?"":"disabled"} aria-label="${h(r.n)}: posunout dolů">${ic("arrow-down")}</button><button type="button" class="btn small ghost" data-rdel aria-label="${h(r.n)}: odebrat" title="Odebrat">${ic("x")}</button></td></tr>`).join("")}</tbody></table></div>
      <div class="row fpradd"><select id="fpRiskNew" aria-label="Které riziko přidat">${left.map(k=>`<option value="${k}">${RISKDEF[k].n}</option>`).join("")}<option value="">Vlastní riziko…</option></select><button type="button" class="btn small" id="fpRiskAdd">+ Přidat riziko</button></div>`,"Co necháš prázdné, se v plánu neukáže. Pořadí změníš přetažením nebo šipkami, platí i pro PDF.")}
    ${more("dnes",`Současná pojistka pro porovnání <span class="small muted">${hasNow(P)?"porovnání je v plánu":"nevyplněno, v plánu není"}</span>`,`<p class="small muted">Opiš částky ze smlouvy, kterou klient má teď. V PDF přibude stránka Dnes a Doporučeno. Když nic nevyplníš, porovnání se v plánu neukáže.</p><div class="grid g2">${F("nowName","Pojišťovna nebo název smlouvy",P.nowName,{txt:1,ph:"nepovinné"})}</div>
      <div class="fpscroll"><table class="t fprisk">${th}<th class="l">Poznámka do PDF</th></tr>${RL.map(r=>`<tr><td>${h(r.n||"Vlastní riziko")}<span class="small muted">${r.u}</span></td>${insured.map(x=>inp("risksNow",x,r.k,"Dnes "+r.n)).join("")}${nt("riskNotes",r)}</tr>`).join("")}<tr><td><b>Platí měsíčně</b><span class="small muted">Kč</span></td>${insured.map(x=>inp("risksNow",x,"pay","Platí měsíčně")).join("")}<td></td></tr></table></div><label class="toggle" style="margin-top:8px"><input type="checkbox" data-pfc="cmpHi" ${P.cmpHi!==false?"checked":""}> Zvýraznit v PDF výhodnější částku</label>`,hasNow(P))}
    ${box("Alternativa a poznámka",`<div class="grid g2">${SEL("altPartner","Druhá pojišťovna jako alternativa",P.altPartner,[["","nezobrazovat"],...partnerOpts.filter(x=>x[0]&&x[0]!=="x")])}${F("riskNote","Poznámka k zajištění",P.riskNote,{txt:1})}</div>`,"Na stránce Co je potřeba zajistit se vedle navrženého řešení ukáže logo druhé pojišťovny s textem „alternativa s podobným krytím“.")}
    ${more("graf","Graf života: co dá stát",`<p class="small muted">Orientačně v % čistého příjmu.</p><div class="grid g4">${F("est.pn","Neschopnost",P.est.pn)}${F("est.inv1","Invalidita 1. st.",P.est.inv1)}${F("est.inv3","Invalidita 3. st.",P.est.inv3)}${F("est.death","Úmrtí (vdovský, sirotčí)",P.est.death)}</div>`)}
    ${more("pece",`Stránka Dlouhodobá péče <span class="small muted">${P.showCare?"je v plánu":"není v plánu"}</span>`,`<label class="toggle"><input type="checkbox" data-pfc="showCare" ${P.showCare?"checked":""}> Zobrazit stránku Dlouhodobá péče</label><label class="toggle"><input type="checkbox" data-pfc="showParents" ${P.showParents?"checked":""}> I s odstavcem o rodičích</label><div class="grid g2">${F("careRent","Navržená renta (Kč/měs.)",P.careRent,{ph:"15000"})}</div>`)}`; },
  duch:()=>`${adults.map(([x,i])=>`<section class="fpbox"><h3>${h(x.name||"Dospělý")}</h3><div class="grid g3">${F(`people.${i}.gross`,"Hrubá mzda (Kč/měs.)",x.gross)}${F(`people.${i}.retireAge`,"Důchod ve věku",x.retireAge)}${F(`people.${i}.want`,"Chce v důchodu (Kč/měs.)",x.want)}${F(`people.${i}.insYears`,"Roky pojištění",x.insYears,{ph:"prázdné = důchodový věk − 20"})}${F(`people.${i}.kids`,"Vychované děti",x.kids)}</div><p class="fpnote" data-pen="${i}">${penText(x)}</p></section>`).join("")||`<p class="muted">Nejdřív přidej dospělého v kroku Domácnost.</p>`}
    ${box("Renta",`<div class="grid g2">${F("payoutYears","Renta po dobu (let)",P.payoutYears)}${F("inflation","Inflace (% ročně)",P.inflation)}</div>`,`Odhad podle vzorce ČSSZ, parametry ${PENSION.year}. Spoření na důchod přidáš v kroku Produkty.`)}`,
  prod:()=>`${P.products.map((x,i)=>{ const K=KINDS[x.kind], ins=["zivot","majetek","auto","odpovednost","cestovni","pece","hypo"].includes(x.kind), pn=partnerName(x);
      const fq=freqOf(x), Fq=fq[1][0].toUpperCase()+fq[1].slice(1)+" (Kč)", FS=SEL(`products.${i}.freq`,"Frekvence placení",fq[0],FREQ.filter(f=>ins||f[0]!=="o").map(f=>[f[0],f[1]])), AM=F(`products.${i}.monthly`,Fq,x.monthly);
      return item("prod-"+x.id,gcol(x.goal),PICON[x.kind]||"target",h(x.title||K.n.split(" (")[0]),h([pn||"bez partnera",personName(P,x.who)].filter(Boolean).join(" · "))+` <span data-pres="${i}">${prodResult(x,P)?" · "+h(prodResult(x,P)):""}</span>`,`<b data-pmon="${i}">${num(x.monthly)?kc(x.monthly):"– Kč"}</b><span class="small muted">${freqOf(x)[1]}</span>`,`
      <div class="grid g4">${SEL(`products.${i}.kind`,"Druh",x.kind,Object.entries(KINDS).map(([k,v])=>[k,v.n]))}${SEL(`products.${i}.partner`,"Partner",x.partner||(x.partnerName||x._other?"x":""),partnerOpts)}${x.partner===""&&(x.partnerName||x._other)?F(`products.${i}.partnerName`,"Název partnera",x.partnerName,{txt:1}):""}${SEL(`products.${i}.who`,"Pro koho",x.who,who)}${ins?FS+AM+F(`products.${i}.years`,"Doba trvání (let)",x.years,{ph:"nepovinné"}):""}</div>
      ${ins?"":`<h4>Výpočet</h4><div class="grid g4">${FS}${AM}${F(`products.${i}.years`,"Doba (let)",x.years)}${F(`products.${i}.rate`,"Výnos (% ročně)",x.rate)}${F(`products.${i}.lump`,"Jednorázově (Kč)",x.lump)}${SEL(`products.${i}.strategy`,"Strategie (v PDF)",x.strategy||"",stratOpts(x.strategy))}${x.kind==="dps"?"":F(`products.${i}.fee`,"Vstupní poplatek (%)",x.fee)}${["dps","dip"].includes(x.kind)?F(`products.${i}.employer`,"Zaměstnavatel (Kč/měs.)",x.employer):""}${["dps","dip","invest","rezerva"].includes(x.kind)?F(`products.${i}.monthlyPlus`,`Varianta Plus (Kč${fq[2]})`,x.monthlyPlus):""}${["dps","dip"].includes(x.kind)?F(`products.${i}.rentY`,"Renta po dobu (let)",x.rentY,{ph:(num(P.payoutYears)||20)+", 0 = nezobrazit"}):""}</div>`}
      ${more("why-"+x.id,`Důvody a námitky <span class="small muted">${WHY.texts(x).length} v PDF</span>`,WHY.planBox(x,i))}
      ${more("pdf-"+x.id,"Texty do PDF",`<div class="grid g3">${F(`products.${i}.title`,"Vlastní název",x.title,{txt:1,ph:K.n})}${SEL(`products.${i}.goal`,"Ke kterému cíli patří",x.goal,Object.entries(GOALS).map(([k,v])=>[k,v.n]))}${F(`products.${i}.params`,"Další parametry (na řádek Název: hodnota)",x.params,{ta:3,wide:1,ph:"Povinné ručení: 100 / 100 mil. Kč"})}</div>`)}
      ${more("osa-"+x.id,`Časová osa v PDF <span class="small muted">text na šipce, poznámka a obrázek vpravo</span>`,`<div class="fposa"><button type="button" class="gibtn" data-osapick="${i}" title="Změnit obrázek" aria-label="Změnit obrázek na časové ose">${osaArt(P,x,"kti")}<i>${ic("pencil")}</i></button><div class="grid g2">${F(`products.${i}.wish`,"Splněné přání (na šipce)",x.wish,{txt:1,ph:"např. nová koupelna"})}${F(`products.${i}.osaNote`,"Poznámka vpravo",x.osaNote,{txt:1,ph:osaNote(Object.assign({},x,{osaNote:""}))})}</div></div>`)}
      <div class="row fpend">${DEL("products",i,"Odebrat produkt")}</div>`); }).join("")||`<p class="muted">Zatím žádný produkt. Vyber, co chceš klientovi navrhnout.</p>`}
    <p class="fpnote" data-offnote ${offNote(P)?"":"hidden"}>${offNote(P)}</p>
    ${box("Přidat produkt",`<div class="fpadd">${Object.entries(KINDS).map(([k,v])=>`<button type="button" data-ladd="products|${k}" ${cv(gcol(v.goal))}>${KALK.ill(PICON[k]||"target","kti")}<span>${v.n.split(" (")[0]}</span></button>`).join("")}</div>`)}`,
  shr:()=>`${box("Doporučení poradce",F("note","Text pro klienta",P.note,{ta:5,wide:1}))}
    ${box("Další kroky",`<div class="grid g2">${SEL("reviewMonths","Kontrola plánu",P.reviewMonths,[[3,"každé 3 měsíce"],[6,"každých 6 měsíců"],[12,"jednou ročně"]])}</div><label>Připomínky</label>${P.reminders.map((x,i)=>`<div class="fpmoney fprem"><input type="date" data-pf="reminders.${i}.date" value="${h(x.date)}" aria-label="Datum"><input data-pf="reminders.${i}.text" value="${h(x.text)}" placeholder="např. konec stavebního spoření" aria-label="Připomínka">${DEL("reminders",i)}</div>`).join("")}${add("reminders","Připomínka")}`,"Konec fixace u závazků se doplní sám.")}
    ${box("Stránky a jejich pořadí v PDF",`<div class="nolist fppages">${pageRows(P)}</div>
      <div class="row" style="margin-top:10px"><select id="fpAddP" style="max-width:260px" aria-label="Partner">${partnerOpts.filter(x=>x[0]&&x[0]!=="x").map(([v,n])=>`<option value="${v}">${h(n)}</option>`).join("")}</select><button class="btn small" id="fpAddPBtn">+ Přidat stránku partnera</button></div>`,"Přetáhni stránku nebo použij šipky. Odškrtnutá se nevytiskne. Titulní strana je vždy první.")}
    <div class="row fpfin"><button class="btn" data-fpact="prev">${ic("eye")} Náhled</button><button class="btn primary" data-fpact="exp">${ic("download")} Export do PDF</button></div>
    ${more("sprava","Správa plánu",`<div class="row"><button class="btn small" id="fpCopy">Duplikovat plán</button><button class="btn danger small" id="fpDel">Smazat plán</button></div>`)}`};
  const si=Math.max(0,STEPS.findIndex(s=>s[0]===step)), s=STEPS[si], prev=STEPS[si-1], next=STEPS[si+1]; GICONS.ensure();
  const html=`<div class="kp argpage fppage"><div class="row"><a href="#/plan/${p.id}" class="btn small ghost">← Plány</a><a href="#/osoba/${p.id}" class="btn small ghost fpwho">${h(D.fullName(p))}</a><span class="grow"></span><button class="btn" data-fpact="prev">${ic("eye")} Náhled</button><button class="btn primary" data-fpact="exp">${ic("download")} Export do PDF</button></div>
  <h1 style="margin-top:8px">${h(P.title)}</h1>
  ${analyzaBar(p,P)}
  <div class="fpstats">${statTiles(P).map(([l,v,neg],i)=>`<div><span>${l}</span><b data-fpstat="${i}" class="${neg?"neg":""}">${v}</b></div>`).join("")}</div>
  <div class="ktabs fpsteps" role="tablist">${STEPS.map(([k,n,art,c],i)=>`<button role="tab" aria-selected="${k===s[0]}" data-fpstep="${k}" class="${k===s[0]?"on":""}" ${cv(c)}>${KALK.ill(art,"kti")}${i+1}. ${n}<span class="fpok" data-fpok="${k}">${stepDone(P,k)?ic("check"):""}</span></button>`).join("")}</div>
  <div class="card fpform" ${cv(s[3])}><div class="khead"><div class="kht"><span class="kn">Krok ${si+1} z ${STEPS.length}</span><h2>${s[1]}</h2><p>${s[4]}</p></div>${KALK.ill(s[2])}</div>
    <div class="fpbody">${body[s[0]]()}</div>
    <div class="row between fpnav">${prev?`<button class="btn" data-fpstep="${prev[0]}">← ${prev[1]}</button>`:"<span></span>"}${next?`<button class="btn primary" data-fpstep="${next[0]}">${next[1]} →</button>`:"<span></span>"}</div></div>
  <p class="small muted">Ukládá se samo. Kroky můžeš vyplňovat v libovolném pořadí.</p></div>`;
  openNew=""; return html;
}
/* Pořadí a výběr stránek: v kroku Shrnutí i v okně exportu */
const pageRows=P=>docPages(P).filter(x=>x.k!=="cover").map((x,i,L)=>`<div class="norow ${x.off?"off":""}" data-pg="${h(x.k)}"><span class="nogrip" aria-hidden="true">${ic("grip")}</span><label class="grow"><input type="checkbox" data-pgon ${x.off?"":"checked"}> <span>${h(x.n)}</span></label><button type="button" class="btn small ghost" data-pgmv="-1" ${i?"":"disabled"} aria-label="${h(x.n)}: posunout nahoru">${ic("arrow-up")}</button><button type="button" class="btn small ghost" data-pgmv="1" ${i<L.length-1?"":"disabled"} aria-label="${h(x.n)}: posunout dolů">${ic("arrow-down")}</button></div>`).join("");
function bindPages(P,save){
  const boxes=()=>document.querySelectorAll(".fppages"), draw=()=>{ save(); boxes().forEach(b=>b.innerHTML=pageRows(P)); };
  boxes().forEach(box=>{ const now=()=>[...box.children].map(e=>e.dataset.pg);
    box.onclick=e=>{ const b=e.target.closest("[data-pgmv]"); if(!b) return; const k=b.closest(".norow").dataset.pg, d=+b.dataset.pgmv, o=now(), i=o.indexOf(k), j=i+d; if(j<0||j>=o.length) return;
      [o[i],o[j]]=[o[j],o[i]]; P.pageOrder=o; draw(); const r=[...box.children].find(x=>x.dataset.pg===k), n=r.querySelector(`[data-pgmv="${d}"]`); (n.disabled? r.querySelector("[data-pgmv]:not(:disabled)") : n).focus(); };
    box.onchange=e=>{ if(e.target.dataset.pgon==null) return; const k=e.target.closest(".norow").dataset.pg, on=e.target.checked;
      if(k==="pece") P.showCare=on; else { const f=k.startsWith("p:")? "hiddenPartners" : "hiddenPages", v=k.startsWith("p:")? k.slice(2) : k; P[f]=(P[f]||[]).filter(x=>x!==v); if(!on) P[f].push(v); } draw(); };
    NAVO.drag(box,()=>{ P.pageOrder=now(); draw(); }); });
}
function view(pid, planId){
  const p=STORE.person(pid); if(!p) return `<p>Kontakt nenalezen.</p>`;
  if(!planId){ cur={pid}; return listView(p); }
  const i=(p.plans||[]).findIndex(x=>x.id===planId); if(i<0) return `<p>Plán nenalezen. <a href="#/plan/${p.id}">Zpět</a></p>`;
  if(p.plans[i].v!==3){ p.plans[i]=migrate(p.plans[i],p); STORE.touch(p); }
  cur={pid, planId}; return editor(p,p.plans[i]);
}
// mazání potvrdí druhé kliknutí
const sure=(b,t)=>{ if(b.dataset.sure) return true; b.dataset.sure=1; b.textContent=t; return false; };
function setPath(o,path,v){ const k=path.split("."); let x=o; for(let i=0;i<k.length-1;i++){ if(x[k[i]]==null) x[k[i]]={}; x=x[k[i]]; } x[k[k.length-1]]=v; }

/* náhled a export v iframe (izolované styly, tiskne jen plán) */
function frameModal(P, ex, title, after){
  APP.modal(`<div class="row between" style="margin-bottom:8px"><h2 style="margin:0">${title}</h2><span class="row">${ex&&!ex.preview?`<button class="btn" id="fpWin" title="Pro iPhone/iPad, když tisk z okna nefunguje">${ic("external")} Otevřít samostatně</button><button class="btn primary" id="fpPrint">${ic("download")} Uložit jako PDF</button>`:""}<button class="btn" id="fpClose">Zavřít</button></span></div>
    <iframe id="fpFrame" style="width:100%;height:75vh;border:1px solid var(--line);border-radius:10px;background:#c9ced6"></iframe>`, c=>{
    c.closest(".modal")&&c.closest(".modal").classList.add("wide");
    const f=c.querySelector("#fpFrame"); f.srcdoc=docHtml(P, ex);
    f.onload=()=>{ try{ const d=f.contentDocument, w=f.clientWidth-30, z=Math.min(1, w/(210*3.78)); d.body.style.zoom=z; }catch(e){} if(after) after(f); };
    c.querySelector("#fpClose").onclick=()=>{ f.srcdoc=""; APP.close(); };
    const wb=c.querySelector("#fpWin"); if(wb) wb.onclick=()=>{ const u=URL.createObjectURL(new Blob([docHtml(P,ex)],{type:"text/html"})); const w=window.open(u,"_blank"); if(!w) APP.toast("Prohlížeč zablokoval nové okno"); setTimeout(()=>URL.revokeObjectURL(u),60000); };
    const pb=c.querySelector("#fpPrint"); if(pb) pb.onclick=()=>{ if(PDFV.noPrint()) return; try{ f.contentDocument.body.style.zoom=1; const w=f.contentWindow; w.focus(); w.print(); setTimeout(()=>{ f.contentDocument.body.style.zoom=Math.min(1,(f.clientWidth-30)/(210*3.78)); },500); }catch(e){ APP.toast("Tisk se nepodařil: "+e.message); } };
  });
}
function exportDialog(p,P){
  const parts=partnersOf(P);
  APP.modal(`<h2>Export do PDF</h2>
    <p class="small muted">Čísla smluv a platební údaje se použijí jen pro tento export. <b>Nikam se neukládají</b> a po zavření okna zmizí.</p>
    ${parts.map(k=>{ const info=partnerInfo(k)||{n:k}; const L=P.products.filter(x=>ownPartner(x)===k&&num(x.monthly)), pay=new Set(L.map(freqOf)).size===1? L.reduce((s,x)=>s+num(x.monthly),0) : 0;
      return `<div class="plgoal" data-exp="${h(k)}"><b>${h(info.n)}</b><div class="grid g3" style="margin-top:6px">
        <div style="grid-column:1/-1"><label>Číslo smlouvy</label><input data-e="contract" autocomplete="off"></div>
        <div><label>Účet pro platbu</label><input data-e="acc" placeholder="123456789/0300 nebo IBAN" autocomplete="off"></div><div><label>Částka (Kč)</label><input data-e="amt" inputmode="decimal" value="${pay||""}"></div><div><label>Variabilní symbol</label><input data-e="vs" inputmode="numeric" autocomplete="off"></div>
        <div><label>Specifický symbol</label><input data-e="ss" inputmode="numeric" autocomplete="off"></div><div><label>Zpráva</label><input data-e="msg" value="${h((P.names||"").slice(0,30))}"></div><div class="small muted" data-qrs style="align-self:end"></div></div></div>`; }).join("")||`<p class="muted">Plán nemá žádné partnery.</p>`}
    <details class="fpmore"><summary>Pořadí a výběr stránek</summary><div class="nolist fppages">${pageRows(P)}</div></details>
    <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn" id="exCancel">Zrušit</button><button class="btn primary" id="exGo">Vytvořit PDF</button></div>`, c=>{
    bindPages(P,()=>{ P.updatedAt=D.now(); STORE.touch(p); });
    c.querySelector("#exCancel").onclick=APP.close;
    c.querySelectorAll("[data-exp] input").forEach(i=>i.addEventListener("input",()=>{ const b=i.closest("[data-exp]"), acc=b.querySelector('[data-e="acc"]').value; b.querySelector("[data-qrs]").textContent= acc? (toIBAN(acc)? "✓ QR platba se vytvoří" : "⚠ Neplatné číslo účtu") : ""; }));
    c.querySelector("#exGo").onclick=()=>{
      const ex={partners:{}}; let bad=false;
      c.querySelectorAll("[data-exp]").forEach(b=>{ const g=n=>b.querySelector(`[data-e="${n}"]`).value.trim(); const q={acc:g("acc"),amt:g("amt"),vs:g("vs"),ss:g("ss"),msg:g("msg")};
        if(q.acc && !toIBAN(q.acc)) bad=true; ex.partners[b.dataset.exp]={contract:g("contract"), amt:q.amt, vs:q.vs, spayd:spayd(q)}; });
      if(bad && !confirm("Některé číslo účtu je neplatné, QR u něj nebude. Pokračovat?")) return;
      APP.close(); frameModal(P, ex, "Hotový plán");
    };
  });
}
function bind(){
  if(!cur) return; const p=STORE.person(cur.pid); if(!p) return;
  const nb=document.getElementById("plNew"); if(nb) nb.onclick=()=>{ const P=blank(p); p.plans=p.plans||[]; p.plans.push(P); p.history.unshift({id:D.uid(),date:D.today(),text:"Finanční plán vytvořen"}); STORE.touch(p); location.hash=`#/plan/${p.id}/${P.id}`; };
  if(!cur.planId) return;
  const P=p.plans.find(x=>x.id===cur.planId); if(!P) return;
  const save=()=>{ P.updatedAt=D.now(); clearTimeout(saveT); saveT=setTimeout(()=>STORE.touch(p),600); };
  const each=(sel,f)=>document.querySelectorAll(sel).forEach(f);
  const info=()=>{ each("[data-pen]",e=>{ const a=P.people[+e.dataset.pen]; if(a) e.innerHTML=penText(a); });
    each("[data-pres]",e=>{ const x=P.products[+e.dataset.pres], t=x&&prodResult(x,P); e.textContent=t? " · "+t : ""; });
    each("[data-pmon]",e=>{ const x=P.products[+e.dataset.pmon]; if(x) e.textContent=num(x.monthly)?kc(x.monthly):"– Kč"; });
    each("[data-pname]",e=>{ const x=P.people[+e.dataset.pname]; if(x) e.textContent=personTitle(x); }); // bez překreslení, aby se neztratilo rozepsané pole
    each("[data-gname]",e=>{ const g=P.goals[+e.dataset.gname]; if(g) e.textContent=g.name||(GOALS[g.cat]||GOALS.jine).n; });
    each("[data-gsum]",e=>{ const g=P.goals[+e.dataset.gsum]; if(g) e.textContent=goalLine(g); });
    each("[data-offnote]",e=>{ e.innerHTML=offNote(P); e.hidden=!e.innerHTML; });
    each("[data-paynote]",e=>{ e.innerHTML=payNote(P); e.hidden=!e.innerHTML; });
    const st=statTiles(P); each("[data-fpstat]",e=>{ const x=st[+e.dataset.fpstat]; e.textContent=x[1]; e.classList.toggle("neg",!!x[2]); });
    each("[data-fpok]",e=>{ const d=stepDone(P,e.dataset.fpok); if(d!==!!e.firstElementChild) e.innerHTML=d?ic("check"):""; }); };
  info();
  const rerender=()=>{ const open={}, foc=(document.activeElement&&document.activeElement.dataset||{}).pf; document.querySelectorAll("[data-fps]").forEach(d=>open[d.dataset.fps]=d.open); const y=window.scrollY; APP.render(); document.querySelectorAll("[data-fps]").forEach(d=>{ if(d.dataset.fps in open) d.open=open[d.dataset.fps]; }); window.scrollTo(0,y); if(foc){ const e=document.querySelector(`[data-pf="${foc}"]`); if(e) e.focus({preventScroll:true}); } };
  document.querySelectorAll("[data-pf]").forEach(e=>{ const ev= e.tagName==="SELECT"||e.type==="date"? "change" : "input";
    e.addEventListener(ev,()=>{ let v=e.value; const path=e.dataset.pf;
      if(/^products\.\d+\.partner$/.test(path)){ const x=P.products[+path.split(".")[1]]; if(v==="x"){ x.partner=""; x._other=true; x.partnerName=x.partnerName||""; } else { x.partner=v; x.partnerName=""; delete x._other; } save(); rerender(); return; }
      setPath(P,path,v);
      if(/^products\.\d+\.kind$/.test(path)){ const x=P.products[+path.split(".")[1]], K=KINDS[v]; x.goal=K.goal; if(K.rate!=null) x.rate=K.rate; x.strategy=K.strategy||""; WHY.kindChanged(x); }
      save(); info(); if(e.tagName==="SELECT") rerender(); }); });
  WHY.bindPlan(document,P,()=>{ save(); rerender(); }); ARG.bindBoxes(document);
  document.querySelectorAll("[data-pfc]").forEach(e=>e.onchange=()=>{ P[e.dataset.pfc]=e.checked; save(); });
  document.querySelectorAll("[data-ladd]").forEach(b=>b.onclick=()=>{ const [list,arg]=b.dataset.ladd.split("|");
    const mk={people:()=>blankPerson(arg||"adult"), expenses:()=>({n:"",v:""}), assets:()=>({n:"",v:""}), debts:()=>({n:"Hypotéka",balance:"",rate:"",pay:"",fixTo:""}), goals:()=>({id:D.uid(),cat:"jine",name:"",desc:"",amount:"",year:"",when:"",prio:P.goals.length+1}), products:()=>blankProduct(arg||"jine"), reminders:()=>({date:"",text:""})}[list];
    const x=mk(); P[list].push(x); if(list==="products") openNew="prod-"+x.id; if(list==="goals") openNew="goal-"+x.id; const now=openNew; save(); rerender();
    if(now){ each(".fpitem",d=>d.open=d.dataset.fps===now); const d=document.querySelector(`[data-fps="${now}"]`); if(d) d.scrollIntoView({block:"nearest"}); } });
  each("[data-osapick]",b=>b.onclick=()=>{ const x=P.products[+b.dataset.osapick], G=GOALS[x.goal]||GOALS.jine; const gl=P.goals.filter(g=>g.cat===x.goal); GICONS.pick(x,G.ic,G.c,()=>{ save(); rerender(); },{title:"Obrázek na časové ose", auto:"Podle cíle", autoArt:gl.length===1&&(gl[0].icon||gl[0].img)?gl[0]:{name:""}}); });
  each("[data-gpick]",b=>b.onclick=e=>{ e.preventDefault(); e.stopPropagation(); const g=P.goals[+b.dataset.gpick], G=GOALS[g.cat]||GOALS.jine; GICONS.pick(g,G.ic,G.c,()=>{ save(); rerender(); }); });
  // obrázek podle názvu se po přepsání názvu obnoví bez překreslení formuláře
  each('[data-pf^="goals."][data-pf$=".name"]',e=>e.addEventListener("change",()=>{ const i=+e.dataset.pf.split(".")[1], g=P.goals[i], b=document.querySelector(`.gibtn[data-gpick="${i}"] .kti`); if(g&&b) b.outerHTML=GICONS.draw(g,(GOALS[g.cat]||GOALS.jine).ic,"kti"); }));
  document.querySelectorAll("[data-ldel]").forEach(b=>b.onclick=()=>{ const [list,i]=b.dataset.ldel.split("|"); if(!sure(b,"Odebrat?")) return; const x=P[list].splice(+i,1)[0]; if(list==="people" && x){ delete (P.risks||{})[x.id]; delete (P.risksNow||{})[x.id]; } save(); rerender(); });
  bindPages(P,save);
  const rb=document.getElementById("fpRisks"); if(rb){ const order=o=>{ const L=ownRisks(P); P.riskList=o.map(k=>L.find(r=>r.k===k)); save(); rerender(); }, keys=()=>[...rb.children].map(e=>e.dataset.rk);
    rb.onclick=e=>{ const b=e.target.closest("[data-rmv],[data-rdel]"); if(!b) return; const k=b.closest("tr").dataset.rk, o=keys(), i=o.indexOf(k);
      if(b.dataset.rmv){ const d=+b.dataset.rmv; [o[i],o[i+d]]=[o[i+d],o[i]]; order(o); const r=[...document.querySelectorAll("#fpRisks tr")].find(x=>x.dataset.rk===k), n=r.querySelector(`[data-rmv="${d}"]`); (n.disabled? r.querySelector("[data-rmv]:not(:disabled)") : n).focus(); return; }
      if(!sure(b,"Odebrat?")) return; [P.risks,P.risksNow].forEach(m=>Object.values(m||{}).forEach(v=>{ delete v[k]; if(k==="tn") delete v.tnp; })); [P.riskNotes,P.recNotes].forEach(m=>{ if(m) delete m[k]; }); order(o.filter(x=>x!==k)); };
    NAVO.drag(rb,()=>order(keys()));
    document.getElementById("fpRiskAdd").onclick=()=>{ const k=document.getElementById("fpRiskNew").value; ownRisks(P).push(k?{k}:{k:"own-"+D.uid(),n:"",u:"Kč",why:""}); save(); rerender(); const l=document.querySelector("#fpRisks tr:last-child input"); if(l) l.focus(); }; }
  const ap=document.getElementById("fpAddPBtn"); if(ap) ap.onclick=()=>{ const k=document.getElementById("fpAddP").value; P.extraPartners=P.extraPartners||[]; if(!P.extraPartners.includes(k)) P.extraPartners.push(k); P.hiddenPartners=(P.hiddenPartners||[]).filter(x=>x!==k); save(); rerender(); };
  const an=document.getElementById("fpAn"); if(an) an.onclick=()=>analyzaDialog(p,P,()=>{ save(); rerender(); });
  each('[data-fpact="prev"]',b=>b.onclick=()=>frameModal(P,{preview:true},"Náhled plánu"));
  each('[data-fpact="exp"]',b=>b.onclick=()=>exportDialog(p,P));
  each("[data-fpstep]",b=>b.onclick=()=>{ if(document.activeElement) document.activeElement.blur(); step=b.dataset.fpstep; APP.render(); const t=document.querySelector(".fpsteps"); if(!t) return; if(t.getBoundingClientRect().top<0) t.scrollIntoView({block:"start"});
    const o=t.querySelector(".on"), a=o.getBoundingClientRect(), q=t.getBoundingClientRect(); if(a.left<q.left) t.scrollLeft-=q.left-a.left+40; else if(a.right>q.right) t.scrollLeft+=a.right-q.right+40; });
  const del=document.getElementById("fpDel"); if(!del) return; // správa plánu je jen v posledním kroku
  del.onclick=()=>{ if(!sure(del,"Opravdu smazat celý plán?")) return; p.plans=p.plans.filter(x=>x.id!==P.id); STORE.touch(p); location.hash=`#/plan/${p.id}`; };
  document.getElementById("fpCopy").onclick=()=>{ const c=JSON.parse(JSON.stringify(P)); c.id=D.uid(); c.title=P.title+" (kopie)"; c.date=D.today(); c.updatedAt=D.now(); p.plans.push(c); STORE.touch(p); location.hash=`#/plan/${p.id}/${c.id}`; };
}
// smyšlená data pro testovací režim: doplní jen to, co je prázdné
function sample(P){
  const y=yearNow(), a=P.people.find(x=>x.kind==="adult")||(P.people.unshift(blankPerson("adult")),P.people[0]), dop=(o,v)=>Object.keys(v).forEach(k=>{ if(o[k]===""||o[k]==null) o[k]=v[k]; });
  dop(a,{name:"Jana",birthYear:y-32,net:38000,gross:49000,kids:1,want:28000});
  if(P.people.length<2) P.people.push(Object.assign(blankPerson("adult"),{name:"Petr",birthYear:y-34,net:42000,gross:55000,want:30000}),Object.assign(blankPerson("child"),{name:"Emička",birthYear:y-4}));
  dop(P,{subtitle:"s dcerou Emičkou",reserveNow:60000,note:"Nejdřív zajistíme příjmy rodiny a rezervu na tři měsíce, potom začneme budovat peníze na důchod a na bydlení.",riskNote:"Částky odpovídají příjmům a závazkům rodiny.",careRent:15000}); dop(P.adviser,{name:"Alex Ukázka",phone:"600 000 000",email:"alex@example.com"});
  if(!P.expenses.some(x=>num(x.v))){ const V=[14000,13000,5000,"",4000,6000]; P.expenses.forEach((x,i)=>{ if(!isPayRow(x)) x.v=V[i]||1000; }); }
  if(!P.assets.length) P.assets.push({n:"Byt",v:4800000}); P.money=P.money||{}; dop(P.money,{free:150000,pension:95000,invest:120000});
  if(!P.debts.length) P.debts.push({n:"Hypotéka",balance:2900000,pay:15200,rate:4.8,fixTo:(y+2)+"-06-30"});
  if(!P.goals.length) P.goals.push({id:D.uid(),cat:"bydleni",name:"Větší byt",desc:"Tři pokoje, blízko školky.",amount:1500000,year:y+8,when:"",prio:1},{id:D.uid(),cat:"deti",name:"Studium Emičky",desc:"",amount:400000,year:y+15,when:"",prio:2},{id:D.uid(),cat:"duchod",name:"Klidný důchod",desc:"",amount:3000000,year:y+33,when:"",prio:3});
  P.risks=P.risks||{}; P.people.filter(x=>x.kind!=="parent").forEach(x=>{ const r=P.risks[x.id]=P.risks[x.id]||{}; dop(r, x.kind==="child"? {tn:2000000,zo:500000,hosp:300} : {death:3000000,inv:3000000,tn:4000000,zo:900000,pn:800}); });
  if(!hasNow(P)){ P.nowName=P.nowName||"starší smlouva"; P.risksNow={[a.id]:{death:800000,inv:1000000,tn:500000,tnp:"5",pn:200,pay:950}}; P.riskNotes=P.riskNotes||{}; dop(P.riskNotes,{inv:"dnes jen 3. stupeň"}); P.recNotes=P.recNotes||{}; dop(P.recNotes,{inv:"klesá spolu s hypotékou"}); }
  if(!P.products.length){ const pr=(k,o)=>P.products.push(Object.assign(blankProduct(k),o)), t=Object.keys(T().partners); pr("zivot",{partner:t[0],monthly:1800}); pr("dps",{partner:t[1],who:a.id,monthly:1700,years:33}); pr("invest",{partner:t[2],monthly:2000,years:15}); pr("rezerva",{monthly:1500,years:3}); }
  if(!P.reminders.length) P.reminders.push({date:(y+1)+"-01-15",text:"Kontrola daňových odpočtů"});
}
window.PLAN={sample, analyzaItems, view, bind, docHtml, pension, prodCalc, taxBack, RISKDEF, RISKSTD, UNITS, toIBAN, spayd, migrate, blank, stateDps, totals, PENSION};
})();
