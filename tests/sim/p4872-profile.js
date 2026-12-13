/* P4.8.7.2: профіль генерації в Chromium (не умова CI). node tests/sim/p4872-profile.js [docs/index.html] [N=200]
   Генерація: N seed на кожну з 18 зон (p50/p95/max, мс). Огляд: створення розкладки + картка з картинкою (холодний кеш).
   Бій: повний rCombat() у тестовий div із синхронним layout — холодний фон (з декором) і теплий. */
const path=require('node:path');const {chromium}=require('playwright');
const file=path.resolve(process.argv[2]||path.join(__dirname,'..','..','docs','index.html')),N=+(process.argv[3]||200);
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:1280,height:720}});await p.goto('file://'+file);await p.waitForTimeout(400);
  const out=await p.evaluate(N=>{const q=(a,k)=>{a.sort((x,y)=>x-y);return+a[Math.min(a.length-1,Math.floor(a.length*k))].toFixed(2)},R={gen:{},all:[]};
    for(const zone of Object.keys(AGEN_PROF))for(const rank of [1,2,3]){const enc=ENC['t_'+zone+rank],t=[];for(let i=0;i<N;i++){const seed=agHash('prof',zone,rank,i),comp=arenaPickComp(zone,rank,[],seed);const a=performance.now();arenaGenerate({zone,rank,enc,seed,comp});t.push(performance.now()-a)}
      R.all.push(...t);R.gen[zone+rank]=[q(t,.5),q(t,.95),q(t,1)]}
    R.genAll=[q(R.all,.5),q(R.all,.95),q(R.all,1)];delete R.all;
    const box=document.createElement('div');document.body.append(box);const look=[],cold=[],warm=[];
    for(let i=0;i<30;i++){s=fresh();Object.assign(s.f,{crab1:1,looked:1,tideSeen:1});s.tabs.hero=1;s.floors.work=1;s.eq.weapon='oar';s.h.lvl=4;s.h.hp=maxHP();s.dlg=[];s.tab='shore';s.localZone='';
      s.tideEpoch=Date.now()-(TIDE_LOW_START+30)*1000;s.arenaSalt=1000+i;terrLookSel='';
      let a=performance.now();terrLook('pools:1');box.innerHTML=terrPopHTML('tz:pools');box.offsetHeight;look.push(performance.now()-a);
      terrGo('pools:1');const c=s.cb;c.lesson='';foePlanAll(c);a=performance.now();box.innerHTML=rCombat();box.offsetHeight;cold.push(performance.now()-a);
      a=performance.now();box.innerHTML=rCombat();box.offsetHeight;warm.push(performance.now()-a);s.cb=null}
    R.lookCreate=[q(look,.5),q(look,.95),q(look,1)];R.fightCold=[q(cold,.5),q(cold,.95),q(cold,1)];R.fightWarm=[q(warm,.5),q(warm,.95),q(warm,1)];return R},N);
  console.log(JSON.stringify(out,null,1));await b.close()})();
