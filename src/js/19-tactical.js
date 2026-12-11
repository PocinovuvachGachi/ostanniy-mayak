/* Спільні ресурси бою й одноразові сюжетні нагороди. */
const FOCUS={
  baseMax:20,freePer:1,step:5,guaranteeCost:20,accuracyPerPoint:2,
  miss:3,concentrate:5,heavyLoss:6,sandLoss:8,stunLoss:10,
  saveVersion:1,legacyScale:5
};
const FOCUS_COSTS=Array.from({length:FOCUS.guaranteeCost/FOCUS.step+1},(_,i)=>i*FOCUS.step);
const heroFocusMax=()=>FOCUS.baseMax+Math.max(0,st('per')-FOCUS.freePer);
const focusMax=who=>who===s.cb?heroFocusMax():who.focusMax??EN[who.t]?.focusMax??FOCUS.baseMax;
const guaranteedFocus=spend=>spend===FOCUS.guaranteeCost;
const focusBonus=spend=>spend*FOCUS.accuracyPerPoint;
const focusOpen=()=>!!s.f.crab1;
const willOpen=()=>!!s.f.zinovii;
const willMax=()=>willOpen()?2+Number(!!s.floors.gallery)+Number(keeperWillReady()):0;
const keeperWillReady=()=>!!kstudyP().device&&KS_DOCS.every(id=>s.odd[id]&&s.oddRead[id]);
const willNow=()=>clamp(Math.trunc(Number(s.will?.value)||0),0,willMax());
function tacticalProgress(){
  if(willOpen()){
    const w=s.will||(s.will={value:2,gallery:false,keeper:false});
    for(const [key,ready] of [['gallery',s.floors.gallery],['keeper',keeperWillReady()]]){
      if(ready&&!w[key]){
        w[key]=true;
        w.value=willNow()+1;
      }
    }
    w.value=willNow();
  }
}
const focusValue=who=>clamp(Math.trunc(Number(who.focus)||0),0,focusMax(who));
const focusPoints=who=>focusValue(who)+'/'+focusMax(who);
function focusAdd(who,delta){
  if(!focusOpen()||!delta)return;
  const before=focusValue(who);
  who.focus=clamp(before+delta,0,focusMax(who));
  const change=who.focus-before;
  if(change&&(who===s.cb||!who.hid&&!isObj(who))){
    const name=who===s.cb?'Ти':E(EN[who.t].n);
    cbLog(`${name} · фокус ${focusPoints(who)} (${change>0?'+':'−'}${Math.abs(change)}).`);
  }
}
function stunUnit(u){
  if(!u.stun)focusAdd(u,-FOCUS.stunLoss);
  u.stun=1;
}
const focusMode=c=>focusOpen()?(c.focusSpend||0):0;
const focusEnough=c=>focusMode(c)<=focusValue(c);
const focusChance=(base,spend,cap)=>guaranteedFocus(spend)?100:clamp(base+focusBonus(spend),5,cap);
// attackRoll.r — останній кидок (P4.8.6: відрізнити природне ухилення героя від промаху тим самим кидком, без зміни ймовірностей).
function attackRoll(who,ch,spend){
  focusAdd(who,-spend);
  const r=Math.random()*100;attackRoll.r=r;
  if(r<ch)return true;
  focusAdd(who,FOCUS.miss);
  return false;
}
// P4.8.5: розумні вороги (інтелект ≥ 3) резервують фокус і витрачають лише на гарантоване влучання; решта — щойно можуть.
function enemyFocusSpendV(u,f){if(!focusOpen())return 0;const n=Math.min(FOCUS.guaranteeCost,Math.floor(f/FOCUS.step)*FOCUS.step);return u&&u.ai&&foeInt(u)>=3&&n<FOCUS.guaranteeCost?0:n}
const enemyFocusSpend=u=>enemyFocusSpendV(u,focusValue(u));
function loadCombatFocus(c){
  const legacy=c.focusV!==FOCUS.saveVersion;
  for(const who of [c,...c.u]){
    if(legacy)who.focus=Math.floor((Number(who.focus)||0)/FOCUS.legacyScale);
    who.focus=focusOpen()?focusValue(who):0;
  }
  if(legacy){
    c.focusSpend/=FOCUS.legacyScale;
    c.log=(c.log||[]).map(line=>line==='Абсолютна концентрація: фокус 100.'?'Абсолютна концентрація: фокус відновлено.':line);
  }
  if(!focusOpen()||!FOCUS_COSTS.includes(c.focusSpend))c.focusSpend=0;
  c.focusV=FOCUS.saveVersion;
}
const validTarget=u=>!!u&&u.hp>0&&!u.hid&&!EN[u.t].ally&&!EN[u.t].struct;
const meleeCost=(heavy,free)=>free?0:heavy?heavyAP():wAP();
const WILL_ACTIONS={
  strike:{name:'Вольовий удар',desc:'Ближній удар зі зброєю · урон ×1,8.',ready:willOpen},
  breath:{name:'Другий подих',desc:'Відновлює 25% максимального здоров’я.',ready:()=>willOpen()&&s.f.willBrothCooked},
  absolute:{name:'Абсолютна концентрація',desc:'Відновлює фокус до твого максимуму.',ready:()=>willOpen()&&s.f.rats}
};
function willWhy(id,u){
  const c=s.cb;
  if(!WILL_ACTIONS[id]?.ready?.()||!c||c.over)return 'Дія ще недоступна.';
  if(!willNow())return 'Не вистачає волі.';
  if(id==='breath'&&s.h.hp>=maxHP())return 'Здоров’я повне.';
  if(id==='absolute'&&focusValue(c)===focusMax(c))return 'Фокус повний.';
  if(id==='strike'){
    if(!meleeW())return 'Спершу візьми в руки зброю ближнього бою.';
    if(!validTarget(u)||isObj(u))return 'Обери живого ворога.';
    if(!inReach(u))return 'Ціль задалеко або за перешкодою.';
    if(!focusEnough(c))return 'Обери доступну витрату фокусу.';
  }
  return '';
}
function useWill(id){
  const c=s.cb,u=c.u[c.sel];
  if(willWhy(id,u))return;
  s.will.value--;
  if(id==='strike')heroMelee(u,false,true,1.8,focusMode(c),0,{brk:1});
  if(id==='breath'){
    const hp=Math.min(maxHP()-s.h.hp,Math.round(maxHP()*.25));
    s.h.hp+=hp;
    cbLog(`Другий подих: +${fr(hp)} здоров’я.`);
    fxP({t:'txt',x:c.hx,y:c.hy,v:'+'+fr(hp),k:'heal'},120);
  }
  if(id==='absolute'){c.focus=focusMax(c);cbLog(`Абсолютна концентрація: фокус ${focusPoints(c)}.`)}
}
