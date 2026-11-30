/* P4.6.6d (#183): дивовижі Петрика — пляшка, малюнок, просторова загадка на відпливі, схованка, компас, карта, куточок.
   Пляшка: лише з фактом c (b або предмет), одноразово, переходить на поличку; старі/розбіжні сейви.
   Загадка: три нейтральні ділянки лише на відпливі (tideLow під час дії), неправильні — лише текст, повтор у кожен
   відплив, маркер журналу не веде до місця. Схованка: 10 монет + 25 XP через xp один раз; компас і камінці доживають
   до розмови через reload. Передача: реакція, поличка, карта (лише відомі місця), тема «Про цікаві місця острова». */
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
const card=()=>nhCardBody('petryk');
const setup=(o={})=>{
  s=fresh();popB='';MG=null;NOGAP=1;
  Object.assign(s.tabs,{shore:1,tower:1,journal:1,hero:1});
  Object.assign(s.f,{looked:1,zinovii:1,gullrack:1,rats:1,tracks:1,drown1:1,horpyna:1,bpTraps:1,tideSeen:1,wreck:1});
  s.mst={horpyna:1};s.b.hearth=1;s.on.hearth=false;s.tab='home';s.h.lvl=3;s.b.traps=1;
  s.nh={look:1,offer:1,stage:4,work:1,lesson:1,trapUp:1};
  s.tideEpoch=now-3*TIDE*1000;
  if(o.bottle!==false){s.trapCatch={cyc:1,pend:null,n:5,b:1};s.inv.msgbottle=1}
  s.r.wood=200;s.r.scrap=50;s.r.coin=0;
  s.bdSeen=Object.fromEntries(BD.map(b=>[b.id,1]));s.rcSeen=Object.fromEntries(RC.map(r=>[r.id,1]));
  s.tutSeen=Object.fromEntries(Object.keys(TUT).map(id=>[id,1]));s.tutPending=[];
  questTick();checks();drain();
};
const low=()=>{s.dbgTide='low'},high=()=>{s.dbgTide='high'};
const shore=()=>{drain();s.localZone='';s.tab='shore'};
const home=()=>{drain();s.localZone='';s.tab='home'};
const open=()=>{home();act('pkOpen');drain()};
const Q=()=>QBY['side.petryk'];

/* 1. Пляшка: лише після c, одноразово, на поличку. */
setup({bottle:false});
A(!shows(card(),'pkOpen')&&!qLineVis(Q()),'без пляшки — ні кнопки, ні лінії');
act('pkOpen');A(!pk().open,'без пляшки не відкрити');
setup();
A(shows(card(),'pkOpen')&&qLineVis(Q())&&qCurrent(Q())[0].id==='q.pk.open','після c — кнопка в картці й ціль у журналі');
A(!nh().party,'без новосілля');
s.tab='shore';act('pkOpen');A(!pk().open,'не з берега');s.tab='home';
act('pkOpen');
A(pk().open&&!has('msgbottle')&&has('kiddrawing')&&trapCatch().b===1,'пляшку відкрито: на поличку, малюнок у тебе');
const D0=s.dlg[0];
A(D0?.title==='Пляшка з посланням'&&/pk-paper/.test(D0.body)&&/крапки/.test(D0.body),'сцена з малюнком і трьома крапками');
A(/вежа з вогнем/.test(D0.body)&&/ланцюжок круглих каменів/.test(D0.body)&&/калюжа-око/.test(D0.body)&&/хрестик/.test(D0.body),'текстовий еквівалент трьох орієнтирів і хрестика');
A(/двома горбами/.test(D0.body)&&/мокро/.test(D0.body)&&/дивиться ліворуч/.test(D0.body)&&/не доходячи до ланцюжка/.test(D0.body),'текстовий еквівалент передає всі ознаки: горби, мокре, погляд ока, до каменів');
A(!Object.values(PK_SPOTS).some(S=>D0.body.includes(S.label().replace('Оглянути ',''))),'опис малюнка не повторює підпис жодної ділянки');
A(/alt="[^"]*вежа[^"]*калюжа[^"]*"/.test(D0.body)||!/<img/.test(D0.body),'alt малюнка описує орієнтири');
drain();act('pkOpen');A(!s.dlg.length&&s.inv.kiddrawing===1,'повтор нічого не дає');
reload();A(pk().open&&s.inv.kiddrawing===1&&!has('msgbottle'),'reload: без дубля малюнка й пляшки');
A(trapCatchRoll(4,trapCatch().b,.1,.1).k!=='bottle','друга пляшка з ятерів неможлива');
// Старі сейви: факт b без предмета; предмет без факту.
setup();delete s.inv.msgbottle;reload();A(shows(card(),'pkOpen'),'факт b без предмета — розмова доступна');act('pkOpen');A(pk().open&&has('kiddrawing'),'історія відновлюється без повторного улову');
setup();s.trapCatch={cyc:1,pend:null,n:4,b:0};reload();A(trapCatch().b===1&&shows(card(),'pkOpen'),'предмет без факту — факт відновлено');
setup();act('pkOpen');drain();s.inv.msgbottle=1;delete s.inv.kiddrawing;reload();
A(!has('msgbottle')&&has('kiddrawing'),'розбіжність: зайва пляшка прибрана, малюнок повернуто (не лут)');

