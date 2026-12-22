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
  ["jmeno","Jméno a příjmení","t"],["dn","Datum narození","d"],["rc","Rodné číslo","t"],["op","Číslo OP a platnost","t"],
  ["tel","Telefon","t"],["mail","E-mail","t"],["adr","Trvalá adresa","t"],["kadr","Korespondenční adresa (jiná)","t"],
  ["obc","Státní občanství / daňová rezidence","t"],["pep","Politicky exponovaná osoba","y"],
  ["stav","Rodinný stav","s",["svobodný/á","ženatý/vdaná (SJM)","registrované partnerství","rozvedený/á","vdovec/vdova","druh/družka"]],
  ["partner","Partner (věk, práce, příjem)","t"],["deti","Děti (počet a věk)","t"],
  ["status","Pracovní status","s",["zaměstnanec","OSVČ","zaměstnanec + OSVČ","společník s.r.o.","student","rodičovská","nezaměstnaný","důchodce"]],
  ["povol","Povolání – co přesně dělá","t"],["cisty","Čistý příjem","n","Kč/měs"],["hruby","Hrubý příjem","n","Kč/měs"],
  ["dalsi","Další příjmy (nájem, výživné…)","t"],["vydaje","Výdaje domácnosti","n","Kč/měs"],["volne","Kolik zbývá volně","n","Kč/měs"],
  ["rezerva","Rezerva","n","Kč",null,"Standard: aspoň 3 čisté příjmy."],
  ["zav","Závazky (úvěry, leasing, kreditky + limity, ručení)","a",null,"Kontokorent a kreditka se počítají celým limitem."],
  ["exek","Exekuce / insolvence / registry","t"],
  ["smlouvy","Stávající smlouvy (kde, číslo, výročí, platba)","a",null,"Starou smlouvu nerušit, dokud není přijatá nová."],
  ["cile","Cíle a priority klienta","a"],["rozpocet","Kolik může dát měsíčně","n","Kč/měs"]
 ]},
 /* ---------- POJIŠTĚNÍ ---------- */
 {id:"voz", t:"Vozidlo (POV a HAV)", ic:"car", when:s=>s.pov||s.hav, f:[
  ["provoz","Provozovatel podle TP (ORV)","t",null,"Od zákona 30/2024 Sb. má povinnost pojistit provozovatel."],["vlast","Vlastník (u leasingu leasingovka)","t"],
  ["rz","RZ (SPZ)","t"],["vin","VIN","t"],["tp","Číslo technického průkazu","t"],["znacka","Značka a model","t"],
  ["druh","Druh vozidla","s",["osobní","užitkové do 3,5 t","motocykl","nákladní","přívěs","čtyřkolka","jiné"]],
  ["ccm","Objem","n","cm³"],["kw","Výkon","n","kW"],["palivo","Palivo","s",["benzin","nafta","LPG/CNG","hybrid","elektro"]],
  ["hmot","Celková hmotnost","n","kg"],["mist","Počet míst","n"],["rok","Rok výroby","n"],["reg","Datum 1. registrace","d"],
  ["uziti","Užití","s",["běžné","taxi / přeprava osob","autopůjčovna","sdílení","nebezpečné věci","jiné"]],
  ["bonus","Měsíců bez škody (bonus)","n","měs",null,"Doložit potvrzením o škodném průběhu od předchozí pojišťovny."],
  ["pred","Předchozí pojišťovna a číslo smlouvy","t"],["skody","Škody za posledních 5 let","t"],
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
  ["cena","Pořizovací / obvyklá cena s DPH","n","Kč"],["nove","Nové nebo ojeté","s",["nové","ojeté"]],["datum","Datum pořízení","d"],
  ["km","Najeté km","n","km"],["vybava","Výbava a příslušenství (hodnota)","t"],
  ["stavv","Předchozí poškození","t",null,"U ojetého auta počítej s prohlídkou a fotkami."],
  ["zab","Zabezpečení","m",["imobilizér","alarm","mechanický zámek","GPS vyhledávání"]],
  ["fin","Financování","s",["vlastní","úvěr","leasing"]],["vink","Vinkulace (komu, kolik)","t"],
  ["rozsah","Rozsah","m",["havárie","živel","odcizení","vandalismus"]],["spol","Spoluúčast","t"],
  ["gap","GAP (doplatek na novou cenu)","y"],["park","Parkuje","s",["garáž","dvůr / pozemek","ulice"]],["rocne","Najede za rok","n","km"],
  ["servis","Oprava ve smluvním servisu","y",null,"Když nedodrží smluvní servis, některé pojišťovny zdvojnásobí spoluúčast."],["pozn","Poznámka","a"]
 ]},
 {id:"cest", t:"Cestovní pojištění", ic:"sunset", when:s=>s.cest, f:[
  ["osoby","Kdo cestuje (jména, data narození)","a"],["kam","Kam","s",["Evropa","svět bez USA a Kanady","celý svět"]],["zeme","Země","t"],
  ["od","Od","d"],["do","Do","d"],["typ","Typ","s",["jednorázové","celoroční"]],["cesty","Celoroční: počet cest / max. délka cesty","t"],
  ["ucel","Účel","s",["turistika","pracovní – administrativa","pracovní – manuální","studium","au-pair"]],
  ["sport","Sporty (jaké, rizikové?)","t",null,"Lyže mimo sjezdovky, potápění, vysokohorská turistika: rizikové sporty."],
  ["lv","Léčebné výlohy – limit","t",null,"Doporuč vysoký limit."],["kryti","Další krytí","m",["úraz","odpovědnost","zavazadla","zpoždění letu","asistence auta"]],
  ["storno","Storno: cena zájezdu za všechny a kdy koupen","t",null,"Storno sjednat hned po koupi zájezdu nebo letenek."],
  ["rzauto","Jedou autem – RZ","t"],["zdravi","Chronické nemoci / těhotenství","t"],["karta","Má cestovku ke kartě (rozsah)","t"]
 ]},
 {id:"zivot", t:"Životní pojištění", ic:"heart-pulse", when:s=>s.zivot, f:[
  ["kdo","Koho pojistit (dospělí, děti)","a"],["pohl","Pohlaví","s",["muž","žena"]],
  ["riz","Rizikovost povolání","t"],["nem","Nemocenská","s",["zaměstnanec (od 15. dne)","OSVČ platí dobrovolné nemocenské","OSVČ bez nemocenského"]],
  ["sporty","Sporty a záliby","t"],["vyska","Výška","n","cm"],["vaha","Váha","n","kg"],["kour","Kouří","y"],
  ["diag","Diagnózy, léky, operace, PN za 5 let","a"],["zada","Záda / psychika","t"],["inv","Invalidní důchod","y",null,"Při stávající invaliditě nejde invaliditu pojistit."],
  ["zavisli","Komu by chyběl jeho příjem","t"],["dluh","Dluhy ke krytí (hypo, úvěry)","n","Kč"],["vink","Vinkulace k hypotéce","y"],
  ["stare","Stávající ŽP (pojišťovna, číslo, výročí, pojistné, rozsah)","a",null,"Čekací doby: starou rušit až po přijetí nové."],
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
  ["ucel","Na co chce půjčit","s",["koupě bytu","koupě domu","výstavba","rekonstrukce","pozemek","vypořádání","družstevní podíl","americká hypotéka"]],
  ["bydl","Vlastní bydlení nebo investice","s",["vlastní bydlení","investiční (pronájem)"],"Vlastní bydlení: LTV max 80 %, do 36 let 90 %. Investiční: přísnější podmínky bank."],
  ["kolik","Kolik chce půjčit","n","Kč"],["vlastni","Vlastní prostředky a odkud","t"],["splatka","Kolik může / chce splácet","n","Kč/měs"],
  ["cena","Kupní cena","n","Kč"],["odhad","Odhadní cena","n","Kč"],["adr","Adresa nemovitosti / LV","t"],
  ["druzst","Družstevní byt","y",null,"Družstevní byt nejde zastavit."],["splat","Splatnost","n","let"],["fix","Fixace","n","let"],
  ["zadatele","Žadatelé a spolužadatelé (věk)","t"],["dalsi","Další nemovitost klienta nebo rodiny (dozástava)","t"],
  ["prijem","Typ příjmu","s",["zaměstnanec","DAP – skutečné výdaje","DAP – paušál 40/60/80 %","pronájem – paušál 30 %","paušální daň","účetnictví (rozvaha + VZZ)","společník s.r.o."]],
  ["smlouva","Zaměstnání: smlouva, zkušební doba, jak dlouho","t"],["planuje","Plánuje další investice do nemovitostí","t"],
  ["termin","Termín rezervace / kupní smlouvy","d",null,"Scoring v bance mít hotový před rezervační smlouvou."],
  ["dokl","Doklady","m",["OP + druhý doklad","výpisy z účtu 3 měs.","potvrzení o příjmu","DAP","rezervační / kupní smlouva","LV","rozpočet + stavební povolení","PENB"]],
  ["poj","Navázat","m",["pojištění nemovitosti (vinkulace)","životní pojištění (sleva z úroku)"]],["pozn","Poznámka","a"]
 ]},
 {id:"refi", t:"Hypotéka – refinancování", ic:"refresh", when:s=>s.refi, f:[
  ["zust","Kolik zbývá doplatit","n","Kč"],["banka","Banka a číslo smlouvy","t"],["na","Na koho je smlouva","t"],
  ["zast","Čím se ručí + hodnota zástavy","t"],["hodn","Aktuální hodnota nemovitosti","n","Kč"],["rpsn","RPSN","n","%"],
  ["sazba","Úroková sazba","n","%"],["nabidka","Co banka nabízí na další fixaci","n","%"],["spl","Výše splátky","n","Kč/měs"],
  ["popl","Pravidelné poplatky (vedení, pojištění…)","t"],
  ["fixdo","Konec fixace / výročí","d",null,"K datu konce fixace jde splatit bez poplatku. Řešit s předstihem."],
  ["s_kym","S kým žije","t"],["chce","Co chce změnit","m",["nižší splátka","kratší splatnost","sloučit úvěry","uvolnit zástavu","navýšit"]],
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
  ["ma","Má penzijko (kde, od kdy)","t"],["tf","Transformovaný fond (smlouva do 2012)","y",null,"Převod z TF do DPS je nevratný a klient přijde o garanci. Vždy vysvětlit."],
  ["prisp","Vlastní příspěvek","n","Kč/měs",null,"Částky pro státní příspěvek a odpočet ověř v platném znění (novela Lepší penzijko)."],
  ["zamest","Příspěvek zaměstnavatele (kolik, kam)","t"],["strat","Strategie / fondy","t"],["duchod","Kdy chce do důchodu","n","let"],
  ["ocek","Očekávaný důchod (list z ePortálu ČSSZ)","n","Kč/měs"],["urcena","Určená osoba pro případ smrti","t"],["vyber","Plánuje předčasný výběr / výsluhu","t"]
 ]}
];
/* ---- Stav jen v paměti ---- */
let sel={}, val={};
const filled=()=>Object.keys(val).some(k=>{ const v=val[k]; return Array.isArray(v)? v.length : (v!=null && String(v).trim()!==""); });
const active=()=>SECTIONS.filter(x=>x.always||x.when(sel));
function wipe(){ sel={}; val={}; }
const fab=()=>{ const f=document.getElementById("fab"); if(f) f.style.display=location.hash.startsWith("#/navrh")?"none":""; };
window.addEventListener("hashchange",fab);
window.addEventListener("beforeunload",e=>{ if(filled()){ e.preventDefault(); e.returnValue=""; } });

