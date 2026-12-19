/* ============ P4.8.4: СПОРЯДЖЕННЯ — активна зброя, сімейства, щити, вага, майстерність ============
   Одна активна зброя: s.hand ('weapon' | 'ranged'). Ближні удари — лише ближньою зброєю в руках, постріли — лише дальньою.
   Зміна активної зброї в бою коштує swAP() ОД (2, з талантом «Швидка зміна» — 1), поза боєм безкоштовна.
   Функції оголошено декларацією: 14-helpers кличе їх із eqv()/carried() під час гри. */
function handW(){return s.hand==='ranged'&&s.eq.ranged?'ranged':'weapon'}
function actW(){return s.eq[handW()]||''}
function meleeW(){return handW()==='weapon'?(s.eq.weapon||''):''}
function rangedW(){return handW()==='ranged'?(s.eq.ranged||''):''}
function meleeActive(){return handW()==='weapon'}
const swAP=()=>Math.max(1,s.h.ft.qswap?1:2);
// Скільки рук займає активна зброя. Кулаки — одна рука.
const handsOf=id=>id&&IT[id]?(IT[id].hands||1):1;
function shieldOn(){return !!s.eq.shield&&has(s.eq.shield)&&handsOf(actW())===1}
const shieldGuard=()=>shieldOn()?IT[s.eq.shield].guard||0:0;
// Важкі вороги (P4.8.4, рішення автора): нові прийоми їх не звалюють і не зсувають, лише збивають зосередження.
// Старі механіки (талант «Підсічка», весло проти панцира, фази Панцирника) не змінюються.
const HEAVY=['eel','brute','sentinel','crabking','shellback'];
// P4.8.5: ще й важка категорія опору профілю (утопленик, панцирний краб, загартовані) — лише для ворогів нової моделі.
const heavyU=u=>!!u&&(!!EN[u.t].boss||!!EN[u.t].heavy||HEAVY.includes(u.t)||(!!u.ai&&['heavy','super'].includes(foeCtl(u))));

/* ---- шкода, точність, вага ---- */
const modOf=id=>(s.mod||{})[id]||'';
function modV(id,k){const m=modOf(id);return m&&IT[m]?.mod?.[k]||0}
// Якість предмета: «удосконалена» (+1 урону) — для справжньої бойової зброї, доведеної в майстерні.
const wQual=id=>id&&IT[id]&&!IT[id].impro&&(s.wq||{})[id]?1:0;
const QUALN=['саморобна','удосконалена'];
// D0 + floor((X−1)·A0/2) для силових і спритних сімейств; механічна й вогнепальна — чинна фіксована шкода + PER/2.
function weapDmg(id){
  if(!id||!IT[id])return 1+Math.floor((st('str')-1)*2/2);
  const it=IT[id],F=WFAM[it.fam]||WFAM.blunt;let d=it.dmg;
  if(F.fixed)d+=Math.floor(st('per')/2);
  else d+=Math.floor((st(F.st)-1)*(it.wap||it.sap||2)/2);
  return d+2*wF(id)+((s.wfb||{})[id]||0)+wQual(id)+modV(id,'dmg')+(wmLv(id)>=4?1:0);
}
const weapAcc=id=>id&&IT[id]?(IT[id].acc||0)+modV(id,'acc')+(wmLv(id)>=2?5:0):0;
const weapPierce=id=>id&&IT[id]?(IT[id].pierce||0)+modV(id,'pierce'):0;
const weapWt=id=>IT[id]?Math.max(0,(IT[id].wt||0)+modV(id,'wt')):0;
function packWt(){return [0,1,2][s.f.pack||0]||0}
function beltWt(){return(s.f.belt?1:0)+(s.belt||[]).filter(has).length}
// Обмежений стос на поясі: ліки й відвар — 5, решта — 3. Решта запасу лишається вдома.
const beltCap=id=>['heal','will'].includes(IT[id]?.use)?5:3;
const beltCanAdd=id=>!s.cb&&has(id)&&beltItem(id)&&!s.belt.includes(id)&&s.belt.length<beltSlots();
function beltChange(id,add){if(s.cb)return false;
  if(add){if(!beltCanAdd(id))return false;s.belt.push(id)}
  else{if(!s.belt.includes(id))return false;s.belt=s.belt.filter(x=>x!==id)}
  return true}
function beltStart(c){c.beltN={};for(const id of s.belt||[])if(has(id))c.beltN[id]=Math.min(s.inv[id],beltCap(id))}
function beltUse(id){const c=s.cb;if(c&&c.beltN&&c.beltN[id]>0)c.beltN[id]--}
const beltLeft=id=>{const n=s.cb&&s.cb.beltN;if(n&&(s.belt||[]).includes(id)&&!(id in n))n[id]=Math.min(s.inv[id]||0,beltCap(id));return n?Math.min(n[id]||0,s.inv[id]||0):Math.min(s.inv[id]||0,beltCap(id))};
const unwrapV=()=>s.eq.extra?IT[s.eq.extra]?.unwrap||0:0;
const meleeRelief=()=>s.eq.extra?IT[s.eq.extra]?.mdr||0:0;
function rangedDmg(){const w=rangedW()||s.eq.ranged;return weapDmg(w)+(s.rs.a_gull?1:0)}

