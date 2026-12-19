require('../harness')(`(()=>{
let fails=0;
const A=(ok,m)=>{if(!ok){fails++;console.log('FAIL',m)}};
const reload=()=>{const get=localStorage.getItem,raw=JSON.stringify(s);localStorage.getItem=()=>raw;load();localStorage.getItem=get};
const start=(seed,comp='mist_ring')=>{
  s=fresh();s.f.crab1=1;
  const L=arenaGenerate({zone:'mist',rank:2,enc:ENC.t_mist2,seed,comp});
  startFight('t_mist2','T:mist:2',L);return s.cb;
};
for(let seed=1;seed<=40;seed++){
  let c=start(seed);envTurn(c);envTurn(c);
  const e=c.reactions?.[0];A(e?.kind==='mla'&&e.due===3&&c.reactions.length===1,'одне попередження без туману '+seed);if(!e)continue;
  const {x,y}=e;
  let u=c.u[0];u.x=x;u.y=y;u.focus=5;u.hid=1;c.focus=5;
  A(tileAt(c,x,y)==='.'&&focusValue(u)===5,'повний хід без зміни '+seed);
  reload();c=s.cb;u=c.u[0];
  A(arenaReactionAt(c,x,y)?.kind==='mla','прогноз після reload '+seed);
  envTurn(c);
  A(u.hid&&focusValue(u)===2&&focusValue(c)===5,'імпульс лише на клітинці, не видає прихованого '+seed);
  A(tileAt(c,x,y)==='m'&&!arenaTileTraits('m').opaque&&foeStepC(c,'walk',x,y)===2&&arenaStepCost(c,'walk',false,x,y)===2,'ціна спільна, огляд не перекрито '+seed);
  reload();c=s.cb;u=c.u[0];envTurn(c);
  A(tileAt(c,x,y)==='m'&&focusValue(u)===2&&!c.reactions.length,'повторного імпульсу немає '+seed);
  c=start(seed);envTurn(c);envTurn(c);
  c.u=c.u.filter(v=>v.x!==x||v.y!==y);c.hx=x;c.hy=y;c.focus=2;
  envTurn(c);A(focusValue(c)===0&&tileAt(c,x,y)==='m','той самий імпульс, нижня межа фокусу героя '+seed);
}
let c=start(123,'mist_corr');envTurn(c);envTurn(c);
A(c.reactions?.every(r=>r.kind!=='mla'),'туман має іншу композицію');
c=start(123);delete c.gen;envTurn(c);envTurn(c);A(!c.reactions?.length,'фіксований бій не має імпульсу');
console.log('fails',fails);
})()`);