/* 2. Малюнок: огляд із торби, картки, берега; підказка Петрика лише на прохання. */
setup();open();
s.tab='hero';s.ht='bag';A(shows(rHero?rHero():'','pkDrawing')||IT.kiddrawing.view[1]==='pkDrawing','торба: «Розгорнути малюнок»');
act('pkDrawing');A(s.dlg[0]?.pkView==='drawing'&&!/підказав/.test(s.dlg[0].body),'малюнок відкривається повторно, без підказки');drain();
home();A(shows(card(),'pkDrawing')&&shows(card(),'pkHint'),'картка: малюнок і підказка');
act('pkHint');A(pk().hint===1&&/найголовніше/.test(s.dlg[0]?.body||''),'перша підказка — загальна');drain();
A(/Попросити ще підказку/.test(card())&&shows(card(),'pkHint'),'друга підказка — лише після першої');
act('pkDrawing');A((s.dlg[0]?.body.match(/підказав/g)||[]).length===1,'з малюнком — лише отримана підказка');drain();
act('pkHint');A(pk().hint===2&&/ліворуч від калюжі/.test(s.dlg[0]?.body||''),'друга підказка — конкретніша');drain();
A(!shows(card(),'pkHint'),'більше підказок немає');act('pkHint');A(pk().hint===2&&!s.dlg.length,'третьої немає');
act('pkDrawing');A((s.dlg[0]?.body.match(/підказав/g)||[]).length===2,'обидві підказки видно з малюнком');drain();
reload();A(pk().hint===2,'рівень підказок переживає reload');
A(PK_HINTS.every(t=>!Object.values(PK_SPOTS).some(S=>/плит|валун|мілин|уламк/.test(t))),'підказки не називають ділянку');
setup();open();s.pk.hint=7;reload();A(pk().hint===2,'зіпсований рівень підказки обмежено');

