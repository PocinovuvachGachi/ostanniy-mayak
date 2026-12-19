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
s.met.yarema=1;questTick();['task.crate','side.riddle-levko','side.riddle-tymish'].forEach(questPin);
A(qjs().pin.length===3,'три закріплення');
s.log=[];questPin('main.light');A(qjs().pin.length===3&&!qjs().pin.includes('main.light')&&s.log[0]?.m.includes('щонайбільше'),'четверте — пояснення без витіснення');
qjs().cat='main';A(questsHTML().includes('спершу відкріпи один')&&!questsHTML().includes('data-a="qPin" data-i="main.light"'),'у журналі ліміт пояснено текстом, а не вимкненою кнопкою');
questUnpin('side.riddle-tymish');questPin('main.light');A(qjs().pin.includes('main.light'),'заміна вручну');
s.r.herb=3;let p=questPanelHTML();A(p.includes('маєш 3')&&p.includes('Завдання · 3'),'панель: лічильник і кількість');
A(p.includes('ще ')&&p.includes('у журналі'),'решту цілей видно як «ще N — у журналі»');
qjs().panel=1;A(questPanelHTML().includes('Завдання · 3')&&!questPanelHTML().includes('маєш'),'згорнута панель — лише кількість');qjs().panel=0;
s.f.crateDone=1;questTick();A(!qjs().pin.includes('task.crate')&&qState(QBY['task.crate'])==='done','завершене завдання звільняє місце');
s.f.herbsDone=1;questTick();s.r.herb=0;A(qObjDone(QBY['main.light'].parts[0].obj.find(o=>o.id==='q.herbs')),'витрата ресурсу не скасовує історію');
s.cb={};A(!questPanelHTML(),'у бою панелі немає');s.cb=null;

