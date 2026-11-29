/* Особиста історія Зиновія «Дорога додому», етап I (P4.6.5, #168).
   Стан — лише одноразові факти s.zh (розмови, вечеря) і чинні сховища: s.localProgress (двері й камбуз),
   s.odd / s.oddRead / s.oddFate (знахідки, прочитані записи, передані речі). Без лічильників, таймерів і шкали довіри.
   Подальші розділи (II–V) не закладено: жодних текстів про долю Марка, місця чи Млу. */
const ZH_XP=25;                         // пробне число (#168)
const ZH_CUPBOARD={wood:2,scrap:2};     // пробне число (#168)
const zh=()=>s.zh&&typeof s.zh==='object'&&!Array.isArray(s.zh)?s.zh:(s.zh={});
const ZH_KEYS=['heard','way','lights','dinner','call'];
function zhSanitize(){
  const z=zh(),out={};
  for(const k of ZH_KEYS)if(z[k])out[k]=1;
  s.zh=out;
}
const zhDeck=()=>s.localProgress?.deck||{};
const zhGalley=()=>s.localProgress?.galley||{};
const galleyOpen=()=>!!zhDeck().galleyOpen;
const zhDoorSeen=()=>!!(zhDeck().galleyDoor||zhDeck().galleyOpen);
const zhBoatGiven=()=>!!(s.odd.mboat&&s.oddFate.mboat);

/* ---- речі з камбуза: чинна колекція й реєстр прочитаних записів, без нового набору й без досвіду ---- */
Object.assign(OD,{
  mboat:{xp:0,n:'Дерев’яний кораблик',d:'Корпус вирізано старанно, аж до рисок обшивки. Щоглу лише намічено, а на кормі хтось почав вирізати літеру й не закінчив.',
    gift:{label:'Віддати кораблик Зиновію',ready:()=>zinoviiPresent(),get record(){return s.tabs.kitchen?'Кораблик стоїть у Зиновія на кухні, на підвіконні, носом до моря.':'Кораблик Зиновій береже серед своїх речей.'},
      react:()=>zhBoatStory()}},
  mpan:{xp:0,n:'Мідна сковорідка',d:'Невелика, з вигнутою ручкою. Дно почорніло від вогню, але не прогоріло. На ручці — зарубка, щоб не плутати з іншими.',
    gift:{label:'Віддати сковорідку Зиновію',ready:()=>zinoviiPresent(),get record(){return s.tabs.kitchen?'Сковорідка висить у Зиновія на кухні, біля вікна.':'Сковорідку Зиновій береже серед своїх речей.'},
      react:()=>dlg({k:'story',title:'Сковорідка з «Мартина»',img:{t:'face',id:'zinovii'},
        body:`<p>${P('Зиновій')} проводить пальцем по зарубці на ручці. ${Q('Моя. На ній я смажив, коли шторм не давав розвести казан')}.</p>${s.tabs.kitchen?'<p>Він вішає сковорідку на цвях біля вікна.</p>':`<p>Він загортає сковорідку в полотно. ${Q('Знадобиться, як буде де куховарити')}.</p>`}`})}},
  mrecipes:{doc:1,xp:0,n:'Розмокла книга рецептів',d:'Сторінки злиплися від морської води. Розбірливо лише кілька рядків. Рівним почерком: «Юшку не квапити. Сіль — наприкінці». Нижче, іншою рукою, кривіше: «Перевірив. Правда». На останньому аркуші — стовпчик імен, половину змило.',
    gift:{label:'Віддати книгу Зиновію',ready:()=>zinoviiPresent(),get record(){return s.tabs.kitchen?'Книга сохне в Зиновія на кухні, біля вікна.':'Книгу Зиновій береже серед своїх речей.'},
      react:()=>dlg({k:'story',title:'Книга з камбуза',img:{t:'face',id:'zinovii'},
        body:`<p>${P('Зиновій')} обережно розгортає злиплі сторінки. ${Q('Тут половина того, що я знаю. А на полях — Маркові «перевірив». Нічого, висушимо. Колись розберемо, що вода залишила')}.</p>`})}},
  mdiary:{doc:1,xp:0,n:'Щоденник Марка',d:'«…Майстер каже, що юшку не квапляться солити. Записую, бо забуду… Сьогодні вирізав корму. Щогла ще не тримається, доклею на березі…» Кількох сторінок бракує. «…Ніч. Туман такий, що не видно бака. Попереду світилися два вогні. Один стояв на місці. Другий ішов то ближче, то далі, і я не зрозумів, чи то він рухається, чи ми. Хотів гукнути майстра, та…» Далі сторінки вирвано.'}
});
Object.assign(ODI,{mboat:'o_boat',mpan:'o_pan',mrecipes:'o_book',mdiary:'o_diary'});
Object.assign(ICO,{
  o_boat:['............','.....e......','.....e7.....','.....e77....','.....e777...','.....e......','.cdddddddde.','..cddddddd..','...cccccc...','............','............','............'],
  o_pan:['............','............','...dddd.....','..deeeed....','.deeggeed...','.deeeeeedccc','..deeeed....','...dddd.....','............','............','............','............'],
  o_book:['............','............','..cccccccc..','..cbaabaac..','..cbaaaaac..','..cbaab5ac..','..cba55aac..','..cbaaaaac..','..cccccccc..','............','............','............'],
  o_diary:['............','............','...ccccccc..','...cdbbbbc..','...cdb9b9c..','...cdbbbbc..','...cdb9bbc..','...cdbbbbc..','...ccccccc..','............','............','............']
});

