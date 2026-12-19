/* Реальна Web Audio: жест, музична шина, бій/фон і збереження налаштувань. */
module.exports=async(page,A)=>{
  for(const [width,hasTouch] of [[390,true],[1280,false]]){
    const p=await page(width,844,{hasTouch});
    try{
      const press=el=>hasTouch?el.tap():el.click();
      const sound=p.locator('#snd summary'),music=p.locator('#sndMus');
      A(await p.evaluate(()=>!AU.ctx),'музика не запитує звук до першого жесту');
      await press(sound);
      await p.waitForFunction(()=>AU.ctx?.state==='running'&&AU.musNotes.size>0,{},{timeout:6500});
      const wave=()=>p.evaluate(async()=>{
        const an=AU.ctx.createAnalyser(),samples=new Float32Array(an.fftSize);
        AU.g.mus.connect(an);
        let peak=0;
        try{for(let i=0;i<8;i++){
          await new Promise(r=>setTimeout(r,55));an.getFloatTimeDomainData(samples);
          for(const x of samples)peak=Math.max(peak,Math.abs(x));
        }}finally{AU.g.mus.disconnect(an)}
        return peak;
      });
      const peak=await wave();
      A(peak>.001&&peak<.04,'тихий справжній сигнал музики, пік='+peak);
      A(await p.evaluate(()=>AU.musScene==='home'),'тема двору після входу');
      await press(music);
      await p.waitForFunction(()=>!AU.musScene&&AU.musNotes.size===0);
      A(await music.getAttribute('aria-pressed')==='false','окремий вимикач музики');
      A(await p.evaluate(()=>auS().on&&AU.g.sfx.gain.value>0&&AU.g.amb.gain.value>0),'звуки дій і море залишаються');
      await p.waitForFunction(()=>AU.g.mus.gain.value<.0003);
      A(await wave()<.0001,'при вимкненні замовкає також хвіст відлуння');
      await p.reload();
      A(await p.evaluate(()=>!AU.ctx&&!auS().musOn&&auS().on),'окремий стан музики зберігається після завантаження');
      await press(sound);
      await press(music);
      await p.waitForFunction(()=>AU.musNotes.size>0);
      await p.evaluate(()=>{
        s.tabs.shore=1;render();
        act('tab','shore');
      });
      await p.waitForFunction(()=>AU.musScene==='shore');
      A(await p.evaluate(()=>AU.musNotes.size===0),'на березі не продовжується фраза двору');
      await p.waitForFunction(()=>AU.musNotes.size>0);
      await p.evaluate(()=>{startFight('crab1','crab1');render()});
      await p.waitForFunction(()=>!AU.musScene&&AU.musNotes.size===0);
      await p.waitForFunction(()=>AU.g.mus.gain.value<.0003);
      A(await wave()<.0001,'у бою тиша на музичній шині');
      await p.evaluate(()=>{s.cb=null;render()});
      await p.waitForFunction(()=>AU.musNotes.size>0);
      await p.evaluate(()=>{
        Object.defineProperty(document,'hidden',{configurable:true,value:true});
        document.dispatchEvent(new Event('visibilitychange'));
      });
      A(await p.evaluate(()=>!AU.musScene&&AU.musNotes.size===0),'перехід у фон скасовує фразу відразу');
      await p.evaluate(()=>{
        delete document.hidden;
        document.dispatchEvent(new Event('visibilitychange'));
      });
      await p.waitForFunction(()=>AU.musNotes.size>0);
      A(await p.evaluate(()=>AU.musT>AU.ctx.currentTime+8),'повернення починає нову фразу, а не відтворює чергу');
    }finally{await p.close()}
  }
};
