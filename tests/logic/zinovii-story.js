/* P4.6.5 (#168): особиста історія Зиновія «Дорога додому», етап I.
   Природні пороги, обидва порядки огляду й розмови, одноразові знахідки й нагороди, reload на кожній стадії,
   старі збереження, журнал (#170) без спойлерів, юшка «Дорога додому» в чинній системі їжі. */
require('../harness.js')(String.raw`
(()=>{
let fails=0;
const A=(ok,msg)=>{if(!ok){fails++;console.log('FAIL',msg)}};
let raw;
localStorage.getItem=()=>raw;
localStorage.setItem=(key,value)=>{raw=value};
const drain=()=>{while(s.dlg.length)act('dlgok')};
const reload=()=>{save();load();};
const shows=(html,a,i)=>html.includes('data-a="'+a+'"'+(i==null?'':' data-i="'+i+'"'));
const L=()=>QBY['personal.zinovii'];
const card=()=>zinoviiCardBody();
// Хранитель біля вогнища з урятованим Зиновієм і доступною палубою; кухні ще немає.
const setup=()=>{
  s=fresh();popB='';MG=null;NOGAP=1;
  Object.assign(s.tabs,{shore:1,tower:1,journal:1,hero:1});
  Object.assign(s.f,{looked:1,zinovii:1,deckSeen:1,wreck:1,rod:1,hook:1,hookPlan:1,gullrack:1});
  s.b.hearth=1;s.tab='home';s.at='';
  questTick();
};
const home=()=>{s.localZone='';act('tab','home')};
const deck=()=>{act('tab','shore');act('zoneEnter','deck')};
const galley=()=>{deck();act('zoneEnter','galley')};
const kitchen=()=>{s.tabs.kitchen=1;act('tab','tower');act('tt','kitchen')};
const allVisibleText=()=>qObjs(L()).filter(qObjVis).map(qText).join(' ')+' '+(L().d?.()||'');
const sameRes=()=>JSON.stringify([s.r.wood,s.r.scrap,s.h.xp,s.h.lvl,s.inv,Object.keys(s.odd).sort()]);

/* 1. Новий гравець: особистої лінії немає, поки немає справжньої зачіпки. */
setup();
A(!qLineVis(L())&&!zh().heard,'без зачіпки лінії в журналі немає');
A(!questsHTML().includes('Дорога додому'),'категорія не показує невідкриту лінію');
deck();
A(shows(rLocalZone(),'zoneAct','deck:galleyDoor')&&!shows(rLocalZone(),'zoneAct','deck:galleyPry'),'двері видно на першому огляді, підважити ще не можна');
A(!localEntries().includes('galley'),'камбуз не відкритий без розмови');

/* 2. Ранній урок юшки: мимохідна згадка про учня. Без додаткових варок чи оплати. */
setup();
const r0=JSON.stringify(s.r);
act('earlySoupLearn');
A(zh().heard&&rcpKnown('soup')&&s.dlg[0]?.body.includes('Марко'),'урок юшки згадує учня');
A(JSON.stringify(s.r)===r0,'згадка нічого не коштує');
drain();questTick();
A(qLineVis(L())&&qState(L())==='active'&&L().cat==='personal','перший запис з’являється після згадки');
A(qCurrent(L())[0]?.id==='q.zh.ask','поточна ціль — розпитати про камбуз');
A(!allVisibleText().match(/брат|обіця|два вогні|Мл[аиі]/i),'журнал не забігає наперед');
A(!shows(card(),'zhSoup'),'тема юшки після згадки не повторюється');

/* 3. Навчання вже пройдене (рецепт із кухні): нова розмова в картці. */
setup();s.rcp={soup:1};
A(shows(card(),'zhSoup'),'стара юшка відкриває розмову про «Мартин»');
act('zhSoup');A(zh().heard&&s.dlg.length===1,'розмова про юшку дає зачіпку');
drain();act('zhSoup');A(!s.dlg.length,'повторно розмова не відкривається');

/* 4. Огляд → розмова: двері бачили раніше, ніж Зиновій розповів. */
setup();deck();
act('zoneAct','deck:galleyDoor');
A(zhDoorSeen()&&!zh().heard&&!qLineVis(L()),'огляд дверей лише запам’ятовується');
home();
A(shows(card(),'zhGalley'),'після огляду дверей можна запитати про камбуз');
act('zhGalley');
A(zh().way&&zh().heard&&s.dlg[0].body.includes('слухає про низькі двері'),'Зиновій реагує на вже побачені двері');
drain();questTick();
A(qObjDone(QBY['personal.zinovii'].parts[0].obj[0])&&qCurrent(L())[0]?.id==='q.zh.door','лінія одразу з першим виконаним кроком');
deck();
A(shows(rLocalZone(),'zoneAct','deck:galleyPry')&&!shows(rLocalZone(),'zoneAct','deck:galleyDoor'),'тепер двері можна підважити');
A(questMarkTargets().get('zoneAct|deck:galleyPry')==='opt','тиха позначка на дії');

/* 5. Розмова → огляд, і чинний інструмент: без багра двері не піддаються. */
setup();act('earlySoupLearn');drain();s.f.hook=0;
act('zhGalley');A(s.dlg[0].body.includes('За щоглою'),'Зиновій пояснює, де шукати двері');drain();
deck();
A(!shows(rLocalZone(),'zoneAct','deck:galleyPry')&&shows(rLocalZone(),'zoneAct','deck:galleyDoor'),'без багра лише огляд');
questTick();A(qHint(qCurrent(L())[0]).includes('багром'),'підказка нагадує пораду');
act('zoneAct','deck:galleyDoor');A(localObservation(LOCAL_ZONES.deck.objects.galleyDoor,zhDeck()).includes('чимось довгим'),'огляд натякає на важіль');
s.f.hook=1;
const w0=sameRes();
act('zoneAct','deck:galleyPry');
A(galleyOpen()&&localEntries().includes('galley')&&sameRes()===w0,'двері відкрито назавжди, без витрат');
reload();A(galleyOpen()&&localEntries().includes('galley'),'прохід лишається після перезавантаження');
act('zoneAct','deck:galleyPry');A(galleyOpen(),'повторне натискання нічого не ламає');
A(s.portableWinch.restored===0&&!zhDeck().beamMoved&&!zhDeck().openHatch,'бар’єр трюму з лебідкою не зачеплено');

/* 6. Камбуз: огляди без нагород, шафа й знахідки одноразові. */
act('zoneEnter','galley');
A(localCurrent()==='galley'&&rLocalZone().includes('Камбуз «Мартина»'),'камбуз — дочірня зона палуби');
const html=rLocalZone();
// Паритет зі сценою: ті самі готові об'єкти з картинкою (сцену перевіряє браузерний тест).
for(const [k,o] of Object.entries(LOCAL_ZONES.galley.objects))
  if(!o.ready||o.ready(zhGalley()))A(shows(html,'zoneAct','galley:'+k)&&!!o.art,'паритет сцени й списку: '+k);
let before=sameRes();
act('zoneAct','galley:stove');act('zoneAct','galley:table');
A(sameRes()===before&&zhGalley().stove&&zhGalley().table,'піч і стіл — лише спогади');
A(rLocalZone().includes('Не квапся'),'огляд печі лишається в списку');
s.r.wood=0;s.r.scrap=0;
act('zoneAct','galley:cupboard');
A(s.r.wood===2&&s.r.scrap===2&&s.odd.mpan&&s.dlg.length===1,'шафа: невеликий ресурс і сковорідка');
drain();act('zoneAct','galley:cupboard');reload();act('zoneEnter','deck');act('zoneEnter','galley');act('zoneAct','galley:cupboard');
A(s.r.wood===2&&s.r.scrap===2&&!s.dlg.length,'шафа не дає повторного луту, і після reload');
A(!s.odd.mladle&&!OD.mpan.set&&!OD.mboat.set&&!OD.mdiary.set,'колекцію «Речі з Мартина» не змінено');
const xp0=s.h.xp;
act('zoneAct','galley:boat');
A(s.odd.mboat&&s.dlg[0]?.odd==='mboat'&&s.h.xp===xp0,'кораблик гарантовано, без досвіду');
drain();act('zoneAct','galley:boat');A(!s.dlg.length&&!shows(rLocalZone(),'zoneAct','galley:boat'),'кораблик один');
const rcp0=JSON.stringify(s.rcp||{});
act('zoneAct','galley:book');drain();
A(s.odd.mrecipes&&s.oddRead.mrecipes&&JSON.stringify(s.rcp||{})===rcp0,'книга — лише документ, без рецептів');
questTick();A(qCurrent(L())[0]?.id==='q.zh.boat','далі — показати кораблик');

/* 7. Щоденник до розмови про кораблик: зараховується, повторно не шукаємо. */
act('zoneAct','galley:chest');
A(zhGalley().chest&&!s.odd.mdiary&&shows(rLocalZone(),'zoneAct','galley:chestFree'),'скриньку помітно, уламки можна розібрати');
reload();act('zoneEnter','deck');act('zoneEnter','galley');
act('zoneAct','galley:chestFree');
A(s.odd.mdiary&&s.dlg[0]?.odd==='mdiary'&&s.dlg[0].body.includes('два вогні'),'щоденник із першою зачіпкою');
drain();A(s.oddRead.mdiary&&oddDocumentIds().includes('mdiary'),'щоденник у прочитаних документах');
act('zoneAct','galley:chestFree');A(!s.dlg.length,'скринька не дає повторної знахідки');
A(!OD.logpage.d.includes('два')&&OD.logpage.d.includes('маяк мовчав'),'судновий журнал не переписано');
questTick();
const cur=qCurrent(L()).map(o=>o.id);
A(cur.includes('q.zh.boat')&&cur.includes('q.zh.lights')&&!cur.includes('q.zh.diary'),'знайдене раніше зараховано');

/* 8. Розмова про щоденник до кораблика, потім кораблик. */
home();
A(shows(card(),'zhDiary')&&shows(card(),'zhBoat'),'обидві теми в картці');
act('zhDiary');
A(zh().lights&&s.dlg[0].body.includes('Маркова')&&s.dlg[0].body.includes('Маяк мовчав')&&s.dlg[0].body.includes('Не знаю'),'Зиновій пояснює власника й не заперечує Марка');
drain();act('zhDiary');A(!s.dlg.length,'розмова про щоденник одна');
A(!qObjVis(qObjs(L()).find(o=>o.id==='q.zh.dinner')),'вечеря — лише після кораблика');
act('zhBoat');
A(zhBoatGiven()&&s.dlg[0].body.includes('молодшого брата')&&s.dlg[0].body.includes('обіцяв')&&s.dlg[0].body.includes('записи ти вже знайшов'),'кораблик: брат, обіцянка, знайдений щоденник');
drain();act('zhBoat');A(!s.dlg.length,'передача одноразова');
act('bpop','cl:shelf');act('shelfInspect','mboat');
A(!shelfPopHTML().includes('shelfGive')&&shelfPopHTML().includes('береже')&&!shelfPopHTML().includes('підвіконні'),'до кухні запис про передачу не описує підвіконня');
popB='';

/* 9. Вечеря: лише з придатною кухнею й на кухні; нагорода рівно раз. */
questTick();
A(qCurrent(L()).map(o=>o.id).join()==='q.zh.dinner'&&qHint(qCurrent(L())[0]).includes('коли буде де'),'без кухні вечеря чекає');
A(!shows(card(),'zhDinner'),'без кухні сісти до вечері не можна');
zhTick();A(!zh().call,'без кухні Зиновій не кличе');
s.tabs.kitchen=1;home();
A(!shows(card(),'zhDinner')&&card().includes('чекає на кухні'),'у дворі — лише натяк');
zhTick();A(zh().call&&s.log[0].m.includes('накриває стіл')&&s.log[0].t==='quest'&&!s.dlg.length,'одна тиха звістка типу quest, без діалогу');
const logN=s.log.length;zhTick();zhTick();A(s.log.length===logN,'звістка не повторюється');
kitchen();
A(atFishKitchen()&&shows(card(),'zhDinner'),'на кухні можна сісти до вечері');
reload();kitchen();
const xpB=s.h.xp,lvB=s.h.lvl;
act('zhDinner');
A(zh().dinner&&s.inv.roadsoup===1&&(s.h.xp>xpB||s.h.lvl>lvB),'вечеря дає досвід і одну юшку');
A(s.dlg[0].body.includes('лишаюся')&&s.dlg[0].body.includes('питай про «Мартина»'),'прохання шукати сліди й рішення лишитися');
drain();
const after=JSON.stringify([s.h.xp,s.h.lvl,s.inv]);
act('zhDinner');reload();kitchen();act('zhDinner');
A(JSON.stringify([s.h.xp,s.h.lvl,s.inv])===after&&!s.dlg.length,'нагорода не повторюється, і після reload');
questTick();
A(qState(L())==='wait'&&!qjs().done['L:personal.zinovii'],'лінія очікує продовження, а не завершена');
A(qjs().done['P:personal.zinovii:one']===undefined||qPartDone(L().parts[0]),'розділ I виконано за всіма цілями');
A(qPartDone(L().parts[0]),'розділ I завершено');
A(!rcpKnown('roadsoup')&&!DISH.some(D=>D.id==='roadsoup')&&!cookbookHTML().includes('Дорога додому'),'рецепта юшки немає');

/* 10. Кухня й діалоги після фіналу. */
let kt=zhKitchenThings();
A(kt.boat&&kt.cloth&&kitPopHTML('kt:boat').includes('серветці'),'кораблик на підвіконні з фінальною деталлю');
A(!kt.pan&&!kt.book,'непередане не з’являється на кухні');
A(rKitchen().includes('серветці'),'текстова альтернатива сцени');
act('bpop',ZINOVII_CARD);
A(shows(card(),'zhGive','mpan')&&shows(card(),'zhGive','mrecipes'),'приладдя й книгу можна передати');
act('zhGive','mpan');drain();act('zhGive','mpan');A(!s.dlg.length,'сковорідку передано раз');
popB='';act('bpop','cl:shelf');act('shelfInspect','mrecipes');act('shelfGive','mrecipes');drain();
popB='';
kt=zhKitchenThings();
A(kt.pan&&kt.book&&rKitchen().includes('сковорідка')&&rKitchen().includes('книга'),'передані речі видно на кухні');
reload();act('tab','shore');kt=zhKitchenThings();
A(kt.pan&&kt.book&&kt.boat&&kt.cloth,'візуальні стани переживають reload і не залежать від вкладки');kitchen();
act('zinoviiTalk');
const menu=s.dlg[0];
A(menu.body.includes('завжди наллю')&&menu.btns.some(b=>b[2]==='marko')&&menu.btns.some(b=>b[2]==='lights')&&menu.btns.some(b=>b[2]==='stay'),'тепліше привітання й нові теми');
act('zinoviiAsk','lights');A(s.dlg[0].body.includes('не розумію'),'тема вогнів без розгадки');
drain();
A(!allVisibleText().match(/вижив|загинув|Мл[аиі]/i),'фінальний журнал без спойлерів');

/* 11. Юшка «Дорога додому» в чинній системі їжі. */
const soup=IT.roadsoup;
A(!beltItem('roadsoup')&&soup.use==='regen','не бойовий пояс');
s.h.fx={};s.h.buf={};s.h.hp=5;
act('use','roadsoup');
A(s.inv.roadsoup===0&&s.h.buf.regen&&Math.round(s.h.buf.regen.rate*s.h.buf.regen.left)===30&&s.h.buf.regen.left===120,'регенерація до 30 HP за 120 с');
A(s.h.fx.ap1?.left===2&&s.h.fx.ap1.w===2&&satietyUsed()===2,'Бадьорість на 2 бої, ситість 2');
const hp0=s.h.hp;produce(30);A(s.h.hp>hp0,'регенерація поза боєм');
startFight('rats','x');const hp1=s.h.hp,left1=s.h.buf.regen?.left;healingTick(30);
A(s.h.hp===hp1&&s.h.buf.regen?.left===left1,'пауза в бою');
A(s.cb.ap===maxAP()+1&&s.h.fx.ap1.left===1,'перший бій: +1 ОД');
s.cb=null;fxTidy();startFight('rats','x');A(s.cb.ap===maxAP()+1&&s.h.fx.ap1.left===0,'другий бій: +1 ОД');
s.cb=null;fxTidy();startFight('rats','x');A(s.cb.ap===maxAP()&&!s.h.fx.ap1,'третій бій — без бонусу');
giveI('roadsoup');A(healingUse('roadsoup')===null,'у бою юшку не з’їсти');s.cb=null;s.inv.roadsoup=0;
// Сильніший / слабший наявний ефект і повна ситість.
const use=(fx,hp)=>{s.h.fx=fx;s.h.buf={};s.h.hp=hp;s.inv.roadsoup=1;s.dlg=[];return useHealingItem('roadsoup')};
use({ap1:{left:3,w:3,p:1}},5);A(s.inv.roadsoup===1&&s.dlg[0]?.btns?.[0]?.[1]==='useConfirm','сильніша Бадьорість: чинне підтвердження');
act('useConfirm','roadsoup');A(s.h.fx.ap1.left===3&&s.inv.roadsoup===0&&s.h.buf.regen,'сильніша Бадьорість лишається, лікування діє');
use({ap1:{left:1,w:2,p:1}},5);A(s.h.fx.ap1.left===2,'слабша Бадьорість оновлюється');
const full={guard:{left:1,w:4,p:3}};FOOD_FX.guard||A(false,'guard є');
use(full,5);A(s.inv.roadsoup===1&&s.dlg[0]?.btns?.[0]?.[1]==='useConfirm','повна ситість: підтвердження заради лікування');
act('useConfirm','roadsoup');A(s.inv.roadsoup===0&&s.h.buf.regen&&!s.h.fx.ap1,'з’їдено лише заради лікування');
use({},maxHP());A(s.inv.roadsoup===0&&s.h.fx.ap1?.left===2&&!s.h.buf.regen,'повне HP: лише Бадьорість');
A(foodEffectsText(soup).includes('30 HP за 120 с')&&foodEffectsText(soup).includes('ситість 2')&&ILD.roadsoup.includes('Марка'),'зрозумілий опис');

/* 12. Старі збереження: нічого не завершується саме, історію можна пройти пізніше. */
for(const stage of ['beforeRescue','afterRescue','kitchen','explored','ford']){
  s=fresh();popB='';
  Object.assign(s.tabs,{shore:1,tower:1,journal:1,hero:1});s.b.hearth=1;
  Object.assign(s.f,{looked:1,deckSeen:1,wreck:1,rod:1,hook:1});
  if(stage!=='beforeRescue')Object.assign(s.f,{zinovii:1,gullrack:1});
  if(['kitchen','explored','ford'].includes(stage)){s.tabs.kitchen=1;s.f.tracks=1;s.rcp={soup:1,ash:1}}
  if(['explored','ford'].includes(stage)){s.f.rats=1;s.localProgress={deck:{hatch:1,beamMoved:1,openHatch:1,planks:1,winch:1,winchTaken:1},hold:{navDoor:1,navOpen:1}};s.odd={logpage:1,navnote:1};s.portableWinch={restored:1,discussed:1,mountedAt:null}}
  if(stage==='ford')Object.assign(s.f,{fordDone:1,siege1:1,mlaNote:1});
  delete s.zh;delete s.qj;
  const old=JSON.parse(JSON.stringify(s));
  raw=JSON.stringify(old);load();questTick();
  A(s.zh&&!Object.keys(s.zh).length&&!qLineVis(L()),'старе збереження ('+stage+'): лінія не відкривається сама');
  A(JSON.stringify(s.localProgress.deck||{})===JSON.stringify(old.localProgress.deck||{})&&s.f.rats===old.f.rats&&!!s.f.fordDone===!!old.f.fordDone,'старе збереження ('+stage+'): прогрес «Мартина» цілий');
  if(stage==='beforeRescue'){A(!shows(card(),'zhSoup')&&!zhGalleyReady(),'до порятунку розмов немає');continue}
  // Пізнє повернення: історія проходиться повністю.
  s.tab='home';
  if(!rcpKnown('soup'))act('earlySoupLearn');else act('zhSoup');drain();
  act('zhGalley');drain();
  deck();act('zoneAct','deck:galleyPry');act('zoneEnter','galley');
  act('zoneAct','galley:boat');drain();act('zoneAct','galley:chest');act('zoneAct','galley:chestFree');drain();
  home();act('zhBoat');drain();act('zhDiary');drain();
  s.tabs.kitchen=1;kitchen();act('zhDinner');drain();questTick();
  A(zh().dinner&&s.inv.roadsoup===1&&qState(L())==='wait','старе збереження ('+stage+'): пізнє проходження до кінця');
  A(!!s.f.fordDone===(stage==='ford')&&s.f.rats===old.f.rats,'старе збереження ('+stage+'): головний сюжет не зачеплено');
}

/* 13. Головний сюжет не залежить від особистої лінії. */
setup();
A(!QUESTS.filter(q=>q.cat==='main').some(q=>qObjs(q).some(o=>String(o.id).startsWith('q.zh'))),'головні лінії без кроків особистої історії');
A(qObjs(L()).every(o=>o.need==='opt'),'усі кроки особистої лінії необов’язкові');
// Зламаний стан не валить гру.
s.zh='x';zhSanitize();A(typeof s.zh==='object'&&!Object.keys(s.zh).length,'пошкоджений s.zh очищено');
s.zh={heard:1,junk:5,way:'1'};zhSanitize();A(JSON.stringify(s.zh)==='{"heard":1,"way":1}','зайві поля прибрано');

/* 14. Правки після рев'ю #172 (#173). */
// XP вечері: текст показує фактично нараховане, з етапом і модифікаторами; нарахування не змінилося.
const dinnerReady=()=>{setup();s.tabs.kitchen=1;zh().heard=1;zh().way=1;zh().lights=1;s.odd.mboat=1;s.oddFate.mboat=1;s.odd.mdiary=1;s.oddRead.mdiary=1;kitchen();};
for(const [name,prep] of [['етап I',()=>{}],['цікавість і кабінет',()=>{s.h.ft.curious=1;s.fu={...(s.fu||{}),study:3}}],['пізній сейв',()=>{s.floors.gallery=1;Object.assign(s.f,{fordDone:1,siege1:1,mlaNote:1,won:1});s.pages.push(2);s.disc.village=1}]]){
  dinnerReady();prep();
  if(name==='пізній сейв')A(XPST[stageNo()]>1,'пізній сейв справді множить досвід');
  const want=Math.round(xpGain(ZH_XP));s.h.lvl=40;s.h.xp=0;
  act('zhDinner');
  const got=s.h.xp;
  A(s.dlg.find(d=>d.title==='Вечеря на двох')?.gains?.[0]==='+'+want+' досвіду'&&s.log.some(l=>l.m.includes('+'+want+' досвіду')),'текст XP вечері = нараховане ('+name+')');
  A(Math.abs(got-xpGain(ZH_XP))<1e-9,'нараховано рівно xpGain(25) ('+name+')');
  drain();
}
A(ZH_XP===25,'база 25 XP без змін');
setup();A(xpGain(10)===10*XPST[stageNo()],'xpGain без модифікаторів — лише етап');

// Рання передача всіх трьох речей до кухні, потім кухня й reload.
setup();act('earlySoupLearn');drain();act('zhGalley');drain();
deck();act('zoneAct','deck:galleyPry');act('zoneEnter','galley');
act('zoneAct','galley:cupboard');drain();act('zoneAct','galley:boat');drain();act('zoneAct','galley:book');drain();
home();
act('zhBoat');
A(s.dlg[0].body.includes('полотно')&&!s.dlg[0].body.includes('підвіконня'),'кораблик до кухні: Зиновій береже, без підвіконня');
drain();
act('zhGive','mpan');A(s.dlg[0].body.includes('Знадобиться')&&!s.dlg[0].body.includes('цвях'),'сковорідка до кухні: без цвяха');drain();
act('zhGive','mrecipes');drain();
for(const id of ['mboat','mpan','mrecipes'])A(s.oddFate[id]&&OD[id].gift.record.includes('береже')&&!/кухні|підвікон|цвях/.test(OD[id].gift.record),'запис до кухні: '+id);
act('zinoviiTalk');act('zinoviiAsk','marko');A(s.dlg[0].body.includes('Кораблик у мене'),'тема про Марка до кухні');drain();
A(!zhKitchenText()||!s.tabs.kitchen,'до кухні опису підвіконня немає в списку кухні');
const once=JSON.stringify([s.oddFate,s.inv,s.r]);act('zhBoat');act('zhGive','mpan');act('zhGive','mrecipes');
A(JSON.stringify([s.oddFate,s.inv,s.r])===once&&!s.dlg.length,'передачі одноразові');
s.tabs.kitchen=1;reload();
const kk=zhKitchenThings();
A(kk.boat&&kk.pan&&kk.book&&!kk.cloth,'після відкриття кухні речі на своїх місцях');
for(const id of ['mboat','mpan','mrecipes'])A(/кухні/.test(OD[id].gift.record),'запис після кухні: '+id);
A(rKitchen().includes('підвіконні')&&rKitchen().includes('сковорідка'),'кухня описує речі після reload');

// Тиха звістка не відкидає берегову знахідку в черзі.
setup();Object.assign(zh(),{heard:1,way:1,lights:1});s.odd.mboat=1;s.oddFate.mboat=1;s.odd.mdiary=1;s.tabs.kitchen=1;
s.tab='shore';s.dlg=[];s.tutPending=[];s.b.hearth=1;s.c.gather=200;
shoreFindPending={source:'gather',log:s.log[0],cycle:null};
zhTick();
A(zh().call&&s.log[0].t==='quest','звістка в журналі подій як quest');
const tries=Math.random;Math.random=()=>0;shoreFindTick();Math.random=tries;
A(!!(s.odd.seaglass||s.odd.woodhorse),'берегова знахідка після звістки не втрачена');

console.log('fails',fails);
})();
`);
