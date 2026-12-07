/* Ізольовані браузерні перевірки на збереженнях наскрізного проходження. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {gunzipSync} = require('node:zlib');
const {chromium, webkit} = require('playwright');

const base = process.env.BROWSER_GAME_URL || 'file://' + path.join(__dirname, '../../docs/index.html');
const out = process.env.P4710_ART;
const baseline = process.env.P4710_BASELINE === '1';
const engine = process.env.P4710_ENGINE === 'webkit' ? webkit : chromium;
const raw = name => gunzipSync(fs.readFileSync(path.join(__dirname, '../fixtures/p4710', name + '.json.gz'))).toString();
const noise = /ERR_TUNNEL|ERR_NAME_NOT_RESOLVED|ERR_INTERNET_DISCONNECTED|fonts\.g/;

(async () => {
  const browser = await engine.launch();
  try {
    const widths = baseline ? [390] : [360, 390, 1280];
    if (out) fs.mkdirSync(out, {recursive:true});
    for (const width of widths) {
      const touch = width < 500;
      const p = await browser.newPage({
        viewport:{width,height:900}, hasTouch:touch, serviceWorkers:'block',
        reducedMotion:width === 390 ? 'reduce' : 'no-preference'
      });
      p.setDefaultTimeout(5000);
      const errors = [];
      p.on('pageerror', error => errors.push(error.message));
      p.on('console', m => {if (m.type() === 'error' && !noise.test(m.text() + ' ' + m.location().url)) errors.push(m.text())});
      await p.goto(base);
      const restore = (name, action) => p.evaluate(({snapshot, action, audio}) => {
        const data = JSON.parse(snapshot);
        Date.now = () => data.ts;
        localStorage.setItem(KEY, snapshot);load();s.dlg=[];s.lastAct=Date.now();auS().on=audio;
        if (['shore','home'].includes(action)) act('tab',action);
        if (action==='card') {act('tab','journal');act('jt','shelf')}
        if (action==='hall') {act('tab','tower');act('tt','cut');act('zoneEnter','hall')}
        render();
      }, {snapshot:raw(name), action, audio:width === 390 ? 0 : 1});
      const fits = async name => assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ' ' + width);
      const shot = async name => {
        if (out && width === 390) await p.screenshot({path:path.join(out,name + '.png'),fullPage:true,style:'#toast { visibility:hidden }'});
      };
      const open = async () => {
        // Після відновлення цикл гри ще домальовує чергу змін (тости журналу) — чекаємо спокою, щоб кнопку не замінили.
        await p.waitForFunction(() => !dirty);await p.waitForTimeout(300);await p.waitForFunction(() => !dirty);
        const button = p.locator('.shelf-slot[data-i="medallion"]');
        await button.scrollIntoViewIfNeeded();
        if (width === 360) await button.tap();
        if (width === 390) await button.click();
        if (width === 1280) {await button.focus();await p.keyboard.press('Enter')}
        await p.locator('#art-h-medallion').waitFor();
        await fits('Картка');
      };
      await restore('explored','card');await open();
      await shot(baseline ? '01-medallion-before' : '02-medallion-after');
      if (!baseline) {
        assert.ok(await p.evaluate(() => Boolean(AU.ctx) === Boolean(auS().on)), 'WebAudio ' + width);
        assert.equal(await p.locator('[data-med-known]').count(),2);
        assert.ok(!(await p.locator('.art-detail').innerText()).includes('Патину можна зняти'));
        assert.equal(await p.evaluate(() => document.activeElement.id),'art-h-medallion');
        await restore('clean-back','card');await open();
        assert.equal(await p.locator('[data-med-known="face"]').count(),1);
        assert.equal(await p.locator('[data-med-known="back"]').count(),0);
        await shot('03-medallion-one-side');
        for (const [scene, file] of [['shore','04-late-shore'], ['hall','05-late-hall'], ['home','06-late-yard']]) {
          await restore('late',scene);
          const current = await p.evaluate(() => localCurrent() || s.tab);
          assert.equal(current,scene);
          await fits(scene);
          await shot(file);
        }
      }
      assert.deepEqual(errors,[], 'Консоль ' + width);
      await p.close();
    }
  } finally {
    await browser.close();
  }
  console.log('fails 0');
})().catch(error => {console.error('FAIL',error);console.log('fails 1');process.exitCode=1});
