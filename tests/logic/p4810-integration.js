require('../harness')(`(()=>{
let fails=0;const A=(v,m)=>{if(!v){fails++;console.log('FAIL',m)}},J=JSON.stringify;
function base(){s=fresh();s.tabs.hero=1;s.f.looked=1;s.f.quick=1;s.kills.gull=1;
  Object.assign(s.h.a,{dex:6,con:5,per:6});giveI('sling');act('equip','sling');s.h.hp=maxHP()}
function quick(withArti){base();const a=artiW();a.mounts={inner:1,keeper:1};a.heart=1;a.eq=withArti?['heart']:[];
  fxAdd({id:'tide',left:1,w:2,p:3});let rnd=11;Math.random=()=>{rnd=(Math.imul(rnd,1664525)+1013904223)>>>0;return rnd/4294967296};
  A(quickOk('gulls')&&!quickOk(SHELL_WIN),'швидкий бій для знайомих, не Панцирник');
  quickFight('gulls','x');A(s.h.fx.tide?.left===1&&a.eq.join()===(withArti?'heart':''),'швидкий бій не витрачає бонус і не змінює комплект');
  A(s.wm.throw>0,'дійсна перемога з активною пращею');return J([s.h.hp,s.h.lvl,s.h.xp,s.wm,s.kills,s.r,s.inv])}
A(quick(true)===quick(false),'той самий результат швидкого бою з артефактом і без');
base();const a=artiW();a.mounts={inner:1};a.stone='resolve';A(!artiPracticeHint(),'до другого кріплення немає підказки');
a.mounts.keeper=1;A(artiHeroHTML().includes('arti-practice')&&!artiR3Ready(),'підказка веде до чинної вправи, не обходить умову');
s.h.practice={guard:20};A(!artiPracticeHint()&&artiR3Ready(),'після практики підказка зникає, відкриття не блокується');
a.heart=1;a.eq=['heart'];A(artiCap()===2&&artiUsed()===2&&!!artiEquipWhy('resolve'),'серце займає обидві комірки на I');
a.eq=['resolve'];A(artiSane().join()==='resolve'&&artiHas('heart'),'ситуативний вибір не забирає артефакт з колекції');
console.log('fails',fails)})()`);
