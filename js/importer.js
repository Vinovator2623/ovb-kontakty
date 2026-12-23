/* Univerzální import kontaktů z tabulky: odhad sloupců, rozbor řádků, hledání duplicit a uložení.
   Čte js/xlsx.js, obrazovky jsou v js/import-ui.js. Vše běží jen v zařízení. */
(function(){
const {uid, now, norm, phoneKey, newPerson} = D;
const clean = s => String(s==null?"":s).replace(/\s+/g," ").trim();
const key = s => norm(s).replace(/[^a-z0-9]+/g," ").trim();
const EMPTY = /^([-–—_.?\/\s]+|n\/?a|null|nic|#n\/a|#n\/d)$/i;
const val = v => { const t=String(v==null?"":v).trim(); return EMPTY.test(t)? "" : t; };
const YES=new Set(["ano","a","yes","y","true","pravda","1","-1","x","ok","jo","hotovo","✓","✔","☑","✅"]), NO=new Set(["ne","n","no","false","nepravda","0","✗","✘","☐","❌"]);
const yn = v => { const n=norm(v); return YES.has(n)? true : NO.has(n)? false : null; };

const MONTHS={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
function parseDate(s){
  s=String(s||"").trim(); if(!s) return null;
  let m,y,mo,d;
  if((m=s.match(/^([A-Za-z]{3})[a-z]*\s+(\d{1,2}),\s*(\d{4})/))){ mo=MONTHS[m[1].toLowerCase()]; d=+m[2]; y=+m[3]; }
  else if((m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?!\d)/))){ y=+m[1]; mo=+m[2]; d=+m[3]; }
  else if((m=s.match(/^(\d{1,2})\s*[.\/-]\s*(\d{1,2})\s*[.\/-]\s*(\d{4}|\d{2})(?!\d)/))){ d=+m[1]; mo=+m[2]; y=+m[3];
    if(m[3].length===2) y+= y>(new Date().getFullYear()%100)+5? 1900 : 2000;
    if(mo>12 && d<=12) [d,mo]=[mo,d]; } // americký zápis měsíc/den
  else return null;
  if(!mo||y<1900||y>2100) return null;
  const dt=new Date(Date.UTC(y,mo-1,d));
  if(dt.getUTCMonth()!==mo-1 || dt.getUTCDate()!==d) return null; // neplatné datum (např. 31.6.)
  return `${y}-${String(mo).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
}

/* ---- Fáze procesu: podle metriky, u fází bez metriky podle názvu ---- */
const STAGES={
  "klient:osloven":["osloveni"], "klient:pozvan":["pozvani_analyza"], "klient:analyza":["analyza"], "klient:reseni":[null,/doporuc|reseni/], "klient:servis":[null,/servis|^klient/],
  "nabor:osloven":["osloveni"], "nabor:pozvan":["pozvani_ur"], "nabor:ur":["ur"], "nabor:kurz":["kurz"], "nabor:spolupracovnik":["spolupracovnik"]
};
function stageIndex(S, k){ const role=k.split(":")[0], [met,re]=STAGES[k]; return S.pipelines[role].stages.findIndex(s=> met? s.metric===met : re.test(norm(s.name))); }
const stageByName=(S,role,v)=>S.pipelines[role].stages.findIndex(s=>norm(s.name)===norm(v));

/* ---- Kam může sloupec patřit ---- */
const TARGETS=[
  ["Jméno a kontakt",[["fullFL","Jméno a příjmení (Jan Novák)"],["fullLF","Příjmení a jméno (Novák Jan)"],["firstName","Jméno"],["lastName","Příjmení"],["phone","Telefon"],["email","E-mail"],["city","Město"],["address","Adresa"]]],
  ["O člověku",[["birthDate","Datum narození"],["gender","Pohlaví"],["company","Firma / škola"],["status","Status (student, zaměstnanec…)"],["category","Kategorie (odkud ho znám)"],["tags","Povaha (štítky)"],["notes","Poznámka"]]],
  ["Proces",[["coop","Typ spolupráce (klient / spolupracovník)"],["osl","Osloven (ano/ne)"],["st:klient:pozvan","Pozván na analýzu"],["st:klient:analyza","Analýza proběhla"],["st:klient:reseni","Doporučení / řešení"],["st:klient:servis","Je klient"],["st:nabor:osloven","Spolupráce nabídnuta"],["st:nabor:pozvan","Pozván na ÚR"],["st:nabor:ur","ÚR proběhlo"],["st:nabor:kurz","V kurzu"],["st:nabor:spolupracovnik","Je spolupracovník"],["stage:klient","Název fáze – klient"],["stage:nabor","Název fáze – nábor"],["interest","Zájem (chce / nechce)"],["interest:klient","Zájem – klient"],["interest:nabor","Zájem – nábor"]]],
  ["Data",[["dOsl","Datum oslovení"],["dLast","Datum posledního řešení"],["nextContact","Datum dalšího kontaktu"],["created","Datum přidání"]]]
];
const MULTI=new Set(["phone","email","address","notes","tags","new","skip"]); // víc sloupců může mířit do stejného místa
const SENS=/rodne cislo|^rc$|cislo op|obcansk|cislo smlouv|cislo pojistk|cislo uctu|bankovni|iban|zdravotni|diagnoz|nemoc|heslo/;
const PREFIX=n=>"custom:"+n;

// Podíl neprázdných hodnot, které splní podmínku
const share=(a,f)=>a.length? a.filter(f).length/a.length : 0;
const isPhone=v=>{ const d=v.replace(/\D/g,""); return /^[+\d\s()\/.-]+$/.test(v) && !parseDate(v) && d.length>=9 && d.length<=14; };
const isMail=v=>/^\S+@\S+\.\S+$/.test(v);
const flagLike=v=>yn(v)!==null||!!parseDate(v);

function guessOne(k, vals, S, hasLast){
  const cf=S.customFields.find(f=>key(f.name)===k); if(cf) return PREFIX(cf.id);
  const flags=!vals.length||share(vals,flagLike)>=.7, dates=!vals.length||share(vals,v=>!!parseDate(v))>=.5;
  const two=share(vals,v=>clean(v).split(" ").length>=2)>=.5;
  const st=(role)=>share(vals,v=>stageByName(S,role,v)>=0)>=.5;
  if(/e ?mail|^mail/.test(k)) return "email";
  if(/\b(tel|telefon\w*|mobil\w*|mobile|phone|gsm)\b/.test(k)) return "phone";
  if(/^(prijmeni( a)? jmeno)$/.test(k)) return "fullLF";
  if(/^(jmeno( a)? prijmeni|cele jmeno|full name)$/.test(k)) return "fullFL";
  if(/^(prijmeni|last name|surname|family name)$/.test(k)) return "lastName";
  if(/^(krestni|krestni jmeno|first name|given name)$/.test(k)) return "firstName";
  if(/^(jmeno|name|osoba|kontakt|kdo|klient|spolupracovnik|jmeno klienta|jmeno kontaktu)$/.test(k) && !(/klient$|spolupracovnik/.test(k)&&(flags||st("klient")||st("nabor")))){
    if(k==="jmeno"||k==="name") return !hasLast&&(two||!vals.length)? "fullFL" : "firstName";
    if(two) return "fullFL"; }
  if(/faze/.test(k)||/^(stav|status)$/.test(k)){ const n=/nabor/.test(k); if(st(n?"nabor":"klient")) return n?"stage:nabor":"stage:klient"; if(!n&&st("nabor")) return "stage:nabor"; }
  if(/naroz|birth/.test(k)) return dates? "birthDate" : "";
  if(/^datum.*oslov|^osloven.*(datum|kdy)/.test(k)) return dates? "dOsl" : "";
  if(/dalsi (kontakt|schuzk|krok)|pristi|pripomen|zavolat|termin kontaktu/.test(k)) return dates&&vals.length? "nextContact" : "";
  if(/analyz/.test(k)) return flags? (/pozv|domluv|termin/.test(k)?"st:klient:pozvan":"st:klient:analyza") : "";
  if(/\bur\b/.test(k)) return flags? (/pozv|domluv|termin/.test(k)?"st:nabor:pozvan":"st:nabor:ur") : "";
  if(/submission date|^pridan|datum pridani|datum zapisu/.test(k)) return dates? "created" : "";
  if(/^(datum|posledni).*(reseni|res|schuzk|kontakt|jednani|hovor)/.test(k)) return dates? "dLast" : "";
  if(/nabidnut|nabidka spoluprace/.test(k)) return flags? "st:nabor:osloven" : "";
  if(/typ spoluprac|mozn\w* spoluprac|^role$/.test(k)) return share(vals,v=>/klient|spoluprac|nabor|oboj/.test(norm(v)))>=.5||!vals.length? "coop" : "";
  if(/^zajem klient/.test(k)) return "interest:klient";
  if(/^zajem nabor/.test(k)) return "interest:nabor";
  if(/^chce|^zajem$|^rozhodnuti$/.test(k)) return "interest";
  if(/^(osloven\w*|kontaktovan\w*|volano|volal jsem)$/.test(k)) return flags? "osl" : "";
  if(/kurz/.test(k)) return flags? "st:nabor:kurz" : "";
  if(/^(je )?(spolupracovnik|v tymu|ve spolupraci)$/.test(k)) return flags? "st:nabor:spolupracovnik" : "";
  if(/^(je )?klient$/.test(k)) return flags? "st:klient:servis" : "";
  if(/^doporuceni( reseni)?$/.test(k)) return flags? "st:klient:reseni" : "";
  if(/adres|bydlist|address|\bulice\b|\bpsc\b/.test(k)) return "address";
  if(/\bmesto\b|\bobec\b|^city$/.test(k)) return "city";
  if(/\bfirma\b|spolecnost|\bskola\b|zamestnavatel|company/.test(k)) return "company";
  if(/^(status|pozice|povolani|zamestnani|profese|prace)$/.test(k)) return "status";
  if(/odkud|odkad|kategorie|^skupina$|^zdroj$/.test(k)) return "category";
  if(/typ cloveka|povaha|jaky je|jaka je|stitk/.test(k)) return "tags";
  if(/pohlavi|^gender$/.test(k)) return "gender";
  if(/pozn|^note|komentar|dalsi info|^info$/.test(k)) return "notes";
  return "";
}

/* Řádek s názvy sloupců: mezi prvními 15 ten, kde pozná nejvíc názvů. -1 = tabulka je bez názvů. */
function headerRow(rows, S){
  let best=-1, bs=0;
  rows.slice(0,15).forEach((r,i)=>{
    const cells=r.map(val).filter(Boolean); if(!cells.length||cells.some(c=>isPhone(c)||isMail(c))) return;
    const hasLast=cells.some(c=>key(c)==="prijmeni");
    const s=cells.filter(c=>guessOne(key(c),[],S,hasLast)).length; if(s>bs){ bs=s; best=i; } });
  if(best>=0) return best;
  const i=rows.findIndex(r=>r.some(c=>val(c))), r=(rows[i]||[]).map(val).filter(Boolean), next=(rows[i+1]||[]).map(val);
  return r.length>1 && !r.some(c=>/\d{3}/.test(c)||isMail(c)) && next.some(c=>isPhone(c)||isMail(c))? i : -1;
}
const letter=i=>{ let s=""; i++; while(i){ s=String.fromCharCode(65+(i-1)%26)+s; i=Math.floor((i-1)/26); } return s; };
const width=rows=>rows.reduce((m,r)=>Math.max(m,r.length),0);
const nameKnown=t=>!!(window.NAMEDAYS&&NAMEDAYS.of(t));
// Je v celém jménu napřed příjmení?
function lastFirst(vals){
  let fl=0, lf=0;
  vals.forEach(v=>{ const t=clean(v).split(" "); if(t.length<2) return; if(/,$/.test(t[0])){ lf+=2; return; }
    const a=t[0], b=t[t.length-1]; if(/ová$|ova$/i.test(a)) lf++; else if(/ová$|ova$/i.test(b)) fl++; else if(nameKnown(a)&&!nameKnown(b)) fl++; else if(nameKnown(b)&&!nameKnown(a)) lf++; });
  return lf>fl;
}
function fieldType(vals){
  if(!vals.length) return "text";
  if(vals.every(v=>yn(v)!==null) && vals.some(v=>!/^-?[01]$/.test(v))) return "checkbox";
  if(vals.every(v=>!!parseDate(v))) return "date";
  if(vals.every(v=>/^-?(0|[1-9]\d{0,9})([.,]\d+)?$/.test(v))) return "number";
  return "text";
}
/* Odhad pro každý sloupec: {i, head, target, type, filled, sample, sens} */
function guess(rows, hdr, S){
  const heads=hdr>=0? rows[hdr] : [], data=rows.slice(hdr+1), n=width(rows), used=new Set();
  const hasLast=heads.some(x=>key(x)==="prijmeni"), out=[];
  for(let i=0;i<n;i++){
    const vals=data.map(r=>val(r[i])).filter(Boolean), head=clean(heads[i]);
    if(!head && !vals.length) continue;
    const k=key(head), sens=SENS.test(k); let t="";
    if(sens||!vals.length) t="skip"; // prázdné sloupce a citlivé údaje se samy nenahrávají
    else { t=k? guessOne(k,vals,S,hasLast) : "";
      if(!t && !k){ if(share(vals,isMail)>=.6) t="email"; else if(share(vals,isPhone)>=.6) t="phone"; }
      if(t==="fullFL" && lastFirst(vals)) t="fullLF";
      if(t && !MULTI.has(t) && used.has(t)) t="";
      if(!t) t="new"; }
    used.add(t);
    out.push({i, head:head||"Sloupec "+letter(i), named:!!head, target:t, type:fieldType(vals), filled:vals.length, sample:[...new Set(vals)].slice(0,3), sens});
  }
  // Žádný sloupec se jménem: vezmi první, který vypadá jako jména lidí
  if(!out.some(c=>/^(full|firstName|lastName)/.test(c.target))){
    const c=out.find(c=>["new","notes"].includes(c.target) && share(data.map(r=>val(r[c.i])).filter(Boolean),v=>{ const t=clean(v).split(" "); return t.length>=2&&t.length<=4&&!/\d/.test(v)&&t.some(nameKnown); })>=.5);
    if(c) c.target=lastFirst(data.map(r=>val(r[c.i])).filter(Boolean))? "fullLF" : "fullFL";
  }
  return out;
}

/* ---- Rozbor hodnot ---- */
const TITLE=/^((ing|mgr|bc|mudr|judr|phdr|rndr|mvdr|paeddr|pharmdr|mba|csc|bca|mga)\.?|(doc|prof|dr|dis|arch|et|ph\.?d|th\.?d|ll\.?m|drsc)\.)$/i;
const capital=s=> s===s.toLowerCase()||(s===s.toUpperCase()&&s.length>3)? s.toLowerCase().replace(/(^|[\s\-'(])(\p{L})/gu,(m,a,b)=>a+b.toUpperCase()) : s;
function splitName(full, order){
  let s=clean(full); if(/\s(a|\+|&)\s|\//.test(s)) return {firstName:"", lastName:capital(s), titles:[]}; // dva lidé v jedné buňce: jméno nechat celé
  const comma=s.match(/^([^,]+),\s*(.+)$/);
  let t=s.replace(/,/g," ").split(/\s+/).filter(x=>!/^(pan|paní|p\.)$/i.test(x)); const titles=t.filter(x=>TITLE.test(x)); t=t.filter(x=>!TITLE.test(x));
  if(!t.length) return {firstName:"", lastName:capital(s), titles:[]};
  let first, last;
  if(comma && !TITLE.test(comma[2].split(/\s+/)[0])) order="LF";
  if(t.length===1){ first=t[0]; last=""; if(/ová$/i.test(first)) [first,last]=["",first]; }
  else if(order==="LF"){ first=t.pop(); last=t.join(" "); }
  else { first=t.shift(); last=t.join(" "); }
  const cap=capital(clean(first+" "+last)); // velká písmena jen když je celé jméno malými nebo velkými
  return first? {firstName:cap.slice(0,first.length), lastName:cap.slice(first.length).trim(), titles} : {firstName:"", lastName:cap, titles};
}
function fmtPhone(v){
  let d=v.replace(/[^\d+]/g,"").replace(/^00/,"+"); if(/^420\d{9}$/.test(d)) d="+"+d;
  d=d.replace(/^\+420(?=\d{9}$)/,"");
  if(/^\d{9}$/.test(d)) return d.replace(/(\d{3})(\d{3})(\d{3})/,"$1 $2 $3");
  if(/^\+\d{3}\d{9}$/.test(d)) return d.replace(/(\+\d{3})(\d{3})(\d{3})(\d{3})/,"$1 $2 $3 $4");
  return clean(v);
}
// Víc čísel v jedné buňce: „777 123 456, 602…“
function phones(v){
  if(/^\d+([.,]\d+)?e\+?\d+$/i.test(v)) v=String(Math.round(Number(v.replace(",","."))));
  const parts=v.split(/[,;\/\n]| nebo | a /).map(clean).filter(Boolean);
  return parts.length>1&&parts.every(x=>x.replace(/\D/g,"").length>=9)? parts.map(fmtPhone) : [fmtPhone(v)];
}
function decision(v,S){
  const n=norm(v), ex=S.decisions.find(d=>norm(d)===n); if(ex) return ex;
  const d=x=>S.decisions.find(y=>norm(y)===x)||"";
  if(yn(v)===true||n==="chce") return d("chce");
  if(/^mozna/.test(n)) return d("mozna");
  if(/^zatim ne/.test(n)) return d("zatim ne");
  if(yn(v)===false||/^(nechce|nema zajem)/.test(n)) return d("nechce");
  return "";
}
function listItem(list, v, adds, name){
  const f=list.find(x=>norm(x)===norm(v)); if(f) return f;
  const t=v[0].toUpperCase()+v.slice(1), w= name==="categories"? t : v; list.push(w); adds[name].push(w); return w;
}

/* Připraví nahrání, nic neukládá. opts.roles: "both" | "klient" | "nabor" (když tabulka sama neříká) */
function plan(state, rows, hdr, cols, opts){
  const S=JSON.parse(JSON.stringify(state.settings)), adds={categories:[], statuses:[], tags:[], fields:[], unhide:[]}, today=D.today();
  const use=cols.filter(c=>c.target!=="skip").map(c=>{
    if(c.target!=="new") return c;
    const same=S.customFields.find(f=>key(f.name)===key(c.head)); if(same) return Object.assign({},c,{target:PREFIX(same.id)});
    // dřív odebrané pole stejného jména se vrátí i se starými hodnotami
    const old=(S.removedFields||[]).find(f=>key(f.name)===key(c.head));
    const f=old||{id:"cf_"+uid().slice(0,8), name:c.head[0].toUpperCase()+c.head.slice(1), type:c.type};
    S.customFields.push(f); adds.fields.push(f); return Object.assign({},c,{target:PREFIX(f.id)}); });
  const items=[]; let skipped=0;
  const idx=indexOf(state.people.filter(p=>!p.deleted));
  rows.slice(hdr+1).forEach((r,ri)=>{
    const p=newPerson(), notes=[], warn=[], best={klient:-1,nabor:-1}, want=new Set(), hist=[]; let osl=false, dOsl="", hasCoop=false, multi={address:[]}, titles=[];
    const note=(c,v)=>notes.push(`${c.head}: ${v}`), up=(role,i)=>{ if(i>best[role]) best[role]=i; };
    use.forEach(c=>{
      const v=val(r[c.i]); if(!v) return; const t=c.target;
      if(t==="fullFL"||t==="fullLF"){ const n=splitName(v,t==="fullLF"?"LF":"FL"); p.firstName=p.firstName||n.firstName; p.lastName=p.lastName||n.lastName; titles.push(...n.titles); if(/\s(a|\+|&)\s|\//.test(v)) warn.push("možná dva lidé v jednom řádku"); }
      else if(t==="firstName"||t==="lastName") p[t]=capital(clean(v));
      else if(t==="phone"){ phones(v).forEach(x=>{ if(!p.phone) p.phone=x; else if(phoneKey(x)!==phoneKey(p.phone)) notes.push("Další telefon: "+x); }); }
      else if(t==="email"){ if(!p.email) p.email=v; else if(norm(v)!==norm(p.email)) notes.push("Další e-mail: "+v); }
      else if(t==="address") multi.address.push(v);
      else if(t==="city"||t==="company") p[t]=v;
      else if(t==="status") p.status=listItem(S.statuses,v,adds,"statuses");
      else if(t==="category") p.category=listItem(S.categories,v,adds,"categories");
      else if(t==="tags") v.split(/[\n,;]/).map(clean).filter(Boolean).forEach(x=>{ const g=listItem(S.tags,x,adds,"tags"); if(!p.tags.includes(g)) p.tags.push(g); });
      else if(t==="notes") notes.push(v);
      else if(t==="gender"){ const n=norm(v); if(/^(m|muz|male)$/.test(n)) p.gender="m"; else if(/^(z|zena|f|female)$/.test(n)) p.gender="z"; else note(c,v); }
      else if(["birthDate","nextContact","dOsl","dLast","created"].includes(t)){ const d=parseDate(v);
        if(!d){ note(c,v); warn.push(`${c.head}: nečitelné datum`); return; }
        if(t==="birthDate"){ if(d>today) note(c,v); else p.birthDate=d; } else if(t==="nextContact"){ if(d>=today) p.nextContact=d; else note(c,D.fmtDate(d)); } else if(t==="created"){ if(d<=today) p.createdAt=d+"T12:00:00.000Z"; }
        else if(t==="dOsl"){ if(d<=today){ osl=true; dOsl=d; hist.push([d,"Osloven (import)"]); } else note(c,D.fmtDate(d)); }
        else hist.push([d,"Poslední řešení (import)"]); }
      else if(t==="coop"){ const n=norm(v), both=/oboj/.test(n), k=both||/klient/.test(n), s=both||/spoluprac|nabor/.test(n); if(k) want.add("klient"); if(s) want.add("nabor"); if(k||s) hasCoop=true; else note(c,v); }
      else if(t==="osl"){ const d=parseDate(v), b=yn(v); if(d&&d<=today){ osl=true; dOsl=dOsl||d; hist.push([d,"Osloven (import)"]); } else if(b) osl=true; else if(b===null) note(c,v); }
      else if(t.startsWith("st:")){ let k=t.slice(3); const role=k.split(":")[0], d=parseDate(v), b=yn(v);
        if(d){ if(d>today){ note(c,D.fmtDate(d)); if(k==="klient:analyza") k="klient:pozvan"; else if(k==="nabor:ur") k="nabor:pozvan"; else if(!/pozvan/.test(k)) return; } else hist.push([d,c.head+" (import)"]); }
        else if(b===null){ note(c,v); return; } else if(!b) return;
        const i=stageIndex(S,k); if(i>=0){ up(role,i); want.add(role); } else note(c,v); }
      else if(t.startsWith("stage:")){ const role=t.slice(6), i=stageByName(S,role,v); if(i>=0){ up(role,i); want.add(role); } else note(c,v); }
      else if(t.startsWith("interest")){ const d=decision(v,S), role=t.split(":")[1]; if(!d) note(c,v); else if(role) p["_i_"+role]=d; else p.interest=d; }
      else if(t.startsWith("custom:")){ const f=S.customFields.find(x=>x.id===t.slice(7)); if(!f) return;
        if(f.type==="checkbox"){ const b=yn(v); p.custom[f.id]= b!==false; if(b===null) note(c,v); }
        else if(f.type==="date"){ const d=parseDate(v); if(d) p.custom[f.id]=d; else note(c,v); }
        else if(f.type==="number"){ const x=v.replace(/\s/g,"").replace(",","."); if(isFinite(x)) p.custom[f.id]=x; else note(c,v); }
        else { p.custom[f.id]=parseDate(v)===v? D.fmtDate(v) : v; if(f.type==="select"){ f.options=f.options||[]; if(!f.options.includes(v)){ f.options.push(v); (adds.options=adds.options||[]).push([f.id,v]); } } } }
    });
    if((!p.firstName&&!p.lastName&&!p.phone&&!p.email) || /^(celkem|soucet|total)\b/.test(norm(p.firstName||p.lastName))){ if(r.some(x=>val(x))) skipped++; return; }
    if(!p.firstName&&!p.lastName){ warn.push("chybí jméno"); p.firstName=p.email.split("@")[0]||""; }
    if(p.phone && phoneKey(p.phone).length<9) warn.push("telefon nemá 9 číslic");
    if(titles.length) notes.unshift("Titul: "+titles.join(" "));
    p.address=multi.address.join(", "); p.notes=notes.join("\n");
    // Role: z tabulky; „typ spolupráce“ rozhoduje, jinak volba nahoře. Fáze podle nejdál dosaženého kroku.
    if(!hasCoop) (opts.roles==="both"?["klient","nabor"]:[opts.roles]).forEach(x=>want.add(x));
    want.forEach(role=>{ if(osl) up(role,stageIndex(S,role+":osloven")); p.roles[role]={stage:S.pipelines[role].stages[Math.max(0,best[role])].id}; const it=p["_i_"+role]; if(it) p.roles[role].interest=it; });
    delete p._i_klient; delete p._i_nabor;
    hist.sort((a,b)=>b[0].localeCompare(a[0])).forEach(([date,text])=>p.history.push({id:uid(),date,text}));
    const m=match(idx,p); idx.add(p);
    items.push({row:hdr+ri+2, p, dOsl, warn, match:m&&m.x, why:m?m.why:"", act: m? (m.sure?"merge":"new") : "new", sure:!m||m.sure});
  });
  // Skryté pevné pole, které tabulka plní, se zase ukáže
  use.forEach(c=>{ if((S.hiddenFields||[]).includes(c.target)) adds.unhide.push(c.target); });
  return {items, skipped, adds};
}

/* ---- Duplicity ---- */
const nameKey=p=>norm(p.firstName+" "+p.lastName).split(/\s+/).filter(Boolean).sort().join(" ");
function indexOf(people){
  const ph=new Map(), nm=new Map(), put=(m,k,p)=>{ if(!k) return; if(!m.has(k)) m.set(k,[]); m.get(k).push(p); };
  const ix={ph, nm, add(p){ const k=phoneKey(p.phone); if(k.length===9) put(ph,k,p); put(nm,nameKey(p),p); }};
  people.forEach(p=>ix.add(p)); return ix;
}
/* Jistá shoda: stejný telefon i jméno, nebo stejné celé jméno a aspoň jeden bez telefonu. Ostatní rozhodne uživatel. */
function match(ix,p){
  const pk=phoneKey(p.phone), nk=nameKey(p), A=(pk.length===9&&ix.ph.get(pk))||[], f=norm(p.firstName);
  const good=A.find(x=>nameKey(x)===nk) || A.find(x=>!nk||!nameKey(x)||(f&&norm(x.firstName)===f));
  if(good) return {x:good, sure:true, why:"stejný telefon"};
  if(A.length) return {x:A[0], sure:false, why:"stejný telefon, ale jiné jméno"};
  const B=(nk&&ix.nm.get(nk))||[]; if(!B.length) return null;
  const free=B.find(x=>pk.length<9||phoneKey(x.phone).length<9);
  if(free) return nk.includes(" ")? {x:free, sure:true, why:"stejné jméno"} : {x:free, sure:false, why:"stejné jméno, ale jen jedno slovo"};
  return {x:B[0], sure:false, why:"stejné jméno, ale jiný telefon"};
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

const KEEP={phone:"Další telefon", email:"Další e-mail", city:"Město", address:"Adresa", company:"Firma / škola"};
// Sloučení při importu: co už v aplikaci je, zůstane; prázdné se doplní a odlišný údaj se připíše do poznámky
function mergeImport(a, b, S){
  const extra=[];
  Object.entries(KEEP).forEach(([k,n])=>{ if(a[k]&&b[k]&&(k==="phone"? phoneKey(a[k])!==phoneKey(b[k]) : norm(a[k])!==norm(b[k]))) extra.push(`${n}: ${b[k]}`); });
  Object.entries(b.custom).forEach(([id,v])=>{ const o=a.custom&&a.custom[id]; if(o&&v&&typeof v!=="boolean"&&String(o)!==String(v)){ const f=S.customFields.find(x=>x.id===id); extra.push(`${f?f.name:"Údaj"}: ${v}`); } });
  const own=new Set(norm(a.notes).split("\n").map(clean)), add=[...b.notes.split("\n"),...extra].filter(l=>l.trim()&&!own.has(clean(norm(l))));
  const ln=a.lastName; mergeInto(a, Object.assign({},b,{notes:add.join("\n")}), S); if(ln) a.lastName=ln;
  ["birthDate","gender","nextContact"].forEach(k=>{ if(!a[k]&&b[k]) a[k]=b[k]; });
  ["klient","nabor"].forEach(r=>{ if(a.roles[r]&&b.roles[r]&&b.roles[r].interest&&!D.interestOf(a,r)) a.roles[r].interest=b.roles[r].interest; });
}
/* Uloží připravený plán do dat. Vrací souhrn a funkci pro vrácení importu. */
function commit(state, pl){
  const S=state.settings, before=JSON.parse(JSON.stringify({people:state.people, events:state.events, settings:S}));
  const A=pl.adds;
  ["categories","statuses","tags"].forEach(k=>A[k].forEach(v=>{ if(!S[k].some(x=>norm(x)===norm(v))) S[k].push(v); }));
  A.fields.forEach(f=>{ if(!S.customFields.some(x=>x.id===f.id)) S.customFields.push(f); });
  (A.options||[]).forEach(([id,v])=>{ const f=S.customFields.find(x=>x.id===id); if(f){ f.options=f.options||[]; if(!f.options.includes(v)) f.options.push(v); } });
  if(A.fields.length&&S.removedFields) S.removedFields=S.removedFields.filter(f=>!A.fields.some(x=>x.id===f.id));
  if(A.unhide.length) S.hiddenFields=S.hiddenFields.filter(k=>!A.unhide.includes(k));
  const inState=new Set(state.people), into=new Map(), rep={created:0, merged:0, skipped:0};
  const ev=(p,metric,date)=>{ const k=p.id+metric+date; if(!state.events.some(x=>x.key===k&&!x.deleted)) state.events.push({id:uid(), key:k, personId:p.id, metric, date, updatedAt:now()}); };
  pl.items.forEach(it=>{
    if(it.act==="skip"){ rep.skipped++; return; }
    let t=null; if(it.act==="merge"&&it.match){ t=into.get(it.match)||it.match; if(!inState.has(t)) t=null; }
    if(t){ mergeImport(t,it.p,S); into.set(it.p,t); rep.merged++; }
    else { t=it.p; t.updatedAt=now(); state.people.push(t); inState.add(t); rep.created++; ev(t,"novy_kontakt",(t.history.map(x=>x.date).sort()[0])||D.today()); }
    if(it.dOsl) ev(t,"osloveni",it.dOsl);
  });
  S.updatedAt=now();
  const touched=new Map(state.people.map(p=>[p.id,p.updatedAt]));
  rep.undo=()=>{ // návrat ke stavu před importem; nové karty se označí jako smazané, aby zmizely i z ostatních zařízení
    const t=now(), was=new Map(before.people.map(p=>[p.id,p])), evs=new Set(before.events.map(e=>e.id));
    state.people=state.people.map(p=>{ const o=was.get(p.id); if(!o) return touched.has(p.id)? Object.assign(p,{deleted:true,updatedAt:t}) : p; return p.updatedAt===o.updatedAt||p.updatedAt!==touched.get(p.id)? p : Object.assign(o,{updatedAt:t}); });
    state.events.forEach(e=>{ if(!evs.has(e.id)){ e.deleted=true; e.updatedAt=t; } });
    ["categories","statuses","tags","customFields","removedFields","hiddenFields"].forEach(k=>{ if(before.settings[k]) S[k]=before.settings[k]; else delete S[k]; }); S.updatedAt=t;
  };
  return rep;
}

window.IMP = { parseDate, headerRow, guess, plan, commit, mergeInto, findMatch, TARGETS, MULTI, letter };
})();
