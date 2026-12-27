/* Osnova úvodního rozhovoru (ÚR) se zájemcem o spolupráci.
   Šablona je v settings.urTpl (Argumenty → Osnova ÚR). Vyplněná osnova je u kontaktu: p.ur={started, done:{klíč:1}, notes:{klíč:text}, traits:[], next, nextDate, finished}.
   Klíč = id kroku + "|" + text bodu, takže poznámky přežijí změnu pořadí bodů. */
(function(){
const h=D.esc, S=()=>STORE.settings();
const DEF=[
  {id:"uvod",t:"Přivítání",min:3,l:["Poděkovat za čas a říct, jak dlouho to bude trvat","Navázat na to, odkud se znáte","Domluva předem: na konci si oba řeknete, jestli má smysl pokračovat"]},
  {id:"poznat",t:"Poznat člověka",min:15,l:["Co teď děláš a co tě na tom baví?","Co bys na své práci zlepšil{|a}?","Co se ti v životě povedlo a jsi na to {pyšný|pyšná}?","Kde se vidíš za 5 let?","Kolik bys chtěl{|a} vydělávat a na co?","Kolik času týdně tomu můžeš dát?","Čeho si na tobě cení lidé kolem tebe?"]},
  {id:"proc_ty",t:"Proč ty",min:3,l:["Říct jednu konkrétní vlastnost, kvůli které zveš právě tohoto člověka","Spojit nabídku s tím, co před chvílí zaznělo (čas, peníze, praxe ke škole)"]},
  {id:"proc_ja",t:"Proč já",min:5,add:"duvody",l:["Můj příběh: jak jsem začal{ja:|a}, co mi to dalo a co mě to naučilo"]},
  {id:"proc_my",t:"Proč my",min:4,l:["Školení, vedení a společné akce","Příležitost: lidé řeší důchod, bydlení i úspory a často nemají koho se zeptat","Příběh někoho z týmu (jen s jeho souhlasem)"]},
  {id:"jak",t:"Jak to doopravdy funguje",min:5,l:["Náplň práce: oslovování lidí, schůzky, péče o klienty","Podnikání na živnost: daně a odvody si platí každý sám","Odměna je z provizí, začátek bývá pomalejší a příjem není jistý","Když klient smlouvu brzy zruší, část provize se vrací (storno)","Než začneš jednat s klienty: maturita, odborná zkouška a registrace u ČNB, i kolik to stojí"]},
  {id:"otazky",t:"Otázky a námitky",min:7,add:"namitky",l:["Co potřebuješ vědět, aby ses mohl{|a} rozhodnout?","Co tě na tom zaujalo a co ti naopak nesedí?"]},
  {id:"dalsi",t:"Další krok",min:3,l:["Pozvat na úvodní kurz jako ochutnávku a hned dát termín","Domluvit, kdy si po kurzu zavoláte","Když to teď nesedí: poděkovat a zeptat se, komu by se to mohlo hodit"]}
];
const ADDS=[["","nic navíc"],["duvody","důvody Proč se mnou spolupracovat"],["namitky","námitky ke spolupráci"]];
const TRAITS=["Zodpovědnost","Spolehlivost","Komunikace","Ambice","Sympatie","Aktivita","Empatie","Pozitivní přístup","Vytrvalost","Chuť učit se"];
const NEXT=[["Zavolat po kurzu",7],["Poslat termín kurzu",1],["Nechat čas na rozmyšlenou",3]];
const tpl=()=>Array.isArray(S().urTpl)&&S().urTpl.length? S().urTpl : DEF;
const isQ=t=>/\?\s*$/.test(t);
const total=()=>tpl().reduce((a,s)=>a+(+s.min||0),0);
const active=p=>p.roles&&p.roles.nabor;
const progress=p=>{ const u=p.ur||{}, ks=tpl().flatMap(s=>s.l.map(t=>s.id+"|"+t)); return {done:ks.filter(k=>(u.done||{})[k]).length, all:ks.length}; };

/* ---------- přehled dokončené schůzky: #/ur/<id> ---------- */
function summary(p){
  const u=p.ur, done=u.done||{}, notes=u.notes||{}, say=t=>SKLON.forP(t,p), txt=k=>say(k.split("|").slice(1).join("|")), T=tpl();
  const known=new Set(T.flatMap(s=>s.l.map(t=>s.id+"|"+t)));
  const qa=[...known,...Object.keys(notes).filter(k=>k!=="dojem"&&!known.has(k))].filter(k=>notes[k]);
  const pts=T.map(s=>({t:s.t, l:s.l.map(t=>s.id+"|"+t).filter(k=>!notes[k])})).filter(s=>s.l.length), skip=T.flatMap(s=>s.l.map(t=>s.id+"|"+t)).filter(k=>!done[k]&&!notes[k]).length;
  const tile=(l,v)=>`<div><span class="small muted">${l}</span><b>${v}</b></div>`;
  return `<div class="row"><a href="#/osoba/${h(p.id)}" class="btn small ghost">← ${h(D.fullName(p))}</a></div>
  <div class="row between" style="margin-bottom:12px"><h1 style="margin:0">Přehled ÚR</h1><a class="btn primary" href="#/ur/${h(p.id)}/upravit">${ic("pencil")} Upravit</a></div>
  <section class="card urstep"><div class="ursum">${tile("Kontakt",h(D.fullName(p)))}${tile("Proběhlo",D.fmtDate(u.finished))}${tile("Další krok",h(u.next||"nedomluveno"))}${tile("Kdy",u.nextDate?D.fmtDate(u.nextDate):"–")}</div></section>
  <section class="card urstep"><h2>Co na schůzce zaznělo</h2>${qa.map(k=>`<div class="urqa"><span class="small muted">${h(txt(k))}</span><div>${h(notes[k])}</div></div>`).join("")||`<p class="small muted">Žádné zapsané odpovědi.</p>`}</section>
  <section class="card urstep"><h2>Můj dojem</h2>${(u.traits||[]).length?`<div class="row" style="flex-wrap:wrap;gap:6px">${u.traits.map(t=>`<span class="chip">${h(t)}</span>`).join("")}</div>`:""}${notes.dojem?`<p style="white-space:pre-wrap;margin:10px 0 0">${h(notes.dojem)}</p>`:""}${!(u.traits||[]).length&&!notes.dojem?`<p class="small muted">Nevyplněno.</p>`:""}</section>
  <details class="sec"><summary><span class="grow">Probrané body</span><span class="small muted" style="margin-right:10px">${skip?`nezaškrtnuto ${skip}`:"všechno probráno"}</span></summary><div class="in">${pts.map(s=>`<h3>${h(s.t)}</h3>${s.l.map(k=>`<div class="urpt${done[k]?"":" muted"}">${done[k]?ic("check"):"–"} <span>${h(txt(k))}</span></div>`).join("")}`).join("")}</div></details>`;
}
/* ---------- vyplnění u kontaktu: #/ur/<id>, po dokončení #/ur/<id>/upravit ---------- */
const showSum=(p,mode)=>!!(p && p.ur && p.ur.finished && mode!=="upravit");
function view(id, mode){
  const p=STORE.person(id); if(!p) return `<p>Kontakt nenalezen. <a href="#/lide">Zpět</a></p>`;
  if(showSum(p,mode)) return summary(p);
  const u=p.ur||{}, done=u.done||{}, notes=u.notes||{}, pr=progress(p), known=new Set(), say=t=>SKLON.forP(t,p);
  const steps=tpl().map((s,i)=>`<section class="card urstep"><div class="row between"><h2><span class="urn">${i+1}</span>${h(s.t)}</h2>${+s.min?`<span class="small muted">${+s.min} min</span>`:""}</div>
    ${s.l.map(t=>{ const k=s.id+"|"+t; known.add(k); return `<div class="url"><label class="toggle"><input type="checkbox" data-urd="${h(k)}" ${done[k]?"checked":""}> ${h(say(t))}</label>${isQ(t)?`<textarea rows="1" data-urn="${h(k)}" placeholder="Odpověď…" aria-label="${h("Odpověď: "+say(t))}">${h(notes[k]||"")}</textarea>`:""}</div>`; }).join("")}
    ${s.add==="duvody"?`<div class="urhint"><b class="small">Tvoje důvody</b><ul>${WHY.picked("spoluprace").map(x=>`<li>${h(say(x))}</li>`).join("")}</ul><a class="small" href="#/argumenty/spoluprace">Upravit důvody</a></div>`:""}
    ${s.add==="namitky"?ARG.box(["spoluprace"]):""}</section>`).join("");
  const old=Object.entries(notes).filter(([k,v])=>v && !known.has(k));
  const st=S().pipelines.nabor.stages, urI=st.findIndex(x=>x.metric==="ur"), cur=active(p)? st.findIndex(x=>x.id===p.roles.nabor.stage) : -1, canMove=urI>=0 && cur<urI;
  return `<div class="row"><a href="#/osoba/${h(p.id)}" class="btn small ghost">← ${h(D.fullName(p))}</a>${u.finished?`<a href="#/ur/${h(p.id)}" class="btn small ghost">Zobrazit přehled</a>`:""}</div>
  <h1>Osnova ÚR</h1><p class="small muted">${h(D.fullName(p))} · asi ${total()} minut · ukládá se samo. ${u.finished?`Dokončeno ${D.fmtDate(u.finished)}. `:""}Osnovu si upravíš v <a href="#/argumenty/ur">Argumentech</a>.</p>
  <div class="progress" style="margin:0 0 14px"><i id="urBar" style="width:${pr.all?pr.done/pr.all*100:0}%"></i></div>
  ${steps}
  <section class="card urstep"><h2>Můj dojem</h2><p class="small muted">Co jsi na schůzce opravdu ${SKLON.meG()==="z"?"viděla":"viděl"}. Je to jen pro tebe.</p><div class="row" style="flex-wrap:wrap;gap:6px">${TRAITS.map(t=>`<button type="button" class="btn small ${(u.traits||[]).includes(t)?"primary":""}" data-urt="${t}" aria-pressed="${(u.traits||[]).includes(t)}">${t}</button>`).join("")}</div>
    <label>Poznámka</label><textarea rows="2" data-urn="dojem">${h(notes.dojem||"")}</textarea></section>
  ${old.filter(([k])=>k!=="dojem").length?`<section class="card urstep"><h2>Poznámky ke starším bodům osnovy</h2>${old.filter(([k])=>k!=="dojem").map(([k,v])=>`<p class="small"><b>${h(say(k.split("|").slice(1).join("|")))}</b><br>${h(v)}</p>`).join("")}</section>`:""}
  <section class="card urstep"><h2>Na čem jste se domluvili</h2>
    <label>Další krok</label><input id="urNext" value="${h(u.next||"")}" placeholder="např. zavolat po kurzu"><div class="row" style="flex-wrap:wrap;gap:6px;margin-top:6px">${NEXT.map(([n,d])=>`<button type="button" class="btn small" data-urx="${d}">${n}</button>`).join("")}</div>
    <label>Kdy</label><input type="date" id="urDate" value="${h(u.nextDate||"")}" style="max-width:180px">
    ${canMove?`<label class="toggle" style="margin-top:10px"><input type="checkbox" id="urMove" checked> Posunout do fáze ${h(st[urI].name)} (započítá se do cílů)</label>`:""}
    <div class="row between" style="margin-top:14px">${p.ur?`<button class="btn ghost" id="urReset">Vymazat a začít znovu</button>`:"<span></span>"}<button class="btn primary" id="urDone">${ic("check")} ${u.finished?"Uložit změny":"Dokončit ÚR"}</button></div>
    <p class="small muted">Odpovědi a dojem se zapíšou do historie kontaktu, další krok do Dalšího kontaktu.</p></section>`;
}
const grow=t=>{ t.style.height="auto"; t.style.height=t.scrollHeight+2+"px"; };
function bind(id, mode){
  const p=STORE.person(id); if(!p || showSum(p,mode)) return; const v=document.getElementById("view");
  const U=()=>{ if(!p.ur) p.ur={started:D.today(), done:{}, notes:{}, traits:[]}; return p.ur; }, save=()=>STORE.touch(p);
  const bar=()=>{ const x=progress(p); document.getElementById("urBar").style.width=(x.all?x.done/x.all*100:0)+"%"; };
  v.querySelectorAll("[data-urd]").forEach(c=>c.onchange=()=>{ const u=U(); if(c.checked) u.done[c.dataset.urd]=1; else delete u.done[c.dataset.urd]; save(); bar(); });
  v.querySelectorAll("[data-urn]").forEach(t=>{ grow(t); t.oninput=()=>grow(t); t.onchange=()=>{ const u=U(), k=t.dataset.urn, x=t.value.trim(); if(x) u.notes[k]=x; else delete u.notes[k];
    const c=[...v.querySelectorAll("[data-urd]")].find(e=>e.dataset.urd===k); if(x && c && !c.checked){ c.checked=true; u.done[k]=1; } save(); bar(); }; }); // zapsaná odpověď = otázka padla
  v.querySelectorAll("[data-urt]").forEach(b=>b.onclick=()=>{ const u=U(), t=b.dataset.urt, on=!(u.traits||[]).includes(t); u.traits=(u.traits||[]).filter(x=>x!==t).concat(on?[t]:[]); b.classList.toggle("primary",on); b.setAttribute("aria-pressed",on); save(); });
  const nx=document.getElementById("urNext"), dt=document.getElementById("urDate"), keep=()=>{ const u=U(); u.next=nx.value.trim(); u.nextDate=dt.value; save(); };
  nx.onchange=dt.onchange=keep;
  v.querySelectorAll("[data-urx]").forEach(b=>b.onclick=()=>{ nx.value=b.textContent; dt.value=D.addDays(D.today(),+b.dataset.urx); keep(); });
  ARG.bindBoxes(v);
  const rs=document.getElementById("urReset"); if(rs) rs.onclick=()=>{ if(!rs.dataset.sure){ rs.dataset.sure=1; rs.textContent="Opravdu vymazat osnovu?"; return; } delete p.ur; save(); if(mode) location.hash="#/ur/"+p.id; else APP.render(); };
  document.getElementById("urDone").onclick=async()=>{
    keep(); const u=U(), say=t=>SKLON.forP(t,p), qa=Object.entries(u.notes).filter(([k])=>k!=="dojem").map(([k,t])=>`${say(k.split("|").slice(1).join("|"))} ${t}`);
    const txt=["Osnova ÚR",...qa, u.traits.length?"Dojem: "+u.traits.join(", ").toLowerCase()+(u.notes.dojem?". "+u.notes.dojem:""):u.notes.dojem?"Dojem: "+u.notes.dojem:"", u.next?"Další krok: "+u.next:""].filter(Boolean).join(" · ");
    // opakované dokončení přepíše svůj původní záznam, nevytváří další
    const old=(p.history||[]).find(x=>x.id===u.hist); if(old) old.text=txt; else { u.hist=D.uid(); p.history.unshift({id:u.hist,date:D.today(),text:txt}); }
    u.finished=u.finished||D.today();
    const mv=document.getElementById("urMove"); if(mv && mv.checked) STORE.setStage(p,"nabor",S().pipelines.nabor.stages.find(x=>x.metric==="ur").id);
    save(); if(u.nextDate) await CALLS.savePlan(p,u.nextDate,u.next||"Ozvat se po ÚR"); else APP.toast("ÚR zapsaný do historie");
    if(mode) location.hash="#/ur/"+p.id; else { APP.render(); window.scrollTo(0,0); }
  };
}
const button=p=>active(p)||(p.ur&&p.ur.finished)? `<a class="btn" href="#/ur/${p.id}">${ic("handshake")} ${p.ur&&p.ur.finished?"Přehled ÚR "+ic("check"):"Osnova ÚR"}</a>` : "";

/* ---------- úprava šablony: #/argumenty/ur ---------- */
function tplView(){
  const L=tpl(), own=!!S().urTpl, st=S().pipelines.nabor.stages, a=st.findIndex(x=>x.metric==="pozvani_ur"), b=st.findIndex(x=>x.metric==="ur");
  const ppl=STORE.people().filter(p=>{ if(!active(p)) return false; const i=st.findIndex(x=>x.id===p.roles.nabor.stage); return (p.ur&&!p.ur.finished) || (a>=0 && i>=a && i<b); }).slice(0,12);
  return `<p class="small muted">Osnova schůzky se zájemcem o spolupráci, asi ${total()} minut. Na schůzce ji otevřeš tlačítkem Osnova ÚR na kartě kontaktu, který má roli Nábor. Tady upravuješ šablonu pro všechny.</p>
  ${ppl.length?`<section class="card" style="margin-bottom:14px"><h2>Čeká na ÚR</h2><div class="row" style="flex-wrap:wrap;gap:6px">${ppl.map(p=>`<a class="btn small" href="#/ur/${h(p.id)}">${h(D.fullName(p))}</a>`).join("")}</div></section>`:""}
  ${L.map((s,i)=>`<section class="card urstep" data-us="${i}"><div class="row" style="gap:8px;flex-wrap:nowrap"><span class="urn">${i+1}</span><input class="grow" data-uf="t" value="${h(s.t)}" aria-label="Název kroku" style="font-weight:600;min-width:0"><input data-uf="min" type="number" min="0" value="${+s.min||0}" aria-label="Minuty" style="width:70px"><span class="small muted">min</span></div>
    <label>Body a otázky (každý na nový řádek, otázka končí otazníkem)</label><textarea data-uf="l" rows="${Math.max(2,s.l.length)}">${h(s.l.join("\n"))}</textarea>
    <div class="row between" style="margin-top:8px"><label class="small" style="margin:0">Ukázat i <select data-uf="add" style="width:auto">${ADDS.map(([k,n])=>`<option value="${k}" ${(s.add||"")===k?"selected":""}>${n}</option>`).join("")}</select></label>
    <span class="row" style="gap:4px"><button class="btn small ghost" data-uup ${i?"":"disabled"} aria-label="Posunout nahoru">${ic("arrow-up")}</button><button class="btn small ghost" data-udn ${i<L.length-1?"":"disabled"} aria-label="Posunout dolů">${ic("arrow-down")}</button><button class="btn small ghost" data-udel aria-label="Smazat krok">${ic("x")}</button></span></div></section>`).join("")}
  <div class="row between"><button class="btn" id="usAdd">+ Přidat krok</button>${own?`<button class="btn ghost" id="usReset">Obnovit výchozí osnovu</button>`:""}</div>
  <p class="small muted">Tvar podle muže nebo ženy zapíšeš takhle: chtěl{|a}, {pyšný|pyšná}. Na kartě kontaktu se doplní sám.</p>`;
}
function tplBind(){
  const read=()=>[...document.querySelectorAll("[data-us]")].map(b=>{ const o=tpl()[+b.dataset.us], g=k=>b.querySelector(`[data-uf="${k}"]`).value; return {id:o.id, t:g("t").trim()||o.t, min:Math.max(0,Math.round(+g("min")||0)), l:g("l").split("\n").map(x=>x.trim()).filter(Boolean), add:g("add")}; });
  const save=(l,draw)=>{ S().urTpl=l; STORE.settingsChanged(); if(draw) APP.render(); };
  document.querySelectorAll("[data-uf]").forEach(e=>{ if(e.tagName==="TEXTAREA"){ grow(e); e.addEventListener("input",()=>grow(e)); } e.addEventListener("change",()=>save(read())); });
  document.querySelectorAll("[data-us]").forEach(b=>{ const i=+b.dataset.us, mv=d=>()=>{ const l=read(); [l[i],l[i+d]]=[l[i+d],l[i]]; save(l,1); };
    b.querySelector("[data-uup]").onclick=mv(-1); b.querySelector("[data-udn]").onclick=mv(1);
    const x=b.querySelector("[data-udel]"); x.onclick=()=>{ if(!x.dataset.sure){ x.dataset.sure=1; x.textContent="Opravdu smazat?"; return; } save(read().filter((_,j)=>j!==i),1); }; });
  document.getElementById("usAdd").onclick=()=>save(read().concat([{id:D.uid(),t:"Nový krok",min:5,l:[],add:""}]),1);
  const r=document.getElementById("usReset"); if(r) r.onclick=()=>{ if(!r.dataset.sure){ r.dataset.sure=1; r.textContent="Opravdu zahodit úpravy?"; return; } delete S().urTpl; STORE.settingsChanged(); APP.render(); };
}
window.UR={view, bind, button, tplView, tplBind, tpl, progress};
})();
