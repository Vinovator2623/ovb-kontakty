/* Typologie osobnosti – podle prezentace "Typologie osobnosti" (Ing. Petra Tököli / H. Ondrušková)
   Osy: TEMPO  pozorovatel (−1) ↔ lovec (+1)
        ORIENTACE vztahy, lidé, pocity (−1) ↔ výkon, výsledky, cíle (+1)
   Kvadranty: lovec+výkon = cholerik, lovec+vztahy = sangvinik,
              pozorovatel+vztahy = flegmatik, pozorovatel+výkon = melancholik.
   Odpovídá DISC: D = cholerik, I = sangvinik, S = flegmatik, C = melancholik. */
(function(){
// Každá otázka: a = levý konec (hodnota −1), b = pravý konec (+1)
const QUESTIONS = [
  {axis:"tempo", q:"Tempo řeči a reakcí", a:"pomalu, rozvážně, s pauzami", b:"rychle, hned reaguje"},
  {axis:"tempo", q:"Jak sedí a pohybuje se", a:"pohodlně, opřený vzadu", b:"na kraji židle, těžiště vepředu, dynamický"},
  {axis:"tempo", q:"Pohled očí", a:"pomalý, klidný, zdlouhavý", b:"aktivní, živý"},
  {axis:"tempo", q:"Jsou na něm vidět emoce?", a:"ne, prožívá uvnitř", b:"ano, co na srdci, to na jazyku"},
  {axis:"tempo", q:"Jak se rozhoduje", a:"dlouho zvažuje všechna řešení", b:"rychle, i za cenu, že to není ideální"},
  {axis:"tempo", q:"Otázky a informace", a:"má spoustu otázek, chce znát detaily", b:"chce výcuc a rychle k věci"},
  {axis:"orient", q:"O čem nejradši mluví", a:"o lidech, zážitcích, pocitech", b:"o faktech, číslech, výsledcích"},
  {axis:"orient", q:"Styl komunikace", a:"osobní, oslovuje jménem, „kudrlinky“", b:"stručný a věcný („OK / dík“)"},
  {axis:"orient", q:"Co ho na nabídce zajímá", a:"jak to pomůže jemu, rodině, lidem; atmosféra", b:"smysl, užitek, konkrétní výstup"},
  {axis:"orient", q:"Konflikt a špatné zprávy", a:"vyhýbá se, řekne to citlivě, nikomu nešlápne na kuří oko", b:"řekne to na rovinu"},
  {axis:"orient", q:"Práce a zábava", a:"důležitý je kolektiv a nálada", b:"napřed práce, pak zábava"},
  {axis:"orient", q:"Úkoly a pravidla", a:"naznačuje, přizpůsobí se lidem", b:"jasné zadání, pravidla, cíl"}
];

const TYPES = {
  cholerik: { name:"Cholerik", alias:"dynamický", disc:"D", color:"#d6453d",
    poznas:["Rychle jedná, jde z A do B nejkratší cestou","{Stručný|Stručná}: „OK / dík“, někdy ani nepozdraví","Řeší černou × bílou, jen 2 možnosti, rozhodne se rychle","Napřed práce, pak zábava","Když řekne ANO, je to ANO"],
    jednani:["Přijď s výcucem informací v krátkém čase","Komunikace jasná, věcná, stručná. Dlouhé maily nečte (důležité: do předmětu „ČTI CELÉ“)","Dej {mu|jí} 2 jasné varianty a nech {ho|ji} rozhodnout","Skvěle poslouchá jasné zadání a chápe hierarchii"],
    pozor:["Rozhodne rychle, ale ne vždy správně: shrň {mu|jí} hlavní rizika","Nezdržuj omáčkou a small talkem"],
    analyza:["Začni výsledkem a cílem, detaily jen na vyžádání","Čas schůzky dodrž, buď připravený"],
    nabor:["Láká {ho|ji} výkon, výsledek, kariérní růst, vedení lidí","Jako leader: „Jdi a udělej“, táhne tým silou jednoho člověka. Musí se naučit empatii a poslouchat lidi, jinak má ztráty v týmu"]
  },
  sangvinik: { name:"Sangvinik", alias:"kreativní", disc:"I", color:"#f2a516",
    poznas:["Chodící energie: {společenský|společenská}, aktivní, {zábavný|zábavná}, spontánní, improvizuje","Zná všechny a dává lidi dohromady","Těkavá pozornost, oddaluje věci, chybí {mu|jí} organizace","Chce to „sexy“ a nevšední"],
    jednani:["Nadchni {ho|ji}: příběhy, vize, něco nevšedního","Úkoly zadávej po malých kouskách","Pomáhej {mu|jí} stáhnout pozornost na jednu důležitou věc","Hlavně žádná kritika, je ze všech nejcitlivější"],
    pozor:["Snadno řekne ano, ale proces nedotáhne: domluv hned další konkrétní krok a termín","Zabijou {ho jeho|ji její} silné stránky, ne slabé"],
    analyza:["Méně tabulek, víc obrázků a příběhů (graf života, stromy)","Udržuj tempo a dobrou náladu, papírování připrav za {něj|ni}"],
    nabor:["Přirozený obchodník a marketér, tvořič komunity, ideální na doporučení","Jako leader: lidé {ho|ji} přirozeně následují (influencer). Potřebuje strukturu a organizaci od tebe"]
  },
  flegmatik: { name:"Flegmatik", alias:"empatický / diplomat", disc:"S", color:"#2f9e6b",
    poznas:["{Klidný|Klidná}, nic netlačí, vedle {něj|ní} „můžeš jen tak být“","I špatné zprávy řekne citlivě, psycholog od přírody","Ptá se, kde je háček","Řeší 50 odstínů šedi, extrémy má zablokované","Naznačuje („nemáte někdo hlad?“ místo „chci jíst“)"],
    jednani:["Zeptej se, jaký {měl|měla} víkend, oslovuj {ho|ji} jménem, dávej „kudrlinky“","Netlač na pilu, dej {mu|jí} čas","Vysvětli, kde je háček, dřív než se zeptá","Ujisti {ho|ji}, že rozhodnutím nikomu neublíží"],
    pozor:["Naznačuje místo přímé řeči: ptej se a ověřuj, co tím myslí","Nesouhlas často neřekne nahlas"],
    analyza:["Bezpečí a jistota pro rodinu, žádný tlak na podpis hned","Klidně ať si to vezme domů a probere s partnerem"],
    nabor:["Stmelovač týmu, usměrňuje konflikty","Jako leader vede zezadu („jako kvočna kuřata“). Lidi {mu|jí} neodcházejí, ale musí se naučit přitlačit a udělat i nepopulární krok"]
  },
  melancholik: { name:"Melancholik", alias:"analytický", disc:"C", color:"#2f6fbf",
    poznas:["Pracuje s daty a fakty, nenajdeš u {něj|ní} chybu","Řád, pořádek, systémy, manuály, tabulky","Chodí včas, chce být na všechno {připravený|připravená}","Je emoční, jen to není vidět","{Rád|Ráda} má tradice („od roku …“)"],
    jednani:["Přijď s podrobnou analýzou a hromadou informací: „mám to detailně zpracované, dnes zřejmě neexistuje nic lepšího“","Žádná zdržovačka a „kudrlinky“","Když něco dělá, neruš {ho|ji} a počkej, až dodělá","Dej {mu|jí} podklady a čas na rozmyšlení"],
    pozor:["„Až budu všechno umět…“: hrozí, že bude odkládat, a pak {mu|jí} pomoz udělat krok","Nepřeháněj a neslibuj, co nemáš podložené"],
    analyza:["Čísla, srovnání, podmínky, poplatky (třeba POROVNÁNÍ POJIŠŤOVEN)","Přesnost a perfektní příprava, dodrž čas"],
    nabor:["Oceňuje systém, vzdělávání, certifikace a jasná pravidla","Jako leader je to „šedá eminence“ s dokonalým přehledem. Musí se víc vnořit do skupiny a jít do akce, i když to není dokonalé"]
  }
};

const MASLOW = [
  {id:"seberealizace", name:"Seberealizace", color:"#7b4fc4",
    poznas:["Hledá smysl, poslání, něco vlastního"],
    argumenty:["Pomáhat lidem s financemi, změnit někomu život (poslání)","Vybudovat si vlastní firmu, něco svého","Nezávislost"]},
  {id:"uznani", name:"Uznání a vážnost", color:"#2f6fbf",
    poznas:["Vystavuje se na sociálních sítích","Tituly všude, vizitky, chce určovat","Auto, dobrá adresa, oblečení, hodinky, elektronika, limited edition"],
    argumenty:["Pochvala a ocenění úspěchu","Exkluzivní akce (večeře s LD, Ibiza, Karibik…)","Nadprůměrný příjem, vlastní kancelář, obchodní zastoupení","Přednášet na akcích (FKT 1200 lidí), certifikace do životopisu"]},
  {id:"socialni", name:"Sociální potřeby", color:"#2f9e6b",
    poznas:["Je celý den {sám|sama}, má málo kontaktů","V práci odcházejí lidi („už jsme tam jen tři“)","Nemá si s kolegy co říct"],
    argumenty:["Kolektiv, budování týmu, kolegy si může vybírat","Různé věkové kategorie","Doporučení: pozná spoustu nových lidí","Dobré, nadstandardní ohodnocení"]},
  {id:"jistota", name:"Jistota a bezpečí", color:"#d9822b",
    poznas:["„Dneska nevíš dne ani hodiny“","Bojí se o místo, propouštění, nejistota"],
    argumenty:["Naučí se klíčové dovednosti (komunikace, finanční gramotnost, plánování, certifikace ČNB)","Propracovaný vzdělávací systém, jistota profesního růstu","Mezinárodní společnost od roku 1970, 16 zemí Evropy, 41 dodavatelů produktů","Obor bude fungovat i v budoucnu"]}
];

function score(answers){
  // answers: pole hodnot 1..5 nebo null; 3 = neutrální
  let t=[],o=[];
  QUESTIONS.forEach((q,i)=>{ const v=answers[i]; if(v==null) return; const x=(v-3)/2; (q.axis==="tempo"?t:o).push(x); });
  const avg=a=>a.length? a.reduce((s,x)=>s+x,0)/a.length : null;
  return { tempo:avg(t), orient:avg(o), nT:t.length, nO:o.length };
}

function blend(tempo, orient){
  const t=tempo||0, o=orient||0;
  const w=(sx,sy)=>((1+sx*t)/2)*((1+sy*o)/2);
  return { cholerik:w(1,1), sangvinik:w(1,-1), flegmatik:w(-1,-1), melancholik:w(-1,1) };
}

function classify(tempo, orient){
  if(tempo==null || orient==null) return null;
  const b=blend(tempo,orient);
  const sorted=Object.entries(b).sort((x,y)=>y[1]-x[1]);
  return { primary:sorted[0][0], secondary: sorted[1][1]>0.25? sorted[1][0] : null, blend:b };
}

// SVG diagram se dvěma osami
function chart(tempo, orient, size){
  size=size||300; const p=34, w=size, h=size, cx=w/2, cy=h/2, R=(w-2*p)/2;
  const q=(x,y,col,label,alias)=>`<rect x="${x}" y="${y}" width="${R}" height="${R}" fill="${col}" opacity=".13"/>
    <text x="${x+R/2}" y="${y+R/2-4}" text-anchor="middle" font-size="14" font-weight="700" fill="${col}">${label}</text>
    <text x="${x+R/2}" y="${y+R/2+13}" text-anchor="middle" font-size="11" fill="${col}">${alias}</text>`;
  let dot="";
  if(tempo!=null && orient!=null){
    const x=cx+tempo*R, y=cy-orient*R;
    dot=`<circle cx="${x}" cy="${y}" r="11" fill="#0f2a4a" stroke="#fff" stroke-width="3"/>`;
  }
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" style="max-width:${size}px" role="img" aria-label="Diagram typologie">
    ${q(p,p,"#2f6fbf","Melancholik","analytický")}${q(cx,p,"#d6453d","Cholerik","dynamický")}
    ${q(p,cy,"#2f9e6b","Flegmatik","diplomat")}${q(cx,cy,"#f2a516","Sangvinik","kreativní")}
    <line x1="${p}" y1="${cy}" x2="${w-p}" y2="${cy}" stroke="currentColor" opacity=".4"/>
    <line x1="${cx}" y1="${p}" x2="${cx}" y2="${h-p}" stroke="currentColor" opacity=".4"/>
    <text x="${cx}" y="${p-12}" text-anchor="middle" font-size="11" fill="currentColor" opacity=".75">výkon, výsledky, cíle</text>
    <text x="${cx}" y="${h-p+22}" text-anchor="middle" font-size="11" fill="currentColor" opacity=".75">vztahy, lidé, pocity</text>
    <text x="${p-6}" y="${cy-6}" text-anchor="start" font-size="11" fill="currentColor" opacity=".75" transform="rotate(-90 ${p-6} ${cy-6})" dx="-40">pozorovatel</text>
    <text x="${w-p+16}" y="${cy-6}" font-size="11" fill="currentColor" opacity=".75" transform="rotate(90 ${w-p+16} ${cy-6})" dx="-14">lovec</text>
    ${dot}</svg>`;
}

window.T = { QUESTIONS, TYPES, MASLOW, score, blend, classify, chart };
})();
