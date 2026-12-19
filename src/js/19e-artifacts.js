/* P4.8.6: бойові артефакти — місткість, колекція, спорядження в безпечних місцях, бойові ефекти й сюжетні рубежі.
   Одна істина стану: s.arti (кріплення, споряджене, камінь, серце, кроки завдань). Клешня, перо й грудка — це ті самі
   трофеї s.odd.oldClaw/rarePlume/mlaCore (полиця й літопис лишаються), окремих копій немає. */
const ARTI_SLOTS=7,ARTI_STAGE_MAX=[2,3,4,6,7];
const ARTI_ORDER=['resolve','unbreak','claw','plume','heart','core'];
const ARTI={
  resolve:{n:'Камінь рішучості',cost:1,
    d:'Гладенький чорний камінь із боцманської скриньки «Мартина». Не він тримає — він лише нагадує, що ти вже витримав.',
    m:'Ворожі дії забирають на 3 фокусу менше (не менше 0). Власні витрати фокусу не змінюються.'},
  unbreak:{n:'Камінь незламності',cost:1,
    d:'Камінь рішучості, вправлений у шари спірального панцира. Холодний і важкий, як сам Панцирник.',
    m:'Ворожі дії забирають на 5 фокусу менше. Першу справжню втрату фокусу за бій зведено нанівець (на нульову втрату заряд не витрачається).'},
  claw:{n:'Клешня старого краба',cost:1,od:'oldClaw',
    d:'Клешня ватажка з калюж. Тверда, як камінь, і досі тримає хватку.',
    m:'Раз за бій: перша влучна ворожа атака, що хапає, обплутує сіткою, обвиває чи тягне гарпуном, не завдає ні шкоди, ні цього контролю. Промах, ухилення й звичайні удари заряд не витрачають.'},
  plume:{n:'Рідкісне сиве перо',cost:2,od:'rarePlume',
    d:'Перо ватажка зграї. Легке й міцне, не схоже на звичайне чаяче.',
    m:'Перше вдале ухилення за хід ворогів (стійкою чи власною спритністю) дає +1 ОД наступного ходу. Разом із майстерною стійкою ухилення — до +2.'},
  heart:{n:'Кам’яне серце',cost:2,
    d:'Обкатаний хвилями камінь, який Зиновій носив на шнурку ще з «Мартина».',
    m:'Коли захисна стійка повністю приймає удар — +5 фокусу (раз за хід ворогів). Броня, щит без стійки, ухилення й інші захисти не рахуються.'},
  core:{n:'Холодна грудка Мли',cost:3,od:'mlaCore',
    d:'Світиться зсередини й не нагрівається в долоні.',
    m:'Дія «Поглинання»: 1 ОД, ціль до 3 клітинок на лінії видимості, перезарядка 3 ходи. Забирає собі до 10 фокусу ворога — скільки в нього є й скільки вміститься в тебе.'}
};
// Читання не змінює стан (рендер, журнал): до першого кроку системи — порожній знімок; запис — лише через artiW().
const ARTI_EMPTY=Object.freeze({mounts:Object.freeze({}),eq:Object.freeze([]),q:Object.freeze({}),stone:'',heart:0});
function artiNorm(a){return a&&typeof a==='object'&&a.mounts&&typeof a.mounts==='object'&&Array.isArray(a.eq)&&a.q&&typeof a.q==='object'}
const arti=()=>artiNorm(s.arti)?s.arti:ARTI_EMPTY;
function artiW(){if(!artiNorm(s.arti)){const o=s.arti&&typeof s.arti==='object'?s.arti:{};s.arti={mounts:o.mounts&&typeof o.mounts==='object'?o.mounts:{},eq:Array.isArray(o.eq)?o.eq.filter(x=>typeof x==='string'):[],q:o.q&&typeof o.q==='object'?o.q:{},stone:['resolve','unbreak'].includes(o.stone)?o.stone:'',heart:o.heart?1:0}}return s.arti}
const artiMounts=()=>Object.values(arti().mounts).filter(Boolean).length;
const artiOpen=()=>artiMounts()>0;
const artiCap=()=>Math.min(ARTI_SLOTS,artiMounts(),ARTI_STAGE_MAX[Math.max(1,Math.min(5,stageNo()))-1]);
function artiHas(id){const A=ARTI[id],a=arti();if(!A)return false;if(A.od)return !!(s.odd||{})[A.od];
  if(id==='resolve'||id==='unbreak')return a.stone===id;if(id==='heart')return !!a.heart;return false}
