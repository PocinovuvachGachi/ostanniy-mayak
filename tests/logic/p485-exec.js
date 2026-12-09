/* P4.8.5, рев’ю 6262307807: виконання = прогноз покроково (пастки на проміжних клітинках, кількість атак), ривок, пікірування,
   сітка, стан лише від удару, що дійшов, потужні атаки без тихої заміни, втеча з закритих арен, ватажок-еліта, обережний,
   пошук схованого героя, адаптер ai 2 для наступних етапів, резерв фокусу розумних, контекстні пояснення до першої дії. */
require('../harness.js')(`
let fails=0;const A=(ok,m)=>{if(!ok){fails++;console.log('FAIL',m)}};
const RND0=Math.random;
function base(){s=fresh();Object.assign(s.f,{crab1:1,looked:1,tideSeen:1});s.tabs.hero=1;s.floors.work=1;s.eq.weapon='oar';s.h.lvl=4;s.h.hp=maxHP();s.dlg=[];NOGAP=1;s.tab='shore';s.dbgTide='low';s.tideEpoch=Date.now()-(TIDE_LOW_START+30)*1000}
const one=(t,x,y,o={})=>{const u=mkUnit(t,x,y,1);if(o.trait)u.trait=o.trait;foeInit(u,'T:test:1');Object.assign(u,o);return u};
function arena(units,hx=1,hy=3,a='pools',map){base();ENC.p485x={a,h:[hx,hy],e:[['crab',9,1]]};startFight('p485x','T:test:1');const c=s.cb;if(map)c.map=map.slice();c.u=units;setGrid(c);c.hx=hx;c.hy=hy;c.sel=0;c.lesson='';c.notes=[];foePlanAll(c);return c}
const end=(r=0.5)=>{Math.random=()=>r;act('c_end');Math.random=RND0};

/* 1. Пастка на проміжній клітинці зупиняє решту плану */
{const c=arena([one('crab',4,3)],1,3,'pools');const u=c.u[0];const pl=foeSim(c).get(u).plan;const mv=pl.steps.find(x=>x.t==='mv');
  A(mv&&mv.path.length===3,'краб іде двома кроками');const mid=mv.path[1];c.traps.push({x:mid[0],y:mid[1]});s.h.hp=999;const hp=s.h.hp;end(0.01);
  A(u.x===mid[0]&&u.y===mid[1]&&s.h.hp===hp,'пастка на проміжній клітинці: стоїть у ній, не атакує ('+[u.x,u.y]+')')}

/* 2. Кількість виконаних атак = кількості атак у прогнозі (влучання гарантоване кістками 0) */
for(const [t,a,x,y] of [['crab','pools',3,3],['crab','pools',2,3],['rat','store',4,3],['gull','pools',5,2],['crabArm','pools',2,3],['ratBig','store',3,3],['drowned','shore',3,3]]){
  const c=arena([one(t,x,y)],1,3,a);const u=c.u[0];foeSimMemo=null;const r=foeSim(c).get(u);const n=r.plan.steps.filter(x=>x.t==='atk').length;
  s.h.hp=999;end(0.01);const ex=s.cb&&s.cb.exec&&s.cb.exec[0];A(ex&&ex.atk===n,'атак виконано стільки, скільки в прогнозі: '+t+' '+(ex&&ex.atk)+'/'+n);
  A(ex&&(ex.mv.length?ex.mv[ex.mv.length-1].join(','):[x,y].join(','))===(r.plan.end||[x,y]).join(','),'кінцева клітинка як у прогнозі: '+t)}

/* 3. Ривок: 3 клітинки за 2 ОД, удар у тому ж ході, перезарядка */
{const c=arena([one('ratSwift',5,2)],1,2,'store');const u=c.u[0];A(u.int0.a==='dash','спритний пацюк за 3 клітинки обирає ривок');
  const pl=foeSim(c).get(u).plan,d=pl.steps.find(x=>x.dash);A(d&&d.cost===2&&d.path.length-1===3,'ривок: 3 клітинки за 2 ОД');
  A(pl.steps.filter(x=>x.t==='atk').length>=1,'після ривка — укус у тому ж ході');s.h.hp=999;end(0.01);
  A(dist(u.x,u.y,1,2)<=1&&s.cb.exec[0].atk>=1,'виконано: поруч із героєм і вкусив');A(!cdReady(u,'dash'),'ривок на перезарядці');
  const c2=arena([one('ratSwift',2,2)],1,2,'store');A(c2.u[0].int0.a!=='dash','поруч ривок не потрібен')}

/* 4. Пікірування: у зоні — гарантоване, без ухилення; щит прямого удару його не гасить; поза зоною — 0 */
{const c=arena([one('gullDive',4,2)],1,3,'pools');const u=c.u[0];foeSimMemo=null;const h=foeSim(c).get(u).hits.find(h=>h.k==='dive');
  A(h&&h.sure&&h.dodge===false,'прогноз: пікірування гарантоване, без ухилення');s.h.hp=999;const hp=s.h.hp;end(0.999);
  A(s.h.hp===hp-h.v,'виконання: шкода збігається з прогнозом навіть за «невдалих» кісток ('+(hp-s.h.hp)+'/'+h.v+')')}

/* 5. Сітка: у прогнозі як контроль; влучила — герой не рухається; промах — без стану */
{let c=arena([one('drownedNet',4,3)],1,3,'shore');const u=c.u[0];A(u.int0.a==='net','намір: сітка');foeSimMemo=null;const r=foeSim(c).get(u);
  A(r.ctl.includes('net')&&r.hits.some(h=>h.k==='net'),'сітка в прогнозі');s.h.hp=999;end(0.01);A(s.cb.heroNet===1,'влучила: обплутаний');
  const D=heroMoveMap(s.cb);A(D.flat().filter(isFinite).length===1,'обплутаний: рух лише на місці');
  c=arena([one('drownedNet',4,3)],1,3,'shore');s.h.hp=999;end(0.999);A(!s.cb.heroNet,'промах: без стану')}

/* 6. Стани — лише від удару, що дійшов (промах, вовк) */
{let c=arena([one('crabLong',3,3)],1,3,'pools');A(c.u[0].int0.a==='grab'&&foeSim(c).get(c.u[0]).plan.end.join()==='2,3','намір: захоплення');s.h.hp=999;end(0.999);A(!gripU(s.cb),'промах — без захоплення');
  c=arena([one('crabLong',3,3)],1,3,'pools');s.h.hp=999;const DH=dodgeHit;dodgeHit=()=>false;end(0.01);dodgeHit=DH;A(gripU(s.cb),'влучив — захоплення');
  c=arena([one('drowned',2,3)],1,3,'shore');c.u[0].cdAt={throat:99};foeSimMemo=null;c.u[0].int0=null;foePlanAll(c);A(c.u[0].int0.a==='wrap','намір: обвиття');s.h.hp=999;end(0.999);A(!s.cb.wrap,'промах — без обвиття')}

/* 7. Потужна атака не підміняється звичайною */
{const c=arena([one('crabArm',6,3)],1,3,'pools');const u=c.u[0];u.int0={a:'clamp',hx:1,hy:3};foeSimMemo=null;const pl=foeSim(c).get(u).plan;
  A(!pl.steps.some(x=>x.t==='atk')&&pl.fb==='clamp','затиск недосяжний: підходить без удару, заміни немає');A(/затиск/i.test(foePlanTxt(c,u)),'у прогнозі видно, що він тримає затиск')}

/* 8. Втеча: закрита арена — до входу E за кілька ходів; без виходу людина здається, звір відбивається */
{const c=arena([one('rat',8,3),one('rat',9,5)],5,3,'store');const u=c.u[0];u.mor=5;u.intDirty=1;foePlanAll(c);A(u.int0.a==='flee','паніка: тікати');
  const pl=foeSim(c).get(u).plan;A(pl.steps.some(x=>x.t==='mv'),'тікає, а не стоїть');let k=0;while(s.cb&&!u.gone&&k++<8){s.h.hp=999;u.mor=5;c.hx=1;c.hy=1;end(0.99)}
  A(u.gone&&u.fled,'з закритої комори втік через вхід ('+k+' ходів)');
  const c2=arena([one('rat',2,3),one('rat',8,5)],1,3,'store');const v=c2.u[0];v.mor=5;v.pin=3;v.intDirty=1;foePlanAll(c2);const p2=foeSim(c2).get(v).plan;
  A(p2.steps.some(x=>x.t==='atk'&&x.cornered),'загнаний звір відбивається');
  const c3=arena([one('scout',2,3),one('scout',8,5)],1,3,'store');const h=c3.u[0];A(h.ai===2,'людина поза етапом I — адаптер');h.mor=5;h.pin=3;foePlanAll(c3);
  A(foeSim(c3).get(h).plan.steps.some(x=>x.t==='yield'),'людина в глухому куті здається');s.h.hp=999;end(0.5);A(h.gone,'здалася')}

/* 9. Ватажок-еліта підбадьорює; обережний не витрачає більше ОД, ніж має */
{const c=arena([one('rat',6,2,{trait:'leader'}),one('rat',7,4)],1,3,'store');const[l,r]=c.u;r.mor=55;foePlanAll(c);A(l.int0.a==='rally','ватажок-еліта (не лише великий пацюк) підбадьорює');
  const m=r.mor;s.h.hp=999;end(0.99);A(r.mor===m+10||r.gone,'підбадьорення +10');
  const c2=arena([one('crab',5,3,{trait:'wary'})],1,3,'pools');s.h.hp=999;end(0.5);A(c2.u[0].ap>=0,'обережний: ОД не від’ємні')}

/* 10. Схований герой: ворог шукає там, де бачив, а не там, де герой */
{const c=arena([one('crab',8,3)],1,3,'pools');c.seen=[1,3];c.hx=9;c.hy=5;c.hidden=1;foePlanAll(c);const u=c.u[0];
  A(u.int0.a==='search'&&u.int0.sx===1,'намір: шукати в останньому відомому місці');const d0=dist(u.x,u.y,1,3);end(0.99);A(dist(u.x,u.y,1,3)<d0,'рухається до останнього відомого місця, а не до героя')}

/* 11. Адаптер наступних етапів: усі звичайні види мають профіль; ОД = рух + 3; мораль/безстрашність; резерв фокусу */
{base();for(const t of Object.keys(EN)){const T=EN[t];if(T.boss||T.ally||T.obj||T.struct||T.drill||FOE[t])continue;const P=foeAuto(t);
   A(P.ap===(T.mv||0)+3&&P.a.cost===3&&['normal','heavy'].includes(P.ctl)&&P.int>=1,'профіль адаптера '+t)}
  A(foeAuto('wolf').mor==null&&foeAuto('brute').int===3&&foeAuto('scout').int===4&&foeAuto('medic').int===5,'туманні безстрашні, люди — інтелект 3–5');
  const u=one('scout',3,3);u.ai=2;u.focus=10;A(enemyFocusSpend(u)===0,'розумний ворог не витрачає фокус без гарантії');u.focus=FOCUS.guaranteeCost;A(enemyFocusSpend(u)===FOCUS.guaranteeCost,'витрачає на гарантоване влучання');
  const r=one('rat',3,3);r.focus=10;A(enemyFocusSpend(r)>0,'тварина витрачає одразу');
  A(foeCtl(Object.assign(one('rat',3,3),{}))!=='super'&&(()=>{const v=one('crab',3,3);v.ai=2;v.t='crab';return true})(),'категорії');
  const e=one('eel',3,3);e.ai=2;A(foeCtl(e)==='heavy'&&heavyU(e),'важкий із переліку HEAVY — і в адаптері')}

/* 12. Пояснення до першого застосування: довгоклешневий у розколині — до першого ходу ворогів */
{base();act('oneGo','rift');const c=s.cb;A(c&&c.u.some(u=>u.t==='crabLong'),'розколина з довгоклешневими');
  A(c.lesson==='foeAP','на старті — повний урок про ходи ворогів');A((c.notes||[]).some(n=>/дві клітинки/.test(n)),'і коротке пояснення досяжності — ще до першого удару');
  const n=(c.notes||[]).length;act('c_lesson');A(!c.lesson&&!(c.notes||[]).length,'«Зрозуміло» ховає');end(0.99);
  if(s.cb)A(!(s.cb.notes||[]).some(n=>/дві клітинки/.test(n)),'пояснення не повторюється');
  // мораль: значки не показуються, доки не пояснено
  base();s.f.zinovii=1;act('terrGo','nests:1');const c2=s.cb;s.tutSeen.foeMorale=0;delete s.tutSeen.foeMorale;c2.lesson='';c2.notes=[];s.tab='hero';
  A(!/mor-/.test(rCombat())||s.tutSeen.foeMorale,'значки моралі — лише після пояснення')}

/* 13. Сюжетні чайки без калюж: перший бій нової моделі — пояснення ходів ворогів на старті, до першого удару */
{base();s.f.gullrack=0;s.tab='shore';s.shf='gullrack';s.shfCyc=null;act('shfgo',shfActionId('gullrack'));const c=s.cb;
  A(c&&c.win==='S:gullrack'&&c.u.every(u=>u.ai===1),'сюжетні чайки — повна модель');A(c&&c.lesson==='foeAP'&&s.tutSeen.foeAP,'без калюж: урок «Ходи ворогів» на старті сюжетних чайок');
  A(c&&!c.round,'урок — до першого ходу ворогів')}

/* 14. Мораль: пояснення й піктограми — до першого відступу */
{const c=arena([one('rat',6,2),one('rat',7,4)],1,3,'store');delete s.tutSeen.foeMorale;delete s.tutSeen['n:retreat'];c.notes=[];c.u[0].mor=30;c.u[0].intDirty=1;foePlanAll(c);
  A(c.u[0].int0.a==='retreat'&&s.tutSeen.foeMorale&&(c.notes||[]).some(n=>/дух/.test(n))&&(c.notes||[]).some(n=>/вихід/.test(n)),'перший відступ оголошено разом із поясненням моралі й втечі')}

console.log('fails',fails);
`);
