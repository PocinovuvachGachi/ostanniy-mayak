/* P4.8.3 (#214, коментар 7459602843): пороги 7 усіх характеристик — вправи, бойові й небойові застосування,
   призупинення нижче порога, журнал, межі 6/7. */
require('../harness.js')(`(()=>{
let fails=0;
function check(ok,label){if(!ok){fails++;console.log('FAIL',label)}}
function hero(){s=fresh();s.f.zinovii=1;s.f.looked=1;s.nv.grow=1;s.tabs.shore=1;s.f.deckSeen=1;s.f.tideSeen=1;s.tideEpoch=Date.now()-3*TIDE*1000;s.localProgress.deck={planks:1};s.h.trials={};return s.h}
function fight(map){s.f.crab1=1;startFight('rats','test');const c=s.cb;c.hx=2;c.hy=1;c.map=map||['.......','.......','.......'];c.hidden=0;setGrid(c);return c}
// Вправи 7: межа 6/7, потрібне опанування 4, місце, два кроки, журнал.
const sites={str:()=>{s.tab='shore';s.localZone='deck'},dex:()=>{s.tab='shore';s.localZone='ledge'},con:()=>{s.tab='shore';s.localZone='';s.dbgTide='high'},
  per:()=>{s.tab='shore';s.localZone='';s.dbgTide='low'},int:()=>{s.tab='tower';s.tt='work';s.tabs.work=1;s.floors.work=1;s.localZone=''}};
for(const k of ['str','dex','con','per','int']){
  hero();s.h.a[k]=6;s.h.trials[k]=2;sites[k]();
  act('trial',k+'7');check(!s.h.trials[k+'7'],k+': на 6 вправа 7 недоступна');
  s.h.a[k]=7;s.h.trials[k]=0;act('trial',k+'7');check(!s.h.trials[k+'7'],k+': без опанування 4 — ні');
  s.h.trials[k]=2;sites[k]();
  const q=trialQuests().find(q=>q.id==='personal.threshold.'+k+'7');check(q.parts[0].obj[0].vis(),k+': завдання 7 у журналі');
  act('trial',k+'7');act('trial',k+'7');check(trainedThreshold(k,7),k+': опановано на місці');
  act('trial',k+'7');check(s.h.trials[k+'7']===2,k+': повтор нічого не змінює');
  s.h.a[k]=6;check(!trainedThreshold(k,7)&&s.h.trials[k+'7']===2,k+': нижче 7 — призупинено, факт збережено');
}
// DEX7 стрибок через ворога; DEX4 переступання — лише через укриття.
{hero();s.h.a.dex=7;s.h.trials={dex:2,dex7:2};const c=fight();c.u=[mkUnit('crab',3,1,1)];setGrid(c);c.ap=8;
 check(abList().includes('leap')&&canLeap(c,4,1)&&!canVault(c,4,1),'стрибок через ворога, переступання — ні');
 c.mode='leap';useCellAb('leap',4,1);check(c.hx===4&&c.ap===6,'стрибок: позиція й 2 ОД');
 c.grip=0;s.h.a.dex=6;check(!abList().includes('leap'),'нижче 7 стрибка немає');}
// CON7: отрута пече на 1.
{hero();const c=fight();c.u=[mkUnit('crab',6,2,1)];setGrid(c);c.poison=2;s.h.hp=50;s.h.a.con=7;s.h.trials={con:2,con7:2};
 endTurn();check(s.h.hp===49||s.cb===null,'CON7: отрута −1');
 s.h.a.con=6;const hp=s.h.hp;if(s.cb){endTurn();check(s.h.hp===hp-2,'нижче 7 — знову −2')}}
// PER7: засідка в межах 3 клітинок помічена на початку ходу.
{hero();s.h.a.per=7;s.h.trials={per:2,per7:2};const c=fight();const u=mkUnit('crab',5,1,1);u.hid=1;const far=mkUnit('crab',6,0,1);far.hid=1;c.u=[u,far];setGrid(c);
 foresight(c);check(!u.hid&&far.hid,'PER7: близька засідка видна, дальня — ні');
 s.h.a.per=6;u.hid=1;foresight(c);check(u.hid,'нижче 7 — без передбачення');}
// INT7: підручна пастка з укриття, раз за бій; ворог на пастці — шкода й оглушення.
{hero();s.h.a.int=7;s.h.trials={int:2,int7:2};const c=fight(['.......','...+...','.......']);c.u=[mkUnit('crab',6,1,1)];setGrid(c);c.ap=8;
 check(abList().includes('rigTrap')&&cellOk('rigTrap',3,1)&&!cellOk('rigTrap',1,1),'пастка лише з сусіднього укриття');
 c.mode='rigTrap';useCellAb('rigTrap',3,1);check(tileAt(c.a,3,1)==='.'&&c.traps.some(t=>t.x===3&&t.y===1)&&c.ap===6,'укриття стало пасткою');
 check(!abOk('rigTrap',null),'раз за бій');
 const v=c.u[0];const hp=v.hp;v.x=3;v.y=1;trapCheck(v);check(v.hp<hp&&!c.traps.length,'ворог потрапив у пастку');}
// Небойові застосування 7 відкриваються лише після опанування.
{hero();s.h.a.dex=7;s.h.trials={dex:2};check(!fwCliffsOpen(),'DEX7 без вправи — без верхніх скель');s.h.trials.dex7=2;check(fwCliffsOpen(),'після вправи — верхні скелі');}
{hero();s.h.a.con=7;s.h.trials={con:2};s.tab='shore';s.dbgTide='high';check(!FW_ACTIONS.surf.ready(),'CON7 без вправи — без прибою');s.h.trials.con7=2;check(FW_ACTIONS.surf.ready(),'після вправи — прибій');}
{hero();s.h.a.int=7;s.h.trials={int:2};check(!rcAltKinds(RC.find(r=>r.id==='winchRestore')).length,'INT7 без вправи — без альтернатив');s.h.trials.int7=2;check(rcAltKinds(RC.find(r=>r.id==='winchRestore')).includes('int7'),'після вправи — інші матеріали ремонту');}
// Будівельні роботи 7 (коментар 7462295807): STR7 — вінці хати (брухт наступного рівня ×½), CON7 — льох комори за два цикли (плавник ×¾).
{hero();s.tab='home';s.f.people=1;s.h.a.str=7;s.h.trials={str:2,str7:2};const H=BD.find(b=>b.id==='house');
 const c0=bCost(H);act('fieldAction','houseFrame');const c1=bCost(H);
 check(c1.scrap===c0.scrap-Math.floor(c0.scrap/2)&&c1.wood===c0.wood,'STR7: вінці зменшують лише брухт наступного рівня');
 act('fieldAction','houseFrame');check(JSON.stringify(bCost(H))===JSON.stringify(c1),'одна підготовка на рівень');
 Object.assign(s.r,c1);act('bld','house');check(s.b.house===1&&!s.r.scrap&&!s.r.wood,'побудовано за зменшеною ціною');
 check(bCost(H).scrap===Math.ceil(H.base.scrap*H.mult),'наступний рівень — знову повна ціна');
 check(FW_ACTIONS.houseFrame.ready(),'для нового рівня — нова робота');
 s.h.a.str=6;check(!FW_ACTIONS.houseFrame.ready(),'нижче 7 — недоступно');}
{hero();s.tab='home';s.f.capHit=1;s.h.a.con=7;s.h.trials={con:2,con7:2};const C=BD.find(b=>b.id==='cellar');const c0=bCost(C);
 act('fieldAction','cellar');check(JSON.stringify(bCost(C))===JSON.stringify(c0),'перший етап ще не зменшує ціну');
 act('fieldAction','cellar');check(!s.fw.prep.cellar.done,'у тому самому циклі продовжити не можна');
 s.tideEpoch-=TIDE*1000;act('fieldAction','cellar');const c1=bCost(C);
 check(s.fw.prep.cellar.done&&c1.wood===c0.wood-Math.floor(c0.wood/4)&&c1.scrap===c0.scrap,'CON7: льох за два цикли — плавник ×¾');
 const raw=JSON.stringify(s);s=JSON.parse(raw);fieldSanitize();check(JSON.stringify(bCost(C))===JSON.stringify(c1),'reload зберігає підготовку');
 Object.assign(s.r,c1);act('bld','cellar');check(s.b.cellar===1&&bCost(C).wood===Math.ceil(C.base.wood*C.mult),'використано на один рівень');}
console.log('fails',fails)
})()`);
