/* P4.8.4 (рев'ю 6236814237): природний темп майстерності на легальному маршруті етапу I — без підкручування s.wm.
   Фіксує фактичний рівень на броді; погоджену ціль «рівень 2–3» перевіряємо після рішення автора щодо порогів. */
const {spawnSync}=require('node:child_process');
const assert=require('node:assert/strict');
const path=require('node:path');
let fails=0;
const lv=x=>[0,20,60,130,230,380].filter(v=>x>=v).length-1;
for(const [profile,seed] of [['active','1'],['casual','1']]){
  try{
    const run=spawnSync(process.execPath,[path.join(__dirname,'../sim/pace.js'),profile,'400'],{encoding:'utf8',timeout:240000,env:{...process.env,SEED:seed,TZ:'UTC',SIMMASTERY:'1'}});
    assert.equal(run.status,0,run.stderr);
    const m=JSON.parse(run.stdout.match(/^MASTERY (.+)$/m)[1]);
    assert.ok(m.ford,profile+': брід пройдено');
    const xs=Object.values(m.ford.wm).sort((a,b)=>b-a);
    console.log(profile,'брід',m.ford.t,'хв',JSON.stringify(m.ford.wm),'рівні',xs.map(lv).join('/'));
    // Природно: два сімейства з досвідом і основне — щонайменше рівень 1 (прийом), без вправ і без штучного підняття.
    assert.ok(xs.length>=2&&lv(xs[0])>=1,profile+': основне сімейство досягає рівня 1');
    // Анти-фарм: жодне сімейство не перевищує рівень 3 до броду.
    assert.ok(lv(xs[0])<=3,profile+': без фарму до броду');
  }catch(e){fails++;console.log('FAIL',profile,e.message.split('\n')[0])}
}
console.log('fails',fails);
process.exit(fails?1:0);
