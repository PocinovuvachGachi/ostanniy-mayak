/* ============ НИЖНЯ ЗАЛА: СХОВОК, ПРИХОВАНА ПАНЕЛЬ І МЕХАНІЧНИЙ ЗАМОК ХРАНИТЕЛЯ (P4.7.4, #195) ============
   Локальна зона `hall` (вкладка «Маяк», розріз; вхід — із картки нижньої зали або списку) і дочірній поріг `keeper`.
   Стан — лише s.localProgress.hall / .keeper (огляди, плита, панель, ключ, кільця, відкриття) і чинні факти
   (s.f.cache, s.books, s.odd.keeperkey, s.f.keyLook). Усі дії перевіряють передумови тут, а не лише в інтерфейсі.

   Механізм: три кільця I, II, III, по 4 положення: 0 — маяк, 1 — вогонь, 2 — хвиля, 3 — зірка. Початок [0,0,0].
   Поворот кільця за годинниковою стрілкою (CW) через однобічні муфти зачіпає сусідів у протилежний бік:
     I: [+1,−1,0], II: [−1,+1,−1], III: [0,−1,+1]; проти стрілки (CCW) — усі знаки навпаки; mod 4.
   Матриця має визначник −1 (оборотна за mod 4) — усі 64 стани досяжні й з кожного є шлях до цілі (вичерпний тест).
   Ціль [2,3,1]: хвиля, зірка, вогонь — «море приймає мандрівника, небо вказує шлях, вогонь зустрічає вдома».
   Маяк — четвертий знак і початкове положення, не частина відповіді. Межа .4: відкритий прохід і поріг; кімната — P4.7.5. */
const KL_SYM=['Маяк','Вогонь','Хвиля','Зірка'];
const KL_RN=['I','II','III'];
const KL_GOAL=[2,3,1];
const KL_M=[[1,-1,0],[-1,1,-1],[0,-1,1]];
const KL_STUCK='Механізм упирається. Засувка не рухається.';
const KL_BOOK_HINT='Море приймає мандрівника, небо вказує йому шлях, а вогонь зустрічає вдома.';
const klPos=v=>Number.isInteger(v)&&v>=0&&v<4?v:0;
const klRings=p=>[0,1,2].map(i=>klPos(p?.rings?.[i]));
// Чистий перехід: поворот кільця i у напрямку dir (+1 — за стрілкою, −1 — проти).
const klStep=(r,i,dir)=>r.map((v,j)=>(((v+dir*KL_M[i][j])%4)+4)%4);
const klSolved=r=>r.every((v,i)=>v===KL_GOAL[i]);
const hallP=()=>s.localProgress?.hall&&typeof s.localProgress.hall==='object'?s.localProgress.hall:{};
const hallReady=()=>!!s.b.hearth&&floorBuilt('hall')&&ttCur()==='cut';
const klPanelSeen=p=>!!p.panel;
const klActive=p=>!!(p.panel&&p.keyIn&&!p.open);
// Пам'ять анімації (лише інтерфейс): останній поворот і відкриття.
const KL_FX={at:0,i:-1,dir:0,ang:[null,null,null],openAt:0};
const KL_TURN_MS=420,KL_OPEN_MS=1400;

