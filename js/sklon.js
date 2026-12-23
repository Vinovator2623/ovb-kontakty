/* Čeština podle kontaktu: 5. pád jmen a příjmení, mužský a ženský rod v textech zpráv, analýze a radách.
   V textu jde rod určit i ručně: {spokojený|spokojená} podle kontaktu, {ja:rád|ráda} podle poradce. */
(function(){
const cap=w=>{ const l=w.toLowerCase(); return (w===w.toUpperCase()||w===l) && w.length>1 ? l.replace(/(^|-)(\p{L})/gu,(m,a,b)=>a+b.toUpperCase()) : w; };
const V="aeiouyáéíóúůýě";
// ---- 5. pád křestního jména (jedno slovo) ----
const FIRST={pavel:"Pavle",karel:"Karle",havel:"Havle",lev:"Lve",daniel:"Danieli",petr:"Petře",julius:"Julie",christian:"Christiane"};
// příjmení s pohyblivým -e- (Havel → Havle); ostatní na -el mají -eli
const DROP_EL=/^(havel|kozel|pavel|karel|orel|osel|chmel|čmel|kotel|datel|kubel|kavel)$/;
function hard(w){ // ek → ku, ěk → (ň|ď|ť)ku
  if(/ěk$/.test(w)) return w.slice(0,-2).replace(/n$/,"ň").replace(/d$/,"ď").replace(/t$/,"ť")+"ku";
  return w.slice(0,-2)+"ku"; }
function vocWord(w, sur){
  const l=w.toLowerCase(), last=l.slice(-1), prev=l.slice(-2,-1);
  if(!sur && FIRST[l]) return FIRST[l];
  if(sur && l==="švec") return "Ševče";
  if(sur && l==="král") return "Králi";
  if(l.length<2) return w;
  if(last==="a") return w.slice(0,-1)+"o";
  if(V.includes(last)) return w;
  if(/[eě]k$/.test(l) && l.length>3) return hard(w);
  if(/ec$/.test(l) && l.length>3) return V.includes(l.slice(-4,-3))||l.length===4 ? w.slice(0,-2)+"če" : w+"i";
  if(sur && DROP_EL.test(l)) return w.slice(0,-2)+"le";
  if(/el$/.test(l)) return w+"i";
  if(last==="r" && !V.includes(prev)) return w.slice(0,-1)+"ře";
  if(/(ch|k|h|g)$/.test(l)) return w+"u";
  if(/[šžčřjcxszňďťľ]$/.test(l)) return (/[ďťň]$/.test(l)? w.slice(0,-1)+{"ď":"d","ť":"t","ň":"n"}[last] : w)+"i";
  return w+"e"; }
const clean=n=>String(n||"").replace(/\(.*?\)|„.*?“|".*?"/g," ").split(/[,/]/)[0].trim().split(/\s+/).filter(w=>w && !/\.$/.test(w)).map(cap);
/* 5. pád křestního jména; g = "m"/"z", když chybí, odhadne se podle jména */
function voc(first, g){ const W=clean(first); g=g||D.genderOf({firstName:W[0]||""}); return W.map(w=>{ const l=w.toLowerCase();
  if(g==="z") return /a$/.test(l)? w.slice(0,-1)+"o" : w; return vocWord(w); }).join(" "); }
function vocLast(last, g){ const W=clean(last); return W.map(w=> g==="z"? w : w.split("-").map(x=>vocWord(x,true)).join("-")).join(" "); }
const gOf=p=>D.genderOf(p);
const first=p=>voc(p&&p.firstName, gOf(p));
/* „pane Nováku“ / „paní Nováková“; bez příjmení křestní jméno */
function formal(p){ if(!p) return ""; const g=gOf(p); return p.lastName? (g==="z"?"paní ":"pane ")+vocLast(p.lastName,g) : first(p); }
const fullVoc=p=>[first(p), vocLast(p&&p.lastName, gOf(p))].filter(Boolean).join(" ");
const meG=()=>{ const m=window.EXTRA&&EXTRA.meOf? EXTRA.meOf() : {}; return gOf({firstName:m.firstName, lastName:m.lastName}); };

/* ---- rod v textu ---- */
const A2=new Set("jsi bys sis ses kdybys abys budeš jste byste kdybyste abyste budete".split(" ")), A1=new Set("bych jsem kdybych abych budu".split(" "));
const NOUN=new Set("cíl díl podíl úkol mobil mail email omyl styl model detail kanál personál kapitál potenciál materiál úděl účel důl stůl půl sál dál král hotel portál signál titul festival protokol symbol manuál originál žel kabel panel tunel artikl idol alkohol fotbal volejbal basketbal hokejbal debakl debil kotel popel uhel posel pytel spol ideál terminál interval ".trim().split(/\s+/));
const NAMES=/^(pavel|karel|michal|daniel|samuel|gabriel|emanuel|marcel|havel|michael|kamil|cyril|axel|pól)$/;
const ADJ=/^(ne)?(spokojen|připraven|zvědav|ochotn|zaneprázdněn|nemocn|domluven|rozhodnut|zvykl|pojištěn|zajištěn|vytížen|zklaman|nadšen|unaven|zaměstnan|překvapen|zadlužen|zvyk?l)ý$/, SHORT=/^(ne)?(spokojen|připraven|domluven|rozhodnut|pojištěn|zajištěn|překvapen|zaměstnán|ochoten)$/;
const keep=(o,n)=> o[0]!==o[0].toLowerCase()? n[0].toUpperCase()+n.slice(1) : n;
function fem(w, next){ const l=w.toLowerCase();
  if(l==="rád"||l==="nerad") return w+"a";
  if(l==="sám") return keep(w,"sama");
  if(ADJ.test(l)) return /^(\s*[?!.,;:]|\s*$|\s+(s|se|na|že|o|k|ke|v|ve|a|nebo|z|do|jestli|i)(\s|$))/.test(next)? w.slice(0,-1)+"á" : w;
  if(SHORT.test(l)) return l.endsWith("ochoten")? w.slice(0,-2)+"na" : l.endsWith("zaměstnán")? w.slice(0,-2)+"ána" : w+"a";
  if(l.length>2 && /[^l]l$/.test(l) && !NOUN.has(l) && !NAMES.test(l)) return /^(ne)?(při|na|vy|ode|do|za|pře|po|roze|se|vze|ve|u|pro|ob|obe)?šel$/.test(l)? w.slice(0,-2)+"la" : w+"a";
  return w; }
const isSoft=w=>/^(rád|nerad|sám)$/i.test(w), isAdj=w=>ADJ.test(w.toLowerCase())||SHORT.test(w.toLowerCase());
function auto(text, g, ag){
  if(g!=="z" && ag!=="z") return text;
  return text.split(/([.!?\n]+)/).map(sen=>{
    const s2=(sen.match(/\p{L}+/gu)||[]).some(w=>A2.has(w.toLowerCase()));
    return sen.split(/([,;:]+)/).map((cl,ci,CL)=>{
      const P=cl.split(/(\p{L}+)/u), aux=[]; P.forEach((w,i)=>{ if(i%2){ const l=w.toLowerCase(); if(A2.has(l)) aux.push([i,2]); else if(A1.has(l)) aux.push([i,1]); } });
      return P.map((w,i)=>{ if(!(i%2)) return w;
        // komu slovo patří: nejbližší pomocné sloveso ve větě vedlejší, jinak poradce (rád, sám) nebo kontakt (spokojený)
        const near=aux.slice().sort((a,b)=>Math.abs(a[0]-i)-Math.abs(b[0]-i))[0];
        const who= near? near[1] : isSoft(w)? 1 : isAdj(w)&&s2? 2 : 0;
        if(!who || (who===2? g : ag)!=="z") return w;
        const rest=P.slice(i+1).join("")+(CL.slice(ci+1).join("")); return fem(w, rest); }).join(""); }).join(""); }).join(""); }
/* Ručně zadané tvary {m|ž} a {ja:m|ž}, zápis „měl(a)“ a pak automaticky zbytek */
function pick(text, g, ag){ return String(text==null?"":text)
  .replace(/\{(ja:|já:)?([^{}|]*)\|([^{}|]*)\}/g,(m,ja,a,b)=>(ja? ag : g)==="z"? b : a); }
function gender(text, g, ag){
  let t=pick(text,g,ag).replace(/(\p{L})\(a\)/gu,(m,x)=> g==="z"? x+"a" : g==="m"? x : m);
  if(g==="z") t=t.replace(/(Vážený|vážený|Milý|milý|Drahý|drahý)( pane)?(?=[ ,]*\{|\s+pane)/g,(m,a,b)=>a.slice(0,-1)+"á"+(b?" paní":"")).replace(/(^|[ ,])pane(?= \{prijmeni\})/g,"$1paní");
  return auto(t,g,ag); }
const HELLO=/(Ahoj|Čau|Čus|Nazdar|Zdravím|Dobrý den|Dobré ráno|Dobré odpoledne|Dobrý večer|Vážen[ýá](?: pane| paní)?|Mil[ýá](?: pane| paní)?|Drah[ýá]|pane|paní),?\s*$/i;
/* Doplní šablonu: rod podle kontaktu, jména v oslovení v 5. pádě */
function fill(text, p){
  const me=window.EXTRA&&EXTRA.meOf? EXTRA.meOf() : {}, g=gOf(p), ag=meG();
  return gender(text,g,ag).replace(/\{(\p{L}[\p{L}_0-9]*)\}/gu,(m,k,off,all)=>{ const hi=HELLO.test(all.slice(0,off));
    switch(k){
      case "jmeno": return first(p);
      case "jmeno1": return clean(p.firstName).join(" ");
      case "osloveni": return formal(p);
      case "prijmeni": return hi? vocLast(p.lastName,g) : (p.lastName||"");
      case "cele_jmeno": return hi? fullVoc(p) : D.fullName(p);
      case "moje_jmeno": return me.name||"";
      case "muj_telefon": return me.phone||"";
      case "muj_email": return me.email||"";
      default: return m; } })
    .replace(/[ \t]+([,!?])/g,"$1").replace(/[ \t]+\n/g,"\n").trim(); }
/* Krátké popisky v aplikaci: rod(p,"doporučil","doporučila") */
const rod=(p,m,z)=> gOf(p)==="z"? z : m;
const forP=(text,p)=>pick(text, gOf(p), meG());
window.SKLON={voc, vocLast, first, formal, fullVoc, fill, gender, pick, forP, rod, meG};
})();