function weapShort(id){const it=IT[id],r=it.slot==='ranged';
  return`${r?'Дальня':'Ближня'}: урон ${weapDmg(id)}${r?`, дальність ${it.rng}, постріл ${it.sap||3} ОД`:`, ${it.wap||2} ОД`}, вага ${weapWt(id)}`}
function weapLong(id){const it=IT[id],r=it.slot==='ranged',F=WFAM[it.fam],a=[];
  a.push(`${F.n} зброя${it.impro?', господарська':''}. ${it.hands===2?'Дворучна: щит з нею не діє.':'Одна рука: лишає місце для щита.'}`);
  a.push(`Урон ${weapDmg(id)}${F.fixed?'':` (росте з ${SN[F.st]==='Сила'?'Силою':'Спритністю'})`}, ${r?`постріл ${it.sap||3} ОД, дальність ${it.rng}`:`удар ${it.wap||2} ОД${it.reach?`, дістає на ${it.reach} клітинки`:''}`}${weapAcc(id)?`, влучність ${weapAcc(id)>0?'+':''}${weapAcc(id)}`:''}${weapPierce(id)?`, пробиває ${weapPierce(id)} броні`:''}${it.crit?`, критичний +${it.crit}%`:''}, вага ${weapWt(id)}.`);
  a.push(it.d);
  if(wF(id))a.push(WF[it.fam].slice(0,wF(id)).map(f=>f.tr).join(' '));
  if(wQual(id))a.push('Якість: удосконалена (+1 урону).');
  if(modOf(id))a.push(`Модифікація: ${IT[modOf(id)].n} (${modShort(modOf(id))}).`);
  return a.join(' ')}
function modShort(m){const o=IT[m].mod;return[o.dmg?`+${o.dmg} урону`:'',o.acc?`+${o.acc} до влучності`:'',o.pierce?`+${o.pierce} пробиття`:'',o.wt?`${o.wt>0?'+':''}${o.wt} ваги`:''].filter(Boolean).join(', ')}

/* ---- майстерність сімейства ----
   1 XP за результативну атаку (не більше одного за дію й не більше 5 з атак на одного ворога, хоч яким сімейством),
   3 за перемогу сімейству з найбільшою кількістю влучань (за рівності — тому, що влучило першим),
   +5 за першу перемогу цього сімейства над новим видом ворога. Поклики й кровотеча XP не дають.
   XP бою накопичується в c.wmPend і записується лише після перемоги: поразка, втеча й перезавантаження його не множать. */
function wmHit(u,w){const c=s.cb,T=EN[u.t];if(!c||!w||!IT[w]?.fam||T.obj||T.struct||T.ally||T.drill||u.sum)return;
  if(c.wmTokGot===c.tok)return;const ix=c.u.indexOf(u);c.wmOn=c.wmOn||{};if((c.wmOn[ix]||0)>=5)return;
  const F=IT[w].fam;c.wmOn[ix]=(c.wmOn[ix]||0)+1;c.wmTokGot=c.tok;c.wmPend=c.wmPend||{};c.wmPend[F]=(c.wmPend[F]||0)+1;
  c.wmCnt=c.wmCnt||{};c.wmCnt[F]=(c.wmCnt[F]||0)+1;c.wmFirst=c.wmFirst||[];if(!c.wmFirst.includes(F))c.wmFirst.push(F)}
function wmWin(c){const g=[],P=Object.assign({},c.wmPend||{});const cnt=c.wmCnt||{},ord=c.wmFirst||[];
  let best='';for(const F of ord)if(!best||(cnt[F]||0)>(cnt[best]||0))best=F;
  if(best){P[best]=(P[best]||0)+3;s.wmSeen=s.wmSeen||{};
    for(const t of new Set(c.u.filter(u=>!EN[u.t].obj&&!EN[u.t].ally&&!EN[u.t].struct&&!u.sum&&EN[u.t].xp).map(u=>u.t))){const k=best+':'+t;if(!s.wmSeen[k]){s.wmSeen[k]=1;P[best]+=5}}}
  for(const F in P)if(P[F]>0){wmGain(F,P[F]);g.push(`Майстерність «${WFAM[F].n}»: +${P[F]} (рівень ${famLv(F)})`)}
  if(c.smPend>0){smGain(c.smPend);g.push(`Майстерність щита: +${c.smPend} (рівень ${smLv()})`)}
  return g}
/* Швидкий бій (робоче правило P4.8.4, на погодження): лише перемога активною зброєю; по 1 XP за кожного ворога з опису бою
   (без хвиль і покликів, як одна результативна атака), 3 за перемогу й +5 за новий вид для цього сімейства — не більше, ніж у тактичному бою. */
function quickMastery(E0){const w=actW(),F=IT[w]?.fam;if(!F)return;const foes=E0.e.filter(([t])=>!EN[t].obj&&!EN[t].ally&&!EN[t].struct&&!EN[t].drill&&EN[t].xp);if(!foes.length)return;
  let n=foes.length+3;s.wmSeen=s.wmSeen||{};for(const t of new Set(foes.map(([t])=>t))){const k=F+':'+t;if(!s.wmSeen[k]){s.wmSeen[k]=1;n+=5}}wmGain(F,n)}
