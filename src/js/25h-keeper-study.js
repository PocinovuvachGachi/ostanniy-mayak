/* ============ КІМНАТА ЗА ДВЕРИМА: ТАЄМНИЙ КАБІНЕТ ХРАНИТЕЛІВ, ПЕРШЕ ДОСЛІДЖЕННЯ (P4.7.5, #197) ============
   Дочірня локальна зона `kstudy` за порогом `keeper` (P4.7.4); доступна лише після відкриття механічного проходу.
   Не плутати зі звичайним кабінетом Остапа (`study`, ключ Ганни) — дерево досліджень і `study` не змінюються.
   Етап I: огляд кімнати, чотири документи, стара карта, невідомий прилад і невідомий знак. Без ремонту, запуску,
   експериментів, нових вузлів знань, ресурсів, досвіду й пасивних бонусів (документи xp:0, не книги s.books).
   Стан: s.localProgress.kstudy (огляди об'єктів; xl — виявлене світлом; intro — вступ показано), документи — s.odd /
   s.oddRead (одне джерело володіння й прочитання, як інші документи архіву). Фази II–V (прибирання, ремонт,
   експерименти, зв'язок зі спорудами) — лише зачіпки: KSTUDY_FUTURE нічого не робить. */
const KSTUDY_INTRO='За кам’яною стіною відкривається невелика кімната. На полицях стоять книги, на столі лежать пожовклі аркуші. У повітрі пахне воском, старим деревом та сирим каменем. Здається, останній відвідувач залишив це місце поспіхом.';
const KS_DOCS=['kdiary','kreg','kobs','kdraw'];
// Зауваження рев'ю #198: «такого знака ти ще не бачив» — лише поки напис у гроті (P4.7.6) не оглянуто.
const kstudyPlateText=()=>KS_TXT.plate+(grotInscSeen()||medSideSeen('face')?'':' Такого знака ти ще не бачив.');
const kstudyP=()=>s.localProgress?.kstudy&&typeof s.localProgress.kstudy==='object'?s.localProgress.kstudy:{};
const kstudyDarkSeen=()=>!!kstudyP().visited;
// Що кабінет успадковано від поколінь хранителів — лише після прочитаного реєстру чи щоденника.
const kstudyLegacyKnown=()=>!!(s.oddRead.kreg&&s.odd.kreg||s.oddRead.kdiary&&s.odd.kdiary);
// Документ стає знахідкою архіву після явного огляду свого місця; без досвіду й без спливного тексту.
function kstudyTake(id,line){
  if(!KS_DOCS.includes(id)||s.odd[id])return;
  s.odd[id]=1;s.oddNew=(s.oddNew||0)+1;chronFind(id);
  say(line+` «${OD[id].n}» тепер в архіві.`,'find');
}
Object.assign(OD,{
  kdiary:{doc:1,xp:0,n:'Особистий щоденник Остапа',
    d:'«Сьогодні знову розбирав речі попередників. Дивно, скільки всього можна успадкувати, не розуміючи справжньої цінності».</p><p>«Старий прилад мовчить. Однієї деталі явно бракує, а призначення інших мені невідоме. Креслення, залишені попередником, неповні».</p><p>«Сива смуга над морем з’явилася раніше, ніж я очікував. Треба підняти старі журнали. Можливо, хранителі вже бачили щось подібне».'},
  kreg:{doc:1,xp:0,n:'Реєстр хранителів',
    d:'На першій сторінці: «Приймаючи вогонь, хранитель приймає також пам’ять тих, хто беріг його раніше. Записи належить зберігати, навіть якщо їхній зміст здається незрозумілим».</p><p>Далі — сторінки про передавання: хто приймав обов’язки, кому переходили ключі й майно маяка. Почерки змінюються з розділу в розділ. Найстаріші аркуші взялися хвилями від вологи — чорнило розпливлося, і прочитати їх уже не можна.'},
  kobs:{doc:1,xp:0,n:'Журнал спостережень',
    d:'Короткі записи різними почерками й різним чорнилом — його вели не один хранитель.</p><p>«Туман рухався проти вітру».</p><p>«Тихої ночі вода біля скель світилася».</p><p>«Далекі вогні в морі. Звідки — не встановлено».</p><p>«Стрілка приладу змістилася без видимої причини».</p><p>Пояснень ніде немає — лише те, що бачили.'},
  kdraw:{doc:1,xp:0,n:'Незавершене креслення',
    d:'Схематичне креслення приладу; окремі частини винесено збоку. Примітки на полях: «Кільця можна повертати незалежно». «Скло не схоже на звичайне». «Порожнє гніздо — призначення невідоме». Креслення не закінчене.',
    more:()=>s.oddRead.kdraw?`<span class="ks-sketch">${pimg(pxURL('ks:draw',()=>HI(kstudyDrawingArt)()),192,144,'','Креслення приладу')}</span>`:''}
});
Object.assign(ODI,{kdiary:'kdiary',kreg:'kreg',kobs:'kobs',kdraw:'kdraw'});

