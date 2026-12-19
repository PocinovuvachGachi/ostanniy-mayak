/* P4.7.8: шість досліджень над чинними фактами, документами та інструментами. */
const SMALL_DOCS={
  wallLetter:{n:'Складений лист Остапа',d:'«Якщо світло зранку падає під правильним кутом, земля сама показує, що треба берегти. Я лишив невелику схованку не для багатства, а щоб той, хто прийде після мене, мав із чого почати. Не шукай опівдні — дивись тоді, коли тіні довгі». — Остап'},
  shadowNote:{n:'Записка під каменем',d:'«Якщо ти це знайшов, значить, маяк ще комусь потрібен». — Остап'},
  treeVoyage:{n:'Записка перед відплиттям',d:'«Біля дерева зібралися ще до світанку. Я вирізав своє ім’я й сказав, що повернуся. Лишаю ці слова під корінням, щоб і самому пам’ятати обіцянку».'},
  treeReturn:{n:'Записка після повернення',d:'«Уже не бачили берега, а вогонь іще бачили. Додому дійшли за ним. Сьогодні я знову під деревом і дякую тому, хто тієї ночі тримав світло».'},
  swallowPlan:{n:'Креслення просмоленого ящика',d:'З’єднання дощок промащено смолою, а під кришкою прокладено ущільнення. На полях написано: «Щоб припаси лишилися сухими, навіть якщо хвиля перейде через борт».'}
};
for(const [id,doc] of Object.entries(SMALL_DOCS)){
  OD[id]={...doc,doc:1,xp:0};ODI[id]='lore';
  OD[id].btns=()=>[['Прочитати','dlgok']];
}
OD.oldSounding={n:'Старий лот',d:'Важке грузило морського глибиноміра. Біля вушка є мітки для лотліня, а свинець сточений об каміння.',xp:0};
ODI.oldSounding='o_sounding';
SHELF_SECT[0].ids.push('oldSounding');
DOC_GROUPS.find(g=>g.id==='keeper').ids.push('wallLetter','shadowNote');
DOC_GROUPS.push({id:'shore-history',n:'Записи з берега й маяка',ids:['treeVoyage','treeReturn','swallowPlan']});
const smallRead=id=>oddKnown(id)&&!!s.oddRead[id];
function smallFind(id,msg){
  odd(id,msg,{popup:false});
  if(OD[id].doc&&!s.tabs.journal)unlock('journal',true);
}

const wallLightClue=()=>!!s.localProgress.hall?.wallClue;
const nicheLightClue=()=>!!s.localProgress.shoreNiche?.glow;
const smallLightPath=()=>wallLightClue()||nicheLightClue();
const smallLightHint=()=>{
  if(holdLight())return '';
  const light=holdOwnedLight();
  return light?btn('Взяти '+(light==='storm'?'штормовий ліхтар':'каганець'),'equip',light):
    '<p class="m">З каганцем можна роздивитися це зблизька. Креслення є в майстерні, а Зиновій уміє витопити олію з риби.</p>';
};
function smallUnlockLight(){
  if(!holdOwnedLight())s.rcSeen={...s.rcSeen,lamp:1};
  else if(holdLight()&&toolUnlock('light'))tutOffer('xlight');
}
const WALL_X=275,WALL_Y=36;
const WALL_CLUE='Одна цеглина виступає з кладки. У тіні під сходами її краю майже не видно.';
const WALL_SCRATCH='Навколо цеглини є подряпини. За нею — неглибока ніша.';
const hallExtraBase=LOCAL_ZONES.hall.extra;
LOCAL_ZONES.hall.extra=p=>hallExtraBase(p)+(p.wallClue&&!s.odd.wallLetter?smallLightHint():'');
Object.assign(LOCAL_ZONES.hall.objects,{
  wallClue:{label:'Оглянути нерівну цеглину',x:WALL_X,y:WALL_Y,art:()=>wallBrickArt('clue'),
    ready:p=>!p.xl?.wallScratch&&!s.odd.wallLetter,text:WALL_CLUE,obsReady:p=>!p.xl?.wallScratch,
    run(p){p.wallClue=1;smallUnlockLight();say(WALL_CLUE,'world')}},
  wallScratch:{label:'Оглянути подряпини біля цеглини',x:WALL_X,y:WALL_Y,art:()=>wallBrickArt('scratch'),
    ready:p=>!!p.xl?.wallScratch&&!p.wallScratch&&!s.odd.wallLetter,
    found:'У світлі біля цеглини проступили дві подряпини й темний край.',
    text:WALL_SCRATCH,next:'wallLetter'},
  wallLetter:{label:'Вийняти цеглину',x:WALL_X,y:WALL_Y,art:()=>wallBrickArt('scratch'),
    ready:p=>!!p.wallScratch&&!s.odd.wallLetter,
    run(){smallFind('wallLetter','За цеглиною — складений учетверо лист.');say('Лист лежить у журналі серед записів хранителя.','world')}},
  wallEmpty:{label:'Оглянути порожню нішу',x:WALL_X,y:WALL_Y,art:()=>wallBrickArt('open'),
    ready:()=>!!s.odd.wallLetter,text:'У вузькій ніші лишився слід від складеного листа.'}
});
XL_ZONES.hall={
  areas:[{n:'біля правих сходів',x:257,y:0,w:63,h:114}],
  look:[],details:{wallScratch:{kind:'plain',cue:'Під сходами видно край цеглини.',ready:()=>!s.odd.wallLetter}}
};

