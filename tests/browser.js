/* Перевірка в справжньому браузері (Playwright + Chromium):
   - сторінка вантажиться без помилок у консолі;
   - на ширині 390 px немає горизонтальної прокрутки на жодній вкладці;
   - клік по березі не перезапускає анімацій сусідніх об'єктів;
   - незвичайне клювання на сцені й у списку дій;
   - події, що прийшли без гравця, ховаються в дзвіночок. */
const path = require('path');
const URL = process.env.BROWSER_GAME_URL || 'file://' + path.join(__dirname, '..', 'docs', 'index.html');
let fails = 0;
const A = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
const hideToasts = require('./browser/hide-toasts.js');
const isNoise = t => /ERR_TUNNEL|ERR_NAME_NOT_RESOLVED|ERR_INTERNET_DISCONNECTED|fonts\.g/.test(t);

async function settlement(page) {
  // Довідник і урок на вузькому екрані: лише відомі механіки.
  {
    const p = await page(390, 844);
    await p.evaluate(() => {s.lastAct=Date.now();s.tot.ember=3;tutOffer('ember');tutTick();render()});
    A(!!await p.$('#dlg .k-tutorial'), 'навчальний діалог');
    A(await p.evaluate(()=>document.documentElement.scrollWidth<=390), 'урок без горизонтальної прокрутки');
    await p.click('#dlg [data-a="dlgok"]');await p.waitForTimeout(300);
    await p.click('#foot [data-a="tutList"]');
    A(!!await p.$('#dlg [data-a="tutRead"][data-i="ember"]')&&!await p.$('#dlg [data-i="map"]'), 'довідник не показує майбутні уроки');
    await p.click('#dlg [data-a="tutRead"][data-i="ember"]');
    A((await p.locator('#dlg h2').innerText())==='Жарина','повторне читання уроку');
    await p.close();
  }

  // Зиновій у дворі й на кухні. На телефоні є також справжня touch-активація.
  for(const width of [390,1280]){
    const mobile=width===390,p=await page(width,900,{hasTouch:mobile});
    await p.emulateMedia({reducedMotion:mobile?'reduce':'no-preference'});
    const setup=()=>p.evaluate(()=>{
      s=fresh();popB='';s.tab='home';s.f.looked=1;s.b.hearth=1;s.r.wood=100;
      Object.assign(s.f,{gullrack:1,rod:1,deckSeen:1,barrel:1});
      Object.assign(s.tabs,{shore:1,tower:1,chron:1});
      s.lastNov=s.play;
      s.bdSeen=Object.fromEntries(BD.map(b=>[b.id,1]));
      s.rcSeen=Object.fromEntries(RC.map(r=>[r.id,1]));
      s.bts=Object.fromEntries(CH.flatMap(ch=>ch.beats.map(beat=>[beat[0],1])));
      s.chs=CH.map(ch=>ch.id);s.tutSeen=Object.fromEntries(Object.keys(TUT).map(id=>[id,1]));s.tutPending=[];s.dbgPh=GR='d';
      render();
    });
    await setup();
    const scene=p.locator('#stage .scn');
    const npc=p.locator('#stage [data-sk="cl:zinovii"]');
    const art=npc.locator('.zinovii-frames');
    const popup=p.locator('#popl .zinovii-pop');
    const close=popup.getByRole('button',{name:'Закрити картку Зиновія'});
    const tab=id=>p.locator('#tabs [data-a="tab"][data-i="'+id+'"]');
    const hits=async keys=>{
      await scene.evaluate(el=>el.closest('.scw').scrollIntoView({block:'center',inline:'nearest'}));
      for(const k of keys){
        const target=scene.locator('[data-k="'+k+'"]');
        if(await target.count()!==1)return false;
        await target.scrollIntoViewIfNeeded();
        if(!await target.evaluate(el=>{
          const r=el.getBoundingClientRect();
          return el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
        }))return false;
      }
      return true;
    };
    A(!await npc.count()&&!await p.locator('#main .zinovii-card').count(),'немає спрайта й картки до порятунку · '+width);
    await p.evaluate(()=>{
      act('tab','shore');s.shf='zinovii';act('shfgo','zinovii');
      while(s.dlg.length)act('dlgok');
      act('tab','home');render();save();
    });
    await npc.waitFor();await npc.scrollIntoViewIfNeeded();
    A(await npc.getAttribute('aria-label')==='Зиновій'&&await npc.getAttribute('aria-haspopup')==='dialog'
      &&await npc.getAttribute('aria-expanded')==='false'&&await art.evaluate(el=>el.classList.contains('rest'))
      &&await p.locator('#main .zinovii-card').count()===1,'штатний порятунок показує відпочинок і картку · '+width);
    A(await p.evaluate(()=>!s.tabs.kitchen&&!s.b.smoke),'відпочинок без коптильні й кухні · '+width);
    A(await hits(['tower','hearth','toshore','cl:zinovii']),'ранні точки двору доступні · '+width);
    A(await art.evaluate(el=>{
      const animation=el.getAnimations()[0];
      if(innerWidth<=390)return !animation;
      if(!animation)return false;
      animation.currentTime=0;const idle=getComputedStyle(el).backgroundPosition;
      animation.currentTime=6700;const gesture=getComputedStyle(el).backgroundPosition;
      return idle!==gesture;
    }),'кадри змінюються дискретно і поважають зменшений рух · '+width);
    await npc.focus();await p.keyboard.press('Enter');
    A(await popup.count()===1&&await close.evaluate(e=>e===document.activeElement)&&await npc.getAttribute('aria-expanded')==='true',
      'клавіатура відкриває картку й переносить фокус · '+width);
    await p.keyboard.press('Escape');
    A(!await popup.count()&&await npc.evaluate(e=>e===document.activeElement),'Escape повертає фокус до Зиновія · '+width);

    await p.evaluate(()=>{
      window.zinNode=document.querySelector('[data-sk="cl:zinovii"]');
      s.b.smoke=1;
      s.localProgress.deck={winchTaken:1};
      render();
    });
    A(await art.evaluate(el=>el.classList.contains('smoke'))&&await npc.evaluate(el=>el===window.zinNode&&el===document.activeElement),
      'зміна заняття оновлює той самий hotspot і зберігає фокус · '+width);
    A(await hits(['b:smoke','hearth','cl:zinovii']),'активна коптильня має окрему точку · '+width);
    await p.evaluate(()=>{s.dmgB.smoke=1;render()});
    A(await art.evaluate(el=>el.classList.contains('rest')),'пошкоджена коптильня не показує роботу · '+width);
    await p.evaluate(()=>{delete s.dmgB.smoke;s.on.smoke=false;render()});
    A(await art.evaluate(el=>el.classList.contains('rest')),'вимкнена коптильня не показує роботу · '+width);
    await p.evaluate(()=>{
      s.on.smoke=true;
      Object.assign(s.f,{craft1:1,bpTraps:1,boat:1,schooner:1});
      for(const id of ['smoke','hearth','forge','house','kiln','garden','pot','apoth','cellar','coalpit','render','dummy','steel','glass'])s.b[id]=5;
      Object.assign(s.rs,{render:1,tactics:1});
      Object.assign(s.mst,{olesya:1,ustyna:1,kindrat:1,severyn:1});s.floors.work=1;s.floors.gallery=1;
      render();
    });
    A(await hits(['hearth','cl:zinovii'])&&await npc.evaluate(el=>{
      const hit=el.getBoundingClientRect();
      return [...el.closest('.scn').querySelectorAll('button.ob')].every(b=>{
        if(b===el)return true;
        const r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
        return x<=hit.left||x>=hit.right||y<=hit.top||y>=hit.bottom;
      });
    }),'серед розбудованих будівель персонаж не перекриває інші центри · '+width);
    if(mobile)await npc.tap();else await npc.click();
    const advice=popup.locator('[data-a="winchTalk"]');
    A(await advice.count()===1&&await p.locator('#main .zinovii-card [data-a="winchTalk"]').count()===1,
      'порада доступна зі сцени й картки «Людей маяка» · '+width);
    await advice.click();
    const dlg=p.locator('#dlg .dlgbg:not(.fo) [data-a="dlgok"]');
    await dlg.waitFor();
    A(await popup.evaluate(el=>el.inert),'картка не перехоплює взаємодії діалогу · '+width);
    await dlg.click();
    A(!await advice.count()&&await close.evaluate(e=>e===document.activeElement),'порада підтверджується раз і фокус повертається · '+width);
    await close.click();
    A(await npc.evaluate(e=>e===document.activeElement),'кнопка закриття повертає фокус · '+width);

    await npc.focus();await p.keyboard.press('Enter');
    await popup.locator('[data-a="zinoviiTalk"]').click();
    const topic=p.locator('#dlg .dlgbg:not(.fo) [data-a="zinoviiAsk"][data-i="martin"]');
    await topic.waitFor();
    A(await topic.evaluate(el=>el===document.activeElement)&&!await p.locator('#dlg [data-i="kitchen"]').count(),
      'розмова фокусує першу доступну тему без передчасної кухні · '+width);
    await topic.click();
    await p.locator('#dlg .dlgbg:not(.fo) [data-a="zinoviiAsk"][data-i="back"]').click();
    A(await topic.count()===1,'повернення з відповіді до тем · '+width);
    await p.locator('#dlg .dlgbg:not(.fo) [data-a="dlgok"]').click();
    A(await close.evaluate(e=>e===document.activeElement),'після дерева фокус повертається у картку · '+width);
    await close.click();
    await p.evaluate(()=>{s.odd.mladle=1;s.odd.logpage=1;render()});
    await npc.focus();await p.keyboard.press('Enter');
    await popup.locator('[data-a="martinLadle"][data-i="card"]').click();
    await p.locator('#dlg .dlgbg:not(.fo) [data-a="dlgok"]').click();
    A(!await popup.locator('[data-a="martinLadle"]').count()&&await p.evaluate(()=>s.odd.mladle&&s.f.martinLadleStory),'показ черпака з картки зберігає предмет · '+width);
    await close.click();

    // P4.6.3: вивчення й готування до слідів; звичайна порція, без мінігри.
    await p.evaluate(()=>{
      s.f.crab1=1;s.r.fish=18;s.r.wood=100;s.on.smoke=false;s.on.render=false;s.on.apoth=false;
      s.lastNov=-100;kitTick();while(s.dlg.length)act('dlgok');s.lastNov=s.play;render();
    });
    A(await p.evaluate(()=>rcpKnown('ash')&&!s.tabs.kitchen),'риба в золі до кухні · '+width);
    await npc.focus();await p.keyboard.press('Enter');
    await popup.locator('[data-a="earlySoupLearn"]').click();
    await p.locator('#dlg .dlgbg:not(.fo) [data-a="dlgok"]').click();
    A(await p.evaluate(()=>rcpKnown('soup')&&!s.tabs.kitchen)&&!await popup.locator('[data-a="earlySoupLearn"]').count(),'ранній рецепт одноразово через картку · '+width);
    await close.click();
    A(await scene.locator('[data-sk="hearth"] .early-pot').count()===1,'видимий казан на вогнищі · '+width);
    await scene.locator('[data-sk="hearth"]').click();
    const earlySoup=p.locator('#popl .early-cooking [data-a="cookp"][data-i="soup"]');
    await earlySoup.click();
    A(await p.evaluate(()=>has('soup')&&!MG&&!s.tabs.kitchen),'звичайна юшка з вогнища · '+width);
    await p.locator('#popl .bpx').click();
    await p.evaluate(()=>{
      Object.assign(s.localProgress.deck,{beamMoved:1,openHatch:1});
      s.f.tracks=1;s.r.fish=3;s.r.oil=0;
      Object.assign(s.on,{render:false,apoth:false,smoke:false});
      s.lastNov=-100;kitTick();s.lastNov=s.play;s.tutPending=[];
      while(s.dlg.length)act('dlgok');
      render();save();
    });
    await tab('tower').click();
    await p.locator('#main [data-a="tt"][data-i="kitchen"]').click();
    await art.waitFor();
    A(await art.evaluate(el=>el.classList.contains('kitchen'))&&await hits(['kt:pot','kt:table','kt:book','cl:zinovii']),
      'після відкриття кухні є побутова поза та окремі точки казана, стола і книги · '+width);
    if(mobile)await npc.tap();else await npc.click();
    const oil=popup.locator('[data-a="holdOil"]');
    await oil.click();
    A(await p.evaluate(()=>s.r.oil===1&&s.r.fish===2)&&await popup.count()===1,'та сама допомога доступна в кухонній картці · '+width);
    await p.reload();await npc.waitFor();
    A(!await popup.count()&&await art.evaluate(el=>el.classList.contains('kitchen'))&&await p.evaluate(()=>s.portableWinch.discussed&&s.r.oil===1),
      'після reload збереглися прогрес і сцена · '+width);
    if(mobile)await npc.tap();else await npc.click();
    await tab('shore').click();
    A(!await popup.count()&&!await npc.count()&&await p.evaluate(()=>atShore()),'перехід на берег згортає картку · '+width);
    A(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'доступний горизонтальний розмір сторінки · '+width);
    await p.close();
  }

  // P4.6.6a (#177): «Новий дім» — хатина у дворі за стадіями, Горпина й Петрик, сцена хатини, новосілля, журнал.
  for(const width of [390,1280]){
    const mobile=width===390,p=await page(width,900,{hasTouch:mobile});
    await p.emulateMedia({reducedMotion:mobile?'reduce':'no-preference'});
    await p.evaluate(()=>{
      s=fresh();popB='';s.tab='home';s.f.looked=1;s.b.hearth=1;s.on.hearth=false;s.r.wood=200;s.r.scrap=60;s.lastAct=Date.now();
      Object.assign(s.f,{gullrack:1,rod:1,deckSeen:1,barrel:1,zinovii:1,rats:1,tracks:1,drown1:1,horpyna:1,bpTraps:1,people:1});
      s.mst={horpyna:1};Object.assign(s.tabs,{shore:1,tower:1,chron:1,journal:1,hero:1});s.lastNov=s.play;
      s.bdSeen=Object.fromEntries(BD.map(b=>[b.id,1]));s.rcSeen=Object.fromEntries(RC.map(r=>[r.id,1]));
      s.bts=Object.fromEntries(CH.flatMap(ch=>ch.beats.map(beat=>[beat[0],1])));s.chs=CH.map(ch=>ch.id);
      s.tutSeen=Object.fromEntries(Object.keys(TUT).map(id=>[id,1]));s.tutPending=[];s.dbgPh=GR='d';
      questTick();render();save();
    });
    const scene=p.locator('#stage .scn');
    const hut=scene.locator('[data-k="nh:hut"]'),hor=scene.locator('[data-k="cl:horpyna"]'),pet=scene.locator('[data-k="cl:petryk"]');
    const pop=p.locator('#popl .nh-pop'),dlgOk=p.locator('#dlg .dlgbg:not(.fo) [data-a="dlgok"]');
    const centers=async keys=>scene.evaluate((el,keys)=>keys.every(k=>{const t=el.querySelector('[data-k="'+k+'"]');if(!t)return false;
      t.scrollIntoView({block:'center'});const r=t.getBoundingClientRect();return t.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))}),keys);
    const noOverlap=async()=>scene.evaluate(el=>{const mine=[...el.querySelectorAll('button.ob')].filter(b=>/^nh:|cl:horpyna|cl:petryk/.test(b.dataset.k));
      return [...el.querySelectorAll('button.ob')].every(b=>mine.includes(b)||mine.every(m=>{const a=m.getBoundingClientRect(),c=b.getBoundingClientRect();
        return Math.min(a.right,c.right)-Math.max(a.left,c.left)<=1||Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top)<=1}))});
    const noScroll=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
    A(await hut.getAttribute('data-a')==='nhLook'&&await centers(['nh:hut','cl:horpyna','cl:petryk','tower','hearth','toshore','cl:zinovii']),'хатина й мешканці у дворі, центри доступні · '+width);
    A(await noOverlap(),'хатина й мешканці не перекривають інших точок · '+width);
    await hut.click();
    A(await p.evaluate(()=>nh().look&&s.log[0].m.startsWith(NH_LOOK)),'ранній огляд зі сцени · '+width);
    // Картка Горпини: клавіатура, фокус, пропозиція.
    await hor.focus();await p.keyboard.press('Enter');
    A(await pop.count()===1&&await pop.locator('.bpx').evaluate(e=>e===document.activeElement)&&await hor.getAttribute('aria-expanded')==='true','картка Горпини з клавіатури · '+width);
    A(await p.locator('#main .nh-card [data-a="nhOffer"]').count()===1&&await pop.locator('[data-a="nhOffer"]').count()===1,'паритет картки в сцені й у списку · '+width);
    await pop.locator('[data-a="nhOffer"]').click();await dlgOk.waitFor();
    A(await pop.evaluate(el=>el.inert),'картка не перехоплює діалогу · '+width);
    await dlgOk.click();
    A(await p.evaluate(()=>nh().offer)&&await pop.locator('.bpx').evaluate(e=>e===document.activeElement),'пропозиція прийнята, фокус у картці · '+width);
    await p.keyboard.press('Escape');
    A(!await pop.count()&&await hor.evaluate(e=>e===document.activeElement),'Escape повертає фокус до Горпини · '+width);
    await pet.click();
    A(await p.locator('#popl .nh-pop[data-card="cl:petryk"]').count()===1,'окрема картка Петрика · '+width);
    await p.locator('#popl .nh-pop .bpx').click();
    A(await pet.evaluate(e=>e===document.activeElement),'закриття картки повертає фокус до Петрика · '+width);
    A(await p.locator('#main .alist [data-a="zoneEnter"][data-i="hut"]').count()===1,'вхід до хатини є й у списку дій · '+width);
    // Хатина: сцена, список, клавіатура, стадії.
    A(await hut.getAttribute('data-a')==='zoneEnter','після пропозиції до хатини можна зайти · '+width);
    await hut.click();
    await p.locator('#stage .scn[data-scn="zone-hut"]').waitFor();
    const zone=p.locator('#stage .scn[data-scn="zone-hut"]');
    A(await zone.locator('[data-k="zone:hut:clear"]').count()===1&&await p.locator('#main [data-a="zoneAct"][data-i="hut:clear"]').count()===1,'розчищення у сцені й у списку · '+width);
    A(await zone.locator('[data-k="cl:horpyna"]').count()===1&&await p.locator('#main .nh-card').count()===2,'мешканці в хатині й у списку · '+width);
    A(await noScroll(),'хатина без горизонтальної прокрутки · '+width);
    const bg0=await zone.locator('[data-sk="bg"] img').getAttribute('src');
    const clear=p.locator('#main [data-a="zoneAct"][data-i="hut:clear"]');
    await clear.focus();await p.keyboard.press('Enter');await dlgOk.click();
    A(await p.evaluate(()=>nhStage()===1)&&await zone.locator('[data-sk="bg"] img').getAttribute('src')!==bg0,'клавіатура: розчищення змінює інтер’єр · '+width);
    A(await zone.locator('[data-k="zone:hut:walls"]').count()===1&&await zone.locator('[data-k="zone:hut:notches"]').count()===1,'з’являються наступна стадія й зарубки · '+width);
    await p.evaluate(()=>{s.r.wood=10;render()});
    A(await zone.locator('[data-k="zone:hut:walls"]').evaluate(e=>e.classList.contains('no'))&&await p.locator('#main [data-a="zoneAct"][data-i="hut:walls"]').evaluate(e=>e.disabled||e.getAttribute('aria-disabled')==='true'||e.classList.contains('no')),'брак матеріалів видно в сцені й у списку · '+width);
    await p.evaluate(()=>{s.r.wood=200;render()});
    for(const k of ['walls','roof','settle']){await zone.locator('[data-k="zone:hut:'+k+'"]').click();await dlgOk.click()}
    A(await p.evaluate(()=>nhSettled()&&Math.abs(s.r.wood-100)<1&&s.r.scrap===30),'усі стадії з точною оплатою · '+width);
    await p.reload();await zone.waitFor();
    A(await p.evaluate(()=>nhStage()===4&&localCurrent()==='hut')&&await zone.locator('[data-k="zone:hut:corner"]').count()===1,'після reload хатина облаштована · '+width);
    await zone.locator('[data-k="zone:hut:party"]').click();
    let partyGains='';
    for(let k=0;k<5&&await p.evaluate(()=>s.dlg.length);k++){
      await dlgOk.waitFor();
      if((await p.locator('#dlg h2').innerText())==='Новосілля')partyGains=await p.locator('#dlg .gains').innerText();
      await dlgOk.click();await p.waitForTimeout(250);
    }
    A(partyGains.includes('досвіду')&&partyGains.includes('Вогник дому'),'новосілля з досвідом і талісманом · '+width);
    A(await zone.locator('[data-k="zone:hut:table"]').count()===1&&await zone.locator('.nh-warm.party').count()>=1,'тепле світло й новий стіл після свята · '+width);
    await zone.locator('[data-k="zone:back:hut"]').click();
    A(await hut.count()===1&&await scene.locator('[data-k="cl:horpyna"]').count()===1&&await noOverlap(),'родина біля своєї хатини · '+width);
    A(await noScroll(),'двір без горизонтальної прокрутки · '+width);
    await p.locator('#tabs [data-a="tab"][data-i="journal"]').click();
    await p.locator('#main [data-a="qCat"][data-i="personal"]').click();
    A((await p.locator('#main').innerText()).includes('Новий дім'),'лінія «Новий дім» у журналі · '+width);
    A(await noScroll(),'журнал без горизонтальної прокрутки · '+width);
    await p.close();
  }

  // P4.6.6b (#179): урок плетіння, робоче місце, замовлення Горпині, проста сітка в бою.
  for(const width of [390,1280]){
    const mobile=width===390,p=await page(width,900,{hasTouch:mobile});
    await p.emulateMedia({reducedMotion:mobile?'reduce':'no-preference'});
    await p.evaluate(()=>{
      s=fresh();popB='';s.tab='home';s.f.looked=1;s.b.hearth=1;s.on.hearth=false;s.r.wood=200;s.r.scrap=60;s.lastAct=Date.now();
      Object.assign(s.f,{gullrack:1,rod:1,deckSeen:1,barrel:1,zinovii:1,rats:1,tracks:1,drown1:1,horpyna:1,bpTraps:1,people:1});
      s.mst={horpyna:1};s.b.traps=1;s.floors.work=1;Object.assign(s.tabs,{shore:1,tower:1,chron:1,journal:1,hero:1});s.lastNov=s.play;
      s.bdSeen=Object.fromEntries(BD.map(b=>[b.id,1]));s.rcSeen=Object.fromEntries(RC.filter(r=>r.id!=='snare').map(r=>[r.id,1]));
      s.bts=Object.fromEntries(CH.flatMap(ch=>ch.beats.map(beat=>[beat[0],1])));s.chs=CH.map(ch=>ch.id);
      s.tutSeen=Object.fromEntries(Object.keys(TUT).map(id=>[id,1]));s.tutPending=[];s.dbgPh=GR='d';s.nh={look:1,offer:1,stage:4};
      questTick();render();save();
    });
    const scene=p.locator('#stage .scn'),dlgOk=p.locator('#dlg .dlgbg:not(.fo) [data-a="dlgok"]');
    const noScroll=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
    const drainDlg=async()=>{for(let k=0;k<5&&await p.evaluate(()=>s.dlg.length);k++){await dlgOk.waitFor();await dlgOk.click();await p.waitForTimeout(200)}};
    await drainDlg();
    // Урок із картки Горпини (клавіатура).
    await scene.locator('[data-k="cl:horpyna"]').focus();await p.keyboard.press('Enter');
    const lesson=p.locator('#popl .nh-pop [data-a="nhLesson"]');
    A(await lesson.count()===1&&await p.locator('#main .nh-card [data-a="nhLesson"]').count()===1,'урок у картці сцени й списку · '+width);
    await lesson.focus();await p.keyboard.press('Enter');await p.locator('#dlg h2',{hasText:'Урок плетіння'}).waitFor();await drainDlg();
    A(await p.evaluate(()=>nh().lesson&&s.inv.snare===1&&s.belt.includes('snare')),'урок: сітка на поясі · '+width);
    await p.keyboard.press('Escape');
    // Робоче місце в хатині.
    await scene.locator('[data-k="nh:hut"]').click();
    const zone=p.locator('#stage .scn[data-scn="zone-hut"]');await zone.waitFor();
    const ws=zone.locator('[data-k="zone:hut:worksite"]');
    A(await ws.count()===1&&await p.locator('#main [data-a="zoneAct"][data-i="hut:worksite"]').count()===1,'облаштування в сцені й у списку · '+width);
    const bgWs=await ws.locator('img').first().getAttribute('src');
    const w0=await p.evaluate(()=>[s.r.wood,s.r.scrap]);
    await ws.click();await drainDlg();
    A(await p.evaluate(w0=>nh().work&&Math.abs(w0[0]-20-s.r.wood)<1&&Math.abs(w0[1]-5-s.r.scrap)<1,w0),'місце облаштовано за 20+5 · '+width);
    A(await ws.locator('img').first().getAttribute('src')!==bgWs,'робоче місце видно в хатині · '+width);
    const w2=await p.evaluate(()=>[s.r.wood,s.r.scrap]);
    const wsList=p.locator('#main [data-a="zoneAct"][data-i="hut:worksite"]');await wsList.focus();await p.keyboard.press('Enter');
    A(await p.evaluate(w2=>s.log[0]?.m.includes('Рама з жердин')&&s.r.scrap===w2[1]&&Math.abs(s.r.wood-w2[0])<1,w2),'повторний огляд місця з клавіатури: опис, без оплати · '+width);
    // Форма замовлення: клавіатура, статус, скасування з поверненням, отримання.
    const panel=p.locator('#nh-orders');await panel.waitFor();
    A(await noScroll(),'хатина з формою без горизонтальної прокрутки · '+width);
    await panel.locator('select[name="count"]').selectOption('2');
    const w1=await p.evaluate(()=>s.r.wood);
    await panel.locator('button[type="submit"]').focus();await p.keyboard.press('Enter');
    await p.waitForFunction(()=>s.nhOrder&&s.nhOrder.until>0);
    A(await p.evaluate(w1=>s.nhOrder.left===1&&Math.abs(w1-4-s.r.wood)<1&&document.activeElement?.id==='nh-orders',w1),'замовлення 2: оплачено лише першу, фокус на панелі · '+width);
    A((await panel.innerText()).includes('Горпина плете сітку'),'статус роботи видно · '+width);
    await panel.locator('[data-a="nhOrderCancel"]').click();
    A(await p.evaluate(w1=>!s.nhOrder&&Math.abs(w1-s.r.wood)<1,w1),'скасування повертає оплачене · '+width);
    await panel.locator('button[type="submit"]').click();
    await p.evaluate(()=>{s.nhOrder.until=Date.now()-1;s.nhOrder.left=0;checks();render()});
    await panel.locator('[data-a="nhOrderCollect"]').click();
    A(await p.evaluate(()=>!s.nhOrder&&s.inv.snare===2),'готову сітку забрано · '+width);
    await p.reload();await zone.waitFor();
    A(await p.locator('#nh-orders button[type="submit"]').count()===1,'після reload форма на місці · '+width);
    // Бій: кнопка простої сітки, статус, рух не відбувається.
    await p.evaluate(()=>{s.localZone='';startFight('rats','x');const c=s.cb;c.hx=1;c.hy=3;c.u=c.u.slice(0,1);c.u[0].x=4;c.u[0].y=3;c.sel=0;render()});
    await p.getByRole('button',{name:'Пояс і ранець',exact:true}).click();
    const sn=p.locator('[data-a="c_snare"]');await sn.waitFor();await sn.click();
    A(await p.evaluate(()=>s.cb.u[0].snare===1&&s.inv.snare===1)&&(await p.locator('#main').innerText()).includes('заплутаний'),'проста сітка в бою · '+width);
    A(await noScroll(),'бій без горизонтальної прокрутки · '+width);
    await p.close();
  }

  // P4.6.6c (#181): вдосконалення ятерів, особливий улов у сцені/списку/картці, повний кошик, reload, пляшка.
  for(const width of [390,1280]){
    const mobile=width===390,p=await page(width,900,{hasTouch:mobile});
    await p.emulateMedia({reducedMotion:mobile?'reduce':'no-preference'});
    await p.evaluate(()=>{
      s=fresh();popB='';s.tab='home';s.f.looked=1;s.b.hearth=1;s.on.hearth=false;s.r.wood=200;s.r.scrap=60;s.lastAct=Date.now();
      Object.assign(s.f,{gullrack:1,rod:1,deckSeen:1,barrel:1,zinovii:1,rats:1,tracks:1,drown1:1,horpyna:1,bpTraps:1,people:1,tideSeen:1});
      s.mst={horpyna:1};s.b.traps=3;s.floors.work=1;Object.assign(s.tabs,{shore:1,tower:1,chron:1,journal:1,hero:1});s.lastNov=s.play;
      s.tideEpoch=Date.now()-3*TIDE*1000-5000;
      s.bdSeen=Object.fromEntries(BD.map(b=>[b.id,1]));s.rcSeen=Object.fromEntries(RC.map(r=>[r.id,1]));
      s.bts=Object.fromEntries(CH.flatMap(ch=>ch.beats.map(beat=>[beat[0],1])));s.chs=CH.map(ch=>ch.id);
      s.tutSeen=Object.fromEntries(Object.keys(TUT).map(id=>[id,1]));s.tutPending=[];s.dbgPh=GR='d';s.nh={look:1,offer:1,stage:4,work:1,lesson:1};
      questTick();render();save();
    });
    const scene=p.locator('#stage .scn'),dlgOk=p.locator('#dlg .dlgbg:not(.fo) [data-a="dlgok"]');
    const noScroll=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
    const drainDlg=async()=>{for(let k=0;k<5&&await p.evaluate(()=>s.dlg.length);k++){await dlgOk.waitFor();await dlgOk.click();await p.waitForTimeout(200)}};
    await drainDlg();
    const trapsImg=()=>scene.locator('[data-k="b:traps"] img.obi').getAttribute('src');
    const img0=await trapsImg();
    // Вдосконалення з картки Горпини (клавіатура); та сама кнопка — у списку.
    await scene.locator('[data-k="cl:horpyna"]').focus();await p.keyboard.press('Enter');
    const upB=p.locator('#popl .nh-pop [data-a="trapUp"]');
    A(await upB.count()===1&&await p.locator('#main .nh-card [data-a="trapUp"]').count()===1,'вдосконалення в картці сцени й списку · '+width);
    const w0=await p.evaluate(()=>[s.r.wood,s.r.scrap]);
    await upB.focus();await p.keyboard.press('Enter');await p.locator('#dlg h2',{hasText:'Ятері Горпини'}).waitFor();await drainDlg();
    A(await p.evaluate(w0=>trapsUpgraded()&&Math.abs(w0[0]-50-s.r.wood)<2&&s.r.scrap===w0[1]-15,w0),'вдосконалено за 50+15 · '+width);
    await p.keyboard.press('Escape');await p.waitForTimeout(100);
    A(await trapsImg()!==img0,'ятері в дворі змінили вигляд · '+width);
    // Особливий улов: справжній перехід циклу, жереб — успіх, риба ×4.
    await p.evaluate(()=>{const R=Math.random,q=[.1,.2,.4];Math.random=()=>q.length?q.shift():R();s.tideEpoch-=TIDE*1000;checks();Math.random=R;render()});
    A(await p.evaluate(()=>JSON.stringify(trapCatch().pend))==='{"k":"fish","q":4}','улов чекає · '+width);
    const sign=scene.locator('[data-k="trapcatch"]');await sign.waitFor();
    A(await sign.getAttribute('aria-label')==='Забрати особливий улов'&&await sign.locator('.bang').count()===1,'знак улову в сцені з підписом · '+width);
    const bx=await sign.boundingBox(),tb=await scene.locator('[data-k="b:traps"]').boundingBox(),sb=await scene.boundingBox();
    A(bx&&tb&&(bx.y+bx.height<=tb.y+2||bx.x>=tb.x+tb.width||bx.x+bx.width<=tb.x)&&bx.x+bx.width<=sb.x+sb.width+1,'знак не перекриває ятері й не виходить за сцену · '+width);
    A(await p.evaluate(()=>{const e=document.querySelector('[data-k="trapcatch"] .obi');return getComputedStyle(e).animationName})===(mobile?'none':'tcb'),'гойдання лише без «зменшеного руху» · '+width);
    A(await p.locator('#main [data-a="trapCatch"]').count()===1,'кнопка улову і в списку дій · '+width);
    // Повний кошик: улов лишається, видно, скільки місця треба.
    await p.evaluate(()=>{s.r.fish=capOf('fish')-1;render()});
    await sign.focus();await p.keyboard.press('Enter');
    A(await p.evaluate(()=>trapCatch().pend?.q===4&&trapCatch().n===0&&/ще для \d риби/.test(s.log[0].m)),'повний кошик: улов чекає, підказано місце · '+width);
    await scene.locator('[data-k="b:traps"]').click();
    const pop=p.locator('#popl .bpop');await pop.waitFor();
    A(/ще для \d риби/.test(await pop.innerText())&&await pop.locator('[data-a="trapCatch"]').count()===1,'картка ятерів: улов і нестача місця · '+width);
    A(await noScroll(),'двір з карткою ятерів без горизонтальної прокрутки · '+width);
    await p.keyboard.press('Escape');
    // Reload: улов той самий, знак на місці.
    await p.evaluate(()=>save());await p.reload();await sign.waitFor();
    A(await p.evaluate(()=>trapCatch().pend?.q===4),'після reload улов той самий · '+width);
    await p.evaluate(()=>{s.r.fish=0;render()});
    await p.locator('#main details.alist > summary').first().click();
    await p.locator('#main details.alist [data-a="trapCatch"]').click();
    A(await p.evaluate(()=>!trapCatch().pend&&s.r.fish>=4&&trapCatch().n===1),'забрано зі списку · '+width);
    A(await sign.count()===0,'знак зник · '+width);
    // П'ятий забраний — пляшка з посланням.
    await p.evaluate(()=>{trapCatch().n=4;const R=Math.random,q=[.1,.9,.9];Math.random=()=>q.length?q.shift():R();s.tideEpoch-=TIDE*1000;checks();Math.random=R;render()});
    await sign.waitFor();await sign.click();
    await p.locator('#dlg h2',{hasText:'Пляшка з посланням'}).waitFor();
    A(await p.evaluate(()=>s.inv.msgbottle===1&&trapCatch().b===1),'пляшка в торбі · '+width);
    A(await noScroll(),'діалог пляшки без горизонтальної прокрутки · '+width);
    await drainDlg();
    await p.close();
  }
  // P4.6.6d (#183): пляшка разом із Петриком, загадка на відпливі (сцена й список), схованка, компас, карта, куточок.
  for(const width of [390,1280]){
    const mobile=width===390,p=await page(width,900,{hasTouch:mobile});
    await p.emulateMedia({reducedMotion:mobile?'reduce':'no-preference'});
    await p.evaluate(()=>{
      s=fresh();popB='';s.tab='home';s.f.looked=1;s.b.hearth=1;s.on.hearth=false;s.r.wood=200;s.r.scrap=60;s.lastAct=Date.now();
      Object.assign(s.f,{gullrack:1,rod:1,deckSeen:1,barrel:1,zinovii:1,rats:1,tracks:1,drown1:1,horpyna:1,bpTraps:1,people:1,tideSeen:1,wreck:1,hook:1});
      s.mst={horpyna:1};s.b.traps=3;s.floors.work=1;Object.assign(s.tabs,{shore:1,tower:1,chron:1,journal:1,hero:1});s.lastNov=s.play;
      s.tideEpoch=Date.now()-(3*TIDE+60)*1000;
      s.bdSeen=Object.fromEntries(BD.map(b=>[b.id,1]));s.rcSeen=Object.fromEntries(RC.map(r=>[r.id,1]));
      s.bts=Object.fromEntries(CH.flatMap(ch=>ch.beats.map(beat=>[beat[0],1])));s.chs=CH.map(ch=>ch.id);
      s.tutSeen=Object.fromEntries(Object.keys(TUT).map(id=>[id,1]));s.tutPending=[];s.dbgPh=GR='d';
      s.nh={look:1,offer:1,stage:4,work:1,lesson:1,trapUp:1};s.trapCatch={cyc:1,pend:null,n:5,b:1};s.inv.msgbottle=1;
      questTick();render();save();
    });
    const scene=p.locator('#stage .scn'),dlgOk=p.locator('#dlg .dlgbg:not(.fo) [data-a="dlgok"]');
    const noScroll=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
    const drainDlg=async()=>{for(let k=0;k<5&&await p.evaluate(()=>s.dlg.length);k++){await dlgOk.waitFor();await dlgOk.click();await p.waitForTimeout(200)}};
    const imgOk=sel=>p.evaluate(sel=>{const i=document.querySelector(sel);return !!i&&i.complete&&i.naturalWidth>0&&i.alt.length>20},sel);
    await drainDlg();
    // Пляшка: картка Петрика з клавіатури, та сама кнопка в списку.
    await scene.locator('[data-k="cl:petryk"]').focus();await p.keyboard.press('Enter');
    const openB=p.locator('#popl .nh-pop [data-a="pkOpen"]');
    A(await openB.count()===1&&await p.locator('#main .nh-card [data-a="pkOpen"]').count()===1,'«Відкрити пляшку разом» у сцені й списку · '+width);
    await openB.focus();await p.keyboard.press('Enter');await p.locator('#dlg h2',{hasText:'Пляшка з посланням'}).waitFor();
    A(await imgOk('#dlg .pk-paper img'),'малюнок у діалозі з описом · '+width);
    A(await noScroll(),'діалог малюнка без горизонтальної прокрутки · '+width);
    await drainDlg();
    // Дві добровільні підказки Петрика.
    await p.locator('#popl .nh-pop [data-a="pkHint"]').click();await p.locator('#dlg h2',{hasText:'Петрик про малюнок'}).waitFor();await drainDlg();
    await p.locator('#popl .nh-pop [data-a="pkHint"]').click();await p.locator('#dlg h2',{hasText:'Ще одна підказка'}).waitFor();await drainDlg();
    A(await p.evaluate(()=>pk().hint===2)&&await p.locator('#popl .nh-pop [data-a="pkHint"]').count()===0,'дві підказки, далі — нічого · '+width);
    // Журнал: лінія «Дивовижі Петрика» на вкладці «Другорядні» рендериться без помилок і без спойлерів.
    await p.keyboard.press('Escape');
    const journal=async()=>{await p.evaluate(()=>{QJ.sel='side.petryk';s.tab='journal';s.jt='goals';render()});await p.locator('#q-side\\.petryk').waitFor();return p.locator('#q-side\\.petryk').innerText()};
    A(/Знайти місце з малюнка/.test(await journal()),'журнал: стадія пошуку · '+width);
    A(await noScroll(),'журнал без горизонтальної прокрутки · '+width);
    await p.evaluate(()=>{s.tab='home';render()});
    // Берег на повній воді: ділянок немає.
    await p.evaluate(()=>{s.tab='shore';render()});await scene.waitFor();
    A(await scene.locator('[data-k^="pk:"]').count()===0,'повна вода — ділянок немає · '+width);
    // Відплив: три ділянки, не перекривають інших точок і одна одну.
    await p.evaluate(()=>{s.tideEpoch=Date.now()-(3*TIDE+TIDE_LOW_START+90)*1000;render()});
    await scene.locator('[data-k="pk:b"]').waitFor();
    A(await scene.locator('[data-k^="pk:"]').count()===4,'відплив — чотири ділянки · '+width);
    const ov=await p.evaluate(()=>{const L=[...document.querySelectorAll('#stage .scn button[data-k]')].map(e=>[e.dataset.k,e.getBoundingClientRect()]),out=[];
      for(const[k,r]of L)if(k.startsWith('pk:'))for(const[k2,r2]of L){if(k2===k||k2.startsWith('pk:')&&k2<k)continue;const ix=Math.min(r.right,r2.right)-Math.max(r.left,r2.left),iy=Math.min(r.bottom,r2.bottom)-Math.max(r.top,r2.top);if(ix>1&&iy>1)out.push(k+'×'+k2)}return out});
    A(!ov.length,'ділянки не перекривають точок берега · '+width+' '+ov.join(','));
    const lab=await scene.locator('[data-k="pk:b"]').getAttribute('aria-label');
    A(/камін/.test(lab)&&!/скарб|хрестик/.test(lab),'нейтральний підпис ділянки · '+width);
    await scene.locator('[data-k="pk:a"]').focus();await p.keyboard.press('Enter');
    A(await p.evaluate(()=>!pk().found&&s.log[0]?.t==='world'),'неправильна ділянка з клавіатури — лише текст · '+width);
    // Список дій берега: малюнок і ділянки; правильна — схованка.
    await p.locator('#main details.shore-alist > summary').click();
    A(await p.locator('#main .shore-alist [data-a="pkLook"]').count()===4&&await p.locator('#main .shore-alist [data-a="pkDrawing"]').count()===1,'паритет списку: чотири ділянки й малюнок · '+width);
    await p.locator('#main .shore-alist [data-a="pkLook"][data-i="e"]').click();
    A(await p.evaluate(()=>!pk().found&&/мокре/.test(s.log[0]?.m||'')),'неправильна ділянка зі списку — пояснення ознаки · '+width);
    await p.locator('#main .shore-alist [data-a="pkLook"][data-i="b"]').click();
    await p.locator('#dlg h2',{hasText:'Схованка під камінням'}).waitFor();
    A(await p.evaluate(()=>pk().found&&s.r.coin>=10&&has('woodcompass')),'схованка знайдена · '+width);
    await drainDlg();
    A(await scene.locator('[data-k^="pk:"]').count()===0,'після знахідки ділянки зникли · '+width);
    await p.evaluate(()=>save());await p.reload();await p.waitForTimeout(300);
    A(await p.evaluate(()=>pk().found&&s.inv.woodcompass===1),'reload: компас чекає на передачу · '+width);
    // Компас Петрикові, карта.
    await p.evaluate(()=>{s.tab='home';render()});
    await scene.locator('[data-k="cl:petryk"]').click();
    await p.locator('#popl .nh-pop [data-a="pkGive"]').click();await p.locator('#dlg h2',{hasText:'Компас для Петрика'}).waitFor();await drainDlg();
    await p.keyboard.press('Escape');await scene.locator('[data-k="cl:petryk"]').click();
    await p.locator('#popl .nh-pop [data-a="pkMap"]').click();await p.locator('#dlg h2',{hasText:'Карта Петрика'}).waitFor();
    A(await imgOk('#dlg .pk-paper img'),'карта Петрика з описом · '+width);
    A(/малює карту/.test(await (async()=>{await drainDlg();const t=await journal();await p.evaluate(()=>{s.tab='home';render()});await p.evaluate(()=>act('pkMap'));return t})()),'журнал: архів завершених · '+width);
    A(await noScroll(),'карта без горизонтальної прокрутки · '+width);
    await drainDlg();await p.keyboard.press('Escape');
    // Куточок дивовиж у хатині: окремі речі з клавіатури.
    await scene.locator('[data-k="nh:hut"]').click();
    const zone=p.locator('#stage .scn[data-scn="zone-hut"]');await zone.waitFor();
    A(await zone.locator('[data-k="zone:hut:wonders"]').count()===1&&await zone.locator('[data-k="zone:hut:pkmap"]').count()===1,'поличка й карта видно в хатині · '+width);
    const hov=await p.evaluate(()=>{const L=[...document.querySelectorAll('#stage .scn button[data-k]')].map(e=>[e.dataset.k,e.getBoundingClientRect()]),out=[];
      for(const[k,r]of L)if(/wonders|pkmap|corner/.test(k))for(const[k2,r2]of L){if(k2===k||/wonders|pkmap|corner/.test(k2)&&k2<k)continue;const ix=Math.min(r.right,r2.right)-Math.max(r.left,r2.left),iy=Math.min(r.bottom,r2.bottom)-Math.max(r.top,r2.top);if(ix>1&&iy>1)out.push(k+'×'+k2)}return out});
    A(!hov.length,'поличка й карта не перекривають інших точок хатини · '+width+' '+hov.join(','));
    await zone.locator('[data-k="zone:hut:corner"]').focus();await p.keyboard.press('Enter');
    await p.locator('#dlg h2',{hasText:'Куточок дивовиж'}).waitFor();
    A(await imgOk('#dlg .pk-shelf img'),'поличка в діалозі · '+width);
    await p.locator('#dlg [data-a="pkItem"][data-i="compass"]').focus();await p.keyboard.press('Enter');
    A(await p.evaluate(()=>/північ/.test(s.dlg[0]?.body||'')),'історія компаса · '+width);
    await drainDlg();
    await p.close();
  }
  // P4.6.6e (#185): Бурштин на камені після подарунка, гра з Петриком, дзвінкий камінець, дзвіночок біля хатини.
  for(const width of [390,1280]){
    const mobile=width===390,p=await page(width,900,{hasTouch:mobile});
    await p.emulateMedia({reducedMotion:mobile?'reduce':'no-preference'});
    await p.evaluate(()=>{
      s=fresh();popB='';s.tab='shore';s.f.looked=1;s.b.hearth=1;s.on.hearth=false;s.r.wood=200;s.r.fish=20;s.lastAct=Date.now();
      Object.assign(s.f,{gullrack:1,rod:1,deckSeen:1,barrel:1,zinovii:1,rats:1,tracks:1,drown1:1,horpyna:1,bpTraps:1,people:1,tideSeen:1,wreck:1,hook:1,seal:1,crab1:1,boat:1});
      s.mst={horpyna:1};s.b.traps=3;s.floors.work=1;Object.assign(s.tabs,{shore:1,tower:1,chron:1,journal:1,hero:1});s.lastNov=s.play;
      s.tideEpoch=Date.now()-(3*TIDE+TIDE_LOW_START+90)*1000;s.sealCyc=tideCyc();
      s.bdSeen=Object.fromEntries(BD.map(b=>[b.id,1]));s.rcSeen=Object.fromEntries(RC.map(r=>[r.id,1]));
      s.bts=Object.fromEntries(CH.flatMap(ch=>ch.beats.map(beat=>[beat[0],1])));s.chs=CH.map(ch=>ch.id);
      s.tutSeen=Object.fromEntries(Object.keys(TUT).map(id=>[id,1]));s.tutPending=[];s.dbgPh=GR='d';
      s.nh={look:1,offer:1,stage:4,work:1,lesson:1};s.pk={open:1};s.inv.kiddrawing=1;s.audio={on:1,amb:0,mus:0,sfx:40};
      questTick();render();save();
    });
    const scene=p.locator('#stage .scn'),dlgOk=p.locator('#dlg .dlgbg:not(.fo) [data-a="dlgok"]');
    const noScroll=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
    const drainDlg=async()=>{for(let k=0;k<5&&await p.evaluate(()=>s.dlg.length);k++){await dlgOk.waitFor();await dlgOk.click();await p.waitForTimeout(200)}};
    const overlaps=(re)=>p.evaluate(re=>{const R=new RegExp(re),L=[...document.querySelectorAll('#stage .scn button[data-k],#stage .scn [data-sk="amb:petryk"]')].map(e=>[e.dataset.k||e.dataset.sk,e.getBoundingClientRect()]),out=[];
      for(const[k,r]of L)if(R.test(k))for(const[k2,r2]of L){if(k2===k||R.test(k2)&&k2<k)continue;const ix=Math.min(r.right,r2.right)-Math.max(r.left,r2.left),iy=Math.min(r.bottom,r2.bottom)-Math.max(r.top,r2.top);if(ix>1&&iy>1)out.push(k+'×'+k2)}return out},re);
    await drainDlg();
    const seal=scene.locator('[data-k="cl:amber"]');await seal.waitFor();
    A(await scene.locator('[data-sk="amb:petryk"]').count()===1,'Петрик стоїть на сухому піску · '+width);
    const ov=await overlaps('cl:amber|amb:petryk|^pk:');
    A(!ov.length,'Бурштин, Петрик і чотири ділянки загадки не перекривають точок берега · '+width+' '+ov.join(','));
    await seal.focus();await p.keyboard.press('Enter');
    const pop=p.locator('#popl .amber-pop');await pop.waitFor();
    A(await pop.locator('[data-a^="amber"]').count()===4,'картка Бурштина: чотири дії · '+width);
    await pop.locator('[data-a="amberPet"]').click();await p.waitForTimeout(60);
    A(await p.evaluate(()=>{const e=document.querySelector('[data-k="cl:amber"] .obi');return document.querySelector('[data-k="cl:amber"]').classList.contains('amb-happy')&&getComputedStyle(e).animationName})===(mobile?'none':'ambNuzzle'),'реакція на погладжування (без руху — статична поза) · '+width);
    await p.locator('#main details.shore-alist > summary').click();
    A(await p.locator('#main .shore-alist .amber-list [data-a^="amber"]').count()===4,'паритет списку дій · '+width);
    await p.locator('#main .shore-alist [data-a="amberPlay"]').click();
    await p.locator('#dlg h2',{hasText:'Дзвінкий камінець'}).waitFor();
    A(await noScroll(),'сцена камінця без горизонтальної прокрутки · '+width);
    await drainDlg();
    // Повна вода: Бурштина немає.
    await p.evaluate(()=>{s.tideEpoch=Date.now()-(3*TIDE+100)*1000;render()});
    A(await scene.locator('[data-k="cl:amber"]').count()===0,'на повній воді Бурштин пірнув · '+width);
    // Удома: дзвіночок.
    await p.evaluate(()=>{s.tab='home';popB='';render()});
    await scene.locator('[data-k="cl:petryk"]').click();
    await p.locator('#popl .nh-pop [data-a="amberChime"]').click();await p.locator('#dlg h2',{hasText:'Вітряний дзвіночок'}).waitFor();await drainDlg();
    await p.keyboard.press('Escape');
    const chime=scene.locator('[data-k="nh:hut"] .amb-chime-in');await chime.waitFor({state:'attached'});
    A(await p.evaluate(()=>getComputedStyle(document.querySelector('[data-k="nh:hut"] .amb-chime-in')).animationName)===(mobile?'none':'ambSway'),'дзвіночок на хатині гойдається лише без «зменшеного руху» · '+width);
    A(await p.evaluate(()=>{const c=document.querySelector('[data-k="nh:hut"] .amb-chime-in').getBoundingClientRect(),h=document.querySelector('[data-k="nh:hut"]').getBoundingClientRect();return c.left>=h.left&&c.right<=h.right&&c.top>=h.top&&c.bottom<=h.bottom}),'дзвіночок у межах хатини, нових точок у дворі немає · '+width);
    await scene.locator('[data-k="cl:petryk"]').click();
    const look=p.locator('#popl .nh-pop [data-a="amberChimeLook"]');await look.focus();await p.keyboard.press('Enter');
    await p.locator('#dlg h2',{hasText:'Вітряний дзвіночок'}).waitFor();await drainDlg();await p.keyboard.press('Escape');
    await p.evaluate(()=>{QJ.sel='side.amber';s.tab='journal';s.jt='goals';render()});
    A(/дзвіночок/.test(await p.locator('#q-side\\.amber').innerText()),'журнал: завершена лінія в архіві · '+width);
    await p.close();
  }
  // P4.6.6f (#187): насичені сцени зі справжніх збережень бота — перекриття точок «Нового дому» з усіма чинними точками,
  // межі сцени, мобільна ширина, клавіатура, звук без автозапуску, картка Бурштина не відкривається сама на новому відпливі.
  {
    const zlib=require('zlib'),fs=require('fs');
    const FX=n=>zlib.gunzipSync(fs.readFileSync(path.join(__dirname,'fixtures','new-home',n+'.json.gz'))).toString();
    const NEW=/^(cl:amber|amb:petryk|pk:|trapcatch|b:traps|nh:hut|cl:horpyna|cl:petryk|zone:hut:)/;
    for(const width of [360,390,1280]){
      const mobile=width<500,p=await page(width,900,{hasTouch:mobile});
      const TIDE_S=await p.evaluate(()=>TIDE);
      await p.emulateMedia({reducedMotion:mobile?'reduce':'no-preference'});
      const ld=async(name,setup)=>{await p.evaluate(([raw,setup])=>{const d=JSON.parse(raw);Date.now=(n=>()=>n)(d.ts);localStorage.setItem(KEY,raw);load();popB='';MG=null;
          s.tutSeen=Object.fromEntries(Object.keys(TUT).map(k=>[k,1]));s.tutPending=[];s.dlg=[];s.at='';s.localZone='';s.cb=null;s.lastAct=Date.now();
          window.__snd=0;if(!window.__sf0)window.__sf0=sfx;sfx=(k,...a)=>{if(k==='windchime')window.__snd++;return window.__sf0(k,...a)};
          if(setup)eval(setup);render()},[FX(name),setup]);await p.waitForTimeout(250)};
      // Критерій — клікабельність: центр кожної точки «Нового дому» натискає саме її, а центри чинних точок, які вона
      // зачіпає прямокутником, і далі належать їм (прозорі поля будівель не рахуються перекриттям). Точку, що поза
      // екраном, спершу прокручуємо в поле зору (рев'ю #188: раніше такі центри пропускались). У межах сцени — весь
      // прямокутник точки, не лише центр. Доступність: назва, фокусованість, поле натискання не менше за 24×24 CSS px (вісім точок довкола центру влучають у саму точку), а де сцена надто щільна — рівноцінна кнопка тієї самої дії поза сценою (виняток WCAG 2.5.8 «рівноцінне»).
      const check=async(tag)=>{await p.evaluate(()=>{s.dlg=[];popB='';render();const t=document.getElementById('toast');if(t)t.style.display='none'});await p.waitForTimeout(80);const r=await p.evaluate(re=>{const R=new RegExp(re),sc=document.querySelector('#stage .scn');if(!sc)return{err:'no scene'};
          const L=[...sc.querySelectorAll('button[data-k]')].map(e=>[e.dataset.k,e]),bad=[],out=[],a11y=[],small=[];
          const ctr=r=>[(r.left+r.right)/2,(r.top+r.bottom)/2];
          const show=e=>{e.scrollIntoView({block:'center',inline:'center',behavior:'instant'});return e.getBoundingClientRect()};
          const at=(x,y)=>{const t=document.elementFromPoint(x,y);return t&&t.closest('[data-k]')};
          for(const[k,e]of L){if(!R.test(k))continue;const r=show(e),B=sc.getBoundingClientRect(),[cx,cy]=ctr(r);
            if(r.left<B.left-1||r.right>B.right+1||r.top<B.top-1||r.bottom>B.bottom+1)out.push(k+' ['+[r.left-B.left,r.top-B.top,B.right-r.right,B.bottom-r.bottom].map(v=>v.toFixed(0))+']');
            const t=at(cx,cy);if(t!==e)bad.push(k+' (центр зайнятий: '+(t?.dataset.k||document.elementFromPoint(cx,cy)?.className||'поза екраном')+')');
            const nm=(e.getAttribute('aria-label')||e.title||e.textContent||'').trim();
            if(!nm)a11y.push(k+': без назви');if(e.tabIndex<0||e.getAttribute('aria-hidden')==='true')a11y.push(k+': недоступна з клавіатури');
            {const miss=[[-11,-11],[11,-11],[-11,11],[11,11],[0,-11],[0,11],[-11,0],[11,0]].filter(([dx,dy])=>at(cx+dx,cy+dy)!==e);if(miss.length){const eq=[...document.querySelectorAll('button[data-a="'+e.dataset.a+'"]')].find(b=>b!==e&&!b.closest('#stage .scn')&&b.dataset.i===e.dataset.i&&(()=>{const q=b.getBoundingClientRect();return q.width>=24&&q.height>=24})());
              if(eq)small.push(k);else a11y.push(k+': поле натискання менше 24×24 ('+r.width.toFixed(0)+'×'+r.height.toFixed(0)+', мимо '+miss.length+') і немає рівноцінної кнопки поза сценою')}}
            for(const[k2,e2]of L){if(k2===k||R.test(k2))continue;const r1=e.getBoundingClientRect(),q=e2.getBoundingClientRect(),ix=Math.min(r1.right,q.right)-Math.max(r1.left,q.left),iy=Math.min(r1.bottom,q.bottom)-Math.max(r1.top,q.top);
              if(ix>1&&iy>1){const q2=show(e2),t2=at(...ctr(q2));if(t2&&t2!==e2&&R.test(t2.dataset.k))bad.push(k2+' (центр закрито '+t2.dataset.k+')')}}}
          scrollTo(0,0);
          return{ov:bad,out,a11y,small,n:L.filter(([k])=>R.test(k)).length+sc.querySelectorAll('[data-sk="amb:petryk"]').length,scroll:document.documentElement.scrollWidth>innerWidth}},NEW.source);
        A(!r.err&&!r.ov.length,'клікабельність точок «Нового дому» · '+tag+' · '+width+' '+(r.ov||[]).join(','));
        A(!r.err&&!r.out.length,'точки цілком у межах сцени · '+tag+' · '+width+' '+(r.out||[]).join(','));
        A(!r.err&&!r.a11y.length,'доступність точок · '+tag+' · '+width+' '+(r.a11y||[]).join(','));
        A(!r.scroll,'без горизонтальної прокрутки · '+tag+' · '+width);if(r.small&&r.small.length)console.log('  [a11y] '+tag+' · '+width+': дрібні точки з рівноцінною кнопкою поза сценою — '+r.small.join(','));return r};
      // Клавіатура: справжні натискання Tab доходять до кожної точки «Нового дому» в сцені, фокус видно, Enter відкриває картку.
      const keys=async(tag,want,openK)=>{await p.evaluate(()=>{s.dlg=[];popB='';render();document.activeElement?.blur();scrollTo(0,0)});
        const got=new Set();let vis=null;
        for(let n=0;n<220&&got.size<want.length;n++){await p.keyboard.press('Tab');const f=await p.evaluate(()=>{const e=document.activeElement;if(!e||!e.dataset.k||!e.closest('#stage'))return null;
            const cs=getComputedStyle(e),lab=e.querySelector('.hsl');return{k:e.dataset.k,v:cs.outlineStyle!=='none'&&parseFloat(cs.outlineWidth)>0||cs.boxShadow!=='none'||!!(lab&&getComputedStyle(lab).display!=='none'),fv:e.matches(':focus-visible')}});
          if(f&&want.includes(f.k)){got.add(f.k);if(vis===null||!f.v||!f.fv)vis=vis===false?false:f.v&&f.fv}}
        const miss=want.filter(k=>!got.has(k));A(!miss.length,'Tab доходить до точок · '+tag+' · '+width+' '+miss.join(','));
        A(vis===true,'фокус клавіатури видно на точках · '+tag+' · '+width);
        if(openK){for(let n=0;n<220;n++){if(await p.evaluate(k=>document.activeElement?.dataset.k===k,openK))break;await p.keyboard.press('Tab')}
          await p.keyboard.press('Enter');await p.waitForTimeout(120);A(await p.evaluate(k=>popB===k||!!document.querySelector('#popl .pop, #popl [role=dialog]'),openK),'Enter відкриває картку '+openK+' · '+width)}};
      // Берег: пошук на відпливі + Бурштин після подарунка + чинні точки (когг, граблі, плавун, краби) — удень і вночі.
      for(const ph of['y','n']){
        await ld('open',`s.tab='shore';s.dbgPh=GR='${ph}';s.tideEpoch=Date.now()-(TIDE*20+TIDE_LOW_START+90)*1000;s.f.seal=1;s.sealCyc=tideCyc();
          s.f.boat=1;s.ship={until:Date.now()+9e5,offers:OFFERS.slice(0,2),done:[]};giveI('rake');s.rakeSand.dry={id:91,kind:'dry',reward:{scrap:1}};s.rakeSand.wet={id:92,kind:'wet',reward:{scrap:1}};
          s.flot={k:'barrel',until:Date.now()+9e5};s.f.fordDone=0;s.f.crab1=1;
`);
        const r=await check('берег, відплив, пошук + Бурштин + когг/граблі/плавун/краби, '+ph);
        A(r.n>=6,'на березі видно ділянки, Бурштина й Петрика · '+ph+' · '+width+' ('+r.n+')');
        if(ph==='y')await keys('берег, відплив',await p.evaluate(re=>[...document.querySelectorAll('#stage .scn button[data-k]')].map(e=>e.dataset.k).filter(k=>new RegExp(re).test(k)),NEW.source),'cl:amber');
      }
      // Подарунок ще лежить: картки Бурштина немає, лише чинна подія; плавун на воді замість бочки.
      await ld('open',`s.tab='shore';s.tideEpoch=Date.now()-(TIDE*20+TIDE_LOW_START+90)*1000;s.f.seal=1;s.sealCyc=tideCyc()-1;s.shf='sealgift';s.shfCyc=tideCyc();
        s.flot=null;s.f.hook=1;s.hookWater.pending={id:7,kind:'plank',reward:{wood:3}};`);
      await check('берег, подарунок + плавун');
      A(await p.locator('#stage [data-k="cl:amber"]').count()===0&&await p.locator('#stage [data-k^="shf:sealgift"]').count()===1,'поки лежить подарунок — лише чинна подія · '+width);
      // Двір: хатина, ятері з уловом, мешканці, дзвіночок — пізнє проходження з усіма будівлями.
      await ld('late',`s.tab='home';s.trapCatch.pend={k:'fish',q:4};`);
      await check('двір, пізнє проходження, улов');
      await keys('двір',['cl:horpyna','cl:petryk','trapcatch'].filter(k=>k),'cl:petryk');
      // Хатина з усіма дивовижами.
      await ld('late',`s.tab='home';s.localZone='hut';`);
      await check('хатина з дивовижами');
      // Журнал і хатина на вузькому екрані.
      await ld('late',`s.tab='journal';s.jt='goals';const j=qjs();j.cat='side';j.arch.side=1;`);
      A(!(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth)),'журнал без горизонтальної прокрутки · '+width);
      // Звук: рендер і reload не грають дзвіночок; лише дія.
      await ld('late',`s.tab='home';s.audio={on:1,amb:0,mus:0,sfx:40};`);
      await p.evaluate(()=>{render();save();load();render()});
      A(await p.evaluate(()=>window.__snd)===0,'рендер і завантаження без звуку · '+width);
      await p.evaluate(()=>{popB='';act('bpop','cl:petryk');act('amberChimeLook')});
      A(await p.evaluate(()=>window.__snd)===1,'дзвіночок звучить лише на дію · '+width);
      // Справжній перехід фаз припливу (рев'ю #188): годинник іде кроками по 30 с, на кожному — штатний checks().
      // Відплив: ділянки загадки й Бурштин є; приплив: їх немає, відкрита картка Бурштина закривається; наступний відплив:
      // ділянки повертаються, Бурштин — лише після нового подарунка, узятого штатною дією, і картка сама не відкривається.
      await ld('open',`s.tab='shore';window.__now=Date.now();Date.now=()=>window.__now;s.f.seal=1;s.tideEpoch=window.__now-(TIDE*20+TIDE_LOW_START+90)*1000;s.sealCyc=tideCyc();s.shf='';s.shfCyc=null;`);
      const step=async(sec,until)=>p.evaluate(([sec,until])=>{const out=[];for(let t=0;t<sec;t+=30){window.__now+=30000;s.lastAct=window.__now;checks();if(s.dlg.length)s.dlg=[];
          const ph=tideLow()?'L':'H';if(!out.length||out[out.length-1][0]!==ph)out.push([ph,tideCyc(),amberHere()?1:0,popB]);if(until&&eval(until))break}render();return out},[sec,until]);
      const vis=async()=>p.evaluate(()=>({pk:document.querySelectorAll('#stage [data-k^="pk:"]').length,am:document.querySelectorAll('#stage [data-k="cl:amber"]').length,pop:popB}));
      A(await p.evaluate(()=>tideLow()&&amberHere()),'старт: відплив, Бурштин на камені · '+width);
      let v=await vis();A(v.pk>=4&&v.am===1,'на відпливі ділянки загадки й Бурштин · '+width+' '+JSON.stringify(v));
      await p.locator('#stage [data-k="cl:amber"]').click();A(await p.locator('#popl .amber-pop').count()===1,'картку Бурштина відкрито · '+width);
      const c0=await p.evaluate(()=>tideCyc());
      let tr=await step(TIDE_S,'!tideLow()');await p.waitForTimeout(60);v=await vis();
      A(tr.some(x=>x[0]==='H')&&v.pk===0&&v.am===0,'приплив настав: ділянок і Бурштина немає · '+width+' '+JSON.stringify(tr)+JSON.stringify(v));
      A(await p.evaluate(()=>popB==='')&&await p.locator('#popl .amber-pop').count()===0,'на приплив картка Бурштина закрилась · '+width);
      tr=await step(TIDE_S*2,'tideLow()');await p.waitForTimeout(60);v=await vis();
      A(await p.evaluate(c=>tideLow()&&tideCyc()===c+1,c0),'наступний відплив, новий цикл · '+width+' '+JSON.stringify(tr));
      A(v.pk>=4&&v.am===0&&v.pop==='','новий відплив: ділянки повернулись, Бурштина ще немає, картка не відкрилась · '+width+' '+JSON.stringify(v));
      // Подарунок тюленя за штатним механізмом: подія з'являється сама або (якщо випадок не випав за вікно) ставиться в слот.
      await step(120,`s.shf==='sealgift'&&shfVisible()==='sealgift'`);
      if(await p.evaluate(()=>shfVisible()!=='sealgift'))await p.evaluate(()=>{s.shf='sealgift';s.shfCyc=tideCyc();render()});
      await p.evaluate(()=>{act('shfgo',shfActionId('sealgift'));s.dlg=[];checks();render()});await p.waitForTimeout(60);v=await vis();
      A(v.am===1&&v.pop===''&&await p.locator('#popl .amber-pop').count()===0,'після нового подарунка Бурштин знову на камені, картка сама не відкрилась · '+width+' '+JSON.stringify(v));
      await p.close();
    }
  }
}

