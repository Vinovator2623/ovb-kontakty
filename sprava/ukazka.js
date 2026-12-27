/* Smyšlená data pro náhled ze Správy obsahu (index.html?ukazka=1). Běží jen v paměti, viz js/obsah.js a start() v js/app.js. */
(function(){
const d=n=>D.addDays(D.today(),n), bd=(y,n)=>{ const x=new Date(); x.setDate(x.getDate()+n); return y+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0"); };
function osoby(){
  const S=STORE.state.settings, K=S.pipelines.klient.stages, N=S.pipelines.nabor.stages, k=n=>(K.find(s=>D.norm(s.name)===D.norm(n))||K[0]).id, nb=n=>(N.find(s=>D.norm(s.name)===D.norm(n))||N[0]).id;
  const P=(o)=>{ const p=D.newPerson(o); STORE.state.people.push(p); return p; };
  const a=P({firstName:"Tereza",lastName:"Malá",phone:"601 111 222",city:"Praha",category:"Škola",roles:{klient:{stage:k("Klient (servis)")},nabor:{stage:nb("ÚR proběhlo"),interest:"MOŽNÁ"}},birthDate:bd(1998,3),
    products:[{id:D.uid(),type:"DPS (penzijko)",institution:"Conseq",origin:"moje",anniversary:d(10),remind:true,remindDays:30,status:"aktivni",bj:"",note:""}]});
  const b=P({firstName:"Ondřej",lastName:"Svoboda",phone:"602 333 444",city:"Brno",category:"Práce",roles:{klient:{stage:k("Kontakt")},nabor:{stage:nb("Chce / Nechce / Možná")}},interest:"NECHCE",nextContact:d(0),nextContactNote:"napsat na kafe"});
  const c=P({firstName:"Karolína",lastName:"Dvořáková",phone:"603 555 666",city:"Praha",category:"Doporučení",roles:{klient:{stage:k("Kontakt")}},referredBy:a.id});
  P({firstName:"Martin",lastName:"Kučera",phone:"604 777 888",city:"Plzeň",category:"Sport",roles:{klient:{stage:k("Kontakt")},nabor:{stage:nb("Kontakt")}}});
  P({firstName:"Petra",lastName:"Horáková",phone:"605 999 000",city:"Praha",category:"Škola",roles:{klient:{stage:k("Kontakt")},nabor:{stage:nb("Osloven")}},interest:"ZATÍM NE",nextContact:d(2),nextContactNote:"zavolat"});
  P({firstName:"Jakub",lastName:"Novotný",phone:"606 121 212",city:"Ostrava",category:"Práce",roles:{klient:{stage:k("Pozván na analýzu")}},interest:"CHCE",birthDate:bd(1995,5)});
  P({firstName:"Lucie",lastName:"Černá",phone:"607 343 434",city:"Praha",category:"Rodina",roles:{klient:{stage:k("Osloven znovu")},nabor:{stage:nb("Kontakt")}},referredBy:a.id});
  P({firstName:"Adam",lastName:"Procházka",phone:"608 565 656",city:"Kladno",category:"Sport",roles:{nabor:{stage:nb("Pozván na ÚR")}}});
  const pp=STORE.state.people, by=n=>pp.find(x=>x.firstName===n);
  const T=by("Tereza"), J=by("Jakub"), L=by("Lucie"), A=by("Adam"), O=by("Ondřej");
  T.products.push({id:D.uid(),type:"Životní / rizikové pojištění",institution:"NN",origin:"moje",anniversary:d(-10),addedAt:d(-10),remind:true,remindDays:30,status:"aktivni",bj:140,note:""});
  T.custom={deti:false, nemovitost:true};
  J.products=[{id:D.uid(),type:"Hypotéka",institution:"Jiná",origin:"jinde",anniversary:"2021-06-15",addedAt:d(-40),fixEnd:d(120),remind:false,status:"aktivni",bj:"",note:""}];
  J.custom={deti:true}; J.roles.klient.since=d(-17); J.history=[{id:D.uid(),date:d(-17),text:"Klienti: Pozván na analýzu"},{id:D.uid(),date:d(-30),text:"Klienti: Osloven"}];
  L.roles.klient.since=d(-25); L.history=[{id:D.uid(),date:d(-25),text:"Klienti: Osloven znovu"}];
  A.roles.nabor.stage=nb("V kurzu"); A.roles.nabor.since=d(-12); A.onboard={"Smlouva a registrace":d(-10),"Úvodní školení":d(-6),"Seznam jmen (aspoň 100)":d(-3)};
  A.history=[{id:D.uid(),date:d(-12),text:"Nábor: V kurzu"},{id:D.uid(),date:d(-26),text:"Nábor: ÚR proběhlo"},{id:D.uid(),date:d(-33),text:"Nábor: Pozván na ÚR"}];
  T.family=[{id:O.id,rel:"partner"}]; O.family=[{id:T.id,rel:"partner"}];
  S.goals=Object.assign(S.goals||{}, {bj:300, spolupracovnik:1, osloveni:10, analyza:5});
  [[-3,"osloveni",O.id],[-2,"osloveni",by("Petra").id],[-2,"analyza",T.id],[0,"osloveni",L.id]].forEach(([n,m,id])=>STORE.state.events.push({id:D.uid(),key:id+m+d(n),personId:id,metric:m,date:d(n),updatedAt:D.now()}));
  STORE.changed();
}
window.UKAZKA=function(){
  try{ localStorage.setItem("ovbk.seenVersion",VER.VERSION); localStorage.setItem("ovbk.profileAsked","1"); }catch(e){}
  document.documentElement.dataset.theme="light";
  const T=OBSAH.nahled.tym||{objections:[],docs:[]}; TEAM.content=()=>T; TEAM.ready=async()=>T; TEAM.inbox=()=>[{id:"u1",title:"Oznámení týmu (ukázka)",text:"Tady se ukazují oznámení ze Správy týmu.",date:D.today()}];
  osoby();
};
window.OVBN_SAMPLE={items:[
 {id:"s1",type:"prilezitost",title:"Akce na investiční fond (ukázka)",text:"Smyšlená ukázka zprávy z OVB.",until:"2099-01-31",added:"2026-12-19"},
 {id:"s2",type:"novinka",title:"Nový produkt v nabídce (ukázka)",text:"Smyšlená ukázka novinky z OVB.",added:"2026-12-17"}]};
})();