// Те саме місцеве джерело години, що й dayPh. Сутінки ввечері сюди не входять.
const smallDawn=(hour=dayHour())=>hour>=6&&hour<8;
const yardSecretsHere=()=>s.tab==='home'&&!s.at&&!localCurrent()&&!!s.f.looked;
const smallReady=()=>localCanAct()&&!s.dlg.length;
const shadowVisible=()=>yardSecretsHere()&&smallRead('wallLetter')&&(smallDawn()||s.f.shadowHint||s.f.shadowStone);
const treeRead=()=>smallRead('treeVoyage')&&smallRead('treeReturn');
const BLUE_HINT='Таке світіння інколи буває після тихої води. Наче море саме тліє. Я таке бачила біля каміння й у печерах.';
const SMALL_ZIN={
  shadow:{label:'Про ранкову тінь маяка',text:'Зранку тінь від маяка лягає на край стежки біля самого підніжжя. Там один камінець лежить навскіс, гострим кінцем до стежки. Придивися до нього.',
    ready:()=>smallRead('wallLetter')&&!s.f.shadowStone,flag:'shadowHint'},
  tree:{label:'Про зарубки на старому дереві',text:'Тут різали імена перед відплиттям, після повернення чи коли траплялося щось важливе. А ця глибока риска вказує вниз, між корені. Може, хтось лишив там коробку.',
    ready:()=>!!s.f.oldTree,flag:'treeHint'},
  swallow:{label:'Показати клеймо й уламок тари',text:'Це «Ластівка», невелике торгове судно. Воно розбилося ще до Мли. Я пам’ятаю це клеймо на борту й таку ж позначку на тарі. Глянь біля скель коло дошки: туди міг зайти вантаж.',
    ready:()=>!!(s.f.swallowMark&&s.f.swallowCrate),flag:'swallowHint'}
};
function smallZinTopics(){
  return Object.entries(SMALL_ZIN).filter(([,t])=>t.ready()).map(([id,t])=>({id:'small-'+id,...t,heard:()=>{s.f[t.flag]=1}}));
}
const SMALL_YARD={
  shadowStone:{ready:shadowVisible,label:()=>s.f.shadowStone?'Оглянути порожнє заглиблення':'Оглянути камінь при стежці',
    run(){if(s.f.shadowStone){say('Під каменем лишилося сухе заглиблення.','world');return}
      s.f.shadowStone=1;add('coin',15);giveI('bandage',2);
      smallFind('shadowNote','Під каменем були монети, бинти й записка.');
      dlg({k:'find',title:'Схованка під каменем',body:'<p>У сухому заглибленні лежали загорнуті у полотно монети, бинти й записка.</p>',
        gains:['15 монет','2 бинти','Записку покладено до архіву']})}},
  oldTree:{ready:yardSecretsHere,label:()=>'Оглянути старе дерево',
    run(){s.f.oldTree=1;say('На корі — імена, стерті до кількох літер, і дати: «… березня», «… листопада». Одна глибока зарубка тягнеться вниз, до коріння.','world')}},
  treeBox:{ready:()=>yardSecretsHere()&&s.f.oldTree&&s.f.treeHint&&!s.f.treeBox,label:()=>'Оглянути коробку під корінням',
    run(){s.f.treeBox=1;
      smallFind('treeVoyage','Ти піднімаєш кришку коробки.');
      smallFind('treeReturn','Під першим клаптем лежить ще один.')}},
  treeSign:{ready:()=>yardSecretsHere()&&s.f.treeBox&&treeRead()&&!s.f.treeSign,label:()=>'Лишити знак хранителя',
    run(){s.f.treeSign=1;say('Ти вирізаєш просту зарубку поруч зі старими іменами.','world')}}
};
function smallYardAction(id){
  const item=own(SMALL_YARD,id)&&SMALL_YARD[id];
  if(!item||!smallReady()||!item.ready())return;
  item.run();save();
}
function smallYardList(){
  return Object.entries(SMALL_YARD).filter(([,item])=>item.ready())
    .map(([id,item])=>btn(item.label(),'smallYard',id)).join('');
}

