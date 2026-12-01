/* P4.6.6c (#181): ятері Горпини — вдосконалення, особливий улов, пляшка з посланням.
   Вдосконалення: після робочого місця й першого ятера, 50+15, одноразово, брак/повтор/reload, старі сейви; +10% від
   спільної бази (×1,2 разом із хатиною), одне джерело trapsRate для онлайну, офлайну й описів.
   Улов: кидок лише на переході циклу припливу (TIDE), щонайбільше один на цикл, невдача теж фіксується; перший цикл —
   базовий; reload/перерендер/повторний вхід не перекидають; довгий офлайн — один результат без ретро-черги; зайнятий
   слот не накопичує й не замінює; пошкоджені ятері не ловлять, але наявне не губиться; повний кошик не губить улов;
   розподіл 48/20/15/10/7 з межами RNG; п'ятий ЗАБРАНИЙ — пляшка, рівно одна; кількість ятерів не впливає на шанс. */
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
// Керований Math.random: черга значень, далі — 0,99 (жодного успіху); лічильник викликів.
const R0=Math.random;let RQ=[],RN=0;
Math.random=()=>{RN++;return RQ.length?RQ.shift():.99};
const rolls=f=>{const n=RN;f();return RN-n};
const CYC=TIDE*1000;
const setup=(o={})=>{
  s=fresh();popB='';MG=null;NOGAP=1;RQ=[];
  Object.assign(s.tabs,{shore:1,tower:1,journal:1,hero:1});
  Object.assign(s.f,{looked:1,zinovii:1,gullrack:1,rats:1,tracks:1,drown1:1,horpyna:1,bpTraps:1,tideSeen:1});
  s.mst={horpyna:1};s.b.hearth=1;s.on.hearth=false;s.tab='home';s.h.lvl=3;s.b.cellar=10;
  s.tideEpoch=now-5*CYC-1000;
  if(o.traps!==false)s.b.traps=o.traps||1;
  s.nh=o.nh||{look:1,offer:1,stage:4,work:1,lesson:1};
  s.r.wood=200;s.r.scrap=50;s.r.fish=0;
  s.bdSeen=Object.fromEntries(BD.map(b=>[b.id,1]));s.rcSeen=Object.fromEntries(RC.map(r=>[r.id,1]));
  s.tutSeen=Object.fromEntries(Object.keys(TUT).map(id=>[id,1]));s.tutPending=[];
  questTick();checks();drain();
};
const up=()=>{act('trapUp');drain()};
const next=(k=1)=>{now+=k*CYC};
const pend=()=>trapCatch().pend;

/* 1. Множник ятерів: база, хатина, вдосконалення — від спільної бази. */
setup({nh:{look:1,offer:1,stage:3}});
const base=0.25*wolf();
A(Math.abs(trapsRate()-base)<1e-12,'до переселення — база');
s.nh.stage=4;A(Math.abs(trapsRate()-base*1.1)<1e-12,'після переселення ×1,1');
s.nh.work=1;s.nh.lesson=1;up();
A(trapsUpgraded()&&Math.abs(trapsRate()-base*1.2)<1e-12,'вдосконалені ×1,2 (не 1,21)');
A(BD.find(b=>b.id==='traps').d().includes(fr(base*1.2)),'опис будівлі — з того самого trapsRate');
// Онлайн і офлайн: приріст риби від ятерів пропорційний тому самому множнику.
const gain=(mk,dt)=>{s.r.fish=0;s.b.traps=3;s.wk={};mk();const f0=s.r.fish;produce(dt,false);return s.r.fish-f0};
setup();s.r.ember=0;
const g0=gain(()=>{s.nh={look:1,offer:1,stage:3}},10),g1=gain(()=>{s.nh={look:1,offer:1,stage:4}},10),g2=gain(()=>{s.nh={look:1,offer:1,stage:4,work:1,trapUp:1}},10);
A(g0>0&&Math.abs(g1/g0-1.1)<1e-6&&Math.abs(g2/g0-1.2)<1e-6,'онлайн: ×1,1 і ×1,2 від тієї самої бази ('+g0+','+g1+','+g2+')');
setup();up();s.b.traps=3;s.b.cellar=20;s.wk={};s.r.fish=0;save();{const d=JSON.parse(raw);d.ts-=600*1000;raw=JSON.stringify(d)}load();
const off=s.r.fish;
A(Math.abs(off-600*3*base*1.2*(mstOf('traps')?2:1))<0.6,'офлайн 10 хв: той самий множник ×1,2 ('+off.toFixed(2)+')');
// Модифікатори (майстер, вовк) множаться як і раніше, лише база спільна.
setup();up();const rU=trapsRate();s.mst.horpyna=1;s.b.traps=2;
A(Math.abs(eff('traps',1)*trapsRate()-2*(mstOf('traps')?2:1)*rU)<1e-9,'майстер подвоює ефективність як і раніше');

