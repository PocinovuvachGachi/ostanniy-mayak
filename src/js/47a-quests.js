/* Журнал завдань (P4.6, #170). Декларативний реєстр поверх чинних умов (GO, SQ, CH, прапорці).
   Умови прогресу не дублюються: кожна ціль читає наявний стан гри. Журнал нічого не видає й не запускає.
   Стан гравця — лише s.qj: факти «вже бачив/завершено» (щоб історія не зникала), закріплення й налаштування UI. */
const QCATS=[['main','Головні'],['side','Другорядні'],['task','Доручення'],['personal','Особисті']];
// Вигляд типів: піктограма, назва в однині для картки й назва групи; колір — у стилях (.qc-<тип>), завжди разом із текстом.
const QTYPE={main:{ico:'q_main',one:'Головне завдання'},side:{ico:'q_side',one:'Другорядне завдання'},task:{ico:'q_task',one:'Доручення'},
  personal:{ico:'q_personal',one:'Особиста історія'}};
// Фільтри списку: «Усі» (групами за типом), кожен тип, «Завершені» (архів). Збережений вибір — s.qj.cat.
const QVIEWS=['all',...QCATS.map(c=>c[0]),'done'];
const QPIN_MAX=3;
const qjs=()=>s.qj||(s.qj=questFresh(false));
function questFresh(newPlayer){return {v:1,seen:{},done:{},pin:[],unpinned:{},cat:'all',open:{},arch:{},panel:0,auto:newPlayer?0:1,sync:newPlayer?0:1}}

