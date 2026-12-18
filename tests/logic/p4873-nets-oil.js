/* P4.8.7.3: сіті й олійна бочка — різні композиції, чинні дії і стан збереження. */
require('../harness')(`(()=>{
let fails=0;
const A=(ok,m)=>{if(!ok){fails++;console.log('FAIL',m)}};
const reload=()=>{const get=localStorage.getItem,state=JSON.stringify(s);
  localStorage.getItem=()=>state;load();localStorage.getItem=get};
const inputs=[
  ['nets','nets_cluster','nets_strip','arenaNet'],
  ['wrecks','wrecks_hold','wrecks_deck','barrel'],
];
for(const [zone,comp,other,t] of inputs){
  const encId='t_'+zone+2,enc=ENC[encId],inp={zone,rank:2,enc,seed:123,comp},L=arenaGenerate(inp),O=L.objects?.[0];
  A(O?.t===t&&L.objects.length===1&&arenaCheck(L,enc,inp).ok,t+' на валідній позиції');
  A(!arenaGenerate({...inp,comp:other}).objects,t+' не підміняє механіку іншої композиції');
  if(!O)continue;
  s=fresh();s.f.crab1=1;s.eq.weapon='oar';s.h.a.int=4;s.h.trials={int:2};
  startFight(encId,'T:'+zone+':2',L);
  let c=s.cb,u=unitAt(c,O.x,O.y);
  A(isObj(u)&&!u.ai&&c.u.filter(v=>!isObj(v)).length===enc.e.length,t+' не змінює склад ворогів');
  // Порожня кімната для граничних випадків, окремо від тесту спавну.
  c.map=['........','........','E.......','........','........'];
  c.hx=1;c.hy=2;c.ap=12;c.u=[u,mkUnit(enc.e[0][0],7,4,1)];c.sel=0;
  if(t==='arenaNet'){
    u.x=2;u.y=2;u.hp=5;
    A(los(c,1,2,4,2)&&arenaObjectCover(u)===10,'низькі сіті лишають огляд');
    A(canVault(c,3,2)&&!abOk('shiftCover',u)&&!abOk('brace',u),'сіті можна перестрибнути, не змістити/закріпити');
    A(!Number.isFinite(heroMoveMap(c)[2][2]),'сіті займають клітинку');
    reload();c=s.cb;u=c&&unitAt(c,2,2);
    A(u?.hp===5&&arenaObjectCover(u)===10,'сіті та пошкодження відновлюються');
    if(u){
      const old=Math.random;Math.random=()=>.99;
      try{const hit=w=>{s.eq.weapon=w;return dmgTo(mkUnit(t,5,3,1),2,1,0,'m',{noXP:1})};
        A(hit('knife')===hit('oar')+2,'коротке лезо краще ріже сіті');
      }finally{Math.random=old}
      dmgTo(u,100,1,0,'m');
      A(!c.fire.length&&Number.isFinite(heroMoveMap(c)[2][2]),'розрізано без вибуху, прохід вільний');
    }
  }else{
    u.x=0;u.y=1;
    A(u.hp===3&&arenaObjectCover(u)===0&&movableCover(c).includes(u),'чинні міцність і рухомість бочки');
    A(!coverDestination(c,u,0,2),'процедурну бочку не можна зсунути на вихід');
    act('c_ab','shiftCover');act('c_cell','1,1');
    A(u.reinforced&&u.x===1&&u.y===1&&c.ap===10&&arenaObjectCover(u)===25,'пересування і захист бочки як раніше');
    reload();c=s.cb;u=c&&unitAt(c,1,1);
    A(u?.hp===3&&u.reinforced&&c.ap===10,'позиція та стан бочки після reload');
    if(u){
      const hp=s.h.hp,xp=s.h.xp;dmgTo(u,10,1,0,'m');
      A(!unitAt(c,1,1)&&c.fire.some(f=>f.x===1&&f.y===1)&&s.h.hp<hp&&s.h.xp===xp,'збережено чинний вибух і вогонь без нагороди');
      reload();
      A(s.cb?.fire.some(f=>f.x===1&&f.y===1)&&!unitAt(s.cb,1,1),'вогонь і знищена бочка після reload');
    }
  }
  startFight(encId,'T:'+zone+':2',L);
  A(unitAt(s.cb,O.x,O.y)?.hp===EN[t].hp&&!s.cb.fire.length,'повторна спроба відновлює початковий стан');
}
A(ENC.hold.e.some(([t,x,y])=>t==='barrel'&&x===5&&y===1),'фіксована бочка на місці');
console.log('fails',fails)
})()`);
