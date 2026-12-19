/* ============ SAVE / LOOP ============ */
let invalidBattleSave=false;
function save(){if(invalidBattleSave)return;s.ts=Date.now();try{localStorage.setItem(KEY,JSON.stringify(s))}catch(e){}}
function load(){try{const raw=localStorage.getItem(KEY);if(!raw)return;const d=JSON.parse(raw),f=fresh();
  for(const k in d){if(f[k]&&typeof f[k]==='object'&&!Array.isArray(f[k])&&d[k]&&typeof d[k]==='object'&&!Array.isArray(d[k]))f[k]=Object.assign(f[k],d[k]);else f[k]=d[k]}
  if(f.cb)try{
    // Фіксовані сценарії (зокрема еталон Панцирника) мають сталий розклад.
    if(!f.cb.scenario&&f.cb.win!=='raid'&&own(ENC,f.cb.enc))f.cb.scenario=arenaScenario(ENC[f.cb.enc]);
    validateArena(f.cb);
  }catch(err){invalidBattleSave=true;console.error(err);return}
  invalidBattleSave=false;s=f;clearToasts();
  const migratedHold=migrateMartinHold();
  zhSanitize();
  nhSanitize();
  localSanitize();
  hallSanitize();
  kstudySanitize();
  grotSanitize();
  medSanitize();
  shellCombatSanitize();
  arenaSanitize();
  if(!s.will||typeof s.will!=='object'||Array.isArray(s.will))s.will=null;
  tacticalProgress();
  if(s.cb)loadCombatFocus(s.cb);
  smallSecretsSanitize();
  atmosphereSanitize();
  toolsSanitize();
  portableWinchSanitize();
  fieldSanitize();
  sanitizePotTransfer();
  const migratedWinch=migrateWinch(d.winchMigrationV);
  const migratedSand=rakeSandMigrate();
  const olderHealing=d.healingV!==1;
  if(olderHealing){
    s.healingV=1;s.belt=(s.belt||[]).filter(beltItem);
    if(s.f.crabWarn&&!s.f.crab1&&!s.cb){
      s.dlg=s.dlg.filter(q=>!q.crabw||((s.c.fish||0)>=5&&(!d.tutSeen?.combat||q.tut==='combat')));
      for(const q of s.dlg)if(q.crabw&&q.btns&&!q.btns.some(b=>b[1]==='crabPrepare'))q.btns.push(['Спочатку підготуватися','crabPrepare']);
    }
  }
  if(s.jt==='odd')s.jt='goals';
  if(!d.oddRead)for(const id of Object.keys(OD)){
    if(OD[id].doc&&s.odd[id]&&!s.dlg.some(item=>item.odd===id))s.oddRead[id]=1;
  }
  if(s.f.hook){s.f.hookPlan=1;if(!s.tutSeen.hook)tutRemember('hook')}
  if(s.f.rod||s.floors.work)s.f.rodPlan=1;
  if(has('rake')&&!s.tutSeen.rake)tutRemember('rake');
  if(!d.tutSeen)tutMigrate();
  if(s.bite&&!s.bite.kind&&typeof s.bite.until==='number'){
    s.bite={kind:'fish',amount:Math.round(5*wolf())};
    s.f.fishBiteSeen=1;tutOffer('fishBite');
  }
  if((s.tutPending||[]).includes('fishBite'))fishLessonLoadedAt=Date.now();
  if(s.bite&&!s.bite.place)s.bite.place='shore';
  if(!('fishSpecies' in d)&&s.f.fishBiteSeen&&!s.bite)s.f.fishBiteResolved=1;
  if(s.musselCyc!=null||has('mussel')||s.seenI?.mussel)s.f.musselGathered=1;
  if(SHF[s.shf]?.lowWater&&s.shfCyc==null&&s.shfT?.[s.shf])s.shfCyc=tideCyc(s.shfT[s.shf]);
  shfCheckTide();
  delete s.bigT;
  if(!d.pack){s.pack=[];for(const sl of['weapon','ranged'])if(s.eq[sl])s.pack.push(s.eq[sl]);for(const k of WEAP)if(has(k)&&!s.pack.includes(k)&&s.pack.length<packSlots())s.pack.push(k)}
  if(!d.belt){s.belt=[];for(const k of['bandage','potion','bomb'])if(has(k)&&s.belt.length<beltSlots())s.belt.push(k)}
  if(d.chv!==2){s.chv=2;s.chs=[];s.bts={};storyCheck(true)}
  if(!d.seenK){s.seenK={};for(const tb of TABS)markSeen(tb[0])}
  if(!d.fac){s.fac={rot:(s.f.herbsDone?15:0)+(s.f.netsDone?10:0)+(s.f.crateDone?10:0)+(s.mst.olesya?10:0)+(s.f.medDone?15:0),cape:(s.f.millSafe?20:0)+(s.f.motrya?10:0)+(s.f.coveDone?12:0),sails:(s.met.marta?10:0)+Math.min(40,5*(s.saved||0)),silent:-50+(s.f.gnat?(has('sabre')?-10:30):0)}}
  if(d.threat===undefined&&s.floors.gallery)s.threat=30;
  if(!d.rel){s.rel={};for(const l in LOC)for(const S of LOC[l].spots)for(const A of S.acts||[])if(s.done[`${l}.${S.id}.${A.id}`])relicFor(A.fight,1)}
  if(!d.nv){s.nv={};s.nvU={};if(s.tabs.hero){for(const k of['bag','arms','grow','tal'])s.nv[k]=1;for(const k of['hero','gear','bag','arms','grow','talents','map'])s.nvU[k]=1}
    if(s.floors.gallery&&s.tabs.hero){s.nv.mla=1;s.f.mlaNote=1;s.f.siege1=1;if(!s.pages.includes('m'))s.pages.push('m')}if(s.floors.work)s.f.craft1=1}
  if(!d.bdSeen){s.bdSeen={};for(const b of BD)if(b.show0())s.bdSeen[b.id]=1}
  if(!Array.isArray(d.mom)){chronBackfill();if(s.chs.length)s.tabs.chron=1}
  const migratedChron=chronMigrate();
  if(!d.rcSeen){s.rcSeen={};RCOPEN=1;for(const rc of RC)if(rcVisible(rc))s.rcSeen[rc.id]=1;RCOPEN=0}
  if(!d.seenI){s.seenI={};for(const k in s.inv)s.seenI[k]=1}
  if(!d.nv&&s.tabs.hero&&!s.h.bg)s.h.bg='old';delete s.tabs.talents;if(s.tab==='talents'){s.tab='hero';s.ht='talents'}

  const resolvedLocalFight=!!s.cb?.over;
  if(s.cb&&s.cb.over){const k=s.cb.over;s.cb.over=0;if(k==='lose')lose(false);else win(false)}
  if(d.wup&&!d.wf){for(const k in d.wup)if(d.wup[k]>=1&&WF[famOf(k)])s.wf[k]=1}delete s.wup;
  equipLoad(d);
  if(s.cb?.win!=='raid')s.raid=0;s.log=s.log.map(logOf);logIds();if(s.eq.ranged===undefined)s.eq.ranged='';
  loadKitchenOrder();loadNhOrder();loadTrapCatch();loadPk();loadAmber();loadQuiet();loadFoodFx();{const oldQ=!d.qj;loadQuests(oldQ);if(oldQ)markSeen('journal','q:')}const migratedFx=migrateFoodFx();
  const now=Date.now(),absent=Math.max(0,(now-(s.ts||now))/1000),off=Math.min(absent,7200);
  if(absent>5){
    // Повний час для господарства; календар, лікування й тренування окремі.
    const before={...s.r},work=offlineProductionTime(absent),steps=Math.min(120,Math.ceil(work/18));
    s.play=(s.play||0)+off;
    for(let i=0;i<steps;i++)flow(work/steps,false,true);
    // Як у попередній версії: до 2 годин тренування; rdTick сам враховує темп читання.
    for(let i=0;i<20;i++)practiceTick(off/20);
    if(absent>60&&driftRackBuilt()){
      const changes=RES.map(k=>{
        const n=Math.floor(s.r[k]+1e-9)-Math.floor(before[k]+1e-9);
        return n?RN[k]+' '+(n>0?'+':'')+n:''
      }).filter(Boolean);
      if(changes.length)say('Поки тебе не було, запаси змінилися. '+changes.join(' · ')+'.','world')
    }
  }
  const healed=!d.cb&&healingTick(off),migrated=migrateWarm(now);
  kitchenOrderTick(false);nhOrderTick(false);const quietDone=quietPotTick();
  if(migratedChron||migratedFx||quietDone||migratedHold||resolvedLocalFight||migratedWinch||migratedSand||olderHealing||healed||migrated||absent>5)save();
  }catch(e){s=fresh();if(typeof xlReset==='function')xlReset()}finally{if(typeof jnReset==='function')jnReset()}}