// Ціль: id, t — текст (без майбутнього), vis/done — чинні умови, need — 'req' (без неї не пройти; перевірено за кодом,
// див. QUESTS.md) або 'opt', hint — уже відома зачіпка/лічильник, to — чинні дії для природного індикатора [{a,i}].
const qG=(id,i,o={})=>({id,t:GO[i][0],vis:GO[i][1],done:GO[i][2],go:i,need:'req',...o});
const qS=(id,i,o={})=>({id,t:SQ[i][3],vis:SQ[i][1],done:SQ[i][2],sq:i,need:'opt',...o});
const qLA=(...ids)=>ids.map(i=>({a:'la',i}));
const qGoTo=(...ids)=>ids.map(i=>({a:'go',i}));
const martinName=()=>s.f.zinovii?'«Мартина»':'великого уламка';
// Подія на березі вже з'явилася (без lowWater, тож без залежності від годинника).
const shfSeen=id=>!!s.f[id]||s.shf===id&&!!SHF[id];
const shfObj=(id,t,extra={})=>({id:'q.'+id.replace('drown1','drown'),t,vis:()=>shfSeen(id),done:()=>!!s.f[id],need:'req',to:[{a:'shfgo',i:id}],...extra});
const deckP=()=>s.localProgress?.deck||{};
const QUESTS=[
  {id:'main.ember',cat:'main',t:()=>'Жарина й берег',chapters:['c1','c2'],final:()=>!!s.f.fordDone,
    d:()=>'Повернути життя маяку й берегу під ним, а тоді знайти шлях за протоку.',
    parts:[
      {id:'ember',t:()=>'Жарина',obj:[qG('q.look',0,{to:[{a:'look'}]}),qG('q.hearth',1,{hint:()=>driftRackBuilt()?'':'Збери дві гілки на березі. Місце для уловлювача видно праворуч у вкладці «Вогнище».',to:[{a:'driftRack'},{a:'bld',i:'hearth'}]}),qG('q.rod',2,{to:[{a:'craft',i:'rod'},{a:'fishing'}]})]},
      {id:'shore',t:()=>s.f.zinovii?'Берег і «Мартин»':'Берег і уламки',obj:[
        qG('q.work',3,{to:[{a:'floor',i:'work'}]}),
        shfObj('zinovii',()=>s.f.zinovii?'Врятувати людину на уламку щогли.':'Допомогти людині на уламку щогли.'),
        {id:'q.deck',t:()=>`Оглянути палубу ${martinName()}.`,vis:()=>!!s.f.deckSeen,done:()=>!!deckP().hatch,need:'req',to:[{a:'zoneEnter',i:'deck'},{a:'zoneAct',i:'deck:hatch'}]},
        {id:'q.hatch',t:()=>'Звільнити люк від важкої балки.',vis:()=>!!deckP().hatch,done:()=>!!deckP().openHatch,need:'req',
          hint:()=>s.portableWinch?.restored||deckP().beamMoved?'':'Сама балка не зрушить.',
          to:[{a:'winchTalk'},{a:'craft',i:'winchRestore'},{a:'zoneEnter',i:'deck'},{a:'zoneAct',i:'deck:install'},{a:'zoneAct',i:'deck:pull'},{a:'zoneAct',i:'deck:openHatch'}]},
        {id:'q.hold',t:()=>s.localProgress?.hold?.visited||s.f.rats?'Упоратися з пацюками в трюмі.':`Освітити й оглянути трюм ${martinName()}.`,vis:()=>!!deckP().openHatch,done:()=>!!s.f.rats,need:'req',
          hint:()=>!s.f.rats&&!holdLight()?'Унизу темно: без світла не спуститися.':'',to:[{a:'zoneEnter',i:'hold'},{a:'zoneAct',i:'hold:rats'},{a:'craft',i:'lamp'}]},
        shfObj('tracks',()=>'Роздивитися сліди на мокрому піску.'),
        shfObj('drown1',()=>'Розібратися з постаттю, що виходить із туману.'),
        shfObj('horpyna',()=>'Допомогти людям на плоту біля каміння.')]},
      {id:'ford',t:()=>'Брід',obj:[
        qG('q.gallery',4,{to:[{a:'floor',i:'gallery'}]}),
        {id:'q.siege',t:()=>'Пережити перший напад Мли.',vis:()=>!!s.f.mlaNote,done:()=>!!s.f.siege1,need:'req',to:[{a:'raidGo'}]},
        {id:'q.signal',t:()=>'Відповісти вогнем через протоку.',vis:()=>!!s.f.siege1&&!!s.f.fordSeen&&(!s.f.fordDone||!!s.f.signal),done:()=>!!s.f.signal,need:'req',to:[{a:'fordSignal'}]},
        {id:'q.ford',t:()=>'Позначити брід на відпливі.',vis:()=>!!s.f.fordSeen,done:()=>!!s.f.fordDone,need:'req',
          hint:()=>s.f.fordDone?'':`Позначено частин: ${fordN()}.`,to:[{a:'bpop',i:'sh:ford'},{a:'ford'}]}]}]},
  {id:'main.light',cat:'main',t:()=>'Вогонь маяка',chapters:['c3','c4','c5','c7'],final:()=>!!s.f.won,
    d:()=>'Дізнатися, що сталося з Остапом, і знову запалити великий вогонь.',
    parts:[
      {id:'village',t:()=>KN('village')?'Гнилий Причал':'За протокою',obj:[qG('q.chaika',5,{vis:()=>!!s.met.levko||KN('chaika')||s.pages.includes(2),to:qGoTo('chaika')}),qG('q.people',6,{to:qGoTo('village')}),
        qS('q.herbs',0,{need:'req',to:[...qLA('village.hut.give','cliffs.slope.herb'),...qGoTo('cliffs')]}),
        qS('q.nets',1,{need:'req',to:[...qLA('bay.deep.eel','village.pier.report'),...qGoTo('bay')]}),
        qS('q.boat',2,{need:'req',to:qLA('village.pier.boat','village.pier.boat2')}),
        qS('q.rumours',3,{need:'req',to:qLA('village.tavern.pay','village.tavern.talk2','village.tavern.riddle')})]},
      {id:'study',t:()=>'Кабінет Остапа',obj:[qG('q.study',7,{to:[{a:'floor',i:'study'},...qLA('village.hut.key')]}),qG('q.ostap',9,{to:[...qGoTo('fort'),...qLA('fort.prison.key','fort.prison.pick')]}),
        qG('q.wick',10,{to:[...qLA('reef.crypt.wick'),...qGoTo('reef')]}),qS('q.crypt',10,{need:'req',vis:()=>!!s.visited?.reef,to:qGoTo('reef')})]},
      {id:'light',t:()=>'Світло',obj:[qG('q.shards',8,{to:qLA('cliffs.gorge.stash','cave.depth.brute','fort.tower.talk','fort.tower.fight')}),qG('q.lens',11,{to:[{a:'craft',i:'lens'}]}),
        qG('q.beacon',12,{to:[{a:'rs',i:'beacon'}]}),qG('q.lantern',13,{to:[{a:'floor',i:'lantern'}]}),qG('q.lit',14,{to:[{a:'mirror'}]})]}]},
  {id:'main.mla',cat:'main',t:()=>'Серце Мли',chapters:['c8','c9','c10'],final:()=>!!s.f.won2,
    d:()=>'Маяк лише відігнав Млу. Треба знайти, звідки вона береться.',
    parts:[
      {id:'sails',t:()=>'Вітрила',obj:[qG('q.marta',15,{to:qLA('village.harbor.talk')}),qG('q.zakhar',16,{to:[...qGoTo('shipisle'),...qLA('shipisle.yard.free')]}),qG('q.schooner',17,{to:[{a:'bld',i:'shipyard'},{a:'schooner'}]})]},
      {id:'north',t:()=>'Північні острови',obj:[qS('q.mongate',22,{need:'req',vis:()=>!!s.visited?.monastery,to:qLA('monastery.gate.riddle')}),
        qG('q.mlens',18,{to:[...qGoTo('monastery'),...qLA('monastery.nave.fight')]}),qG('q.gkey',19,{to:[...qGoTo('guardians'),...qLA('guardians.altar.take')]})]},
      {id:'heart',t:()=>'Серце Мли',obj:[qG('q.won2',20,{to:qGoTo('heart')})]}]},
  {id:'side.navigator',cat:'side',t:()=>'Штурманський відсік',final:()=>navDoorOpen()&&(has('sextant')||!!s.odd.navnote),
    parts:[{id:'door',t:()=>'Двері в трюмі',obj:[
      {id:'q.navdoor',t:()=>'Відчинити двері з трьома кільцями.',vis:()=>navDoorSeen(),done:()=>navDoorOpen(),need:'opt',
        hint:()=>s.localProgress?.hold?.navMarks?NAV_MARKS:'Борозни кілець забила сіль.'},
      {id:'q.navroom',t:()=>'Оглянути штурманський відсік.',vis:()=>navDoorOpen(),done:()=>has('sextant')||!!s.odd.navnote,need:'opt',to:[{a:'zoneEnter',i:'navigator'}]}]}]},
  {id:'side.people',cat:'side',t:()=>'Люди маяка',chapters:['c6'],final:()=>[12,13,16,17,18].every(i=>SQ[i][2]()),
    d:()=>'Де горить вогонь, там можна жити.',
    parts:[{id:'masters',t:()=>'Майстри зі шхер',obj:[qS('q.olesya',12,{to:[...qGoTo('warehouse'),...qLA('warehouse.cell.free')]}),qS('q.ustyna',13,{to:[...qGoTo('bog'),...qLA('bog.hut.fight','bog.hut.free')]}),
        qS('q.severyn',16,{to:[...qGoTo('spit'),...qLA('spit.shallows.fight','spit.hut.free')]}),qS('q.kindrat',17,{to:[...qGoTo('mine'),...qLA('mine.forge.free')]})]},
      {id:'homes',t:()=>'Поселення',obj:[qS('q.settlers',18,{to:[{a:'bld',i:'house'}]})]}]},
  // Загадки й дослідження: лише відомі зачіпки з чинних текстів.
  ...[[4,'side.riddle-levko',qLA('village.tavern.riddle')],[5,'side.riddle-tymish',qLA('village.boy.riddle')],[7,'side.baychest',qLA('bay.chest.pull')],
    [8,'side.stones',[]],[9,'side.chest',[{a:'bpop',i:'st:chest'}]],[11,'side.grave',qLA('reef.grave.riddle'),()=>!!s.visited?.reef],
    [15,'side.crabking',[...qGoTo('shoal'),...qLA('shoal.king.fight')]],[20,'side.riddle-motrya',qLA('cape.hut.riddle')]]
    .map(([i,id,to,vis])=>({id,cat:'side',t:()=>SQ[i][0],final:SQ[i][2],parts:[{id:'p',obj:[qS('q.'+id.slice(5),i,{to,...(vis?{vis}:{})})]}]})),
  // Доручення людей: прийняте доручення = чинний факт знайомства/прохання (погоджений fallback).
  ...[[6,'task.crate',qLA('cave.store.loot','village.shop.crate')],[14,'task.meds',qLA('village.hut.meds')],[19,'task.mill',qLA('cape.mill.wolves')],
    [21,'task.cove',qLA('cape.port.talkdown','cape.port.cove')]].map(([i,id,to])=>({id,cat:'task',t:()=>SQ[i][0],final:SQ[i][2],parts:[{id:'p',obj:[qS('q.'+id.slice(5),i,{to})]}]})),
  {id:'task.kitchen',cat:'task',t:()=>'Місце біля столу',final:()=>!!s.f.kitchenEquipped,parts:[{id:'p',obj:[
    {id:'q.kitchen',t:()=>'Облаштувати робоче місце Зиновія на кухні.',vis:()=>!!s.f.kitchenAdvice,done:()=>!!s.f.kitchenEquipped,need:'opt',
      hint:()=>s.f.kitchenEquipped?'':`Потрібно: ${costTxt(KITCHEN_SETUP_COST)} (маєш ${fmt(s.r.wood)} плавника, ${fmt(s.r.scrap)} брухту).`,to:[{a:'kitchenSetup'},{a:'bpop',i:'cl:zinovii'}]}]}]},
  // Ремесло Горпини (#179): урок простої сітки й необов'язкове місце для плетіння. Окрема факультативна задача,
  // щоб не повертати «Новий дім» зі стану «очікує продовження».
  {id:'task.weaving',cat:'task',t:()=>'Ремесло Горпини',final:()=>!!(nh().lesson&&nh().work),parts:[{id:'p',obj:[
    {id:'q.weave.lesson',t:()=>'Навчитися в Горпини плести просту сітку.',vis:()=>!!nh().lesson||nhLessonReady(),done:()=>!!nh().lesson,need:'opt',
      to:[{a:'bpop',i:'cl:horpyna'},{a:'nhLesson'}]},
    {id:'q.weave.work',t:()=>'Облаштувати Горпині місце для плетіння біля хатини.',vis:()=>!!nh().work||nhWorkReady(),done:()=>!!nh().work,need:'opt',
      hint:()=>nh().work?'':`Потрібно: ${costTxt(NH_WORK_COST)} (маєш ${fmt(s.r.wood)} плавника, ${fmt(s.r.scrap)} брухту).`,
      to:[{a:'zoneEnter',i:'hut'},{a:'zoneAct',i:'hut:worksite'}]}]}]},
  // P4.6.6e (#185): маленька історія про дзвінкий камінець; з'являється лише після першої гри (без спойлера).
  {id:'side.amber',cat:'side',t:()=>'Дзвінкий камінець',final:()=>!!amb().chime,
    d:()=>amb().chime?'Петрик зробив із камінця Бурштина вітряний дзвіночок.':'Бурштин приніс Петрикові з дна гладенький камінець, що дзвенить.',
    parts:[{id:'p',obj:[
    {id:'q.amber.chime',t:()=>'Подивитися, що Петрик зробить із дзвінкого камінця.',vis:()=>!!amb().play,done:()=>!!amb().chime,need:'opt',
      to:[{a:'bpop',i:'cl:petryk'},{a:'amberChime'}]}]}]},
  // P4.6.6d (#183): дивовижі Петрика. Маркер веде лише до Петрика або на берег, не до місця схованки.
  {id:'side.petryk',cat:'side',t:()=>'Дивовижі Петрика',final:()=>!!pk().gave,
    // Опис — лише про вже відоме: закрита пляшка → малюнок → схованка → карта.
    d:()=>{const z=pk();return z.gave?'Петрик малює карту острова. Компас, камінці й пляшка стоять на його поличці.':
      z.found?'Схованка з малюнка знайшлася. Компас і камінці чекають на Петрика.':
      z.open?'У пляшці був дитячий малюнок берега біля маяка з червоним хрестиком.':
      'У ятері знайшлася стара пляшка, залита смолою. Петрик просив не відкривати її без нього.'},
    parts:[{id:'p',obj:[
    {id:'q.pk.open',t:()=>'Відкрити пляшку з посланням разом із Петриком.',vis:()=>pkHasBottle()||!!pk().open,done:()=>!!pk().open,need:'opt',
      to:[{a:'bpop',i:'cl:petryk'},{a:'pkOpen'}]},
    {id:'q.pk.cache',t:()=>'Знайти місце з малюнка біля маяка.',vis:()=>!!pk().open,done:()=>!!pk().found,need:'opt',
      hint:()=>pk().found?'':'Порівняй малюнок із берегом. Каміння відкривається лише на відпливі.',to:[{a:'tab',i:'shore'}]},
    {id:'q.pk.give',t:()=>'Віддати Петрикові компас і камінці.',vis:()=>!!pk().found,done:()=>!!pk().gave,need:'opt',
      to:[{a:'bpop',i:'cl:petryk'},{a:'pkGive'}]}]}]},
  // P4.6.6c (#181): необов'язкове вдосконалення ятерів; без згадки про особливий улов і пляшку.
  {id:'task.traps',cat:'task',t:()=>'Ятері Горпини',final:()=>trapsUpgraded(),parts:[{id:'p',obj:[
    {id:'q.traps.up',t:()=>'Попросити Горпину перебрати ятері.',vis:()=>trapsUpgraded()||trapUpReady(),done:trapsUpgraded,need:'opt',
      hint:()=>trapsUpgraded()?'':`Потрібно: ${costTxt(TRAP_UP_COST)} (маєш ${fmt(s.r.wood)} плавника, ${fmt(s.r.scrap)} брухту).`,
      to:[{a:'bpop',i:'cl:horpyna'},{a:'trapUp'}]}]}]},
  // Особиста історія Зиновія (#168). Етап I — один розділ; далі лінія «очікує продовження», не «завершено».
  // Перший запис — лише після справжньої зачіпки (zh.heard). Цілі необов'язкові: основний сюжет від них не залежить.
  {id:'personal.zinovii',cat:'personal',t:()=>'Дорога додому',final:()=>false,
    d:()=>zh().dinner?'Зиновій лишився біля маяка. Він чекає звісток про свого учня.':
      zhBoatGiven()?'Зиновій обіцяв Маркові допомогти повернутися додому. Тієї ночі в тумані вони розминулися.':
      'Колись на «Мартині» Зиновій навчав юнгу.',
    parts:[{id:'one',t:()=>'Учень корабельного кухаря',obj:[
      {id:'q.zh.ask',t:()=>'Розпитати Зиновія про камбуз «Мартина».',vis:()=>!!zh().heard,done:()=>!!zh().way,need:'opt',
        to:[{a:'bpop',i:'cl:zinovii'},{a:'zhGalley'}]},
      {id:'q.zh.door',t:()=>'Звільнити низькі двері на палубі «Мартина».',vis:()=>!!zh().way,done:galleyOpen,need:'opt',
        hint:()=>!galleyOpen()&&!s.f.hook?'Зиновій радив підважити їх багром.':'',
        to:[{a:'zoneEnter',i:'deck'},{a:'zoneAct',i:'deck:galleyPry'}]},
      {id:'q.zh.galley',t:()=>'Пошукати в камбузі речі Марка.',vis:galleyOpen,done:()=>!!s.odd.mboat,need:'opt',
        to:[{a:'zoneEnter',i:'deck'},{a:'zoneEnter',i:'galley'},{a:'zoneAct',i:'galley:boat'}]},
      {id:'q.zh.boat',t:()=>'Показати кораблик Зиновію.',vis:()=>!!s.odd.mboat,done:zhBoatGiven,need:'opt',
        to:[{a:'bpop',i:'cl:zinovii'},{a:'zhBoat'}]},
      {id:'q.zh.diary',t:()=>'Знайти записи Марка.',vis:()=>zhBoatGiven()||!!s.odd.mdiary,done:()=>!!s.odd.mdiary,need:'opt',
        hint:()=>s.odd.mdiary?'':'Зиновій згадував скриньку з вітрилом під лавою.',
        to:[{a:'zoneEnter',i:'deck'},{a:'zoneEnter',i:'galley'},{a:'zoneAct',i:'galley:chest'},{a:'zoneAct',i:'galley:chestFree'}]},
      {id:'q.zh.lights',t:()=>'Показати Зиновію записи Марка.',vis:()=>!!s.odd.mdiary,done:()=>!!zh().lights,need:'opt',
        to:[{a:'bpop',i:'cl:zinovii'},{a:'zhDiary'}]},
      {id:'q.zh.dinner',t:()=>'Повечеряти із Зиновієм.',vis:()=>zhBoatGiven()&&!!zh().lights,done:()=>!!zh().dinner,need:'opt',
        hint:()=>zh().dinner?'':s.tabs.kitchen?'Зиновій чекає на кухні.':'Зиновій хоче накрити стіл, коли буде де варити як слід.',
        to:[{a:'tt',i:'kitchen'},{a:'bpop',i:'cl:zinovii'},{a:'zhDinner'}]}]}]},
  // «Новий дім» Горпини й Петрика (#177, P4.6.6a). Перший запис — лише після пропозиції Горпини (nh.offer):
  // ранній огляд хатини сам по собі історії не відкриває. Після новосілля — «очікує продовження», не «завершено».
  {id:'personal.horpyna',cat:'personal',t:()=>'Новий дім',final:()=>false,
    d:()=>nh().party?'Горпина й Петрик живуть у своїй хатині біля маяка. Двері в них не зачиняються.':
      nhSettled()?'Горпина й Петрик переселилися до відновленої хатини.':
      'Горпина хоче відновити стару хатину біля маяка, щоб у них із Петриком знову був свій дім.',
    parts:[{id:'one',t:()=>'Хатина біля маяка',obj:[
      ...NH_STAGES.map((S,n)=>({id:'q.nh.'+S.id,t:()=>S.q,vis:()=>!!nh().offer&&nhStage()>=n,done:()=>nhStage()>n,need:'opt',
        hint:()=>nhStage()>n||!Object.keys(S.c).length?'':`Потрібно: ${costTxt(S.c)} (маєш ${fmt(s.r.wood)} плавника${S.c.scrap?', '+fmt(s.r.scrap)+' брухту':''}).`,
        to:[{a:'zoneEnter',i:'hut'},{a:'zoneAct',i:'hut:'+S.id}]})),
      {id:'q.nh.party',t:()=>'Прийти на новосілля.',vis:nhSettled,done:()=>!!nh().party,need:'opt',
        to:[{a:'zoneEnter',i:'hut'},{a:'zoneAct',i:'hut:party'},{a:'bpop',i:'cl:horpyna'},{a:'nhParty'}]}]}]}
];
QUESTS.push(...trialQuests(),...stanceQuests(),...drillQuests(),...artiQuests());
const QBY=Object.fromEntries(QUESTS.map(q=>[q.id,q]));
const qObjs=q=>q.parts.flatMap(p=>p.obj);
const qTry=(f,d=false)=>{try{return f?!!f():d}catch(e){return d}};
// Видимість і виконання: «завершено» запам'ятовується, щоб історичні цілі не зникали після витрати ресурсу.
const qObjVis=o=>!!qjs().done[o.id]||!!qjs().seen[o.id]||qTry(o.vis);
const qObjDone=o=>!!qjs().done[o.id]||qTry(o.done);
const qPartVis=p=>p.obj.some(qObjVis);
const qLineVis=q=>qObjs(q).some(qObjVis);
// Стан: 'active' — є відома незавершена ціль; 'wait' — відоме виконано, продовження ще немає; 'done' — лінія завершена.
function qState(q){
  if(!qLineVis(q))return '';
  if(qjs().done['L:'+q.id]||qTry(q.final))return 'done';
  return qObjs(q).some(o=>qObjVis(o)&&!qObjDone(o))?'active':'wait';
}
// Розділ завершено, лише коли виконано ВСІ його цілі (зокрема ще не відкриті), а не лише відомі.
const qPartDone=p=>p.obj.every(qObjDone);
const qCurrent=q=>qState(q)==='done'?[]:qObjs(q).filter(o=>qObjVis(o)&&!qObjDone(o)).sort((a,b)=>(a.need==='req'?0:1)-(b.need==='req'?0:1));
const qText=o=>{try{return o.t()}catch(e){return ''}};
const qHint=o=>{try{return o.hint?o.hint():''}catch(e){return ''}};
const qNeed=q=>qCurrent(q).some(o=>o.need==='req')?'req':'opt';

