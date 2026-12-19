/* P4.8.6 (#221): бойові артефакти — рубежі Р1–Р3, місткість і безпечні місця, усі ефекти й межі в бойовому конвеєрі
   (legacy, ai1, ai2), прогноз без зміни стану, заряди й reload, трансформація в обох порядках, швидкий бій. */
require('../harness.js')(`
let fails=0;const A=(ok,m)=>{if(!ok){fails++;console.log('FAIL',m)}};
const RND0=Math.random,DH0=dodgeHit;
function base(){s=fresh();Object.assign(s.f,{crab1:1,looked:1,tideSeen:1,zinovii:1});s.mst=s.mst||{};s.tabs.hero=1;s.floors.work=1;s.b.hearth=1;s.eq.weapon='oar';s.h.lvl=4;s.h.hp=maxHP();s.dlg=[];NOGAP=0;s.tab='home';s.tutSeen={foeAP:1};s.tutPending=[];tacticalProgress();s.h.stances=s.h.stances||{}}
const give=(...ids)=>{const a=artiW();for(const id of ids){if(id==='resolve'||id==='unbreak')a.stone=id;else if(id==='heart')a.heart=1;else s.odd[ARTI[id].od]=1}};
const mounts=n=>{const a=artiW();a.mounts={};for(let i=0;i<n;i++)a.mounts['t'+i]=1};
function arena(units,hx=1,hy=3,ar='pools',eq=[]){ENC.p486x={a:ar,h:[hx,hy],e:[['crab',9,1]]};artiW().eq=eq.slice();startFight('p486x','T:test:1');const c=s.cb;c.u=units;c.hx=hx;c.hy=hy;c.sel=0;c.lesson='';c.notes=[];foePlanAll(c);return c}
const leg=(t,x,y,o={})=>Object.assign(mkUnit(t,x,y,1),o);
const one485=(t,x,y,o={})=>{const u=mkUnit(t,x,y,1);foeInit(u,'T:test:1');return Object.assign(u,o)};
const playNov=()=>{s.play=(s.play||0)+1000;s.lastNov=0;s.novLast='';s.lastAct=Date.now()};

/* 1. Закрито від початку; порятунок Зиновія нічого не відкриває */
{base();A(!artiOpen()&&artiCap()===0,'система закрита');artiTick();A(!arti().q.r1on,'одного порятунку Зиновія мало');
  give('claw');artiEquip('claw');A(!artiSane().length,'без кріплення нічого не спорядиш');
  s.tab='hero';A(!/Артефакти/.test(rHero()),'вкладки «Артефакти» ще немає');
  const snap=JSON.stringify(s);questsHTML();rHero();A(JSON.stringify(s)===snap,'рендер не змінює стан')}

/* 2. Р1 «Сила всередині»: після слідів — знак у світі, тема в розмові, скринька, кріплення, урок */
{base();s.f.rats=1;s.f.tracks=1;playNov();s.raid=1;artiTick();A(!arti().q.r1on,'під час облоги — ні');s.raid=0;s.dlg=[{k:'x'}];artiTick();A(!arti().q.r1on,'поки відкрито діалог — ні');s.dlg=[];
  artiTick();A(arti().q.r1on&&s.lastNov===s.play,'після слідів — знак у світі через паузу відкриттів');
  const topics=zinoviiConversationTopics().map(t=>t.id);A(topics.filter(t=>t.startsWith('arti')).length===1&&topics.includes('arti1'),'у розмові — одна нова тема');
  A(!artiChestReady()&&!LOCAL_ZONES.hold.objects.bosunChest.ready(),'скриньки ще не видно до розмови');
  s.tab='home';act('zinoviiTalk');act('zinoviiAsk','arti1');A(arti().q.talk&&artiChestReady(),'розмова → скринька в трюмі');s.dlg=[];
  playNov();artiTick();A(!arti().q.r2on,'наступний рубіж не стартує, поки цей не завершено');
  artiChestOpen();s.dlg=[];A(arti().stone==='resolve'&&!artiOpen()&&artiOwned().join()==='resolve','камінь знайдено, але без кріплення комірок ще немає');
  artiChestOpen();A(arti().stone==='resolve','друга спроба не дублює');
  s.tab='work';const rc=RC.find(r=>r.id==='artiMount');A(rcVisible(rc),'у майстерні — креслення кріплення');s.r.wood=100;s.r.scrap=100;act('craft','artiMount');s.dlg=[];
  A(artiOpen()&&artiCap()===1&&s.r.wood===96&&s.r.scrap===94,'кріплення: 4 плавника + 6 брухту, перша комірка');A((s.tutPending||[]).includes('artifacts'),'урок «Артефакти» — у черзі');
  A(!rcVisible(rc),'кріплення одне');s.tab='hero';s.ht='arti';A(/Артефакти: 0 з 1/.test(rHero())&&(rHero().match(/arti-cell lock/g)||[]).length===6,'панель: 1 комірка й 6 закритих');
  artiEquip('resolve');A(artiSane().join()==='resolve','споряджено в маяку');
  save();const raw=localStorage.getItem(KEY);load();A(arti().mounts.inner&&artiSane().join()==='resolve','reload: стан Р1 збережено')}

/* 3. Р2 «Спадщина вартового»: Оглядова + Р1; урок спершу; загадка; хибні кімнати без втрат; обойма */
{base();s.f.rats=1;s.f.tracks=1;give('resolve');artiW().mounts={inner:1};artiW().q={r1on:1,talk:1,found:1};s.floors.gallery=1;s.tutPending=['artifacts'];playNov();artiTick();
  A(!arti().q.r2on,'поки урок «Артефакти» не показано — Р2 чекає');s.tutPending=[];artiTick();A(arti().q.r2on,'після уроку — знак в оглядовій');
  s.tab='tower';A(/Оглянути раму далекогляда/.test(flPopHTML('gallery')),'дія в картці оглядової');act('artiRecord');s.dlg=[];A(arti().q.record&&s.odd.keeperWatch,'вахтовий запис — в архіві');
  A(/Пошукати схованку/.test(flPopHTML('hall'))&&/Пошукати схованку/.test(flPopHTML('work')),'пошук — у картках поверхів');
  const inv=JSON.stringify(s.inv),r0=JSON.stringify(s.r);act('artiSearch','hall');act('artiSearch','gallery');A(artiCap()===1&&JSON.stringify(s.inv)===inv&&JSON.stringify(s.r)===r0,'не те місце — без втрат');
  act('artiSearch','work');s.dlg=[];A(artiCap()===2&&arti().mounts.keeper,'майстерня: обойма, місткість 2');act('artiSearch','work');A(artiMounts()===2,'вдруге — нічого');
  A(!/Пошукати схованку/.test(flPopHTML('work')),'дії пошуку зникли')}

// Якщо перше вікно пропущене, обойма не втручається в підготовку облоги і не губиться після неї.
{base();s.f.tracks=1;artiW().mounts={inner:1};artiW().q={r1on:1,talk:1,found:1};s.floors.gallery=1;playNov();s.f.galleryAt=s.play-181;
  artiTick();A(!arti().q.r2on,'після перших трьох хвилин Р2 чекає облоги');
  s.f.siege1=1;artiTick();A(arti().q.r2on,'після облоги Р2 лишається доступним')}

/* 4. Р3 «Камінь серед хвиль»: після Р2 й освоєння захисної стійки; базовий герой; ізоляція; нагорода раз */
{base();s.f.rats=1;s.f.tracks=1;give('resolve');artiW().mounts={inner:1,keeper:1};artiW().q={r1on:1,talk:1,found:1,r2on:1,record:1,keeper:1};s.floors.gallery=1;playNov();artiTick();
  A(!arti().q.r3on,'стійку не освоєно — вправи ще немає');s.h.practice={guard:20};artiTick();A(arti().q.r3on,'освоєна стійка → знак');
  s.tab='home';act('zinoviiTalk');act('zinoviiAsk','arti3');s.dlg=[];A(arti().q.wall&&/Камінь серед хвиль/.test(zinoviiCardBody()),'тема «Про стіну» → вправа в «Знання»');
  // Базовий герой: рівень 1, стартові характеристики й весло, без талантів і спеціального спорядження; кістки — штатні (SEED).
  const f0=fresh();s.h.lvl=1;s.h.a=JSON.parse(JSON.stringify(f0.h.a));s.h.ft={};s.eq={...f0.eq,weapon:'oar'};s.inv.oar=1;
  A(!Object.keys(s.h.ft).length&&!s.eq.shield&&!s.eq.armor&&s.h.lvl===1,'герой без талантів, щита й броні');
  s.h.hp=Math.round(maxHP()*0.7);const pre=JSON.stringify([s.h.hp,s.h.xp,s.h.lvl,s.inv,s.r,s.kills,s.wm,s.h.stances,s.h.practice,s.will]);
  act('artiTrial');let c=s.cb;A(c&&c.drill&&c.drill.trial,'вправа стартувала');let g=0;
  while(s.cb&&g++<40){c=s.cb;act('c_guard');if(s.cb&&s.cb.drill&&s.cb.drill.ok)break}
  s.dlg=[];A(arti().heart===1&&!s.cb,'базовий герой у захисній стійці бере вправу ('+g+' ходів)');
  A(JSON.stringify([s.h.hp,s.h.xp,s.h.lvl,s.inv,s.r,s.kills,s.wm,s.h.stances,s.h.practice,s.will])===pre,'ізоляція: здоров’я, досвід, ресурси, облік, майстерність, стійки, воля — без змін');
  act('artiTrial');A(!s.cb,'вдруге вправа не починається');
  // поразка/вихід — нічого не дає й не забирає
  base();give('resolve');artiW().mounts={inner:1,keeper:1};artiW().q={r3on:1,wall:1};s.h.practice={guard:20};act('artiTrial');A(s.cb&&s.cb.drill.trial,'повтор після відкладення можливий');act('c_flee');s.dlg=[];A(!arti().heart&&!s.cb,'вихід — без нагороди')}

/* 5. Місткість і безпечні місця */
{base();give('resolve','claw','plume','heart','core');mounts(1);A(artiCap()===1,'1 кріплення');artiEquip('plume');A(!artiSane().length,'перо (2) в 1 не влазить');
  mounts(2);artiEquip('claw');artiEquip('resolve');artiEquip('plume');A(artiSane().join()==='claw,resolve'&&artiUsed()===2,'2 комірки: без перевищення');
  mounts(7);A(artiCap()===2,'етап I — не більше 2, скільки б кріплень');artiW().eq=['claw','resolve','plume','plume','zzz'];A(artiSane().join()==='claw,resolve','санітизація: дублі, незнайдене, понад місткість');
  Object.assign(s.f,{fordDone:1,ostap:1,schooner:1});s.floors.study=1;A(stageNo()===5&&artiCap()===7,'етап V — 7');mounts(9);A(artiCap()===7,'понад 7 — ні');
  artiW().eq=[];for(const id of ['core','heart','plume'])artiEquip(id);A(artiUsed()===7,'7 зайнято');artiEquip('resolve');A(artiUsed()===7&&!artiSane().includes('resolve'),'восьма комірка — ні');
  artiUnequip('heart');artiEquip('resolve');artiEquip('claw');A(artiUsed()===7,'заміна в маяку');
  const try1=(f,m)=>{artiW().eq=[];f();artiEquip('claw');const ok=artiSane().includes('claw');s.cb=null;s.raid=0;s.at='';s.localZone='';return ok};
  A(!try1(()=>{s.cb={u:[]}}),'у бою — ні');A(!try1(()=>{s.raid=1}),'під час загрози — ні');A(!try1(()=>{s.at='bay'}),'на чужій локації — ні');
  A(try1(()=>{s.at='village';s.fac=Object.assign(s.fac||{},{rot:20})}),'Причал із довірою ≥ 20 — так');A(!try1(()=>{s.at='village';s.fac.rot=10}),'Причал без довіри — ні');
  s.localProgress.deck={openHatch:1};s.f.deckSeen=1;s.tabs.shore=1;s.tab='shore';A(localContext('deck')&&!try1(()=>{s.localZone='deck'}),'на палубі «Мартина» — ні');s.tab='home';
  artiW().eq=['claw'];s.cb={u:[]};artiUnequip('claw');A(artiSane().includes('claw'),'зняти в бою — ні');s.cb=null}

/* 6. Камінь рішучості й незламності: межі, нульова втрата, порядок */
{base();give('resolve');mounts(1);let c=arena([leg('crab',8,3)],1,3,'pools',['resolve']);c.focus=10;A(heroFocusLoss(c,6)===3&&c.focus===7,'−6 → −3');heroFocusLoss(c,8);A(c.focus===2,'−8 → −5');
  c.focus=2;heroFocusLoss(c,6);A(c.focus===0,'фактична — не більша за наявний фокус');heroFocusLoss(c,3);A(c.focus===0,'мінімум 0');
  c.focus=10;focusAdd(c,-5);A(c.focus===5,'власні й загальні зміни фокусу — без зменшення');
  base();give('unbreak');mounts(1);c=arena([leg('crab',8,3)],1,3,'pools',['unbreak']);c.focus=0;heroFocusLoss(c,6);A(c.arti.unb===1,'нульова фактична втрата заряд не витрачає');
  c.focus=10;heroFocusLoss(c,4);A(c.focus===10&&c.arti.unb===1,'−4−5 ≤ 0: не витрачає');heroFocusLoss(c,8);A(c.focus===10&&c.arti.unb===0,'перша справжня втрата — анульована');heroFocusLoss(c,8);A(c.focus===7,'далі — −5');
  // через справжній удар: стрибок вовка (legacy charge) з каменем рішучості
  base();give('resolve');mounts(1);c=arena([leg('wolf',2,3,{step:0})],1,3,'pools',['resolve']);c.focus=12;const k=EN.wolf.p.findIndex(p=>p[0]==='charge');
  if(k>=0){c.u[0].step=k;c.u[0].ai=0;s.h.hp=999;dodgeHit=()=>false;Math.random=()=>0.01;enemyAct(c,c.u[0]);Math.random=RND0;dodgeHit=DH0;A(c.focus===9,'стрибок: −6 → −3 через камінь ('+c.focus+')')}
  base();c=arena([leg('crab',8,3)],1,3,'pools',[]);give('resolve');c.focus=10;heroFocusLoss(c,6);A(c.focus===4,'не споряджено — не діє')}

/* 7. Клешня: контроль legacy/ai1, промах, ухилення, повторна атака, гарантія, інші захисти не витрачаються */
{const clawFight=(units,o={})=>{base();give('claw');mounts(1);const c=arena(units,1,3,o.ar||'pools',['claw']);s.h.hp=999;return c};
  let c=clawFight([leg('hound',2,3)]);const pg=EN.hound.p.findIndex(p=>['hit','cold'].includes(p[0]));const hv=foeDamage(c,c.u[0],EN.hound.p[pg][1],false,true);
  // часткове поглинання стійкою: удар усе одно поранив би — хватку приймає клешня; стійку й здоров’я не витрачено
  c.u[0].step=Math.max(0,pg);c.guard=c.guard0=hv-1;
  const hp=s.h.hp;dodgeHit=()=>false;Math.random=()=>0.01;enemyAct(c,c.u[0]);Math.random=RND0;dodgeHit=DH0;
  A(s.h.hp===hp&&!gripU(c)&&c.arti.claw===0&&c.guard===hv-1,'хватка пса (часткове поглинання): ні шкоди, ні хватки; стійку не витрачено');
  // повне поглинання стійкою: хватки не було б і без клешні — заряд цілий, стійка робить свою роботу
  c=clawFight([leg('hound',2,3)]);c.u[0].step=Math.max(0,pg);c.guard=c.guard0=hv;dodgeHit=()=>false;Math.random=()=>0.01;enemyAct(c,c.u[0]);Math.random=RND0;dodgeHit=DH0;
  A(c.arti.claw===1&&!gripU(c)&&c.guard===0&&s.h.hp===hp,'хватка пса (повне поглинання): заряд цілий, стійка поглинула');
  // те саме без артефакта — контрольний порядок: повне поглинання хватки не дає
  base();c=arena([leg('hound',2,3)],1,3,'pools',[]);s.h.hp=999;c.u[0].step=Math.max(0,pg);c.guard=c.guard0=hv;dodgeHit=()=>false;Math.random=()=>0.01;enemyAct(c,c.u[0]);Math.random=RND0;dodgeHit=DH0;
  A(!gripU(c),'без клешні: повне поглинання — без хватки (базове правило не змінено)');
  c=clawFight([leg('hound',2,3)]);c.u[0].step=Math.max(0,pg);c.guard=0;dodgeHit=()=>false;Math.random=()=>0.01;enemyAct(c,c.u[0]);Math.random=RND0;dodgeHit=DH0;A(c.arti.claw===0&&!gripU(c),'без стійки — клешня приймає першу хватку');
  c.guard=0;c.u[0].step=Math.max(0,pg);dodgeHit=()=>false;Math.random=()=>0.01;enemyAct(c,c.u[0]);Math.random=RND0;dodgeHit=DH0;A(gripU(c),'друга атака — звичайна');
  c=clawFight([leg('hound',2,3)]);c.u[0].step=Math.max(0,pg);Math.random=()=>0.999;enemyAct(c,c.u[0]);Math.random=RND0;A(c.arti.claw===1,'промах — заряд цілий');
  c.dodges=1;c.u[0].step=Math.max(0,pg);Math.random=()=>0.01;enemyAct(c,c.u[0]);Math.random=RND0;A(c.arti.claw===1,'ухилення стійкою — заряд цілий');
  c=clawFight([leg('hound',2,3)]);c.u[0].step=Math.max(0,pg);c.u[0].focus=20;c.u[0].focusMax=20;dodgeHit=()=>false;Math.random=()=>0.999;enemyAct(c,c.u[0]);Math.random=RND0;dodgeHit=DH0;A(c.arti.claw===0&&!gripU(c),'гарантоване влучання фокусом клешню не обходить');
  // уже схоплений — контроль не застосувався б: клешня не витрачається
  c=clawFight([leg('hound',2,3),leg('hound',2,4)]);c.grip=1;c.u[0].step=Math.max(0,pg);const h2=s.h.hp;dodgeHit=()=>false;Math.random=()=>0.01;enemyAct(c,c.u[0]);Math.random=RND0;dodgeHit=DH0;A(c.arti.claw===1&&s.h.hp<h2,'контроль уже діє — звичайна шкода, заряд цілий');
  // звичайний удар краба — не контроль
  c=clawFight([one485('crab',2,3)]);dodgeHit=()=>false;Math.random=()=>0.01;act('c_end');Math.random=RND0;dodgeHit=DH0;A(s.cb.arti.claw===1,'звичайний удар — заряд цілий');
  // ai1: захоплення довгоклешневого, сітка, обвиття
  c=clawFight([one485('crabLong',2,3)]);A(c.u[0].int0.a==='grab','намір: захоплення');const h3=s.h.hp;dodgeHit=()=>false;Math.random=()=>0.01;act('c_end');Math.random=RND0;dodgeHit=DH0;A(!gripU(s.cb)&&s.cb.arti.claw===0&&s.h.hp===h3,'ai1 захоплення — прийнято клешнею');
  c=clawFight([one485('drownedNet',4,3)],{ar:'shore'});const h4=s.h.hp;dodgeHit=()=>false;Math.random=()=>0.01;act('c_end');Math.random=RND0;dodgeHit=DH0;A(!s.cb.heroNet&&s.cb.arti.claw===0,'сітка — прийнята клешнею');
  c=clawFight([one485('drowned',2,3,{cdAt:{throat:99}})],{ar:'shore'});c.u[0].int0=null;foePlanAll(c);A(c.u[0].int0.a==='wrap','намір: обвиття');dodgeHit=()=>false;Math.random=()=>0.01;act('c_end');Math.random=RND0;dodgeHit=DH0;A(!s.cb.wrap&&s.cb.arti.claw===0,'обвиття — прийняте клешнею');
  // гарпун (legacy, примусове переміщення)
  // ai1: повне поглинання стійкою — ні захоплення, ні обвиття навіть без клешні, тож заряд цілий; часткове — клешня
  for(const [t0,ar,a0,ex] of [['crabLong','pools','grab',{}],['drowned','shore','wrap',{cdAt:{throat:99}}]]){
    for(const full of [1,0]){c=clawFight([one485(t0,2,3,JSON.parse(JSON.stringify(ex)))],{ar});c.u[0].int0=null;foePlanAll(c);A(c.u[0].int0.a===a0,'намір: '+a0);
      const dv=foeDamage(c,c.u[0],foeAct(c.u[0],a0).dmg,false,true);c.guard=c.guard0=full?dv+5:dv-1;const g0=c.guard,h0=s.h.hp;
      dodgeHit=()=>false;Math.random=()=>0.01;act('c_end');Math.random=RND0;dodgeHit=DH0;const cc=s.cb,ctlOn=a0==='grab'?!!gripU(cc):!!cc.wrap;
      if(full)A(cc.arti.claw===1&&!ctlOn&&s.h.hp===h0,'ai1 '+a0+', повне поглинання: заряд цілий, контролю немає');
      else A(cc.arti.claw===0&&!ctlOn&&s.h.hp===h0,'ai1 '+a0+', часткове поглинання: клешня приймає, без шкоди й контролю')}}
  // legacy обвиття накладається за самого влучання (і при повному поглинанні) — тож і клешня спрацьовує за влучання
  {const kw=EN.drowned.p.findIndex(p=>p[0]==='wrap');c=clawFight([leg('drowned',2,3)],{ar:'shore'});c.u[0].step=kw;c.guard=c.guard0=50;dodgeHit=()=>false;Math.random=()=>0.01;enemyAct(c,c.u[0]);Math.random=RND0;dodgeHit=DH0;
    A(c.arti.claw===0&&!c.wrap&&c.guard===50,'legacy обвиття при повному поглинанні: клешня приймає (контроль був би)');
    base();c=arena([leg('drowned',2,3)],1,3,'shore',[]);s.h.hp=999;c.u[0].step=kw;c.guard=c.guard0=50;dodgeHit=()=>false;Math.random=()=>0.01;enemyAct(c,c.u[0]);Math.random=RND0;dodgeHit=DH0;
    A(c.wrap===1,'без клешні legacy обвиття при повному поглинанні накладається (базове правило не змінено)')}
  // гарпун (legacy, примусове переміщення): посадка існує ДО атаки — клешня скасовує і підтягування, і шкоду
  c=clawFight([leg('harpooner',4,3,{step:0})],{ar:'pools'});A(!!hookLanding(c,c.u[0])&&rangedAt(c,4,3,EN.harpooner.p[0][3]||3),'до атаки: гарпун дістає й має куди тягнути');
  {const hx=c.hx,hy=c.hy,h5=s.h.hp;dodgeHit=()=>false;enemyAct(c,c.u[0]);dodgeHit=DH0;
    A(c.hx===hx&&c.hy===hy&&s.h.hp===h5&&c.arti.claw===0,'гарпун, що тягне: ні переміщення, ні шкоди, заряд витрачено')}
  // гарпун без місця для посадки — контролю немає: заряд цілий, удар звичайний
  c=clawFight([leg('harpooner',4,3,{step:0}),leg('crab',3,3,{step:0})],{ar:'pools'});A(!hookLanding(c,c.u[0])&&rangedAt(c,4,3,EN.harpooner.p[0][3]||3),'до атаки: гарпун дістає, але посадку зайнято');
  {const hx=c.hx,hy=c.hy,h6=s.h.hp;dodgeHit=()=>false;enemyAct(c,c.u[0]);dodgeHit=DH0;
    A(c.hx===hx&&c.hy===hy&&s.h.hp<h6&&c.arti.claw===1,'гарпун без посадки: звичайна шкода, заряд цілий')}
  // не споряджена — не діє
  base();give('claw');mounts(1);c=arena([leg('hound',2,3)],1,3,'pools',[]);c.u[0].step=Math.max(0,pg);s.h.hp=999;dodgeHit=()=>false;Math.random=()=>0.01;enemyAct(c,c.u[0]);Math.random=RND0;dodgeHit=DH0;A(gripU(c),'клешня в колекції, але не споряджена — не діє')}

/* 8. Сиве перо: ухилення стійкою й природне; промах/дим — ні; раз за фазу; разом із рангом 3 — до +2 ОД */
{base();give('plume');mounts(2);let c=arena([one485('crab',2,3),one485('crab',2,4)],1,3,'pools',['plume']);s.h.hp=999;c.dodges=2;c.dodgeRank=0;const ap0=maxAP();
  Math.random=()=>0.01;act('c_end');Math.random=RND0;c=s.cb;A(c.ap===ap0+1,'перше ухилення стійкою — +1 ОД наступного ходу ('+c.ap+'/'+ap0+')');
  c.dodges=2;c.dodgeRank=3;Math.random=()=>0.01;act('c_end');Math.random=RND0;c=s.cb;A(c.ap===ap0+2,'з майстерною стійкою — +2 ('+c.ap+')');
  // природне ухилення: кидок між шансом без ухилення й з ним
  base();give('plume');mounts(2);s.h.a.dex=10;c=arena([leg('crab',2,3,{step:0})],1,3,'pools',['plume']);c.ePh=1;s.h.hp=999;const u=c.u[0],T=EN.crab;
  const k0=T.p.findIndex(p=>p[0]==='hit');u.step=Math.max(0,k0);const ch=clamp(85-naturalDodge()-eqv('dodge'),5,95);
  Math.random=()=>(ch+1)/100;legacyDo(c,u,'hit',3,'Удар','');Math.random=RND0;A(c.artiAP===1,'природне ухилення ('+ch+'..85) — перо спрацювало');
  c.arti.ph={};c.artiAP=0;Math.random=()=>0.97;legacyDo(c,u,'hit',3,'Удар','');Math.random=RND0;A(!c.artiAP,'звичайний промах — ні');
  c.arti.ph={};c.ePh=0;c.dodges=1;dodgeHit(c,false);A(!c.artiAP,'не у фазі ворогів — ні');
  // постріл після прицілювання: шанс із ухиленням і без нього — з одного знімка (прицілювання враховано в обох)
  const shot=(plume,r)=>{base();give('plume');mounts(2);s.h.a.dex=10;const c=arena([leg('smuggler',4,3,{step:0})],1,3,'pools',plume?['plume']:[]);c.ePh=1;s.h.hp=999;c.smoke=0;c.hidden=0;
    const u=c.u[0];u.focus=0;u.aimed=1;const nd=naturalDodge();let calls=0;Math.random=()=>{calls++;return r(nd)/100};const hp=s.h.hp;
    legacyDo(c,u,'shoot',12,'Мушкет',5);Math.random=RND0;return {ap:c.artiAP||0,hit:s.h.hp<hp,calls,nd,aimed:u.aimed}};
  {const d0=shot(1,nd=>90-nd+1);A(d0.nd>0,'ненульове природне ухилення ('+d0.nd+')');
    A(d0.ap===1&&!d0.hit&&!d0.aimed,'прицільний постріл: природне ухилення (кидок між '+(90-d0.nd)+' і 90) — перо спрацювало');
    const d1=shot(0,nd=>90-nd+1);A(d1.calls===d0.calls&&!d1.hit,'перо не змінює кидків і результату ('+d1.calls+'/'+d0.calls+')');
    const h0=shot(1,nd=>90-nd-1),h1=shot(0,nd=>90-nd-1);A(h0.hit&&h1.hit&&!h0.ap&&h0.calls===h1.calls,'межа влучання та сама: 90 − ухилення, кидків стільки ж');
    const m0=shot(1,()=>91);A(!m0.ap&&!m0.hit,'прицільний, але звичайний промах (вище 90) — ні');
    base();give('plume');mounts(2);s.h.a.dex=10;const c=arena([leg('smuggler',4,3,{step:0})],1,3,'pools',['plume']);c.ePh=1;s.h.hp=999;c.smoke=1;const u=c.u[0];u.focus=0;u.aimed=1;
    Math.random=()=>(90-naturalDodge()+1)/100;legacyDo(c,u,'shoot',12,'Мушкет',5);Math.random=RND0;A(!c.artiAP,'крізь дим — ні')}}

/* 9. Кам’яне серце: повне поглинання саме стійкою, раз за фазу; часткове й щит без стійки — ні */
{base();give('heart');mounts(2);let c=arena([leg('crab',2,3)],1,3,'pools',['heart']);c.focus=0;c.ePh=1;const u=c.u[0];const {hurtHero}=foeKit(c,u,'hit','Удар');
  c.guard=c.guard0=10;hurtHero(4,false,true);A(c.focus===5,'повне поглинання — +5');hurtHero(4,false,true);A(c.focus===5,'раз за фазу');
  c.arti.ph={};c.guard=c.guard0=2;hurtHero(6,false,true);A(c.focus===5,'часткове — ні');
  c.arti.ph={};c.guard=0;c.cover=9;s.eq.shield='wshield';s.inv.wshield=1;hurtHero(4,false,true);A(c.focus===5,'щит без стійки — ні')}

/* 10. Холодна грудка Мли: на I не спорядити (3 > 2), тест архітектури — з тестовою місткістю */
{base();give('core');mounts(2);artiEquip('core');A(!artiSane().length&&/Потрібно 3 комірки/.test(artiEquipWhy('core')),'на I не спорядити, з поясненням');
  Object.assign(s.f,{fordDone:1});mounts(3);A(artiCap()===3,'етап II: 3');artiEquip('core');A(artiSane().join()==='core','спорядження з місткістю 3');
  let c=arena([one485('crab',3,3),one485('crab',8,3)],1,3,'pools',['core']);const t=c.u[0];t.focus=8;c.focus=heroFocusMax()-5;c.sel=0;
  act('c_core');A(t.focus===3&&c.focus===heroFocusMax()&&c.ap===maxAP()-1,'перенос min(10, фокус цілі, вільне) = 5');
  act('c_core');A(t.focus===3,'перезарядка');A(/Перезарядка/.test(artiCoreWhy(c,t)),'пояснення перезарядки');
  c.arti.coreR=0;c.focus=0;t.focus=0;act('c_core');A(c.ap===maxAP()-1,'нуль фокусу в цілі — дія недоступна, ОД не витрачено');
  c.sel=1;c.u[1].focus=10;A(/до 3 клітинок/.test(artiCoreWhy(c,c.u[1])),'далі 3 клітинок — ні');
  c.u[1].x=4;c.u[1].y=3;c.u[1].hid=1;A(artiCoreWhy(c,c.u[1]),'схованого — ні');c.u[1].hid=0;
  c.round=(c.round||0);const w=willNow();c.sel=1;act('c_core');A(c.u[1].focus===0&&willNow()===w,'не витрачає волю й не створює фокус ('+c.focus+')')}

/* 11. Прогноз не змінює стан, кістки й заряди; клешня робить удар із контролем умовним */
{base();give('claw','resolve');mounts(2);const c=arena([one485('crabLong',3,3),one485('crab',2,4)],1,3,'pools',['claw','resolve']);
  let calls=0;Math.random=()=>{calls++;return RND0()};const before=JSON.stringify(c.arti);foeSimC.delete(c);const r=foeSim(c);cbForecast(c);Math.random=RND0;
  A(!calls&&JSON.stringify(c.arti)===before,'прогноз без кісток і без зміни зарядів');
  const g=r.get(c.u[0]).hits.find(h=>h.k==='grab');A(g&&!g.sure&&g.claw,'удар із захопленням — умовний (клешня)')}

/* 11a. Кілька контрольних атак: перша може схибити — тоді клешня візьме наступну, тож умовні всі; підсумок прогнозу */
{const two=(eq,o={})=>{base();give('claw');mounts(1);const c=arena([one485('crabLong',2,3),one485('crabLong',1,4)],1,3,'pools',eq);s.h.hp=999;
    for(const u of c.u){u.int0=null}foePlanAll(c);c.u[1].focus=c.u[1].focusMax=30;if(o.pre)o.pre(c);foeSimC.delete(c);return c};
  const grabs=c=>{const r=foeSim(c);return c.u.map(u=>r.get(u).hits.find(h=>h.k==='grab'))};
  let c=two([]);let [g0,g1]=grabs(c);A(g0&&g1&&c.u.every(u=>u.int0.a==='grab'),'обидва краби готують захоплення');
  A(g1.sure&&!g1.claw,'без клешні друге захоплення гарантоване (повний фокус)');const plain=cbForecast(c);
  c=two(['claw']);[g0,g1]=grabs(c);A(!g0.sure&&g0.claw&&!g1.sure&&g1.claw,'з клешнею умовні обидва: перше може схибити, і клешня візьме друге');
  const withClaw=cbForecast(c);A(withClaw.certain<plain.certain&&withClaw.certain+withClaw.possible===plain.certain+plain.possible,'підсумок: гарантована шкода не включає удар, який може взяти клешня ('+withClaw.certain+' < '+plain.certain+'), максимум той самий');
  // захист у прогнозі не робить удар «гарантовано поглинутим»: обережна нижня межа (рев'ю 6276125752)
  c=two(['claw'],{pre:c=>{c.guard=c.guard0=200}});[g0,g1]=grabs(c);A(g0.claw&&g1.claw&&!g1.sure,'велика стійка — захоплення все одно умовні (без ризикованої оцінки поглинання)');
  // одноразове прикриття щитом: малий удар його витрачає, наступне гарантоване захоплення завдає шкоди — клешня може взяти його
  base();give('claw');mounts(1);s.eq.weapon='club';s.inv.club=1;s.eq.shield='wshield';s.inv.wshield=1;c=arena([one485('crab',2,4),one485('crabLong',2,3)],1,3,'pools',['claw']);s.h.hp=999;
  for(const u of c.u)u.int0=null;foePlanAll(c);c.u[1].focus=c.u[1].focusMax=30;
  // прикриття набагато більше за всі удари: «загальний запас» сказав би «поглине все», але прикриття одноразове — його з’їсть перший малий удар
  c.cover=50;foeSimC.delete(c);
  {const r=foeSim(c),gb=r.get(c.u[1]).hits.find(h=>h.k==='grab');A(c.u[0].int0.a==='a'&&c.u[1].int0.a==='grab'&&shieldOn()&&gb&&gb.claw&&!gb.sure,'прикриття щитом + малий удар перед захопленням — захоплення умовне');
  // реальний бій підтверджує: малий удар з’їдає прикриття цілком, захоплення далі ранить — і клешня його приймає
  {const {hurtHero}=foeKit(c,c.u[0],'hit','Удар');c.ePh=1;const h0=s.h.hp;hurtHero(foeAct(c.u[0],'a').dmg,false,true);A(c.cover===0&&s.h.hp===h0,'малий удар повністю прийнято прикриттям, прикриття вичерпано');
    const k2=foeKit(c,c.u[1],'hit','Захоплення');dodgeHit=()=>false;Math.random=()=>0.01;k2.strike(foeAct(c.u[1],'grab').dmg,false,'grab');Math.random=RND0;dodgeHit=DH0;
    A(c.arti.claw===0&&k2.res().clawed&&!gripU(c),'наступне захоплення ранило б — клешня справді його приймає')}}
  // хватка вже тримає (індекс 0) — захоплення не накладе контролю
  c=two(['claw'],{pre:c=>{c.grip=0}});[g0,g1]=grabs(c);A(!g0.claw&&g1.claw,'хватку тримає ворог № 0: його власне захоплення — без клешні; другий діє пізніше, а тримач міг відійти — умовне');
  c=two(['claw'],{pre:c=>{c.grip=1}});[g0,g1]=grabs(c);A(!g0.claw&&!g1.claw,'хватку тримає ворог, що діє пізніше (№ 1), — контролю не буде, клешні немає');
  c=two(['claw'],{pre:c=>{c.grip=1;c.u[1].burn=2;c.u[1].hp=3}});[g0,g1]=grabs(c);A(g0.claw,'тримач згорить до своєї черги — хватку не вважаємо чинною');
  // обвиття з попереднього ходу endTurn знімає — прогноз його не враховує
  base();give('claw');mounts(1);c=arena([one485('drowned',2,3,{cdAt:{throat:99}})],1,3,'shore',['claw']);c.u[0].int0=null;foePlanAll(c);c.wrap=1;foeSimC.delete(c);
  {const w=foeSim(c).get(c.u[0]).hits.find(h=>h.k==='wrap');A(c.u[0].int0.a==='wrap'&&w&&w.claw&&!w.sure,'обвиття з минулого ходу не скасовує умовності')}
  // гарпун: тягне — умовний; посадку зайнято — не контроль
  base();give('claw');mounts(1);c=arena([one485('harpooner',4,3)],1,3,'pools',['claw']);foeSimC.delete(c);
  {const hk=foeSim(c).get(c.u[0]).hits.find(h=>h.k==='hook');A(hk&&hk.pull&&hk.claw&&!hk.sure,'гарпун, що тягне — умовний')}
  base();give('claw');mounts(1);c=arena([one485('harpooner',4,3,{snare:2}),leg('crab',3,3,{step:0})],1,3,'pools',['claw']);foeSimC.delete(c);
  {const r=foeSim(c).get(c.u[0]),hk=r.hits.find(h=>h.k==='hook');A(!hookLanding(c,c.u[0])&&!r.plan.steps.some(x=>x.t==='mv')&&hk&&!hk.pull&&!hk.claw,'гарпун без посадки (стоїть на місці, посадку зайнято) — клешні немає')}
  // legacy: гарантована перша хватка пса й гарпун, що тягне, — у кінцевому cbForecast без клешні гарантовані, з клешнею умовні
  const legF=(eq,units,pre)=>{base();give('claw');mounts(1);const c=arena(units,1,3,'pools',eq);s.h.hp=999;if(pre)pre(c);foeSimC.delete(c);return cbForecast(c)};
  {const pg=EN.hound.p.findIndex(p=>['hit','cold'].includes(p[0])),mk=()=>[leg('hound',2,3,{step:pg,focus:30,focusMax:30})];
    const p0=legF([],mk()),p1=legF(['claw'],mk());A(p0.certain>0&&p1.certain===0&&p1.possible===p0.certain,'legacy хватка: без клешні гарантовано '+p0.certain+', з клешнею — умовно ('+p1.certain+'/'+p1.possible+')');
    const h0=legF([],[leg('harpooner',4,3,{step:0})]),h1=legF(['claw'],[leg('harpooner',4,3,{step:0})]);A(h0.certain>0&&h1.certain===0&&h1.possible===h0.certain,'legacy гарпун, що тягне: умовний з клешнею ('+h0.certain+' → '+h1.certain+')');
    const n0=legF(['claw'],[leg('harpooner',4,3,{step:0}),leg('crab',3,3,{step:0})]);A(n0.certain>0,'legacy гарпун без посадки — гарантований і з клешнею');
    const w=EN.drowned.p.findIndex(p=>p[0]==='wrap'),wr=legF(['claw'],[leg('drowned',2,3,{step:w,focus:30,focusMax:30})],c=>{c.wrap=1});A(wr.certain===0&&wr.possible>0,'legacy обвиття (навіть із c.wrap минулого ходу) — умовне');
    // хватку вже тримає інший пес, що діє пізніше — новий контроль неможливий, удар гарантований
    const held=legF(['claw'],[leg('hound',2,3,{step:pg,focus:30,focusMax:30}),leg('hound',1,4,{step:pg})],c=>{c.grip=1});A(held.certain>0,'хватка вже діє (тримач діє пізніше) — legacy удар гарантований');
    // змішана група: legacy пес першим, за ним ai1 захоплення з повним фокусом — обидва умовні
    base();give('claw');mounts(1);let cm=arena([leg('hound',2,3,{step:pg,focus:30,focusMax:30}),one485('crabLong',1,4)],1,3,'pools',['claw']);s.h.hp=999;cm.u[1].int0=null;foePlanAll(cm);cm.u[1].focus=cm.u[1].focusMax=30;foeSimC.delete(cm);
    const gm=foeSim(cm).get(cm.u[1]).hits.find(h=>h.k==='grab'),fm=cbForecast(cm);
    artiW().eq=[];cm.arti.eq=[];foeSimC.delete(cm);const fm0=cbForecast(cm);
    A(gm&&gm.claw&&!gm.sure&&fm.certain<fm0.certain&&fm.certain+fm.possible===fm0.certain+fm0.possible,'змішана група: legacy + ai1 — контроль умовний, гарантована шкода нижча ('+fm.certain+' < '+fm0.certain+'), максимум той самий')}
  // прогноз нічого не змінює
  c=two(['claw']);const snap=JSON.stringify(c);let calls=0;Math.random=()=>{calls++;return RND0()};foeSim(c);cbForecast(c);Math.random=RND0;A(!calls&&JSON.stringify(c)===snap,'прогноз кількох атак — без кісток і змін стану')}

/* 12. Заряди: reload зберігає поточні, новий бій скидає; без спорядження — нуль ефектів */
{base();give('unbreak','claw');mounts(2);let c=arena([leg('crab',8,3)],1,3,'pools',['unbreak','claw']);c.arti.unb=0;c.arti.claw=0;save();load();
  A(s.cb&&s.cb.arti.unb===0&&s.cb.arti.claw===0,'reload посеред бою — заряди ті самі');s.cb=null;c=arena([leg('crab',8,3)],1,3,'pools',['unbreak','claw']);A(c.arti.unb===1&&c.arti.claw===1,'новий бій — заряди відновлено');
  artiW().eq=['claw'];s.cb=null;c=arena([leg('crab',8,3)],1,3,'pools',['claw']);artiW().eq=[];A(artiOn(c,'claw'),'знімок на старті: зміна поза боєм не впливає на поточний бій')}

/* 13. Трансформація: обидва порядки, споряджений і ні, рівно раз, атомарно */
for(const order of ['stone-first','fragment-first'])for(const equipped of [0,1]){base();s.tab='work';mounts(1);
  if(order==='fragment-first'){giveI(SHELL_FRAGMENT);give('resolve')}else{give('resolve');giveI(SHELL_FRAGMENT)}if(equipped)artiW().eq=['resolve'];
  A(artiFuseReady()&&/Вставити камінь/.test(rWorkList()),'майстерня пропонує ('+order+')');act('artiFuseAsk');A(s.dlg[0]&&s.dlg[0].btns.some(b=>b[1]==='artiFuse'),'підтвердження');
  act('artiFuse');s.dlg=[];A(arti().stone==='unbreak'&&!has(SHELL_FRAGMENT)&&artiOwned().join()==='unbreak','камінь замінено, фрагмент витрачено ('+order+')');
  A(equipped?artiSane().join()==='unbreak'&&artiUsed()===1:!artiSane().length,'споряджений лишається спорядженим, місткість та сама');
  giveI(SHELL_FRAGMENT);A(!artiFuseReady(),'вдруге — ні (немає каменя рішучості)');act('artiFuse');A(arti().stone==='unbreak'&&has(SHELL_FRAGMENT),'без дублів');
  A((s.mom||[]).some(m=>m.ref==='arti:unbreak'),'літопис')}

/* 13a. Підтвердження трансформації: лише як відповідь на власний діалог, у майстерні; скасування, повтор і чужий контекст — без змін */
{const prep=()=>{base();s.tab='work';mounts(1);give('resolve');giveI(SHELL_FRAGMENT);artiW().eq=['resolve']};
  const same=()=>arti().stone==='resolve'&&has(SHELL_FRAGMENT)&&!(arti().q||{}).fused;
  prep();act('artiFuse');A(same()&&!s.dlg.length,'без діалогу підтвердження — нічого');
  prep();act('artiFuseAsk');A(s.dlg[0]&&s.dlg[0].id==='artiFuseConfirm','діалог підтвердження');act('dlgok');act('artiFuse');A(same()&&!s.dlg.length,'«Не зараз», потім пряма дія — нічого');
  prep();dlg({k:'info',title:'Чуже',body:'',btns:[['Вставити','artiFuse','yes']]});act('artiFuse');A(same(),'чужий діалог із тією ж кнопкою — нічого');s.dlg=[];
  prep();act('artiFuseAsk');s.dlg.unshift({k:'info',title:'Інше'});act('artiFuse');A(same()&&s.dlg.length===2,'підтвердження не нагорі (інший діалог перед ним) — нічого');s.dlg=[];
  prep();act('artiFuseAsk');s.tab='home';act('artiFuse');A(same()&&!s.dlg.length,'пішов з майстерні — нічого, підтвердження закрито');
  prep();act('artiFuseAsk');s.cb={u:[]};artiFuse();s.cb=null;A(same()&&!s.dlg.length,'бій почався — нічого');
  prep();act('artiFuseAsk');s.raid=1;artiFuse();s.raid=0;A(same(),'загроза — нічого');
  prep();act('artiFuseAsk');act('artiFuse');A(arti().stone==='unbreak'&&!has(SHELL_FRAGMENT)&&!s.dlg.some(d=>d.id==='artiFuseConfirm'),'штатно: підтвердив у майстерні — камінь незламності');s.dlg=[];
  giveI(SHELL_FRAGMENT);act('artiFuse');act('artiFuseAsk');act('artiFuse');A(arti().stone==='unbreak'&&has(SHELL_FRAGMENT)&&!s.dlg.length,'повтор — нічого (немає каменя рішучості), діалог не відкрився')}

/* 14. Трофеї, здобуті до відкриття, з’являються в колекції; швидкий бій попереджає */
{base();s.odd.oldClaw=1;s.odd.rarePlume=1;A(!artiOpen(),'до відкриття — лише трофеї на полиці');mounts(1);A(artiOwned().join()==='claw,plume','після відкриття — у колекції, без копій');
  artiEquip('claw');A(/Артефакти у швидкому бою не діють/.test(artiQuickNote()),'попередження про швидкий бій')
  // опис доручення не обіцяє більше, ніж є: на I — не більше двох комірок, серце не обов’язково споряджене
  base();mounts(2);artiW().mounts={inner:1,keeper:1};artiW().heart=1;artiW().stone='unbreak';const qd=artiQuests()[0].d();
  A(!/Три|три обереги|тримаються на тобі|рішучості/.test(qd),'опис доручення без зайвих обіцянок ('+qd+')');
  artiW().heart=0;A(!/два обереги|рішучості/.test(artiQuests()[0].d()),'обойма: без «двох оберегів»');artiW().mounts={inner:1};A(!/рішучості|носиш/.test(artiQuests()[0].d()),'кріплення: без назви каменя, що вже міг змінитися')}

console.log('fails',fails);
`);
