/* ============ НЕБОЙОВІ МОЖЛИВОСТІ ХАРАКТЕРИСТИК І ТАЛАНТІВ (P4.8.3, #214, коментар 7459602843) ============
   Повторювані роботи прив'язані до чинного 15-хвилинного циклу припливу: у s.fw.cyc[слот] зберігається ID циклу (tideCyc()).
   Без окремих таймерів і без офлайн-черги: пропущений цикл не накопичується, reload і перерозподіл не дають повтору.
   Слоти: debris (STR4 / STR7 замість, Важіль, INT4 з блоком), rock (уступ DEX4 / верхні скелі DEX7, Скельник),
   surf (CON7, прибій), fuel (CON4 після доручення Горпини), tracks (PER4, свіжі сліди на відпливі).
   Одноразові відкриття (s.fw.once) і фізичні зміни у світі (s.fw.path, s.fw.bridge, s.fw.block, вантажна ніша) постійні.
   Особисті можливості перевіряються за чинним порогом і призупиняються нижче вимог. Числа пробні до P4.10. */
const FW_YIELD={
  haul:{wood:[4,6],scrap:[1,2]},        // STR4: важкий уламок на узбережжі
  dismantle:{wood:[8,12],scrap:[3,5]},  // STR7: демонтаж великих решток — той самий слот, замість STR4
  rock:{wood:[2,4],herb:[1,2]},         // DEX4 уступ / DEX7 верхні скелі / Скельник — один слот
  surf:{wood:[4,6],scrap:[2,3]},        // CON7: робота на відкритому прибою
  fuel:{wood:[6,6]}                     // CON4: підготувати паливо для Горпини
};
const FW_ONCE={fishCache:{prov:3,oil:2},tracksCache:{scrap:5,coin:2},cargo:{scrap:12,iron:4},rigging:{scrap:3,tar:2}};
const FW_BLOCK_COST={wood:4,scrap:3};
const fw=()=>{if(!s.fw||typeof s.fw!=='object'||Array.isArray(s.fw))s.fw={};return s.fw};
function fieldSanitize(){
  const f=fw();
  for(const k of ['cyc','once'])if(!f[k]||typeof f[k]!=='object'||Array.isArray(f[k]))f[k]={};
  for(const k of Object.keys(f.cyc))if(!Number.isInteger(f.cyc[k]))delete f.cyc[k];
  for(const k of ['path','bridge','block','trust','helper'])f[k]=f[k]?1:0;
}
const fwOnce=id=>!!fw().once?.[id];
const fwSlotFree=slot=>tideKnown()&&fw().cyc?.[slot]!==tideCyc();
function fwUseSlot(slot){fw().cyc[slot]=tideCyc()}
const fwRange=([lo,hi],top)=>top?hi:lo+rnd(hi-lo+1);
// Перспективне місце циклу: свіжі сліди (PER4) вказують одну з доступних героєві робіт.
function fwSpotOptions(){
  const L=[];
  if(fwCanHaul()||fwCanDismantle())L.push('debris');
  if(fwCanRock('ledge')||fwCanRock('cliffs'))L.push('rock');
  if(trainedThreshold('con',7))L.push('surf');
  return L;
}
const fwSpot=()=>{const p=fw().spot;return p&&p.cyc===tideCyc()?p.id:''};
const FW_SPOT_NAME={debris:'до завалу біля уламка',rock:'на кам’яний уступ',surf:'до прибою'};
// Вихід роботи: діапазон, верхня межа за контекстними комбінаціями.
function fwYield(kind,slot){
  const Y=FW_YIELD[kind],spot=fwSpot()===slot,gain={},why=[];
  for(const [res,range] of Object.entries(Y)){
    let top=false;
    if(slot==='debris'&&res==='wood'&&trainedFour('str')&&trainedFour('con')){top=true;why.push('сила й витривалість')}
    if(slot==='debris'&&res==='scrap'&&s.h.ft.precise){top=true;why.push('точна рука')}
    if(spot&&res==='wood'){top=true;why.push('сліди')}
    if(spot&&res==='scrap'&&trainedFour('int')){top=true;why.push('сліди й кмітливість')}
    gain[res]=fwRange(range,top);
  }
  return {gain,why:[...new Set(why)]};
}
function fwGive(gain){for(const [k,v] of Object.entries(gain))if(v>0)add(k,v)}
const fwGainText=gain=>Object.entries(gain).filter(([,v])=>v>0).map(([k,v])=>RN[k]+' +'+v).join(', ');

