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
// INT7: вісь і щоки блока кують із заліза, 3 брухту : 1 залізо.
const FW_BLOCK_IRON={wood:4,iron:1};
const fw=()=>{if(!s.fw||typeof s.fw!=='object'||Array.isArray(s.fw))s.fw={};return s.fw};
function fieldSanitize(){
  const f=fw();
  for(const k of ['cyc','once'])if(!f[k]||typeof f[k]!=='object'||Array.isArray(f[k]))f[k]={};
  for(const k of Object.keys(f.cyc))if(!Number.isInteger(f.cyc[k]))delete f.cyc[k];
  for(const k of ['path','bridge','block','trust','helper'])f[k]=f[k]?1:0;
  if(f.prep&&(typeof f.prep!=='object'||Array.isArray(f.prep)))f.prep={};
}
const fwOnce=id=>!!fw().once?.[id];
const fwSlotFree=slot=>tideKnown()&&fw().cyc?.[slot]!==tideCyc();
function fwUseSlot(slot){fw().cyc[slot]=tideCyc()}
const fwRange=([lo,hi],top)=>top?hi:lo+rnd(hi-lo+1);
// Перспективне місце циклу: свіжі сліди (PER4) вказують лише ту роботу, слот якої в цьому циклі ще вільний
// і яку герой реально встигне зробити до кінця цього ж циклу. Сліди читають на відпливі: уступ доступний зараз,
// завал і верхні скелі — за будь-якої води; прибій відкривається лише після відпливу, а до нового циклу лишається
// тільки коротке прибування (менше хвилини), тому його не пропонуємо.
// Ділянка відкрита разом із батьківськими (той самий гейт, що й вхід у LOCAL_ZONES), без прив’язки до поточної вкладки.
function fwZoneOpen(id){const z=localDef(id);return !!z&&!!z.ready()&&(!z.parent||fwZoneOpen(z.parent))}
// Найкоротше вікно, щоб устигнути дійти й попрацювати на уступі до кінця відпливу.
const FW_SPOT_MIN=30;
function fwSpotUsable(id){
  if(!fwSlotFree(id))return false;
  if(id==='debris')return fwZoneOpen('debris')&&(fwCanHaul()||fwCanDismantle());
  if(id==='rock'){
    const ledge=fwZoneOpen('ledge')&&fwCanRock('ledge')&&(!!fw().path||tideLeft()>=FW_SPOT_MIN);
    const cliffs=fwZoneOpen('cliffs')&&fwCanRock('cliffs');
    return ledge||cliffs;
  }
  if(id==='surf')return trainedThreshold('con',7)&&TIDE-TIDE_WORK_END>=60;
  return false;
}
function fwSpotOptions(){return ['debris','rock','surf'].filter(fwSpotUsable)}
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
      ['Схованка під каменем','Хтось ховав тут дрібниці на чорний день і не повернувся. Ганчір’я давно просолене: схованку поклали задовго до тебе.'])},
  errand:{label:()=>trainedFour('con')?'Перенести вантаж Горпини':'Домовитися з Горпиною про допомогу',ready:fwErrandReady,run:fwErrand},
  errandFinish:{label:'Перенести вантаж разом із Петриком',ready:()=>s.tab==='home'&&!s.at&&fw().helper&&!fw().trust&&horpynaPresent(),run:fwErrand},
  fuel:{label:'Підготувати паливо',ready:()=>s.tab==='home'&&!s.at&&trainedFour('con')&&!!fw().trust&&horpynaPresent(),ok:()=>fwSlotFree('fuel'),
    run:()=>fwWork('fuel'),why:()=>fwWaitText('fuel')},
  block:{label:'Відновити допоміжний блок лебідки',ready:fwBlockReady,ok:()=>afford(FW_BLOCK_COST),cost:FW_BLOCK_COST,run:fwRestoreBlock},
  blockIron:{label:'Відновити блок залізними деталями',ready:()=>fwBlockReady()&&trainedThreshold('int',7),ok:()=>afford(FW_BLOCK_IRON),cost:FW_BLOCK_IRON,run:()=>fwRestoreBlock(FW_BLOCK_IRON)},
  houseFrame:{label:'Укласти важкі вінці для хати',ready:()=>fwHouseReady(),run:()=>fwHouseFrame()},
  cellar:{label:()=>fwCellarState()?'Обкласти льох каменем':'Почати копати льох під комору',ready:()=>fwCellarReady(),
    ok:()=>!fwCellarState()||fwCellarState().cyc!==tideCyc(),run:()=>fwCellar(),
    why:()=>'Земля ще не осіла. Продовжити можна після зміни води.'},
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
    (id?'Свіжа смуга викидів веде '+(id==='rock'&&!(fwZoneOpen('ledge')&&fwCanRock('ledge')&&(!!fw().path||tideLeft()>=FW_SPOT_MIN))?'на верхні скелі':FW_SPOT_NAME[id])+': там цього припливу є що взяти.':'Сьогодні вода нічого цікавого не принесла.'),'world');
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
function fwRestoreBlock(cost=FW_BLOCK_COST){
  if(!fwBlockReady()||!afford(cost))return;
  pay(cost);fw().block=1;xp(4);
  say('Ти міняєш вісь і випрямляєш щоки блока. Шків крутиться рівно — блоком можна тягти й переставляти важкі конструкції.','find');
  dirty=1;save();
}
// PER7: зіставлення доказів. Нова інформація й зачіпки, не готові розв'язки. Кожне — один раз.
const FW_EVIDENCE=[
  {id:'route',ready:()=>!!s.localProgress.cargo?.crate&&(fwOnce('lookout')||!!s.localProgress.hold?.xlTally),
    n:'Як сів «Мартин»',d:'Уламки лягли смугою від каміння до бухти, а ящик у ніші так і лишився закріпленим. Корабель сів на камінь раптово: вантаж ніхто не встиг ні скинути, ні врятувати.'},
  {id:'crabs',ready:()=>!!s.f.crab1&&(s.kills?.crab||0)>=3,
    n:'Звички крабів',d:'Краби тримаються мокрого каміння біля калюж. Поранений краб не тікає, а ховається в панцир і чекає.'},
  {id:'mist',ready:()=>!!s.f.siege1&&!!s.f.tideSeen,
    n:'Мла і вода',d:'Мла приходить з боку води й найгустіша над нею. Біля світла вона рідшає. Що її приводить — поки незрозуміло.'},
];
const fwEvidenceNext=()=>FW_EVIDENCE.find(e=>!fwOnce('ev:'+e.id)&&e.ready())?.id??null;
function fwEvidence(){
  const e=FW_EVIDENCE.find(v=>v.id===fwEvidenceNext());if(!e)return;
  fw().once['ev:'+e.id]=1;
  chronRec({k:'note',n:e.n,d:e.d,img:null,mj:1,ref:'fw:ev:'+e.id});
  say('Ти зіставляєш записи й спостереження: «'+e.n+'».','find');xp(4);dirty=1;save();
}

