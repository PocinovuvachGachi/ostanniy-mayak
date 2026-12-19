/* Фрагмент симулятора pace. Тільки дії, штатний час, діалоги й save/load. */
const secretMarks={},secretFiles={},secretFailures=[],secretOrder=[];
let secretRaw='',secretStage=0;
localStorage.setItem=(_,v)=>{secretRaw=v};
localStorage.getItem=()=>secretRaw;
const SCheck=(ok,msg)=>{if(!ok)secretFailures.push(msg)};
// Порядок подій окремо від часу: дві події можуть потрапити в ту саму десяту хвилини.
const sm=k=>{if(!(k in secretMarks)){secretMarks[k]=+mins();secretOrder.push(k)}};
const ss=k=>{sm(k);save();secretFiles[k]=secretRaw};
const SA=(a,i)=>{A(a,i,1);dialogs()};
const Z=(z,k)=>SA('zoneAct',z+':'+k);
// Діалог новизни (наприклад, новий рецепт) може перекинути до майстерні — тоді вкладку обираємо ще раз.
const VT=t=>{if(s.at)SA('leave');for(let k=0;k<4;k++){SA('tab',t);if(t==='tower')SA('tt','cut');if(s.tab===t||SUBT[t]&&s.tab==='tower')break}};
const VE=z=>SA('zoneEnter',z);
// Сторонній діалог (нове креслення тощо) може перевести вкладку між відкриттям і читанням — тоді повторити ті самі кроки.
const VR=id=>{for(let k=0;k<3&&!s.oddRead[id];k++){VT('journal');SA('artOpen',id);SA('artRead',id)}};
const SL=(x,y)=>{if(!xlActive())SA('xlTool','light');xlMove(x,y)};
const SSay=(who,id)=>{VT('home');SAQ(who,id)};
function SAQ(who,id){
  if(who==='zinovii'){A('zinoviiTalk','',1);A('zinoviiAsk',id,1)}
  else{A('nhTalk',who,1);A('nhAsk',who+':'+id,1)}
  while(s.dlg.length)A('dlgok','',1);
}
function stide(low){
  let n=0;
  // Діалог «Нові рецепти»/«Таланти» може перевести на іншу вкладку — повертаємося туди, де чекали воду.
  const tab0=s.tab,zone0=s.localZone;
  while((low?!tideLow():tideStage()!=='high')&&n++<100){wait(12);dialogs();if(s.tab!==tab0){VT(tab0);if(zone0&&s.localZone!==zone0)VE(zone0)}}
  SCheck(low?tideLow():tideStage()==='high','вікно води');
}
function locks(){
  VT('tower');VE('hall');
  for(const id of ['plate','plateTest','plateLift','seam','panelOpen','keyIn'])Z('hall',id);
  SA('klCheck');ss('lock');
  const queue=[[klRings(hallP()),[]]],seen=new Set();
  while(queue.length){
    const [state,route]=queue.shift(),key=state.join('');
    if(seen.has(key))continue;seen.add(key);
    if(klSolved(state)){for(const i of route)SA('klTurn',i+':cw');break}
    for(let i=0;i<3;i++)queue.push([klStep(state,i,1),[...route,i]]);
  }
  SA('klCheck');VE('keeper');VE('kstudy');dialogs();
  for(const id of ['shelf','shelfLow','desk','cabinet','map','device'])Z('kstudy',id);
  SL(198,108);Z('kstudy','plate');ss('study');
  for(const id of ['kreg','kobs','kdiary','kdraw'])VR(id);
  SCheck(hallP().open&&s.localProgress.kstudy?.plate&&['kreg','kobs','kdiary','kdraw'].every(smallRead),'замок, кабінет і документи');
}
function grotRoute(){
  VT('shore');if(s.bite)SA('fishRelease');stide(true);VT('shore');if(!s.c.pool){while(onCd('pool'))wait(2);SA('pool')}SA('grotSeam');SA('grotLook');VE('grotto');
  for(const id of ['ledge','pool','chalk','mark','algae','shelf','down','stones'])Z('grotto',id);
  SL(240,107);Z('grotto','crystal');SL(217,51);Z('grotto','insc');
  stide(true);if(localCurrent()!=='grotto'){VT('shore');VE('grotto')}
  SL(217,51);Z('grotto','insc');
  SL(142,118);Z('grotto','cast');ss('grot-catch');Z('grotto','catch');
  stide(false);if(localCurrent()!=='grotto'){VT('shore');VE('grotto')}
  SCheck(!grotP().down&&localCurrent()==='grotto','приплив повернув на виступ');
  SA('xlTool','hands');Z('grotto','cast');Z('grotto','catch');
  SCheck(grotInscSeen()&&oddKnown('gshell')&&has('gcrystal')&&s.f.silverfinCaught&&s.f.shadowfishCaught,'грот, обидві риби і знахідки');
}
function smallRoute(){
  VT('tower');VE('hall');Z('hall','wallClue');SL(288,44);Z('hall','wallScratch');Z('hall','wallLetter');
  ss('unread');VR('wallLetter');SSay('zinovii','small-shadow');SA('smallYard','shadowStone');VR('shadowNote');
  VT('home');SA('smallYard','oldTree');SSay('zinovii','small-tree');SA('smallYard','treeBox');
  VR('treeVoyage');VR('treeReturn');VT('home');SA('smallYard','treeSign');
  VT('shore');stide(true);SA('smallShore','swallowBoard');
  for(const id of (SECRETS==='late'?['crate','ring']:['ring','crate'])){
    SA('manualPoint',id);SA('xlTool','hook');SA('manualPoint',id);ss('hook-'+id);SA('manualPull',id);
    if(manualHookActive())SA('xlTool','hands');
  }
  stide(false);SA('smallShore','smallChest');SSay('zinovii','small-swallow');VT('shore');stide(true);
  SA('smallShore','swallowCargo');VR('swallowPlan');
  VT('shore');stide(true);VE('shoreNiche');Z('shoreNiche','glow');SL(192,77);Z('shoreNiche','blueAlgae');
  SSay('horpyna','blueLights');
  SCheck(s.odd.wallLetter&&s.odd.shadowNote&&s.odd.oldSounding&&s.odd.swallowPlan&&s.f.treeSign&&s.f.blueHint&&blueMatch(),'шість малих секретів');
}
function collections(){
  VT('shore');
  for(let n=0;n<1500&&(!oddKnown('medallion')||!Object.keys(SHELL_OBSERVATIONS).every(oddKnown));n++){
    if(!atShore())VT('shore');
    if(s.bite)SA('fishRelease');
    if(medGlintVisible())SA('medGlintLook');
    if(!oddKnown('medallion'))SA('fishing');
    if(!Object.keys(SHELL_OBSERVATIONS).every(oddKnown)){
      stide(true);SA('pool');
      if(!poolFindReady())stide(false);
    }
    wait(4);dialogs();
  }
  SCheck(s.medallionCasts===30&&oddKnown('medallion'),'30 придатних закидань і відблиск');
  VT('work');SA('medBench');
  for(const side of MED_SIDES){
    for(let i=0;i<4;i++)SA('medClean');
    ss('clean-'+side);SA('medInspect');if(side==='face')SA('medFlip');
  }
  VT('journal');SA('jt','shelf');
  for(const item of (SECRETS==='late'?['ear','pearl','spiral']:['spiral','pearl','ear'])){SA('artOpen',item);SA('shellInspect',item)}
  SAQShell();
  SCheck(shellsStudied()&&s.f.shellShoal&&s.f.shellbackWon&&oddKnown('largeShell'),'набір, огляди, відступ і перемога на мілині');
  SCheck(setDone('shells')&&medStudyMatch()&&medGrotMatch(),'набір і зіставлення трьох знаків');
}
function SAQShell(){
  SSay('horpyna','shells');VT('shore');stide(true);SA('shellPassLook');VE('shellShoal');Z('shellShoal','lair');
  A('zoneAct','shellShoal:fight',1);ss('fight');
  const before=JSON.stringify([s.r,s.inv,s.h.xp,s.h.lvl]);act('c_flee');
  SCheck(!s.cb&&localCurrent()==='shellShoal'&&before===JSON.stringify([s.r,s.inv,s.h.xp,s.h.lvl]),'відступ без втрат');
  A('zoneAct','shellShoal:fight',1);if(s.cb)fight();dialogs();Z('shellShoal','trophy');Z('shellShoal','trophy');
}
function martinCollection(){
  VT('shore');
  for(let n=0;n<240&&!setDone('martin');n++){
    if(!atShore())VT('shore');
    const who=shfVisible();
    if(who&&SHF[who].npc)SA('shfgo',shfActionId(who));
    else if(who){heal();A('shfgo',shfActionId(who),1);if(s.cb)fight();dialogs()}
    SA('fishing');if(s.bite)SA('fishRelease');
    wait(20);dialogs();
  }
  SCheck(setDone('martin')&&s.mom.filter(m=>m.ref==='set:martin').length===1,'набір «Мартина» одноразовий');
}
function atmosphereAudit(){
  let interrupted=false;
  VT('shore');
  for(let n=0;n<2400&&!ATMOS_IDS.every(atmosphereSeen);n++){
    if(!atShore())VT('shore');
    const e=atmosphereVisible();
    if(e&&!atmosphereSeen(e.id)){
      if(!interrupted&&(e.id==='hermit'||e.id==='trails')){
        const id=atmosphereActionId(e);ss('atmos-before');VT('home');VT('shore');SA('atmosObserve',id);
        SCheck(!atmosphereSeen(e.id),'перехід скасовує явище без автоматичного огляду');interrupted=true;
      }else {SA('atmosObserve',atmosphereActionId(e));sm('atmos-'+e.id)}
    }
    if(atmosphereSeen('waves'))sm('atmos-waves');
    if(!onCd('gather'))SA('gather');
    wait(15);dialogs();
  }
  if(atmosphereSeen('waves'))sm('atmos-waves');
  ss('atmos-after');
  SCheck(ATMOS_IDS.every(atmosphereSeen),'п’ять явищ з’явилися за чинними умовами');
}
function navigatorAudit(){
  VT('shore');VE('deck');VE('hold');
  Z('hold','navDoor');
  for(const i of ['barrels','ribs'])Z('hold',i);
  VR('logpage');
  navigatorRoute();
  SCheck(s.inv.sextant===1&&oddKnown('navnote'),'штурманський відсік і секстант');
}
function secretRouteStep(){
  if(SECRETS==='skip'||secretStage===2)return false;
  if(!secretStage&&s.f.horpyna&&s.f.hook&&holdOwnedLight()&&(SECRETS!=='late'||s.f.reunion&&nhStage()===4)){
    secretStage=1;sm('entry');
    SSay('zinovii','martin');
    VT('shore');stide(true);for(const id of Object.keys(RUNE))SA('rune',id);
    if(SECRETS==='late')grotRoute();locks();if(SECRETS!=='late')grotRoute();
    smallRoute();collections();ss('explored');return true;
  }
  if(secretStage===1&&has('storm')){
    navigatorAudit();ss('navigator');martinCollection();atmosphereAudit();secretStage=2;return true;
  }
  return false;
}
function secretRouteFinished(){return SECRETS==='skip'?s.chs.length>=10&&s.f.won:secretStage===2}
function secretReport(){
  if(SECRETS==='skip'){
    SCheck(s.f.reunion&&s.f.won&&s.chs.length>=10,'основний сюжет без секретів');
    SCheck(!s.f.cache&&!s.f.grotto&&!s.f.shellShoal&&!s.odd.medallion&&!s.odd.wallLetter&&!navDoorOpen(),'побічні гілки не відкрито');
  }else SCheck(secretStage===2,'наскрізний маршрут і штормовий ліхтар');
  console.log('AUDIT '+JSON.stringify({mode:SECRETS,minutes:+mins(),marks:secretMarks,order:secretOrder,failures:secretFailures,chs:s.chs.length,won:!!s.f.won,reunion:!!s.f.reunion,stage:nhStage(),casts:s.medallionCasts,odd:Object.keys(s.odd)}));
  if(SAVES)for(const [id,data] of Object.entries(secretFiles))console.log('AUDITSAVE '+id+' '+data);
}
