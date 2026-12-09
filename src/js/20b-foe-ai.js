/* ============ P4.8.5: ПЛАНУВАЛЬНИК, ВИКОНАВЕЦЬ І ПРОГНОЗ ВОРОГІВ НОВОЇ МОДЕЛІ ============
   Модель: на початку ходу героя кожен ворог із профілем оголошує намір (u.int0: дія, клітинка для зони, позиція героя).
   План — законні кроки в межах власних ОД і стелі руху. Той самий чистий планувальник дає прогноз (без RNG і змін стану)
   і виконання наприкінці ходу героя. Звичайна атака може піти за героєм у межах ОД (прогноз позначає це як умовне);
   оголошену зону (пікірування) не переносять. Випадковість — лише в кидках влучання під час виконання. */
Object.assign(FAM,{crabArm:'crab',crabLong:'crab',gullDive:'gull',ratSwift:'silent',ratBig:'silent',drownedNet:'fog'});

const foeMode=u=>EN[u.t].fly?'fly':EN[u.t].swim?'swim':'walk';
// Прохідність — та сама, що в чинному русі ворогів (canStand по полю бою); зайняті клітинки — усі живі юніти й герой.
const foeOkT=(c,mode,x,y)=>canStand(c,x,y,mode);
// Прохід (як у costMap): літуни пролітають над перешкодами в межах поля, але зупиняються лише там, де можна стати.
const foePassT=(c,mode,x,y)=>mode==='fly'?x>=0&&y>=0&&x<GW&&y<GH:canStand(c,x,y,mode);
// Суша 1 ОД, вода 2 пішим (плавцям і літунам — 1); вогонь ворог обходить (+3, як у чинній мапі вартостей).
const foeStepC=(c,mode,x,y)=>(mode==='walk'&&tileAt(c.a,x,y)==='~'?2:1)+(c.fire&&c.fire.some(f=>f.x===x&&f.y===y)?3:0);
const pkey=(x,y)=>x+','+y;
// Віртуальний стан для прогнозу: позиції всіх живих (після запланованих кроків попередніх), герой.
function foeV(c){const pos=new Map();for(const v of c.u)if(v.hp>0&&!v.gone)pos.set(v,[v.x,v.y]);return{pos,hx:c.hx,hy:c.hy}}
const vOcc=(V,self,x,y)=>{if(x===V.hx&&y===V.hy)return true;for(const[v,p]of V.pos)if(v!==self&&p[0]===x&&p[1]===y)return true;return false};
const foeStuck=u=>u.pin>0||u.snare>0;

/* Досяжність: Дейкстра за (клітинка, кількість кроків) — і ОД, і стеля клітинок. Повертає Map key→{x,y,cost,steps,path}. */
function foeReach(c,u,V,from,ap,maxSteps){
  const mode=foeMode(u),res=new Map(),best=new Map();
  const start={x:from[0],y:from[1],cost:0,steps:0,path:[[from[0],from[1]]]};res.set(pkey(from[0],from[1]),start);
  if(foeStuck(u))return res;
  const q=[start];best.set(pkey(from[0],from[1])+':0',0);
  while(q.length){q.sort((a,b)=>a.cost-b.cost||a.steps-b.steps);const n=q.shift();if(n.steps>=maxSteps)continue;
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const x=n.x+dx,y=n.y+dy;
      if(!foePassT(c,mode,x,y)||vOcc(V,u,x,y))continue;
      if(dx&&dy&&mode!=='fly'&&(!foeOkT(c,mode,n.x+dx,n.y)||!foeOkT(c,mode,n.x,n.y+dy)))continue;
      const cost=n.cost+foeStepC(c,mode,x,y),steps=n.steps+1;if(cost>ap)continue;
      const bk=pkey(x,y)+':'+steps;if(best.has(bk)&&best.get(bk)<=cost)continue;best.set(bk,cost);
      const m={x,y,cost,steps,path:[...n.path,[x,y]]};const k=pkey(x,y),o=res.get(k);
      if(foeOkT(c,mode,x,y)&&(!o||cost<o.cost||cost===o.cost&&steps<o.steps))res.set(k,m);q.push(m)}}
  return res}
const cellsOf=R=>[...R.values()].sort((a,b)=>a.y-b.y||a.x-b.x);

// Вихід із поля: клітинки входу (E), прохідний край поля; крабам і утопленим — ще й вода.
const foeExit=(c,u,x,y)=>foeOkT(c,foeMode(u),x,y)&&(tileAt(c.a,x,y)==='E'||x===0||y===0||x===GW-1||y===GH-1||(foeMode(u)==='walk'&&/crab|drown/i.test(u.t)&&tileAt(c.a,x,y)==='~'));
// Відстань до найближчого виходу по прохідних клітинках (без урахування юнітів) — щоб утеча вела до виходу за кілька ходів.
function foeExitMap(c,u){const mode=foeMode(u),D=[],q=[];for(let y=0;y<GH;y++){D.push(Array(GW).fill(Infinity));for(let x=0;x<GW;x++)if(foeExit(c,u,x,y)){D[y][x]=0;q.push([x,y])}}
  while(q.length){const[x,y]=q.shift();for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const nx=x+dx,ny=y+dy;if((!dx&&!dy)||!foeOkT(c,mode,nx,ny)||D[ny][nx]<=D[y][x]+1)continue;D[ny][nx]=D[y][x]+1;q.push([nx,ny])}}
  return D}

