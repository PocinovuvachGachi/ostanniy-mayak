/* Тихий жар (P4.6.4d): освоєний спосіб гарантованої смачної якості.
   Хранитель — великий казан, Зиновій — малий (замовлення). Казани працюють незалежно.
   Стан: s.quiet = {soup:1, ash:1} — освоєні страви; s.quietPot = {id, until} — великий казан;
   s.c.quietSoup — скільки смачних юшок приготовано тихим жаром після уроку (відкриває другий урок). */
const QUIET_DISHES=['soup','ash','broth'], QUIET_SECONDS=45, QUIET_LESSON_SECONDS=6;
const quietKnown=id=>!!(s.quiet||{})[id];
const quietDish=id=>QUIET_DISHES.includes(id)?DISH.find(d=>d.id===id):undefined;
// Урок відкривається по черзі: юшка після облаштування, риба в золі — після першої самостійної смачної юшки.
function quietLessonOpen(id){
  if(!quietDish(id)||quietKnown(id)||!s.f.kitchenEquipped||!rcpKnown(id)||!zinoviiPresent())return false;
  return id==='soup'||quietKnown('soup')&&(s.c.quietSoup||0)>=1;
}
function quietPlanTick(){
  s.f.quietOffer=s.f.quietOffer||{};
  for(const id of QUIET_DISHES){
    if(s.f.quietOffer[id]||!quietLessonOpen(id)||!kitchenProjectHere()||!novCan())continue;
    s.f.quietOffer[id]=1;novMark('quiet:'+id);dirty=1;return;
  }
}
const quietLessonReady=id=>!!s.f.quietOffer?.[id]&&quietLessonOpen(id);
const quietHere=()=>atFishKitchen()&&localCanAct()&&!s.dlg.length&&!s.cb&&!MG;

function quietLesson(id){
  const D=quietDish(id);
  if(!D||!quietLessonReady(id)||!quietHere()||s.quietPot||!dishOk(D))return;
  pay(D.c);s.quietLesson=id;save();
  if(!mgOk()){quietLessonEnd(id,false);return}
  mgQuiet(id);
}
function quietRefund(D){for(const k in D.c)s.r[k]+=D.c[k];dirty=1}
function quietLessonEnd(id,skip){
  const D=quietDish(id);
  if(s.quietLesson!==id||!D)return;
  s.quietLesson='';
  if(skip){quietRefund(D);say('Ти знімаєш казан із жару. Інгредієнти ще згодяться.','info');save();return}
  s.quiet=s.quiet||{};s.quiet[id]=1;novUse('quiet:'+id);
  giveI(id+'_t',1);s.c.cook=(s.c.cook||0)+1;
  dlg({k:'find',title:'Тихий жар',img:{t:'icon',id:id+'_t'},
    body:`<p>${P('Зиновій')} киває на казан. ${Q({soup:'Чуєш? Ледь парує, а не кипить. Так юшка набирає смак.',ash:'Жарини вже не тріщать. Тепер риба дійде сама, не підгорить.',broth:'Бульйон не жени. Хай томиться, доки кістки віддадуть усе.'}[id])}</p>`,
    gains:[`Відкрилося: тихий жар — ${IT[id].n.toLowerCase()} ${ih(`На великому казані: смачна порція за ${QUIET_SECONDS} с, без міні-гри і без випадковості.${KITCHEN_ORDER_RECIPES.includes(id)?' Зиновій теж може готувати її на замовлення.':''} Ситість +1.`)}`,`${IT[id+'_t'].n} ×1`]});
  save();
}
/* Вправа: спокійний казан без поривів і без ліміту часу. Треба сукупно втримати жар у смузі. */
function mgQuiet(id){let heat=.35,inz=0,hint=0;const lo=.55,hi=.8;
  mgStart({title:'Тихий жар: '+IT[id].n,hint:'Зиновій поруч. Підкидай тріски (натискай), щоб страва ледь парувала — у світлій смузі. Не поспішай: часу досить.',
    field:`<div class="mgcook"><div class="mgcp"><i class="b1"></i><i class="b2"></i><i class="b3"></i></div><div class="mgct"><i class="z" style="bottom:${lo*100}%;height:${(hi-lo)*100}%"></i><i class="n"></i></div></div>`,
    init(){MG.st.textContent='тихо: 0 с'},
    tick(dt){heat=Math.max(0,heat-dt*.06);const inBand=heat>=lo&&heat<=hi;if(inBand)inz+=dt;hint-=dt;
      if(!inBand&&hint<=0){hint=3;mgMsg(heat>hi?'Зиновій: «Тихіше. Нехай лише парує.»':'Зиновій: «Підкинь тріску, жар стихає.»','')}
      const f=MG.f;f.querySelector('.mgct .n').style.bottom=(heat*100)+'%';f.querySelector('.mgcp').style.setProperty('--h',heat.toFixed(2));
      MG.st.textContent=`тихо: ${Math.min(QUIET_LESSON_SECONDS,Math.floor(inz))} с з ${QUIET_LESSON_SECONDS}`;
      if(inz>=QUIET_LESSON_SECONDS){mgMsg('Готово. Саме так.','ok');mgEnd(3)}},
    down(){heat=Math.min(1,heat+.12)},
    end:(res,skip)=>quietLessonEnd(id,!!skip)})}

