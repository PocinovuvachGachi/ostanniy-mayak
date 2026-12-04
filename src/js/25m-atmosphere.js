/* P4.7.9. Берегові явища живуть лише в активному часі. Готовність не згорає
   через іншу сцену, погоду або зайнятий берег. */
const SHORE_ATMOS={
  bell:{minutes:[[25,45],[90,180]],duration:40,ok:()=>mlaV()>=.3,
    label:'Прислухатися до дзвону',caption:'З-за пасом Мли долинають три віддалені удари дзвона.',
    fact:'З моря крізь Млу долинули три удари дзвона. Джерела не видно.'},
  waves:{minutes:[[15,30],[45,90]],duration:24,ok:()=>dayPh()==='n'},
  silhouette:{minutes:[[40,60],[120,240]],duration:48,ok:()=>mlaV()<.7,
    label:'Придивитися до морського силуету',caption:'Далеко під гладінню поволі рухається темна спина.',
    fact:'Далеко від берега велика темна спина на мить виринула й зникла під водою.'},
  hermit:{minutes:[[20,40],[60,120]],duration:50,ok:()=>tideLow(),
    label:'Придивитися до рака-самітника',caption:'Між камінцями ворушиться ребриста мушля.'},
  trails:{minutes:[[30,60],[90,180]],duration:65,ok:()=>tideLow(),
    label:'Роздивитися відбитки біля каміння',caption:'На мокрому піску темніють відбитки від води до каміння.',
    fact:'На відпливі від води до каміння тягнулися широкі заглибини з косими рисками. На сліди птаха чи краба не схожі.'}
};
const ATMOS_IDS=Object.keys(SHORE_ATMOS);
const atmosphereReady=()=>!!s.tabs.shore&&atShore()&&localCanAct()&&!s.dlg.length;
const atmosphereSeen=id=>!!s.atmosphere.timers[id]?.studied;
const atmosphereBounds=(id,studied)=>SHORE_ATMOS[id].minutes[studied?1:0].map(n=>60*n);
let atmosphereSkipTick=false;
function atmosphereRoll(id,studied=false){
  const [lo,hi]=atmosphereBounds(id,studied);
  const interval=lo+Math.floor(Math.random()*(hi-lo+1));
  return {interval,remaining:interval,studied};
}
function atmosphereVisible(){
  const active=s.atmosphere.active;
  return active&&atmosphereReady()&&SHORE_ATMOS[active.id].ok()?active:null;
}
const shoreAtmosMist=()=>Math.min(1,mlaV()+(atmosphereVisible()?.id==='bell' ? .24 : 0));
function atmosphereSanitize(){
  const raw=s.atmosphere,timers={};
  for(const id of ATMOS_IDS){
    const t=raw?.timers?.[id];
    if(!t)continue;
    const studied=t.studied===true,[lo,hi]=atmosphereBounds(id,studied);
    if(!Number.isInteger(t.interval)||t.interval<lo||t.interval>hi||!Number.isFinite(t.remaining)){
      timers[id]=atmosphereRoll(id,studied);
    }else timers[id]={interval:t.interval,remaining:clamp(t.remaining,0,t.interval),studied};
  }
  let active=null;
  const a=raw?.active,kind=a&&own(SHORE_ATMOS,a.id)&&SHORE_ATMOS[a.id];
  const seq=Number.isSafeInteger(raw?.seq)&&raw.seq>0?raw.seq:0;
  if(kind&&timers[a.id]&&a.serial===seq&&seq&&a.remaining>0&&a.remaining<=kind.duration){
    active={id:a.id,serial:seq,remaining:a.remaining,observed:a.observed===true&&timers[a.id].studied,
      retreat:a.id==='hermit'&&Number.isFinite(a.retreat)?clamp(a.retreat,0,4):0};
  }
  s.atmosphere={timers,active,seq};
}
function atmosphereStart(id){
  const root=s.atmosphere,kind=SHORE_ATMOS[id];
  // Декоративне світіння рідшає від першої появи. Інші — після явної дії.
  root.timers[id]=atmosphereRoll(id,id==='waves'||atmosphereSeen(id));
  root.active={id,serial:++root.seq,remaining:kind.duration,observed:false,retreat:0};
  if(id==='bell')sfx('fogBell');
  dirty=1;save();
}
function atmosphereTick(dt){
  const root=s.atmosphere,wasHidden=atmosphereSkipTick;
  atmosphereSkipTick=false;
  if(root.active&&!atmosphereVisible()){root.active=null;dirty=1;save()}
  if(!s.tabs.shore||away()||wasHidden||!(dt>0&&dt<=1))return;
  for(const id of ATMOS_IDS){
    const timer=root.timers[id]||(root.timers[id]=atmosphereRoll(id));
    timer.remaining=Math.max(0,timer.remaining-dt);
  }
  const active=root.active;
  if(active){
    active.remaining=Math.max(0,active.remaining-dt);
    if(active.retreat>0){
      active.retreat=Math.max(0,active.retreat-dt);
      if(!active.retreat)dirty=1;
    }
    if(active.remaining>0)return;
    root.active=null;dirty=1;save();
  }
  if(!atmosphereReady())return;
  const ready=ATMOS_IDS.find(id=>!root.timers[id].remaining&&SHORE_ATMOS[id].ok());
  if(ready)atmosphereStart(ready);
}
const atmosphereActionId=a=>a.id+':'+a.serial;
function atmosphereObserve(key){
  const active=atmosphereVisible();
  if(!active||active.observed||!SHORE_ATMOS[active.id].label||key!==atmosphereActionId(active))return;
  const {id}=active;
  if(!atmosphereSeen(id)){
    s.atmosphere.timers[id]=atmosphereRoll(id,true);
    if(SHORE_ATMOS[id].fact&&!s.tabs.journal)unlock('journal',true);
  }
  active.observed=true;
  if(id==='hermit'){
    active.retreat=4;
    active.remaining=Math.max(active.remaining,7);
    say('Рак-самітник втягнувся в ребристу мушлю. За мить знову вистромив вуса.','world');
  }else say(SHORE_ATMOS[id].fact,'world');
  dirty=1;save();
}
function atmosphereCaption(){
  const active=atmosphereVisible();
  if(!active)return '';
  const {id}=active,kind=SHORE_ATMOS[id];
  if(id==='waves'){
    // Розпізнавання лише за оглянутими джерелами. Це короткий опис сцени, без нового факту.
    if(!blueP().blueAlgae&&!grotP().algae)return '';
    return '<p class="m shore-atmos">На гребенях хвиль тліють такі самі блакитні цятки, як біля оглянутих водоростей.</p>';
  }
  const caption=active.retreat?'Рак на мить сховався в мушлю.':kind.caption;
  return `<div class="shore-atmos"><p role="status">${caption}</p>${active.observed?'':btn(kind.label,'atmosObserve',atmosphereActionId(active))}</div>`;
}