// Відкрити запис із панелі: одразу велика картка цього квесту.
questOpen('side.riddle-levko');A(s.tab==='journal'&&s.jt==='goals'&&QJ.sel==='side.riddle-levko'&&JN.focus==='q-det-h','deep-link одразу відкриває картку');
let H=questsHTML();A(H.includes('class="qj has-sel"')&&H.includes('id="q-side.riddle-levko"')&&H.includes('id="q-det-h"'),'картка вибраного квесту');
// Компактний список: рядки без розгорнутих описів, тип — піктограмою й назвою, статус — текстом.
questCat('all');H=questsHTML();
A((H.match(/data-a="qSel"/g)||[]).length===QUESTS.filter(q=>qLineVis(q)&&qState(q)!=='done').length,'у списку всі відкриті квести рядками');
A(!H.includes('<details class="qpart">')||(H.match(/class="qdet-a/g)||[]).length===1,'розгорнута лише одна картка');
A(H.includes('qgh qc-main')&&H.includes('Головні')&&H.includes('qgh qc-side')&&H.includes('Другорядні')&&H.includes('q_main'.length?'qrow qc-side':''),'групи за типом із назвою');
// Завершені — окремий архів.
A(H.includes('data-a="qCat" data-i="done"')&&!H.includes('data-i="task.crate"'),'завершене — не в списку відкритих, а в архіві');
questCat('done');H=questsHTML();A(H.includes('data-i="task.crate"')&&H.includes('завершено'),'архів завершених доступний');
act('qSel','task.crate');H=questsHTML();A(H.includes('Ящик Яреми')&&H.includes('id="q-task.crate"'),'завершений квест читається');
act('qBack');A(!QJ.sel&&JN.focus==='qr-task.crate','назад до списку з фокусом на рядку');
// Типів без записів немає (особисті до #168).
A(!questsHTML().includes('data-i="personal"'),'порожній тип не показується');
// Вибір не в сейві; reload і нова гра скидають.
act('qSel','main.light');save();load();A(!QJ.sel&&!raw.includes('"sel"'),'вибір квесту не зберігається й скидається при завантаженні');
// Давні поля розгортання лишаються сумісними.
A(typeof qjs().open==='object'&&typeof qjs().arch==='object','давні open/arch збережено');

// Старі збереження: ранні й пізні; без закріплень, повідомлень і повторного активування.
const old=(set)=>{s=fresh();set();delete s.qj;s.log=[];raw=JSON.stringify(s);load();questTick();return s.log.length};
A(old(()=>{s.tabs.journal=1;s.f.looked=1;s.b.hearth=1})===0&&!qjs().pin.length&&qjs().done['q.hearth'],'ранній старий сейв: мовчки, без закріплення');
A(old(()=>{Object.assign(s.tabs,{journal:1,hero:1,tower:1});Object.assign(s.f,{looked:1,rod:1,crab1:1,fordSeen:1,fordDone:1,zinovii:1,deckSeen:1,rats:1,drown1:1,horpyna:1,mlaNote:1,siege1:1});
  s.b.hearth=1;s.c.fish=5;Object.assign(s.floors,{work:1,gallery:1});s.localProgress={deck:{hatch:1,openHatch:1}};s.pages.push(2);s.met.hanna=1})===0,'перехід I→II: без сповіщень');
A(qState(QBY['main.ember'])==='done'&&qState(QBY['main.light'])==='active','етап I завершено, лінія світла триває');
A(old(()=>{Object.assign(s.tabs,{journal:1});s.f.won=1;s.f.won2=1;s.met.marta=1;s.mst.zakhar=1;s.f.schooner=1;s.f.monGate=1;s.disc.monastery=1})===0&&qState(QBY['main.mla'])==='done','пізній сейв: завершено без повторних нагород');
// Невалідні налаштування.
s=fresh();s.qj={pin:['x','main.ember','main.ember','a','b','c'],cat:'zzz',seen:[],done:null};raw=JSON.stringify(s);load();
A(qjs().pin.join()==='main.ember'&&qjs().cat==='all'&&typeof qjs().seen==='object'&&!Array.isArray(qjs().seen),'невідомі/дубльовані ID і поля виправлено');
// Секрет не маркується: відсутні цілі без явної зачіпки.
s=fresh();s.tabs.journal=1;questTick();A(!QBY['side.navigator']||!qLineVis(QBY['side.navigator']),'загадка штурмана прихована до дверей');
s.f.rats=1;s.localProgress={hold:{navDoor:1}};questTick();A(qLineVis(QBY['side.navigator'])&&!questsHTML().includes('Якір'),'після дверей — лише відома зачіпка');

// Розділ не завершується передчасно: hearth виконано, а rod ще не відкрито.
s=fresh();s.tabs.journal=1;questTick();s.log=[];s.f.looked=1;questTick();s.b.hearth=1;questTick();
const ember=QBY['main.ember'].parts[0];
A(!qPartDone(ember)&&!qjs().done['P:main.ember:ember']&&!s.log.some(l=>l.m.includes('розділ')),'розділ «Жарина» не завершено до вудки');
A(!questsHTML().includes('<summary>Жарина'),'розділ не згорнуто як виконаний');
s.f.rodPlan=1;s.f.rod=1;s.c.fish=1;questTick();A(qjs().done['P:main.ember:ember']&&s.log.some(l=>l.m.includes('розділ «Жарина» завершено')),'тепер розділ завершено й повідомлено');
// Нестандартний порядок і міграція хибних P:.
s=fresh();s.tabs.journal=1;s.qj.sync=1;s.qj.done['P:main.ember:ember']=1;s.f.looked=1;raw=JSON.stringify(s);s.log=[];load();
const logN=s.log.length;questTick();A(!qjs().done['P:main.ember:ember']&&!s.log.slice(0,s.log.length-logN).some(l=>/розділ/.test(l.m)),'хибну позначку розділу прибрано мовчки');
// Обов'язковість за кодом: трави Ганни (ключ, запис 5, печера), чутки, сіті, човен, склеп, брама.
const need=id=>QUESTS.flatMap(qObjs).find(o=>o.id===id).need;
A(['q.herbs','q.rumours','q.nets','q.boat','q.crypt','q.mongate','q.zinovii','q.tracks','q.drown','q.horpyna'].every(x=>need(x)==='req'),'обов’язкові доручення позначено req');
A(['q.riddle-levko','q.crate','q.olesya','q.severyn','q.kindrat','q.ustyna','q.settlers','q.mill','q.cove'].every(x=>need(x)==='opt'),'альтернативні шляхи лишаються opt');
A(QBY['main.light'].parts[0].obj.some(o=>o.id==='q.herbs')&&!QBY['task.herbs'],'трави — у головній лінії');
// Спойлери старих SQ: склеп і надгробок — лише після відвідин рифу.
s=fresh();s.tabs.journal=1;s.disc.reef=1;questTick();A(!questsHTML().includes('склеп')&&!qLineVis(QBY['side.grave']),'риф лише відкрито — без склепу й надгробка');
s.visited.reef=1;questTick();A(qLineVis(QBY['side.grave']),'після відвідин — надгробок');
// Індикатори: спільне джерело, req перемагає, лише активні й відомі.
s=fresh();s.tabs.journal=1;s.f.looked=1;s.seen.wood=1;questTick();
const m=questMarkTargets();A(m.get('bld|hearth')==='req'&&!m.has('craft|rod'),'позначка лише на поточній відомій дії');
s.met.tymish=1;questTick();A(questMarkTargets().get('la|village.boy.riddle')==='opt','необов’язкові теж мають тиху позначку без закріплення');
s.met.levko=1;s.f.herbsDone=1;questTick();A(questMarkTargets().get('la|village.tavern.riddle')==='req','загадка Левка відкриває печеру — для чуток вона обов’язкова альтернатива');
// Гарячі точки: мапа mp:<місце>, локація lc:<точка> лише у своїй локації й лише з доступною дією.
s=fresh();s.tabs.journal=1;Object.assign(s.f,{looked:1,fordDone:1,horpyna:1,drown1:1,tracks:1,rats:1,deckSeen:1,siege1:1,mlaNote:1,fordSeen:1,zinovii:1,rod:1,crab1:1});
s.b.hearth=1;s.c.fish=1;Object.assign(s.floors,{work:1,gallery:1});s.localProgress={deck:{hatch:1,openHatch:1}};s.tabs.hero=1;questTick();
A(!questMarkTargets().has('bpop|mp:chaika'),'мапа не веде до ще невідомого корабля');
s.met.levko=1;s.disc.chaika=1;questTick();
A(questMarkTargets().get('bpop|mp:chaika')==='req','мапа-сцена: mp:chaika');
s.pages.push(2);s.met.hanna=1;s.r.herb=6;questTick();
A(!questMarkTargets().has('bpop|lc:hut'),'поза Причалом точка хати не позначається');
s.at='village';A(questMarkTargets().get('bpop|lc:hut')==='req','у Причалі: хата Ганни з доступною дією «Віддати трави»');
s.f.herbsDone=1;s.done['village.hut.give']=1;questTick();A(!questMarkTargets().has('la|village.hut.give'),'після трав позначка дії зникає');
s.cb={};A(!questMarkTargets().size,'у бою позначок немає');s.cb=null;

console.log('fails',failures);
})();
`);
