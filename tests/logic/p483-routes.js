const {spawnSync}=require('node:child_process');
const assert=require('node:assert/strict');
const path=require('node:path');
let fails=0;
// SIMTRIALS: бот виконує особисті вправи на їхніх місцях і тренує стійки у Зиновія звичайними діями.
for(const specialization of ['balanced','str','int','dex','con','per']){
  try{
    const run=spawnSync(process.execPath,[path.join(__dirname,'../sim/pace.js'),'active','400'],{
      encoding:'utf8',timeout:120000,env:{...process.env,SEED:'1',TZ:'UTC',SIMBUILD:specialization,SIMMARTIN:'manual',SIMTACTICAL:'main',SIMTRIALS:'1'}
    });
    assert.equal(run.status,0,run.stderr);
    const result=JSON.parse(run.stdout.match(/^TACTICAL (.+)$/m)[1]);
    assert.equal(result.ford,true);assert.equal(result.siege,true);
    assert.deepEqual(result.failures,[]);
    Object.assign(result,JSON.parse(run.stdout.match(/^TRIALS (.+)$/m)[1]));
    // Поріг 4 спеціалізації досяжний і опанований на легальному маршруті етапу I.
    if(specialization!=='balanced'){
      assert.ok(result.attrs[specialization]>=4,specialization+': поріг 4 досягнуто');
      assert.ok(result.trained.includes(specialization),specialization+': вправу порога 4 опановано');
    }
    if(specialization==='con')assert.ok(result.stances.guard>=1,'захист: покращення 4 на маршруті');
    if(specialization==='dex')assert.ok(result.stances.evade>=1,'ухилення: покращення 4 на маршруті');
    console.log(specialization,'характеристики',JSON.stringify(result.attrs),'опановано',result.trained.join(',')||'—','стійки',JSON.stringify(result.stances));
    console.log(specialization,run.stdout.match(/^\s+I\s+.*хв +рівень.*$/m)?.[0].trim());
  }catch(error){fails++;console.error('FAIL',specialization,error)}
}
console.log('fails',fails);
process.exitCode=fails?1:0;
