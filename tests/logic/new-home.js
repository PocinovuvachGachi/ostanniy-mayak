/* P4.6.6a (#177): «Новий дім» — Горпина, Петрик і відновлення хатини.
   Ранній огляд і пропозиція в обох порядках, до/після порятунку, недоступні стадії, точна оплата й брак ресурсів,
   повтори й reload на кожній стадії, одноразове новосілля без побічних механік, старі збереження (коник, Бурштин,
   Мирон), канон сигналу без спойлерів, журнал у стані «очікує продовження», +10% ятерів онлайн/офлайн,
   талісман «Вогник дому» (здоров’я, відносний шанс берегових знахідок, межі й лічильники без змін). */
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
const L=()=>QBY['personal.horpyna'];
const card=who=>nhCardBody(who||'horpyna');
const home=()=>{s.localZone='';act('tab','home')};
const hut=()=>{home();act('zoneEnter','hut')};
const strip=h=>String(h).replace(/<[^>]+>/g,' ');
const lineText=()=>qObjs(L()).filter(qObjVis).map(qText).join(' ')+' '+(L().d?.()||'');
// Хранитель після порятунку Горпини (етап I, ятері відкрито), без пройденої особистої лінії.
const setup=(rescued=true)=>{
  s=fresh();popB='';MG=null;NOGAP=1;
  Object.assign(s.tabs,{shore:1,tower:1,journal:1,hero:1});
  Object.assign(s.f,{looked:1,zinovii:1,deckSeen:1,wreck:1,rod:1,gullrack:1,rats:1,tracks:1,drown1:1});
  if(rescued){Object.assign(s.f,{horpyna:1,bpTraps:1,people:1});s.mst={horpyna:1}}
  s.b.hearth=1;s.tab='home';s.at='';s.h.lvl=3;
  questTick();
};
const offer=()=>{act('nhOffer');drain();questTick()};
const build=n=>{s.r.wood+=NH_STAGES[n].c.wood||0;s.r.scrap+=NH_STAGES[n].c.scrap||0;act('zoneAct','hut:'+NH_STAGES[n].id);drain()};

/* 1. Новий гравець: хатину можна оглянути до порятунку, історія не починається. */
setup(false);
A(!nh().look&&!qLineVis(L()),'на старті немає ні огляду, ні запису');
act('nhLook');
A(nh().look&&s.log[0].m===NH_LOOK&&s.log[0].t==='world','ранній огляд — тихий опис голосом світу');
A(!/Горпин|Петрик|відновл|новосіл/i.test(s.log[0].m),'ранній огляд нічого не обіцяє');
A(!localEntries().includes('hut')&&!localEnter('hut'),'до пропозиції до хатини не зайти');
A(shows(nhListButtons(),'nhLook')&&!shows(nhListButtons(),'zoneEnter'),'огляд є й у списку дій');
act('nhOffer');A(!nh().offer&&!s.dlg.length,'без Горпини пропозиції немає');
questTick();A(!qLineVis(L()),'огляд сам по собі не відкриває запис у журналі');
reload();A(nh().look&&!nh().offer,'огляд переживає reload');

/* 2. Огляд → розмова. */
setup();act('nhLook');
A(s.log[0].m.includes('Горпина теж'),'після порятунку огляд згадує Горпину');
A(shows(card(),'nhOffer')&&!shows(card('petryk'),'nhOffer'),'тема хатини — у картці Горпини');
act('nhOffer');
A(nh().offer&&s.dlg[0]?.body.includes('Бачила'),'Горпина відповідає на те, що ти бачив');
drain();questTick();
A(qLineVis(L())&&qState(L())==='active'&&L().cat==='personal'&&L().t()==='Новий дім','лінія «Новий дім» серед особистих');
A(qCurrent(L()).map(o=>o.id).join()==='q.nh.clear','перша ціль — розчищення');
A(!shows(card(),'nhOffer'),'пропозиція не повторюється');
A(qObjs(L()).every(o=>o.need==='opt'),'усі цілі факультативні щодо головного сюжету');

/* 3. Розмова без огляду (старий гравець не мусить оглядати повторно). */
setup();
A(!nh().look&&shows(card(),'nhOffer'),'тема доступна й без раннього огляду');
act('nhOffer');A(s.dlg[0]?.body.includes('показує на стару хатину')&&nh().look,'Горпина сама показує хатину');
drain();A(localEntries().includes('hut')&&shows(nhListButtons(),'zoneEnter','hut'),'до хатини можна зайти зі сцени й списку');
hut();A(localCurrent()==='hut'&&rLocalZone().includes('Стара хатина'),'власна локальна сцена хатини');
A(!LOCAL_OUTDOOR_ACTIONS.has('nhLook'),'хатина не розширює дії берега');

