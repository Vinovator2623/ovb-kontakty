/* Grafy pro PDF finančního plánu (window.FPG). Graf života má stejný vzhled jako v analýze (formular.html, grafZivota). */
(function(){
const kc=n=>Math.round(n).toLocaleString("cs-CZ")+" Kč";
const kfmt=n=>Math.abs(n)>=1e6? (n/1e6).toLocaleString("cs-CZ",{maximumFractionDigits:1})+" mil." : Math.round(n/1000)+" tis.";
const PG={
 crutch:`<circle cx="32" cy="9" r="7" fill="#1B2A5C"/><path d="M32 17v20M32 37l-7 22M32 37l7 22M22 22l-6 37M42 22l6 37M18 26h28" stroke="#1B2A5C" stroke-width="4.5" stroke-linecap="round" fill="none"/><rect x="34" y="46" width="9" height="13" rx="3" fill="#fff" stroke="#E76F51" stroke-width="2.5"/>`,
 wheel:`<circle cx="36" cy="9" r="7" fill="#1B2A5C"/><path d="M34 18l-4 18h16l4 16M30 36l-6-12M28 24h12" stroke="#1B2A5C" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="26" cy="46" r="14" stroke="#1B2A5C" stroke-width="4" fill="none"/><circle cx="26" cy="46" r="3" fill="#1B2A5C"/>`,
 xray:`<rect x="12" y="6" width="40" height="54" rx="5" fill="#1B2A5C"/><rect x="24" y="2" width="16" height="8" rx="3" fill="#7d8bb5"/><circle cx="32" cy="20" r="5" fill="#fff"/><path d="M32 25v26M22 30q10 4 20 0M21 36q11 4 22 0M22 42q10 4 20 0M24 48q8 3 16 0" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/>`,
 elder:`<circle cx="28" cy="9" r="7" fill="#1B2A5C"/><path d="M28 18q6 8 4 18M32 36l-6 22M32 36l6 22M30 24l12 8M44 32v26" stroke="#1B2A5C" stroke-width="4.5" stroke-linecap="round" fill="none"/>`,
 bed:`<path d="M6 44h52M8 30v24M56 38v16" stroke="#1B2A5C" stroke-width="4.5" stroke-linecap="round"/><rect x="10" y="32" width="12" height="8" rx="3" fill="#7d8bb5"/><circle cx="16" cy="26" r="5" fill="#1B2A5C"/><rect x="22" y="34" width="32" height="8" rx="3" fill="#1B2A5C"/><circle cx="46" cy="8" r="5" fill="#E76F51"/><path d="M46 14v14M46 18l-6 8" stroke="#E76F51" stroke-width="4" stroke-linecap="round"/>`,
 candle:`<path d="M32 6c5 7 5 11 0 15c-5-4-5-8 0-15z" fill="#E39B2D"/><rect x="25" y="24" width="14" height="30" rx="3" fill="#1B2A5C"/><path d="M14 58h36" stroke="#1B2A5C" stroke-width="4.5" stroke-linecap="round"/>`
};
const pg=(k,x,y,s)=>`<g transform="translate(${x},${y}) scale(${s})">${PG[k]}</g>`;
const CARE_COST=50000; // orientační cena péče, stejně jako v analýze

/* o: {net, pn, inv1, inv3, death, care:[od,do], pen, debts}, vše v Kč měsíčně kromě debts */
function life(o){
  const W=720,H=334,T=60,B=250,P=o.net||1, yp=v=>B-(B-T)*Math.max(0,Math.min(1,v/P)), inv=[o.inv1,o.inv3];
  const cols=[["pn","Pracovní\nneschopnost",100,"crutch",[o.pn,o.pn],"splátky, léky,\nrehabilitace"],["tn","Trvalé\nnásledky",190,"wheel",inv,"vozík, bydlení,\nauto, pomůcky"],
    ["zo","Závažná\nonemocnění",280,"xray",inv,"léčba, léky,\nlázně"],["inv","Invalidita",370,"elder",inv,"chybí příjem\nna roky"],
    ["dp","Dlouhodobá\npéče",464,"bed",o.care,"péče cca 50 tis.+\n(pečovatel, pomůcky)"],["smrt","Úmrtí",554,"candle",[o.death,o.death],o.debts? "závazky\n"+kfmt(o.debts) : "příjem rodiny\nna roky"]];
  const lbl=(x,t)=>t.split("\n").map((s,i)=>`<tspan x="${x}" dy="${i?13:0}">${s}</tspan>`).join("");
  const rng=([a,b])=>Math.round(a/1000)===Math.round(b/1000)? kfmt(a) : `${Math.round(a/1000)}–${kfmt(b)}`;
  const loss=([a,b],need)=>{ const l1=Math.max(0,need-b), l2=Math.max(0,need-a); return Math.round(l1/1000)===Math.round(l2/1000)? "−"+kfmt(l2) : `−${Math.round(l1/1000)} až ${kfmt(l2)}`; };
  const arrow=(x,y)=>`<path d="M${x},${T} V${y-8}" stroke="#D9614C" stroke-width="4"/><path d="M${x-8},${y-12} L${x},${y} L${x+8},${y-12}Z" fill="#D9614C"/>`;
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;margin:0 0 4mm"><g font-family="Inter">
    <rect x="54" y="${T}" width="550" height="${B-T}" fill="var(--corals)"/><rect x="145" y="${T}" width="270" height="${B-T}" fill="#F3D9D2"/><text x="280" y="${T-8}" text-anchor="middle" font-size="11" fill="#B4472F">trvalé následky a nemoci mohou vést k invaliditě</text>
    ${cols.map(([k,,x,,v])=>v[0]>=(k==="dp"?CARE_COST:P)?`<rect x="${x-44}" y="${T}" width="88" height="${B-T}" fill="#DDF1E9"/>`:"").join("")}
    <line x1="54" y1="${T}" x2="604" y2="${T}" stroke="#D9614C" stroke-width="2" stroke-dasharray="7 5"/>
    ${o.pen?`<rect x="624" y="${yp(o.pen)}" width="86" height="${B-yp(o.pen)}" fill="var(--violets)"/><line x1="624" y1="${yp(o.pen)}" x2="710" y2="${yp(o.pen)}" stroke="var(--violet)" stroke-width="3" stroke-dasharray="6 4"/>`:""}${pg("elder",643,B-62,.75)}
    <line x1="614" y1="${B}" x2="614" y2="34" stroke="var(--navy)" stroke-width="2"/><text x="624" y="28" font-size="15" font-weight="700" fill="var(--navy)">důchod</text>
    <line x1="54" y1="${B}" x2="712" y2="${B}" stroke="var(--navy)" stroke-width="2"/><line x1="54" y1="${B}" x2="54" y2="34" stroke="var(--navy)" stroke-width="2"/>
    <text x="58" y="28" font-size="15" font-weight="700" fill="var(--navy)">čistý příjem ${kc(P)}</text>
    ${[1,.6,.4,0].map(p=>`<text x="48" y="${B-(B-T)*p+4}" text-anchor="end" font-size="12" fill="var(--muted)">${p*100} %</text>`).join("")}
    ${cols.map(([k,t,x,icon,v,sub])=>{ const need=k==="dp"?CARE_COST:P, ok=v[0]>=need, y=Math.min(Math.max(yp(v[0]),T+30),B-74);
      return `${ok?"":arrow(x,y)}<rect x="${x-43}" y="${B-70}" width="86" height="66" rx="8" fill="#fff" stroke="var(--line)"/>${pg(icon,x-14,B-66,.44)}
      <text x="${x}" y="${t.includes("\n")?B-26:B-18}" text-anchor="middle" font-size="11.5" font-weight="600" fill="var(--navy)">${lbl(x,t)}</text>
      <text x="${x}" y="${B+24}" text-anchor="middle" font-size="15" font-weight="700" fill="${ok?"var(--green)":"var(--navy)"}">${ok?"✓ pokryto":rng(v)}</text>
      <text x="${x}" y="${B+42}" text-anchor="middle" font-size="12.5" font-weight="700" fill="${ok?"var(--green)":"var(--red)"}">${ok?kfmt(v[0]):loss(v,need)}</text>
      <text x="${x}" y="${B+62}" text-anchor="middle" font-size="11" fill="var(--muted)">${lbl(x,sub)}</text>`; }).join("")}
    ${o.pen?`<text x="667" y="${B+24}" text-anchor="middle" font-size="15" font-weight="700" fill="var(--navy)">${kfmt(o.pen)}</text>`:""}<text x="667" y="${B+62}" text-anchor="middle" font-size="11" fill="var(--muted)">${lbl(667,"s věkem rostou\nnáklady na péči")}</text>
    <text x="6" y="${B+24}" font-size="12" fill="var(--muted)">příjem</text><text x="6" y="${B+42}" font-size="12" fill="var(--muted)">ztráta</text><text x="6" y="${B+62}" font-size="12" fill="var(--muted)">náklady</text></g></svg>`;
}

/* Křivka vývoje hodnoty jako v kalkulačce investic. rows z FIN.invest, half = poloviční šířka stránky */
function curve(rows, y0, half){
  if(rows.length<2) return "";
  const W=half?260:520, H=half?150:165, L=half?40:46, R=10, T=12, B=20, X1=rows[rows.length-1].y, fs=half?8.5:9.5;
  const max=Math.max(1,...rows.map(r=>Math.max(r.v,r.paid))), mag=Math.pow(10,Math.floor(Math.log10(max/3))), st=[1,2,2.5,5,10].map(m=>m*mag).find(s=>max/s<=4)||mag*10, top=Math.ceil(max/st)*st;
  const x=v=>L+(W-L-R)*v/X1, y=v=>H-B-(H-T-B)*v/top, path=k=>rows.map((r,i)=>`${i?"L":"M"}${x(r.y).toFixed(1)},${y(r[k]).toFixed(1)}`).join("");
  const area=k=>`${path(k)}L${x(X1).toFixed(1)},${y(0)}L${x(0)},${y(0)}Z`, xs=[1,2,5,10,20].find(s=>X1/s<=(half?4:8))||20;
  let g=""; for(let v=0;v<=top+1e-6;v+=st) g+=`<line x1="${L}" x2="${W-R}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke="#E3E7EE"/><text x="${L-5}" y="${(y(v)+3).toFixed(1)}" text-anchor="end">${v?kfmt(v):0}</text>`;
  for(let v=0;v<=X1;v+=xs) g+=`<text x="${x(v).toFixed(1)}" y="${H-6}" text-anchor="${!v?"start":x(v)>W-R-12?"end":"middle"}">${y0+v}</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block" class="fpcurve"><g font-family="Inter" font-size="${fs}" fill="#717A8C">${g}<path d="${area("v")}" fill="#1BA3D9" opacity=".16"/><path d="${area("paid")}" fill="#1B2A5C" opacity=".12"/><path d="${path("paid")}" fill="none" stroke="#1B2A5C" stroke-width="1.8" stroke-dasharray="5 4"/><path d="${path("v")}" fill="none" stroke="#1BA3D9" stroke-width="2.6"/></g></svg>
    <div class="fpleg"><span><i style="border-top:.8mm solid #1BA3D9"></i>hodnota</span><span><i style="border-top:.6mm dashed #1B2A5C"></i>vloženo</span></div>`;
}
/* Vodorovný pruh: z čeho se výsledek skládá. parts: [název, částka, barva] */
function bar(parts){
  parts=parts.filter(p=>p[1]>0.5); const t=parts.reduce((a,p)=>a+p[1],0); if(!t) return "";
  return `<div class="fphbar">${parts.map(p=>`<i style="width:${(p[1]/t*100).toFixed(2)}%;background:${p[2]}"></i>`).join("")}</div><div class="fpleg">${parts.map(p=>`<span><i style="width:2.6mm;height:2.6mm;border-radius:50%;background:${p[2]}"></i>${p[0]} <b>${kfmt(p[1])}</b> (${Math.round(p[1]/t*100)} %)</span>`).join("")}</div>`;
}
/* Porovnání pojistek (plán i kalkulačka). rows: {n, u, a, b, pa, pb, note}; a = stará, b = nová nebo doporučená, pa/pb = progrese (1, 5, 10).
   o: {la, lb, hi, plan (vpravo „chybí / stačí“), pay:[stará, nová, text nové]} */
const PROG=[["","bez progrese"],["5","progrese 5×"],["10","progrese 10×"]];
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const unit=(u,v)=>Math.round(v).toLocaleString("cs-CZ")+(!u||u==="Kč"?"":u==="Kč/měs."?"/měs.":" "+u);
const amount=(u,v,p)=>unit(u,v)+(p>1?`<small class="fpprog">progrese ${p}×, až ${unit(u,v*p)}</small>`:"");
// nejvyšší plnění obou smluv a co je pro klienta výhodnější
const diff=r=>{ const a=(+r.a||0)*(+r.pa||1), b=(+r.b||0)*(+r.pb||1); return {a, b, d:b-a, win:a===b||(!a&&!b)?"":b>a?"b":"a", prog:(+r.a&&+r.pa>1)||(+r.b&&+r.pb>1)}; };
function compare(rows,o){
  const w=(x,k)=>o.hi&&x===k?" win":"", pay=o.pay||[0,0], pw=pay[0]&&pay[1]&&pay[0]!==pay[1]? (pay[0]<pay[1]?"a":"b") : "", pd=pay[1]-pay[0];
  return `<table class="fpcmp"><tr><th>Riziko</th><th class="r">${esc(o.la)}</th><th class="r">${esc(o.lb)}</th><th class="r">Rozdíl</th></tr>${rows.map(r=>{ const x=diff(r);
    const t=o.plan? (!x.b?["","–"]:x.d>0?["red","chybí "+unit(r.u,x.d)]:["ok2","stačí"]) : !x.d?["","stejné"]:x.d>0?["ok2","+"+unit(r.u,x.d)]:["red","−"+unit(r.u,-x.d)];
    return `<tr><td>${esc(r.n)}${r.note?`<small class="fpcn">${esc(r.note)}</small>`:""}</td><td class="r${w(x.win,"a")}">${+r.a?amount(r.u,+r.a,+r.pa):"nemá"}</td><td class="r${w(x.win,"b")}">${+r.b?amount(r.u,+r.b,+r.pb):o.plan?"–":"nemá"}</td><td class="r ${t[0]}">${t[1]}${x.prog&&x.d?`<small class="fpprog">v nejvyšším plnění</small>`:""}</td></tr>`; }).join("")}
    ${pay[0]||pay[1]?`<tr class="sum"><td>Platba měsíčně</td><td class="r${w(pw,"a")}">${pay[0]?kc(pay[0]):"–"}</td><td class="r${w(pw,"b")}">${pay[1]?kc(pay[1]):pay[2]||"–"}</td><td class="r">${pay[0]&&pay[1]?(pd?(pd>0?"+":"−")+kc(Math.abs(pd)):"stejná"):""}</td></tr>`:""}</table>`;
}
const progNote=rows=>rows.some(r=>diff(r).prog)?" Progrese: rozdíl počítáme z nejvyššího plnění (při nejtěžších následcích). U lehčích úrazů rozhoduje hlavně základní částka.":"";
const css=`.fpcmp{font-size:9.2pt}.fpcmp small{display:block;font-size:7.4pt;font-weight:500;color:var(--muted);line-height:1.3}.fpcmp .fpcn{white-space:pre-wrap;max-width:70mm}.fpcmp td.win{background:var(--greensoft);color:var(--green);font-weight:700}.fpprog{display:block;font-size:7.4pt;font-weight:500;color:var(--muted)}.fpleg{display:flex;flex-wrap:wrap;gap:.5mm 4mm;font-size:7.8pt;color:var(--muted);margin-top:1mm}.fpleg span{display:inline-flex;align-items:center;gap:1.2mm}.fpleg i{width:5mm;flex:none}.fpleg b{color:var(--navy)}.fphbar{display:flex;height:5mm;border-radius:2.5mm;overflow:hidden;margin-top:2.5mm}.fphbar i{display:block;height:100%}.ok2{color:var(--green);font-weight:700}`;
window.FPG={life, curve, bar, compare, diff, unit, amount, progNote, PROG, css};
})();