const RALLY={k:'rally',n:'Підбадьорює своїх',cost:1,cd:2,atk:0};
const foeAct=(u,a)=>{const P=foeP(u);if(a==='a')return P.a;if(a==='rally'&&u.trait==='leader'&&!P.sp?.rally)return RALLY;return P.sp?.[a]};
const cdReady=(u,a)=>(u.step||0)>=((u.cdAt||{})[a]||0);
const inRangeOf=(c,act,x,y,tx,ty)=>{const r=act.rng||1,d=dist(x,y,tx,ty);return d<=1||(d<=r&&los(c,x,y,tx,ty))};
// Бонус зграї: +1 за кожного іншого пацюка поруч із героєм, до межі профілю (замінює чинний pack, не разом).
const foePackV=(c,u,V,x,y)=>{const P=foeP(u);if(!P.pack)return 0;let n=0;for(const[v,p]of V.pos)if(v!==u&&v.ai&&foeP(v)?.pack&&dist(p[0],p[1],V.hx,V.hy)<=1)n++;return dist(x,y,V.hx,V.hy)<=1?Math.min(P.pack,n):0};
const foeHuman=u=>!!HUMAN[u.t];
// Адаптер (ai 2) переходить на планувальник лише у страху, паніці й пошуку схованого героя; повна модель (ai 1) — завжди.
// Схований герой: і адаптер шукає його там, де бачив востаннє (без «магічного знання» позиції).
const foeOverride=u=>u.ai===2&&(['fear','panic'].includes(morState(u))||!!(s.cb&&s.cb.hidden));
const foePlanned=u=>u.ai===1||foeOverride(u);

/* Намір на початку ходу героя: ситуація → мета. Детерміновано. */
function foeChoose(c,u,V){const P=foeP(u),ap=foeAP(u),mob=foeMob(u),st=morState(u),hx=V.hx,hy=V.hy,pos=V.pos.get(u)||[u.x,u.y];
  const base={hx,hy};if(u.stun)return{...base,a:'stun'};
  if(c.hidden)return{...base,a:'search',sx:(c.seen||pos)[0],sy:(c.seen||pos)[1]};
  if(st==='panic')return{...base,a:'flee'};
  if(st==='fear'||(P.pack&&u.hp<u.max*.25&&u.trait!=='fury'))return{...base,a:'retreat'};
  const R=foeReach(c,u,V,pos,ap,mob);
  const nAtk=(a,R0,apLeft)=>{const act=foeAct(u,a);let best=0;for(const n of cellsOf(R0)){if(n.cost+act.cost>apLeft||!inRangeOf(c,act,n.x,n.y,hx,hy))continue;
    best=Math.max(best,Math.min(u.atkCap||P.atk,1+Math.floor((apLeft-n.cost-act.cost)/P.a.cost)))}return best};
  const can=a=>{const act=foeAct(u,a);if(!act||!cdReady(u,a))return false;return cellsOf(R).some(n=>n.cost+act.cost<=ap&&inRangeOf(c,act,n.x,n.y,hx,hy))};
  const adj=dist(pos[0],pos[1],hx,hy)<=1;
  if(u.t==='crab'&&cdReady(u,'shell')&&u.hp<=u.max*.5&&adj)return{...base,a:'shell'};
  if(u.t==='crabArm'&&can('clamp'))return{...base,a:'clamp'};
  if(u.t==='crabLong'&&!gripU(c)&&can('grab'))return{...base,a:'grab'};
  if(u.t==='gullDive'&&cdReady(u,'dive')&&cellsOf(R).some(n=>n.cost+4<=ap&&dist(n.x,n.y,hx,hy)<=1&&!(n.x===hx&&n.y===hy)))return{...base,a:'dive',tx:hx,ty:hy};
  if(foeAct(u,'rally')&&cdReady(u,'rally')&&foeSide(c,u).some(v=>['unsure','fear'].includes(morState(v))))return{...base,a:'rally'};
  if(u.t==='ratBig'&&can('maul'))return{...base,a:'maul'};
  // Ривок — коли дає більше атак, ніж звичайний підхід (2 ОД за до 3 клітинок замість 1 ОД за кожну).
  if(u.t==='ratSwift'&&cdReady(u,'dash')){const D=foeDashCells(c,u,V,pos).filter(n=>inRangeOf(c,P.a,n.x,n.y,hx,hy));
    const nd=D.length?Math.min(u.atkCap||P.atk,Math.floor((ap-2)/P.a.cost)):0;if(nd>nAtk('a',R,ap))return{...base,a:'dash'}}
  if(u.t==='drowned'&&cdReady(u,'throat')&&adj)return{...base,a:'throat'};
  if(u.t==='drowned'&&can('wrap'))return{...base,a:'wrap'};
  if(u.t==='drownedNet'&&!c.heroNet&&can('net'))return{...base,a:'net'};
  return{...base,a:'a'}}
// Ривок: 2 ОД — до 3 клітинок законним маршрутом (вода рахується за 2 з цих 3), у межах стелі руху виду.
function foeDashCells(c,u,V,pos){const D=foeP(u).sp.dash;return cellsOf(foeReach(c,u,V,pos,D.steps,Math.min(D.steps,foeMob(u)))).filter(n=>n.steps>0)}