// Тексти оглядів (голос світу; без назви секрету й кабінету).
const HALL_TXT={
  plate:'Одна плита біля вогнища лежить трохи вище за сусідні. Шов навколо неї чистий — сажа в ньому не тримається.',
  plateTest:'Плита ледь хитається, коли на неї стати з краю. Під нею глухо — там порожнеча.',
  niche:'Плиту відсунуто до стіни. Під нею — неглибока ніша й порожня залізна скринька. Ключ і зошит тепер у тебе.',
  seam:'Біля сходів між каменями тягнеться шов — рівніший, ніж уся інша кладка. Один камінь сидить не так щільно, як сусіди.',
  panelOpen:'Камінь подається всередину й відходить убік. За ним — залізна панель: три кільця зі знаками, між ними дрібні зубчасті муфти, посередині — замкова щілина. Над кільцями вибито позначки I, II і III зі стрілкою.',
  panelNoKey:'Три кільця зі знаками — маяк, вогонь, хвиля, зірка. Посередині — замкова щілина з уступами. Без ключа кільця не зрушити.',
  panelKey:'Ключ сидить у щілині. Кільця ходять в обидва боки, а засувка під ними ще тримає.',
  keyIn:'Ключ входить до упору й провертається. Усередині клацає — кільця тепер ходять, а засувка ще тримає.',
  passage:'Частина стіни відійшла вглиб і вбік. За нею — вузькі сходинки вниз і темний поріг.'
};
LOCAL_ZONES.hall={tab:'tower',at:'',parent:'',title:()=>'Нижня зала',
  entry:'Оглянути залу',ready:hallReady,backLabel:'До маяка',
  desc:()=>s.on.hearth!==false?'Вогнище тихо потріскує. Біля сходів лежать дрова, кам’яна кладка тепла від жару.':'Вогнище пригасло. Кам’яна кладка ще тримає тепло.',
  background:()=>hallBg(),bgKey:()=>s.on.hearth!==false?'lit':'dim',scenery:p=>hallScenery(p),exitArt:()=>hallExitArt(),exitY:38,
  extra:p=>hallNicheLinksHTML(p)+klPanelHTML(p),
  objects:{
    plate:{label:'Оглянути плиту біля вогнища',ready:p=>!s.f.cache&&!p.plate,x:150,y:118,art:()=>hallPlateArt(0),next:'plateTest',text:HALL_TXT.plate,obsReady:()=>!s.f.cache},
    plateTest:{label:'Перевірити, чи плита рухається',ready:p=>!s.f.cache&&!!p.plate&&!p.plateTest,x:150,y:118,art:()=>hallPlateArt(0),next:'plateLift',
      text:HALL_TXT.plateTest,obsReady:()=>!s.f.cache},
    plateLift:{label:'Підняти плиту',ready:p=>!s.f.cache&&!!p.plateTest,x:150,y:118,art:()=>hallPlateArt(1),next:'niche',run:cacheLift},
    niche:{label:'Оглянути нішу під плитою',ready:()=>!!s.f.cache,x:150,y:118,art:()=>hallPlateArt(2),
      text:HALL_TXT.niche,run(p){p.niche=1;say(HALL_TXT.niche,'world')}},
    seam:{label:'Оглянути кладку біля сходів',ready:p=>!p.seam&&!p.panel,x:214,y:52,art:()=>hallWallArt(0),next:'panelOpen',text:HALL_TXT.seam,obsReady:p=>!p.panel},
    panelOpen:{label:'Натиснути на камінь',ready:p=>!!p.seam&&!p.panel,x:214,y:52,art:()=>hallWallArt(0),next:'panel',
      run(p){p.panel=1;sfx('metal');say(HALL_TXT.panelOpen,'world')}},
    panel:{label:'Оглянути панель',ready:p=>!!p.panel&&!p.open,x:214,y:52,artKey:p=>klRings(p).join('')+(p.keyIn?'k':''),art:(_,p)=>hallPanelArt(p),
      text:p=>p.keyIn?HALL_TXT.panelKey:HALL_TXT.panelNoKey,run(p){say(p.keyIn?HALL_TXT.panelKey:HALL_TXT.panelNoKey,'world')}},
    keyIn:{label:'Вставити ключ хранителя',ready:p=>!!p.panel&&!p.keyIn&&!p.open&&oddKnown('keeperkey'),next:'panel',
      run(p){p.keyIn=1;p.rings=klRings(p);sfx('metal');say(HALL_TXT.keyIn,'world')}},
    // У сцені на місці стіни — вхід на поріг (сам прохід); огляд — у списку.
    passage:{label:'Оглянути прохід',ready:p=>!!p.open,text:HALL_TXT.passage,
      run(p){p.passage=1;say(HALL_TXT.passage,'world')}}
  }};
