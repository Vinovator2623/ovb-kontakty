/* Nahlásit chybu: pamatuje si posledních pár technických chyb (jen v paměti, nic se neodesílá) a připraví z nich text pro toho, kdo aplikaci opravuje. */
(function(){
const L=[], MAX=8;
// z textu chyby se vyhodí vše, co by mohlo patřit klientovi: e-maily, delší čísla, texty v uvozovkách, ID v adrese
const cisti=s=>String(s||"").replace(/[^\s@"']+@[^\s@"']+/g,"[e-mail]").replace(/"[^"]*"|“[^”]*”|„[^“]*“/g,"[text]").replace(/\+?\d[\d ]{5,}\d/g,"[číslo]").slice(0,300);
const misto=s=>String(s||"").split("\n").filter(x=>/\.(js|html):\d+/.test(x)).slice(0,4).map(x=>((/([\w-]+\.(?:js|html)):(\d+)/.exec(x.replace(/\?[^:]*/,""))||[]).slice(1).join(":"))).filter(Boolean).join(" ← ");
const obr=()=>{ const p=location.hash.replace(/^#\/?/,"").split("/"); return p[0]||"prehled"; };
function pridej(zprava,kde){ const t=cisti(zprava); if(L[0]&&L[0].t===t&&L[0].kde===kde){ L[0].n++; return; } L.unshift({t,kde,obr:obr(),cas:new Date().toTimeString().slice(0,5),n:1}); L.length=Math.min(L.length,MAX); }
addEventListener("error",e=>{ if(e.message) pridej(e.message, misto(e.error&&e.error.stack)||misto((e.filename||"")+":"+e.lineno)); });
addEventListener("unhandledrejection",e=>pridej(e.reason&&e.reason.message||e.reason, misto(e.reason&&e.reason.stack)));
function text(popis){ return `Chyba v aplikaci OVB Hub
Co se stalo: ${popis||"(doplň)"}

Verze aplikace: ${window.VER?VER.VERSION:"?"}
Obrazovka: ${L[0]?L[0].obr:obr()}
Zařízení: ${navigator.userAgent}
Okno: ${innerWidth}×${innerHeight}, nainstalovaná: ${matchMedia("(display-mode: standalone)").matches?"ano":"ne"}, režim: ${document.documentElement.dataset.theme}
Technické chyby od otevření:
${L.map(x=>`- ${x.cas} [${x.obr}] ${x.t}${x.kde?" ("+x.kde+")":""}${x.n>1?" "+x.n+"×":""}`).join("\n")||"- žádná zachycená"}

Pro opravujícího: přečti AGENTS.md v repozitáři, najdi příčinu, oprav jen tohle a spusť npm test.`; }
function okno(){ APP.modal(`<h2>Nahlásit chybu</h2><p class="small muted">Napiš, co jsi dělal, co se stalo a co jsi čekal. Nepiš jména ani údaje klientů. Nic se samo neodešle, text jen zkopíruješ tomu, kdo aplikaci opravuje.</p>
  <label for="chPopis">Co se stalo</label><textarea id="chPopis" rows="4" placeholder="Třeba: v kalkulačce hypotéky jsem změnil sazbu a splátka zůstala stejná."></textarea>
  <label for="chText">Text k odeslání</label><textarea id="chText" rows="9" readonly style="font-size:13px"></textarea>
  <div class="row" style="margin-top:12px"><button class="btn primary" id="chKop">Zkopírovat</button><button class="btn" id="chZav">Zavřít</button></div>`,
  c=>{ const p=c.querySelector("#chPopis"), t=c.querySelector("#chText"), k=()=>t.value=text(p.value.trim()); k(); p.oninput=k; c.querySelector("#chZav").onclick=()=>APP.close();
    c.querySelector("#chKop").onclick=async()=>{ try{ await navigator.clipboard.writeText(t.value); APP.toast("Zkopírováno"); }catch(e){ t.focus(); t.select(); APP.toast("Zkopíruj označený text ručně"); } }; }); }
window.CHYBY={okno,text,pridej,list:L};
})();
