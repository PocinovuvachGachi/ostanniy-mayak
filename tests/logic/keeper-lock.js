/* P4.7.4 (#195): камені, сховок під вогнищем, ключ і зошит Остапа, прихована панель і механічний замок хранителя.
   Детерміновано: SEED, фальшивий годинник; лише штатні дії (act) і чинні функції гри. */
require('../harness.js')(String.raw`
(()=>{
let fails=0;const A=(ok,m)=>{if(!ok){fails++;console.log('FAIL',m)}};
let raw;localStorage.getItem=()=>raw;localStorage.setItem=(k,v)=>{raw=v};
const reload=()=>{save();load()};
const drain=()=>{while(s.dlg.length)act('dlgok')};
const base=()=>{s=fresh();s.tabs.shore=1;s.tabs.tower=1;s.tabs.journal=1;s.tabs.chron=1;s.b.hearth=1;s.floors.hall=1;s.tab='shore';s.tutSeen={};s.tutPending=[];popB='';jnReset();hallSanitize()};
const XP=()=>[s.h.lvl,s.h.xp,s.h.xpb||0,s.h.sp||0].join('/');
const goHall=()=>{s.dlg=[];act('tab','tower');act('tt','cut');act('zoneEnter','hall')};
const Z=k=>act('zoneAct','hall:'+k);
const hp=()=>s.localProgress.hall||{};
const openCache=()=>{goHall();Z('plate');Z('plateTest');Z('plateLift');drain()};

/* 1. Камені: власні умови, 5 досвіду один раз, повторний огляд без досвіду, без готового слова. */
base();
act('rune','a');A(!(s.runes||{}).a,'камінь на піску — лише після краба');
s.f.crab1=1;let x0=XP();act('rune','a');A(s.runes.a===1&&XP()!==x0,'перший камінь прочитано з досвідом');
let x1=XP();act('rune','a');A(XP()===x1,'повторний огляд без досвіду');
s.f.rats=1;s.dbgTide='high';act('rune','b');A(!s.runes.b,'камінь із мідіями — лише на відпливі');
s.dbgTide='low';act('rune','b');A(s.runes.b===1,'на відпливі камінь читається');
act('rune','c');A(!s.runes.c,'плита фундаменту — лише після Горпини');
s.f.horpyna=1;act('rune','c');A(runesAll(),'три камені');
A(!s.dlg.some(d=>/ВОГНЕМ|Під вогнем|під вогнищем/i.test(JSON.stringify(d))),'після третього — жодного готового слова чи вказівки на сховок');
A(!s.log?.some?.(l=>/ВОГНЕМ/.test(JSON.stringify(l))),'у журналі подій немає готового слова');
for(const bad of ['constructor','__proto__','toString','z']){let e='';try{act('rune',bad)}catch(er){e=er.message}A(!e&&Object.keys(s.runes).length===3,'чужий ключ каменя: '+bad)}
// Нотатки: лише прочитані фрагменти й обставини, окремі замальовки; без висновку до сховку.
let F=topicFacts('stones');
A(F.filter(f=>f.id.startsWith('stones.rune.')).length===3&&F.every(f=>!/ВОГНЕМ/.test(f.text)),'у нотатках три фрагменти без складеного слова');
A(['a','b','c'].every(k=>typeof CLUE['stones.rune.'+k].img==='function')&&new Set(['a','b','c'].map(k=>JSON.stringify(runeArt(k).p))).size===3,'кожен напис має свою замальовку, усі три різні');
A(!F.some(f=>f.id==='stones.link'||f.id==='stones.cache'),'до сховку жодного висновку');
// Камені й після прочитання на місці (повторний огляд), без пульсу й постійних підказок.
s.tab='shore';const hs=shoreRuneHS(432,300);
A(!/\bnw\b/.test(hs)&&!hs.includes('data-k="rune:'),'прочитані камені без зони натискання (декорацію сцени перевіряє браузер)');
A(shoreRuneList().includes('data-i="a"')&&shoreRuneList().includes('data-i="c"'),'камені доступні й списком');
A(!pkPlacesText().includes('склалися'),'Петрик не складає слів');

/* 2. Сховок: будь-яка кількість прочитаних каменів (0–3 до відкриття), одна й та сама одноразова винагорода. */
const ref={};
for(let mask=0;mask<8;mask++){
  base();s.f.crab1=1;s.f.rats=1;s.dbgTide='low';s.f.horpyna=1;
  const ks=['a','b','c'];ks.forEach((k,i)=>{if(mask>>i&1)act('rune',k)});
  const before=XP(),r0=JSON.stringify(s.r),books0=s.books.length;
  goHall();
  A(localCurrent()==='hall','зала зблизька доступна з вогнищем · '+mask);
  Z('plateLift');A(!s.f.cache,'плиту не підняти без огляду · '+mask);
  Z('plate');Z('plateLift');A(!s.f.cache,'плиту не підняти без перевірки · '+mask);
  Z('plateTest');Z('plateLift');drain();
  A(s.f.cache&&s.odd.keeperkey&&s.books.filter(b=>b==='keeper').length===1&&s.books.length===books0+1,'сховок відкрито: ключ і зошит · '+mask);
  A(JSON.stringify(s.r)===r0,'без нових ресурсів · '+mask);
  const sp=s.h.sp;Z('plateLift');Z('plateTest');Z('plate');cacheOpen();cacheLift(hp());drain();
  A(s.h.sp===sp&&s.mom.filter(m=>m.ref==='note:stones').length===1&&s.mom.filter(m=>m.ref==='odd:keeperkey').length===1,'винагорода й записи один раз · '+mask);
  const delta=[s.h.lvl,s.h.xp,s.h.sp];if(mask===0)Object.assign(ref,{d:delta,before});
  const note=s.mom.find(m=>m.ref==='note:stones');A(note&&!/ВОГНЕМ/.test(note.d),'запис у літописі — фізична знахідка, не висновок із написів · '+mask);
  A(topicFacts('stones').some(f=>f.id==='stones.cache')===true&&topicFacts('stones').some(f=>f.id==='stones.link')===(mask===7),'зв’язок із написами — лише коли прочитано всі · '+mask);
  // Дочитування після відкриття: досвід за камінь, без нового запису й без автозарахування.
  const nRead=Object.keys(s.runes||{}).length;A(nRead===[0,1,2].filter(i=>mask>>i&1).length,'камені не зараховано автоматично · '+mask);
  act('zoneBack','hall');act('tab','shore');const m0=s.mom.length;ks.forEach(k=>act('rune',k));goHall();
  A(runesAll()&&s.mom.length===m0&&topicFacts('stones').some(f=>f.id==='stones.link'),'дочитано після відкриття: зв’язок, без дубля літопису · '+mask);
  Z('niche');A(hp().niche===1&&s.f.cache,'порожня ніша лишається для повторного огляду · '+mask);
  {const H=rLocalZone();A(H.includes('data-a="artOpen" data-i="keeperkey"')&&H.includes('data-a="noteOpen" data-i="keeper"'),'біля ніші — переходи до ключа й нотаток · '+mask)}
  reload();A(s.f.cache&&hp().plateTest===1&&localDef('hall').objects.niche.ready(hp())&&!localDef('hall').objects.plateLift.ready(hp()),'після reload — лише ніша · '+mask);
}
// Стара дія «cache» і прямий виклик без огляду не відкривають сховок.
// Єдина точка відкриття захищена сама: прямі виклики без фактичних передумов нічого не видають.
const snap=()=>JSON.stringify([s.f.cache||0,s.h.sp||0,s.h.xp,s.h.xpb||0,s.h.lvl,!!s.odd.keeperkey,s.books.includes('keeper'),s.mom.filter(m=>/^(note:stones|odd:keeperkey)$/.test(m.ref||'')).length]);
base();let sn=snap();act('cache');A(cacheOpen()===false&&snap()===sn,'свіжий стан: прямий cacheOpen() нічого не видає');
cacheLift({plateTest:1,plate:1});A(snap()===sn,'cacheLift із підробленим станом поза залою нічого не видає');
goHall();sn=snap();A(localCurrent()==='hall'&&cacheOpen()===false&&snap()===sn,'у залі без огляду плити — нічого');
cacheLift({plate:1,plateTest:1});A(snap()===sn,'у залі cacheLift з підробленим аргументом — нічого');
Z('plate');A(cacheOpen()===false&&snap()===sn,'оглянуто, але не перевірено — нічого');
s.dlg.push({k:'info',title:'x',body:''});Z('plateTest');s.localProgress.hall.plateTest=1;A(cacheOpen()===false&&snap()===sn,'поки відкрито діалог — нічого');
s.dlg=[];act('tab','shore');A(cacheOpen()===false&&snap()===sn,'поза залою — нічого');
goHall();s.on.hearth=false;s.b.hearth=0;A(cacheOpen()===false&&snap()===sn,'без вогнища — нічого');s.b.hearth=1;delete s.on.hearth;goHall();
A(cacheOpen()===true&&s.f.cache===1&&s.odd.keeperkey&&s.books.includes('keeper')&&s.mom.filter(m=>m.ref==='note:stones').length===1,'після справжньої послідовності — відкрито');
drain();sn=snap();A(cacheOpen()===false&&snap()===sn,'повторний виклик після відкриття — нічого');
// Debug-сценарій створює ті самі передумови й відкриває штатно.
base();DBG.find(d=>d[0]==='Панель хранителя')[1]();A(s.f.cache&&hp().panel&&localCurrent()==='hall','debug «Панель хранителя» відкриває сховок через ті самі передумови');
base();A(!localDef('hall').ready()||s.b.hearth,'передумова');s.b.hearth=0;act('tab','tower');act('zoneEnter','hall');A(localCurrent()!=='hall','без вогнища зали зблизька немає');

/* 2б. Від ніші до ключа й назад до зали. */
base();openCache();Z('niche');act('artOpen','keeperkey');A(s.tab==='journal'&&JN.sel==='keeperkey','від ніші — до ключа');
act('artBack');A(localCurrent()==='hall'&&JN.focus==='act:artOpen:keeperkey','назад до зали, фокус на тій самій кнопці');
act('noteOpen','keeper');A(s.jt==='notes'&&JN.note==='keeper','від ніші — до нотаток');act('artBack');A(localCurrent()==='hall','і назад');
const sp2=s.h.sp;Z('niche');A(s.h.sp===sp2,'без нової винагороди');

/* 3. Ключ: огляд на полиці/в журналі, одна ознака, без досвіду й NPC; не витрачається. */
base();openCache();act('zoneBack','hall');
x1=XP();act('keyLook');A(!s.f.keyLook,'огляд ключа — лише з полиці чи журналу');
act('tab','journal');act('artOpen','keeperkey');A(artDetailHTML('keeperkey','journal').includes('data-a="keyLook"'),'в огляді ключа є дія');
act('keyLook');A(s.f.keyLook===1&&XP()===x1&&artText('keeperkey').includes(KEY_LOOK)&&artText('keeperkey').includes(OD.keeperkey.d),'ознаки ключа додано, первинний опис лишився, без досвіду');
A(!artDetailHTML('keeperkey','journal').includes('data-a="keyLook"')&&topicFacts('keeper').some(f=>f.id==='keeper.key')&&typeof CLUE['keeper.key'].img==='function','огляд один раз; замальовка в нотатках');
A(!/\[2,3,1\]|хвиля, зірка|Хвиля, зірка/i.test(KEY_LOOK),'ключ не видає комбінації');

/* 4. Зошит Остапа: книга з s.books в архіві, без odd, текст лише після явного читання, перечитування без витрат. */
A(docItems().includes('keeperbook')&&!physItems().includes('keeperbook')&&!s.odd.keeperbook,'зошит — в архіві, не дивина');
A(!artText('keeperbook').includes(KL_BOOK_HINT)&&!artDetailHTML('keeperbook','journal').includes(KL_BOOK_HINT),'до читання тексту немає');
odd('keeperbook');A(!s.odd.keeperbook,'odd() книгу не видає');
const lore0=loreRate();act('artOpen','keeperbook');act('artRead','keeperbook');
A(s.oddRead.keeperbook===1&&artText('keeperbook').includes(KL_BOOK_HINT)&&loreRate()===lore0,'прочитано: текст і підказка; бонус книги той самий');
A(topicFacts('keeper').some(f=>f.id==='keeper.book'&&f.text.includes(KL_BOOK_HINT)),'підказка в нотатках');
x1=XP();act('artRead','keeperbook');A(XP()===x1&&s.books.filter(b=>b==='keeper').length===1,'перечитування без витрат і дублів');
// Інші документи архіву не постраждали.
s.odd.letter1=1;A(docItems().includes('letter1')&&!s.oddRead.letter1,'інші документи архіву — як раніше');
// Ключ сараю на Причалі працює як раніше.
const shedOk=LOC.village.spots.find(x=>x.id==='shed').acts.find(a=>a.id==='open');
A(shedOk&&shedOk.ok(),'ключ хранителя й далі відмикає сарай на Причалі');

/* 5. Механізм: вичерпний перебір 64 станів. */
const key=r=>r.join(''),all=[];for(let a=0;a<4;a++)for(let b=0;b<4;b++)for(let c=0;c<4;c++)all.push([a,b,c]);
let inv=true,mat=true;
for(const r of all)for(let i=0;i<3;i++){
  if(key(klStep(klStep(r,i,1),i,-1))!==key(r))inv=false;
  const n=klStep(r,i,1);for(let j=0;j<3;j++)if(((n[j]-r[j]+4)%4)!==((KL_M[i][j]+4)%4))mat=false;
}
A(inv,'поворот проти стрілки скасовує поворот за стрілкою (з кожного стану)');
A(mat&&key(KL_M[0])==='1-10'&&key(KL_M[1])==='-11-1'&&key(KL_M[2])==='0-11','зміни відповідають матриці I/II/III');
const det=KL_M[0][0]*(KL_M[1][1]*KL_M[2][2]-KL_M[1][2]*KL_M[2][1])-KL_M[0][1]*(KL_M[1][0]*KL_M[2][2]-KL_M[1][2]*KL_M[2][0])+KL_M[0][2]*(KL_M[1][0]*KL_M[2][1]-KL_M[1][1]*KL_M[2][0]);
A(det===-1,'визначник −1');
const bfs=from=>{const D={[key(from)]:[]},Q=[from];while(Q.length){const r=Q.shift();for(let i=0;i<3;i++)for(const d of[1,-1]){const n=klStep(r,i,d);if(!(key(n) in D)){D[key(n)]=[...D[key(r)],[i,d]];Q.push(n)}}}return D};
const D0=bfs([0,0,0]);A(Object.keys(D0).length===64,'з початку досяжні всі 64 стани');
A(all.every(r=>key(KL_GOAL) in bfs(r)),'з кожного стану можна дійти до цілі');
A(key(KL_GOAL)==='231'&&KL_SYM[KL_GOAL[0]]==='Хвиля'&&KL_SYM[KL_GOAL[1]]==='Зірка'&&KL_SYM[KL_GOAL[2]]==='Вогонь'&&KL_SYM[0]==='Маяк','ціль — хвиля, зірка, вогонь; маяк — початок');
const path=D0[key(KL_GOAL)];A(path.length>=2,'ціль не за один хід');

/* 6. Панель і замок у грі: лише штатні дії; передумови; збереження на кожному кроці. */
base();goHall();
act('klTurn','0:cw');act('klCheck');A(!hp().rings&&!hp().open,'механізм недоступний до панелі');
Z('panelOpen');A(!hp().panel,'камінь не натиснути, не оглянувши кладку');
Z('seam');reload();Z('panelOpen');A(hp().panel===1,'панель відкрито (без ключа)');
Z('keyIn');A(!hp().keyIn,'без ключа кільця не активувати');
A(localDef('hall').objects.panel.text(hp())===HALL_TXT.panelNoKey&&!/кабінет/i.test(JSON.stringify(HALL_TXT)),'без ключа — лише фізичні ознаки, без назви кімнати');
act('klTurn','0:cw');A(!hp().rings,'кільця не ходять без ключа');
// Ключ із фізичного сховку.
s.f.crab1=1;Z('plate');Z('plateTest');Z('plateLift');drain();reload();
Z('keyIn');A(hp().keyIn===1&&s.odd.keeperkey===1&&key(klRings(hp()))==='000','ключ вставлено й не витрачено; кільця на маяках');
reload();A(hp().keyIn===1&&localCurrent()==='hall','активація зберігається');
// Неправильна перевірка: без штрафу, без змін позицій, без підказки про окремі кільця.
act('klTurn','1:cw');const wr=key(klRings(hp())),x2=XP(),r2=JSON.stringify(s.r);
act('klCheck');A(hp().stuck===1&&key(klRings(hp()))===wr&&XP()===x2&&JSON.stringify(s.r)===r2&&!hp().open,'невірна комбінація: засувка не рухається, без штрафу');
A(klPanelHTML(hp()).includes(KL_STUCK)&&!/правильн|майже|вірн/i.test(klPanelHTML(hp())),'повідомлення без підказки про кільця');
for(let n=0;n<20;n++)act('klCheck');A(!hp().open,'необмежені спроби');
// Скидання.
act('klReset');A(key(klRings(hp()))==='000'&&hp().keyIn===1&&!hp().stuck,'скидання до маяків без втрати ключа');
// Невалідні аргументи.
for(const bad of ['3:cw','0:up','x','',null,'constructor'])act('klTurn',bad);A(key(klRings(hp()))==='000','невалідні повороти ігноруються');
// Перехід до зошита й назад: позиції ті самі.
act('klTurn','2:ccw');const mid=key(klRings(hp()));
act('artOpen','keeperbook');A(s.tab==='journal'&&JN.sel==='keeperbook','з механізму — до зошита');
act('artBack');A(s.tab==='tower'&&localCurrent()==='hall'&&key(klRings(hp()))===mid,'назад до панелі, позиції збережено');
// Reload у журналі: стек повернення тимчасовий і не зберігається; звичайне повторне відкриття зали — ті самі позиції.
act('artOpen','keeperbook');reload();A(s.tab==='journal'&&!JN.stack.length,'reload у журналі скидає тимчасовий стек');
goHall();A(localCurrent()==='hall'&&key(klRings(hp()))===mid&&hp().keyIn===1,'повторне відкриття зали після reload — позиції на місці');
act('noteOpen','keeper');A(s.jt==='notes'&&JN.note==='keeper','з механізму — до нотаток');act('artBack');A(localCurrent()==='hall','назад із нотаток');
// Розв'язання за знайденим шляхом.
act('klReset');const r3=JSON.stringify(s.r),x3=XP();
for(const[i,d]of path){act('klTurn',i+':'+(d>0?'cw':'ccw'));if(Math.random()<.3)reload()}
A(key(klRings(hp()))==='231'&&!hp().open,'кільця на цілі, засувка ще тримає (лише явна перевірка)');
act('klCheck');
A(hp().open===1&&s.mom.filter(m=>m.ref==='zone:keeper').length===1&&XP()===x3&&JSON.stringify(s.r)===r3,'прохід відкрито один раз, без досвіду й ресурсів');
act('klCheck');act('klTurn','0:cw');act('klReset');reload();
A(hp().open===1&&key(klRings(hp()))==='231'&&s.mom.filter(m=>m.ref==='zone:keeper').length===1,'механізм більше не змінюється, прохід не зачиняється');
A(refLinkable('zone:keeper')&&topicFacts('keeper').some(f=>f.id==='keeper.open'),'запис літопису веде до нотаток; факт у нотатках');
// Поріг: вхід, огляди, вихід і повернення.
Z('passage');act('zoneEnter','keeper');A(localCurrent()==='keeper','за стіну');
act('zoneAct','keeper:door');act('zoneAct','keeper:steps');A(s.localProgress.keeper.door===1,'поріг оглядається');
reload();A(localCurrent()==='keeper','reload на порозі');act('zoneBack','keeper');A(localCurrent()==='hall','назад до зали');
act('zoneBack','hall');A(!localCurrent()&&s.tab==='tower','назад до маяка');goHall();act('zoneEnter','keeper');A(localCurrent()==='keeper','повторний вхід');
// Без нового дерева знань і без змін у дослідженнях.
A(typeof RS!=='undefined'&&!RS.some(r=>/keeper|кабінет хранителя/i.test(r.id+r.n)),'дерево досліджень без нових вузлів');

/* 7. Санітизація нових полів (без міграцій старих версій). */
base();s.localProgress.hall={open:1,rings:['x',9,-1],keyIn:'так',panel:0,plateTest:1,niche:1,stuck:5};raw=JSON.stringify(s);load();
A(!hp().open&&!hp().keyIn&&!hp().rings&&!hp().niche&&hp().plate===1,'неможливі поєднання прибрано');
base();s.odd.keeperkey=1;s.f.cache=1;s.localProgress.hall={seam:1,panel:1,keyIn:1,rings:[7,'2',2.5]};raw=JSON.stringify(s);load();
A(key(klRings(hp()))==='000'&&hp().keyIn===1,'зіпсовані позиції — на маяках');
base();s.odd.keeperkey=1;s.f.cache=1;s.localProgress.hall={seam:1,panel:1,keyIn:1,open:1,rings:[0,0,0]};raw=JSON.stringify(s);load();
A(hp().open===1&&key(klRings(hp()))==='231','відкритий прохід лишається відкритим');
let e2='';try{s.localProgress.hall={__proto__:{open:1}};hallSanitize();klPanelHTML(hp())}catch(e){e2=e.message}A(!e2,'дивні об’єкти не ламають');

/* 8. Спойлери: до відповідних фактів немає ні назви механізму, ні відповіді. */
base();goHall();const H0=rLocalZone();
A(!/кільц|засувк|панел|ключ|сховок|ВОГНЕМ/i.test(H0),'на початку в залі — лише звичайні огляди');
A(!/кабінет/i.test(JSON.stringify(LOCAL_ZONES.keeper)),'на порозі не названо кімнати');

console.log('fails',fails);
})();
`);
