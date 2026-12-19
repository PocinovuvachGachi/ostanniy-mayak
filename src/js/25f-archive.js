/* ============ ПОЛИЦЯ, АРХІВ, ОГЛЯД І ДОСЛІДНИЦЬКІ НОТАТКИ (P4.7.3, #193) ============
   Єдине джерело фактів — чинний стан: OD/ODI (реєстр речей), s.odd (знайдено), s.oddRead (прочитано), s.oddFate (передано),
   s.oset (набори), s.localProgress (огляди зон), s.runes, s.f. Цей модуль нічого з них не копіює: секції, архів, огляд,
   нотатки й посилання літопису — лише похідні подання над цими фактами.
   - Фізичні речі (OD без doc) — на полиці в тематичних секціях SHELF_SECT; документи (OD.doc) — в архіві DOC_GROUPS.
   - Огляд артефакту — один рендерер artDetailHTML і розширюваний реєстр дій ART_ACTS (читати, показати, подарувати,
     зворот сторінки…). Майбутні огляд сторін, світло, очищення, відновлення додаються записом у ART_ACTS.
   - Нотатки — реєстр фактів CLUE за темами NOTE_TOPICS; кожен факт має стабільний id, тип, тему й умову «відомо» над чинним
     станом. Нове сховище s.clues зараз не потрібне: усі факти .3 уже лежать у першоджерелах. */

/* ---- навігація журналу (лише пам'ять, у сейв не потрапляє) ----
   sel — відкритий огляд, note — тема нотаток, stack — шлях повернення: кадри місць, звідки прийшли за посиланням
   (вікно фізичної полиці, літопис із прокруткою, полиця/архів/нотатки журналу), кожен — із кнопкою, на яку повернути фокус.
   Ручна зміна вкладки, завантаження й нова гра стек очищають (jnReset). */
const JN={sel:'',note:'',stack:[],chronX:null,focus:''};
const JN_MAX=12;
function jnGo(tab,jt){popB='';s.tab=tab;if(jt)s.jt=jt;dirty=1}
function jnReset(){
  JN.sel='';JN.note='';JN.stack=[];JN.chronX=null;JN.focus='';
  shelfSelected='';shelfMode='items';
  if(typeof QJ!=='undefined')QJ.sel='';
  if(typeof JGLAST!=='undefined')for(const k of Object.keys(JGLAST))delete JGLAST[k];
  if(typeof chronF!=='undefined')chronF='all';
}
// Кадр поточного місця: куди повернутися й на чому поставити фокус.
function jnFrame(focus){
  if(popB==='cl:shelf')return{v:'pop',tab:s.tab,sel:shelfSelected,mode:shelfMode,focus:shelfSelected?'art-h-'+shelfSelected:focus};
  // Локальна зона (P4.7.4: механізм у нижній залі): повернення до тієї самої зони; стан механізму — у localProgress.
  if(localCurrent())return{v:'zone',tab:s.tab,zone:localCurrent(),focus};
  if(s.tab==='chron'){let x=null;try{const tl=document.querySelector('.chr-tl');if(tl)x=tl.scrollLeft}catch(e){}return{v:'chron',x,focus}}
  if(s.tab==='journal'&&['shelf','documents','notes'].includes(s.jt))return{v:'j',jt:s.jt,sel:JN.sel,note:JN.note,focus:JN.sel?'art-h-'+JN.sel:focus};
  return null;
}
function jnPush(focus){const f=jnFrame(focus);if(!f)return;JN.stack.push(f);if(JN.stack.length>JN_MAX)JN.stack.shift()}
function jnLabel(f){
  if(f.v==='pop')return 'До полиці в залі';
  if(f.v==='zone')return 'Назад: '+(localDef(f.zone)?.title()||'');
  if(f.v==='chron')return 'До літопису';
  if(f.sel&&oddKnown(f.sel))return `До «${OD[f.sel].n}»`;
  return f.jt==='notes'?'До нотаток':f.jt==='documents'?'До архіву':'До полиці';
}
// Кнопка «назад»: з верхнього кадру стеку, інакше — локальна (з огляду до галереї).
function jnBackBtn(local){
  const f=JN.stack[JN.stack.length-1];
  const t=f?jnLabel(f):local;
  return t?`<div class="act jn-back">${btn(t,'artBack','',{cls:'toggle'})}</div>`:'';
}

