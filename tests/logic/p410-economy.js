/* Рубежі господарства: платні рішення прискорюють видобуток; офлайн працює за весь час відсутності. */
require('../harness.js')(`
let fails=0;function A(cond,msg){if(!cond){fails++;console.log('FAIL '+msg)}}
let raw;localStorage.getItem=()=>raw;localStorage.setItem=(k,v)=>{raw=v};
const state=()=>{s=fresh();Object.assign(s.f,{crab1:1,wreck:1});s.tabs.shore=1;s.tabs.tower=1;s.tab='shore';s.b.hearth=1;s.on.hearth=false;s.lastAct=Date.now()};
state();
const shop=FL.find(f=>f.id==='work'),view=FL.find(f=>f.id==='gallery'),study=FL.find(f=>f.id==='study');
A(!afford(shop.c)&&shoreWorkRate()===1&&shorePlantRate()===1,'початкова ставка й ціна майстерні');
const blank=JSON.stringify(s);
function awayFor(sec){const z=JSON.parse(blank);z.ts=Date.now()-sec*1000;raw=JSON.stringify(z);load();return [s.r.wood,s.r.ember,s.play,s.r.oil,s.r.scrap]}
const two=awayFor(7200),day=awayFor(86400),week=awayFor(604800),quick=awayFor(300),halfHour=awayFor(1800);
const near=(a,b)=>Math.abs(a-b)<.03;
A(near(two[0],432)&&near(day[0],5184)&&near(week[0],36288),'нарахування за дві години, добу й тиждень без ліміту');
A(near(day[1],0)&&day[2]===7200&&near(quick[0],18),'погашене вогнище не генерує жару, коротка перерва і окремий календар');
const before=s.r.wood;load();A(s.r.wood===before,'reload не видає той самий офлайн ще раз');
s=JSON.parse(blank);save();
for(let i=0;i<6;i++){const z=JSON.parse(raw);z.ts-=5*60*1000;raw=JSON.stringify(z);load()}
const shortVisits=s.r.wood;
s=JSON.parse(blank);for(let i=0;i<180;i++)produce(10);
A(near(halfHour[0],108)&&near(shortVisits,halfHour[0])&&shortVisits<s.r.wood,'один довгий захід і шість коротких дають однаково; активне виробництво швидше');

// Перший уловлювач відкриває джерело палива, вогнище не генерує власний плавник.
NOGAP=0;s=fresh();
produce(30);A(s.r.ember===10&&s.r.wood===0,'жарина без дій дає лише початкові 10 жару');
checks();act('look');act('tab','shore');const t0=s.r.ember;produce(30);
A(s.r.ember===t0&&s.r.wood===0,'після огляду таймер не дає жару чи плавника');
s.r.wood=10;act('bld','hearth');A(!s.b.hearth&&s.r.wood===10,'до уловлювача вогнище не збудувати');s.r.wood=0;
act('gather');__adv(1001);act('gather');act('driftRack');
A(!s.f.driftRack&&s.r.wood===2,'на березі немає окремої будови');
act('tab','home');act('driftRack');
A(s.f.driftRack&&s.r.wood===0&&!s.b.hearth,'уловлювач побудовано з двох зібраних гілок');
produce(80);A(near(s.r.wood,12)&&s.r.ember===t0,'до вогнища є окремий пасивний плавник');
act('tab','home');act('bld','hearth');produce(10);
A(s.b.hearth===1&&s.r.ember>t0&&near(s.r.wood,2.3),'вогнище спалює саме плавник із берега');
act('tog','hearth');const apag=s.r.ember;produce(60);
A(s.r.ember===apag&&near(s.r.wood,11.3),'погашене вогнище не дає жару; уловлювач далі працює');
NOGAP=1;

state();s.f.looked=1;s.b.smoke=1;s.r.wood=100;s.r.fish=20;s.r.prov=99.99;
produce(1);A(near(s.r.wood,100.14)&&near(s.r.fish,19.98)&&s.r.prov===100,'коптильня не спалює зайву сировину при майже повній коморі');

state();s.f.looked=1;s.floors.work=1;s.b.boom=1;s.pop=1;s.wk.boom=1;s.r.prov=.1;
const oldNow=Date.now;let fixedTime=Date.now();Date.now=()=>fixedTime;
save();const hungry=raw;fixedTime+=300000;load();const once=s.r.wood;
raw=hungry;fixedTime=JSON.parse(hungry).ts;for(let i=0;i<30;i++){fixedTime+=10000;load()}
A(Math.abs(s.r.wood-once)<1e-8&&s.r.prov===.1,'за ті ж п’ять хвилин 30 входів не дають бонусу; їжу не списано');Date.now=oldNow;

state();s.b.forge=1;s.f.horpyna=1;s.r.scrap=90;s.r.ember=300;
A(rates().scrap===0&&forgeScrapReserve()===90,'кузня береже відомий запас для Оглядової');
s.f.fordSeen=1;s.floors.gallery=1;
A(forgeScrapReserve()===6,'відомі вішки не потребують брухту');
s.ford={poles:1};A(forgeScrapReserve()===42,'тепер захищені сходинки, а не всі майбутні роботи');
s.reserveFree.forge=1;A(reserveAmount('forge','scrap')===0,'гравець може відключити захист кузні');

// Повернення зі збереження не змінює усталені правила тренування й читання.
state();s.tabs.hero=1;s.rs.tactics=1;s.r.wood=21;s.r.scrap=10;act('bld','dummy');
A(s.b.dummy===1,'манекен збудовано звичайною дією');
save();const trainingStart=raw;
function lapse(sec){const z=JSON.parse(raw);z.ts-=sec*1000;raw=JSON.stringify(z);load()}
function heroXP(){return [s.h.lvl,s.h.xp,s.h.pts]}
lapse(7200);const longPractice=heroXP();
A(longPractice[0]===4&&longPractice[2]===3,'дві години на манекені дають ті самі три рівні, що у попередній версії');
load();A(JSON.stringify(heroXP())===JSON.stringify(longPractice),'reload не повторює тренування');
raw=trainingStart;lapse(10800);A(JSON.stringify(heroXP())===JSON.stringify(longPractice),'старий двогодинний ліміт діє лише для тренування, не для виробництва');
raw=trainingStart;for(let i=0;i<8;i++)lapse(900);
A(s.h.lvl===longPractice[0]&&near(s.h.xp,longPractice[1])&&s.h.pts===longPractice[2],'короткі перерви не дають бонусу до тренування за ті ж дві години');

state();s.r.lore=50;s.rs.currents=1;s.floors.study=1;act('rs','order');
A(s.rd==='order','читання починається звичайною дією');
save();__adv(600000);load();
A(s.rd==='order'&&near(s.rdp.order,240),'за 10 хвилин відсутності читання додає 4 хвилини, без другого множника 40%');
const readProgress=s.rdp.order;load();A(s.rdp.order===readProgress,'reload не повторює читання');
__adv(610000);load();A(s.rs.order&&s.rd==='','довше дослідження завершується після достатнього часу');

state();s.pop=2;s.r.prov=21;
save();{const z=JSON.parse(raw);z.ts-=7200000;raw=JSON.stringify(z)}
load();A(s.r.prov===21,'за відсутності мешканці не списують запас припасів');
state();s.b.smoke=1;s.r.fish=40;s.r.prov=99;
save();{const z=JSON.parse(raw);z.ts-=86400000;raw=JSON.stringify(z)}
load();A(near(s.r.prov,100)&&near(s.r.fish,38),'довгий офлайн-цикл цеху не витрачає рибу понад місце в коморі');
state();let activeStart=s.r.wood;
for(let i=0;i<50;i++){__adv(1001);act('gather')}
A(s.r.wood-activeStart>=50&&s.r.ember===0,'активний збір працює від старту');
s.r.ember=shop.c.ember;s.r.scrap=shop.c.scrap;act('floor','work');
A(s.floors.work&&shoreWorkRate()===1&&shorePlantRate()===1.5,'куплена майстерня змінює темп');
const b=BD.find(x=>x.id==='boom');s.r.wood=b.base.wood;act('bld','boom');
A(Math.abs(flow(60,true).wood-36)<.001,'загорожа справді дає 27 дерева за хвилину поверх 9 базових');
s.f.horpyna=1;s.tabs.hero=1;for(const k in view.c)s.r[k]=view.c[k];act('floor','gallery');
A(s.floors.gallery&&shoreWorkRate()===3&&shorePlantRate()===2.5,'оглядова прискорює виробництво далі');
A(shop.c.wood<view.c.wood&&view.c.wood<study.c.wood&&shop.c.scrap<view.c.scrap&&view.c.scrap<study.c.scrap,'ціни ростуть між рубежами');
A(week[3]<6&&week[4]<view.c.scrap,'навіть тиждень не дає олію чи брухт без їхніх джерел');
s.f.zinovii=1;s.ford={poles:1,steps:1,rope:1};s.tab='home';s.r.oil=0;s.r.fish=10;s.dlg=[];giveI('lamp');
act('holdOil');A(!s.r.oil,'олія для броду не доступна наперед, якщо каганець уже є');
s.f.signal=1;
for(let i=0;i<8;i++)act('holdOil');
A(s.r.oil===6&&s.r.fish===4&&!holdOilReady(),'Зиновій витоплює до ціни ліхтаря, не безмежно');
// Жаровні використовують лише надлишок, поки остання робота на броді ще не виконана.
s.f.siege1=1;s.def.brazier=1;s.on.brazier=true;s.raid=0;s.cb=null;
s.r.oil=5;mlaAdd(1);A(s.r.oil===5&&!brazierBurning()&&fordOilReady(),'жаровня не витрачає недобраний запас і не додає олії');
act('holdOil');A(s.r.oil===6,'дією Зиновія добирається реальна міра');
mlaAdd(40);A(s.r.oil===6&&!brazierBurning(),'жаровня не з’їдає витоплену олію до оплати ліхтаря');
s.r.oil=7;A(brazierBurning(),'надлишок живить жаровні');mlaAdd(2);A(s.r.oil===6,'надлишок витрачено, шість мір лишилися');
s.f.fordSeen=1;s.dbgTide='low';const lamp=FORD.find(p=>p.id==='lamp');
for(const [k,v] of Object.entries(lamp.c))s.r[k]=v;
A(fordPart('lamp')&&s.r.oil===0&&!fordLampOilReserve(),'ліхтар штатно сплачує олію і знімає резерв');
s.r.oil=1;mlaAdd(1);A(s.r.oil<1,'після завершення броду розхід звичайний');
s.f.fordDone=1;A(shoreWorkRate()===5&&shorePlantRate()===4,'після броду наступна ставка');
s.b.traps=2;s.r.fish=capOf('fish')-6;s.trapCatch={pend:{k:'fish',q:4},n:1,b:0};
produce(30);A(s.r.fish<=capOf('fish')-4+1e-9,'пасивний вилов не займає місце особливого улову');
console.log('fails',fails)
`);
