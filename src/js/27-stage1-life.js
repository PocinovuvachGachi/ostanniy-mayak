/* ============ ЕТАП I: ЖИТТЯ ОСТРІВЦЯ МІЖ ВЕЛИКИМИ ПОДІЯМИ ============
   Заповнює провали етапу I маленькими подіями, які щось відкривають або пояснюють:
   - сліди з моря після пацюків: попередження про утоплеників, Зиновій вчить варити юшку (лікує в бою);
   - тюлень на відпливі: погодуй — і він щоразу на відпливі приносить щось із глибини, де затонув «Мартин»;
     речі з «Мартина» складаються в набір (талант), а Зиновій прощається зі своїм кораблем;
   - вогник за протокою після облоги: хтось на Причалі бачить маяк; Горпина впізнає брата Мирона. */
IT.soup={n:'Юшка Зиновія',ic:'(~)',use:'regen',regen:[24,120],d:'Відновлює до 24 здоров’я за 120 с поза боєм.'};
ICO.soup=['............','............','..7.7.7.....','...7.7.7....','............','.dddddddddd.','.dHHHHHHHHd.','..dHHHHHHd..','..ddddddddd.','...dddddd...','....dddd....','............'];

/* Речі з «Мартина»: журнал із трюму та три речі, які приносить тюлень */
Object.assign(OD,{
  mplate:{n:'Дошка з назвою',d:'Облуплена дошка з борту: «…АРТИН». Літери колись були золоті.',src:'seal',set:'martin'},
  mbell:{n:'Язичок суднового дзвона',d:'Мідний, позеленілий. На «Мартині» ним відбивали склянки кожні пів години.',src:'seal',set:'martin'},
  mladle:{n:'Черпак кока',d:'Дерев’яний черпак, на держаку вирізана рибка. Хтось дуже ним дорожив.',src:'seal',set:'martin'}});
OD.logpage.set='martin';
Object.assign(ODI,{mplate:'o_plate',mbell:'o_clapper',mladle:'o_ladle'});
OSET.martin={n:'Речі з «Мартина»',gain:()=>{s.h.fp=(s.h.fp||0)+1;s.f.martinSet=1},gt:'+1 талант до вибору',
  after:()=>dlg({k:'story',title:'Прощання з «Мартином»',img:{t:'face',id:'zinovii'},body:`<p>Зиновій довго тримає в руках свій черпак. ${Q('Двадцять років я варив на «Мартині». Нехай хоч речі його будуть біля вогню')}. Він ставить їх на полицю, поруч одну з одною, і вперше відтоді, як прийшов, усміхається.</p>`})};

const MARTIN_LADLE_LABEL='Показати черпак Зиновію';
const MARTIN_LADLE_Q='Оцю рибку вирізав наш стерновий. Казав, що в шторм навіть на юшку треба мати свого стернового';
const martinLadleReady=()=>!!(s.f.zinovii&&s.odd.mladle&&!s.f.martinLadleStory);
OD.mladle.show={label:MARTIN_LADLE_LABEL,act:'martinLadle',ready:martinLadleReady};
OD.mladle.btns=()=>martinLadleReady()?[
  ['Продовжити','dlgok'],
  [MARTIN_LADLE_LABEL,'martinLadle','find']
]:undefined;
function martinLadleTalk(fromFind){
  if(!martinLadleReady()||(fromFind?s.dlg[0]?.odd!=='mladle':s.dlg.length>0))return;
  s.f.martinLadleStory=1;
  const opening=s.f.martinSet&&!fromFind
    ? 'Зиновій підходить до полиці, де вони лишили речі після прощання з «Мартином». Бере черпак і обертає держак до світла.'
    : 'Зиновій бере черпак і обертає держак до світла.';
  const story={k:'story',title:'Рибка на держаку',img:{t:'face',id:'zinovii'},
    body:`<p>${opening} ${Q(MARTIN_LADLE_Q)}.</p><p>Він витирає з дерева сіль рукавом і кладе черпак назад на полицю.</p>`};
  if(fromFind){s.dlg[0]=story;dirty=1}
  else dlg(story);
}

const MARTIN_LOG_LABEL='Показати сторінку Зиновію';
const martinLogLabel=()=>s.oddRead.logpage?MARTIN_LOG_LABEL:'Прочитати сторінку разом із Зиновієм';
const MARTIN_LOG_MARGIN='На полях проступають дві нерівні лінії, від намальованого борту до дверей камбуза.';
const MARTIN_LOG_Q='Боцманів почерк. Він усе занотовував, навіть коли здавалося, що то дрібниця.';
const martinLogReady=()=>!!(s.odd.logpage&&s.f.zinovii&&!s.f.martinLogStory);
OD.logpage.show={label:martinLogLabel,act:'martinLog',ready:martinLogReady};
OD.logpage.btns=()=>[
  ['Прочитати сторінку','dlgok'],
  ...(martinLogReady()?[[martinLogLabel(),'martinLog','find']]:[])
];
function martinLogTalk(fromFind){
  if(!martinLogReady()||(fromFind?s.dlg[0]?.odd!=='logpage':s.dlg.length>0))return;
  s.f.martinLogStory=1;readOddDocument('logpage');
  s.f.martinLogHeardTracks=s.f.tracks?1:0;
  const memory=martinLogMemory(s.f.martinLogHeardTracks);
  const story={k:'story',title:'На полях журналу',img:{t:'face',id:'zinovii'},
    body:`<p>Зиновій нахиляє аркуш до вогню. ${MARTIN_LOG_MARGIN}</p><p>${Q(MARTIN_LOG_Q+' '+memory)}.</p>`};
  if(fromFind){s.dlg[0]=story;dirty=1}
  else dlg(story);
}
const martinLogMemory=sawTracks=>sawTracks
    ? 'Пам’ятаєш сліди біля маяка? Коли ми їх побачили, я впізнав той холодний пісок. На «Мартині» він лежав біля дверей камбуза.'
    : 'Отут він приписав: «Палуба суха, а біля дверей пісок». Ми тоді ще не знали, звідки той пісок';

