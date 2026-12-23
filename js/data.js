/* Výchozí nastavení, datový model a pomocné funkce */
(function(){
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36)+Math.random().toString(36).slice(2));
const now = () => new Date().toISOString();
const today = () => { const d=new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); };
const addDays = (iso, n) => { const d=new Date(iso+"T12:00:00"); d.setDate(d.getDate()+n); return d.toISOString().slice(0,10); };
const fmtDate = iso => { if(!iso) return ""; const [y,m,d]=iso.slice(0,10).split("-"); return `${+d}. ${+m}. ${y}`; };
const daysTo = iso => Math.round((new Date(iso+"T12:00:00") - new Date(today()+"T12:00:00"))/86400000);
const esc = s => String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const norm = s => String(s||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").trim();
// Pohlaví: ručně zvolené p.gender ("m"/"z"), jinak odhad podle příjmení (-ová, -á) a jména (-a)
const genderOf = p => { if(!p) return ""; if(p.gender==="m"||p.gender==="z") return p.gender; const N=s=>String(s||"").toLowerCase().trim(); const l=N(p.lastName), f=N(p.firstName);
  if(l){ if(/(ová|á)$/.test(l)) return "z"; return femFirst(f)? "z" : "m"; }
  return f? (femFirst(f)? "z" : "m") : ""; };
// Ženské křestní jméno: na -a/-e kromě domácích mužských podob, nebo ze seznamu (Dagmar, Ester…)
const M_AE=new Set("nikola saša honza jirka míla láďa ilja kuba standa pepa tonda jarda franta míra zdenda olda vláďa ota jura luca rosťa jindra ruda venca kája jenda luďa mirda véna lojza vojta béďa luka joshua danda george mike steve dave andre".split(" "));
const F_X=new Set("dagmar ester esther ruth rút miriam mirjam karin karen ingrid sigrid astrid nikol nicol elen helen carmen doris iris ráchel rachel ellen vivien vivian jasmin jasmín yasmin margit edit judit judith lilian marilyn noemi naomi nelly nely betty emily lucy mary kelly sandy wendy cindy dolores ines agnes jennifer isabel anabel annabel mabel abigail elizabeth edith gertrud heidi lili lily sarah hannah deborah leah nikki".split(" "));
const femFirst=n=>{ const f=String(n||"").toLowerCase().trim().split(/\s+/).filter(w=>!/\.$/.test(w))[0]||""; return F_X.has(f) || (/(a|e)$/.test(f) && !M_AE.has(f)); };
const GENDER={m:"Muž", z:"Žena"};
// Loga institucí (img/partneri) podle názvu
const INST_LOGOS=[[/allianz/,"allianz"],[/amundi/,"amundi"],[/burin|raiffeisen stav/,"burinka"],[/conseq/,"conseq"],[/cpp|podnikatelsk/,"cpp"],[/csob|hypotecni/,"csob"],[/ceska sporitelna|^cs\b|stavebni sporitelna cs/,"cs"],[/direct/,"direct"],[/generali/,"generali"],[/\bkb\b|komercni/,"kb"],[/kooperativ/,"kooperativa"],[/mbank/,"mbank"],[/metlife/,"metlife"],[/modra pyramid|mpss/,"mpss"],[/\bnn\b/,"nn"],[/raiffeisen/,"raiffeisen"],[/unicredit/,"unicredit"],[/uniqa/,"uniqa"],[/youplus/,"youplus"],[/profi ?fp/,"profifp"]];
const instLogo = t => { const n=String(t||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,""); const m=INST_LOGOS.find(([re])=>re.test(n)); return m? "img/partneri/logo_"+m[1]+".png" : ""; };
const phoneKey = s => String(s||"").replace(/\D/g,"").slice(-9);

// Metriky, ze kterých se počítají měsíční cíle
const METRICS = [
  {id:"novy_kontakt", name:"Nové kontakty", goal:false},
  {id:"osloveni", name:"Oslovení"},
  {id:"osloveni_znovu", name:"Osloven znovu"},
  {id:"pozvani_analyza", name:"Pozvání na analýzu"},
  {id:"analyza", name:"Analýzy"},
  {id:"pozvani_ur", name:"Pozvání na ÚR"},
  {id:"ur", name:"ÚR"},
  {id:"kurz", name:"Noví v kurzu"},
  {id:"spolupracovnik", name:"Noví spolupracovníci"},
  {id:"produkt", name:"Sjednané produkty", goal:false}
];
// Zájem (CHCE / NECHCE / …) zvlášť pro roli klient a nábor: p.roles[role].interest.
// Starší kontakty mají jen společné p.interest: u náboru platí vždy, u klienta jen když už je dál než v první fázi (Kontakt).
function interestOf(p, role){
  const r=p&&p.roles&&p.roles[role]; if(!r) return "";
  if(r.interest!==undefined) return r.interest||"";
  if(!p.interest) return "";
  if(role==="nabor") return p.interest;
  const P=(window.STORE&&STORE.state&&STORE.state.settings.pipelines[role])||null, first=P&&P.stages[0]&&P.stages[0].id;
  return r.stage && r.stage!==first ? p.interest : "";
}
// Metriky, které se zobrazují v měsíčních cílech (Nové kontakty a Sjednané produkty se dál zapisují, jen se nezobrazují)
const GOAL_METRICS=METRICS.filter(m=>m.goal!==false);

function defaultSettings(){
  // Pevná ID výchozích fází – všechna nová zařízení mají stejná
  let n=0; const st = (name, metric) => ({id:"st"+(++n), name, metric:metric||""});
  return {
    updatedAt: "", // prázdné = výchozí, nikdy neupravené → při synchronizaci vždy přednost dostane verze z Disku
    pipelines: {
      klient: { name:"Klienti", stages:[
        st("Kontakt"), st("Osloven","osloveni"), st("Pozván na analýzu","pozvani_analyza"),
        st("Analýza proběhla","analyza"), st("Doporučení / řešení"), st("Klient (servis)")
      ]},
      nabor: { name:"Nábor", stages:[
        st("Kontakt"), st("Osloven","osloveni"), st("Pozván na ÚR","pozvani_ur"),
        st("ÚR proběhlo","ur"), st("Chce / Nechce / Možná"), st("V kurzu","kurz"), st("Spolupracovník","spolupracovnik")
      ]}
    },
    decisions: ["CHCE","MOŽNÁ","ZATÍM NE","NECHCE"],
    categories: ["Rodina","Přátelé","Škola","Práce","Známý","Doporučení","Klient","Ostatní"],
    statuses: ["student","zaměstnanec","OSVČ","učitel","důchodce","rodičovská","nezaměstnaný"],
    tags: ["klidný","sympaťák","aktivní","živý","mrtvý","tichý","drbna","menší drbna"],
    products: ["Životní / rizikové pojištění","Dlouhodobá péče","Majetek (domácnost, nemovitost)","Odpovědnost","POV + havarijní (auto)","DPS (penzijko)","DIP","Investice","Stavební spoření","Hypotéka","Úvěr / refinancování"],
    institutions: ["Allianz","Amundi","Conseq","ČPP","Generali","KB pojišťovna","Kooperativa","MetLife","NN","Uniqa","YOUPLUS","Jiná"],
    links: [
      {id:uid(), name:"OVB portál (Finreport)", url:"https://www.ovbportal.cz/Portal/Login2.aspx?UseSSO=1&laraRe=https%3A%2F%2Fwww.finreport.cz%2Flogin/"},
      {id:uid(), name:"ProfiPlan portál", url:"https://profiplanportal.cz/menu.php"},
      {id:uid(), name:"Rezervace kanceláře ProfiFP", url:"https://www.profifp.cz/admin/officeRoomReservation?editedLang=cs&_fid=vmky"},
      {id:uid(), name:"comecekavovb.cz", url:"https://comecekavovb.cz/"}
    ],
    customFields: [
      {id:"deti", name:"Děti", type:"checkbox"},
      {id:"auto", name:"Auto", type:"checkbox"},
      {id:"nemovitost", name:"Nemovitost", type:"checkbox"}
    ],
    closeRule: "firstNext",
    gcal: {enabled:false, calendarId:"", calendarName:"", bday:true, svatek:true},
    goals: { bj:0, osloveni:30, pozvani_analyza:10, analyza:8, pozvani_ur:8, ur:6, spolupracovnik:1, produkt:6 },
    remindDays: 30,
    lockMinutes: 5
  };
}

// Doplní do nastavení novinky (jednou; když je uživatel smaže, nevrací se). Vrací true, když něco změnila.
function migrateSettings(S){
  S.migrations=S.migrations||[]; let ch=false;
  if(!S.migrations.includes("oslZn")){
    [["klient","oslZnK"],["nabor","oslZnN"]].forEach(([role,id])=>{ const P=S.pipelines&&S.pipelines[role]; if(!P) return;
      if(P.stages.some(s=>s.id===id || norm(s.name)===norm("Osloven znovu"))) return;
      const i=P.stages.findIndex(s=>norm(s.name)===norm("Osloven"));
      P.stages.splice(i>=0?i+1:1, 0, {id, name:"Osloven znovu", metric:"osloveni_znovu"}); });
    S.migrations.push("oslZn"); ch=true;
  }
  // Fáze „Osloven znovu“ se počítá do vlastní metriky (jen tam, ne do Oslovení)
  if(!S.migrations.includes("oslZnM")){
    ["klient","nabor"].forEach(role=>{ const P=S.pipelines&&S.pipelines[role]; if(!P) return; P.stages.forEach(s=>{ if(norm(s.name)===norm("Osloven znovu") && (!s.metric||s.metric==="osloveni")) s.metric="osloveni_znovu"; }); });
    S.migrations.push("oslZnM"); ch=true;
  }
  if(!S.migrations.includes("closeFN")){ S.closeRule="firstNext"; S.migrations.push("closeFN"); ch=true; }
  archiveStages(S);
  // Pozor: migrace NESMÍ posunout updatedAt – jinak by zastaralé zařízení po aktualizaci přepsalo fáze na Disku
  return ch;
}
// Paměť všech fází, které kdy existovaly (id → název), aby šlo lidi vždy přiřadit zpět podle názvu
function archiveStages(S){
  S.stageArchive=S.stageArchive||{};
  ["klient","nabor"].forEach(r=>{ const P=S.pipelines&&S.pipelines[r]; if(!P) return; P.stages.forEach(st=>{ S.stageArchive[st.id]={role:r, name:st.name}; }); });
  S.deletedStages=S.deletedStages||[];
// Metriky, které se zobrazují v měsíčních cílech (Nové kontakty a Sjednané produkty se dál zapisují, jen se nezobrazují)
const GOAL_METRICS=METRICS.filter(m=>m.goal!==false);
}

// Uzávěrka: "last" = poslední úterý v měsíci, "firstNext" = první úterý následujícího měsíce
function closeDate(ym, rule){
  let [y,m]=ym.split("-").map(Number);
  if(rule==="firstNext"){ if(++m>12){m=1;y++;} let d=new Date(Date.UTC(y,m-1,1)); while(d.getUTCDay()!==2) d.setUTCDate(d.getUTCDate()+1); return d.toISOString().slice(0,10); }
  let d=new Date(Date.UTC(y,m,0)); while(d.getUTCDay()!==2) d.setUTCDate(d.getUTCDate()-1); return d.toISOString().slice(0,10);
}
const shiftYm=(ym,k)=>{ let [y,m]=ym.split("-").map(Number); m+=k; while(m>12){m-=12;y++;} while(m<1){m+=12;y--;} return `${y}-${String(m).padStart(2,"0")}`; };
// Uzávěrkové období, do kterého patří datum: {ym, start, end}
function closePeriod(dateIso, rule){
  let ym=dateIso.slice(0,7); if(dateIso>closeDate(ym,rule)) ym=shiftYm(ym,1);
  if(rule==="firstNext" && dateIso<=closeDate(shiftYm(ym,-1),rule)) ym=shiftYm(ym,-1);
  return {ym, start:addDays(closeDate(shiftYm(ym,-1),rule),1), end:closeDate(ym,rule)};
}
// BJ sjednané mnou v období (bez zrušených). Datum = datum sjednání, jinak den zapsání.
function bjInPeriod(people, per){
  let s=0; people.forEach(p=>(p.products||[]).forEach(pr=>{ if(pr.origin!=="moje"||pr.status==="zruseny") return; const d=pr.anniversary||pr.addedAt||""; if(d>=per.start && d<=per.end) s+=(+pr.bj||0); })); return s;
}

// Produkt je aktivní, dokud není vypovězený nebo zrušený
const prodActive = pr => !pr.status || pr.status==="aktivni";
const PROD_STATUS = {aktivni:"Aktivní", vypovezeny:"Vypovězený", zruseny:"Zrušený"};
const bjSum = p => (p.products||[]).filter(prodActive).reduce((s,x)=>s+(+x.bj||0),0);
const fmtBJ = n => (Math.round(n*100)/100).toLocaleString("cs-CZ");

// Pevná pole karty, která jde v Nastavení odebrat a vrátit (settings.hiddenFields). Údaje u lidí zůstávají.
const CARD_FIELDS=[["email","E-mail"],["birthDate","Datum narození a svátek"],["city","Město"],["address","Adresa"],["company","Firma / škola"],["status","Status"],["gender","Pohlaví"],["category","Kategorie"],["referredBy","Doporučil ho"],["tags","Povaha (štítky)"],["notes","Poznámky"]];
const fieldOn=k=>!((window.STORE&&STORE.state&&STORE.state.settings.hiddenFields)||[]).includes(k);

function newPerson(p){
  return Object.assign({
    id:uid(), createdAt:now(), updatedAt:now(), deleted:false,
    firstName:"", lastName:"", phone:"", email:"", city:"", address:"",
    company:"", status:"", category:"", source:"", tags:[],
    roles:{}, // {klient:{stage}, nabor:{stage, decision}}
    nextContact:"", nextContactNote:"", nextTaskId:"",
    notes:"", history:[], products:[],
    personality:null, custom:{}
  }, p||{});
}

function fullName(p){ return [p.firstName,p.lastName].filter(Boolean).join(" ") || "(bez jména)"; }
function initials(p){ return ((p.firstName||"?")[0]+(p.lastName||"")[0]||"").toUpperCase(); }

window.D = { CARD_FIELDS, fieldOn, genderOf, GENDER, instLogo, closeDate, closePeriod, shiftYm, bjInPeriod, prodActive, PROD_STATUS, bjSum, fmtBJ, migrateSettings, archiveStages, uid, now, today, addDays, fmtDate, daysTo, esc, norm, phoneKey, METRICS, GOAL_METRICS, interestOf, defaultSettings, newPerson, fullName, initials };
})();
