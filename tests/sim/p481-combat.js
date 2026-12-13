/* P4.8.1. Бойові зрізи першого етапу, зібрані штатним pace; Панцирник — зріз наскрізного P4.7.10. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const {spawnSync} = require('node:child_process');
const run = spawnSync(process.execPath, [path.join(__dirname, 'pace.js'), 'active', '400'], {
  env: {...process.env, TZ:'UTC', SEED:'1', SIMSNAP:'1', SIMMARTIN:'manual', SIMHOME:'', SIMSECRETS:''},
  encoding:'utf8', timeout:90000, maxBuffer:16 * 1024 * 1024
});
assert.ifError(run.error);
assert.equal(run.status, 0, run.stderr);
const snaps = {};
for (const line of run.stdout.split('\n')) {
  if (!line.startsWith('SNAP ')) continue;
  const {enc, s, t} = JSON.parse(line.slice(5));
  if (!s.f.fordDone && !snaps[enc]) snaps[enc] = {s, t};
}
const shell = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(__dirname, '../fixtures/p4710/fight.json.gz'))));
snaps.shellback = {s:shell, t:106.9 * 60};
const ids = ['crab1','gullrack','poolcrab','rats','drown1','raid','shellback'];
for (const id of ids) assert.equal(snaps[id]?.s.cb.enc, id);
require('../harness')(`
const SNAPS=${JSON.stringify(snaps)}, IDS=${JSON.stringify(ids)};
prep(SNAPS.raid,false);
const before=s.f.siege1||0, coins=s.r.coin;
lose();
console.log('REPRO '+JSON.stringify({id:'siege-loss-opens-ford',before,after:s.f.siege1,coinsLost:coins-s.r.coin,
  lampReady:!!FORD.find(p=>p.id==='lamp').req()}));
prep(SNAPS.shellback,false);
const mollusc=alive(s.cb)[0];
mollusc.shellTarget=[s.cb.hx,s.cb.hy];mollusc.shellPhase='sweep';s.cb.smoke=1;
const predicted=cbThreat(s.cb), hp=s.h.hp;
act('c_end');
console.log('REPRO '+JSON.stringify({id:'smoke-hides-sweep-warning',predicted,lost:hp-s.h.hp}));
const strategies=['heavy','mobile','ranged','tactical'], seeds=[1,5,17,42,101];
const distTo=(u,x,y)=>dist(u.x,u.y,x,y);
function prep(snap, food, sling){
  s=JSON.parse(JSON.stringify(snap.s));s.dlg=[];
  // pace може будувати оборону через обробник дії ще до появи панелі.
  // Чисту першу облогу створюємо штатним ініціалізатором без цих поліпшень.
  if(s.cb.enc==='raid'){
    s.cb=null;s.def={};
    const oldRandom=Math.random;
    let formation=1;
    Math.random=()=>{formation=(Math.imul(formation,1664525)+1013904223)>>>0;return formation/4294967296};
    try{raidResolve(true)}finally{Math.random=oldRandom}
  }
  if(sling){
    const c=s.cb, tab=s.tab, tt=s.tt;
    s.cb=null;s.tab='tower';s.tt='work';NOGAP=0;
    for(let n=0;n<3&&!s.rcSeen.sling;n++){
      s.play+=60;__adv(60000);s.lastAct=Date.now();novPlanTick(true);s.dlg=[];
    }
    act('craft','sling');act('equip','sling');
    s.tab=tab;s.tt=tt;s.cb=c;s.dlg=[];NOGAP=1;
    if(!s.eq.ranged)throw Error('Не вдалося штатно відкрити пращу перед чайками');
  }
  if(food&&rcpKnown('ash')){
    const c=s.cb, tab=s.tab, place=s.localZone, raid=s.raid;
    s.cb=null;s.raid=0;s.tab=s.tabs.kitchen?'kitchen':'home';s.localZone='';
    act('cookp','ash');
    act('beltAdd','ash');
    s.tab=tab;s.localZone=place;s.raid=raid;s.cb=c;s.dlg=[];
  }
}
function attempt(id, strategy, seed, food=false, sling=false){
  prep(SNAPS[id],food,sling);
  let random=seed;
  Math.random=()=>{random=(Math.imul(random,1664525)+1013904223)>>>0;return random/4294967296};
  const c=s.cb, start={hp:s.h.hp,maxHP:maxHP(),ap:c.ap,level:s.h.lvl,eq:{...s.eq},ash:s.inv.ash||0};
  if(food&&!start.ash)throw Error('Не вдалося штатно приготувати рибу в золі: '+id);
  const wins=s.c.wins||0, food0=s.inv.ash||0;
  let steps=0, turns=0, damage=0, heal=0, idle=0;
  const ap={move:0,attack:0,guard:0,food:0};
  function doAct(action,value,key){
    const old=c.ap, hp=s.h.hp;
    act(action,value);
    if(action==='c_guard'||action==='c_end'){
      ++turns;
      if(action==='c_guard')ap.guard+=old;else idle+=old;
    }else ap[key]=(ap[key]||0)+Math.max(0,old-c.ap);
    const lost=hp-(s.cb||s.c.wins>wins?s.h.hp:0);
    damage+=Math.max(0,lost);heal+=Math.max(0,-lost);
  }
  while(s.cb&&steps++<600&&turns<80){
    const foes=alive(c).filter(u=>!u.hid);
    const nearest=foes.slice().sort((a,b)=>distTo(a,c.hx,c.hy)-distTo(b,c.hx,c.hy))[0];
    const tactical=strategy==='tactical', flexible=tactical||strategy==='mobile'||strategy==='ranged';
    const target=(tactical&&foes.find(u=>u.role==='thief'))||nearest;
    const sweep=foes.find(u=>u.t===SHELL_WIN&&u.shellPhase==='sweep');
    const danger=sweep&&shellZoneHas(sweep,c.hx,c.hy);
    if(!target){doAct('c_end');continue}
    c.sel=c.u.indexOf(target);
    if(food&&c.ap>=1&&maxHP()-s.h.hp>=10&&s.h.hp<=maxHP()*.6&&beltHas('ash')){
      doAct('c_item','ash','food');continue;
    }
    const range=strategy==='ranged'&&s.eq.ranged;
    const holdShell=tactical&&target.t===SHELL_WIN&&target.shellPhase==='guard';
    const useHeavy=strategy==='heavy'&&meleeActive()&&inReach(target)&&c.ap>=heavyAP()&&target.hp>wDmg()&&uStance(target)!=='shell';
    if(!holdShell&&(!danger||!flexible)){
      if((range||tactical)&&canShoot(target)&&c.ap>=shotAP()){doAct('c_shoot','','attack');continue}
      // P4.8.4: одна активна зброя в руках; зміна коштує swAP() ОД.
      if((range||tactical)&&meleeActive()&&s.eq.ranged&&!inReach(target)&&canShootAny(target)&&c.ap>=swAP()+shotAP()){doAct('c_hand','','switch');continue}
      if(!range&&!meleeActive()&&inReach(target)&&c.ap>=swAP()+wAP()){doAct('c_hand','','switch');continue}
      if(useHeavy){doAct('c_heavy','','attack');continue}
      if(!range&&meleeActive()&&inReach(target)&&c.ap>=wAP()){doAct('c_atk','','attack');continue}
    }
    let best, score=0;
    const D=heroMoveMap(c);
    const here=distTo(target,c.hx,c.hy);
    for(let y=0;y<c.map.length;y++)for(let x=0;x<c.map[0].length;x++){
      const cost=D[y][x];
      if(cost<=0||cost>c.ap||unitAt(c,x,y))continue;
      const dist=distTo(target,x,y);
      const hits=meleeActive()&&dist<=reach()&&(dist<=1||los(c,x,y,target.x,target.y))&&c.ap-cost>=wAP();
      const shoots=range&&dist>1&&dist<=rngOf()&&los(c,x,y,target.x,target.y)&&c.ap-cost>=shotAP()+(rangedW()?0:swAP());
      const crowded=foes.filter(u=>distTo(u,x,y)<=1).length;
      const wasCrowded=foes.filter(u=>distTo(u,c.hx,c.hy)<=1).length;
      let v=(range?(Math.abs(here-4)-Math.abs(dist-4))*3:(here-dist)*3)+(hits&&!range?9:0)+(shoots?12:0)-cost*.6;
      if(flexible)v+=2*(wasCrowded-crowded);
      if(danger&&flexible)v+=shellZoneHas(sweep,x,y)?-50:35;
      if(v>score){score=v;best=x+','+y}
    }
    if(best){doAct('c_cell',best,'move');continue}
    if(range&&!holdShell&&inReach(target)&&!meleeActive()&&c.ap>=swAP()&&(!danger||!flexible)){doAct('c_hand','','switch');continue}
    if(range&&!holdShell&&meleeActive()&&inReach(target)&&c.ap>=wAP()&&(!danger||!flexible)){doAct('c_atk','','attack');continue}
    if(HERO_STANCES.guard.open()&&c.ap>=1){doAct('c_guard');continue}
    doAct('c_end');
  }
  return {seed,id,strategy,food,sling,start,outcome:(s.c.wins||0)>wins?'win':s.cb?'limit':'lose',
    hp:s.h.hp,damage,heal,turns,steps,ap,idle,portions:food0-(s.inv.ash||0),
    stolen:c.stolen||{},broken:c.broken||[]};
}
for(const id of IDS){
  for(const strategy of strategies)for(const seed of seeds)
    console.log('TRIAL '+JSON.stringify(attempt(id,strategy,seed)));
  if(id==='gullrack')for(const seed of seeds)console.log('TRIAL '+JSON.stringify(attempt(id,'ranged',seed,false,true)));
  if(['drown1','raid','shellback'].includes(id))for(const seed of seeds)
    console.log('TRIAL '+JSON.stringify(attempt(id,'tactical',seed,true)));
}
`);
