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
const BUILTIN_GET=()=>((window.TEAM&&TEAM.content())||{}).objections||[];
function all(){ const own=(S().objections||[]).map(x=>Object.assign({src:"vlastní"},x)); const hidden=new Set(S().objHidden||[]); return BUILTIN_GET().filter(x=>!hidden.has(x.id)).concat(own); }
let st={cat:"", q:""};
function card(x){
  return `<details class="sec obj" data-obj="${h(x.id)}"><summary><span>${h(x.q)} <span class="chip ${x.src==="tvoje"?"":x.src==="vlastní"?"k":"grey"}">${x.src==="tvoje"?"z tvých podkladů":x.src==="vlastní"?"moje":"návrh"}</span></span></summary><div class="in">
    ${x.why?`<p class="small muted" style="margin:0 0 8px">🧠 <b>Co se za tím často skrývá:</b> ${h(x.why)}</p>`:""}
    <ul class="objans">${(x.a||[]).map(a=>`<li>${h(a)}</li>`).join("")}</ul>
    ${x.ask?`<p style="margin:8px 0 0">❓ <b>Otázka zpět:</b> ${h(x.ask)}</p>`:""}
    <div class="row" style="justify-content:flex-end;margin-top:8px;gap:6px">${x.src==="vlastní"?`<button class="btn small" data-oedit="${h(x.id)}">Upravit</button><button class="btn small danger" data-odel="${h(x.id)}">Smazat</button>`:`<button class="btn small ghost" data-ohide="${h(x.id)}">Skrýt</button>`}</div></div></details>`;
}
function view(){
  const q=D.norm(st.q), list=all().filter(x=>(!st.cat||x.cat===st.cat) && (!q || D.norm(x.q+" "+(x.a||[]).join(" ")+" "+(x.why||"")).includes(q)));
  const hid=(S().objHidden||[]).length;
  return `<h1>Námitky</h1><p class="muted small">Odpovědi z tvých podkladů a doplněné návrhy. Rozklikni námitku, uvidíš co se za ní skrývá, odpovědi a otázku zpět.</p>
  <details class="sec"><summary>Jak na námitky (6 kroků)</summary><div class="in"><ol class="objsteps">${PRINCIPLES.map(([a,b])=>`<li><b>${a}.</b> ${b}</li>`).join("")}</ol></div></details>
  <div class="row" style="gap:8px;flex-wrap:wrap;margin:8px 0"><input id="objQ" placeholder="Hledat námitku…" value="${h(st.q)}" style="flex:1;min-width:200px"><button class="btn primary" id="objAdd">+ Vlastní námitka</button></div>
  <div class="tabs"><button data-ocat="" class="${st.cat?"":"on"}">Vše</button>${CATS.map(([k,n])=>`<button data-ocat="${k}" class="${st.cat===k?"on":""}">${n}</button>`).join("")}</div>
  ${CATS.filter(([k])=>!st.cat||st.cat===k).map(([k,n])=>{ const xs=list.filter(x=>x.cat===k); return xs.length?`<h3 style="margin:16px 0 8px">${n}</h3>${xs.map(card).join("")}`:""; }).join("")||`<p class="muted">Nic nenalezeno.</p>`}
  ${hid?`<p class="small muted" style="margin-top:12px">Skryté námitky: ${hid}. <a href="#" id="objUnhide">Zobrazit znovu</a></p>`:""}`;
}
function edit(x){
  const isNew=!x; x=x||{id:"own_"+D.uid(), cat:st.cat||"analyza", q:"", why:"", a:[], ask:""};
  APP.modal(`<h2>${isNew?"Nová námitka":"Upravit námitku"}</h2>
    <label>Situace</label><select id="o_cat">${CATS.map(([k,n])=>`<option value="${k}" ${x.cat===k?"selected":""}>${n}</option>`).join("")}</select>
    <label>Námitka</label><input id="o_q" value="${h(x.q)}" placeholder="např. Nevěřím bankám">
    <label>Co se za tím skrývá (nepovinné)</label><input id="o_why" value="${h(x.why||"")}">
    <label>Odpovědi (každá na nový řádek)</label><textarea id="o_a" rows="5">${h((x.a||[]).join("\n"))}</textarea>
    <label>Otázka zpět (nepovinné)</label><input id="o_ask" value="${h(x.ask||"")}">
    <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn" id="o_c">Zrušit</button><button class="btn primary" id="o_s">Uložit</button></div>`, c=>{
    c.querySelector("#o_c").onclick=APP.close;
    c.querySelector("#o_s").onclick=()=>{ const v=id=>c.querySelector(id).value.trim(); if(!v("#o_q")){ APP.toast("Napiš námitku"); return; }
      const y={id:x.id, cat:v("#o_cat"), q:v("#o_q"), why:v("#o_why"), a:v("#o_a").split("\n").map(s=>s.trim()).filter(Boolean), ask:v("#o_ask")};
      const s=S(); s.objections=(s.objections||[]).filter(z=>z.id!==y.id); s.objections.push(y); STORE.settingsChanged(); APP.close(); APP.render(); };
  });
}
function bind(){
  const q=document.getElementById("objQ"); if(q) q.oninput=()=>{ st.q=q.value; const pos=q.selectionStart; APP.render(); const n=document.getElementById("objQ"); n.focus(); n.setSelectionRange(pos,pos); };
  document.querySelectorAll("[data-ocat]").forEach(b=>b.onclick=()=>{ st.cat=b.dataset.ocat; APP.render(); });
  document.getElementById("objAdd").onclick=()=>edit(null);
  document.querySelectorAll("[data-oedit]").forEach(b=>b.onclick=()=>edit((S().objections||[]).find(x=>x.id===b.dataset.oedit)));
  document.querySelectorAll("[data-odel]").forEach(b=>b.onclick=()=>{ if(!confirm("Smazat tuto námitku?")) return; const s=S(); s.objections=(s.objections||[]).filter(x=>x.id!==b.dataset.odel); STORE.settingsChanged(); APP.render(); });
  document.querySelectorAll("[data-ohide]").forEach(b=>b.onclick=()=>{ const s=S(); s.objHidden=[...new Set([...(s.objHidden||[]), b.dataset.ohide])]; STORE.settingsChanged(); APP.render(); });
  const u=document.getElementById("objUnhide"); if(u) u.onclick=e=>{ e.preventDefault(); S().objHidden=[]; STORE.settingsChanged(); APP.render(); };
}
window.OBJ={view, bind, CATS};
})();
