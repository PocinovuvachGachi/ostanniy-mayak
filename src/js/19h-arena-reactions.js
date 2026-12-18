/* Реакції належать бою й відраховують раунди, не реальний час. */
const ARENA_PLANK_HIT=3;
const arenaReactionAt=(c,x,y)=>c.reactions?.find(e=>e.x===x&&e.y===y);
function arenaValidateReactions(c){
  if(c.reactions==null)return;
  if(!Array.isArray(c.reactions))throw Error('Некоректні реакції арени');
  const keys=new Set();
  for(const e of c.reactions){
    const k=e?.x+','+e?.y;
    if(e?.kind!=='plank'||!inBounds(c,e.x,e.y)||tileAt(c,e.x,e.y)!=='p'||
      !Number.isSafeInteger(e.due)||e.due<=(c.round||0)||e.due>(c.round||0)+2||keys.has(k))
      throw Error('Некоректне попередження на арені');
    keys.add(k);
  }
}
function arenaCrackPlank(c,x,y){
  if(c.gen?.zone!=='wrecks'||c.gen.comp!=='wrecks_deck'||tileAt(c,x,y)!=='p'||arenaReactionAt(c,x,y))return;
  (c.reactions??=[]).push({kind:'plank',x,y,due:(c.round||0)+2});
  cbLog('Дошки тріснули. Настил проламається наприкінці наступного ходу.');
}
function arenaResolveReactions(c){
  if(!c.reactions?.length)return;
  const due=c.reactions.filter(e=>e.due<=c.round);
  c.reactions=c.reactions.filter(e=>e.due>c.round);
  for(const {kind,x,y} of due){
    if(kind!=='plank'||tileAt(c,x,y)!=='p')continue;
    arenaWrite(c,x,y,'r');
    cbLog('Проламався настил. Через уламки тепер важче пройти.');
    const u=unitAt(c,x,y);
    if(u&&!isObj(u)&&!EN[u.t].fly){
      u.hp-=ARENA_PLANK_HIT;
      fxP({t:'txt',x,y,v:'−'+ARENA_PLANK_HIT,k:'hit'},80,u);
      if(!u.hid)cbLog(E(EN[u.t].n)+': −'+ARENA_PLANK_HIT+' здоров’я від уламків.');
      if(u.hp<=0)kill(u);
    }
    if(c.hx===x&&c.hy===y){
      s.h.hp-=ARENA_PLANK_HIT;
      fxP({t:'txt',x,y,v:'−'+ARENA_PLANK_HIT,k:'hurt'},80);
      cbLog('Ти не встиг відійти від настилу: −'+ARENA_PLANK_HIT+' здоров’я.');
    }
  }
}
