/* Харчові бонуси й місткість ситості (P4.6.4e).
   Один реєстр FOOD_FX і стан s.h.fx = {id:{left,w}}. Лікування й регенерація — поза ним (29x-healing).
   Числа пробні, до аудиту P4.10. */
const FOOD_FX={
  // Колишня «ситість» (s.h.buf.full): той самий +1 ОД на початку бою.
  ap1:{n:'Бадьорість',on:'fight',d:()=>'+1 ОД на початку бою'},
  // Бойові бонуси (P4.6.4f). Діють від початку до кінця бою, заряд — один бій.
  guard:{n:'Міцність',on:'fight',d:p=>`захист ${p}: поглинає шкоду від ударів ворогів`},
  step:{n:'Легкий крок',on:'fight',d:()=>'перший крок у бою на 1 ОД дешевший'},
  aim:{n:'Ясне око',on:'fight',d:p=>`+${p}% до влучання пострілами`},
  // P4.7.6: юшка з печерної риби — +p здоров’я на початку 2–5-го ходу героя (не більше 4 разів), лише в бою.
  tide:{n:'Тепло печерної юшки',on:'fight',d:p=>`+${p} здоров’я на початку 2–5-го ходу`},
  // Дослідницькі бонуси: заряд — одна успішна ручна дія.
  catch:{n:'Рибальська вдача',on:'fish',d:p=>`+${p} риба за закидання`},
  salvage:{n:'Сила на розбір',on:'scrap',d:p=>`+${p} брухт за розбір уламків`}
  // 'time' — господарські бонуси, з поселенням пізніше.
};
const FX_UNIT={fight:['бій','бої','боїв'],fish:['закидання','закидання','закидань'],scrap:['розбір','розбори','розборів']};
const fxUnit=(on,n)=>FX_UNIT[on][n%10===1&&n%100!==11?0:n%10>=2&&n%10<=4&&(n%100<10||n%100>=20)?1:2];
// Скільки ситості займає бонус чинних страв з full. Смачна якість подовжує бонус на бій, вагу не змінює.
const FOOD_FX_W={dried:2,pie:3};
const SATIETY_BASE=4;
const foodBase=id=>String(id).replace(/_t$/,'');
const foodFx=()=>s.h.fx||(s.h.fx={});

// Бонус предмета: явне поле fx = {id,p,left,w} або чинне full (Бадьорість).
function itemFx(id){
  const it=IT[id];
  if(it?.fx)return {p:1,...it.fx};
  if(!it?.full)return null;
  return {id:'ap1',p:1,left:it.full,w:FOOD_FX_W[foodBase(id)]||2};
}
// Сильніший: більша сила, за рівної — довший.
const fxStronger=(a,b)=>(a.p||1)>(b.p||1)||(a.p||1)===(b.p||1)&&a.left>b.left;
// Джерела місткості: розвиток героя (Тіло) і кулінарії (обладнання, освоєні способи). Без досвіду за повторення.
function satietyParts(){
  const parts=[['Основа',SATIETY_BASE],['Тіло',Math.max(0,(s.h.a.con||2)-2)],['Облаштована кухня',s.f.kitchenEquipped?1:0]];
  for(const id of QUIET_DISHES)if(quietKnown(id))parts.push(['Тихий жар: '+IT[id].n.toLowerCase(),1]);
  return parts.filter(p=>p[1]>0);
}
const satietyCap=()=>satietyParts().reduce((a,p)=>a+p[1],0);
const satietyUsed=()=>Object.values(foodFx()).reduce((a,e)=>a+(e.w||0),0);

// 'ok' — бонус додасться; 'fight' — у бою набір бонусів не змінюється;
// 'weaker' — уже діє не слабший такий самий; 'full' — бракує місткості.
function fxFit(fx){
  if(!fx)return '';
  if(s.cb)return 'fight';
  const cur=foodFx()[fx.id];
  if(cur&&!fxStronger(fx,cur))return 'weaker';
  return satietyUsed()-(cur?cur.w:0)+fx.w<=satietyCap()?'ok':'full';
}
function fxFitText(fit){
  return {fight:'У бою бонус страви не додасться.',weaker:'Такий самий бонус уже діє не слабше.',
    full:`Бракує ситості: зайнято ${satietyUsed()} з ${satietyCap()}.`}[fit]||'';
}
function fxAdd(fx){foodFx()[fx.id]={left:fx.left,w:fx.w,p:fx.p||1};dirty=1}

