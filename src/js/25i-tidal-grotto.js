/* ============ ПРИПЛИВНИЙ ГРОТ (P4.7.6, #199) ============
   Мирна дослідницька локальна зона `grotto` під скелями берега. Не плутати з печерою контрабандистів (мапа, бої).
   Відкриття: після огляду калюж знайди соляний слід. Лише після сліду
   на відпливі видно щілину; огляд відкриває сухий виступ за всіх фаз.
   Вода — лише чинний цикл TIDE (tideStage/tideLow/shoreTideLevel/tideCyc), власного таймера немає.
   Виступ, водойма й верхні об'єкти доступні завжди; нижня полиця, її знахідки й повний огляд напису — лише на відпливі,
   перевірка фази — в самій дії (ready). Небезпечний стан один: p.down (на нижній полиці). Коли вода прибуває, grotTick
   повертає на виступ без втрат; reload чи вихід із зони теж знімають p.down.
   Стан: s.localProgress.grotto (огляди, знахідки, xl — виявлене світлом), s.grotFish = {вид: останній tideCyc кидка},
   улов — спільний s.bite з place:'grotto'. Риба й рецепт юшки — 29yb-cave-soup. Арт — 44-tidal-grotto. */
const GROT_SPECIES=['silverfin','shadowfish'],GROT_CHANCE=.3;
// Межі об'єктів сцени в логічних координатах (LZW×LZH); водойма потрібна для справжньої перевірки освітленості.
const GROT_POOL={x:112,y:102,w:72,h:34};
const grotP=()=>s.localProgress?.grotto&&typeof s.localProgress.grotto==='object'?s.localProgress.grotto:{};
const grottoDarkSeen=()=>!!(s.f.grotto&&grotP().visited);
const grotInscSeen=()=>!!grotP().insc;
// Збіг знаків — лише коли явно оглянуто обидва: повний напис у гроті й табличку приладу в кабінеті.
const grotMatch=()=>grotInscSeen()&&!!(s.localProgress?.kstudy&&s.localProgress.kstudy.plate);
const GROT_MATCH='Один зі знаків на камені повторює знак на табличці невідомого приладу. Навряд чи це випадковість.';
const GROT_TXT={
  seam:'Соляний слід обривається біля двох каменів. На повній хвилі б’ються просто між ними. Глянь сюди, коли спаде вода.',
  crack:'Між скелями біля води, там, де щойно стояло море, темніє вузька щілина. Ти протискаєшся кілька кроків — далі прохід ширшає, а знизу чути, як хлюпає вода.',
  intro:'За щілиною — низький грот, куди заходить море. Під склепінням тихо хлюпає вода, на стінах поблискують прожилки, а біля води ледь світяться водорості. Біля входу — сухий кам’яний виступ.',
  ledge:'Виступ біля входу сухий: на камені ні солі, ні водоростей. Сюди вода не сягає навіть на повній.',
  chalk:'Біля краю виступу лежить білий камінь — м’який, крейдяний, лишає слід на пальцях. Ти береш його.',
  chalkAgain:'Там, де лежав крейдяний камінь, лишилася біла пляма.',
  mark:'Ти ведеш крейдою риску на стіні — на рівні сухого виступу. Тепер видно, докуди безпечно.',
  minerals:'Під склепінням — тонкі прожилки, що іскрять, коли на них падає світло. Камінь тут твердий і холодний.',
  algae:'Біля води на стіні — пасма водоростей. Вони ледь світяться блідо-зеленим; у темряві це світіння видно краще.',
  pool:'Кругла водойма в кам’яній чаші. Навіть на відпливі в ній лишається вода.',
  shelfHigh:'Нижню кам’яну полицю зараз заливає вода — видно лише, як над нею ходять хвилі.',
  shelfMid:'Вода ще стоїть над нижньою полицею. Ступати туди небезпечно.',
  shelfLow:'Вода відступила й відкрила нижню кам’яну полицю — мокру, всипану дрібним камінням. Туди можна спуститися.',
  down:'Ти спускаєшся слизькими сходинками на нижню полицю.',
  up:'Ти піднімаєшся назад на сухий виступ.',
  rise:'Вода підступає до нижньої полиці. Ти вчасно піднімаєшся на виступ.',
  stones:'Серед мокрого каміння — мушля, що давно стала каменем.',
  stonesAgain:'Мокре каміння, обточене водою. Більше нічого цікавого.',
  crystal:'У щілині полиці — прозорий кристал із рівними гранями. Ти обережно виламуєш його з каменю.',
  inscHigh:'На гладкій плиті над полицею вирізано знаки. Нижній ряд зараз під водою — видно лише верхній.',
  inscDim:'Борозни знаків проступають на плиті, але без світла на ній їх не роздивитися.',
  insc:'На гладкій плиті над полицею — два ряди вирізаних знаків. Борозни глибокі й рівні, краї стерла вода. Жоден знак не схожий на літеру. Що вони означають — не зрозуміти.',
  passage:'У правій стіні — низький прохід. Його склепіння викладене тесаним каменем, шов до шва. Вода стоїть під самим склепінням навіть на відпливі. Куди він веде — не видно.'
};
// Справжня геометрія: ядро активної плями світла торкається водойми.
const grotLightOnPool=()=>xlActive()&&XL.zone==='grotto'&&xlBoxHit(GROT_POOL,XL.x,XL.y,xlCore(lightNow()));
const grotLightOn=k=>{
  if(!xlActive()||XL.zone!=='grotto')return false;
  const t=xlTargets('grotto').find(t=>t.k===k);
  return !!t&&xlBoxHit(t,XL.x,XL.y,xlCore(lightNow()));
};
function grotPoolText(){
  let t=GROT_TXT.pool;
  if(tideLow()&&grotLightOnPool())t+=' У світлі над дном зблискують срібні спинки дрібних риб.';
  else if(tideStage()==='high'&&!xlActive())t+=' У темній воді біля дна повільно рухається чиясь тінь.';
  else t+=' Вода тут спокійна, лише часом по ній розходяться кола.';
  return t;
}
const grotShelfText=()=>tideLow()?GROT_TXT.shelfLow:tideStage()==='high'?GROT_TXT.shelfHigh:GROT_TXT.shelfMid;
const grotLowHere=p=>tideLow()&&!!p.down;