/* ---- хто що може ---- */
const fwCanHaul=()=>trainedFour('str')||!!s.h.ft.lever||trainedFour('int')&&!!fw().block;
const fwCanDismantle=()=>trainedThreshold('str',7);
function fwCanRock(where){
  if(where==='ledge')return (trainedFour('dex')&&tideLow())||!!fw().path;
  return trainedThreshold('dex',7)||!!s.h.ft.climber;
}
const fwLedgeOpen=()=>tideKnown()&&!!s.f.deckSeen&&(trainedFour('dex')||!!s.h.ft.climber||!!fw().path);
const fwCliffsOpen=()=>trainedThreshold('dex',7)||!!s.h.ft.climber;
const fwBowOpen=()=>trainedFour('dex')||!!fw().bridge;
const fwErrandReady=()=>s.tab==='home'&&!s.at&&horpynaPresent()&&!fw().trust&&(trainedFour('con')||!!s.h.ft.diplomat);
const fwBlockReady=()=>atWorkshop()&&!!s.floors.work&&!!s.portableWinch?.discussed&&!fw().block&&(trainedFour('int')||!!s.h.ft.mechanic);

/* ---- повторювані роботи ---- */
function fwWork(kind){
  const slot={haul:'debris',dismantle:'debris',rock:'rock',surf:'surf',fuel:'fuel'}[kind];
  if(!slot||!localCanAct()||!fwSlotFree(slot))return false;
  const ok={
    haul:()=>localCurrent()==='debris'&&fwCanHaul()&&!fwCanDismantle(),
    dismantle:()=>localCurrent()==='debris'&&fwCanDismantle(),
    rock:()=>localCurrent()==='ledge'&&fwCanRock('ledge')||localCurrent()==='cliffs'&&fwCanRock('cliffs'),
    surf:()=>atShore()&&trainedThreshold('con',7)&&!tideLow(),
    fuel:()=>s.tab==='home'&&!s.at&&trainedFour('con')&&!!fw().trust&&horpynaPresent()
  }[kind];
  if(!ok())return false;
  const {gain,why}=fwYield(kind,slot);
  fwUseSlot(slot);fwGive(gain);xp(kind==='dismantle'?4:2);
  const text={
    haul:'Ти розхитуєш важкий уламок і розбираєш його на дошки й залізо.',
    dismantle:'Ти розбираєш великі рештки корпусу до каркаса.',
    rock:localCurrent()==='cliffs'?'Між верхніми скелями застрягли сухі гілки й плавник, у тріщинах росте чебрець.':'На уступі сохнуть викинуті хвилею гілки, а в щілинах росте чебрець.',
    surf:'Ти заходиш у прибій і витягаєш на берег те, що б’ється об каміння.',
    fuel:'Ти рубаєш і складаєш паливо біля хатини Горпини. Частина сухих полін тепер твоя.'
  }[kind];
  say(text+' '+fwGainText(gain)+(why.length?' ('+why.join(', ')+')':'')+'.','find');
  dirty=1;save();return true;
}
const fwWaitText=slot=>fwSlotFree(slot)?'':'Тут уже попрацював у цьому припливі. Нове з’явиться після зміни води.';

/* ---- одноразові відкриття ---- */
function fwOnceGive(id,gain,text,note){
  if(fwOnce(id))return false;
  fw().once[id]=1;if(gain)fwGive(gain);
  if(note)chronRec({k:'note',n:note[0],d:note[1],img:null,mj:1,ref:'fw:'+id});
  say(text+(gain?' '+fwGainText(gain)+'.':''),'find');xp(5);dirty=1;save();return true;
}