// Початок бою: бойові бонуси знімають заряд і діють у цьому бою через стан s.cb (переживає reload).
// Вагу тримаємо до кінця бою: fxTidy звільняє її лише поза боєм.
function fxFightStart(c){
  const log=[];
  for(const [id,e] of Object.entries(foodFx())){
    if(FOOD_FX[id]?.on!=='fight'||!(e.left>0))continue;
    e.left--;
    const p=e.p||1;
    if(id==='ap1'){c.ap++;log.push('Бадьорість: +1 очко дії.')}
    else if(id==='guard'){c.shield=p;log.push(`Міцність: захист ${p}.`)}
    else if(id==='step'){c.freeStep=1;log.push('Легкий крок: перший крок дешевший на 1 ОД.')}
    else if(id==='aim'){c.aim=p;log.push(`Ясне око: +${p}% до влучання пострілами.`)}
    else if(id==='tide'){c.tideHeal={p,left:FX_TIDE_TURNS};log.push(`Тепло печерної юшки: +${p} здоров’я на початку кожного з ${FX_TIDE_TURNS} наступних ходів.`)}
  }
  return log;
}
// Початок справжнього нового ходу героя (кінець endTurn). Хід за повного здоров’я теж витрачає заряд.
const FX_TIDE_TURNS=4;
function fxTurnStart(c){
  const t=c?.tideHeal;
  if(!t||!(t.left>0))return;
  t.left--;
  const v=Math.max(0,Math.min(t.p,maxHP()-s.h.hp));
  if(v>0){s.h.hp+=v;fxP({t:'txt',x:c.hx,y:c.hy,v:'+'+v,k:'heal'},80)}
  cbLog(v>0?`Тепло юшки: +${v} здоров’я.`:'Тепло юшки: здоров’я й так повне.');
  if(!t.left)delete c.tideHeal;
}
// Захист поглинає шкоду від ударів ворогів після броні.
function fxShield(c,x){
  if(!(c?.shield>0)||x<=0)return x;
  const a=Math.min(c.shield,x);c.shield-=a;
  cbLog(`Міцність поглинає ${a} шкоди${c.shield?`, лишилося ${c.shield}`:''}.`);
  return x-a;
}
// Дослідницький бонус: заряд витрачає лише успішна ручна дія. Повертає додаток до звичайного результату.
function fxAction(on){
  if(s.cb)return 0;
  for(const [id,e] of Object.entries(foodFx())){
    if(FOOD_FX[id]?.on!==on||!(e.left>0))continue;
    e.left--;dirty=1;
    return e.p||1;
  }
  return 0;
}
function fxTidy(){
  if(s.cb)return false;
  let changed=false;
  for(const [id,e] of Object.entries(foodFx()))if(!FOOD_FX[id]||!(e.left>0)){delete s.h.fx[id];changed=true}
  if(changed)dirty=1;
  return changed;
}
const fxDesc=(id,p)=>FOOD_FX[id].d(p||1);
function fxLine(id,e){
  const F=FOOD_FX[id];
  return `${F.n} · ${fxDesc(id,e.p)} · ще ${e.left} ${fxUnit(F.on,e.left)} · займає ${e.w}`;
}
function fxDropAsk(id){
  const e=foodFx()[id];
  if(s.cb||!e||s.dlg.length)return;
  dlg({k:'info',title:'Відмовитися від бонусу?',body:`<p>${FOOD_FX[id].n} зникне, а ситість звільниться на ${e.w}. Страву не повернути.</p>`,
    btns:[['Відмовитися','fxDrop',id],['Залишити','dlgok']]});
}
function fxDrop(id){
  const b=s.dlg[0]?.btns?.[0];
  if(s.cb||!foodFx()[id]||b?.[1]!=='fxDrop'||b[2]!==id)return;
  s.dlg.shift();
  delete s.h.fx[id];
  say(`Ти відмовляєшся від бонусу «${FOOD_FX[id].n}».`,'info');
  dirty=1;save();
}
// Старі збереження: buf.full = N стає Бадьорістю на N боїв без обрізання, навіть понад місткість.
function migrateFoodFx(){
  const b=s.h.buf;
  if(!b||!('full' in b))return false;
  const n=Math.max(0,Math.floor(Number(b.full)||0));
  delete b.full;
  if(n>0&&!foodFx().ap1)foodFx().ap1={left:n,w:n>=3?3:2,p:1};
  return true;
}
function loadFoodFx(){
  const fx=s.h.fx;
  if(!fx||typeof fx!=='object'||Array.isArray(fx)){s.h.fx={};return}
  // Під час збереженого бою останній витрачений заряд ще тримає свою вагу до кінця бою.
  const keep=left=>left>0||!!s.cb&&left===0;
  for(const [id,e] of Object.entries(fx)){
    const left=Math.floor(Number(e?.left));
    if(!FOOD_FX[id]||!Number.isFinite(left)||!keep(left))delete fx[id];
    else fx[id]={left,w:Math.max(1,Math.floor(Number(e.w)||1)),p:Math.max(1,Number(e.p)||1)};
  }
}
function satietyHTML(){
  const fx=Object.entries(foodFx());
  if(!s.tabs.kitchen&&!fx.length)return '';
  const cap=satietyCap(),used=satietyUsed(),parts=satietyParts().map(p=>`${p[0]} +${p[1]}`).join(', ');
  return `<section class="satiety"><h2>Ситість: ${used} з ${cap}${ih(`Ситість обмежує лише додаткові бонуси страв. Звичайне лікування й лікувальні юшки її не займають; юшка з печерної риби займає, бо діє в бою. Місткість: ${parts}.`)}</h2>
    <div class="bar xp" aria-hidden="true"><i style="width:${cap?Math.min(100,used/cap*100):0}%"></i></div>
    ${fx.length?`<ul class="plain">${fx.map(([id,e])=>`<li>${fxLine(id,e)} ${s.cb?'':btn('Відмовитися','fxDropAsk',id,{cls:'toggle'})}</li>`).join('')}</ul>`:'<p class="m">Бонусів страв зараз немає.</p>'}
    <p class="m">Вільно ${Math.max(0,cap-used)}. ${parts}.</p></section>`;
}
