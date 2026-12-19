/* «Новий дім» — Горпина, Петрик і стара хатина помічника хранителя (P4.6.6a, #177; дизайн #175).
   Стан — лише одноразові факти s.nh: look (ранній огляд), offer (пропозиція Горпини), stage (0–4, завершені стадії),
   call (тиха звістка про новосілля), party (новосілля), charm (талісман видано). Огляди в хатині — s.localProgress.hut.
   Без лічильників, таймерів, шкал довіри, голоду чи догляду. Подальші розділи (II–V) не закладено й не показано. */
const NH_XP=50;                                   // пробне число до P4.10 (рішення 40)
const NH_TRAPS=1.1;                               // +10% ятерів після стадії 4, пробне (рішення 23)
const NH_FIND=1.05;                               // «Вогник дому»: ×1,05 до базового шансу (рішення 24)
// Ціни стадій — рішення 22 (пробні до P4.10). Розчищення безкоштовне.
const NH_STAGES=[
  {id:'clear',c:{},t:'Розчистити хатину',q:'Розчистити стару хатину.'},
  {id:'walls',c:{wood:40},t:'Полатати стіни, двері й вікна',q:'Полатати стіни, двері й вікна.'},
  {id:'roof',c:{wood:40,scrap:20},t:'Перекрити дах і скласти піч',q:'Перекрити дах і скласти піч.'},
  {id:'settle',c:{wood:20,scrap:10},t:'Облаштувати хатину для родини',q:'Облаштувати хатину, щоб Горпина з Петриком могли переселитися.'}];
const nh=()=>s.nh&&typeof s.nh==='object'&&!Array.isArray(s.nh)?s.nh:(s.nh={});
const NH_KEYS=['look','offer','call','party','charm','lesson','work','trapUp'];
function nhSanitize(){
  const z=nh(),out={};
  for(const k of NH_KEYS)if(z[k])out[k]=1;
  const st=Math.max(0,Math.min(4,Math.floor(+z.stage||0)));
  if(out.offer&&st)out.stage=st;
  if(out.party&&out.stage!==4)delete out.party;
  if(out.call&&out.stage!==4)delete out.call;
  if(out.work&&out.stage!==4)delete out.work;
  if(out.trapUp&&!out.work)delete out.trapUp;
  s.nh=out;
}
const horpynaPresent=()=>!!(s.f.horpyna||s.mst?.horpyna);
const nhStage=()=>nh().stage||0;
const nhSettled=()=>nhStage()>=4;
const nhPartyDone=()=>!!nh().party;
const nhHut=()=>s.localProgress?.hut||{};
const nhCostPlain=c=>Object.keys(c).map(k=>c[k]+' '+({wood:'плавника',scrap:'брухту'}[k]||RN[k])).join(', ');
// Єдине джерело коефіцієнта ятерів: виробництво (онлайн і офлайн через flow) та описи.
// Множники переселення (+10%) і вдосконалення (+10%) — від спільної бази, див. trapsMult у 27d.
const trapsRate=()=>0.25*wolf()*trapsMult()*shorePlantRate();
// Чинний слот оберега: множник лише до базового шансу рідкісних берегових знахідок (SHORE_FINDS).
const shoreFindMult=()=>{const id=s.eq?.charm;return id&&IT[id]?.rareFind?IT[id].rareFind:1};

/* ---- талісман «Вогник дому»: чинний слот оберега, +1 здоров’я, шанс рідкісних знахідок ---- */
IT.homelight={n:'Вогник дому',ic:'*~',slot:'charm',hp:1,rareFind:NH_FIND,
  d:'Плетений талісман зі шматочком морського скла. Подарунок Горпини й Петрика. +1 здоров’я. Поки споряджений, рідкісні знахідки на березі трапляються на 5% частіше від звичайного.'};
