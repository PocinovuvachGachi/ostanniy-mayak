/* P4.8.5: противники й території в інтерфейсі — 360/390/1280, дотик і клавіатура, без горизонтальної прокрутки й
   помилок консолі. Точки входу територій, картка трьох зон, урок у бою, план ворога (ОД, пунктир), мораль лише
   піктограмою без чисел, еліта, reload посеред бою. */
const fs=require('node:fs');
const path=require('node:path');
const hideToasts=require('./hide-toasts.js');
module.exports=async function enemies(page,assert){
  for(const width of [360,390,1280]){
    const touch=width<500,p=await page(width,touch?780:900,{hasTouch:touch});
    await p.emulateMedia({reducedMotion:'reduce'});
    await hideToasts(p);
    const press=async loc=>{for(let n=0;;n++){try{await p.waitForFunction(()=>!dirty,null,{timeout:3000});await loc.waitFor({state:'visible',timeout:3000});await loc.scrollIntoViewIfNeeded({timeout:3000});
      if(touch)await loc.tap({timeout:3000});else{await loc.focus({timeout:3000});await p.keyboard.press('Enter')}break}catch(e){if(n>=3)throw e}}await p.waitForTimeout(120)};
    const get=(a,i)=>p.locator(`[data-a="${a}"]${i===undefined?'':`[data-i="${i}"]`}`).first();
    const fits=label=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth).then(ok=>assert(ok,label+' без горизонтальної прокрутки '+width));
    const shot=name=>process.env.P485_ART?(fs.mkdirSync(process.env.P485_ART,{recursive:true}),p.screenshot({path:path.join(process.env.P485_ART,name+'-'+width+'.png'),fullPage:true})):null;
    // Герой етапу I після Горпини й оглядової: відкриті калюжі, гнізда, сіті й Межа Мли (І), відплив.
    await p.evaluate(()=>{
      s=fresh();s.lastAct=Date.now();Object.assign(s.f,{crab1:1,looked:1,zinovii:1,horpyna:1,drown1:1,tideSeen:1,deckSeen:1});s.tabs.hero=1;s.tabs.shore=1;s.floors.work=1;s.floors.gallery=1;
      s.tideEpoch=Date.now()-(TIDE_LOW_START+30)*1000;s.nv.bag=1;s.nv.arms=1;giveI('club');act('equip','club');s.h.lvl=4;s.h.hp=maxHP();
      s.bdSeen=Object.fromEntries(BD.map(b=>[b.id,1]));s.rcSeen=Object.fromEntries(RC.map(r=>[r.id,1]));for(const k in TUT)if(!k.startsWith('foe'))tutRemember(k);s.tutPending=[];
      // Розділи й доби, що відкриваються цими прапорцями, — поза темою перевірки.
      for(let i=0;i<4;i++){checks();s.dlg=[]}s.tab='shore';s.localZone='';render()});
    for(const id of ['pools','nests','mist']){const e=p.locator(`#stage [data-k="tz:${id}"]`);assert(await e.count()===1,'точка входу на березі: '+id+' '+width);
      // Точку видно й ніщо її не перекриває.
      const free=await e.evaluate(el=>{el.scrollIntoView({block:'center',inline:'center'});const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,o=document.elementFromPoint(x,y);return!!o&&(o===el||el.contains(o))});
      assert(free,'точку '+id+' не перекрито '+width)}
    await fits('берег із територіями');await shot('shore');
    await press(p.locator('#stage [data-k="tz:pools"]'));
    let txt=await p.locator('.bpop').innerText();
    assert(/Прибережні калюжі/.test(txt)&&/I\. Мілкі калюжі/.test(txt)&&/II\. /.test(txt)&&/III\. Глибше/.test(txt),'картка трьох зон, III прихована до відкриття '+width);
    assert(/перемог тут: 0/.test(txt)&&!/\d+\s*з\s*\d+/.test(txt),'лічильник без «N з M» '+width);
    await fits('картка території');await shot('card');
    await press(p.locator('.bpop [data-a="terrGo"][data-i="pools:1"]'));
    assert(await p.evaluate(()=>!!s.cb&&s.cb.win==='T:pools:1'&&s.cb.u.every(u=>u.ai)),'бій території почався '+width);
    txt=await p.locator('#main').innerText();
    assert(/Нове: Ходи ворогів/.test(txt),'урок до першого застосування '+width);
    assert(/ОД 4/.test(txt)&&/наприкінці ходу:/.test(txt),'ОД і план ворога в панелі '+width);
    assert(await p.locator('.gfx line.fplan').count()>=1,'пунктир шляху ворога '+width);
    await fits('бій території');await shot('fight');
    await press(get('c_lesson'));assert(await p.evaluate(()=>!s.cb.lesson),'урок закрито '+width);
    // Мораль: лише піктограма, текст за фокусом; жодного числа моралі ніде в інтерфейсі.
    await p.evaluate(()=>{s.tutSeen.foeMorale=1;for(const u of s.cb.u){u.mor=77;u.hp=u.max=31}render()});
    const mor=p.locator('.foes .mor').first();assert(await mor.count()===1&&/Впевненість/.test(await mor.getAttribute('aria-label')),'піктограма моралі з текстом '+width);
    if(!touch){await mor.focus();assert(await p.evaluate(()=>document.activeElement.classList.contains('mor')),'піктограма моралі отримує фокус клавіатури '+width)}
    const all=await p.evaluate(()=>document.body.innerText+' '+[...document.querySelectorAll('[data-tip],[aria-label]')].map(e=>(e.dataset.tip||'')+(e.getAttribute('aria-label')||'')).join(' '));
    assert(!/77/.test(all),'число моралі ніде не показано '+width);
    // Еліта видима за назвою й окремою піктограмою.
    await p.evaluate(()=>{const u=s.cb.u[0];u.trait='hard';render()});
    assert(/Загартований/.test(await p.locator('.foes').innerText())&&await p.locator('.foes .eli').count()===1,'еліта: назва й піктограма '+width);
    // Reload посеред бою: план, мораль, еліта на місці.
    const before=await p.evaluate(()=>{save();return JSON.stringify(s.cb.u.map(u=>[u.t,u.x,u.y,u.mor,u.trait||'',u.int0&&u.int0.a]))});
    await p.reload();await p.waitForTimeout(400);
    assert(await p.evaluate(b=>!!s.cb&&JSON.stringify(s.cb.u.map(u=>[u.t,u.x,u.y,u.mor,u.trait||'',u.int0&&u.int0.a]))===b,before),'reload посеред бою зберігає план і стан ворогів '+width);
    await p.evaluate(()=>{fxBusy=0;render()});
    await press(get('c_end'));assert(await p.evaluate(()=>!s.cb||s.cb.round>=1),'хід завершено без помилок '+width);
    // Завершена III: видно «Завершено», кнопки бою немає.
    await p.evaluate(()=>{s.cb=null;s.dlg=[];const o=terrS('nests');o.w1=3;o.w2=2;o.done=1;s.tab='shore';popB='tz:nests';render()});
    txt=await p.locator('.bpop').innerText();assert(/Завершено/.test(txt)&&await p.locator('.bpop [data-a="terrGo"][data-i="nests:3"]').count()===0,'III завершена й не пропонується '+width);
    // Палуба «Мартина»: уламки й сховища.
    await p.evaluate(()=>{popB='';s.f.rats=1;s.localProgress.deck={openHatch:1};s.localZone='deck';render()});
    assert(await p.locator('#stage [data-k="tz:wrecks"]').count()===1&&await p.locator('#stage [data-k="tz:stash"]').count()===1,'точки входу на палубі '+width);
    await fits('палуба');await shot('deck');
    // Насичена сцена (збереження «Нового дому» + усі відкриття I): точки територій не перекривають жодної точки сцени.
    const zlib=require('zlib');
    for(const fx of ['open','play'])for(const zone of ['','deck','debris'])for(const ph of ['low','high','ebb','flood']){const raw=zlib.gunzipSync(fs.readFileSync(path.join(__dirname,'..','fixtures','new-home',fx+'.json.gz'))).toString();
      const bad=await p.evaluate(([raw,zone,ph])=>{const d=JSON.parse(raw);Date.now=(n=>()=>n)(d.ts);localStorage.setItem(KEY,raw);load();popB='';MG=null;s.dlg=[];s.cb=null;
        s.tab='shore';s.tideEpoch=Date.now()-(TIDE*20+({low:620,high:120,ebb:580,flood:880})[ph])*1000;
        // Найнасиченіший берег: багор із плавуном, граблі на обох ділянках, вудки, сушарня.
        Object.assign(s.f,{hook:1,rod:1,rodUp:1,wreck:1,dryRack:1});giveI('rake');Object.assign(s.rakeSand,{lastId:5,dry:{id:5,kind:'dry',reward:{wood:3}},wet:{id:4,kind:'wet',reward:{scrap:2}}});s.hookWater.pending={id:1,kind:'plank',reward:{wood:4}};s.f.seal=1;s.sealCyc=tideCyc();s.f.boat=1;s.ship={until:Date.now()+9e5,offers:OFFERS.slice(0,2),done:[]};
        s.flot={k:'barrel',until:Date.now()+9e5};s.f.fordDone=0;Object.assign(s.f,{crab1:1,drown1:1,siege1:1,horpyna:1,zinovii:1,rats:1,deckSeen:1,shellHint:1,shellShoal:1});s.floors.work=1;s.floors.gallery=1;
        s.h.ft.climber=1;s.localProgress.deck=Object.assign(s.localProgress.deck||{},{openHatch:1,planks:1});s.oneoff={};s.runes={};s.localZone=zone;render();
        if(zone&&localCurrent()!==zone)return['зона не відкрилась: '+zone];
        const B=[...document.querySelectorAll('#stage .scn button[data-k]')].map(e=>[e.dataset.k,e.getBoundingClientRect()]),out=[];
        for(const[a,r]of B)if(/^tz:/.test(a))for(const[o,q]of B)if(o!==a&&!(r.right<=q.left+1||q.right<=r.left+1||r.bottom<=q.top+1||q.bottom<=r.top+1))out.push(a+'×'+o);return out},[raw,zone,ph]);
      assert(!bad.length,'точки територій не перекривають сцену ('+fx+', '+(zone||'берег')+', '+ph+') '+width+' '+bad.join(' '))}
    // Візит Мирона: він уже перейшов брід і стоїть на сухому піску — не накладається ні на плиту Петрика, ні на інші точки.
    {const raw=zlib.gunzipSync(fs.readFileSync(path.join(__dirname,'..','fixtures','new-home','open.json.gz'))).toString();
      const r=await p.evaluate(raw=>{const d=JSON.parse(raw);Date.now=(n=>()=>n)(d.ts);localStorage.setItem(KEY,raw);load();popB='';MG=null;s.dlg=[];s.cb=null;s.tab='shore';s.localZone='';
        s.tideEpoch=Date.now()-(TIDE*20+620)*1000;s.f.crab1=1;s.shf='myronvisit';s.shfCyc=null;render();
        const B=[...document.querySelectorAll('#stage .scn button[data-k]')].map(e=>[e.dataset.k,e.getBoundingClientRect()]),out=[];
        const m=B.find(x=>x[0]==='shf:myronvisit');if(m)for(const[o,q]of B){const r=m[1];if(o!==m[0]&&!(r.right<=q.left+1||q.right<=r.left+1||r.bottom<=q.top+1||q.bottom<=r.top+1))out.push(o)}
        const during=[!!m,!B.some(x=>x[0]==='pk:a'),out];s.shf=null;render();return[...during,!!document.querySelector('#stage [data-k="pk:a"]')]},raw);
      assert(r[0]&&!r[1]&&!r[2].length,'Мирон на березі — без накладань, плита Петрика на місці '+width+' '+r[2].join(' '));assert(r[3],'після візиту плита Петрика знову доступна '+width)}
    // Покинуті сіті — у завалі уламків.
    await p.evaluate(()=>{s.localZone='debris';render()});assert(await p.locator('#stage [data-k="tz:nets"]').count()===1&&await p.locator('#stage [data-k="tz:o:tracks"]').count()===1,'сіті й сліди з води — у завалі уламків '+width);
    await p.close();
  }
};
