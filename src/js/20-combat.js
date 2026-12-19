/* ============ TACTICAL COMBAT ============ */
const solid=t=>arenaTileTraits(t).blocked;
const dist=(a,b,c,d)=>Math.max(Math.abs(a-c),Math.abs(b-d));
const sgn=v=>Math.sign(v);
const isObj=u=>!!EN[u.t].obj;
const alive=c=>c.u.filter(u=>u.hp>0&&!isObj(u)&&!EN[u.t].ally);
const DIFF_HP=1.12,DIFF_DMG=0.85;
const ELITE={arm:{n:'броня',d:'+2 броні'},fury:{n:'лють',d:'+30% урону'},swift:{n:'прудкість',d:'+2 до ходу, +10% ухилення'},mist:{n:'туман',d:'+20% ухилення'},tough:{n:'живучість',d:'+50% здоров’я'}};
const eliteCh=()=>Math.min(0.35,Math.max(0,(s.h.lvl-3)*0.045));
function mkUnit(t,x,y,mult,o){const T=EN[t];const hp=Math.round(T.hp*(T.obj||T.exact?1:(mult||1)*(T.ally?1:DIFF_HP)));const u={t,x,y,hp,max:hp,step:0,wind:0,aimed:0,burn:0,bleed:0,stun:0,pin:0,weak:0,acted:0,veil:0};
  if(o&&o.elite&&!T.obj&&!T.boss&&!T.ally){const ks=Object.keys(ELITE);u.el=ks[Math.floor(Math.random()*ks.length)];if(u.el==='tough')u.hp=u.max=Math.round(hp*1.5)}
  if(T.amb)u.hid=1;return u}
const uArm=u=>u.t===SHELL_WIN&&u.shellPhase==='open'||u.openT?0:EN[u.t].arm+(u.el==='arm'?2:0)+(u.ward?2:0)+(u.guardA||0);
const HUMAN={scout:1,brute:1,smuggler:1,harpooner:1,medic:1};
function unitAt(c,x,y){return c.u.find(u=>u.hp>0&&u.x===x&&u.y===y)}
function los(c,x0,y0,x1,y1){if(!inBounds(c,x0,y0)||!inBounds(c,x1,y1))return false;const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0))*4;
  const blocker=c.u?.find(u=>u.hp>0&&arenaObjectDef(u)?.opaque);
  for(let i=1;i<n;i++){const x=Math.round(x0+(x1-x0)*i/n),y=Math.round(y0+(y1-y0)*i/n);
    if((x===x0&&y===y0)||(x===x1&&y===y1))continue;if(arenaTileTraits(tileAt(c,x,y)).opaque||blocker?.x===x&&blocker.y===y)return false}return true}
function cover(c,dx,dy,ax,ay){if(dist(dx,dy,ax,ay)<=1)return 0;const sx=Math.sign(ax-dx),sy=Math.sign(ay-dy);let v=0;
  const k=(x,y)=>{const t=arenaTileTraits(tileAt(c,x,y));v=Math.max(v,t.cover,arenaObjectCover(unitAt(c,x,y)))};
  if(sx)k(dx+sx,dy);if(sy)k(dx,dy+sy);if(sx&&sy)k(dx+sx,dy+sy);return v}
const arenaStepCost=(c,mode,self,x,y)=>(mode==='fly'||mode==='swim'?1:arenaTileTraits(tileAt(c,x,y)).walkCost)+arenaWindCost(c,mode,x,y)+(self&&!c.gen&&c.fire&&c.fire.some(f=>f.x===x&&f.y===y)?3:0);
function costMap(c,sx,sy,mode,self){
  const {w,h}=gridSize(c),D=Array.from({length:h},()=>Array(w).fill(Infinity));
  if(!inBounds(c,sx,sy))return D;
  D[sy][sx]=0;
  const okT=(x,y)=>mode==='fly'?inBounds(c,x,y):canStand(c,x,y,mode);
  // Вартість входу в клітинку завжди ціла і додатна. Черги за
  // відстанню зберігають порядок додавання без сортування після кожного кроку.
  const buckets=[[[sx,sy]]];
  for(let d=0;d<buckets.length;d++){
    if(!buckets[d])continue;
    for(const [x,y] of buckets[d]){
      if(D[y][x]!==d)continue;
      for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
        const nx=x+dx,ny=y+dy;
        if(!okT(nx,ny)||D[ny][nx]<=d+1)continue;
        if(dx&&dy&&mode!=='fly'&&(!okT(x+dx,y)||!okT(x,y+dy)))continue;
        const ou=unitAt(c,nx,ny);
        if((c.hx===nx&&c.hy===ny)||(ou&&ou!==self))continue;
        const nc=d+arenaStepCost(c,mode,self,nx,ny);
        if(nc<D[ny][nx]){
          D[ny][nx]=nc;
          (buckets[nc]??=[]).push([nx,ny]);
        }
      }
    }
  }
  return D;
}
const canStand=(c,x,y,mode)=>{if(!inBounds(c,x,y))return false;const t=arenaTileTraits(c.map[y][x]);return mode==='swim'?t.water:!t.blocked};
/* шлях клітинка за клітинкою (для анімації ходьби): від цілі назад по спадній вартості */
function cbPath(c,x0,y0,x1,y1,mode,self){
  if(!inBounds(c,x0,y0)||!inBounds(c,x1,y1))return [];
  const D=costMap(c,x0,y0,mode,self);
  if(!Number.isFinite(D[y1][x1]))return [];
  const {w,h}=gridSize(c),path=[[x1,y1]];
  const pass=(x,y)=>mode==='fly'?inBounds(c,x,y):canStand(c,x,y,mode);
  let x=x1,y=y1;
  while(x!==x0||y!==y0){
    if(path.length>=w*h)return [];
    const previous=D[y][x]-arenaStepCost(c,mode,self,x,y);
    let found=false;
    // Той самий порядок нічиїх. На старті можливий сценарний виняток.
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]){
      const nx=x+dx,ny=y+dy;
      if(!inBounds(c,nx,ny)||D[ny][nx]!==previous)continue;
      if(dx&&dy&&mode!=='fly'&&(!pass(nx,y)||!pass(x,ny)))continue;
      x=nx;y=ny;path.push([x,y]);found=true;break;
    }
    if(!found)return [];
  }
  return path.reverse();
}
const STEPMS=150;
/* рух юніта з анімацією ходьби по шляху */
function fxWalk(c,u,x1,y1,mode,who){const x0=who==='hero'?c.hx:u.x,y0=who==='hero'?c.hy:u.y;const p=cbPath(c,x0,y0,x1,y1,mode,who==='hero'?null:u);
  if(!p.length){console.warn('Немає маршруту для анімації',x0,y0,x1,y1);return}
  const wet=p.slice(1).filter(([x,y])=>tileAt(c,x,y)==='~').length,d=Math.min(1400,(p.length-1)*STEPMS+wet*60+60);fxP({t:'mv',x0,y0,x1,y1,p,m:mode,d},d,u)}
/* кінець бою: у браузері — спершу доиграти анімацію останніх ударів */
const fxHold=()=>typeof requestAnimationFrame==='function'&&typeof window!=='undefined'&&!RM();
function cbEnd(k){const c=s.cb;if(c&&c.drill){drillEnd(!!c.drill.ok);return}if(c&&fxHold()){c.over=k;c.overT=Date.now()+300;if(k==='lose')cbLog('Ти падаєш на коліна…');else cbLog('Останній ворог падає.');dirty=1;return}
  if(k==='lose')lose();else win()}
function cbOverTick(){const c=s.cb;if(!c||!c.over)return;if(c.drill){c.over=0;drillEnd(!!c.drill.ok);return}if(Date.now()<c.overT||Date.now()<fxBusy+650)return;const k=c.over;c.over=0;if(k==='lose')lose();else win();dirty=1}
/* Оцінка з поточних позицій: рух інших юнітів може змінити доступні шляхи. */
const meleeAt=(c,x,y)=>dist(x,y,c.hx,c.hy)<=1;
const rangedAt=(c,x,y,range,hx=c.hx,hy=c.hy)=>{
  const d=dist(x,y,hx,hy);
  return d<=range&&(d<=1||los(c,x,y,hx,hy));
};
const FOE_SHOTS=['shoot','bolt','spit'];
const FOE_MELEE=['hit','cold','wrap','charge'];
// melee — прямий удар зблизька: панцирні наручі гасять ще meleeRelief() (мінімум 1, як і раніше).
function foeDamage(c,u,base,ign,melee){
  const T=EN[u.t];

  const mult=(c.mult||1)*(T.exact?1:DIFF_DMG)*(u.el==='fury'?1.3:1)*(u.trait==='fury'?1.2:1)*(T.enr&&u.hp<u.max/2?1.3:1)*(u.weak?.5:1);
  return Math.max(1,Math.round(base*mult)-(ign?0:armor())-(melee?meleeRelief():0));
}
const oarWard=()=>{const w=meleeW();return w&&IT[w].fam==='blunt'&&wF(w)>=1?.75:1};
const packBonus=(c,u)=>EN[u.t].pack?c.u.filter(o=>o!==u&&o.hp>0&&EN[o.t].pack&&meleeAt(c,o.x,o.y)).length:0;
function hookLanding(c,u){
  const nx=u.x+sgn(c.hx-u.x),ny=u.y+sgn(c.hy-u.y);
  return canStand(c,nx,ny,'walk')&&!unitAt(c,nx,ny)?[nx,ny]:null;
}
const trapAt=(c,x,y)=>c.traps.findIndex(t=>t.x===x&&t.y===y);
const trapDamage=u=>Math.max(1,8+2*st('mech')+(s.h.ft.engineer?4:0)-uArm(u));
const turnStatusDamage=u=>(u.burn?3:0)+(u.bleed?u.bleedD||2:0);
function foeSurvivesMove(c,u,pos){
  return !pos||pos[0]===u.x&&pos[1]===u.y||trapAt(c,...pos)<0||u.hp>turnStatusDamage(u)+trapDamage(u);
}
const foeHasStock=(c,u)=>c.u.some(v=>v.hp>0&&EN[v.t].struct&&(u.role!=='thief'||v.t==='stock'));
const ambushRevealsNearby=(c,u)=>dist(u.x,u.y,c.hx,c.hy)<=2;
const adjacentAlly=(c,u)=>c.u.find(v=>EN[v.t].ally&&v.hp>0&&dist(v.x,v.y,u.x,u.y)<=1);
const heroCanParry=()=>IT[meleeW()]?.fam==='long';
function foeForecast(c,u,plans){
  const T=EN[u.t],nil={possible:0,certain:0,focusHits:0};
  // P4.8.5: вороги нової моделі — з того самого чистого плану, що й виконання (кожна атака окремо).
  if(u.ai&&foePlanned(u)){if(u.hp<=0||u.gone)return nil;const r=(plans||foeSim(c)).get(u);if(!r)return nil;const hits=r.hits;
    return {possible:hits.filter(h=>!h.sure).reduce((a,h)=>a+h.v,0),certain:hits.filter(h=>h.sure).reduce((a,h)=>a+h.v,0),focusHits:hits.filter(h=>h.sure&&h.dodge).length,hits}}
  if(u.hp<=0||T.obj||T.ally||u.stun||u.hp<=turnStatusDamage(u))return nil;
  const [k,v,,rg]=uIntent(u),near=meleeAt(c,u.x,u.y),d=dist(u.x,u.y,c.hx,c.hy);
  const stock=u.role&&foeHasStock(c,u);
  if(u.role==='thief'&&u.loot||stock&&!near)return nil;
  const earlierActor=c.u.slice(0,c.u.indexOf(u)).some(v=>v.hp>0&&!isObj(v));
  const conditional=earlierActor||stock||u.hid&&!ambushRevealsNearby(c,u);
  // P4.8.6: той самий умовний контракт клешні, що й у foeSimAll — удар із можливим контролем за готової клешні не гарантований.
  const clawCtl=foeClawReady(c)&&(k==='hook'&&!near&&rangedAt(c,u.x,u.y,rg)&&!!hookLanding(c,u)||FOE_MELEE.includes(k)&&(k==='wrap'||!!T.grip&&!foeGripHeld(c,u)));
  const damageForecast=(damage,accurate,depends=false,focus=false)=>{
    const certain=accurate&&!conditional&&!depends&&!clawCtl;
    return {possible:certain?0:damage,certain:certain?damage:0,focusHits:Number(focus&&!u.hid)};
  };
  const fullFocus=guaranteedFocus(enemyFocusSpend(u));
  const meleeForecast=(damage,depends=false)=>damageForecast(damage,fullFocus,
    depends||!!wolfInterceptor(c)||heroCanParry(),fullFocus);
  if(u.t===SHELL_WIN&&k==='shellSweep'){
    return shellZoneHas(u,c.hx,c.hy)?damageForecast(foeDamage(c,u,v,false,false),true):nil;
  }
  if(c.hidden)return nil;
  const damage=(base,ign=false,melee=near)=>foeDamage(c,u,base,ign,melee);
  if(k==='wave')return d<=rg?damageForecast(damage(v*oarWard(),false,false),true):nil;
  if(k==='hook'){
    if(near)return meleeForecast(damage(7*(u.wind?2:1)));
    if(!rangedAt(c,u.x,u.y,rg))return nil;
    const pulled=hookLanding(c,u);
    return damageForecast(pulled?damage(4,false,false):damage(6,false,false),true);
  }
  if(FOE_MELEE.includes(k)){
    const ally=u.t!==SHELL_WIN&&adjacentAlly(c,u);
    if(ally&&!near&&!earlierActor)return nil;
    if(!near){
      const plan=foeMovePlan(c,u,'melee');
      if(!plan?.attack||!foeSurvivesMove(c,u,plan.best))return nil;
    }
    const base=k==='charge'?v*(near?1:1.3):(k==='cold'&&s.rs.a_fog?Math.ceil(v/2):v)+packBonus(c,u);
    return meleeForecast(damage(base*(u.wind?2:1),k==='cold',true),!near||!!ally);
  }
  if(FOE_SHOTS.includes(k)&&!c.smoke){
    const range=rg||1;
    const pos=rangedAt(c,u.x,u.y,range)?[u.x,u.y]:foeMovePlan(c,u,'ranged',range)?.best;
    if(pos&&rangedAt(c,...pos,range)&&foeSurvivesMove(c,u,pos)){
      const moves=pos[0]!==u.x||pos[1]!==u.y;
      return damageForecast(damage(v*oarWard(),k==='bolt',false),fullFocus,moves,fullFocus);
    }
  }
  return nil;
}
// Прогноз після реакцій. Атаки йдуть у порядку дій ворогів; гарантоване ухилення витрачається на першу атаку,
// що інакше влучила б (природний промах заряд не витрачає), тому порядок важливий.
// Нижня межа (certain): усі можливі атаки промахуються, заряди йдуть на перші гарантовані атаки.
// Верхня (certain+possible): усі атаки влучають, заряди йдуть на перші атаки за порядком.
// Больовий поріг знімає до 2 з першого влучання; щит — спільний запас після броні. Неминучі зони не ухиляються.
// opt.guard / opt.dodges дають попередній перегляд стійки до її прийняття.
function cbForecast(c,opt={},plans){

  const dodges=opt.dodges??(c.dodges||0),shield=opt.guard??(c.guard||0),pain=s.h.ft.breath&&!c.breath,cover=shieldOn()?c.cover||0:0;
  const L=[];let focusHits=0;
  for(const u of c.u){
    if(!plans&&foePlanned(u)&&u.hp>0&&!u.gone)plans=foeSim(c);
    const f=foeForecast(c,u,plans);focusHits+=f.focusHits;
    if(f.hits){for(const h of f.hits)L.push({v:h.v,sure:h.sure,dodge:h.dodge,ctl:h.ctl});continue}
    const v=f.certain+f.possible;
    if(v)L.push({v,sure:f.certain>0,dodge:!['wave','shellSweep'].includes(uIntent(u)[0])});
  }
  const loss=sureOnly=>{
    let left=dodges;const hits=[];
    let cv=cover;for(const a of L){if(sureOnly&&!a.sure)continue;if(a.dodge&&left>0){left--;continue}if(a.ctl)continue;let v=a.v;if(a.dodge&&cv){v=Math.max(0,v-cv);cv=0}hits.push(v)}
    if(!hits.length)return 0;
    const sum=hits.reduce((x,y)=>x+y,0);
    // Для нижньої межі поріг знімає з першого влучання; для верхньої — обережно, з найменшого.
    const relief=pain?Math.min(2,sureOnly?hits[0]:Math.min(...hits)):0;
    return Math.max(0,sum-relief-shield);
  };
  const certain=loss(true),most=Math.max(certain,loss(false));
  return {certain,possible:most-certain,focusHits,dodges,shield};
}
function cbThreat(c){const {possible,certain}=cbForecast(c);return possible+certain}
const FAM={leech:'eel',urchin:'crab',harpooner:'silent',medic:'silent',wolf:'fog',gullking:'gull',icedrowned:'fog',toad:'eel',crab:'crab',bigcrab:'crab',crabking:'crab',gull:'gull',eel:'eel',scout:'silent',brute:'silent',gnat:'silent',rat:'silent',hound:'silent',smuggler:'silent',wraith:'fog',drowned:'fog',witch:'fog',heart:'fog',shark:'shark',sentinel:'stone'};
const famRs=u=>!!s.rs['a_'+FAM[u.t]];
const pierceBonus=()=>(s.h.ft.crack?1:0)+(s.rs.weak?1:0)+(s.rs.a_stone?1:0);
const lastStand=()=>s.h.ft.last&&s.h.hp<maxHP()/3?1.5:1;