/* ---- юшка «Дорога додому»: одна порція, чинні регенерація й Бадьорість, без рецепта ---- */
IT.roadsoup={n:'Юшка «Дорога додому»',ic:'(~)',use:'regen',regen:[30,120],fx:{id:'ap1',p:1,left:2,w:2},
  d:'Відновлює до 30 здоров’я за 120 с поза боєм. Бадьорість: +1 очко дії на початку двох наступних боїв, займає 2 ситості.'};
ICO.roadsoup=['............','....7.7.....','.....7.7....','............','.dddddddddd.','.dgHHHHHHgd.','.dHHgHHgHHd.','..dHHHHHHd..','..ddddddddd.','...dddddd...','....dddd....','............'];
ILD.roadsoup='Улюблена юшка Марка. Зиновій зварив її один раз, на спільну вечерю. '+IT.roadsoup.d;

/* ---- двері камбуза на палубі (доповнення до чинної зони deck) ---- */
const galleyPryReady=p=>!!(zh().way&&s.f.hook&&!p.galleyOpen);
Object.assign(LOCAL_ZONES.deck.objects,{
  galleyDoor:{label:'Оглянути низькі двері',x:70,y:96,art:seen=>galleyDoorArt(false,seen),
    ready:p=>!p.galleyOpen&&!galleyPryReady(p),obsReady:p=>!p.galleyOpen,
    text:()=>'Двері в низьку надбудову перекосило. Між одвірком і стулкою засів уламок реї, і вони не відчиняються ширше за долоню. Зсередини тягне холодним попелом.'
      +(zh().way&&!s.f.hook?' Підважити б їх чимось довгим.':'')},
  galleyPry:{label:'Підважити двері багром',entry:'galley',x:70,y:96,art:()=>galleyDoorArt(false,true),ready:galleyPryReady,
    run(p){p.galleyDoor=1;p.galleyOpen=1;say('Ти заводиш гак багра під нижню завісу й налягаєш. Уламок реї вискакує, і двері з рипом відходять.','world')}}
});
Object.assign(LOCAL_ZONES,{
  galley:{tab:'shore',at:'',parent:'deck',title:()=>'Камбуз «Мартина»',entry:'Зайти до камбуза',ready:galleyOpen,
    entryArt:()=>galleyDoorArt(true,true),entryX:70,entryY:96,backLabel:'На палубу',exitArt:()=>galleyExitArt(),exitY:104,
    desc:()=>zh().dinner?'У камбузі тихо. Крізь щілину в даху падає світло на стіл, за яким колись їли двоє.':
      'Низька стеля, закіптявлені балки. Усе тут прикручене й прибите, щоб не з’їхало в хитавицю. Пахне холодним попелом і сіллю.',
    background:()=>galleyBg(),scenery:galleyScenery,
    objects:{
      stove:{label:'Оглянути піч',x:70,y:34,art:seen=>galleyStoveArt(seen),
        text:'Корабельна піч ще тримає форму. Заслінку прихоплено гачком, щоб не відчинялася в хитавицю. На цеглі біля неї видряпано: «Не квапся». Почерк упевнений, літери глибокі.'},
      table:{label:'Оглянути стіл',x:144,y:80,art:seen=>galleyTableArt(seen),
        text:'Стільницю порізано ножами вздовж і впоперек. По краю — рівний рядок рисок, так рахують дні в морі. У кутку хтось вирізав маленьку рибку, таку саму, як на черпаку.'},
      cupboard:{label:'Оглянути пошкоджену шафу',x:258,y:24,art:seen=>galleyCupboardArt(seen),run:zhCupboard,
        text:'Дверцята шафи висять на одній завісі. На полицях — лише сіль у щілинах.'},
      boat:{label:'Роздивитися річ на полиці',ready:()=>!s.odd.mboat,x:212,y:30,art:()=>galleyBoatArt(),run:zhBoatFind},
      book:{label:'Взяти книгу з полички над піччю',ready:()=>!s.odd.mrecipes,x:98,y:14,art:()=>galleyBookArt(),run:zhBookFind},
      chest:{label:'Оглянути завал біля лави',ready:p=>!p.chest&&!p.chestOpen,obsReady:p=>!p.chestOpen,next:'chestFree',x:226,y:96,art:seen=>galleyChestArt(seen,false),
        text:'Лава зірвалася з кріплень і навалилася на щось. З-під уламків визирає кут невеликої скриньки з вирізаним вітрилом на кришці.'},
      chestFree:{label:'Розібрати уламки',next:'chestEmpty',ready:p=>!!p.chest&&!p.chestOpen,x:226,y:96,art:()=>galleyChestArt(true,false),run:zhChestOpen},
      chestEmpty:{label:'Оглянути скриньку',ready:p=>!!p.chestOpen,x:226,y:96,art:()=>galleyChestArt(true,true),
        text:'Скринька порожня. На внутрішньому боці кришки вирізано вітрило й нерівні літери.'}
    }}
});
function zhCupboard(p){
  if(p.cupboard)return;
  p.cupboard=1;add('wood',ZH_CUPBOARD.wood);add('scrap',ZH_CUPBOARD.scrap);
  odd('mpan','',{popup:false});
  dlg({k:'find',odd:'mpan',title:'Шафа камбуза',img:{t:'icon',id:'o_pan'},
    body:'<p>За перекошеними дверцятами — кілька цілих дощечок і жмут корабельних цвяхів. На нижній полиці, загорнута в ганчірку, лежить мідна сковорідка.</p>',
    gains:[costTxt(ZH_CUPBOARD),'Сковорідку можна оглянути на полиці.']});
}
function zhBoatFind(p){
  if(s.odd.mboat)return;
  p.boat=1;odd('mboat','',{popup:false});
  dlg({k:'find',odd:'mboat',title:'Дерев’яний кораблик',img:{t:'icon',id:'o_boat'},
    body:`<p>На полиці, між мотузком і порожньою банкою, стоїть дерев’яний кораблик завдовжки з долоню. ${OD.mboat.d}</p>`,
    gains:['Кораблик можна оглянути на полиці.']});
}
function zhBookFind(p){
  if(s.odd.mrecipes)return;
  p.book=1;odd('mrecipes','',{popup:false});
  dlg({k:'find',odd:'mrecipes',title:'Книга рецептів',img:{t:'icon',id:'o_book'},body:`<p>${OD.mrecipes.d}</p>`,gains:['Книгу можна перечитати на полиці.']});
}
function zhChestOpen(p){
  if(p.chestOpen)return;
  p.chest=1;p.chestOpen=1;
  say('Ти відтягуєш уламки лави. Скринька не замкнена.','world');
  if(s.odd.mdiary)return;
  odd('mdiary','',{popup:false});
  dlg({k:'find',odd:'mdiary',title:'Скринька з вітрилом',img:{t:'icon',id:'o_diary'},
    body:`<p>У скриньці — ножик, кілька стружок і зошит у цератовій обкладинці. Сторінки розмокли, частину вирвано.</p><p>${OD.mdiary.d}</p>`,
    gains:['Щоденник можна перечитати в журналі.']});
}

