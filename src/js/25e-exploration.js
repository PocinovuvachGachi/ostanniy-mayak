/* ============ ДОСЛІДНИЦЬКІ ІНСТРУМЕНТИ Й РУХОМЕ СВІТЛО (P4.7.2, #191) ============
   Одна модель для всіх майбутніх ручних функцій інструментів:
   - XTOOLS — реєстр інструментів панелі. Інструмент з'являється на панелі лише після відкриття його ручної функції
     (s.tools.open[id]) і лише там, де ця функція справді діє (where()). «Руки» — звичайний режим, не окремий інструмент.
   - LIGHT_SRC — декларативні властивості джерел світла. Вертикальний розвиток: джерело з base успадковує всі
     можливості попереднього рівня й додає свої (каганець → штормовий ліхтар). Горизонтальний розвиток: LIGHT_MODS —
     змінні модулі (лінзи тощо) з власними можливостями; реєстр навмисно порожній, модулі погоджують окремо.
   - XL_ZONES — цілі світла в локальних зонах: стабільні ID, межі в логічних координатах сцени, спосіб виявлення.
   Факти зберігаються в чинному s.localProgress[зона]: xl[id]=1 — деталь виявлено світлом, p[id]=1 — оглянуто
   (так само, як для решти об'єктів зон). Пляма, режим, утримання, жести — лише в пам'яті (XL), після reload їх немає.
   Ліхтар — чинний предмет у слоті «Світло» (IT.lamp, IT.storm). Світло нічого не витрачає. */

const LIGHT_SRC={
  lamp:{n:'Каганець',r:34,core:.62,c:[255,176,86],a:.95,cap:['plain','hold']},
  storm:{n:'Штормовий ліхтар',base:'lamp',r:46,core:.62,c:[226,246,238],a:.86,cap:['fine']}
};
// Майбутні змінні модулі: {id:{n, cap:[...], r?:множник}}. Зараз жодного; s.eq/IT не змінюються.
const LIGHT_MODS={};
function lightProps(id,mods=[]){
  const chain=[];const seen=new Set();
  for(let k=id;k&&LIGHT_SRC[k]&&!seen.has(k);k=LIGHT_SRC[k].base){seen.add(k);chain.unshift(k)}
  if(!chain.length)return null;
  const out={id,n:'',r:0,core:.6,c:[255,255,255],a:1,cap:new Set(),tier:chain.length};
  for(const k of chain){const L=LIGHT_SRC[k];out.n=L.n;out.r=Math.max(out.r,L.r||0);out.core=L.core??out.core;out.c=L.c||out.c;out.a=L.a??out.a;for(const c of L.cap||[])out.cap.add(c)}
  for(const m of mods){const M=LIGHT_MODS[m];if(!M)continue;for(const c of M.cap||[])out.cap.add(c);if(M.r)out.r=Math.round(out.r*M.r)}
  return out;
}
const lightNow=()=>{const id=holdLight();return id?lightProps(id):null};

/* Цілі світла. kind: plain — видно одразу в плямі; hold — коротке утримання світла (XL_HOLD_MS, лише для таких деталей);
   inspect — у плямі видно лише нейтральну зачіпку, суть відкриває свідомий огляд; fine — потрібна властивість світла.
   look:1 — чинний об'єкт зони, який можна оглянути клавішею Enter, коли він освітлений. */
