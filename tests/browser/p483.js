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
