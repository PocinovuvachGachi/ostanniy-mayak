/* Ятері Горпини (P4.6.6c, #181; дизайн #175, рішення 26–31, 35).
   Вдосконалення: одноразово після робочого місця (s.nh.trapUp), 50 плавника + 15 брухту, +10% до ятерів поверх +10%
   за переселення — обидва від спільної бази (×1,2, а не ×1,21), у єдиному trapsRate.
   Особливий улов: один спільний збережений слот s.trapCatch для всіх ятерів.
     cyc   — останній розглянутий цикл припливу (tideCyc, 15 хв); на кожен цикл — щонайбільше один результат, і невдача теж;
     pend  — {k,q} улов, що чекає (k: fish|flounder|cod|mussel|scrap|bottle), або null;
     n     — скільки особливих уловів гравець справді забрав; b — пляшку забрано (технічний ID предмета msgbottle).
   Жеребкування — лише на переході до нового циклу, результат одразу зберігається: reload, перерендер чи повторний вхід
   нічого не перекидають. Ретро-черги немає: після повернення — щонайбільше один результат для поточного циклу.
   Перший цикл після вдосконалення (чи після першого знайомства з припливом) — базовий, без кидка.
   Слот зайнятий або ятері не працюють (не збудовано / пошкоджено) — цикл минає без нового улову, наявний не губиться.
   П’ятий забраний улов — гарантовано пляшка з посланням (одна на гру); блок d відкриє, що в ній. Числа пробні до P4.10. */
const TRAP_UP_COST={wood:50,scrap:15};
const TRAP_UP_BONUS=0.1;            // рішення 26: +10% поверх +10% за хатину, від спільної бази
const TRAP_CATCH_P=0.5;             // рішення 27: шанс на цикл припливу
const TRAP_BOTTLE_AT=5;             // рішення 35: п’ятий забраний особливий улов
// Рішення 35: 48/20/15/10/7 (колишні 3% пляшки додано до звичайної риби).
const TRAP_DIST=[[.48,'fish'],[.68,'flounder'],[.83,'cod'],[.93,'mussel'],[1,'scrap']];
const trapsUpgraded=()=>!!nh().trapUp;
const trapsMult=()=>1+(nhSettled()?NH_TRAPS-1:0)+(trapsUpgraded()?TRAP_UP_BONUS:0);
const trapsWork=()=>(s.b.traps||0)>0&&!(s.dmgB||{}).traps;

/* ---- вдосконалення ---- */
const trapUpReady=()=>horpynaPresent()&&!!nh().work&&(s.b.traps||0)>=1&&!trapsUpgraded();
const trapUpContext=()=>s.tab==='home'&&!!s.f.looked&&!s.at&&(!localCurrent()||localCurrent()==='hut')&&localCanAct()&&!s.dlg.length;
function trapUp(){
  if(!trapUpReady()||!trapUpContext())return false;
  if(!afford(TRAP_UP_COST)){say('Бракує матеріалів: '+nhCostPlain(TRAP_UP_COST)+'.','info');return false}
  pay(TRAP_UP_COST);nh().trapUp=1;
  const T=trapCatch();T.cyc=trapCatchCycle();          // поточний цикл — базовий: перший кидок на наступному
  dlg({k:'story',title:'Ятері Горпини',img:{t:'face',id:'horpyna'},
    body:`<p>${P('Горпина')} витягає ятері на пісок і довго крутить кожен у руках. ${Q('Хто ж так в’яже? Вічко завелике, обруч розсохся. Риба заходить і виходить, як до себе додому')}.</p>`+
      `<p>До вечора вона перебирає сіть наново: дрібніше вічко, обручі з просмоленої лози, а на мотузку — поплавці з кори, щоб видно було з берега. ${P('Петрик')} фарбує поплавці вохрою, а заразом і собі носа.</p>`+
      `<p>${Q('Тепер ловитимуть як слід. А після доброго припливу, дивись, і щось краще за дрібноту принесуть')}.</p>`,
    gains:['Ятері ловлять ще на 10% більше риби','Після припливу в ятерях часом буває особливий улов']});
  say('Горпина перебрала ятері.','build');
  save();return true;
}

