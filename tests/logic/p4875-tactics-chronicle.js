require('../harness')(`(()=>{
let fails=0;const A=(ok,m)=>{if(!ok){fails++;console.log('FAIL',m)}};
const reload=()=>{const g=localStorage.getItem,raw=JSON.stringify(s);localStorage.getItem=()=>raw;load();localStorage.getItem=g};
const ct=k=>s.mom.filter(e=>e.ref==='tac:'+k).length;
const reward=()=>JSON.stringify([s.r,s.inv,s.h.xp,s.kills,s.cb.pK,s.cb.pXP]);
function cargo(){
  const L=arenaGenerate({zone:'wrecks',rank:2,enc:ENC.t_wrecks2,seed:123,comp:'wrecks_hull'});
  s.eq.weapon='knife';startFight('t_wrecks2','T:wrecks:2',L);
  const c=s.cb,b=c.u.find(u=>u.t==='arenaCargo');b.hp=1;
  const pos=ARENA_REACTION_STEPS.map(([dx,dy])=>[b.x+dx,b.y+dy]).find(([x,y])=>arenaCargoZone(c,b,x,y)&&!unitAt(c,x,y));
  [c.hx,c.hy]=pos;c.ap=12;
  return {c,b};
}
function plank(){
  const L=arenaGenerate({zone:'wrecks',rank:2,enc:ENC.t_wrecks2,seed:123,comp:'wrecks_deck'});
  s.eq.weapon='oar';startFight('t_wrecks2','T:wrecks:2',L);
  const c=s.cb,u=c.u[0];c.u=[u];c.map=['........','........','E.p.....','........','........'];
  c.hx=1;c.hy=2;c.ap=12;u.x=2;u.y=2;u.hp=u.max=100;u.hid=0;return {c,u};
}
s=fresh();s.f.crab1=1;const rand=Math.random;Math.random=()=>0;
try{
  let {c,b}=cargo();heroMelee(b,false);A(!ct('cargo'),'збивання до попередження не записується');
  ({c,b}=cargo());envTurn(c);envTurn(c);envTurn(c);A(!ct('cargo'),'падіння від бездіяльності не записується');
  ({c,b}=cargo());envTurn(c);envTurn(c);const pay=reward();
  Math.random=()=>.999999;A(!heroMelee(b,false)&&!ct('cargo'),'промах не записується');
  Math.random=()=>0;A(heroMelee(b,false)&&ct('cargo')===1&&reward()===pay,'контрольоване зрізання записано без нагороди');
  reload();A(ct('cargo')===1&&refValid('tac:cargo'),'стабільний ref після reload');
  ({c,b}=cargo());envTurn(c);envTurn(c);heroMelee(b,false);A(ct('cargo')===1,'новий бій не дублює запис');
  let u;({c,u}=plank());heroMelee(u,true);u.x=5;envTurn(c);envTurn(c);A(!ct('plank'),'порожній пролом не записується');
  ({c,u}=plank());heroMelee(u,true);u.hid=1;envTurn(c);envTurn(c);A(!ct('plank'),'прихованого ворога не видано літописом');
  ({c,u}=plank());heroMelee(u,true);A(!ct('plank'),'до підтвердженого наслідку запису немає');
  const p2=reward();envTurn(c);envTurn(c);A(ct('plank')===1&&reward()===p2,'уламки влучили, запис не дає XP або здобичі');
  reload();A(ct('plank')===1&&refValid('tac:plank')&&!refValid('tac:unknown'),'реєстр допускає тільки два відомі записи');
  ({c,u}=plank());heroMelee(u,true);envTurn(c);envTurn(c);A(ct('plank')===1,'повтор не дублює');
}finally{Math.random=rand}
console.log('fails',fails);
})()`);
