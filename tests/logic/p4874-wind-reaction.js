require('../harness')(`(()=>{
let fails=0;
const A=(ok,m)=>{if(!ok){fails++;console.log('FAIL',m)}};
const reload=()=>{const get=localStorage.getItem,raw=JSON.stringify(s);localStorage.getItem=()=>raw;load();localStorage.getItem=get};
const start=(seed,comp='nets_shoal')=>{
  s=fresh();s.f.crab1=1;
  const L=arenaGenerate({zone:'nets',rank:2,enc:ENC.t_nets2,seed,comp});
  startFight('t_nets2','T:nets:2',L);return s.cb;
};
for(let seed=1;seed<=40;seed++){
  let c=start(seed);
  const map=c.map.join('/'),entry=c.gen.entry;
  envTurn(c);
  const [e,f]=c.reactions||[];
  A(e?.kind==='windRise'&&f?.kind==='windRise'&&c.reactions.length===2,'рівно дві клітинки попередження '+seed);
  if(!e||!f)continue;
  const {x,y}=e;
  A(dist(x,y,entry.x,entry.y)>=4&&arenaStepCost(c,'walk',false,x,y)===1,'вхід і хід попередження без штрафу '+seed);
  reload();c=s.cb;
  A(arenaReactionAt(c,x,y)?.due===2,'попередження після reload '+seed);
  envTurn(c);
  A(foeStepC(c,'walk',x,y)===2&&foeStepC(c,'fly',x,y)===2&&foeStepC(c,'swim',x,y)===1,'однаковий штраф наземному й літаючому ШІ '+seed);
  reload();c=s.cb;
  c.hx=f.x;c.hy=f.y;c.u=[];c.ap=6;
  A(heroMoveMap(c)[y][x]===2,'прогноз руху героя 2 ОД '+seed);
  heroMove(x,y);A(c.hx===x&&c.hy===y&&c.ap===4,'фактично списано 2 ОД '+seed);
  envTurn(c);envTurn(c);
  A(!c.reactions.length&&c.map.join('/')===map&&tileAt(c,entry.x,entry.y)==='E'&&foeStepC(c,'walk',x,y)===1,'порив ущух і не змінив карту '+seed);
  c=start(seed);envTurn(c);
  A(arenaReactionAt(c,x,y)?.kind==='windRise','та сама смуга в новій спробі '+seed);
}
let c=start(123,'nets_huts');envTurn(c);envTurn(c);A(!c.reactions?.length,'інша композиція без пориву');
c=start(123);delete c.gen;envTurn(c);envTurn(c);A(!c.reactions?.length,'фіксований постачальник без пориву');
c=start(123);envTurn(c);c.reactions.pop();
let bad=false;try{validateArena(c)}catch{bad=true}A(bad,'одинокий тайл пориву в збереженні не валідний');
console.log('fails',fails);
})()`);
