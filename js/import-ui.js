/* Obrazovky importu kontaktů (#/import): soubor → sloupce → kontrola → hotovo. Rozdělaný import je jen v paměti. */
(function(){
const h=D.esc, S=()=>STORE.settings(), $=s=>document.querySelector(s);
const NEW0={step:1, file:"", sheets:[], si:0, hdr:0, cols:[], roles:"both", plan:null, rep:null, err:"", busy:false, show:60};
let st=Object.assign({},NEW0);
const plural=(n,a,b,c)=>n+" "+(n===1?a:n>1&&n<5?b:c);
const rows=()=>st.sheets[st.si].rows;

function setSheet(i){ st.si=i; st.hdr=IMP.headerRow(rows(),S()); st.cols=IMP.guess(rows(),st.hdr,S());
  const n=D.norm(st.sheets[i].name), k=/klient/.test(n), s=/spoluprac|nabor/.test(n); st.roles= k&&!s?"klient": s&&!k?"nabor":"both"; }
async function load(file){
  st=Object.assign({},NEW0,{busy:true}); APP.render();
  try{ st.sheets=await XL.read(file); st.file=file.name;
    // napřed list, kde je nejvíc poznaných sloupců a lidí
    let best=0, bs=-1; st.sheets.forEach((s,i)=>{ const c=IMP.guess(s.rows,IMP.headerRow(s.rows,S()),S()), v=c.filter(x=>!["new","skip"].includes(x.target)).length*1000+Math.min(999,s.rows.length); if(v>bs){ bs=v; best=i; } });
    setSheet(best); st.step=2;
  }catch(e){ st.err=e.message||"Soubor nejde přečíst."; }
  st.busy=false; if(STORE.isUnlocked()&&location.hash.startsWith("#/import")) APP.render();
}
const steps=()=>`<div class="imsteps">${["Soubor","Sloupce","Kontrola","Hotovo"].map((n,i)=>`<span class="${st.step===i+1?"on":st.step>i+1?"ok":""}"><i>${st.step>i+1?ic("check"):i+1}</i>${n}</span>`).join("")}</div>`;

/* ---- 1. soubor ---- */
function v1(){ return `<section class="card">
  <h2>Vyber tabulku s kontakty</h2>
  <p class="muted">Excel (.xlsx) nebo CSV, jakkoliv uspořádané. Aplikace sama odhadne, co je v kterém sloupci, a než cokoliv uloží, ukáže ti to ke kontrole.</p>
  <label class="imdrop" id="imDrop">${ic("sheet")}<b>${st.busy?"Čtu tabulku…":"Vybrat soubor"}</b><span class="small muted">nebo ho sem přetáhni</span><input type="file" id="imFile" class="imfile" accept=".xlsx,.xlsm,.csv,.txt,.tsv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ${st.busy?"disabled":""}></label>
  ${st.err?`<p class="imwarn" role="alert">${ic("alert")} <span>${h(st.err)}</span></p>`:""}
  <p class="small muted">${ic("lock")} Tabulka se čte jen v tomhle zařízení, nikam se neposílá. Uloží se jen kontakty, které potvrdíš.</p></section>`; }

/* ---- 2. sloupce ---- */
function targetSel(c){
  const cf=S().customFields, o=(v,n)=>`<option value="${h(v)}" ${c.target===v?"selected":""}>${h(n)}</option>`;
  return `<select data-imt="${c.i}" aria-label="Kam patří sloupec ${h(c.head)}">${o("skip","Nenahrávat")}${o("new","Nové pole „"+c.head+"“")}${IMP.TARGETS.map(([g,l])=>`<optgroup label="${g}">${l.map(([v,n])=>o(v,n)).join("")}</optgroup>`).join("")}${cf.length?`<optgroup label="Vlastní pole">${cf.map(f=>o("custom:"+f.id,f.name)).join("")}</optgroup>`:""}</select>`; }
const NT={text:"text",number:"číslo",date:"datum",checkbox:"ano/ne"};
function problems(){
  const t=st.cols.map(c=>c.target), out=[];
  if(!t.some(x=>/^(fullFL|fullLF|firstName|lastName|phone|email)$/.test(x))) out.push("Vyber aspoň sloupec se jménem, telefonem nebo e-mailem.");
  const dup=[...new Set(t.filter((x,i)=>!IMP.MULTI.has(x)&&t.indexOf(x)!==i))].map(x=>{ const cs=st.cols.filter(c=>c.target===x).map(c=>"„"+c.head+"“"); return `Sloupce ${cs.join(" a ")} míří do stejného místa. Jeden z nich změň.`; });
  return out.concat(dup); }
function v2(){
  const R=rows(), pr=problems(), nw=st.cols.filter(c=>c.target==="new").length, sens=st.cols.filter(c=>c.sens);
  const coop=st.cols.some(c=>c.target==="coop");
  return `<section class="card"><h2>${h(st.file)}</h2>
    <div class="grid g2">${st.sheets.length>1?`<div><label>List</label><select id="imSheet">${st.sheets.map((s,i)=>`<option value="${i}" ${i===st.si?"selected":""}>${h(s.name)} (${plural(s.rows.length,"řádek","řádky","řádků")})</option>`).join("")}</select></div>`:""}
    <div><label>Názvy sloupců jsou</label><select id="imHdr"><option value="-1" ${st.hdr<0?"selected":""}>nikde, tabulka je nemá</option>${R.slice(0,15).map((r,i)=>r.some(Boolean)?`<option value="${i}" ${st.hdr===i?"selected":""}>na řádku ${i+1}: ${h(r.filter(Boolean).slice(0,3).join(", ").slice(0,40))}</option>`:"").join("")}</select></div>
    <div><label>${coop?"Když u člověka chybí typ spolupráce, zařadit ho jako":"Zařadit lidi jako"}</label><select id="imRoles">${[["both","klient i nábor"],["klient","jen klient"],["nabor","jen nábor"]].map(([k,n])=>`<option value="${k}" ${st.roles===k?"selected":""}>${n}</option>`).join("")}</select></div></div></section>
  <section class="card"><h2>Zkontroluj, co je v kterém sloupci</h2>
    <p class="small muted">Vlevo je sloupec z tabulky a ukázka údajů, vpravo místo v aplikaci. ${nw?`Z ${plural(nw,"neznámého sloupce","neznámých sloupců","neznámých sloupců")} vzniknou nová pole na kartě. Smažeš je v Nastavení → Pole na kartě.`:""}</p>
    ${sens.length?`<p class="imwarn">${ic("alert")} <span>Citlivé údaje (${sens.map(c=>h(c.head)).join(", ")}) do aplikace nepatří, proto jsou nastavené na „Nenahrávat“.</span></p>`:""}
    <div class="imcols">${st.cols.map(c=>`<div class="imcol ${c.target==="skip"?"off":c.target==="new"?"nw":""}"><div class="imh"><b>${h(c.head)}</b><span class="small muted">${c.filled?h(c.sample.map(x=>/^\d{4}-\d\d-\d\d$/.test(x)?D.fmtDate(x):x.length>32?x.slice(0,32)+"…":x).join(" · ")):"prázdný sloupec"}</span></div><span class="imar">${ic("chevron-right")}</span><div>${targetSel(c)}${c.target==="new"?`<span class="small muted">nové pole typu ${NT[c.type]}</span>`:""}</div></div>`).join("")}</div>
    ${pr.map(x=>`<p class="imwarn" role="alert">${ic("alert")} <span>${h(x)}</span></p>`).join("")}
    <div class="row between imbar"><button class="btn" id="imBack">Zpět</button><button class="btn primary" id="imNext" ${pr.length?"disabled":""}>Pokračovat ke kontrole</button></div></section>`; }

/* ---- 3. kontrola ---- */
function counts(){ const n={new:0,merge:0,skip:0}; st.plan.items.forEach(i=>n[i.act]++); return n; }
function item(it,i){ const p=it.p, m=it.match;
  return `<div class="imit ${it.act==="skip"?"off":""} ${it.sure?"":"q"}"><div class="imh"><b>${h(D.fullName(p))}</b> <span class="small muted">${h([p.phone,p.email,p.city].filter(Boolean).join(" · "))}</span>
    <div class="row" style="gap:4px;margin-top:3px">${chips(p)}</div>
    ${m?`<div class="small ${it.sure?"muted":"imq"}">${it.sure?"":ic("alert")+" "}${h(it.why)}: ${h(D.fullName(m))}${m.phone?` (${h(m.phone)})`:""}</div>`:""}
    ${it.warn.length?`<div class="small imq">${ic("alert")} řádek ${it.row}: ${h([...new Set(it.warn)].join(", "))}</div>`:""}</div>
    <select data-ima="${i}" aria-label="Co udělat s ${h(D.fullName(p))}"><option value="new" ${it.act==="new"?"selected":""}>Nový</option>${m?`<option value="merge" ${it.act==="merge"?"selected":""}>Sloučit</option>`:""}<option value="skip" ${it.act==="skip"?"selected":""}>Přeskočit</option></select></div>`; }
function chips(p){ return ["klient","nabor"].filter(r=>p.roles[r]).map(r=>{ const s=S().pipelines[r].stages.find(x=>x.id===p.roles[r].stage); return `<span class="chip ${r==="klient"?"k":"n"}">${r==="klient"?"K":"N"}: ${h(s?s.name:"?")}</span>`; }).join(""); }
function v3(){
  const P=st.plan, n=counts(), rank=i=>!i.sure?0:i.warn.length?1:i.act==="merge"?2:3, q=P.items.filter(i=>!i.sure).length;
  const ord=P.items.map((it,i)=>[it,i]).sort((a,b)=>rank(a[0])-rank(b[0])||a[1]-b[1]), sum=n.new+n.merge;
  return `<section class="card"><h2>Zkontroluj, co se nahraje</h2>
    <div class="imsum"><div><b>${n.new}</b><span>nových</span></div><div><b>${n.merge}</b><span>sloučí se</span></div><div><b>${n.skip+P.skipped}</b><span>přeskočí se</span></div></div>
    <p class="small muted">Při sloučení zůstane to, co už v aplikaci máš. Doplní se jen prázdné údaje, odlišný telefon, e-mail nebo adresa se připíše do poznámky.${P.skipped?` ${plural(P.skipped,"řádek","řádky","řádků")} bez jména, telefonu i e-mailu se vynechá.`:""}</p>
    ${q?`<p class="imwarn">${ic("alert")} <span>U ${plural(q,"člověka","lidí","lidí")} si aplikace není jistá, jestli ho už nemáš. Rozhodni prosím ručně, najdeš to hned nahoře.</span></p>`:""}
    ${P.adds.fields.length?`<p class="small">Nová pole na kartě: ${P.adds.fields.map(f=>`<span class="chip grey">${h(f.name)}</span>`).join(" ")}</p>`:""}
    <div class="imlist">${ord.slice(0,st.show).map(([it,i])=>item(it,i)).join("")||`<p class="muted">V tabulce není nikdo k nahrání. Vrať se a zkontroluj sloupce.</p>`}</div>
    ${ord.length>st.show?`<button class="btn" id="imMore">Zobrazit dalších ${Math.min(100,ord.length-st.show)} (zbývá ${ord.length-st.show})</button>`:""}
    <div class="row between imbar"><button class="btn" id="imBack">Zpět na sloupce</button><button class="btn primary" id="imGo" ${sum?"":"disabled"}>${sum?"Nahrát "+plural(sum,"kontakt","kontakty","kontaktů"):"Není co nahrát"}</button></div></section>`; }

/* ---- 4. hotovo ---- */
function v4(){ const r=st.rep;
  return `<section class="card"><h2>${r.undone?"Import je vrácený zpět":ic("check-circle")+" Kontakty jsou nahrané"}</h2>
    ${r.undone?`<p>Kontakty jsou zase jako před importem.</p>`:`<div class="imsum"><div><b>${r.created}</b><span>nových</span></div><div><b>${r.merged}</b><span>sloučeno</span></div><div><b>${STORE.people().length}</b><span>lidí celkem</span></div></div>`}
    <div class="row" style="margin-top:14px"><a class="btn primary" href="#/lide">Zobrazit lidi</a>${st.sheets.length>1?`<button class="btn" id="imOther">Nahrát další list</button>`:""}<button class="btn" id="imAgain">Nahrát jiný soubor</button>${r.undone?"":`<button class="btn danger" id="imUndo">${ic("undo")} Vrátit import zpět</button>`}</div>
    ${r.undone?"":`<p class="small muted">Vrátit zpět jde jen teď, dokud aplikaci nezavřeš nebo nezačneš další import.</p>`}</section>`; }

function view(){ return `<div class="impage"></div><div class="row between"><h1>Import kontaktů</h1><a class="btn small ghost" href="#/nastaveni/import">Zavřít</a></div>${steps()}${[v1,v2,v3,v4][st.step-1]()}`; }
function bind(){
  const on=(s,f,e)=>{ const x=$(s); if(x) x[e||"onclick"]=()=>f(x); }, go=n=>{ st.step=n; APP.render(); window.scrollTo(0,0); }, keep=()=>{ const y=window.scrollY; APP.render(); window.scrollTo(0,y); };
  on("#imFile",x=>{ if(x.files[0]) load(x.files[0]); },"onchange");
  const d=$("#imDrop"); if(d){ d.ondragover=e=>{ e.preventDefault(); d.classList.add("over"); }; d.ondragleave=()=>d.classList.remove("over"); d.ondrop=e=>{ e.preventDefault(); d.classList.remove("over"); const f=e.dataTransfer.files[0]; if(f&&!st.busy) load(f); }; }
  on("#imSheet",x=>{ setSheet(+x.value); keep(); },"onchange");
  on("#imHdr",x=>{ st.hdr=+x.value; st.cols=IMP.guess(rows(),st.hdr,S()); keep(); },"onchange");
  on("#imRoles",x=>{ st.roles=x.value; },"onchange");
  document.querySelectorAll("[data-imt]").forEach(x=>x.onchange=()=>{ st.cols.find(c=>c.i===+x.dataset.imt).target=x.value; keep(); });
  document.querySelectorAll("[data-ima]").forEach(x=>x.onchange=()=>{ st.plan.items[+x.dataset.ima].act=x.value; keep(); });
  on("#imBack",()=>go(st.step-1)); on("#imMore",()=>{ st.show+=100; keep(); });
  on("#imNext",()=>{ st.plan=IMP.plan(STORE.state,rows(),st.hdr,st.cols,{roles:st.roles}); st.show=60; go(3); });
  on("#imGo",()=>{ st.rep=IMP.commit(STORE.state,st.plan); st.plan=null; STORE.changed(); go(4); });
  on("#imUndo",()=>{ st.rep.undo(); st.rep={undone:true}; STORE.changed(); keep(); });
  on("#imAgain",()=>{ st=Object.assign({},NEW0); go(1); });
  on("#imOther",()=>{ setSheet((st.si+1)%st.sheets.length); st.rep=null; go(2); });
}
window.IMPORT={ view, bind, reset(){ st=Object.assign({},NEW0); } };
})();
