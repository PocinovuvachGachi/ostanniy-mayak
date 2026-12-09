/* P4.8.5 (#219, рішення 7529146142): ОД і дії ворогів, план = прогноз = виконання, телеграф, мораль, контроль,
   втеча/здача, нагороди, території, уроки, бестіарій, сумісність із чинними боями. */
require('../harness.js')(`
let fails=0,raw='';
const A=(ok,m)=>{if(!ok){fails++;console.log('FAIL',m)}};
localStorage.setItem=(_,v)=>{raw=v};localStorage.getItem=()=>raw;
const RND0=Math.random;let seed=1;const lcg=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648};
function base(){s=fresh();Object.assign(s.f,{crab1:1,looked:1,tideSeen:1});s.tabs.hero=1;s.floors.work=1;s.eq.weapon='oar';s.h.lvl=4;s.h.hp=maxHP();s.dlg=[];NOGAP=1;s.tab='shore';s.dbgTide='low';s.tideEpoch=Date.now()-(TIDE_LOW_START+30)*1000}
function fightOf(enc,win){startFight(enc,win);const c=s.cb;c.ap=maxAP();return c}
const one=(t,x,y,o={})=>{const u=mkUnit(t,x,y,1);if(o.trait)u.trait=o.trait;foeInit(u,'T:test:1');Object.assign(u,o);return u};
function arena(units,hx=1,hy=3,a='pools'){base();ENC.p485t={a,h:[hx,hy],e:[['crab',9,1]]};startFight('p485t','T:test:1');const c=s.cb;c.u=units;setGrid(c);c.hx=hx;c.hy=hy;c.sel=0;foePlanAll(c);return c}
const stateJSON=c=>JSON.stringify([c.u.map(u=>[u.t,u.x,u.y,u.hp,u.focus,u.mor,u.step,u.int0,u.cdAt]),c.hx,c.hy,s.h.hp,c.ap]);

/* 1. Профілі й каталог */
for(const t of ['crab','crabArm','crabLong','gull','gullDive','rat','ratSwift','ratBig','drowned','drownedNet']){const P=FOE[t];
  A(P&&EN[t]&&P.ap>=4&&P.mob>=2&&P.atk>=1&&P.a.cost>=2&&[10,15,20].includes(P.focus),'профіль '+t);
  A(FAM[t]||['crab','gull','rat','drowned'].includes(t),'родина для досліджень '+t);
  A(!!SPR24[t]||!!SPR[t],'спрайт '+t)}
A(FOE.drowned.mor==null&&FOE.drownedNet.mor==null,'утоплені безстрашні');
A(FOE.drowned.ctl==='heavy'&&FOE.crabArm.ctl==='heavy'&&FOE.drownedNet.ctl==='normal'&&FOE.gull.ctl==='light'&&FOE.rat.ctl==='light','категорії опору за рішенням 4');

/* 2. ОД, рух, ліміт атак, CD — план не виходить за бюджет */
{let c=arena([one('crab',3,3)],1,3);const pl=foeSim(c).get(c.u[0]).plan;
  const cost=pl.steps.reduce((a,x)=>a+(x.t==='mv'?x.cost:x.t==='atk'?foeAct(c.u[0],x.a).cost:x.t==='focus'?1:0),0);
  A(cost<=FOE.crab.ap,'краб: план у межах 4 ОД ('+cost+')');
  A(pl.steps.filter(x=>x.t==='atk').length===1&&pl.steps[0].t==='mv','краб за 2 клітинки: крок (1 ОД) і одна атака (2 ОД), на другу ОД не вистачає');
  c=arena([one('crab',2,3)],1,3);const p2=foeSim(c).get(c.u[0]).plan;A(p2.steps.filter(x=>x.t==='atk').length===2&&!p2.steps.some(x=>x.t==='mv'),'краб поруч: дві атаки (ліміт 2)');
  c=arena([one('crabArm',2,3,{cdAt:{clamp:99}})],1,3);A(foeSim(c).get(c.u[0]).plan.steps.filter(x=>x.t==='atk').length===1,'панцирний краб: ліміт 1 атака');
  // стеля руху: утопленик із 4 ОД іде не далі 2 клітинок
  c=arena([one('drowned',8,3)],1,3,'shore');const pd=foeSim(c).get(c.u[0]).plan;const mv=pd.steps.filter(x=>x.t==='mv');
  A(mv.length===1&&mv[0].path.length-1<=2,'утопленик: стеля руху 2 клітинки');
  // вода коштує 2 ОД для пішого
  c=arena([one('crab',6,2)],1,3,'pools');const R=foeReach(c,c.u[0],foeV(c),[6,2],4,2);const w=[...R.values()].find(n=>n.x===5&&n.y===2&&tileAt('pools',5,2)==='~');
  A(!w||w.cost===2,'вода 2 ОД для пішого');
  // літун: 1 ОД і над водою
  c=arena([one('gull',6,1)],1,3,'pools');const Rg=foeReach(c,c.u[0],foeV(c),[6,1],6,4);A([...Rg.values()].some(n=>tileAt('pools',n.x,n.y)==='~'&&n.cost===n.steps),'літун: 1 ОД за клітинку й над водою');
  // CD: після затиску — не раніше ніж через 3 власні ходи
  c=arena([one('crabArm',2,3)],1,3);A(c.u[0].int0.a==='clamp','намір: подвійний затиск');Math.random=()=>0.99;act('c_end');Math.random=RND0;
  A(c.u[0].cdAt.clamp===c.u[0].step+3,'перезарядка затиску 3 власні ходи');A(s.cb&&c.u[0].int0.a!=='clamp','наступного ходу затиску не буде');
  // ривок: 2 ОД — до 3 клітинок законним маршрутом, у межах стелі руху
  c=arena([one('ratSwift',7,4)],1,3,'store');const u=c.u[0];A(u.int0.a==='dash'||u.int0.a==='a','намір спритного пацюка');
  const dc=foeDashCells(c,u,foeV(c),[7,4]);A(dc.length&&dc.every(n=>n.steps<=3),'ривок: не більше 3 клітинок');
}

/* 3. Прогноз = виконання; прогноз без RNG і без змін стану */
for(const [units,a,h] of [[['crab',4,2],['crab',6,4]],[['rat',6,2],['rat',7,4],['ratBig',8,3]],[['gull',8,1],['gullDive',9,4]],[['drowned',5,3],['drownedNet',7,5]],[['crabArm',4,3],['crabLong',6,2]]].map(u=>[u,u[0][0].startsWith('rat')?'store':u[0][0].startsWith('drown')?'shore':'pools',[1,3]])){
  const c=arena(units.map(([t,x,y])=>one(t,x,y)),h[0],h[1],a);
  let calls=0;const R0=Math.random;Math.random=()=>{calls++;return R0()};const before=stateJSON(c);foeSimMemo=null;const sim=foeSim(c);Math.random=R0;
  A(calls===0&&stateJSON(c)===before,'прогноз не кидає кістки й не змінює стан: '+units.map(x=>x[0]).join('+'));
  {const F=cbForecast(c),sum=[...sim.values()].reduce((a,r)=>a+r.hits.reduce((b,h)=>b+h.v,0),0);A(F.certain+F.possible<=sum&&(sum===0||F.certain+F.possible>0),'загроза в панелі — з плану (кожна атака окремо): '+(F.certain+F.possible)+' ≤ '+sum)}
  const ends=new Map([...sim].map(([u,r])=>[u,(r.plan.end||[u.x,u.y]).join(',')]));const nAtk=new Map([...sim].map(([u,r])=>[u,r.plan.steps.filter(x=>x.t==='atk').length]));
  s.h.hp=999;let n=0;const st0=strikeCount;Math.random=()=>0.5;c.guard=0;act('c_end');Math.random=R0;
  for(const [u,e] of ends)if(u.hp>0&&!u.gone)A([u.x,u.y].join(',')===e,'виконання = прогноз: '+u.t+' '+[u.x,u.y]+' vs '+e)}
var strikeCount=0;

/* 4. Телеграф і обмежене перепланування */
{let c=arena([one('gullDive',4,2)],1,3,'pools');const u=c.u[0];A(u.int0.a==='dive'&&u.int0.tx===1&&u.int0.ty===3,'пікірування оголошено в клітинку героя');
  c.hx=1;c.hy=5;foeSimMemo=null;const r=foeSim(c).get(u);A(r.plan.steps.some(x=>x.t==='atk'&&x.a==='dive'&&x.tx===1&&x.ty===3),'зона не переноситься за героєм');
  A(!r.hits.some(h=>h.k==='dive'),'вийшов із зони — прогноз без шкоди пікірування');
  const hp=s.h.hp;Math.random=()=>0.5;act('c_end');Math.random=RND0;A(s.h.hp===hp||!s.cb,'пікірування в порожню клітинку не ранить');
  c=arena([one('crab',3,3)],1,3);c.hx=1;c.hy=4;foeSimMemo=null;const r2=foeSim(c).get(c.u[0]);A(r2.cond&&/≈/.test(foePlanTxt(c,c.u[0])),'звичайна атака йде слідом і позначена як умовна')}

/* 5. Мораль: стани, тригери, безстрашність; без чисел у UI */
{let c=arena([one('rat',6,2),one('rat',7,4),one('ratBig',8,3)],1,3,'store');const[r1,r2,rb]=c.u;
  A(morState(r1)==='ok'&&morState(rb)==='up','стартові стани');
  const m1=r1.mor;r2.hp=1;dmgTo(r2,50,1,0,'m');A(r1.mor===m1-10,'загибель свого −10');
  const m2=r1.mor;rb.hp=1;dmgTo(rb,50,1,0,'m');A(r1.mor===m2-25,'загибель ватажка −25 (не −10 разом)');
  c=arena([one('rat',6,2),one('rat',7,4)],1,3,'store');const a=c.u[0],m3=a.mor;a.hp=Math.ceil(a.max*.24)+3;dmgTo(a,3,1,0,'');if(a.hp>0&&a.hp<a.max*.25)A(a.mor<=m3-15&&a.lowMor,'тяжке поранення −15 один раз');
  const m4=a.mor;a.hp=a.max;a.lowMor=1;Math.random=()=>0;dmgTo(a,1,1,0,'m',{critAdd:100});Math.random=RND0;A(a.mor===Math.max(0,m4-5)||a.hp<=0,'потужний удар −5');
  a.mor=50;morAdd(a,15,'test');A(a.mor===65,'підкріплення +15');a.mor=5;morAdd(a,-50);A(a.mor===0,'межі 0–100');
  for(const [v,st] of [[90,'up'],[75,'ok'],[50,'unsure'],[30,'fear'],[10,'panic']]){a.mor=v;A(morState(a)===st,'поріг '+st)}
  const d=one('drowned',5,3);A(morState(d)==='none'&&(morAdd(d,-50),d.mor==null),'безстрашний не має шкали');
  // паніка: тікає з поля, не kill, без луту, XP 50%
  c=arena([one('gull',9,1),one('gull',9,4)],1,3,'pools');const g=c.u[0];g.mor=5;g.intDirty=1;const k0=s.kills.gull||0,f0=s.inv.feather||0,x0=s.h.xp;
  Math.random=()=>0.99;act('c_end');Math.random=RND0;A(g.gone&&g.fled&&(s.kills.gull||0)===k0&&(s.inv.feather||0)===f0,'паніка: чайка втекла — без kill і без пір’я');
  A(s.h.xp>x0,'втеча дає частину досвіду');
  // UI: лише піктограма й слова; жодного числа моралі
  c=arena([one('rat',6,2),one('rat',7,4)],1,3,'store');s.tutSeen.foeMorale=1;c.u[0].mor=77;c.u[1].mor=77;s.tab='hero';render();
  const html=rCombat();A(/mor-ok/.test(html)&&!/77/.test(html.replace(/\\d+%/g,'')),'мораль у бою — лише піктограма, без числа');
  A(!/мораль[^<]{0,12}\\d/i.test(html),'жодних чисел біля слова «мораль»')}

/* 6. Контроль: 4 категорії */
{let c=arena([one('gull',3,3)],1,3,'pools');const g=c.u[0];c.hx=2;c.hy=3;techPush(g,false);A(g.x===5,'легка категорія: відштовхування на клітинку далі ('+g.x+')');
  c=arena([one('drowned',3,3)],2,3,'shore');const d=c.u[0];d.focus=15;techPush(d,false);A(d.x===3&&d.focus===5,'важкий утопленик не зрушив, −10 фокусу');
  d.focus=15;A(!techStun(d)&&d.focus===5,'важкого не звалиш: −10 фокусу');
  const n=one('drownedNet',5,3);A(foeCtl(n)==='normal'&&foeCtl(Object.assign(one('drownedNet',5,4),{trait:'hard'}))==='heavy','загартований — на крок важчий')}

/* 7. Залякування за новим правилом: без kill і луту, XP 50%, репутація лишається */
{base();s.h.a.speech=10;s.h.lvl=6;startFight('cavegate','L:cave.gate.fight');const c=s.cb,u=c.u[0];u.hp=2;c.hx=u.x-1;c.hy=u.y;c.ap=5;const k0=s.kills.scout||0,co=s.r.coin,f0=fac('silent');
  Math.random=()=>0;act('c_scare');Math.random=RND0;A(u.gone&&(s.kills.scout||0)===k0&&s.r.coin===co&&fac('silent')>f0,'залякування: здався — без kill/луту, репутація +')}

/* 8. Сумісність: перший краб і вправи — чинна модель; бої II+ — чинний виконавець */
{base();s.f.crab1=0;startFight('crab1','crab1');A(!s.cb.u[0].ai,'перший краб — без нової моделі');
  base();startFight('hold','L:chaika.hold.down');{const L=s.cb.u.filter(u=>!EN[u.t].obj&&!EN[u.t].ally&&!u.role);A(L.length&&L.every(u=>u.ai===2)&&L.every(u=>foeAP(u)===EN[u.t].mv+3),'трюм «Чайки» (II) — адаптер: профіль, ОД = рух + 3, дії — чинний виконавець');
    A(L.every(u=>foePlanned(u)&&uIntent(u)[0]===uIntentL(u)[0]),'адаптер — через планувальник, дія виду — чинним правилом')}
  base();s.f.zinovii=1;giveI('club');act('equip','club');s.tab='home';popB=ZINOVII_CARD;s.h.hp=maxHP();act('drill','blunt.0');A(s.cb&&s.cb.drill&&!s.cb.u.some(u=>u.ai),'вправи Зиновія — без нової моделі');act('c_flee');
  base();startFight('gnat','test');A(!s.cb.u.find(u=>u.t==='gnat').ai&&s.cb.u.filter(u=>u.t==='scout').every(u=>u.ai===2),'боси — чинні правила, їхня свита — адаптер');
  base();startFight('rats',MARTIN_RATS_WIN);A(s.cb.u.every(u=>u.ai),'сюжетні пацюки етапу I — нова модель')}

/* 9. Території: гейти через сюжетні прапорці, пороги, відновлення, III один раз, поразка не рахується */
{base();for(const id in TERR)A(!TERR[id].open()||id==='pools','до сюжетних кроків відкриті лише калюжі ('+id+')');
  s.f.zinovii=1;A(TERR.nests.open(),'гнізда після Зиновія');s.localProgress.deck={openHatch:1};A(TERR.wrecks.open(),'уламки після люка');
  s.f.rats=1;A(TERR.stash.open(),'сховища після трюму');s.f.horpyna=1;A(TERR.nets.open(),'сіті після Горпини');
  A(!TERR.mist.open(),'Межа Мли — ще ні');s.floors.gallery=1;s.f.drown1=1;A(TERR.mist.open()&&!!terrWhy('mist',2),'Межа Мли I відкрита, II — після облоги');s.f.siege1=1;
  const o=terrS('pools');A(!!terrWhy('pools',2)&&!!terrWhy('pools',3),'II і III закриті спершу');
  const win=(id,z)=>{act('terrGo',id+':'+z);const c=s.cb;if(!c)return false;for(const u of c.u)if(u.ai)u.hp=0;act('c_end');s.dlg=[];return !s.cb};
  A(win('pools',1),'перемога в I');A(!!terrWhy('pools',1)&&/відплив/.test(terrWhy('pools',1)),'популяцію витрачено до наступного відпливу');
  A(terrS('pools').w1===1,'лічильник I');const nextTide=()=>{s.tideEpoch=(s.tideEpoch??Date.now())-TIDE*1000};const c0=tideCyc();nextTide();A(tideCyc()===c0+1,'наступний цикл припливу');
  A(win('pools',1)&&terrS('pools').w1===2&&!/перемог/.test(terrWhy('pools',2))&&/відплив/.test(terrWhy('pools',2)),'II відкрита після 2 перемог у I; популяція спільна — чекає наступного відпливу');
  nextTide();A(win('pools',2)&&terrS('pools').w2===1,'перемога в II');
  nextTide();A(win('pools',1)&&terrS('pools').w1===3,'третя в I');A(!!terrWhy('pools',3),'III ще закрита: треба 2 у II');
  nextTide();win('pools',2);A(!terrWhy('pools',3),'III відкрита після 3+2, без припливу й таймера');
  // III: поразка не рахується, повтор дозволено; перемога — назавжди, нагорода раз
  s.dbgTide='high';act('terrGo','pools:3');A(!!s.cb,'III доступна й на повній воді');s.h.hp=0;act('c_end');s.dlg=[];A(!terrS('pools').done&&!terrWhy('pools',3),'поразка в III — повтор дозволено');
  s.h.hp=maxHP();const sh0=s.inv.cshell||0;A(win('pools',3)&&terrS('pools').done&&s.odd.oldClaw&&(s.inv.cshell||0)>=sh0+4,'III: перемога, трофей і 4 панцирі');
  const sh1=s.inv.cshell||0;act('terrGo','pools:3');A(!s.cb&&(s.inv.cshell||0)===sh1,'III після перемоги не повторюється');
  nextTide();s.dbgTide='low';A(!terrWhy('pools',1),'I/II лишаються доступними після III');
  // reload: лічильники й відновлення зберігаються
  save();const st=JSON.stringify(s.terr);load();A(JSON.stringify(s.terr)===st,'reload зберігає території');
  // повторний досвід ×0,35, перша спроба — повний
  // Повний досвід — за першу ПЕРЕМОГУ; поразка з частковими вбивствами не дає ні досвіду, ні обліку, ні матеріалів.
  {base();s.f.crab1=1;let got=0;const X0=xp;xp=n=>{got+=n};const k0=JSON.stringify(s.kills),r0=JSON.stringify(s.inv);
   act('terrGo','pools:1');let c=s.cb;const L=c.u.filter(u=>u.ai);dmgTo(L[0],999,1,1,'m');A(L[0].hp<=0&&got===0&&JSON.stringify(s.kills)===k0,'вбивство в бою території — облік і досвід відкладено');
   s.h.hp=0;act('c_end');s.dlg=[];A(!s.cb&&got===0&&JSON.stringify(s.kills)===k0&&JSON.stringify(s.inv)===r0&&!terrS('pools').r1,'поразка: ні досвіду, ні обліку, ні матеріалів');
   s.h.hp=maxHP();terrS('pools').cyc=-1;act('terrGo','pools:1');c=s.cb;const full=c.u.filter(u=>u.ai).reduce((a,u)=>a+foeXP(c,u),0);for(const u of c.u.filter(u=>u.ai))dmgTo(u,999,1,1,'m');if(s.cb)act('c_end');s.dlg=[];
   A(!s.cb&&got===full&&(s.kills.crab||0)>0,'перша перемога — повний досвід ('+got+'/'+full+') і облік');
   got=0;terrS('pools').cyc=-1;act('terrGo','pools:1');c=s.cb;for(const u of c.u.filter(u=>u.ai))dmgTo(u,999,1,1,'m');if(s.cb)act('c_end');s.dlg=[];
   A(got===Math.round(full*.35),'повторна перемога — ×0,35 ('+got+')');xp=X0}}

/* 10. Еліти лише після Горпини, у II/III */
{base();s.f.zinovii=1;const o=terrS('nests');o.w1=3;o.w2=2;act('terrGo','nests:3');A(s.cb&&!s.cb.u.some(u=>u.trait),'до Горпини III — без еліти');if(s.cb){act('c_flee');s.cb=null;s.dlg=[]}
  s.f.horpyna=1;act('terrGo','nests:3');A(s.cb&&s.cb.u.filter(u=>u.trait).length===1,'після Горпини III — одна еліта');
  A(s.cb&&/Ватажок/.test(rCombat()),'еліта видима за назвою');if(s.cb){act('c_flee');s.cb=null}
  base();act('terrGo','pools:1');A(s.cb&&!s.cb.u.some(u=>u.trait||u.el),'зона I без еліт і без старих випадкових бонусів')}

/* 11. Уроки: до першого застосування, одна на старті, друга — з другого ходу */
{base();act('terrGo','pools:1');A(s.cb&&s.cb.lesson==='foeAP'&&s.tutSeen.foeAP,'урок «Ходи ворогів» на старті першого бою з новою моделлю');
  Math.random=()=>0.99;act('c_end');Math.random=RND0;A(!s.cb||!s.cb.lesson,'повний урок — лише один, на старті бою');
  A(tutIds().includes('foeAP'),'урок у довіднику');}

/* 12. Бестіарій: зустріч → опис; перемога → дії; 3 перемоги → поведінка; дослідження → слабкі сторони */
{base();s.seenE.crabArm=1;let h=bestCard('crabArm');A(/Переможи/.test(h)&&!/Подвійний затиск/i.test(h),'зустріч: лише опис');
  s.kills.crabArm=1;h=bestCard('crabArm');A(/подвійний затиск/i.test(h)&&!/Поведінка:/.test(h),'перемога: характерні дії');
  s.kills.crabArm=3;h=bestCard('crabArm');A(/Поведінка:/.test(h)&&!/\\d+%/.test(h.split('Поведінка')[1]),'спостереження: поведінка словами');
  s.rs.a_crab=1;A(/Слабкі сторони/.test(bestCard('crabArm')),'дослідження: слабкі сторони')}

/* 13. Збереження посеред бою: план, CD, мораль, ОД */
{const c=arena([one('rat',6,2),one('ratBig',8,3)],1,3,'store');c.u[0].mor=55;c.u[1].cdAt={maul:7};const I=JSON.stringify(c.u.map(u=>u.int0));save();load();
  A(s.cb&&JSON.stringify(s.cb.u.map(u=>u.int0))===I&&s.cb.u[0].mor===55&&s.cb.u[1].cdAt.maul===7&&s.cb.u[0].ai,'reload посеред бою: наміри, мораль і перезарядки на місці')}

/* 14. Одноразові сутички: один раз */
{base();act('oneGo','rift');A(s.cb&&s.cb.win==='O:rift','розколина починається з берега');for(const u of s.cb.u)u.hp=0;act('c_end');s.dlg=[];
  A(s.oneoff.rift&&!s.cb,'одноразова перемога записана');act('oneGo','rift');A(!s.cb,'вдруге не починається')}

console.log('fails',fails);
`);
