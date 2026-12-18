require('../harness')(`(()=>{
let fails=0,covered=0;
const A=(ok,m)=>{if(!ok){fails++;console.log('FAIL',m)}};
const reload=()=>{const get=localStorage.getItem,raw=JSON.stringify(s);localStorage.getItem=()=>raw;load();localStorage.getItem=get};
const start=(seed,comp='pools_flood')=>{
  s=fresh();s.f.crab1=1;
  const L=arenaGenerate({zone:'pools',rank:2,enc:ENC.t_pools2,seed,comp});
  startFight('t_pools2','T:pools:2',L);return s.cb;
};
for(let seed=1;seed<=80;seed++){
  let c=start(seed);
  const original=c.map.join('/'),entry=c.gen.entry;
  A(!c.reactions?.length,'не тоне до першого ходу '+seed);
  envTurn(c);
  const e=c.reactions?.[0];
  if(!e){
    A(!c.map.some((r,y)=>[...r].some((t,x)=>arenaTideSafe(c,x,y))),'пропущено придатну клітинку '+seed);
    continue;
  }
  covered++;
  const {x,y}=e;
  A(c.round===1&&e.due===2&&c.reactions.length===1&&arenaTideSafe(c,x,y)&&c.map.join('/')===original,'прогноз на хід без зміни карти '+seed);
  A(dist(x,y,entry.x,entry.y)>=4&&arenaStepCost(c,'walk',false,x,y)===1&&foeStepC(c,'walk',x,y)===1,'старт і правила сухого кроку захищено '+seed);
  reload();c=s.cb;
  A(arenaReactionAt(c,x,y)?.kind==='tide'&&c.map.join('/')===original,'reload прогнозу '+seed);
  c.fire.push({x,y,t:3});envTurn(c);
  A(c.round===2&&tileAt(c,x,y)==='~'&&!c.reactions.length&&!c.fire.length,'вода настала один раз і згасила вогонь '+seed);
  A(tileAt(c,entry.x,entry.y)==='E'&&canStand(c,x,y,'walk')&&arenaStepCost(c,'walk',false,x,y)===2&&foeStepC(c,'walk',x,y)===2,'зміна ціни 1→2 для героя й ШІ, а не блокування '+seed);
  const final=c.map.join('/');reload();c=s.cb;envTurn(c);envTurn(c);
  A(c.map.join('/')===final&&!c.reactions.length,'після reload нема повторного підйому '+seed);
  c=start(seed);envTurn(c);
  A(arenaReactionAt(c,x,y)?.due===2&&c.map.join('/')===original,'повтор відновлює рельєф без зміни прогнозу '+seed);
}
A(covered>=65,'приплив трапляється в більшості цільових композицій: '+covered+'/80');
let c=start(123,'pools_branch');envTurn(c);envTurn(c);A(!c.reactions?.length,'інша композиція без цього припливу');
c=start(123);delete c.gen;const old=c.map.join('/');envTurn(c);envTurn(c);A(c.map.join('/')===old&&!c.reactions?.length,'фіксована арена без нових подій');
c=start(123);envTurn(c);c.reactions=[{kind:'tide',x:c.gen.entry.x,y:c.gen.entry.y,due:2}];
let bad=false;try{validateArena(c)}catch{bad=true}A(bad,'пошкоджене збереження не може затопити E');
console.log('приплив',covered+'/80');
console.log('fails',fails);
})()`);
