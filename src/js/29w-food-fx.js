/* Харчові бонуси й місткість ситості (P4.6.4e).
   Один реєстр FOOD_FX і стан s.h.fx = {id:{left,w}}. Лікування й регенерація — поза ним (29x-healing).
   Числа пробні, до аудиту P4.10. */
const FOOD_FX={
  // Колишня «ситість» (s.h.buf.full): той самий +1 ОД на початку бою.
  ap1:{n:'Бадьорість',kind:'fight',d:'+1 ОД на початку бою',unit:n=>n===1?'бій':n<5?'бої':'боїв'}
  // kind 'action' — витрата за дії, 'time' — за часом (господарські, пізніше). Нові бонуси — нові записи тут.
};
// Скільки ситості займає бонус страви. Смачна якість цих страв подовжує бонус на бій, а вагу не змінює.
const FOOD_FX_W={dried:2,pie:3};
const SATIETY_BASE=4;
const foodBase=id=>String(id).replace(/_t$/,'');
const foodFx=()=>s.h.fx||(s.h.fx={});

function itemFx(id){
  const it=IT[id];
  if(!it?.full)return null;
  return {id:'ap1',left:it.full,w:FOOD_FX_W[foodBase(id)]||2};
}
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
  if(cur&&cur.left>=fx.left)return 'weaker';
  return satietyUsed()-(cur?cur.w:0)+fx.w<=satietyCap()?'ok':'full';
}
function fxFitText(fit){
  return {fight:'У бою — лише лікування, бонус не додасться.',weaker:'Такий самий бонус уже діє не слабше.',
    full:`Бракує ситості: зайнято ${satietyUsed()} з ${satietyCap()}.`}[fit]||'';
}
function fxAdd(fx){foodFx()[fx.id]={left:fx.left,w:fx.w};dirty=1}

// Початок бою: бойові бонуси витрачають заряд. Вагу тримаємо до кінця бою (fxTidy поза боєм).
function fxFightStart(c){
  const log=[];
  for(const [id,e] of Object.entries(foodFx())){
    if(FOOD_FX[id]?.kind!=='fight'||!(e.left>0))continue;
    e.left--;
    if(id==='ap1'){c.ap++;log.push('Бадьорість: +1 очко дії.')}
  }
  return log;
}
function fxTidy(){
  if(s.cb)return false;
  let changed=false;
  for(const [id,e] of Object.entries(foodFx()))if(!FOOD_FX[id]||!(e.left>0)){delete s.h.fx[id];changed=true}
  if(changed)dirty=1;
  return changed;
}
function fxLine(id,e){
  const F=FOOD_FX[id];
  return `${F.n} · ${F.d} · ${F.kind==='fight'?`ще ${e.left} ${F.unit(e.left)}`:`ще ${e.left}`} · займає ${e.w}`;
}
function fxDropAsk(id){
  const e=foodFx()[id];
  if(s.cb||!e||s.dlg.length)return;
  dlg({k:'info',title:'Відмовитися від бонусу?',body:`<p>${FOOD_FX[id].n} зникне, а ситість звільниться на ${e.w}. Страву не повернути.</p>`,
    btns:[['Відмовитися','fxDrop',id],['Залишити','dlgok']]});
}
function fxDrop(id){
  if(s.cb||!foodFx()[id]||s.dlg[0]?.btns?.[0]?.[1]!=='fxDrop')return;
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
  if(n>0&&!foodFx().ap1)foodFx().ap1={left:n,w:n>=3?3:2};
  return true;
}
function loadFoodFx(){
  const fx=s.h.fx;
  if(!fx||typeof fx!=='object'||Array.isArray(fx)){s.h.fx={};return}
  for(const [id,e] of Object.entries(fx))
    if(!FOOD_FX[id]||!(Number(e?.left)>0))delete fx[id];
    else fx[id]={left:Math.floor(e.left),w:Math.max(1,Math.floor(Number(e.w)||1))};
}
function satietyHTML(){
  const fx=Object.entries(foodFx());
  if(!s.tabs.kitchen&&!fx.length)return '';
  const cap=satietyCap(),used=satietyUsed(),parts=satietyParts().map(p=>`${p[0]} +${p[1]}`).join(', ');
  return `<section class="satiety"><h2>Ситість: ${used} з ${cap}${ih(`Ситість обмежує лише додаткові бонуси страв. Лікування й юшки її не займають. Місткість: ${parts}.`)}</h2>
    <div class="bar xp" aria-hidden="true"><i style="width:${cap?Math.min(100,used/cap*100):0}%"></i></div>
    ${fx.length?`<ul class="plain">${fx.map(([id,e])=>`<li>${fxLine(id,e)} ${s.cb?'':btn('Відмовитися','fxDropAsk',id,{cls:'toggle'})}</li>`).join('')}</ul>`:'<p class="m">Бонусів страв зараз немає.</p>'}
    <p class="m">Вільно ${Math.max(0,cap-used)}. ${parts}.</p></section>`;
}