/* ---- берег: щілина між скелями ---- */
const grotSeamVisible=()=>atShore()&&tideKnown()&&!!s.c.pool&&!s.f.grotSeam&&!s.f.grotto;
const grotCrackVisible=()=>atShore()&&!s.f.grotto&&!!s.f.grotSeam&&tideKnown()&&tideLow();
function grotSeam(){
  if(!grotSeamVisible()||!localCanAct()||s.dlg.length)return false;
  s.f.grotSeam=1;say(GROT_TXT.seam,'world');dirty=1;save();return true;
}
function grotLook(){
  if(!grotCrackVisible()||!localCanAct()||s.dlg.length)return;
  s.f.grotto=1;say(GROT_TXT.crack,'world');dirty=1;save();
}
function grotShoreList(){
  if(grotSeamVisible())return `<div class="act">${btn('Оглянути смугу солі','grotSeam')}</div>`;
  if(grotCrackVisible())return `<div class="act">${btn('Оглянути щілину між скелями','grotLook')}</div>`;
  return s.f.grotSeam&&!s.f.grotto?'<p class="m">Там, де обривається смуга солі, каміння ще під водою.</p>':'';
}

/* ---- риба: один кидок на вид за монотонний цикл ---- */
const grotFishState=()=>s.grotFish&&typeof s.grotFish==='object'&&!Array.isArray(s.grotFish)?s.grotFish:(s.grotFish={});
// Який особливий улов можливий саме зараз. Перехідні фази — жодного.
function grotEligible(){
  if(tideLow()&&grotLightOnPool())return 'silverfin';
  if(tideStage()==='high'&&!xlActive())return 'shadowfish';
  return '';
}
// Кидок лише під час успішного придатного закидання, коли спільний s.bite вільний. Невдача теж фіксує цикл.
function grotRoll(){
  const sp=grotEligible();
  if(!sp||s.bite)return;
  const cyc=tideCyc(),g=grotFishState(),last=g[sp];
  if(Number.isInteger(last)&&cyc<=last)return;
  g[sp]=cyc;
  if(s.f[sp+'Caught']&&Math.random()>=GROT_CHANCE)return;
  s.bite={kind:'species',place:'grotto',species:sp};
  say(sp==='silverfin'?'У світлі над дном метнулася срібна іскра — волосінь здригнулася.':'У темній воді щось важко потягло волосінь униз.','find');
  sfx('fishBite');
}
const grotBite=()=>s.bite?.place==='grotto';
// Фактичне отримання теж займає цикл виду: улов, що чекав із циклу N, забраний у N+1, — це особина циклу N+1.
// Watermark лише зростає (годинник назад не зменшує); інший вид не обмежується; відпускання цикл не змінює.
function grotKeep(){
  const sp=s.bite.species,g=grotFishState(),cyc=tideCyc();
  fishBiteResolve(true);
  if(GROT_SPECIES.includes(sp))g[sp]=Math.max(Number.isInteger(g[sp])?g[sp]:0,cyc);
}
function grotCast(){
  if(localCurrent()!=='grotto'||!grotP().pool||!s.f.rod||grotBite()||onCd('fishing')||!localCanAct())return;
  setCd('fishing',3);add('fish',wolf());s.c.fish++;
  if(s.r.fish<capOf('fish')){const extra=fxAction('fish');if(extra)add('fish',extra)}
  localState('grotto').cast=1;
  sfx('splash');grotRoll();
}