/* План з наміру: кроки mv/atk/focus/flee/yield/shell/rally/guard у межах ОД. Чиста функція. */
function foePlan(c,u,V,I){const P=foeP(u),steps=[],hx=V.hx,hy=V.hy;let ap=foeAP(u),mob=foeMob(u),pos=(V.pos.get(u)||[u.x,u.y]).slice(),atks=0,fb='';
  const out=()=>({steps,I,end:pos,fb});
  if(!I||I.a==='stun')return out();
  const go=n=>{if(n.x!==pos[0]||n.y!==pos[1]){steps.push({t:'mv',x:n.x,y:n.y,path:n.path,cost:n.cost});ap-=n.cost;mob-=n.steps;pos=[n.x,n.y]}};
  const reach=()=>foeReach(c,u,V,pos,ap,mob);
  if(I.a==='search'){const R=reach();const n=cellsOf(R).reduce((b,n)=>!b||dist(n.x,n.y,I.sx,I.sy)<dist(b.x,b.y,I.sx,I.sy)||dist(n.x,n.y,I.sx,I.sy)===dist(b.x,b.y,I.sx,I.sy)&&n.cost<b.cost?n:b,null);if(n)go(n);return out()}
  // Утеча (паніка) і відступ (страх) ведуть до законного виходу за кілька ходів; у глухому куті люди здаються.
  if(I.a==='flee'||I.a==='retreat'){const R=reach(),EX=foeExitMap(c,u),d0=dist(pos[0],pos[1],hx,hy);
    const ex=cellsOf(R).filter(n=>EX[n.y][n.x]===0&&(I.a==='flee'||dist(n.x,n.y,hx,hy)>=Math.min(d0,2))).sort((a,b)=>a.cost-b.cost)[0];
    if(ex){go(ex);steps.push({t:'flee'});return out()}
    const ok=n=>EX[n.y][n.x]<Infinity&&(I.a==='flee'||dist(n.x,n.y,hx,hy)>=Math.min(d0,2));
    const b=cellsOf(R).filter(ok).sort((a,b)=>EX[a.y][a.x]-EX[b.y][b.x]||a.cost-b.cost)[0];
    const cur=EX[pos[1]][pos[0]];
    if(b&&EX[b.y][b.x]<cur)go(b);
    else if(foeHuman(u)&&I.a==='flee'){steps.push({t:'yield'});return out()}
    else if(d0<=1&&ap>=P.a.cost)steps.push({t:'atk',a:'a',tx:hx,ty:hy,cornered:1});
    return out()}
  if(I.a==='shell'){if(dist(pos[0],pos[1],hx,hy)<=1&&ap>=P.a.cost+P.sp.shell.cost){steps.push({t:'atk',a:'a',tx:hx,ty:hy});ap-=P.a.cost;atks++}
    steps.push({t:'shell'});ap-=P.sp.shell.cost;return out()}
  if(I.a==='rally'){steps.push({t:'rally'});ap-=1}
  const POWER=['clamp','throat'];
  let main=['clamp','grab','maul','wrap','throat','net','dive'].includes(I.a)?I.a:'a';
  if(I.a==='dash'){const cells=foeDashCells(c,u,V,pos).filter(n=>inRangeOf(c,P.a,n.x,n.y,hx,hy));
    const n=cells.sort((a,b)=>a.steps-b.steps||a.y-b.y||a.x-b.x)[0];
    if(n&&ap>=2){steps.push({t:'mv',x:n.x,y:n.y,path:n.path,cost:2,dash:1});ap-=2;mob-=n.steps;pos=[n.x,n.y]}else fb='dash'}
  // Атака: найдешевша клітинка, з якої дія досягає цілі. Зграя (інтелект 2) тримається своїх.
  const tryAtk=(a,tx,ty)=>{const act=foeAct(u,a);if(!act||ap<act.cost||a!=='a'&&!cdReady(u,a))return false;
    if(a==='dive'){const R=reach();const n=cellsOf(R).filter(n=>n.cost+act.cost<=ap&&dist(n.x,n.y,tx,ty)<=1&&!(n.x===tx&&n.y===ty)).sort((a,b)=>a.cost-b.cost)[0];
      if(!n)return false;go(n);steps.push({t:'atk',a,tx,ty});ap-=act.cost;atks++;return true}
    const R=reach();let best=null,bs=1e9;
    for(const n of cellsOf(R)){if(n.cost+act.cost>ap||!inRangeOf(c,act,n.x,n.y,tx,ty))continue;
      let sc=n.cost*10;if(P.pack){let al=0;for(const[v,p]of V.pos)if(v!==u&&v.ai&&dist(p[0],p[1],n.x,n.y)<=1)al++;sc-=al*3}
      if(u.trait==='wary'||P.roles.includes('контролер')&&(act.rng||1)>1)sc-=dist(n.x,n.y,tx,ty)*4;
      if(sc<bs){bs=sc;best=n}}
    if(!best)return false;go(best);steps.push({t:'atk',a,tx,ty});ap-=act.cost;atks++;return true};
  const st=morState(u),holdBack=st==='unsure'&&P.int>=2&&dist(pos[0],pos[1],hx,hy)>1&&![...V.pos.keys()].some(v=>v!==u&&v.ai&&dist(V.pos.get(v)[0],V.pos.get(v)[1],hx,hy)<=2);
  let did=holdBack?false:tryAtk(main,I.a==='dive'?I.tx:hx,I.a==='dive'?I.ty:hy);
  // Потужну атаку не підміняємо звичайною: ворог підходить і тримає її; інші дії — явна заміна в прогнозі.
  if(!did&&main!=='a'){fb=main;if(!POWER.includes(main)&&main!=='dive'&&!holdBack)did=tryAtk('a',hx,hy)}
  while(did&&atks<(u.atkCap||P.atk)&&ap>=P.a.cost&&inRangeOf(c,P.a,pos[0],pos[1],hx,hy)){steps.push({t:'atk',a:'a',tx:hx,ty:hy});ap-=P.a.cost;atks++}
  // Герой недосяжний — б'є союзника героя (ополченця, вовка), якщо той досяжний (як чинна гілка «удар по союзнику»).
  if(!did&&!holdBack&&!POWER.includes(main)){const al=c.u.filter(v=>v.hp>0&&EN[v.t].ally&&V.pos.has(v)).sort((a,b)=>dist(pos[0],pos[1],a.x,a.y)-dist(pos[0],pos[1],b.x,b.y))[0];
    if(al){const R=reach(),n=cellsOf(R).filter(n=>n.cost+P.a.cost<=ap&&dist(n.x,n.y,al.x,al.y)<=1).sort((a,b)=>a.cost-b.cost)[0];
      if(n){go(n);steps.push({t:'atk',a:'a',ally:c.u.indexOf(al),tx:al.x,ty:al.y});ap-=P.a.cost;atks++;return out()}}}
  if(!did){const R=reach();const keep=holdBack?2:1;
    const sc=n=>Math.max(keep,dist(n.x,n.y,hx,hy))+(holdBack&&dist(n.x,n.y,hx,hy)<2?9:0);
    const n=cellsOf(R).reduce((b,n)=>!b||sc(n)<sc(b)||sc(n)===sc(b)&&n.cost<b.cost?n:b,null);
    if(n)go(n);if(ap>=1&&(u.focus||0)<focusMax(u)){steps.push({t:'focus'});ap-=1}}
  // Наліт: після удару чайка відлітає на залишок ОД і руху (не в піднесенні й не люта).
  else if(P.hitRun&&st!=='up'&&u.trait!=='fury'&&ap>0&&mob>0){const R=reach();const b=cellsOf(R).reduce((b,n)=>{const d=dist(n.x,n.y,hx,hy),bd=b?dist(b.x,b.y,hx,hy):-1;return!b||d>bd||d===bd&&n.cost<b.cost?n:b},null);if(b&&dist(b.x,b.y,hx,hy)>dist(pos[0],pos[1],hx,hy))go(b)}
  if(u.trait==='wary'&&ap>=2){const v=Math.floor(ap/2);steps.push({t:'guard',v});ap-=v*2}
  return out()}

