/* Ремесло Горпини (P4.6.6b, #179; дизайн #175, рішення 16–21, 25).
   Тема про плетіння → урок простої бойової сітки після першого ятера (один подарунок, рецепт) → необов'язкове
   робоче місце біля хатини → партійні замовлення простих сіток. Чинна «Рибальська сітка» Мирона (net) не змінюється.
   Стан: факти s.nh.lesson / s.nh.work (у nhSanitize) і одне замовлення s.nhOrder {left, ready, until}.
   until>0 — уже оплачений виріб у роботі. Числа пробні до P4.10. */
const SNARE_COST={wood:4};            // і власноруч (через чинний рецепт), і в замовленні — за кожен виріб
const SNARE_ORDER_SECONDS=60,SNARE_ORDER_MAX=3;
const NH_WORK_COST={wood:20,scrap:5};

/* ---- предмет і рецепт: окремий ID, чинні пояс і рецепти ---- */
IT.snare={n:'Проста сітка',ic:'#',use:'snare',d:'Лише в бою, з поясу: ціль до 3 клітинок 1 хід не зрушить з місця, але ухилятися може.'};
ILD.snare='Кидаєш на ворога до 3 клітинок, на видноті: наступного ходу він не зрушить з місця. Ухилятися й діяти інакше може. Коштує 1 ОД, лише в бою й лише з поясу. Сітку сплела Горпина або ти сам за її наукою.';
ICO.snare=['............','..b...b...b.','.bub.bub.bu.','..b...b...b.','.b.b.b.b.b..','b...b...b...','.b.b.b.b.b..','..b...b...b.','.bub.bub.bu.','..b...b...b.','..........e.','.........e..'];
RC.push({id:'snare',src:'Горпина показала, як сплести просту сітку з плавника.',out:'snare',c:SNARE_COST,req:()=>!!nh().lesson,multi:1});

/* ---- урок: після порятунку й першого ятера, один раз ---- */
const nhLessonReady=()=>horpynaPresent()&&(s.b.traps||0)>=1&&!nh().lesson;
function nhLesson(){
  if(!nhLessonReady()||!nhCanTalk())return;
  nh().lesson=1;
  s.rcSeen=s.rcSeen||{};s.rcSeen.snare=1;
  giveI('snare',1);
  dlg({k:'story',title:'Урок плетіння',img:{t:'face',id:'horpyna'},
    body:`<p>${P('Горпина')} кладе тобі на коліна моток мотузки з плавникового луб’я. ${Q('Ятір ти поставив, тепер і сітку зможеш. Дивись: петля, вузол, тягни до себе. Ще раз')}.</p>`+
      `<p>Пальці плутаються, вузли лізуть криво. Горпина мовчки розв’язує твої й зав’язує свої, поки не виходить. ${Q('Ось. Рибу такою не втримаєш, а краба на хвилину заплутаєш. Цю бери собі, вона з першого уроку')}.</p>`+
      `<p>${P('Петрик')} пробує натягти недоплетений край собі на голову. ${Q('Я морське чудовисько!')}</p>`,
    gains:['Проста сітка ×1','Відкрито рецепт: Проста сітка (на верстаку в майстерні)']});
  say('Горпина навчила плести просту сітку.','find');
  save();
}

/* ---- робоче місце біля хатини: необов'язкове, після переселення ---- */
const nhWorkReady=()=>horpynaPresent()&&nhSettled()&&!nh().work;
function nhWorksite(){
  if(!nhWorkReady()||!nhCardContext()||!localCanAct()||s.dlg.length)return false;
  if(!afford(NH_WORK_COST)){say('Бракує матеріалів: '+nhCostPlain(NH_WORK_COST)+'.','info');return false}
  pay(NH_WORK_COST);nh().work=1;localState('hut').worksite=1;
  dlg({k:'story',title:'Місце для плетіння',img:{t:'face',id:'horpyna'},
    body:`<p>Ти збиваєш раму з двох жердин і поперечки, прибиваєш кілки для мотків, ставиш низький ослінчик біля вікна. ${P('Горпина')} розкладає човники за розміром, а поплавці — в кошик.</p>`+
      `<p>${Q('Тепер є де сісти з роботою. Треба тобі сіток — кажи, сплету, тільки плавник неси')}.</p>`+
      (nh().lesson?'':`<p>${Q('А спершу сама тобі покажу, як їх плести. Без цього й замовляти не варто')}.</p>`),
    gains:nh().lesson?['Горпина приймає замовлення на прості сітки']:[]});
  say('Біля хатини з’явилося місце для плетіння.','build');
  save();return true;
}

