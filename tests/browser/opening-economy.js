/* Стартова економіка: справжні кліки із чистої гри, без підстановки стану. */
module.exports=async function openingEconomy(page,A){
  for(const [width,height] of [[390,844],[1280,900]]){
    const p=await page(width,height,{hasTouch:width===390,isMobile:width===390,reducedMotion:"reduce"});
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
      const rack=p.locator('#stage [data-k="driftRack"][data-a="driftRack"]');
      A(await rack.isVisible()&&await rack.evaluate(e=>e.classList.contains('no')),'уловлювач видно на сцені маяка до збору гілок');
      await click('#tabs [data-a="tab"][data-i="shore"]');
      A(await p.locator('[data-a="driftRack"]').count()===0,'вкладка берега не має окремої картки чи дії уловлювача');
      for(let i=0;i<2;i++){
        if(i)await p.clock.fastForward(1100);
        await click('#stage [data-a="gather"]');
        // Подія натискання може припасти на проміжний кадр після перемикання.
        // Чекаємо фактичного збору, не підставляючи гілки в стан гри.
        if(!await p.evaluate(n=>s.c.gather>=n,i+1)){
          await p.clock.fastForward(1100);
          await click('#stage [data-a="gather"]');
        }
        await p.waitForFunction(n=>s.c.gather>=n,i+1);
      }
      await click('#stage [data-a="tab"][data-i="home"]');
      A(await rack.evaluate(e=>!e.classList.contains('no')),'дві гілки дозволяють поставити уловлювач на сцені');
      if(width===390)await rack.tap();else await rack.click();
      A(await p.evaluate(()=>!!s.f.driftRack&&!s.b.hearth&&s.r.wood<1),'уловлювач купився окремо до вогнища');
      A(await p.locator('#main').getByText(/прибій приносить/).isVisible(),'видимий опис джерела плавника');
      await p.clock.fastForward(85000);
      // Пасивний плавник має сам активувати креслення, без переходу між сценами.
      A(await p.evaluate(()=>s.r.wood>=12&&s.r.ember===10),'плавник прибуває, жар до вогнища не накопичується');
      await click('#stage [data-k="hearth0"][data-a="bld"]');
      await p.clock.fastForward(3000);
      A(await p.evaluate(()=>s.b.hearth===1&&s.r.ember>10),'збудоване й забезпечене паливом вогнище дає жар');
      A(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'стартова економіка без горизонтальної прокрутки');
      await dismiss();
      await click('#main [data-a="yardTrace"][data-i="rack"]');
      await p.waitForFunction(()=>!!s.yardRead?.rack);
      A(await p.locator('#dlg h2').innerText()==='Перший плавник','спостереження за власним бажанням');
      await dismiss();
      await click('#foot .sett summary');
      await click('#foot [data-a="quietLessons"]');
      await click('#foot [data-a="keepStores"]');
      A(await p.evaluate(()=>s.keepStores&&s.quietLessons&&document.documentElement.scrollWidth<=innerWidth),'обидва перемикачі на екрані '+width);
      await p.reload();
      A(await p.evaluate(()=>s.keepStores&&s.quietLessons&&s.mom.filter(m=>m.ref==='yard:rack').length===1),'режим і спостереження після повернення');
    }finally{await p.close()}
  }
};