const artiOwned=()=>ARTI_ORDER.filter(artiHas);
// Споряджене завжди коректне: лише наявне, без дублів, у межах місткості (зайве знімається з кінця).
function artiSane(){const a=arti(),out=[];let used=0;for(const id of a.eq)if(artiHas(id)&&!out.includes(id)&&used+ARTI[id].cost<=artiCap()){out.push(id);used+=ARTI[id].cost}if(a!==ARTI_EMPTY&&out.join()!==a.eq.join())a.eq=out;return out}
const artiUsed=()=>artiSane().reduce((n,id)=>n+ARTI[id].cost,0);
// Безпечні місця (погоджено #221): маяк і хатина без бою, облоги, міні-гри й діалогу; на II — Гнилий Причал за довіри ≥ 20.
function artiWhy(){if(s.cb)return'У бою обереги не перевішують.';if(s.raid)return'Мла поруч — зараз не час перевішувати обереги.';
  if(typeof MG!=='undefined'&&MG||(s.dlg||[]).length)return'Спершу заверши почате.';
  if(s.at)return s.at==='village'&&fac('rot')>=20?'':'Перевісити обереги можна в маяку або серед своїх людей.';
  const z=typeof localCurrent==='function'?localCurrent():'';if(z&&z!=='hut')return'Перевісити обереги можна в маяку.';return''}
function artiEquipWhy(id){if(!artiOpen())return'Немає кріплення.';if(!artiHas(id))return'Цього оберега в тебе немає.';
  if(artiSane().includes(id))return'Уже споряджено.';const w=artiWhy();if(w)return w;
  if(ARTI[id].cost>artiCap())return`Потрібно ${ARTI[id].cost} комірки, а кріплень лише ${artiCap()}.`;
  if(artiUsed()+ARTI[id].cost>artiCap())return'Не вистачає вільних комірок: спершу зніми щось інше.';return''}
function artiEquip(id){if(artiEquipWhy(id))return;artiW().eq.push(id);say(`Споряджено: ${ARTI[id].n}.`,'info');save();dirty=1}
function artiUnequip(id){const a=artiW();if(!a.eq.includes(id)||artiWhy())return;a.eq=a.eq.filter(x=>x!==id);say(`Знято: ${ARTI[id].n}.`,'info');save();dirty=1}

/* ---- бій ---- */
// Знімок спорядженого на старті бою; заряди й перезарядка живуть лише в цьому бою (reload зберігає, новий бій скидає).
function artiFight(c){c.arti={eq:artiOpen()?artiSane().slice():[],unb:1,claw:1,ph:{},coreR:0}}
const artiOn=(c,id)=>!!(c&&c.arti&&c.arti.eq.includes(id));
const ARTI_NOTE={unbreak:'Камінь незламності: першу втрату фокусу за бій зведено нанівець.',claw:'Клешня старого краба приймає першу атаку з хваткою, сіткою, обвиттям чи гарпуном — без шкоди й контролю. Раз за бій.',
  plume:'Сиве перо: після першого ухилення за хід ворогів — +1 ОД наступного ходу.',heart:'Кам’яне серце: удар, повністю прийнятий захисною стійкою, дає +5 фокусу.'};
