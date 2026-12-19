/* P4.7.6 (#199): припливний грот — вхід, вода, світло, знахідки, напис, особливий улов і юшка з печерної риби.
   Детерміновано: фази — справжній цикл (s.tideEpoch), випадковість — підмінений Math.random лише там, де потрібен кидок. */
require('../harness.js')(String.raw`
(()=>{
let fails=0;const A=(ok,m)=>{if(!ok){fails++;console.log('FAIL',m)}};
let raw;localStorage.getItem=()=>raw;localStorage.setItem=(k,v)=>{raw=v};
const reload=()=>{save();load()};
const drain=()=>{while(s.dlg.length)act('dlgok')};
const rnd=Math.random;const draws=(...v)=>{Math.random=()=>v.length?v.shift():.99};
const XP=()=>JSON.stringify([s.h.lvl,s.h.xp,s.h.pts||0]);
// Фаза справжнього циклу TIDE: high <560, ebb 560–600, low 600–860, flood 860–900.
const PH={high:100,ebb:580,low:700,flood:880};
const phase=k=>{s.dbgTide='';s.tideEpoch=Date.now()-PH[k]*1000};
const nextCycle=(n=1)=>{s.tideEpoch-=n*TIDE*1000};
const base=()=>{Math.random=rnd;s=fresh();Object.assign(s.tabs,{shore:1,hero:1,journal:1,chron:1});s.tab='shore';
  Object.assign(s.f,{rod:1,crab1:1,tideSeen:1,fishBiteSeen:1,fishBiteResolved:1});s.c.fish=20;s.tutSeen={xlight:1,fishBite:1};s.tutPending=[];
  s.lastAct=Date.now();popB='';jnReset();phase('low')};
const gp=()=>s.localProgress.grotto||{};
const Z=k=>act('zoneAct','grotto:'+k);
const clue=()=>{phase('low');s.cd.pool=0;act('pool');drain();act('grotSeam')};
const open=()=>{clue();act('grotLook')};
const enter=()=>{act('zoneEnter','grotto');drain();for(const k of ['ledge','pool','chalk','mark','shelf'])Z(k);drain()};
const lamp=()=>{s.inv.lamp=1;s.eq.light='lamp'};
const cast=()=>{s.cd.fishing=0;Z('cast')};
const lightAt=k=>{const t=xlTargets('grotto').find(t=>t.k===k)||(k==='pool'?{...GROT_POOL}:null);if(!xlActive())xlStart([t.x+t.w/2,t.y+t.h/2]);else xlMove(t.x+t.w/2,t.y+t.h/2)};
const lightAway=()=>{if(!xlActive())xlStart([20,20]);else xlMove(20,20)};

/* 1. Щілина: лише після знайомства з припливом і лише на відпливі; явний огляд, без нагород і нових місць. */
base();s.f.tideSeen=0;s.tideEpoch=null;
A(!grotCrackVisible()&&!rShore().includes('щілину між скелями'),'до знайомства з припливом щілини немає');
act('grotLook');A(!s.f.grotto,'до знайомства — огляд нічого не відкриває');
base();act('grotLook');A(!s.f.grotto&&!grotSeamVisible(),'без огляду калюж сам відплив нічого не видає');
phase('low');act('pool');drain();A(grotSeamVisible()&&!grotCrackVisible(),'калюжі вказують на смугу, а не на готовий вхід');
phase('high');act('grotSeam');save();load();A(s.f.grotSeam&&!grotCrackVisible(),'смуга збережена, але висока вода ховає щілину');
for(const k of['high','ebb','flood']){phase(k);A(!grotCrackVisible()&&!rShore().includes('щілину між скелями'),'щілини не видно: '+k);act('grotLook');A(!s.f.grotto,'не відкривається: '+k)}
phase('low');A(grotCrackVisible()&&rShore().includes('Оглянути щілину між скелями'),'на відпливі — у списку дій');
A(!/«|N з|\d+ з \d+/.test(grotShoreList()),'без спойлерів і лічильників');
const xp0=XP(),r0=JSON.stringify(s.r),d0=JSON.stringify(s.disc),rs0=JSON.stringify(s.rs);
// Застаріла кнопка: вода піднялася до натискання.
phase('flood');act('grotLook');A(!s.f.grotto,'guard фази в самій дії');
phase('low');act('grotLook');
A(s.f.grotto===1&&s.log[0].m.includes('вузька щілина'),'огляд відкриває вхід');
A(XP()===xp0&&JSON.stringify(s.r)===r0&&JSON.stringify(s.disc)===d0&&JSON.stringify(s.rs)===rs0,'без досвіду, ресурсів, мапи й досліджень');
A(!grotCrackVisible()&&localEntries().includes('grotto'),'щілину змінив вхід');

/* 2. Вхід і вихід за всіх чотирьох фаз; одноразовий вступ і запис у літописі; незалежно від кабінету .5. */
A(!s.localProgress.hall&&!s.localProgress.kstudy,'кабінет не потрібен');
act('zoneEnter','grotto');
A(localCurrent()==='grotto'&&gp().visited&&gp().intro&&s.dlg.some(d=>d.title==='Припливний грот'),'перший вхід: вступ');
A(s.mom.filter(m=>m.ref==='zone:grotto').length===1,'запис відкриття в літописі');
drain();
for(const k of['high','ebb','low','flood']){phase(k);act('zoneBack','grotto');A(atShore(),'вихід: '+k);
  A(localEntries().includes('grotto'),'вхід видно: '+k);act('zoneEnter','grotto');A(localCurrent()==='grotto'&&!s.dlg.length,'вхід без вступу: '+k)}
A(s.mom.filter(m=>m.ref==='zone:grotto').length===1,'повторні входи без нових записів');
A(rLocalZone().includes('Сухий виступ біля входу безпечний'),'опис: безпечний виступ');
A(Object.keys(localDef('grotto').objects).filter(k=>{const o=localDef('grotto').objects[k];return !o.ready||o.ready(gp())}).join()==='ledge','перший вхід: лише безпечний виступ');
Z('cast');Z('shelf');A(!gp().cast&&!gp().shelf,'приховані дії не можна запустити напряму');
Z('ledge');Z('pool');Z('algae');Z('chalk');Z('mark');Z('minerals');phase('low');Z('shelf');Z('down');Z('stones');drain();Z('passage');
A(['ledge','minerals','algae','pool','passage'].every(k=>gp()[k]===1),'гілки відкриваються від спостережень, не автоматично');
A(!/веде до|квест|потрібн/i.test(GROT_TXT.passage)&&GROT_TXT.passage.includes('Куди він веде — не видно'),'прохід — лише спостереження');
A(!Object.keys(localDef('grotto').objects).some(k=>/passage./.test(k)),'жодної дії з майбутньою вимогою');

/* 3. Каганець: перший візит відкриває чинний шлях каганця й олії; світло — спільне XL. */
base();A(!RC.find(r=>r.id==='lamp').req(),'до гроту каганця немає');
open();act('zoneEnter','grotto');drain();
A(RC.find(r=>r.id==='lamp').req()&&grottoDarkSeen(),'після першого візиту — рецепт каганця');
s.f.zinovii=1;A(holdOilReady(),'і олія від Зиновія');
A(!toolOpen('light'),'без світла ручну функцію не відкрито');
lamp();act('zoneBack','grotto');act('zoneEnter','grotto');A(toolOpen('light')&&XTOOLS.light.where(),'зі світлом — ручна функція в гроті');

/* 4. Нижня полиця: лише на відпливі; підйом води повертає на виступ без втрат; reload і offline. */
base();open();enter();
phase('high');Z('shelf');A(gp().shelf&&!localDef('grotto').objects.down.ready(gp()),'на повній — лише огляд');
Z('down');A(!gp().down,'спуститися не можна');
phase('ebb');Z('down');A(!gp().down,'перехідна фаза — теж ні');
phase('low');Z('down');A(gp().down===1,'на відпливі — спуск');
const x1=XP();Z('stones');
A(s.odd.gshell===1&&XP()===x1&&OD.gshell.xp===0,'мушля — одна знахідка, без досвіду');
A(SHELF_SECT.find(x=>x.id==='shore').ids.includes('gshell')&&!OD.gshell.set,'на чинній полиці, без набору');
drain();Z('stones');A(s.mom.filter(m=>m.ref==='odd:gshell').length===1&&s.log[0].m===GROT_TXT.stonesAgain,'повторний огляд без дубля');
const hp0=s.h.hp,fish0=s.r.fish,inv0=JSON.stringify(s.inv);
phase('flood');
A(!localDef('grotto').objects.stones.ready(gp()),'застаріла кнопка після прибування недійсна');
Z('stones');grotTick();
A(!gp().down&&s.log.some(l=>l.m===GROT_TXT.rise),'вода прибуває — повернення на виступ');
A(s.h.hp===hp0&&s.r.fish===fish0&&JSON.stringify(s.inv)===inv0&&s.odd.gshell===1&&localCurrent()==='grotto','без втрат знахідок, HP, ресурсів і виходу');
const dl=s.dlg.length;grotTick();A(s.dlg.length===dl,'без автоматичного діалогу');
// reload на нижній полиці, коли вода вже прибула (offline).
phase('low');Z('down');A(gp().down,'знову внизу');save();phase('high');raw=JSON.stringify({...JSON.parse(raw),tideEpoch:s.tideEpoch});load();
A(!gp().down&&localCurrent()==='grotto'&&s.odd.gshell===1,'reload/offline на повній — на виступі, знахідки цілі');
phase('low');Z('down');reload();A(gp().down===1,'reload на відпливі зберігає позицію');
act('zoneBack','grotto');grotTick();A(!gp().down,'вихід із гроту знімає небезпечний стан');
act('zoneEnter','grotto');A(!gp().down,'повторний вхід — на виступі');

/* 5. Крейда: одна знахідка, одна постійна позначка, без фарму. */
base();open();act('zoneEnter','grotto');drain();Z('ledge');
A(!localDef('grotto').objects.mark.ready(gp()),'позначка — після крейди');
const inv1=JSON.stringify(s.inv);Z('chalk');A(gp().chalk===1&&JSON.stringify(s.inv)===inv1,'крейдяний камінь — у руці, не ресурс');
Z('mark');A(gp().mark===1&&grotExtra(gp()).includes('крейдяна риска'),'позначка на стіні');
Z('mark');Z('chalk');A(s.log[0].m===GROT_TXT.chalkAgain&&!localDef('grotto').objects.mark.ready(gp()),'вдруге — ні каменя, ні позначки');
reload();A(gp().mark===1&&topicFacts('grotto').some(f=>f.id==='grotto.mark'),'позначка постійна й у нотатках');

/* 6. Кристал: лише світлом на відпливі з нижньої полиці; явне взяття, раз. */
base();open();enter();lamp();act('zoneBack','grotto');act('zoneEnter','grotto');
phase('low');Z('shelf');Z('down');
lightAt('stones');xlMove(233,105);A(gp().xl?.crystal===1,'світло виявило кристал');
A(!has('gcrystal'),'виявлення — ще не взяття');
xlStop();Z('crystal');A(has('gcrystal')&&s.inv.gcrystal===1&&gp().crystal===1,'кристал у торбі');
Z('crystal');A(s.inv.gcrystal===1&&s.mom.filter(m=>m.ref==='grot:crystal').length===1,'один раз, один запис');
A(!/оптик|лінз|рецепт|бонус/i.test(IT.gcrystal.d),'нейтральний опис');
base();open();enter();lamp();act('zoneBack','grotto');act('zoneEnter','grotto');phase('high');xlStart([233,105]);
A(!gp().xl?.crystal,'на повній світло кристала не виявляє');

/* 7. Напис: зачіпка — завжди, повне виявлення й огляд — світлом на відпливі; замальовка лише після огляду. */
base();open();enter();lamp();act('zoneBack','grotto');act('zoneEnter','grotto');
phase('high');xlStart([230,68]);A(!gp().xl?.insc,'на повній світло не виявляє плиту');
phase('low');xlMove(230,68);A(gp().xl?.insc===1&&!gp().insc,'на відпливі — виявлено');
A(topicFacts('grotto').some(f=>f.id==='grotto.inscFound')&&!topicFacts('grotto').some(f=>f.id==='grotto.insc'),'до огляду — лише «виявлено»');
xlMove(20,20);Z('insc');A(!gp().insc&&s.log[0].m===GROT_TXT.inscDim,'без світла на плиті — не роздивитися');
xlStop();phase('high');Z('insc');A(gp().inscTop===1&&!gp().insc&&s.log[0].m===GROT_TXT.inscHigh,'на повній — лише верхній ряд');
phase('low');lightAt('insc');Z('insc');
A(gp().insc===1&&topicFacts('grotto').some(f=>f.id==='grotto.insc'&&f.img!==undefined),'повний огляд: замальовка в нотатках');
A(s.mom.filter(m=>m.ref==='grot:insc').length===1,'запис у літописі');Z('insc');A(s.mom.filter(m=>m.ref==='grot:insc').length===1,'без дубля');
A(!/цивіліз|орден|означає «|Мла|давні люди/i.test(GROT_TXT.insc+JSON.stringify(topicFacts('grotto'))),'без розв’язку й походження');
A(String(grotSigns).includes('drawKeeperSign')&&!String(grotSigns).includes('204,92'),'знак кабінету — та сама функція, без перемальовування');
phase('high');reload();A(topicFacts('grotto').some(f=>f.id==='grotto.insc'),'прочитане доступне в нотатках за будь-якої води');
A(!topicFacts('grotto').some(f=>f.id==='grotto.match')&&!s.mom.some(m=>m.ref==='note:grotto'),'без таблички — збігу немає');

/* 8. Збіг знаків: обидва порядки, лише після обох явних оглядів, один факт і один запис. */
const towerBase=()=>{base();Object.assign(s.tabs,{tower:1});s.b.hearth=1;s.floors.hall=1;hallSanitize()};
const hall=()=>{s.dlg=[];act('tab','tower');act('tt','cut');act('zoneEnter','hall')};
const openPassage=()=>{hall();for(const k of['plate','plateTest','plateLift'])act('zoneAct','hall:'+k);drain();
  for(const k of['seam','panelOpen','keyIn'])act('zoneAct','hall:'+k);
  const D={'000':[]},Q=[[0,0,0]],K=r=>r.join('');while(Q.length){const r=Q.shift();for(let i=0;i<3;i++)for(const d of[1,-1]){const n=klStep(r,i,d);if(!(K(n) in D)){D[K(n)]=[...D[K(r)],i+':'+(d>0?'cw':'ccw')];Q.push(n)}}}
  for(const st of D['231'])act('klTurn',st);act('klCheck');drain()};
const plate=(inspect=true)=>{hall();act('zoneEnter','keeper');act('zoneEnter','kstudy');drain();xlStart([198,108]);xlStop();if(inspect)act('zoneAct','kstudy:plate');act('zoneBack','kstudy');act('zoneBack','keeper');act('zoneBack','hall')};
const grotInsc=()=>{act('tab','shore');phase('low');if(!s.f.grotto)open();enter();xlStart([230,68]);lightAt('insc');Z('insc');xlStop();act('zoneBack','grotto')};
// Порядок А: спершу табличка, потім напис.
towerBase();openPassage();lamp();plate();
A(s.localProgress.kstudy.plate===1&&kstudyPlateText().includes('Такого знака ти ще не бачив'),'табличка до гроту — знак ще невідомий');
A(!grotMatch()&&!topicFacts('legacy').some(f=>f.id==='legacy.match'),'лише табличка — без збігу');
grotInsc();
A(gp().insc===1&&grotMatch()&&s.log.some(l=>l.m===GROT_MATCH),'після обох — збіг');
A(topicFacts('grotto').filter(f=>f.text===GROT_MATCH).length===1&&topicFacts('legacy').filter(f=>f.text===GROT_MATCH).length===1,'по одному факту в обох темах');
A(s.mom.filter(m=>m.ref==='note:grotto').length===1,'один запис у літописі');
grotTick();grotInsc();A(s.mom.filter(m=>m.ref==='note:grotto').length===1&&s.log.filter(l=>l.m===GROT_MATCH).length===1,'без дубля');
A(!kstudyPlateText().includes('Такого знака ти ще не бачив')&&!CLUE['legacy.plate'].text().includes('ще не бачив'),'абсолютне «не бачив» прибрано після напису');
// Порядок Б: спершу напис, потім табличка; лише виявлена (не оглянута) табличка — не рахується.
towerBase();openPassage();lamp();grotInsc();A(gp().insc===1&&!grotMatch(),'лише напис — без збігу');
plate(false);A(s.localProgress.kstudy.xl?.plate===1&&!s.localProgress.kstudy.plate&&!grotMatch(),'виявлена, але не оглянута табличка — без збігу');
A(!kstudyPlateText().includes('Такого знака ти ще не бачив'),'після напису табличка не каже «не бачив»');
plate(true);A(grotMatch()&&s.mom.filter(m=>m.ref==='note:grotto').length===1&&s.log.filter(l=>l.m===GROT_MATCH).length===1,'після обох — один збіг');
reload();A(s.mom.filter(m=>m.ref==='note:grotto').length===1,'reload без дубля');

/* 9. Звичайна риболовля у водоймі — за всіх фаз, штатний cooldown і місткість, без досвіду. */
base();open();enter();s.grotFish={silverfin:1e9,shadowfish:1e9};
for(const k of['high','ebb','low','flood']){phase(k);const f0=s.r.fish,x=XP();cast();A(s.r.fish===f0+1&&XP()===x,'звичайний улов: '+k)}
const f1=s.r.fish;Z('cast');A(s.r.fish===f1&&onCd('fishing'),'cooldown спільний');
s.r.fish=capOf('fish');cast();A(s.r.fish===capOf('fish'),'місткість як на березі');s.r.fish=0;
act('fishing');A(s.r.fish===0,'берегова дія в гроті не працює');
// Без особливого улову: перехідні фази, світло не на водоймі, світло на повній.
lamp();act('zoneBack','grotto');act('zoneEnter','grotto');s.grotFish={};
for(const k of['ebb','flood']){phase(k);draws(0,0,0);lightAt('pool');cast();A(!s.bite&&grotFishState()[GROT_SPECIES[0]]===undefined,'перехід ('+k+') — без кидка');xlStop();cast();A(!s.bite,'перехід без світла ('+k+')')}
phase('low');lightAway();cast();A(!s.bite&&grotFishState().silverfin===undefined,'відплив, світло поза водоймою — без кидка');
xlStop();cast();A(!s.bite,'відплив без світла — без кидка');
phase('high');lightAt('pool');cast();A(!s.bite&&grotFishState().shadowfish===undefined,'повна з активним світлом — без тіньовика');
A(xlTargets('grotto').some(t=>t.k==='pool'),'водойма — справжня ціль світла');

/* 10. Сріблянка: гарантія першого фактичного улову, 30% далі, один кидок на цикл, монотонно. */
base();open();enter();lamp();act('zoneBack','grotto');act('zoneEnter','grotto');phase('low');
const cy0=tideCyc();draws(.99);lightAt('pool');cast();
A(s.bite?.place==='grotto'&&s.bite.species==='silverfin'&&grotFishState().silverfin===cy0,'перший улов гарантовано навіть за невдалого кидка RNG');
A(fishBiteLabel()==='Незнайома риба'&&!rLocalZone().includes('Сріблянка'),'назву не видно до знахідки');
const f2=s.r.fish;cast();A(s.r.fish===f2,'поки улов чекає — закидання сховано');
// Улов переживає зміну фази, вихід, берег і reload; забрати — з виступу за будь-якої води й світла.
xlStop();phase('high');act('zoneBack','grotto');
A(s.bite?.species==='silverfin'&&!rShore().includes('Незнайома риба'),'на березі гротового улову не показано');
act('bigfish');act('fishRelease');A(s.bite?.species==='silverfin','з берега не забрати й не відпустити');
s.cd.fishing=0;draws(0,0,0,0);act('fishing');A(s.bite?.place==='grotto'&&s.bite.species==='silverfin','береговий закид не замінює улов');
reload();act('zoneEnter','grotto');A(s.bite?.place==='grotto'&&localDef('grotto').objects.catch.ready(gp()),'після reload — у гроті');
Z('catch');A(s.inv.silverfin===1&&s.f.silverfinCaught===1&&!s.bite,'забрано на повній без світла');
// Той самий цикл: жодного нового кидка навіть з RNG=0.
phase('low');draws(0,0,0);lightAt('pool');cast();A(!s.bite,'один кидок на вид за цикл');
// Наступний цикл: невдача фіксує цикл; ще один закид — без повтору.
nextCycle();phase('low');s.tideEpoch-=0;const cy1=tideCyc();
draws(.5);cast();A(!s.bite&&grotFishState().silverfin===cy1,'30%: невдача теж фіксує цикл');
draws(0);cast();A(!s.bite,'після невдачі — без reroll');
nextCycle();const cy2=tideCyc();draws(.29);cast();A(s.bite?.species==='silverfin'&&grotFishState().silverfin===cy2,'30%: вдалий кидок наступного циклу');
// Відпустити: без reroll того циклу.
Z('release');A(!s.bite&&s.inv.silverfin===1,'відпущено');draws(0);cast();A(!s.bite,'після відпускання — без нового кидка того ж циклу');
// Годинник назад: жодного кидка за минулі цикли.
s.tideEpoch+=3*TIDE*1000;A(tideCyc()<cy2,'годинник пішов назад');draws(0);cast();A(!s.bite&&grotFishState().silverfin===cy2,'назад — без кидка');
// Пропущені цикли не дають ретрокидків: один кидок за поточний.
s.tideEpoch-=8*TIDE*1000;const cy3=tideCyc();draws(0,0,0);cast();A(s.bite&&grotFishState().silverfin===cy3,'після пропусків — один кидок');Z('catch');draws(0);cast();A(!s.bite,'максимум одна за цикл');
A(s.inv.silverfin===2,'не накопичується понад отримане');
// reload і перерендер без кидка.
nextCycle();const g0=JSON.stringify(grotFishState());reload();act('zoneEnter','grotto');rLocalZone();A(JSON.stringify(grotFishState())===g0&&!s.bite,'reload/перерендер не кидають');

/* 11. Тіньовик: повна вода й вимкнене світло (екіпірований ліхтар не заважає); гарантія після відпускання. */
base();open();enter();lamp();act('zoneBack','grotto');act('zoneEnter','grotto');phase('high');
draws(.99);cast();A(s.bite?.species==='shadowfish'&&!xlActive()&&s.eq.light==='lamp','тіньовик — у темряві з екіпірованим ліхтарем');
Z('release');A(!s.bite&&!s.f.shadowfishCaught,'відпущено — ще не отримано');
draws(0);cast();A(!s.bite,'той самий цикл — без кидка');
nextCycle();draws(.99);cast();A(s.bite?.species==='shadowfish','гарантія зберігається до фактичного улову');Z('catch');A(s.inv.shadowfish===1&&s.f.shadowfishCaught===1,'отримано');
// Зайнятий слот береговим уловом: без кидка й без фіксації циклу; звичайна риба йде.
nextCycle();s.bite={kind:'fish',place:'shore',amount:2};const cy4=tideCyc(),f3=s.r.fish;draws(0);cast();
A(s.bite.place==='shore'&&s.r.fish===f3+1&&grotFishState().shadowfish!==cy4,'зайнятий слот — без кидка, звичайний улов можливий');
A(localDef('grotto').objects.cast.ready(gp())&&!localDef('grotto').objects.catch.ready(gp()),'береговий улов у гроті не забирається');
s.bite=null;draws(.99);cast();A(!s.bite&&grotFishState().shadowfish===cy4,'перший придатний закид циклу після звільнення');
// У гроті ніколи не з’являються медальйон, зачіпка чи інші види.
base();open();enter();lamp();act('zoneBack','grotto');act('zoneEnter','grotto');let bad=0;
for(let i=0;i<60;i++){nextCycle();phase(['high','ebb','low','flood'][i%4]);if(i%3===0)lightAt('pool');else xlStop();draws(0,0,0,0);cast();if(s.bite&&(s.bite.kind!=='species'||!GROT_SPECIES.includes(s.bite.species)))bad++;s.bite=null}
A(!bad&&!s.odd.medallion,'у гроті — лише два особливі види');
// Берег незмінний: та сама гарантія камбали.
base();s.fishSpecies={shore:{casts:15,offered:false}};s.cd.fishing=0;draws(.99,.99);act('fishing');
A(s.bite?.kind==='species'&&s.bite.species==='flounder'&&s.bite.place==='shore','берегова гарантія камбали без змін');
/* 11б. Рев'ю #200 (1): фактичне отримання займає цикл виду — не більше однієї особини за цикл; pending не губиться. */
for(const sp of GROT_SPECIES){
  const other=GROT_SPECIES.find(x=>x!==sp);
  base();open();enter();lamp();act('zoneBack','grotto');act('zoneEnter','grotto');phase(sp==='silverfin'?'low':'high');
  s.f[sp+'Caught']=1;s.inv[sp]=1;s.grotFish={[other]:3};
  const aim=()=>{if(sp==='silverfin')lightAt('pool');else xlStop()};
  const N=tideCyc();aim();draws(0);cast();A(s.bite?.species===sp&&grotFishState()[sp]===N,'pending із циклу N: '+sp);
  xlStop();nextCycle();reload();act('zoneEnter','grotto');
  A(tideCyc()===N+1&&s.bite?.place==='grotto'&&s.bite.species===sp,'pending пережив reload і перехід на N+1: '+sp);
  Z('catch');A(s.inv[sp]===2&&grotFishState()[sp]===N+1&&grotFishState()[other]===3,'забрано в N+1 — займає N+1, інший вид не обмежено: '+sp);
  aim();draws(0,0,0);cast();A(!s.bite&&s.inv[sp]===2,'N+1: друга особина неможлива навіть за RNG=0: '+sp);
  nextCycle();aim();draws(0);cast();A(s.bite?.species===sp&&grotFishState()[sp]===N+2,'N+2 — знову можна: '+sp);
  Z('catch');A(s.inv[sp]===3,'N+2 отримано: '+sp);
  // Годинник назад: забирання не зменшує watermark.
  s.tideEpoch+=5*TIDE*1000;s.bite={kind:'species',place:'grotto',species:sp};Z('catch');A(grotFishState()[sp]===N+2,'годинник назад не зменшує цикл: '+sp);
  // Відпускання не змінює цикл появи.
  nextCycle(10);const M=tideCyc();s.grotFish[sp]=M-1;s.bite={kind:'species',place:'grotto',species:sp};Z('release');
  A(!s.bite&&grotFishState()[sp]===M-1,'відпускання не змінює цикл: '+sp);
}
/* 11в. Рев'ю #200 (2): гротовий улов не змінює берегового навчання. */
base();open();enter();delete s.f.fishBiteSeen;delete s.f.fishBiteResolved;s.fishSpecies={shore:{casts:4,offered:false}};
const shoreFlags=()=>JSON.stringify([s.f.fishBiteSeen,s.f.fishBiteResolved,s.fishSpecies,s.f.rodRipple]);const sf0=shoreFlags();
s.bite={kind:'species',place:'grotto',species:'silverfin'};Z('catch');A(shoreFlags()===sf0&&s.inv.silverfin===1,'забраний гротовий улов — берегові прапорці незмінні');
s.bite={kind:'species',place:'grotto',species:'shadowfish'};Z('release');A(shoreFlags()===sf0&&!s.bite,'відпущений — теж');
act('zoneBack','grotto');rodWaterTick();A(!s.f.rodRipple,'рух води біля вудки ще не відкривається');
s.bite={kind:'fish',place:'shore',amount:2};act('bigfish');A(s.f.fishBiteResolved===1,'справжній береговий улов — як раніше');
rodWaterTick();A(s.f.rodRipple===1,'після берегового — рух води відкривається');
// Санітизація місця й виду.
base();s.f.grotto=1;for(const [b,ok] of [[{kind:'snag',place:'grotto',amount:2},null],[{kind:'species',place:'grotto',species:'cod'},null],[{kind:'species',place:'shore',species:'silverfin'},null],
  [{kind:'fish',place:'вигадка',amount:2},'shore'],[{kind:'species',place:'grotto',species:'shadowfish'},'grotto']]){s.bite=b;s.grotFish={silverfin:'x',shadowfish:-1,cod:3};reload();
  A(ok===null?!s.bite:s.bite?.place===ok,'санітизація улову: '+JSON.stringify(b));A(JSON.stringify(s.grotFish)==='{}','санітизація циклів')}
s.f.grotto=0;s.bite={kind:'species',place:'grotto',species:'silverfin'};reload();A(!s.bite,'без гроту — без гротового улову');

/* 12. Юшка з печерної риби: навчання, обидві альтернативи, атомарна оплата, одна порція, книга. */
const kitchen=()=>{Object.assign(s.tabs,{tower:1,kitchen:1});Object.assign(s.f,{looked:1,zinovii:1});s.mst.zinovii=1;s.b.hearth=1;s.tab='kitchen';s.at=''};
base();kitchen();A(!fishRecipesReady().some(D=>D.id==='cavesoup'),'до улову рецепта немає');
giveI('silverfin');s.f.silverfinCaught=1;
A(fishRecipesReady().some(D=>D.id==='cavesoup')&&fishRecipeButtons().includes('Запитати про печерну рибу'),'після першого виду — контекстне питання Зиновію');
act('fishRecipe','cavesoup');A(rcpKnown('cavesoup')&&s.dlg.some(d=>d.title==='Юшка з печерної риби'),'вивчено');drain();
const D=DISH.find(d=>d.id==='cavesoup');
A(DISH.filter(d=>d.id==='cavesoup').length===1&&!IT.cavesoup_t,'один рецепт, без смачної якості');
A(dishCostTxt(D).includes('сріблянка')&&!dishCostTxt(D).includes('тіньовик'),'невідомий вид не названо');
A(cookbookHTML().includes('Юшка з печерної риби')&&!cookbookHTML().includes('тіньовик'),'книга без невідомого виду');
s.r.fish=1;s.r.wood=5;act('cookPick','cavesoup:silverfin');A(!has('cavesoup')&&s.inv.silverfin===1&&s.r.fish===1,'бракує риби — нічого не списано');
s.r.fish=5;s.r.wood=0;act('cookPick','cavesoup:silverfin');A(!has('cavesoup')&&s.inv.silverfin===1&&s.r.fish===5,'бракує плавника — нічого не списано');
s.r.wood=5;act('cookPick','cavesoup:shadowfish');A(!has('cavesoup')&&s.r.fish===5,'немає тіньовика — нічого');
act('cookp','cavesoup');act('cook','cavesoup');A(!has('cavesoup')&&s.r.fish===5&&!MG,'звичайні способи — не для цього рецепта');
act('cookPick','cavesoup:silverfin');A(s.inv.cavesoup===1&&!s.inv.silverfin&&s.r.fish===3&&s.r.wood===4,'одна порція: 2 риби, 1 плавник, 1 сріблянка');
act('cookPick','cavesoup:silverfin');A(s.inv.cavesoup===1&&s.r.fish===3,'повторне натискання без сріблянки — нічого');
giveI('shadowfish');s.f.shadowfishCaught=1;A(dishCostTxt(D).includes('сріблянка або тіньовик'),'обидва відомі — вибір');
giveI('silverfin');act('cookPick','cavesoup:shadowfish');A(s.inv.cavesoup===2&&!s.inv.shadowfish&&s.inv.silverfin===1,'альтернатива: списано лише тіньовик');
act('cookPick','cavesoup:cod');act('cookPick','cavesoup');A(s.inv.cavesoup===2&&s.inv.silverfin===1,'інші значення відкинуто');
A(kitPopHTML('kt:pot').includes('Приготувати: сріблянка')&&kitPopHTML('kt:pot').includes('Приготувати: тіньовик'),'казан: дві кнопки одного рецепта');
A(dishCat('cavesoup')==='fight'&&!beltItem('cavesoup'),'бойова страва, не на поясі');

/* 13. Ефект: до бою, ситість, 2–5-й хід, максимум 12, maxHP, повний HP, кінець бою, reload, швидкий бій. */
const fight=()=>{s.tab='hero';startFight('rats','x')};
base();Object.assign(s.tabs,{kitchen:1,hero:1});s.h.hp=maxHP()-20;giveI('cavesoup');giveI('cavesoup');
act('use','cavesoup');A(s.h.fx.tide?.left===1&&s.h.fx.tide.w===2&&s.h.fx.tide.p===3&&s.inv.cavesoup===1&&s.h.hp===maxHP()-20,'з’їдено до бою: бонус, без лікування поза боєм');
act('use','cavesoup');A(s.inv.cavesoup===1&&s.h.fx.tide.left===1,'не накопичується');drain();
A(satietyUsed()===2&&satietyHTML().includes('юшка з печерної риби займає'),'займає ситість; підказку уточнено');
const hp1=s.h.hp;fight();A(s.cb.tideHeal?.left===4&&s.h.hp===hp1&&s.h.fx.tide.left===0,'1-й хід: без лікування, заряд на бій');
A(s.cb.log.some(m=>m.includes('Тепло печерної юшки'))&&rTop.toString().includes('tideHeal'),'видно в журналі бою');
{const c=s.cb,ap=c.ap;act('c_sel','1');act('c_mode','shoot');A(s.h.hp===hp1&&c.ap===ap,'дії всередині ходу не лікують')}
render();render();A(s.h.hp===hp1&&s.cb.tideHeal.left===4,'перерендер не лікує');
save();load();A(s.cb?.tideHeal?.left===4&&s.h.hp===hp1,'reload у бою — без лікування');
const turn=()=>{const h=s.h.hp;fxTurnStart(s.cb);return s.h.hp-h};
s.h.hp=maxHP()-7;A(turn()===3&&turn()===3&&turn()===1&&turn()===0&&!s.cb.tideHeal,'+3 за хід, не понад maxHP, хід за повного HP витрачає заряд');
s.cb=null;fxTidy();
// Через справжній кінець ходу: лікує на початку 2-го ходу, разом не більше 12.
const ea=enemyAct;enemyAct=()=>{};
base();s.h.hp=10;fxAdd({id:'tide',left:1,w:2,p:3});fight();
let healed=0;for(let i=0;i<6&&s.cb;i++){const h=s.h.hp;act('c_end');if(s.cb)healed+=s.h.hp-h}
enemyAct=ea;
A(healed===12&&s.cb.log.filter(m=>/^Тепло юшки/.test(m)).length===4,'2–5-й хід: +3 кожен, разом 12');
A(!s.cb.tideHeal,'після 5-го ходу — вичерпано');
// Кінець бою / втеча / поразка: залишок зникає.
base();s.h.hp=10;fxAdd({id:'tide',left:1,w:2,p:3});fight();s.cb=null;fxTidy();A(!s.h.fx.tide,'заряд не переноситься в наступний бій');
base();s.h.hp=10;fxAdd({id:'tide',left:1,w:2,p:3});fight();s.cb.u.forEach(u=>{if(!isObj(u))u.hp=0});act('c_end');A(!s.cb||!s.cb.tideHeal,'перемога завершує ефект');fxTidy();A(!s.h.fx.tide,'вага звільнена');
// Швидкий бій — як інші бойові бонуси: не застосовується й не списується.
base();s.h.hp=maxHP();fxAdd({id:'tide',left:1,w:2,p:3});fxAdd({id:'guard',left:1,w:2,p:6});s.kills.rat=1;s.f.quick=1;quickFight('rats','x');
A(s.h.fx.tide?.left===1&&s.h.fx.guard?.left===1,'швидкий бій не витрачає');
// Звичайна регенерація й юшки незмінні.
A(IT.soup.use==='regen'||IT.soup.use==='heal'||IT.soup.regen!==undefined,'звичайна юшка без змін');A(!IT.soupherb.fx&&IT.soupherb.use==='regen','юшка з травами — регенерація, без бонусу ситості');

/* 14. Debug: валідне відкриття й вхід без автоматичних знахідок. */
base();s.f.tideSeen=0;s.tideEpoch=null;DBG.find(d=>d[0]==='Грот: щілина')[1]();A(grotCrackVisible()&&!s.f.grotto,'debug — щілина на відпливі, без відкриття');
DBG.find(d=>d[0]==='Грот: вхід')[1]();
A(localCurrent()==='grotto'&&s.f.grotto&&!s.odd.gshell&&!gp().crystal&&!gp().insc&&!gp().chalk&&!s.inv.silverfin,'debug — у гроті без знахідок і читання');

Math.random=rnd;
console.log('fails',fails);
})();
`);
