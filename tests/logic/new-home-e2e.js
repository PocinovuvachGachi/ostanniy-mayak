/* P4.6.6f (#187): наскрізне проходження «Нового дому» живим ботом (tests/sim/pace.js) — лише штатні дії, діалоги й
   надходження, керований годинник. Три маршрути: побічні історії в природному порядку; дзвіночок до ремонту хатини;
   без жодної нової побічної гілки. Інваріанти (SIMCHECK) перевіряються на кожному кроці: одноразовість, без дублів,
   журнал і панель рендеряться без помилок і спойлерів, «Новий дім» лише очікує. */
const {spawnSync}=require('child_process'),path=require('path');
let fails=0;const A=(ok,msg)=>{if(!ok){fails++;console.log('FAIL',msg)}};
const run=(env,min=600)=>{const r=spawnSync('node',[path.join(__dirname,'..','sim','pace.js'),'active',String(min)],{encoding:'utf8',timeout:240000,env:{...process.env,...env}});
  const out=(r.stdout||'')+(r.stderr||'');for(const l of out.split('\n'))if(/^FAIL/.test(l))A(false,(env.SIMHOMEORDER||env.SIMHOME?'[home'+(env.SIMHOMEORDER?':'+env.SIMHOMEORDER:'')+'] ':'[plain] ')+l.slice(5));
  if(/Error/.test(out)&&!/fails \d/.test(out))A(false,'симуляція впала: '+out.slice(-400));
  const get=k=>{const m=out.match(new RegExp('^'+k+' (.*)$','m'));return m?JSON.parse(m[1]):null};
  return {out,HM:get('HOME'),ST:get('HOMESTATE')}};
const before=(H,a,b)=>H[a]!=null&&H[b]!=null&&H[a]<=H[b];

/* 1. Природний порядок. */
{const {HM,ST}=run({SIMHOME:'1',SIMCHECK:'1'});
  A(HM&&ST,'звіт маршруту є');
  if(HM&&ST){
    for(const k of['look','offer','stage1','stage2','stage3','stage4','party','lesson','work','order','orderDone','trapUp','catch1','catch5','open','hint1','hint2','wrong','found','gave','play','chime'])A(HM[k]!=null,'досягнуто: '+k);
    A(HM.look<HM.offer,'хатину оглянуто ще до порятунку Горпини');
    A(before(HM,'stage1','stage2')&&before(HM,'stage2','stage3')&&before(HM,'stage3','stage4')&&before(HM,'stage4','party'),'стадії по черзі, новосілля після переселення');
    A(before(HM,'trapUp','catch1')&&before(HM,'catch5','open')&&before(HM,'open','found')&&before(HM,'found','gave'),'ятері → улови → пляшка з п’ятого → схованка → передача');
    A(before(HM,'play','chime'),'дзвіночок лише після першої гри');
    A(ST.tc.b===1&&ST.tc.n>=5&&ST.pk.gave&&ST.pk.hint===2&&ST.amber.chime&&ST.inv.homelight===1,'кінцевий стан: одна пляшка, обидві підказки, дзвіночок, один талісман');
    A(ST.q.includes('personal.horpyna:wait')&&ST.q.includes('side.petryk:done')&&ST.q.includes('side.amber:done')&&ST.q.includes('task.weaving:done')&&ST.q.includes('task.traps:done'),'журнал: «Новий дім» чекає, побічні — завершені');
    A(ST.fordDone!=null&&ST.reunion!=null,'основний маршрут (брід, Мирон) пройдено разом із побічними');
  }}
/* 2. Дзвіночок до ремонту хатини. */
{const {HM,ST}=run({SIMHOME:'1',SIMCHECK:'1',SIMHOMEORDER:'amberfirst'},300);
  A(HM&&HM.chime!=null&&HM.stage1!=null&&HM.chime<HM.stage1,'дзвіночок зроблено ще до ремонту');
  A(ST&&ST.amber.chime&&ST.nh.stage===4,'після переселення дзвіночок на хатині (без повторної гри й XP — інваріанти)');}
/* 3. Без жодної нової побічної гілки: основний сюжет не залежить від них. */
{const {out}=run({SIMCHECK:'1'});
  A(/подія: fordDone/.test(out),'без побічних історій брід пройдено');
  A(/розділ 3/.test(out),'без побічних історій сюжет іде далі');}
console.log('fails',fails);
