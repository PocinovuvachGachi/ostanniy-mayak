require('../harness.js')(String.raw`
(()=>{
let fails=0,raw;
const A=(ok,m)=>{if(!ok){fails++;console.log('FAIL',m)}};
localStorage.setItem=(_,v)=>{raw=v};localStorage.getItem=()=>raw;
const reload=()=>{save();load()};
const drain=()=>{while(s.dlg.length)act('dlgok')};
const phase=k=>{s.dbgTide='';s.tideEpoch=Date.now()-{low:700,high:100,ebb:580,flood:880}[k]*1000};
const base=()=>{
  s=fresh();popB='';jnReset();Object.assign(s.tabs,{shore:1,journal:1,tower:1});
  s.tab='shore';s.b.hearth=1;Object.assign(s.f,{looked:1,rod:1,crab1:1,tideSeen:1});
  s.tutSeen={fishBite:1};s.tutPending=[];s.lastAct=Date.now();phase('low');
};
const XP=()=>(s.h.xpb||0);
const z=(id)=>act('zoneAct','shellShoal:'+id);
const look=(id)=>{s.tab='journal';s.jt='shelf';JN.sel=id;act('shellInspect',id)};
base();
act('shellInspect','pearl');
A(!topicKnown('shells')&&!nhTopicsHorpyna().some(t=>t.id==='shells'),'невідома мушля й тема приховані');
const pts=s.h.pts;
for(const id of ['ear','spiral','pearl']){odd(id,undefined,{popup:false});setCheck(id);drain()}
setCheck('spiral');
A(setDone('shells')&&s.h.pts===pts+1&&!OD.gshell.set,'рівно одна нагорода за чинний набір');
const xp0=XP();look('ear');
s.tab='tower';popB='cl:shelf';shelfSelected='pearl';act('shellInspect','pearl');popB='';
look('spiral');look('spiral');
A(shellsStudied()&&XP()===xp0&&topicFacts('shells').filter(f=>f.ref).length===3,'три явні огляди з полиці й журналу, без XP');
A(!nhTopicsHorpyna().some(t=>t.id==='shells'),'відсутня Горпина');
reload();s.tab='home';s.f.horpyna=1;act('nhTalk','horpyna');
A(s.dlg[0]?.btns.some(b=>b[2]==='horpyna:shells'),'тема після оглядів і появи Горпини');
act('nhAsk','horpyna:shells');drain();s.tab='shore';
A(s.f.shellHint&&shellPassVisible(),'почутий напрям збережено');
phase('flood');act('shellPassLook');A(!s.f.shellShoal,'застаріла дія проходу');
phase('low');act('shellPassLook');phase('high');act('zoneEnter','shellShoal');
A(!localCurrent(),'перший вхід потребує відпливу');
phase('low');act('zoneEnter','shellShoal');z('fight');
A(localCurrent()==='shellShoal'&&!s.cb,'вхід без автоматичного бою');
for(const k of ['low','ebb','flood','high']){phase(k);act('zoneBack','shellShoal');act('zoneEnter','shellShoal');
  A(localCurrent()==='shellShoal','безпечний повторний вхід: '+k)}
A(!s.f.grotto&&!s.localProgress.kstudy&&!s.disc.shellShoal,'незалежні секрети й мапа');
z('lair');z('fight');
let c=s.cb,u=c.u[0];const fightXp=XP();
s.f.quick=1;s.kills.shellback=1;
A(u.hp===55&&uArm(u)===3&&EN.shellback.mv===1&&c.u.length===1&&!u.el&&!quickOk(SHELL_WIN),'параметри та політика швидкого бою');
quickFight(SHELL_WIN,SHELL_WIN);A(s.cb===c&&!has(SHELL_FRAGMENT),'прямий швидкий бій також заблоковано');
Math.random=()=>0;
const turn=()=>{fxBusy=0;act('c_end')};
act('c_cell','4,3');s.h.hp=24;
turn();A(s.h.hp===18&&u.shellPhase==='guard','звичайний удар 6');
turn();A(u.shellPhase==='sweep'&&shellZoneHas(u,4,3),'попередження заморожує область');
reload();c=s.cb;u=c.u[0];
A(u.shellPhase==='sweep'&&shellZoneHas(u,4,3),'reload посеред бою зберігає область');
fxBusy=0;act('c_inspect');act('c_cell','4,3');
A(combatParts().hud.includes('Панцирник вдарить тут наприкінці ходу'),'огляд пояснює активну позначку');
u.stun=1;A(combatParts().hud.includes('пропустить найближчу дію'),'огляд не обіцяє удар цього ходу при оглушенні');u.stun=0;
act('c_cell','2,3');A(!combatParts().hud.includes('Зона сильного удару'),'поза позначкою огляд не показує небезпеку');
act('c_inspect');
fxBusy=0;act('c_cell','2,3');
phase('flood');turn();
A(s.h.hp===18&&uArm(u)===0&&!u.shellTarget&&s.cb===c,'вихід із області, приплив не перериває, броня 0');
turn();A(uArm(u)===3&&!u.shellPhase,'вразливість один хід');
fxBusy=0;act('c_cell','0,3');act('c_flee');A(!s.cb&&localCurrent()==='shellShoal','добровільний відступ');
z('fight');c=s.cb;u=c.u[0];fxBusy=0;act('c_cell','4,3');s.h.hp=1;turn();drain();
A(!s.cb&&s.tab==='home'&&!s.f.shellbackWon&&!has(SHELL_FRAGMENT),'штатна поразка без нагороди');
s.tab='shore';act('zoneEnter','shellShoal');z('fight');c=s.cb;u=c.u[0];
s.h.hp=24;fxBusy=0;act('c_cell','4,3');turn();turn();turn();
A(s.h.hp===6&&uArm(u)===0,'сильний удар у зоні рівно 12 базового урону');
u.hp=22;turn();A(!u.shellPhase,'22 не скорочує цикл');
s.h.hp=24;turn();turn();turn();u.hp=21;turn();A(u.shellPhase==='guard','21 скорочує цикл, броня відновлена');
turn();A(u.shellPhase==='sweep','лють зберігає попередження');
giveI('oar');fxBusy=0;u.hp=1;act('c_atk');
A(!s.cb&&s.f.shellbackWon&&s.inv[SHELL_FRAGMENT]===1&&XP()===fightXp+40&&!s.odd.largeShell,'перемога: 40 XP і фрагмент, лігво окремо');
drain();reload();z('fight');A(!s.cb&&!canDism(SHELL_FRAGMENT),'без респавну чи розбирання');
z('trophy');drain();reload();z('trophy');
A(s.odd.largeShell&&s.inv[SHELL_FRAGMENT]===1&&XP()===fightXp+40&&s.mom.filter(m=>m.ref==='odd:largeShell').length===1,'окремий одноразовий трофей');

// Повний бій від 55 HP зі спорядженням етапу I. Зона змушує змінювати позицію між ударами.
base();s.f.shellHint=1;s.f.shellShoal=1;act('zoneEnter','shellShoal');z('lair');
giveI('oar');giveI('mussel',6);Math.random=()=>0;
const realXp=XP();z('fight');act('c_cell','4,3');
let rounds=0,dodges=0;
while(s.cb&&rounds++<24){
  fxBusy=0;
  const c=s.cb,u=c.u[0];
  if(u.shellPhase==='sweep'){
    act('c_cell',c.hy===3?'4,1':'4,3');dodges++;
  }
  if(s.h.hp<=12)act('c_item','mussel');
  while(s.cb&&inReach(u)&&c.ap>=wAP())act('c_atk');
  if(s.cb)turn();
}
A(!s.cb&&s.f.shellbackWon&&XP()===realXp+40&&dodges>0,'повна перемога від 55 HP з веслом і звичайною їжею');

base();Math.random=()=>.99;s.c.fish=5;fishBiteCheck();
A(s.medallionCasts===1&&s.bite?.odd==='medallion','перший придатний закид і чинний випадковий шлях');
act('fishRelease');s.medallionCasts=28;s.f.rodUp=1;s.cd.fishing=0;act('fishing','deep');
A(s.medallionCasts===29&&!medGlintVisible(),'29 придатних закидів');
act('fishing','shore');A(s.medallionCasts===29,'cooldown не рахується');
s.bite={kind:'fish',place:'shore',amount:2};s.cd.fishing=0;act('fishing','shore');
A(s.medallionCasts===29,'заповнений слот не рахується');
s.bite=null;s.cd.fishing=0;act('fishing','shore');reload();
A(s.medallionCasts===30&&medGlintVisible(),'30-й закид та reload');
fishBiteOffer('shore','snag');A(!medGlintVisible(),'pending медальйон блокує запасний шлях');
act('medGlintLook');act('fishRelease');A(medGlintVisible(),'відпускання повертає відблиск');
s.bite={kind:'fish',place:'shore',amount:2};
phase('ebb');act('medGlintLook');A(!s.odd.medallion,'guard застарілого відблиску');
phase('low');const xp1=XP();act('medGlintLook');drain();reload();act('medGlintLook');
A(s.odd.medallion&&XP()===xp1+20&&s.bite?.kind==='fish','медальйон одноразово, сторонній улов збережено');
act('fishRelease');fishBiteOffer('shore','snag');
A(s.bite?.amount===FISH_BITE_SCRAP,'після запасного шляху зачіпка дає брухт');
base();s.c.fish=6;s.f.grotto=1;act('zoneEnter','grotto');drain();fishBiteCheck('grotto');
A(!s.medallionCasts,'грот не додає спробу берегу');

base();odd('medallion',undefined,{popup:false});s.tab='tower';s.tt='work';
act('medBench');A(!medAtBench(),'потрібна відкрита майстерня');
s.floors.work=1;s.tabs.work=1;act('medBench');
const xp2=XP();act('medInspect');act('medClean');act('medFlip');act('medClean');reload();act('medBench');
A(s.medallion.side==='back'&&s.medallion.face===1&&s.medallion.back===1&&!medSideSeen('face'),'часткове очищення збережене незалежно, без знання');
for(const id of ['back','face']){
  for(let i=0;i<3;i++)act('medClean');
  A(!medSideSeen(id),'очищення не є оглядом: '+id);
  act('medInspect');act('medInspect');
  A(medSideSeen(id),'явний огляд: '+id);
  if(id==='back')act('medFlip');
}
A(XP()===xp2&&!kstudyPlateText().includes('ще не бачив'),'очищення без XP; табличка враховує побачений знак');
const order=['face','study','grotto'];
for(const a of order)for(const b of order.filter(x=>x!==a)){
  base();odd('medallion',undefined,{popup:false});s.odd.keeperkey=1;s.localProgress.hall={panel:1,keyIn:1,open:1};s.localProgress.kstudy={visited:1};s.f.grotto=1;
  const see=id=>{
    if(id==='face')Object.assign(s.medallion,{face:MED_FULL,faceSeen:1});
    if(id==='study')s.localProgress.kstudy.plate=1;
    if(id==='grotto')localState('grotto').insc=1;
    medCompare();grotMatchCheck();
  };
  see(a);A(!medStudyMatch()&&!medGrotMatch(),'одного знака недостатньо');
  see(b);A(!s.mom.some(m=>m.ref==='note:medallion'),'двох знаків недостатньо для висновку про три');
  see(order.find(x=>x!==a&&x!==b));medCompare();reload();medCompare();
  A(s.mom.filter(m=>m.ref==='note:medallion').length===1&&medStudyMatch()&&medGrotMatch()&&grotMatch(),'усі порядки й стабільний літопис: '+a+' '+b);
}

base();s.f.zinovii=1;s.tab='home';popB=ZINOVII_CARD;
A(!martinObjectButtons(),'незнайдені речі «Мартина» не пропонуються');
const fp=s.h.fp;
odd('logpage',undefined,{popup:false});
for(const id of ['mplate','mbell','mladle']){odd(id,undefined,{popup:false});setCheck(id)}
A(!s.oddRead.logpage&&!setDone('martin')&&s.h.fp===fp,'знайдена раніше непрочитана сторінка не завершує набір');
for(const id of ['mplate','mbell']){act('martinObject',id);drain();act('martinObject',id)}
A(!s.dlg.length&&!martinObjectButtons()&&s.h.fp===fp&&topicFacts('martin').some(f=>f.id==='martin.mplate'),'спогади одноразові без нагороди');
act('martinLog','card');drain();reload();setCheck('logpage');
A(s.oddRead.logpage&&s.f.martinSet&&s.oset.martin&&s.h.fp===fp+1,'явне читання та один талант');
console.log('fails '+fails);
})();
`);
