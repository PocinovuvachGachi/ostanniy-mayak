/* P4.8.4 (рев'ю 6236814237): природний темп майстерності на легальному маршруті етапу I — без підкручування s.wm.
   Пороги MXP=[0,15,40,80,140,230] погоджено автором (#217, 7514921694): основне сімейство на броді — рівень 2–3. */
const {spawnSync}=require('node:child_process');
const assert=require('node:assert/strict');
const path=require('node:path');
let fails=0;
const lv=x=>[0,15,40,80,140,230].filter(v=>x>=v).length-1;
for(const [profile,seed] of [['active','1'],['casual','1'],['casual','7']]){
  try{
    const run=spawnSync(process.execPath,[path.join(__dirname,'../sim/pace.js'),profile,'400'],{encoding:'utf8',timeout:240000,env:{...process.env,SEED:seed,TZ:'UTC',SIMMASTERY:'1'}});
    assert.equal(run.status,0,run.stderr);
    const m=JSON.parse(run.stdout.match(/^MASTERY (.+)$/m)[1]);
    assert.ok(m.ford,profile+': брід пройдено');
    const xs=Object.values(m.ford.wm).sort((a,b)=>b-a);
    console.log(profile,seed,'брід',m.ford.t,'хв',JSON.stringify(m.ford.wm),'рівні',xs.map(lv).join('/'));
    // Природно, без вправ і без штучного підняття: основне сімейство — рівень 2 (прийом і +5 влучності) чи 3.
    assert.ok(xs.length>=2&&lv(xs[0])>=2,profile+' '+seed+': основне сімейство досягає рівня 2');
    // Анти-фарм: жодне сімейство не перевищує рівень 3 до броду.
    assert.ok(lv(xs[0])<=3,profile+': без фарму до броду');
  }catch(e){fails++;console.log('FAIL',profile,seed,e.message.split('\n')[0])}
}
console.log('fails',fails);
process.exit(fails?1:0);