const famLv=F=>{const x=(s.wm||{})[F]||0;let l=0;for(let i=1;i<MXP.length;i++)if(x>=MXP[i])l=i;return l};
function wmGain(F,n){if(!WFAM[F]||!(n>0))return;s.wm=s.wm||{};const l0=famLv(F);s.wm[F]=(s.wm[F]||0)+n;const l1=famLv(F);
  for(let l=l0+1;l<=l1;l++){const tq=WT[F].t.find(x=>x[0]===l);dlg({k:'lvl',title:`Майстерність: ${WFAM[F].n.toLowerCase()} зброя, рівень ${l}`,img:{t:'icon',id:famIco(F)},
    body:`<p>Рука звикає до зброї.${tq&&l%2?` Відкрито прийом «${tq[1]}».`:''}</p>`,gains:tq?[`${tq[1]}: ${U(tq[2])}`]:['Наступний прийом — на вищому рівні майстерності.']})}}
const famIco=F=>{const own=WEAP.find(id=>IT[id].fam===F&&has(id));return own||WEAP.find(id=>IT[id].fam===F)||'crate'};
/* Прийоми за рівнями 1/3/5. Конструкція предмета може звузити набір: весло — лише відштовхування, гарпун — линва замість випаду. */
const FTECH={blunt:['f_push','f_daze','f_arc'],short:['f_cut','f_flurry','f_weak'],pole:['f_lunge3','f_hold','f_pierce'],chop:['f_split','f_ruin','f_heave'],throw:['f_qs','f_knock','f_far'],long:['lunge','',''],mech:['','',''],fire:['','','']};
const ITECH={oar:['f_push','',''],harpoon:['pull','f_hold','f_pierce']};
function techOf(id){if(!id||!IT[id]?.fam)return[];const T=ITECH[id]||FTECH[IT[id].fam],lv=wmLv(id);return T.filter((t,i)=>t&&lv>=1+2*i)}
const MELEE_AB=['riposte','whirl','lunge','pull','f_push','f_daze','f_arc','f_cut','f_flurry','f_weak','f_lunge3','f_hold','f_pierce','f_split','f_ruin','f_heave'];

/* ---- щит: окрема майстерність (вправи й поглинуті удари) ---- */
const SMXP=[0,20,60,130];
const smLv=()=>{const x=s.sm||0;let l=0;for(let i=1;i<SMXP.length;i++)if(x>=SMXP[i])l=i;return l};
function smGain(n){const l0=smLv();s.sm=(s.sm||0)+n;const l1=smLv();const N=['','Удар щитом','Прикриття','Збивання'];
  for(let l=l0+1;l<=l1;l++)dlg({k:'lvl',title:`Майстерність щита: рівень ${l}`,img:{t:'icon',id:s.eq.shield||'wshield'},body:`<p>Щит лягає на руку звичніше. Відкрито прийом «${N[l]}».</p>`,gains:[ABL[['','s_bash','s_cover','s_stun'][l]].d]})}
function smHit(c){if(!c)return;c.smN=c.smN||0;if(c.smN>=3)return;c.smN++;c.smPend=(c.smPend||0)+1}
const coverV=()=>shieldOn()?IT[s.eq.shield].cover||0:0;

/* ---- контроль нових прийомів: важких ворогів не звалити й не зрушити, але зосередження вони втрачають ---- */
function techStun(u){const T=EN[u.t];
  if(heavyU(u)){focusAdd(u,-FOCUS.stunLoss);cbLog(`${E(T.n)} надто важкий, щоб упасти, але збивається з думки.`);return false}
  if((u.stunImm||0)>0){cbLog(`${E(T.n)} ще насторожі: вдруге поспіль не приголомшиш.`);return false}
  stunUnit(u);u.stunImm=2;cbLog(`${E(T.n)} приголомшений і пропустить дію.`);return true}
function techPush(u,stunOnHit){const c=s.cb,T=EN[u.t];if(u.hp<=0)return;
  if(heavyU(u)){focusAdd(u,-FOCUS.stunLoss);cbLog(`${E(T.n)} не зрушив з місця, але збився з думки.`);return}
  const nx=u.x+sgn(u.x-c.hx),ny=u.y+sgn(u.y-c.hy),mode=T.swim?'swim':T.fly?'fly':'walk',o=unitAt(c,nx,ny);
  if(!canStand(c,nx,ny,mode)||o||(nx===c.hx&&ny===c.hy)){if(stunOnHit){cbLog(`${E(T.n)} врізається в перешкоду.`);techStun(u)}else cbLog(`${E(T.n)} упирається й не відступає.`);return}
  fxP({t:'mv',x0:u.x,y0:u.y,x1:nx,y1:ny,d:180},120,u);u.x=nx;u.y=ny;cbLog(`${E(T.n)} відлітає назад.`);trapCheck(u);
  // P4.8.5: легка категорія опору — ще на клітинку далі, якщо вільно (без удару об перешкоду).
  if(u.hp>0&&u.ai&&foeCtl(u)==='light'){const mx=u.x+sgn(u.x-c.hx),my=u.y+sgn(u.y-c.hy);if(canStand(c,mx,my,mode)&&!unitAt(c,mx,my)&&!(mx===c.hx&&my===c.hy)){fxP({t:'mv',x0:u.x,y0:u.y,x1:mx,y1:my,d:180},120,u);u.x=mx;u.y=my;trapCheck(u)}}}
