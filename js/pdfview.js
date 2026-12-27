/* Náhled PDF před tiskem: ukáže hotový dokument na listech A4 přímo v aplikaci.
   Tiskne se vždy původní dokument, náhled je jen jeho kopie rozložená na listy.
   Místa zlomu u vícestránkových seznamů počítá náhled sám, prohlížeč je může při tisku o řádek posunout. */
(function(){
const h=D.esc, GREY="#c9ced6", MM=96/25.4, GAP=8;
const px=mm=>mm*MM;
/* Rozdělí obsah prvku root na listy. top = horní okraj, bottom = dolní okraj (mm). Vrací počet listů. */
function paginate(d, root, top, bottom){
  const w=d.defaultView, H=px(297), area=H-px(top)-px(bottom), jump=px(bottom+GAP+top), y0=root.getBoundingClientRect().top;
  const R=el=>el.getBoundingClientRect(), cs=el=>w.getComputedStyle(el), strips=[], short=[]; let start=y0+px(top), pages=1, natural=false;
  const fill=y=>{ if(natural && y-start<=px(SHORT)) short.push(pages); }; // strana, na kterou přeteklo jen pár řádků
  const firstInRow=el=>{ if(cs(el.parentNode).display!=="grid") return el; let x=el; while(x.previousElementSibling && Math.abs(R(x.previousElementSibling).top-R(el).top)<2) x=x.previousElementSibling; return x; };
  const push=el=>{ // posune prvek na další list i s nadpisem, který k němu patří
    for(;;){ el=firstInRow(el); const p=el.previousElementSibling;
      if(p && !p.dataset.gap && cs(p).breakAfter==="avoid" && R(p).top>start+1){ el=p; continue; }
      if(!p && el.parentNode!==root && !(el.parentNode.tagName==="TBODY" && el.parentNode.previousElementSibling) && R(el.parentNode).top>start+1){ el=el.parentNode; continue; }
      break; }
    const next=start+area+jump, row=el.tagName==="TR", s=d.createElement(row?"tr":"div"); s.dataset.gap="1"; const box=row? s.appendChild(d.createElement("td")) : s;
    if(row){ box.colSpan=20; } else s.style.gridColumn="1/-1";
    box.style.cssText+=";padding:0;margin:0;border:0;background:none;height:0"; el.before(s);
    for(let i=0;i<3;i++){ const diff=next-R(el).top; if(Math.abs(diff)<.5) break; box.style.height=Math.max(0,(parseFloat(box.style.height)||0)+diff)+"px"; }
    strips.push(start+area+px(bottom)); start=next; pages++; };
  const walk=el=>{ [...el.children].forEach(c=>{ if(c.dataset.gap || ["STYLE","SCRIPT","LINK"].includes(c.tagName)) return; const st=cs(c); if(st.display==="none"||st.position==="absolute") return;
    if(st.breakBefore==="page" && c.previousElementSibling && R(c).top>start+1){ fill(R(c).top); push(c); natural=false; }
    if(R(c).bottom<=start+area+1) return;
    const solid=c.tagName==="TR"||!c.children.length||st.display==="flex"||st.display==="inline"||(st.breakInside.startsWith("avoid")&&R(c).height<=area);
    if(solid || R(c).top>=start+area){ if(R(c).top>start+1){ push(c); natural=true; } if(R(c).height>area && !solid) walk(c); } else walk(c); }); };
  walk(root); fill(Math.max(0,...[...root.children].filter(c=>!["STYLE","SCRIPT","LINK"].includes(c.tagName) && cs(c).position!=="absolute").map(c=>R(c).bottom)));
  root._short=short.length;
  root.style.minHeight=(pages*297+(pages-1)*GAP)+"mm";
  strips.forEach(y=>{ const s=d.createElement("div"); s.dataset.gap="1"; s.style.cssText=`position:absolute;left:-2px;right:-2px;top:${y-y0}px;height:${px(GAP)}px;background:${GREY};z-index:5`; root.appendChild(s); });
  return pages;
}
/* Když na další stranu přeteče jen pár řádků (asi pět), dokument se o kousek zmenší, aby se vešly na tu předchozí.
   Volá se pro náhled i těsně před tiskem, takže obojí vyjde stejně. */
const SHORT=38, STEPS=[1,.98,.96,.94,.92,.9,.88,.86];
function tighten(d, root, top, bottom, set){
  const measure=()=>{ const n=paginate(d,root,top,bottom), s=root._short; root.querySelectorAll("[data-gap]").forEach(e=>e.remove()); root.style.minHeight=""; return {n,s}; };
  let best=null; for(const z of STEPS){ set(z); const m=measure(); if(!best || m.s<best.s) best={z,s:m.s,n:m.n}; if(!m.s) break; }
  set(best.z); return best.z;
}
const margins=d=>(/@page\s*{[^}]*margin:\s*([\d.]+)mm\s+([\d.]+)mm\s+([\d.]+)mm/.exec([...d.querySelectorAll("style")].map(s=>s.textContent).join("\n"))||[0,12,12,14]).slice(1).map(Number);
const sheet=(d,[t,r,b])=>`;position:relative;width:210mm;margin:8mm auto;padding:${t}mm ${r}mm ${b}mm;background:#fff`;
function fitBody(d){ // dokument bez pevných listů (Podklady k návrhu)
  const m=margins(d), old=d.body.style.cssText, st=d.head.appendChild(d.createElement("style"));
  d.body.style.cssText+=sheet(d,m); tighten(d,d.body,m[0],m[2],z=>{ st.textContent=z===1?"":`body>*{zoom:${z}}`; }); d.body.style.cssText=old; }
function fitFlow(d){ d.querySelectorAll(".page.flow").forEach(p=>{ const pin=p.querySelector(".pin"); if(pin) tighten(d,p,14,22,z=>{ pin.style.zoom=z===1?"":z; }); }); }
function layout(d, prep){
  d.documentElement.style.background=GREY; let n=0;
  const sheets=[...d.querySelectorAll(".page")];
  if(sheets.length){ if(prep) prep(d); // dokument složený z listů (kalkulačky)
    [...d.querySelectorAll(".page")].forEach(p=>{ n+= p.classList.contains("flow")? paginate(d,p,14,22) : 1; }); return n; }
  const m=margins(d); fitBody(d); d.body.style.cssText+=sheet(d,m);
  return paginate(d, d.body, m[0], m[2]);
}
/* o: {title, prep(doc), print()} */
function open(html, o){
  APP.modal(`<div class="row between pvhead"><h2 style="margin:0">${h(o.title||"Náhled PDF")} <span class="small muted" id="pvN"></span></h2>
    <span class="row" style="gap:6px"><button class="btn small" id="pvM" aria-label="Zmenšit">−</button><button class="btn small" id="pvP" aria-label="Zvětšit">+</button><button class="btn primary" id="pvPrint">${ic("download")} Uložit jako PDF</button><button class="btn" id="pvX">Zavřít</button></span></div>
    <iframe id="pvFrame" class="pvframe" title="Náhled PDF"></iframe>`, c=>{
    c.closest(".modal").classList.add("wide");
    const f=c.querySelector("#pvFrame"); let k=1, fit=1;
    const zoom=()=>{ const d=f.contentDocument; if(d) d.documentElement.style.zoom=fit*k; };
    f.onload=async()=>{ const d=f.contentDocument; if(!d||!d.body) return;
      if(d.fonts) await Promise.race([d.fonts.ready,new Promise(r=>setTimeout(r,2000))]);
      if(!f.isConnected) return;
      const n=layout(d,o.prep); c.querySelector("#pvN").textContent=n+(n===1?" strana":n<5?" strany":" stran");
      fit=Math.min(1,(f.clientWidth-20)/px(212)); zoom(); };
    f.srcdoc=html;
    c.querySelector("#pvM").onclick=()=>{ k=Math.max(.5,k/1.25); zoom(); };
    c.querySelector("#pvP").onclick=()=>{ k=Math.min(4,k*1.25); zoom(); };
    c.querySelector("#pvX").onclick=()=>APP.close();
    c.querySelector("#pvPrint").onclick=()=>{ if(noPrint()) return; o.print(); };
  });
}
// Ukázka se smyšlenými daty běží v okně, kde prohlížeč tisk nepovolí
function noPrint(){ if(!window.PREVIEW) return false; APP.toast("V ukázce tisk nejde. V aplikaci se tady otevře okno tisku."); return true; }
window.PDFV={open, layout, fitBody, fitFlow, noPrint};
})();