// Намір перераховується, якщо стан змінився після оголошення (герой сховався чи знайдений, ворога зачеплено контролем).
const foeI=(c,u,V)=>u.intDirty||!u.int0||!!c.hidden!==(u.int0.a==='search')||u.stun&&u.int0.a!=='stun'?foeChoose(c,u,V):u.int0;
/* Прогноз: послідовна симуляція всіх ворогів нової моделі в порядку ходів. Нічого не змінює й не кидає кістки. */
function foeSimAll(c){const V=foeV(c),out=new Map();
  for(const u of c.u){if(u.hp<=0||u.gone||!u.ai||!foePlanned(u))continue;
    const I=foeI(c,u,V),pl=foePlan(c,u,V,I);
    const cond=!!u.int0&&(u.int0.hx!==V.hx||u.int0.hy!==V.hy)&&pl.steps.some(x=>x.t==='mv'),hits=[],ctl=[];
    let f=focusValue(u),pos=(V.pos.get(u)||[u.x,u.y]).slice();
    const spendF=()=>{const sp=focusOpen()?enemyFocusSpendV(u,f):0;f-=sp;return sp};
    for(const st of pl.steps){if(st.t==='mv'){pos=[st.x,st.y];continue}if(st.t!=='atk'||st.ally!=null)continue;
      const act=foeAct(u,st.a);if(!act)continue;
      if(st.a==='dive'){if(V.hx===st.tx&&V.hy===st.ty)hits.push({v:foeDamage(c,u,act.dmg,false,false),sure:true,dodge:false,k:'dive'});continue}
      const sp=spendF();
      if(st.a==='net'){ctl.push('net');hits.push({v:0,sure:false,dodge:true,k:'net'});continue}
      const base=act.dmg+(st.a==='a'?foePackV(c,u,V,pos[0],pos[1]):0);
      hits.push({v:foeDamage(c,u,base,false,true),sure:guaranteedFocus(sp)&&!cond,dodge:true,k:st.a})}
    V.pos.set(u,pos);out.set(u,{plan:pl,hits,cond,ctl})}
  return out}
let foeSimKey='',foeSimMemo=null;
// Ключ кешу — усе, від чого залежить план; прогноз не залежить від порядку рендеру.
function foeSim(c){const k=JSON.stringify([c.a,c.hx,c.hy,c.round,c.hidden?1:0,c.seen,c.heroNet,c.grip,c.smoke,c.fire,c.guard,c.cover,s.eq,s.hand,
    c.u.map(v=>[v.t,v.x,v.y,v.hp,v.max,v.focus,v.stun,v.pin,v.snare,v.mor,v.step,v.gone?1:0,v.ai,v.cdAt,v.int0,v.intDirty,v.trait,v.shellOn,v.openT,v.guardA,v.evaDn,v.weak,v.atkCap])]);
  if(k!==foeSimKey||!foeSimMemo){foeSimKey=k;foeSimMemo=foeSimAll(c)}return foeSimMemo}

/* Наміри — на початку ходу героя (і на старті бою). Зберігаються в s.cb: reload і ререндер їх не перекидають. */
function foePlanAll(c){const V=foeV(c);if(!c.hidden)c.seen=[c.hx,c.hy];
  for(const u of c.u){if(u.hp<=0||u.gone||!u.ai)continue;const P=foeP(u);
    if(u.ai===1&&P.pack&&!u.alone&&!foeSide(c,u).some(v=>foeP(v)?.pack)&&c.u.filter(v=>v.ai===1&&foeP(v)?.pack).length>1){u.alone=1;morAdd(u,-10,'лишився без зграї')}
    u.ap=foeAP(u);u.intDirty=0;if(!foePlanned(u)){u.int0=null;continue}
    u.int0=foeChoose(c,u,V);const pl=foePlan(c,u,V,u.int0);if(pl.end)V.pos.set(u,pl.end)}
  foeSimMemo=null;foeNotes(c)}