/* 2. Вдосконалення: умови, оплата, брак, повтор, reload, старі сейви. */
setup({nh:{look:1,offer:1,stage:4,lesson:1}});
A(!trapUpReady()&&!shows(nhCardBody('horpyna'),'trapUp'),'до робочого місця — немає');
s.nh.work=1;A(trapUpReady(),'робоче місце + ятір → можна');
A(!nh().party&&trapUpReady(),'без новосілля');
setup({traps:false});A(!trapUpReady(),'без ятера — ні');
setup();
A(shows(nhCardBody('horpyna'),'trapUp'),'кнопка в картці Горпини');
popB='traps';A(shows(bpopHTML(),'trapUp'),'кнопка в картці ятерів');popB='';
A(qLineVis(QBY['task.traps'])&&qCurrent(QBY['task.traps'])[0].id==='q.traps.up','задача в журналі');
s.r.wood=49;s.r.scrap=50;act('trapUp');
A(!trapsUpgraded()&&s.r.wood===49&&s.r.scrap===50&&!s.dlg.length,'брак плавника: нічого не списано');
s.r.wood=50;s.r.scrap=14;act('trapUp');A(!trapsUpgraded()&&s.r.scrap===14,'брак брухту: нічого не списано');
s.r.wood=60;s.r.scrap=20;act('trapUp');
A(trapsUpgraded()&&s.r.wood===10&&s.r.scrap===5,'оплата рівно 50 плавника й 15 брухту');
A(s.dlg[0]?.title==='Ятері Горпини'&&s.dlg[0].img.id==='horpyna','коротка розмова з Горпиною');
drain();s.r.wood=200;s.r.scrap=50;act('trapUp');drain();
A(s.r.wood===200&&s.r.scrap===50&&!s.dlg.length,'повтор — без оплати й діалогу');
reload();A(trapsUpgraded()&&!trapUpReady(),'після reload — вдосконалено');
A(!shows(nhCardBody('horpyna'),'trapUp')&&QBY['task.traps']&&qState(QBY['task.traps'])!=='active','кнопка зникла, задача завершена');
A(BKEY.traps()==='u'&&BLD3.traps(3).p.join('')!==BLD3.traps(3,false).p.join(''),'вигляд ятерів змінився');
// У бою, діалозі, на іншій вкладці — ні.
setup();s.tab='shore';act('trapUp');A(!trapsUpgraded(),'не з берега');
setup();dlg({k:'info',title:'x',body:''});act('trapUp');A(!trapsUpgraded(),'не поверх діалогу');
// Старі сейви: без хатини / без робочого місця / без поля trapCatch.
setup({nh:{look:1,offer:1,stage:2}});s.nh.trapUp=1;reload();A(!trapsUpgraded(),'trapUp без робочого місця відкидається');
setup();delete s.trapCatch;reload();A(!s.trapCatch||trapCatch().pend===null,'старий сейв без trapCatch');
setup();A(rolls(()=>{next(3);checks()})===0&&!pend(),'без вдосконалення — жодних кидків');

/* 3. Приплив: до знайомства й під час першого відпливу — нічого; перший цикл базовий. */
setup();s.f.tideSeen=0;s.tideEpoch=null;up();
A(trapCatch().cyc===null,'приплив невідомий — базового циклу ще немає');
A(rolls(()=>{next(2);checks()})===0,'до знайомства з припливом — жодних кидків');
s.f.tideSeen=1;s.f.tideIntro=1;s.tideEpoch=now;A(rolls(()=>{next(1);checks()})===0,'під час знайомства — жодних кидків');
delete s.f.tideIntro;
A(rolls(()=>checks())===0&&trapCatch().cyc===tideCyc(now),'перший побачений цикл — базовий, без кидка');
A(rolls(()=>{next(1);checks()})===1,'наступний цикл — один кидок');
setup();up();const c0=trapCatch().cyc;
A(c0===tideCyc(now),'вдосконалення фіксує поточний цикл як базовий');
A(rolls(()=>{checks();checks();render()})===0,'у тому самому циклі — жодних кидків');
now+=CYC-2000;A(rolls(()=>checks())===0,'до кінця циклу — нічого');
now+=3000;A(rolls(()=>checks())===1&&trapCatch().cyc===c0+1,'на переході циклу — рівно один кидок');

