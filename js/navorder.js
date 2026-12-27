/* Vlastní pořadí karet v postranním panelu (settings.navOrder). Na mobilu jsou první čtyři dole v liště, zbytek pod Více.
   Nová karta aplikace se zařadí za svou výchozí sousedku. */
(function(){
const nav=()=>document.getElementById("nav"), BAR=4;
let ALL=null; // výchozí pořadí podle index.html
const all=()=>ALL||(ALL=[...nav().querySelectorAll("a[data-nav]")].filter(a=>a.id!=="moreBtn").map(a=>({id:a.dataset.nav, el:a, name:a.lastElementChild.textContent, icon:a.querySelector(".ni").dataset.ic})));
function order(){ const ids=all().map(x=>x.id), o=[...new Set(STORE.settings().navOrder||[])].filter(x=>ids.includes(x));
  ids.forEach((x,i)=>{ if(o.includes(x)) return; const p=ids.slice(0,i).reverse().find(y=>o.includes(y)); o.splice(p? o.indexOf(p)+1 : 0,0,x); }); return o; }
const item=id=>all().find(x=>x.id===id);
function apply(){ const o=order(), more=document.getElementById("moreBtn");
  if([...nav().querySelectorAll("a[data-nav]")].filter(a=>a!==more).map(a=>a.dataset.nav).join()!==o.join()) o.forEach(id=>nav().insertBefore(item(id).el,more));
  o.forEach((id,i)=>item(id).el.classList.toggle("m-hide",i>=BAR)); }
const rest=()=>order().slice(BAR);
function save(o){ const s=STORE.settings(); if(o) s.navOrder=o; else delete s.navOrder; STORE.settingsChanged(); apply(); APP.render(); }
const rows=()=>order().map((id,i,o)=>{ const x=item(id); return `<div class="norow" data-nid="${id}"><span class="nogrip" aria-hidden="true">${ic("grip")}</span><span class="ni">${ic(x.icon)}</span><span class="grow">${x.name}</span><button type="button" class="btn small ghost" data-nmv="-1" ${i?"":"disabled"} aria-label="${x.name}: posunout nahoru">${ic("arrow-up")}</button><button type="button" class="btn small ghost" data-nmv="1" ${i<o.length-1?"":"disabled"} aria-label="${x.name}: posunout dolů">${ic("arrow-down")}</button></div>`; }).join("");
// tažení řádků seznamu: myší celý řádek, prstem (a v tabulce) jen za úchyt, aby šel seznam posouvat a pole vyplňovat
function drag(box,done){
  box.onpointerdown=e=>{ const r=[...box.children].find(x=>x.contains(e.target)); if(!r || e.target.closest("button,input,select") || e.button>0 || ((e.pointerType==="touch"||box.tagName==="TBODY") && !e.target.closest(".nogrip"))) return;
    const pid=e.pointerId, y0=e.clientY, before=[...box.children]; let on=false;
    const start=()=>{ on=true; r.classList.add("drag"); try{ box.setPointerCapture(pid); }catch(x){} };
    if(e.target.closest(".nogrip")){ e.preventDefault(); start(); }
    box.onpointermove=m=>{ if(!on){ if(Math.abs(m.clientY-y0)<5) return; start(); } const L=[...box.children], t=L.find(x=>{ const q=x.getBoundingClientRect(); return x!==r && m.clientY>=q.top && m.clientY<q.bottom; }); if(!t) return; const q=t.getBoundingClientRect(), fwd=L.indexOf(t)>L.indexOf(r), half=m.clientY>q.top+q.height/2; if(fwd&&half) t.after(r); else if(!fwd&&!half) t.before(r); };
    box.onpointerup=box.onpointercancel=()=>{ box.onpointermove=box.onpointerup=box.onpointercancel=null; if(!on) return; r.classList.remove("drag"); if([...box.children].some((x,i)=>x!==before[i])) done(); }; };
}
function edit(){
  APP.modal(`<h2>Pořadí karet v panelu</h2><p class="small muted">Přetáhni kartu, nebo použij šipky. Na mobilu jsou první čtyři v liště dole, ostatní najdeš pod Více.</p>
    <div class="nolist" id="noList">${rows()}</div>
    <div class="row between" style="margin-top:14px"><button class="btn" id="noDef">Výchozí pořadí</button><button class="btn primary" id="noOk">Hotovo</button></div>`, c=>{
    const box=c.querySelector("#noList"), now=()=>[...box.children].map(e=>e.dataset.nid), draw=()=>{ box.innerHTML=rows(); };
    c.querySelector("#noOk").onclick=()=>APP.close();
    c.querySelector("#noDef").onclick=()=>{ save(null); draw(); };
    box.onclick=e=>{ const b=e.target.closest("[data-nmv]"); if(!b) return; const k=b.closest(".norow").dataset.nid, d=+b.dataset.nmv, o=now(), i=o.indexOf(k), j=i+d; if(j<0||j>=o.length) return;
      [o[i],o[j]]=[o[j],o[i]]; save(o); draw(); const r=box.querySelector(`[data-nid="${k}"]`), n=r.querySelector(`[data-nmv="${d}"]`); (n.disabled? r.querySelector("[data-nmv]:not(:disabled)") : n).focus(); };
    drag(box,()=>{ save(now()); draw(); });
  });
}
window.NAVO={drag, apply, edit, rest, item};
})();