/* Виконання власного ходу ворога за планом — покроково, з перевіркою кожного кроку тим самим валідатором. */
function foeTurn(c,u){const P=foeP(u);
  u.evaDn=0;u.openT=0;u.shellOn=0;u.guardA=0;u.ap=foeAP(u);
  const V=foeV(c),I=foeI(c,u,V),pl=foePlan(c,u,V,I);u.int0=null;u.intDirty=0;
  const used=new Set(),mode=foeMode(u);c.exec=c.exec||{};const ex=c.exec[c.u.indexOf(u)]={mv:[],atk:0};
  const stop=why=>{if(why)cbLog(`${E(foeName(u))} ${why}.`)};
  for(const st of pl.steps){if(u.hp<=0||u.gone||s.h.hp<=0||!s.cb)return;
    if(st.t==='mv'){if(st.dash)cbLog(`${E(foeName(u))}: ривок.`);
      // Крок за кроком: пастка, приголомшення чи притиск на проміжній клітинці зупиняють решту плану.
      for(const[x,y]of st.path.slice(1)){if(!foePassT(c,mode,x,y)||unitAt(c,x,y)||x===c.hx&&y===c.hy){stop('зупиняється: шлях перекрито');return}
        const sc=st.dash?0:foeStepC(c,mode,x,y);fxWalk(c,u,x,y,mode);u.x=x;u.y=y;u.ap-=sc;ex.mv.push([x,y]);if(foeOkT(c,mode,x,y))trapCheck(u);
        if(u.hp<=0)return;if(u.stun||foeStuck(u)){stop('застрягає й кидає задум');return}}
      if(st.dash){u.ap-=2;used.add('dash')}continue}
    if(st.t==='focus'){u.ap-=1;foeConcentrate(u,`${E(foeName(u))} вичікує.`);continue}
    if(st.t==='flee'){foeFlee(c,u);return}
    if(st.t==='yield'){foeYield(c,u);return}
    if(st.t==='shell'){u.ap-=P.sp.shell.cost;u.shellOn=1;used.add('shell');cbLog(`${E(foeName(u))} ховається в панцир.`);continue}
    if(st.t==='rally'){u.ap-=1;used.add('rally');cbLog(`${E(foeName(u))} підбадьорює своїх.`);for(const v of foeSide(c,u))morAdd(v,10,'ватажок підбадьорює');continue}
    if(st.t==='guard'){u.guardA=st.v;u.ap-=st.v*2;cbLog(`${E(foeName(u))} прикривається.`);continue}
    if(st.t==='atk'){const act=foeAct(u,st.a);
      // Валідатор перед дією: ОД, перезарядка, ціль у досяжності й на лінії видимості з поточної клітинки.
      const tx=st.ally!=null?c.u[st.ally]?.x:st.a==='dive'?st.tx:c.hx,ty=st.ally!=null?c.u[st.ally]?.y:st.a==='dive'?st.ty:c.hy;
      const okR=st.a==='dive'?dist(u.x,u.y,tx,ty)<=1:inRangeOf(c,act,u.x,u.y,tx,ty);
      if(!act||u.ap<act.cost||(st.a!=='a'&&!cdReady(u,st.a))||!okR){stop('не дістає');continue}
      u.ap-=act.cost;if(st.a!=='a')used.add(st.a);ex.atk++;foeDo(c,u,st,act);if(st.cornered)cbLog(`${E(foeName(u))} загнаний у кут і відбивається.`)}}
  u.ap=Math.max(0,u.ap);
  for(const a of used){const act=foeAct(u,a);if(act&&act.cd)u.cdAt=Object.assign(u.cdAt||{},{[a]:(u.step||0)+act.cd+1})}
  if(I&&I.a==='search'&&c.hidden&&dist(u.x,u.y,c.hx,c.hy)<=1&&Math.random()<Math.max(0.15,0.6-0.06*st('stealth'))){c.hidden=0;cbLog(`${E(foeName(u))} помічає тебе!`)}
  else if(I&&I.a==='search')cbLog(`${E(foeName(u))} шукає тебе.`)}
function foeDo(c,u,st,act){const nm=act.n,V=foeV(c);
  if(st.ally!=null){const al=c.u[st.ally];if(!al||al.hp<=0)return;fxP({t:'bump',x0:u.x,y0:u.y,x1:al.x,y1:al.y},110);
    const d=Math.max(1,Math.round(act.dmg*(c.mult||1)*DIFF_DMG)-1);al.hp-=d;fxP({t:'txt',x:al.x,y:al.y,v:'−'+d,k:'hurt'},130);
    cbLog(`${E(foeName(u))} б’є: ${E(EN[al.t].n.toLowerCase())} −${d}.`);if(al.hp<=0)kill(al);return}
  // Зона: без кидка влучання й без ухилення (треба покинути зону); броня, стійка й щит — як для будь-якого удару.
  if(st.a==='dive'){fxP({t:'boom',x:st.tx,y:st.ty,r:0},150);u.evaDn=1;
    if(c.hx===st.tx&&c.hy===st.ty){const {hurtHero}=foeKit(c,u,'dive',nm);const x=hurtHero(act.dmg,false,false);cbLog(`${E(foeName(u))}: пікірування, −${x} здоров’я.`)}
    else cbLog(`${E(foeName(u))} пікірує в порожнє місце.`);return}
  if(st.a==='net'){const ch=clamp(70-naturalDodge()-eqv('dodge')-cover(c,c.hx,c.hy,u.x,u.y),5,95),spend=enemyFocusSpend(u);fxP({t:'shot',x0:u.x,y0:u.y,x1:c.hx,y1:c.hy},150);
    if(!attackRoll(u,focusChance(ch,spend,95),spend)||dodgeHit(c,false)){cbLog(`${E(foeName(u))}: сітка пролітає мимо.`);return}
    c.heroNet=1;cbLog(`${E(foeName(u))}: сітка обплутує тебе — наступного ходу не зрушиш з місця.`);return}
  const kit=foeKit(c,u,'hit',nm);
  const base=act.dmg+(st.a==='a'?foePackV(c,u,V,u.x,u.y):0);
  if(st.a==='a'&&base>act.dmg)cbLog(`${E(foeName(u))} сміливішає поруч зі своїми.`);
  kit.strike(base,false);const r=kit.res();
  if(st.a==='clamp'){u.openT=1;cbLog(`${E(foeName(u))} розкрився після затиску: панцир на мить не захищає.`)}
  // Стан від удару — лише коли удар справді дійшов: не промах, не ухилення, не перехоплення вовком і не повне поглинання.
  if(!r.landed)return;
  if(st.a==='grab'&&!gripU(c)){c.grip=c.u.indexOf(u);cbLog(`${E(foeName(u))} вхопив тебе клешнею: не відійдеш, доки не вдариш його.`)}
  if(st.a==='maul')focusAdd(c,-5);
  if(st.a==='wrap'){c.wrap=1;cbLog(`${E(foeName(u))} обвиває тебе: наступного ходу −${trainedFour('con')?1:2} ОД.`)}}

