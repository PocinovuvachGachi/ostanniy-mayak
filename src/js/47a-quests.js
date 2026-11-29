/* Журнал квестів (P4.6, #170). Декларативний реєстр поверх чинних умов (GO, SQ, CH, прапорці).
   Умови прогресу не дублюються: кожна ціль читає наявний стан гри. Журнал нічого не видає й не запускає.
   Стан гравця — лише s.qj: факти «вже бачив/завершено» (щоб історія не зникала), закріплення й налаштування UI. */
const QCATS=[['main','Головні'],['side','Другорядні'],['task','Завдання'],['personal','Особисті']];
const QPIN_MAX=3;
const qjs=()=>s.qj||(s.qj=questFresh(false));
function questFresh(newPlayer){return {v:1,seen:{},done:{},pin:[],unpinned:{},cat:'main',open:{},arch:{},panel:0,auto:newPlayer?0:1,sync:newPlayer?0:1}}

// Ціль: id, t — текст (без майбутнього), vis/done — чинні умови, need — 'req' (потрібна для проходження) або 'opt',
// hint — уже відома зачіпка або лічильник, to — дія у світі для природного індикатора {a,i}.
const qG=(id,i,o={})=>({id,t:GO[i][0],vis:GO[i][1],done:GO[i][2],go:i,need:'req',...o});
const qS=(id,i,o={})=>({id,t:SQ[i][3],vis:SQ[i][1],done:SQ[i][2],sq:i,need:'opt',...o});
const martinName=()=>s.f.zinovii?'«Мартина»':'великого уламка';
// Подія на березі вже з'явилася (без lowWater, тож без залежності від годинника).
const shfSeen=id=>!!s.f[id]||s.shf===id&&!!SHF[id];
const deckP=()=>s.localProgress?.deck||{};

