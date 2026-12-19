/* Реакції належать бою й відраховують раунди, не реальний час. */
const ARENA_MOD_LIMITS={1:[0,1],2:[0,2],3:[1,2]};
const ARENA_MOD_GROUP={plank:'object',oil:'object',cargo:'object',tide:'terrain',fog:'terrain',wind:'terrain',mla:'terrain'};
const ARENA_MOD_III={
  pools_slab:['pools',['tide','wind']],nests_crown:['nests',['wind']],
  wrecks_martin:['wrecks',['wind']],stash_core:['stash',['wind']],
  nets_tangle:['nets',['wind']],mist_islet:['mist',['mla','wind']],
};
const ARENA_MOD_SUPPORTED={
  wrecks_deck:['wrecks',2,['plank']],wrecks_hold:['wrecks',2,['oil']],wrecks_hull:['wrecks',2,['cargo']],
  pools_flood:['pools',2,['tide']],mist_corr:['mist',2,['fog']],nets_shoal:['nets',2,['wind']],mist_ring:['mist',2,['mla']],
};
function arenaModsCompatible(a,b){
  return Object.hasOwn(ARENA_MOD_GROUP,a)&&Object.hasOwn(ARENA_MOD_GROUP,b)&&ARENA_MOD_GROUP[a]!==ARENA_MOD_GROUP[b];
}
function arenaSelectModifiers(rank,candidates){
  const limit=ARENA_MOD_LIMITS[rank]?.[1]||0,chosen=[];
  for(const kind of candidates){
    if(chosen.length>=limit)break;
    if(Object.hasOwn(ARENA_MOD_GROUP,kind)&&chosen.every(id=>arenaModsCompatible(id,kind)))chosen.push(kind);
  }
  return chosen;
}
function arenaModsBudgetOk(rank,ids){
  const limit=ARENA_MOD_LIMITS[rank];
  return !!limit&&ids.length>=limit[0]&&ids.length<=limit[1]&&ids.length===arenaSelectModifiers(rank,ids).length;
}
// Таблиця не розкривається в інтерфейсі. Гравець бачить лише фактичне попередження.
const ARENA_NO_MODS=Object.freeze([]);
const ARENA_MOD_PLANS=Object.fromEntries(Object.entries(ARENA_MOD_SUPPORTED).map(([comp,[zone,rank,choices]])=>
  [comp,{zone,rank,ids:Object.freeze(arenaSelectModifiers(rank,choices))}]));