function input(s,f){
  const [k,lab,type,opt,tip]=f, id=s.id+"."+k, v=val[id], tp=f[4]||f[5];
  const unit= type==="n" && typeof opt==="string"? opt : "";
  let el;
  if(type==="s") el=`<select data-nf="${id}"><option value=""></option>${opt.map(o=>`<option ${v===o?"selected":""}>${h(o)}</option>`).join("")}</select>`;
  else if(type==="y") el=`<div class="nvy" data-ny="${id}">${YN.map(o=>`<button type="button" class="${v===o?"on":""}" data-yv="${o}">${o}</button>`).join("")}</div>`;
  else if(type==="m") el=`<div class="nvm">${opt.map(o=>`<label class="nvc"><input type="checkbox" data-nm="${id}" value="${h(o)}" ${(v||[]).includes(o)?"checked":""}><span>${h(o)}</span></label>`).join("")}</div>`;
  else if(type==="a") el=`<textarea data-nf="${id}" rows="2" autocomplete="off" spellcheck="false">${h(v||"")}</textarea>`;
  else el=`<div class="nvu"><input data-nf="${id}" type="${type==="d"?"date":type==="n"?"text":"text"}" ${type==="n"?'inputmode="decimal"':""} autocomplete="off" spellcheck="false" value="${h(v||"")}">${unit?`<span>${h(unit)}</span>`:""}</div>`;
  const wide= type==="a"||type==="m";
  return `<div class="nvf${wide?" wide":""}"><label>${h(lab)}</label>${el}${tp?`<div class="nvt">⚠️ ${h(tp)}</div>`:""}</div>`;
}
function view(){
  const act=active(), n=Object.keys(sel).filter(k=>sel[k]).length;
  return `<div class="nv"><h1>Podklady k návrhu</h1>
  <div class="nvwarn">${ic("lock")} <span><b>Nic se neukládá.</b> Údaje drží jen tahle otevřená stránka. Po zavření aplikace nebo „Vymazat“ zmizí. Ven je dostaneš jen přes PDF nebo Kopírovat text.</span></div>
  <div class="card nvpick"><p class="small muted" style="margin:0 0 6px">Co s klientem řešíš? Zaškrtni produkty, ukážou se jen jejich otázky.</p>
  ${GROUPS.map(([g,gn,ps])=>`<div class="nvg"><b>${h(gn)}</b><div class="tabs">${ps.map(([k,nm])=>`<button data-np="${k}" class="${sel[k]?"on":""}">${h(nm)}</button>`).join("")}</div></div>`).join("")}</div>
  ${act.map(s=>`<details class="sec nvs" open><summary>${ic(s.ic)} ${h(s.t)} <span class="small muted" data-cnt="${s.id}"></span></summary><div class="in"><div class="nvgrid">${s.f.map(f=>input(s,f)).join("")}</div></div></details>`).join("")}
  ${n?"":`<p class="muted small">Zatím je vybraný jen společný základ.</p>`}
  <div class="nvbar"><button class="btn danger" id="nvWipe">${ic("x")} Vymazat</button><span class="grow"></span><button class="btn" id="nvCopy">${ic("copy")} Kopírovat</button><button class="btn primary" id="nvPdf">${ic("download")} PDF</button></div></div>`;
}
/* ---- výstup ---- */
function fmt(s,f){ const v=val[s.id+"."+f[0]]; if(v==null) return ""; if(Array.isArray(v)) return v.join(", "); const t=String(v).trim(); if(!t) return "";
  if(f[2]==="d" && /^\d{4}-\d\d-\d\d$/.test(t)){ const [y,m,d]=t.split("-"); return `${+d}. ${+m}. ${y}`; }
  if(f[2]==="n"){ const x=t.replace(/\s/g,"").replace(",","."), nn=/^-?\d+(\.\d+)?$/.test(x)? Number(x).toLocaleString("cs-CZ") : t; return typeof f[3]==="string"? nn+" "+f[3] : nn; }
  return t; }
