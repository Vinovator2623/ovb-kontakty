/* Import CSV: "Kontakty.csv" (export z Excelu) a formulář "Info o kontaktu".
   Slučuje podle telefonu, jinak podle jména. Duplicity spojí do jedné karty. */
(function(){
const {uid, now, norm, phoneKey, newPerson} = D;

function parseCSV(text){
  text = text.replace(/^﻿/,"");
  const first = text.split(/\r?\n/)[0]||"";
  const delim = (first.split(";").length >= first.split(",").length) ? ";" : ",";
  const rows=[]; let row=[], f="", q=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(q){
      if(c==='"'){ if(text[i+1]==='"'){f+='"';i++;} else q=false; }
      else f+=c;
    } else if(c==='"') q=true;
    else if(c===delim){ row.push(f); f=""; }
    else if(c==="\n"){ row.push(f.replace(/\r$/,"")); rows.push(row); row=[]; f=""; }
    else f+=c;
  }
  if(f!==""||row.length){ row.push(f.replace(/\r$/,"")); rows.push(row); }
  const head=(rows.shift()||[]).map(h=>h.trim());
  return rows.filter(r=>r.some(x=>String(x).trim())).map(r=>{ const o={}; head.forEach((h,i)=>o[h]=(r[i]||"").trim()); return o; });
}

const MONTHS={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
function parseDate(s){
  s=String(s||"").trim(); if(!s) return null;
  let m=s.match(/^([A-Za-z]{3})[a-z]*\s+(\d{1,2}),\s*(\d{4})/);
  let y,mo,d;
  if(m){ mo=MONTHS[m[1].toLowerCase()]; d=+m[2]; y=+m[3]; }
  else if((m=s.match(/^(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})/))){ d=+m[1]; mo=+m[2]; y=+m[3]; }
  else if((m=s.match(/^(\d{4})-(\d{2})-(\d{2})/))){ y=+m[1]; mo=+m[2]; d=+m[3]; }
  else return null;
  const dt=new Date(Date.UTC(y,mo-1,d));
  if(!mo || dt.getUTCMonth()!==mo-1 || dt.getUTCDate()!==d) return null; // neplatné datum (např. 31.6.)
  return `${y}-${String(mo).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
}
const truthy = v => ["pravda","true","ano","-1","1","yes","x"].includes(norm(v));

function stageId(settings, role, name){
  const st=settings.pipelines[role].stages.find(s=>norm(s.name)===norm(name));
  return st? st.id : settings.pipelines[role].stages[0].id;
}
function matchList(list, val){
  if(!val) return "";
  const f=list.find(x=>norm(x)===norm(val));
  if(f) return f;
  list.push(val); return val;
}
function normDecision(v){
  const n=norm(v); if(!n) return "";
  if(n==="chce") return "CHCE";
  if(n.startsWith("mozna")) return "MOŽNÁ";
  if(n.includes("zatim")||n.includes("zazim")) return "ZATÍM NE";
  if(n.includes("ne")) return "NECHCE";
  return v.toUpperCase();
}
function splitName(full){
  const parts=String(full||"").trim().split(/\s+/);
  return {firstName:parts.shift()||"", lastName:parts.join(" ")};
}

function fromKontakty(r, S){
  const p=newPerson({
    firstName:r["Jméno"]||"", lastName:r["Příjmení"]||"", company:r["Společnost"]||"",
    email:r["E-mailová adresa"]||"", phone:r["Mobil"]||"", city:r["Město"]||"",
    notes:r["Poznámky"]||"", source:r["Odkaď znám"]||""
  });
  let pos=r["Pozice"]||""; if(norm(pos)==="pracovnik") pos="zaměstnanec";
  p.status=matchList(S.statuses,pos);
  let cat=r["Kategorie"]||"";
  const kurz = norm(cat)==="je v kurzu" || norm(r["Typ spolupráce"])==="kurzista";
  if(norm(cat)==="je v kurzu") cat="";
  p.category=matchList(S.categories,cat);
  if(r["Typ člověka"]) p.tags=[matchList(S.tags,r["Typ člověka"])];
  p.custom={deti:truthy(r["Děti"]), auto:truthy(r["Auto"]), nemovitost:truthy(r["Nemovitost"])};
  p.interest=normDecision(r["CHCE/NECHCE"]);
  const ms=norm(r["Možná spolupráce"]);
  const wantK = ms===""||ms==="oboje"||ms==="klient";
  const wantN = ms===""||ms==="oboje"||ms.startsWith("spolupracovnik");
  const osl=truthy(r["Osloven"]);
  const events=[];
  const dOsl=parseDate(r["Datum oslovení"]), dPos=parseDate(r["Datum posld. Řeš."]);
  if(wantK){
    let s="Kontakt";
    if(osl) s="Osloven";
    if(truthy(r["Pozvání na analýzu"])) s="Pozván na analýzu";
    if(truthy(r["Proběhla analýza"])) s="Analýza proběhla";
    if(norm(r["Typ spolupráce"])==="klient") s="Klient (servis)";
    p.roles.klient={stage:stageId(S,"klient",s)};
  }
  if(wantN){
    let s="Kontakt";
    if(osl) s="Osloven";
    if(truthy(r["Pozvání na ÚR"])) s="Pozván na ÚR";
    if(truthy(r["Proběhlo ÚR"])) s= p.interest? "Chce / Nechce / Možná" : "ÚR proběhlo";
    if(kurz) s="V kurzu";
    p.roles.nabor={stage:stageId(S,"nabor",s)};
  }
  if(dOsl) { p.history.push({id:uid(),date:dOsl,text:"Osloven (import)"}); if(osl) events.push({metric:"osloveni",date:dOsl}); }
  if(dPos) p.history.push({id:uid(),date:dPos,text:"Poslední řešení (import)"});
  const bad=[["Datum oslovení",r["Datum oslovení"],dOsl],["Datum posld. řeš.",r["Datum posld. Řeš."],dPos]].filter(x=>x[1]&&!x[2]);
  if(bad.length) p.notes=(p.notes?p.notes+"\n":"")+bad.map(b=>`${b[0]}: ${b[1]} (neplatné datum z Excelu)`).join("\n");
  return {p, events};
}

function fromForm(r, S){
  const n=splitName(r["Jméno"]);
  const p=newPerson(Object.assign(n,{
    address:r["Address"]||"", phone:r["Mobile Number"]||"", company:r["Společnost"]||"", notes:r["Další info"]||""
  }));
  const c=parseDate(r["Submission Date"]); if(c) p.createdAt=c+"T12:00:00.000Z";
  p.status=matchList(S.statuses,r["Status"]||"");
  p.category=matchList(S.categories,r["Odkud ho/ji znám"]||"");
  p.tags=(r["Jaký je:"]||"").split(/\n|,/).map(x=>x.trim()).filter(Boolean).map(t=>matchList(S.tags,t));
  const osl=truthy(r["Osloven"]);
  const st=osl?"Osloven":"Kontakt";
  p.roles={klient:{stage:stageId(S,"klient",st)}, nabor:{stage:stageId(S,"nabor",st)}};
  const events=[{metric:"novy_kontakt",date:c||D.today()}];
  const dOsl=parseDate(r["Datum oslovení"]);
  if(dOsl){ p.history.push({id:uid(),date:dOsl,text:"Osloven (import)"}); if(osl) events.push({metric:"osloveni",date:dOsl}); }
  return {p, events};
}

// Sloučí b do a (a má přednost, prázdná pole doplní z b)
function mergeInto(a, b, S){
  ["firstName","lastName","phone","email","city","address","company","status","category","source","interest"].forEach(k=>{ if(!a[k] && b[k]) a[k]=b[k]; });
  if(b.lastName && a.lastName && b.lastName.length>a.lastName.length && norm(b.lastName).includes(norm(a.lastName))) a.lastName=b.lastName;
  a.tags=[...new Set([...(a.tags||[]),...(b.tags||[])])];
  if(b.notes && !norm(a.notes).includes(norm(b.notes))) a.notes = a.notes? a.notes+"\n---\n"+b.notes : b.notes;
  a.custom=a.custom||{}; Object.entries(b.custom||{}).forEach(([k,v])=>{ if(v && !a.custom[k]) a.custom[k]=v; });
  ["klient","nabor"].forEach(role=>{
    if(!b.roles[role]) return;
    if(!a.roles[role]) { a.roles[role]=b.roles[role]; return; }
    const st=S.pipelines[role].stages.map(s=>s.id);
    if(st.indexOf(b.roles[role].stage) > st.indexOf(a.roles[role].stage)) a.roles[role].stage=b.roles[role].stage;
  });
  const seen=new Set(a.history.map(h=>h.date+h.text));
  b.history.forEach(h=>{ if(!seen.has(h.date+h.text)) a.history.push(h); });
  if(b.createdAt < a.createdAt) a.createdAt=b.createdAt;
  a.updatedAt=now();
}

function findMatch(people, p){
  const pk=phoneKey(p.phone);
  if(pk.length>=9){ const m=people.find(x=>!x.deleted && phoneKey(x.phone)===pk); if(m) return m; }
  const nk=norm(p.firstName+" "+p.lastName);
  if(nk.length<3) return null;
  return people.find(x=>!x.deleted && (norm(x.firstName+" "+x.lastName)===nk ||
     (norm(x.firstName)===norm(p.firstName) && x.lastName && p.lastName && (norm(x.lastName).includes(norm(p.lastName))||norm(p.lastName).includes(norm(x.lastName))) && (!pk || !phoneKey(x.phone)))));
}

/** state: {settings, people, events}; texts: [{name, text}] */
function importCSV(state, texts){
  const S=state.settings, rep={files:[], created:0, merged:0, skipped:0};
  // Nejdřív Kontakty (víc sloupců), pak formulář
  const parsed=texts.map(t=>({name:t.name, rows:parseCSV(t.text)}));
  const kind=f=>{ const h=Object.keys(f.rows[0]||{}); if(h.includes("Příjmení")) return "kontakty"; if(h.includes("Mobile Number")||h.includes("Submission Date")) return "form"; return "?"; };
  parsed.sort((a,b)=>(kind(a)==="kontakty"?0:1)-(kind(b)==="kontakty"?0:1));
  parsed.forEach(f=>{
    const k=kind(f); let c=0,m=0;
    if(k==="?"){ rep.files.push({name:f.name, error:"Neznámý formát (čekám Kontakty.csv nebo Info o kontaktu)"}); return; }
    f.rows.forEach(r=>{
      const {p,events}= k==="kontakty"? fromKontakty(r,S) : fromForm(r,S);
      if(!p.firstName && !p.lastName && !p.phone){ rep.skipped++; return; }
      const ex=findMatch(state.people,p);
      let target;
      if(ex){ mergeInto(ex,p,S); target=ex; m++; }
      else { state.people.push(p); target=p; c++;
        if(k==="kontakty") events.unshift({metric:"novy_kontakt",date:(target.history.map(h=>h.date).sort()[0])||D.today()}); }
      events.forEach(e=>{
        const key=target.id+e.metric+e.date;
        if(!state.events.some(x=>x.key===key)) state.events.push({id:uid(), key, personId:target.id, metric:e.metric, date:e.date, updatedAt:now()});
      });
    });
    rep.files.push({name:f.name, kind:k, rows:f.rows.length, created:c, merged:m});
    rep.created+=c; rep.merged+=m;
  });
  S.updatedAt=now();
  return rep;
}

window.IMP = { parseCSV, parseDate, importCSV, mergeInto, findMatch };
})();