const QUESTS=[
  {id:'main.ember',cat:'main',t:()=>'Жарина й берег',chapters:['c1','c2'],final:()=>!!s.f.fordDone,
    d:()=>'Повернути життя маяку й берегу під ним, а тоді знайти шлях за протоку.',
    parts:[
      {id:'ember',t:()=>'Жарина',obj:[qG('q.look',0),qG('q.hearth',1,{to:{a:'bld',i:'hearth'}}),qG('q.rod',2,{to:{a:'craft',i:'rod'}})]},
      {id:'shore',t:()=>s.f.zinovii?'Берег і «Мартин»':'Берег і уламки',obj:[
        qG('q.work',3,{to:{a:'floor',i:'work'}}),
        {id:'q.zinovii',t:()=>s.f.zinovii?'Врятувати людину на уламку щогли.':'Допомогти людині на уламку щогли.',vis:()=>shfSeen('zinovii'),done:()=>!!s.f.zinovii,need:'req',to:{a:'shfgo',i:'zinovii'}},
        {id:'q.deck',t:()=>`Оглянути палубу ${martinName()}.`,vis:()=>!!s.f.deckSeen,done:()=>!!deckP().hatch,need:'req',to:{a:'zoneEnter',i:'deck'}},
        {id:'q.hatch',t:()=>'Звільнити люк від важкої балки.',vis:()=>!!deckP().hatch,done:()=>!!deckP().openHatch,need:'req',
          hint:()=>s.portableWinch?.restored?'':'Сама балка не зрушить.'},
        {id:'q.hold',t:()=>`Спуститися в трюм ${martinName()} й упоратися з пацюками.`,vis:()=>!!deckP().openHatch,done:()=>!!s.f.rats,need:'req',
          hint:()=>!s.f.rats&&!holdLight()?'Унизу темно: без світла не спуститися.':'',to:{a:'zoneEnter',i:'hold'}},
        {id:'q.drown',t:()=>'Розібратися з постаттю, що виходить із туману.',vis:()=>shfSeen('drown1'),done:()=>!!s.f.drown1,need:'req',to:{a:'shfgo',i:'drown1'}},
        {id:'q.horpyna',t:()=>'Допомогти людям на плоту біля каміння.',vis:()=>shfSeen('horpyna'),done:()=>!!s.f.horpyna,need:'req',to:{a:'shfgo',i:'horpyna'}}]},
      {id:'ford',t:()=>'Брід',obj:[
        qG('q.gallery',4,{to:{a:'floor',i:'gallery'}}),
        {id:'q.siege',t:()=>'Вистояти, коли Мла прийде до маяка.',vis:()=>!!s.f.mlaNote,done:()=>!!s.f.siege1,need:'req'},
        {id:'q.ford',t:()=>'Позначити брід на відпливі.',vis:()=>!!s.f.fordSeen,done:()=>!!s.f.fordDone,need:'req',
          hint:()=>s.f.fordDone?'':`Позначено частин: ${fordN()}.`,to:{a:'bpop',i:'sh:ford'}}]}]},
  {id:'main.light',cat:'main',t:()=>'Вогонь маяка',chapters:['c3','c4','c5','c7'],final:()=>!!s.f.won,
    d:()=>'Дізнатися, що сталося з Остапом, і знову запалити великий вогонь.',
    parts:[
      {id:'village',t:()=>KN('village')?'Гнилий Причал':'За протокою',obj:[qG('q.chaika',5),qG('q.people',6),
        qS('q.nets',1,{need:'req'}),qS('q.boat',2,{need:'req'})]},
      {id:'study',t:()=>'Кабінет Остапа',obj:[qG('q.study',7,{to:{a:'floor',i:'study'}}),qG('q.ostap',9),qG('q.wick',10),qS('q.crypt',10,{need:'req'})]},
      {id:'light',t:()=>'Світло',obj:[qG('q.shards',8),qG('q.lens',11),qG('q.beacon',12),qG('q.lantern',13,{to:{a:'floor',i:'lantern'}}),qG('q.lit',14)]}]},
  {id:'main.mla',cat:'main',t:()=>'Серце Мли',chapters:['c8','c9','c10'],final:()=>!!s.f.won2,
    d:()=>'Маяк лише відігнав Млу. Треба знайти, звідки вона береться.',
    parts:[
      {id:'sails',t:()=>'Вітрила',obj:[qG('q.marta',15),qG('q.zakhar',16),qG('q.schooner',17)]},
      {id:'north',t:()=>'Північні острови',obj:[qS('q.mongate',22,{need:'req'}),qG('q.mlens',18),qG('q.gkey',19)]},
      {id:'heart',t:()=>'Серце Мли',obj:[qG('q.won2',20)]}]},
  {id:'side.navigator',cat:'side',t:()=>'Штурманський відсік',final:()=>navDoorOpen()&&(has('sextant')||!!s.odd.navnote),
    parts:[{id:'door',t:()=>'Двері в трюмі',obj:[
      {id:'q.navdoor',t:()=>'Відчинити двері з трьома кільцями.',vis:()=>navDoorSeen(),done:()=>navDoorOpen(),need:'opt',
        hint:()=>s.localProgress?.hold?.navMarks?NAV_MARKS:'Борозни кілець забила сіль.'},
      {id:'q.navroom',t:()=>'Оглянути штурманський відсік.',vis:()=>navDoorOpen(),done:()=>has('sextant')||!!s.odd.navnote,need:'opt',to:{a:'zoneEnter',i:'navigator'}}]}]},
  {id:'side.people',cat:'side',t:()=>'Люди маяка',chapters:['c6'],final:()=>[12,13,16,17,18].every(i=>SQ[i][2]()),
    d:()=>'Де горить вогонь, там можна жити.',
    parts:[{id:'masters',t:()=>'Майстри зі шхер',obj:[qS('q.olesya',12),qS('q.ustyna',13),qS('q.severyn',16),qS('q.kindrat',17)]},
      {id:'homes',t:()=>'Поселення',obj:[qS('q.settlers',18)]}]},
  // Загадки й дослідження: лише відомі зачіпки з чинних текстів.
  ...[[3,'side.rumours'],[4,'side.riddle-levko'],[5,'side.riddle-tymish'],[7,'side.baychest'],[8,'side.stones'],[9,'side.chest'],
    [11,'side.grave'],[15,'side.crabking'],[20,'side.riddle-motrya']].map(([i,id])=>({id,cat:'side',t:()=>SQ[i][0],final:SQ[i][2],parts:[{id:'p',obj:[qS('q.'+id.slice(5),i)]}]})),
  // Доручення людей: прийняте доручення = чинний факт знайомства/прохання.
  ...[[0,'task.herbs'],[6,'task.crate'],[14,'task.meds'],[19,'task.mill'],[21,'task.cove']].map(([i,id])=>({id,cat:'task',t:()=>SQ[i][0],final:SQ[i][2],parts:[{id:'p',obj:[qS('q.'+id.slice(5),i)]}]})),
  {id:'task.kitchen',cat:'task',t:()=>'Місце біля столу',final:()=>!!s.f.kitchenEquipped,parts:[{id:'p',obj:[
    {id:'q.kitchen',t:()=>'Облаштувати робоче місце Зиновія на кухні.',vis:()=>!!s.f.kitchenAdvice,done:()=>!!s.f.kitchenEquipped,need:'opt',
      hint:()=>s.f.kitchenEquipped?'':`Потрібно: ${costTxt(KITCHEN_SETUP_COST)} (маєш ${fmt(s.r.wood)} плавника, ${fmt(s.r.scrap)} брухту).`,to:{a:'kitchenSetup',i:''}}]}]}
];
const QBY=Object.fromEntries(QUESTS.map(q=>[q.id,q]));
const qObjs=q=>q.parts.flatMap(p=>p.obj);
const qTry=(f,d=false)=>{try{return f?!!f():d}catch(e){return d}};
// Видимість і виконання: «завершено» запам'ятовується, щоб історичні цілі не зникали після витрати ресурсу.
const qObjVis=o=>!!qjs().done[o.id]||!!qjs().seen[o.id]||qTry(o.vis);
const qObjDone=o=>!!qjs().done[o.id]||qTry(o.done);
const qPartVis=p=>p.obj.some(qObjVis);
const qLineVis=q=>qObjs(q).some(qObjVis);
// Стан: 'active' — є відома незавершена ціль; 'wait' — відоме виконано, продовження ще немає; 'done' — лінія завершена.
function qState(q){
  if(!qLineVis(q))return '';
  if(qjs().done['L:'+q.id]||qTry(q.final))return 'done';
  return qObjs(q).some(o=>qObjVis(o)&&!qObjDone(o))?'active':'wait';
}
const qCurrent=q=>qObjs(q).filter(o=>qObjVis(o)&&!qObjDone(o));
const qText=o=>{try{return o.t()}catch(e){return ''}};
const qHint=o=>{try{return o.hint?o.hint():''}catch(e){return ''}};
const qNeed=q=>qCurrent(q).some(o=>o.need==='req')?'req':'opt';

