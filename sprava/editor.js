/* Správa obsahu, část Vzhled a karty: vlevo běžící aplikace se smyšlenými daty (index.html?ukazka=1), vpravo vlastnosti vybraného prvku.
   Ukládá jen seznam úprav (formát viz js/vzhled.js), do kódu aplikace nezasahuje. */
(function(){
const h=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const kop=o=>structuredClone(o), json=JSON.stringify, MAX=1e6;
const OBRAZOVKY=[["home","Přehled"],["lide","Lidé"],["proces","Proces"],["volani","Volání"],["dokumenty","Dokumenty"],["partneri","Partneři"],["namitky","Námitky"],["navrh","Podklady k návrhu"],["kalkulacky","Kalkulačky"],["cile","Cíle"],["navod","Návod"],["nastaveni","Nastavení"],["mapa","Mapa kontaktů"],["osoba","Karta osoby"]];
const nazevObr=r=>r==="*"?"celá aplikace":(OBRAZOVKY.find(x=>x[0]===String(r).split("/")[0])||["",r])[1]+(String(r).includes("/")?" ("+r.split("/")[1]+")":"");
const CELEK=[["ovb","Menu a hlavní barva"],["accent","Tlačítka a zvýraznění"],["bg","Pozadí aplikace"],["card","Pozadí karet"],["text","Písmo"],["muted","Vedlejší písmo"],["line","Linky a rámečky"]];
const PISMO=[["","Původní"],["patkove","Patkové (Georgia)"],["playfair","Slavnostní (Playfair)"],["kulate","Kulaté"],["uzke","Úzké"]];
let C=null, w=null, el=null, rozsah="tady", upravuj=true, tmavy=false, sirka=innerWidth<700?"mob":"pc", zpet=[], zdroj="", chyba="";
const $=s=>document.querySelector(s), X=()=>w.VZHLED, V=()=>C.get();

/* ---- pomocné ---- */
const TYPY=[["#nav a","Položka menu"],["#nav","Menu"],["#fab","Tlačítko plus"],[".vz-karta","Vlastní karta"],[".hlblock","Blok na Přehledu"],[".card,details.sec,.modal-card,.idea,.pcard,.stat","Karta"],["h1,h2,h3,summary","Nadpis"],["button,.btn","Tlačítko"],["img","Obrázek"],["svg","Ikona"],["input,select,textarea","Pole"],[".chip","Štítek"],[".item,.kc,.nitem,.rate,.prod","Řádek"],["a","Odkaz"],["table","Tabulka"],["tr","Řádek tabulky"],["td,th","Buňka"],["ul,ol","Seznam"],["p,span,b,i,label,small,li,dt,dd","Text"]];
const typ=e=>(TYPY.find(([s])=>e.matches(s))||["","Část obrazovky"])[1];
const popis=e=>{ const t=X().nadpis(e)|| (X().prosty(e)? e.textContent.trim() : ""); return typ(e)+(t&&staticky(t)? ` „${t.length>34?t.slice(0,32)+"…":t}“`:""); };
/* Text z kódu aplikace jde přepsat. Jména a čísla kontaktů ne: do zveřejněných úprav se nesmí dostat a u každého jsou jiná. */
const staticky=t=>/\p{L}{2}/u.test(t) && zdroj.includes(t) && !w.STORE.people().some(p=>[p.firstName,p.lastName].some(j=>j&&t.includes(j)));
async function nactiZdroj(){ const pevne=w.document.querySelector("#nav").textContent+json(w.OBSAH.partners), L=await Promise.all([...w.document.scripts].filter(s=>s.src&&!/ukazka\.js|obsah\.js$/.test(s.src)).map(s=>fetch(s.src).then(r=>r.text()).catch(()=>""))); zdroj=(L.join("\n")+pevne).replace(/\s+/g," "); }
const hex=c=>{ const m=/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/.exec(c); return !m||(m[4]!=null&&+m[4]<.05)? "" : "#"+[1,2,3].map(i=>Math.round(+m[i]).toString(16).padStart(2,"0")).join(""); };
const jas=x=>{ const a=[1,3,5].map(i=>parseInt(x.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4); return .2126*a[0]+.7152*a[1]+.0722*a[2]; };
const kontrast=(a,b)=>{ const [x,y]=[jas(a),jas(b)].sort((p,q)=>q-p); return (x+.05)/(y+.05); };
function podklad(e){ for(let x=e;x;x=x.parentElement){ const s=w.getComputedStyle(x); if(s.backgroundImage!=="none"&&x!==w.document.body) return ""; const c=hex(s.backgroundColor); if(c) return c; } return ""; }

/* ---- cesta a úprava k vybranému prvku ---- */
const RADKY=".item,.kc,.nitem,.rate,.prod,tr,.idea,.pcard,.link";
function adresa(e, roz){ if(roz==="vsude") return {r:"*",vsude:true,c:[{s:X().tvar(e)}]};
  const a=X().cesta(e,staticky); if(!a) return null; if(!a.c.length) return {r:a.k==="view"?X().trasa():"*",k:a.k,c:[]};
  const o={r:a.k==="nav"||a.k==="shell"?"*":X().trasa(), k:a.k, c:a.c};
  if(a.k==="modal"){ const m=X().nadpis(w.document.querySelector("#modalCard")); if(!staticky(m)) return null; o.m=m; }
  if(roz==="stejne"){ const i=opakovani(e,a.c); if(i<0) return null; o.c=a.c.map((k,j)=>j===i?{s:k.s,n:"*"}:k); } return o; }
// krok cesty, který se opakuje: řádek seznamu, nebo sám prvek mezi stejnými sousedy
function opakovani(e,c){ let x=e; for(let j=c.length-1;j>=0;j--,x=x.parentElement) if(x.matches(RADKY)&&!/^[#[]/.test(c[j].s)) return j; const k=c[c.length-1]; return k&&(k.n!=null||k.t)&&!/^[#[]/.test(k.s)? c.length-1 : -1; }
const klic=p=>json([p.r,p.k||"",p.m||"",p.vsude||false,p.c]);
const uprava=()=>{ const a=el&&adresa(el,rozsah); return a&&(V().prvky||[]).find(p=>klic(p)===klic(a)); };
function zapis(fn){ const pred=kop(V()), v=kop(V()); fn(v); uklid(v); if(json(v)===json(pred)) return true;
  if(json(v).length>MAX){ chyba="Obrázky jsou dohromady moc velké. Nejdřív nějaký odeber nebo použij menší."; panel(); return false; }
  chyba=""; zpet.push(pred); if(zpet.length>60) zpet.shift(); C.set(v); X().nastav(kop(v)); w.document.documentElement.dataset.vzskryte="1"; return true; }
function uklid(v){ (v.prvky||[]).forEach(p=>["styl","sv","tm"].forEach(k=>{ if(p[k]&&!Object.keys(p[k]).length) delete p[k]; })); v.prvky=(v.prvky||[]).filter(p=>["styl","sv","tm","skryt","text","ikona","img","foto"].some(k=>p[k]));
  Object.entries(v.celek||{}).forEach(([k,x])=>{ if(x===""||x==null||(typeof x==="object"&&!Object.keys(x).length)) delete v.celek[k]; }); ["celek","home"].forEach(k=>{ if(v[k]&&!Object.keys(v[k]).length) delete v[k]; }); ["prvky","karty","poradi"].forEach(k=>{ if(v[k]&&!v[k].length) delete v[k]; }); }
function zmen(fn){ const a=adresa(el,rozsah); if(!a) return; const ok=zapis(v=>{ v.prvky=v.prvky||[]; let p=v.prvky.find(p=>klic(p)===klic(a)); if(!p){ p=Object.assign(a,{n:popis(el)}); v.prvky.push(p); } fn(p); }); if(ok) panel(); }
const cast=(p,k,f,v)=>{ p[k]=p[k]||{}; if(v===""||v==null) delete p[k][f]; else p[k][f]=v; };

/* ---- aplikace vlevo ---- */
function nactiApp(kam){ C.priprav(); const f=$("#edF"); el=null; if(w&&kam==null) try{ kam=w.location.hash; }catch(e){} f.onload=async()=>{ const o=f.contentWindow, t0=Date.now(); w=o; while(f.isConnected && !o.UKAZKA_HOTOVA && Date.now()-t0<15000) await new Promise(r=>setTimeout(r,60)); if(!f.isConnected||w!==o) return; // mezitím přepnutá část Správy
    if(!w.UKAZKA_HOTOVA){ $("#edP").innerHTML=`<div class="upoz">Aplikace se v náhledu nespustila. Vzhled teď nejde upravovat, ostatní části Správy fungují dál.</div>`; return; }
    if(!zdroj) await nactiZdroj(); if(!f.isConnected||w!==o) return; w.document.documentElement.dataset.theme=tmavy?"dark":"light"; w.document.documentElement.dataset.vzskryte="1"; pripojit(); if(kam&&kam!==w.location.hash) w.location.hash=kam; vybrat(null); };
  if(w){ w.location.reload(); return; } // stejná adresa se jen znovu načte i s obrazovkou
  f.src=(window.SPRAVA_APP||"../index.html?ukazka=1")+(kam&&kam[0]==="#"?kam:""); }
function pripojit(){ const d=w.document, st=d.createElement("style"); st.textContent=`.vzH{outline:2px dashed #2f7fd6!important;outline-offset:1px}.vzS{outline:3px solid #2f7fd6!important;outline-offset:1px}:root[data-vzed] *{cursor:pointer!important}:root{--x:0}:root[data-vzed] *,:root[data-vzed] #view.fxin>*{animation:none!important}`; d.head.append(st); rezim();
  const cil=e=>{ let t=e.target; if(!t||t.nodeType!==1||!t.closest) return null; const s=t.closest("svg"); if(s) t=s.matches("svg.ic")? s : s.parentElement; return t.closest("#shell,#modalCard")&&!t.matches("#shell,#modalCard,#view")? t : null; };
  ["pointerdown","mousedown","mouseup","pointerup","touchstart","touchend","dblclick","submit","change"].forEach(n=>d.addEventListener(n,e=>{ if(upravuj) { e.stopImmediatePropagation(); if(n!=="touchstart"&&n!=="touchend"&&n!=="pointerdown") e.preventDefault(); } },{capture:true,passive:false}));
  d.addEventListener("click",e=>{ if(!upravuj) return; e.preventDefault(); e.stopImmediatePropagation(); const t=cil(e); if(t) vybrat(t); },true);
  d.addEventListener("mouseover",e=>{ if(!upravuj) return; d.querySelectorAll(".vzH").forEach(x=>x.classList.remove("vzH")); const t=cil(e); if(t&&t!==el) t.classList.add("vzH"); },true);
  w.addEventListener("hashchange",()=>{ setTimeout(()=>{ vybrat(null); },0); }); }
function rezim(){ const r=w.document.documentElement; if(upravuj) r.dataset.vzed="1"; else delete r.dataset.vzed; w.document.querySelectorAll(".vzH,.vzS").forEach(x=>x.classList.remove("vzH","vzS")); if(upravuj&&el) el.classList.add("vzS"); }
function vybrat(e){ if(!w) return; w.document.querySelectorAll(".vzH,.vzS").forEach(x=>{ x.classList.remove("vzH","vzS"); if(!x.className) x.removeAttribute("class"); }); el=e; chyba="";
  if(e){ const a=X().cesta(e,staticky); rozsah="tady"; if(!adresa(e,"tady")) rozsah="vsude"; else if(a.c.length&&opakovani(e,a.c)>=0&&e.closest(RADKY)&&!e.closest(".vz-karta,.pcard,.link")) rozsah="stejne"; const u=["tady","stejne","vsude"].find(r=>{ const b=adresa(e,r); return b&&(V().prvky||[]).some(p=>klic(p)===klic(b)); }); if(u) rozsah=u; e.classList.add("vzS"); } panel(); const P=$("#edP"); if(P) P.scrollTop=0; }
function velikost(){ const r=$("#edR"), f=$("#edF"); if(!r) return; const W=sirka==="pc"?1240:390, k=Math.min(1,r.clientWidth/W); f.style.width=W+"px"; f.style.height=r.clientHeight/k+"px"; f.style.transform=`scale(${k})`; f.style.marginLeft=Math.max(0,(r.clientWidth-W*k)/2)+"px"; }

/* ---- obrázky ---- */
function vyberObr(max,hotovo){ const i=document.createElement("input"); i.type="file"; i.accept="image/png,image/jpeg,image/webp"; i.onchange=async()=>{ const f=i.files[0]; if(!f) return; try{ hotovo(await zmensi(f,max)); }catch(e){ C.toast(e.message); } }; i.click(); }
async function zmensi(f,max){ let b; try{ b=await createImageBitmap(f); }catch(e){ throw new Error("Tenhle obrázek nejde načíst. Použij JPG, PNG nebo WebP."); }
  for(let m=max;m>=80;m=Math.round(m*.8)){ const k=Math.min(1,m/Math.max(b.width,b.height)), c=document.createElement("canvas"); c.width=Math.max(1,Math.round(b.width*k)); c.height=Math.max(1,Math.round(b.height*k)); c.getContext("2d").drawImage(b,0,0,c.width,c.height); const d=c.toDataURL("image/webp",.82); if(d.length<220000) return d; }
  throw new Error("Obrázek je moc velký."); }

/* ---- panel vpravo ---- */
const barva=(id,n,v,nast)=>`<div class="edr"><label for="${id}">${n}</label><span class="row"><input type="color" id="${id}" value="${v||"#ffffff"}">${nast?`<button class="btn s" data-bz="${id}">Původní</button>`:""}</span></div>`;
const cislo=(id,n,v,a,b,nast)=>`<div class="edr"><label for="${id}">${n}</label><span class="row"><input type="number" id="${id}" min="${a}" max="${b}" value="${v}">${nast?`<button class="btn s" data-cz="${id}">Původní</button>`:""}</span></div>`;
const vyber=(id,n,L,v)=>`<div class="edr"><label for="${id}">${n}</label><select id="${id}">${L.map(([a,b])=>`<option value="${a}" ${a===v?"selected":""}>${b}</option>`).join("")}</select></div>`;
const CHRANENE='#nav,#view,#nav [data-nav="nastaveni"],#moreBtn,[href="sprava/"],#modalCard,.hmain,.homegrid';
const smiSkryt=()=>rozsah!=="vsude" && !el.matches(CHRANENE) && !el.querySelector('#nav [data-nav="nastaveni"],[href="sprava/"]');
function presun(){ if(rozsah==="vsude"||!el.parentElement||el.matches("#fab,#nav,#view")) return null;
  const k=el.closest("[data-karta]"); if(k===el) return "karta"; if(el.matches(".hlblock")) return "home"; const p=el.parentElement; if(el.closest(RADKY)&&!el.matches(".link,.pcard")) return null;
  return [...p.children].filter(x=>w.getComputedStyle(x).position!=="absolute").length>1 && !p.matches("#shell") ? "deti" : null; }
function panel(){ const P=$("#edP"); if(!P||!w) return; const zp=$("#edZ"); if(zp) zp.disabled=!zpet.length; if(el&&!el.isConnected) el=null; P.innerHTML=(chyba?`<div class="upoz">${h(chyba)}</div>`:"")+(el? pPrvek() : pCelek()); (el? bPrvek : bCelek)(); }
function pPrvek(){
  const p=uprava()||{}, s=p.styl||{}, b=p[tmavy?"tm":"sv"]||{}, g=w.getComputedStyle(el), a=X().cesta(el,staticky), t=X().prosty(el), z=t? X().puvodniText(t) : "", lzeText=t&&!el.closest("[data-karta]")&&staticky(z), svg=el.matches("svg.ic"), img=el.tagName==="IMG", karta=el.closest("[data-karta]"), ks=karta&&(V().karty||[]).find(x=>x.id===karta.dataset.karta);
  const pr=[]; for(let x=el.parentElement;x&&!x.matches("#shell,#view,#modalCard")&&pr.length<5;x=x.parentElement) if(typ(x)!=="Část obrazovky"||x===el.parentElement) pr.unshift(x); panel.pr=pr;
  const roz=[["tady","Jen tady"],["stejne","Všechny řádky tady"],["vsude","Všude v aplikaci"]].filter(([r])=>r!=="stejne"||(a.c.length&&opakovani(el,a.c)>=0)).filter(([r])=>r!=="tady"||adresa(el,"tady")).filter(([r])=>r!=="vsude"||!karta);
  const fg=b.fg||hex(g.color), bg=podklad(el), kon=t&&fg&&bg? kontrast(fg,bg) : 9, m=presun();
  return `<div class="row" style="justify-content:space-between"><h2>${h(popis(el))}</h2><button class="btn s" id="edX">Zavřít</button></div>
  ${pr.length?`<p class="m edc">Leží v: ${pr.map((x,i)=>`<button data-pr="${i}">${h(popis(x))}</button>`).join(" › ")}</p>`:""}
  ${roz.length>1?`<fieldset class="edseg"><legend>Kde úprava platí</legend>${roz.map(([k,n])=>`<label><input type="radio" name="edroz" value="${k}" ${k===rozsah?"checked":""}>${n}</label>`).join("")}</fieldset>`:""}
  ${ks?`<div class="row edb"><button class="btn p" id="edKu">Upravit obsah karty</button><button class="btn d" id="edKs">Smazat kartu</button></div>`:""}
  ${lzeText?`<label for="edT">Text</label><input id="edT" value="${h(p.text?p.text.na:z)}">${p.text?`<p class="m">Původně: ${h(z)} <button class="btn s" id="edTz">Vrátit</button></p>`:""}`: t&&!karta?`<p class="m">Tenhle text se mění podle dat nebo výpočtu, proto nejde přepsat. Vzhled ano.</p>`:""}
  ${svg?`<label>Ikona</label><div class="edik">${Object.keys(w.ICONS).map(k=>`<button data-ik="${h(k)}" aria-label="Ikona ${h(k)}" aria-pressed="${p.ikona===k}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${w.ICONS[k]}</svg></button>`).join("")}</div>`:""}
  ${img&&!karta?`<div class="row edb"><button class="btn" id="edI">Nahradit obrázek</button>${p.img?`<button class="btn s" id="edIz">Původní obrázek</button>`:""}</div>`:""}
  <h3>Barvy ${tmavy?"(tmavý režim)":"(světlý režim)"}</h3>
  ${img?"":barva("bbg",svg?"Podklad":"Pozadí",b.bg||hex(g.backgroundColor)||bg,b.bg)+barva("bfg",svg?"Barva ikony":"Písmo",fg,b.fg)}${barva("bbc","Rámeček",b.bc||hex(g.borderTopColor),b.bc)}
  ${kon<(parseFloat(g.fontSize)>=20?3:4.5)?`<p class="chy">Text je proti pozadí špatně čitelný. Zvol tmavší nebo světlejší barvu.</p>`:""}
  <h3>Rámeček a tvar</h3>
  ${cislo("nbw","Tloušťka rámečku (px)",s.bw??Math.round(parseFloat(g.borderTopWidth)||0),0,20,s.bw!=null)}${vyber("sbs","Čára",[["","Původní"],["solid","Plná"],["dashed","Čárkovaná"],["dotted","Tečkovaná"],["double","Dvojitá"]],s.bs||"")}${cislo("nr","Zaoblení rohů (px)",s.r??Math.min(60,Math.round(parseFloat(g.borderTopLeftRadius)||0)),0,60,s.r!=null)}${vyber("sst","Stín",[["","Původní"],["zadny","Žádný"],["jemny","Jemný"],["vyrazny","Výrazný"]],s.st||"")}
  ${svg||img?`<h3>Velikost</h3>${cislo("nw","Šířka (px)",s.w??Math.round(el.getBoundingClientRect().width),10,1200,s.w!=null)}${cislo("nh","Výška (px)",s.h??Math.round(el.getBoundingClientRect().height),10,1200,s.h!=null)}`
   :`<h3>Písmo a mezery</h3>${cislo("nfs","Velikost písma (px)",s.fs??Math.round(parseFloat(g.fontSize)),9,60,s.fs!=null)}${vyber("sb","Tučné",[["","Původní"],["1","Ano"],["0","Ne"]],s.b==null?"":s.b?"1":"0")}${vyber("sff","Druh písma",PISMO,s.ff||"")}${vyber("sal","Zarovnání",[["","Původní"],["left","Vlevo"],["center","Na střed"],["right","Vpravo"]],s.al||"")}${cislo("npad","Vnitřní okraj (px)",s.pad??Math.round(parseFloat(g.paddingTop)||0),0,60,s.pad!=null)}
  <div class="row edb"><button class="btn" id="edF1">Obrázek na pozadí</button>${p.foto?`<button class="btn s" id="edF0">Odebrat obrázek z pozadí</button>`:""}</div>`}
  <h3>Umístění</h3><div class="row edb">${m?`<button class="btn" id="edN">Posunout ${svisle()?"nahoru":"doleva"}</button><button class="btn" id="edD">Posunout ${svisle()?"dolů":"doprava"}</button>`:""}${ks?"":p.skryt?`<button class="btn p" id="edS">Znovu ukázat</button>`:smiSkryt()?`<button class="btn d" id="edS">Odebrat z aplikace</button>`:""}</div>
  ${p.skryt?`<p class="m">Odebrané. V aplikaci to nikdo neuvidí, tady to zůstává poloprůhledné, abys to mohl vrátit.</p>`:!ks&&!smiSkryt()&&rozsah!=="vsude"?`<p class="m">Tuhle část nejde odebrat, aplikace by se bez ní nedala ovládat.</p>`:""}
  ${uprava()?`<p><button class="btn s" id="edV">Vrátit celý prvek do původního stavu</button></p>`:""}`; }
const svisle=()=>{ const p=el.parentElement, [a,b]=[...p.children]; if(!b) return true; const x=a.getBoundingClientRect(), y=b.getBoundingClientRect(); return Math.abs(x.top-y.top)>5; };
const na=(s,ev,f)=>{ const e=$(s); if(e) e[ev]=f; };
function bPrvek(){
  na("#edX","onclick",()=>vybrat(null)); document.querySelectorAll("[data-pr]").forEach(b=>b.onclick=()=>vybrat(panel.pr[+b.dataset.pr]));
  document.querySelectorAll("[name=edroz]").forEach(b=>b.onchange=()=>{ rozsah=b.value; panel(); });
  na("#edT","onchange",e=>{ const z=X().puvodniText(X().prosty(el)), v=e.target.value.replace(/\s+/g," ").trim(); if(!v) return C.toast("Text nemůže být prázdný. Když ho nechceš, odeber ho."); zmen(p=>{ if(v===z) delete p.text; else p.text={z,na:v}; }); if(v===z) nactiApp(); });
  na("#edTz","onclick",()=>{ zmen(p=>delete p.text); nactiApp(); });
  document.querySelectorAll("[data-ik]").forEach(b=>b.onclick=()=>zmen(p=>p.ikona=b.dataset.ik));
  na("#edI","onclick",()=>vyberObr(600,d=>zmen(p=>p.img=d))); na("#edIz","onclick",()=>{ zmen(p=>delete p.img); nactiApp(); });
  na("#edF1","onclick",()=>vyberObr(1000,d=>zmen(p=>p.foto=d))); na("#edF0","onclick",()=>zmen(p=>delete p.foto));
  const R=()=>tmavy?"tm":"sv"; [["bbg","bg"],["bfg","fg"],["bbc","bc"]].forEach(([i,f])=>na("#"+i,"onchange",e=>zmen(p=>{ cast(p,R(),f,e.target.value); if(f==="bc"&&!(p.styl&&p.styl.bw!=null)&&!parseFloat(w.getComputedStyle(el).borderTopWidth)) cast(p,"styl","bw",1); })));
  const B={bbg:"bg",bfg:"fg",bbc:"bc"}, N={nbw:"bw",nr:"r",nfs:"fs",npad:"pad",nw:"w",nh:"h"}, S={sbs:"bs",sst:"st",sff:"ff",sal:"al"};
  document.querySelectorAll("[data-bz]").forEach(b=>b.onclick=()=>zmen(p=>cast(p,R(),B[b.dataset.bz],""))); document.querySelectorAll("[data-cz]").forEach(b=>b.onclick=()=>zmen(p=>cast(p,"styl",N[b.dataset.cz],"")));
  Object.entries(N).forEach(([i,f])=>na("#"+i,"onchange",e=>{ const v=Math.round(+e.target.value), a=+e.target.min, b=+e.target.max; if(e.target.value===""||!Number.isFinite(v)) return panel(); zmen(p=>cast(p,"styl",f,Math.min(b,Math.max(a,v)))); }));
  Object.entries(S).forEach(([i,f])=>na("#"+i,"onchange",e=>zmen(p=>cast(p,"styl",f,e.target.value)))); na("#sb","onchange",e=>zmen(p=>cast(p,"styl","b",e.target.value===""?"":e.target.value==="1")));
  na("#edS","onclick",()=>zmen(p=>{ if(p.skryt) delete p.skryt; else p.skryt=true; })); na("#edN","onclick",()=>posun(-1)); na("#edD","onclick",()=>posun(1));
  na("#edV","onclick",()=>{ const k=klic(uprava()); zapis(v=>v.prvky=v.prvky.filter(p=>klic(p)!==k)); nactiApp(); });
  const ka=el.closest("[data-karta]"); if(ka){ const id=ka.dataset.karta; na("#edKu","onclick",()=>karta(id)); na("#edKs","onclick",()=>{ if(!confirm("Smazat tuhle kartu?")) return; zapis(v=>{ v.karty=v.karty.filter(x=>x.id!==id); v.prvky=(v.prvky||[]).filter(p=>!p.c.some(k=>k.s===`[data-karta="${id}"]`)); }); ka.remove(); vybrat(null); }); }
}
function posun(o){ const m=presun(), p=el.parentElement, r=X().trasa();
  if(m==="karta"){ const id=el.dataset.karta, D=[...p.children], i=D.indexOf(el), j=i+o; if(j<0||j>=D.length) return; const pred=D.filter(x=>x!==el)[j-1]; zapis(v=>{ v.karty.find(x=>x.id===id).za=pred? X().krok(pred,staticky) : ""; }); el.remove(); X().proved(); return vybrat(w.document.querySelector(`[data-karta="${id}"]`)); }
  if(m==="home"){ const kind=el.closest(".hside")?"side":"main", B=[...w.document.querySelectorAll(kind==="side"?".hside .hlblock":".hmain .hlblock")].map(x=>x.dataset.blk), id=el.dataset.blk, i=B.indexOf(id), j=i+o; if(j<0||j>=B.length) return; [B[i],B[j]]=[B[j],B[i]]; zapis(v=>{ v.home=v.home||{}; v.home[kind]=B; }); w.OBSAH.vzhled=kop(V()); w.APP.render(); return vybrat(w.document.querySelector(`.hlblock[data-blk="${id}"]`)); }
  const D=[...p.children].filter(x=>!x.dataset.karta), i=D.indexOf(el), j=i+o; if(j<0||j>=D.length) return; const K=D.map(x=>X().krok(x,staticky)); [K[i],K[j]]=[K[j],K[i]]; const a=X().cesta(p,staticky); if(!a) return;
  zapis(v=>{ v.poradi=v.poradi||[]; const q={r:a.k==="nav"?"*":r,k:a.k,c:a.c}; if(a.k==="modal") q.m=X().nadpis(w.document.querySelector("#modalCard")); const s=v.poradi.find(x=>klic(x)===klic(q)); if(s) s.po=K; else v.poradi.push(Object.assign(q,{n:popis(p),po:K})); }); vybrat(el); }

/* celek */
function pCelek(){ const c=V().celek||{}, b=c[tmavy?"tm":"sv"]||{}, g=w.getComputedStyle(w.document.documentElement), r=X().trasa(), sk=(V().prvky||[]).filter(p=>p.skryt);
  const tv=k=>{ const x=g.getPropertyValue("--"+k).trim(); return /^#[0-9a-f]{6}$/i.test(x)? x : /^#[0-9a-f]{3}$/i.test(x)? "#"+[...x.slice(1)].map(y=>y+y).join("") : /^rgb/.test(x)? hex(x)||"#dddddd" : "#ffffff"; };
  return `<p class="edhint">${upravuj?"Klikni vlevo na cokoliv, co chceš změnit: kartu, nadpis, tlačítko, ikonu, obrázek nebo položku menu.":"Teď se vlevo normálně prochází aplikace. Pro úpravy přepni na Upravovat."}</p>
  <div class="row edb"><button class="btn p" id="edKn">Přidat vlastní kartu sem (${h(nazevObr(r))})</button></div>
  <h3>Celá aplikace, ${tmavy?"tmavý":"světlý"} režim</h3>${CELEK.map(([k,n])=>barva("g"+k,n,b[k]||tv(k),b[k])).join("")}
  <h3>Tvar a písmo</h3>${cislo("gr","Zaoblení karet (px)",c.r??(parseInt(g.getPropertyValue("--r"))||18),0,40,c.r!=null)}${vyber("gp","Písmo aplikace",PISMO,c.pismo||"")}
  <h3>Název a logo</h3><label for="gn">Název v menu</label><input id="gn" maxlength="24" value="${h(c.nazev||"OVB Hub")}"><div class="row edb"><button class="btn" id="gl">Nahradit logo</button>${c.logo?`<button class="btn s" id="glz">Původní logo</button>`:""}</div>
  ${sk.length?`<h3>Odebrané části</h3>${sk.map(p=>`<div class="pol"><span class="t"><b>${h(p.n)}</b><span>${h(nazevObr(p.r))}</span></span><button class="btn s" data-sk="${h(klic(p))}">Vrátit</button></div>`).join("")}`:""}`; }
function bCelek(){ const R=tmavy?"tm":"sv", cz=(fn)=>{ if(zapis(v=>{ v.celek=v.celek||{}; fn(v.celek); })) panel(); };
  CELEK.forEach(([k])=>na("#g"+k,"onchange",e=>cz(c=>cast(c,R,k,e.target.value)))); document.querySelectorAll("[data-bz]").forEach(b=>b.onclick=()=>cz(c=>cast(c,R,b.dataset.bz.slice(1),"")));
  na("#gr","onchange",e=>{ const v=+e.target.value; if(Number.isFinite(v)) cz(c=>c.r=Math.min(40,Math.max(0,Math.round(v)))); }); document.querySelectorAll("[data-cz]").forEach(b=>b.onclick=()=>cz(c=>delete c.r));
  na("#gp","onchange",e=>cz(c=>c.pismo=e.target.value)); na("#gn","onchange",e=>{ const v=e.target.value.trim(); cz(c=>c.nazev=v==="OVB Hub"?"":v); if(!v||v==="OVB Hub") nactiApp(); });
  na("#gl","onclick",()=>vyberObr(192,d=>cz(c=>c.logo=d))); na("#glz","onclick",()=>{ cz(c=>delete c.logo); nactiApp(); }); na("#edKn","onclick",()=>karta(null));
  document.querySelectorAll("[data-sk]").forEach(b=>b.onclick=()=>{ zapis(v=>{ const p=v.prvky.find(p=>klic(p)===b.dataset.sk); if(p) delete p.skryt; }); panel(); }); }

/* vlastní karta */
function karta(id){ const k=id? kop(V().karty.find(x=>x.id===id)) : {id:"k"+Date.now().toString(36), r:X().trasa(), za:"", nadpis:"", text:"", img:"", odkaz:"", tlac:""}, d=document.createElement("dialog"), vn=/^#\//.test(k.odkaz||"");
  d.innerHTML=`<h1>${id?"Upravit":"Přidat"} kartu</h1><p class="m">Karta bude na obrazovce ${h(nazevObr(k.r))}. Text i obrázek jsou na internetu veřejné, nedávej sem jména klientů ani interní informace OVB.</p>
  <label for="kn">Nadpis</label><input id="kn" value="${h(k.nadpis)}"><label for="kt">Text</label><textarea id="kt" rows="4">${h(k.text)}</textarea>
  <label>Obrázek</label><div class="row"><img id="ki" alt="" style="max-height:90px;border-radius:8px" ${k.img?`src="${k.img}"`:"hidden"}><button class="btn s" id="kv">Vybrat obrázek</button><button class="btn s" id="ko" ${k.img?"":"hidden"}>Odebrat</button></div>
  <label for="kk">Tlačítko otevře</label><select id="kk"><option value="">Nic, karta je bez tlačítka</option><option value="web" ${k.odkaz&&!vn?"selected":""}>Web, e-mail nebo telefon</option>${OBRAZOVKY.filter(x=>x[0]!=="osoba").map(([r,n])=>`<option value="#/${r==="home"?"":r}" ${k.odkaz===("#/"+(r==="home"?"":r))?"selected":""}>Obrazovku ${n}</option>`).join("")}</select>
  <div id="kw"><label for="ku">Adresa</label><input id="ku" placeholder="https://…, mailto:… nebo tel:…" value="${h(vn?"":k.odkaz)}"></div><div id="kb"><label for="kl">Text tlačítka</label><input id="kl" value="${h(k.tlac)}" placeholder="Otevřít"></div>
  <p class="chy" role="alert" id="ke"></p><div class="row e"><button class="btn" id="kz">Zrušit</button><button class="btn p" id="ku1">${id?"Uložit kartu":"Přidat kartu"}</button></div>`;
  document.body.append(d); d.showModal(); d.onclose=()=>d.remove(); const E=s=>d.querySelector(s), uk=()=>{ E("#kw").hidden=E("#kk").value!=="web"; E("#kb").hidden=!E("#kk").value; }; uk(); E("#kk").onchange=uk;
  E("#kv").onclick=()=>vyberObr(1000,x=>{ k.img=x; E("#ki").src=x; E("#ki").hidden=E("#ko").hidden=false; }); E("#ko").onclick=()=>{ k.img=""; E("#ki").hidden=E("#ko").hidden=true; }; E("#kz").onclick=()=>d.close();
  E("#ku1").onclick=()=>{ k.nadpis=E("#kn").value.trim(); k.text=E("#kt").value.trim(); const o=E("#kk").value; k.odkaz=o==="web"? E("#ku").value.trim() : o; if(o==="web"&&/^www\./i.test(k.odkaz)) k.odkaz="https://"+k.odkaz; k.tlac=o? E("#kl").value.trim() : "";
    if(!k.nadpis&&!k.text&&!k.img) return E("#ke").textContent="Vyplň aspoň nadpis, text nebo obrázek."; if(o==="web"&&!X().ODKAZ.test(k.odkaz)) return E("#ke").textContent="Adresa musí začínat https://, mailto: nebo tel:";
    if(!zapis(v=>{ v.karty=v.karty||[]; const i=v.karty.findIndex(x=>x.id===k.id); if(i<0) v.karty.push(k); else v.karty[i]=k; })) return E("#ke").textContent=chyba; d.close(); const e=w.document.querySelector(`[data-karta="${k.id}"]`); vybrat(e); if(e) e.scrollIntoView({block:"center"}); }; }

/* ---- kostra ---- */
const html=()=>`<h1>Vzhled a karty</h1><div class="edl"><div class="edn row"><span class="edseg"><label><input type="radio" name="edm" value="1" ${upravuj?"checked":""}>Upravovat</label><label><input type="radio" name="edm" value="" ${upravuj?"":"checked"}>Procházet</label></span>
  <select id="edO" aria-label="Obrazovka" style="width:auto">${OBRAZOVKY.map(([r,n])=>`<option value="${r}">${n}</option>`).join("")}</select><button class="btn s" id="edZ" disabled>Zpět</button>
  <button class="btn s" id="edW" aria-pressed="${sirka==="mob"}">${sirka==="pc"?"Ukázat jako mobil":"Ukázat jako počítač"}</button><button class="btn s" id="edM">${tmavy?"Světlý režim":"Tmavý režim"}</button></div>
  <div class="edr2" id="edR"><iframe id="edF" title="Aplikace se smyšlenými daty"></iframe></div><aside class="edp card" id="edP" aria-live="off"><p class="m">Spouštím aplikaci se smyšlenými daty…</p></aside></div>`;
function bind(c){ C=c; w=null; document.body.classList.add("edit"); velikost(); nactiApp(bind.kam||"#/");
  document.querySelectorAll("[name=edm]").forEach(b=>b.onchange=()=>{ upravuj=!!b.value; if(w&&w.VZHLED){ rezim(); if(!upravuj) vybrat(null); else panel(); } });
  $("#edO").onchange=e=>{ let r=e.target.value; if(!w||!w.STORE) return; if(r==="osoba") r+="/"+w.STORE.people()[0].id; w.APP.close(); w.location.hash="#/"+(r==="home"?"":r); };
  $("#edZ").onclick=()=>{ if(!zpet.length) return; C.set(zpet.pop()); nactiApp(); };
  $("#edW").onclick=()=>{ sirka=sirka==="pc"?"mob":"pc"; $("#edW").textContent=sirka==="pc"?"Ukázat jako mobil":"Ukázat jako počítač"; velikost(); setTimeout(()=>{ if(w&&w.APP) w.APP.render(); vybrat(null); },50); };
  $("#edM").onclick=()=>{ tmavy=!tmavy; $("#edM").textContent=tmavy?"Světlý režim":"Tmavý režim"; if(w) w.document.documentElement.dataset.theme=tmavy?"dark":"light"; setTimeout(panel,250); }; }
function konec(){ document.body.classList.remove("edit"); try{ if(w) bind.kam=/^#\/osoba/.test(w.location.hash)?"#/":w.location.hash; }catch(e){} w=null; el=null; }
addEventListener("resize",velikost);

/* ---- rozdíly pro obrazovku Zkontrolovat a vydat ---- */
const STYL={bw:"tloušťka rámečku",bs:"čára rámečku",r:"zaoblení",st:"stín",fs:"velikost písma",b:"tučné",i:"kurzíva",ff:"druh písma",al:"zarovnání",pad:"vnitřní okraj",w:"šířka",h:"výška",op:"průhlednost"}, BAR={bg:"pozadí",fg:"písmo",bc:"rámeček"};
const slovo=v=>({solid:"plná",dashed:"čárkovaná",dotted:"tečkovaná",double:"dvojitá",zadny:"žádný",jemny:"jemný",vyrazny:"výrazný",left:"vlevo",center:"na střed",right:"vpravo",true:"ano",false:"ne"}[v]||(typeof v==="number"?v+" px":v));
const slova=p=>!p?"":[p.skryt&&"odebráno z aplikace",p.text&&`text „${p.text.na}“`,p.ikona&&"jiná ikona",p.img&&"vlastní obrázek",p.foto&&"obrázek na pozadí",...Object.entries(p.styl||{}).map(([k,v])=>`${STYL[k]}: ${slovo(v)}`),...["sv","tm"].flatMap(r=>Object.entries(p[r]||{}).map(([k,v])=>`${BAR[k]}${r==="tm"?" v tmavém režimu":""}: ${v}`))].filter(Boolean).join("\n");
function zmeny(a,b){ const L=[], j=x=>x==null?"":json(x), vloz=(k,x)=>{ if(x==null) delete b[k]; else b[k]=kop(x); };
  const ca=a.celek||{}, cb=b.celek||{}; ["sv","tm"].forEach(r=>CELEK.forEach(([k,n])=>{ const x=(ca[r]||{})[k], y=(cb[r]||{})[k]; if(x!==y) L.push({n:`Celá aplikace: ${n}${r==="tm"?" (tmavý režim)":""}`,pred:x||"původní",po:y||"původní",zpet:()=>{ b.celek=b.celek||{}; cast(b.celek,r,k,x); uklid(b); }}); }));
  [["r","Zaoblení karet",v=>v==null?"původní":v+" px"],["pismo","Písmo aplikace",v=>(PISMO.find(x=>x[0]===(v||""))||["",""])[1]],["nazev","Název v menu",v=>v||"OVB Hub"],["logo","Logo",v=>v?"vlastní":"původní"]].forEach(([k,n,f])=>{ if(j(ca[k])!==j(cb[k])) L.push({n:"Celá aplikace: "+n,pred:f(ca[k]),po:f(cb[k]),zpet:()=>{ b.celek=b.celek||{}; if(ca[k]==null) delete b.celek[k]; else b.celek[k]=ca[k]; uklid(b); }}); });
  const seznam=(k,id,n,popis)=>{ const A=new Map((a[k]||[]).map(x=>[id(x),x])), B=new Map((b[k]||[]).map(x=>[id(x),x])); new Set([...A.keys(),...B.keys()]).forEach(i=>{ const x=A.get(i), y=B.get(i); if(j(x)===j(y)) return; L.push({n:n(y||x),nove:k==="karty"&&!x,smaz:k==="karty"&&!y,pred:x?popis(x):"",po:y?popis(y):k==="karty"?"":"původní vzhled",zpet:()=>{ b[k]=(b[k]||[]).filter(z=>id(z)!==i); if(x) b[k].push(kop(x)); uklid(b); }}); }); };
  seznam("prvky",klic,p=>`${p.n} (${p.vsude?"všude v aplikaci":p.k==="nav"?"menu":nazevObr(p.r)})`,slova);
  seznam("karty",x=>x.id,x=>`Vlastní karta (${nazevObr(x.r)}): ${x.nadpis||"bez nadpisu"}`,x=>[x.text,x.img&&"s obrázkem",x.odkaz&&`tlačítko „${x.tlac||"Otevřít"}“: ${x.odkaz}`].filter(Boolean).join("\n"));
  seznam("poradi",klic,p=>`Pořadí: ${p.n} (${p.k==="nav"?"menu":nazevObr(p.r)})`,()=>"vlastní pořadí");
  if(j(a.home)!==j(b.home)) L.push({n:"Pořadí bloků na Přehledu",pred:a.home?"předchozí pořadí":"původní pořadí",po:"nové pořadí (kdo si Přehled uspořádal sám, tomu zůstane jeho)",zpet:()=>vloz("home",a.home)});
  return L; }
window.EDITOR={html,bind,konec,zmeny,klic,vycisti:()=>{ zpet=[]; }};
})();