/* ---- тематичні секції полиці (лише фізичні речі) ---- */
const SHELF_SECT=[
  {id:'shore',n:'Дари берега',ids:['seaglass','amberbit','oldhook','woodhorse','medallion','spiral','pearl','ear']},
  {id:'martin',n:'Речі з «Мартина»',ids:['mplate','mbell','mladle','mboat','mpan']},
  {id:'ostap',n:'Речі Остапа',ids:['keeperkey','pipe']},
  {id:'coins',n:'Монети',ids:['holecoin','crowncoin','wavecoin','fishcoin']},
  {id:'trophy',n:'Бойові трофеї',ids:['oldClaw','rarePlume','mlaCore']},
  {id:'isles',n:'Знахідки зі шхер',ids:['gull','compass','flute','tooth','eye','button','fogbottle','star','holestone','minerlamp','crabcrown','monkbell','mhorn','mbadge','mknife']}
];
const SHELF_OTHER={id:'other',n:'Інші пам’ятні речі'};
const DOC_GROUPS=[
  {id:'martin',n:'Папери з «Мартина»',ids:['logpage','navnote','mrecipes','mdiary']},
  {id:'sea',n:'Принесене морем',ids:['letter1']},
  {id:'keeper',n:'Записи хранителя',ids:['keeperbook']},
  {id:'legacy',n:'Спадщина хранителів',ids:['kdiary','kreg','kobs','kdraw']},
  {id:'watch',n:'Вахтові записи',ids:['keeperWatch']}
];
const DOC_OTHER={id:'other',n:'Інші записи'};
const isDoc=id=>!!OD[id]?.doc;
// Лише власні ключі: ідентифікатори з сейву (зокрема зіпсованого чи імпортованого) не повинні влучати в Object.prototype
// («constructor», «__proto__», «toString»).
const own=(o,k)=>!!o&&typeof o==='object'&&typeof k==='string'&&Object.prototype.hasOwnProperty.call(o,k);
// Книги в архіві (P4.7.4): запис OD з полем book — лише адаптер для показу; володіння — s.books (одне джерело),
// у s.odd такий запис ніколи не потрапляє (odd() його відкидає), тож без XP, наборів і подвійного обліку.
const odBook=id=>own(OD,id)&&typeof OD[id].book==='string'?OD[id].book:'';
const oddKnown=id=>own(OD,id)&&(odBook(id)?(s.books||[]).includes(odBook(id)):own(s.odd,id)&&!!s.odd[id]);
const ARCH_BOOKS=()=>Object.keys(OD).filter(id=>odBook(id)&&oddKnown(id));
// Порядок знахідок = порядок ключів s.odd (так само, як на чинній полиці); книги — після документів.
const physItems=()=>Object.keys(s.odd).filter(id=>oddKnown(id)&&!isDoc(id)&&!odBook(id));
const docItems=()=>[...Object.keys(s.odd).filter(id=>oddKnown(id)&&isDoc(id)&&!odBook(id)),...ARCH_BOOKS()];
const sectOf=id=>SHELF_SECT.find(g=>g.ids.includes(id))||SHELF_OTHER;
const docGroupOf=id=>DOC_GROUPS.find(g=>g.ids.includes(id))||DOC_OTHER;
// Секції й групи лише з уже знайденим; порожніх, заблокованих чи «невідомих» немає.
function groupsOf(ids,groups,other,of){
  const out=[];
  for(const g of [...groups,other]){const L=ids.filter(id=>of(id)===g);if(L.length)out.push({...g,list:L})}
  return out;
}
const shelfSections=()=>groupsOf(physItems(),SHELF_SECT,SHELF_OTHER,sectOf);
const docSections=()=>groupsOf(docItems(),DOC_GROUPS,DOC_OTHER,docGroupOf);