ICO.homelight=['............','.....dd.....','....d..d....','....d..d....','.....dd.....','....cdc.....','...cdUdc....','...dUTUd....','...cdUdc....','....cdc.....','.....c......','............'];
ILD.homelight=IT.homelight.d;

/* ---- портрет Петрика: той самий конструктор, що й у інших мешканців ---- */
FACES.petryk=()=>faceBuf('petryk',0);

/* ---- хатина в дворі: ранній огляд, далі — вхід до локальної сцени ---- */
const NH_LOOK='Неподалік маяка стоїть стара хатина. Стріха провалилася, вікно забите навхрест, а на призьбі виросла трава. Колись тут жили.';
function nhLook(){
  if(!s.f.looked||s.tab!=='home'||localCurrent()||!localCanAct())return;
  const first=!nh().look;nh().look=1;
  say(NH_LOOK+(horpynaPresent()&&!nh().offer?' Горпина теж туди поглядає.':''),'world');
  if(first)save();
}

/* ---- локальна сцена хатини: стадії й короткі огляди ---- */
const nhStageReady=n=>()=>!!nh().offer&&nhStage()===n;
const nhStageObj=(n,x,y,art)=>({label:()=>NH_STAGES[n].t+(Object.keys(NH_STAGES[n].c).length?' ('+nhCostPlain(NH_STAGES[n].c)+')':''),
  ready:nhStageReady(n),ok:()=>afford(NH_STAGES[n].c),x,y,art,run:()=>nhBuild(n),stage:1});
