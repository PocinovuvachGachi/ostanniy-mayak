/* P4.8.3 (#214, коментар 7459602843): небойові можливості характеристик і талантів.
   Реальні дії й наслідки, слоти циклу припливу, одноразові відкриття, альтернативні способи доступу,
   комбінації, перерозподіл, reload, відсутність офлайн-накопичення. */
require('../harness.js')(`(()=>{
let fails=0;
function check(ok,label){if(!ok){fails++;console.log('FAIL',label)}}
const roundTrip=()=>{const raw=JSON.stringify(s);localStorage.setItem(KEY,raw);load()};
function world(bg='carpenter'){
  s=fresh();s.f.zinovii=1;s.f.looked=1;s.nv.grow=1;s.nv.tal=1;s.tabs.shore=1;s.tabs.home=1;s.tab='home';act('bg',bg);s.dlg=[];
  s.f.deckSeen=1;s.f.tideSeen=1;s.f.wreck=1;s.tideEpoch=Date.now()-5*TIDE*1000;s.dbgTide='high';s.localProgress.deck={planks:1,hatch:1};
  return s.h;
}
const cyc=n=>{s.tideEpoch=Date.now()-n*TIDE*1000};
const train=(k,v=4)=>{s.h.a[k]=v;(s.h.trials??={})[v===4?k:k+v]=2;if(v>4)s.h.trials[k]=2};
const goShore=()=>{s.tab='shore';s.localZone=''};
const enter=(...ids)=>{goShore();for(const id of ids)act('zoneEnter',id);return localCurrent()};
const snap=()=>({...s.r});
const delta=(a,b)=>Object.fromEntries(RES.filter(k=>b[k]!==a[k]).map(k=>[k,b[k]-a[k]]));
const inRange=(v,[lo,hi])=>v>=lo&&v<=hi;

// --- Завал: STR4, без порога — лише огляд ---
{world();check(enter('debris')==='debris','завал видно всім після палуби й припливу');
 check(!localEntries().length&&!LOCAL_ZONES.debris.objects.haul.ready(),'без сили — лише огляд');
 const r0=snap();act('zoneAct','debris:haul');check(!Object.keys(delta(r0,snap())).length,'дія без можливості нічого не дає');}
{world();train('str');enter('debris');const r0=snap();act('zoneAct','debris:haul');const d=delta(r0,snap());
 check(inRange(d.wood,FW_YIELD.haul.wood)&&inRange(d.scrap,FW_YIELD.haul.scrap),'STR4: '+JSON.stringify(d));
 const r1=snap();act('zoneAct','debris:haul');check(!Object.keys(delta(r1,snap())).length,'другий раз у тому самому циклі — нічого');
 roundTrip();enter('debris');act('zoneAct','debris:haul');check(!Object.keys(delta(r1,snap())).length,'reload не відновлює слот');
 cyc(9);const r2=snap();act('zoneAct','debris:haul');check(delta(r2,snap()).wood>0,'новий цикл — нова робота');
 // Без офлайн-черги: пропущено 5 циклів, доступна одна робота.
 cyc(14);const r3=snap();for(let i=0;i<5;i++)act('zoneAct','debris:haul');check(inRange(delta(r3,snap()).wood,FW_YIELD.haul.wood),'пропущені цикли не накопичуються');}
// --- STR7 замість STR4 у тому самому слоті ---
{world();train('str',7);enter('debris');check(!LOCAL_ZONES.debris.objects.haul.ready()&&LOCAL_ZONES.debris.objects.dismantle.ready(),'STR7: демонтаж замість звичайного розбирання');
 const r0=snap();act('zoneAct','debris:dismantle');act('zoneAct','debris:haul');const d=delta(r0,snap());
 check(inRange(d.wood,FW_YIELD.dismantle.wood)&&inRange(d.scrap,FW_YIELD.dismantle.scrap),'STR7: '+JSON.stringify(d));}
// --- Важіль та INT4 з блоком: альтернативи STR4 на завалі ---
{world();s.h.ft.lever=1;enter('debris');const r0=snap();act('zoneAct','debris:haul');check(delta(r0,snap()).wood>0,'Важіль замість STR4');}
{world();train('int');enter('debris');check(!LOCAL_ZONES.debris.objects.haul.ready(),'INT4 без блока — ні');
 s.fw.block=1;const r0=snap();act('zoneAct','debris:haul');check(delta(r0,snap()).wood>0,'INT4 з блоком — так');}
// --- Комбінації: STR+CON → увесь плавник; Точна рука → увесь брухт ---
{let ok=true;for(let n=0;n<6;n++){world();train('str');train('con');s.h.ft.precise=1;cyc(20+n);enter('debris');const r0=snap();act('zoneAct','debris:haul');const d=delta(r0,snap());ok=ok&&d.wood===6&&d.scrap===2}
 check(ok,'STR+CON і Точна рука беруть верхню межу');}
// --- Уступ DEX4: на відпливі; сховок один раз; DEX+PER стежка ---
{world('cabin');check(!fwLedgeOpen(),'без DEX4 уступ не показано');train('dex');s.dbgTide='high';
 check(enter('ledge')==='ledge'&&!LOCAL_ZONES.ledge.objects.gather.ready(),'на повній воді збір недоступний');
 s.dbgTide='low';const r0=snap();act('zoneAct','ledge:gather');const d=delta(r0,snap());
 check(inRange(d.wood,FW_YIELD.rock.wood)&&inRange(d.herb,FW_YIELD.rock.herb),'DEX4 уступ: '+JSON.stringify(d));
 const r1=snap();act('zoneAct','ledge:fishCache');act('zoneAct','ledge:fishCache');const c=delta(r1,snap());
 check(c.prov===3&&c.oil===2&&fwOnce('fishCache')&&s.mom.some(m=>m.ref==='fw:fishCache'),'сховок: 3 провізії, 2 олії, записка — один раз');
 train('per');act('zoneAct','ledge:markPath');check(s.fw.path===1,'DEX+PER: позначено стежку');
 s.dbgTide='high';cyc(30);check(LOCAL_ZONES.ledge.objects.gather.ready(),'за стежкою збір і на повній воді');}
// --- Верхні скелі: DEX7 або Скельник; спільний слот з уступом ---
{world('cabin');s.h.ft.climber=1;s.dbgTide='high';check(enter('ledge','cliffs')==='cliffs','Скельник: маршрут на верхні скелі');
 check(!LOCAL_ZONES.ledge.objects.gather.ready(),'Скельник не збирає на уступі (не дубль DEX4)');
 const r0=snap();act('zoneAct','cliffs:gather');check(delta(r0,snap()).wood>0,'збір між скелями на повній воді');
 act('zoneBack','cliffs');s.dbgTide='low';train('dex');const r1=snap();act('zoneAct','ledge:gather');
 check(!Object.keys(delta(r1,snap())).length,'уступ і скелі — один слот на цикл');
 enter('ledge','cliffs');act('zoneAct','cliffs:lookout');check(fwOnce('lookout')&&s.mom.some(m=>m.ref==='fw:lookout'),'огляд «Мартина» згори — відомості один раз');}
// --- Ніс «Мартина»: DEX4 перехід; DEX+INT клини — постійний прохід; DEX7 рангоут ---
{world('cabin');check(enter('deck')==='deck'&&!localEntries().includes('bow'),'без DEX4 до носа не пройти');
 train('dex');check(localEntries().includes('bow'),'DEX4 — перехід настилом');
 train('int');act('zoneAct','deck:bridge');check(s.fw.bridge===1,'DEX+INT закріпили настил');
 s.h.a.dex=2;s.h.a.int=2;check(localEntries().includes('bow'),'закріплений настил — для всіх');
 train('dex',7);act('zoneEnter','bow');const r0=snap();act('zoneAct','bow:rigging');act('zoneAct','bow:rigging');const d=delta(r0,snap());
 check(d.scrap===FW_ONCE.rigging.scrap&&d.tar===FW_ONCE.rigging.tar,'DEX7 рангоут — матеріали й розмітка один раз');}
// --- Вантажна ніша: три способи, одна нагорода ---
for(const way of ['str7','block','lever']){
  world();
  if(way==='str7')train('str',7);
  if(way==='block'){s.h.ft.mechanic=1;s.fw.block=1}
  if(way==='lever'){train('str');train('int')}
  check(enter('deck','cargo')==='cargo','ніша видима після огляду обшивки');
  for(const other of ['str7','block','lever'])if(other!==way)act('zoneAct','cargo:'+other);
  check(!localState('cargo').open,way+': інші способи недоступні');
  act('zoneAct','cargo:'+way);check(localState('cargo').open&&localState('cargo').way===way,way+': ніша відкрита');
  const r0=snap();act('zoneAct','cargo:crate');act('zoneAct','cargo:crate');roundTrip();enter('deck','cargo');act('zoneAct','cargo:crate');
  const d=delta(r0,snap());check(d.scrap===12&&d.iron===4&&s.mom.filter(m=>m.ref==='fw:cargo').length===1,way+': 12 брухту, 4 заліза, записка — один раз');
}
{world();s.h.ft.mechanic=1;check(enter('deck','cargo')&&!LOCAL_ZONES.cargo.objects.block.ready(localState('cargo')),'Механік без відновленого блока не відкриває нішу');}
{world();enter('deck','cargo');act('zoneAct','cargo:beams');check(!localState('cargo').open&&localState('cargo').beams,'без можливостей — лише огляд завалу');}
// --- Допоміжний блок: INT4 або Механік, після розмови із Зиновієм, 4 плавника + 3 брухту ---
{world();train('int');s.floors.work=1;s.tab='tower';s.tt='work';s.tabs.work=1;s.r.wood=10;s.r.scrap=10;
 check(!FW_ACTIONS.block.ready(),'без розмови про лебідку блок не відновити');s.portableWinch.discussed=1;
 check(FW_ACTIONS.block.ready()&&atWorkshop(),'після розмови — у майстерні');act('fieldAction','block');act('fieldAction','block');
 check(s.fw.block===1&&s.r.wood===6&&s.r.scrap===7,'блок відновлено один раз за 4 плавника й 3 брухту');
 check(!s.portableWinch.restored,'переносну лебідку не відновлено й не обійдено');}
// --- CON4: паливо раз за цикл після довіри; CON7 прибій лише не на відпливі ---
{world();s.f.horpyna=1;train('con');check(!FW_ACTIONS.fuel.ready(),'без довіри паливо недоступне');
 act('fieldAction','errand');const r0=snap();act('fieldAction','fuel');act('fieldAction','fuel');
 check(delta(r0,snap()).wood===6,'паливо: 6 плавника раз за цикл');
 s.h.a.con=3;check(!FW_ACTIONS.fuel.ready(),'нижче порога — призупинено');s.h.a.con=4;check(s.fw.trust===1,'довіра лишається');}
{world();train('con',7);goShore();s.dbgTide='low';check(!FW_ACTIONS.surf.ready(),'прибій на відпливі недоступний');
 s.dbgTide='high';const r0=snap();act('fieldAction','surf');act('fieldAction','surf');const d=delta(r0,snap());
 check(inRange(d.wood,FW_YIELD.surf.wood)&&inRange(d.scrap,FW_YIELD.surf.scrap),'CON7 прибій: '+JSON.stringify(d));}
// --- PER4: свіжі сліди → схованка один раз і перспективне місце циклу; PER+INT — і брухт ---
{world();train('per');train('str');train('int');goShore();s.dbgTide='low';act('fieldAction','tracks');
 check(fwOnce('tracksSeen')&&fwSpot()==='debris','сліди вказують доступну роботу');
 const r0=snap();act('fieldAction','tracksCache');act('fieldAction','tracksCache');const d=delta(r0,snap());
 check(d.scrap===5&&d.coin===2,'схованка 5 брухту + 2 монети один раз');
 s.dbgTide='high';enter('debris');const r1=snap();act('zoneAct','debris:haul');const e=delta(r1,snap());
 check(e.wood===6&&e.scrap===2,'перспективне місце: верхня межа (PER+INT — і брухт)');}
// --- Перспективне місце: лише невикористаний слот і реальна доступність до кінця циклу (рев'ю 6212296570) ---
{world();train('per');train('str');train('con',7);goShore();s.dbgTide='high';enter('debris');act('zoneAct','debris:haul');goShore();
 s.dbgTide='low';act('fieldAction','tracks');
 check(fwSpot()==='','використаний завал і прибій після відпливу не пропонуються');}
{world();train('per');train('dex');goShore();s.dbgTide='low';cyc(40);act('fieldAction','tracks');
 check(fwSpot()==='rock'&&fwSpotOptions().every(fwSpotUsable),'уступ на відпливі — пропонується');}
{world();train('per');s.h.ft.climber=1;goShore();s.dbgTide='low';cyc(41);act('fieldAction','tracks');
 check(fwSpot()==='rock'&&s.log.some(l=>/верхні скелі/.test(l.m)),'Скельнику — верхні скелі, а не уступ');}
// --- Перспективне місце: батьківські ділянки й кінець відпливу (рев'ю 6212797995) ---
{world();train('per');s.h.ft.lever=1;s.h.ft.climber=1;s.f.deckSeen=0;goShore();s.dbgTide='low';cyc(50);
 check(!fwSpotUsable('debris')&&!fwSpotUsable('rock'),'Важіль і Скельник без відкритих ділянок (палубу не бачили) — підказки немає');
 act('fieldAction','tracks');check(fwSpot()===''&&s.log.some(l=>/нічого цікавого/.test(l.m)),'сліди не ведуть на закриту ділянку');}
{world();train('per');s.h.ft.lever=1;goShore();s.dbgTide='low';cyc(51);
 check(fwZoneOpen('debris')&&fwSpotUsable('debris'),'відкритий завал із Важелем — пропонується');
 s.fw.cyc.debris=tideCyc();check(!fwSpotUsable('debris'),'вичерпаний слот — ні');}
{world();train('per');train('dex');goShore();delete s.dbgTide;
 s.tideEpoch=Date.now()-(52*TIDE+TIDE_WORK_END-10)*1000;check(tideLow()&&tideLeft()<FW_SPOT_MIN,'кінець відпливу');
 check(!fwSpotUsable('rock'),'уступ наприкінці відпливу не пропонується');
 s.fw.path=1;check(fwSpotUsable('rock'),'за позначеною стежкою уступ доступний і після відпливу');
 s.fw.path=0;s.h.ft.climber=1;check(fwSpotUsable('rock'),'Скельнику — верхні скелі за будь-якої води');}
// --- PER7: зіставлення — нова інформація один раз ---
{world();train('per',7);s.f.crab1=1;s.kills.crab=3;s.f.siege1=1;
 for(let i=0;i<5;i++)act('fieldAction','evidence');
 check(['crabs','mist'].every(id=>s.mom.filter(m=>m.ref==='fw:ev:'+id).length===1)&&!fwOnce('ev:route'),'PER7: доступні зіставлення по одному разу');}
// Імпровізатор і INT7 — окремо й докладніше в p483-recipes.js (склади за рецептами, handler, знижки, нестача, reload, перерозподіл).
// --- Перерозподіл: фізичні зміни лишаються, слоти не обнуляються ---
{world();train('str');enter('debris');act('zoneAct','debris:haul');const used=s.fw.cyc.debris;s.fw.bridge=1;s.fw.path=1;
 s.tab='home';s.localZone='';s.h.rethinkSigns=1;rethink('preview');rethink('confirm');
 check(s.h.rethinkSigns===0,'перерозподіл виконано');
 check(s.fw.cyc.debris===used&&s.fw.bridge&&s.fw.path,'перерозподіл не скидає слот циклу й фізичні зміни');
 check(!fwCanHaul(),'особиста робота після перерозподілу призупинена');}
// --- Санітизація ---
{s=fresh();s.fw={cyc:{debris:'x',rock:3},once:[],path:'yes'};fieldSanitize();
 check(!('debris' in s.fw.cyc)&&s.fw.cyc.rock===3&&!Array.isArray(s.fw.once)&&s.fw.path===1,'санітизація стану');}
console.log('fails',fails)
})()`);
