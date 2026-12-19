/* Розділ II до сутички не обіцяє її; завершення лишається подією літопису. */
require('../harness.js')(`
let fails=0;function A(cond,msg){if(!cond){fails++;console.log('FAIL '+msg)}}
s=fresh();s.floors.work=1;storyCheck(false);
const early=rChron(),journal=rJournal();
A(early.includes('Берег під маяком')&&!early.includes('Зустріч у прибої')&&!early.includes('виліз краб'),'нейтральний заголовок відкритого розділу, без майбутньої події');
A(journal.includes('Завдання')&&!/квест/iu.test(journal)&&TAGN.quest==='завдання','журнал має нову назву й старий ключ');
s.tabs.hero=1;storyCheck(false);
const after=rChron();
A(after.includes('Зустріч у прибої')&&after.includes('виліз краб')&&!/перша кров/iu.test(after),'подію видно лише після сутички');
s.floors.gallery=1;storyCheck(false);
A(s.chs.includes('c2')&&s.mom.some(m=>m.k==='chap'&&m.cid==='c2'&&m.n.includes('Берег під маяком')),'завершений розділ залишає канонічний запис');
console.log('fails',fails)
`);
