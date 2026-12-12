/* #224. Ловимо фактичний проміжний кадр CSS, а не подію після завершення FX. */
module.exports=async(page,A)=>{
  const p=await page(390,844,{hasTouch:true,deviceScaleFactor:2,reducedMotion:'no-preference'});
  const wait=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))));
  const init=async()=>{
    await p.evaluate(()=>{
      s=fresh();s.eq.weapon='oar';s.h.lvl=4;s.h.hp=maxHP();s.dlg=[];s.f.crab1=1;
      startFight('t_pools1','T:pools:1');const c=s.cb;
      c.map=Array(17).fill('.'.repeat(25));c.hx=12;c.hy=8;
      c.u=[mkUnit('crab',14,8,1),mkUnit('leech',1,1,1)];
      s.dlg=[];render();$('arena-view').scrollIntoView({block:'center'});
      window.matrix=()=>{const m=new DOMMatrixReadOnly(getComputedStyle($('gwrap')).transform);return [m.e,m.f,m.a*48]};
    });
    await wait();
  };
  await init();
  A(await p.evaluate(()=>{
    const c=s.cb,node=$('gwrap'),cam=arenaCamera;
    const title=$('main').querySelector('h2').textContent;
    c.round=2;render();
    if($('main').querySelector('h2').textContent===title)return false;
    c.round=0;render();
    if($('main').querySelector('h2').textContent!==title)return false;
    c.menu='Хід';render();
    if(node!==$('gwrap')||cam!==arenaCamera||!document.querySelector('.cb-context[aria-label="Хід"]:not([hidden])'))return false;
    c.menu='';c.ap=0;render();
    return node!==$('gwrap')&&cam!==arenaCamera&&!document.querySelector('.grid .re')&&
      !document.querySelector('.cb-context[aria-label="Хід"]:not([hidden])');
  }),'меню зберігає поле, а зміна досяжності оновлює його');
  await wait();
  const fire=await p.evaluate(()=>{
    const c=s.cb,u=c.u[1],view=matrix(),busy=fxBusy;
    const layers=[];
    const real=playFx;
    playFx=list=>{real(list);layers.push(...Array.from($('fxl').children,e=>e.className))};
    try{
      u.hp=6;c.fire=[{x:1,y:1,t:2}];
      envTurn(c);render();const hurt=u.hp===3&&u.hid;
      envTurn(c);render();
      return {hurt,dead:u.hp===0,layers,view,busy:busy===fxBusy};
    }finally{playFx=real}
  });
  await wait();
  A(fire.hurt&&fire.dead,'вогонь діє на засідку');
  A(!fire.layers.length&&fire.busy,'немає прихованих чисел, частинок, спрайта смерті й затримки');
  A(JSON.stringify(fire.view)===JSON.stringify(await p.evaluate(()=>matrix())),'вогонь у засідці не рухає камеру');
  await init();
  A(await p.evaluate(()=>{
    const c=s.cb,u=c.u[1];u.x=11;u.y=8;u.stun=1;
    c.fire=[{x:u.x,y:u.y,t:1}];envTurn(c);enemyAct(c,u);
    const types=c.fx.map(e=>e.t);render();
    const img=document.querySelector('#gwrap [data-i="11,8"] img');
    return !u.hid&&types.join()==='appear'&&img?.getAnimations().length>0&&!$('fxl').childElementCount;
  }),'справжнє розкриття показує появу без попереднього удару');
  await p.evaluate(()=>{
    window.actions=[];const original=act;
    act=(a,i)=>{if(a==='c_cell')actions.push(i);return original(a,i)};
  });
  const client=await p.context().newCDPSession(p);
  const touch=(type,...points)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({x,y,id}))});
  const near=(a,b)=>Math.abs(a-b)<.6;
  for(const kind of ['pan','pinch','tap']){
    await init();
    const state=await p.evaluate(async()=>{
      actions.length=0;
      const world=$('gwrap'),box=$('arena-view'),c=s.cb;
      const transition=new Promise(resolve=>world.addEventListener('transitionrun',()=>{
        const t=world.getAnimations().find(a=>a.transitionProperty==='transform');
        t.pause();t.currentTime=22;resolve();
      },{once:true}));
      playFx([{at:0,t:'shot',x0:0,y0:0,x1:11,y1:8,d:2000}]);
      await Promise.race([transition,new Promise((_,reject)=>setTimeout(()=>reject(Error('немає переходу')),2500))]);
      const rect=box.getBoundingClientRect(),mx=Math.round(rect.x+rect.width/2),my=Math.round(rect.y+rect.height/2);
      const id=document.elementFromPoint(mx,my).closest('[data-i]').dataset.i;
      return {m:matrix(),id,mx,my,x:mx-rect.x,y:my-rect.y,ap:c.ap,view:{...arenaCamera.v}};
    });
    const {m:[ox,oy,step],mx,my,x,y,view}=state;
    A(!near(ox,view.x)&&!near(step,view.p),'переривання під час зсуву й масштабу '+kind);
    if(kind==='tap'){
      await p.touchscreen.tap(mx,my);
      A(await p.evaluate(id=>actions.length===1&&actions[0]===id,state.id),'tap обирає клітинку показаного кадру');
      continue;
    }
    if(kind==='pan'){
      // Палець зупиняється перед відпусканням. Без цього миттєвий відрив у русі Chromium трактує як fling, а наступний tap,
      // що його гасить, не породжує click зовсім (5 з 15 прогонів; з утриманням — 0 з 15). Гра в цьому випадку click не отримує.
      await touch('touchStart',[mx,my]);await touch('touchMove',[mx+28,my+12]);
      await p.waitForTimeout(80);await touch('touchMove',[mx+28,my+12]);await p.waitForTimeout(80);
    }else{
      await touch('touchStart',[mx-36,my],[mx+36,my]);await touch('touchMove',[mx-45,my],[mx+45,my]);
    }
    await touch('touchEnd');await wait();
    const [X,Y,P]=await p.evaluate(()=>matrix());
    A(kind==='pan'?near(X,ox+28)&&near(Y,oy+12)&&near(P,step):
      near(P,step*1.25)&&near(X,x-(x-ox)*1.25)&&near(Y,y-(y-oy)*1.25),'без стрибка '+kind);
    A(await p.evaluate(ap=>!actions.length&&s.cb.ap===ap&&arenaCamera.v.mode==='manual',state.ap),'жест без дії '+kind);
    const cell=await p.evaluate(()=>{
      const r=$('arena-view').getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
      const b=document.elementFromPoint(x,y).closest('[data-i]'),q=b.getBoundingClientRect();
      return [q.x+q.width/2,q.y+q.height/2,b.dataset.i];
    });
    // Діагностика нестабільного збою в PR CI e2ab1f1: журнал вводу від tap до перевірки. При збої — той самий знімок
    // ще раз через 500 мс, щоб відрізнити запізнілий click від заблокованого чи втраченого. Асерт лишається негайним.
    await p.evaluate(()=>{const L=window.__tapLog=[],t0=performance.now(),T=()=>Math.round(performance.now()-t0);window.__g=$('gwrap');
      const k=e=>e?.closest?.('[data-i]')?.dataset.i||e?.id||e?.tagName||'?';
      for(const ev of ['pointerdown','pointerup','pointercancel','lostpointercapture','gotpointercapture','touchstart','touchend','touchcancel','click','contextmenu'])
        document.addEventListener(ev,e=>L.push([T(),ev,k(e.target),e.pointerType||'',e.detail??'',Math.round(e.timeStamp)]),true);
      document.addEventListener('click',e=>L.push([T(),'click-bubble',k(e.target),e.defaultPrevented]));
      window.__dirtyAt=dirty;});
    await p.touchscreen.tap(cell[0],cell[1]);
    const snap=()=>p.evaluate(()=>({actions:[...actions],log:window.__tapLog,v:{...arenaCamera.v},fxLeft:fxBusy-Date.now(),dirty,sameG:window.__g===$('gwrap'),tip:!!tipEl}));
    const s0=await snap(),okTap=s0.actions.length===1&&s0.actions[0]===cell[2];
    A(okTap,'перший tap після '+kind);
    if(!okTap){await p.waitForTimeout(500);console.log('DIAG tap-after-'+kind,JSON.stringify({cell,now:s0,later:await snap()}))}
  }
  await p.close();
};
