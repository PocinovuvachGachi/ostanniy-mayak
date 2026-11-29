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
FOOD_FX.tst_guard={n:'Тест: захист',kind:'fight',d:'тест',unit:()=>'боїв'};
FOOD_FX.tst_act={n:'Тест: дії',kind:'action',d:'тест',unit:()=>'дій'};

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

console.log('fails',failures);
})();
`);