const XL_HOLD_MS=400;
const xlSet=(f,ms)=>typeof setTimeout==='function'?setTimeout(f,ms):0,xlClr=id=>{if(id&&typeof clearTimeout==='function')clearTimeout(id)};
const XL_ZONES={
  hold:{
    areas:[{n:'біля трапа',x:0,y:30,w:90,h:120},{n:'під шпангоутами',x:60,y:0,w:130,h:70},{n:'посеред трюму',x:90,y:70,w:100,h:80},
      {n:'біля бочок',x:185,y:60,w:70,h:90},{n:'біля дверей у кормі',x:235,y:0,w:85,h:55},{n:'біля правого борту',x:250,y:55,w:70,h:95}],
    look:['ribs','barrels','navDoor','navMarks'],
    details:{
      xlWear:{kind:'plain',cue:'Біля трапа дошки здаються світлішими.'},
      xlTally:{kind:'hold',cue:'На стійці біля борту в світлі темніють короткі риски.',ready:()=>!!s.f.rats}
    }},
  navigator:{
    areas:[{n:'біля входу',x:0,y:0,w:80,h:150},{n:'над столом',x:70,y:0,w:110,h:75},{n:'біля столу',x:70,y:75,w:100,h:75},{n:'біля скриньки',x:165,y:50,w:80,h:100},{n:'під балками в кутку',x:240,y:0,w:80,h:150}],
    look:['table'],
    details:{xlPins:{kind:'inspect',cue:'На перегородці в світлі видно темні цятки.'}}}
};
// Позначки на кільцях — властивість штормового світла; факт огляду лишається чинним hold.navMarks.
const XL_FINE={hold:{navMarks:{need:'fine'}}};

/* ---- стан ---- */
function toolsSanitize(){
  // Режим, пляма й утримання не зберігаються: після завантаження завжди звичайні руки.
  if(typeof XL!=='undefined')xlReset();
  manualHookReset();
  const t=s.tools;
  const ok=t&&typeof t==='object'&&!Array.isArray(t);
  const open={},src=ok&&t.open&&typeof t.open==='object'&&!Array.isArray(t.open)?t.open:{};
  for(const k of Object.keys(XTOOLS))if(src[k])open[k]=1;
  s.tools={open,fold:ok&&t.fold?1:0};
  // Старі збереження: трюм уже відвідано або є його прогрес — ручна функція ліхтаря відкрита без нової сюжетної події.
  const h=s.localProgress&&typeof s.localProgress==='object'?s.localProgress.hold:null;
  if(!open.light&&(h&&typeof h==='object'&&Object.keys(h).length||s.localProgress?.navigator&&Object.keys(s.localProgress.navigator).length))open.light=1;
  for(const id of Object.keys(XL_ZONES)){
    const p=s.localProgress?.[id];
    if(!p||typeof p!=='object'||Array.isArray(p))continue;
    if(p.xl!==undefined){
      const xl={},raw=p.xl&&typeof p.xl==='object'&&!Array.isArray(p.xl)?p.xl:{};
      for(const k of Object.keys(XL_ZONES[id].details))if(raw[k])xl[k]=1;
      if(Object.keys(xl).length)p.xl=xl;else delete p.xl;
    }
    for(const k of Object.keys(XL_ZONES[id].details))if(p[k]&&!p.xl?.[k]){p.xl={...(p.xl||{}),[k]:1}}
  }
}
const xlName=(o,p)=>{const l=localLabel(o,p)||'';return l.replace(/^(Оглянути|Роздивитися)\s+/,'')};
const xlKnown=(id,k)=>!!s.localProgress?.[id]?.xl?.[k];

/* ---- інструменти панелі ---- */
/* Спільний контракт інструмента панелі: n — назва, icon — ключ іконки, where() — функція діє тут,
   active()/start()/stop() — власний режим. Панель і дія xlTool працюють лише через цей контракт;
   вигляд і ввід режиму кожен інструмент реалізує сам (для світла — 44-xlight). */