function startFight(encId,win,layout){if(encId===SHELL_WIN&&(win!==SHELL_WIN||!shellFightReady()||!localState('shellShoal').lair||!localCanAct()))return;if(win===MARTIN_RATS_WIN&&s.f.rats)return;clearToasts();const E0=prepareArena(ENC[encId],layout||undefined);
  tacticalProgress();
  const mult=(E0.mult||1)*(E0.fixed?1:E0.boss?1+(FOEST[stageNo()]-1)*.4:FOEST[stageNo()]),sn=snap(),hpm=win==='raid'&&fuL('hall')>=3?0.85:1;const DR=win==='drill';const u=E0.e.map(([t,x,y,role,ex])=>{const T=EN[t];if(!T.obj&&!T.ally&&!T.drill)s.seenE[t]=1;const v=mkUnit(t,x,y,mult*hpm,{elite:!E0.noElite&&Math.random()<eliteCh()&&stageNo()>1});if(role)v.role=role;if(ex)Object.assign(v,ex);foeInit(v,win);if(T.ally&&s.h.ft.leader){v.hp=v.max=Math.round(v.max*1.5)}return v});
  const foes=u.filter(x=>!EN[x.t].obj&&!EN[x.t].ally);
  for(const {t,x,y} of E0.objects)u.push(mkUnit(t,x,y,1));
  s.cb={focusV:FOCUS.saveVersion,enc:encId,a:E0.a,map:E0.map,scenario:E0.scenario,round:0,fire:[],fx:[],fxt:0,hx:E0.h[0],hy:E0.h[1],u,ap:maxAP(),guard:0,sand:0,wrap:0,breath:0,sel:u.indexOf(foes[0]),win,boss:!!E0.boss,cds:{},traps:[],mode:'',mult,sn,tok:0,wmOn:{},wmCnt:{},wmFirst:[],wmPend:{},smPend:0,smN:0,cover:0,
    title:win==='raid'?'Набіг Мли':win==='crab1'?'Перша сутичка':win===MARTIN_RATS_WIN?MARTIN_RATS_NAME:win&&win.indexOf('S:')===0?SHF[win.slice(2)].n:(win&&win.indexOf('L:')===0?(()=>{const id=win.slice(2);return`${LOC[id.split('.')[0]].n}`})():'Бій'),
    log:[`${foes.filter(x=>!x.hid).map(x=>E(EN[x.t].n)).join(', ')} — бій починається!${E0.waves?' Схоже, вони тут не самі.':''}${E0.tide?' Вода прибуває.':''}${foes.some(x=>x.el)?' Серед них є ветерани.':''}`]};if(!DR)wolfJoin(s.cb,!!(layout&&layout.meta));for(const m of fxFightStart(s.cb))s.cb.log.push(m);
  if(E0.palis)s.cb.map=s.cb.map.map((r,y)=>r.split('').map((ch,x)=>E0.palis.some(q=>q[0]===x&&q[1]===y)&&ch==='.'?'+':ch).join(''));
  if(E0.traps)s.cb.traps=E0.traps.map(([x,y])=>({x,y}));if(E0.bell)s.cb.ap+=2;
  if(!DR&&st('stealth')>=2&&Math.random()<0.06*st('stealth')){s.cb.hidden=1;if(s.h.ft.shadow){s.cb.ap+=2;cbLog('Тінь: +2 ОД за непомітний початок бою.')}cbLog('Ти підкрався непомітно: вороги тебе ще не бачать, а перший удар буде критичним.')}
  if(layout&&layout.meta){s.cb.gen=arenaCbMeta(layout.meta);arenaModInit(s.cb);}beltStart(s.cb);artiFight(s.cb);foresight(s.cb);foePlanAll(s.cb);dirty=1}
// Перевіряємо учасників до додавання в чергу, навіть після hp=0.
// Видимість не можна відновити за координатою або станом наприкінці ходу.
function fxP(e,adv,subject,target){
  const c=s.cb;
  if(!c||e.hidden||subject?.hid||target?.hid)return;
  c.fx=c.fx||[];c.fxt=c.fxt||0;
  e.at=c.fxt;c.fx.push(e);c.fxt+=adv||0;
}
function addFire(c,x,y){c.fire=c.fire||[];const cand=[[x,y],...[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]].sort(()=>Math.random()-.5).slice(0,2).map(([dx,dy])=>[x+dx,y+dy])];
  for(const[fx,fy]of cand){const tt=tileAt(c,fx,fy);if(solid(tt)||tt==='~'||tt==='#')continue;const f=c.fire.find(q=>q.x===fx&&q.y===fy);if(f)f.t=3;else c.fire.push({x:fx,y:fy,t:3})}}
function freeNear(c,x,y){for(let r=0;r<5;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){const nx=x+dx,ny=y+dy;if(canStand(c,nx,ny,'walk')&&tileAt(c,nx,ny)!=='~'&&!unitAt(c,nx,ny)&&!(nx===c.hx&&ny===c.hy))return[nx,ny]}return null}
function envTurn(c){c.round=(c.round||0)+1;const E0=c.scenario;
  arenaQuenchOil(c);
  if(c.fire&&c.fire.length){for(const f of c.fire){for(const u of c.u)if(u.hp>0&&!isObj(u)&&u.x===f.x&&u.y===f.y){u.hp-=3;fxP({t:'txt',x:u.x,y:u.y,v:'−3',k:'hit'},80,u);if(!u.hid)cbLog(`${E(EN[u.t].n)} стоїть у вогні: −3.`);if(u.hp<=0)kill(u)}
      if(c.hx===f.x&&c.hy===f.y){s.h.hp-=3;fxP({t:'txt',x:c.hx,y:c.hy,v:'−3',k:'hurt'},80);cbLog('Ти стоїш у вогні: −3 здоров’я.')}}
    c.fire.forEach(f=>f.t--);c.fire=c.fire.filter(f=>f.t>0)}
  if(E0.tide&&c.round%3===0&&(c.tides||0)<3){c.tides=(c.tides||0)+1;const m=c.map.map(r=>r.split(''));let n=0;
    for(let y=0;y<m.length;y++)for(let x=0;x<m[0].length;x++)if(c.map[y][x]==='.'&&[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>(c.map[y+dy]||'')[x+dx]==='~')){m[y][x]='~';n++}
    c.map=m.map(r=>r.join(''));if(n)cbLog('Приплив: вода наступає на мілину. Ходити стає важче.')}
  arenaQuenchOil(c);arenaResolveReactions(c);arenaQueueTide(c);arenaQueueFog(c);arenaQueueWind(c);arenaQueueCargo(c);arenaQueueMla(c);
  for(const w of E0.waves||[])if(w[0]===c.round){const add=[];for(const[tp,x,y]of w[1]){const q=freeNear(c,x,y);if(!q)continue;const T=EN[tp],hp=Math.round(T.hp*(c.mult||1)*DIFF_HP);
      const nv={t:tp,x:q[0],y:q[1],hp,max:hp,step:0,wind:0,aimed:0,burn:0,bleed:0,stun:0,pin:0,weak:0,acted:0,veil:0};foeInit(nv,c.win);if(nv.ai)nv.intDirty=1;c.u.push(nv);s.seenE[tp]=1;add.push(E(T.n));fxP({t:'appear',x:q[0],y:q[1]},160,nv)}
    if(add.length){cbLog(`Підмога: ${add.join(', ')}!`);for(const v of c.u)if(v.ai&&v.hp>0)morAdd(v,15,'прибуло підкріплення')}}}
function cbLog(m){s.cb.log.unshift(m);if(s.cb.log.length>9)s.cb.log.length=9}
function uIntent(u){if(u.ai&&foePlanned(u))return foeIntentTuple(u);return uIntentL(u)}
function uIntentL(u){if(u.t===SHELL_WIN&&own(SHELL_INTENTS,u.shellPhase))return SHELL_INTENTS[u.shellPhase];const T=EN[u.t];return T.p[u.step%T.p.length]}
function uStance(u){const k=uIntent(u)[0];return STANCE[k]?k:''}
function selU(){const c=s.cb;let u=c.u[c.sel];if(!validTarget(u)){c.sel=c.u.findIndex(x=>validTarget(x)&&!isObj(x));if(c.sel<0)c.sel=c.u.findIndex(validTarget);u=c.u[c.sel]}return u}
const fadeEva=()=>s.rs.a_fog?0:(s.eq.light?20:40);
// Природне ухилення (вид ворога й ветеранство) короткий клинок зрізає вдвічі; стійки, туман і завіса — без змін.
function evaOf(u,rg){const T=EN[u.t],sv=uStance(u),w=rg?rangedW():meleeW();if(u.pin>0)return 0;let nat=(u.el==='swift'?10:0)+(u.el==='mist'?20:0)+T.eva+(u.ai?foeEvaAdd(u):0);if(!rg&&IT[w]?.fam==='short')nat=Math.floor(nat/2);
  return(u.veil?30:0)+nat-(T.mist&&s.cb?.win==='raid'&&brazierBurning()?20:0)+(sv==='dive'&&!(!rg&&w==='harpoon')?60:0)+(sv==='fade'?fadeEva():0)}
function meleeCh(u,pen=0,spend=focusMode(s.cb)){
  const base=isObj(u)?97:meleeAccuracy()+weapAcc(meleeW())+(u.markTurns?10:0)+(s.h.ft.grip?5:0)+(famRs(u)?10:0)-evaOf(u)-(s.cb.sand?30:0)-pen;
  return focusChance(base,spend,97);
}
function shotCh(u,bonus=0,spend=focusMode(s.cb),far=false){
  const c=s.cb,d=dist(c.hx,c.hy,u.x,u.y);
  const base=isObj(u)?95:rangedAccuracy()+weapAcc(s.eq.ranged)+(s.h.ft.steady?5:0)+(u.markTurns?10:0)+(famRs(u)?10:0)+(s.eq.ranged==='crossbow'&&wmLv('crossbow')>=3?10:0)+(s.eq.ranged==='pistol'&&wF('pistol')>=1?15:0)+(c.aim||0)+bonus-(far?0:4*Math.max(0,d-3))-(s.eq.ranged==='pistol'?0:cover(c,u.x,u.y,c.hx,c.hy))-evaOf(u,1)-(c.sand?30:0);
  return focusChance(base,spend,95);
}
// canShootAny — чи дістане постріл узагалі (для підказок і зміни зброї); canShoot — лише з пращею/арбалетом у руках.
function canShootAny(u,extra=0){const c=s.cb;if(!s.eq.ranged)return false;const d=dist(c.hx,c.hy,u.x,u.y);return d>1&&d<=rngOf()+extra&&los(c,c.hx,c.hy,u.x,u.y)}
function canShoot(u,extra=0){return !!rangedW()&&canShootAny(u,extra)}
function canBomb(u){const c=s.cb;const d=dist(c.hx,c.hy,u.x,u.y);return beltHas('bomb')&&d<=4&&(d<=1||los(c,c.hx,c.hy,u.x,u.y))}
// o.armHalf — удар в обхід половини броні; o.critAdd — додатковий шанс критичного; o.noXP — без досвіду майстерності.
function dmgTo(u,base,mult,pierce,src,o={}){const T=EN[u.t],c=s.cb;gripFree(c,u);let d=base+(famRs(u)?1:0);const w=src==='r'?(rangedW()||s.eq.ranged):src==='m'?meleeW():'',F=IT[w]?.fam||'';
  let crit=Math.random()*100<critCh()+(u.markTurns&&s.h.ft.eye?10:0)+(o.critAdd||0);if(s.h.ft.ambush&&!u.acted&&!T.obj)crit=true;if(c&&c.hidden&&(src==='m'||src==='r')){crit=true;c.hidden=0;cbLog('Удар з тіні!')}
  if(src==='m'&&F&&arenaObjectDef(u)?.weakTo===F)d+=2;
  if(w==='harpoon'&&wmLv(w)>=3&&(T.fly||T.swim))d+=2;
  if(F==='throw'&&T.fly)d*=2;
  if(F==='long'&&wF(w)>=2&&T.mist)d*=2;
  if(w==='pistol'&&wmLv('pistol')>=3&&dist(c.hx,c.hy,u.x,u.y)<=2)d*=1.5;
  if(w==='pistol'&&wmLv('pistol')>=5&&T.boss)d*=1.25;
  if(crit)d*=1.5;d*=mult*lastStand();
  const sv=uStance(u);
  if(sv&&F==='chop'&&src==='m'&&wF(w)>=1){if(u.ai)u.shellOn=0;else u.step++;cbLog(`Сокира збиває ворога «${T.n}» зі стійки!`)}
  else if(sv==='shell'){if(w==='oar'){stunUnit(u);cbLog(`Весло перевертає ворога «${T.n}» догори черевом!`)}else d*=(F==='chop'?0.5:0.25)}
  else if(sv==='stone')d*=0.5;
  if(crit&&F==='short'&&src==='m'&&wF(w)>=2&&c){c.ap+=1;cbLog('Стилет: +1 ОД.')}
  let arm=Math.max(0,uArm(u)-(u.armDown||0)-(pierce||0)-pierceBonus());if(o.armHalf)arm-=Math.floor(arm/2);d=Math.max(1,Math.round(d)-arm);u.hp-=d;
  if(T.drill){u.hp=Math.max(1,u.hp);if(src==='m'||src==='r')drillEvent({hit:1,heavy:!!c.heavyNow,r:src==='r',d:dist(c.hx,c.hy,u.x,u.y),dmg:d})}
  if(!u.hid)cbLog(`${crit?'Критичний удар! ':''}${E(T.n)}: −${d} ${arenaObjectDef(u)?'міцності':'здоров’я'}.`);fxP({t:'txt',x:u.x,y:u.y,v:'−'+d+(crit?'!':''),k:crit?'crit':'hit'},130,u);
  if(w&&!o.noXP)wmHit(u,w);
  if(u.ai&&u.hp>0){if(!u.lowMor&&u.hp<u.max*.25){u.lowMor=1;morAdd(u,-15,'тяжко поранений')}if(crit)morAdd(u,-5,'потужний удар')}
  if(u.hp<=0){kill(u);if(F==='long'&&src==='m'&&wmLv(w)>=5&&!T.obj){c.ap+=2;cbLog('Танець клинка: +2 ОД.')}}
  return d}