/* ---- зона ---- */
LOCAL_ZONES.grotto={tab:'shore',at:'',parent:'',title:()=>'Припливний грот',
  entry:'Увійти до гроту',entryCalm:1,ready:()=>!!s.f.grotto,backLabel:'На берег',
  entryArt:()=>grotCrackArt(true),entryX:200,entryY:106,
  desc:()=>'Під низьким склепінням хлюпає вода. '+(tideLow()?'Зараз відплив: море відступило й відкрило нижню полицю.':tideStage()==='high'?'Зараз повна вода: море стоїть високо, нижню полицю залило.':'Вода рухається — то прибуває, то відступає.')+' Сухий виступ біля входу безпечний за будь-якої води.',
  background:()=>grottoBg(),
  scenery:p=>grottoScenery(p),exitArt:()=>grotExitArt(),exitY:6,lit:1,
  onEnter:p=>grotOnEnter(p),extra:p=>grotExtra(p),
  objects:{
    ledge:{label:'Оглянути виступ',x:54,y:38,art:seen=>grotLedgeArt(seen),text:GROT_TXT.ledge},
    chalk:{ready:p=>!!p.ledge||!!p.chalk,label:p=>p.chalk?'Оглянути місце біля виступу':'Оглянути білий камінь',x:96,y:37,art:(seen,p)=>grotChalkArt(!!p.chalk),artKey:p=>Number(!!p.chalk),
      text:p=>p.chalk?GROT_TXT.chalkAgain:GROT_TXT.chalk,next:'mark',
      run(p){const again=!!p.chalk;p.chalk=1;say(again?GROT_TXT.chalkAgain:GROT_TXT.chalk,again?'world':'find')}},
    // Одним каменем — одна позначка; вона лишається на стіні назавжди.
    mark:{label:'Позначити крейдою безпечний рівень',ready:p=>!!p.chalk&&!p.mark,run(p){p.mark=1;say(GROT_TXT.mark,'world')}},
    minerals:{ready:p=>!!p.mark||!!p.minerals,label:'Оглянути прожилки під склепінням',x:140,y:12,art:seen=>grotMineralArt(seen),text:GROT_TXT.minerals},
    algae:{ready:p=>!!p.pool||!!p.algae,label:'Оглянути водорості',x:173,y:52,art:seen=>grotAlgaeArt(seen),text:GROT_TXT.algae,
      run(p){p.algae=1;say(GROT_TXT.algae,'world');blueCompare()}},
    pool:{ready:p=>!!p.ledge||!!p.pool,label:'Оглянути водойму',x:GROT_POOL.x,y:GROT_POOL.y,art:seen=>grotPoolArt(seen),text:()=>grotPoolText()},
    // Закидання — штатна дія вудки з тим самим cooldown; особливий улов вирішує grotRoll.
    cast:{label:'Закинути вудку',ready:p=>!!p.pool&&!!s.f.rod&&!grotBite(),x:90,y:70,art:()=>grotRodArt(false),artKey:()=>0,
      cd:'fishing',cs:3,opts:()=>({cls:'grot-rod',idle:'i-sway',inner:'<i class="bob" aria-hidden="true"></i>'}),run:()=>grotCast()},
    catch:{label:()=>fishBiteLabel()+': витягнути',ready:()=>grotBite(),x:90,y:70,art:()=>grotRodArt(true),artKey:()=>1,
      opts:()=>({cls:'grot-rod rod-catch',inner:'<i class="bob" aria-hidden="true"></i>'}),run(){if(grotBite())grotKeep()}},
    release:{label:'Відпустити',ready:()=>grotBite(),run(){if(grotBite())fishBiteResolve(false)}},
    shelf:{label:'Оглянути нижню полицю',ready:p=>(!!p.mark||!!p.shelf)&&!p.down&&!(p.shelf&&tideLow()),x:196,y:108,art:()=>grotShelfArt(),artKey:()=>0,
      text:()=>grotShelfText(),next:'down',run(p){p.shelf=1;say(grotShelfText(),'world')}},
    down:{label:'Спуститися на нижню полицю',ready:p=>!!p.shelf&&tideLow()&&!p.down,x:196,y:108,art:()=>grotShelfArt(),artKey:()=>0,
      next:'stones',run(p){p.down=1;say(GROT_TXT.down,'world')}},
    up:{label:'Піднятися на виступ',ready:p=>!!p.down,x:193,y:70,art:()=>grotStepsArt(),
      run(p){delete p.down;say(GROT_TXT.up,'world')}},
    stones:{label:'Оглянути каміння на полиці',ready:p=>grotLowHere(p),x:250,y:104,art:(seen)=>grotStonesArt(!!s.odd.gshell),artKey:()=>Number(!!s.odd.gshell),
      text:()=>s.odd.gshell?GROT_TXT.stonesAgain:GROT_TXT.stones,
      run(p){p.stones=1;if(s.odd.gshell){say(GROT_TXT.stonesAgain,'world');return}odd('gshell',GROT_TXT.stones)}},
    crystal:{label:'Узяти прозорий кристал',ready:p=>!!p.xl?.crystal&&grotLowHere(p)&&!p.crystal,x:228,y:100,art:()=>grotCrystalArt(),
      found:'Світло вихоплює в щілині полиці прозорі грані.',
      run(p){if(p.crystal)return;p.crystal=1;giveI('gcrystal');say(GROT_TXT.crystal+` ${I(IT.gcrystal.n)} — у торбі.`,'find');chronRec(grotRec('crystal'))}},
    // Напис: зачіпку видно завжди; світло на відпливі виявляє плиту; огляд — за фазою, повний лише у світлі на відпливі.
    insc:{label:'Роздивитися знаки на плиті',ready:p=>!!p.xl?.insc,x:208,y:46,art:()=>grotInscArt(),artKey:()=>0,
      found:'Світло лягає на гладку плиту над полицею — на ній вирізані знаки.',
      text:p=>p.insc?GROT_TXT.insc:p.inscTop?GROT_TXT.inscHigh:'',obsReady:p=>!!(p.insc||p.inscTop),
      run(p){
        if(tideLow()&&grotLightOn('insc')){const first=!p.insc;p.insc=1;say(GROT_TXT.insc,'world');if(first)chronRec(grotRec('insc'));grotMatchCheck();medCompare();return}
        if(!tideLow()){p.inscTop=1;say(GROT_TXT.inscHigh,'world');return}
        say(GROT_TXT.inscDim,'world');
      }},
    passage:{ready:p=>!!p.stones||!!p.passage,label:'Оглянути затоплений прохід',x:282,y:66,art:seen=>grotPassageArt(seen),text:GROT_TXT.passage}
  }};