function artiNote(c,k){s.tutSeen=s.tutSeen||{};if(s.tutSeen['a:'+k]||!ARTI_NOTE[k])return;s.tutSeen['a:'+k]=1;(c.notes=c.notes||[]).push(ARTI_NOTE[k])}
// Ворожа втрата фокусу героя: камінь зменшує, незламність ще й анулює першу фактичну (ненульову) втрату за бій.
function heroFocusLoss(c,loss){if(!focusOpen()||!c||loss<=0)return 0;let v=loss;
  if(artiOn(c,'resolve'))v-=3;if(artiOn(c,'unbreak'))v-=5;v=Math.max(0,v);
  const fact=Math.min(v,focusValue(c));
  if(fact>0&&artiOn(c,'unbreak')&&c.arti.unb){c.arti.unb=0;cbLog('Камінь незламності: зосередження не похитнулося.');artiNote(c,'unbreak');return 0}
  if(v<loss&&Math.min(loss,focusValue(c))>fact)cbLog(`${artiOn(c,'unbreak')?'Камінь незламності':'Камінь рішучості'}: ти втрачаєш менше зосередження.`);
  focusAdd(c,-v);return fact}
// Клешня: викликається ПІСЛЯ влучання (кидок, ухилення, парирування, вовк уже позаду) і ДО шкоди. Лише якщо контроль
// справді застосувався б (перевіряє викликач). Нічого іншого не витрачає: стійка, щит і поріг лишаються недоторканими.
const CLAW_TXT={grab:'хватку',net:'сітку',wrap:'обвиття',hook:'гарпун'};
function artiClaw(c,kind){if(!artiOn(c,'claw')||!c.arti.claw)return false;c.arti.claw=0;
  cbLog(`Клешня старого краба приймає ${CLAW_TXT[kind]||'хватку'} на себе — ні шкоди, ні пут.`);fxP({t:'txt',x:c.hx,y:c.hy,v:'клешня',k:'heal'},120);artiNote(c,'claw');return true}
// Перо: перше вдале ухилення героя за фазу ворогів (стійкою чи природне — не промах, не дим, не парирування, не вовк).
function artiDodged(c){if(!c||!c.ePh||!artiOn(c,'plume')||c.arti.ph.plume)return;c.arti.ph.plume=1;c.artiAP=1;
  cbLog('Сиве перо: після ухилення наступного ходу встигнеш більше (+1 ОД).');artiNote(c,'plume')}
// Повне поглинання удару саме захисною стійкою: серце (+5 фокусу раз за фазу) і подія оборонної вправи.
function artiGuardFull(c){if(!c)return;if(c.drill&&c.drill.trial)artiTrialHit(c);
  if(artiOn(c,'heart')&&c.ePh&&!c.arti.ph.heart&&focusOpen()){c.arti.ph.heart=1;cbLog('Кам’яне серце: удар прийнято — і в грудях спокійніше.');focusAdd(c,5);artiNote(c,'heart')}}
// Поглинання: дійсна ціль — видимий живий ворог (не об'єкт, не схований), до 3 клітинок, на лінії видимості.
function artiCoreTarget(c,u){return !!u&&u.hp>0&&!u.gone&&!isObj(u)&&!EN[u.t].ally&&!u.hid&&dist(c.hx,c.hy,u.x,u.y)<=3&&los(c,c.hx,c.hy,u.x,u.y)}
const artiCoreAmount=(c,u)=>Math.max(0,Math.min(10,focusValue(u),focusMax(c)-focusValue(c)));
function artiCoreWhy(c,u){if(!artiOn(c,'core'))return'Не споряджено.';if(!focusOpen())return'Фокус ще не відкрито.';if((c.round||0)<(c.arti.coreR||0))return`Перезарядка: ще ${c.arti.coreR-(c.round||0)} хід.`;
  if(c.ap<1)return'Потрібно 1 ОД.';if(!artiCoreTarget(c,u))return'Обери видимого ворога до 3 клітинок.';if(!artiCoreAmount(c,u))return focusValue(u)?'Твій фокус і так повний.':'У цілі немає фокусу.';return''}
function artiCore(c){const u=selU();if(artiCoreWhy(c,u))return;const n=artiCoreAmount(c,u);c.ap-=1;c.arti.coreR=(c.round||0)+3;
  focusAdd(u,-n);focusAdd(c,n);fxP({t:'shot',x0:u.x,y0:u.y,x1:c.hx,y1:c.hy,cold:1},150,u);cbLog(`Холодна грудка Мли тягне зосередження: ${E(EN[u.t].n)} −${n}, ти +${n}.`)}

