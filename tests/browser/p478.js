/* Реальні точки, пристрої вводу й насичені сцени P4.7.8. */
const fs=require('fs');
const path=require('path');

module.exports=async function checkP478(page,A){
  const out=process.env.P478_ART;
  if(out)fs.mkdirSync(out,{recursive:true});
  for(const width of [360,390,1280]){
    const touch=width<500;
    const p=await page(width,touch?820:900,{hasTouch:touch,isMobile:touch,timezoneId:'UTC'});
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.addStyleTag({content:'#toast .tst { pointer-events: none }'});
    const clock=async hour=>{
      await p.clock.setFixedTime(new Date('2026-12-04T'+hour+':00:00Z'));
      // Перевіряємо освітлення за годиною пристрою без пропуску справжнього ігрового часу.
      await p.evaluate(()=>{last=Date.now();s.lastAct=last;render()});
    };
    await clock('19');
    const get=(a,i)=>p.locator(`[data-a="${a}"]${i===undefined?'':`[data-i="${i}"]`}`);
    const hit=(a,i)=>p.locator('#stage').locator(get(a,i));
    const click=el=>el.click({timeout:5000});
    const close=()=>click(p.locator('#dlg').locator(get('dlgok')).last());
    let tabVisit=0;
    const tab=async i=>{
      const visit=++tabVisit;
      try{
        // Ці два повідомлення можуть прийти після завантаження підготовлених прапорців.
        // Гортаємо тільки їх, справжньою кнопкою, а не прибираємо діалоги самих секретів.
        const incidental=()=>p.evaluate(()=>{const d=s.dlg[0];return d?.k==='story'&&(d.chap&&d.no===2||d.title==='Настає доба Шхер')});
        const nav=p.locator('#tabs').locator(get('tab',i));
        for(let n=0;n<3;n++){
          if(await incidental()){await close();continue}
          try{await click(nav);return}catch(e){if(!await incidental())throw e}
        }
        throw Error('Не закрилися повідомлення про розділ 2');
      }
      catch(e){
        const state=await p.evaluate(()=>({tab:s.tab,localZone:s.localZone,tabs:s.tabs,dialogs:[...document.querySelectorAll('#dlg h2')].map(e=>e.textContent),combat:!!s.cb,dirty,popB,body:document.body.className}));
        throw Error('Перехід '+visit+' '+width+' у '+i+': '+JSON.stringify(state)+'; '+e.message);
      }
    };
    const shot=async (name,at=390)=>{if(out&&width===at)await p.screenshot({path:path.join(out,name+'.png'),style:'#toast { visibility: hidden }'})};
    const fits=async label=>A(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),label+' '+width);
    const talk=async (topic)=>{
      await click(hit('bpop','cl:zinovii'));
      await click(p.locator('#popl').locator(get('zinoviiTalk')));
      await click(get('zinoviiAsk','small-'+topic));
      await close();
      const card=p.locator('#popl .bpx');
      if(await card.count())await click(card);
    };
    const archive=async(id)=>{
      await p.evaluate(()=>{s.localZone='';s.tab='journal';s.jt='documents';popB='';jnReset();render();save()});
      await click(p.locator('.shelf-slot[data-i="'+id+'"]'));
    };
    const moveLight=async(x,y,kind)=>{
      if(kind==='keyboard'){
        await p.locator('.xl-h').focus();
        for(let i=0;i<Math.round((x-160)/18);i++)await p.keyboard.press('Shift+ArrowRight');
        for(let i=0;i<Math.round((75-y)/6);i++)await p.keyboard.press('ArrowUp');
        return;
      }
      const sc=p.locator('#stage .scn');
      // Після прокрутки прив'язка сторінки може ще посунути сцену. Вимірюємо
      // обидві точки в одному кадрі й перевіряємо, куди справді потрапить ввід.
      const points=()=>sc.evaluate(async (sc,{x,y})=>{
        sc.scrollIntoView({block:'center',behavior:'instant'});
        let hit='';
        const measure=()=>{
          const h=sc.querySelector('.xl-h');
          if(!h)return null;
          const r=sc.getBoundingClientRect(),b=h.getBoundingClientRect();
          const from={x:b.x+b.width/2,y:b.y+b.height/2};
          const to={x:r.x+sc.clientLeft+sc.clientWidth*x/320,y:r.y+sc.clientTop+sc.clientHeight*y/150};
          const origin=document.elementFromPoint(from.x,from.y),target=document.elementFromPoint(to.x,to.y);
          hit=`(${innerWidth}px, ${sc.dataset.xlin||'початковий ввід'}, ${getComputedStyle(h).pointerEvents}, ${origin?.className} → ${target?.className})`;
          if(!sc.contains(origin)||!sc.contains(target))return null;
          return {from,to};
        };
        const deadline=performance.now()+5000;
        let previous=null;
        while(performance.now()<deadline){
          await new Promise(requestAnimationFrame);
          const current=measure();
          if(previous&&current&&JSON.stringify(previous)===JSON.stringify(current))return current;
          previous=current;
        }
        throw Error('Не вдалося навести ввід у видиму сцену '+sc.dataset.scn+' '+hit);
      },{x,y});
      if(kind==='mouse'){const {to}=await points();await p.mouse.move(to.x,to.y,{steps:8});return}
      const screen=await p.context().newCDPSession(p);
      // elementFromPoint описує кадр вимірювання. Поки команда доходить до
      // Chromium, прокрутка або touch hit-testing можуть дати іншу ціль.
      await p.evaluate(()=>{
        window.lightPointerDown=e=>{
          if(e.pointerType==='touch')window.lightTouchTarget={
            handle:!!e.target.closest('.xl-h'),target:e.target.className,x:e.clientX,y:e.clientY
          };
        };
        document.addEventListener('pointerdown',window.lightPointerDown,true);
      });
      const dispatch=(type,point)=>screen.send('Input.dispatchTouchEvent',{
        type,touchPoints:point?[{x:Math.round(point.x),y:Math.round(point.y),id:1}]:[]
      });
      let touching=false;
      try{
        let gesture,lastMiss;
        for(let attempt=0;attempt<3;attempt++){
          const geometry=await points();
          await p.evaluate(()=>{window.lightTouchTarget=null});
          await dispatch('touchStart',geometry.from);touching=true;
          const start=await p.evaluate(()=>({
            target:window.lightTouchTarget,captured:!!XLP.drag?.el?.hasPointerCapture(XLP.drag.id)
          }));
          if(start.target?.handle){
            if(!start.captured)throw Error(`Пляма світла не захопила дотик: ${JSON.stringify(start)}`);
            gesture=geometry;break;
          }
          lastMiss={expected:geometry.from,actual:start.target};
          // Скасувати промах вводу до touchEnd, щоб випадково не активувати точку під плямою.
          await dispatch('touchCancel');touching=false;
        }
        if(!gesture)throw Error(`Дотик не дістався плями світла (${width}px): ${JSON.stringify(lastMiss)}`);
        const {from,to}=gesture;
        for(let i=1;i<=6;i++)await dispatch('touchMove',{
          x:from.x+(to.x-from.x)*i/6,y:from.y+(to.y-from.y)*i/6
        });
        await dispatch('touchEnd');touching=false;
      }finally{
        if(touching)await dispatch('touchCancel').catch(()=>{});
        await p.evaluate(()=>{document.removeEventListener('pointerdown',window.lightPointerDown,true)});
        await screen.detach();
      }
    };
    await p.evaluate(()=>{
      s=fresh();s.lastAct=Date.now();s.b.hearth=1;s.tab='tower';s.tt='cut';
      Object.assign(s.tabs,{shore:1,tower:1,journal:1});
      Object.assign(s.f,{looked:1,crab1:1,rod:1,barrel:1,wreck:1,hook:1,tideSeen:1,zinovii:1,horpyna:1});
      s.floors.hall=1;s.dbgTide='low';s.bdSeen={boom:1};s.lastNov=s.play;s.tutSeen=Object.fromEntries(Object.keys(TUT).map(k=>[k,1]));
      giveI('lamp');localEnter('hall');render();
    });
    await click(hit('zoneAct','hall:wallClue'));
    await click(get('xlTool','light'));
    await moveLight(288,44,width===360?'keyboard':touch?'touch':'mouse');
    await p.waitForFunction(()=>xlKnown('hall','wallScratch'),null,{timeout:5000});
    A(await p.evaluate(()=>!oddKnown('wallLetter')&&!hallP().wallScratch),'світло тільки виявляє '+width);
    await shot('01-wall-light');
    await click(get('xlTool','hands'));
    await click(hit('zoneAct','hall:wallScratch'));
    await click(hit('zoneAct','hall:wallLetter'));
    await archive('wallLetter');
    A(!(await p.locator('.art-detail').innerText()).includes('земля сама показує'),'непрочитаний лист приховано '+width);
    await click(get('artRead','wallLetter'));
    await tab('home');
    A(await hit('smallYard','shadowStone').count()===0,'смеркання не дає ранкової тіні '+width);
    if(width===1280){
      await clock('07');
      A(await p.evaluate(async ()=>{
        const shadow=document.querySelector('.small-dawn-shadow');
        const rock=document.querySelector('[data-k="small:shadowStone"] .obi');
        const tower=document.querySelector('[data-k="tower"] .obi');
        if(!shadow||!rock||!tower)return false;
        await Promise.all([shadow.decode(),rock.decode(),tower.decode()]);
        const alpha=(img)=>{
          const canvas=document.createElement('canvas');
          canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
          const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);
          const r=img.getBoundingClientRect();
          return (x,y)=>ctx.getImageData(Math.floor((x-r.left)/r.width*canvas.width),
            Math.floor((y-r.top)/r.height*canvas.height),1,1).data[3];
        };
        const cast=alpha(shadow),stone=alpha(rock),r=rock.getBoundingClientRect(),t=tower.getBoundingClientRect();
        const x0=t.left+t.width*.64,y0=t.bottom-t.height*.012;
        const x1=r.left+r.width*.45,y1=r.top+r.height*.52;
        return !!(alpha(tower)(x0,y0)&&stone(x1,y1)&&[0,.25,.5,.75,1].every(f=>cast(x0+(x1-x0)*f,y0+(y1-y0)*f)));
      }),'ранкова тінь без розриву з’єднує підніжжя маяка й видимий камінь');
      await shot('02-dawn',1280);
    }else await talk('shadow');
    await shot('02-shadow');
    await click(hit('smallYard','shadowStone'));await close();
    A(await p.evaluate(()=>s.r.coin===15&&s.inv.bandage===2&&oddKnown('shadowNote')),'схованка з монетами й бинтами '+width);

    await click(hit('smallYard','oldTree'));await talk('tree');
    await click(hit('smallYard','treeBox'));
    for(const id of ['treeVoyage','treeReturn']){await archive(id);await click(get('artRead',id))}
    await tab('home');
    await hit('smallYard','treeSign').press('Enter');
    A(await p.evaluate(()=>s.f.treeSign===1),'клавіатура лишає знак на дереві '+width);
    await shot('03-tree');

    await tab('shore');
    const ring=hit('manualPoint','ring');
    if(touch)await ring.tap({timeout:5000});else await click(ring);
    await click(get('xlTool','hook'));
    await click(ring);
    A(await p.evaluate(()=>manualHookTarget==='ring'&&!s.f.smallChest),'вибір цілі не видає скриньку '+width);
    await shot('04-hook');
    await hit('manualPull','ring').press('Enter');
    await p.evaluate(()=>{s.dbgTide='high';render()});
    await click(hit('smallShore','smallChest'));await close();
    A(await p.evaluate(()=>oddKnown('oldSounding')),'скринька лишилася на сухому пляжі '+width);
    await shot('05-chest');

    await p.evaluate(()=>{s.dbgTide='low';render()});
    await click(hit('smallShore','swallowBoard'));
    await click(hit('manualPoint','crate'));
    await click(get('xlTool','hook'));
    await click(hit('manualPoint','crate'));
    await click(get('manualPull','crate').first());
    await tab('home');await talk('swallow');await tab('shore');
    await click(hit('smallShore','swallowCargo'));
    await archive('swallowPlan');
    A(await p.evaluate(()=>oddKnown('swallowPlan')&&!smallRead('swallowPlan')),'креслення в архіві '+width);
    await click(get('artRead','swallowPlan'));
    await shot('06-archive');

    await tab('shore');
    // Справжній день у годиннику браузера. Вхід у затінок дає чинний відплив.
    await clock('13');
    await click(hit('zoneEnter','shoreNiche'));
    await click(hit('zoneAct','shoreNiche:glow'));
    await shot('07-blue-dark');
    await click(get('xlTool','light'));
    await moveLight(192,77,touch?'touch':'mouse');
    await p.waitForFunction(()=>blueContrast()&&!!document.querySelector('.blue-lit'),null,{timeout:5000});
    await shot('08-blue-light');
    await click(get('xlTool','hands'));
    A(await p.locator('.blue-lit').count()===0,'видимість повертається після вимкнення '+width);
    await click(hit('zoneAct','shoreNiche:blueAlgae'));
    await p.reload();
    A(await p.evaluate(()=>blueObserved()&&localCurrent()==='shoreNiche'&&!toolActive()),'повернення у нішу зі збереженими фактами '+width);
    await click(hit('zoneBack','shoreNiche'));
    await tab('home');
    await click(hit('bpop','cl:horpyna'));
    await click(p.locator('#popl').locator(get('nhTalk','horpyna')));
    await click(get('nhAsk','horpyna:blueLights'));await close();
    A(await p.evaluate(()=>s.f.blueHint===1),'Горпина пояснила спостереження '+width);
    await fits('звичайні сцени без overflow');

    // Пізній двір і берег. Порівняння геометрії стосується нових точок і всіх наявних кнопок.
    await p.evaluate(()=>{
      Object.assign(s.f,{rodUp:1,deckSeen:1,rats:1,hookUp:1,people:1,fordSeen:1,boat:1,schooner:1,
        dryRack:1,grotto:1,shellShoal:1,gullrack:1,seal:1});
      s.medallionCasts=30;
      s.ship={until:Date.now()+30000,offers:[],done:[]};s.r.wood=120;
      Object.assign(s.floors,{work:1,kitchen:1,study:1,gallery:1,lantern:1});
      for(const building of BD)building.show=()=>true;
      for(const id of Object.keys(BANC))s.b[id]=5;
      Object.assign(s.b,{hearth:5,house:4});s.pop=8;
      s.nh={look:1,offer:1,stage:4,party:1,lesson:1};s.pk={open:1,hint:1};s.inv.kiddrawing=1;
      s.inv.rake=1;s.rakeSand.dry={id:1,kind:'dry'};s.rakeSand.wet={id:2,kind:'wet',cycle:tideCyc()};
      s.sealCyc=tideCyc();s.dlg=[];popB='';storyCheck(false);render();
    });
    for(const scene of ['home','shore']){
      if(scene==='shore'){
        await p.evaluate(()=>{delete s.f.smallChest;delete s.f.swallowCrate;render()});
        await tab('shore');
      }
      const overlap=await p.evaluate(()=>{
        const buttons=[...document.querySelectorAll('#stage .scn button[data-a], #stage .scn [data-sk="amb:petryk"]')];
        const targets=buttons.filter(el=>el.dataset.k?.startsWith('small:')||el.dataset.i==='shoreNiche');
        const result=[];
        for(const target of targets){
          const a=target.getBoundingClientRect();
          for(const other of buttons){
            if(other===target)continue;
            const b=other.getBoundingClientRect();
            if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)
              result.push([target.dataset.k,other.dataset.k||other.dataset.sk]);
          }
        }
        return result;
      });
      A(!overlap.length,'точки '+scene+' '+width+' '+JSON.stringify(overlap));
      await fits('насичена сцена '+scene);
      await shot('09-'+scene);
    }
    await p.close();
  }
};
