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
console.log('fails',fails)
})()`);