/* ---- кнопки на вкладках (поза локальними зонами) ---- */
const FW_ACTIONS={
  surf:{label:'Попрацювати в прибої',ready:()=>atShore()&&trainedThreshold('con',7)&&!tideLow()&&tideKnown(),ok:()=>fwSlotFree('surf'),
    run:()=>fwWork('surf'),why:()=>fwWaitText('surf')},
  tracks:{label:'Прочитати свіжі сліди',ready:()=>atShore()&&trainedFour('per')&&tideLow(),ok:()=>fwSlotFree('tracks'),
    run:fwReadTracks,why:()=>fwWaitText('tracks')},
  tracksCache:{label:'Перевірити місце, куди ведуть сліди',ready:()=>atShore()&&trainedFour('per')&&fwOnce('tracksSeen')&&!fwOnce('tracksCache'),
    run:()=>fwOnceGive('tracksCache',FW_ONCE.tracksCache,'Сліди обриваються біля плаского каменя. Під ним — загорнутий у ганчір’я пакунок.',
      ['Схованка під каменем','Хтось ховав тут дрібниці на чорний день і не повернувся. На клаптику вугіллям: «Не для митника».'])},
  errand:{label:()=>trainedFour('con')?'Перенести вантаж Горпини':'Домовитися з Горпиною про допомогу',ready:fwErrandReady,run:fwErrand},
  errandFinish:{label:'Перенести вантаж разом із Петриком',ready:()=>s.tab==='home'&&!s.at&&fw().helper&&!fw().trust&&horpynaPresent(),run:fwErrand},
  fuel:{label:'Підготувати паливо',ready:()=>s.tab==='home'&&!s.at&&trainedFour('con')&&!!fw().trust&&horpynaPresent(),ok:()=>fwSlotFree('fuel'),
    run:()=>fwWork('fuel'),why:()=>fwWaitText('fuel')},
  block:{label:'Відновити допоміжний блок лебідки',ready:fwBlockReady,ok:()=>afford(FW_BLOCK_COST),cost:FW_BLOCK_COST,run:fwRestoreBlock},
  evidence:{label:'Зіставити записи й спостереження',ready:()=>s.tab==='home'&&!s.at&&trainedThreshold('per',7)&&fwEvidenceNext()!=null,run:fwEvidence}
};
const fwLabel=a=>typeof a.label==='function'?a.label():a.label;
function fwButtons(){
  if(!s.nv.grow||!localCanAct())return '';
  let h='';
  for(const [id,a] of Object.entries(FW_ACTIONS))if(a.ready()){
    const ok=!a.ok||a.ok(),why=!ok&&a.why?a.why():'';
    h+=btn(fwLabel(a),'fieldAction',id,{ok:()=>!a.ok||a.ok()})+(a.cost?'<span class="ccs">'+costChips(a.cost)+'</span>':'')+(why?'<span class="m">'+why+'</span>':'');
  }
  return h;
}
function fieldAction(id){
  if(!Object.hasOwn(FW_ACTIONS,id)||!s.nv.grow||!localCanAct())return;
  const a=FW_ACTIONS[id];if(!a.ready()||a.ok&&!a.ok())return;
  a.run();
}
function fwReadTracks(){
  if(!fwSlotFree('tracks'))return;
  fwUseSlot('tracks');
  const opts=fwSpotOptions(),id=opts.length?opts[tideCyc()%opts.length]:'';
  fw().spot={cyc:tideCyc(),id};
  const first=!fwOnce('tracksSeen');fw().once.tracksSeen=1;
  say((first?'Серед відбитків лапок вирізняються чужі — людські, з важким носком. Вони ведуть від калюж до плаского каменя. ':'Вода змила старі сліди й лишила нові. ')+
    (id?'Свіжа смуга викидів веде '+FW_SPOT_NAME[id]+': там цього припливу є що взяти.':'Сьогодні вода нічого цікавого не принесла.'),'world');
  xp(1);dirty=1;save();
}
// Значуще доручення Горпини: одноразова довіра. CON4 — одним заходом; Дипломат — домовитися про допомогу Петрика.
function fwErrand(){
  if(fw().trust||!horpynaPresent())return;
  if(!trainedFour('con')&&!fw().helper){
    if(!s.h.ft.diplomat)return;
    fw().helper=1;
    say('Горпина спершу відмахується, але ти пропонуєш поділити ношу. Петрик обіцяє підсобити.','world');dirty=1;save();return;
  }
  fw().trust=1;fw().helper=0;xp(6);
  chronRec({k:'note',n:'Довіра Горпини',d:'Горпина доручила перенести сушильні жердини й сіті від берега. Тепер вона пускає до своєї дровітні.',img:{t:'face',id:'horpyna'},mj:1,ref:'fw:trust'});
  say(trainedFour('con')?'Ти переносиш жердини й сіті за один захід. Горпина киває: «Дровітня відтепер і твоя».':'Удвох із Петриком ви переносите жердини й сіті. Горпина киває: «Дровітня відтепер і твоя».','find');
  dirty=1;save();
}
function fwRestoreBlock(){
  if(!fwBlockReady()||!afford(FW_BLOCK_COST))return;
  pay(FW_BLOCK_COST);fw().block=1;xp(4);
  say('Ти міняєш вісь і випрямляєш щоки блока. Шків крутиться рівно — блоком можна тягти й переставляти важкі конструкції.','find');
  dirty=1;save();
}
// PER7: зіставлення доказів. Нова інформація й зачіпки, не готові розв'язки. Кожне — один раз.
const FW_EVIDENCE=[
  {id:'route',ready:()=>!!s.localProgress.cargo?.crate&&!!s.localProgress.hold?.xlTally,
    n:'Останній вантаж «Мартина»',d:'Риски на стійці трюму й записка з вантажної ніші сходяться: бочок вивантажили менше, ніж записали. Частину вантажу зняли ще до аварії.'},
  {id:'crabs',ready:()=>!!s.f.crab1&&(s.kills?.crab||0)>=3,
    n:'Звички крабів',d:'Краби тримаються мокрого каміння й ідуть на тих, хто стоїть між ними й водою. Хто відходить убік, того вони рідше переслідують.'},
  {id:'mist',ready:()=>!!s.f.siege1&&!!s.f.tideSeen,
    n:'Мла і вода',d:'Мла найгустіша над відкритою водою. Біля світла й на сухому камінні вона рідшає. Що її приводить — поки незрозуміло.'}
];
const fwEvidenceNext=()=>FW_EVIDENCE.find(e=>!fwOnce('ev:'+e.id)&&e.ready())?.id??null;
function fwEvidence(){
  const e=FW_EVIDENCE.find(v=>v.id===fwEvidenceNext());if(!e)return;
  fw().once['ev:'+e.id]=1;
  chronRec({k:'note',n:e.n,d:e.d,img:null,mj:1,ref:'fw:ev:'+e.id});
  say('Ти зіставляєш записи й спостереження: «'+e.n+'».','find');xp(4);dirty=1;save();
}