async function notices(page) {
  const live=await page(390,844,{hasTouch:true});
  await live.evaluate(()=>{s=fresh();s.r.ember=s.tot.ember=10;s.f.lk=1;
    s.tutSeen=Object.fromEntries(Object.keys(TUT).map(k=>[k,1]));s.tutPending=[];s.dlg=[];render()});
  await live.evaluate(()=>{say('Фонова подія за таймером','find');render()});
  A(await live.locator('#toast .tst').count()===0,'таймер не спиняє гру плашкою');
  await live.locator('#stage [data-a="look"]').tap();
  A((await live.locator('#toast').innerText()).includes('Жарині потрібне паливо'),'реальний дотик дає плашку за огляд');
  await live.close();
  // Сповіщення внизу (баг автора 01.12.2026, рев'ю #188): «✕» закриває лише натиснуте. Три випадки: події однієї дії;
  // точна колізія старого сейву (однакові час, тип і довжина); однаковий початок тексту за різного часу (колізія DOM-ключа);
  // після reload плашки не повертаються, злиття ×2 не змінює адресацію.
  for(const width of [390,1280]){
    const p=await page(width,900,{hasTouch:width<500});
    const prep=async(fn)=>{await p.evaluate(fn);await p.waitForTimeout(400);await p.evaluate(()=>{s.log=s.log.filter(x=>/подія|сповіщення|предмет/.test(x.m||''));lastToast=null;render()});await p.waitForTimeout(120)};
    const texts=async()=>(await p.locator('#toast .tst .ev-text').allInnerTexts()).sort();
    const close=async(txt)=>{await p.locator('#toast .tst',{hasText:txt}).locator('.tx').click();await p.waitForTimeout(150)};
    await prep(()=>{s=fresh();s.f.looked=1;s.b.hearth=1;s.tab='home';s.tutSeen=Object.fromEntries(Object.keys(TUT).map(k=>[k,1]));s.tutPending=[];render();
      withActionNotice(()=>{say('Перше сповіщення','info');say('Друге сповіщення','find');say('Третє сповіщення','story')});render()});
    A((await texts()).length===3,'три сповіщення однієї дії · '+width);
    await close('Друге сповіщення');let left=await texts();
    A(left.join('|')==='Перше сповіщення|Третє сповіщення','закрито лише натиснуте · '+width+' '+left.join(' / '));
    // Старий сейв: однакові час, тип і довжина; натискаємо саме другий запис.
    await prep(()=>{const t=Date.now();s=fresh();s.f.looked=1;s.b.hearth=1;s.tab='home';s.tutSeen=Object.fromEntries(Object.keys(TUT).map(k=>[k,1]));s.tutPending=[];
      s.log=[{m:'Друга подія',t:'find',at:t},{m:'Перша подія',t:'find',at:t}];delete s.logId;save();load();render()});
    A((await texts()).length===0,'старий сейв: жодний запис не спливає · '+width);
    await p.evaluate(()=>act('tclose',String(s.log.find(x=>x.m==='Друга подія').id)));left=await texts();
    const st=await p.evaluate(()=>s.log.filter(x=>/подія/.test(x.m)).map(x=>x.m+':'+(x.cl?1:0)).join());
    A(left.length===0&&st==='Друга подія:1,Перша подія:0','старий сейв: закрито саме другу, перша лишилась · '+width+' '+left+' '+st);
    // Однаковий початок 24 символів, різний час — два окремі вузли з правильним текстом; reload; ×2.
    await prep(()=>{s=fresh();s.f.looked=1;s.b.hearth=1;s.tab='home';s.tutSeen=Object.fromEntries(Object.keys(TUT).map(k=>[k,1]));s.tutPending=[];render();
      withActionNotice(()=>{say('Знайдено стародавній предмет А','find');const D=Date.now;Date.now=()=>D()+400;say('Знайдено стародавній предмет Б','find');Date.now=D});render()});
    A((await texts()).join('|')==='Знайдено стародавній предмет А|Знайдено стародавній предмет Б','однаковий початок тексту: два окремі сповіщення · '+width+' '+(await texts()).join('/'));
    await p.evaluate(()=>{save();load();lastToast=null;render()});await p.waitForTimeout(120);
    A((await texts()).length===0,'після reload плашки не повертаються · '+width);
    await p.evaluate(()=>{withActionNotice(()=>{say('Знайдено стародавній предмет А','find');say('Знайдено стародавній предмет В','find');say('Знайдено стародавній предмет В','find')});render()});await p.waitForTimeout(120);
    A((await p.locator('#toast .tst',{hasText:'предмет В'}).count())===1&&(await p.locator('#toast .tst',{hasText:'предмет В'}).locator('.tcn').innerText())==='×2','повтор зливається в ×2 · '+width);
    await close('предмет В');left=await texts();A(left.join('|')==='Знайдено стародавній предмет А','злите сповіщення закривається, сусіднє лишається · '+width+' '+left.join('/'));
    // Те саме повідомлення пізніше (не злите, бо між ними інше) показується одним сповіщенням; «✕» не відкриває старішу копію.
    await p.evaluate(()=>{withActionNotice(()=>{say('Інша подія','info');say('Знайдено стародавній предмет А','find')});render()});await p.waitForTimeout(120);
    A((await texts()).filter(x=>/предмет А/.test(x)).length===1,'повторений текст — одне сповіщення · '+width);
    await close('предмет А');A(!(await texts()).some(x=>/предмет А/.test(x)),'закрите не повертається старішою копією · '+width+' '+(await texts()).join('/'));
    await p.evaluate(()=>{startFight('hold','x');say('Фонова подія у бою','lvl');render()});
    A((await texts()).length===0&&!await p.locator('#dlg .dlgbox').count(),'у бою немає сторонніх плашок чи вікон · '+width);
    await p.evaluate(()=>{s.cb=null;s.dlg=[];render()});
    A((await texts()).length===0,'після бою не відтворюється черга · '+width);
    await p.close();
  }
}