const KS_TXT={
  shelf:'Полиці вгинаються під книгами в потертих оправах; більшість корінців вицвіли. Окремо стоїть товста книга в шкіряній палітурці — реєстр.',
  shelfLow:'На нижній полиці — зошит у полотняній обкладинці, весь списаний різними почерками.',
  desk:'На столі — розкладені аркуші, засохле перо й огарок свічки. Під аркушами лежить зошит — знайомий почерк Остапа.',
  cabinet:'У шафі — потемнілі циркулі, лупа з тріснутим ободом, коробочка з дрібними гвинтами. Пил лежить рівно, наче до шафи давно ніхто не торкався. Між дверцятами затиснуто згорнутий аркуш.',
  cabinetAgain:'Циркулі, лупа, коробочка з гвинтами — усе під пилом. Нічого з цього зараз не стане в пригоді.',
  map:'Стара паперова карта, пожовкла по краях. Знайомі обриси берега й шхер — без жодної назви. Від маяка в море тягнуться тонкі пунктири, а подекуди стоять кружечки й хрестики, яких ти не розумієш.',
  device:'На дерев’яній основі — металевий корпус незвичного темного сплаву. Довкола — кілька тонких кілець із поділками, частина з них заклинила. Посередині — кругле синювате скло з тріщиною, а внизу — маленьке порожнє гніздо.',
  glass:'Скло не схоже на звичайне: у ньому ніби застигла глибина. Тріщина йде від краю майже до середини.',
  socket:'Невелике гніздо з тонкими пазами. Що мало в ньому стояти — не зрозуміти.',
  rings:'Два кільця ледь зрушують, решта заклинили. Ти не наважуєшся тиснути сильніше.',
  plate:'Мала латунна табличка в основі приладу. На ній вибито знак: ромб, перетятий віссю, усередині — двосхилий контур і точка трохи нижче середини.',
  xlWax:'На краю стола застиглі патьоки воску — свічку тут не раз лишали догоряти.'
};
LOCAL_ZONES.kstudy={tab:'tower',at:'',parent:'keeper',title:()=>kstudyLegacyKnown()?'Кабінет хранителів':'Кімната за дверима',
  entry:'Відчинити двері',entryCalm:1,ready:()=>!!LOCAL_ZONES.keeper.ready(),backLabel:'На поріг',
  entryArt:()=>keeperDoorArt(false),entryX:236,entryY:40,
  desc:()=>'Пил на полицях, потемнілі прилади, пожовклі аркуші на столі. Пахне воском і старим деревом.'+(holdLight()?'':' У кутках темно — дрібниць без світла не розгледіти.'),
  background:()=>kstudyBg(),exitArt:()=>kstudyExitArt(),exitY:100,lit:1,
  onEnter:p=>kstudyOnEnter(p),extra:()=>kstudyFoundHTML(),
  objects:{
    shelf:{label:'Оглянути книжкову шафу',x:62,y:20,art:seen=>kstudyShelfArt(seen,!!s.odd.kobs),
      text:KS_TXT.shelf,run(p){p.shelf=1;say(KS_TXT.shelf,'world');kstudyTake('kreg','Ти береш реєстр.')}},
    shelfLow:{label:'Оглянути нижню полицю',ready:p=>!!p.shelf,
      text:KS_TXT.shelfLow,run(p){p.shelfLow=1;say(KS_TXT.shelfLow,'world');kstudyTake('kobs','Ти береш зошит.')}},
    map:{label:'Оглянути карту на стіні',x:118,y:16,art:seen=>kstudyMapArt(seen),text:KS_TXT.map},
    device:{label:'Оглянути невідомий прилад',x:176,y:44,art:seen=>kstudyDeviceArt(seen),text:KS_TXT.device},
    glass:{label:'Роздивитися скло приладу',ready:p=>!!p.device,text:KS_TXT.glass},
    socket:{label:'Оглянути порожнє гніздо',ready:p=>!!p.device,text:KS_TXT.socket},
    rings:{label:'Спробувати повернути кільця',ready:p=>!!p.device,text:KS_TXT.rings},
    // Табличку в основі приладу вихоплює рухоме світло (каганця досить); далі — свідомий огляд.
    plate:{label:'Оглянути табличку',ready:p=>!!p.xl?.plate,x:190,y:107,art:seen=>kstudyPlateArt(seen),
      found:'Світло вихоплює в основі приладу маленьку табличку.',text:()=>kstudyPlateText(),
      run(p){p.plate=1;say(kstudyPlateText(),'world');grotMatchCheck();medCompare()}},
    xlWax:{label:'Оглянути патьоки воску',ready:p=>!!p.xl?.xlWax,x:232,y:62,art:seen=>kstudyWaxArt(seen),
      found:'Світло вихоплює застиглі патьоки на краю стола.',text:KS_TXT.xlWax},
    desk:{label:'Оглянути письмовий стіл',x:226,y:70,art:seen=>kstudyDeskArt(seen),
      text:KS_TXT.desk,run(p){p.desk=1;say(KS_TXT.desk,'world');kstudyTake('kdiary','Ти береш зошит Остапа.')}},
    cabinet:{label:'Оглянути шафу з інструментами',x:282,y:24,art:seen=>kstudyCabinetArt(seen),
      text:p=>p.cabinet&&s.odd.kdraw?KS_TXT.cabinetAgain:KS_TXT.cabinet,
      run(p){const again=p.cabinet&&s.odd.kdraw;p.cabinet=1;say(again?KS_TXT.cabinetAgain:KS_TXT.cabinet,'world');kstudyTake('kdraw','Ти розгортаєш аркуш.')}}
  }};