/* Берег. У двох цілей один ручний режим і одна перевірка припливу. */
const smallShoreHere=()=>atShore()&&!!s.tabs.shore;
const shoreLowSecrets=()=>smallShoreHere()&&tideLow();
const MANUAL_HOOK_TARGETS={
  ring:{seen:'smallRing',done:'smallChest',label:'Металеве кільце',
    look:'У щілині між камінням сидить металеве кільце. Руками до нього не дістати.',
    pulled:'Кільце тримається за скриньку. Ти витягуєш її на сухий пісок.'},
  crate:{seen:'swallowCrateSeen',done:'swallowCrate',label:'Уламок вантажної тари',
    look:'Між каменями застрягла дощечка від вантажної тари. Руками її не дістати.',
    pulled:'Ти підтягуєш дощечку. На боці видно таку саму зарубку, як на дереві біля клейма.'}
};
function manualTargetVisible(id){
  const t=own(MANUAL_HOOK_TARGETS,id)&&MANUAL_HOOK_TARGETS[id];
  return !!(t&&shoreLowSecrets()&&!s.f[t.done]&&(id==='ring'||s.f.swallowMark));
}
const manualTargetReady=id=>manualTargetVisible(id)&&!!s.f[MANUAL_HOOK_TARGETS[id].seen];
const manualHookHere=()=>!!(s.f.hook&&Object.keys(MANUAL_HOOK_TARGETS).some(manualTargetReady));
let manualHookOn=false,manualHookTarget='',manualHookFx=null;
function manualHookStop(){
  if(!manualHookOn&&!manualHookTarget)return false;
  manualHookOn=false;manualHookTarget='';dirty=1;return true;
}
function manualHookReset(){manualHookStop();manualHookFx=null}
function manualHookGuard(){if(manualHookOn&&(!manualHookHere()||!smallReady()))manualHookStop()}
const manualHookActive=()=>manualHookOn&&manualHookHere()&&smallReady();
XTOOLS.hook={
  n:()=>s.f.hookUp?'Посилений багор':'Багор',icon:()=>s.f.hookUp?'hookUp':'xhook',
  // Володіння видно й на повній воді. Ручний режим вмикається тільки за наявності поміченої цілі.
  visible:()=>atShore()&&!!s.f.hook,where:manualHookHere,active:manualHookActive,
  unavailable:'Ручне зачеплення доступне біля поміченої знахідки на відпливі.',
  start(){if(!manualHookHere()||!smallReady())return false;manualHookOn=true;dirty=1;return true},
  stop:manualHookStop
};
function manualHookUnlock(){if(manualHookHere()&&toolUnlock('hook'))tutOffer('manualHook')}
function manualHookPoint(id){
  if(!smallReady()||!manualTargetVisible(id))return;
  const t=MANUAL_HOOK_TARGETS[id];
  if(manualHookActive()&&manualTargetReady(id)){
    manualHookTarget=id;dirty=1;return;
  }
  s.f[t.seen]=1;manualHookUnlock();say(t.look,'world');save();
}
function manualHookPull(id){
  if(!manualHookActive()||manualHookTarget!==id||!manualTargetReady(id))return;
  const t=MANUAL_HOOK_TARGETS[id];
  s.f[t.done]=1;manualHookTarget='';manualHookFx={id,at:Date.now()};
  if(typeof setTimeout==='function')setTimeout(()=>{dirty=1},600);
  say(t.pulled,'world');sfx('metal');save();manualHookGuard();
}
function manualHookControls(){
  return manualHookActive()&&manualTargetReady(manualHookTarget)?
    btn('Підтягнути багром','manualPull',manualHookTarget):'';
}
const smallChestVisible=()=>smallShoreHere()&&!!s.f.smallChest;
const swallowBoardVisible=smallShoreHere;
const swallowCargoVisible=()=>smallShoreHere()&&!!(s.f.swallowHint&&(tideLow()||s.f.swallowCargo));
const SMALL_SHORE={
  smallChest:{ready:smallChestVisible,label:()=>s.odd.oldSounding?'Оглянути порожню скриньку':'Відкрити скриньку на піску',
    run(){if(!s.odd.oldSounding)odd('oldSounding','У скриньці лежить старе грузило.');else say('Скринька порожня.','world')}},
  swallowBoard:{ready:swallowBoardVisible,label:()=>'Оглянути клеймо на дошці',
    run(){s.f.swallowMark=1;say('На дошці лишилося випалене клеймо. Під ним — зарубка, така, якою звикли мітити вантаж.','world')}},
  swallowCargo:{ready:swallowCargoVisible,label:()=>s.f.swallowCargo?'Оглянути рештки тари':'Оглянути рештки вантажу між скелями',
    run(){if(s.f.swallowCargo){say('Між скелями лишилися розбухлі дошки.','world');return}
      s.f.swallowCargo=1;smallFind('swallowPlan','В обривку просмоленого полотна лежить згорнуте креслення.')}}
};
function smallShoreAction(id){
  const item=own(SMALL_SHORE,id)&&SMALL_SHORE[id];
  if(!item||!smallReady()||!item.ready())return;
  item.run();save();
}
function manualTargetLabel(id){
  const t=MANUAL_HOOK_TARGETS[id];
  if(manualHookActive()&&manualTargetReady(id))return manualHookTarget===id?'Підтягнути багром':'Зачепити: '+t.label.toLowerCase();
  return 'Оглянути '+(id==='ring'?'металеве кільце':'уламок вантажної тари');
}
function manualTargetAction(id){return manualHookActive()&&manualHookTarget===id?'manualPull':'manualPoint'}
function smallShoreList(){
  const l=Object.entries(SMALL_SHORE).filter(([,item])=>item.ready()).map(([id,item])=>btn(item.label(),'smallShore',id));
  for(const id of Object.keys(MANUAL_HOOK_TARGETS))if(manualTargetVisible(id))l.push(btn(manualTargetLabel(id),manualTargetAction(id),id));
  return l.length?'<div class="act">'+l.join('')+'</div>':'';
}

