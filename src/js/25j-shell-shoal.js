/* P4.7.7: ознаки мушель, підказка Горпини й локальна зона на березі. */
const SHELL_OBSERVATIONS={
  spiral:'У спіральній мушлі застряг чорний зернистий пісок. Біля маяка пісок світлий.',
  pearl:'На перламутровій стулці лишився вапняний обідок, наче вона приросла до крейдяної скелі.',
  ear:'Ззовні мушля-вушко гладка від хвиль, а в заглибині ще тримається пасмо червоної водорості.'
};
const SHELL_HINT='Бачила такі між скелями, де на відпливі оголюється кам’яниста смуга. Течія зносить їх туди докупи. Чому саме туди — хтозна.';
const SHELL_WIN='shellback';
const SHELL_FRAGMENT='shellbackFragment';
const shellStudied=id=>!!(s.odd[id]&&s.f['shellLook:'+id]);
const shellsStudied=()=>Object.keys(SHELL_OBSERVATIONS).every(shellStudied);
function shellInspect(id){
  const inCard=s.tab==='journal'&&s.jt==='shelf'&&JN.sel===id||popB==='cl:shelf'&&shelfVisible()&&shelfSelected===id;
  if(!inCard||!own(SHELL_OBSERVATIONS,id)||!s.odd[id]||shellStudied(id)||!localCanAct()||s.dlg.length)return;
  s.f['shellLook:'+id]=1;
  say(SHELL_OBSERVATIONS[id]+(shellsStudied()?' Мушлі лягли поруч, хоча море принесло їх із різних місць. Горпина добре знає цей берег.':''),'world');
  save();
}
for(const [id,text] of Object.entries(SHELL_OBSERVATIONS)){
  OD[id].more=()=>shellStudied(id)?text:'';
}
ART_ACTS.push({id:'shellLook',ready:(id,ctx)=>['shelf','journal'].includes(ctx)&&own(SHELL_OBSERVATIONS,id)&&!shellStudied(id),
  html:id=>btn('Роздивитися мушлю','shellInspect',id)});
NOTE_TOPICS.push({id:'shells',n:'Мушлі відпливу'});
for(const [id,text] of Object.entries(SHELL_OBSERVATIONS)){
  CLUE['shells.'+id]={topic:'shells',kind:'fact',known:()=>shellStudied(id),text:()=>text,ref:'odd:'+id};
}
CLUE['shells.together']={topic:'shells',kind:'fact',known:shellsStudied,
  text:()=>'У кожної мушлі свій слід, хоча всі вони лежали на одному березі.'};
CLUE['shells.hint']={topic:'shells',kind:'say',known:()=>!!s.f.shellHint,text:()=>Q(SHELL_HINT)};
CLUE['shells.shoal']={topic:'shells',kind:'fact',known:()=>!!s.f.shellShoal,text:()=>'Між скелями є прохід до Мушлевої мілини.'};
CLUE['shells.trophy']={topic:'shells',kind:'fact',known:()=>!!s.odd.largeShell,text:()=>'У спорожнілому лігві лишилася велика мушля.',ref:'odd:largeShell'};

const shellPassVisible=()=>atShore()&&s.f.shellHint&&!s.f.shellShoal&&tideLow();
function shellPassLook(){
  if(!shellPassVisible()||!localCanAct()||s.dlg.length)return;
  s.f.shellShoal=1;
  say('Вода відійшла від скель. За смугою мокрого каміння видно стежку поміж двох уступів.','world');
  chronRec({k:'disc',n:'Мушлева мілина',d:'На відпливі відкрився прохід між скелями.',img:null,mj:1,ref:'zone:shellShoal'});
  save();
}
function shellShoreList(){
  return (shellPassVisible()?'<div class="act">'+btn('Оглянути кам’янисту смугу','shellPassLook')+'</div>':'')+
    (medGlintVisible()?'<div class="act">'+btn('Оглянути металевий відблиск','medGlintLook')+'</div>':'');
}
OD.largeShell={n:'Велика мушля',d:'На внутрішньому боці — широкий перламутровий слід. Мушлю сховало у лігві між каменями.',xp:0};
ODI.largeShell='shell';
SHELF_SECT[0].ids.push('largeShell');
IT[SHELL_FRAGMENT]={n:'Фрагмент панцира Панцирника',ic:'◔',unique:1,
  d:'Унікальна знахідка. На зламі видно шари спірального панцира. Призначення невідоме.'};
ICO[SHELL_FRAGMENT]=ICO.o_spiral;

