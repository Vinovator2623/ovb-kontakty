/* Dotazník před schůzkou (varianta C): klient vyplní na odkazu, který běží jako malý skript pod tvým Google účtem (Google Apps Script).
   Aplikace jen vytvoří odkaz, stáhne odpovědi a po převzetí je ze skriptu smaže. Žádný cizí server. */
(function(){
const h=D.esc, S=()=>STORE.settings();
const cfg=()=>{ const s=S(); if(!s.cform){ s.cform={key:rnd(32), url:""}; STORE.settingsChanged(); } return s.cform; };
function rnd(n){ const a=new Uint8Array(n); crypto.getRandomValues(a); return Array.from(a,x=>"abcdefghijklmnopqrstuvwxyz0123456789"[x%36]).join(""); }
const meName=()=>{ const f=S().formMe&&S().formMe.name; if(f) return f; try{ return EXTRA.meOf().name||""; }catch(e){ return ""; } };

/* ---------- skript, který si vloží do script.google.com ---------- */
const AREAS=[["prijmy","Zajištění příjmů","☂️"],["penze","Důchod","🪑"],["bydleni","Bydlení","🏠"],["deti","Děti","👨‍👩‍👧"],["invest","Zhodnocení peněz","📈"],["cile","Budoucí cíle","🎯"],["majetek","Zajištění majetku","🛡️"],["ostatni","Ostatní přání","📅"]];
const SML=["Životní pojištění","Penzijní spoření","Stavební spoření","Hypotéka / úvěr","Investice","Pojištění auta","Pojištění domácnosti"];
function script(){
  const c=cfg(), me=meName()||"váš finanční poradce", role=SKLON.meG()==="z"?"finanční poradkyně":"finanční poradce";
  return `/* Dotazník před schůzkou – aplikace OVB Hub. Neupravuj, jen vlož a nasaď jako webovou aplikaci. */
const KEY=${JSON.stringify(c.key)};
const ME=${JSON.stringify(me)};
const AREAS=${JSON.stringify(AREAS)};
const SML=${JSON.stringify(SML)};
const P=PropertiesService.getScriptProperties();
function out(o){ return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function cleanup(){ const all=P.getProperties(), lim=Date.now()-45*864e5; for(const k in all){ if(!/^[tr]_/.test(k)) continue; try{ if((JSON.parse(all[k]).at||0)<lim) P.deleteProperty(k); }catch(e){ P.deleteProperty(k); } } }
function doGet(e){
  const q=(e&&e.parameter)||{};
  if(q.k!==undefined){
    if(q.k!==KEY) return out({ok:false,err:"Špatný klíč"});
    const t=String(q.t||""); const okT=/^[a-z0-9]{16,40}$/.test(t);
    if(q.a==="ping") return out({ok:true,v:1});
    if(!okT) return out({ok:false,err:"Špatný odkaz"});
    if(q.a==="reg"){ cleanup(); P.setProperty("t_"+t, JSON.stringify({n:String(q.n||"").slice(0,40),at:Date.now()})); return out({ok:true}); }
    if(q.a==="get"){ const r=P.getProperty("r_"+t); return out({ok:true,open:!!P.getProperty("t_"+t),done:!!r,data:r?JSON.parse(r):null}); }
    if(q.a==="del"){ P.deleteProperty("r_"+t); P.deleteProperty("t_"+t); return out({ok:true}); }
    return out({ok:false});
  }
  const t=String(q.t||""), reg=/^[a-z0-9]{16,40}$/.test(t)&&P.getProperty("t_"+t);
  const html=reg? page(t, JSON.parse(reg).n, !!P.getProperty("r_"+t)) : '<div style="font-family:system-ui,sans-serif;padding:40px 20px;text-align:center;color:#1B2A5C"><h2>Odkaz už neplatí</h2><p>Napište prosím svému poradci.</p></div>';
  return HtmlService.createHtmlOutput(html).setTitle("Dotazník před schůzkou").addMetaTag("viewport","width=device-width, initial-scale=1");
}
function submit(t, d){
  t=String(t||""); if(!/^[a-z0-9]{16,40}$/.test(t) || !P.getProperty("t_"+t)) throw new Error("Odkaz už neplatí");
  d=d||{}; const keys=AREAS.map(a=>a[0]), num=x=>{ if(x===undefined||x===null||String(x).trim()==="") return ""; const n=Math.round(Number(String(x).replace(/\\s/g,""))); return isFinite(n)&&n>=0&&n<1e10? n : ""; };
  const v={}; ["prijem","vydaje","zavazky","vek","duchod","nasporeno"].forEach(k=>v[k]=num((d.v||{})[k]));
  const clean={areas:(d.areas||[]).filter(k=>keys.indexOf(k)>=0).slice(0,8), v, sml:(d.sml||[]).filter(s=>SML.indexOf(s)>=0), pozn:String(d.pozn||"").slice(0,600)};
  P.setProperty("r_"+t, JSON.stringify({at:Date.now(), d:clean})); return true;
}
function page(t, n, done){
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const J=o=>JSON.stringify(o).replace(/</g,"\\\\u003c");
  return \`<!doctype html><html lang="cs"><head><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:#EEF1F6;color:#1B2A5C}
.w{max-width:520px;margin:0 auto;min-height:100vh;background:#fff;display:flex;flex-direction:column}
.hd{background:#1B2A5C;color:#fff;padding:22px 20px 18px}.hd small{opacity:.8}.hd h1{font-size:23px;margin:6px 0 4px}.hd p{margin:0;font-size:15px;opacity:.92}
.dots{display:flex;gap:6px;margin-top:14px}.dots i{flex:1;height:4px;border-radius:3px;background:rgba(255,255,255,.3)}.dots i.on{background:#F2B33D}
.bd{padding:18px 20px;flex:1}label{display:block;font-size:14px;margin:14px 0 6px;color:#4a5677}
input,textarea{width:100%;font:inherit;font-size:17px;padding:12px 14px;border:1.5px solid #d6dbe6;border-radius:12px;color:#1B2A5C}textarea{min-height:90px}
.pick{display:grid;grid-template-columns:1fr 1fr;gap:10px}.pick button{font:inherit;font-size:15px;text-align:left;padding:14px 12px;border:1.5px solid #d6dbe6;border-radius:14px;background:#fff;color:#1B2A5C}
.pick button.on{border-color:#E36A4C;background:#FDEEE9}.pick b{color:#E36A4C}
.ft{display:flex;gap:10px;padding:14px 20px 22px}.btn{flex:1;font:inherit;font-size:17px;font-weight:600;padding:14px;border-radius:14px;border:1.5px solid #d6dbe6;background:#fff;color:#1B2A5C}.btn.pri{background:#1B2A5C;color:#fff;border-color:#1B2A5C}
.note{font-size:13px;color:#6b7590;line-height:1.45}.ok{text-align:center;padding:50px 10px}.ok div{font-size:60px}
</style></head><body><div class="w" id="w"></div><script>
const T=\${J(t)},N=\${J(n)},ME=\${J(ME)},AREAS=\${J(AREAS)},SML=\${J(SML)};let DONE=\${done?"true":"false"};
const st={s:0,areas:[],v:{prijem:"",vydaje:"",zavazky:"",vek:"",duchod:"",nasporeno:""},sml:[],pozn:""};
const E=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const H=[["Dobrý den"+(N?", "+N:""),"Než se potkáme, odpovězte mi prosím na pár otázek. Zabere to asi 5 minut."],["Co je pro vás důležité?","Ťukejte v pořadí, jak je to pro vás důležité."],["Příjem a výdaje","Stačí odhad, přesně to spolu projdeme."],["Důchod","Jak si představujete stáří."],["Jaké smlouvy už máte?","Zaškrtněte, co máte. Podrobnosti probereme na schůzce."]];
function inp(k,l){return '<label for="f'+k+'">'+l+'</label><input id="f'+k+'" inputmode="numeric" value="'+E(st.v[k])+'" data-k="'+k+'" oninput="num(this)">'}
function num(el){el.value=el.value.replace(/[^0-9]/g,"");st.v[el.dataset.k]=el.value}
function R(){const w=document.getElementById("w");
 if(DONE){w.innerHTML='<div class="hd"><small>'+E(ME)+' · ${role}</small><h1>Děkuji!</h1><p>Odpovědi mám. Těším se na naši schůzku.</p></div><div class="bd ok"><div>✓</div></div>';return}
 const s=st.s;let b="";
 if(s==0)b='<p style="font-size:16px;line-height:1.5">Odpovědi uvidím jen já, '+E(ME)+', a použiji je jako podklad pro naši schůzku. Po převzetí je z tohoto formuláře smažu.</p><p class="note">Nic není povinné. Co nevíte, nechte prázdné.</p>';
 if(s==1)b='<div class="pick">'+AREAS.map(a=>{const p=st.areas.indexOf(a[0]);return '<button class="'+(p>=0?"on":"")+'" data-k="'+a[0]+'" onclick="ar(this.dataset.k)">'+a[2]+' '+(p>=0?"<b>"+(p+1)+".</b> ":"")+a[1]+'</button>'}).join("")+'</div>';
 if(s==2)b=inp("prijem","Čistý příjem měsíčně (Kč)")+inp("vydaje","Kolik měsíčně utratíte (Kč)")+inp("zavazky","Hypotéka a úvěry, zbývá splatit (Kč)");
 if(s==3)b=inp("vek","V kolika letech chcete do důchodu")+inp("duchod","Kolik chcete mít měsíčně (Kč, dnešní ceny)")+inp("nasporeno","Kolik už máte naspořeno (Kč)");
 if(s==4)b='<div class="pick">'+SML.map((x,i)=>'<button class="'+(st.sml.indexOf(x)>=0?"on":"")+'" onclick="sm('+i+')">'+(st.sml.indexOf(x)>=0?"✓ ":"")+E(x)+'</button>').join("")+'</div><label for="fp">Chcete mi ještě něco napsat?</label><textarea id="fp" oninput="st.pozn=this.value">'+E(st.pozn)+'</textarea><p class="note">Odesláním souhlasíte, že vaše odpovědi zpracuji jako podklad pro finanční analýzu na naší schůzce.</p>';
 w.innerHTML='<div class="hd"><small>'+E(ME)+' · ${role}</small><h1>'+H[s][0]+'</h1><p>'+H[s][1]+'</p><div class="dots">'+[1,2,3,4].map(i=>'<i class="'+(s>=i?"on":"")+'"></i>').join("")+'</div></div><div class="bd">'+b+'</div><div class="ft">'+(s>0?'<button class="btn" onclick="go(-1)">Zpět</button>':'')+(s<4?'<button class="btn pri" onclick="go(1)">'+(s==0?"Začít":"Další")+'</button>':'<button class="btn pri" id="snd" onclick="send()">Odeslat</button>')+'</div>';window.scrollTo(0,0)}
function go(d){st.s+=d;R()}
function ar(k){const i=st.areas.indexOf(k);i<0?st.areas.push(k):st.areas.splice(i,1);R()}
function sm(i){const x=SML[i],j=st.sml.indexOf(x);j<0?st.sml.push(x):st.sml.splice(j,1);R()}
function send(){const b=document.getElementById("snd");b.disabled=true;b.textContent="Odesílám…";
 google.script.run.withSuccessHandler(()=>{DONE=true;R()}).withFailureHandler(e=>{b.disabled=false;b.textContent="Odeslat";alert("Nepodařilo se odeslat: "+(e&&e.message||e))}).submit(T,{areas:st.areas,v:st.v,sml:st.sml,pozn:st.pozn})}
R();
<\\/script></body></html>\`;
}`;
}

/* ---------- volání skriptu z aplikace ---------- */
async function call(params){
  const c=cfg(); if(!c.url) throw new Error("Dotazník není nastavený (Nastavení → Dotazník pro klienta)");
  const u=new URL(c.url); u.searchParams.set("k",c.key); for(const k in params) u.searchParams.set(k,params[k]);
  let r; try{ r=await fetch(u.toString(),{redirect:"follow"}); }catch(e){ throw new Error("Skript nedostupný (internet, nebo není nasazený pro Kdokoli)"); }
  let j; try{ j=await r.json(); }catch(e){ throw new Error("Skript neodpověděl správně. Je nasazený jako webová aplikace s přístupem Kdokoli?"); }
  if(!j.ok) throw new Error(j.err||"Skript odmítl požadavek"); return j;
}
const DOTAZNIK={
  configured(){ return !!(S().cform&&S().cform.url); },
  link(t){ return cfg().url+"?t="+t; },
  async create(p, osl){
    const t=rnd(24); await call({a:"reg", t, n:(osl===undefined?SKLON.first(p):osl)||""});
    p.dotaznik={t, created:D.now(), status:"čeká"}; STORE.touch(p); return p.dotaznik;
  },
  async check(p){
    const q=p.dotaznik; if(!q||!q.t) return null;
    const j=await call({a:"get", t:q.t});
    if(j.done && q.status!=="vyplněno"){ q.status="vyplněno"; q.answeredAt=D.now(); STORE.touch(p); }
    if(!j.open && !j.done && q.status==="čeká"){ q.status="neplatný"; STORE.touch(p); }
    return j;
  },
  async taken(p){ const q=p.dotaznik; if(!q) return; try{ await call({a:"del", t:q.t}); }catch(e){} q.status="převzato"; q.takenAt=D.now(); STORE.touch(p); },
  sms(p, osl){ const me=meName(); osl=osl===undefined?SKLON.first(p):osl; return `Dobrý den${osl?", "+osl:""}, posílám krátký dotazník před naší schůzkou, zabere asi 5 minut: ${this.link(p.dotaznik.t)} Děkuji${me?", "+me:""}`; },
  settings(open){
    const c=cfg();
    return `<details class="sec" ${open==="dotaznik"?"open":""}><summary>Dotazník pro klienta (odkaz před schůzkou)</summary><div class="in">
    <p class="small muted">Klient vyplní krátký dotazník na odkazu, odpovědi si stáhneš do analýzy. Dotazník běží jako malý skript pod tvým Google účtem, takže data nejdou přes žádný cizí server. Po převzetí se ze skriptu smažou, nepřevzaté po 45 dnech.</p>
    <ol class="small" style="line-height:1.6;padding-left:18px">
      <li>Klikni na <b>Kopírovat skript</b>.</li>
      <li>Otevři <a href="https://script.google.com/home/projects/create" target="_blank" rel="noopener">script.google.com → Nový projekt</a>, smaž vše v editoru a vlož skript. Ulož (Ctrl+S) a projekt pojmenuj třeba „Dotazník OVB“.</li>
      <li>Vpravo nahoře <b>Nasadit → Nové nasazení</b> → ozubené kolo → <b>Webová aplikace</b>. Spustit jako: <b>Já</b>. Kdo má přístup: <b>Kdokoli</b>. Klikni Nasadit a povol přístup svým účtem (Google upozorní, že aplikace není ověřená: Rozšířené → Přejít na projekt).</li>
      <li>Zkopíruj <b>adresu URL webové aplikace</b> (končí na /exec), vlož ji sem a klikni Uložit a otestovat.</li>
    </ol>
    <div class="row"><button class="btn" data-cf="copy">${ic("copy")} Kopírovat skript</button></div>
    <label>Adresa webové aplikace</label>
    <div class="row"><input id="cfUrl" class="grow" placeholder="https://script.google.com/macros/s/…/exec" value="${h(c.url||"")}"><button class="btn primary" data-cf="save">Uložit a otestovat</button></div>
    <p class="small muted" id="cfMsg">${c.url?"Nastaveno.":"Zatím nenastaveno."} Když změníš jméno v profilu, zkopíruj a vlož skript znovu a dej Nasadit → Spravovat nasazení → upravit → Nová verze.</p>
    </div></details>`;
  }
};
document.addEventListener("click", async e=>{
  const b=e.target.closest("[data-cf]"); if(!b) return;
  const msg=t=>{ const m=document.getElementById("cfMsg"); if(m) m.textContent=t; };
  if(b.dataset.cf==="copy"){ try{ await navigator.clipboard.writeText(script()); APP.toast("Skript zkopírován"); }catch(err){ msg("Kopírování se nepovedlo, zkus to znovu."); } }
  if(b.dataset.cf==="save"){
    const v=(document.getElementById("cfUrl").value||"").trim();
    if(v && !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(v)){ msg("Adresa musí vypadat jako https://script.google.com/macros/s/…/exec"); return; }
    cfg().url=v; STORE.settingsChanged(); if(!v){ msg("Odebráno."); return; }
    msg("Testuji…"); try{ await call({a:"ping"}); msg("✓ Funguje. Odkaz vytvoříš v analýze klienta, varianta C."); }catch(err){ msg("✗ "+err.message); }
  }
});
window.DOTAZNIK=DOTAZNIK; window.DOTAZNIK_SCRIPT=script;
})();
