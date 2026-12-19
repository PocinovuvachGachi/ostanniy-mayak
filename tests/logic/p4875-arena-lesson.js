require('../harness')(`(()=>{
let fails=0;const A=(ok,m)=>{if(!ok){fails++;console.log('FAIL',m)}};
const freshFight=()=>{
  const L=arenaGenerate({zone:'nets',rank:2,enc:ENC.t_nets2,seed:123,comp:'nets_shoal'});
  startFight('t_nets2','T:nets:2',L);return s.cb;
};
const reload=()=>{const g=localStorage.getItem,raw=JSON.stringify(s);localStorage.getItem=()=>raw;load();localStorage.getItem=g};
s=fresh();s.f.crab1=1;let c=freshFight();
A(!arenaLessonVisible(c)&&!tutIds().includes('arenaWarnings'),'не показано або розкрито до події');
const before=JSON.stringify([c.ap,s.r,s.inv,s.h.xp,s.dlg.length]);
envTurn(c);
A(arenaLessonVisible(c)&&c.reactions.length===2&&tutIds().includes('arenaWarnings'),'два тайли пориву дають один контекстний урок і запис у довідник');
A(JSON.stringify([c.ap,s.r,s.inv,s.h.xp,s.dlg.length])===before,'немає модалки, ОД, XP чи ресурсів');
reload();c=s.cb;A(arenaLessonVisible(c),'активне пояснення переживає reload');
cAct('c_inspect');cAct('c_arenaLesson');A(!arenaLessonVisible(c)&&!!combatInspectCell(c),'закриття не змінює режим огляду');
reload();c=s.cb;A(!arenaLessonVisible(c)&&tutIds().includes('arenaWarnings'),'закритий урок не повертається після reload і лишається в довіднику');
c=freshFight();envTurn(c);A(!arenaLessonVisible(c)&&c.reactions.length===2,'наступний бій без повторного уроку, але з попередженням');
s=fresh();s.f.crab1=1;c=freshFight();envTurn(c);envTurn(c);
A(!arenaLessonVisible(c)&&tutIds().includes('arenaWarnings'),'прострочене пояснення зникає навіть без закриття');
console.log('fails',fails);
})()`);
