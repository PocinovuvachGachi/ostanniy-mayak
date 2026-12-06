const {spawnSync}=require('node:child_process');
const assert=require('node:assert/strict');
const path=require('node:path');
let fails=0;
for(const specialization of ['balanced','str','int','dex']){
  try{
    const run=spawnSync(process.execPath,[path.join(__dirname,'../sim/pace.js'),'active','400'],{
      encoding:'utf8',timeout:120000,env:{...process.env,SEED:'1',TZ:'UTC',SIMBUILD:specialization,SIMMARTIN:'manual',SIMTACTICAL:'main'}
    });
    assert.equal(run.status,0,run.stderr);
    const result=JSON.parse(run.stdout.match(/^TACTICAL (.+)$/m)[1]);
    assert.equal(result.ford,true);assert.equal(result.siege,true);
    assert.deepEqual(result.failures,[]);
    console.log(specialization,run.stdout.match(/^\s+I\s+.*хв +рівень.*$/m)?.[0].trim());
  }catch(error){fails++;console.error('FAIL',specialization,error)}
}
console.log('fails',fails);
process.exitCode=fails?1:0;