/* ---- тик: факти відкриття/завершення й сповіщення (не в рендері) ---- */
function questTick(){
  if(!s.tabs.journal)return;
  const j=qjs(),notes=[];
  // Коли журнал відкривається вперше, уже пережите записуємо мовчки: без лавини повідомлень і зайвих перемальовувань.
  if(!j.sync){j.sync=1;questSync()}
  else for(const q of QUESTS){
    const was=qObjs(q).some(o=>j.seen[o.id]);
    for(const p of q.parts){
      for(const o of p.obj){
        if(!j.seen[o.id]&&qTry(o.vis)){j.seen[o.id]=1;if(was)notes.push(['goal',q,o])}
        if(!j.done[o.id]&&j.seen[o.id]&&qTry(o.done)){j.done[o.id]=1;notes.push(['did',q,o])}
      }
      const pk='P:'+q.id+':'+p.id;
      if(q.parts.length>1&&!j.done[pk]&&qPartDone(p)){j.done[pk]=1;notes.push(['part',q,p])}
    }
    if(!was&&qLineVis(q))notes.push(['line',q]);
    if(!j.done['L:'+q.id]&&qLineVis(q)&&qTry(q.final)){j.done['L:'+q.id]=1;notes.push(['end',q]);j.pin=j.pin.filter(id=>id!==q.id)}
  }
  // Новому гравцеві один раз закріплюємо початкову головну лінію.
  if(!j.auto&&qLineVis(QBY['main.ember'])){j.auto=1;if(!j.unpinned['main.ember']&&!j.pin.includes('main.ember')&&j.pin.length<QPIN_MAX)j.pin.unshift('main.ember')}
  if(!notes.length)return;
  dirty=1;
  // Одночасні зміни однієї лінії — одне повідомлення, найважливіше.
  const rank={end:4,part:3,line:2,goal:1,did:0},best={},did={};
  for(const n of notes){const k=n[1].id;if(n[0]==='did')did[k]=1;if(!best[k]||rank[n[0]]>rank[best[k][0]])best[k]=n}
  const low=x=>x.charAt(0).toLowerCase()+x.slice(1);
  for(const [k,q,x] of Object.values(best)){
    const nm=q.t();
    // Нагороди журнал не видає: їх показує сама дія, що завершила справу.
    if(k==='end')say(`<b>Завдання виконано: ${nm}.</b>`,'quest');
    else if(k==='part')say(typeof x.t==='function'?`<b>${nm}:</b> розділ «${x.t()}» завершено.`:`<b>${nm}:</b> розділ завершено.`,'quest');
    else if(k==='line')say(`Новий запис у журналі: ${nm}.`,'quest');
    else if(k==='goal')say(did[q.id]?`${nm}: виконано. Далі — ${low(qText(x))}`:`${nm}: ${qText(x)}`,'info');
    else say(`${nm}: виконано.`,'info');
  }
}
// Старі збереження: записати вже відоме мовчки, без сповіщень і без закріплень.
function loadQuests(fromOld){
  if(fromOld||!s.qj||typeof s.qj!=='object'){s.qj=questFresh(false);questSync()}
  const j=s.qj;
  for(const k of ['seen','done','unpinned','open','arch'])if(!j[k]||typeof j[k]!=='object'||Array.isArray(j[k]))j[k]={};
  j.pin=Array.isArray(j.pin)?[...new Set(j.pin.filter(id=>QBY[id]))].slice(0,QPIN_MAX):[];
  if(!QVIEWS.includes(j.cat))j.cat='all';
  j.panel=j.panel?1:0;if(j.auto==null)j.auto=1;if(j.sync==null)j.sync=1;
  // Передчасні позначки розділів (до #170 виправлення) прибираємо мовчки; справжні лишаються.
  for(const q of QUESTS)for(const p of q.parts){const pk='P:'+q.id+':'+p.id;if(j.done[pk]&&!qPartDone(p))delete j.done[pk]}
  for(const id of Object.keys(j.open))if(!QBY[id])delete j.open[id];
}
function questSync(){
  const j=s.qj;
  for(const q of QUESTS){for(const o of qObjs(q)){if(qTry(o.vis))j.seen[o.id]=1;if(j.seen[o.id]&&qTry(o.done))j.done[o.id]=1}
    for(const p of q.parts)if(qPartDone(p))j.done['P:'+q.id+':'+p.id]=1;
    if(qLineVis(q)&&qTry(q.final))j.done['L:'+q.id]=1}
}