XL_ZONES.grotto={
  areas:[{n:'біля виходу',x:0,y:0,w:60,h:44},{n:'над сухим виступом',x:0,y:44,w:110,h:40},{n:'під склепінням',x:110,y:0,w:90,h:56},
    {n:'над водоймою',x:90,y:84,w:100,h:66},{n:'біля водоростей',x:180,y:56,w:30,h:46},{n:'на стіні над полицею',x:200,y:30,w:76,h:66},
    {n:'над нижньою полицею',x:190,y:96,w:86,h:54},{n:'біля затопленого проходу',x:276,y:0,w:44,h:150},{n:'у темряві під стелею',x:60,y:0,w:50,h:44}],
  look:['ledge','chalk','minerals','algae','pool','shelf','stones','passage'],
  details:{
    insc:{kind:'inspect',cue:'На стіні над полицею в світлі проступають рівні борозни.',ready:()=>!!grotP().shelf&&tideLow()},
    crystal:{kind:'plain',cue:'У щілині полиці в світлі щось ледь блищить.',ready:()=>tideLow()&&!!grotP().down&&!grotP().crystal}
  }};
LOCAL_OUTDOOR_ACTIONS.add('grotLook');
LOCAL_OUTDOOR_ACTIONS.add('grotSeam');

const GROT_REC={zone:{k:'disc',n:'Припливний грот',d:'Між скелями берега на відпливі відкрилася щілина, а за нею — грот, куди заходить море.',img:null,mj:1,ref:'zone:grotto'},
  crystal:{k:'find',n:'Прозорий кристал',d:'Знайдено на нижній полиці припливного гроту.',img:{t:'icon',id:'gcrystal'},ref:'grot:crystal'},
  insc:{k:'find',n:'Знаки на плиті в гроті',d:'Над нижньою полицею гроту вирізано два ряди незрозумілих знаків.',img:null,ref:'grot:insc'}};
