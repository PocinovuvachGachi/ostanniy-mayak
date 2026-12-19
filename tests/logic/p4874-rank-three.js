require('../harness')(`(()=>{
let fails=0,plans={};
const A=(ok,m)=>{if(!ok){fails++;console.log('FAIL',m)}};
const reload=()=>{const get=localStorage.getItem,raw=JSON.stringify(s);localStorage.getItem=()=>raw;load();localStorage.getItem=get};
for(const zone of Object.keys(AGEN_PROF))for(let seed=1;seed<=41;seed++){
  s=fresh();s.f.crab1=1;
  const id='t_'+zone+3,L=arenaGenerate({zone,rank:3,enc:ENC[id],seed,forceFail:seed===41});
  A(!!L,'розкладка або fallback '+zone);if(!L)continue;
  const start=()=>startFight(id,'T:'+zone+':3',L);
  start();let c=s.cb;const mods=arenaModPlan(c),kind=mods[0],startRound=kind==='mla'?2:1,e0=c.gen.entry;
  A(arenaModsBudgetOk(3,mods)&&mods.length===1,'придатний план '+zone+' '+seed);
  plans[zone+':'+kind]=(plans[zone+':'+kind]||0)+1;
  for(let i=0;i<startRound;i++)envTurn(c);
  const e=c.reactions?.[0];
  A(!!e&&e.due===startRound+1&&dist(e.x,e.y,e0.x,e0.y)>=4,'фактичне попередження далеко від виходу '+zone+' '+seed);
  if(!e)continue;
  const map=c.map.join('/'),x=e.x,y=e.y;
  A(tileAt(c,x,y)==='.'&&arenaStepCost(c,'walk',false,x,y)===1,'попередження без передчасної зміни '+zone);
  reload();c=s.cb;
  A(c.arenaMod3===kind&&arenaReactionAt(c,x,y)?.due===e.due,'reload до реакції '+zone);
  envTurn(c);
  const state=()=>kind==='wind'?arenaReactionAt(c,x,y)?.kind==='windOn':tileAt(c,x,y)===(kind==='tide'?'~':'m');
  A(state()&&arenaStepCost(c,'walk',false,x,y)===2&&tileAt(c,e0.x,e0.y)==='E','фактична спільна ціна кроку і вихід '+zone);
  reload();c=s.cb;A(state()&&c.arenaMod3===kind,'reload після ефекту '+zone);
  envTurn(c);if(kind==='wind')A(!arenaReactionAt(c,x,y)&&c.map.join('/')===map,'вітер не змінив рельєф '+zone);
  start();c=s.cb;A(c.arenaMod3===kind&&c.map.join('/')===map&&!c.reactions?.length,'повтор відтворює план, не старий стан '+zone);
}
console.log(JSON.stringify(plans));console.log('fails',fails);
})()`);
