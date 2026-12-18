/* P4.8.7.3: спільний опис клітинки не змінює поведінки чинних арен. */
require('../harness')(`(()=>{
let fails=0;
const A=(ok,m)=>{if(!ok){fails++;console.log('FAIL',m)}};
for(const [tile,blocked,swim,opaque,coverPct,steps] of [
  ['.',false,false,false,0,1],['E',false,false,false,0,1],
  ['~',false,true,false,0,2],['f',false,false,true,0,1],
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
console.log('fails',fails)
})()`);