/* ---- особливий улов: стан ---- */
const TRAP_KINDS=['fish','flounder','cod','mussel','scrap','bottle'];
const trapCatch=()=>{const t=s.trapCatch;return t&&typeof t==='object'&&!Array.isArray(t)?t:(s.trapCatch={cyc:null,pend:null,n:0,b:0})};
// Цикл, у якому можна кидати, або null (приплив ще не відомий чи йде знайомство з ним).
const trapCatchCycle=(now=Date.now())=>tideKnown()&&!s.f.tideIntro?tideCyc(now):null;
const trapBottleTaken=()=>!!(trapCatch().b||has('msgbottle'));
function loadTrapCatch(){
  const t=s.trapCatch;
  if(t==null){if(has('msgbottle'))s.trapCatch={cyc:null,pend:null,n:TRAP_BOTTLE_AT,b:1};return}
  const o={cyc:Number.isInteger(t?.cyc)&&t.cyc>=0?t.cyc:null,pend:null,
    n:Number.isInteger(t?.n)&&t.n>=0?Math.min(t.n,9999):0,b:t?.b||has('msgbottle')?1:0};
  const p=t?.pend;
  if(p&&TRAP_KINDS.includes(p.k)){
    const q=p.k==='fish'?(Number.isInteger(p.q)&&p.q>=3&&p.q<=5?p.q:3):p.k==='scrap'?(p.q===2||p.q===3?p.q:2):1;
    if(!(p.k==='bottle'&&o.b))o.pend={k:p.k,q};    // друга пляшка неможлива
  }
  s.trapCatch=o;
}
// Що лежить у ятері: при n=4 і ще не забраній пляшці — пляшка; інакше розподіл рішення 35. r — випадкове [0,1).
function trapCatchRoll(n,bottle,r,r2){
  if(n===TRAP_BOTTLE_AT-1&&!bottle)return{k:'bottle',q:1};
  const k=TRAP_DIST.find(([p])=>r<p)[1];
  return{k,q:k==='fish'?3+Math.min(2,Math.floor(r2*3)):k==='scrap'?2+Math.min(1,Math.floor(r2*2)):1};
}
// Перехід циклу: щонайбільше один кидок на цикл, лише для поточного; результат зберігається одразу.
function trapCatchTick(){
  if(!trapsUpgraded())return false;
  const cyc=trapCatchCycle(),T=trapCatch();
  // Цикл лише зростає (епоха після знайомства з припливом не рухається). Якщо годинник пристрою відвели назад,
  // нічого не перекидаємо й не скидаємо: інакше той самий цикл можна було б розіграти вдруге (аудит P4.6.6f).
  if(cyc==null||T.cyc===cyc||T.cyc!=null&&cyc<T.cyc)return false;
  const first=T.cyc==null;T.cyc=cyc;
  if(!first&&!T.pend&&trapsWork()&&Math.random()<TRAP_CATCH_P){
    T.pend=trapCatchRoll(T.n,T.b,Math.random(),Math.random());
    say('Ятері важко хитаються на воді. Здається, там щось більше за звичайну рибу.','find');
  }
  dirty=1;save();return true;
}
const trapCatchName=p=>p.k==='fish'?`${RN.fish} ×${p.q}`:p.k==='scrap'?`${RN.scrap} ×${p.q}`:IT[p.k==='bottle'?'msgbottle':p.k].n;
const trapFishRoom=()=>Math.max(0,Math.floor(capOf('fish')-s.r.fish));
// Скільки місця бракує (лише для риби; решта не має меж складу).
const trapCatchShort=p=>p&&p.k==='fish'?Math.max(0,p.q-trapFishRoom()):0;
const trapCatchHere=()=>s.tab==='home'&&!!s.f.looked&&!s.at&&!localCurrent()&&localCanAct()&&!s.dlg.length;
function trapCatchTake(){
  const T=trapCatch(),p=T.pend;
  if(!p||!trapCatchHere())return false;
  const short=trapCatchShort(p);
  if(short){say(`Кошик для риби повний. Звільни місце ще для ${short} риби — улов почекає в ятері.`,'info');return false}
  T.pend=null;T.n++;
  if(p.k==='fish'||p.k==='scrap')add(p.k,p.q);
  else if(p.k==='bottle'){T.b=1;giveI('msgbottle',1)}
  else{giveI(p.k,1);if(p.k==='mussel')s.f.musselGathered=1}  // як і чинне правило завантаження: мідії в торбі = зібрані
  if(popB==='traps'||popB==='trapcatch')popB='';
  if(p.k==='bottle')dlg({k:'story',title:'Пляшка з посланням',img:{t:'icon',id:'msgbottle'},
    body:`<p>Серед водоростей у ятері — темна пляшка, заткнута корком і залита смолою. Крізь скло видно згорнутий папір.</p>`+
      `<p>${P('Петрик')} уже тут як тут: ${Q('Ого! Це ж пляшка з посланням! Тільки не відкривай без мене, гаразд? Я хочу першим подивитися')}.</p>`+
      `<p>Ти загортаєш пляшку в ганчірку й ховаєш у торбу. Хай почекає на Петрика.</p>`,
    gains:[IT.msgbottle.n]});
  else say(`Особливий улов з ятерів: ${trapCatchName(p)}.`,'find');
  save();return true;
}