async function exploration(page) {
  // P4.7.2 (#191): панель і рухоме світло в трюмі «Мартина». Вхід справжніми кліками зі збереження бота
  // «перед першим входом у трюм»; миша, справжні дотики (CDP touch: дотик, перетягування плями, свайп сторінки),
  // клавіатура (Tab/Enter/стрілки/Escape), resize, перехід між зонами, діалог, бій, reload, reduced motion.
  {
    const zlib=require('zlib'),fs=require('fs');
    const PRE=zlib.gunzipSync(fs.readFileSync(path.join(__dirname,'fixtures','explore','prehold.json.gz'))).toString();
    for(const width of [360,390,1280]){
      const mobile=width<500,p=await page(width,mobile?780:900,{hasTouch:mobile,isMobile:mobile});
      const tag=' · '+width;
      await p.emulateMedia({reducedMotion:width===360?'reduce':'no-preference'});
      await p.evaluate(raw=>{const d=JSON.parse(raw),t0=performance.now();Date.now=()=>d.ts+Math.round(performance.now()-t0);localStorage.setItem(KEY,raw);load();
        s.dlg=[];delete s.tutSeen.xlight;s.tutPending=[];s.lastAct=Date.now();render()},PRE);
      await hideToasts(p);
      await p.waitForTimeout(250);
      const st=()=>p.evaluate(()=>({on:xlActive(),x:XL.x,y:XL.y,zone:localCurrent(),open:toolOpen('light'),xl:JSON.stringify(s.localProgress.hold?.xl||{}),
        ribs:!!s.localProgress.hold?.ribs,wearX:!!s.localProgress.hold?.xlWear,log:s.log[0]?.id,cb:!!s.cb,fold:s.tools.fold,dlg:s.dlg.length,sy:scrollY,sw:document.documentElement.scrollWidth}));
      const clickK=async k=>{const el=p.locator(`#stage [data-k="${k}"]`);await el.scrollIntoViewIfNeeded();if(mobile)await el.tap();else await el.click()};
      const drainDlg=async()=>{await p.evaluate(()=>{while(s.dlg.length)act('dlgok');render()});await p.waitForTimeout(150)};
      // Справжній шлях: Берег → палуба → трюм.
      await p.evaluate(()=>{act('tab','shore');render()});await p.waitForTimeout(150);
      await clickK('zone:enter:deck');await p.waitForTimeout(150);
      A(!await p.locator('.xlp').count(),'на палубі панелі немає'+tag);
      await clickK('zone:enter:hold');await p.waitForTimeout(300);
      let S=await st();
      A(S.zone==='hold'&&S.open,'перший вхід у трюм відкриває ліхтар'+tag);
      A(await p.locator('#dlg .k-tutorial').count()===1,'коротка довідка про ліхтар'+tag);
      await drainDlg();
      const panel=p.locator('.xlp');
      A(await panel.count()===1,'панель під сценою'+tag);
      const pb=await panel.boundingBox(),sb=await p.locator('#stage .scn').boundingBox();
      A(pb.y>=sb.y+sb.height-2&&pb.x>=0&&pb.x+pb.width<=width+1,'панель не перекриває сцену й уміщується'+tag+' '+JSON.stringify([pb,sb]));
      const btnH=await p.$$eval('.xlp button',L=>L.map(b=>Math.round(b.getBoundingClientRect().height)));
      A(btnH.every(h=>h>=40),'кнопки панелі не нижчі за 40 px'+tag+' '+btnH);
      A(await p.$$eval('.xlp button',L=>L.map(b=>b.textContent.trim()).join('|'))==='Інструменти▾|Руки|Каганець','лише руки й каганець'+tag);
      A((await st()).sw<=width,'без горизонтальної прокрутки сторінки'+tag);
      // Увімкнути ліхтар.
      const lightBtn=p.locator('.xlp [data-a="xlTool"][data-i="light"]');
      if(mobile)await lightBtn.tap();else await lightBtn.click();
      await p.waitForTimeout(150);S=await st();
      A(S.on&&await p.locator('#stage .xl-spot').count()===1,'пляма світла'+tag);
      A(await p.locator('.xlp [data-i="light"][aria-pressed="true"]').count()===1,'видно активний режим'+tag);
      const L2C=async(x,y)=>p.evaluate(([x,y])=>{const sc=document.querySelector('#stage .scn'),r=sc.getBoundingClientRect();return[r.left+sc.clientLeft+x/LZW*sc.clientWidth,r.top+sc.clientTop+y/LZH*sc.clientHeight]},[x,y]);
      const wear=await p.evaluate(()=>{const t=xlTargets('hold').find(t=>t.k==='xlWear');return[t.x+t.w/2,t.y+t.h/2]});
      const ribs=await p.evaluate(()=>{const o=localDef('hold').objects.ribs;return[o.x+8,o.y+30]});
      const log0=(await st()).log;
      if(!mobile){
        const [cx,cy]=await L2C(...wear);await p.mouse.move(cx,cy,{steps:6});await p.waitForTimeout(120);S=await st();
        A(Math.abs(S.x-wear[0])<=2&&Math.abs(S.y-wear[1])<=2,'пляма йде за курсором у логічних координатах'+tag+' '+[S.x,S.y,wear]);
        A(S.xl.includes('xlWear')&&!S.ribs,'миша виявляє деталь, не запускаючи дій'+tag);await p.waitForTimeout(400);
        A(await p.locator('#stage [data-k="zone:hold:xlWear"].xl-known').count()===1,'виявлена деталь стає кнопкою'+tag);
        // Клік по порожньому місцю нічого не робить, по об'єкту — штатна дія.
        const [ex,ey]=await L2C(160,140);await p.mouse.click(ex,ey);await p.waitForTimeout(100);
        {const S3=await st();A(!S3.ribs&&!S3.wearX,'клік у порожнє місце не запускає дій'+tag)}
        await p.locator('#stage [data-k="zone:hold:ribs"]').click();await p.waitForTimeout(100);
        A((await st()).ribs,'клік по об’єкту — звичайний огляд'+tag);
      }else{
        const cdp=await p.context().newCDPSession(p);
        const touch=async(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,radiusX:4,radiusY:4,force:1,id:1}]});
        // Дотик у місце ставить пляму.
        const [tx,ty]=await L2C(...wear);await p.touchscreen.tap(tx,ty);await p.waitForTimeout(150);S=await st();
        A(Math.abs(S.x-wear[0])<=3&&Math.abs(S.y-wear[1])<=3&&S.xl.includes('xlWear'),'дотик ставить пляму й виявляє деталь'+tag+' '+[S.x,S.y]);
        // Перетягування самої плями.
        const [hx,hy]=await L2C(S.x,S.y),[bx,by]=await L2C(200,120),sy0=(await st()).sy;
        await touch('touchStart',hx,hy);for(let i=1;i<=8;i++){await touch('touchMove',hx+(bx-hx)*i/8,hy+(by-hy)*i/8);await p.waitForTimeout(16)}await touch('touchEnd');await p.waitForTimeout(150);
        S=await st();
        A(Math.abs(S.x-200)<=4&&Math.abs(S.y-120)<=4,'перетягування плями пальцем'+tag+' '+[S.x,S.y]);
        A(!S.wearX&&!S.ribs&&S.sy===sy0,'перетягування не запускає дій і не гортає сторінку'+tag);
        // Свайп поза плямою гортає сторінку, пляма лишається.
        const [wx,wy]=await L2C(40,40);
        await touch('touchStart',wx,wy);for(let i=1;i<=10;i++){await touch('touchMove',wx,wy-26*i);await p.waitForTimeout(16)}await touch('touchEnd');await p.waitForTimeout(250);
        const S2=await st();
        A(S2.sy>S.sy&&S2.x===S.x&&S2.y===S.y,'свайп поза плямою гортає сторінку, а не світло'+tag+' '+[S.sy,S2.sy]);
        await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(100);
        // Дотик до об'єкта — штатна дія.
        await p.locator('#stage [data-k="zone:hold:ribs"]').tap();await p.waitForTimeout(120);
        A((await st()).ribs,'дотик до об’єкта — звичайний огляд'+tag);
        // Дотик до плями над об'єктом без руху — дія того, що під нею (виявлена деталь), а не огляд плямою.
        await p.evaluate(()=>{delete s.localProgress.hold.xlWear;const o=localDef('hold').objects.xlWear;xlMove(o.x+17,o.y+5);render()});await p.waitForTimeout(80);
        const bar=await p.evaluate(()=>!!s.localProgress.hold.xlWear);
        const [px,py]=await p.evaluate(()=>{const h=document.querySelector('.xl-h').getBoundingClientRect();return[h.left+h.width/2,h.top+h.height/2]});
        await touch('touchStart',px,py);await touch('touchEnd');await p.waitForTimeout(150);
        A(!bar&&await p.evaluate(()=>!!s.localProgress.hold.xlWear),'дотик до плями передає натискання об’єкту під нею'+tag);
      }
      // Resize: координати плями відповідають сцені.
      await p.evaluate(()=>{xlMove(100,60)});await p.setViewportSize({width:mobile?width:900,height:mobile?700:800});await p.waitForTimeout(200);
      const off=await p.evaluate(()=>{const sc=document.querySelector('#stage .scn'),r=sc.getBoundingClientRect(),sp=sc.querySelector('.xl-spot').getBoundingClientRect(),L=lightNow();
        const ex=r.left+sc.clientLeft+(XL.x)/LZW*sc.clientWidth,ey=r.top+sc.clientTop+(XL.y)/LZH*sc.clientHeight;return Math.hypot(sp.left+sp.width/2-ex,sp.top+sp.height/2-ey)});
      A(off<2,'після зміни розміру пляма там, де логічні координати'+tag+' '+off.toFixed(2));
      await p.setViewportSize({width,height:mobile?780:900});await p.waitForTimeout(150);
      // Клавіатура: вихід Escape, вхід з клавіатури, стрілки, Enter.
      await p.keyboard.press('Escape');await p.waitForTimeout(150);
      A(!(await st()).on&&await p.evaluate(()=>document.activeElement?.dataset?.i==='light'),'Escape вимикає ліхтар і повертає фокус на кнопку'+tag);
      await p.keyboard.press('Enter');await p.waitForTimeout(200);
      A((await st()).on&&await p.evaluate(()=>document.activeElement?.classList.contains('xl-h')),'Enter з клавіатури вмикає світло й фокусує пляму'+tag);
      A(await p.evaluate(()=>getComputedStyle(document.activeElement).outlineStyle!=='none'),'фокус плями видно'+tag);
      await p.evaluate(()=>{const o=localDef('hold').objects.ribs;xlMove(o.x+8-30,o.y+30)});const x0=(await st()).x;
      for(let i=0;i<5;i++)await p.keyboard.press('ArrowRight');
      S=await st();A(S.x===x0+30,'стрілки рухають пляму'+tag+' '+[x0,S.x]);
      const sy1=S.sy;await p.keyboard.press('ArrowDown');await p.keyboard.press('ArrowUp');
      A((await st()).sy===sy1,'стрілки в режимі не гортають сторінку'+tag);
      await p.evaluate(()=>{delete s.localProgress.hold.ribs});await p.keyboard.press('Enter');await p.waitForTimeout(120);
      A(await p.evaluate(()=>!!s.localProgress.hold.ribs),'Enter оглядає освітлений об’єкт'+tag);
      // Діалог: клавіші не перехоплюються.
      await p.evaluate(()=>{dlg({k:'world',title:'Тест',body:'<p>…</p>'});render()});await p.waitForTimeout(120);
      const xd=(await st()).x;await p.keyboard.press('ArrowLeft');
      A((await st()).x===xd,'при діалозі стрілки не рухають світло'+tag);
      await drainDlg();
      // Згортання й reload.
      await p.locator('.xlp .xlf').click();await p.waitForTimeout(100);
      A((await st()).fold===1&&await p.locator('.xlp [data-a="xlTool"]').count()===0,'панель згортається'+tag);
      await p.reload();await p.waitForTimeout(500);
      await p.evaluate(()=>{s.dlg=[];render()});await p.waitForTimeout(150);
      S=await st();
      A(S.zone==='hold'&&!S.on&&S.fold===1&&!await p.locator('#stage .xl-spot').count(),'reload: згортання збережено, світло вимкнене'+tag);
      await p.locator('.xlp .xlf').click();await p.waitForTimeout(100);
      // Перехід у бій: режим вимкнено. Пацюки ще в трюмі (збереження до першого входу).
      await p.locator('.xlp [data-i="light"]').click();await p.waitForTimeout(100);
      A((await st()).on,'світло знову ввімкнено'+tag);
      await p.evaluate(()=>{act('zoneAct','hold:rats');render()});await p.waitForTimeout(250);
      S=await st();A(S.cb&&!S.on&&!await p.locator('.xlp').count(),'у бою режим і панель вимкнено'+tag);
      await p.evaluate(()=>{s.cb=null;s.f.rats=1;render()});
      // Перехід між зонами: режим не переходить разом із гравцем.
      await p.evaluate(()=>{act('xlTool','light');act('zoneBack','hold');render()});await p.waitForTimeout(120);
      S=await st();A(S.zone==='deck'&&!S.on,'перехід між зонами вимикає світло'+tag);
      A((await st()).sw<=width,'без горизонтальної прокрутки наприкінці'+tag);
      await p.close();
    }
  }
  // P4.7.2, рев'ю #192: застарілі сенсорні жести. Дотик почався в одній сцені/сесії, а закінчився після виходу,
  // зміни зони, діалогу, вимкнення світла чи завантаження — нічого не рухається, не натискається й не відкривається.
  // Також pointercancel, швидкі незалежні дотики й курсор поза сценою під час утримання світла.
  {
    const zlib=require('zlib'),fs=require('fs');
    const PRE=zlib.gunzipSync(fs.readFileSync(path.join(__dirname,'fixtures','explore','prehold.json.gz'))).toString();
    const boot=async(p)=>{await p.evaluate(raw=>{const d=JSON.parse(raw),t0=performance.now();Date.now=()=>d.ts+Math.round(performance.now()-t0);localStorage.setItem(KEY,raw);load();
        s.dlg=[];s.tutSeen.xlight=1;s.tutPending=[];s.f.rats=1;s.localProgress.hold={visited:1,navDoor:1};act('tab','shore');s.localZone='hold';toolsSanitize();render()},PRE);
      await hideToasts(p);await p.waitForTimeout(200)};
    const fp=p=>p.evaluate(()=>JSON.stringify([s.localZone,s.localProgress,!!s.cb,s.dlg.length,XL.on,XL.x,XL.y,s.eq.light]));
    const L2C=(p,x,y)=>p.evaluate(([x,y])=>{const sc=document.querySelector('#stage .scn'),r=sc.getBoundingClientRect();return[r.left+sc.clientLeft+x/LZW*sc.clientWidth,r.top+sc.clientTop+y/LZH*sc.clientHeight]},[x,y]);
    for(const width of [360,390]){
      const p=await page(width,780,{hasTouch:true,isMobile:true}),tag=' · '+width;await boot(p);
      const cdp=await p.context().newCDPSession(p);
      const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'||type==='touchCancel'?[]:[{x,y,radiusX:4,radiusY:4,force:1,id:1}]});
      // Пляму ставимо над входом у трюм, тобто над тим місцем палуби, де після виходу буде кнопка «Спуститися в трюм».
      const lightOn=async(x,y)=>{await p.evaluate(([x,y])=>{if(!xlActive())act('xlTool','light');xlMove(x,y);render()},[x,y]);await p.waitForTimeout(120);
        return p.evaluate(()=>{const h=document.querySelector('.xl-h').getBoundingClientRect();return[h.left+h.width/2,h.top+h.height/2]})};
      const cases=[
        ['вихід із трюму',()=>{act('zoneBack','hold');render()}],
        ['діалог',()=>{dlg({k:'world',title:'Тест',body:'<p>…</p>'});render()}],
        ['«Руки»',()=>{act('xlTool','hands');render()}],
        ['завантаження збереження',()=>{save();load();render()}]
      ];
      for(const [name,fn] of cases){
        await boot(p);
        const [hx,hy]=await lightOn(131,75);
        await touch('touchStart',hx,hy);
        await p.evaluate(fn);await p.waitForTimeout(150);
        const before=await fp(p);
        await touch('touchMove',hx+30,hy+10);await touch('touchEnd');await p.waitForTimeout(250);
        A(await fp(p)===before,'застарілий дотик після «'+name+'» нічого не рухає й не натискає'+tag+' '+before+' → '+await fp(p));
        await p.evaluate(()=>{s.dlg=[];render()});
      }
      // Дотик без руху після виходу: та сама точка над входом у трюм.
      await boot(p);{const [hx,hy]=await lightOn(131,75);await touch('touchStart',hx,hy);await p.evaluate(()=>{act('zoneBack','hold');render()});await p.waitForTimeout(150);
        await touch('touchEnd');await p.waitForTimeout(250);
        A(await p.evaluate(()=>s.localZone==='deck'),'нерухомий старий дотик не повертає в трюм'+tag)}
      // Повтор у тому самому місці після скасованого жесту: новий незалежний дотик не поглинається —
      // ні коли завершальний клік старого дотику прийшов, ні коли браузер його не надіслав.
      await boot(p);{
        const [hx,hy]=await lightOn(131,75);
        await touch('touchStart',hx,hy);await p.evaluate(()=>{act('zoneBack','hold');render()});await p.waitForTimeout(150);
        await touch('touchEnd');await p.waitForTimeout(80);
        A(await p.evaluate(()=>s.localZone==='deck'),'старий дотик погашено'+tag);
        await p.touchscreen.tap(hx,hy);await p.waitForTimeout(250);
        A(await p.evaluate(()=>s.localZone==='hold'),'новий дотик у тому самому місці одразу після скасованого працює'+tag);
        await p.evaluate(()=>{act('zoneBack','hold');render()});await p.waitForTimeout(150);
        // Стан «клік не прийшов»: беремо актуальну точку вже на палубі після перемальовування.
        // Старий і новий ввід мають ті самі координати, навіть якщо попередній перехід зсунув сцену.
        const entrance=p.locator('#stage [data-k="zone:enter:hold"]');
        await entrance.scrollIntoViewIfNeeded();
        const point=await entrance.evaluate(el=>{
          const {left,top,width,height}=el.getBoundingClientRect();
          return [Math.round(left+width/2),Math.round(top+height/2)];
        });
        await p.evaluate(([x,y])=>{XLP.skip={gen:XL.gen,x,y,t:Date.now(),any:true}},point);
        await p.touchscreen.tap(...point);await p.waitForTimeout(250);
        const reentered=await p.evaluate(()=>[s.localZone,!!XLP.skip]);
        A(reentered[0]==='hold'&&!reentered[1],'якщо старий клік не прийшов, новий дотик у тій самій точці все одно працює'+tag+' '+reentered);
      }
      // pointercancel.
      await boot(p);{const [hx,hy]=await lightOn(150,70),before=await fp(p);await touch('touchStart',hx,hy);await touch('touchCancel');await p.waitForTimeout(200);
        A(await fp(p)===before,'скасований дотик нічого не робить'+tag)}
      // Швидкі незалежні дотики: поставити пляму, одразу торкнутися об'єкта — дія виконується.
      await boot(p);{
        await lightOn(60,130);
        const [ax,ay]=await L2C(p,175,125);await p.touchscreen.tap(ax,ay);await p.waitForTimeout(60);
        const rb=await p.locator('#stage [data-k="zone:hold:ribs"]').boundingBox();
        await p.touchscreen.tap(rb.x+rb.width/2,rb.y+rb.height*0.8);await p.waitForTimeout(200);
        const S=await p.evaluate(()=>[XL.x,XL.y,!!s.localProgress.hold.ribs]);
        A(Math.abs(S[0]-175)<=3&&S[2],'наступний незалежний дотик не поглинається'+tag+' '+S);
        const [cx,cy]=await L2C(p,300,140);await p.touchscreen.tap(cx,cy);await p.waitForTimeout(120);
        A(await p.evaluate(()=>Math.abs(XL.x-300)<=3),'повторний дотик знову ставить пляму'+tag);
      }
      await p.close();
    }
    // Курсор поза сценою під час утримання світла: час поза сценою не зараховується.
    {
      const p=await page(1280,900);await boot(p);
      await p.evaluate(()=>{act('xlTool','light');render()});
      const t=await p.evaluate(()=>{const t=xlTargets('hold').find(t=>t.k==='xlTally');return[t.x+t.w/2,t.y+t.h/2]});
      const [tx,ty]=await L2C(p,...t);
      await p.mouse.move(tx,ty);await p.waitForTimeout(200);
      await p.mouse.move(tx,ty+600);await p.waitForTimeout(600);
      A(await p.evaluate(()=>XL.away&&XL.on&&!s.localProgress.hold.xl?.xlTally),'курсор поза сценою: режим лишається, нічого не виявлено · 1280');
      await p.mouse.move(tx,ty);await p.waitForTimeout(220);
      A(await p.evaluate(()=>!s.localProgress.hold.xl?.xlTally),'повернення курсора починає відлік спочатку · 1280');
      await p.waitForTimeout(350);
      A(await p.evaluate(()=>s.localProgress.hold.xl?.xlTally===1),'0,4 с у сцені — риски виявлено · 1280');
      // aria-live: стан після зупинки руху, виявлення й огляд — змістовні повідомлення.
      await p.evaluate(()=>{XL.hold={};delete s.localProgress.hold.xl;delete s.localProgress.hold.xlWear;render()});
      const sr=()=>p.evaluate(()=>document.getElementById('xlsr').textContent);
      const ribsC=await p.evaluate(()=>{const o=localDef('hold').objects.ribs;return[o.x+8,o.y+30]});
      {const [rx,ry]=await L2C(p,...ribsC);await p.mouse.move(rx,ry);await p.waitForTimeout(600);}
      A(/Світло під шпангоутами/.test(await sr())&&/шпангоут/.test(await sr()),'після зупинки плями озвучується, що освітлено · 1280 '+await sr());
      const wr=await p.evaluate(()=>{const t=xlTargets('hold').find(t=>t.k==='xlWear');return[t.x+t.w/2,t.y+t.h/2]});
      {const [wx,wy]=await L2C(p,...wr);await p.mouse.move(wx,wy);await p.waitForTimeout(80);}
      A(/світлі дошки біля трапа/.test(await sr()),'виявлення озвучується одразу · 1280 '+await sr());
      await p.evaluate(()=>{act('xlTool','hands');render()});await p.waitForTimeout(100);
      A(await sr()==='','вихід із режиму очищає aria-live · 1280');
      await p.locator('.xlp [data-i="light"]').focus();await p.keyboard.press('Enter');await p.waitForTimeout(150);
      await p.evaluate(([x,y])=>xlMove(x,y),wr);await p.keyboard.press('Enter');await p.waitForTimeout(150);
      A(/витерті до світлого дерева/.test(await sr()),'огляд Enter озвучує побачене · 1280 '+await sr());
      // Діалог: озвучення очищено, утримання скинуто.
      await p.evaluate(()=>{const o=localDef('hold').objects.ribs;xlMove(o.x+8,o.y+30);dlg({k:'world',title:'Тест',body:'<p>…</p>'});render()});await p.waitForTimeout(100);
      A(await p.evaluate(()=>XL.paused&&document.getElementById('xlsr').textContent===''&&!document.getElementById('xlstat')?.textContent),'діалог призупиняє режим і очищає озвучення · 1280');
      await p.evaluate(()=>{while(s.dlg.length)act('dlgok');render()});
      {const [rx,ry]=await L2C(p,...ribsC);await p.mouse.move(rx+3,ry);await p.waitForTimeout(600);}
      A(!await p.evaluate(()=>XL.paused)&&/Світло/.test(await sr()),'після діалогу озвучення відновлюється · 1280 '+await sr());
      await p.close();
    }
  }
  // P4.7.2, рев'ю #192: штурманський відсік зі світлом справжнім введенням. Штормовий ліхтар береться кнопкою панелі,
  // кільця — дотиками/кліками, двері відчиняються, у відсіку — миша/дотик/клавіатура, цятки, скринька, клікабельність, вихід.
  {
    const zlib=require('zlib'),fs=require('fs');
    const PRE=zlib.gunzipSync(fs.readFileSync(path.join(__dirname,'fixtures','explore','prehold.json.gz'))).toString();
    for(const width of [360,390,1280]){
      const mobile=width<500,p=await page(width,mobile?780:900,{hasTouch:mobile,isMobile:mobile}),tag=' · '+width;
      await p.evaluate(raw=>{const d=JSON.parse(raw),t0=performance.now();Date.now=()=>d.ts+Math.round(performance.now()-t0);localStorage.setItem(KEY,raw);load();
        s.dlg=[];s.tutSeen.xlight=1;s.tutPending=[];s.f.rats=1;giveI('storm');s.eq.light='lamp';act('tab','shore');s.localZone='deck';render()},PRE);
      await hideToasts(p);await p.waitForTimeout(200);
      const hit=async loc=>{const b=await loc.boundingBox();const x=b.x+b.width/2,y=b.y+b.height/2;if(mobile)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y);await p.waitForTimeout(150)};
      const zone=()=>p.evaluate(()=>localCurrent());
      await hit(p.locator('#stage [data-k="zone:enter:hold"]'));
      A(await zone()==='hold','у трюм справжнім натисканням'+tag);
      // Пряме покращення штатною дією з панелі.
      await hit(p.locator('.xlp [data-a="equip"][data-i="storm"]'));
      A(await p.evaluate(()=>s.eq.light==='storm'&&has('lamp')),'штормовий ліхтар узято кнопкою панелі, каганець лишився'+tag);
      await hit(p.locator('#stage [data-k="zone:hold:navDoor"]'));
      await hit(p.locator('#stage [data-k="zone:hold:navMarks"]'));
      A(await p.evaluate(()=>s.localProgress.hold.navMarks===1&&xlActive()),'огляд кілець вмикає світло й фіксує позначки'+tag);
      A(await p.locator('#stage .xl-hid img').count()===0||await p.evaluate(()=>!document.querySelector('#stage .xl-hid')?.innerHTML.includes('navDoor')),'після огляду позначки — частина дверей, не шар маски'+tag);
      // Кільця: якір (0), зірка (2), маяк (3); старт — хвиля (1). Натискання крізь пляму передаються кільцям.
      for(const [r,n] of [[1,3],[2,1],[3,2]])for(let i=0;i<n;i++)await hit(p.locator(`#stage [data-k="zone:hold:ring${r}"]`));
      A(await p.evaluate(()=>navRings(s.localProgress.hold).join()==='0,2,3'),'кільця виставлено справжніми натисканнями'+tag+' '+await p.evaluate(()=>navRings(s.localProgress.hold).join()));
      await hit(p.locator('#stage [data-k="zone:hold:navTry"]'));
      A(await p.evaluate(()=>s.localProgress.hold.navOpen===1),'засувка відчиняється чинним розв’язком'+tag);
      await hit(p.locator('#stage [data-k="zone:enter:navigator"]'));
      A(await zone()==='navigator'&&await p.evaluate(()=>!XL.on&&XL.zone===''),'у відсіку світло вимкнене, тимчасовий стан очищено'+tag);
      A(await p.locator('.xlp [data-i="light"]').count()===1,'панель є й у відсіку'+tag);
      // Клікабельність без режиму й у режимі: центри точок сцени належать їм.
      const clickable=()=>p.evaluate(()=>{const sc=document.querySelector('#stage .scn'),bad=[];for(const b of sc.querySelectorAll('button[data-a]')){b.scrollIntoView({block:'center',inline:'center',behavior:'instant'});
        const r=b.getBoundingClientRect(),cx=(r.left+r.right)/2,cy=(r.top+r.bottom)/2,t=document.elementFromPoint(cx,cy);
        // На сенсорному екрані ручка плями передає дотик об'єкту під нею (перевірено окремо) — рахуємо наступний шар.
        const u=t&&t.closest('.xl-h')?document.elementsFromPoint(cx,cy).find(n=>!n.closest('.xl-h')&&n.closest('[data-a]')):t;if(!b.contains(u))bad.push(b.dataset.k)}scrollTo(0,0);return bad});
      A(!(await clickable()).length,'точки відсіку клікабельні без режиму'+tag);
      await hit(p.locator('.xlp [data-i="light"]'));
      A(await p.evaluate(()=>xlActive()&&lightNow().id==='storm'),'світло у відсіку ввімкнено з панелі'+tag);
      const pins=await p.evaluate(()=>{const t=xlTargets('navigator').find(t=>t.k==='xlPins');return[t.x+t.w/2,t.y+t.h/2]});
      const [px,py]=await p.evaluate(([x,y])=>{const sc=document.querySelector('#stage .scn'),r=sc.getBoundingClientRect();return[r.left+sc.clientLeft+x/LZW*sc.clientWidth,r.top+sc.clientTop+y/LZH*sc.clientHeight]},pins);
      if(mobile)await p.touchscreen.tap(px,py);else await p.mouse.move(px,py,{steps:5});
      await p.waitForTimeout(500);
      A(await p.evaluate(()=>s.localProgress.navigator.xl?.xlPins===1&&!s.localProgress.navigator.xlPins),'світло виявляє цятки, суть ще невідома'+tag);
      A(await p.locator('#stage [data-k="zone:navigator:xlPins"]').count()===1,'виявлена деталь стала точкою сцени'+tag);
      A(!(await clickable()).length,'усі точки відсіку клікабельні в режимі світла'+tag+' '+(await clickable()).join());
      // Клавіатура: Escape → кнопка ліхтаря → Enter → стрілки → Enter оглядає цятки.
      await p.keyboard.press('Escape');await p.waitForTimeout(120);
      A(await p.evaluate(()=>!XL.on&&document.activeElement?.dataset?.i==='light'),'Escape у відсіку повертає руки й фокус'+tag);
      await p.keyboard.press('Enter');await p.waitForTimeout(150);
      await p.evaluate(([x,y])=>xlMove(x-12,y),pins);
      await p.keyboard.press('ArrowRight');await p.keyboard.press('ArrowRight');await p.keyboard.press('Enter');await p.waitForTimeout(200);
      A(await p.evaluate(()=>s.localProgress.navigator.xlPins===1&&/цвяшків/.test(s.log[0].m)),'стрілки й Enter оглядають цятки'+tag);
      // Скринька — чинна дія натисканням, незалежно від режиму.
      await hit(p.locator('#stage [data-k="zone:navigator:navCache"]'));
      await p.evaluate(()=>{while(s.dlg.length)act('dlgok');render()});
      A(await p.evaluate(()=>s.localProgress.navigator.navCache===1&&has('sextant')),'скринька відчиняється, секстант отримано'+tag);
      // Вихід і повернення.
      await hit(p.locator('#stage [data-k="zone:back:navigator"]'));
      A(await zone()==='hold'&&await p.evaluate(()=>!XL.on),'вихід до трюму вимикає світло'+tag);
      await hit(p.locator('#stage [data-k="zone:enter:navigator"]'));
      A(await p.locator('#stage [data-k="zone:navigator:xlPins"].xl-known').count()===1,'оглянута деталь лишається після повернення'+tag);
      A(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'без горизонтальної прокрутки'+tag);
      await p.close();
    }
  }
  // P4.7.3 (#193): полиця, архів, огляд, нотатки й літопис. Старі збереження бота (міграція без вигаданих дат),
  // справжні натискання мишею/дотиком і клавіатура; крайні випадки описано: непрочитаний лист (знято позначку прочитання),
  // велика колекція (усі OD).
  {
    const zlib=require('zlib'),fs=require('fs');
    const FX=n=>zlib.gunzipSync(fs.readFileSync(path.join(__dirname,'fixtures','new-home',n+'.json.gz'))).toString();
    const PRE=zlib.gunzipSync(fs.readFileSync(path.join(__dirname,'fixtures','explore','prehold.json.gz'))).toString();
    for(const width of [360,390,1280]){
      const mobile=width<500,p=await page(width,mobile?780:900,{hasTouch:mobile}),tag=' · '+width;
      await hideToasts(p);
      const ld=async(raw,setup)=>{await p.evaluate(([raw,setup])=>{const d=JSON.parse(raw);Date.now=()=>d.ts;if(setup)eval(setup);localStorage.setItem(KEY,JSON.stringify(d));load();s.dlg=[];s.tutPending=[];popB='';render()},[raw,setup||'']);await p.waitForTimeout(200)};
      const calm=()=>p.evaluate(()=>{if(s.dlg.length){while(s.dlg.length)act('dlgok');render()}});
      const hit=async loc=>{for(let n=0;;n++){await calm();try{if(mobile)await loc.tap({timeout:4000});else await loc.click({timeout:4000});break}catch(e){if(n>=4)throw e}}await p.waitForTimeout(150)};
      const ov=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
      // Підвкладка журналу через дворівневу навігацію: спершу розділ, потім підвкладка.
      const jsub=async id=>{const g=await p.evaluate(x=>jGroupOf(x).id,id);if(!await p.locator(`#main [data-a="jt"][data-i="${id}"]`).count())await hit(p.locator(`#main [data-a="jg"][data-i="${g}"]`));await hit(p.locator(`#main [data-a="jt"][data-i="${id}"]`))};
      // Рання гра (старе збереження до трюму): 5 речей, документів немає.
      await ld(PRE);
      A(await p.evaluate(()=>s.mom.filter(m=>m.nd&&m.ref&&m.ref.startsWith('odd:')).length===5&&s.mom.filter(m=>m.ref&&m.ref.startsWith('odd:')).length===5),'старе збереження: знахідки відновлено з пам’яті без дублів'+tag);
      await p.evaluate(()=>{act('tab','journal');render()});await p.waitForTimeout(120);
      const jtabs=await p.evaluate(()=>journalSubs().map(x=>x[0]));
      A(jtabs.includes('shelf')&&!jtabs.includes('documents'),'журнал: полиця є, архіву немає'+tag+' '+jtabs);
      // Фізична полиця в нижній залі.
      await p.evaluate(()=>{act('tab','tower');act('tt','cut');render()});await p.waitForTimeout(200);
      await hit(p.locator('#stage [data-k="cl:shelf"]'));
      A(await p.locator('#popl .shelf-pop').count()===1&&!await p.locator('#popl [data-a="shelfMode"]').count(),'вікно полиці без вкладки архіву, поки документів немає'+tag);
      A(!await p.locator('#popl .shelf-space').count()&&await p.locator('#popl .shelf-sec h3').first().innerText()==='Дари берега','секції без порожніх місць'+tag);
      await hit(p.locator('#popl [data-a="shelfInspect"][data-i="woodhorse"]'));
      A(await p.locator('#popl .art-detail h3').innerText()==='Дерев’яний коник','огляд речі на полиці'+tag);
      await hit(p.locator('#popl [data-a="shelfInspect"][data-i=""]'));
      A(await p.locator('#popl .shelf-sec').count()>0,'повернення до полиці'+tag);
      await p.keyboard.press('Escape');await p.waitForTimeout(120);
      A(!await p.locator('#popl .shelf-pop').count()&&await ov(),'Escape закриває вікно, без горизонтальної прокрутки'+tag);
      // Непрочитаний документ (крайній випадок: знято позначку прочитання листа).
      await ld(FX('play'),"delete d.oddRead.letter1");
      await p.evaluate(()=>{act('tab','journal');render()});await p.waitForTimeout(120);
      await jsub('documents');
      const tile=p.locator('#main [data-a="artOpen"][data-i="letter1"]');
      A(await tile.getAttribute('aria-label')==='Лист у пляшці, не прочитано'&&!(await p.locator('#main').innerText()).includes('ми зимуємо'),'архів: непрочитаний документ без тексту'+tag);
      await hit(tile);
      A(await p.evaluate(()=>document.activeElement?.id==='art-h-letter1'),'фокус на заголовку огляду'+tag);
      await hit(p.locator('#main .art-detail [data-a="artRead"]'));
      A((await p.locator('#main').innerText()).includes('ми зимуємо')&&await p.evaluate(()=>!!s.oddRead.letter1),'прочитано в архіві'+tag);
      await hit(p.locator('#main [data-a="artBack"]'));
      A(await p.evaluate(()=>document.activeElement?.dataset?.i==='letter1'),'назад до архіву, фокус на тій самій картці'+tag);
      // Клавіатура: полиця в журналі, Enter — огляд, Enter на «До полиці».
      await p.locator('#main [data-a="jt"][data-i="shelf"]').focus();await p.keyboard.press('Enter');await p.waitForTimeout(120);
      A(await p.evaluate(()=>s.jt==='shelf'&&document.activeElement?.dataset?.i==='shelf'),'клавіатура: підвкладка «Полиця» в тому самому розділі'+tag);
      await p.locator('#main [data-a="artOpen"][data-i="keeperkey"]').focus();await p.keyboard.press('Enter');await p.waitForTimeout(150);
      A(await p.evaluate(()=>document.activeElement?.id==='art-h-keeperkey'),'Enter відкриває огляд, фокус на заголовку'+tag);
      await p.locator('#main [data-a="artBack"]').focus();await p.keyboard.press('Enter');await p.waitForTimeout(150);
      A(await p.evaluate(()=>document.activeElement?.dataset?.i==='keeperkey'),'Enter повертає до галереї й фокусу'+tag);
      // Нотатки → річ → назад до нотаток.
      if(await p.evaluate(()=>journalSubs().some(x=>x[0]==='notes'))){
        await jsub('notes');
        const link=p.locator('#main .notes-p [data-a="artOpen"]').first();
        if(await link.count()){const id=await link.getAttribute('data-i');await hit(link);
          A(await p.locator('#main [data-a="artBack"]').innerText()==='До нотаток','з нотаток — огляд із поверненням до нотаток'+tag);
          await hit(p.locator('#main [data-a="artBack"]'));A(await p.evaluate(id=>s.jt==='notes'&&document.activeElement?.dataset?.a==='artOpen'&&document.activeElement?.dataset?.i===id,id),'назад до нотаток, фокус на тому самому посиланні'+tag)}
      }
      // Літопис: фільтр «Відкриття», перехід до знахідки й назад із тим самим фільтром.
      await p.evaluate(()=>{act('tab','chron');render()});await p.waitForTimeout(150);
      await hit(p.locator('#main .chr-f [data-i="disc"]'));
      const kinds=await p.$$eval('#main .chr-c .chr-k',L=>[...new Set(L.map(e=>e.textContent))]);
      A(kinds.every(k=>['відкриття','знахідка','набір'].includes(k)),'фільтр «Відкриття» лишає відкриття, знахідки й набори'+tag+' '+kinds);
      const ln=p.locator('#main .chr-c [data-a="chronRef"]').first(),ref=await ln.getAttribute('data-i');
      await hit(ln);
      A(await p.evaluate(()=>s.tab==='journal'&&!!JN.sel)&&await p.locator('#main [data-a="artBack"]').innerText()==='До літопису','перехід із літопису до огляду'+tag);
      await hit(p.locator('#main [data-a="artBack"]'));
      A(await p.evaluate(r=>s.tab==='chron'&&chronF==='disc'&&document.activeElement?.dataset?.i===r,ref),'назад у літопис: фільтр і фокус на тому самому посиланні'+tag);
      A(await ov(),'літопис без горизонтальної прокрутки сторінки'+tag);
      // Велика колекція (усі OD): фізична полиця не закриває сусідів, у вікні є все, набір «Мартина» завершено.
      await ld(FX('late'),"for(const k of Object.keys(OD))d.odd[k]=1");
      // Діалог, що гра показує після завантаження (наступний такт), закриваємо штатно — він не предмет перевірки.
      await p.waitForTimeout(300);await p.evaluate(()=>{while(s.dlg.length)act('dlgok');act('tab','tower');act('tt','cut');render()});await p.waitForTimeout(200);
      const bad=await p.evaluate(()=>{const sc=document.querySelector('#stage .scn'),bad=[];for(const e of sc.querySelectorAll('button[data-k]')){e.scrollIntoView({block:'center',inline:'center',behavior:'instant'});const r=e.getBoundingClientRect(),t=document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2)?.closest('[data-k]');if(t!==e)bad.push(e.dataset.k)}return bad});
      A(!bad.length,'полиця з великою колекцією не закриває точок зали'+tag+' '+bad);
      await hit(p.locator('#stage [data-k="cl:shelf"]'));
      A(await p.evaluate(()=>physItems().every(id=>!!document.querySelector('#popl [data-i="'+id+'"]'))),'у вікні полиці доступна кожна річ'+tag);
      A((await p.locator('#popl .set.done').count())>=1&&!(await p.locator('#popl').innerText()).match(/\d+\s*\/\s*\d+/),'завершений набір позначено, лічильників немає'+tag);
      await hit(p.locator('#popl [data-a="shelfMode"][data-i="docs"]'));
      A(await p.evaluate(()=>docItems().every(id=>!!document.querySelector('#popl [data-i="'+id+'"]'))),'архів у вікні полиці має всі документи'+tag);
      await p.reload();await p.waitForTimeout(400);
      A(await p.evaluate(()=>physItems().length===Object.keys(OD).filter(k=>!OD[k].doc).length&&new Set(s.mom.filter(m=>m.ref).map(m=>m.ref)).size===s.mom.filter(m=>m.ref).length),'reload: колекція й літопис без дублів'+tag);
      await p.close();
    }
  }
  // Журнал хранителя (доручення автора до #194): дворівневі розділи й квести «список + картка».
  // Справжнє збереження бота (новосілля: особиста історія очікує продовження) + чинні умови інших типів.
  {
    const zlib=require('zlib'),fs=require('fs');
    const FX=n=>zlib.gunzipSync(fs.readFileSync(path.join(__dirname,'fixtures','new-home',n+'.json.gz'))).toString();
    for(const width of [360,390,1280]){
      const mobile=width<900,touch=width<500,p=await page(width,touch?780:900,{hasTouch:touch}),tag=' · '+width;
      await hideToasts(p);
      // Сюжетні діалоги, що гра показує сама (рецепти тощо), закриваємо штатно — вони не предмет перевірки.
      const calm=()=>p.evaluate(()=>{if(s.dlg.length){while(s.dlg.length)act('dlgok');render()}});
      // tap/click самі прокручують і перечитують елемент, якщо гра перемалювала його між кроками.
      // Діалог може з'явитися наступним тактом гри просто між кроками: тоді закриваємо його й повторюємо дію.
      const retry=async f=>{for(let n=0;;n++){await calm();try{await f();break}catch(e){if(n>=4)throw e}}await p.waitForTimeout(150)};
      const hit=loc=>retry(()=>touch?loc.tap({timeout:4000}):loc.click({timeout:4000}));
      const key=loc=>retry(async()=>{await loc.focus({timeout:4000});await p.keyboard.press('Enter')});
      const ov=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
      const foc=()=>p.evaluate(()=>{const e=document.activeElement;return e?.id||(e?.dataset?.a?e.dataset.a+':'+e.dataset.i:'')});
      await p.evaluate(raw=>{const d=JSON.parse(raw);Date.now=()=>d.ts;d.tab='journal';d.jt='cook';d.qj.cat='side';
        Object.assign(d.met,{yarema:1,levko:1,tymish:1});localStorage.setItem(KEY,JSON.stringify(d));load();s.dlg=[];s.tutPending=[];popB='';questTick();render()},FX('party'));
      await p.waitForTimeout(300);await p.evaluate(()=>{while(s.dlg.length)act('dlgok');render()});
      // Розділи: лише доступні, піктограма + назва; старий s.jt відкриває свій розділ.
      const groups=await p.$$eval('#main .jnav .jgb',L=>L.map(b=>[b.dataset.i,b.querySelector('img')?1:0,b.innerText.trim(),b.getAttribute('aria-pressed')]));
      const avail=await p.evaluate(()=>journalGroups(journalSubs()).map(g=>g.id));
      A(groups.map(g=>g[0]).join()===avail.join()&&groups.every(g=>g[1]&&g[2].length>2),'розділи — лише доступні, з піктограмою й назвою'+tag+' '+groups);
      A(groups.find(g=>g[0]==='ref')?.[3]==='true'&&await p.locator('#main .jnav .jsb.on').innerText()==='Кулінарна книга','збережена підвкладка відкриває свій розділ'+tag);
      A(await p.locator('#main .jnav .jsb').count()<=4,'другий рівень компактний'+tag);
      // Перехід мишею/дотиком і клавіатурою; розділ пам'ятає останню підвкладку.
      await hit(p.locator('#main [data-a="jg"][data-i="world"]'));
      A(await p.evaluate(()=>s.jt==='chars')&&await foc()==='jg:world','розділ «Світ» → Персонажі, фокус на розділі'+tag);
      await hit(p.locator('#main [data-a="jt"][data-i="foes"]'));
      await key(p.locator('#main [data-a="jg"][data-i="story"]'));
      A(await p.evaluate(()=>s.jt==='goals'),'Enter на розділі «Історія» → Квести'+tag);
      await hit(p.locator('#main [data-a="jg"][data-i="world"]'));
      A(await p.evaluate(()=>s.jt==='foes'),'розділ пам’ятає останню підвкладку'+tag);
      await hit(p.locator('#main [data-a="jg"][data-i="story"]'));
      // Квести: збережений фільтр, усі типи — колір + піктограма + назва, без порожніх типів.
      A(await p.evaluate(()=>qjs().cat==='side')&&await p.locator('#main .qfb.on').getAttribute('data-i')==='side','збережений фільтр типу'+tag);
      await hit(p.locator('#main [data-a="qCat"][data-i="all"]'));
      const types=await p.$$eval('#main .qlist .qgh',L=>L.map(h=>[h.className.match(/qc-(\w+)/)[1],h.innerText.trim(),!!h.querySelector('img')]));
      A(['main','side','task','personal'].every(t=>types.some(x=>x[0]===t&&x[2]&&x[1].length>3)),'чотири типи з піктограмою й назвою'+tag+' '+JSON.stringify(types));
      const cols=await p.$$eval('#main .qlist .qrow',L=>[...new Set(L.map(r=>r.className.match(/qc-(\w+)/)[1]+'='+getComputedStyle(r).borderLeftColor))]);
      A(new Set(cols.map(c=>c.split('=')[1])).size===4,'тематичні кольори типів різні'+tag+' '+cols);
      A(await p.evaluate(()=>{const v=QUESTS.filter(q=>qLineVis(q));return QCATS.every(([c])=>!!document.querySelector('#main .qfb[data-i="'+c+'"]')===v.some(q=>q.cat===c&&qState(q)!=='done'))}),'фільтри лише для типів із записами'+tag);
      // Назви типів у фільтрах видимі на кожній ширині (колір + піктограма + текст), за потреби в два ряди, без прокрутки.
      const fb=await p.$$eval('#main .qfil .qfb',L=>L.map(b=>{const t=b.querySelector('span'),r=t.getBoundingClientRect();return [b.dataset.i,t.innerText.trim(),r.width>8&&r.height>8,!!b.querySelector('img')||!/^(main|side|task|personal)$/.test(b.dataset.i),Math.round(b.getBoundingClientRect().top)]}));
      A(fb.every(x=>x[1].length>2&&x[2]&&x[3]),'фільтри: видима назва типу й піктограма'+tag+' '+JSON.stringify(fb));
      A(new Set(fb.map(x=>x[4])).size<=2&&await ov(),'фільтри щонайбільше у два ряди'+tag);
      // Компактні рядки: без описів і етапів у списку.
      A(!await p.locator('#main .qlist .goals, #main .qlist .qd').count(),'список без розгорнутих описів'+tag);
      A(await p.evaluate(()=>[...document.querySelectorAll('#main .qrow b')].every(b=>parseFloat(getComputedStyle(b).fontSize)>=14)),'назви в рядках читабельні'+tag);
      // Особиста історія: «очікує продовження», не в архіві.
      const ph=p.locator('#main [data-a="qSel"][data-i="personal.horpyna"]');
      A((await ph.innerText()).includes('очікує продовження')&&await p.evaluate(()=>qState(QBY['personal.horpyna'])==='wait'),'особиста історія очікує продовження'+tag);
      // Мобільний: картка — окрема сторінка; ПК — поруч зі списком.
      if(mobile)A(!await p.locator('#main .qdet').isVisible(),'на телефоні без вибору — лише список'+tag);
      else A(await p.locator('#main .qdet .qdet-a').isVisible(),'на ПК картка видна поруч'+tag);
      // Довга головна лінія: вибір із клавіатури, етапи, поточний етап, завершені етапи згорнуті, опис чинний.
      await key(p.locator('#main [data-a="qSel"][data-i="main.light"]').or(p.locator('#main [data-a="qSel"][data-i="main.ember"]')).first());
      const det=p.locator('#main .qdet-a');
      A(await foc()==='q-det-h'&&await det.isVisible(),'Enter відкриває картку, фокус на назві'+tag);
      A(await p.evaluate(()=>{const q=QBY[QJ.sel],d=document.querySelector('#main .qdet-a');return d.querySelector('.qtype').innerText.includes('Головне завдання')&&d.querySelector('.qd').innerText===q.d()&&!!d.querySelector('.qh')&&d.querySelectorAll('.goals li').length>0}),'картка: тип, чинний опис, етапи й цілі'+tag);
      A(await p.evaluate(()=>parseFloat(getComputedStyle(document.querySelector('#main .qdet-a .qd')).fontSize)>=15),'опис у картці великим шрифтом'+tag);
      if(mobile){A(!await p.locator('#main .qlist').isVisible(),'на телефоні картка на всю ширину'+tag);
        await key(p.locator('#main [data-a="qBack"]'));
        A(/^qr-main\./.test(await foc())&&await p.locator('#main .qlist').isVisible(),'«До завдань»: список і фокус на рядку'+tag)}
      // Квест без опису: картка не вигадує тексту.
      await hit(p.locator('#main [data-a="qSel"][data-i="task.crate"]'));
      A(!await p.locator('#main .qdet-a .qd').count()&&(await det.innerText()).includes('Доручення'),'доручення без опису — без вигаданого тексту'+tag);
      // Відстеження: ліміт 3, четверте — пояснення.
      await p.evaluate(()=>{qjs().pin=[];render()});
      for(const id of ['task.crate','side.riddle-levko','side.riddle-tymish']){
        if(mobile&&await p.locator('#main [data-a="qBack"]').isVisible())await hit(p.locator('#main [data-a="qBack"]'));
        await hit(p.locator(`#main [data-a="qSel"][data-i="${id}"]`));await hit(p.locator(`#main [data-a="qPin"][data-i="${id}"]`));
      }
      A(await p.evaluate(()=>qjs().pin.length===3)&&await foc()==='qUnpin:side.riddle-tymish','три відстеження, фокус на кнопці'+tag);
      await p.evaluate(()=>{dirty=1;render();render()});
      A(await foc()==='qUnpin:side.riddle-tymish','фонове перемальовування не збиває фокус'+tag);
      if(mobile)await hit(p.locator('#main [data-a="qBack"]'));
      A((await p.locator('#main .qlist').innerText()).includes('стежиш'),'позначка відстеження в рядку'+tag);
      await hit(p.locator('#main .qrow.qc-main').first());
      A((await det.innerText()).includes('спершу відкріпи один')&&!await det.locator('[data-a="qPin"]').count(),'ліміт пояснено в картці'+tag);
      // Відкриття з панелі відстеження — одразу потрібна картка.
      await p.evaluate(()=>{act('tab','home');render()});
      await hit(p.locator('#qtrack [data-a="qOpen"][data-i="side.riddle-levko"]'));
      A(await p.evaluate(()=>s.tab==='journal'&&QJ.sel==='side.riddle-levko')&&await foc()==='q-det-h'&&(await det.innerText()).includes(await p.evaluate(()=>QBY['side.riddle-levko'].t())),'панель → картка квесту'+tag);
      await hit(p.locator('#main [data-a="qUnpin"][data-i="side.riddle-levko"]'));
      A(await p.evaluate(()=>qjs().pin.length===2)&&await foc()==='qPin:side.riddle-levko','відкріплено, фокус лишився'+tag);
      // Завершений квест — в окремому архіві, читається.
      await p.evaluate(()=>{s.f.crateDone=1;questTick();render()});
      if(mobile&&await p.locator('#main [data-a="qBack"]').isVisible())await hit(p.locator('#main [data-a="qBack"]'));
      A(!await p.locator('#main .qlist [data-i="task.crate"]').count(),'завершене зникло зі списку відкритих'+tag);
      await hit(p.locator('#main [data-a="qCat"][data-i="done"]'));
      await hit(p.locator('#main [data-a="qSel"][data-i="task.crate"]'));
      A((await det.innerText()).includes('завершено')&&(await det.innerText()).includes('Ящик Яреми'),'архів завершених: картка читається'+tag);
      A(await p.evaluate(()=>!document.querySelector('#main .qdet-a [data-a="qPin"]')),'завершене не можна відстежувати'+tag);
      A(await ov(),'журнал і квести без горизонтальної прокрутки'+tag);
      // Reload: вибір картки скинуто, фільтр і розділ збережено, старі поля qj сумісні.
      await p.reload();await p.waitForTimeout(400);await p.evaluate(()=>{while(s.dlg.length)act('dlgok');render()});
      A(await p.evaluate(()=>!QJ.sel&&qjs().cat==='done'&&s.jt==='goals'&&typeof qjs().open==='object'),'reload: фільтр збережено, вибір скинуто'+tag);
      // Інші розділи: Знання (полиця/архів/нотатки/записи), Довідка — без прокрутки.
      // Діалог, що гра показує наступним тактом після завантаження, закриваємо штатно — він не предмет перевірки.
      await p.waitForTimeout(300);await p.evaluate(()=>{while(s.dlg.length)act('dlgok');render()});
      for(const g of avail){await hit(p.locator(`#main [data-a="jg"][data-i="${g}"]`));
        for(const id of await p.$$eval('#main .jnav .jsb',L=>L.map(b=>b.dataset.i))){await hit(p.locator(`#main [data-a="jt"][data-i="${id}"]`));
          A(await p.evaluate(x=>s.jt===x,id)&&await ov(),'підвкладка '+id+' працює без прокрутки'+tag)}}
      await p.close();
    }
  }
  // P4.7.4 (#195): камені, сховок під вогнищем, прихована панель і механічний замок хранителя. Справжні кліки,
  // дотики й клавіатура на 360/390/1280; стан — справжнє збереження бота з чинними передумовами каменів.
  {
    const zlib=require('zlib'),fs=require('fs');
    const FX=n=>zlib.gunzipSync(fs.readFileSync(path.join(__dirname,'fixtures','new-home',n+'.json.gz'))).toString();
    for(const width of [360,390,1280]){
      const touch=width<500,p=await page(width,touch?780:900,{hasTouch:touch}),tag=' · '+width;
      await hideToasts(p);
      const calm=()=>p.evaluate(()=>{if(s.dlg.length){while(s.dlg.length)act('dlgok');render()}});
      const retry=async f=>{for(let n=0;;n++){await calm();try{await f();break}catch(e){if(n>=4)throw e}}await p.waitForTimeout(150)};
      const hit=loc=>retry(()=>touch?loc.tap({timeout:4000}):loc.click({timeout:4000}));
      const key=loc=>retry(async()=>{await loc.focus({timeout:4000});await p.keyboard.press('Enter')});
      const ov=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
      const foc=()=>p.evaluate(()=>{const e=document.activeElement;return e?.dataset?.a?e.dataset.a+':'+e.dataset.i:e?.id||''});
      // Об'єкт сцени справді натискається у своєму центрі (не перекритий іншими).
      const onTop=k=>p.evaluate(k=>{const e=document.querySelector(`#stage [data-k="${k}"]`);if(!e)return 'none';e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect(),t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return t&&(t===e||e.contains(t))?'ok':'covered:'+(t?.dataset?.k||t?.className)},k);
      const rings=()=>p.evaluate(()=>klRings(s.localProgress.hall).join(''));
      // Об'єкти сцени можуть мати «свіжу» анімацію появи (годинник тесту стоїть) — тиснемо справжнім дотиком/кліком у центр.
      const hitAt=async k=>{await calm();const ok=await onTop(k);if(ok!=='ok')throw new Error(k+' '+ok);const c=await p.evaluate(k=>{const r=document.querySelector(`#stage [data-k="${k}"]`).getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]},k);
        if(touch)await p.touchscreen.tap(c[0],c[1]);else await p.mouse.click(c[0],c[1]);await p.waitForTimeout(150)};
      await p.evaluate(raw=>{const d=JSON.parse(raw);Date.now=()=>d.ts;Object.assign(d.f,{crab1:1,rats:1,horpyna:1});d.dbgTide='low';d.tabs.tower=1;d.runes={};d.f.cache=0;
        delete d.odd.keeperkey;d.books=(d.books||[]).filter(x=>x!=='keeper');d.localProgress.hall={};d.f.keyLook=0;d.tab='shore';
        localStorage.setItem(KEY,JSON.stringify(d));load();s.dlg=[];s.tutPending=[];popB='';render()},FX('play'));
      await p.waitForTimeout(300);await calm();
      // 1. Камені: три різні об'єкти сцени, без пульсу, натискаються; повторний огляд без досвіду.
      for(const k of ['a','b','c']){
        A(await onTop('rune:'+k)==='ok','камінь '+k+' натискається у сцені'+tag);
        A(!await p.locator(`#stage [data-k="rune:${k}"]`).evaluate(e=>/\bnw\b|pulse/.test(e.className)),'камінь '+k+' без пульсу'+tag);
      }
      await hitAt('rune:a');
      const xa=await p.evaluate(()=>[s.h.xp,s.h.xpb,s.h.lvl].join());
      A(await p.evaluate(()=>s.runes.a===1),'камінь на піску прочитано дотиком/кліком'+tag);
      A(!await p.locator('#stage [data-k="rune:a"]').count(),'прочитаний камінь більше не точка натискання'+tag);
      A(await p.evaluate(()=>{const e=document.querySelector('#stage [data-sk="runeRead:a"]');if(!e)return false;const r=e.getBoundingClientRect(),t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
        return e.getAttribute('aria-hidden')==='true'&&!e.dataset.a&&getComputedStyle(e).pointerEvents==='none'&&r.width>8&&t!==e&&!e.contains(t)}),'прочитаний камінь лишається в сцені слідом, нічого не перекриває'+tag);
      if(!await p.locator('#main [data-a="rune"][data-i="a"]').isVisible())await hit(p.locator('#main .shore-alist > summary'));
      await hit(p.locator('#main [data-a="rune"][data-i="a"]'));
      A(await p.evaluate(()=>[s.h.xp,s.h.xpb,s.h.lvl].join())===xa,'повторний огляд списком без досвіду'+tag);
      // Плиту фундаменту — зі списку, клавіатурою.
      if(!await p.locator('#main [data-a="rune"][data-i="c"]').isVisible())await hit(p.locator('#main .shore-alist > summary'));
      await key(p.locator('#main [data-a="rune"][data-i="c"]'));
      A(await p.evaluate(()=>s.runes.c===1&&!s.dlg.some(d=>/ВОГНЕМ/.test(JSON.stringify(d)))),'плиту фундаменту прочитано клавіатурою; без готового слова'+tag);
      A(await ov(),'берег без горизонтальної прокрутки'+tag);
      // 2. Маяк → картка нижньої зали → «Оглянути залу».
      await p.evaluate(()=>{act('tab','tower');act('tt','cut');render()});await p.waitForTimeout(150);
      await hitAt('fl:hall');
      await hit(p.locator('.bpop [data-a="zoneEnter"][data-i="hall"]'));
      A(await p.evaluate(()=>localCurrent()==='hall'),'нижня зала зблизька з картки поверху'+tag);
      const text0=await p.locator('#main section').innerText();
      A(!/кільц|засувк|панел|сховок|ВОГНЕМ/i.test(text0),'у залі спершу лише звичайні огляди'+tag);
      for(const k of ['zone:hall:plate','zone:hall:seam','zone:back:hall'])A(await onTop(k)==='ok',k+' не перекрито'+tag);
      // Плита: огляд → перевірка → підняти (сцена), сховок один раз.
      for(const k of ['plate','plateTest','plateLift'])await hitAt('zone:hall:'+k);
      A(await p.evaluate(()=>s.f.cache&&!!s.odd.keeperkey&&s.books.filter(b=>b==='keeper').length===1),'сховок під плитою: ключ і зошит'+tag);
      await calm();const sp=await p.evaluate(()=>s.h.sp);
      await hitAt('zone:hall:niche');
      A(await p.evaluate(sp=>s.h.sp===sp&&s.mom.filter(m=>m.ref==='note:stones').length===1,sp),'порожня ніша — без повторної винагороди'+tag);
      // Від ніші — до ключа й назад у залу, фокус на тій самій кнопці.
      await hit(p.locator('#main .hall-niche-links [data-a="artOpen"][data-i="keeperkey"]'));
      A(await p.evaluate(()=>s.tab==='journal'&&JN.sel==='keeperkey'),'від ніші до ключа'+tag);
      await hit(p.locator('#main [data-a="artBack"]'));
      A(await p.evaluate(()=>localCurrent()==='hall')&&await foc()==='artOpen:keeperkey','назад у залу, фокус на «Ключ хранителя»'+tag);
      await hit(p.locator('#main .hall-niche-links [data-a="noteOpen"][data-i="keeper"]'));
      A(await p.evaluate(()=>s.jt==='notes'&&JN.note==='keeper'),'від ніші до нотаток'+tag);
      await hit(p.locator('#main [data-a="artBack"]'));
      A(await p.evaluate(sp=>localCurrent()==='hall'&&s.h.sp===sp,sp),'назад у залу без нових винагород'+tag);
      // Кладка → камінь → панель → ключ.
      await hitAt('zone:hall:seam');
      await hitAt('zone:hall:panelOpen');
      A(await p.evaluate(()=>s.localProgress.hall.panel===1)&&!await p.locator('#main .kl').count(),'панель відкрито, механізм ще без ключа'+tag);
      await hit(p.locator('#main [data-a="zoneAct"][data-i="hall:keyIn"]'));
      A(await p.locator('#main .kl').isVisible()&&await rings()==='000','ключ вставлено: три кільця на маяках'+tag);
      // Видимі знаки й доступні назви, достатні кнопки.
      const ui=await p.$$eval('#main .kl .kl-ring',L=>L.map(r=>({lab:r.getAttribute('aria-label'),w:r.querySelector('.kl-disc').getBoundingClientRect().width,b:[...r.querySelectorAll('.kl-b')].map(b=>[b.getAttribute('aria-label'),b.getBoundingClientRect().width,b.getBoundingClientRect().height])})));
      A(ui.length===3&&ui.every((r,i)=>r.lab===`Кільце ${['I','II','III'][i]}: Маяк`&&r.w>=70&&r.b.length===2&&r.b.every(b=>/(проти годинникової стрілки|за годинниковою стрілкою)$/.test(b[0])&&b[1]>=44&&b[2]>=44)),'кільця великі, назви доступні, кнопки ≥44 px'+tag+' '+JSON.stringify(ui));
      A(await p.locator('#main .kl .kl-gear').count()===2,'між кільцями видно муфти'+tag);
      A(await p.evaluate(()=>{const k=document.querySelector('#main .kl').getBoundingClientRect(),B=[...document.querySelectorAll('#main .kl button')].map(b=>b.getBoundingClientRect());
        return B.every(r=>r.left>=k.left-.5&&r.right<=k.right+.5)&&B.every((r,i)=>B.every((q,j)=>i===j||r.right<=q.left+.5||q.right<=r.left+.5||r.bottom<=q.top+.5||q.bottom<=r.top+.5))}),'кнопки механізму в межах панелі й не накладаються'+tag);
      // Поворот кнопкою: залежні кільця, анімація повороту, фокус лишається.
      await hit(p.locator('#main [data-a="klTurn"][data-i="0:cw"]'));
      A(await rings()==='130'&&await foc()==='klTurn:0:cw','I за стрілкою: I +1, II −1; фокус на кнопці'+tag);
      A(await p.$$eval('#main .kl-rot',L=>L.map(e=>getComputedStyle(e).transform!=='none'&&e.style.transform).every(Boolean)),'кільця повернуто відповідно до положень'+tag);
      await key(p.locator('#main [data-a="klTurn"][data-i="2:ccw"]'));
      A(await rings()==='103'&&await foc()==='klTurn:2:ccw','клавіатура: III проти стрілки'+tag);
      // Невірна перевірка без штрафу.
      const before=await p.evaluate(()=>JSON.stringify([s.r,s.h.xp,s.h.lvl]));
      await hit(p.locator('#main [data-a="klCheck"]'));
      A(await rings()==='103'&&(await p.locator('#main .kl').innerText()).includes('Засувка не рухається')&&await p.evaluate(b=>JSON.stringify([s.r,s.h.xp,s.h.lvl])===b,before),'невірна комбінація: без змін і без штрафу'+tag);
      // До зошита й назад: позиції ті самі.
      await hit(p.locator('#main .kl [data-a="artOpen"][data-i="keeperbook"]'));
      A(await p.evaluate(()=>s.tab==='journal'&&JN.sel==='keeperbook')&&!(await p.locator('#main').innerText()).includes('Море приймає'),'з механізму до зошита; текст — лише після читання'+tag);
      await hit(p.locator('#main [data-a="artRead"][data-i="keeperbook"]'));
      A((await p.locator('#main .art-detail').innerText()).includes('Море приймає мандрівника'),'зошит прочитано в архіві'+tag);
      await hit(p.locator('#main [data-a="artBack"]'));
      A(await p.evaluate(()=>localCurrent()==='hall')&&await rings()==='103','назад до панелі, кільця на місці'+tag);
      // Скидання, reload.
      await hit(p.locator('#main [data-a="klReset"]'));A(await rings()==='000','скидання'+tag);
      await p.reload();await p.waitForTimeout(400);await calm();
      A(await p.evaluate(()=>localCurrent()==='hall'&&s.localProgress.hall.keyIn===1)&&await p.locator('#main .kl').isVisible(),'reload: панель активна'+tag);
      // Розв'язання справжніми натисканнями за найкоротшим шляхом.
      const path=await p.evaluate(()=>{const k=r=>r.join(''),D={'000':[]},Q=[[0,0,0]];while(Q.length){const r=Q.shift();for(let i=0;i<3;i++)for(const d of[1,-1]){const n=klStep(r,i,d);if(!(k(n) in D)){D[k(n)]=[...D[k(r)],i+':'+(d>0?'cw':'ccw')];Q.push(n)}}}return D['231']});
      for(const st of path)await hit(p.locator(`#main [data-a="klTurn"][data-i="${st}"]`));
      A(await rings()==='231'&&await p.evaluate(()=>!s.localProgress.hall.open),'кільця на хвилі, зірці й вогні — засувка чекає перевірки'+tag);
      // Діагностика (рев'ю #224): журнал подій від натискання «Перевірити засувку» до перевірки. Пише лише в window.__klDiag,
      // стану гри не змінює; при першому ж збої друкує знімок, щоб причину було видно без повторного прогону.
      await p.evaluate(()=>{const L=window.__klDiag=[],t0=performance.now(),T=()=>Math.round(performance.now()-t0),
        k=e=>!e||e===document.body?'body':e.dataset?.a?e.dataset.a+':'+(e.dataset.i||''):e.id||e.tagName;
        const wrap=n=>{const f=window[n];window[n]=function(...a){L.push([T(),n,n==='act'?a.join(':'):'',k(document.activeElement),JN.focus||'',s.dlg.length]);return f.apply(this,a)}};
        for(const n of ['render','jnRestore','act'])wrap(n);
        for(const ev of ['focusin','focusout'])document.addEventListener(ev,e=>L.push([T(),ev,k(e.target),k(e.relatedTarget)]),true);
        for(const ev of ['pointerdown','pointerup','pointercancel','touchstart','touchend','mousedown','click'])document.addEventListener(ev,e=>L.push([T(),ev,k(e.target.closest?.('[data-a]')||e.target)]),true)});
      await hit(p.locator('#main [data-a="klCheck"]'));
      A(await p.evaluate(()=>s.localProgress.hall.open===1&&s.mom.filter(m=>m.ref==='zone:keeper').length===1),'прохід відкрито, запис у літописі один'+tag);
      await calm();
      {const klN=await p.locator('#main .kl').count(),top=await onTop('zone:enter:keeper'),fc=await foc();
        A(!klN,'механізм більше не керується (.kl: '+klN+')'+tag);
        A(top==='ok','прохід у сцені, вхід не перекрито ('+top+')'+tag);
        A(fc==='zoneEnter:keeper','фокус на вході ('+fc+')'+tag);
        if(klN||top!=='ok'||fc!=='zoneEnter:keeper')console.log('DIAG kl-open'+tag,JSON.stringify(await p.evaluate(()=>{
          const R=e=>{if(!e)return null;const r=e.getBoundingClientRect();return[r.left,r.top,r.width,r.height].map(Math.round)},ae=document.activeElement;
          return{loc:localCurrent(),tab:s.tab,popB,dlg:s.dlg.length,JNfocus:JN.focus,dirty,ptr,scroll:[scrollX,scrollY,innerWidth,innerHeight],
            active:ae&&ae!==document.body?{a:ae.dataset?.a,i:ae.dataset?.i,id:ae.id,tag:ae.tagName,conn:ae.isConnected,vis:ae.offsetParent!==null,r:R(ae)}:'body',
            toastHidden:getComputedStyle(document.getElementById('toast')).display==='none',
            toasts:[...document.querySelectorAll('#toast .tst')].map(e=>({c:e.className,r:R(e)})),
            enters:[...document.querySelectorAll('[data-a="zoneEnter"]')].map(e=>({i:e.dataset.i,k:e.dataset.k,in:e.closest('#stage')?'stage':e.closest('#main')?'main':'?',vis:e.offsetParent!==null,r:R(e)})),
            log:window.__klDiag}})))}
      await hit(p.locator('#main [data-a="zoneEnter"][data-i="keeper"]'));
      A(await p.evaluate(()=>localCurrent()==='keeper'),'поріг за стіною'+tag);
      await hit(p.locator('#main [data-a="zoneAct"][data-i="keeper:door"]'));
      A(await onTop('zone:enter:kstudy')==='ok','двері порогу — вхід до кімнати, не перекриті'+tag);
      await hit(p.locator('#main [data-a="zoneBack"][data-i="keeper"]'));
      A(await p.evaluate(()=>localCurrent()==='hall'),'назад до зали'+tag);
      await p.reload();await p.waitForTimeout(400);await calm();
      A(await p.evaluate(()=>s.localProgress.hall.open===1&&klRings(s.localProgress.hall).join('')==='231'&&s.mom.filter(m=>m.ref==='zone:keeper').length===1),'reload: прохід відчинений, без дублів'+tag);
      A(await ov(),'зала без горизонтальної прокрутки'+tag);
      await p.close();
    }
  }
  // P4.7.5 (#197): кімната за дверима — перше дослідження. Справжні дотики/кліки/клавіатура на 360/390/1280.
  {
    const zlib=require('zlib'),fs=require('fs');
    const FX=n=>zlib.gunzipSync(fs.readFileSync(path.join(__dirname,'fixtures','new-home',n+'.json.gz'))).toString();
    for(const width of [360,390,1280]){
      const touch=width<500,p=await page(width,touch?780:900,{hasTouch:touch}),tag=' · '+width;
      await hideToasts(p);
      const calm=()=>p.evaluate(()=>{if(s.dlg.length){while(s.dlg.length)act('dlgok');render()}});
      const retry=async f=>{for(let n=0;;n++){await calm();try{await f();break}catch(e){if(n>=4)throw e}}await p.waitForTimeout(150)};
      const hit=loc=>retry(()=>touch?loc.tap({timeout:4000}):loc.click({timeout:4000}));
      const key=loc=>retry(async()=>{await loc.focus({timeout:4000});await p.keyboard.press('Enter')});
      const ov=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
      const foc=()=>p.evaluate(()=>{const e=document.activeElement;return e?.dataset?.a?e.dataset.a+':'+e.dataset.i:e?.id||''});
      const onTop=k=>p.evaluate(k=>{const e=document.querySelector(`#stage [data-k="${k}"]`);if(!e)return 'none';e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect(),t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return t&&(t===e||e.contains(t))?'ok':'covered:'+(t?.dataset?.k||t?.className)},k);
      const hitAt=async k=>{await calm();const ok=await onTop(k);if(ok!=='ok')throw new Error(k+' '+ok);const c=await p.evaluate(k=>{const r=document.querySelector(`#stage [data-k="${k}"]`).getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]},k);
        if(touch)await p.touchscreen.tap(c[0],c[1]);else await p.mouse.click(c[0],c[1]);await p.waitForTimeout(150)};
      await p.evaluate(raw=>{const d=JSON.parse(raw);Date.now=()=>d.ts;d.eq.light='';delete d.inv.lamp;delete d.inv.storm;for(const k of['kdiary','kreg','kobs','kdraw'])delete d.odd[k];
        localStorage.setItem(KEY,JSON.stringify(d));load();s.dlg=[];s.tutPending=[];popB='';
        DBG.find(x=>x[0]==='Кімната за дверима')[1]();s.dlg=[];render()},FX('play'));
      await p.waitForTimeout(300);await calm();
      A(await p.evaluate(()=>localCurrent()==='keeper'),'debug: поріг із відкритим проходом'+tag);
      // Двері порогу — вхід (без пульсу); вступ один раз.
      A(await onTop('zone:enter:kstudy')==='ok'&&!await p.locator('#stage [data-k="zone:enter:kstudy"]').evaluate(e=>/\bnw\b/.test(e.className)),'двері — вхід без пульсу'+tag);
      await hitAt('zone:enter:kstudy');
      A(await p.evaluate(()=>localCurrent()==='kstudy')&&(await p.locator('#dlg').innerText()).includes('останній відвідувач залишив це місце поспіхом'),'вступ до кімнати'+tag);
      await calm();
      for(const k of ['shelf','map','device','desk','cabinet'])A(await onTop('zone:kstudy:'+k)==='ok','«'+k+'» доступний у сцені'+tag);
      A(await onTop('zone:back:kstudy')==='ok','вихід на поріг доступний'+tag);
      A(await p.$$eval('#stage [data-k^="zone:kstudy:"]',L=>L.every(e=>(e.getAttribute('aria-label')||'').startsWith('Оглянути'))&&L.every(e=>{const r=e.getBoundingClientRect();return r.width>=24&&r.height>=16})),'доступні назви й достатні зони натискання'+tag);
      A(await p.evaluate(()=>parseFloat(getComputedStyle(document.querySelector('#main section p')).fontSize)>=15),'опис кімнати читабельний'+tag);
      // Огляди: сцена (дотик/клік) і клавіатура.
      await hitAt('zone:kstudy:desk');
      A(await p.evaluate(()=>s.odd.kdiary===1&&!s.oddRead.kdiary),'стіл — щоденник Остапа'+tag);
      await key(p.locator('#main [data-a="zoneAct"][data-i="kstudy:shelf"]'));
      await hit(p.locator('#main [data-a="zoneAct"][data-i="kstudy:shelfLow"]'));
      await hitAt('zone:kstudy:cabinet');await hitAt('zone:kstudy:map');await hitAt('zone:kstudy:device');
      A(await p.evaluate(()=>['kdiary','kreg','kobs','kdraw'].every(k=>s.odd[k]===1)&&s.localProgress.kstudy.map===1&&s.localProgress.kstudy.device===1),'усі документи знайдено, карту й прилад оглянуто'+tag);
      // Документ → архів → назад у кімнату.
      await hit(p.locator('#main .ks-found [data-a="artOpen"][data-i="kdiary"]'));
      A(await p.evaluate(()=>s.tab==='journal'&&JN.sel==='kdiary')&&!(await p.locator('#main').innerText()).includes('розбирав речі попередників'),'щоденник в архіві, текст — лише після читання'+tag);
      await hit(p.locator('#main [data-a="artRead"][data-i="kdiary"]'));
      A((await p.locator('#main .art-detail').innerText()).includes('Сьогодні знову розбирав речі попередників'),'щоденник прочитано'+tag);
      await hit(p.locator('#main [data-a="artBack"]'));
      A(await p.evaluate(()=>localCurrent()==='kstudy')&&await foc()==='artOpen:kdiary','назад у кімнату, фокус на тому самому посиланні'+tag);
      A((await p.locator('#main section h2').first().innerText()).includes('Кабінет хранителів'),'після щоденника — кабінет хранителів'+tag);
      // Креслення: ілюстрація після читання.
      await hit(p.locator('#main .ks-found [data-a="artOpen"][data-i="kdraw"]'));await hit(p.locator('#main [data-a="artRead"][data-i="kdraw"]'));
      A(await p.locator('#main .art-detail .ks-sketch img').evaluate(e=>e.getBoundingClientRect().width>=150&&e.naturalWidth>0),'креслення з піксельною ілюстрацією'+tag);
      await hit(p.locator('#main [data-a="artBack"]'));
      // Світло: каганець виявляє табличку; огляд — окремо.
      await p.evaluate(()=>{s.inv.lamp=1;s.eq.light='lamp';act('zoneBack','kstudy');act('zoneEnter','kstudy');render()});
      // Вхід зі світлом ставить урок «Ліхтар у темряві» в чергу; гра показує його на найближчому такті.
      // Без очікування урок міг спливти вже під час руху світла, поставити його на паузу й сховати табличку.
      await p.waitForFunction(()=>!(s.tutPending||[]).includes('xlight'),null,{timeout:5000});
      A(await p.evaluate(()=>s.tutSeen.xlight===1),'урок про ліхтар показано'+tag);
      await p.waitForTimeout(200);await calm();
      await hit(p.locator('[data-a="xlTool"][data-i="light"]'));
      A(await p.evaluate(()=>xlActive()),'ручне світло в кімнаті'+tag);
      if(touch)await p.evaluate(()=>{xlMove(198,108);render()});
      else{
        // Вимірюємо лише живу сцену під курсором після прокрутки й
        // перемальовування. Прямий рух не відкриває деталі вздовж маршруту.
        const scene=p.locator('#stage .scn[data-scn="zone-kstudy"]');
        await scene.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
        let arrived=false;
        for(let attempt=0;attempt<3&&!arrived;attempt++){
          await p.mouse.move(1,1);
          const h=await p.waitForFunction(()=>{
            const el=xlScene();if(!el||dirty||xlPausedNow()||XL.paused)return false;
            const r=el.getBoundingClientRect();
            const x=r.left+el.clientLeft+198/LZW*el.clientWidth,y=r.top+el.clientTop+108/LZH*el.clientHeight;
            return document.elementFromPoint(x,y)?.closest('.scn')===el?[x,y]:false;
          },null,{timeout:3000,polling:'raf'});
          const [x,y]=await h.jsonValue();await h.dispose();
          await p.mouse.move(x,y);
          arrived=await p.evaluate(()=>{
            const plate=xlTargets('kstudy').find(t=>t.k==='plate');
            return !!plate&&!XL.away&&xlScene()?.dataset.xlin==='mouse'&&xlBoxHit(plate,XL.x,XL.y,xlCore(lightNow()));
          });
        }
        A(arrived,'курсор фактично освітив табличку'+tag);
      }
      await p.waitForFunction(()=>s.localProgress.kstudy.xl?.plate===1,null,{timeout:3000});
      A(await p.evaluate(()=>!s.localProgress.kstudy.plate),'світло виявило табличку без огляду'+tag);
      await hit(p.locator('[data-a="xlTool"][data-i="hands"]'));
      A(await onTop('zone:kstudy:plate')==='ok','табличка — видима зона натискання'+tag);
      await hitAt('zone:kstudy:plate');
      A(await p.evaluate(()=>s.localProgress.kstudy.plate===1),'табличку оглянуто'+tag);
      // Нотатки із замальовками й повернення.
      await hit(p.locator('#main [data-a="zoneBack"][data-i="kstudy"]'));
      await p.evaluate(()=>{act('tab','journal');act('jg','know');act('jt','notes');act('noteOpen','legacy');render()});await p.waitForTimeout(150);
      const imgs=await p.$$eval('#main .notes-p .note-img img',L=>L.map(e=>e.naturalWidth));
      A(imgs.length>=3&&imgs.every(w=>w>0),'нотатки: замальовки карти, приладу й знака'+tag);
      A(!(await p.locator('#main .notes-p').innerText()).match(/ремонт|орден|цивіліз/i),'без спойлерів у нотатках'+tag);
      // Reload і повторний вхід.
      await p.reload();await p.waitForTimeout(400);await calm();
      await p.evaluate(()=>{act('tab','tower');act('tt','cut');act('zoneEnter','hall');act('zoneEnter','keeper');act('zoneEnter','kstudy');render()});await p.waitForTimeout(200);
      A(await p.evaluate(()=>localCurrent()==='kstudy'&&!s.dlg.length&&s.mom.filter(m=>m.ref==='zone:kstudy').length===1&&s.localProgress.kstudy.plate===1),'reload і повторний вхід — без вступу й дублів'+tag);
      A(await ov(),'без горизонтальної прокрутки'+tag);
      await p.close();
    }
  }
  // P4.7.6 (#199): припливний грот. Справжній цикл припливу (заморожений годинник), дотики/кліки/клавіатура на 360/390/1280.
  {
    const zlib=require('zlib'),fs=require('fs');
    const FX=n=>zlib.gunzipSync(fs.readFileSync(path.join(__dirname,'fixtures','new-home',n+'.json.gz'))).toString();
    for(const width of [360,390,1280]){
      const touch=width<500,p=await page(width,touch?780:900,{hasTouch:touch}),tag=' · '+width;
      await hideToasts(p);
      const calm=()=>p.evaluate(()=>{if(s.dlg.length){while(s.dlg.length)act('dlgok');render()}});
      const retry=async f=>{for(let n=0;;n++){await calm();try{await f();break}catch(e){if(n>=4)throw e}}await p.waitForTimeout(150)};
      const hit=loc=>retry(()=>touch?loc.tap({timeout:4000}):loc.click({timeout:4000}));
      const key=loc=>retry(async()=>{await loc.focus({timeout:4000});await p.keyboard.press('Enter')});
      const ov=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
      const onTop=k=>p.evaluate(k=>{const e=document.querySelector(`#stage [data-k="${k}"]`);if(!e)return 'none';e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect(),t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return t&&(t===e||e.contains(t))?'ok':'covered:'+(t?.dataset?.k||t?.className)},k);
      const hitAt=async k=>{await calm();const ok=await onTop(k);if(ok!=='ok')throw new Error(k+' '+ok);const c=await p.evaluate(k=>{const r=document.querySelector(`#stage [data-k="${k}"]`).getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]},k);
        if(touch)await p.touchscreen.tap(c[0],c[1]);else await p.mouse.click(c[0],c[1]);await p.waitForTimeout(150)};
      // Фаза — справжнім циклом: зсув епохи відносно замороженого годинника.
      const phase=k=>p.evaluate(k=>{s.dbgTide='';s.tideEpoch=Date.now()-({high:100,ebb:580,low:700,flood:880})[k]*1000;render()},k).then(()=>p.waitForTimeout(150));
      await p.evaluate(raw=>{const d=JSON.parse(raw);Date.now=()=>d.ts;d.eq.light='';delete d.inv.lamp;delete d.inv.storm;
        localStorage.setItem(KEY,JSON.stringify(d));load();s.dlg=[];s.tutPending=[];s.tutSeen.xlight=1;popB='';s.f.rod=1;
        s.tabs.shore=1;s.f.tideSeen=1;delete s.f.grotSeam;delete s.f.grotto;s.c.pool=0;s.cd.pool=0;s.at='';s.localZone='';s.tab='shore';s.dlg=[];render()},FX('play'));
      await phase('low');await calm();
      A(await onTop('grot:crack')==='none','відплив без зачіпки не показує вхід'+tag);
      await hitAt('pool');await hitAt('grot:seam');
      // Щілина: видно лише на відпливі, без пульсу, не перекриває інших точок берега.
      A(await onTop('grot:crack')==='ok'&&!await p.locator('#stage [data-k="grot:crack"]').evaluate(e=>/\bnw\b/.test(e.className)),'щілина між скелями — видима, без пульсу'+tag);
      const cross=await p.evaluate(()=>{const L=[...document.querySelectorAll('#stage .scn button[data-k]')].map(e=>[e.dataset.k,e.getBoundingClientRect()]),r=L.find(x=>x[0]==='grot:crack')[1];
        return L.filter(([k,r2])=>k!=='grot:crack'&&Math.min(r.right,r2.right)-Math.max(r.left,r2.left)>1&&Math.min(r.bottom,r2.bottom)-Math.max(r.top,r2.top)>1).map(x=>x[0])});
      A(!cross.length,'щілина не перекриває точок берега'+tag+' '+cross.join(','));
      await phase('high');A(await onTop('grot:crack')==='none','на повній — щілини немає'+tag);
      await phase('low');await hitAt('grot:crack');
      A(await p.evaluate(()=>s.f.grotto===1)&&await onTop('zone:enter:grotto')==='ok'&&!await p.locator('#stage [data-k="zone:enter:grotto"]').evaluate(e=>/\bnw\b/.test(e.className)),'огляд відкрив вхід (без пульсу)'+tag);
      await phase('high');A(await onTop('zone:enter:grotto')==='ok','вхід — і на повній воді'+tag);
      await hitAt('zone:enter:grotto');
      A(await p.evaluate(()=>localCurrent()==='grotto')&&(await p.locator('#dlg').innerText()).includes('низький грот, куди заходить море'),'вступ до гроту'+tag);
      await calm();
      for(const k of ['chalk','minerals','algae','pool','cast','shelf','passage'])A(await onTop('zone:grotto:'+k)==='none','«'+k+'» сховано при вході'+tag);
      await hitAt('zone:grotto:ledge');
      A(await onTop('zone:grotto:pool')==='ok'&&await onTop('zone:grotto:cast')==='none','виступ відкрив огляд водойми, не риболовлю'+tag);
      await hitAt('zone:grotto:pool');
      A(await onTop('zone:grotto:cast')==='ok'&&await onTop('zone:grotto:shelf')==='none','водойма відкрила риболовлю окремо від полиці'+tag);
      A(await onTop('zone:back:grotto')==='ok','вихід на берег доступний'+tag);
      A(await p.$$eval('#stage [data-k^="zone:grotto:"]',L=>L.every(e=>{const r=e.getBoundingClientRect();return r.width>=18&&r.height>=12})),'достатні зони натискання'+tag);
      A(await p.evaluate(()=>parseFloat(getComputedStyle(document.querySelector('#main section p')).fontSize)>=15),'опис гроту читабельний'+tag);
      // Вода — шар за рівнем циклу: повна вище, відплив нижче.
      const wy=()=>p.$eval('#stage [data-sk="grot-water"]',e=>e.getBoundingClientRect().top);
      const yHigh=await wy();await phase('low');const yLow=await wy();
      A(yLow>yHigh+10,'рівень води змінюється з фазою'+tag);
      // Крейда: сцена й клавіатура; позначка видно.
      await hitAt('zone:grotto:chalk');
      await key(p.locator('#main [data-a="zoneAct"][data-i="grotto:mark"]'));
      A(await p.evaluate(()=>s.localProgress.grotto.mark===1)&&await p.locator('#stage [data-sk="grot-mark"]').count()===1,'крейдяна позначка на стіні'+tag);
      // Закидання: один поплавець, штатна дія.
      await p.evaluate(()=>{s.cd.fishing=0;s.grotFish={silverfin:1e9,shadowfish:1e9}});const f0=await p.evaluate(()=>s.r.fish);
      await hitAt('zone:grotto:cast');
      A(await p.evaluate(f0=>s.r.fish===f0+1,f0)&&await p.locator('#stage .bob').count()===1,'закидання у водоймі, один поплавець'+tag);
      // Нижня полиця: огляд, спуск, мушля; прибування повертає на виступ.
      await hitAt('zone:grotto:shelf');await hitAt('zone:grotto:down');
      A(await p.evaluate(()=>s.localProgress.grotto.down===1)&&await onTop('zone:grotto:up')==='ok','на нижній полиці'+tag);
      await hitAt('zone:grotto:stones');
      A(await p.evaluate(()=>s.odd.gshell===1),'скам’яніла мушля'+tag);await calm();
      // Світло: кнопка ліхтаря, клавіатура (стрілки) і, на 1280, миша.
      await p.evaluate(()=>{s.inv.lamp=1;s.eq.light='lamp';render()});await p.waitForTimeout(150);
      await hit(p.locator('[data-a="xlTool"][data-i="light"]'));
      A(await p.evaluate(()=>xlActive()),'ручне світло в гроті'+tag);
      if(!touch){const b=await p.locator('#stage .scn').boundingBox();await p.mouse.move(b.x+b.width*233/320,b.y+b.height*105/150);await p.waitForTimeout(150)}
      else await p.evaluate(()=>{xlMove(233,105);xlSync()});
      A(await p.evaluate(()=>s.localProgress.grotto.xl?.crystal===1),'світло виявило кристал'+tag);
      await hit(p.locator('#main [data-a="zoneAct"][data-i="grotto:crystal"]'));
      A(await p.evaluate(()=>s.inv.gcrystal===1),'кристал у торбі'+tag);
      await phase('flood');await p.waitForTimeout(300);
      A(await p.evaluate(()=>!s.localProgress.grotto.down&&localCurrent()==='grotto'&&s.inv.gcrystal===1),'вода прибуває — на виступі, без втрат'+tag);
      // Напис: світло на відпливі, огляд, замальовка.
      await phase('low');
      await p.locator('#stage .xl-h').focus();for(let i=0;i<4;i++)await p.keyboard.press('Shift+ArrowRight');
      await p.evaluate(()=>{xlMove(230,68);xlSync()});
      A(await p.evaluate(()=>s.localProgress.grotto.xl?.insc===1),'світло виявило плиту зі знаками'+tag);
      await hit(p.locator('#main [data-a="zoneAct"][data-i="grotto:insc"]'));
      A(await p.evaluate(()=>s.localProgress.grotto.insc===1),'напис оглянуто у світлі'+tag);
      // Сріблянка: клавіатурою на водойму, закидання зі списку у світловому режимі.
      await p.locator('#stage .xl-h').focus();await p.evaluate(()=>{xlMove(160,75);xlSync()});
      for(let i=0;i<7;i++)await p.keyboard.press('ArrowDown');for(let i=0;i<2;i++)await p.keyboard.press('ArrowLeft');
      A(await p.evaluate(()=>grotLightOnPool()),'пляма клавіатурою на водоймі'+tag);
      await p.evaluate(()=>{s.cd.fishing=0;s.grotFish={};s.bite=null;render()});
      await hit(p.locator('#main [data-a="zoneAct"][data-i="grotto:cast"]'));
      A(await p.evaluate(()=>s.bite?.species==='silverfin'&&s.bite.place==='grotto')&&await p.locator('#stage .ob.rod-catch').count()===1&&await p.locator('#stage .bob').count()===1,'сріблянка на гачку, один поплавець'+tag);
      await hit(p.locator('[data-a="xlTool"][data-i="hands"]'));
      await hitAt('zone:grotto:catch');
      A(await p.evaluate(()=>s.inv.silverfin===1&&!s.bite),'улов забрано'+tag);
      // Нотатки «Припливний грот» із замальовкою.
      await hit(p.locator('#main [data-a="zoneBack"][data-i="grotto"]'));
      await p.evaluate(()=>{act('tab','journal');act('jg','know');act('jt','notes');act('noteOpen','grotto');render()});await p.waitForTimeout(150);
      A(await p.$$eval('#main .notes-p .note-img img',L=>L.length>=1&&L.every(e=>e.naturalWidth>0)),'нотатки з замальовкою знаків'+tag);
      A(!(await p.locator('#main .notes-p').innerText()).match(/цивіліз|орден|означає «/i),'без спойлерів у нотатках'+tag);
      A(await ov(),'нотатки без горизонтальної прокрутки'+tag);
      // Рецепт: обидва види на казані; бонус у бою.
      await p.evaluate(()=>{Object.assign(s.tabs,{tower:1,kitchen:1});Object.assign(s.f,{looked:1,zinovii:1,shadowfishCaught:1});s.mst.zinovii=1;s.b.hearth=1;giveI('shadowfish');
        s.rcp.cavesoup=1;s.r.fish=Math.max(s.r.fish,10);s.r.wood=Math.max(s.r.wood,10);act('tab','tower');act('tt','kitchen');popB='kt:pot';render()});await p.waitForTimeout(200);
      A(await p.locator('#popl [data-a="cookPick"][data-i="cavesoup:silverfin"]').count()===1&&await p.locator('#popl [data-a="cookPick"][data-i="cavesoup:shadowfish"]').count()===1,'казан: вибір виду в одному рецепті'+tag);
      await hit(p.locator('#popl [data-a="cookPick"][data-i="cavesoup:shadowfish"]'));
      A(await p.evaluate(()=>s.inv.cavesoup===1&&!s.inv.shadowfish&&s.inv.silverfin===1),'юшка з тіньовика'+tag);
      await p.evaluate(()=>{popB='';s.h.hp=Math.max(1,maxHP()-15);act('use','cavesoup');while(s.dlg.length)act('dlgok');startFight('rats','x');render()});await p.waitForTimeout(200);
      A((await p.locator('#top').innerText()).includes('тепло юшки'),'бонус видно в бою'+tag);
      A(await ov(),'бій без горизонтальної прокрутки'+tag);
      await p.evaluate(()=>{s.cb=null;fxTidy();s.tab='shore';render()});
      // Reload і повторний вхід.
      await p.reload();await p.waitForTimeout(400);await calm();
      await p.evaluate(()=>{act('tab','shore');act('zoneEnter','grotto');render()});await p.waitForTimeout(200);
      A(await p.evaluate(()=>localCurrent()==='grotto'&&!s.dlg.length&&s.mom.filter(m=>m.ref==='zone:grotto').length===1&&s.localProgress.grotto.mark===1),'reload і повторний вхід — без вступу й дублів'+tag);
      A(await ov(),'без горизонтальної прокрутки'+tag);
      await p.close();
    }
  }
  // Оснащення й одне замовлення Зиновію. Форма, сцена, стіл та reload.
  for(const width of [390,1280]){
    const p=await page(width,900,{hasTouch:width===390});
    await p.emulateMedia({reducedMotion:width===390?'reduce':'no-preference'});
    await p.evaluate(()=>{
      s=fresh();s.lastAct=Date.now();popB='';s.f.looked=1;s.f.zinovii=1;s.f.people=1;s.mst.zinovii=1;
      s.b.hearth=1;s.r.fish=30;s.r.wood=60;s.r.scrap=30;s.c.cook=2;s.rcp={ash:1,soup:1};
      Object.assign(s.tabs,{tower:1,kitchen:1,shore:1,chron:1});s.tab='tower';s.tt='kitchen';
      s.f.tracks=1;s.f.barrel=1;s.lastNov=-100;s.dbgPh=GR='d';
      // P4.8.6: знак «Сили всередині» вже був (його пауза відкриттів — поза темою кухні).
      s.arti={mounts:{},eq:[],q:{r1on:1},stone:'',heart:0};
      s.bts=Object.fromEntries(CH.flatMap(ch=>ch.beats.map(beat=>[beat[0],1])));
      s.chs=CH.map(ch=>ch.id);
      s.tutSeen=Object.fromEntries(Object.keys(TUT).filter(k=>k!=='kitchenOrder').map(k=>[k,1]));
      s.bdSeen=Object.fromEntries(BD.map(b=>[b.id,1]));s.rcSeen=Object.fromEntries(RC.map(r=>[r.id,1]));
      render();save();
    });
    const stage=p.locator('#stage .scn');
    const table=stage.locator('[data-k="kt:table"]');
    const mainPot=stage.locator('[data-k="kt:pot"]');
    const smallPot=stage.locator('[data-k="kt:order"]');
    const npc=stage.locator('[data-k="cl:zinovii"]');
    const pane=p.locator('#kitchen-orders');
    const tableArt=()=>table.locator('.obi').getAttribute('src');
    const baseArt=await tableArt();
    A(!await smallPot.count()&&!await pane.count()&&!await p.locator('button[data-a="kitchenSetupTalk"]').count(),
      'до третього приготування тема та обладнання приховані · '+width);
    await mainPot.click();
    await p.locator('#popl [data-a="cookp"][data-i="ash"]').click();
    await p.locator('#popl [data-a="bpop"][data-i=""]').click();
    await npc.click();
    await p.locator('#popl [data-a="kitchenSetupTalk"]').click();
    const dlg=p.locator('#dlg .dlgbg:not(.fo) [data-a="dlgok"]');
    await dlg.click();
    await p.locator('#popl [data-a="kitchenSetup"]').click();
    A(await smallPot.count()===1&&await pane.count()===1&&baseArt!==await tableArt()
      &&await p.evaluate(()=>s.r.scrap===22&&s.c.cook===3),'після розмови й оплати видно стіл і новий казан · '+width);
    await p.locator('#popl [data-a="bpop"][data-i=""]').click();
    if(width===390)await smallPot.tap();else{await smallPot.focus();await p.keyboard.press('Enter')}
    A(await pane.evaluate(e=>e===document.activeElement),'малий казан веде до форми й переносить фокус · '+width);
    const ashForm=await pane.innerText();
    A(ashForm.includes('12 HP одразу')&&ashForm.includes('30 с, якщо сировини вистачає'),'форма показує ефект риби в золі й номінальний час · '+width);
    await pane.getByLabel('Порцій').selectOption('2');
    A((await pane.innerText()).includes('60 с, якщо сировини вистачає'),'дві порції — номінальні 60 с · '+width);
    await pane.getByLabel('Страва').focus();
    await pane.getByLabel('Страва').selectOption('soup');
    A(await pane.getByLabel('Страва').evaluate(e=>e===document.activeElement)
      &&(await pane.innerText()).includes('До 24 HP за 120 с поза боєм'),'зміна страви оновлює ефект і зберігає фокус · '+width);
    await pane.getByLabel('Порцій').focus();
    await pane.getByLabel('Порцій').selectOption('3');
    A(await pane.getByLabel('Порцій').evaluate(e=>e===document.activeElement)&&
      (await pane.innerText()).includes('90 с, якщо сировини вистачає'),'вибір трьох порцій зберігає фокус та номінальний час · '+width);
    await pane.getByRole('button',{name:'Доручити Зиновію'}).click();
    await p.locator('#dlg .k-tutorial h2',{hasText:'Замовлення Зиновію'}).waitFor();
    await dlg.click();
    A(await pane.getByRole('status').innerText()==='Зиновій готує порцію.'
      &&(await pane.innerText()).includes('До 24 HP за 120 с поза боєм')
      &&await p.evaluate(()=>s.r.fish===24&&s.kitchenOrder.left===2&&!s.inv.soup),
      'перше замовлення списує тільки першу порцію й дає окремий урок · '+width);
    await npc.locator('.zinovii-frames.order').waitFor();
    A(await npc.locator('.zinovii-frames.order').evaluate(el=>getComputedStyle(el).animationName)
      ===(width===390?'none':'zinovii-gesture'),'приготування має власну позу й режим руху · '+width);
    for(const obj of [smallPot,npc,mainPot,table]){
      await obj.evaluate(el=>el.scrollIntoView({block:'center',inline:'nearest'}));
      A(await obj.evaluate(el=>{
        const r=el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      }),'точка обладнання доступна · '+width);
    }
    const beforeReady=await tableArt();
    await p.evaluate(()=>{
      const d=JSON.parse(localStorage.getItem(KEY));d.kitchenOrder.until=Date.now()-1000;
      localStorage.setItem(KEY,JSON.stringify(d));
    });
    await p.reload();
    await table.waitFor();
    A(await p.evaluate(()=>s.kitchenOrder.ready===1&&s.kitchenOrder.left===2&&!s.kitchenOrder.until&&s.r.fish===24)
      &&beforeReady!==await tableArt(),'офлайн завершує тільки оплачену порцію, стіл показує миску · '+width);
    await table.click();
    const collect=p.locator('#popl [data-a="kitchenOrderCollect"]');
    await collect.click();
    A(await p.evaluate(()=>s.inv.soup===1&&!s.inv.soup_t&&!s.kitchenOrder.ready),'стіл видає готову звичайну порцію один раз · '+width);
    await p.locator('#popl [data-a="bpop"][data-i=""]').click();
    await pane.locator('[data-a="kitchenOrderCancel"]').click();
    A(await p.evaluate(()=>!s.kitchenOrder||s.kitchenOrder.left===0)
      &&await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'решту скасовано, немає горизонтального переповнення · '+width);
    await p.close();
  }

  // Тихий жар: урок клавіатурою, великий і малий казани паралельно, ситість у картці героя.
  for(const width of [390,1280]){
    const p=await page(width,900,{hasTouch:width===390});
    await p.emulateMedia({reducedMotion:width===390?'reduce':'no-preference'});
    await p.evaluate(()=>{
      s=fresh();s.lastAct=Date.now();popB='';s.f.looked=1;s.f.zinovii=1;s.f.people=1;s.mst.zinovii=1;
      s.b.hearth=1;s.r.fish=40;s.r.wood=60;s.r.scrap=30;s.c.cook=3;s.rcp={ash:1,soup:1};s.f.kitchenEquipped=1;
      Object.assign(s.tabs,{tower:1,kitchen:1,shore:1,chron:1,hero:1});s.tab='tower';s.tt='kitchen';s.nv.bag=1;
      s.f.tracks=1;s.f.barrel=1;s.lastNov=-100;s.dbgPh=GR='d';
      // P4.8.6: знак «Сили всередині» вже був (його пауза відкриттів — поза темою кухні).
      s.arti={mounts:{},eq:[],q:{r1on:1},stone:'',heart:0};
      s.bts=Object.fromEntries(CH.flatMap(ch=>ch.beats.map(beat=>[beat[0],1])));s.chs=CH.map(ch=>ch.id);
      s.tutSeen=Object.fromEntries(Object.keys(TUT).map(k=>[k,1]));
      s.bdSeen=Object.fromEntries(BD.map(b=>[b.id,1]));s.rcSeen=Object.fromEntries(RC.map(r=>[r.id,1]));
      quietPlanTick();render();save();
    });
    const lesson=p.locator('#main [data-a="quietLesson"][data-i="soup"]');
    A(await lesson.count()===1,'урок тихого жару в кухні · '+width);
    await lesson.focus();await p.keyboard.press('Enter');
    await p.locator('#mg').waitFor();
    for(let n=0;n<3;n++){await p.keyboard.press('Space');await p.waitForTimeout(120)}
    for(let n=0;n<40&&await p.locator('#mg').count();n++){
      const h=await p.evaluate(()=>parseFloat(document.querySelector('#mg .mgcp')?.style.getPropertyValue('--h')||'0'));
      if(h<0.62)await p.keyboard.press('Space');
      await p.waitForTimeout(300);
    }
    await p.locator('#mg').waitFor({state:'detached',timeout:5000}).catch(()=>{});
    A(await p.evaluate(()=>quietKnown('soup')&&s.inv.soup_t===1&&s.r.fish===37),'урок пройдено з клавіатури без ліміту часу · '+width);
    await p.locator('#dlg [data-a="dlgok"]').first().click();
    const pot=p.locator('#stage .scn [data-k="kt:pot"]');
    await pot.click();
    const start=p.locator('#popl [data-a="quietCook"][data-i="soup"]');
    A(await start.count()===1,'на великому казані є тихий жар · '+width);
    await start.click();
    A(await p.locator('#popl .quiet-pot [role="status"]').innerText().then(t=>t.includes('на тихому жару'))
      &&await p.locator('#popl [data-a="cook"]').first().isDisabled(),'стан казана видно, мінігра чекає · '+width);
    await p.locator('#popl [data-a="bpop"][data-i=""]').click();
    const pane=p.locator('#kitchen-orders');
    await pane.getByLabel('Страва').selectOption('soup');
    await pane.getByLabel('Якість').focus();
    await pane.getByLabel('Якість').selectOption('t');
    A(await pane.getByLabel('Якість').evaluate(e=>e===document.activeElement)
      &&(await pane.innerText()).includes('До 36 HP за 120 с поза боєм')&&(await pane.innerText()).includes('45 с, якщо'),'смачне замовлення: ефект і номінальний час · '+width);
    await pane.getByRole('button',{name:'Доручити Зиновію'}).click();
    A(await p.evaluate(()=>s.kitchenOrder?.q==='t'&&!!s.kitchenOrder.until&&!!s.quietPot),'обидва казани працюють одночасно · '+width);
    await p.evaluate(()=>{s.quietPot.until=Date.now()-1;s.kitchenOrder.until=Date.now()-1;});
    await p.waitForTimeout(1500);
    A(await p.evaluate(()=>!s.quietPot&&s.inv.soup_t===2&&s.kitchenOrder.ready===1),'готове: торба й стіл · '+width);
    await p.evaluate(()=>{giveI('pie');s.h.hp=5;s.tab='hero';s.ht='gear';render()});
    await p.waitForTimeout(200);
    await p.evaluate(()=>{act('use','pie');render()});
    await p.waitForTimeout(200);
    const sat=p.locator('#main .satiety');
    A(await sat.count()===1&&(await sat.innerText()).includes('Ситість: 3 з')&&(await sat.innerText()).includes('Бадьорість'),'картка героя: ситість і бонус · '+width);
    await sat.locator('[data-a="fxDropAsk"]').focus();await p.keyboard.press('Enter');
    await p.locator('#dlg [data-a="fxDrop"]').click();
    A(await p.evaluate(()=>!s.h.fx.ap1&&document.documentElement.scrollWidth<=innerWidth),'відмова з підтвердженням, без горизонтальної прокрутки · '+width);
    await p.close();
  }

  // Кулінарна книга, нелікувальні страви в торбі, солонець і перший крок у бою.
  for(const width of [390,1280]){
    const p=await page(width,900,{hasTouch:width===390});
    await p.evaluate(()=>{
      s=fresh();s.lastAct=Date.now();popB='';Object.assign(s.f,{looked:1,zinovii:1,people:1,tracks:1,kitchenEquipped:1,tideSeen:1});s.mst.zinovii=1;
      Object.assign(s.tabs,{tower:1,kitchen:1,shore:1,chron:1,hero:1,journal:1});s.nv.bag=1;s.b.hearth=1;
      s.rcp={ash:1,soup:1,broth:1,fishcake:1,breakfast:1};s.quiet={soup:1};s.r.fish=30;s.r.wood=30;s.r.prov=10;s.h.hp=maxHP();
      s.tutSeen=Object.fromEntries(Object.keys(TUT).map(k=>[k,1]));s.lastNov=-100;
      // Креслення й рецепти вже бачені: інакше вікно «Нові креслення» спливало на такті гри посеред кроку
      // й перехоплювало фокус перед Enter (збій «бульйон з’їдено за повного HP», CI #226).
      s.bdSeen=Object.fromEntries(BD.map(b=>[b.id,1]));s.rcSeen=Object.fromEntries(RC.map(r=>[r.id,1]));
      s.tab='journal';s.jt='cook';render();save();
    });
    const book=p.locator('#main .cookbook');
    A(await book.count()>=2&&(await p.locator('#main').innerText()).includes('Міцний бульйон')&&!(await p.locator('#main').innerText()).includes('Пряна камбала')
      &&!await p.locator('#main [data-a="cook"],#main [data-a="cookp"],#main [data-a="quietCook"]').count(),'книга: лише освоєне, без приготування · '+width);
    A(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'книга без горизонтальної прокрутки · '+width);
    await p.evaluate(()=>{giveI('broth');giveI('breakfast');s.h.fx={catch:{left:3,w:3,p:1},salvage:{left:3,w:3,p:1}};s.tab='hero';s.ht='bag';render()});
    A(!await p.evaluate(()=>s.belt.includes('broth'))&&(await p.locator('#main').innerText()).includes('Бракує ситості'),'страва без лікування не в поясі, причину видно · '+width);
    await p.evaluate(()=>{s.h.fx={};render()});
    const use=p.locator('#main [data-a="use"][data-i="broth"]');await use.focus();
    const brothFoc=await p.evaluate(()=>{const e=document.activeElement;return [e?.dataset?.a+':'+e?.dataset?.i,e?.isConnected]});
    await p.keyboard.press('Enter');
    // Діагностика (рев'ю #224): при збої видно, чи кнопка мала фокус, чи страву з'їдено і що з HP.
    {const st=await p.evaluate(()=>({guard:s.h.fx.guard||null,broth:has('broth'),hp:s.h.hp,max:maxHP(),ae:document.activeElement?.dataset?.a||document.activeElement?.tagName,dlg:s.dlg.length}));
      A(st.guard?.p===6&&!st.broth&&st.hp===st.max,'бульйон з’їдено за повного HP · '+width+' '+JSON.stringify({...st,before:brothFoc}))}
    A((await p.locator('#top').innerText()).length>0,'верхня панель малюється з бонусом · '+width);
    await p.evaluate(()=>{s.f.rod=1;s.tab='shore';s.tideEpoch=Date.now()-599600;while(s.dlg.length)act('dlgok');render()});await p.waitForTimeout(300);await p.evaluate(()=>{while(s.dlg.length)act('dlgok');render()});
    const salt=p.locator('#stage [data-k="saltwort"]');
    A(await salt.count()===1&&await p.locator('#main [data-a="saltwort"]').count()===1,'солонець на відпливі — у сцені й у списку дій · '+width);
    await salt.click();A(await p.evaluate(()=>s.inv.saltwort===1&&saltCycle()===null),'солонець зірвано раз за відплив · '+width);
    await p.evaluate(()=>{s.h.fx={step:{left:1,w:2,p:1}};startFight('rats','x');render()});
    A(await p.evaluate(()=>{const c=s.cb,D=heroMoveMap(c),raw=costMap(c,c.hx,c.hy,'walk');for(let y=0;y<c.map.length;y++)for(let x=0;x<c.map[0].length;x++)if(raw[y][x]===c.ap+1&&canStand(c,x,y,'walk')&&!unitAt(c,x,y))return D[y][x]===c.ap&&!!document.querySelector(`#main [data-a="c_cell"][data-i="${x},${y}"].re`);return true}),'клітинка за знижкою першого кроку підсвічена · '+width);
    await p.evaluate(()=>{s.cb.shield=6;s.cb.aim=10;render()});await p.waitForTimeout(300);
    const cbf=p.locator('#top .cb-food');
    A(await cbf.count()===1&&(await cbf.innerText()).includes('захист 6')&&(await cbf.innerText()).includes('легкий крок')&&(await cbf.innerText()).includes('+10%'),'бойовий рядок страв · '+width);
    await p.evaluate(()=>{s.cb.shield=2;s.cb.freeStep=0;save()});await p.reload();await p.waitForTimeout(600);
    A(await p.evaluate(()=>!!s.cb)&&(await p.locator('#top .cb-food').innerText()).includes('захист 2')&&!(await p.locator('#top .cb-food').innerText()).includes('легкий крок')
      &&await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'після reload рядок відповідає стану бою, без прокрутки · '+width);
    await p.close();
  }

  // Журнал квестів (#170): панель, категорії, deep-link, архів, reload, бій, позначка на дії, без перекриття.
  for(const width of [390,1280]){
    const p=await page(width,900,{hasTouch:width===390});
    await p.evaluate(()=>{s=fresh();s.lastAct=Date.now();s.tabs.journal=1;s.f.looked=1;s.f.driftRack=1;s.seen.wood=1;s.r.wood=40;s.tab='home';
      s.tutSeen=Object.fromEntries(Object.keys(TUT).map(k=>[k,1]));questTick();while(s.dlg.length)act('dlgok');render();save()});
    const panel=p.locator('#qtrack .qtrack');
    A(await panel.count()===1&&(await panel.innerText()).includes('Жарина й берег')&&(await panel.innerText()).includes('вогнище'),'новий гравець: панель із початковою лінією · '+width);
    const hearth=p.locator('#main [data-a="bld"][data-i="hearth"]');
    A(await hearth.getAttribute('data-q')==='req'&&(await hearth.innerText()).includes('мета завдання')===false&&await hearth.locator('.sr').count()===1,'обов’язкова ціль — тиха позначка з текстом для читача екрана · '+width);
    if(width===1280){const [a,b]=await Promise.all([panel.boundingBox(),p.locator('#main').boundingBox()]);A(a&&b&&a.x>=b.x+b.width,'на ПК панель збоку, не перекриває основну колонку')}
    else{const [a,b]=await Promise.all([panel.boundingBox(),p.locator('#tabs').boundingBox()]);A(a&&b&&a.y>=b.y+b.height-1,'на телефоні блок під вкладками')}
    await panel.locator('[data-a="qOpen"]').click();
    A(await p.evaluate(()=>s.tab==='journal'&&s.jt==='goals'&&QJ.sel==='main.ember'&&document.activeElement?.id==='q-det-h')&&await p.locator('#q-main\\.ember').isVisible(),'назва веде одразу до картки квесту, фокус на заголовку · '+width);
    if(width<900){A(!await p.locator('#main .qlist').isVisible(),'на телефоні картка — окрема сторінка · '+width);
      await p.locator('#main [data-a="qBack"]').click();A(await p.evaluate(()=>document.activeElement?.id==='qr-main.ember')&&await p.locator('#main .qlist').isVisible(),'«До завдань» повертає до списку й рядка · '+width)}
    else A(await p.locator('#main .qlist').isVisible(),'на ПК список і картка поруч · '+width);
    A((await p.locator('#main').innerText()).includes('Завдання')&&!(await p.locator('#main').innerText()).includes('Остап'),'вкладка «Завдання» без майбутнього · '+width);
    await panel.locator('[data-a="qPanel"]').click();
    A((await panel.innerText()).trim()==='Завдання · 1','згорнута панель — лише кількість · '+width);
    await p.reload();await p.waitForTimeout(500);
    A((await p.locator('#qtrack .qtrack').innerText()).trim()==='Завдання · 1'&&await p.evaluate(()=>s.jt==='goals'),'reload зберігає згортання · '+width);
    await p.locator('#qtrack [data-a="qPanel"]').click();
    await p.evaluate(()=>{s.b.hearth=1;s.f.rodPlan=1;Object.assign(s.met,{yarema:1});questTick();render()});
    await p.locator('#main [data-a="qCat"][data-i="task"]').click();
    A((await p.locator('#main .qlist').innerText()).includes('Ящик Яреми'),'тип «Доручення» · '+width);
    await p.locator('#main [data-a="qSel"][data-i="task.crate"]').click();
    await p.locator('#main [data-a="qPin"][data-i="task.crate"]').click();
    A(await p.evaluate(()=>document.activeElement?.dataset?.a==='qUnpin'),'фокус лишається на кнопці відстеження · '+width);
    A(await p.evaluate(()=>qjs().pin.length===2)&&(await p.locator('#qtrack').innerText()).includes('Ящик Яреми'),'закріплення з журналу · '+width);
    await p.evaluate(()=>{s.f.crateDone=1;questTick();render()});
    A(!(await p.locator('#qtrack').innerText()).includes('Ящик Яреми')&&await p.locator('#main [data-a="qCat"][data-i="done"]').count()===1,'завершене — в архіві, панель звільнена · '+width);
    if(width<900&&await p.locator('#main [data-a="qBack"]').isVisible())await p.locator('#main [data-a="qBack"]').click();
    await p.locator('#main [data-a="qCat"][data-i="done"]').click();
    A((await p.locator('#main .qlist').innerText()).includes('Ящик Яреми'),'архів завершених · '+width);
    await p.evaluate(()=>{startFight('rats','x');render()});
    A(!await p.locator('#qtrack .qtrack').count(),'у бою панель прихована · '+width);
    await p.evaluate(()=>{s.cb=null;render()});
    A(await p.locator('#qtrack .qtrack').count()===1&&await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'після бою повертається, без прокрутки · '+width);
    for(const t of ['story','pages','log']){await p.evaluate(x=>{s.jt=x;render()},t);A(await p.locator('#main section.jr').count()===1,'інші вкладки журналу працюють: '+t+' · '+width)}
    await p.close();
  }

  // #170: природні позначки — сцена, NPC, мапа, локація, список; зникнення після зміни цілі; секрети без позначок.
  for(const width of [390,1280]){
    const p=await page(width,900,{hasTouch:width===390});
    const q=sel=>p.evaluate(x=>{const e=document.querySelector(x);return e?e.dataset.q||'':null},sel);
    await p.evaluate(()=>{s=fresh();s.lastAct=Date.now();s.tabs.journal=1;s.tabs.shore=1;s.f.looked=1;s.f.driftRack=1;s.seen.wood=1;s.r.wood=40;s.tab='home';
      s.tutSeen=Object.fromEntries(Object.keys(TUT).map(k=>[k,1]));questTick();while(s.dlg.length)act('dlgok');render()});
    A(await q('#main [data-a="bld"][data-i="hearth"]')==='req','список дій: обов’язкова позначка · '+width);
    await p.evaluate(()=>{act('bld','hearth');while(s.dlg.length)act('dlgok');questTick();render()});
    A(!await q('#main [data-a="bld"][data-i="hearth"]'),'після виконання позначка зникає · '+width);
    // Сцена берега: подія з людиною на уламку.
    await p.evaluate(()=>{Object.assign(s.f,{rod:1,crab1:1,gullrack:1});s.floors.work=1;s.c.fish=3;s.shf='zinovii';s.hsU={...(s.hsU||{}),'shf:zinovii':1};s.tab='shore';questTick();while(s.dlg.length)act('dlgok');render()});
    A(await p.evaluate(()=>{const e=document.querySelector('#stage [data-a="shfgo"][data-i="zinovii"]');return !!e&&(e.dataset.q==='req'&&!!e.querySelector('.qsr')||e.classList.contains('nw')&&!e.dataset.q)}),'гаряча точка сцени: позначка або чинна пульсація, без дублювання · '+width);
    A(await p.evaluate(()=>{while(s.dlg.length)act('dlgok');render();const e=document.querySelector('#stage [data-a="shfgo"][data-i="zinovii"]');e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return r.width>0&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}),'позначка не заважає натисканню · '+width);
    await p.evaluate(()=>{act('shfgo','zinovii');while(s.dlg.length)act('dlgok');questTick();render()});
    A(!await p.evaluate(()=>document.querySelector('#stage [data-q]')?.dataset.i==='zinovii'),'після порятунку позначки на події немає · '+width);
    // NPC: доручення про робоче місце — тиха позначка на картці Зиновія.
    await p.evaluate(()=>{s.tabs.tower=1;s.tabs.kitchen=1;s.f.kitchenPlan=1;s.f.kitchenAdvice=1;s.tab='home';questTick();render()});
    A(await q('#stage [data-a="bpop"][data-i="cl:zinovii"]')==='opt','картка NPC: тиха позначка доручення · '+width);
    // Секрет: двері штурмана без зачіпки не позначені.
    A(!await p.evaluate(()=>[...document.querySelectorAll('[data-q]')].some(e=>/navigator|nav/.test(e.dataset.i||''))),'секретний відсік не позначено · '+width);
    // Мапа й локація.
    await p.evaluate(()=>{Object.assign(s.f,{fordDone:1,horpyna:1,drown1:1,tracks:1,rats:1,deckSeen:1,siege1:1,mlaNote:1,fordSeen:1,zinovii:1});s.localProgress={deck:{hatch:1,openHatch:1}};
      s.floors.gallery=1;s.tabs.hero=1;s.tabs.map=1;s.disc.chaika=1;s.disc.village=1;s.tab='map';s.at='';questTick();while(s.dlg.length)act('dlgok');render()});
    const mp=p.locator('#stage [data-a="bpop"][data-i="mp:chaika"]');
    A(await mp.count()===1&&await q('#stage [data-a="bpop"][data-i="mp:chaika"]')==='req'&&await mp.locator('.qsr').count()===1,'графічна мапа: mp:chaika позначено як обов’язкове · '+width);
    A(await mp.evaluate(e=>!e.classList.contains('nw')||getComputedStyle(e,'::after').display!=='none'),'пульсація нового місця не стирає обов’язкову позначку · '+width);
    A(!await p.locator('#stage [data-i="mp:reef"]').count()&&!await p.evaluate(()=>[...document.querySelectorAll('#stage [data-q]')].some(e=>e.dataset.i==='mp:reef')),'невідкрите місце не з’являється й не позначається · '+width);
    await p.evaluate(()=>{s.pages.push(2);s.met.hanna=1;s.r.herb=6;s.at='village';s.visited.village=1;questTick();while(s.dlg.length)act('dlgok');render()});
    const hut=p.locator('#stage [data-a="bpop"][data-i="lc:hut"]');
    A(await hut.count()===1&&await q('#stage [data-a="bpop"][data-i="lc:hut"]')==='req','сцена Причалу: картка хати Ганни позначена (трави) · '+width);
    A(!await p.evaluate(()=>[...document.querySelectorAll('#stage [data-q]')].some(e=>e.dataset.i!=='lc:hut'&&/^lc:/.test(e.dataset.i))),'інші точки й NPC без цілі не позначені · '+width);
    await p.evaluate(()=>{act('la','village.hut.give');while(s.dlg.length)act('dlgok');questTick();render()});
    A(await p.evaluate(()=>!!s.f.herbsDone)&&!await q('#stage [data-a="bpop"][data-i="lc:hut"]'),'після виконання позначка з хати знімається · '+width);
    await p.evaluate(()=>{s.at='';s.tab='map';render()});
    A(!await q('#stage [data-a="bpop"][data-i="mp:chaika"]')&&!await q('#stage [data-a="bpop"][data-i="mp:village"]'),'виконані місця (сторінка «Чайки», люди Причалу) більше не позначені · '+width);
    // Тиха позначка на новому (пульсуючому) місці не додає другого шуму.
    await p.evaluate(()=>{s.met.myron=1;s.disc.bay=1;questTick();render()});
    const bay=p.locator('#stage [data-a="bpop"][data-i="mp:bay"]');
    A(await bay.count()===1&&await q('#stage [data-a="bpop"][data-i="mp:bay"]')==='req','затока: обов’язкові сіті позначено · '+width);
    A(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'без горизонтальної прокрутки · '+width);
    await p.close();
  }

  // P4.6.5 (#168): «Дорога додому» — двері на палубі, камбуз, картка Зиновія, журнал, кухня; reload і паритет сцени й списку.
  for(const width of [390,1280]){
    const p=await page(width,900,{hasTouch:width===390});
    await p.emulateMedia({reducedMotion:'reduce'});
    const noScroll=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
    const closeDlg=async()=>{while(await p.locator('#dlg [data-a="dlgok"]').count()){await p.locator('#dlg [data-a="dlgok"]').first().click();await p.waitForTimeout(80)}};
    const hit=sel=>p.evaluate(x=>{const e=document.querySelector(x);if(!e)return false;e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();
      return r.width>0&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))},sel);
    const ids=root=>p.evaluate(r=>[...document.querySelectorAll(r+' [data-a="zoneAct"]')].map(e=>e.dataset.i).filter((v,i,a)=>a.indexOf(v)===i).sort().join(),root);
    await p.evaluate(()=>{s=fresh();s.lastAct=Date.now();popB='';
      Object.assign(s.tabs,{journal:1,shore:1,tower:1,hero:1});Object.assign(s.f,{looked:1,zinovii:1,gullrack:1,deckSeen:1,wreck:1,rod:1,hook:1,hookPlan:1,rodPlan:1,crab1:1});
      s.b.hearth=1;s.rcp={soup:1,ash:1};s.tab='home';s.dlg=[];s.tutPending=[];s.lastNov=-100;s.dbgPh=GR='d';
      s.tutSeen=Object.fromEntries(Object.keys(TUT).map(k=>[k,1]));s.bdSeen=Object.fromEntries(BD.map(b=>[b.id,1]));s.rcSeen=Object.fromEntries(RC.map(rc=>[rc.id,1]));
      questTick();render();save()});
    // Огляд → розмова.
    await p.evaluate(()=>{act('tab','shore');render()});
    await p.locator('#stage [data-a="zoneEnter"][data-i="deck"]').click();
    A(await hit('#stage [data-a="zoneAct"][data-i="deck:galleyDoor"]'),'двері камбуза — доступна точка на палубі · '+width);
    await p.locator('#stage [data-a="zoneAct"][data-i="deck:galleyDoor"]').click();
    A((await p.locator('#main').innerText()).includes('перекосило')&&!await p.locator('#stage [data-a="zoneEnter"][data-i="galley"]').count(),'огляд дверей без проходу · '+width);
    await p.evaluate(()=>{s.localZone='';act('tab','home');render()});
    const talk=p.locator('#main .zinovii-card [data-a="zhGalley"]');
    A(await talk.count()===1,'тема камбуза в картці після огляду · '+width);
    await talk.click();await closeDlg();
    await p.evaluate(()=>{questTick();render()});
    await p.evaluate(()=>{act('tab','journal');s.jt='goals';render()});
    await p.locator('#main [data-a="qCat"][data-i="personal"]').click();
    await p.locator('#main [data-a="qSel"][data-i="personal.zinovii"]').click();
    const jr=await p.locator('#main').innerText();
    A(jr.includes('Дорога додому')&&jr.includes('Звільнити низькі двері')&&!/брат|два вогні|обіця/.test(jr),'особиста лінія в журналі без спойлерів · '+width);
    await p.locator('#main [data-a="qPin"][data-i="personal.zinovii"]').click();
    A((await p.locator('#qtrack').innerText()).includes('Дорога додому'),'особисту лінію можна відстежувати · '+width);
    // Двері, камбуз, паритет і доступність.
    await p.evaluate(()=>{act('tab','shore');act('zoneEnter','deck');render()});
    A(await p.locator('#stage [data-a="zoneAct"][data-i="deck:galleyPry"]').getAttribute('data-q')==='opt','тиха позначка на дверях · '+width);
    await p.locator('#stage [data-a="zoneAct"][data-i="deck:galleyPry"]').click();
    const entry=p.locator('#stage [data-a="zoneEnter"][data-i="galley"]');
    A(await entry.count()===1&&await entry.evaluate(e=>e===document.activeElement),'після дверей фокус на вході до камбуза · '+width);
    await entry.click();
    A(await p.locator('#stage [data-scn="zone-galley"]').count()===1&&(await p.locator('#main h2').innerText())==='Камбуз «Мартина»','камбуз відкрито · '+width);
    A(await ids('#stage')===await ids('#main'),'паритет точок сцени й списку дій · '+width);
    for(const k of ['stove','table','cupboard','boat','book','chest'])A(await hit(`#stage [data-a="zoneAct"][data-i="galley:${k}"]`),'точка доступна: '+k+' · '+width);
    A(await noScroll(),'камбуз без горизонтальної прокрутки · '+width);
    if(width===390)await p.screenshot({path:'/tmp/zh-galley-390.png'});else await p.screenshot({path:'/tmp/zh-galley-1280.png'});
    await p.locator('#stage [data-a="zoneAct"][data-i="galley:boat"]').click();await closeDlg();
    const chest=p.locator('#main [data-a="zoneAct"][data-i="galley:chest"]');
    await chest.focus();await p.keyboard.press('Enter');
    await p.locator('#main [data-a="zoneAct"][data-i="galley:chestFree"]').focus();await p.keyboard.press('Enter');await closeDlg();
    A(await p.evaluate(()=>s.odd.mboat&&s.odd.mdiary&&s.oddRead.mdiary),'кораблик зі сцени, щоденник з клавіатури · '+width);
    A(await ids('#stage')===await ids('#main'),'паритет після знахідок · '+width);
    await p.reload();await p.waitForTimeout(500);
    A(await p.locator('#stage [data-scn="zone-galley"]').count()===1&&await p.evaluate(()=>galleyOpen()&&s.odd.mboat),'reload у камбузі · '+width);
    // Кораблик і щоденник — через сценічну картку Зиновія.
    await p.evaluate(()=>{s.localZone='';act('tab','home');render()});
    await p.locator('#stage [data-sk="cl:zinovii"]').click();
    await p.locator('#popl [data-a="zhBoat"]').click();
    A((await p.locator('#dlg').innerText()).includes('молодшого брата'),'розмова про кораблик · '+width);
    await closeDlg();
    await p.evaluate(()=>{popB='';render()});
    await p.locator('#stage [data-sk="cl:zinovii"]').click();
    await p.locator('#popl [data-a="zhDiary"]').click();
    A((await p.locator('#dlg').innerText()).includes('Не знаю'),'розмова про два вогні · '+width);
    await closeDlg();
    // Кухня й вечеря.
    await p.evaluate(()=>{popB='';s.tabs.kitchen=1;s.tab='tower';s.tt='kitchen';questTick();render()});
    await p.locator('#stage [data-sk="cl:zinovii"]').click();
    await p.locator('#popl [data-a="zhDinner"]').click();
    A((await p.locator('#dlg').innerText()).includes('лишаюся'),'вечеря на двох · '+width);
    await closeDlg();await p.evaluate(()=>{popB='';render()});
    A(await p.evaluate(()=>zh().dinner&&s.inv.roadsoup===1&&qState(QBY['personal.zinovii'])==='wait'),'одна юшка, лінія очікує продовження · '+width);
    A(await hit('#stage [data-a="bpop"][data-i="kt:boat"]'),'кораблик на підвіконні доступний · '+width);
    await p.locator('#stage [data-a="bpop"][data-i="kt:boat"]').click();
    A((await p.locator('#popl').innerText()).includes('серветці'),'картка кораблика з фінальною деталлю · '+width);
    A(await hit('#stage [data-a="bpop"][data-i="kt:pot"]')&&await hit('#stage [data-a="bpop"][data-i="kt:book"]'),'чинні точки кухні не перекрито · '+width);
    await p.evaluate(()=>{popB='';render()});
    if(width===390)await p.screenshot({path:'/tmp/zh-kitchen-390.png'});else await p.screenshot({path:'/tmp/zh-kitchen-1280.png'});
    A((await p.locator('#main').innerText()).includes('кораблик'),'текстова альтернатива кухні · '+width);
    await p.reload();await p.waitForTimeout(500);
    A(await p.locator('#stage [data-a="bpop"][data-i="kt:boat"]').count()===1&&await noScroll(),'кухня після reload, без прокрутки · '+width);
    await p.evaluate(()=>{s.tab='journal';s.jt='goals';qjs().cat='personal';render()});
    A((await p.locator('#main').innerText()).includes('очікує продовження'),'у журналі — «очікує продовження» · '+width);
    await p.close();
  }

}