LOCAL_ZONES.hut={tab:'home',at:'',parent:'',title:()=>nhSettled()?'Хатина Горпини':'Стара хатина',
  entry:'Зайти до хатини',ready:()=>!!(s.f.looked&&nh().offer),backLabel:'До двору',exitY:30,
  exitArt:()=>nhDoorExitArt(),
  desc:()=>nhPartyDone()?'У хатині тепло й світло. Пахне глиною, сіттю й пирогом із рибою. Тут знову живуть.':
    nhSettled()?'Біла піч, лава попід стіною, сіті біля вікна. Хата ще пахне свіжою глиною.':
    nhStage()>=3?'Над головою знову дах. У печі тріщить вогонь, і стіни поволі сохнуть.':
    nhStage()>=2?'Шпари в стінах закладено, нові двері рипнули й зачинилися. Тільки крізь дах іще видно небо.':
    nhStage()>=1?'Сміття винесено. Стіни ще світять шпарами, і крізь дах видно небо.':
    'Під ногами — трухляві дошки, листя й уламки стріхи. Крізь діру в даху видно небо.',
  background:()=>nhInteriorBg(),bgKey:()=>nhHutKey(),scenery:p=>nhInteriorScenery(p),
  extra:()=>nhZoneExtra(),
  objects:{
    clear:nhStageObj(0,114,84,()=>nhRubbleArt()),
    walls:nhStageObj(1,108,30,()=>nhWindowArt(0,true)),
    roof:nhStageObj(2,228,22,()=>nhStoveArt(0,true)),
    settle:nhStageObj(3,138,92,()=>nhSettleArt()),
    party:{label:'Сісти до святкового столу',stage:1,ready:()=>nhSettled()&&!nhPartyDone(),x:132,y:84,art:()=>nhTableArt(true),run:()=>nhParty()},
    notches:{label:'Оглянути одвірок',ready:()=>nhStage()>=1,x:65,y:36,artKey:()=>nhSettled()?'s':'o',art:seen=>nhNotchesArt(seen),
      text:()=>'На одвірку — зарубки, одна над одною. Біля кожної по крапці: одна, дві, три. Так позначали дітей, щоб не плутати, хто вже вищий. Найнижча зарубка — '+(nhSettled()?'свіжа, Петрикова.':'нижча за Петрика.')},
    window:{label:'Оглянути вікно',ready:()=>nhStage()!==1,x:108,y:30,artKey:()=>nhStage()>=2?'n':'o',art:seen=>nhWindowArt(nhStage()>=2?1:0,false),
      text:()=>nhStage()>=2?'Нова рама, а скло — старе: його знайшли в скрині, загорнуте в полотно. Звідси видно маяк.':'Вікно забите дошками навхрест. Крізь шпари свистить вітер.'},
    mysnyk:{label:'Оглянути мисник',ready:()=>nhStage()>=1,x:152,y:30,art:seen=>nhMysnykArt(seen),
      text:'На миснику — глиняні миски з вицвілими калиновими гронами. Кожну мили сотні разів, аж стерлася полива на краях. Жодна не розбита.'},
    stove:{label:'Оглянути піч',ready:()=>nhStage()!==2||!nh().offer,x:228,y:22,artKey:()=>(nhStage()>=3?'n':'o')+(nhPartyDone()?'p':''),art:seen=>nhStoveArt(nhStage()>=3?1:0,false),
      text:()=>nhPartyDone()?'Піч тепла. На припічку сохнуть Петрикові черевики, а в челюсті стоїть горщик.':
        nhStage()>=3?'Горпина обмазала піч свіжою глиною й побілила. На комині вона пальцем вивела маленьку квітку.':
        'Піч потріскалася, комин обвалився всередину. На припічку — глиняний горщик без ручки.'},
    svolok:{label:'Оглянути сволок',ready:()=>nhStage()>=3,x:190,y:4,art:seen=>nhSvolokArt(seen),
      text:'На сволоку вирізано сонечко й хрестик: так колись благословляли дім. Поруч — залізний гак, на якому вішали колиску. Горпина довго на нього дивиться.'},
    // Куточок дивовиж (P4.6.6d): огляд відкриває окремі речі з історіями Петрика.
    corner:{label:'Оглянути куточок дивовиж',ready:nhSettled,x:78,y:48,artKey:()=>nhHorseGiven()?'h':'o',art:()=>nhCornerArt(),text:()=>nhCornerText(),run:p=>pkCorner(p)},
    wonders:{label:()=>pk().gave?'Оглянути компас і пляшку на поличці':'Оглянути пляшку на поличці',ready:()=>nhSettled()&&!!pk().open,x:78,y:71,artKey:()=>pk().gave?'g':'b',art:()=>pkLowShelfArt(),run:p=>{p.wonders=1;pkCorner(p)}},
    pkmap:{label:'Подивитися карту Петрика',ready:()=>nhSettled()&&!!pk().gave,x:80,y:29,artKey:()=>pkMapKey(),art:()=>pkWallMapArt(),run:p=>{p.pkmap=1;pkShowMap()}},
    worksite:{label:()=>nh().work?'Оглянути місце для плетіння':'Облаштувати місце для плетіння ('+nhCostPlain(NH_WORK_COST)+')',
      ready:()=>horpynaPresent()&&nhSettled(),ok:()=>!!nh().work||afford(NH_WORK_COST),stage:1,x:183,y:32,artKey:()=>nh().work?'w':'o',
      art:()=>nhWorksiteArt(!!nh().work),
      // До облаштування — оплата й діалог; після — повторний огляд (без оплати).
      run:p=>{if(!nh().work){nhWorksite();return}p.worksite=1;say(localObservation(localDef('hut').objects.worksite,p),'world');save()},
      text:()=>nh().work?'Рама з жердин, на ній недоплетена сітка. На кілках — мотки мотузки, у кошику — поплавці з кори. Човники Горпина розклала за розміром.':''},
    table:{label:'Оглянути стіл',ready:nhPartyDone,x:132,y:84,artKey:()=>'t',art:seen=>nhTableArt(false),
      text:'На столі — вишитий рушник, на ньому хлібина й миска з юшкою. Зиновій казав, що на новосілля хліб має лишитися до ранку.'}
  }};
const NH_STAGE_KEYS=['clear','walls','roof','settle'];