function kill(u){const T=EN[u.t],c=s.cb;if(T.drill){u.hp=Math.max(1,u.hp||0);return}u.hp=0;if(T.ally)wolfDown(u);fxP({t:'die',x:u.x,y:u.y,spr:u.t},0,u);if(T.struct){cbLog(`${E(u.nm||T.n)} зламано!`);if(u.bid&&c){c.broken=c.broken||[];c.broken.push(u.bid)}return}if(T.ally){cbLog('Ополченець падає. Він виживе, але цей бій для нього скінчився.');return}if(T.obj){if(u.t==='arenaCargo'&&c)arenaCancelCargo(c,u);if(u.t==='barrel')explode(u);else cbLog(u.t==='arenaCargo'?'Стропи обірвалися. Вантаж упав і розсипався.':E(T.n)+': зруйновано.');return}
  if(u.loot&&c){c.recov=(c.recov||0)+1;cbLog('Награбоване повернуто!')}
  if(T.burst&&c&&dist(u.x,u.y,c.hx,c.hy)<=1){const x=Math.max(1,Math.round(6*DIFF_DMG)-armor());s.h.hp-=x;fxP({t:'boom',x:u.x,y:u.y,cold:1},100,u);fxP({t:'txt',x:c.hx,y:c.hy,v:'−'+x,k:'hurt'},80);cbLog(`${E(T.n)} розсипається крижаним вибухом: −${x} здоров’я.`)}
  // P4.8.5: у боях територій і одноразових сцен облік, матеріали й досвід — лише після перемоги (поразки не фармляться).
  if(c&&c.defer)(c.pK=c.pK||[]).push(c.u.indexOf(u));else killPay(u);
  if(u.ai&&c)foeAllyDown(c,u);const gx=u.ai?foeXP(c,u):Math.round(T.xp*((s.cb&&s.cb.mult)||1)*(u.el?1.6:1)*((s.cb&&ENC[s.cb.enc]&&ENC[s.cb.enc].xpm)||1));if(u.t===SHELL_WIN)return;
  if(c&&c.defer){foeXPGive(c,gx);cbLog(`${u.hid?'Противника':E(T.n)} переможено. Досвід підрахуємо після бою.`)}else{xp(gx);cbLog(`${u.hid?'Противника':E(T.n)} переможено. +${gx} досвіду.`)}}
function killPay(u){const T=EN[u.t];s.kills[u.t]=(s.kills[u.t]||0)+1;if(HUMAN[u.t]&&fac('silent')>-90)s.fac=Object.assign(s.fac||{},{silent:fac('silent')-1});if(T.loot)T.loot();if(u.trait&&T.loot)T.loot();if(u.el)add('coin',10)}
// Виплата відкладеного після перемоги: облік і матеріали за кожного переможеного, досвід × коефіцієнт (перша перемога 1, повтор 0,35).
// Ідемпотентно: виплата відкладеного — рівно раз на бій (c.paid), навіть якщо завершення викликали вдруге.
function deferPay(c,k){if(!c||!c.defer||c.paid)return 0;c.paid=1;for(const i of c.pK||[])if(c.u[i])killPay(c.u[i]);const g=Math.round((c.pXP||0)*k);if(g)xp(g);c.pK=[];c.pXP=0;return g}
function explode(u){const c=s.cb,d=10*(s.h.ft.fire?2:1);cbLog('Бочка з олією вибухає: '+d+' урону всім поруч!'+(arenaOilHold(c)&&!arenaOilDry(c,u.x,u.y)?' Вода гасить розлиту олію.':' Розлита олія горить.'));fxP({t:'boom',x:u.x,y:u.y},150,u);
  if(arenaOilHold(c))arenaOilSpill(c,u.x,u.y);else addFire(c,u.x,u.y);
  for(const v of c.u)if(v!==u&&v.hp>0&&!EN[v.t].struct&&dist(v.x,v.y,u.x,u.y)<=1){const T=EN[v.t];const x=Math.max(1,d-T.arm);v.hp-=x;v.burn=2;if(!T.obj&&!v.hid){cbLog(`${E(T.n)}: −${x}, горить.`);fxP({t:'txt',x:v.x,y:v.y,v:'−'+x,k:'hit'},40,v)}if(v.hp<=0)kill(v)}
  if(dist(c.hx,c.hy,u.x,u.y)<=1){const x=Math.max(1,Math.round(d/2)-armor());s.h.hp-=x;fxP({t:'txt',x:c.hx,y:c.hy,v:'−'+x,k:'hurt'},0);cbLog(`Вибух зачепив і тебе: −${x} здоров’я.`)}}
function inReach(u){const c=s.cb,d=dist(c.hx,c.hy,u.x,u.y);return d<=1||(d<=reach()&&los(c,c.hx,c.hy,u.x,u.y))}
// Талант «Кровопускання»: звичайні удари ріжучою зброєю (короткий і довгий клинок, сокира) пускають кров. Кровотечі не складаються.
function bleedOn(u){const w=meleeW(),F=IT[w]?.fam;if(s.h.ft.bleed&&['short','long','chop'].includes(F)&&!isObj(u)&&u.hp>0)bleedSet(u,3,F==='short'&&wF(w)>=1?4:2)}
const combatNoTarget='Обери видиму ціль на полі.';
const combatNoFocus='Бракує фокусу. Обери меншу витрату або зосередься.';
const combatNeedAP=(c,n)=>'Потрібно '+n+' ОД, залишилося '+c.ap+'.';
function meleeBlock(c,u,cost,spend=focusMode(c),any=false){
  if(!meleeActive())return 'Візьми в руки ближню зброю або звільни руки. Зміна коштує '+swAP()+' ОД.';
  if(!validTarget(u))return combatNoTarget;
  if(!any&&!inReach(u))return dist(c.hx,c.hy,u.x,u.y)>reach()?'Підійди ближче: дальність удару '+reach()+'.':'Шлях до цілі перекрито.';
  if(c.ap<cost)return combatNeedAP(c,cost);
  return spend>focusValue(c)?combatNoFocus:'';
}
function shotBlock(c,u,cost,extra=0){
  if(!rangedW())return 'Візьми в руки дальню зброю. Зміна коштує '+swAP()+' ОД.';
  if(!validTarget(u))return combatNoTarget;
  const d=dist(c.hx,c.hy,u.x,u.y);
  if(d<=1)return 'Ціль упритул. Відійди щонайменше на одну клітинку.';
  if(d>rngOf()+extra)return 'Ціль задалеко: дальність '+(rngOf()+extra)+'.';
  if(!canShoot(u,extra))return 'Перекрито лінію пострілу. Зміни позицію.';
  if(c.ap<cost)return combatNeedAP(c,cost);
  return !focusEnough(c)?combatNoFocus:'';
}
// Ближній удар активною зброєю. heavy — потужний удар; free — ОД уже списано (прийом); o.any — не перевіряти дальність (випад);
// o.pen — штраф влучності; o.brk — удар збиває зосередження (потужний чи вольовий); решта o — у dmgTo.
function heroMelee(u,heavy,free,mult=heavy?1.8:1,spend=focusMode(s.cb),pierce=0,o={}){
  const c=s.cb,cost=meleeCost(heavy,free);
  if(meleeBlock(c,u,cost,spend,!!o.any))return false;
  c.ap-=cost;
  fxP({t:'bump',x0:c.hx,y0:c.hy,x1:u.x,y1:u.y},110,u);
  if(!attackRoll(c,meleeCh(u,(heavy?10:0)+(o.pen||0),spend),spend)){delete u.markTurns;cbLog('Промах.');fxP({t:'txt',x:u.x,y:u.y,v:'мимо',k:'miss'},120,u);return false}
  if(heavy)arenaCrackPlank(c,u.x,u.y);
  const cargo=u.t==='arenaCargo'&&arenaReactionAt(c,u.x,u.y)?.kind==='cargo';
  const w=meleeW(),base=wDmg();c.heavyNow=heavy;dmgTo(u,base,mult,weapPierce(w)+pierce,'m',o);c.heavyNow=0;if(cargo&&u.hp<=0)chronTactic('cargo');delete u.markTurns;if(heavy||o.brk)focusAdd(u,-FOCUS.heavyLoss);if(!o.noBleed)bleedOn(u);
  if(EN[u.t].thorns){const x=EN[u.t].thorns;s.h.hp-=x;fxP({t:'txt',x:c.hx,y:c.hy,v:'−'+x,k:'hurt'},60);cbLog(`Голки впиваються в руку: −${x} здоров’я.`)}
  const F=IT[w]?.fam;
  if(F==='blunt'&&wF(w)>=2){c.oarN=(c.oarN||0)+1;if(c.oarN%3===0&&u.hp>0&&!isObj(u)){stunUnit(u);cbLog(`Підсік: ${E(EN[u.t].n)} оглушений.`)}}
  if(F==='pole'&&wF(w)>=1&&u.hp>0&&!isObj(u)){u.pin=Math.max(u.pin,1);cbLog(`Зазубрини тримають ворога «${EN[u.t].n}» на місці.`)}
  if(F==='chop'&&wF(w)>=2&&!o.noSplash){const v=c.u.find(x=>x!==u&&x.hp>0&&!isObj(x)&&dist(x.x,x.y,c.hx,c.hy)<=1);if(v){cbLog('Широкий замах зачіпає ще одного!');dmgTo(v,Math.ceil(base/2),1,weapPierce(w),'m',{noXP:1})}}
  return true}
// Постріл активною дальньою зброєю. o.cost/o.bonus/o.mult — прийоми; o.far — далекий постріл (+2 дальності, без штрафу відстані).
function heroShoot(u,o={}){const c=s.cb,cost=o.cost||shotAP(),ext=o.far?2:0;if(shotBlock(c,u,cost,ext))return false;c.ap-=cost;const w=rangedW(),F=IT[w].fam;
  fxP({t:'shot',x0:c.hx,y0:c.hy,x1:u.x,y1:u.y},170,u);
  if(!attackRoll(c,shotCh(u,o.bonus||0,focusMode(c),!!o.far),focusMode(c))){delete u.markTurns;cbLog('Постріл мимо.');fxP({t:'txt',x:u.x,y:u.y,v:'мимо',k:'miss'},120,u);return false}
  const pr=weapPierce(w)+(F==='mech'&&wmLv(w)>=5?2:0)+(F==='mech'&&wF(w)>=1?1:0);dmgTo(u,rangedDmg()+(s.h.ft.sniper&&dist(c.hx,c.hy,u.x,u.y)>=5?5:0),o.mult||1,pr,'r');delete u.markTurns;
  if(F==='throw'&&wF(w)>=1){const v=c.u.find(x=>x!==u&&x.hp>0&&!isObj(x)&&dist(x.x,x.y,u.x,u.y)<=1);if(v){cbLog('Рикошет!');dmgTo(v,Math.ceil(rangedDmg()/2),1,0,'r',{noXP:1})}}
  if(F==='fire'&&wF(w)>=2&&u.hp>0){cbLog('Другий пістоль!');dmgTo(u,Math.ceil(rangedDmg()/2),1,pr,'r',{noXP:1})}
  if(u.hp>0&&!isObj(u)){
    if(F==='mech'&&wmLv(w)>=1){const nx=u.x+sgn(u.x-c.hx),ny=u.y+sgn(u.y-c.hy),T=EN[u.t];if(canStand(c,nx,ny,T.swim?'swim':'walk')&&!unitAt(c,nx,ny)&&!(nx===c.hx&&ny===c.hy)){fxP({t:'mv',x0:u.x,y0:u.y,x1:nx,y1:ny,d:160},100,u);u.x=nx;u.y=ny;cbLog(`Важкий болт відкидає ворога «${T.n}».`);trapCheck(u)}}}
  return true}
function heroBomb(u){const c=s.cb;if(!validTarget(u)||c.ap<2||!canBomb(u)||!beltHas('bomb'))return;c.ap-=2;s.inv.bomb--;beltUse('bomb');const d=Math.round(IT.bomb.v*(s.h.ft.fire?2:1)*(s.h.ft.bombard?1.5:1));
  cbLog(`Бомба вибухає біля цілі: ${d} урону всім поруч.`);fxP({t:'shot',x0:c.hx,y0:c.hy,x1:u.x,y1:u.y,d:260},240,u);fxP({t:'boom',x:u.x,y:u.y},150,u);addFire(c,u.x,u.y);
  for(const v of c.u.slice())if(v.hp>0&&dist(v.x,v.y,u.x,u.y)<=1){const T=EN[v.t];const x=Math.max(1,d-T.arm);v.hp-=x;v.burn=2;if(!T.obj&&!v.hid){cbLog(`${E(T.n)}: −${x}, горить.`);fxP({t:'txt',x:v.x,y:v.y,v:'−'+x,k:'hit'},40,v)}if(v.hp<=0)kill(v)}
  if(dist(c.hx,c.hy,u.x,u.y)<=1){const x=Math.max(1,Math.round(d/2)-armor());s.h.hp-=x;cbLog(`Тебе теж зачепило: −${x} здоров’я.`)}}
/* хватка пса: поки тримає, герой не може відійти; будь-який удар по псу (твій чи союзника) його скидає */
function gripU(c){if(!c||c.grip==null)return null;const u=c.u[c.grip];if(!u||u.hp<=0||dist(u.x,u.y,c.hx,c.hy)>1){c.grip=null;return null}return u}
function gripFree(c,u){if(c&&c.grip!=null&&c.u[c.grip]===u){c.grip=null;cbLog(`${E(EN[u.t].n)} розтискає щелепи.`)}}
// Ціна ходу героя з урахуванням бонусу першого кроку — одна для дії й для підказок інтерфейсу.
// P4.8.4: важкий обладунок (mvTax) — перше звичайне переміщення за хід дорожче на mvTax ОД; прийоми з рухом не доплачують.
const moveTax=c=>!c||c.mvPaid?0:(IT[s.eq.armor]?.mvTax||0);
function heroMoveMap(c){if(c.heroNet){const D=[];for(let y=0;y<c.map.length;y++)D.push(Array(c.map[0].length).fill(Infinity));D[c.hy][c.hx]=0;return D}const D=costMap(c,c.hx,c.hy,'walk'),tx=moveTax(c)-(c.freeStep?1:0);if(tx)for(const r of D)for(let x=0;x<r.length;x++)if(r[x]>0&&r[x]!==Infinity)r[x]+=tx;return D}
function heroMove(x,y){const c=s.cb;if(x===c.hx&&y===c.hy)return;const gp=gripU(c);if(gp){cbLog(`${E(EN[gp.t].n)} тримає тебе за ногу. Спершу вдар його.`);return}if(!canStand(c,x,y,'walk')||unitAt(c,x,y))return;
  const D=heroMoveMap(c),cost=D[y][x];if(!(cost<=c.ap))return;c.freeStep=0;c.mvPaid=1;c.ap-=cost;fxWalk(c,null,x,y,'walk','hero');c.hx=x;c.hy=y}

