require('../harness')(`(()=>{
let fails=0;
const A=(ok,m)=>{if(!ok){fails++;console.log('FAIL',m)}};
const ids=Object.keys(ARENA_MOD_GROUP);
for(const r of [1,2,3]){
  for(let i=0;i<1<<ids.length;i++){
    const trial=ids.filter((_,j)=>i&(1<<j));
    const chosen=arenaSelectModifiers(r,trial);
    A(chosen.length<=ARENA_MOD_LIMITS[r][1],'верхня межа '+r+' '+i);
    if(chosen.length>=ARENA_MOD_LIMITS[r][0])A(arenaModsBudgetOk(r,chosen),'валідація обраного '+r+' '+i);
  }
}
A(!arenaModsBudgetOk(3,[])&&arenaModsBudgetOk(3,['wind'])&&arenaModsBudgetOk(3,['wind','cargo']),'III вимагає одну і допускає дві сумісні події');
A(arenaSelectModifiers(2,['fog','mla','tide','cargo','oil']).join(',')==='fog,cargo','одна подія середовища й одна об’єкта, зберігається пріоритет');
A(!arenaModsBudgetOk(2,['fog','mla'])&&!arenaModsBudgetOk(2,['oil','oil'])&&!arenaModsBudgetOk(2,['constructor']),'конфлікти, дублікати і чужі ключі відхилено');
const expected={wrecks_deck:'plank',wrecks_hold:'oil',wrecks_hull:'cargo',pools_flood:'tide',mist_corr:'fog',nets_shoal:'wind',mist_ring:'mla'};
for(const zone of Object.keys(AGEN_PROF))for(const rank of [1,2,3])for(const comp of arenaAllowed(zone,rank)){
  s=fresh();
  const enc='t_'+zone+rank,layout=arenaGenerate({zone,rank,enc:ENC[enc],seed:123,comp});
  startFight(enc,'T:'+zone+':'+rank,layout);
  const c=s.cb,p=arenaModPlan(c);
  A(rank===3?arenaModsBudgetOk(3,p):p.join(',')===(rank===2&&expected[comp]||''),'чинна композиція '+zone+rank+' '+comp);
  const get=localStorage.getItem,raw=JSON.stringify(s);localStorage.getItem=()=>raw;load();localStorage.getItem=get;
  A(arenaModPlan(s.cb).join(',')===p.join(','),'стабільність після reload '+zone+rank+' '+comp);
}
A(!arenaModPlan({gen:{comp:'mist_corr',rank:2,zone:'nets'}}).length&&!arenaModPlan({}).length,'чужа зона і фіксована арена не отримують подій');
console.log('fails',fails);
})()`);
