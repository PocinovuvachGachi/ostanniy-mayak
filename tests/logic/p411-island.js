/* Перший етап. Нова гра, повернення й повторні перемоги. */
require('../harness.js')(`(()=>{
let fails=0,raw;
const A=(v,m)=>{if(!v){console.log('FAIL',m);fails++}};
localStorage.getItem=()=>raw;localStorage.setItem=(k,v)=>{raw=v};
const reset=()=>{s=fresh();s.lastAct=Date.now();NOGAP=0;popB=''};
reset();
A(!yardTrace()&&!fordStockHTML(),'без майбутніх підказок на старті');
act('quietLessons');act('blow');tutTick();
A(!s.dlg.length&&tutKnown('ember')&&tutIds().length===1,'урок у довіднику без вікна');
act('tutRead','ember');A(s.dlg[0]?.tut==='ember','урок читається на вимогу');s.dlg=[];
s.f.crabWarn=1;crabWarn();tutFight();
A(s.dlg[0]?.crabw&&s.dlg[0].btns.length===2,'вибір перед крабом збережено');
reset();s.f.looked=1;s.f.driftRack=1;
act('yardTrace','watch');A(!s.yardRead,'не можна зазирнути наперед');
act('yardTrace','rack');s.dlg=[];act('yardTrace','rack');save();load();
A(s.yardRead?.rack&&s.mom.filter(m=>m.ref==='yard:rack').length===1&&!yardTrace(),'одне спостереження після reload');
s.f.fordDone=1;s.b.hearth=1;s.f.wreck=1;
A(yardTrace()?.[0]==='fire','повернення з Причалу');
reset();s.f.looked=1;s.b.hearth=2;s.r.wood=100;s.b.smoke=1;s.r.fish=20;
act('keepStores');save();__adv(3600000);load();
A(s.keepStores&&s.r.wood>=100&&s.r.fish===20&&s.r.ember>0,'давні запаси лишилися, новий плавник дає жар');
const r=JSON.stringify(s.r);load();A(JSON.stringify(s.r)===r,'без повторного виробітку');
s.lastAct=Date.now()-130000;produce(60);A(s.r.wood>=100&&s.r.fish===20,'у фоні діє захист');
s.lastAct=Date.now();produce(5);A(s.r.fish<20,'після повернення цех працює');
reset();s.tab='shore';s.tabs.shore=1;s.f.fordSeen=1;s.floors.gallery=1;s.b.hearth=2;s.r.wood=81;popB='sh:ford';
act('fordStock','steps');A(!s.fordStock,'не можна зарезервувати приховану роботу');
act('fordStock','poles');A(fordStockTarget()?.id==='poles','вибрана робота');
s.reserveFree={hearth:1};flow(60,false,true);A(s.r.wood>=80,'навіть якщо звичайний резерв вимкнено');
save();load();A(reserveAmount('hearth','wood')===80,'резерв після завантаження');
s.dbgTide='low';A(fordPart('poles')&&!fordStockTarget()&&s.r.wood<2,'завершення витрачає та звільняє резерв');
for(const id of Object.keys(BGS)){
 reset();s.h.lvl=3;s.tabs.hero=1;s.nv.grow=1;s.h.hp=2;offerBg();act('bg',id);act('bg',id);
 A(s.h.hp===2+5*(BGS[id].a.con||0),'походження '+id)
}
reset();s.tabs.hero=1;s.tabs.shore=1;s.tab='shore';s.dbgTide='low';s.f.crab1=1;s.f.siege1=1;s.floors.gallery=1;s.threat=50;
terrS('pools').r1=1;terrS('pools').w1=1;
act('terrGo','pools:1');const c=s.cb;
for(const u of c.u.filter(v=>v.ai))kill(u);
const expected=Math.round(c.pXP*.35);
A(expected>0&&!c.log.some(l=>/[+][0-9]+ досвіду після/.test(l))&&!s.h.xp,'відкладений досвід без хибних чисел');
win(false);A(s.h.xp===expected&&s.threat<50&&s.dlg[0].gains.includes('+'+expected+' досвіду'),'журнал і підсумок, відступ Мли');
const paid=s.h.xp,th=s.threat;finishWin('T:pools:1');
A(s.h.xp===paid&&s.threat===th,'перемога зарахована один раз');
reset();s.f.quick=1;s.kills.smuggler=1;
A(!quickOk('whhall'),'не пропускаємо підкріплення');
s.tabs.hero=1;s.f.looked=1;s.kills.gull=1;Object.assign(s.h.a,{dex:8,con:8,per:8});giveI('sling');act('equip','sling');s.h.hp=maxHP();
quickFight('gulls','x');A(s.c.wins===1&&s.kills.gull>1,'швидка перемога врахована');
console.log('fails',fails)
})()`);