/* 4. Недоступні стадії, точна оплата, брак ресурсів, місткість. */
setup();offer();hut();
A(['walls','roof','settle','party'].every(k=>!localDef('hut').objects[k].ready(localState('hut'))),'наступні стадії закриті до розчищення');
s.r.wood=500;s.r.scrap=500;act('zoneAct','hut:roof');act('zoneAct','hut:walls');
A(nhStage()===0&&s.r.wood===500&&s.r.scrap===500,'стадію не можна пропустити');
const r0=JSON.stringify(s.r);act('zoneAct','hut:clear');
A(nhStage()===1&&JSON.stringify(s.r)===r0&&s.dlg[0]?.title==='Розчищення','розчищення безкоштовне');
A(s.dlg[0].body.includes('свищика')&&s.dlg[0].body.includes('Петрик'),'Петрик прибирає дрібне й знаходить пам’ятку');
drain();
s.r.wood=39;s.r.scrap=0;act('zoneAct','hut:walls');
A(nhStage()===1&&s.r.wood===39&&!s.dlg.length&&s.log[0].m.includes('40 плавника'),'брак плавника: нічого не списано, підказка з ціною');
s.r.wood=40;act('zoneAct','hut:walls');
A(nhStage()===2&&s.r.wood===0,'стіни: рівно 40 плавника');
drain();
s.r.wood=40;s.r.scrap=19;act('zoneAct','hut:roof');
A(nhStage()===2&&s.r.wood===40&&s.r.scrap===19,'брак брухту: матеріали не втрачено');
s.r.scrap=20;act('zoneAct','hut:roof');A(nhStage()===3&&!s.r.wood&&!s.r.scrap,'дах і піч: 40 плавника + 20 брухту');
drain();
s.r.wood=20;s.r.scrap=10;act('zoneAct','hut:settle');A(nhStage()===4&&!s.r.wood&&!s.r.scrap,'облаштування: 20 плавника + 10 брухту');
A(NH_STAGES.reduce((a,S)=>a+(S.c.wood||0),0)===100&&NH_STAGES.reduce((a,S)=>a+(S.c.scrap||0),0)===30,'разом 100 плавника + 30 брухту');
A(capOf('wood')>=40&&capOf('scrap')>=20,'місткість сховищ уміщає найдорожчу стадію');
drain();

/* 5. Повтори й reload на кожній стадії: без повторної оплати й нагород. */
setup();offer();hut();
for(let n=0;n<4;n++){
  build(n);const before=JSON.stringify([s.r,s.h.xp,s.h.lvl,s.inv,nhStage()]);
  reload();hut();
  s.r.wood+=100;s.r.scrap+=100;const rr=JSON.stringify(s.r);
  for(const k of NH_STAGE_KEYS.slice(0,n+1))act('zoneAct','hut:'+k);
  A(nhStage()===n+1&&JSON.stringify(s.r)===rr&&!s.dlg.some(d=>NH_STAGE_KEYS.includes(d.title)),'стадія '+(n+1)+': reload і повтор нічого не змінюють');
  s.r.wood-=100;s.r.scrap-=100;
  A(JSON.stringify([s.r,s.h.xp,s.h.lvl,s.inv,nhStage()])===before,'стадія '+(n+1)+': стан стабільний');
}
s.nh={offer:1,stage:9,party:1,junk:5};nhSanitize();
A(nh().stage===4&&nh().party&&!('junk' in nh()),'санітизація: стадія в межах, зайве прибрано');
s.nh={stage:3,party:1,call:1};nhSanitize();
A(!nh().stage&&!nh().party&&!nh().call,'стадій без пропозиції не буває');