/* ---- стадії: одноразова дія, чинна оплата, жодної втрати при браку ---- */
function nhBuild(n){
  const S=NH_STAGES[n];
  if(!S||!nh().offer||nhStage()!==n)return false;
  if(!afford(S.c)){say('Бракує матеріалів: '+nhCostPlain(S.c)+'.','info');return false}
  pay(S.c);nh().stage=n+1;localState('hut')[S.id]=1;
  const story=NH_STAGE_STORY[n]();
  dlg({k:'story',title:story.title,img:{t:'face',id:story.face||'horpyna'},body:story.body,gains:story.gains||[]});
  say(story.log,'build');
  save();return true;
}
const NH_STAGE_STORY=[
  ()=>({title:'Розчищення',log:'Хатину розчищено.',
    body:`<p>${P('Горпина')} підтикає спідницю й першою береться за трухляві дошки. Ви виносите їх оберемками, а з ними — листя, мох і пташине гніздо, давно покинуте.</p>`+
      `<p>${P('Петрик')} вимітає кутки віником із ковили. Під лавою, у попелі, він знаходить глиняного свищика-пташку, дмухає — і хата вперше за багато років озивається тоненьким свистом. ${Q('Мамо, тут жив хлопчик! Точно капітан')}.</p>`+
      `<p>Горпина проводить долонею по одвірку. ${Q('Тут міряли дітей. Ну, нічого. Стіни стоять — значить, хата жива')}.</p>`}),
  ()=>({title:'Стіни, двері й вікно',log:'Стіни, двері й вікно полатано.',
    body:`<p>Ти тешеш дошки, а ${P('Горпина')} конопатить шпари мохом і глиною, ще й підказує, де краще класти. ${Q('Не туди, хранителю. Вітер у нас із моря, звідти й затикай')}.</p>`+
      `<p>${P('Петрик')} подає цвяхи по одному й щоразу питає, чи цей найкращий. У старій скрині під лавою знаходиться загорнуте в полотно скло — якраз на вікно.</p>`+
      `<p>Нові двері стають на завіси. ${Q('Тепер вітер стукає, а не заходить')}, — каже Горпина й уперше за день сідає.</p>`}),
  ()=>({title:'Дах і піч',log:'Дах перекрито, піч складено.',
    body:`<p>Поки ти кладеш на крокви нові латі й прибиваєш їх цвяхами з брухту, ${P('Горпина')} обмазує піч глиною й перекладає комин. Руки в неї по лікті сірі. ${Q('Піч — то серце хати. Без неї тут лише стіни')}.</p>`+
      `<p>Увечері в печі вперше горить вогонь. Дим іде в комин, а не в хату. ${P('Петрик')} сидить на припічку й розповідає, що в печі живе маленький вогняний кіт і муркоче, коли тепло.</p>`}),
  ()=>({title:'Свій дім',log:'Горпина й Петрик переселилися до хатини.',
    body:`<p>Лава попід стіною, стіл, скриня з облізлою калиною на віку. ${P('Горпина')} розвішує біля вікна сіті й ставить поруч човник для плетіння. ${Q('Ось тут мені світла досить')}.</p>`+
      `<p>${P('Петрик')} облаштовує свій куточок: поличка над лавою, на ній мушля, гладенький камінець, перо чайки й свищик-пташка.${nhHorseGiven()?' Посередині — дерев’яний коник, мордою до моря.':''}</p>`+
      `<p>Перед сном Горпина ставить сина до одвірка й робить ножем нову зарубку, найнижчу. ${Q('Ну от. Тепер і ми тут записані')}.</p>`,
    gains:['Горпина й Петрик тепер живуть у хатині','Ятері ловлять на 10% більше риби']})
];

