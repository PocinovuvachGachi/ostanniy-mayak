/* Сповіщення внизу (баг автора 01.12.2026, рев'ю #188): кожен запис журналу має стабільний унікальний id.
   «✕» закриває саме натиснуте навіть за однакових часу, типу й довжини; DOM-ключ не плутає записи з однаковим початком;
   злиття ×N і порядок; показ лише за дією і не повертається після reload. */
require('../harness.js')(String.raw`
(()=>{
let fails=0;const A=(ok,msg)=>{if(!ok){fails++;console.log('FAIL',msg)}};
let now=1.79e12;Date.now=()=>now;let raw=null;
localStorage.getItem=()=>raw;localStorage.setItem=(k,v)=>{raw=v};
const reload=()=>{save();load()};
const vis=()=>toastList(now).map(x=>x.m);
const notice=(...args)=>withActionNotice(()=>say(...args));

// 1. Три події однієї дії в ту саму мілісекунду.
s=fresh();
notice('Перше','info');notice('Друге','find');notice('Третє','story');
const ids=s.log.slice(0,3).map(x=>x.id);
A(new Set(ids).size===3&&ids.every(Number.isInteger),'унікальні id '+ids);
A(s.log.slice(0,3).every(x=>x.at===now),'час запису не зсувається (хронологія як раніше)');
A(vis().join()==='Перше,Друге,Третє','порядок показу: старіше вгорі '+vis());
act('tclose',String(s.log[1].id));
A(s.log[1].cl&&!s.log[0].cl&&!s.log[2].cl&&vis().join()==='Перше,Третє','закрито лише «Друге»');

// 2. Точна колізія з рев'ю: однаковий час, тип і довжина тексту.
s.log=[{m:'Друга подія',t:'find',at:1000},{m:'Перша подія',t:'find',at:1000}];logIds();
A(s.log[0].id!==s.log[1].id&&s.log[1].id<s.log[0].id,'міграція: старший запис має менший id');
act('tclose',String(s.log[0].id));
A(s.log[0].cl&&!s.log[1].cl,'натиснуто другу подію — закрито саме її, перша лишилась');
A(s.log[0].m==='Друга подія','текст закритого запису — той, що натиснули');

// 3. Однаковий початок 24 символів, різний час: різні DOM-ключі (rToast ключує за id).
s=fresh();
notice('Знайдено стародавній предмет А','find');now+=500;notice('Знайдено стародавній предмет Б','find');
const L=toastList(now).filter(x=>/предмет/.test(x.m));
A(L.length===2&&L[0].id!==L[1].id,'два записи з однаковим початком — два різні id');

// 4. Повтор зливається в ×N, лишає id, оновлює час показу.
s=fresh();notice('Плавник','find');const id0=s.log[0].id;now+=3000;notice('Плавник','find');
A(s.log[0].id===id0&&s.log[0].n===2&&s.log[0].at===now,'×2: той самий id, час оновлено');
A(toastList(now+toastMs('find')-10).some(x=>x.id===id0)&&!toastList(now+toastMs('find')+10).some(x=>x.id===id0),'тривалість показу не змінено');
act('tclose',String(id0));A(s.log[0].cl&&!vis().includes('Плавник'),'злите закривається');
notice('Плавник','find');A(s.log[0].id!==id0&&!s.log[0].n,'після закриття — новий запис із новим id');

// 5. Reload: id і закриті стани зберігаються; нові id далі за лічильником.
s=fresh();notice('А1','info');notice('Б1','info');act('tclose',String(s.log[0].id));
const before=s.log.map(x=>x.id+':'+(x.cl||0)).join();reload();
A(s.log.map(x=>x.id+':'+(x.cl||0)).join()===before,'reload зберігає id і закриття');
A(vis().length===0,'reload не відтворює плашки з журналу');
const mx=Math.max(...s.log.map(x=>x.id));notice('В1','info');A(s.log[0].id===mx+1,'після reload id продовжують лічильник');

// 6. Старий сейв без id (і з дублями id): reload мігрує, а натискання закриває одне.
s=fresh();s.log=[{m:'Ввв',t:'info',at:5},{m:'Бб',t:'find',at:5},{m:'А',t:'info',at:5},'рядок зі старого формату'];delete s.logId;
raw=JSON.stringify(s);load();
A(s.log.every(x=>Number.isInteger(x.id))&&new Set(s.log.map(x=>x.id)).size===4,'старий сейв: усі записи отримали різні id');
A(s.log.map(x=>x.id).join()==='4,3,2,1','id ростуть від найстаршого запису');
s.log[1].id=s.log[0].id;logIds();A(new Set(s.log.map(x=>x.id)).size===4,'дублікати id розводяться');
act('tclose',String(s.log[1].id));A(s.log.filter(x=>x.cl).length===1&&s.log[1].cl,'старий сейв: закрито одне');
act('tclose','1000|find|11');A(s.log.filter(x=>x.cl).length===1,'кнопка старого формату нічого не закриває масово');

// 7. Той самий текст пізніше (між ними інша подія — не злито): видно одне сповіщення; «✕» закриває й приховану копію.
s=fresh();notice('Знахідка','find');notice('Інше','info');notice('Знахідка','find');
A(vis().filter(m=>m==='Знахідка').length===1,'повтор тексту — одне сповіщення');
act('tclose',String(s.log[0].id));A(!vis().includes('Знахідка')&&vis().includes('Інше'),'закрите не повертається старішою копією, інше лишається');

// 8. Фонове не стає плашкою, не підживлює стару і не перекриває бій.
s=fresh();notice('Ресурс','find');const old=s.log[0],shownAt=old.at;now+=1000;say('Ресурс','find');say('Минув час','lvl');
A(s.log[0].m==='Минув час'&&s.log[2]===old&&old.at===shownAt&&!old.n&&vis().join()==='Ресурс','фон лише журналюється');
startFight('hold','x');notice('У бою','find');
A(!vis().length&&s.log[0].m==='У бою','у бою світова плашка не показується, але журнал цілий');
withActionNotice(()=>{s.cb=null;say('Завершення бою','fight')});
A(vis().length===0,'вихід із бою не відтворює старі й бойові плашки');
notice('Нова дія','info');A(vis().join()==='Нова дія','нова дія після бою має відгук');
console.log('fails',fails);
})();
`);