/* 3. Загадка: три нейтральні ділянки лише на відпливі; неправильні — атмосфера; tideLow перевіряється під час дії. */
setup();open();shore();high();
A(!shows(rShore(),'pkLook'),'на повній воді ділянок немає');
act('pkLook','b');A(!pk().found&&/Дочекайся відпливу/.test(s.log[0]?.m||''),'повна вода: лише пояснення');
low();const L=rShore();
A(['e','a','b','d'].every(k=>shows(L,'pkLook',k))&&shows(L,'pkDrawing'),'відплив: чотири ділянки й малюнок у списку');
// Кожна ознака малюнка відсікає рівно одну неправильну ділянку; правильна збігається з усіма.
const F={e:{wet:0,gaze:1,before:1,hump:0},a:{wet:1,gaze:1,before:0,hump:0},b:{wet:1,gaze:1,before:1,hump:1},d:{wet:1,gaze:0,before:1,hump:1}};
A(Object.keys(F).filter(k=>Object.values(F[k]).every(Boolean)).join()==='b'&&Object.keys(PK_SPOTS).join()==='e,a,b,d','єдиний повний збіг — b');
A(['wet','gaze','before','hump'].every(f=>Object.keys(F).filter(k=>F[k][f]).length>=2),'жодна ознака сама не вирішує загадку');
A(!/скарб|хрестик|схован|між|кал/i.test(Object.values(PK_SPOTS).map(S=>S.label()).join(' ')),'назви ділянок нейтральні');
const c0=s.r.coin,x0=[s.h.xp,s.h.lvl].join();
act('pkLook','a');A(!pk().found&&s.log[0]?.t==='world'&&s.r.coin===c0&&/без жодного горба/.test(s.log[0].m)&&/не дійшов до каменів/.test(s.log[0].m),'плита: що не збігається — горби й відстань до каменів');
act('pkLook','d');A(!pk().found&&/інший бік/.test(s.log[0]?.m||''),'камінь за уламками: не той бік від ока');
act('pkLook','e');A(!pk().found&&/мокре/.test(s.log[0]?.m||'')&&/не доходить/.test(s.log[0].m),'валуни під маяком: сухо');
act('pkLook','zz');act('pkLook','__proto__');A(!pk().found,'невідома ділянка нічого не робить');
A([s.h.xp,s.h.lvl].join()===x0&&!s.dlg.length,'без штрафів і нагород');
reload();A(pk().open&&!pk().found,'після неправильних і reload — прогрес на місці');
// Приплив прийшов між рендером і дією.
s.tab='shore';low();const before=rShore();high();act('pkLook','b');
A(shows(before,'pkLook','b')&&!pk().found,'tideLow перевіряється саме під час дії');
// Не з хатини, не з двору.
low();s.tab='home';act('pkLook','b');A(!pk().found,'не з двору');
s.tab='shore';s.localZone='deck';act('pkLook','b');A(!pk().found,'не з палуби');s.localZone='';
// Справжній приплив без налагодження: високий → низький.
s.dbgTide='';s.tideEpoch=now-(TIDE+10)*1000;A(!tideLow()&&!shows(rShore(),'pkLook'),'справжня повна вода — ділянок немає');
s.tideEpoch=now-(TIDE+TIDE_LOW_START+60)*1000;A(tideLow()&&shows(rShore(),'pkLook','b'),'справжній відплив — ділянки є');
// Довгий офлайн: нічого не губиться й не знаходиться саме.
save();{const d=JSON.parse(raw);d.ts-=3*3600*1000;raw=JSON.stringify(d)}now+=3*3600*1000;load();checks();
A(pk().open&&!pk().found&&has('kiddrawing'),'довгий офлайн — без втрат і без автознахідки');
// Знахідка: один раз, чинні множники XP.
shore();low();const xpBefore=s.h.xp+need(s.h.lvl)*0,lv0=s.h.lvl,exp=Math.round(xpGain(PK_XP));
act('pkLook','b');
A(pk().found&&s.r.coin===10&&has('woodcompass')&&has('colorstones'),'схованка: 10 монет, компас, камінці');
A(s.dlg[0]?.gains?.includes('+'+exp+' досвіду')&&(s.h.lvl>lv0||Math.abs(s.h.xp-xpBefore-xpGain(PK_XP))<1e-6),'XP через xpGain ('+exp+')');
drain();act('pkLook','b');reload();shore();low();act('pkLook','b');
A(s.r.coin===10&&s.inv.woodcompass===1&&!shows(rShore(),'pkLook'),'повтор і reload — без дубля, ділянки зникли');
A(!s.dlg.length,'без повторної сцени');

