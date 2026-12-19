/* P4.9: доступний сюжетний сигнал і перший перехід через брід. */
module.exports=async function finale(page,A){
  for(const width of [390,1280]){
    const touch=width<500,p=await page(width,touch?780:900,{hasTouch:touch});
    try{
      await p.emulateMedia({reducedMotion:'reduce'});
      const use=async el=>{await p.waitForFunction(()=>!dirty);if(touch)await el.tap({timeout:8000});else await el.press('Enter',{timeout:8000})};
      const dismiss=async()=>{const next=p.locator('#dlg .dlgbg:not(.fo) [data-a="dlgok"]').first();
        for(let i=0;i<14&&await p.evaluate(()=>s.dlg.length&&!s.bellHold);i++){await next.waitFor({state:'visible',timeout:8000});await use(next)}};

      // Фоновий рендер може замінити кнопку в середині жесту; повторюємо
      // лише якщо модель не підтвердила дію. Успішного натискання не повторюємо.
      const step=async(el,done)=>{for(let i=0;i<4;i++){
        if(await p.evaluate(done))return;
        try{await use(el)}catch(e){if(i===3)throw e}
        try{await p.waitForFunction(done,null,{timeout:1500});return}catch(e){if(i===3)throw e}
      }};
      const signal=p.locator('#main .ford-signal [data-a="fordSignal"]');
      const fits=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
      await p.evaluate(()=>{
        s=fresh();Object.assign(s.f,{fordSeen:1,horpyna:1,crab1:1,gullrack:1,mlaNote:1});
        Object.assign(s.tabs,{shore:1,hero:1,tower:1,journal:1});s.pages.push('m');s.floors.gallery=1;s.tab='shore';
        s.ford={poles:1,steps:1,rope:1};Object.assign(s.r,{oil:12,scrap:80,ember:800});s.dbgTide='high';
        for(const k in TUT)tutRemember(k);s.tutPending=[];
        s.shf="sealgift";s.lastAct=Date.now();s.dlg=[];render();save();
      });
      A(await signal.count()===0,'сигнал приховано до облоги '+width);
      await p.evaluate(()=>{s.f.siege1=1;render();save()});
      A(await signal.isVisible()&&await fits(),'сигнал одразу видимий над списком, без переповнення '+width);
      await dismiss();
      await step(signal,()=>!!s.f.signal);
      await p.waitForFunction(()=>document.querySelector('#dlg')?.innerText.includes('Мирон'));
      A((await p.locator('#dlg').innerText()).includes('ліхтар біля броду'),'сцена й оповідь відповіді збігаються '+width);
      A(await fits(),'Горпина впізнає знак; діалог у межах екрана '+width);
      await dismiss();
      await p.reload();
      A(await p.evaluate(()=>s.f.signal&&!s.f.fordDone)&&await signal.count()===0,'відповідь збережено без повторного сигналу '+width);
      await dismiss();
      const ford=p.locator('#stage [data-k="sh:ford"]');
      await step(ford,()=>popB==='sh:ford');
      const lamp=p.locator('#popl [data-a="ford"][data-i="lamp"]');
      A(await lamp.isVisible()&&(await lamp.isDisabled()||await lamp.getAttribute('aria-disabled')==='true'),'ліхтар видно після сигналу, але роботи чекають відпливу '+width);
      await p.evaluate(()=>{s.dbgTide='low';render()});
      await step(lamp,()=>s.f.fordDone&&s.disc.village);
      await dismiss();
      await step(p.locator('#tabs [data-a="tab"][data-i="map"]'),()=>s.tab==='map');
      await dismiss();
      // Основний маршрут: позначка на карті та «Вирушити» в її картці.
      const marker=p.locator('#stage [data-k="mp:village"]');
      await marker.waitFor({state:'visible'});
      await step(marker,()=>popB==='mp:village');
      const go=p.locator('#popl [data-a="go"][data-i="village"]');
      await go.waitFor({state:'visible'});
      await step(go,()=>s.at==='village');
      await p.getByRole('heading',{name:'Перший перехід',exact:true}).waitFor({state:'visible'});
      A(await fits(),'перший перехід до Причалу без переповнення '+width);
      await dismiss();
      await p.reload();
      A(await p.evaluate(()=>s.at==='village'&&s.f.fordDone&&s.f.signal)&&!(await p.locator('#dlg').innerText()).includes('Перший перехід'),'Причал збережено без повторного вступу '+width);
    }catch(e){console.log(await p.evaluate(()=>({tab:s.tab,at:s.at,dlg:s.dlg.map(d=>d.title),main:document.querySelector('#main')?.innerText.slice(0,300)})));throw e}finally{await p.close()}
  }
};
