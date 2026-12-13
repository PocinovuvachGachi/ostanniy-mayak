/* P4.8.7.2: статистична перевірка генератора — 1000 seed × 18 зон (18 000 фінальних арен) через реальний генератор
   із зваженою історією композицій і резервом. Кожна фінальна арена проходить і строгий валідатор гри, і незалежну
   перевірку tests/logic/lib/arena-indep.js. Критерії: усі валідні, унікальних геометрій ≥90%, резерв <1% у кожній зоні.
   Час генерації лише друкується (профіль), не перевіряється. REPORT=файл.json — зберегти звіт. N=… — інша кількість. */
const N=+process.env.N||1000,REPORT=process.env.REPORT||'';
require('../harness')(`(()=>{
let fails=0;const A=(ok,m)=>{if(!ok){fails++;if(fails<40)console.log('FAIL',m)}};
const indep=__req(${JSON.stringify(require('path').join(__dirname,'lib','arena-indep.js'))}).check;
const N=${N},pct=(a,p)=>a.length?a[Math.min(a.length-1,Math.floor(a.length*p))]:0,rep={};
for(const zone of Object.keys(AGEN_PROF))for(const rank of [1,2,3]){
  const enc=ENC['t_'+zone+rank],foes=enc.e.map(([t])=>({fly:!!EN[t].fly})),hist=[],r={n:N,comps:{},sizes:{},schemes:{},sides:{},repeats:0,fallback:0,tries:[],ms:[],near:[],cover:[],foeCov:0,alt:0,water:[],solid:[]};
  const geo=new Set();let prev='';
  for(let i=0;i<N;i++){const seed=agHash('stat',zone,rank,i),comp=arenaPickComp(zone,rank,hist,seed);
    const t0=__perf(),L=arenaGenerate({zone,rank,enc,seed,v:AGEN_V,comp}),t1=__perf();
    if(!L){A(false,zone+rank+' немає розкладки seed '+seed);continue}
    r.ms.push(t1-t0);const m=L.meta;
    if(comp===prev)r.repeats++;prev=comp;hist.push(comp);if(hist.length>6)hist.shift();
    r.comps[m.comp]=(r.comps[m.comp]||0)+1;r.sizes[m.w+'×'+m.h]=(r.sizes[m.w+'×'+m.h]||0)+1;r.schemes[m.scheme]=(r.schemes[m.scheme]||0)+1;r.sides[m.side]=(r.sides[m.side]||0)+1;
    if(m.fallback)r.fallback++;r.tries.push(m.tries);
    const V=arenaCheck(L,enc,{zone,rank});A(V.ok,zone+rank+' валідатор гри: '+V.why.join(', '));
    const B=indep(L,foes);A(!B.length,zone+rank+' незалежна перевірка seed '+seed+': '+B.join(', '));
    A(m.comp===comp,'композиція збережена');
    geo.add(L.map.join('/')+'|'+L.h+'|'+JSON.stringify(L.positions));
    r.near.push(V.m.near);r.cover.push(V.m.cover);r.foeCov+=V.m.foeCov/enc.e.length;r.alt+=V.m.alt;r.water.push(V.m.water);r.solid.push(V.m.solid)}
  for(const k of ['tries','ms','near','cover','water','solid'])r[k].sort((a,b)=>a-b);
  r.uniq=geo.size/N;r.foeCov/=N;r.alt/=N;
  A(r.uniq>=.9,zone+rank+' унікальних геометрій '+(r.uniq*100).toFixed(1)+'%');
  A(r.fallback/N<.01,zone+rank+' резерв '+(r.fallback/N*100).toFixed(1)+'%');
  for(const c of arenaAllowed(zone,rank))A(r.comps[c]>0,zone+rank+' композиція не трапилась: '+c);
  A(Object.keys(r.comps).every(c=>arenaAllowed(zone,rank).includes(c)),zone+rank+' недозволена композиція');
  A(enc.e.length>1||!r.schemes.split,zone+rank+' розділена група для одного ворога');
  rep[zone+rank]={n:N,foes:enc.e.length,comps:r.comps,sizes:r.sizes,schemes:r.schemes,sides:r.sides,repeatPct:+(r.repeats/N*100).toFixed(1),uniqPct:+(r.uniq*100).toFixed(1),
    fallbackPct:+(r.fallback/N*100).toFixed(2),tries:[pct(r.tries,.5),pct(r.tries,.95),r.tries.at(-1)],nearCost:[pct(r.near,.5),pct(r.near,.95),r.near.at(-1)],
    coverCells:[pct(r.cover,.05),pct(r.cover,.5)],foeCoverPct:+(r.foeCov*100).toFixed(1),altRoutePct:+(r.alt*100).toFixed(1),
    water:[pct(r.water,.5),r.water.at(-1)],solid:[pct(r.solid,.5),r.solid.at(-1)],ms:[+pct(r.ms,.5).toFixed(2),+pct(r.ms,.95).toFixed(2),+r.ms.at(-1).toFixed(2)]};
  const q=rep[zone+rank];
  console.log(zone+rank,'унік',q.uniqPct+'%','резерв',q.fallbackPct+'%','спроби',q.tries.join('/'),'мс',q.ms.join('/'),'повтори',q.repeatPct+'%','зближення',q.nearCost.join('/'),'альт',q.altRoutePct+'%')}
globalThis.__rep=rep;
${REPORT?`__req('fs').writeFileSync(${JSON.stringify(REPORT)},JSON.stringify(rep,null,1));`:''}
console.log('fails',fails)})()`);