/* ---- піктограми (12×12, палітра PAL) ---- */
Object.assign(ICO,{
  a_resolve:['............','....cccc....','...c8888c...','..c888888c..','..c889888c..','..c888888c..','..c888898c..','...c8888c...','....cccc....','.....dd.....','....d..d....','............'],
  a_unbreak:['....jjjj....','..jjiiiijj..','.ji.cccc.ij.','.jic8888cij.','ji.c8898c.ij','ji.c8888c.ij','.jic8988cij.','.ji.cccc.ij.','..jjiiiijj..','....jjjj....','.....dd.....','............'],
  a_heart:['............','..ccc..ccc..','.c888cc888c.','c88888888889','c88888888889','.c88888888c.','..c888888c..','...c8888c...','....c88c....','.....cc.....','....d..d....','............'],
  a_mount:['............','.....dd.....','....d..d....','...pppppp...','..p......p..','..p......p..','..p......p..','..p......p..','...pppppp...','............','............','............'],
  a_claw:['............','.jj......jj.','jiij....jiij','jiiij..jiiij','.jiiijjiiij.','..jiiiiiij..','...jiiiij...','....jiij....','....jiij....','.....jj.....','............','............'],
  a_plume:['..........L.','.........LL.','........LLL.','.......LLL..','......LLL...','.....LLL....','....LLL.....','...LLL......','..LL........','.d..........','d...........','............'],
  a_core:['............','....BBBB....','...BUUUUB...','..BUUyyUUB..','..BUyyyyUB..','..BUyyyyUB..','..BUUyyUUB..','...BUUUUB...','....BBBB....','............','............','............']});
const artiIco=id=>({resolve:'a_resolve',unbreak:'a_unbreak',claw:'a_claw',plume:'a_plume',heart:'a_heart',core:'a_core'})[id];

/* ---- сюжетні рубежі ---- */
// Р1 «Сила всередині»: після «Слідів з моря», без бою, облоги й діалогу, з паузою відкриттів; лише одна нова тема в розмові.
const artiR1Ready=()=>!!s.f.tracks&&!!s.f.zinovii&&!s.raid;
const artiR1Talk=()=>!!arti().q.r1on&&!arti().q.talk;
const artiChestReady=()=>!!arti().q.talk&&!arti().q.found;
const artiMountReady=()=>!!arti().q.found&&!arti().mounts.inner;
function artiChestOpen(){const a=artiW();if(!artiChestReady())return;a.q.found=1;a.stone=a.stone||'resolve';
  chronRec({k:'find',n:ARTI.resolve.n,d:'Боцманська скринька в трюмі «Мартина» зберегла камінь, про який розповідав Зиновій.',img:{t:'icon',id:'a_resolve'},ref:'arti:resolve'});
  dlg({k:'find',title:'Боцманська скринька',img:{t:'icon',id:'a_resolve'},body:`<p>Під промасленою ганчіркою — гладенький чорний камінь і обривок тросика. Камінь важчий, ніж здається, і тепліший за трюм.</p><p>Щоб носити його, знадобиться міцне кріплення. Верстак у майстерні підійде.</p>`});save()}
function artiMountMade(){const a=artiW();a.mounts.inner=1;s.tutSeen=s.tutSeen||{};
  chronRec({k:'beat',n:'Сила всередині',d:'Камінь рішучості тепер завжди при тобі.',img:{t:'icon',id:'a_resolve'},ref:'arti:inner'});
  dlg({k:'find',title:'Кріплення для оберега',img:{t:'icon',id:'a_mount'},body:'<p>Тросик лягає в нове кріплення, і камінь міцно сидить на грудях. Зиновій мав рацію: тримає не камінь.</p>',gains:['Відкрито: артефакти (1 комірка)']});
  if(typeof tutOffer==='function')tutOffer('artifacts');save()}