/* ---- Будівельні роботи порога 7 (коментар 7462295807; числа — пропозиція до фіксації) ----
   STR7 — окрема важка монтажна робота: укласти вінці хати поселенців самотужки, вагою, без частини скоб.
   Наступний рівень хати потребує на половину менше брухту (округлення на користь витрати).
   CON7 — окрема тривала підготовча робота: викопати й обкласти каменем льох для комори за два різні цикли припливу.
   Наступний рівень комори потребує на чверть менше плавника. Кожна робота діє лише на один наступний рівень
   своєї будівлі й повторюється для кожного рівня; глобальних знижок і змін основного маршруту немає. */
const fwPrep=()=>{const f=fw();if(!f.prep||typeof f.prep!=='object'||Array.isArray(f.prep))f.prep={};return f.prep};
const fwNextLvl=id=>(s.b[id]||0)+1;
function fwBuildAdjust(b,c){
  const p=fw().prep;if(!p)return c;
  if(b.id==='house'&&p.house?.lvl===fwNextLvl('house')&&c.scrap){const out={...c};out.scrap=c.scrap-Math.floor(c.scrap/2);return out}
  if(b.id==='cellar'&&p.cellar?.done&&p.cellar.lvl===fwNextLvl('cellar')&&c.wood){const out={...c};out.wood=c.wood-Math.floor(c.wood/4);return out}
  return c;
}
const fwHouseReady=()=>s.tab==='home'&&!s.at&&trainedThreshold('str',7)&&!!s.f.people&&fwPrep().house?.lvl!==fwNextLvl('house');
const fwCellarState=()=>{const c=fwPrep().cellar;return c&&c.lvl===fwNextLvl('cellar')?c:null};
const fwCellarReady=()=>s.tab==='home'&&!s.at&&trainedThreshold('con',7)&&(!!s.f.capHit||!!s.b.cellar)&&!fwCellarState()?.done;
function fwHouseFrame(){
  if(!fwHouseReady())return;
  fwPrep().house={lvl:fwNextLvl('house')};xp(3);
  say('Ти перекочуєш і вкладаєш важкі вінці для хати. Вони тримаються вагою — на наступний зруб піде вдвічі менше скоб.','find');dirty=1;save();
}
function fwCellar(){
  if(!fwCellarReady())return;
  const st=fwCellarState();
  if(!st){fwPrep().cellar={lvl:fwNextLvl('cellar'),cyc:tideCyc()};say('Ти починаєш копати льох під комору. Земля важка й мокра — доведеться повернутися після зміни води.','world');dirty=1;save();return}
  if(st.cyc===tideCyc())return;
  st.done=1;xp(3);say('Льох викопано й обкладено каменем. На наступне розширення комори піде на чверть менше плавника.','find');dirty=1;save();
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
  fwOnceGive('cargo',FW_ONCE.cargo,'У ніші стоїть окутий ящик із корабельним запасом: бруски заліза й скоби.',
    ['Аркуш із вантажної ніші','Аркуш, прибитий до кришки: «Скоби — два ящики, залізо в брусках — один. Запас на ремонт у дорозі».']);
}