/* ---- дії гравця ---- */
function questPin(id){
  const j=qjs(),q=QBY[id];if(!q||qState(q)!=='active')return;
  if(j.pin.includes(id))return;
  if(j.pin.length>=QPIN_MAX){say(`Можна стежити щонайбільше за ${QPIN_MAX} завданнями. Спершу відкріпи один.`,'info');return}
  j.pin.push(id);delete j.unpinned[id];dirty=1;save();
}
function questUnpin(id){const j=qjs();if(!j.pin.includes(id))return;j.pin=j.pin.filter(x=>x!==id);j.unpinned[id]=1;dirty=1;save()}
// Вибране в журналі завдання — лише стан інтерфейсу в пам'яті (не в сейві); завантаження й нова гра його скидають.
const QJ={sel:''};
function questOpen(id){
  const q=QBY[id];if(!q||!qLineVis(q)||!s.tabs.journal||s.cb)return;
  const j=qjs(),st=qState(q);j.open[id]=1;
  if(st==='done'){j.arch[q.cat]=1;if(j.cat!=='done')j.cat='done'}
  else if(j.cat!=='all'&&j.cat!==q.cat)j.cat=q.cat;
  QJ.sel=id;JN.focus='q-det-h';
  s.localZone='';popB='';s.tab='journal';s.jt='goals';hlT='q-'+id;dirty=1;save();
}
function questSel(id){const q=QBY[id];if(!q||!qLineVis(q))return;QJ.sel=id;JN.focus='q-det-h';dirty=1}
function questBack(){const id=QJ.sel;QJ.sel='';if(id)JN.focus='qr-'+id;dirty=1}
function questCat(c){if(QVIEWS.includes(c)){qjs().cat=c;QJ.sel='';dirty=1;save()}}
// Давнє розгортання карток (s.qj.open/arch) лишається сумісним у сейві; новий інтерфейс його не потребує.
const qOpenNow=q=>{const v=qjs().open[q.id];return v==null?qState(q)!=='done':!!v};
function questToggle(id){const q=QBY[id];if(!q)return;qjs().open[id]=qOpenNow(q)?0:1;dirty=1;save()}
function questArch(c){const j=qjs();j.arch[c]=j.arch[c]?0:1;dirty=1;save()}
function questPanel(){const j=qjs();j.panel=j.panel?0:1;dirty=1;save()}