// Р2 «Спадщина вартового»: Оглядова відбудована й Р1 завершено. Запис під рамою далекогляда — загадка — схованка в майстерні.
const artiR2Ready=()=>!!arti().mounts.inner&&!!s.floors.gallery&&!s.raid;
// Якщо рубіж не встиг відкритися відразу після Оглядової, не додаємо його до підготовки першої облоги.
const artiR2Window=()=>!!s.f.siege1||!s.f.mlaNote&&(!Number.isFinite(s.f.galleryAt)||(s.play||0)-s.f.galleryAt<=180);
const artiRecordReady=()=>artiR2Ready()&&!!arti().q.r2on&&!arti().q.record;
const artiSearchOn=()=>!!arti().q.record&&!arti().mounts.keeper;
const ARTI_RIDDLE='«Обойму я лишив не біля вогню й не біля світла. Там, де руки працюють, а очі не дивляться в море».';
function artiRecordRead(){const a=artiW();if(!artiRecordReady()||!localCanAct()||s.dlg.length)return;a.q.record=1;novUse('arti:r2');
  odd('keeperWatch','Під рамою далекогляда — складений аркуш у промасленій тканині.');save()}
const ARTI_MISS={hall:'Біля вогнища тепло й світло від жару. Ні шпарин, ні схованок — і вогонь поруч.',gallery:'Звідси видно все море. Але записка радила не шукати там, де дивляться у воду.'};
function artiSearch(room){const a=artiW();if(!artiSearchOn()||!localCanAct()||s.dlg.length||!floorBuilt(room))return;
  if(room!=='work'){say(ARTI_MISS[room]||'Тут нічого немає.','world');return}
  a.mounts.keeper=1;a.q.keeper=1;
  chronRec({k:'find',n:'Обойма вартового',d:'Хранитель до Остапа сховав обойму для оберегів у майстерні, під верстаком.',img:{t:'icon',id:'a_mount'},ref:'arti:keeper'});
  dlg({k:'find',title:'Обойма вартового',img:{t:'icon',id:'a_mount'},body:'<p>Під верстаком, за дошкою, що ледь відстає, — бронзова обойма на два гнізда. Хтось колись носив тут свої обереги.</p>',gains:['Місткість артефактів +1']});save()}
// Р3 «Камінь серед хвиль»: після Р2 і освоєння захисної стійки (базова вправа або ранг ≥ 1). Ізольована вправа, нагорода раз.
const artiGuardMastered=()=>(s.h.practice?.guard||0)>=20||stanceRank('guard')>=1;
const artiR3Ready=()=>!!arti().mounts.keeper&&artiGuardMastered()&&!arti().heart&&!s.raid;
const artiR3Talk=()=>!!arti().q.r3on&&!arti().q.wall;
const ARTI_TRIAL_N=3;
/* Рубежі виходять через ту саму паузу відкриттів, що й інші нові механіки (novOptional/novMark), по одному:
   наступний — лише після завершення попереднього, без бою, облоги, діалогу й непоказаного уроку. Тихий знак у світі. */
function artiTick(){if(s.cb||s.raid||!s.f.zinovii||(s.tutPending||[]).includes('artifacts')||!novOptional())return;const a=arti();
  const step=(k,key,msg)=>{artiW().q[k]=1;novMark(key);say(msg,'world');dirty=1};
  if(artiR1Ready()&&!a.q.r1on)return step('r1on','arti:r1','Зиновій крутить у пальцях щось маленьке й поглядає в бік «Мартина», наче хоче щось розповісти.');
  if(artiR2Ready()&&artiR2Window()&&!a.q.r2on)return step('r2on','arti:r2','Вітер в оглядовій ворушить щось під рамою далекогляда.');
  if(artiR3Ready()&&!a.q.r3on)return step('r3on','arti:r3','Зиновій розминає плечі біля вогнища: схоже, хоче щось показати.')}