const shellFightReady=()=>localCurrent()==='shellShoal'&&!s.f.shellbackWon;
LOCAL_ZONES.shellShoal={
  tab:'shore',at:'',parent:'',title:()=>'Мушлева мілина',entry:'Пройти до Мушлевої мілини',
  ready:()=>!!s.f.shellShoal&&(!!s.localProgress.shellShoal?.visited||tideLow()),
  entryCalm:1,entryArt:()=>shellPassArt(true),entryX:116,entryY:21,
  desc:()=>s.f.shellbackWon?'Над плесом тихо. Між скелями видно порожнє лігво.':'Під скелями розлилася неглибока водойма. Вище води тягнеться сухий кам’яний уступ.',
  background:()=>shellShoalArt(),exitY:94,
  objects:{
    pool:{label:'Оглянути неглибоку водойму',x:117,y:89,art:()=>shellPoolArt(),
      text:'Крізь прозору воду видно пісок і кілька розбитих стулок.'},
    lair:{label:'Оглянути лігво',ready:p=>!p.lair&&!s.f.shellbackWon,next:'fight',x:244,y:54,art:()=>shellLairArt(false),
      text:'Під каменем ворушиться молюск. Його тіло ховається під твердим спіральним панциром.'},
    fight:{label:'Стати до бою з Панцирником',ready:p=>!!p.lair&&shellFightReady(),x:244,y:54,art:()=>shellLairArt(true),
      run:()=>startFight(SHELL_WIN,SHELL_WIN)},
    trophy:{label:p=>p.trophy?'Роздивитися порожнє лігво':'Оглянути спорожніле лігво',
      ready:()=>!!s.f.shellbackWon,x:244,y:54,art:()=>shellLairArt(false),
      text:'Лігво спорожніло. Течія тихо перебирає камінці біля входу.',
      run(p){if(!p.trophy){p.trophy=1;odd('largeShell','Між камінням лежить ціла мушля.')}
        else say(this.text,'world')}}
  }
};

EN.shellback={n:'Панцирник',ch:'П',hp:55,arm:3,mv:1,eva:0,xp:40,exact:1,
  d:'Морський молюск під важким спіральним панциром.',
  p:[['hit',6,'Звичайний удар']]};
ARENA.shellback=[
  '###########',
  '#.........#',
  '#.......#.#',
  'E.........#',
  '#.....~~..#',
  '#..#..~~..#',
  '###########'
];
ENC.shellback={a:'shellback',h:[0,3],e:[['shellback',5,3]],fixed:1,noElite:1,noQuick:1};

const SHELL_INTENTS={
  guard:['shellGuard',0,'Ховається в панцир'],
  sweep:['shellSweep',12,'Сильний удар у позначеній зоні'],
  open:['shellOpen',0,'Вразливий: броня 0']
};
const shellZoneHas=(u,x,y)=>!!u.shellTarget&&dist(...u.shellTarget,x,y)<=1;
function shellEnemyAct(c,u,k,v,near,strike,hurtHero){
  if(k==='shellGuard'){
    u.shellTarget=[c.hx,c.hy];u.shellPhase='sweep';
    cbLog('Панцирник ховається в панцир. Позначені клітини накриє сильний удар наприкінці наступного ходу.');
  }else if(k==='shellSweep'){
    const [x,y]=u.shellTarget;
    fxP({t:'boom',x,y,r:1},200);
    if(shellZoneHas(u,c.hx,c.hy))cbLog('Сильний удар Панцирника: −'+hurtHero(v)+' здоров’я.');
    else cbLog('Панцирник б’є в позначену зону. Ти поза нею.');
    delete u.shellTarget;u.shellPhase='open';
    cbLog('Панцир відхилився. Панцирник вразливий до кінця твого наступного ходу.');
  }else if(k==='shellOpen'){
    u.shellPhase=u.hp<22?'guard':'';
  }else{
    if(!near())moveUnit(c,u,'melee');
    if(near()&&u.hp>0){strike(v);u.shellPhase='guard'}
  }
  unitTurnDone(u);
}
function shellCombatSanitize(){
  const c=s.cb;if(c?.enc!==SHELL_WIN)return;
  const u=Array.isArray(c.u)&&c.u.find(v=>v?.t===SHELL_WIN);
  if(!u||s.f.shellbackWon||c.win!==SHELL_WIN||c.a!==SHELL_WIN){s.cb=null;return}
  if(!own(SHELL_INTENTS,u.shellPhase))delete u.shellPhase;
  const p=u.shellTarget;
  if(u.shellPhase==='sweep'&&(!Array.isArray(p)||p.length!==2||
    !p.every((n,i)=>Number.isInteger(n)&&n>=0&&n<(i?ARENA.shellback.length:ARENA.shellback[0].length)))){
    delete u.shellTarget;u.shellPhase='guard';
  }
  if(u.shellPhase!=='sweep')delete u.shellTarget;
}