/* abilities: from weapons and talents */
const ABL={
  pull:{n:'Кинути гарпун',ap:3,cd:3,tgt:'ray4',d:'Влучити у ворога до 4 клітинок і підтягнути його впритул.'},
  /* Прийоми сімейств (P4.8.4). Важкі вороги не падають і не зсуваються від нових прийомів — лише втрачають 10 зосередження. */
  f_push:{n:'Відштовхування',ap:3,cd:2,tgt:'reach',d:'Удар зброєю й відштовхування на клітинку. Об перешкоду — ворог пропускає дію.'},
  f_daze:{n:'Приголомшення',ap:3,cd:3,tgt:'reach',d:'Удар на 80% урону: ворог пропускає наступну дію. Вдруге поспіль не спрацює.'},
  f_arc:{n:'Розмашистий удар',ap:4,cd:3,tgt:'reach',d:'80% урону цілі й до двох ворогів, що стоять поруч і з тобою, і з нею.'},
  f_cut:{n:'Швидкий поріз',ap:2,cd:2,tgt:'reach',d:'Удар на 70% урону й кровотеча: 2 урону за хід 2 ходи. Кровотечі не складаються.'},
  f_flurry:{n:'Серія',ap:3,cd:3,tgt:'reach',d:'Три удари по 80% урону, кожен окремо долає броню. Обране зосередження йде лише на перший.'},
  f_weak:{n:'Удар у слабке місце',ap:3,cd:3,tgt:'reach',d:'Удар в обхід половини броні з +15 до шансу критичного.'},
  f_lunge3:{n:'Довгий випад',ap:3,cd:2,tgt:'line3',d:'Удар на 120% урону по ворогу за 2–3 клітинки по прямій. Скелі й інші істоти на шляху заважають.'},
  f_hold:{n:'Утримання дистанції',ap:3,cd:3,tgt:'reach',d:'Удар зброєю; ворога, що стоїть упритул, відкидає на клітинку.'},
  f_pierce:{n:'Пронизливий удар',ap:4,cd:3,tgt:'reach',d:'Удар, що пробиває ще 3 броні; ворог позаду цілі отримує половину.'},
  f_split:{n:'Розколювання',ap:4,cd:3,tgt:'reach',d:'Удар на 130% урону, що пробиває ще 2 броні.'},
  f_ruin:{n:'Руйнівний удар',ap:4,cd:3,tgt:'reach',d:'Удар, що на два ходи ворога зменшує його броню на 2. Пробоїни не складаються.'},
  f_heave:{n:'Важкий замах',ap:5,cd:4,tgt:'reach',d:'Удар на 180% урону, що пробиває ще 3 броні. Панцир і стійки ворога діють як завжди.'},
  f_qs:{n:'Швидкий кидок',ap:1,cd:2,tgt:'shot',d:'Постріл за 1 ОД: 60% урону, −10 до влучності.'},
  f_knock:{n:'Збивальний постріл',ap:3,cd:2,tgt:'shot',d:'Постріл на 80% урону: ціль втрачає 5 зосередження.'},
  f_far:{n:'Далекий постріл',ap:3,cd:3,tgt:'far',d:'Постріл на 2 клітинки далі звичайного й без штрафу за відстань.'},
  s_bash:{n:'Удар щитом',ap:2,cd:2,tgt:'adj',d:'Удар краєм щита: невеликий урон і відштовхування на клітинку.'},
  s_cover:{n:'Прикриття',ap:2,cd:3,tgt:'none',d:'Щит поглине частину шкоди від наступного прямого удару (малий — до 4, панцирний — до 6) до початку твого ходу.'},
  s_stun:{n:'Збивання',ap:3,cd:3,tgt:'adj',d:'Удар щитом, після якого ворог пропускає дію. Вдруге поспіль не спрацює.'},
  lunge:{n:'Випад',ap:3,cd:2,tgt:'d2',d:'Крок до ворога за дві клітинки й удар.'},
  riposte:{n:'Пролом',ap:3,cd:3,tgt:'adj',d:'Звичайний удар, що ігнорує ще 2 броні.'},
  leap:{n:'Стрибок',ap:2,cd:0,tgt:'cell',d:'Перестрибнути сусіднє низьке укриття або ворога й стати на вільну клітинку за ним.'},
  rigTrap:{n:'Підручна пастка',ap:2,cd:99,tgt:'cell',d:'Розібрати сусіднє низьке укриття на пастку: ворог, що ступить туди, отримає шкоду й оглушення. Раз за бій.'},
  lightPush:{n:'Поштовх',ap:2,cd:0,tgt:'adj',d:'Посунути легку ціль на вільну клітинку.'},
  vault:{n:'Переступити перешкоду',ap:2,cd:0,tgt:'cell',d:'Перетнути низьке укриття й стати на вільну клітинку.'},
  shiftCover:{n:'Переставити укриття',ap:2,cd:0,tgt:'cell',d:'Перемістити сусідній рухомий предмет на вільну клітинку, зберігши прохід.'},
  breakCover:{n:'Зламати низьке укриття',ap:2,cd:0,tgt:'cell',d:'Розібрати сусідню низьку конструкцію й відкрити прохід.'},
  brace:{n:'Зміцнити укриття',ap:2,cd:0,tgt:'object',d:'Закріпити сусідній предмет як низьке укриття.'},
  analyze:{n:'Визначити вразливість',ap:1,cd:0,tgt:'los',d:'Наступна атака по видимій цілі отримує +10 пунктів точності.'},
  trip:{n:'Підсічка',ap:2,cd:3,tgt:'adj',d:'Ворог поруч пропускає наступну дію.'},
  shove:{n:'Таран',ap:2,cd:3,tgt:'adj',d:'Відштовхнути на 2 клітинки. Об перешкоду — 6 урону й оглушення.'},
  aimed:{n:'Прицільний постріл',ap:4,cd:2,tgt:'shot',d:'+25% влучності, урон ×1,5.'},
  pin:{n:'Притискаючий вогонь',ap:3,cd:3,tgt:'shot',d:'Постріл. Ціль не зможе рухатися наступного ходу.'},
  roll:{n:'Перекат',ap:1,cd:2,tgt:'cell',d:'Переміститися до 2 клітинок за 1 ОД.'},
  trap:{n:'Капкан',ap:2,cd:99,tgt:'cell',d:'Поставити капкан на сусідню клітинку. Раз за бій.'},
  beam:{n:'Промінь маяка',ap:1,cd:99,tgt:'los',d:'Світло маяка б’є у ворога, якого ти бачиш: 25 урону крізь броню, подвійний по створіннях Мли. Раз за бій.'},
  whirl:{n:'Вихор',ap:3,cd:3,tgt:'none',d:'Удар по всіх ворогах навколо.'},
  qshot:{n:'Швидкий постріл',ap:2,cd:2,tgt:'shot',d:'Постріл за 2 ОД з −15% влучності.'},
  vanish:{n:'Розчинитися',ap:2,cd:4,tgt:'none',d:'Сховатися навіть на очах у ворога. Наступний удар критичний.'},
  shout:{n:'Голос маяка',ap:2,cd:4,tgt:'none',d:'Наступна атака кожного ворога вдвічі слабша.'},
};
function abList(){if(s.cb?.win==='crab1'&&!focusOpen())return [];const L=techOf(actW());
  if(shieldOn()){const l=smLv();if(l>=1)L.push('s_bash');if(l>=2)L.push('s_cover');if(l>=3)L.push('s_stun')}
  if(trainedThreshold('str',7))L.push('breakCover');if(trainedThreshold('dex',7))L.push('leap');if(trainedThreshold('int',7))L.push('rigTrap');
  for(const [k,id] of [['str','lightPush'],['dex','vault'],['per','analyze'],['int','brace'],['int','shiftCover']])if(trainedFour(k))L.push(id);
  for(const id of['trip','shove','aimed','pin','roll','trap','shout','riposte'])if(s.h.ft[id])L.push(id);if(s.h.ft.cleave||s.h.ft.whirl)L.push('whirl');
  // Швидкий кидок пращею замінює талант «Швидкий постріл» — вони не складаються.
  // Талант «Швидкий постріл» (2 ОД, повна шкода, −15) і прийом пращі «Швидкий кидок» (1 ОД, 60%, −10) — різні дії з окремими перезарядками.
  if(s.h.ft.qshot&&s.eq.ranged)L.push('qshot');if(s.h.ft.vanish)L.push('vanish');if(fuL('lantern')>=1&&s.cb&&(s.cb.win==='raid'||s.cb.win==='crab1'))L.push('beam');return L}
function trapCheck(u){const c=s.cb;const i=trapAt(c,u.x,u.y);if(i<0||isObj(u))return;c.traps.splice(i,1);const T=EN[u.t];const x=trapDamage(u);u.hp-=x;stunUnit(u);fxP({t:'txt',x:u.x,y:u.y,v:'−'+x,k:'hit'},80,u);cbLog(`${E(T.n)} потрапляє в капкан: −${x}, оглушений.`);if(u.hp<=0)kill(u)}
function pushUnit(u,n,hurt){const x0=u.x,y0=u.y;pushUnit0(u,n,hurt);if(u.x!==x0||u.y!==y0)fxP({t:'mv',x0,y0,x1:u.x,y1:u.y,d:180},120,u)}
function pushUnit0(u,n,hurt){const c=s.cb,dx=sgn(u.x-c.hx),dy=sgn(u.y-c.hy),T=EN[u.t],mode=T.swim?'swim':'walk';
  for(let i=0;i<n;i++){const nx=u.x+dx,ny=u.y+dy,o=unitAt(c,nx,ny);
    if(!canStand(c,nx,ny,mode)||o||(nx===c.hx&&ny===c.hy)){const x=Math.max(1,hurt-T.arm);u.hp-=x;stunUnit(u);cbLog(`${E(T.n)} врізається в перешкоду: −${x}, оглушений.`);
      if(o&&isObj(o)&&o.hp>0){if(arenaObjectDef(o)){const d=Math.max(1,x-EN[o.t].arm);o.hp-=d;cbLog(E(EN[o.t].n)+': −'+d+' міцності від зіткнення.')}else o.hp=0;if(o.hp<=0)kill(o)}if(u.hp<=0)kill(u);return}
    u.x=nx;u.y=ny;trapCheck(u);if(u.hp<=0)return}
  cbLog(`${E(T.n)} відлітає назад.`)}
const focusedAb=id=>['riposte','shove','trip','pull','lunge','aimed','pin','qshot','whirl','s_bash','s_stun'].includes(id)||id.startsWith('f_');
const SHOT_AB=['aimed','pin','qshot','f_qs','f_knock','f_far'];
// Пряма лінія 2–3 клітинки без скель, укриттів та істот між героєм і ціллю.
function lineClear(c,u){const dx=u.x-c.hx,dy=u.y-c.hy,d=dist(c.hx,c.hy,u.x,u.y);if(d<2||d>3||dx&&dy&&Math.abs(dx)!==Math.abs(dy))return false;
  for(let i=1;i<d;i++){const x=c.hx+sgn(dx)*i,y=c.hy+sgn(dy)*i;if(solid(tileAt(c,x,y))||unitAt(c,x,y))return false}return true}
function abBlock(id,u){
  const c=s.cb,A=ABL[id];
  if(!A)return 'Цей прийом ще недоступний.';
  if(MELEE_AB.includes(id)&&!meleeActive())return 'Потрібна ближня зброя в руках. Зміна коштує '+swAP()+' ОД.';
  if(SHOT_AB.includes(id)&&!rangedW())return 'Потрібна дальня зброя в руках. Зміна коштує '+swAP()+' ОД.';
  if(!abList().includes(id))return 'Цей прийом ще недоступний.';
  const cd=c.cds[id]||0;
  if(cd>0)return cd>=99?'Уже використано в цьому бою.':'Перезарядка: ще '+cd+' х.';
  if(c.ap<A.ap)return combatNeedAP(c,A.ap);
  if(focusedAb(id)&&!focusEnough(c))return combatNoFocus;
  if(id==='s_cover')return c.cover?'Ти вже прикриваєшся щитом.':'';
  if(id==='shiftCover')return movableCover(c).length?'':'Поруч немає незакріпленого предмета, який можна пересунути.';
  if(A.tgt==='cell')return '';
  if(A.tgt==='none')return id==='vanish'&&c.hidden?'Ти вже в тіні.':id==='whirl'&&!alive(c).some(v=>!v.hid&&dist(v.x,v.y,c.hx,c.hy)<=1)?'Поруч немає видимих ворогів.':'';
  if(A.tgt==='object'){
    if(!u||!isObj(u)||u.hid||u.hp<=0)return 'Обери видимий предмет на полі.';
    if(u.reinforced||arenaObjectCover(u)>=25)return 'Цей предмет уже міцний.';
    if(arenaObjectDef(u)?.brace===false)return 'Цей предмет не можна закріпити.';
    return dist(c.hx,c.hy,u.x,u.y)!==1?'Стань поруч із предметом.':'';
  }
  if(!validTarget(u)||isObj(u))return combatNoTarget;
  const d=dist(c.hx,c.hy,u.x,u.y);
  if(id==='lightPush')return shoveSquare(c,u)?'':'Ціль не можна зсунути з цієї позиції.';
  if(A.tgt==='adj')return d<=1?'':'Стань поруч із ціллю.';
  if(A.tgt==='reach')return inReach(u)?'':d>reach()?'Підійди ближче до цілі.':'Шлях до цілі перекрито.';
  if(A.tgt==='line3')return lineClear(c,u)?'':'Потрібна вільна пряма на 2–3 клітинки.';
  if(A.tgt==='far'||A.tgt==='shot'){
    const extra=A.tgt==='far'?2:0;
    return canShoot(u,extra)?'':d<=1?'Відійди від цілі.':d>rngOf()+extra?'Ціль за межами дальності '+(rngOf()+extra)+'.':'Перекрито лінію пострілу.';
  }
  if(A.tgt==='ray4')return d<=1||d>4?'Потрібна ціль за 2–4 клітинки.':los(c,c.hx,c.hy,u.x,u.y)?'':'Перекрито огляд.';
  if(A.tgt==='d2'){
    if(d!==2)return 'Ціль має бути рівно за дві клітинки.';
    const mx=c.hx+sgn(u.x-c.hx),my=c.hy+sgn(u.y-c.hy);
    return canStand(c,mx,my,'walk')&&!unitAt(c,mx,my)?'':'Для випаду потрібна вільна клітинка перед тобою.';
  }
  if(A.tgt==='los')return los(c,c.hx,c.hy,u.x,u.y)?'':'Перекрито огляд.';
  return 'Зараз цей прийом недоступний.';
}
const abOk=(id,u)=>!abBlock(id,u);
const abWhy=abBlock;
function cellOk(id,x,y,rollMap){const c=s.cb;if(!inBounds(c,x,y))return false;if(id==='breakCover')return dist(c.hx,c.hy,x,y)===1&&(tileAt(c,x,y)==='+'||arenaObjectDef(unitAt(c,x,y))?.breakable===true);if(id==='rigTrap')return dist(c.hx,c.hy,x,y)===1&&tileAt(c,x,y)==='+'&&!unitAt(c,x,y)&&!c.traps.some(t=>t.x===x&&t.y===y);if(!canStand(c,x,y,'walk')||unitAt(c,x,y)||(x===c.hx&&y===c.hy))return false;
  if(id==='shiftCover')return movableCover(c).some(u=>coverDestination(c,u,x,y));
  if(id==='vault')return canVault(c,x,y);
  if(id==='leap')return canLeap(c,x,y);
  if(id==='roll'){const D=rollMap||costMap(c,c.hx,c.hy,'walk');return D[y][x]<=2}
  if(id==='trap')return dist(x,y,c.hx,c.hy)===1&&!c.traps.some(t=>t.x===x&&t.y===y);return false}