function artiTrialWhy(){if(!artiR3Ready()||!arti().q.wall)return'—';if(s.cb||s.dlg.length||!zinoviiCardContext()||!localCanAct())return'Зиновій чекає на тебе біля маяка.';return''}
function artiTrialStart(){if(artiTrialWhy())return;const snap=drillSnap();startFight('drillWall','drill');const c=s.cb;if(!c)return;
  c.drill={trial:1,n:0,snap,hp0:snap.hp,turnN:0};c.hidden=0;c.title='Вправа: Камінь серед хвиль';
  c.log=[`Зиновій: ${Q('Я замахуватимусь сильно й попереджатиму. Прийми три удари в стійку так, щоб жоден не дійшов.')}`];dirty=1}
function artiTrialHit(c){const x=c.drill;x.n++;cbLog(`Зиновій: ${Q(x.n>=ARTI_TRIAL_N?'Отак. Хвиля б’ється — камінь стоїть.':`${x.n}. Ще.`)}`);if(x.n>=ARTI_TRIAL_N)x.ok=1}
function artiTrialEnd(ok){const c=s.cb,x=c&&c.drill;s.cb=null;if(x&&x.snap)drillRestore(x.snap);const a=artiW();
  if(!ok||a.heart){say('Вправу «Камінь серед хвиль» відкладено. Зиновій почекає.','world');save();dirty=1;return}
  a.heart=1;chronRec({k:'find',n:ARTI.heart.n,d:'Зиновій віддав свій оберіг після вправи «Камінь серед хвиль».',img:{t:'icon',id:'a_heart'},ref:'arti:heart'});
  dlg({k:'story',title:'Камінь серед хвиль',img:{t:'face',id:'zinovii'},body:`<p>${Q('Тримай. Я носив його від першого рейсу. Тепер твоя черга стояти.')}</p>`,gains:[ARTI.heart.n]});save();dirty=1}
// Трансформація: майстерня, є камінь рішучості й фрагмент панцира (будь-який порядок). Атомарно, з підтвердженням.
const artiFuseReady=()=>arti().stone==='resolve'&&(s.inv[SHELL_FRAGMENT]||0)>=1;
function artiFuseAsk(){if(!artiFuseReady()||!atWorkshop()||!localCanAct()||s.dlg.length)return;
  dlg({k:'info',id:'artiFuseConfirm',title:'Вставити камінь у панцир',img:{t:'icon',id:'a_unbreak'},body:'<p>Камінь рішучості ляже в шари спірального панцира назавжди. Фрагмент піде на оправу, а камінь стане іншим.</p>',
    btns:[['Вставити','artiFuse','yes'],['Не зараз','dlgok']]})}
// Дія виконується лише як відповідь на власне підтвердження: верхній діалог — це підтвердження, гравець у майстерні,
// камінь і фрагмент на місці. Прямий виклик без діалогу, після скасування чи з іншого місця нічого не робить.
const artiFuseConfirmOpen=()=>!!(s.dlg&&s.dlg[0]&&s.dlg[0].id==='artiFuseConfirm');
function artiFuse(){if(!artiFuseConfirmOpen())return;if(!artiFuseReady()||!atWorkshop()||s.cb||s.raid){s.dlg.shift();dirty=1;return}s.dlg.shift();
  const a=artiW();s.inv[SHELL_FRAGMENT]--;if(s.inv[SHELL_FRAGMENT]<=0)delete s.inv[SHELL_FRAGMENT];
  a.stone='unbreak';a.eq=a.eq.map(id=>id==='resolve'?'unbreak':id);a.q.fused=1;
  chronRec({k:'find',n:ARTI.unbreak.n,d:'Камінь рішучості вправлено у фрагмент панцира Панцирника.',img:{t:'icon',id:'a_unbreak'},ref:'arti:unbreak'});
  dlg({k:'find',title:ARTI.unbreak.n,img:{t:'icon',id:'a_unbreak'},body:'<p>Шари панцира обіймають камінь щільно, мов так і росли. Він став холодним і важким.</p>',gains:[ARTI.unbreak.n]});save();dirty=1}