let tipEl=null,lpT=0,lpF=0;
function showTip(el,x,y){const t=el.getAttribute('data-tip'),d=$('tip');if(!t||!d)return;if(tipEl!==el){d.innerHTML=t;tipEl=el}d.style.display='block';const r=d.getBoundingClientRect();let px=x+14,py=y+16;
  if(px+r.width>innerWidth-8)px=Math.max(8,x-r.width-14);if(py+r.height>innerHeight-8)py=Math.max(8,y-r.height-16);d.style.left=px+'px';d.style.top=py+'px'}
function hideTip(){const d=$('tip');if(d&&d.style)d.style.display='none';tipEl=null}
document.addEventListener('mouseover',e=>{const el=e.target.closest&&e.target.closest('[data-tip]');if(el)showTip(el,e.clientX,e.clientY);else if(tipEl)hideTip()});
document.addEventListener('mousemove',e=>{if(tipEl)showTip(tipEl,e.clientX,e.clientY)});
document.addEventListener('focusin',e=>{
  const el=e.target;
  if(el.matches?.('.tac button[data-tip]:focus-visible')){
    const box=el.getBoundingClientRect();
    showTip(el,box.left,box.bottom);
  }
});
document.addEventListener('focusout',e=>{if(e.target===tipEl)hideTip()});
document.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||e.target.closest?.('#arena-view'))return;const el=e.target.closest&&e.target.closest('[data-tip]');if(!el)return;
  if(!el.closest('button')){showTip(el,e.clientX,e.clientY);setTimeout(hideTip,4000);return}
  clearTimeout(lpT);lpF=0;const x=e.clientX,y=e.clientY;lpT=setTimeout(()=>{lpF=1;showTip(el,x,y)},450)});