function useAb(id){const c=s.cb,A=ABL[id],u=c.u[c.sel];if(!abOk(id,u))return;
  if(A.tgt==='cell'){c.mode=c.mode===id?'':id;return}
  const T=u?EN[u.t]:null;c.cds[id]=A.cd;
  if(id==='aimed'){heroShoot(u,{cost:A.ap,bonus:25,mult:1.5});return}
  if(id==='qshot'){heroShoot(u,{cost:2,bonus:-15});return}
  if(id==='f_qs'){heroShoot(u,{cost:1,bonus:-10,mult:.6});return}
  if(id==='f_knock'){if(heroShoot(u,{cost:A.ap,mult:.8})&&u.hp>0&&!isObj(u))focusAdd(u,-5);return}
  if(id==='f_far'){heroShoot(u,{cost:A.ap,far:1});return}
  if(id.startsWith('f_')||id==='s_bash'||id==='s_stun'){techUse(id,u,A);return}
  if(id==='s_cover'){c.ap-=A.ap;c.cover=coverV();cbLog(`Ти прикриваєшся щитом: наступний прямий удар слабший на ${c.cover}.`);return}
  if(id==='pin'){if(heroShoot(u,{cost:A.ap})&&u.hp>0){u.pin=1;cbLog(`${E(T.n)} притиснутий і не зможе рухатися.`)}return}
  c.ap-=A.ap;
  if(id==='brace'){u.reinforced=1;cbLog('Предмет закріплено як укриття.');return}
  if(id==='analyze'){for(const v of c.u)delete v.markTurns;u.markTurns=2;cbLog('Ти визначив вразливість цілі.');return}
  if(id==='lightPush'){const [x,y]=shoveSquare(c,u);fxP({t:'mv',x0:u.x,y0:u.y,x1:x,y1:y,d:180},120,u);u.x=x;u.y=y;trapCheck(u);return}
  if(id==='riposte'){heroMelee(u,false,true,1,focusMode(c),2);return}
  if(id==='shove'||id==='trip'){if(!attackRoll(c,meleeCh(u),focusMode(c))){cbLog('Промах.');return}
    if(id==='trip'){stunUnit(u);cbLog(`${E(T.n)} падає й пропустить наступну дію.`)}else{cbLog('Таран!');pushUnit(u,2,6)}}
  else if(id==='pull'){if(!attackRoll(c,meleeCh(u),focusMode(c))){cbLog('Гарпун пролетів мимо.');return}
    // Линва гарпуна — прийом сімейства (L1 гарпуна): важких ворогів не підтягує, лише збиває їм зосередження (рішення на погодження автора).
    dmgTo(u,wDmg(),1,0,'m');if(u.hp>0&&heavyU(u)){focusAdd(u,-FOCUS.stunLoss);cbLog(`${E(T.n)} занадто важкий для линви, але смикнувся й збився з думки.`)}else if(u.hp>0){const tx=c.hx+sgn(u.x-c.hx),ty=c.hy+sgn(u.y-c.hy);
      if(canStand(c,tx,ty,T.swim?'swim':'walk')&&!unitAt(c,tx,ty)){fxP({t:'mv',x0:u.x,y0:u.y,x1:tx,y1:ty,d:200},150,u);u.x=tx;u.y=ty;cbLog(`${E(T.n)} підтягнуто впритул.`);trapCheck(u)}else cbLog(`${E(T.n)} не зрушив з місця.`)}}
  else if(id==='whirl'){cbLog('Вихор!');let spend=focusMode(c);for(const v of alive(c).slice())if(validTarget(v)&&dist(v.x,v.y,c.hx,c.hy)<=1){heroMelee(v,false,true,1,spend);spend=0}}
  else if(id==='vanish'){c.hidden=1;c.seen=[c.hx,c.hy];cbLog('Ти розчиняєшся в тінях.')}
  else if(id==='lunge'){const x0=c.hx,y0=c.hy;c.hx+=sgn(u.x-c.hx);c.hy+=sgn(u.y-c.hy);fxP({t:'mv',x0,y0,x1:c.hx,y1:c.hy,d:150},140);cbLog('Випад!');heroMelee(u,0,true)}
  else if(id==='beam'){fxP({t:'shot',x0:c.hx,y0:c.hy,x1:u.x,y1:u.y,d:120},110,u);fxP({t:'boom',x:u.x,y:u.y},120,u);cbLog('Промінь маяка падає з вершини башти!');dmgTo(u,25*(T.mist?2:1),1,99,'')}
  else if(id==='shout'){for(const v of c.u)if(v.hp>0&&!isObj(v))v.weak=1;cbLog('Твій голос гримить над шхерами. Наступні удари ворогів удвічі слабші.')}}
// Прийоми зброї й щита. ОД уже списано в useAb; удари йдуть через heroMelee (той самий pipeline: точність, фокус, ухилення, броня).
function techUse(id,u,A){const c=s.cb,T=EN[u.t],spend=focusMode(c);c.ap-=A.ap;
  const hit=(mult,pierce=0,o={},sp=spend)=>heroMelee(u,false,true,mult,sp,pierce,o);
  if(id==='f_push'){if(hit(1))techPush(u,true);return}
  if(id==='f_daze'){if(hit(.8)&&u.hp>0)techStun(u);return}
  if(id==='f_arc'){const near=alive(c).filter(v=>v!==u&&!v.hid&&dist(v.x,v.y,c.hx,c.hy)<=1&&dist(v.x,v.y,u.x,u.y)<=1).slice(0,2);cbLog('Розмашистий удар!');hit(.8);for(const v of near)heroMelee(v,false,true,.8,0,0,{noSplash:1});return}
  if(id==='f_cut'){if(hit(.7,0,{noBleed:1})&&u.hp>0){const w=meleeW();bleedSet(u,2,wF(w)>=1?4:2)}return}
  if(id==='f_flurry'){cbLog('Серія!');for(let k=0;k<3&&u.hp>0;k++)heroMelee(u,false,true,.8,k?0:spend,0,{noSplash:1});return}
  if(id==='f_weak'){hit(1,0,{armHalf:1,critAdd:15});return}
  if(id==='f_lunge3'){cbLog('Довгий випад!');hit(1.2,0,{any:1});return}
  if(id==='f_hold'){const adj=dist(c.hx,c.hy,u.x,u.y)<=1;if(hit(1)&&adj)techPush(u,false);return}
  // Друга ціль — лише на тій самій прямій (горизонталь, вертикаль чи діагональ) одразу за першою, без перешкоди.
  if(id==='f_pierce'){const dx=u.x-c.hx,dy=u.y-c.hy,line=!dx||!dy||Math.abs(dx)===Math.abs(dy),bx=u.x+sgn(dx),by=u.y+sgn(dy),b=line&&!solid(tileAt(c,bx,by))?unitAt(c,bx,by):null;if(hit(1,3)&&b&&b!==u&&b.hp>0&&validTarget(b)){cbLog('Удар прошиває наскрізь!');dmgTo(b,Math.ceil(wDmg()/2),1,weapPierce(meleeW())+3,'m',{noXP:1})}return}
  if(id==='f_split'){hit(1.3,2);return}
  if(id==='f_ruin'){if(hit(1)&&u.hp>0&&!isObj(u)){u.armDown=2;u.armDownT=2;cbLog(`${E(T.n)}: броню розбито на два ходи.`)}return}
  if(id==='f_heave'){cbLog('Важкий замах!');hit(1.8,3);return}
  if(id==='s_bash'||id==='s_stun'){fxP({t:'bump',x0:c.hx,y0:c.hy,x1:u.x,y1:u.y},110,u);if(!attackRoll(c,meleeCh(u),spend)){cbLog('Щит б’є повз.');return}
    const sh=IT[s.eq.shield];dmgTo(u,2+smLv(),1,0,'',{noXP:1});if(u.hp<=0)return;if(id==='s_bash')techPush(u,false);else techStun(u)}}
function useCellAb(id,x,y){const c=s.cb,A=ABL[id];if(!abOk(id,null)||!cellOk(id,x,y))return;c.ap-=A.ap;c.cds[id]=A.cd;c.mode='';
  if(id==='breakCover'){
    const u=unitAt(c,x,y);
    if(arenaObjectDef(u)?.breakable)kill(u);else arenaWrite(c,x,y,'.');
    cbLog('Низьке укриття розібрано, прохід вільний.');return
  }
  if(id==='shiftCover'){const u=movableCover(c).find(o=>coverDestination(c,o,x,y));fxP({t:'mv',x0:u.x,y0:u.y,x1:x,y1:y,d:180},120,u);u.x=x;u.y=y;u.reinforced=1;cbLog(u.t==='barrel'?'Бочку переставлено й закріплено.':'Ящик переставлено й закріплено.');return}
  if(id==='rigTrap'){arenaWrite(c,x,y,'.');c.traps.push({x,y});cbLog('Укриття розібрано на підручну пастку.');return}
  if(id==='roll'||id==='vault'||id==='leap'){fxP({t:'mv',x0:c.hx,y0:c.hy,x1:x,y1:y,d:200},180);c.hx=x;c.hy=y;cbLog(ABL[id].n+'!')}else{c.traps.push({x,y});cbLog('Капкан поставлено.')}}

const hideCh=()=>{const c=s.cb;const seen=alive(c).filter(u=>!u.hid&&dist(u.x,u.y,c.hx,c.hy)<=5&&los(c,u.x,u.y,c.hx,c.hy)).length;return clamp(35+10*st('stealth')-15*seen,5,95)};
const scareOk=u=>{const c=s.cb;return!!u&&HUMAN[u.t]&&!EN[u.t].boss&&!u.scared&&u.hp>0&&u.hp<u.max*(s.h.ft.dread?0.6:0.4)&&dist(c.hx,c.hy,u.x,u.y)<=3};
const scareCh=()=>clamp(25+10*st('speech')+(s.h.ft.dread?25:0),5,95);
const combatInspectCell=c=>Array.isArray(c.inspect)&&c.inspect.length===2&&inBounds(c,...c.inspect)?c.inspect:null;
function cAct(a,i){const c=s.cb;if(!c||c.over)return;if(a==='c_cell'&&(typeof i!=='string'||!/^\d+,\d+$/.test(i)||!inBounds(c,...i.split(',').map(Number))))return;
  if(a==='c_arenaLesson'){delete c.arenaLesson;dirty=1;return}
  if(a==='c_inspect'){
    if(combatInspectCell(c))delete c.inspect;
    else if(!c.eAnim||Date.now()>=fxBusy)c.inspect=[c.hx,c.hy];
    dirty=1;return;
  }
  if(combatInspectCell(c)){
    if(a==='c_cell'){c.inspect=i.split(',').map(Number);dirty=1}
    return;
  }
  if(c.eAnim){if(Date.now()<fxBusy)return;c.eAnim=0}c.fx=[];c.fxt=0;c.tok=(c.tok||0)+1;
  if(a==='c_cell'){const[x,y]=i.split(',').map(Number);
    if(c.mode){if(cellOk(c.mode,x,y))useCellAb(c.mode,x,y);else c.mode=''}
    else{const u=unitAt(c,x,y);
      if(u&&(u.hid||EN[u.t].ally||EN[u.t].struct)){if(!u.hid&&EN[u.t].struct&&st('mech')>=1&&dist(u.x,u.y,c.hx,c.hy)<=1)cAct('c_fix');return}
      if(u){const ix=c.u.indexOf(u);if(c.sel!==ix){c.sel=ix}else if(meleeActive()&&inReach(u))heroMelee(u,0);else if(canShoot(u))heroShoot(u)}
      else heroMove(x,y)}}
  else if(a==='c_sel'){if(validTarget(c.u[+i]))c.sel=+i}
  else if(a==='c_menu')c.menu=c.menu===i?'':i;
  else if(a==='c_help'&&tutReady(i)&&i.startsWith('tac'))c.help=c.help===i?'':i;
  else if(a==='c_lesson'){c.lesson='';c.notes=[]}
  else if(a==='c_spend'&&focusOpen()&&FOCUS_COSTS.includes(+i)&&+i<=focusValue(c))c.focusSpend=+i;
  else if(a==='c_core')artiCore(c);
  else if(a==='c_focus'&&focusOpen()&&c.ap>=1&&focusValue(c)<focusMax(c)){c.ap--;focusAdd(c,FOCUS.concentrate);cbLog('Ти зосереджуєшся.')}
  else if(a==='c_will')useWill(i);
  else if(a==='c_leg')s.legOpen=!s.legOpen;
  else if(a==='c_hide'&&c.ap>=2&&!c.hidden){c.ap-=2;const ch=hideCh();if(Math.random()*100<ch){c.hidden=1;c.seen=[c.hx,c.hy];cbLog('Ти зникаєш з очей ворогів. Наступний удар буде критичним.')}else cbLog('Сховатися не вдалося: тебе бачать.')}
  else if(a==='c_scare'){const u=selU();if(u&&scareOk(u)&&c.ap>=2){c.ap-=2;u.scared=1;if(Math.random()*100<scareCh()){u.hp=0;u.gone=1;u.fled=1;s.fac=Object.assign(s.fac||{},{silent:Math.min(100,fac('silent')+2)});const g=Math.round(foeXP(c,u)*.5);foeXPGive(c,g);fxP({t:'txt',x:u.x,y:u.y,v:'здається',k:'heal'},120,u);fxP({t:'die',x:u.x,y:u.y,spr:u.t},0,u);cbLog(`${E(EN[u.t].n)} кидає зброю й тікає. +${g} досвіду.`)}else cbLog(`${E(EN[u.t].n)} не злякався.`)}}
  else if(a==='c_fix'){const v=c.u.find(x=>x.hp>0&&EN[x.t].struct&&x.hp<x.max&&dist(x.x,x.y,c.hx,c.hy)<=1);if(v&&c.ap>=2&&st('mech')>=1){c.ap-=2;const h=(6+3*st('mech'))*(s.h.ft.engineer?2:1);v.hp=Math.min(v.max,v.hp+h);fxP({t:'txt',x:v.x,y:v.y,v:'+'+h,k:'heal'},100,v);cbLog(`Ти латаєш: ${v.nm||EN[v.t].n} +${h}.`)}}
  else if(a==='c_ab')useAb(i);
  else if(a==='c_mv'){c.mode='';const[dx,dy]=i.split(',').map(Number),nx=c.hx+dx,ny=c.hy+dy;
    if(dx&&dy&&(solid(tileAt(c,c.hx+dx,c.hy))||solid(tileAt(c,c.hx,c.hy+dy))))return;
    const u=unitAt(c,nx,ny);if(u){if(u.hid){u.hid=0;cbLog(`${E(EN[u.t].n)} ховався просто перед тобою!`)}else if(!EN[u.t].ally&&!EN[u.t].struct){c.sel=c.u.indexOf(u);heroMelee(u,0)}}else heroMove(nx,ny)}
  else if(a==='c_atk'){const u=c.u[c.sel];if(u)heroMelee(u,0)}
  else if(a==='c_heavy'&&(c.win!=='crab1'||focusOpen())){const u=c.u[c.sel];if(u)heroMelee(u,1)}
  else if(a==='c_shoot'){const u=c.u[c.sel];if(u)heroShoot(u)}
  else if(a==='c_bomb'){const u=selU();if(u)heroBomb(u)}
  else if(a==='c_wcmd'){c.wcmd=i||'';cbLog(i==='grab'?'Ти показуєш вовкові на ціль: «Хапай!»':i==='heel'?'«До ноги!» — вовк стає поруч.':'Вовк знову діє сам.')}
  else if(a==='c_guard'||a==='c_evade'){stanceEnd(c,a==='c_guard'?'guard':'evade');return}
  else if(a==='c_sw')heroSwap(i);
  else if(a==='c_hand')heroSwap('');
  else if(a==='c_item'&&c.ap>=1&&beltHas(i)&&IT[i]?.use==='heal'){
    const use=useHealingItem(i);
    if(use){c.ap--;beltUse(i);
      if(use.hp)fxP({t:'txt',x:c.hx,y:c.hy,v:'+'+fr(use.hp),k:'heal'},0);
      const effects=[use.hp?`+${fr(use.hp)} здоров’я`:'',use.lost?'бонус у бою не додається':'',use.regen?'зігрівання після бою':''].filter(Boolean);
      cbLog(`${IT[i].n} · ${effects.join(' · ')}.`);
    }
  }
  else if(a==='c_snare'&&c.ap>=1&&beltHas('snare')){const u=selU();if(snareOk(c,u)){c.ap-=1;s.inv.snare--;beltUse('snare');
    // Не скорочуємо сильніший ефект і не накопичуємо: тривалість — щонайбільше 1 хід поверх наявної.
    u.snare=Math.max(u.snare||0,1);
    cbLog(u.pin>0?`Проста сітка лягає поверх: ворог «${EN[u.t].n}» і так не зрушить з місця.`:`Проста сітка обплутує ноги ворога «${EN[u.t].n}»: наступного ходу він не зрушить з місця, але ухилятися може.`)}}
  else if(a==='c_net'&&c.ap>=1&&beltHas('net')){const u=selU();if(u&&!isObj(u)&&dist(c.hx,c.hy,u.x,u.y)<=3&&los(c,c.hx,c.hy,u.x,u.y)){c.ap-=1;s.inv.net--;beltUse('net');u.pin=2;cbLog(`Сітка накриває ворога «${EN[u.t].n}»: 2 ходи не рухається й не ухиляється.`)}}
  else if(a==='c_smoke'&&c.ap>=1&&beltHas('smoke')){c.ap-=1;s.inv.smoke--;beltUse('smoke');c.smoke=1;for(const v of c.u)v.aimed=0;cbLog('Густий дим огортає тебе: здалеку не влучать до твого наступного ходу.')}
  else if(a==='c_flee'&&c.drill){drillEnd(false);return}
  else if(a==='c_flee'&&!c.boss&&tileAt(c,c.hx,c.hy)==='E'){s.cb=null;s.at='';if(c.win==='raid'){for(const k of['wood','fish','prov'])s.r[k]*=0.85;s.dmgB=s.dmgB||{};for(const b of c.broken||[])s.dmgB[b]=1;raidEnd('fled')}if(c.win===MARTIN_RATS_WIN&&s.localZone==='hold'){
    s.localZone='deck';say('Ти відступаєш до сходів і вибираєшся на палубу.','fight');save();
  }else if(c.win===SHELL_WIN){say('Ти відступаєш на сухий уступ мілини.','fight');save()}
  else say('Ти виходиш із бою й повертаєшся до маяка.','fight');dirty=1;return}
  else if(a==='c_end'){endTurn();dirty=1;return}
  if(s.cb){selU();foeRefresh(s.cb)}
  dirty=1;
  if(s.cb&&s.cb.drill){if(s.cb.drill.ok)drillEnd(true);return}
  if(!surv()){cbEnd('lose');return}
  if(s.cb&&!alive(s.cb).length){cbEnd('win');return}}