// Кровотечі не складаються: нове накладання бере більшу тривалість і більшу шкоду.
function bleedSet(u,turns,dmg){if(isObj(u)||u.hp<=0)return;const prev=u.bleed>0?(u.bleedD||0):0;u.bleed=Math.max(u.bleed||0,turns);u.bleedD=Math.max(prev,dmg);cbLog(`${E(EN[u.t].n)} стікає кров’ю.`)}

/* ---- зміна активної зброї ---- */
function heroSwap(it){const c=s.cb,ap=swAP();
  if(!c){if(it){if(!IT[it]||!packHas(it)||!has(it))return;s.eq[IT[it].slot]=it;s.hand=IT[it].slot}else s.hand=handW()==='weapon'&&s.eq.ranged?'ranged':'weapon';return}
  if(c.ap<ap)return;
  if(it){if(!IT[it]||!isWeap(it)||!packHas(it)||!has(it))return;const sl=IT[it].slot;if(s.eq[sl]===it&&handW()===sl)return;s.eq[sl]=it;s.hand=sl}
  else{if(handW()==='weapon'&&!s.eq.ranged)return;s.hand=handW()==='weapon'?'ranged':'weapon'}
  c.ap-=ap;c.mode='';if(focusOpen())c.focus=focusValue(c);
  // Щит за спиною не тримає прикриття: запас скидається й не повертається при поверненні до одноручної.
  if(!shieldOn())c.cover=0;
  const a=actW();cbLog(`Ти береш у руки: ${a?I(wN(a)):'кулаки'}${s.eq.shield?shieldOn()?', щит на руці':', щит за спиною':''}.`)}

/* ---- якість і модифікації (лише в майстерні, поза боєм) ---- */
const WQCOST={scrap:6,tar:2};
const wqReady=id=>isWeap(id)&&!IT[id].impro&&has(id)&&!wQual(id)&&fuL('work')>=2;
function wqUp(id){if(s.cb||!atWorkshop()||!wqReady(id)||!afford(WQCOST))return;pay(WQCOST);s.wq=s.wq||{};s.wq[id]=1;say(`Майстерня: ${I(wN(id))} доведено до ладу (+1 урону).`,'find')}
const modsFor=id=>Object.keys(IT).filter(m=>IT[m].mod&&IT[m].mod.for.includes(id));
function modIn(arg){const[id,m]=String(arg).split(':');if(s.cb||!atWorkshop()||!isWeap(id)||!has(id)||!IT[m]?.mod?.for.includes(id)||!has(m))return;
  s.mod=s.mod||{};const old=s.mod[id];if(old)giveI(old);s.inv[m]--;s.mod[id]=m;say(`${I(IT[m].n)} стоїть на зброї «${wN(id)}».${old?` ${IT[old].n} повернуто до торби.`:''}`,'find')}
function modOut(id){if(s.cb||!atWorkshop()||!modOf(id))return;const m=s.mod[id];delete s.mod[id];giveI(m);say(`${I(IT[m].n)} знято й повернуто до торби.`,'world')}
function workGearHTML(){const own=WEAP.filter(id=>has(id)&&!IT[id].impro);if(!own.length)return'';
  const cells=own.map(id=>{const ms=modsFor(id),cur=modOf(id);if(!ms.length&&!wqReady(id)&&!wQual(id))return'';
    const mods=ms.filter(m=>m!==cur&&has(m)).map(m=>btn(`Поставити: ${IT[m].n}`,'modIn',id+':'+m,{cls:'toggle'})).join('');
    return`<div class="cell" ${itemTip(id)}><div class="ic" aria-hidden="true">${pimg(wIco(id),36,36)}</div><b>${wN(id)}</b><span class="m">Якість: ${QUALN[wQual(id)]}${cur?` · ${IT[cur].n}`:''}</span>${wqReady(id)?`<span class="ccs">${costChips(WQCOST)}</span>${btn('Довести до ладу','wq',id,{ok:()=>afford(WQCOST)})}`:''}${cur?btn('Зняти модифікацію','modOut',id,{cls:'toggle'}):''}${mods}${ms.length&&!cur&&!mods?'<span class="m">Модифікацію спершу виготов на верстаку.</span>':''}</div>`}).join('');
  return cells.trim()?`<section><h2>Зброя: якість і модифікації${ih('Справжню бойову зброю можна довести до ладу (+1 урону), коли майстерня облаштована. На кожен предмет — одна модифікація: її ставлять і знімають лише тут, а знята повертається до торби. Господарські речі — весло, рибальський ніж, гарпун, просту пращу — не модифікують.')}</h2><div class="bag">${cells}</div></section>`:''}

