/* Týmový přístup: aplikaci a týmový obsah (dokumenty, partnerské materiály, námitky) odemkne přístupový kód.
   Kód se zadá jednou na zařízení. Uloží se jen odvozený klíč (v tomto zařízení), samotný kód ne.
   Obsah leží v docs/enc zašifrovaný AES-GCM, klíč PBKDF2-SHA256 z kódu. */
(function(){
const LS="ovbk.teamkey", BASE="docs/enc/";
let key=null, content=null, meta=null;
const hex=s=>new Uint8Array(s.match(/../g).map(x=>parseInt(x,16)));
const b64=u=>btoa(String.fromCharCode(...new Uint8Array(u)));
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const norm=c=>String(c||"").toUpperCase().replace(/[^A-Z0-9]/g,"");
async function getMeta(){ if(meta) return meta; let r; try{ r=await fetch(BASE+"meta.json",{cache:"no-cache"}); }catch(e){ throw new Error("meta offline"); } if(!r.ok) throw new Error("meta "+r.status); meta=await r.json(); return meta; }
async function dec(k, buf){ const u=new Uint8Array(buf); return crypto.subtle.decrypt({name:"AES-GCM", iv:u.slice(0,12)}, k, u.slice(12)); }
async function check(k){ try{ await dec(k, hex((await getMeta()).check)); return true; }catch(e){ if(e&&e.message&&/meta/.test(e.message)) throw e; return false; } }
async function derive(code){
  const m=await getMeta(), base=await crypto.subtle.importKey("raw", new TextEncoder().encode(norm(code)), "PBKDF2", false, ["deriveBits"]);
  const bits=await crypto.subtle.deriveBits({name:"PBKDF2", hash:"SHA-256", salt:hex(m.salt), iterations:m.iter}, base, 256);
  return {raw:bits, k:await crypto.subtle.importKey("raw", bits, "AES-GCM", false, ["decrypt"])};
}
async function loadContent(){ const r=await fetch(BASE+"content.bin"); if(!r.ok) throw new Error("content "+r.status); content=JSON.parse(new TextDecoder().decode(await dec(key, await r.arrayBuffer()))); return content; }
async function fromStore(){
  const s=localStorage.getItem(LS); if(!s) return false;
  try{ const k=await crypto.subtle.importKey("raw", unb64(s), "AES-GCM", false, ["decrypt"]);
    if(!(await check(k))){ localStorage.removeItem(LS); return false; }  // kód se změnil
    key=k; return true;
  }catch(e){ if(/meta/.test(e.message||"")) { key=await crypto.subtle.importKey("raw", unb64(s), "AES-GCM", false, ["decrypt"]); return true; } return false; } // offline: věříme uloženému klíči
}
function screen(done){
  const L=document.getElementById("lock"); L.classList.remove("hidden");
  const draw=err=>{ L.innerHTML=`<img src="icons/icon-192.png" alt=""><h2>Přístupový kód</h2>
    <p class="small" style="max-width:300px;text-align:center;opacity:.85;margin:0 0 12px">Aplikaci mohou používat jen schválení členové týmu. Kód ti dá tvůj vedoucí. Zadáváš ho jen jednou.</p>
    <input id="teamCode" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXXX-XXXXX" style="max-width:260px;text-align:center;font-size:20px;letter-spacing:2px">
    <div class="err">${err||""}</div><button class="btn primary" id="teamGo" style="min-width:200px">Pokračovat</button>`;
    const i=L.querySelector("#teamCode"), go=L.querySelector("#teamGo"); setTimeout(()=>i.focus(),50);
    const sub=async()=>{ if(!norm(i.value)) return; go.disabled=true; go.textContent="Ověřuji…";
      try{ const d=await derive(i.value); if(await check(d.k)){ key=d.k; try{ localStorage.setItem(LS, b64(d.raw)); }catch(e){} L.innerHTML=""; done(); } else draw("Neplatný kód"); }
      catch(e){ draw("Kód teď nejde ověřit. Připoj se k internetu a zkus to znovu."); } };
    go.onclick=sub; i.onkeydown=e=>{ if(e.key==="Enter") sub(); };
  };
  draw();
}
const TEAM={
  // Zavolá done(), až je přístup odemčený (hned, pokud už kód na zařízení je)
  async ensure(done){ let ok=false; try{ ok=await fromStore(); }catch(e){} if(ok){ loadContent().catch(()=>{}); done(); } else screen(()=>{ loadContent().catch(()=>{}); done(); }); },
  content(){ return content; },
  async ready(){ return content || (key? loadContent() : null); },
  unlocked(){ return !!key; },
  async file(id){ const r=await fetch(BASE+id+".bin"); if(!r.ok) throw new Error("Soubor se nepodařilo stáhnout ("+r.status+")"); return dec(key, await r.arrayBuffer()); },
  forget(){ localStorage.removeItem(LS); key=null; content=null; }
};
window.TEAM=TEAM;
})();