LOCAL_ZONES.keeper={tab:'tower',at:'',parent:'hall',title:()=>'Прохід за стіною',entry:'Пройти за стіну',
  ready:()=>hallReady()&&!!hallP().open,backLabel:'До зали',entryArt:()=>hallWallArt(2),entryX:214,entryY:52,
  desc:'Вузькі кам’яні сходинки ведуть донизу, до низьких дверей. Повітря тут сухе й холодне, а з зали ледь долинає тріск вогню.',
  background:()=>keeperStairsBg(),exitArt:()=>hallExitArt(),exitY:30,
  objects:{
    steps:{label:'Оглянути сходинки',x:150,y:96,art:seen=>keeperStepsArt(seen),
      text:'Сходинки стерті посередині — ними ходили часто й довго.'},
    // Двері в сцені — сам вхід до кімнати (P4.7.5, дочірня зона kstudy); огляд — у списку.
    door:{label:'Оглянути двері',text:'Двері з товстих дощок, оббиті смугами заліза. Вони не замкнені — лише важко подаються.'}
  }};

// Підняти плиту: передумови перевіряє сам cacheOpen за станом зали (переданому аргументу не довіряємо).
function cacheLift(){
  if(!cacheOpen())return;
  localState('hall').niche=1;sfx('tap');
}
// Механізм: усі дії — лише в нижній залі, з активованим ключем і до відкриття.
const klCan=()=>localCurrent()==='hall'&&localCanAct()&&klActive(hallP());
function klTurn(arg){
  if(!klCan()||typeof arg!=='string')return false;
  const m=/^([0-2]):(cw|ccw)$/.exec(arg);if(!m)return false;
  const i=+m[1],dir=m[2]==='cw'?1:-1,p=localState('hall'),r=klRings(p);
  p.rings=klStep(r,i,dir);delete p.stuck;
  const ang=KL_FX.ang;for(let j=0;j<3;j++){if(ang[j]==null)ang[j]=r[j]*90;ang[j]+=dir*KL_M[i][j]*90}
  KL_FX.at=Date.now();KL_FX.i=i;KL_FX.dir=dir;JN.focus='act:klTurn:'+arg;
  sfx('tap');dirty=1;save();return true;
}
function klCheck(){
  if(!klCan())return false;
  const p=localState('hall');JN.focus='act:klCheck:';
  if(klSolved(klRings(p))){
    p.open=1;delete p.stuck;KL_FX.openAt=Date.now();chronRec(KL_ZONE_REC);JN.focus='act:zoneEnter:keeper';
    sfx('metal');say('Засувка з глухим стуком відходить. Частина стіни повільно від’їжджає вглиб — за нею відкривається прохід.','find');
  }else{p.stuck=1;sfx('nope');say(KL_STUCK,'world')}
  dirty=1;save();return true;
}
function klReset(){
  if(!klCan())return false;
  const p=localState('hall');
  p.rings=[0,0,0];delete p.stuck;KL_FX.at=0;KL_FX.i=-1;KL_FX.dir=0;KL_FX.ang=[null,null,null];JN.focus='act:klReset:';
  dirty=1;save();return true;
}
// Огляд ключа: явна дія на полиці чи в журналі; одна відома ознака, без досвіду.
function keyLook(){
  if(!oddKnown('keeperkey')||!artCtx()||s.f.keyLook)return false;
  s.f.keyLook=1;JN.focus='art-h-keeperkey';dirty=1;save();return true;
}
const KL_ZONE_REC={k:'disc',n:'Прохід за стіною',d:'Три кільця стали на місце, засувка відійшла — у нижній залі маяка відкрився прохід.',img:null,mj:1,ref:'zone:keeper'};