async function coast(page) {
  // Ранні інструменти: доступні на березі, не у майстерні.
  {
    const p = await page(390, 844);
    await p.evaluate(() => {s.tabs.shore=1;s.tab='shore';s.f.looked=1;s.f.wreck=1;s.f.hookPlan=1;s.f.rodPlan=1;s.r.wood=50;s.r.scrap=10;s.dlg=[];render()});
    A(!!await p.$('.scn [data-a="hook"]')&&!!await p.$('.scn [data-a="craft"][data-i="rod"]'),'інструменти на березі');
    A(await p.evaluate(()=>!s.floors.work&&!rcVisible(RC.find(r=>r.id==='rod'))),'вудка не потребує майстерні');
    await p.click('.scn [data-a="craft"][data-i="rod"]');
    A(await p.evaluate(()=>s.f.rod&&!s.floors.work),'вудку зроблено на березі');
    A(!!await p.$('.scn [data-a="fishing"]'),'рибалка після виготовлення');
    await p.close();
  }

  // Локальна зона: ті самі дії сцени й списку; вихід, клавіатура, reload.
  {
    const p = await page(390, 844);
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await p.evaluate(() => {
      s.tabs.shore=1;s.tab='shore';s.b.hearth=1;s.f.looked=1;s.f.wreck=1;s.f.rod=1;
      s.f.crab1=1;s.f.tideSeen=1;s.tideEpoch=Date.now();s.f.fishBiteSeen=1;s.c.scrap=11;s.f.hookPlan=1;s.f.rodPlan=1;
      // День фіксуємо: уночі берег законно показує вхід у затінок між камінням (shoreNiche), і перевірка
      // «палуба ще прихована» падала залежно від годинника машини CI, а не від гри.
      s.dbgPh='y';
      s.dlg=[];s.tutPending=[];s.lastNov=-100;
      s.bdSeen=Object.fromEntries(BD.map(b=>[b.id,1]));s.rcSeen=Object.fromEntries(RC.map(rc=>[rc.id,1]));
      render();
    });
    A(await p.locator('#stage [data-a="zoneEnter"]').count()===0,'палуба ще прихована');
    await p.locator('#stage [data-a="scrapw"]').click();
    const entry=p.locator('#stage [data-a="zoneEnter"][data-i="deck"]');
    await entry.waitFor();await entry.scrollIntoViewIfNeeded();
    A(await entry.evaluate(e=>{
      const a=e.getBoundingClientRect(),b=e.closest('.scn').getBoundingClientRect();
      return s.c.scrap===12&&a.left>=b.left&&a.right<=b.right&&e.contains(document.elementFromPoint(a.x+a.width/2,a.y+a.height/2));
    }),'дванадцятий розбір відкриває повністю доступну точку входу');
    await entry.click();
    const stageBack=p.locator('#stage [data-a="zoneBack"]');
    A(await p.locator('#stage [data-scn="zone-deck"]').count()===1&&await stageBack.evaluate(e=>e===document.activeElement),'вхід зі сцени та фокус на виході');
    A(await p.locator('#stage [data-a="gather"]').count()===0,'зовнішні дії не дублюються всередині');
    A(await p.locator('#main h2').innerText()==='Палуба уламка','ім’я судна приховане до знайомства із Зиновієм');
    const inspect=p.locator('#stage [data-a="zoneAct"][data-i="deck:planks"]');
    await inspect.scrollIntoViewIfNeeded();await inspect.focus();await p.keyboard.press('Enter');
    A(await p.evaluate(()=>!!s.localProgress.deck.planks),'огляд з клавіатури');
    await p.reload();
    A(await p.locator('#stage [data-scn="zone-deck"]').count()===1&&await p.evaluate(()=>s.localProgress.deck.planks),'сцена та огляд після reload');
    A(await p.evaluate(()=>document.documentElement.scrollWidth<=390),'локальна сцена вміщається на телефоні');
    const listBack=p.locator('#main [data-a="zoneBack"]'),summary=p.locator('#main .shore-alist summary');
    await listBack.focus();await p.keyboard.press('Enter');
    A(await p.evaluate(()=>atShore()&&s.localProgress.deck.planks)&&await summary.evaluate(e=>e===document.activeElement),'після виходу фокус на згорнутому списку');
    await summary.click();
    await p.locator('#main [data-a="zoneEnter"][data-i="deck"]').click();
    A(await p.evaluate(()=>localCurrent()==='deck'&&s.localProgress.deck.planks),'повернення списком');
    await stageBack.focus();await p.keyboard.press('Enter');
    A(await entry.evaluate(e=>e===document.activeElement),'після виходу зі сцени фокус повертається до входу');
    await p.evaluate(()=>{s.f.zinovii=1});
    await p.keyboard.press('Enter');
    A(await p.locator('#main h2').innerText()==='Палуба «Мартина»','назва доступна після знайомства');
    await p.close();
  }

  // Наповнена палуба: доступні центри, видимі результати та збереження.
  for(const width of [390,1280]){
    const p=await page(width,900);
    if(width===390)await p.emulateMedia({reducedMotion:'reduce'});
    await p.evaluate(()=>{
      Math.random=()=>.99;
      s.tab='shore';s.tabs.shore=1;
      Object.assign(s.f,{looked:1,wreck:1,deckSeen:1,hook:1,hookPlan:1,rod:1,rodUp:1,crab1:1,tideSeen:1,boat:1});
      s.b.hearth=1;s.tideEpoch=Date.now()-620000;s.lastNov=s.play;
      s.c.scrap=12;s.localProgress.deck={visited:1,planks:1};
      s.ship={until:Date.now()+180000,offers:[],done:[]};
      s.hookWater.pending={id:1,kind:'plank',reward:{wood:4}};
      giveI('rake');s.rakeSand.lastId=2;s.rakeSand.dry={id:2,kind:'dry',reward:{wood:2}};
      s.rakeSand.wet={id:1,kind:'wet',reward:{scrap:2}};
      s.bts=Object.fromEntries(CH.flatMap(ch=>ch.beats.map(beat=>[beat[0],1])));
      s.chs=CH.map(ch=>ch.id);s.tutSeen.tide=1;s.f.fishBiteSeen=1;
      s.bdSeen=Object.fromEntries(BD.map(b=>[b.id,1]));s.rcSeen=Object.fromEntries(RC.map(rc=>[rc.id,1]));
      render();
    });
    const shore=p.locator('.scn.sh'),deck=p.locator('[data-scn="zone-deck"]');
    const entry=shore.locator('[data-a="zoneEnter"][data-i="deck"]');
    const checkPoints=scene=>scene.evaluate(e=>{
      // Після дії зі списку повертаємо в кадр усю сцену, нижче закріпленої панелі ресурсів.
      e.scrollIntoView({block:'center',inline:'nearest'});
      const buttons=[...e.querySelectorAll('button[data-a]')];
      return buttons.every(b=>{
        b.scrollIntoView({block:'nearest',inline:'center'});
        const r=b.getBoundingClientRect(),frame=e.getBoundingClientRect();
        return r.left>=frame.left&&r.right<=frame.right
          &&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      });
    });
    A(await checkPoints(shore),'палуба, когг, вудки, граблі, багор і мідії доступні на березі · '+width);
    await entry.click();
    const item=id=>deck.locator('[data-i="deck:'+id+'"]');
    const inList=id=>p.locator('#main [data-i="deck:'+id+'"]');
    // Рендер може замінити кнопку між запитом елемента та перевіркою фокусу.
    const hasFocus=loc=>loc.and(p.locator(':focus')).waitFor({state:'attached',timeout:3000}).then(()=>true,()=>false);
    const art=loc=>loc.locator('.obi').getAttribute('src');
    const back=deck.locator('[data-a="zoneBack"]');
    // #168: низькі двері камбуза видно вже на першому огляді палуби.
    A(await checkPoints(deck)&&await deck.locator('button[data-a]').count()===6,'п’ять об’єктів і вихід мають власні центри · '+width);
    A(await p.locator('#main').innerText().then(t=>!t.includes('Забрати')&&!t.includes('Мартин')&&!t.includes('трюм')),
      'до огляду приховані назва й дія підбору · '+width);
    const oldHatch=await art(item('hatch')),oldMount=await art(item('mount')),oldWinch=await art(item('winch'));
    await item('hatch').focus();await p.keyboard.press('Enter');
    A(oldHatch!==await art(item('hatch'))&&await item('hatch').evaluate(e=>e===document.activeElement)
      &&(await p.locator('#main').innerText()).includes('важка балка'),'балка, стан люка і фокус після огляду · '+width);
    await inList('mount').click();
    A(oldMount!==await art(item('mount')),'огляд зі списку змінює спрайт основи щогли · '+width);
    if(width===390){
      await item('winch').focus();await p.keyboard.press('Enter');
      A(await item('winchTaken').evaluate(e=>e===document.activeElement&&getComputedStyle(e).animationName==='none'),
        'фокус переходить до підбору у режимі зменшеного руху');
    }else{
      await inList('winch').focus();await p.keyboard.press('Enter');
      A(await inList('winchTaken').evaluate(e=>e===document.activeElement),'фокус переходить до підбору у списку');
    }
    A(!await item('winch').count()&&oldWinch!==await art(item('winchTaken'))&&await checkPoints(deck),'спрайт після огляду й незалежність точок · '+width);
    await p.reload();await deck.waitFor();
    A(await item('winchTaken').count()===1&&oldHatch!==await art(item('hatch')),'reload між оглядом і підбором · '+width);
    const pickup=width===390?item('winchTaken'):inList('winchTaken');
    const focusedBack=width===390?back:p.locator('#main [data-a="zoneBack"]');
    await pickup.focus();await p.keyboard.press('Enter');
    A(!await item('winchTaken').count()&&!await inList('winchTaken').count()&&await focusedBack.evaluate(e=>e===document.activeElement)
      &&(await p.locator('#main').innerText()).includes('порожніми отворами'),'механізм зникає, лишається основа й доступний фокус · '+width);
    A(await checkPoints(deck)&&await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'точки після підбору лишаються доступними · '+width);
    await p.reload();await deck.waitFor();
    await back.focus();await p.keyboard.press('Enter');
    A(await entry.evaluate(e=>e===document.activeElement)&&await shore.locator('[data-a="mussels"]').count()===1,
      'після reload і виходу берег знову доступний · '+width);
    await p.evaluate(()=>{s.tideEpoch=Date.now()-120000});
    await shore.and(p.locator('[data-tide="high"]')).waitFor();
    await entry.click();
    A(!await item('winchTaken').count()&&await p.evaluate(()=>s.localProgress.deck.winchTaken&&s.localProgress.deck.planks),
      'за повної води механізм не повертається, старий огляд лишається · '+width);
    await back.click();
    await p.evaluate(()=>{
      s.f.gullrack=1;s.shf='zinovii';act('shfgo','zinovii');
      while(s.dlg.length)act('dlgok');
      // Довідку про ліхтар (P4.7.2) при першому вході в трюм перевіряє окремий блок; тут — шлях до бою.
      s.tutSeen.xlight=1;
      s.floors.work=1;s.tabs.tower=1;s.tabs.work=1;s.r.wood=40;s.r.scrap=36;
      render();save();
    });
    const tab=id=>p.locator('#tabs [data-a="tab"][data-i="'+id+'"]');
    await tab('home').click();
    const topic=p.locator('#main [data-a="winchTalk"]');
    await topic.focus();await p.keyboard.press('Enter');
    A(await p.locator('#dlg').innerText().then(t=>t.includes('Механізм із палуби')),'тема доступна до кухні · '+width);
    await p.reload();
    await p.locator('#dlg [data-a="dlgok"]').click();
    await tab('tower').click();
    await p.locator('#main [data-a="tt"][data-i="work"]').click();
    const craft=p.locator('#main [data-a="craft"][data-i="winchRestore"]');
    A(await craft.innerText()==='Відновити лебідку','дія відновлення на верстаку · '+width);
    await craft.click();await craft.waitFor({state:'detached'});
    await tab('shore').click();await entry.click();
    const install=width===390?item('install'):inList('install');
    const pull=width===390?item('pull'):inList('pull');
    const detach=width===390?inList('detach'):item('detach');
    const hatch=width===390?item('openHatch'):inList('openHatch');
    const beam=deck.locator('[data-sk="deck-beam"]');
    const beamBefore=await beam.getAttribute('style');
    await install.focus();await p.keyboard.press('Enter');
    {// Діагностика (#228): яка з трьох умов не виконалась і що перекриває точку.
      const focused=await hasFocus(pull),
        points=await checkPoints(deck),rope=await deck.locator('[data-sk="deck-rope"]').count();
      const why=focused&&points&&rope===1?'':' ['+[focused?'':'фокус: '+await p.evaluate(()=>{const a=document.activeElement;return a?a.tagName+'.'+a.className+' '+(a.dataset.a||'')+':'+(a.dataset.i||''):'немає'}),
        points?'':'точки: '+await deck.evaluate(e=>[...e.querySelectorAll('button[data-a]')].map(b=>{b.scrollIntoView({block:'nearest',inline:'center'});const r=b.getBoundingClientRect(),f=e.getBoundingClientRect(),o=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
          return r.left>=f.left&&r.right<=f.right&&b.contains(o)?'':(b.dataset.i||b.dataset.a)+'→'+(o?o.tagName+'#'+o.id+'.'+String(o.className).slice(0,40):'null')+' '+[r.left,r.right,f.left,f.right].map(Math.round)}).filter(Boolean).join('; ')),
        rope===1?'':'линва: '+rope].filter(Boolean).join(' | ')+']';
      A(focused&&points&&rope===1,'фокус, натягнута линва та точки після монтажу · '+width+why)}
    await p.reload();await deck.waitFor();
    A(await deck.locator('[data-sk="deck-rope"]').count()===1&&await p.evaluate(()=>s.portableWinch.mountedAt==='deck:mount'),
      'монтаж збережено після reload · '+width);
    await detach.click();await install.waitFor();
    A(!await deck.locator('[data-sk="deck-rope"]').count(),'демонтаж прибирає линву · '+width);
    await install.click();
    await pull.focus();await p.keyboard.press('Enter');
    A(await hasFocus(hatch)&&await beam.getAttribute('style')!==beamBefore,
      'балка змінила місце, фокус на огляді · '+width);
    A(await beam.evaluate(e=>getComputedStyle(e).animationName)===(width===390?'none':'deck-haul'),
      'підтягування поважає режим зменшеного руху · '+width);
    A(await p.evaluate(()=>{
      const d=JSON.parse(localStorage.getItem(KEY));
      return d.localProgress.deck.beamMoved&&d.portableWinch.restored&&!d.portableWinch.mountedAt&&!d.f.rats;
    }),'кінцевий стан записаний ще під час анімації · '+width);
    await p.reload();await deck.waitFor();
    A(!await pull.count()&&!await install.count()&&!await deck.locator('[data-sk="deck-rope"]').count()
      &&await beam.evaluate(e=>getComputedStyle(e).animationName==='none')&&await checkPoints(deck)
      &&await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'reload зберігає балку й доступність сцени · '+width);
    A(await p.locator('#main').innerText().then(t=>t.includes('люк і досі зачинений')),'люк лишається зачиненим · '+width);
    const hold=p.locator('[data-scn="zone-hold"]');
    const descend=scope=>scope.locator('[data-a="zoneEnter"][data-i="hold"]');
    const currentList=p.locator('#main');
    const mouth=width===390?item('dark'):inList('dark');
    A(await hatch.count()===1&&!await descend(deck).count(),'зсунута балка ще не відкрила трюм · '+width);
    await hatch.focus();await p.keyboard.press('Enter');
    A(await hasFocus(mouth)&&!await descend(deck).count()
      &&await currentList.innerText().then(t=>!t.includes('пацюк')),'люк відкриває темряву й переводить фокус · '+width);
    await p.reload();await deck.waitFor();
    A(await mouth.count()===1&&!await hold.count(),'відкритий темний люк переживає reload · '+width);

    if(width===390){
      await p.evaluate(()=>{s.r.oil=0;s.r.fish=6;s.f.barrel=1;render()});
      await tab('home').click();
      const oil=currentList.locator('[data-a="holdOil"]');
      for(let i=0;i<6;i++)await oil.click();
      A(!await oil.count()&&await p.evaluate(()=>s.r.oil===6&&s.r.fish===0&&!s.tabs.kitchen),'з нуля до каганця через Зиновія, без кухні');
      await tab('tower').click();
      await currentList.locator('[data-a="tt"][data-i="work"]').click();
      await currentList.locator('[data-a="craft"][data-i="lamp"]').click();
      await tab('shore').click();await entry.click();
      A(await p.evaluate(()=>has('lamp')&&s.eq.light==='lamp'&&s.r.oil===0),'каганець екіпірований у штатний слот, без запасу пального');
    }else{
      await p.evaluate(()=>{giveI('storm');s.eq.light='';render();save()});
      const equip=currentList.locator('[data-a="equip"][data-i="storm"]');
      await equip.focus();await p.keyboard.press('Enter');
      A(await descend(currentList).evaluate(e=>e===document.activeElement)&&await p.evaluate(()=>!has('lamp')),
        'наявний штормовий ліхтар, фокус на вході після екіпірування');
    }
    const down=width===390?descend(deck):descend(currentList);
    await down.focus();await p.keyboard.press('Enter');
    A(await hold.getAttribute('data-light')===(width===390?'lamp':'storm')&&await checkPoints(hold)
      &&await hold.evaluate(e=>e.getBoundingClientRect().width<=innerWidth),
      'джерело світла й незалежність точок трюму · '+width);
    const lightSprite=hold.locator(width===390?'[data-sk="ltf"]':'[data-sk="ltw"]');
    A(await lightSprite.evaluate(e=>e.complete&&e.naturalWidth>0&&(innerWidth>390||getComputedStyle(e).animationName==='none')),
      'різні шари світла й зменшений рух · '+width);
    const fight=hold.locator('[data-i="hold:rats"]');
    const up=(width===390?hold:currentList).locator('[data-a="zoneBack"][data-i="hold"]');
    A(await hasFocus(up)&&await fight.count()===1&&await p.evaluate(()=>!s.cb),
      'фокус на виході та добровільний вступ у бій · '+width);
    await p.keyboard.press('Enter');
    A(await hasFocus(down),'фокус на люку після повернення на палубу · '+width);
    await p.keyboard.press('Enter');
    await p.reload();await hold.waitFor();
    A(await fight.count()===1,'reload трюму не запускає бій · '+width);
    await fight.focus();await p.keyboard.press('Enter');
    A(await p.evaluate(()=>s.cb?.win==='S:rats'&&localCurrent()==='hold'),'бій починається з інтерактивної точки · '+width);
    await p.evaluate(()=>{s.cb.intro=0;act('c_mv','-1,0');render()});
    await p.locator('[data-a="c_flee"]').click();
    await deck.waitFor();
    A(await p.evaluate(()=>!s.f.rats&&!s.odd.logpage),'відступ без здобичі · '+width);
    await down.click();await fight.click();
    await p.evaluate(()=>{for(const enemy of s.cb.u)enemy.hp=0;win();render()});
    const confirmVictory=p.locator('#dlg .dlgbg:not(.fo) [data-a="dlgok"]');
    for(let n=0;n<5&&await confirmVictory.count();n++)await confirmVictory.click();
    const barrels=hold.locator('[data-i="hold:barrels"]');
    A(!await fight.count()&&await barrels.count()===1&&await checkPoints(hold)
      &&await p.evaluate(()=>s.f.rats&&s.odd.logpage&&document.documentElement.scrollWidth<=innerWidth),
      'після перемоги доступний очищений трюм та судновий журнал · '+width);
    const door=hold.locator('[data-i="hold:navDoor"]');
    const marks=hold.locator('[data-i="hold:navMarks"]');
    const rings=hold.locator('[data-i^="hold:ring"]');
    A(await door.count()===1&&!await rings.count()&&!await currentList.innerText().then(t=>/секстант|штурманський відсік/i.test(t)),
      'після бою видно лише двері · '+width);
    await door.focus();await p.keyboard.press('Enter');
    if(width===390)A(!await marks.count(),'каганець показує двері, але не підсвічує мітки');
    await p.evaluate(()=>{s.tabs.journal=1;render();save()});
    const logHint=async()=>{
      await tab('journal').click();
      await currentList.locator('[data-a="jg"][data-i="know"]').click();
      await currentList.locator('[data-a="jt"][data-i="documents"]').click();
      await currentList.locator('[data-a="artOpen"][data-i="logpage"]').click();
      const flip=currentList.locator('[data-a="navLog"]');
      await flip.focus();await p.keyboard.press('Enter');
      A(await currentList.locator('.nav-reverse').evaluate(e=>e===document.activeElement&&e.textContent.includes('те, що тримає судно')),
        'зворот доступний у прочитаному журналі з клавіатури · '+width);
    };
    const talkHint=async()=>{
      await tab('home').click();
      await currentList.locator('[data-a="navTalk"]').click();
      A(await p.locator('#dlg').innerText().then(t=>t.includes('Зірк')||t.includes('зіркою')),
        'Зиновій пояснює позначки · '+width);
      await p.locator('#dlg .dlgbg:not(.fo) [data-a="dlgok"]').click();
    };
    if(width===390){await logHint();await talkHint()}else{await talkHint();await logHint()}
    await p.evaluate(()=>{if(!has('storm'))giveI('storm');act('equip','storm');render()});
    await tab('shore').click();await entry.click();await down.click();
    await marks.focus();await p.keyboard.press('Enter');
    const ring1=rings.first();
    A(await ring1.evaluate(e=>e===document.activeElement)&&await rings.count()===3&&await checkPoints(hold),
      'риска, три кільця й доступні сценічні точки · '+width);
    const lock=hold.locator('[data-i="hold:navTry"]');
    await lock.click();
    A(await currentList.locator('[role="status"]').innerText().then(t=>t.includes('Кільця лишилися')),
      'хибна відповідь дає підказку без скидання · '+width);
    const beforeRing=await art(ring1);
    await ring1.focus();await p.keyboard.press('Enter');
    A(await ring1.getAttribute('aria-label')==='Кільце 1: Зірка'&&beforeRing!==await art(ring1)
      &&await ring1.evaluate(e=>e===document.activeElement&&(innerWidth>390||getComputedStyle(e).animationName==='none')),
      'поворот змінює піктограму й назву та лишає фокус · '+width);
    await p.reload();await hold.waitFor();
    A(await ring1.getAttribute('aria-label')==='Кільце 1: Зірка'&&!await currentList.locator('[role="status"]').count(),
      'позиція кільця зберігається після reload · '+width);
    const lockScope=width===390?currentList:hold;
    const ring=id=>lockScope.locator('[data-i="hold:'+id+'"]');
    await ring('ring1').click();await ring('ring1').click();await ring('ring2').click();
    await ring('ring3').click();await ring('ring3').click();
    const tryLock=ring('navTry'),goNav=lockScope.locator('[data-a="zoneEnter"][data-i="navigator"]');
    await tryLock.focus();await p.keyboard.press('Enter');
    A(await hasFocus(goNav)&&!await rings.count(),'відкрита засувка переводить фокус на вхід · '+width);
    // Фонове перемальовування між кроками переводить фокус зі входу на «назад» (чинна поведінка після входу), тож фокусуємо знову.
    await goNav.focus();await p.keyboard.press('Enter');
    const nav=p.locator('[data-scn="zone-navigator"]');
    const cache=nav.locator('[data-i="navigator:navCache"]');
    A(await checkPoints(nav)&&await nav.evaluate(e=>e.getBoundingClientRect().width<=innerWidth),
      'відсік цілком у кадрі, точки доступні · '+width);
    await cache.focus();await p.keyboard.press('Enter');
    A(await p.evaluate(()=>s.odd.navnote&&s.inv.sextant===1)&&!await cache.count(),'забрано секстант і документ · '+width);
    const reward=p.locator('#dlg .dlgbg:not(.fo) [data-a="dlgok"]');
    if(await reward.count())await reward.click();
    await p.reload();await nav.waitFor();
    A(!await cache.count()&&await p.evaluate(()=>s.odd.navnote&&s.inv.sextant===1),'нагорода одноразова після reload · '+width);
    await p.evaluate(()=>{act('unequip','light');render();save()});
    A(await deck.count()===1&&!await nav.count(),'втрата світла піднімає з відсіку на палубу · '+width);
    await p.close();
  }

  // Старий файл завантажується через штатний імпорт і зберігається повторно.
  {
    const p=await page(390,844);
    const url=new global.URL(URL);url.searchParams.set('debug','1');
    await p.goto(url.href);
    const debug=p.locator('#dbg');
    await debug.locator('summary').click();
    const legacy=await p.evaluate(()=>{
      const d=fresh();
      delete d.winchMigrationV;delete d.potTransfer;delete d.portableWinch;
      d.b={hearth:1,pot:2,winch:2};d.wk={pot:1,winch:2};d.pop=4;
      d.dmgB={winch:1};d.f={looked:1,people:1};d.tabs.chron=1;d.r.wood=100;d.r.scrap=40;d.ldOpen=1;
      d.bts=Object.fromEntries(CH.flatMap(ch=>ch.beats.map(beat=>[beat[0],1])));d.chs=CH.map(ch=>ch.id);
      return JSON.stringify(d);
    });
    const input=debug.locator('#dbgSave');
    await input.fill(legacy);
    await debug.locator('#dbgIn').click();
    const row=p.locator('#bd-pot');
    await row.waitFor();
    A(await row.innerText().then(t=>t.includes('рівень 6')&&t.includes('Перенесені рівні: 4')
      &&t.includes('Працівників зі старої лебідки: 2')&&t.includes('Перенесена частина пошкоджена')),
      'книга обліку показує перенесені рівні, бригаду й окремий ремонт');
    const spot=p.locator('#stage [data-a="bpop"][data-i="pot"]');
    await spot.click();
    const popup=p.locator('#popl .bpop');
    A(await popup.innerText().then(t=>t.includes('Перенесена частина пошкоджена')),'картка пастки показує успадкований ремонт');
    await popup.locator('[data-a="repairPotPart"][data-i="winch"]').click();
    A(!await popup.locator('[data-a="repairPotPart"]').count()&&await p.evaluate(()=>s.portableWinch.restored&&s.b.pot===6),
      'ремонт працює з мобільної картки');
    await popup.locator('.bpx').click();
    await debug.locator('summary').click();
    await debug.locator('#dbgOut').click();
    await Promise.all([p.waitForEvent('load'),debug.locator('#dbgIn').click()]);
    await row.waitFor();
    A(await p.evaluate(()=>s.b.pot===6&&s.wk.pot===3&&s.winchMigrationV===1&&!s.dmgB.pot&&s.portableWinch.restored)
      &&!await row.locator('[data-a="repairPotPart"]').count(),'експорт й імпорт не повторюють компенсацію чи поломку');
    await p.close();
  }

  // Сушарня: від останньої риболовлі до збирання партії після повернення.
  {
    const p = await page(390, 844);
    await p.evaluate(() => {
      s.tabs.shore = 1; s.tab = 'shore'; s.f.looked = 1;
      s.f.wreck = 1; s.f.hook = 1; s.f.rod = 1; s.f.crab1 = 1; s.floors.work = 1;
      giveI('oar');
      s.c.fish = 7; s.r.wood = 30; s.r.scrap = 10; s.r.fish = 7;
      s.f.fishBiteSeen = 1; Math.random = () => 0.99; s.tideEpoch = Date.now(); s.f.tideSeen = 1;
      s.lastNov = -60; s.dlg = []; render();
    });
    const rack = p.locator('.scn [data-k="dryrack"]');
    A(await rack.count() === 0 && await p.locator('#sec-dryrack').count() === 0, 'сушарня ще прихована');
    await p.click('.scn [data-a="fishing"]');
    await p.locator('#dlg h2', { hasText: 'Риба на вітрі' }).waitFor();
    await p.click('#dlg [data-a="dlgok"]');
    await rack.click();
    await p.locator('#dlg .k-tutorial h2', { hasText: 'Сушарня' }).waitFor();
    await p.click('#dlg [data-a="dlgok"]');
    A(await p.evaluate(() => s.f.dryRack && !s.shf && !BD.find(b => b.id === 'smoke').show0()),
      'сушарню збудовано, чайки й коптильня ще приховані');
    await rack.click();
    A(await p.evaluate(() => dryBusy() && s.r.fish === 4), 'партія риби на сушарні');

    await p.evaluate(() => {
      // Минув час поза грою. Відлік партії відновлюється через load() і produce().
      s.r.prov = capOf('prov');
      save();
      const stored = JSON.parse(localStorage.getItem(KEY));
      stored.ts -= 65_000;
      localStorage.setItem(KEY, JSON.stringify(stored));
    });
    await p.reload();
    await p.waitForFunction(() => dryReady() && s.shf === 'gullrack');
    const position = await p.locator('.scn [data-k="shf:gullrack"]').evaluate(e => {
      const bird = e.getBoundingClientRect();
      const rack = e.closest('.scn').querySelector('[data-k="dryrack"]').getBoundingClientRect();
      return (bird.left + bird.right) / 2 > rack.left && bird.bottom <= rack.top;
    });
    A(position, 'чайки над сушарнею, кнопки не перекриваються');
    A(await p.locator('#sec-dryrack [data-a="drytake"]').isDisabled(), 'готова партія чекає місця після завантаження');
    await p.evaluate(() => { s.r.prov--; render(); });
    await rack.click();
    A(await p.evaluate(() => !dryBusy() && s.r.prov === capOf('prov') && s.f.dryMade), 'провізію зібрано один раз');
    A(await p.evaluate(() => document.documentElement.scrollWidth <= 390), 'сушарня без горизонтальної прокрутки сторінки');
    await p.locator('.scn [data-k="shf:gullrack"]').click({ timeout: 5000 });
    A(await p.evaluate(() => s.cb?.enc === 'gullrack'), 'натискання на чайок починає бій');
    await p.close();
  }

  // Збереження до сушарні: старий бій, креслення й граблі доступні після load().
  {
    const p = await page(390, 844);
    await p.evaluate(() => {
      s.tabs.shore = 1; s.tab = 'shore'; s.f.looked = 1;
      s.f.wreck = 1; s.f.rod = 1; s.f.crab1 = 1; s.floors.work = 1;
      giveI('oar'); giveI('rake');
      s.bdSeen.smoke = 1; s.r.fish = 8; s.shf = 'gullrack';
      save();
    });
    await p.reload();
    A(await p.evaluate(() => BD.find(b => b.id === 'smoke').show() && SHF.gullrack.ok() && s.tutSeen.rake),
      'коптильня, чайки й урок граблів у старому збереженні');
    A((await p.locator('.scn [data-k="shf:gullrack"]').getAttribute('data-tip')).includes('над уловом на березі'),
      'пояснення старого бою відповідає стану берега');
    await p.evaluate(() => {
      s.done['chaika.hold.down'] = 1;
      delete s.rel;
      save();
    });
    await p.reload();
    A(await p.evaluate(() => has('r_oar1') && s.rel.r_oar1), 'реліквію завершеного бою відновлено');
    await p.close();
  }

  // Речі з «Мартина» можна обговорити до завершення набору.
  {
    const p = await page(390, 844);
    await p.evaluate(() => {
      s.tabs.tower = 1;
      s.tab = 'tower';
      s.b.hearth = 1;
      s.odd.mbell = 1;
      s.f.zinovii = 1;
      render();
    });
    const shelf = p.locator('.scn [data-i="cl:shelf"]');
    await shelf.click();
    const talk = p.locator('.bpop [data-a="martinLadle"]');
    A(await talk.count() === 0, 'на полиці є лише вже відомі речі');
    await p.evaluate(() => { s.odd.mladle = 1; render(); });
    await p.click('.shelf-slot[data-i="mladle"]');
    await talk.click();
    A((await p.locator('#dlg h2').innerText()) === 'Рибка на держаку', 'Зиновій упізнав черпак');
    A(await p.evaluate(() => s.odd.mladle && !s.f.martinSet), 'розмова зберігає знахідку й не завершує набір');
    await p.click('#dlg [data-a="dlgok"]');
    await p.reload();
    await shelf.click();
    await p.click('.shelf-slot[data-i="mladle"]');
    A(await talk.count() === 0, 'розмова не повторюється після завантаження');
    await p.close();
  }

  // Судновий журнал після пацюків. Полиця дає повернутися до розмови.
  for (const fromShelf of [false, true]) {
    const p = await page(390, 844);
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await p.evaluate(() => {
      s.tabs.tower = 1; s.tab = 'tower'; s.b.hearth = 1;
      s.odd.mbell = 1; s.f.zinovii = 1;
      render();
    });
    const shelf = p.locator('.scn [data-i="cl:shelf"]');
    await shelf.click();
    const talk = p.locator('.bpop [data-a="martinLog"]');
    A(await talk.count() === 0, 'сторінку ще не знайдено');
    await p.click('.bpop .bpx');
    const ratsAt = await p.evaluate(() => { shfWin('rats'); render(); return s.ratsT; });
    A((await p.locator('#dlg h2').innerText()).includes('Сторінка суднового журналу'), 'сторінка випадає після пацюків');
    if (fromShelf) {
      await p.click('#dlg [data-a="dlgok"]');
      await p.reload();
      await shelf.click();
      await p.click('.bpop [data-a="shelfMode"][data-i="docs"]');
      await p.click('.shelf-slot[data-i="logpage"]');
      await talk.click();
    } else {
      await p.click('#dlg [data-a="martinLog"]');
    }
    A((await p.locator('#dlg h2').innerText()) === 'На полях журналу', 'Зиновій читає знайдену сторінку');
    A(await p.evaluate(ratsAt => s.odd.logpage && s.f.martinLogStory && !s.f.tracks && s.ratsT === ratsAt, ratsAt),
      'розмова зберігає сторінку й час появи слідів');
    await p.click('#dlg [data-a="dlgok"]');
    await p.reload();
    await shelf.click();
    await p.click('.bpop [data-a="shelfMode"][data-i="docs"]');
    await p.click('.shelf-slot[data-i="logpage"]');
    A(await talk.count() === 0, 'розмова не повторюється після завантаження');
    A(await p.evaluate(() => document.documentElement.scrollWidth <= 390), 'полиця вміщається на телефоні');
    await p.close();
  }

  // Колекція на полиці, прочитані тексти в журналі.
  {
    const p = await page(390, 844);
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await p.evaluate(() => {
      s.tabs.tower=1;s.tabs.journal=1;s.tab='tower';s.b.hearth=1;s.f.looked=1;
      s.odd=Object.fromEntries(['gull','spiral','pearl','ear','compass','holecoin','mbell','mladle',
        'seaglass','amberbit','oldhook','woodhorse','letter1'].map(id=>[id,1]));
      render();
    });
    const shelf=p.locator('.scn [data-i="cl:shelf"]');
    const stageArt=await shelf.locator('img.obi').getAttribute('src');
    await shelf.click();
    const panel=p.getByRole('dialog',{name:'Полиця хранителя'});
    const item=id=>panel.locator(`.shelf-slot[data-i="${id}"]`);
    const back=panel.getByRole('button',{name:'До полиці'});
    A(await panel.locator('.shelf-slot').count()===12,'усі речі, зокрема після восьмої, доступні; документ — в архіві');
    A(await item('seaglass').locator('img').getAttribute('src')!==await item('amberbit').locator('img').getAttribute('src'),
      'морське скло й бурштин мають власні піктограми');
    await item('woodhorse').click();
    A(await panel.getByRole('heading',{name:'Дерев’яний коник'}).isVisible(),'окрема картка знайденого коника');
    A(!await panel.getByRole('button',{name:'Подарувати Петрикові'}).count()&&!await item('logpage').count(),
      'полиця не розкриває майбутню зустріч і невідомі предмети');
    await back.click();
    await panel.locator('[data-a="shelfMode"][data-i="docs"]').click();
    await item('letter1').click();
    A(!await panel.getByText('Мамо, ми зимуємо',{exact:false}).count(),'непрочитаний лист не розкрито');
    await panel.getByRole('button',{name:'Прочитати',exact:true}).click();
    A(await panel.getByText('Мамо, ми зимуємо',{exact:false}).isVisible(),'лист читається з полиці');
    await panel.getByRole('button',{name:'Закрити'}).click();
    await p.click('#tabs [data-i="journal"]');
    A(!await p.locator('[data-a="jt"][data-i="odd"]').count()&&!await p.locator('.jhead').getByText('дивин',{exact:false}).count(),
      'журнал не дублює колекцію');
    await p.click('[data-a="jg"][data-i="know"]');
    await p.click('[data-a="jt"][data-i="documents"]');
    await p.click('#main [data-a="artOpen"][data-i="letter1"]');
    A(await p.locator('#main .art-detail').getByText('Мамо, ми зимуємо',{exact:false}).isVisible()&&!await p.locator('#main .art-detail .no').count(),
      'текст доступний в архіві журналу без номера записки Остапа');

    await p.evaluate(()=>{s.f.horpyna=1;render()});
    await p.click('#tabs [data-i="tower"]');
    await shelf.click();
    await panel.locator('[data-a="shelfMode"][data-i="items"]').click();
    await item('woodhorse').click();
    await panel.getByRole('button',{name:'Подарувати Петрикові'}).click();
    A(await p.locator('#dlg h2',{hasText:'Коник для Петрика'}).isVisible(),'передача дає реакцію Петрика');
    await p.click('#dlg [data-a="dlgok"]');
    A(await panel.getByText('Коник лишився в Петрика.',{exact:false}).isVisible()
      &&!await panel.getByRole('button',{name:'Подарувати Петрикові'}).count()
      &&stageArt!==await shelf.locator('img.obi').getAttribute('src'),'полиця замінює іграшку записом про її долю');
    await p.reload();
    await shelf.click();
    await item('woodhorse').click();
    A(await panel.getByText('Коник лишився в Петрика.',{exact:false}).isVisible(),'запис зберігся після завантаження');
    A(await p.evaluate(()=>document.documentElement.scrollWidth<=390),'полиця й картка не розширюють сторінку');
    await p.evaluate(()=>{
      s.tabs.shore=1;s.f.wreck=1;s.c.gather=50;s.lastNov=s.play;
      delete s.odd.seaglass;
      Math.random=()=>0;render();
    });
    await p.click('#tabs [data-i="shore"]');
    await p.click('.scn [data-sk="gather"]');
    await p.locator('#dlg h2',{hasText:'Морське скло'}).waitFor();
    A(await p.evaluate(()=>s.c.gather===51&&s.r.wood>=1&&JSON.parse(localStorage.getItem(KEY)).odd.seaglass),
      'ручний збір у сцені дає звичайний плавник і зберігає знахідку одразу');
    await p.close();
  }

  // Мобільна картка місця не заважає закрити сюжетний діалог.
  {
    const p = await page(390, 844);
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await p.evaluate(() => {
      s.tabs.map = 1; s.tab = 'map'; s.disc.village = 1; s.at = 'village';
      render();
    });
    await p.click('.scn [data-i="lc:tavern"]');
    await p.click('.bpop [data-i="village.tavern.talk"]');
    await p.click('#dlg [data-a="dlgok"]', { timeout: 5000 });
    A(await p.evaluate(() => !!s.met.levko && !s.dlg.length), 'діалог Левка закривається поверх мобільної картки');
    await p.close();
  }

  // 1. Усі вкладки на телефоні й на широкому екрані
  for (const [w, h] of [[390, 844], [1280, 900]]) {
    const p = await page(w, h);
    const tabs = await p.evaluate(() => {
      s.f.looked = 1; s.b.hearth = 3; s.floors.work = 1; s.floors.gallery = 1; s.floors.study = 1; s.floors.lantern = 1;
      s.f.wreck = 1; s.f.rod = 1; s.f.people = 1; s.pop = 3; s.b.house = 2; s.f.boat = 1;
      for (const k of RES) { s.seen[k] = 1; s.r[k] = 500; }
      for (const t of TABS) s.tabs[t[0]] = 1;
      s.dlg = []; render();
      return TABS.map(t => t[0]);
    });
    for (const t of tabs.concat(['work', 'kitchen', 'study'])) {
      await p.evaluate(t => { s.dlg = []; s.tabs[t] = 1; if (SUBT[t]) { s.tab = 'tower'; s.tt = t } else s.tab = t; render(); }, t);
      await p.waitForTimeout(150);
      const sw = await p.evaluate(() => document.documentElement.scrollWidth);
      A(sw <= w, `горизонтальна прокрутка на «${t}» при ${w}px: ${sw}`);
    }
    await p.close();
  }

  // 2. Берег: кліки не перезапускають анімації інших об'єктів
  {
    const p = await page(1100, 900);
    await p.evaluate(() => {
      window.dlg = () => {}; s.f.looked = 1; s.tabs = { home: 1, shore: 1 }; s.tab = 'shore'; s.f.wreck = 1; s.f.rod = 1; s.f.hook = 1; // стабільна сцена: нове відкриття багра має власну анімацію появи
      s.seen.wood = 1; s.seen.scrap = 1; s.seen.fish = 1; s.hsU = { gather: 1, rod: 1, wreck: 1 }; render();
    });
    await p.waitForTimeout(500);
    await p.evaluate(() => {
      window.__ws = new WeakSet(); window.__bad = 0;
      const scan = (count) => { for (const a of document.getElementById('stage').getAnimations({ subtree: true })) {
        if (__ws.has(a)) continue; __ws.add(a);
        const t = a.effect && a.effect.target, k = t && t.closest && t.closest('[data-k]');
        if (count && a.animationName && !(k && k.dataset.k === window.__clicked)) __bad++;
      } };
      scan(false); window.__scan = scan;
    });
    for (let i = 0; i < 12; i++) {
      const k = ['gather', 'wreck', 'rod'][i % 3];
      await p.evaluate(k => { window.__clicked = k; }, k);
      const el = await p.$(`.scn [data-k="${k}"]`);
      if (!el) { A(0, 'немає об’єкта ' + k); break; }
      const bb = await el.boundingBox();
      await p.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2);
      await p.waitForTimeout(120);
      await p.evaluate(() => { if (window.MG) mgEnd(0, 1); __scan(true); });
    }
    A(await p.evaluate(() => __bad) === 0, 'кліки на березі перезапускають чужі анімації');
    await p.close();
  }

  // Збір плавника: окрема анімація, відсутність стрибка від cooldown, спокій у кінці.
  {
    const p = await page(390, 844);
    await p.evaluate(() => { s.tabs.shore=1; s.tab='shore'; s.f.looked=1; s.dlg=[]; s.hsU={gather:1}; render(); });
    await p.locator('[data-sk="gather"]').click();
    A(await p.locator('[data-sk="gather"] .dlw').evaluate(e=>e.getAnimations().length>0), 'плавник не має анімації підбору');
    await p.waitForTimeout(300);
    A(await p.locator('[data-sk="gather"]').evaluate(e=>{const c=getComputedStyle(e,'::after');return c.display!=='none'&&Number(c.opacity)>0}), 'шкала відновлення плавника прихована');
    await p.waitForTimeout(1200);
    A(await p.locator('[data-sk="gather"] .dlw').evaluate(e=>getComputedStyle(e).transform==='none'), 'плавник не повернувся в початкову позицію');
    A(await p.locator('[data-sk="gather"]').evaluate(e=>Number(getComputedStyle(e,'::after').opacity)<.05), 'шкала не зникла після відновлення');
    await p.close();
  }
  // Смужки HP: під героєм і ворогом, у межах клітинки.
  {
    const p = await page(390, 844);
    await p.evaluate(() => {s.dlg=[]; s.tabs.hero=1; startFight('gullrack','S:gullrack'); render();});
    const bars=await p.evaluate(()=>[...document.querySelectorAll('.grid.ar .uhp')].map(e=>{const r=e.getBoundingClientRect(), b=e.parentElement.getBoundingClientRect();return {k:e.className,ok:r.top>=b.top+b.height*.65&&r.bottom<=b.bottom+1};}));
    A(bars.some(b=>b.k.includes('me'))&&bars.some(b=>b.k.includes('fo'))&&bars.every(b=>b.ok),'смужки HP не під бойовими юнітами');
    await p.close();
  }

  // 3. Незвичайне клювання: поплавець, відновлення, вихід і повернення, місткість.
  {
    const p = await page(390, 844);
    await p.evaluate(() => {
      s.f.looked=1;s.f.rod=1;s.f.tideSeen=1;s.f.crab1=1;s.tabs.shore=1;s.tab='shore';
      s.tideEpoch=Date.now();s.c.fish=4;s.r.fish=4;s.dlg=[];s.tutPending=[];
      Math.random=()=>0.2;render();
    });
    const rod=p.locator('.scn [data-k="rod"]');
    const marker=p.locator('.scn [data-k="sh:bite"]');
    const pop=p.locator('#popl .bpop');
    const list=p.locator('.shore-alist');
    const hasDiamond=e=>getComputedStyle(e,'::before').content==='""'&&getComputedStyle(e,'::before').transform!=='none';
    A(!await rod.locator('.bob').evaluate(hasDiamond),'звичайний поплавець без ромба');
    await rod.click();
    A(await p.evaluate(()=>s.r.fish===5&&s.c.fish===5&&s.bite?.kind==='fish'),'базовий улов і бонус після натискання на вудку');
    A(await marker.locator('.bob').evaluate(e=>getComputedStyle(e).animationName)==='fish-bob-tug','окрема анімація поплавця');
    await p.locator('#dlg .k-tutorial h2',{hasText:'Незвичайне клювання'}).waitFor();
    await p.click('#dlg [data-a="dlgok"]');
    await marker.click();
    const recast=pop.getByRole('button',{name:'Закинути знову'});
    A(await recast.isDisabled(),'штатне відновлення після клювання');
    await recast.click();
    A(await p.evaluate(()=>s.r.fish===6&&s.c.fish===6&&s.bite?.amount===2),'закидання зі сцени працює зі збереженим бонусом');
    await p.click('#tabs [data-i="home"]');
    await p.evaluate(() => {
      const stored=JSON.parse(localStorage.getItem(KEY));stored.ts-=600_000;
      localStorage.setItem(KEY,JSON.stringify(stored));
    });
    await p.reload();
    await p.click('#tabs [data-i="shore"]');
    A(await marker.isVisible()&&await p.evaluate(()=>s.bite?.amount===2),'сцена відновлює поплавець після повернення й reload');
    const bob=marker.locator('.bob');
    await p.waitForFunction(()=>document.querySelector('.rod-catch .bob')?.getAnimations().every(a=>a.playState!=='running'));
    A(await bob.evaluate(hasDiamond),'після анімації на поплавці видно ромб');
    await p.emulateMedia({reducedMotion:'reduce'});
    A(await bob.evaluate(e=>getComputedStyle(e).animationName)==='none'&&await bob.evaluate(hasDiamond),
      'у reduced motion ромб видно без анімації');
    await marker.click();
    A(await pop.getByRole('button',{name:'Витягнути улов'}).isVisible(),'після повернення улов доступний зі сцени');
    A(await p.evaluate(()=>document.documentElement.scrollWidth<=390),'картка клювання не розширює сторінку');
    await pop.getByRole('button',{name:'Закрити'}).click();

    await p.evaluate(()=>{s.r.fish=capOf('fish');render()});
    await list.locator('summary').click();
    const claim=list.getByRole('button',{name:'Витягнути улов'});
    A(await claim.isDisabled()&&await list.getByText('Улов може почекати.',{exact:false}).isVisible(),
      'повний кошик: список пояснює, що бонус може почекати');
    A(await p.evaluate(()=>document.documentElement.scrollWidth<=390),'список дій не розширює сторінку');
    await p.evaluate(()=>{s.r.fish-=2;refresh()});
    await claim.click();
    A(await p.evaluate(()=>!s.bite&&s.c.fish===6&&s.r.fish===capOf('fish')),'список дозволяє забрати бонус один раз');
    await p.evaluate(()=>{Math.random=()=>0.9;fishBiteOffer();render()});
    A(await list.getByRole('button',{name:'Відпустити'}).isVisible(),'список лишається відкритим після оновлення');
    await list.getByRole('button',{name:'Відпустити'}).click();
    A(await p.evaluate(()=>!s.bite&&!s.odd.medallion&&!s.dlg.length),'відмова без винагороди та повторного уроку');
    await p.close();
  }

  // Багор на воді: той самий вантаж у двох фазах, зі сцени й зі списку.
  {
    const p=await page(390,844);
    await p.evaluate(()=>{
      s.tabs.shore=1;s.tabs.tower=1;s.tab='shore';s.f.looked=1;s.f.hook=1;s.f.rod=1;s.f.crab1=1;s.f.tideSeen=1;s.f.wreck=1;
      s.dbgTide='high';s.c.gather=25;s.r.wood=50;s.r.scrap=20;s.dlg=[];s.lastAct=Date.now();
      s.tutPending=[];s.bdSeen=Object.fromEntries(BD.map(b=>[b.id,1]));
      s.rcSeen=Object.fromEntries(RC.filter(rc=>rc.id!=='hookUp').map(rc=>[rc.id,1]));
      Math.random=()=>0;render();
    });
    const gather=p.locator('.scn [data-sk="gather"]');
    const water=p.locator('.scn [data-a="hookWater"]');
    const pull=p.locator('.hook-pull');
    const list=p.locator('.shore-alist');
    for(let n=0;n<3;n++){
      await p.waitForFunction(()=>!onCd('gather'));
      await gather.click();
    }
    await water.waitFor();
    A(await p.evaluate(()=>s.hookWater.pending.kind==='plank'&&s.c.gather===28),'перший плавучий предмет після трьох справжніх зборів');
    const unobstructed=await water.evaluate(e=>{
      const r=e.getBoundingClientRect(), hit=document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2);
      return !!hit&&e.contains(hit);
    });
    A(unobstructed&&await p.evaluate(()=>document.documentElement.scrollWidth<=390),'предмет на високій воді доступний без горизонтальної прокрутки');
    await water.focus();await p.keyboard.press('Enter');
    A(await pull.locator('.hook-tool').evaluate(e=>getComputedStyle(e).animationName)==='hook-tool','окрема анімація підтягування з клавіатури');
    await p.click('#tabs [data-i="home"]');
    A(await p.evaluate(()=>!s.hookWater.pending&&s.hookWater.pulls===1&&JSON.parse(localStorage.getItem(KEY)).hookWater.pulls===1)
      &&!await pull.count(),'вихід під час анімації зберігає результат');
    await p.click('#tabs [data-i="shore"]');
    await p.evaluate(()=>{Math.random=()=>.3;s.hookWater.wait=0});
    await water.waitFor();
    await list.locator('summary').click();
    await list.locator('[data-a="hookWater"]').click();
    A(await p.evaluate(()=>s.hookWater.pulls===2&&!s.hookWater.pending),'список дій користується тим самим підтягуванням');
    await p.evaluate(()=>{s.hookWater.wait=0;s.dbgTide='low';render()});
    await water.waitFor();
    await water.evaluate(el=>el.scrollIntoView({block:'center'}));
    const lowHit=await water.evaluate(e=>{
      const r=e.getBoundingClientRect();
      return e.contains(document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2));
    });
    A(lowHit&&await p.locator('.scn [data-a="pool"]').count()===1,'на відпливі ящик і калюжі доступні окремо');
    A(await p.evaluate(()=>!rcVisible(RC.find(rc=>rc.id==='hookUp'))),'креслення приховано до спроби');
    await water.click();
    A(await pull.locator('.hook-tool').evaluate(e=>getComputedStyle(e).animationName)==='hook-bend'
      &&await pull.locator('.hook-grit').count()===1&&!await pull.locator('.hook-cargo').count(),
      'простий багор прогинається у піску, вантаж лишається на місці');
    await p.locator('#dlg h2',{hasText:'Жердина прогинається'}).waitFor();
    await p.click('#dlg [data-a="dlgok"]');
    await p.reload();
    await water.waitFor();
    A(await p.evaluate(()=>s.f.hookLimitSeen&&s.hookWater.pending.id===3&&!s.f.hookUp),'той самий ящик після завантаження');
    const ownedHook=p.locator('[role="toolbar"] [data-a="xlTool"][data-i="hook"]');
    const obsoleteHook=p.locator('.scn [data-sk="hook"]');
    A(await ownedHook.isVisible()&&await ownedHook.textContent()==='Багор'
      &&!await obsoleteHook.count(),'після завантаження простий багор є на панелі, а не на піску');
    const baseHookArt=await ownedHook.locator('img').getAttribute('src');
    await p.evaluate(()=>{
      s.floors.work=1;s.tabs.work=1;s.tab='tower';ttGo('work');
      s.lastAct=Date.now();s.lastNov=null;novPlanTick(false);render();save();
    });
    await p.locator('#dlg h2',{hasText:'Новий рецепт: Посилений багор'}).waitFor();
    await p.click('#dlg [data-a="dlggo"]');
    const plan=p.locator('.scn [data-k="wk:r:hookUp"]');
    await plan.click();
    await p.locator('.bpop [data-a="craft"][data-i="hookUp"]').click();
    await p.locator('#dlg h2',{hasText:'Посилений багор'}).waitFor();
    await p.click('#dlg [data-a="dlgok"]');
    await p.click('#tabs [data-i="shore"]');
    A(await ownedHook.isVisible()&&await ownedHook.textContent()==='Посилений багор'
      &&baseHookArt!==await ownedHook.locator('img').getAttribute('src')&&!await obsoleteHook.count(),
      'посилена версія має іншу назву й піктограму на панелі, не захаращуючи сцену');
    await p.emulateMedia({reducedMotion:'reduce'});
    await water.click();
    A(await pull.locator('.hook-tool').evaluate(e=>getComputedStyle(e).animationName)==='none'
      &&await p.evaluate(()=>s.hookWater.pulls===3&&!s.hookWater.pending),'статична реакція й завершення з reduced motion');
    A(await p.evaluate(()=>document.documentElement.scrollWidth<=390),'берег і майстерня вміщуються на телефоні');
    await p.close();
  }

  // Граблі: сухий і вологий пісок, хвилі, винагорода та доступність.
  {
    const p=await page(390,844);
    await p.evaluate(()=>{
      s.tabs.shore=1;s.tab='shore';s.f.looked=1;s.f.wreck=1;s.f.hook=1;s.f.rod=1;s.f.crab1=1;
      s.f.tideSeen=1;s.f.fordSeen=1;s.f.rats=1;s.f.horpyna=1;s.f.dryRack=1;s.f.boat=1;
      s.hookWater.pending={id:3,kind:'heavy',reward:{wood:4,scrap:3}};
      s.shf='tracks';s.r.fish=6;s.c.gather=25;s.tutPending=[];s.dlg=[];s.lastAct=Date.now();
      s.dbgTide='high';s.bdSeen=Object.fromEntries(BD.map(b=>[b.id,1]));
      Math.random=()=>0;giveI('rake');render();
    });
    const stage=p.locator('.scn.sh');
    const spot=stage.locator('[data-a="rakeSand"]');
    const list=p.locator('.shore-alist');
    const sweep=stage.locator('.rake-sweep');
    const unobstructed=async()=>{
      await spot.scrollIntoViewIfNeeded();
      return spot.evaluate(e=>{
        const r=e.getBoundingClientRect(),hit=document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2);
        const overlaps=[...e.closest('.scn').querySelectorAll('button[data-a]')].some(b=>{
          if(b===e)return false;
          const q=b.getBoundingClientRect();
          return Math.min(r.right,q.right)-Math.max(r.left,q.left)>1&&Math.min(r.bottom,q.bottom)-Math.max(r.top,q.top)>1;
        });
        return e.contains(hit)&&!overlaps&&document.documentElement.scrollWidth<=390;
      });
    };
    A(!await spot.count(),'без трьох ручних дій ділянка не показується');
    await stage.locator('[data-a="gather"]').click();
    await stage.locator('[data-a="scrapw"]').click();
    await stage.locator('[data-a="fishing"]').click();
    await spot.waitFor();
    await p.evaluate(()=>{s.shf='rats';render()});
    A(!await stage.locator('[data-k="shf:rats"]').count(),'стара берегова точка пацюків прихована');
    A(await spot.getAttribute('aria-label')==='Оглянути сухий пісок'&&await unobstructed(),'суха ділянка на високій воді має власну зону');
    await spot.focus();await p.keyboard.press('Enter');
    A(await sweep.locator('.rake-tool').evaluate(e=>getComputedStyle(e).animationName)==='rake-tool'
      &&await sweep.locator('.rake-reward').evaluate(e=>getComputedStyle(e).animationName)==='rake-reward','рух граблів і поява металу зі сцени клавіатурою');
    await p.click('#tabs [data-i="home"]');
    A(!await sweep.count()&&await p.evaluate(()=>JSON.parse(localStorage.getItem(KEY)).rakeSand.searched===1),'вихід під час анімації зберігає нагороду');

    await p.click('#tabs [data-i="shore"]');
    await p.evaluate(()=>{s.dbgTide='low';s.rakeSand.wait=0});
    await spot.waitFor();
    A(await spot.getAttribute('aria-label')==='Оглянути вологий пісок'&&await unobstructed(),'волога ділянка окремо від рун, броду, багра, калюж, сушарні й бою');
    const record=await p.evaluate(()=>JSON.stringify(s.rakeSand.wet));
    await list.locator('summary').click();
    const listSpot=list.locator('[data-a="rakeSand"]');
    A(await listSpot.isVisible(),'та сама волога ділянка є в списку');
    await p.evaluate(()=>{s.dbgTide='high';save()});
    await spot.waitFor({state:'detached'});
    A(!await listSpot.count(),'приплив прибирає дію і зі списку');
    await p.reload();
    A(await p.evaluate(saved=>JSON.stringify(s.rakeSand.wet)===saved,record)&&!await spot.count(),'волога ділянка чекає після reload');
    await p.evaluate(()=>{s.dbgTide='low';});
    await spot.waitFor();
    await p.emulateMedia({reducedMotion:'reduce'});
    if(!await list.evaluate(el=>el.open))await list.locator('summary').click();
    await listSpot.click();
    A(await sweep.locator('.rake-reward').evaluate(e=>getComputedStyle(e).animationName==='none'&&getComputedStyle(e).opacity==='1'),
      'у reduced motion дію зі списку видно статично');
    A(await p.evaluate(()=>s.rakeSand.searched===2&&s.hookWater.pending?.kind==='heavy'&&document.documentElement.scrollWidth<=390),
      'пошук не забирає вантаж багра та не розширює сторінку');
    await p.close();
  }

  // Обидві ділянки, рух вантажу та решта берегових точок на 390 px.
  {
    const p=await page(390,844);
    await p.evaluate(()=>{
      Math.random=()=>.99;
      s.tab='shore';s.tabs.shore=1;
      Object.assign(s.f,{looked:1,tideSeen:1,crab1:1,rod:1,rodUp:1,fordSeen:1,wreck:1,hook:1,rats:1,dryRack:1,boat:1,deckSeen:1});
      s.b.hearth=1;s.c.gather=24;s.r.wood=25;s.r.fish=5;
      s.ship={until:Date.now()+180000,offers:[],done:[]};
      giveI('rake');
      Object.assign(s.rakeSand,{lastId:5,searched:3,actions:3,dry:{id:5,kind:'dry',reward:{wood:3}},
        wet:{id:4,kind:'wet',odd:'seaglass',reward:{scrap:2}},wetDeferred:true});
      s.hookWater.pending={id:1,kind:'plank',reward:{wood:4}};
      s.shf='tracks';s.shfCyc=null;
      s.bts=Object.fromEntries(CH.flatMap(ch=>ch.beats.map(beat=>[beat[0],1])));s.chs=CH.map(ch=>ch.id);s.tabs.chron=1;
      s.bdSeen=Object.fromEntries(BD.map(b=>[b.id,1]));s.rcSeen=Object.fromEntries(RC.map(rc=>[rc.id,1]));
      s.dlg=[];s.tutPending=[];s.lastNov=s.play;s.lastAct=Date.now();s.tutSeen.tide=1;
      window.setSea=t=>{s.tideEpoch=Date.now()-t*1000};setSea(120);
      render();
    });
    const stage=p.locator('.scn.sh'),hook=stage.locator('[data-a="hookWater"]'),entry=stage.locator('[data-a="zoneEnter"][data-i="deck"]');
    const dry=stage.locator('[data-k="sand:5"]'),wet=stage.locator('[data-k="sand:4"]');
    const list=p.locator('.shore-alist');
    await list.locator('summary').click();
    const changes=[];
    for(const [phase,time] of [['high',120],['ebb',580],['low',620],['flood',880]]){
      await p.evaluate(t=>setSea(t),time);
      await stage.and(p.locator(`[data-tide="${phase}"]`)).waitFor();
      await hook.evaluate(e=>Promise.all(e.getAnimations().filter(a=>a.transitionProperty==='top').map(a=>a.finished.catch(()=>{}))));
      const layout=await stage.evaluate(e=>{
        const all=[...e.querySelectorAll('button[data-a]')],focusedX=e.parentElement.scrollLeft;
        const ok=all.every(b=>{
          b.scrollIntoView({block:'nearest',inline:'center'});
          const r=b.getBoundingClientRect(),ownsCenter=b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
          if(!['rakeSand','hookWater','mussels','zoneEnter'].includes(b.dataset.a))return ownsCenter;
          return ownsCenter&&all.every(other=>{
            if(other===b)return true;
            const q=other.getBoundingClientRect();
            return Math.min(r.right,q.right)-Math.max(r.left,q.left)<=1||Math.min(r.bottom,q.bottom)-Math.max(r.top,q.top)<=1;
          });
        });
        e.parentElement.scrollLeft=focusedX;
        return ok;
      });
      A(layout&&await entry.count()===1&&await dry.count()===1&&await wet.count()===Number(phase==='low'),'окремі зони дій усіма фазами · '+phase);
      changes.push(await hook.evaluate(e=>[parseFloat(e.style.top),e.querySelector('.obi').src,e.dataset.i]));
      if(phase==='high')await hook.evaluate(e=>{window.firstHook=e;e.focus({preventScroll:true})});
      if(phase==='low'){
        A(await hook.evaluate(e=>e===firstHook&&e===document.activeElement&&getComputedStyle(e.querySelector('.obi')).animationName==='none'),
          'той самий сфокусований вантаж уже не гойдається на відпливі');
        A(await stage.locator('button[data-a="mussels"],button[data-a="pool"],button[data-a="rune"],button[data-a="fishing"],button[data-a="shfgo"],button[data-k="sh:ford"]').count()>=7,
          'мідії, калюжі, руни, дві вудки, сюжет і брід лишаються у сцені');
      }
    }
    await p.evaluate(()=>{setSea(620);s.f.crab1=1;render()});
    await stage.locator('[data-k="tz:pools"]').waitFor();
    A(await stage.locator('[data-a="pool"]').evaluate(e=>{
      e.scrollIntoView({block:'nearest',inline:'center'});
      const r=e.getBoundingClientRect(),crab=e.parentElement.querySelector('[data-k="tz:pools"]').getBoundingClientRect();
      // P4.8.5: краби — точка території; головне — окремі, неперекриті точки.
      return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))&&(r.bottom<=crab.top||crab.bottom<=r.top||r.right<=crab.left||crab.right<=r.left);
    }),'калюжа та краби мають окремі точки на відпливі');
    A(await stage.evaluate(e=>{
      s.f.horpyna=1;s.f.reunion=1;s.ship={until:Date.now()+180000,offers:[],done:[]};
      return ['tracks','seal','sealgift','myronvisit'].every(id=>{
        s.f.seal=id==='sealgift';s.sealCyc=-1;s.shf=id;s.shfCyc=SHF[id].lowWater?0:null;
        render();
        if(!e.querySelector('[data-k="shf:'+id+'"]'))return false;
        return [...e.querySelectorAll('button[data-a]')].every(b=>{
          b.scrollIntoView({block:'nearest',inline:'center'});
          const r=b.getBoundingClientRect();
          return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        });
      });
    }),'сліди, тюлень і Мирон мають власні точки поруч із рештою дій');
    A(changes.every(v=>v[2]==='1')&&changes[0][0]>changes[1][0]&&changes[1][0]>changes[2][0]&&changes[3][0]>changes[2][0]
      &&changes[0][1]!==changes[2][1],'той самий ID рухається і змінює спрайт за водою');
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.evaluate(()=>setSea(620));await wet.waitFor();
    await entry.scrollIntoViewIfNeeded();await entry.click();
    const deck=p.locator('#stage [data-scn="zone-deck"]');
    const back=deck.locator('[data-a="zoneBack"]');
    await deck.waitFor();
    A(await back.evaluate(e=>e===document.activeElement)&&await stage.count()===0,'палуба приймає фокус і ховає берегові дії');
    const planks=deck.locator('[data-a="zoneAct"][data-i="deck:planks"]');
    await planks.focus();await p.keyboard.press('Enter');
    await p.evaluate(()=>{setSea(120);save()});
    await p.reload();await deck.waitFor();
    A(await p.evaluate(()=>s.localProgress.deck.planks&&s.rakeSand.dry?.id===5&&s.rakeSand.wet?.id===4&&s.hookWater.pending?.id===1),
      'reload на палубі лишає огляд і незавершені берегові об’єкти');
    await back.focus();await p.keyboard.press('Enter');await entry.waitFor();
    A(await entry.evaluate(e=>e===document.activeElement)&&!await wet.count()&&!await stage.locator('[data-a="mussels"]').count()
      &&await hook.count()===1,'вихід повертає фокус і враховує теперішній приплив');
    await p.evaluate(()=>{s.tideEpoch=Date.now()-620000});await wet.waitFor();
    A(await stage.locator('[data-a="mussels"]').count()===1&&await stage.locator('[data-a="fishing"]').count()===2,
      'на відпливі мідії та обидві вудки доступні після повернення');
    if(!await list.evaluate(e=>e.open))await list.locator('summary').click();
    await dry.focus();await p.keyboard.press('Enter');
    const wood=stage.locator('[data-sk="sand-sweep:5"] .rake-reward');
    A(await wood.evaluate(e=>e.getAttribute('src')===icoURL('wood')&&getComputedStyle(e).animationName==='none')
      &&await wet.evaluate(e=>e===document.activeElement),'плавник має власний спрайт, фокус переходить до другої ділянки');
    // Знімок одразу після обробника кліку. Спрайт нагороди живе лише протягом ефекту.
    await p.evaluate(()=>{
      const capture=e=>{
        if(!e.target.closest('.shore-alist [data-a="rakeSand"][data-i="4"]'))return;
        document.removeEventListener('click',capture);
        const glass=document.querySelector('[data-sk="sand-sweep:4"] .rake-reward');
        window.wetRakeResult={
          sprite:glass?.getAttribute('src')===icoURL(ODI.seaglass),
          shelf:shelfItems().includes('seaglass')&&s.oddNew===1&&!s.dlg.length,
          focus:document.activeElement?.matches('.shore-alist > summary')
        };
      };
      document.addEventListener('click',capture);
    });
    await list.locator('[data-a="rakeSand"][data-i="4"]').click();
    const wetRakeResult=await p.evaluate(()=>window.wetRakeResult);
    A(wetRakeResult?.sprite&&wetRakeResult.shelf&&wetRakeResult.focus,
      'знахідка зі списку потрапляє на полицю, зберігає фокус і власний спрайт '+JSON.stringify(wetRakeResult));
    await p.evaluate(()=>render());
    A(await list.locator('summary:focus').waitFor({state:'attached',timeout:2500}).then(()=>true,()=>false),
      'фокус на заголовку списку переживає фоновий рендер після знахідки');
    A(await p.evaluate(()=>document.documentElement.scrollWidth<=390),'одночасні точки й список не розширюють сторінку');
    await p.close();
  }

  // Вудка з котушкою, обидва місця та шлях особливого улову до кухні.
  {
    const p=await page(390,844);
    await p.evaluate(()=>{
      Math.random=()=>.99; // Без випадкової берегової події в момент появи кіл.
      s.tabs.shore=1;s.tabs.tower=1;s.tab='shore';s.f.looked=1;s.f.rod=1;s.f.crab1=1;s.f.tideSeen=1;s.f.fishBiteSeen=1;
      s.f.fishBiteResolved=1;s.tutSeen.fishBite=1;s.f.wreck=1;s.f.hook=1;s.f.fordSeen=1;s.f.boat=1;s.f.dryRack=1;s.r.fish=8;
      s.dbgTide='low';s.c.fish=10;s.r.wood=70;s.r.scrap=30;s.lastAct=Date.now();s.dlg=[];s.tutPending=[];
      s.bdSeen=Object.fromEntries(BD.map(b=>[b.id,1]));
      s.rcSeen=Object.fromEntries(RC.filter(rc=>rc.id!=='rodUp').map(rc=>[rc.id,1]));
      s.hookWater.pending={id:3,kind:'heavy',reward:{wood:4,scrap:3}};
      giveI('rake');s.rakeSand.lastId=1;s.rakeSand.wet={id:1,kind:'wet',reward:{scrap:2}};
      render();
    });
    const stage=p.locator('.scn.sh');
    const ripple=stage.locator('[data-a="rodReach"]');
    const deep=stage.locator('[data-k="rod:deep"]');
    const coast=stage.locator('[data-k="rod"]');
    await ripple.waitFor();
    A(!await deep.count()&&!await p.evaluate(()=>rcVisible(RC.find(rc=>rc.id==='rodUp'))),'за мілиною видно лише кола, креслення ще приховане');
    const oldArt=await coast.locator('.obi').getAttribute('src');
    await ripple.click();
    await p.locator('#dlg h2',{hasText:'Кола за мілиною'}).waitFor();
    await p.click('#dlg [data-a="dlgok"]');
    await p.evaluate(()=>{
      s.floors.work=1;s.tabs.work=1;s.tab='tower';ttGo('work');
      s.lastAct=Date.now();s.lastNov=null;novPlanTick(false);render();
    });
    await p.locator('#dlg h2',{hasText:'Новий рецепт: Вудка з котушкою'}).waitFor();
    await p.click('#dlg [data-a="dlggo"]');
    await p.locator('#main [data-a="craft"][data-i="rodUp"]').click();
    await p.click('#dlg [data-a="dlgok"]');
    await p.click('#tabs [data-i="shore"]');
    A(await coast.locator('.obi').getAttribute('src')!==oldArt,'котушку видно на спрайті вудки');
    await deep.scrollIntoViewIfNeeded();
    A(await deep.evaluate(e=>{
      const r=e.getBoundingClientRect();
      return e.contains(document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2))
        &&![...e.closest('.scn').querySelectorAll('button[data-a]')].some(b=>{
          if(b===e)return false;
          const q=b.getBoundingClientRect();
          return Math.min(r.right,q.right)-Math.max(r.left,q.left)>1&&Math.min(r.bottom,q.bottom)-Math.max(r.top,q.top)>1;
        });
    }),'глибша вода має власну зону дії поруч з іншими об’єктами');
    await p.evaluate(()=>{s.fishSpecies.deep={casts:15,offered:false};Math.random=()=>.9});
    await deep.focus();await p.keyboard.press('Enter');
    const marker=p.locator('.scn [data-k="sh:bite"]');
    A(await p.evaluate(()=>s.bite?.place==='deep'&&s.bite.species==='cod'&&onCd('fishing')),'глибша вода з клавіатури, спільне відновлення');
    await p.reload();
    await p.emulateMedia({reducedMotion:'reduce'});
    A(await marker.locator('.bob').evaluate(e=>getComputedStyle(e).animationName)==='none','поплавець глибшої води в reduced motion');
    await marker.click();
    await p.click('#popl [data-a="bigfish"]');
    await p.waitForFunction(()=>!onCd('fishing'));
    await p.evaluate(()=>{s.fishSpecies.shore={casts:15,offered:false};Math.random=()=>.9});
    const list=p.locator('.shore-alist');
    if(!await list.evaluate(e=>e.open))await list.locator('summary').click();
    await list.getByRole('button',{name:'Прибережна вода',exact:true}).click();
    await list.locator('[data-a="bigfish"]').click();
    A(await p.evaluate(()=>has('flounder')&&has('cod')&&!s.belt.includes('flounder')&&!s.belt.includes('cod')),
      'обидва інгредієнти в торбі й поза поясом');
    await p.evaluate(()=>{
      s.f.zinovii=1;s.tabs.kitchen=1;s.tab='tower';ttGo('kitchen');s.r.wood=10;
      s.rcp={ash:1,soup:1};s.r.prov=capOf('prov')-2;render();
    });
    await p.click('#main [data-a="fishRecipe"][data-i="bakedflounder"]');
    await p.locator('#dlg h2',{hasText:'Запечена камбала'}).waitFor();
    await p.click('#dlg [data-a="dlgok"]');
    await p.click('#main [data-a="fishRecipe"][data-i="smokedcod"]');
    await p.locator('#dlg h2',{hasText:'Копчена тріска'}).waitFor();
    await p.click('#dlg [data-a="dlgok"]');
    await p.click('.scn [data-k="kt:pot"]');
    const cod=p.locator('#popl [data-a="cookp"][data-i="smokedcod"]');
    A(await cod.isDisabled(),'рецепт тріски чекає на місце в коморі');
    await p.evaluate(()=>{s.r.prov--;refresh()});
    await cod.click();
    await p.click('#popl [data-a="cookp"][data-i="bakedflounder"]');
    A(await p.evaluate(()=>!has('flounder')&&!has('cod')&&s.r.prov===capOf('prov')&&beltHas('bakedflounder')),'кухня готує обидва рецепти, готова камбала доступна на поясі');
    await p.evaluate(()=>{s.tabs.hero=1;s.h.bg='old';s.tab='hero';s.nv.bag=1;s.ht='gear';s.h.hp=2;render()});
    A(await p.locator('#main [data-a="beltRem"][data-i="bakedflounder"]').isVisible(),'готова камбала відображається на поясі');
    await p.click('#main [data-a="ht"][data-i="bag"]');
    await p.click('#main [data-a="use"][data-i="bakedflounder"]');
    A(await p.evaluate(()=>!has('bakedflounder')&&s.h.hp>=22&&document.documentElement.scrollWidth<=390),'торба, лікування та мобільна ширина');
    await p.close();
  }

  // Пояснення першого відпливу чекає берега, відлік — завершення уроку.
  {
    const p=await page(390,844);
    await p.evaluate(()=>{
      Math.random=()=>.99;
      s.f.looked=1;s.f.rod=1;s.c.fish=3;s.tabs.shore=1;s.tabs.chron=1;s.tab='home';
      s.tideEpoch=Date.now()-600_000;s.lastAct=Date.now();s.lastNov=null;s.dlg=[];s.tutPending=[];
      s.bts=Object.fromEntries(CH.flatMap(ch=>ch.beats.map(beat=>[beat[0],1])));s.chs=CH.map(ch=>ch.id);
      s.bdSeen=Object.fromEntries(BD.map(b=>[b.id,1]));s.rcSeen=Object.fromEntries(RC.map(rc=>[rc.id,1]));
      tideFirst();render();
    });
    A(!await p.evaluate(()=>s.f.tideSeen),'перше пояснення не відкривається на домашній вкладці');
    await p.click('#tabs [data-i="shore"]');
    await p.locator('#dlg h2',{hasText:/^Відплив$/}).waitFor();
    await p.evaluate(()=>{s.tideEpoch-=2*TIDE*1000;save()});
    await p.reload();
    A(await p.evaluate(()=>s.f.tideIntro&&tideLow()),'перше доступне вікно переживає reload до читання');
    await p.click('#dlg [data-a="dlgok"]');
    await p.locator('#dlg .k-tutorial h2',{hasText:'Приплив і відплив'}).waitFor();
    await p.click('#dlg [data-a="dlgok"]');
    await p.waitForFunction(()=>!s.f.tideIntro);
    A(await p.evaluate(()=>tideLow()&&tideLeft()>255&&tideCyc()===0),'на огляд берега є повне перше вікно після уроку');
    await p.close();
  }

  // Без дій гравця фаза оновлює берег, список і відкриті картки.
  {
    const p=await page(390,844);
    await p.evaluate(()=>{
      Math.random=()=>.99;
      window.setSea=seconds=>{s.tideEpoch=Date.now()-seconds*1000;s.lastAct=Date.now()};
      s.tab='shore';s.tabs.shore=1;s.tabs.map=1;
      Object.assign(s.f,{looked:1,tideSeen:1,fordSeen:1,wreck:1,crab1:1,rats:1,tracks:1,hook:1,rod:1,rodUp:1});
      s.r.wood=100;s.r.fish=10;s.bts=Object.fromEntries(CH.flatMap(ch=>ch.beats.map(beat=>[beat[0],1])));
      s.chs=CH.map(ch=>ch.id);s.lastNov=s.play;s.dlg=[];s.tutPending=[];
      s.bdSeen=Object.fromEntries(BD.map(b=>[b.id,1]));s.rcSeen=Object.fromEntries(RC.map(rc=>[rc.id,1]));
      s.hookWater.pending={id:3,kind:'heavy',reward:{wood:4,scrap:3}};
      giveI('rake');s.rakeSand.lastId=1;s.rakeSand.wet={id:1,kind:'wet',reward:{scrap:2}};
      s.bite={kind:'fish',place:'deep',amount:2};s.f.fishBiteSeen=1;s.tutSeen.fishBite=1;
      s.tutSeen.tide=1;setSea(120);render();
    });
    const stage=p.locator('.scn.sh'),list=p.locator('.shore-alist'),status=p.locator('.tide-status');
    const gather=stage.locator('[data-k="gather"]'),pool=stage.locator('[data-a="pool"]');
    const wet=stage.locator('[data-a="rakeSand"]'),rune=stage.locator('[data-k="rune:b"]');
    const ford=p.locator('#popl [role="dialog"][aria-label="Брід"]'),part=ford.locator('[data-a="ford"]');
    const tide=async(seconds,phase)=>{
      await p.evaluate(seconds=>setSea(seconds),seconds);
      await stage.and(p.locator(`[data-tide="${phase}"]`)).waitFor();
    };
    await list.locator('summary').click();
    await gather.evaluate(el=>{
      window.tideGather=el;setCd('gather',1);el.focus({preventScroll:true});
      window.tideLog=el.querySelector('.dlw');
      window.tideAnim=tideLog.animate([{opacity:1},{opacity:.9}],{duration:6000});
    });
    const art=new Set([await stage.locator('.scbg img.scene').getAttribute('data-fr')]);
    A((await status.innerText()).includes('Повна вода')&&!await pool.count()&&!await wet.count(),'на високій воді видно стан, мокрі дії приховані');
    await tide(580,'ebb');
    art.add(await stage.locator('.scbg img.scene').getAttribute('data-fr'));
    A((await status.innerText()).includes('Вода відступає')&&!await pool.count()&&await p.evaluate(()=>
      document.activeElement===tideGather&&tideGather.isConnected&&tideLog.getAnimations().includes(tideAnim)),
      'при відступанні збережено фокус і поточну анімацію плавника');
    const clock=await status.locator('.tide-clock').innerText();
    await p.waitForFunction(before=>document.querySelector('.tide-clock').innerText!==before,clock);
    A(await p.evaluate(()=>document.activeElement===tideGather&&tideGather.isConnected),'відлік не створює повторно кнопку');
    await tide(620,'low');
    art.add(await stage.locator('.scbg img.scene').getAttribute('data-fr'));
    A((await status.innerText()).includes('Відплив')&&await wet.count()===1&&await pool.count()===1&&await rune.count()===1
      &&await list.locator('[data-a="pool"]').isVisible()&&await list.locator('[data-a="rune"][data-i="b"]').isVisible(),
      'низька вода одночасно відкриває калюжі, руни й вологий пісок у сцені та списку');
    A(await pool.evaluate(e=>{
      e.scrollIntoView({block:'center'});
      const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }),'калюжа має власну доступну точку після появи');
    await list.locator('[data-a="pool"]').focus();await p.keyboard.press('Enter');
    A(await p.evaluate(()=>s.c.pool===1&&onCd('pool')),'дія зі списку доступна з клавіатури й має штатну шкалу');
    const sec=await p.evaluate(()=>s.cd.pool);
    await list.locator('[data-i="sh:ford"]').click();
    await part.focus();
    A(!await part.isDisabled(),'брід відкритий під час відпливу');
    await p.evaluate(()=>{setSea(880);document.querySelector('#popl [data-a="ford"]').click()});
    await stage.and(p.locator('[data-tide="flood"]')).waitFor();
    art.add(await stage.locator('.scbg img.scene').getAttribute('data-fr'));
    A(art.size===4&&(await status.innerText()).includes('Вода повертається')&&!await wet.count()&&!await pool.count()&&!await rune.count()
      &&!await list.locator('[data-a="pool"]').count()&&!await list.locator('[data-a="rakeSand"]').count(),
      'чотири фони і синхронне закриття берегових дій');
    A(await part.isDisabled()&&(await ford.innerText()).includes('Камінь зараз під водою')
      &&await p.evaluate(sec=>!s.ford?.poles&&s.cd.pool===sec&&s.rakeSand.wet.id===1,sec),
      'відкрита картка змінюється, стара кнопка не витрачає ресурс, cooldown і ділянка збережені');
    A(await ford.locator('.bpx').evaluate(e=>e===document.activeElement),'фокус переходить до закриття картки, коли її дія стає недоступною');
    await p.emulateMedia({reducedMotion:'reduce'});
    await tide(620,'low');
    A(!await part.isDisabled()&&await wet.isVisible()&&await stage.locator('[data-k="sh:bite"]').count()===1
      &&await stage.locator('[data-a="hookWater"]').count()===1&&!await stage.locator('.scbg .xf').count()
      &&await p.evaluate(()=>document.documentElement.scrollWidth<=390),'статичний режим повертає взаємодії й зберігає незалежний улов і вантаж');

    await p.evaluate(()=>{s.disc.fort=1;s.disc.bay=1;s.f.reefmap=1;s.f.boat=1;s.r.prov=50;render()});
    await p.click('#tabs [data-i="map"]');
    const mapList=p.locator('#main .ledg');if(!await mapList.evaluate(e=>e.open))await mapList.locator('summary').click();
    await p.locator('.scn [data-k="mp:fort"]').click();
    const go=p.locator('#popl [data-a="go"][data-i="fort"]'),goList=mapList.locator('[data-a="go"][data-i="fort"]');
    A(!await go.isDisabled()&&!await goList.isDisabled(),'карта і список дозволяють пройти рифи на відпливі');
    await p.evaluate(()=>setSea(100));await p.waitForFunction(()=>document.querySelector('#popl [data-i="fort"]')?.disabled);
    A(await goList.isDisabled()&&(await p.locator('#popl').innerText()).includes('Прохід між рифами'),'карта і відкрита картка закривають прохід на повній воді');
    await p.evaluate(()=>{s.at='bay';popB='';s.h.a.str=5;render()});
    await p.locator('.scn [data-k="lc:chest"]').click();
    const chest=p.locator('#popl [data-i="bay.chest.pull"]');
    A(await chest.isDisabled(),'затока використовує той самий календар');
    await p.evaluate(()=>setSea(620));await p.waitForFunction(()=>!document.querySelector('#popl [data-i="bay.chest.pull"]')?.disabled);
    A(await chest.isVisible()&&!await chest.isDisabled(),'скриня стає доступною у вже відкритій картці');
    await p.close();
  }

  // Окрема дія на камені та у списку, зі збереженим номером відпливу.
  {
    const p=await page(390,844);
    await p.evaluate(()=>{
      Math.random=()=>.99;
      s.tabs.shore=1;s.tab='shore';
      Object.assign(s.f,{looked:1,tideSeen:1,crab1:1,rod:1,rodUp:1,fordSeen:1,wreck:1,hook:1,rats:1,dryRack:1,boat:1});
      s.tutSeen.fishBite=1;s.f.fishBiteSeen=1;
      s.hookWater.pending={id:3,kind:'heavy',reward:{wood:4,scrap:3}};
      s.bite={kind:'species',species:'cod',place:'deep'};
      giveI('rake');s.rakeSand.lastId=1;s.rakeSand.wet={id:1,kind:'wet',reward:{scrap:2}};
      s.bts=Object.fromEntries(CH.flatMap(ch=>ch.beats.map(beat=>[beat[0],1])));s.chs=CH.map(ch=>ch.id);s.tabs.chron=1;
      s.bdSeen=Object.fromEntries(BD.map(b=>[b.id,1]));s.rcSeen=Object.fromEntries(RC.map(rc=>[rc.id,1]));
      s.lastNov=s.play;s.dlg=[];s.tutPending=[];s.tideEpoch=Date.now()-120000;s.lastAct=Date.now();render();
    });
    const scene=p.locator('.scn.sh'),stone=scene.locator('[data-a="mussels"]');
    const fx=scene.locator('.mussel-pick'),list=p.locator('.shore-alist'),listPick=list.locator('[data-a="mussels"]');
    A(!await stone.count()&&!await listPick.count(),'мідії приховані на високій воді');
    await p.evaluate(()=>{s.tideEpoch=Date.now()-620000;s.f.crab1=1;render()});
    await stone.waitFor();
    const separate=()=>stone.evaluate(e=>{
      e.scrollIntoView({block:'center'});
      const r=e.getBoundingClientRect();
      const overlap=[...e.closest('.scn').querySelectorAll('button[data-a]')].some(other=>{
        if(e===other)return false;
        const q=other.getBoundingClientRect();
        return Math.min(r.right,q.right)-Math.max(r.left,q.left)>1&&Math.min(r.bottom,q.bottom)-Math.max(r.top,q.top)>1;
      });
      return !overlap&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    });
    A(await separate(),'камінь окремо від калюж, крабів, уламків, руни, броду, вудок, багра й мокрого піску');
    await p.evaluate(()=>{s.shf='tracks';s.shfCyc=null;s.flot={k:'survivor',until:Date.now()+20000};render()});
    A(await separate(),'камінь окремо від слідів і сюжетного прибою');
    await p.evaluate(()=>{s.shf='';s.f.crab1=1;s.flot=null;render()});
    await stone.focus();await p.keyboard.press('Enter');
    A(await fx.locator('.mussel-hand').evaluate(e=>getComputedStyle(e).animationName)==='mussel-reach',
      'збір зі сцени клавіатурою запускає анімацію руки');
    A(await scene.locator('[data-k="gather"]').evaluate(e=>e===document.activeElement),'фокус лишається у сцені після збирання');
    const lesson=p.locator('#dlg .k-tutorial h2',{hasText:'Мідії на камені'});
    await lesson.waitFor();await p.click('#dlg [data-a="dlgok"]');
    await p.evaluate(()=>{s.tideEpoch=Date.now()-120000;s.h.hp=8;save()});
    await p.reload();
    if(!await list.evaluate(e=>e.open))await list.locator('summary').click();
    await list.locator('[data-a="use"][data-i="mussel"]').click();
    A(await p.evaluate(()=>s.h.hp>=14&&s.h.hp<15&&!has('mussel')&&s.f.musselGathered),'мідії з торби можна з’їсти зі списку після припливу й reload');
    const atLow=cycle=>p.evaluate(cycle=>{s.tideEpoch=Date.now()-(620+cycle*TIDE)*1000;s.lastAct=Date.now()},cycle);
    await atLow(0);await scene.and(p.locator('[data-tide="low"]')).waitFor();
    A(!await listPick.count()&&!await stone.count(),'спожиту порцію не відновлює той самий ID циклу');
    await p.emulateMedia({reducedMotion:'reduce'});
    await atLow(2);
    await listPick.and(p.locator('[data-i="2"]')).waitFor();await listPick.click();
    A(await fx.locator('.mussel-lift').evaluate(e=>getComputedStyle(e).animationName==='none'&&getComputedStyle(e).opacity==='1'),
      'збір зі списку дає статичну реакцію у reduced motion');
    await atLow(3);
    await stone.and(p.locator('[data-i="3"]')).click();
    A(await p.evaluate(()=>s.inv.mussel===2&&s.bite.species==='cod'&&s.hookWater.pending.id===3&&s.rakeSand.wet.id===1&&document.documentElement.scrollWidth<=390),
      'накопичення, відсутність горизонтального скролу та три незалежні взаємодії');
    await p.evaluate(()=>{s.tabs.hero=1;s.h.bg='old';s.tab='hero';s.nv.bag=1;s.ht='bag';render()});
    A(await p.locator('#main [data-a="use"][data-i="mussel"]').isVisible(),'інгредієнт відображається у чинній торбі');
    await p.evaluate(()=>{s.h.hp=5;startFight('crab1','crab1');window.apBefore=s.cb.ap;render()});
    await p.getByRole('button',{name:'Пояс і ранець',exact:true}).click();
    await p.locator('#main [data-a="c_item"][data-i="mussel"]').click();
    A(await p.evaluate(()=>s.h.hp===11&&s.cb.ap===apBefore-1&&s.inv.mussel===1),'у бою мідії відновлюють 6 HP за 1 ОД з пояса');
    await p.close();
  }

  // Після першої поразки можна зловити їжу й повернутися за власним рішенням.
  {
    const p=await page(390,844);
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.evaluate(()=>{
      Math.random=()=>.99;s.tabs.shore=1;s.tabs.chron=1;s.tab='shore';s.f.looked=1;s.f.rod=1;s.dbgTide='high';
      s.h.hp=1;s.c.fish=4;s.tutSeen.rod=1;s.lastNov=s.play;s.dlg=[];s.tutPending=[];
      s.bts=Object.fromEntries(CH.flatMap(ch=>ch.beats.map(beat=>[beat[0],1])));s.chs=CH.map(ch=>ch.id);render();
    });
    const fishing=p.locator('#stage [data-a="fishing"]');
    const recovery=p.locator('.shore-recovery'),retry=recovery.locator('[data-a="crabRetry"]');
    await fishing.click();
    await p.locator('#dlg [data-a="crabPrepare"]').click();
    await recovery.locator('[data-a="eat"]').focus();await p.keyboard.press('Enter');
    A(await p.evaluate(()=>s.h.hp===5&&!s.tabs.hero&&!s.r.fish),'їжа доступна до вкладки героя');
    await retry.click();await p.locator('#dlg [data-a="tutFight"]').click();await p.locator('#dlg [data-a="fightGo"]').click();
    await p.evaluate(()=>{s.cb.poison=5;for(let i=0;i<8&&s.cb;i++){act('c_end');if(s.cb)s.cb.eAnim=0}render()});
    await p.locator('#dlg h2',{hasText:'Поразка'}).waitFor();await p.locator('#dlg [data-a="dlgok"]').click();
    while(await p.locator('#dlg [data-a="dlgok"]').isVisible())await p.locator('#dlg [data-a="dlgok"]').click();
    await p.waitForFunction(()=>tutKnown('hero'));
    if(await p.locator('#dlg .k-tutorial [data-a="dlgok"]').isVisible())await p.locator('#dlg .k-tutorial [data-a="dlgok"]').click();
    A(await p.evaluate(()=>s.h.hp===8&&!s.r.fish&&!s.r.prov&&!s.dlg.some(d=>d.crabw)),'після поразки немає повторного примусового виклику');
    await p.waitForFunction(()=>!onCd('fishing'));
    await fishing.click();
    const meal=recovery.locator('[data-a="eatfull"]');
    A((await meal.innerText()).includes('риба ×1'),'до натискання видно витрати їжі');
    await meal.click();
    A(await p.evaluate(()=>s.h.hp===12&&!s.cb&&!s.r.fish&&document.documentElement.scrollWidth<=390),'звичайний улов лікує після поразки за високої води');
    await retry.focus();await p.keyboard.press('Enter');
    A(await p.evaluate(()=>s.cb?.win==='crab1'),'добровільне повернення до бою з клавіатури');
    await p.close();
  }

  // Юшка з мідіями та одночасна бойова підготовка у чинній торбі.
  {
    const p=await page(390,844);
    await p.evaluate(()=>{
      Math.random=()=>.99;s.tabs.tower=1;s.tabs.kitchen=1;s.tab='tower';ttGo('kitchen');
      s.f.musselGathered=1;s.f.zinovii=1;s.r.fish=2;s.r.wood=1;giveI('mussel');
      s.bts=Object.fromEntries(CH.flatMap(ch=>ch.beats.map(beat=>[beat[0],1])));s.chs=CH.map(ch=>ch.id);s.tabs.chron=1;
      s.lastNov=s.play;s.dlg=[];s.tutPending=[];render();
    });
    await p.click('#main [data-a="fishRecipe"][data-i="musselsoup"]');
    await p.locator('#dlg h2',{hasText:'Юшка з мідіями'}).waitFor();
    A(await p.locator('#dlg .dlgface img').count()===1&&await p.evaluate(()=>has('mussel')),'власний спрайт рецепта й розмова без оплати');
    await p.click('#dlg [data-a="dlgok"]');
    await p.click('.scn [data-k="kt:pot"]');
    A((await p.locator('#popl .bpop').innerText()).includes('26 здоров’я за 180 с поза боєм'),'у картці видно бюджет і час');
    await p.click('#popl [data-a="cookp"][data-i="musselsoup"]');
    await p.evaluate(()=>{s.tabs.hero=1;s.h.bg='old';s.tab='hero';s.nv.bag=1;s.ht='bag';s.h.hp=10;popB='';render()});
    await p.click('#main [data-a="use"][data-i="musselsoup"]');
    await p.waitForFunction(()=>activeRegen()?.left<180);
    A((await p.locator('#top .food-effect').innerText()).includes('HP')&&await p.evaluate(()=>!beltHas('musselsoup')&&!has('mussel')),
      'у торбі можна випити юшку, активний відлік видно у верхній панелі');
    await p.evaluate(()=>{s.h.hp=maxHP();giveI('dried');render()});
    await p.locator('#main [data-a="use"][data-i="dried"]').focus();await p.keyboard.press('Enter');
    A((await p.locator('#top .food-effect').innerText()).includes('Бадьорість')&&await p.evaluate(()=>!!activeRegen()&&s.h.fx.ap1?.left===1),
      'бойовий бонус застосовується при повному HP поряд із регенерацією');
    await p.evaluate(()=>{startFight('rats','test');render()});
    A((await p.locator('#top .food-effect').innerText()).includes('пауза в бою')&&await p.evaluate(()=>document.documentElement.scrollWidth<=390),
      'у бою видно паузу ефекту без горизонтальної прокрутки');
    await p.close();
  }

  // 4. Жарина й місце для вогнища — різні об'єкти з різними діями
  {
    const p = await page(1100, 900);
    const r = await p.evaluate(() => {
      s.f.looked = 1; s.f.driftRack = 1; s.b.hearth = 0; s.seen.wood = 1; s.r.wood = 500; s.r.ember = 500; s.tabs = { home: 1 }; s.dlg = []; s.tab = 'home'; render();
      const e = document.querySelector('.scn [data-k="ember2"]'), h = document.querySelector('.scn [data-k="hearth0"]');
      return [e && e.dataset.a, h && h.dataset.a, e && h && e.style.left !== h.style.left];
    });
    A(r[0] === 'blow' && r[1] === 'bld' && r[2], 'жарина й вогнище: ' + JSON.stringify(r));
    await p.close();
  }

  // 5. Маяк у розрізі: картка поверху відновлює його
  {
    const p = await page(1100, 1000);
    await p.evaluate(() => { window.dlg = () => {}; s.f.looked = 1; s.f.crab1=1; s.b.hearth = 2; for (const k of RES) s.r[k] = 5000; s.tabs = { home: 1, tower: 1 }; s.dlg = []; s.tab = 'tower'; render(); });
    await p.waitForTimeout(300);
    const el = await p.$('.scn [data-k="fl:work"]'), bb = el && await el.boundingBox();
    if (bb) { await p.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.waitForTimeout(300); }
    const btn = await p.$('#popl [data-a="floor"][data-i="work"]');
    A(!!btn, 'картка майстерні з кнопкою «Відновити»');
    if (btn) { await btn.click(); await p.waitForTimeout(200); }
    A(await p.evaluate(() => !!s.floors.work), 'майстерню відновлено з картки');
    await p.close();
  }

  // 6. Майстерня й кабінет: речі в кімнаті відкривають картки з діями
  {
    const p = await page(1100, 1000);
    await p.evaluate(() => { window.dlg = () => {}; storyCheck = () => {}; s.f.looked = 1; s.b.hearth = 3; s.floors = { work: 1, gallery: 1, study: 1 }; for (const k of RES) s.r[k] = 5000; s.tabs = { home: 1, tower: 1, work: 1, study: 1 }; s.dlg = []; s.tab = 'work'; s.lastAct=Date.now(); s.lastNov=null; novPlanTick(true); s.dlg=[]; render(); });
    await p.waitForTimeout(300);
    const n = await p.$('.scn [data-k^="wk:r:"]');
    A(!!n, 'креслення на дошці в майстерні');
    if (n) { await n.click(); await p.waitForTimeout(300); A(!!await p.$('#popl [data-a="craft"]'), 'картка креслення з кнопкою «Зробити»'); }
    await p.evaluate(() => { popB = ''; s.tabs.study = 1; s.tab = 'study'; render(); });
    await p.waitForTimeout(300);
    const d = await p.$('.scn [data-k="st:desk"]');
    if (d) { await d.click(); await p.waitForTimeout(300); }
    A(!!await p.$('#popl .bpop'), 'картка столу в кабінеті');
    await p.close();
  }

  // 7. Мапа: позначка місця відкриває картку з «Вирушити»; дерево знань у кабінеті
  {
    const p = await page(1100, 1000);
    await p.evaluate(() => { window.dlg = () => {}; storyCheck = () => {}; s.f.looked = 1; s.b.hearth = 3; s.disc = { cape: 1, cave: 1 }; s.tabs = { home: 1, map: 1, tower: 1, study: 1 }; s.floors = { work: 1, gallery: 1, study: 1 }; s.dlg = []; s.tab = 'map'; render(); });
    await p.waitForTimeout(300);
    const m = await p.$('.scn [data-k="mp:cape"]');
    if (m) { await m.click(); await p.waitForTimeout(300); }
    A(!!await p.$('#popl [data-a="go"][data-i="cape"]'), 'картка місця на мапі');
    await p.evaluate(() => { popB = ''; s.tabs.study = 1; s.tab = 'study'; render(); });
    await p.waitForTimeout(300);
    const tr = await p.$('.scn [data-k="st:tree"]');
    if (tr) { await tr.click(); await p.waitForTimeout(300); }
    A((await p.$$('#popl .tn2')).length > 0, 'дерево знань з вузлами');
    await p.close();
  }

  // 8. Герой: слот на ляльці відкриває картку
  {
    const p = await page(1100, 1000);
    await p.evaluate(() => { window.dlg = () => {}; storyCheck = () => {}; s.f.looked = 1; s.h.bg = Object.keys(BGS)[0]; giveI('oar'); giveI('knife'); s.tabs = { home: 1, hero: 1 }; s.dlg = []; s.tab = 'hero'; render(); s.dlg = []; render(); });
    await p.waitForTimeout(300);
    const sl = await p.$('.scn [data-k="hr:s:weapon"]');
    if (sl) { await sl.click(); await p.waitForTimeout(300); }
    A(!!await p.$('#popl [data-a="equip"]'), 'картка зброї на ляльці');
    await p.close();
  }

  // 9. Громади й крамниця: прохання на дошці й ваги на прилавку
  {
    const p = await page(1100, 1000);
    await p.evaluate(() => { window.dlg = () => {}; storyCheck = () => {}; s.f.looked = 1; s.met.hanna = 1; s.req = { rot: { n: 'Трави', give: { herb: 1 }, rew: { coin: 5 } } }; s.tabs = { home: 1, folk: 1, trade: 1 }; s.dlg = []; s.tab = 'folk'; render(); });
    await p.waitForTimeout(300);
    const q = await p.$('.scn [data-k="fk:q:rot"]');
    if (q) { await q.click(); await p.waitForTimeout(300); }
    A(!!await p.$('#popl [data-a="freq"]'), 'прохання на дошці');
    await p.evaluate(() => { popB = ''; s.tab = 'trade'; render(); });
    await p.waitForTimeout(300);
    const sc = await p.$('.scn [data-k="tr:sell"]');
    if (sc) { await sc.click(); await p.waitForTimeout(300); }
    A(!!await p.$('#popl .bpop'), 'ваги для продажу');
    await p.close();
  }

  // 11. Місце на мапі: ліхтар чи дошка відкриває картку з діями; загадку читаємо з поля в картці
  {
    const p = await page(1100, 1000);
    await p.evaluate(() => { window.dlg = () => {}; storyCheck = () => {}; s.f.looked = 1; s.met.levko = 1; s.disc.village = 1; s.tabs = { home: 1, map: 1 }; s.dlg = []; s.tab = 'map'; s.at = 'village'; render(); });
    await p.waitForTimeout(300);
    const t = await p.$('.scn [data-k="lc:tavern"]');
    A(!!t, 'дошка корчми в сцені Причалу');
    if (t) { await t.click(); await p.waitForTimeout(300); }
    A(!!await p.$('#popl [data-a="la"]'), 'картка місця з діями');
    const inp = await p.$('#popl input[data-rid]');
    if (inp) {
      const rid = await inp.getAttribute('data-rid');
      await inp.fill('камінь'); await p.click('#popl [data-a="riddle"]'); await p.waitForTimeout(200);
      A(await p.evaluate(r => !!(s.wrong[r] || s.done[r]), rid), 'відповідь на загадку з картки прочитано');
    }
    const lv = await p.$('.scn [data-k="lc:leave"]');
    if (lv) { await lv.click(); await p.waitForTimeout(200); }
    A(await p.evaluate(() => !s.at), 'човен чи вказівник веде назад');
    await p.close();
  }

  // 12. Ліхтарня: дзеркало в картці поверху повертається
  {
    const p = await page(1100, 1000);
    await p.evaluate(() => { window.dlg = () => {}; storyCheck = () => {}; s.f.looked = 1; s.b.hearth = 3; s.floors = { work: 1, gallery: 1, study: 1, lantern: 1 }; s.tabs = { home: 1, tower: 1 }; s.dlg = []; s.tab = 'tower'; render(); });
    await p.waitForTimeout(300);
    const el = await p.$('.scn [data-k="fl:lantern"]');
    if (el) { await el.click(); await p.waitForTimeout(300); }
    const m = await p.$('#popl .lmir');
    A(!!m, 'дзеркала в картці ліхтарні');
    if (m) { const id = await m.getAttribute('data-i'), d0 = await p.evaluate(i => s.mirrors[i], id); await m.click(); await p.waitForTimeout(200); A(await p.evaluate(([i, d]) => s.mirrors[i] !== d, [id, d0]), 'дзеркало повернулося'); }
    await p.close();
  }

  // 10. Дзвіночок
  {
    const p = await page(390, 844);
    const r = await p.evaluate(() => {
      s.f.looked = 1; s.dlg = []; s.lastAct = Date.now() - 300000;
      dlg({ k: 'info', title: 'А', body: '' }); dlg({ k: 'info', title: 'Б', body: '' }); render();
      return [s.bellHold, document.getElementById('bell').innerText.trim(), !!document.querySelector('#dlg .dlgbox')];
    });
    A(r[0] === 1 && r[1] === '2' && !r[2], 'дзвіночок: ' + JSON.stringify(r));
    await p.close();
  }

  // 13. Бій: арена — одна картинка-сцена, клітинки прозорі, хід натисканням, без горизонтальної прокрутки
  for (const w of [390, 900]) {
    const p = await page(w, 844);
    const r = await p.evaluate(() => {
      s.f.looked = 1; s.dlg = []; s.tabs.hero = 1; s.h.on = 1; s.eq.weapon = 'oar'; startFight('hold', 'x'); s.cb.intro = 0; render();
      const bg = document.querySelector('.arf .arbg'), x0 = s.cb.hx, y0 = s.cb.hy;
      act('c_cell', (x0 + 1) + ',' + y0); render();
      return [!!(bg && bg.src.startsWith('data:image')), !document.querySelector('.pad'), s.cb.hx === x0 + 1, document.documentElement.scrollWidth - innerWidth];
    });
    A(r[0] && r[1] && r[2] && r[3] <= 0, 'арена бою ' + w + ': ' + JSON.stringify(r));
    await p.close();
  }

  // 14. Хід ворогів: ходьба клітинка за клітинкою; смертельний удар спершу видно, поразка — після анімації
  {
    const p = await page(390, 844);
    const r0 = await p.evaluate(() => {
      s.f.looked = 1; s.dlg = []; s.tabs.hero = 1; s.f.crab1 = 1; s.eq.weapon = 'oar'; startFight('rats', 'S:rats'); s.cb.intro = 0;
      s.cb.u.forEach((u, i) => { u.x = 3; u.y = 2 + i }); s.h.hp = 1; render();
      const mv = []; const fxP0 = fxP; fxP = (e, a) => { if (e.t === 'mv') mv.push((e.p || []).length); fxP0(e, a) };
      act('c_end'); render(); fxP = fxP0;
      return [s.cb && s.cb.over, !!document.querySelector('.cbover'), mv.every(n => n >= 2)];
    });
    A(r0[0] === 'lose' && r0[1] && r0[2], 'поразка чекає на анімацію: ' + JSON.stringify(r0));
    await p.waitForTimeout(7500);
    const r1 = await p.evaluate(() => [!!s.cb, (s.dlg || []).some(d => d.title === 'Поразка')]);
    A(!r1[0] && r1[1], 'після анімації — вікно поразки: ' + JSON.stringify(r1));
    await p.close();
  }

}

