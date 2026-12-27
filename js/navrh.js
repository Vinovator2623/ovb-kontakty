/* Podklady k návrhu: interaktivní formulář „co zjistit od klienta“ podle produktů.
   Vyplněné údaje drží JEN tato otevřená stránka (proměnná v paměti). Nic se nezapisuje
   do úložiště aplikace, prohlížeče ani na Google Disk. Po zavření/obnovení aplikace nebo
   po „Vymazat“ jsou pryč. Ven je dostaneš jen sám: PDF (tisk) nebo zkopírováním textu. */
(function(){
const h=D.esc;
/* ---- Produkty po skupinách (pojištění pohromadě) ---- */
const GROUPS=[
  ["poj","Pojištění",[["pov","Povinné ručení"],["hav","Havarijní"],["cest","Cestovní"],["zivot","Životní"],["nem","Nemovitost"],["dom","Domácnost"],["odp","Občanská odpovědnost"],["odpz","Odpovědnost zaměstnance"],["odpp","Odpovědnost podnikatele"],["pet","Mazlíček"]]],
  ["uv","Úvěry a financování",[["hypo","Hypotéka – nová"],["refi","Hypotéka – refinancování"],["uver","Úvěr / konsolidace"],["leas","Leasing"]]],
  ["inv","Investice a penze",[["inv","Investice"],["penze","Penze (DPS, DIP)"]]]
];
const YN=["Ano","Ne"];
/* Pole: [klíč, popisek, typ, volby, tip]  typ: t text, n číslo, s výběr, y ano/ne, a delší text, m více možností, d datum */
const SECTIONS=[
 {id:"zak", t:"Společný základ", ic:"user", always:1, f:[
  ["#","Osobní údaje"],["jmeno","Jméno a příjmení","t"],["dn","Datum narození","d"],["rc","Rodné číslo","t"],["op","Číslo OP a platnost","t"],
  ["tel","Telefon","t"],["mail","E-mail","t"],["adr","Trvalá adresa","t"],["kadr","Korespondenční adresa (jiná)","t"],
  ["obc","Státní občanství / daňová rezidence","t"],["pep","Politicky exponovaná osoba","y"],
  ["#","Rodina"],["stav","Rodinný stav","s",["svobodný/á","ženatý/vdaná (SJM)","registrované partnerství","rozvedený/á","vdovec/vdova","druh/družka"]],
  ["partner","Partner (věk, práce, příjem)","t"],["deti","Děti (počet a věk)","t"],
  ["#","Práce a příjmy"],["status","Pracovní status","s",["zaměstnanec","OSVČ","zaměstnanec + OSVČ","společník s.r.o.","student","rodičovská","nezaměstnaný","důchodce"]],
  ["povol","Povolání – co přesně dělá","t"],["cisty","Čistý příjem","n","Kč/měs"],["hruby","Hrubý příjem","n","Kč/měs"],
  ["dalsi","Další příjmy (nájem, výživné…)","t"],["#","Výdaje a závazky"],["vydaje","Výdaje domácnosti","m",["celkem bez rozpisu","bydlení / nájem","energie","jídlo a domácnost","doprava","splátky úvěrů","pojištění","děti","telefon a internet","ostatní"],"Zaškrtni položky a doplň částky, součet se spočítá sám."],
  ["rezerva","Rezerva","n","Kč",null,"Standard: aspoň 3 čisté příjmy."],
  ["zav","Závazky (úvěry, leasing, kreditky + limity, ručení)","a",null,"Kontokorent a kreditka se počítají celým limitem."],
  ["exek","Exekuce / insolvence / registry","t"],
  ["#","Smlouvy a cíle"],["smlouvy","Stávající smlouvy (kde, číslo, výročí, platba)","a",null,"Starou smlouvu nerušit, dokud není přijatá nová."],
  ["cile","Cíle a priority klienta","a"],["rozpocet","Kolik může dát měsíčně","n","Kč/měs"]
 ]},
 /* ---------- POJIŠTĚNÍ ---------- */
 {id:"voz", t:"Vozidlo (POV a HAV)", ic:"car", when:s=>s.pov||s.hav, f:[
  ["#","Provozovatel"],["provoz","Provozovatel podle TP (ORV)","t",null,"Od zákona 30/2024 Sb. má povinnost pojistit provozovatel."],["vlast","Vlastník (u leasingu leasingovka)","t"],
  ["#","Technické údaje"],["rz","RZ (SPZ)","t"],["vin","VIN","t"],["tp","Číslo technického průkazu","t"],["znacka","Značka a model","t"],
  ["druh","Druh vozidla","s",["osobní","užitkové do 3,5 t","motocykl","nákladní","přívěs","čtyřkolka","jiné"]],
  ["ccm","Objem","n","cm³"],["kw","Výkon","n","kW"],["palivo","Palivo","s",["benzin","nafta","LPG/CNG","hybrid","elektro"]],
  ["hmot","Celková hmotnost","n","kg"],["mist","Počet míst","n"],["rok","Rok výroby","n"],["reg","Datum 1. registrace","d"],
  ["uziti","Užití","s",["běžné","taxi / přeprava osob","autopůjčovna","sdílení","nebezpečné věci","jiné"]],
  ["#","Historie a řidiči"],["bonus","Měsíců bez škody (bonus)","n","měs",null,"Doložit potvrzením o škodném průběhu od předchozí pojišťovny."],
  ["pred","Předchozí pojišťovna","t"],["predc","Číslo předchozí smlouvy","t"],["skody","Škody za posledních 5 let","t"],
  ["ridic","Nejmladší řidič – věk / řidiči do 25 let","t"],["rp","Řidičák od roku","n"],
  ["pocatek","Počátek pojištění","d",null,"Změna pojišťovny: výpověď obvykle 6 týdnů před výročím, ověř ve smlouvě."],
  ["mimoEU","Jezdí mimo EU (zelená karta)","y"]
 ]},
 {id:"pov", t:"Povinné ručení", ic:"shield", when:s=>s.pov, f:[
  ["limit","Limit plnění","s",["50/50 mil. (zákonné minimum)","70/70 mil.","100/100 mil.","200/200 mil.","nejvyšší možný"],"Doporuč víc než minimum."],
  ["dopl","Doplňky","m",["skla","střet se zvěří","živel","asistence","úraz řidiče a posádky","zavazadla","náhradní vozidlo","právní ochrana"]],
  ["frek","Platba","s",["ročně","pololetně","čtvrtletně","měsíčně"]],["pozn","Poznámka","a"]
 ]},
 {id:"hav", t:"Havarijní pojištění", ic:"car", when:s=>s.hav, f:[
  ["#","Hodnota a stav"],["cena","Pořizovací / obvyklá cena s DPH","n","Kč"],["nove","Nové nebo ojeté","s",["nové","ojeté"]],["datum","Datum pořízení","d"],
  ["km","Najeté km","n","km"],["vybava","Výbava a příslušenství (hodnota)","t"],
  ["stavv","Předchozí poškození","t",null,"U ojetého auta počítej s prohlídkou a fotkami."],
  ["#","Zabezpečení a financování"],["zab","Zabezpečení","m",["imobilizér","alarm","mechanický zámek","GPS vyhledávání"]],
  ["fin","Financování","s",["vlastní","úvěr","leasing"]],["vink","Vinkulace (komu, kolik)","t"],
  ["#","Rozsah"],["rozsah","Rozsah","m",["havárie","živel","odcizení","vandalismus"]],["spol","Spoluúčast","t"],
  ["gap","GAP (doplatek na novou cenu)","y"],["park","Parkuje","s",["garáž","dvůr / pozemek","ulice"]],["rocne","Najede za rok","n","km"],
  ["servis","Oprava ve smluvním servisu","y",null,"Když nedodrží smluvní servis, některé pojišťovny zdvojnásobí spoluúčast."],["pozn","Poznámka","a"]
 ]},
 {id:"cest", t:"Cestovní pojištění", ic:"sunset", when:s=>s.cest, f:[
  ["#","Kdo, kam, kdy"],["osoby","Kdo cestuje (jména, data narození)","a"],["kam","Kam","s",["Evropa","svět bez USA a Kanady","celý svět"]],["zeme","Země","t"],
  ["od","Od","d"],["do","Do","d"],["typ","Typ","s",["jednorázové","celoroční"]],["cesty","Celoroční: počet cest / max. délka cesty","t"],
  ["#","Účel a rozsah"],["ucel","Účel","s",["turistika","pracovní – administrativa","pracovní – manuální","studium","au-pair"]],
  ["sport","Sporty (jaké, rizikové?)","t",null,"Lyže mimo sjezdovky, potápění, vysokohorská turistika: rizikové sporty."],
  ["lv","Léčebné výlohy – limit","t",null,"Doporuč vysoký limit."],["kryti","Další krytí","m",["úraz","odpovědnost","zavazadla","zpoždění letu","asistence auta"]],
  ["storno","Storno: cena zájezdu za všechny a kdy koupen","t",null,"Storno sjednat hned po koupi zájezdu nebo letenek."],
  ["rzauto","Jedou autem – RZ","t"],["zdravi","Chronické nemoci / těhotenství","t"],["karta","Má cestovku ke kartě (rozsah)","t"]
 ]},
 {id:"zivot", t:"Životní pojištění", ic:"heart-pulse", when:s=>s.zivot, f:[
  ["#","Koho pojistit"],["kdo","Koho pojistit (dospělí, děti)","a"],["pohl","Pohlaví","s",["muž","žena"]],
  ["#","Práce a sporty"],["riz","Rizikovost povolání","t"],["nem","Nemocenská","s",["zaměstnanec (od 15. dne)","OSVČ platí dobrovolné nemocenské","OSVČ bez nemocenského"]],
  ["sporty","Sporty a záliby","t"],["#","Zdraví"],["vyska","Výška","n","cm"],["vaha","Váha","n","kg"],["kour","Kouří","y"],
  ["diag","Diagnózy, léky, operace, PN za 5 let","a"],["zada","Záda / psychika","t"],["inv","Invalidní důchod","y",null,"Při stávající invaliditě nejde invaliditu pojistit."],
  ["#","Rodina a závazky"],["zavisli","Komu by chyběl jeho příjem","t"],["dluh","Dluhy ke krytí (hypo, úvěry)","n","Kč"],["vink","Vinkulace k hypotéce","y"],
  ["#","Rozsah a rozpočet"],["stare","Stávající ŽP (pojišťovna, číslo, výročí, pojistné, rozsah)","a",null,"Čekací doby: starou rušit až po přijetí nové."],
  ["rizika","Priorita rizik","m",["smrt","invalidita III.","invalidita II.","invalidita I.","závažná onemocnění","pracovní neschopnost","trvalé následky úrazu","dlouhodobá péče","hospitalizace"]],
  ["pojistne","Rozpočet na pojistné","n","Kč/měs"],["opr","Oprávněné osoby","t"]
 ]},
 {id:"misto", t:"Místo pojištění (nemovitost a domácnost)", ic:"home", when:s=>s.nem||s.dom, f:[
  ["adr","Adresa (ulice, č. p. / č. ev., obec)","t",null,"Podle adresy se určí povodňová zóna."],["parc","Novostavba bez č. p.: k. ú. a parcela / GPS","t"],
  ["typ","Typ","s",["rodinný dům","byt","rekreační chata","samostatná garáž"]],["vlast","Vlastník (podíly)","t"],
  ["obyv","Obývanost","s",["trvale (6 a více měsíců v roce)","přechodně"]],["podlazi","Podlaží (byt)","t"],
  ["zab","Zabezpečení","m",["bezpečnostní dveře","bezpečnostní zámky","mříže","alarm / PCO"]],["skody","Škody za posledních 3–5 let","t"],
  ["podn","Podnikání nebo pronájem v objektu","t"]
 ]},
 {id:"nem", t:"Nemovitost (stavba)", ic:"home", when:s=>s.nem, f:[
  ["svj","Byt: co pojišťuje SVJ / družstvo","t"],["konstr","Konstrukce","s",["běžná (cihla, beton, panel)","dřevostavba"]],
  ["plocha","Zastavěná / podlahová plocha všech podlaží","n","m²"],["podkr","Obytné podkroví / sklep","t"],
  ["vedl","Vedlejší stavby (garáž, plot, studna, pergola, bazén…)","a"],["tech","Technika","m",["fotovoltaika","tepelné čerpadlo","klimatizace","solární ohřev"]],
  ["stavb","Stav","s",["dokončená","ve výstavbě","v rekonstrukci"]],["rokv","Rok výstavby / rekonstrukce","t"],
  ["pc","Pojistná částka (nová cena)","n","Kč",null,"Podpojištění = krácené plnění."],["vink","Vinkulace pro banku","t"],["spol","Spoluúčast","t"],["pozn","Poznámka","a"]
 ]},
 {id:"dom", t:"Domácnost", ic:"armchair", when:s=>s.dom, f:[
  ["hodn","Hodnota vybavení v nových cenách","n","Kč"],["cenn","Cennosti (šperky, hotovost, sbírky)","n","Kč"],
  ["elek","Elektronika, kola, sport (dražší kusy)","t"],["mimo","Sklep / půda / garáž mimo byt","t",null,"Krádež z vedlejších prostor mívá nižší limit."],
  ["osob","Počet osob v domácnosti","n"],["spol","Spoluúčast","t"],["pozn","Poznámka","a"]
 ]},
 {id:"odp", t:"Občanská odpovědnost", ic:"shield", when:s=>s.odp, f:[
  ["kdo","Kdo patří do domácnosti","t"],["zvir","Zvířata (pes – plemeno, jiná)","t"],
  ["voz","Elektrokolo, koloběžka, dron","m",["elektrokolo","koloběžka","dron"]],["sporty","Sporty (lyže, golf, kolo…)","t"],
  ["nemov","Pronajímá byt / vlastní nemovitost","t"],["limit","Limit","s",["2 mil.","5 mil.","10 mil.","20 mil."]],["uzemi","Územní platnost","s",["ČR","Evropa","svět"]]
 ]},
 {id:"odpz", t:"Odpovědnost zaměstnance", ic:"briefcase", when:s=>s.odpz, f:[
  ["zam","Zaměstnavatel a pozice","t"],["limit","Limit (4,5 × hrubá mzda)","n","Kč",null,"Zaměstnanec platí při nedbalosti max. 4,5násobek průměrného měsíčního výdělku."],
  ["auto","Služební auto","y",null,"Škody na služebním autě často potřebují samostatné připojištění."],["sver","Svěřené věci (notebook, telefon, klíče, hotovost)","t"],
  ["vice","Více pracovních poměrů / DPP, DPČ","t"],["zahr","Práce v zahraničí","y"]
 ]},
 {id:"odpp", t:"Odpovědnost podnikatele", ic:"building", when:s=>s.odpp, f:[
  ["ico","IČO","t"],["obor","Obory živnosti / co přesně dělá","a"],["obrat","Roční obrat","n","Kč"],["zam","Počet zaměstnanců","n"],
  ["uzemi","Kde působí","s",["ČR","EU","svět bez USA/Kanady","svět"]],
  ["rozsah","Rozsah","m",["obecná odpovědnost","vadný výrobek","profesní odpovědnost","věci převzaté","věci užívané (pronajaté prostory)","čisté finanční škody","regresy zdravotních pojišťoven"]],
  ["limit","Požadovaný limit (i podle smluv s odběrateli)","t"],["spol","Spoluúčast","t"],["sub","Subdodavatelé","t"],["skody","Škody za 3–5 let","t"],["maj","Majetek firmy (stroje, zásoby)","t"]
 ]},
 {id:"pet", t:"Mazlíček", ic:"hand-heart", when:s=>s.pet, f:[
  ["druh","Druh","s",["pes","kočka"]],["plem","Plemeno","t"],["dn","Datum narození","d",null,"Vstupní věk zhruba od 50 dnů do 6–10 let (psi) a do 8 let (kočky), podle pojišťovny."],
  ["cip","Čip (číslo)","t",null,"Čip je povinný."],["ocko","Očkování / kastrace","t"],["zdr","Zdravotní stav, předchozí nemoci","t",null,"Nemoci a úrazy před sjednáním nejsou kryté."],
  ["vyuz","Využití","s",["domácí","lovecký","služební","chovný / výstavy"]],["uzemi","Cestuje s ním","s",["jen ČR","EU","svět"]],
  ["limit","Roční limit na veterinu","t"],["spol","Spoluúčast","t"],["odp","Odpovědnost za psa už má jinde","y",null,"Často ji kryje odpovědnost v pojištění domácnosti. Nezdvojovat."]
 ]},
 /* ---------- ÚVĚRY ---------- */
 {id:"hypo", t:"Hypotéka – nová", ic:"home", when:s=>s.hypo, f:[
  ["#","Záměr"],["ucel","Na co chce půjčit","s",["koupě bytu","koupě domu","výstavba","rekonstrukce","pozemek","vypořádání","družstevní podíl","americká hypotéka"]],
  ["bydl","Vlastní bydlení nebo investice","s",["vlastní bydlení","investiční (pronájem)"],"Vlastní bydlení: LTV max 80 %, do 36 let 90 %. Investiční: přísnější podmínky bank."],
  ["kolik","Kolik chce půjčit","n","Kč"],["vlastni","Vlastní prostředky a odkud","t"],["splatka","Kolik může / chce splácet","n","Kč/měs"],
  ["#","Nemovitost"],["cena","Kupní cena","n","Kč"],["odhad","Odhadní cena","n","Kč"],["adr","Adresa nemovitosti / LV","t"],
  ["druzst","Družstevní byt","y",null,"Družstevní byt nejde zastavit."],["#","Parametry"],["splat","Splatnost","n","let"],["fix","Fixace","n","let"],
  ["#","Žadatelé a příjmy"],["zadatele","Žadatelé a spolužadatelé (věk)","t"],["dalsi","Další nemovitost klienta nebo rodiny (dozástava)","t"],
  ["prijem","Typ příjmu","s",["zaměstnanec","DAP – skutečné výdaje","DAP – paušál 40/60/80 %","pronájem – paušál 30 %","paušální daň","účetnictví (rozvaha + VZZ)","společník s.r.o."]],
  ["smlouva","Zaměstnání: smlouva, zkušební doba, jak dlouho","t"],["planuje","Plánuje další investice do nemovitostí","t"],
  ["#","Doklady a termíny"],["termin","Termín rezervace / kupní smlouvy","d",null,"Scoring v bance mít hotový před rezervační smlouvou."],
  ["dokl","Doklady","m",["OP + druhý doklad","výpisy z účtu 3 měs.","potvrzení o příjmu","DAP","rezervační / kupní smlouva","LV","rozpočet + stavební povolení","PENB"]],
  ["poj","Navázat","m",["pojištění nemovitosti (vinkulace)","životní pojištění (sleva z úroku)"]],["pozn","Poznámka","a"]
 ]},
 {id:"refi", t:"Hypotéka – refinancování", ic:"refresh", when:s=>s.refi, f:[
  ["#","Současný úvěr"],["zust","Kolik zbývá doplatit","n","Kč"],["banka","Banka","t"],["cislo","Číslo úvěrové smlouvy","t"],["na","Na koho je smlouva","t"],
  ["zast","Čím se ručí + hodnota zástavy","t"],["hodn","Aktuální hodnota nemovitosti","n","Kč"],["rpsn","RPSN","n","%"],
  ["sazba","Úroková sazba","n","%"],["nabidka","Co banka nabízí na další fixaci","n","%"],["spl","Výše splátky","n","Kč/měs"],
  ["popl","Pravidelné poplatky (vedení, pojištění…)","t"],
  ["fixdo","Konec fixace / výročí","d",null,"K datu konce fixace jde splatit bez poplatku. Řešit s předstihem."],
  ["#","Klient a záměr"],["s_kym","S kým žije","t"],["chce","Co chce změnit","m",["nižší splátka","kratší splatnost","sloučit úvěry","uvolnit zástavu","navýšit"]],
  ["dokl","Doklady","m",["OP + kontakty","úvěrová smlouva","poslední výpis z úvěru","nabídka banky","LV"]],["pozn","Poznámka","a"]
 ]},
 {id:"uver", t:"Úvěr / konsolidace", ic:"wallet", when:s=>s.uver, f:[
  ["ucel","Účel","t"],["vyse","Výše","n","Kč"],["doba","Doba splácení","n","měs"],["spl","Požadovaná splátka","n","Kč/měs"],
  ["seznam","Konsolidace: úvěry (věřitel, zůstatek, splátka, úrok, konec)","a"],["delka","Jak dlouho v zaměstnání","t"],
  ["poj","Pojištění schopnosti splácet","y"],["pozn","Poznámka","a",null,"Nepodceňovat výdaje: věřitel musí ověřit úvěruschopnost."]
 ]},
 {id:"leas", t:"Leasing", ic:"car", when:s=>s.leas, f:[
  ["kdo","Kdo","s",["fyzická osoba","OSVČ","firma"]],["dph","Plátce DPH","y"],["predmet","Předmět (auto, rok, km)","t"],
  ["cena","Cena s DPH","n","Kč"],["prodejce","Prodejce","s",["dealer","soukromník"]],
  ["forma","Forma","s",["finanční leasing","operativní leasing","úvěr na auto"]],["akont","Akontace","n","%"],["delka","Délka","n","měs"],
  ["zust","Zůstatková hodnota","n","Kč"],["najezd","Nájezd za rok (operativa)","n","km"],
  ["poj","Pojištění","m",["POV","HAV","GAP","vinkulace na leasingovku"]],["vlastn","Vlastník / provozovatel v ORV","t"]
 ]},
 /* ---------- INVESTICE A PENZE ---------- */
 {id:"inv", t:"Investice", ic:"trending", when:s=>s.inv, f:[
  ["dotaznik","Investiční dotazník vyplněn","y",null,"Povinný: znalosti, zkušenosti, schopnost nést ztrátu, horizont, ESG."],
  ["cil","Cíl (na co, kdy, kolik)","a"],["typ","Jak","s",["pravidelně","jednorázově","obojí"]],["pravid","Pravidelně","n","Kč/měs"],["jednor","Jednorázově","n","Kč"],
  ["horiz","Horizont","n","let"],["profil","Rizikový profil","s",["konzervativní","vyvážený","dynamický"]],
  ["stav","Stávající investice (kde, kolik, poplatky)","t"],["pokles","Reakce na pokles o 20 %","s",["prodám","počkám","přikoupím"]],
  ["dip","DIP / příspěvek zaměstnavatele","t"],["puvod","Původ peněz (AML)","t"],["ucet","Číslo účtu","t"],["deti","Pro dítě: zákonný zástupce, RČ dítěte","t"]
 ]},
 {id:"penze", t:"Penze (DPS, DIP)", ic:"piggy", when:s=>s.penze, f:[
  ["ma","Má penzijko – kde","t"],["od","Od kdy","t"],["tf","Transformovaný fond (smlouva do 2012)","y",null,"Převod z TF do DPS je nevratný a klient přijde o garanci. Vždy vysvětlit."],
  ["prisp","Vlastní příspěvek","n","Kč/měs",null,"Částky pro státní příspěvek a odpočet ověř v platném znění (novela Lepší penzijko)."],
  ["zamest","Příspěvek zaměstnavatele (kolik, kam)","t"],["strat","Strategie / fondy","t"],["duchod","Kdy chce do důchodu","n","let"],
  ["ocek","Očekávaný důchod (list z ePortálu ČSSZ)","n","Kč/měs"],["urcena","Určená osoba pro případ smrti","t"],["vyber","Plánuje předčasný výběr / výsluhu","t"]
 ]}
];
/* ---- Úpravy typů: kde to jde, výběr / zaškrtávátka / našeptávač (c = text s nabídkou) ---- */
const SPOL=["bez spoluúčasti","1 000 Kč","2 500 Kč","5 000 Kč","10 000 Kč","10 %, min. 1 000 Kč"], SKODY=["žádné","1","2","3 a více"];
const OV={
 "zak.obc":["c",["česká / daňový rezident ČR","slovenská / daňový rezident ČR","jiné"]],

 "zak.dalsi":["m",["nájem","výživné","rodičovská","důchod","DPP / DPČ","podnikání vedle"]],
 "zak.exek":["m",["nic","exekuce","insolvence","záznam v registru"]],


 "voz.skody":["s",SKODY], "voz.ridic":["s",["všichni 30+ let","nejmladší 25–29 let","nejmladší 18–24 let"]],
 "voz.pred":["c",["Allianz","ČPP","Direct","Generali ČP","Kooperativa","ČSOB Pojišťovna","Uniqa"]],
 "hav.spol":["s",SPOL], "hav.vybava":["m",["alu kola","tažné zařízení","navigace","střešní nosič / box","zvuková aparatura"]],
 "hav.stavv":["s",["bez poškození","drobné oděrky","větší poškození"]],

 "cest.sport":["m",["běžné","lyže / snowboard","lyže mimo sjezdovky","potápění","vysokohorská turistika","adrenalinové"]],
 "cest.lv":["s",["2,5 mil. Kč","5 mil. Kč","10 mil. Kč","nejvyšší možný"]],
 "cest.zdravi":["m",["nic","chronické onemocnění","těhotenství"]], "cest.karta":["s",["nemá","má – nízké limity","má – dostačující"]],
 "zivot.riz":["s",["1 – kancelář","2 – lehká manuální práce","3 – těžká manuální práce","4 – vysoce riziková"]],
 "zivot.sporty":["m",["žádné rizikové","bojové sporty","motorsport","horolezectví","potápění","extrémní sporty"]],
 "zivot.zada":["m",["nic","bolesti zad","psychická diagnóza"]],
 "zivot.zavisli":["m",["partner","děti","rodiče","nikdo"]],
 "misto.skody":["s",SKODY], "misto.podlazi":["s",["přízemí","1. patro","2. patro a výš","poslední patro"]],
 "misto.podn":["s",["ne","podnikání v objektu","pronájem části","pronájem celého"]],
 "misto.vlast":["c",["klient","klient a partner (SJM)","klient 1/2"]],
 "nem.svj":["s",["SVJ pojišťuje dům","družstvo pojišťuje dům","nevím"]],
 "nem.podkr":["m",["obytné podkroví","sklep"]], "nem.spol":["s",SPOL], "dom.spol":["s",SPOL],
 "dom.mimo":["m",["sklep","půda","garáž","kolárna"]],
 "odp.kdo":["m",["klient","partner","děti","další členové"]], "odp.zvir":["m",["pes","kočka","hospodářská","exotická"]],
 "odp.sporty":["m",["lyže / snowboard","kolo","golf","myslivost","vodní sporty"]], "odp.nemov":["m",["pronajímá byt","vlastní nemovitost"]],
 "odpz.sver":["m",["notebook","telefon","klíče","hotovost / pokladna","nářadí"]],
 "odpz.vice":["s",["jen jeden","více HPP","HPP + DPP / DPČ"]],
 "odpp.limit":["s",["1 mil. Kč","3 mil. Kč","5 mil. Kč","10 mil. Kč","20 mil. Kč a víc"]], "odpp.spol":["s",SPOL], "odpp.skody":["s",SKODY],
 "odpp.sub":["s",["ne","ano"]],

 "pet.ocko":["m",["očkovaný","kastrovaný"]], "pet.limit":["s",["do 30 000 Kč","do 60 000 Kč","do 120 000 Kč"]], "pet.spol":["s",SPOL],
 "pet.zdr":["s",["zdravý","prodělal nemoc / úraz","chronické onemocnění"]],
 "hypo.vlastni":["m",["úspory","stavební spoření","dar od rodiny","prodej nemovitosti","jiné"]],
 "hypo.smlouva":["s",["neurčitá doba, po zkušební","neurčitá doba, ve zkušební","určitá doba","OSVČ"]],
 "hypo.zadatele":["c",["sám","s partnerem","s rodičem"]], "hypo.planuje":["s",["ne","ano – do 2 let","ano – později"]],
 "refi.na":["c",["klient","klient a partner","klient a rodiče"]], "refi.s_kym":["s",["sám","s partnerem","s rodinou","u rodičů"]],
 "refi.banka":["c",["Česká spořitelna","ČSOB / Hypoteční banka","Komerční banka","Moneta","Raiffeisenbank","UniCredit","mBank","Air Bank"]],
 "uver.ucel":["c",["auto","rekonstrukce","vybavení","konsolidace","neúčelový"]], "uver.delka":["s",["méně než 3 měsíce","3–12 měsíců","1–2 roky","déle než 2 roky"]],
 "leas.vlastn":["c",["leasingová společnost / klient","klient / klient"]],
 "inv.puvod":["m",["mzda / úspory","prodej nemovitosti","dědictví / dar","podnikání"]],
 "penze.strat":["s",["konzervativní","vyvážená","dynamická","životní cyklus"]],
 "penze.ma":["c",["nemá","Conseq","ČSOB PS","Generali PS","KB PS","NN PS","Allianz PS","Česká spořitelna PS"]],
 "penze.vyber":["s",["ne","předčasný výběr","výsluha","nevím"]]
};
/* Šedé vzory (placeholder) – zmizí při psaní, do PDF ani textu nejdou */
const PH={
 "zak.jmeno":"Jan Novák","zak.deti":"2 děti – 3 a 7 let","zak.povol":"skladník, účetní, programátor…","voz.znacka":"Škoda Octavia 1.5 TSI","pet.plem":"labrador / kříženec","cest.zeme":"Chorvatsko","zak.rc":"950403/1234","zak.op":"123456789, do 2031","zak.tel":"601 234 567","zak.mail":"jan.novak@email.cz",
 "zak.adr":"Dlouhá 12, 110 00 Praha 1","zak.kadr":"jen když je jiná","zak.partner":"Petra, 29, učitelka, 32 000 Kč",
 "zak.cisty":"38 000","zak.hruby":"50 000","zak.rezerva":"100 000",
 "zak.zav":"Hypotéka KB 2,1 mil., splátka 14 000 Kč; kreditka limit 30 000 Kč","zak.smlouvy":"ŽP NN, č. 123456, výročí 3/2027, 900 Kč/měs",
 "zak.cile":"bydlení do 2 let, rezerva, důchod","zak.rozpocet":"3 000",
 "voz.provoz":"Jan Novák","voz.vlast":"Jan Novák / ČSOB Leasing","voz.rz":"1AB 2345","voz.vin":"TMBJJ7NE5L0123456","voz.tp":"UJ 123456",
 "voz.ccm":"1 498","voz.kw":"110","voz.hmot":"1 850","voz.mist":"5","voz.rok":"2020","voz.bonus":"60","voz.rp":"2015",
 "hav.cena":"450 000","hav.km":"85 000","hav.vink":"ČSOB Leasing, do výše úvěru","hav.rocne":"15 000",
 "cest.osoby":"Jan Novák 3. 4. 1995, Petra Nováková 1. 6. 1997","cest.cesty":"5 cest, max. 30 dní","cest.storno":"42 000 Kč, koupeno 10. 1.","cest.rzauto":"1AB 2345",
 "zivot.kdo":"Jan (31), Petra (29), dcera (2)","zivot.vyska":"180","zivot.vaha":"80","zivot.diag":"nic / astma, bez léčby 5 let",
 "zivot.dluh":"2 100 000","zivot.stare":"NN, č. 123456, výročí 3/2027, 900 Kč/měs, smrt 1 mil.","zivot.pojistne":"1 200","zivot.opr":"manželka 100 %",
 "misto.adr":"Dlouhá 12, 110 00 Praha 1","misto.parc":"k. ú. Libeň, parc. č. 1234/5",
 "nem.plocha":"140","nem.vedl":"garáž 20 m², plot 40 m, pergola","nem.rokv":"1998 / rekonstrukce 2019","nem.pc":"6 500 000","nem.vink":"Komerční banka",
 "dom.hodn":"800 000","dom.cenn":"50 000","dom.elek":"kolo 40 000 Kč, notebook 30 000 Kč","dom.osob":"3",
 "odpz.zam":"ABC s.r.o., skladník","odpz.limit":"225 000",
 "odpp.ico":"12345678","odpp.obor":"truhlářství, montáž kuchyní","odpp.obrat":"2 500 000","odpp.zam":"3","odpp.maj":"stroje 500 000 Kč",
 "pet.cip":"203098100123456",
 "hypo.kolik":"4 000 000","hypo.splatka":"20 000","hypo.cena":"5 000 000","hypo.odhad":"5 200 000","hypo.adr":"Praha 9, byt 2+kk, LV 1234","hypo.splat":"30","hypo.fix":"5",
 "hypo.dalsi":"byt rodičů, cca 3 mil.",
 "refi.zust":"1 600 000","refi.zast":"kupovaný byt, 3 mil.","refi.hodn":"4 500 000","refi.rpsn":"1,74","refi.sazba":"1,69","refi.nabidka":"4,39","refi.spl":"12 500",
 "voz.predc":"123456789","refi.cislo":"5500/749557-01","penze.od":"2015","refi.popl":"fond oprav 3 500 Kč, pojištění 2 360 Kč/rok",
 "uver.vyse":"200 000","uver.doba":"60","uver.spl":"4 000","uver.seznam":"Home Credit, zůstatek 80 000, splátka 2 500, 19 %",
 "leas.predmet":"Škoda Octavia, 2024, 10 000 km","leas.cena":"750 000","leas.akont":"20","leas.delka":"48","leas.zust":"150 000","leas.najezd":"20 000",
 "inv.cil":"vlastní bydlení za 8 let, 1 mil. Kč","inv.pravid":"3 000","inv.jednor":"100 000","inv.horiz":"10","inv.stav":"spořicí účet 200 000 Kč","inv.dip":"zaměstnavatel 1 000 Kč/měs",
 "inv.ucet":"123456789/0800","inv.deti":"jen u investice pro dítě",
 "penze.prisp":"1 000","penze.zamest":"1 000 Kč do DPS","penze.duchod":"65","penze.ocek":"22 000","penze.urcena":"manželka"
};
/* U zaškrtnutých možností těchto polí se objeví kolonka na částku */
const AMT={"zak.dalsi":"Kč/měs","zak.vydaje":"Kč/měs","hypo.vlastni":"Kč","hav.vybava":"Kč"};
const JINE="jiné";
SECTIONS.forEach(s=>s.f.forEach(f=>{ const id=s.id+"."+f[0], o=OV[id]; if(o){ f[2]=o[0]==="c"?"s":o[0]; f[3]=o[1].filter(x=>x!==JINE); }
  if((f[2]==="s"||f[2]==="m") && Array.isArray(f[3]) && f[3].length>=3 && !f[3].includes(JINE)) f[3]=f[3].concat([JINE]); }));
/* ---- Stav jen v paměti ---- */
let sel={}, val={}, closed={};
const GRP={zak:"zak", voz:"poj", pov:"poj", hav:"poj", cest:"poj", zivot:"poj", misto:"poj", nem:"poj", dom:"poj", odp:"poj", odpz:"poj", odpp:"poj", pet:"poj", hypo:"uv", refi:"uv", uver:"uv", leas:"uv", inv:"inv", penze:"inv"};
const GCOL={zak:["#0b4f8f","#e6eef8"], poj:["#1b8fc4","#e2f2fa"], uv:["#d9822b","#fcf1df"], inv:["#2f9e6e","#e4f3eb"]};
/* Ze společného základu se ukážou jen údaje, které vybrané produkty opravdu potřebují.
   Bez výběru, u životního pojištění nebo po zapnutí „všechny údaje“ je základ širší. */
const CONTACT="jmeno dn rc tel mail adr", PERSON=CONTACT+" kadr", AML=PERSON+" op obc pep";
const CREDIT=AML+" stav partner deti status povol cisty hruby dalsi vydaje rezerva zav exek";
const NEED={ pov:PERSON, hav:PERSON, cest:CONTACT, nem:PERSON, dom:PERSON, odp:PERSON, odpz:PERSON, odpp:PERSON, pet:PERSON,
  zivot:AML+" stav partner deti status povol cisty hruby dalsi vydaje rezerva zav smlouvy cile rozpocet",
  hypo:CREDIT, refi:CREDIT, uver:CREDIT, leas:CREDIT,
  inv:AML+" status povol cisty vydaje rezerva zav cile rozpocet", penze:AML+" status cisty hruby rozpocet" };
let showAll=false;
const needed=keys=>{ const ks=Object.keys(NEED).filter(k=>keys[k]); return ks.length? new Set(ks.flatMap(k=>NEED[k].split(" "))) : null; };
function fOf(s,keys){ const n=s.id==="zak"&&!showAll? needed(keys||sel) : null; if(!n) return s.f;
  const l=s.f.filter(f=>f[0]==="#"||n.has(f[0])); return l.filter((f,i)=>f[0]!=="#"||(l[i+1]&&l[i+1][0]!=="#")); } // nadpis bez polí vypadne
const fields=(s,keys)=>fOf(s,keys).filter(f=>f[0]!=="#");
const filled=()=>Object.keys(val).some(k=>{ const v=val[k]; return Array.isArray(v)? v.length : (v!=null && String(v).trim()!==""); });
const active=()=>SECTIONS.filter(x=>x.always||x.when(sel));
function wipe(){ sel={}; val={}; closed={}; showAll=false; }
/* Test: předvyplní prázdná pole zvolených oblastí smyšlenými údaji (jen v paměti, jako ruční vyplnění). */
const DEMO_N={"Kč":50000,"Kč/měs":3000,"%":5,"let":10,"měs":12,"km":10000,"kg":80,"cm":180};
const DEMO_M={"zak.dalsi":[["nájem",6000]],"zak.vydaje":[["bydlení / nájem",12000],["energie",3500],["jídlo a domácnost",9000],["doprava",2500]]};
function demo(){ let n=0; const empty=id=>{ const x=val[id]; return Array.isArray(x)? !x.length : (x==null || String(x).trim()===""); };
  active().forEach(s=>fields(s).forEach(f=>{ const [k,,type,opt]=f, id=s.id+"."+k; if(!empty(id)) return; n++;
    const pick=Array.isArray(opt)? opt.filter(o=>o!==JINE) : [];
    if(type==="s") val[id]=pick[0]||"";
    else if(type==="y") val[id]="Ne";
    else if(type==="m"){ if(DEMO_M[id]){ val[id]=DEMO_M[id].map(x=>x[0]); DEMO_M[id].forEach(([o,a])=>val[id+"$"+o]=String(a)); } else { val[id]=pick.slice(0,1); if(AMT[id]&&pick[0]) val[id+"$"+pick[0]]="5000"; } }
    else if(type==="d") val[id]= /dn|nar/.test(k)? "1995-04-03" : new Date(Date.now()+30*864e5).toISOString().slice(0,10);
    else if(type==="n") val[id]= PH[id]? PH[id].replace(/\s/g,"") : String(DEMO_N[opt]||100);
    else { const ph=PH[id]||"test"; if(/^jen /.test(ph)){ n--; return; } val[id]= /…$/.test(ph)? ph.split(",")[0].trim() : ph; } }));
  return n; }
const fab=()=>{ const f=document.getElementById("fab"); if(f) f.style.display=location.hash.startsWith("#/navrh")?"none":""; };
window.addEventListener("hashchange",fab);
window.addEventListener("beforeunload",e=>{ if(filled()){ e.preventDefault(); e.returnValue=""; } });

const numIn=(id,unit,ph)=>`<div class="nvu${unit?" has":""}"><input data-nf="${id}" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" value="${h(val[id]||"")}" placeholder="${h(ph||"")}">${unit?`<span>${h(unit)}</span>`:""}</div>`;
const otherIn=id=>`<input class="nvjine" data-nf="${id}~" type="text" autocomplete="off" spellcheck="false" value="${h(val[id+"~"]||"")}" placeholder="upřesni (nepovinné)">`;
function input(s,f){
  if(f[0]==="#") return `<div class="nvh">${h(f[1])}</div>`;
  const [k,lab,type,opt]=f, id=s.id+"."+k, v=val[id], tp=f[4]||f[5], unit= type==="n" && typeof opt==="string"? opt : "", ph=PH[id]? ` placeholder="${h(PH[id])}"` : "";
  let el;
  if(type==="s") el=`<select data-nf="${id}" data-re="1" class="${v?"":"empty"}"><option value="">vyber…</option>${opt.map(o=>`<option ${v===o?"selected":""}>${h(o)}</option>`).join("")}</select>${v===JINE?otherIn(id):""}`;
  else if(type==="y") el=`<div class="nvy" data-ny="${id}">${YN.map(o=>`<button type="button" class="${v===o?"on":""}" data-yv="${o}">${o}</button>`).join("")}</div>`;
  else if(type==="m"){ const ch=v||[];
    el=`<div class="nvm">${opt.map(o=>`<label class="nvc"><input type="checkbox" data-nm="${id}" value="${h(o)}" ${ch.includes(o)?"checked":""}><span>${h(o)}</span></label>`).join("")}</div>`
     +(AMT[id]&&ch.filter(o=>o!==JINE).length?`<div class="nvamt">${ch.filter(o=>o!==JINE).map(o=>`<label>${h(o)}</label>${numIn(id+"$"+o,AMT[id],"částka")}`).join("")}</div>`:"")
     +(ch.includes(JINE)?`<div class="nvamt">${AMT[id]?`<label>jiné</label><div class="nvjrow">${otherIn(id)}${numIn(id+"$"+JINE,AMT[id],"částka")}</div>`:otherIn(id)}</div>`:""); }
  else if(type==="a") el=`<textarea data-nf="${id}" rows="2" autocomplete="off" spellcheck="false"${ph}>${h(v||"")}</textarea>`;
  else el=`<div class="nvu${unit?" has":""}"><input data-nf="${id}" type="${type==="d"?"date":"text"}" ${type==="n"?'inputmode="decimal"':""} autocomplete="off" spellcheck="false" value="${h(v||"")}"${ph}>${unit?`<span>${h(unit)}</span>`:""}</div>`;
  const tot= id==="zak.dalsi"? `<div class="nvtot" data-tot="inc"></div>` : id==="zak.vydaje"? `<div class="nvtot" data-tot="exp"></div>` : "";
  return `<div class="nvf"><label>${h(lab)}</label><div class="nvi">${el}${tp?`<div class="nvt">${ic("alert")} ${h(tp)}</div>`:""}</div></div>${tot}`;
}
function secHtml(s){ const c=GCOL[GRP[s.id]]||GCOL.zak;
  return `<details class="sec nvs" id="nvs-${s.id}" style="--nc:${c[0]};--ncs:${c[1]}" ${closed[s.id]?"":"open"}><summary><span class="nvsi">${ic(s.ic)}</span><span class="nvst">${h(s.t)}</span><span class="nvp" data-cnt="${s.id}"></span></summary><div class="in"><div class="nvgrid">${fOf(s).map(f=>input(s,f)).join("")}</div></div></details>`; }
function view(){
  const act=active();
  return `<div class="nv"><div class="row between nvtop"><h1>Podklady k návrhu</h1><span class="row" style="gap:6px"><button class="btn small" id="nvBlank" title="Prázdné otázky k tisku nebo do e-mailu / WhatsAppu">${ic("download")} Prázdné otázky</button><button class="btn small ghost" id="nvDemo" title="Vyplní prázdná pole zvolených oblastí smyšlenými údaji">Test</button><button class="btn small ghost" id="nvAll">Sbalit vše</button></span></div>
  <div class="nvwarn">${ic("lock")} <span><b>Nic se neukládá.</b> Údaje drží jen tahle otevřená stránka. Po zavření aplikace nebo „Vymazat“ zmizí. Ven je dostaneš jen přes PDF nebo Kopírovat.</span></div>
  <div class="card nvpick"><p class="small muted" style="margin:0 0 4px">Co s klientem řešíš? Zaškrtni produkty, ukážou se jen jejich otázky.</p>
  ${GROUPS.map(([g,gn,ps])=>`<div class="nvg" style="--nc:${GCOL[g][0]};--ncs:${GCOL[g][1]}"><b>${h(gn)}</b><div class="nvchips">${ps.map(([k,nm])=>`<button data-np="${k}" class="${sel[k]?"on":""}">${sel[k]?ic("check"):""}${h(nm)}</button>`).join("")}</div></div>`).join("")}
  ${needed(sel)?`<label class="toggle nvfull"><input type="checkbox" id="nvFull" ${showAll?"checked":""}> Zobrazit celý společný základ <span class="small muted">(jinak jen údaje potřebné k vybraným produktům: ${fields(BY.zak).length})</span></label>`:""}</div>
  ${act.length>1?`<div class="nvjump">${act.map(s=>`<a href="#" data-jump="${s.id}" style="--nc:${(GCOL[GRP[s.id]]||GCOL.zak)[0]}">${h(s.t.replace(/ \(.*\)$/,""))}<i data-cnt2="${s.id}"></i></a>`).join("")}</div>`:""}
  ${act.map(secHtml).join("")}
  <div class="nvbar"><button class="btn danger" id="nvWipe">${ic("x")} Vymazat</button><span class="grow"></span><button class="btn" id="nvCopy">${ic("copy")} Kopírovat</button><button class="btn primary" id="nvPdf">${ic("download")} PDF</button></div></div>`;
}
/* ---- výstup ---- */
const num=(t,u)=>{ const x=String(t).replace(/\s/g,"").replace(",","."), nn=/^-?\d+(\.\d+)?$/.test(x)? Number(x).toLocaleString("cs-CZ") : String(t).trim(); return u? nn+" "+u : nn; };
const tx=id=>String(val[id]||"").trim();
const pn=t=>{ const x=String(t||"").replace(/\s/g,"").replace(",","."); return /^-?\d+(\.\d+)?$/.test(x)? Number(x) : 0; };
const sumAmt=id=>(val[id]||[]).reduce((a,o)=>a+pn(val[id+"$"+o]),0);
function sums(){ const on=new Set(fields(BY.zak).map(f=>f[0])), inc=(on.has("cisty")?pn(val["zak.cisty"]):0)+(on.has("dalsi")?sumAmt("zak.dalsi"):0), exp=on.has("vydaje")?sumAmt("zak.vydaje"):0; return {inc, exp, bal:inc-exp, any:inc>0||exp>0}; }
const kc=n=>Math.round(n).toLocaleString("cs-CZ")+" Kč/měs";
function fmt(s,f){ const id=s.id+"."+f[0], v=val[id]; if(v==null) return "";
  if(Array.isArray(v)) return v.map(o=>{ const j=o===JINE&&tx(id+"~"), a=AMT[id]&&tx(id+"$"+o); return (j||o)+(a?" "+num(a,AMT[id]):""); }).join(", ");
  const t=String(v).trim(); if(!t) return "";
  if(f[2]==="s" && t===JINE) return tx(id+"~")||JINE;
  if(f[2]==="d" && /^\d{4}-\d\d-\d\d$/.test(t)){ const [y,m,d]=t.split("-"); return `${+d}. ${+m}. ${y}`; }
  if(f[2]==="n") return num(t, typeof f[3]==="string"? f[3] : "");
  return t; }
/* sekce → skupiny [nadpis, [[popisek, hodnota]…]] jen s vyplněnými poli */
function rows(){ return active().map(s=>{ const g=[]; let cur=["",[]]; g.push(cur);
    fOf(s).forEach(f=>{ if(f[0]==="#"){ cur=[f[1],[]]; g.push(cur); } else { const v=fmt(s,f); if(v) cur[1].push([f[1],v]); } });
    const gs=g.filter(x=>x[1].length); return {s, g:gs, n:gs.reduce((a,x)=>a+x[1].length,0)}; }).filter(x=>x.n); }
function prodList(){ return GROUPS.flatMap(g=>g[2]).filter(([k])=>sel[k]).map(x=>x[1]); }
function text(){
  const dt=new Date().toLocaleDateString("cs-CZ"), pr=prodList();
  return [`PODKLADY K NÁVRHU – ${dt}`, pr.length? "Produkty: "+pr.join(", ") : ""].filter(Boolean).concat((()=>{ const S=sums(); return S.any? ["\nPŘEHLED ROZPOČTU", S.inc?"- Příjmy celkem: "+kc(S.inc):"", S.exp?"- Výdaje celkem: "+kc(S.exp):"", S.inc&&S.exp?"- Zbývá: "+kc(S.bal):""].filter(Boolean).join("\n") : []; })()).concat(rows().map(({s,g})=>"\n"+s.t.toUpperCase()+g.map(([t,r])=>(t?"\n["+t+"]":"")+"\n"+r.map(([l,v])=>`- ${l}: ${v}`).join("\n")).join(""))).join("\n");
}
const FONTS=`<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">`;
function meta(){ const me=(window.EXTRA&&EXTRA.meOf())||{}; return {me, adv:[me.name,me.phone,me.email].filter(Boolean).map(h).join(" · "), dt:new Date().toLocaleDateString("cs-CZ"), name:val["zak.jmeno"]||"", pr:prodList()}; }
/* Jednoduchý (původní) styl */
function docSimple(){ const M=meta();
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Podklady k návrhu${M.name?" – "+h(M.name):""}</title>${FONTS}
  <style>@page{size:A4;margin:14mm 14mm 16mm}*{box-sizing:border-box}body{font-family:Inter,Arial,sans-serif;color:#1c2b3a;font-size:9.5pt;margin:0}
  .hd{display:flex;align-items:center;justify-content:space-between;border-bottom:.6mm solid #0b4f8f;padding-bottom:3mm;margin-bottom:4mm}
  .hd h1{font-family:'Playfair Display',Georgia,serif;font-weight:600;font-size:19pt;color:#0f2a4a;margin:0}.hd img{height:13mm}
  .meta{color:#5b6b7c;font-size:8.5pt;margin:0 0 4mm}
  h2{font-family:'Playfair Display',Georgia,serif;font-weight:600;font-size:12.5pt;color:#0f2a4a;margin:5mm 0 2mm;break-after:avoid}
  h4{font-size:8pt;text-transform:uppercase;letter-spacing:.06em;color:#8a97a5;margin:3mm 0 1mm;break-after:avoid}
  table{width:100%;border-collapse:collapse}td{padding:1.4mm 2mm;border-bottom:.25mm solid #e3e8ee;vertical-align:top}
  td:first-child{width:42%;color:#5b6b7c}td:last-child{font-weight:600;white-space:pre-wrap}tr{break-inside:avoid}
  .ft{margin-top:8mm;font-size:7.5pt;color:#8a97a5;border-top:.25mm solid #e3e8ee;padding-top:2mm}</style></head><body>
  <div class="hd"><h1>Podklady k návrhu</h1><img src="img/partneri/logo_profifp.svg" alt="ProfiFP"></div>
  <p class="meta">${M.name?`<b>${h(M.name)}</b> · `:""}${M.dt}${M.pr.length?" · "+M.pr.map(h).join(", "):""}<br>Zpracoval: <b>${M.adv||"—"}</b></p>
  ${(()=>{ const S=sums(); return S.any? `<h2>Přehled rozpočtu</h2><table>${S.inc?`<tr><td>Příjmy celkem</td><td>${kc(S.inc)}</td></tr>`:""}${S.exp?`<tr><td>Výdaje celkem</td><td>${kc(S.exp)}</td></tr>`:""}${S.inc&&S.exp?`<tr><td>Zbývá</td><td>${kc(S.bal)}</td></tr>`:""}</table>` : ""; })()}
  ${rows().map(({s,g})=>`<h2>${h(s.t)}</h2>${g.map(([t,r])=>`${t?`<h4>${h(t)}</h4>`:""}<table>${r.map(([l,v])=>`<tr><td>${h(l)}</td><td>${h(v)}</td></tr>`).join("")}</table>`).join("")}`).join("")||"<p>Nic nevyplněno.</p>"}
  <p class="ft">Interní podklad pro přípravu návrhu. Obsahuje osobní údaje – ukládej jen tam, kam podle pravidel OVB patří.</p></body></html>`;
}
/* Nový styl: barevný, jako finanční plán */
function docPlan(){ const M=meta(), R=rows(), tot=R.reduce((a,x)=>a+x.n,0);
  const grp=id=>GCOL[GRP[id]]||GCOL.zak, ud=n=>n+" "+(n===1?"údaj":n>1&&n<5?"údaje":"údajů");
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Podklady k návrhu${M.name?" – "+h(M.name):""}</title>${FONTS}
  <style>@page{size:A4;margin:12mm 12mm 14mm}*{box-sizing:border-box}
  body{font-family:Inter,Arial,sans-serif;color:#243047;font-size:9pt;margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .cov{background:#e2f2fa;border-radius:0 0 22mm 0;padding:9mm 12mm 8mm 10mm;margin-bottom:6mm;display:flex;justify-content:space-between;align-items:flex-start;gap:8mm}.cov .l{flex:1;min-width:0}.cov .r{flex:none;max-width:80mm;text-align:right;display:flex;flex-direction:column;align-items:flex-end;gap:3mm}
  .cov .k{display:inline-block;background:#1b2a5c;color:#fff;font-weight:700;font-size:7pt;letter-spacing:.15em;padding:1mm 3mm;border-radius:3mm}
  .cov h1{font-family:'Playfair Display',Georgia,serif;font-weight:600;font-size:26pt;color:#1b2a5c;margin:3mm 0 1mm;line-height:1.1}
  .cov .who{font-family:'Playfair Display',Georgia,serif;font-size:14pt;color:#1b2a5c}
  .cov .m{color:#5b6680;font-size:8.5pt;margin-top:1.5mm}
  .cov img{height:15mm}
  .zp{text-align:right;font-size:8pt;color:#5b6680;line-height:1.45;overflow-wrap:anywhere}.zp em{display:block;font-style:normal}.zp span{display:block;font-size:6.8pt;text-transform:uppercase;letter-spacing:.1em;font-weight:700;color:#717a8c}.zp b{display:block;font-family:'Playfair Display',Georgia,serif;font-weight:600;font-size:11.5pt;color:#1b2a5c}
  .chips{display:flex;flex-wrap:wrap;gap:1.6mm;margin-top:4mm}.chips span{background:#fff;border-radius:3mm;padding:1mm 2.6mm;font-size:7.8pt;font-weight:600;color:#1b2a5c;border-left:1.2mm solid var(--c)}
  .sum{display:grid;grid-template-columns:repeat(3,1fr);gap:3mm;margin:0 0 5mm}.sum div{border-radius:4mm;padding:3mm 4mm;background:#f6f7fa}
  .sum span{display:block;font-size:7pt;text-transform:uppercase;letter-spacing:.08em;color:#717a8c;font-weight:700}.sum b{font-family:'Playfair Display',Georgia,serif;font-size:15pt;font-weight:600;color:#1b2a5c}
  .sum .in{background:#e4f3eb}.sum .ex{background:#fcf1df}.sum .ok{background:#e2f2fa}.sum .neg{background:#fceae5}.sum .neg b{color:#d9614c}
  .sec{break-inside:avoid-page;margin-bottom:5mm;border-radius:4mm;overflow:hidden;border:.3mm solid #e3e7ee}
  .cov+.sec,.sum+.sec{break-inside:auto;overflow:visible;-webkit-box-decoration-break:clone;box-decoration-break:clone}.sh,h4{break-after:avoid}
  .sh{background:var(--cs);padding:2.6mm 4mm;display:flex;align-items:center;gap:3mm}
  .sh b{font-family:'Playfair Display',Georgia,serif;font-weight:600;font-size:12.5pt;color:#1b2a5c}
  .sh i{width:2.8mm;height:2.8mm;border-radius:50%;background:var(--c);display:inline-block}
  .sh span{margin-left:auto;font-size:7.5pt;color:#717a8c}
  .sb{padding:2mm 4mm 3mm}
  h4{font-size:7pt;text-transform:uppercase;letter-spacing:.1em;color:var(--c);margin:2.4mm 0 1.2mm;font-weight:700}
  .kv{display:grid;grid-template-columns:1fr 1fr;gap:1.4mm 4mm}
  .kv div{border-bottom:.25mm solid #eef1f5;padding:.8mm 0 1.2mm;break-inside:avoid}
  .kv div.w{grid-column:1/-1}
  .kv span{display:block;font-size:7pt;color:#717a8c;line-height:1.3}
  .kv b{font-weight:600;color:#1b2a5c;font-size:9.3pt;white-space:pre-wrap}
  .ft{margin-top:6mm;font-size:7.2pt;color:#8a93a3;display:flex;justify-content:space-between;gap:6mm;border-top:.3mm solid #e3e7ee;padding-top:2mm}</style></head><body>
  <div class="cov"><div class="l"><span class="k">PODKLADY K NÁVRHU</span><h1>${M.name?h(M.name):"Klient"}</h1><div class="m">${M.dt} · vyplněno ${ud(tot)}</div>
  ${M.pr.length?`<div class="chips">${GROUPS.flatMap(g=>g[2].filter(([k])=>sel[k]).map(([,n])=>`<span style="--c:${GCOL[g[0]][0]}">${h(n)}</span>`)).join("")}</div>`:""}</div>
  <div class="r"><img src="img/partneri/logo_profifp.svg" alt="ProfiFP"><div class="zp"><span>Zpracoval</span><b>${M.me.name?h(M.me.name):"&nbsp;"}</b>${[M.me.phone,M.me.email].filter(Boolean).map(x=>`<em>${h(x)}</em>`).join("")}</div></div></div>
  ${(()=>{ const S=sums(); if(!S.any) return ""; const t=[S.inc?["Příjmy celkem",kc(S.inc),"in"]:null, S.exp?["Výdaje celkem",kc(S.exp),"ex"]:null, S.inc&&S.exp?["Zbývá",kc(S.bal),S.bal<0?"neg":"ok"]:null].filter(Boolean);
    return `<div class="sum">${t.map(([l,v,c])=>`<div class="${c}"><span>${l}</span><b>${v}</b></div>`).join("")}</div>`; })()}
  ${R.map(({s,g,n})=>{ const c=grp(s.id); return `<div class="sec" style="--c:${c[0]};--cs:${c[1]}"><div class="sh"><i></i><b>${h(s.t)}</b><span>${ud(n)}</span></div><div class="sb">
    ${g.map(([t,r])=>`${t?`<h4>${h(t)}</h4>`:""}<div class="kv">${r.map(([l,v])=>`<div class="${v.length>60?"w":""}"><span>${h(l)}</span><b>${h(v)}</b></div>`).join("")}</div>`).join("")}</div></div>`; }).join("")||"<p>Nic nevyplněno.</p>"}
  <div class="ft"><span>Interní podklad pro přípravu návrhu. Obsahuje osobní údaje – ukládej jen tam, kam podle pravidel OVB patří.</span><span>Zpracoval: ${M.adv||"—"}</span></div></body></html>`;
}
const printHtml=(html,title)=>PDFV.open(html,{title:title||"Podklady k návrhu", print:()=>printFrame(html)});
function printFrame(html){
  let f=document.getElementById("nvPrint"); if(f) f.remove();
  f=document.createElement("iframe"); f.id="nvPrint"; f.title="Tisk"; f.style.cssText="position:fixed;right:0;bottom:0;width:820px;height:600px;border:0;opacity:0;pointer-events:none";
  document.body.appendChild(f);
  f.onload=()=>{ const w=f.contentWindow, d=w.document; let done=false; const go=()=>{ if(done) return; done=true; try{ PDFV.fitBody(d); w.focus(); w.print(); }catch(e){ APP.toast("Tisk se nepodařil: "+e.message); } setTimeout(()=>{ const x=document.getElementById("nvPrint"); if(x) x.remove(); },60000); };
    if(d.fonts&&d.fonts.ready) d.fonts.ready.then(go); setTimeout(go,2500); };
  f.srcdoc=html;
}
/* ---- Prázdné otázky: PDF k tisku a text pro e-mail / WhatsApp (bez údajů klienta) ---- */
const SHARED={pov:["voz","pov"],hav:["voz","hav"],nem:["misto","nem"],dom:["misto","dom"]};
const BY=Object.fromEntries(SECTIONS.map(s=>[s.id,s]));
const AREAS=[["zak","Společný základ","zak"]].concat(GROUPS.flatMap(([g,,ps])=>ps.map(([k,nm])=>[k,nm,g])));
let bsel=null;
const bPages=keys=>AREAS.filter(a=>keys[a[0]]).map(([k,nm,g])=>({k, t:k==="zak"?"Společný základ":(BY[k]?BY[k].t:nm), g, secs:SHARED[k]||[k]}));
const isWide=f=>f[0]==="#"||["s","m","a"].includes(f[2]);
function bInput(s,f,st){ const [k,,type,opt]=f, id=s.id+"."+k, am=AMT[id], bx='<i class="bx"></i>';
  if(type==="s"||type==="m") return `<div class="op${am?" am":""}">${opt.map(o=>`<span>${bx}${h(o)}${o===JINE?' <u class="ln s"></u>':""}${am?` <u class="ln s"></u> ${h(am)}`:""}</span>`).join("")}</div>`;
  if(type==="y") return `<div class="op">${YN.map(o=>`<span>${bx}${o}</span>`).join("")}</div>`;
  if(type==="d") return `<div class="dt">_____ . _____ . __________</div>`;
  if(type==="a") return `<u class="ln"></u><u class="ln"></u>${st==="plan"?'<u class="ln"></u>':""}`;
  return `<div class="nn"><u class="ln"></u>${type==="n"&&typeof opt==="string"?`<b>${h(opt)}</b>`:""}</div>`; }
function blankDoc(st,keys){ const me=(window.EXTRA&&EXTRA.meOf())||{}, P=bPages(keys), adv=h(me.name||"");
  const line=(l,v)=>`<span>${l}: ${v?`<b>${v}</b>`:'<u class="ln s l"></u>'}</span>`;
  const head=`<div class="mt">${line("Klient","")}${line("Datum","")}${line("Zpracoval",adv)}</div>`;
  const base=`@page{size:A4;margin:12mm 13mm 13mm}*{box-sizing:border-box}body{margin:0;font-family:Inter,Arial,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
   .pg{break-before:page}.pg:first-child{break-before:auto}
   u.ln{display:block;text-decoration:none;border-bottom:.25mm solid #9aa6b8;height:6.2mm}u.ln.s{display:inline-block;width:26mm;height:4mm;vertical-align:bottom}u.ln.l{width:46mm}
   .nn{display:flex;align-items:flex-end;gap:2mm}.nn u{flex:1}.nn b{font-weight:500;font-size:8pt;white-space:nowrap}
   .op{display:flex;flex-wrap:wrap;gap:1.4mm 5mm;padding-top:.6mm}.op span{display:inline-flex;align-items:center;gap:1.4mm;white-space:nowrap}.op.am{display:grid;grid-template-columns:1fr 1fr;gap:1.6mm 6mm}
   i.bx{display:inline-block;width:3.3mm;height:3.3mm;border:.3mm solid #5b6680;border-radius:.6mm;flex:none}
   .dt{letter-spacing:.05em;color:#9aa6b8;padding-top:1.5mm}.mt{display:flex;flex-wrap:wrap;gap:2mm 7mm;font-size:8.4pt}
   small{display:block;font-size:7pt;margin-top:.6mm}`;
  if(st==="plan"){
    const pair=s=>{ let o="", buf=[]; const fl=()=>{ if(buf.length){ o+=`<div class="r">${buf.join("")}${buf.length<2?'<div class="f"></div>':""}</div>`; buf=[]; } };
      const fd=f=>`<div class="f"><label>${h(f[1])}</label>${bInput(s,f,st)}${(f[4]||f[5])?`<small>${h(f[4]||f[5])}</small>`:""}</div>`;
      fOf(s,keys).forEach(f=>{ if(f[0]==="#"){ fl(); o+=`<h4>${h(f[1])}</h4>`; } else if(isWide(f)){ fl(); o+=fd(f); } else { buf.push(fd(f)); if(buf.length===2) fl(); } }); fl(); return o; };
    return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Podklady k návrhu – prázdný formulář</title>${FONTS}<style>${base}
     body{color:#243047;font-size:8.6pt}
     .cov{background:var(--cs);border-radius:0 0 16mm 0;padding:6mm 9mm 5mm;margin-bottom:4mm;display:flex;justify-content:space-between;gap:6mm}
     .cov img{height:12mm;flex:none}.k{display:inline-block;background:var(--c);color:#fff;font-weight:700;font-size:6.8pt;letter-spacing:.14em;text-transform:uppercase;padding:.9mm 2.8mm;border-radius:3mm}
     h1{font-family:'Playfair Display',Georgia,serif;font-weight:600;font-size:21pt;color:#1b2a5c;margin:2.5mm 0 3mm;line-height:1.1}
     .sec{border-radius:4mm;border:.3mm solid #e3e7ee;margin-bottom:4mm}.sec>.sh{background:var(--cs);padding:2.2mm 4mm;display:flex;align-items:center;gap:3mm;border-radius:4mm 4mm 0 0;break-after:avoid}
     .sh b{font-family:'Playfair Display',Georgia,serif;font-weight:600;font-size:12pt;color:#1b2a5c}.sh i{width:2.8mm;height:2.8mm;border-radius:50%;background:var(--c)}
     .sb{padding:1mm 4mm 3mm}h4{font-size:7pt;text-transform:uppercase;letter-spacing:.1em;color:var(--c);margin:2.6mm 0 .4mm;font-weight:700;border-bottom:.3mm solid var(--cs);padding-bottom:.8mm;break-after:avoid}
     .r{display:flex;gap:7mm;break-inside:avoid}.r>.f{flex:1;min-width:0}.f{break-inside:avoid;padding:1.5mm 0 1.1mm}.f label{display:block;font-weight:600;color:#1b2a5c;margin-bottom:.6mm}
     small{color:#a26a1f}i.bx{border-color:var(--c)}
     .ft{margin-top:4mm;font-size:6.8pt;color:#8a93a6;border-top:.2mm solid #d5dbe5;padding-top:1.5mm}</style></head><body>
     ${P.map(p=>{ const c=GCOL[p.g]; return `<section class="pg" style="--c:${c[0]};--cs:${c[1]}"><div class="cov"><div><span class="k">Podklady k návrhu</span><h1>${h(p.t)}</h1>${head}</div><img src="img/partneri/logo_profifp.svg" alt="ProfiFP"></div>
      ${p.secs.map(id=>{ const s=BY[id]; return `<div class="sec"><div class="sh"><i></i><b>${h(s.t)}</b></div><div class="sb">${pair(s)}</div></div>`; }).join("")}
      <p class="ft">Podklady k návrhu · ${h(p.t)}${adv?" · Zpracoval: "+adv:""}</p></section>`; }).join("")}</body></html>`;
  }
  /* jednoduchý – stejný vzhled jako jednoduché PDF v aplikaci */
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Podklady k návrhu – prázdný formulář</title>${FONTS}<style>${base}
   body{color:#1c2b3a;font-size:9pt}
   .hd{display:flex;align-items:center;justify-content:space-between;border-bottom:.6mm solid #0b4f8f;padding-bottom:3mm;margin-bottom:3mm}
   .hd h1{font-family:'Playfair Display',Georgia,serif;font-weight:600;font-size:19pt;color:#0f2a4a;margin:0}.hd img{height:13mm}
   .hd .k{display:block;font-size:7.5pt;color:#5b6b7c;text-transform:uppercase;letter-spacing:.08em;margin-bottom:1mm}
   .mt{color:#5b6b7c;margin:0 0 2mm}
   h2{font-family:'Playfair Display',Georgia,serif;font-weight:600;font-size:12.5pt;color:#0f2a4a;margin:4mm 0 1.5mm;break-after:avoid}
   h4{font-size:8pt;text-transform:uppercase;letter-spacing:.06em;color:#8a97a5;margin:3mm 0 .5mm;break-after:avoid}
   table{width:100%;border-collapse:collapse}td{padding:1.3mm 2mm;border-bottom:.25mm solid #e3e8ee;vertical-align:bottom}
   td:first-child{width:38%;color:#5b6b7c;vertical-align:top;padding-top:2mm}tr{break-inside:avoid}
   td u.ln{height:5mm;border-color:#c9d2dc}td small{color:#8a97a5}
   .ft{margin-top:5mm;font-size:7.5pt;color:#8a97a5;border-top:.25mm solid #e3e8ee;padding-top:2mm}</style></head><body>
   ${P.map(p=>`<section class="pg"><div class="hd"><div><span class="k">Podklady k návrhu</span><h1>${h(p.t)}</h1></div><img src="img/partneri/logo_profifp.svg" alt="ProfiFP"></div>${head}
    ${p.secs.map(id=>{ const s=BY[id]; let o=p.secs.length>1?`<h2>${h(s.t)}</h2>`:"", rows=[];
      const fl=()=>{ if(rows.length){ o+=`<table>${rows.join("")}</table>`; rows=[]; } };
      fOf(s,keys).forEach(f=>{ if(f[0]==="#"){ fl(); o+=`<h4>${h(f[1])}</h4>`; } else rows.push(`<tr><td>${h(f[1])}</td><td>${bInput(s,f,st)}${(f[4]||f[5])?`<small>${h(f[4]||f[5])}</small>`:""}</td></tr>`); }); fl(); return o; }).join("")}
    <p class="ft">Podklady k návrhu · ${h(p.t)}${adv?" · Zpracoval: "+adv:""}</p></section>`).join("")}</body></html>`;
}
function blankQs(keys){ const done={}, out=[];
  bPages(keys).forEach(p=>p.secs.forEach(id=>{ if(done[id]) return; done[id]=1; const s=BY[id]; out.push("", s.t.toUpperCase());
    fOf(s,keys).forEach(f=>{ if(f[0]==="#"){ out.push("", f[1]+":"); return; } out.push("- "+f[1]+": "); }); }));
  return out.join("\n").replace(/^\n+/,""); }
const QS="{otázky}";
const DEF_TPL=()=>{ const me=(window.EXTRA&&EXTRA.meOf())||{}; return "Dobrý den,\npro přípravu návrhu Vás prosím o tyto informace. Stačí odpovědět přímo do zprávy, co nevíte, klidně vynechte.\n\n"+QS+"\n\nDěkuji"+(me.name?"\n"+me.name:"")+(me.phone?"\n"+me.phone:""); };
const tpls=()=>{ const st=STORE.settings(); return st.nvTpl||(st.nvTpl=[]); };
const fillTpl=(t,keys)=>t.includes(QS)? t.split(QS).join(blankQs(keys)) : t;
function blankText(keys){ return fillTpl(DEF_TPL(),keys); }
function blankModal(){
  if(!bsel){ bsel={zak:1}; AREAS.forEach(([k])=>{ if(sel[k]) bsel[k]=1; }); if(Object.keys(bsel).length===1) AREAS.forEach(([k])=>bsel[k]=1); }
  const chips=()=>`<div class="nvg" style="--nc:${GCOL.zak[0]};--ncs:${GCOL.zak[1]}"><div class="nvchips">${AREAS.slice(0,1).map(chip).join("")}</div></div>`+GROUPS.map(([g,gn,ps])=>`<div class="nvg" style="--nc:${GCOL[g][0]};--ncs:${GCOL[g][1]}"><b>${h(gn)}</b><div class="nvchips">${ps.map(([k,nm])=>chip([k,nm])).join("")}</div></div>`).join("");
  const chip=([k,nm])=>`<button data-bk="${k}" class="${bsel[k]?"on":""}">${bsel[k]?ic("check"):""}${h(nm)}</button>`;
  APP.modal(`<h2>Prázdné otázky</h2><p class="small muted" style="margin:0 0 6px">Bez údajů klienta. Vyber oblasti, které chceš vytisknout nebo poslat. Každá oblast je v PDF na vlastní stránce. Ze společného základu se vezmou jen údaje, které vybrané oblasti potřebují.</p>
    <div class="row" style="gap:6px;margin-bottom:4px"><button class="btn small ghost" id="nbAll">Vybrat vše</button><button class="btn small ghost" id="nbNone">Zrušit výběr</button></div>
    <div class="nvbpick">${chips()}</div>
    <label class="toggle"><input type="checkbox" id="nbFull" ${showAll?"checked":""}> Celý společný základ</label>
    <div class="nvstyle"><button class="card" data-bst="plan"><b>PDF přehledný</b><span>Barevný, ve stylu finančního plánu.</span></button><button class="card" data-bst="simple"><b>PDF jednoduchý</b><span>Tabulka, vhodná i pro černobílý tisk.</span></button></div>
    <button class="card nvbtxt" id="nbTxt"><b>${ic("copy")} Text pro e-mail / WhatsApp</b><span>Otázky jako obyčejný text, náhled a kopírování.</span></button>
    <div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn" id="nbX">Zavřít</button></div>`, c=>{
    const any=()=>{ if(!Object.values(bsel).some(Boolean)){ APP.toast("Vyber aspoň jednu oblast"); return false; } return true; };
    const re=()=>{ c.querySelector(".nvbpick").innerHTML=chips(); bindC(); };
    const bindC=()=>c.querySelectorAll("[data-bk]").forEach(b=>b.onclick=()=>{ const k=b.dataset.bk; bsel[k]=!bsel[k]; re(); });
    bindC();
    c.querySelector("#nbAll").onclick=()=>{ AREAS.forEach(([k])=>bsel[k]=1); re(); };
    c.querySelector("#nbNone").onclick=()=>{ bsel={}; re(); };
    c.querySelector("#nbFull").onchange=e=>{ showAll=e.target.checked; };
    c.querySelector("#nbX").onclick=()=>{ APP.close(); rer(); };
    c.querySelectorAll("[data-bst]").forEach(b=>b.onclick=()=>{ if(!any()) return; APP.close(); printHtml(blankDoc(b.dataset.bst,bsel),"Prázdné otázky"); });
    c.querySelector("#nbTxt").onclick=()=>{ if(!any()) return; textModal(); };
  });
}
let tplSel="";
function textModal(){
  const T=tpls(), cur=T.find(x=>x.id===tplSel), raw=cur? cur.text : DEF_TPL();
  APP.modal(`<h2>Text pro e-mail / WhatsApp</h2>
    <div class="nvtpl"><label class="small muted">Šablona</label><select id="nbSel"><option value="">Výchozí</option>${T.map(x=>`<option value="${h(x.id)}" ${x.id===tplSel?"selected":""}>${h(x.name)}</option>`).join("")}</select>
      ${cur?'<button class="btn small" id="nbEd">Upravit</button>':""}<button class="btn small" id="nbNew">+ Nová šablona</button></div>
    <p class="small muted" style="margin:4px 0 6px">Text můžeš před zkopírováním upravit. Rodné číslo a číslo OP raději nechtěj přes WhatsApp, doplň je až na schůzce.</p>
    <textarea id="nbT" class="nvtxt" rows="15" spellcheck="false">${h(fillTpl(raw,bsel))}</textarea>
    <div class="row" style="gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:10px"><button class="btn" id="nbB">Zpět</button><button class="btn" id="nbSv" title="Uloží upravený text jako vlastní šablonu">Uložit jako šablonu</button>${navigator.share?'<button class="btn" id="nbS">Sdílet</button>':""}<button class="btn primary" id="nbC">${ic("copy")} Kopírovat</button></div>`, c=>{
    const ta=c.querySelector("#nbT");
    c.querySelector("#nbSel").onchange=e=>{ tplSel=e.target.value; textModal(); };
    const ed=c.querySelector("#nbEd"); if(ed) ed.onclick=()=>tplEditor(cur); c.querySelector("#nbNew").onclick=()=>tplEditor(null);
    c.querySelector("#nbSv").onclick=()=>{ const q=blankQs(bsel); let t=ta.value; if(q && t.includes(q)) t=t.split(q).join(QS); tplEditor(null,t,cur?cur.name+" (upravená)":""); };
    c.querySelector("#nbB").onclick=blankModal;
    c.querySelector("#nbC").onclick=async()=>{ try{ await navigator.clipboard.writeText(ta.value); APP.toast("Zkopírováno – vlož do e-mailu nebo WhatsAppu"); }catch(e){ ta.select(); document.execCommand&&document.execCommand("copy"); APP.toast("Zkopírováno"); } };
    const sh=c.querySelector("#nbS"); if(sh) sh.onclick=()=>navigator.share({text:ta.value}).catch(()=>{});
  });
}
function tplEditor(t,txt,nm){
  APP.modal(`<h2>${t?"Upravit šablonu":"Nová šablona"}</h2>
    <p class="small muted" style="margin:0 0 6px">Šablona se uloží do aplikace, proto do ní nepiš údaje klienta. Kam napíšeš <b>${QS}</b>, tam se doplní otázky vybraných oblastí.</p>
    <input id="tpN" class="nvtxtn" placeholder="Název, např. WhatsApp – krátce" value="${h(t?t.name:(nm||""))}" autocomplete="off">
    <textarea id="tpT" class="nvtxt" rows="12" spellcheck="false">${h(t?t.text:(txt!=null?txt:DEF_TPL()))}</textarea>
    <div class="row" style="gap:8px;margin-top:10px">${t?'<button class="btn danger" id="tpD">Smazat</button>':""}<span class="grow"></span><button class="btn" id="tpX">Zpět</button><button class="btn primary" id="tpS">Uložit</button></div>`, c=>{
    c.querySelector("#tpX").onclick=textModal;
    c.querySelector("#tpS").onclick=()=>{ const name=c.querySelector("#tpN").value.trim(), text=c.querySelector("#tpT").value; if(!name){ APP.toast("Doplň název šablony"); return; }
      const T=tpls(); if(t){ t.name=name; t.text=text; } else { const n={id:"t"+Date.now().toString(36), name, text}; T.push(n); tplSel=n.id; }
      STORE.settingsChanged(); APP.toast("Šablona uložena"); textModal(); };
    const d=c.querySelector("#tpD"); if(d) d.onclick=()=>{ if(!d.dataset.sure){ d.dataset.sure=1; d.textContent="Opravdu smazat?"; return; }
      const st=STORE.settings(); st.nvTpl=tpls().filter(x=>x.id!==t.id); tplSel=""; STORE.settingsChanged(); APP.toast("Šablona smazána"); textModal(); };
  });
}
function pdf(){
  if(!filled()){ APP.toast("Nejdřív něco vyplň"); return; }
  APP.modal(`<h2>PDF – vyber vzhled</h2><p class="small muted">Nejdřív uvidíš náhled stránek, pak PDF uložíš.</p>
    <div class="nvstyle"><button class="card" data-st="plan"><b>Barevný</b><span>Ve stylu finančního plánu, sekce v kartách, údaje ve dvou sloupcích.</span></button><button class="card" data-st="simple"><b>Jednoduchý</b><span>Úsporná tabulka, vhodná i pro černobílý tisk.</span></button></div>
    <div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn" id="nvPx">Zrušit</button></div>`, c=>{
    c.querySelector("#nvPx").onclick=APP.close;
    c.querySelectorAll("[data-st]").forEach(b=>b.onclick=()=>{ APP.close(); printHtml(b.dataset.st==="plan"? docPlan() : docSimple()); }); });
}
function totals(root){ const S=sums(), i=root.querySelector('[data-tot="inc"]'), e=root.querySelector('[data-tot="exp"]');
  if(i) i.innerHTML=S.inc? `<span>Příjmy celkem</span><b>${kc(S.inc)}</b>` : "";
  if(e) e.innerHTML=S.exp? `<span>Výdaje celkem</span><b>${kc(S.exp)}</b>${S.inc?`<span>Zbývá</span><b class="${S.bal<0?"neg":""}">${kc(S.bal)}</b>`:""}` : ""; }
function counts(root){ totals(root); active().forEach(s=>{ const fs=fields(s), n=fs.filter(f=>fmt(s,f)).length, e=root.querySelector(`[data-cnt="${s.id}"]`), e2=root.querySelector(`[data-cnt2="${s.id}"]`);
  if(e){ e.textContent=`${n}/${fs.length}`; e.classList.toggle("on",n>0); } if(e2) e2.textContent=n? " "+n : ""; }); }
const rer=()=>{ const y=window.scrollY; APP.render(); window.scrollTo(0,y); };
function bind(){
  const v=document.getElementById("view"); fab();
  v.querySelectorAll("[data-np]").forEach(b=>b.onclick=()=>{ const k=b.dataset.np; sel[k]=!sel[k]; const y=window.scrollY; APP.render(); window.scrollTo(0,y); });
  v.querySelectorAll("details.nvs").forEach(d=>d.addEventListener("toggle",()=>{ closed[d.id.slice(4)]=!d.open; }));
  v.querySelectorAll("[data-jump]").forEach(a=>a.onclick=e=>{ e.preventDefault(); const d=document.getElementById("nvs-"+a.dataset.jump); if(d){ d.open=true; d.scrollIntoView({behavior:"smooth",block:"start"}); } });
  const all=v.querySelector("#nvAll"), anyOpen=()=>[...v.querySelectorAll("details.nvs")].some(d=>d.open);
  const lab=()=>{ all.textContent=anyOpen()?"Sbalit vše":"Rozbalit vše"; }; lab(); v.querySelectorAll("details.nvs").forEach(d=>d.addEventListener("toggle",lab));
  all.onclick=()=>{ const o=!anyOpen(); v.querySelectorAll("details.nvs").forEach(d=>d.open=o); };
  v.querySelectorAll("[data-nf]").forEach(e=>{ const up=()=>{ val[e.dataset.nf]=e.value; if(e.tagName==="SELECT"){ e.classList.toggle("empty",!e.value); if(e.dataset.re && (e.value===JINE || e.parentNode.querySelector(".nvjine"))){ rer(); return; } } counts(v); }; e.addEventListener("input",up); e.addEventListener("change",up); });
  v.querySelectorAll("[data-ny]").forEach(g=>g.querySelectorAll("button").forEach(b=>b.onclick=()=>{ const id=g.dataset.ny, on=val[id]===b.dataset.yv; val[id]=on?"":b.dataset.yv; g.querySelectorAll("button").forEach(x=>x.classList.toggle("on",!on&&x===b)); counts(v); }));
  v.querySelectorAll("[data-nm]").forEach(c=>c.onchange=()=>{ const id=c.dataset.nm; val[id]=[...v.querySelectorAll(`[data-nm="${id}"]:checked`)].map(x=>x.value); if(AMT[id]||c.value===JINE) rer(); else counts(v); });
  v.querySelector("#nvWipe").onclick=()=>{ if(!filled() && !Object.values(sel).some(Boolean)) return;
    APP.modal(`<h2>Vymazat formulář?</h2><p class="muted">Všechno vyplněné zmizí. Vrátit to nejde.</p><div class="row" style="gap:8px;justify-content:flex-end;margin-top:12px"><button class="btn" id="nvN">Zpět</button><button class="btn danger" id="nvY">Vymazat</button></div>`, c=>{
      c.querySelector("#nvN").onclick=APP.close;
      c.querySelector("#nvY").onclick=()=>{ APP.close(); wipe(); APP.render(); window.scrollTo(0,0); APP.toast("Vymazáno"); }; }); };
  v.querySelector("#nvCopy").onclick=async()=>{ if(!filled()){ APP.toast("Nejdřív něco vyplň"); return; } try{ await navigator.clipboard.writeText(text()); APP.toast("Zkopírováno – vlož, kam potřebuješ"); }catch(e){ APP.toast("Kopírování se nepovedlo"); } };
  v.querySelector("#nvPdf").onclick=pdf;
  v.querySelector("#nvBlank").onclick=blankModal;
  const fu=v.querySelector("#nvFull"); if(fu) fu.onchange=()=>{ showAll=fu.checked; rer(); };
  v.querySelector("#nvDemo").onclick=()=>{ const n=demo(); rer(); APP.toast(n? (Object.values(sel).some(Boolean)? "Vyplněno testovacími údaji" : "Vyplněn jen základ – zaškrtni produkty a dej Test znovu") : "Všechno už je vyplněné"); };
  counts(v);
}
window.NAVRH={_S:SECTIONS, _G:GROUPS, _bsel:()=>bsel, _blank:blankDoc, _blankText:blankText, view, bind, wipe, filled, _demo:demo, _text:text, _doc:docPlan, _docSimple:docSimple};
})();
