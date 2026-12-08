const assert = require('node:assert/strict');
const {spawnSync} = require('node:child_process');
const path = require('node:path');

let fails = 0;
for (const mode of ['early', 'late', 'skip']) {
  try {
    const run = spawnSync(process.execPath, [path.join(__dirname, '../sim/pace.js'), 'active', '1800'], {
      encoding: 'utf8', timeout: 180000,
      env: {...process.env, TZ: 'UTC', SEED: '1', SIMSAVES: '', SIMSECRETS: mode, SIMHOME: mode === 'late' ? '1' : ''}
    });
    assert.ifError(run.error);
    assert.equal(run.status, 0, run.stderr);
    const line = run.stdout.split('\n').find(line => line.startsWith('AUDIT '));
    assert.ok(line, run.stdout.slice(-2000));
    const result = JSON.parse(line.slice(6));
    assert.deepEqual(result.failures, []);
    assert.equal(result.reunion, true);
    if (mode === 'skip') {
      assert.equal(result.won, true);
      assert.equal(result.chs, 10);
      assert.deepEqual(result.marks, {});
    } else {
      for (const id of ['lock', 'study', 'grot-catch', 'hook-ring', 'hook-crate', 'clean-face', 'clean-back', 'fight', 'navigator', 'atmos-after']) {
        assert.ok(result.marks[id] > 0, id);
      }
      assert.equal(result.casts, 30);
      // Порядок — за послідовністю подій (час округлено до 0,1 хв і може збігатися).
      const at = id => result.order.indexOf(id);
      assert.equal(at('study') < at('grot-catch'), mode === 'early');
      assert.equal(at('hook-ring') < at('hook-crate'), mode === 'early');
      if (mode === 'late') assert.equal(result.stage, 4);
    }
    console.log(`${mode} ${result.minutes} хв`, result.marks);
  } catch (error) {
    ++fails;
    console.error(`FAIL ${mode}`, error);
  }
}
console.log('fails', fails);
process.exitCode = fails ? 1 : 0;