/* ---- тик: факти відкриття/завершення й сповіщення (не в рендері) ---- */
function questTick(){
  if(!s.tabs.journal)return;
  const j=qjs();let notes=[];
  // Коли журнал відкривається вперше, уже пережите записуємо мовчки: без лавини повідомлень і зайвих перемальовувань.
  if(!j.sync){j.sync=1;questSync();}
  else{
  for(const q of QUESTS){
    const was=Object.values(q.parts).some(p=>p.obj.some(o=>j.seen[o.id]));
    for(const p of q.parts){
      const pWas=p.obj.every(o=>!qObjVis(o)||j.done[o.id]);
      for(const o of p.obj){
        if(!j.seen[o.id]&&qTry(o.vis)){j.seen[o.id]=1;if(was)notes.push(['goal',q,o])}
        if(!j.done[o.id]&&j.seen[o.id]&&qTry(o.done)){j.done[o.id]=1;notes.push(['did',q,o])}
      }
      const pNow=p.obj.some(o=>j.seen[o.id])&&p.obj.every(o=>!j.seen[o.id]||j.done[o.id]);
      if(q.parts.length>1&&pNow&&!pWas&&!j.done['P:'+q.id+':'+p.id]){j.done['P:'+q.id+':'+p.id]=1;notes.push(['part',q,p])}
    }
    if(!was&&qLineVis(q))notes.push(['line',q]);
    if(!j.done['L:'+q.id]&&qLineVis(q)&&qTry(q.final)){j.done['L:'+q.id]=1;notes.push(['end',q]);j.pin=j.pin.filter(id=>id!==q.id)}
  }}
  // Новому гравцеві один раз закріплюємо початкову головну лінію.
  if(!j.auto&&qLineVis(QBY['main.ember'])){j.auto=1;if(!j.unpinned['main.ember']&&!j.pin.includes('main.ember')&&j.pin.length<QPIN_MAX)j.pin.unshift('main.ember')}
  if(!notes.length)return;
  dirty=1;
  // Одночасні зміни однієї лінії — одне повідомлення, найважливіше.
  const rank={end:4,part:3,line:2,goal:1,did:0},best={},did={};
  for(const n of notes){const k=n[1].id;if(n[0]==='did')did[k]=1;if(!best[k]||rank[n[0]]>rank[best[k][0]])best[k]=n}
  for(const [k,q,x] of Object.values(best)){
    const nm=q.t();
    if(k==='end')say(`<b>Квест завершено: ${nm}.</b>`,'quest');
    else if(k==='part')say(`<b>${nm}:</b> розділ «${x.t?x.t():''}» завершено.`,'quest');
    else if(k==='line')say(`Новий запис у журналі: ${nm}.`,'quest');
    else if(k==='goal')say(did[q.id]?`${nm}: виконано. Далі — ${(t=>t.charAt(0).toLowerCase()+t.slice(1))(qText(x))}`:`${nm}: ${qText(x)}`,'info');
    else say(`${nm}: виконано.`,'info');
  }
}
// Старі збереження: записати вже відоме мовчки, без сповіщень і без закріплень.
function loadQuests(fromOld){
  if(fromOld||!s.qj||typeof s.qj!=='object'){s.qj=questFresh(false);questSync()}
  const j=s.qj;
  for(const k of ['seen','done','unpinned','open','arch'])if(!j[k]||typeof j[k]!=='object'||Array.isArray(j[k]))j[k]={};
  j.pin=Array.isArray(j.pin)?[...new Set(j.pin.filter(id=>QBY[id]))].slice(0,QPIN_MAX):[];
  if(!QCATS.some(c=>c[0]===j.cat))j.cat='main';
  j.panel=j.panel?1:0;if(j.auto==null)j.auto=1;if(j.sync==null)j.sync=1;
}
function questSync(){
  const j=s.qj;
  for(const q of QUESTS){for(const o of qObjs(q)){if(qTry(o.vis))j.seen[o.id]=1;if(j.seen[o.id]&&qTry(o.done))j.done[o.id]=1}
    for(const p of q.parts)if(p.obj.some(o=>j.seen[o.id])&&p.obj.every(o=>!j.seen[o.id]||j.done[o.id]))j.done['P:'+q.id+':'+p.id]=1;
    if(qLineVis(q)&&qTry(q.final))j.done['L:'+q.id]=1}
}

