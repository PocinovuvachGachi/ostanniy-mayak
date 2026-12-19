require('../harness')(`(()=>{
let fails=0;
const A=(ok,m)=>{if(!ok){fails++;console.log('FAIL',m)}};
const R=Math.random;
const reload=()=>{const g=localStorage.getItem,raw=JSON.stringify(s);
  localStorage.getItem=()=>raw;load();localStorage.getItem=g};
const base=()=>{
  s=fresh();s.f.crab1=1;s.eq.weapon='oar';
  const enc=ENC.t_wrecks2,L=arenaGenerate({zone:'wrecks',rank:2,enc,seed:123,comp:'wrecks_deck'});
  startFight('t_wrecks2','T:wrecks:2',L);
  const c=s.cb,u=c.u[0];c.map=['........','........','E.p.....','........','........'];
  c.hx=1;c.hy=2;c.ap=50;c.round=0;
  c.u=[u];u.x=2;u.y=2;u.hp=u.max=100;u.hid=0;
  return {c,u,L};
};
try{
  let {c,u,L}=base();
  Math.random=()=>.9999;A(!heroMelee(u,true)&&!arenaReactionAt(c,2,2),'промах не запускає реакцію');
  Math.random=()=>0;A(heroMelee(u,false)&&!arenaReactionAt(c,2,2),'звичайне влучання не запускає реакцію');
  A(heroMelee(u,true)&&arenaReactionAt(c,2,2)?.due===2,'важке влучання позначило настил');
  A(heroMelee(u,true)&&c.reactions.length===1&&c.reactions[0].due===2,'повторний удар не подвоює і не відкладає подію');
  reload();c=s.cb;u=c.u[0];
  A(arenaReactionAt(c,2,2)?.due===2&&c.round===0,'попередження й відлік відновлено');
  const old=u.hp;envTurn(c);
  A(c.round===1&&tileAt(c,2,2)==='p'&&u.hp===old&&arenaReactionAt(c,2,2)?.due===2,'перший перехід ще не проламує дошки');
  envTurn(c);
  A(c.round===2&&tileAt(c,2,2)==='r'&&u.hp===old-3&&!arenaReactionAt(c,2,2),'одна подія наприкінці наступного ходу');
  A(foeStepC(c,'walk',2,2)===4&&foeStepC(c,'fly',2,2)===1&&canStand(c,2,2,'walk')&&tileAt(c,0,2)==='E','нові ціни однакові, вихід і прохід збережено');
  envTurn(c);A(u.hp===old-3,'повторної шкоди немає');
  reload();c=s.cb;A(tileAt(c,2,2)==='r'&&!arenaReactionAt(c,2,2),'пошкоджена поверхня збережена');
  startFight('t_wrecks2','T:wrecks:2',L);
  A(!s.cb.reactions&&!s.cb.map.some(r=>r.includes('r')),'нова спроба не отримала пошкодження');

  ({c,u}=base());heroMelee(u,true);u.x=5;u.y=2;c.hx=2;
  const hp=s.h.hp;envTurn(c);A(s.h.hp===hp,'герой має час відійти');
  envTurn(c);A(s.h.hp===hp-3,'незмінена позиція завдає ті ж 3 здоров’я герою');
  ({c,u}=base());delete c.gen;heroMelee(u,true);A(!c.reactions,'фіксований бій не отримує реакцію');
  ({c}=base());c.reactions=[{kind:'plank',x:0,y:2,due:2}];
  let bad=false;try{validateArena(c)}catch{bad=true}A(bad,'перевірка збереження відхиляє пошкодження виходу');
}finally{Math.random=R}
console.log('fails',fails)
})()`);
