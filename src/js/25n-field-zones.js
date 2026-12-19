/* Нові ділянки узбережжя й «Мартина» для небойових можливостей (P4.8.3, #214, коментар 7459602843).
   Видимі сцени з об'єктами: завал уламків, кам'яний уступ, верхні скелі, ніс «Мартина», вантажна ніша.
   Логіка робіт, слоти циклу й нагороди — у 19b-field-work.js. Сюжетні гейти й секрети не змінюються. */
const fwWorkObj=(kind,label,x,y,art,extra={})=>({label,x,y,art,
  ready:extra.ready,ok:()=>fwSlotFree(kind==='haul'||kind==='dismantle'?'debris':'rock')&&(extra.ok?.()??true),
  run(){fwWork(kind)},obsReady:()=>false,...extra.more});
LOCAL_ZONES.debris={
  tab:'shore',at:'',parent:'',title:()=>'Завал уламків',entry:'Підійти до завалу уламків',
  ready:()=>!!s.f.deckSeen&&tideKnown(),entryCalm:1,
  // Місця входів підібрано так, щоб не перекривати чинні точки берега в усіх фазах води.
  entryArt:()=>debrisEntryArt(),entryX:93,entryY:35,
  desc:()=>'Вище лінії прибою громадяться викинуті штормами брус, обшивка й шматки корпусу.'+
    (fwCanHaul()||fwCanDismantle()?'':' Важкі уламки самотужки не зрушити.')+(fwSlotFree('debris')?'':' Цього припливу тут уже працював.'),
  background:()=>debrisBg(),exitArt:()=>outdoorBackArt(),exitY:96,
  objects:{
    heap:{label:'Оглянути завал',x:40,y:70,art:seen=>debrisHeapArt(seen),
      text:'Брус переплетений линвами, обшивка придавлена шматком борту. Після кожної великої води завал трохи зсувається.'},
    haul:fwWorkObj('haul','Розібрати важкий уламок',150,62,()=>debrisWreckArt(false),
      {ready:()=>fwCanHaul()&&!fwCanDismantle()}),
    dismantle:fwWorkObj('dismantle','Демонтувати великі рештки',150,62,()=>debrisWreckArt(true),
      {ready:()=>fwCanDismantle()})
  }
};
LOCAL_ZONES.ledge={
  tab:'shore',at:'',parent:'',title:()=>'Кам’яний уступ',entry:'Піднятися на кам’яний уступ',
  ready:fwLedgeOpen,entryCalm:1,
  entryArt:()=>ledgeEntryArt(),entryX:263,entryY:99,
  desc:()=>'Вузький уступ нависає над калюжами. '+(tideLow()||fw().path?'Камінь сухий, зачепи видно.':'Хвилі заливають нижні зачепи.'),
  background:()=>ledgeBg(),exitArt:()=>outdoorBackArt(),exitY:76,bgKey:()=>tideLow()||fw().path?'low':'high',
  scenery:()=>fwOnce('fishCache')?ob('ledge:cache-trace','','',obURL('ledge:cache-trace',()=>HI(smallShoreProp)('smallChest',true)),
    250,44,LZW,LZH,'','',{z:2,cls:'quiet-trace'}):'',
  objects:{
    gather:fwWorkObj('rock','Зібрати плавник і трави на уступі',170,70,()=>ledgeTwigArt(),
      {ready:()=>fwCanRock('ledge')}),
    fishCache:{label:'Оглянути щілину під навісом',x:250,y:44,art:()=>smallShoreProp('smallChest',fwOnce('fishCache')),
      ready:()=>(trainedFour('dex')||!!fw().path)&&!fwOnce('fishCache'),
      run(){fwOnceGive('fishCache',FW_ONCE.fishCache,'Під навісом хтось залишив рибальський сховок: сухарі, олію й записку.',
        ['Рибальський сховок','Записка в сховку: «Хто знайде — бери. Тільки вертай через уступ, поки вода не піднялася».'])}},
    markPath:{label:'Позначити безпечну стежку',x:100,y:96,art:()=>ledgePathArt(),
      ready:()=>trainedFour('dex')&&trainedFour('per')&&!fw().path,
      run(){fw().path=1;xp(3);say('Ти прокладаєш стежку там, де камінь не заливає. Тепер на уступ можна ходити за будь-якої води.','world')}}
  }
};
LOCAL_ZONES.cliffs={
  tab:'shore',at:'',parent:'ledge',title:()=>'Верхні скелі',entry:'Видертися на верхні скелі',
  ready:fwCliffsOpen,entryArt:()=>cliffsEntryArt(),entryX:206,entryY:30,backLabel:'На уступ',
  desc:()=>'Звідси видно весь берег і '+(s.f.zinovii?'нахилений корпус «Мартина»':'нахилений корпус великого корабля')+'. Вода сюди не дістає.',
  background:()=>cliffsBg(),exitArt:()=>outdoorBackArt(),exitY:104,
  objects:{
    gather:fwWorkObj('rock','Зібрати плавник і трави між скелями',110,80,()=>ledgeTwigArt(),
      {ready:()=>fwCanRock('cliffs')}),
    lookout:{label:()=>s.f.zinovii?'Роздивитися «Мартин» згори':'Роздивитися уламок корабля згори',x:230,y:40,art:()=>cliffsLookoutArt(),
      ready:()=>!fwOnce('lookout'),
      // Назву корабля гравець дізнається від Зиновія; до того — без імені.
      run(){const n=s.f.zinovii?'«Мартин»':'корабель';fwOnceGive('lookout',null,'Згори видно, як '+n+' сів на каміння: корма застрягла між валунами, а ніс розвернуло хвилею до берега.',
        [s.f.zinovii?'«Мартин» згори':'Корабель згори','Корма застрягла між валунами, ніс розвернуло хвилею до берега. Від каміння до бухти тягнеться смуга уламків.'])}}
  }
};
LOCAL_ZONES.bow={
  tab:'shore',at:'',parent:'deck',title:()=>'Ніс «Мартина»',entry:'Перейти проломлений настил',
  ready:()=>!!s.f.zinovii&&fwBowOpen(),entryArt:()=>bowEntryArt(),entryX:124,entryY:118,backLabel:'На палубу',
  desc:()=>'Настил під ногами прогинається. '+(fw().bridge?'Закріплені клинами дошки тримають надійно.':'Ступати доводиться по краях балок.'),
  background:()=>bowBg(),exitY:96,
  objects:{
    figure:{label:'Оглянути носову фігуру',x:240,y:30,art:seen=>bowFigureArt(seen),
      text:'Від носової фігури лишився тільки витертий тулуб. На брусі під нею — потемнілі патьоки старої смоли.'},
    rigging:{label:'Видертися на рангоут',x:150,y:24,art:()=>bowRiggingArt(),
      ready:()=>trainedThreshold('dex',7)&&!fwOnce('rigging'),
      run(){fwOnceGive('rigging',FW_ONCE.rigging,'На реї вцілів ящик зі скобами й смолою — корабельний запас на ремонт снастей.',
        ['Ящик на реї','На реї «Мартина» вцілів ящик зі скобами й смолою. Хтось тримав запас для ремонту снастей просто під рукою.'])}}
  }
};
LOCAL_ZONES.cargo={
  tab:'shore',at:'',parent:'deck',title:()=>'Вантажна ніша',entry:'Оглянути завалену нішу',
  ready:()=>!!s.f.zinovii&&!!s.localProgress.deck?.planks,entryArt:()=>cargoEntryArt(),entryX:272,entryY:100,backLabel:'На палубу',
  desc:()=>localState('cargo').open?'Балки лежать уздовж борту. Ніша відкрита.':
    'Бічну нішу під палубою завалило балками й поперечинами. '+(Object.values(CARGO_WAYS).some(w=>w.ready())?'':'Голими руками їх не зрушити.'),
  background:()=>cargoBg(),exitY:96,
  bgKey:()=>localState('cargo').open?'open':'closed',
  objects:{
    // Сцена показує завал; способи розібрати його — кнопками в переліку (щоб гарячі зони не перекривали одна одну).
    beams:{label:'Оглянути завал балок',x:120,y:40,art:()=>cargoBeamsArt(),ready:p=>!p.open,
      text:'Верхня поперечина затисла дві балки. Тягти навпростець не можна: зрушиш одну — інші осядуть.'},
    str7:{label:CARGO_WAYS.str7.label,ready:p=>!p.open&&CARGO_WAYS.str7.ready(),run(){cargoOpen('str7')}},
    block:{label:CARGO_WAYS.block.label,ready:p=>!p.open&&CARGO_WAYS.block.ready(),run(){cargoOpen('block')}},
    lever:{label:CARGO_WAYS.lever.label,ready:p=>!p.open&&CARGO_WAYS.lever.ready(),run(){cargoOpen('lever')}},
    crate:{label:'Відкрити окутий ящик',x:170,y:72,art:seen=>cargoCrateArt(seen),ready:p=>!!p.open,
      text:'Ящик порожній. Записку ти забрав.',run(p){if(p.crate){say('Ящик порожній.','info');return}cargoTake()}}
  }
};
// Пошкоджений настил на палубі: DEX+INT закріплює дошки клинами — прохід лишається для всіх.
LOCAL_ZONES.deck.objects.decking={label:'Оглянути проломлений настил',x:124,y:118,art:seen=>deckingArt(seen),
  // Гаряча зона огляду поступається входу на ніс, коли перейти вже можна.
  ready:()=>!!s.f.zinovii&&!fwBowOpen(),obsReady:()=>!fw().bridge,
  text:()=>trainedFour('dex')?'Дошки проломлено, але по краях балок можна пройти до носа.':'Настил проломлено. Без вправності до носа не дістатися.'};
LOCAL_ZONES.deck.objects.bridge={label:'Закріпити настил клинами',x:166,y:118,art:()=>deckingArt(true),
  ready:()=>!!s.f.zinovii&&trainedFour('dex')&&trainedFour('int')&&!fw().bridge,
  run(){fw().bridge=1;xp(3);say('Ти перебираєшся по балках і забиваєш клини під дошки. Тепер до носа пройде будь-хто.','world')}};
