require('../harness')(`(()=>{
let fails=0,covered=0;
const A=(ok,m)=>{if(!ok){fails++;console.log('FAIL',m)}};
const reload=()=>{const get=localStorage.getItem,raw=JSON.stringify(s);localStorage.getItem=()=>raw;load();localStorage.getItem=get};
const start=(seed,comp='mist_corr')=>{
  s=fresh();s.f.crab1=1;
  const L=arenaGenerate({zone:'mist',rank:2,enc:ENC.t_mist2,seed,comp});
  startFight('t_mist2','T:mist:2',L);return s.cb;
};
for(let seed=1;seed<=80;seed++){
  let c=start(seed);
  const original=c.map.join('/');
  envTurn(c);A(!c.reactions?.length,'перший хід без прогнозу '+seed);
  envTurn(c);
  const e=c.reactions?.[0];
  if(!e){
    A(!c.map.some((r,y)=>[...r].some((t,x)=>arenaFogSpot(c,x,y))),'немає коректної клітинки '+seed);
    continue;
  }
  covered++;
  const {x,y}=e;
  const axis=[[1,0],[0,1]].find(([a,b])=>[-1,1].every(m=>{
    const t=arenaTileTraits(tileAt(c,x+m*a,y+m*b));return !t.opaque&&!t.blocked;
  }));
  const [a,b]=axis,from=[x-a,y-b],to=[x+a,y+b];
  A(e.kind==='fogRise'&&e.due===3&&c.map.join('/')===original&&los(c,...from,...to),'видимість збережено весь хід попередження '+seed);
  reload();c=s.cb;
  A(arenaReactionAt(c,x,y)?.due===3&&c.map.join('/')===original,'після reload прогноз не пришвидшився '+seed);
  const hidden=c.u.find(u=>u.hid);
  envTurn(c);
  A(c.round===3&&tileAt(c,x,y)==='f'&&arenaReactionAt(c,x,y)?.due===5,'тимчасовий туман з’явився '+seed);
  A(!rangedAt(c,...from,4,...to)&&!rangedAt(c,...to,4,...from),'спільна геометрія блокує стрільбу в обидва боки '+seed);
  A(canStand(c,x,y,'walk')&&arenaStepCost(c,'walk',false,x,y)===1&&foeStepC(c,'walk',x,y)===1,'обом можна пройти за 1 ОД '+seed);
  A(!hidden||hidden.hid,'прихованого ворога не видано '+seed);
  reload();c=s.cb;envTurn(c);
  A(c.round===4&&tileAt(c,x,y)==='f'&&!los(c,...from,...to),'другий повний хід з туманом після reload '+seed);
  reload();c=s.cb;envTurn(c);
  A(c.round===5&&c.map.join('/')===original&&rangedAt(c,...from,4,...to)&&!c.reactions.length,'відновлено той самий огляд і карту '+seed);
  envTurn(c);A(!c.reactions.length,'самовільного повтору немає '+seed);
  c=start(seed);envTurn(c);envTurn(c);
  A(arenaReactionAt(c,x,y)?.due===3&&c.map.join('/')===original,'той самий прогноз у новому бою, без переносу туману '+seed);
}
A(covered>=65,'прогноз є на більшості валідних розкладок: '+covered+'/80');
let c=start(123,'mist_ring');envTurn(c);envTurn(c);envTurn(c);A(!c.reactions?.length,'інша композиція не отримує туман');
c=start(123);delete c.gen;const old=c.map.join('/');envTurn(c);envTurn(c);envTurn(c);
A(c.map.join('/')===old&&!c.reactions?.length,'фіксована арена не отримує туман');
c=start(123);envTurn(c);envTurn(c);c.reactions=[{kind:'fogRise',x:c.gen.entry.x,y:c.gen.entry.y,due:3}];
let bad=false;try{validateArena(c)}catch{bad=true}A(bad,'пошкоджений прогноз не накладає туман на вихід');
console.log('туман',covered+'/80');console.log('fails',fails);
})()`);
