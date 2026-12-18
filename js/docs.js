/* Dokumenty ke schůzkám a Partneři. Společné dokumenty jsou v šifrovaném týmovém obsahu (TEAM).
   Vlastní dokumenty si každý přidá sám: soubor se nahraje na jeho Google Disk (složka aplikace / Dokumenty),
   odkaz na něj se uloží do jeho nastavení. Společné dokumenty si může skrýt, popis partnera upravit. */
(function(){
const h=D.esc, S=()=>STORE.settings();
const CATS=[["analyza","Analýza"],["poradek","Poradenství"],["nabor","ÚR / nábor"],["servis","Doporučení a servis"],["jine","Ostatní"]];
const ICON={pdf:ic("file-text"),doc:ic("file-text"),docx:ic("file-text"),ppt:ic("presentation"),pptx:ic("presentation"),xls:ic("sheet"),xlsx:ic("sheet"),jpg:ic("image"),jpeg:ic("image"),png:ic("image"),link:ic("link")};
const MIME={pdf:"application/pdf",jpg:"image/jpeg",jpeg:"image/jpeg",png:"image/png",docx:"application/vnd.openxmlformats-officedocument.wordprocessingml.document",pptx:"application/vnd.openxmlformats-officedocument.presentationml.presentation",xlsx:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"};
const MAXMB=25;
const teamDocs=()=>((TEAM.content()||{}).docs)||[];
const own=()=>(S().docsOwn||[]).map(x=>Object.assign({own:1, ext:x.drive?"":"link"},x));
const hidden=()=>new Set(S().docsHidden||[]);
const size=b=>b>1e6? (b/1e6).toFixed(1).replace(".",",")+" MB" : Math.max(1,Math.round(b/1e3))+" kB";
const extOf=n=>{ const m=String(n||"").toLowerCase().match(/\.([a-z0-9]{1,5})$/); return m? m[1] : ""; };
let st={q:"", showHidden:false}, urls=[];
const freeUrls=()=>{ urls.forEach(u=>URL.revokeObjectURL(u)); urls=[]; };
function row(x){
  const isHidden=!x.own && hidden().has(x.id);
  const meta=x.own? (x.drive? "vlastní · "+(x.ext||"").toUpperCase()+(x.size?" · "+size(x.size):"") : "vlastní odkaz") : (x.ext||"").toUpperCase()+" · "+size(x.size||0);
  return `<div class="item drow${isHidden?" muted":""}"><span class="dic">${ICON[x.ext]||ic("file")}</span><a class="t" href="#" data-dview="${h(x.id)}" style="text-decoration:none;color:inherit"><b>${h(x.n)}</b><span class="small muted">${meta}${x.d?" · "+h(x.d):""}</span></a>
    ${x.own&&!x.drive?"":`<button class="btn small" data-ddl="${h(x.id)}" title="Stáhnout">${ic("download")}</button>`}
    ${x.own?`<button class="btn small danger" data-ddel="${h(x.id)}" title="Smazat">${ic("x")}</button>`:isHidden?`<button class="btn small" data-dunhide="${h(x.id)}" title="Znovu zobrazit">${ic("undo")}</button>`:`<button class="btn small ghost" data-dhide="${h(x.id)}" title="Skrýt (jen u tebe)">${ic("x")}</button>`}</div>`;
}
const loading=()=>!TEAM.content()? `<p class="muted small">Načítám dokumenty… Pokud se nenačtou, připoj se k internetu.</p>` : "";
// seznam dokumentů pro danou kategorii; skryté jen když je zapnuté zobrazení
function listFor(match){
  const hid=hidden(), all=teamDocs().concat(own()).filter(x=>match(String(x.cat||"")));
  const vis=all.filter(x=>x.own||!hid.has(x.id)), nh=all.length-vis.length;
  return {items: st.showHidden? all : vis, nh};
}
const hiddenNote=nh=>nh? `<p class="small muted" style="margin-top:10px">Skryté dokumenty: ${nh}. <a href="#" id="docShowHidden">${st.showHidden?"Schovat skryté":"Zobrazit skryté"}</a></p>` : "";
function view(cat){
  if(!TEAM.content()) TEAM.ready().then(()=>{ if(/^#\/(dokumenty|partneri)/.test(location.hash)) APP.render(); }).catch(()=>{});
  const q=D.norm(st.q), L=listFor(c=>!c.startsWith("p:") && (!cat||c===cat)), list=L.items.filter(x=>!q||D.norm(x.n+" "+(x.d||"")).includes(q));
  return `<h1>Dokumenty</h1><p class="muted small">Podklady ke schůzkám pro celý tým a tvoje vlastní dokumenty. Klikni pro náhled, ${ic("download")} stáhne originál, ${ic("x")} dokument skryje (jen u tebe). Dokumenty partnerů najdeš v sekci <a href="#/partneri">Partneři</a>.</p>
  <div class="row" style="gap:8px;flex-wrap:wrap;margin:8px 0"><input id="docQ" placeholder="Hledat…" value="${h(st.q)}" style="flex:1;min-width:200px"><a class="btn" href="#/partneri">Partneři</a><button class="btn primary" id="docAdd">+ Přidat dokument</button></div>
  <div class="tabs"><button data-dcat="" class="${cat?"":"on"}">Vše</button>${CATS.map(([k,n])=>`<button data-dcat="${k}" class="${cat===k?"on":""}">${n}</button>`).join("")}</div>
  ${loading()}${CATS.filter(([k])=>!cat||cat===k).map(([k,n])=>{ const xs=list.filter(x=>x.cat===k); return xs.length?`<h3 style="margin:16px 0 6px">${n}</h3><div class="card list" style="padding:4px 12px">${xs.map(row).join("")}</div>`:""; }).join("")||(TEAM.content()?`<p class="muted">Nic nenalezeno.</p>`:"")}
  ${hiddenNote(L.nh)}`;
}
/* ---------- Partneři ---------- */
const ALIAS={kb:["kb ","komercni"],burinka:["burinka","stavebni sporitelna"],cs:["ceska sporitelna"],mpss:["modra pyramida","mpss"],generali:["generali"],unicredit:["unicredit"],raiffeisen:["raiffeisen"]};
// Doplňující údaje o partnerech (typ, skupina, web). Upravit si je může každý sám v detailu partnera.
const PINFO={
  allianz:{typ:"Pojišťovna a penzijní společnost", skup:"Allianz SE (Německo)", web:"https://www.allianz.cz"},
  amundi:{typ:"Investiční společnost", skup:"Crédit Agricole (Francie)", web:"https://www.amundi.cz"},
  conseq:{typ:"Investiční a penzijní společnost", skup:"Conseq Finance (Česko)", web:"https://www.conseq.cz"},
  direct:{typ:"Pojišťovna", skup:"Direct Group (Česko)", web:"https://www.direct.cz"},
  generali:{typ:"Pojišťovna", skup:"Generali Group (Itálie)", web:"https://www.generaliceska.cz"},
  kb:{typ:"Banka a pojišťovna", skup:"Société Générale (Francie)", web:"https://www.kb.cz"},
  kooperativa:{typ:"Pojišťovna", skup:"Vienna Insurance Group (Rakousko)", web:"https://www.koop.cz"},
  mbank:{typ:"Banka", skup:"mBank (Polsko)", web:"https://www.mbank.cz"},
  metlife:{typ:"Životní pojišťovna", skup:"MetLife (USA)", web:"https://www.metlife.cz"},
  mpss:{typ:"Stavební spořitelna", skup:"Komerční banka / Société Générale", web:"https://www.modrapyramida.cz"},
  nn:{typ:"Životní pojišťovna a penzijní společnost", skup:"NN Group (Nizozemsko)", web:"https://www.nn.cz"},
  raiffeisen:{typ:"Banka a stavební spořitelna", skup:"Raiffeisen Bank International (Rakousko)", web:"https://www.rb.cz"},
  burinka:{typ:"Stavební spořitelna", skup:"Česká spořitelna / Erste Group", web:"https://www.burinka.cz"},
  unicredit:{typ:"Banka", skup:"UniCredit (Itálie)", web:"https://www.unicreditbank.cz"},
  uniqa:{typ:"Pojišťovna", skup:"UNIQA Insurance Group (Rakousko)", web:"https://www.uniqa.cz"},
  youplus:{typ:"Životní pojišťovna", skup:"Lichtenštejnsko", web:""},
  cs:{typ:"Banka a penzijní společnost", skup:"Erste Group (Rakousko)", web:"https://www.csas.cz"},
  cpp:{typ:"Pojišťovna", skup:"Vienna Insurance Group (Rakousko)", web:"https://www.cpp.cz"},
  csob:{typ:"Banka, pojišťovna, stavební spořitelna", skup:"KBC Group (Belgie)", web:"https://www.csob.cz"}
};
const partners=()=>Object.entries((window.FPTPL&&FPTPL.partners)||{}).sort((a,b)=>a[1].n.localeCompare(b[1].n,"cs"));
// údaje partnera včetně vlastních úprav
function pdata(key){
  const p=(FPTPL.partners||{})[key]; if(!p) return null;
  const e=(S().partnerEdit||{})[key]||{}, i=PINFO[key]||{};
  return {n:p.n, logo:p.logo, about:e.about||p.about||[], typ:e.typ??i.typ??"", skup:e.skup??i.skup??"", web:e.web??i.web??"", note:e.note||"", edited:!!(S().partnerEdit||{})[key]};
}
function partnersView(key){
  if(!TEAM.content()) TEAM.ready().then(()=>{ if(/^#\/partneri/.test(location.hash)) APP.render(); }).catch(()=>{});
  if(!key){
    const hid=hidden(), cnt=k=>teamDocs().filter(x=>x.cat==="p:"+k&&!hid.has(x.id)).length+own().filter(x=>x.cat==="p:"+k).length;
    return `<h1>Partneři</h1><p class="muted small">Partnerské společnosti, informace o nich a jejich dokumenty.</p>${loading()}
    <div class="pgrid">${partners().map(([k,p])=>{ const n=cnt(k); return `<a class="pcard" href="#/partneri/${k}"><span class="plogo">${p.logo?`<img src="img/partneri/${h(p.logo)}" alt="${h(p.n)}">`:h(p.n)}</span><b>${h(p.n)}</b><span class="small muted">${n? n+" "+(n===1?"dokument":n<5?"dokumenty":"dokumentů") : "bez dokumentů"}</span></a>`; }).join("")}</div>`;
  }
  const p=pdata(key); if(!p) return `<p>Partner nenalezen. <a href="#/partneri">Zpět</a></p>`;
  const L=listFor(c=>c==="p:"+key), al=ALIAS[key]||[D.norm(p.n)];
  const clients=STORE.people().filter(x=>!x.deleted&&(x.products||[]).some(pr=>{ const i=D.norm(pr.institution||"")+" "; return al.some(w=>i.includes(w)); })).length;
  return `<div class="row"><a href="#/partneri" class="btn small ghost">← Partneři</a></div>
    <div class="card" style="margin-top:8px"><div class="row between" style="gap:16px;align-items:center;flex-wrap:wrap"><div class="row" style="gap:16px;align-items:center;flex-wrap:wrap"><span class="plogo big">${p.logo?`<img src="img/partneri/${h(p.logo)}" alt="${h(p.n)}">`:""}</span><h1 style="margin:0">${h(p.n)}</h1></div><button class="btn small" id="pEdit">${ic("pencil")} Upravit popis</button></div>
      <dl class="pinfo" style="margin:10px 0 0">${p.typ?`<dt>Typ</dt><dd>${h(p.typ)}</dd>`:""}${p.skup?`<dt>Skupina</dt><dd>${h(p.skup)}</dd>`:""}${p.web?`<dt>Web</dt><dd><a href="${h(p.web)}" target="_blank" rel="noopener">${h(p.web.replace(/^https?:\/\/(www\.)?/,""))}</a></dd>`:""}</dl>
      <ul style="margin:12px 0 0;padding-left:20px">${p.about.map(a=>`<li>${h(a)}</li>`).join("")}</ul>
      ${p.note?`<p style="margin:10px 0 0;white-space:pre-wrap"><b>Moje poznámky:</b> ${h(p.note)}</p>`:""}
      ${clients?`<p class="small muted" style="margin:10px 0 0">U tohoto partnera má produkt ${clients} ${clients===1?"tvůj kontakt":clients<5?"tvoje kontakty":"tvých kontaktů"}.</p>`:""}</div>
    <div class="row between" style="margin:16px 0 6px"><h3 style="margin:0">Dokumenty (${L.items.length})</h3><button class="btn small primary" id="pDocAdd">+ Přidat dokument</button></div>${loading()}
    ${L.items.length?`<div class="card list" style="padding:4px 12px">${L.items.map(row).join("")}</div>`:(TEAM.content()?`<p class="muted">K tomuto partnerovi zatím nejsou dokumenty.</p>`:"")}
    ${hiddenNote(L.nh)}`;
}
function editPartner(key){
  const p=pdata(key); if(!p) return;
  APP.modal(`<h2>${h(p.n)}: popis</h2><p class="small muted">Úpravy uvidíš jen ty (uloží se do tvého nastavení).</p>
    <label>Typ</label><input id="pe_t" value="${h(p.typ)}"><label>Skupina</label><input id="pe_s" value="${h(p.skup)}"><label>Web</label><input id="pe_w" value="${h(p.web)}" placeholder="https://…">
    <label>Popis (každý bod na nový řádek)</label><textarea id="pe_a" rows="5">${h(p.about.join("\n"))}</textarea>
    <label>Moje poznámky (kontakt na obchodníka, klientská linka, tipy)</label><textarea id="pe_n" rows="3">${h(p.note)}</textarea>
    <div class="row between" style="margin-top:12px">${p.edited?`<button class="btn ghost" id="pe_r">Obnovit výchozí</button>`:"<span></span>"}<span class="row"><button class="btn" id="pe_x">Zrušit</button><button class="btn primary" id="pe_ok">Uložit</button></span></div>`, c=>{
    c.querySelector("#pe_x").onclick=APP.close;
    const r=c.querySelector("#pe_r"); if(r) r.onclick=()=>{ const s=S(); if(s.partnerEdit) delete s.partnerEdit[key]; STORE.settingsChanged(); APP.close(); APP.render(); };
    c.querySelector("#pe_ok").onclick=()=>{ const v=id=>c.querySelector(id).value.trim(), w=v("#pe_w");
      if(w && !/^https?:\/\//.test(w)){ APP.toast("Web musí začínat https://"); return; }
      const s=S(); s.partnerEdit=s.partnerEdit||{}; s.partnerEdit[key]={typ:v("#pe_t"), skup:v("#pe_s"), web:w, about:v("#pe_a").split("\n").map(x=>x.trim()).filter(Boolean), note:v("#pe_n")};
      STORE.settingsChanged(); APP.close(); APP.render(); };
  });
}
/* ---------- náhled a stažení ---------- */
async function blobOf(x, which){
  if(x.own&&x.drive){ const buf=await SYNC.files.get(x.drive); return new Blob([buf],{type:MIME[x.ext]||"application/octet-stream"}); }
  const buf=await TEAM.file(which==="pdf"? x.pdf : x.orig); const ext=which==="pdf"?"pdf":x.ext; return new Blob([buf],{type:MIME[ext]||"application/octet-stream"});
}
const errMsg=e=> e&&e.needTap? "Je potřeba obnovit přihlášení Google. Ťukni na stav synchronizace nahoře a zkus to znovu." : (e&&e.message)||String(e);
async function download(x){
  try{ APP.toast("Stahuji…"); const b=await blobOf(x,"orig"), u=URL.createObjectURL(b); const a=document.createElement("a"); a.href=u; a.download=x.fname||x.n; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(u),30000); }
  catch(e){ APP.toast("Stažení se nepovedlo: "+errMsg(e)); }
}
async function preview(x){
  if(x.own && !x.drive){ window.open(x.f,"_blank","noopener"); return; }
  const img=["jpg","jpeg","png"].includes(x.ext), canPdf=x.ext==="pdf"||x.pdf;
  APP.modal(`<div class="row between" style="margin-bottom:8px;gap:8px;flex-wrap:wrap"><h2 style="margin:0">${h(x.n)}</h2><span class="row" style="gap:6px"><button class="btn" id="dOpen" disabled>${ic("external")} Otevřít</button><button class="btn primary" id="dDl">${ic("download")} Stáhnout${x.pdf?" ("+x.ext.toUpperCase()+")":""}</button><button class="btn" id="dClose">Zavřít</button></span></div>
    <div id="dBody" class="docprev"><p class="muted">Načítám…</p></div>`, async c=>{
    c.closest(".modal").classList.add("wide");
    c.querySelector("#dClose").onclick=()=>{ freeUrls(); APP.close(); };
    c.querySelector("#dDl").onclick=()=>download(x);
    try{
      const b=await blobOf(x, img? "orig" : (x.pdf?"pdf":"orig")), u=URL.createObjectURL(b); urls.push(u);
      const body=c.querySelector("#dBody"); if(!body) return;
      body.innerHTML= img? `<img src="${u}" alt="" style="max-width:100%;border-radius:10px;display:block;margin:auto">`
        : canPdf? `<iframe src="${u}" title="${h(x.n)}" style="width:100%;height:74vh;border:1px solid var(--line);border-radius:10px;background:#fff"></iframe><p class="small muted" style="margin:6px 0 0">Na mobilu, když se náhled nezobrazí, použij ${ic("external")} Otevřít.</p>`
        : `<p>Tento typ souboru nejde zobrazit v aplikaci. Stáhni si ho.</p>`;
      const o=c.querySelector("#dOpen"); o.disabled=false; o.onclick=()=>window.open(u,"_blank");
    }catch(e){ const body=c.querySelector("#dBody"); if(body) body.innerHTML=`<p class="danger">Dokument se nepodařilo otevřít: ${h(errMsg(e))}</p>`; }
  });
}
// Přidání vlastního dokumentu (soubor na Google Disk, nebo odkaz). cat = výchozí kategorie (u partnera "p:klíč")
function add(cat){
  const opts=CATS.map(([k,n])=>[k,n]).concat(partners().map(([k,p])=>["p:"+k,"Partner: "+p.n]));
  APP.modal(`<h2>Přidat dokument</h2>
    <div class="tabs" style="margin:0 0 8px"><button data-dmode="file" class="on">Soubor</button><button data-dmode="link">Odkaz</button></div>
    <div id="dm_file"><label>Soubor (PDF, obrázek, Word, PowerPoint, Excel; max. ${MAXMB} MB)</label><input type="file" id="d_file" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.ppt,.pptx,.xls,.xlsx">
      <p class="small muted" style="margin:4px 0 0">Soubor se uloží na tvůj Google Disk do složky aplikace (Dokumenty) a uvidíš ho na všech svých zařízeních. Ostatní členové týmu ho nevidí.</p></div>
    <div id="dm_link" class="hidden"><label>Odkaz</label><input id="d_f" placeholder="https://…"></div>
    <label>Název</label><input id="d_n"><label>Popis (nepovinné)</label><input id="d_d">
    <label>Kam patří</label><select id="d_c">${opts.map(([k,n])=>`<option value="${h(k)}" ${k===(cat||"analyza")?"selected":""}>${h(n)}</option>`).join("")}</select>
    <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn" id="d_x">Zrušit</button><button class="btn primary" id="d_s">Uložit</button></div>`, c=>{
    let mode="file";
    c.querySelectorAll("[data-dmode]").forEach(b=>b.onclick=()=>{ mode=b.dataset.dmode; c.querySelectorAll("[data-dmode]").forEach(z=>z.classList.toggle("on",z===b)); c.querySelector("#dm_file").classList.toggle("hidden",mode!=="file"); c.querySelector("#dm_link").classList.toggle("hidden",mode!=="link"); });
    const fi=c.querySelector("#d_file"), nm=c.querySelector("#d_n");
    fi.onchange=()=>{ const f=fi.files[0]; if(f&&!nm.value.trim()) nm.value=f.name.replace(/\.[^.]+$/,""); };
    c.querySelector("#d_x").onclick=APP.close;
    const btn=c.querySelector("#d_s");
    btn.onclick=async()=>{ const n=nm.value.trim(), d=c.querySelector("#d_d").value.trim(), ct=c.querySelector("#d_c").value;
      if(mode==="link"){ const f=c.querySelector("#d_f").value.trim();
        if(!n||!/^https:\/\//.test(f)){ APP.toast("Vyplň název a odkaz začínající https://"); return; }
        const s=S(); s.docsOwn=s.docsOwn||[]; s.docsOwn.push({id:"own_"+D.uid(), n, d, f, cat:ct}); STORE.settingsChanged(); APP.close(); APP.render(); return; }
      const f=fi.files[0]; if(!f){ APP.toast("Vyber soubor"); return; }
      if(f.size>MAXMB*1e6){ APP.toast(`Soubor je větší než ${MAXMB} MB`); return; }
      if(!GAUTH.configured()){ APP.toast("Pro nahrání souboru je potřeba přihlášení Google (Nastavení → Synchronizace)"); return; }
      btn.disabled=true; btn.textContent="Nahrávám…";
      try{ const r=await SYNC.files.upload(f);
        const s=S(); s.docsOwn=s.docsOwn||[]; s.docsOwn.push({id:"own_"+D.uid(), n:n||f.name, d, cat:ct, drive:r.id, ext:extOf(f.name), size:f.size, fname:f.name}); STORE.settingsChanged(); APP.close(); APP.toast("Dokument nahrán"); APP.render(); }
      catch(e){ btn.disabled=false; btn.textContent="Uložit"; APP.toast("Nahrání se nepovedlo: "+errMsg(e)); }
    };
  });
}
const find=id=>teamDocs().concat(own()).find(y=>y.id===id);
function bindRows(){
  document.querySelectorAll("[data-dview]").forEach(a=>a.onclick=e=>{ e.preventDefault(); const x=find(a.dataset.dview); if(x) preview(x); });
  document.querySelectorAll("[data-ddl]").forEach(b=>b.onclick=()=>{ const x=find(b.dataset.ddl); if(x) download(x); });
  document.querySelectorAll("[data-ddel]").forEach(b=>b.onclick=async()=>{ const x=find(b.dataset.ddel); if(!x) return;
    if(!confirm(x.drive? "Smazat dokument? Soubor se přesune do koše na tvém Google Disku." : "Odebrat odkaz?")) return;
    if(x.drive){ try{ await SYNC.files.trash(x.drive); }catch(e){ APP.toast("Soubor na Disku se nepodařilo smazat: "+errMsg(e)); } }
    const s=S(); s.docsOwn=(s.docsOwn||[]).filter(y=>y.id!==x.id); STORE.settingsChanged(); APP.render(); });
  document.querySelectorAll("[data-dhide]").forEach(b=>b.onclick=()=>{ const s=S(); s.docsHidden=[...new Set([...(s.docsHidden||[]), b.dataset.dhide])]; STORE.settingsChanged(); APP.toast("Dokument skryt. Vrátíš ho přes Zobrazit skryté."); APP.render(); });
  document.querySelectorAll("[data-dunhide]").forEach(b=>b.onclick=()=>{ const s=S(); s.docsHidden=(s.docsHidden||[]).filter(x=>x!==b.dataset.dunhide); STORE.settingsChanged(); APP.render(); });
  const sh=document.getElementById("docShowHidden"); if(sh) sh.onclick=e=>{ e.preventDefault(); st.showHidden=!st.showHidden; APP.render(); };
}
function bind(cat){
  const q=document.getElementById("docQ"); if(q) q.oninput=()=>{ st.q=q.value; const p=q.selectionStart; APP.render(); const n=document.getElementById("docQ"); n.focus(); n.setSelectionRange(p,p); };
  document.querySelectorAll("[data-dcat]").forEach(b=>b.onclick=()=>{ location.hash="#/dokumenty"+(b.dataset.dcat?"/"+b.dataset.dcat:""); });
  const a=document.getElementById("docAdd"); if(a) a.onclick=()=>add(cat);
  bindRows();
}
function partnersBind(key){
  bindRows();
  const e=document.getElementById("pEdit"); if(e) e.onclick=()=>editPartner(key);
  const a=document.getElementById("pDocAdd"); if(a) a.onclick=()=>add("p:"+key);
}
window.DOCS={view, bind, partnersView, partnersBind, CATS};
})();