/* ---- вправи із Зиновієм: коротка навчальна сутичка (P4.8.4, рев'ю 6236814237) ----
   Справжній бій на березі з опудалом або із самим Зиновієм: завдання виконується звичайними діями бою
   (удари, потужний удар, постріл, стійка зі щитом). Без луту, без бойового досвіду, без лікування: здоров'я
   наприкінці повертається рівно до того, з яким вправа почалася. Опанування — разово 10 XP. Вийти можна будь-коли. */
const DRILLS={
  blunt:[{n:'Збити з лінії',d:'Тричі влучити в опудало дробильною зброєю.',enc:'drill',need:3,ok:e=>e.hit},
    {n:'Потужний удар',d:'Влучити в опудало потужним ударом.',enc:'drill',need:1,ap:()=>heavyAP(),ok:e=>e.hit&&e.heavy}],
  short:[{n:'Швидкі удари',d:'Влучити коротким клинком тричі за один хід.',enc:'drill',need:3,ap:()=>3*wAP(),ok:e=>e.hit,turn:1},
    {n:'Верткий супротивник',d:'Двічі влучити в опудало, що хитається на линві й ухиляється.',enc:'drillQuick',need:2,ok:e=>e.hit}],
  pole:[{n:'Тримати дистанцію',d:'Тричі влучити в опудало з відстані двох клітинок.',enc:'drill',need:3,ok:e=>e.hit&&e.d>=2},
    {n:'Не підпустити',d:'Двічі влучити в Зиновія, поки він наступає, — з відстані двох клітинок.',enc:'drillSpar',need:2,ap:()=>wAP()+1+(IT[s.eq.armor]?.mvTax||0),ok:e=>e.hit&&e.d>=2}],
  chop:[{n:'Розрубати броню',d:'Пробити оббите залізом опудало: удар, що дає хоча б 3 урону крізь броню.',enc:'drillArm',need:1,ok:e=>e.hit&&e.dmg>=3},
    {n:'Важкий замах',d:'Влучити в оббите опудало потужним ударом.',enc:'drillArm',need:1,ap:()=>heavyAP(),ok:e=>e.hit&&e.heavy}],
  throw:[{n:'Влучити здалеку',d:'Двічі влучити в опудало з відстані чотирьох клітинок і далі.',enc:'drillFar',need:2,rng:4,ok:e=>e.hit&&e.r&&e.d>=4},
    {n:'Птах',d:'Двічі влучити в підвішену на жердині «чайку».',enc:'drillFly',need:2,ok:e=>e.hit&&e.r}],
  shield:[{n:'Прийняти на щит',d:'У захисній стійці прийняти удар Зиновія на щит.',enc:'drillSpar',need:1,ok:e=>e.shield},
    {n:'Удар у відповідь',d:'Прийнявши удар на щит, відповісти одноручною зброєю на наступному ході.',enc:'drillSpar',need:1,ok:e=>e.hit&&e.afterShield}]
};
const DRILLXP=10;
Object.assign(EN,{
  dummy:{n:'Опудало',ch:'о',hp:300,arm:0,eva:0,mv:0,xp:0,drill:1,exact:1,d:'Мішок із водоростями на жердині. Не відповідає.',p:[['shell',0,'Стоїть']]},
  dummyQuick:{n:'Опудало на линві',ch:'о',hp:300,arm:0,eva:40,mv:0,xp:0,drill:1,exact:1,d:'Хитається на линві й ухиляється.',p:[['shell',0,'Хитається']]},
  dummyArm:{n:'Оббите опудало',ch:'о',hp:300,arm:3,eva:0,mv:0,xp:0,drill:1,exact:1,d:'Обшите залізом. Броня 3.',p:[['shell',0,'Стоїть']]},
  dummyFly:{n:'«Чайка» на жердині',ch:'ч',hp:300,arm:0,eva:20,mv:0,xp:0,drill:1,fly:1,exact:1,d:'Набита пір’ям торба, що гойдається над головою.',p:[['shell',0,'Гойдається']]},
  trainer:{n:'Зиновій',ch:'З',hp:300,arm:0,eva:0,mv:1,xp:0,drill:1,trainer:1,exact:1,d:'Навчальний бій. Б’є обережно.',p:[['hit',2,'Навчальний удар'],['hit',3,'Замах']]},
  // P4.8.6, оборонна вправа «Камінь серед хвиль»: замах (оголошення) → удар із розмаху 6 (3 × 2 після замаху).
  trainerWall:{n:'Зиновій',ch:'З',hp:300,arm:0,eva:0,mv:1,xp:0,drill:1,trainer:1,exact:1,d:'Навчальний бій. Перед кожним сильним ударом замахується.',p:[['wind',0,'Важкий замах'],['hit',3,'Удар із розмаху']]},
});
Object.assign(ENC,{
  drill:{a:'shore',h:[3,3],e:[['dummy',5,3]],fixed:1,noElite:1},
  drillQuick:{a:'shore',h:[3,3],e:[['dummyQuick',4,3]],fixed:1,noElite:1},
  drillArm:{a:'shore',h:[3,3],e:[['dummyArm',4,3]],fixed:1,noElite:1},
  drillFar:{a:'shore',h:[2,3],e:[['dummy',7,3]],fixed:1,noElite:1},
  drillFly:{a:'shore',h:[2,3],e:[['dummyFly',6,3]],fixed:1,noElite:1},
  drillSpar:{a:'shore',h:[2,3],e:[['trainer',6,3]],fixed:1,noElite:1},
  drillWall:{a:'shore',h:[2,3],e:[['trainerWall',4,3]],fixed:1,noElite:1,noQuick:1},
});
if(typeof SPR24!=='undefined'){SPR24.trainer=SPR24.trainerWall=SPR24.fisher;SPR24.dummy=SPR24.dummyQuick=SPR24.dummyArm=SPR24.dummyFly=SPR24.scout}
const drillFamOwned=F=>F==='shield'?['wshield','cshield'].some(has):WEAP.some(id=>IT[id].fam===F&&has(id));
const drillDone=(F,i)=>!!(s.drill||{})[F+i];
const drillsOpen=()=>!!s.f.zinovii&&!!s.tabs.hero;
// Для вправи потрібна зброя (чи щит) цього сімейства в руках.
const drillArmed=F=>F==='shield'?shieldOn()&&!!meleeW():IT[actW()]?.fam===F;
// Здійсненність: вистачає ОД за хід (вага й обладунок знижують ОД) і дальності для пострілу здалеку.
const drillAP=D=>D.ap?D.ap():1;
const drillCan=D=>maxAP()>=drillAP(D)&&(!D.rng||rngOf()>=D.rng);
// Повна ізоляція: знімок того, що бій може змінити, і повернення наприкінці (витрачене відшкодовується,
// набуте у світі за час вправи лишається). Нагорода вправи додається вже після повернення.
function drillSnap(){return{hp:s.h.hp,will:s.will?s.will.value:undefined,inv:{...s.inv},fac:{...(s.fac||{})},seenE:{...s.seenE},kills:{...s.kills},
  hand:s.hand,wm:{...(s.wm||{})},sm:s.sm||0,wmSeen:{...(s.wmSeen||{})},stances:{...(s.h.stances||{})}}}
