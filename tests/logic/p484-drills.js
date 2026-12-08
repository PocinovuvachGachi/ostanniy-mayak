/* P4.8.4 (рев'ю 6239137697): практичні вправи із Зиновієм — здійсненність кожної вправи легальним комплектом
   лише звичайними діями бою (без телепортів, без підкручених ОД, без прямих drillEvent), і повна ізоляція навчальних боїв. */
require('../harness.js')(`
let fails=0,raw='';
const A=(ok,message)=>{if(!ok){fails++;console.log('FAIL',message)}};
localStorage.setItem=(_,value)=>{raw=value};
localStorage.getItem=()=>raw;
const RND0=Math.random;
let seed=1;const lcg=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648};
function base(){s=fresh();s.f.crab1=1;s.f.looked=1;s.tabs.hero=1;s.floors.work=1;s.dlg=[];NOGAP=1;s.f.zinovii=1;s.tab='home';popB=ZINOVII_CARD}
const setA=o=>{for(const k in o)s.h.a[k]=o[k]};
function kit(list){for(const id of list){giveI(id);act('equip',id)}s.h.hp=maxHP();s.dlg=[]}

// Які дії потрібні вправі: m — удар, h — потужний удар, r — постріл, g — захисна стійка; minD — найменша відстань.
const PLAN={blunt:[{a:'m'},{a:'h'}],short:[{a:'m',turn:1},{a:'m'}],pole:[{a:'m',minD:2},{a:'m',minD:2}],chop:[{a:'m'},{a:'h'}],
  throw:[{a:'r',minD:4},{a:'r'}],shield:[{a:'g'},{a:'g',then:'m'}]};
const actAP=p=>p.a==='h'?heavyAP():p.a==='r'?shotAP():wAP();
const fits=(p,c,u,x,y)=>{const d=dist(x,y,u.x,u.y);if(p.minD&&d<p.minD)return false;
  if(p.a==='r')return d>1&&d<=rngOf()&&los(c,x,y,u.x,u.y);return d<=1||(d<=reach()&&los(c,x,y,u.x,u.y))};
function step(p){const c=s.cb,u=c.u[0];c.sel=0;
  if(p.a==='g'){const x=c.drill;if(p.then&&x.shielded!==undefined&&(c.round||0)>x.shielded&&inReach(u)&&c.ap>=wAP()){act('c_atk');return}
    act('c_guard');if(s.cb&&s.cb.ap>0)act('c_end');return}
  const need=actAP(p);
  if(fits(p,c,u,c.hx,c.hy)&&c.ap>=need){act(p.a==='h'?'c_heavy':p.a==='r'?'c_shoot':'c_atk');return}
  const D=heroMoveMap(c);let best=null,bv=-1e9;
  for(let y=0;y<D.length;y++)for(let x=0;x<D[y].length;x++){const k=D[y][x];if(!(k>0)||k>c.ap||unitAt(c,x,y))continue;
    const ok=fits(p,c,u,x,y)&&c.ap-k>=need,d=dist(x,y,u.x,u.y);
    const v=(ok?100:0)-(p.minD?Math.abs(d-Math.max(p.minD,p.a==='r'?4:2)):d)*3-k;if(v>bv){bv=v;best=x+','+y}}
  // Без вигоди від кроку — чекати наступного ходу.
  if(best&&(bv>=100-20||!fits(p,c,u,c.hx,c.hy))){const ap=c.ap;act('c_cell',best);if(s.cb&&s.cb.ap!==ap)return}
  act('c_end')}
function run(F,i,label,maxTurns=40){
  const p=PLAN[F][i],D=DRILLS[F][i];s.dlg=[];
  if(!drillCan(D)||!drillArmed(F)){act('drill',F+'.'+i);A(!s.cb,label+': недоступна вправа не стартує');
    const b=drillButtons();if(!/ОД|клітинки|Візьми/.test(b))console.log(b);A(/disabled|aria-disabled/.test(b)&&/ОД|клітинки|Візьми/.test(b),label+': кнопка неактивна з поясненням');return 'blocked'}
  const hp0=s.h.hp;act('drill',F+'.'+i);A(s.cb&&s.cb.drill,label+': вправа стартує');if(!s.cb)return 'fail';
  let n=0,guard=0;while(s.cb&&n<maxTurns&&guard<2000){guard++;const r=s.cb.round||0;step(p);if(s.cb&&(s.cb.round||0)!==r)n++}
  const ok=!s.cb&&drillDone(F,i);A(ok,label+': опанована звичайними діями за '+maxTurns+' ходів (ходів '+n+')');
  A(s.h.hp===hp0,label+': здоров’я рівно стартове ('+s.h.hp+' / '+hp0+')');
  if(s.cb){act('c_flee');s.cb=null}return ok?'ok':'fail'}

/* 1. Здійсненність: кожна вправа × легальна зброя сімейства × кілька зерен. */
const KITS={blunt:[['oar'],['club']],short:[['knife'],['cknife']],pole:[['harpoon'],['spear'],['rspear']],chop:[['axe'],['cleaver']],
  throw:[['oar','sling'],['club','bsling']],shield:[['club','wshield'],['knife','cshield'],['axe','cshield']]};
for(const F in KITS)for(const k of KITS[F])for(const i of [0,1])for(const sd of [1,2,3]){
  base();seed=sd*7919;Math.random=lcg;kit(k);const r=run(F,i,F+i+' '+k.join('+')+' зерно '+sd);
  A(r==='ok',F+i+' '+k.join('+')+': базовий герой виконує вправу');Math.random=RND0}

/* 2. Важкі комплекти: панцир (перший крок +1 ОД), наручі, панцирний щит, висока броня; перевантаження. */
for(const [F,i,k] of [['shield',0,['axe','cshield','carapace','bracers']],['shield',1,['club','cshield','carapace','bracers']],
  ['pole',1,['spear','carapace','bracers']],['chop',1,['axe','carapace','bracers']],['blunt',1,['club','wshield','carapace','bracers']],
  ['throw',0,['oar','sling','carapace']],['short',0,['knife','carapace','bracers']]]){
  base();seed=4242;Math.random=lcg;kit(k);A(armor()>=3,'висока броня в комплекті '+k.join('+'));
  A(run(F,i,F+i+' важкий '+k.join('+'))==='ok',F+i+' з панциром виконується');Math.random=RND0}
// Перевантаження: ОД менше за потужний удар сокирою — вправу не почати, кнопка пояснює; після полегшення — виконується.
base();kit(['axe','carapace']);s.r.scrap=0;for(const id of ['spear','rspear','cleaver','club'])giveI(id);s.pack=['axe','spear','rspear','cleaver'];
s.h.a.str=1;s.h.a.con=1;
A(maxAP()<heavyAP(),'перевантажений герой: ОД '+maxAP()+' < потужний удар '+heavyAP());{A(run('chop',1,'chop1 перевантаження')==='blocked','перевантаженому важкий замах не дається, але пояснено');
  s.pack=['axe'];s.h.a.str=10;s.h.a.con=10;s.h.hp=maxHP()}
seed=99;Math.random=lcg;A(maxAP()>=heavyAP()&&run('chop',1,'chop1 після полегшення')==='ok','після полегшення важкий замах виконується');Math.random=RND0;
// Далекий постріл: коротка дальність блокує з поясненням (простою пращею 5 клітинок — можна).
base();kit(['oar','sling']);A(drillCan(DRILLS.throw[0]),'праща 5 клітинок — вправа здалеку доступна');

/* 3. Ізоляція: усі шляхи завершення. */
function snapState(){return JSON.stringify({inv:s.inv,will:s.will&&s.will.value,seenE:s.seenE,kills:s.kills,c:s.c,fac:s.fac||{},wm:s.wm,sm:s.sm,
  wmSeen:s.wmSeen,xp:s.h.xp,lvl:s.h.lvl,st:s.h.stances||{},r:s.r,hand:s.hand,f:s.f})}
function setup(k=['club','wshield']){base();kit(k);s.inv.bomb=2;s.inv.ash=3;s.inv.net=1;s.floors.gallery=1;s.will={value:3,gallery:true,keeper:false};
  s.belt=['bomb','ash','net'];s.h.hp=maxHP()-4;s.dlg=[]}
// а) перемога «вбивством»: бомба, пастка й кровотеча не знищують опудало; звичайна перемога не настає.
setup();let st0=snapState(),hp0=s.h.hp;act('drill','blunt.0');let c=s.cb,u=c.u[0];
A(!s.seenE.dummy&&!s.seenE.trainer,'навчальні цілі не потрапляють у бестіарій');
u.hp=3;kill(u);A(s.cb&&u.hp>=1,'kill не знищує опудало');
u.hp=2;u.bleed=5;u.bleedT=3;dmgTo(u,50,1,0,'m');A(s.cb&&u.hp>=1,'удар не знищує опудало');
c.ap=c.ap;if(beltHas('bomb')){const ap=c.ap;c.ap=Math.max(c.ap,2);heroBomb(u);A(s.cb&&u.hp>=1,'бомба не знищує опудало')}
// Навіть якщо щось обнулило ціль напряму, кінець бою — лише завершення вправи, без звичайної перемоги.
u.hp=0;cbEnd('win');A(!s.cb&&!drillDone('blunt',0),'обнулена ціль — вправа не зарахована');
A(snapState()===st0&&s.h.hp===hp0,'після сутички все як було: предмети, воля, бестіарій, перемоги, досвід, рука');
// б) «поразка»: отрута чи інша шкода не дає звичайної поразки (без втрати монет), здоров’я — стартове, збереження одразу.
setup();st0=snapState();hp0=s.h.hp;raw='';act('drill','blunt.0');c=s.cb;s.h.hp=0;cbEnd('lose');
A(!s.cb&&snapState()===st0&&s.h.hp===hp0,'поразка у вправі — без штрафу монет, без lose(), здоров’я стартове');
A(raw&&JSON.parse(raw).cb===null,'завершення вправи одразу збережене');
// в) отрута в кінці ходу
setup();hp0=s.h.hp;act('drill','shield.0');c=s.cb;c.poison=3;s.h.hp=1;act('c_end');
A(!s.cb&&s.h.hp===hp0&&!drillDone('shield',0),'смертельна отрута в кінці ходу лише завершує вправу');
// г) втеча, воля й витратні предмети
setup();st0=snapState();hp0=s.h.hp;act('drill','blunt.0');c=s.cb;s.will.value=0;s.inv.bomb=0;s.inv.ash=1;s.hand='ranged';
act('c_flee');if(snapState()!==st0)console.log(snapState(),' | ',st0);A(!s.cb&&snapState()===st0&&s.h.hp===hp0,'втеча повертає волю, витратні предмети, руку');
// д) світ не відкочується: те, що прийшло ззовні за час вправи, лишається
setup();act('drill','blunt.0');s.inv.rope=(s.inv.rope||0)+2;const rope=s.inv.rope;act('c_flee');A(s.inv.rope===rope,'надходження у світі за час вправи не губляться');
// е) налякати чи вбити «людину» не можна: репутація й kills незмінні
setup(['spear']);st0=snapState();act('drill','pole.1');c=s.cb;u=c.u[0];A(!scareOk(u),'Зиновія не можна налякати');act('c_flee');A(snapState()===st0,'без репутації й kills');
// є) успіх: нагорода разово й після повернення стану
setup();hp0=s.h.hp;const sm0=s.sm||0;act('drill','blunt.0');c=s.cb;s.will.value=0;seed=5;Math.random=lcg;
let g=0;while(s.cb&&g++<300)step(PLAN.blunt[0]);Math.random=RND0;
A(!s.cb&&drillDone('blunt',0)&&s.wm.blunt===10&&s.h.hp===hp0&&s.will.value===3&&!(s.c.wins>0),'успіх: +10 майстерності, без перемоги, воля й здоров’я повернуто');
const wb=s.wm.blunt;s.dlg=[];act('drill','blunt.0');A(!s.cb&&s.wm.blunt===wb,'одноразово');

/* 4. Збереження: reload посеред вправи й після неї. */
setup();hp0=s.h.hp;act('drill','blunt.0');c=s.cb;s.will.value=1;save();load();
A(s.cb&&s.cb.drill&&s.cb.drill.snap&&s.cb.drill.snap.will===3,'reload посеред вправи — сутичка й знімок на місці');
act('c_flee');A(!s.cb&&s.will.value===3&&s.h.hp===hp0,'після reload вихід усе одно повертає стан');
save();load();A(!s.cb&&s.h.hp===hp0,'reload після виходу — без сутички');
setup();act('drill','blunt.0');seed=11;Math.random=lcg;g=0;while(s.cb&&g++<300)step(PLAN.blunt[0]);Math.random=RND0;
const w1=s.wm.blunt;save();load();A(drillDone('blunt',0)&&s.wm.blunt===w1,'reload після нагороди — без дубля');
s.dlg=[];act('drill','blunt.0');A(!s.cb&&s.wm.blunt===w1,'після reload вправа не повторюється');

console.log('fails',fails);
`);
