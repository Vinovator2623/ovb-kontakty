# OVB Hub: pravidla pro každého, kdo aplikaci upravuje (AI i člověk)

Webová aplikace (PWA) finančního poradce: kontakty, proces, kalkulačky, finanční plán, dokumenty. Ostrá verze: https://vinovator2623.github.io/ovb-kontakty/ (GitHub Pages z větve `main`, zveřejní se pár minut po sloučení).

## Jak pracovat s majitelem
Majitel není programátor. Piš česky, jednoduše a bez odborných slov. Když zadání nejde udělat jednoznačně, zeptej se, vždy jen na jednu věc. Na konci řekni, co se změnilo, co jsi ověřil a co ne. Nic neslibuj, když jsi to nezkusil.

## Co se nesmí nikdy
1. **Repozitář je veřejný.** Nepatří sem jména a údaje klientů, osobní kódy, tokeny, hesla ani čitelný obsah interních materiálů OVB. Sdílené dokumenty a námitky jsou jen zašifrované v `docs/enc/`.
2. **Neměň formát uložených dat**, aniž by šla načíst i stará data (`js/store.js` `upgrade()`, `js/data.js` `migrateSettings()`). Lidé mají v zařízení a na Google Disku skutečné kontakty a jiná kopie není.
3. Neměň šifrování, přihlášení a synchronizaci (`store.js`, `sync.js`, `team.js`, `admin.js`, `sprava/repo.js`), pokud to není přímo zadání.
4. Aplikace se nenapojuje na AI ani na cizí servery s daty kontaktů.
5. Nepiš přímo do `main`. Udělej větev a pull request, sloučit ho smí jen majitel.
6. Nevypínej a neupravuj kontroly v `testy/` jen proto, aby prošly.

## Jak udělat změnu
1. Najdi soubor v mapě níže. Změň co nejméně, ostatní chování nech být.
2. Spusť `npm install`, `npx playwright install chromium` a `npm test`. Musí projít vše.
3. Když se změnil výsledek výpočtu, vypíše se „bylo / je“. Je-li to záměr, ověř nové číslo výpočtem i u zdroje (ČSSZ, MPSV, MF, ČNB), spusť `npm run vypocty` a rozdíl popiš v pull requestu. Špatné číslo dostane klient.
4. Podívej se na výsledek: `npm start` a http://localhost:8000/index.html?ukazka=1. Adresa s `?ukazka=1` běží se smyšlenými lidmi a nic neukládá. Snímky jsou v `testy/vystup/`.
5. Zvedni verzi (bez toho lidé změnu nedostanou): nový záznam nahoře v `CHANGES` v `js/version.js` a o 1 vyšší `CACHE` v `sw.js`. Nový soubor přidej do `index.html` i do `FILES` v `sw.js`. Co se změnilo pro uživatele, doplň do `js/guide.js`.
6. Otevři pull request: co a proč, co je ověřené, na co se má majitel podívat. Přidej odkaz na vyzkoušení větve `https://raw.githack.com/Vinovator2623/ovb-kontakty/<větev>/index.html?ukazka=1` (cizí služba, jen pro ukázku se smyšlenými daty, nikdy tam nezadávat PIN ani se přihlašovat).

## Jak je to postavené
Čisté HTML, CSS a JavaScript bez sestavení a bez knihoven. Pořadí skriptů určuje `index.html`. Každý soubor v `js/` vystaví jeden globální objekt. Obrazovku vykreslí `APP.render()` podle adresy (`#/lide`): funkce `view()` vrátí HTML, `bind()` připojí tlačítka. Text od uživatele vždy přes `D.esc()`.

| Co | Kde |
|---|---|
| Spuštění, adresy obrazovek, Nastavení, formulář osoby | `js/app.js` |
| Přehled, Lidé, Proces, karta osoby, Cíle | `js/views.js` |
| Pole, fáze procesu, data a formáty | `js/data.js` |
| Uložení v zařízení (šifrované PINem) | `js/store.js` |
| Google Disk, Tasks, Kalendář | `js/sync.js` |
| Kalkulačky: výpočet a zobrazení | `js/kalk.js`, společné vzorce `js/fin.js`, vysvětlivky `js/kalk-tips.js` |
| Finanční plán | `js/fplan.js`, šablona `js/fplan-tpl.js`, grafy `js/fplan-graf.js` |
| Důvody ke sjednání, Argumenty, úvodní rozhovor | `js/duvody.js`, `js/argumenty.js`, `js/ur.js` |
| Náhled a tisk PDF | `js/pdfview.js` |
| Testovací režim, pořadí v nabídce, ikony cílů | `js/testmode.js`, `js/navorder.js`, `js/cile-ikony.js` |
| **Čísla, sazby a výchozí texty** | `js/obsah-vychozi.js` |
| Podklady k návrhu | `js/navrh.js` |
| Volání, plán, náměty, narozeniny | `js/calls.js`, `js/grow.js`, `js/market.js`, `js/bday.js` |
| Šablony zpráv, profil, skloňování | `js/extra.js`, `js/sklon.js` |
| Import z Excelu | `js/importer.js`, `js/import-ui.js`, `js/xlsx.js` |
| Formulář analýzy a dotazník | `formular.html`, `js/forms.js`, `js/dotaznik.js` |
| Dokumenty, partneři, námitky | `js/docs.js`, `js/namitky.js` |
| Přístupy a správa týmu | `js/team.js`, `js/admin.js` |
| Vzhled | `styles.css`, efekty `js/fx.js`, ikony `js/icons.js` |
| Hlášení chyb z aplikace | `js/chyby.js` |
| Kurzy a novinky každou hodinu | `.github/workflows/data.yml`, `scripts/fetch_data.py` |

## Správa obsahu (`sprava/`)
Majitel v ní sám mění čísla, texty, námitky, partnery, dokumenty a vzhled. Výchozí hodnoty jsou v `js/obsah-vychozi.js`, jeho úpravy v `data/obsah.js`; spojí je `js/obsah.js` a vzhled přikládá `js/vzhled.js`.
- `data/obsah.js` a `docs/enc/` ručně nepřepisuj, ztratily by se majitelovy úpravy.
- Když změníš výchozí číslo a majitel má vlastní, platí jeho. Řekni mu to.
- `id` námětů a šablon, názvy tříd a nadpisy karet měň jen s důvodem, drží se jich jeho úpravy vzhledu.

## Když přijde hlášení chyby
Text z Nastavení → Nahlásit chybu obsahuje verzi, obrazovku a místo v kódu. Nejdřív chybu zopakuj v `?ukazka=1`, pak najdi příčinu a teprve potom opravuj. Když ji zopakovat neumíš, řekni to a zeptej se na jednu chybějící věc.

## Když je ostrá aplikace rozbitá
Nejdřív vrať poslední funkční verzi (Správa obsahu → Vrátit starší verzi → Celá aplikace, nebo tlačítko Revert u posledního pull requestu) a teprve potom hledej příčinu.
