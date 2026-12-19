/* Симулятор живого гравця (issue #1).
   Бот грає людським темпом: клацає з паузами, читає діалоги, ходить у походи, б'ється, чекає.
   Нічого не знає наперед, крім відповідей на загадки й головоломки (за них — штраф часом, як на роздуми).
   Друкує, на якій хвилині що відкрилося, і шукає провали (довго нічого нового) та ривки (забагато одразу).

   node tests/sim/pace.js [профіль] [хвилин]     профілі: active (за замовчуванням), casual
   SIMJSON=1 — додатково вивести JSON для подальшого аналізу.
   SIMMARTIN=manual|mixed — маршрут до броду; SIMSTORM=1 — продовжити до штормового ліхтаря.
   SIMZERO=1 — контрольний запуск без запасу олії перед відкриттям темного трюму.
   SIMHOME=1 — гравець ще й проходить «Новий дім» (P4.6.6f): хатина, ремесло Горпини, ятері, пляшка, загадка, Бурштин.
   SIMQUIET=1 — вибрати тихий режим на першому уроці. SIMDIALOGS=1 — порахувати всі вікна до Причалу.
   SIMCHECK=1 — інваріанти цих історій на кожному кроці (друкує «FAIL …» і «fails N»). */
const SECRETS = process.env.SIMSECRETS || '';
const TACTICAL = process.env.SIMTACTICAL || '';
const secretRoute = SECRETS || TACTICAL === 'keeper' ? require('fs').readFileSync(require('path').join(__dirname,'secrets.js'),'utf8') : '';
const prof = process.argv[2] || 'active', LIMIT = +(process.argv[3] || 600);
require('../harness.js')(`(()=>{NOGAP=0;
const PROF=${JSON.stringify(prof)},LIMIT=${LIMIT},SECRETS=${JSON.stringify(SECRETS)};
const TACTICAL=${JSON.stringify(TACTICAL)};
const MARTIN=${JSON.stringify(process.env.SIMMARTIN||'')},STORM=${!!process.env.SIMSTORM},ZERO=${!!process.env.SIMZERO},HOME=${!!process.env.SIMHOME},CHECK=${!!process.env.SIMCHECK};
const FINAL=${!!process.env.SIMFINAL},FINALSNAP=${!!process.env.SIMFINALSNAP};
let finalSave=null,finalArrival=null;
if(FINAL){localStorage.getItem=()=>finalSave;localStorage.setItem=(k,v)=>{finalSave=v}}
function finalSnap(key){
  if(!FINALSNAP)return;
  save();console.log('FINALSNAP '+JSON.stringify({key,s}));
}
const P=PROF==='casual'?{click:2.5,act:5,read:12,fightStep:4,travel:25,think:180,idle:20}:{click:1.1,act:3,read:7,fightStep:3,travel:15,think:120,idle:10};
const QUIET=${!!process.env.SIMQUIET},COUNT_DIALOGS=${!!process.env.SIMDIALOGS};
let dialogCount=0,openingCount=0;
let T=0,acts=0;const meals={fish:0,prov:0},tried={};const ev=[],seen=new Set();
/* час іде: годинник, виробництво, перевірки — як у головному циклі */
function wait(sec,present=true){while(sec>0){const d=Math.min(5,sec);__adv(d*1000);s.t+=d;produce(d);if(present)s.lastAct=Date.now();checks();masteryNote();if(SECRETS&&SECRETS!=='skip')for(let w=d;w>0;w--)atmosphereTick(Math.min(1,w));sec-=d;T+=d;scan();spTick()}}
function A(a,i,cost){acts++;act(a,i);wait(cost==null?P.act:cost)}
const audit=[],mat=()=>Object.fromEntries(['wood','scrap','oil','fish','iron','coin'].map(k=>[k,Number(s.r[k].toFixed(3))]));
const rec=(id,data={})=>{if(MARTIN)audit.push({id,t:+mins(),...data})};
const mins=()=>(T/60).toFixed(1);
/* SIMSPOIL=1: шукає в показаному тексті назви місць, людей і громад, яких гравець ще не знає (#39) */
const SPN=[[/Причал/,()=>KN('village')],[/«Чайк/,()=>KN('chaika')],[/Вересов/,()=>KN('cliffs')],[/Затока Мулу|Затоці Мулу|Затоку Мулу/,()=>KN('bay')],[/Мовчун/,()=>FAC.silent.known()],[/Гнат/,()=>KN('gnat')],
  [/Ярем/,()=>KN('yarema')],[/Левк/,()=>KN('levko')],[/Ганн[аиіу]/,()=>KN('hanna')],[/Мирон/,()=>KN('myron')],[/Тиміш/,()=>KN('tymish')],[/Март[аиіу](?![а-яіїєґ])/,()=>KN('marta')],[/Олес[яюі]/,()=>KN('olesya')],
  [/Устин/,()=>KN('ustyna')],[/Кіндрат/,()=>KN('kindrat')],[/Северин/,()=>KN('severyn')],[/Захар/,()=>KN('zakhar')],[/Острів Хибних|Острова Хибних|Острові Хибних/,()=>KN('fort')],[/Скляна коса|Скляній косі|Скляну косу/,()=>KN('spit')],[/Торф’ян/,()=>KN('bog')]];
const SPOIL=${!!process.env.SIMSPOIL},spQ=[],spSeen=new Set(),heard=new Set();
/* назва, яку гравцеві вже сказали в розмові чи записці, або яку видно на місці, де він стоїть, — почута; у вкладках шукаємо лише не почуті */
function spHeard(txt){const plain=String(txt||'').replace(/<[^>]*>/g,' ');SPN.forEach(([re],i)=>{if(re.test(plain))heard.add(i)})}
function spCheck(txt,where){if(!txt)return;const ui=where.startsWith('вкладка');const plain=String(txt).replace(/<[^>]*>/g,' ');for(const[j,[re,kn]]of SPN.entries()){const m=plain.match(re);if(!m||kn()||ui&&heard.has(j))continue;const i=m.index,ex=plain.slice(Math.max(0,i-50),i+40).replace(/\\s+/g,' ').trim();
  const key=re+'|'+ex.slice(0,30);if(spSeen.has(key))continue;spSeen.add(key);console.log(ui?'SPOIL':'SPOIL-TEXT',mins(),'хв',where,'«'+m[0]+'»:',ex)}if(!ui)spHeard(plain)}
if(SPOIL){const _say=say;say=(m,t)=>{spQ.push([m,'say']);return _say(m,t)};const _dlg=dlg;dlg=d=>{spQ.push([(d.title||'')+' '+(d.body||'')+' '+(d.gains||[]).join(' '),'dlg']);return _dlg(d)}}
let spT=0;function spTick(){if(!SPOIL)return;while(spQ.length>4){const[m,w]=spQ.shift();spCheck(m,w)}
  if(T-spT>=120){spT=T;while(spQ.length){const[m,w]=spQ.shift();spCheck(m,w)}if(s.at&&LOC[s.at])for(const S of LOC[s.at].spots)if(!S.show||S.show())spHeard(S.n+' '+(typeof S.d==='function'?S.d():S.d||''));if(!s.cb){const t0=s.tab;for(const t in s.tabs){s.tab=t;render();for(const k in els)if(k==='main'||k==='stage'||k==='top')spCheck(els[k].innerHTML,'вкладка '+t)}s.tab=t0}}}
/* що вважаємо відкриттям */
function mark(k,label,major){if(seen.has(k))return;seen.add(k);ev.push({t:T,k,label,major});
  if(COUNT_DIALOGS&&k==='vis:village')console.log('DIALOGS '+JSON.stringify({quiet:!!s.quietLessons,total:dialogCount,opening:openingCount,minutes:Math.round(T/6)/10}));
  if(FINAL&&k==='vis:village'){save();finalArrival=finalSave}
  if(FINALSNAP&&['f:wreck','floor:work','f:rats','f:horpyna','f:signal','f:fordDone'].includes(k))finalSnap(k);
  if(MARTIN&&['f:wreck','f:deckSeen','f:zinovii','f:rats','rune:b','ford:poles','ford:steps','ford:rope','f:tracks','tab:kitchen','f:drown1','f:horpyna','floor:gallery','f:fordSeen','f:siege1','f:fordDone','it:storm','vis:village'].includes(k))rec(k,{mat:mat()});
}
function scan(){for(const t in s.tabs)mark('tab:'+t,'вкладка «'+(TABS.find(x=>x[0]===t)||[t,SUBT[t]||t])[1]+'»',1);
  for(const f in s.floors)if(s.floors[f])mark('floor:'+f,'поверх: '+((FL.find(x=>x.id===f)||{}).n||f),1);
  if(s.b.hearth)mark('b:hearth','вогнище',1);for(const b of BD)if(s.b[b.id])mark('b:'+b.id,'будівля: '+b.n,1);
  for(const b of BD)if(s.bdSeen?.[b.id])mark('bp:'+b.id,'креслення: '+b.n,1);
  for(const r of RC)if(s.rcSeen?.[r.id])mark('rc:'+r.id,'рецепт: '+(r.n||IT[r.out]?.n||r.id),1);
  if(s.shf&&SHF[s.shf])mark('shf:'+s.shf,'на березі: '+SHF[s.shf].n,1);
  for(const l in s.disc)mark('disc:'+l,'місце на мапі: '+LOC[l].n,1);for(const l in s.visited||{})mark('vis:'+l,'побував: '+LOC[l].n,0);
  for(const r in s.rs)mark('rs:'+r,'дослідження: '+(RS.find(x=>x.id===r)||{}).n,1);
  for(const n in s.nv||{})if(s.nv[n])mark('nv:'+n,'нова механіка: '+n,1);
  s.chs.forEach((c,i)=>mark('ch:'+i,'розділ '+(i+1),1));
  for(const k in s.inv)if(s.inv[k]&&IT[k])mark('it:'+k,'річ: '+IT[k].n,0);
  for(const k of RES)if(s.seen[k])mark('res:'+k,'ресурс: '+k,1);
  if(s.vq&&s.vq.t)for(const k in s.vq.t)mark('vq:'+k,'прохання: '+k,1);if(s.c&&s.c.vg)mark('vg:'+s.c.vg,'справа на Причалі №'+s.c.vg,1);if(s.f.reefmap)mark('reefmap','карта рифів',1);if(s.met.levko)mark('rot:'+rotRank(),'Причал: '+RW[rotRank()],1);if(has('key'))mark('key','ключ Ганни',1);for(const k in s.odd)mark('odd:'+k,'дивина: '+OD[k].n,1);for(const k in s.runes||{})mark('rune:'+k,'камінь з написом',1);for(const k in s.ford||{})mark('ford:'+k,'брід: '+k,1);
  if(s.f.driftRack)mark('work:driftRack','уловлювач плавника',1);
  mark('lvl:'+s.h.lvl,'рівень героя '+s.h.lvl,0);
  for(const[n,ok]of[['I',()=>s.f.fordDone],['II',()=>has('key')||s.floors.study],['III',()=>s.f.ostap],['IV',()=>s.f.schooner],['V',()=>s.f.won2]])if(!PROG[n]&&ok())PROG[n]=progSnap();
  for(const k of ['hookPlan','hook','rodPlan','rod','dryPlan','dryRack','dryHung','dryMade','wreck','deckSeen','people','boat','schooner','won','siege1','ostap','chest','crypt','stones','fordSeen','fordDone','gullrack','rats','drown1','zinovii','horpyna','cache','tracks','seal','signal','martinSet','reunion','herbsDone','rsiege','curMet','goatDone','three','lightPlan'])if(s.f[k])mark('f:'+k,'подія: '+k,1)}
const PROG={},A0=Object.values(s.h.a).reduce((a,b)=>a+b,0);
function progSnap(){const at=Object.values(s.h.a).reduce((a,b)=>a+b,0)-A0+(s.h.pts||0),sk=Object.values(s.h.k).reduce((a,b)=>a+b,0)+(s.h.sp||0),tl=Object.keys(s.h.ft).filter(k=>s.h.ft[k]).length+(s.h.fp||0);let xt=s.h.xp;for(let l=1;l<s.h.lvl;l++)xt+=need(l);return{t:T,lvl:s.h.lvl,at,sk,tl,xt:Math.round(xt)}}
/* діалоги: читаємо й тиснемо першу кнопку */
function dialogs(){let g=0;while((s.dlg||[]).length&&g++<30){const d=s.dlg[0];dialogCount++;if(T<600)openingCount++;if(d.title)mark('dlg:'+d.title,'діалог: '+d.title,0);wait(P.read);
  if(d.bgsel){act('bg',Object.keys(BGS)[0]);continue}
  const prep=d.crabw&&s.h.hp<maxHP()*.8&&d.btns?.find(b=>b[1]==='crabPrepare');
  // У локальній зоні гравець не кидає справу заради переходу з вікна новизни, креслення чи рецепта.
  const stayHere=localCurrent()&&d.btns?.some(b=>b[1]==='novgo'||b[1]==='dlggo')&&d.btns.find(b=>b[1]==='dlgok');
  const b=(QUIET&&d.btns?.find(x=>x[1]==='quietStart'))||prep||stayHere||d.btns?.[0];if(b){acts++;act(b[1],b[2]);if(s.cb)fight();continue}act('dlgok')}}
let fightActs=0;const _act=act;const TRACE=${!!process.env.SIMTRACE}?[]:null;let traceN=0;act=(a,i)=>{if(TRACE){TRACE.push(mins()+' '+a+' '+i+' '+s.tab+' '+localCurrent());if(TRACE.length>40)TRACE.shift();if(++traceN%300000===0)console.error('TRACE '+TRACE.join(' | '))}
  if(s.cb)fightActs++;
  const tracked=MARTIN&&(a==='holdOil'||a==='buy'&&['glass','oil'].includes(i)||a==='craft'&&['winchRestore','lamp','storm'].includes(i));
  const before=tracked&&mat();
  const result=_act(a,i);scan();hmx();
  if(before){
    const after=mat();
    if(Object.keys(before).some(k=>before[k]!==after[k]))rec(i?a+':'+i:a,{before,after});
  }
  return result;
};
/* SIMMASTERY=1 (P4.8.4): майстерність сімейств і щита на момент броду й наприкінці — природний темп без підкручування. */
const MASTERY_LOG=${!!process.env.SIMMASTERY},ARTI_GUARD_ROUTE=${['1','late'].includes(process.env.SIMARTI)};let masteryFord=null;
function masteryNote(){if(MASTERY_LOG&&!masteryFord&&s.f.fordDone)masteryFord={t:+(+mins()).toFixed(1),wm:Object.assign({},s.wm),sm:s.sm||0,drills:Object.keys(s.drill||{}).length}}
function fight(){if(${!!process.env.SIMSNAP}&&s.cb)console.log('SNAP '+JSON.stringify({t:T,enc:s.cb.enc,s}));const enc=s.cb?.enc,hp=s.h.hp,max=maxHP(),weapon=s.eq.weapon,w0=s.c.wins||0;fightActs=0;botFight(800);
  rec('fight:'+enc,{won:(s.c.wins||0)>w0,hp,max,end:s.h.hp,weapon,actions:fightActs});
  wait(fightActs*P.fightStep+10);mark('fight:'+(s.c.wins||0),'перемог у боях: '+(s.c.wins||0),0)}
/* герой: очки характеристик, умінь, таланти; спорядження */
const buildStat=${JSON.stringify(process.env.SIMBUILD||'')};
function hero(){let g=0;while(s.nv.grow&&s.h.pts>0&&g++<20){const k=(Object.hasOwn(s.h.a,buildStat)?[buildStat]:ARTI_GUARD_ROUTE&&s.h.a.con<4?['con']:Object.keys(s.h.a)).sort((a,b)=>s.h.a[a]-s.h.a[b])[0];if(s.h.pts<attrPrice(s.h.a[k]+1))break;A('attr',k,1)}
  g=0;while(s.nv.grow&&s.h.sp>0&&g++<20){const k=Object.keys(s.h.k).filter(k=>s.h.k[k]<skillCap()).sort((a,b)=>s.h.k[a]-s.h.k[b])[0];if(!k)break;A('skill',k,1)}
  g=0;while(s.nv.tal&&s.h.fp>0&&g++<5){const f=FT.find(f=>tVis(f)&&featOk(f)&&featPrice(f.id)<=s.h.fp);if(!f)break;A('feat',f.id,2)}}
const want=()=>{const L=[];const fi=FL.findIndex(f=>!s.floors[f.id]);const f=FL[fi];if(f&&(!f.req||f.req())&&(!f.it||afford({},f.it)))L.push(['floor',f.id,f.c]);
  for(const rc of RC)if(rcVisible(rc)&&!rc.multi&&(rc.craft||0)<=st('craft')&&gearWanted(rc.out))L.push(['craft',rc.id,rcCost(rc),rc.it]);
  if(s.tabs.study&&!s.rd)for(const r of RS)if(!s.rs[r.id]&&rsReady(r)&&rsNeedOk(r))L.push(['rs',r.id,(s.rdp||{})[r.id]!=null?{}:{lore:rsCost(r)}]);
  if(shoreHookReady())L.push(['hook','',HOOKC]);
  if(shoreRodReady())L.unshift(['craft','rod',RC.find(r=>r.id==='rod').c]);
  if(s.f.dryPlan&&!s.f.dryRack)L.unshift(['drybuild','',DRYC]);
  if(s.f.dryRack&&!dryBusy()&&!s.f.dryHung)L.unshift(['dryload','',{fish:DRYF}]);
  if(dryReady()&&drySpace())L.unshift(['drytake','',{}]);
  if(HOME)for(const w of homeWant())L.push(w);
  if(driftRackReady())L.unshift(['driftRack','',DRIFT_RACK_COST]);
  if(driftRackBuilt()&&(s.b.hearth||0)<8)L.push(['bld','hearth',bCost(HEARTH)]);
  for(const b of BD)if((MARTIN!=='manual'||!['boom','pot'].includes(b.id))&&b.show()&&!(b.max&&(s.b[b.id]||0)>=b.max)&&(s.b[b.id]||0)<6)L.push(['bld',b.id,bCost(b)]);
  if(s.b.shipyard&&!s.f.schooner)L.unshift(['schooner','',SCHOONER]);
  // SIMTERR=3: маршрут «усі шість територій до броду» — останній крок броду лише після шести III (межа — 6 годин гри);
  // попередні кроки броду й сюжет (облога) — як завжди.
  const holdFord=fordN()===FORD.length-1&&(
    ${process.env.SIMTERR==='3'}&&+mins()<360&&Object.keys(TERR).some(id=>!terrS(id).done)
    ||${process.env.SIMARTI==='shell-before'}&&+mins()<90&&!arti().q.fused
  );
  if(s.f.fordSeen&&!s.f.fordDone&&!holdFord){const P=fordReady();if(P)L.unshift(['ford',P.id,P.c])}
  /* провізія на походи: якщо є куди плисти, а нема з чим */
  for(const l in s.disc){const Lc=LOC[l];if(!Lc||!Lc.sea||l===s.at)continue;if(typeof locTodo==='function'&&!locTodo(l).length)continue;const need=seaCost(Lc)*2;if(s.r.prov<need){L.push(['trip',l,{prov:need}]);break}}
  return L};
function buy(){let did=0;const tg=target();for(const[a,i,c,it]of want()){if(a==='trip'||a==='home'||a==='ford'&&!tideLow())continue;
    /* покращення не з'їдають запас на головну ціль */
    if(a==='bld'&&((s.b[i]||0)>=1||tg&&(tg[0]==='ford'||tg[0]==='schooner'))&&tg&&tg[1]!==i&&Object.keys(c).some(k=>tg[2][k]&&s.r[k]-c[k]<tg[2][k]))continue;
    /* P4.8.4: необов'язкове спорядження бот купує лише із запасу (лишається ще стільки ж) і не з'їдає запас на головну ціль */
    // олія в етапі I дефіцитна (ліхтар броду): необов'язкове спорядження з олією — лише після броду
    if(a==='craft'&&optGear(i)&&!(OILBUY&&c.oil)&&(c.oil&&!s.f.fordDone||Object.keys(c).some(k=>s.r[k]<2*c[k])||tg&&tg[1]!==i&&Object.keys(c).some(k=>tg[2][k]&&s.r[k]-c[k]<tg[2][k])))continue;
    if(afford(c,it||{})){
      if(a==='craft'&&(i==='winchRestore'||i==='lamp'&&holdDarkSeen()&&!legacyLampPlan())&&!atWorkshop())act('tab','work');
      if(a==='driftRack'&&s.tab!=='home')act('tab','home');
      A(a,i);did=1;if(a==='craft'&&OILBUY&&['cloak','gloves','rjacket'].includes(i)&&has(i))console.log('OILBUY '+i+' '+(+mins()).toFixed(1)+' oil '+Math.floor(s.r.oil)+' ford '+(s.f.fordDone?1:0));if(a==='craft'){const rc=RC.find(x=>x.id===i);if(rc&&rc.out&&IT[rc.out]&&IT[rc.out].slot&&gearBetter(rc.out))A('equip',rc.out,1);if(rc&&IT[rc.out]?.mod&&meleeW())A('modIn',meleeW()+':'+rc.out,1)}}}return did}
/* P4.8.4: необов'язкове спорядження бот купує між справами, але не збирає на нього ресурси як на ціль. */
function optGear(id){const o=RC.find(r=>r.id===id)?.out;return !!o&&!!IT[o]&&(!!IT[o].slot||!!IT[o].mod)&&!['oar','sling','lamp','storm'].includes(id)}
/* Бот, як розважливий гравець, не робить спорядження, яке не візьме: гірша зброя чи захист і модифікації не до своєї зброї. */
/* SIMOILBUY=1: гравець купує плащ, рукавиці й куртку з олією, щойно може, — замір конкуренції за олію з ліхтарем броду. */
const OILBUY=${!!process.env.SIMOILBUY};
function gearWanted(id){const it=IT[id];if(!it)return true;if(OILBUY&&['cloak','gloves','rjacket'].includes(id))return true;if(it.mod)return it.mod.for.includes(meleeW())&&!modOf(meleeW());if(['weapon','ranged','armor','extra','shield'].includes(it.slot))return gearBetter(id);return true}
/* P4.8.4: бот бере нову річ, лише якщо вона краща за вдягнену (зброя — урон за ОД проти броні 2, захист — броня); щит — якщо кращий. */
function gearBetter(id){const it=IT[id],sl=it.slot,cur=s.eq[sl];
  // не перевантажуватися: штраф ОД з'їдає будь-яку перевагу
  const dw=(sl==='weapon'||sl==='ranged'?weapWt(id):it.wt||0)-(cur?(sl==='weapon'||sl==='ranged'?(packHas(cur)&&s.pack.length>=packSlots()?weapWt(cur):0):IT[cur].wt||0):0);if(carried()+dw>loadCap())return false;
  if(!cur)return true;
  // У профілі майстерності гравець тримається одного обраного сімейства до другого рангу;
  // справжні влучання й перемоги нараховує гра, спорядження іншого сімейства не видаємо.
  if(MASTERY_LOG&&!s.f.fordDone&&sl==='weapon'&&IT[cur]?.fam&&it.fam!==IT[cur].fam&&famLv(IT[cur].fam)<2)return false;
  if(sl==='weapon'||sl==='ranged'){const v=w=>Math.max(1,weapDmg(w)-Math.max(0,2-weapPierce(w)))/(IT[w].wap||IT[w].sap||2)+(IT[w].hands===1&&s.eq.shield?0.3:0);return v(id)>v(cur)}
  if(sl==='armor'||sl==='extra')return (it.arm||0)-(it.ap?1:0)>(IT[cur].arm||0)-(IT[cur].ap?1:0);
  if(sl==='shield')return (it.guard||0)>(IT[cur].guard||0);return true}
/* чим зайнятися руками: збирати те, чого бракує на найближчу ціль */
function gatherFor(){if(s.tabs.shore&&!s.at&&!atShore())act('tab','shore');
  if(s.h.hp<maxHP()*.8&&s.r.fish<1&&s.r.prov<1&&s.f.rod&&!onCd('fishing')){A('fishing','',P.click);return 1}
  const L=want();let best=null,bv=1e9;for(const[a,i,c]of L){let need=0;for(const k in c)need+=Math.max(0,c[k]-s.r[k])/(k==='ember'?3:1);if(need>0&&need<bv){bv=need;best=c}}
  /* цікавість: нову дію гравець пробує кілька разів, навіть якщо вона ще не потрібна */
  if(tideLow()&&!onCd('pool')&&(tried.pool||0)<30){tried.pool=(tried.pool||0)+1;A('pool','',P.click);return 1}
  for(const a of ['fishing','scrapw','gather']){if(a==='scrapw'&&!s.f.wreck||a==='fishing'&&!s.f.rod||!s.tabs.shore)continue;if((tried[a]||0)<15&&!onCd(a)){tried[a]=(tried[a]||0)+1;A(a,'',P.click);return 1}}
  const LS=lackSet(),lack=(best?Object.keys(best).filter(k=>s.r[k]<best[k]):[]).concat([...LS]);
  const src={wood:'gather',scrap:'scrapw',fish:'fishing',ember:'blow'};for(const k of lack.concat(['wood','scrap','fish'])){const a=src[k];if(!a)continue;
    if(a==='scrapw'&&!s.f.wreck)continue;if(a==='fishing'&&!s.f.rod)continue;if(a==='blow'&&s.b.hearth)continue;if(!s.tabs.shore&&a!=='blow')continue;
    if(onCd(a))continue;A(a,'',P.click);return 1}
  return 0}
/* головоломки: розв'язок відомий, але гравець думає */
function puzzles(L,S){if(S.bells&&!s.f.crypt){wait(P.think);for(const b of BELLSEQ)A('bell',b,2);return 1}
  if(S.stones&&!s.f.stones){wait(P.think);for(let n=0;n<3;n++)while(s.stones[n]!==2)A('stone',n,1);A('stonesTry','',2);return 1}
  if(S.bog&&!s.f.bogPath){wait(P.think);let g=0;while(!s.f.bogPath&&g++<12){const row=BOGP[s.bog||0];if(!row)break;A('bogstep',row.findIndex(o=>o[1]),3)}return 1}
  return 0}
function locTodo(l){const out=[];for(const S of LOC[l].spots){if(S.show&&!S.show())continue;if(S.bells&&!s.f.crypt||S.stones&&!s.f.stones||S.bog&&!s.f.bogPath)out.push({p:S});
  for(const Ac of S.acts||[]){const id=l+'.'+S.id+'.'+Ac.id;if(Ac.once&&s.done[id])continue;if(Ac.show&&!Ac.show())continue;if(Ac.riddle){out.push({r:id,a:Ac.riddle.ans[0]});continue}
    if(Ac.cd&&!Ac.fight)continue; /* повторювані збирання — лише коли треба */
    if(!laOk(id))continue;if(Ac.fight&&!Ac.once&&s.done['win:'+id])continue;if((skipT[id]||0)>T)continue;out.push({id,fight:!!Ac.fight})}}return out}
const skipT={};
function heal(){
  let g=0;
  while(s.h.hp<maxHP()*.85&&g++<40){
    const prov=s.r.prov>=1&&(maxHP()-s.h.hp>=FOODHP.prov||s.r.fish<1);
    if(prov){meals.prov++;A('eatp','',1)}else if(s.r.fish>=1){meals.fish++;A('eat','',1)}else break;
  }
}
function explore(){const ls=Object.keys(s.disc).filter(l=>LOC[l]);for(const l of ls){const td=locTodo(l);if(!td.length)continue;if(l!==s.at){const[ok]=canGo(l);if(!ok)continue;if(s.at)A('leave','',2);A('go',l,P.travel)}
    let g=0;while(g++<20){dialogs();if(s.cb)fight();heal();const t=locTodo(l);const x=t.find(x=>x.p)||t.find(x=>x.r)||t.find(x=>x.id&&!x.fight)||t.find(x=>x.fight&&s.h.hp>=maxHP()*.8);if(!x)break;
      if(x.p){if(!puzzles(l,x.p))break;continue}
      if(x.r){wait(P.think);els['rd-'+x.r.replace(/\\./g,'-')]={value:x.a};A('riddle',x.r);continue}
      const w0=s.c.wins||0,sig0=JSON.stringify([s.done,s.f,s.inv,s.disc]).length;A('la',x.id);dialogs();if(s.cb){fight();if((s.c.wins||0)>w0)s.done['win:'+x.id]=1}
      else if(JSON.stringify([s.done,s.f,s.inv,s.disc]).length===sig0)skipT[x.id]=T+900}
    if(s.at)A('leave','',P.travel);return 1}return 0}
function martinRoute(){
  if(!s.f.zinovii||s.f.rats||s.at||!s.f.deckSeen)return false;
  if(winchTopicReady()){act('tab','home');A('winchTalk');return true}
  if(holdOilReady()&&s.r.fish>=1){act('tab','home');A('holdOil');return true}
  if(holdDarkSeen()){
    const light=holdOwnedLight();if(!light)return false;
    if(!holdLight())act('equip',light);
    heal();if(s.h.hp<maxHP()*.7)return false;
  }else if(s.localProgress.deck?.winchTaken&&!s.portableWinch.restored)return false;
  if(s.tab!=='shore')act('tab','shore');
  if(!localCurrent())A('zoneEnter','deck');
  if(localCurrent()==='deck'){
    const p=localState('deck');
    if(!p.winchTaken&&!s.portableWinch.restored)A('zoneAct',p.winch?'deck:winchTaken':'deck:winch');
    else if(!p.hatch)A('zoneAct','deck:hatch');
    else if(!p.mount)A('zoneAct','deck:mount');
    else if(!p.beamMoved)A('zoneAct',deckMounted()?'deck:pull':'deck:install');
    else if(!p.openHatch){
      if(MARTIN&&ZERO){rec('fixture:zero-oil',{previous:s.r.oil});s.r.oil=0}
      A('zoneAct','deck:openHatch');
    }else A('zoneEnter','hold');
    return true;
  }
  if(localCurrent()==='hold'){A('zoneAct','hold:rats');if(s.cb)fight();return true}
  return false;
}
// Продовження того самого проходження після першого візиту на Причал.
function navigatorRoute(){
  if(s.at)A('leave','',P.travel);
  dialogs();
  act('equip','storm');act('tab','shore');
  A('zoneEnter','deck');A('zoneEnter','hold');A('zoneAct','hold:navDoor');
  dialogs();act('tab','journal');act('jt','documents');A('navLog');
  dialogs();act('tab','home');A('navTalk');dialogs();
  act('tab','shore');A('zoneEnter','deck');A('zoneEnter','hold');A('zoneAct','hold:navMarks');
  A('zoneAct','hold:navTry');wait(P.think);dialogs();
  for(const [i,target] of NAV_SOLUTION.entries()){
    for(let n=0;n<4&&navRings(localState('hold'))[i]!==target;n++)A('zoneAct','hold:ring'+(i+1));
  }
  A('zoneAct','hold:navTry');A('zoneEnter','navigator');A('zoneAct','navigator:navCache');dialogs();
  A('zoneAct','navigator:navCache');
  rec('navigator',{zone:localCurrent(),hint:!!localState('hold').navTalk,reverse:!!localState('hold').navLog,
    opened:navDoorOpen(),sextant:s.inv.sextant||0,note:s.odd.navnote||0});
}
// P4.8.5 (SIMTERR=1): активний гравець шукає бої на територіях і одноразові сутички — з майже повним здоров’ям.
// SIMTERR=2 — «боєць»: шукає їх раніше за інші справи; SIMTERR=3 — те саме, але брід лише після всіх шести III.
// Бот проходить зони до кінця (I×3 → II×2 → III), а не фармить уже пройдені.
function terrStep(){let d=0;
  if(!s.f.fordDone&&${!!process.env.SIMTERRDBG}){const k=s.at?'at':s.cb?'cb':s.dlg.length?'dlg':s.h.hp<maxHP()*.95?'hp':'ok';TERRWHY[k]=(TERRWHY[k]||0)+1}
  // SIMTERR=1 — лише з майже повним здоров’ям, як раніше (порівнянність заміру); «боєць» (2, 3) — як у вилазках по
  // локаціях: спершу поїсти, у бій — від 80% здоров’я.
  const FIGHTER=${['2','3'].includes(process.env.SIMTERR)},hpMin=FIGHTER?.8:.95;
  if(FIGHTER&&!s.at&&!s.cb&&!s.dlg.length&&s.h.hp<maxHP()*hpMin)heal();
  if(!s.at&&!s.cb&&!s.dlg.length&&s.h.hp>=maxHP()*hpMin){
    // Бій, що не почався (зона ще не відкрита, сцена зайнята), не блокує решту: пробуємо далі.
    const go=(sc,a,i)=>{if(sc){if(localCurrent()!==sc){act('tab','shore');act('zoneEnter',sc)}}else{if(localCurrent())act('zoneBack',localCurrent());act('tab','shore')}A(a,i,2);if(${!!process.env.SIMTERRDBG})console.log('TGO',mins(),i,!!s.cb,s.h.lvl,s.f.fordDone?'F':'',JSON.stringify(s.terr));if(!s.cb)return 0;
      TERRN[i]=(TERRN[i]||0)+1;if(!s.f.fordDone)TERRN.preFord=(TERRN.preFord||0)+1;fight();const tid=i.split(':')[0];
      if(a==='terrGo'&&terrS(tid).done&&!TERRN['III:'+tid])TERRN['III:'+tid]=[+mins(),s.h.lvl,s.eq.weapon||'',s.eq.armor||'',s.f.fordDone?'після броду':'до броду'];return 1};
    let did=0;for(const id in ONEOFF)if(!did&&ONEOFF[id].ok()&&!(s.oneoff||{})[id])did=go(ONEOFF[id].sc,'oneGo',id);
    for(const id in TERR){const o=terrS(id);for(const z of o.w1<3?[1]:o.w2<2?[2]:o.done?[]:[3])if(!did&&TERR[id].open()&&!terrWhy(id,z)&&!(z===3&&TERRFAIL[id]>=3)){const w=s.c.wins||0;did=go(TERR[id].sc,'terrGo',id+':'+z);if(did&&z===3&&(s.c.wins||0)===w)TERRFAIL[id]=(TERRFAIL[id]||0)+1}}
    if(did)d=1;
  }
  return d}
function misc(){let d=0;
  if(${['2','3'].includes(process.env.SIMTERR)}&&terrStep())return 1;
  if(typeof firstCrabWaiting==='function'&&firstCrabWaiting()&&!s.at){
    heal();
    if(s.h.hp>=maxHP()*.8){if(!atShore())act('tab','shore');A('crabRetry');if(s.cb)fight();return 1}
  }
  if(s.wolf&&wTrainOn()){for(const N of WTR)if(!wHas(N.id)&&(!N.need||wHas(N.need))&&(s.wolf.tp||0)>=N.c){A('wlearn',N.id,1);d=1}if(!onCd('wlesson')){A('wlesson','',8);d=1}}
  if(s.wolf){if(!s.wolf.name)A('wname','Сірко',1);if(!wolfSated()&&afford(wolfFood())){A('wfeed','',1);d=1}}
  // Готування тепер потребує реального місця; не рахувати недоступну дію.
  if(s.tabs.kitchen&&!s.at&&!localCurrent()&&!s.dlg.length&&s.h.hp<maxHP()*.6){
    const D=DISH.find(D=>dishOk(D)&&s.r.fish>20);
    if(D){const prev=s.tab;act('tab','kitchen');if(atFishKitchen()){A('cookp',D.id,1);d=1}act('tab',prev)}
  }
  if(scanTarget()&&s.r.ember>=scanCost()){A('scan');d=1}
  for(const f in s.req||{}){if(afford(s.req[f].give)){A('freq',f);d=1}}
  if(s.tabs.trade)for(const it of SHOP){if((it.show&&!it.show())||s.bought&&s.bought[it.id])continue;const p=price(it.p);if(IT[it.id]&&has(it.id))continue;if(s.r.coin>=p*(MARTIN&&it.id==='glass'?1:1.5)){A('buy',it.id);s.bought=s.bought||{};s.bought[it.id]=1;d=1}}
  if(MARTIN==='manual'&&s.shf==='zinovii'&&!s.localProgress.deck?.winchTaken){
    if(s.tab!=='shore')act('tab','shore');
    if(!s.f.deckSeen){
      if(s.c.scrap<12&&!onCd('scrapw'))A('scrapw','',P.click);
      else wait(P.idle);
      return 1;
    }
    if(!localCurrent())A('zoneEnter','deck');
    if(localCurrent()==='deck'){
      A('zoneAct',s.localProgress.deck.winch?'deck:winchTaken':'deck:winch');
      if(s.localProgress.deck.winchTaken){rec('pickup-before-rescue');A('zoneBack','deck')}
    }
    return 1;
  }
  if(martinRoute())return 1;
  if(fordSignalReady()&&!s.at&&!s.dlg.length){if(!atShore())act('tab','shore');if(atShore()){A('fordSignal','',2);return 1}}
  if(fordOilReady()&&holdOilReady()&&s.r.fish>=1&&!s.at&&!s.dlg.length&&!localCurrent()){act('tab','home');if(zinoviiInteractionHere()){A('holdOil');return 1}}
  if(!s.at&&shfVisible()&&(SHF[s.shf].npc||s.h.hp>=maxHP()*.7)){
    if(!atShore())act('tab','shore');
    A('shfgo',shfActionId(s.shf),2);if(s.cb)fight();d=1;
  }
  if(${!!process.env.SIMTERR}&&terrStep())d=1;
  for(const k in RUNE)if(SECRETS!=='skip'&&!(s.runes||{})[k]&&RUNE[k].ok()){A('rune',k,3);d=1}
  // P4.7.4: сховок — оглядом плити в нижній залі (штатні дії зони), коли бот уже прочитав камені.
  if(!SECRETS&&runesAll()&&!s.f.cache&&s.tabs.tower&&s.b.hearth&&!s.dlg.length){
    if(s.tab!=='tower')act('tab','tower');if(ttCur()!=='cut')act('tt','cut');
    if(localCurrent()==='hall'||localEntries().includes('hall')){
      if(localCurrent()!=='hall')A('zoneEnter','hall',2);
      const hp=s.localProgress.hall||{};A('zoneAct','hall:'+(!hp.plate?'plate':!hp.plateTest?'plateTest':'plateLift'),3);
      d=1}}
  if(localCurrent()==='hall'&&s.f.cache&&!s.dlg.length){A('zoneBack','hall',1);act('tab','shore');d=1}
  if(s.flot){A('flot',1);d=1}if(s.bite){A(SECRETS?'fishRelease':'bigfish','',8);d=1}if(s.hot){A('smithhot','',8);d=1}
  if(s.lost&&s.f.won){A('beam',s.lost.sec,2);d=1}
  if(s.floors.lantern&&!s.f.won){wait(P.think);const ks=Object.keys(s.mirrors);for(let mask=0;mask<1<<ks.length&&!s.f.won;mask++){const want=ks.map((k,i)=>mask>>i&1?'/':'\\\\');ks.forEach((k,i)=>{if(s.mirrors[k]!==want[i])A('mirror',k,1)})}d=1}
  if(s.b.shipyard&&!s.f.schooner&&afford(SCHOONER)){A('schooner');d=1}
  if(s.tabs.study&&s.f.chestSeen!==1&&s.floors.study&&!s.f.chest){wait(P.think);for(let n=0;n<CHESTCODE.length;n++)while(s.chest[n]!==CHESTCODE[n])A('dial',n,1);A('chestTry');d=1}
  for(const w of WEAP||[])if(has(w)){const n0=s.wf&&s.wf[w];act('wup',w);if((s.wf&&s.wf[w])!==n0){d=1;wait(P.act)}}
  for(const D of DEF){if((!D.req||D.req())&&defL(D.id)<1&&afford(defCost(D))){A('def',D.id);d=1}}
  return d}
/* перетворювачі (кузня, коптильня…) з'їдають ресурси: гравець вимикає їх, коли копить на ціль */
/* ціль — найближча за нестачею (походи — у пріоритеті), сировина — лише під неї */
function target(){const L=want();const tr=L.find(x=>x[0]==='trip'||x[0]==='ford'||x[0]==='schooner');if(tr)return tr;let best=null,bv=1e9;for(const w of L){if(w[0]==='craft'&&optGear(w[1]))continue;let need=0;for(const k in w[2])need+=Math.max(0,w[2][k]-s.r[k])/Math.max(1,w[2][k]);if(need>0&&need<bv){bv=need;best=w}}return best}
function lackSet(){const lack=new Set(),tg=target();if(tg)for(const k in tg[2])if(s.r[k]<tg[2][k])lack.add(k);
  /* ланцюжки: якщо бракує того, що робить перетворювач, бракує і його сировини */
  for(let g=0;g<3;g++){if(lack.has('ember')&&s.b.hearth)lack.add('wood');for(const id in CONV){if(!s.b[id])continue;const C=CONV[id];if(Object.keys(C.out).some(k=>lack.has(k)))for(const k in C.in)if(reserveAvailable(id,k,s.r[k])<50)lack.add(k)}}return lack}
function repairProduction(){
  for(const b of BD)if(s.dmgB?.[b.id]&&s.b[b.id]&&afford(repCost(b)))A('repair',b.id);
}
const togT={};
function convs(){const lack=lackSet();const CV=Object.assign({hearth:{in:{wood:1},out:{ember:1}}},CONV);for(const id in CV){if(!s.b[id])continue;if(T-(togT[id]||-1e9)<120)continue;const C=CV[id],need=Object.keys(C.out).some(k=>lack.has(k)),eats=Object.keys(C.in).some(k=>lack.has(k)),on=s.on[id]!==false;
  const should=need||!eats;if(should!==on){togT[id]=T;acts++;act('tog',id);wait(1)}}}

/* ===== «Новий дім» (SIMHOME): той самий гравець, лише через штатні дії й діалоги ===== */
const TERRN={},TERRFAIL={},TERRWHY={};const HM={},HR={},ORDER=${JSON.stringify(process.env.SIMHOMEORDER||'')},SAVES=${!!process.env.SIMSAVES};const hmark=(k,label)=>{if(!HM[k]){HM[k]=+mins();mark('home:'+k,label,1);if(SAVES)console.log('SAVE '+k+' '+JSON.stringify(s))}};
let ckFails=0;const CK=(ok,msg)=>{if(!ok&&CHECK){ckFails++;console.log('FAIL',mins(),'хв',msg)}};
const HMX={};function hmx(){for(const k of['fordDone','signal','reunion','siege1','won'])if(s.f[k]&&HMX[k]==null)HMX[k]=+mins()}
function homeWant(){const L=[],z=nh();
  if(z.offer&&nhStage()<4&&!(ORDER==='amberfirst'&&!amb().chime)){const S=NH_STAGES[nhStage()];if(Object.keys(S.c).length)L.push(['home','stage',S.c])}
  else if(nhWorkReady())L.push(['home','work',NH_WORK_COST]);
  else if(trapUpReady())L.push(['home','trapUp',TRAP_UP_COST]);
  return L}
const homeCtx=()=>{if(s.at)return false;if(localCurrent()&&localCurrent()!=='hut')act('zoneBack',localCurrent());if(s.tab!=='home')act('tab','home');return !s.dlg.length&&localCanAct()};
const hut=k=>{if(localCurrent()!=='hut')A('zoneEnter','hut',2);A('zoneAct','hut:'+k);dialogs();act('zoneBack','hut')};
let hmLook=0,hmWrong=0,hmHint=0;
function homeRoute(){
  if(SAVES&&!s.cb&&!s.f.rats&&holdLight()&&holdDarkSeen()&&!s.localProgress.hold?.visited)hmark('prehold','перед першим входом у трюм');
  if(!HOME||s.cb||s.at)return 0;const z=nh();
  if(SAVES&&s.f.drown1&&!s.f.horpyna)hmark('prerescue','перед порятунком');
  if(SAVES&&s.f.horpyna&&!z.offer)hmark('rescued','щойно після порятунку');
  // Ранній огляд хатини — ще до порятунку, щойно двір видно.
  if(s.f.looked&&!z.look&&hmLook<5){hmLook++;if(homeCtx()){A('nhLook');if(nh().look)hmark('look','огляд старої хатини'+(horpynaPresent()?'':' (до порятунку)'))}return '1'}
  if(!horpynaPresent())return 0;
  if(!z.offer&&homeCtx()){act('bpop','cl:horpyna');A('nhOffer');dialogs();hmark('offer','Горпина пропонує відновити хатину');return '2'}
  if(z.offer&&nhStage()<4&&!(ORDER==='amberfirst'&&!amb().chime)){const S=NH_STAGES[nhStage()];if(afford(S.c)&&homeCtx()){hut(S.id);hmark('stage'+nhStage(),'хатина: стадія '+nhStage());return '3'}}
  if(nhPartyReady()&&homeCtx()){act('bpop','cl:horpyna');A('nhParty');dialogs();hmark('party','новосілля');return '4'}
  if(nhLessonReady()&&homeCtx()){act('bpop','cl:horpyna');A('nhLesson');dialogs();if(nh().lesson)hmark('lesson','урок простої сітки');return '5'}
  if(nhWorkReady()&&afford(NH_WORK_COST)&&homeCtx()){hut('worksite');hmark('work','місце для плетіння');return '6'}
  if(nhOrdersOpen()&&!s.nhOrder&&!HM.order&&s.r.wood>=30&&homeCtx()){if(localCurrent()!=='hut')A('zoneEnter','hut',2);A('nhOrder','2');act('zoneBack','hut');if(s.nhOrder)hmark('order','замовлення Горпині');return '7'}
  if(s.nhOrder?.ready&&homeCtx()){if(localCurrent()!=='hut')A('zoneEnter','hut',2);A('nhOrderCollect');act('zoneBack','hut');hmark('orderDone','сітки забрано');return '8'}
  if(trapUpReady()&&afford(TRAP_UP_COST)&&homeCtx()){act('bpop','cl:horpyna');A('trapUp');dialogs();hmark('trapUp','ятері вдосконалено');return '9'}
  if(trapCatchShort(trapCatch().pend)&&homeCtx()&&!localCurrent()&&s.f.dryRack&&!dryBusy()&&s.r.fish>=DRYF){
    A('dryload');return 'fishRoom';
  }
  if(trapCatch().pend&&!trapCatchShort(trapCatch().pend)&&homeCtx()&&!localCurrent()){A('trapCatch');dialogs();hmark('catch'+trapCatch().n,'особливий улов №'+trapCatch().n);return '10'}
  if(pkBottleReady()&&homeCtx()){act('bpop','cl:petryk');A('pkOpen');dialogs();hmark('open','пляшку відкрито');return '11'}
  if(pkHunt()&&hmHint<2&&homeCtx()){wait(P.think);dialogs();if(!homeCtx())return 0;act('bpop','cl:petryk');A('pkHint');dialogs();hmHint++;hmark('hint'+hmHint,'підказка Петрика '+hmHint);return '12'}
  if(pkHunt()&&tideLow()&&!s.dlg.length){if(localCurrent())act('zoneBack',localCurrent());if(s.tab!=='shore')act('tab','shore');
    if(!hmWrong){hmWrong=1;A('pkDrawing');dialogs();wait(P.think);A('pkLook','d');hmark('wrong','неправильна ділянка');return '13'}
    A('pkLook','b');dialogs();if(pk().found)hmark('found','схованка знайдена');return '14'}
  if(pkGiveReady()&&homeCtx()){act('bpop','cl:petryk');A('pkGive');dialogs();A('pkMap');dialogs();hmark('gave','компас Петрикові, карта');return '15'}
  if(amberHere()&&!amb().play&&!s.dlg.length){if(localCurrent())act('zoneBack',localCurrent());if(s.tab!=='shore')act('tab','shore');const c=String(tideCyc());A('amberPet',c);A('amberPlay',c);dialogs();hmark('play','перша гра з Бурштином');return '16'}
  if(amberChimeReady()&&homeCtx()){act('bpop','cl:petryk');A('amberChime');dialogs();hmark('chime','вітряний дзвіночок');return '17'}
  return 0}
/* Інваріанти: одноразовість, без дублів, журнал рендериться без помилок і спойлерів. */
const CKS={xpParty:0,charm:0,bottle:0,chime:0};let ckT=0,ckPrev=null;
function homeCheck(){if(!CHECK||T-ckT<60)return;ckT=T;
  const inv=s.inv||{};CK((inv.homelight||0)<=1,'талісман не дублюється');CK((inv.msgbottle||0)<=1&&!(pk().open&&inv.msgbottle),'пляшка одна й не лишається після відкриття');
  CK(!(pk().gave&&(inv.woodcompass||inv.colorstones||inv.kiddrawing)),'після передачі компас/камінці/малюнок — лише на поличці');
  const tc=trapCatch();if(ckPrev){CK(tc.n>=ckPrev.n,'лічильник уловів не зменшується');CK(!(ckPrev.b&&tc.pend?.k==='bottle'),'друга пляшка неможлива')}ckPrev={n:tc.n,b:tc.b};
  CK(!(tc.b&&tc.n<5&&!has('msgbottle')&&!pk().open),'пляшка лише з п’ятого улову');
  CK(qState(QBY['personal.horpyna'])!=='done','«Новий дім» не завершується');
  if(nh().party)CK(qState(QBY['personal.horpyna'])==='wait','«Новий дім» після новосілля — очікує продовження');
  const j=qjs(),cat0=j.cat,open0=JSON.stringify(j.open),arch0=JSON.stringify(j.arch);
  try{for(const c of QVIEWS){j.cat=c;for(const q of QUESTS)if(qLineVis(q)){QJ.sel=q.id;CK(!/undefined|NaN|object Object/.test(questDetailHTML(q)),'картка '+q.id+': без undefined/NaN')}QJ.sel='';const H=questsHTML();CK(!/undefined|NaN|object Object/.test(H),'журнал '+c+': без undefined/NaN');
      if(c==='side'){CK(!(!amb().play&&/камінець/.test(H)),'журнал: без спойлера камінця');CK(!(!pk().open&&/хрестик|малюнок/.test(H)),'журнал: без спойлера малюнка')}}}
  catch(e){CK(false,'журнал падає: '+e.message)}
  j.cat=cat0;j.open=JSON.parse(open0);j.arch=JSON.parse(arch0);
  for(const id of['side.petryk','side.amber','task.traps'])if(QBY[id]&&qLineVis(QBY[id])&&qState(QBY[id])==='active'&&!j.pin.includes(id)&&j.pin.length<QPIN_MAX)act('qPin',id);
  CK(j.pin.length<=QPIN_MAX,'не більше трьох пінів');
  try{const P=questPanelHTML();CK(!/undefined|NaN/.test(P),'панель квестів без undefined');rHome();rShore()}catch(e){CK(false,'рендер падає: '+e.message)}
  CK(!(amberHere()&&shfVisible()==='sealgift'),'Бурштин-картка не замінює подарунок');
}
${secretRoute}
let tacticalKeeperDone=false;
/* SIMTRIALS=1 (P4.8.3): гравець, якому відкрилася особиста вправа, іде на її місце і виконує її звичайними діями;
   стійки тренує у Зиновія. Без debug і без видачі ресурсів: лише вкладки, сцени й кнопки, доступні гравцеві. */
const TRIALS=${!!process.env.SIMTRIALS},TRIAL_LOG={trials:{},lessons:{},blocked:{}};
/* SIMFIELD=1: гравець користується небойовими можливостями, щойно вони доступні (раз за цикл припливу),
   і відкриває одноразові місця. Приріст ресурсів рахуємо окремо — для порівняння економіки до/після. */
const FIELD=${!!process.env.SIMFIELD};TRIAL_LOG.field={};TRIAL_LOG.fieldN={};
function fieldTry(){
  const fwKey=()=>JSON.stringify(s.fw)+JSON.stringify(s.localProgress.cargo||{});
  // Вийти з зони, як гравець: діалог спершу закрити (поки він відкритий, гра справедливо не випускає з зони).
  const k0=fwKey(),back=()=>{for(let n=0;n<6&&localCurrent();n++){if(s.dlg.length)dialogs();act('zoneBack',localCurrent())}};
  const fa=id=>{const a=FW_ACTIONS[id];if(a.ready()&&(!a.ok||a.ok()))A('fieldAction',id)};
  act('tab','shore');
  for(const id of ['tracks','tracksCache','surf'])fa(id);
  if(localEntries().includes('debris')&&fwSlotFree('debris')&&(fwCanHaul()||fwCanDismantle())){act('zoneEnter','debris');act('zoneAct','debris:'+(fwCanDismantle()?'dismantle':'haul'));back()}
  if(localEntries().includes('ledge')){act('zoneEnter','ledge');
    for(const o of ['fishCache','markPath'])if(LOCAL_ZONES.ledge.objects[o].ready(localState('ledge')))act('zoneAct','ledge:'+o);
    if(fwSlotFree('rock')&&fwCanRock('ledge'))act('zoneAct','ledge:gather');
    if(localEntries().includes('cliffs')){act('zoneEnter','cliffs');if(!fwOnce('lookout'))act('zoneAct','cliffs:lookout');if(fwSlotFree('rock'))act('zoneAct','cliffs:gather')}
    back()}
  if(localEntries().includes('deck')){act('zoneEnter','deck');
    if(LOCAL_ZONES.deck.objects.bridge.ready())act('zoneAct','deck:bridge');
    if(localEntries().includes('bow')){act('zoneEnter','bow');if(LOCAL_ZONES.bow.objects.rigging.ready())act('zoneAct','bow:rigging');act('zoneBack','bow')}
    if(localEntries().includes('cargo')){act('zoneEnter','cargo');const p=localState('cargo');
      if(!p.open)for(const w of Object.keys(CARGO_WAYS))if(CARGO_WAYS[w].ready()){act('zoneAct','cargo:'+w);break}
      if(p.open&&!p.crate)act('zoneAct','cargo:crate')}
    back()}
  act('tab','home');for(const id of ['errand','errandFinish','fuel','evidence'])fa(id);
  if((trainedFour('int')||s.h.ft.mechanic)&&s.portableWinch?.discussed&&!s.fw.block&&s.floors.work&&afford(FW_BLOCK_COST)){act('tab','tower');act('tt','work');if(FW_ACTIONS.block.ready()&&afford(FW_BLOCK_COST))A('fieldAction','block')}
  return fwKey()!==k0;
}
let fieldNext=0;
// Повний дохід за ресурсами (усі джерела) — база для частки небойових робіт.
TRIAL_LOG.income={};{const _add=add;add=function(k,v){if(TRIALS&&v>0)TRIAL_LOG.income[k]=(TRIAL_LOG.income[k]||0)+v;return _add(k,v)}}
// Досвід: увесь і з небойових робіт; перша поява рідкісних матеріалів із небойових робіт (хвилина).
let inField=false;TRIAL_LOG.xp={all:0,field:0};TRIAL_LOG.firstRare={};
{const _xp=xp;xp=function(n,...r){if(TRIALS){TRIAL_LOG.xp.all+=n;if(inField)TRIAL_LOG.xp.field+=n}return _xp(n,...r)}}
function fieldRoute(){
  if(!FIELD||s.at||s.cb||s.dlg.length||!s.nv.grow||localCurrent()||+mins()<fieldNext)return false;
  const r0={...s.r},tab=s.tab;inField=true;let did;try{did=fieldTry()}finally{inField=false}
  for(const k of ['iron','tar','herb','coin','oil'])if(s.r[k]>r0[k]&&TRIAL_LOG.firstRare[k]==null)TRIAL_LOG.firstRare[k]=+mins();
  for(const k of RES){const d=s.r[k]-r0[k];if(d)TRIAL_LOG.field[k]=(TRIAL_LOG.field[k]||0)+d}
  if(!did){fieldNext=+mins()+1;act('tab',tab);return false}
  TRIAL_LOG.fieldN.total=(TRIAL_LOG.fieldN.total||0)+1;return 'field';
}
function trialRoute(){
  if(!TRIALS||s.at||s.cb||s.dlg.length||!s.nv.grow||localCurrent())return false;
  const go={str:()=>{act('tab','shore');if(localEntries().includes('deck'))act('zoneEnter','deck')},dex:()=>act('tab','shore'),per:()=>act('tab','shore'),con:()=>act('tab','home'),int:()=>{act('tab','tower');act('tt','work')}};
  for(const k of Object.keys(FOUR_TRIALS)){
    if(s.h.a[k]<4||trainedFour(k))continue;
    go[k]();
    if(!FOUR_TRIALS[k].site()||!trialButtons().includes('data-i="'+k+'"')){TRIAL_LOG.blocked[k]=mins();if(localCurrent())act('zoneBack',localCurrent());continue}
    A('trial',k);A('trial',k);if(localCurrent())act('zoneBack',localCurrent());
    if(trainedFour(k)){TRIAL_LOG.trials[k]=+mins();return 'trial'}
  }
  const go7={str:go.str,dex:()=>{act('tab','shore');if(localEntries().includes('ledge'))act('zoneEnter','ledge')},con:go.dex,per:go.per,int:go.int};
  for(const k of Object.keys(SEVEN_TRIALS)){
    if(s.h.a[k]<7||s.h.trials?.[k]!==2||trainedThreshold(k,7))continue;
    go7[k]();
    if(!sevenReady(k)){if(localCurrent())act('zoneBack',localCurrent());continue}
    A('trial',k+'7');A('trial',k+'7');if(localCurrent())act('zoneBack',localCurrent());
    if(trainedThreshold(k,7)){TRIAL_LOG.trials[k+'7']=+mins();return 'trial'}
  }
  for(const [id,v] of Object.entries(HERO_STANCES)){
    const r=stanceRank(id);if(!v.open()||r>=3||s.h.a[v.stat]<STANCE_STEPS[r+1]||(TRIAL_LOG.lessons[id+r]||0)>=8||!zinoviiPresent())continue;
    const tab=s.tab;act('tab','home');
    if(!zinoviiCardContext()){act('tab',tab);continue}
    TRIAL_LOG.lessons[id+r]=(TRIAL_LOG.lessons[id+r]||0)+1;A('stanceLesson',id);dialogs();return 'lesson'
  }
  return false;
}
/* P4.8.6 (SIMARTI=1): гравець, який іде рубежами артефактів штатними діями — розмова, трюм, майстерня, оглядова,
   загадка (спершу хибна кімната), оборонна вправа (лише захисна стійка), спорядження в маяку. Кожен рубіж —
   reload із перевіркою стану. Без debug. */
const ARTIM={};function artiMark(k,label){if(ARTIM[k]!=null)return;ARTIM[k]=+mins();mark('arti:'+k,label,1);
  const b=JSON.stringify(s.arti);save();load();if(JSON.stringify(s.arti)!==b)console.log('FAIL arti reload '+k)}
// SIMARTI=late — пізнє повернення: рубежі вже відкриті, але гравець береться до них лише після броду.
function artiRoute(){if(!${!!process.env.SIMARTI}||${process.env.SIMARTI==='late'}&&!s.f.fordDone||s.at||s.cb||s.dlg.length||s.raid)return false;const a=arti();
  if(a.q.r1on)artiMark('r1','обереги: знак');if(a.q.r2on)artiMark('r2','спадщина: знак');if(a.q.r3on)artiMark('r3','стіна: знак');
  if(artiR1Talk()&&zinoviiPresent()){if(localCurrent())act('zoneBack',localCurrent());act('tab','home');if(zinoviiCardContext()){A('zinoviiTalk');A('zinoviiAsk','arti1');s.dlg=[];artiMark('talk','обереги: розмова');return 'arti'}}
  if(artiChestReady()&&martinHoldReady()){act('tab','shore');if(localCurrent()!=='deck'&&localCurrent()!=='hold')act('zoneEnter','deck');if(localCurrent()!=='hold')act('zoneEnter','hold');
    if(localCurrent()==='hold'){A('zoneAct','hold:bosunChest');dialogs();act('zoneBack','hold');act('zoneBack','deck');if(a.q.found){artiMark('found','камінь рішучості');return 'arti'}}}
  if(artiMountReady()&&afford(rcCost(RC.find(r=>r.id==='artiMount')))){act('tab','work');A('craft','artiMount');dialogs();if(artiOpen()){artiMark('mount','перша комірка');return 'arti'}}
  if(artiRecordReady()){act('tab','tower');A('artiRecord');dialogs();artiMark('record','вахтовий запис');return 'arti'}
  if(artiSearchOn()){act('tab','tower');A('artiSearch','hall');wait(P.think||5);A('artiSearch','work');dialogs();if(a.mounts.keeper){artiMark('keeper','друга комірка');return 'arti'}}
  if(ARTI_GUARD_ROUTE&&a.mounts.keeper&&!artiGuardMastered()&&s.h.a.con>=4&&HERO_STANCES.guard.open()&&zinoviiPresent()){
    act('tab','home');
    if(zinoviiCardContext()){
      const before=s.h.practice?.guard||0;
      A('stanceLesson','guard');dialogs();
      if(artiGuardMastered()||(s.h.practice?.guard||0)>before)return 'arti';
    }
  }
  if(artiR3Talk()&&zinoviiPresent()){act('tab','home');if(zinoviiCardContext()){A('zinoviiTalk');A('zinoviiAsk','arti3');s.dlg=[];artiMark('wall','стіна: розмова');return 'arti'}}
  if(artiFuseReady()&&artiOpen()){act('tab','work');A('artiFuseAsk');A('artiFuse');dialogs();if(arti().stone==='unbreak'){artiMark('fuse','камінь незламності');return 'arti'}}
  if(a.q.wall&&!a.heart&&!artiTrialWhy()&&s.h.hp>=maxHP()*.5){A('artiTrial');let g=0;while(s.cb&&g++<40){A('c_guard',null,2)}dialogs();if(arti().heart)artiMark('heart','кам’яне серце');return 'arti'}
  if(artiOpen()&&!artiWhy()){const want=['unbreak','resolve','claw','heart','plume'].filter(artiHas);for(const id of want)if(!artiSane().includes(id)&&!artiEquipWhy(id)){A('artiEquip',id);artiMark('eq:'+id,'споряджено: '+ARTI[id].n);return 'arti'}}
  return false}
/* SIMARTI=shell / shell-before / shell-late: звичайний, навмисно ранній або пізній маршрут — мушлі з калюж, огляд на полиці, Горпина, смуга на відпливі, бій.
   Без debug і без підстановки стану: лише дії гравця; бій — штатний botFight, поразка допустима, повтор за повного здоров’я. */
let shellTries=0;
function shellRoute(){if(!${['shell','shell-before','shell-late'].includes(process.env.SIMARTI)}||${process.env.SIMARTI==='shell-late'}&&!s.f.fordDone||s.f.shellbackWon||s.at||s.cb||s.dlg.length||s.raid||!s.tabs.shore)return false;
  const ids=Object.keys(SHELL_OBSERVATIONS);
  const look=ids.find(id=>s.odd[id]&&!shellStudied(id));
  if(look){act('tab','journal');act('jt','shelf');act('artOpen',look);A('shellInspect',look);dialogs();if(shellStudied(look)){artiMark('shell:'+look,'мушля оглянута');return 'shell'}return false}
  if(ids.some(id=>!s.odd[id])){if(!poolFindReady())return false;if(localCurrent())act('zoneBack',localCurrent());act('tab','shore');A('pool');dialogs();return 'shell'}
  if(!s.f.shellHint){if(!s.f.horpyna)return false;act('tab','home');A('nhTalk','horpyna');A('nhAsk','horpyna:shells');while(s.dlg.length)A('dlgok');if(s.f.shellHint){artiMark('hint','підказка Горпини');return 'shell'}return false}
  if(!s.f.shellShoal){if(!tideLow())return false;act('tab','shore');A('shellPassLook');dialogs();if(s.f.shellShoal){artiMark('shoal','Мушлева мілина');return 'shell'}return false}
  if(s.h.hp<maxHP()*.8||shellTries>=6||!LOCAL_ZONES.shellShoal.ready())return false;
  act('tab','shore');if(localCurrent()!=='shellShoal')act('zoneEnter','shellShoal');if(localCurrent()!=='shellShoal')return false;
  if(!s.localProgress.shellShoal?.lair){A('zoneAct','shellShoal:lair');dialogs()}
  shellTries++;A('zoneAct','shellShoal:fight');if(s.cb)fight();dialogs();
  if(s.f.shellbackWon){artiMark('shellback','Панцирник: фрагмент');if(localCurrent())act('zoneBack',localCurrent());return 'shell'}
  if(localCurrent())act('zoneBack',localCurrent());return 'shell'}
function tacticalRoute(){
  if(!TACTICAL||s.at||s.cb||s.dlg.length)return false;
  if(willOpen()&&!s.f.willBrothCooked&&s.r.fish>=2&&s.r.wood>=1){
    if(s.tabs.kitchen){act('tab','tower');act('tt','kitchen')}
    else act('tab','home');
    if(brothCanLearn()){A('brothLearn');dialogs()}
    if(rcpKnown('willbroth')&&(earlyCookHere()||atFishKitchen())){
      A('cookp','willbroth');dialogs();return !!s.f.willBrothCooked;
    }
  }
  if(TACTICAL==='keeper'&&!tacticalKeeperDone&&s.f.hook&&s.f.horpyna&&holdOwnedLight()&&s.tabs.tower){
    SA('tab','shore');stide(true);for(const id of Object.keys(RUNE))SA('rune',id);
    locks();tacticalKeeperDone=keeperWillReady();return true;
  }
  return false;
}
/* головний цикл гравця */
act('look');
/* гравець заглядає в нові вкладки й підвкладки — це знімає позначки новизни */
function looks(){s.nvU=s.nvU||{};for(const t in s.tabs)s.nvU[t]=1;if(s.tabs.hero)for(const k of['gear','bag','arms','grow','talents'])s.nvU[k]=1}
while(T<LIMIT*60){looks();dialogs();if(s.cb)fight();hero();repairProduction();buy();convs();
  if(s.h.hp<maxHP()*.8)heal();
  if(!s.f.looked&&s.tot.ember>=10)A('look');
  // SIMTERR=2: «боєць» ставить бої на територіях понад сюжетні справи — перевірка, що всі шість проходяться до броду.
  const _hr=(${['2','3'].includes(process.env.SIMTERR)}&&terrStep()&&'terr')||artiRoute()||shellRoute()||tacticalRoute()||trialRoute()||fieldRoute()||(SECRETS&&secretRouteStep())||homeRoute();if(_hr){HR[_hr]=(HR[_hr]||0)+1}let did=_hr||buy()||misc();homeCheck();hmx();if(!did&&(s.h.hp>=maxHP()*.8||!Object.keys(s.disc).length))did=explore();
  if(!did)did=gatherFor();
  if(!did){if(s.h.hp<maxHP()*.8)heal();wait(P.idle)}
  if(${!!process.env.SIMLOG}&&Math.floor(T/600)!==Math.floor((T-P.idle)/600)){const L=want().map(([a,i,c,it])=>a+':'+i+'['+Object.keys(c).filter(k=>s.r[k]<c[k]).map(k=>k+' '+Math.floor(s.r[k])+'/'+c[k]).join(',')+']').filter(x=>!x.endsWith('[]'));const fl=flow(1,1);
    console.log('LOG',mins(),'хв | rates',Object.keys(fl).filter(k=>Math.abs(fl[k])>.01).map(k=>k+' '+fl[k].toFixed(2)).join(' '),'| b',JSON.stringify(s.b),'| on',JSON.stringify(s.on),'| ціль',JSON.stringify(target()),'| хоче',L.slice(0,4).join(' '),'| lens',has('lens'),'wick',has('wick'),'beacon',!!s.rs.beacon,'craft',st('craft'),'skills',JSON.stringify(s.h.k),'sp',s.h.sp,'lvl',s.h.lvl)}
  if(SECRETS&&secretRouteFinished())break;
  if(!SECRETS&&MARTIN&&s.f.fordDone&&(TACTICAL!=='keeper'||tacticalKeeperDone)&&(!STORM||has('storm'))){
    if(STORM)navigatorRoute();
    if(${process.env.SIMTO==='village'}&&!s.visited.village){
      if(s.at)A('leave');act('tab','map');A('go','village',P.travel);dialogs();
      CK(s.visited.village,'дійсний перший перехід після броду');
    }
    break;
  }
  if(s.f.heartDone||s.chs.length>=10&&s.f.won&&!LOC.heart.spots.some(S=>locTodo('heart').length))if(s.chs.length>=10)break}
scan();
if(FINAL){
  const order=['work:driftRack','b:hearth','f:wreck','floor:work','f:rats','f:tracks','f:drown1','f:horpyna','floor:gallery','f:siege1','f:signal','ford:lamp','f:fordDone','vis:village'];
  const indexes=order.map(k=>ev.findIndex(e=>e.k===k));
  CK(indexes.every((i,k)=>i>=0&&(!k||i>indexes[k-1])),'сюжет і переправа відкриваються в порядку: '+indexes.join(','));
  if(finalArrival){finalSave=finalArrival;load();dialogs()}
  CK(s.at==='village'&&s.f.signal&&fordN()===4,'справжній перший перехід, сигнал і всі частини броду');
  const tuple=()=>JSON.stringify([s.at,s.visited.village,s.f.signal,s.f.fordDone,s.ford,s.h.lvl,s.h.xp,s.c.wins]);
  const before=tuple();save();load();
  CK(tuple()===before&&s.at==='village','reload поточної версії зберігає Причал та прогрес');
  load();CK(tuple()===before,'повторне завантаження не додає нагороду');
  CK(!s.dbgTide&&!s.dbgPh,'рутинний маршрут не перемикав приплив і добу через debug');
  finalSnap('village');
  if(s.at==='village'){
    act('leave');act('go','village');
    CK(tuple()===before&&s.dlg.every(d=>d.title!=='Перший перехід'),'повторний перехід без вступу і першої нагороди');
  }
  console.log('FINAL '+JSON.stringify({at:s.at,parts:fordN(),order:order.map((k,i)=>[k,indexes[i]<0?null:+(ev[indexes[i]].t/60).toFixed(1)])}));
}
/* звіт */
const maj=ev.filter(e=>e.major);console.log('Профіль:',PROF,'· зіграно',mins(),'хв · дій',acts,'· розділів',s.chs.length,'· рівень',s.h.lvl,'· перемог',s.c.wins||0);
console.log('Їжа на відновлення: риба',meals.fish,'провізія',meals.prov);
/* м'які орієнтири, не пороги: ~10 хв на початку гри, ~20 хв далі (рішення автора) */
const soft=t=>t<3600*3?10:20;let prev=0;const gaps=[];for(const e of [...maj,{t:T,label:'(кінець симуляції)'}]){const g=(e.t-prev)/60;if(g>=soft(prev))gaps.push([prev/60,e.t/60,g,e.label]);prev=e.t}
console.log('\\nВідкриття (хвилина → що):');for(const e of maj)console.log(String((e.t/60).toFixed(1)).padStart(6),' ',e.label);
console.log('\\nПрогресія героя на кінці етапів (ціль рівня: I→4, II→9, III→14, IV→19, V→24; пули: характеристики 40, уміння 50, таланти 41):');
for(const[n,g]of[['I',4],['II',9],['III',14],['IV',19],['V',24]]){const p=PROG[n];if(!p){console.log('  ',n,'— не дійшов');continue}console.log('  ',n.padEnd(3),String((p.t/60).toFixed(0)).padStart(4),'хв  рівень',String(p.lvl).padStart(2),'(ціль',g+')  характеристики',Math.round(p.at/40*100)+'%  уміння',Math.round(p.sk/50*100)+'%  таланти',Math.round(p.tl/41*100)+'%  досвід усього',p.xt)}
console.log('\\nДовгі провали (орієнтир: ~10 хв у перші 3 год, ~20 хв далі; це підказка, не помилка):');for(const[a,b,g,l]of gaps)console.log('  ',a.toFixed(1),'→',b.toFixed(1),'хв (',g.toFixed(1),') до:',l);
const bursts=[];for(let i=0;i<maj.length;i++){const w=maj.filter(e=>e.t>=maj[i].t&&e.t<maj[i].t+120);if(w.length>=6&&!bursts.some(b=>Math.abs(b[0]-maj[i].t)<120))bursts.push([maj[i].t,w.map(e=>e.label)])}
console.log('\\nРивки (6+ відкриттів за 2 хв):');for(const[t,l]of bursts)console.log('  ',(t/60).toFixed(1),'хв:',l.join('; '));
if(${!!process.env.QDUMP})console.log('QUESTS '+JSON.stringify(QUESTS.filter(qLineVis).map(q=>[q.id,qState(q),qCurrent(q).map(qText)])),JSON.stringify(qjs().pin));
console.log('\\nДе застряг: розділів',s.chs.length,'вкладки',Object.keys(s.tabs).join(','),'поверхи',Object.keys(s.floors).filter(f=>s.floors[f]).join(','),'місця',Object.keys(s.disc).join(','));
console.log('Ресурси:',RES.filter(k=>s.seen[k]).map(k=>k+' '+Math.floor(s.r[k])).join(', '));
if(TACTICAL)console.log('TACTICAL '+JSON.stringify({ford:!!s.f.fordDone,siege:!!s.f.siege1,
  rats:!!s.f.rats,broth:!!s.f.willBrothCooked,focus:focusOpen(),will:willNow(),max:willMax(),keeper:keeperWillReady(),
  failures:TACTICAL==='keeper'?secretFailures:[]}));
if(TRIALS)console.log('TRIALS '+JSON.stringify({attrs:s.h.a,level:s.h.lvl,trained:Object.keys(FOUR_TRIALS).filter(trainedFour),trained7:Object.keys(SEVEN_TRIALS).filter(k=>trainedThreshold(k,7)),stances:{guard:stanceRank('guard'),evade:stanceRank('evade')},practice:s.h.practice||{},log:TRIAL_LOG}));
if(MARTIN)console.log('MARTIN '+JSON.stringify({route:MARTIN,audit,mat:mat(),foods:meals,buildings:s.b,shore:s.shf,light:s.eq.light,hp:s.h.hp,provisions:s.r.prov,counts:s.c,visits:s.visited,level:s.h.lvl}));
console.log('ARTI '+JSON.stringify({m:ARTIM,eq:artiSane(),cap:artiCap(),q:arti().q}));
if(SAVES)console.log('SAVE late '+JSON.stringify(s));
if(HOME)console.log('HOME '+JSON.stringify(HM));if(HOME)console.log('HOMEROUTE '+JSON.stringify(HR));
if(HOME)console.log('HOMESTATE '+JSON.stringify({nh:nh(),pk:pk(),amber:amb(),tc:trapCatch(),order:s.nhOrder,inv:{snare:s.inv.snare||0,homelight:s.inv.homelight||0},q:QUESTS.filter(qLineVis).filter(q=>/horpyna|weaving|traps|petryk|amber/.test(q.id)).map(q=>q.id+':'+qState(q)),fordDone:HMX.fordDone,signal:HMX.signal,reunion:HMX.reunion,lvl:s.h.lvl}));
if(HOME||CHECK)console.log('MILESTONES '+JSON.stringify(HMX));
if(CHECK)console.log('fails',ckFails);
if(SECRETS)secretReport();
if(MASTERY_LOG)console.log('MASTERY '+JSON.stringify({ford:masteryFord,end:{t:+(+mins()).toFixed(1),wm:s.wm,sm:s.sm||0}}));
if(${!!process.env.SIMTERR})console.log('TERR '+JSON.stringify({why:typeof TERRWHY!=='undefined'?TERRWHY:0,n:TERRN,fail:TERRFAIL,st:s.terr||{},one:s.oneoff||{},wins:s.c.wins||0}));
console.log('SIMEND');
if(${!!process.env.SIMJSON})console.log(JSON.stringify(ev));
})();`);