/* ---- набори: лише відомі члени, без кількості й майбутньої винагороди ---- */
function setsKnown(){
  return Object.keys(OSET).map(st=>({st,set:OSET[st],known:Object.keys(OD).filter(k=>OD[k].set===st&&s.odd[k]),done:setDone(st)}))
    .filter(x=>x.known.length);
}

/* ---- контекст і дії огляду ---- */
// ctx: 'shelf' — фізична полиця в нижній залі (чинні дії з речами); 'journal' — журнал у дорозі (лише огляд і читання).
function artCtx(){return popB==='cl:shelf'?'shelf':s.tab==='journal'?'journal':''}
// Реєстр дій огляду. Кожна дія: ready(id,ctx) — чи доступна саме тут; html(id,ctx); hint(id,ctx) — де її можна виконати.
const ART_ACTS=[
  {id:'read',ready:id=>isDoc(id)&&!s.oddRead[id],html:id=>btn('Прочитати','artRead',id)},
  {id:'show',ready:(id,ctx)=>ctx==='shelf'&&!!OD[id].show?.ready(),html:id=>btn(typeof OD[id].show.label==='function'?OD[id].show.label():OD[id].show.label,OD[id].show.act),
    hint:(id,ctx)=>ctx==='journal'&&OD[id].show?.ready()?'Показати можна біля полиці в нижній залі маяка або в розмові із Зиновієм.':''},
  {id:'gift',ready:(id,ctx)=>ctx==='shelf'&&!!OD[id].gift&&!s.oddFate[id]&&OD[id].gift.ready(),html:id=>btn(OD[id].gift.label,'shelfGive',id),
    hint:(id,ctx)=>ctx==='journal'&&OD[id].gift&&!s.oddFate[id]&&OD[id].gift.ready()?'Передати річ можна біля полиці в нижній залі маяка.':''},
  {id:'navLog',ready:id=>id==='logpage'&&!!s.oddRead.logpage,html:()=>navLogHTML()},
  // Огляд ключа хранителя (P4.7.4): одна відома ознака, без XP і без NPC; і на полиці, і в журналі.
  {id:'keyLook',ready:(id,ctx)=>id==='keeperkey'&&!!ctx&&!s.f.keyLook,html:()=>btn('Роздивитися ключ','keyLook')}
];
function artText(id){
  const it=OD[id],fate=s.oddFate[id]&&it.gift?.record;
  if(isDoc(id)&&!s.oddRead[id])return 'Знайдений, ще не прочитаний. Можна розгорнути й прочитати.';
  const more=typeof it.more==='function'?it.more():'';
  return (fate?`${it.d}</p><p class="m">${fate}`:it.d)+(more?`</p><p>${more}`:'');
}
const artIcon=id=>shelfIcon(id);
// Посилання на нотатки, де ця річ — уже відоме джерело.
function artTopicLinks(id){
  return NOTE_TOPICS.filter(t=>topicKnown(t.id)&&topicFacts(t.id).some(f=>f.ref==='odd:'+id))
    .map(t=>btn('Нотатки: '+t.n,'noteOpen',t.id,{cls:'toggle'})).join('');
}
function artDetailHTML(id,ctx){
  if(!oddKnown(id))return '';
  const it=OD[id];
  const acts=ART_ACTS.filter(a=>a.ready(id,ctx)).map(a=>a.html(id,ctx)).join('');
  const hints=ART_ACTS.map(a=>a.hint?.(id,ctx)).filter(Boolean).map(t=>`<p class="m">${t}</p>`).join('');
  const kind=isDoc(id)?(s.oddRead[id]?'документ':'документ · не прочитано'):sectOf(id).n;
  const medallion=id==='medallion'&&ctx!=='bench';
  return `<article class="art-detail" aria-labelledby="art-h-${id}">
    <div class="shelf-item">${medallion?medArchiveImage():pimg(icoURL(artIcon(id)),72,72,'','')}<div><span class="art-k">${kind}</span><h3 id="art-h-${id}" tabindex="-1">${it.n}</h3><p>${medallion?medArchiveText():artText(id)}</p></div></div>
    ${medallion?medArchiveSides():''}
    ${hints}<div class="act">${acts}${artTopicLinks(id)}</div></article>`;
}