/* ---- рендер (без побічних ефектів) ---- */
const QST_LAB={active:'триває',wait:'очікує продовження',done:'завершено'};
const qIco=(c,n=18)=>pimg(icoURL(QTYPE[c].ico),n,n,'','');
function qObjHTML(o){
  const dn=qObjDone(o),h=dn?'':qHint(o);
  return `<li class="${dn?'off':'now'}${!dn&&o.need==='req'?' req':''}"><span class="box" aria-hidden="true">${dn?'✓':''}</span><span>${qText(o)}${dn?'<span class="sr"> (виконано)</span>':''}${h?`<br><span class="m">${h}</span>`:''}</span></li>`;
}
function qSummary(q){
  const L=(q.chapters||[]).flatMap(id=>CH.find(c=>c.id===id)?.beats||[]).filter(b=>(s.bts||{})[b[0]]);
  return L.length?`<details class="qsum"><summary>Що вже пережито</summary><ul class="beats">${L.map(b=>`<li><b>${b[1]}.</b> ${b[3]}</li>`).join('')}</ul></details>`:'';
}
// Етапи й цілі: лише відоме. У завершеній лінії — лише виконане (незавершені альтернативи не стають «активними»).
function qStagesHTML(q,st){
  const shown=o=>qObjVis(o)&&(st!=='done'||qObjDone(o));
  const parts=q.parts.filter(p=>p.obj.some(shown));
  const one=parts.length===1&&(parts[0].obj.length===1||typeof parts[0].t!=='function');
  if(one)return `<h4 class="qh">Завдання</h4><ul class="goals">${parts[0].obj.filter(shown).map(qObjHTML).join('')}</ul>`;
  let h='<h4 class="qh">Етапи</h4>';
  for(const p of parts){
    const items=`<ul class="goals">${p.obj.filter(shown).map(qObjHTML).join('')}</ul>`;
    const pt=typeof p.t==='function'?p.t():q.t();
    h+=qPartDone(p)?`<details class="qpart"><summary>${pt} <span class="stt dn">виконано</span></summary>${items}</details>`:`<p class="jh">${pt} <span class="stt on">поточний</span></p>${items}`;
  }
  return h;
}
function qPinHTML(q,st){
  const j=qjs();
  if(j.pin.includes(q.id))return btn('Не стежити','qUnpin',q.id,{cls:'toggle'});
  if(st!=='active')return '';
  return j.pin.length<QPIN_MAX?btn('Стежити','qPin',q.id,{cls:'toggle'}):
    `<span class="m">Уже стежиш за ${QPIN_MAX} завданнями — щоб стежити за цим, спершу відкріпи один.</span>`;
}
function qStatHTML(q,st){
  return `<span class="qst st-${st}">${QST_LAB[st]}</span>${qjs().pin.includes(q.id)?'<span class="qst st-pin">стежиш</span>':''}`;
}
// Велика картка завдання: назва й тип, статус, чинний опис (якщо є), відомі етапи й цілі з виконаними, підказки, відстеження.
function questDetailHTML(q){
  const st=qState(q);if(!st)return '';
  return `<article class="qdet-a qc-${q.cat}" id="q-${q.id}" aria-labelledby="q-det-h">
    <div class="act qback">${btn('До завдань','qBack','',{cls:'toggle'})}</div>
    <div class="qtype">${qIco(q.cat,24)}<span>${QTYPE[q.cat].one}</span></div>
    <h3 id="q-det-h" tabindex="-1">${q.t()}</h3>
    <div class="qstat">${qStatHTML(q,st)}</div>
    ${q.d?`<p class="qd">${q.d()}</p>`:''}
    ${st==='wait'?'<p class="m">Відоме виконано. Продовження з’явиться згодом.</p>':''}
    ${qStagesHTML(q,st)}${q.chapters?qSummary(q):''}
    <div class="act">${qPinHTML(q,st)}</div></article>`;
}
// Короткий рядок списку: піктограма типу, назва, статус, позначка відстеження й перша поточна ціль.
function qRowHTML(q,sel){
  const st=qState(q),cur=st==='active'?qCurrent(q)[0]:null;
  return `<li><button type="button" class="qrow qc-${q.cat}${sel?' on':''}" id="qr-${q.id}" data-a="qSel" data-i="${q.id}" aria-pressed="${!!sel}">
    ${qIco(q.cat)}<span class="qrt"><b>${q.t()}</b>${cur?`<span class="qrs">${qText(cur)}</span>`:''}</span><span class="qrb">${qStatHTML(q,st)}</span></button></li>`;
}
const qOrd=q=>({active:0,wait:1,done:2}[qState(q)]);
function questsHTML(){
  const j=qjs(),vis=QUESTS.filter(qLineVis);
  const open=vis.filter(q=>qState(q)!=='done').sort((a,b)=>qOrd(a)-qOrd(b)),done=vis.filter(q=>qState(q)==='done');
  // Лише типи з відомими записами; без порожніх майбутніх категорій.
  const types=QCATS.filter(([c])=>open.some(q=>q.cat===c));
  const views=[...(open.length?[['all','Усі',open.length]]:[]),...types.map(([c,n])=>[c,n,open.filter(q=>q.cat===c).length]),...(done.length?[['done','Завершені',done.length]]:[])];
  const cur=views.some(v=>v[0]===j.cat)?j.cat:views[0]?.[0]||'all';
  const list=cur==='done'?done:cur==='all'?open:open.filter(q=>q.cat===cur);
  const sq=QBY[QJ.sel]&&qLineVis(QBY[QJ.sel])?QBY[QJ.sel]:null,shown=sq||list[0]||null;
  const fil=`<div class="qfil" role="group" aria-label="Завдання за типом">${views.map(([v,n,c])=>`<button type="button" class="qfb${v in QTYPE?' qc-'+v:''}${v===cur?' on':''}" data-a="qCat" data-i="${v}" aria-pressed="${v===cur}"${v in QTYPE?` aria-label="${n}: ${c}" title="${n}"`:''}>${v in QTYPE?qIco(v):''}<span class="${v in QTYPE?'qfn':''}">${n}</span> <b>${c}</b></button>`).join('')}</div>`;
  const rows=L=>`<ul class="qrows">${L.map(q=>qRowHTML(q,shown===q)).join('')}</ul>`;
  let lh='';
  if(!list.length)lh='<p class="m">Поки що жодного запису.</p>';
  else if(cur==='all'||cur==='done')for(const [c,n] of QCATS){const L=list.filter(q=>q.cat===c);if(L.length)lh+=`<h4 class="qgh qc-${c}">${qIco(c)}<span>${n}</span></h4>${rows(L)}`}
  else lh=rows(list);
  lh+=`<p class="m">Стежити можна щонайбільше за ${QPIN_MAX} завданнями: зараз ${j.pin.length}.</p>`;
  return `<div class="qj${sq?' has-sel':''}">${fil}<div class="qmd"><div class="qlist" aria-label="Список завдань">${lh}</div>
    <div class="qdet">${shown?questDetailHTML(shown):''}</div></div></div>`;
}
// Панель відстеження: лише поточні відомі цілі закріплених ліній (обов'язкові першими). Прихована в бою, мінігрі й до журналу.
const QPANEL_GOALS=2;
function questPanelHTML(){
  if(!s.tabs.journal||s.cb||MG||s.raid)return '';
  const j=qjs(),L=j.pin.map(id=>QBY[id]).filter(q=>q&&qLineVis(q));
  if(!L.length)return '';
  const items=L.map(q=>{const st=qState(q),all=st==='active'?qCurrent(q):[],cur=all.slice(0,QPANEL_GOALS),more=all.length-cur.length;
    return `<li>${btn(q.t(),'qOpen',q.id,{cls:'qname'})}${st==='wait'?'<span class="m">очікує продовження</span>':cur.map(o=>{const h=qHint(o);return `<span class="m${o.need==='req'?' req':''}">${qText(o)}${h?` <i>${h}</i>`:''}</span>`}).join('')}${more>0?btn(`ще ${more} — у журналі`,'qOpen',q.id,{cls:'qmore'}):''}</li>`}).join('');
  return `<aside class="qtrack${j.panel?' shut':''}" aria-label="Відстежувані завдання">${btn(`Завдання · ${L.length}`,'qPanel','',{cls:'qhead',exp:!j.panel})}${j.panel?'':`<ul>${items}</ul>`}</aside>`;
}
// Природні індикатори на чинних кнопках, гарячих точках сцени, NPC і локаціях мапи.
// Пріоритет із того самого реєстру: 'req' (потрібне для проходження) — чіткіше, 'opt' — тихіше.
// Лише активні лінії, лише відомі цілі й лише дії, які вже є на екрані; секретів без зачіпки в реєстрі немає.
// Дія локації зараз справді доступна: точка й дія видимі, одноразова ще не виконана.
function qLaAvail(id){
  try{const [l,sp,a]=id.split('.'),S=LOC[l]?.spots?.find(x=>x.id===sp),A=S?.acts?.find(x=>x.id===a);
    return !!(S&&A&&(!S.show||S.show())&&(!A.show||A.show())&&!(A.once&&s.done?.[id]))}catch(e){return false}
}
function questMarkTargets(){
  const out=new Map();
  if(!s.tabs.journal||s.cb)return out;
  const put=(k,lv)=>{if(out.get(k)!=='req')out.set(k,lv)};
  for(const q of QUESTS){if(qState(q)!=='active')continue;
    for(const o of qCurrent(q))for(const to of o.to||[]){const lv=o.need==='req'?'req':'opt';
      put(to.a+'|'+(to.i??'*'),lv);
      // Мапа-сцена: та сама локація — гаряча точка mp:<id> (видна лише для відкритих місць).
      if(to.a==='go')put('bpop|mp:'+to.i,lv);
      // Сцена локації: точка lc:<spot> лише в цій локації й лише з доступною дією.
      if(to.a==='la'){const [l,sp]=to.i.split('.');if(s.at===l&&qLaAvail(to.i))put('bpop|lc:'+sp,lv)}}}
  return out;
}
function questMarks(...roots){
  const want=questMarkTargets();
  for(const root of roots){if(!root?.querySelectorAll)continue;
    // Знімаємо застарілі позначки (зокрема в кешованих вузлах сцени).
    for(const el of root.querySelectorAll('[data-q]')){delete el.dataset.q;el.querySelector(':scope > .qsr')?.remove()}
    for(const [k,lv] of want){const [a,i]=k.split('|');
      for(const el of root.querySelectorAll(`[data-a="${a}"]${i==='*'?'':`[data-i="${CSS.escape?CSS.escape(i):i}"]`}`)){
        if(el.disabled||el.dataset.q==='req')continue;
        el.dataset.q=lv;
        if(!el.querySelector(':scope > .qsr'))el.insertAdjacentHTML('beforeend',`<span class="qsr sr">${lv==='req'?' — мета завдання':' — стосується завдання'}</span>`)}}}
}
function questKeys(){return QUESTS.filter(qLineVis).map(q=>'q:'+q.id+':'+qState(q)+':'+qObjs(q).filter(o=>qObjVis(o)).length+':'+qObjs(q).filter(o=>qObjVis(o)&&qObjDone(o)).length)}