/* 6. Переселення: +10% ятерів у розрахунку й описі, онлайн і офлайн, разом із чинними множниками. */
setup();s.b.traps=2;s.wk={};
const BDt=BD.find(b=>b.id==='traps');
const rate0=rates().fish,desc0=BDt.d();
offer();hut();for(let n=0;n<3;n++)build(n);
A(Math.abs(rates().fish-rate0)<1e-9&&BDt.d()===desc0,'до переселення ятері без змін');
build(3);
A(Math.abs(rates().fish-rate0*1.1)<1e-9,'після стадії 4 ятері ловлять на 10% більше');
A(BDt.d().includes(fr(0.275))&&BDt.d()!==desc0,'опис ятерів показує нову швидкість');
s.h.ft.wolf=1;A(Math.abs(rates().fish-2*2*0.25*1.5*1.1)<1e-9&&BDt.d().includes(fr(0.25*1.5*1.1)),'вовк і майстер-Горпина множаться з бонусом хатини');
s.h.ft.wolf=0;
s.r.fish=0;produce(10);const on=s.r.fish;s.r.fish=0;
save();{const d=JSON.parse(raw);d.ts-=10000;raw=JSON.stringify(d)}load();
A(Math.abs(s.r.fish-on*.4)/on<.02,'офлайн-доганяння — 40% швидкості з тим самим бонусом');
A(Math.abs(on-2*2*0.25*1.1*10)<1e-6,'онлайн: та сама швидкість, що в описі');
s.r.fish=0;s.nh.stage=3;produce(10);A(Math.abs(s.r.fish-2*2*0.25*10)<1e-6,'бонус прив’язаний лише до переселення');

/* 7. Новосілля: одноразово, без оплати, варки, кухні, часу доби, коника, Бурштина, робочого місця, Мирона. */
setup();offer();hut();for(let n=0;n<4;n++)build(n);
A(!s.tabs.kitchen&&!s.odd.woodhorse&&!s.f.seal&&!s.f.signal&&!zh().dinner,'нічого з побічних напрямів не зроблено');
A(shows(rLocalZone(),'zoneAct','hut:party')&&shows(card(),'nhParty'),'новосілля в хатині й у картці Горпини');
checks();
A(nh().call&&s.log.some(l=>l.t==='quest'&&l.m.includes('новосілля')),'тиха звістка типу quest, не story');
const calls=s.log.filter(l=>l.m.includes('кличе на новосілля')).length;checks();reload();checks();
A(s.log.filter(l=>l.m.includes('кличе на новосілля')).length===calls,'звістка лише одна, і після reload теж');
drain();s.h.ft.curious=1;
const res0=JSON.stringify(s.r),expect=Math.round(xpGain(NH_XP));
act('zoneAct','hut:party');
A(nh().party&&s.dlg.some(d=>d.title==='Новосілля'),'новосілля відбулося');
const party=s.dlg.find(d=>d.title==='Новосілля');
A(party.gains[0]==='+'+expect+' досвіду'&&expect===Math.round(50*XPST[stageNo()]*1.1),'текст XP — фактичне нарахування з множниками');
A(party.gains.includes('Вогник дому')&&has('homelight')&&s.inv.homelight===1,'талісман «Вогник дому» ×1');
A(JSON.stringify(s.r)===res0,'новосілля нічого не коштує');
A(party.body.includes('Зиновій')&&party.body.includes('хутор')&&party.body.includes('Дякую')&&party.body.includes('куточка'),'вечеря Зиновія, хутір, подяка, куточок Петрика');
A(!/Мирон/.test(party.body),'без сигналу Мирона не згадано');
drain();questTick();
A(qState(L())==='wait'&&!L().final(),'після новосілля лінія очікує продовження, а не завершена');
const xp1=s.h.xp+':'+s.h.lvl;reload();hut();act('zoneAct','hut:party');act('nhParty');
A(!s.dlg.length&&s.inv.homelight===1&&s.h.xp+':'+s.h.lvl===xp1,'повторного новосілля, XP чи талісмана немає');
A(rLocalZone().includes('тепло й світло')&&nhGreeting().includes('є де сісти'),'тепліший опис і привітання');

/* 8. Талісман: чинний слот оберега, +1 здоров’я, відносний шанс; не витісняє спорядженого. */
setup();s.inv.shell=1;s.eq.charm='shell';offer();hut();for(let n=0;n<4;n++)build(n);act('zoneAct','hut:party');drain();
A(s.eq.charm==='shell'&&s.inv.homelight===1,'талісман не замінює вже спорядженого оберега');
const hp0=maxHP();act('equip','homelight');
A(s.eq.charm==='homelight'&&maxHP()===hp0+1-0,'спорядження «Вогника»: +1 здоров’я (Мушля дає Пильність, не HP)');
A(shoreFindMult()===1.05&&itemShort('homelight').includes('+5% від звичайного шансу')&&itemLong('homelight').includes('5%'),'ефект видно в усіх описах');
act('unequip','charm');A(shoreFindMult()===1&&maxHP()===hp0,'знятий талісман нічого не дає');
// Відносний шанс: лише базовий; лічильник невдач і межа max без змін.
const tryFind=(charm,rnd,misses)=>{
  setup();s.tab='shore';s.c.gather=40;s.inv.homelight=1;s.eq.charm=charm?'homelight':'';s.shoreFindMiss={gather:misses};
  const R=Math.random;Math.random=()=>rnd;queueShoreFind('gather');shoreFindTick();Math.random=R;
  return {found:!!s.odd.seaglass,miss:s.shoreFindMiss.gather};};
