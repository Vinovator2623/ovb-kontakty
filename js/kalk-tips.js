/* Vysvětlivky v kalkulačkách: otazník u pojmu, po kliknutí vyjede rámeček.
   Pravidlo: [kalkulačky ("*" = všechny), vzor popisku, nadpis, text]. Platí první shoda, každý pojem se v kalkulačce ukáže jednou. */
(function(){
const T=OBSAH.tips;
const SEL="label,.kres span,.klist span,h3,h4,th,td:first-child", clean=e=>e.textContent.replace(/\s+/g," ").trim();
let pop=null, src=null;
function close(focus){ if(!pop) return; pop.remove(); pop=null; if(src){ src.setAttribute("aria-expanded","false"); if(focus) src.focus(); src=null; } }
function open(btn, t){
  close(); const box=document.getElementById("kBody"); if(!box) return;
  src=btn; btn.setAttribute("aria-expanded","true"); pop=document.createElement("div"); pop.className="kpop"; pop.id="kPop"; pop.setAttribute("role","note");
  pop.innerHTML=`<button type="button" class="kpx" aria-label="Zavřít">×</button><b></b><p></p>`; pop.querySelector("b").textContent=t[2]; pop.querySelector("p").textContent=t[3];
  box.appendChild(pop); pop.querySelector(".kpx").onclick=()=>close(true);
  const B=box.getBoundingClientRect(), r=btn.getBoundingClientRect(), w=pop.offsetWidth, hh=pop.offsetHeight, x=r.left-B.left+r.width/2;
  const left=Math.max(0,Math.min(x-w/2, B.width-w)), S=box.closest(".ksheet"), low=Math.min(innerHeight-(innerWidth<900?90:0), S?S.getBoundingClientRect().bottom:1e9), up=r.bottom+hh+12>low && r.top-hh-12>0;
  pop.classList.toggle("up",up); pop.style.left=left+"px"; pop.style.top=(up? r.top-B.top-hh-10 : r.bottom-B.top+10)+"px"; pop.style.setProperty("--ax",(x-left)+"px");
}
// Doplní otazníky do vykreslené kalkulačky (volá se po každém přepočtu)
function apply(id){
  close(); const box=document.getElementById("kBody"); if(!box) return; const L=T.filter(t=>t[0]==="*"||t[0].split(",").includes(id)), used=new Set();
  box.querySelectorAll(SEL).forEach(e=>{ if(e.closest("table.num")) return; const s=clean(e), t=s && L.find(t=>t[1].test(s)); if(!t || used.has(t)) return; used.add(t);
    const b=document.createElement("button"); b.type="button"; b.className="kq"; b.textContent="?"; b.setAttribute("aria-label","Vysvětlit: "+t[2]); b.setAttribute("aria-expanded","false");
    b.onclick=ev=>{ ev.preventDefault(); ev.stopPropagation(); src===b? close() : open(b,t); }; e.append("\u00a0"); e.appendChild(b); });
}
document.addEventListener("click",e=>{ if(pop && !pop.contains(e.target)) close(); });
document.addEventListener("keydown",e=>{ if(e.key==="Escape" && pop) close(true); });
window.KTIPS={apply, close, list:T};
})();
