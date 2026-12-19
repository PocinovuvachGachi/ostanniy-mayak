/* ============ ПАНЕЛЬ НАЛАГОДЖЕННЯ ============
   Відкривається, якщо додати до адреси ?debug або #debug. Гравці її не бачать.
   Швидко переносить у потрібний стан: ресурси, вкладки, міні-ігри, набіг, перемотка часу, збереження. */
const DBG_ON=typeof location!=='undefined'&&/[?&#]debug\b/.test(location.search+location.hash);
const DBG=[
  ['Ресурси +500',()=>{for(const k of RES){s.seen[k]=1;s.r[k]=(s.r[k]||0)+500}}],
  ['Відкрити все',()=>{const F=s.f;Object.assign(F,{looked:1,lk:1,wreck:1,rod:1,crab1:1,people:1,boat:1,siege1:1,mlaNote:1});s.b.hearth=Math.max(3,s.b.hearth||0);
    for(const fl of['work','gallery','study','lantern'])s.floors[fl]=s.floors[fl]||1;s.pop=Math.max(3,s.pop||0);s.b.house=Math.max(2,s.b.house||0);for(const t of TABS)s.tabs[t[0]]=1;if(!s.h.bg)s.h.bg='old';s.nvU.gear=1}],
  ['Герой +1 рівень',()=>xp(need(s.h.lvl)-s.h.xp+1)],
  ['Бочка',()=>mgFlot('barrel')],['Ящик',()=>mgFlot('crate')],['Людина',()=>mgFlot('survivor')],
  ['Кування',()=>mgForge('smith')],['Незвичайне клювання',()=>{s.f.rod=1;s.tabs.shore=1;s.tab='shore';fishBiteOffer()}],['Заготовка',()=>{s.b.forge=s.b.forge||1;s.hot={until:Date.now()+30000};s.tab='home'}],
  ['Знахідка в прибої',()=>{s.floors.gallery=1;const ks=['crate','barrel','cargo','bottle','survivor'];s.flot={k:ks[Math.floor(Math.random()*ks.length)],until:Date.now()+180000};s.tab='shore'}],
  ['Мла +25',()=>{s.threat=Math.min(100,(s.threat||0)+25)}],
  ['Набіг зараз',()=>{s.f.siege1=1;s.threat=100;s.lastAct=Date.now();raidCheck()}],
  ['Ніч',()=>{s.dbgPh='n'}],['Сутінки',()=>{s.dbgPh='d'}],['День',()=>{s.dbgPh='y'}],['Справжній час',()=>{s.dbgPh=''}],['Відплив',()=>{s.dbgTide='low'}],['Повна вода',()=>{s.dbgTide='high'}],['Справжній приплив',()=>{s.dbgTide=''}],['+10 хв',()=>dbgSkip(600)],['+1 год',()=>dbgSkip(3600)],
  ['Події в дзвіночок',()=>{dlg({k:'info',title:'Перевірка дзвіночка',body:'<p>Перша подія.</p>'});dlg({k:'world',title:'Ще одна подія',body:'<p>Друга.</p>'});s.bellHold=1}],
  // Ятері Горпини (P4.6.6c): справжній перехід циклу припливу; результат — за звичайним жеребом.
  ['Наступний цикл припливу',()=>{if(s.tideEpoch!=null)s.tideEpoch-=TIDE*1000;checks()}],
  // P4.7.4: умови для перевірки секрету хранителя; кільця й засувку не розв'язує, камені не читає.
  ['Камені: умови',()=>{Object.assign(s.f,{crab1:1,rats:1,horpyna:1});s.dbgTide='low';s.tabs.shore=1;s.localZone='';s.tab='shore'}],
  ['Нижня зала зблизька',()=>{s.b.hearth=Math.max(1,s.b.hearth||0);s.floors.hall=1;s.tabs.tower=1;s.tt='cut';s.tab='tower';s.localZone='hall';localState('hall').visited=1}],
  ['Панель хранителя',()=>{s.b.hearth=Math.max(1,s.b.hearth||0);s.floors.hall=1;s.tabs.tower=1;s.tt='cut';s.tab='tower';s.localZone='hall';const p=localState('hall');p.plate=1;p.plateTest=1;p.seam=1;p.panel=1;if(!s.f.cache)cacheOpen()}],
  // P4.7.5: вхід до кімнати за дверима з валідним відкритим проходом; знахідок не бере й не читає.
  ['Кімната за дверима',()=>{s.b.hearth=Math.max(1,s.b.hearth||0);s.floors.hall=1;s.tabs.tower=1;s.tt='cut';s.tab='tower';s.localZone='hall';const p=localState('hall');
    Object.assign(p,{plate:1,plateTest:1,seam:1,panel:1});if(!s.f.cache)cacheOpen();s.dlg=s.dlg.filter(d=>d.title!=='Сховок під вогнищем');Object.assign(p,{keyIn:1,open:1,rings:KL_GOAL.slice()});chronRec(KL_ZONE_REC);s.localZone='keeper';localState('keeper').visited=1}],
  // P4.7.6: грот — щілина на відпливі (огляд робиш сам), вхід без знахідок, наступний цикл припливу, печерна риба для рецепта.
  ['Грот: щілина',()=>{s.tabs.shore=1;s.f.tideSeen=1;s.f.grotSeam=1;if(s.tideEpoch==null)s.tideEpoch=Date.now();s.dbgTide='low';s.localZone='';s.tab='shore';s.at=''}],
  ['Грот: вхід',()=>{s.tabs.shore=1;s.f.tideSeen=1;if(s.tideEpoch==null)s.tideEpoch=Date.now();s.f.grotto=1;s.localZone='';s.tab='shore';s.at='';s.dlg=[];localEnter('grotto')}],
  ['Грот: наступний цикл',()=>{if(s.tideEpoch!=null)s.tideEpoch-=TIDE*1000}],
  ['Печерна риба',()=>{for(const id of GROT_SPECIES){giveI(id);s.f[id+'Caught']=1}}],
  ['Мушлі: знайдений набір',()=>{s.b.hearth=1;s.tabs.journal=1;s.tabs.shore=1;s.tab='journal';s.jt='shelf';
    s.f.looked=1;s.f.horpyna=1;s.dlg=[];
    for(const id of Object.keys(SHELL_OBSERVATIONS)){odd(id,undefined,{popup:false});setCheck(id)}s.dlg=[]}],
  ['Мілина: прохід',()=>{dbgShellShore();s.f.shellHint=1}],
  ['Мілина: перед боєм',()=>{dbgShellShore();s.f.shellHint=1;s.f.shellShoal=1;localEnter('shellShoal');localState('shellShoal').lair=1;
    s.tabs.hero=1;s.h.hp=maxHP();giveI('oar');giveI('mussel',3)}],
  ['Мілина: після перемоги',()=>{dbgShellShore();s.f.shellHint=1;s.f.shellShoal=1;s.f.shellbackWon=1;localEnter('shellShoal');
    if(!has(SHELL_FRAGMENT))giveI(SHELL_FRAGMENT)}],
  ['Медальйон: відблиск',()=>{dbgShellShore();if(!s.odd.medallion)s.medallionCasts=MED_CASTS}],
  ['Медальйон: патина',()=>{s.floors.work=1;s.tabs.work=1;s.tabs.tower=1;s.tab='tower';s.tt='work';s.at='';s.localZone='';
    s.dlg=[];odd('medallion',undefined,{popup:false});medAction('medBench')}],
  ['Цеглина: нижня зала',()=>{s.b.hearth=1;s.floors.hall=1;s.tabs.tower=1;s.tab='tower';s.tt='cut';s.at='';s.localZone='';
    s.dlg=[];giveI('lamp');localEnter('hall')}],
  ['Тінь: прочитаний лист',()=>{dbgSmallYard();smallFind('wallLetter');readOddDocument('wallLetter')}],
  ['Схованка: кільце',()=>{dbgShellShore();s.f.hook=1}],
  ['Вогники: затінок',()=>{dbgShellShore();giveI('lamp');s.f.horpyna=1;localEnter('shoreNiche')}],
  ['Старе дерево: двір',()=>{dbgSmallYard()}],
  ['«Ластівка»: дошка',()=>{dbgShellShore();s.f.wreck=1;s.f.hook=1;s.f.zinovii=1;s.f.looked=1}],
  ['Явище: дзвін у тумані',()=>dbgAtmosphere('bell')],
  ['Явище: світіння хвиль',()=>dbgAtmosphere('waves')],
  ['Явище: морський силует',()=>dbgAtmosphere('silhouette')],
  ['Явище: рак-самітник',()=>dbgAtmosphere('hermit')],
  ['Явище: сліди з моря',()=>dbgAtmosphere('trails')],
  ['Скинути звички',()=>{s.mgW={};s.mgUn={};s.mgHab={};s.mgSeen={}}],
];
function dbgShellShore(){s.tabs.shore=1;s.tab='shore';s.at='';s.localZone='';s.dlg=[];s.dbgTide='low'}
function dbgAtmosphere(id){
  dbgShellShore();s.lastAct=Date.now();
  if(id==='bell'){s.floors.gallery=1;s.tabs.hero=1;s.f.siege1=1;s.threat=48}
  if(id==='waves')s.dbgPh='n';
  if(id==='silhouette'&&mlaV()>=.7)s.threat=40;
  if(!s.cb&&!s.raid&&!MG)atmosphereStart(id);
}
function dbgSmallYard(){s.tab='home';s.at='';s.localZone='';s.dlg=[];s.f.looked=1;s.f.zinovii=1}
 /* Перемотка: гра живе так, ніби минув час; таймери подій теж зсуваються. */
function dbgSkip(sec){for(let r=sec;r>0;r-=5)produce(Math.min(5,r));const ms=sec*1000;for(const k in s.cd)s.cd[k]-=ms;
  for(const k of['flotT','shipT','lostT'])if(s[k])s[k]-=ms;for(const e of s.exp||[])e.until-=ms;checks();say(`Налагодження: минуло ${sec>=3600?sec/3600+' год':sec/60+' хв'}.`,'world')}
function dbgUI(){if(!DBG_ON||typeof document==='undefined'||!document.body||!document.body.appendChild)return;const el=document.createElement('div');el.id='dbg';
  el.innerHTML=`<details><summary>Налагодження</summary><div class="dbgb">${DBG.map((d,i)=>`<button type="button" data-dbg="${i}">${d[0]}</button>`).join('')}</div>
    <p class="dbgl">Збереження (для звіту про баг або щоб перенести гру):</p><textarea id="dbgSave" rows="3" spellcheck="false" aria-label="Збереження"></textarea>
    <div class="dbgb"><button type="button" id="dbgOut">Показати збереження</button><button type="button" id="dbgCopy">Копіювати</button><button type="button" id="dbgIn">Завантажити з поля</button></div><p class="dbgl" id="dbgMsg"></p></details>`;
  document.body.appendChild(el);const msg=t=>{el.querySelector('#dbgMsg').textContent=t},ta=el.querySelector('#dbgSave');
  el.querySelectorAll('[data-dbg]').forEach(b=>b.onclick=()=>{try{DBG[+b.dataset.dbg][1]();dirty=1;render();save();msg('Готово: '+DBG[+b.dataset.dbg][0])}catch(e){msg('Помилка: '+e.message)}});
  el.querySelector('#dbgOut').onclick=()=>{save();ta.value=btoa(unescape(encodeURIComponent(JSON.stringify(s))));msg('Збереження в полі. Скопіюй і встав у звіт про баг.')};
  el.querySelector('#dbgCopy').onclick=()=>{if(!ta.value){save();ta.value=btoa(unescape(encodeURIComponent(JSON.stringify(s))))}const ok=()=>msg('Скопійовано.'),no=()=>{ta.select();msg('Виділено — скопіюй вручну.')};try{navigator.clipboard.writeText(ta.value).then(ok,no)}catch(e){no()}};
  el.querySelector('#dbgIn').onclick=()=>{try{const raw=ta.value.trim(),txt=raw.startsWith('{')?raw:decodeURIComponent(escape(atob(raw)));JSON.parse(txt);save=function(){};localStorage.setItem(KEY,txt);msg('Завантажено. Перезапускаю…');setTimeout(()=>location.reload(),300)}catch(e){msg('Не вдалося прочитати збереження.')}}}
dbgUI();
