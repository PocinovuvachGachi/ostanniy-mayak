/* P4.8.3 (#214, рев'ю #215): фази вправ стійок, ціна на момент прийняття, прогноз при часткових зарядах,
   послідовне поглинання Больовим порогом і щитом, неминучі зони, майстерний бонус, межі ОД. */
require('../harness.js')(`(()=>{
let fails=0;
function check(ok,label){if(!ok){fails++;console.log('FAIL',label)}}
// Арена без укриттів; кожен краб впритул, фокус 20 — атака гарантована, якщо її не перехопили реакцією.
function fight(n=1,focus=20){
  s=fresh();s.f.crab1=1;startFight('rats','test');const c=s.cb;
  c.hx=2;c.hy=1;c.map=['.......','.......','.......'];c.hidden=0;
  c.u=[[1,1],[3,1],[2,0],[2,2]].slice(0,n).map(([x,y])=>{const u=mkUnit('crab',x,y,1);u.focus=focus;u.step=0;return u});
  setGrid(c);c.sel=0;return c;
}
const hit=c=>foeDamage(c,c.u[0],uIntent(c.u[0])[1],false,true);

// 1. Покращення посеред фази: подія, що завершила рівень 0, не зараховується у вправу рівня 1.
{let c=fight(4);s.h.a.con=7;s.h.practice={guard:20-1};c.ap=8;const d=hit(c);
 s.h.hp=s.h.max=999;act('c_guard');
 const absorbed=Math.min(8*2,4*d);
 check(s.h.stances?.guard>=1,'рівень 1 опановано сумарним поглинанням');
 // 4 атаки за фазу: перша добирає рівень 0, ще 3 — вправа рівня 1 (якщо щита вистачило на всі).
 const hitsAfter=Math.min(4,Math.ceil(absorbed/d))-1;
 check((s.h.stances.guard===2)===(hitsAfter>=3),'вправа рівня 1 рахує лише удари після покращення: '+hitsAfter+' → '+s.h.stances.guard);
}
// 1б. Рівно три поглинуті удари, перший з яких завершує рівень 0: рівень 2 ще не опановано.
{let c=fight(3);s.h.a.con=7;s.h.practice={guard:19};c.ap=8;s.h.hp=999;act('c_guard');
 check(s.h.stances?.guard===1,'три удари, один з яких — рівень 0: лише рівень 1');}
// 2. Удари різних фаз не складаються у вправу «три за фазу».
{let c=fight(2);s.h.a.con=7;s.h.stances={guard:1};s.h.practice={guard:20};c.ap=8;s.h.hp=999;
 act('c_guard');check(s.h.stances.guard===1,'дві атаки фази — ще не рівень 2');
 c.ap=8;act('c_guard');check(s.h.stances.guard===1,'дві й дві атаки різних фаз не складаються');
 check(c.stancePhase===null,'лічильник фази очищено на початку ходу');}
// 3. Ціна щита фіксується на момент прийняття: покращення посеред фази не збільшує поточний запас.
{let c=fight(4);s.h.a.con=7;s.h.practice={guard:19};c.ap=3;s.h.hp=999;
 const start=stanceYield('guard',3);check(start===6,'рівень 0: 2 щита за ОД');
 const d=hit(c),hp0=s.h.hp;act('c_guard');
 check(hp0-s.h.hp===Math.max(0,4*d-start),'втрата HP відповідає запасу на момент прийняття');}
// 4. Прогноз при часткових зарядах ухилення: порядок атак і сума гарантії.
// Після першого учасника наступні атаки умовні (P4.8.2), тому вони «можливі».
{let c=fight(2);const d=hit(c);c.dodges=1;
 const f=cbForecast(c);check(f.certain===0&&f.possible===d,'один заряд на дві атаки: гарантовано 0, можливо до однієї атаки');
 const hp0=s.h.hp;s.h.a.dex=4;s.f.drown1=1;c.dodgeRank=0;
 for(const u of c.u.slice())enemyAct(c,u);const lost=hp0-s.h.hp;
 check(lost===d&&!c.dodges&&lost>=f.certain&&lost<=f.certain+f.possible,'фактично: перша ухилена, друга влучила — у межах прогнозу');}
{let c=fight(1);const d=hit(c);
 check(cbForecast(c,{dodges:1}).certain===0&&cbForecast(c,{dodges:1}).possible===0,'заряд на єдину гарантовану атаку: без втрат');
 check(cbForecast(c).certain===d,'без зарядів гарантована атака лишається');}
{let c=fight(2);c.u[0].focus=0;const d=hit(c);c.dodges=1;
 const f=cbForecast(c);check(f.certain===0&&f.possible===d,'можлива перша атака може забрати заряд');}
{let c=fight(3);const d=hit(c);
 check(cbForecast(c,{dodges:3}).certain+cbForecast(c,{dodges:3}).possible===0,'повні заряди: без втрат');
 const f=cbForecast(c,{dodges:0});check(f.certain===d&&f.possible===2*d,'без зарядів: одна гарантована, дві можливі');
 const g=cbForecast(c,{dodges:1});check(g.certain===0&&g.possible===2*d,'частковий заряд: верхня межа — дві атаки після першої');}
// 5. Послідовне поглинання: Больовий поріг (−2 першого влучання) → щит → HP; прогноз збігається з фактом.
{let c=fight(1);s.h.ft.breath=1;const d=hit(c);c.guard=1;
 const f=cbForecast(c),hp0=s.h.hp;enemyAct(c,c.u[0]);const lost=hp0-s.h.hp;
 check(lost===Math.max(0,d-Math.min(2,d)-1)&&f.certain===lost&&f.possible===0,'поріг, потім щит: прогноз точний');
 check(c.breath===1&&c.guard===Math.max(0,1-(d-Math.min(2,d))),'поріг витрачено, залишок щита');}
{let c=fight(2);s.h.ft.breath=1;c.guard=2;const f=cbForecast(c),hp0=s.h.hp;
 for(const u of c.u.slice())enemyAct(c,u);const lost=hp0-s.h.hp;
 check(lost>=f.certain&&lost<=f.certain+f.possible,'дві атаки з порогом і щитом — у межах прогнозу');}
// 6. Неминуча зона Панцирника: щит поглинає, ухилення не витрачається (справжній хід ворога).
{s=fresh();s.f.crab1=1;startFight('rats','test');const c=s.cb;c.hidden=0;
 c.hx=2;c.hy=1;c.map=['.......','.......','.......'];const u=mkUnit(SHELL_WIN,4,1,1);c.u=[u];setGrid(c);
 u.shellTarget=[2,1];u.shellPhase='sweep';
 check(uIntent(u)[0]==='shellSweep','намір — удар по зоні');
 c.dodges=2;c.guard=99;const hp0=s.h.hp;const f=cbForecast(c);enemyAct(c,u);
 check(s.h.hp===hp0&&c.dodges===2&&c.guard<99,'зона: ухилення не витрачене, щит поглинув');
 check(f.certain===0&&f.possible===0,'прогноз зони враховує щит');
 u.shellTarget=[2,1];u.shellPhase='sweep';c.guard=0;c.dodges=2;const g=cbForecast(c),hp1=s.h.hp;enemyAct(c,u);
 check(hp1-s.h.hp===g.certain&&g.certain>0&&c.dodges===2,'без щита зона гарантована навіть із зарядами ухилення');}
// 7. Майстерне ухилення: +1 ОД лише якщо стійку прийнято на майстерному рівні.
{let c=fight(2);s.h.a.dex=10;s.f.drown1=1;s.h.stances={evade:2};c.ap=maxAP();s.h.hp=999;
 c.u[1].wind=1;act('c_evade');
 check(s.h.stances.evade===3,'особливий прийом рахує вправу рівня 10');
 check(c.ap===maxAP(),'покращення до майстерного посеред фази не дає бонусного ОД');}
{let c=fight(2);s.h.a.dex=10;s.f.drown1=1;s.h.stances={evade:3};c.ap=maxAP();s.h.hp=999;
 act('c_evade');check(c.ap===maxAP()+1,'майстерне ухилення: +1 ОД наступного ходу, одноразово');}
// 8. Нестача ОД: стійка заблокована; залишок показано.
{let c=fight(1);s.h.a.dex=4;s.f.drown1=1;c.ap=3;
 check(stanceYield('evade',3)===0,'ухилення рівня 0 потребує 4 ОД');
 const before=c.ap;act('c_evade');check(c.ap===before&&s.cb===c&&!c.dodges,'дія без заряду не завершує хід');
 c.ap=0;act('c_guard');check(c.guard===0,'0 ОД: захист не прийнято');}
// 9. Повне поглинання: статуси, що потребують шкоди, не накладаються.
{let c=fight(1);c.u[0].t='eel';const T=EN.eel;c.guard=99;c.u[0].focus=20;const hp0=s.h.hp;enemyAct(c,c.u[0]);
 check(s.h.hp===hp0&&!c.poison&&!gripU(c),'повне поглинання: без отрути й захвату');}
// 10. Збереження посеред фази: прогрес вправи й рівень стійки переживають save/load.
{let c=fight(1);s.h.a.con=4;s.h.practice={guard:12};c.ap=4;s.h.hp=999;act('c_guard');
 const p=s.h.practice.guard;const raw=JSON.stringify(s);s=JSON.parse(raw);
 check(s.h.practice.guard===p&&p>12,'прогрес вправи зберігається');}
// 11. Різнорідні атаки (рев'ю 6211048472): краб, чайка, пацюк, утопленик упритул, випадкові фокус, щит, ухилення,
// Больовий поріг. Прогноз — оцінка в межах моделі: позиції й наміри фіксуємо, кожен ворог діє з місця.
{let bad=0,checked=0;
 for(let n=0;n<60;n++){
   s=fresh();s.f.crab1=1;s.f.drown1=1;startFight('rats','test');const c=s.cb;c.hidden=0;
   c.hx=2;c.hy=1;c.map=['.......','.......','.......'];
   const kinds=['crab','gull','rat','drowned'];
   c.u=[[1,1],[3,1],[2,0],[2,2]].slice(0,1+n%4).map(([x,y],i)=>{const u=mkUnit(kinds[(n+i)%4],x,y,1);u.focus=[0,5,20][(n+i)%3];u.step=0;return u});
   setGrid(c);s.h.hp=s.h.max=999;s.h.ft.breath=n%2;c.guard=n%5;c.dodges=n%3;c.dodgeRank=0;s.h.a.dex=4;
   const f=cbForecast(c),hp0=s.h.hp;
   // Лише ті, хто атакує з місця: рух змінив би модель.
   if(c.u.some(u=>uIntent(u)[0]!=='hit'))continue;
   for(const u of c.u.slice())enemyAct(c,u);
   const lost=hp0-s.h.hp;checked++;
   if(lost<f.certain||lost>f.certain+f.possible){bad++;console.log('  межі',n,JSON.stringify(f),lost)}
 }
 check(checked>=20&&!bad,'різнорідні атаки в межах прогнозу: '+checked+' випадків');}
console.log('fails',fails)
})()`);
