/* Výchozí obsah aplikace: čísla, vysvětlivky, náměty, šablony zpráv a partneři na jednom místě.
   Běžné úpravy se dělají ve Správě obsahu (složka sprava/) a ukládají se do data/obsah.js, tenhle soubor se přitom nemění.
   Spojení výchozího obsahu s úpravami dělá js/obsah.js. Žádná klientská data, repozitář je veřejný. */
window.OBSAH_VYCHOZI={
/* Parametry kalkulaček (ověřit každý leden) */
par:{ year:2026,
  // nemocenské: redukční hranice denního VZ (sdělení MPSV 397/2025 Sb.), sazby ČSSZ
  nem:{rh:[1633,2449,4897], pct:[60,66,72]},
  // náhrada mzdy: hodinové redukční hranice 2026
  nm:{rh:[285.78,428.58,856.98], hoursMonth:40*52/12},
  // podpora v nezaměstnanosti od 1. 1. 2026 (MPSV): max 38 537 Kč, 80/50/40 %
  unemp:{max:38537, tiers:{a:[80,80,50,50,40], b:[80,80,80,50,50,50,40,40], c:[80,80,80,50,50,50,40,40,40,40,40]}},
  inv:{pct:{1:0.5,2:0.75,3:1.5}},
  dip:{limit:48000, tax:15},
  // státní příspěvek na penzijko: % z vkladu do stropu, nárok od minima; young/kid = novela „Lepší penzijko“ (návrh, od 4/2027)
  dps:{cap:1700, pct:20, min:500, youngPct:40, youngAge:30, kidMin:100},
  // předčasný důchod (§ 31, § 36 z. 155/1995 Sb.): max 3 roky dříve, 40 let pojištění, krácení 1,5 % VZ (0,75 % při 45 letech) za každých započatých 90 dní
  early:{maxM:36, minY:40, halfY:45, pct:1.5, half:0.75},
  // předdůchod z DPS: max 5 let dříve, min. 2 roky výplaty, min. splátka 30 % průměrné mzdy (2026 orientačně 14 452 Kč), min. 5 let spoření
  pre:{maxY:5, minY:2, min:14452},
  // bonita: závazný strop LTV 80 % (do 36 let na vlastní bydlení 90 %), DTI/DSTI závazně vypnuté (ČNB 25. 11. 2026).
  // Doporučení ČNB (Věstník 17/2025): zvýšená obezřetnost nad DTI 8 a DSTI 40 % (i se sazbou +2 p. b.), splatnost zpravidla do 30 let, investiční úvěr LTV 70 % a DTI 7.
  bon:{date:"25. 11. 2026", ltv:80, ltvY:90, young:36, dti:8, dsti:40, stress:2, maxY:30, inv:{ltv:70, dti:7}},
  // životní minimum (MPSV, stav 10/2026), Kč/měs.
  zm:{single:5500, first:5000, next:3750, kids:[2480,3050,3490]}
},
/* Státní důchod (ČSSZ) */
pension:{ year:2026, zv:4900, rh1:21546, rh2:195868, band2:26, vychovne:500 },
/* Příspěvek na péči */
care:[["I. lehká",1300],["II. středně těžká",5400],["III. těžká",14800],["IV. úplná",27000]],
/* Vysvětlivky: [kalkulačky ("*" = všechny), vzor popisku, nadpis, text] */
tips:[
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
],
/* Sezónní náměty k oslovení. pro = "klienti" | "rozpracovane" | "deti" | {produkty:[začátky názvů]} */
ideas:[
  {id:"odpocty", from:"11-15", to:"12-31", title:"Konec roku: daňové odpočty",
    why:"Platby na penzijko, DIP nebo životní pojištění, které mají jít do odpočtu za letošní rok, musí odejít do 31. 12.",
    who:"Klienti s DPS, DIP nebo životním pojištěním", pro:{produkty:["DPS","DIP","Životní"]},
    sms:"Ahoj {jmeno}, blíží se konec roku. Jestli chceš ještě letos využít daňový odpočet za penzijko, DIP nebo životko, platba musí odejít do 31. 12. Mám ti rychle spočítat, kolik by se vyplatilo doplatit? {moje_jmeno}"},
  {id:"vanoce", from:"12-10", to:"12-31", title:"Vánoční a novoroční přání",
    why:"Krátké přání bez prodeje udrží vztah a otevře dveře na leden.",
    who:"Všichni klienti", pro:"klienti",
    sms:"Ahoj {jmeno}, přeju ti krásné Vánoce a do nového roku hlavně zdraví a pohodu. Děkuju, že mi důvěřuješ. {moje_jmeno}"},
  {id:"novyrok", from:"01-02", to:"01-31", title:"Nový rok, nové cíle",
    why:"Lidé v lednu řeší rozpočet a plány. Dobrá chvíle nabídnout revizi financí nebo finanční plán.",
    who:"Klienti a rozpracované kontakty", pro:"rozpracovane",
    sms:"Ahoj {jmeno}, šťastný nový rok! Jestli máš na letošek nějaký finanční cíl, rád ti pomůžu sestavit plán, jak ho dosáhnout. Hodila by se ti krátká schůzka? {moje_jmeno}"},
  {id:"potvrzeni", from:"01-15", to:"03-15", title:"Potvrzení k daňovému přiznání",
    why:"Klienti s DPS, DIP nebo životním pojištěním potřebují potvrzení od instituce pro odpočet. Pomoc s tím je dobrá servisní záminka.",
    who:"Klienti s DPS, DIP nebo životním pojištěním", pro:{produkty:["DPS","DIP","Životní"]},
    sms:"Ahoj {jmeno}, blíží se daňové přiznání. Potřebuješ potvrzení od pojišťovny nebo penzijní společnosti kvůli odpočtu? Rád ti pomůžu ho zajistit. {moje_jmeno}"},
  {id:"majetek", from:"03-01", to:"04-30", title:"Jarní kontrola pojištění majetku",
    why:"Ceny nemovitostí a vybavení rostou. Starší pojištění bývá podpojištěné.",
    who:"Klienti s pojištěním majetku", pro:{produkty:["Majetek"]},
    sms:"Ahoj {jmeno}, na jaře doporučuju zkontrolovat pojištění bytu a domácnosti. Ceny šly nahoru a starší smlouvy bývají podpojištěné. Mám se na to podívat? {moje_jmeno}"},
  {id:"dovolena", from:"05-15", to:"07-15", title:"Dovolená a cestovní pojištění",
    why:"Před létem lidi řeší cesty. Přirozená záminka se ozvat a připomenout pojištění.",
    who:"Všichni klienti", pro:"klienti",
    sms:"Ahoj {jmeno}, chystáš se letos na dovolenou? Kdybys řešil cestovní pojištění nebo chtěl zkontrolovat, co máš, ozvi se. {moje_jmeno}"},
  {id:"skola", from:"08-15", to:"09-30", title:"Začátek školy: spoření pro děti",
    why:"Rodiče na začátku školního roku myslí na děti. Dobrá chvíle mluvit o spoření a zajištění rodiny.",
    who:"Kontakty s dětmi", pro:"deti",
    sms:"Ahoj {jmeno}, začíná škola. Přemýšlel jsi někdy o spoření pro děti? Rád ti ukážu, kolik se dá naspořit i s malou měsíční částkou. {moje_jmeno}"},
  {id:"servis", from:"10-01", to:"11-14", title:"Podzimní servis smluv",
    why:"Před koncem roku je čas projít smlouvy a změny v životě (nová práce, bydlení, dítě).",
    who:"Všichni klienti", pro:"klienti",
    sms:"Ahoj {jmeno}, před koncem roku procházím s klienty smlouvy, jestli pořád sedí na jejich situaci. Našel bys půl hodinky? {moje_jmeno}"}
],
/* Výchozí šablony zpráv */
templates:[
  {id:"doporuceni", name:"Prosba o doporučení", ch:"sms", subject:"", body:"Ahoj {jmeno}, ještě jednou díky za důvěru. Jsi s tím, co jsme nastavili, spokojený? Pokud ano, napadá tě někdo z rodiny nebo kamarádů, komu bych mohl taky pomoct? Stačí mi jméno a číslo, ozvu se sám a v klidu. {moje_jmeno}"},
  {id:"fixace", name:"Konec fixace hypotéky", ch:"sms", subject:"", body:"Ahoj {jmeno}, blíží se konec fixace tvé hypotéky. Banka ti pošle nabídku, ale často není nejlepší. Rád ti porovnám nabídky a ohlídám, ať zbytečně nepřeplácíš. Kdy by se ti hodilo to probrat? {moje_jmeno}"},
  {id:"pozvanka", name:"Pozvánka na analýzu", ch:"sms", subject:"", body:"Ahoj {jmeno}, tady {moje_jmeno}. Jak jsme se bavili, rád bych ti ukázal, jak si nastavit finance, aby ti na konci měsíce zbylo víc. Zabere to asi hodinu a je to nezávazné. Hodilo by se ti to tento nebo příští týden?"},
  {id:"pripominka", name:"Připomenutí schůzky", ch:"sms", subject:"", body:"Ahoj {jmeno}, jen připomínám naši schůzku. Kdyby se něco změnilo, dej mi prosím vědět. Těším se! {moje_jmeno}"},
  {id:"narozeniny", name:"Přání k narozeninám", ch:"sms", subject:"", body:"Ahoj {jmeno}, všechno nejlepší k narozeninám! Hlavně zdraví, radost a ať se ti daří. {moje_jmeno}"},
  {id:"svatek", name:"Přání k svátku", ch:"sms", subject:"", body:"Ahoj {jmeno}, přeju ti krásný svátek! {moje_jmeno}"},
  {id:"dekuji", name:"Poděkování za doporučení", ch:"sms", subject:"", body:"Ahoj {jmeno}, moc děkuju za doporučení, vážím si toho. Dám ti vědět, jak to dopadlo. {moje_jmeno}"},
  {id:"shrnuti", name:"Shrnutí po schůzce", ch:"email", subject:"Shrnutí naší schůzky", body:"Dobrý den, {jmeno},\n\nděkuji za dnešní schůzku. Posílám krátké shrnutí:\n\n• Co jsme probrali: \n• Na čem jsme se domluvili: \n• Další krok: \n\nKdybyste měl jakýkoli dotaz, klidně se ozvěte.\n\nS pozdravem\n{moje_jmeno}\n{muj_telefon}\n{muj_email}"},
  {id:"servis", name:"Roční servisní schůzka", ch:"email", subject:"Roční kontrola Vašich financí", body:"Dobrý den, {jmeno},\n\nje to zhruba rok od našeho posledního setkání, a proto bych Vám rád nabídl krátkou kontrolu Vašich smluv a financí. Za rok se často změní příjmy, bydlení nebo rodina a smlouvy je dobré tomu přizpůsobit.\n\nHodil by se Vám termín v příštích dvou týdnech?\n\nS pozdravem\n{moje_jmeno}\n{muj_telefon}\n{muj_email}"},
  {id:"vyroci", name:"Výročí smlouvy", ch:"email", subject:"Blíží se výročí Vaší smlouvy", body:"Dobrý den, {jmeno},\n\nblíží se výročí Vaší smlouvy. Je to dobrá příležitost zkontrolovat, jestli Vám stále vyhovuje a jestli neexistuje lepší varianta.\n\nMůžeme se na to krátce podívat? Stačí odpovědět na tento e-mail nebo mi zavolat.\n\nS pozdravem\n{moje_jmeno}\n{muj_telefon}\n{muj_email}"}
],
/* Partneři */
partners:{
  allianz:{"n": "Allianz", "logo": "logo_allianz.png", "about": ["V Česku od roku 1993, jedna z největších pojišťoven na trhu", "Součást skupiny Allianz SE z Mnichova, jedné z největších pojišťoven a správců aktiv na světě", "Pojištění aut, majetku, života i penzijní spoření pod jednou střechou", "Rychlá likvidace škod online a asistence 24 hodin denně"], "typ": "Pojišťovna a penzijní společnost", "skup": "Allianz SE (Německo)", "web": "https://www.allianz.cz"},
  amundi:{"n": "Amundi", "logo": "logo_amundi.png", "about": ["Největší správce aktiv v Evropě", "Součást francouzské skupiny Crédit Agricole", "V Česku přes 25 let", "Široká nabídka fondů, investice od 500 Kč měsíčně"], "typ": "Investiční společnost", "skup": "Crédit Agricole (Francie)", "web": "https://www.amundi.cz"},
  conseq:{"n": "Conseq", "logo": "logo_conseq.png", "about": ["Česká investiční společnost od roku 1993", "Stabilní, důvěryhodná a úspěšná, investice jí svěřují i banky a velké firmy", "Spravuje majetek stovek tisíc klientů", "Vlastní penzijní společnost a přístup k fondům světových správců"], "typ": "Investiční a penzijní společnost", "skup": "Conseq Finance (Česko)", "web": "https://www.conseq.cz"},
  direct:{"n": "Direct", "logo": "logo_direct.png", "about": ["Česká pojišťovna založená v roce 2017", "Patří k nejrychleji rostoucím pojišťovnám na trhu", "Jednoduché produkty a vyřízení škody online", "Pojištění aut, majetku a odpovědnosti"], "typ": "Pojišťovna", "skup": "Direct Group (Česko)", "web": "https://www.direct.cz"},
  generali:{"n": "Generali Česká pojišťovna", "logo": "logo_generali.png", "about": ["Pojišťovna s nejdelší tradicí v Česku (od roku 1827)", "Největší pojišťovna na českém trhu", "Součást italské skupiny Generali, jedné z největších pojišťoven světa", "Silná v cestovním, majetkovém i životním pojištění"], "typ": "Pojišťovna", "skup": "Generali Group (Itálie)", "web": "https://www.generaliceska.cz"},
  kb:{"n": "Komerční banka", "logo": "logo_kb.png", "about": ["Jedna z největších bank v Česku, založena v roce 1990", "Součást francouzské skupiny Société Générale", "Komerční pojišťovna je její pojišťovací část", "Banka, pojišťovna i stavební spořitelna (Modrá pyramida) v jedné skupině"], "typ": "Banka a pojišťovna", "skup": "Société Générale (Francie)", "web": "https://www.kb.cz"},
  kooperativa:{"n": "Kooperativa", "logo": "logo_kooperativa.png", "about": ["Na českém trhu od roku 1993, jedna z největších pojišťoven v Česku", "Součást Vienna Insurance Group, největší pojišťovací skupiny ve střední a východní Evropě", "Přes 2 miliony klientů", "Opakovaně oceněna v anketě Zlatá koruna"], "typ": "Pojišťovna", "skup": "Vienna Insurance Group (Rakousko)", "web": "https://www.koop.cz"},
  mbank:{"n": "mBank", "logo": "logo_mbank.png", "about": ["V Česku od roku 2007 jako první čistě mobilní banka", "Součást polské skupiny mBank", "Účty a karty bez poplatků", "Vše vyřídíte v mobilní aplikaci"], "typ": "Banka", "skup": "mBank (Polsko)", "web": "https://www.mbank.cz"},
  metlife:{"n": "MetLife", "logo": "logo_metlife.png", "about": ["Jedna z největších životních pojišťoven na světě, sídlo v New Yorku", "Působí ve více než 40 zemích", "Specialista na životní a úrazové pojištění", "Silné krytí závažných onemocnění"], "typ": "Životní pojišťovna", "skup": "MetLife (USA)", "web": "https://www.metlife.cz"},
  mpss:{"n": "Modrá pyramida", "logo": "logo_mpss.png", "about": ["Stavební spořitelna skupiny Komerční banky, na trhu od roku 1993", "Jedna z největších stavebních spořitelen v Česku", "Spoření se státní podporou i úvěry na bydlení", "Pobočky po celé republice"], "typ": "Stavební spořitelna", "skup": "Komerční banka / Société Générale", "web": "https://www.modrapyramida.cz"},
  nn:{"n": "NN", "logo": "logo_nn.png", "about": ["V Česku od roku 1992", "Součást nizozemské skupiny NN Group s více než 170letou tradicí", "Specialista na životní pojištění a penzijní spoření", "Jako jedna z mála nabízí pojištění dlouhodobé péče"], "typ": "Životní pojišťovna a penzijní společnost", "skup": "NN Group (Nizozemsko)", "web": "https://www.nn.cz"},
  raiffeisen:{"n": "Raiffeisen", "logo": "logo_raiffeisen.png", "about": ["Raiffeisenbank a Raiffeisen stavební spořitelna působí v Česku od roku 1993", "Součást rakouské skupiny Raiffeisen Bank International", "Hypotéky, úvěry ze stavebního spoření i běžné bankovnictví", "Úvěry na rekonstrukci bez zástavy nemovitosti"], "typ": "Banka a stavební spořitelna", "skup": "Raiffeisen Bank International (Rakousko)", "web": "https://www.rb.cz"},
  burinka:{"n": "Stavební spořitelna ČS", "logo": "logo_burinka.png", "about": ["Buřinka, stavební spořitelna skupiny České spořitelny", "Na trhu od roku 1994", "Jedna z největších stavebních spořitelen v Česku", "Spoření se státní podporou i pro děti"], "typ": "Stavební spořitelna", "skup": "Česká spořitelna / Erste Group", "web": "https://www.burinka.cz"},
  unicredit:{"n": "UniCredit Bank", "logo": "logo_unicredit.png", "about": ["Součást italské skupiny UniCredit, jedné z největších bank v Evropě", "Působí v Česku i na Slovensku", "Silná v hypotékách a refinancování", "Moderní internetové a mobilní bankovnictví"], "typ": "Banka", "skup": "UniCredit (Itálie)", "web": "https://www.unicreditbank.cz"},
  uniqa:{"n": "UNIQA", "logo": "logo_uniqa.png", "about": ["V Česku od roku 1993", "Součást rakouské skupiny UNIQA Insurance Group", "Pojištění majetku, odpovědnosti, aut i života", "Široká nabídka asistenčních služeb"], "typ": "Pojišťovna", "skup": "UNIQA Insurance Group (Rakousko)", "web": "https://www.uniqa.cz"},
  youplus:{"n": "YOUPLUS", "logo": "logo_youplus.png", "about": ["Životní pojišťovna se sídlem v Lichtenštejnsku", "Specialista na investiční životní pojištění", "Flexibilní smlouvy, které se přizpůsobí změnám v životě", "Investiční část ve fondech renomovaných správců"], "typ": "Životní pojišťovna", "skup": "Lichtenštejnsko", "web": ""},
  cs:{"n": "Česká spořitelna", "logo": "logo_cs.png", "about": ["Tradice od roku 1825, nejstarší spořitelna v Česku", "Největší banka v Česku podle počtu klientů", "Součást rakouské skupiny Erste Group", "Penzijní společnost patří k největším na trhu"], "typ": "Banka a penzijní společnost", "skup": "Erste Group (Rakousko)", "web": "https://www.csas.cz"},
  cpp:{"n": "ČPP", "logo": "logo_cpp.png", "about": ["Česká podnikatelská pojišťovna, na trhu přes 25 let", "Součást Vienna Insurance Group, největší pojišťovací skupiny ve střední a východní Evropě", "Sesterská společnost Kooperativy", "Univerzální pojišťovna: život, majetek, auta, odpovědnost"], "typ": "Pojišťovna", "skup": "Vienna Insurance Group (Rakousko)", "web": "https://www.cpp.cz"},
  csob:{"n": "ČSOB", "logo": "logo_csob.png", "about": ["Patří k největším poskytovatelům hypoték v Česku", "Součást belgické finanční skupiny KBC", "Banka, pojišťovna i stavební spořitelna v jedné skupině", "Stabilní hodnocení a dlouhá tradice od roku 1964"], "typ": "Banka, pojišťovna, stavební spořitelna", "skup": "KBC Group (Belgie)", "web": "https://www.csob.cz"}
}
};
