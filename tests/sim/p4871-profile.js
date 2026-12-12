/* Ручне порівняння двох зібраних HTML. Час не є умовою проходження CI. */
const fs=require('node:fs');
const {chromium}=require('playwright');
async function profile(){
  const output={},box=document.createElement('div');
  document.body.append(box);
  const measure=(f,k)=>{
    const samples=[];
    for(let i=0;i<35;i++){
      const start=performance.now();
      for(let j=0;j<k;j++)f();
      if(i>=5)samples.push((performance.now()-start)/k);
    }
    samples.sort((x,y)=>x-y);
    return [samples[14],samples[28]].map(x=>+x.toFixed(3));
  };
  for(const a of ['pools','shoreL','25x17','raid','heart','rsiege']){
    s=fresh();s.eq.weapon='oar';s.h.lvl=4;s.h.hp=maxHP();s.dlg=[];s.tab='shore';
    if(a==='raid'){
      s.h.lvl=12;s.f.siege1=s.raid=s.lure=1;s.pop=5;s.def={militia:2,dtraps:3,palisade:3};
      s.b.pot=s.b.boom=1;raidResolve(true);
    }else if(a==='heart'||a==='rsiege')startFight(a,a);
    else startFight('t_pools1','T:pools:1');
    const c=s.cb;
    if(a==='25x17')c.map=Array(17).fill('.'.repeat(25));
    if(a==='shoreL'){c.a=a;c.map=ARENA[a].slice()}
    // У базовому HTML ще є глобальний ініціалізатор.
    if(typeof setGrid==='function')setGrid(c);
    foePlanAll(c);
    function draw(){box.innerHTML=rCombat();return box.offsetHeight}
    // Старий вимір з повною заміною DOM лишаємо. Додатково виконуємо
    // фактичний шлях оновлення з перемиканням панелі та без змін.
    const live=$('main');
    function update(){
      if(typeof commitCombat==='function')commitCombat(live,combatParts());
      else live.innerHTML=rCombat();
      if(typeof mountCamera==='function')mountCamera(c);
      return live.offsetHeight;
    }
    output[a]={units:c.u.length,path:measure(()=>costMap(c,c.hx,c.hy,'walk'),20),
      cached:measure(()=>cbForecast(c),20),forecast:measure(()=>{foeSimC.delete(c);cbForecast(c)},10),
      render:measure(draw,1),cold:measure(()=>{for(const key in PXC)if(key.startsWith('ar3:'))delete PXC[key];draw()},1)};
    box.innerHTML='';
    output[a].menu=measure(()=>{c.menu=c.menu?'':'Хід';update()},1);
    output[a].same=measure(update,1);
    if(typeof mountCamera==='function')mountCamera(null);
    live.innerHTML='';
  }
  box.remove();
  return output;
}
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM});
  try{
    console.log(b.version());
    for(const file of process.argv.slice(2)){
      const p=await b.newPage();
      await p.setContent(fs.readFileSync(file,'utf8'));
      console.log(file,JSON.stringify(await p.evaluate(profile)));
      await p.close();
    }
  }finally{await b.close()}
})();