/* 4. Невдача, успіх, reload, перерендер, повторний вхід. */
setup();up();
RQ=[.5];next();checks();
A(!pend()&&trapCatch().cyc===tideCyc(now),'невдача (0,5) — цикл зафіксовано, улову немає');
A(rolls(()=>{reload();checks();render();act('tab','shore');act('tab','home');checks()})===0&&!pend(),'невдачу не перекидає reload чи перехід');
RQ=[.4999,.1,.9];next();checks();
A(pend()&&pend().k==='fish'&&pend().q===5,'успіх (0,4999): риба ×5');
const snap=JSON.stringify(trapCatch());
A(rolls(()=>{reload();checks();render();act('zoneEnter','hut');act('zoneBack','hut');checks()})===0&&JSON.stringify(trapCatch())===snap,'reload і повторний вхід не змінюють улов');
// Зайнятий слот: цикли минають без нових кидків, улов не замінюється.
A(rolls(()=>{next();checks();next();checks()})===0&&JSON.stringify(pend())===JSON.stringify({k:'fish',q:5}),'зайнятий слот — не накопичує й не замінює');
// Довгий офлайн: щонайбільше один результат.
setup();up();save();now+=40*CYC;{const d=JSON.parse(raw);d.ts=now-40*CYC;raw=JSON.stringify(d)}
RQ=[.1,.0,.0];const nOff=rolls(()=>{load();checks();checks()});
A(nOff===3&&pend()?.k==='fish'&&pend().q===3,'40 циклів офлайн — один кидок (1 + вміст), без ретро-черги');
A(rolls(()=>{reload();checks()})===0,'після повернення — нічого не докидається');
setup();up();save();now+=40*CYC;{const d=JSON.parse(raw);d.ts=now-40*CYC;raw=JSON.stringify(d)}
A(rolls(()=>{load();checks()})===1&&!pend(),'довгий офлайн з невдачею — один кидок');

/* 5. Розподіл: межі RNG і частоти. */
const K=(r,r2=0)=>trapCatchRoll(0,0,r,r2);
A(K(0).k==='fish'&&K(.4799).k==='fish'&&K(.48).k==='flounder'&&K(.6799).k==='flounder'&&K(.68).k==='cod'&&K(.8299).k==='cod'&&
  K(.83).k==='mussel'&&K(.9299).k==='mussel'&&K(.93).k==='scrap'&&K(.99999).k==='scrap','межі 48/20/15/10/7');
A(K(.1,0).q===3&&K(.1,.3333).q===3&&K(.1,.3334).q===4&&K(.1,.6667).q===5&&K(.1,.99999).q===5,'риба 3–5');
A(K(.95,0).q===2&&K(.95,.4999).q===2&&K(.95,.5).q===3&&K(.95,.99999).q===3,'брухт 2–3');
A(['flounder','cod','mussel'].every(k=>K({flounder:.5,cod:.7,mussel:.9}[k]).q===1),'предмети по одному');
{let seed=7;const lcg=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648;const F={};
  for(let i=0;i<20000;i++){const k=K(lcg(),lcg()).k;F[k]=(F[k]||0)+1}
  const ok=Object.entries({fish:.48,flounder:.2,cod:.15,mussel:.1,scrap:.07}).every(([k,p])=>Math.abs(F[k]/20000-p)<.015);
  A(ok&&!F.bottle,'частоти розподілу без пляшки '+JSON.stringify(F))}
A(trapCatchRoll(4,0,.1,.1).k==='bottle'&&trapCatchRoll(4,1,.1,.1).k==='fish'&&trapCatchRoll(5,0,.1,.1).k==='fish'&&trapCatchRoll(3,0,.99,.1).k==='scrap','пляшка лише при n=4 і ще не забраній');
// Шанс не залежить від кількості ятерів.
setup({traps:1});up();const c1=rolls(()=>{next();checks()});
setup({traps:6});up();const c6=rolls(()=>{next();checks()});
A(c1===1&&c6===1,'одна спроба на цикл незалежно від кількості ятерів');

