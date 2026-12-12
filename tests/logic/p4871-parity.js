/* Еталон main 0ab04e9. Фіксовані дані та послідовність дій не залежать від SEED. */
require('../harness')(`(()=>{
const json=JSON.stringify;
let fails=0;
const A=(ok,m)=>{if(!ok){fails++;console.log('FAIL',m)}};
function digest(obj){
  let h=2166136261;
  for(const c of json(obj))h=Math.imul(h^c.charCodeAt(0),16777619);
  return (h>>>0).toString(16);
}
const maps=digest([ARENA,ENC]);
const random=Math.random,results=[];
for(const [enc,win] of [['rats','x'],['t_pools1','T:pools:1'],['fortyard','x'],['rsiege','rsiege'],['heart','x'],['drill','drill'],['raid','raid']]){
  let seed=7,calls=0;
  Math.random=()=>{calls++;seed=seed*16807%2147483647;return seed/2147483647};
  s=fresh();s.eq.weapon='oar';s.h.lvl=12;s.h.hp=999;s.dlg=[];s.f.siege1=1;
  if(enc==='raid'){s.raid=1;s.lure=1;s.pop=8;s.h.ft.leader=1;s.def={militia:2,palisade:3,dtraps:3,bell:1};raidResolve(true)}
  else startFight(enc,win);
  const c=s.cb;
  const snap=()=>[c.map,c.hx,c.hy,c.ap,s.h.hp,c.traps,c.u.map(u=>[u.t,u.x,u.y,u.hp,u.ai,u.role,u.int0,dist(u.x,u.y,c.hx,c.hy)]),cbForecast(c),calls];
  results.push(snap());
  if(enc!=='drill'){cAct('c_end');results.push(snap())}
}
Math.random=random;
const turns=digest(results);
A(maps==='4f37aad0','карти й зустрічі '+maps);
A(turns==='6e37c9d9','позиції, наміри, прогноз, ОД і RNG '+turns);
// Усі сценарні винятки зібрані явно. Вони не діють на передані розкладки.
const actual=[];
for(const [key,e] of Object.entries(ENC)){
  if(key==='raid')continue;
  const a=prepareArena(e);
  A(json(a.e)===json(e.e)&&json(a.h)===json(e.h)&&a.map!==ARENA[e.a],'копія '+key);
  for(const issue of arenaConflicts({map:a.map,hx:a.h[0],hy:a.h[1],u:e.e.map(([t,x,y])=>({t,x,y}))}))actual.push([key,...issue]);
}
A(json(actual)===json([['wraith','wraith',8,2,'#'],['fortpier','signal',10,3,'#'],['fortyard','medic',10,4,'#'],
 ...['poolcrab','t_pools1','t_pools2','t_pools3'].map(k=>[k,'crab',8,4,'#']),['t_wrecks1','crab',8,4,'+'],
 ['o_rift','crabLong',8,4,'#'],['rsiege','bld',2,1,'+'],['rsiege','wolf',9,4,'#']]),'точний список винятків');
let rejected=false;
try{prepareArena(ENC.rsiege,fixedLayout(ENC.rsiege))}catch{rejected=true}
A(rejected,'нова розкладка не успадковує винятків');
let raw;
localStorage.setItem=(_,v)=>raw=v;localStorage.getItem=()=>raw;
for(const level of [1,5,8,12]){
  s=fresh();s.h.lvl=level;s.f.siege1=level>1?1:0;s.raid=1;s.pop=9;s.h.ft.leader=1;s.b.pot=1;
  s.def={militia:2,palisade:3,dtraps:3,bell:1};raidResolve(true);
  const c=s.cb;c.round=3;c.ap=2;c.u[0].hp--;c.u[0].pin=1;c.broken=['pot'];c.fire=[{x:1,y:1,t:3}];arenaWrite(c,6,2,'.');
  A(c.u.filter(u=>u.x===3&&u.y===5&&u.t==='militia').length===2,'ополчення без перенесення');
  A(c.traps.some(u=>u.x===10&&u.y===2)&&tileAt(c,10,2)==='#','виняток набігу');
  const state=()=>json([s.cb.map,s.cb.hx,s.cb.hy,s.cb.round,s.cb.ap,s.cb.broken,s.cb.traps,s.cb.fire,s.cb.scenario,s.cb.u.map(u=>({...u,focus:u.focus||0})),s.h.hp,s.raid]);
  const old=state();save();delete ENC.raid;__adv(120000);
  let count=0;Math.random=()=>{count++;return .5};load();Math.random=random;
  A(s.cb&&state()===old&&!count,'reload набігу '+level+' RNG '+count);
  const n=c.u.length;envTurn(s.cb);
  A(s.cb.u.length===n+(level>=12?1:0),'хвиля після reload');
  save();load();envTurn(s.cb);A(s.cb.u.length===n+(level>=12?1:0),'без повтору хвилі');
  s.cb.over=level===5?'lose':'win';save();load();
  const done=()=>json([s.r.coin,s.r.scrap,s.c.wins,s.dmgB,s.raid,s.h.hp]);
  const end=done();load();
  A(!s.cb&&!s.raid&&s.dmgB.pot&&done()===end,'одноразове завершення '+level);
}
s=fresh();startFight('rsiege','rsiege');s.cb.round=2;save();load();envTurn(s.cb);
A(s.cb.u.length===ENC.rsiege.e.length+2,'облога Причалу');
arenaWrite(s.cb,1,3,'~');startFight('rsiege','rsiege');
A(json(s.cb.map)===json(ARENA.pierv),'нова карта');
console.log('fails',fails);
})()`);