/* ---- вантажна ніша «Мартина»: три способи доступу, одна нагорода ---- */
const CARGO_WAYS={
  str7:{label:'Розібрати завал руками',ready:()=>trainedThreshold('str',7),
    text:'Ти знімаєш верхню поперечину, підпираєш нижню й по черзі виносиш балки.'},
  block:{label:'Відтягнути балки блоком',ready:()=>!!s.h.ft.mechanic&&!!fw().block,
    text:'Ти чіпляєш блок до шпангоута. Линва натягується, і балки по одній відходять убік.'},
  lever:{label:'Підважити балки важелем',ready:()=>trainedFour('str')&&trainedFour('int'),
    text:'Ти підкладаєш колоду під довгий брус і підважуєш балки, поки вони не сповзають.'}
};
function cargoOpen(way){
  const p=localState('cargo');
  if(localCurrent()!=='cargo'||p.open||!CARGO_WAYS[way]?.ready())return;
  p.open=1;p.way=way;say(CARGO_WAYS[way].text,'world');xp(6);
}
function cargoTake(){
  const p=localState('cargo');
  if(!p.open||p.crate)return;
  p.crate=1;
  fwOnceGive('cargo',FW_ONCE.cargo,'У ніші стоїть окутий ящик. Усередині — бруски заліза й корабельні скоби.',
    ['Записка з вантажної ніші','«Залізо й скоби — до Гнилої затоки. Решту бочок зняти раніше, ніж побачать».']);
}

