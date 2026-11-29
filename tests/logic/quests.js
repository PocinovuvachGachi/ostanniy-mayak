/* #170: журнал квестів — покриття GO/SQ, стани, міграція, закріплення, сповіщення, відсутність мутацій у рендері. */
require('../harness.js')(String.raw`
(()=>{
let failures=0;
const A=(ok,m)=>{if(!ok){failures++;console.log('FAIL',m)}};
let raw,now=Date.now();
Date.now=()=>now;
localStorage.getItem=()=>raw;
localStorage.setItem=(k,v)=>{raw=v};
const drain=()=>{while(s.dlg.length)act('dlgok')};
const snap=()=>JSON.stringify(s);

// Реєстр: унікальні ID, повне покриття 21 GO і 23 SQ рівно один раз.
const objs=QUESTS.flatMap(qObjs),ids=[...QUESTS.map(q=>q.id),...objs.map(o=>o.id)];
A(new Set(ids).size===ids.length,'унікальні ID ліній і цілей');
const go=objs.filter(o=>o.go!=null).map(o=>o.go).sort((a,b)=>a-b),sq=objs.filter(o=>o.sq!=null).map(o=>o.sq).sort((a,b)=>a-b);
A(GO.length===21&&go.join()===GO.map((_,i)=>i).join(),'усі 21 GO покрито рівно раз');
A(SQ.length===23&&sq.join()===SQ.map((_,i)=>i).join(),'усі 23 SQ покрито рівно раз');
A(QUESTS.every(q=>QCATS.some(c=>c[0]===q.cat)),'кожна лінія має категорію');

// Новий гравець: лише початкова лінія, автоматичне закріплення один раз.
s=fresh();s.tabs.journal=1;s.tab='journal';s.jt='goals';
const before=snap();questsHTML();questPanelHTML();questKeys();rJournal();
A(snap()===before,'рендер і читання не змінюють стан');
questTick();
A(qjs().pin.join()==='main.ember'&&QUESTS.filter(qLineVis).map(q=>q.id).join()==='main.ember','на старті видно й закріплено лише «Жарина й берег»');
const html=questsHTML();
A(html.includes('Не дай жарині згаснути')&&!html.includes('вогнище')&&!html.includes('Мартин')&&!html.includes('Причал')&&!html.includes('Остап'),'без майбутніх назв і цілей');
questUnpin('main.ember');questTick();A(!qjs().pin.length,'після відкріплення не повертається');

// Ціль за ціллю; повідомлення без повторів.
s.log=[];s.f.looked=1;questTick();
A(qState(QBY['main.ember'])==='active'&&questsHTML().includes('вогнище'),'наступна відома ціль');
const n1=s.log.length;questTick();questTick();A(s.log.length===n1,'повторна оцінка не повторює сповіщень');
A(s.log.some(l=>l.m.includes('виконано. Далі')),'ненав’язливе повідомлення: виконано й наступна ціль разом');
save();load();questTick();A(s.log.length===n1,'reload не повторює сповіщень');

// Очікування продовження й пізніше відновлення.
s.b.hearth=1;questTick();
A(qState(QBY['main.ember'])==='wait'&&!questPanelHTML(),'усе відоме виконано — очікує продовження');
questPin('main.ember');A(!qjs().pin.length,'очікуючу не закріпити як активну');
s.f.rodPlan=1;questTick();A(qState(QBY['main.ember'])==='active','продовження відновлює активний стан');

// Паралельні лінії, закріплення до трьох, четверта — пояснення.
s=fresh();s.tabs.journal=1;questTick();questUnpin('main.ember');
Object.assign(s.met,{hanna:1,myron:1,levko:1,tymish:1});questTick();
['task.herbs','side.riddle-levko','side.riddle-tymish'].forEach(questPin);
A(qjs().pin.length===3,'три закріплення');
s.log=[];questPin('side.rumours');A(qjs().pin.length===3&&!qjs().pin.includes('side.rumours')&&s.log[0]?.m.includes('щонайбільше'),'четверте — пояснення без витіснення');
questUnpin('side.riddle-tymish');questPin('side.rumours');A(qjs().pin.includes('side.rumours'),'заміна вручну');
s.r.herb=3;let p=questPanelHTML();A(p.includes('маєш 3')&&p.includes('Квести · 3'),'панель: лічильник і кількість');
qjs().panel=1;A(questPanelHTML().includes('Квести · 3')&&!questPanelHTML().includes('маєш'),'згорнута панель — лише кількість');
s.f.herbsDone=1;questTick();A(!qjs().pin.includes('task.herbs')&&qState(QBY['task.herbs'])==='done','завершене завдання звільняє місце');
s.r.herb=0;A(qState(QBY['task.herbs'])==='done','витрата ресурсу не скасовує історію');
s.cb={};A(!questPanelHTML(),'у бою панелі немає');s.cb=null;

// Відкрити запис із панелі: правильна категорія, розгорнуто.
questOpen('side.rumours');A(s.tab==='journal'&&s.jt==='goals'&&qjs().cat==='side'&&qjs().open['side.rumours'],'deep-link у потрібну категорію');
questCat('task');A(questsHTML().includes('Завершені (1)')&&!questsHTML().includes('Трави для Ганни</button>'),'завершені — згорнутий розділ');
questArch('task');A(questsHTML().includes('Трави для Ганни'),'архів розгортається');
questCat('personal');A(questsHTML().includes('Поки що тут порожньо'),'особисті порожні до #168');

// Старі збереження: ранні й пізні; без закріплень, повідомлень і повторного активування.
const old=(set)=>{s=fresh();set();delete s.qj;s.log=[];raw=JSON.stringify(s);load();questTick();return s.log.length};
A(old(()=>{s.tabs.journal=1;s.f.looked=1;s.b.hearth=1})===0&&!qjs().pin.length&&qjs().done['q.hearth'],'ранній старий сейв: мовчки, без закріплення');
A(old(()=>{Object.assign(s.tabs,{journal:1,hero:1,tower:1});Object.assign(s.f,{looked:1,rod:1,crab1:1,fordSeen:1,fordDone:1,zinovii:1,deckSeen:1,rats:1,drown1:1,horpyna:1,mlaNote:1,siege1:1});
  s.b.hearth=1;s.c.fish=5;Object.assign(s.floors,{work:1,gallery:1});s.localProgress={deck:{hatch:1,openHatch:1}};s.pages.push(2);s.met.hanna=1})===0,'перехід I→II: без сповіщень');
A(qState(QBY['main.ember'])==='done'&&qState(QBY['main.light'])==='active'&&questsHTML().includes('Вогонь маяка'),'етап I завершено, лінія світла триває');
A(old(()=>{Object.assign(s.tabs,{journal:1});s.f.won=1;s.f.won2=1;s.met.marta=1;s.mst.zakhar=1;s.f.schooner=1;s.f.monGate=1;s.disc.monastery=1})===0&&qState(QBY['main.mla'])==='done','пізній сейв: завершено без повторних нагород');
// Невалідні налаштування.
s=fresh();s.qj={pin:['x','main.ember','main.ember','a','b','c'],cat:'zzz',seen:[],done:null};raw=JSON.stringify(s);load();
A(qjs().pin.join()==='main.ember'&&qjs().cat==='main'&&typeof qjs().seen==='object'&&!Array.isArray(qjs().seen),'невідомі/дубльовані ID і поля виправлено');
// Секрет не маркується: відсутні цілі без явної зачіпки.
s=fresh();s.tabs.journal=1;questTick();A(!QBY['side.navigator']||!qLineVis(QBY['side.navigator']),'загадка штурмана прихована до дверей');
s.f.rats=1;s.localProgress={hold:{navDoor:1}};questTick();A(qLineVis(QBY['side.navigator'])&&!questsHTML().includes('Якір'),'після дверей — лише відома зачіпка');

console.log('fails',failures);
})();
`);