Object.assign(SHF,{
  tracks:{n:'Сліди на мокрому піску',npc:1,tip:'Натисни, щоб роздивитися.',pos:[88,90],
    d:'Від самої води до маяка тягнуться сліди босих ніг.',once:1,
    ok:()=>!!s.f.rats&&Date.now()-(s.ratsT||0)>5*60000,
    go(){s.f.tracks=1;s.tracksT=Date.now();xp(10);if(typeof kitTick==='function')kitTick();
      dlg({k:'story',title:'Сліди з моря',img:{t:'face',id:'zinovii'},body:`<p>Сліди босих ніг виходять із води, обходять маяк колом — і повертаються в море. Пісок у них холодний, мов зимовий.</p><p>Зиновій блідне. ${Q('Так було й на «Мартині». Спершу мокрі сліди на палубі. Потім — вони самі. Не підходь до них близько, хранителю: хто дасть себе схопити, того тягнуть у воду')}.</p><p>${Q('Як прийдуть — тобі знадобиться сила. Бережи припаси, хранителю')}.</p>`})},
    art(b){for(let k=0;k<6;k++){const x=3+k*4.4,y=17-k*2.2+(k%2?2:0);hiRect(b,x,y,3,4,(i,j,px,py)=>((px-x-1.5)/1.2)**2+((py-y-2)/1.8)**2<=1?'D':'')}}},
  seal:{n:'Тюлень на камені',npc:1,tip:'Натисни, щоб покласти йому риби (5).',pos:[194,49],
    d:'На мокрому камені вигрівається тюлень. Дивиться на тебе, на рибу — і знову на тебе.',once:1,gap:180,
    lowWater:true,returnNextLow:true,ok:()=>!!s.f.horpyna,
    go(){if((s.r.fish||0)<5){say('Тюлень дивиться на порожні руки, пирхає й пірнає. Може, ще повернеться — з рибою було б легше.','world');s.shfT.seal=Date.now();return}
      s.r.fish-=5;s.f.seal=1;s.sealCyc=tideCyc();xp(10);
      dlg({k:'story',title:'Бурштин',img:{t:'scene',id:'shore'},body:`<p>Тюлень бере рибу з твоїх рук обережно, наче пес. Петрик сміється й одразу дає йому ім’я: <b>Бурштин</b> — за очі.</p><p>Горпина хитає головою: ${Q('Тюлені пам’ятають добро. Він тепер приходитиме, щойно вода спаде. І принесе щось — вони завжди щось приносять')}.</p>`,gains:['Бурштин приходить на відпливі']})},
    art:b=>sealArt(b,0)},
  sealgift:{n:'Бурштин повернувся',npc:1,tip:'Натисни, щоб подивитися, що він приніс.',pos:[194,49],
    d:'Тюлень лежить на камені, а перед ним — щось мокре й блискуче.',
    lowWater:true,returnNextLow:true,ok:()=>!!s.f.seal&&tideCyc()!==s.sealCyc,
    go(){s.sealCyc=tideCyc();s.c.seal=(s.c.seal||0)+1;add('fish',2);xp(4);
      if(typeof collFind==='function'&&collFind('seal'))return;
      if(typeof collFind==='function'&&Math.random()<.3&&collFind('pool'))return;
      const g=[['scrap',6,'іржавий цвях і пряжку'],['oil',2,'щільно закорковану флягу з олією'],['fish',4,'ще трохи риби — собі не лишив']][s.c.seal%3];add(g[0],g[1]);
      say(`Бурштин приніс ${g[2]}. Петрик чухає йому за вухом.`,'find')},
    art:b=>sealArt(b,1)},
  signal:{n:'Вогник за протокою',npc:1,tip:'Натисни, щоб відповісти вогнем.',pos:[66,12],
    d:'По той бік протоки, де темніють хати, хтось розмахує ліхтарем: три рази, пауза, ще три.',once:1,
    ok:()=>{if(!s.f.siege1)return false;s.sigT=s.sigT||Date.now();return Date.now()-s.sigT>3*60000},
    go(){s.f.signal=1;xp(12);
      dlg({k:'story',title:'Вогник за протокою',img:{t:'face',id:'horpyna'},body:`<p>Ти береш жарину з вогнища й тричі ведеш нею з галереї. По той бік протоки ліхтар завмирає — і відповідає: три рази, пауза, ще три. Там живі люди, і вони бачать маяк.</p><p>Горпина стискає поруччя. ${Q('Так у нас кличуть човни додому. Так завжди махав мій брат, Мирон. Він рибалить на Причалі… Він живий')}.</p>${(s.ford||{}).lamp?'':`<p>${Q('Доведи брід до кінця, хранителю. Я мушу його побачити')}.</p>`}`,gains:['На Причалі живуть люди']})},
    art(b){hiRect(b,9,3,12,12,(i,j,x,y)=>{const d=Math.hypot(x-15,y-9);return d<1.3?'I':d<2.6?'J':d<4.5&&hh2(i,j)<.45?'h':''})}}});
/* тюлень: малюнок — sealArt у 44-amber.js (P4.6.6e): 0 — насторожений, 1 — з дарунком */