/* Втеча й здача: не вбивство — без kills, без матеріалів із тіла; досвід 50% (з тими самими коефіцієнтами). */
function foeXP(c,u){const T=EN[u.t];return Math.round(T.xp*((c&&c.mult)||1)*(u.el?1.6:u.trait?1.5:1)*((c&&ENC[c.enc]&&ENC[c.enc].xpm)||1))}
function foeGone(c,u,msg){u.gone=1;u.fled=1;u.hp=0;fxP({t:'die',x:u.x,y:u.y,spr:u.t},0);const g=Math.round(foeXP(c,u)*.5);foeXPGive(c,g);
  cbLog(`${E(foeName(u))} ${msg}.${g?(c.defer?` +${g} досвіду після перемоги.`:` +${g} досвіду.`):''}`);c.fled=(c.fled||0)+1}
const foeFlee=(c,u)=>foeGone(c,u,'тікає з поля бою');
const foeYield=(c,u)=>foeGone(c,u,'кидає зброю й здається');
// Досвід у боях територій і одноразових сцен — після перемоги (захист від фарму поразками); інакше одразу.
function foeXPGive(c,g){if(!g)return;if(c&&c.defer)c.pXP=(c.pXP||0)+g;else xp(g)}

/* Підготовка юніта на старті бою: нова модель лише для видів із профілем, не в першому сюжетному крабі й не у вправах,
   не для ролей облоги й союзників. Еліта — з енкаунтера (u.trait), її ефекти застосовуються тут. */
// Нова модель — у боях етапу I: сюжетні сутички берега й «Мартина», облога етапу I, бойові території (T:) й одноразові
// сцени (O:). Бої локацій II+ (L:), пізніші облоги й села лишаються на чинному виконавці: інакше ті самі краби/пацюки
// там різко посилилися б (перевірено playthrough: трюм «Чайки» на рівні 3). Їх перегляд — на своїх етапах.
const foeAIWin=win=>!!win&&win!=='crab1'&&win!=='drill'&&(/^[TO]:/.test(win)||stageNo()===1&&(/^S:/.test(win)||win===MARTIN_RATS_WIN||win==='raid'));
// Адаптер наступних етапів (ai 2): звичайні вороги поза контекстами повної моделі отримують профіль (ОД = рух + 3, мораль,
// інтелект, категорія контролю, резерв фокусу); дії лишаються на чинному виконавці, а страх і паніка — на планувальнику.
const foeAdaptOk=(v,win)=>{const T=EN[v.t];return!!win&&win!=='crab1'&&win!=='drill'&&!v.role&&!T.boss&&!T.ally&&!T.obj&&!T.struct&&!T.drill&&!T.fixed&&v.t!==SHELL_WIN};
function foeInit(v,win){const T=EN[v.t];if(v.role||T.ally||T.obj)return;
  if(!FOE[v.t]||!foeAIWin(win)){if(!foeAdaptOk(v,win))return;const P=foeAuto(v.t);v.ai=2;v.mor=P.mor;v.cdAt={};return}
  const P=FOE[v.t];v.ai=1;v.mor=P.mor??null;
  // Рішення 3 (7529146142): сюжетні пацюки в трюмі «Мартина» — тимчасово 1 атака за хід (симуляції: 4/20 з веслом).
  if(win===MARTIN_RATS_WIN)v.atkCap=1;v.focusMax=P.focus+(v.trait==='vet'?5:0);if(v.trait==='vet')v.focus=5;
  if(v.trait==='hard')v.hp=v.max=Math.round(v.max*1.4);v.cdAt={}}
function foeAllyDown(c,u){const L=foeLeader(u);for(const v of foeSide(c,u))morAdd(v,L?-25:-10,L?'упав ватажок':'поруч упав свій')}
// Сумісність із чинним інтерфейсом: кортеж [вид, шкода, назва, дальність] головної дії наміру.
function foeIntentTuple(u){if(u.shellOn)return['shell',0,'Ховається в панцир'];const I=u.int0;if(!I||I.a==='stun')return['idle',0,'Оговтується'];
  if(I.a==='flee')return['idle',0,'Тікає'];if(I.a==='retreat')return['idle',0,'Відступає'];if(I.a==='shell')return['idle',0,'Ховатиметься в панцир'];
  if(I.a==='rally')return['idle',0,'Скликає зграю'];if(I.a==='dash')return['hit',foeP(u).a.dmg,'Ривок і укус'];
  const act=foeAct(u,I.a);if(!act)return['idle',0,'Чекає'];if(I.a==='net')return['aim',0,act.n,act.rng];return['hit',act.dmg,act.n,act.rng||1]}

/* ---- інтерфейс: ОД, план, мораль (лише піктограма й слова), еліта ---- */
const foeUIOpen=k=>!!(s.tutSeen||{})[k];
const foeMorOn=()=>foeUIOpen('foeMorale');
function foeMorIcon(u,big){if(!u.ai||!foeMorOn())return'';const st=morState(u);
  return`<i class="mor mor-${st}${big?" big":""}"${big?" tabindex=\"0\"":""} role="img" aria-label="${MOR_N[st]}: ${MOR_D[st]}" ${TA(`<b>${MOR_N[st]}</b><br>${MOR_D[st]}`)}><img src="${stiURL('m_'+st)}" alt=""></i>`}
