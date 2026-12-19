const fs=require('node:fs');
const path=require('node:path');
module.exports=async function development(page,assert){
  for(const width of [360,390,1280]){
    const p=await page(width,850,{hasTouch:width<500});
    await p.emulateMedia({reducedMotion:'reduce'});
    const click=async el=>width<500?el.tap():el.press('Enter');
    const action=(a,i)=>p.locator('[data-a="'+a+'"][data-i="'+i+'"]').first();
    await p.evaluate(()=>{
      s=fresh();s.tabs.hero=1;s.tab='hero';s.ht='grow';s.nv.grow=1;s.nv.tal=1;s.f.crab1=1;
      s.h.a.str=10;s.h.pts=2;s.h.bg='carpenter';s.lastAct=Date.now();render();
    });
    await click(action('attr','str'));assert(await p.evaluate(()=>s.h.a.str===11&&!s.h.pts),'купівля понад десять '+width);
    await click(action('ht','skills'));await click(action('ht','stances'));
    assert(await p.locator('#main').innerText().then(t=>t.includes('Захист')&&!t.includes('Ухилення')),'відкриті стійки '+width);
    await p.evaluate(()=>{s.tab='home';s.f.looked=1;s.f.zinovii=1;s.h.rethinkSigns=1;popB=ZINOVII_CARD;s.dlg=[];render()});
    await click(action('rethink','preview'));await click(action('rethink','attr/dex'));
    await click(action('rethink','undo'));await click(action('rethink','attr/con'));
    assert(await p.evaluate(()=>s.h.a.str===11&&s.h.rethinkSigns===1),'без витрат до підтвердження '+width);
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'без горизонтальної прокрутки '+width);
    if(process.env.P483_ART){fs.mkdirSync(process.env.P483_ART,{recursive:true});await p.screenshot({path:path.join(process.env.P483_ART,'rethink-'+width+'.png')})}
    await click(action('rethink','confirm'));
    assert(await p.evaluate(()=>s.h.rethinkSigns===0&&s.h.a.con===4),'перерозподіл підтверджено '+width);
    await p.reload();assert(await p.evaluate(()=>s.h.rethinkSigns===0&&s.h.a.con===4),'перерозподіл після reload '+width);
    await p.close();
  }
};

/* Реальні дії P4.8.3 (рев'ю #215): стійки в бою — точний перегляд, клавіатура й дотик;
   вміння порога 4 у меню бою; природна вправа на березі; журнал «Особисті»; reload; console/overflow. */
