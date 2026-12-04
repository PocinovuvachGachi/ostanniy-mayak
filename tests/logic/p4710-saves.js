const {readFileSync, readdirSync} = require('node:fs');
const {join} = require('node:path');
const {gunzipSync} = require('node:zlib');
const harness = require('../harness');

const dir = join(__dirname, '../fixtures/p4710');
const snapshots = Object.fromEntries(readdirSync(dir).filter(name => name.endsWith('.json.gz')).map(name => [
  name.slice(0, -8), JSON.parse(gunzipSync(readFileSync(join(dir, name))))
]));
harness(`
const fixtures=${JSON.stringify(snapshots)};
let fails=0,raw='',now=Date.now();
const A=(ok,label)=>{if(!ok){fails++;console.error('FAIL '+label)}};
const norm=x=>x&&typeof x==='object'?Object.keys(x).sort().map(k=>[k,norm(x[k])]):x;
const same=(a,b)=>JSON.stringify(norm(a))===JSON.stringify(norm(b));
localStorage.getItem=()=>raw;
localStorage.setItem=(_,value)=>{raw=value};
Date.now=()=>now;
function read(id,offset=0){
  const data=fixtures[id];now=data.ts+offset;
  raw=JSON.stringify(data);s=fresh();popB='';load();
  return data;
}
for(const id of Object.keys(fixtures)){
  const d=read(id);
  for(const key of ['odd','oddRead','localProgress','bite','medallion','medallionCasts','oset','atmosphere']){
    A(same(s[key],d[key]),id+' / '+key)
  }
  const refs=s.mom.map(row=>row.ref).filter(Boolean);
  A(new Set(refs).size===refs.length,id+' / стабільні унікальні ref');
}
read('study');act('tab','journal');
for(const id of ['kreg','kobs','kdiary','kdraw']){
  A(oddKnown(id)&&!s.oddRead[id]&&!artDetailHTML(id,'journal').includes(OD[id].d),'без непрочитаного '+id);
  act('artRead',id);act('artRead',id);
  A(!!s.oddRead[id],'повторне читання '+id);
}
read('grot-catch');
const previous=s.inv.silverfin||0;
act('zoneAct','grotto:catch');
act('zoneAct','grotto:catch');
A(!s.bite&&s.inv.silverfin===previous+1,'збережене клювання видається один раз');
for(const id of ['ring','crate']){
  const t=MANUAL_HOOK_TARGETS[id];
  read('hook-'+id);
  A(s.f[t.seen]&&!s.f[t.done],'слід цілі після reload '+id);
  act('manualPull',id);
  A(!s.f[t.done]&&!manualHookActive(),'стара дія після reload '+id);
  act('xlTool','hook');act('manualPoint',id);act('manualPull',id);
  act('manualPull',id);
  A(!!s.f[t.done],'повторний вибір та одноразове підтягування '+id);
}
read('fight');
const loot=JSON.stringify([s.inv,s.r,s.h.xp,s.h.lvl]);
A(s.cb?.win===SHELL_WIN,'збережений добровільний бій');
act('c_flee');
A(!s.cb&&loot===JSON.stringify([s.inv,s.r,s.h.xp,s.h.lvl]),'відступ після завантаження без втрат');
for(const [id,face,back] of [['clean-face',false,false],['clean-back',true,false],['explored',true,true]]){
  read(id);
  for(const view of ['shelf','journal']){
    const html=artDetailHTML('medallion',view);
    A(html.includes(MED_TXT.face)===face&&html.includes(MED_TXT.back)===back,id+' / '+view);
    A(!html.includes(OD.medallion.d),id+' / старий опис');
    A(html.includes('Патину можна зняти')===(id==='clean-face'),id+' / актуальна підказка');
  }
}
const d=read('atmos-before',7200000);
const active=s.atmosphere.active, oldKey=atmosphereActionId(active);
const initial=JSON.stringify(d.atmosphere.timers);
A(initial===JSON.stringify(s.atmosphere.timers),'офлайн не змінює таймери');
s.dlg.push({k:'note',title:'Межа діалогу'});atmosphereTick(0);
s.dlg=[];atmosphereObserve(oldKey);
A(!s.atmosphere.active&&!atmosphereSeen(active.id),'діалог скасовує явище, стара дія не відкриває факт');
atmosphereTick(7200);
A(initial===JSON.stringify(s.atmosphere.timers),'великий крок не накопичує події');
const permutations=items=>items.length?items.flatMap(id=>permutations(items.filter(x=>x!==id)).map(rest=>[id,...rest])):[[]];
for(const set of ['shells','martin']){
  const items=Object.keys(OD).filter(id=>OD[id].set===set);
  for(const order of permutations(items)){
    s=fresh();popB='';
    const before=s.h.pts||0;
    for(const id of order){
      odd(id,undefined,{popup:false});
      if(id==='logpage')s.oddRead[id]=1;
      setCheck(id);
    }
    for(const id of order)setCheck(id);
    A(setDone(set)&&s.mom.filter(m=>m.ref==='set:'+set).length===1,order.join(','));
    if(set==='shells')A(s.h.pts===before+1,'одноразова винагорода мушель');
  }
}
console.log('fails',fails);
if(fails)throw new Error('Матриця збережень P4.7.10');
`);
