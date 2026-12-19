/* Перевірка фізичних точок і вводу P4.7.7. P477_ART — необов'язкова тека для знімків. */
const fs=require('fs');
const path=require('path');

module.exports=async function checkP477(page,A){
  const out=process.env.P477_ART;
  if(out)fs.mkdirSync(out,{recursive:true});
  for(const width of [360,390,1280]){
    const touch=width<500;
    const p=await page(width,width===360?760:900,{hasTouch:touch});
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.addStyleTag({content:'#toast .tst { pointer-events: none }'});
    const get=(a,i)=>p.locator(`[data-a="${a}"]${i===undefined?'':`[data-i="${i}"]`}`);
    const hit=(a,i)=>p.locator('#stage').locator(get(a,i));
    const click=async el=>touch?el.tap({timeout:5000}):el.click({timeout:5000});
    const shot=async name=>{if(out&&width===390)await p.screenshot({path:path.join(out,name+'.png'),fullPage:true,style:'#toast { visibility: hidden }'})};
    const fits=async label=>A(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),label+' '+width);
    await p.evaluate(()=>{
      s=fresh();s.lastAct=Date.now();s.tab='shore';s.dbgTide='low';s.b.hearth=1;
      Object.assign(s.tabs,{shore:1,hero:1,tower:1,journal:1,work:1});
      Object.assign(s.f,{looked:1,crab1:1,rod:1,wreck:1,tideSeen:1,horpyna:1});
      for(const id of ['spiral','pearl','ear'])odd(id,undefined,{popup:false});
      s.tab='journal';s.jt='shelf';s.dlg=[];s.lastNov=s.play;render();
    });
    for(const id of ['ear','pearl','spiral']){
      await p.locator('.shelf-slot[data-i="'+id+'"]').press('Enter');
      await get('shellInspect',id).press('Enter');
      await get('artBack').first().press('Enter');
    }
    await p.evaluate(()=>{s.tab='home';popB=NH_CARDS.horpyna;render()});
    await click(p.locator('#popl').locator(get('nhTalk','horpyna')));
    await click(get('nhAsk','horpyna:shells'));
    A(await p.evaluate(()=>s.f.shellHint===1),'справжня розмова з Горпиною '+width);
    await click(p.locator('#dlg').locator(get('dlgok')).first());
    await p.evaluate(()=>{s.tab='shore';popB='';render()});
    await fits('берег');await shot('01-прохід');
    await click(hit('shellPassLook'));
    const entry=hit('zoneEnter','shellShoal');
    if(touch)await click(entry);else{await entry.focus();await p.keyboard.press('Enter')}
    await fits('мілина');await shot('02-мілина');
    await click(hit('zoneAct','shellShoal:pool'));
    await click(hit('zoneAct','shellShoal:lair'));
    A(await p.evaluate(()=>!s.cb&&localCurrent()==='shellShoal'),'добровільна сутичка '+width);
    await shot('03-лігво');
    await click(hit('zoneAct','shellShoal:fight'));
    await p.evaluate(()=>{Math.random=()=>0;s.h.hp=25;fxBusy=0});
    await click(get('c_cell','4,3'));
    for(let i=0;i<2;i++){await p.evaluate(()=>{fxBusy=0});await click(get('c_end').first())}
    A(await p.locator('.shell-danger').count()>1,'видима фіксована зона '+width);
    await fits('бойова сітка');await shot('04-намір');
    const inspect=get('c_inspect'),report=p.locator('.cb-inspection');
    const read=async el=>touch?click(el):el.press('Enter');
    const combatState=()=>p.evaluate(()=>JSON.stringify([s.cb.hx,s.cb.hy,s.cb.ap,s.h.hp,s.cb.u[0].shellTarget]));
    const announced=await combatState();
    await read(inspect);await read(get('c_cell','4,3'));
    A((await report.innerText()).includes('Панцирник вдарить тут наприкінці ходу')&&await combatState()===announced,'огляд зони дотиком або Enter не коштує ОД '+width);
    await read(get('c_cell','2,3'));
    A(!(await report.innerText()).includes('Зона сильного удару'),'поза позначкою огляд не обіцяє удар '+width);
    await read(inspect);
    if(width===390){
      await p.evaluate(()=>save());await p.reload();await p.locator('.shell-danger').first().waitFor();
      A(await combatState()===announced,'зарезервована зона й стан бою після reload '+width);
      await p.evaluate(()=>{Math.random=()=>0});
    }

    await p.evaluate(()=>{s.dbgTide='high';fxBusy=0});
    await click(get('c_cell','2,3'));await click(get('c_end').first());
    A(await p.evaluate(()=>s.cb&&uArm(s.cb.u[0])===0),'вразливість і бій на повній воді '+width);
    await shot('05-вразливість');
    const bossHP=await p.evaluate(()=>{fxBusy=0;return s.cb.u[0].hp});
    await click(get('c_cell','4,3'));await click(get('c_atk').first());
    A(await p.evaluate(hp=>s.cb.u[0].hp<hp&&uArm(s.cb.u[0])===0,bossHP),'контрудар у справжньому вікні вразливості '+width);
    await p.evaluate(()=>{fxBusy=0});await click(get('c_end').first());
    await p.evaluate(()=>{giveI('oar');s.cb.u[0].hp=1;fxBusy=0;render()});
    await click(get('c_cell','4,3'));
    await click(get('c_atk').first());
    await p.locator('#dlg h2').waitFor({state:'visible',timeout:5000});
    await shot('06-перемога');
    await click(p.locator('#dlg').locator(get('dlgok')).first());
    await click(hit('zoneAct','shellShoal:trophy'));
    await shot('07-трофей');
    A(await p.evaluate(()=>s.odd.largeShell&&s.inv[SHELL_FRAGMENT]===1),'фрагмент і окрема мушля '+width);
    await click(p.locator('#dlg').locator(get('dlgok')).first());
    await click(hit('zoneBack','shellShoal'));
    await p.evaluate(()=>{s.medallionCasts=30;s.dbgTide='low';render()});
    await shot('11-відблиск');
    await click(hit('medGlintLook'));
    A(await p.evaluate(()=>s.odd.medallion===1),'відблиск на березі видав медальйон '+width);
    await click(p.locator('#dlg').locator(get('dlgok')).first());
    await p.evaluate(()=>{s.dlg=[];s.tab='tower';s.tt='work';s.floors.work=1;render()});
    await click(hit('bpop','wk:bench'));await click(p.locator('#popl').locator(get('medBench')));
    const surface=p.locator('[data-med-side]');
    A(await surface.count()===1,'очищення відкрито з верстака '+width);
    await fits('верстак');await shot('08-патина');
    const screen=await p.context().newCDPSession(p);
    // Після кожного жесту стан медальйона змінюється, і цикл гри (250 мс) перемальовує аркуш новим <img>.
    // Чекаємо цього перемальовування до виміру; прокрутка — у тому самому виклику, що й пошук елемента,
    // тож заміна вузла між пошуком і прокруткою неможлива (раніше: «Element is not attached to the DOM»).
    const settle=async ()=>{
      await p.waitForFunction(()=>!dirty,null,{timeout:3000});
      await surface.evaluate(el=>el.scrollIntoView({block:'nearest'}));
    };
    const stroke=async (from,to)=>{
      await settle();
      const point=async ([x,y])=>surface.evaluate((el,{x,y})=>{
        const r=el.getBoundingClientRect();
        return {x:r.left+x*r.width,y:r.top+y*r.height};
      },{x,y});
      let a=await point(from),b=await point(to);
      if(touch){
        // Вкладена прокрутка може змістити аркуш між виміром і touchStart.
        // Повторюємо лише дотик, який узагалі не дістався медальйона.
        for(let attempt=0;attempt<3;attempt++){
          await p.evaluate(()=>document.addEventListener('pointerdown',e=>{
            window.medTouchSurface=!!e.target.closest('[data-med-side]');
          },{once:true,capture:true}));
          await screen.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[a]});
          const start=await p.evaluate(()=>({hit:window.medTouchSurface,
            captured:!!medStroke?.el.hasPointerCapture(medStroke.pointer)}));
          if(start.hit){
            if(!start.captured)throw Error('Медальйон не захопив дотик '+width);
            break;
          }
          await screen.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
          if(attempt===2)throw Error('Дотик не дістався медальйона '+width);
          await settle();a=await point(from);b=await point(to);
        }
        for(let i=1;i<=7;i++)await screen.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{
          x:a.x+(b.x-a.x)*i/7,y:a.y+(b.y-a.y)*i/7
        }]});
        await screen.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      }else{
        await p.mouse.move(a.x,a.y);await p.mouse.down();await p.mouse.move(b.x,b.y,{steps:7});await p.mouse.up();
      }
    };
    for(const side of ['face','back']){
      await stroke([.24,.40],[.75,.40]);
      A(await p.evaluate(id=>s.medallion[id]===3,side),'реальний жест очистив верх '+side+' '+width);
      if(touch)await click(get('medClean'));else{await get('medClean').focus();await p.keyboard.press('Enter')}
      await stroke([.31,.69],[.71,.69]);
      A(await p.evaluate(id=>s.medallion[id]===15&&!medSideSeen(id),side),'поверхня чиста до явного огляду '+width);
      await click(get('medInspect'));
      await p.waitForFunction(id=>medSideSeen(id),side,{timeout:3500});
      if(side==='face')await click(get('medFlip'));
    }
    await fits('очищені сторони');await shot('09-очищення');
    await p.reload();
    await click(hit('bpop','wk:bench'));await click(p.locator('#popl').locator(get('medBench')));
    A(await p.evaluate(()=>medSideSeen('face')&&medSideSeen('back')),'огляди обох сторін після reload '+width);
    await click(get('noteOpen','medallion').first());
    A(await p.locator('#note-h').innerText()==='Мідний медальйон','перехід до нотаток '+width);
    A(await get('medClean').count()===0,'у журналі немає фізичного очищення '+width);
    await fits('нотатки');await shot('10-нотатки');
    await p.close();
  }
};