module.exports.actions=async function actions(page,assert){
  for(const width of [360,390,1280]){
    const touch=width<500,p=await page(width,touch?780:900,{hasTouch:touch});
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.addStyleTag({content:'#toast{display:none!important}'});
    // Перед натисканням чекаємо, поки цикл гри (250 мс) домалює чергу змін, щоб кнопку не замінили під пальцем.
    const press=async loc=>{for(let n=0;;n++){try{await p.waitForFunction(()=>!dirty,null,{timeout:3000});await loc.waitFor({state:'visible',timeout:3000});
      if(touch)await loc.tap({timeout:3000});else{await loc.focus({timeout:3000});await p.keyboard.press('Enter')}break}catch(e){if(n>=3)throw e}}await p.waitForTimeout(120)};
    const get=(a,i)=>p.locator(`[data-a="${a}"]${i===undefined?'':`[data-i="${i}"]`}`).first();
    const fits=label=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth).then(ok=>assert(ok,label+' без горизонтальної прокрутки '+width));
    // Бій із двома крабами впритул: захист і ухилення відкриті, ухилення ще не по кишені.
    await p.evaluate(()=>{
      s=fresh();s.lastAct=Date.now();s.tabs.hero=1;s.tabs.journal=1;s.nv.grow=1;s.h.bg='cabin';s.f.crab1=1;s.f.drown1=1;s.h.a.dex=4;s.h.a.con=4;s.h.a.per=4;s.h.trials={per:2};
      s.tutPending=[];startFight('rats','test');const c=s.cb;c.hx=2;c.hy=1;c.map=['.......','.......','.......'];c.hidden=0;
      c.u=[mkUnit('crab',1,1,1),mkUnit('crab',3,1,1)];for(const u of c.u)u.focus=0;c.sel=0;c.ap=3;s.dlg=[];fxBusy=0;render();
    });
    const guard=get('c_guard'),evade=get('c_evade');
    assert(await guard.isEnabled()&&!await evade.isEnabled(),'захист доступний, ухилення за 3 ОД — ні '+width);
    const tipG=await guard.getAttribute('data-tip')||'',tipE=await evade.getAttribute('data-tip')||'';
    assert(/Запас щита: <b>6<\/b>/.test(tipG)&&/після стійки/.test(tipG),'точний перегляд щита й прогноз '+width);
    assert(/Потрібно щонайменше 4 ОД/.test(tipE),'причина недоступності ухилення '+width);
    // Аналіз цілі — вміння порога 4 через меню «Вміння».
    const menu=get('c_menu','Вміння');
    if(await menu.count())await press(menu);
    await press(get('c_ab','analyze'));
    assert(await p.evaluate(()=>s.cb.ap===2&&s.cb.u[0].markTurns===2),'аналіз видимої цілі за 1 ОД '+width);
    await fits('бій з меню вмінь');
    // Захист за залишок: хід завершено, щит поглинає, на новому ході запас очищено.
    const hp0=await p.evaluate(()=>s.h.hp);
    // Відпрацьовуємо саме влучний удар: два випадкові промахи не можуть перевірити поглинання.
    const restoreRoll=await p.evaluateHandle(()=>{const roll=Math.random;Math.random=()=>0.25;return()=>{Math.random=roll}});
    try{
      await press(guard);
      await p.waitForFunction(()=>!s.cb||!s.cb.eAnim||Date.now()>fxBusy,null,{timeout:8000});
    }finally{await restoreRoll.evaluate(restore=>restore());await restoreRoll.dispose()}
    assert(await p.evaluate(()=>s.cb&&s.cb.guard===0&&s.cb.ap===maxAP()&&(s.h.practice?.guard||0)>0),'захист спрацював, запас очищено на новому ході '+width);
    assert(await p.evaluate(hp0=>s.h.hp>=hp0-6,hp0),'щит зменшив шкоду '+width);
    // Ухилення з повним ОД: точне число зарядів, хід завершено.
    await p.evaluate(()=>{s.cb.ap=8;fxBusy=0;render()});
    const tip2=await evade.getAttribute('data-tip')||'';
    assert(/Гарантованих ухилень: <b>2<\/b>/.test(tip2),'ухилення: 2 заряди за 8 ОД '+width);
    await press(evade);
    await p.waitForFunction(()=>!s.cb||!s.cb.eAnim||Date.now()>fxBusy,null,{timeout:8000});
    assert(await p.evaluate(()=>s.cb&&s.cb.dodges===0),'заряди ухилення очищено на новому ході '+width);
    await p.reload();await p.waitForTimeout(300);
    assert(await p.evaluate(()=>(s.h.practice?.guard||0)>0&&s.h.trials.per===2),'прогрес вправ після reload '+width);
    // Природна вправа Сприйняття на березі та журнал.
    await p.evaluate(()=>{s.cb=null;s.tab='shore';s.f.tideSeen=1;s.tabs.shore=1;s.h.trials={};s.dlg=[];popB='';render()});
    const trial=get('trial','per');
    await press(trial);
    assert(await p.evaluate(()=>s.h.trials.per===1),'перший крок вправи '+width);
    await press(get('trial','per'));
    assert(await p.evaluate(()=>trainedFour('per')),'вправу порога 4 опановано на березі '+width);
    assert(!await get('trial','per').count(),'кнопка вправи зникла після опанування '+width);
    await fits('берег із вправами');
    await p.evaluate(()=>{s.tab='journal';s.jt='goals';render()});
    await press(get('qCat','personal'));
    const jr=await p.locator('#main').innerText();
    assert(/Особисті/.test(jr)&&/Захист|Ухилення/.test(jr),'журнал: особиста категорія зі стійками '+width);
    await fits('журнал');
    if(process.env.P483_ART){fs.mkdirSync(process.env.P483_ART,{recursive:true});await p.screenshot({path:path.join(process.env.P483_ART,'journal-'+width+'.png')})}
    await p.close();
  }
};

/* Небойові можливості (коментар 7459602843): нові ділянки, роботи раз за цикл, вантажна ніша,
   reload без повторної нагороди, дотик/клавіатура, console/overflow. */
