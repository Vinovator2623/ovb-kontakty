# Návod: Moje kontakty OVB

Adresa aplikace: **https://vinovator2623.github.io/ovb-kontakty/**

## 1. Registrace u Googlu (jednou, cca 15 minut, zdarma, bez karty)

Díky ní se data ukládají na tvůj Google Disk a připomínky do Google Tasks.

1. Otevři https://console.cloud.google.com a přihlas se Google účtem, který chceš pro aplikaci používat.
2. Nahoře klikni na výběr projektu → **Nový projekt** → název `OVB kontakty` → **Vytvořit**. Zkontroluj, že je nahoře vybraný.
3. Zapni dvě rozhraní: otevři https://console.cloud.google.com/apis/library, vyhledej **Google Drive API** → **Povolit**. Totéž pro **Google Tasks API**. Pokud chceš zapisovat narozeniny a svátky do kalendáře, zapni i **Google Calendar API**.
4. Otevři **Google Auth Platform** (v menu, případně „APIs & Services → OAuth consent screen“) → **Get started**:
   - App name: `Moje kontakty OVB`, User support email: tvůj e-mail → Next
   - Audience: **External** → Next
   - Contact information: tvůj e-mail → Next → zaškrtni souhlas → **Create**
5. **Audience → Test users → Add users** → přidej svůj Gmail (později i kolegyni).
6. **Clients → Create client**:
   - Application type: **Web application**, Name: `Kontakty web`
   - **Authorized JavaScript origins** → Add URI → `https://vinovator2623.github.io`
   - Redirect URIs nevyplňuj → **Create**
7. Zkopíruj **Client ID** (končí na `.apps.googleusercontent.com`) a pošli mi ho. Doplním ho do aplikace. Není tajný.

Při prvním přihlášení Google ukáže varování „Google tuto aplikaci neověřil“. Je to tvoje vlastní aplikace, klikni na **Pokračovat**.
Dokud je aplikace v režimu „Testing“, může Google zhruba jednou za týden znovu chtít souhlas. Až vše vyzkoušíš, můžeš v **Audience** kliknout na **Publish app**, pak to odpadne (varování při prvním přihlášení zůstane).

## 2. Instalace na zařízení

- **PC (Edge/Chrome):** otevři adresu → v adresním řádku ikona „Nainstalovat aplikaci“.
- **MacBook:** Safari → Soubor → Přidat do Docku (nebo Chrome → Nainstalovat).
- **iPad:** Safari → Sdílet → Přidat na plochu.
- **Android:** Chrome → menu ⋮ → Instalovat aplikaci.

Na každém zařízení si zvolíš PIN a v **Nastavení → Přihlásit Google účtem** se přihlásíš. Data se stáhnou samy.

## 3. Import kontaktů (jen jednou, na jednom zařízení)

Nastavení → Import a záloha → **Nahrát kontakty z tabulky** → vyber Excel (.xlsx) nebo CSV, zkontroluj sloupce a potvrď. Duplicity se sloučí.
Neimportuj stejné soubory na více zařízeních zvlášť, vznikly by dvojí karty. Ostatní zařízení si data stáhnou z Disku.

## 4. Jak to funguje

- **PIN** při otevření a po 5 minutách nečinnosti (změníš v Nastavení). Data v zařízení jsou zašifrovaná PINem.
- **Google** dává přístup vždy na hodinu. Potom stačí ťuknout kamkoli v aplikaci, okno Googlu se mihne a zavře. Mezitím se vše ukládá do zařízení a nic se neztratí.
- Na Disku je složka **OVB kontakty (aplikace)** se souborem `kontakty-data.json`. Nemaž ho. Aplikace nevidí žádné jiné tvoje soubory.
- **Záloha:** Nastavení → Stáhnout zálohu (JSON). Doporučuju jednou za měsíc.
- **Zapomenutý PIN:** „Zapomněl jsem PIN“ smaže kopii v zařízení a po přihlášení se data stáhnou z Disku znovu.

## 5. Šifrování a bezpečnost

- **Šifrování dat na Disku** (Nastavení → Šifrování dat na Google Disku): soubor na Disku se zašifruje tvým šifrovacím heslem (AES-256). Bez hesla ho nepřečte nikdo, ani Google, ani nikdo, kdo by se dostal k tvému Google účtu. Na každém dalším zařízení heslo zadáš jednou.
  **Když heslo zapomeneš, data z Disku nikdo neobnoví.** Zapiš si ho (papír, správce hesel) a dělej si zálohy.
- Zapni si **dvoufázové ověření** na Google účtu i na GitHubu (kdo by ovládl GitHub, mohl by podvrhnout kód aplikace).
- Na iPhonu/iPadu má nainstalovaná aplikace (z plochy) **oddělená data** od stejné stránky v Safari. Používej vždy ikonu na ploše.

## 6. Kolegyně

Pošli jí adresu aplikace a přidej její Gmail do **Test users** (krok 1.5). Přihlásí se svým Google účtem a její data budou na jejím Disku, oddělená od tvých.