const base=SHORE_FINDS.gather.items.seaglass;
A(!tryFind(false,base*1.04,0).found&&tryFind(true,base*1.04,0).found,'шанс ×1,05 від базового (не +5 п.п.)');
A(!tryFind(true,base*1.06,0).found,'не більше ніж ×1,05');
A(!tryFind(true,base+0.05,0).found,'не +5 відсоткових пунктів');
A(tryFind(false,.9,3).miss===tryFind(true,.9,3).miss,'лічильник невдач рахує однаково');
const cap=Math.ceil((SHORE_FINDS.gather.max-base)/SHORE_FINDS.gather.step);
A(tryFind(true,.9,cap).miss===cap&&!tryFind(true,SHORE_FINDS.gather.max+1e-4,cap).found,'межа лічильника й max не змінилися');
A(IT.homelight.slot==='charm'&&!IT.homelight.ap&&!IT.homelight.per,'жодних непогоджених бонусів');

/* 9. Коник: чинний подарунок до й після переселення, без дублювання. */
setup();s.odd.woodhorse=1;
A(OD.woodhorse.gift.ready(),'коника можна подарувати після порятунку');
s.oddFate.woodhorse=1;OD.woodhorse.gift.react();
A(s.dlg[0].body.includes('за пазуху')&&!s.dlg[0].body.includes('підвіконня')&&OD.woodhorse.gift.record.includes('за пазухою'),'до хатини Петрик береже коника при собі');
drain();A(nhTopicsPetryk().some(t=>t.id==='horse'),'Петрик говорить про коника');
offer();hut();for(let n=0;n<4;n++)build(n);
A(OD.woodhorse.gift.record.includes('поличці')&&nhCornerText().includes('коник'),'після переселення коник на поличці в куточку');
s.oddFate.woodhorse=0;A(!nhCornerText().includes('коник'),'без подарунка коника в куточку немає');
s.odd.woodhorse=0;A(!nhCornerText().includes('коник'),'не вимагає знаходити коника');

/* 10. Канон Мирона: до сигналу — без імені й без звістки, що живий; потім — за відомими фактами. */
setup();offer();hut();build(0);build(1);
const tx=()=>nhTopicsHorpyna().map(t=>t.label+' '+t.text).join(' ');
A(tx().includes('Про брата')&&!/Мирон|живий|Причал/.test(tx()),'до сигналу — лише «брат», доля невідома');
A(!/Мирон|Причал/.test(nhTopicsPetryk().map(t=>t.text).join(' ')),'Петрик теж не забігає наперед');
s.f.siege1=1;s.f.signal=1;
A(/Про Мирона/.test(tx())&&/живий/.test(tx()),'після сигналу Горпина знає, що Мирон живий');
s.f.reunion=1;s.c.myron=1;
A(/кличе нас до себе на Причал/.test(tx())&&/Мирон каже/.test(tx()),'після зустрічі — те, що вже сталося');
build(2);build(3);act('zoneAct','hut:party');
A(s.dlg.find(d=>d.title==='Новосілля').body.includes('Мирон обіцяв'),'новосілля враховує пізнє повернення');
A(!/Родинні береги|Сліди минулого|Коріння серед моря|Світло у вікнах/.test(JSON.stringify(QUESTS.map(q=>q.t()))+lineText()),'етапи II–V не показано');

/* 11. Журнал без спойлерів; тихі позначки на справжніх діях. */
setup();offer();
A(!/новосілл|талісман|Вогник|10%|переселил/i.test(lineText()),'журнал показує лише відоме');
A(qCurrent(L())[0].to.some(t=>t.a==='zoneEnter'&&t.i==='hut'),'позначка веде до хатини');
hut();build(0);questTick();
A(qCurrent(L())[0].id==='q.nh.walls'&&qText(qCurrent(L())[0])&&qCurrent(L())[0].hint().includes('Потрібно'),'наступна ціль — стіни, з ціною');
A(questMarkTargets().get('zoneAct|hut:walls')==='opt','позначка тиха (opt)');

