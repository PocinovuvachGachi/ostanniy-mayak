/* Парний діагностичний прогін на знімках справжнього проходження. Не міряє людську частоту перемог. */
const {spawnSync}=require('node:child_process'),path=require('node:path'),assert=require('node:assert/strict');
const r=spawnSync(process.execPath,[path.join(__dirname,'pace.js'),'active','100'],{
  env:{...process.env,SIMSNAP:'1',SIMMARTIN:'manual',SIMCHECK:'1',SEED:'1'},encoding:'utf8',timeout:120000,maxBuffer:16<<20});
assert.ifError(r.error);assert.equal(r.status,0,r.stderr);assert.match(r.stdout,/^fails 0$/m);
const snaps={};
for(const line of r.stdout.split('\n'))if(line.startsWith('SNAP ')){
  const a=JSON.parse(line.slice(5));if(['gullrack','rats','drown1'].includes(a.enc)&&!snaps[a.enc])snaps[a.enc]=a.s;
}
assert.equal(Object.keys(snaps).length,3,'потрібні всі три бої поточного маршруту');
require('../harness')(`(()=>{
const inputs=${JSON.stringify(snaps,null,1)};
const A=(v,m)=>{if(!v)throw Error(m)},action=act,rand=Math.random;
const j=JSON.stringify,base=s=>[s.h.hp,s.cb.map,s.cb.ap,s.cb.u.map(u=>[u.t,u.x,u.y,u.hp])];
function prepare(snap){s=JSON.parse(j(snap));s.cb=null;s.dlg=[];s.raid=0;
  if(!s.nv.bag)return 'bag-closed';
  const tab=s.tabs.kitchen?'kitchen':'home';
  action('tab',tab);
  if(!rcpKnown('ash')){
    // Та сама перевірка рецепта, яку гра виконує між діями; не додаємо знання чи інгредієнтів.
    const gap=NOGAP;NOGAP=0;
    try{
      // Добровільна пауза біля вогнища після останнього відкриття, однакова в контрольній парі.
      s.play+=NOVGAP;__adv(NOVGAP*1000);s.lastAct=Date.now();earlyAshTick();
    }finally{NOGAP=gap}
    if(!rcpKnown('ash'))return 'recipe-not-yet';
    while(s.dlg.length)action('dlgok');
  }
  if(s.on.hearth===false)action('tog','hearth');
  const fish=s.r.fish,n=s.inv.ash||0;action('cookp','ash');
  if((s.inv.ash||0)<=n)return 'not-cooked';
  A(fish-s.r.fish===3,'звична порція витратила рибу');
  return 'ready';
}
function attempt(snap,food,seed){const rc=prepare(snap);if(food&&rc!=='ready')return {rc};
  if(food){action('beltAdd','ash');A(s.belt.includes('ash'),'порція не на поясі')}
  else action('beltRem','ash');
  s.tab=snap.tab;s.localZone=snap.localZone;
  let rnd=seed,used=0,heal=0,turns=0;
  Math.random=()=>{rnd=(Math.imul(rnd,1664525)+1013904223)>>>0;return rnd/4294967296};
  startFight(snap.cb.enc,snap.cb.win);A(s.cb,'бій не розпочався');
  A((s.cb.beltN.ash||0)===(food?Math.min(s.inv.ash,beltCap('ash')):0),'ліміт на початку бою');
  const init=j(base(s)),wins=s.c.wins||0;
  act=(a,i)=>{const c=s.cb;
    if(c&&food&&used===0&&a.startsWith('c_')&&c.ap>=1&&s.h.hp<=maxHP()*.6&&healingUse('ash')){
      const n=s.inv.ash,ap=c.ap,hp=s.h.hp,loaded=c.beltN.ash;action('c_item','ash');
      A(s.inv.ash===n-1&&c.ap===ap-1&&c.beltN.ash===loaded-1&&s.h.hp>hp,'їжа має справді витратитись і лікувати');
      used++;heal+=s.h.hp-hp;return;
    }
    if(a==='c_end'||a==='c_guard')turns++;
    return action(a,i)};
  try{botFight(400);A(!s.cb,'бій перевищив ліміт');
    return {rc,init,win:(s.c.wins||0)>wins,hp:s.h.hp,used,heal,turns};
  }finally{act=action;Math.random=rand}
}
for(const [enc,snap] of Object.entries(inputs)){
  const rc=prepare(snap),sum=()=>({wins:0,hp:0,used:0,heal:0,turns:0}),left=sum(),right=sum();
  for(const seed of [1,5,17,42,101,126,271,304,523,699,812,933]){
    const a=attempt(snap,false,seed);const b=rc==='ready'?attempt(snap,true,seed):null;
    if(b)A(a.init===b.init,'початок пари різний');
    for(const [to,from] of [[left,a],[right,b]])if(from){to.wins+=from.win;for(const k of ['hp','used','heal','turns'])to[k]+=from[k]}
  }
  console.log(JSON.stringify({enc,rc,n:12,without:left,with:rc==='ready'?right:null}));
}
console.log('fails 0')})()`);