const ATMOS_TOPIC='shoreObservations';
NOTE_TOPICS.push({id:ATMOS_TOPIC,n:'Спостереження з берега'});
for(const id of ['bell','silhouette','trails'])CLUE['atmos.'+id]={
  topic:ATMOS_TOPIC,kind:'obs',known:()=>atmosphereSeen(id),text:()=>SHORE_ATMOS[id].fact
};

const ATMOS_TALK={
  zinovii:{
    bell:'Колись кораблі подавали такі сигнали в тумані. Та звідси не скажеш, хто дзвонив і як далеко.',
    silhouette:'Може, кит. Іноді лише спину й видно. Але з цього берега я б не присягався.'
  },
  horpyna:{
    bell:'Я чула такий дзвін раніше, ще біля хутора. Коли берег зникав у тумані, важко було сказати, звідки він.',
    silhouette:'Бачила щось темне за хвилями. Може, спина, а може, мені тільки здалося.'
  },
  petryk:{hermit:'Я раз бачив, як така мушля полізла по каменю. Думав, вона порожня, а там хтось живе!'}
};
function atmosphereTopics(who){
  return Object.entries(ATMOS_TALK[who]).filter(([id])=>atmosphereSeen(id)).map(([id,text])=>({
    id:'atmos-'+id,label:{bell:'Про дзвін у тумані',silhouette:'Про темну спину в морі',hermit:'Про рака-самітника'}[id],text
  }));
}
