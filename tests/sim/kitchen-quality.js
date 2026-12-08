/* P4.6.4c — заміри смачної якості перед погодженням способу «тихого жару».
   Механіку гри не змінює: гіпотетичний спосіб емулюється тільки в цьому сценарії.
   node tests/sim/kitchen-quality.js            — усі частини
   PART=A|B|C|D node tests/sim/kitchen-quality.js — одна частина
   SEEDS=20 — кількість зерен бою (за замовчуванням 20: 1..20). */
const SEEDS=+(process.env.SEEDS||20),PART=process.env.PART||'ABCDEFGHI';
/* E. Справжні знімки боїв етапу I з симулятора темпу (pace.js active, маршрути SEED 1/7/19),
   лише бої після відкриття кухні й до броду. */
const { spawnSync } = require('child_process'), path = require('path');
let SNAPS=[];
if(PART.includes('E')||PART.includes('G')||PART.includes('I'))for(const seed of [1,7,19]){
  const r=spawnSync('node',[path.join(__dirname,'pace.js'),'active','70'],{env:Object.assign({},process.env,{SIMSNAP:'1',SEED:String(seed)}),encoding:'utf8',maxBuffer:1<<28,timeout:600000});
  if(r.status!==0||r.error)throw Error('pace.js SEED='+seed+' не завершився: '+(r.error?.message||r.status));
  for(const l of (r.stdout||'').split('\n'))if(l.startsWith('SNAP ')){const d=JSON.parse(l.slice(5));
    if(d.s.tabs.kitchen&&!d.s.f.fordDone&&['drown1','poolcrab','raid'].includes(d.enc)||d.enc==='gullrack')SNAPS.push({route:seed,enc:d.enc,t:d.t,s:d.s})}
}
if((PART.includes('E')||PART.includes('G')||PART.includes('I'))&&!SNAPS.length)throw Error('немає знімків боїв після кухні — частини E/G/I не мають даних');
require('../harness.js')(`const SNAPS=${JSON.stringify(SNAPS)};`+String.raw`
(()=>{
let now=Date.now();
Date.now=()=>now;
const SEEDS=${SEEDS},PART='${PART}';
const drain=()=>{while(s.dlg.length)act('dlgok')};
const check=(ok,message)=>{if(!ok)throw Error(message)};
const round=x=>Number(x.toFixed(1));
const realRandom=Math.random;

// Стан першого етапу після відкриття кухні: той самий, що в tests/sim/kitchen-orders.js.
const setup=({smoke=false,hp=8,fish=30}={})=>{
  s=fresh();popB='';orderResumeRequired=false;
  Object.assign(s.tabs,{tower:1,kitchen:1,hero:1});s.tab='tower';s.tt='kitchen';
  Object.assign(s.f,{looked:1,zinovii:1,people:1,tracks:1,rats:1,crab1:1});
  s.mst.zinovii=1;s.b.hearth=1;if(smoke)s.b.smoke=1;
  s.c.cook=5;s.rcp={ash:1,soup:1,pie:1};s.r.fish=fish;s.r.wood=60;s.r.scrap=30;s.r.prov=10;
  s.h.lvl=4;s.h.a.con=3;s.h.k.melee=2;s.h.hp=hp;
  giveI('oar');s.lastAct=now;
};
const wait=(seconds,newCatch=0)=>{for(let n=0;n<seconds;n++){now+=1000;s.lastAct=now;produce(1);if(newCatch&&n%20===19)add('fish',newCatch);kitchenOrderTick();quietPotTick()}};

// Бойовий бот штатного harness плюс правило їжі: смачна порція першою, нижче 40% HP, 1 ОД.
const basic=act;
let eaten=0;
const fight=(seed)=>{
  Math.random=rng(seed);eaten=0;
  let rounds=0;
  act=(a,i)=>{
    if(s.cb)rounds=Math.max(rounds,s.cb.round||0);
    if(s.cb&&a.startsWith('c_')&&s.cb.ap>=1&&s.h.hp<maxHP()*.4){
      const id=['ash_t','ash'].find(beltHas);
      if(id){eaten++;return basic('c_item',id)}
    }
    return basic(a,i);
  };
  const w0=s.c.wins||0;
  botFight(400);act=basic;Math.random=realRandom;
  return {won:(s.c.wins||0)>w0,rounds,endHP:round(s.h.hp)};
};
const begin=(enc,seed)=>{
  if(enc==='siege'){
    s.f.mlaNote=1;s.f.mlaT=s.play;Math.random=rng(seed);raidCheck();
    check(s.dlg[0]?.title==='Перша облога','штатний вступ в облогу');act('raidGo');
  }else{Math.random=rng(seed);startFight(enc,'S:'+enc)}
  check(s.cb,'бій почався: '+enc);
};
const belt=items=>{for(const [id,n] of items){giveI(id,n);if(!s.belt.includes(id))s.belt.push(id)}};

const summary=(rows)=>{
  const n=rows.length,w=rows.filter(r=>r.won);
  return {wins:w.length+'/'+n,eaten:round(rows.reduce((a,r)=>a+r.eaten,0)/n),
    endHP:w.length?round(w.reduce((a,r)=>a+r.endHP,0)/w.length):0,rounds:round(rows.reduce((a,r)=>a+r.rounds,0)/n)};
};

/* A. Ізольований бій. Порції ДОДАНІ в пояс без приготування — це не оцінка доступності їжі,
   а лише питання «чи важить 12 чи 18 HP за 1 ОД у цьому бою». */
if(PART.includes('A')){
  console.log('## A. Ізольований бій, порції додано в пояс (герой рів. 4, весло, макс. HP '+(setup(),maxHP())+')');
  for(const enc of ['siege','drown1','poolcrab'])for(const hp of [8,16,39]){
    for(const kit of [[],[['ash',1]],[['ash_t',1]],[['ash',2]],[['ash_t',2]]]){
      const rows=[];
      for(let seed=1;seed<=SEEDS;seed++){setup({hp});belt(kit);begin(enc,seed);rows.push({...fight(seed),eaten})}
      console.log(JSON.stringify({enc,startHP:hp,belt:kit.map(k=>k[1]+'×'+k[0]).join('+')||'—',...summary(rows)}));
    }
  }
}

/* B. Юшка між боями: справжній ланцюжок «утопленик → юшка → 120 с → облога».
   Юшку додано так само, як в A; час і регенерацію рахує гра. */
if(PART.includes('B')){
  console.log('## B. Утопленик → юшка (звичайна / смачна) → 120 с → перша облога');
  for(const hp of [39])for(const kit of [[],[['ash',1]],[['ash_t',1]]])for(const soup of ['—','soup','soup_t']){
    const rows=[];let hpSiege=0,hpAfter=0;
    for(let seed=1;seed<=SEEDS;seed++){
      setup({hp});belt(kit);begin('drown1',seed);const first=fight(seed);drain();
      if(!first.won){rows.push({won:false,eaten:0,rounds:0,endHP:0,first:false});continue}
      hpAfter+=s.h.hp;
      if(soup!=='—'){giveI(soup,1);act('use',soup)}
      wait(120);hpSiege+=s.h.hp;
      begin('siege',seed+100);rows.push({...fight(seed+100),eaten,first:true});
    }
    const ok=rows.filter(r=>r.first).length;
    console.log(JSON.stringify({startHP:hp,drownBelt:kit.map(k=>k[1]+'×'+k[0]).join('+')||'—',soup,drownWins:ok+'/'+SEEDS,hpAfterDrown:ok?round(hpAfter/ok):0,hpAtSiege:ok?round(hpSiege/ok):0,
      siege:summary(rows.filter(r=>r.first))}));
  }
}

/* C. Приготування за ігровим часом. Звичайне — чинні act('cookp') і замовлення.
   «Тихий жар» емулюється тут: чинна ціна DISH понад резерв на початку, смачна порція через T с.
   Ручну мінігру (10 с, до двох смачних) не моделюємо: результат залежить від гравця; наводимо межі. */
const quiet=(id,T)=>({id,T,until:0,ready:0,left:0});
const quietTick=(q)=>{
  if(q.until&&now>=q.until){q.until=0;q.ready++}
  if(!q.until&&q.left){const D=DISH.find(d=>d.id===q.id);
    if(!Object.keys(D.c).some(k=>reserveAvailable('kitchenOrder',k,s.r[k])<D.c[k])){pay(D.c);q.left--;q.until=now+q.T*1000}}
};
const waitQ=(q,seconds,newCatch)=>{for(let n=0;n<seconds;n++){now+=1000;s.lastAct=now;produce(1);if(newCatch&&n%20===19)add('fish',newCatch);quietTick(q)}};
if(PART.includes('C')){
  console.log('## C. Скільки готових порцій за вікно підготовки (риба 30, плавник 60; новий улов — +3 риби кожні 20 с)');
  for(const smoke of [false,true])for(const newCatch of [0,3])for(const id of ['ash','soup'])for(const win of [60,90,180]){
    const row={dish:id,smoke,newCatch:!!newCatch,window:win};
    // звичайне вручну: стільки, скільки дозволяє запас (ручні дії резервом не обмежені), але не більше 3
    setup({smoke,hp:39});for(let n=0;n<3;n++)act('cookp',id);row.manualNow=s.inv[id]||0;
    // звичайне замовлення 3 порції (чинний код)
    setup({smoke,hp:39});kitchenPlanTick();act('kitchenSetupTalk');drain();act('kitchenSetup');check(s.f.kitchenEquipped,'облаштування');
    act('kitchenOrder',id+':3');wait(win,newCatch);row.order=(s.kitchenOrder?.ready||0);row.fishLeft=round(s.r.fish);
    for(const T of [30,45,60]){
      setup({smoke,hp:39});const q=quiet(id,T);q.left=3;quietTick(q);waitQ(q,win,newCatch);
      row['quiet'+T]=q.ready;row['fish'+T]=round(s.r.fish);
    }
    console.log(JSON.stringify(row));
  }
}

/* D. Вартість у HP на одиницю сировини й часу (розрахунок із чинних IT і DISH). */
if(PART.includes('D')){
  console.log('## D. HP на рибу й на хвилину');
  for(const id of ['ash','soup']){
    const D=DISH.find(d=>d.id===id),fish=D.c.fish,hp=x=>IT[x].v||IT[x].regen[0];
    const rows={
      'звичайне вручну (1 порція, миттєво)':[hp(id),1,0],
      'мінігра q>=2 (2 звичайні, 10 с)':[2*hp(id),1,10],
      'мінігра q>=3 (2 смачні, 10 с)':[2*hp(id+'_t'),1,10],
      'замовлення (1 звичайна, 30 с)':[hp(id),1,30],
      'тихий жар 30 с (1 смачна)':[hp(id+'_t'),1,30],
      'тихий жар 45 с (1 смачна)':[hp(id+'_t'),1,45],
      'тихий жар 60 с (1 смачна)':[hp(id+'_t'),1,60]};
    for(const [k,[h,n,t]] of Object.entries(rows))
      console.log(JSON.stringify({dish:id,method:k,hp:h,hpPerFish:round(h/(fish*n)),hpPerMin:t?round(h*60/t):'—'}));
  }
}
/* F. Справжній тихий жар після P4.6.4d (не емуляція): великий казан хранителя й смачне замовлення Зиновію,
   окремо й паралельно, з тими самими станами, що в C. */
if(PART.includes('F')){
  console.log('## F. Справжній тихий жар: готові смачні порції за вікно (3 замовлені / 3 по черзі на великому казані)');
  const prep=(smoke)=>{setup({smoke,hp:39});kitchenPlanTick();act('kitchenSetupTalk');drain();act('kitchenSetup');
    s.quiet={soup:1,ash:1};while(s.dlg.length)act('dlgok')};
  for(const smoke of [false,true])for(const newCatch of [0,3])for(const win of [60,90,180]){
    const row={smoke,newCatch:!!newCatch,window:win};
    prep(smoke);act('kitchenOrder','soup:3:t');wait(win,newCatch);row.zinovii=(s.kitchenOrder?.ready||0);
    prep(smoke);for(let n=0;n<win;n++){if(!s.quietPot&&(s.inv.soup_t||0)<3)act('quietCook','soup');wait(1,0);if(newCatch&&n%20===19)add('fish',newCatch)}row.hero=s.inv.soup_t||0;
    prep(smoke);act('kitchenOrder','soup:3:t');for(let n=0;n<win;n++){if(!s.quietPot&&(s.inv.soup_t||0)<3)act('quietCook','soup');wait(1,0);if(newCatch&&n%20===19)add('fish',newCatch)}
    row.both=(s.inv.soup_t||0)+(s.kitchenOrder?.ready||0);row.fishLeft=round(s.r.fish);
    console.log(JSON.stringify(row));
  }
}
/* G. Бойові бонуси блоку 2 на справжніх знімках етапу I. Бонуси додано напряму (fxAdd), без приготування. */
if(PART.includes('G')){
  console.log('## G. Бойові бонуси на знімках (пояс порожній, якщо не сказано інше)');
  const KITS={'—':[],'ash у поясі':'ash','Бадьорість':[['ap1',1]],'захист 6':[['guard',6]],'захист 9':[['guard',9]],
    'перший крок':[['step',1]],'влучність +10':[['aim',10]],'влучність +15':[['aim',15]],'захист 6 + влучність 10 + Бадьорість':[['guard',6],['aim',10],['ap1',1]]};
  const seen=new Set();
  for(const S of SNAPS){const key=S.enc+':'+Math.round(S.s.h.hp);if(seen.has(key))continue;seen.add(key);
    for(const [name,kit] of Object.entries(KITS)){
      const rows=[];let hpLost=0;
      for(let seed=1;seed<=SEEDS;seed++){
        s=JSON.parse(JSON.stringify(S.s));setGrid(s.cb);
        if(kit==='ash')belt([['ash',1]]);
        else if(kit.length){s.h.fx={};for(const [id,p] of kit)fxAdd({id,p,left:1,w:1});const cb=s.cb;s.cb=null;const l=fxFightStart(cb);s.cb=cb;}
        const hp0=s.h.hp;const r=fight(seed);rows.push({...r,eaten});if(r.won)hpLost+=hp0-r.endHP;
      }
      const w=rows.filter(r=>r.won).length;
      console.log(JSON.stringify({route:S.route,enc:S.enc,min:round(S.t/60),hp:round(S.s.h.hp)+'/'+maxHP(),ranged:S.s.eq.ranged||'—',kit:name,...summary(rows),hpLost:w?round(hpLost/w):'—'}));
    }
  }
}
/* H. Дослідницькі страви: справжня ціна, справжні дії з відновленням, варіанти параметрів.
   Варіанти параметрів міняються лише в цьому сценарії. */
if(PART.includes('H')){
  console.log('## H. Дослідницькі страви: ІЗОЛЬОВАНА віддача однієї оплати (без повного потоку економіки й часу мінігри; q≥2/q≥3 задано напряму)');
  const VAR={
    'сніданок А: 1 пров.+2 пл., 6/8 зар., ситість 3/2':['breakfast',{prov:1,wood:2},6,8],
    'сніданок Б: 2 пров.+2 пл., 6/8':['breakfast',{prov:2,wood:2},6,8],
    'пайок А: 2 риби+1 пров., 8/12':['ration',{fish:2,prov:1},8,12],
    'пайок Б: 2 риби+1 пров., 5/8':['ration',{fish:2,prov:1},5,8]};
  // Еквівалент провізії за потоком коптильні: 1 провізія = 2 риби + 1 плавник.
  const eq=c=>({fish:(c.fish||0)+2*(c.prov||0),wood:(c.wood||0)+(c.prov||0)});
  const base={breakfast:{c:{...DISH.find(d=>d.id==='breakfast').c},n:IT.breakfast.fx.left,t:IT.breakfast_t.fx.left},
    ration:{c:{...DISH.find(d=>d.id==='ration').c},n:IT.ration.fx.left,t:IT.ration_t.fx.left}};
  for(const [name,[id,cost,nl,tl]] of Object.entries(VAR)){
    DISH.find(d=>d.id===id).c=cost;IT[id].fx.left=nl;IT[id+'_t'].fx.left=tl;
    for(const [how,q] of [['звично, 1 звичайна',0],['мінігра q≥2, 2 звичайні',2],['мінігра q≥3, 2 смачні',3]]){
      setup({hp:39});Object.assign(s.f,{rod:1,wreck:1,kitchenEquipped:1});s.tab='shore';s.r.fish=10;s.b.cellar=1;s.r.scrap=0;s.r.prov=10;s.r.wood=40;
      const r0={...s.r};pay(DISH.find(d=>d.id===id).c);cookDone(id,q);while(s.dlg.length)act('dlgok');
      const item=q>=3?id+'_t':id,n=s.inv[item]||0;let extra=0,acts=0,sec=0;
      for(let k=0;k<n;k++){s.h.fx={};act('use',item);
        while(s.h.fx[id==='breakfast'?'catch':'salvage']?.left>0&&acts<200){const before=id==='breakfast'?s.r.fish:s.r.scrap;
          act(id==='breakfast'?'fishing':'scrapw');acts++;const cd=id==='breakfast'?3:2;now+=cd*1000;sec+=cd;s.cd={};
          extra+=(id==='breakfast'?s.r.fish:s.r.scrap)-before-(id==='breakfast'?wolf():1+(s.rs.metal?1:0)+(s.h.ft.thrifty?1:0)+(has('rake')?1:0));}}
      const e=eq(cost);
      console.log(JSON.stringify({variant:name,how,portions:n,extra:round(extra),actions:acts,seconds:sec,costEq:e,net:id==='breakfast'?round(extra-e.fish)+' риби, −'+e.wood+' пл.':'+'+round(extra)+' брухту за '+e.fish+' риби й '+e.wood+' пл.'}));
    }
    const B=base[id];DISH.find(d=>d.id===id).c=B.c;IT[id].fx.left=B.n;IT[id+'_t'].fx.left=B.t;
  }
}
/* I. Влучність: бот-стрілець (стріляє, коли може) на знімках з пращею; комбінації бойових страв за справжньою ціною. */
if(PART.includes('I')){
  console.log('## I. Стрілець і комбінації бойових страв. Страви «зварено» в стані знімка: ціна DISH списується з його запасів (смачні — як мінігра q≥3, дві порції за оплату). Якщо сировини чи ситості бракує — набір позначено недосяжним, а не активним.');
  const shooter=(seed)=>{Math.random=rng(seed);let shots=0,hits=0,g=0;const w0=s.c.wins||0;
    while(s.cb&&g++<400){const c=s.cb;render();const al=alive(c).filter(x=>!x.hid);if(!al.length){act('c_end');continue}
      if(s.h.hp<maxHP()*.4&&c.ap>=1){const id=['ash_t','ash'].find(beltHas);if(id){act('c_item',id);continue}}
      if(!rangedW()&&s.eq.ranged&&c.ap>=swAP()+shotAP()&&al.some(u=>canShootAny(u))&&!al.some(u=>dist(c.hx,c.hy,u.x,u.y)<=1)){act('c_hand');continue}
      const sh=al.filter(u=>canShoot(u)&&c.ap>=shotAP());
      if(sh.length){const u=sh.reduce((a,b)=>a.hp<=b.hp?a:b);c.sel=c.u.indexOf(u);const hp=u.hp;shots++;act('c_shoot');if(u.hp<hp)hits++;continue}
      let u=al.reduce((a,b)=>dist(c.hx,c.hy,a.x,a.y)<=dist(c.hx,c.hy,b.x,b.y)?a:b);c.sel=c.u.indexOf(u);
      if(!meleeActive()&&inReach(u)&&c.ap>=swAP()+wAP()){act('c_hand');continue}
      if(meleeActive()&&inReach(u)&&c.ap>=wAP()){act('c_atk');continue}
      if(HERO_STANCES.guard.open()&&c.ap>=1&&!c.guard){act('c_guard');continue}
      act('c_end')}
    Math.random=realRandom;return {won:(s.c.wins||0)>w0,endHP:round(s.h.hp),shots,hits}};
  const KITS={'—':[],'пряна камбала (+10)':['spicedflounder'],'смачна пряна камбала (+10, 2 бої)':['spicedflounder_t'],
    'бульйон + коржики + камбала':['broth','fishcake','spicedflounder'],'смачні бульйон + коржики + камбала':['broth_t','fishcake_t','spicedflounder_t'],
    'бульйон + пиріг (Бадьорість)':['broth','pie']};
  const seen=new Set();
  for(const S of SNAPS){if(!S.s.eq.ranged)continue;const key=S.enc+':'+Math.round(S.s.h.hp);if(seen.has(key))continue;seen.add(key);
    for(const [name0,kit] of Object.entries(KITS))for(const grant of [false,true]){
      const name=name0+(grant?' [сировину надано, ізольовано]':'');
      if(grant&&!kit.length)continue;
      const rows=[];let shots=0,hits=0;
      for(let seed=1;seed<=SEEDS;seed++){
        s=JSON.parse(JSON.stringify(S.s));const cb=s.cb;s.cb=null;s.h.fx={};s.f.kitchenEquipped=1;s.h.hp=maxHP();
        if(grant)for(const id of kit){const D=DISH.find(d=>d.id===foodBase(id));for(const k in D.c)s.r[k]+=D.c[k];for(const k in D.it||{})giveI(k,D.it[k])}
        // Реальна оплата з запасів знімка; камбала й солонець — інгредієнти, яких у знімку може не бути.
        let miss='';
        for(const id of kit){const base=foodBase(id),D=DISH.find(d=>d.id===base),tasty=id!==base;
          if(!has(id)){if(!afford(D.c,D.it)){miss=miss||'бракує сировини: '+base;continue}pay(D.c,D.it);if(tasty){giveI(id,2)}else giveI(id,1)}
          act('use',id);while(s.dlg.length)act('dlgok');
          const fx=itemFx(id);if(!fx||s.h.fx[fx.id]?.p!==fx.p||s.h.fx[fx.id]?.left!==fx.left)miss=miss||'не активувався: '+id+' (ситість '+satietyUsed()+'/'+satietyCap()+')'}
        if(miss){rows.push({won:false,endHP:0,eaten:0,rounds:0,miss});continue}
        s.h.hp=S.s.h.hp;s.cb=cb;setGrid(s.cb);const ap0=s.cb.ap,hadAp=!!s.h.fx.ap1;const log=fxFightStart(s.cb);if(hadAp&&s.cb.ap!==ap0+1)throw Error('Бадьорість не додала ОД');
        for(const id of kit){const fx=itemFx(id);if(fx.id==='guard'&&s.cb.shield!==fx.p||fx.id==='aim'&&s.cb.aim!==fx.p||fx.id==='step'&&!s.cb.freeStep)throw Error('ефект не застосовано в бою: '+id)}
        const r=shooter(seed);rows.push({...r,eaten:0,rounds:0});shots+=r.shots;hits+=r.hits;
      }
      const w=rows.filter(r=>r.won),miss=rows.find(r=>r.miss)?.miss;
      if(miss){console.log(JSON.stringify({route:S.route,enc:S.enc,hp:round(S.s.h.hp),kit:name,unavailable:miss}));continue}
      if(!grant&&kit.length)console.log(JSON.stringify({route:S.route,enc:S.enc,hp:round(S.s.h.hp),kit:name,reachable:'досяжно з запасів знімка'}));
      console.log(JSON.stringify({route:S.route,enc:S.enc,hp:round(S.s.h.hp),kit:name,wins:w.length+'/'+rows.length,endHP:w.length?round(w.reduce((a,r)=>a+r.endHP,0)/w.length):0,hitRate:shots?round(hits/shots*100)+'%':'—',shots:round(shots/rows.length)}));
    }
  }
  // Ціна наборів (сировина): бульйон 4 риби+2 пл., коржики 3 риби+1 пров., камбала 1 камбала+1 солонець+1 пл.
  console.log(JSON.stringify({cost:'бульйон+коржики+камбала',fish:7,wood:3,prov:1,flounder:1,saltwort:1,satiety:6}));
}
if(PART.includes('E')){
  console.log('## E. Справжні знімки боїв після відкриття кухні (порції ДОДАНО в пояс до знімка; HP, рівень і спорядження — зі знімка)');
  for(const S of SNAPS){
    const h=S.s.h;
    for(const kit of [[],[['ash',1]],[['ash_t',1]],[['ash',2]],[['ash_t',2]]]){
      const rows=[];
      for(let seed=1;seed<=SEEDS;seed++){
        s=JSON.parse(JSON.stringify(S.s));setGrid(s.cb);belt(kit);rows.push({...fight(seed),eaten});
      }
      console.log(JSON.stringify({route:S.route,enc:S.enc,min:round(S.t/60),lvl:h.lvl,hp:round(h.hp)+'/'+maxHP(),fish:Math.round(S.s.r.fish),
        belt:kit.map(k=>k[1]+'×'+k[0]).join('+')||'—',...summary(rows)}));
    }
  }
}
})();
`);
