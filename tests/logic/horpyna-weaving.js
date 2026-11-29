/* P4.6.6b (#179): ремесло Горпини — тема плетіння, урок простої сітки, бойова сітка, робоче місце, замовлення.
   Урок: лише після порятунку й першого ятера, один раз, без хатини/новосілля/Мирона; старі сейви з ятером — пізніше.
   Бій: окремий ID snare, 1 ОД, дальність 3, LOS, лише ворог, пояс; блокує рух на 1 хід, НЕ блокує ухилення,
   не скорочує й не накопичує сильніший pin; чинна net Мирона незмінна; reload посеред бою.
   Робоче місце: після стадії 4, 20+5, без новосілля; замовлення: обидва порядки уроку й місця, 1–3, оплата перед
   кожною, скасування до/після оплати з повним поверненням, брак, резерв, reload, офлайн лише оплачена одиниця,
   одночасне замовлення Зиновію. Журнал: окрема задача, «Новий дім» лишається у wait. */
require('../harness.js')(String.raw`
(()=>{
let fails=0;
const A=(ok,msg)=>{if(!ok){fails++;console.log('FAIL',msg)}};
let raw,now=Date.now();
Date.now=()=>now;
localStorage.getItem=()=>raw;
localStorage.setItem=(key,value)=>{raw=value};
const drain=()=>{while(s.dlg.length)act('dlgok')};
const reload=()=>{save();load();};
const shows=(html,a,i)=>html.includes('data-a="'+a+'"'+(i==null?'':' data-i="'+i+'"'));
const card=()=>nhCardBody('horpyna');
const hut=()=>{drain();s.localZone='';act('tab','home');drain();act('zoneEnter','hut')};
const T=()=>QBY['task.weaving'];
const setup=(o={})=>{
  s=fresh();popB='';MG=null;NOGAP=1;
  Object.assign(s.tabs,{shore:1,tower:1,journal:1,hero:1});
  Object.assign(s.f,{looked:1,zinovii:1,gullrack:1,rats:1,tracks:1,drown1:1,horpyna:1,bpTraps:1,people:1});
  s.mst={horpyna:1};s.b.hearth=1;s.on.hearth=false;s.floors.work=1;s.tab='home';s.h.lvl=3;
  if(o.traps!==false)s.b.traps=1;
  if(o.settled)s.nh={look:1,offer:1,stage:4};
  if(o.party)s.nh.party=1;
  s.r.wood=200;s.r.scrap=50;
  s.bdSeen=Object.fromEntries(BD.map(b=>[b.id,1]));s.rcSeen=Object.fromEntries(RC.filter(r=>r.id!=='snare').map(r=>[r.id,1]));
  questTick();checks();drain();
};

/* 1. Тема плетіння після порятунку; урок — після першого ятера, один раз. */
setup({traps:false});
A(nhTopicsHorpyna().some(t=>t.id==='weave'&&/перший ятір/.test(t.text)),'тема плетіння є одразу після порятунку');
A(!shows(card(),'nhLesson'),'без ятера уроку немає');
act('nhLesson');A(!nh().lesson&&!has('snare'),'урок до ятера не спрацьовує');
questTick();A(!qLineVis(T()),'до ятера задачі в журналі немає');
s.b.traps=1;questTick();
A(shows(card(),'nhLesson')&&qLineVis(T())&&qCurrent(T())[0].id==='q.weave.lesson','після ятера — урок у картці й задача');
A(!nh().offer&&!s.f.reunion&&!nhSettled(),'урок не потребує хатини, новосілля чи Мирона');
act('nhLesson');
A(nh().lesson&&s.inv.snare===1&&s.belt.includes('snare')&&s.rcSeen.snare,'урок: одна сітка (на поясі) і рецепт');
A(s.dlg[0]?.title==='Урок плетіння'&&s.dlg[0].gains.includes('Проста сітка ×1'),'урок — коротка сцена з Горпиною');
drain();
act('nhLesson');reload();act('nhLesson');checks();drain();act('nhLesson');
A(s.inv.snare===1&&!s.dlg.length,'подарунок і урок не повторюються після reload');
A(!shows(card(),'nhLesson'),'кнопки уроку більше немає');
setup({traps:false});const L0=nhCardBody('horpyna');setup();
A(shows(nhCardBody('horpyna'),'nhLesson')&&!shows(L0,'nhLesson'),'сцена й список — та сама картка');
// Старий сейв: ятір уже стоїть, уроку немає — нічого автоматично, урок можна пізніше.
setup({traps:false});s.b.traps=3;delete s.nh.lesson;save();load();checks();drain();
A(!has('snare')&&!nh().lesson&&nhLessonReady(),'старий сейв з ятерем: без авто-подарунка, урок доступний');
act('nhLesson');A(has('snare')&&nh().lesson,'старий сейв проходить урок пізніше без повторного будівництва');

/* 2. Предмет і рецепт: окремий ID, чинна net без змін. */
A(IT.snare&&IT.snare.use==='snare'&&IT.snare.n!==IT.net.n&&ICO.snare&&ICO.snare.join()!==ICO.net.join(),'окремі назва й іконка');
A(IT.net.use==='net'&&JSON.stringify(RC.find(r=>r.id==='net').c)==='{"wood":4,"tar":1}','рецепт сітки Мирона не змінено');
setup();A(!rcVisible(RC.find(r=>r.id==='net')),'чинна net не відкривається раніше Мирона');
act('nhLesson');drain();
const rcS=RC.find(r=>r.id==='snare');
A(rcVisible(rcS)&&JSON.stringify(rcS.c)==='{"wood":4}'&&!rcS.c.tar,'рецепт простої сітки: 4 плавника, без смоли');
s.r.wood=4;s.inv.snare=0;act('craft','snare');A(s.inv.snare>=1&&s.r.wood===0,'миттєве самостійне плетіння за 4 плавника');
s.r.wood=3;const n0=s.inv.snare;act('craft','snare');A(s.inv.snare===n0&&s.r.wood===3,'брак плавника нічого не списує');
s.floors.work=0;NOGAP=0;A(!rcVisible(rcS),'рецепт — на верстаку майстерні, як решта');NOGAP=1;
A(itemShort('snare')&&/ухил/i.test(ILD.snare)&&IT.snare.d.includes('1 хід'),'опис рецепта/предмета пояснює ефект');

/* 3. Бій: пояс, 1 ОД, дальність, LOS, ціль, рух vs ухилення, справжній хід ворога. */
const fight=()=>{setup();act('nhLesson');drain();giveI('snare',2);s.belt=['snare'];startFight('rats','x');const c=s.cb;
  c.hx=1;c.hy=3;c.u=c.u.slice(0,2);c.u[0].x=4;c.u[0].y=3;c.u[1].x=4;c.u[1].y=5;c.sel=0;c.ap=maxAP();return c};
let c=fight();const tgt=c.u[0],ctl=c.u[1];
const ap0=c.ap,inv0=s.inv.snare;
act('c_snare');
A(c.ap===ap0-1&&s.inv.snare===inv0-1&&tgt.snare===1&&!tgt.pin,'сітка: 1 ОД, один предмет, лише рух (snare), не pin');
A(/обплутує ноги/.test(c.log?.[0]||JSON.stringify(c.log||s.cbLog||'')),'окремий запис у бойовому журналі');
tgt.veil=1;ctl.veil=1;A(evaOf(tgt,0)===evaOf(ctl,0)&&evaOf(tgt,0)>0,'проста сітка НЕ знімає ухилення');
tgt.veil=0;ctl.veil=0;
const p0=[tgt.x,tgt.y],q0=[ctl.x,ctl.y];
act('c_end');
A(tgt.x===p0[0]&&tgt.y===p0[1],'наступного ходу ворог не зрушив з місця');
A(ctl.x!==q0[0]||ctl.y!==q0[1]||dist(ctl.x,ctl.y,c.hx,c.hy)<=1,'контрольний ворог рухається звичайно');
A(!tgt.snare,'ефект тривав рівно 1 хід');
tgt.x=4;tgt.y=3;act('c_end');A(tgt.x!==4||tgt.y!==3||dist(tgt.x,tgt.y,c.hx,c.hy)<=1,'після сітки ворог знову ходить');
// Недійсні кидки нічого не витрачають.
c=fight();
const spend=()=>[c.ap,s.inv.snare].join();
let b0=spend();c.u[0].x=6;c.u[0].y=3;act('c_snare');A(spend()===b0&&!c.u[0].snare,'далі 3 клітинок — нічого не витрачено');
c.u[0].x=4;c.u[0].y=3;c.map=c.map.slice();const wall=c.map.findIndex((v,i)=>false);
setGrid(c);const blockedLos=(()=>{for(let x=2;x<4;x++){const k=3*GW+x;const was=c.map[k];c.map[k]='#';setGrid(c);if(!los(c,c.hx,c.hy,4,3)){return true}c.map[k]=was;setGrid(c)}return false})();
if(blockedLos){b0=spend();act('c_snare');A(spend()===b0&&!c.u[0].snare,'без лінії видимості — нічого не витрачено')}
c=fight();c.ap=0;b0=spend();act('c_snare');A(spend()===b0&&!c.u[0].snare,'без ОД — нічого не витрачено');
c=fight();s.belt=[];b0=spend();act('c_snare');A(spend()===b0&&!c.u[0].snare,'не на поясі — не використати');
c=fight();c.u[0].hp=0;c.sel=0;b0=spend();const sel=selU();act('c_snare');A(!sel||sel!==c.u[0],'мертва ціль не обирається');
// Сильніший ефект не скорочується й не накопичується.
c=fight();c.u[0].pin=2;act('c_snare');
A(c.u[0].pin===2&&c.u[0].snare===1,'pin 2 лишається повним');
c.u[0].veil=1;A(evaOf(c.u[0],0)===0,'під чинною сіткою ухилення так само немає');
act('c_end');A(c.u[0].pin===1&&!c.u[0].snare,'після ходу: pin 1, сітка відпрацювала');
c=fight();act('c_snare');c.ap=maxAP();act('c_snare');A(c.u[0].snare===1,'повторна проста сітка не додає ходів');
// Чинна net Мирона: 2 ходи, рух і ухилення, рецепт не змінено.
c=fight();giveI('net',1);s.belt=['net','snare'];c.ap=maxAP();act('c_net');
A(c.u[0].pin===2&&!c.u[0].snare,'net: pin 2 як і раніше');
c.u[0].veil=1;A(evaOf(c.u[0],0)===0,'net знімає ухилення');
const np=[c.u[0].x,c.u[0].y];act('c_end');act('c_end');A(c.u[0].x===np[0]&&c.u[0].y===np[1]&&!c.u[0].pin,'net тримає 2 ходи');
// Reload посеред бою: стан сітки зберігається; старий бій без поля snare не ламається.
c=fight();act('c_snare');save();load();c=s.cb;
A(c&&c.u[0].snare===1,'reload у бою: заплутаний лишається заплутаним');
const pp=[c.u[0].x,c.u[0].y];act('c_end');A(c.u[0].x===pp[0]&&c.u[0].y===pp[1],'після reload ворог так само стоїть');
c=fight();delete c.u[0].snare;save();load();act('c_end');A(s.cb&&!s.cb.u.some(u=>u.snare>0),'старий бій без поля snare працює');
// UI бою: кнопка, підказка, статус.
c=fight();
A(/data-a="c_snare"/.test(rCombat())&&rCombat().includes(IT.snare.n),'кнопка простої сітки в поясі бою');
act('c_snare');A(rCombat().includes('заплутаний'),'окремий бойовий статус');
s.cb=null;

/* 3б. Рев'ю #180: тривалість у всіх гілках ходу ворога, приховані цілі. */
// Гілка «герой схований»: ворог шукає — сітка відпрацьовує рівно 1 хід, pin — як раніше.
c=fight();act('c_snare');c.u[1].pin=2;c.hidden=1;
const hp0=[c.u[0].x,c.u[0].y];act('c_end');
A(s.cb&&c.u[0].snare===0,'прихований герой: snare 1→0 за один справжній хід');
A(c.u[0].x===hp0[0]&&c.u[0].y===hp0[1],'прихований герой: заплутаний не зрушив');
A(c.u[1].pin===1,'прихований герой: pin зменшився на 1, як і раніше');
c.hidden=0;c.u[0].x=6;c.u[0].y=3;act('c_end');
A(c.u[0].x!==6||c.u[0].y!==3||dist(c.u[0].x,c.u[0].y,c.hx,c.hy)<=1,'наступного ходу після схованки ворог знову рухається');
// Гілка «удар по союзнику поруч»: та сама тривалість.
c=fight();c.u=c.u.slice(0,1);const r=c.u[0];r.hp=r.max=999;r.x=6;r.y=3;c.hx=3;c.hy=3;c.sel=0;act('c_snare');
A(r.snare===1,'сітку кинуто на ворога біля ополченця');
c.hx=0;c.hy=0;const mil=mkUnit('militia',7,3);mil.hp=mil.max=999;c.u.push(mil);
const rp=[r.x,r.y],mhp=mil.hp;act('c_end');
A(mil.hp<mhp,'ворог справді вдарив союзника (гілка al)');
A(r.snare===0&&r.x===rp[0]&&r.y===rp[1],'гілка al: snare 1→0, ворог стоїть');
mil.hp=0;r.x=6;r.y=3;act('c_end');A(r.x!==6||r.y!==3,'після гілки al ворог знову рухається');
c=fight();c.u=c.u.slice(0,1);const r2=c.u[0];r2.hp=r2.max=999;r2.x=6;r2.y=3;r2.pin=2;c.hx=0;c.hy=0;
const m2=mkUnit('militia',7,3);m2.hp=m2.max=999;c.u.push(m2);act('c_end');A(r2.pin===1,'гілка al: pin зменшився на 1, як і раніше');
// Прихована ціль: навіть як запасний вибір selU — кидок не відбувається й нічого не витрачає.
c=fight();c.u[1].hp=0;c.u[0].hid=1;c.sel=0;let hb=spend();act('c_snare');
A(spend()===hb&&!c.u[0].snare,'прихована ціль: ОД і сітка не витрачені');
A(!snareOk(c,c.u[0]),'snareOk відкидає приховану ціль');
s.cb=null;

/* 4. Робоче місце: після стадії 4, 20+5, без новосілля, одноразово. */
setup();hut();
A(!localDef('hut').objects.worksite.ready(localState('hut')),'до хатини робочого місця немає');
setup({settled:true});hut();
A(!nh().party&&localDef('hut').objects.worksite.ready(localState('hut')),'після стадії 4 — без новосілля');
A(shows(rLocalZone(),'zoneAct','hut:worksite'),'облаштування в сцені й у списку');
s.r.wood=19;s.r.scrap=50;act('zoneAct','hut:worksite');A(!nh().work&&s.r.wood===19&&s.r.scrap===50,'брак плавника — нічого не списано');
s.r.wood=20;s.r.scrap=4;act('zoneAct','hut:worksite');A(!nh().work&&s.r.scrap===4,'брак брухту — нічого не списано');
s.r.scrap=5;act('zoneAct','hut:worksite');
A(nh().work&&!s.r.wood&&!s.r.scrap&&s.dlg[0]?.title==='Місце для плетіння','рівно 20 плавника + 5 брухту, діалог Горпини');
drain();s.r.wood=100;s.r.scrap=100;act('zoneAct','hut:worksite');reload();hut();act('zoneAct','hut:worksite');
A(s.r.wood===100&&s.r.scrap===100,'повторного облаштування й оплати немає');
A(nhHutKey().includes('w')&&localDef('hut').objects.worksite.artKey()==='w','видима зміна в дворі й у хатині');
A(capOf('wood')>=20&&capOf('scrap')>=5,'місткість етапу I вміщає ціну');
s.nh={offer:1,stage:3,work:1};nhSanitize();A(!nh().work,'місця без переселення не буває');

/* 5. Обидва порядки: урок → місце, місце → урок. */
setup({settled:true});act('nhLesson');drain();hut();s.r.wood=100;s.r.scrap=20;act('zoneAct','hut:worksite');drain();
A(nhOrdersOpen()&&rLocalZone().includes('Доручити Горпині'),'урок → місце: замовлення відкрито');
setup({settled:true,traps:false});hut();act('zoneAct','hut:worksite');drain();
A(!nhOrdersOpen()&&rLocalZone().includes('щойно стоятиме перший ятір'),'місце без уроку й ятера: чесна підказка');
s.b.traps=1;A(shows(rLocalZone(),'nhLesson'),'місце → урок: навчання лишається доступним');
act('nhLesson');drain();A(nhOrdersOpen(),'після уроку замовлення відкрито');
A(qState(T())==='done'||questTick()||qState(T())==='done','задача ремесла виконана');

/* 6. Замовлення: 1–3, оплата перед кожною, 60 с, один виріб за раз. */
const ready=()=>{setup({settled:true});s.nh.lesson=1;s.nh.work=1;s.rcSeen.snare=1;hut();s.inv.snare=0;s.belt=[]};
ready();s.r.wood=200;
act('nhOrder','4');act('nhOrder','0');act('nhOrder','x');A(!s.nhOrder,'лише 1–3');
act('nhOrder','3');
A(s.nhOrder.left===2&&s.nhOrder.until>0&&s.r.wood===196,'списано лише за першу сітку');
act('nhOrder','1');A(s.nhOrder.left===2,'одне замовлення за раз');
const t0=s.nhOrder.until;A(Math.round((t0-Date.now())/1000)===SNARE_ORDER_SECONDS,'60 с на сітку');
now+=SNARE_ORDER_SECONDS*1000;checks();
A(s.nhOrder.ready===1&&s.nhOrder.left===1&&s.nhOrder.until>0&&s.r.wood===192,'готова 1, оплачено наступну');
now+=SNARE_ORDER_SECONDS*1000;checks();now+=SNARE_ORDER_SECONDS*1000;checks();
A(s.nhOrder.ready===3&&!s.nhOrder.left&&!s.nhOrder.until&&s.r.wood===188,'три сітки за 12 плавника, без повторних списань');
act('nhOrderCollect');A(s.inv.snare===3&&!s.nhOrder,'отримання');
// Пауза при браку з урахуванням резерву; ресурс — лише справжній.
ready();s.r.wood=STOCK_RESERVE.wood+3;act('nhOrder','2');
A(s.nhOrder.left===2&&!s.nhOrder.until&&s.r.wood===STOCK_RESERVE.wood+3&&/Пауза/.test(nhOrderStatus(s.nhOrder)),'брак понад резерв — пауза, нічого не списано');
s.r.wood=STOCK_RESERVE.wood+4;checks();A(s.nhOrder.until&&s.r.wood===STOCK_RESERVE.wood,'з’явився плавник — почали, без «майбутніх» ресурсів');
// Скасування до оплати: нічого не повертається, бо нічого не списано.
ready();s.r.wood=5+STOCK_RESERVE.wood;act('nhOrder','2');now+=SNARE_ORDER_SECONDS*1000;checks();
A(s.nhOrder.ready===1&&s.nhOrder.left===1&&!s.nhOrder.until,'перша готова, на другу бракує');
const w1=s.r.wood;act('nhOrderCancel');A(s.r.wood===w1&&s.nhOrder.ready===1&&!s.nhOrder.left,'скасування неоплаченої: без списань, готова лишилась');
act('nhOrderCollect');A(!s.nhOrder&&s.inv.snare===1,'готова отримана');
// Скасування після оплати: повне повернення.
ready();s.r.wood=100;act('nhOrder','3');const w2=s.r.wood;
act('nhOrderCancel');A(!s.nhOrder&&s.r.wood===w2+4,'скасування оплаченої незавершеної: повертає всі 4');
// Повернення не губиться навіть понад звичну межу складу.
ready();s.r.wood=100;act('nhOrder','1');const w3=s.r.wood;act('nhOrderCancel');A(s.r.wood===w3+4,'повернення не обрізається межею складу (зараховується напряму)');
// Reload на всіх станах.
ready();s.r.wood=100;act('nhOrder','3');reload();
A(s.nhOrder.left===2&&s.nhOrder.until>0&&s.r.wood===96,'reload під час роботи: оплачене не губиться, повторно не списано');
checks();A(s.r.wood===96,'після reload до першої дії нових не починає');
now+=SNARE_ORDER_SECONDS*1000;reload();
A(s.nhOrder.ready===1&&!s.nhOrder.until&&s.nhOrder.left===2&&s.r.wood===96,'офлайн завершено лише оплачену, наступну не розпочато');
checks();A(!s.nhOrder.until&&s.r.wood===96,'без дії гравця наступна не стартує');
act('tab','home');checks();A(s.nhOrder.until>0&&s.r.wood===92,'після повернення — нова лише з наявних матеріалів');
// Довгий офлайн: не стартує жодної заднім числом.
ready();s.r.wood=100;act('nhOrder','3');save();{const d=JSON.parse(raw);d.ts-=3*3600*1000;raw=JSON.stringify(d)}now+=3*3600*1000;load();
A(s.nhOrder.ready===1&&s.nhOrder.left===2&&!s.nhOrder.until,'години офлайн — лише одна оплачена сітка');
// Зіпсований стан: готове й оплачене не губиться.
raw=JSON.stringify(Object.assign(JSON.parse(raw),{nhOrder:{left:9,ready:2,until:now+5000}}));load();
A(s.nhOrder&&s.nhOrder.ready===2&&s.nhOrder.until>0&&!s.nhOrder.left,'зіпсований стан: готове й оплачене збережено');
raw=JSON.stringify(Object.assign(JSON.parse(raw),{nhOrder:'x'}));load();A(s.nhOrder===null,'сміття замість замовлення — порожньо');
// Бій не забирає готового; отримання лише в контексті.
ready();s.r.wood=100;act('nhOrder','1');now+=SNARE_ORDER_SECONDS*1000;checks();
startFight('rats','x');act('nhOrderCollect');A(s.nhOrder.ready===1,'у бою не забрати, але й не губиться');
s.cb=null;hut();act('nhOrderCollect');A(s.inv.snare===1&&!s.nhOrder,'після бою забрано');
// Одночасно із замовленням Зиновію.
ready();s.f.kitchenEquipped=1;s.tabs.kitchen=1;s.rcp={ash:1};s.r.fish=50;s.r.wood=100;
s.kitchenOrder={id:'ash',left:1,ready:0,until:0,q:''};act('nhOrder','2');
A(s.nhOrder&&s.kitchenOrder,'два замовлення незалежні');
const ko=JSON.stringify(s.kitchenOrder);nhOrderCancel();A(JSON.stringify(s.kitchenOrder)===ko,'скасування в Горпини не чіпає Зиновія');

/* 6б. Рев'ю #180: скасування й отримання на межі завершення, повторний огляд робочого місця. */
ready();s.r.wood=100;act('nhOrder','2');const wB=s.r.wood;
now=s.nhOrder.until;act('nhOrderCancel');
A(s.nhOrder&&s.nhOrder.ready===1&&!s.nhOrder.left&&!s.nhOrder.until&&s.r.wood===wB,'точна межа: готову сітку збережено, повернення немає, решту скасовано');
checks();A(s.r.wood===wB,'після скасування нічого не оплачено повторно');
act('nhOrderCollect');A(s.inv.snare===1&&!s.nhOrder,'готову сітку забрано');
ready();s.r.wood=100;act('nhOrder','1');const wC=s.r.wood;now=s.nhOrder.until+1;act('nhOrderCancel');
A(s.nhOrder?.ready===1&&s.r.wood===wC,'після дедлайну без tick: скасування не повертає готового');
ready();s.r.wood=100;act('nhOrder','2');now=s.nhOrder.until+5;act('nhOrderCollect');
A(s.inv.snare===1&&s.nhOrder&&s.nhOrder.left===1&&!s.nhOrder.until&&s.r.wood===96,'отримання після дедлайну без tick: сітку видано, наступну не оплачено заднім числом');
ready();s.r.wood=100;act('nhOrder','2');now=s.nhOrder.until-1;const wD=s.r.wood;act('nhOrderCancel');
A(!s.nhOrder&&s.r.wood===wD+4,'за мить до кінця: недоплетена повертає 4 плавника');
// Повторний огляд облаштованого місця: щоразу опис, без оплати.
ready();s.log=[];const wE=[s.r.wood,s.r.scrap];act('zoneAct','hut:worksite');act('zoneAct','hut:worksite');
A(s.log.filter(l=>/Рама з жердин/.test(l.m)).length>=1&&s.log[0].m.includes('Рама з жердин')&&s.r.wood===wE[0]&&s.r.scrap===wE[1],'огляд облаштованого місця показує опис і нічого не коштує');
A(rLocalZone().includes('Оглянути місце для плетіння')&&rLocalZone().includes('Рама з жердин'),'опис є й у списку');

/* 7. Журнал: окрема задача; «Новий дім» лишається у wait. */
setup({settled:true,party:true});questTick();
const home0=qState(QBY['personal.horpyna']);
A(home0==='wait','«Новий дім» після новосілля — wait');
act('nhLesson');drain();questTick();
A(qState(QBY['personal.horpyna'])==='wait'&&qLineVis(T()),'ремесло не повертає «Новий дім» з wait');
A(!/посилен|обтяжен|путанк|навіс|майстерня плетіння|господарство/i.test(JSON.stringify(QUESTS.map(q=>q.t()))+qObjs(T()).map(qText).join(' ')+nhOrderPanel()+rLocalZone()),'жодних майбутніх виробів і рівнів');

console.log('fails',fails);
})();
`);
