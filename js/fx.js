/* Efekty vzhledu (3.10): pozadí, pozdrav, animace, napočítání čísel, kroužky cílů, konfety, vibrace,
   série dní, odznaky, tažení řádků na mobilu, nabídka tlačítka +, barevné iniciály.
   Nastavení efektů je v localStorage ovbk.fx a od 3.14 se přes nastavení (settings.ui) přenese na další zařízení; vlastní obrázek ovbk.fxImg zůstává jen v zařízení. */
(function(){
const h=s=>D.esc(s), S=()=>STORE.settings();
const DEF={anim:1, confetti:1, vibrate:1, bg:"ovb"};
function cfg(){ let c={}; try{ c=JSON.parse(localStorage.getItem("ovbk.fx")||"{}"); }catch(e){} return Object.assign({},DEF,c); }
function set(k,v){ const c=cfg(); c[k]=v; try{ localStorage.setItem("ovbk.fx",JSON.stringify(c)); }catch(e){} apply(); UIPREF.push(); }
const reduced=()=>{ try{ return matchMedia("(prefers-reduced-motion: reduce)").matches; }catch(e){ return false; } };
const animOn=()=>cfg().anim && !reduced();

/* ---- denní doba, pozdrav ---- */
function tod(){ const x=new Date().getHours(); return x<5?"night":x<11?"morning":x<17?"day":x<21?"evening":"night"; }
// 5. pád křestního jména (běžná česká jména; při nejistotě zůstane 1. pád)
function vocative(n){ n=String(n||"").trim().split(/\s+/)[0]||""; if(!n) return "";
  const l=n.toLowerCase();
  if(/ek$/.test(l)) return n.slice(0,-2)+"ku";
  if(/el$/.test(l) && l.length>4) return n.slice(0,-2)+"le";
  if(/a$/.test(l)) return n.slice(0,-1)+"o";
  if(/[^aeiouyáéíóúůý]r$/.test(l)) return n.slice(0,-1)+"ře";
  if(/(š|ž|č|ř|j|c|x|s|z)$/.test(l)) return n+"i";
  if(/(k|h|g)$/.test(l)) return n+"u";
  if(/[aeiouyáéíóúůý]$/.test(l)) return n;
  return n+"e"; }
function greet(){ const x=new Date().getHours(), g=x<5?"Dobrou noc":x<10?"Dobré ráno":x<12?"Dobré dopoledne":x<18?"Dobré odpoledne":"Dobrý večer";
  const me=window.EXTRA&&EXTRA.meOf? EXTRA.meOf() : {}; const v=vocative(me.firstName); return v? g+", "+v : g; }

/* ---- pozadí ---- */
function apply(){
  const r=document.documentElement, c=cfg();
  r.dataset.fxanim=animOn()?"1":"0"; r.dataset.tod=tod();
  let el=document.getElementById("fxbg"); if(!el){ el=document.createElement("div"); el.id="fxbg"; el.setAttribute("aria-hidden","true"); document.body.prepend(el); }
  let img=""; try{ img=localStorage.getItem("ovbk.fxImg")||""; }catch(e){}
  el.className=c.bg==="own"&&img? "own" : c.bg==="none"? "none" : "ovb";
  el.style.backgroundImage= c.bg==="own"&&img? `url("${img}")` : "";
}
// vlastní obrázek zmenšený na max. 1600 px (JPEG), aby se vešel do úložiště zařízení
function loadImg(file){ return new Promise((ok,no)=>{ const fr=new FileReader(); fr.onerror=()=>no(new Error("Soubor nejde načíst")); fr.onload=()=>{ const im=new Image(); im.onerror=()=>no(new Error("Tohle není obrázek")); im.onload=()=>{
  const k=Math.min(1,1600/Math.max(im.width,im.height)), cv=document.createElement("canvas"); cv.width=Math.round(im.width*k); cv.height=Math.round(im.height*k);
  cv.getContext("2d").drawImage(im,0,0,cv.width,cv.height); ok(cv.toDataURL("image/jpeg",.82)); }; im.src=fr.result; }; fr.readAsDataURL(file); }); }

/* ---- vibrace (Android; iPhone ji webovým aplikacím nedovolí) ---- */
function buzz(ms){ if(cfg().vibrate && navigator.vibrate) try{ navigator.vibrate(ms||15); }catch(e){} }

/* ---- konfety ---- */
let ready=false;
function celebrate(text){
  if(!ready) return; buzz([20,40,20]);
  if(text){ const b=document.createElement("div"); b.className="fxcele"; b.innerHTML=`${ic("trophy")} <span></span>`; b.querySelector("span").textContent=text; document.body.appendChild(b); setTimeout(()=>b.classList.add("out"),2600); setTimeout(()=>b.remove(),3200); }
  if(!cfg().confetti || reduced()) return;
  const cv=document.createElement("canvas"); cv.className="fxconf"; document.body.appendChild(cv);
  const W=cv.width=innerWidth, H=cv.height=innerHeight, x=cv.getContext("2d");
  const cols=["#003366","#0b4f8f","#12a36a","#34d399","#F59E0B","#EC4899","#3B82F6"];
  const ps=[...Array(160)].map(()=>({x:W/2+(Math.random()-.5)*W*.3, y:H*.35, vx:(Math.random()-.5)*14, vy:-Math.random()*13-4, s:Math.random()*6+4, r:Math.random()*6, vr:(Math.random()-.5)*.3, c:cols[Math.random()*cols.length|0]}));
  const t0=performance.now();
  (function fr(t){ const k=(t-t0)/1800; x.clearRect(0,0,W,H);
    ps.forEach(p=>{ p.vy+=.35; p.vx*=.99; p.x+=p.vx; p.y+=p.vy; p.r+=p.vr; x.save(); x.globalAlpha=Math.max(0,1-k); x.translate(p.x,p.y); x.rotate(p.r); x.fillStyle=p.c; x.fillRect(-p.s/2,-p.s/4,p.s,p.s/2); x.restore(); });
    if(k<1) requestAnimationFrame(fr); else cv.remove(); })(t0);
}
// Hlídání: splněný cíl, nový klient / spolupracovník, splněné BJ
function hook(){
  const lg=STORE.logEvent.bind(STORE);
  STORE.logEvent=function(pid, metric, date){ const ymv=(date||D.today()).slice(0,7), cur=D.today().slice(0,7), g=+(S().goals||{})[metric]||0;
    const before=g&&ymv===cur? STORE.monthCount(metric,cur) : 0; const r=lg.apply(null,arguments);
    if(g && ymv===cur && before<g && STORE.monthCount(metric,cur)>=g){ const m=D.GOAL_METRICS.find(x=>x.id===metric); setTimeout(()=>celebrate("Cíl splněn: "+(m?m.name:metric)+" "+g+"×"),300); }
    return r; };
  const ss=STORE.setStage.bind(STORE);
  STORE.setStage=function(p, role, stageId){ const old=p.roles[role]&&p.roles[role].stage; const r=ss(p,role,stageId);
    const st=S().pipelines[role].stages; if(old!==stageId && st.length && st[st.length-1].id===stageId) setTimeout(()=>celebrate((role==="nabor"?"Nový spolupracovník: ":"Nový klient: ")+D.fullName(p)),300);
    return r; };
}
function checkBJ(){ try{ const G=S().goals||{}, gbj=+G.bj||0; if(!gbj) return; const per=D.closePeriod(D.today(), S().closeRule||"firstNext"), bj=D.bjInPeriod(STORE.people(), per);
  const k="ovbk.fxBj", done=localStorage.getItem(k);
  if(bj>=gbj && done!==per.end){ localStorage.setItem(k, per.end); if(done!==null) celebrate("Cíl BJ splněn: "+D.fmtBJ(bj)+" BJ"); }
  else if(done===null) localStorage.setItem(k,"-"); }catch(e){} }

/* ---- napočítání čísel ---- */
function countUp(root){
  if(!animOn()) return;
  root.querySelectorAll(".kpi b, .cc b, .ring .rv, .fxnum").forEach(el=>{
    const tn=el.firstChild; if(!tn || tn.nodeType!==3) return; const m=tn.nodeValue.match(/^(\s*)(\d{1,3}(?:[\s\u00a0]\d{3})*|\d+)(,\d+)?/); if(!m) return;
    const dec=m[3]?m[3].length-1:0, end=parseFloat((m[2]+(m[3]||"")).replace(/[\s\u00a0]/g,"").replace(",",".")); if(!(end>0)) return;
    const rest=tn.nodeValue.slice(m[0].length), fmt=v=>m[1]+v.toLocaleString("cs-CZ",{minimumFractionDigits:dec,maximumFractionDigits:dec})+rest, t0=performance.now(), dur=Math.min(1100,500+end*4);
    (function st(t){ const k=Math.min(1,(t-t0)/dur), e=1-Math.pow(1-k,3); tn.nodeValue=fmt(k<1? (dec? end*e : Math.round(end*e)) : end); if(k<1) requestAnimationFrame(st); })(t0);
  });
}

/* ---- kroužky cílů ---- */
function ring(c, g, label, icon, fmt){
  const pct=g? Math.min(100, c/g*100) : 0, cls=pct>=100?"done":pct>=50?"mid":"low", f=fmt||(v=>v);
  return `<div class="ring ${cls}"><div class="rw"><svg viewBox="0 0 80 80" aria-hidden="true"><circle class="rt" cx="40" cy="40" r="34"/><circle class="rp" cx="40" cy="40" r="34" pathLength="100" style="stroke-dasharray:${pct.toFixed(1)} 100${pct>0?"":";opacity:0"}"/></svg>
    <div class="rc"><b class="rv">${f(c)}</b><span>${pct>=100? ic("check",null,false) : "z "+f(g)}</span></div></div><div class="rl">${icon||""} ${h(label)}</div></div>`;
}

/* ---- série dní: dny s jakoukoli aktivitou; víkend bez aktivity sérii nepřeruší ---- */
function activeDays(){ const s=new Set(); STORE.state.events.forEach(e=>{ if(!e.deleted && e.date) s.add(e.date); });
  STORE.people().forEach(p=>{ (p.history||[]).forEach(x=>x.date&&s.add(x.date)); (p.objHits||[]).forEach(x=>x.date&&s.add(x.date)); });
  (S().objHits||[]).forEach(x=>x.date&&s.add(x.date)); return s; }
const isWE=d=>{ const w=new Date(d+"T12:00:00").getDay(); return w===0||w===6; };
function streak(){ const s=activeDays(), t=D.today(); let d=s.has(t)? t : D.addDays(t,-1), n=0;
  for(let i=0;i<800;i++){ if(s.has(d)) n++; else if(!isWE(d)) break; d=D.addDays(d,-1); }
  return {n, today:s.has(t)}; }
function bestStreak(){ const s=activeDays(), ds=[...s].sort(); if(!ds.length) return 0; let best=0, cur=0, d=ds[0]; const t=D.today();
  for(let i=0;i<2000 && d<=t;i++){ if(s.has(d)){ cur++; best=Math.max(best,cur); } else if(!isWE(d)) cur=0; d=D.addDays(d,1); } return best; }
function streakChip(){ const st=streak(); if(!st.n) return `<span class="fxstreak off" title="Udělej dnes něco pro OVB (hovor, oslovení, schůzka) a začne série">${ic("flame",null,false)} začni sérii</span>`;
  return `<span class="fxstreak" title="Dny v řadě s aktivitou (víkend bez aktivity sérii nepřeruší)">${ic("flame",null,false)} <b class="fxnum">${st.n}</b> ${st.n===1?"den":st.n<5?"dny":"dní"} v řadě${st.today?"":" · dnes ještě nic"}</span>`; }

/* ---- odznaky ---- */
function badges(){
  const ppl=STORE.people(), last=r=>{ const st=S().pipelines[r].stages; return st.length? st[st.length-1].id : null; };
  const clients=ppl.filter(p=>(p.roles.klient&&p.roles.klient.stage===last("klient")) || (p.products||[]).some(D.prodActive)).length;
  const collabs=ppl.filter(p=>p.roles.nabor&&p.roles.nabor.stage===last("nabor")).length;
  const ev=m=>STORE.state.events.filter(e=>!e.deleted && (Array.isArray(m)?m.includes(e.metric):e.metric===m)).length;
  const rule=S().closeRule||"firstNext"; let bestBJ=0; for(let i=0;i<12;i++){ const y=D.shiftYm(D.today().slice(0,7),-i); bestBJ=Math.max(bestBJ, D.bjInPeriod(ppl,{start:D.addDays(D.closeDate(D.shiftYm(y,-1),rule),1), end:D.closeDate(y,rule)})); }
  const fam=[["Klienti","star",clients,[1,10,25,50]],["Spolupracovníci","handshake",collabs,[1,5,10]],["Oslovení celkem","phone-out",ev(["osloveni","osloveni_znovu"]),[50,250,1000]],["Analýzy celkem","clipboard",ev("analyza"),[10,50,100]],["BJ za měsíc","coins",bestBJ,[100,300,500]],["Série dní","flame",bestStreak(),[5,10,20]],["Kontaktů v aplikaci","users",ppl.length,[100,500]]];
  const nm=(n,t)=>t===1? (n==="Klienti"?"První klient":"První spolupracovník") : n==="Série dní"? `Série ${t} dní` : n==="BJ za měsíc"? `${t} BJ za měsíc` : `${n}: ${t}`;
  const out=[]; fam.forEach(([n,icn,v,tiers])=>tiers.forEach(t=>out.push({name:nm(n,t), icn, v, t, ok:v>=t})));
  return out; }
function badgesCard(){ const b=badges(), got=b.filter(x=>x.ok).length;
  return `<section class="card" style="margin-top:14px"><div class="row between"><h2>${ic("trophy")} Odznaky</h2><span class="small muted">${got} z ${b.length}</span></div>
  <div class="row" style="margin:-4px 0 10px">${streakChip()}</div>
  <div class="badges">${b.map(x=>`<div class="badge ${x.ok?"ok":""}" title="${h(x.name)}"><span class="bi">${ic(x.ok?x.icn:"lock",null,x.ok?undefined:false)}</span><b>${h(x.name)}</b><span class="small muted">${x.ok?"získáno":`${Math.floor(x.v)} / ${x.t}`}</span>${x.ok?"":`<span class="bp"><i style="width:${Math.min(100,x.v/x.t*100)}%"></i></span>`}</div>`).join("")}</div></section>`; }

/* ---- barevné iniciály ---- */
const AVC=["#3B82F6","#6366F1","#8B5CF6","#EC4899","#EF4444","#F59E0B","#16A34A","#0D9488","#0EA5E9","#B45309"];
function avatar(p, type){ const n=(p.firstName||"").trim(), l=(p.lastName||"").trim(); const ini=((n[0]||"")+(l[0]||"")||(p.phone?"#":"?")).toUpperCase();
  let x=0; String(p.id||n+l).split("").forEach(c=>x=(x*31+c.charCodeAt(0))>>>0);
  return `<span class="av" style="--avc:${AVC[x%AVC.length]}">${h(ini)}${type!==undefined?`<i class="dot ${type||""}"></i>`:""}</span>`; }

/* ---- tlačítko + s nabídkou ---- */
function fabMenu(){
  let m=document.getElementById("fabMenu"); if(m){ closeFab(); return; }
  m=document.createElement("div"); m.id="fabMenu"; m.className="fabmenu";
  m.innerHTML=`<button data-fm="kontakt">${ic("user-plus")} Nový kontakt</button><button data-fm="ukol">${ic("calendar")} Úkol / příští kontakt</button><button data-fm="namitka">${ic("quote")} Námitka</button>`;
  document.body.appendChild(m); document.getElementById("fab").classList.add("open");
  m.addEventListener("click",e=>{ const b=e.target.closest("[data-fm]"); if(!b) return; const k=b.dataset.fm; closeFab();
    if(k==="kontakt") APP.quickAdd();
    else if(k==="ukol") EXTRA.pickPerson("Komu naplánovat úkol?", new Set(), p=>{ location.hash="#/osoba/"+p.id; setTimeout(()=>{ const e=document.getElementById("ncDate"); if(e){ e.scrollIntoView({block:"center",behavior:"smooth"}); e.focus(); } },350); });
    else if(k==="namitka"){ const go=()=>{ const a=document.getElementById("objAdd"); if(a) a.click(); }; if(location.hash==="#/namitky") go(); else { location.hash="#/namitky"; setTimeout(go,250); } }
  });
  setTimeout(()=>document.addEventListener("click",outFab,true),0);
}
function outFab(e){ if(!e.target.closest("#fabMenu") && !e.target.closest("#fab")) closeFab(); }
function closeFab(){ const m=document.getElementById("fabMenu"); if(m) m.remove(); const f=document.getElementById("fab"); if(f) f.classList.remove("open"); document.removeEventListener("click",outFab,true); }

/* ---- tažení řádku na mobilu: doleva = hotovo (u úkolu), doprava = zavolat ---- */
function swipe(){
  let row=null, x0=0, y0=0, dx=0, mode="";
  document.addEventListener("touchstart",e=>{ const r=e.target.closest("a.item[data-sw]"); if(!r || e.touches.length>1) return; row=r; x0=e.touches[0].clientX; y0=e.touches[0].clientY; dx=0; mode=""; },{passive:true});
  document.addEventListener("touchmove",e=>{ if(!row) return; const t=e.touches[0], mx=t.clientX-x0, my=t.clientY-y0;
    if(!mode){ if(Math.abs(mx)<10 && Math.abs(my)<10) return; mode=Math.abs(mx)>Math.abs(my)*1.3? "x" : "y"; if(mode==="y"){ row=null; return; } }
    const canL=!!row.querySelector("[data-ncdone]"), canR=!!row.dataset.tel; dx=mx<0? (canL?Math.max(mx,-140):0) : (canR?Math.min(mx,140):0);
    row.style.transform=`translateX(${dx}px)`; row.classList.toggle("swl",dx<-70); row.classList.toggle("swr",dx>70); row.dataset.swh= dx<0? "Hotovo" : dx>0? "Volat" : ""; },{passive:true});
  document.addEventListener("touchend",()=>{ if(!row) return; const r=row; row=null; r.style.transition="transform .2s"; r.style.transform=""; setTimeout(()=>{ r.style.transition=""; r.classList.remove("swl","swr"); },220);
    if(mode!=="x") return; r.dataset.swblock="1"; setTimeout(()=>delete r.dataset.swblock,400);
    if(dx<-70){ const b=r.querySelector("[data-ncdone]"); if(b){ buzz(); b.click(); } }
    else if(dx>70 && r.dataset.tel){ buzz(); location.href="tel:"+r.dataset.tel; } });
  document.addEventListener("click",e=>{ const r=e.target.closest("a.item[data-swblock]"); if(r){ e.preventDefault(); e.stopPropagation(); } },true);
}

/* ---- po každém vykreslení ---- */
let lastHash=null;
function after(){
  const v=document.getElementById("view"); if(!v) return;
  const nav=location.hash!==lastHash; lastHash=location.hash; ready=true;
  if(nav && animOn()){ v.classList.remove("fxin"); void v.offsetWidth; v.classList.add("fxin"); clearTimeout(after._t); after._t=setTimeout(()=>v.classList.remove("fxin"),900); countUp(v); }
  document.documentElement.dataset.tod=tod();
  checkBJ();
}

/* ---- nastavení ---- */
function settingsHtml(){ const c=cfg(); let img=""; try{ img=localStorage.getItem("ovbk.fxImg")||""; }catch(e){}
  const tg=(k,n)=>`<label class="toggle"><input type="checkbox" data-fx="${k}" ${c[k]?"checked":""}> ${n}</label>`;
  return `<h3 style="margin-top:14px">Pozadí</h3><select id="fxBg">${[["ovb","Logo OVB"],["own","Vlastní obrázek"],["none","Jen barevné pozadí"]].map(([k,n])=>`<option value="${k}" ${c.bg===k?"selected":""}>${n}</option>`).join("")}</select>
    <div class="row" style="margin-top:8px;gap:8px"><label class="btn small">${ic("image")} ${img?"Změnit obrázek":"Nahrát obrázek"}<input type="file" id="fxImg" accept="image/*" hidden></label>${img?`<button class="btn small ghost" id="fxImgDel">Odebrat obrázek</button>`:""}</div>
    <p class="small muted">Obrázek zůstane jen v tomto zařízení a zmenší se, aby aplikaci nezpomaloval.</p>
    <h3 style="margin-top:14px">Efekty</h3>${tg("anim","Animace (plynulé přechody, napočítání čísel, zvednutí karty)")}${tg("confetti","Konfety při splnění cíle a novém klientovi")}${tg("vibrate","Vibrace při odškrtnutí (jen Android)")}
    <p class="small muted">Když chceš aplikaci ukazovat klientovi klidnější, animace a konfety tu vypneš.</p>`; }
function bindSettings(rerender){
  document.querySelectorAll("[data-fx]").forEach(i=>i.addEventListener("change",()=>set(i.dataset.fx, i.checked?1:0)));
  const bs=document.getElementById("fxBg"); if(bs) bs.onchange=()=>{ set("bg",bs.value); if(bs.value==="own" && !localStorage.getItem("ovbk.fxImg")) document.getElementById("fxImg").click(); };
  const fi=document.getElementById("fxImg"); if(fi) fi.onchange=async()=>{ const f=fi.files[0]; if(!f) return; try{ const d=await loadImg(f); localStorage.setItem("ovbk.fxImg",d); set("bg","own"); APP.toast("Pozadí nastaveno"); rerender&&rerender(); }catch(e){ APP.toast(e.name==="QuotaExceededError"?"Obrázek je moc velký":e.message); } };
  const fd=document.getElementById("fxImgDel"); if(fd) fd.onclick=()=>{ localStorage.removeItem("ovbk.fxImg"); set("bg","ovb"); rerender&&rerender(); };
}

function init(){ apply(); hook(); swipe(); setInterval(()=>{ document.documentElement.dataset.tod=tod(); },10*60*1000);
  document.addEventListener("click",e=>{ if(e.target.closest("[data-ncdone]")) buzz(); },true); }
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",init); else init();

// Vzhled a efekty na všech vlastních zařízeních: zápis do nastavení, převzetí po synchronizaci
const ls=k=>{ try{ return localStorage.getItem(k); }catch(e){ return null; } };
window.UIPREF={
  push(){ if(!window.STORE||!STORE.isUnlocked()) return; S().ui={theme:ls("ovbk.theme")||"light", fx:cfg()}; STORE.settingsChanged(); },
  pull(){ const u=S().ui; if(!u) return; let ch=false;
    if(u.theme && u.theme!==(ls("ovbk.theme")||"light")){ try{ localStorage.setItem("ovbk.theme",u.theme); }catch(e){} document.documentElement.dataset.theme=u.theme; ch=true; }
    if(u.fx){ const f=Object.assign({},u.fx); if(f.bg==="own" && !ls("ovbk.fxImg")) f.bg="ovb"; if(JSON.stringify(Object.assign({},DEF,f))!==JSON.stringify(cfg())){ try{ localStorage.setItem("ovbk.fx",JSON.stringify(f)); }catch(e){} apply(); ch=true; } }
    return ch; }
};
window.FX={cfg, greet, ring, streakChip, badgesCard, avatar, fabMenu, after, buzz, celebrate, settingsHtml, bindSettings, vocative};
})();
