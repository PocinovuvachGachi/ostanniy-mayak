require('../harness')(`(()=>{
let fails=0;const A=(ok,m)=>{if(!ok){fails++;console.log('FAIL',m)}};
s=fresh();s.f.crab1=1;s.eq.weapon='oar';
const L=arenaGenerate({zone:'stash',rank:2,enc:ENC.t_stash2,seed:123,comp:'stash_cargo'});
startFight('t_stash2','T:stash:2',L);
let c=s.cb,b=c.u.find(v=>v.t==='arenaCrate'),u=c.u.find(v=>!isObj(v));u.hid=1;
const sig=()=>JSON.stringify([c.ap,c.hx,c.hy,c.sel,c.round,c.u,c.tok,c.mode,s.inv,s.h.hp]);
const base=sig();
cAct('c_inspect');cAct('c_cell',[b.x,b.y].join(','));cAct('c_cell',[b.x,b.y].join(','));
A(combatInspectCell(c).join(',')===[b.x,b.y].join(',')&&sig()===base,'повторний огляд не вибирає ціль і не атакує');
cAct('c_cell',[u.x,u.y].join(','));cAct('c_end');cAct('c_atk');cAct('c_mv','1,0');cAct('c_cell','999,999');
A(combatInspectCell(c).join(',')===[u.x,u.y].join(',')&&sig()===base,'огляд блокує бойові дії, недійсні координати не змінюють вибір');
const g=localStorage.getItem,raw=JSON.stringify(s);localStorage.getItem=()=>raw;load();localStorage.getItem=g;c=s.cb;
A(!!combatInspectCell(c)&&c.u.some(v=>v.hid),'огляд і прихованість переживають reload');cAct('c_inspect');A(!combatInspectCell(c),'вихід з огляду');
c.mode='roll';cAct('c_inspect');cAct('c_cell',[b.x,b.y].join(','));cAct('c_inspect');
A(c.mode==='roll','огляд призупиняє, але не застосовує і не скидає прийом');
console.log('fails',fails);
})()`);