function drillRestore(p){if(!p)return;s.h.hp=Math.min(maxHP(),p.hp);if(s.will&&p.will!==undefined)s.will.value=p.will;
  for(const k in p.inv)if((s.inv[k]||0)<p.inv[k])s.inv[k]=p.inv[k];s.fac=p.fac;s.seenE=p.seenE;s.kills=p.kills;s.hand=p.hand;
  s.wm=p.wm;s.sm=p.sm;s.wmSeen=p.wmSeen;s.h.stances=p.stances}
function drillList(){if(!drillsOpen())return[];const L=[];for(const F in DRILLS)if(drillFamOwned(F))DRILLS[F].forEach((d,i)=>{if(!drillDone(F,i))L.push([F,i])});return L}
// Причина, чому вправу зараз не почати (порожньо — можна). Показується під кнопкою, а не лише як неактивність.
function drillWhy(F,i){const D=DRILLS[F][i];if(!drillArmed(F))return F==='shield'?'Візьми щит і одноручну ближню зброю.':`Візьми в руки ${WFAM[F].n.toLowerCase()} зброю.`;
  if(D.rng&&rngOf()<D.rng)return`Потрібна зброя, що б'є хоча б на ${D.rng} клітинки.`;
  if(maxAP()<drillAP(D))return`Потрібно ${drillAP(D)} ОД за хід, а зараз ${maxAP()}: зменш вагу чи зніми важкий обладунок.`;
  if(s.h.hp<maxHP()*.5)return'Спершу відпочинь: для вправи потрібна хоча б половина здоров’я.';return''}
function drillButtons(){return drillList().map(([F,i])=>{const w=drillWhy(F,i);return btn(`Вправа: ${DRILLS[F][i].n}`,'drill',F+'.'+i,{ok:()=>!drillWhy(F,i)})+(w?`<p class="m">${w}</p>`:'')}).join('')}
function drillStart(arg){const[F,si]=String(arg).split('.'),i=+si,D=DRILLS[F]?.[i];
  if(!D||s.cb||drillDone(F,i)||!drillFamOwned(F)||!drillsOpen()||drillWhy(F,i)||!zinoviiCardContext()||!localCanAct()||s.dlg.length||s.h.hp<maxHP()*.5)return;
  const snap=drillSnap();startFight(D.enc,'drill');const c=s.cb;if(!c)return;
  c.drill={F,i,n:0,hp0:snap.hp,turnN:0,snap};c.hidden=0;c.title=`Вправа: ${D.n}`;c.log=[`Зиновій: ${Q(D.d)}`];dirty=1}
