require('../harness')(`(()=>{
let fails=0;
const A=(ok,m)=>{if(!ok){fails++;console.log('FAIL',m)}};
const reload=()=>{const get=localStorage.getItem,state=JSON.stringify(s);
  localStorage.getItem=()=>state;load();localStorage.getItem=get};
const opts={zone:'wrecks',rank:2,enc:ENC.t_wrecks2,seed:123,comp:'wrecks_deck'};
let L=arenaGenerate(opts),y=L.map.findIndex(r=>r.includes('p')),x=L.map[y]?.indexOf('p');
A(y>=0&&L.map.join('').split('p').length===2&&!L.positions.some(([xx,yy])=>xx===x&&yy===y),'один настил поза стартовими позиціями');
A(!arenaGenerate({...opts,comp:'wrecks_stern'}).map.some(r=>r.includes('p'))&&!ARENA.shoal.some(r=>r.includes('p')),'тільки процедурна палуба II');
if(y>=0){
  s=fresh();s.f.crab1=1;s.eq.weapon='oar';startFight('t_wrecks2','T:wrecks:2',L);
  const c=s.cb,cost=heroMoveMap(c)[y][x];
  A(foeStepC(c,'walk',x,y)===3&&foeStepC(c,'fly',x,y)===1&&Number.isFinite(cost),'ціна героя та прогноз ШІ');
  c.ap=cost;act('c_cell',x+','+y);
  A(c.hx===x&&c.hy===y&&c.ap===0,'ціна маршруту збігається з фактичним списанням');
  reload();
  A(s.cb&&s.cb.ap===0&&tileAt(s.cb,x,y)==='p','перезавантаження на настилі');
}
const inp={zone:'nests',rank:2,enc:ENC.t_nests2,seed:123,comp:'nests_boulders'};
L=arenaGenerate(inp);const O=L.objects?.[0];
A(O?.t==='arenaBoulder'&&arenaCheck(L,inp.enc,inp).ok,'безпечна позиція брили');
A(!arenaGenerate({...inp,comp:'nests_foot'}).objects,'не відкривається в інших композиціях');
if(O){
  s=fresh();s.f.crab1=1;s.eq.weapon='oar';startFight('t_nests2','T:nests:2',L);
  const c=s.cb,u=unitAt(c,O.x,O.y);
  A(u?.hp===28&&arenaObjectCover(u)===40,'параметри високого укриття');
  c.map=['.......','.......','E......','.......','.......'];
  c.hx=1;c.hy=2;c.u=[u,mkUnit(inp.enc.e[0][0],6,4,1)];c.sel=0;c.ap=10;u.x=2;u.y=2;
  s.h.a.int=4;s.h.trials={int:2};
  A(!los(c,1,2,4,2)&&los(c,1,2,2,2)&&cover(c,1,2,4,3)===40,'пряма закрита, сама брила видима, збоку лишається захист');
  A(!canVault(c,3,2)&&!canLeap(c,3,2)&&!abOk('brace',u)&&!abOk('shiftCover',u),'висоту і нерухомість не можна обійти діями');
  const old=Math.random;Math.random=()=>.99;
  try{
    const hit=(t,w)=>{s.eq.weapon=w;return dmgTo(mkUnit(t,4,3,1),5,1,0,'m',{noXP:1})};
    A(hit('arenaBoulder','oar')===hit('arenaBoulder','axe')+2&&hit('rat','oar')===hit('rat','axe'),'дробильна зброя має бонус лише по каменю');
  }finally{Math.random=old}
  u.hp=7;reload();
  const c2=s.cb,b=c2&&unitAt(c2,2,2);
  A(b?.hp===7&&!los(c2,1,2,4,2),'частково пошкоджена брила після reload');
  if(b){dmgTo(b,100,1,0,'m');
    A(los(c2,1,2,4,2)&&Number.isFinite(heroMoveMap(c2)[2][2])&&!c2.fire.length,'злам відкриває огляд і шлях без вибуху')}
}
console.log('fails',fails)
})()`);