/* ---- коник: чинний подарунок, лише узгоджений зі станом житла ---- */
const nhHorseGiven=()=>!!(s.odd.woodhorse&&s.oddFate.woodhorse);
if(OD.woodhorse?.gift){
  Object.defineProperty(OD.woodhorse.gift,'record',{configurable:true,enumerable:true,
    get(){return nhSettled()?'Коник лишився в Петрика. Тепер він стоїть на поличці в його куточку, мордою до моря.':
      'Коник лишився в Петрика. Поки нема свого кута, Петрик носить його за пазухою.'}});
  OD.woodhorse.gift.react=()=>dlg({k:'story',title:'Коник для Петрика',img:{t:'icon',id:ODI.woodhorse},
    body:'<p>Петрик оглядає сколоте вухо й усміхається. «То від вітру. Він дуже швидкий». '+
      (nhSettled()?'Він ставить коника на поличку у своєму куточку, мордою до моря.</p>':'Він ховає коника за пазуху й двічі перевіряє, чи не випав.</p>')});
}

/* ---- куточок Петрика: лише атмосферні речі, без нової колекції й бонусів ---- */
function nhCornerText(){
  return 'На поличці над лавою — мушля, гладенький камінець, перо чайки й глиняний свищик-пташка.'+
    (nhHorseGiven()?' Посередині стоїть дерев’яний коник, мордою до моря.':'')+
    ' Петрик каже, що мушля з корабля морського царя, а камінець — драконове яйце, тільки ще не вилупилося.';
}

