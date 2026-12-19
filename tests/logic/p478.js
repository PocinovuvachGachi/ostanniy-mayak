require('../harness.js')(String.raw`
(()=>{
let fails=0,raw;
const A=(ok,msg)=>{if(!ok){fails++;console.log('FAIL',msg)}};
localStorage.setItem=(_,v)=>{raw=v};localStorage.getItem=()=>raw;
const reload=()=>{save();load()};
const drain=()=>{while(s.dlg.length)act('dlgok')};
const clock=hour=>{
  s.dbgPh='';const date=new Date(),next=new Date(date);
  next.setHours(hour,0,0,0);__adv(next.getTime()-date.getTime());
};
const base=()=>{
  s=fresh();popB='';jnReset();toolsSanitize();
  Object.assign(s.tabs,{home:1,shore:1,tower:1,journal:1});s.tab='home';s.tt='cut';
  Object.assign(s.f,{looked:1,crab1:1,rod:1,wreck:1,tideSeen:1,barrel:1});
  s.b.hearth=1;s.floors.hall=1;s.dbgTide='low';clock(13);s.lastAct=Date.now();
};
const Z=(zone,id)=>act('zoneAct',zone+':'+id);
const read=id=>{s.tab='journal';s.localZone='';s.jt='documents';act('artRead',id)};
const zin=id=>{s.tab='home';s.localZone='';act('zinoviiTalk');act('zinoviiAsk','small-'+id);drain()};
const enoughBook=id=>s.mom.filter(m=>m.ref==='odd:'+id).length===1;

base();s.tab='tower';act('zoneEnter','hall');
A(localCurrent()==='hall'&&!s.f.cache&&!hallP().open,'нижня зала незалежна від сховку');
Z('hall','wallLetter');Z('hall','wallScratch');
A(!s.odd.wallLetter&&!hallP().wallScratch,'не дістає листа застарілою кнопкою');
Z('hall','wallClue');s.f.zinovii=1;
A(!toolOpen('light')&&RC.find(rc=>rc.id==='lamp').req()&&holdOilReady(),'той самий шлях каганця та олії');
giveI('lamp');act('zoneBack','hall');act('zoneEnter','hall');act('xlTool','light');xlMove(291,44);
A(xlKnown('hall','wallScratch')&&!hallP().wallScratch&&!s.odd.wallLetter,'ядро світла лише виявляє');
reload();A(toolActive()===''&&xlKnown('hall','wallScratch'),'після reload відоме виявлення, режим скинуто');
Z('hall','wallScratch');Z('hall','wallLetter');Z('hall','wallLetter');
A(s.odd.wallLetter&&!smallRead('wallLetter')&&enoughBook('wallLetter')&&!s.h.xpb,'один непрочитаний документ без XP');
A(!artDetailHTML('wallLetter','journal').includes(SMALL_DOCS.wallLetter.d),'архів приховує непрочитаний текст');
s.tab='home';s.localZone='';clock(7);act('smallYard','shadowStone');
A(!shadowVisible()&&!s.odd.shadowNote&&!smallZinTopics().some(t=>t.id==='small-shadow'),'обидва шляхи чекають читання');
read('wallLetter');s.tab='home';
A(shadowVisible()&&smallDawn(),'6–8 ранку дає доступ');
clock(19);A(dayPh()==='d'&&!shadowVisible()&&!smallDawn(),'смеркання не є світанком');
act('smallYard','shadowStone');A(!s.odd.shadowNote,'застаріла дія тіні заблокована');
clock(7);act('smallYard','shadowStone');drain();reload();
for(const hour of [2,7,13,19]){clock(hour);act('smallYard','shadowStone')}
A(s.r.coin===15&&s.inv.bandage===2&&enoughBook('shadowNote'),'монети, бинти й записка рівно раз');
for(const hour of [2,7,13,19]){
  base();s.odd.wallLetter=1;read('wallLetter');clock(hour);
  zin('shadow');A(!s.f.shadowHint,'Зиновій відсутній');
  s.f.zinovii=1;zin('shadow');reload();
  A(s.f.shadowHint&&shadowVisible()&&!s.odd.shadowNote,'порада у кожну фазу без автоматичної винагороди');
  act('smallYard','shadowStone');drain();A(s.r.coin===15&&s.inv.bandage===2,'один запасний шлях');
}

for(const first of ['ring','crate']){
  base();s.tab='shore';s.f.fordDone=1;s.f.schooner=1;s.f.ostap=1;s.floors.study=1;
  if(first==='crate')act('smallShore','swallowBoard');
  act('manualPull',first);act('manualPoint',first);
  A(!toolOpen('hook')&&!s.f[MANUAL_HOOK_TARGETS[first].done],'руки не дістають '+first);
  s.f.hook=1;s.f.hookUp=first==='crate'?1:0;manualHookUnlock();
  A(panelTools().includes('hook'),'обидві зачіпки відкривають багор першими');
  act('xlTool','hook');act('manualPoint',first);
  A(toolActive()==='hook'&&manualHookTarget===first,'ручний вибір цілі');
  reload();A(toolActive()===''&&!manualHookTarget&&manualTargetReady(first),'reload зберігає огляд, не режим');
  act('manualPull',first);A(!s.f[MANUAL_HOOK_TARGETS[first].done],'підтягування чекає явного вибору після reload');
  act('xlTool','hook');act('manualPoint',first);s.dbgTide='high';act('manualPull',first);
  A(!manualHookOn&&!s.f[MANUAL_HOOK_TARGETS[first].done],'приплив скасовує підготовлену дію');
  s.dbgTide='low';act('xlTool','hook');act('manualPoint',first);act('tab','home');act('tab','shore');
  A(!manualHookOn&&!manualHookTarget,'перехід вкладки скасовує режим та ціль');
  act('xlTool','hook');act('manualPoint',first);
  dlg({k:'story',title:'Пауза',body:''});act('dlgok');
  A(!manualHookOn&&!manualHookTarget,'діалог скидає ручний режим');
  act('xlTool','hook');act('manualPoint',first);act('manualPull',first);act('manualPull',first);reload();
  A(s.f[MANUAL_HOOK_TARGETS[first].done]&&!s.h.xpb,'підтягнуто рівно один раз, без XP');
  if(first==='ring'){
    s.dbgTide='high';act('smallShore','smallChest');drain();reload();act('smallShore','smallChest');
    A(s.odd.oldSounding&&enoughBook('oldSounding')&&!s.odd.oldhook,'лот доступний на сухому піску в приплив');
  }else{
    A(!s.f.swallowHint&&!s.odd.swallowPlan,'клеймо й тара без автоматичної підказки');
    zin('swallow');A(!s.f.swallowHint,'без Зиновія й після переходу етапів нічого не вигадується');
    s.f.zinovii=1;zin('swallow');s.tab='shore';s.dbgTide='high';act('smallShore','swallowCargo');
    A(!s.odd.swallowPlan,'на високій воді пошук не стартує');
    s.dbgTide='low';act('smallShore','swallowCargo');reload();s.dbgTide='high';act('smallShore','swallowCargo');
    A(s.odd.swallowPlan&&!smallRead('swallowPlan')&&enoughBook('swallowPlan')&&!s.h.xpb,'одне креслення й пізній огляд');
    A(!RC.some(rc=>rc.id==='swallowPlan'||rc.out==='oldSounding')&&!has('oldSounding'),'знахідки не стали рецептами й речами торби');
  }
  const wood=s.r.wood;s.cd.gather=0;act('gather');
  A(s.r.wood>wood,'звичайний збір працює без ручного режиму');
}

for(const first of ['shore','grotto']){
  base();s.tab='shore';s.f.horpyna=1;s.f.grotto=1;s.f.shellShoal=1;
  s.f.fordDone=1;s.odd.medallion=1;s.f.cache=1;
  giveI('lamp');clock(first==='shore'?13:22);
  if(first==='grotto'){
    act('zoneEnter','grotto');drain();
    Z('grotto','ledge');Z('grotto','pool');Z('grotto','algae');act('zoneBack','grotto');
    A(grotP().algae&&!blueMatch(),'сам огляд у гроті не дає збігу');
    s.dbgTide='high';
  }
  act('zoneEnter','shoreNiche');A(localCurrent()==='shoreNiche','ніч або денний відплив відкриває нішу');
  Z('shoreNiche','glow');act('xlTool','light');xlMove(190,77);
  A(blueContrast()&&!blueObserved(),'помітне ослаблення, огляд водоростей окремо');
  if(first==='grotto'){Z('shoreNiche','blueAlgae');A(!blueP().blueAlgae,'огляд водоростей лише в низьку воду')}
  act('xlTool','hands');s.dbgTide='low';Z('shoreNiche','blueAlgae');
  A(blueObserved()&&blueMatch()===(first==='grotto'),'основні факти й додатковий збіг');
  act('zoneBack','shoreNiche');s.tab='home';act('nhTalk','horpyna');act('nhAsk','horpyna:blueLights');drain();
  reload();A(s.f.blueHint&&blueObserved()&&!s.h.xpb,'пояснення Горпини без нагород і persist');
  if(first==='shore'){
    s.tab='shore';act('zoneEnter','grotto');drain();Z('grotto','ledge');Z('grotto','pool');Z('grotto','algae');
  }
  A(blueMatch()&&s.mom.filter(m=>m.ref==='note:blueLights').length===1,'обидва порядки дають один висновок');
  A(s.f.shellShoal&&s.odd.medallion&&s.f.cache&&!s.f.reunion,'мілина, медальйон, сховок і Мирон незалежні');
}

base();act('smallYard','oldTree');act('smallYard','treeBox');act('smallYard','treeSign');
A(s.f.oldTree&&!s.f.treeBox&&!s.f.treeSign,'дерево потребує підказки й прочитаних записок');
s.f.zinovii=1;zin('tree');reload();act('smallYard','treeBox');
A(s.odd.treeVoyage&&s.odd.treeReturn&&!treeRead()&&enoughBook('treeVoyage')&&enoughBook('treeReturn'),'два документи без автоматичного читання');
read('treeReturn');s.tab='home';act('smallYard','treeSign');A(!s.f.treeSign,'однієї прочитаної записки мало');
read('treeVoyage');s.tab='home';act('smallYard','treeSign');reload();act('smallYard','treeSign');act('smallYard','treeBox');
A(s.f.treeSign&&treeRead()&&enoughBook('treeVoyage')&&enoughBook('treeReturn')&&!s.h.xpb,'одна власна зарубка зберігається');
A(s.r.coin===0&&!s.inv.bandage&&!Object.keys(s.rs).length,'дерево без економічних чи сюжетних бонусів');

console.log('fails '+fails);
})();
`);
