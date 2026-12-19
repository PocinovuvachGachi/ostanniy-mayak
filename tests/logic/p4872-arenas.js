/* P4.8.7.2: модульна процедурна генерація арен — чистота, детермінізм, каталог, справедливість, резерв,
   життєвий цикл (огляд → reload → старт, поразка, відступ, перемога, популяція, III), історія, збереження й бої. */
require('../harness')(`(()=>{
let fails=0;const A=(ok,m)=>{if(!ok){fails++;console.log('FAIL',m)}};const json=JSON.stringify;
const indep=__req(${JSON.stringify(require('path').join(__dirname,'lib','arena-indep.js'))}).check;
const foesOf=enc=>enc.e.map(([t])=>({fly:!!EN[t].fly}));
const rejects=f=>{try{f();return false}catch(e){return true}};
function base(){s=fresh();Object.assign(s.f,{crab1:1,looked:1,tideSeen:1});s.tabs.hero=1;s.floors.work=1;s.eq.weapon='oar';s.h.lvl=6;s.h.hp=maxHP();s.dlg=[];NOGAP=1;s.tab='shore';s.dbgTide='low';s.tideEpoch=Date.now()-(TIDE_LOW_START+30)*1000;terrLookSel=''}
const ZONES=Object.keys(AGEN_PROF);

/* 1. Чистота й детермінізм: без Math.random, без s, ENC незмінний; той самий вхід — той самий результат. */
{const enc=ENC.t_pools2,inp={zone:'pools',rank:2,enc,seed:123,v:AGEN_V,comp:'pools_maze'},encBefore=json(ENC);
  const R0=Math.random,S0=s;let calls=0,L1,L2;Math.random=()=>{calls++;return R0()};
  s=new Proxy({},{get(){throw Error('генератор читає s')},set(){throw Error('генератор пише s')}});
  try{L1=arenaGenerate(inp);L2=arenaGenerate({...inp})}finally{s=S0;Math.random=R0}
  A(L1&&json(L1)===json(L2)&&!calls,'детермінізм без Math.random і без стану гри');
  A(json(ENC)===encBefore,'ENC незмінний');
  const L3=arenaGenerate({...inp,seed:124});A(json(L3.map)!==json(L1.map)||json(L3.positions)!==json(L1.positions),'інший seed — інша арена');
  A(rejects(()=>arenaGenerate({...inp,v:AGEN_V+1})),'невідома версія');
  A(rejects(()=>arenaGenerate({...inp,rank:1})),'композиція II не дозволена в I');
  A(rejects(()=>arenaGenerate({...inp,rank:3})),'у III лише власна композиція');
  A(arenaAllowed('pools',1).length===2&&arenaAllowed('pools',2).length===5&&arenaAllowed('pools',3).length===1,'дозволені 2/5/1');
  A(L1.meta.deco===agHash(123,'deco')&&L1.meta.seed===123&&L1.meta.v===AGEN_V&&L1.a==='pools','метадані')}

/* 2. Каталог: 30 правил + 6 мотивів III; кожна композиція дає валідні арени; кути входу, схеми, повороти. */
{const sides={},schemes={},seen=new Set();let n=0;
  for(const zone of ZONES)for(const rank of [1,2,3]){const enc=ENC['t_'+zone+rank];
    for(const comp of arenaAllowed(zone,rank)){seen.add(comp);for(let i=0;i<12;i++){const L=arenaGenerate({zone,rank,enc,seed:i*977+rank,comp});n++;
      if(!L){A(false,'немає арени '+comp);continue}
      const B=indep(L,foesOf(enc));A(!B.length,comp+' незалежна перевірка: '+B.join(', '));
      A(L.positions.length===enc.e.length&&L.meta.comp===comp,comp+' склад і композиція');
      sides[L.meta.side]=1;schemes[L.meta.scheme]=1;if(enc.e.length===1)A(L.meta.scheme!=='split',comp+' розділена група для одного ворога');
      const P=prepareArena(enc,L);A(P.e.every((e,k)=>e[0]===enc.e[k][0]),'порядок учасників')}}}
  A(seen.size===36&&Object.values(AGEN_COMP).filter(c=>c.iii).length===6,'30 + 6 композицій');
  A(Object.keys(sides).sort().join()==='B,L,R,T','вхід з різних боків');
  A(Object.keys(schemes).sort().join()==='ambush,defend,front,split','чотири схеми старту')}

/* 3. Зважена історія: недавні — рідше, давно не бачені — частіше, усі дозволені мають ненульову вагу. */
{const cnt=(hist)=>{const c={};for(let i=0;i<3000;i++){const k=arenaPickComp('nests',2,hist,agHash('h',i));c[k]=(c[k]||0)+1}return c};
  const free=cnt([]),rec=cnt(['nests_ledge','nests_ledge','nests_foot']);
  A(Object.values(free).every(v=>v>450&&v<750),'без історії — рівномірно '+json(free));
  A(rec.nests_ledge<rec.nests_corr/2&&rec.nests_foot<rec.nests_corr&&rec.nests_ledge>0,'недавні рідше, але можливі '+json(rec));
  A(arenaPickComp('nests',3,['x'],1)==='nests_crown','III — свій мотив')}

/* 4. Строгий валідатор відкидає порушення. */
{const enc=ENC.t_pools2,L=arenaGenerate({zone:'pools',rank:2,enc,seed:9,comp:'pools_dry'}),ok=arenaCheck(L,enc,{zone:'pools',rank:2});A(ok.ok,'базова арена валідна');
  const bad=(f,m)=>{const X=JSON.parse(json(L));f(X);const V=arenaCheck(X,enc,{zone:'pools',rank:2});A(!V.ok,'відкинуто: '+m);A(indep(X,foesOf(enc)).length>0||m==='частка','незалежно відкинуто: '+m)};
  bad(X=>{X.positions[0]=[X.h[0]+1,X.h[1]]},'ворог поруч');
  bad(X=>{X.positions[1]=X.positions[0].slice()},'дубль');
  bad(X=>{const[x,y]=X.positions[0];X.map[y]=X.map[y].slice(0,x)+'#'+X.map[y].slice(x+1)},'ворог у скелі');
  bad(X=>{X.map=X.map.map(r=>r.replace('E','.'))},'без виходу');
  bad(X=>{const[x,y]=X.h;X.map[y]=X.map[y].slice(0,x)+'~'+X.map[y].slice(x+1)},'герой у воді');
  bad(X=>{const[x,y]=X.h;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const yy=y+dy,xx=x+dx;if((dx||dy)&&X.map[yy]&&X.map[yy][xx]&&X.map[yy][xx]!=='E')X.map[yy]=X.map[yy].slice(0,xx)+'#'+X.map[yy].slice(xx+1)}},'герой замурований');
  bad(X=>{X.map=X.map.map(r=>r+'........')},'розмір поза межами')}

/* 5. Вичерпання спроб і детермінований резерв для кожної з 18 зон: той самий склад і мотив, строга перевірка. */
for(const zone of ZONES)for(const rank of [1,2,3]){const enc=ENC['t_'+zone+rank];
  for(const comp of arenaAllowed(zone,rank)){const L=arenaGenerate({zone,rank,enc,seed:77,comp,forceFail:1});
    A(L&&L.meta.fallback>0&&L.meta.comp===comp&&L.meta.tries===AGEN_TRIES,zone+rank+' '+comp+' резерв після вичерпання');
    A(L&&arenaCheck(L,enc,{zone,rank}).ok&&!indep(L,foesOf(enc)).length,zone+rank+' '+comp+' резерв валідний');
    const L2=arenaGenerate({zone,rank,enc,seed:78,comp,forceFail:1});A(L2&&json(L2.map)===json(L.map)&&json(L2.positions)===json(L.positions),zone+rank+' резерв детермінований')}
  A(arenaGenerate({zone,rank,enc,seed:5,tries:0,comp:arenaAllowed(zone,rank)[0]}).meta.fallback>0,zone+rank+' нуль спроб — одразу резерв')}

/* 6. Розширюваність: синтетичні 25×17 для всіх композицій (не продукційний баланс). */
for(const zone of ZONES)for(const rank of [2,3]){const enc=ENC['t_'+zone+rank];for(const comp of arenaAllowed(zone,rank)){
  const L=arenaGenerate({zone,rank,enc,seed:31,comp,size:[25,17],big:1});
  A(L&&L.map.length===17&&L.map[0].length===25&&!indep(L,foesOf(enc),{big:1}).length,comp+' 25×17')}}

/* 7. Декор не змінює тактичну розкладку; пікселі декору — лише на чистій землі. */
{const enc=ENC.t_pools2,L=arenaGenerate({zone:'pools',rank:2,enc,seed:41,comp:'pools_dry'}),G=arenaCbMeta(L.meta);
  const b1=arenaBuf('pools',L.map,{...G,deco:1}),b2=arenaBuf('pools',L.map,{...G,deco:2});let diff=0,outside=0;const C=24,W=L.map[0].length*C;
  for(let i=0;i<b1.p.length;i++)if(b1.p[i]!==b2.p[i]){diff++;const px=i%b1.W,py=Math.floor(i/b1.W),cx=Math.floor(px/(b1.W/L.map[0].length)),cy=Math.floor(py/(b1.H/L.map.length));if(L.map[cy][cx]!=='.')outside++}
  A(diff>0&&!outside,'декор змінює лише пікселі чистої землі ('+diff+'/'+outside+')');
  A(json(arenaBuf('pools',L.map,G).p)===json(arenaBuf('pools',L.map,G).p),'оформлення детерміноване');
  A(arenaCheck(L,enc,{zone:'pools',rank:2}).ok,'тактика не залежить від декору')}

/* P4.8.7.5: один обрізаний вид для тексту і пікселів; приховані дані не впливають на результат. */
{const L={map:['.......','.......','Ep+..v.','~#m....','.......','.......'],h:[1,2],
    positions:[[5,2]],objects:[{id:'cargo',x:5,y:1}],meta:{zone:'pools',entry:{x:0,y:2},seed:1,slots:[[5,3]]}};
  const V=arenaLookView(L),words=arenaLookText(V);
  A(['суха ділянка','вода','старий настил','низька Мла','скеля','низьке укриття','Далі не видно.'].every(x=>words.includes(x))&&!words.includes('водорості'),'лише видима місцевість і укриття у підписі');
  const changed={...L,map:L.map.map(row=>row.slice(0,3)+'####'),positions:[[6,1],[4,3]],objects:[{id:'treasure'}],
    meta:{...L.meta,seed:99,slots:[],comp:'spoiler'},scenario:{waves:[{x:4}],reward:999}};
  const V2=arenaLookView(changed);
  A(json(V2)===json(V)&&arenaLookText(V2)===words&&json(arenaLookBuf(V2).p)===json(arenaLookBuf(V).p),'далека мапа, вороги, предмети, події й винагороди не змінюють огляд');
  const m=[...L.map];m[1]='v'+m[1].slice(1);
  const seen=arenaLookView({...L,map:m});
  A(arenaLookText(seen).includes('слизькі водорості')&&json(arenaLookBuf(seen).p)!==json(arenaLookBuf(V).p),'видима зміна потрапляє і в підпис, і на мапу')}

/* 8. Життєвий цикл I: огляд → повтор → reload → старт → поразка → відступ → перемога → популяція → новий цикл. */
{base();const o=terrS('pools');let gc=0;const G0=arenaGenerate;arenaGenerate=(...a)=>{gc++;return G0(...a)};
  A(terrCanLook('pools',1)&&!o.lay,'огляд доступний, розкладки ще немає');
  act('bpop','tz:pools');const unchanged=()=>json([s.h,s.inv,s.eq,s.f,s.arenaHist,s.cb]);const prev=unchanged();act('terrLook','pools:1');A(unchanged()===prev&&!o.lay[1].started,'огляд не починає бій, не змінює сили й запаси');const L=o.lay&&o.lay[1];A(L&&L.gen===0&&gc===1,'огляд створив одну розкладку');
  const pop=terrPopHTML('tz:pools'),look=pop.slice(pop.indexOf('terr-look'));
  A(/terr-look/.test(pop)&&!/(Краб|краб|crab|data-x|data-y)/.test(look),'огляд без позицій і видів ворогів');
  act('terrLook','pools:1');A(!terrLookSel,'закрити огляд');act('terrLook','pools:1');act('bpop','tz:pools');act('bpop','tz:pools');
  A(json(o.lay[1])===json(L)&&gc===1,'повторний огляд і закриття картки не створюють нової');
  const snap=json(s);const gi=localStorage.getItem;localStorage.getItem=()=>snap;load();localStorage.getItem=gi;
  const o2=terrS('pools');A(json(o2.lay[1])===json(L)&&gc===1,'reload зберігає розкладку');
  act('terrGo','pools:1');let c=s.cb;A(c&&json(c.map)===json(L.map)&&c.hx===L.h[0]&&c.hy===L.h[1]&&json(c.u.filter(u=>u.ai).map(u=>[u.x,u.y]))===json(L.positions)&&c.gen.comp===L.meta.comp,'старт = огляд');
  A(c.map!==o2.lay[1].map,'бій має власну копію карти');A(json(s.arenaHist.pools)===json([L.meta.comp]),'історія: один запис');
  const map0=json(o2.lay[1].map);arenaWrite(c,L.meta.entry.x===0?1:L.meta.entry.x,L.meta.entry.y,'#');A(json(o2.lay[1].map)===map0,'зміни бою не торкаються збереженої розкладки');
  s.h.hp=0;act('c_end');s.dlg=[];A(!s.cb&&!o2.gen&&json(o2.lay[1].map)===map0,'поразка: та сама розкладка');
  s.h.hp=maxHP();act('terrGo','pools:1');c=s.cb;A(c&&json(c.map)===map0&&s.arenaHist.pools.length===1,'повторна спроба: та сама арена, історія разово');
  c.hx=L.meta.entry.x;c.hy=L.meta.entry.y;act('c_flee');A(!s.cb&&json(o2.lay[1].map)===map0&&!o2.gen,'відступ: та сама розкладка, без нового таймера');
  A(!terrWhy('pools',1),'після відступу зона доступна');
  act('terrGo','pools:1');for(const u of s.cb.u.filter(u=>u.ai))u.hp=0;act('c_end');s.dlg=[];
  A(!s.cb&&o2.w1===1&&o2.gen===1&&!o2.lay[1],'перемога: новий цикл, стара розкладка відкинута');
  A(!!terrWhy('pools',1)&&!terrCanLook('pools',1),'зона закрита до відновлення популяції');
  act('terrLook','pools:1');act('terrGo','pools:1');A(!o2.lay[1]&&!s.cb,'заблоковану зону не оглядаємо й не генеруємо');
  o2.cyc=-1;act('terrLook','pools:1');const L2=o2.lay[1];A(L2&&L2.gen===1&&json(L2.map)!==map0,'наступний цикл — нова арена');
  A(gc===2,'генерація лише на огляді/першому вході ('+gc+')');
  // Спільне відновлення: огляд II, перемога в I закриває й II; наступний цикл — нова II.
  o2.w1=2;act('terrLook','pools:2');const Z2=json(o2.lay[2].map);act('terrGo','pools:1');for(const u of s.cb.u.filter(u=>u.ai))u.hp=0;act('c_end');s.dlg=[];
  A(!o2.lay[2]&&!!terrWhy('pools',2),'спільне відновлення закриває й другу зону');o2.cyc=-1;act('terrLook','pools:2');A(o2.lay[2]&&json(o2.lay[2].map)!==Z2,'нова II в наступному циклі');
  // Активний бій: reload продовжує точний стан, без повторної генерації.
  act('terrGo','pools:2');c=s.cb;const gc0=gc;c.hx=c.hx;render();const cbk=c=>json([c.map,c.hx,c.hy,c.ap,c.gen,c.u.map(u=>[u.t,u.x,u.y,u.hp,u.trait||''])]),cb0=cbk(s.cb);const sn=json(s);localStorage.getItem=()=>sn;load();localStorage.getItem=gi;
  A(s.cb&&cbk(s.cb)===cb0&&gc===gc0,'reload активного бою — той самий стан, без генерації');render();A(gc===gc0,'рендер не генерує');
  s.h.hp=0;act('c_end');s.dlg=[];arenaGenerate=G0}

/* 9. III: розкладка до перемоги, винагорода рівно раз, після перемоги зона недоступна. */
{base();const o=terrS('pools');o.w1=3;o.w2=2;s.dbgTide='high';act('terrLook','pools:3');const L=o.lay&&o.lay[3];A(L&&L.meta.comp==='pools_slab','III — мотив плаского каменя');
  act('terrGo','pools:3');s.h.hp=0;act('c_end');s.dlg=[];A(json(o.lay[3])===json({...L,started:1})||json(o.lay[3].map)===json(L.map),'III: поразка зберігає розкладку');
  s.h.hp=maxHP();const sh=s.inv.cshell||0;act('terrGo','pools:3');for(const u of s.cb.u.filter(u=>u.ai))u.hp=0;act('c_end');s.dlg=[];
  A(o.done&&!o.lay[3]&&(s.inv.cshell||0)===sh+4,'III: нагорода рівно раз');act('terrLook','pools:3');act('terrGo','pools:3');A(!s.cb&&!o.lay[3]&&(s.inv.cshell||0)===sh+4,'III після перемоги не повторюється')}

/* 10. Пошкоджене збереження: копія в arenaBad, розкладка відтворюється з її seed і композиції. */
{base();act('terrLook','pools:1');const L=json(terrS('pools').lay[1]);terrS('pools').lay[1].map[2]='!!';const sn=json(s),gi=localStorage.getItem,w=console.warn;let warned=0;console.warn=()=>{warned++};
  localStorage.getItem=()=>sn;load();localStorage.getItem=gi;console.warn=w;
  A(warned&&s.arenaBad&&s.arenaBad.length===1&&s.arenaBad[0].lay.map[2]==='!!','пошкоджену копію не стерто мовчки');
  A(json(terrS('pools').lay[1])===L,'відтворено ту саму розкладку');
  terrS('pools').lay[1]={gen:0,meta:{v:AGEN_V}};const sn2=json(s);console.warn=()=>{};localStorage.getItem=()=>sn2;load();localStorage.getItem=gi;console.warn=w;
  A(!terrS('pools').lay[1]&&s.arenaBad.length===2,'без метаданих — запис прибрано, копію збережено');terrLookSel='';act('terrLook','pools:1');const L3=terrS('pools').lay[1];A(L3&&L3.gen===0&&L3.meta.seed===JSON.parse(L).meta.seed,'той самий цикл і seed створюються заново')}

/* 11. Реальні бої в усіх 18 зонах: чинні вороги, зброя, вовк і еліта; без помилок, із завершенням. */
{let wins=0,done=0;for(const zone of ZONES)for(const rank of [1,2,3]){base();s.h.lvl=8;s.h.hp=maxHP();Object.assign(s.f,{zinovii:1,horpyna:1,drown1:1,rats:1,siege1:1});s.floors.gallery=1;s.localProgress.deck={openHatch:1};
    s.wolf={g:1e9,hurt:0,lt:Date.now(),sat:Date.now()+3600e3,tr:[]};const o=terrS(zone);o.w1=3;o.w2=rank===3?2:o.w2;if(rank===3)s.dbgTide='high';
    const sc=TERR[zone].sc;if(sc){s.localZone=sc}const ok=!terrWhy(zone,rank);terrLay(zone,rank,true);const L=o.lay[rank];
    startFight('t_'+zone+rank,'T:'+zone+':'+rank,L);const c=s.cb;if(!c){A(false,zone+rank+' бій не почався');continue}c.defer=1;
    const wolf=c.u.find(u=>u.t==='wolfpet');A(!!wolf,zone+rank+' вовк став поруч');A(arenaHeroSteps(c)>=2,zone+rank+' герою є куди ступити');
    if(rank===3)A(c.u.some(u=>u.ai)&&json(c.u.filter(u=>u.ai).map(u=>[u.x,u.y]))===json(L.positions),zone+rank+' позиції за розкладкою');
    try{botFight(400)}catch(e){A(false,zone+rank+' помилка бою '+e.message)}
    A(!s.cb,zone+rank+' бій завершився');done++;if(s.h.hp>1)wins++;s.dlg=[]}
  A(done===18,'18 боїв');console.log('реальні бої: завершено',done,'переможено',wins)}

/* Крайній вихід був першою клітинкою для вовка: герой має дійти й відступити своїми діями. */
{base();s.wolf={g:1e9,hurt:0,lt:Date.now(),sat:Date.now()+3600e3,tr:[]};
  const enc=ENC.t_pools1,L=arenaGenerate({zone:'pools',rank:1,enc,seed:0,comp:'pools_pond'});
  startFight('t_pools1','T:pools:1',L);
  const c=s.cb,{x,y}=L.meta.entry,wolf=c.u.find(u=>u.t==='wolfpet');
  A(x===c.hx&&y===c.hy+1,'фікстура: вихід одразу під героєм');
  A(wolf&&(wolf.x!==x||wolf.y!==y),'вовк приєднався, але не стоїть на виході');
  act('c_cell',x+','+y);A(c.hx===x&&c.hy===y&&c.round===0,'герой доходить до виходу до ходу ворогів');
  act('c_flee');A(!s.cb,'звичайна дія відступу завершує бій');s.cb=null}
/* 12. Фіксовані сценарії й прямий startFight без розкладки — без змін (той самий постачальник). */
{base();startFight('t_pools1','T:pools:1');A(json(s.cb.map)===json(ARENA.pools)&&!s.cb.gen,'фіксований постачальник для прямого старту');s.cb=null;
  base();startFight('crab1','crab1');A(json(s.cb.map)===json(ARENA.shore)&&s.cb.hx===1&&s.cb.hy===3,'сюжетний бій без змін');s.cb=null}
console.log('fails',fails)})()`);