document.addEventListener('pointerup',()=>clearTimeout(lpT));
document.addEventListener('click',e=>{if(popB&&!e.target.closest('.bpop,[data-a="bpop"]')&&!((popB==='cl:shelf'||residentCard(popB))&&e.target.closest('#dlg'))){popB='';dirty=1;if(!e.target.closest('[data-a]'))render()}},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&s.cb&&combatInspectCell(s.cb)&&e.target.closest?.('.tac')){
  e.preventDefault();cAct('c_inspect');render();save();
  document.querySelector('.tac [data-a="c_inspect"]')?.focus({preventScroll:true});return;
}
if(e.key==='Escape'&&manualHookStop()){render();return}
  if(e.key==='Escape'&&popB){
  const zinovii=popB===ZINOVII_CARD,resident=nhCardId(popB)?popB:'';
  if((zinovii||resident)&&!localCanAct())return;
  popB='';render();if(zinovii)focusZinoviiCard(false);if(resident)focusNhCard(resident,false);
}});
if(typeof addEventListener==='function')addEventListener('resize',()=>{if(popB)placePop()});
// Стан «Усі дії списком» на березі фіксуємо вже на кліку: подія toggle асинхронна, і перемальовування між кліком
// та toggle могло знову згорнути список (плаваючий тест граблів у #180).
document.addEventListener('click',e=>{const sm=e.target.closest?.('.shore-alist > summary');if(sm)shoreListOpen=sm.parentElement.open?0:1},true);
document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.isConnected&&d.classList.contains('shore-alist'))shoreListOpen=d.open?1:0;if(d&&d.classList&&d.classList.contains('ledg'))s.ldOpen=d.open?1:0;if(d&&d.classList&&d.classList.contains('sett'))ftOpen=d.open?1:0},true);
document.addEventListener('click',e=>{if(lpF){lpF=0;e.preventDefault();e.stopImmediatePropagation();setTimeout(hideTip,2500)}},true);
document.addEventListener('click',e=>{const el=e.target.closest('[data-a]');if(!el||el.disabled||el.getAttribute('aria-disabled')==='true')return;
  if(el.dataset.a!=='bpop'&&el.dataset.cd&&onCd(el.dataset.cd)&&(el.classList.contains('ob')||el.classList.contains('hs'))){nope(el);return}
  const zinoviiToggle=el.dataset.a==='bpop'&&(el.dataset.i===ZINOVII_CARD||el.closest('.zinovii-pop:not(.nh-pop)')&&!el.dataset.i);
  const zinoviiDialogue=popB===ZINOVII_CARD&&el.closest('#dlg');
  const nhToggle=el.dataset.a==='bpop'&&(nhCardId(el.dataset.i)?el.dataset.i:el.closest('.nh-pop')&&!el.dataset.i?el.closest('.nh-pop').dataset.card:'');
  const nhDialogue=nhCardId(popB)&&el.closest('#dlg')?popB:'';
  const isHs=el.classList.contains('hs')||el.classList.contains('ob'),r0=isHs?Object.assign({},s.r):null;if(isHs){s.hsU=s.hsU||{};if(!s.hsU[el.dataset.k]){s.hsU[el.dataset.k]=1;el.classList.remove('pulse')}}
  act(el.dataset.a,el.dataset.i);if(isHs)hsPop(el,e,r0);if(isHs&&el.dataset.a==='gather'){if(dirty)render();const now=document.querySelector('.scn [data-sk="gather"]');if(now)pressFx(now,e)}else{if(isHs)pressFx(el,e);if(dirty)render()}
  if(zinoviiToggle||zinoviiDialogue)focusZinoviiCard(popB===ZINOVII_CARD);
  if(nhToggle||nhDialogue)focusNhCard(nhToggle||nhDialogue,popB===(nhToggle||nhDialogue));
  if(el.dataset.a==='kitchenOrderView')document.getElementById('kitchen-orders')?.focus({preventScroll:true});
  if(el.dataset.a==='nhOrderView')document.getElementById('nh-orders')?.focus({preventScroll:true});
  save()});
