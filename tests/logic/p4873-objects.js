/* P4.8.7.3: типізований ящик у процедурній схованці, дії й стан поточної версії. */
require('../harness')(`(()=>{
let fails=0;
const A=(ok,m)=>{if(!ok){fails++;console.log('FAIL',m)}};
const enc=ENC.t_stash2,inp={zone:'stash',rank:2,enc,seed:123,comp:'stash_cargo'};
const L=arenaGenerate(inp),O=L.objects?.[0];
A(O&&JSON.stringify(L)===JSON.stringify(arenaGenerate(inp)),'детерміноване розміщення');
A(!arenaGenerate({...inp,comp:'stash_broken'}).objects?.some(o=>o.t==='arenaCrate')&&!fixedLayout(enc).objects,'лише одна композиція II');
if(O){
  const {x,y}=O;
  const bad=(x,y)=>!arenaCheck({...L,objects:[{...O,x,y}]},enc,inp).ok;
  A(bad(...L.h)&&bad(L.meta.entry.x,L.meta.entry.y)&&bad(...L.positions[0]),'герой, вихід і вороги зарезервовані');
  s=fresh();s.f.crab1=1;s.eq.weapon='oar';startFight('t_stash2','T:stash:2',L);
  let c=s.cb,u=unitAt(c,x,y);
  A(u?.hp===12&&arenaObjectCover(u)===20&&isObj(u)&&!u.ai&&c.u.filter(v=>!isObj(v)).length===enc.e.length,'міцність і укриття без додавання ворогів');
  const line={map:['.....'],hx:4,hy:0,u:[{...u,x:2,y:0}],fire:[]};
  A(los(line,1,0,4,0)&&cover(line,1,0,4,0)===20&&!Number.isFinite(costMap(line,1,0,'walk')[0][2]),'низький ящик не перекриває огляд, але зупиняє ходу');
  const corridor={map:['##.##','.....','#####'],hx:0,hy:1,u:[{...u,x:2,y:0}],fire:[]};
  A(!coverDestination(corridor,corridor.u[0],2,1),'не можна відрізати прохід');
  // Для перевірки дій: порожня кімната з виходом поруч із ящиком.
  c.map=['.......','.......','E......','.......','.......'];c.hx=1;c.hy=2;c.u=[u,mkUnit(enc.e[0][0],6,4,1)];c.sel=0;u.x=0;u.y=1;c.ap=10;
  A(movableCover(c)[0]===u&&!coverDestination(c,u,0,2),'вихід не можна зайняти ящиком');
  s.h.a.int=4;s.h.trials={...s.h.trials,int:2};act('c_ab','shiftCover');
  const before=c.ap;act('c_cell','1,1');
  A(u.x===1&&u.y===1&&u.reinforced===1&&c.ap===before-2&&arenaObjectCover(u)===25,'переміщення й закріплення за 2 ОД');
  A(canVault(c,1,0),'низький ящик можна перестрибнути');
  u.hp=4;
  const old=localStorage.getItem,state=JSON.stringify(s);
  localStorage.getItem=()=>state;load();localStorage.getItem=old;
  c=s.cb;u=c&&unitAt(c,1,1);
  A(u?.hp===4&&u.reinforced&&arenaObjectCover(u)===25,'позиція, міцність і закріплення переживають reload');
  if(u){
    const rand=Math.random;
    Math.random=()=>.99;
    try{
      const hit=(type,w)=>{s.eq.weapon=w;return dmgTo(mkUnit(type,3,3,1),2,1,0,'m',{noXP:1})};
      A(hit('arenaCrate','axe')===hit('arenaCrate','oar')+2&&hit('rat','axe')===hit('rat','oar'),'рубаюча зброя змінює шкоду лише по ящику');
    }finally{Math.random=rand}
    const xp0=s.h.xp;dmgTo(u,100,1,0,'m');
    A(!unitAt(c,1,1)&&Number.isFinite(heroMoveMap(c)[1][1])&&!c.fire.length&&s.h.xp===xp0,'злам звільняє клітинку, без вибуху чи нагороди');
  }
  startFight('t_stash2','T:stash:2',L);
  A(unitAt(s.cb,x,y)?.hp===12&&!unitAt(s.cb,x,y).reinforced,'у наступній спробі ящик відновлено');
}
console.log('fails',fails)
})()`);