function foeEliteIcon(u,big){if(!u.trait)return'';const T=TRAIT[u.trait];return`<i class="eli"${big?' tabindex="0"':''} role="img" aria-label="Еліта: ${T.n}" ${TA(`<b>${T.n}</b><br>${U(T.d)}.`)}><img src="${stiURL('elite')}" alt=""></i>`}
const foeBadges=u=>u.ai?`<span class="fbad">${foeMorIcon(u)}${foeEliteIcon(u)}</span>`:'';
const ACT_V={a:'вдарить',clamp:'подвійний затиск',grab:'захопить клешнею',maul:'сильний укус',wrap:'обвиття',throat:'схопить за горло',net:'кине сітку',dive:'пікірує в позначену клітинку'};
// Опис плану для гравця: рух, дії (з назвою й шкодою), умовність. Без чисел моралі.
function foePlanTxt(c,u){const r=foeSim(c).get(u);if(!r)return'';const st=r.plan.steps,act=r.plan.I;if(!act)return'';
  if(u.stun)return'оговтується й пропустить дію';
  const mv=st.filter(x=>x.t==='mv'),at=st.filter(x=>x.t==='atk'),P=foeP(u),L=[];
  if(act.a==='flee')return st.some(x=>x.t==='flee')?'тікатиме з поля бою':'відступатиме подалі, шукаючи виходу';
  if(act.a==='retreat')return at.length?'загнаний — відбиватиметься':'відступатиме від тебе';
  if(mv.length&&!at.length)L.push(st.some(x=>x.dash)?'ривком підбіжить':'підійде ближче');
  else if(mv.length)L.push(st.some(x=>x.dash)?'ривком підскочить':'підійде');
  const by={};for(const a of at){const k=a.ally!=null?'ally':a.a;by[k]=(by[k]||0)+1}
  for(const k in by){if(k==='ally'){L.push('вдарить твого союзника');continue}const A=foeAct(u,k);
    L.push(`${k==='a'?A.n.toLowerCase():ACT_V[k]||A.n.toLowerCase()}${by[k]>1?` ×${by[k]}`:''}${A.dmg?`, ${A.dmg} урону`:''}`)}
  // Задум, який цього ходу не вийде: потужну дію ворог тримає (підходить без удару), іншу — явно замінює звичайною.
  if(r.plan.fb&&ACT_V[r.plan.fb])L.push(['clamp','throat'].includes(r.plan.fb)?`тримає ${ACT_V[r.plan.fb]} — ще не дістає`:`${ACT_V[r.plan.fb]} не вийде — замість цього звичайна дія`);
  if(st.some(x=>x.t==='yield'))L.push('здасться');
  if(st.some(x=>x.t==='shell'))L.push('сховається в панцир');
  if(st.some(x=>x.t==='rally'))L.push('підбадьорить зграю');
  if(st.some(x=>x.t==='focus'))L.push('зосередиться');
  if(st.some(x=>x.t==='guard'))L.push('прикриється');
  if(P.hitRun&&at.length&&mv.length>1)L.push('відлетить');
  if(!L.length)return'чекає';
  const tele=act.a==='dive'?' Зону оголошено: вона не переноситься за тобою.':['clamp','throat'].includes(act.a)?' Потужна атака: відійди з досяжності чи перебий.':'';
  return`наприкінці ходу: ${L.join(', ')}${r.cond?' (≈ план змінився слідом за тобою)':''}.${tele}`}
function foeApTxt(u){return u.ai&&foeUIOpen('foeAP')?`ОД ${foeAP(u)}`:''}
// Шлях і зона на полі (svg): пунктир руху, коло на оголошеній клітинці пікірування.
function foePlanSvg(c,VX,VY){let h='';if(!foeUIOpen('foeAP'))return h;for(const[u,r]of foeSim(c)){let x0=u.x,y0=u.y;
  for(const st of r.plan.steps){if(st.t==='mv'){h+=`<line class="fplan" x1="${VX(x0)}" y1="${VY(y0)}" x2="${VX(st.x)}" y2="${VY(st.y)}"/>`;x0=st.x;y0=st.y}
    if(st.t==='atk'&&st.a==='dive')h+=`<circle class="fzone" cx="${VX(st.tx)}" cy="${VY(st.ty)}" r="4.2"/>`}}return h}

/* ---- бестіарій: зустріч → опис; перемога → характерні дії; спостереження (3 перемоги) → поведінка;
   дослідження родини → слабкі сторони. Без чисел моралі. ---- */
const BEST_WEAK={crab:'Весло перевертає краба в панцирі, сокира збиває його зі стійки. Після подвійного затиску панцирний краб на мить розкривається.',
  gull:'Праща б’є птахів удвічі. Чайки атакують наскоком — стань біля каменя, щоб їм було де розвернутися лише з одного боку.',
  silent:'Пацюки сміливі лише зграєю: без своїх і без ватажка швидко ламаються.',
  fog:'Утоплені важкі: не зрушиш і не звалиш, зате збиваєш їм зосередження. Страху не знають — тільки сила й відстань.'};
function bestCard(k){const e=EN[k],P=FOE[k],n=s.kills[k]||0,fam=FAM[k]||k,R=s.rs&&s.rs['a_'+fam];
  const acts=[P.a,...Object.values(P.sp||{})].map(a=>`<span class="habit">${a.n.toLowerCase()}${a.dmg?' '+a.dmg:''}</span>`).join('');
  const beh=P.mor==null?'Безстрашний: мораль на нього не діє.':[P.pack?'Тримається зграї.':'',P.hitRun?'Б’є наскоком і відлітає.':'',P.leader?'Підбадьорює своїх.':'','Лякається, коли гинуть свої чи рани тяжкі; у паніці тікає.'].filter(Boolean).join(' ');
  return`<div class="card"><div class="pcard">${pimg(sprURL(k),64,64,'',e.n)}<div><b class="foe">${e.n}</b><span class="m">${e.d}</span></div></div>
    ${n?`<div class="stats"><span>здоров’я<b>${e.hp}</b></span><span>броня<b>${e.arm}</b></span><span>ухилення<b>${e.eva}%</b></span><span>ОД<b>${P.ap}</b></span></div><div>${acts}</div>`:'<p class="m">Переможи, щоб роздивитися, як він б’ється.</p>'}
    ${n>=3?`<p class="m">Поведінка: ${P.roles.join(', ')}. ${beh}</p>`:n?'<p class="m">Поведінку видно після кількох сутичок.</p>':''}
    ${R?`<p class="m">Слабкі сторони: ${BEST_WEAK[fam]||''}</p>`:''}
    ${k==='drowned'&&s.bstNote?.mla?'<p class="m">Записи з Осередку Мли: утоплені виходять там, де туман стоїть найщільніше, і не відступають.</p>':''}
    <p class="m" style="margin:6px 0 0">Переможено: ${n}</p></div>`}