/* ---- галерея й архів: один рендерер для полиці в залі й журналу ---- */
const artTile=(id,act)=>`<button type="button" class="shelf-slot${isDoc(id)&&!s.oddRead[id]?' unread':''}" data-a="${act}" data-i="${id}" aria-label="${OD[id].n}${isDoc(id)&&!s.oddRead[id]?', не прочитано':''}">
      ${pimg(icoURL(artIcon(id)),36,36,'','')}<span>${OD[id].n}</span>${isDoc(id)&&!s.oddRead[id]?'<i class="unread-mark" aria-hidden="true">•</i>':''}</button>`;
function setsHTML(act){
  const L=setsKnown();if(!L.length)return '';
  return `<div class="sets"><h3>Набори</h3>${L.map(({st,set,known,done})=>`<div class="set${done?' done':''}" id="set-${st}" tabindex="-1"><b>${done?'✓ ':''}${set.n}</b>
    <div class="set-m">${known.map(k=>`<button type="button" class="set-link" data-a="${act}" data-i="${k}">${OD[k].n}</button>`).join('')}</div>
    ${done?`<p class="m">Набір зібрано (${set.gt}).</p>`:'<p class="hint">Здається, на полиці бракує ще чогось схожого.</p>'}</div>`).join('')}</div>`;
}
function galleryHTML(act){
  const secs=shelfSections();
  if(!secs.length)return '<p class="m">На полиці поки порожньо.</p>';
  return secs.map(g=>`<div class="shelf-sec" role="group" aria-label="${g.n}"><h3>${g.n}</h3><div class="shelf-grid">${g.list.map(id=>artTile(id,act)).join('')}</div></div>`).join('')+setsHTML(act);
}
function archiveHTML(act){
  const secs=docSections();
  if(!secs.length)return '<p class="m">Документів поки немає.</p>';
  return secs.map(g=>`<div class="shelf-sec" role="group" aria-label="${g.n}"><h3>${g.n}</h3><div class="shelf-grid docs">${g.list.map(id=>artTile(id,act)).join('')}</div></div>`).join('');
}