// pin — чинне знерухомлення (рух і ухилення); snare — проста сітка Горпини: лише рух.
function foeMovePlan(c,u,want,rng){
  if(u.pin>0||u.snare>0)return null;
  const T=EN[u.t],mv=T.mv+(u.el==='swift'?2:0),mode=T.fly?'fly':T.swim?'swim':'walk';
  const D=costMap(c,u.x,u.y,mode,u);let best=null,bs=Infinity;
  for(let y=0;y<c.map.length;y++)for(let x=0;x<c.map[0].length;x++){
    if(D[y][x]>mv||!canStand(c,x,y,mode))continue;
    const occupant=unitAt(c,x,y);
    if(occupant&&occupant!==u||x===c.hx&&y===c.hy)continue;
    const d=dist(x,y,c.hx,c.hy);
    const good=want==='ranged'&&d>1&&rangedAt(c,x,y,rng);
    const sc=want==='melee'?d*10+D[y][x]:(good?0:100)+Math.abs(d-Math.min(rng,3))*3+D[y][x]-(good?cover(c,x,y,c.hx,c.hy)/10+(40-cover(c,c.hx,c.hy,x,y))/8:0);
    if(sc<bs){bs=sc;best=[x,y]}
  }
  return {mode,best,attack:best&&meleeAt(c,...best)};
}
function moveUnit(c,u,want,rng){if(c.lockMv)return;
  const plan=foeMovePlan(c,u,want,rng);
  const best=plan?.best;
  if(best&&(best[0]!==u.x||best[1]!==u.y)){fxWalk(c,u,...best,plan.mode);[u.x,u.y]=best;trapCheck(u)}
}
function moveTo(c,u,tx,ty){if(u.pin>0||u.snare>0)return;const T=EN[u.t],mode=T.fly?'fly':T.swim?'swim':'walk',mv=T.mv+(u.el==='swift'?2:0);const D=costMap(c,u.x,u.y,mode,u);let best=null,bs=Infinity;
  for(let y=0;y<c.map.length;y++)for(let x=0;x<c.map[0].length;x++){if(D[y][x]>mv||!canStand(c,x,y,mode))continue;const o=unitAt(c,x,y);if(o&&o!==u)continue;if(x===c.hx&&y===c.hy)continue;const sc=dist(x,y,tx,ty)*10+D[y][x];if(sc<bs){bs=sc;best=[x,y]}}
  if(best&&(best[0]!==u.x||best[1]!==u.y)){fxWalk(c,u,best[0],best[1],mode);u.x=best[0];u.y=best[1];trapCheck(u)}}
function allyAct(c,u){const foes=alive(c).filter(v=>!v.hid);if(!foes.length)return;let tg=foes.reduce((a,b)=>dist(u.x,u.y,a.x,a.y)<=dist(u.x,u.y,b.x,b.y)?a:b);
  if(dist(u.x,u.y,tg.x,tg.y)>1)moveTo(c,u,tg.x,tg.y);if(dist(u.x,u.y,tg.x,tg.y)>1)return;
  fxP({t:'bump',x0:u.x,y0:u.y,x1:tg.x,y1:tg.y},110,u,tg);if(Math.random()<0.25+0.05*0){cbLog(`${E(u.nm||EN[u.t].n)} промахується.`);return}
  const d=Math.max(1,Math.round(((u.p0||(EN[u.t].p&&EN[u.t].p[0]?EN[u.t].p[0][1]:6))+s.h.lvl*0.5)*(s.h.ft.leader?1.5:1))-uArm(tg));tg.hp-=d;gripFree(c,tg);fxP({t:'txt',x:tg.x,y:tg.y,v:'−'+d,k:'hit'},130,tg);cbLog(`${E(u.nm||EN[u.t].n)} б’є: ${E(EN[tg.t].n)} −${d}.`);if(tg.hp<=0)kill(tg)}
function roleAct(c,u){const T=EN[u.t];const structs=c.u.filter(v=>v.hp>0&&EN[v.t].struct);
  if(u.role==='thief'&&u.loot){if(u.x>=c.map[0].length-1){u.hp=0;u.gone=1;const g={};for(const k of['wood','fish','prov','scrap']){const v=Math.floor(s.r[k]*0.1);if(v>0){s.r[k]-=v;g[k]=v}}c.stolen=Object.assign(c.stolen||{},g);cbLog(`${E(T.n)} тікає в туман із награбованим: ${costTxt(g)||'нічого цінного'}.`);fxP({t:'die',x:u.x,y:u.y,spr:u.t},0,u);return true}
    moveTo(c,u,c.map[0].length-1,u.y);cbLog(`${E(T.n)} тягне награбоване до води.`);return true}
  const tg=u.role==='thief'?structs.find(v=>v.t==='stock'):structs.reduce((a,b)=>!a||dist(u.x,u.y,b.x,b.y)<dist(u.x,u.y,a.x,a.y)?b:a,null);
  if(!tg)return false;if(dist(u.x,u.y,c.hx,c.hy)<=1&&Math.random()<0.5)return false;
  if(dist(u.x,u.y,tg.x,tg.y)>1){moveTo(c,u,tg.x,tg.y);if(dist(u.x,u.y,tg.x,tg.y)>1){cbLog(`${E(T.n)} пробирається до ${u.role==='thief'?'складу':'будівель'}.`);return true}}
  fxP({t:'bump',x0:u.x,y0:u.y,x1:tg.x,y1:tg.y},110,u,tg);
  if(u.role==='thief'){u.loot=1;cbLog(`${E(T.n)} хапає припаси зі складу! Не дай йому дійти до води.`);return true}
  const d=Math.round((4+s.h.lvl*0.5)*DIFF_DMG);tg.hp-=d;fxP({t:'txt',x:tg.x,y:tg.y,v:'−'+d,k:'hit'},120,tg);cbLog(`${E(T.n)} ламає: ${tg.nm||EN[tg.t].n} −${d}.`);if(tg.hp<=0)kill(tg);return true}
function foeConcentrate(u,message){
  cbLog(message);
  if(focusOpen()&&focusValue(u)<focusMax(u)){
    focusAdd(u,FOCUS.concentrate);
    cbLog(`${E(EN[u.t].n)} зосереджується.`);
  }
}
/* Спільні дії ворога по героєві: удар зблизька (кидок, ухилення, парирування, щит) і шкода з урахуванням захисту.
   Використовують і чинний хід (enemyAct), і виконавець плану P4.8.5. */
function foeKit(c,u,k,nm){const T=EN[u.t];
  const near=()=>meleeAt(c,u.x,u.y);
  // melee — прямий удар зблизька (наручі); прикриття щитом гасить перший прямий удар (не зону й не хвилю).
  // Попередній розрахунок шкоди тими самими кроками, що hurtHero (поріг, стійка, щит, вправа, міцність), без жодних змін стану.
  const hurtPreview=(base,ign,melee=false)=>{let d=foeDamage(c,u,base,ign,melee);if(s.h.ft.breath&&!c.breath)d=Math.max(0,d-2);d-=Math.min(c.guard||0,d);
    if(c.cover&&shieldOn()&&!['wave','shellSweep'].includes(k))d-=Math.min(c.cover,d);if(c.drill)d=Math.min(d,Math.max(0,s.h.hp-1));if(c.shield>0)d-=Math.min(c.shield,d);return Math.max(0,d)};
  const hurtHero=(base,ign,melee=false)=>{
    let damage=foeDamage(c,u,base,ign,melee);
    if(s.h.ft.breath&&!c.breath){damage=Math.max(0,damage-2);c.breath=1;cbLog('Больовий поріг пом’якшує перший удар.')}
    const absorbed=Math.min(c.guard||0,damage);
    // Щит отримує лише свою частку поглинутого (guardSh/guard0 стійки); майстерність щита — коли накопичилося хоч 1 очко
    // саме щитового поглинання, і не більше одного разу за удар. База стійки без щита майстерності щита не дає.
    let shieldUsed=false;
    if(absorbed){c.guard-=absorbed;damage-=absorbed;learnStance(c,'guard',absorbed,!damage&&stanceSpecial(u,k));
      if(!damage)artiGuardFull(c);
      if(c.guardSh&&c.guard0){const a0=c.shAcc||0;c.shAcc=a0+absorbed*c.guardSh/c.guard0;if(Math.floor(c.shAcc)>Math.floor(a0))shieldUsed=true}}
    if(c.cover&&shieldOn()&&!['wave','shellSweep'].includes(k)){const cv=Math.min(c.cover,damage);c.cover=0;if(cv){damage-=cv;shieldUsed=true;cbLog(`Щит приймає удар: −${cv}.`)}}
    if(shieldUsed){smHit(c);drillEvent({shield:1})}else if(c.drill&&absorbed&&c.guardSh)drillEvent({shield:1});
    if(c.drill)damage=Math.min(damage,Math.max(0,s.h.hp-1));
    const x=fxShield(c,damage);
    if(k==='shellSweep'&&x>0)heroFocusLoss(c,FOCUS.heavyLoss);
    u.weak=0;s.h.hp-=x;fxP({t:'txt',x:c.hx,y:c.hy,v:'−'+x,k:'hurt'},160);
    return x;
  };
  const pinc=c.u.filter(v=>v.hp>0&&!isObj(v)&&!EN[v.t].ally&&dist(v.x,v.y,c.hx,c.hy)<=1).length>=2;
  let res={landed:false};
  // ctl — контроль цієї атаки ('grab'|'wrap'), якщо він справді застосувався б: тоді клешня після влучання приймає все.
  const strike=(dmg,ign,ctl)=>{res={landed:false};if(wolfBlock(c,u,dmg)){res.blocked=1;return true}const ch0=clamp((u.ai?foeP(u).acc:85)+(pinc?10:0),5,95),ch=clamp((u.ai?foeP(u).acc:85)+(pinc?10:0)-naturalDodge()-(s.h.ft.nimble?5:0)-(s.h.ft.evade?15:0)-eqv('dodge'),5,95);fxP({t:'bump',x0:u.x,y0:u.y,x1:c.hx,y1:c.hy,cold:k==='cold'},110,u);
    const spend=enemyFocusSpend(u);
    if(!attackRoll(u,focusChance(ch,spend,95),spend)){const nat=attackRoll.r<focusChance(ch0,spend,95);cbLog(`${E(T.n)}: ${nm.toLowerCase()} — ${nat?'ти ухиляєшся':'мимо'}.`);fxP({t:'txt',x:c.hx,y:c.hy,v:nat?'ухилився':'мимо',k:'miss'},140);u.wind=0;u.weak=0;if(nat)artiDodged(c);
      return false}
    if(dodgeHit(c,stanceSpecial(u,k))){u.wind=0;u.weak=0;return false}
    if(heroCanParry()&&Math.random()*100<(wmLv(meleeW())>=3?40:25)){u.wind=0;u.weak=0;fxP({t:'txt',x:c.hx,y:c.hy,v:'відбито',k:'heal'},120);cbLog(`Шабля відбиває удар! Відповідь:`);dmgTo(u,wDmg(),1,0,'m');if(wF(meleeW())>=1&&u.hp>0)dmgTo(u,wDmg(),1,0,'m');return false}
    // Клешня — лише коли контроль справді виник би: хватка (legacy T.grip, ai1 grab) і обвиття ai1 — тільки якщо удар після
    // порогу, стійки, щита й міцності завдав би шкоди (як і самі ці стани); обвиття legacy — за самого влучання (ctl 'wrapHit').
    const gctl=ctl||(T.grip&&!gripU(c)?'grab':''),need=gctl&&gctl!=='wrapHit'?hurtPreview(dmg*(u.wind?2:1),ign,true)>0:!!gctl;
    if(need&&artiClaw(c,gctl==='wrapHit'?'wrap':gctl)){u.wind=0;u.weak=0;res={landed:false,clawed:1};return false}
    const x=hurtHero(dmg*(u.wind?2:1),ign,true);res={landed:x>0,x};if(x>0&&(u.wind||k==='charge'))heroFocusLoss(c,FOCUS.heavyLoss);u.wind=0;cbLog(`${E(T.n)}: ${nm.toLowerCase()}, −${x} здоров’я${pinc?' (кліщі)':''}.`);if(T.grip&&x>0&&!gripU(c)){c.grip=c.u.indexOf(u);cbLog(`${E(T.n)} вчепився в ногу! Не відійдеш, доки не вдариш його.`)}if(T.drain){u.hp=Math.min(u.max,u.hp+x);cbLog(`${E(T.n)} п’є кров: +${x}.`)}if(x>0&&T.poison&&!s.h.ft.iron){c.poison=3}return true};
  return {near,hurtHero,strike,pinc,res:()=>res}}
function enemyAct(c,u){const T=EN[u.t];if(T.obj)return;c.tok=(c.tok||0)+1;if(T.drill&&!T.trainer){unitTurnDone(u);return}if(T.boss)gnatPhase(c,u);if(u.t==='wolfpet'){wolfAct(c,u);return}if(T.ally){allyAct(c,u);return}
  if(u.hid){if(ambushRevealsNearby(c,u)||Math.random()<0.35){u.hid=0;cbLog(`${E(T.n)} вискакує з засідки!`);fxP({t:'appear',x:u.x,y:u.y},140,u)}else{u.step++;return}}
  if(u.burn>0){u.burn--;u.hp-=3;cbLog(`${E(T.n)} горить: −3.`);fxP({t:'txt',x:u.x,y:u.y,v:'−3',k:'hit'},90,u);if(u.hp<=0){kill(u);return}}
  if(u.bleed>0){u.bleed--;const bd=u.bleedD||2;u.hp-=bd;cbLog(`${E(T.n)} стікає кров’ю: −${bd}.`);fxP({t:'txt',x:u.x,y:u.y,v:'−'+bd,k:'hit'},90,u);if(u.hp<=0){kill(u);return}}
  if(u.stun){u.stun=0;if(u.t===SHELL_WIN&&u.shellPhase==='open')u.shellPhase=u.hp<22?'guard':'';unitTurnDone(u);cbLog(`${E(T.n)} оговтується й пропускає дію.`);return}
  if(u.role&&roleAct(c,u)){unitTurnDone(u);return}
  if(u.ai&&foePlanned(u)){foeTurn(c,u);unitTurnDone(u);return}
  if(c.hidden&&!(u.t===SHELL_WIN&&u.shellPhase)){moveUnit(c,u,'melee');if(dist(u.x,u.y,c.hx,c.hy)<=1&&Math.random()<Math.max(0.15,0.6-0.06*st('stealth'))){c.hidden=0;cbLog(`${E(T.n)} помічає тебе!`)}else cbLog(`${E(T.n)} шукає тебе.`);unitTurnDone(u);return}
  const[k,v,nm,rg]=uIntentL(u);
  if(u.t===SHELL_WIN){const {near,hurtHero,strike}=foeKit(c,u,k,nm);shellEnemyAct(c,u,k,v,near,strike,hurtHero);return}
  legacyDo(c,u,k,v,nm,rg);unitTurnDone(u)}
