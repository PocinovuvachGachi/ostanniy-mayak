/* Стартова економіка: справжні кліки із чистої гри, без підстановки стану. */
module.exports=async function openingEconomy(page,A){
  const p=await page(390,844,{hasTouch:true,isMobile:true,reducedMotion:"reduce"});
  try{
    p.setDefaultTimeout(6000);
    await p.clock.install();
    await p.reload();
    await p.clock.fastForward(12000);
    const dismiss=async ()=>{
      for(let i=0;i<8;i++){
        const b=p.locator('#dlg [data-a="dlgok"]').first();
        if(!await b.isVisible())break;
        await b.click();
      }
    };
    const click=async(selector)=>{for(let i=0;i<4;i++){await dismiss();try{await p.locator(selector).first().click({timeout:1500});return}catch(e){if(i===3)throw e}}};
    await click('[data-a="look"]');
    await click('#tabs [data-a="tab"][data-i="shore"]');
    const rack=p.locator('#main [data-a="driftRack"]');
    A(await rack.isVisible()&&!await rack.isEnabled(),'уловлювач видно до вогнища і до збору гілок');
    for(let i=0;i<2;i++){
      if(i)await p.clock.fastForward(1100);
      await click('#stage [data-a="gather"]');
    }
    A(await rack.isEnabled(),'дві гілки дозволяють поставити уловлювач');
    await rack.click();
    A(await p.evaluate(()=>!!s.f.driftRack&&!s.b.hearth&&s.r.wood<1),'уловлювач купився окремо до вогнища');
    A(await p.locator('#main').getByText(/Прибій приносить/).isVisible(),'видимий опис джерела плавника');
    await p.clock.fastForward(85000);
    A(await p.evaluate(()=>s.r.wood>=12&&s.r.ember===10),'плавник прибуває, жар до вогнища не накопичується');
    await click('#main [data-a="tab"][data-i="home"]');
    await click('#stage [data-k="hearth0"][data-a="bld"]');
    await p.clock.fastForward(3000);
    A(await p.evaluate(()=>s.b.hearth===1&&s.r.ember>10),'збудоване й забезпечене паливом вогнище дає жар');
    A(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'стартова економіка без горизонтальної прокрутки');
  }finally{await p.close()}
};