function rows(){ return active().map(s=>({s, r:s.f.map(f=>[f[1],fmt(s,f)]).filter(x=>x[1])})).filter(x=>x.r.length); }
function prodList(){ return GROUPS.flatMap(g=>g[2]).filter(([k])=>sel[k]).map(x=>x[1]); }
function text(){
  const dt=new Date().toLocaleDateString("cs-CZ"), pr=prodList();
  return [`PODKLADY K NÁVRHU – ${dt}`, pr.length? "Produkty: "+pr.join(", ") : ""].filter(Boolean).concat(rows().map(({s,r})=>"\n"+s.t.toUpperCase()+"\n"+r.map(([l,v])=>`- ${l}: ${v}`).join("\n"))).join("\n");
}
function printDoc(){
  const me=(window.EXTRA&&EXTRA.meOf())||{}, adv=[me.name,me.phone,me.email].filter(Boolean).map(h).join(" · "), dt=new Date().toLocaleDateString("cs-CZ");
  const name=val["zak.jmeno"]||"", pr=prodList();
  return `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Podklady k návrhu${name?" – "+h(name):""}</title>
  <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600&family=Inter:wght@400;600&display=swap" rel="stylesheet">
  <style>@page{size:A4;margin:14mm 14mm 16mm}*{box-sizing:border-box}body{font-family:Inter,Arial,sans-serif;color:#1c2b3a;font-size:9.5pt;margin:0}
  .hd{display:flex;align-items:center;justify-content:space-between;border-bottom:.6mm solid #0b4f8f;padding-bottom:3mm;margin-bottom:4mm}
  .hd h1{font-family:'Playfair Display',Georgia,serif;font-weight:600;font-size:19pt;color:#0f2a4a;margin:0}.hd img{height:13mm}
  .meta{color:#5b6b7c;font-size:8.5pt;margin:0 0 4mm}
  h2{font-family:'Playfair Display',Georgia,serif;font-weight:600;font-size:12.5pt;color:#0f2a4a;margin:5mm 0 2mm;break-after:avoid}
  table{width:100%;border-collapse:collapse}td{padding:1.4mm 2mm;border-bottom:.25mm solid #e3e8ee;vertical-align:top}
  td:first-child{width:42%;color:#5b6b7c}td:last-child{font-weight:600;white-space:pre-wrap}tr{break-inside:avoid}
  .ft{margin-top:8mm;font-size:7.5pt;color:#8a97a5;border-top:.25mm solid #e3e8ee;padding-top:2mm}</style></head><body>
  <div class="hd"><h1>Podklady k návrhu</h1><img src="img/partneri/logo_profifp.svg" alt="ProfiFP"></div>
  <p class="meta">${name?`<b>${h(name)}</b> · `:""}${dt}${pr.length?" · "+pr.map(h).join(", "):""}</p>
  ${rows().map(({s,r})=>`<h2>${h(s.t)}</h2><table>${r.map(([l,v])=>`<tr><td>${h(l)}</td><td>${h(v)}</td></tr>`).join("")}</table>`).join("")||"<p>Nic nevyplněno.</p>"}
  <p class="ft">Interní podklad pro přípravu návrhu${adv?" · "+adv:""}. Obsahuje osobní údaje – ukládej jen tam, kam podle pravidel OVB patří.</p></body></html>`;
}
function pdf(){
  if(!filled()){ APP.toast("Nejdřív něco vyplň"); return; }
  let f=document.getElementById("nvPrint"); if(f) f.remove();
  f=document.createElement("iframe"); f.id="nvPrint"; f.title="Tisk"; f.style.cssText="position:fixed;right:0;bottom:0;width:820px;height:600px;border:0;opacity:0;pointer-events:none";
  document.body.appendChild(f);
  f.onload=()=>{ const w=f.contentWindow, d=w.document; let done=false; const go=()=>{ if(done) return; done=true; try{ w.focus(); w.print(); }catch(e){ APP.toast("Tisk se nepodařil: "+e.message); } setTimeout(()=>{ const x=document.getElementById("nvPrint"); if(x) x.remove(); },60000); };
    if(d.fonts&&d.fonts.ready) d.fonts.ready.then(go); setTimeout(go,2500); };
  f.srcdoc=printDoc();
}
function counts(root){ active().forEach(s=>{ const n=s.f.filter(f=>fmt(s,f)).length, e=root.querySelector(`[data-cnt="${s.id}"]`); if(e) e.textContent=n? `· vyplněno ${n} z ${s.f.length}` : ""; }); }
function bind(){
  const v=document.getElementById("view"); fab();
  v.querySelectorAll("[data-np]").forEach(b=>b.onclick=()=>{ const k=b.dataset.np; sel[k]=!sel[k]; const y=window.scrollY; APP.render(); window.scrollTo(0,y); });
  v.querySelectorAll("[data-nf]").forEach(e=>{ const up=()=>{ val[e.dataset.nf]=e.value; counts(v); }; e.addEventListener("input",up); e.addEventListener("change",up); });
  v.querySelectorAll("[data-ny]").forEach(g=>g.querySelectorAll("button").forEach(b=>b.onclick=()=>{ const id=g.dataset.ny, on=val[id]===b.dataset.yv; val[id]=on?"":b.dataset.yv; g.querySelectorAll("button").forEach(x=>x.classList.toggle("on",!on&&x===b)); counts(v); }));
  v.querySelectorAll("[data-nm]").forEach(c=>c.onchange=()=>{ const id=c.dataset.nm; val[id]=[...v.querySelectorAll(`[data-nm="${id}"]:checked`)].map(x=>x.value); counts(v); });
  v.querySelector("#nvWipe").onclick=()=>{ if(!filled() && !Object.values(sel).some(Boolean)) return;
    APP.modal(`<h2>Vymazat formulář?</h2><p class="muted">Všechno vyplněné zmizí. Vrátit to nejde.</p><div class="row" style="gap:8px;justify-content:flex-end;margin-top:12px"><button class="btn" id="nvN">Zpět</button><button class="btn danger" id="nvY">Vymazat</button></div>`, c=>{
      c.querySelector("#nvN").onclick=APP.close;
      c.querySelector("#nvY").onclick=()=>{ APP.close(); wipe(); APP.render(); window.scrollTo(0,0); APP.toast("Vymazáno"); }; }); };
  v.querySelector("#nvCopy").onclick=async()=>{ if(!filled()){ APP.toast("Nejdřív něco vyplň"); return; } try{ await navigator.clipboard.writeText(text()); APP.toast("Zkopírováno – vlož, kam potřebuješ"); }catch(e){ APP.toast("Kopírování se nepovedlo"); } };
  v.querySelector("#nvPdf").onclick=pdf;
  counts(v);
}
window.NAVRH={view, bind, wipe, filled, _text:text, _doc:printDoc};
})();
