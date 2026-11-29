/* Myšlenková mapa: větve = kategorie (odkud lidi znáš), listy = kontakty v databázi.
   Nové jméno napsané do větve se rovnou založí jako kontakt s touto kategorií. */
(function(){
const h=D.esc, S=()=>STORE.settings();
const NONE="__none";
let focus=null; // vybraná větev (kategorie) nebo null = celá mapa
// Nápovědy, koho si vybavit
const JOG={
  _:["Kdo ti blahopřál k narozeninám?","Koho máš v telefonu a dlouho jsi mu nevolal?","Kdo je na tvých fotkách z posledního roku?","Kdo se nedávno stěhoval, vzal se, má dítě nebo novou práci?","S kým chodíš sportovat?","Kdo ti dělá servis auta, stříhá vlasy, opravuje věci?","Sousedé, spolubydlící, pronajímatel","Kamarádi z brigád a dovolených"],
  "škola":["Spolužáci ze základky a z gymplu","Lidé z projektů a skupinových prací","Učitelé a vedoucí kroužků"],
  "čvut":["Spolužáci z ročníku a z cvičení","Lidé z ateliéru, projektů a ze stáže","Starší studenti, kteří už pracují"],
  "kolej":["Spolubydlící a sousedé na patře","Lidé z kolejních akcí a sportu"],
  "rodina":["Sourozenci, bratranci, sestřenice a jejich partneři","Tety, strýcové, kmotři","Rodiče kamarádů"],
  "práce":["Kolegové ze současné i minulé práce","Šéfové a lidé z jiných oddělení","Zákazníci a dodavatelé"],
  "přátelé":["Kamarádi z dětství","Partneři kamarádů","Lidé ze svateb, oslav a výletů"],
  "doporučení":["Koho ti doporučili klienti?","Komu jsi slíbil, že se ozveš?"],
  "klient":["Kteří klienti jsou spokojení a mohli by doporučit?"]
};
const jog=cat=>JOG[D.norm(cat)]||[];
function cats(){
  const list=S().categories.slice();
  STORE.people().forEach(p=>{ if(p.category && !list.includes(p.category)) list.push(p.category); });
  return list;
}
const inCat=(cat)=>STORE.people().filter(p=> cat===NONE? !p.category : p.category===cat);
// Stav člověka pro barvu: nový (jen Kontakt), rozpracovaný, hotový (klient/spolupracovník)
function stateOf(p){
  const ids=r=>S().pipelines[r].stages.map(s=>s.id);
  let best=-1, done=false;
  ["klient","nabor"].forEach(r=>{ if(!p.roles[r]) return; const a=ids(r), i=a.indexOf(p.roles[r].stage); if(i>best) best=i; if(i===a.length-1) done=true; });
  return done? "done" : best>0? "prog" : "new";
}

const mob=()=>window.innerWidth<640;
// Mobil: větve ve dvou sloupcích vlevo a vpravo od středu – nic se nepřekrývá
function twoCols(items,W,H){ const half=Math.ceil(items.length/2), gap=(H-40)/Math.max(half,1);
  return items.map((v,i)=>{ const right=i<half, k=right? i : i-half, cnt=right? half : items.length-half, g=(H-40)/Math.max(cnt,1);
    return {v, x: right? W-80 : 80, y: 20+g*(k+0.5)}; }); }
function overviewSvg(){
  const cs=cats(), all=cs.concat([NONE]), n=all.length, M=mob();
  // Na mobilu vysoká elipsa (čitelné písmo), na počítači široká
  const W=M?440:900, H=M?Math.max(420,Math.ceil(n/2)*58+40):620, cx=W/2, cy=H/2, rx=M?150:Math.min(330,120+n*15), ry=M?H/2-50:Math.min(250,90+n*12);
  const nodes=M? twoCols(all,W,H).map(o=>Object.assign(o,{c:o.v,k:inCat(o.v).length}))
    : all.map((c,i)=>{ const a=-Math.PI/2+i*2*Math.PI/n; return {c, x:cx+rx*Math.cos(a), y:cy+ry*Math.sin(a), k:inCat(c).length}; });
  return `<svg class="mm" viewBox="0 0 ${W} ${H}" role="img" aria-label="Myšlenková mapa kategorií">
    ${nodes.map(o=>`<line x1="${cx}" y1="${cy}" x2="${o.x}" y2="${o.y}" class="mm-l"/>`).join("")}
    <g class="mm-c"><circle cx="${cx}" cy="${cy}" r="56"/><text x="${cx}" y="${cy+6}" text-anchor="middle">Já</text></g>
    ${nodes.map(o=>{ const lab=o.c===NONE?"Bez kategorie":o.c, w=Math.min(M?150:999, Math.max(M?84:96, lab.length*9+40));
      return `<g class="mm-n ${o.k?"":"empty"}" data-mmf="${h(o.c)}" tabindex="0"><rect x="${o.x-w/2}" y="${o.y-24}" width="${w}" height="48" rx="24"/>
      <text x="${o.x}" y="${o.y+5}" text-anchor="middle">${h(lab)}</text><circle cx="${o.x+w/2-6}" cy="${o.y-20}" r="14" class="mm-b"/><text x="${o.x+w/2-6}" y="${o.y-15}" text-anchor="middle" class="mm-bt">${o.k}</text></g>`; }).join("")}
  </svg>`;
}
function branchSvg(cat){
  const ps=inCat(cat).sort((a,b)=>stateOf(a).localeCompare(stateOf(b))||D.fullName(a).localeCompare(D.fullName(b),"cs"));
  const lab=cat===NONE?"Bez kategorie":cat, n=Math.max(ps.length,1), M=mob(), W=M?440:900, cx=W/2;
  const rx=M?140:Math.min(390,190+n*7), ry=M?Math.ceil(n/2)*26+40:Math.min(270,120+n*5), H=2*ry+110, cy=H/2;
  const nodes=M? twoCols(ps,W,H).map(o=>Object.assign(o,{p:o.v}))
    : ps.map((p,i)=>{ const a=-Math.PI/2+i*2*Math.PI/n; const ring= n>18 && i%2 ? 0.7 : 1; return {p, x:cx+rx*ring*Math.cos(a), y:cy+ry*ring*Math.sin(a)}; });
  return `<svg class="mm" viewBox="0 0 ${W} ${H}" role="img" aria-label="Větev ${h(lab)}">
    ${nodes.map(o=>`<line x1="${cx}" y1="${cy}" x2="${o.x}" y2="${o.y}" class="mm-l"/>`).join("")}
    <g class="mm-c"><rect x="${cx-(M?70:90)}" y="${cy-28}" width="${M?140:180}" height="56" rx="28"/><text x="${cx}" y="${cy+6}" text-anchor="middle">${h(lab)}</text></g>
    ${nodes.map(o=>{ const nm=D.fullName(o.p), w=Math.min(M?150:999, Math.max(70, Math.min(nm.length,18)*8.2+24)); const nm2= M&&nm.length>16? nm.slice(0,15)+"…" : nm;
      return `<a href="#/osoba/${o.p.id}"><g class="mm-p ${stateOf(o.p)}"><rect x="${o.x-w/2}" y="${o.y-17}" width="${w}" height="34" rx="17"/><text x="${o.x}" y="${o.y+5}" text-anchor="middle">${h(M? nm2 : nm.length>18?nm.slice(0,17)+"…":nm)}</text></g></a>`; }).join("")}
    ${ps.length?"":`<text x="${cx}" y="${cy+70}" text-anchor="middle" class="mm-hint">Zatím tu nikdo není – připiš jména níže</text>`}
  </svg>`;
}

function view(){
  const tabs=`<div class="tabs"><a href="#/lide"><button>Seznam</button></a><a href="#/mapa"><button class="on">Myšlenková mapa</button></a></div>`;
  if(focus===null){
    return `<h1>Lidé</h1>${tabs}
    <p class="small muted">Větve jsou kategorie, odkud lidi znáš. Číslo = kolik kontaktů v ní máš. Klikni na větev, zobrazí se lidé v ní a můžeš rovnou připisovat další jména.</p>
    <section class="card mmwrap">${overviewSvg()}</section>
    <section class="card" style="margin-top:14px"><h2>Nová větev</h2><div class="row"><input id="mmNewCat" class="grow" placeholder="např. Fotbal, Brigáda v kavárně, Sousedé"><button class="btn" id="mmAddCat">+ Přidat větev</button></div></section>
    <section class="card" style="margin-top:14px"><h2>Na koho si vzpomenout</h2><ul class="small">${JOG._.map(x=>`<li>${h(x)}</li>`).join("")}</ul></section>`;
  }
  const lab=focus===NONE?"Bez kategorie":focus, ps=inCat(focus), j=jog(focus);
  const leg=`<div class="row small mm-leg"><span><i class="new"></i> zatím jen kontakt</span><span><i class="prog"></i> rozpracovaný</span><span><i class="done"></i> klient / spolupracovník</span></div>`;
  return `<h1>Lidé</h1>${tabs}
  <div class="row" style="margin-bottom:10px"><button class="btn small" id="mmBack">← Celá mapa</button><b>${h(lab)}</b><span class="muted small">${ps.length} lidí</span></div>
  <section class="card mmwrap">${branchSvg(focus)}${leg}</section>
  <section class="card" style="margin-top:14px"><h2>Připsat do větve „${h(lab)}“</h2>
    <p class="small muted">Napiš jméno (a klidně telefon) a Enter. Kontakt se založí v databázi s kategorií „${h(lab)}“ ve fázi Kontakt. Víc jmen najednou: každé na nový řádek.</p>
    <textarea id="mmNames" rows="3" placeholder="Jan Novák 777 123 456&#10;Petra Malá"></textarea>
    <div class="row" style="margin-top:8px"><button class="btn primary" id="mmAdd">+ Přidat do mapy</button></div>
    ${j.length?`<h3>Na koho si vzpomenout</h3><ul class="small">${j.map(x=>`<li>${h(x)}</li>`).join("")}</ul>`:""}</section>
  <section class="card" style="margin-top:14px"><h2>Lidé ve větvi</h2><div class="list">${ps.map(p=>`<div class="item"><a href="#/osoba/${p.id}" class="t" style="color:inherit;text-decoration:none"><b>${h(D.fullName(p))}</b><span class="small muted">${h(p.phone||"")}</span></a>
    <select data-mmmove="${p.id}" style="max-width:170px"><option value="">Přesunout do…</option>${cats().filter(c=>c!==focus).map(c=>`<option>${h(c)}</option>`).join("")}${focus!==NONE?`<option value="${NONE}">Bez kategorie</option>`:""}</select></div>`).join("")||`<p class="muted">Nikdo.</p>`}</div></section>`;
}
// "Jan Novák 777 123 456" → {firstName, lastName, phone}
function parseLine(l){
  const m=l.match(/(\+?\d[\d\s]{7,}\d)\s*$/); const phone=m? m[1].replace(/\s+/g," ").trim() : "";
  const name=(m? l.slice(0,m.index) : l).trim().split(/\s+/);
  return {firstName:name.shift()||"", lastName:name.join(" "), phone};
}
function bind(){
  document.querySelectorAll("[data-mmf]").forEach(g=>{ const go=()=>{ focus=g.dataset.mmf; APP.render(); window.scrollTo(0,0); }; g.onclick=go; g.onkeydown=e=>{ if(e.key==="Enter") go(); }; });
  const bk=document.getElementById("mmBack"); if(bk) bk.onclick=()=>{ focus=null; APP.render(); };
  const ac=document.getElementById("mmAddCat"); if(ac) ac.onclick=()=>{ const v=document.getElementById("mmNewCat").value.trim(); if(!v) return;
    if(!S().categories.some(c=>D.norm(c)===D.norm(v))){ S().categories.push(v); STORE.settingsChanged(); } focus=S().categories.find(c=>D.norm(c)===D.norm(v)); APP.render(); };
  const ta=document.getElementById("mmNames");
  const add=()=>{ const lines=ta.value.split(/\n/).map(x=>x.trim()).filter(Boolean); if(!lines.length) return; let n=0, dup=[];
    lines.forEach(l=>{ const d=parseLine(l); if(!d.firstName && !d.phone) return;
      const ex=IMP.findMatch(STORE.people(), d); if(ex){ dup.push(D.fullName(ex)); return; }
      const S0=S(); STORE.addPerson(Object.assign(d,{category: focus===NONE?"":focus, roles:{klient:{stage:S0.pipelines.klient.stages[0].id}, nabor:{stage:S0.pipelines.nabor.stages[0].id}}})); n++; });
    ta.value=""; APP.render(); APP.toast(`Přidáno ${n}${dup.length?` · už existuje: ${dup.join(", ")}`:""}`); };
  const ab=document.getElementById("mmAdd"); if(ab) ab.onclick=add;
  if(ta) ta.onkeydown=e=>{ if(e.key==="Enter" && !e.shiftKey && !ta.value.includes("\n")){ e.preventDefault(); add(); } };
  document.querySelectorAll("[data-mmmove]").forEach(s=>s.onchange=()=>{ if(!s.value) return; const p=STORE.person(s.dataset.mmmove); p.category= s.value===NONE? "" : s.value; STORE.touch(p); APP.render(); });
}
window.MAPA={view, bind, parseLine};
})();
