/* P4.8.5, рев’ю 6266376195: адаптер наступних етапів (ai 2) — справжні ОД, індивідуальний фокус, інтелект 3–5;
   достовірність прогнозу (горіння, сітка, парирування, кеш на бій); перервані дії (ОД і перезарядка — з початку дії);
   оголошення до виконання (схованка, мораль), ліміт коротких пояснень і довідник; утеча в замкнених конфігураціях;
   ідемпотентні відкладені нагороди. */
require('../harness.js')(`
let fails=0;const A=(ok,m)=>{if(!ok){fails++;console.log('FAIL',m)}};
const RND0=Math.random,DH0=dodgeHit;
function base(){s=fresh();Object.assign(s.f,{crab1:1,looked:1,tideSeen:1});s.tabs.hero=1;s.floors.work=1;s.eq.weapon='oar';s.h.lvl=6;s.h.hp=maxHP();s.dlg=[];NOGAP=1;s.tab='shore';s.dbgTide='low';s.tideEpoch=Date.now()-(TIDE_LOW_START+30)*1000;s.tutSeen={foeAP:1}}
const one=(t,x,y,o={},win='T:test:1')=>{const u=mkUnit(t,x,y,1);if(o.trait)u.trait=o.trait;foeInit(u,win);Object.assign(u,o);return u};
const two=(t,x,y,o={})=>one(t,x,y,o,'L:test');
function arena(units,hx=1,hy=3,a='pools'){base();ENC.p485x={a,h:[hx,hy],e:[['crab',9,1]]};startFight('p485x','T:test:1');const c=s.cb;c.u=units;setGrid(c);c.hx=hx;c.hy=hy;c.sel=0;c.lesson='';c.notes=[];foePlanAll(c);return c}
const end=(r=0.5)=>{Math.random=()=>r;act('c_end');Math.random=RND0};
const atkN=pl=>pl.steps.filter(x=>x.t==='atk').length;
const apUse=pl=>pl.steps.reduce((a,x)=>a+(x.t==='mv'?(x.dash?2:x.cost):x.t==='atk'?3:x.t==='focus'?1:x.t==='guard'?x.v*2:0),0);

/* 1. Індивідуальний фокус адаптера */
{base();A(two('scout',3,3).focusMax===25&&focusMax(two('scout',3,3))===25,'люди — фокус 25');A(focusMax(two('wolf',3,3))===20,'безстрашні — 20');A(focusMax(two('eel',3,3))===15,'звірі — 15')}

/* 2. ОД адаптера: рух коштує ОД (суша 1, вода 2), дія 3; виконання = прогноз (кількість дій, кінцева клітинка, залишок ОД) */
for(const[t,x,y,step,a]of[['brute',6,3,1,'store'],['scout',8,3,0,'store'],['harpooner',4,3,0,'store'],['medic',7,5,0,'store'],['wolf',7,3,0,'pools'],['smuggler',8,1,1,'store'],['brute',3,3,1,'shore']]){
  const c=arena([two(t,x,y,{step})],1,3,a);const u=c.u[0];A(u.ai===2&&foePlanned(u),'адаптер планується: '+t);
  foeSimC.delete(c);const r=foeSim(c).get(u),pl=r.plan,use=apUse(pl);A(use<=foeAP(u),'план у межах ОД: '+t+' '+use+'/'+foeAP(u));
  for(const q of pl.steps.filter(q=>q.t==='mv'))A(q.cost===q.path.slice(1).reduce((s,[x,y])=>s+foeStepC(c,foeMode(u),x,y),0),'вартість кроку = ОД клітинок: '+t);
  s.h.hp=999;dodgeHit=()=>false;end(0.01);dodgeHit=DH0;const ex=s.cb.exec[0];
  A(ex.atk===atkN(pl),'виконано дій як у прогнозі: '+t+' '+ex.atk+'/'+atkN(pl));A((ex.mv.length?ex.mv[ex.mv.length-1]:[x,y]).join()===pl.end.join(),'кінцева клітинка як у прогнозі: '+t);
  A(ex.ap===foeAP(u)-use&&ex.ap>=0,'залишок ОД = ОД − витрачене: '+t+' '+ex.ap)}

/* 3. Інтелект 4: стрілець тримає дистанцію; інтелект 5 (еліта): у ближній не лізе першим */
{const c=arena([two('scout',4,3,{step:0})],1,3,'store');const pl=foeSim(c).get(c.u[0]).plan;A(dist(pl.end[0],pl.end[1],1,3)>3&&atkN(pl)===1,'розвідник (4) відходить на дальність і стріляє');
  const c2=arena([two('harpooner',5,2,{step:1,trait:'vet'}),two('brute',9,6,{step:0})],1,2,'store');const h=c2.u[0];A(foeInt(h)===5,'еліта-гарпунник — інтелект 5');
  const p2=foeSim(c2).get(h).plan;A(!atkN(p2)&&dist(p2.end[0],p2.end[1],1,2)>=2,'інтелект 5: не вступає в ближній першим, доки союзник не дістане');
  const c3=arena([two('harpooner',5,2,{step:1,trait:'vet'}),two('brute',3,3,{step:0})],1,2,'store');A(atkN(foeSim(c3).get(c3.u[0]).plan)===1,'союзник поруч — атакує разом');
  const c4=arena([two('scout',6,3,{step:2}),two('scout',8,5,{step:2})],1,3,'store');const s4=c4.u[0];s4.focus=10;A(enemyFocusSpend(s4)===0,'інтелект 3+: фокус лише на гарантію')}

/* 4. Прогноз: горіння доб’є до дії — ворог не діє; сітка з гарантованим фокусом — певна; довге древко — удар не певний */
{const c=arena([one('crab',2,3,{burn:2,hp:2})],1,3,'pools');foeSimC.delete(c);const r=foeSim(c).get(c.u[0]);A(r.dies&&!r.hits.length&&foeForecast(c,c.u[0]).certain===0,'згорить до дії — без удару в прогнозі');
  const c2=arena([one('drownedNet',4,3,{focus:30})],1,3,'shore');c2.u[0].focusMax=30;c2.u[0].focus=30;foeSimC.delete(c2);const h=foeSim(c2).get(c2.u[0]).hits.find(h=>h.k==='net');A(h&&h.sure&&h.ctl,'сітка з гарантованим фокусом — певна, контроль');
  c2.cover=5;const f0=cbForecast(c2);A(f0.certain===0,'сітка не «з’їдає» укриття щита й не дає шкоди');
  const c3=arena([one('crab',2,3,{focus:30})],1,3,'pools');c3.u[0].focusMax=30;c3.u[0].focus=30;foeSimC.delete(c3);A(foeSim(c3).get(c3.u[0]).hits.some(h=>h.sure),'повний фокус — удар певний');giveI('sabre');s.eq.weapon='sabre';s.hand='weapon';foeSimC.delete(c3);A(heroCanParry()&&foeSim(c3).get(c3.u[0]).hits.every(h=>!h.sure),'можна парирувати довгим — удар не певний');
  // кеш — окремий для кожного бою
  const c4=arena([one('crab',2,3)],1,3,'pools');const k4=foeSim(c4);const c5=JSON.parse(JSON.stringify(c4));s.cb=c5;A(foeSim(c5).get(c5.u[0])&&!foeSim(c5).has(c4.u[0]),'новий об’єкт бою (reload) — новий прогноз')}

/* 5. Перервані дії: ривок у пастку — 2 ОД і перезарядка списані; інша дія до перерви — перезарядка записана; ОД не від’ємні */
{const c=arena([one('ratSwift',5,2)],1,2,'store');const u=c.u[0];const d=foeSim(c).get(u).plan.steps.find(q=>q.dash);c.traps.push({x:d.path[1][0],y:d.path[1][1]});s.h.hp=999;end(0.01);
  A(s.cb.exec[0].ap===foeAP(u)-2&&!cdReady(u,'dash'),'ривок перервано пасткою: ОД і перезарядка списані ('+s.cb.exec[0].ap+' '+JSON.stringify(u.cdAt)+')');
  const c2=arena([one('rat',8,1,{trait:'leader'}),one('rat',9,5)],1,3,'store');const[l,r]=c2.u;r.mor=55;foePlanAll(c2);const p=foeSim(c2).get(l).plan;const mv=p.steps.find(q=>q.t==='mv');
  if(mv){c2.traps.push({x:mv.path[1][0],y:mv.path[1][1]})}s.h.hp=999;end(0.01);A(!cdReady(l,'rally'),'підбадьорення до перерви: перезарядка записана');
  let neg=0;for(let i=0;i<20;i++){const c3=arena([one(['crab','rat','gull','crabArm','ratBig'][i%5],3+i%6,1+i%5,{trait:i%3?'':'wary'}),two('brute',8,5,{step:i%3})],1,3,'store');s.h.hp=999;end((i*37%97)/100);for(const k in (s.cb&&s.cb.exec)||{})if(s.cb.exec[k].ap<0)neg++}A(!neg,'ОД ніколи не від’ємні')}

/* 6. Оголошення до виконання: схованка й мораль змінюють намір одразу після дії героя — разом із поясненням */
{const c=arena([one('crab',8,3)],1,3,'pools');const u=c.u[0];c.hidden=1;c.seen=[1,3];foeRefresh(c);A(u.int0.a==='search'&&(c.notes||[]).some(n=>/шукають/.test(n)),'сховався — новий намір і пояснення до ходу ворога');
  const c2=arena([one('rat',6,2),one('rat',7,4)],1,3,'store');const r=c2.u[0];r.mor=30;foeRefresh(c2);A(r.int0.a==='retreat'&&(c2.notes||[]).some(n=>/дух/.test(n)),'наляканий — відступ оголошено одразу, з поясненням моралі');
  r.mor=80;foeRefresh(c2);A(r.int0.a==='a','оговтався — знову до бою')}

/* 7. Ліміт пояснень: властивості — до трьох за раз, решта — наступного ходу; оголошені дії — завжди; довідник */
{base();s.tutSeen={foeAP:1};const c=arena([one('crabArm',6,3,{trait:'hard'}),one('drowned',8,2),one('gull',7,5,{trait:'fury'}),one('crabLong',3,3)],1,3,'pools');
  const props=(c.notes||[]).filter(n=>!/дві клітинки|Захоплення|потужну/.test(n));A(props.length<=3,'властивостей у банері ≤ 3 ('+props.length+')');
  const seen0=Object.keys(s.tutSeen).filter(k=>k.startsWith('n:')).length;c.notes=[];end(0.99);const seen1=Object.keys(s.tutSeen).filter(k=>k.startsWith('n:')).length;A(seen1>seen0||!s.cb,'решта — наступного ходу');
  A(tutKnown('foeNotes')&&Object.keys(FOE_NOTE).filter(k=>s.tutSeen['n:'+k]).every(k=>TUT.foeNotes.body.includes(FOE_NOTE[k])),'довідник: усі бачені нотатки')}

/* 8. Утеча в замкнених конфігураціях: шлях до виходу не крізь союзників; звір у глухому куті далеко від героя оговтується */
{const c=arena([one('rat',5,3),one('rat',1,4)],9,3,'store');const u=c.u[0];
  for(let y=0;y<GH;y++)for(let x=0;x<GW;x++)if(tileAt(c.a,x,y)==='E'){c.map[y]=c.map[y].slice(0,x)+'#'+c.map[y].slice(x+1)}setGrid(c);
  // закрили входи: виходом лишається край поля; оточимо пацюка непрохідним
  for(const[dx,dy]of[[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]]){const x=5+dx,y=3+dy;c.map[y]=c.map[y].slice(0,x)+'#'+c.map[y].slice(x+1)}setGrid(c);
  u.mor=5;foePlanAll(c);const pl=foeSim(c).get(u).plan;A(pl.steps.some(q=>q.t==='cower'),'замкнений далеко від героя — забивається в куток');
  const m0=u.mor;s.h.hp=999;end(0.99);A(u.mor>m0&&!u.gone,'оговтується, а не стоїть вічно ('+m0+'→'+u.mor+')');
  const c2=arena([one('rat',3,3),one('rat',2,3)],5,5,'store');const ex=foeExitMap(c2,c2.u[0],foeV(c2));A(isFinite(ex[3][3])&&ex[3][2]===Infinity,'відкрита комора: до виходу є шлях; клітинка союзника — не прохід');
  const E=[];for(let y=0;y<GH;y++)for(let x=0;x<GW;x++)if(tileAt(c2.a,x,y)==='E')E.push([x,y]);const[ex0,ey0]=E[0];const blk=one('rat',ex0,ey0);c2.u.push(blk);setGrid(c2);
  const M=foeExitMap(c2,c2.u[0],foeV(c2));A(M[ey0][ex0]===Infinity,'зайнятий вхід — не вихід')}

/* 9. Ідемпотентні відкладені нагороди: повторне завершення не платить; reload посеред бою — виплата раз */
{base();let got=0;const X0=xp;xp=n=>{got+=n};act('terrGo','pools:1');let c=s.cb;const L=c.u.filter(u=>u.ai);dmgTo(L[0],999,1,1,'m');
  save();const sv=localStorage.getItem(KEY);load();c=s.cb;A(c&&c.pK&&c.pK.length===1&&got===0,'reload: відкладене збережено, не виплачено');
  for(const u of c.u.filter(u=>u.ai&&u.hp>0))dmgTo(u,999,1,1,'m');if(s.cb)act('c_end');s.dlg=[];const g1=got;A(g1>0,'перемога після reload — виплата');
  {const o=terrS('pools'),st0=JSON.stringify(o),inv0=JSON.stringify(s.inv),kl0=JSON.stringify(s.kills);
   A(terrWin('pools',1,lastCb)===''&&got===g1&&JSON.stringify(o)===st0&&JSON.stringify(s.inv)===inv0&&JSON.stringify(s.kills)===kl0,'повторне завершення — без виплати, лічильників, відновлення й нагород');
   // і після reload той самий бій не завершується вдруге (позначка в об'єкті бою зберігається разом з ним)
   const c9=JSON.parse(JSON.stringify(lastCb));A(terrWin('pools',1,c9)===''&&JSON.stringify(o)===st0,'копія бою після reload — теж без повтору');
   // новий справжній бій — лічильник іде далі один раз
   o.cyc=-1;act('terrGo','pools:1');for(const u of s.cb.u.filter(u=>u.ai&&u.hp>0))dmgTo(u,999,1,1,'m');if(s.cb)act('c_end');s.dlg=[];A(o.w1===JSON.parse(st0).w1+1,'наступна перемога — +1 рівно раз')}
  terrS('pools').done=1;const inv=JSON.stringify(s.inv),od=JSON.stringify(s.odd);A(terrWin('pools',3,lastCb)===''&&JSON.stringify(s.inv)===inv&&JSON.stringify(s.odd)===od,'пройдена III — нічого вдруге');
  s.oneoff={rift:1};const g2=got;A(oneWin('rift',lastCb)===''&&got===g2,'одноразова — нічого вдруге');xp=X0}

/* 10. Призвані в бою — та сама модель (поклик чайок, поклик утоплених, ріг, «до мене» боса), позначка sum зберігається */
{const c=arena([two('brute',8,3)],1,3,'shore');const u=c.u[0];legacyDo(c,u,'call2',0,'Скликає','');legacyDo(c,u,'call',0,'Кличе','');
  const sm=c.u.filter(v=>v.sum);A(sm.length===2&&sm.every(v=>v.ai&&v.intDirty),'поклик: призвані з моделлю й позначкою sum ('+sm.map(v=>v.t+':'+v.ai).join(',')+')');
  u.horn=1;hornAct(c,u);const h=c.u.filter(v=>v.t==='scout');A(h.length===1&&h[0].ai===2,'ріг: підмога з адаптером');
  const g=two('gnat',5,1);g.hp=1;c.u.push(g);gnatPhase(c,g);A(!g.ai&&c.u.filter(v=>v.t==='scout').every(v=>v.ai===2)&&c.u.filter(v=>v.t==='scout').length>=2,'бос лишається на своїх правилах, його свита — адаптер');
  foePlanAll(c);A(c.u.filter(v=>v.ai&&v.hp>0).every(v=>v.int0),'призвані отримують намір на початку ходу героя')}

/* 11. Ціль — з плану: союзник героя поруч не перехоплює удар, коли герой досяжний; шкода = прогнозу */
{const c=arena([two('brute',2,3,{step:1})],1,3,'store');const m=mkUnit('militia',2,2,1);c.u.push(m);setGrid(c);const u=c.u[0];u.focus=25;
  foeSimC.delete(c);const hits=foeSim(c).get(u).hits;A(hits.length===1&&hits[0].sure,'прогноз: один певний удар по героєві');
  s.h.hp=999;const mh=m.hp,hp=s.h.hp;dodgeHit=()=>false;end(0.01);dodgeHit=DH0;A(m.hp===mh,'союзник героя не постраждав (без випадкової зміни цілі)');A(hp-s.h.hp===hits[0].v,'шкода героєві = прогнозу ('+(hp-s.h.hp)+'/'+hits[0].v+')');
  const c2=arena([two('brute',5,1,{step:1})],1,5,'store');const m2=mkUnit('militia',5,3,1);c2.u.push(m2);setGrid(c2);const p2=foeSim(c2).get(c2.u[0]).plan;
  const al=p2.steps.find(q=>q.ally!=null);A(!!al,'герой недосяжний, союзник поруч — план «по союзнику»');const mh2=m2.hp,hh=s.h.hp=999;end(0.01);A(m2.hp<mh2&&s.h.hp===hh,'план «по союзнику» виконано саме по ньому, герой не постраждав')}

/* 12. Інтелект 5 у природному бою: випадкова еліта II+ (u.el) — без створення нових еліт */
{base();s.f.fordDone=1;A(stageNo()>1,'етап II');Math.random=()=>0;startFight('mine1','T:test:1');Math.random=RND0;const c=s.cb;const h=c.u.find(v=>v.t==='harpooner');
  A(h&&h.el&&!h.trait&&h.ai===2&&foeInt(h)===5,'еліта II+ гарпунник — інтелект 5');s.cb=null;
  base();Math.random=()=>0;startFight('p485x','T:pools:1');Math.random=RND0;A(s.cb.u.every(v=>!v.el),'етап I — без старих випадкових еліт');s.cb=null}

console.log('fails',fails);
`);