/* ---- замовлення: одна партія 1–3, один виріб за раз, оплата перед кожним ---- */
const nhOrdersOpen=()=>horpynaPresent()&&!!nh().work&&!!nh().lesson;
const nhOrderHere=()=>nhOrdersOpen()&&nhCardContext()&&localCanAct()&&!s.dlg.length;
const nhOrderMissing=()=>Object.keys(SNARE_COST).filter(k=>reserveAvailable('snareOrder',k,s.r[k])<SNARE_COST[k]);
// Після завантаження наступний виріб починається лише після першої дії гравця (як у замовленнях Зиновія).
let nhOrderResume=false;
const nhOrderCanStart=()=>!document.hidden&&!nhOrderResume;
function loadNhOrder(){
  const o=s.nhOrder;
  nhOrderResume=!!o;
  if(!o||typeof o!=='object'){s.nhOrder=null;return}
  const until=Number.isFinite(o.until)&&o.until>0?o.until:0;
  if(!Number.isInteger(o.left)||!Number.isInteger(o.ready)||o.left<0||o.ready<0||!(o.left||o.ready||until)||o.left+Number(!!until)>SNARE_ORDER_MAX){
    // Зіпсований стан: оплачене й готове не губимо.
    const ready=Number.isInteger(o.ready)&&o.ready>0?Math.min(o.ready,99):0;
    s.nhOrder=ready||until?{left:0,ready,until}:null;return}
  s.nhOrder={left:o.left,ready:o.ready,until};
}
function nhOrderTick(allowStart=true){
  const o=s.nhOrder;if(!o)return false;
  const now=Date.now();let changed=false;
  if(o.until&&now>=o.until){o.until=0;o.ready++;changed=true}
  if(!o.until&&o.left&&allowStart&&nhOrderCanStart()&&nhOrdersOpen()&&!nhOrderMissing().length){
    pay(SNARE_COST);o.left--;o.until=now+SNARE_ORDER_SECONDS*1000;changed=true}
  if(!o.left&&!o.until&&!o.ready){s.nhOrder=null;changed=true}
  if(changed){dirty=1;save()}
  return changed;
}
function nhOrderStart(count){
  if(!nhOrderHere()||s.nhOrder||!['1','2','3'].includes(String(count)))return;
  s.nhOrder={left:Number(count),ready:0,until:0};
  if(!nhOrderTick()){dirty=1;save()}
}
// Скасування: оплачений незавершений виріб повертає матеріали повністю (без меж складу), неоплачені просто знімаються.
function nhOrderCancel(){
  if(!nhOrderHere())return;
  // Спершу зараховуємо сітку, чий час уже минув (без старту наступної): готове не скасовуємо й не повертаємо.
  nhOrderTick(false);
  const o=s.nhOrder;
  if(!o||!(o.left||o.until))return;
  if(o.until){for(const k in SNARE_COST)s.r[k]=(s.r[k]||0)+SNARE_COST[k];o.until=0;say('Горпина розпускає недоплетену сітку й віддає плавник.','info')}
  o.left=0;
  if(!o.ready)s.nhOrder=null;
  dirty=1;save();
}
function nhOrderCollect(){
  if(!nhOrderHere())return;
  nhOrderTick(false);
  const o=s.nhOrder;
  if(!o?.ready)return;
  const n=o.ready;o.ready=0;
  if(!o.left&&!o.until)s.nhOrder=null;
  giveI('snare',n);say(`Забрано в Горпини: ${IT.snare.n} ×${n}.`,'find');
  save();
}
function nhOrderStatus(o){
  if(o.until)return 'Горпина плете сітку.';
  if(!o.left)return o.ready?'Замовлення готове. Сітки чекають біля рами.':'';
  if(!nhOrderCanStart())return 'Наступна сітка почнеться після повернення до гри.';
  const m=nhOrderMissing();
  return m.length?'Пауза: потрібно понад резерв — '+m.map(k=>RN[k].toLowerCase()).join(', ')+'.':'Наступна сітка чекає на початок.';
}
let nhOrderDraft=1;
function nhOrderPanel(){
  if(!horpynaPresent()||!nhSettled())return '';
  if(!nh().work)return '';
  if(!nh().lesson)return `<section id="nh-orders" tabindex="-1"><h2>Замовлення Горпині</h2><p class="m">${nhLessonReady()?'Спершу Горпина хоче показати, як плести просту сітку.':'Горпина покаже, як плести просту сітку, щойно стоятиме перший ятір.'}</p>${nhLessonReady()?btn('Навчитися плести сітку','nhLesson'):''}</section>`;
  const fx=`<p class="m">Виріб · ${IT.snare.n}: ${itemShort('snare').toLowerCase()} — ціль до 3 клітинок 1 хід не рухається, ухилятися може · 1 ОД, з поясу.</p>`;
  const o=s.nhOrder;
  if(o)return `<section id="nh-orders" tabindex="-1"><h2>Замовлення Горпині</h2>${fx}
    <p class="m">За сітку · ${costTxt(SNARE_COST)} · ${SNARE_ORDER_SECONDS} с; матеріали — перед початком кожної</p>
    <p role="status">${V(()=>nhOrderStatus(o))}</p>
    <p class="m">${o.until?'<span aria-label="Секунд до готовності">'+V(()=>Math.max(0,Math.ceil((o.until-Date.now())/1000)))+' с</span> · ':''}Готово: ${o.ready} · У роботі: ${o.until?1:0} · Ще не розпочато: ${o.left}</p>
    <div class="act">${o.ready?btn('Забрати сітки','nhOrderCollect'):''}${o.left||o.until?btn(o.until?'Скасувати (недоплетена повернеться плавником)':'Скасувати решту','nhOrderCancel'):''}</div></section>`;
  const n=nhOrderDraft,total={wood:SNARE_COST.wood*n};
  return `<section id="nh-orders" tabindex="-1"><h2>Замовлення Горпині</h2>${fx}
    <form class="nh-order-form">
      <label>Сіток<select name="count">${[1,2,3].map(k=>`<option${k===n?' selected':''}>${k}</option>`).join('')}</select></label>
      <p class="m">За сітку · ${costTxt(SNARE_COST)} · ${SNARE_ORDER_SECONDS} с. Разом до ${costTxt(total)} · ${n*SNARE_ORDER_SECONDS} с, якщо плавника вистачає на кожен початок</p>
      <button type="submit">Доручити Горпині</button>
    </form></section>`;
}
function readNhOrderForm(form){const n=Number(new FormData(form).get('count'));if(![1,2,3].includes(n))return false;nhOrderDraft=n;return true}
function nhOrderView(){
  if(!nhOrdersOpen()||!nhCardContext()||!localCanAct())return;
  popB='';if(localCurrent()!=='hut')localEnter('hut');dirty=1;
}

