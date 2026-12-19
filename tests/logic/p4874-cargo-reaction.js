require('../harness')(`(()=>{
let fails=0;
const A=(ok,m)=>{if(!ok){fails++;console.log('FAIL',m)}};
const reload=()=>{const get=localStorage.getItem,raw=JSON.stringify(s);localStorage.getItem=()=>raw;load();localStorage.getItem=get};
const start=(comp='wrecks_hull')=>{
  s=fresh();s.f.crab1=1;s.eq.weapon='knife';
  const L=arenaGenerate({zone:'wrecks',rank:2,enc:ENC.t_wrecks2,seed:123,comp});
  startFight('t_wrecks2','T:wrecks:2',L);return s.cb;
};
let c=start(),b=c.u.find(u=>u.t==='arenaCargo');
const {x,y}=b,positions=ARENA_REACTION_STEPS.map(([dx,dy])=>[x+dx,y+dy]).filter(([tx,ty])=>arenaCargoZone(c,b,tx,ty));
A(positions.length>=2,'є безпечні для проходу сусідні клітинки тесту');
const [hero,enemy]=positions;
[c.hx,c.hy]=hero;let u=c.u[0];[u.x,u.y]=enemy;u.hp=u.max=100;u.hid=1;
const map=c.map.join('/'),hp=s.h.hp;
envTurn(c);A(!c.reactions?.length,'перший хід без небезпеки');
envTurn(c);A(arenaCargoWarning(c,...hero)?.due===3&&u.hp===100&&s.h.hp===hp,'повний хід попередження без шкоди');
reload();c=s.cb;u=c.u[0];
A(arenaCargoWarning(c,...hero)?.due===3,'прогноз зберігся');
envTurn(c);
A(!unitAt(c,x,y)&&u.hp===97&&s.h.hp===hp-3&&u.hid,'герой і прихований ворог отримали однакову шкоду, ворога не розкрито');
A(!c.log.some(m=>m.includes(EN[u.t].n)&&m.includes('−3')),'журнал не називає прихованого');
A(!c.reactions.length&&c.map.join('/')===map&&canStand(c,x,y,'walk'),'прохід звільнений, карта й вихід не змінено');
reload();c=s.cb;envTurn(c);A(!unitAt(c,x,y)&&s.h.hp===hp-3,'після reload падіння не повторюється');
c=start();envTurn(c);envTurn(c);b=unitAt(c,x,y);[c.hx,c.hy]=hero;c.ap=6;b.hp=1;
const rng=Math.random;Math.random=()=>0;
try{A(heroMelee(b,false)&&!unitAt(c,x,y),'стропи зрізано справжнім ударом')}finally{Math.random=rng}
A(!c.reactions.length,'кероване зрізання скасовує небезпеку');
reload();c=s.cb;envTurn(c);A(!c.reactions.length&&s.h.hp===hp,'після зрізання та reload шкоди немає');
c=start();A(unitAt(c,x,y)?.t==='arenaCargo'&&!c.reactions?.length,'повторний бій відновив вантаж');
delete c.gen;envTurn(c);envTurn(c);envTurn(c);A(unitAt(c,x,y)?.t==='arenaCargo'&&!c.reactions?.length,'фіксована арена без нового падіння');
console.log('fails',fails);
})()`);
