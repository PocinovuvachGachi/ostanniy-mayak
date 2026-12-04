require('../harness.js')(String.raw`
(()=>{
let fails=0,raw;
const A=(ok,msg)=>{if(!ok){fails++;console.log('FAIL',msg)}};
localStorage.setItem=(_,v)=>{raw=v};localStorage.getItem=()=>raw;
const active=()=>s.atmosphere.active;
const timer=id=>s.atmosphere.timers[id];
const phase=(sea='low',day='y')=>{s.dbgTide=sea;s.dbgPh=day};
const base=()=>{
  s=fresh();raw=null;popB='';s.tab='shore';s.tabs.shore=1;s.lastAct=Date.now();s.f.looked=1;
  s.floors.gallery=1;s.tabs.hero=1;s.f.siege1=1;s.threat=46;
  phase();atmosphereSkipTick=false;document.hidden=false;
};
const ready=id=>{
  for(const k of ATMOS_IDS)s.atmosphere.timers[k]=atmosphereRoll(k);
  timer(id).remaining=0;
};
const observed=()=>topicFacts(ATMOS_TOPIC).map(f=>f.id);
const waitTick=()=>{s.lastAct=Date.now();atmosphereTick(.25)};
const economy=()=>JSON.stringify([s.r,s.inv,s.odd,s.h,s.rs,s.c,s.pages,s.mom,s.f.tracks,s.tracksT,s.shf,s.medallion]);
const limits={bell:[25,45,90,180],waves:[15,30,45,90],silhouette:[40,60,120,240],hermit:[20,40,60,120],trails:[30,60,90,180]};
const random=Math.random;
for(const id of ATMOS_IDS)for(const studied of [false,true]){
  const [lo,hi]=limits[id].slice(studied?2:0).map(v=>v*60);
  Math.random=()=>0;
  A(atmosphereRoll(id,studied).interval===lo,id+' нижня межа '+studied);
  Math.random=()=>.999999999;
  A(atmosphereRoll(id,studied).interval===hi,id+' верхня межа '+studied);
}
Math.random=random;

base();s.tabs.shore=0;atmosphereTick(.25);
A(!Object.keys(s.atmosphere.timers).length,'без берега годинники не запускаються');
s.tabs.shore=1;s.tab='home';atmosphereTick(.25);
const time=timer('bell');
A(time.remaining===time.interval-.25&&!active(),'активний час у дворі, без появи поза берегом');
const stamp=JSON.stringify(s.atmosphere);
for(const dt of [37,7200,0,-1,Infinity])atmosphereTick(dt);
document.hidden=true;atmosphereTick(.25);document.hidden=false;
atmosphereSkipTick=true;atmosphereTick(.25);
s.lastAct=Date.now()-120010;atmosphereTick(.25);
A(JSON.stringify(s.atmosphere)===stamp,'стрибки, фон і відсутність гравця не витрачають час');
save();__adv(18000000);load();
A(JSON.stringify(s.atmosphere)===stamp,'офлайн-виробництво не додає часу до явищ');
s.lastAct=Date.now();s.tab='shore';atmosphereTick(.25);
A(timer('bell').remaining===time.remaining-.25,'після повернення ще лише чверть секунди');

for(const id of ATMOS_IDS){
  base();ready(id);
  if(id==='bell')s.threat=0;
  if(id==='silhouette')s.threat=86;
  if(id==='hermit'||id==='trails')phase('high');
  atmosphereTick(.25);
  A(!active()&&timer(id).remaining===0,id+' зберігає готовність за браку умов');
  save();load();
  A(timer(id).remaining===0&&!active(),id+' готовність пережила reload');
  const before=economy();
  s.threat=45;
  phase('low',id==='waves'?'n':'y');waitTick();
  A(active()?.id===id,id+' з’являється в придатній сцені без другого жереба');
  A(atmosphereSeen(id)===(id==='waves')&&!observed().length,id+' поява не видає спостереження');
  const key=atmosphereActionId(active());
  act('atmosObserve',id+':0');
  A(!active().observed,id+' стара дія відхилена');
  if(id==='waves'){
    act('atmosObserve',key);
    A(!active().observed&&!observed().length&&!atmosphereCaption(),'хвилі без дії й нової нотатки');
    localState('grotto').algae=1;
    A(atmosphereCaption().includes('оглянутих водоростей'),'відомі водорості пояснюють декор');
  }else{
    const duration=active().remaining;
    save();load();A(active().remaining===duration&&!active().observed,id+' явище збережене до огляду');
    act('atmosObserve',key);
    const after=JSON.stringify(s.atmosphere);
    const expected=id==='hermit'?[]:['atmos.'+id];
    A(JSON.stringify(observed())===JSON.stringify(expected),id+' рівно одна відповідна нотатка');
    A(atmosphereSeen(id)&&active().observed&&timer(id).remaining===timer(id).interval,id+' огляд переводить на рідший інтервал');
    if(id==='hermit')A(active().retreat===4,'рак ховається в мушлю');
    const log=s.log.length;act('atmosObserve',key);
    A(s.log.length===log&&JSON.stringify(s.atmosphere)===after,id+' повторний клік не повторює факт чи жереб');
    save();load();A(JSON.stringify(s.atmosphere)===after,id+' огляд і вибраний інтервал пережили reload');
    if(id==='hermit'){for(let i=0;i<16;i++)waitTick();A(!active().retreat&&active().observed,'рак продовжив рух у тому самому явищі')}
  }
  A(economy()===before,id+' без матеріальних, сюжетних або літописних наслідків');
  A(timer(id).interval>=limits[id][2]*60,id+' застосовано погоджену нижню межу після дослідження');
  active().remaining=.25;waitTick();
  A(!active(),id+' поява закінчилася');
}

base();
for(const id of ATMOS_IDS)s.atmosphere.timers[id]={...atmosphereRoll(id),remaining:0};
waitTick();
A(active()?.id==='bell'&&timer('silhouette').remaining===0,'один слот і відкладена готовність другого явища');
const bell=atmosphereActionId(active());s.tab='home';act('atmosObserve',bell);waitTick();
A(!active()&&!observed().length,'перехід без факту і без спавну у дворі');
s.tab='shore';waitTick();
A(active()?.id==='silhouette'&&timer('hermit').remaining===0,'на березі наступне придатне явище');
const shadow=atmosphereActionId(active());s.threat=90;act('atmosObserve',shadow);
A(!atmosphereSeen('silhouette'),'видимість моря перевірено при дії');
waitTick();
A(active()?.id==='hermit'&&!atmosphereSeen('hermit'),'активність скидається за зникнення умов');
phase('high');act('atmosObserve',atmosphereActionId(active()));waitTick();
A(!active()&&timer('trails').remaining===0,'приплив відхиляє дію, готові сліди не згоріли');

base();ready('trails');waitTick();const missed=atmosphereActionId(active());
s.cb={};act('atmosObserve',missed);s.cb=null;
A(!observed().length,'бій блокує спостереження');
active().remaining=.25;waitTick();
A(!active()&&timer('trails').interval<=3600&&!atmosphereSeen('trails'),'пропущене явище має короткий інтервал');
timer('trails').remaining=.25;waitTick();act('atmosObserve',missed);
A(!observed().length&&active()?.id==='trails','пропущене явище повторюється, попередня дія застаріла');

base();ready('bell');waitTick();act('atmosObserve',atmosphereActionId(active()));
atmosphereStart('silhouette');act('atmosObserve',atmosphereActionId(active()));
atmosphereStart('hermit');act('atmosObserve',atmosphereActionId(active()));
s.tab='home';
act('zinoviiTalk');act('nhTalk','horpyna');
A(!s.dlg.length,'спостереження не роблять відсутніх NPC доступними');
s.f.zinovii=1;s.f.horpyna=1;
act('zinoviiTalk');act('zinoviiAsk','atmos-silhouette');
A(s.dlg[0]?.body.includes('Може, кит')&&s.dlg[0].body.includes('не присягався'),'Зиновій висловив припущення');
while(s.dlg.length)act('dlgok');
act('nhTalk','horpyna');act('nhAsk','horpyna:atmos-bell');
A(s.dlg[0]?.body.includes('чула такий дзвін раніше'),'Горпина почула тему лише після спостереження');
while(s.dlg.length)act('dlgok');
act('nhTalk','petryk');act('nhAsk','petryk:atmos-hermit');
A(s.dlg[0]?.body.includes('порожня'),'Петрик коментує звичайною розмовою');
A(!observed().includes('atmos.hermit')&&observed().length===2,'теми не дописують матеріали чи спойлери');

base();s.shf='tracks';s.f.rats=1;s.ratsT=0;ready('trails');waitTick();act('atmosObserve',atmosphereActionId(active()));
A(s.shf==='tracks'&&!s.f.tracks&&!s.tracksT&&s.h.xp===0,'атмосферні відбитки незалежні від SHF.tracks та утопленика');
s.f.hook=1;act('manualPoint','ring');act('xlTool','hook');act('manualPoint','ring');act('manualPull','ring');
A(s.f.smallChest&&atmosphereSeen('trails'),'ручний багор і P4.7.8 поруч із явищем');
s.f.rod=1;s.f.tideSeen=1;s.medallionCasts=30;
A(s.medallionCasts===30&&!oddKnown('medallion')&&medGlintVisible(),'резервний відблиск P4.7.7 збережено');

console.log('fails '+fails);
})();
`);
