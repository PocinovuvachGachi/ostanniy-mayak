/* P4.6.6f (#187): матриця справжніх збережень «Нового дому». Збереження згенеровані живим ботом (pace.js, SIMSAVES)
   на кожній віхі: перед порятунком, щойно після, посеред ремонту, новосілля, оплачене замовлення сітки, вдосконалені
   ятері, четвертий улов, пляшка відкрита, підказка, неправильна ділянка, схованка знайдена, компас віддано, перша гра,
   дзвіночок, пізнє проходження. Для кожного: завантаження без нагород і падінь, рендер усіх вкладок, карток, журналу;
   load→save→load стабільний; «старий» варіант без полів блоків a–e. Для ключових — продовження штатними діями. */
const fs=require('fs'),zlib=require('zlib'),path=require('path');
const dir=path.join(__dirname,'..','fixtures','new-home');
const FX={};for(const f of fs.readdirSync(dir))if(f.endsWith('.json.gz'))FX[f.replace('.json.gz','')]=zlib.gunzipSync(fs.readFileSync(path.join(dir,f))).toString();
require('../harness.js')(String.raw`
(()=>{
let fails=0;
const A=(ok,msg)=>{if(!ok){fails++;console.log('FAIL',msg)}};
const FX=${JSON.stringify(FX)};
let raw,now=Date.now();Date.now=()=>now;
localStorage.getItem=()=>raw;localStorage.setItem=(k,v)=>{raw=v};
const drain=()=>{let g=0;while(s.dlg.length&&g++<20)act('dlgok')};
const reload=()=>{save();load()};
const NEW=['nh','pk','amber','trapCatch','nhOrder'];
const pick=()=>JSON.stringify(NEW.map(k=>s[k]??null));
const reward=()=>JSON.stringify([s.h.xp,s.h.lvl,s.r.coin,['homelight','snare','msgbottle','kiddrawing','woodcompass','colorstones'].map(k=>s.inv[k]||0)]);
const put=(name,mut)=>{const d=JSON.parse(FX[name]);now=d.ts;if(mut)mut(d);raw=JSON.stringify(d);MG=null;popB='';load()};
const renderAll=(tag)=>{try{
    const t0=s.tab,lz=s.localZone;
    for(const t of['home','shore','journal','hero','tower']){if(s.tabs[t]||t==='home'){s.tab=t;render()}}
    s.tab='home';if(nh().offer&&s.f.looked){s.localZone='hut';render();localZoneScene()}s.localZone=lz||'';s.tab=t0;
    if(horpynaPresent()){nhCardBody('horpyna');nhCardBody('petryk')}
    for(const id of['traps',AMB_CARD])if(id){popB=id;bpopHTML()}popB='';
    const j=qjs();for(const c of QVIEWS){j.cat=c;for(const q of [null,...QUESTS.filter(qLineVis)]){QJ.sel=q?q.id:'';const H=questsHTML();A(!/undefined|NaN|object Object/.test(H),tag+': журнал '+c+(q?' · '+q.id:'')+' без undefined')}}QJ.sel='';
    questPanelHTML();rShore();rHome();
  }catch(e){A(false,tag+': рендер падає — '+e.message)}};

/* 1. Кожне справжнє збереження: без нагород на завантаженні, рендер, стабільність. */
for(const name of Object.keys(FX)){
  put(name);const r0=reward(),p0=pick();
  checks();drain();
  A(reward()===r0||name==='prerescue'||name==='rescued','['+name+'] завантаження й перша перевірка не дають нагород');
  renderAll('['+name+']');
  reload();A(pick()===p0||name==='trapUp'||name==='catch4','['+name+'] load→save→load не змінює стану нових історій '+(pick()===p0?'':p0+' → '+pick()));
  A(qState(QBY['personal.horpyna'])!=='done','['+name+'] «Новий дім» не завершений');
}
/* 2. «Старий» варіант: те саме проходження, але без полів блоків a–e (як сейв до оновлення). */
for(const name of['rescued','party','trapUp','open','found','gave','chime','late']){
  put(name,d=>{for(const k of NEW)delete d[k];for(const k of['snare','homelight','msgbottle','kiddrawing','woodcompass','colorstones'])delete d.inv[k];if(d.belt)d.belt=d.belt.filter(k=>k!=='snare');
    if(d.qj){for(const k in d.qj.seen||{})if(/nh|weave|traps|pk|amber|horpyna|petryk/.test(k))delete d.qj.seen[k];for(const k in d.qj.done||{})if(/nh|weave|traps|pk|amber|horpyna|petryk/.test(k))delete d.qj.done[k];if(d.qj.pin)d.qj.pin=d.qj.pin.filter(id=>!/horpyna|weaving|traps|petryk|amber/.test(id))}});
  const r0=reward();checks();drain();
  A(reward()===r0,'[старий '+name+'] жодних автоматичних нагород');
  A(!has('homelight')&&!nh().charm&&!pk().open&&!amb().play,'[старий '+name+'] нові історії не позначені пройденими');
  if(s.f.horpyna){s.tab='home';s.localZone='';A(nhOfferReady(),'[старий '+name+'] Горпина пропонує хатину');
    A(!(s.b.traps>=1)||nhLessonReady(),'[старий '+name+'] урок сітки доступний за наявного ятера');}
  renderAll('[старий '+name+']');
}
/* 3. Продовження штатними діями з проміжних станів. */
// Оплачена сітка: офлайн готова лише оплачена, наступна — лише після дії гравця.
put('order');now+=30*60000;load();
A(s.nhOrder&&s.nhOrder.ready<=1&&s.nhOrder.left+s.nhOrder.ready+(s.nhOrder.until?1:0)<=2,'[order] офлайн: готова лише оплачена сітка');
{const sn=s.inv.snare||0;s.tab='home';s.localZone='hut';act('nhOrderCollect');A((s.inv.snare||0)>=sn,'[order] забрати після reload')}
// Вдосконалені ятері: справжній перехід циклу, улов чекає, переживає reload, забирається.
put('trapUp');{const R=Math.random,q=[.1,.1,.1];Math.random=()=>q.length?q.shift():.99;now+=TIDE*1000;checks();Math.random=R}
A(trapCatch().pend,'[trapUp] наступний цикл — особливий улов');
{const p=JSON.stringify(trapCatch().pend);reload();A(JSON.stringify(trapCatch().pend)===p,'[trapUp] улов той самий після reload');
  s.tab='home';s.localZone='';s.r.fish=0;drain();act('trapCatch');drain();A(!trapCatch().pend,'[trapUp] забрано')}
// Четвертий забраний → п'ятий — пляшка.
put('catch4');
if(trapCatch().n===4&&!trapCatch().pend){const R=Math.random;Math.random=()=>.1;now+=TIDE*1000;checks();Math.random=R;
  A(trapCatch().pend?.k==='bottle','[catch4] п’ятий — пляшка');reload();drain();s.tab='home';s.localZone='';s.at='';act('trapCatch');A((has('msgbottle')||pk().open)&&trapCatch().b===1,'[catch4] пляшка забрана '+JSON.stringify([trapCatch(),s.at,s.dlg.length,s.f.looked,localCanAct()]))}
else A(trapCatch().n>=4,'[catch4] лічильник збережено');
// Пошук: з кожного проміжного збереження схованка знаходиться рівно один раз.
for(const name of['open','hint1','wrong']){put(name);drain();const c0=s.r.coin;s.dbgTide='low';s.tab='shore';s.localZone='';s.at='';
  const pre=pk().found;act('pkLook','b');drain();A(pre||pk().found&&s.r.coin===c0+PK_COIN,'['+name+'] схованка знайдена один раз '+JSON.stringify([pre,pk(),s.r.coin-c0,s.cb&&1,s.dlg.length]));
  reload();s.tab='shore';act('pkLook','b');A(s.r.coin===c0+PK_COIN&&s.inv.woodcompass===1,'['+name+'] без дубля після reload');s.dbgTide=''}
put('found');s.tab='home';s.localZone='';A(has('woodcompass')||pk().found,'[found] компас чекає');act('pkGive');drain();A(pk().gave&&!has('woodcompass'),'[found] передано');
put('play');s.tab='home';s.localZone='';{const xp=[s.h.xp,s.h.lvl].join();act('amberChime');drain();A(amb().chime,'[play] дзвіночок');reload();act('amberChime');A(!s.dlg.length,'[play] без повтору')}
put('prerescue');s.tab='home';s.localZone='';A(!horpynaPresent(),'[prerescue] Горпини ще немає');
if(!nh().look){act('nhLook');A(nh().look&&!nh().offer,'[prerescue] ранній огляд хатини без пропозиції')}
/* 4. Активний бій і кухонне замовлення поруч зі старим сейвом. */
put('late');startFight('rats','x');save();load();A(s.cb&&s.pk&&s.amber,'[late] бій переживає reload разом із новими полями');s.cb=null;
console.log('fails',fails);
})();
`);