// Санітизація стану (без міграцій старих версій): лише допустимі значення; відкриття тримає передумови.
function hallSanitize(){
  const p=s.localProgress?.hall;if(!p||typeof p!=='object'||Array.isArray(p))return;
  for(const k of ['plate','plateTest','niche','seam','panel','keyIn','open','stuck','passage','visited'])if(k in p&&!p[k])delete p[k];else if(p[k])p[k]=1;
  if(!s.f.cache){delete p.niche;if(p.plateTest&&!p.plate)p.plate=1}
  if(p.panel)p.seam=1;
  if(p.keyIn&&(!p.panel||!oddKnown('keeperkey')))delete p.keyIn;
  if(p.open&&!p.keyIn){if(p.panel&&oddKnown('keeperkey'))p.keyIn=1;else delete p.open}
  if(p.open){p.rings=KL_GOAL.slice();delete p.stuck}else if(p.keyIn)p.rings=klRings(p);else delete p.rings;
  KL_FX.at=0;KL_FX.openAt=0;KL_FX.ang=[null,null,null];
}

/* ---- зошит Остапа: книга в архіві (s.books), читання/перечитування через спільний огляд ---- */
OD.keeperbook={doc:1,book:'keeper',n:'Зошит Остапа',
  d:'«Жар тримай під попелом, а не на вітрі: зранку роздмухаєш і без тріски». «Коли чайки сідають на воду й мовчать — до вечора прийде туман». «Людей із моря спершу грій, потім розпитуй». «Хвиля, що ламається двічі, стоїть над мілиною — туди човна не веди».'
   +'</p><p>На останніх сторінках — незакінчена замальовка: три кола поруч, між ними дрібні зубчики, а від першого до третього тягнеться стрілка. Під нею підписано: «'+KL_BOOK_HINT+'»'};
ODI.keeperbook='kbook';

/* ---- нотатки «Сховок хранителя»: лише те, що вже відомо ---- */
Object.assign(CLUE,{
  'keeper.cache':{topic:'keeper',kind:'fact',known:()=>!!s.f.cache,text:()=>'Під плитою біля вогнища лежала залізна скринька: ключ на шкіряному шнурку й зошит Остапа.',ref:'odd:keeperkey'},
  'keeper.key':{topic:'keeper',kind:'obs',known:()=>!!s.f.keyLook&&oddKnown('keeperkey'),text:()=>KEY_LOOK,ref:'odd:keeperkey',img:()=>pxURL('kl:keysk',()=>HI(keeperKeySketch)())},
  'keeper.book':{topic:'keeper',kind:'part',known:()=>!!s.oddRead.keeperbook&&oddKnown('keeperbook'),text:()=>'Остап у зошиті, під замальовкою трьох кіл: '+Q(KL_BOOK_HINT),ref:'odd:keeperbook'},
  'keeper.seam':{topic:'keeper',kind:'obs',known:()=>!!hallP().seam,text:()=>HALL_TXT.seam},
  'keeper.panel':{topic:'keeper',kind:'obs',known:()=>!!hallP().panel,text:()=>HALL_TXT.panelOpen},
  'keeper.keyIn':{topic:'keeper',kind:'fact',known:()=>!!hallP().keyIn,text:()=>'Ключ хранителя підходить до щілини в панелі: з ним кільця обертаються.'},
  'keeper.open':{topic:'keeper',kind:'fact',known:()=>!!hallP().open,text:()=>'Кільця стали на хвилю, зірку й вогонь — засувка відійшла, і в нижній залі відкрився прохід.'}
});

/* ---- після огляду ніші: перехід до вже відомих ключа й нотаток (без нових винагород); повернення — до зали ---- */
function hallNicheLinksHTML(p){
  if(!s.f.cache||!p.niche||klActive(p))return '';
  const L=[oddKnown('keeperkey')?btn('Ключ хранителя','artOpen','keeperkey',{cls:'toggle'}):'',
    oddKnown('keeperbook')?btn('Зошит Остапа','artOpen','keeperbook',{cls:'toggle'}):'',
    topicKnown('keeper')?btn('Нотатки: Сховок хранителя','noteOpen','keeper',{cls:'toggle'}):''].join('');
  return L?`<div class="act hall-niche-links" role="group" aria-label="Знахідки зі сховку">${L}</div>`:'';
}

