/* Verze aplikace a seznam novinek. Při každém vydání: zvýšit VERSION, přidat záznam nahoru do CHANGES a zvýšit CACHE v sw.js. */
(function(){
const CHANGES=[
  {v:"3.20", date:"2026-12-27", items:[
    "Finanční plán vyplňuješ v 8 přehledných krocích. Přibyly splátky závazků ve výdajích, přenos z analýzy, obrázky cílů, rizika podle sebe, doba trvání a frekvence placení produktů, vlastní ikony a poznámky.",
    "PDF finančního plánu: grafy u investic, DPS, DIP a rezervy, porovnání současné a nové pojistky, vlastní pořadí a skrytí stránek. Doporučená rezerva jsou 3 čisté měsíční příjmy domácnosti.",
    "Náhled PDF přímo v aplikaci: před tiskem vidíš jednotlivé stránky. Pár přebývajících řádků se samo vejde na předchozí stranu.",
    "Kalkulačky: nové Porovnání pojistek, renta z DPS a DIP po zvolenou dobu a PDF zvlášť pro DPS a DIP. Zadané údaje jsou v PDF jako přehled a nevyplněné se neukazují.",
    "V PDF pro klienta jsou důvody, proč si produkt sjednat. Můžeš je upravit, odebrat nebo přidat.",
    "Nová stránka Argumenty: důvody a námitky podle oblastí. U role Nábor je nová osnova úvodního rozhovoru.",
    "Podklady k návrhu chtějí jen údaje, které vybrané produkty potřebují. Rodné číslo je tam vždy.",
    "Testovací režim (Nastavení): vyzkoušíš si aplikaci se smyšlenými daty, tvoje kontakty zůstanou beze změny.",
    "Pořadí karet v postranním panelu si nastavíš podle sebe. Stránka i pruhy zůstanou po změně tam, kde jsi skončil."]},
  {v:"3.19", date:"2026-12-26", items:[
    "Naplánovat hovor: ve Volání i na kartě kontaktu vybereš komu, proč a kdy. Důvod napíšeš sám, nebo ťukneš na hotový.",
    "Volání → Naplánované ukazuje všechny termíny s důvodem ve skupinách Dnes a po termínu, Příštích 7 dní a Později.",
    "Po zapsání hovoru se vyřízený termín sám odškrtne. Když člověk nezvedá a nedáš nové datum, zůstane v seznamu.",
    "Jména se v oslovení správně skloňují a vzory zpráv, analýza i finanční plán se přizpůsobí muži nebo ženě podle kontaktu."]},
  {v:"3.18", date:"2026-12-23", items:[
    "Import kontaktů z Excelu (.xlsx) i CSV: Nastavení → Import a záloha → Nahrát kontakty z tabulky. Nezáleží na tom, jak je tabulka uspořádaná, aplikace sloupce sama odhadne a ty je zkontroluješ.",
    "Před uložením uvidíš, kdo je nový a kdo se sloučí s kontaktem, který už máš. Kde si aplikace není jistá, rozhodneš ty. Celý import jde hned po nahrání vrátit zpět.",
    "Nastavení → Pole na kartě: pole si odebereš, přidáš nebo vrátíš. Odebrání údaje u lidí nesmaže, jen je skryje.",
    "Opraveno: při velkém množství kontaktů se data v zařízení nemusela uložit."]},
  {v:"3.17", date:"2026-12-23", items:[
    "Podklady k návrhu → Prázdné otázky: vybereš oblasti a stáhneš prázdný formulář k tisku (PDF přehledný nebo jednoduchý, každá oblast na vlastním listu).",
    "Text pro e-mail / WhatsApp: jen otázky vybraných oblastí, můžeš je upravit a zkopírovat.",
    "Vlastní šablony zpráv: ulož si vlastní text (třeba tykání) a místo {otázky} se doplní otázky. Šablony se ukládají, proto do nich nepiš údaje klienta.",
    "Opraveno: dlouhý kontakt „Zpracoval“ už v PDF nepřesahuje hlavičku a texty jsou čitelné v tmavém režimu."]},
  {v:"3.16", date:"2026-12-22", items:[
    "Nová kalkulačka Bonita (Hypotéka → Bonita): spočítá LTV, DTI, DSTI a rozpočet domácnosti podle pravidel a doporučení ČNB, nejvyšší úvěr v mezích a potřebný příjem.",
    "Kalkulačky mají přehlednější částky: hlavní výsledky velké nahoře, zbytek v řádcích. U DPS a DIP je rozdělené, co platíš, co přidá stát a co vydělá výnos.",
    "Otazník u odborných pojmů a zkratek: po kliknutí vyjede rámeček s vysvětlením. V PDF se nezobrazuje.",
    "Tlačítko Upravit pořadí: karty kalkulaček si seřadíš podle sebe, první se otevírá jako výchozí.",
    "Noví uživatelé mají obecné základní kategorie „Odkud lidi znám“. Tvoje stávající kategorie se nemění."]},
  {v:"3.15", date:"2026-12-22", items:[
    "Nová stránka Podklady k návrhu (v menu i ve Více): zaškrtneš produkty (pojištění, úvěry, investice a penze) a ukážou se jen otázky, které pro návrh potřebuješ zjistit od klienta.",
    "Nic se neukládá: vyplněné údaje drží jen otevřená stránka. Ven je dostaneš přes PDF (barevné nebo jednoduché) nebo tlačítkem Kopírovat.",
    "Výběry ze seznamu s možností „jiné“ a upřesněním, částky u dalších příjmů a výdajů po položkách. Aplikace sama sečte příjmy, výdaje a kolik zbývá.",
    "V PDF je uvedeno, kdo podklady zpracoval (z tvého profilu).",
    "Tlačítko Test předvyplní zvolené oblasti smyšlenými údaji, ať si můžeš formulář a PDF vyzkoušet."]},
  {v:"3.14", date:"2026-12-20", items:[
    "Osobní kódy: každý má svůj vlastní přístupový kód. Společný týmový kód přestal platit, nový kód ti dá tvůj vedoucí.",
    "Další zařízení: na zamykací obrazovce ťukni na „Už aplikaci používám jinde · přihlásit Googlem“. Přístup, nastavení i vzhled se přenesou samy, kód podruhé zadávat nemusíš.",
    "Barevný režim a efekty se teď přenášejí na všechna tvoje zařízení (vlastní obrázek pozadí zůstává jen v zařízení).",
    "Oznámení od vedoucího se zobrazí nahoře na Přehledu, ťuknutím na fajfku ho skryješ.",
    "Zprávy z OVB (příležitosti a akce) teď vidí celý tým, nic se nenastavuje.",
    "Pro vedoucího: Nastavení → Správa týmu (uživatelé, osobní kódy, pozastavení, platnost, poznámky, oznámení pro vybrané lidi)."]},
  {v:"3.13", date:"2026-12-20", items:[
    "Nová karta Z OVB: tržní příležitosti, akce a eventy a novinky z Finreportu. Na GitHubu jsou zašifrované, přečte je jen tvoje aplikace.",
    "Nastavení → Zprávy z OVB: vytvoření klíče a zkopírování veřejného klíče."]},
  {v:"3.12", date:"2026-12-19", items:[
    "Kalkulačka DPS a DIP: volba pravidel podle novely Lepší penzijko (zatím návrh, v Senátu, navržená účinnost 1. 4. 2027) a věk. Do 30 let 40 % z vkladu (max. 680 Kč), děti do 18 let od vkladu 100 Kč, od 30 let beze změny.",
    "Poznámky v kalkulačkách zkrácené, upozornění na nezaručené výnosy jen jednou."]},
  {v:"3.11", date:"2026-12-19", items:[
    "Kalkulačky ve stylu finančního plánu a analýzy: barva podle oblasti, pastelová hlavička s ilustrací, výsledky na kartičkách s velkými čísly.",
    "PDF z kalkulačky pro klienta: A4 ve stylu finančního plánu s logem ProfiFP a tvým kontaktem, podrobné tabulky na další straně.",
    "Posunutý pruh záložek (kalkulačky, kapitoly analýzy) zůstane po přepnutí na stejném místě."]},
  {v:"3.10.1", date:"2026-12-19", items:["Kurzy a novinky při načítání zase ukazují „Načítám…“ místo blikajících pruhů."]},
  {v:"3.10", date:"2026-12-19", items:[
    "Nový moderní vzhled: barevné pozadí s logem OVB, poloprůhledné karty s barevnou linkou podle sekce, modrý panel OVB a plovoucí lišta na mobilu.",
    "Přehled tě zdraví podle denní doby a ukazuje sérii dní v řadě, kdy jsi něco udělal pro OVB (víkend bez aktivity sérii nepřeruší).",
    "Cíle: kroužky místo pruhů, čísla se napočítají a nová karta Odznaky s milníky.",
    "Konfety při splnění měsíčního cíle nebo BJ a při novém klientovi či spolupracovníkovi.",
    "Tlačítko + nabízí Nový kontakt, Úkol a Námitku. Kontakty mají barevné iniciály.",
    "Mobil: potažením řádku doleva úkol odškrtneš, doprava zavoláš. Vibrace při odškrtnutí (jen Android).",
    "Nastavení → Vzhled: vlastní obrázek na pozadí a vypnutí animací, konfet a vibrací (platí pro toto zařízení)."]},
  {v:"3.9", date:"2026-12-18", items:[
    "Nový název OVB Hub a logo OVB jako ikona aplikace.",
    "Jednotné barevné ikony v celé aplikaci. Vlastní ikonu mají i druhy produktů, fáze procesu, cíle a výročí.",
    "Dnes a tento týden: kroužek u úkolu, klepnutím ho odškrtneš jako hotový.",
    "Přidat produkt: instituce jako loga partnerů, vybraná volba zezelená (bez koleček). Loga jsou vidět i v portfoliu.",
    "Pohlaví muž / žena: odhad podle jména, jde změnit v úpravě kontaktu.",
    "Lidé: vícenásobný filtr (fáze, kategorie, zájem, pohlaví) a rychlé rušení filtrů.",
    "Kurzy: EUR a USD podle oficiálního kurzu ČNB, vždy nahoře. Ikona Odpovědnosti opravena."]},
  {v:"3.8", date:"2026-12-08", items:[
    "Námitky: tlačítko +1 počítá, kolikrát jsi námitku slyšel (s kontaktem, nebo bez něj). Řazení podle četnosti a u námitky vidíš, kdo ji namítl.",
    "Námitky jde upravovat, i ty převzaté. Původní znění se dá vrátit.",
    "Na kartě kontaktu je blok Námitky: vybereš námitku ze seznamu nebo vytvoříš novou, započítá se do četnosti."]},
  {v:"3.7", date:"2026-12-05", items:[
    "Analýza u klienta: interaktivní formulář (varianta A jedno zařízení, B dvě obrazovky, C klient vyplní předem), graf života, priority a cíle. Ukládá se ke klientovi.",
    "Analýza: okno pro klienta na druhý monitor, TV nebo do Zoomu a obrazovka pro klienta na druhém zařízení (Nastavení → Obrazovka pro klienta).",
    "Analýza, varianta C: pošleš klientovi odkaz na krátký dotazník (běží pod tvým Google účtem), jeho odpovědi převezmeš do analýzy jedním kliknutím. Nastavení → Dotazník pro klienta.",
    "Plán na dnešek: z cíle BJ a tvých poměrů spočítá, kolik lidí dnes oslovit, aby ses do uzávěrky dostal na cíl.",
    "Cíle za tento měsíc jde vynulovat (a vrátit). Karty kontaktů se nemění.",
    "Týdenní přehled od pátku do neděle.",
    "Proces: úspěšnost přechodu mezi fázemi a ⏳ u lidí, kteří ve fázi stojí moc dlouho.",
    "Připomínka požádat o doporučení 7–21 dní po podpisu, šablony SMS Doporučení a Fixace.",
    "Zapracování nového spolupracovníka: zaškrtávací seznam na kartě.",
    "Hypotéka: konec fixace a připomínka refixace. Mezery v krytí klienta.",
    "Karta Před schůzkou a Domácnost (partner, děti, rodiče, sourozenci).",
    "Nové kalkulačky: Předčasný důchod a Předdůchod."]},
  {v:"3.6", date:"2026-12-04", items:[
    "Na Přehledu je na počítači vpravo nový panel. Na mobilu nebo v užším okně je pod Přehledem.",
    "Kurzy: EUR, USD, bitcoin, zlato a sazba ČNB se změnou. Načítají se samy každou hodinu.",
    "Náměty k oslovení podle ročního období (konec roku a daňové odpočty, Vánoce, nový rok, daňové přiznání, jaro, dovolená, škola, podzimní servis). U každého vidíš, koho se týká, a hotovou SMS ke zkopírování nebo uložení do šablon.",
    "Novinky ze světa financí: titulky z Měšce, Peníze.cz a ekonomických zpráv s odkazem na článek.",
    "Pořadí bloků v panelu upravíš přes Upravit rozložení."]},
  {v:"3.5", date:"2026-12-04", items:[
    "Profil poradce: při prvním spuštění a v Nastavení → Můj profil vyplníš jméno, příjmení, telefon a e-mail. Propíšou se do finančního plánu a šablon zpráv.",
    "Přehled si uspořádáš sám (Upravit rozložení): bloky posuneš nebo skryješ. Odkazy a Dnes a tento týden jsou nově nahoře.",
    "Odkazy mají loga. U každého odkazu můžeš nahrát vlastní logo, pak se ukáže logo a pod ním název.",
    "Cíle měsíce: místo Nových kontaktů a Sjednaných produktů je Osloven znovu.",
    "Doporučení: na kartě vidíš, kdo ho doporučil (vybereš i změníš přímo tam) a koho doporučil on, včetně propojení existujícího kontaktu. Počítá se, kolik z nich je klientů a spolupracovníků.",
    "Zájem (CHCE / ZATÍM NE / NECHCE) se nastavuje zvlášť pro klienta a pro nábor.",
    "Proces: sloupec Kontakt je rozdělený na Neoslovené a na lidi, které už jsi oslovil v druhé roli (štítek ukáže jejich fázi).",
    "Pole Odkud ho znám je skryté, uložené údaje zůstávají."]},
  {v:"3.4", date:"2026-12-03", items:[
    "Hypotéka + investice: po splacení hypotéky se dál investuje jen částka navíc. Uvolněná splátka se nikam neinvestuje, jen se ukáže jako ušetřené peníze."]},
  {v:"3.3", date:"2026-12-03", items:[
    "Hypotéka má tři podkarty. Rozjetá hypotéka: kolik zbývá dluh, kdy ho splatíš, splátka po refixaci a co udělá mimořádná splátka (kratší doba, nebo nižší splátka).",
    "Hypotéka + investice porovná tři cesty se stejnou měsíční částkou: mimořádné splátky, investovat a splatit hypotéku najednou, nebo investovat a splácet dál. Ukáže, kdy bude hypotéka splacená, kolik zaplatíš na úrocích a kolik budeš mít na konci."]},
  {v:"3.2", date:"2026-12-03", items:[
    "Kalkulačky počítají stejně jako Excel Investiční kalkulačka: vstupní poplatek (placená částka ÷ (1 + poplatek)), vklad na začátku měsíce, periodicita, jednorázový vklad s vlastním poplatkem, DIP s vrácenou daní, období bez vkladů a pravidelné výběry.",
    "Grafy mají osu s roky a hodnotami a pod nimi je tabulka po letech: vloženo, výnos a hodnota. Každou kalkulačku uložíš do PDF.",
    "Důchodová mezera, Kolik spořit na cíl a DPS a DIP: nové pole Kolik mám naspořeno. DPS a DIP ukazuje i vrácenou daň celkem a období bez vkladů.",
    "Státní důchod vysvětluje dobu pojištění a ukazuje, s kolika roky počítá. Hypotéka ukazuje úroky po letech a proč jsou tak vysoké.",
    "Kalkulačka stavebního spoření je pryč.",
    "Finanční plán počítá produkty stejnými vzorci jako kalkulačky a má pole Vstupní poplatek.",
    "Dokumenty: každý si může nahrát vlastní soubory (uloží se na jeho Google Disk) a skrýt společné dokumenty, které nepoužívá. Kategorie Poradek se jmenuje Poradenství.",
    "Partneři: typ společnosti, skupina a web, úprava popisu, vlastní poznámky a přidávání vlastních dokumentů."]},
  {v:"3.1", date:"2026-12-02", items:[
    "Přihlášení Google se obnoví samo při běžném ťuknutí ještě před vypršením, takže výzva „ťukni kamkoli“ se objeví jen výjimečně.",
    "Nová karta Námitky: tvoje odpovědi z podkladů, doplněné návrhy, co se za námitkou skrývá a otázka zpět. Můžeš přidat vlastní.",
    "Nová karta Kalkulačky: investice, kolik spořit na cíl, důchodová mezera, DPS a DIP, státní a invalidní důchod, nemocenská, nezaměstnanost, hypotéka a stavební spoření (parametry 2026).",
    "Nová karta Dokumenty: podklady ke schůzkám podle typu schůzky, s náhledem a stažením.",
    "Nová karta Partneři: loga, informace a dokumenty jednotlivých partnerů.",
    "Aplikace je jen pro schválené členy týmu: při prvním spuštění na zařízení se zadá přístupový kód. Dokumenty, partnerské materiály a námitky jsou zašifrované."]},
  {v:"3.0", date:"2026-12-01", items:[
    "Nový generátor finančního plánu v designu ProfiFP: titulka, cíle, rozpočtový domeček, graf života, zajištění, dlouhodobá péče, důchod (základ i varianta Plus), plán v čase se šipkami, stránky partnerů a shrnutí.",
    "Údaje vyplníš na jedné stránce po sekcích. Stránky se zobrazí podle toho, co je vyplněné.",
    "Odhad státního důchodu pro každého dospělého podle vzorce ČSSZ (parametry 2026), s výchovným.",
    "Stránky partnerů se přidají samy podle produktů, s parametry klienta. Ručně je můžeš přidat nebo skrýt.",
    "Export do PDF: čísla smluv a QR platbu zadáš až při exportu. Nikam se neukládají.",
    "Starší plány se po otevření převedou do nového tvaru."]},
  {v:"2.3", date:"2026-11-30", items:[
    "Finanční plán u každého kontaktu: rozpočtový domeček, cíle a spoření s výpočtem naspořené částky a renty, zajištění příjmů, důchod, časová osa a doporučení. Export do PDF.",
    "Přehled: „Koho dnes oslovit“ – slíbené kontakty, narozeniny a svátky, výročí, servis a lidé dlouho bez kontaktu, s tlačítky Zavolat, Zpráva a E-mail.",
    "Šablony zpráv pro SMS, WhatsApp a e-mail: doporučené i vlastní, s podpisem. Upravíš je v Nastavení.",
    "Doporučení: kdo ti koho doporučil, kolik lidí ti kdo předal a kolik z nich je klientů.",
    "Výroční servis: aplikace hlídá rok od podpisu nebo posledního servisu.",
    "Cíle: úspěšnost (oslovení → analýza → produkt) a výpočet, kolik lidí oslovit na cíl BJ.",
    "Automatická týdenní záloha na Google Disk s možností obnovy."]},
  {v:"2.2", date:"2026-11-29", items:[
    "Proces na počítači: nástěnka se vejde na výšku okna, každý sloupec se posouvá zvlášť a posuvník do stran je nahoře i dole, se šipkami ◀ ▶. Při přetahování karty k okraji se nástěnka sama posune.",
    "Historie verzí ukazuje poslední 3 verze, starší rozbalíš tlačítkem Více."]},
  {v:"2.1.1", date:"2026-11-29", items:[
    "Oprava mizení fází procesu: aktualizace aplikace na jiném zařízení už nepřepíše tvoje fáze na Disku.",
    "Fáze se mezi zařízeními slučují, žádná fáze, ve které někdo je, se už neztratí. Aplikace si pamatuje názvy všech fází a lidi k nim vždy přiřadí zpět.",
    "Obnova fází ze starších verzí na Disku teď nic stávajícího nemaže, jen chybějící fáze vrátí na původní místo."]},
  {v:"2.1", date:"2026-11-29", items:[
    "Myšlenková mapa (Lidé → Myšlenková mapa): větve jsou kategorie, odkud lidi znáš, a v nich tvoje kontakty. Nová jména připíšeš přímo do větve a založí se v databázi.",
    "U každé větve nápovědy, na koho si vzpomenout. Přidáš i novou větev.",
    "Na mobilu přehlednější spodní menu: Přehled, Lidé, Proces, Volání a Více (Cíle, Myšlenková mapa, Návod, Nastavení)."]},
  {v:"2.0", date:"2026-11-29", items:[
    "Hovor po rozkliknutí ukáže náhled se vším, co jsi zapsal (výsledek, poznámka, schůzka), a tlačítko Upravit. Upravit jde i domluvená schůzka.",
    "Přehled: počet dní do uzávěrky (úterý), BJ v aktuálním měsíci a kolik zbývá do cíle. Cíl BJ nastavíš v Nastavení → Měsíční cíle.",
    "Přehled: dnešní svátek a seznam narozenin a svátků tvých kontaktů na 14 dní dopředu.",
    "U kontaktu nové pole Datum narození. Svátek se dopočítá podle jména.",
    "Volitelně zápis narozenin a svátků do vybraného Google Kalendáře (Nastavení → Narozeniny a svátky v Google Kalendáři). Dá se vypnout."]},
  {v:"1.9", date:"2026-11-29", items:[
    "Nová sekce Volání (call time): seznam lidí k zavolání, po hovoru se sám otevře zápis (výsledek, poznámka, domluvená schůzka, další kontakt) a historie hovorů u každého kontaktu.",
    "Nová fáze „Osloven znovu“ v obou procesech. Do cílů se nepočítá.",
    "Portfolio: počet BJ u produktu a součet BJ za aktivní produkty. Produkt můžeš označit jako vypovězený nebo zrušený, pak se nepočítá do BJ ani do výročí.",
    "Cíle: počítá se jen posun fáze dopředu a každý cíl u člověka nejvýš jednou za měsíc (i když je v klientech i v náboru). Dva produkty ve stejný den se už počítají oba.",
    "Historie: větší pole pro poznámku.",
    "Oprava: na mobilu už při psaní nemizí klávesnice (aplikace počká se synchronizací, než dopíšeš)."]},
  {v:"1.8", date:"2026-11-29", items:[
    "Odkaz na Zásady ochrany soukromí najdeš v Nastavení, v Návodu a na obrazovce PINu."]},
  {v:"1.7", date:"2026-11-28", items:[
    "Odemykání otiskem prstu nebo obličejem (Touch ID, Face ID, Windows Hello, Android). Zapneš v Nastavení → Zabezpečení, na každém zařízení zvlášť.",
    "Návod má obrázky jednotlivých obrazovek.",
    "Seznam Lidé na mobilu: jména už se nezužují, štítky jsou pod jménem."]},
  {v:"1.6", date:"2026-11-28", items:[
    "Nový návod v menu (Návod): jak aplikaci používat krok za krokem.",
    "Na Přehledu vidíš číslo verze. Po aktualizaci se ukáže, co je nového."]},
  {v:"1.5", date:"2026-11-28", items:[
    "V Nastavení si vybereš, do kterého seznamu v Google Tasks se zapisují připomínky (např. „OVB“). Stávající úkoly se do něj přesunou samy."]},
  {v:"1.4", date:"2026-11-28", items:[
    "Oprava: nové zařízení už nepřepíše fáze procesu.",
    "Lidé bez platné fáze jsou ve sloupci „⚠ Bez fáze“ a aplikace umí fáze obnovit ze starší verze na Disku."]},
  {v:"1.3", date:"2026-11-28", items:[
    "Rychlé přidání: „Víc polí…“ už nesmaže vyplněné údaje.",
    "Spolehlivější spuštění bez internetu.",
    "Volitelné šifrování souboru na Google Disku vlastním heslem."]},
  {v:"1.2", date:"2026-11-28", items:["Volba světlého / tmavého vzhledu (výchozí světlý)."]},
  {v:"1.1", date:"2026-11-28", items:["Data na Google Disku a synchronizace mezi zařízeními.","Připomínky v Google Tasks (vidíš je i v Google Kalendáři)."]},
  {v:"1.0", date:"2026-11-28", items:["První verze: lidé, proces klientů a náboru, cíle, portfolio produktů, typologie osobnosti, import z Excelu, PIN."]}
];
const cmp=(a,b)=>{ const x=a.split(".").map(Number), y=b.split(".").map(Number); for(let i=0;i<Math.max(x.length,y.length);i++){ const d=(x[i]||0)-(y[i]||0); if(d) return d; } return 0; };
window.VER={ VERSION:CHANGES[0].v, DATE:CHANGES[0].date, CHANGES, newerThan:v=>v? CHANGES.filter(c=>cmp(c.v,v)>0) : CHANGES.slice(0,1) };
})();