/* ---- дослідницькі нотатки: реєстр фактів ---- */
// kind: obs — спостереження; found — виявлено (ще не оглянуто); doc — документ (посилання); part — прочитана частина документа;
// say — свідчення; item — річ (посилання); fact — встановлений факт; hyp — припущення (окремий розділ; у .3 таких немає).
const NOTE_TOPICS=[
  {id:'martin',n:'«Мартин»'},
  {id:'stones',n:'Камені з написами'},
  {id:'keeper',n:'Сховок хранителя'},
  {id:'legacy',n:'Спадщина хранителів'}
];
const NOTE_KINDS={fact:'Встановлено',obs:'Спостереження',found:'Виявлено, ще не оглянуто',part:'Прочитане',say:'Свідчення',doc:'Документи',item:'Речі',hyp:'Припущення'};
const MARTIN_ZONES=['deck','hold','navigator','galley'];
// Стан скриньки — не спостереження (вміст уже на полиці й в архіві).
const ZONE_NOTE_SKIP=['navCache'];
// Спостереження зон «Мартина» — це чинні огляди (localProgress) з їхніми чинними текстами; виявлене світлом без огляду — окремо.
function zoneFacts(){
  const out=[];
  for(const zid of MARTIN_ZONES){
    const z=localDef(zid),p=s.localProgress?.[zid];
    if(!z||!p||typeof p!=='object')continue;
    for(const [k,o] of Object.entries(z.objects||{})){
      if(!o.text||ZONE_NOTE_SKIP.includes(k))continue;
      const id='zone:'+zid+':'+k;
      if(p[k]){const t=localObservation(o,p);if(t)out.push({id,kind:'obs',text:t})}
      else if(p.xl?.[k])out.push({id,kind:'found',text:(o.label&&localLabel(o,p)||'').replace(/^(Оглянути|Роздивитися)\s+/,'').replace(/^./,c=>c.toUpperCase())+'.'});
    }
  }
  return out;
}
const CLUE={
  'martin.navLog':{topic:'martin',kind:'part',known:()=>!!s.localProgress?.hold?.navLog,text:()=>'Зворот сторінки суднового журналу: '+Q(NAV_REVERSE),ref:'odd:logpage'},
  'martin.navTalk':{topic:'martin',kind:'say',known:()=>!!s.localProgress?.hold?.navTalk,text:()=>'Зиновій про позначки на кільцях: '+Q(NAV_TALK_Q)},
  'martin.ladle':{topic:'martin',kind:'say',known:()=>!!s.f.martinLadleStory,text:()=>'Зиновій про черпак: '+Q(MARTIN_LADLE_Q),ref:'odd:mladle'},
  'martin.logMargin':{topic:'martin',kind:'say',known:()=>!!s.f.martinLogStory,text:()=>MARTIN_LOG_MARGIN+' Зиновій: '+Q(MARTIN_LOG_Q+('martinLogHeardTracks' in s.f?' '+martinLogMemory(s.f.martinLogHeardTracks):'')),ref:'odd:logpage'},
  // P4.7.4: фізична знахідка, а не висновок із написів (сховок можна знайти й без жодного прочитаного каменя).
  'stones.cache':{topic:'stones',kind:'fact',known:()=>!!s.f.cache,text:()=>'Під плитою біля вогнища в нижній залі знайшовся сховок Остапа.',ref:'odd:keeperkey'},
  // Зв'язок — лише коли прочитано всі три написи й сховок уже відкрито; лише фактично прочитані слова.
  'stones.link':{topic:'stones',kind:'fact',known:()=>!!s.f.cache&&runesAll(),text:()=>`Прочитані написи — ${['a','b','c'].map(k=>RUNE[k].t).join(', ')} — вказували саме туди: під вогонь.`}
};
// Три камені: прочитаний напис — чинний факт s.runes, текст — чинний опис RUNE (обставини), замальовка — спрайт цього каменя.
for(const k of ['a','b','c'])CLUE['stones.rune.'+k]={topic:'stones',kind:'obs',known:()=>!!(s.runes||{})[k],text:()=>RUNE[k]?.d||'',img:()=>runeSketchURL(k)};
const TOPIC_ITEMS={martin:['mplate','mbell','mladle','mboat','mpan','logpage','navnote','mrecipes','mdiary'],stones:['keeperkey'],keeper:['keeperkey','keeperbook'],legacy:['kdiary','kreg','kobs','kdraw']};
// Усі відомі факти теми: спершу реєстр CLUE, далі похідні спостереження зон, далі посилання на відомі речі й документи.
function topicFacts(tid){
  const out=[];
  if(tid==='martin')out.push(...zoneFacts());
  for(const [id,c] of Object.entries(CLUE))if(c.topic===tid&&c.known())out.push({id,kind:c.kind,text:c.text(),ref:c.ref,img:c.img?.(),iw:c.iw,ih:c.ih});
  for(const k of TOPIC_ITEMS[tid]||[])if(oddKnown(k))out.push({id:'odd:'+k,kind:isDoc(k)?'doc':'item',ref:'odd:'+k,text:OD[k].n});
  return out;
}
// Тема існує, лише коли в ній є щось, крім посилань на речі (інакше це дублювало б полицю).
const topicKnown=tid=>topicFacts(tid).some(f=>f.kind!=='item'&&f.kind!=='doc');
const notesTopics=()=>NOTE_TOPICS.filter(t=>topicKnown(t.id));
function notesHTML(sel){
  const L=notesTopics();if(!L.length)return '';
  const cur=L.find(t=>t.id===sel)||L[0];
  let h=`<div class="bm notes-t" role="tablist" aria-label="Теми нотаток">${L.map(t=>btn(t.n,'noteOpen',t.id,{cls:t.id===cur.id?'on':''})).join('')}</div>`;
  h=jnBackBtn('')+h;
  const facts=topicFacts(cur.id);
  h+=`<div class="notes-p" role="region" aria-label="${cur.n}"><h3 id="note-h" tabindex="-1">${cur.n}</h3>`;
  for(const kind of ['fact','obs','found','part','say','doc','item','hyp']){
    const F=facts.filter(f=>f.kind===kind);if(!F.length)continue;
    h+=`<h4>${NOTE_KINDS[kind]}</h4><ul class="notes-l">${F.map(f=>{
      const link=f.ref&&f.ref.startsWith('odd:')&&oddKnown(f.ref.slice(4))?btn(kind==='doc'||kind==='item'?f.text:'Відкрити','artOpen',f.ref.slice(4),{cls:'set-link'}):
        f.ref&&refValid(f.ref)&&refTopic(f.ref)&&refTopic(f.ref)!==cur.id?btn('Нотатки: '+NOTE_TOPICS.find(t=>t.id===refTopic(f.ref)).n,'noteOpen',refTopic(f.ref),{cls:'set-link'}):'';
      return `<li>${f.img?`<span class="note-img">${pimg(f.img,f.iw||54,f.ih||34,'','')}</span>`:''}${kind==='doc'||kind==='item'?link+(kind==='doc'&&!s.oddRead[f.ref.slice(4)]?' <span class="m">не прочитано</span>':''):f.text+(link?' '+link:'')}</li>`}).join('')}</ul>`;
  }
  return h+'</div>';
}

