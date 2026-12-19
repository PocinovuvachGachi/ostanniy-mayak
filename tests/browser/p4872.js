/* P4.8.7.2: процедурні арени в інтерфейсі — 360/390/1280 і горизонтальний телефон, дотик і клавіатура.
   Передбойовий огляд: окрема кнопка, не перекриває «До бою», показує лише ділянку біля входу (пікселі далекої частини —
   лише «невідомість»), без витоку позицій чи типів клітинок у DOM. Огляд → reload → старт дає ту саму арену; камера
   й поле W×H; reload посеред бою — той самий стан; фон кешується з декоративним seed. P4872_ART=тека — знімки. */
const fs=require('node:fs'),path=require('node:path');
module.exports=async function arenas(page,assert){
  // Сіль 1 ставить єдиний вихід під героєм, на колишню першу позицію вовка.
  {
    const p=await page(390,844,{hasTouch:true});
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.addStyleTag({content:'#toast{display:none!important}'});
    const spot=await p.evaluate(()=>{
      s=fresh();s.lastAct=Date.now();Object.assign(s.f,{crab1:1,looked:1,tideSeen:1});s.tabs.hero=1;
      s.tab='shore';s.dbgTide='low';s.arenaSalt=1;
      s.wolf={g:1e9,hurt:0,lt:Date.now(),sat:Date.now()+3600e3,tr:[]};
      for(const k in TUT)tutRemember(k);s.tutPending=[];s.dlg=[];
      act('terrGo','pools:1');
      const c=s.cb;if(!c)return null;
      c.lesson='';const {x,y}=c.gen.entry,w=c.u.find(u=>u.t==='wolfpet');render();
      return {x,y,below:x===c.hx&&y===c.hy+1,wolf:!!w&&!(w.x===x&&w.y===y)};
    });
    assert(spot&&spot.below&&spot.wolf,'390: вовк не займає єдиний вихід під героєм');
    if(spot&&spot.wolf){
      await p.locator('#arena-view button[data-i="'+spot.x+','+spot.y+'"]').tap();
      await p.waitForFunction(({x,y})=>s.cb&&s.cb.hx===x&&s.cb.hy===y&&s.cb.round===0,spot,{timeout:4000});
      await p.locator('[data-a="c_flee"]').tap();
      assert(await p.evaluate(()=>!s.cb&&!terrS('pools').w1&&!terrS('pools').gen),'390: відступ до ходу ворогів без перемоги чи зміни циклу');
    }
    await p.close();
  }
  // Перша поверхня .3: візуальний шар, підказка, дотик і reload на 390 px.
  {
    const p=await page(390,844,{hasTouch:true});
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.addStyleTag({content:'#toast{display:none!important}'});
    const T=await p.evaluate(()=>{
      s=fresh();s.lastAct=Date.now();s.f.crab1=1;s.eq.weapon='oar';s.tabs.hero=1;
      for(const k in TUT)tutRemember(k);s.tutPending=[];s.dlg=[];
      const L=arenaGenerate({zone:'pools',rank:2,enc:ENC.t_pools2,seed:123,comp:'pools_branch'});
      startFight('t_pools2','T:pools:2',L);const c=s.cb;c.lesson='';s.dlg=[];
      const y=c.map.findIndex(r=>r.includes('v'));if(y<0)return null;
      const x=c.map[y].indexOf('v'),cost=heroMoveMap(c)[y][x];c.ap=cost;
      const plain=c.map.slice();plain[y]=plain[y].replace('v','.');
      const d=costMap({...c,map:plain},c.hx,c.hy,'walk')[y][x];
      // arenaBuf позначає масштаб PNG окремо; порівнюємо пікселі сирого растра.
      const withWeed=arenaBuf(c.a,c.map,c.gen),bare=arenaBuf(c.a,plain,c.gen),C=24;
      let pixels=0;for(let j=0;j<C;j++)for(let i=0;i<C;i++)if(withWeed.p[(y*C+j)*withWeed.W+x*C+i]!==bare.p[(y*C+j)*bare.W+x*C+i])pixels++;
      render();return{x,y,cost,d,pixels};
    });
    assert(T&&Number.isFinite(T.cost)&&T.cost===T.d+1&&T.pixels>0,'390: водорості видно і враховано у вартості маршруту');
    if(T){
      const cell=p.locator('#arena-view button[data-i="'+T.x+','+T.y+'"]');
      assert((await cell.getAttribute('aria-label')).startsWith('Водорості')&&(await cell.getAttribute('data-tip')).includes('Дійдеш за '+T.cost+' ОД'),'390: назва і правильна ціна в підказці');
      await cell.tap();
      await p.waitForFunction(({x,y})=>s.cb&&s.cb.hx===x&&s.cb.hy===y&&s.cb.ap===0,T,{timeout:4000});
      await p.reload();
      assert(await p.evaluate(({x,y})=>s.cb&&s.cb.hx===x&&s.cb.hy===y&&s.cb.ap===0&&tileAt(s.cb,x,y)==='v',T),'390: позиція, ОД і водорості після reload');
    }
    await p.close();
  }
  // Рухоме укриття .3: окремий спрайт, ціна дії та реальне збереження з браузера.
  {
    const p=await page(390,844,{hasTouch:true});
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.addStyleTag({content:'#toast{display:none!important}'});
    const T=await p.evaluate(()=>{
      s=fresh();s.lastAct=Date.now();s.f.crab1=1;s.eq.weapon='oar';s.tabs.hero=1;
      s.h.a.int=4;s.h.trials={int:2};
      for(const k in TUT)tutRemember(k);s.tutPending=[];s.dlg=[];
      const L=arenaGenerate({zone:'stash',rank:2,enc:ENC.t_stash2,seed:123,comp:'stash_cargo'});
      startFight('t_stash2','T:stash:2',L);
      const c=s.cb,u=c.u.find(u=>u.t==='arenaCrate');c.lesson='';s.dlg=[];
      if(!u)return null;
      const D=heroMoveMap(c),x=u.x,y=u.y;u.hp-=3;c.ap=6;
      for(let hy=0;hy<c.map.length;hy++)for(let hx=0;hx<c.map[0].length;hx++){
        if(D[hy][hx]===Infinity||dist(hx,hy,x,y)!==1||tileAt(c,hx,hy)!=='.')continue;
        c.hx=hx;c.hy=hy;
        for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
          const sx=x+dx,sy=y+dy;
          if(!coverDestination(c,u,sx,sy)||dist(hx,hy,sx,sy)!==1)continue;
          foePlanAll(c);render();return{x,y,sx,sy};
        }
      }
      return null;
    });
    assert(!!T,'390: у схованці є досяжний ящик і безпечна клітинка для зміщення');
    if(T){
      const cell=(x,y)=>p.locator('#arena-view button[data-i="'+x+','+y+'"]');
      const box=cell(T.x,T.y),dest=cell(T.sx,T.sy);
      await box.locator('img.px').evaluate(img=>img.decode());
      assert((await box.getAttribute('aria-label')).includes('Дерев’яний ящик, міцність 9')&&(await box.getAttribute('data-tip')).includes('−20%'),'390: міцність і захист видно в підказці ящика');
      await p.locator('[data-a="c_menu"][data-i="Вміння"]').tap();
      await p.locator('[data-a="c_ab"][data-i="shiftCover"]').tap({timeout:5000});
      await p.waitForFunction(()=>s.cb?.mode==='shiftCover');
      assert((await dest.getAttribute('class')).split(' ').includes('re'),'390: легальна клітинка зміщення підсвічена');
      await dest.tap();
      const moved=({sx,sy})=>s.cb?.ap===4&&unitAt(s.cb,sx,sy)?.hp===9&&!!unitAt(s.cb,sx,sy)?.reinforced;
      await p.waitForFunction(moved,T,{timeout:4000});
      assert((await dest.getAttribute('data-tip')).includes('−25%'),'390: після зміщення показано закріплене укриття');
      await p.reload();
      assert(await p.evaluate(moved,T),'390: міцність, місце, захист та витрачені ОД після reload');
    }
    await p.close();
  }
  // Настил і брила в різних місцях: підказки, графіка, мобільний дотик та save.
  {
    const p=await page(390,844,{hasTouch:true});
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.addStyleTag({content:'#toast{display:none!important}'});
    const init=async mode=>p.evaluate(mode=>{
      s=fresh();s.lastAct=Date.now();s.f.crab1=1;s.eq.weapon='oar';s.tabs.hero=1;
      for(const k in TUT)tutRemember(k);s.tutPending=[];s.dlg=[];
      const zone=mode==='plank'?'wrecks':'nests',id='t_'+zone+'2';
      const L=arenaGenerate({zone,rank:2,enc:ENC[id],seed:123,comp:mode==='plank'?'wrecks_deck':'nests_boulders'});
      startFight(id,'T:'+zone+':2',L);const c=s.cb;c.lesson='';s.dlg=[];
      if(mode==='plank'){
        const y=c.map.findIndex(r=>r.includes('p'));if(y<0)return null;
        const x=c.map[y].indexOf('p'),cost=heroMoveMap(c)[y][x];c.ap=cost;
        const D=c.map.slice();D[y]=D[y].replace('p','.');
        const a=arenaBuf(c.a,c.map,c.gen),b=arenaBuf(c.a,D,c.gen),C=24;
        let pixels=0;for(let j=0;j<C;j++)for(let i=0;i<C;i++)if(a.p[(y*C+j)*a.W+x*C+i]!==b.p[(y*C+j)*b.W+x*C+i])pixels++;
        render();return{x,y,cost,pixels};
      }
      const u=c.u.find(v=>v.t==='arenaBoulder');if(!u)return null;
      render();return{x:u.x,y:u.y};
    },mode);
    const cell=({x,y})=>p.locator('#arena-view button[data-i="'+x+','+y+'"]');
    const T=await init('plank');
    assert(T&&Number.isFinite(T.cost)&&T.pixels>0,'390: настил видно на карті');
    if(T){
      const tip=await cell(T).getAttribute('data-tip');
      assert(tip.includes('крок коштує 3 ОД')&&tip.includes('Дійдеш за '+T.cost+' ОД'),'390: ціна настилу й повного маршруту');
      await cell(T).tap();
      await p.waitForFunction(({x,y})=>s.cb?.hx===x&&s.cb?.hy===y&&s.cb.ap===0,T,{timeout:4000});
      await p.reload();
      assert(await p.evaluate(({x,y})=>s.cb?.hx===x&&s.cb?.hy===y&&tileAt(s.cb,x,y)==='p',T),'390: позиція і настил збережені');
    }
    const B=await init('boulder');
    assert(!!B,'390: брила у Скелястих гніздах');
    if(B){
      const rock=cell(B);await rock.locator('img.px').evaluate(img=>img.decode());
      const tip=await rock.getAttribute('data-tip');
      assert(tip.includes('Міцність 28/28')&&tip.includes('Перекриває пряму')&&tip.includes('−40%'),'390: спрайт і фактичні властивості брили');
      await rock.tap();
      await p.waitForFunction(({x,y})=>s.cb?.u[s.cb.sel]===unitAt(s.cb,x,y),B,{timeout:4000});
      await p.reload();
      assert(await p.evaluate(({x,y})=>unitAt(s.cb,x,y)?.t==='arenaBoulder'&&unitAt(s.cb,x,y).hp===28,B),'390: брила збережена в активному бою');
    }
    await p.close();
  }
  // Окремі композиції .3: сіті не горять від зламу, бочка залишає чинний вогонь.
  for(const [zone,comp,t,label] of [
    ['nets','nets_cluster','arenaNet','Сплутані сіті'],
    ['wrecks','wrecks_hold','barrel','Бочка з олією'],
  ]){
    const p=await page(390,844,{hasTouch:true});
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.addStyleTag({content:'#toast{display:none!important}'});
    const T=await p.evaluate(({zone,comp,t})=>{
      s=fresh();s.lastAct=Date.now();s.f.crab1=1;s.eq.weapon='knife';s.h.hp=maxHP();s.tabs.hero=1;
      for(const k in TUT)tutRemember(k);s.tutPending=[];s.dlg=[];
      const id='t_'+zone+'2',L=arenaGenerate({zone,rank:2,enc:ENC[id],seed:123,comp});
      startFight(id,'T:'+zone+':2',L);const c=s.cb;c.lesson='';s.dlg=[];
      const u=c.u.find(v=>v.t===t);if(!u)return null;
      const to=t==='barrel'?arenaOilNeighbor(c,u.x,u.y):null;
      if(t==='barrel'&&!to)return null;
      for(const v of c.u)if(v!==u)v.stun=6;
      const D=heroMoveMap(c);
      for(let y=0;y<c.map.length;y++)for(let x=0;x<c.map[0].length;x++){
        if(!Number.isFinite(D[y][x])||dist(x,y,u.x,u.y)!==1||tileAt(c,x,y)!=='.')continue;
        c.hx=x;c.hy=y;c.ap=6;u.hp=t==='barrel'?3:4;Math.random=()=>0;foePlanAll(c);render();
        return{x:u.x,y:u.y,hp:u.hp,heroHP:s.h.hp,to};
      }
      return null;
    },{zone,comp,t});
    assert(!!T,'390: є досяжний об’єкт: '+label);
    if(T){
      const cell=p.locator('#arena-view button[data-i="'+T.x+','+T.y+'"]');
      await cell.locator('img.px').evaluate(img=>img.decode());
      const tip=await cell.getAttribute('data-tip');
      assert(tip.includes(label)&&tip.includes('Міцність '+T.hp+'/')&&(t==='barrel'?tip.includes('Вибухає'):tip.includes('−10%')),'390: властивості об’єкта в підказці: '+label);
      await cell.tap();
      await p.waitForFunction(({x,y})=>s.cb?.u[s.cb.sel]===unitAt(s.cb,x,y),T,{timeout:4000});
      await p.locator('[data-a="c_atk"]').tap();
      await p.waitForFunction(({x,y})=>s.cb&&!unitAt(s.cb,x,y),T,{timeout:4000});
      const aftermath=({x,y,heroHP,t})=>!!s.cb&&!unitAt(s.cb,x,y)&&(t==='barrel'?
        s.cb.fire.some(f=>f.x===x&&f.y===y)&&s.h.hp<heroHP:!s.cb.fire.length&&s.h.hp===heroHP);
      assert(await p.evaluate(aftermath,{...T,t}),'390: правильний наслідок удару: '+label);
      if(t==='barrel')assert((await cell.getAttribute('aria-label')).includes('Вогонь')&&
        (await cell.getAttribute('data-tip')).includes('3 шкоди наприкінці ходу ворогів'),'390: вогонь має окреме попередження про шкоду');
      const warning=t==='barrel'?p.locator('#arena-view button[data-i="'+T.to.join(',')+'"]'):null;
      if(warning){
        const tip=await warning.getAttribute('data-tip');
        assert(await warning.locator('.plank-mark').isVisible()&&tip.includes('Дошка димить')&&tip.includes('наприкінці наступного ходу'),'390: видно, куди піде вогонь, і є повний хід');
      }
      await p.reload();
      assert(await p.evaluate(aftermath,{...T,t}),'390: наслідок удару збережено: '+label);
      if(warning){
        assert(await warning.locator('.plank-mark').isVisible(),'390: попередження про вогонь після reload');
        const end=p.locator('.cb-primary [data-a="c_end"]');
        for(const round of [1,2]){
          await p.waitForFunction(()=>!s.cb?.eAnim||Date.now()>=fxBusy,null,{timeout:5000});
          await end.tap();
          await p.waitForFunction(n=>s.cb?.round===n,round,{timeout:5000});
          if(round===1)assert((await warning.getAttribute('data-tip')).includes('наприкінці цього ходу'),'390: відлік вогню оновився');
        }
        await p.waitForFunction(([x,y])=>s.cb?.fire.some(f=>f.x===x&&f.y===y&&f.oil===2),T.to,{timeout:4000});
        assert((await warning.getAttribute('aria-label')).includes('Вогонь'),'390: підсвічено активний вогонь замість попередження');
      }
    }
    await p.close();
  }
  // Завершальні поверхні й об’єкти .3: Мла, вантаж і рама.
  {
    const p=await page(390,844,{hasTouch:true});
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.addStyleTag({content:'#toast{display:none!important}'});
    const init=(zone,comp,t)=>p.evaluate(({zone,comp,t})=>{
      s=fresh();s.lastAct=Date.now();s.f.crab1=1;s.eq.weapon='knife';s.tabs.hero=1;
      s.h.a.str=7;s.h.trials={str:2,str7:2};
      for(const k in TUT)tutRemember(k);s.tutPending=[];s.dlg=[];
      const id='t_'+zone+'2',L=arenaGenerate({zone,rank:2,enc:ENC[id],seed:123,comp});
      startFight(id,'T:'+zone+':2',L);const c=s.cb;c.lesson='';s.dlg=[];
      const D=heroMoveMap(c);
      if(t==='m'){
        const y=c.map.findIndex(r=>r.includes('m'));if(y<0)return null;
        const x=c.map[y].indexOf('m'),cost=D[y][x],plain=c.map.slice();plain[y]=plain[y].replace('m','.');
        const a=arenaBuf(c.a,c.map,c.gen),b=arenaBuf(c.a,plain,c.gen),C=24;
        let pixels=0;
        for(let j=0;j<C;j++)for(let i=0;i<C;i++)if(a.p[(y*C+j)*a.W+x*C+i]!==b.p[(y*C+j)*b.W+x*C+i])pixels++;
        c.ap=cost;render();return{x,y,cost,pixels};
      }
      const u=c.u.find(u=>u.t===t);if(!u)return null;
      for(let y=0;y<c.map.length;y++)for(let x=0;x<c.map[0].length;x++){
        if(!Number.isFinite(D[y][x])||dist(x,y,u.x,u.y)!==1||tileAt(c,x,y)!=='.')continue;
        c.hx=x;c.hy=y;c.ap=6;u.hp=4;Math.random=()=>0;foePlanAll(c);render();return{x:u.x,y:u.y};
      }
      return null;
    },{zone,comp,t});
    const cell=({x,y})=>p.locator('#arena-view button[data-i="'+x+','+y+'"]');
    const M=await init('mist','mist_corr','m');
    assert(M&&M.pixels>0&&Number.isFinite(M.cost),'390: окремий вигляд згустків Мли '+JSON.stringify(M));
    if(M){
      const tip=await cell(M).getAttribute('data-tip');
      assert(tip.includes('Згустки Мли')&&tip.includes('огляд не закрито')&&tip.includes('Дійдеш за '+M.cost+' ОД'),'390: згустки відрізняються від туману, ціна маршруту');
      await cell(M).tap();
      await p.waitForFunction(({x,y})=>s.cb?.hx===x&&s.cb?.hy===y&&s.cb.ap===0,M,{timeout:4000});
      await p.reload();
      assert(await p.evaluate(({x,y})=>s.cb?.hx===x&&s.cb?.hy===y&&tileAt(s.cb,x,y)==='m',M),'390: позиція на згустку збережена');
    }
    for(const [zone,comp,t,label] of [
      ['wrecks','wrecks_hull','arenaCargo','Підвішений вантаж'],
      ['stash','stash_broken','arenaRack','Хитка рама'],
    ]){
      const T=await init(zone,comp,t);
      assert(!!T,'390: доступний об’єкт: '+label);
      if(!T)continue;
      await cell(T).locator('img.px').evaluate(img=>img.decode());
      assert((await cell(T).getAttribute('data-tip')).includes(label),'390: спрайт і підказка: '+label);
      if(t==='arenaRack'){
        await p.locator('[data-a="c_menu"][data-i="Вміння"]').tap();
        await p.locator('[data-a="c_ab"][data-i="breakCover"]').tap();
        await p.waitForFunction(()=>s.cb?.mode==='breakCover');
        assert((await cell(T).getAttribute('class')).split(' ').includes('re'),'390: рама підсвічена як ціль розбирання');
        await cell(T).tap();
      }else{
        await cell(T).tap();
        await p.waitForFunction(({x,y})=>s.cb?.u[s.cb.sel]===unitAt(s.cb,x,y),T,{timeout:4000});
        await p.locator('[data-a="c_atk"]').tap();
      }
      await p.waitForFunction(({x,y})=>s.cb&&!unitAt(s.cb,x,y),T,{timeout:4000});
      await p.reload();
      assert(await p.evaluate(({x,y})=>!!s.cb&&!unitAt(s.cb,x,y),T),'390: звільнений прохід зберігся: '+label);
    }
    await p.close();
  }
  // .4: важке влучання, попередження, повний хід на відхід і reload.
  {
    const p=await page(390,844,{hasTouch:true});
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.addStyleTag({content:'#toast{display:none!important}'});
    const T=await p.evaluate(()=>{
      s=fresh();s.lastAct=Date.now();s.f.crab1=1;s.eq.weapon='oar';s.tabs.hero=1;
      for(const k in TUT)tutRemember(k);s.tutPending=[];s.dlg=[];
      const L=arenaGenerate({zone:'wrecks',rank:2,enc:ENC.t_wrecks2,seed:123,comp:'wrecks_deck'});
      startFight('t_wrecks2','T:wrecks:2',L);const c=s.cb;c.lesson='';s.dlg=[];
      const y=c.map.findIndex(r=>r.includes('p')),x=c.map[y]?.indexOf('p');if(y<0)return null;
      const D=heroMoveMap(c);
      for(let hy=0;hy<c.map.length;hy++)for(let hx=0;hx<c.map[0].length;hx++){
        if(!Number.isFinite(D[hy][hx])||dist(hx,hy,x,y)!==1||tileAt(c,hx,hy)!=='.')continue;
        c.hx=hx;c.hy=hy;const u=c.u[0];u.x=x;u.y=y;u.hp=u.max=100;u.hid=0;c.sel=0;c.ap=12;
        for(const v of c.u)v.stun=6;
        Math.random=()=>0;foePlanAll(c);render();return {x,y};
      }
      return null;
    });
    assert(!!T,'390: є досяжний настил для потужного удару');
    if(T){
      const target=p.locator('#arena-view button[data-i="'+T.x+','+T.y+'"]');
      await p.locator('[data-a="c_heavy"]').tap();
      await p.waitForFunction(({x,y})=>!!s.cb&&arenaReactionAt(s.cb,x,y)?.due===2,T,{timeout:4000});
      assert(await target.locator('.plank-mark').isVisible()&&(await target.getAttribute('data-tip')).includes('наприкінці наступного ходу'),'390: видиме завчасне попередження');
      await p.reload();
      assert(await target.locator('.plank-mark').isVisible(),'390: позначка відновлена');
      const end=p.locator('.cb-primary [data-a="c_end"]');
      const pressEnd=async round=>{
        await p.waitForFunction(()=>!s.cb?.eAnim||Date.now()>=fxBusy,null,{timeout:5000});
        await end.tap();
        await p.waitForFunction(n=>s.cb?.round===n,round,{timeout:5000});
      };
      await pressEnd(1);
      assert((await target.getAttribute('data-tip')).includes('наприкінці цього ходу'),'390: один повний хід для відходу');
      await pressEnd(2);
      assert(await p.evaluate(({x,y})=>tileAt(s.cb,x,y)==='r'&&!arenaReactionAt(s.cb,x,y),T),'390: після відліку настил проламався рівно раз');
      await p.reload();
      assert(await p.evaluate(({x,y})=>tileAt(s.cb,x,y)==='r',T),'390: проламаний настил збережено');
      assert(await p.evaluate(()=>s.mom.filter(m=>m.ref==='tac:plank').length===1&&rChron().includes('Удар по нестійкому настилу')),'390: підтверджена комбінація є в літописі після reload');
    }
    await p.close();
  }
  // .4: приплив на окремій композиції, доступний прогноз і нова ціна клітинки.
  {
    const p=await page(390,844,{hasTouch:true});
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.addStyleTag({content:'#toast{display:none!important}'});
    await p.evaluate(()=>{
      s=fresh();s.lastAct=Date.now();s.f.crab1=1;s.eq.weapon='oar';s.tabs.hero=1;
      for(const k in TUT)tutRemember(k);s.tutPending=[];s.dlg=[];
      const L=arenaGenerate({zone:'pools',rank:2,enc:ENC.t_pools2,seed:123,comp:'pools_flood'});
      startFight('t_pools2','T:pools:2',L);s.cb.lesson='';s.dlg=[];
      for(const v of s.cb.u)v.stun=6;
      foePlanAll(s.cb);render();
    });
    const end=p.locator('.cb-primary [data-a="c_end"]');
    const next=async round=>{
      await p.waitForFunction(()=>!s.cb?.eAnim||Date.now()>=fxBusy,null,{timeout:5000});
      await end.tap();
      await p.waitForFunction(n=>s.cb?.round===n,round,{timeout:5000});
    };
    assert(await p.locator('.tide-warning').count()===0,'390: перед першою фазою ще немає підтоплення');
    await next(1);
    const T=await p.evaluate(()=>s.cb.reactions?.find(r=>r.kind==='tide'));
    assert(!!T,'390: після реального ходу з’явився прогноз на одну клітинку');
    if(T){
      const cell=p.locator('#arena-view button[data-i="'+T.x+','+T.y+'"]');
      const tip=await cell.getAttribute('data-tip');
      assert(await cell.locator('.plank-mark').isVisible()&&tip.includes('Підступає вода')&&tip.includes('наприкінці цього ходу')&&tip.includes('2 ОД'),'390: видно час і майбутню ціну кроку');
      await p.reload();
      assert((await cell.getAttribute('class')).includes('tide-warning'),'390: прогноз припливу відновлено після reload');
      await next(2);
      await p.waitForFunction(({x,y})=>tileAt(s.cb,x,y)==='~',T,{timeout:4000});
      assert((await cell.getAttribute('aria-label')).includes('Вода')&&!((await cell.getAttribute('class')).includes('tide-warning')),'390: вода замінила попередження');
      await p.reload();
      assert(await p.evaluate(({x,y})=>tileAt(s.cb,x,y)==='~'&&arenaStepCost(s.cb,'walk',false,x,y)===2&&foeStepC(s.cb,'walk',x,y)===2,T),'390: збережено затоплення й ціну кроку для героя та ШІ');
    }
    await p.close();
  }
  // .4: туман тимчасово перекриває огляд, але не рух.
  {
    const p=await page(390,844,{hasTouch:true});
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.addStyleTag({content:'#toast{display:none!important}'});
    await p.evaluate(()=>{
      s=fresh();s.lastAct=Date.now();s.f.crab1=1;s.eq.weapon='oar';s.tabs.hero=1;
      for(const k in TUT)tutRemember(k);s.tutPending=[];s.dlg=[];
      const L=arenaGenerate({zone:'mist',rank:2,enc:ENC.t_mist2,seed:123,comp:'mist_corr'});
      startFight('t_mist2','T:mist:2',L);s.cb.lesson='';s.dlg=[];
      for(const v of s.cb.u)v.stun=8;
      foePlanAll(s.cb);render();
    });
    const end=p.locator('.cb-primary [data-a="c_end"]');
    const next=async round=>{
      await p.waitForFunction(()=>!s.cb?.eAnim||Date.now()>=fxBusy,null,{timeout:5000});
      await end.tap();
      await p.waitForFunction(n=>s.cb?.round===n,round,{timeout:5000});
    };
    await next(1);await next(2);
    const T=await p.evaluate(()=>s.cb.reactions?.find(r=>r.kind==='fogRise'));
    assert(!!T,'390: прогноз туману з’явився після двох ходів');
    if(T){
      const cell=p.locator('#arena-view button[data-i="'+T.x+','+T.y+'"]');
      assert(await cell.locator('.plank-mark').isVisible()&&(await cell.getAttribute('data-tip')).includes('Перекриє огляд наприкінці цього ходу'),'390: прогноз повідомляє про втрату огляду, не про заборону руху');
      await p.reload();
      assert((await cell.getAttribute('class')).includes('fog-warning'),'390: прогноз збережено');
      await next(3);
      const fogTip=await cell.getAttribute('data-tip');
      assert((await cell.getAttribute('class')).includes('fogc')&&fogTip.includes('розвіється наприкінці наступного ходу'),'390: туман і строк дії видно');
      await p.reload();
      await next(4);
      assert((await cell.getAttribute('data-tip')).includes('розвіється наприкінці цього ходу'),'390: залишився рівно один хід');
      await next(5);
      assert(!(await cell.getAttribute('class')).includes('fogc')&&await p.evaluate(({x,y})=>tileAt(s.cb,x,y)==='.',T),'390: туман сам розсіявся');
    }
    await p.close();
  }
  // .4: короткий порив на відкритій мілині; позначки й фактичні витрати.
  {
    const p=await page(390,844,{hasTouch:true});
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.addStyleTag({content:'#toast{display:none!important}'});
    await p.evaluate(()=>{
      s=fresh();s.lastAct=Date.now();s.f.crab1=1;s.eq.weapon='oar';s.tabs.hero=1;
      for(const k in TUT)tutRemember(k);s.tutPending=[];s.dlg=[];
      const L=arenaGenerate({zone:'nets',rank:2,enc:ENC.t_nets2,seed:123,comp:'nets_shoal'});
      startFight('t_nets2','T:nets:2',L);s.cb.lesson='';s.dlg=[];
      for(const v of s.cb.u)v.stun=8;
      foePlanAll(s.cb);render();
    });
    const end=p.locator('.cb-primary [data-a="c_end"]');
    const next=async round=>{
      await p.waitForFunction(()=>!s.cb?.eAnim||Date.now()>=fxBusy,null,{timeout:5000});
      await end.tap();
      await p.waitForFunction(n=>s.cb?.round===n,round,{timeout:5000});
    };
    await next(1);
    await p.waitForFunction(()=>document.querySelectorAll('.wind-warning').length===2);
    assert((await p.locator('.wind-warning').first().getAttribute('data-tip')).includes('+1 ОД'),'390: видно смугу та майбутню ціну');
    await p.reload();
    assert(await p.locator('.wind-warning').count()===2,'390: прогноз вітру після reload');
    await next(2);
    await p.waitForFunction(()=>document.querySelectorAll('.wind-active').length===2);
    await p.reload();
    const T=await p.evaluate(()=>{
      const c=s.cb,[e,f]=c.reactions;
      for(const u of c.u)if((u.x===e.x&&u.y===e.y)||(u.x===f.x&&u.y===f.y))u.hp=0;
      c.hx=f.x;c.hy=f.y;c.ap=6;render();return {x:e.x,y:e.y};
    });
    const cell=p.locator('#arena-view button[data-i="'+T.x+','+T.y+'"]');
    assert((await cell.getAttribute('data-tip')).includes('Дійдеш за 2 ОД'),'390: порив відбивається в підказці руху');
    await cell.tap();
    await p.waitForFunction(({x,y})=>s.cb?.hx===x&&s.cb?.hy===y&&s.cb?.ap===4,T,{timeout:4000});
    await next(3);
    assert(await p.locator('.wind-active').count()===0,'390: вітер ущух за один хід');
    await p.close();
  }
  // .4: видимий прогноз падіння вантажу, збереження і вільний прохід.
  {
    const p=await page(390,844,{hasTouch:true});
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.addStyleTag({content:'#toast{display:none!important}'});
    const T=await p.evaluate(()=>{
      s=fresh();s.lastAct=Date.now();s.f.crab1=1;s.eq.weapon='knife';s.tabs.hero=1;
      for(const k in TUT)tutRemember(k);s.tutPending=[];s.dlg=[];
      const L=arenaGenerate({zone:'wrecks',rank:2,enc:ENC.t_wrecks2,seed:123,comp:'wrecks_hull'});
      startFight('t_wrecks2','T:wrecks:2',L);const c=s.cb;c.lesson='';s.dlg=[];
      const b=c.u.find(u=>u.t==='arenaCargo');
      for(const v of c.u)if(v!==b)v.stun=8;
      foePlanAll(c);render();
      return {x:b.x,y:b.y};
    });
    const end=p.locator('.cb-primary [data-a="c_end"]');
    const next=async round=>{
      await p.waitForFunction(()=>!s.cb?.eAnim||Date.now()>=fxBusy,null,{timeout:5000});
      await end.tap();
      await p.waitForFunction(n=>s.cb?.round===n,round,{timeout:5000});
    };
    await next(1);await next(2);
    const cell=p.locator('#arena-view button[data-i="'+T.x+','+T.y+'"]');
    assert((await cell.getAttribute('data-tip')).includes('Вантаж упаде наприкінці цього ходу')&&await p.locator('.cargo-warning').count()>1,'390: позначено вантаж і сусідню зону');
    await p.reload();
    assert((await cell.getAttribute('class')).includes('cargo-warning'),'390: відлік падіння збережено');
    await next(3);
    assert(await p.evaluate(({x,y})=>!unitAt(s.cb,x,y)&&canStand(s.cb,x,y,'walk'),T)&&await p.locator('.cargo-warning').count()===0,'390: вантаж упав, прогноз зник, прохід вільний');
    await p.close();
  }
  // .4: імпульс Мли не є туманом; прогрес і ефект переживають reload.
  {
    const p=await page(390,844,{hasTouch:true});
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.addStyleTag({content:'#toast{display:none!important}'});
    await p.evaluate(()=>{
      s=fresh();s.lastAct=Date.now();s.f.crab1=1;s.eq.weapon='oar';s.tabs.hero=1;
      for(const k in TUT)tutRemember(k);s.tutPending=[];s.dlg=[];
      const L=arenaGenerate({zone:'mist',rank:2,enc:ENC.t_mist2,seed:123,comp:'mist_ring'});
      startFight('t_mist2','T:mist:2',L);s.cb.lesson='';s.dlg=[];
      for(const v of s.cb.u)v.stun=8;
      foePlanAll(s.cb);render();
    });
    const end=p.locator('.cb-primary [data-a="c_end"]');
    const next=async round=>{
      await p.waitForFunction(()=>!s.cb?.eAnim||Date.now()>=fxBusy,null,{timeout:5000});
      await end.tap();
      await p.waitForFunction(n=>s.cb?.round===n,round,{timeout:5000});
    };
    await next(1);await next(2);
    const T=await p.evaluate(()=>s.cb.reactions.find(r=>r.kind==='mla'));
    const cell=p.locator('#arena-view button[data-i="'+T.x+','+T.y+'"]');
    const tip=await cell.getAttribute('data-tip');
    assert(tip.includes('огляд лишиться')&&tip.includes('до 3 фокусу'),'390: прогноз пояснює відмінність Мли від туману');
    await p.reload();
    assert((await cell.getAttribute('class')).includes('mla-warning'),'390: прогноз Мли відновлено');
    await p.evaluate(({x,y})=>{const c=s.cb;for(const u of c.u)if(u.x===x&&u.y===y)u.hp=0;c.hx=x;c.hy=y;c.focus=5;render()},T);
    await next(3);
    assert(await p.evaluate(({x,y})=>tileAt(s.cb,x,y)==='m'&&focusValue(s.cb)===2,T),'390: єдиний імпульс забрав 3 фокусу');
    await p.reload();
    assert((await cell.getAttribute('aria-label')).includes('Згустки Мли')&&!(await cell.getAttribute('class')).includes('fogc'),'390: видимий згусток без туману після reload');
    await p.close();
  }
  // .4: поле III справді отримує попередження та активний модифікатор.
  {
    const p=await page(390,844,{hasTouch:true});
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.addStyleTag({content:'#toast{display:none!important}'});
    await p.evaluate(()=>{
      s=fresh();s.lastAct=Date.now();s.f.crab1=1;s.eq.weapon='oar';s.tabs.hero=1;
      for(const k in TUT)tutRemember(k);s.tutPending=[];s.dlg=[];
      const L=arenaGenerate({zone:'stash',rank:3,enc:ENC.t_stash3,seed:123,comp:'stash_core'});
      startFight('t_stash3','T:stash:3',L);s.cb.lesson='';s.dlg=[];
      for(const v of s.cb.u)v.stun=8;
      foePlanAll(s.cb);render();
    });
    const end=p.locator('.cb-primary [data-a="c_end"]');
    const next=async round=>{
      await p.waitForFunction(()=>!s.cb?.eAnim||Date.now()>=fxBusy,null,{timeout:5000});
      await end.tap();
      await p.waitForFunction(n=>s.cb?.round===n,round,{timeout:5000});
    };
    assert(await p.locator('.wind-warning').count()===0,'390: немає завчасного розкриття протягу III');
    await next(1);
    await p.waitForFunction(()=>document.querySelector('.wind-warning'));
    assert((await p.locator('.wind-warning').first().getAttribute('aria-label')).includes('Насувається протяг'),'390: у вантажній коморі III з’явився прогноз протягу');
    await p.reload();
    await next(2);
    await p.waitForFunction(()=>document.querySelector('.wind-active'));
    assert((await p.locator('.wind-active').first().getAttribute('data-tip')).includes('+1 ОД'),'390: протяг III перейшов з прогнозу в дію');
    await p.reload();
    assert(await p.evaluate(()=>s.cb.arenaMod3==='wind'&&s.cb.reactions.some(e=>e.kind==='windOn')),'390: вибір і дія лишилися після reload');
    await next(3);
    assert(await p.locator('.wind-active').count()===0,'390: дія протягу III закінчується');
    await p.close();
  }
  // .4: ворог бачить вогонь, обходить його за тими самими ОД, що в прогнозі.
  {
    const p=await page(390,844,{hasTouch:true});
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.addStyleTag({content:'#toast{display:none!important}'});
    const T=await p.evaluate(()=>{
      s=fresh();s.lastAct=Date.now();s.f.crab1=1;s.eq.weapon='oar';s.tabs.hero=1;
      for(const k in TUT)tutRemember(k);s.tutPending=[];s.dlg=[];
      const L=arenaGenerate({zone:'wrecks',rank:2,enc:ENC.t_wrecks2,seed:123,comp:'wrecks_deck'});
      startFight('t_wrecks2','T:wrecks:2',L);const c=s.cb;c.lesson='';s.dlg=[];
      const u=c.u.find(q=>q.t==='crabArm');c.u=[u];
      c.map=['........','........','E.......','........','........'];
      c.hx=4;c.hy=2;u.x=2;u.y=2;u.hid=0;c.sel=0;u.focus=0;u.intDirty=0;
      u.int0={a:'a',hx:c.hx,hy:c.hy};c.seen=[c.hx,c.hy];
      const [x,y]=foePlan(c,u,foeV(c),u.int0).end;c.fire=[{x,y,t:3}];
      const plan=foeSimAll(c).get(u).plan;render();
      return {danger:[x,y],end:plan.end,hp:u.hp};
    });
    assert(T.danger.join()!==T.end.join(),'390: прогноз обходить клітинку з вогнем');
    await p.locator('.cb-primary [data-a="c_end"]').tap();
    await p.waitForFunction(()=>s.cb?.round===1);
    assert(await p.evaluate(({end,hp})=>s.cb.u[0].x===end[0]&&s.cb.u[0].y===end[1]&&s.cb.u[0].hp===hp,T),'390: виконано той самий безпечний маршрут без шкоди');
    await p.close();
  }
  // .5: огляд відділений від вибору цілі, руху та використання прийому.
  for(const width of [360,390]){
    const p=await page(width,844,{hasTouch:true});
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.addStyleTag({content:'#toast{display:none!important}'});
    const T=await p.evaluate(()=>{
      s=fresh();s.lastAct=Date.now();s.f.crab1=1;s.eq.weapon='oar';s.tabs.hero=1;
      for(const k in TUT)tutRemember(k);s.tutPending=[];s.dlg=[];
      const L=arenaGenerate({zone:'stash',rank:2,enc:ENC.t_stash2,seed:123,comp:'stash_cargo'});
      startFight('t_stash2','T:stash:2',L);const c=s.cb;c.lesson='';s.dlg=[];
      const b=c.u.find(u=>u.t==='arenaCrate'),u=c.u.find(u=>!isObj(u));
      u.hid=1;render();
      return {box:[b.x,b.y].join(','),boxName:EN[b.t].n,hidden:[u.x,u.y].join(','),name:EN[u.t].n,ap:c.ap,pos:[c.hx,c.hy].join(','),sel:c.sel};
    });
    const tool=p.locator('[data-a="c_inspect"]'),read=p.locator('.cb-inspection');
    const cell=i=>p.locator('#arena-view [data-a="c_cell"][data-i="'+i+'"]');
    await tool.tap();
    await cell(T.box).tap();
    assert((await read.innerText()).includes(T.boxName)&&await tool.getAttribute('aria-pressed')==='true',width+': видно опис ящика в режимі огляду');
    await cell(T.box).tap();
    assert(await p.evaluate(({ap,pos,sel})=>s.cb.ap===ap&&[s.cb.hx,s.cb.hy].join(',')===pos&&s.cb.sel===sel,T),width+': повторний дотик не атакував, не змінив ціль чи ОД');
    await cell(T.hidden).focus();
    await p.keyboard.press('Enter');
    assert(!(await read.innerText()).includes(T.name)&&(await read.innerText()).includes('Видимий маршрут'),width+': оглянута клавіатурою клітинка без спойлера');
    await p.reload();
    assert(await tool.getAttribute('aria-pressed')==='true'&&!(await read.innerText()).includes(T.name),width+': безпечний огляд відновився після reload');
    await tool.focus();await p.keyboard.press('Escape');
    assert(await tool.getAttribute('aria-pressed')==='false'&&await read.count()===0,width+': Escape повертає звичне керування');
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width+': немає горизонтального прокручування');
    await p.close();
  }
  // .5: видима причина блокування збігається з дозволом виконати дію.
  {
    const p=await page(390,844,{hasTouch:true});
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.addStyleTag({content:'#toast{display:none!important}'});
    await p.evaluate(()=>{
      s=fresh();s.lastAct=Date.now();s.f.crab1=1;s.eq.weapon='oar';s.eq.ranged='sling';s.tabs.hero=1;
      for(const k in TUT)tutRemember(k);s.tutPending=[];s.dlg=[];
      startFight('t_pools1','T:pools:1');const c=s.cb;c.lesson='';s.dlg=[];
      c.map=['........','........','E.......','........','........'];
      c.hx=1;c.hy=2;c.ap=0;const u=c.u[0];u.x=2;u.y=2;u.hid=0;c.u=[u];c.sel=0;render();
    });
    const say=p.locator('.cb-reason'),hit=p.locator('[data-a="c_atk"]'),shot=p.locator('[data-a="c_shoot"]');
    assert((await say.innerText()).includes('залишилося 0')&&await hit.getAttribute('aria-disabled')==='true'&&(await hit.getAttribute('aria-description')).includes('залишилося 0'),'390: точна причина браку ОД видно без наведення');
    await hit.focus();await p.keyboard.press('Enter');
    assert(await p.evaluate(()=>s.cb.ap===0&&!s.cb.fx.length),'390: заблокована дія не виконується з клавіатури');
    await p.evaluate(()=>{s.hand='ranged';s.cb.ap=6;s.cb.u[0].x=3;arenaWrite(s.cb,2,2,'#');render()});
    assert((await say.innerText()).includes('Перекрито лінію пострілу')&&await shot.getAttribute('aria-disabled')==='true','390: причина пострілу відповідає перешкоді');
    await p.evaluate(()=>{arenaWrite(s.cb,2,2,'.');Math.random=()=>0;render()});
    assert(await say.count()===0&&await shot.getAttribute('aria-disabled')===null,'390: при вільній лінії причина і блокування зникають');
    await shot.tap();await p.waitForFunction(()=>s.cb?.ap<6);
    await p.close();
  }
  // .5: один немодальний урок з'являється лише з першим прогнозом.
  {
    const p=await page(390,844,{hasTouch:true});
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.addStyleTag({content:'#toast{display:none!important}'});
    await p.evaluate(()=>{
      s=fresh();s.lastAct=Date.now();s.f.crab1=1;s.eq.weapon='oar';s.tabs.hero=1;
      for(const k in TUT)if(k!=='arenaWarnings')tutRemember(k);s.tutPending=[];s.dlg=[];
      const L=arenaGenerate({zone:'nets',rank:2,enc:ENC.t_nets2,seed:123,comp:'nets_shoal'});
      startFight('t_nets2','T:nets:2',L);s.cb.lesson='';s.dlg=[];
      for(const v of s.cb.u)v.stun=8;foePlanAll(s.cb);render();
    });
    const note=p.locator('.cb-arena-lesson'),end=p.locator('.cb-primary [data-a="c_end"]');
    assert(await note.count()===0,'390: урок не розкриває прийдешнього вітру');
    await end.tap();await p.waitForFunction(()=>s.cb?.round===1);
    assert(await note.count()===1&&(await note.innerText()).includes('Огляд')&&await p.evaluate(()=>s.dlg.length===0),'390: немодальний урок показано разом з першим прогнозом');
    await p.reload();assert(await note.count()===1,'390: активний урок відновлено');
    await p.locator('[data-a="c_inspect"]').tap();
    await note.locator('[data-a="c_arenaLesson"]').tap();
    assert(await note.count()===0&&await p.locator('.cb-inspection').count()===1,'390: закриття уроку не припиняє огляд');
    await p.reload();
    assert(await note.count()===0&&await p.evaluate(()=>tutIds().includes('arenaWarnings')),'390: урок не повернувся й доступний у довіднику');
    await p.locator('[data-a="c_inspect"]').tap();await end.tap();
    await p.waitForFunction(()=>s.cb?.round===2);
    assert(await p.locator('.wind-active').count()===2,'390: урок не завадив зіграти наступний хід');
    await p.close();
  }
  for(const [width,height] of [[360,780],[390,844],[844,390],[1280,900]]){
    const touch=width<900,p=await page(width,height,{hasTouch:touch});const tag=width+'×'+height;
    await p.emulateMedia({reducedMotion:'reduce'});await p.addStyleTag({content:'#toast{display:none!important}'});
    const press=async loc=>{for(let n=0;;n++){try{await p.waitForFunction(()=>!dirty,null,{timeout:3000});await loc.waitFor({state:'visible',timeout:3000});await loc.scrollIntoViewIfNeeded({timeout:3000});
      if(touch)await loc.tap({timeout:3000});else{await loc.focus({timeout:3000});await p.keyboard.press('Enter')}break}catch(e){if(n>=3)throw e}}await p.waitForTimeout(120)};
    const fits=label=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth).then(ok=>assert(ok,label+' без горизонтальної прокрутки '+tag));
    const shot=name=>process.env.P4872_ART?(fs.mkdirSync(process.env.P4872_ART,{recursive:true}),p.screenshot({path:path.join(process.env.P4872_ART,name+'-'+tag+'.png'),fullPage:false})):null;
    await p.evaluate(()=>{
      s=fresh();s.lastAct=Date.now();Object.assign(s.f,{crab1:1,looked:1,zinovii:1,horpyna:1,drown1:1,tideSeen:1,deckSeen:1});s.tabs.hero=1;s.tabs.shore=1;s.floors.work=1;s.floors.gallery=1;
      s.tideEpoch=Date.now()-(TIDE_LOW_START+30)*1000;s.nv.bag=1;s.nv.arms=1;giveI('club');act('equip','club');s.h.lvl=5;s.h.hp=maxHP();
      s.bdSeen=Object.fromEntries(BD.map(b=>[b.id,1]));s.rcSeen=Object.fromEntries(RC.map(r=>[r.id,1]));for(const k in TUT)tutRemember(k);s.tutPending=[];
      for(let i=0;i<4;i++){checks();s.dlg=[]}s.tab='shore';s.localZone='';terrS('pools').w1=2;render()});
    await press(p.locator('#stage [data-k="tz:pools"]'));
    const look=p.locator('.bpop [data-a="terrLook"][data-i="pools:2"]'),go=p.locator('.bpop [data-a="terrGo"][data-i="pools:2"]');
    assert(await look.count()===1&&await go.count()===1,'кнопки «Оглянути» й «До бою» '+tag);
    assert(await p.evaluate(()=>!terrS('pools').lay),'до огляду розкладки немає '+tag);
    if(width===390){
      await p.evaluate(()=>{s.inv.bandage=9;s.inv.net=4;render()});
      const open=p.locator('[data-a="terrPrep"][data-i="pools"]'),panel=p.locator('.terr-prep');
      await press(open);
      assert(await open.getAttribute('aria-expanded')==='true'&&(await panel.innerText()).includes('Бинт × 5'),'390: підготовку відкрито дотиком');
      const add=panel.locator('[data-i="pools:add:bandage"]'),rem=panel.locator('[data-i="pools:rem:bandage"]');
      await press(add);await press(rem);await press(add);
      assert(await p.evaluate(()=>s.inv.bandage===9&&s.belt.includes('bandage')&&!s.cb&&!terrS('pools').lay),'390: пояс змінюється, запас і стан бою ні');
      await fits('підготовка');await press(open);
      assert(await panel.count()===0,'390: панель можна згорнути');
    }
    await press(look);
    assert(await p.locator('.bpop .terr-look img').count()===1,'огляд показано '+tag);
    await p.waitForFunction(()=>{const i=document.querySelector('.terr-look img');return i&&i.complete&&i.naturalWidth>0},null,{timeout:3000});
    const L0=await p.evaluate(()=>JSON.stringify(terrS('pools').lay[2]));const L=JSON.parse(L0);
    const caption=p.locator('.bpop .terr-look figcaption'),summary=await caption.textContent();
    assert(summary.includes('Біля входу:')&&summary.includes('Далі не видно.'),'підпис окреслює межі огляду '+tag);
    assert(await caption.evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&el.scrollWidth<=el.clientWidth+1}),'підпис не обрізано '+tag);
    // Кнопки не перекриваються, картка вміщується.
    const over=await p.evaluate(()=>{const a=document.querySelector('.bpop [data-a="terrLook"][data-i="pools:2"]').getBoundingClientRect(),b=document.querySelector('.bpop [data-a="terrGo"][data-i="pools:2"]').getBoundingClientRect();
      return a.right>b.left+1&&b.right>a.left+1&&a.bottom>b.top+1&&b.bottom>a.top+1});
    assert(!over,'«Оглянути» не перекриває «До бою» '+tag);await fits('огляд');await shot('look');
    assert(await p.evaluate(()=>{const b=document.querySelector('.bpop').getBoundingClientRect();return b.left>=-1&&b.right<=innerWidth+1}),'картка в межах екрана '+tag);
    // Жодного витоку: ні позицій, ні видів ворогів, ні рядків карти в DOM/aria/title.
    const leak=await p.evaluate(L=>{const h=document.querySelector('.bpop').outerHTML,f=document.querySelector('.terr-look').outerHTML;
      return[...[L.map.join(''),L.map[Math.floor(L.map.length/2)],JSON.stringify(L.positions),L.meta.comp].filter(x=>h.includes(x)),...['Краб','краб','Панцирн','ворог','data-x','title='].filter(x=>f.includes(x))]},L);
    assert(!leak.length,'огляд без витоку '+leak.join('|')+' '+tag);
    // Пікселі: поза радіусом огляду — лише кольори «невідомості».
    const far=await p.evaluate(L=>new Promise(res=>{const img=document.querySelector('.terr-look img'),cv=document.createElement('canvas');cv.width=img.naturalWidth;cv.height=img.naturalHeight;const g=cv.getContext('2d');g.drawImage(img,0,0);
      const d=g.getImageData(0,0,cv.width,cv.height).data,C=cv.width/L.map[0].length,ok=new Set([gradeRGB('1','').join(),gradeRGB('2','').join()]),E=L.meta.entry;let bad=0,cells=0;
      for(let y=0;y<L.map.length;y++)for(let x=0;x<L.map[0].length;x++){if(Math.max(Math.abs(x-E.x),Math.abs(y-E.y))<=ARENA_LOOK_R)continue;cells++;
        for(let j=1;j<C-1;j++)for(let i=1;i<C-1;i++){const k=((y*C+j)*cv.width+x*C+i)*4;if(!ok.has([d[k],d[k+1],d[k+2]].join()))bad++}}res([cells,bad])}),L);
    assert(far[0]>0&&far[1]===0,'далека частина — невідома ('+far+') '+tag);
    const scout=p.locator('[data-a="terrScout"][data-i="pools:2"]'),scoutNote=p.locator('.terr-scout');
    let scoutText='';
    if(width===390){
      await press(scout);
      scoutText=await scoutNote.textContent();
      assert(await scout.getAttribute('aria-expanded')==='true'&&!!scoutText&&await p.evaluate(L0=>JSON.stringify(terrS('pools').lay[2])===L0,L0),'390: розвідка дотиком не змінює арену');
      assert(await p.locator('[data-a="terrScout"][data-i="pools:3"]').count()===0,'390: III без розвідки');
      await fits('розвідка');
    }
    // Повторний огляд, закриття картки, reload — та сама арена.
    await press(look);await press(look);
    await p.evaluate(()=>{popB='';render()});await press(p.locator('#stage [data-k="tz:pools"]'));
    assert(await p.evaluate(L0=>JSON.stringify(terrS('pools').lay[2])===L0,L0),'повтор і закриття картки — та сама арена '+tag);
    await p.evaluate(()=>save());await p.reload();await p.waitForTimeout(400);
    assert(await p.evaluate(L0=>JSON.stringify(terrS('pools').lay[2])===L0,L0),'reload — та сама арена '+tag);
    await p.evaluate(()=>{s.dlg=[];s.tab='shore';popB='tz:pools';render()});
    await press(look);
    assert(await caption.textContent()===summary,'reload і повторний огляд: той самий підпис '+tag);
    if(width===390){await press(scout);assert(await scoutNote.textContent()===scoutText,'390: розвідка після reload незмінна')}
    await press(go);
    if(width===390)assert(await p.evaluate(()=>s.cb?.beltN?.bandage===5&&s.inv.bandage===9),'390: після reload бій стартує з підготовленим поясом');
    const st=await p.evaluate(()=>({map:s.cb&&s.cb.map,h:s.cb&&[s.cb.hx,s.cb.hy],pos:s.cb&&s.cb.u.filter(u=>u.ai).map(u=>[u.x,u.y]),gen:s.cb&&s.cb.gen,cells:document.querySelectorAll('#arena-view button').length}));
    assert(JSON.stringify(st.map)===JSON.stringify(L.map)&&JSON.stringify(st.h)===JSON.stringify(L.h)&&JSON.stringify(st.pos)===JSON.stringify(L.positions),'старт = огляд '+tag);
    assert(st.cells===L.map.length*L.map[0].length&&st.gen&&st.gen.comp===L.meta.comp,'поле W×H і метадані в бою '+tag);
    assert(await p.evaluate(()=>Object.keys(PXC).some(k=>k.startsWith('ar3:pools:')&&k.includes(':gpools2:'+s.cb.gen.deco))),'фон кешується з декоративним seed '+tag);
    await p.evaluate(()=>{const c=s.cb;s.tutSeen.foeAP=1;c.lesson='';render()});
    await fits('бій на згенерованій арені');await shot('fight');
    assert(await p.locator('[data-camera]').count()>0&&await p.locator('.cb-controls').count()===1,'камера й керування '+tag);
    // Клавіатура: фокус на полі й активація клітинки (рух героя).
    if(!touch){const cell=p.locator('#arena-view button').first();await cell.focus();await p.keyboard.press('ArrowRight');assert(await p.evaluate(()=>document.activeElement&&document.activeElement.closest('#arena-view')!==null),'фокус клавіатури на полі '+tag)}
    // Reload посеред бою: той самий стан, без повторної генерації.
    const before=await p.evaluate(()=>{save();return JSON.stringify([s.cb.map,s.cb.hx,s.cb.hy,s.cb.gen,s.cb.u.map(u=>[u.t,u.x,u.y,u.hp])])});
    await p.reload();await p.waitForTimeout(400);
    assert(await p.evaluate(b=>!!s.cb&&JSON.stringify([s.cb.map,s.cb.hx,s.cb.hy,s.cb.gen,s.cb.u.map(u=>[u.t,u.x,u.y,u.hp])])===b,before),'reload посеред бою '+tag);
    await p.evaluate(()=>{fxBusy=0;s.cb=null;s.dlg=[];render()});
    await p.close();
  }
};