/* ---- розмови: постійні теми за чинним станом, без лічильників ---- */
const NH_CARDS={horpyna:'cl:horpyna',petryk:'cl:petryk'};
const nhCardContext=()=>horpynaPresent()&&s.tab==='home'&&!!s.f.looked&&!s.at&&(!localCurrent()||localCurrent()==='hut');
const nhCardId=id=>Object.values(NH_CARDS).includes(id);
const nhCanTalk=()=>nhCardContext()&&localCanAct()&&!s.dlg.length;
const nhMyron=()=>s.f.reunion||(s.c.myron||0)>0?'met':s.f.signal?'signal':'';
const nhOfferReady=()=>horpynaPresent()&&!nh().offer;
function nhOffer(){
  if(!nhOfferReady()||!nhCanTalk())return;
  const seen=!!nh().look;nh().offer=1;nh().look=1;
  dlg({k:'story',title:'Стара хатина',img:{t:'face',id:'horpyna'},
    body:`<p>${seen?`Ти згадуєш про стару хатину біля маяка. ${P('Горпина')} киває: ${Q('Бачила. Стріха пропала, а стіни ще тримаються')}.`:
      `${P('Горпина')} кивком показує на стару хатину біля маяка. ${Q('Бачив її? Стріха пропала, а стіни ще тримаються')}.`}</p>`+
      `<p>${Q('Ми з Петриком у тебе під ногами вже скільки. Я так не звикла, хранителю: на хуторі в мене все було своє, і сіті, і піч. Давай відновимо ту хату. Я сама візьмуся, ти лише допоможи з деревом і залізом')}.</p>`+
      `<p>${P('Петрик')} уже біля дверей маяка: ${Q('Мамо, а там є горище? А можна я буду на горищі?')}</p>`,
    btns:[['Відновимо разом','dlgok']]});
  save();
}
function nhGreeting(){
  if(nhPartyDone())return 'Заходь, хранителю. Тепер у нас є де сісти.';
  if(nhSettled())return 'А, хранителю. Двері в нас не зачиняються, заходь.';
  if(nh().offer)return 'Ну що, хранителю, беремося далі?';
  return 'Хранителю.';
}
function nhTopicsHorpyna(){
  const z=nh(),m=nhMyron(),L=[];
  L.push({id:'hutor',label:'Про хутір',text:'Над нашою затокою стояло шість хат. Сіті сохли на тинах, восени коптили рибу на всю зиму. Тепер там попіл. Не хочу про це довго, хранителю.'+
    (m==='met'?' Мирон каже, що колись відбудуємо. Може, й так.':'')});
  L.push(nhWeaveTopic());
  if(horpynaPresent())L.push(...atmosphereTopics('horpyna'));
  if(horpynaPresent()&&blueObserved())L.push({id:'blueLights',label:'Про блакитні вогники',text:BLUE_HINT,heard:blueHorpynaHeard});
  if(horpynaPresent()&&shellsStudied())L.push({id:'shells',label:'Про мушлі відпливу',text:SHELL_HINT});
  L.push({id:'zinovii',label:'Про Зиновія',text:z.party?'Зиновій каже, що пиріг треба солити дужче. А я кажу — менше. Хай собі сперечається, зате є з ким.':
    'Зиновій каже, що рибу треба коптити. А я кажу: в’ялити на вітрі, і край. Сперечаємося щовечора. То й добре.'});
  if(z.offer)L.push({id:'petryk',label:'Про Петрика',text:'Він не боїться ні крабів, ні вітру. Боїться тільки туману, хоч і не зізнається. Батько його теж нічого не боявся. Рибалив, доки звичайний шторм не забрав його човен. Задовго до туману, хранителю. Ми тоді й навчилися жити самі.'});
  if(z.stage>=2)L.push({id:'brother',label:m?'Про Мирона':'Про брата',text:m==='met'?'Мирон кличе нас до себе на Причал. А я кажу: ми тут удома. Хай краще він до нас ходить, бродом недалеко.':
    m==='signal'?'Він живий, хранителю. Мирон завжди так махав ліхтарем: три рази, пауза, ще три. Я мушу його побачити.':
    'Брат мій допомагав мені з малим, коли я лишилася сама. Учив Петрика в’язати вузли. Він рибалив далеко звідси. Не знаю, що з ним. Не питай поки.'});
  if(z.stage>=1&&!z.party)L.push({id:'hut',label:'Про хатину',text:z.stage>=4?'Тепер є куди повернутися ввечері. Я вже й забула, як воно.':
    z.stage>=3?'Піч тягне добре. Ще трохи облаштуємо — і переберемося.':
    z.stage>=2?'Стіни тримають. Тепер би дах, а то дощ — і все наше старання намокне.':
    'Хата добра, будували на віки. Тільки її давно ніхто не грів.'});
  if(z.party)L.push({id:'home',label:'Про дім',text:'Учора Петрик заснув, щойно ліг. Уперше відтоді, як ми пливли на світло. Дякую тобі, хранителю. Не кажи нічого, просто знай.'});
  return L;
}
function nhTopicsPetryk(){
  const z=nh(),L=[];
  L.push({id:'finds',label:'Про знахідки',text:z.stage>=1?'Я знайшов свищика! Він свистить, як чайка. Мама каже, тут жили діти. Я думаю, що вони були капітанами. Або піратами, тільки добрими.':
    'Я знаходжу в калюжах усяке. Одна мушля — з корабля морського царя, я точно знаю. Він її загубив, коли тікав від шторму.'});
  if(horpynaPresent())L.push(...atmosphereTopics('petryk'));
  L.push({id:'fog',label:'Про туман',text:'Я туману не боюся. Просто як він густий, я тримаюся за мамину спідницю. Щоб вона не боялася.'});
  if(s.f.seal)L.push({id:'seal',label:'Про Бурштина',text:amb().chime?'Бурштин розумний. Він знає, коли вода спаде, раніше за всіх. А дзвіночок — то його подарунок, я тільки нитки прив’язав.':
    amb().play?'Бурштин приносить рибку назад, як собака! А раз приніс камінець, що співає. Я з нього щось зроблю, от побачиш.':
    'Бурштин розумний. Він знає, коли вода спаде, раніше за всіх. І він мене впізнає, правда-правда. Як він лежить на камені після подарунка, з ним можна гратися.'});
  if(nhHorseGiven())L.push({id:'horse',label:'Про коника',text:nhSettled()?'Коник живе на поличці. Звідти видно море, йому подобається.':'Коник спить у мене за пазухою. Йому там тепло, а то в маяку протяги.'});
  if(z.stage>=1)L.push({id:'notch',label:'Про зарубки',text:nhSettled()?'Мама зробила мені зарубку на одвірку! Я поки найнижчий. Але я росту швидко, ось побачиш.':'На одвірку є зарубки, як у нас удома були. Я теж хочу. Мама каже: як буде наша хата.'});
  if(pk().gave)L.push({id:'places',label:'Про цікаві місця острова',text:pkPlacesText()});
  if(z.party)L.push({id:'keeper',label:'Про маяк',text:'Як виросту, буду хранителем. Або капітаном. Або і тим, і тим: удень плавати, а ввечері світити.'});
  return L;
}
function nhGreetingPetryk(){
  if(nhPartyDone())return 'Хранителю! Ти бачив мою поличку? Я її сам прибив. Ну, майже сам.';
  if(nhSettled())return 'Хранителю, у нас тепер своя хата!';
  if(nh().offer)return 'Хранителю, а коли буде горище?';
  return 'Хранителю, а ти знаєш, що в калюжах живуть зірки?';
}
const NH_NPC={
  horpyna:{n:'Горпина',face:'horpyna',topics:nhTopicsHorpyna,greet:nhGreeting},
  petryk:{n:'Петрик',face:'petryk',topics:nhTopicsPetryk,greet:nhGreetingPetryk}};