/* ---- Імпровізатор та INT7: альтернативні матеріали рецептів ---- */
let craftAltNow=false;
// Імпровізатор: у рецептах речей брухт замінюється плавником (2 за 1). INT7: у рецептах ремонту — залізом (1 за 3 брухту).
function rcAltKind(rc){
  if(!rc?.c?.scrap)return '';
  if(rc.tool&&trainedThreshold('int',7))return 'int7';
  if(!rc.tool&&s.h.ft.improvise)return 'improvise';
  return '';
}
function rcAltCost(rc,c){
  const kind=rcAltKind(rc);if(!kind)return c;
  const out={...c},scrap=out.scrap||0;delete out.scrap;
  if(kind==='improvise')out.wood=(out.wood||0)+scrap*2;else out.iron=(out.iron||0)+Math.ceil(scrap/3);
  return out;
}
function rcAltButton(rc){
  const kind=rcAltKind(rc);if(!kind)return '';
  craftAltNow=true;let c;try{c=rcCost(rc)}finally{craftAltNow=false}
  const label=kind==='improvise'?'Зробити з підручного':'Полагодити іншими матеріалами';
  return btn(label,'craftAlt',rc.id,{ok:()=>st('craft')>=(rc.craft||0)&&afford(c,rc.it)})+'<span class="ccs">'+costChips(c,rc.it)+'</span>';
}

/* Значки порогових прийомів у бойовому меню (раніше падали на запасний «ящик»). */
Object.assign(ICO,{
  a_lightPush:['............','............','...bb.......','..bbbb..d...','..bbbbb.dd..','..bbbbbbddd.','..bbbbb.dd..','..bbbb..d...','...bb.......','............','............','............'],
  a_vault:['............','.....bb.....','....b..b....','...b....b...','..b......b..','.b........b.','............','.....dd.....','....dddd....','...dddddd...','aaaaaaaaaaaa','............'],
  a_leap:['.....bb.....','....b..b....','...b....b...','..b......b..','.b........b.','b..........b','............','....iiii....','...iiiiii...','...ii..ii...','aaaaaaaaaaaa','............'],
  a_analyze:['............','...6666.....','..6....6....','.6..ii..6...','.6.iiii.6...','.6..ii..6...','..6....6....','...6666b....','.......bb...','........bb..','.........bb.','............'],
  a_brace:['............','..dddddddd..','..d......d..','..dddddddd..','..d......d..','..dddddddd..','....p..p....','....p..p....','...pp..pp...','..pp....pp..','aaaaaaaaaaaa','............'],
  a_shiftCover:['............','.dddd.......','.d..d.......','.dddd..b....','.d..d..bb...','.dddd..bbb..','.......bb...','.......b....','............','............','aaaaaaaaaaaa','............'],
  a_breakCover:['............','..dd....dd..','...dd..dd...','....dddd....','...b.dd.b...','..b..dd..b..','.b...dd...b.','.....dd.....','....dddd....','...d....d...','aaaaaaaaaaaa','............'],
  a_rigTrap:['............','.dddddddd...','.d......d...','.dddddddd...','............','..p.p..p.p..','..pppppppp..','..pp....pp..','...pppppp...','..p.p..p.p..','aaaaaaaaaaaa','............']
});
