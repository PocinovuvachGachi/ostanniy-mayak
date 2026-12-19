/* P4.8.6 (#221): реальний маршрут нової гри штатними діями (pace, без debug): рубежі артефактів по одному, у сюжетному
   порядку; щільний відрізок Оглядова–облога не перевантажено; пізнє повернення після броду; пропуск — сюжет до броду
   без артефактів. Кожен рубіж — reload із перевіркою стану (у pace). */
const {spawnSync}=require('child_process'),path=require('path');
let fails=0;const A=(ok,m)=>{if(!ok){fails++;console.log('FAIL',m)}};
const run=(env,min,seed='1')=>{const r=spawnSync('node',[path.join(__dirname,'..','sim','pace.js'),'active',String(min)],{encoding:'utf8',timeout:300000,maxBuffer:64<<20,env:{...process.env,TZ:'UTC',SEED:seed,SIMCHECK:'1',...env}});
  const out=(r.stdout||'')+(r.stderr||'');A(r.status===0&&/^SIMEND$/m.test(out),'pace завершився '+JSON.stringify(env));
  for(const l of out.split('\n'))if(/^FAIL/.test(l))A(false,JSON.stringify(env)+' '+l);const fl=out.match(/^fails (\d+)$/m);A(fl&&fl[1]==='0','інваріанти SIMCHECK');
  const get=k=>{const m=out.match(new RegExp('^'+k+' (.*)$','m'));return m?JSON.parse(m[1]):null};
  const T=k=>{const m=out.match(new RegExp('^\\s+([0-9.]+)\\s+'+k,'m'));return m?+m[1]:null};
  return {MS:get('MILESTONES')||{},AR:get('ARTI'),T}};
const ord=(m,a,b,msg)=>A(m[a]!=null&&m[b]!=null&&m[a]<=m[b],msg+` (${a} ${m[a]} ≤ ${b} ${m[b]})`);

/* 1. Рубежі по одному: сліди → Р1; Оглядова + Р1 → Р2; Р2 + стійка → Р3. Брід не затримано. */
{const {MS,AR,T}=run({SIMARTI:'1'},120),m=AR.m,tracks=T('подія: tracks'),gallery=T('поверх: Оглядова');
  A(m.r1>=tracks&&m.r1!=null,'Р1 — лише після слідів ('+tracks+' → '+m.r1+')');
  for(const[a,b]of[['r1','talk'],['talk','found'],['found','mount'],['mount','r2'],['r2','record'],['record','keeper'],['keeper','r3'],['r3','wall'],['wall','heart']])ord(m,a,b,'порядок');
  A(m.r2>=gallery,'Р2 — після Оглядової');A(m.r2>=MS.siege1||m.r2<=gallery+3,'Р2 не встряє в щільний відрізок Оглядова–облога');
  A(MS.fordDone!=null&&MS.fordDone<=60,'брід пройдено, рубежі його не затримали ('+MS.fordDone+')');A(AR.cap===2&&AR.eq.length>=1,'на I — 2 комірки, споряджено');
  console.log('ROUTE early',JSON.stringify(m),'ford',MS.fordDone)}

/* 2. Пізнє повернення: усе доступне й після броду. */
{const {MS,AR}=run({SIMARTI:'late'},150),m=AR.m;A(m.talk>=MS.fordDone&&m.keeper!=null&&m.heart!=null,'після броду: розмова, обойма, вправа ('+JSON.stringify(m)+')');console.log('ROUTE late',JSON.stringify(m))}

/* 3. Пропуск: сюжет до броду без артефактів. */
{const {MS,AR}=run({},70);A(MS.fordDone!=null,'без артефактів брід пройдено');A(AR&&!Object.keys(AR.m).length&&!AR.eq.length&&AR.cap===0&&!AR.q.talk,'без участі гравця — лише тихий знак, нічого не відкрито ('+JSON.stringify(AR&&AR.q)+')')}
/* 4. Фрагмент Панцирника — штатним ланцюгом (калюжі → полиця → Горпина → смуга на відпливі → бій), без debug.
   Окремо: свідоме раннє дослідження до ліхтаря (SEED 2) та пізнє повернення після броду (SEED 4).
   Обидва порядки працюють: камінь перетворюється, споряджений лишається спорядженим, місткість не змінюється. */
for(const [seed,before] of [['2',true],['4',false]]){const {MS,AR}=run({SIMARTI:before?'shell-before':'shell-late'},before?90:130,seed),m=AR.m;
  A(m.shellback!=null&&m.fuse!=null&&m.fuse>=m.shellback&&AR.eq.includes('unbreak')&&AR.cap===2&&AR.q.fused,'SEED '+seed+': фрагмент і трансформація ('+JSON.stringify(m)+')');
  A(MS.fordDone!=null&&(before?m.shellback<MS.fordDone&&m.fuse<MS.fordDone:m.shellback>MS.fordDone),'SEED '+seed+': Панцирник '+(before?'до':'після')+' броду ('+m.shellback+' / брід '+MS.fordDone+')');
  for(const[a,b]of[['hint','shoal'],['shoal','shellback']])ord(m,a,b,'SEED '+seed+' ланцюг');
  console.log('ROUTE shell seed',seed,JSON.stringify(m),'ford',MS.fordDone)}
console.log('fails',fails);