function nhMenu(who){
  const N=NH_NPC[who];
  return {k:'story',nhConversation:'menu',nhWho:who,title:'Розмова: '+N.n,img:{t:'face',id:N.face},
    body:`<p>${P(N.n)} ${who==='petryk'?'підбігає ближче.':'відкладає роботу.'} ${Q(N.greet())}</p>`,
    btns:[...N.topics().map(t=>[t.label,'nhAsk',who+':'+t.id]),['Закінчити розмову','dlgok']]};
}
function nhTalk(who){
  if(!NH_NPC[who]||!nhCanTalk())return;
  dlg(nhMenu(who));save();
}
function nhAsk(key){
  const d=s.dlg[0],[who,id]=String(key||'').split(':');
  if(!NH_NPC[who]||!nhCardContext()||s.cb||s.raid||MG||s.bellHold||!d?.nhConversation||d.nhWho!==who)return;
  if(!d.btns?.some(b=>b[1]==='nhAsk'&&b[2]===key))return;
  if(id==='back'&&d.nhConversation!=='menu')s.dlg[0]=nhMenu(who);
  else{
    if(d.nhConversation!=='menu')return;
    const topic=NH_NPC[who].topics().find(t=>t.id===id);if(!topic)return;
    topic.heard?.();
    if(who==='horpyna'&&id==='shells')s.f.shellHint=1;
    s.dlg[0]={k:'story',nhConversation:topic.id,nhWho:who,title:topic.label,img:{t:'face',id:NH_NPC[who].face},
      body:`<p>${Q(topic.text)}</p>`,btns:[['Ще запитання','nhAsk',who+':back'],['Закінчити розмову','dlgok']]};
  }
  dirty=1;save();
}