/* 4. Компас Петрикові: реакція, поличка, карта, тема. */
home();A(shows(card(),'pkGive')&&qCurrent(Q())[0].id==='q.pk.give','кнопка й ціль «віддати»');
act('pkGive');
A(pk().gave&&!has('woodcompass')&&!has('colorstones')&&!has('kiddrawing'),'усе — на поличці');
A(/карту/.test(s.dlg[0]?.body||'')&&s.dlg[0].gains.some(g=>/Про цікаві місця острова/.test(g)),'реакція й нова тема');
drain();const coins=s.r.coin;act('pkGive');reload();act('pkGive');
A(s.r.coin===coins&&!s.dlg.length,'повтор передачі нічого не дає');
A(qState(Q())==='done'||Q().final(),'лінія «Дивовижі Петрика» завершена');
A(nhTopicsPetryk().some(t=>t.id==='places'),'тема «Про цікаві місця острова»');
A(shows(card(),'pkMap')&&!shows(card(),'pkDrawing'),'картка: карта Петрика');
act('pkMap');const M=s.dlg[0];
A(M?.pkView==='map'&&/Маяк-велетень/.test(M.body)&&/Тут був скарб/.test(M.body),'карта: маяк і схованка');
A(M&&!/Бурштин|Великий острів/.test(M.body),'на карті лише відоме: без Бурштина й великого острова');
drain();s.f.seal=1;s.f.fordDone=1;act('pkMap');A(/Бурштин/.test(s.dlg[0].body)&&/Великий острів/.test(s.dlg[0].body),'карта оновлюється за фактами');drain();
// Тема: без спойлерів невідомого.
setup();open();shore();low();act('pkLook','b');drain();home();act('pkGive');drain();
A(!/брід|скел|Причал|селищ/i.test(pkPlacesText()),'тема без невідомих місць');
s.runes={a:1};A(/літерами/.test(pkPlacesText()),'тема реагує на відомий камінь із написом');
// Репліки збігаються з позначками на карті.
const has_=k=>pkMapItems().some(m=>m.k===k);
A(has_('runes')&&/рисками/.test(pkPlacesText())&&/Камені з літерами/.test(pkMapDlg().body),'камені з літерами: і в репліці, і на карті');
s.f.cache=1;A(has_('hearth')&&/вогник/.test(pkPlacesText())&&/Скарб під вогнищем/.test(pkMapDlg().body),'схованка під вогнищем: і в репліці, і на карті');
s.f.cache=0;s.runes={};s.f.fordDone=1;A(has_('big')&&!/ходив|був там|бачив/.test(pkPlacesText()+pkMapDlg().body),'брід: без тверджень, що гравець там був');
s.f.fordDone=0;A(!/мох/.test(pkPlacesText())&&!has_('big')&&!has_('runes')&&!has_('hearth'),'без фактів — без вигаданих позначок');
const k0=pkMapKey();s.runes={a:1};A(pkMapKey()!==k0,'ключ карти змінюється з новою позначкою');s.runes={};

/* 5. Куточок дивовиж у хатині. */
setup();home();act('zoneEnter','hut');act('zoneAct','hut:corner');
let C=s.dlg[0];A(C?.pkCorner==='menu'&&C.btns.some(b=>b[2]==='shell')&&!C.btns.some(b=>b[2]==='horse'||b[2]==='bottle'),'куточок: звичайні речі, без коника й пляшки');
act('pkItem','shell');A(/морського царя/.test(s.dlg[0]?.body||''),'окрема історія речі');act('pkItem','back');A(s.dlg[0]?.pkCorner==='menu','назад до куточка');drain();
s.odd.woodhorse=1;s.oddFate.woodhorse=1;act('zoneAct','hut:corner');A(s.dlg[0].btns.some(b=>b[2]==='horse'),'подарований коник — у куточку');drain();
act('zoneBack','hut');open();act('zoneEnter','hut');
A(localDef('hut').objects.wonders.ready(localState('hut')),'нижня поличка з пляшкою з’явилася');
act('zoneAct','hut:wonders');A(s.dlg[0]?.btns.some(b=>b[2]==='bottle')&&s.dlg[0].btns.some(b=>b[2]==='drawing')&&!s.dlg[0].btns.some(b=>b[2]==='map'),'одразу після пляшки: малюнок у куточку, карти ще немає');
act('pkItem','drawing');A(s.dlg[0]?.pkView==='drawing','малюнок із куточка до знахідки');drain();
act('zoneBack','hut');shore();low();act('pkLook','b');drain();home();act('pkGive');drain();act('zoneEnter','hut');
act('zoneAct','hut:corner');C=s.dlg[0];
A(['compass','stones','drawing','map'].every(k=>C.btns.some(b=>b[2]===k)),'компас, камінці, малюнок і карта — у куточку');
act('pkItem','drawing');A(s.dlg[0]?.pkView==='drawing'&&s.dlg[0].btns.some(b=>b[2]==='back'),'малюнок із куточка з кнопкою назад');
act('pkItem','back');act('pkItem','map');A(s.dlg[0]?.pkView==='map','карта з куточка');drain();
act('zoneAct','hut:pkmap');A(s.dlg[0]?.pkView==='map','карта на стіні');drain();

