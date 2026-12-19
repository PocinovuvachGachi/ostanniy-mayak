/* P4.8.6: артефакти в інтерфейсі — 360/390/1280, дотик і клавіатура, без горизонтальної прокрутки й накладок.
   Тема й вправа в картці Зиновія, запис і пошук у картках поверхів, панель «Артефакти» (7 комірок по ширині контейнера,
   закриті під замком), спорядження/зняття, причина недоступності, значки й «Поглинання» в бою, reload, швидкий бій. */
const fs=require('node:fs');
const path=require('node:path');
const hideToasts=require('./hide-toasts.js');
module.exports=async function artifacts(page,assert){
  for(const width of [360,390,1280]){
    const touch=width<500,p=await page(width,touch?780:900,{hasTouch:touch});
    await p.emulateMedia({reducedMotion:'reduce'});
    await hideToasts(p);
    const press=async loc=>{for(let n=0;;n++){try{await p.waitForFunction(()=>!dirty,null,{timeout:3000});await loc.waitFor({state:'visible',timeout:3000});await loc.scrollIntoViewIfNeeded({timeout:3000});
      if(touch)await loc.tap({timeout:3000});else{await loc.focus({timeout:3000});await p.keyboard.press('Enter')}break}catch(e){if(n>=3)throw e}}await p.waitForTimeout(120)};
    const get=(a,i)=>p.locator(`[data-a="${a}"]${i===undefined?'':`[data-i="${i}"]`}`).first();
    // Кнопки карток — лише в спливному шарі #popl (у сцені лишається прихований двійник для доступності).
    const pop=(a,i)=>p.locator(`#popl [data-a="${a}"]${i===undefined?'':`[data-i="${i}"]`}`).first();
    const fits=label=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth).then(ok=>assert(ok,label+' без горизонтальної прокрутки '+width));
    const shot=name=>process.env.P486_ART?(fs.mkdirSync(process.env.P486_ART,{recursive:true}),p.screenshot({path:path.join(process.env.P486_ART,name+'-'+width+'.png'),fullPage:true})):null;
    // Після «Слідів з моря»: знак уже був, тема в розмові з’явилася.
    await p.evaluate(()=>{
      s=fresh();s.lastAct=Date.now();Object.assign(s.f,{crab1:1,looked:1,zinovii:1,rats:1,tracks:1,tideSeen:1,deckSeen:1});s.tabs.hero=1;s.tabs.tower=1;s.tabs.work=1;s.tabs.shore=1;s.floors.work=1;s.b.hearth=1;
      s.nv.bag=1;s.nv.arms=1;giveI('club');act('equip','club');s.h.lvl=4;s.h.hp=maxHP();s.r.wood=50;s.r.scrap=50;
      for(const k in TUT)tutRemember(k);s.tutPending=[];for(let i=0;i<4;i++){checks();s.dlg=[]}
      artiW().q.r1on=1;s.tab='home';popB='';render()});
    await press(p.locator('#stage [data-k="cl:zinovii"]'));
    await press(get('zinoviiTalk'));
    assert(await get('zinoviiAsk','arti1').count()===1,'тема «Про обереги» в розмові '+width);
    await press(get('zinoviiAsk','arti1'));
    assert(await p.evaluate(()=>!!arti().q.talk),'розмова зарахована '+width);await fits('розмова');
    // Боцманська скринька в трюмі: видно, ніщо не перекриває, натискання знаходить камінь.
    await p.evaluate(()=>{s.dlg=[];popB='';s.localProgress.deck={visited:1,winch:1,winchTaken:1,hatch:1,mount:1,beamMoved:1,openHatch:1};s.localProgress.hold={visited:1};giveI('lamp');s.eq.light='lamp';s.tab='shore';s.localZone='hold';render()});
    const chest=p.locator('#stage [data-k="zone:hold:bosunChest"]');assert(await chest.count()===1,'скринька в трюмі '+width);
    const free=await chest.evaluate(el=>{el.scrollIntoView({block:'center',inline:'center'});const r=el.getBoundingClientRect(),o=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
      const others=[...document.querySelectorAll('#stage .scn [data-k]')].filter(x=>x!==el).map(x=>x.getBoundingClientRect()).filter(q=>q.width&&!(r.right<=q.left+1||q.right<=r.left+1||r.bottom<=q.top+1||q.bottom<=r.top+1));
      return!!o&&(o===el||el.contains(o))&&!others.length});
    assert(free,'скриньку не перекрито '+width);await fits('трюм');await shot('hold');
    await press(chest);assert(await p.evaluate(()=>arti().stone==='resolve'),'камінь знайдено '+width);
    await p.evaluate(()=>{s.dlg=[];popB='';s.localZone='';s.dlg=[];s.tab='tower';s.tt='work';render()});
    assert(await p.locator('#stage [data-k="wk:r:artiMount"]').count()===1,'креслення кріплення на дошці майстерні '+width);
    await press(p.locator('#stage [data-k="wk:r:artiMount"]'));
    await press(p.locator('[data-a="craft"][data-i="artiMount"]').first());
    assert(await p.evaluate(()=>artiCap()===1),'кріплення зроблено в майстерні '+width);
    await p.evaluate(()=>{s.dlg=[];s.odd.oldClaw=1;s.tab='hero';s.ht='arti';render()});
    let geo=await p.evaluate(()=>{const row=document.querySelector('.arti-row'),cells=[...row.querySelectorAll('.arti-cell')];const r=row.getBoundingClientRect();
      return{n:cells.length,lock:row.querySelectorAll('.lock').length,inside:cells.every(c=>{const q=c.getBoundingClientRect();return q.left>=r.left-1&&q.right<=r.right+1&&q.width>8}),w:r.width,parent:row.parentElement.getBoundingClientRect().width}});
    assert(geo.n===7&&geo.lock===6&&geo.inside&&geo.w<=geo.parent+1,'7 комірок у межах контейнера, 6 закритих '+width+' '+JSON.stringify(geo));
    await fits('панель артефактів');await shot('panel');
    const hint=p.locator('#main .arti-practice');
    assert(await hint.count()===0,'підказки ще немає з першим кріпленням '+width);
    await press(get('artiEquip','resolve'));
    assert(await p.evaluate(()=>artiSane().join()==='resolve'),'спорядження дотиком/клавіатурою '+width);
    let txt=await p.locator('#main').innerText();assert(/Артефакти: 1 з 1/.test(txt)&&/Клешня старого краба/.test(txt)&&/Не вистачає вільних комірок/.test(txt),'місткість і причина недоступності '+width);
    await press(get('artiUnequip','resolve'));await press(get('artiEquip','claw'));
    assert(await p.evaluate(()=>artiSane().join()==='claw'),'заміна в маяку '+width);
    // Оглядова: запис і пошук у картках поверхів
    // Розділ, що відкривається з оглядовою, — поза темою перевірки.
    await p.evaluate(()=>{s.floors.gallery=1;for(let i=0;i<4;i++){checks();s.dlg=[]}artiW().q.r2on=1;s.tab='tower';s.tt='cut';popB='fl:gallery';render()});
    await press(pop('artiRecord'));await p.evaluate(()=>{s.dlg=[];popB='fl:hall';render()});
    await press(pop('artiSearch','hall'));assert(await p.evaluate(()=>artiCap()===1),'хибна кімната — без змін '+width);
    await p.evaluate(()=>{popB='fl:work';render()});await press(pop('artiSearch','work'));
    assert(await p.evaluate(()=>artiCap()===2),'схованка в майстерні — 2 комірки '+width);await p.evaluate(()=>{s.dlg=[];popB='';render()});await fits('маяк');
    // Повернення до панелі після реального пошуку другого кріплення.
    await p.evaluate(()=>{s.h.practice={guard:19};s.tab='hero';s.ht='arti';render();save()});
    await hint.waitFor({state:'visible'});
    const guidance=(await hint.innerText()).trim();
    assert(guidance.includes('захисну стійку')&&!/серце|хвиль|панцирник/i.test(guidance),'підказка без спойлеру '+width);
    const hintFits=await hint.evaluate(e=>{const r=e.getBoundingClientRect(),c=e.closest('.arti').getBoundingClientRect();
      return r.left>=c.left-1&&r.right<=c.right+1&&e.scrollWidth<=e.clientWidth+1});
    assert(hintFits,'підказка в межах панелі '+width);await fits('підказка про стійку');await shot('practice');
    await p.reload();await hint.waitFor({state:'visible'});
    assert((await hint.innerText()).trim()===guidance,'підказка лишилася після перезавантаження '+width);
    await p.evaluate(()=>{s.h.practice.guard=20;render()});
    await hint.waitFor({state:'detached'});
    assert(await p.evaluate(()=>artiGuardMastered()&&s.h.practice.guard===20),'підказка зникає на чинному порозі '+width);
    // Бій: значки й «Поглинання» (етап II, 3 комірки — перевірка інтерфейсу архітектури)
    await p.evaluate(()=>{Object.assign(s.f,{fordDone:1});s.odd.mlaCore=1;artiW().mounts.t3=1;artiW().eq=[];artiEquip('core');ENC.p486b={a:'pools',h:[1,3],e:[['crab',3,3],['crab',8,1]]};startFight('p486b','T:test:1');s.cb.u[0].focus=8;s.cb.lesson='';s.cb.notes=[];render()});
    txt=await p.locator('#main').innerText();assert(/Поглинання · 1 ОД/.test(txt)&&/Забереш \d+ фокусу/.test(txt),'«Поглинання» в панелі бою '+width);
    assert(await p.locator('.cb-arti .arti-ic[aria-label]').count()===1,'значок спорядженого з описом стану '+width);
    await fits('бій з артефактом');await shot('fight');
    await press(get('c_core'));assert(await p.evaluate(()=>s.cb.arti.coreR>0),'дію виконано '+width);
    assert(await p.locator('.cb-arti .arti-ic.spent').count()===1,'перезарядка видна '+width);
    await p.evaluate(()=>{save();load();render()});assert(await p.evaluate(()=>!!s.cb&&s.cb.arti.coreR>0),'reload посеред бою — стан зарядів '+width);
    await p.evaluate(()=>{s.cb=null;s.dlg=[];render()});
    // Вправа «Камінь серед хвиль» у картці Зиновія
    await p.evaluate(()=>{Object.assign(s.f,{fordDone:0});delete artiW().mounts.t3;artiW().eq=[];s.h.practice={guard:20};artiW().q.r3on=1;artiW().q.wall=1;s.tab='home';popB='cl:zinovii';render()});
    const trial=p.locator('#popl .zinovii-pop [data-a="artiTrial"]');
    assert(await trial.count()===1,'вправа в «Знання» '+width);await fits('картка Зиновія');
    await press(trial);assert(await p.evaluate(()=>!!s.cb&&s.cb.drill&&s.cb.drill.trial),'вправа почалася '+width);
    // Вихід із вправи — як із будь-якого бою: зі входу на край поля.
    await p.evaluate(()=>{const c=s.cb;for(let y=0;y<c.map.length;y++)for(let x=0;x<c.map[0].length;x++)if(tileAt(c,x,y)==='E'&&!unitAt(c,x,y)){c.hx=x;c.hy=y}render()});
    await press(get('c_flee'));assert(await p.evaluate(()=>!s.cb&&!arti().heart),'вихід із вправи — без нагороди '+width);
    await p.close();
  }
};
