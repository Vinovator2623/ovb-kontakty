/* Správa týmu (jen pro správce): uživatelé s osobními kódy, pozastavení, platnost, poznámky, oznámení.
   Do dat uživatelů nevidí – správce zná jen jméno, Google účet a kód.
   Seznam uživatelů je v repozitáři zašifrovaný (docs/enc/admin.bin) klíčem správců, ten je v meta.json zabalený
   osobním klíčem každého správce. Změny se zapisují na GitHub tokenem správce (Nastavení → Správa týmu).
   Každé zveřejnění vymění klíč obsahu, takže pozastavený člověk se k novému obsahu nedostane. */
(function(){
const h=D.esc, S=()=>STORE.settings(), C=()=>TEAM.crypto;
const REPO="Vinovator2623/ovb-kontakty", BR="main", ITER=210000;
const APPURL="https://vinovator2623.github.io/ovb-kontakty/";
const ALPH="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
let adm=null, dirty=false, busy="", loadErr="", tab="lide", myTag=null;
const isSelf=u=>myTag? u.t===myTag : !!u.me;
const tok=()=>(S().admin&&S().admin.token)||"";
const newCode=()=>{ const r=C().rand(10); let s=""; r.forEach((b,i)=>{ s+=ALPH[b%32]; if(i===4) s+="-"; }); return s; };
const uid=()=>"u"+C().tohex(C().rand(5));
const today=()=>D.today();
const active=u=>u.status!=="paused" && !(u.until && u.until<today());
const stateOf=u=>u.status==="paused"? ["Pozastavený","warn"] : (u.until && u.until<today())? ["Platnost skončila","warn"] : ["Aktivní","ok"];

/* ---- GitHub ---- */
async function gh(path, opt, raw){
  if(window.PREVIEW || window.TEST || (window.OBSAH && OBSAH.nahled)) throw new Error("V náhledu a testovacím režimu se na GitHub nezapisuje");
  const r=await fetch("https://api.github.com"+path, Object.assign({}, opt, {headers:Object.assign({Authorization:"Bearer "+tok(), Accept: raw? "application/vnd.github.raw+json" : "application/vnd.github+json", "X-GitHub-Api-Version":"2022-11-28"}, (opt&&opt.headers)||{})}));
  if(!r.ok){ let m=""; try{ m=(await r.json()).message||""; }catch(e){} const e=new Error(r.status===401?"Token je neplatný nebo vypršel":r.status===403||r.status===404?"Token nemá přístup k repozitáři (Contents: Read and write)":("GitHub "+r.status+" "+m)); e.status=r.status; throw e; }
  return raw? r.arrayBuffer() : r.json();
}
const getRaw=p=>gh(`/repos/${REPO}/contents/${p}?ref=${BR}&t=${Date.now()}`, {cache:"no-store"}, true);
async function commit(files, message){
  for(let attempt=0; attempt<3; attempt++){
    const ref=await gh(`/repos/${REPO}/git/ref/heads/${BR}`), base=ref.object.sha;
    const bc=await gh(`/repos/${REPO}/git/commits/${base}`);
    const tree=[]; for(const f of files){ const b=await gh(`/repos/${REPO}/git/blobs`,{method:"POST",body:JSON.stringify({content:typeof f.data==="string"? f.data : C().b64(f.data), encoding:typeof f.data==="string"?"utf-8":"base64"})}); tree.push({path:f.path, mode:"100644", type:"blob", sha:b.sha}); }
    const t=await gh(`/repos/${REPO}/git/trees`,{method:"POST",body:JSON.stringify({base_tree:bc.tree.sha, tree})});
    const c=await gh(`/repos/${REPO}/git/commits`,{method:"POST",body:JSON.stringify({message, tree:t.sha, parents:[base]})});
    try{ await gh(`/repos/${REPO}/git/refs/heads/${BR}`,{method:"PATCH",body:JSON.stringify({sha:c.sha})}); return c.sha; }
    catch(e){ if(e.status!==422) throw e; } // mezitím přibyl jiný commit (např. kurzy) → znovu
  }
  throw new Error("GitHub zápis se nepovedl, zkus to za chvíli");
}

/* ---- načtení ---- */
async function load(){
  loadErr="";
  if((window.PREVIEW||window.TEST)){ adm=adm||window.ADMIN_SAMPLE||{users:[],ann:[]}; return; }
  const m=await TEAM.meta(true).catch(()=>null);
  if(!m || m.v!==2){ adm=adm||{users:[], ann:[]}; adm.boot=true; seedMe(); return; }
  if(!TEAM.isAdmin()){ loadErr="Nejsi správce."; return; }
  const buf= tok()? await getRaw("docs/enc/admin.bin") : await (await fetch("docs/enc/admin.bin",{cache:"no-cache"})).arrayBuffer();
  adm=JSON.parse(new TextDecoder().decode(await C().dec(await C().aes(TEAM.admKey()), buf))); adm.boot=false;
  myTag=TEAM.kek()? await C().tagOf(TEAM.kek()) : null;
}
function seedMe(){ if(adm.users.length) return; const me=(window.EXTRA&&EXTRA.meOf&&EXTRA.meOf())||{};
  adm.users.push({id:uid(), first:me.firstName||"Já", last:me.lastName||"", google:(window.GAUTH&&GAUTH.email&&GAUTH.email())||"", code:newCode(), status:"active", until:"", note:"", admin:true, me:true, added:today()}); }

/* ---- zveřejnění ---- */
async function genNewsKey(){ const k=await crypto.subtle.generateKey({name:"RSA-OAEP", hash:"SHA-256", modulusLength:2048, publicExponent:new Uint8Array([1,0,1])}, true, ["encrypt","decrypt"]);
  const priv=await crypto.subtle.exportKey("jwk",k.privateKey), pub=await crypto.subtle.exportKey("jwk",k.publicKey); return {priv, pub:{kty:pub.kty,n:pub.n,e:pub.e,alg:pub.alg}, created:new Date().toISOString().slice(0,10)}; }
async function publish(note){
  if(!tok()) throw new Error("Nejdřív vlož GitHub token (karta Nastavení)");
  const m=JSON.parse(new TextDecoder().decode(await getRaw("docs/enc/meta.json")));
  const boot=m.v!==2, cbuf=await getRaw("docs/enc/content.bin");
  let plain, fk, salt, iter;
  if(boot){ const L=TEAM.legacyRaw(); if(!L) throw new Error("Na tomhle zařízení chybí týmový přístup");
    plain=JSON.parse(new TextDecoder().decode(await C().dec(await C().aes(L), cbuf))); fk=L; salt=C().tohex(C().rand(16)); iter=ITER; }
  else { const kc=TEAM.contentKeyRaw(); plain=JSON.parse(new TextDecoder().decode(await C().dec(await C().aes(kc), cbuf))); fk=C().unb64(plain.fk); salt=m.salt; iter=m.iter; }
  const files=[], users=adm.users.filter(active);
  if(!users.some(u=>u.admin)) throw new Error("Aspoň jeden aktivní uživatel musí být správce");
  for(const u of users){ if(!u.kek || u.kekSalt!==salt){ u.kek=C().b64(await C().deriveRaw(u.code, salt, iter)); u.kekSalt=salt; } u.t=await C().tagOf(C().unb64(u.kek)); }
  // zprávy z OVB: klíče pro celý tým; když někdo přístup ztratil, vznikne nový klíč
  adm.newsKeys=adm.newsKeys||[];
  if(!adm.newsKeys.length && S().ovbKey) adm.newsKeys.push(S().ovbKey);
  const newTags=new Set(users.map(u=>u.t)), removed=(m.users||[]).some(x=>!newTags.has(x.t));
  if(!adm.newsKeys.length || removed){ adm.newsKeys.unshift(await genNewsKey()); adm.newsKeys=adm.newsKeys.slice(0,3); files.push({path:"data/ovb-pub.json", data:JSON.stringify(adm.newsKeys[0].pub)+"\n"}); }
  const Kc=C().rand(32), Ka=C().rand(32), te=new TextEncoder(), hx=C().tohex;
  plain.fk=C().b64(fk); plain.newsKeys=adm.newsKeys.map(k=>k.priv);
  const box=u=>(adm.ann||[]).filter(a=>!(a.until && a.until<today()) && (a.to==="all" || (a.to||[]).includes(u.id))).map(a=>({id:a.id, title:a.title, text:a.text, date:a.date}));
  const mu=[]; for(const u of users){ const kek=C().unb64(u.kek), e={t:u.t, w:hx(await C().enc(kek,Kc))}; if(u.until) e.u=u.until; const b=box(u); if(b.length) e.m=hx(await C().enc(kek, te.encode(JSON.stringify(b)))); mu.push(e); }
  mu.sort((a,b)=>a.t.localeCompare(b.t));
  const admins=[]; for(const u of users.filter(u=>u.admin)) admins.push({t:u.t, w:hx(await C().enc(C().unb64(u.kek),Ka))});
  const meta={v:2, rev:(m.rev||0)+1, salt, iter, check:hx(await C().enc(Kc, te.encode("OVBK-TEAM"))), users:mu, admins, updated:new Date().toISOString().slice(0,10)};
  // klíč historie ze Správy obsahu mohl přibýt až po otevření téhle obrazovky, nesmí se ztratit
  if(!boot && !adm.verKey){ try{ const cur=JSON.parse(new TextDecoder().decode(await C().dec(await C().aes(TEAM.admKey()), await getRaw("docs/enc/admin.bin")))); if(cur.verKey) adm.verKey=cur.verKey; }catch(e){} }
  const save=Object.assign({}, adm); delete save.boot;
  files.push({path:"docs/enc/content.bin", data:await C().enc(Kc, te.encode(JSON.stringify(plain)))});
  files.push({path:"docs/enc/admin.bin", data:await C().enc(Ka, te.encode(JSON.stringify(save)))});
  files.push({path:"docs/enc/meta.json", data:JSON.stringify(meta)});
  await commit(files, "Správa týmu: "+(note||"úprava přístupů"));
  // tohle zařízení přejde na nové klíče hned
  const self= users.find(u=>u.t===myTag) || users.find(u=>u.me && u.admin);
  if(self){ myTag=self.t; await TEAM.adopt(meta, C().unb64(self.kek)); }
  adm.boot=false; dirty=false;
  return {removed, boot};
}

/* ---- zobrazení ---- */
function msgFor(u){ return `Ahoj ${SKLON.voc(u.first, D.genderOf({firstName:u.first,lastName:u.last}))}, tady je tvůj přístup do aplikace OVB Hub: ${APPURL}\nTvůj osobní kód: ${u.code}\nZadáváš ho jen jednou na prvním zařízení, na dalších se pak stačí přihlásit Googlem. Kód nikomu nedávej.`; }
function userRow(u){ const [st,cls]=stateOf(u);
  return `<div class="item adm-u" data-u="${u.id}">${FX.avatar({firstName:u.first, lastName:u.last})}<span class="t"><b>${h(u.first+" "+(u.last||""))}${u.admin?` <span class="chip" style="font-weight:500">správce</span>`:""}</b>
    <span class="small muted">${h(u.google||"bez Google účtu")}${u.until?` · do ${h(D.fmtDate(u.until))}`:""}</span>${u.note?`<span class="small" style="display:block;opacity:.8">${h(u.note)}</span>`:""}</span>
    <span class="chip ${cls}">${st}</span><button class="btn small ghost" data-ued="${u.id}" title="Upravit">${ic("pencil")}</button></div>`; }
function annRow(a){ const to=a.to==="all"? "všem" : (a.to||[]).map(id=>{ const u=adm.users.find(x=>x.id===id); return u? u.first+" "+(u.last||"")[0]+"." : null; }).filter(Boolean).join(", ")||"nikomu";
  return `<div class="item"><span class="t"><b>${h(a.title)}</b><span class="small muted">${h(D.fmtDate(a.date))} · ${h(to)}${a.until?` · do ${h(D.fmtDate(a.until))}`:""}</span><span class="small" style="display:block;white-space:pre-line">${h(a.text||"")}</span></span><button class="btn small ghost" data-aed="${a.id}">${ic("pencil")}</button></div>`; }
function view(){
  if(!adm && !loadErr){ load().then(()=>APP.render()).catch(e=>{ loadErr=e.message; APP.render(); }); return `<h1>Správa týmu</h1><p class="muted">Načítám…</p>`; }
  if(loadErr) return `<h1>Správa týmu</h1><p class="muted">${h(loadErr)}</p>`;
  const T=[["lide","Uživatelé"],["ozn","Oznámení"],["nast","Nastavení"]];
  return `<div class="row between"><h1>Správa týmu</h1><a class="btn small ghost" href="#/nastaveni">Zpět</a></div>
  <p class="small muted" style="margin-top:-6px">Vidíš jen jména, Google účty a kódy. Do dat uživatelů nevidíš.</p>
  ${adm.boot?`<div class="card" style="border-left:4px solid var(--warn,#d9822b)"><b>Osobní kódy zatím nejsou zapnuté.</b> <span class="small muted">(Jen pro vedoucího týmu, bez jeho GitHub tokenu se nic neuloží.)</span><p class="small">Přidej uživatele a pak ťukni na <b>Uložit a zveřejnit</b>. Tím se zapnou osobní kódy a společný kód přestane platit. Lidé, které nepřidáš, se do aplikace nedostanou.</p></div>`:""}
  <div class="tabs" style="margin:8px 0">${T.map(([k,n])=>`<button class="${tab===k?"on":""}" data-atab="${k}">${n}</button>`).join("")}</div>
  ${tab==="lide"? `<div class="card list" style="padding:4px 12px">${adm.users.map(userRow).join("")||`<p class="muted small">Zatím nikdo.</p>`}</div><button class="btn" id="admAdd" style="margin-top:8px">${ic("plus")} Přidat uživatele</button>`
  : tab==="ozn"? `<p class="small muted">Oznámení uvidí vybraní lidé na Přehledu. Dorazí po zveřejnění.</p><div class="card list" style="padding:4px 12px">${(adm.ann||[]).slice().sort((a,b)=>b.date.localeCompare(a.date)).map(annRow).join("")||`<p class="muted small">Žádná oznámení.</p>`}</div><button class="btn" id="annAdd" style="margin-top:8px">${ic("plus")} Nové oznámení</button>`
  : settingsTab()}
  <div class="card" style="position:sticky;bottom:72px;margin-top:14px;display:flex;gap:10px;align-items:center;justify-content:space-between;${dirty||adm.boot?"":"opacity:.7"}">
    <span class="small">${busy? h(busy) : dirty? "Máš neuložené změny." : adm.boot? "Připraveno k zapnutí osobních kódů." : "Vše je zveřejněné."}</span>
    <button class="btn primary" id="admPub" ${busy||(!dirty&&!adm.boot)?"disabled":""}>Uložit a zveřejnit</button></div>`;
}
function settingsTab(){ const t=tok();
  return `<div class="card"><h3 style="margin-top:0">GitHub token</h3>
    <p class="small">Změny se ukládají do repozitáře aplikace. K tomu potřebuje aplikace tvůj token. Uloží se do nastavení a přes Google Disk se přenese na tvoje další zařízení (doporučuji mít zapnuté šifrování dat na Disku).</p>
    <ol class="small" style="padding-left:18px"><li>Otevři <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">github.com → Fine-grained token</a>.</li><li>Název třeba „OVB Hub admin“, Expiration 1 rok.</li><li>Repository access: <b>Only select repositories</b> → <b>ovb-kontakty</b>.</li><li>Permissions → Repository → <b>Contents: Read and write</b>. Nic dalšího.</li><li>Generate token, zkopíruj a vlož sem.</li></ol>
    <input type="password" id="admTok" placeholder="github_pat_…" value="${h(t)}" autocomplete="off" style="width:100%">
    <div class="row" style="gap:6px;margin-top:8px"><button class="btn primary small" id="admTokSave">Uložit token</button><button class="btn small" id="admTokTest" ${t?"":"disabled"}>Vyzkoušet</button>${t?`<button class="btn small ghost" id="admTokDel">Odebrat</button>`:""}</div></div>
    <div class="card"><h3 style="margin-top:0">Zprávy z OVB</h3><p class="small">Zprávy z Finreportu jsou šifrované pro celý tým. Klíč k nim dostane každý aktivní uživatel automaticky. Když někomu přístup pozastavíš, při zveřejnění vznikne nový klíč.</p>
    <p class="small muted">${adm.newsKeys&&adm.newsKeys.length? "Klíč z "+h(D.fmtDate(adm.newsKeys[0].created||"")) : S().ovbKey? "Při zveřejnění se použije tvůj stávající klíč." : "Klíč vznikne při zveřejnění."}</p></div>`; }

function userModal(u){ const isNew=!u; u=u||{id:uid(), first:"", last:"", google:"", code:newCode(), status:"active", until:"", note:"", admin:false, added:today()};
  APP.modal(`<h2>${isNew?"Nový uživatel":"Uživatel"}</h2>
    <div class="row" style="gap:8px"><div style="flex:1"><label>Jméno</label><input id="uF" value="${h(u.first)}"></div><div style="flex:1"><label>Příjmení</label><input id="uL" value="${h(u.last)}"></div></div>
    <label>Google účet</label><input id="uG" type="email" value="${h(u.google)}" placeholder="jmeno@gmail.com">
    <label>Osobní kód</label><div class="row" style="gap:6px"><input id="uC" readonly value="${h(u.code)}" style="flex:1;font-family:monospace;letter-spacing:1px"><button class="btn small" id="uNew" title="Nový kód">${ic("refresh")}</button></div>
    <div class="row" style="gap:6px;margin-top:6px;flex-wrap:wrap"><button class="btn small" id="uCopy">${ic("copy")} Zkopírovat zprávu s kódem</button>${navigator.share?`<button class="btn small" id="uShare">Poslat…</button>`:""}</div>
    <label>Platnost do (nepovinné)</label><input id="uU" type="date" value="${h(u.until||"")}">
    <label>Poznámka</label><textarea id="uN" rows="2">${h(u.note||"")}</textarea>
    <label class="row" style="gap:8px;margin-top:8px"><input type="checkbox" id="uA" ${u.admin?"checked":""} style="width:auto"> Správce (vidí Správu týmu)</label>
    <div class="row" style="justify-content:space-between;gap:8px;margin-top:14px;flex-wrap:wrap">
      <span>${isNew?"":`<button class="btn small ${u.status==="paused"?"":"danger"}" id="uP">${u.status==="paused"?"Obnovit přístup":"Pozastavit přístup"}</button> <button class="btn small ghost" id="uDel">Smazat</button>`}</span>
      <span><button class="btn" id="uX">Zrušit</button> <button class="btn primary" id="uOk">${isNew?"Přidat":"Uložit"}</button></span></div>
    <p class="small muted" id="uHint">${!isNew?"Nový kód: starý přestane platit po zveřejnění.":""}</p>`, c=>{
    const q=s=>c.querySelector(s); let code=u.code;
    const read=()=>({first:q("#uF").value.trim(), last:q("#uL").value.trim(), google:q("#uG").value.trim(), until:q("#uU").value, note:q("#uN").value.trim(), admin:q("#uA").checked});
    q("#uNew").onclick=()=>{ code=newCode(); q("#uC").value=code; };
    q("#uCopy").onclick=()=>{ const t=msgFor(Object.assign({},u,read(),{code})); (navigator.clipboard? navigator.clipboard.writeText(t) : Promise.reject()).then(()=>APP.toast("Zpráva zkopírovaná")).catch(()=>APP.toast("Nejde zkopírovat")); };
    if(q("#uShare")) q("#uShare").onclick=()=>navigator.share({text:msgFor(Object.assign({},u,read(),{code}))}).catch(()=>{});
    q("#uX").onclick=APP.close;
    q("#uOk").onclick=()=>{ const v=read(); if(!v.first){ APP.toast("Vyplň jméno"); return; }
      if(isSelf(u) && !v.admin && !adm.users.some(x=>x!==u && x.admin && active(x))){ APP.toast("Musí zůstat aspoň jeden správce"); return; }
      if(code!==u.code){ delete u.kek; delete u.kekSalt; } Object.assign(u, v, {code}); if(isNew) adm.users.push(u); dirty=true; APP.close(); APP.render(); };
    if(q("#uP")) q("#uP").onclick=()=>{ if(isSelf(u) && u.status!=="paused"){ APP.toast("Sám sebe pozastavit nejde"); return; } u.status=u.status==="paused"?"active":"paused"; dirty=true; APP.close(); APP.render(); };
    if(q("#uDel")) q("#uDel").onclick=()=>{ if(isSelf(u)){ APP.toast("Sám sebe smazat nejde"); return; } if(!confirm(`Smazat ${u.first} ${u.last||""} ze seznamu? Přístup ztratí po zveřejnění.`)) return; adm.users=adm.users.filter(x=>x!==u); (adm.ann||[]).forEach(a=>{ if(Array.isArray(a.to)) a.to=a.to.filter(id=>id!==u.id); }); dirty=true; APP.close(); APP.render(); };
  }); }
function annModal(a){ const isNew=!a; a=a||{id:"a"+Date.now().toString(36), title:"", text:"", date:today(), until:"", to:[]};
  APP.modal(`<h2>${isNew?"Nové oznámení":"Oznámení"}</h2><label>Nadpis</label><input id="aT" value="${h(a.title)}"><label>Text</label><textarea id="aX" rows="4">${h(a.text)}</textarea>
    <label>Zobrazovat do (nepovinné)</label><input id="aU" type="date" value="${h(a.until||"")}">
    <label>Komu</label><label class="row" style="gap:8px"><input type="checkbox" id="aAll" ${a.to==="all"?"checked":""} style="width:auto"> Všem</label>
    <div id="aWho">${adm.users.map(u=>`<label class="row" style="gap:8px"><input type="checkbox" data-to="${u.id}" ${a.to==="all"||(a.to||[]).includes(u.id)?"checked":""} style="width:auto"> ${h(u.first+" "+(u.last||""))}</label>`).join("")}</div>
    <div class="row" style="justify-content:space-between;gap:8px;margin-top:14px"><span>${isNew?"":`<button class="btn small ghost" id="aDel">Smazat</button>`}</span><span><button class="btn" id="aC">Zrušit</button> <button class="btn primary" id="aOk">${isNew?"Přidat":"Uložit"}</button></span></div>`, c=>{
    const q=s=>c.querySelector(s); const sync=()=>c.querySelectorAll("[data-to]").forEach(x=>{ if(q("#aAll").checked) x.checked=true; x.disabled=q("#aAll").checked; }); q("#aAll").onchange=sync; sync();
    q("#aC").onclick=APP.close;
    q("#aOk").onclick=()=>{ const t=q("#aT").value.trim(); if(!t){ APP.toast("Vyplň nadpis"); return; }
      const to=q("#aAll").checked? "all" : [...c.querySelectorAll("[data-to]:checked")].map(x=>x.dataset.to); if(to!=="all" && !to.length){ APP.toast("Vyber, komu se má zobrazit"); return; }
      Object.assign(a,{title:t, text:q("#aX").value.trim(), until:q("#aU").value, to}); adm.ann=adm.ann||[]; if(isNew) adm.ann.push(a); dirty=true; APP.close(); APP.render(); };
    if(q("#aDel")) q("#aDel").onclick=()=>{ adm.ann=adm.ann.filter(x=>x!==a); dirty=true; APP.close(); APP.render(); };
  }); }
function bind(){
  const v=document.getElementById("view"), on=(s,f)=>{ const e=v.querySelector(s); if(e) e.onclick=f; };
  v.querySelectorAll("[data-atab]").forEach(a=>a.onclick=()=>{ tab=a.dataset.atab; APP.render(); });
  v.querySelectorAll("[data-ued]").forEach(b=>b.onclick=()=>userModal(adm.users.find(u=>u.id===b.dataset.ued)));
  v.querySelectorAll("[data-aed]").forEach(b=>b.onclick=()=>annModal(adm.ann.find(a=>a.id===b.dataset.aed)));
  on("#admAdd",()=>userModal()); on("#annAdd",()=>annModal());
  on("#admTokSave",()=>{ const t=v.querySelector("#admTok").value.trim(); S().admin=Object.assign({}, S().admin, {token:t}); STORE.settingsChanged(); APP.toast(t?"Token uložen":"Token odebrán"); APP.render(); });
  on("#admTokDel",()=>{ S().admin=Object.assign({}, S().admin, {token:""}); STORE.settingsChanged(); APP.render(); });
  on("#admTokTest",async()=>{ try{ const r=await gh(`/repos/${REPO}`); APP.toast(r.permissions&&r.permissions.push? "Token funguje, zápis je povolený" : "Token čte, ale nemá právo zápisu"); }catch(e){ APP.toast(e.message); } });
  on("#admPub",async()=>{
    if(adm.boot && !confirm(`Zapnout osobní kódy? Společný kód přestane platit. Přístup budou mít jen lidé ze seznamu (${adm.users.filter(active).length}).`)) return;
    if((window.PREVIEW||window.TEST)){ dirty=false; adm.boot=false; APP.toast("V náhledu a testovacím režimu se nic nezveřejňuje, ve skutečné aplikaci by se teď změny uložily"); APP.render(); return; }
    busy="Zveřejňuji…"; APP.render();
    try{ const r=await publish(); busy=""; APP.toast(r.boot? "Osobní kódy zapnuté" : "Zveřejněno. Ostatním se změna projeví do pár minut."); }
    catch(e){ busy=""; APP.toast("Nepovedlo se: "+e.message); }
    APP.render(); });
}
// Odkaz v Nastavení: správce; před zapnutím osobních kódů ho vidí každý (bez GitHub tokenu vedoucího se ale nic uložit nedá)
function settingsLink(){ if(!(TEAM.isAdmin() || window.PREVIEW || !TEAM.personal())) return "";
  return `<a class="btn" href="#/admin" style="display:flex;justify-content:center;gap:8px;margin:10px 0">${ic("users")} Správa týmu</a>${TEAM.isAdmin() && !window.PREVIEW? `<a class="btn" href="sprava/" target="_blank" rel="noopener" style="display:flex;justify-content:center;gap:8px;margin:10px 0">${ic("pencil")} Správa obsahu</a>` : ""}`; }
window.ADMIN={view, bind, settingsLink, _publish:publish, _load:load, _state:()=>adm, newCode};
})();