const XTOOLS={
  light:{
    n:()=>lightNow()?.n||'Світло',icon:()=>holdLight()||'lamp',
    where:()=>!!XL_ZONES[localCurrent()]&&!!holdLight(),
    active:()=>xlActive(),start:()=>xlStart(),stop:()=>xlStop()
  }
};
const toolActive=()=>Object.keys(XTOOLS).find(k=>XTOOLS[k].active())||'';
// «Руки» вимикають будь-який активний режим; повторне натискання інструмента — теж. Один режим за раз.
function toolSelect(id){
  manualHookGuard();
  const cur=toolActive();
  if(id==='hands'){if(cur&&XTOOLS[cur].stop())XL.refocus=cur;return}
  const T=XTOOLS[id];
  if(!own(XTOOLS,id)||!T||!toolOpen(id)||!T.where())return;
  if(cur===id){if(T.stop())XL.refocus=id;return}
  if(cur)XTOOLS[cur].stop();
  T.start();
}
const toolOpen=id=>!!s.tools?.open?.[id];
const panelTools=()=>Object.keys(XTOOLS).filter(id=>toolOpen(id)&&XTOOLS[id].where());
const visibleTools=()=>Object.keys(XTOOLS).filter(id=>XTOOLS[id].visible?.()||(toolOpen(id)&&XTOOLS[id].where()));
const toolPanelShown=()=>!s.cb&&!s.raid&&visibleTools().length>0;
function toolUnlock(id){if(!XTOOLS[id]||toolOpen(id))return false;s.tools.open[id]=1;dirty=1;return true}
// Пряме покращення: найкраще наявне світло, яке ще не в руці. Слабше не пропонуємо.
function betterLightOwned(){
  const cur=lightNow(),tier=cur?cur.tier:0;
  return Object.keys(LIGHT_SRC).filter(k=>has(k)&&IT[k]?.slot==='light'&&s.eq.light!==k).map(k=>lightProps(k)).filter(L=>L.tier>tier).sort((a,b)=>b.tier-a.tier)[0]?.id||'';
}

/* ---- тимчасовий стан режиму ---- */
const XL={kbd:false,on:false,zone:'',x:0,y:0,hold:{},timer:0,say:0,status:'',lastStatus:'',spoken:'',focus:0,refocus:'',paused:false,away:false,gen:0};
/* Жести світла (дотик/перетягування) й поглинання синтетичного кліку. Кожен жест пам'ятає номер сесії XL.gen і
   сцену, де почався; будь-яке скидання (вихід, зміна зони, завантаження, бій, діалог, втрата світла) збільшує gen,
   тож застарілий pointerup нічого не рухає й нічого не натискає. */
const XLP={drag:null,tap:null,skip:null,dead:null};
function xlInputReset(){
  const d=XLP.drag,t=XLP.tap;
  // Скасований посередині дотик лишається «мертвим»: клік, яким браузер його завершить, буде погашено (44-xlight).
  if(d||t)XLP.dead={id:(d||t).id,at:Date.now()};
  XLP.drag=null;XLP.tap=null;XLP.skip=null;XL.gen++;
  if(d?.el){try{d.el.releasePointerCapture(d.id)}catch(e){}}
}
function xlSilence(){
  XL.status='';XL.lastStatus='';XL.spoken='';xlClr(XL.say);XL.say=0;
  const el=typeof document!=='undefined'&&document.getElementById?document.getElementById('xlsr'):null;
  if(el)el.textContent='';
}
// Пауза: утримання світла починається спочатку, жести скасовано, застарілий стан не озвучується.
function xlPause(){XL.hold={};xlClr(XL.timer);XL.timer=0;xlInputReset();xlSilence()}
// Повне очищення тимчасового стану: режим, зона, пляма, фокус, утримання, таймери, жести, озвучення.
function xlReset(){
  Object.assign(XL,{on:false,zone:'',x:0,y:0,focus:0,refocus:'',paused:false,away:false});
  xlPause();
}
const xlPausedNow=()=>!localCanAct()||(s.dlg||[]).length>0||(typeof MG!=='undefined'&&!!MG);
function xlActive(){return XL.on&&XL.zone===localCurrent()&&!!lightNow()&&!s.cb&&!s.raid}
function xlCenterOf(id){return [Math.round((typeof LZW!=='undefined'?LZW:320)/2),Math.round((typeof LZH!=='undefined'?LZH:150)/2)]}
function xlStart(at){
  const id=localCurrent();
  if(!XL_ZONES[id]||!toolOpen('light')||!lightNow()||!localCanAct())return false;
  const c=at||xlCenterOf(id);
  xlReset();
  Object.assign(XL,{on:true,zone:id,x:c[0],y:c[1],focus:XL.kbd?1:0});
  dirty=1;xlScan();return true;
}
function xlStop(){if(!XL.on){xlInputReset();return false}xlReset();dirty=1;return true}
// Захист: режим живе лише в тій зоні, де його ввімкнули, поки є світло й немає бою.
function xlGuard(){
  if(!XL.on){if(XLP.drag||XLP.tap)xlInputReset();return}
  if(!xlActive()){xlStop();return}
  const paused=xlPausedNow();
  if(paused&&!XL.paused){XL.paused=true;xlPause()}
  else if(!paused&&XL.paused){XL.paused=false;xlScan()}
}