const arenaIIIOptions=g=>{
  const v=g?.rank===3&&Object.hasOwn(ARENA_MOD_III,g.comp)?ARENA_MOD_III[g.comp]:null;
  return v?.[0]===g?.zone&&v?v[1]:ARENA_NO_MODS;
};
function arenaModInit(c){
  for(const id of arenaIIIOptions(c.gen)){
    if(id==='tide'&&!arenaWeatherSpots(c,arenaTideGround).length)continue;
    if(id!=='tide'&&!arenaWeatherSpots(c,arenaWeatherGround).length)continue;
    c.arenaMod3=id;return;
  }
}
function arenaModPlan(c){
  if(c.gen?.rank===3)return arenaIIIOptions(c.gen).includes(c.arenaMod3)?[c.arenaMod3]:ARENA_NO_MODS;
  const g=c.gen,p=g&&own(ARENA_MOD_PLANS,g.comp)?ARENA_MOD_PLANS[g.comp]:null;
  return p&&p.zone===g.zone&&p.rank===g.rank?p.ids:ARENA_NO_MODS;
}
const arenaModHas=(c,id)=>arenaModPlan(c).includes(id);
const arenaLessonId='arenaWarnings';
function arenaAnnounce(c,e){
  (c.reactions??=[]).push(e);
  if(c!==s.cb||!c.gen||s.tutSeen?.[arenaLessonId])return;
  tutRemember(arenaLessonId);
  c.arenaLesson={kind:e.kind,x:e.x,y:e.y,due:e.due};
}
function arenaLessonVisible(c){
  const L=c.arenaLesson;
  return !!L&&!c.over&&!!c.reactions?.some(e=>e.kind===L.kind&&e.x===L.x&&e.y===L.y&&e.due===L.due);
}
const ARENA_PLANK_HIT=3;
const arenaOilHold=c=>arenaModHas(c,'oil');
const ARENA_REACTION_STEPS=[[0,-1],[-1,0],[1,0],[0,1]];
const arenaOilDry=(c,x,y)=>tileAt(c,x,y)==='.';
const arenaOilTarget=(c,x,y)=>arenaOilDry(c,x,y)&&!!c.gen?.entry&&dist(x,y,c.gen.entry.x,c.gen.entry.y)>=4;
const arenaOilSource=(c,x,y)=>c.fire?.some(f=>f.x===x&&f.y===y&&f.oil===1&&f.t>0);
function arenaOilNeighbor(c,x,y){
  return ARENA_REACTION_STEPS.map(([dx,dy])=>[x+dx,y+dy]).find(([tx,ty])=>arenaOilTarget(c,tx,ty)&&
    !c.fire?.some(f=>f.x===tx&&f.y===ty)&&!arenaReactionAt(c,tx,ty));
}
function arenaOilSpill(c,x,y){
  if(!arenaOilDry(c,x,y))return;
  const fire=c.fire.find(f=>f.x===x&&f.y===y);
  if(fire)Object.assign(fire,{oil:1,t:3});else c.fire.push({x,y,t:3,oil:1});
  const to=arenaOilNeighbor(c,x,y);
  if(!to)return;
  arenaAnnounce(c,{kind:'oilWood',x:to[0],y:to[1],sx:x,sy:y,due:(c.round||0)+2});
  cbLog('Від олії димить сусідня дошка. Вона може зайнятися наприкінці наступного ходу.');
}
function arenaQuenchOil(c){
  if(!arenaOilHold(c))return;
  c.fire=c.fire.filter(f=>!f.oil||tileAt(c,f.x,f.y)!=='~');
  if(c.reactions)c.reactions=c.reactions.filter(e=>e.kind!=='oilWood'||
    arenaOilTarget(c,e.x,e.y)&&arenaOilSource(c,e.sx,e.sy));
}
const arenaWeatherGround=(c,x,y)=>tileAt(c,x,y)==='.'&&!!c.gen?.entry&&dist(x,y,c.gen.entry.x,c.gen.entry.y)>=4;
function arenaWeatherSpots(c,match){
  const spots=[];
  for(let y=1;y<c.map.length-1;y++)for(let x=1;x<c.map[y].length-1;x++)if(match(c,x,y))spots.push([x,y]);
  return spots;
}
const arenaTidePool=c=>arenaModHas(c,'tide');
const arenaTideSafe=(c,x,y)=>arenaTidePool(c)&&arenaTideGround(c,x,y);
function arenaTideGround(c,x,y){
  if(!arenaWeatherGround(c,x,y))return false;
  const near=ARENA_REACTION_STEPS.map(([dx,dy])=>[x+dx,y+dy]);
  if(!near.some(([tx,ty])=>tileAt(c,tx,ty)==='~'))return false;
  const dry=(tx,ty)=>['.','v','E'].includes(tileAt(c,tx,ty));
  const exits=near.filter(([tx,ty])=>dry(tx,ty));
  if(exits.length<2)return false;
  // Суха обхідна стежка в кільці 3×3: жоден сухий вихід клітинки не відрізається.
  const q=[exits[0]],seen=new Set([exits[0].join(',')]);
  for(const [px,py] of q)for(const [dx,dy] of ARENA_REACTION_STEPS){
    const tx=px+dx,ty=py+dy,k=tx+','+ty;
    if(dist(x,y,tx,ty)!==1||seen.has(k)||!dry(tx,ty))continue;
    seen.add(k);q.push([tx,ty]);
  }
  return exits.every(v=>seen.has(v.join(',')));
}
function arenaQueueTide(c){
  if(c.round!==1||!arenaTidePool(c))return;
  const list=[];
  for(let y=1;y<c.map.length-1;y++)for(let x=1;x<c.map[y].length-1;x++)
    if(arenaTideSafe(c,x,y)&&!arenaReactionAt(c,x,y))list.push([x,y]);
  if(!list.length)return;
  const [x,y]=list[agHash(c.gen.seed,'arena-tide')%list.length];
  arenaAnnounce(c,{kind:'tide',x,y,due:2});
  cbLog('Приплив підступає. Позначену клітинку заллє наприкінці цього ходу.');
}
const arenaFogCorridor=c=>arenaModHas(c,'fog');
function arenaFogEdge(c,x,y){
  return arenaFogCorridor(c)&&!!c.gen.entry&&dist(x,y,c.gen.entry.x,c.gen.entry.y)>=4&&
    ARENA_REACTION_STEPS.some(([dx,dy])=>tileAt(c,x+dx,y+dy)==='m');
}
function arenaFogSpot(c,x,y){
  if(x<1||y<1||x>=c.map[0].length-1||y>=c.map.length-1||tileAt(c,x,y)!=='.'||!arenaFogEdge(c,x,y))return false;
  const clear=(tx,ty)=>{const t=arenaTileTraits(tileAt(c,tx,ty));return !t.opaque&&!t.blocked};
  return [[1,0],[0,1]].some(([dx,dy])=>clear(x-dx,y-dy)&&clear(x+dx,y+dy));
}
function arenaQueueFog(c){
  if(c.round!==2||!arenaFogCorridor(c))return;
  const spots=[];
  for(let y=1;y<c.map.length-1;y++)for(let x=1;x<c.map[y].length-1;x++)
    if(arenaFogSpot(c,x,y)&&!arenaReactionAt(c,x,y))spots.push([x,y]);
  if(!spots.length)return;
  const [x,y]=spots[agHash(c.gen.seed,'arena-fog')%spots.length];
  arenaAnnounce(c,{kind:'fogRise',x,y,due:3});
  cbLog('Туман насувається. Наприкінці цього ходу він перекриє огляд крізь позначену клітинку.');
}
const arenaWindShoal=c=>arenaModHas(c,'wind');
const arenaWindSpot=(c,x,y)=>arenaWindShoal(c)&&arenaWeatherGround(c,x,y);
const arenaWindCost=(c,mode,x,y)=>mode!=='swim'&&arenaWindShoal(c)&&arenaReactionAt(c,x,y)?.kind==='windOn'?1:0;
function arenaQueueWind(c){
  if(c.round!==1||!arenaWindShoal(c))return;
  const pairs=[];
  for(let y=1;y<c.map.length-1;y++)for(let x=1;x<c.map[y].length-1;x++){
    if(!arenaWindSpot(c,x,y))continue;
    for(const [dx,dy] of [[1,0],[0,1]])if(arenaWindSpot(c,x+dx,y+dy))pairs.push([[x,y],[x+dx,y+dy]]);
  }
  if(!pairs.length&&c.gen.rank===3)for(const cell of arenaWeatherSpots(c,arenaWindSpot))pairs.push([cell]);
  if(!pairs.length)return;
  const pair=pairs[agHash(c.gen.seed,'arena-wind')%pairs.length];
  for(const [x,y] of pair)arenaAnnounce(c,{kind:'windRise',x,y,due:2});
  cbLog((c.gen.zone==='stash'?'Насувається протяг.':'Насувається порив.')+' Позначена ділянка коштуватиме на 1 ОД більше після цього ходу.');
}
const ARENA_CARGO_HIT=3;
const arenaCargoHull=c=>arenaModHas(c,'cargo');
const arenaCargoZone=(c,e,x,y)=>{
  const t=tileAt(c,x,y);
  return Math.abs(e.x-x)+Math.abs(e.y-y)<=1&&t!=='E'&&!solid(t);
};
const arenaCargoWarning=(c,x,y)=>c.reactions?.find(e=>e.kind==='cargo'&&arenaCargoZone(c,e,x,y));
function arenaQueueCargo(c){
  if(c.round!==2||!arenaCargoHull(c))return;
  const u=c.u.find(u=>u.t==='arenaCargo'&&u.hp>0);
  if(!u)return;
  arenaAnnounce(c,{kind:'cargo',x:u.x,y:u.y,due:3});
  cbLog('Стропи тріщать. Відійди з позначеної зони або переріж їх, доки вантаж не впав сам.');
}
function arenaCancelCargo(c,u){
  if(c.reactions)c.reactions=c.reactions.filter(e=>e.kind!=='cargo'||e.x!==u.x||e.y!==u.y);
}
function arenaDropCargo(c,e){
  const obj=unitAt(c,e.x,e.y);
  if(obj?.t!=='arenaCargo')return;
  kill(obj);
  for(const u of c.u){
    if(u.hp<=0||isObj(u)||!arenaCargoZone(c,e,u.x,u.y))continue;
    u.hp-=ARENA_CARGO_HIT;
    fxP({t:'txt',x:u.x,y:u.y,v:'−'+ARENA_CARGO_HIT,k:'hit'},80,u);
    if(u.hp<=0)kill(u);
  }
  if(arenaCargoZone(c,e,c.hx,c.hy)){
    s.h.hp-=ARENA_CARGO_HIT;
    fxP({t:'txt',x:c.hx,y:c.hy,v:'−'+ARENA_CARGO_HIT,k:'hurt'},80);
    cbLog('Тебе зачепили уламки вантажу: −'+ARENA_CARGO_HIT+' здоров’я.');
  }
}
const ARENA_MLA_FOCUS=3;
const arenaMlaRing=c=>arenaModHas(c,'mla');
const arenaMlaSpot=(c,x,y)=>arenaMlaRing(c)&&arenaWeatherGround(c,x,y);
function arenaQueueMla(c){
  if(c.round!==2||!arenaMlaRing(c))return;
  const spots=[];
  for(let y=1;y<c.map.length-1;y++)for(let x=1;x<c.map[y].length-1;x++)
    if(arenaMlaSpot(c,x,y))spots.push([x,y]);
  if(!spots.length)return;
  const [x,y]=spots[agHash(c.gen.seed,'arena-mla')%spots.length];
  arenaAnnounce(c,{kind:'mla',x,y,due:3});
  cbLog('Мла збирається біля землі. Наприкінці цього ходу вона вкриє позначену клітинку.');
}
function arenaMlaPulse(c,x,y){
  arenaWrite(c,x,y,'m');
  cbLog('Мла осіла біля землі. Крок пішки коштує 2 ОД, огляд не закрито.');
  if(c.hx===x&&c.hy===y)focusAdd(c,-ARENA_MLA_FOCUS);
  const u=unitAt(c,x,y);
  if(u&&!isObj(u)&&!EN[u.t].fly)focusAdd(u,-ARENA_MLA_FOCUS);
}
const arenaReactionAt=(c,x,y)=>c.reactions?.find(e=>e.x===x&&e.y===y);
function arenaValidateReactions(c){
  if(c.arenaMod3!=null&&(c.gen?.rank!==3||!arenaModsBudgetOk(3,arenaModPlan(c))))throw Error('Некоректний модифікатор арени III');
  if(c.reactions==null)return;
  if(!Array.isArray(c.reactions))throw Error('Некоректні реакції арени');
  const keys=new Set(),winds=[];let oilCount=0,tideCount=0,fogCount=0,mlaCount=0;
  for(const e of c.reactions){
    const k=e?.x+','+e?.y;
    const plank=e?.kind==='plank'&&arenaModHas(c,'plank')&&tileAt(c,e.x,e.y)==='p';
    const oil=e?.kind==='oilWood'&&arenaOilHold(c)&&arenaOilTarget(c,e.x,e.y)&&
      arenaOilDry(c,e.sx,e.sy)&&Math.abs(e.x-e.sx)+Math.abs(e.y-e.sy)===1&&arenaOilSource(c,e.sx,e.sy);
    const tide=e?.kind==='tide'&&e.due===2&&c.round===1&&arenaTideSafe(c,e.x,e.y);
    const fog=e?.kind==='fogRise'&&c.round===2&&e.due===3&&arenaFogSpot(c,e.x,e.y)||
      e?.kind==='fogClear'&&(c.round===3||c.round===4)&&e.due===5&&tileAt(c,e.x,e.y)==='f'&&arenaFogEdge(c,e.x,e.y);
    const wind=arenaWindSpot(c,e?.x,e?.y)&&(e.kind==='windRise'&&c.round===1&&e.due===2||e.kind==='windOn'&&c.round===2&&e.due===3);
    if(wind)winds.push(e);
    const cargo=e?.kind==='cargo'&&arenaCargoHull(c)&&c.round===2&&e.due===3&&inBounds(c,e.x,e.y)&&unitAt(c,e.x,e.y)?.t==='arenaCargo';
    const mla=e?.kind==='mla'&&c.round===2&&e.due===3&&arenaMlaSpot(c,e.x,e.y);
    if(!(plank||oil||tide||fog||wind||cargo||mla)||!Number.isSafeInteger(e.due)||e.due<=(c.round||0)||e.due>(c.round||0)+2||keys.has(k)||oil&&++oilCount>1||tide&&++tideCount>1||fog&&++fogCount>1||mla&&++mlaCount>1)
      throw Error('Некоректне попередження на арені');
    keys.add(k);
  }
  if(winds.length&&((winds.length===1?c.gen.rank!==3:winds.length!==2||Math.abs(winds[0].x-winds[1].x)+Math.abs(winds[0].y-winds[1].y)!==1)))
    throw Error('Некоректна смуга вітру');

}
function arenaCrackPlank(c,x,y){
  if(!arenaModHas(c,'plank')||tileAt(c,x,y)!=='p'||arenaReactionAt(c,x,y))return;
  arenaAnnounce(c,{kind:'plank',x,y,due:(c.round||0)+2});
  cbLog('Дошки тріснули. Настил проламається наприкінці наступного ходу.');
}
function arenaResolveReactions(c){
  if(!c.reactions?.length)return;
  const due=c.reactions.filter(e=>e.due<=c.round);
  c.reactions=c.reactions.filter(e=>e.due>c.round);
  if(due.some(e=>e.kind==='windRise'))cbLog('Порив вітру: крок у позначену смугу дорожчий на 1 ОД протягом цього ходу.');
  if(due.some(e=>e.kind==='windOn'))cbLog('Порив ущух. Ціна руху відновилася.');
  for(const e of due){
    const {kind,x,y,sx,sy}=e;
    if(kind==='mla'){if(arenaMlaSpot(c,x,y))arenaMlaPulse(c,x,y);continue;}
    if(kind==='cargo'){arenaDropCargo(c,e);continue;}
    if(kind==='windRise'){c.reactions.push({kind:'windOn',x,y,due:3});continue;}
    if(kind==='windOn')continue;
    if(kind==='fogRise'){
      if(arenaFogSpot(c,x,y)){
        arenaWrite(c,x,y,'f');c.reactions.push({kind:'fogClear',x,y,due:5});
        cbLog('Туман перекрив огляд на два ходи. Клітинкою можна пройти.');
      }
      continue;
    }
    if(kind==='fogClear'){
      if(tileAt(c,x,y)==='f'){
        arenaWrite(c,x,y,'.');cbLog('Туман розвіявся. Огляд відновлено.');
      }
      continue;
    }
    if(kind==='tide'){
      if(arenaTideSafe(c,x,y)){
        arenaWrite(c,x,y,'~');c.fire=c.fire.filter(f=>f.x!==x||f.y!==y);
        cbLog('Приплив залив позначену клітинку. Пішки крок коштує 2 ОД.');
      }
      continue;
    }
    if(kind==='oilWood'){
      if(arenaOilTarget(c,x,y)&&arenaOilSource(c,sx,sy)&&!c.fire.some(f=>f.x===x&&f.y===y)){
        c.fire.push({x,y,t:2,oil:2}); // Не джерело нового поширення.
        cbLog('Дошка зайнялася. Вогонь тут протримається два ходи.');
      }
      continue;
    }
    if(kind!=='plank'||tileAt(c,x,y)!=='p')continue;
    arenaWrite(c,x,y,'r');
    cbLog('Проламався настил. Через уламки тепер важче пройти.');
    const u=unitAt(c,x,y);
    if(u&&!isObj(u)&&!EN[u.t].fly){
      u.hp-=ARENA_PLANK_HIT;
      fxP({t:'txt',x,y,v:'−'+ARENA_PLANK_HIT,k:'hit'},80,u);
      if(!u.hid){
        cbLog(E(EN[u.t].n)+': −'+ARENA_PLANK_HIT+' здоров’я від уламків.');
        if(!EN[u.t].ally&&!EN[u.t].struct)chronTactic('plank');
      }
      if(u.hp<=0)kill(u);
    }
    if(c.hx===x&&c.hy===y){
      s.h.hp-=ARENA_PLANK_HIT;
      fxP({t:'txt',x,y,v:'−'+ARENA_PLANK_HIT,k:'hurt'},80);
      cbLog('Ти не встиг відійти від настилу: −'+ARENA_PLANK_HIT+' здоров’я.');
    }
  }
}
