/* P4.6.6e (#185): Бурштин, дружба з Петриком і вітряний дзвіночок.
   Чинні SHF.seal/sealgift без змін (ціни, нагороди, RNG, черга); Бурштин лишається на камені до кінця відпливу після
   знайомства чи подарунка; погладити/спостерігати/гратися/поговорити — без ресурсів, XP і RNG; перша гра — дзвінкий
   камінець; удома — дзвіночок, 15 XP один раз; дзвіночок видно біля хатини після переселення в обох порядках;
   журнал без спойлера; reload, stale id, високий/низький приплив, довгий офлайн, старі сейви. */
require('../harness.js')(String.raw`
(()=>{
let fails=0;
const A=(ok,msg)=>{if(!ok){fails++;console.log('FAIL',msg)}};
let raw,now=Date.now();
Date.now=()=>now;
localStorage.getItem=()=>raw;
localStorage.setItem=(key,value)=>{raw=value};
const drain=()=>{while(s.dlg.length)act('dlgok')};
const reload=()=>{save();load();};
const shows=(html,a,i)=>html.includes('data-a="'+a+'"'+(i==null?'':' data-i="'+i+'"'));
const R0=Math.random;let RN=0;Math.random=()=>{RN++;return R0()};
const CYC=TIDE*1000;
const lowAt=k=>{s.tideEpoch=now-(k*TIDE+TIDE_LOW_START+60)*1000};   // відплив у циклі k
const setup=(o={})=>{
  s=fresh();popB='';MG=null;NOGAP=1;
  Object.assign(s.tabs,{shore:1,tower:1,journal:1,hero:1});
  Object.assign(s.f,{looked:1,zinovii:1,gullrack:1,rats:1,tracks:1,drown1:1,horpyna:1,bpTraps:1,tideSeen:1,wreck:1,crab1:1});
  s.mst={horpyna:1};s.b.hearth=1;s.on.hearth=false;s.tab='shore';s.h.lvl=3;
  s.nh=o.nh||{look:1,offer:1,stage:4,work:1};
  lowAt(3);
  if(o.seal!==false){s.f.seal=1;s.sealCyc=tideCyc()}
  s.r.fish=20;s.r.wood=50;
  s.bdSeen=Object.fromEntries(BD.map(b=>[b.id,1]));s.tutSeen=Object.fromEntries(Object.keys(TUT).map(id=>[id,1]));s.tutPending=[];
  questTick();drain();
};
const C=()=>String(tideCyc());
const snapEco=()=>JSON.stringify([s.r,s.h.xp,s.h.lvl,s.c.seal||0,s.inv,s.odd,s.sealCyc,s.shf,s.shfDeferred]);

/* 1. До знайомства — нічого; після знайомства (чинна подія) — Бурштин лишається на цей відплив. */
setup({seal:false});
A(!amberHere()&&!rShore().includes('amberPet'),'до знайомства — ні картки, ні списку');
s.shf='seal';s.shfCyc=tideCyc();act('shfgo',shfActionId('seal'));drain();
A(s.f.seal&&s.r.fish===15&&s.sealCyc===tideCyc(),'чинне знайомство: 5 риби, факт, цикл');
A(amberHere()&&shows(rShore(),'amberPet',C()),'після знайомства Бурштин лишається на камені');
popB=AMB_CARD;A(shows(bpopHTML(),'amberPlay',C()),'картка Бурштина з діями');popB='';

/* 2. Подарунок: чинна економіка, картка після нього, але не замість нього. */
setup();now+=CYC;lowAt(4);
A(!amberHere(),'новий відплив до подарунка — Бурштина-картки немає');
s.shf='sealgift';s.shfCyc=tideCyc();
A(shfVisible()==='sealgift'&&!amberHere(),'поки подарунок лежить — лише чинна подія');
const f0=s.r.fish,c0=s.c.seal||0,rn0=RN;
act('shfgo',shfActionId('sealgift'));drain();
A(s.r.fish>=f0+2&&s.c.seal===c0+1&&s.sealCyc===tideCyc(),'подарунок як і раніше: +2 риби, лічильник, цикл');
A(amberHere()&&shows(rShore(),'amberPlay',C()),'після подарунка Бурштин лишається гратися');
A(!s.shf,'картка не займає слот подій берега');

/* 3. Дії: без ресурсів, XP, RNG; stale id; приплив перевіряється під час дії. */
setup();const e0=snapEco(),r0=RN;
act('amberPet',C());A(s.log[0]?.t==='world'&&amberFx?.pose==='happy','погладити: реакція й поза');
act('amberWatch',C());A(/Бурштин|Тюлень|чайка/.test(s.log[0]?.m||''),'спостерігати: побутова сценка');
act('amberTalk',C());A(s.dlg[0]?.title==='Петрик про Бурштина','розмова з Петриком про поведінку');drain();
A(snapEco()===e0&&RN===r0,'погладити/спостерігати/говорити — без ресурсів, XP, RNG і змін подарунків');
const old=String(tideCyc()-1);const L0=s.log.length;act('amberPet',old);act('amberPlay',old);
A(!amb().play&&s.log.length===L0,'застаріла кнопка (інший цикл) нічого не робить');
s.tab='home';act('amberPet',C());A(s.log.length===L0,'не з двору');s.tab='shore';
s.f.deckSeen=1;s.localZone='deck';A(localCurrent()==='deck','на палубі');act('amberPlay',C());A(!amb().play,'не з палуби');s.localZone='';
// Повна вода в тому самому циклі (налагодження) і справжня наступна вода.
s.dbgTide='high';A(!amberHere()&&!shows(rShore(),'amberPet'),'на повній воді Бурштина немає');act('amberPlay',C());A(!amb().play,'дія на повній воді не спрацьовує');s.dbgTide='';
now+=TIDE*1000*.5;A(!amberHere(),'приплив прийшов — Бурштин пірнув');

/* 4. Перша гра — дзвінкий камінець; далі лише атмосфера. */
setup();const x0=[s.h.xp,s.h.lvl].join(),e1=snapEco(),r1=RN;
act('amberPlay',C());
A(amb().play&&s.dlg[0]?.title==='Дзвінкий камінець'&&/співає/.test(s.dlg[0].body),'перша гра: сцена з камінцем');
A(snapEco()===e1&&RN===r1,'перша гра без XP, ресурсів і RNG');
drain();act('amberPlay',C());A(!s.dlg.length&&/рибк/.test(s.log[0]?.m||''),'друга гра — лише атмосферна реакція');
reload();A(amb().play,'факт гри переживає reload');
act('amberPlay',C());A(!s.dlg.length,'після reload історія не повторюється');

/* 5. Дзвіночок удома: 15 XP один раз (чинні множники), видимість біля хатини в обох порядках. */
setup();act('amberPlay',C());drain();s.tab='home';
A(shows(nhCardBody('petryk'),'amberChime')&&qLineVis(QBY['side.amber']),'картка Петрика й ціль журналу');
const lv=s.h.lvl,xpb=s.h.xp,g=Math.round(xpGain(AMB_XP));
act('amberChime');
A(amb().chime&&s.dlg[0]?.gains?.includes('+'+g+' досвіду')&&(s.h.lvl>lv||Math.abs(s.h.xp-xpb-xpGain(AMB_XP))<1e-6),'15 базового XP через xpGain ('+g+')');
A(/біля хатини/.test(s.dlg[0].gains.join())&&amberChimeShown(),'хатина готова — дзвіночок одразу біля входу');
drain();const xp2=[s.h.xp,s.h.lvl].join();act('amberChime');reload();act('amberChime');
A([s.h.xp,s.h.lvl].join()===xp2&&!s.dlg.length&&!shows(nhCardBody('petryk'),'amberChime'),'повтор — без XP');
// Огляд дзвіночка: звук лише на дію.
let snd=[];const sfx0=sfx;sfx=k=>snd.push(k);
render();A(!snd.length,'рендер не грає звуку');
act('amberChimeLook');A(s.dlg[0]?.title==='Вітряний дзвіночок'&&snd.join()==='windchime','огляд дзвіночка — тихий звук на дію');drain();sfx=sfx0;
// Інший порядок: дзвіночок до переселення.
setup({nh:{look:1,offer:1,stage:2}});act('amberPlay',C());drain();s.tab='home';act('amberChime');
A(amb().chime&&!amberChimeShown()&&/переселяться/.test(s.dlg[0]?.gains.join()||''),'до переселення: історія завершена, дзвіночок чекає');
drain();const xp3=[s.h.xp,s.h.lvl].join();s.nh.stage=4;reload();
A(amberChimeShown()&&[s.h.xp,s.h.lvl].join()===xp3,'після переселення дзвіночок з’являється без повторного XP');
act('amberChimeLook');A(s.dlg[0]?.title==='Вітряний дзвіночок','оглядний після переселення');drain();

/* 6. Журнал: без спойлера до гри, рендер на стадіях і в архіві; «Новий дім» і «Дивовижі» не змінено. */
const jr=()=>{const j=qjs();j.cat='side';j.arch.side=1;j.open['side.amber']=1;questTick();return questsHTML()};
setup();let J=jr();A(!/Дзвінкий камінець|камінець/.test(J),'до першої гри — ні лінії, ні слова про камінець');
act('amberPlay',C());drain();try{J=jr()}catch(e){J='ERR '+e.message}
A(/Дзвінкий камінець/.test(J)&&/Подивитися, що Петрик зробить/.test(J),'після гри лінія рендериться');
s.tab='home';act('amberChime');drain();try{J=jr()}catch(e){J='ERR '+e.message}
A(!/^ERR/.test(J)&&/Завершені/.test(J)&&/дзвіночок/.test(J),'архів завершених рендериться');
A(!QBY['personal.horpyna'].final(),'«Новий дім» лишається в очікуванні');

/* 7. Старі сейви, офлайн, розмова Петрика. */
setup({seal:false});s.amber={play:1,chime:1};reload();A(!amb().play&&!amb().chime,'без знайомства факти гри відкидаються');
setup();s.amber={chime:1};reload();A(amb().play&&amb().chime,'дзвіночок без гри — гра відновлюється (без XP)');
setup();delete s.amber;reload();A(amb()&&!amb().play,'старий сейв без поля');
setup();act('amberPlay',C());drain();save();{const d=JSON.parse(raw);d.ts-=4*3600*1000;raw=JSON.stringify(d)}now+=4*3600*1000;lowAt(Math.floor((now-s.tideEpoch)/CYC)+20);load();checks();
A(!amberHere()&&amb().play,'довгий офлайн: Бурштин чекає нового подарунка, факт гри цілий');
A(nhTopicsPetryk().some(t=>t.id==='seal'&&/камінець/.test(t.text)),'Петрик говорить про камінець');
setup();A(nhTopicsPetryk().some(t=>t.id==='seal'&&!/камінець/.test(t.text)),'до гри Петрик про камінець не каже');
// Кілька відпливів поспіль: подарунок щоразу чинний, картка лише після нього.
setup();for(let k=1;k<=3;k++){now+=CYC;lowAt(3+k);A(!amberHere(),'відплив '+k+': спершу подарунок');s.shf='sealgift';s.shfCyc=tideCyc();act('shfgo',shfActionId('sealgift'));drain();A(amberHere(),'відплив '+k+': після подарунка — Бурштин')}

Math.random=R0;
console.log('fails',fails);
})();
`);