/* ---- геометрія ---- */
function xlTargets(id){
  const z=localDef(id),X=XL_ZONES[id],p=localState(id),out=[];
  if(!z||!X)return out;
  for(const [k,o] of Object.entries(z.objects||{})){
    const d=X.details[k],fine=XL_FINE[id]?.[k];
    // Невиявлена деталь ще не має кнопки (ready лише після виявлення), але світло її вже може знайти.
    if(!o.art||(d?d.ready&&!d.ready():o.ready&&!o.ready(p)))continue;
    if(!d&&!fine&&!X.look.includes(k))continue;
    const key=o.artKey?.(p)??Number(!!p[k]);
    const spec=obURL('zone:obj:'+id+':'+k+':'+key,()=>HI(o.art)(!!p[k],p));
    out.push({k,o,d,fine,x:o.x,y:o.y,w:spec[2],h:spec[3]});
  }
  return out;
}
function xlBoxHit(t,cx,cy,r){
  const nx=Math.max(t.x,Math.min(cx,t.x+t.w)),ny=Math.max(t.y,Math.min(cy,t.y+t.h));
  return Math.hypot(nx-cx,ny-cy)<=r;
}
const xlCore=L=>L.r*L.core;
function xlArea(id,x,y){return (XL_ZONES[id]?.areas||[]).find(a=>x>=a.x&&x<a.x+a.w&&y>=a.y&&y<a.y+a.h)?.n||''}
function xlMove(x,y){
  const W=typeof LZW!=='undefined'?LZW:320,H=typeof LZH!=='undefined'?LZH:150;
  XL.x=Math.max(0,Math.min(W,Math.round(x)));XL.y=Math.max(0,Math.min(H,Math.round(y)));
  xlScan();if(typeof xlSync==='function')xlSync();
}

