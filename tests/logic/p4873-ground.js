/* P4.8.7.3: спільний опис клітинки не змінює поведінки чинних арен. */
require('../harness')(`(()=>{
let fails=0;
const A=(ok,m)=>{if(!ok){fails++;console.log('FAIL',m)}};
for(const [tile,blocked,swim,opaque,coverPct,steps] of [
  ['.',false,false,false,0,1],['E',false,false,false,0,1],
  ['~',false,true,false,0,2],['p',false,false,false,0,3],['v',false,false,false,0,2],['m',false,false,false,0,2],['f',false,false,true,0,1],
  ['+',true,false,false,25,1],['#',true,false,true,40,1],
]){
  const c={map:['.'+tile+'.'],hx:0,hy:0,u:[],fire:[]};
  A(solid(tile)===blocked&&canStand(c,1,0,'walk')===!blocked,tile+' прохідність');
  A(canStand(c,1,0,'swim')===swim,tile+' плавання');
  A(los(c,0,0,2,0)===!opaque,tile+' видимість');
  A(cover(c,2,0,0,0)===coverPct,tile+' укриття');
  A(arenaStepCost(c,'walk',null,1,0)===steps&&arenaStepCost(c,'fly',null,1,0)===1,tile+' вартість');
  A(costMap(c,0,0,'walk')[0][2]===(blocked?Infinity:steps+1),tile+' фактична карта руху');
  const path=cbPath(c,0,0,2,0,'walk');
  A(path.length===(blocked?0:3),tile+' шлях для анімації');
}
const c={map:['...'],hx:0,hy:0,fire:[{x:1,y:0}],u:[{hp:1,x:1,y:0,reinforced:1}]};
A(cover(c,2,0,0,0)===25,'закріплений предмет дає укриття');
A(arenaStepCost(c,'walk',null,1,0)===1&&arenaStepCost(c,'walk',{},1,0)===4,'оцінка вогню для ворога без зміни ціни героя');
const enc=ENC.t_pools2;
const L=arenaGenerate({zone:'pools',rank:2,enc,seed:123,comp:'pools_branch'});
const other=arenaGenerate({zone:'pools',rank:1,enc:ENC.t_pools1,seed:123,comp:'pools_branch'});
const coords=[];for(let y=0;y<L.map.length;y++)for(let x=0;x<L.map[y].length;x++)if(L.map[y][x]==='v')coords.push([x,y]);
A(coords.length===1&&!other.map.some(r=>r.includes('v')),'не більше одного прикладу, і лише з II');
A(!ARENA.pools.some(r=>r.includes('v')),'фіксовані карти без нової поверхні');
for(const [x,y] of coords){
  s=fresh();s.f.crab1=1;s.eq.weapon='oar';startFight('t_pools2','T:pools:2',L);
  const c=s.cb;
  A(foeStepC(c,'walk',x,y)===2&&foeStepC(c,'fly',x,y)===1,'ШІ використовує ту саму ціну');
  const cost=heroMoveMap(c)[y][x];c.ap=cost;
  act('c_cell',x+','+y);
  A(c.hx===x&&c.hy===y&&c.ap===0,'списано саме прогнозовану ціну');
  const old=localStorage.getItem,state=JSON.stringify(s);
  localStorage.getItem=()=>state;load();localStorage.getItem=old;
  A(s.cb&&tileAt(s.cb,x,y)==='v'&&s.cb.hx===x&&s.cb.hy===y&&s.cb.ap===0,'стан поверхні й руху зберігається після reload');
}
console.log('fails',fails)
})()`);