const grotRec=k=>GROT_REC[k];
function grotChronRecs(){const p=grotP(),L=[];if(grottoDarkSeen())L.push(GROT_REC.zone);if(p.crystal)L.push(GROT_REC.crystal);if(p.insc)L.push(GROT_REC.insc);return L}
function grotMatchCheck(){
  if(!grotMatch()||s.mom.some(m=>m.ref==='note:grotto'))return;
  say(GROT_MATCH,'world');chronNote('grotto');
}
function grotOnEnter(p){
  delete p.down;
  if(p.intro)return;
  p.intro=1;chronRec(GROT_REC.zone);
  dlg({k:'find',title:'Припливний грот',body:`<p>${GROT_TXT.intro}</p>`});
}
function grotExtra(p){
  let h='';
  if(!p.ledge)h+='<p class="m">Спершу роздивись, де тут можна стояти, коли прибуде вода.</p>';
  else if(p.chalk&&!p.mark)h+='<p class="m">Білий камінь лишає слід. Ним можна позначити межу сухого виступу.</p>';
  if(grotBite())h+=`<p class="m" role="status">${s.bite.species&&s.f[s.bite.species+'Caught']?'На гачку знову печерна риба.':'На гачку — щось незнайоме.'} Улов почекає, поки ти його забереш.</p>`;
  if(p.down)h+='<p class="m">Ти на нижній полиці. Коли вода почне прибувати, доведеться піднятися.</p>';
  if(p.mark)h+='<p class="m">На стіні біліє твоя крейдяна риска — рівень сухого виступу.</p>';
  if(s.odd.gshell)h+=`<div class="act grot-found" role="group" aria-label="Знайдене тут">${btn(OD.gshell.n,'artOpen','gshell',{cls:'toggle'})}</div>`;
  return h;
}
// Вода прибуває, гравець пішов із зони чи гра завантажилась не на відпливі — повернення на виступ без втрат.
function grotTick(){
  const p=s.localProgress?.grotto;
  if(p&&typeof p==='object'&&p.down&&!(localCurrent()==='grotto'&&tideLow())){
    const here=localCurrent()==='grotto';delete p.down;
    if(here){say(GROT_TXT.rise,'world');if(xlActive())xlScan()}
    dirty=1;save();
  }
  grotMatchCheck();
}