/* ---- новосілля: одноразово, без оплати, часу доби й побічних механік ---- */
const nhPartyReady=()=>horpynaPresent()&&nhSettled()&&!nhPartyDone();
function nhParty(){
  if(!nhPartyReady()||!nhCardContext()||!localCanAct()||s.dlg.length)return;
  const z=nh();z.party=1;z.call=1;
  const gained=Math.round(xpGain(NH_XP)),gift=!z.charm;
  xp(NH_XP);
  if(gift){z.charm=1;giveI('homelight',1)}
  const m=nhMyron(),zin=zinoviiPresent();
  dlg({k:'story',title:'Новосілля',img:{t:'face',id:'horpyna'},
    body:(zin?`<p>${P('Зиновій')} приносить казан юшки й пиріг із рибою, ще теплий. ${Q('На новосілля хліб має лишитися до ранку')}, — каже він і ставить хлібину на вишитий рушник.</p>`:'')+
      `<p>${P('Горпина')} садить тебе на покуті, на почесне місце. ${Q('Ти перший гість у цій хаті, хранителю. Так і буде')}.</p>`+
      `<p>${P('Петрик')} тягне тебе до свого куточка й розповідає про кожну річ на поличці: де знайшов, хто там жив і чому камінець — насправді драконове яйце.</p>`+
      `<p>Пізно ввечері Горпина довго дивиться на вогонь. ${Q('На хуторі в нас теж так сиділи. Я думала, що дому більше не буде. А він ось')}.`+
      (m==='met'?` ${Q('Мирон обіцяв прийти бродом, подивитися')}.`:m==='signal'?` ${Q('Шкода, Мирона тут нема. Але він бачить наше світло')}.`:'')+
      ` ${Q('Дякую тобі')}.</p>`+
      (gift?`<p>Петрик кладе тобі на долоню плетений шнурок, а в ньому — шматочок зеленого морського скла. ${Q('Мама плела, а скло я вибирав')}. Горпина всміхається: ${Q('Вогник дому. Щоб завжди знаходив дорогу назад')}.</p>`:'')+
      (zin?`<p>Наостанок Зиновій і Горпина таки сперечаються, чи пиріг треба було солити дужче.</p>`:''),
    gains:[`+${gained} досвіду`,...(gift?[IT.homelight.n]:[])]});
  say(`Новосілля в хатині Горпини. +${gained} досвіду.`,'story');
  save();
}
// Тиха звістка про новосілля: одна, тип 'quest' (не відкладає берегові знахідки), без діалогу, що перериває гру.
function nhTick(){
  const z=nh();
  if(z.call||!nhPartyReady()||s.cb||s.raid||MG)return;
  z.call=1;say('Горпина кличе на новосілля. Зиновій уже несе казан до хатини.','quest');dirty=1;save();
}

/* ---- кнопки в картках (сцена й список використовують ту саму картку) ---- */
function nhHorpynaButtons(){
  return (nhOfferReady()?btn('Поговорити про стару хатину','nhOffer'):'')+
    (nhPartyReady()?btn('Прийти на новосілля','nhParty'):'')+nhCraftButtons()+trapUpCardButton();
}
function nhZoneExtra(){
  const n=nhStage(),S=NH_STAGES[n];
  let h='';
  if(nh().offer&&S&&Object.keys(S.c).length)
    h+=`<p class="m">${S.t}: потрібно ${costTxt(S.c)} (маєш ${fmt(s.r.wood)} плавника${S.c.scrap?', '+fmt(s.r.scrap)+' брухту':''}).</p>`;
  h+=nhOrderPanel();
  return h+(horpynaPresent()?`<div class="cards">${nhInlineCard('horpyna')}${nhInlineCard('petryk')}</div>`:'');
}
// Картки мешканців (Зиновій, Горпина, Петрик) поводяться однаково: фокус, Escape, діалог поверх картки.
const residentCard=id=>id===ZINOVII_CARD||nhCardId(id);
const residentCanAct=id=>id===ZINOVII_CARD?zinoviiCardContext()&&localCanAct():nhCardContext()&&localCanAct();
// Паритет зі сценою двору: той самий огляд або вхід у списку дій.
function nhListButtons(){
  if(!s.f.looked)return '';
  return nh().offer?btn(LOCAL_ZONES.hut.entry,'zoneEnter','hut',{cls:'toggle'}):btn('Оглянути стару хатину','nhLook','',{cls:'toggle'});
}
