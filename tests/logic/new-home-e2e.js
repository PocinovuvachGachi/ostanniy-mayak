/* P4.6.6f (#187, рев'ю #188): наскрізне проходження «Нового дому» живим ботом (tests/sim/pace.js) — лише штатні дії,
   діалоги й надходження, керований годинник. Три маршрути: побічні історії в природному порядку; дзвіночок до ремонту
   хатини; без жодної нової побічної гілки. Інваріанти SIMCHECK перевіряються щонайменше раз на 60 ігрових секунд
   (не на кожному кроці). Кожен дочірній процес мусить завершитися сам (код 0, без сигналу й таймауту) і дійти до SIMEND;
   віхи основного сюжету (облога → сигнал; брід → зустріч з Мироном; перемога останньою) — у правильному порядку, де маршрут до них дійшов. */
const {spawnSync}=require('child_process'),path=require('path');
let fails=0;const A=(ok,msg)=>{if(!ok){fails++;console.log('FAIL',msg)}};
const EDGES=[['siege1','signal'],['fordDone','reunion'],['reunion','won'],['siege1','won']];
const run=(name,env,min=600)=>{
  const r=spawnSync('node',[path.join(__dirname,'..','sim','pace.js'),'active',String(min)],{encoding:'utf8',timeout:240000,maxBuffer:64<<20,env:{...process.env,...env}});
  const out=(r.stdout||'')+(r.stderr||'');
  A(!r.error,`[${name}] процес запущено й завершено без помилки/таймауту: ${r.error&&r.error.code}`);
  A(r.status===0&&r.signal==null,`[${name}] код виходу 0, без сигналу (status=${r.status}, signal=${r.signal})`);
  A(/^SIMEND$/m.test(out),`[${name}] симуляція дійшла до кінця`);
  const fl=out.match(/^fails (\d+)$/m);A(fl&&fl[1]==='0',`[${name}] інваріанти SIMCHECK: ${fl?fl[1]:'немає рядка fails'}`);
  for(const l of out.split('\n'))if(/^FAIL/.test(l))A(false,`[${name}] ${l.slice(5)}`);
  if(/\bError\b/.test(out))A(false,`[${name}] у виводі є помилка: `+out.slice(out.search(/\bError\b/)-200,out.search(/\bError\b/)+300));
  const get=k=>{const m=out.match(new RegExp('^'+k+' (.*)$','m'));return m?JSON.parse(m[1]):null};
  const MS=get('MILESTONES')||{};
  // Порядок віх основного сюжету за справжніми залежностями гри: сигнал відповідає лише після першої облоги
  // (27-stage1-life: signal.ok вимагає siege1); Мирон — у селі за бродом (reunion після fordDone); перемога — останньою.
  for(const[a,b]of EDGES)if(MS[b]!=null){A(MS[a]!=null,`[${name}] віха ${b} без попередньої ${a}`);if(MS[a]!=null)A(MS[a]<=MS[b],`[${name}] порядок: ${a} (${MS[a]}) ≤ ${b} (${MS[b]})`)}
  return {out,MS,HM:get('HOME'),ST:get('HOMESTATE')}};
const before=(H,a,b)=>H[a]!=null&&H[b]!=null&&H[a]<=H[b];

/* 1. Природний порядок. */
{const {HM,ST,MS}=run('природний',{SIMHOME:'1',SIMCHECK:'1'});
  A(HM&&ST,'звіт маршруту є');
  if(HM&&ST){
    for(const k of['look','offer','stage1','stage2','stage3','stage4','party','lesson','work','order','orderDone','trapUp','catch1','catch5','open','hint1','hint2','wrong','found','gave','play','chime'])A(HM[k]!=null,'досягнуто: '+k);
    A(HM.look<HM.offer,'хатину оглянуто ще до порятунку Горпини');
    A(before(HM,'stage1','stage2')&&before(HM,'stage2','stage3')&&before(HM,'stage3','stage4')&&before(HM,'stage4','party'),'стадії по черзі, новосілля після переселення');
    // Замовлення потребує і уроку, і робочого місця (nhOrdersOpen), між собою вони незалежні.
    A(before(HM,'lesson','order')&&before(HM,'work','order')&&before(HM,'order','orderDone'),'урок і робоче місце → замовлення → готово');
    A(before(HM,'trapUp','catch1')&&before(HM,'catch1','catch5')&&before(HM,'catch5','open')&&before(HM,'open','hint1')&&before(HM,'hint1','hint2')&&before(HM,'hint2','wrong')&&before(HM,'wrong','found')&&before(HM,'found','gave'),'ятері → улови → пляшка з п’ятого → підказки → хибна ділянка → схованка → передача');
    A(before(HM,'play','chime'),'дзвіночок лише після першої гри');
    A(ST.tc.b===1&&ST.tc.n>=5&&ST.pk.gave&&ST.pk.hint===2&&ST.amber.chime&&ST.inv.homelight===1,'кінцевий стан: одна пляшка, обидві підказки, дзвіночок, один талісман');
    A(ST.q.includes('personal.horpyna:wait')&&ST.q.includes('side.petryk:done')&&ST.q.includes('side.amber:done')&&ST.q.includes('task.weaving:done')&&ST.q.includes('task.traps:done'),'журнал: «Новий дім» чекає, побічні — завершені');
    A(MS.fordDone!=null&&MS.signal!=null&&MS.reunion!=null,'основний маршрут: брід, сигнал і зустріч пройдено разом із побічними '+JSON.stringify(MS));
  }}
/* 2. Дзвіночок до ремонту хатини. */
{const {HM,ST,MS}=run('спершу Бурштин',{SIMHOME:'1',SIMCHECK:'1',SIMHOMEORDER:'amberfirst'},300);
  A(HM&&HM.chime!=null&&HM.stage1!=null&&HM.chime<HM.stage1,'дзвіночок зроблено ще до ремонту');
  A(ST&&ST.amber.chime&&ST.nh.stage===4,'після переселення дзвіночок на хатині (без повторної гри й XP — інваріанти)');
  A(MS.fordDone!=null,'брід пройдено й у цьому порядку');}
/* 3. Без жодної нової побічної гілки: основний сюжет не залежить від них. */
{const {out,MS}=run('без побічних',{SIMCHECK:'1'});
  A(MS.fordDone!=null&&MS.signal!=null&&MS.reunion!=null,'без побічних історій брід, сигнал і зустріч пройдено '+JSON.stringify(MS));
  A(/розділ 3/.test(out),'без побічних історій сюжет іде далі');}
console.log('fails',fails);
