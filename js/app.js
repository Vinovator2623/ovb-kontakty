/* Hlavní řízení: zámek PINem, směrování, formuláře, nastavení a režim úprav */
(function(){
const h=D.esc, S=()=>STORE.settings();
const $=s=>document.querySelector(s);
let hiddenAt=0;

/* Paměť posunutí: po překreslení zůstane stránka, posunuté pruhy, sloupce i rozbalené sekce tam, kde byly.
   Po návratu tlačítkem Zpět se obnoví i předchozí stránka. */
const SCROLL={
  mem:new Map(), last:null, back:false,
  key(e, seen){ const k=(e.id? "#"+e.id : [e.tagName, String(e.className).split(" ").filter(c=>c&&!/^(on|drop|drag|open|fx.*)$/.test(c)).join("."), e.dataset.stage||e.dataset.fps||e.dataset.area||e.dataset.obj||""].join("|"))+(e.tagName==="DETAILS"? "|"+((e.querySelector("summary")||{}).textContent||"").replace(/[\d\s.,/]+/g," ").trim().slice(0,60) : ""), n=seen[k]=(seen[k]||0)+1; return k+"~"+n; },
  // .kbar je posuvník nástěnky, ten se srovná podle ní sám
  each(v, fn){ const seen={}; v.querySelectorAll("*").forEach(e=>{ if(e.namespaceURI!=="http://www.w3.org/1999/xhtml" || (e.classList.contains("kbar")&&e.closest(".view")&&!e.closest(".kp"))) return; const d=e.tagName==="DETAILS"; if(d || e.scrollWidth>e.clientWidth || e.scrollHeight>e.clientHeight) fn(e, SCROLL.key(e,seen), d); }); },
  take(v){ const m={y:window.scrollY, els:{}, open:{}}; SCROLL.each(v,(e,k,d)=>{ if(d) m.open[k]=e.open; else if(e.scrollLeft||e.scrollTop) m.els[k]=[e.scrollLeft,e.scrollTop]; }); return m; },
  put(v, m, all){ if(!m) return; if(all) SCROLL.each(v,(e,k,d)=>{ if(d && k in m.open && e.open!==m.open[k]) e.open=m.open[k]; });
    SCROLL.each(v,(e,k,d)=>{ const p=!d && m.els[k]; if(p){ e.scrollLeft=p[0]; e.scrollTop=p[1]; } });
    if(all) window.scrollTo(0,m.y); }
};
const APP = {
  toast(msg){ const t=$("#toast"); t.textContent=msg; t.classList.remove("hidden"); clearTimeout(t._t); t._t=setTimeout(()=>t.classList.add("hidden"),2600); },
  modal(html, bind){ $("#modal").classList.remove("wide"); $("#modalCard").innerHTML=html; $("#modal").classList.remove("hidden"); if(bind) bind($("#modalCard")); },
  close(){ $("#modal").classList.add("hidden"); $("#modal").classList.remove("wide"); $("#modalCard").innerHTML=""; },
  // Překreslení po synchronizaci. Když právě něco píšeš, počká, až pole opustíš (jinak by zmizela klávesnice).
  refresh(){
    if(!STORE.isUnlocked() || !$("#modal").classList.contains("hidden")) return;
    if(window.FORMS && FORMS.active()) return; // formulář analýzy v rámu se nepřekresluje
    const a=document.activeElement;
    if(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && $("#view").contains(a)){
      if(!APP._pend){ APP._pend=true; a.addEventListener("blur",()=>{ APP._pend=false; setTimeout(()=>APP.refresh(),300); },{once:true}); }
      return;
    }
    const y=window.scrollY; APP.render(); window.scrollTo(0,y);
  },
  render(){
    if(!STORE.isUnlocked()) return;
    const parts=(location.hash.replace(/^#\/?/,"")||"").split("/");
    const r=parts[0]||"home", v=$("#view");
    const key=location.hash||"#/", same=SCROLL.last===key; if(SCROLL.last!=null) SCROLL.mem.set(SCROLL.last, SCROLL.take(v)); SCROLL.last=key;
    // vodorovně posunuté pruhy záložek (kalkulačky, filtry…) zůstanou po přepnutí na stejném místě
    const hs=APP._lastR===r? [...v.querySelectorAll(".ktabs,.tabs")].map(e=>e.scrollLeft) : []; APP._lastR=r;
    NAVO.apply();
    document.querySelectorAll("[data-nav]").forEach(a=>a.classList.toggle("active", a.dataset.nav===(r==="osoba"||r==="mapa"||r==="plan"||r==="analyza"||r==="ur"?"lide":r==="obrazovka"?"vice":r)||(a.dataset.nav==="vice"&&["import","admin",...NAVO.rest()].includes(r))));
    if(r==="home"){ v.innerHTML=V.home(); V.homeBind(); }
    else if(r==="lide"){ v.innerHTML=V.lide(); V.lideBind(); }
    else if(r==="proces"){ v.innerHTML=V.proces(parts[1]); V.procesBind(); }
    else if(r==="osoba"){ v.innerHTML=V.osoba(parts[1]); V.osobaBind(parts[1]); }
    else if(r==="cile"){ v.innerHTML=V.cile(); V.cileBind(); }
    else if(r==="mapa"){ v.innerHTML=MAPA.view(); MAPA.bind(); }
    else if(r==="plan"){ v.innerHTML=PLAN.view(parts[1],parts[2]); PLAN.bind(); }
    else if(r==="analyza"){ v.innerHTML=FORMS.view(parts[1]); FORMS.bind(); }
    else if(r==="obrazovka"){ v.innerHTML=FORMS.screen(); FORMS.bindScreen(); }
    else if(r==="namitky"){ v.innerHTML=OBJ.view(); OBJ.bind(); }
    else if(r==="argumenty"){ v.innerHTML=ARG.view(parts[1],parts[2]); ARG.bind(parts[1]); }
    else if(r==="ur"){ v.innerHTML=UR.view(parts[1],parts[2]); UR.bind(parts[1],parts[2]); }
    else if(r==="navrh"){ v.innerHTML=NAVRH.view(); NAVRH.bind(); }
    else if(r==="kalkulacky"){ v.innerHTML=KALK.view(parts[1]); KALK.bind(parts[1]); }
    else if(r==="partneri"){ v.innerHTML=DOCS.partnersView(parts[1]); DOCS.partnersBind(parts[1]); }
    else if(r==="dokumenty"){ v.innerHTML=DOCS.view(parts[1]); DOCS.bind(parts[1]); }
    else if(r==="volani"){ v.innerHTML=CALLS.view(); }
    else if(r==="navod"){ v.innerHTML=GUIDE.navod(); GUIDE.navodBind(); }
    else if(r==="import"){ v.innerHTML=IMPORT.view(); IMPORT.bind(); }
    else if(r==="admin"){ v.innerHTML=ADMIN.view(); ADMIN.bind(); }
    else if(r==="nastaveni"){ v.innerHTML=settingsView(parts[1]); settingsBind(); }
    else { v.innerHTML=V.home(); V.homeBind(); }
    const bn=CALLS.banner(); if(bn) v.insertAdjacentHTML("afterbegin",bn);
    CALLS.bindAll();
    v.querySelectorAll(".ktabs,.tabs").forEach((e,i)=>{ if(hs[i]) e.scrollLeft=hs[i]; const on=e.querySelector(".on"); if(on){ const a=on.getBoundingClientRect(), q=e.getBoundingClientRect(); if(a.left<q.left) e.scrollLeft-=q.left-a.left+16; else if(a.right>q.right) e.scrollLeft+=a.right-q.right+16; } });
    SCROLL.put(v, SCROLL.mem.get(key), same||SCROLL.back); APP._kept=!same&&SCROLL.back&&SCROLL.mem.has(key); SCROLL.back=false;
    if(window.FX) FX.after();
  },

  /* ---- Co je nového ---- */
  showChanges(onlyNew){
    let seen=""; try{ seen=localStorage.getItem("ovbk.seenVersion")||""; }catch(e){}
    const list= onlyNew? VER.newerThan(seen) : VER.CHANGES;
    const one=c=>`<h3 style="margin:14px 0 4px">Verze ${h(c.v)} <span class="small muted">${D.fmtDate(c.date)}</span></h3><ul style="margin:0;padding-left:20px">${c.items.map(i=>`<li>${h(i)}</li>`).join("")}</ul>`;
    APP.modal(`<h2>${onlyNew?"Co je nového ve verzi "+h(VER.VERSION):"Historie verzí"}</h2>
      ${list.slice(0,3).map(one).join("")}
      ${list.length>3?`<div id="chMore" class="hidden">${list.slice(3).map(one).join("")}</div><button class="btn sm" id="chMoreBtn" style="margin-top:10px">Více (${list.length-3} starších verzí)</button>`:""}
      <div class="row" style="margin-top:16px"><button class="btn primary" id="chOk">Rozumím</button>${onlyNew?`<a class="btn" href="#/navod" id="chGuide">Otevřít návod</a>`:""}</div>`,
      c=>{ c.querySelector("#chOk").onclick=()=>APP.close(); const g=c.querySelector("#chGuide"); if(g) g.onclick=()=>APP.close();
        const mb=c.querySelector("#chMoreBtn"); if(mb) mb.onclick=()=>{ c.querySelector("#chMore").classList.remove("hidden"); mb.remove(); }; });
    try{ localStorage.setItem("ovbk.seenVersion", VER.VERSION); }catch(e){}
  },

  /* ---- Formulář osoby ---- */
  personForm(p, prefill){
    const isNew=!p; p=p||D.newPerson(Object.assign({roles:{klient:{stage:S().pipelines.klient.stages[0].id}, nabor:{stage:S().pipelines.nabor.stages[0].id}}}, prefill||{}));
    const F=(k,html)=>D.fieldOn(k)? html : ""; // pole odebraná v Nastavení se nezobrazí, jejich údaje zůstanou beze změny
    const dl=(id,arr)=>`<datalist id="${id}">${arr.map(x=>`<option value="${h(x)}">`).join("")}</datalist>`;
    const cf=S().customFields.map(f=>{ const v=(p.custom||{})[f.id];
      if(f.type==="checkbox") return `<label class="toggle"><input type="checkbox" data-cf="${f.id}" ${v?"checked":""}> ${h(f.name)}</label>`;
      if(f.type==="select") return `<label>${h(f.name)}</label><select data-cf="${f.id}"><option value=""></option>${(f.options||[]).map(o=>`<option ${v===o?"selected":""}>${h(o)}</option>`).join("")}</select>`;
      return `<label>${h(f.name)}</label><input data-cf="${f.id}" type="${f.type==="number"?"number":f.type==="date"?"date":"text"}" value="${h(v||"")}">`; }).join("");
    APP.modal(`<h2>${isNew?"Nový kontakt":"Upravit kontakt"}</h2>
      <div class="grid g2"><div><label>Jméno</label><input id="f_firstName" value="${h(p.firstName)}"></div><div><label>Příjmení</label><input id="f_lastName" value="${h(p.lastName)}"></div>
      <div><label>Telefon</label><input id="f_phone" type="tel" value="${h(p.phone)}"></div>${F("email",`<div><label>E-mail</label><input id="f_email" type="email" value="${h(p.email)}"></div>`)}
      ${F("birthDate",`<div><label>Datum narození</label><input id="f_birthDate" type="date" value="${h(p.birthDate||"")}"></div><div><label>Svátek</label><input value="${h(BDAY.nameDayLabel(p))}" disabled placeholder="podle jména"></div>`)}
      ${F("city",`<div><label>Město</label><input id="f_city" value="${h(p.city)}"></div>`)}${F("address",`<div><label>Adresa</label><input id="f_address" value="${h(p.address)}"></div>`)}
      ${F("company",`<div><label>Firma / škola</label><input id="f_company" value="${h(p.company)}"></div>`)}${F("status",`<div><label>Status</label><input id="f_status" list="dl_st" value="${h(p.status)}"></div>`)}
      ${F("gender",`<div><label>Pohlaví</label><select id="f_gender"><option value="">Automaticky${p.firstName||p.lastName?` (${D.GENDER[D.genderOf(Object.assign({},p,{gender:""}))]||"?"})`:""}</option><option value="m" ${p.gender==="m"?"selected":""}>Muž</option><option value="z" ${p.gender==="z"?"selected":""}>Žena</option></select></div>`)}
      ${F("category",`<div><label>Kategorie</label><input id="f_category" list="dl_cat" value="${h(p.category)}"></div>`)}
      ${F("referredBy",`<div><label>${SKLON.rod(p,"Doporučil ho","Doporučil ji")}</label><input id="f_ref" list="dl_ppl" value="${h(p.referredBy&&STORE.person(p.referredBy)?D.fullName(STORE.person(p.referredBy)):"")}" placeholder="začni psát jméno"></div>`)}</div>
      <datalist id="dl_ppl">${STORE.people().filter(x=>x.id!==p.id).map(x=>`<option value="${h(D.fullName(x))}">${h(x.phone||x.category||"")}</option>`).join("")}</datalist>
      ${dl("dl_st",S().statuses)}${dl("dl_cat",S().categories)}
      ${F("tags",`<label>Povaha (štítky)</label><div class="checks">${S().tags.map(t=>`<label class="${(p.tags||[]).includes(t)?"on":""}"><input type="checkbox" data-tag="${h(t)}" ${(p.tags||[]).includes(t)?"checked":""}>${h(t)}</label>`).join("")}</div>`)}
      <label>Role</label><label class="toggle"><input type="checkbox" id="r_klient" ${p.roles.klient?"checked":""}> Potenciální klient</label><label class="toggle"><input type="checkbox" id="r_nabor" ${p.roles.nabor?"checked":""}> Nábor (spolupracovník)</label>
      ${cf}
      ${F("notes",`<label>Poznámky</label><textarea id="f_notes">${h(p.notes)}</textarea>`)}
      <div class="row between" style="margin-top:14px">${isNew?"<span></span>":`<button class="btn danger" id="pDel">Smazat</button>`}<div class="row"><button class="btn" id="pCancel">Zrušit</button><button class="btn primary" id="pSave">Uložit</button></div></div>`,
    c=>{
      c.querySelectorAll(".checks input").forEach(i=>i.onchange=()=>i.parentElement.classList.toggle("on",i.checked));
      c.querySelector("#pCancel").onclick=APP.close;
      const del=c.querySelector("#pDel"); if(del) del.onclick=()=>{ if(confirmBox("Opravdu smazat kontakt "+D.fullName(p)+"?")){ BDAY.removePerson(p).catch(()=>{}); STORE.deletePerson(p.id); APP.close(); location.hash="#/lide"; } };
      c.querySelector("#pSave").onclick=()=>{
        const g=id=>c.querySelector("#f_"+id).value.trim();
        const data={}; ["firstName","lastName","phone","email","birthDate","city","address","company","status","gender","category","notes"].forEach(k=>{ data[k]= c.querySelector("#f_"+k)? g(k) : (p[k]||""); });
        if(!data.firstName && !data.lastName && !data.phone){ APP.toast("Vyplň aspoň jméno nebo telefon"); return; }
        if(!isNew){ const dup=IMP.findMatch(STORE.people().filter(x=>x.id!==p.id), data); if(dup && !confirmBox(`Pozor, podobný kontakt už existuje: ${D.fullName(dup)} (${dup.phone||"bez tel."}). Přesto uložit?`)) return; }
        else { const dup=IMP.findMatch(STORE.people(), data); if(dup && !confirmBox(`Tento kontakt už asi máš: ${D.fullName(dup)} (${dup.phone||"bez tel."}). Přesto vytvořit nový?`)) return; }
        if(data.status && !S().statuses.includes(data.status)){ S().statuses.push(data.status); STORE.settingsChanged(); }
        if(data.category && !S().categories.includes(data.category)){ S().categories.push(data.category); STORE.settingsChanged(); }
        data.tags= D.fieldOn("tags")? [...c.querySelectorAll("[data-tag]:checked")].map(i=>i.dataset.tag) : (p.tags||[]);
        if(!c.querySelector("#f_ref")) data.referredBy=p.referredBy||"";
        else { const rn=D.norm(c.querySelector("#f_ref").value); const rp=rn? STORE.people().find(x=>x.id!==p.id && D.norm(D.fullName(x))===rn) : null;
          if(rn && !rp){ APP.toast("Doporučitele „"+c.querySelector("#f_ref").value+"“ jsem v kontaktech nenašel"); return; }
          data.referredBy= rp? rp.id : ""; }
        const custom=Object.assign({},p.custom); c.querySelectorAll("[data-cf]").forEach(i=>custom[i.dataset.cf]= i.type==="checkbox"? i.checked : i.value); data.custom=custom;
        let target;
        if(isNew){ target=STORE.addPerson(Object.assign({}, data, {roles:{}})); }
        else { target=p; Object.assign(p,data); }
        ["klient","nabor"].forEach(role=>{ const on=c.querySelector("#r_"+role).checked;
          if(on && !target.roles[role]) STORE.setStage(target, role, S().pipelines[role].stages[0].id);
          if(!on && target.roles[role]) delete target.roles[role]; });
        STORE.touch(target); APP.close();
        if(isNew){ V.resetPersonTab(); location.hash="#/osoba/"+target.id; } else APP.render();
        BDAY.syncPerson(target).then(r=>{ if(r) APP.toast(r); }).catch(e=>APP.toast("Google Kalendář: "+e.message));
      };
    });
  },
  quickAdd(){
    APP.modal(`<h2>Rychle přidat kontakt</h2>
      <div class="grid g2"><div><label>Jméno</label><input id="q_first" autofocus></div><div><label>Příjmení</label><input id="q_last"></div></div>
      <label>Telefon</label><input id="q_phone" type="tel">
      <div class="${D.fieldOn("category")?"":"hidden"}"><label>Kategorie</label><input id="q_cat" list="dl_qc"><datalist id="dl_qc">${S().categories.map(x=>`<option value="${h(x)}">`).join("")}</datalist></div>
      <div class="${D.fieldOn("notes")?"":"hidden"}"><label>Poznámka</label><input id="q_note"></div>
      <label class="toggle"><input type="checkbox" id="q_k" checked> Potenciální klient</label><label class="toggle"><input type="checkbox" id="q_n" checked> Nábor</label>
      <div class="row between" style="margin-top:14px"><button class="btn" id="qMore">Víc polí…</button><div class="row"><button class="btn" id="qCancel">Zrušit</button><button class="btn primary" id="qSave">Přidat</button></div></div>`,
    c=>{
      setTimeout(()=>{ const f=c.querySelector("#q_first"); if(f) f.focus(); },50);
      c.querySelector("#qCancel").onclick=APP.close;
      c.querySelector("#qMore").onclick=()=>{
        const v=id=>c.querySelector(id).value.trim(), roles={};
        if(c.querySelector("#q_k").checked) roles.klient={stage:S().pipelines.klient.stages[0].id};
        if(c.querySelector("#q_n").checked) roles.nabor={stage:S().pipelines.nabor.stages[0].id};
        const pre={firstName:v("#q_first"), lastName:v("#q_last"), phone:v("#q_phone"), category:v("#q_cat"), notes:v("#q_note"), roles};
        APP.close(); APP.personForm(null, pre); };
      c.querySelector("#qSave").onclick=()=>{
        const d={firstName:c.querySelector("#q_first").value.trim(), lastName:c.querySelector("#q_last").value.trim(), phone:c.querySelector("#q_phone").value.trim(), category:c.querySelector("#q_cat").value.trim(), notes:c.querySelector("#q_note").value.trim()};
        if(!d.firstName && !d.phone){ APP.toast("Vyplň aspoň jméno nebo telefon"); return; }
        const dup=IMP.findMatch(STORE.people(), d); if(dup && !confirmBox(`Tento kontakt už asi máš: ${D.fullName(dup)} (${dup.phone||"bez tel."}). Přesto přidat?`)) return;
        if(d.category && !S().categories.includes(d.category)){ S().categories.push(d.category); STORE.settingsChanged(); }
        const p=STORE.addPerson(Object.assign(d,{roles:{}}));
        if(c.querySelector("#q_k").checked) STORE.setStage(p,"klient",S().pipelines.klient.stages[0].id);
        if(c.querySelector("#q_n").checked) STORE.setStage(p,"nabor",S().pipelines.nabor.stages[0].id);
        APP.close(); APP.toast("Přidáno: "+D.fullName(p)); APP.render();
      };
    });
  },
  productForm(p, prodId){
    const isNew=prodId==="new"; const pr= isNew? {id:D.uid(), type:"", institution:"", origin:"moje", anniversary:"", remind:true, remindDays:S().remindDays, note:"", taskId:"", bj:"", status:"aktivni", endDate:"", addedAt:D.today()} : Object.assign({}, p.products.find(x=>x.id===prodId));
    APP.modal(`<h2>${isNew?"Přidat produkt":"Upravit produkt"}</h2>
      <label>Typ produktu</label><div class="checks" id="ptype">${S().products.map(t=>`<label class="${pr.type===t?"on":""}"><input type="radio" name="pt" value="${h(t)}" ${pr.type===t?"checked":""}>${icProd(t)} ${h(t)}</label>`).join("")}</div>
      <label>Instituce</label><div class="checks logos" id="pinst">${S().institutions.map(t=>{ const lg=D.instLogo(t); return `<label class="${pr.institution===t?"on":""}${lg?" lg":""}" title="${h(t)}"><input type="radio" name="pi" value="${h(t)}" ${pr.institution===t?"checked":""}>${lg?`<img src="${lg}" alt="${h(t)}">`:h(t)}</label>`; }).join("")}</div>
      <label>Původ</label><div class="checks"><label class="${pr.origin==="moje"?"on":""}"><input type="radio" name="po" value="moje" ${pr.origin==="moje"?"checked":""}>Sjednáno mnou</label><label class="${pr.origin!=="moje"?"on":""}"><input type="radio" name="po" value="stavajici" ${pr.origin!=="moje"?"checked":""}>Stávající portfolio (jinde)</label></div>
      <div class="grid g2"><div><label>Počet BJ za produkt</label><input type="text" id="p_bj" inputmode="decimal" autocomplete="off" value="${h(pr.bj??"")}" placeholder="např. 12"></div>
      <div><label>Stav</label><select id="p_st">${Object.entries(D.PROD_STATUS).map(([k,n])=>`<option value="${k}" ${(pr.status||"aktivni")===k?"selected":""}>${n}</option>`).join("")}</select></div></div>
      <div id="p_endW" class="${(pr.status||"aktivni")==="aktivni"?"hidden":""}"><label>Datum vypovězení / zrušení</label><input type="date" id="p_end" value="${h(pr.endDate||"")}"></div>
      <div class="grid g2"><div><label>Datum sjednání / výročí</label><input type="date" id="p_ann" value="${h(pr.anniversary)}"></div>
      <div><label>Připomenout dní předem</label><input type="number" id="p_rd" min="0" value="${h(pr.remindDays??S().remindDays)}"></div></div>
      <div id="p_fixW" class="${/^hypot/i.test(pr.type||"")?"":"hidden"}"><label>Konec fixace hypotéky</label><input type="date" id="p_fix" value="${h(pr.fixEnd||"")}"><p class="small muted" style="margin:4px 0 0">Půl roku předem ti klienta připomenu v „Koho dnes oslovit“.</p></div>
      <label class="toggle"><input type="checkbox" id="p_rem" ${pr.remind?"checked":""}> Připomenout výročí${GT.configured()?" (Google Tasks)":""}</label>
      <label>Poznámka (bez čísla smlouvy)</label><input id="p_note" value="${h(pr.note)}">
      <div class="row between" style="margin-top:14px">${isNew?"<span></span>":`<button class="btn danger" id="prDel">Smazat</button>`}<div class="row"><button class="btn" id="prCancel">Zrušit</button><button class="btn primary" id="prSave">Uložit</button></div></div>`,
    c=>{
      c.querySelectorAll(".checks").forEach(g=>g.querySelectorAll("input").forEach(i=>i.onchange=()=>g.querySelectorAll("label").forEach(l=>l.classList.toggle("on", l.querySelector("input").checked))));
      c.querySelector("#prCancel").onclick=APP.close;
      c.querySelectorAll('input[name="pt"]').forEach(i=>i.addEventListener("change",()=>c.querySelector("#p_fixW").classList.toggle("hidden",!/^hypot/i.test(i.value))));
      const stSel=c.querySelector("#p_st"); stSel.onchange=()=>{ const inact=stSel.value!=="aktivni"; c.querySelector("#p_endW").classList.toggle("hidden",!inact); if(inact && !c.querySelector("#p_end").value) c.querySelector("#p_end").value=D.today(); };
      const del=c.querySelector("#prDel"); if(del) del.onclick=()=>{ if(!confirmBox("Smazat produkt?")) return; p.products=p.products.filter(x=>x.id!==pr.id); if(pr.taskId&&GT.configured()) GT.remove(pr.taskId); STORE.touch(p); APP.close(); APP.render(); };
      c.querySelector("#prSave").onclick=async()=>{
        const v=n=>{ const e=c.querySelector(`input[name="${n}"]:checked`); return e?e.value:""; };
        pr.type=v("pt"); pr.institution=v("pi"); pr.origin=v("po")||"moje";
        if(!pr.type){ APP.toast("Vyber typ produktu"); return; }
        pr.anniversary=c.querySelector("#p_ann").value; pr.remindDays=+c.querySelector("#p_rd").value||0; pr.remind=c.querySelector("#p_rem").checked; pr.note=c.querySelector("#p_note").value.trim();
        pr.fixEnd=/^hypot/i.test(pr.type)? c.querySelector("#p_fix").value : "";
        const bjv=c.querySelector("#p_bj").value.replace(",","."); pr.bj= bjv===""? "" : Math.max(0,+bjv||0);
        const wasActive=D.prodActive(pr); pr.status=stSel.value; pr.endDate= pr.status==="aktivni"? "" : (c.querySelector("#p_end").value||D.today());
        if(!isNew && wasActive && !D.prodActive(pr)) p.history.unshift({id:D.uid(),date:pr.endDate,text:`Produkt ${D.PROD_STATUS[pr.status].toLowerCase()}: ${pr.type}${pr.institution?" ("+pr.institution+")":""}`});
        if(isNew){ p.products=p.products||[]; p.products.push(pr); if(pr.origin==="moje") STORE.logEvent(p.id,"produkt",null,pr.id); p.history.unshift({id:D.uid(),date:D.today(),text:`Produkt: ${pr.type}${pr.institution?" ("+pr.institution+")":""}${pr.origin==="moje"?"":" – stávající"}`}); }
        else p.products=p.products.map(x=>x.id===pr.id?pr:x);
        STORE.touch(p); APP.close(); APP.render();
        if(GT.configured()){
          try{ await syncProductTask(p, pr); STORE.touch(p); if(pr.taskId) APP.toast("Připomínka výročí je v Google Tasks"); else if(!D.prodActive(pr)) APP.toast("Produkt je neaktivní, připomínka zrušena"); }catch(e){ APP.toast("Uloženo, Google Tasks selhal: "+e.message); }
        }
      };
    });
  }
};

async function syncProductTask(p, pr){
  const n= D.prodActive(pr)? V.nextAnniv(pr.anniversary) : null;
  if(!pr.remind || !n){ if(pr.taskId){ await GT.remove(pr.taskId); pr.taskId=""; } return; }
  let due=D.addDays(n, -(pr.remindDays||0)); if(due<D.today()) due=D.today();
  pr.taskId=await GT.upsert(pr.taskId, `Výročí ${pr.type}: ${D.fullName(p)}`, `${pr.institution||""} · výročí ${D.fmtDate(n)} · tel. ${p.phone||"-"}`, due);
  pr.taskDue=due;
}
function confirmBox(msg){ return window.confirm(msg); }

/* ---------- NASTAVENÍ + REŽIM ÚPRAV ---------- */
function listEditor(key, title, hint){
  const arr=S()[key];
  return `<details class="sec" data-sec="${key}"><summary>${title} <span class="muted small">${arr.length}</span></summary><div class="in">
    ${hint?`<p class="small muted">${hint}</p>`:""}
    <div class="editlist">${arr.map((x,i)=>`<div class="er"><input data-le="${key}" data-i="${i}" value="${h(x)}"><button class="btn small" data-up="${key}" data-i="${i}" title="Nahoru">${ic("arrow-up")}</button><button class="btn small danger" data-ledel="${key}" data-i="${i}" title="Smazat">${ic("x")}</button></div>`).join("")}</div>
    <div class="row"><input id="new_${key}" class="grow" placeholder="Přidat…"><button class="btn" data-leadd="${key}">+ Přidat</button></div></div></details>`;
}
// Zmenší obrázek na max. rozměr a vrátí data URL (PNG, kvůli průhlednosti)
function imgToData(file, max){ return new Promise((res,rej)=>{ const u=URL.createObjectURL(file), im=new Image();
  im.onload=()=>{ const k=Math.min(1,max/Math.max(im.width,im.height)), c=document.createElement("canvas"); c.width=Math.max(1,Math.round(im.width*k)); c.height=Math.max(1,Math.round(im.height*k)); c.getContext("2d").drawImage(im,0,0,c.width,c.height); URL.revokeObjectURL(u); res(c.toDataURL("image/png")); };
  im.onerror=()=>{ URL.revokeObjectURL(u); rej(new Error("obrázek")); }; im.src=u; }); }
function settingsView(open){
  const s=S(), acc=SYNC.account();
  const syncTxt={ok:"Synchronizováno", syncing:"Synchronizuji…", error:"Chyba synchronizace", offline:"Offline – uloží se později", signedout:"Nepřihlášeno", off:"Není nastaveno", needtap:"Přihlášení vypršelo – ťukni kamkoli", needkey:"Čeká na šifrovací heslo"}[SYNC.status]||"";
  const pipe=role=>{ const P=s.pipelines[role];
    return `<details class="sec" ${open==="proces"?"open":""}><summary>Fáze procesu – ${h(P.name)}</summary><div class="in">
    <p class="small muted">Přejmenuj, přidej, seřaď. U fáze můžeš vybrat, do kterého cíle se přesun započítá.</p>
    <div class="editlist">${P.stages.map((st,i)=>`<div class="er"><span class="pic">${icStage(st.name)}</span><input data-stname="${role}" data-i="${i}" value="${h(st.name)}">
      <select data-stmetric="${role}" data-i="${i}" style="max-width:170px;min-height:36px;padding:4px"><option value="">nezapočítávat</option>${D.METRICS.map(m=>`<option value="${m.id}" ${st.metric===m.id?"selected":""}>${h(m.name)}</option>`).join("")}</select>
      <button class="btn small" data-stup="${role}" data-i="${i}" title="Nahoru">${ic("arrow-up")}</button><button class="btn small danger" data-stdel="${role}" data-i="${i}" title="Smazat">${ic("x")}</button></div>`).join("")}</div>
    <div class="row"><input id="newst_${role}" class="grow" placeholder="Nová fáze…"><button class="btn" data-stadd="${role}">+ Přidat</button></div></div></details>`; };
  return `<h1>Nastavení</h1>
  <div class="card" style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:12px"><span style="font-size:24px;display:inline-flex">${ic("monitor")}</span><span class="grow"><b>Obrazovka pro klienta</b><br><span class="small muted">Na tomhle zařízení ukáže klientovi analýzu, kterou vedeš na jiném zařízení (v analýze klikni na „Druhé zařízení“).</span></span><a class="btn primary" href="#/obrazovka">Otevřít</a></div>
  ${window.DOTAZNIK?DOTAZNIK.settings(open):""}
  <details class="sec" ${!open?"open":""}><summary>Synchronizace a přihlášení</summary><div class="in">
    <h3>Google účet (Disk + Tasks)</h3>
    ${SYNC.configured()? (acc? `<p>Přihlášen: <b>${h(acc.username)}</b><br><span class="small muted">${syncTxt}${STORE.state.sync.last?" · naposledy "+new Date(STORE.state.sync.last).toLocaleString("cs-CZ"):""}${SYNC.lastError()?" · "+h(SYNC.lastError()):""}</span></p>
      <div class="row"><button class="btn primary" id="syncNow">Synchronizovat teď</button><button class="btn" id="gAll">Obnovit připomínky výročí</button><button class="btn" id="gOut">Odhlásit</button></div>
      <p class="small muted">Data jsou na Google Disku ve složce „${h(APP_CONFIG.folderName)}“. Aplikace vidí jen soubory, které sama vytvořila. Úkoly s termínem uvidíš i v Google Kalendáři. Google dává přístup vždy na hodinu, potom ho obnoví první ťuknutí v aplikaci.</p>
      <label>Seznam v Google Tasks, kam se zapisují připomínky</label>
      <div class="row" id="tlBox"><span class="grow"><b>${h(GT.current())}</b></span><button class="btn" id="tlLoad">Změnit seznam</button></div>`
      : `<p class="small muted">Data se zatím ukládají jen v tomto zařízení. Po přihlášení se uloží na tvůj Google Disk a budou na všech zařízeních. Připomínky půjdou do Google Tasks.</p><button class="btn primary" id="gIn">Přihlásit Google účtem</button>`)
      : `<p class="small muted">Napojení na Google ještě není nastavené (chybí ID v config.js). Data jsou zatím jen v tomto zařízení a připomínky vidíš na Přehledu.</p>`}
  </div></details>

  <details class="sec" ${open==="sifrovani"||SYNC.status==="needkey"?"open":""}><summary>Šifrování dat na Google Disku ${SYNC.e2eEnabled()?ic("lock")+" zapnuto":"– vypnuto"}</summary><div class="in">
    ${SYNC.status==="needkey"? `<p style="color:var(--danger)"><b>Data na Disku jsou zašifrovaná.</b> Zadej šifrovací heslo, které sis zvolil na prvním zařízení.</p>
      <label>Šifrovací heslo</label><input type="password" id="e2eIn" autocomplete="current-password"><div class="row" style="margin-top:8px"><button class="btn primary" id="e2eUnlockBtn">Odemknout</button></div>`
    : SYNC.e2eEnabled()? `<p class="small">Soubor na Google Disku je zašifrovaný tvým šifrovacím heslem (AES-256). Bez hesla ho nikdo nepřečte, ani Google. Na dalším zařízení heslo zadáš jednou.</p><button class="btn danger" id="e2eOff">Vypnout šifrování</button>`
    : `<p class="small muted">Když šifrování zapneš, soubor s daty na Google Disku bude čitelný jen s tvým šifrovacím heslem. <b>Pozor: když heslo zapomeneš, data z Disku už nikdo neobnoví.</b> Zapiš si ho na papír nebo do správce hesel. Použij aspoň 12 znaků, ideálně 3–4 slova (např. „modry-stan-jede-k-mori“). PIN na to nestačí, je příliš krátký.</p>
      ${acc?`<label>Šifrovací heslo</label><input type="password" id="e2e1" autocomplete="new-password"><label>Heslo znovu</label><input type="password" id="e2e2" autocomplete="new-password"><div class="row" style="margin-top:8px"><button class="btn primary" id="e2eOn">Zapnout šifrování</button></div>`:`<p class="small muted">Nejdřív se přihlas Google účtem.</p>`}`}
  </div></details>

  ${(()=>{ const gc=BDAY.cfg(); return `<details class="sec" ${open==="kalendar"?"open":""}><summary>Narozeniny a svátky v Google Kalendáři – ${gc.enabled?"zapnuto":"vypnuto"}</summary><div class="in">
    <p class="small muted">Aplikace zapíše do vybraného kalendáře každoročně se opakující celodenní události: narozeniny (když má kontakt vyplněné datum narození) a svátek (podle křestního jména). Upozornění ti pak pošle Google Kalendář podle nastavení toho kalendáře. Na Přehledu je vidíš vždy, i když je tohle vypnuté.</p>
    ${!acc? `<p class="small muted">Nejdřív se přihlas Google účtem.</p>` : `
    <label class="toggle"><input type="checkbox" id="gcOn" ${gc.enabled?"checked":""}> Zapisovat do Google Kalendáře</label>
    ${gc.enabled? `
      ${GAUTH.hasCal()? "" : `<p style="color:var(--danger)" class="small">Na tomto zařízení ještě není povolen přístup ke kalendáři.</p><button class="btn primary" id="gcGrant">Povolit kalendář</button>`}
      <label>Kalendář</label><div class="row" id="gcBox"><span class="grow"><b>${h(gc.calendarName||"nevybrán")}</b></span><button class="btn" id="gcPick">${gc.calendarId?"Změnit":"Vybrat kalendář"}</button></div>
      <label class="toggle"><input type="checkbox" id="gcB" ${gc.bday?"checked":""}> Narozeniny</label>
      <label class="toggle"><input type="checkbox" id="gcS" ${gc.svatek?"checked":""}> Svátky</label>
      <div class="row" style="margin-top:8px"><button class="btn primary" id="gcAll">Zapsat všechny kontakty</button><button class="btn danger" id="gcDel">Smazat události z kalendáře</button></div>
      <div id="gcProg" class="small muted"></div>` : ""}`}
  </div></details>`; })()}

  ${SYNC.account()?`<details class="sec" ${SYNC.orphanCount()?"open":""}><summary>Oprava fází procesu ${SYNC.orphanCount()?`<span style="color:var(--danger)">${ic("alert")} ${SYNC.orphanCount()}</span>`:""}</summary><div class="in">
    <p class="small muted">${SYNC.orphanCount()? `${SYNC.orphanCount()}× je někdo přiřazený k fázi, která v nastavení neexistuje. Aplikace dohledá správné fáze ve starších verzích souboru na Google Disku.` : "Všichni lidé mají platnou fázi."}</p>
    <button class="btn ${SYNC.orphanCount()?"primary":""}" id="repairSt">Obnovit fáze ze starší verze</button></div></details>`:""}

  <details class="sec"><summary>Vzhled</summary><div class="in">
    <label>Barevný režim (přenese se i na tvoje další zařízení)</label><select id="themeSel">${[["light","Světlý"],["dark","Tmavý"],["auto","Podle systému"]].map(([k,n])=>`<option value="${k}" ${(document.documentElement.dataset.theme||"light")===k?"selected":""}>${n}</option>`).join("")}</select>
  ${FX.settingsHtml()}
    <div class="row" style="margin-top:12px"><button class="btn" id="navOrd">${ic("pencil")} Pořadí karet v panelu</button></div>
  </div></details>

  ${TESTM.settingsHtml()}

  <details class="sec"><summary>Zabezpečení</summary><div class="in">
    <label>Zamknout po neaktivitě (minut)</label><input type="number" id="lockMin" min="1" value="${s.lockMinutes}">
    <div class="row" style="margin-top:10px"><button class="btn" id="chPin">Změnit PIN</button><button class="btn" id="lockNow">Zamknout teď</button></div>
    <h3 style="margin-top:16px">Odemykání otiskem prstu / obličejem</h3>
    <div id="bioBox" class="small muted">Zjišťuji, jestli to zařízení umí…</div>
    <p class="small"><a href="soukromi.html" target="_blank" rel="noopener">Zásady ochrany soukromí</a> – kde jsou data uložená a k čemu aplikace používá Google účet.</p>
    <p class="small muted">Data v tomto zařízení jsou zašifrovaná tvým PINem. Na Google Disku je chrání tvůj Google účet, a když zapneš šifrování, i tvoje šifrovací heslo.</p>
  </div></details>

  <details class="sec" ${open==="import"?"open":""}><summary>Import a záloha</summary><div class="in">
    <p class="small muted">Nahraj kontakty z Excelu (.xlsx) nebo CSV. Nezáleží na tom, jak je tabulka uspořádaná, aplikace sloupce sama odhadne a ty je zkontroluješ.</p>
    <a class="btn primary" href="#/import" id="impGo">${ic("sheet")} Nahrát kontakty z tabulky</a>
    <div class="row" style="margin-top:12px"><button class="btn" id="expJson">Stáhnout zálohu (JSON)</button><label class="btn" style="margin:0">Obnovit ze zálohy<input type="file" id="impJson" accept=".json" class="hidden"></label><button class="btn" id="expCsv">Export do CSV (Excel)</button></div>
  </div></details>

  ${SYNC.account()?`<details class="sec" ${open==="zalohy"?"open":""}><summary>Automatické zálohy na Google Disku</summary><div class="in">
    <p class="small muted">Jednou týdně se na Disk uloží samostatná kopie všech dat (posledních 8 záloh). Když se něco pokazí, data z ní vrátíš.</p>
    <div id="bkList" class="list small muted">Načítám…</div>
    <div class="row" style="margin-top:8px"><button class="btn" id="bkNow">Zálohovat teď</button></div></div></details>`:""}

  <h2 style="margin:20px 0 8px">${ic("pencil")} Režim úprav</h2>
  ${ADMIN.settingsLink()}
  ${OVBN.settingsSection()}
  ${EXTRA.settingsSection()}
  <details class="sec"><summary>Koho dnes oslovit a servis</summary><div class="in">
    <div class="grid g3"><div><label>„Bez kontaktu“ po (dnech)</label><input type="number" min="14" id="noCD" value="${s.noContactDays||90}"></div>
    <div><label>Kolik takových lidí denně</label><input type="number" min="0" id="qPD" value="${s.quietPerDay??5}"></div>
    <div><label>Servis po (měsících)</label><input type="number" min="1" id="svcM" value="${s.serviceMonths||12}"></div></div></div></details>
  <p class="small muted" style="margin-top:0">Tady si upravíš, co aplikace nabízí. Změny se uloží hned a propíšou se na všechna zařízení.</p>
  <details class="sec" ${open==="odkazy"?"open":""}><summary>Odkazy na úvodní stránce</summary><div class="in">
    <div class="editlist">${s.links.map((l,i)=>`<div class="er"><input data-lname="${i}" value="${h(l.name)}" style="max-width:220px"><input data-lurl="${i}" value="${h(l.url)}">${V.linkLogo(l)?`<img class="lthumb" src="${h(V.linkLogo(l))}" alt="">`:""}<label class="btn small" style="margin:0" title="Nahrát logo">${ic("image")}<input type="file" accept="image/*" data-llogo="${i}" class="hidden"></label>${V.linkLogo(l)?`<button class="btn small ghost" data-lnologo="${i}" title="Bez loga">${ic("backspace")}</button>`:""}<button class="btn small" data-lup="${i}" title="Nahoru">${ic("arrow-up")}</button><button class="btn small danger" data-ldel="${i}" title="Smazat">${ic("x")}</button></div>`).join("")}</div>
    <div class="row"><input id="nl_name" placeholder="Název" style="max-width:220px"><input id="nl_url" class="grow" placeholder="https://…"><button class="btn" id="lAdd">+ Přidat</button></div></div></details>
  ${pipe("klient")}${pipe("nabor")}
  <details class="sec" ${open==="cile"?"open":""}><summary>Měsíční cíle</summary><div class="in">
    <div class="grid g2"><div><label><b>BJ za měsíc (uzávěrku)</b></label><input type="text" inputmode="decimal" data-goal="bj" value="${s.goals.bj||0}"></div>
    <div><label>Uzávěrka měsíce</label><select id="closeRule"><option value="last" ${s.closeRule==="last"?"selected":""}>Poslední úterý v měsíci</option><option value="firstNext" ${(s.closeRule||"firstNext")==="firstNext"?"selected":""}>První úterý následujícího měsíce</option></select></div>
    ${D.GOAL_METRICS.map(m=>`<div><label>${icMetric(m.id,m.name)} ${h(m.name)}</label><input type="number" min="0" data-goal="${m.id}" value="${s.goals[m.id]||0}"></div>`).join("")}</div>
    <p class="small muted">0 = nezobrazovat na Přehledu.</p>${GROW.settingsHtml()}</div></details>
  ${listEditor("products","Typy produktů")}
  ${listEditor("institutions","Instituce")}
  ${listEditor("categories","Kategorie (odkud lidi znáš)")}
  ${listEditor("statuses","Statusy (student, zaměstnanec…)")}
  ${listEditor("tags","Štítky povahy")}
  ${listEditor("decisions","Možnosti zájmu (chce / nechce)")}
  <details class="sec" ${open==="pole"?"open":""}><summary>Pole na kartě</summary><div class="in">
    <p class="small muted">Vyber, která pole má karta kontaktu mít. Odebrání údaje u lidí nesmaže, jen je skryje. Když pole vrátíš, objeví se znovu. Jméno a telefon odebrat nejde, podle nich aplikace pozná duplicity.</p>
    <h3>Základní pole</h3>
    <div class="fldgrid">${D.CARD_FIELDS.filter(([k])=>D.fieldOn(k)).map(([k,n])=>`<button class="btn small" data-fhide="${k}" title="Odebrat pole ${h(n)}">${h(n)} ${ic("x")}</button>`).join("")||`<span class="small muted">Všechna základní pole jsou odebraná.</span>`}</div>
    ${D.CARD_FIELDS.some(([k])=>!D.fieldOn(k))||(s.removedFields||[]).length?`<h3>Odebraná pole</h3><div class="fldgrid">${D.CARD_FIELDS.filter(([k])=>!D.fieldOn(k)).map(([k,n])=>`<button class="btn small" data-fshow="${k}" title="Vrátit pole ${h(n)}">${ic("plus")} ${h(n)}</button>`).join("")}${(s.removedFields||[]).map(f=>`<button class="btn small" data-cfback="${h(f.id)}" title="Vrátit pole ${h(f.name)}">${ic("plus")} ${h(f.name)}</button>`).join("")}</div>`:""}
    <h3>Vlastní pole</h3>
    <div class="editlist">${s.customFields.map((f,i)=>`<div class="er"><input data-cfname="${i}" value="${h(f.name)}"><select data-cftype="${i}" style="max-width:140px;min-height:36px;padding:4px">${[["text","text"],["number","číslo"],["date","datum"],["checkbox","ano/ne"],["select","výběr"]].map(([k,n])=>`<option value="${k}" ${f.type===k?"selected":""}>${n}</option>`).join("")}</select>
      ${f.type==="select"?`<input data-cfopt="${i}" value="${h((f.options||[]).join(", "))}" placeholder="možnosti oddělené čárkou">`:""}<button class="btn small danger" data-cfdel="${i}" title="Smazat">${ic("x")}</button></div>`).join("")}</div>
    <div class="row"><input id="ncf" class="grow" placeholder="Název nového pole"><button class="btn" id="cfAdd">+ Přidat</button></div></div></details>
  <details class="sec"><summary>Ostatní</summary><div class="in">
    <label>Výchozí připomenutí výročí (dní předem)</label><input type="number" id="remDays" min="0" value="${s.remindDays}">
    <h3 style="color:var(--danger)">Nebezpečná zóna</h3>
    <button class="btn danger" id="wipe">Smazat data z tohoto zařízení</button>
    <p class="small muted">Smaže jen kopii v tomto zařízení. Data na Google Disku zůstanou.</p>
  </div></details>
  <p style="margin-top:16px"><button class="btn small" id="chybaBtn">Nahlásit chybu</button></p>
  <p class="small muted">OVB Hub · aplikace běží samostatně, bez napojení na AI.</p>`;
}
function settingsBind(){
  $("#chybaBtn").onclick=()=>CHYBY.okno();
  const s=S(), sv=()=>{ STORE.settingsChanged(); };
  $("#navOrd").onclick=()=>NAVO.edit(); TESTM.bindSettings();
  const on=(sel,ev,fn)=>document.querySelectorAll(sel).forEach(e=>e.addEventListener(ev,()=>fn(e)));
  const rerender=()=>{ const open=[...document.querySelectorAll("details.sec")].map(d=>d.open); const y=window.scrollY; APP.render(); document.querySelectorAll("details.sec").forEach((d,i)=>d.open=open[i]); window.scrollTo(0,y); };
  EXTRA.bindSettings(rerender); GROW.bindSettings();
  [["noCD","noContactDays"],["qPD","quietPerDay"],["svcM","serviceMonths"]].forEach(([id,k])=>{ const e=document.getElementById(id); if(e) e.onchange=()=>{ s[k]=Math.max(0,+e.value||0); sv(); }; });
  const bkL=document.getElementById("bkList");
  if(bkL) SYNC.backups().then(l=>{ bkL.innerHTML= l.length? l.map(f=>`<div class="item"><span class="t"><b>${h(f.label)}</b></span><button class="btn small" data-bkrest="${f.id}">Obnovit</button></div>`).join("") : "Zatím žádná záloha. První vznikne při příští synchronizaci.";
    bkL.querySelectorAll("[data-bkrest]").forEach(b=>b.onclick=async()=>{ const f=l.find(x=>x.id===b.dataset.bkrest);
      if(!confirmBox(`Vrátit kontakty, fáze a nastavení do stavu ze zálohy ${f.label}?\n\nSoučasný stav se předtím sám uloží jako záloha. Kontakty přidané až po záloze zůstanou.`)) return;
      APP.toast("Obnovuji…"); try{ const r=await SYNC.restoreBackup(f.id); APP.toast(`Obnoveno ze zálohy (${r} lidí)`); }catch(e){ APP.toast("Chyba: "+e.message); } rerender(); }); }).catch(e=>{ bkL.textContent="Zálohy nejde načíst: "+e.message; });
  const bkN=document.getElementById("bkNow"); if(bkN) bkN.onclick=(async()=>{ APP.toast("Zálohuji…"); try{ await SYNC.backupNow(); APP.toast("Záloha uložena na Disk"); }catch(e){ APP.toast("Chyba: "+e.message); } rerender(); });
  const b=(id,fn)=>{ const e=document.getElementById(id); if(e) e.onclick=fn; };
  b("gIn",()=>SYNC.login().then(rerender).catch(e=>APP.toast(e.message)));
  b("gOut",()=>{ if(confirmBox("Odhlásit Google účet? Data v zařízení zůstanou.")){ SYNC.logout(); rerender(); } });
  b("syncNow",()=>(GAUTH.valid()? SYNC.sync() : SYNC.tapRefresh()).then(rerender));
  b("gAll",async()=>{ let n=0; try{ for(const p of STORE.people()) for(const pr of (p.products||[]).filter(D.prodActive)){ if(pr.remind && pr.anniversary){ await syncProductTask(p,pr); n++; STORE.touch(p);} } APP.toast(`Hotovo, připomínek: ${n}`); }catch(e){ APP.toast("Google Tasks: "+e.message); } });
  b("tlLoad",async()=>{ let ls; try{ ls=await GT.lists(); }catch(e){ APP.toast("Google Tasks: "+e.message); return; }
    const box=document.getElementById("tlBox"), cur=GT.current();
    box.innerHTML=`<select id="tlSel" class="grow">${ls.map(l=>`<option value="${h(l.id)}" ${l.title===cur?"selected":""}>${h(l.title)}</option>`).join("")}</select><button class="btn primary" id="tlUse">Použít</button>`;
    b("tlUse",async()=>{ const sel=document.getElementById("tlSel"), id=sel.value, title=sel.options[sel.selectedIndex].text;
      APP.toast("Přepínám a přesouvám úkoly…");
      try{ const r=await GT.switchList(id,title); APP.toast(`Připomínky jdou do „${title}“${r.moved?`, přesunuto ${r.moved} úkolů`:""}`); }catch(e){ APP.toast("Google Tasks: "+e.message); }
      rerender(); });
  });
  const gcSet=o=>{ s.gcal=Object.assign({}, BDAY.cfg(), o); sv(); };
  const gcErr=e=>APP.toast(e.apiOff? "Kalendář: v Google Cloud ještě není zapnuté Google Calendar API (viz návod)" : "Google Kalendář: "+e.message);
  on("#gcOn","change",async e=>{ gcSet({enabled:e.checked}); GAUTH.setWantCal(e.checked); if(e.checked && !GAUTH.hasCal()){ try{ await GAUTH.request(); }catch(x){ APP.toast(x.message); } } rerender(); });
  b("gcGrant",async()=>{ GAUTH.setWantCal(true); try{ await GAUTH.request(); }catch(x){ APP.toast(x.message); } rerender(); });
  on("#gcB","change",e=>gcSet({bday:e.checked}));
  on("#gcS","change",e=>gcSet({svatek:e.checked}));
  b("gcPick",async()=>{ let ls; try{ ls=await GCAL.lists(); }catch(e){ gcErr(e); return; }
    const box=document.getElementById("gcBox"), cur=BDAY.cfg().calendarId;
    box.innerHTML=`<select id="gcSel" class="grow">${ls.map(l=>`<option value="${h(l.id)}" ${l.id===cur?"selected":""}>${h(l.title)}${l.primary?" (hlavní)":""}</option>`).join("")}</select><button class="btn primary" id="gcUse">Použít</button>`;
    b("gcUse",()=>{ const sel=document.getElementById("gcSel"); gcSet({calendarId:sel.value, calendarName:sel.options[sel.selectedIndex].text.replace(/ \(hlavní\)$/,"")}); APP.toast("Kalendář vybrán. Klikni na Zapsat všechny kontakty."); rerender(); }); });
  b("gcAll",async()=>{ if(!BDAY.cfg().calendarId){ APP.toast("Nejdřív vyber kalendář"); return; } const pg=document.getElementById("gcProg");
    try{ const n=await BDAY.syncAll((d,t)=>{ if(pg) pg.textContent=`Zapisuji ${d} / ${t}…`; }); if(pg) pg.textContent=`Hotovo, změněno u ${n} kontaktů.`; }catch(e){ gcErr(e); if(pg) pg.textContent=""; } });
  b("gcDel",async()=>{ if(!confirmBox("Smazat z Google Kalendáře všechny narozeniny a svátky, které aplikace vytvořila?")) return; const pg=document.getElementById("gcProg");
    try{ const n=await BDAY.removeAll((d,t)=>{ if(pg) pg.textContent=`Mažu ${d} / ${t}…`; }); if(pg) pg.textContent=`Smazáno u ${n} kontaktů.`; }catch(e){ gcErr(e); } });
  b("chPin",()=>pinChange());
  (async()=>{ const box=document.getElementById("bioBox"); if(!box) return;
    if(BIO.enabled()){ box.innerHTML=`<p>${ic("check")} Zapnuto na tomto zařízení. Po otevření aplikace stačí přiložit prst nebo se podívat do kamery. PIN funguje dál.</p><button class="btn" id="bioOff">Vypnout</button>`; }
    else if(await BIO.supported()){ box.innerHTML=`<p>Místo PINu můžeš aplikaci odemykat otiskem prstu nebo obličejem (Touch ID, Face ID, Windows Hello, otisk na Androidu). Zapíná se zvlášť na každém zařízení.</p><button class="btn primary" id="bioOn">Zapnout</button>`; }
    else { box.innerHTML=`<p>Tento prohlížeč nebo zařízení odemykání otiskem nenabízí (nebo v něm není nastavený otisk / Windows Hello). Na iPhonu otevři aplikaci z ikony na ploše.</p>`; }
    b("bioOff",()=>{ BIO.disable(); APP.toast("Odemykání otiskem vypnuto"); rerender(); });
    b("bioOn",()=>APP.modal(`<h2>Zapnout odemykání otiskem</h2><p class="small muted">Pro potvrzení zadej svůj PIN. Potom tě zařízení požádá o otisk prstu nebo obličej.</p>
      <input type="password" id="bioPin" inputmode="numeric" autocomplete="off" maxlength="8"><div class="err small" id="bioErr" style="color:var(--danger);min-height:18px"></div>
      <div class="row"><button class="btn primary" id="bioGo">Pokračovat</button><button class="btn" id="bioX">Zrušit</button></div>`, c=>{
        c.querySelector("#bioX").onclick=()=>APP.close();
        c.querySelector("#bioGo").onclick=async()=>{ const pin=c.querySelector("#bioPin").value, er=c.querySelector("#bioErr");
          if(!(await STORE.checkPin(pin))){ er.textContent="Špatný PIN"; return; }
          try{ await BIO.enable(pin); APP.close(); APP.toast("Hotovo, příště odemkneš otiskem"); rerender(); }
          catch(e){ er.textContent= e.unsupported? e.message : (e.name==="NotAllowedError"?"Ověření bylo zrušeno":"Nepovedlo se: "+e.message); } };
      }));
  })();
  b("repairSt",async()=>{ APP.toast("Hledám ve starších verzích…"); try{ const r=await SYNC.repairStages(); APP.toast(r.fixed? `Obnoveno ${r.fixed} přiřazení${r.left?", zbývá "+r.left:""}` : (r.left? "Starší verzi s fázemi jsem nenašel" : "Vše v pořádku")); }catch(e){ APP.toast("Chyba: "+e.message); } rerender(); });
  b("e2eOn",async()=>{ const a=document.getElementById("e2e1").value, c=document.getElementById("e2e2").value;
    if(a.length<12){ APP.toast("Heslo musí mít aspoň 12 znaků"); return; } if(a!==c){ APP.toast("Hesla se neshodují"); return; }
    if(!confirmBox("Zapnout šifrování? Když heslo zapomeneš, data z Disku nepůjde obnovit. Máš ho zapsané?")) return;
    APP.toast("Šifruji…"); try{ await SYNC.e2eEnable(a); APP.toast(SYNC.status==="ok"?"Šifrování zapnuto, data na Disku jsou zašifrovaná":"Zapnuto, nahraje se při další synchronizaci"); }catch(e){ APP.toast("Chyba: "+e.message); } rerender(); });
  b("e2eUnlockBtn",async()=>{ APP.toast("Ověřuji heslo…"); try{ await SYNC.e2eUnlock(document.getElementById("e2eIn").value); APP.toast("Odemčeno"); }catch(e){ APP.toast(/decrypt|operation/i.test(e.message)||e.name==="OperationError"?"Špatné heslo":"Chyba: "+e.message); } rerender(); });
  b("e2eOff",async()=>{ if(!confirmBox("Vypnout šifrování? Soubor na Disku bude zase čitelný pro kohokoli s přístupem k tvému Google účtu.")) return; await SYNC.e2eDisable(); APP.toast("Šifrování vypnuto"); rerender(); });
  FX.bindSettings(rerender); OVBN.bindSettings(rerender);
  on("#themeSel","change",e=>{ document.documentElement.dataset.theme=e.value; try{ localStorage.setItem("ovbk.theme",e.value); }catch(x){} UIPREF.push(); });
  b("lockNow",()=>window.TEST? APP.toast("V testovacím režimu se aplikace nezamyká") : lock());
  on("#lockMin","change",e=>{ s.lockMinutes=Math.max(1,+e.value||5); sv(); });
  on("#remDays","change",e=>{ s.remindDays=Math.max(0,+e.value||0); sv(); });
  // import a záloha
  b("impGo",()=>IMPORT.reset());
  b("expJson",()=>download(`kontakty-zaloha-${D.today()}.json`, JSON.stringify({version:1,settings:s,people:STORE.state.people,events:STORE.state.events},null,1),"application/json"));
  const ij=document.getElementById("impJson");
  if(ij) ij.onchange=async()=>{ try{ const j=JSON.parse(await ij.files[0].text()); if(!j.people) throw new Error("není to záloha"); if(!confirmBox(`Sloučit zálohu (${j.people.length} lidí) s daty v aplikaci?`)) return; const m=SYNC_MERGE(STORE.state,j); Object.assign(STORE.state,{people:m.people,events:m.events,settings:m.settings}); STORE.changed(); APP.toast("Záloha načtena"); rerender(); }catch(e){ APP.toast("Chyba: "+e.message); } };
  b("expCsv",()=>{
    const cols=["Jméno","Příjmení","Telefon","E-mail","Město","Firma/škola","Status","Kategorie","Klient – fáze","Nábor – fáze","Zájem – klient","Zájem – nábor","Typ osobnosti","Další kontakt","Produkty","Poznámky"];
    const rows=STORE.people().map(p=>[p.firstName,p.lastName,p.phone,p.email,p.city,p.company,p.status,p.category,p.roles.klient?(STORE.stage("klient",p.roles.klient.stage)||{}).name:"",p.roles.nabor?(STORE.stage("nabor",p.roles.nabor.stage)||{}).name:"",D.interestOf(p,"klient"),D.interestOf(p,"nabor"),p.personality&&p.personality.type||"",p.nextContact,(p.products||[]).map(x=>x.type+(x.institution?" ("+x.institution+")":"")).join(", "),p.notes]);
    const csv="﻿"+[cols,...rows].map(r=>r.map(x=>`"${String(x||"").replace(/"/g,'""')}"`).join(";")).join("\r\n");
    download(`kontakty-${D.today()}.csv`, csv, "text/csv");
  });
  b("wipe",()=>{ if(confirmBox("Smazat všechna data z TOHOTO zařízení? (Google Disk zůstane)") && confirmBox("Opravdu? Neuložené změny se ztratí.")){ STORE.wipe().then(()=>location.reload()); } });
  // odkazy
  on("[data-lname]","change",e=>{ s.links[+e.dataset.lname].name=e.value; sv(); });
  on("[data-lurl]","change",e=>{ s.links[+e.dataset.lurl].url=e.value; sv(); });
  on("[data-llogo]","change",async e=>{ const f=e.files&&e.files[0]; if(!f) return; try{ const l=s.links[+e.dataset.llogo]; l.logo=await imgToData(f,160); delete l.noLogo; sv(); rerender(); }catch(x){ APP.toast("Obrázek se nepodařilo načíst"); } });
  on("[data-lnologo]","click",e=>{ const l=s.links[+e.dataset.lnologo]; delete l.logo; l.noLogo=true; sv(); rerender(); });
  on("[data-ldel]","click",e=>{ s.links.splice(+e.dataset.ldel,1); sv(); rerender(); });
  on("[data-lup]","click",e=>{ const i=+e.dataset.lup; if(i>0){ [s.links[i-1],s.links[i]]=[s.links[i],s.links[i-1]]; sv(); rerender(); } });
  b("lAdd",()=>{ let n=document.getElementById("nl_name").value.trim(), u=document.getElementById("nl_url").value.trim(); if(!u) return; if(!/^https?:\/\//.test(u)) u="https://"+u; s.links.push({id:D.uid(),name:n||u,url:u}); sv(); rerender(); });
  // fáze
  on("[data-stname]","change",e=>{ s.pipelines[e.dataset.stname].stages[+e.dataset.i].name=e.value; sv(); });
  on("[data-stmetric]","change",e=>{ s.pipelines[e.dataset.stmetric].stages[+e.dataset.i].metric=e.value; sv(); });
  on("[data-stup]","click",e=>{ const a=s.pipelines[e.dataset.stup].stages, i=+e.dataset.i; if(i>0){ [a[i-1],a[i]]=[a[i],a[i-1]]; sv(); rerender(); } });
  on("[data-stdel]","click",e=>{ const role=e.dataset.stdel, a=s.pipelines[role].stages, i=+e.dataset.i, st=a[i];
    const n=STORE.people().filter(p=>p.roles[role]&&p.roles[role].stage===st.id).length;
    if(a.length<2){ APP.toast("Musí zůstat aspoň jedna fáze"); return; }
    if(!confirmBox(n? `Ve fázi „${st.name}“ je ${n} lidí. Přesunou se do předchozí fáze. Smazat?` : `Smazat fázi „${st.name}“?`)) return;
    const to=a[i-1]||a[i+1]; STORE.people().forEach(p=>{ if(p.roles[role]&&p.roles[role].stage===st.id){ p.roles[role].stage=to.id; STORE.touch(p); } });
    s.deletedStages=s.deletedStages||[]; if(!s.deletedStages.includes(st.id)) s.deletedStages.push(st.id);
    a.splice(i,1); sv(); rerender(); });
  on("[data-stadd]","click",e=>{ const role=e.dataset.stadd, v=document.getElementById("newst_"+role).value.trim(); if(!v) return; s.pipelines[role].stages.push({id:D.uid(),name:v,metric:""}); sv(); rerender(); });
  // cíle
  on("[data-goal]","change",e=>{ s.goals[e.dataset.goal]=Math.max(0,+String(e.value).replace(",",".")||0); sv(); });
  on("#closeRule","change",e=>{ s.closeRule=e.value; sv(); });
  // obecné seznamy
  on("[data-le]","change",e=>{ s[e.dataset.le][+e.dataset.i]=e.value.trim(); sv(); });
  on("[data-ledel]","click",e=>{ s[e.dataset.ledel].splice(+e.dataset.i,1); sv(); rerender(); });
  on("[data-up]","click",e=>{ const a=s[e.dataset.up], i=+e.dataset.i; if(i>0){ [a[i-1],a[i]]=[a[i],a[i-1]]; sv(); rerender(); } });
  on("[data-leadd]","click",e=>{ const k=e.dataset.leadd, v=document.getElementById("new_"+k).value.trim(); if(!v) return; if(!s[k].includes(v)) s[k].push(v); sv(); rerender(); });
  // vlastní pole
  on("[data-cfname]","change",e=>{ s.customFields[+e.dataset.cfname].name=e.value; sv(); });
  on("[data-cftype]","change",e=>{ s.customFields[+e.dataset.cftype].type=e.value; sv(); rerender(); });
  on("[data-cfopt]","change",e=>{ s.customFields[+e.dataset.cfopt].options=e.value.split(",").map(x=>x.trim()).filter(Boolean); sv(); });
  on("[data-cfdel]","click",e=>{ const f=s.customFields.splice(+e.dataset.cfdel,1)[0]; s.removedFields=(s.removedFields||[]).filter(x=>x.id!==f.id).concat(f); sv(); rerender(); APP.toast("Pole „"+f.name+"“ je odebrané, údaje zůstaly"); });
  on("[data-cfback]","click",e=>{ const f=(s.removedFields||[]).find(x=>x.id===e.dataset.cfback); if(!f) return; s.removedFields=s.removedFields.filter(x=>x!==f); if(!s.customFields.some(x=>x.id===f.id)) s.customFields.push(f); sv(); rerender(); });
  on("[data-fhide]","click",e=>{ s.hiddenFields=[...new Set([...(s.hiddenFields||[]),e.dataset.fhide])]; sv(); rerender(); });
  on("[data-fshow]","click",e=>{ s.hiddenFields=(s.hiddenFields||[]).filter(k=>k!==e.dataset.fshow); sv(); rerender(); });
  b("cfAdd",()=>{ const v=document.getElementById("ncf").value.trim(); if(!v) return; s.customFields.push({id:"cf_"+D.uid().slice(0,8),name:v,type:"text"}); sv(); rerender(); });
}
function download(name, text, type){ const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([text],{type})); a.download=name; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),2000); }

/* ---------- ZÁMEK PINem ---------- */
function pinScreen(mode, onDone){
  // mode: "unlock" | "setup" | "confirm"
  const L=$("#lock"); let pin="", first=null;
  const titles={unlock:"Zadej PIN", setup:"Zvol si PIN (4–8 číslic)", confirm:"Zadej PIN znovu"};
  let cur=mode;
  const draw=(err)=>{
    L.innerHTML=`<img src="icons/icon-192.png" alt=""><h2>${titles[cur]}</h2>
      <div class="pin-dots">${[...Array(Math.max(4,pin.length))].map((_,i)=>`<i class="${i<pin.length?"f":""}"></i>`).join("")}</div>
      <div class="err">${err||""}</div>
      <div class="pad">${[1,2,3,4,5,6,7,8,9,"⌫",0,"OK"].map(k=>`<button data-k="${k}"${k==="⌫"?' aria-label="Smazat číslici"':""}>${k==="⌫"?ic("backspace"):k}</button>`).join("")}</div>
      ${cur==="unlock"&&BIO.enabled()?`<button class="btn bio" id="bioBtn">${ic("scan")} Odemknout otiskem / obličejem</button>`:""}
      ${cur==="unlock"?`<button class="lnk" id="forgot">Zapomněl jsem PIN</button>`:""}
      <a class="lnk small" href="soukromi.html" target="_blank" rel="noopener" style="margin-top:10px;font-size:12px">Ochrana soukromí</a>`;
    const bb=L.querySelector("#bioBtn"); if(bb) bb.onclick=()=>bioTry(true);
    L.querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>key(b.dataset.k));
    const f=L.querySelector("#forgot"); if(f) f.onclick=()=>{ if(confirm("Smazat data z tohoto zařízení a nastavit nový PIN? Data na Google Disku zůstanou a po přihlášení se znovu stáhnou.")){ STORE.wipe().then(()=>location.reload()); } };
  };
  const key=async k=>{
    if(k==="⌫"){ pin=pin.slice(0,-1); draw(); return; }
    if(k==="OK"){ await submit(); return; }
    if(pin.length<8){ pin+=k; draw(); if(cur==="unlock" && pin.length>=4) tryAuto(); }
  };
  let bioBusy=false;
  const bioTry=async(manual)=>{ if(bioBusy||!BIO.enabled()) return; bioBusy=true;
    try{ const p=await BIO.unlock(); if(await STORE.unlock(p)){ pin=p; done(); } else { BIO.disable(); draw("Otisk už neplatí (změnil se PIN). Zadej PIN."); } }
    catch(e){ if(manual) draw(e.unsupported? e.message : "Ověření se nepovedlo, zadej PIN"); }
    finally{ bioBusy=false; } };
  let autoT; const tryAuto=()=>{ clearTimeout(autoT); autoT=setTimeout(async()=>{ if(await STORE.unlock(pin)){ done(); } },350); };
  const submit=async()=>{
    if(pin.length<4){ draw("PIN musí mít aspoň 4 číslice"); return; }
    if(cur==="setup"){ first=pin; pin=""; cur="confirm"; draw(); return; }
    if(cur==="confirm"){ if(pin!==first){ pin=""; first=null; cur="setup"; draw("PINy se neshodují, zkus to znovu"); return; } await onDone(pin); L.classList.add("hidden"); return; }
    if(await STORE.unlock(pin)) done(); else { pin=""; draw("Špatný PIN"); }
  };
  const done=()=>{ L.classList.add("hidden"); document.removeEventListener("keydown",kb); onDone(pin); };
  const kb=e=>{ if(L.classList.contains("hidden")) return; if(/^\d$/.test(e.key)) key(e.key); else if(e.key==="Backspace") key("⌫"); else if(e.key==="Enter") key("OK"); };
  document.addEventListener("keydown",kb);
  L.classList.remove("hidden"); $("#shell").classList.add("hidden"); draw();
  if(mode==="unlock" && BIO.enabled()) setTimeout(()=>bioTry(false),300);
}
function pinChange(){ pinScreen("setup", async pin=>{ await STORE.changePin(pin); $("#shell").classList.remove("hidden"); APP.toast("PIN změněn"); }); }
function lock(){ if(window.TEST) return; STORE.persist().then(()=>{ STORE.lock(); $("#view").innerHTML=""; APP.close(); pinScreen("unlock", afterUnlock); }); }
let lastRefresh=0;
function autoRefresh(){
  if(!STORE.isUnlocked() || !GAUTH.everSignedIn() || !GAUTH.soon() || Date.now()-lastRefresh<10000) return;
  lastRefresh=Date.now(); SYNC.tapRefresh();
}
function afterUnlock(){ setTimeout(autoRefresh,0);
  $("#shell").classList.remove("hidden"); if(BDAY.cfg().enabled) GAUTH.setWantCal(true); APP.render(); SYNC.sync(); setTimeout(()=>CALLS.onVisible(),500);
  let seen=null; try{ seen=localStorage.getItem("ovbk.seenVersion"); }catch(e){}
  if(seen!==VER.VERSION){
    if(seen===null && !STORE.people().length){ try{ localStorage.setItem("ovbk.seenVersion",VER.VERSION); }catch(e){} } // úplně nová instalace: novinky neukazovat
    else setTimeout(()=>APP.showChanges(true),400);
  }
  // údaje poradce: zeptat se, až doběhne první synchronizace (na novém zařízení přijdou z Disku)
  setTimeout(()=>{ if(!document.querySelector(".modal:not(.hidden)")) EXTRA.askProfile(); }, 5000);
}

/* ---------- START ---------- */
async function start(){
  if("serviceWorker" in navigator && !(OBSAH.nahled&&OBSAH.nahled.ukazka) && (location.protocol==="https:"||location.hostname==="localhost")) navigator.serviceWorker.register("sw.js").catch(()=>{});
  SYNC.init();
  SYNC.onStatus(s=>{ const e=$("#syncState"); e.innerHTML={ok:ic("check-circle")+" Synchronizováno",syncing:ic("refresh")+" Synchronizuji…",error:ic("alert")+" Chyba synchronizace",offline:ic("cloud-off")+" Offline",signedout:ic("smartphone")+" Jen v zařízení",off:ic("smartphone")+" Jen v zařízení",needtap:ic("refresh")+" Ťukni pro synchronizaci",needkey:ic("lock")+" Zadej šifrovací heslo"}[s]||""; });
  $("#syncState").onclick=()=>{ location.hash= SYNC.status==="needkey"? "#/nastaveni/sifrovani" : "#/nastaveni"; };
  // Přihlášení Google vypršelo → první ťuknutí kamkoli ho obnoví
  // a když vyprší do 15 minut, obnoví se předem při běžném ťuknutí, takže synchronizace nemusí čekat
  document.addEventListener("click",()=>autoRefresh(), true);
  STORE.onChange(()=>{ clearTimeout(start._st); start._st=setTimeout(()=>SYNC.sync(),2500); });
  window.addEventListener("hashchange",()=>{ if(location.hash.startsWith("#/osoba/")) V.resetPersonTab();
    // Stránka s číslem ve stavu historie už jednou otevřená byla = návrat tlačítkem Zpět
    try{ SCROLL.back=!!(history.state&&history.state.ovb); if(!SCROLL.back) history.replaceState({ovb:1},""); }catch(e){ SCROLL.back=false; }
    APP.render(); if(!APP._kept) window.scrollTo(0,0); });
  try{ history.scrollRestoration="manual"; history.replaceState({ovb:1},""); }catch(e){}
  $("#fab").onclick=()=>FX.fabMenu();
  $("#moreBtn").onclick=e=>{ e.preventDefault(); APP.modal(`<h2>Více</h2><div class="morelist">
    ${NAVO.rest().map(id=>{ const x=NAVO.item(id); return `<a href="${x.el.getAttribute("href")}"><span>${ic(x.icon)}</span>${x.name}</a>`; }).join("")}<a href="#/mapa"><span>${ic("mindmap")}</span>Myšlenková mapa</a>
    <button type="button" class="btn small" id="moreOrd" style="margin-top:8px">${ic("pencil")} Upravit pořadí</button>
    <div class="small muted" style="margin-top:6px">${h(document.getElementById("syncState").textContent||"")}</div></div>`, c=>{ c.querySelectorAll("a").forEach(a=>a.onclick=()=>APP.close()); c.querySelector("#moreOrd").onclick=()=>NAVO.edit(); }); };
  $("#navEdit").onclick=()=>NAVO.edit();
  $("#modal").addEventListener("click",e=>{ if(e.target.id==="modal") APP.close(); });
  document.addEventListener("keydown",e=>{ if(e.key==="Escape") APP.close(); });
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden){ hiddenAt=Date.now(); STORE.persist(); }
    else if(STORE.isUnlocked()){ if(Date.now()-hiddenAt > (S().lockMinutes||5)*60000 && hiddenAt) lock(); else SYNC.sync(); }
  });
  window.addEventListener("online",()=>SYNC.sync());
  SYNC.onStatus(st=>{ if((st==="ok"||st==="needkey") && STORE.isUnlocked()){ TEAM.afterSync(); if(st==="ok") UIPREF.pull(); } });
  let repairTried=false;
  SYNC.onStatus(async st=>{ if(st==="ok" && !repairTried && STORE.isUnlocked() && SYNC.orphanCount()>0){ repairTried=true;
    try{ const r=await SYNC.repairStages(); if(r.fixed) APP.toast(`Obnovil jsem fáze u ${r.fixed} přiřazení`); APP.refresh(); }catch(e){ repairTried=false; } } });
  setInterval(()=>{ if(STORE.isUnlocked() && !document.hidden) SYNC.sync(); }, 90000);
  if(OBSAH.nahled && OBSAH.nahled.ukazka){ // ukázka pro Správu obsahu: smyšlená data jen v paměti
    const s=document.createElement("script"); s.src="sprava/ukazka.js"; s.onload=async()=>{ await STORE.setup("1234"); UKAZKA(); afterUnlock(); window.UKAZKA_HOTOVA=true; }; document.body.append(s); return; }
  if(window.TEST){ TEAM.ensure(()=>TESTM.open(afterUnlock)); return; }
  TEAM.ensure(()=>{ if(STORE.hasPin()) pinScreen("unlock", afterUnlock);
  else pinScreen("setup", async pin=>{ await STORE.setup(pin); afterUnlock(); if(!STORE.people().length) setTimeout(()=>APP.toast("Vítej! Kontakty naimportuješ v Nastavení → Import."),600); }); });
}
window.APP=APP;
start();
})();