async function secrets(page) {
  await require('./browser/p477.js')(page,A);
  await require('./browser/p478.js')(page,A);
  await require('./browser/p479.js')(page,A);

}

const suites = {'shore-layout':async page=>{await require('./browser/p410-shore-layout.js')(page,A)},'opening-economy':async page=>{await require('./browser/opening-economy.js')(page,A)},music:async page=>{await require('./browser/p410-music.js')(page,A)},'stage-continuity':async page=>{await require('./browser/p410-continuity.js')(page,A)},'scene-camera':async page=>{await require('./browser/p410-scene-camera.js')(page,A)},finale:async page=>{await require('./browser/p49.js')(page,A)},camera:async page=>{await require('./browser/p4871.js')(page,A);await require('./browser/p4871-review.js')(page,A)},settlement, notices, exploration, coast, secrets, development:async page=>{const m=require('./browser/p483.js');await m(page,A);await m.actions(page,A);await m.field(page,A)},equipment:async page=>{await require('./browser/p484.js')(page,A)},enemies:async page=>{await require('./browser/p485.js')(page,A)},artifacts:async page=>{await require('./browser/p486.js')(page,A)},arenas:async page=>{await require('./browser/p4872.js')(page,A)}};
module.exports = Object.keys(suites);

async function main(suite) {
  const { chromium } = require('playwright');
  const b = await chromium.launch();
  const errs = [];
  const page = async (w, h, options={}) => {
    const started = process.env.BROWSER_PROFILE === '1' ? performance.now() : null;
    const caller = started === null ? '' : new Error().stack.split('\n')[2]?.trim();
    const p = await b.newPage({ viewport: { width: w, height: h }, ...options });
    p.on('pageerror', e => errs.push(e.message));
    p.on('console', m => { if (m.type() === 'error' && !isNoise(m.text() + ' ' + m.location().url)) errs.push(m.text()); });
    p.on('requestfailed', () => {});
    if (started !== null) p.once('close', () => console.log('PROFILE', ((performance.now() - started) / 1000).toFixed(2), `${w}x${h}`, caller));
    await p.goto(URL);
    await p.waitForTimeout(400);
    return p;
  };

  try {
    for (const name of suite ? [suite] : Object.keys(suites)) {
      console.log('Сценарії:', name);
      const started = performance.now();
      await suites[name](page);
      console.log('Тривалість:', name, ((performance.now() - started) / 1000).toFixed(1), 'с');
    }
  } finally {
    await b.close();
    for (const e of errs) A(false, 'помилка в консолі: ' + e);
  }
}

if (require.main === module) {
  const suite = process.argv[2];
  if (suite && !Object.hasOwn(suites, suite)) {
    console.error('FAIL невідома група браузерних сценаріїв:', suite);
    process.exitCode = 1;
  } else {
    main(suite).catch(e => {
      const target = e.message.split('\n').find(line => line.includes('waiting for locator'));
      const at = e.stack?.split('\n').find(line => /[\\/]tests[\\/]browser(?:[\\/][^:]+)?\.js:\d+:\d+/.test(line));
      A(false, [e.message.split('\n')[0], at?.trim(), target?.trim()].filter(Boolean).join(' '));
    }).finally(() => {
      console.log('fails', fails);
      process.exitCode = fails ? 1 : 0;
    });
  }
}