module.exports.field=async function field(page,assert){
  for(const width of [360,390,1280]){
    const touch=width<500,p=await page(width,touch?780:900,{hasTouch:touch});
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.addStyleTag({content:'#toast{display:none!important}'});
    const press=async (loc,nextZone)=>{for(let n=0;;n++){try{
      if(nextZone&&await p.evaluate(id=>localCurrent()===id,nextZone))break;
      await p.evaluate(()=>{while(s.dlg.length)act('dlgok');s.tutPending=[]});await p.waitForFunction(()=>!dirty,null,{timeout:3000});
      await loc.first().waitFor({state:'visible',timeout:3000});if(touch)await loc.first().tap({timeout:3000});else{await loc.first().focus({timeout:3000});await p.keyboard.press('Enter')}
      if(nextZone)await p.waitForFunction(id=>localCurrent()===id,nextZone,{timeout:900});
      break}catch(e){if(n>=3)throw e}}await p.waitForTimeout(120)};
    const list=(a,i)=>p.locator(`.tdet [data-a="${a}"][data-i="${i}"]`);
    const fits=label=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth).then(ok=>assert(ok,label+' без горизонтальної прокрутки '+width));
    await p.evaluate(()=>{
      s=fresh();s.lastAct=Date.now();s.f.zinovii=1;s.f.looked=1;s.nv.grow=1;s.h.bg='carpenter';s.tabs.shore=1;s.tabs.home=1;s.tabs.hero=1;s.tabs.journal=1;
      s.f.deckSeen=1;s.f.tideSeen=1;s.bdSeen=Object.fromEntries(BD.map(b=>[b.id,1]));s.rcSeen=Object.fromEntries(RC.map(r=>[r.id,1]));s.tideEpoch=Date.now()-3*TIDE*1000;s.dbgTide='high';s.localProgress.deck={planks:1,hatch:1};
      s.h.a.str=7;s.h.trials={str:2,str7:2};s.tab='shore';s.dlg=[];s.tutPending=[];s.tutSeen=new Proxy({},{get:()=>1});popB='';render();
    });
    // Кожен новий спрайт малюється палітрою без порожніх пікселів (порожній малюнок прибирає гарячу зону зі сцени).
    if(width===1280)assert((await p.evaluate(()=>{const bad=[];
      for(const f of [debrisBg,debrisEntryArt,debrisHeapArt,debrisWreckArt,ledgeBg,ledgeEntryArt,ledgeTwigArt,ledgePathArt,cliffsBg,cliffsEntryArt,cliffsLookoutArt,bowEntryArt,deckingArt,bowFigureArt,bowRiggingArt,cargoBg,cargoEntryArt,cargoBeamsArt,cargoCrateArt])
        for(const arg of [false,true]){const b=HI(f)(arg);if(b.p.some(c=>c===undefined||!(c==='.'||c in PAL)))bad.push(f.name)}
      for(const k of ['a_lightPush','a_vault','a_leap','a_analyze','a_brace','a_shiftCover','a_breakCover','a_rigTrap'])if(!ICO[k]||ICO[k].length!==12)bad.push(k);
      return bad})).length===0,'нові спрайти й значки без порожніх пікселів');
    await press(p.locator('.scn [data-a="zoneEnter"][data-i="debris"]'),'debris');
    assert(await p.evaluate(()=>localCurrent()==='debris'),'завал: вхід '+width);
    const w0=await p.evaluate(()=>s.r.wood);
    await press(list('zoneAct','debris:dismantle'));
    const w1=await p.evaluate(()=>s.r.wood);
    assert(w1-w0>=8&&w1-w0<=12,'демонтаж дав плавник '+(w1-w0)+' '+width);
    assert(await list('zoneAct','debris:dismantle').first().isDisabled(),'повтор у тому самому циклі недоступний '+width);
    await fits('завал');
    await p.reload();await p.waitForTimeout(300);
    // Після перезавантаження стиль сторінки скидається — знову ховаємо сповіщення, як і на початку.
    await p.addStyleTag({content:'#toast{display:none!important}'});
    assert(await p.evaluate(w1=>s.r.wood===w1&&!fwSlotFree('debris'),w1),'reload не повертає слот '+width);
    // Вантажна ніша: STR7, одна нагорода, запис у хроніці.
    await p.evaluate(()=>{s.dlg=[];s.localZone='';localEnter('deck');popB='';render()});
    await press(p.locator('.scn [data-a="zoneEnter"][data-i="cargo"]'));
    await press(list('zoneAct','cargo:str7'));
    await press(list('zoneAct','cargo:crate'));
    const r=await p.evaluate(()=>({iron:s.r.iron,scrap:s.r.scrap,notes:s.mom.filter(m=>m.ref==='fw:cargo').length}));
    assert(r.iron===4&&r.notes===1,'ніша відкрита, ящик: залізо й записка '+width);
    await press(list('zoneAct','cargo:crate'));
    assert(await p.evaluate(r=>s.r.iron===r.iron&&s.r.scrap===r.scrap,r),'ящик не дає повторно '+width);
    await fits('вантажна ніша');
    if(process.env.P483_ART){fs.mkdirSync(process.env.P483_ART,{recursive:true});await p.screenshot({path:path.join(process.env.P483_ART,'cargo-'+width+'.png')})}
    // Імпровізатор у майстерні: видно обидва склади, оплата — альтернативна (коментар 7462295807).
    await p.evaluate(()=>{s.localZone='';s.h.ft.improvise=1;s.floors.work=1;s.tabs.tower=1;s.tabs.work=1;s.tab='tower';s.tt='work';s.f.wreck=1;s.c.scrap=99;
      for(const k of RES)s.r[k]=0;const rc=RC.find(r=>r.id==='rake'),a=rcAltCosts(rc)[0].c;Object.assign(s.r,a);popB='';render()});
    const altBtn=p.locator('#main [data-a="craftAlt"][data-i="rake:improvise"]');
    assert(await altBtn.count()>0&&await p.locator('#main [data-a="craft"][data-i="rake"]').count()>0,'обидва склади в майстерні '+width);
    // Натискання може загубитися, якщо гра саме перемальовує перелік (на повільному CI). Повторюємо лише доти,
    // доки граблі не зроблено: друга оплата неможлива, бо ресурсів рівно на один альтернативний склад.
    for(let n=0;n<3&&!await p.evaluate(()=>has('rake'));n++)await press(altBtn);
    assert(await p.evaluate(()=>has('rake')&&!s.r.wood&&!s.r.scrap),'граблі з підручного: сплачено альтернативний склад '+width);
    await fits('майстерня');
    await p.close();
  }
};
