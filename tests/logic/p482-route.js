const {spawnSync}=require('node:child_process');
const path=require('node:path');
const assert=require('node:assert/strict');
let fails=0;
for(const variant of ['main','keeper']){
  try{
    const result=spawnSync(process.execPath,[path.join(__dirname,'../sim/pace.js'),'active','400'],{
      env:{...process.env,TZ:'UTC',SEED:'1',SIMMARTIN:'manual',SIMSECRETS:'',SIMTACTICAL:variant},
      encoding:'utf8',timeout:120000,maxBuffer:8<<20
    });
    assert.ifError(result.error);
    assert.equal(result.status,0,result.stderr);
    assert.match(result.stdout,/^SIMEND$/m);
    const line=result.stdout.match(/^TACTICAL (.+)$/m);
    assert.ok(line,result.stdout.slice(-1500));
    const keeper=variant==='keeper',max=keeper?4:3;
    assert.deepEqual(JSON.parse(line[1]),{ford:true,siege:true,rats:true,broth:true,focus:true,will:max,max,keeper,failures:[]});
    console.log(variant,result.stdout.match(/^Профіль:.*$/m)[0]);
  }catch(error){fails++;console.error('FAIL',variant,error)}
}
console.log('fails',fails);
process.exitCode=fails?1:0;