const blueP=()=>s.localProgress.shoreNiche||{};
const blueContrast=()=>!!(blueP().glow&&blueP().xl?.blueContrast);
const blueObserved=()=>blueContrast()&&!!blueP().blueAlgae;
const blueMatch=()=>!!(blueP().glow&&blueP().blueAlgae&&grotP().algae);
const BLUE_MATCH='На березі й у Припливному гроті у водоростей видно схоже тьмяне світіння.';
const BLUE_GLOW='У затінку між камінням тліють блакитні цятки. Вони ворушаться разом із водою.';
const BLUE_CONTRAST='Коли пляма каганця падає на вогники, їх важче розрізнити. Варто відвести світло, і вони знову помітні.';
const BLUE_ALGAE='Між мокрими каменями видно тонкі пасма водоростей. Цятки тліють уздовж них біля самої води.';
LOCAL_ZONES.shoreNiche={
  tab:'shore',at:'',parent:'',title:()=>'Затінок між камінням',entry:'Зазирнути між камінням',
  ready:()=>!!blueP().visited||tideLow()||dayPh()==='n',entryCalm:1,
  entryArt:()=>nicheBankArt(dayPh()==='n'),entryX:35,entryY:36,entryArtKey:()=>dayPh()==='n'?'night':'day',
  desc:'Між валунами темно навіть удень. Біля краю лишається сухий пісок.',
  background:()=>shoreNicheArt(),exitArt:()=>outdoorBackArt(),exitY:94,
  extra:p=>p.glow&&!p.xl?.blueContrast?smallLightHint():'',
  objects:{
    glow:{label:'Придивитися до блакитних вогників',x:173,y:65,art:()=>blueGlowArt(),
      text:BLUE_GLOW,run(p){p.glow=1;smallUnlockLight();say(BLUE_GLOW,'world')}},
    blueContrast:{label:'Оглянути освітлені водорості',x:173,y:65,art:()=>pbuf(36,23),
      ready:()=>false,found:BLUE_CONTRAST},
    blueAlgae:{label:'Оглянути водорості між камінням',x:245,y:105,art:()=>blueAlgaeArt(),
      ready:()=>tideLow(),text:BLUE_ALGAE,run(p){p.blueAlgae=1;say(BLUE_ALGAE,'world');blueCompare()}}
  }
};
XL_ZONES.shoreNiche={
  areas:[{n:'у затінку між валунами',x:80,y:18,w:240,h:132}],look:['glow'],
  details:{blueContrast:{kind:'plain',cue:'Світло падає на блакитні цятки.',ready:()=>!!blueP().glow}}
};
function blueHorpynaHeard(){
  if(s.f.blueHint)return;
  s.f.blueHint=1;
  chronRec({k:'note',n:'Блакитні вогники',d:BLUE_HINT,img:null,mj:1,ref:'small:blueLights'});
}
CHRON_REF.small={valid:id=>id==='blueLights'&&!!s.f.blueHint&&blueObserved(),topic:()=>'blueLights'};