/* ---- Імпровізатор та INT7: альтернативні склади конкретних рецептів (коментар 7462295807) ----
   Імпровізатор замінює ЧАСТИНУ брухту плавником 1:2 лише там, де деталь фізично може бути дерев’яною.
   Частка рахується від брухту ПІСЛЯ чинних знижок, округлення вниз; брухт ніколи не зникає повністю,
   а для потреби 1 брухт заміни немає. Металеві вузли (скоби, кільця, вісь, кольчужні кільця) не замінюються.
   INT7 — лише логічні альтернативи ремонту: зламані металеві деталі кують із заліза, 3 брухту : 1 залізо. */
const RC_ALT={
  rake:{improvise:{share:.5,why:'Половину зубців можна вистругати з дерева. Скоба й кріплення лишаються металевими.'}},
  lamp:{improvise:{share:.25,why:'Оправу й держак можна зробити з дерева. Чаша для олії й тримач ґнота лишаються металевими.'}},
  bracers:{improvise:{share:.5,why:'Частину заклепок заміняють дерев’яні кілочки. Пряжки й обідки лишаються металевими.'}},
  rodUp:{improvise:{share:.5,why:'Щічки котушки можна вирізати з дерева. Вісь, гальмо й кільця лишаються металевими.'}},
  winchRestore:{improvise:{share:.25,why:'Руків’я можна вистругати з дерева. Зубці й вісь лишаються металевими.'},
    int7:{why:'Зламані зубці можна викувати з заліза замість підбирати з брухту.'}}
};
let craftAltNow='';
const RC_ALT_LABEL={improvise:'Зробити з підручного',int7:'Полагодити залізними деталями'};
function rcAltKinds(rc){
  const A=RC_ALT[rc?.id];if(!A)return [];
  return Object.keys(A).filter(k=>k==='improvise'?!!s.h.ft.improvise:trainedThreshold('int',7));
}
// c — склад після чинних знижок. Повертає фактичну оплату або null, якщо заміни немає.
function rcAltApply(rc,c,kind){
  const A=RC_ALT[rc?.id]?.[kind],scrap=c.scrap||0;if(!A||!scrap)return null;
  const out={...c};
  if(kind==='improvise'){const n=Math.floor(scrap*A.share);if(n<1)return null;out.scrap=scrap-n;out.wood=(out.wood||0)+2*n}
  else{delete out.scrap;out.iron=(out.iron||0)+Math.ceil(scrap/3)}
  return out;
}
function rcAltCost(rc,c){return craftAltNow&&rcAltKinds(rc).includes(craftAltNow)?rcAltApply(rc,c,craftAltNow)||c:c}
function rcAltCosts(rc){
  return rcAltKinds(rc).map(kind=>{let c;craftAltNow=kind;try{c=rcCost(rc)}finally{craftAltNow=''}
    return c&&JSON.stringify(c)!==JSON.stringify(rcCost(rc))?{kind,c}:null}).filter(Boolean);
}
function rcAltButtons(rc){
  return rcAltCosts(rc).map(({kind,c})=>'<span class="m">'+RC_ALT[rc.id][kind].why+'</span>'+
    btn(RC_ALT_LABEL[kind],'craftAlt',rc.id+':'+kind,{ok:()=>st('craft')>=(rc.craft||0)&&afford(c,rc.it)})+'<span class="ccs">'+costChips(c,rc.it)+'</span>').join('');
}
function craftAlt(arg){
  const [id,kind]=String(arg).split(':'),rc=RC.find(x=>x.id===id);
  if(!rc||!rcAltCosts(rc).some(v=>v.kind===kind))return;
  craftAltNow=kind;try{act0('craft',id)}finally{craftAltNow=''}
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