/* ---- панель механізму (список під сценою): великі кільця, кнопки обох напрямків, перевірка, скидання ---- */
function klRingHTML(p,i,r){
  const now=Date.now(),age=now-KL_FX.at,moving=KL_FX.at&&age<KL_TURN_MS&&KL_FX.ang[i]!=null;
  let ang=KL_FX.ang[i];if(ang==null||((((ang/90)%4)+4)%4)!==r[i])ang=r[i]*90,KL_FX.ang[i]=ang;
  const from=moving&&KL_FX.i>=0?ang-KL_FX.dir*KL_M[KL_FX.i][i]*90:ang;
  const st=`transform:rotate(${ang}deg)`+(moving&&KL_FX.i>=0&&KL_M[KL_FX.i][i]?`;--kl-from:${from}deg;--kl-to:${ang}deg;animation-delay:-${age}ms`:'');
  const cls=moving&&KL_FX.i>=0&&KL_M[KL_FX.i][i]?' kl-turning':'';
  const nm='Кільце '+KL_RN[i];
  return `<div class="kl-ring" role="group" aria-label="${nm}: ${KL_SYM[r[i]]}">
    <div class="kl-rn" aria-hidden="true">${KL_RN[i]}</div>
    <div class="kl-disc"><img class="kl-rot${cls}" style="${st}" src="${pxURL('kl:ring',()=>HI(klRingArt)())}" alt="" aria-hidden="true">
      <img class="kl-mark" src="${pxURL('kl:mark',()=>HI(klMarkArt)())}" alt="" aria-hidden="true"></div>
    <div class="kl-cur" aria-live="polite">${KL_SYM[r[i]]}</div>
    <div class="kl-btns">${btn('↺','klTurn',i+':ccw',{cls:'kl-b',lab:nm+' проти годинникової стрілки'})}${btn('↻','klTurn',i+':cw',{cls:'kl-b',lab:nm+' за годинниковою стрілкою'})}</div></div>`;
}
function klGearHTML(k){
  const age=Date.now()-KL_FX.at,on=KL_FX.at&&age<KL_TURN_MS&&KL_FX.i>=0&&(KL_FX.i===k||KL_FX.i===k+1);
  return `<div class="kl-gear${on?' kl-spin'+(KL_FX.dir>0?'':' kl-back'):''}" style="${on?`animation-delay:-${age}ms`:''}" aria-hidden="true"><img src="${pxURL('kl:gear',()=>HI(klGearArt)())}" alt=""></div>`;
}
function klPanelHTML(p){
  if(!klActive(p))return '';
  const r=klRings(p),links=[oddKnown('keeperbook')?btn('Зошит Остапа','artOpen','keeperbook',{cls:'toggle'}):'',topicKnown('keeper')?btn('Нотатки','noteOpen','keeper',{cls:'toggle'}):''].join('');
  return `<div class="kl" role="region" aria-label="Механізм із трьома кільцями">
    <p class="m">Кільця читаються зліва направо: I, II, III. Знаки: маяк, вогонь, хвиля, зірка.</p>
    <div class="kl-row">${klRingHTML(p,0,r)}${klGearHTML(0)}${klRingHTML(p,1,r)}${klGearHTML(1)}${klRingHTML(p,2,r)}</div>
    ${p.stuck?`<p class="m" role="status">${KL_STUCK}</p>`:''}
    <div class="act">${btn('Перевірити засувку','klCheck','',{cls:'main'})}${btn('Скинути кільця','klReset','',{cls:'toggle'})}${links}</div></div>`;
}