function blueCompare(){
  if(blueMatch())chronRec({k:'note',n:'Світіння водоростей',d:BLUE_MATCH,img:null,mj:1,ref:'note:blueLights'});
}

const SMALL_TOPICS=[
  ['wallLetter','Послання у стіні'],['shadow','Незвичайна тінь'],['shoreCache','Забута схованка'],
  ['blueLights','Блакитні вогники'],['oldTree','Старе дерево'],['swallow','Клеймо на дошці']
];
for(const [id,n] of SMALL_TOPICS)NOTE_TOPICS.push({id,n});
function smallFact(id,topic,known,text,ref,kind='obs'){
  CLUE[id]={topic,known,text:typeof text==='function'?text:()=>text,ref,kind};
}
smallFact('wall.clue','wallLetter',wallLightClue,WALL_CLUE);
smallFact('wall.scratch','wallLetter',()=>!!s.localProgress.hall?.wallScratch,WALL_SCRATCH);
smallFact('wall.found','wallLetter',()=>oddKnown('wallLetter'),'У ніші лежав складений лист Остапа.','odd:wallLetter');
smallFact('wall.read','wallLetter',()=>smallRead('wallLetter'),'Остап радить подивитися, куди лягають довгі ранкові тіні.','odd:wallLetter','part');
smallFact('shadow.hint','shadow',()=>!!s.f.shadowHint,()=>Q(SMALL_ZIN.shadow.text),'odd:wallLetter','say');
smallFact('shadow.note','shadow',()=>oddKnown('shadowNote'),'Під каменем при стежці була записка.','odd:shadowNote');
smallFact('cache.ring','shoreCache',()=>!!s.f.smallRing,MANUAL_HOOK_TARGETS.ring.look);
smallFact('cache.pulled','shoreCache',()=>!!s.f.smallChest,MANUAL_HOOK_TARGETS.ring.pulled);
smallFact('cache.lot','shoreCache',()=>oddKnown('oldSounding'),'У скриньці знайдено старий лот.','odd:oldSounding');
smallFact('blue.glow','blueLights',()=>!!blueP().glow,BLUE_GLOW);
smallFact('blue.contrast','blueLights',blueContrast,BLUE_CONTRAST);
smallFact('blue.algae','blueLights',()=>!!blueP().blueAlgae,BLUE_ALGAE);
smallFact('blue.horpyna','blueLights',()=>!!s.f.blueHint,()=>Q(BLUE_HINT),null,'say');
smallFact('blue.grotto','blueLights',blueMatch,BLUE_MATCH,'note:grotto','fact');
smallFact('grotto.blue','grotto',blueMatch,BLUE_MATCH,'note:blueLights','fact');
smallFact('tree.marks','oldTree',()=>!!s.f.oldTree,'На дереві видно імена, дати й глибоку зарубку біля коріння.');
smallFact('tree.hint','oldTree',()=>!!s.f.treeHint,()=>Q(SMALL_ZIN.tree.text),null,'say');
smallFact('tree.sign','oldTree',()=>!!s.f.treeSign,'Біля давніх імен лишилася твоя зарубка.');
smallFact('swallow.mark','swallow',()=>!!s.f.swallowMark,'На дошці є випалене клеймо й зарубка.');
smallFact('swallow.crate','swallow',()=>!!s.f.swallowCrate,MANUAL_HOOK_TARGETS.crate.pulled);
smallFact('swallow.hint','swallow',()=>!!s.f.swallowHint,()=>Q(SMALL_ZIN.swallow.text),null,'say');
smallFact('swallow.plan','swallow',()=>oddKnown('swallowPlan'),'Серед решток вантажу було креслення.','odd:swallowPlan');
TOPIC_ITEMS.oldTree=['treeVoyage','treeReturn'];
ART_ACTS.push({id:'wallLetterHint',ready:()=>false,html:()=>'',
  hint:id=>id==='wallLetter'&&smallRead(id)?'Остап радить подивитися на ранкові тіні. Зиновій знає двір маяка.':''});

