/* Kontrola Správy obsahu: přihlášení, úpravy, vydání, konflikt, návrat. Skutečný git v dočasné složce, napodobenina GitHub API, smyšlený tým. Na internet nic neposílá. */
const {chromium}=require('playwright'),{execFileSync}=require('child_process'),http=require('http'),fs=require('fs'),path=require('path'),C=require('crypto');
const SRC=path.resolve(__dirname,'..'), TMP=fs.mkdtempSync(path.join(require('os').tmpdir(),'sprava-')), G=TMP+'/repo'; fs.mkdirSync(G);
const sh=(a,o)=>execFileSync('git',['-C',G,...a],Object.assign({maxBuffer:1e9},o)), S=(a,o)=>sh(a,o).toString().trim();
// pracovní kopie bez velkých dokumentů
for(const f of execFileSync('git',['-C',SRC,'ls-files','-co','--exclude-standard']).toString().trim().split('\n')) if(!/^(docs\/enc|testy)\//.test(f)&&fs.existsSync(SRC+'/'+f)){ fs.mkdirSync(path.dirname(G+'/'+f),{recursive:true}); fs.copyFileSync(SRC+'/'+f,G+'/'+f); }
const enc=(k,b)=>{ const iv=C.randomBytes(12),c=C.createCipheriv('aes-256-gcm',k,iv); return Buffer.concat([iv,c.update(b),c.final(),c.getAuthTag()]); };
const dec=(k,b)=>{ const d=C.createDecipheriv('aes-256-gcm',k,b.subarray(0,12)); d.setAuthTag(b.subarray(-16)); return Buffer.concat([d.update(b.subarray(12,-16)),d.final()]); };
const salt=C.randomBytes(16), kek=c=>C.pbkdf2Sync(c,salt,1000,32,'sha256'), tag=k=>C.createHash('sha256').update(Buffer.concat([Buffer.from('OVBK-TAG'),k])).digest('hex').slice(0,16);
const kc=C.randomBytes(32),ka=C.randomBytes(32),fk=C.randomBytes(32),A=kek('AAAAABBBBB'),B=kek('CCCCCDDDDD'); fs.mkdirSync(G+'/docs/enc',{recursive:true});
const w=(f,d)=>fs.writeFileSync(G+'/docs/enc/'+f,d);
w('meta.json',JSON.stringify({v:2,rev:1,salt:salt.toString('hex'),iter:1000,check:enc(kc,Buffer.from('OVBK-TEAM')).toString('hex'),users:[A,B].map(k=>({t:tag(k),w:enc(k,kc).toString('hex')})),admins:[{t:tag(A),w:enc(A,ka).toString('hex')}]}));
w('aaaaaaaaaaaaaaaa.bin',enc(fk,Buffer.from('%PDF-1.4 test')));
w('content.bin',enc(kc,Buffer.from(JSON.stringify({objections:[{id:'o1',cat:'analyza',src:'tvoje',q:'Nemám čas',why:'x',a:['Rozumím.'],ask:''}],docs:[{id:'d00',n:'Analýza',d:'',cat:'analyza',ext:'pdf',fname:'a.pdf',size:13,orig:'aaaaaaaaaaaaaaaa'}],fk:fk.toString('base64'),newsKeys:[{k:1}]}))));
w('admin.bin',enc(ka,Buffer.from(JSON.stringify({users:[{id:'u1',first:'Test',admin:true}],ann:[]}))));
S(['init','-q','-b','main']); S(['config','user.email','t@t']); S(['config','user.name','t']); S(['add','-A']); S(['commit','-qm','Verze 3.20']);
let race=0, posts=0;
const api=(req,u,body)=>{ const p=u.pathname.replace('/repos/Vinovator2623/ovb-kontakty',''), J=o=>[200,JSON.stringify(o)]; let m;
  if(req.auth!=='Bearer tok') return [401,'{"message":"Bad credentials"}'];
  if(req.method==='GET'){
    if(p==='/git/ref/heads/main') return J({object:{sha:S(['rev-parse','main'])}});
    if(m=/^\/git\/commits\/(\w+)$/.exec(p)) return J({tree:{sha:S(['rev-parse',m[1]+'^{tree}'])}});
    if(m=/^\/contents\/(.+)$/.exec(p)){ try{ return [200,sh(['show',u.searchParams.get('ref')+':'+decodeURIComponent(m[1])],{stdio:['ignore','pipe','ignore']})]; }catch(e){ return [404,'{"message":"Not Found"}']; } }
    if(m=/^\/git\/trees\/(\w+)$/.exec(p)) return J({tree:S(['ls-tree',...(u.searchParams.get('recursive')?['-r']:[]),m[1]]).split('\n').map(l=>{ const [a,f]=l.split('\t'),[mode,type,sha]=a.split(' '); return {path:f,mode,type,sha}; })});
    if(p==='/commits') return J(S(['log','--format=%H|%cI|%s','main','--',u.searchParams.get('path')]).split('\n').map(l=>{ const [sha,date,...t]=l.split('|'); return {sha,commit:{message:t.join('|'),committer:{date}}}; }));
  } else { const b=JSON.parse(body); posts++;
    if(p==='/git/blobs') return J({sha:S(['hash-object','-w','--stdin'],{input:Buffer.from(b.content,b.encoding==='base64'?'base64':'utf8')})});
    if(p==='/git/trees'){ const env=Object.assign({},process.env,{GIT_INDEX_FILE:TMP+'/idx'}); fs.rmSync(TMP+'/idx',{force:true}); S(['read-tree',b.base_tree],{env});
      for(const t of b.tree){ if(t.type==='tree'){ S(['rm','-rq','--cached','--ignore-unmatch',t.path],{env}); S(['read-tree','--prefix='+t.path+'/',t.sha],{env}); } else if(t.sha===null) S(['rm','-q','--cached',t.path],{env}); else S(['update-index','--add','--cacheinfo',`${t.mode},${t.sha},${t.path}`],{env}); }
      return J({sha:S(['write-tree'],{env})}); }
    if(p==='/git/commits') return J({sha:S(['commit-tree',b.tree,...b.parents.flatMap(x=>['-p',x]),'-m',b.message])});
    if(p==='/git/refs/heads/main'){ if(race){ race--; const t=S(['commit-tree','main^{tree}','-p','main','-m','Data: cizí commit']); S(['update-ref','refs/heads/main',t]); }
      if(S(['rev-parse',b.sha+'^'])!==S(['rev-parse','main'])) return [422,'{"message":"Update is not a fast forward"}']; S(['update-ref','refs/heads/main',b.sha]); return J({}); }
  } return [500,'{"message":"neznámé '+req.method+' '+p+'"}']; };
const srv=http.createServer((q,r)=>{ let p=decodeURIComponent(new URL(q.url,'http://x').pathname); if(p.endsWith('/')) p+='index.html'; try{ const d=sh(['show','main:'+p.slice(1)],{stdio:['ignore','pipe','ignore']}); r.writeHead(200,{'content-type':{html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',svg:'image/svg+xml',png:'image/png'}[p.split('.').pop()]||'application/octet-stream','cache-control':'no-store'}); r.end(d); }catch(e){ r.writeHead(404); r.end(); } }).listen(8810);
let ok=0,bad=0; const T=(n,c,x)=>{ c?ok++:bad++; if(!c) console.log('CHYBA '+n+(x===undefined?'':' → '+JSON.stringify(x))); };
const cnt=()=>JSON.parse(dec(kc,sh(['show','main:docs/enc/content.bin'])));
(async()=>{ const b=await chromium.launch(), ctx=await b.newContext({serviceWorkers:'block'}); 
  await ctx.route('https://api.github.com/**',async r=>{ const q=r.request(); const [s,d]=api({method:q.method(),auth:q.headers().authorization},new URL(q.url()),q.postData()); await r.fulfill({status:s,body:d,headers:{'access-control-allow-origin':'*'}}); });
  await ctx.route(u=>!/localhost|api\.github/.test(u.host),r=>r.abort());
  const p=await ctx.newPage(); p.setDefaultTimeout(8000); const errs=[]; p.on('pageerror',e=>{ if(e.message!=='Unexpected end of input') errs.push(e.message); }); /* schválně rozbitá app.js v nouzovém testu */ let dlg=true; p.on('dialog',d=>dlg?d.accept():d.dismiss());
  const login=async(k='AAAAA-BBBBB',t='tok')=>{ await p.goto('http://localhost:8810/sprava/'); await p.fill('#ko',k); await p.fill('#to',t); await p.click('#go'); await p.waitForSelector('.menu, .vstup .chy:not(:empty)'); };
  await login('CCCCC-DDDDD'); T('kolega bez práv správce se nedostane',(await p.innerText('.vstup')).includes('jen správce'));
  await login('AAAAA-BBBBB','spatny'); T('neplatný token',(await p.innerText('.vstup')).includes('Token je neplatný'));
  await login(); T('správce přihlášen',await p.isVisible('.menu'));
  T('výchozí stav = prázdné úpravy',await p.evaluate(()=>JSON.stringify(SPRAVA.rozdilProtiVychozimu(SPRAVA._stav().W))==='{"v":1}'));
  const num=async(l,v)=>{ await p.fill(`.cislo:has(label:text-is("${l}")) input`,v); await p.press(`.cislo:has(label:text-is("${l}")) input`,'Tab'); };
  // vzhled: skutečná aplikace v režimu ukázky, data zařízení se nesmí číst ani měnit
  await p.waitForSelector('#govb'); const F=p.frameLocator('#edF'), ls0=await p.evaluate(()=>JSON.stringify(Object.entries(localStorage).filter(x=>x[0]!=='ovbk.nahled').sort()));
  await F.locator('.hlblock[data-blk=links] h2').click(); await p.fill('#edT','Moje odkazy'); await p.press('#edT','Tab'); await p.click('#edX'); await p.click('#edKn'); await p.fill('#kn','Karta týmu'); await p.click('#ku1');
  T('úprava vzhledu nesahá na data zařízení',await p.evaluate(()=>JSON.stringify(Object.entries(localStorage).filter(x=>x[0]!=='ovbk.nahled').sort()))===ls0&&!(await p.evaluate(async()=>(await indexedDB.databases()).some(d=>d.name==='ovbk')))&&!(await p.evaluate(async()=>(await navigator.serviceWorker.getRegistrations()).length)));
  await p.click('[data-s=cisla]');
  await num('Rok, pro který čísla platí','2027'); await num('Základní výměra důchodu','5 100,5'); await num('Výchovné za dítě','abc');
  T('špatné číslo se odmítne',(await p.innerText('main')).includes('Napiš jen číslo')); await num('Vklad, ze kterého se příspěvek počítá nejvýš','2 000');
  T('upozorní na staré číslo v textu',(await p.innerText('main')).includes('Staré číslo je i v textu')); await num('Jednotlivec','55000'); T('velký rozdíl',(await p.innerText('main')).includes('zkontroluj překlep')); await num('Jednotlivec','5500');
  await p.click('[data-s=ideas]'); await p.click('#nova'); await p.fill('#f0','Zkouška námětu'); await p.fill('#f1','31. 2.'); await p.fill('#f5','proč'); await p.fill('#f6','Ahoj {jmno}'); await p.click('#ul'); T('neexistující datum',(await p.innerText('#err')).includes('den a měsíc'));
  await p.fill('#f1','1. 1.'); await p.fill('#f2','31. 12.'); await p.selectOption('#f3','produkty'); await p.check('#prod input[value=DPS]'); await p.click('#ul'); T('překlep ve značce',(await p.innerText('#err')).includes('{jmno}')); await p.fill('#f6','Ahoj {jmeno}, <b>"test"</b>'); await p.click('#ul');
  await p.click('.pol:has-text("Vánoční") button'); await p.click('#del');
  await p.click('[data-s=templates]'); await p.click('.pol:has-text("Pozvánka na analýzu") button'); await p.fill('#f3','NOVÝ TEXT {jmeno}'); await p.click('#ul');
  await p.click('[data-s=tips]'); await p.click('.pol >> nth=0 >> button'); await p.fill('#f1','Nová vysvětlivka'); await p.click('#ul');
  await p.click('[data-s=partners]'); await p.click('.pol:has-text("Allianz") button'); await p.fill('#f3','http://x'); await p.click('#ul'); T('web jen https',(await p.innerText('#err')).includes('https')); await p.fill('#f3','https://novy.cz'); await p.click('#ul');
  await p.click('[data-s=objections]'); await p.click('#nova'); await p.fill('#f1','Tajná námitka'); await p.fill('#f3','Odpověď 1\nOdpověď 2'); await p.click('#ul');
  await p.click('[data-s=docs]'); await p.click('#nova'); await p.setInputFiles('#so',{name:'Letak.docx',mimeType:'x',buffer:Buffer.from('WORD')}); await p.setInputFiles('#sp',{name:'l.pdf',mimeType:'x',buffer:Buffer.from('%PDF nové')}); await p.click('#ul');
  await p.click('[data-s=vydat]'); T('12 rozepsaných změn',(await p.locator('.rozdil').count())===12,await p.locator('.rozdil b').allInnerTexts());
  T('HTML v textu se nespustí',(await p.innerText('main')).includes('<b>"test"</b>'));
  // náhled
  const [nah]=await Promise.all([ctx.waitForEvent('page'),p.click('#nah')]); await nah.waitForSelector('#teamCode'); await nah.fill('#teamCode','AAAAABBBBB'); await nah.click('#teamGo'); await nah.waitForFunction(()=>window.TEAM.content());
  T('náhled bere rozepsané úpravy',await nah.evaluate(()=>PLAN.PENSION.zv===5100.5&&TEAM.content().objections.length===2&&!GAUTH.configured()&&FIN.stateDps(3000)===400));
  T('náhled nic neuloží',await nah.evaluate(async()=>{ await STORE.setup('1111'); return !localStorage.getItem('ovbk.data.v1')&&!(await indexedDB.databases()).some(d=>d.name==='ovbk') })); await nah.evaluate(()=>localStorage.removeItem('ovbk.meta.v1')); await nah.close();
  dlg=false; const h0=S(['rev-parse','main']); await p.click('#vyd'); T('bez potvrzení se nevydá',S(['rev-parse','main'])===h0); dlg=true;
  race=2; await p.click('#vyd'); await p.waitForSelector('.ok'); T('vydáno i při souběžném commitu',/Verze \d+\.\d+\.\d+ je vydaná/.test(await p.innerText('.ok')),await p.innerText('.ok'));
  const c=cnt(); T('šifrovaný obsah sedí',c.objections.length===2&&c.newsKeys[0].k===1&&c.docs.length===2&&c.docs[1].fname==='Letak.docx');
  T('dokument jde rozšifrovat',dec(fk,sh(['show','main:docs/enc/'+c.docs[1].orig+'.bin'])).toString()==='WORD'&&dec(fk,sh(['show','main:docs/enc/'+c.docs[1].pdf+'.bin'])).toString()==='%PDF nové');
  let nalez=''; try{ nalez=S(['grep','-l','-a','-e','Tajná námitka','-e','Letak.docx','main','--','.'],{stdio:['ignore','pipe','ignore']}); }catch(e){} T('nic tajného v repu čitelně',!nalez,nalez);
  T('mezipaměť zvýšená',+/ovbk-v(\d+)/.exec(S(['show','main:sw.js']))[1]===1+ +/ovbk-v(\d+)/.exec(fs.readFileSync(SRC+'/sw.js','utf8'))[1]);
  // skutečná aplikace po vydání
  const a=await ctx.newPage(); a.on('pageerror',e=>errs.push('app '+e.message)); await a.goto('http://localhost:8810/'); await a.waitForTimeout(800); if(await a.isVisible('#teamCode')){ await a.fill('#teamCode','AAAAABBBBB'); await a.click('#teamGo'); } await a.waitForFunction(()=>window.TEAM&&TEAM.content());
  const r=await a.evaluate(async()=>{ await STORE.setup('1234'); const s=STORE.settings(); const old=OBSAH.vychozi.templates.find(t=>t.id==='pozvanka'); s.templates=[Object.assign({},old),Object.assign({},OBSAH.vychozi.templates[0],{body:'můj text'})]; const t=EXTRA.templates(); s.admin={token:'tok'}; s.teamAccess={kek:localStorage.getItem('ovbk.teamkek')}; await STORE.persist();
    return {v:VER.VERSION,rok:KALK.PAR.year,zv:PLAN.PENSION.zv,dps:FIN.stateDps(3000),n:MARKET.IDEAS.some(i=>i.title==='Zkouška námětu'&&i.match({products:[{type:'DPS (penzijko)',status:'aktivni'}]})),van:MARKET.IDEAS.some(i=>i.id==='vanoce'),t0:t[0].body,t1:t[1].body,tip:KTIPS.list[0][3],web:OBSAH.partners.allianz.web}; });
  T('aplikace má nová čísla a texty',r.rok===2027&&r.zv===5100.5&&r.dps===400&&r.n&&!r.van&&r.tip==='Nová vysvětlivka'&&r.web==='https://novy.cz',r); T('neupravená šablona se převzala, upravená zůstala',r.t0==='NOVÝ TEXT {jmeno}'&&r.t1==='můj text',r);
  T('aplikace má upravený vzhled',await a.evaluate(async()=>{ document.querySelector('#lock').classList.add('hidden'); document.querySelector('#shell').classList.remove('hidden'); APP.render(); await new Promise(r=>setTimeout(r,50)); return document.querySelector('.hlblock[data-blk=links] h2').textContent.trim()+document.querySelector('.vz-karta h2').textContent; })==='Moje odkazyKarta týmu');
  // PIN
  await p.goto('about:blank'); await p.goto('http://localhost:8810/sprava/'); await p.fill('#pi','9999'); await p.click('#go'); await p.waitForSelector('.vstup .chy:not(:empty)'); T('špatný PIN',(await p.innerText('.vstup')).includes('Nesprávný PIN')); await p.fill('#pi','1234'); await p.click('#go'); await p.waitForSelector('.menu'); T('přihlášení PINem',true);
  // konflikt: někdo jiný mezitím vydal
  const p2=await ctx.newPage(); p2.on('dialog',d=>d.accept()); await p2.goto('http://localhost:8810/sprava/'); await p2.fill('#pi','1234'); await p2.click('#go'); await p2.waitForSelector('.menu'); await p2.click('[data-s=cisla]'); await p2.fill('#c4','777'); await p2.press('#c4','Tab'); await p2.click('[data-s=vydat]'); await p2.click('#vyd'); await p2.waitForSelector('.ok');
  await p.click('[data-s=cisla]'); await p.fill('#c4','888'); await p.press('#c4','Tab'); await p.click('[data-s=vydat]'); await p.click('#vyd'); await p.waitForSelector('#prub .chy'); T('konflikt nic nepřepíše',(await p.innerText('#prub')).includes('změnil někdo jiný')&&S(['show','main:data/obsah.js']).includes('777')); T('rozepsané po chybě zůstalo',(await p.locator('.rozdil').count())===1); await p2.close();
  // historie
  await p.goto('about:blank'); await p.goto('http://localhost:8810/sprava/'); await p.fill('#pi','1234'); await p.click('#go'); await p.waitForSelector('.menu'); await p.click('[data-s=historie]'); T('historie má 3 záznamy',(await p.locator('[data-h]').count())===3);
  await p.locator('[data-h]').nth(2).click(); await p.waitForSelector('#vyd'); const pocet=await p.locator('.rozdil').count(); T('návrat ukáže všechny rozdíly',pocet===13,pocet); await p.click('#vyd'); await p.waitForSelector('.ok'); T('obsah vrácen',S(['show','main:data/obsah.js']).includes('"v": 1')&&!S(['show','main:data/obsah.js']).includes('5100')&&cnt().objections.length===1);
  // nouzový návrat aplikace: programátor rozbil app.js
  fs.rmSync(TMP+'/wt',{recursive:true,force:true}); S(['worktree','prune']); S(['worktree','add','-q','--detach',TMP+'/wt','main']); fs.writeFileSync(TMP+'/wt/js/app.js','rozbito ((('); fs.writeFileSync(TMP+'/wt/js/version.js',fs.readFileSync(TMP+'/wt/js/version.js','utf8').replace('const CHANGES=[','const CHANGES=[\n  {v:"3.99", date:"2027-02-02", items:["x"]},')); execFileSync('git',['-C',TMP+'/wt','commit','-qam','Verze 3.99: rozbitá']); S(['update-ref','refs/heads/main',execFileSync('git',['-C',TMP+'/wt','rev-parse','HEAD']).toString().trim()]);
  const dataPred=S(['rev-parse','main:docs']); await p.goto('about:blank'); await p.goto('http://localhost:8810/sprava/'); await p.fill('#pi','1234'); await p.click('#go'); await p.waitForSelector('.menu'); await p.click('[data-s=historie]'); await p.click('#vaN'); await p.waitForSelector('[data-v]'); await p.locator('[data-v]').first().click(); await p.waitForFunction(()=>document.querySelector('#toast').textContent.startsWith('Hotovo'));
  T('rozbitá aplikace vrácena',!S(['show','main:js/app.js']).startsWith('rozbito')&&S(['rev-parse','main:docs'])===dataPred&&!S(['show','main:js/version.js']).includes('3.99')); await a.reload(); await a.waitForTimeout(800); T('aplikace po návratu běží',await a.evaluate(()=>!!window.APP));
  T('bez chyb v konzoli',!errs.length,errs); console.log('Správa obsahu: '+ok+' v pořádku, '+bad+' chyb'); fs.rmSync(TMP,{recursive:true,force:true}); await b.close(); srv.close(); process.exit(bad?1:0); })().catch(e=>{ console.log('PÁD',e.message.slice(0,600)); process.exit(1); });
