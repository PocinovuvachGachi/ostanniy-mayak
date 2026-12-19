/* P4.8.9: чинні одноразові сутички та наслідки перехоплення в першій облозі. */
require('../harness')(`(()=>{
let fails=0;const A=(b,m)=>{if(!b){fails++;console.log('FAIL',m)}},J=JSON.stringify;
function base(){s=fresh();s.tab='shore';s.tabs.shore=1;s.tabs.hero=1;s.f.looked=1;s.eq.weapon='oar';s.h.hp=maxHP();s.b.hearth=3;s.dlg=[];Math.random=()=>.99}
const assets=()=>J([s.r,s.inv,s.kills,s.h.xp,s.h.lvl]);
for(const id of Object.keys(ONEOFF)){
  base();act('oneGo',id);A(!s.cb,'до відкриття немає бою '+id);
  Object.assign(s.f,{crab1:1,rats:1,drown1:1,siege1:1,deckSeen:1,tideSeen:1});s.floors.work=1;s.localZone=ONEOFF[id].sc;
  const before=assets();act('oneGo',id);let c=s.cb;
  if(!c){A(false,'не відкрито '+id);continue}
  A(c.win==='O:'+id&&c.defer&&!c.gen,'окрема фіксована сутичка '+id);
  kill(c.u[0]);const y=c.map.findIndex(row=>row.includes('E'));A(y>=0,'є вихід '+id);c.hx=c.map[y].indexOf('E');c.hy=y;act('c_flee');s.dlg=[];
  A(!s.cb&&!s.oneoff?.[id]&&assets()===before,'відступ не видає відкладеної здобичі '+id);
  act('oneGo',id);c=s.cb;A(c&&c.u.every(u=>u.hp>0),'повторна спроба з цілим складом '+id);
  for(const u of c.u)kill(u);
  act('c_end');s.dlg=[];A(s.oneoff?.[id]&&!s.cb&&assets()!==before,'перемога дає нагороду '+id);
  const after=assets();save();load();s.dlg=[];s.tab='shore';s.localZone=ONEOFF[id].sc;act('oneGo',id);
  A(!s.cb&&assets()===after&&s.oneoff?.[id],'після reload нагорода не повторюється '+id);
}
for(const intercepted of [true,false]){
  base();s.h.lvl=3;s.r.wood=100;s.r.fish=100;s.r.prov=100;s.r.scrap=100;s.raid=1;raidResolve(true);
  let c=s.cb,u=c.u.find(v=>v.role==='thief'),stock=c.u.find(v=>v.t==='stock');
  A(c.win==='raid'&&!s.f.siege1&&!!u&&!!stock&&!c.gen,'справжній склад першої облоги');
  u.x=stock.x+1;u.y=stock.y;const goods=()=>J(['wood','fish','prov','scrap'].map(k=>s.r[k]));
  const before=goods();enemyAct(c,u);
  A(u.loot&&goods()===before&&combatParts().side.includes('несе здобич'),'спочатку видима загроза, без списання');
  save();load();c=s.cb;u=c.u.find(v=>v.role==='thief');A(u.loot,'загроза витримує reload');
  if(intercepted){kill(u);A(c.recov===1&&goods()===before&&!c.stolen,'перехоплення зберігає запаси')}
  else{u.x=c.map[0].length-1;enemyAct(c,u);A(u.gone&&c.stolen.wood===10&&s.r.wood===90,'злодій на виході справді забирає запаси')}
}
console.log('fails',fails)})()`);
