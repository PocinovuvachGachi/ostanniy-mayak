/* P4.8.8: підготовка на вході використовує чинний пояс. */
require('../harness')(`(()=>{
let fails=0;const A=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}};
s=fresh();Object.assign(s.f,{crab1:1,looked:1,tideSeen:1});s.tabs.hero=1;s.tabs.shore=1;
s.tab='shore';s.dbgTide='low';s.dlg=[];s.eq.weapon='oar';s.h.hp=4;
s.inv.bandage=9;s.inv.net=4;s.inv.smoke=1;s.inv.oar=1;s.inv.snare=1;s.inv.mussel=1;s.inv.musselsoup=1;s.belt=[];
act('bpop','tz:pools');A(!terrPrepHTML('pools'),'без відкритої торби панелі немає');
s.nv.bag=1;
const state=()=>JSON.stringify([s.inv,s.r,s.h,s.eq,s.arenaHist,terrS('pools').lay,s.cb]);
const old=state();act('terrBelt','pools:add:net');A(!s.belt.length,'при закритій панелі дія недоступна');
act('terrPrep','pools');A(state()===old&&terrPrepSel==='pools','відкриття не генерує арену, не міняє запаси, HP або бій');
let h=terrPrepHTML('pools');
A(h.includes('Здоров’я: 4 /')&&h.includes('Бинт × 5')&&h.includes('Рибальська сітка × 3')&&h.includes('у запасі ще 4')&&h.includes('але не ухилення')&&h.includes('Мідії × 1')&&!h.includes('musselsoup')&&!h.includes('potion')&&!h.includes('add:oar'),'видно тільки належні до поясу наявні речі й бойову кількість');
act('terrBelt','nests:add:smoke');act('terrBelt','pools:add:potion');act('terrBelt','pools:add:oar');
A(!s.belt.length,'не можна змінити чужу картку, почепити відсутню чи непридатну річ');
act('terrBelt','pools:add:bandage');act('terrBelt','pools:add:bandage');act('terrBelt','pools:add:net');act('terrBelt','pools:add:smoke');
A(s.belt.join() === 'bandage,net'&&state()===old,'без дублів, витрат і перевищення кишень');
s.dbgTide='high';act('terrBelt','pools:rem:bandage');A(s.belt.includes('bandage')&&!terrPrepHTML('pools'),'при втраті доступу зміни неможливі');
s.dbgTide='low';act('terrBelt','pools:rem:net');A(s.belt.join()==='bandage','зняття звільняє кишеню');
act('bpop','');act('bpop','tz:pools');A(!terrPrepSel,'повторне відкриття картки не розгортає панель');
const snap=JSON.stringify(s),gi=localStorage.getItem;localStorage.getItem=()=>snap;load();localStorage.getItem=gi;
s.dbgTide='low';s.tab='shore';s.dlg=[];act('terrGo','pools:1');
A(s.cb&&s.cb.beltN.bandage===5&&!s.cb.beltN.net&&s.h.hp===4&&s.inv.bandage===9,'після reload можна відразу почати бій з підготовленим поясом');
act('terrBelt','pools:rem:bandage');A(s.belt.includes('bandage')&&s.cb.beltN.bandage===5,'панель не впливає на пояс посеред бою');
console.log('fails',fails)})()`);