function loadQuiet(){
  // Урок перервало перезавантаження: сировину повертаємо, знання не дається.
  if(s.quietLesson){const D=quietDish(s.quietLesson);s.quietLesson='';if(D)quietRefund(D)}
  if(s.quiet&&typeof s.quiet==='object')for(const k of Object.keys(s.quiet))if(!quietDish(k))delete s.quiet[k];
  const p=s.quietPot;
  if(p&&!(quietDish(p.id)&&Number.isFinite(p.until)&&p.until>0))s.quietPot=null;
}
// Великий казан хранителя. Сировина — за правилами ручних дій, без резерву; скасування повертає все.
const quietPotBusy=()=>!!s.quietPot;
function quietCook(id){
  const D=quietDish(id);
  if(!D||!quietKnown(id)||!quietHere()||s.quietPot||!dishOk(D))return;
  pay(D.c);s.quietPot={id,until:Date.now()+QUIET_SECONDS*1000};
  say(`${IT[id].n}: казан на тихому жару.`,'build');
  dirty=1;save();
}
function quietCancel(){
  const p=s.quietPot,D=p&&quietDish(p.id);
  if(!D||!atFishKitchen()||s.cb)return;
  s.quietPot=null;quietRefund(D);
  say('Ти знімаєш казан із тихого жару. Інгредієнти цілі.','info');save();
}
// Готове одразу йде в торбу; у бою — після бою. Офлайн розпочата порція завершується рівно один раз.
function quietPotTick(){
  const p=s.quietPot;
  if(!p||Date.now()<p.until||s.cb)return false;
  s.quietPot=null;
  giveI(p.id+'_t',1);s.c.cook=(s.c.cook||0)+1;
  if(p.id==='soup')s.c.quietSoup=(s.c.quietSoup||0)+1;
  say(`${IT[p.id+'_t'].n} — готово, у торбі.`,'build');
  dirty=1;save();
  return true;
}
function quietPotStatus(){
  const p=s.quietPot;
  return p?`${IT[p.id].n} на тихому жару · ${V(()=>Math.max(0,Math.ceil((p.until-Date.now())/1000)))} с`:'';
}
function quietPotHTML(){
  const L=QUIET_DISHES.map(quietDish).filter(D=>D&&quietKnown(D.id));
  if(!L.length&&!s.quietPot)return '';
  if(s.quietPot)return `<div class="quiet-pot"><p role="status"><b>Тихий жар.</b> ${quietPotStatus()}</p><p class="m">Поки страва томиться, великий казан зайнятий. Готове одразу ляже в торбу.</p><div class="act">${btn('Зняти з жару','quietCancel')}</div></div>`;
  return `<div class="quiet-pot"><b>Тихий жар</b><div class="rlist">${L.map(D=>`<div class="row"><span><b>${IT[D.id+'_t'].n}</b><br><span class="m">${foodEffectsText(IT[D.id+'_t'],D.id+'_t')} · ${QUIET_SECONDS} с, без міні-гри</span></span><span class="ccs">${costTxt(D.c)}</span>${btn('На тихий жар','quietCook',D.id,{ok:()=>quietHere()&&!s.quietPot&&dishOk(D)})}</div>`).join('')}</div></div>`;
}
function quietLessonControls(){
  if(!atFishKitchen())return '';
  return QUIET_DISHES.filter(quietLessonReady).map(id=>btn('Тихий жар: '+IT[id].n.toLowerCase(),'quietLesson',id,{ok:()=>quietHere()&&!s.quietPot&&dishOk(quietDish(id))})).join('');
}