/* ---- значущість для літопису: які факти стають записами ---- */
// Унікальні знахідки (усі OD), завершені набори, приховані місця, підтверджені висновки досліджень, перші перемоги над
// ватажками. Атмосферні деталі, огляди й свідчення — лише в нотатках.
// open(id) — куди веде кнопка «Переглянути» (лише якщо ціль уже відкрита); місця мапи й звитяги посилання не мають.
const CHRON_REF={
  odd:{valid:id=>oddKnown(id),open:id=>{jnGo('journal',isDoc(id)?'documents':'shelf');JN.sel=id;JN.focus='art-h-'+id}},
  set:{valid:st=>own(OSET,st)&&setDone(st),open:st=>{jnGo('journal','shelf');JN.sel='';JN.focus='set-'+st}},
  // Приховані місця: відсік «Мартина» й прохід у нижній залі маяка (P4.7.4); перехід — до теми їхнього дослідження.
  zone:{valid:id=>id==='navigator'?!!s.localProgress?.hold?.navOpen:id==='keeper'?!!s.localProgress?.hall?.open:
      id==='kstudy'?!!s.localProgress?.hall?.open&&!!s.localProgress?.kstudy?.visited:id==='shellShoal'&&!!s.f.shellShoal,
    topic:id=>id==='keeper'?'keeper':id==='kstudy'?'legacy':id==='shellShoal'?'shells':'martin'},
  note:{valid:t=>NOTE_TOPICS.some(x=>x.id===t)&&topicKnown(t),topic:t=>t},
  loc:{valid:id=>own(LOC,id)&&own(s.disc,id)&&!!s.disc[id]},
  yard:{valid:id=>!!s.yardRead?.[id]&&YARD_TRACES.some(row=>row[0]===id)},
  tac:{valid:id=>own(CHRON_TACTICS,id)},
  boss:{valid:t=>own(EN,t)&&(t===SHELL_WIN?!!s.f.shellbackWon:!!EN[t].boss)}
};
const refSplit=ref=>{const i=typeof ref==='string'?ref.indexOf(':'):-1;return i<1?null:[ref.slice(0,i),ref.slice(i+1)]};
const refType=r=>r&&own(CHRON_REF,r[0])?CHRON_REF[r[0]]:null;
function refValid(ref){const T=refType(refSplit(ref));return !!T&&!!T.valid(refSplit(ref)[1])}
// Тема нотаток, до якої веде запис (для прихованих місць — тема їхнього дослідження), лише якщо вона вже відома.
function refTopic(ref){const r=refSplit(ref),T=refType(r);const t=r&&T?.topic?.(r[1]);return t&&topicKnown(t)?t:''}
const refLinkable=ref=>refValid(ref)&&(!!refType(refSplit(ref)).open||!!refTopic(ref));

