/* Рубежі господарства: платні рішення прискорюють видобуток; відсутність обмежена. */
require('../harness.js')(`
let fails=0;function A(cond,msg){if(!cond){fails++;console.log('FAIL '+msg)}}
let raw;localStorage.getItem=()=>raw;localStorage.setItem=(k,v)=>{raw=v};
const state=()=>{s=fresh();Object.assign(s.f,{crab1:1,wreck:1});s.tabs.shore=1;s.tabs.tower=1;s.tab='shore';s.b.hearth=1;s.on.hearth=false;s.lastAct=Date.now()};
state();
const shop=FL.find(f=>f.id==='work'),view=FL.find(f=>f.id==='gallery'),study=FL.find(f=>f.id==='study');
A(!afford(shop.c)&&shoreWorkRate()===1&&shorePlantRate()===1,'початкова ставка й ціна майстерні');
const blank=JSON.stringify(s);
function awayFor(sec){const z=JSON.parse(blank);z.ts=Date.now()-sec*1000;raw=JSON.stringify(z);load();return [s.r.wood,s.r.ember,s.play,s.r.oil,s.r.scrap]}
const day=awayFor(7200),week=awayFor(21600),quick=awayFor(300);
A(Math.abs(day[0]-54)<.02&&Math.abs(day[1]-360)<.02&&day.slice(0,2).join()===week.slice(0,2).join(),'довгий офлайн обмежено 6 ефективними хвилинами');
A(quick[0]>0&&quick[0]<day[0]&&day[2]>=7200,'коротка перерва корисна; календар окремий');
const before=s.r.wood;load();A(s.r.wood===before,'reload не видає той самий офлайн ще раз');
s=JSON.parse(blank);save();
for(let i=0;i<6;i++){const z=JSON.parse(raw);z.ts-=5*60*1000;raw=JSON.stringify(z);load()}
const shortVisits=s.r.wood;
s=JSON.parse(blank);for(let i=0;i<180;i++)produce(10);
A(shortVisits>day[0]&&shortVisits<s.r.wood,'за спільні 30 хв регулярні заходи корисніші за довгу відсутність, а активне виробництво швидше');

state();s.pop=2;s.r.prov=21;
save();{const z=JSON.parse(raw);z.ts-=7200000;raw=JSON.stringify(z)}
load();A(s.r.prov===21,'за відсутності мешканці не списують запас припасів');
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
A(week[0]<view.c.wood&&week[3]<6&&week[4]<view.c.scrap,'саме раннє очікування не оплачує оглядову й ліхтар');
s.f.zinovii=1;s.ford={poles:1,steps:1,rope:1};s.tab='home';s.r.oil=0;s.r.fish=10;s.dlg=[];giveI('lamp');
act('holdOil');A(!s.r.oil,'олія для броду не доступна наперед, якщо каганець уже є');
s.f.signal=1;
for(let i=0;i<8;i++)act('holdOil');
A(s.r.oil===6&&s.r.fish===4&&!holdOilReady(),'Зиновій витоплює до ціни ліхтаря, не безмежно');
s.f.fordDone=1;A(shoreWorkRate()===5&&shorePlantRate()===4,'після броду наступна ставка');
s.b.traps=2;s.r.fish=capOf('fish')-6;s.trapCatch={pend:{k:'fish',q:4},n:1,b:0};
produce(30);A(s.r.fish<=capOf('fish')-4+1e-9,'пасивний вилов не займає місце особливого улову');
console.log('fails',fails)
`);
