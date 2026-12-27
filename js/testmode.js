/* Testovací režim: aplikace běží nad samostatnými smyšlenými daty, skutečných kontaktů ani Google Disku se nedotkne.
   Načítá se jako první skript. Zapnutí žije v sessionStorage: po zavření aplikace se vrátí skutečná data.
   Oddělení: klíče ovbk.* v localStorage dostanou předponu, IndexedDB má jiný název (store.js), Google je vypnutý (sync.js),
   volání a zprávy se neodešlou. Z běžného režimu se jen čte vzhled a přístup do týmu. */
(function(){
const FLAG="ovbk.test", PRE="ovbk-test:", PIN="0000";
const READ=["ovbk.theme","ovbk.fx","ovbk.fxImg","ovbk.seenVersion","ovbk.teamkey","ovbk.teamkek","ovbk.teamrev"];
let on=false; try{ on=sessionStorage.getItem(FLAG)==="1"; }catch(e){}
if(on){
  window.TEST=true;
  const P=Storage.prototype, G=P.getItem, S=P.setItem, R=P.removeItem, own=(s,k)=>s===window.localStorage && String(k).startsWith("ovbk.");
  P.getItem=function(k){ if(!own(this,k)) return G.call(this,k); const v=G.call(this,PRE+k); return v==null && READ.includes(k)? G.call(this,k) : v; };
  P.setItem=function(k,v){ return S.call(this, own(this,k)?PRE+k:k, v); };
  P.removeItem=function(k){ return R.call(this, own(this,k)?PRE+k:k); };
}
const $=id=>document.getElementById(id);

/* ---------- smyšlení lidé ---------- */
function analyza(p){ const by=+String((p&&p.birthDate)||"").slice(0,4)||new Date().getFullYear()-32; return {d:{kdo:"Známý z banky, naposledy před 3 lety",prof:"Účetní",typ:"zaměstnanec",prijem:38000,vydaje:27000,zavazky:2950000,pn:0,inv:0,tn:0,zo:0,dp:0,smrt:0,rozp:1800,age:new Date().getFullYear()-by,vek:65,duchod:28000,nasporeno:85000,mesicne:1700,rateS:6,rateP:2.5,payY:23,by,pnAdd:0,dpAdd:0,bydli:"vlastní s hypotékou",bydNaklad:15200,hypoZust:2900000,hypoUrok:4.8,fixDo:new Date().getFullYear()+2,bydCena:6500000,bydKdy:8,bydVlastni:600000,bydSazba:4.5,bydLet:30,rDeti:5,rezerva:60000,volne:120000,infl:2.5,rUcet:3,rInv:6,invLet:15,nemHod:4800000,vybHod:600000,majRok:2021,ins:"",kids:1,penOv:""},
  w:[{n:"Dovolená u moře",kdy:1,kolik:60000},{n:"Auto",kdy:5,kolik:250000}], kids:[{n:"Emička",vek:4,cv:18,cil:400000,mam:20000}],
  maj:{dom:"má",nem:"neví",odp:"nemá",pov:"má",hav:"nemá",prof:"neví"}, prio:{prijmy:1,bydleni:2,penze:3}, notes:{prio:"Nejvíc řeší, co by bylo s hypotékou, kdyby přišla o příjem."}, rec:{}}; }
function seed(){
  const st=STORE.state, S=st.settings, d=n=>D.addDays(D.today(),n), K=S.pipelines.klient.stages, N=S.pipelines.nabor.stages, k=i=>K[Math.min(i,K.length-1)].id, nb=i=>N[Math.min(i,N.length-1)].id;
  const bd=(y,n)=>y+d(n).slice(4), P=o=>{ const p=D.newPerson(o); st.people.push(p); return p; };
  S.me={firstName:"Alex",lastName:"Ukázka",name:"Alex Ukázka",phone:"600 000 000",email:"alex@example.com"};
  const a=P({firstName:"Tereza",lastName:"Malá",phone:"600 000 001",email:"tereza@example.com",city:"Praha",category:"Škola",birthDate:bd(new Date().getFullYear()-32,3),roles:{klient:{stage:k(5)},nabor:{stage:nb(3),interest:"MOŽNÁ"}},custom:{nemovitost:true}});
  a.analyza={state:analyza(a),updatedAt:D.now()};
  a.products=[{id:D.uid(),type:"DPS (penzijko)",institution:"Conseq",origin:"moje",anniversary:d(10),remind:true,remindDays:30,status:"aktivni",bj:"",note:""},{id:D.uid(),type:"Životní / rizikové pojištění",institution:"NN",origin:"moje",anniversary:d(-10),addedAt:d(-10),remind:true,remindDays:30,status:"aktivni",bj:140,note:""}];
  const b=P({firstName:"Ondřej",lastName:"Svoboda",phone:"600 000 002",city:"Brno",category:"Práce",roles:{klient:{stage:k(0)},nabor:{stage:nb(4)}},nextContact:d(0),nextContactNote:"pozvat na kafe"});
  P({firstName:"Karolína",lastName:"Dvořáková",phone:"600 000 003",city:"Praha",category:"Doporučení",roles:{klient:{stage:k(0)}},referredBy:a.id});
  P({firstName:"Martin",lastName:"Kučera",phone:"600 000 004",city:"Plzeň",category:"Sport",roles:{klient:{stage:k(0)},nabor:{stage:nb(0)}}});
  const e=P({firstName:"Petra",lastName:"Horáková",phone:"600 000 005",city:"Praha",category:"Škola",roles:{klient:{stage:k(1)},nabor:{stage:nb(1)}},nextContact:d(2),nextContactNote:"zavolat kvůli termínu"});
  const j=P({firstName:"Jakub",lastName:"Zelený",phone:"600 000 006",city:"Ostrava",category:"Práce",birthDate:bd(1995,5),roles:{klient:{stage:k(2),since:d(-17)}},custom:{deti:true}});
  j.products=[{id:D.uid(),type:"Hypotéka",institution:"Jiná",origin:"jinde",anniversary:"2021-06-15",addedAt:d(-40),fixEnd:d(120),remind:false,status:"aktivni",bj:"",note:""}];
  P({firstName:"Lucie",lastName:"Černá",phone:"600 000 007",city:"Praha",category:"Rodina",roles:{klient:{stage:k(3),since:d(-25)},nabor:{stage:nb(0)}},referredBy:a.id});
  P({firstName:"Adam",lastName:"Procházka",phone:"600 000 008",city:"Kladno",category:"Sport",roles:{nabor:{stage:nb(2)}}});
  a.family=[{id:b.id,rel:"partner"}]; b.family=[{id:a.id,rel:"partner"}];
  [[-3,"osloveni",b],[-2,"osloveni",e],[-2,"analyza",a],[0,"osloveni",j]].forEach(([n,m,p])=>st.events.push({id:D.uid(),key:p.id+m+d(n),personId:p.id,metric:m,date:d(n),updatedAt:D.now()}));
}
async function fresh(){ await STORE.wipe(); await STORE.setup(PIN); seed(); await STORE.persist(); }
async function open(done){
  if(window.BIO) BIO.supported=async()=>false; // otisk se váže na skutečný PIN
  if(!STORE.hasPin() || !(await STORE.unlock(PIN)) || !STORE.people().length) await fresh();
  bar(); done();
}

/* ---------- lišta a zapnutí ---------- */
function bar(){
  if($("testBar")) return; document.documentElement.classList.add("testmode");
  const e=document.createElement("div"); e.id="testBar"; e.setAttribute("role","region"); e.setAttribute("aria-label","Testovací režim");
  e.innerHTML=`<b>Testovací režim</b><span class="tbhint">smyšlená data</span><span class="grow"></span><button type="button" id="tbFill">Vyplnit ukázkou</button><button type="button" id="tbNew">Začít znovu</button><button type="button" id="tbOff">Ukončit</button>`;
  document.body.appendChild(e);
  $("tbFill").onclick=()=>{ const n=fill(); APP.toast(n? "Vyplněno ukázkovými údaji" : "Tady není nic prázdného k vyplnění"); };
  const nw=$("tbNew"); nw.onclick=async()=>{ if(!nw.dataset.sure){ nw.dataset.sure=1; nw.textContent="Opravdu?"; setTimeout(()=>{ delete nw.dataset.sure; nw.textContent="Začít znovu"; },4000); return; } if(!window.TEST_LIVE){ await fresh(); } location.hash="#/"; location.reload(); };
  $("tbOff").onclick=stop;
}
function start(){
  if(window.PREVIEW){ window.TEST=window.TEST_LIVE=true; bar(); APP.render(); return; } // náhled má smyšlená data sám o sobě
  STORE.persist().then(()=>{ try{ sessionStorage.setItem(FLAG,"1"); }catch(e){ APP.toast("Prohlížeč nedovolí testovací režim zapnout"); return; } location.hash="#/"; location.reload(); });
}
function stop(){
  if(window.TEST_LIVE){ window.TEST=window.TEST_LIVE=false; $("testBar").remove(); document.documentElement.classList.remove("testmode"); APP.render(); return; }
  STORE.persist().catch(()=>{}).then(()=>{ sessionStorage.removeItem(FLAG); location.hash="#/"; location.reload(); });
}
const noCall=()=>APP.toast("Testovací režim: ve skutečné aplikaci by se teď otevřelo volání nebo zpráva");
document.addEventListener("click",e=>{ if(!window.TEST) return; const a=e.target.closest&&e.target.closest('a[href^="tel:"],a[href^="sms:"],a[href^="mailto:"],a[href*="wa.me/"]'); if(a){ e.preventDefault(); noCall(); } },true);

/* ---------- vyplnění ukázkou ---------- */
function fill(){
  const modal=!$("modal").classList.contains("hidden"), [r,id,id2]=location.hash.replace(/^#\/?/,"").split("/");
  if(!modal){
    const p=id&&STORE.person(id);
    if(r==="plan" && p && id2){ const P=(p.plans||[]).find(x=>x.id===id2); if(P){ if(document.activeElement) document.activeElement.blur(); PLAN.sample(P); STORE.touch(p); APP.render(); return 1; } }
    if(r==="analyza" && p){ p.analyza={state:analyza(p), updatedAt:D.now()}; STORE.touch(p); APP.render(); return 1; }
    if(r==="navrh"){ const b=$("nvDemo"); if(b){ b.click(); return 1; } }
    if(r==="nastaveni"||r==="argumenty"||r==="") return 0; // tady jsou šablony a hledání, ne formuláře
  }
  return generic(modal? $("modalCard") : $("view"));
}
const labelOf=e=>{ const l=e.labels&&e.labels[0]; let t=l?l.textContent:""; if(!t){ const q=e.previousElementSibling; if(q&&q.tagName==="LABEL") t=q.textContent; } return (t+" "+(e.getAttribute("aria-label")||"")+" "+(e.placeholder||"")).toLowerCase(); };
function value(e){
  const t=labelOf(e), num=e.type==="number"||e.inputMode==="decimal"||e.inputMode==="numeric";
  if(e.tagName==="SELECT"){ const o=[...e.options].find(o=>o.value&&!o.disabled&&!/^(x|jin)/i.test(o.value)); return o?o.value:""; }
  if(e.type==="date") return /naroz/.test(t)? "1994-05-12" : D.addDays(D.today(),7);
  if(e.type==="month") return D.today().slice(0,7); if(e.type==="time") return "10:00";
  if(e.type==="email"||/e-?mail/.test(t)) return "ukazka@example.com"; if(e.type==="url"||/odkaz|https?:/.test(t)) return "https://example.com";
  if(e.type==="tel"||/telefon|mobil/.test(t)) return "600 000 009";
  if(/rodné č/.test(t)) return "000000/0000"; if(/číslo účtu|iban|účet/.test(t)) return "19-2000145399/0800"; if(/smlouv|symbol/.test(t)) return "1234567890";
  if(/příjmení/.test(t)) return "Ukázková"; if(/jméno/.test(t)) return /cel|jméno a/.test(t)?"Jana Ukázková":"Jana";
  if(/měst/.test(t)) return "Praha"; if(/adres|ulic/.test(t)) return "Ukázková 1, Praha"; if(/rok/.test(t)&&num) return String(new Date().getFullYear()+5);
  if(num){ if(/%|sazb|úrok|výnos/.test(t)) return "5"; if(/let|věk/.test(t)) return "30"; return "1000"; }
  if(/odpověď/.test(t)) return "Ukázková odpověď"; return e.tagName==="TEXTAREA"? "Ukázkový text na vyzkoušení." : "Ukázka";
}
function generic(root){
  const seen=new Set(); let n=0;
  for(let i=0;i<150;i++){ // po každé změně se stránka může překreslit, proto se pole hledají znovu
    let key; const L=[...root.querySelectorAll("input,textarea,select")].map((e,x)=>[e,(e.id||"")+JSON.stringify(e.dataset)+(e.name||"")+x]);
    const f=L.find(([e,k])=>!seen.has(k) && !e.value && !e.disabled && !e.readOnly && e.offsetParent && !/^(checkbox|radio|file|password|color|search|hidden|button|submit|range)$/.test(e.type) && !/hled|filtr|heslo|kód|přidat vlastní/.test(labelOf(e)));
    if(!f) break; key=f[1]; seen.add(key); const v=value(f[0]); if(!v) continue;
    f[0].value=v; n++; f[0].dispatchEvent(new Event("input",{bubbles:true})); if(f[0].isConnected) f[0].dispatchEvent(new Event("change",{bubbles:true}));
  }
  return n;
}
const settingsHtml=()=>`<details class="sec"><summary>Testovací režim${window.TEST?` <span class="small" style="color:var(--accent)">zapnutý</span>`:""}</summary><div class="in">
    <p>Vyzkoušej si celou aplikaci na smyšlených lidech. Tvoje kontakty ani data na Google Disku se nezmění a nikomu se nic neodešle.</p>
    <p class="small muted">Nahoře se ukáže lišta s tlačítkem <b>Vyplnit ukázkou</b>, které doplní prázdná pole na otevřené stránce nebo v okně: analýzu, finanční plán, osnovu ÚR, Podklady i nový kontakt. Skutečné klienty sem nezapisuj, do tvých dat se nepřenesou. Po ukončení nebo zavření aplikace se vrátí tvoje data.</p>
    <button class="btn ${window.TEST?"":"primary"}" id="testTgl">${window.TEST?"Ukončit testovací režim":"Zapnout testovací režim"}</button></div></details>`;
const bindSettings=()=>{ const b=$("testTgl"); if(b) b.onclick=()=>window.TEST?stop():start(); };
window.TESTM={open, start, stop, fill, noCall, settingsHtml, bindSettings};
})();