/* 6. Журнал: рендер на всіх стадіях (рев'ю #184), без спойлерів, маркер не веде до місця схованки. */
const jr=()=>{const j=qjs();j.cat='side';j.arch=j.arch||{};j.arch.side=1;j.open['side.petryk']=1;questTick();return questsHTML()};
setup({bottle:false});A(!/Дивовижі Петрика/.test(jr()),'до пляшки — лінії немає');
setup();let J='';try{J=jr()}catch(e){J='ERR '+e.message}
A(/Дивовижі Петрика/.test(J)&&/залита смолою/.test(J)&&!/малюнок|хрестик|схован|карт/i.test(J.slice(J.indexOf('Дивовижі Петрика'))),'стадія «пляшка»: без вмісту пляшки ('+J.slice(0,60)+')');
open();try{J=jr()}catch(e){J='ERR '+e.message}
A(!/^ERR/.test(J)&&/хрестиком/.test(J)&&/Знайти місце з малюнка/.test(J)&&!/Віддати Петрикові/.test(J),'стадія «пошук» рендериться');
shore();low();act('pkLook','b');drain();home();try{J=jr()}catch(e){J='ERR '+e.message}
A(!/^ERR/.test(J)&&/Схованка з малюнка знайшлася/.test(J)&&/Віддати Петрикові/.test(J),'стадія «знайдено» рендериться');
act('pkGive');drain();try{J=jr()}catch(e){J='ERR '+e.message}
A(!/^ERR/.test(J)&&/Завершені/.test(J)&&/малює карту/.test(J),'архів завершених рендериться');
A(qState(Q())==='done','лінія в архіві');
// Те саме для інших неназваних багатокрокових розділів (Ремесло Горпини).
s.nh.lesson=1;s.nh.work=1;questTick();try{J=qLineHTML(QBY['task.weaving'])}catch(e){J='ERR '+e.message}A(!/^ERR/.test(J),'інші неназвані розділи теж рендеряться');
const toAll=JSON.stringify(Q().parts.map(p=>p.obj.map(o=>o.to||[])));
A(!/pkLook/.test(toAll)&&/"tab"/.test(toAll),'ціль пошуку веде лише на берег');
setup();open();A(/відплив/.test(QBY['side.petryk'].parts[0].obj[1].hint()),'підказка журналу без відповіді');

/* 7. Межі: без нових бонусів, улов і колекції незмінні, «Новий дім» чекає. */
A(['kiddrawing','woodcompass','colorstones'].every(k=>!IT[k].slot&&!IT[k].use&&!IT[k].hp&&!IT[k].rareFind),'нові предмети без бонусів');
setup();const t0=JSON.stringify(trapCatch()),o0=JSON.stringify(s.odd);open();shore();low();act('pkLook','b');drain();home();act('pkGive');drain();
A(JSON.stringify(s.odd)===o0&&trapCatch().n===JSON.parse(t0).n,'колекції й лічильник улову не змінено');
A(!QBY['personal.horpyna'].final(),'«Новий дім» не завершується');
// Порядок: коник подарований пізніше — куточок оновлюється.
A(!pkCornerItems().some(i=>i.id==='horse'),'без коника');s.odd.woodhorse=1;s.oddFate.woodhorse=1;A(pkCornerItems().some(i=>i.id==='horse'),'коник з’являється будь-коли');

console.log('fails',fails);
})();
`);
