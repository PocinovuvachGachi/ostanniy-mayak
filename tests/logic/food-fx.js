/* P4.6.4e: місткість ситості та спільний реєстр харчових бонусів.
   У блоці 1 справжній бонус лише один (Бадьорість). Співіснування різних бонусів перевіряємо
   тестовими записами реєстру — у грі їх немає. */
require('../harness.js')(String.raw`
(()=>{
let failures=0;
const A=(ok,m)=>{if(!ok){failures++;console.log('FAIL',m)}};
let raw,now=Date.now();
Date.now=()=>now;
localStorage.getItem=()=>raw;
localStorage.setItem=(k,v)=>{raw=v};
const drain=()=>{while(s.dlg.length)act('dlgok')};
const setup=()=>{
  s=fresh();popB='';MG=null;NOGAP=1;
  Object.assign(s.tabs,{tower:1,kitchen:1,hero:1});s.tab='hero';s.ht='gear';
  Object.assign(s.f,{looked:1,zinovii:1});s.mst.zinovii=1;s.b.hearth=1;s.nv.bag=1;
  s.h.hp=10;
};
// Тестові бонуси інших типів (лише в цьому сценарії).
FOOD_FX.tst_guard={n:'Тест: захист',on:'fight',d:()=>'тест'};
FOOD_FX.tst_act={n:'Тест: дії',on:'fish',d:()=>'тест'};

// Формула місткості: основа 4 + Тіло понад 2 + облаштована кухня + освоєні способи.
setup();A(satietyCap()===4,'основа 4');
s.h.a.con=4;A(satietyCap()===6,'Тіло 4 дає +2');
s.f.kitchenEquipped=1;A(satietyCap()===7,'облаштована кухня +1');
s.quiet={soup:1,ash:1};A(satietyCap()===9,'два освоєні тихі жари +2');
A(satietyParts().map(p=>p[0]).join('|')==='Основа|Тіло|Облаштована кухня|Тихий жар: юшка зиновія|Тихий жар: риба в золі','джерела місткості видно');

// Кілька різних бонусів у межах місткості; бадьорість від справжньої страви.
setup();s.h.a.con=3;s.f.kitchenEquipped=1;// місткість 6
fxAdd({id:'tst_guard',left:2,w:2});fxAdd({id:'tst_act',left:5,w:1});
giveI('pie');act('use','pie');
A(s.h.fx.ap1?.left===3&&satietyUsed()===6&&!has('pie')&&s.h.hp===maxHP(),'три різні бонуси співіснують у межах 6');
const hero=rHero();
A(hero.includes('Ситість: 6 з 6')&&hero.includes('Бадьорість')&&hero.includes('займає 3')&&hero.includes('fxDropAsk'),'картка героя показує місткість і бонуси');

// Переповнення: лікування доступне, бонус не додається, гравець підтверджує втрату.
s.h.hp=10;giveI('dried');act('use','dried');
A(has('dried')&&s.dlg[0]?.btns?.[0]?.[1]==='useConfirm'&&s.dlg[0].body.includes('уже діє'),'перед втратою бонусу — підтвердження');
act('dlgok');A(has('dried')&&s.h.hp===10,'«Не їсти» нічого не змінює');
act('use','dried');act('useConfirm','dried');
A(!has('dried')&&s.h.hp===20&&s.h.fx.ap1.left===3&&satietyUsed()===6,'з’їдено заради лікування, бонуси без змін');

setup();fxAdd({id:'tst_guard',left:2,w:3});s.h.hp=1;giveI('pie');act('use','pie');
A(s.dlg[0]?.body.includes('Бракує ситості: зайнято 3 з 4')&&has('pie'),'переповнення пояснює зайняте й залишок');
act('useConfirm','pie');A(!has('pie')&&s.h.hp===maxHP()&&!s.h.fx.ap1&&s.h.fx.tst_guard,'переповнення: лікування є, інші бонуси не видалено');
// Однаковий бонус: слабший не замінює, сильніший замінює й звільняє вагу.
setup();s.f.kitchenEquipped=1;s.h.hp=1;// місткість 5
giveI('pie');act('use','pie');giveI('dried');s.h.hp=1;act('use','dried');
A(s.dlg[0]?.body.includes('уже діє'),'слабша бадьорість не замінює сильнішу');act('useConfirm','dried');
A(s.h.fx.ap1.left===3&&s.h.fx.ap1.w===3,'сила й тривалість не накопичуються');
setup();s.h.hp=1;giveI('dried');act('use','dried');giveI('pie_t');act('use','pie_t');
A(s.h.fx.ap1.left===4&&s.h.fx.ap1.w===3&&satietyUsed()===3,'смачний пиріг замінює в’ялену рибу: 4 бої, вага 3');

// Бій: заряд на старті, вага тримається до кінця бою, у бою бонус не додається, лікування доступне.
setup();s.h.hp=5;giveI('dried');act('use','dried');
startFight('rats','x');A(s.cb.ap===maxAP()+1&&s.h.fx.ap1.left===0&&satietyUsed()===2,'останній заряд: +1 ОД, вага ще зайнята');
fxTidy();A(s.h.fx.ap1,'у бою вага не звільняється');
giveI('pie');s.belt.push('pie');const hp0=s.h.hp,ap0=s.cb.ap;act('c_item','pie');
A(!has('pie')&&s.h.hp===Math.min(maxHP(),hp0+25)&&s.cb.ap===ap0-1&&s.h.fx.ap1.left===0,'у бою пиріг лише лікує, бонус не додається');
act('fxDropAsk','ap1');A(!s.dlg.length,'у бою відмовитися не можна');
s.cb=null;fxTidy();A(!s.h.fx.ap1&&satietyUsed()===0,'після бою вагу звільнено');
// Втеча й повтор: кожен бій — новий заряд.
setup();giveI('pie');s.h.hp=1;act('use','pie');
startFight('rats','x');s.cb=null;fxTidy();startFight('rats','x');
A(s.h.fx.ap1.left===1,'втеча й повтор: два бої — два заряди');s.cb=null;

// Свідома відмова поза боєм: з підтвердженням, без повернення страви.
act('fxDropAsk','ap1');A(s.dlg[0]?.btns?.[0]?.[1]==='fxDrop','відмова просить підтвердження');
act('fxDrop','ap1');A(!s.h.fx.ap1&&!has('pie')&&!s.dlg.length,'бонус знято, страву не повернуто');
act('fxDrop','ap1');A(!s.h.fx.ap1,'без діалогу відмова не спрацьовує');

// Збереження: стан живе в s.h.fx, без подвоєння.
setup();giveI('pie');s.h.hp=1;act('use','pie');fxAdd({id:'tst_act',left:4,w:1});save();load();load();
A(s.h.fx.ap1.left===3&&s.h.fx.tst_act.left===4&&satietyUsed()===4,'save/load не змінює бонусів');
s.h.fx.bogus={left:2,w:9};s.h.fx.ap1.left=0;save();load();
A(!s.h.fx.bogus&&!s.h.fx.ap1,'невідомий чи вичерпаний запис прибирається');

// Міграція старої ситості: без обрізання, навіть понад місткість.
setup();s.h.buf={full:7,regen:{rate:.2,left:30}};const old=JSON.parse(JSON.stringify(s));raw=JSON.stringify(old);load();
A(s.h.fx.ap1.left===7&&s.h.fx.ap1.w===3&&!('full' in s.h.buf)&&s.h.buf.regen.left===30,'buf.full → Бадьорість на 7 боїв, юшка ціла');
setup();s.h.buf={full:1};raw=JSON.stringify(s);load();A(s.h.fx.ap1.left===1&&s.h.fx.ap1.w===2,'один бій — вага 2');
setup();s.h.buf={full:0};raw=JSON.stringify(s);load();A(!s.h.fx.ap1&&!('full' in s.h.buf),'нульова ситість не створює бонусу');

// Чисте лікування не обмежене місткістю.
setup();s.h.a.con=2;fxAdd({id:'tst_guard',left:9,w:4});s.h.hp=1;giveI('soup');giveI('ash');
act('use','ash');act('use','soup');A(s.h.hp===13&&activeRegen()&&!s.dlg.length,'риба в золі й юшка при повній ситості');

// Рев'ю #165 (1): reload посеред бою зберігає вагу останнього заряду.
setup();giveI('dried');s.h.hp=5;act('use','dried');startFight('rats','x');save();load();
A(s.cb&&s.h.fx.ap1?.left===0&&satietyUsed()===2,'reload активного бою тримає вагу останнього заряду');
s.cb=null;fxTidy();A(!s.h.fx.ap1,'після бою вагу звільнено');
// (2): fxDrop перевіряє id підтвердженої кнопки.
setup();fxAdd({id:'tst_guard',left:2,w:2});fxAdd({id:'tst_act',left:2,w:1});act('fxDropAsk','tst_guard');act('fxDrop','tst_act');
A(s.h.fx.tst_act&&s.h.fx.tst_guard&&s.dlg.length===1,'чужий id не знімає бонус');act('fxDrop','tst_guard');A(!s.h.fx.tst_guard&&s.h.fx.tst_act,'підтверджений id знімає');

// (4): узагальнений бонус — сила, тривалість, вага; страва без лікування.
setup();s.f.kitchenEquipped=1;s.h.hp=maxHP();
IT.tst_meal={n:'Тестова страва',use:'food',fx:{id:'guard',p:6,left:1,w:2}};IT.tst_meal_t={n:'Тестова смачна',use:'food',fx:{id:'guard',p:9,left:1,w:2}};
IT.tst_long={n:'Тестова довга',use:'food',fx:{id:'guard',p:6,left:3,w:2}};
giveI('tst_meal');act('use','tst_meal');
A(!has('tst_meal')&&s.h.fx.guard?.p===6&&s.h.hp===maxHP(),'страва без HP працює за повного здоров’я');
A(foodEffectsText(IT.tst_meal,'tst_meal').includes('захист 6')&&foodEffectsText(IT.tst_meal,'tst_meal').includes('ситість 2'),'опис бере силу й вагу з реєстру');
giveI('tst_long');act('use','tst_long');A(!s.dlg.length&&s.h.fx.guard.left===3&&!has('tst_long'),'тієї самої сили довший замінює');
drain();
giveI('tst_meal_t');act('use','tst_meal_t');A(s.h.fx.guard.p===9&&!s.dlg.length,'сильніший замінює');
giveI('tst_meal');act('use','tst_meal');A(s.dlg[0]?.body.includes('уже діє')&&!s.dlg[0].btns&&has('tst_meal')&&s.h.fx.guard.p===9,'слабша страва без лікування: пояснення, не витрачається');drain();
startFight('rats','x');A(s.cb.shield===9&&s.h.fx.guard.left===0,'захист на початку бою');
s.cb.shield=9;const before=s.h.hp;const x=fxShield(s.cb,5);A(x===0&&s.cb.shield===4,'захист поглинає шкоду');
A(fxShield(s.cb,7)===3&&s.cb.shield===0,'залишок шкоди проходить');
giveI('tst_meal');act('use','tst_meal');A(has('tst_meal'),'у бою страву без лікування не з’їсти');
s.cb=null;fxTidy();

// Перший крок і влучність через стан бою.
setup();fxAdd({id:'step',left:1,w:2,p:1});fxAdd({id:'aim',left:1,w:2,p:10});startFight('rats','x');
A(s.cb.freeStep===1&&s.cb.aim===10,'перший крок і влучність увімкнено на бій');
{const c=s.cb,ap=c.ap,D=costMap(c,c.hx,c.hy,'walk');let cell=null;for(let y=0;y<c.map.length&&!cell;y++)for(let x=0;x<c.map[0].length;x++)if(D[y][x]===2&&canStand(c,x,y,'walk')&&!unitAt(c,x,y)){cell=[x,y];break}
 if(cell){heroMove(cell[0],cell[1]);A(c.ap===ap-1&&!c.freeStep,'перший хід на 2 клітинки коштує 1 ОД');}else A(false,'немає клітинки для перевірки ходу');
 const ap2=c.ap;const D2=costMap(c,c.hx,c.hy,'walk');let cell2=null;for(let y=0;y<c.map.length&&!cell2;y++)for(let x=0;x<c.map[0].length;x++)if(D2[y][x]===1&&canStand(c,x,y,'walk')&&!unitAt(c,x,y)){cell2=[x,y];break}
 if(cell2){heroMove(cell2[0],cell2[1]);A(c.ap===ap2-1,'другий хід без знижки')}}
const u=s.cb.u.find(v=>!isObj(v)&&!EN[v.t].ally);const ch1=shotCh(u);s.cb.aim=0;A(shotCh(u)===Math.max(5,ch1-10)||ch1===95,'влучність +10 в. п. у формулі');
s.cb=null;fxTidy();

// Дослідницькі заряди: лише успішні дії.
setup();Object.assign(s.f,{rod:1,wreck:1});s.r.fish=0;s.r.scrap=0;fxAdd({id:'catch',left:2,w:3,p:1});fxAdd({id:'salvage',left:1,w:3,p:1});
act('fishing');A(s.r.fish===2&&s.h.fx.catch.left===1,'закидання: +1 риба й один заряд');
act('fishing');A(s.r.fish===2&&s.h.fx.catch.left===1,'на відновленні закидання — заряд цілий');
s.cd={};s.r.fish=capOf('fish');act('fishing');A(s.h.fx.catch.left===1,'повний кошик — заряд цілий');
s.r.fish=0;s.cd={};act('fishing');A(s.r.fish===2&&!s.h.fx.catch.left,'останній заряд');fxTidy();A(!s.h.fx.catch,'вичерпаний бонус звільняє місце');
act('scrapw');A(s.r.scrap===2&&!s.h.fx.salvage.left,'розбір: +1 брухт');act('scrapw');A(s.r.scrap===2,'на відновленні розбору бонусу немає');

// (3): безвтратне повернення сировини тихого жару при повному кошику.
setup();Object.assign(s.f,{kitchenEquipped:1});s.tab='tower';s.tt='kitchen';s.rcp={soup:1};s.quiet={soup:1};s.r.fish=capOf('fish');s.r.wood=5;
act('quietCook','soup');const paidFish=s.r.fish;add('fish',10);A(s.r.fish===capOf('fish'),'за повного кошика новий улов не вміщується');
act('quietCancel');A(s.r.fish===capOf('fish')+3&&s.r.wood===5,'скасування повертає все, навіть понад кошик (нічого не створено)');
add('fish',5);A(s.r.fish===capOf('fish')+3,'надлишок не росте від нового улову');

console.log('fails',failures);
})();
`);
