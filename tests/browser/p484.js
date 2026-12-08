/* P4.8.4: спорядження в інтерфейсі — 360/390/1280, дотик і клавіатура, без горизонтальної прокрутки й помилок консолі.
   Вкладки «Спорядження» й «Майстерність», зміна зброї в бою за ОД, прийом сімейства, щит, майстерня (модифікації),
   сцена героя з новими слотами, вправа із Зиновієм, reload поточної версії. */
const fs=require('node:fs');
const path=require('node:path');
module.exports=async function equipment(page,assert){
  for(const width of [360,390,1280]){
    const touch=width<500,p=await page(width,touch?780:900,{hasTouch:touch});
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.addStyleTag({content:'#toast{display:none!important}'});
    const press=async loc=>{for(let n=0;;n++){try{await p.waitForFunction(()=>!dirty,null,{timeout:3000});await loc.waitFor({state:'visible',timeout:3000});await loc.scrollIntoViewIfNeeded({timeout:3000});
      if(touch)await loc.tap({timeout:3000});else{await loc.focus({timeout:3000});await p.keyboard.press('Enter')}break}catch(e){if(n>=3)throw e}}await p.waitForTimeout(120)};
    const get=(a,i)=>p.locator(`[data-a="${a}"]${i===undefined?'':`[data-i="${i}"]`}`).first();
    const fits=label=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth).then(ok=>assert(ok,label+' без горизонтальної прокрутки '+width));
    const shot=name=>process.env.P484_ART?(fs.mkdirSync(process.env.P484_ART,{recursive:true}),p.screenshot({path:path.join(process.env.P484_ART,name+'-'+width+'.png'),fullPage:true})):null;
    // Герой після Зиновія й «Мартина»: весло, палиця, праща, малий щит, наручі, модифікація, пояс.
    await p.evaluate(()=>{
      s=fresh();s.lastAct=Date.now();s.tabs.hero=1;s.nv.bag=1;s.nv.arms=1;s.f.crab1=1;s.f.zinovii=1;s.f.rats=1;s.f.looked=1;s.floors.work=1;s.tabs.work=1;s.tabs.tower=1;
      s.tutPending=[];for(const id of ['oar','club','sling','wshield','bracers','m_clubhead'])giveI(id);giveI('bandage',7);s.pack=['oar','club','sling'];
      act('equip','club');act('equip','wshield');s.wm={blunt:70};s.sm=25;
      // Без сторонніх вікон новизни й навчання поверх перевірок.
      s.bdSeen=Object.fromEntries(BD.map(b=>[b.id,1]));s.rcSeen=Object.fromEntries(RC.map(r=>[r.id,1]));for(const k in TUT)tutRemember(k);s.tutPending=[];
      s.dlg=[];s.tab='hero';s.ht='gear';render();
    });
    let txt=await p.locator('#main').innerText();
    assert(/У руках/.test(txt)&&/Бойова палиця/.test(txt)&&/щит на руці/.test(txt),'вкладка спорядження: активна зброя й щит '+width);
    assert(/Вантаж/.test(txt)&&/Пояс/.test(txt)&&/Додатковий захист/.test(txt),'вантаж, пояс, додатковий захист '+width);
    await fits('спорядження');await shot('gear');
    await press(get('hand'));assert(await p.evaluate(()=>handW()==='ranged'),'поза боєм зміна руки безкоштовна '+width);
    await press(get('hand'));
    await press(get('ht','arms'));txt=await p.locator('#main').innerText();
    assert(/Дробильна зброя/.test(txt)&&/Метальна зброя/.test(txt)&&/Щит/.test(txt),'майстерність сімейств і щита '+width);
    await fits('майстерність');await shot('arms');
    // Майстерня: модифікація ставиться й знімається.
    await p.evaluate(()=>{s.tab='tower';s.tt='work';render()});
    const ld=p.locator('details.ledg');if(await ld.count()&&!await ld.first().evaluate(e=>e.open))await ld.first().evaluate(e=>{e.open=true});
    const modBtn=get('modIn','club:m_clubhead');await modBtn.scrollIntoViewIfNeeded();await press(modBtn);
    assert(await p.evaluate(()=>modOf('club')==='m_clubhead'&&!has('m_clubhead')),'модифікацію поставлено в майстерні '+width);
    await fits('майстерня');
    // Бій: удар палицею, зміна на пращу за 2 ОД, прийом «Відштовхування», прикриття щитом.
    await p.evaluate(()=>{s.tab='hero';startFight('rats','test');const c=s.cb;c.map=['.......','.......','.......'];c.hx=1;c.hy=1;c.hidden=0;
      c.u=[mkUnit('rat',2,1,1),mkUnit('rat',6,1,1)];for(const u of c.u){u.hp=u.max=200;u.focus=0}setGrid(c);c.sel=0;c.ap=5;s.dlg=[];fxBusy=0;render()});
    for(const label of ['Вміння','Пояс і ранець','Герой'])if(await get('c_menu',label).count())assert(true,'');
    const menu=get('c_menu','Вміння');if(await menu.count())await press(menu);
    const push=get('c_ab','f_push');assert(await push.count()===1,'прийом сімейства в меню '+width);
    await press(push);assert(await p.evaluate(()=>s.cb.ap===2&&s.cb.cds.f_push===2),'відштовхування за 3 ОД '+width);
    const bag=get('c_menu','Пояс і ранець');if(await bag.count())await press(bag);
    const sw=get('c_hand');const tip=await sw.getAttribute('data-tip')||'';assert(/2 ОД/.test(tip)||/· 2/.test(tip),'ціна зміни зброї в підказці '+width);
    await press(sw);assert(await p.evaluate(()=>rangedW()==='sling'&&s.cb.ap===0),'зміна на пращу коштує 2 ОД '+width);
    await fits('бій');await shot('combat');
    // Важкий панцир: перший крок за хід +1 ОД — видно в рядку стану й у ціні клітинки, далі звичайна ціна.
    await p.evaluate(()=>{s.cb=null;giveI('carapace');act('equip','carapace');s.tab='hero';startFight('rats','test');const c=s.cb;c.map=['.......','.......','.......'];c.hx=1;c.hy=1;c.hidden=0;
      c.u=[mkUnit('rat',6,1,1)];c.u[0].hp=c.u[0].max=200;setGrid(c);c.sel=0;c.ap=5;s.dlg=[];fxBusy=0;render()});
    assert(/перший крок/.test(await p.locator('#top').innerText())&&await p.evaluate(()=>moveTax(s.cb)===1),'важкий обладунок: доплата за перший крок '+width);
    await press(get('c_cell','2,1'));assert(await p.evaluate(()=>s.cb.ap===3&&s.cb.hx===2),'перший крок у панцирі — 2 ОД '+width);
    await p.evaluate(()=>{fxBusy=0;render()});await press(get('c_cell','3,1'));assert(await p.evaluate(()=>s.cb.ap===2&&s.cb.hx===3),'другий крок — 1 ОД '+width);
    await fits('панцир');await p.evaluate(()=>{s.cb=null;s.eq.armor='';render()});
    await p.evaluate(()=>{s.cb=null;s.tab='hero';s.ht='gear';render()});
    // Сцена героя: слоти щита й додаткового захисту.
    await p.evaluate(()=>{s.ht='';render()});
    assert(await p.locator('[data-i="hr:s:shield"]').count()===1&&await p.locator('[data-i="hr:s:extra"]').count()===1,'сцена героя: слоти щита й додаткового захисту '+width);
    await fits('сцена героя');
    // Вправа із Зиновієм.
    // Вправа із Зиновієм — коротка сутичка з опудалом звичайними діями бою.
    await p.evaluate(()=>{act('equip','club');s.h.hp=maxHP();s.tab='home';popB=ZINOVII_CARD;s.dlg=[];render()});
    const drill=p.locator('[data-a="drill"][data-i="blunt.0"]:visible').last();await drill.scrollIntoViewIfNeeded();await press(drill);
    assert(await p.evaluate(()=>!!s.cb&&!!s.cb.drill&&s.cb.u[0].t==='dummy'),'вправа відкриває навчальну сутичку '+width);
    await fits('вправа');
    await p.evaluate(()=>{const c=s.cb;c.hx=4;c.hy=3;c.sel=0;c.ap=9;fxBusy=0;Math.random=()=>0;render()});
    for(let k=0;k<3;k++){await p.evaluate(()=>{if(s.cb){s.cb.ap=9;fxBusy=0;render()}});const atk=get('c_atk');if(await atk.count())await press(atk)}
    assert(await p.evaluate(()=>!s.cb&&drillDone('blunt',0)&&s.wm.blunt===80),'вправа опанована ударами: +10 '+width);
    await fits('вправа');
    await p.evaluate(()=>{s.dlg=[];save()});await p.reload();
    assert(await p.evaluate(()=>modOf('club')==='m_clubhead'&&s.eq.shield==='wshield'&&s.wm.blunt===80&&drillDone('blunt',0)),'reload зберігає спорядження й майстерність '+width);
    await p.close();
  }
};
