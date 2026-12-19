require('../harness')(`(()=>{
let fails=0;
const A=(ok,m)=>{if(!ok){fails++;console.log('FAIL',m)}};
const reload=()=>{const get=localStorage.getItem,state=JSON.stringify(s);
  localStorage.getItem=()=>state;load();localStorage.getItem=get};
const base=(zone,comp)=>{
  const encId='t_'+zone+2,enc=ENC[encId],inp={zone,rank:2,enc,seed:123,comp};
  const L=arenaGenerate(inp);
  s=fresh();s.f.crab1=1;s.eq.weapon='knife';s.h.a.int=4;s.h.a.str=7;s.h.trials={int:2,str:2,str7:2};
  startFight(encId,'T:'+zone+':2',L);
  return{L,enc,inp};
};
{
  const {L,inp}=base('mist','mist_corr');
  const c=s.cb,y=L.map.findIndex(r=>r.includes('m')),x=L.map[y]?.indexOf('m');
  A(y>=0&&L.map.join('').split('m').length===2&&!L.positions.some(([xx,yy])=>xx===x&&yy===y),'один низький згусток без накладання на спавн');
  A(!arenaGenerate({...inp,comp:'mist_low'}).map.some(r=>r.includes('m')),'не весь туман перетворюється на згустки');
  if(y>=0){
    const cost=heroMoveMap(c)[y][x];
    A(Number.isFinite(cost)&&foeStepC(c,'walk',x,y)===2&&foeStepC(c,'fly',x,y)===1,'ціна входу відповідає виду руху');
    c.ap=cost;act('c_cell',x+','+y);
    A(c.hx===x&&c.hy===y&&c.ap===0,'витрачено прогнозовані ОД');
    reload();
    A(s.cb&&s.cb.ap===0&&s.cb.hx===x&&s.cb.hy===y&&tileAt(s.cb,x,y)==='m','стан після reload');
    const c2=s.cb,hp=s.h.hp;envTurn(c2);A(s.h.hp===hp,'без шкоди від згустку');
    c2.fire=[{x,y,t:2}];envTurn(c2);
    A(s.h.hp===hp-3&&tileAt(c2,x,y)==='m','вогонь окремо від самої поверхні');
  }
}
for(const [zone,comp,t,coverPct] of [
  ['wrecks','wrecks_hull','arenaCargo',30],
  ['stash','stash_broken','arenaRack',15],
]){
  const {L,enc,inp}=base(zone,comp),O=L.objects?.[0];
  A(O?.t===t&&arenaCheck(L,enc,inp).ok,'безпечна позиція: '+t);
  if(!O)continue;
  let c=s.cb,u=unitAt(c,O.x,O.y);
  A(!!u&&arenaObjectCover(u)===coverPct&&c.u.filter(v=>!isObj(v)).length===enc.e.length,'укриття без зміни складу ворогів: '+t);
  c.map=['........','........','E.......','........','........'];c.hx=1;c.hy=2;c.ap=12;
  c.u=[u,mkUnit(enc.e[0][0],7,4,1)];c.sel=0;u.x=2;u.y=2;u.hp=6;
  A(los(c,1,2,4,2)&&!Number.isFinite(heroMoveMap(c)[2][2])&&!abOk('shiftCover',u),'зайнята клітинка, відкритий огляд, не зрушити: '+t);
  if(t==='arenaCargo'){
    A(!canVault(c,3,2)&&!canLeap(c,3,2)&&!abOk('brace',u)&&!cellOk('breakCover',2,2),'вантаж висить надто низько, стропи можна перерізати ударом');
    dmgTo(u,100,1,0,'m');
    A(c.log.some(x=>x.includes('Стропи обірвалися')),'опис падіння');
  }else{
    A(canVault(c,3,2)&&abOk('brace',u)&&cellOk('breakCover',2,2),'низька рама підтримує чинні дії');
    act('c_ab','brace');
    A(u.reinforced&&c.ap===10&&arenaObjectCover(u)===25,'закріплення рами');
    reload();c=s.cb;u=c&&unitAt(c,2,2);
    A(u?.hp===6&&u.reinforced&&c.ap===10,'міцність і закріплення після reload');
    act('c_ab','breakCover');act('c_cell','2,2');
    A(c.ap===8,'розібрати раму коштує передбачені 2 ОД');
  }
  A(!unitAt(c,2,2)&&Number.isFinite(heroMoveMap(c)[2][2])&&!c.fire.length,'після руйнування клітинка вільна: '+t);
  reload();
  A(s.cb&&!unitAt(s.cb,2,2),'зруйнований об’єкт не повертається після reload: '+t);
}
console.log('fails',fails)
})()`);
