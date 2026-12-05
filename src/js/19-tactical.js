/* Спільні ресурси бою й одноразові сюжетні нагороди. */
const FOCUS_COSTS=[0,25,50,75,100];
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
const focusValue=who=>clamp(Math.trunc(Number(who.focus)||0),0,100);
function focusAdd(who,delta){
  if(focusOpen())who.focus=clamp(focusValue(who)+delta,0,100);
}
function stunUnit(u){
  if(!u.stun)focusAdd(u,-50);
  u.stun=1;
}
const focusMode=c=>focusOpen()?(c.focusSpend||0):0;
const focusEnough=c=>focusMode(c)<=focusValue(c);
const focusChance=(base,spend,cap)=>spend===100?100:clamp(base+0.3*spend,5,cap);
function attackRoll(who,ch,spend){
  focusAdd(who,-spend);
  if(Math.random()*100<ch)return true;
  focusAdd(who,15);
  return false;
}
const enemyFocusSpend=u=>focusOpen()?Math.floor(focusValue(u)/25)*25:0;
const validTarget=u=>!!u&&u.hp>0&&!u.hid&&!EN[u.t].ally&&!EN[u.t].struct;
const meleeCost=(heavy,free)=>free?0:heavy?heavyAP():s.eq.weapon==='knife'&&wmLv('knife')>=3&&!s.cb.kfree?0:wAP();
const WILL_ACTIONS={
  strike:{name:'Вольовий удар',desc:'Ближній удар зі зброєю · урон ×1,8.',ready:willOpen},
  breath:{name:'Другий подих',desc:'Відновлює 25% максимального здоров’я.',ready:()=>willOpen()&&s.f.willBrothCooked},
  absolute:{name:'Абсолютна концентрація',desc:'Доводить фокус до 100.',ready:()=>willOpen()&&s.f.rats}
};
function willWhy(id,u){
  const c=s.cb;
  if(!WILL_ACTIONS[id]?.ready?.()||!c||c.over)return 'Дія ще недоступна.';
  if(!willNow())return 'Не вистачає волі.';
  if(id==='breath'&&s.h.hp>=maxHP())return 'Здоров’я повне.';
  if(id==='absolute'&&focusValue(c)===100)return 'Фокус повний.';
  if(id==='strike'){
    if(!s.eq.weapon)return 'Спершу візьми зброю ближнього бою.';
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
  if(id==='strike')heroMelee(u,false,true,1.8);
  if(id==='breath'){
    const hp=Math.min(maxHP()-s.h.hp,Math.round(maxHP()*.25));
    s.h.hp+=hp;
    cbLog(`Другий подих: +${fr(hp)} здоров’я.`);
    fxP({t:'txt',x:c.hx,y:c.hy,v:'+'+fr(hp),k:'heal'},120);
  }
  if(id==='absolute'){c.focus=100;cbLog('Абсолютна концентрація: фокус 100.')}
}
