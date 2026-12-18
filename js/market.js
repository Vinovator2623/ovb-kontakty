/* Panel na Přehledu: kurzy, náměty k oslovení a novinky ze světa financí.
   Kurzy: EUR a USD (ECB přes api.frankfurter.app), BTC (api.coingecko.com). Bez AI, jen veřejná data.
   Novinky: soubor data/news.json, který jednou za hodinu připraví automatický úkol na GitHubu (jen titulky a odkazy).
   Náměty: pevná pravidla podle kalendáře, ke každému hotový text zprávy. */
(function(){
const h=D.esc, S=()=>STORE.settings(), LS="ovbk.market";
const TTL=60*60*1000;
const lsGet=()=>{ try{ return JSON.parse(localStorage.getItem(LS)||"{}"); }catch(e){ return {}; } };
const lsSet=v=>{ try{ localStorage.setItem(LS, JSON.stringify(v)); }catch(e){} };

/* ---------- Ukázková data pro náhled ---------- */
const SAMPLE={
  rates:{ at:Date.now(), list:[
    {id:"eur", name:"EUR", sub:"euro", v:24.31, prev:24.36, unit:"Kč", dec:3},
    {id:"usd", name:"USD", sub:"americký dolar", v:20.87, prev:20.71, unit:"Kč", dec:3},
    {id:"btc", name:"BTC", sub:"bitcoin", v:2153400, prev:2201800, unit:"Kč", dec:0, usd:103150},
    {id:"gold", name:"Zlato", sub:"1 trojská unce", v:86500, prev:86100, unit:"Kč", dec:0, usd:4140},
    {id:"cnb", name:"Sazba ČNB", sub:"2T repo od 6. 11. 2026", v:4, prev:3.75, unit:"%", dec:2, pp:true}]},
  news:{ at:Date.now(), items:[
    {t:"Ukázkový titulek: Bankovní rada ČNB rozhodla o úrokových sazbách", src:"ČNB", d:D.today(), url:"#"},
    {t:"Ukázkový titulek: Jak se letos vyvíjí ceny bytů a hypotéky", src:"Finanční zpravodajství", d:D.today(), url:"#"},
    {t:"Ukázkový titulek: Konec roku a daňové odpočty – co stihnout do 31. 12.", src:"Finanční zpravodajství", d:D.addDays(D.today(),-1), url:"#"},
    {t:"Ukázkový titulek: Inflace v listopadu podle ČSÚ", src:"ČSÚ", d:D.addDays(D.today(),-2), url:"#"}]}
};

/* ---------- Kurzy ---------- */
async function loadRates(){
  const now=Date.now(), c=lsGet();
  if(c.rates && now-c.rates.at<(c.rates.full?TTL:10*60*1000)) return c.rates;
  const d0=D.addDays(D.today(),-10);
  const [fx,btc]=await Promise.all([
    fetch(`https://api.frankfurter.app/${d0}..?from=EUR&to=CZK,USD`).then(r=>r.ok?r.json():null).catch(()=>null),
    fetch("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,pax-gold&vs_currencies=czk,usd&include_24hr_change=true").then(r=>r.ok?r.json():null).catch(()=>null)]);
  const [cnb,cfx]=await Promise.all(["data/cnb.json","data/fx.json"].map(u=>fetch(u,{cache:"no-store"}).then(r=>r.ok?r.json():null).catch(()=>null)));
  const list=[];
  // EUR a USD: přednostně oficiální kurz ČNB (stahuje ho GitHub Action do data/fx.json), záložně ECB
  if(cfx && cfx.EUR && cfx.USD){
    list.push({id:"eur", name:"EUR", sub:"euro · kurz ČNB", v:cfx.EUR.v, prev:cfx.EUR.prev, unit:"Kč", dec:3, day:cfx.date});
    list.push({id:"usd", name:"USD", sub:"americký dolar · kurz ČNB", v:cfx.USD.v, prev:cfx.USD.prev, unit:"Kč", dec:3, day:cfx.date}); }
  else if(fx && fx.rates){ const days=Object.keys(fx.rates).sort(), a=fx.rates[days[days.length-1]], b=fx.rates[days[days.length-2]]||a;
    list.push({id:"eur", name:"EUR", sub:"euro", v:a.CZK, prev:b.CZK, unit:"Kč", dec:3, day:days[days.length-1]});
    list.push({id:"usd", name:"USD", sub:"americký dolar", v:a.CZK/a.USD, prev:b.CZK/b.USD, unit:"Kč", dec:3, day:days[days.length-1]}); }
  if(btc && btc.bitcoin){ const x=btc.bitcoin, ch=x.czk_24h_change||0;
    list.push({id:"btc", name:"BTC", sub:"bitcoin", v:x.czk, prev:x.czk/(1+ch/100), unit:"Kč", dec:0, usd:x.usd}); }
  if(btc && btc["pax-gold"]){ const x=btc["pax-gold"], ch=x.czk_24h_change||0;
    list.push({id:"gold", name:"Zlato", sub:"1 trojská unce", v:x.czk, prev:x.czk/(1+ch/100), unit:"Kč", dec:0, usd:x.usd}); }
  if(cnb && cnb.repo!=null) list.push({id:"cnb", name:"Sazba ČNB", sub:"2T repo od "+D.fmtDate(cnb.since), v:cnb.repo, prev:cnb.prev, unit:"%", dec:2, pp:true});
  if(!list.length) return c.rates||null;
  const order=["eur","usd","btc","gold","cnb"]; list.sort((x,y)=>order.indexOf(x.id)-order.indexOf(y.id));
  const r={at:now, list, full:!!(((cfx&&cfx.EUR)||(fx&&fx.rates))&&btc&&btc.bitcoin)}; c.rates=r; lsSet(c); return r;
}
const fmt=(v,dec)=>Number(v).toLocaleString("cs-CZ",{minimumFractionDigits:dec,maximumFractionDigits:dec});
const time=t=>new Date(t).toLocaleTimeString("cs-CZ",{hour:"2-digit",minute:"2-digit"});
function ratesHtml(R){
  if(!R) return `<p class="muted small">Kurzy se teď nepodařilo načíst (bez internetu?). Zkusím to znovu později.</p>`;
  return `<div class="rates">${R.list.map(x=>{ if(x.pp){ const d=x.v-x.prev; return `<div class="rate"><div><b>${h(x.name)}</b><span class="small muted">${h(x.sub)}</span></div>
      <div class="rv"><b>${fmt(x.v,2)} %</b><span class="rch">${d? (d>0?"zvýšena o ":"snížena o ")+fmt(Math.abs(d),2)+" p. b." : "beze změny"}</span></div></div>`; }
    const ch=x.prev? (x.v/x.prev-1)*100 : 0, cls=ch>0.005?"up":ch<-0.005?"down":"";
    return `<div class="rate"><div><b>${h(x.name)}</b><span class="small muted">${h(x.sub)}</span></div>
      <div class="rv"><b>${fmt(x.v,x.dec)} <span class="small muted">${x.unit}</span></b><span class="rch ${cls}">${ch>0?"▲":ch<0?"▼":"•"} ${fmt(Math.abs(ch),2)} %</span>${x.usd?`<span class="small muted">${fmt(x.usd,0)} USD</span>`:""}</div></div>`; }).join("")}</div>
    <p class="small muted" style="margin:8px 0 0">EUR a USD: oficiální kurz ČNB, změna proti předchozímu vyhlášenému kurzu. BTC a zlato: změna za 24 h, zlato orientačně podle PAX Gold. Sazba ČNB: změna proti předchozí sazbě. Aktualizováno ${time(R.at)}.</p>`;
}

/* ---------- Novinky ---------- */
async function loadNews(){
  const now=Date.now(), c=lsGet();
  if(c.news && now-c.news.at<TTL) return c.news;
  const j=await fetch("data/news.json",{cache:"no-store"}).then(r=>r.ok?r.json():null).catch(()=>null);
  if(!j || !Array.isArray(j.items)) return c.news||null;
  const n={at:now, items:j.items.slice(0,12)}; c.news=n; lsSet(c); return n;
}
function newsHtml(N){
  if(!N || !N.items.length) return `<p class="muted small">Novinky se teď nepodařilo načíst.</p>`;
  return `<div class="news">${N.items.slice(0,8).map(x=>`<a class="nitem" href="${h(x.url)}" target="_blank" rel="noopener"><b>${h(x.t)}</b><span class="small muted">${h(x.src||"")}${x.d?" · "+D.fmtDate(x.d):""}</span></a>`).join("")}</div>
    ${window.PREVIEW?`<p class="small muted" style="margin:8px 0 0">V náhledu jsou ukázkové titulky. Po vydání se načtou skutečné.</p>`:""}`;
}

/* ---------- Náměty k oslovení ---------- */
const P=n=>p=>(p.products||[]).some(x=>D.prodActive(x) && String(x.type||"").startsWith(n));
const isClient=p=>(p.products||[]).some(D.prodActive);
const IDEAS=[
  {id:"odpocty", from:"11-15", to:"12-31", title:"Konec roku: daňové odpočty",
    why:"Platby na penzijko, DIP nebo životní pojištění, které mají jít do odpočtu za letošní rok, musí odejít do 31. 12.",
    who:"Klienti s DPS, DIP nebo životním pojištěním", match:p=>P("DPS")(p)||P("DIP")(p)||P("Životní")(p),
    sms:"Ahoj {jmeno}, blíží se konec roku. Jestli chceš ještě letos využít daňový odpočet za penzijko, DIP nebo životko, platba musí odejít do 31. 12. Mám ti rychle spočítat, kolik by se vyplatilo doplatit? {moje_jmeno}"},
  {id:"vanoce", from:"12-10", to:"12-31", title:"Vánoční a novoroční přání",
    why:"Krátké přání bez prodeje udrží vztah a otevře dveře na leden.",
    who:"Všichni klienti", match:isClient,
    sms:"Ahoj {jmeno}, přeju ti krásné Vánoce a do nového roku hlavně zdraví a pohodu. Děkuju, že mi důvěřuješ. {moje_jmeno}"},
  {id:"novyrok", from:"01-02", to:"01-31", title:"Nový rok, nové cíle",
    why:"Lidé v lednu řeší rozpočet a plány. Dobrá chvíle nabídnout revizi financí nebo finanční plán.",
    who:"Klienti a rozpracované kontakty", match:p=>isClient(p)||(p.roles&&p.roles.klient),
    sms:"Ahoj {jmeno}, šťastný nový rok! Jestli máš na letošek nějaký finanční cíl, rád ti pomůžu sestavit plán, jak ho dosáhnout. Hodila by se ti krátká schůzka? {moje_jmeno}"},
  {id:"potvrzeni", from:"01-15", to:"03-15", title:"Potvrzení k daňovému přiznání",
    why:"Klienti s DPS, DIP nebo životním pojištěním potřebují potvrzení od instituce pro odpočet. Pomoc s tím je dobrá servisní záminka.",
    who:"Klienti s DPS, DIP nebo životním pojištěním", match:p=>P("DPS")(p)||P("DIP")(p)||P("Životní")(p),
    sms:"Ahoj {jmeno}, blíží se daňové přiznání. Potřebuješ potvrzení od pojišťovny nebo penzijní společnosti kvůli odpočtu? Rád ti pomůžu ho zajistit. {moje_jmeno}"},
  {id:"majetek", from:"03-01", to:"04-30", title:"Jarní kontrola pojištění majetku",
    why:"Ceny nemovitostí a vybavení rostou. Starší pojištění bývá podpojištěné.",
    who:"Klienti s pojištěním majetku", match:P("Majetek"),
    sms:"Ahoj {jmeno}, na jaře doporučuju zkontrolovat pojištění bytu a domácnosti. Ceny šly nahoru a starší smlouvy bývají podpojištěné. Mám se na to podívat? {moje_jmeno}"},
  {id:"dovolena", from:"05-15", to:"07-15", title:"Dovolená a cestovní pojištění",
    why:"Před létem lidi řeší cesty. Přirozená záminka se ozvat a připomenout pojištění.",
    who:"Všichni klienti", match:isClient,
    sms:"Ahoj {jmeno}, chystáš se letos na dovolenou? Kdybys řešil cestovní pojištění nebo chtěl zkontrolovat, co máš, ozvi se. {moje_jmeno}"},
  {id:"skola", from:"08-15", to:"09-30", title:"Začátek školy: spoření pro děti",
    why:"Rodiče na začátku školního roku myslí na děti. Dobrá chvíle mluvit o spoření a zajištění rodiny.",
    who:"Kontakty s dětmi", match:p=>!!((p.custom||{}).deti),
    sms:"Ahoj {jmeno}, začíná škola. Přemýšlel jsi někdy o spoření pro děti? Rád ti ukážu, kolik se dá naspořit i s malou měsíční částkou. {moje_jmeno}"},
  {id:"servis", from:"10-01", to:"11-14", title:"Podzimní servis smluv",
    why:"Před koncem roku je čas projít smlouvy a změny v životě (nová práce, bydlení, dítě).",
    who:"Všichni klienti", match:isClient,
    sms:"Ahoj {jmeno}, před koncem roku procházím s klienty smlouvy, jestli pořád sedí na jejich situaci. Našel bys půl hodinky? {moje_jmeno}"}
];
const md=s=>s.slice(5);
const activeIdeas=(t=D.today())=>IDEAS.filter(i=>{ const x=md(t); return i.from<=i.to? (x>=i.from && x<=i.to) : (x>=i.from || x<=i.to); });
function fill(text, p){
  const me=(window.EXTRA&&EXTRA.meOf)? EXTRA.meOf() : {};
  return text.replace(/\{jmeno\}/g, p? (p.firstName||"") : "{jmeno}").replace(/\{moje_jmeno\}/g, me.name||"");
}
function ideasHtml(){
  const L=activeIdeas(), people=STORE.people();
  if(!L.length) return `<p class="muted small">Teď nemám žádný sezónní námět.</p>`;
  return `<div class="ideas">${L.map(i=>{ const n=people.filter(i.match).length;
    return `<div class="idea"><b>${h(i.title)}</b><p class="small">${h(i.why)}</p>
      <div class="row between" style="gap:6px;flex-wrap:wrap"><span class="small muted">${h(i.who)}: <b>${n}</b></span><button class="btn small" data-idea="${i.id}">Koho oslovit a text</button></div></div>`; }).join("")}</div>`;
}
function openIdea(id){
  const i=IDEAS.find(x=>x.id===id); if(!i) return;
  const L=STORE.people().filter(i.match).sort((a,b)=>D.fullName(a).localeCompare(D.fullName(b),"cs"));
  APP.modal(`<h2>${h(i.title)}</h2><p class="small">${h(i.why)}</p>
    <label class="small muted">Text zprávy ({jmeno} se doplní u každého člověka)</label>
    <textarea id="ideaText" rows="5" style="width:100%">${h(i.sms)}</textarea>
    <div class="row" style="gap:6px;margin:8px 0 14px;flex-wrap:wrap"><button class="btn small" id="ideaCopy">Kopírovat text</button><button class="btn small" id="ideaTpl">Uložit do šablon zpráv</button></div>
    <h3>${h(i.who)} (${L.length})</h3>
    <div class="list" style="max-height:40vh;overflow:auto">${L.length? L.map(p=>`<a class="item" href="#/osoba/${p.id}"><span class="t"><b>${h(D.fullName(p))}</b><span class="small muted">${h(p.phone||"")}</span></span><span class="chip">otevřít</span></a>`).join("") : `<p class="muted small">Nikoho takového zatím v kontaktech nemáš.</p>`}</div>
    <p class="small muted">Na kartě člověka klikni ${ic("message")} SMS / WhatsApp a vyber šablonu „${h(i.title)}“.</p>
    <div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn" id="ideaClose">Zavřít</button></div>`, m=>{
  const ta=m.querySelector("#ideaText");
  m.querySelector("#ideaCopy").onclick=()=>{ const t=fill(ta.value,null).replace(/\{jmeno\}/g,""); (navigator.clipboard? navigator.clipboard.writeText(t) : Promise.reject()).then(()=>APP.toast("Zkopírováno")).catch(()=>{ ta.select(); APP.toast("Označeno, zkopíruj Ctrl+C"); }); };
  m.querySelector("#ideaTpl").onclick=()=>{ const s=S(); if(!Array.isArray(s.templates)) s.templates=[]; const ex=s.templates.find(t=>t.ideaId===i.id);
    if(ex){ ex.body=ta.value; } else s.templates.push({id:D.uid(), ideaId:i.id, name:i.title, ch:"sms", subject:"", body:ta.value});
    STORE.settingsChanged(); APP.toast(ex?"Šablona upravena":"Uloženo do šablon zpráv"); };
  m.querySelector("#ideaClose").onclick=()=>APP.close();
  m.querySelectorAll("a.item").forEach(a=>a.addEventListener("click",()=>APP.close()));
  });
}

/* ---------- Bloky panelu ---------- */
function blocks(){
  const c=window.PREVIEW? SAMPLE : lsGet();
  return {
    rates:`<section class="card side-card"><div class="row between"><h2>Kurzy</h2><button class="btn small ghost" data-mreload title="Načíst znovu">${ic("refresh")}</button></div><div id="mk-rates">${c.rates? ratesHtml(c.rates) : `<div class="skel" aria-label="Načítám"><i></i><i></i><i></i><i></i></div>`}</div></section>`,
    ideas:`<section class="card side-card"><h2>Náměty k oslovení</h2>${ideasHtml()}</section>`,
    news:`<section class="card side-card"><h2>Novinky ze světa financí</h2><div id="mk-news">${c.news? newsHtml(c.news) : `<div class="skel" aria-label="Načítám"><i></i><i></i><i></i><i></i></div>`}</div></section>`
  };
}
function bind(force){
  document.querySelectorAll("[data-idea]").forEach(b=>b.onclick=()=>openIdea(b.dataset.idea));
  const rb=document.querySelector("[data-mreload]"); if(rb) rb.onclick=()=>{ const c=lsGet(); delete c.rates; delete c.news; lsSet(c); bind(true); };
  if(window.PREVIEW) return;
  loadRates().then(R=>{ const el=document.getElementById("mk-rates"); if(el) el.innerHTML=ratesHtml(R); });
  loadNews().then(N=>{ const el=document.getElementById("mk-news"); if(el) el.innerHTML=newsHtml(N); });
}
window.MARKET={blocks, bind, IDEAS, activeIdeas, SAMPLE};
})();
