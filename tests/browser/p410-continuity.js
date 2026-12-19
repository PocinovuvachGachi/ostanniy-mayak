/* Збереження з маршруту нової гри, без set-флагів у Chromium. */
const {spawnSync}=require('node:child_process'),path=require('node:path');
module.exports=async function stageContinuity(page,A){
  const run=spawnSync(process.execPath,[path.join(__dirname,'../sim/pace.js'),'active','150'],{
    encoding:'utf8',timeout:90000,maxBuffer:16*1024*1024,
    env:{...process.env,SEED:'1',SIMMARTIN:'manual',SIMTO:'village',SIMTACTICAL:'1',SIMCHECK:'1',SIMFINAL:'1',SIMFINALSNAP:'1'}
  });
  if(run.status!==0||!/^fails 0$/m.test(run.stdout))throw Error('чистий маршрут: '+run.stdout?.split('\n').filter(x=>x.startsWith('FAIL')).join('; ')+String(run.error||run.stderr||''));
  const saves=run.stdout.split('\n').filter(x=>x.startsWith('FINALSNAP ')).map(x=>JSON.parse(x.slice(10)));
  const keys=['f:wreck','floor:work','f:rats','f:horpyna','f:signal','f:fordDone','village'];
  A(saves.map(x=>x.key).join()===keys.join(),'сім контрольних збережень із чистого маршруту');
  for(const width of [390,1280]){
    for(const {key,s} of saves){
      const p=await page(width,width===390?844:900,{hasTouch:width===390,serviceWorkers:'block'});
      try{
        await p.clock.setFixedTime(new Date(s.ts));
        // Підставляємо збереження до завантаження JS, не під час роботи старої сторінки:
        // її автозапис інакше може перезаписати щойно підставлене збереження до reload.
        await p.addInitScript(raw=>{
          if(sessionStorage.getItem('p410-installed'))return;
          sessionStorage.setItem('p410-installed','1');
          localStorage.setItem('last-beacon-keeper-1',raw);
        },JSON.stringify(s));
        await p.reload();
        const state=await p.evaluate(()=>({fits:document.documentElement.scrollWidth<=innerWidth,
          signal:!!s.f.signal,ford:fordN(),finished:!!s.f.fordDone,at:s.at||'',disc:!!s.disc.village,
          chron:JSON.stringify(s.mom||[]),dlg:JSON.stringify(s.dlg||[]),inventory:JSON.stringify(s.inv),
          actions:document.querySelectorAll('#stage [data-a],#main [data-a],#dlg [data-a]').length}));
        A(state.fits&&state.actions>0,'відкривається, дії в кадрі '+width+' · '+key);
        A(state.signal===!!s.f.signal&&state.ford===Object.keys(s.ford||{}).length&&
          state.finished===!!s.f.fordDone&&state.disc===!!s.disc.village&&state.at===(s.at||''),'рубіж відновився '+width+' · '+key+' '+JSON.stringify([state.signal,state.ford,state.finished,state.disc,state.at,!!s.f.signal,Object.keys(s.ford||{}).length,!!s.f.fordDone,!!s.disc.village,s.at||'']));
        A(!/Берег і перша кров/.test(state.chron+state.dlg),'старий заголовок не повернувся '+width+' · '+key);
        await p.reload();
        A(await p.evaluate(x=>s.at===x.at&&JSON.stringify(s.inv)===x.inventory&&fordN()===x.ford,state),
          'повторний reload не додає нагороду '+width+' · '+key);
      }finally{await p.close()}
    }
  }
};