/* ---- виявлення ---- */
// Деталь виявляється лише світлом відповідних властивостей; поза ядром плями утримання скидається.
function xlCanSee(t,L){
  if(t.fine)return L.cap.has(t.fine.need);
  if(t.d)return L.cap.has(t.d.kind==='inspect'?'plain':t.d.kind);
  return true;
}
function xlScan(){
  if(!xlActive()){XL.hold={};return}
  const id=XL.zone,L=lightNow(),p=localState(id),core=xlCore(L),now=Date.now();
  // Діалог, міні-гра чи курсор поза сценою: утримання не триває, нічого не виявляється.
  if(XL.paused||XL.away||xlPausedNow()){XL.hold={};xlClr(XL.timer);XL.timer=0;return}
  const paused=false;
  const lit=[],cues=[];let next=0;
  for(const t of xlTargets(id)){
    const inCore=xlBoxHit(t,XL.x,XL.y,core);
    if(!inCore){delete XL.hold[t.k];continue}
    if(!xlCanSee(t,L)){delete XL.hold[t.k];continue}
    if(t.d&&!p.xl?.[t.k]){
      if(t.d.ready&&!t.d.ready())continue;
      cues.push(t.d.cue);
      if(paused){delete XL.hold[t.k];continue}
      if(t.d.kind==='hold'){
        XL.hold[t.k]=XL.hold[t.k]||now;
        const left=XL.hold[t.k]+XL_HOLD_MS-now;
        if(left>0){next=next?Math.min(next,left):left;continue}
      }
      xlReveal(id,t.k);
    }
    lit.push(xlName(t.o,p));
  }
  for(const k of Object.keys(XL.hold))if(!xlTargets(id).some(t=>t.k===k))delete XL.hold[k];
  xlClr(XL.timer);
  if(next){const g=XL.gen;XL.timer=xlSet(()=>{if(xlActive()&&XL.gen===g)xlScan(),typeof xlSync==='function'&&xlSync()},next+10)}
  const area=xlArea(id,XL.x,XL.y);
  XL.status=(area?'Світло '+area+'.':'')+(lit.length?' Освітлено: '+lit.join(', ')+'.':'')+(cues.length&&!lit.length?' '+cues[0]:'');
}
function xlReveal(id,k){
  const p=localState(id);
  if(!p||p.xl?.[k]||!XL_ZONES[id]?.details[k])return false;
  p.xl={...(p.xl||{}),[k]:1};
  delete XL.hold[k];
  const o=localDef(id).objects[k];
  const msg=o.found||('Світло вихоплює: '+xlName(o,p)+'.');
  say(msg,'world');xlSpeak(msg);XL.lastStatus='';
  dirty=1;save();return true;
}
// Enter: оглянути освітлений об'єкт, найближчий до центру плями. Бій, скриньку й замок Enter не запускає.
function xlInspect(){
  if(!xlActive()||!localCanAct())return false;
  const id=XL.zone,L=lightNow(),p=localState(id),core=xlCore(L);
  const cand=xlTargets(id).filter(t=>xlBoxHit(t,XL.x,XL.y,core)&&xlCanSee(t,L)&&(!t.d||p.xl?.[t.k]))
    .sort((a,b)=>Math.hypot(a.x+a.w/2-XL.x,a.y+a.h/2-XL.y)-Math.hypot(b.x+b.w/2-XL.x,b.y+b.h/2-XL.y));
  const t=cand[0];
  if(!t){XL.status='Тут світло не вихоплює нічого, що варто оглянути.';xlAnnounce(true);return false}
  const before=s.log[0]?.id,ok=localAct(id+':'+t.k);
  // Огляд з клавіатури: те, що побачив хранитель, одразу звучить у тому самому aria-live.
  if(ok&&s.log[0]&&s.log[0].id!==before){xlSpeak(s.log[0].m);XL.lastStatus=''}
  return ok;
}
function xlAnnounce(force){
  if(XL.paused||!XL.on)return;
  if(!force&&XL.status===XL.lastStatus)return;
  XL.lastStatus=XL.status;
  xlSpeak(XL.status);
}
// Негайне озвучення події (виявлення, огляд) у тому самому aria-live; наступний стан руху озвучиться знову.
function xlSpeak(text){
  if(XL.paused||!XL.on||!text)return;
  const t=String(text).replace(/<[^>]+>/g,'');XL.spoken=t;
  const el=typeof document!=='undefined'&&document.getElementById?document.getElementById('xlsr'):null;
  if(el)el.textContent=t;
}
// Чинна кнопка огляду позначок вводить у режим і наводить світло на двері; сам огляд робить чинна дія.
function xlAim(id,k){
  const t=xlTargets(id).find(t=>t.k===k);
  if(!t)return;
  // Фокус лишається за чинною логікою зони (наступний об'єкт), пляму не фокусуємо.
  if(!xlActive()){xlStart([t.x+t.w/2,t.y+t.h/2]);XL.focus=0}else xlMove(t.x+t.w/2,t.y+t.h/2);
}
// Перший фактичний вхід до трюму зі світлом відкриває ручну функцію ліхтаря й коротку довідку.
function xlOnEnter(id){
  if(!['hold','kstudy','grotto','hall','shoreNiche'].includes(id)||!holdLight())return;
  if(id==='hall'||id==='shoreNiche'){if(!toolUnlock('light'))return}
  else toolUnlock('light');
  tutOffer('xlight');
}
