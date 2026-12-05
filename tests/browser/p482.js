const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');
const url=process.env.BROWSER_GAME_URL||'file://'+path.join(__dirname,'../../docs/index.html');

(async()=>{
  const browser=await chromium.launch();
  let fails=0;
  try{
    for(const width of [360,390,1280]){
      const touch=width===390;
      const page=await browser.newPage({viewport:{width,height:width===360?640:900},hasTouch:touch,
        reducedMotion:touch?'reduce':'no-preference',serviceWorkers:'block'});
      try{
        const errors=[];
        page.on('pageerror',e=>errors.push(e.message));
        page.on('console',e=>{
          if(e.type()==='error'&&!/fonts\.g|ERR_INTERNET_DISCONNECTED|ERR_TUNNEL/.test(e.text()+' '+e.location().url))errors.push(e.text());
        });
        await page.goto(url);
        await page.evaluate(()=>{
          s=fresh();s.lastAct=Date.now();auS().on=0;startFight('crab1','crab1');render();
        });
        const action=(name,id)=>page.locator('[data-a="'+name+'"]'+(id==null?'':'[data-i="'+id+'"]')).first();
        const press=async locator=>{
          if(width===360){await locator.focus();await page.keyboard.press('Enter')}
          else if(touch)await locator.tap();
          else await locator.click();
        };
        const cell=(x,y)=>action('c_cell',x+','+y);
        assert.equal(await action('c_focus').count(),0);
        assert.equal(await action('c_will').count(),0);
        await page.evaluate(()=>{
          s.cb=null;s.f.crab1=1;s.f.zinovii=1;s.f.rats=1;s.f.willBrothCooked=1;
          s.h.a.per=5;s.eq.weapon='oar';s.eq.ranged='sling';startFight('rats','test');const c=s.cb;
          c.map=['.......','.......','.......','.......'];c.hx=1;c.hy=1;
          c.u=[mkUnit('rat',2,1,1),mkUnit('rat',2,2,1)];c.sel=0;c.ap=1;s.dlg=[];
          render();
        });
        if(width===360){
          await cell(1,2).focus();await page.keyboard.press('ArrowRight');
          assert.equal(await page.evaluate(()=>document.activeElement.dataset.i),'2,2');
        }
        await press(cell(2,2));
        assert.equal(await cell(2,2).getAttribute('aria-pressed'),'true');
        if(width===360)assert.equal(await page.evaluate(()=>document.activeElement.dataset.i),'2,2');
        assert.equal(await action('c_spend','5').isEnabled(),false);
        await press(action('c_focus'));
        assert.equal(await page.getByText('Фокус 5/24',{exact:true}).count(),1);
        assert.equal(await page.getByRole('meter',{name:'Фокус 0/20'}).count(),2);
        assert.equal(await page.evaluate(()=>s.cb.ap),0);
        assert.equal(await action('c_end').isEnabled(),true);
        await press(action('c_spend','5'));
        assert.equal(await action('c_spend','5').getAttribute('aria-pressed'),'true');
        await press(action('c_menu','Воля'));
        await press(action('c_will','absolute'));
        assert.deepEqual(await page.evaluate(()=>[s.cb.ap,s.cb.focus,willNow()]),[0,24,1]);
        await press(action('c_spend','20'));
        await page.evaluate(()=>{s.cb.u[1].hp=1;render()});
        await press(action('c_will','strike'));
        assert.deepEqual(await page.evaluate(()=>[s.cb.ap,s.cb.focus,willNow(),s.cb.sel]),[0,4,0,0]);
        if(width===360){
          assert.equal(await page.evaluate(()=>document.activeElement.dataset.i),'Воля');
          assert.equal(await page.evaluate(()=>{
            const rect=document.activeElement.getBoundingClientRect();
            return rect.top>=0&&rect.bottom<=innerHeight;
          }),true);
        }
        assert.equal(await page.getByText('постріл 100%',{exact:true}).count(),0);
        await page.reload();
        assert.deepEqual(await page.evaluate(()=>[s.cb.ap,s.cb.focus,willNow(),s.cb.sel]),[0,4,0,0]);
        assert.equal(await action('c_spend','20').getAttribute('aria-pressed'),'true');
        assert.equal(await action('c_spend','20').isEnabled(),false);
        if(!touch)await page.waitForFunction(()=>Date.now()>=fxBusy);
        await press(action('c_end'));
        assert.ok(await page.evaluate(()=>!s.cb||s.cb.ap>0));
        const box=await page.evaluate(()=>{
          const arena=document.querySelector('.arf');
          return {page:document.documentElement.scrollWidth<=innerWidth,arena:arena.scrollWidth<=arena.clientWidth+1};
        });
        assert.deepEqual(box,{page:true,arena:true});
        assert.deepEqual(errors,[]);
        console.log('P4.8.2',width,'px');
      }catch(e){fails++;console.error('FAIL',width,e)}
      finally{await page.close()}
    }
  }finally{await browser.close()}
  console.log('fails',fails);
  process.exitCode=fails?1:0;
})().catch(e=>{console.error(e);process.exitCode=1});
