/* Správa obsahu: obrazovky. W = rozepsaný stav (celý obsah, jak bude po vydání), Z = co je teď zveřejněné.
   Do repozitáře se z W ukládají jen rozdíly proti výchozímu obsahu (funkce rozdilProtiVychozimu). */
(function(){
const API=window.REPO_API, V=window.OBSAH_VYCHOZI, $=s=>document.querySelector(s);
const h=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const kop=o=>structuredClone(o), json=JSON.stringify, stejne=(a,b)=>json(a)===json(b);
const nf=n=>Number(n).toLocaleString("cs-CZ",{maximumFractionDigits:4}).replace(/\s/g," ");
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const hledej=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
let Z=null, W=null, sekce="vzhled", soubory=[], q="", posledni=null, bezi=false, verzeApp=null;
let tt; function toast(t){ const e=$("#toast"); e.textContent=t; e.classList.add("on"); clearTimeout(tt); tt=setTimeout(()=>e.classList.remove("on"),4500); }

/* ---------- čísla ---------- */
const KC="Kč";
const CISLA=[
 ["Rok a státní důchod","ČSSZ","https://www.cssz.cz",[
  [["par.year","pension.year"],"Rok, pro který čísla platí",""],["pension.zv","Základní výměra důchodu",KC],["pension.rh1","1. redukční hranice",KC],["pension.rh2","2. redukční hranice",KC],["pension.vychovne","Výchovné za dítě",KC]]],
 ["Nemocenská","ČSSZ a MPSV","https://www.cssz.cz",[
  ["par.nem.rh.0","1. redukční hranice denního základu",KC],["par.nem.rh.1","2. redukční hranice denního základu",KC],["par.nem.rh.2","3. redukční hranice denního základu",KC],
  ["par.nem.pct.0","Nemocenské 15.–30. den","%"],["par.nem.pct.1","Nemocenské 31.–60. den","%"],["par.nem.pct.2","Nemocenské od 61. dne","%"],
  ["par.nm.rh.0","1. hodinová hranice (náhrada mzdy)",KC],["par.nm.rh.1","2. hodinová hranice (náhrada mzdy)",KC],["par.nm.rh.2","3. hodinová hranice (náhrada mzdy)",KC]]],
 ["Podpora v nezaměstnanosti","MPSV","https://www.mpsv.cz",[["par.unemp.max","Nejvyšší podpora za měsíc",KC]]],
 ["Příspěvek na péči","MPSV","https://www.mpsv.cz",[["care.0.1","I. stupeň, lehká závislost",KC],["care.1.1","II. stupeň, středně těžká",KC],["care.2.1","III. stupeň, těžká",KC],["care.3.1","IV. stupeň, úplná",KC]]],
 ["Penzijko a DIP","Ministerstvo financí","https://www.mfcr.cz",[
  ["par.dps.pct","Státní příspěvek z vkladu","%"],["par.dps.cap","Vklad, ze kterého se příspěvek počítá nejvýš",KC],["par.dps.min","Nejnižší vklad s nárokem na příspěvek",KC],
  ["par.dps.youngPct","Lepší penzijko: příspěvek pro mladé","%"],["par.dps.youngAge","Lepší penzijko: platí do věku","let"],["par.dps.kidMin","Lepší penzijko: nejnižší vklad do 18 let",KC],
  ["par.dip.limit","Odpočet z daní, nejvýš za rok",KC],["par.dip.tax","Sazba daně","%"],["par.pre.min","Předdůchod: nejnižší měsíční výplata",KC]]],
 ["Hypotéka a bonita","ČNB","https://www.cnb.cz",[
  ["par.bon.date","Pravidla ČNB platí ke dni","","t"],["par.bon.ltv","Strop LTV","%"],["par.bon.ltvY","Strop LTV pro mladé","%"],["par.bon.young","Mladý žadatel je do věku","let"],["par.bon.dti","Doporučené DTI","×"],["par.bon.dsti","Doporučené DSTI","%"],
  ["par.bon.stress","Zátěžový test: úrok vyšší o","p. b."],["par.bon.maxY","Doporučená nejdelší splatnost","let"],["par.bon.inv.ltv","Investiční úvěr: LTV","%"],["par.bon.inv.dti","Investiční úvěr: DTI","×"]]],
 ["Životní minimum","MPSV","https://www.mpsv.cz",[
  ["par.zm.single","Jednotlivec",KC],["par.zm.first","První dospělý v domácnosti",KC],["par.zm.next","Další dospělý",KC],["par.zm.kids.0","Dítě do 6 let",KC],["par.zm.kids.1","Dítě 6–15 let",KC],["par.zm.kids.2","Dítě 15–26 let (studující)",KC]]]
];
const POLE=CISLA.flatMap(([sk,,,f])=>f.map(([p,n,j,t])=>({sk, cesty:[].concat(p), n, j, txt:t==="t"})));
const cti=(o,p)=>p.split(".").reduce((a,k)=>a==null?a:a[k],o);
const zapis=(o,p,v)=>{ const k=p.split("."), l=k.pop(); k.reduce((a,x)=>a[x],o)[l]=v; };
const cislo=s=>{ const t=String(s).replace(/[\s\u00a0]/g,"").replace(",","."); return /^\d+(\.\d+)?$/.test(t)? +t : NaN; };
const hodnota=(o,f)=>{ const v=cti(o,f.cesty[0]); return f.txt? v : f.cesty[0]==="par.year"? String(v) : nf(v); };

/* ---------- seznamy ---------- */
const KALK={invest:"Investice",cil:"Kolik spořit na cíl",renta:"Důchodová mezera",dps:"DPS a DIP",duchod:"Státní důchod",predcasny:"Předčasný důchod",predduchod:"Předdůchod",invalid:"Invalidita",nemoc:"Nemocenská",nezam:"Nezaměstnanost",hypo:"Nová hypotéka",hypo2:"Rozjetá hypotéka",hypo3:"Hypotéka + investice",hypo4:"Bonita"};
const PROD=[["Životní","Životní pojištění"],["Dlouhodobá péče","Dlouhodobá péče"],["Majetek","Majetek"],["Odpovědnost","Odpovědnost"],["POV","Auto"],["DPS","Penzijko (DPS)"],["DIP","DIP"],["Investice","Investice"],["Stavební","Stavební spoření"],["Hypotéka","Hypotéka"],["Úvěr","Úvěr"]];
const PRO=[["klienti","Všichni klienti"],["rozpracovane","Klienti a rozpracované kontakty"],["deti","Kontakty s dětmi"],["produkty","Klienti s vybraným produktem"]];
const SITUACE=[["analyza","Pozvání na analýzu"],["nabor","Pozvání na spolupráci"],["doporuceni","Doporučení"],["schuzka","Na schůzce a při rozhodnutí"],["servis","Servis, výpověď, platby"]];
const DOKCAT=[["analyza","Analýza"],["poradek","Poradenství"],["nabor","ÚR / nábor"],["servis","Doporučení a servis"],["jine","Ostatní"]];
const partneri=()=>Object.entries(W.partners).sort((a,b)=>a[1].n.localeCompare(b[1].n,"cs"));
const dokcat=()=>DOKCAT.concat(partneri().map(([k,p])=>["p:"+k,"Partner: "+p.n]));
const nazev=(L,k)=>(L.find(x=>x[0]===k)||["",k])[1];
const TOKENY="Doplní se samo: {jmeno} (v oslovení), {prijmeni}, {moje_jmeno}, {muj_telefon}, {muj_email}. Podle pohlaví kontaktu: {spokojený|spokojená}.";
// typ: t text, a delší text, r řádky, s výběr, d den v roce, pro komu námět patří
const SEZ={
 tips:{menu:"Vysvětlivky", jeden:"vysvětlivka", popis:"Texty, které se ukážou po ťuknutí na otazník v kalkulačkách. Nová vysvětlivka potřebuje programátora, tady upravíš ty stávající.", id:t=>OBSAH_TIPKLIC(t), titul:t=>t[2], pod:t=>(t[0]==="*"?"Všechny kalkulačky":t[0].split(",").map(k=>KALK[k]||k).join(", "))+" · "+t[3],
  pole:[["2","Nadpis","t",1],["3","Text","a",1]], pevne:1},
 ideas:{menu:"Náměty k oslovení", jeden:"námět", popis:"Sezónní tipy na Přehledu, koho a s čím oslovit.", id:x=>x.id, titul:x=>x.title, pod:x=>`${den(x.from)} – ${den(x.to)} · ${x.who}`,
  pole:[["title","Název","t",1],["from","Zobrazovat od (den. měsíc.)","d",1],["to","Zobrazovat do (den. měsíc.)","d",1],["pro","Koho aplikace nabídne","pro",1],["who","Popis skupiny, jak ho uvidí poradce","t",1],["why","Proč právě teď","a",1],["sms","Text zprávy","a",1,TOKENY]], nova:()=>({id:"n"+uid(),from:"01-01",to:"01-31",title:"",why:"",who:"Všichni klienti",pro:"klienti",sms:""})},
 templates:{menu:"Šablony zpráv", jeden:"šablona", popis:"Výchozí texty pro celý tým. Kdo si šablonu sám upravil, tomu zůstane jeho verze. Nová šablona se ukáže novým uživatelům, ostatní si ji přidají v Nastavení tlačítkem pro doporučené šablony.", id:x=>x.id, titul:x=>x.name, pod:x=>(x.ch==="email"?"E-mail":"SMS / WhatsApp")+" · "+x.body,
  pole:[["name","Název","t",1],["ch","Kanál","s",1,"",[["sms","SMS / WhatsApp"],["email","E-mail"]]],["subject","Předmět (jen e-mail)","t"],["body","Text","a",1,TOKENY]], nova:()=>({id:"n"+uid(),name:"",ch:"sms",subject:"",body:""})},
 objections:{menu:"Námitky", jeden:"námitka", popis:"Společné námitky a odpovědi pro celý tým. Ukládají se šifrovaně.", id:x=>x.id, titul:x=>x.q, pod:x=>nazev(SITUACE,x.cat)+" · "+((x.a||[])[0]||""),
  pole:[["cat","Situace","s",1,"",SITUACE],["q","Námitka","t",1],["why","Co se za tím skrývá","a"],["a","Odpovědi (každá na nový řádek)","r",1],["ask","Otázka zpět","t"]], nova:()=>({id:"n"+uid(),cat:"analyza",src:"návrh",q:"",why:"",a:[],ask:""})},
 partners:{menu:"Partneři", jeden:"partner", popis:"Informace o partnerských společnostech. Nového partnera s logem přidá programátor.", id:x=>x[0], titul:x=>x[1].n, pod:x=>x[1].typ||"", pole:[["n","Název","t",1],["typ","Typ","t"],["skup","Skupina","t"],["web","Web","w"],["about","Popis (každý bod na nový řádek)","r"]], pevne:1},
 docs:{menu:"Dokumenty", jeden:"dokument", popis:"Společné dokumenty pro celý tým. Program je před nahráním zašifruje. Nenahrávej nic s údaji klientů.", id:x=>x.id, titul:x=>x.n, pod:x=>nazev(dokcat(),x.cat)+" · "+String(x.ext||"").toUpperCase()+(x.d?" · "+x.d:""),
  pole:[["n","Název","t",1],["d","Popis","t"],["cat","Kam patří","s",1,"",()=>dokcat()]], nova:()=>({id:"s"+uid(),n:"",d:"",cat:"analyza"})}
};
const den=s=>{ const [m,d]=String(s).split("-"); return `${+d}. ${+m}.`; };
const denZ=s=>{ const m=/^\s*(\d{1,2})\.\s*(\d{1,2})\.?\s*$/.exec(s); if(!m||+m[2]<1||+m[2]>12||+m[1]<1||+m[1]>new Date(2024,+m[2],0).getDate()) return null; return m[2].padStart(2,"0")+"-"+m[1].padStart(2,"0"); };
const polozky=(k,X)=>k==="partners"? Object.entries(X.partners) : X[k];

/* ---------- rozdíly ---------- */
function stav(upravy,tym){ const o=OBSAH_SPOJ(V,upravy); return {par:o.par,pension:o.pension,care:o.care,tips:o.tips,ideas:o.ideas,templates:o.templates,partners:o.partners,vzhled:o.vzhled,objections:kop(tym.objections),docs:kop(tym.docs)}; }
const zmenenaPole=(a,b)=>{ const o={}; Object.keys(b).forEach(k=>{ if(!stejne(a[k],b[k])) o[k]=b[k]; }); return o; };
function rozdilProtiVychozimu(X){
  const u={v:1}, c={}; POLE.forEach(f=>f.cesty.forEach(p=>{ const a=cti(V,p), b=cti(X,p); if(a!==b) c[p]=b; })); if(Object.keys(c).length) u.cisla=c;
  const t={}; X.tips.forEach((x,i)=>{ const d=V.tips[i]; if(d[2]!==x[2]||d[3]!==x[3]) t[OBSAH_TIPKLIC(x)]={nadpis:x[2],text:x[3]}; }); if(Object.keys(t).length) u.tips=t;
  ["ideas","templates"].forEach(k=>{ const D=new Map(V[k].map(x=>[x.id,x])), s={zmeny:{},nove:[],skryte:V[k].filter(x=>!X[k].some(y=>y.id===x.id)).map(x=>x.id)};
    X[k].forEach(x=>{ const d=D.get(x.id); if(!d) s.nove.push(x); else { const z=zmenenaPole(d,x); if(Object.keys(z).length) s.zmeny[x.id]=z; } });
    if(Object.keys(s.zmeny).length||s.nove.length||s.skryte.length) u[k]=s; });
  const p={}; Object.entries(X.partners).forEach(([k,x])=>{ const z=zmenenaPole(V.partners[k]||{},x); if(Object.keys(z).length) p[k]=z; }); if(Object.keys(p).length) u.partners=p;
  if(Object.keys(X.vzhled).length) u.vzhled=X.vzhled;
  return kop(u);
}
const ukaz=(k,f,v)=>{ if(f[2]==="r") return (v||[]).map(x=>"• "+x).join("\n"); if(f[2]==="d") return v?den(v):""; if(f[2]==="s"){ const L=typeof f[5]==="function"?f[5]():f[5]; return nazev(L,v); } if(f[2]==="pro") return proText(v); return v||""; };
const proText=v=>v&&v.produkty? "Klienti s: "+v.produkty.map(p=>nazev(PROD,p)).join(", ") : nazev(PRO,v);
const pole=(x,k,f)=>k==="partners"? x[1][f] : x[f];
function zmeny(A,B){
  const L=[];
  POLE.forEach(f=>{ const a=hodnota(A,f), b=hodnota(B,f); if(a!==b) L.push({s:"cisla", n:f.sk+": "+f.n, pred:a+" "+f.j, po:b+" "+f.j, zpet:()=>f.cesty.forEach(p=>zapis(B,p,cti(A,p)))}); });
  Object.keys(SEZ).forEach(k=>{ const S=SEZ[k], a=new Map(polozky(k,A).map(x=>[S.id(x),x])), b=new Map(polozky(k,B).map(x=>[S.id(x),x]));
    const vratit=(id)=>()=>{ const o=kop0(a.get(id)); if(k==="partners"){ B.partners[id]=o[1]; return; } const i=B[k].findIndex(x=>S.id(x)===id); if(i>=0) B[k][i]=o; else B[k].splice(Math.min(polozky(k,A).findIndex(x=>S.id(x)===id),B[k].length),0,o); if(k==="docs") soubory=soubory.filter(s=>s.doc!==id); };
    b.forEach((x,id)=>{ const o=a.get(id);
      if(!o){ L.push({s:k, n:`${S.menu}: ${S.titul(x)}`, nove:1, pred:"", po:S.pole.map(f=>ukaz(k,f,pole(x,k,f[0]))).filter(Boolean).join("\n"), zpet:()=>{ B[k]=B[k].filter(y=>S.id(y)!==id); soubory=soubory.filter(s=>s.doc!==id); }}); return; }
      const F=S.pole.filter(f=>!stejne(pole(o,k,f[0]),pole(x,k,f[0]))), novy=k==="docs"&&soubory.some(s=>s.doc===id);
      if(F.length||novy) L.push({s:k, n:`${S.menu}: ${S.titul(x)}`, pred:F.map(f=>ukaz(k,f,pole(o,k,f[0]))).join("\n"), po:F.map(f=>ukaz(k,f,pole(x,k,f[0]))).concat(novy?["Nový soubor: "+x.fname]:[]).join("\n"), zpet:vratit(id)}); });
    a.forEach((x,id)=>{ if(!b.has(id)) L.push({s:k, n:`${S.menu}: ${S.titul(x)}`, smaz:1, pred:"", po:"", zpet:vratit(id)}); }); });
  EDITOR.zmeny(A.vzhled,B.vzhled).forEach(x=>L.push(Object.assign({s:"vzhled"},x)));
  return L;
}
const kop0=x=>Array.isArray(x)&&x[1] instanceof RegExp? x.slice() : kop(x); // vysvětlivka má v poli regulární výraz
const rozepsane=()=>Z? zmeny(Z.stav,W) : [];
/* Dřív zveřejněný obsah (snímek) → rozepsané úpravy */
function pouzij(snimek){ EDITOR.vycisti(); W=stav(snimek.upravy,snimek.tym); soubory=[]; }

/* ---------- obrazovky ---------- */
const MENU=[["vzhled","Vzhled a karty"],["cisla","Čísla a sazby"],...Object.entries(SEZ).map(([k,s])=>[k,s.menu])];
function kresli(){
  const L=rozepsane(), poc=k=>{ const n=L.filter(x=>x.s===k).length; return n?`<span class="poc" title="Rozepsané změny">${n}</span>`:""; };
  $("#stav").textContent=`Zveřejněná verze ${Z.verze}`;
  $("#app").innerHTML=`<div class="lay"><nav class="menu" aria-label="Části">${MENU.map(([k,n])=>`<button data-s="${k}" aria-current="${sekce===k}">${n}${poc(k)}</button>`).join("")}<hr>
    <button data-s="vydat" aria-current="${sekce==="vydat"}">Zkontrolovat a vydat${L.length?`<span class="poc">${L.length}</span>`:""}</button><button data-s="historie" aria-current="${sekce==="historie"}">Vrátit starší verzi</button></nav>
    <main id="hl">${sekce==="vzhled"?EDITOR.html():sekce==="cisla"?vCisla():sekce==="vydat"?vVydat(L):sekce==="historie"?vHistorie():vSeznam(sekce)}</main></div>`;
  document.querySelectorAll("[data-s]").forEach(b=>b.onclick=()=>jdi(b.dataset.s));
  if(sekce==="vzhled") return EDITOR.bind({get:()=>W.vzhled, set:v=>{ W.vzhled=v; pocty(); }, priprav:ulozNahled, toast});
  EDITOR.konec(); (sekce==="cisla"?bCisla:sekce==="vydat"?bVydat:sekce==="historie"?bHistorie:bSeznam)(L);
}
function jdi(s){ if(bezi) return; sekce=s; q=""; kresli(); scrollTo(0,0); }
/* Čísla */
const texty=()=>[...W.tips.map(t=>["tips",OBSAH_TIPKLIC(t),t[2],t[3]]),...W.ideas.map(x=>["ideas",x.id,x.title,x.why+" "+x.sms]),...W.templates.map(x=>["templates",x.id,x.name,x.body])];
function vCisla(){ return `<h1>Čísla a sazby</h1><p class="m">Z těchto čísel počítají kalkulačky a finanční plán. Zkontroluj je každý leden. Vedle nadpisu je odkaz na úřad, kde platnou hodnotu ověříš.</p>
  ${CISLA.map(([n,zd,url,f])=>`<section class="card"><div class="row" style="justify-content:space-between"><h2>${n}</h2><a class="m" href="${url}" target="_blank" rel="noopener">Ověřit: ${zd}</a></div>${f.map(([p])=>{ const i=POLE.findIndex(x=>x.cesty[0]===[].concat(p)[0]); return radek(i); }).join("")}</section>`).join("")}`; }
function radek(i){ const f=POLE[i], a=hodnota(Z.stav,f), b=hodnota(W,f); return `<div class="cislo${a!==b?" zm":""}" data-r="${i}"><label for="c${i}">${f.n}</label><span class="pole"><input id="c${i}" data-c="${i}" ${f.txt?"":'inputmode="decimal"'} value="${h(b)}" aria-describedby="p${i}"><span class="j">${f.j}</span></span><span class="pod" id="p${i}">${podCislem(f)}</span></div>`; }
function podCislem(f){
  const a=cti(Z.stav,f.cesty[0]), b=cti(W,f.cesty[0]); if(a===b) return "";
  let s=`<span class="po">Teď zveřejněno: ${h(hodnota(Z.stav,f))} ${f.j}</span>`;
  if(!f.txt){ if(f.cesty[0]!=="par.year" && (b>a*1.5||b<a*0.67)) s+=` · <b class="chy">Velký rozdíl, zkontroluj překlep.</b>`;
    if(a>=100 && f.cesty[0]!=="par.year"){ const re=new RegExp("(^|[^\\d])"+nf(a).replace(/ /g,"[\\s\\u00a0]")+"(?![\\d])"), T=texty().filter(t=>re.test(t[3])); if(T.length) s+=`<br>Staré číslo je i v textu: ${T.map(t=>`<a href="#" data-jdi="${h(t[0])}|${h(t[1])}">${h(t[2])}</a>`).join(", ")}`; } }
  return s;
}
function bCisla(){
  const odkazy=()=>document.querySelectorAll("[data-jdi]").forEach(a=>a.onclick=e=>{ e.preventDefault(); const s=a.dataset.jdi, i=s.indexOf("|"); jdi(s.slice(0,i)); uprav(s.slice(0,i),s.slice(i+1)); });
  document.querySelectorAll("[data-c]").forEach(e=>e.onchange=()=>{ const i=+e.dataset.c, f=POLE[i], v=f.txt? e.value.trim() : cislo(e.value);
    if(f.txt? !v : !Number.isFinite(v)){ $("#p"+i).innerHTML=`<span class="chy">Napiš jen číslo, třeba 1 700 nebo 4,5. Platí dál ${h(hodnota(W,f))}.</span>`; e.setAttribute("aria-invalid","true"); return; }
    if(f.cesty[0]==="par.year" && (v<2026||v>2100||v%1)){ $("#p"+i).innerHTML=`<span class="chy">Rok napiš čtyřmi číslicemi, třeba 2027.</span>`; return; }
    f.cesty.forEach(p=>zapis(W,p,v)); const r=e.closest(".cislo"); r.outerHTML=radek(i); pocty(); bCisla(); });
  odkazy();
}
// jen přepočítá odznaky v menu, aby se při psaní neztratilo místo na stránce
function pocty(){ const L=rozepsane(); document.querySelectorAll(".menu [data-s]").forEach(b=>{ const k=b.dataset.s; if(k==="historie") return; const n=k==="vydat"?L.length:L.filter(x=>x.s===k).length; let e=b.querySelector(".poc"); if(!n){ if(e) e.remove(); return; } if(!e){ e=document.createElement("span"); e.className="poc"; b.append(e); } e.textContent=n; }); }
/* Seznamy */
function vSeznam(k){ const S=SEZ[k], L=polozky(k,k==="partners"?{partners:Object.fromEntries(partneri())}:W);
  return `<h1>${S.menu}</h1><p class="m">${S.popis}</p><div class="row"><input id="q" type="search" placeholder="Hledat…" aria-label="Hledat" value="${h(q)}" style="flex:1;min-width:180px">${S.pevne?"":`<button class="btn p" id="nova">${k==="docs"?"Nahrát dokument":"Přidat"}</button>`}</div><div class="card" id="sez" style="padding:4px 16px">${radky(k,L)}</div>`; }
function radky(k,L){ const S=SEZ[k], zm=new Map(polozky(k,Z.stav).map(x=>[S.id(x),x])), f=hledej(q);
  const X=L.filter(x=>!f||hledej(S.titul(x)+" "+S.pod(x)+" "+S.pole.map(p=>[].concat(pole(x,k,p[0])||"").join(" ")).join(" ")).includes(f));
  return X.map(x=>{ const id=S.id(x), o=zm.get(id), c=!o?"nové":(S.pole.some(p=>!stejne(pole(o,k,p[0]),pole(x,k,p[0])))||soubory.some(s=>s.doc===id))?"upraveno":""; return `<div class="pol"><span class="t"><b>${h(S.titul(x))}</b><span>${h(S.pod(x))}</span></span>${c?`<span class="cip">${c}</span>`:""}<button class="btn s" data-up="${h(id)}" aria-label="Upravit: ${h(S.titul(x))}">Upravit</button></div>`; }).join("")||`<p class="m" style="padding:12px 0;margin:0">${f?"Nic nenalezeno.":"Zatím tu nic není."}</p>`; }
function bSeznam(){ const k=sekce, bind=()=>document.querySelectorAll("[data-up]").forEach(b=>b.onclick=()=>uprav(k,b.dataset.up)); bind();
  $("#q").oninput=e=>{ q=e.target.value; $("#sez").innerHTML=radky(k,polozky(k,k==="partners"?{partners:Object.fromEntries(partneri())}:W)); bind(); }; const n=$("#nova"); if(n) n.onclick=()=>uprav(k,null); }
const PRILOHY=".pdf,.jpg,.jpeg,.png,.doc,.docx,.ppt,.pptx,.xls,.xlsx", MAXMB=25;
function uprav(k,id){
  const S=SEZ[k], nova=id==null, orig=nova? S.nova() : polozky(k,W).find(x=>S.id(x)===id); if(!orig) return;
  const g=f=>pole(orig,k,f), d=document.createElement("dialog"), office=orig.ext && !["pdf","jpg","jpeg","png"].includes(orig.ext);
  const pol=([f,n,t,pov,tip,vol],i)=>{ const v=g(f), I=`id="f${i}"`, lab=`<label for="f${i}">${n}${pov?"":" <span class='m' style='font-weight:400'>(nepovinné)</span>"}</label>`, L=typeof vol==="function"?vol():vol;
    if(t==="s") return lab+`<select ${I}>${L.map(([a,b])=>`<option value="${h(a)}" ${a===v?"selected":""}>${h(b)}</option>`).join("")}</select>`;
    if(t==="pro"){ const p=v&&v.produkty; return lab+`<select ${I}>${PRO.map(([a,b])=>`<option value="${a}" ${(p?"produkty":v)===a?"selected":""}>${b}</option>`).join("")}</select><div id="prod" style="margin-top:6px" ${p?"":"hidden"}>${PROD.map(([a,b])=>`<label class="ch"><input type="checkbox" value="${a}" ${p&&p.includes(a)?"checked":""}>${b}</label>`).join("")}</div>`; }
    if(t==="a"||t==="r") return lab+`<textarea ${I} rows="${t==="r"?6:5}">${h(t==="r"?(v||[]).join("\n"):v)}</textarea>`+(tip?`<p class="m" style="margin:4px 0 0">${h(tip)}</p>`:"");
    return lab+`<input ${I} value="${h(t==="d"?(v?den(v):""):v)}" ${t==="w"?'placeholder="https://…"':""}>`; };
  d.innerHTML=`<h1>${nova?"Přidat: ":"Upravit: "}${S.jeden}</h1>
    ${k==="docs"?`<label for="so">${nova?"Soubor":"Nahradit soubor (nepovinné)"}</label><input type="file" id="so" accept="${PRILOHY}"><p class="m" style="margin:4px 0 0">${nova?"":`Teď: ${h(orig.fname||"")}. `}PDF, obrázek, Word, PowerPoint nebo Excel, nejvýš ${MAXMB} MB.</p><div id="pdfb" ${office?"":"hidden"}><label for="sp">PDF pro zobrazení v aplikaci <span class="m" style="font-weight:400">(nepovinné)</span></label><input type="file" id="sp" accept=".pdf"><p class="m" style="margin:4px 0 0">Word, PowerPoint a Excel aplikace neumí zobrazit, jen stáhnout. Když přidáš i PDF, dokument půjde rovnou otevřít.</p></div>`:""}
    ${S.pole.map(pol).join("")}<p class="chy" id="err" role="alert" style="margin:12px 0 0"></p>
    <div class="row" style="justify-content:space-between;margin-top:14px"><span>${nova||S.pevne?"":`<button class="btn d" id="del">Odebrat</button>`}</span><span class="row"><button class="btn" id="zr">Zrušit</button><button class="btn p" id="ul">${nova?"Přidat":"Uložit úpravu"}</button></span></div>`;
  document.body.append(d); d.showModal(); d.onclose=()=>d.remove(); const E=s=>d.querySelector(s);
  E("#zr").onclick=()=>d.close();
  S.pole.forEach((f,i)=>{ if(f[2]==="pro") E("#f"+i).onchange=e=>E("#prod").hidden=e.target.value!=="produkty"; });
  if(k==="docs") E("#so").onchange=()=>{ const f=E("#so").files[0]; if(!f) return; if(!E("#f0").value.trim()) E("#f0").value=f.name.replace(/\.[^.]+$/,""); E("#pdfb").hidden=/\.(pdf|jpe?g|png)$/i.test(f.name); };
  if(E("#del")) E("#del").onclick=()=>{ W[k]=W[k].filter(x=>S.id(x)!==id); soubory=soubory.filter(s=>s.doc!==id); d.close(); kresli(); toast("Odebráno z rozepsaných úprav. Zveřejní se až po vydání."); };
  E("#ul").onclick=async()=>{ const err=t=>{ E("#err").textContent=t; }, o={};
    for(let i=0;i<S.pole.length;i++){ const [f,n,t,pov]=S.pole[i]; let v=E("#f"+i).value.trim();
      if(t==="r") v=v.split("\n").map(x=>x.replace(/^[•\-]\s*/,"").trim()).filter(Boolean);
      if(pov && !v.length) return err(`Vyplň pole „${n.split(" (")[0]}“.`);
      if(t==="d"){ v=denZ(v); if(!v) return err(`Pole „${n.split(" (")[0]}“ napiš jako den a měsíc, třeba 15. 11.`); }
      if(t==="w" && v && !/^https:\/\/\S+$/.test(v)) return err("Web musí začínat https://");
      if(t==="pro" && v==="produkty"){ const p=[...d.querySelectorAll("#prod input:checked")].map(x=>x.value); if(!p.length) return err("Vyber aspoň jeden produkt."); v={produkty:p}; }
      if(k!=="tips" && (t==="a"||t==="t") && ["ideas","templates"].includes(k)){ const x=(v.match(/\{[^{}]*\}?/g)||[]).find(z=>!/^\{(jmeno|jmeno1|osloveni|prijmeni|cele_jmeno|moje_jmeno|muj_telefon|muj_email)\}$/.test(z) && !/^\{[^{}|]*\|[^{}|]*\}$/.test(z)); if(x) return err(`Značku ${x} aplikace nezná. Zkontroluj závorky a překlep.`); }
      if(!(v===""&&g(f)===undefined)) o[f]=v; }
    if(k==="docs"){ const F=E("#so").files[0], P=!E("#pdfb").hidden && E("#sp").files[0]; if(nova&&!F) return err("Vyber soubor.");
      for(const x of [F,P]) if(x&&x.size>MAXMB*1e6) return err(`Soubor ${x.name} je větší než ${MAXMB} MB.`);
      const pripona=x=>(/\.([a-z0-9]{1,5})$/i.exec(x.name)||["",""])[1].toLowerCase();
      if(F && !PRILOHY.split(",").includes("."+pripona(F))) return err("Tenhle typ souboru aplikace nepodporuje.");
      if(P && pripona(P)!=="pdf") return err("Soubor pro zobrazení musí být PDF.");
      const cti1=async x=>new Uint8Array(await x.arrayBuffer());
      if(F){ const data=await cti1(F); soubory=soubory.filter(s=>s.doc!==orig.id); soubory.push({doc:orig.id,pole:"orig",data}); Object.assign(o,{ext:pripona(F),fname:F.name,size:F.size,orig:"",pdf:undefined}); }
      if(P){ const data=await cti1(P); soubory=soubory.filter(s=>!(s.doc===orig.id&&s.pole==="pdf")); soubory.push({doc:orig.id,pole:"pdf",data}); } }
    const x=k==="partners"? orig[1] : orig; Object.assign(x,o); if(k==="docs"&&x.pdf===undefined) delete x.pdf; if(nova) W[k].push(x);
    d.close(); kresli(); toast("Uloženo do rozepsaných úprav. Zveřejní se až po vydání."); };
}
/* Vydání */
const souhrn=L=>{ const c={}; L.forEach(x=>c[x.s]=(c[x.s]||0)+1); const T={vzhled:"Upravený vzhled aplikace.",cisla:"Aktualizovaná čísla v kalkulačkách.",tips:"Upravené vysvětlivky v kalkulačkách.",ideas:"Nové náměty k oslovení.",templates:"Upravené šablony zpráv.",objections:"Upravené námitky a odpovědi.",partners:"Aktualizované informace o partnerech.",docs:"Aktualizované společné dokumenty."}; return Object.keys(c).map(k=>T[k]).join("\n"); };
let pozn=null;
function ulozNahled(){ try{ localStorage.setItem("ovbk.nahled",json({upravy:rozdilProtiVychozimu(W),tym:{objections:W.objections,docs:W.docs}})); return true; }catch(e){ toast("Náhled se nepovedlo připravit, prohlížeč nemá místo."); return false; } }
function vVydat(L){
  if(posledni && !L.length) return `<h1>Zkontrolovat a vydat</h1><div class="ok"><h2>Verze ${h(posledni)} je vydaná</h2><p style="margin:0">Ostatní ji uvidí během několika minut, po novém otevření aplikace. Kdyby bylo něco špatně, vrátíš se přes „Vrátit starší verzi“.</p></div>`;
  if(!L.length) return `<h1>Zkontrolovat a vydat</h1><p class="m">Zatím nemáš žádné rozepsané změny. Uprav něco vlevo v menu a pak se sem vrať.</p>`;
  return `<h1>Zkontrolovat a vydat</h1><p class="m">Projdi si, co se změní. Zatím to vidíš jen ty.</p>
  <section class="card">${L.map((x,i)=>`<div class="rozdil"><div class="row" style="justify-content:space-between"><b>${h(x.n)}</b><span class="row">${x.nove?`<span class="cip">nové</span>`:x.smaz?`<span class="cip">odebráno</span>`:""}<button class="btn s" data-z="${i}">Zrušit změnu</button></span></div>${x.pred.trim()?`<div class="pred">${h(x.pred)}</div>`:""}${x.po.trim()?`<div class="pot">${h(x.po)}</div>`:""}</div>`).join("")}</section>
  <section class="card"><h2>1. Vyzkoušej náhled</h2><p class="m">Otevře se aplikace s tvými změnami. Nic se v ní neukládá.${soubory.length?" Nově nahrané dokumenty v náhledu ještě nepůjdou otevřít.":""}</p><button class="btn" id="nah">Otevřít náhled aplikace</button></section>
  <section class="card"><h2>2. Napiš, co je nového</h2><label for="pz">Text pro kolegy (každý bod na nový řádek)</label><textarea id="pz" rows="4">${h(pozn??souhrn(L))}</textarea><p class="m" style="margin:4px 0 0">Tenhle text je na internetu veřejný. Nepiš do něj jména ani interní informace.</p></section>
  <section class="card"><h2>3. Vydej</h2><p class="m">Číslo nové verze bude ${h(API.dalsi(Z.verze))}. Změny dostanou všichni uživatelé.</p><button class="btn p" id="vyd">Vydat všem</button><p id="prub" role="status" style="margin:10px 0 0"></p></section>`;
}
function bVydat(L){
  document.querySelectorAll("[data-z]").forEach(b=>b.onclick=()=>{ if(bezi) return; L[+b.dataset.z].zpet(); kresli(); });
  const p=$("#pz"); if(p) p.oninput=()=>pozn=p.value;
  const n=$("#nah"); if(n) n.onclick=()=>{ if(ulozNahled()) window.open(window.SPRAVA_NAHLED||"../index.html?nahled=1","_blank"); };
  const v=$("#vyd"); if(v) v.onclick=async()=>{ const nov=$("#pz").value.split("\n").map(x=>x.replace(/^[•\-]\s*/,"").trim()).filter(Boolean); if(!nov.length) return toast("Napiš aspoň jednu větu, co je nového.");
    if(!confirm("Vydat změny všem uživatelům?")) return; bezi=true; v.disabled=true; document.querySelectorAll("#hl button,#hl textarea").forEach(b=>b.disabled=true);
    try{ const r=await API.vydej({zaklad:{upravy:Z.upravy,tym:Z.tym}, upravy:rozdilProtiVychozimu(W), tym:{objections:kop(W.objections),docs:kop(W.docs)}, soubory, novinky:nov, postup:t=>$("#prub").textContent=t});
      try{ localStorage.removeItem("ovbk.nahled"); }catch(e){} prijmi(r); posledni=r.v; bezi=false; kresli(); scrollTo(0,0); }
    catch(e){ bezi=false; kresli(); const x=$("#prub"); if(x) x.innerHTML=`<span class="chy">Nevydáno. ${h(e.message)}</span>`; } };
}
/* Historie */
const datum=s=>{ const d=new Date(s); return `${d.getDate()}. ${d.getMonth()+1}. ${d.getFullYear()}`; };
function vHistorie(){ return `<h1>Vrátit starší verzi</h1><p class="m">Vrácení se nejdřív připraví jako rozepsaná změna. Uvidíš rozdíly a teprve potom ji vydáš.</p>
  <section class="card"><h2>Obsah</h2><p class="m">Vzhled, čísla, texty, námitky, partneři a dokumenty.</p>${Z.historie.map((x,i)=>`<div class="pol"><span class="t"><b>Verze ${h(x.v)} · ${datum(x.date)}</b><span>${h(x.pozn.join(" "))}</span></span>${i===0?`<span class="cip">poslední</span>`:""}<button class="btn s" data-h="${h(x.id)}">${i===0?"Zahodit rozepsané":"Připravit návrat"}</button></div>`).join("")||`<p class="m" style="margin:0">Historie začne prvním vydáním.</p>`}</section>
  <section class="card"><h2>Celá aplikace (nouze)</h2><p class="m">Použij, jen když se aplikace po zásahu programátora rozbila. Vrátí se její kód. Obsah, přístupy kolegů i kontakty zůstanou, jak jsou.</p><div id="va">${verzeApp? verzeApp.map((x,i)=>`<div class="pol"><span class="t"><b>${h(x.text)}</b><span>${datum(x.date)}</span></span>${i===0?`<span class="cip">teď</span>`:`<button class="btn s d" data-v="${i}">Vrátit sem</button>`}</div>`).join("") : `<button class="btn" id="vaN">Zobrazit starší verze aplikace</button>`}</div></section>`; }
function bHistorie(){
  document.querySelectorAll("[data-h]").forEach(b=>b.onclick=async()=>{ if(rozepsane().length && !confirm("Máš rozepsané změny. Zahodit je?")) return; b.disabled=true; b.textContent="Načítám…";
    try{ pouzij(b.dataset.h===Z.historie[0].id? {upravy:Z.upravy,tym:Z.tym} : await API.starsi(b.dataset.h)); pozn=null; posledni=null; const L=rozepsane(); if(L.length){ pozn="Návrat ke starší podobě obsahu."; sekce="vydat"; } kresli(); toast(L.length?"Připraveno. Zkontroluj rozdíly a vydej.":"Obsah je stejný jako teď zveřejněný."); }
    catch(e){ kresli(); toast(e.message); } });
  const n=$("#vaN"); if(n) n.onclick=async()=>{ n.disabled=true; n.textContent="Načítám…"; try{ verzeApp=await API.verzeAplikace(); }catch(e){ toast(e.message); } kresli(); };
  document.querySelectorAll("[data-v]").forEach(b=>b.onclick=async()=>{ const x=verzeApp[+b.dataset.v]; if(rozepsane().length) return toast("Nejdřív vydej nebo zahoď rozepsané změny."); if(!confirm(`Vrátit celou aplikaci na „${x.text}“ (${datum(x.date)})? Změna se projeví všem.`)) return;
    b.disabled=true; b.textContent="Vracím…"; try{ await API.vratAplikaci(x.sha); verzeApp=null; prijmi(await API.nacti()); kresli(); toast("Hotovo. Starší verze poběží všem během několika minut."); }catch(e){ kresli(); toast(e.message); } });
}
/* Přihlášení */
function prijmi(r){ EDITOR.vycisti(); Z=Object.assign({verze:r.v},r,{stav:stav(r.upravy,r.tym)}); W=stav(r.upravy,r.tym); soubory=[]; pozn=null; }
function vstup(err, rucne){
  const p=API.maPin() && !rucne;
  $("#app").innerHTML=`<div class="vstup card"><h1>Přihlášení</h1>${p?`<p class="m">Zadej PIN, kterým otevíráš OVB Hub.</p><label for="pi">PIN</label><input id="pi" type="password" inputmode="numeric" autocomplete="off">`
    :`<p class="m">Potřebuješ svůj osobní kód správce a GitHub token. Nikam se neuloží.</p><label for="ko">Osobní kód</label><input id="ko" autocomplete="off" placeholder="XXXXX-XXXXX"><label for="to">GitHub token</label><input id="to" type="password" autocomplete="off" placeholder="github_pat_…">`}
    <p class="chy" role="alert" style="margin:10px 0 0">${h(err||"")}</p><div class="row" style="margin-top:14px"><button class="btn p" id="go">Pokračovat</button>${API.maPin()?`<button class="btn" id="ji">${p?"Přihlásit kódem a tokenem":"Přihlásit PINem"}</button>`:""}</div></div>`;
  const go=async()=>{ const b=$("#go"); if(b.disabled) return; const a=p?[$("#pi").value.trim()]:[$("#ko").value,$("#to").value]; if(a.some(x=>!x.trim())) return; b.disabled=true; b.textContent="Načítám…";
    try{ await (p?API.pin(...a):API.kod(...a)); prijmi(await API.nacti()); kresli(); }catch(e){ console.warn(e); vstup(e.message||"Přihlášení se nepovedlo", rucne||["token","kek","data"].includes(e.kod)); } };
  $("#go").onclick=go; document.querySelectorAll(".vstup input").forEach(i=>i.onkeydown=e=>{ if(e.key==="Enter") go(); }); $(".vstup input").focus(); const j=$("#ji"); if(j) j.onclick=()=>vstup("",p);
}
addEventListener("beforeunload",e=>{ if(bezi||rozepsane().length) e.preventDefault(); });
window.SPRAVA={_stav:()=>({Z,W,soubory}), rozdilProtiVychozimu, stav};
if(!V || !window.OBSAH_SPOJ) $("#app").innerHTML=`<div class="upoz">Nejde načíst výchozí obsah (js/obsah-vychozi.js). Opravit to musí programátor, nebo vrať poslední změnu v GitHub Desktopu.</div>`;
else if(window.SPRAVA_DEMO){ API.nacti().then(r=>{ prijmi(r); kresli(); }); } else vstup();
})();
