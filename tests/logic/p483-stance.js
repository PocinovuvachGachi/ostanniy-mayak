require('../harness.js')(`(()=>{
let fails=0;
function check(ok,label){if(!ok){fails++;console.log('FAIL',label)}}
function fight(){
  s=fresh();s.f.crab1=1;startFight('rats','test');const c=s.cb;
  c.hx=1;c.hy=1;c.map=['.......','.......','.......'];c.hidden=0;
  c.u=[mkUnit('crab',2,1,1)];c.u[0].focus=20;setGrid(c);return c;
}
let c=fight();c.dodges=1;const hp=s.h.hp;
check(cbThreat(c)===0,'ухилення перекриває точність');
enemyAct(c,c.u[0]);check(s.h.hp===hp&&!c.dodges&&c.u[0].focus===0,'вартість гарантованого удару й витрата реакції');
c=fight();Math.random=()=>.999;c.dodges=1;c.u[0].focus=0;enemyAct(c,c.u[0]);check(c.dodges===1,'звичайний промах зберігає ухилення');
c=fight();s.h.ft.breath=1;c.guard=3;const damage=cbThreat(c),before=s.h.hp;
enemyAct(c,c.u[0]);check(before-s.h.hp===damage&&c.breath===1,'прогноз із щитом та больовим порогом');
s=fresh();s.h.a.con=4;s.f.crab1=1;s.f.zinovii=1;s.f.looked=1;s.tab='home';s.nv.grow=1;
for(let i=0;i<4;i++){practiceLesson('guard');while(s.dlg.length)act('dlgok')}
check(stanceRank('guard')===1&&s.h.hp===25&&!s.h.xp&&!s.h.ft.breath,'тренування зберігає HP, досвід та незалежність таланту');
s.h.a.con=3;check(stanceRank('guard')===0,'стійка призупинена');s.h.a.con=4;check(stanceRank('guard')===1,'стійка повернулась');
s.f.horpyna=1;doTrial('con');doTrial('con');check(trainedFour('con'),'природне завдання');
s.h.a.con=3;check(!trainedFour('con'),'поріг призупинено без втрати опанування');
s=fresh();s.h.a.per=4;s.nv.grow=1;s.f.tideSeen=1;s.tab='shore';doTrial('per');doTrial('per');
check(trainedFour('per')&&!s.h.ft.eye&&!s.h.stances,'незалежність порога');
c=fight();s.h.a.per=4;s.h.trials={per:2};let u=c.u[0];c.sel=0;c.ap=8;
const chance=meleeCh(u);act('c_ab','analyze');check(c.ap===7&&u.markTurns===2&&meleeCh(u)>=chance,'аналіз видимої цілі');
Math.random=()=>.999;act('c_atk');check(!u.markTurns,'спостереження витрачене на наступній атаці');
c=fight();s.h.a.str=4;s.h.trials={str:2};c.sel=0;c.ap=4;u=c.u[0];const oldHP=u.hp;
act('c_ab','lightPush');check(u.x===3&&u.hp===oldHP&&!u.stun&&c.ap===2,'поштовх без зіткнення');
c=fight();s.h.a.dex=4;s.h.trials={dex:2};c.map=['.......','..+....','.......'];c.u=[mkUnit('crab',6,1,1)];c.ap=4;
act('c_ab','vault');act('c_cell','3,1');check(c.hx===3&&c.ap===2,'переступити тільки низьку перешкоду');
c=fight();s.h.a.str=7;s.h.trials={str7:2};c.map=['.......','..+....','.......'];c.u=[mkUnit('crab',6,1,1)];c.ap=4;
act('c_ab','breakCover');act('c_cell','2,1');check(tileAt(c.a,2,1)==='.','опанований поріг сім відкриває прохід');
c=fight();s.h.a.int=4;s.h.trials={int:2};c.u=[mkUnit('barrel',2,1,1),mkUnit('crab',6,1,1)];c.ap=5;
act('c_ab','shiftCover');act('c_cell','2,2');check(c.u.length===2&&c.u[0].y===2&&c.u[0].reinforced&&c.ap===3,'укриття переміщено з існуючого предмета');
console.log('fails',fails)
})()`);
