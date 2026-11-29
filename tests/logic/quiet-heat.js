/* P4.6.4d: тихий жар — уроки, великий казан хранителя, смачне замовлення Зиновію, паралельна робота, офлайн. */
require('../harness.js')(String.raw`
(()=>{
let failures=0;
const A=(ok,m)=>{if(!ok){failures++;console.log('FAIL',m)}};
let raw,now=Date.now();
Date.now=()=>now;
localStorage.getItem=()=>raw;
localStorage.setItem=(k,v)=>{raw=v};
const drain=()=>{while(s.dlg.length)act('dlgok')};
const tick=seconds=>{for(let n=0;n<seconds;n++){now+=1000;kitchenOrderTick();quietPotTick()}};
const setup=()=>{
  s=fresh();popB='';MG=null;NOGAP=1;orderResumeRequired=false;document.hidden=false;
  Object.assign(s.tabs,{shore:1,tower:1,kitchen:1,hero:1});
  Object.assign(s.f,{looked:1,zinovii:1,people:1});s.mst.zinovii=1;s.b.hearth=1;
  s.rcp={ash:1,soup:1};s.r.fish=40;s.r.wood=60;s.r.scrap=30;s.c.cook=3;
  s.tab='tower';s.tt='kitchen';
};
const equip=()=>{kitchenPlanTick();act('kitchenSetupTalk');drain();act('kitchenSetup')};

// Урок юшки: лише після облаштування, одноразово, без випадковості.
setup();quietPlanTick();
A(!s.f.quietOffer?.soup&&!rKitchen().includes('quietLesson'),'до облаштування кухні уроку немає');
equip();A(s.f.kitchenEquipped,'кухню облаштовано');
quietPlanTick();
A(s.f.quietOffer.soup&&!s.f.quietOffer.ash&&rKitchen().includes('Тихий жар: юшка'),'перший урок — юшка, риба в золі чекає');
const fish0=s.r.fish,wood0=s.r.wood,cook0=s.c.cook;
act('quietLesson','soup');
A(quietKnown('soup')&&s.inv.soup_t===1&&s.r.fish===fish0-3&&s.r.wood===wood0-1&&s.c.cook===cook0+1,'урок: одна оплата, смачна порція, знання, зараховано приготування');
drain();act('quietLesson','soup');A(s.inv.soup_t===1&&s.r.fish===fish0-3,'повторного уроку немає');
quietPlanTick();A(!s.f.quietOffer.ash,'урок риби в золі — лише після самостійної смачної юшки');

// Перерваний урок повертає сировину (перезавантаження під час вправи).
setup();equip();quietPlanTick();s.quietLesson='soup';s.r.fish-=3;s.r.wood-=1;const f1=s.r.fish;save();load();
A(s.r.fish===f1+3&&!quietKnown('soup')&&!s.quietLesson,'перерваний урок повертає сировину без знання');

// Великий казан хранителя.
setup();equip();quietPlanTick();act('quietLesson','soup');drain();
const fishA=s.r.fish;s.r.fish=fishA;
act('quietCook','soup');
A(s.quietPot?.id==='soup'&&s.r.fish===fishA-3,'тихий жар хранителя списує ціну на старті');
act('quietCook','soup');A(s.r.fish===fishA-3,'один великий казан — одна страва');
act('cookp','ash');act('cook','ash');A(!has('ash')&&s.r.fish===fishA-3,'поки казан зайнятий, інші способи на ньому чекають');
tick(44);A(s.quietPot&&s.inv.soup_t===1,'44 с — ще томиться');
tick(1);A(!s.quietPot&&s.inv.soup_t===2&&s.c.quietSoup===1,'45 с — смачна юшка в торбі, лічильник для другого уроку');
tick(10);A(s.inv.soup_t===2,'видача рівно один раз');
act('cookp','ash');A(s.inv.ash===1,'казан знову вільний');
// Скасування повертає все.
const fishC=s.r.fish;act('quietCook','soup');tick(20);act('quietCancel');
A(!s.quietPot&&s.r.fish===fishC&&s.inv.soup_t===2,'зняти з жару: сировина повна, порції немає');
// У бою готове чекає кінця бою.
drain();act('quietCook','soup');startFight('rats','x');tick(60);
A(s.quietPot&&s.inv.soup_t===2,'у бою порція не видається');
s.cb=null;tick(1);A(!s.quietPot&&s.inv.soup_t===3,'після бою порція в торбі');
// Офлайн: розпочата порція завершується рівно один раз.
drain();act('quietCook','soup');save();now+=600000;load();
A(!s.quietPot&&s.inv.soup_t===4,'офлайн розпочата порція готова');
load();A(s.inv.soup_t===4,'повторне завантаження не дублює');

// Нестача сировини: великий казан не стартує й нічого не списує.
drain();const keep=s.r.fish;s.r.fish=2;act('quietCook','soup');A(!s.quietPot&&s.r.fish===2,'без сировини тихий жар не починається');s.r.fish=keep;
// Урок риби в золі відкривається після самостійної смачної юшки.
drain();quietPlanTick();A(s.f.quietOffer.ash&&rKitchen().includes('Тихий жар: риба в золі'),'другий урок відкрито');
drain();const cap0=satietyCap();act('quietLesson','ash');drain();
A(quietKnown('ash')&&s.inv.ash_t===1&&satietyCap()===cap0+1,'урок риби в золі додає одиницю ситості');

// Смачне замовлення Зиновію паралельно з великим казаном.
const fishP=s.r.fish;
drain();act('kitchenOrder','ash:2:t');act('quietCook','soup');
A(s.kitchenOrder?.q==='t'&&s.quietPot?.id==='soup'&&s.r.fish===fishP-6,'обидва казани стартують незалежно, кожен платить свою порцію');
tick(45);A(s.kitchenOrder.ready===1&&!s.quietPot&&s.inv.soup_t===5,'45 с: перша смачна порція Зиновія й юшка хранителя');
A(s.r.fish===fishP-9,'друга порція Зиновія оплачена на її початку');
tick(45);act('kitchenOrderCollect');
A(s.inv.ash_t===3&&!s.kitchenOrder,'замовлення видає смачні порції');
const cookZ=s.c.cook;act('kitchenOrder','ash:1:t');tick(45);act('kitchenOrderCollect');
A(s.c.cook===cookZ,'замовлення не прискорює пиріг');
drain();s.r.fish+=20;act('kitchenOrder','ash:1');tick(30);act('kitchenOrderCollect');A(s.inv.ash===2,'звичайне замовлення лишається 30 с і звичайної якості');

// Смачна якість недоступна для неосвоєної страви, а збереження без q працює як раніше.
setup();equip();act('kitchenOrder','soup:1:t');A(!s.kitchenOrder,'без освоєння смачного замовлення немає');
s.kitchenOrder={id:'soup',left:1,ready:1,until:0};save();load();
A(s.kitchenOrder&&s.kitchenOrder.q===''&&s.kitchenOrder.ready===1,'старе замовлення без якості зберігається');
act('kitchenOrderCollect');A(s.inv.soup===1&&!s.inv.soup_t,'старе замовлення видає звичайну порцію');
s.kitchenOrder={id:'soup',left:0,ready:1,until:0,q:'t'};save();load();
A(s.kitchenOrder.q==='','збережена смачна якість без освоєння не вмикається');

console.log('fails',failures);
})();
`);
