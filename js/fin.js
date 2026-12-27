/* Finanční vzorce společné pro Kalkulačky a Finanční plán.
   Stejné jako Excel „Investiční kalkulačka na vše“:
   - investovaná částka = placená / (1 + vstupní poplatek)
   - výnos v podperiodě = (1 + roční výnos)^(1/počet podperiod) − 1
   - pravidelné vklady: FV(sazba, počet, −vklad, 0, 1), tedy vklad na začátku období
   - jednorázový vklad: investovaná × (1 + roční výnos)^roky
   - období bez vkladů: hodnota × (1 + výnos)^roky
   - pravidelné výběry: PMT(měsíční sazba, měsíce, −hodnota) */
(function(){
const num=v=>{ const n=parseFloat(String(v??"").replace(/\s/g,"").replace(",",".")); return isFinite(n)? n : 0; };
const PER={m:12,q:4,h:2,y:1};
const per=p=>PER[String(p||"m").toLowerCase()]||12;
const prate=(ratePct,k)=>Math.pow(1+num(ratePct)/100,1/k)-1;
// Excel FV(r, n, −pmt, 0, 1)
const fvDue=(pmt,r,n)=> r? pmt*(Math.pow(1+r,n)-1)/r*(1+r) : pmt*n;
// Excel −PMT(r, n, pv) – výplata na konci měsíce
const pmt=(pv,r,n)=> n<=0? 0 : r? pv*r/(1-Math.pow(1+r,-n)) : pv/n;

/* Model investice.
   o: {pay (placená částka za období), per ("m"|"q"|"h"|"y"), lump, years, rate, fee (% z pravidelných), feeL (% z jednorázového),
       have (už naspořeno, bez poplatku), pause (roky bez vkladů), rateP (výnos v období bez vkladů, prázdné = rate)} */
function invest(o){
  const k=per(o.per), years=Math.max(0,num(o.years)), n=Math.round(years*k), r=prate(o.rate,k), R=num(o.rate)/100;
  const pay=num(o.pay), lump=num(o.lump), have=num(o.have), payInv=pay/(1+num(o.fee)/100), lumpInv=lump/(1+num(o.feeL)/100);
  const pause=Math.max(0,Math.round(num(o.pause))), RP=(o.rateP===""||o.rateP==null? num(o.rate) : num(o.rateP))/100;
  const at=t=>{ const nn=Math.min(n,Math.round(t*k)); return fvDue(payInv,r,nn) + (lumpInv+have)*Math.pow(1+R,Math.min(t,years)); };
  const paidAt=t=>lump + pay*Math.min(n,Math.round(t*k));
  const endSave=at(years), end=endSave*Math.pow(1+RP,pause), paid=paidAt(years), invested=lumpInv+payInv*n;
  const rows=[]; const Y=Math.ceil(years);
  for(let y=0;y<=Y;y++){ const t=Math.min(y,years); rows.push({y, paid:paidAt(t)+have, v:at(t), pause:false}); }
  for(let y=1;y<=pause;y++) rows.push({y:Y+y, paid:paid+have, v:endSave*Math.pow(1+RP,y), pause:true});
  return {k, n, paid, invested, fees:paid-invested, endSave, end, gain:end-paid-have, rows};
}
// Skutečná roční výnosnost po poplatcích (Excel: (1+RATE(n, placená, 0, −FV, 1))^k − 1), počítá se půlením intervalu
function effRate(o, target){
  const f=x=>invest(Object.assign({},o,{rate:x, fee:0, feeL:0, pause:0})).endSave;
  let lo=-99, hi=100; if(f(hi)<target) return null;
  for(let i=0;i<80;i++){ const m=(lo+hi)/2; f(m)<target? lo=m : hi=m; }
  return (lo+hi)/2;
}
// Měsíční výběr z kapitálu po dobu let
const payout=(cap, years, ratePct)=>pmt(num(cap), prate(ratePct,12), Math.round(num(years)*12));
// Kolik placené částky za období je potřeba, aby vklady narostly na cíl (vklad na začátku období)
function needPay(target, years, ratePct, k){ k=k||12; const n=Math.round(num(years)*k), r=prate(ratePct,k); return n<=0? 0 : r? num(target)*r/((Math.pow(1+r,n)-1)*(1+r)) : num(target)/n; }
// Anuitní úvěr: splátka a průběh po letech
function loan(P, ratePct, years){
  P=num(P); const r=num(ratePct)/100/12, n=Math.round(num(years)*12), pay= n<=0? 0 : r? P*r/(1-Math.pow(1+r,-n)) : P/n;
  const rows=[]; let bal=P, intY=0, prinY=0, intT=0;
  for(let i=1;i<=n;i++){ const it=bal*r, pr=Math.min(bal,pay-it); bal-=pr; intY+=it; prinY+=pr; intT+=it;
    if(i%12===0||i===n){ rows.push({y:Math.ceil(i/12), interest:intY, principal:prinY, balance:Math.max(0,bal), intTotal:intT}); intY=0; prinY=0; } }
  return {pay, total:pay*n, interest:intT, rows};
}
// Úvěr se zadanou splátkou (pevná splátka, případně navíc měsíčně): průběh po letech od dneška
function loanRun(B, ratePct, pay, extra){
  B=num(B); const r=num(ratePct)/100/12, P=num(pay)+num(extra||0), rows=[]; let m=0, intY=0, prinY=0, intT=0;
  if(B<=0) return {months:0, interest:0, rows, ok:true};
  if(P<=B*r) return {months:Infinity, interest:Infinity, rows, ok:false};
  while(B>0.005 && m<1200){ m++; const it=B*r, pr=Math.min(B,P-it); B-=pr; intY+=it; prinY+=pr; intT+=it;
    if(m%12===0||B<=0.005){ rows.push({y:Math.ceil(m/12), interest:intY, principal:prinY, balance:Math.max(0,B), intTotal:intT}); intY=0; prinY=0; } }
  return {months:m, interest:intT, rows, ok:true};
}
// Zůstatek anuitního úvěru po k měsících (při stejném úroku celou dobu)
function loanBalance(P, ratePct, years, k){ P=num(P); const r=num(ratePct)/100/12, n=Math.round(num(years)*12), pay=n<=0?0: r? P*r/(1-Math.pow(1+r,-n)) : P/n; let B=P, it=0;
  for(let i=0;i<Math.min(k,n);i++){ const x=B*r; it+=x; B-=pay-x; } return {pay, balance:Math.max(0,B), interest:it}; }
const annuity=(P, ratePct, months)=>{ const r=num(ratePct)/100/12; return months<=0? 0 : r? num(P)*r/(1-Math.pow(1+r,-months)) : num(P)/months; };
// Státní příspěvek na penzijko podle současných pravidel (čísla v OBSAH.par.dps)
const stateDps=own=>{ const Q=OBSAH.par.dps; own=num(own); return own<Q.min? 0 : Math.round(Math.min(own,Q.cap)*Q.pct/100); };
window.FIN={stateDps, num, per, prate, fvDue, pmt, invest, effRate, payout, needPay, loan, loanRun, loanBalance, annuity};
})();
