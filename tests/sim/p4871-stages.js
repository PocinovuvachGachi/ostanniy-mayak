/* Внесок побудови інтерфейсу. Запускати окремо від часового профілю та CI.
   Chromium trace Paint вимірює запис команд малювання, без GPU і растеризації. */
const fs=require('node:fs');
const {chromium}=require('playwright');
async function stages(mode){
  const out={},box=$('main'),tick=()=>new Promise(requestAnimationFrame);
  // Зупиняємо фонове перемальовування лише у сторінці профайлера.
  const mount=typeof mountCamera==='function'?mountCamera:()=>{};
  for(const a of ['pools','shoreL','25x17','raid','heart','rsiege']){
    mount(null);s=fresh();s.eq.weapon='oar';s.h.lvl=4;s.h.hp=maxHP();s.dlg=[];s.tab='shore';
    if(a==='raid'){
      s.h.lvl=12;s.f.siege1=s.raid=s.lure=1;s.pop=5;s.def={militia:2,dtraps:3,palisade:3};
      s.b.pot=s.b.boom=1;raidResolve(true);
    }else if(a==='heart'||a==='rsiege')startFight(a,a);
    else startFight('t_pools1','T:pools:1');
    const c=s.cb;
    if(a==='25x17')c.map=Array(17).fill('.'.repeat(25));
    if(a==='shoreL'){c.a=a;c.map=ARENA[a].slice()}
    if(typeof setGrid==='function')setGrid(c);
    foePlanAll(c);
    box.innerHTML=rCombat();mount(c);box.scrollIntoView();await tick();await tick();
    const sim=foeSim;
    let count=0;
    foeSim=(...args)=>{count++;return sim(...args)};
    rCombat();foeSim=sim;
    const samples=[];
    const patch=mode==='menu'&&typeof commitCombat==='function';
    for(let i=0;i<35;i++){
      const now=()=>performance.now();
      if(i>=5)performance.mark('start-'+a+'-'+i);
      if(mode==='menu')c.menu=c.menu?'':'Хід';
      const t0=now(),html=patch?combatParts():rCombat(),t1=now();
      if(patch)commitCombat(box,html);
      else box.innerHTML=html;
      const t2=now();void box.offsetHeight;
      const t3=now();mount(c);
      const t4=now();await tick();await tick();
      if(i>=5){
        performance.mark('end-'+a+'-'+i);
        samples.push([t1-t0,t2-t1,t3-t2,t4-t3]);
      }
    }
    out[a]={count,samples};
  }
  return out;
}
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM});
  try{
    for(const file of process.argv.slice(2)){
      const p=await b.newPage(),cdp=await p.context().newCDPSession(p);
      await p.evaluate(()=>{window.setInterval=()=>0});
      await p.setContent(fs.readFileSync(file,'utf8'));
      const events=[];
      cdp.on('Tracing.dataCollected',({value})=>{
        for(const e of value)if(e.name==='Paint'||/^(start|end)-/.test(e.name))events.push(e);
      });
      await cdp.send('Tracing.start',{categories:'devtools.timeline,blink.user_timing'});
      const data=await p.evaluate(stages,process.env.SCENE||'full');
      const done=new Promise(r=>cdp.once('Tracing.tracingComplete',r));
      await cdp.send('Tracing.end');await done;
      const marks=new Map(events.map(e=>[e.name,e.ts]));
      for(const [name,{samples,count}] of Object.entries(data)){
        for(const [i,row] of samples.entries()){
          const k=name+'-'+(i+5),lo=marks.get('start-'+k),hi=marks.get('end-'+k);
          if(!(hi>lo))throw Error('Немає міток '+k);
          const paints=events.filter(e=>e.name==='Paint'&&e.ts>=lo&&e.ts<hi&&e.dur).sort((x,y)=>x.ts-y.ts);
          let end=lo,us=0;
          for(const e of paints){us+=Math.max(0,e.ts+e.dur-Math.max(end,e.ts));end=Math.max(end,e.ts+e.dur)}
          row.push(us/1000);
        }
        const summary={};
        for(const [i,label] of ['html','dom','layout','mount','paint'].entries()){
          const times=samples.map(r=>r[i]).sort((x,y)=>x-y);
          summary[label]=[times[14],times[28]].map(v=>+v.toFixed(3));
        }
        console.log(file,name,count,JSON.stringify(summary));
      }
      await p.close();
    }
  }finally{await b.close()}
})();
