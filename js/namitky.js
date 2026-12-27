/* Námitky: odpovědi z podkladů + doplněné návrhy (obsah je v šifrovaném týmovém balíčku).
   src "tvoje" = z tvých dokumentů, "návrh" = doplněno v aplikaci. Vlastní námitky se ukládají do nastavení (synchronizují se). */
(function(){
const h=D.esc, S=()=>STORE.settings();
const CATS=[
  ["analyza","Pozvání na analýzu"],
  ["nabor","Pozvání na spolupráci"],
  ["doporuceni","Doporučení"],
  ["schuzka","Na schůzce a při rozhodnutí"],
  ["servis","Servis, výpověď, platby"]
];
const PRINCIPLES=[
  ["Vyslechni","Nech ho domluvit. Námitka je často jen první reakce, ne konečné rozhodnutí."],
  ["Uznej pocit","„Rozumím, to říká hodně lidí…“ Částečný souhlas sníží napětí. Nesouhlasíš s ním, jen chápeš."],
  ["Zeptej se","„Co přesně tím myslíš?“ nebo „Je to jediný důvod?“ Skutečný důvod bývá jinde, než zazní poprvé."],
  ["Odpověz přínosem","Ne argumentem, proč nemá pravdu, ale tím, co z toho má on."],
  ["Navrhni další krok","Konkrétní čas, kratší schůzka, online. Ať je snadné říct ano."],
  ["Respektuj ne","Když dvakrát jasně odmítne, poděkuj a nech dveře otevřené. Vztah je víc než jedna schůzka."]
];
// Námitky z podkladů jsou v zašifrovaném týmovém obsahu (docs/enc/content.bin), odemkne je přístupový kód.
const BUILTIN_GET=()=>(((window.TEAM&&TEAM.content())||{}).objections||[]).concat(ARG.OBJECTIONS);
function all(){ const ownAll=S().objections||[], over=new Map(ownAll.filter(x=>x.base).map(x=>[x.id,x])), hidden=new Set(S().objHidden||[]);
  const base=BUILTIN_GET().filter(x=>!hidden.has(x.id)).map(x=>over.has(x.id)? Object.assign({},x,over.get(x.id),{src:x.src,edited:1}) : x);
  return base.concat(ownAll.filter(x=>!x.base).map(x=>Object.assign({src:"vlastní"},x))); }
/* Oblasti námitky: ruční vazba (settings.objTopics), jinak výchozí, jinak odhad podle textu */
const GUESS=[[/pojist|pojišt/,["zivot"]],[/duchod|penzij/,["renta","dps"]],[/invest|fond|akci/,["invest"]],[/hypot|uver|pujc/,["hypo"]],[/sporeni|sporit|usetr/,["rezerva"]]];
function topicsOf(x){ const m=S().objTopics||{}; if(Array.isArray(m[x.id])) return m[x.id]; if(Array.isArray(x.topics)) return x.topics;
  if(x.cat==="nabor") return ["spoluprace"]; const q=D.norm(x.q), g=GUESS.find(([re])=>re.test(q)); return g? g[1] : x.cat==="analyza"? ["ja"] : []; }
function setTopics(id, keys){ const s=S(); s.objTopics=Object.assign({},s.objTopics,{[id]:[...new Set(keys)]}); STORE.settingsChanged(); }
/* Četnost: námitky u kontaktů (p.objHits) + uložené bez kontaktu (settings.objHits) */
function hits(){ const out=[]; (S().objHits||[]).forEach(x=>out.push(Object.assign({p:null},x)));
  STORE.people().forEach(p=>{ if(!p.deleted) (p.objHits||[]).forEach(x=>out.push(Object.assign({p},x))); }); return out; }
function stats(){ const m={}; hits().forEach(x=>{ const o=m[x.obj]||(m[x.obj]={n:0,people:new Map(),last:""}); o.n++; if(x.p) o.people.set(x.p.id,x.p); if(x.date>o.last) o.last=x.date; }); return m; }
function addHit(objId, p){ const x={id:D.uid(), obj:objId, date:D.today()}; if(window.FX) FX.buzz();
  if(p){ p.objHits=p.objHits||[]; p.objHits.push(x); const o=all().find(z=>z.id===objId); p.history.unshift({id:D.uid(),date:D.today(),text:"Námitka: "+(o?o.q:"")}); STORE.touch(p); }
  else { const s=S(); s.objHits=(s.objHits||[]).concat([x]); STORE.settingsChanged(); } }
function plus(objId){ const o=all().find(z=>z.id===objId);
  APP.modal(`<h2>+1 · ${h(o?o.q:"")}</h2><p class="small muted">Kdo to namítl? Vyber kontakt, nebo ulož bez něj.</p>
    <div class="row" style="gap:8px;justify-content:flex-end;margin-top:12px"><button class="btn" id="op_x">Zrušit</button><button class="btn" id="op_n">Uložit bez kontaktu</button><button class="btn primary" id="op_p">Vybrat kontakt</button></div>`, c=>{
    c.querySelector("#op_x").onclick=APP.close;
    c.querySelector("#op_n").onclick=()=>{ addHit(objId,null); APP.close(); APP.toast("Započítáno"); APP.render(); };
    c.querySelector("#op_p").onclick=()=>{ APP.close(); setTimeout(()=>window.EXTRA.pickPerson("Kdo namítl: "+(o?o.q:""), new Set(), p=>{ addHit(objId,p); APP.toast("Započítáno: "+D.fullName(p)); }),0); };
  }); }
let st={cat:"", q:"", sort:"cat", topic:""};
function card(x, ST){
  const t=ST[x.id]||{n:0,people:new Map()}, ppl=[...t.people.values()];
  return `<details class="sec obj" data-obj="${h(x.id)}"><summary><span class="row between" style="gap:8px;flex-wrap:nowrap;width:100%"><span>${h(x.q)} <span class="chip ${x.src==="tvoje"?"":x.src==="vlastní"?"k":"grey"}">${x.src==="tvoje"?"z tvých podkladů":x.src==="vlastní"?"moje":"návrh"}</span>${x.edited?` <span class="chip grey">upraveno</span>`:""}</span><span class="row" style="gap:6px;flex-wrap:nowrap;flex:none"><b title="Kolikrát jsi ji slyšel" style="min-width:2ch;text-align:right">${t.n}×</b><button class="btn small" data-oplus="${h(x.id)}" title="Někdo to namítl">+1</button></span></span></summary><div class="in">
    ${ppl.length?`<p class="small" style="margin:0 0 8px">${ic("user")} <b>Namítli:</b> ${ppl.map(p=>`<a href="#/osoba/${h(p.id)}">${h(D.fullName(p))}</a>`).join(", ")}${t.n>ppl.length?` <span class="muted">+ ${t.n-ppl.length}× bez kontaktu</span>`:""}</p>`:t.n?`<p class="small muted" style="margin:0 0 8px">${ic("user")} ${t.n}× bez kontaktu</p>`:""}
    ${x.why?`<p class="small muted" style="margin:0 0 8px">${ic("lightbulb")} <b>Co se za tím často skrývá:</b> ${h(x.why)}</p>`:""}
    <ul class="objans">${(x.a||[]).map(a=>`<li>${h(a)}</li>`).join("")}</ul>
    ${x.ask?`<p style="margin:8px 0 0">${ic("help")} <b>Otázka zpět:</b> ${h(x.ask)}</p>`:""}
    ${topicsOf(x).length?`<p class="small muted" style="margin:8px 0 0">${ic("link")} ${topicsOf(x).map(k=>`<a href="#/argumenty/${k==="ja"||k==="spoluprace"?k:"produkty/"+k}">${h(ARG.name(k))}</a>`).join(", ")}</p>`:""}
    <div class="row" style="justify-content:flex-end;margin-top:8px;gap:6px"><button class="btn small" data-oedit="${h(x.id)}">Upravit</button>${x.src==="vlastní"?`<button class="btn small danger" data-odel="${h(x.id)}">Smazat</button>`:`${x.edited?`<button class="btn small ghost" data-orest="${h(x.id)}">Původní znění</button>`:""}<button class="btn small ghost" data-ohide="${h(x.id)}">Skrýt</button>`}</div></div></details>`;
}
function view(){
  const q=D.norm(st.q), list=all().filter(x=>(!st.cat||x.cat===st.cat) && (!st.topic||topicsOf(x).includes(st.topic)) && (!q || D.norm(x.q+" "+(x.a||[]).join(" ")+" "+(x.why||"")).includes(q)));
  const hid=(S().objHidden||[]).length, ST=stats(), nn=x=>(ST[x.id]||{n:0}).n;
  return `<h1>Námitky</h1><p class="muted small">Odpovědi z tvých podkladů a doplněné návrhy. Rozklikni námitku, uvidíš co se za ní skrývá, odpovědi a otázku zpět. Podle oblastí i s důvody je najdeš v <a href="#/argumenty">Argumentech</a>.</p>
  <details class="sec"><summary>Jak na námitky (6 kroků)</summary><div class="in"><ol class="objsteps">${PRINCIPLES.map(([a,b])=>`<li><b>${a}.</b> ${b}</li>`).join("")}</ol></div></details>
  <div class="row" style="gap:8px;flex-wrap:wrap;margin:8px 0"><input id="objQ" placeholder="Hledat námitku…" value="${h(st.q)}" style="flex:1;min-width:200px"><select id="objSort" style="width:auto"><option value="cat" ${st.sort==="cat"?"selected":""}>Řadit podle situace</option><option value="n" ${st.sort==="n"?"selected":""}>Řadit podle četnosti</option></select><select id="objTopic" style="width:auto" aria-label="Oblast"><option value="">Všechny oblasti</option>${Object.entries(ARG.NAMES).map(([k,n])=>`<option value="${k}" ${st.topic===k?"selected":""}>${n}</option>`).join("")}</select><button class="btn primary" id="objAdd">+ Vlastní námitka</button></div>
  <div class="tabs"><button data-ocat="" class="${st.cat?"":"on"}">Vše</button>${CATS.map(([k,n])=>`<button data-ocat="${k}" class="${st.cat===k?"on":""}">${n}</button>`).join("")}</div>
  ${st.sort==="n"? (list.length? `<div style="margin-top:12px">${list.slice().sort((a,b)=>nn(b)-nn(a)||a.q.localeCompare(b.q,"cs")).map(x=>card(x,ST)).join("")}</div>` : `<p class="muted">Nic nenalezeno.</p>`)
    : CATS.filter(([k])=>!st.cat||st.cat===k).map(([k,n])=>{ const xs=list.filter(x=>x.cat===k); return xs.length?`<h3 style="margin:16px 0 8px">${n}</h3>${xs.map(x=>card(x,ST)).join("")}`:""; }).join("")||`<p class="muted">Nic nenalezeno.</p>`}
  ${hid?`<p class="small muted" style="margin-top:12px">Skryté námitky: ${hid}. <a href="#" id="objUnhide">Zobrazit znovu</a></p>`:""}`;
}
function edit(x, onSaved){
  const isNew=!x||!!x._new, isBase=!!(x && x.src!=="vlastní"); x=x||{id:"own_"+D.uid(), cat:st.cat||"analyza", q:"", why:"", a:[], ask:""}; const T0=isNew? x.topics||[] : topicsOf(x);
  APP.modal(`<h2>${isNew?"Nová námitka":"Upravit námitku"}</h2>
    <label>Situace</label><select id="o_cat">${CATS.map(([k,n])=>`<option value="${k}" ${x.cat===k?"selected":""}>${n}</option>`).join("")}</select>
    <label>Námitka</label><input id="o_q" value="${h(x.q)}" placeholder="např. Nevěřím bankám">
    <label>Co se za tím skrývá (nepovinné)</label><input id="o_why" value="${h(x.why||"")}">
    <label>Odpovědi (každá na nový řádek)</label><textarea id="o_a" rows="5">${h((x.a||[]).join("\n"))}</textarea>
    <label>Otázka zpět (nepovinné)</label><input id="o_ask" value="${h(x.ask||"")}">
    <details class="objlink" style="margin-top:10px"><summary>Oblasti, u kterých se ukáže <span class="small muted" id="o_tn"></span></summary><div class="objtop">${Object.entries(ARG.NAMES).map(([k,n])=>`<label class="toggle"><input type="checkbox" data-ot="${k}" ${T0.includes(k)?"checked":""}> ${n}</label>`).join("")}</div></details>
    <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn" id="o_c">Zrušit</button><button class="btn primary" id="o_s">Uložit</button></div>`, c=>{
    const tk=()=>[...c.querySelectorAll("[data-ot]:checked")].map(e=>e.dataset.ot), tn=()=>{ c.querySelector("#o_tn").textContent=tk().map(ARG.name).join(", ")||"žádná"; }; tn(); c.querySelectorAll("[data-ot]").forEach(e=>e.onchange=tn);
    c.querySelector("#o_c").onclick=APP.close;
    c.querySelector("#o_s").onclick=()=>{ const v=id=>c.querySelector(id).value.trim(); if(!v("#o_q")){ APP.toast("Napiš námitku"); return; }
      const y={id:x.id, cat:v("#o_cat"), q:v("#o_q"), why:v("#o_why"), a:v("#o_a").split("\n").map(s=>s.trim()).filter(Boolean), ask:v("#o_ask")}; if(isBase) y.base=1;
      const s=S(); s.objections=(s.objections||[]).filter(z=>z.id!==y.id); s.objections.push(y); STORE.settingsChanged(); if(isNew||tk().join()!==Object.keys(ARG.NAMES).filter(k=>T0.includes(k)).join()) setTopics(y.id,tk()); APP.close(); if(onSaved) setTimeout(()=>onSaved(y),0); else APP.render(); };
  });
}
function bind(){
  const q=document.getElementById("objQ"); if(q) q.oninput=()=>{ st.q=q.value; const pos=q.selectionStart; APP.render(); const n=document.getElementById("objQ"); n.focus(); n.setSelectionRange(pos,pos); };
  document.querySelectorAll("[data-ocat]").forEach(b=>b.onclick=()=>{ st.cat=b.dataset.ocat; APP.render(); });
  document.getElementById("objAdd").onclick=()=>edit(null);
  document.querySelectorAll("[data-oedit]").forEach(b=>b.onclick=()=>edit(all().find(x=>x.id===b.dataset.oedit)));
  document.querySelectorAll("[data-oplus]").forEach(b=>b.onclick=e=>{ e.preventDefault(); e.stopPropagation(); plus(b.dataset.oplus); });
  document.querySelectorAll("[data-orest]").forEach(b=>b.onclick=()=>{ if(!confirm("Vrátit původní znění námitky?")) return; const s=S(); s.objections=(s.objections||[]).filter(x=>!(x.base&&x.id===b.dataset.orest)); STORE.settingsChanged(); APP.render(); });
  const so=document.getElementById("objSort"); if(so) so.onchange=()=>{ st.sort=so.value; APP.render(); };
  const ot=document.getElementById("objTopic"); if(ot) ot.onchange=()=>{ st.topic=ot.value; APP.render(); };
  document.querySelectorAll("[data-odel]").forEach(b=>b.onclick=()=>{ if(!confirm("Smazat tuto námitku?")) return; const s=S(); s.objections=(s.objections||[]).filter(x=>x.id!==b.dataset.odel); STORE.settingsChanged(); APP.render(); });
  document.querySelectorAll("[data-ohide]").forEach(b=>b.onclick=()=>{ const s=S(); s.objHidden=[...new Set([...(s.objHidden||[]), b.dataset.ohide])]; STORE.settingsChanged(); APP.render(); });
  const u=document.getElementById("objUnhide"); if(u) u.onclick=e=>{ e.preventDefault(); S().objHidden=[]; STORE.settingsChanged(); APP.render(); };
}
/* Karta kontaktu: jeho námitky */
function personBox(p){
  const xs=(p.objHits||[]).slice().sort((a,b)=>b.date<a.date?-1:1), A=new Map(all().map(o=>[o.id,o]));
  return `<section class="card" style="margin-top:14px"><div class="row between"><h2>Námitky</h2><button class="btn small" data-act="objAddP">+ Přidat námitku</button></div>
    ${xs.length? `<div class="list">${xs.map(x=>{ const o=A.get(x.obj); return `<div class="item"><span class="t"><b>${h(o?o.q:"(smazaná námitka)")}</b><span class="small muted">${D.fmtDate(x.date)}</span></span><a class="btn small ghost" href="#/namitky">Odpovědi</a><button class="btn small ghost" data-objrm="${h(x.id)}" title="Odebrat">${ic("x")}</button></div>`; }).join("")}</div>`
      : `<p class="small muted">Co ${SKLON.rod(p,"namítal","namítala")}? Vybereš ze seznamu nebo napíšeš novou. Započítá se do četnosti v Námitkách.</p>`}</section>`;
}
function pickObj(p){
  const L=all();
  APP.modal(`<h2>Námitka · ${h(D.fullName(p))}</h2><input id="poQ" placeholder="Hledat námitku…" autocomplete="off"><div id="poL" class="list" style="max-height:50vh;overflow:auto;margin-top:8px"></div>
    <div class="row" style="justify-content:flex-end;gap:8px;margin-top:12px"><button class="btn" id="poX">Zavřít</button><button class="btn primary" id="poN">+ Nová námitka</button></div>`, c=>{
    const q=c.querySelector("#poQ"), box=c.querySelector("#poL"), ST=stats();
    const draw=()=>{ const n=D.norm(q.value), xs=L.filter(x=>!n||D.norm(x.q).includes(n)).sort((a,b)=>((ST[b.id]||{}).n||0)-((ST[a.id]||{}).n||0));
      box.innerHTML=xs.map(x=>`<a class="item" href="#" data-po="${h(x.id)}"><span class="t"><b>${h(x.q)}</b><span class="small muted">${h((CATS.find(k=>k[0]===x.cat)||["",""])[1])}${(ST[x.id]||{}).n?` · ${ST[x.id].n}×`:""}</span></span></a>`).join("")||`<p class="muted small">Nic nenalezeno, přidej novou.</p>`;
      box.querySelectorAll("[data-po]").forEach(a=>a.onclick=e=>{ e.preventDefault(); addHit(a.dataset.po,p); APP.close(); APP.render(); }); };
    q.oninput=draw; draw(); setTimeout(()=>q.focus(),50);
    c.querySelector("#poX").onclick=APP.close;
    c.querySelector("#poN").onclick=()=>{ const t=q.value.trim(); APP.close(); setTimeout(()=>edit({id:"own_"+D.uid(), cat:"analyza", q:t, why:"", a:[], ask:"", src:"vlastní", _new:1}, y=>{ addHit(y.id,p); APP.render(); }),0); };
  });
}
function bindPerson(p){
  document.querySelectorAll('[data-act="objAddP"]').forEach(b=>b.onclick=()=>pickObj(p));
  document.querySelectorAll("[data-objrm]").forEach(b=>b.onclick=()=>{ p.objHits=(p.objHits||[]).filter(x=>x.id!==b.dataset.objrm); STORE.touch(p); APP.render(); });
}
window.OBJ={view, bind, all, edit, topicsOf, setTopics, CATS, personBox, bindPerson};
})();
