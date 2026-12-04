/* Добровільний браузерний аудит P4.8.1. Знімки створюються лише з P481_ART. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {gunzipSync} = require('node:zlib');
const {spawnSync} = require('node:child_process');
const {chromium} = require('playwright');
const url = process.env.BROWSER_GAME_URL || 'file://' + path.join(__dirname, '../../docs/index.html');
const art = process.env.P481_ART;
const replay = spawnSync(process.execPath, [path.join(__dirname, '../sim/pace.js'), 'active', '400'], {
  env:{...process.env,TZ:'UTC',SEED:'1',SIMSNAP:'1',SIMMARTIN:'manual',SIMSECRETS:''},
  encoding:'utf8',maxBuffer:16*1024*1024,timeout:90000
});
assert.ifError(replay.error);
assert.equal(replay.status,0,replay.stderr);
const raw = replay.stdout.split('\n').filter(line=>line.startsWith('SNAP ')).map(line=>JSON.parse(line.slice(5)));
const shell = JSON.parse(gunzipSync(fs.readFileSync(path.join(__dirname, '../fixtures/p4710/fight.json.gz'))));
if(art)fs.mkdirSync(art,{recursive:true});

(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [360,390,1280]) {
      const touch = width===390;
      const p = await browser.newPage({viewport:{width,height:900},hasTouch:touch,
        reducedMotion:touch?'reduce':'no-preference',serviceWorkers:'block'});
      const errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      p.on('console',m=>{if(m.type()==='error'&&!/ERR_TUNNEL|ERR_NAME_NOT_RESOLVED|ERR_INTERNET_DISCONNECTED|fonts\.g/.test(m.text()+' '+m.location().url))errors.push(m.text())});
      await p.goto(url);
      const restore = snapshot=>p.evaluate(data=>{
        // Вставляємо бойовий зріз діагностики. raid спеціально не відновлюється через load().
        s=data;s.dlg=[];s.lastAct=Date.now();auS().on=0;setGrid(s.cb);render();
      },snapshot);
      const activate=async loc=>{
        if(width===360){await loc.focus();await p.keyboard.press('Enter')}
        else if(touch)await loc.tap();
        else await loc.click();
      };
      const shot=async name=>{
        await p.waitForFunction(()=>getComputedStyle(document.getElementById('cbin')).display==='none'||
          Number(getComputedStyle(document.getElementById('cbin')).opacity)<.02);
        await p.locator('.tac').screenshot({path:path.join(art,name),style:'#toast { visibility:hidden }'});
      };
      const cell=(x,y)=>p.locator('[data-a="c_cell"][data-i="'+x+','+y+'"]');
      for(const enc of ['rats','raid']){
        const snapshot=raw.find(e=>e.enc===enc&&!e.s.f.fordDone)?.s;
        assert.ok(snapshot,enc);
        await restore(snapshot);
        const v=await p.evaluate(()=>{
          const arena=document.querySelector('.arf'), unit=[...document.querySelectorAll('button.fo')][1];
          return {root:document.documentElement.scrollWidth, width:innerWidth, arena:arena.clientWidth,
            arenaContent:arena.scrollWidth, cell:Math.round(unit.getBoundingClientRect().width),
            title:unit.getAttribute('aria-label'), target:unit.dataset.i, ranged:!!s.eq.ranged};
        });
        await activate(p.locator('[data-a="c_cell"][data-i="'+v.target+'"]'));
        const after=await p.evaluate(()=>{
          const target=s.cb.u[s.cb.sel], el=document.querySelector('button.fo.sel');
          return {pos:target.x+','+target.y, focus:document.activeElement?.dataset?.i??null,
            selected:el?.getAttribute('aria-selected')??null, rangeLine:!!document.querySelector('line.own'),
            intentChip:!!el?.querySelector('.uin')};
        });
        assert.equal(after.pos,v.target);
        if(art&&enc==='raid'&&width===1280)await shot('03-raid-1280.png');
        console.log(JSON.stringify({width,enc,v,after}));
      }
      await restore(shell);
      const hero0=await p.evaluate(()=>[s.cb.hx,s.cb.hy]);
      await activate(cell(4,3));
      assert.notDeepEqual(await p.evaluate(()=>[s.cb.hx,s.cb.hy]),hero0);
      const end=p.locator('[data-a="c_end"]').first();
      for(let i=0;i<2;i++){
        if(!touch)await p.waitForFunction(()=>Date.now()>=fxBusy);
        await activate(end);
      }
      if(!touch)await p.waitForFunction(()=>Date.now()>=fxBusy);
      const danger=await p.locator('.shell-danger').count();
      assert.ok(danger>1);
      const shellA11y=await p.locator('.shell-danger').first().getAttribute('aria-label');
      assert.match(shellA11y,/Зона сильного удару/);
      if(art&&width!==1280)await shot(width===360?'01-shellback-360.png':'02-shellback-390.png');
      console.log(JSON.stringify({width,enc:'shellback',danger,a11y:shellA11y,errors}));
      assert.deepEqual(errors,[]);
      await p.close();
    }
  } finally {await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