/* 6. Забирання: місце для риби, предмети, контекст, паритет сцени й списку. */
setup();up();RQ=[.1,.1,.99];next();checks();
A(pend()?.q===5,'риба ×5 чекає');
A(trapCatchVisible()&&shows(rHome(),'trapCatch'),'знак у сцені (перевірка в браузері) і кнопка в списку');
popB='traps';A(shows(bpopHTML(),'trapCatch'),'кнопка в картці ятерів');popB='';
s.r.fish=capOf('fish')-2;act('trapCatch');
A(pend()?.q===5&&trapCatch().n===0&&s.r.fish===capOf('fish')-2,'кошик повний — улов чекає, нічого не загублено');
popB='traps';A(/ще для 3 риби/.test(s.log[0]?.m||'')&&/ще для 3 риби/.test(bpopHTML()),'показано, скільки місця треба');popB='';
s.r.fish=capOf('fish')-5;act('zoneEnter','hut');act('trapCatch');A(pend(),'з хатини не забирається');act('zoneBack','hut');A(!localCurrent(),'назад у двір');
s.tab='shore';act('trapCatch');A(pend(),'з берега не забирається');s.tab='home';
dlg({k:'info',title:'x',body:''});act('trapCatch');A(pend(),'поверх діалогу — ні');drain();
const tf=s.tot.fish;act('trapCatch');
A(!pend()&&s.r.fish===capOf('fish')&&trapCatch().n===1&&s.tot.fish===tf+5,'забрано 5 риби, лічильник 1');
act('trapCatch');A(trapCatch().n===1,'повторне забирання нічого не дає');
A(!trapCatchVisible()&&!shows(rHome(),'trapCatch'),'знак зник');
const take=(r)=>{RQ=[.1,r,.5];next();checks();const p=pend();act('trapCatch');drain();return p};
setup();up();s.r.fish=0;
let p=take(.5);A(p.k==='flounder'&&s.inv.flounder===1&&!s.f.flounderCaught,'камбала в торбу, рецепт не відкрито');
p=take(.7);A(p.k==='cod'&&s.inv.cod===1&&!s.f.codCaught,'тріска в торбу');
const sc0=s.r.scrap;p=take(.95);A(p.k==='scrap'&&s.r.scrap===sc0+3,'брухт +3');
A(trapCatch().n===3,'три забрані');
// Кухня: камбала — чинний інгредієнт; знати рецепт — як і раніше.
s.rcp.bakedflounder=1;A(DISH.find(D=>D.id==='bakedflounder').it.flounder===1&&has('flounder'),'камбала годиться для чинної страви');
p=take(.9);A(p.k==='mussel'&&s.inv.mussel===1&&s.f.musselGathered,'мідії — як зібрані (чинне правило збереження)');

/* 7. Пляшка: рівно п'ятий ЗАБРАНИЙ, невдачі й спроби з повним кошиком не рахуються. */
setup();up();
const sTake=(seq)=>{RQ=seq.slice();next();checks()};
sTake([.1,.1,.1]);s.r.fish=capOf('fish');act('trapCatch');           // повний кошик — не рахується
A(trapCatch().n===0,'невдала спроба забрати не рахується');
s.r.fish=0;act('trapCatch');A(trapCatch().n===1,'1-й забраний');
sTake([.9]);sTake([.95]);A(!pend()&&trapCatch().n===1,'невдалі цикли не рахуються');
for(let i=2;i<=4;i++){sTake([.2,.2,.2]);act('trapCatch');drain()}
A(trapCatch().n===4&&!has('msgbottle'),'чотири забрані — пляшки ще немає');
sTake([.3,.0,.0]);
A(pend()?.k==='bottle','п’ятий — пляшка, хоч жереб і вказував на рибу');
reload();A(pend()?.k==='bottle','пляшка в слоті переживає reload');
s.r.fish=capOf('fish');act('trapCatch');
A(!pend()&&has('msgbottle')&&s.inv.msgbottle===1&&trapCatch().b===1&&trapCatch().n===5,'пляшку забрано навіть із повним кошиком');
A(s.dlg[0]?.title==='Пляшка з посланням'&&/Петрик/.test(s.dlg[0].body)&&/не відкривай/.test(s.dlg[0].body),'коротка реакція: зберегти для Петрика');
A(s.dlg[0]&&!/малюн|карт|компас|скарб|схов/i.test(s.dlg[0].body+IT.msgbottle.d+ILD.msgbottle),'без вмісту блоку d');
drain();s.r.fish=0;
let more=0;for(let i=0;i<30;i++){sTake([.1,i/30,.5]);if(pend()?.k==='bottle')more++;act('trapCatch');drain()}
A(!more&&s.inv.msgbottle===1&&trapCatch().n===35,'після п’ятого — лише звичайний розподіл, пляшка одна');
reload();A(trapCatch().b===1&&s.inv.msgbottle===1,'факт пляшки збережено');
// Пляшка вже є (наприклад, після блоку d) — ще одну не дати навіть при n=4.
setup();up();giveI('msgbottle',1);s.trapCatch={cyc:trapCatch().cyc,pend:null,n:4,b:0};reload();
A(trapCatch().b===1,'пляшка в торбі → факт b');
sTake([.1,.1,.1]);A(pend()?.k==='fish','повторно пляшку не дає');
// Зіпсований стан: друга пляшка неможлива, неправильні кількості виправляються.
setup();up();s.trapCatch={cyc:'x',pend:{k:'bottle',q:9},n:-2,b:1};reload();
A(trapCatch().pend===null&&trapCatch().n===0&&trapCatch().cyc===null,'друга пляшка з сейву відкидається');
setup();up();s.trapCatch={cyc:3,pend:{k:'fish',q:99},n:2,b:0};reload();A(pend()?.q===3,'риба поза 3–5 → 3');
setup();up();s.trapCatch={cyc:3,pend:{k:'gold',q:1},n:2,b:0};reload();A(pend()===null,'невідомий вміст відкидається');

