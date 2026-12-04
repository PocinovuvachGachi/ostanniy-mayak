/* P4.7.9: реальний ввід, беззвучний берег і геометрія на трьох ширинах. */
const fs=require('fs');
const path=require('path');

module.exports=async function checkP479(page,A){
  const out=process.env.P479_ART;
  if(out)fs.mkdirSync(out,{recursive:true});
  for(const width of [360,390,1280]){
    const touch=width<500;
    const p=await page(width,820,{hasTouch:touch,isMobile:touch});
    await p.goto(new URL('?debug',p.url()).href);
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.addStyleTag({content:'#toast .tst {pointer-events:none}'});
    const scene=p.locator('#stage .scn.sh');
    const panel=p.locator('.shore-atmos');
    const get=(a,i)=>p.locator(`[data-a="${a}"]${i===undefined?'':`[data-i="${i}"]`}`);
    const hit=(locator)=>touch?locator.tap({timeout:5000}):locator.click({timeout:5000});
    const shot=async name=>{
      if(!out||width!==390)return;
      if(name!=='06-notes')await scene.evaluate(el=>scrollTo({top:scrollY+el.getBoundingClientRect().top-68,behavior:'instant'}));
      await p.screenshot({path:path.join(out,name+'.png'),style:'#toast,#dbg {visibility:hidden}'});
    };
    const debug=async (title)=>{
      await p.evaluate(title=>{
        const b=[...document.querySelectorAll('#dbg [data-dbg]')].find(btn=>btn.textContent===title);
        b.click();
      },title);
      const msg=await p.locator('#dbgMsg').textContent();
      A(msg.startsWith('Готово:'),'сценарій '+title+' '+width+' '+msg);
    };
    await p.evaluate(()=>{
      s=fresh();s.tab='shore';Object.assign(s.tabs,{shore:1,home:1,journal:1,tower:1,chron:1});
      s.lastAct=last=Date.now();s.dbgPh='y';s.dbgTide='low';s.b.hearth=1;
      s.audio={on:0,amb:0,mus:0,sfx:50};
      s.bdSeen=Object.fromEntries(BD.map(b=>[b.id,1]));s.rcSeen=Object.fromEntries(RC.map(r=>[r.id,1]));
      s.bts=Object.fromEntries(CH.flatMap(ch=>ch.beats.map(beat=>[beat[0],1])));s.chs=CH.map(ch=>ch.id);
      s.tutSeen=Object.fromEntries(Object.keys(TUT).map(k=>[k,1]));
      Object.assign(s.f,{looked:1,crab1:1,rod:1,rodUp:1,barrel:1,wreck:1,deckSeen:1,rats:1,hook:1,tideSeen:1,boat:1,
        zinovii:1,horpyna:1,fordSeen:1,dryRack:1,gullrack:1,seal:1,grotto:1,shellShoal:1,swallowMark:1});
      s.nh={look:1,offer:1,stage:4,lesson:1};s.pk={open:1};s.inv.kiddrawing=1;s.medallionCasts=30;
      s.ship={until:Date.now()+180000,offers:[],done:[]};
      giveI('rake');s.rakeSand.dry={id:1,kind:'dry'};s.rakeSand.wet={id:2,kind:'wet',cycle:tideCyc()};s.sealCyc=tideCyc();
      s.hookWater.pending={id:1,kind:'plank',reward:{wood:4}};s.shf='tracks';
      window.bellTones=[];const previous=auTone;
      auTone=(t,o)=>{if(o.f===392||o.f===621)bellTones.push(o.f);return previous(t,o)};
      render();
    });
    const noOverlap=async(label)=>{
      const overlap=await scene.evaluate(el=>{
        const controls=[...el.querySelectorAll('button[data-a],[data-sk="amb:petryk"]')];
        const target=el.querySelector('button[data-a="atmosObserve"]');
        if(!target)return ['бракує точки'];
        const r=target.getBoundingClientRect();
        return controls.filter(other=>{
          if(target===other)return false;
          const b=other.getBoundingClientRect();
          return Math.min(r.right,b.right)-Math.max(r.left,b.left)>.6&&Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top)>.6;
        }).map(e=>e.dataset.k||e.dataset.sk);
      });
      A(!overlap.length,label+' '+width+' '+overlap.join(','));
    };
    await debug('Явище: дзвін у тумані');
    A(await panel.getByRole('status').isVisible()&&(await panel.innerText()).includes('три віддалені удари'), 'текст дзвону без звуку '+width);
    A(await p.evaluate(()=>!AU.ctx&&!bellTones.length&&!atmosphereSeen('bell')&&Math.abs(shoreAtmosMist()-mlaV()-.24)<.001),'без автозапуску й без зміни Мли '+width);
    await shot('01-bell');
    await panel.locator(get('atmosObserve')).press('Enter',{timeout:5000});

    await debug('Явище: світіння хвиль');
    A(await scene.locator('.atmos-wave-still').isVisible()&&!await get('atmosObserve').count(),'статичні хвилі без дії '+width);
    await p.evaluate(()=>{localState('grotto').algae=1;render()});
    A((await panel.innerText()).includes('оглянутих водоростей'),'розпізнавання лише після огляду '+width);
    await shot('02-waves');

    await debug('Явище: морський силует');
    await noOverlap('силует не перекриває берегові точки');
    A(await scene.locator('[data-k="atmos:silhouette"] .obj').evaluate(el=>getComputedStyle(el).animationName==='none'),'силует статичний у reduced motion '+width);
    await p.evaluate(()=>{s.shf='signal';render()});
    await noOverlap('силует поруч зі старим сигналом');
    await shot('03-silhouette');
    await hit(scene.locator(get('atmosObserve')));

    await debug('Явище: рак-самітник');
    await noOverlap('рак поруч із сюжетними слідами');
    await p.evaluate(()=>{s.shf='poolcrab';s.shfCyc=tideCyc();s.f.fordDone=0;render()});
    await noOverlap('рак поруч із бойовою калюжею');
    await shot('04-hermit');
    await hit(scene.locator(get('atmosObserve')));
    A(await scene.locator('[data-sk="atmos:hermit"].retreat').count()===1,'рак ховається після явного огляду '+width);
    await p.evaluate(()=>{s.lastAct=Date.now();for(let i=0;i<16;i++)atmosphereTick(.25);render()});
    A(await scene.locator('[data-sk="atmos:hermit"]:not(.retreat)').count()===1,'рак виходить із мушлі '+width);

    await debug('Явище: сліди з моря');
    for(const event of ['drown1','poolcrab','gullrack','tracks','seal','myronvisit']){
      await p.evaluate(event=>{s.shf=event;s.shfCyc=SHF[event]?.lowWater?tideCyc():null;render()},event);
      await noOverlap('відбитки поруч із '+event);
    }
    await p.evaluate(()=>{s.shf='tracks';render()});
    await shot('05-trails');
    await hit(scene.locator(get('atmosObserve')));
    await p.reload();
    A(await p.evaluate(()=>topicFacts(ATMOS_TOPIC).length===3&&atmosphereSeen('hermit')&&!s.f.tracks&&s.shf==='tracks'),'три нотатки після reload, старі сліди незачеплені '+width);
    await hit(p.locator('#tabs').locator(get('tab','journal')));
    await hit(p.locator('#main').locator(get('jg','know')));
    await hit(p.locator('#main').locator(get('jt','notes')));
    await hit(p.locator('#main [data-a="noteOpen"][data-i="shoreObservations"]'));
    A(await p.locator('#note-h').innerText()==='Спостереження з берега','спостереження в чинному журналі '+width);
    await shot('06-notes');
    A(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&!AU.ctx),'без overflow і звукового контексту '+width);
    if(width===1280){
      await p.evaluate(()=>{
        window.fogNotes=[];const original=auTone;
        auTone=(t,o)=>{if(o.f===392)fogNotes.push(t);return original(t,o)};
        document.querySelector('#snd details').open=true;
      });
      await hit(p.locator('#sndOn'));
      await debug('Явище: дзвін у тумані');
      A(await p.evaluate(()=>auS().on&&!!AU.ctx&&fogNotes.length===3&&
        Math.abs(fogNotes[1]-fogNotes[0]-.78)<.001&&Math.abs(fogNotes[2]-fogNotes[0]-1.65)<.001),
      'три віддалені удари після ввімкнення звуку');
      await p.emulateMedia({reducedMotion:'no-preference'});
      await debug('Явище: світіння хвиль');
      A(await scene.locator('.atmos-wave-still').evaluate(e=>getComputedStyle(e).display==='none'),'у звичайному режимі працює спільний FX');
    }
    await p.close();
  }
};
