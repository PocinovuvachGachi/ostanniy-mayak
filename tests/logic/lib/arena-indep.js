/* P4.8.7.2: незалежна перевірка згенерованих арен. Окрема реалізація правил поля з ТЗ #227 і чинних правил руху:
   не викликає код гри (ні costMap, ні los, ні arenaCheck). Отримує прості дані: карту, героя, позиції, вид руху.
   Повертає масив порушень (порожній — усе гаразд). */
const SIZE = { 1: [[9, 11], [7, 7]], 2: [[11, 13], [7, 9]], 3: [[11, 15], [9, 9]], 4: [[13, 15], [9, 9]] };
const WOLF = [[0, 1], [0, -1], [1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const N8 = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) N8.push([dx, dy]);
function check(L, foes, opt = {}) {
  const bad = [], map = L.map, H = map.length, W = map[0].length, n = foes.length;
  const at = (x, y) => x >= 0 && y >= 0 && x < W && y < H ? map[y][x] : null;
  const block = t => t === '#' || t === '+' || t === null;
  const cheb = (a, b, c, d) => Math.max(Math.abs(a - c), Math.abs(b - d));
  if (!map.every(r => r.length === W && /^[.~fvpmr+#E]+$/.test(r))) return ['алфавіт або форма'];
  if (!(W % 2) || !(H % 2)) bad.push('парність');
  if (!opt.big) { const [[w0, w1], [h0, h1]] = SIZE[Math.min(4, n)]; if (W < w0 || W > w1 || H < h0 || H > h1) bad.push('розмір ' + W + '×' + H); }
  else if (W > 25 || H > 17) bad.push('розмір 25×17');
  const E = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (map[y][x] === 'E') E.push([x, y]);
  if (E.length !== 1) bad.push('кількість виходів ' + E.length);
  const [ex, ey] = E[0] || [-9, -9];
  if (!(ex === 0 || ey === 0 || ex === W - 1 || ey === H - 1) || ((ex === 0 || ex === W - 1) && (ey === 0 || ey === H - 1))) bad.push('вихід не на краю або в куті');
  const [hx, hy] = L.h;
  if (at(hx, hy) !== '.') bad.push('герой не на сухій чистій землі');
  const occ = new Set([hx + ',' + hy]);
  L.positions.forEach(([x, y], i) => {
    const t = at(x, y); if (t === null || block(t) || t === 'E') bad.push('ворог ' + i + ' на ' + t);
    if (occ.has(x + ',' + y)) bad.push('дубль позиції'); occ.add(x + ',' + y);
    if (cheb(x, y, hx, hy) < 3) bad.push('ворог біля героя');
  });
  const objects = new Set(),opaqueObjects=new Set();
  for (const {t,x,y} of L.objects || []) {
    const k=x+','+y;
    if(!['arenaCrate','arenaBoulder','arenaNet','barrel','arenaCargo','arenaRack'].includes(t)||at(x,y)!=='.'||cheb(x,y,hx,hy)<3||occ.has(k))bad.push('некоректний об’єкт');
    occ.add(k);objects.add(k);if(t==='arenaBoulder')opaqueObjects.add(k);
  }
  if (bad.length) return bad;
  const unitSet = extra => { const S = new Set([...objects,...L.positions.map(p => p.join(','))]); if (extra) S.add(extra.join(',')); return S; };
  // Крок героя: 8 напрямків, без зрізання кута крізь перешкоду, без зайнятих клітинок.
  const legal = (x, y, dx, dy, units, fly) => {
    const nx = x + dx, ny = y + dy, t = at(nx, ny); if (t === null) return false;
    if (!fly && block(t)) return false;
    if (!fly && dx && dy && (block(at(x + dx, y)) || block(at(x, y + dy)))) return false;
    return !units.has(nx + ',' + ny);
  };
  const steps = units => N8.filter(([dx, dy]) => legal(hx, hy, dx, dy, units)).length;
  if (steps(unitSet()) < 2) bad.push('мало кроків героя');
  const wolf = WOLF.map(([dx, dy]) => [hx + dx, hy + dy]).find(([x, y]) => { const t = at(x, y); return t !== null && !block(t) && t !== '~' && t !== 'E' && !unitSet().has(x + ',' + y); });
  if (!wolf) bad.push('немає місця вовкові'); else if (steps(unitSet(wolf)) < 2) bad.push('вовк замикає героя');
  // Дейкстра з цілими цінами: суша 1, вода й водорості 2 (пішим), літун — 1 над будь-якою клітинкою поля.
  const dij = (sx, sy, fly, units) => {
    const D = Array.from({ length: H }, () => Array(W).fill(Infinity)); D[sy][sx] = 0; const Q = [[0, sx, sy]];
    while (Q.length) {
      Q.sort((a, b) => a[0] - b[0]); const [d, x, y] = Q.shift(); if (d > D[y][x]) continue;
      for (const [dx, dy] of N8) {
        const nx = x + dx, ny = y + dy; if (!legal(x, y, dx, dy, units, fly)) continue;
        if (nx === hx && ny === hy && !(sx === hx && sy === hy)) continue;
        const nd = d + (fly ? 1 : at(nx, ny)==='r' ? 4 : at(nx, ny)==='p' ? 3 : ['~','v','m'].includes(at(nx, ny)) ? 2 : 1); if (nd < D[ny][nx]) { D[ny][nx] = nd; Q.push([nd, nx, ny]); }
      }
    }
    return D;
  };
  const U = unitSet(), DH = dij(hx, hy, false, U);
  if (wolf && !isFinite(dij(hx, hy, false, unitSet(wolf))[ey]?.[ex])) bad.push('вовк перекриває шлях до виходу');
  if (!isFinite(DH[ey]?.[ex])) bad.push('вихід недосяжний');
  // LOS за правилом гри: проміжні точки відрізка (4 на клітинку відстані), скеля й туман закривають.
  const los = (x0, y0, x1, y1) => {
    const k = cheb(x0, y0, x1, y1) * 4;
    for (let i = 1; i < k; i++) { const x = Math.round(x0 + (x1 - x0) * i / k), y = Math.round(y0 + (y1 - y0) * i / k);
      if ((x === x0 && y === y0) || (x === x1 && y === y1)) continue; const t = at(x, y); if (t === '#' || t === 'f' || opaqueObjects.has(x+','+y)) return false; }
    return true;
  };
  const appr = [];
  L.positions.forEach(([x, y], i) => {
    let best = Infinity;
    for (const [dx, dy] of N8) { const ax = x + dx, ay = y + dy, t = at(ax, ay); if (t === null || block(t) || U.has(ax + ',' + ay)) continue; best = Math.min(best, DH[ay][ax]); }
    if (!isFinite(best)) bad.push('ворог ' + i + ': немає досяжної клітинки атаки'); appr.push(best);
    const own = new Set(U); own.delete(x + ',' + y); own.add(hx + ',' + hy);
    const DE = dij(x, y, !!foes[i].fly, own);
    if (!N8.some(([dx, dy]) => { const t = at(hx + dx, hy + dy); return t !== null && !block(t) && isFinite(DE[hy + dy][hx + dx]); })) bad.push('ворог ' + i + ' не дістанеться героя');
    let ok = false; for (let yy = 0; yy < H && !ok; yy++) for (let xx = 0; xx < W && !ok; xx++) { const d = cheb(xx, yy, x, y);
      if (d >= 2 && d <= 6 && isFinite(DH[yy][xx]) && (!U.has(xx + ',' + yy)) && los(xx, yy, x, y)) ok = true; }
    if (!ok) bad.push('ворог ' + i + ': немає дальньої позиції');
  });
  const D0 = dij(hx, hy, false, objects);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!block(map[y][x]) && !objects.has(x+','+y) && !isFinite(D0[y][x])) { bad.push('ізольована клітинка ' + x + ',' + y); y = H; break; }
  if (Math.min(...appr) > 14) bad.push('довге зближення');
  return bad;
}
module.exports = { check };