XL_ZONES.kstudy={
  areas:[{n:'біля виходу',x:0,y:80,w:60,h:70},{n:'біля книжкової шафи',x:50,y:0,w:65,h:150},{n:'під картою',x:110,y:0,w:65,h:80},
    {n:'біля приладу',x:170,y:30,w:55,h:120},{n:'над столом',x:220,y:40,w:60,h:110},{n:'біля шафи з інструментами',x:275,y:0,w:45,h:150}],
  look:['shelf','map','device','desk','cabinet'],
  details:{plate:{kind:'plain',cue:'В основі приладу в світлі щось тьмяно блищить.'},xlWax:{kind:'plain',cue:'Край стола в світлі здається нерівним.'}}};

// Знайдене в кімнаті — посилання в архів (повернення — сюди ж); непрочитане позначено, без тексту.
function kstudyFoundHTML(){
  const L=KS_DOCS.filter(id=>s.odd[id]);if(!L.length)return '';
  return `<div class="act ks-found" role="group" aria-label="Знайдене тут">${L.map(id=>btn(OD[id].n+(s.oddRead[id]?'':' · не прочитано'),'artOpen',id,{cls:'toggle'})).join('')}</div>`;
}
function kstudyOnEnter(p){
  if(p.intro)return;
  p.intro=1;
  chronRec(KSTUDY_REC);
  dlg({k:'find',title:'Кімната за дверима',body:`<p>${KSTUDY_INTRO}</p>`});
}
const KSTUDY_REC={k:'disc',n:'Кімната за дверима',d:'За кам’яною стіною нижньої зали — невелика кімната з книгами, приладами й пожовклими аркушами.',img:null,mj:1,ref:'zone:kstudy'};
// Зачіпки для майбутніх фаз (II прибирання й архів, III майстерня й ремонт, IV–V зв'язок зі спорудами). Зараз порожньо.
const KSTUDY_FUTURE={};