/* ---- розмови: одноразові факти, постійні теми, теплішання ---- */
const zhCanTalk=()=>zinoviiPresent()&&zinoviiCardContext()&&localCanAct()&&!s.dlg.length;
const zhSoupTopicReady=()=>zinoviiPresent()&&rcpKnown('soup')&&!zh().heard;
const zhGalleyReady=()=>zinoviiPresent()&&(zh().heard||zhDoorSeen())&&!zh().way;
const zhBoatReady=()=>zinoviiPresent()&&!!s.odd.mboat&&!s.oddFate.mboat;
const zhDiaryReady=()=>zinoviiPresent()&&!!s.odd.mdiary&&!zh().lights;
const zhDinnerAvail=()=>zhBoatGiven()&&!!zh().lights&&!zh().dinner;
const zhDinnerOpen=()=>zhDinnerAvail()&&zinoviiPresent()&&!!s.tabs.kitchen;
const zhDinnerReady=()=>zhDinnerOpen()&&atFishKitchen();
const ZH_FACE={t:'face',id:'zinovii'};
const ZH_MENTION='Мій юнга теж спершу квапився. Кидав рибу в холодну воду, щоб швидше. Марко… Ну, вари, вари. Потім навчився чекати, і ти навчишся';
function zhHear(){zh().heard=1}
function zhSoupTalk(){
  if(!zhSoupTopicReady()||!zhCanTalk())return;
  zhHear();
  dlg({k:'story',title:'Юшка на «Мартині»',img:ZH_FACE,
    body:`<p>${P('Зиновій')} дивиться на вогонь. ${Q('На «Мартині» я варив її щовечора. Був у мене юнга, Марко. Спершу кидав рибу в холодну воду, щоб швидше. Потім навчився чекати. Тямущий хлопець, усе записував')}.</p><p>Він замовкає й довго мішає порожню кружку.</p>`});
  save();
}
function zhGalleyTalk(){
  if(!zhGalleyReady()||!zhCanTalk())return;
  const seen=zhDoorSeen(),z=zh();
  z.heard=1;z.way=1;
  dlg({k:'story',title:'Камбуз «Мартина»',img:ZH_FACE,
    body:`<p>${P('Зиновій')} ${seen?'слухає про низькі двері й киває.':'креслить пальцем у попелі обрис палуби.'} ${Q((seen?'То мій камбуз. ':'За щоглою, біля корми, є низькі двері. То мій камбуз. ')+'Рею, видно, кинуло на одвірок. Не ламай. Підваж багром знизу, біля завіс, і двері самі відійдуть')}.</p><p>${Q('Ми там із Марком щодня поралися. Там лишилося багато чого')}.</p>`});
  save();
}
function zhBoatStory(){
  const diary=!!s.odd.mdiary;
  dlg({k:'story',title:'Кораблик для брата',img:{t:'icon',id:'o_boat'},
    body:`<p>${P('Зиновій')} бере кораблик обома руками, наче той може розсипатися. ${Q('Марко різав його для молодшого брата. Щовечора, після вахти. Казав, привезе додому, хай малий пускає в калюжі')}.</p>`+
      `<p>${Q('Я обіцяв допомогти йому дістатися додому. Обіцяв, хранителю. А тієї ночі ми розминулися в тумані. Я не бачив, щоб його забрало море. Не бачив, то й не знаю')}.</p>`+
      `<p>${Q(diary?'А його записи ти вже знайшов. Бережи їх':'У нього була скринька з вітрилом на кришці. Там він тримав свої записи. Шукай під лавою, як буде нагода')}.</p>`+
      (s.tabs.kitchen?'<p>Зиновій ставить кораблик на підвіконня, носом до моря, і поправляє, щоб стояв рівно.</p>':
        `<p>Зиновій загортає кораблик у чисте полотно. ${Q('Як буде в мене справжня кухня, поставлю його на видному місці')}.</p>`)});
  save();
}
function zhBoat(){
  if(!zhBoatReady()||!zhCanTalk())return;
  zhHear();s.oddFate.mboat=1;zhBoatStory();
}
function zhDiaryTalk(){
  if(!zhDiaryReady()||!zhCanTalk())return;
  const z=zh(),boat=zhBoatGiven();
  z.heard=1;z.lights=1;readOddDocument('mdiary');
  dlg({k:'story',title:'Два вогні',img:{t:'icon',id:'o_diary'},
    body:(boat?'':`<p>${P('Зиновій')} впізнає цератову обкладинку раніше, ніж ти її розгортаєш. ${Q('Маркова. Він усе туди записував: що варили, що бачив, що вирізав')}.</p>`)+
      `<p>${P('Зиновій')} довго читає останню сторінку, тримаючи її ближче до вогню. ${Q('Два вогні… Я тієї ночі стояв біля дверей камбуза. Бачив саму темряву. Маяк мовчав, так і записали')}.</p>`+
      `<p>${Q('А він бачив два. Один стояв, другий ішов. Марко не вигадував, не такий він був. Може, туман грав зі світлом. А може… Не знаю, хранителю. Чесно, не знаю')}.</p>`+
      `<p>${Q(boat?'Приходь до мене ввечері. Зварю те, що він любив':'Знайдеш іще щось його, неси мені')}.</p>`});
  save();
}
function zhDinner(){
  if(!zhDinnerReady()||!zhCanTalk())return;
  const z=zh();z.dinner=1;z.call=1;
  // Текст показує фактично нараховане: той самий розрахунок, що й xp().
  const gained=Math.round(xpGain(ZH_XP));
  xp(ZH_XP);giveI('roadsoup',1);
  dlg({k:'story',title:'Вечеря на двох',img:ZH_FACE,
    body:`<p>${P('Зиновій')} ставить на стіл дві миски. ${Q('Марко називав її «дорогою додому». Казав, що пахне, як у матері на печі. Я й не сперечався')}.</p>`+
      `<p>Ви їсте мовчки. Потім Зиновій розповідає, як хлопець учився в’язати морські вузли й плутав їх, як вирізав рибку на стільниці, як записував у зошит кожен рецепт. Кораблик на підвіконні дивиться на море.</p>`+
      `<p>${Q('Як будеш далеко, хранителю, питай про «Мартина». Про хлопця з ножиком і зошитом. Може, хтось бачив')}.</p>`+
      `<p>${Q('А я лишаюся тут, біля вогню. Як він шукатиме дорогу, побачить світло. Решту юшки візьми із собою')}.</p>`,
    gains:[`+${gained} досвіду`,IT.roadsoup.n]});
  say(`Вечеря із Зиновієм. +${gained} досвіду.`,'story');
  save();
}
// Ініціатива Зиновія: одна тиха звістка, коли вечеря вже можлива. Без діалогів, що переривають гру.
// Тип 'quest', не 'story': берегова знахідка в черзі (shoreFindTick) не відкидається.
function zhTick(){
  const z=zh();
  if(z.call||!zhDinnerOpen()||s.cb||s.raid||MG)return;
  z.call=1;say('Зиновій накриває стіл на двох і чекає на тебе.','quest');dirty=1;save();
}
function zhGive(id){
  if(!['mpan','mrecipes'].includes(id)||!s.odd[id]||s.oddFate[id]||!zhCanTalk())return;
  s.oddFate[id]=1;OD[id].gift.react();save();
}
// Кнопки в картці Зиновія (сцена й список використовують ту саму картку).
function zhTalkButtons(){
  return (zhSoupTopicReady()?btn('Запитати про юшку на «Мартині»','zhSoup'):'')+
    (zhGalleyReady()?btn('Запитати про камбуз «Мартина»','zhGalley'):'')+
    (zhDiaryReady()?btn('Показати щоденник Марка','zhDiary'):'')+
    (zhDinnerReady()?btn('Сісти до вечері','zhDinner'):zhDinnerOpen()?'<span class="m">Зиновій чекає на кухні.</span>':'');
}
function zhFindButtons(){
  return (zhBoatReady()?btn('Показати кораблик Зиновію','zhBoat'):'')+
    ['mpan','mrecipes'].filter(id=>s.odd[id]&&!s.oddFate[id]&&zinoviiPresent()).map(id=>btn(OD[id].gift.label,'zhGive',id)).join('');
}
// Постійні теми після подій і тепліше привітання. Лише відомі події етапу I.
function zhGreeting(){
  const z=zh();
  if(z.dinner)return 'Заходь, хранителю. Тобі тут завжди наллю.';
  if(zhBoatGiven())return 'А, хранителю. Сідай ближче до вогню.';
  return 'Ну що, хранителю?';
}
function zhTopics(){
  const z=zh(),L=[];
  if(!z.heard)return L;
  L.push({id:'marko',label:'Про Марка',text:z.dinner?'Я все думаю, що він бачив тієї ночі. Будеш далеко, питай про нього. Я тут почекаю.':
    zhBoatGiven()?(s.tabs.kitchen?'Кораблик стоїть, щогли чекає.':'Кораблик у мене, щогли чекає.')+' Марко доробив би за вечір. Руки в нього були золоті.':
    'Марко був у мене юнгою. Руки золоті, а голова ще краща. Усе записував, усе хотів знати.'});
  if(z.lights)L.push({id:'lights',label:'Про два вогні',text:'Темно було, хранителю. Маяк мовчав. А він бачив два вогні. Я не кажу, що він помилився. Кажу, що не розумію.'});
  if(z.dinner)L.push({id:'stay',label:'Про маяк',text:'Тут тепло, і є для кого варити. Я лишаюся. Як хтось шукатиме дорогу, побачить світло.'});
  return L;
}
// Кухня: що стоїть на підвіконні й біля вікна. Лише знайдене й передане.
const zhKitchenThings=()=>({boat:zhBoatGiven(),pan:!!(s.odd.mpan&&s.oddFate.mpan),book:!!(s.odd.mrecipes&&s.oddFate.mrecipes),cloth:!!(zh().dinner&&zhBoatGiven())});
function zhKitchenText(){
  const k=zhKitchenThings(),L=[];
  if(k.boat)L.push(k.cloth?'На підвіконні, на вишитій серветці, стоїть Марків кораблик, носом до моря.':'На підвіконні стоїть Марків кораблик, носом до моря.');
  if(k.book)L.push('Поруч сохне розмокла книга рецептів із «Мартина».');
  if(k.pan)L.push('Біля вікна на цвяху висить мідна сковорідка.');
  return L.join(' ');
}
