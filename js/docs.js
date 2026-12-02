/* Dokumenty ke schůzkám a Partneři. Společné dokumenty jsou v šifrovaném týmovém obsahu (TEAM),
   vlastní odkazy si každý přidá sám (uloží se do jeho nastavení). */
(function(){
const h=D.esc, S=()=>STORE.settings();
const CATS=[["analyza","Analýza"],["poradek","Poradek (produkty)"],["nabor","ÚR / nábor"],["servis","Doporučení a servis"],["jine","Ostatní"]];
const ICON={pdf:"📕",doc:"📘",docx:"📘",ppt:"📙",pptx:"📙",xls:"📗",xlsx:"📗",jpg:"🖼",jpeg:"🖼",png:"🖼",link:"🔗"};
const MIME={pdf:"application/pdf",jpg:"image/jpeg",jpeg:"image/jpeg",png:"image/png",docx:"application/vnd.openxmlformats-officedocument.wordprocessingml.document",pptx:"application/vnd.openxmlformats-officedocument.presentationml.presentation"};
const teamDocs=()=>((TEAM.content()||{}).docs)||[];
const own=()=>(S().docsOwn||[]).map(x=>Object.assign({own:1, ext:"link"},x));
const size=b=>b>1e6? (b/1e6).toFixed(1).replace(".",",")+" MB" : Math.max(1,Math.round(b/1e3))+" kB";
let st={q:""}, urls=[];
const freeUrls=()=>{ urls.forEach(u=>URL.revokeObjectURL(u)); urls=[]; };
function row(x){
  return `<div class="item drow"><span style="font-size:22px">${ICON[x.ext]||"📄"}</span><a class="t" href="#" data-dview="${h(x.id)}" style="text-decoration:none;color:inherit"><b>${h(x.n)}</b><span class="small muted">${x.own?"vlastní odkaz":(x.ext||"").toUpperCase()+" · "+size(x.size||0)}${x.d?" · "+h(x.d):""}</span></a>
    ${x.own?`<button class="btn small danger" data-ddel="${h(x.id)}" title="Odebrat">✕</button>`:`<button class="btn small" data-ddl="${h(x.id)}" title="Stáhnout">⬇</button>`}</div>`;
}
const loading=()=>!TEAM.content()? `<p class="muted small">Načítám dokumenty… Pokud se nenačtou, připoj se k internetu.</p>` : "";
function view(cat){
  if(!TEAM.content()) TEAM.ready().then(()=>{ if(/^#\/(dokumenty|partneri)/.test(location.hash)) APP.render(); }).catch(()=>{});
  const q=D.norm(st.q), list=teamDocs().filter(x=>!String(x.cat).startsWith("p:")).concat(own()).filter(x=>(!cat||x.cat===cat) && (!q||D.norm(x.n+" "+(x.d||"")).includes(q)));
  return `<h1>Dokumenty</h1><p class="muted small">Podklady ke schůzkám pro celý tým. Klikni pro náhled, ⬇ stáhne originál. Dokumenty partnerů najdeš v sekci <a href="#/partneri">Partneři</a>.</p>
  <div class="row" style="gap:8px;flex-wrap:wrap;margin:8px 0"><input id="docQ" placeholder="Hledat…" value="${h(st.q)}" style="flex:1;min-width:200px"><a class="btn" href="#/partneri">Partneři</a><button class="btn" id="docAdd">+ Vlastní odkaz</button></div>
  <div class="tabs"><button data-dcat="" class="${cat?"":"on"}">Vše</button>${CATS.map(([k,n])=>`<button data-dcat="${k}" class="${cat===k?"on":""}">${n}</button>`).join("")}</div>
  ${loading()}${CATS.filter(([k])=>!cat||cat===k).map(([k,n])=>{ const xs=list.filter(x=>x.cat===k); return xs.length?`<h3 style="margin:16px 0 6px">${n}</h3><div class="card list" style="padding:4px 12px">${xs.map(row).join("")}</div>`:""; }).join("")||(TEAM.content()?`<p class="muted">Nic nenalezeno.</p>`:"")}`;
}
/* ---------- Partneři ---------- */
const ALIAS={kb:["kb ","komercni"],burinka:["burinka","stavebni sporitelna"],cs:["ceska sporitelna"],mpss:["modra pyramida","mpss"],generali:["generali"],unicredit:["unicredit"],raiffeisen:["raiffeisen"]};
const partners=()=>Object.entries((window.FPTPL&&FPTPL.partners)||{}).sort((a,b)=>a[1].n.localeCompare(b[1].n,"cs"));
function partnersView(key){
  if(!TEAM.content()) TEAM.ready().then(()=>{ if(/^#\/partneri/.test(location.hash)) APP.render(); }).catch(()=>{});
  const docs=teamDocs();
  if(!key) return `<h1>Partneři</h1><p class="muted small">Partnerské společnosti, informace o nich a jejich dokumenty.</p>${loading()}
    <div class="pgrid">${partners().map(([k,p])=>{ const n=docs.filter(x=>x.cat==="p:"+k).length; return `<a class="pcard" href="#/partneri/${k}"><span class="plogo">${p.logo?`<img src="img/partneri/${h(p.logo)}" alt="${h(p.n)}">`:h(p.n)}</span><b>${h(p.n)}</b><span class="small muted">${n? n+" "+(n===1?"dokument":n<5?"dokumenty":"dokumentů") : "bez dokumentů"}</span></a>`; }).join("")}</div>`;
  const p=(FPTPL.partners||{})[key]; if(!p) return `<p>Partner nenalezen. <a href="#/partneri">Zpět</a></p>`;
  const xs=docs.filter(x=>x.cat==="p:"+key), al=ALIAS[key]||[D.norm(p.n)], clients=STORE.people().filter(x=>!x.deleted&&(x.products||[]).some(pr=>{ const i=D.norm(pr.institution||"")+" "; return al.some(w=>i.includes(w)); })).length;
  return `<div class="row"><a href="#/partneri" class="btn small ghost">← Partneři</a></div>
    <div class="card" style="margin-top:8px"><div class="row" style="gap:16px;align-items:center;flex-wrap:wrap"><span class="plogo big">${p.logo?`<img src="img/partneri/${h(p.logo)}" alt="${h(p.n)}">`:""}</span><h1 style="margin:0">${h(p.n)}</h1></div>
      <ul style="margin:12px 0 0;padding-left:20px">${(p.about||[]).map(a=>`<li>${h(a)}</li>`).join("")}</ul>
      ${clients?`<p class="small muted" style="margin:10px 0 0">U tohoto partnera má produkt ${clients} ${clients===1?"tvůj kontakt":clients<5?"tvoje kontakty":"tvých kontaktů"}.</p>`:""}</div>
    <h3 style="margin:16px 0 6px">Dokumenty (${xs.length})</h3>${loading()}
    ${xs.length?`<div class="card list" style="padding:4px 12px">${xs.map(row).join("")}</div>`:(TEAM.content()?`<p class="muted">K tomuto partnerovi zatím nejsou dokumenty.</p>`:"")}`;
}
/* ---------- náhled a stažení ---------- */
async function blobOf(x, which){ const buf=await TEAM.file(which==="pdf"? x.pdf : x.orig); const ext=which==="pdf"?"pdf":x.ext; return new Blob([buf],{type:MIME[ext]||"application/octet-stream"}); }
async function download(x){
  try{ APP.toast("Stahuji…"); const b=await blobOf(x,"orig"), u=URL.createObjectURL(b); const a=document.createElement("a"); a.href=u; a.download=x.fname||x.n; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(u),30000); }
  catch(e){ APP.toast("Stažení se nepovedlo: "+e.message); }
}
async function preview(x){
  if(x.own){ window.open(x.f,"_blank","noopener"); return; }
  const img=["jpg","jpeg","png"].includes(x.ext), canPdf=x.ext==="pdf"||x.pdf;
  APP.modal(`<div class="row between" style="margin-bottom:8px;gap:8px;flex-wrap:wrap"><h2 style="margin:0">${h(x.n)}</h2><span class="row" style="gap:6px"><button class="btn" id="dOpen" disabled>↗ Otevřít</button><button class="btn primary" id="dDl">⬇ Stáhnout${x.pdf?" ("+x.ext.toUpperCase()+")":""}</button><button class="btn" id="dClose">Zavřít</button></span></div>
    <div id="dBody" class="docprev"><p class="muted">Načítám…</p></div>`, async c=>{
    c.closest(".modal").classList.add("wide");
    c.querySelector("#dClose").onclick=()=>{ freeUrls(); APP.close(); };
    c.querySelector("#dDl").onclick=()=>download(x);
    try{
      const b=await blobOf(x, img? "orig" : (canPdf? (x.pdf?"pdf":"orig") : "orig")), u=URL.createObjectURL(b); urls.push(u);
      const body=c.querySelector("#dBody"); if(!body) return;
      body.innerHTML= img? `<img src="${u}" alt="" style="max-width:100%;border-radius:10px;display:block;margin:auto">`
        : canPdf? `<iframe src="${u}" title="${h(x.n)}" style="width:100%;height:74vh;border:1px solid var(--line);border-radius:10px;background:#fff"></iframe><p class="small muted" style="margin:6px 0 0">Na mobilu, když se náhled nezobrazí, použij ↗ Otevřít.</p>`
        : `<p>Tento typ souboru nejde zobrazit v aplikaci. Stáhni si ho.</p>`;
      const o=c.querySelector("#dOpen"); o.disabled=false; o.onclick=()=>window.open(u,"_blank");
    }catch(e){ const body=c.querySelector("#dBody"); if(body) body.innerHTML=`<p class="danger">Dokument se nepodařilo otevřít: ${h(e.message)}</p>`; }
  });
}
function add(){
  APP.modal(`<h2>Vlastní dokument</h2><p class="small muted">Vlož odkaz na soubor (např. Google Disk). Uvidíš ho jen ty.</p>
    <label>Název</label><input id="d_n"><label>Odkaz</label><input id="d_f" placeholder="https://…">
    <label>Typ schůzky</label><select id="d_c">${CATS.map(([k,n])=>`<option value="${k}">${n}</option>`).join("")}</select>
    <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn" id="d_x">Zrušit</button><button class="btn primary" id="d_s">Uložit</button></div>`, c=>{
    c.querySelector("#d_x").onclick=APP.close;
    c.querySelector("#d_s").onclick=()=>{ const n=c.querySelector("#d_n").value.trim(), f=c.querySelector("#d_f").value.trim();
      if(!n||!/^https:\/\//.test(f)){ APP.toast("Vyplň název a odkaz začínající https://"); return; }
      const s=S(); s.docsOwn=s.docsOwn||[]; s.docsOwn.push({id:"own_"+D.uid(), n, f, cat:c.querySelector("#d_c").value}); STORE.settingsChanged(); APP.close(); APP.render(); };
  });
}
const find=id=>teamDocs().concat(own()).find(y=>y.id===id);
function bindRows(){
  document.querySelectorAll("[data-dview]").forEach(a=>a.onclick=e=>{ e.preventDefault(); const x=find(a.dataset.dview); if(x) preview(x); });
  document.querySelectorAll("[data-ddl]").forEach(b=>b.onclick=()=>{ const x=find(b.dataset.ddl); if(x) download(x); });
  document.querySelectorAll("[data-ddel]").forEach(b=>b.onclick=()=>{ if(!confirm("Odebrat odkaz?")) return; const s=S(); s.docsOwn=(s.docsOwn||[]).filter(x=>x.id!==b.dataset.ddel); STORE.settingsChanged(); APP.render(); });
}
function bind(){
  const q=document.getElementById("docQ"); if(q) q.oninput=()=>{ st.q=q.value; const p=q.selectionStart; APP.render(); const n=document.getElementById("docQ"); n.focus(); n.setSelectionRange(p,p); };
  document.querySelectorAll("[data-dcat]").forEach(b=>b.onclick=()=>{ location.hash="#/dokumenty"+(b.dataset.dcat?"/"+b.dataset.dcat:""); });
  const a=document.getElementById("docAdd"); if(a) a.onclick=add;
  bindRows();
}
window.DOCS={view, bind, partnersView, partnersBind:bindRows, CATS};
})();