/* ---- дії гравця ---- */
function questPin(id){
  const j=qjs(),q=QBY[id];if(!q||qState(q)!=='active')return;
  if(j.pin.includes(id))return;
  if(j.pin.length>=QPIN_MAX){say(`Можна стежити щонайбільше за ${QPIN_MAX} квестами. Спершу відкріпи один.`,'info');return}
  j.pin.push(id);delete j.unpinned[id];dirty=1;save();
}
function questUnpin(id){const j=qjs();if(!j.pin.includes(id))return;j.pin=j.pin.filter(x=>x!==id);j.unpinned[id]=1;dirty=1;save()}
function questOpen(id){
  const q=QBY[id];if(!q||!qLineVis(q)||!s.tabs.journal||s.cb)return;
  const j=qjs();j.cat=q.cat;j.open[id]=1;if(qState(q)==='done')j.arch[q.cat]=1;
  s.localZone='';s.tab='journal';s.jt='goals';hlT='q-'+id;dirty=1;save();
}
function questCat(c){if(QCATS.some(x=>x[0]===c)){qjs().cat=c;dirty=1;save()}}
function questToggle(id){const j=qjs();if(j.open[id])delete j.open[id];else j.open[id]=1;dirty=1;save()}
function questArch(c){const j=qjs();j.arch[c]=j.arch[c]?0:1;dirty=1;save()}
function questPanel(){const j=qjs();j.panel=j.panel?0:1;dirty=1;save()}