/* ---- розмова із Зиновієм: лише по одній новій темі на рубіж ---- */
function artiTopics(){const L=[];
  if(artiR1Talk()||arti().q.talk&&!arti().mounts.inner)L.push({id:'arti1',label:'Про обереги',heard(){const a=artiW();a.q.talk=1;novUse('arti:r1')},
    text:'На «Мартині» всі щось носили: хто зуб, хто гудзик, хто камінець. Наш боцман тримав у скриньці гладенький чорний камінь. Казав, не камінь тримає — він лише нагадує, що ти вже витримав. Скринька лишилася в трюмі, під трапом.'});
  if(artiR3Talk()||arti().q.wall&&!arti().heart)L.push({id:'arti3',label:'Про стіну',heard(){const a=artiW();a.q.wall=1;novUse('arti:r3')},
    text:'Ти вже навчився ставати в стійку. А тепер — інше: щоб удар не дійшов зовсім. Хвиля б’є, а камінь стоїть. Як будеш готовий — покажу.'});
  return L}
function artiQuests(){return[{id:'side.arti',cat:'side',t:()=>'Обереги',final:()=>!!arti().heart&&!!arti().mounts.keeper,
  d:()=>arti().heart?'Зиновій віддав свій оберіг — Кам’яне серце тепер твоє.':arti().mounts.keeper?'Обойма хранителя дає місце ще одному оберегу.':arti().mounts.inner?'Для каменя з боцманської скриньки є кріплення.':'Зиновій розповів про обереги моряків «Мартина».',
  parts:[{id:'p',obj:[
    {id:'q.arti.find',t:()=>'Пошукати боцманську скриньку в трюмі «Мартина».',vis:()=>!!arti().q.talk,done:()=>!!arti().q.found,need:'opt',to:[{a:'zoneEnter',i:'deck'},{a:'zoneEnter',i:'hold'}]},
    {id:'q.arti.mount',t:()=>'Зробити кріплення для каменя в майстерні.',vis:()=>!!arti().q.found,done:()=>!!arti().mounts.inner,need:'opt',to:[{a:'tab',i:'work'}]},
    {id:'q.arti.keeper',t:()=>'Знайти схованку хранителя, про яку йдеться в записі з оглядової.',vis:()=>!!arti().q.record,done:()=>!!arti().mounts.keeper,need:'opt',
      hint:()=>arti().mounts.keeper?'':ARTI_RIDDLE,to:[{a:'tab',i:'tower'}]},
    {id:'q.arti.wall',t:()=>'Пройти із Зиновієм вправу «Камінь серед хвиль».',vis:()=>!!arti().q.wall,done:()=>!!arti().heart,need:'opt',to:[{a:'bpop',i:'cl:zinovii'}]}]}]}]}
OD.keeperWatch={doc:1,xp:0,n:'Вахтовий запис',d:'Аркуш, складений учетверо. Почерк дрібний, старший за Остапів.</p><p>«Хто стоїть на вахті, той знає: море не вибачає неуважних. Свої обереги я тримав в обоймі на два гнізда — так легше не забути, що вони є».</p><p>'+ARTI_RIDDLE};
if(typeof ODI!=='undefined')ODI.keeperWatch='lore';
// Боцманська скринька в трюмі (низька, окута, із зеленкуватою мідною скобою).
function artiChestArt(){const b=pbuf(26,16);prect(b,1,5,24,10,'X');prect(b,1,5,24,1,'Y');prect(b,0,3,26,3,'W');prect(b,0,3,26,1,'Y');
  prect(b,1,14,24,1,'V');for(const x of[4,21])prect(b,x,3,2,12,'G');prect(b,11,7,4,4,'H');pset(b,12,8,'G');pset(b,13,9,'V');return b}

/* ---- інтерфейс ---- */
const artiTip=id=>`<b>${ARTI[id].n}</b> · комірок: ${ARTI[id].cost}<br>${ARTI[id].d}<br><i>${ARTI[id].m}</i>`;
// Герой → «Артефакти»: 7 комірок (закриті — під замком), місткість, споряджене й колекція лише зі знайденого.
const artiPracticeHint=()=>arti().mounts.keeper&&!arti().heart&&!artiGuardMastered()
  ?'<p class="m arti-practice">Попрактикуй захисну стійку в бою. Коли опануєш її краще, Зиновій запропонує тобі ще одну вправу.</p>':'';
