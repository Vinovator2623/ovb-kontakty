/* Argumenty: důvody a námitky podle oblastí na jednom místě, k tomu Proč já, Proč se mnou spolupracovat a Osnova ÚR.
   Důvody jsou tytéž jako v PDF (WHY, settings.reasons). Námitky jsou tytéž jako na stránce Námitky (OBJ),
   vazba námitka → oblasti je v settings.objTopics = {idNámitky:[oblasti]}. Námitky vidí jen poradce, do PDF nejdou. */
(function(){
const h=D.esc;
const NAMES={zivot:"Životní pojištění",invalid:"Invalidita",pn:"Pracovní neschopnost",pece:"Dlouhodobá péče",odpovednost:"Odpovědnost",
  renta:"Spoření na důchod",dps:"Penzijko (DPS)",dip:"DIP",predcasny:"Předčasný důchod",predduchod:"Předdůchod",
  rezerva:"Finanční rezerva",ucet:"Spořicí účet",invest:"Investice",cil:"Spoření na cíl",
  hypo:"Hypotéka",refi:"Refinancování",hypoinv:"Splácet, nebo investovat",ss:"Stavební spoření",
  majetek:"Nemovitost a domácnost",auto:"Vozidlo",cestovni:"Cestovní pojištění",
  ja:"Proč já",spoluprace:"Spolupráce (ÚR)"};
const GROUPS=[["Zajištění příjmu a rodiny",["zivot","invalid","pn","pece","odpovednost"]],["Důchod",["renta","dps","dip","predcasny","predduchod"]],["Rezerva a investice",["rezerva","ucet","invest","cil"]],["Bydlení a úvěry",["hypo","refi","hypoinv","ss"]],["Majetek a cesty",["majetek","auto","cestovni"]]];
const TABS=[["produkty","Podle oblastí"],["ja","Proč já"],["spoluprace","Proč se mnou spolupracovat"],["ur","Osnova ÚR"]];
/* Výchozí námitky k produktům (obecné návrhy, uživatel je může upravit nebo skrýt) */
const N=(id,topics,q,why,a,ask)=>({id:"pr_"+id, cat:"schuzka", src:"návrh", topics, q, why, a, ask});
const OBJECTIONS=[
  N("nic",["zivot","invalid","pn"],"Mně se nic nestane","Na nepříjemné věci se nemyslí snadno.",["To vám přeju. Pojištění je pro případ, že by se to stalo, protože splátky a výdaje by běžely dál.","Spočítejme, z čeho by rodina žila, kdyby půl roku chyběl váš příjem."],"Kolik měsíců byste vyšli jen z úspor?"),
  N("neplati",["zivot","invalid","pn"],"Pojišťovny stejně nic nezaplatí","Vlastní nebo zprostředkovaná špatná zkušenost.",["Stává se to, hlavně když událost není v krytí nebo v dotazníku chyběl údaj o zdraví.","Proto spolu projdeme výluky i zdravotní dotazník, ať je jasné, co kryté je a co není."],"Stalo se to vám, nebo někomu z okolí?"),
  N("uzmam",["zivot","invalid","pn"],"Pojištění už mám","Nechce řešit nic navíc nebo se bojí, že to bude chtít změnit.",["Výborně. Podíváme se, jestli částky odpovídají dnešnímu příjmu a úvěrům.","Když bude v pořádku, řeknu vám, ať ho necháte být."],"Kdy jste ho naposledy upravovali?"),
  N("stat",["invalid","pn","pece"],"Stát se o mě postará","Nezná výši dávek.",["Stát pomůže, jen dávka obvykle nenahradí celý příjem.","Spočítám vám odhad a uvidíte, kolik by každý měsíc chybělo."],"Kolik podle vás dávka vychází?"),
  N("rodina",["pece"],"Kdyžtak se o mě postará rodina","Spoléhá na blízké, možná s nimi o tom nemluvil.",["Je dobře, že se máte o koho opřít. Péče ale často znamená, že někdo z rodiny omezí práci.","Peníze navíc jim dají možnost volby, jestli pečovat doma, nebo s pomocí."],"Mluvili jste o tom spolu někdy?"),
  N("skoda",["odpovednost"],"Já nikomu škodu neudělám","Nepředstaví si konkrétní situaci.",["Většinou jde o chvilku nepozornosti, třeba na kole, na lyžích nebo u dětí.","Vzhledem k tomu, kolik může škoda stát, je cena pojištění nízká."],"Co byste dělali, kdyby po vás někdo chtěl milion za úraz?"),
  N("nedoziju",["renta","dps","dip"],"Důchodu se stejně nedožiju","Důchod je daleko nebo nevěří systému.",["To nikdo neví. Většina lidí ale v důchodu stráví řadu let.","Naspořené peníze nepropadnou, mohou je dostat vaši blízcí."],"Co byste chtěli dělat, až nebudete muset pracovat?"),
  N("nevydelava",["dps"],"Penzijko skoro nic nevydělá","Má konzervativní nebo starý fond.",["Záleží na strategii. Dynamický fond má jiný potenciál i jiné kolísání než konzervativní.","Podíváme se, jakou strategii máte a jestli odpovídá době do důchodu."],"Víte, v jakém fondu teď peníze máte?"),
  N("vazane",["dip","dps"],"Peníze budou moc dlouho vázané","Bojí se, že je bude potřebovat dřív.",["Vybrat jde i dřív, jen přijdete o výhody od státu a daňové úlevy vracíte.","Proto sem dáme jen tolik, kolik do 60 let nebudete potřebovat, a zvlášť si necháme rezervu."],"Jaká částka by vám v měsíci nechyběla?"),
  N("hned",["predcasny"],"Půjdu do důchodu hned, jak to půjde","Únava, zdraví nebo obava o práci.",["Jde to, ale krácení důchodu je trvalé. Spočítáme, kolik to je měsíčně.","Porovnáme to s předdůchodem nebo s částečným úvazkem a rozhodnete se podle čísel."],"Co je hlavní důvod, proč chcete skončit dřív?"),
  N("nestihnu",["predduchod"],"Tolik už naspořit nestihnu","Částka působí jako příliš vysoká.",["Spočítáme, kolik je potřeba na dobu, kterou chcete pokrýt. Minimum jsou dva roky.","Pomoci může i příspěvek zaměstnavatele a částka, kterou už máte."],"Kolik let před důchodem byste chtěli skončit?"),
  N("nezbyva",["rezerva","ucet","cil"],"Nemám z čeho odkládat","Nemá přehled o výdajích.",["Nemusí to být velká částka, důležitější je pravidelnost.","Projdeme výdaje a uvidíme, jestli něco neplatíte zbytečně."],"Jaká částka by vám v měsíci nechyběla?"),
  N("prijdu",["invest"],"Bojím se, že o peníze přijdu","Špatná zkušenost nebo málo informací.",["Obava je na místě. Hodnota investic kolísá a výnos není zaručený.","Proto začneme rezervou a investujeme jen na delší dobu a do více investic najednou."],"Jaký pokles byste v klidu ustáli?"),
  N("pockam",["invest"],"Počkám, až trhy klesnou","Chce trefit nejlepší chvíli.",["Nejlepší okamžik nikdo spolehlivě neodhadne.","Při pravidelném nákupu část peněz nakoupí i při poklesu."],"Jak poznáte, že ta správná chvíle přišla?"),
  N("banka",["hypo","refi"],"Půjdu rovnou do své banky","Důvěřuje bance, kterou zná.",["To můžete. Její nabídku vezmeme jako jednu z porovnávaných.","Porovnání ukáže, jestli je opravdu výhodná."],"Co je pro vás u hypotéky nejdůležitější?"),
  N("papiry",["refi"],"Nechce se mi to papírovat","Očekává hodně práce a malý přínos.",["S podklady pomůžu, od vás bude potřeba jen pár dokumentů.","Nejdřív spočítáme úsporu a uvidíte, jestli za tu práci stojí."],"Jaká úspora by vám za to stála?"),
  N("dluh",["hypoinv"],"Radši budu bez dluhů","Dluh vnímá jako zátěž, klid je důležitější než výnos.",["To je v pořádku, splacení dluhu je jistá úspora.","Ukážu vám obě cesty v číslech, rozhodnutí je na vás."],"Co by pro vás znamenalo mít hypotéku splacenou?"),
  N("stavebko",["ss"],"Stavebko se už nevyplatí","Slyšel o snížení státní podpory.",["Podpora je dnes nejvýše 1 000 Kč ročně, takže sedí hlavně tomu, kdo chce jistotu nebo úvěr na bydlení.","Porovnáme to s ostatními možnostmi podle toho, na co a kdy peníze potřebujete."],"Na co by ty peníze měly být?"),
  N("nevyhori",["majetek"],"Nám dům nevyhoří","Představuje si jen požár.",["Nejde jen o požár. Škodu udělá i voda z prasklého potrubí nebo vichřice.","Zkontrolujeme hlavně, jestli částka odpovídá dnešní ceně stavby."],"Kdy jste částku v pojistce naposledy měnili?"),
  N("nejlevnejsi",["auto"],"Chci nejlevnější povinné ručení","Bere ho jako povinnost ze zákona.",["Cena je důležitá, porovnejme ale i limity a asistenci.","Uvidíte, kolik stojí vyšší limit, a rozhodnete se."],"Co byste potřebovali, kdyby auto zůstalo stát?"),
  N("karticka",["cestovni"],"Stačí mi kartička pojišťovny","Neví, co evropský průkaz nekryje.",["Evropský průkaz kryje jen nezbytnou péči za podmínek dané země.","Převoz domů, záchranu na horách ani soukromou kliniku zpravidla neplatí."],"Kam a na jak dlouho jedete?"),
  N("karta",["cestovni"],"Mám pojištění ke kartě","Nezná podmínky.",["To může stačit. Zkontrolujeme limit, délku cesty a sporty, které kryje."],"Platí i pro rodinu, která jede s vámi?"),
  N("poradce",["ja"],"Už mám svého poradce","Je spokojený nebo nechce nikoho zradit.",["To je dobře. Můžeme se podívat jen na druhý názor.","Když bude všechno sedět, budete mít jistotu, že je to nastavené správně."],"Kdy jste spolu naposledy procházeli smlouvy?"),
  N("ovb",["ja"],"Vy prodáváte jen to svoje","Pochybuje o tom, komu poradce straní.",["Neplatí mě jedna banka ani pojišťovna. OVB spolupracuje s více partnery, takže můžu nabídky porovnat.","U každého návrhu ukážu výhody i nevýhody a rozhodnutí zůstane na vás."],"Co by vám pomohlo, abyste návrhu mohli věřit?"),
  N("cena",["ja"],"Kolik mě to bude stát?","Čeká skrytý poplatek.",["Za schůzku a analýzu neplatíte nic.","Když si něco sjednáte, dostanu odměnu od instituce. Říkám to rovnou, ať víte, jak to funguje."],"Je ještě něco, co chcete vědět předem?"),
  Object.assign(N("kamaradi",["spoluprace"],"Nechci obtěžovat kamarády","Bojí se, že přijde o vztahy.",["Nejde o přemlouvání. Nabídneš pomoc a ne je v pořádku.","První schůzky u blízkých slouží hlavně k tomu, že ti řeknou upřímnou zpětnou vazbu."],"Co by ti vadilo, kdyby s tím někdo přišel za tebou?"),{cat:"nabor"})
];
const name=k=>NAMES[k]||WHY.title(k);
/* ---------- námitky k oblastem: blok pro kalkulačky, finanční plán i tuto stránku ---------- */
const linked=keys=>OBJ.all().filter(x=>OBJ.topicsOf(x).some(t=>keys.includes(t)));
const objHtml=x=>`<details class="objq"><summary>${h(x.q)}</summary><div>${x.why?`<p class="objwhy">${ic("lightbulb")}<span>${h(x.why)}</span></p>`:""}${(x.a||[]).map(a=>`<p class="objsay">${h(a)}</p>`).join("")}${x.ask?`<p class="objask">${ic("help")}<span><b>Zeptej se:</b> ${h(x.ask)}</span></p>`:""}
      <div class="row objacts"><button type="button" class="btn small ghost" data-oqed="${h(x.id)}">${ic("pencil")} Upravit</button><button type="button" class="btn small ghost" data-oqun="${h(x.id)}">${ic("x")} Odpojit</button></div></div></details>`;
// panel = samostatná karta na stránce Argumenty, jinak sbalený blok pod kalkulačkou nebo produktem
function boxInner(keys, open, panel){ const L=linked(keys), body=`${L.map(objHtml).join("")||`<p class="small muted">K této oblasti zatím není žádná námitka.</p>`}
    <div class="row" style="gap:6px;margin-top:12px"><button type="button" class="btn small" data-oqnew>+ Nová námitka</button><button type="button" class="btn small ghost" data-oqlink>${ic("link")} Připojit existující</button></div>`;
  return panel? `<div class="row between arghd"><h2>Námitky a odpovědi</h2><span class="chip grey">vidíš jen ty</span></div>${body}`
    : `<details class="objlink" ${open?"open":""}><summary>${ic("quote")} Námitky a odpovědi (${L.length}) <span class="small muted">vidíš jen ty, do PDF nejdou</span></summary>${body}</details>`; }
const box=(keys, open, panel)=>`<div class="objbox" data-objbox="${h(keys.join(","))}"${panel?" data-panel":""}>${boxInner(keys, open, panel)}</div>`;
function bindBoxes(root){
  root.querySelectorAll("[data-objbox]").forEach(b=>{ const keys=b.dataset.objbox.split(",");
    const redraw=()=>{ if(!b.isConnected) return APP.render(); b.innerHTML=boxInner(keys,true,"panel" in b.dataset); wire(); };
    const q=id=>OBJ.all().find(x=>x.id===id);
    const wire=()=>{
      b.querySelectorAll("[data-oqed]").forEach(e=>e.onclick=()=>OBJ.edit(q(e.dataset.oqed), redraw));
      b.querySelectorAll("[data-oqun]").forEach(e=>e.onclick=()=>{ const x=q(e.dataset.oqun); OBJ.setTopics(x.id, OBJ.topicsOf(x).filter(t=>!keys.includes(t))); redraw(); APP.toast("Odpojeno. Námitka zůstala v Námitkách."); });
      b.querySelector("[data-oqnew]").onclick=()=>OBJ.edit({id:"own_"+D.uid(), cat:keys.includes("spoluprace")?"nabor":"schuzka", q:"", why:"", a:[], ask:"", src:"vlastní", _new:1, topics:keys.slice(0,1)}, redraw);
      b.querySelector("[data-oqlink]").onclick=()=>pickLink(keys[0], redraw);
    };
    wire();
  });
}
function pickLink(key, after){
  const L=OBJ.all().filter(x=>!OBJ.topicsOf(x).includes(key));
  APP.modal(`<h2>Připojit námitku: ${h(name(key))}</h2><input id="lkQ" placeholder="Hledat námitku…" autocomplete="off"><div id="lkL" class="list" style="max-height:50vh;overflow:auto;margin-top:8px"></div>
    <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn primary" id="lkX">Hotovo</button></div>`, c=>{
    const q=c.querySelector("#lkQ"), out=c.querySelector("#lkL"), done=new Set();
    const draw=()=>{ const n=D.norm(q.value); out.innerHTML=L.filter(x=>!n||D.norm(x.q).includes(n)).map(x=>`<label class="item toggle"><input type="checkbox" data-lk="${h(x.id)}" ${done.has(x.id)?"checked":""}><span class="t"><b>${h(x.q)}</b><span class="small muted">${h(OBJ.topicsOf(x).map(name).join(", "))}</span></span></label>`).join("")||`<p class="small muted">Nic nenalezeno.</p>`;
      out.querySelectorAll("[data-lk]").forEach(e=>e.onchange=()=>{ const x=L.find(y=>y.id===e.dataset.lk), t=OBJ.topicsOf(x).filter(k=>k!==key); if(e.checked){ t.push(key); done.add(x.id); } else done.delete(x.id); OBJ.setTopics(x.id,t); }); };
    q.oninput=draw; draw(); c.querySelector("#lkX").onclick=()=>{ APP.close(); if(done.size) after(); }; });
}
/* ---------- stránka ---------- */
// barva a obrázek oblasti (stejný styl jako kalkulačky a finanční plán)
const ART={zivot:["coral","family"],invalid:["coral","shield"],pn:["coral","umbrella"],pece:["coral","care"],odpovednost:["coral","shield"],
  renta:["violet","chair"],dps:["violet","piggy"],dip:["violet","chart"],predcasny:["violet","hourglass"],predduchod:["violet","cal"],
  rezerva:["blue","wallet"],ucet:["blue","piggy"],invest:["blue","chart"],cil:["blue","target"],
  hypo:["amber","house"],refi:["amber","cal"],hypoinv:["amber","chart"],ss:["amber","piggy"],
  majetek:["teal","house"],auto:["teal","umbrella"],cestovni:["teal","umbrella"],ja:["blue","shield"],spoluprace:["violet","family"]};
const col=k=>{ const c=(ART[k]||["blue"])[0]; return `style="--c:var(--${c});--cs:var(--${c}s)"`; };
const pl=(n,a,b,c)=>n+" "+(n===1?a:n>1&&n<5?b:c);
let q="";
const tile=k=>`<a class="argt" href="#/argumenty/produkty/${k}" ${col(k)}>${KALK.ill(ART[k][1],"kti")}<span><b>${h(name(k))}</b><span class="small muted">${pl(WHY.list(k).length,"důvod","důvody","důvodů")} · ${pl(linked([k]).length,"námitka","námitky","námitek")}</span></span></a>`;
const hit=k=>{ const n=D.norm(q); return !n || D.norm([name(k),...WHY.list(k).map(x=>x.t),...linked([k]).map(x=>x.q)].join(" ")).includes(n); };
const tiles=()=>GROUPS.map(([g,ks])=>[g,ks.filter(hit)]).filter(x=>x[1].length).map(([g,ks])=>`<h3 class="argg">${g}</h3><div class="argts">${ks.map(tile).join("")}</div>`).join("")||`<p class="muted">Nic nenalezeno.</p>`;
const detail=(k, tag, lead)=>`<div ${col(k)}><div class="khead argh"><div class="kht"><span class="kn">${h(tag)}</span><h2>${h(name(k)===WHY.title(k)||k==="ja"||k==="spoluprace"? WHY.title(k) : name(k))}</h2><p>${lead}</p></div>${KALK.ill(ART[k][1])}</div>
  <div class="argcols"><section class="card argp">${WHY.editor([k])}</section><section class="card argp">${box([k],true,true)}</section></div></div>`;
function view(tab, sub){
  tab=TABS.some(t=>t[0]===tab)? tab : "produkty"; KALK.ensureArt();
  const wrap=x=>`<div class="kp argpage"><h1>Argumenty</h1><div class="tabs">${TABS.map(([k,n])=>`<button data-atab="${k}" class="${k===tab?"on":""}">${n}</button>`).join("")}</div>${x}</div>`;
  if(tab==="ur") return wrap(UR.tplView());
  if(tab==="ja") return wrap(detail("ja","Pro klienta","Zaškrtnuté uvidíš v okně Před schůzkou na kartě klienta. Do PDF se netisknou."));
  if(tab==="spoluprace") return wrap(detail("spoluprace","Pro ÚR","Zaškrtnuté uvidíš v osnově ÚR v kroku Proč já."));
  const g=GROUPS.find(x=>x[1].includes(sub));
  if(g) return wrap(`<a class="btn small ghost" href="#/argumenty" style="margin-bottom:8px">← Všechny oblasti</a><div class="ktabs">${g[1].map(k=>`<button data-aarea="${k}" class="${k===sub?"on":""}" ${col(k)}>${KALK.ill(ART[k][1],"kti")}${h(name(k))}</button>`).join("")}</div>${detail(sub,g[0],"Zaškrtnuté důvody se tisknou do PDF kalkulačky i finančního plánu. Co upravíš tady, platí všude.")}`);
  return wrap(`<p class="muted" style="margin:0 0 12px">Vyber oblast. Uvidíš důvody pro klienta a odpovědi na jeho námitky.</p>
    <input id="argQ" placeholder="Hledat oblast, důvod nebo námitku…" value="${h(q)}"><div id="argL">${tiles()}</div>`);
}
function bind(tab){
  document.querySelectorAll("[data-atab]").forEach(b=>b.onclick=()=>{ location.hash="#/argumenty/"+b.dataset.atab; });
  document.querySelectorAll("[data-aarea]").forEach(b=>b.onclick=()=>{ location.hash="#/argumenty/produkty/"+b.dataset.aarea; });
  if(tab==="ur") return UR.tplBind();
  const v=document.getElementById("view"); WHY.bind(v); bindBoxes(v);
  const i=document.getElementById("argQ"); if(i) i.oninput=()=>{ q=i.value; document.getElementById("argL").innerHTML=tiles(); };
}
window.ARG={view, bind, NAMES, GROUPS, OBJECTIONS, name, box, bindBoxes, linked};
})();
