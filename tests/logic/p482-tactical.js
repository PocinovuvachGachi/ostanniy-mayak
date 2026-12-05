require('../harness.js')(`
let fails=0,raw='';
const A=(ok,message)=>{if(!ok){fails++;console.log('FAIL',message)}};
localStorage.setItem=(_,value)=>{raw=value};
localStorage.getItem=()=>raw;
function arena(){
  s.dlg=[];
  startFight('crab1','test');
  const c=s.cb;
  c.map=['.......','.......','.......'];
  c.hx=1;c.hy=1;c.u=[mkUnit('crab',2,1,1)];c.sel=0;
  c.u[0].hp=c.u[0].max=500;
  setGrid(c);
  return [c,c.u[0]];
}
s=fresh();
let [c,u]=arena();
c.ap=0;
for(const a of ['c_focus','c_spend','c_will'])act(a,a==='c_will'?'strike':'5');
A(!focusOpen()&&!willOpen()&&!c.focus&&!c.focusSpend&&!rCombat().includes('Фокус'),'ресурси приховані до краба');
finishWin('crab1');
A(focusOpen()&&tutKnown('tacFocus')&&!willOpen(),'відкриття фокусу після перемоги');
s.floors.work=1;s.f.dryRack=1;giveI('sling');
A(tutKnown('tacWork')&&tutKnown('tacSling'),'навчання майстерні й пращі за чинними гейтами');
s.f.zinovii=1;tacticalProgress();
A(willNow()===2&&willMax()===2&&WILL_ACTIONS.strike.ready()&&!WILL_ACTIONS.breath.ready()&&!WILL_ACTIONS.absolute.ready(),'порятунок Зиновія');
s.cb=null;s.tab='home';s.f.looked=1;s.b.hearth=1;s.r.fish=2;s.r.wood=1;s.dlg=[];
act('brothLearn');
A(rcpKnown('willbroth')&&!s.tabs.kitchen&&!WILL_ACTIONS.breath.ready(),'раннє навчання без кухні');
const recipe=DISH.find(d=>d.id==='willbroth');
A(dishMethods(recipe).join() === 'звично, біля вогнища','книга рецептів показує ранній спосіб готування');
s.tabs.kitchen=1;
A(dishMethods(recipe).join() === 'звично','книга рецептів не пропонує мінігру для відвару');
delete s.tabs.kitchen;
s.dlg=[];act('cookp','willbroth');
A(has('willbroth')&&s.r.fish===0&&s.r.wood===0&&WILL_ACTIONS.breath.ready(),'перший відвар і витрати');
act('brothDrink');
A(has('willbroth')&&willNow()===2,'при повній волі відвар збережено');
s.will.value=0;const hp0=s.h.hp;
act('brothDrink');
A(!has('willbroth')&&willNow()===1&&s.h.hp===hp0,'відвар: рівно +1 воля, здоров’я без змін');
s.f.rats=1;
A(WILL_ACTIONS.absolute.ready(),'перемога у трюмі відкриває концентрацію');
s.floors.gallery=1;tacticalProgress();tacticalProgress();
A(willNow()===2&&willMax()===3,'Оглядова одноразово додає поточну та максимальну волю');
s.localProgress.kstudy={device:1};
for(const id of KS_DOCS){s.odd[id]=1;readOddDocument(id)}
tacticalProgress();tacticalProgress();
A(willNow()===3&&willMax()===4,'секрет після Оглядової');
s=fresh();s.localProgress.kstudy={device:1};
for(const id of KS_DOCS){s.odd[id]=1;readOddDocument(id)}
tacticalProgress();A(!willNow()&&!willMax(),'секрет чекає до порятунку');
s.f.zinovii=1;tacticalProgress();
A(willNow()===3&&willMax()===3,'відкладена нагорода зарахована');
s.floors.gallery=1;tacticalProgress();
A(willNow()===4&&willMax()===4,'секрет до Оглядової');
s.f.crab1=1;s.f.willBrothCooked=1;s.f.rats=1;s.eq.weapon='oar';
[c,u]=arena();
c.ap=0;Math.random=()=>.99;
act('c_will','toString');
act('c_will','breath');
A(willNow()===4,'немає списання при повному здоров’ї');
s.h.hp=maxHP()-9;giveI('willbroth');
act('brothDrink');A(has('willbroth')&&willNow()===4,'відвар заблокований у бою');
act('c_will','breath');
A(c.ap===0&&willNow()===3&&s.h.hp===maxHP()-9+Math.round(maxHP()*.25),'другий подих при 0 ОД');
s.h.a.per=5;
act('c_will','absolute');act('c_will','absolute');
A(c.focus===24&&c.ap===0&&willNow()===2,'концентрація працює при 0 ОД і відхиляє надлишок');
act('c_spend','20');
u.x=5;act('c_will','strike');
A(c.focus===24&&willNow()===2,'невалідна дальність нічого не списує');
u.x=2;u.hp=0;act('c_will','strike');
A(willNow()===2,'мертва ціль нічого не списує');
[c,u]=arena();c.ap=0;c.focus=24;u.focus=16;act('c_spend','20');
const hp=u.hp;act('c_will','strike');
A(willNow()===1&&c.ap===0&&c.focus===4&&u.hp<hp&&u.focus===10,'вольовий удар гарантовано влучає, збиває 6 фокусу й не витрачає ОД');
act('c_spend','5');act('c_will','strike');
A(willNow()===1&&focusMode(c)===20,'за браку обраного фокусу дія не замінює витрату');
act('c_spend','0');act('c_will','strike');
A(willNow()===0&&c.focus===7&&c.ap===0,'друга здібність в одному ході за 0 ОД, промах дає 3');
save();load();A(willNow()===0&&s.cb.focus===7,'воля і фокус активного бою переживають reload');
lose();tacticalProgress();__adv(600000);produce(60);
A(willNow()===0&&!s.cb,'поразка й час не повертають волю');
[c,u]=arena();
A(focusValue(c)===0&&focusValue(u)===0,'новий бій скидає фокус');
for(const spend of FOCUS_COSTS){
  c.ap=20;c.focus=24;u.hp=500;Math.random=()=>spend===20?.999:0;
  act('c_spend',String(spend));act('c_atk');
  A(c.focus===24-spend&&focusMode(c)===spend,'явна витрата '+spend);
}
A([0,5,10,15,20].map(n=>focusChance(50,n,97)).join()==='50,60,70,80,100'&&
  focusChance(95,15,97)===97&&focusChance(90,10,95)===95,'ступені точності і межі');
for(const [per,max] of [[0,20],[1,20],[2,21],[5,24]]){
  s.h.a.per=per;A(heroFocusMax()===max,'максимум за Сприйняття '+per);
}
s.eq.charm='spyglass';A(heroFocusMax()===26,'чинне Сприйняття включає спорядження');delete s.eq.charm;
c.focus=24;c.focusSpend=10;u.focus=12;save();load();
A(s.cb.focus===24&&s.cb.focusSpend===10&&s.cb.u[0].focus===12,'перезавантаження зберігає нові пункти й обрану витрату');
const legacy=JSON.parse(raw);delete legacy.cb.focusV;legacy.cb.focus=87;legacy.cb.focusSpend=75;legacy.cb.u[0].focus=39;
raw=JSON.stringify(legacy);load();
A(s.cb.focus===17&&s.cb.focusSpend===15&&s.cb.u[0].focus===7,'стара шкала активного бою перетворюється на пункти');
[c,u]=arena();
c.ap=2;c.focus=22;act('c_focus');A(c.ap===1&&c.focus===24,'зосередження');
act('c_focus');A(c.ap===1,'повний фокус не витрачає ОД');
u.focus=20;stunUnit(u);stunUnit(u);
A(u.focus===10,'повторний статус оглушення не списує двічі');
u.stun=0;u.focusMax=27;u.focus=27;Math.random=()=>.99;enemyAct(c,u);
A(u.focus===7,'індивідуальний максимум ворога не збільшує ціну гарантованого влучання');
u.focus=0;u.step=0;enemyAct(c,u);
A(u.focus===3,'ворог накопичує фокус після промаху');

[c,u]=arena();
c.map=['..#....','..#....','..#....'];
c.hx=1;c.hy=1;c.u=[mkUnit('harpooner',4,1,1)];u=c.u[0];setGrid(c);
u.pin=1;
A(cbThreat(c)===0,'укриття блокує стрільця');
u.t='scout';u.step=0;u.focus=20;
c.map=['.......','.......','.......'];c.smoke=1;
A(cbThreat(c)===0,'дим відсікає звичайний постріл');
enemyAct(c,u);A(u.focus===20,'постріл у дим не витрачає фокус');
c.smoke=0;
u.t='crab';u.step=0;u.pin=0;u.x=4;u.y=1;
c.map=['#######','#.~~.##','#######'];
A(cbThreat(c)===0,'ціна руху у воді не дозволяє дістати героя');
c.map=['#######','#....##','#######'];
A(cbThreat(c)>0,'та сама дальність по землі дозволяє атаку');
c.traps=[{x:2,y:1}];u.hp=1;
A(cbThreat(c)===0,'смертельний капкан на клітинці приземлення унеможливлює атаку');
c.traps=[];u.hp=u.max;
c.map=['#######','#..####','###.###'];
u.x=3;u.y=2;
A(cbThreat(c)===0,'закриті кути блокують діагональну траєкторію');
c.map=['.......','.......','.......'];u.t='scout';u.step=1;u.x=2;u.pin=0;
c.focus=20;enemyAct(c,u);A(c.focus===12,'пісок збиває 8');
c.map=['.......','.......','.......'];
u=mkUnit('leech',2,1,1);c.u=[u];
const ambush=cbForecast(c);
Math.random=()=>0;
const preAmbush=s.h.hp;
enemyAct(c,u);
A(ambush.possible>0&&preAmbush-s.h.hp===ambush.possible,'можлива шкода від засідки за поточної розстановки');
u=mkUnit(SHELL_WIN,4,2,1);c.u=[u];u.shellPhase='sweep';u.shellTarget=[c.hx,c.hy];c.smoke=1;c.focus=20;c.hidden=1;
const expected=cbForecast(c);
const before=s.h.hp;enemyAct(c,u);
A(expected.certain>0&&before-s.h.hp===expected.certain&&c.focus===14&&u.shellPhase==='open','гарантована зона крізь дим і тінь');

function enemyFixture(type,x=2){
  s=fresh();s.f.crab1=1;
  const [fight]=arena(),foe=mkUnit(type,x,1,1);
  fight.u=[foe];
  return [fight,foe];
}
for(const [type,x] of [['crab',2],['scout',4]]){
  for(const focus of [15,20]){
    [c,u]=enemyFixture(type,x);u.focus=focus;
    const forecast=cbForecast(c),damage=forecast.possible+forecast.certain,before=s.h.hp;
    A(damage>0&&(focus===20?forecast.certain===damage&&forecast.focusHits===1:
      forecast.possible===damage&&forecast.focusHits===0),'класифікація '+type+' '+focus);
    Math.random=()=>.999;enemyAct(c,u);
    A(before-s.h.hp===(focus===20?damage:0)&&u.focus===(focus===20?0:3),'виконання '+type+' '+focus);
  }
}
for(const focus of [15,20]){
  [c,u]=enemyFixture('scout',4);u.focus=focus;c.smoke=1;
  const before=s.h.hp;
  A(cbThreat(c)===0&&cbForecast(c).focusHits===0,'дим прибирає прогноз пострілу '+focus);
  enemyAct(c,u);
  A(s.h.hp===before&&u.focus===focus,'у диму немає влучання чи списання '+focus);
}
[c,u]=enemyFixture('crab');u.focus=20;
const scout=mkUnit('scout',4,1,1);scout.focus=20;
c.u.unshift(scout);
A(foeForecast(c,u).possible>0&&foeForecast(c,u).focusHits===1&&!foeForecast(c,u).certain,
  'пізніша атака з 20 фокусу залежить від попередньої дії');
c.u.shift();
s.eq.weapon='sabre';
A(cbForecast(c).possible>0&&!cbForecast(c).certain&&cbForecast(c).focusHits===1,'шабля може відбити точний удар');
let beforeIntercept=s.h.hp;Math.random=()=>0;enemyAct(c,u);
A(s.h.hp===beforeIntercept&&u.focus===0,'відбиття шаблею після списання 20 фокусу');

[c,u]=enemyFixture('crab');u.focus=20;
s.wolf={tr:{heel:1}};c.wcmd='heel';
const interceptor=mkUnit('wolfpet',1,2,1);c.u.push(interceptor);
A(cbForecast(c).possible>0&&!cbForecast(c).certain&&cbForecast(c).focusHits===1,'вовк може перехопити точний удар');
let guardHP=interceptor.hp;beforeIntercept=s.h.hp;enemyAct(c,u);
A(s.h.hp===beforeIntercept&&interceptor.hp<guardHP&&u.focus===20,'перехоплення вовком до списання фокусу');

[c,u]=enemyFixture('crab');u.focus=20;
const ally=mkUnit('militia',2,2,1);c.u.push(ally);
A(cbForecast(c).possible>0&&!cbForecast(c).certain,'ворог може обрати союзника замість героя');
guardHP=ally.hp;beforeIntercept=s.h.hp;enemyAct(c,u);
A(s.h.hp===beforeIntercept&&ally.hp<guardHP&&u.focus===20,'атака союзника перед кидком по героєві');
[c,u]=enemyFixture('crab',4);u.focus=20;c.u.push(mkUnit('militia',4,2,1));
A(cbThreat(c)===0,'віддалений ворог обирає сусіднього союзника');

for(const type of ['harpooner','heart']){
  for(const [distance,roll] of [[2,.999],[3,.999],[3,.1]]){
    [c,u]=enemyFixture(type,1+distance);u.hid=1;u.focus=20;
    const forecast=cbForecast(c),before=s.h.hp,damage=forecast.certain+forecast.possible;
    A(damage>0&&forecast.focusHits===0&&(distance===2?forecast.certain===damage:forecast.possible===damage),
      'прогноз засідки '+type+' на відстані '+distance);
    Math.random=()=>roll;enemyAct(c,u);
    const revealed=distance===2||roll<.35;
    A(!u.hid===revealed&&before-s.h.hp===(revealed?damage:0)&&u.focus===20,
      'фактичне розкриття '+type+' на відстані '+distance+' кидок '+roll);
  }
}
console.log('fails',fails);
`);