/* ---- поступове навчання: урок до першого застосування, одна новинка на старті й ще одна з другого ходу ---- */
const FOE_VAR=['crabArm','crabLong','gullDive','ratSwift','ratBig','drownedNet'];
function foeLessonFor(c){const L=c.u.filter(u=>u.ai&&u.hp>0),seen=s.tutSeen||{};if(!L.length)return'';
  const want=[['foeAP',true],['foeFocus',seen.foeAP&&L.some(u=>EN[u.t].fly)],['foeBreak',seen.foeAP&&!!s.f.zinovii],
    ['foeMorale',seen.foeAP&&L.filter(u=>!foeFearless(u)).length>=2],['foeResist',seen.foeAP&&L.some(u=>foeFearless(u)||foeCtl(u)==='heavy')],
    ['foeKinds',seen.foeAP&&L.some(u=>FOE_VAR.includes(u.t)||u.trait)]];
  for(const[k,ok]of want)if(ok&&!seen[k])return k;return''}
/* Поступове пояснення до першого застосування: на старті бою — один повний урок; далі — короткі контекстні нотатки,
   щойно ворог ОГОЛОСИВ дію чи має властивість, що ще не пояснена (кожна — один раз на гру). Без вікон поверх бою. */
const FOE_NOTE={
  reach:'Довгоклешневий краб дістає клешнею за дві клітинки.',
  grab:'Захоплення: якщо краб влучить, не відійдеш від нього, доки його не вдариш.',
  power:'Оголошено потужну атаку: відійди з досяжності, перебий її оглушенням чи збий зосередження, або прикрийся.',
  dive:'Пікірування: позначена клітинка не переміщується за тобою — просто покинь її.',
  net:'Сітка: якщо влучить, наступного ходу не зможеш рухатися.',
  shell:'Краб ховається в панцир: удари по ньому слабшають до його наступного ходу; весло перевертає, сокира збиває.',
  dash:'Ривок: спритний пацюк долає до трьох клітинок за 2 ОД — і ще встигає вкусити.',
  rally:'Ватажок підбадьорює своїх. Якщо він упаде, решта злякається.',
  retreat:'Наляканий ворог не лізе, а шукає вихід; у паніці тікає. Хто втік чи здався — не загинув: матеріалів не буде, досвіду — половина.',
  fearless:'Безстрашний: мораль на нього не діє — він б’ється до кінця.',
  heavy:'Важкий: не зрушиш і не звалиш, зате збиваєш йому зосередження.',
  light:'Легкий: відштовхування відкидає його на клітинку далі.',
  elite:'Зірка біля ворога — еліта. Назва й підказка скажуть, чим він особливий.',
  search:'Ти сховався: вороги не знають, де ти, і шукають там, де бачили востаннє.',
};
function foeNote(c,k){s.tutSeen=s.tutSeen||{};if(s.tutSeen['n:'+k])return;s.tutSeen['n:'+k]=1;(c.notes=c.notes||[]).push(FOE_NOTE[k])}
function foeNotes(c){if(!c)return;const L=c.u.filter(u=>u.ai&&u.hp>0&&!u.gone);if(!L.length)return;s.tutSeen=s.tutSeen||{};
  // Повний урок — на старті бою (до першого ходу ворогів), один.
  if(!c.round&&!c.lessonDone){c.lessonDone=1;const k=foeLessonFor(c);if(k){s.tutSeen[k]=1;c.lesson=k}}
  for(const u of L){const a=u.int0&&u.int0.a;
    if(u.t==='crabLong')foeNote(c,'reach');
    if(a==='grab')foeNote(c,'grab');if(a==='clamp'||a==='throat')foeNote(c,'power');if(a==='dive')foeNote(c,'dive');if(a==='net')foeNote(c,'net');
    if(a==='shell')foeNote(c,'shell');if(a==='dash')foeNote(c,'dash');if(a==='rally'||foeLeader(u))foeNote(c,'rally');if(a==='search')foeNote(c,'search');
    // Мораль: значки з'являються разом із поясненням — щойно хтось вагається, боїться чи тікає (або вже на старті групи).
    if(a==='retreat'||a==='flee'||['unsure','fear','panic'].includes(morState(u))){if(!s.tutSeen.foeMorale){s.tutSeen.foeMorale=1;(c.notes=c.notes||[]).push('Біля ворога тепер видно його дух: піктограма показує піднесення, впевненість, невпевненість, страх чи паніку.')}foeNote(c,'retreat')}
    if(foeFearless(u)&&s.tutSeen.foeAP)foeNote(c,'fearless');
    if(foeCtl(u)==='heavy'||foeCtl(u)==='super')foeNote(c,'heavy');if(foeCtl(u)==='light'&&s.tutSeen.foeAP)foeNote(c,'light');
    if(u.trait)foeNote(c,'elite')}
  foeSimMemo=null}
const foeLessonHTML=c=>(c.lesson&&TUT[c.lesson])||(c.notes&&c.notes.length)?`<div class="cb-lesson" role="note">${c.lesson&&TUT[c.lesson]?`<h3>Нове: ${TUT[c.lesson].n}</h3>${TUT[c.lesson].body}`:'<h3>Нове</h3>'}${(c.notes||[]).map(n=>`<p class="m">${n}</p>`).join('')}<div class="act">${btn('Зрозуміло','c_lesson','')}</div></div>`:'';
