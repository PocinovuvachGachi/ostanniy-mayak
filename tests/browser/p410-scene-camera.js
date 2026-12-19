/* Вузька мапа: перший доступний Причал у видимій частині; сцена не виходить за сторінку. */
module.exports=async function sceneCamera(page,A){
  for(const [width,height] of [[360,780],[390,844],[844,390],[1280,900]]){
    const touch=width<900,p=await page(width,height,{hasTouch:touch});
    try{
      await p.emulateMedia({reducedMotion:'reduce'});
      await p.evaluate(()=>{
        s=fresh();Object.assign(s.f,{looked:1,fordDone:1,fordSeen:1,signal:1,siege1:1,mlaNote:1});
        s.pages.push('m');s.bdSeen={kiln:1};Object.assign(s.tabs,{shore:1,map:1,journal:1});
        s.floors.gallery=1;s.disc.village=1;s.tab='home';s.lastAct=Date.now();
        for(const k in TUT)tutRemember(k);s.tutPending=[];s.dlg=[];render();
      });
      const tab=p.locator('#tabs [data-a="tab"][data-i="map"]');
      const step=async(el,condition,tap=false)=>{for(let i=0;i<4;i++){
        if(await p.evaluate(condition))return;
        await p.waitForFunction(()=>!dirty);
        try{if(tap)await el.tap({timeout:3000});else await el.press('Enter',{timeout:3000})}catch(e){if(i===3)throw e}
        try{await p.waitForFunction(condition,null,{timeout:1200});return}catch(e){if(i===3)throw e}
      }};
      await step(tab,()=>s.tab==='map');
      const port=p.locator('#stage [data-k="mp:village"]');await port.waitFor({state:'visible'});
      const check=await port.evaluate(e=>{const f=e.closest('.scw'),r=e.getBoundingClientRect(),a=f.getBoundingClientRect();
        return {inFrame:r.left>=a.left-1&&r.right<=a.right+1,pan:f.scrollLeft,
          width:f.scrollWidth-f.clientWidth,page:document.documentElement.scrollWidth<=innerWidth,focus:f.tabIndex===0}});
      A(check.inFrame&&check.page,'Причал одразу в кадрі без переповнення '+width);
      const note=p.locator('#stage .scene-pan-help');
      A(width<=560?check.pan>0&&check.width>0&&check.focus&&await note.isVisible():check.pan===0&&check.width<=2&&!await note.isVisible(),
        'підказка й клавіатурна прокрутка лише у вузькій сцені '+width);
      // Під час вертикального гортання горизонтального телефона смуга ресурсів не лежить поверх сцени.
      const strip=await p.locator('#top').evaluate(e=>getComputedStyle(e).position);
      A(strip===(height<500?'static':'sticky'),'смуга ресурсів займає тільки своє місце '+width);
      if(height<500){
        const topClear=await p.evaluate(()=>{
          const f=document.querySelector('#stage .scn');
          const y=f.getBoundingClientRect().top+scrollY;
          scrollTo({top:y-4,behavior:'instant'});
          const r=f.getBoundingClientRect(),top=document.querySelector('#top').getBoundingClientRect();
          const target=document.elementFromPoint(Math.round(r.left+r.width/2),Math.round(r.top+15));
          return top.bottom<=r.top&&!!target&&f.contains(target);
        });
        A(topClear,'верхній ряд мапи не перекривається ресурсами під час прокрутки '+width);
      }
      await step(port,()=>popB==='mp:village',touch);
      const go=p.locator('#popl [data-a="go"][data-i="village"]');
      await go.waitFor({state:'visible'});
      A(await go.isEnabled(),'точка відкриває доступну дію Причалу '+width);
    }catch(e){console.log('viewport '+width,await p.evaluate(()=>({tab:s.tab,at:s.at,dlg:s.dlg.map(d=>d.title),popB})));throw e}finally{await p.close()}
  }

  // Піднятий наведенням поверх не повинен затуляти предмет, що стоїть у ньому.
  const p=await page(1280,900);
  try{
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.evaluate(()=>{
      s=fresh();s.f.looked=1;s.tabs.tower=1;s.b.hearth=1;s.odd.mbell=1;s.tab='tower';s.lastAct=Date.now();
      for(const k in TUT)tutRemember(k);s.tutPending=[];s.dlg=[];render();
    });
    const hall=p.locator('#stage [data-k="fl:hall"]'),shelf=p.locator('#stage [data-k="cl:shelf"]');
    await hall.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
    const hitShelf=()=>shelf.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))});
    const point=await hall.evaluate(e=>{const r=e.getBoundingClientRect();return {x:r.x+r.width*.18,y:r.y+r.height*.35}});
    A(await hitShelf(),'полиця доступна перед наведенням');
    await p.mouse.move(point.x,point.y);
    A(await hall.evaluate(e=>e.matches(':hover')),'вказівник справді на нижній залі');
    A(await hitShelf(),'під час наведення зала не закриває полицю');
    await p.mouse.move(5,5);await p.keyboard.press('Tab');await hall.focus();
    A(await hall.evaluate(e=>e.matches(':focus-visible')),'нижня зала має видимий фокус клавіатури');
    A(await hitShelf(),'фокус зали не закриває полицю');
    await p.mouse.move(point.x,point.y);
    const r=await shelf.boundingBox();await p.mouse.click(r.x+r.width/2,r.y+r.height/2);
    await p.getByRole('dialog',{name:'Полиця хранителя'}).waitFor({timeout:3000});
    A(await p.evaluate(()=>popB==='cl:shelf'),'справжній клік відкриває полицю');
  }finally{await p.close()}
};
