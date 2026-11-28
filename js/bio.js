/* Odemykání otiskem prstu / obličejem (Touch ID, Face ID, Windows Hello, otisk na Androidu).
   Bezpečně: použije se rozšíření WebAuthn PRF – z biometrie se odvodí tajný klíč, kterým je
   v zařízení zašifrovaný PIN. Bez otisku/obličeje (nebo PINu) data otevřít nejde.
   Když zařízení PRF neumí, funkce se nezapne (žádné nebezpečné „ukládání PINu“). */
(function(){
const LS="ovbk.bio.v1";
const b64=buf=>btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const rnd=n=>crypto.getRandomValues(new Uint8Array(n));
const enc=new TextEncoder(), dec=new TextDecoder();
const aesKey=raw=>crypto.subtle.importKey("raw", new Uint8Array(raw).slice(0,32), "AES-GCM", false, ["encrypt","decrypt"]);
const cfg=()=>{ try{ return JSON.parse(localStorage.getItem(LS)||"null"); }catch(e){ return null; } };
let supportP=null;

async function prfGet(credId, salt){
  const a=await navigator.credentials.get({publicKey:{challenge:rnd(32), rpId:location.hostname, userVerification:"required", timeout:60000,
    allowCredentials:[{type:"public-key", id:credId}], extensions:{prf:{eval:{first:salt}}}}});
  const r=a.getClientExtensionResults(); const out=r&&r.prf&&r.prf.results&&r.prf.results.first;
  if(!out) throw Object.assign(new Error("Toto zařízení neumí bezpečné odemykání otiskem (chybí WebAuthn PRF)."),{unsupported:true});
  return out;
}

const BIO={
  supported(){ return supportP || (supportP=(async()=>{ try{ return !!(window.PublicKeyCredential && window.isSecureContext && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); }catch(e){ return false; } })()); },
  enabled(){ const c=cfg(); return !!(c && c.cred); },
  // Zapne odemykání. pin = aktuální PIN (ověřený voláním STORE.checkPin)
  async enable(pin){
    const salt=rnd(32);
    const cred=await navigator.credentials.create({publicKey:{
      challenge:rnd(32), rp:{name:"Kontakty OVB", id:location.hostname},
      user:{id:rnd(16), name:"Kontakty OVB", displayName:"Kontakty OVB (odemykání)"},
      pubKeyCredParams:[{type:"public-key",alg:-7},{type:"public-key",alg:-257}],
      authenticatorSelection:{authenticatorAttachment:"platform", userVerification:"required", residentKey:"preferred"},
      timeout:60000, extensions:{prf:{eval:{first:salt}}}}});
    const ext=cred.getClientExtensionResults()||{};
    if(ext.prf && ext.prf.enabled===false) throw Object.assign(new Error("Toto zařízení neumí bezpečné odemykání otiskem (chybí WebAuthn PRF)."),{unsupported:true});
    let out=ext.prf&&ext.prf.results&&ext.prf.results.first;
    if(!out) out=await prfGet(cred.rawId, salt); // některá zařízení vrátí klíč až při prvním ověření
    const k=await aesKey(out), iv=rnd(12);
    const ct=await crypto.subtle.encrypt({name:"AES-GCM",iv}, k, enc.encode(pin));
    localStorage.setItem(LS, JSON.stringify({cred:b64(cred.rawId), salt:b64(salt), iv:b64(iv), ct:b64(ct), at:new Date().toISOString()}));
  },
  // Vrátí PIN po úspěšném ověření otiskem/obličejem
  async unlock(){
    const c=cfg(); if(!c) throw new Error("Odemykání otiskem není zapnuté");
    const out=await prfGet(unb64(c.cred), unb64(c.salt));
    const k=await aesKey(out);
    return dec.decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:unb64(c.iv)}, k, unb64(c.ct)));
  },
  disable(){ localStorage.removeItem(LS); }
};
window.BIO=BIO;
})();