// Подія вправи: hit/heavy/r/d/dmg/shield. Лічильник «за один хід» (turn) скидається на кожному новому ході.
function drillEvent(e){const c=s.cb,x=c&&c.drill;if(!x||x.trial)return;const D=DRILLS[x.F][x.i];
  if(x.F==='shield'){if(e.shield){x.shielded=c.round||0;if(x.i===0)x.n++}
    else if(e.hit&&x.shielded!==undefined&&(c.round||0)>x.shielded&&shieldOn()){e.afterShield=1;x.n++}}
  else if((e.r?IT[rangedW()]:IT[meleeW()])?.fam===x.F&&D.ok(e)){if(D.turn&&x.turnN!==(c.round||0)){x.turnN=c.round||0;x.n=0}x.n++}
  if(x.n>=D.need)x.ok=1}
function drillEnd(ok){const c=s.cb,x=c&&c.drill;if(!x)return;if(x.trial){artiTrialEnd(ok);return}const D=DRILLS[x.F][x.i];s.cb=null;
  if(x.snap)drillRestore(x.snap);else s.h.hp=Math.min(maxHP(),x.hp0);
  if(!ok||drillDone(x.F,x.i)){say(`Вправу «${D.n}» відкладено.`,'world');save();dirty=1;return}
  s.drill=s.drill||{};s.drill[x.F+x.i]=1;
  dlg({k:'story',title:`Вправа опанована: ${D.n}`,img:{t:'face',id:'zinovii'},body:`<p>${Q('Отак. Тепер рука сама згадає, коли треба.')}</p>`,gains:[x.F==='shield'?`Майстерність щита +${DRILLXP}`:`Майстерність «${WFAM[x.F].n}» +${DRILLXP}`]});
  if(x.F==='shield')smGain(DRILLXP);else wmGain(x.F,DRILLXP);save();dirty=1}
function drillQuests(){return[{id:'personal.drills',cat:'personal',t:()=>'Вправи із Зиновієм',d:()=>'Зиновій показує в короткій сутичці, як тримати зброю й щит. Кожну вправу досить опанувати раз.',
  final:()=>drillsOpen()&&!drillList().length&&Object.keys(DRILLS).some(drillFamOwned),
  parts:[{id:'drills',t:()=>'Вправи',obj:Object.keys(DRILLS).flatMap(F=>DRILLS[F].map((D,i)=>({id:'q.drill.'+F+i,t:()=>D.n,vis:()=>drillsOpen()&&drillFamOwned(F),done:()=>drillDone(F,i),need:'opt'})))}]}]}

/* ---- піктограми нових речей і прийомів (12×12, палітра PAL) ---- */
Object.assign(ICO,{
  club:['............','........ccd.','.......cddd.','......cdeedc','.....cddedd.','....cdddd...','...cdd......','..cdd.......','.c9d........','c99.........','.9..........','............'],
  spear:['..........q.','.........qqq','........qqq.','.......dq...','......d.....','.....d......','....d.......','...d........','..d.........','.d..........','d...........','............'],
  axe:['......pppp..','.....pqqqpp.','.....pqqqqp.','......pqqpp.','.....d.pp...','....d.......','...d........','..d.........','.d..........','d...........','............','............'],
  cknife:['............','..........q.','.........qq.','........qq..','.......qq...','......qq....','....fqq.....','....cf......','...ccc......','..cc........','.cc.........','............'],
  bsling:['............','..cc....cc..','.c..c..c..c.','.c...cc...c.','..c......c..','...c....c...','....c..c....','.....dd.....','....dddd....','....d99d....','.....dd.....','............'],
  rspear:['.........qq.','........qqqq','.........qq.','........fq..','.......d....','......f.....','.....d......','....f.......','...d........','..d.........','.d..........','d...........'],
  rjacket:['............','..dd....dd..','.dddd..dddd.','ddpdddddpddd','dd.dpddpd.dd','dd.dddcdd.dd','dd.dpddpd.dd','...dddcdd...','...dpddpd...','...dddcdd...','...dddddd...','............'],
  carapace:['............','..jj....jj..','.jjjj..jjjj.','jijjjjjjjiji','jj.jijjij.jj','jj.jjpjjj.jj','jj.jijjij.jj','...jjpjjj...','...jijjij...','...jjjjjj...','...pppppp...','............'],
  gloves:['............','..dd....dd..','.dddd..dddd.','.dddd..dddd.','.ddddddddd..','.dddd..dddd.','.eeee..eeee.','..dd....dd..','............','............','............','............'],
  wshield:['............','...dddddd...','..deeeeeed..','..dedcddedd.','..deeceeed..','..dedcdded..','..deeceeed..','...dedded...','....deed....','.....dd.....','............','............'],
  cshield:['............','...jjjjjj...','..jiijjiij..','..jjjpjjjj..','..jijpjjij..','..jjjpjjjj..','..jijjjjij..','...jjjjjj...','....jiij....','.....jj.....','............','............'],
  m_clubhead:['............','....8888....','...89998....','..8999998...','..8999998...','...89998....','....8dd8....','.....dd.....','.....dd.....','............','............','............'],
  m_clubbal:['............','............','.....99.....','....9aa9....','....9aa9....','.....99.....','.....dd.....','.....dd.....','.....dd.....','............','............','............'],
  m_tip:['............','.....qq.....','....qqqq....','....qqqq....','.....qq.....','.....pp.....','.....dd.....','............','............','............','............','............'],
  m_shaft:['...........d','..........d.','.........e..','........d...','.......e....','......d.....','.....e......','....d.......','...e........','..d.........','............','............'],
  m_blade:['............','..pppppp....','.pqqqqqqp...','.pqqqqqqp...','.pqqqqqqp...','..pppppp....','.....dd.....','............','............','............','............','............'],
  m_axebal:['............','............','.....99.....','....9aa9....','....9aa9....','.....99.....','.....pp.....','.....dd.....','.....dd.....','............','............','............'],
});
// Піктограми прийомів — з наявних малюнків (кожен прийом має власну пару «піктограма + назва» в підказці).
for(const [k,v] of Object.entries({f_push:'a_push',f_daze:'a_trip',f_arc:'a_sweep',f_cut:'knife',f_flurry:'a_whirl',f_weak:'a_pin',f_lunge3:'a_lunge',f_hold:'a_shove',f_pierce:'spear',
  f_split:'cleaver',f_ruin:'axe',f_heave:'a_heavy',f_qs:'a_qshot',f_knock:'a_shoot',f_far:'a_aimed',s_bash:'wshield',s_cover:'a_guard',s_stun:'cshield'}))ICO['a_'+k]=ICO[v];

