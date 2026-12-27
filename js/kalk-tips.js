/* Vysvětlivky v kalkulačkách: otazník u pojmu, po kliknutí vyjede rámeček.
   Pravidlo: [kalkulačky ("*" = všechny), vzor popisku, nadpis, text]. Platí první shoda, každý pojem se v kalkulačce ukáže jednou. */
(function(){
const T=[
  // zkratky a státní podpora
  ["hypo4",/^LTV/,"LTV (loan to value)","Kolik procent hodnoty nemovitosti si půjčuješ. Úvěr 4 mil. Kč na nemovitost za 5 mil. Kč = 80 %. Zbytek dáváš z vlastních peněz. Jako jediný z těchto ukazatelů má závazný strop."],
  ["hypo4",/^DTI/,"DTI (debt to income)","Kolikanásobek čistého ročního příjmu dlužíš, všechny dluhy dohromady. Dluh 4 mil. Kč a příjem 720 tis. Kč ročně = 5,6×."],
  ["hypo4",/^DSTI při/,"DSTI při vyšším úroku","Stejný výpočet jako DSTI, jen s úrokem o 2 procentní body vyšším. Ukazuje, jestli bys splátky zvládl i po zdražení na konci fixace."],
  ["hypo4",/^DSTI/,"DSTI (debt service to income)","Kolik procent čistého měsíčního příjmu padne na splátky všech úvěrů. Splátky 20 tis. Kč z příjmu 60 tis. Kč = 33 %."],
  ["dps",/^Penzijko \(DPS\)/,"DPS (doplňkové penzijní spoření)","Spoření na důchod u penzijní společnosti. Přidává na něj stát a může i zaměstnavatel. Se státním příspěvkem i daňovou výhodou jde obvykle vybrat až po 10 letech spoření a v 60 letech."],
  ["dps,invest",/^(DIP$|Je to DIP)/,"DIP (dlouhodobý investiční produkt)","Investiční účet na stáří, třeba s fondy. Stát nepřispívá, ale vklady si odečteš z daní. Podmínka: spořit aspoň 10 let a vybírat nejdřív v 60 letech. Při dřívějším výběru se daňová úleva vrací."],
  ["predduchod",/^V DPS mám/,"DPS (doplňkové penzijní spoření)","Spoření na důchod u penzijní společnosti se státním příspěvkem. Předdůchod jde čerpat jen z něj, ne ze starého penzijního připojištění."],
  ["dps",/^Pravidla státního/,"Lepší penzijko","Připravovaná změna zákona. Lidem do 30 let zvyšuje státní příspěvek z 20 % na 40 % vkladu. Zatím neplatí, proto si tu můžeš přepnout i současná pravidla."],
  ["dps",/^Měsíční renta/,"Renta","Kolik by šlo z naspořených peněz vybírat každý měsíc, aby vydržely právě zadaný počet let. Pak jsou peníze vyčerpané."],
  ["dps",/^Výnos při výplatě/,"Výnos při výplatě","Kolik peníze vydělávají, když už se vyplácejí. Nula je opatrný odhad: peníze jen leží a postupně se vybírají."],
  ["dps",/^Státní příspěvek/,"Státní příspěvek","Peníze, které ti stát každý měsíc přidá k vlastnímu vkladu. Počítá se nejvýš z vkladu 1 700 Kč."],
  ["dps",/^Zaměstnavatel/,"Příspěvek zaměstnavatele","Benefit od firmy. Do 50 000 Kč ročně se z něj neplatí daň ani odvody, takže je výhodnější než stejně vysoké zvýšení mzdy."],
  ["dps,invest",/^Odpočet ze základu/,"Odpočet ze základu daně","Částka, o kterou si snížíš příjem, ze kterého se počítá daň. Nejvýš 48 000 Kč ročně dohromady za penzijko nad 1 700 Kč měsíčně, DIP a životní pojištění."],
  ["dps,invest",/^(Vrácená daň|Vráceno na dani|Daň zpět)/,"Vrácená daň","Při dani 15 % se ti vrátí 15 % z odpočtu. Peníze přijdou na účet po ročním zúčtování nebo daňovém přiznání, samy se neinvestují."],
  // investování
  ["*",/^Vstupní poplatek|^Vstupní poplatky/,"Vstupní poplatek","Jednorázový poplatek z každého vkladu. Investuje se až to, co po něm zbude."],
  ["*",/^Skutečná výnosnost/,"Skutečná výnosnost p. a.","Kolik procent ročně investice opravdu vynese po odečtení vstupních poplatků. P. a. (per annum) znamená za rok."],
  ["*",/^Periodicita/,"Periodicita","Jak často peníze posíláš: každý měsíc, čtvrtletí, nebo rok."],
  ["*",/^Jednorázově/,"Jednorázový vklad","Částka, kterou vložíš hned na začátku vedle pravidelných vkladů."],
  ["*",/^(Pak období|Období) bez vkladů/,"Období bez vkladů","Roky, kdy už nic neposíláš, ale peníze zůstávají zainvestované a dál vydělávají."],
  ["invest",/^Pak výběry/,"Výběry (renta)","Kolik let si chceš z naspořených peněz měsíčně vyplácet. Na konci té doby je účet prázdný."],
  ["renta",/^Výnos při výplatě/,"Výnos při výplatě","Výnos v době, kdy už peníze vybíráš. Bývá nižší, protože se drží v opatrnějších investicích."],
  ["predduchod",/^Výnos během/,"Výnos během výplaty","Výnos v době, kdy už z penzijka čerpáš. Bývá nižší, protože peníze leží v opatrnějším fondu."],
  ["hypo3",/^Výnos investice/,"Výnos investice","O kolik procent ročně investice poroste v průměru. Je to odhad, skutečnost kolísá. Splátka hypotéky ušetří úrok jistě, výnos investice jistý není."],
  ["invest,cil,renta,dps,predduchod",/^Výnos( při spoření| do předdůchodu)? \(/,"Výnos (% ročně)","O kolik procent ročně peníze v průměru porostou. Je to odhad, skutečný výnos kolísá a může být i záporný."],
  ["invest,dps",/^Výnos( po poplatku)?$/,"Výnos v korunách","Kolik vydělaly samotné peníze. Je to rozdíl mezi hodnotou na konci a vším, co se vložilo."],
  ["cil",/^Výnos udělá/,"Výnos v korunách","Část cílové částky, kterou nemusíš vložit ty, protože ji vydělá investice."],
  ["renta",/^Inflace/,"Inflace","Zdražování. Při inflaci 2 % ročně koupíš za 30 let za 30 000 Kč zhruba to, co dnes za 16 500 Kč."],
  ["renta",/^Potřebný kapitál/,"Potřebný kapitál","Kolik peněz musíš mít v den odchodu do důchodu, aby vydržely na rentu po celou zadanou dobu."],
  ["renta",/^Renta po dobu/,"Renta","Pravidelná měsíční výplata z vlastních úspor, která doplní státní důchod."],
  ["renta",/^Chybí měsíčně \(v roce/,"Částka v roce odchodu","Dnešní rozdíl přepočtený o inflaci. Věci budou dražší, a tak bude potřeba víc korun na stejnou životní úroveň."],
  // důchody
  ["predcasny",/^Krácení/,"Krácení důchodu","Za každých započatých 90 dní před řádným věkem se důchod trvale sníží. Zpátky se nezvýší ani po dosažení řádného věku."],
  ["predcasny",/^Kdy se to vyrovná/,"Bod vyrovnání","Do té doby jsi celkem dostal víc díky dřívějšímu začátku. Potom už na předčasném důchodu proděláváš."],
  ["predcasny,predduchod",/^Řádný důchodový věk/,"Řádný důchodový věk","Věk, od kterého máš nárok na plný starobní důchod. Záleží na roce narození."],
  ["duchod",/^Důchodový věk/,"Důchodový věk","Věk, od kterého máš nárok na plný starobní důchod. Záleží na roce narození."],
  ["duchod,predcasny,invalid",/^(Doba pojištění (do|v den)|Odpracované roky)/,"Doba pojištění","Roky, kdy za tebe šlo důchodové pojištění: zaměstnání, podnikání, ale i mateřská, rodičovská nebo evidence na úřadu práce."],
  ["duchod,invalid",/^Základní výměra/,"Základní výměra","Pevná část důchodu, stejná pro všechny."],
  ["duchod,invalid",/^Procentní výměra/,"Procentní výměra","Část důchodu podle toho, kolik jsi vydělával a kolik let jsi pojištěný."],
  ["duchod",/^Výchovné/,"Výchovné","Přídavek k důchodu za vychované děti. Dostává ho jen jeden z rodičů."],
  ["duchod,predcasny,invalid",/^Průměrná hrubá mzda/,"Průměrná hrubá mzda","Mzda před odečtením daně a pojištění, průměr za celou kariéru přepočtený na dnešní úroveň. Pokud ho neznáš, zadej dnešní hrubou mzdu."],
  ["predduchod",/^Předdůchod měsíčně/,"Předdůchod","Výplata z vlastního penzijka až 5 let před důchodovým věkem. Na rozdíl od předčasného důchodu nesnižuje státní důchod krácením."],
  ["predduchod",/^Minimum zákona/,"Minimum zákona","Měsíční výplata musí být aspoň 30 % průměrné mzdy. S menší částkou předdůchod čerpat nejde."],
  ["invalid",/^Stupeň invalidity/,"Stupeň invalidity","Podle toho, o kolik klesla schopnost pracovat: I. stupeň 35–49 %, II. stupeň 50–69 %, III. stupeň 70 % a víc. Určuje ho posudkový lékař."],
  ["invalid",/^Započtená doba/,"Započtená doba","Tvoje roky pojištění plus roky, které ti chybějí do důchodového věku. Díky tomu nemají mladí lidé invalidní důchod úplně malý."],
  // výpadek příjmu
  ["nemoc",/^1\.–14\./,"Náhrada mzdy","Prvních 14 dní nemoci platí zaměstnavatel, a to jen za pracovní dny. Osoba samostatně výdělečně činná (OSVČ) nedostane nic."],
  ["nemoc",/^15\.–30\./,"Nemocenské","Dávka od státu od 15. dne za každý kalendářní den. Procento se počítá ze sníženého základu, ne z celé mzdy, proto vyjde méně, než bys čekal."],
  ["nemoc",/^Doporučené denní/,"Denní odškodné","Pojištění, které za každý den nemoci vyplatí sjednanou částku. Tady je spočítané tak, aby doplnilo rozdíl do čistého příjmu."],
  ["nezam",/^Podpora$/,"Podpora v nezaměstnanosti","Dávka od úřadu práce. Počítá se z průměrného čistého výdělku a postupně klesá."],
  ["nezam",/^Průměrný čistý/,"Průměrný čistý příjem","Kolik ti v průměru chodilo na účet v posledním zaměstnání."],
  ["nemoc",/^Čistý příjem/,"Čistý příjem","Kolik ti po odečtení daně a pojištění přijde na účet."],
  ["nemoc,predduchod",/^Hrubá mzda/,"Hrubá mzda","Mzda před odečtením daně a pojištění. Najdeš ji na výplatní pásce."],
  // hypotéka
  ["hypo",/^Test: úrok/,"Procentní bod (p. b.)","Rozdíl mezi dvěma procenty. Z 4,9 % na 6,9 % je to růst o 2 procentní body. Zadej třeba 2 a uvidíš splátku po zdražení."],
  ["hypo,hypo2,hypo3,hypo4",/^Úrok( hypotéky)? \(/,"Úroková sazba","Kolik procent z dlužné částky zaplatíš bance za rok. Platí po dobu fixace, pak banka nabídne novou."],
  ["hypo,hypo4",/^Splatnost \(/,"Splatnost","Za kolik let úvěr splatíš. Delší splatnost znamená nižší splátku, ale víc zaplacených úroků."],
  ["hypo2",/^Původní splatnost/,"Splatnost","Na kolik let byl úvěr na začátku sjednaný."],
  ["hypo,hypo2",/^(Jistina splacená|Splaceno z jistiny)/,"Jistina","Samotná půjčená částka bez úroků. Dluh se snižuje jen o tu část splátky, která jde na jistinu."],
  ["hypo,hypo3,hypo4",/^Měsíční splátka/,"Anuitní splátka","Každý měsíc stejná částka. Na začátku z ní jde většina na úroky, ke konci většina na splacení dluhu."],
  ["hypo2",/^Nový úrok po refixaci/,"Refixace","Konec období s pevným úrokem. Banka nabídne nový úrok a ty ho můžeš přijmout, vyjednat lepší, nebo přejít jinam."],
  ["hypo2",/^Mimořádná splátka/,"Mimořádná splátka","Peníze zaplacené navíc mimo běžné splátky. Celé jdou na snížení dluhu. Na konci fixace jsou zdarma, jindy si banka může účtovat náklady."],
  ["hypo2",/^Zůstatek podle banky/,"Zůstatek úvěru","Kolik bance ještě dlužíš. Přesné číslo najdeš v internetovém bankovnictví, bez něj ho kalkulačka odhadne."],
  ["hypo3",/^Ušetřené splátky/,"Ušetřené splátky","Splátky, které už neplatíš, protože je hypotéka splacená dřív."],
  ["hypo3",/^Náskok/,"Náskok","O kolik korun je na konci lepší nejvýhodnější varianta než ta nejslabší."],
  ["hypo4",/^Účel/,"Účel úvěru","Investiční je úvěr na nemovitost k pronájmu nebo na třetí a další nemovitost. ČNB pro něj doporučuje přísnější hranice."],
  ["hypo4",/^Běžné výdaje/,"Běžné výdaje","Jídlo, energie, doprava, pojistky, děti. Bez splátek úvěrů. Když zadáš méně než životní minimum, počítá se s životním minimem."],
  ["hypo4",/^Ostatní dluhy/,"Ostatní dluhy","Kolik ještě dlužíš na jiných úvěrech. Banky obvykle počítají i limity kreditních karet a kontokorentů, i když je nečerpáš."],
  ["hypo4",/^Nejvyšší úvěr/,"Nejvyšší úvěr v mezích","Největší úvěr, který ještě splní LTV, DTI i DSTI při vyšším úroku a na který stačí rozpočet domácnosti."],
  ["hypo4",/^Příjem potřebný/,"Potřebný příjem","Nejnižší čistý měsíční příjem, se kterým by zadaný úvěr splnil DTI, DSTI při vyšším úroku i rozpočet."],
  ["hypo4",/^Zátěžový test/,"Zátěžový test","Zkouška, jestli rozpočet vydrží úrok o 2 procentní body vyšší."]
];
const SEL="label,.kres span,.klist span,h3,h4,th,td:first-child", clean=e=>e.textContent.replace(/\s+/g," ").trim();
let pop=null, src=null;
function close(focus){ if(!pop) return; pop.remove(); pop=null; if(src){ src.setAttribute("aria-expanded","false"); if(focus) src.focus(); src=null; } }
function open(btn, t){
  close(); const box=document.getElementById("kBody"); if(!box) return;
  src=btn; btn.setAttribute("aria-expanded","true"); pop=document.createElement("div"); pop.className="kpop"; pop.id="kPop"; pop.setAttribute("role","note");
  pop.innerHTML=`<button type="button" class="kpx" aria-label="Zavřít">×</button><b></b><p></p>`; pop.querySelector("b").textContent=t[2]; pop.querySelector("p").textContent=t[3];
  box.appendChild(pop); pop.querySelector(".kpx").onclick=()=>close(true);
  const B=box.getBoundingClientRect(), r=btn.getBoundingClientRect(), w=pop.offsetWidth, hh=pop.offsetHeight, x=r.left-B.left+r.width/2;
  const left=Math.max(0,Math.min(x-w/2, B.width-w)), S=box.closest(".ksheet"), low=Math.min(innerHeight-(innerWidth<900?90:0), S?S.getBoundingClientRect().bottom:1e9), up=r.bottom+hh+12>low && r.top-hh-12>0;
  pop.classList.toggle("up",up); pop.style.left=left+"px"; pop.style.top=(up? r.top-B.top-hh-10 : r.bottom-B.top+10)+"px"; pop.style.setProperty("--ax",(x-left)+"px");
}
// Doplní otazníky do vykreslené kalkulačky (volá se po každém přepočtu)
function apply(id){
  close(); const box=document.getElementById("kBody"); if(!box) return; const L=T.filter(t=>t[0]==="*"||t[0].split(",").includes(id)), used=new Set();
  box.querySelectorAll(SEL).forEach(e=>{ if(e.closest("table.num")) return; const s=clean(e), t=s && L.find(t=>t[1].test(s)); if(!t || used.has(t)) return; used.add(t);
    const b=document.createElement("button"); b.type="button"; b.className="kq"; b.textContent="?"; b.setAttribute("aria-label","Vysvětlit: "+t[2]); b.setAttribute("aria-expanded","false");
    b.onclick=ev=>{ ev.preventDefault(); ev.stopPropagation(); src===b? close() : open(b,t); }; e.append("\u00a0"); e.appendChild(b); });
}
document.addEventListener("click",e=>{ if(pop && !pop.contains(e.target)) close(); });
document.addEventListener("keydown",e=>{ if(e.key==="Escape" && pop) close(true); });
window.KTIPS={apply, close, list:T};
})();