/* ---- предмети й знахідки ---- */
Object.assign(IT,{
  gcrystal:{n:'Прозорий кристал',ic:'*',d:'Чистий, з рівними гранями; крізь нього світло розкладається на смуги. Для чого він — поки невідомо.'},
  silverfin:{n:'Сріблянка',ic:'~',d:'Дрібна риба зі срібною лускою з водойми гроту. Інгредієнт для кухні.'},
  shadowfish:{n:'Тіньовик',ic:'~',d:'Темна риба з глибини гротової водойми. Інгредієнт для кухні.'}
});
Object.assign(ICO,{
  gcrystal:['............','.....7......','....767.....','...76567....','...75657....','..765567....','..756657....','...7667.....','....77......','............','............','............'],
  silverfin:['............','............','............','...677......','..6777676.7.','.567776777..','.5667767776.','..556666.7..','...555......','............','............','............'],
  shadowfish:['............','............','.......1....','...1122..1..','..1222321.1.','.11232222111','.1222222211.','..112111..1.','....11......','............','............','............'],
  gshell:['............','............','....aaa.....','...a999a....','..a9a9a9a...','..a99999a...','..a9a9a9a...','...a999a....','....aaa.....','.....a......','............','............']
});
Object.assign(ILD,{gcrystal:IT.gcrystal.d,silverfin:IT.silverfin.d,shadowfish:IT.shadowfish.d});
Object.assign(OD,{gshell:{xp:0,n:'Скам’яніла мушля',d:'Колись жива мушля стала каменем: смужки на стулці ще видно, але вона важка й холодна. Таких на березі не знайти.'}});
ODI.gshell='gshell';
SHELF_SECT.find(x=>x.id==='shore').ids.push('gshell');

