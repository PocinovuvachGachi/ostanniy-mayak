/* Події Chromium, включно з двома одночасними контактами. */
module.exports=async(page,A)=>{
  for(const [width,height,dpr] of [[360,760,3],[390,844,2],[1280,800,1]]){
    const p=await page(width,height,{hasTouch:true,deviceScaleFactor:dpr,reducedMotion:'reduce'});
    const ok=(v,m)=>A(v,m+' · '+width);
    const btn=id=>p.locator('[data-camera="'+id+'"]');
    const wait=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))));
    await p.evaluate(()=>{
      s=fresh();s.eq.weapon='oar';s.h.lvl=4;s.h.hp=maxHP();s.dlg=[];s.f.crab1=1;
      startFight('t_pools1','T:pools:1');const c=s.cb;
      c.map=Array(17).fill('.'.repeat(25));c.hx=12;c.hy=8;
      Object.assign(c.u[0],{x:15,y:8});Object.assign(c.u[1],{x:11,y:8,hid:1});
      foePlanAll(c);s.dlg=[];render();
      window.board=$('gwrap');window.was=JSON.stringify(c);
      window.acts=0;const old=act;act=(...args)=>{window.acts++;return old(...args)};
    });
    const box=p.locator('#arena-view');
    await box.scrollIntoViewIfNeeded();await wait();
    const geometry=()=>p.evaluate(()=>({...arenaCamera.v}));
    const clean=()=>p.evaluate(()=>!window.acts&&window.was===JSON.stringify(s.cb)&&window.board===$('gwrap'));
    const visible=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&!!document.querySelector('.cb-controls')&&
      [...document.querySelectorAll('[data-camera]')].every(b=>b.getBoundingClientRect().width>=44&&b.getBoundingClientRect().height>=44));
    ok(await visible(),'HUD і кнопки');
    ok(await p.locator('#arena-view button').count()===425,'425 клітинок');
    const view=await geometry();
    ok(view.p===Math.max(view.fit,Math.min(48,view.a/6,view.b/3)),'лише видима загроза');
    const rect=await box.boundingBox(),x=Math.round(rect.x+rect.width/2),y=Math.round(rect.y+rect.height/2);
    await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+25,y+12,{steps:4});await p.mouse.move(x,y);await p.mouse.up();await wait();
    ok(await clean()&&(await geometry()).mode==='manual','drag і повернення без tap');
    const client=await p.context().newCDPSession(p);
    const touch=(type,...xs)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:xs.map((x,id)=>({x,y,id}))});
    await touch('touchStart',x-28,x+28);await touch('touchMove',x-62,x+62);
    await touch('touchEnd');await wait();
    ok((await geometry()).p>view.p&&await clean(),'pinch не викликає дію');
    await touch('touchStart',x);await touch('touchMove',x-50);await touch('touchCancel');
    await touch('touchStart',x);await p.waitForTimeout(490);await touch('touchEnd');await wait();
    ok(await clean(),'cancel і довге натискання');
    await btn('fit').click();await wait();
    ok(await p.evaluate(()=>{const v=arenaCamera.v;return v.p===v.fit&&v.mode==='fit'&&
      ['0,0','0,16','24,0','24,16'].every(id=>{
        const b=document.querySelector('#gwrap [data-i="'+id+'"]').getBoundingClientRect(),r=$('arena-view').getBoundingClientRect();
        return cameraCell(s.cb,v,b.x+b.width/2-r.x,b.y+b.height/2-r.y)===id&&b.left>=r.left-1&&b.right<=r.right+1&&b.bottom<=r.bottom+1;
      })}),'огляд, кути і DPR');
    await btn('hero').click();await btn('in').click();await btn('in').press('ArrowRight');await wait();
    ok(await clean()&&(await geometry()).mode==='manual','клавіатура не рухає героя');
    await p.setViewportSize({width:height,height:width});await wait();
    ok(await visible()&&(await geometry()).mode==='manual','орієнтація');
    await p.setViewportSize({width,height});await btn('hero').click();await wait();
    await box.scrollIntoViewIfNeeded();
    const hero=p.locator('#gwrap [data-i="12,8"]');
    await hero.focus();await hero.press('ArrowDown');
    ok(await p.evaluate(()=>document.activeElement.dataset.i==='12,9')&&await clean(),'фокус без дії');
    await btn('in').click();await btn('left').click();await wait();
    const dest=p.locator('#gwrap [data-i="13,8"]');
    await dest.tap();await wait();
    ok(await p.evaluate(()=>window.acts===1&&s.cb.hx===13&&s.cb.hy===8&&arenaCamera.v.mode==='manual'),'один tap після pan/zoom');
    if(width===390){
      await p.emulateMedia({reducedMotion:'no-preference'});
      await btn('hero').click();await wait();
      const probe=await p.evaluate(()=>{
        const c=s.cb,old=JSON.stringify(c),node=$('gwrap'),random=Math.random;
        let calls=0,paths=0,forecasts=0;
        const route=costMap,forecast=cbForecast;
        try{
          Math.random=()=>{calls++;return .5};
          costMap=(...args)=>{paths++;return route(...args)};
          cbForecast=(...args)=>{forecasts++;return forecast(...args)};
          for(let i=0;i<60;i++)document.querySelector(i%2?'[data-camera="right"]':'[data-camera="left"]').click();
        }finally{Math.random=random;costMap=route;cbForecast=forecast}
        return !calls&&!paths&&!forecasts&&old===JSON.stringify(c)&&node===$('gwrap');
      });
      ok(probe,'серія pan без RNG, пошуку, прогнозу і заміни вузлів');
      await btn('hero').click();await wait();
      const initial=await geometry();
      await p.evaluate(()=>arenaCamera.follow([{at:0,t:'mv',x0:0,y0:1,x1:0,y1:0,hidden:true}],1,50));
      await p.waitForTimeout(90);
      ok((await geometry()).x===initial.x,'прихований FX не рухає камеру');
      await p.evaluate(()=>playFx([{at:0,t:'shot',x0:0,y0:0,x1:2,y1:2,d:700}]));
      await p.waitForTimeout(230);
      ok((await geometry()).x!==initial.x,'супровід видимого пострілу');
      await btn('fit').click();await p.waitForTimeout(750);
      ok((await geometry()).mode==='fit'&&await p.evaluate(()=>s.cb.hx===13&&window.acts===1),'огляд під час FX');
      await p.evaluate(()=>{s.cb=null;s=fresh();s.h.lvl=12;s.f.siege1=1;s.raid=1;raidResolve(true);
        s.cb.round=3;s.cb.u[0].pin=2;s.cb.ap=2;save()});
      await p.reload();
      ok(await p.evaluate(()=>s.cb?.win==='raid'&&s.cb.round===3&&s.cb.ap===2&&s.cb.u[0].pin===2&&s.cb.scenario.waves[0][0]===4&&!!arenaCamera),'справжній reload набігу');
    }
    await p.evaluate(()=>{s.cb=null;render()});
    ok(await p.evaluate(()=>arenaCamera===null&&!$('arena-view')),'очищення');
    await p.close();
  }
};