/* Дії ворогів чинного виконавця — і для старих правил, і як «руки» адаптера ai 2 (тоді рух уже зроблено планувальником:
   c.lockMv вимикає власний рух дії). Кінець ходу (unitTurnDone) — завжди у викликача. D0 — відстань на початку ходу (стрибок «кидається»). */
function legacyDo(c,u,k,v,nm,rg,D0){const T=EN[u.t],ld=()=>{};
  const {near,hurtHero,strike,pinc}=foeKit(c,u,k,nm);
  // Випадкова зміна цілі на союзника героя — лише в старому виконавці; для планувальника ціль обрано в плані.
  const al=!c.lockMv&&adjacentAlly(c,u);
  if(al&&FOE_MELEE.includes(k)&&(!near()||Math.random()<0.35)){fxP({t:'bump',x0:u.x,y0:u.y,x1:al.x,y1:al.y},110,u,al);const d=Math.max(1,Math.round(v*(c.mult||1)*DIFF_DMG)-1);al.hp-=d;fxP({t:'txt',x:al.x,y:al.y,v:'−'+d,k:'hurt'},130,al);cbLog(`${E(T.n)} б’є: ${E(EN[al.t].n.toLowerCase())} −${d}.`);if(al.hp<=0)kill(al);ld(u);return}
  if(STANCE[k]){}
  else if(k==='charge'){const d0=D0??dist(u.x,u.y,c.hx,c.hy);if(!near())moveUnit(c,u,'melee');if(u.hp<=0)return;if(near()){const far=d0>=2;if(far)cbLog(`${E(T.n)} кидається стрибком!`);strike(v*(far?1.3:1))}else foeConcentrate(u,`${E(T.n)} не дістає до тебе.`)}
  else if(k==='hook'){if(!near()&&rangedAt(c,u.x,u.y,rg)){fxP({t:'shot',x0:u.x,y0:u.y,x1:c.hx,y1:c.hy},150,u);
      if(dodgeHit(c,stanceSpecial(u,k))){ld(u);return}
      const landing=hookLanding(c,u);
      if(landing&&artiClaw(c,'hook')){ld(u);return}
      if(landing){const [nx,ny]=landing;fxP({t:'mv',x0:c.hx,y0:c.hy,x1:nx,y1:ny,d:200},180);c.hx=nx;c.hy=ny;const x=hurtHero(4);cbLog(`${E(T.n)}: гарпун чіпляє тебе й підтягує впритул, −${x}.`)}else{const x=hurtHero(6);cbLog(`${E(T.n)}: гарпун, −${x}.`)}}
    else if(near()){strike(7)}else{moveUnit(c,u,'ranged',rg);cbLog(`${E(T.n)} заходить збоку.`)}}
  else if(k==='horn')hornAct(c,u);
  else if(k==='ward'){const tg=c.u.filter(v=>v!==u&&v.hp>0&&!isObj(v)&&!EN[v.t].ally).sort((a,b)=>a.hp/a.max-b.hp/b.max)[0];if(tg){tg.ward=1;cbLog(`${E(T.n)} прикриває щитом: ${E(EN[tg.t].n)} +2 броні.`)}else cbLog(`${E(T.n)} чекає.`)}
  else if(k==='call2'){const n=c.u.filter(v=>v.hp>0&&v.t==='gull').length;if(n<3){const q=freeNear(c,u.x,u.y);if(q){const nu=foeSummon(c,mkUnit('gull',q[0],q[1],c.mult||1),1);c.u.push(nu);s.seenE.gull=1;fxP({t:'appear',x:q[0],y:q[1]},160,nu);cbLog(`${E(T.n)} скликає зграю: прилітає ${E('чайка')}.`)}}else cbLog(`${E(T.n)} кружляє над зграєю.`)}
  else if(k==='hit'||k==='cold'||k==='wrap'){if(!near())moveUnit(c,u,'melee');if(u.hp<=0)return;
    const pk=packBonus(c,u);if(pk&&near())cbLog(`${E(T.n)} сміливішає поруч зі своїми: +${pk}.`);
    if(near()){const ok=strike((k==='cold'&&s.rs.a_fog?Math.ceil(v/2):v)+pk,k==='cold',k==='wrap'&&!c.wrap?'wrapHit':'');if(ok&&k==='wrap'){c.wrap=1;cbLog(`${E(T.n)} обвиває тебе: наступного ходу −${trainedFour('con')?1:2} ОД.`)}}else foeConcentrate(u,`${E(T.n)} не дістає до тебе.`)}
  else if(k==='wind'){if(!near())moveUnit(c,u,'melee');if(u.hp<=0)return;u.wind=1;cbLog(`${E(T.n)} замахується. Наступний його удар подвійний.`)}
  else if(k==='veil'){for(const v of c.u)if(v.hp>0&&!isObj(v))v.veil=1;cbLog(`${E(T.n)}: ${nm.toLowerCase()}. Влучити в них важче.`)}
  else if(k==='mend'){const tg=c.u.filter(v=>v.hp>0&&!isObj(v)&&v.hp<v.max).sort((a,b)=>a.hp/a.max-b.hp/b.max)[0];if(tg){const h=Math.round(v*(c.mult||1));tg.hp=Math.min(tg.max,tg.hp+h);fxP({t:'txt',x:tg.x,y:tg.y,v:'+'+h,k:'heal'},150,tg);if(!tg.hid)cbLog(`${E(T.n)}: ${nm.toLowerCase()}, ${E(EN[tg.t].n)} +${h}.`)}else cbLog(`${E(T.n)} чекає.`)}
  else if(k==='wave'){fxP({t:'boom',x:u.x,y:u.y,r:rg,cold:1},200,u);if(dist(u.x,u.y,c.hx,c.hy)<=rg){const x=hurtHero(v*oarWard());cbLog(`${E(T.n)}: ${nm.toLowerCase()}, −${x} здоров’я.`)}else cbLog(`${E(T.n)}: ${nm.toLowerCase()} не дістає до тебе.`)}
  else if(k==='call'){const n=c.u.filter(v=>v.hp>0&&v.t==='drowned').length;if(n<3){const spots=[];for(let y=0;y<c.map.length;y++)for(let x=0;x<c.map[0].length;x++)if(dist(x,y,u.x,u.y)===2&&canStand(c,x,y,'walk')&&tileAt(c,x,y)!=='~'&&!unitAt(c,x,y)&&!(x===c.hx&&y===c.hy))spots.push([x,y]);
      if(spots.length){const[x,y]=spots[Math.floor(Math.random()*spots.length)],hp=Math.round(EN.drowned.hp*(c.mult||1)*DIFF_HP);const summoned=foeSummon(c,{t:'drowned',x,y,hp,max:hp,step:0,wind:0,aimed:0,burn:0,bleed:0,stun:0,pin:0,weak:0,acted:0,veil:0},1);c.u.push(summoned);fxP({t:'appear',x,y},160,summoned);cbLog(`${E(T.n)}: з води підводиться ${E('Утопленик')}.`)}}else cbLog(`${E(T.n)} пульсує.`)}
  else if(k==='shoot'||k==='aim'||k==='sand'||k==='bolt'||k==='spit'){const r=rg||1;const ok=()=>rangedAt(c,u.x,u.y,r);
    if(!ok())moveUnit(c,u,'ranged',r);if(u.hp<=0)return;
    if(!ok())foeConcentrate(u,`${E(T.n)} не бачить тебе.`);
    else if(k==='aim'){u.aimed=1;cbLog(`${E(T.n)} цілиться в тебе. Сховайся за скелю!`)}
    else if(k==='sand'){c.sand=1;heroFocusLoss(c,FOCUS.sandLoss);cbLog(`${E(T.n)} кидає пісок в очі: наступного ходу влучати важче.`)}
    else{fxP({t:'shot',x0:u.x,y0:u.y,x1:c.hx,y1:c.hy,cold:k==='bolt'},170,u);const d=dist(u.x,u.y,c.hx,c.hy);const aim=u.aimed?20:0,ch=clamp(70+aim-(s.h.ft.nimble?5:0)-(s.h.ft.evade?15:0)-eqv('dodge')-(c.hidden?100:0)-cover(c,c.hx,c.hy,u.x,u.y)-naturalDodge()-3*Math.max(0,d-3),5,95);
      // ch0 — той самий знімок без складників ухилення героя (прицілювання враховано ДО скидання u.aimed).
      const ch0=clamp(70+aim-(c.hidden?100:0)-cover(c,c.hx,c.hy,u.x,u.y)-3*Math.max(0,d-3),5,95);u.aimed=0;
      const spend=enemyFocusSpend(u);
      if(c.smoke||!attackRoll(u,focusChance(ch,spend,95),spend)){const nat=!c.smoke&&attackRoll.r<focusChance(ch0,spend,95);cbLog(`${E(T.n)}: ${nm.toLowerCase()} — ${nat?'ти ухиляєшся':'мимо'}${c.smoke?' крізь дим':''}.`);fxP({t:'txt',x:c.hx,y:c.hy,v:nat?'ухилився':'мимо',k:'miss'},140);u.weak=0;if(nat)artiDodged(c)}
      else if(dodgeHit(c,stanceSpecial(u,k))){u.weak=0}
      else{const x=hurtHero(v*oarWard(),k==='bolt');cbLog(`${E(T.n)}: ${nm.toLowerCase()}, −${x} здоров’я${k==='bolt'?', крізь броню':''}${k==='spit'&&!s.h.ft.iron?'. Отрута!':''}.`);if(x>0&&k==='spit'&&!s.h.ft.iron)c.poison=3}}}
  else if(k==='heal'){u.hp=Math.min(u.max,u.hp+v);fxP({t:'txt',x:u.x,y:u.y,v:'+'+v,k:'heal'},150,u);cbLog(`${E(T.n)}: ${nm.toLowerCase()}, +${v} здоров’я.`)}
  }
// Кінець дії ворога: усі гілки зменшують знерухомлення однаково — pin (рух і ухилення) і snare (лише рух).
function unitTurnDone(u){u.acted=1;if(u.pin>0)u.pin--;if(u.snare>0)u.snare--;if(u.stunImm>0)u.stunImm--;if(u.armDownT>0&&!--u.armDownT)u.armDown=0;u.step++}
function surv(){const c=s.cb;if(s.h.hp>0)return true;if(c&&s.h.ft.unbreak&&!c.unb){c.unb=1;s.h.hp=1;cbLog('Незламний: смертельний удар лишає тебе на ногах з 1 здоров’ям!');return true}return false}
function endTurn(){const c=s.cb;c.eAnim=1;c.ePh=1;if(c.arti)c.arti.ph={};c.stancePhase=null;c.sand=0;c.wrap=0;c.heroNet=0;c.mode='';c.kfree=0;for(const u of c.u){u.veil=0;u.ward=0;if(u.markTurns)u.markTurns--}
  for(const u of c.u.slice()){if(u.hp<=0)continue;fxP({t:'turn',x:u.x,y:u.y},0,u);enemyAct(c,u);if(!surv()){cbEnd('lose');return}if(!u.hid&&c.fxt)c.fxt+=90}
  if(c.drill&&c.drill.ok){drillEnd(true);return}
  envTurn(c);if(c.poison>0){const pz=poisonTick();c.poison--;s.h.hp-=pz;fxP({t:'txt',x:c.hx,y:c.hy,v:'−'+pz,k:'hurt'},80);cbLog('Отрута пече: −'+pz+' здоров’я.')}if(!surv()){cbEnd('lose');return}
  if(!alive(c).length){cbEnd('win');return}
  for(const k in c.cds)if(c.cds[k]>0&&c.cds[k]<99)c.cds[k]--;
  c.guard=0;c.guardSh=0;c.cover=0;c.mvPaid=0;c.dodges=0;c.dodgeRank=0;c.stancePhase=null;c.smoke=0;c.ap=Math.max(1,maxAP()-(c.wrap?Math.max(0,(trainedFour('con')?1:2)-unwrapV()):0))+(c.dodgeAP||0)+(c.artiAP||0);c.dodgeAP=0;c.artiAP=0;c.ePh=0;foresight(c);c.lesson='';c.notes=[];foePlanAll(c);selU();fxTurnStart(c)}
let lastCb=null;
function shoreRelief(w){
  if(!thrOn()||!s.threat||!w)return '';
  let enc,story=false;
  if(w===SHELL_WIN){enc=SHELL_WIN;story=true}
  else if(w.startsWith('S:')){enc=w.slice(2);story=!!SHF[enc]?.once||w===MARTIN_RATS_WIN}
  else if(w.startsWith('T:')){const [,id,z]=w.split(':');enc='t_'+id+z;story=z==='3'}
  else if(w.startsWith('O:')){enc='o_'+w.slice(2);story=true}
  else return '';
  const old=Math.floor(s.threat);
  s.threat=Math.max(0,s.threat-thrDrop(enc,story));
  const drop=old-Math.floor(s.threat);
  return drop?' Мла відступила від маяка на '+drop+'.':''
}
function win(persist=true){const c=s.cb;if(!c)return;lastCb=c;s.cb=null;s.c.wins=(s.c.wins||0)+1;if(c.u.some(v=>v.t==='wolfpet'&&v.hp>0))wtpAdd(1/3,'спільна перемога');say('Перемога! Усіх ворогів переможено.','fight');const q0=(s.dlg||[]).length;const m=finishWin(c.win);const bu=c.u.find(u=>EN[u.t].boss);if(bu)mom('boss',`Переможено: ${EN[bu.t].n}`,EN[bu.t].d,{t:'spr',id:bu.t},1,null,(s.mom||[]).some(m=>m.ref==='boss:'+bu.t)?null:'boss:'+bu.t);
  const g=c.sn?gainsOf(c.sn):[];g.push(...wmWin(c));
  const foe=c.u.find(u=>!isObj(u));s.dlg=s.dlg||[];s.dlg.splice(q0,0,{k:'fight',title:'Перемога',img:foe?{t:'spr',id:foe.t}:null,body:`<p>${m||'Усіх ворогів переможено.'}</p>`,gains:g});if(persist&&[MARTIN_RATS_WIN,SHELL_WIN].includes(c.win))save()}
