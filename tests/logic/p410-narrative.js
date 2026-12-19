/* Що бачить гравець до відкриття факту, після поразки та після перемоги. */
require('../harness.js')(`
let fails=0;function A(cond,msg){if(!cond){fails++;console.log('FAIL '+msg)}}
const setShore=()=>{s=fresh();s.tabs.shore=1;s.tabs.journal=1;s.tab='shore';s.f.crabWarn=1};
const journal=(tab,task)=>{s.jt=tab;if(task)questSel(task);return rJournal()};
const getQ=id=>QUESTS.flatMap(q=>q.parts.flatMap(p=>p.obj)).find(o=>o.id===id);

setShore();s.f.looked=1;s.b.hearth=1;s.pages=[1];s.tabs.tower=1;storyCheck(false);
const early=rChron();
A(early.includes('Берег під маяком')&&!early.includes('Зустріч у прибої')&&!early.includes('виліз краб'),'нейтральний заголовок відкритого розділу, без майбутньої події');
A(s.dlg.some(d=>d.chap&&d.no===1&&!d.body.includes('вимиває уламки')),'кінець розділу I не переказує майбутнє');
A(journal('goals').includes('Завдання')&&!/квест/iu.test(journal('goals'))&&TAGN.quest==='завдання','журнал має нову назву й старий ключ');
s.dlg=[];startFight('crab1','crab1');lose();storyCheck(false);questSync();
A(s.tabs.hero&&!s.f.crab1&&firstCrabWaiting(),'після поразки герой і повторна сутичка доступні');
A(!rChron().includes('Ти відбився')&&!journal('story').includes('Ти відбився')&&!qObjVis(getQ('q.gallery')),'поразка не записується як перемога й не відкриває завдання Оглядової');
s.bts.crab=1;mom('beat','Зустріч у прибої','Ти відбився.',null,0,'c2');
A(chronMigrate()&&!s.bts.crab&&!rChron().includes('Ти відбився'),'прибирається давній хибний запис; Герой лишається доступний');
s.dlg=[];startFight('crab1','crab1');win();storyCheck(false);
const after=rChron();
A(s.f.crab1&&after.includes('Зустріч у прибої')&&after.includes('виліз краб')&&!/перша кров/iu.test(after),'подію видно після перемоги');
s.floors.work=1;
A(!qObjVis(getQ('q.gallery')),'сама майстерня ще не відкриває завдання Оглядової');
s.f.horpyna=1;A(qObjVis(getQ('q.gallery')),'завдання Оглядової видно після порятунку Горпини');
s.floors.gallery=1;storyCheck(false);
A(s.chs.includes('c2')&&s.mom.some(m=>m.k==='chap'&&m.cid==='c2'&&m.n.includes('Берег під маяком')),'завершений розділ залишає канонічний запис');
A(journal('story').includes('За протокою')&&!/Уламки чужого корабля|Гнилий Причал/.test(journal('story')),'розділ III не називає невідомі корабель і Причал');
A(s.dlg.some(d=>d.chap&&d.no===2&&!d.body.includes('Перші вогні за водою'))&&!qLineVis(QBY['main.light']),'кінець розділу II не переказує наступний розділ і не видає наступну лінію');
s.disc.village=1;A(journal('story').includes('Гнилий Причал')&&qLineVis(QBY['main.light']),'відомий Причал називається у сюжеті й відкриває наступну лінію');
A(!qObjVis(getQ('q.chaika')),'лінія уламків не випереджає розмову на Причалі');
s.met.levko=1;A(qObjVis(getQ('q.chaika')),'після розмови відкривається завдання пошуку уламків');

setShore();s.f.zinovii=1;s.f.deckSeen=1;s.localProgress.deck={hatch:1,beamMoved:1,openHatch:1};
A(journal('goals','main.ember').includes('Освітити й оглянути трюм')&&!journal('goals','main.ember').includes('пацюками'),'у темному трюмі журнал не називає ворога');
s.localZone='deck';A(!localEnter('hold'),'без світла в трюм не можна');
s.inv.lamp=1;s.eq.light='lamp';s.localZone='deck';s.dlg=[];
A(localEnter('hold')&&journal('goals','main.ember').includes('Упоратися з пацюками'),'реальний вхід зі світлом відкриває відомого ворога');

const setSiege=()=>{setShore();s.tabs.hero=1;s.f.fordSeen=1;s.f.mlaNote=1;s.f.horpyna=1;s.floors.gallery=1;s.raid=1};
setSiege();raidResolve(true);lose();
A(s.f.siege1&&!s.c.raids&&s.mom.some(m=>m.n==='Перша облога: маяк уцілів')&&!s.mom.some(m=>m.n==='Перша облога відбита'),'літопис фіксує наслідки поразки, а не перемогу');
A(qText(getQ('q.siege'))==='Пережити перший напад Мли.'&&qObjDone(getQ('q.siege'))&&fordSignalReady(),'після поразки збережено природне продовження');
s.dlg=[];A(fordSignal()&&s.dlg[0]?.body.includes('ліхтар біля броду')&&!s.dlg[0]?.body.includes('ліхтар на оглядовій'),'відповідь починається і описується біля броду');

setSiege();raidResolve(true);win();
A(s.f.siege1&&s.c.raids===1&&s.mom.some(m=>m.n==='Перша облога відбита')&&fordSignalReady(),'перша перемога має власний запис і відкриває той самий шлях');

setSiege();s.f.siege1=1;s.f.signal=1;s.ford={poles:1,steps:1,rope:1};s.def.brazier=1;
raidResolve(true);const testWolf=mkUnit('wolf',1,1,1),rate=DEF.find(x=>x.id==='brazier').d;
s.on.brazier=false;s.r.oil=20;
const ordinary=evaOf(testWolf);
A(!brazierBurning()&&ordinary===20&&rate(1).includes('вимкнено'),'вимкнені жаровні не зменшують ухилення, навіть маючи паливо');
s.on.brazier=true;s.r.oil=0;A(!brazierBurning()&&evaOf(testWolf)===ordinary&&rate(1).includes('Бракує олії'),'порожні жаровні не зменшують ухилення');
s.r.oil=6;A(!brazierBurning()&&evaOf(testWolf)===ordinary&&rate(1).includes('зберігаються для ліхтаря'),'резерв ліхтаря не є пальним для жаровень');
s.r.oil=7;A(brazierBurning()&&evaOf(testWolf)===ordinary-20&&rate(1).includes('горять'),'горючі жаровні зменшують ухилення лише за наявності надлишку');
console.log('fails',fails);
`);
