/* Návod k aplikaci (stránka #/navod) */
(function(){
const F=(img,cap,wide)=>`<figure class="${wide?"wide":""}"><a href="img/navod/${img}.webp" target="_blank" rel="noopener"><img src="img/navod/${img}.webp" alt="${cap}" loading="lazy"></a><figcaption>${cap}</figcaption></figure>`;
const S=(id,title,body)=>`<details class="sec" id="g_${id}"><summary>${title}</summary><div class="in guide">${body}</div></details>`;
function navod(){
  return `<h1>Návod</h1>
  <p class="muted">Jak aplikaci používat. Klikni na téma, které tě zajímá. Verze ${VER.VERSION} · <a href="#" id="gChanges">co je nového</a></p>
  ${S("start","1. První spuštění a PIN",`<ol>
    <li>Otevři aplikaci a zvol si <b>PIN</b> (4–8 číslic). Data v zařízení jsou jím zašifrovaná. <b>PIN si zapamatuj</b>, bez něj se k datům v zařízení nedostaneš (z Google Disku je ale obnovíš).</li>
    <li>V <b>Nastavení → Synchronizace a přihlášení</b> se přihlas Google účtem. Data se pak uloží na tvůj Google Disk a budou na všech zařízeních.</li>
    <li>Na každém dalším zařízení (mobil, iPad, Mac) otevři stejný odkaz, zvol PIN a přihlas se stejným Google účtem.</li>
    <li>Instalace jako aplikace: v Chromu/Edge ikonka „Nainstalovat“ v adresním řádku. Na iPhonu/iPadu v Safari <b>Sdílet → Přidat na plochu</b>. Na Androidu v Chromu menu ⋮ → <b>Přidat na plochu</b>. Pak otevírej vždy ikonu z plochy.</li>
    <li>Aplikace se sama zamkne po pár minutách v pozadí (nastavíš v Nastavení → Zabezpečení).</li>
    <li><b>Otisk prstu / obličej</b>: v Nastavení → Zabezpečení → „Odemykání otiskem prstu / obličejem“ → Zapnout, zadej PIN a přilož prst (Touch ID, Face ID, Windows Hello, otisk na Androidu). Zapíná se na každém zařízení zvlášť. PIN funguje dál jako záloha.</li></ol>
    ${F("pin","Zadání PINu při spuštění")}`)}
  ${S("import","2. Import kontaktů z Excelu",`<ol>
    <li>V <b>Nastavení → Import a záloha</b> klikni na <b>Nahrát kontakty z tabulky</b> a vyber Excel (.xlsx) nebo CSV. Starý formát .xls nejdřív v Excelu ulož jako .xlsx.</li>
    <li><b>Sloupce:</b> aplikace odhadne, kde je jméno, telefon, e-mail a další údaje. Co neodpovídá, přepni. Ze sloupce, který nezná, udělá nové pole na kartě. Prázdné sloupce vynechá.</li>
    <li><b>Kontrola:</b> uvidíš, kdo je nový a kdo se sloučí s kontaktem, který už máš. Kde si aplikace není jistá, rozhodneš ty.</li>
    <li>Fáze se nastaví podle tabulky (třeba „analýza proběhla: ano“). Kde údaj chybí, začne člověk ve fázi Kontakt.</li>
    <li>Hned po nahrání jde celý import vrátit zpět. Stačí ho udělat na jednom zařízení.</li></ol>
    <p>Pole, která nechceš, odebereš v <b>Nastavení → Pole na kartě</b>. Údaje se tím nesmažou a pole jde kdykoliv vrátit.</p>`)}
  ${S("prehled","3. Přehled – denní start",`<ul>
    <li><b>Hledání</b> nahoře najde jméno, telefon, firmu i poznámku.</li>
    <li><b>Odkazy</b> na OVB portál, ProfiPlan, rezervaci kanceláře atd. Upravíš je přes „upravit“. U odkazu můžeš přes ${ic("image")} nahrát logo, pak se ukáže logo a pod ním název.</li>
    <li><b>Dnes a tento týden</b>: koho máš kontaktovat. <b>Výročí</b>: blížící se výročí smluv.</li>
    <li><b>Cíle měsíce</b> a <b>trychtýře</b> klientů a náboru. Kliknutím na fázi se dostaneš do Procesu.</li>
    <li><b>Dnes a tento týden</b>: kroužek vlevo u člověka úkol odškrtne jako hotový (zapíše se do historie).</li>
    <li><b>Upravit rozložení</b> (na Přehledu): bloky posuneš šipkami nahoru a dolů nebo skryješ. Platí to i pro panel vpravo.</li>
    <li><b>Panel vpravo</b> (na mobilu pod Přehledem): <b>Kurzy</b> (EUR, USD, bitcoin, zlato, sazba ČNB), <b>Náměty k oslovení</b> podle ročního období s hotovou SMS a <b>Novinky</b> ze světa financí. Tlačítko ${ic("refresh")} načte kurzy znovu.</li>
    <li>Tlačítko <b>+</b> vpravo dole kdykoli rychle přidá nový kontakt. „Víc polí…“ otevře celý formulář.</li></ul>
    ${F("prehled_pc","Přehled na počítači: odkazy, koho kontaktovat, cíle měsíce",true)}
    ${F("prehled2","Přehled na mobilu: Dnes a tento týden, blížící se výročí")}
    ${F("pridat","Rychlé přidání kontaktu přes tlačítko +")}`)}
  ${S("dnes","Koho dnes oslovit",`<ul>
    <li>Na Přehledu je seznam lidí, kterým se máš dnes ozvat. Aplikace ho sestaví sama z: <b>slíbených kontaktů</b> (Další kontakt dnes nebo po termínu), <b>narozenin a svátků</b> (dnes a zítra), <b>výročí smluv</b> (do 14 dní), <b>výročního servisu</b> a lidí, se kterými jsi <b>dlouho nemluvil</b> (výchozí 90 dní, max. 5 denně).</li>
    <li>${ic("phone")} zavolá (po hovoru se otevře zápis), ${ic("message")} otevře SMS nebo WhatsApp s vhodnou šablonou, ${ic("mail")} e-mail. ${ic("check")} položku pro dnešek schová.</li>
    <li>Počet dní „bez kontaktu“, kolik lidí denně a po kolika měsících servis nastavíš v Nastavení → Koho dnes oslovit a servis.</li></ul>`)}
  ${S("sablony","Zprávy a šablony (SMS, WhatsApp, e-mail)",`<ul>
    <li>Na kartě člověka klikni <b>${ic("message")} SMS / WhatsApp</b> nebo <b>${ic("mail")} E-mail</b>. Vybereš šablonu, text můžeš upravit a odeslat. Do historie se zapíše, co jsi poslal.</li>
    <li>Šablony upravíš v <b>Nastavení → Šablony zpráv</b>: změnit, smazat, přidat vlastní. „Doplnit doporučené“ vrátí výchozí šablony.</li>
    <li>V textu fungují proměnné {jmeno}, {osloveni}, {prijmeni}, {cele_jmeno}, {moje_jmeno}, {muj_telefon}, {muj_email}. Své jméno, telefon a e-mail vyplň v <b>Nastavení → Můj profil</b>. Propíšou se i do finančního plánu.</li>
    <li>Jméno se v oslovení doplní v 5. pádě (Ahoj Terezo, Dobrý den, pane Nováku) a text se přizpůsobí muži nebo ženě podle pole <b>Pohlaví</b> na kartě kontaktu. Když ho nevyplníš, aplikace ho odhadne ze jména. U neobvyklých jmen text před odesláním zkontroluj.</li></ul>`)}
  ${S("doporuceni","Doporučení a výroční servis",`<ul>
    <li>Na kartě člověka v sekci <b>Doporučení</b> klikni „+ Přidat doporučený kontakt“. Nový kontakt se rovnou propojí s tím, kdo ti ho doporučil. Existující kontakt propojíš přes „+ Propojit existující kontakt“. U „Doporučil ho“ vybereš nebo změníš, kdo doporučil jeho.</li>
    <li>U každého vidíš, kolik lidí ti doporučil a kolik z nich je klientů a spolupracovníků (poslední fáze procesu, u klienta stačí i produkt sjednaný tebou).</li>
    <li><b>Výroční servis</b>: u klienta se sjednaným produktem aplikace hlídá rok od podpisu (nebo od posledního servisu). Po schůzce klikni „Servisní schůzka proběhla dnes“.</li></ul>`)}
  ${S("argumenty","Argumenty a osnova ÚR",`<ul>
    <li>V <b>Argumentech</b> máš ke každé oblasti (životní pojištění, DPS, hypotéka…) důvody i námitky pohromadě. Můžeš je upravit, odebrat a přidat vlastní.</li>
    <li>Zaškrtnuté důvody se tisknou do PDF kalkulaček a finančního plánu. Námitky vidíš jen ty, a to i pod kalkulačkou a u produktu ve finančním plánu.</li>
    <li>Námitku připojíš k oblasti tlačítkem „Připojit existující“ nebo při její úpravě v části Oblasti. Jedna námitka může být u víc oblastí.</li>
    <li><b>Proč já</b>: důvody pro klienta, ukážou se v okně Před schůzkou. <b>Proč se mnou spolupracovat</b>: důvody pro zájemce o spolupráci, ukážou se v osnově ÚR.</li>
    <li><b>Osnova ÚR</b>: u kontaktu s rolí Nábor klikni „Osnova ÚR“. Odškrtáváš body, píšeš odpovědi a dojem, nakonec další krok a termín. „Dokončit ÚR“ zapíše vše do historie a ukáže přehled schůzky. Z karty kontaktu se pak otevírá přehled, změny uděláš tlačítkem Upravit. Šablonu upravíš v Argumenty → Osnova ÚR.</li></ul>`)}
  ${S("namitky","Námitky",`<ul>
    <li>V menu <b>Námitky</b> (na mobilu Více → Námitky) najdeš odpovědi rozdělené podle situace: pozvání na analýzu, na spolupráci, doporučení, na schůzce a servis.</li>
    <li>Štítek <b>z tvých podkladů</b> jsou tvoje odpovědi, <b>návrh</b> jsou doplněné. Nahoře je 6 kroků, jak s námitkou pracovat.</li>
    <li><b>+ Vlastní námitka</b> přidá tvoji. Námitky, které nepoužíváš, můžeš skrýt. <b>Upravit</b> jde každá námitka, u převzatých vrátíš <b>Původní znění</b>.</li>
    <li><b>+1</b> u námitky započítá, že ji někdo řekl: vybereš kontakt, nebo uložíš bez kontaktu. Číslo ukazuje, kolikrát jsi ji slyšel, v rozkliknuté námitce vidíš, kdo ji namítl. <b>Řadit podle četnosti</b> dá nejčastější nahoru.</li>
    <li>Na kartě kontaktu je blok <b>Námitky</b>: + Přidat námitku vybere ze seznamu nebo vytvoří novou a započítá se do četnosti.</li></ul>`)}
  ${S("analyza","Analýza u klienta",`<ul>
    <li>Na kartě klienta klikni na <b>${ic("clipboard")} Analýza</b>. Vše se ukládá ke klientovi, příště pokračuješ, kde jsi skončil.</li>
    <li><b>A · Obojí v jednom</b>: jedno zařízení, přepínač <b>Klient / Poradce</b>. Klient vidí jen obrázky, ty i tahák a poznámky.</li>
    <li><b>B · Rozdělené obrazovky</b>: <b>${ic("monitor")} Okno pro klienta</b> otevře druhé okno, přetáhni ho na monitor nebo TV, nebo ho sdílej přes Zoom (povol vyskakovací okna). <b>${ic("smartphone")} Druhé zařízení</b>: na tabletu nebo druhém PC otevři aplikaci → Nastavení → <b>Obrazovka pro klienta</b>. Jde to přes tvůj Google Disk, obnovuje se asi po 2 s.</li>
    <li><b>C · Klient vyplní předem</b>: jednou si nastav skript (Nastavení → <b>Dotazník pro klienta</b>, asi 5 minut). Pak v analýze vytvoříš odkaz, pošleš ho SMS a odpovědi převezmeš jedním klepnutím. Předvyplněná pole jsou oranžová, ať víš, co si ověřit.</li>
    <li>Tvoje jméno ve formuláři se bere z Nastavení → Můj profil.</li></ul>`)}
  ${S("rust","Plán, uvízlí lidé, domácnost a další pomocníci",`<ul>
    <li><b>Plán na dnešek</b> (Přehled a Cíle): ze zbývajících BJ do uzávěrky a tvých poměrů (oslovení → analýzy → pořadka → klienti) spočítá, kolik lidí dnes oslovit. Poměry upravíš v Nastavení → Měsíční cíle. Po 30 osloveních za 6 měsíců se použijí tvoje skutečné.</li>
    <li><b>Týdenní přehled</b> se ukáže od pátku do neděle: co se povedlo a kdo čeká.</li>
    <li><b>Vynulovat cíle</b> (Cíle): vynuluje počty za tento měsíc, karty kontaktů se nemění. Jde to vrátit.</li>
    <li><b>Proces</b>: v hlavičce sloupce je úspěšnost přechodu, ${ic("hourglass")} označí lidi, kteří ve fázi stojí déle než 14 dní (změníš v Nastavení).</li>
    <li><b>Doporučení</b>: 7–21 dní po podpisu ti aplikace připomene požádat klienta o doporučení (šablona SMS je připravená).</li>
    <li><b>Zapracování</b> nového spolupracovníka: zaškrtávací seznam na jeho kartě, kroky upravíš v Nastavení.</li>
    <li><b>Hypotéka</b>: vyplň konec fixace, aplikace ti včas připomene refixaci. <b>Mezery v krytí</b> ukážou, co klientovi chybí.</li>
    <li><b>${ic("note")} Před schůzkou</b> na kartě: vše důležité o člověku na jednom místě. <b>Domácnost</b>: propoj partnera, děti, rodiče.</li></ul>`)}
  ${S("navrh","Podklady k návrhu",`<ul>
    <li>V menu <b>Podklady k návrhu</b> (na mobilu Více) zaškrtneš produkty a ukážou se jen otázky, které pro návrh potřebuješ zjistit.</li>
    <li>Společný základ se zkrátí podle výběru: třeba u auta, cestovního pojištění, nemovitosti nebo odpovědnosti se na příjem a rodinu neptá. Celý ho ukážeš přes <b>Zobrazit celý společný základ</b>. Co je skryté, do PDF ani textu nejde.</li>
    <li><b>Nic se neukládá.</b> Údaje drží jen otevřená stránka, po zavření aplikace nebo <b>Vymazat</b> zmizí. Ven je dostaneš přes <b>PDF</b> (barevné nebo jednoduché) nebo <b>Kopírovat</b>.</li>
    <li>U příjmů a výdajů doplníš částky a aplikace sama spočítá, kolik klientovi zbývá. Tlačítko <b>Test</b> vyplní smyšlené údaje na vyzkoušení.</li>
    <li><b>Prázdné otázky</b>: vybereš oblasti a stáhneš prázdný formulář k tisku, nebo si otázky zkopíruješ jako text do e-mailu či WhatsAppu. Vlastní šablony zprávy si uložíš tlačítkem <b>Uložit jako šablonu</b>, místo <b>{otázky}</b> se doplní otázky.</li></ul>`)}
  ${S("kalkulacky","Kalkulačky",`<ul>
    <li>V menu <b>Kalkulačky</b> vyber výpočet nahoře. Výsledek se mění hned při psaní a čísla si aplikace pamatuje.</li>
    <li>U DPS a DIP si pod tlačítkem PDF zvolíš, jestli chceš společné PDF, jen DPS, nebo jen DIP.</li>
    <li>Pod výpočtem jsou <b>Důvody do PDF a námitky</b>. Zaškrtnuté se vytisknou. Text přepíšeš v řádku, důvod odebereš křížkem a vlastní přidáš dole. Seznam platí i pro finanční plán.</li>
    <li><b>PDF pro klienta</b> nejdřív ukáže stránky tak, jak se vytisknou. Když sedí, dej <b>Uložit jako PDF</b>. Stejný náhled mají i Podklady k návrhu.</li>
    <li><b>Porovnání pojistek</b>: opiš částky ze staré a nové smlouvy, uvidíš rozdíl u každého rizika i v platbě. Poznámky a zvýraznění výhodnější částky se tisknou do PDF.</li>
    <li>U <b>DPS a DIP</b> zadej, kolik let se má naspořené vyplácet, a kalkulačka spočítá měsíční rentu.</li>
    <li>Tlačítkem <b>Upravit pořadí</b> si karty kalkulaček seřadíš podle sebe. První karta se pak otevírá jako výchozí.</li>
    <li><b>Otazník</b> u pojmu ukáže krátké vysvětlení.</li>
    <li>Investice, cíl, důchodová mezera a DPS/DIP počítají stejně jako Excel Investiční kalkulačka (poplatek, vklad na začátku měsíce). Graf má osu s roky, pod ním je tabulka po letech.</li>
    <li>Hypotéka má podkarty: <b>Bonita</b> (jestli úvěr vyhoví pravidlům a doporučením ČNB), <b>Rozjetá hypotéka</b> (kolik zbývá, kdy splatíš, refixace, mimořádná splátka) a <b>Hypotéka + investice</b> (mimořádné splátky proti investování).</li>
    <li><b>${ic("download")} PDF</b> u každé kalkulačky otevře tisk. Zvol <b>Uložit jako PDF</b> a pošli výpočet klientovi.</li>
    <li>Dávky (nemocenská, nezaměstnanost, důchod) mají parametry pro rok 2026 a každý rok v lednu se aktualizují. Výsledky jsou orientační.</li></ul>`)}
  ${S("dokumenty","Dokumenty, Partneři a přístupový kód",`<ul>
    <li>Při prvním spuštění aplikace chce tvůj <b>osobní přístupový kód</b>. Dá ti ho vedoucí. Zadáváš ho jen jednou, pak už jen PIN.</li>
    <li>Na <b>dalším zařízení</b> kód zadávat nemusíš: ťukni na „Už aplikaci používám jinde · přihlásit Googlem“ a přihlas se stejným Google účtem. Přenese se přístup, nastavení i vzhled. Když máš zapnuté šifrování dat na Disku, aplikace se zeptá na šifrovací heslo.</li>
    <li>V menu <b>Dokumenty</b> jsou podklady ke schůzkám podle typu schůzky. Klikni pro náhled, ${ic("download")} stáhne originál (Word, PowerPoint, PDF).</li>
    <li>V menu <b>Partneři</b> jsou loga, informace o společnostech a jejich dokumenty (produktové listy, podmínky, školení).</li>
    <li><b>+ Přidat dokument</b> nahraje tvůj soubor na tvůj Google Disk (složka aplikace / Dokumenty), nebo uloží odkaz. Vidíš ho jen ty, na všech svých zařízeních. Jde to i u partnera.</li>
    <li>Společný dokument, který nepotřebuješ, skryješ křížkem ${ic("x")}. Vrátíš ho přes <b>Zobrazit skryté</b> dole.</li>
    <li>U partnera <b>${ic("pencil")} Upravit popis</b> změní informace o společnosti a přidá tvoje poznámky (jen u tebe).</li></ul>`)}
  ${S("plan","Finanční plán (export do PDF)",`<ol>
    <li>Na kartě člověka klikni <b>${ic("chart")} Finanční plán</b> → Nový plán.</li>
    <li>U každého produktu vybereš <b>důvody pro klienta</b> a můžeš přidat i takové, které platí jen v tomto plánu.</li>
    <li>Plán vyplňuješ <b>po krocích</b>: Základ, Domácnost, Rozpočet (výdaje, peníze, které klient má dnes, a závazky), Cíle, Zajištění, Důchod, Produkty a Shrnutí. Mezi kroky přeskočíš v pruhu nahoře v libovolném pořadí, vyplněný krok má fajfku. Nad kroky vidíš průběžně příjem, výdaje, kolik jde do plánu a kolik zbývá.</li>
    <li>Má klient vyplněnou analýzu? Nahoře v plánu klikni na <b>Přenést z analýzy</b> a vyber, co se má do plánu dostat. Co už v plánu máš jinak, se přepíše, jen když to zaškrtneš. Po úpravě analýzy můžeš přenos zopakovat.</li>
    <li>Splátky u závazků se do výdajů započítají samy, do bydlení je už nepiš.</li>
    <li>Cíle a produkty jsou karty: kliknutím se rozbalí k úpravě. Kliknutím na obrázek cíle vybereš jinou ikonu nebo nahraješ vlastní obrázek, ukáže se i v PDF. Prázdné části se v plánu nezobrazí.</li>
    <li>U každého dospělého s hrubou mzdou se hned spočítá <b>odhad státního důchodu</b> podle vzorce ČSSZ. Parametry platí pro rok 2026 a každý rok v lednu se aktualizují s novou verzí aplikace.</li>
    <li>U produktu vyber <b>partnera</b>. Jeho stránka s parametry klienta se do plánu přidá sama. V kroku Shrnutí ji můžeš skrýt nebo přidat jiného partnera. Strategii vybereš ze seznamu, volba „nezobrazovat“ ji v PDF vynechá.</li>
    <li>V kroku Zajištění rizika <b>přidáš, odebereš a seřadíš</b>. Má klient pojistku už teď? Rozbal <b>Současná pojistka pro porovnání</b> a opiš částky: v plánu přibude stránka Dnes a Doporučeno. Když nic nevyplníš, porovnání se neukáže.</li>
    <li>U trvalých následků vybereš <b>progresi</b> 5× nebo 10×. V porovnání se počítá s nejvyšším plněním. Ke každému riziku můžeš připsat poznámku a výhodnější částku nechat zvýraznit.</li>
    <li>Doporučená <b>rezerva</b> jsou 3 čisté měsíční příjmy domácnosti.</li>
    <li>U produktu vybereš <b>frekvenci placení</b>. Do měsíčních výdajů a součtů se počítá jen to, co se platí měsíčně. Ostatní platby jsou v plánu uvedené zvlášť.</li>
    <li>V části <b>Časová osa v PDF</b> nastavíš u produktu text na šipce, poznámku vpravo a vlastní obrázek.</li>
    <li>U DPS a DIP plán ukáže i <b>měsíční rentu</b>. Počet let změníš u produktu, nula ji skryje.</li>
    <li><b>Pořadí stránek</b> změníš v kroku Shrnutí nebo přímo v okně Export do PDF. Odškrtnutá stránka se nevytiskne.</li>
    <li><b>${ic("eye")} Náhled</b> ukáže hotový plán. <b>${ic("download")} Export do PDF</b> se zeptá na čísla smluv a platební údaje pro QR platbu. Ty se <b>nikam neukládají</b>, po zavření okna zmizí.</li>
    <li>V okně tisku zvol <b>Uložit jako PDF</b> (velikost A4, okraje žádné, zapnutá grafika pozadí). Na iPhonu použij <b>${ic("external")} Otevřít samostatně</b>, pak Sdílet → Tisk → Uložit do Souborů.</li>
    <li>Plán můžeš duplikovat (varianta A/B). Výpočty jsou orientační, výnosy investic nejsou zaručené.</li></ol>`)}
  ${S("lide","4. Lidé a karta člověka",`<ul>
    <li>V záložce <b>Lidé</b> přepínáš Klienti / Nábor / Všichni a filtruješ podle fáze, kategorie, zájmu a pohlaví. V každém filtru můžeš zaškrtnout víc možností, aktivní filtry zrušíš křížkem nad seznamem. Štítky „K:“ = fáze klienta, „N:“ = fáze náboru.</li>
    <li>Jeden člověk může být zároveň potenciální klient i spolupracovník. Na kartě má obě fáze a <b>zájem zvlášť</b> pro klienta a pro nábor.</li>
    <li>Karta má záložky <b>Přehled</b> (údaje, fáze, další kontakt), <b>Portfolio</b>, <b>Osobnost</b> a <b>Historie</b>.</li>
    <li><b>Další kontakt</b>: klikni „Zítra / Za týden…“, napiš co (např. „zavolat“) a ulož. Úkol se zapíše i do Google Tasks a uvidíš ho v Google Kalendáři. Když je hotovo, klikni <b>${ic("check")} Hotovo</b> a úkol se odškrtne i v Google.</li>
    <li>Do <b>Historie</b> si zapisuj, co jste řešili. Změny fáze se zapisují samy.</li></ul>
    ${F("lide","Seznam lidí s filtry")}
    ${F("osoba","Karta člověka: zavolat, WhatsApp, SMS, údaje a další kontakt")}`)}
  ${S("volani","Volání (call time)",`<ol>
    <li>V menu otevři <b>Volání</b>. Nahoře vidíš dnešní hovory, kolik se dovolalo, domluvené schůzky a minuty na telefonu.</li>
    <li>Vyber seznam: <b>Naplánované</b> (dnes a po termínu, příštích 7 dní, později), <b>Neoslovení</b> (lidé ve fázi Kontakt nebo Osloven znovu) nebo <b>Všichni</b>.</li>
    <li>Hovor si připravíš přes <b>${ic("calendar")} Naplánovat hovor</b>: vyber <b>komu</b>, <b>proč</b> a <b>kdy</b>. Stejné tlačítko je u každého člověka v seznamu i na jeho kartě a termín uvidíš i na Přehledu.</li>
    <li>Klikni na <b>${ic("phone")} Zavolat</b>. Otevře se telefon. Až hovor skončíš a vrátíš se do aplikace, sám se otevře <b>Záznam hovoru</b>.</li>
    <li>Vyber, jak to dopadlo, napiš, co jste řešili, a buď zaškrtni <b>Domluvená schůzka</b> (datum, čas, typ, místo), nebo nastav další kontakt a důvod. Vyřízený termín se sám odškrtne; když nezvedá a nové datum nedáš, zůstane. Rovnou můžeš posunout fázi.</li>
    <li>Termín se zapíše do Google Tasks a hovor do karty kontaktu (záložka <b>Hovory</b>) i do Historie.</li>
    <li>Kliknutím na hovor v historii otevřeš <b>náhled</b> se vším, co jsi zapsal. Tlačítkem <b>Upravit</b> ho opravíš.</li></ol>
    <p class="small muted">Aplikace nevidí do telefonu, konec hovoru pozná podle návratu do aplikace. Délka je proto odhad, můžeš ji opravit. Na počítači se zápis sám neotevře, použij tlačítko „Zapsat hovor“ v liště nahoře.</p>`)}
  ${S("mapa","Myšlenková mapa – koho oslovit",`<ol>
    <li>Otevři <b>Lidé → Myšlenková mapa</b> (na mobilu i přes <b>Více</b>). Uprostřed jsi ty, kolem větve podle kategorií, odkud lidi znáš. Číslo ukazuje, kolik kontaktů ve větvi máš.</li>
    <li>Klikni na větev: uvidíš lidi v ní. Šedí jsou zatím jen kontakty, modří rozpracovaní, zelení klienti nebo spolupracovníci.</li>
    <li>Do pole <b>Připsat do větve</b> napiš jméno (klidně i telefon) a Enter. Kontakt se založí v databázi s touto kategorií ve fázi Kontakt. Víc jmen najednou: každé na nový řádek.</li>
    <li>Projdi nápovědy „Na koho si vzpomenout“ a připisuj, co tě napadne. Novou větev (např. Fotbal) přidáš na hlavní mapě.</li>
    <li>Kontakt přesuneš do jiné větve výběrem „Přesunout do…“. Kategorie se změní i v databázi.</li></ol>`)}
  ${S("proces","5. Proces (kanban)",`<ul>
    <li>Klient: Kontakt → Osloven → Pozván na analýzu → Analýza proběhla → Doporučení / řešení → Klient (servis).</li>
    <li>Nábor: Kontakt → Osloven → Pozván na ÚR → ÚR proběhlo → Chce / Nechce / Možná → V kurzu → Spolupracovník.</li>
    <li>Na počítači kartu <b>přetáhni</b> do jiného sloupce. Na mobilu změň fázi ve výběru pod jménem.</li>
    <li>Přesun do fáze se sám započítá do měsíčních cílů (např. „Analýza proběhla“ = 1 analýza). Počítá se jen posun dopředu a u každého člověka jednou za měsíc.</li>
    <li>Fáze <b>Osloven znovu</b> je pro lidi, které oslovuješ podruhé. Do cílů se nepočítá.</li>
    <li>Sloupec <b>${ic("alert")} Bez fáze</b> se ukáže jen při chybě. Oprava je v Nastavení → Oprava fází procesu.</li></ul>
    ${F("proces_pc","Proces na počítači: kartu přetáhneš do dalšího sloupce",true)}`)}
  ${S("portfolio","6. Portfolio a výročí smluv",`<ul>
    <li>Na kartě klienta → <b>Portfolio</b> → přidej produkt: typ, instituci, <b>počet BJ</b>, datum výročí. Nahoře vidíš součet BJ za aktivní produkty.</li>
    <li>Když klient smlouvu vypoví nebo se zruší, otevři produkt → <b>Upravit</b> → Stav: <b>Vypovězený</b> / <b>Zrušený</b>. Přesune se mezi neaktivní, nepočítá se do BJ a zruší se připomínka výročí.</li>
    <li>Označ <b>Sjednáno mnou</b> nebo <b>Stávající (jinde)</b>, ať víš, kde je prostor pro servis a revizi.</li>
    <li>Zapni „Připomenout výročí“ a aplikace vytvoří úkol v Google Tasks (standardně 30 dní předem).</li>
    <li>Čísla smluv se sem schválně nezapisují.</li></ul>
    ${F("portfolio","Portfolio klienta: sjednáno mnou / stávající, výročí")}`)}
  ${S("osobnost","7. Typologie osobnosti",`<ul>
    <li>Na kartě → <b>Osobnost</b> vyplň dotazník podle toho, co jsi u člověka pozoroval (12 otázek, 1–5).</li>
    <li>Aplikace ho zařadí na dvě osy (pozorovatel ↔ lovec, vztahy ↔ výkon): <b>cholerik, sangvinik, flegmatik, melancholik</b>, a ukáže graf.</li>
    <li>Pod grafem máš rady, jak s ním jednat, na co si dát pozor, jak vést analýzu a jak ho oslovit k náboru. K tomu motivaci podle Maslowa.</li>
    <li>Ber to jako pomůcku z pozorování, ne jako přesnou diagnózu. Po každé schůzce ho klidně uprav.</li></ul>
    ${F("osobnost","Dotazník: u každé otázky vyber, ke kterému konci má člověk blíž")}
    ${F("osobnost2","Výsledek: graf typu a rady, jak s člověkem jednat")}`)}
  ${S("narozeniny","Narozeniny, svátky a uzávěrka",`<ul>
    <li>Na <b>Přehledu</b> nahoře vidíš, kdo má dnes svátek, kolik dní zbývá do uzávěrky (úterý), kolik BJ máš v tomto měsíci a kolik zbývá do cíle.</li>
    <li>BJ se počítají z produktů „Sjednáno mnou“ podle data sjednání (bez zrušených). Měsíc končí uzávěrkou, ne posledním dnem v měsíci.</li>
    <li>Cíl BJ a pravidlo uzávěrky (standardně první úterý následujícího měsíce) nastavíš v <b>Nastavení → Měsíční cíle</b>.</li>
    <li>U kontaktu vyplň <b>Datum narození</b> (Upravit). Svátek se dopočítá podle křestního jména. Na Přehledu je seznam narozenin a svátků na 14 dní dopředu.</li>
    <li>V <b>Nastavení → Narozeniny a svátky v Google Kalendáři</b> můžeš zapnout zápis do vybraného kalendáře. Zapni, povol kalendář, vyber kalendář a klikni na <b>Zapsat všechny kontakty</b>. Nové a upravené kontakty se pak zapisují samy. Vypnutím se zápis zastaví, tlačítkem <b>Smazat události z kalendáře</b> je odstraníš.</li></ul>`)}
  ${S("cile","8. Cíle",`<ul><li>V záložce <b>Cíle</b> nastavíš měsíční cíle (nové kontakty, oslovení, analýzy, ÚR…) a sleduješ plnění po měsících.</li>
    <li>Počty se plní samy z přesunů v Procesu a z oslovení.</li></ul>
    ${F("cile","Měsíční cíle a jejich plnění")}`)}
  ${S("nastaveni","9. Nastavení a režim úprav",`<ul>
    <li><b>Synchronizace</b>: přihlášení Google, ruční synchronizace, volba seznamu v Google Tasks.</li>
    <li><b>Šifrování na Disku</b>: soubor na Google Disku zašifruješ vlastním heslem. Heslo si zapiš, bez něj data z Disku nikdo neobnoví.</li>
    <li><b>Vzhled</b>: světlý / tmavý režim, pozadí (logo OVB, vlastní obrázek, nebo jen barvy) vypínače animací, konfet a vibrací a <b>pořadí karet v panelu</b> (najdeš ho i dole v panelu a na mobilu pod Více). <b>Testovací režim</b>: vyzkoušíš si aplikaci na smyšlených lidech, tvoje data se nezmění. Tlačítko Vyplnit ukázkou nahoře doplní prázdná pole. <b>Zabezpečení</b>: změna PINu, doba do zamčení, odemykání otiskem. Po změně PINu je potřeba otisk zapnout znovu.</li>
    <li><b>Záloha</b>: „Stáhnout zálohu (JSON)“ občas ulož do počítače. Export do CSV otevřeš v Excelu.</li>
    <li><b>Režim úprav</b>: odkazy, fáze procesu, cíle, seznamy (produkty, instituce, kategorie, štítky) a vlastní pole. Změny se propíšou na všechna zařízení.</li></ul>
    ${F("nastaveni","Nastavení a režim úprav")}`)}
  ${S("sync","10. Synchronizace, internet a Google",`<ul>
    <li><b>Automatické zálohy</b>: jednou týdně se na Disk uloží samostatná kopie dat (8 posledních). Najdeš je v Nastavení → Automatické zálohy, tam je i „Zálohovat teď“ a „Obnovit“.</li>
    <li>Stav vidíš v menu (${ic("check-circle")} Synchronizováno). Ukládá se samo pár vteřin po změně.</li>
    <li>Google dává přístup vždy na hodinu. Když uvidíš „Ťukni pro synchronizaci“, stačí ťuknout kamkoli.</li>
    <li>Bez internetu aplikace funguje dál a změny se nahrají, až se připojíš.</li>
    <li>Na iPhonu otevírej vždy stejně (ikona z plochy, ne jednou Safari a jednou ikona). Každá z nich má vlastní úložiště.</li>
    <li>Aplikace není napojená na žádnou umělou inteligenci. Data jdou jen mezi tvým zařízením, tvým Google Diskem a Google Tasks. Podrobně v <a href="soukromi.html" target="_blank" rel="noopener">Zásadách ochrany soukromí</a>.</li></ul>`)}
  ${S("tipy","11. Tipy pro denní práci",`<ol>
    <li>Ráno otevři <b>Přehled</b> a projdi „Dnes a tento týden“.</li>
    <li>Po každém telefonátu nebo schůzce: posuň fázi, zapiš poznámku do historie a nastav další kontakt.</li>
    <li>Po analýze doplň portfolio a zapni připomínky výročí.</li>
    <li>Jednou týdně se podívej na <b>Cíle</b> a <b>Proces</b>, koho posunout dál.</li></ol>`)}`;
}
function navodBind(){ const a=document.getElementById("gChanges"); if(a) a.onclick=e=>{ e.preventDefault(); APP.showChanges(); }; }
window.GUIDE={navod, navodBind};
})();