function finishWin(w){let m='';
  if(w===SHELL_WIN&&!s.f.shellbackWon){
    s.f.shellbackWon=1;if(!has(SHELL_FRAGMENT))giveI(SHELL_FRAGMENT);xp(EN.shellback.xp);
    m='На камені лишився фрагмент спірального панцира. Ти кладеш його до торби.';
    chronRec({k:'boss',n:'Переможено: Панцирник',d:m,img:{t:'spr',id:SHELL_WIN},mj:1,ref:'boss:'+SHELL_WIN});say(m,'find');
  }
  else if(w==='crab1'){s.f.crab1=1;xp(15);unlock('hero');add('fish',2);m='Ти розламуєш панцир. З краба вийде непогана вечеря.';say(m,'story')}
  else if(w==='raid'){const first=!s.f.siege1,L=s.h.lvl,k2=s.lure?2:1,c=lastCb||{};add('coin',5*L*k2);add('scrap',3*L*k2);xp(20*L*k2);if(s.lure){const x=['bomb','potion','net'][Math.floor(Math.random()*3)];giveI(x)}
    const br=[...new Set(c.broken||[])];s.dmgB=s.dmgB||{};for(const b of br)s.dmgB[b]=1;
    m=`${first?'Перша облога відбита. ':''}Мла відкочується від маяка. На піску лишилося те, що принесли нападники.${br.length?` Але зламано: ${br.map(b=>BD.find(x=>x.id===b).n.toLowerCase()).join(', ')}. Полагодь у вкладці «Вогнище».`:''}${c.stolen&&Object.keys(c.stolen).length?` Злодії винесли ${costTxt(c.stolen)}.`:''}`;raidEnd();say(m,'fight');s.c.raids=(s.c.raids||0)+1;if(first||s.c.raids%5===0)mom('raid',first?'Перша облога відбита':`Відбито ${s.c.raids}-й набіг`,'Мла відкотилася від маяка, не взявши його.',{t:'scene',id:'shore'})}
  else if(w&&w.indexOf('S:')===0){m=shfWin(w.slice(2));say(m,'fight')}
  else if(w&&w.indexOf('T:')===0){const[,id,z]=w.split(':');m=terrWin(id,+z,lastCb);if(m)say(m,'fight')}
  else if(w&&w.indexOf('O:')===0){m=oneWin(w.slice(2),lastCb);say(m,'fight')}
  else if(w&&w.indexOf('L:')===0){const id=w.slice(2),A=findA(id);trustAct(id);const dr=thrOn()?thrDrop(A.fight,A.once||ENC[A.fight].boss):0;if(dr)s.threat=Math.max(0,(s.threat||0)-dr);if(A.once)s.done[id]=1;m=A.win&&A.win();if(dr&&(s.threat||0)>=0)m=(m||'')+` <span class="m">Мла відступила від маяка на ${dr}.</span>`;say(m,'find');relicFor(A.fight)}
  if(m){const relief=shoreRelief(w);if(relief){m+=relief;say(relief.trim(),'fight')}}
  tacticalProgress();dirty=1;return m}
function lose(persist=true){const c=s.cb,lost=Math.floor(s.r.coin*0.2);s.r.coin-=lost;s.h.hp=Math.max(1,Math.round(maxHP()*0.3));s.cb=null;s.at='';
  if([MARTIN_RATS_WIN,SHELL_WIN].includes(c.win)){s.localZone='';s.tab='home'}
  if(c.win==='crab1'){s.c.fish=0;unlock('hero')}
  if(c.win==='raid'){for(const k of['wood','fish','prov'])s.r[k]*=0.8;s.dmgB=s.dmgB||{};for(const b of c.broken||[])s.dmgB[b]=1;dmgRandom();raidEnd('lost')}
  const m=`Тебе здолали. Ти отямився біля вогнища${lost?` і недорахувався ${R('coin',lost)}`:''}.`;say(m,'fight');dlg({k:'fight',title:'Поразка',img:{t:'yard'},body:`<p>${m}</p>`,gains:[c.win==='crab1'?'Злови рибу та поїж на березі. До краба можна повернутися, коли будеш готовий.':'З’їж рибу чи провізію або скористайся лікувальним предметом.','Спробуй іншу зброю: кожна потрібна проти свого ворога.','Укриття, вміння, пояс і захисна стійка рятують життя.']});dirty=1;if(persist&&[MARTIN_RATS_WIN,SHELL_WIN].includes(c.win))save()}
function quickOk(encId){const E0=ENC[encId];return!!s.f.quick&&!E0.boss&&!E0.noQuick&&!E0.waves?.length&&E0.e.filter(([t])=>!EN[t].obj).every(([t])=>s.kills[t]>0)}
function quickFight(encId,win){if(ENC[encId].noQuick||ENC[encId].waves?.length||win===SHELL_WIN)return;if(win===MARTIN_RATS_WIN&&s.f.rats)return;const E0=ENC[encId];let hp=s.h.hp;
  const units=E0.e.filter(([t])=>!EN[t].obj&&!EN[t].ally).map(([t])=>({T:EN[t],hp:EN[t].hp*DIFF_HP*(E0.mult||1)}));
  const avg=T=>{const o=T.p.filter(p=>['hit','cold','wrap','shoot','bolt','wave','spit','charge'].includes(p[0]));return o.length?o.reduce((a,p)=>a+p[1],0)/T.p.length:0};
  let g=0;
  while(units.some(u=>u.hp>0)&&hp>0&&g++<200){
    // Швидкий бій — активною зброєю: та сама шкода, ОД і влучність, що й у тактичному бою.
    const u=units.find(x=>x.hp>0),rg=!!rangedW(),w=actW();const ch=clamp((rg?rangedAccuracy():meleeAccuracy())+weapAcc(w)-u.T.eva,5,97)/100;
    u.hp-=Math.floor(maxAP()/(rg?shotAP():wAP()))*Math.max(1,(rg?rangedDmg()*(u.T.fly&&IT[w].fam==='throw'?2:1):wDmg())-Math.max(0,u.T.arm-weapPierce(w)-pierceBonus()))*ch*(0.85+Math.random()*0.3);
    for(const v of units)if(v.hp>0)hp-=Math.max(0.5,avg(v.T)*0.8*DIFF_DMG*(E0.mult||1)-armor()*0.6)*(0.85+Math.random()*0.3)}
  if(hp<=0){s.cb={win,u:[]};lose();return}
  // Ліміт розрахунку вичерпано без перемоги: відступ без нагород і без просування сюжету.
  if(units.some(u=>u.hp>0)){s.h.hp=Math.max(1,Math.round(hp));say('Швидкий бій затягнувся: ти відступаєш, так і не здолавши супротивника.','fight');dirty=1;return}
  quickMastery(E0);
  lastCb=null;s.c.wins=(s.c.wins||0)+1;
  s.h.hp=Math.max(1,Math.round(hp));for(const[t]of E0.e){if(EN[t].obj||EN[t].ally)continue;killPay({t});xp(EN[t].xp)}
  say(`Швидкий бій: перемога. Здоров’я лишилося ${Math.ceil(s.h.hp)}.`,'fight');finishWin(win)}

/* ---- raids of the Mist: repeatable, scale with level ---- */
const DEF=[
  {id:'palisade',n:'Частокіл',max:3,base:{wood:60,tar:4},mult:1.9,d:l=>`Дерев’яні щити на полі оборони: ${[3,5,7][Math.min(2,l)]} укриттів${l?' (зараз '+[0,3,5,7][l]+')':''}.`},
  {id:'brazier',n:'Відганяльні жаровні',max:3,base:{iron:6,oil:10},mult:1.9,tog:1,d:l=>`Спалюють олію, коли твої дії прискорюють наближення Мли. Поки горять, сповільнюють її на ${20*Math.max(1,l)}%, а в набігах деякі створіння Мли гірше ухиляються. ${l?s.on.brazier===false?'Жаровні вимкнено.':brazierFuel()>0?'Жаровні горять.':'Бракує олії.':''}${fordLampOilReserve()?' '+fordLampOilReserve()+' мір олії зберігаються для ліхтаря на броді.':''}`},
  {id:'dtraps',n:'Капкани на стежках',max:3,base:{iron:8,scrap:20},mult:1.9,d:l=>`Капкани, розставлені заздалегідь на шляху нападників: ${2*Math.max(1,l)}.`},
  {id:'bell',n:'Дзвін на сторожі',max:1,base:{iron:15,wood:40},mult:2,d:()=>'Вартовий дзвонить завчасно: у набігу ти маєш +2 ОД на першому ході.'},
  {id:'militia',n:'Ополчення',max:2,base:{iron:12,wood:40,prov:10},mult:2,req:()=>!!s.f.people,d:l=>`Поселенці з острогами б’ються поруч із тобою: ${Math.max(1,l)+(s.h.ft.leader?1:0)} бійців. Потрібні вільні руки.`},
];
const defL=id=>(s.def||{})[id]||0;
function defCost(d){const n=defL(d.id),c={};for(const k in d.base)c[k]=Math.ceil(d.base[k]*Math.pow(d.mult,n));return c}
const thrOn=()=>!!(s.floors.gallery&&s.tabs.hero&&s.f.siege1);
function thrDrop(enc,story){const E0=ENC[enc];if(!E0)return 0;let v=0;const lc=lastCb&&lastCb.enc===enc?lastCb.u:null;
  E0.e.forEach(([t],ix)=>{const T=EN[t];if(!T||T.obj||T.ally||T.struct)return;const u=lc&&lc[ix];v+=Math.max(2,Math.round(T.hp/5))*(T.boss?2:1)*(u&&u.el?1.5:1)});
  v*=(E0.mult||1)*(story?2:1);return Math.min(60,Math.round(v))}
const brazierFuel=()=>Math.max(0,s.r.oil-fordLampOilReserve());
const brazierBurning=()=>defL('brazier')&&s.on.brazier!==false&&brazierFuel()>0;
function thrMul(){const br=brazierBurning()?1-0.2*defL('brazier'):1;return(fac('silent')>=50?0.85:1)*br*(s.f.won?0.8:1)*((s.b.hearth||0)>=5?0.9:1)*(s.h.lvl<6?1:1.5)}
function mlaAdd(v){if(!thrOn()||s.cb||s.raid)return;const k=v*(s.h.lvl<6?1:1.5);s.threat=Math.min(100,(s.threat||0)+v*thrMul()*(wHas('mla')?.85:1));if(brazierBurning())s.r.oil-=Math.min(brazierFuel(),0.8*k*defL('brazier'))}
const away=()=>Date.now()-(s.lastAct||0)>120000||(typeof document!=='undefined'&&!!document.hidden);
const raidGap=()=>(s.h.lvl<6?480+Math.random()*300:300+Math.random()*200)*1000;
function raidCheck(){if(away())return;
  if(!s.f.siege1){if(!s.f.mlaNote||s.cb||s.raid)return;if(!s.f.mlaW&&(s.play||0)>=s.f.mlaT-45){s.f.mlaW=1;say('З оглядової видно: сива смуга туману сунеться від моря до берега.','fight')}
    if((s.play||0)<s.f.mlaT||(s.dlg||[]).length)return;s.raid=1;
    dlg({k:'fight',title:'Перша облога',img:{t:'spr',id:'wraith'},body:`<p>Мла підповзає до стін. З берега долинає шурхіт. Він стихає на мить і знову починається, наче за помахом руки. Усе, що рухається в тумані, прямує просто до припасів і будівель.</p><p class="hand">Остап писав: тримай припаси під замком і не дай їй загасити вогонь.</p>`,btns:[['Боронити маяк','raidGo']]});return}
  if(!thrOn()||s.cb||s.raid)return;
  if(fuL('gallery')>=1&&!s.raidWarn&&s.threat>=85){s.raidWarn=1;say('Великий далекогляд: на обрії густішає туман. Набіг ось-ось — готуйся.','fight')}
  if((s.threat||0)<100||(s.dlg||[]).length)return;s.raid=1;
  s.raidWarn=0;dlg({k:'fight',title:'Набіг Мли',img:{t:'spr',id:'wraith'},body:`<p>Туман густішає й підповзає до маяка. У ньому рухаються тіні.</p>${fuL('gallery')>=1?`<p class="m">У далекогляд видно: ${raidFoes().map(t=>EN[t].n.toLowerCase()).join(', ')}.</p>`:''}<p class="m">${s.lure?'Ти сам покликав Млу: нападників більше, але й здобич подвійна. ':''}Частина нападників полізе до складу й будівель: одні ламають, інші крадуть припаси й тягнуть до води. Захищай подвір’я.</p>`,gains:[`Перемога: +${20*s.h.lvl} досвіду, ${R('coin',5*s.h.lvl)}, ${R('scrap',3*s.h.lvl)}${s.lure?' — удвічі більше':''}`,'Сховатися: Мла забере частину припасів і пошкодить одну будівлю'],btns:[['До бою','raidGo'],['Сховатися в маяку','raidHide']]})}
function raidFoes(){if(!s.f.siege1)return['gull','crab','gull'];const L=s.h.lvl;const b0=L<5?['gull','gull','crab']:L<8?['wraith','drowned','hound','wolf']:L<12?['wraith','drowned','scout','brute','wolf']:['witch','icedrowned','drowned','brute','smuggler','harpooner'];const b=fac('silent')<=-40&&L>=5&&!b0.includes('smuggler')?[...b0,'smuggler']:b0;return s.lure?[...b,b[1],b[0]]:b}
const DMGB=['pot','boom','smoke','traps','kiln','render','forge','coalpit','glass','steel','apoth','garden','sandpit'];
function dmgRandom(){const L=DMGB.filter(b=>s.b[b]&&!(s.dmgB||{})[b]);if(!L.length)return'';const b=L[Math.floor(Math.random()*L.length)];s.dmgB=s.dmgB||{};s.dmgB[b]=1;return BD.find(x=>x.id===b).n}
function raidEnd(outcome='won'){s.raid=0;s.threat=0;s.lure=0;s.raidWarn=0;if(!s.f.siege1){s.f.siege1=1;
  // Перша облога веде до сигналу навіть після поразки, але літопис не називає її перемогою.
  const escaped=outcome==='lost'?'Ти програв бій, але маяк уцілів.':
    outcome==='fled'?'Ти відступив до маяка, поки нападники нишпорили у дворі. Вогонь не згас.':
    outcome==='hid'?'Ти перечекав напад за дверима маяка. Коли туман відступив, вогонь іще горів.':'';
  if(escaped)mom('raid','Перша облога: маяк уцілів',escaped,{t:'scene',id:'shore'});
  dlg({k:'story',title:'Мла відступила',img:{t:'yard'},body:`<p>Туман відкочується до води, лишаючи на камінні мокрі сліди.</p>${escaped?`<p>${escaped}</p>`:''}<p>Ти знаєш: він повернеться, і щоразу густіший.</p><p class="hand">Тепер варто подумати, як берегти маяк.${ih('Угорі з’явилася шкала Мли. Коли вона дійде до 100, почнеться набіг. Перемоги над ворогами в шхерах відганяють Млу: що сильніші вороги, то далі, а сюжетні бої — удвічі. Жаровні й інші укріплення у «Вогнищі» сповільнюють її.')}</p>`,gains:['Відкрилося: «Оборона маяка» у вкладці «Вогнище»']})}}
function raidResolve(go){const L=s.h.lvl;if(!go){for(const k of['wood','fish','prov'])s.r[k]*=0.85;const b=dmgRandom();raidEnd('hid');say(`Ти зачиняєшся в маяку. Мла понишпорила по двору й відступила${b?`, але зламала: ${b}`:''}.`,'world');return}
  const SP=[[10,1],[11,4],[10,7],[12,2],[12,6],[13,4],[13,1],[13,7]];const foes=raidFoes();
  const e=foes.map((t,ix)=>{const[x,y]=SP[ix%SP.length];const fast=['gull','hound','wolf','scout','rat','smuggler'].includes(t);return[t,x,y,ix===0||(ix===3&&L>=8)?(fast?'thief':'wreck'):ix===1&&L>=5?(fast?'thief':'wreck'):undefined]});
  const blds=DMGB.filter(b=>s.b[b]&&!(s.dmgB||{})[b]).sort(()=>Math.random()-.5).slice(0,2);
  e.push(['stock',1,2,undefined,{nm:'Склад припасів'}]);blds.forEach((b,ix)=>e.push(['bld',ix?2:1,ix?6:5,undefined,{bid:b,nm:BD.find(x=>x.id===b).n}]));
  const nm=Math.min(freeW(),defL('militia')+(defL('militia')&&s.h.ft.leader?1:0));for(let k=0;k<nm;k++)e.push(['militia',3,k?5:3]);if(fac('silent')>=80)e.push(['militia',2,1]);
  const pal=[[6,2],[6,4],[6,6],[7,1],[7,7],[5,3],[5,5]].slice(0,[0,3,5,7][defL('palisade')]+(s.h.ft.engineer&&defL('palisade')?1:0));
  const tr=[[9,3],[9,5],[8,4],[10,2],[10,6],[9,1]].slice(0,2*defL('dtraps'));
  ENC.raid={a:'yardA',h:[3,4],fixed:1,e,mult:1+0.1*Math.max(0,L-4),palis:pal,traps:tr,bell:defL('bell')>0,waves:L>=12?[[4,[['drowned',14,4]]]]:undefined};s.at='';startFight('raid','raid')}