/* ---- теми розмови й кнопки картки ---- */
function nhWeaveTopic(){
  const z=nh();
  return {id:'weave',label:'Про плетіння',text:z.work&&z.lesson?'Рама стоїть, човники під рукою. Неси плавник — і буде тобі сітка, хоч на краба, хоч на щура.':
    z.lesson?'Вузол у тебе вже тримає. Тільки не поспішай: поспіх у сітці — то дірка.':
    (s.b.traps||0)>=1?'Ятір ти вже поставив, то й сітку подужаєш. Сідай, покажу простеньку — на краба вистачить.':
    'Я плела сіті на весь хутір: ятері, волоки, сітки на перепелів. Поставиш перший ятір — покажу тобі просту сітку, щоб і в бійці була підмога.'};
}
function nhCraftButtons(){
  return (nhLessonReady()?btn('Навчитися плести сітку','nhLesson'):'')+(nhOrdersOpen()?btn('Замовлення Горпині','nhOrderView'):'');
}
// Ті самі правила цілі, дальності й лінії видимості, що в чинної сітки; недійсна спроба нічого не витрачає.
const snareOk=(c,u)=>!!u&&u.hp>0&&!u.hid&&!isObj(u)&&!EN[u.t]?.ally&&dist(c.hx,c.hy,u.x,u.y)<=3&&los(c,c.hx,c.hy,u.x,u.y);