/* ---- рендер (без побічних ефектів) ---- */
function qObjHTML(o,q){
  const dn=qObjDone(o),h=dn?'':qHint(o);
  return `<li class="${dn?'off':'now'}${!dn&&o.need==='req'?' req':''}"><span class="box" aria-hidden="true">${dn?'✓':''}</span><span>${qText(o)}${dn?'<span class="sr"> (виконано)</span>':''}${h?`<br><span class="m">${h}</span>`:''}</span></li>`;
}
function qSummary(q){
  const L=(q.chapters||[]).flatMap(id=>CH.find(c=>c.id===id)?.beats||[]).filter(b=>(s.bts||{})[b[0]]);
  return L.length?`<details class="qsum"><summary>Що вже пережито</summary><ul class="beats">${L.map(b=>`<li><b>${b[1]}.</b> ${b[3]}</li>`).join('')}</ul></details>`:'';
}
function qLineHTML(q){
  const st=qState(q),j=qjs(),pinned=j.pin.includes(q.id),open=!!j.open[q.id]||st!=='done';
  const lab={active:'триває',wait:'очікує продовження',done:'завершено'}[st];
  const parts=q.parts.filter(qPartVis);
  const one=parts.length===1&&parts[0].obj.length===1;
  let body='';
  if(st==='wait')body+='<p class="m">Відоме виконано. Продовження з’явиться згодом.</p>';
  if(one)body+=`<ul class="goals">${parts[0].obj.filter(qObjVis).map(o=>qObjHTML(o,q)).join('')}</ul>`;
  else for(const p of parts){
    const pd=p.obj.filter(qObjVis).every(qObjDone);
    const items=`<ul class="goals">${p.obj.filter(qObjVis).map(o=>qObjHTML(o,q)).join('')}</ul>`;
    body+=pd?`<details class="qpart"><summary>${p.t()} <span class="stt dn">виконано</span></summary>${items}</details>`:`<p class="jh">${p.t()}</p>${items}`;
  }
  if(q.cat==='main'||q.chapters)body+=qSummary(q);
  const pinBtn=st==='active'?(pinned?btn('Не стежити','qUnpin',q.id,{cls:'toggle'}):btn('Стежити','qPin',q.id,{cls:'toggle',ok:()=>qjs().pin.length<QPIN_MAX})):pinned?btn('Не стежити','qUnpin',q.id,{cls:'toggle'}):'';
  return `<div class="card qline${st==='done'?' done':''}${pinned?' pinned':''}" id="q-${q.id}" tabindex="-1">
    <h4>${btn(`${q.t()}`,'qToggle',q.id,{cls:'qname',exp:open})}<span class="stt ${st==='done'?'dn':'on'}">${lab}</span>${pinned?'<span class="stt">стежиш</span>':''}</h4>
    ${open?`${q.d?`<span class="m">${q.d()}</span>`:''}${body}<div class="act">${pinBtn}</div>`:''}</div>`;
}
function questsHTML(){
  const j=qjs(),vis=QUESTS.filter(qLineVis);
  const cats=QCATS.map(([c,n])=>{const L=vis.filter(q=>q.cat===c);return [c,n,L.filter(q=>qState(q)!=='done').length,L.length]});
  const cur=j.cat;
  let h=`<div class="bm qcats" role="tablist" aria-label="Категорії квестів">${cats.map(([c,n,a])=>btn(`${n}${a?` <b>${a}</b>`:''}`,'qCat',c,{cls:cur===c?'on':''})).join('')}</div>`;
  const L=vis.filter(q=>q.cat===cur),act=L.filter(q=>qState(q)!=='done'),dn=L.filter(q=>qState(q)==='done');
  const ord={active:0,wait:1};act.sort((a,b)=>ord[qState(a)]-ord[qState(b)]);
  if(!act.length&&!dn.length)h+=`<p class="m">${cur==='personal'?'Поки що тут порожньо.':'Поки що жодного запису.'}</p>`;
  h+=act.length?`<div class="cards">${act.map(qLineHTML).join('')}</div>`:(dn.length?'<p class="m">Відкритих записів немає.</p>':'');
  if(dn.length)h+=`<div class="qarch">${btn(`Завершені (${dn.length})`,'qArch',cur,{cls:'toggle',exp:!!j.arch[cur]})}${j.arch[cur]?`<div class="cards">${dn.map(qLineHTML).join('')}</div>`:''}</div>`;
  h+=`<p class="m">Стежити можна щонайбільше за ${QPIN_MAX} квестами: ${j.pin.length} з ${QPIN_MAX}.</p>`;
  return h;
}
// Панель відстеження: лише поточні відомі цілі закріплених ліній. Прихована в бою, мінігрі й до журналу.
function questPanelHTML(){
  if(!s.tabs.journal||s.cb||MG||s.raid)return '';
  const j=qjs(),L=j.pin.map(id=>QBY[id]).filter(q=>q&&qLineVis(q));
  if(!L.length)return '';
  const items=L.map(q=>{const st=qState(q),cur=st==='active'?qCurrent(q).slice(0,2):[];
    return `<li>${btn(q.t(),'qOpen',q.id,{cls:'qname'})}${st==='wait'?'<span class="m">очікує продовження</span>':cur.map(o=>`<span class="m${o.need==='req'?' req':''}">${qText(o)}</span>`).join('')}</li>`}).join('');
  return `<aside class="qtrack${j.panel?' shut':''}" aria-label="Відстежувані квести">${btn(`Квести · ${L.length}`,'qPanel','',{cls:'qhead',exp:!j.panel})}${j.panel?'':`<ul>${items}</ul>`}</aside>`;
}
// Природні індикатори: позначка на чинній дії поточної цілі. Обов'язкові — чіткіше; секрети й невідоме — ніколи.
function questMarks(root){
  if(!root||!s.tabs.journal||s.cb)return;
  const j=qjs(),want=[];
  for(const q of QUESTS){const st=qState(q);if(st!=='active')continue;
    if(q.cat!=='main'&&!j.pin.includes(q.id))continue;
    for(const o of qCurrent(q))if(o.to)want.push([o.to,o.need==='req'?'req':'opt'])}
  for(const [to,k] of want)for(const el of root.querySelectorAll(`[data-a="${to.a}"]${to.i!=null?`[data-i="${to.i}"]`:''}`)){
    if(el.dataset.q==='req')continue;el.dataset.q=k;
    if(!el.querySelector('.qmk'))el.insertAdjacentHTML('beforeend',`<span class="qmk" aria-hidden="true"></span><span class="sr">${k==='req'?' — мета квесту':' — стосується квесту'}</span>`)}
}
function questKeys(){return QUESTS.filter(qLineVis).map(q=>'q:'+q.id+':'+qState(q)+':'+qObjs(q).filter(o=>qObjVis(o)).length+':'+qObjs(q).filter(o=>qObjVis(o)&&qObjDone(o)).length)}