/* ---- нотатки «Припливний грот» ---- */
NOTE_TOPICS.push({id:'grotto',n:'Припливний грот'});
TOPIC_ITEMS.grotto=['gshell'];
Object.assign(CLUE,{
  'grotto.ledge':{topic:'grotto',kind:'obs',known:()=>!!grotP().ledge,text:()=>GROT_TXT.ledge},
  'grotto.mark':{topic:'grotto',kind:'obs',known:()=>!!grotP().mark,text:()=>'На стіні гроту крейдою позначено рівень сухого виступу — докуди безпечно за будь-якої води.'},
  'grotto.shelf':{topic:'grotto',kind:'obs',known:()=>!!grotP().shelf,text:()=>'Нижня кам’яна полиця відкривається лише на відпливі; на повній воді її заливає.'},
  'grotto.pool':{topic:'grotto',kind:'obs',known:()=>!!grotP().pool,text:()=>GROT_TXT.pool},
  'grotto.algae':{topic:'grotto',kind:'obs',known:()=>!!grotP().algae,text:()=>GROT_TXT.algae},
  'grotto.minerals':{topic:'grotto',kind:'obs',known:()=>!!grotP().minerals,text:()=>GROT_TXT.minerals},
  'grotto.silverfin':{topic:'grotto',kind:'obs',known:()=>!!s.f.silverfinCaught,text:()=>'Сріблянка трапилася на відпливі, коли світло лягало на водойму.'},
  'grotto.shadowfish':{topic:'grotto',kind:'obs',known:()=>!!s.f.shadowfishCaught,text:()=>'Тіньовик узявся на повній воді, у темряві.'},
  'grotto.crystal':{topic:'grotto',kind:'obs',known:()=>!!grotP().crystal,text:()=>'На нижній полиці у щілині каменю знайшовся прозорий кристал.'},
  'grotto.inscFound':{topic:'grotto',kind:'found',known:()=>!!grotP().xl?.insc&&!grotP().insc&&!grotP().inscTop,text:()=>'Плита зі знаками над нижньою полицею.'},
  'grotto.inscTop':{topic:'grotto',kind:'obs',known:()=>!!grotP().inscTop&&!grotP().insc,text:()=>'На плиті над нижньою полицею вирізано знаки; нижній ряд закриває вода.'},
  'grotto.insc':{topic:'grotto',kind:'obs',known:()=>grotInscSeen(),text:()=>GROT_TXT.insc,img:()=>pxURL('grot:inscsk',()=>HI(grotInscSketch)()),iw:128,ih:92},
  'grotto.passage':{topic:'grotto',kind:'obs',known:()=>!!grotP().passage,text:()=>GROT_TXT.passage},
  'grotto.match':{topic:'grotto',kind:'fact',known:()=>grotMatch(),text:()=>GROT_MATCH},
  'legacy.match':{topic:'legacy',kind:'fact',known:()=>grotMatch(),text:()=>GROT_MATCH}
});
CHRON_REF.grot={valid:id=>id==='crystal'?!!grotP().crystal:id==='insc'?grotInscSeen():false,topic:()=>'grotto'};

/* ---- санітизація (без міграцій старих версій) ---- */
const GROT_FLAGS=['visited','intro','ledge','chalk','mark','minerals','algae','pool','cast','shelf','down','stones','crystal','insc','inscTop','passage'];
function grotSanitize(){
  if(s.f.grotto)s.f.grotto=1;
  const p=s.localProgress?.grotto;
  if(p&&typeof p==='object'&&!Array.isArray(p)){
    if(!s.f.grotto){for(const k of Object.keys(p))delete p[k]}
    for(const k of GROT_FLAGS)if(k in p){if(p[k])p[k]=1;else delete p[k]}
    if(p.mark&&!p.chalk)p.chalk=1;
    if(p.down&&!tideLow())delete p.down;
    for(const k of ['insc','crystal'])if(p[k]&&!p.xl?.[k])p.xl={...(p.xl||{}),[k]:1};
  }
  const g=s.grotFish,ok={};
  if(g&&typeof g==='object'&&!Array.isArray(g))for(const k of GROT_SPECIES)if(Number.isInteger(g[k])&&g[k]>=0)ok[k]=g[k];
  s.grotFish=ok;
  // Один спільний улов: місце й вид мають відповідати одне одному.
  const b=s.bite;
  if(b&&typeof b==='object'){
    if(!own(FISH_SPOTS,b.place))b.place='shore';
    if(b.place==='grotto'&&(!s.f.grotto||b.kind!=='species'||!GROT_SPECIES.includes(b.species)))s.bite=null;
    else if(b.place!=='grotto'&&b.kind==='species'&&GROT_SPECIES.includes(b.species))s.bite=null;
  }
}
FISH_SPOTS.grotto={name:'Водойма в гроті',species:''};