/* ---- дії журналу й літопису ---- */
function artOpen(id){
  if(!oddKnown(id))return;
  if(popB==='cl:shelf'){shelfSelected=id;shelfMode=isDoc(id)?'docs':'items';JN.focus='art-h-'+id}
  else{
    if(JN.sel===id&&s.tab==='journal')return;
    jnPush('act:artOpen:'+id);
    jnGo('journal',isDoc(id)?'documents':'shelf');JN.sel=id;JN.focus='art-h-'+id;
  }
  if(id==='logpage'&&s.oddRead[id])setCheck(id);
}
// Назад: верхній кадр стеку (звідки прийшли за посиланням), інакше з огляду до галереї. Ціль перевіряється заново.
function artBack(){
  const f=JN.stack.pop();
  if(!f){if(JN.sel){JN.focus='act:artOpen:'+JN.sel;JN.sel='';dirty=1}return}
  if(f.v==='pop'&&shelfVisible()){
    s.tab=f.tab;popB='cl:shelf';shelfSelected=f.sel&&oddKnown(f.sel)?f.sel:'';shelfMode=f.mode;JN.sel='';
  }else if(f.v==='zone'&&localDef(f.zone)){popB='';s.tab=f.tab;s.localZone=f.zone;JN.sel='';localSanitize()}
  else if(f.v==='chron'){jnGo('chron');JN.sel='';JN.chronX=f.x}
  else if(f.v==='j'){jnGo('journal',f.jt);JN.sel=f.sel&&oddKnown(f.sel)?f.sel:'';JN.note=f.note||JN.note}
  else{jnGo('journal','shelf');JN.sel=''}
  JN.focus=f.focus||'';dirty=1;
}
function noteOpen(t){
  if(!topicKnown(t))return;
  if(s.tab==='journal'&&s.jt==='notes'&&!popB){JN.note=t;JN.focus='note-h';dirty=1;return}
  jnPush('act:noteOpen:'+t);
  jnGo('journal','notes');JN.note=t;JN.sel='';JN.focus='note-h';
}
function chronRef(ref){
  if(s.tab!=='chron'||!refLinkable(ref))return;
  jnPush('act:chronRef:'+ref);
  const id=refSplit(ref)[1],T=refType(refSplit(ref));
  if(T.open)T.open(id);else{jnGo('journal','notes');JN.note=refTopic(ref);JN.sel='';JN.focus='note-h'}
}
// Після перерендеру: повернути прокрутку стрічки й фокус туди, куди вела навігація.
function jnRestore(){
  if(typeof document==='undefined'||!document.querySelector)return;
  if(s.tab==='chron'&&JN.chronX!=null){const tl=document.querySelector('.chr-tl');if(tl){tl.scrollLeft=JN.chronX;JN.chronX=null}}
  const F=JN.focus;if(!F)return;JN.focus='';
  // Кілька цілей через «||»: перша, що є на екрані (наприклад, кнопка відстеження, інакше заголовок картки).
  for(const f of F.split('||')){
    let el=null;
    if(f.startsWith('act:')){const r=f.slice(4),i=r.indexOf(':'),a=r.slice(0,i),d=r.slice(i+1);
      el=[...document.querySelectorAll(`[data-a="${a}"]`)].find(e=>e.dataset.i===d&&e.offsetParent!==null)||null}
    else{el=document.getElementById(f);if(el&&el.offsetParent===null)el=null}
    if(el?.focus){el.focus({preventScroll:false});return}
  }
}
function journalArtHTML(kind){
  const id=JN.sel;
  if(id&&oddKnown(id)&&(kind==='documents')===isDoc(id))
    return artDetailHTML(id,'journal')+jnBackBtn(isDoc(id)?'До архіву':'До полиці');
  return jnBackBtn('')+(kind==='documents'?archiveHTML('artOpen'):galleryHTML('artOpen'));
}
