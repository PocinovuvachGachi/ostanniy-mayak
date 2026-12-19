/* Координати бою — від нуля. Поза полем сусідство бачить скелю. */
const gridSize=c=>({w:c.map[0].length,h:c.map.length});
const inBounds=(c,x,y)=>Number.isSafeInteger(x)&&Number.isSafeInteger(y)&&x>=0&&y>=0&&y<c.map.length&&x<c.map[0].length;
// Спільні властивості клітинки. Висота укриття, прохідність і видимість незалежні.
const ARENA_OPEN={blocked:false,water:false,opaque:false,cover:0,walkCost:1};
const ARENA_TRAITS={
  '#':{...ARENA_OPEN,blocked:true,opaque:true,cover:40},
  '+':{...ARENA_OPEN,blocked:true,cover:25},
  '~':{...ARENA_OPEN,water:true,walkCost:2},
  v:{...ARENA_OPEN,walkCost:2}, // прядки водоростей на оголеній кромці
  m:{...ARENA_OPEN,walkCost:2}, // низькі згустки Мли не затуляють огляд
  r:{...ARENA_OPEN,walkCost:4}, // проламаний настил, що лишається прохідним
  p:{...ARENA_OPEN,walkCost:3}, // прогнилі дошки: потрібен обережний крок
  f:{...ARENA_OPEN,opaque:true},
};
const arenaTileTraits=t=>ARENA_TRAITS[t]||ARENA_OPEN;
const tileAt=(c,x,y)=>inBounds(c,x,y)?c.map[y][x]:'#';
function arenaWrite(c,x,y,t){
  if(!inBounds(c,x,y)||!arenaRow(t)||t.length!==1)throw RangeError('Клітинка поза картою');
  c.map[y]=c.map[y].slice(0,x)+t+c.map[y].slice(x+1);
}
const arenaRow=r=>typeof r==='string'&&/^[.~fvpmr+#E]+$/.test(r);
function validateArena(c){
  if(!Array.isArray(c.map)||!c.map.length||!c.map.every(r=>arenaRow(r)&&r.length===c.map[0].length))
    throw Error('Некоректна карта бою');
  const check=(x,y)=>{if(!inBounds(c,x,y))throw RangeError('Координати арени '+x+','+y)};
  check(c.hx,c.hy);
  arenaValidateReactions(c);
  for(const u of c.u){if(!own(EN,u.t))throw Error('Невідомий учасник '+u.t);check(u.x,u.y)}
  for(const p of [...c.traps,...c.fire])check(p.x,p.y);
  for(const [round,wave] of c.scenario.waves){
    if(!Number.isSafeInteger(round)||round<1)throw Error('Невідома хвиля');
    for(const [t,x,y] of wave){if(!own(EN,t))throw Error('Невідоме підкріплення');check(x,y)}
  }
  for(const e of c.fx||[]){
    if(e.x!=null)check(e.x,e.y);
    if(e.x0!=null){check(e.x0,e.y0);check(e.x1,e.y1)}
    for(const p of e.p||[])check(...p);
  }
}
// Єдиний постачальник розкладки цього етапу. Порядок e визначає зустріч.
function arenaScenario(enc){
  return {tide:!!enc.tide,waves:JSON.parse(JSON.stringify(enc.waves||[]))};
}
function fixedLayout(enc){
  return {a:enc.a,map:ARENA[enc.a],h:enc.h.slice(),positions:enc.e.map(([,x,y])=>[x,y]),
    palis:enc.palis||[],traps:enc.traps||[],scenario:arenaScenario(enc)};
}
// Діагностика даних окрема від структури. Чинні винятки зафіксовано тестами.
function arenaConflicts(c){
  const occupied=new Set(),issues=[];
  for(const {t,x,y} of [{t:'hero',x:c.hx,y:c.hy},...c.u]){
    const key=x+','+y,tile=tileAt(c,x,y);
    if(solid(tile)||occupied.has(key))issues.push([t,x,y,occupied.has(key)?'occupied':tile]);
    occupied.add(key);
  }
  return issues;
}
const arenaObjectDef=u=>u&&own(ARENA_OBJECTS,u.t)?ARENA_OBJECTS[u.t]:null;
const ARENA_OBJECT_COVER={low:20,mid:30,high:40};
const arenaObjectCover=u=>Math.max(u?.reinforced?25:0,arenaObjectDef(u)?.cover??ARENA_OBJECT_COVER[arenaObjectDef(u)?.height]??0);
function arenaObjectUnits(L,c){
  if(L.objects==null)return [];
  if(!Array.isArray(L.objects)||L.objects.length>1)throw Error('Некоректні об’єкти арени');
  const used=new Set(c.u.map(u=>u.x+','+u.y));
  return L.objects.map(o=>{
    if(!(o?.t==='barrel'||arenaObjectDef(o))||!inBounds(c,o.x,o.y)||tileAt(c,o.x,o.y)!=='.'||dist(c.hx,c.hy,o.x,o.y)<3||used.has(o.x+','+o.y))
      throw Error('Конфлікт позиції об’єкта');
    return {t:o.t,x:o.x,y:o.y,hp:EN[o.t].hp};
  });
}
function prepareArena(enc,provided){
  const layout=provided||fixedLayout(enc);
  const {a,map,h:[hx,hy],positions,palis,traps,scenario}=layout;
  if(positions.length!==enc.e.length)throw Error('Неповна розкладка');
  const e=enc.e.map(([t,,, ...rest],i)=>[t,...positions[i],...rest]);
  const c={map,hx,hy,scenario,u:e.map(([t,x,y])=>({t,x,y})),fire:[],traps:traps.map(([x,y])=>({x,y}))};
  validateArena(c);
  for(const [x,y] of palis)if(!inBounds(c,x,y))throw RangeError('Частокіл поза картою');
  if(provided&&arenaConflicts(c).length)throw Error('Конфлікт стартових позицій');
  return {...enc,a,map:map.slice(),h:[hx,hy],e,palis,traps,scenario,objects:arenaObjectUnits(layout,c)};
}
// Край поля з клітинкою виходу — для підказки «Втекти» (фіксовані арени: завжди лівий).
function arenaExitEdge(c){const{w,h}=gridSize(c);for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(c.map[y][x]==='E')return x===0?'лівому':x===w-1?'правому':y===0?'верхньому':y===h-1?'нижньому':'лівому';return'лівому'}