document.addEventListener('change',e=>{
  const form=e.target.closest('.kitchen-order-form');
  if(form&&readKitchenOrderForm(form))render();
  const nf=e.target.closest('.nh-order-form');
  if(nf&&readNhOrderForm(nf))render();
});
document.addEventListener('submit',e=>{
  const nf=e.target.closest('.nh-order-form');
  if(nf){e.preventDefault();if(!readNhOrderForm(nf))return;act('nhOrder',String(nhOrderDraft));render();document.getElementById('nh-orders')?.focus({preventScroll:true});return}
  const form=e.target.closest('.kitchen-order-form');
  if(!form)return;
  e.preventDefault();
  if(!readKitchenOrderForm(form))return;
  act('kitchenOrder',kitchenOrderValue());
  render();document.getElementById('kitchen-orders')?.focus({preventScroll:true});
});
document.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&e.target.matches&&e.target.matches('input[data-rid]')){act('riddle',e.target.dataset.rid);render();save();return}
  if((e.key==='Enter'||e.key===' ')&&e.target.getAttribute&&e.target.getAttribute('role')==='button'&&e.target.dataset.a){e.preventDefault();act(e.target.dataset.a,e.target.dataset.i);render();save();return}
  if(s.cb&&!(e.target.matches&&e.target.matches('input'))){const K={ArrowUp:'0,-1',ArrowDown:'0,1',ArrowLeft:'-1,0',ArrowRight:'1,0',Home:'-1,-1',PageUp:'1,-1',End:'-1,1',PageDown:'1,1'};
    if(K[e.key]&&e.key.startsWith('Arrow')&&e.target.dataset?.a==='c_cell'&&!e.shiftKey){
      const [x,y]=e.target.dataset.i.split(',').map(Number),[dx,dy]=K[e.key].split(',').map(Number);
      const next=document.querySelector(`.grid [data-i="${x+dx},${y+dy}"]`);
      e.preventDefault();next?.focus();return;
    }
    if(K[e.key]){e.preventDefault();act('c_mv',K[e.key]);render();save()}}});
document.addEventListener('pointerdown',()=>{ptr=1;s.lastAct=Date.now()});
document.addEventListener('keydown',()=>{s.lastAct=Date.now()},true);
document.addEventListener('wheel',e=>{const el=e.target.closest&&e.target.closest('.chr-tl');if(!el||Math.abs(e.deltaY)<=Math.abs(e.deltaX))return;const mx=el.scrollWidth-el.clientWidth;if(mx<=0)return;if((e.deltaY<0&&el.scrollLeft<=0)||(e.deltaY>0&&el.scrollLeft>=mx-1))return;el.scrollLeft+=e.deltaY;e.preventDefault()},{passive:false});
document.addEventListener('pointerup',()=>{ptr=0});
document.addEventListener('pointercancel',()=>{ptr=0});

document.addEventListener('visibilitychange',()=>{atmosphereSkipTick=true});

load();checks();snap9(s.tab);render();auUI();
let last=Date.now(),sv=0;
setInterval(()=>{const now=Date.now(),dt=Math.max(0,Math.min(7200,(now-last)/1000));last=now;s.t+=dt;
  for(let r=dt;r>0;r-=5)produce(Math.min(5,r));checks(dt);atmosphereTick(dt);
  const typing=document.activeElement&&document.activeElement.tagName==='INPUT'&&document.activeElement.type!=='range';
  cbOverTick();
  if(tideViewKey()!==paintedTide)dirty=1;
  const anim=s.cb&&Date.now()<fxBusy;
  if(dirty&&!typing&&!ptr&&!anim)render();else if(!anim)refresh();
  if((sv+=dt)>=3){sv=0;save()}},250);
