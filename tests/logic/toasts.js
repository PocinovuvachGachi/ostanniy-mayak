/* Сповіщення внизу (баг автора 01.12.2026): «✕» на одному закриває лише його, навіть коли кілька повідомлень
   прийшли з однієї дії в ту саму мілісекунду; старі сейви з однаковими мітками — так само по одному. */
require('../harness.js')(String.raw`
(()=>{
let fails=0;const A=(ok,msg)=>{if(!ok){fails++;console.log('FAIL',msg)}};
let now=Date.now();Date.now=()=>now;
s=fresh();
say('Перше','info');say('Друге','find');say('Третє','story');
const ats=s.log.slice(0,3).map(x=>x.at);
A(new Set(ats).size===3,'три повідомлення в ту саму мілісекунду мають різні мітки '+ats);
A(toastList(now).length===3,'видно три сповіщення');
const mid=s.log[1];act('tclose',mid.at+'|'+mid.t+'|'+mid.m.length);
A(mid.cl&&!s.log[0].cl&&!s.log[2].cl&&toastList(now).length===2,'закрито лише одне');
// Повтор того самого повідомлення зливається в ×N і теж закривається окремо.
say('Третє','story');A(s.log[0].n===2&&toastList(now).length===2,'повтор зливається');
act('tclose',s.log[0].at+'|story|'+s.log[0].m.length);A(s.log[0].cl&&toastList(now).length===1,'злите закривається одне');
// Старий сейв: однакові мітки в різних записах.
s.log=[{m:'А',t:'info',at:now-5},{m:'Бб',t:'find',at:now-5},{m:'Ввв',t:'info',at:now-5}];
act('tclose',(now-5)+'|find|2');A(!s.log[0].cl&&s.log[1].cl&&!s.log[2].cl,'старі однакові мітки: закрито лише вибране');
act('tclose',String(now-5));A(s.log.filter(x=>x.cl).length===2,'стара кнопка без типу закриває одне, а не всі');
console.log('fails',fails);
})();
`);