/* 12. Старі збереження: нічого автоматично, пізніше пройти можна. */
// а) до порятунку, без s.nh
setup(false);delete s.nh;save();load();
A(nh()&&!nh().offer&&!qLineVis(L()),'сейв без s.nh: лінії немає');
// б) після порятунку з ятерями, коником, Бурштином і Мироном
setup();s.b.traps=3;s.odd.woodhorse=1;s.oddFate.woodhorse=1;Object.assign(s.f,{seal:1,siege1:1,signal:1,fordDone:1,reunion:1});s.c.myron=2;
delete s.nh;const fish0=rates().fish,old0=JSON.stringify([s.r,s.inv,s.h.xp,s.h.lvl,s.eq]);save();load();questTick();checks();
A(JSON.stringify([s.r,s.inv,s.h.xp,s.h.lvl,s.eq])===old0&&!nh().offer&&!nh().party,'старий сейв не отримує історії й нагород автоматично');
A(fish0>0&&Math.abs(rates().fish-fish0)<1e-9,'чинне виробництво ятерів незмінне');
A(shows(card(),'nhOffer'),'пізніше пройти можна');
drain();offer();hut();for(let n=0;n<4;n++)build(n);act('zoneAct','hut:party');drain();
A(nh().party&&has('homelight'),'пізнє проходження дає те саме');
// в) зіпсований стан
raw=JSON.stringify(Object.assign(JSON.parse(raw),{nh:[1,2]}));load();A(nh()&&!Array.isArray(s.nh),'зіпсоване s.nh стає порожнім');
raw=JSON.stringify(Object.assign(JSON.parse(raw),{nh:'x'}));load();A(typeof s.nh==='object'&&!nh().offer,'рядок замість стану не ламає завантаження');

/* 13. Головний маршрут незалежний: квести GO/SQ, оглядова й ятері не потребують особистої лінії. */
setup();
const main0=JSON.stringify(QUESTS.filter(q=>q.cat!=='personal'&&q.id!=='task.weaving').map(q=>[q.id,qState(q)]));
offer();hut();for(let n=0;n<4;n++)build(n);act('zoneAct','hut:party');drain();questTick();
A(JSON.stringify(QUESTS.filter(q=>q.cat!=='personal'&&q.id!=='task.weaving').map(q=>[q.id,qState(q)]))===main0,'основні лінії не змінились');
A(!/nh\(\)|nhStage|nhSettled/.test(String(BD.find(b=>b.id==='traps').show)),'ятері відкриваються без хатини');

/* 14. Картки й розмови: контекст, теми, кнопки; без лічильників. */
setup();
act('tab','shore');act('bpop','cl:horpyna');A(popB!=='cl:horpyna','на березі картки Горпини немає');
home();act('bpop','cl:horpyna');A(popB==='cl:horpyna','у дворі картка відкривається');
act('bpop','cl:horpyna');act('nhTalk','horpyna');
A(s.dlg[0]?.nhConversation==='menu'&&s.dlg[0].btns.some(b=>b[1]==='nhAsk'&&b[2]==='horpyna:zinovii'),'меню розмови з Горпиною');
act('nhAsk','horpyna:hutor');A(s.dlg[0].nhConversation==='hutor'&&s.dlg[0].body.includes('шість хат'),'тема про хутір');
act('nhAsk','horpyna:back');act('nhAsk','petryk:fog');A(s.dlg[0].nhConversation==='menu','чужа тема ігнорується');
act('nhAsk','horpyna:nope');A(s.dlg[0].nhConversation==='menu','невідома тема ігнорується');
drain();act('nhTalk','petryk');act('nhAsk','petryk:fog');A(s.dlg[0]?.body.includes('спідницю'),'Петрик не зізнається, що боїться туману');
drain();
A(!Object.keys(nh()).some(k=>/trust|count|n$/i.test(k)),'жодних лічильників стосунків');
setup();offer();hut();
A(nhCardContext()&&shows(rLocalZone(),'nhTalk','horpyna')&&shows(rLocalZone(),'nhTalk','petryk'),'у хатині обидві картки в списку');
s.cb={u:[]};A(!nhCanTalk(),'у бою не говорять');s.cb=null;

console.log('fails',fails);
})();
`);
