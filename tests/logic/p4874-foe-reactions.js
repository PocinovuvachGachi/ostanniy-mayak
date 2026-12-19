require('../harness')(`(()=>{
let fails=0;
const A=(ok,m)=>{if(!ok){fails++;console.log('FAIL',m)}};
s=fresh();s.f.crab1=1;
const L=arenaGenerate({zone:'wrecks',rank:2,enc:ENC.t_wrecks2,seed:123,comp:'wrecks_deck'});
startFight('t_wrecks2','T:wrecks:2',L);
const c=s.cb,u=c.u.find(v=>v.t==='crabArm');
c.map=['........','........','E.......','........','........'];
c.hx=4;c.hy=2;u.x=2;u.y=2;c.u=[u];u.focus=0;
const I={a:'a',hx:c.hx,hy:c.hy};
const pick=()=>foePlan(c,u,foeV(c),I);
const before=pick(),[x,y]=before.end;
A(before.steps.some(q=>q.t==='atk')&&!(x===u.x&&y===u.y),'початкове зближення з атакою');
c.fire=[{x,y,t:3}];
const after=pick();
A(foeStepC(c,'walk',x,y)===arenaStepCost(c,'walk',false,x,y)&&foeStepC(c,'walk',x,y)===1,'горіння не списує приховані ОД');
A(after.steps.some(q=>q.t==='atk')&&!foeArenaRisk(c,u,...after.end),'ризик змінює позицію, атака лишається');
A(after.steps.filter(q=>q.t==='mv').every(q=>q.cost===q.path.length-1)&&after.steps.filter(q=>q.t==='mv').reduce((a,q)=>a+q.cost,0)<=foeAP(u),'рух списує заявлену ціну й не виходить за ОД');
let prior=0;for(let i=1;i<=5;i++){const score=foeArenaRisk(c,u,x,y,i);A(score>prior,'п’ять рівнів уваги до доступної небезпеки '+i);prior=score}
c.fire=[];arenaWrite(c,x,y,'p');c.round=1;c.reactions=[{kind:'plank',x,y,due:3}];
A(foeArenaRisk(c,u,x,y,5)===0,'за два ходи ще немає негайної шкоди');
c.round=2;
A(foeArenaRisk(c,u,x,y,1)===0&&foeArenaRisk(c,u,x,y,2)>0,'наступна фаза: складніший ворог враховує дошки');
A(foeArenaRisk(c,{...u,t:'gullDive'},x,y,5)===0,'літун не боїться проламування дошки');
u.hid=1;A(foeArenaRisk(c,u,x,y,2)>0&&u.hid,'ризик не змінює видимість');
c.reactions=[];c.fire=[{x,y,t:3}];delete c.gen;
A(foeStepC(c,'walk',x,y)===6&&foeArenaRisk(c,u,x,y,5)===0,'фіксований бій зберігає чинну арифметику');
console.log('fails',fails);
})()`);