/* 8. Пошкодження, рівень, вимкнення. */
setup();up();RQ=[.1,.1,.1];next();checks();
s.dmgB={traps:1};A(trapCatchVisible(),'пошкоджені ятері — улов лишається');
A(rolls(()=>{next();checks()})===0,'пошкоджені — нових кидків немає');
act('trapCatch');A(!pend()&&trapCatch().n===1,'улов можна забрати й з пошкоджених');
A(rolls(()=>{next();checks()})===0,'пошкоджені й порожні — нових уловів немає');
delete s.dmgB.traps;A(rolls(()=>checks())===0,'полагодили в тому ж циклі — без кидка');
A(rolls(()=>{next();checks()})===1,'полагоджені — знову ловлять');
setup();up();RQ=[.1,.1,.1];next();checks();s.b.traps=7;A(rolls(()=>{next();checks()})===0&&pend(),'новий рівень не впливає на зайнятий слот');

/* 9. Незалежність: гак, колекції, основний сюжет, «Новий дім». */
setup();up();A(!s.f.hook&&trapCatchCycle()!=null,'не потребує багра');
A(qState(QBY['personal.horpyna'])==='wait'||!qLineVis(QBY['personal.horpyna'])||!QBY['personal.horpyna'].final(),'«Новий дім» не завершується');
const odd0=JSON.stringify(s.odd||{});RQ=[.1,.1,.1];next();checks();act('trapCatch');A(JSON.stringify(s.odd||{})===odd0,'колекції не змінено');
A(!s.chs.some(c=>/traps|bottle/.test(c)),'основний сюжет не зачеплено');

/* 10. Годинник пристрою відвели назад (аудит P4.6.6f, рев'ю #188): жодного повторного кидка ні на відведеному циклі,
   ні після повернення до того самого циклу; reload посередині теж не перекидає; наступний справжній цикл — один кидок. */
setup();up();next();checks();
const k0=trapCatch().cyc,m0=trapCatch().n;
A(k0===trapCatchCycle()&&!pend(),'базовий цикл зафіксовано');
now-=3*CYC;A(trapCatchCycle()<k0,'цикл «з минулого»');
A(rolls(()=>{checks();checks()})===0&&trapCatch().cyc===k0&&!pend(),'годинник назад: жодного кидка, цикл не скинуто');
reload();A(rolls(()=>checks())===0&&trapCatch().cyc===k0,'reload з годинником назад: так само');
now+=3*CYC;A(trapCatchCycle()===k0,'повернулись до того самого циклу');
A(rolls(()=>{checks();reload();checks()})===0&&!pend()&&trapCatch().n===m0,'той самий цикл удруге не розігрується (і після reload)');
RQ=[.1,.1,.1];next();A(rolls(()=>checks())===3&&pend()&&trapCatch().cyc===k0+1,'наступний справжній цикл — рівно один кидок');
const q1=JSON.stringify(pend());now-=CYC;checks();now+=CYC;reload();checks();
A(JSON.stringify(pend())===q1,'невибраний улов не замінюється після переведення годинника туди й назад');

Math.random=R0;
console.log('fails',fails);
})();
`);