function artiHeroHTML(){const cap=artiCap(),eq=artiSane(),used=artiUsed(),why=artiWhy();
  let cells='',k=0;for(const id of eq)for(let j=0;j<ARTI[id].cost;j++,k++)cells+=`<div class="arti-cell on${j?' cont':''}" ${TA(artiTip(id))}>${j?'':pimg(icoURL(artiIco(id)),24,24,'',ARTI[id].n)}</div>`;
  for(;k<cap;k++)cells+=`<div class="arti-cell free"><span class="sr">Вільна комірка</span></div>`;
  for(;k<ARTI_SLOTS;k++)cells+=`<div class="arti-cell lock" aria-label="Закрита комірка"><span aria-hidden="true">▪</span></div>`;
  let h=`<section class="arti"><h2>Артефакти: ${used} з ${cap}${ih('Артефакти діють лише споряджені й лише в бою. Кожен займає свої комірки; сума не більша за кількість кріплень. Перевісити можна тільки в безпечному місці — у маяку чи серед своїх людей.')}</h2>`+
    `<div class="arti-row" role="list" aria-label="Комірки артефактів">${cells}</div>${why?`<p class="m">${why}</p>`:''}${artiPracticeHint()}<div class="arti-list">`;
  for(const id of artiOwned()){const on=eq.includes(id),w=on?artiWhy():artiEquipWhy(id);
    h+=`<div class="cell${on?' oncell':''}" ${TA(artiTip(id))}><div class="ic" aria-hidden="true">${pimg(icoURL(artiIco(id)),36,36)}</div><b>${ARTI[id].n}</b><span class="m">Комірок: ${ARTI[id].cost}. ${ARTI[id].m}</span>`+
      `<div class="act">${on?btn('Зняти','artiUnequip',id,{ok:!w}):btn('Спорядити','artiEquip',id,{ok:!w})}</div>${w&&!on&&w!==why?`<p class="m">${w}</p>`:''}</div>`}
  return h+`</div></section>`}
// Бій: компактні значки спорядженого із зарядом; «Поглинання» — у чинній панелі дій.
function artiCombatHTML(c,u){if(!c.arti||!c.arti.eq.length)return'';const st=id=>id==='unbreak'?(c.arti.unb?'готовий':'вичерпано'):id==='claw'?(c.arti.claw?'готова':'вичерпано'):
    id==='plume'?(c.arti.ph.plume?'спрацювало цього ходу':'готове'):id==='heart'?(c.arti.ph.heart?'спрацювало цього ходу':'готове'):id==='core'?((c.round||0)<(c.arti.coreR||0)?`перезарядка ${c.arti.coreR-(c.round||0)}`:'готова'):'діє';
  const spent=id=>/вичерпано|спрацювало|перезарядка/.test(st(id));
  const w=artiOn(c,'core')?artiCoreWhy(c,u):'';
  return `<div class="cb-resource cb-arti" role="group" aria-label="Артефакти"><div class="arti-icons">${c.arti.eq.map(id=>`<span class="arti-ic${spent(id)?' spent':''}" tabindex="0" role="img" aria-label="${ARTI[id].n}: ${st(id)}" ${TA(artiTip(id)+'<br>Зараз: '+st(id))}>${pimg(icoURL(artiIco(id)),20,20)}</span>`).join('')}</div>`+
    (artiOn(c,'core')?`<div class="cb-options">${btn('Поглинання · 1 ОД','c_core','',{ok:!w})}</div>${w?`<p class="m">${w}</p>`:`<p class="m">Забереш ${artiCoreAmount(c,u)} фокусу.</p>`}`:'')+`</div>`}
// Швидкий бій абстрактний: артефакти в ньому не діють — попередження перед вибором (погоджено #221, варіант А).
const artiQuickNote=()=>artiOpen()&&artiSane().length?'<span class="m arti-q">Артефакти у швидкому бою не діють.</span>':'';
