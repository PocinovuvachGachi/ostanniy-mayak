/* Їжа й лікувальні предмети. Регенерація витрачає час лише поза боєм. */
// Пояс — лише для того, що діє в бою: без юшок і без страв, що дають тільки бонус.
const beltItem=id=>!!IT[id]?.use&&!['regen','food'].includes(IT[id].use);
// 'food' — страва без лікування: лише бонус, поза боєм.
const healingItem=id=>['heal','regen','food'].includes(IT[id]?.use);
// Колишню швидкість зігрівання фіксуємо лише для збитню й міграції.
const warmRate=()=>(12+3*Math.min(6,s.b.hearth||0))/100;
const activeRegen=()=>s.h.buf?.regen;

function healHero(amount){
  const gained=Math.min(Math.max(0,maxHP()-s.h.hp),amount);
  s.h.hp+=gained;
  return gained;
}
function healingTick(dt){
  const effect=activeRegen();
  if(!effect||s.cb||dt<=0)return false;
  const elapsed=Math.min(dt,effect.left);
  healHero(elapsed*effect.rate);
  effect.left-=elapsed;
  if(effect.left<=1e-9){delete s.h.buf.regen;dirty=1}
  return elapsed>0;
}
function migrateWarm(now){
  const buf=s.h.buf;
  if(!buf||!('warm' in buf))return false;
  const left=(buf.warm-now)/1000;
  if(left>0&&!buf.regen)buf.regen={rate:warmRate(),left};
  delete buf.warm;
  return true;
}
function regenFor(it){
  if(it.regen){const [hp,seconds]=it.regen;return {rate:hp/seconds,left:seconds}}
  if(it.warm)return {rate:warmRate(),left:it.warm*60};
  return null;
}
function healingUse(id){
  if(!healingItem(id)||!has(id))return null;
  const it=IT[id];
  if(s.cb&&it.use==='regen')return null;
  const hp=Math.min(it.v||0,Math.max(0,maxHP()-s.h.hp));
  // Бонус страви займає ситість; лікування не залежить від неї.
  const fx=itemFx(id),fit=fxFit(fx),bonus=fit==='ok'?fx:null;
  const current=activeRegen(),next=s.h.hp<maxHP()?regenFor(it):null;
  const regen=next&&(!current||next.rate>current.rate||next.rate===current.rate&&next.left>current.left)?next:null;
  return hp||bonus||regen?{hp,fx:bonus,lost:fx&&!bonus?fit:'',regen}:null;
}
function useHealingItem(id,confirmed=false){
  const use=healingUse(id);
  if(!use){
    // Страва лише з бонусом: пояснюємо, чому зараз вона нічого не дасть, і не витрачаємо її.
    const fx=itemFx(id),fit=fxFit(fx);
    if(fx&&IT[id]?.use==='food'&&!s.cb&&has(id)&&!s.dlg.length&&fit!=='ok')
      dlg({k:'info',title:IT[id].n,body:`<p>${fxFitText(fit)}</p><p class="m">Страва лишається в торбі.</p>`});
    return null;
  }
  // Поза боєм гравець бачить, що бонус не поміститься, і погоджується їсти лише заради лікування.
  if(use.lost&&!s.cb&&!confirmed){
    if(!s.dlg.length)dlg({k:'info',title:IT[id].n,body:`<p>${fxFitText(use.lost)}</p><p class="m">Страва лише полікує, бонус пропаде.</p>`,
      btns:[['З’їсти заради лікування','useConfirm',id],['Не їсти','dlgok']]});
    return null;
  }
  s.inv[id]--;
  healHero(use.hp);
  if(use.fx)fxAdd(use.fx);
  if(use.regen)(s.h.buf||(s.h.buf={})).regen=use.regen;
  dirty=1;
  return use;
}
function useConfirm(id){
  if(s.cb||s.dlg[0]?.btns?.[0]?.[1]!=='useConfirm'||s.dlg[0].btns[0][2]!==id)return;
  s.dlg.shift();useHealingItem(id,true);
}
function foodEffectsText(it,id){
  if(it.use==='will')return '+1 воля';
  const out=[];
  if(it.v)out.push(`${it.v} HP одразу`);
  if(it.regen)out.push(`До ${it.regen[0]} HP за ${it.regen[1]} с поза боєм`);
  if(it.warm)out.push(`Зігрівання на ${it.warm} хв поза боєм`);
  const fx=it.fx?{p:1,...it.fx}:it.full?{id:'ap1',p:1,left:it.full,w:id?FOOD_FX_W[foodBase(id)]||2:0}:null;
  if(fx){const F=FOOD_FX[fx.id];out.push(`${F.n}: ${fxDesc(fx.id,fx.p)} · ${fx.left} ${fxUnit(F.on,fx.left)}${fx.w?` · ситість ${fx.w}`:''}`)}
  return out.join(' · ');
}
function healingStatus(){
  const r=activeRegen(),ap=foodFx().ap1;
  const regen=r?`Відновлення · до ${fr(r.left*r.rate)} HP за ${Math.ceil(r.left)} с${s.cb?' · пауза в бою':''}`:'';
  return [regen,!s.cb&&ap?.left>0?`Бадьорість · +1 ОД на початку бою · ${ap.left} ${fxUnit("fight",ap.left)}`:''].filter(Boolean).join(' · ');
}

function mealCost(){
  const missing=Math.max(0,maxHP()-s.h.hp);
  const fish=Math.min(Math.floor(s.r.fish),Math.ceil(missing/FOODHP.fish));
  const prov=Math.min(Math.floor(s.r.prov),Math.ceil(Math.max(0,missing-fish*FOODHP.fish)/FOODHP.prov));
  return {...(fish?{fish}:{}),...(prov?{prov}:{})};
}
function mealLabel(){
  const cost=mealCost();
  return [cost.fish?`риба ×${cost.fish}`:'',cost.prov?`провізія ×${cost.prov}`:''].filter(Boolean).join(', ');
}
function rawFoodButtons(){
  let out='';
  if(s.seen.fish)out+=btn(`З’їсти рибу (+${FOODHP.fish})`,'eat','',{ok:()=>s.r.fish>=1&&s.h.hp<maxHP()});
  if(s.seen.prov)out+=btn(`З’їсти провізію (+${FOODHP.prov})`,'eatp','',{ok:()=>s.r.prov>=1&&s.h.hp<maxHP()});
  if(s.seen.fish||s.seen.prov)out+=btn(`Поїсти досхочу${V(()=>mealLabel()?' · '+mealLabel():'')}`,'eatfull','',{ok:()=>!!mealLabel()});
  return out;
}
function eatOne(k){
  if(s.cb||s.r[k]<1||s.h.hp>=maxHP())return;
  s.r[k]--;healHero(FOODHP[k]);dirty=1;
}
function eatFull(){
  if(s.cb)return;
  const cost=mealCost();
  if(!Object.keys(cost).length)return;
  pay(cost);
  const hp=healHero((cost.fish||0)*FOODHP.fish+(cost.prov||0)*FOODHP.prov);
  say(`Ти їси (${costTxt(cost)}). Відновлено ${fr(hp)} здоров’я.`,'info');
}