/* ---- пляшка: окремий ID, лише зберігається для блоку d ---- */
IT.msgbottle={n:'Пляшка з посланням',ic:'(!)',d:'Темна пляшка, залита смолою. Усередині — згорнутий папір. Петрик просив не відкривати без нього.'};
ILD.msgbottle='Знайшлася в ятері Горпини. Пляшка лишається в тебе — Петрик хоче подивитися, що всередині, разом із тобою.';
ICO.msgbottle=['............','.....dd.....','.....cc.....','.....SS.....','....RSSR....','...RSUSRR...','...RUOOSR...','...RSOOSR...','...RSSSSR...','...RRSSRR...','....RRRR....','............'];

/* ---- що показують картки й список ---- */
function trapsPopExtra(){
  if(!(s.b.traps||0))return '';
  let h='';
  if(trapsUpgraded())h+=`<p class="m">Горпина перебрала ятері: дрібніше вічко, поплавці з кори.${ih('Ятері ловлять на 10% більше риби. Після кожного припливу (раз на 15 хв) у них може бути особливий улов — він чекає, поки ти його забереш, і новий не з’явиться, доки не забереш наявний.')}</p>`;
  else if(trapUpReady())h+=`<p class="m">Горпина каже, що ятері можна перев’язати краще.</p><div class="act">${trapUpButton()}</div>`;
  const p=trapCatch().pend;
  if(p){const short=trapCatchShort(p);
    h+=`<div class="tdet trap-catch"><b>Особливий улов</b><p class="m">У ятері щось велике б’ється між обручами.${short?` Кошик для риби повний: звільни місце ще для ${short} риби.`:''}</p><div class="act">${trapCatchButton()}</div></div>`}
  return h;
}
const trapUpButton=()=>btn('Вдосконалити ятері','trapUp','',{ok:()=>afford(TRAP_UP_COST)})+`<span class="ccs">${costChips(TRAP_UP_COST)}</span>`;
const trapCatchButton=()=>btn('Забрати особливий улов','trapCatch','',{cls:'main'});
// Кнопка для картки Горпини: та сама дія, що й у картці ятерів.
const trapUpCardButton=()=>trapUpReady()?btn(`Вдосконалити ятері (${costTxt(TRAP_UP_COST)})`,'trapUp','',{ok:()=>afford(TRAP_UP_COST)}):'';
// Список дій двору — паритет зі сценою.
const trapCatchListButton=()=>trapCatch().pend&&s.b.traps?`<div class="act">${trapCatchButton()}</div>`:'';