/* ---- збереження: санітизація поточної версії й проста сумісність без міграційних матриць ---- */
// Рецепти спорядження, нові чи з новим гейтом у P4.8.4. Для збереження з попередньої версії вже доступні з них
// показуємо на верстаку без черги вікон новизни (інакше гравця засипало б сповіщеннями одразу після оновлення).
const EQ_RC=['knife','harpoon','cloak','club','wshield','spear','gloves','m_clubhead','m_clubbal','m_tip','m_shaft','axe','rjacket','carapace','cshield','m_blade','m_axebal','cknife','bsling','rspear'];
function equipLoad(d={eqV:1}){
  if(!d.eqV){s.rcSeen=s.rcSeen||{};RCOPEN=1;try{for(const id of EQ_RC){const rc=RC.find(r=>r.id===id);if(rc&&rcVisible(rc))s.rcSeen[id]=1}}finally{RCOPEN=0}s.eqV=1}
  const fam=k=>WFAM[k]?k:IT[k]?.fam||'';
  // Майстерність і форми кузні належать сімействам; зі старих ключів-предметів беремо найбільше значення, а не суму.
  const wm={};for(const k in s.wm||{}){const F=fam(k),v=+s.wm[k];if(F&&v>0)wm[F]=Math.max(wm[F]||0,v)}s.wm=wm;
  const wf={};for(const k in s.wf||{}){const F=fam(k),v=Math.min(2,Math.floor(+s.wf[k]||0));if(F&&v>0)wf[F]=Math.max(wf[F]||0,v)}s.wf=wf;
  s.eq=Object.assign({weapon:'',ranged:'',armor:'',extra:'',shield:'',light:'',charm:''},s.eq||{});
  if(s.eq.armor==='bracers'){s.eq.armor='';if(!s.eq.extra)s.eq.extra='bracers'}
  for(const sl in s.eq){const id=s.eq[sl];if(typeof id!=='string'||id&&(!IT[id]||IT[id].slot!==sl||!has(id)))s.eq[sl]=''}
  if(!['weapon','ranged'].includes(s.hand))s.hand='weapon';
  s.wq=s.wq&&typeof s.wq==='object'?s.wq:{};for(const k in s.wq)if(!isWeap(k)||IT[k].impro)delete s.wq[k];
  s.mod=s.mod&&typeof s.mod==='object'?s.mod:{};
  for(const k in s.mod){const m=s.mod[k];if(!IT[m]?.mod){delete s.mod[k];continue}if(!isWeap(k)||!has(k)||!IT[m].mod.for.includes(k)){delete s.mod[k];giveI(m)}}
  s.sm=Math.max(0,Math.floor(+s.sm||0));s.drill=s.drill&&typeof s.drill==='object'?s.drill:{};s.wmSeen=s.wmSeen&&typeof s.wmSeen==='object'?s.wmSeen:{};
  const c=s.cb;if(c){for(const k of['wmOn','wmCnt','wmPend'])if(!c[k]||typeof c[k]!=='object')c[k]={};if(!Array.isArray(c.wmFirst))c.wmFirst=[];c.tok=+c.tok||0;c.smPend=+c.smPend||0;c.smN=+c.smN||0;c.cover=+c.cover||0;if(!c.beltN)beltStart(c)}
}
// Лялька героя: нові речі малюються наявними силуетами.
Object.assign(U24W,{axe:U24W.cleaver,cknife:U24W.knife,rspear:U24W.spear});
// Кузня: по одному представнику на сімейство — активна зброя, якщо вона бойова, інакше перша бойова з торби.
function forgeOwn(){const L=[];for(const F in WFAM){const real=WEAP.filter(id=>IT[id].fam===F&&!IT[id].impro&&has(id));if(!real.length)continue;L.push(real.includes(actW())?actW():real[0])}return L}
