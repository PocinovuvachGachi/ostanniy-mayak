/* P4.8.7.1. Штучні карти існують тільки тут. */
require('../harness')(`(()=>{
let fails=0;
const A=(ok,m)=>{if(!ok){fails++;console.log('FAIL',m)}};
const rejects=f=>{try{f();return false}catch{return true}};
const json=JSON.stringify,clone=v=>JSON.parse(json(v));
s=fresh();s.h.lvl=4;s.h.hp=maxHP();s.eq.weapon='oar';
startFight('t_pools1','T:pools:1');
const original=s.cb;
function field(w,h){
  return {...clone(original),hx:0,hy:0,u:[],map:Array(h).fill('.'.repeat(w))};
}
for(const [w,h] of [[1,1],[9,7],[11,7],[13,9],[15,9],[17,11],[8,14],[25,17]]){
  const c=field(w,h);validateArena(c);
  const D=costMap(c,0,0,'walk');
  A(D.length===h&&D.every(r=>r.length===w),'D '+w+'×'+h);
  for(const x of [0,w-1])for(const y of [0,h-1]){
    A(D[y][x]===Math.max(x,y)&&tileAt(c,x,y)==='.','кут '+[x,y]);
    A(cbPath(c,0,0,x,y,'walk').length===1+D[y][x],'довжина');
  }
  for(const [x,y] of [[-1,0],[w,0],[0,h],[0,-1],[NaN,0],[.5,0],[Infinity,1]]){
    A(!inBounds(c,x,y)&&tileAt(c,x,y)==='#'&&!canStand(c,x,y,'walk')&&!foePassT(c,'fly',x,y)&&rejects(()=>arenaWrite(c,x,y,'.')),'поза полем');
  }
}
const c=field(25,17);s.cb=c;
for(const map of [[],[''],['..','.'],['!'],[1]])A(rejects(()=>validateArena({...c,map})),'форма');
for(const bad of [{hx:25},{traps:[{x:0,y:17}]},{fire:[{x:-1,y:0}]},{scenario:{waves:[[1,[['rat',25,1]]]]}},{fx:[{x0:0,y0:0,x1:3,y1:17}]}])
  A(rejects(()=>validateArena({...c,...bad})),'службова координата');
const before=json(c);
for(const p of ['25,0','-1,2','1.2,3','3,17','0,0,2','2,NaN'])cAct('c_cell',p);
A(json(c)===before,'некоректне введення нічого не змінює');
c.map=c.map.map((r,y)=>y%2?'#'.repeat(y%4===1?24:0)+'.'+'#'.repeat(y%4===1?0:24):r);
const path=cbPath(c,0,0,24,16,'walk');
A(path.length===233&&path.every(([x,y],i)=>!i||dist(...path[i-1],x,y)===1),'змійка 232 суміжні кроки');
arenaWrite(c,24,1,'#');A(!cbPath(c,0,0,24,16,'walk').length,'недосяжна ціль');
A(!Number.isFinite(costMap(c,0,0,'walk')[16][24]),'не зрізати кут');
const wet=field(8,3);wet.map=['........','.~~~~~~.','........'];wet.fire=[{x:4,y:0}];
const self=mkUnit('crab',0,0,1);
for(const mode of ['walk','fly']){
  const P=cbPath(wet,0,0,7,1,mode,self),D=costMap(wet,0,0,mode,self);
  const sum=P.slice(1).reduce((n,[x,y])=>n+(mode==='walk'&&tileAt(wet,x,y)==='~'?2:1)+(x===4&&y===0?3:0),0);
  A(sum===D[1][7]&&P.every(([x,y],i)=>!i||dist(...P[i-1],x,y)===1),'вартість '+mode);
}
A(costMap(wet,1,1,'swim')[1][6]===5&&!canStand(wet,0,0,'swim'),'плавання');
const a=field(25,17),b=field(3,2);s.cb=a;b.map=['.#.','...'];
a.u=original.u;b.u=[clone(a.u[0])];b.u[0].x=2;b.u[0].y=0;
const saved=json([a,b]),random=Math.random;let calls=0;Math.random=()=>{calls++;return .5};
const first=cbForecast(a);cbForecast(b);
A(los(a,0,0,2,0)&&!los(b,0,0,2,0)&&!los(b,2,0,0,0)&&cover(b,2,0,0,0)===40,'A/B однаковий a');
A(json(cbForecast(a))===json(first)&&json([a,b])===saved&&!calls,'A/B/A без мутації та RNG');Math.random=random;
arenaWrite(b,1,0,'+');A(los(b,0,0,2,0)&&cover(b,2,0,0,0)===25&&canVault(b,2,0)&&canLeap(b,2,0),'перешкода');
arenaWrite(b,1,0,'f');A(!los(b,0,0,2,0),'туман');
s.cb=a;a.hx=24;a.hy=16;a.heroNet=1;
A(heroMoveMap(a)[16][24]===0&&heroMoveMap(a)[16][23]===Infinity,'сітка');
a.heroNet=0;arenaWrite(a,0,0,'~');a.scenario={tide:true,waves:[[3,[['rat',24,16]]]]};a.round=2;
envTurn(a);const v=a.u.at(-1);
A(tileAt(a,0,1)==='~'&&tileAt(a,1,1)==='.'&&inBounds(a,v.x,v.y)&&dist(24,16,v.x,v.y)===1,'приплив і підкріплення');
A(shellZoneHas({shellTarget:[24,16]},23,15)&&!shellZoneHas({shellTarget:[24,16]},22,15),'зона боса');
A(!freeNear({...a,map:Array(17).fill('#'.repeat(25))},24,16),'нема місця');
for(const u of a.u){const V=foeV(a),M=foeExitMap(a,u,V);
  A(M.length===17&&M[0].length===25,'виходи');
  for(const n of foeReach(a,u,V,[u.x,u.y],5,3).values())A(inBounds(a,n.x,n.y)&&n.cost<=5&&n.steps<=3,'reach');
}
console.log('fails',fails);
})()`);