/* Прапорці прогресу зберігаються. Відновлення наявного документа не повторює видачу. */
function smallSecretsSanitize(){
  const flags=['shadowHint','shadowStone','oldTree','treeHint','treeBox','treeSign','smallRing','smallChest',
    'swallowMark','swallowCrateSeen','swallowCrate','swallowHint','swallowCargo','blueHint'];
  for(const id of flags)if(id in s.f){
    if(s.f[id]===true||s.f[id]===1)s.f[id]=1;
    else delete s.f[id];
  }
  if(oddKnown('shadowNote'))s.f.shadowStone=1;
  if(oddKnown('treeVoyage')&&oddKnown('treeReturn'))s.f.treeBox=1;
  if(oddKnown('oldSounding'))s.f.smallChest=1;
  if(oddKnown('swallowPlan'))s.f.swallowCargo=1;
  const hall=s.localProgress.hall,niche=s.localProgress.shoreNiche;
  for(const [p,keys] of [[hall,['wallClue','wallScratch','wallEmpty']],[niche,['visited','glow','blueAlgae']]]){
    if(!p||typeof p!=='object'||Array.isArray(p))continue;
    for(const id of keys)if(id in p){
      if(p[id]===true||p[id]===1)p[id]=1;
      else delete p[id];
    }
  }
}
