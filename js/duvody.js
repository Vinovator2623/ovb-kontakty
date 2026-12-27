/* Důvody, proč si produkt sjednat. Tisknou se do PDF kalkulaček a finančního plánu.
   Výchozí návrhy jsou tady; vlastní podoba seznamu je v settings.reasons[téma] = [{id,t,on}] (synchronizuje se).
   on = tiskne se. Ve finančním plánu jde výběr u každého produktu změnit (product.whyL = [{id?,t}]). */
(function(){
const h=D.esc, czk=n=>Math.round(n).toLocaleString("cs-CZ")+" Kč";
/* téma: [nadpis v PDF, [důvody]] – první čtyři jsou předem zaškrtnuté, hvězdička = jen návrh navíc */
const TOPICS={
  zivot:["Proč si sjednat životní pojištění",["Příjem rodiny nestojí jen na zdraví jednoho člověka","Úvěry se splatí i při invaliditě nebo úmrtí","Dávky od státu většinou pokryjí jen část příjmu","Pojištění se dá upravit, když se změní život (dítě, hypotéka)","*Platí 24 hodin denně, doma i v zahraničí","*Čím dřív začnete, tím snazší bývá vstup podle zdravotního stavu","*Děti jdou pojistit na stejné smlouvě"]],
  invalid:["Proč pojistit invaliditu",["Invalidní důchod obvykle nenahradí celý příjem","Hypotéka, nájem i běžné výdaje zůstávají stejné","Jednorázová částka pokryje úvěry, úpravu bydlení i léčbu","Na státní důchod vzniká nárok jen s potřebnou dobou pojištění","*Nejčastěji za invaliditou stojí nemoc, ne úraz","*Pojistit jde už 1. stupeň, kdy je státní důchod nejnižší"]],
  pn:["Proč pojistit pracovní neschopnost",["Nemocenská pokryje jen část příjmu","Výdaje domácnosti běží dál i během nemoci","Nemusíte sahat na úspory určené na jiné cíle","OSVČ bez dobrovolného nemocenského pojištění nedostane od státu nic","*Denní dávka se dá nastavit podle toho, kolik opravdu chybí","*Pomůže hlavně u delší léčby v řádu měsíců"]],
  rezerva:["Proč si vytvořit finanční rezervu",["Výpadek příjmu nebo nečekaný výdaj zvládnete bez půjčky","Doporučená výše je aspoň 3 čisté měsíční příjmy","Peníze jsou dostupné během několika dnů","Dlouhodobé investice nemusíte vybírat v nevhodnou chvíli","*Po naplnění může spoření pokračovat na další cíl","*Můžete začít malou částkou a postupně přidávat"]],
  invest:["Proč začít investovat",["Peníze na běžném účtu ztrácejí hodnotu kvůli inflaci","Pravidelné nákupy rozkládají riziko v čase","Čím delší doba, tím víc pracuje složené úročení","Peníze můžete v případě potřeby vybrat","*Výnos z fondů držených déle než 3 roky se obvykle nedaní","*Začít jde i s menší měsíční částkou","*Rozložení do více fondů snižuje závislost na jedné firmě nebo zemi"]],
  cil:["Proč si na cíl spořit pravidelně",["Cíl má jasnou částku a termín, takže víte, kolik odkládat","Menší pravidelná částka zatíží rozpočet méně než jednorázový výdaj","Čím dřív začnete, tím méně musíte měsíčně dávat","Nemusíte si na cíl půjčovat a platit úroky","*Strategie se volí podle toho, za jak dlouho peníze potřebujete","*Průběh každý rok zkontrolujeme a upravíme"]],
  renta:["Proč si spořit na důchod",["Státní důchod obvykle nestačí na dosavadní životní úroveň","Čím dřív začnete, tím menší částka stačí","Vlastní majetek dává volnost, kdy a jak pracovat","Na vlastní spoření může přispět stát i zaměstnavatel","*Lidí v důchodu přibývá a pracujících na jednoho důchodce ubývá","*Nebudete závislí na pomoci dětí"]],
  dps:["Proč si sjednat doplňkové penzijní spoření",[`Stát přidá až ${czk(FIN.stateDps(OBSAH.par.dps.cap))} měsíčně`,"Zaměstnavatel může přispívat bez daně a odvodů",`Vklad nad ${czk(OBSAH.par.dps.cap)} měsíčně snižuje základ daně`,"Strategii volíte podle věku a vztahu k riziku","*Peníze se dědí nebo připadnou osobě, kterou určíte","*Za podmínek zákona umožní odejít do předdůchodu"]],
  dip:["Proč si sjednat dlouhodobý investiční produkt",[`Vklady snižují základ daně až o ${czk(OBSAH.par.dip.limit)} ročně (společný limit s penzijkem a životním pojištěním)`,"Zaměstnavatel může přispívat bez daně a odvodů","Širší výběr investic než v penzijku","Pravidelné nákupy rozkládají riziko v čase","*Výhody platí při spoření aspoň 10 let a do 60 let věku"]],
  predcasny:["Proč uvažovat o předčasném důchodu",["S prací můžete skončit až o 3 roky dřív","Důchod dostáváte hned, i když práci ztratíte nebo na ni nestačí zdraví","Vlastní úspory nebo renta mohou nižší důchod dorovnat","Pozor: důchod se zkrátí natrvalo, proto porovnejte i předdůchod","*Podmínkou je aspoň 40 let pojištění","*Do důchodového věku si k němu můžete přivydělat jen omezeně"]],
  predduchod:["Proč uvažovat o předdůchodu",["Můžete skončit s prací dřív","Státní důchod se kvůli předdůchodu nekrátí jako u předčasného důchodu","Zdravotní pojištění za vás během předdůchodu za podmínek zákona platí stát","Na spoření přispívá stát a může i zaměstnavatel","*Hodí se hlavně u fyzicky náročné práce"]],
  ss:["Proč si sjednat stavební spoření",["Státní podpora až 1 000 Kč ročně","Úrok znáte předem","Možnost úvěru ze stavebního spoření na bydlení","Vklady jsou ze zákona pojištěné","*Vhodné pro cíl za 6 a více let","*Spořit jde i na jméno dítěte"]],
  hypo:["Proč řešit hypotéku se mnou",["Porovnáme nabídky více bank","Splátku nastavíme tak, aby zbylo i na rezervu","Projdeme podmínky, poplatky a pojištění, nejen úrok","Pohlídáme konec fixace a možnost lepší sazby","*Připravíme podklady a ušetříme čas s vyřizováním","*Předem prověříme, jestli úvěr vychází podle příjmů"]],
  refi:["Proč řešit refinancování",["Na konci fixace jde úvěr převést nebo splatit bez poplatku","Banka nemusí sama nabídnout nejlepší sazbu","I malý rozdíl v úroku znamená za roky velkou částku","Můžete upravit splátku nebo dobu splácení","*Nabídky je dobré začít řešit několik měsíců před koncem fixace","*Jde spojit víc úvěrů do jednoho"]],
  hypoinv:["Proč zvážit investování vedle hypotéky",["Peníze zůstanou dostupné, v nemovitosti jsou vázané","Při vyšším výnosu, než je úrok hypotéky, vyjde investování lépe","Naspořená částka může hypotéku splatit dřív najednou","Vzniká rezerva pro případ výpadku příjmu","*Investice kolísají, splacení dluhu je naopak jistá úspora"]],
  majetek:["Proč pojistit nemovitost a domácnost",["Bydlení bývá největší majetek rodiny","Požár, voda nebo vichřice způsobí škodu, kterou z úspor těžko zaplatíte","Správně nastavená částka brání krácení plnění","Pojistit jde i vybavení domácnosti a odpovědnost","*Pojištění nemovitosti vyžaduje banka u hypotéky","*Starší smlouvy často neodpovídají dnešním cenám stavby"]],
  auto:["Proč správně pojistit vozidlo",["Povinné ručení kryje škody druhým, ne vaše vlastní auto","Škody na zdraví mohou jít do milionů, proto vyšší limit","Havarijní pojištění pomůže po vlastní nehodě, krádeži i živlu","Asistence pomůže při poruše i nehodě","*Připojistit jde skla nebo střet se zvěří","*Bezeškodní průběh se převede do nové smlouvy"]],
  odpovednost:["Proč si sjednat pojištění odpovědnosti",["Za škodu druhému odpovídáte celým svým majetkem","Stačí chvilka nepozornosti na kole, lyžích nebo doma","V práci můžete z nedbalosti platit až 4,5násobek průměrného výdělku","Cena je nízká vzhledem k možné škodě","*Občanská odpovědnost kryje celou domácnost včetně dětí"]],
  cestovni:["Proč si sjednat cestovní pojištění",["Evropský průkaz nekryje převoz domů ani soukromé ošetření","Léčba a záchrana v zahraničí mohou stát statisíce i víc","Asistence pomůže v češtině 24 hodin denně","Pojistit jde i storno zájezdu, zavazadla a odpovědnost","*Na více cest v roce se vyplatí celoroční smlouva"]],
  pece:["Proč pojistit dlouhodobou péči",["Příspěvek od státu pokryje jen část nákladů na péči","Péče může stát desítky tisíc korun měsíčně","Rodina nemusí kvůli péči omezit práci a příjem","Můžete si zvolit péči doma nebo v zařízení"]],
  ucet:["Proč si založit spořicí účet",["Hotovost je hned po ruce","Úrok bývá vyšší než na běžném účtu","Vklady jsou ze zákona pojištěné"]],
  jine:["Proč to řešit",[]],
  ja:["Proč řešit finance se mnou",["Projdeme celé finance, ne jen jeden produkt","U každého návrhu řeknu výhody i nevýhody a rozhodnutí je na vás","Neplatí mě jedna banka ani pojišťovna, porovnám vám nabídky více partnerů","Smlouvy spolu pravidelně zkontrolujeme a upravíme podle života","*Se změnou, škodou nebo dotazem se máte na koho obrátit","*Úvodní schůzka a finanční analýza jsou zdarma","*Sejdeme se osobně i online, podle toho, co vám vyhovuje"]],
  spoluprace:["Proč se mnou spolupracovat",["Začínáš pod vedením a na první schůzky nejdeš bez podpory","Naučíš se rozumět vlastním penězům, i když u toho nezůstaneš","Čas si plánuješ podle sebe, jde to ke škole i k práci","Výdělek záleží na tom, kolik práce do toho dáš","*Školení a společné akce s lidmi, od kterých se dá učit","*Zlepšíš se v komunikaci, organizaci a vystupování","*Postupně si můžeš vybudovat vlastní tým"]]
};
const KALK={invest:["invest"],cil:["cil"],renta:["renta"],dps:["dps","dip"],duchod:["renta"],predcasny:["predcasny"],predduchod:["predduchod"],invalid:["invalid"],nemoc:["pn"],nezam:["rezerva"],pojist:["zivot"],hypo:["hypo"],hypo4:["hypo"],hypo2:["refi"],hypo3:["hypoinv"]};
const S=()=>STORE.settings();
const title=k=>(TOPICS[k]||TOPICS.jine)[0];
const defs=k=>(TOPICS[k]||TOPICS.jine)[1].map((t,i)=>({id:k+(i+1), t:t.replace(/^\*/,""), on:t[0]!=="*"}));
const list=k=>{ const own=(S().reasons||{})[k]; return Array.isArray(own)? own : defs(k); };
const picked=k=>list(k).filter(x=>x.on && x.t.trim()).map(x=>x.t.trim());
function store(k,l){ const st=S(); st.reasons=Object.assign({},st.reasons); if(l) st.reasons[k]=l; else delete st.reasons[k]; STORE.settingsChanged(); }

/* ---------- úprava společného seznamu (kalkulačky i okno z finančního plánu) ---------- */
const row=(x,i,n)=>`<div class="wyr" data-wi="${h(x.id)}"><input type="checkbox" ${x.on?"checked":""} aria-label="Tisknout do PDF" title="Tisknout do PDF"><textarea rows="1" aria-label="Text důvodu">${h(x.t)}</textarea><button type="button" class="btn small ghost" data-wup ${i?"":"disabled"} title="Posunout nahoru" aria-label="Posunout nahoru">${ic("arrow-up")}</button><button type="button" class="btn small ghost" data-wdel title="Odebrat" aria-label="Odebrat důvod">${ic("x")}</button></div>`;
const inner=k=>{ const l=list(k), own=!!(S().reasons||{})[k];
  return `<div class="row between"><b>${h(title(k))}</b>${own?`<button type="button" class="btn small ghost" data-wreset>Obnovit výchozí</button>`:""}</div>
  ${l.map(row).join("")||`<p class="small muted">Zatím tu není žádný důvod.</p>`}
  <div class="wyadd"><input placeholder="Přidat vlastní důvod…" aria-label="Vlastní důvod" maxlength="200"><button type="button" class="btn small" data-wadd>+ Přidat</button></div>`; };
const editor=keys=>keys.map(k=>`<div class="wybox" data-why="${k}">${inner(k)}</div>`).join("");
const grow=t=>{ t.style.height="auto"; t.style.height=t.scrollHeight+2+"px"; };
function bind(root, onChange){
  root.querySelectorAll("[data-why]").forEach(box=>{ const k=box.dataset.why;
    const read=()=>{ const old=list(k); return [...box.querySelectorAll(".wyr")].map(r=>({id:r.dataset.wi, t:r.querySelector("textarea").value.replace(/\s*\n\s*/g," "), on:r.querySelector("input").checked})).filter(x=>x.t.trim()||old.some(o=>o.id===x.id)); };
    const save=l=>{ store(k,l); if(onChange) onChange(); };
    const draw=()=>{ box.innerHTML=inner(k); wire(); };
    const wire=()=>{
      box.querySelectorAll("textarea").forEach(t=>{ grow(t); t.oninput=()=>grow(t); t.onkeydown=e=>{ if(e.key==="Enter"){ e.preventDefault(); t.blur(); } };
        t.onchange=()=>{ save(read().filter(x=>x.t.trim())); draw(); }; });
      box.querySelectorAll(".wyr input").forEach(c=>c.onchange=()=>{ save(read()); if(!box.querySelector("[data-wreset]")) draw(); });
      box.querySelectorAll("[data-wdel]").forEach(b=>b.onclick=()=>{ const id=b.closest(".wyr").dataset.wi; save(read().filter(x=>x.id!==id)); draw(); });
      box.querySelectorAll("[data-wup]").forEach(b=>b.onclick=()=>{ const l=read(), i=l.findIndex(x=>x.id===b.closest(".wyr").dataset.wi); if(i>0){ [l[i-1],l[i]]=[l[i],l[i-1]]; save(l); draw(); } });
      const inp=box.querySelector(".wyadd input"), add=()=>{ const t=inp.value.trim(); if(!t) return; save(read().concat([{id:D.uid(), t, on:true}])); draw(); box.querySelector(".wyadd input").focus(); };
      box.querySelector("[data-wadd]").onclick=add; inp.onkeydown=e=>{ if(e.key==="Enter"){ e.preventDefault(); add(); } };
      const rs=box.querySelector("[data-wreset]"); if(rs) rs.onclick=()=>{ if(!rs.dataset.sure){ rs.dataset.sure=1; rs.textContent="Opravdu zahodit úpravy?"; return; } save(null); draw(); };
    };
    wire();
  });
}
const HINT="Zaškrtnuté důvody se vytisknou do PDF. Text přepíšeš přímo v řádku. Seznam je společný pro kalkulačky i finanční plán, proto do něj nepiš údaje klienta.";
function modal(keys, after){
  APP.modal(`<h2>Důvody ke sjednání</h2><p class="small muted">${HINT}</p>${editor(keys)}<div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn primary" id="wyOk">Hotovo</button></div>`, c=>{
    bind(c); c.querySelector("#wyOk").onclick=()=>{ if(document.activeElement) document.activeElement.blur(); APP.close(); if(after) after(); }; });
}
/* ---------- kalkulačky ---------- */
const kalkKeys=id=>KALK[id]||[];
const kalkCard=id=>kalkKeys(id).length? `<details class="sec wysec" open><summary>Důvody do PDF a námitky</summary><div class="in"><p class="small muted" style="margin-top:0">${HINT}</p>${editor(kalkKeys(id))}${ARG.box(kalkKeys(id))}</div></details>` : "";
const kalkPrint=(id,only)=>{ const g=(only||kalkKeys(id)).map(k=>[title(k),picked(k)]).filter(x=>x[1].length); if(!g.length) return "";
  return `<div class="kwhy${g.length>1?" two":""}">${g.map(([t,l])=>`<div><h3>${h(t)}</h3>${l.map(x=>`<div class="tick"><svg><use href="#i-check"/></svg><span>${h(x)}</span></div>`).join("")}</div>`).join("")}</div>`; };
/* ---------- finanční plán: výběr u konkrétního produktu ---------- */
function ofProduct(x){ // [{id?,t}] – co se u produktu vytiskne
  if(Array.isArray(x.whyL)){ const l=list(x.kind); return x.whyL.map(w=>{ const m=w.id&&l.find(y=>y.id===w.id); return m? {id:m.id,t:m.t} : w; }).filter(w=>String(w.t||"").trim()); }
  const own=String(x.why||"").split("\n").map(s=>s.trim()).filter(Boolean);
  return own.length? own.map(t=>({t})) : list(x.kind).filter(y=>y.on).map(({id,t})=>({id,t}));
}
const texts=x=>[...new Set(ofProduct(x).map(w=>w.t.trim()))].filter(Boolean);
function planBox(x,i){ const on=ofProduct(x), lib=list(x.kind), mine=on.filter(w=>!w.id||!lib.some(y=>y.id===w.id));
  return `<div class="wyplan" data-wyp="${i}" style="grid-column:1/-1"><div class="row between"><label>Důvody pro klienta (${on.length})</label><button type="button" class="btn small ghost" data-wylib>Upravit společný seznam</button></div>
    ${lib.map(y=>`<label class="toggle"><input type="checkbox" data-wyid="${h(y.id)}" ${on.some(w=>w.id===y.id)?"checked":""}> ${h(y.t)}</label>`).join("")}
    ${mine.map((w,j)=>`<div class="row wymine"><span class="grow">${ic("check")} ${h(w.t)} <span class="small muted">(jen v tomto plánu)</span></span><button type="button" class="btn small ghost" data-wyrm="${j}" aria-label="Odebrat důvod">${ic("x")}</button></div>`).join("")}
    <div class="wyadd"><input placeholder="Důvod jen pro tento plán…" aria-label="Důvod jen pro tento plán" maxlength="200"><button type="button" class="btn small" data-wyadd>+ Přidat</button></div>${ARG.box([x.kind])}</div>`; }
function bindPlan(root, P, changed){
  root.querySelectorAll("[data-wyp]").forEach(b=>{ const x=P.products[+b.dataset.wyp]; if(!x) return;
    const lib=()=>list(x.kind), mine=()=>ofProduct(x).filter(w=>!w.id||!lib().some(y=>y.id===w.id));
    const set=(ids,m)=>{ x.whyL=lib().filter(y=>ids.includes(y.id)).map(({id,t})=>({id,t})).concat(m); x.why=""; changed(); };
    const ids=()=>[...b.querySelectorAll("[data-wyid]:checked")].map(c=>c.dataset.wyid);
    b.querySelectorAll("[data-wyid]").forEach(c=>c.onchange=()=>set(ids(),mine()));
    b.querySelectorAll("[data-wyrm]").forEach(c=>c.onclick=()=>set(ids(),mine().filter((_,j)=>j!==+c.dataset.wyrm)));
    const inp=b.querySelector(".wyadd input"), add=()=>{ const t=inp.value.trim(); if(t) set(ids(),mine().concat([{t}])); };
    b.querySelector("[data-wyadd]").onclick=add; inp.onkeydown=e=>{ if(e.key==="Enter"){ e.preventDefault(); add(); } };
    b.querySelector("[data-wylib]").onclick=()=>modal([x.kind], changed);
  });
}
// Po změně druhu produktu zůstanou jen vlastní důvody
function kindChanged(x){ if(!Array.isArray(x.whyL)) return; const m=x.whyL.filter(w=>!w.id); if(m.length) x.whyL=list(x.kind).filter(y=>y.on).map(({id,t})=>({id,t})).concat(m); else delete x.whyL; }
const fit=root=>root.querySelectorAll(".wyr textarea").forEach(grow); // výška řádků po rozbalení skryté části
window.WHY={TOPICS, fit, list, picked, title, editor, bind, modal, kalkCard, kalkPrint, texts, planBox, bindPlan, kindChanged};
})();
