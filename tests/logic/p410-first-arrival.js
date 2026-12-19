/* Доведення етапу I: два повні маршрути з нової гри та справжній save/load. */
const {spawnSync}=require('node:child_process'),path=require('node:path');
let fails=0;
for(const [seed,profile] of [['1','active'],['3','casual']]){
  const run=spawnSync(process.execPath,[path.join(__dirname,'../sim/pace.js'),profile,'150'],{
    encoding:'utf8',timeout:90000,maxBuffer:8*1024*1024,
    env:{...process.env,SEED:seed,SIMMARTIN:'manual',SIMTO:'village',SIMTACTICAL:'1',SIMCHECK:'1',SIMFINAL:'1',SIMFINALSNAP:''}
  });
  const output=run.stdout||'';
  const end=output.match(/^FINAL (.+)$/m);
  if(run.status!==0||!end||!/^fails 0$/m.test(output)||!/^SIMEND$/m.test(output)){
    fails++;console.log('FAIL',profile,output.split('\n').filter(x=>x.startsWith('FAIL')).join('; '),run.error||run.stderr||'');continue;
  }
  const result=JSON.parse(end[1]);
  if(result.at!=='village'||result.parts!==4){fails++;console.log('FAIL',profile,'не завершено брід або вхід')}
  console.log(profile,result.order.map(([id,t])=>id+' '+t).join(' → '));
}
console.log('fails',fails);
