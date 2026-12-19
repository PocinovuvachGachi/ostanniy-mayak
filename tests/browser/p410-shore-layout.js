/* Сцени першого етапу: перетини, контекстні інструменти й видимість прочитаного сліду. */
module.exports=async function shoreLayout(page,A){
  for(const [width,height] of [[360,780],[390,844],[844,390],[1280,900]]){
    const touch=width<900,p=await page(width,height,{hasTouch:touch});
    const at=new Date('2026-12-05T13:00:00Z');
    const key=k=>p.locator(`#stage [data-k="${k}"]`);
    const btn=(a,i)=>p.locator(`[data-a="${a}"][data-i="${i}"]`);
    const pause=()=>p.evaluate(()=>{s.dlg=[];s.tutPending=[];popB='';render();save()});
    const quiet=()=>p.addStyleTag({content:'#toast{display:none!important} #stage canvas.fx{visibility:hidden!important} #stage *{animation:none!important;transition:none!important}'});
    // Охоплюємо центр саме видимого спрайта, а не примусовий клік крізь сусідній об’єкт.
    const tap=async k=>{
      const e=key(k);
      await e.evaluate(node=>node.scrollIntoView({block:'center',inline:'center',behavior:'instant'}),null,{timeout:4000});
      const point=await p.waitForFunction(k=>{
        const e=document.querySelector(`#stage [data-k="${k}"]`);if(!e||dirty)return null;
        const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,t=document.elementFromPoint(x,y);
        return t&&e.contains(t)?{x,y}:null;
      },k,{timeout:4000}).catch(async err=>{
        const hit=await e.evaluate(el=>{const r=el.getBoundingClientRect(),u=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return [r.x,r.y,u?.closest('[data-k]')?.dataset.k||u?.className]});
        throw Error('Центр '+k+' '+width+': '+hit.join(' / ')+' '+await p.evaluate(()=>s.dlg.map(d=>d.title).join(','))+'; '+err.message.split('\n')[0]);
      });
      const {x,y}=await point.jsonValue();await point.dispose();
      if(touch)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y);
    };
    try{
      await p.clock.setFixedTime(at);
      await p.emulateMedia({reducedMotion:'reduce'});
      await quiet();
      await p.evaluate(()=>{
        s=fresh();Object.assign(s.tabs,{home:1,shore:1,tower:1});Object.assign(s.f,{
          looked:1,people:1,zinovii:1,crab1:1,rod:1,wreck:1,deckSeen:1,tideSeen:1,shellHint:1,shellShoal:1,siege1:1,hookPlan:1,boat:1
        });
        s.bdSeen={house:1};s.b.house=4;s.b.hearth=1;s.h.ft.climber=1;s.tideEpoch=Date.now()-700000;
        s.lastAct=Date.now();s.ship={until:s.lastAct+900000,offers:OFFERS.slice(0,2),done:[]};s.tab='shore';s.r.wood=30;s.r.scrap=10;s.dlg=[];
        for(const k in TUT)tutRemember(k);s.tutPending=[];checks();s.dlg=[];s.tutPending=[];render();save();
      });
      for(const [k,pop] of [['tz:nests','tz:nests'],['tz:o:night','tz:o:night']]){
        await tap(k);A(await p.evaluate(k=>popB===k,pop),'правильна картка з центру '+k+' '+width);await pause();
      }
      // Сусідні входи теж мають лишитися дієвими після розведення позначок.
      for(const [k,z] of [['shellShoal','shellShoal'],['ledge','ledge'],['shoreNiche','shoreNiche'],['debris','debris']]){
        await tap('zone:enter:'+k);
        A(await p.evaluate(z=>localCurrent()===z,z),'вхід у '+z+' '+width);await pause();
        const back=await key('zone:back:'+z).getAttribute('aria-label');
        A(back==='На берег','зрозумілий підпис стрілки '+z+' '+width);
        await tap('zone:back:'+z);
        A(await p.evaluate(()=>atShore()),'справжній вихід на берег '+z+' '+width);await pause();
      }
      await p.locator('#tabs [data-a=tab][data-i=home]').click({timeout:4000});await p.waitForFunction(()=>s.tab==='home',null,{timeout:4000});await pause();
      for(const k of ['b:house','b:house1','b:house2','b:house3']){
        await tap(k);
        A(await p.evaluate(()=>popB==='house'&&s.tab==='home'),'хата не веде у вежу '+k+' '+width);await pause();
      }
      A(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'рамки без загальної горизонтальної прокрутки '+width);

      if(width!==390&&width!==1280)continue;
      await p.evaluate(()=>{s.tab='shore';s.tideEpoch=Date.now()-100000;render();save()});
      await tap('hook');await pause();
      const hook=btn('xlTool','hook');
      A(await hook.isVisible()&&await hook.getAttribute('aria-disabled')==='true','після крафту доступний запис інструмента '+width);
      A(!await p.locator('#stage [data-sk="hook"]').count(),'багор не стоїть прикрасою у піску '+width);
      A(await key('rod').count()===1,'вудка лишилася функціональною у сцені '+width);
      await p.reload();await quiet();
      A(await hook.isVisible()&&await hook.getAttribute('aria-disabled')==='true','належність багра переживає reload '+width);
      await p.evaluate(()=>{s.tideEpoch=Date.now()-700000;s.dlg=[];render()});
      await tap('small:ring');
      A(await hook.getAttribute('aria-disabled')===null,'огляд справжньої цілі дозволив ручну дію '+width);
      if(touch)await hook.tap();else await hook.click();
      A(await p.evaluate(()=>manualHookActive()),'багор перемикає ручний режим '+width);
      await tap('small:ring');
      A(await p.evaluate(()=>manualHookTarget==='ring'&&!s.f.smallChest),'режим спершу обирає, а не видає знахідку '+width);
      if(touch)await btn('manualPull','ring').first().tap();else await btn('manualPull','ring').first().click();
      A(await p.evaluate(()=>s.f.smallChest&&!manualHookActive()),'дія витягла скриньку та завершила режим '+width);
      await pause();

      await tap('rune:a');
      const trace=p.locator('#stage [data-sk="runeRead:a"]');
      const painted=await trace.evaluate(e=>{
        const sc=e.closest('.scn'),g=getComputedStyle(e),bg=getComputedStyle(sc.querySelector('.scbg'));
        return e.classList.contains('quiet-trace')&&g.pointerEvents==='none'&&
          (+g.zIndex||0)>(+bg.zIndex||0)&&getComputedStyle(e.querySelector('.obi')).opacity<1;
      });
      A(painted,'ледь видимий слід вище непрозорого фону й без перехоплення '+width);
      if(width===1280){
        // Піксельний контроль: прихований під фоном спрайт раніше давав той самий кадр.
        const art=await trace.screenshot({animations:'disabled'});
        const prev=await trace.evaluate(e=>{const v=e.style.opacity;e.style.opacity='0';return v});
        const without=await trace.screenshot({animations:'disabled'});
        await trace.evaluate((e,v)=>{e.style.opacity=v},prev);
        A(!art.equals(without),'слід дійсно змінює пікселі сцени');
      }
      await p.reload();await quiet();
      A(await trace.count()===1&&await p.evaluate(()=>s.runes.a===1),'прочитаний камінь не зникає після reload '+width);
    }finally{await p.close()}
  }
};