// Санітизація (без міграцій старих версій): прапорці 0/1, огляди тримають свої знахідки, без кімнати — без стану.
function kstudySanitize(){
  const p=s.localProgress?.kstudy;if(!p||typeof p!=='object'||Array.isArray(p))return;
  for(const k of ['visited','intro','shelf','shelfLow','map','device','glass','socket','rings','plate','xlWax','desk','cabinet'])if(k in p){if(p[k])p[k]=1;else delete p[k]}
  if(!s.localProgress?.hall?.open){for(const k of Object.keys(p))delete p[k];return}
  if(p.shelfLow&&!p.shelf)delete p.shelfLow;
  for(const k of ['glass','socket','rings'])if(p[k]&&!p.device)delete p[k];
  for(const k of ['plate','xlWax'])if(p[k]&&!p.xl?.[k])p.xl={...(p.xl||{}),[k]:1};
  const own={shelf:'kreg',shelfLow:'kobs',desk:'kdiary',cabinet:'kdraw'};
  for(const [k,id] of Object.entries(own))if(p[k]&&!s.odd[id]){s.odd[id]=1}
}

/* ---- нотатки «Спадщина хранителів»: лише фактично прочитане й оглянуте ---- */
Object.assign(CLUE,{
  'legacy.gen':{topic:'legacy',kind:'fact',known:()=>kstudyLegacyKnown(),
    text:()=>'Кабінет не Остапів: його успадковували хранителі один від одного разом із вогнем — кілька поколінь.',ref:'odd:kreg'},
  'legacy.ostap':{topic:'legacy',kind:'fact',known:()=>!!(s.oddRead.kdiary&&s.odd.kdiary),
    text:()=>'Остап пробував розібратися в старому приладі, але не завершив: однієї деталі бракувало, а креслення попередника були неповні.',ref:'odd:kdiary'},
  'legacy.obs':{topic:'legacy',kind:'part',known:()=>!!(s.oddRead.kobs&&s.odd.kobs),
    text:()=>'У журналі спостережень різні хранителі записували дивне: туман проти вітру, світіння води біля скель, далекі вогні, зміщену стрілку приладу. Пояснень немає.',ref:'odd:kobs'},
  'legacy.map':{topic:'legacy',kind:'obs',known:()=>!!kstudyP().map,text:()=>KS_TXT.map,img:()=>pxURL('ks:mapsk',()=>HI(kstudyMapSketch)()),iw:160,ih:108},
  'legacy.device':{topic:'legacy',kind:'obs',known:()=>!!kstudyP().device,text:()=>'Невідомий прилад: '+KS_TXT.device.replace(/^./,c=>c.toLowerCase()),
    img:()=>pxURL('ks:devsk',()=>HI(kstudyDeviceSketch)()),iw:120,ih:120},
  'legacy.glass':{topic:'legacy',kind:'obs',known:()=>!!kstudyP().glass,text:()=>KS_TXT.glass},
  'legacy.socket':{topic:'legacy',kind:'obs',known:()=>!!kstudyP().socket,text:()=>KS_TXT.socket},
  'legacy.plateFound':{topic:'legacy',kind:'found',known:()=>!!kstudyP().xl?.plate&&!kstudyP().plate,text:()=>'Табличка в основі приладу.'},
  'legacy.plate':{topic:'legacy',kind:'obs',known:()=>!!kstudyP().plate,text:()=>'Невідомий знак на табличці приладу: '+kstudyPlateText().split('На ній вибито знак: ')[1],
    img:()=>pxURL('ks:sign',()=>HI(keeperSignArt)(48)),iw:96,ih:96}
});
