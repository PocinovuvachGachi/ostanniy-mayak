/* P4.7.5 (#197): кімната за дверима — перше дослідження таємного кабінету хранителів.
   Детерміновано, лише штатні дії; стан проходу P4.7.4 створюємо справжньою послідовністю зали. */
require('../harness.js')(String.raw`
(()=>{
let fails=0;const A=(ok,m)=>{if(!ok){fails++;console.log('FAIL',m)}};
let raw;localStorage.getItem=()=>raw;localStorage.setItem=(k,v)=>{raw=v};
const reload=()=>{save();load()};
const drain=()=>{while(s.dlg.length)act('dlgok')};
const XP=()=>JSON.stringify([s.h.lvl,s.h.xp,s.h.xpb||0,s.h.sp||0,s.h.pts||0]);
const RES=()=>JSON.stringify(s.r);
const base=()=>{s=fresh();s.tabs.shore=1;s.tabs.tower=1;s.tabs.journal=1;s.tabs.chron=1;s.b.hearth=1;s.floors.hall=1;s.tab='tower';s.tutSeen={};s.tutPending=[];popB='';jnReset();hallSanitize()};
const hall=()=>{s.dlg=[];act('tab','tower');act('tt','cut');act('zoneEnter','hall')};
// Справжній шлях .4: плита → сховок → кладка → панель → ключ → кільця → засувка.
const openPassage=()=>{hall();for(const k of['plate','plateTest','plateLift'])act('zoneAct','hall:'+k);drain();
  for(const k of['seam','panelOpen','keyIn'])act('zoneAct','hall:'+k);
  const D={'000':[]},Q=[[0,0,0]],K=r=>r.join('');while(Q.length){const r=Q.shift();for(let i=0;i<3;i++)for(const d of[1,-1]){const n=klStep(r,i,d);if(!(K(n) in D)){D[K(n)]=[...D[K(r)],i+':'+(d>0?'cw':'ccw')];Q.push(n)}}}
  for(const st of D['231'])act('klTurn',st);act('klCheck');drain()};
const kp=()=>s.localProgress.kstudy||{};
const Z=k=>act('zoneAct','kstudy:'+k);
const enter=()=>{hall();act('zoneEnter','keeper');act('zoneEnter','kstudy')};

/* 1. До відкриття проходу кімнати немає. */
base();hall();act('zoneEnter','keeper');act('zoneEnter','kstudy');A(localCurrent()!=='kstudy','до проходу — ні порогу, ні кімнати');
s.localZone='kstudy';localSanitize();A(localCurrent()!=='kstudy','підставлена зона без проходу знімається');
for(const k of['shelf','desk','map','device','cabinet'])act('zoneAct','kstudy:'+k);A(!Object.keys(s.odd).some(k=>['kdiary','kreg','kobs','kdraw'].includes(k)),'без кімнати знахідок немає');
A(!localDef('kstudy').ready()&&!localEntries().includes('kstudy'),'вхід недоступний');

/* 2. Вхід, одноразовий вступ і запис у літописі; вихід і повторний вхід. */
base();openPassage();act('zoneEnter','keeper');
A(localEntries().includes('kstudy'),'з порогу — двері в кімнату');
const xp0=XP(),r0=RES(),lore0=loreRate(),books0=s.books.length;
act('zoneEnter','kstudy');
A(localCurrent()==='kstudy'&&kp().visited&&kp().intro,'увійшли');
A(s.dlg.some(d=>d.body.includes('останній відвідувач залишив це місце поспіхом')),'одноразовий вступ — погоджений текст');
A(s.mom.filter(m=>m.ref==='zone:kstudy').length===1&&s.mom.filter(m=>m.ref==='zone:keeper').length===1,'окремий запис кімнати в літописі');
drain();act('zoneBack','kstudy');A(localCurrent()==='keeper','на поріг');act('zoneEnter','kstudy');
A(!s.dlg.length&&s.mom.filter(m=>m.ref==='zone:kstudy').length===1,'повторний вхід — без вступу й без нового запису');
A(!/хранител/i.test(localDef('kstudy').title())&&!/Остап успадкував|поколін/i.test(rLocalZone()),'до читання — без всезнаючих пояснень');
A(rLocalZone().includes('без світла не розгледіти')||!!holdLight(),'без світла — природна підказка, що дрібниць не видно');
A(RS.length===RS.length&&!RS.some(r=>/kstudy|прилад|кабінет хранител/i.test(r.id+r.n)),'дерево досліджень без нових вузлів');

/* 3. Огляди в довільному порядку; документи — один раз, без досвіду, ресурсів і бонусу знань. */
const orders=[['desk','cabinet','map','device','shelf','shelfLow'],['shelf','shelfLow','device','map','cabinet','desk'],['map','device','desk','shelf','cabinet','shelfLow']];
for(const [oi,ord] of orders.entries()){
  base();openPassage();act('zoneEnter','keeper');act('zoneEnter','kstudy');drain();
  const x0=XP(),rr=RES(),l0=loreRate(),b0=s.books.length;
  act('zoneAct','kstudy:shelfLow');A(!s.odd.kobs,'нижня полиця — після огляду шафи · '+oi);
  for(const k of ord){Z(k);if(oi===1)reload()}
  A(['kdiary','kreg','kobs','kdraw'].every(id=>s.odd[id]===1&&!s.oddRead[id]),'усі чотири документи знайдено, ще не прочитано · '+oi);
  A(XP()===x0&&RES()===rr&&loreRate()===l0&&s.books.length===b0,'без досвіду, ресурсів, книг і бонусу знань · '+oi);
  for(const k of ord)Z(k);Z('shelf');Z('cabinet');reload();
  A(['kdiary','kreg','kobs','kdraw'].every(id=>s.mom.filter(m=>m.ref==='odd:'+id).length===1)&&XP()===x0,'повторні огляди не дублюють · '+oi);
  A(s.mom.filter(m=>/^odd:k(diary|reg|obs|draw)$/.test(m.ref||'')).every(m=>m.d==='Документ лежить в архіві хранителя.'),'літопис не розкриває тексту · '+oi);
}

/* 4. Архів «Спадщина хранителів»: лише після першого документа; текст лише після явного читання; перечитування. */
base();openPassage();act('zoneEnter','keeper');act('zoneEnter','kstudy');drain();
A(!docSections().some(g=>g.id==='legacy'),'групи в архіві ще немає');
Z('desk');A(docSections().find(g=>g.id==='legacy')?.list.join()==='kdiary','група з першим документом');
A(!artText('kdiary').includes('розбирав речі попередників')&&!JSON.stringify(topicFacts('legacy')).includes('розбирав'),'непрочитаний щоденник — без тексту');
act('artOpen','kdiary');A(s.tab==='journal'&&JN.sel==='kdiary','з кімнати — до архіву');
act('artRead','kdiary');
A(artText('kdiary').includes('Сьогодні знову розбирав речі попередників')&&artText('kdiary').includes('Креслення, залишені попередником, неповні')&&artText('kdiary').includes('Можливо, хранителі вже бачили щось подібне'),'щоденник: три погоджені записи');
act('artBack');A(localCurrent()==='kstudy','назад у ту саму кімнату');
const x1=XP();act('artOpen','kdiary');act('artRead','kdiary');act('artBack');A(XP()===x1&&localCurrent()==='kstudy','перечитування без витрат');
Z('shelf');Z('shelfLow');Z('cabinet');
for(const id of['kreg','kobs','kdraw']){act('artOpen',id);act('artRead',id);act('artBack')}
A(artText('kreg').includes('Приймаючи вогонь, хранитель приймає також пам’ять тих, хто беріг його раніше.')&&artText('kreg').includes('вологи'),'реєстр: погоджена цитата й пошкоджені сторінки');
A(['проти вітру','вода біля скель світилася','Далекі вогні','Стрілка приладу змістилася'].every(t=>artText('kobs').includes(t)),'журнал спостережень: чотири погоджені записи');
A(['Кільця можна повертати незалежно','Скло не схоже на звичайне','Порожнє гніздо — призначення невідоме'].every(t=>artText('kdraw').includes(t)),'креслення: три погоджені примітки');
A(!/\d{3,4}\s*р|року|[А-ЯІЇЄ][а-яіїє]+ [А-ЯІЇЄ][а-яіїє]+енко/.test(['kreg','kobs','kdiary'].map(artText).join(' ')),'без нових дат і імен');
A(localDef('kstudy').title()==='Кабінет хранителів','після прочитаного — назва кабінету');

/* 5. Карта, прилад, знак; світло й гейти. */
base();openPassage();act('zoneEnter','keeper');act('zoneEnter','kstudy');drain();
const disc0=JSON.stringify(s.disc);
Z('glass');Z('socket');A(!kp().glass&&!kp().socket,'деталі приладу — після огляду самого приладу');
Z('map');Z('device');Z('glass');Z('socket');Z('rings');
A(JSON.stringify(s.disc)===disc0&&kp().map,'карта без нових місць на мапі');
A(!JSON.stringify(topicFacts('legacy')).match(/ремонт|запуст|призначення приладу —|Мла походить/i),'нотатки без висновків про функцію');
A(!s.inv.kdevice&&!Object.keys(s.inv||{}).some(k=>/device|прилад/i.test(k)),'прилад лишається в кімнаті');
A(!topicFacts('legacy').some(f=>f.id==='legacy.ostap'),'висновок про Остапа — лише після щоденника');
Z('plate');A(!kp().plate,'табличку без світла не оглянути');
// Світло: каганець (базове) виявляє табличку; огляд — окремо.
s.inv.lamp=1;s.eq.light='lamp';act('zoneBack','kstudy');act('zoneEnter','kstudy');
A(toolOpen('light')&&XTOOLS.light.where(),'у кімнаті з каганцем — ручне світло');
xlStart([198,108]);A(kp().xl?.plate===1&&!kp().plate,'світло виявило табличку');
A(topicFacts('legacy').some(f=>f.id==='legacy.plateFound')&&!topicFacts('legacy').some(f=>f.id==='legacy.plate'),'до огляду — лише «виявлено»');
xlStop();const x2=XP();Z('plate');
A(kp().plate===1&&XP()===x2&&topicFacts('legacy').some(f=>f.id==='legacy.plate')&&!topicFacts('legacy').some(f=>f.id==='legacy.plateFound'),'оглянуто: замальовка знака, без винагороди');
A(!/цивіліз|орден|означає/i.test(KS_TXT.plate+CLUE['legacy.plate'].text()),'знак без назви цивілізації чи значення');
// Знак: одна функція для таблички й замальовки, контур за референсом.
{const b=pbuf(140,140);drawKeeperSign(b,6,3,1,'c','8');const P=(x,y)=>pget(b,x-70,y-22);
 A(P(140,25)==='c'&&P(204,92)==='c'&&P(76,92)==='c'&&P(140,159)==='c','ромб — вершини');
 A(P(140,70)==='c'&&P(104,100)==='c'&&P(176,100)==='c'&&P(85,92)==='c'&&P(195,92)==='c','вісь, вертикальні краї контуру, відгалуження');
 A(P(140,100)==='8'&&P(140,108)==='8'&&P(140,87)!=='8','заповнена точка (r10) трохи нижче центру ромба');
 A(typeof kstudyPlateArt==='function'&&String(kstudyPlateArt).includes('drawKeeperSign')&&String(keeperSignArt).includes('drawKeeperSign'),'табличка й замальовка — та сама функція знака')}
// Повторні огляди без нових записів.
const m0=s.mom.length;for(const k of['map','device','glass','socket','rings','plate'])Z(k);A(s.mom.length===m0,'огляди не засмічують літопис');

/* 6. Нотатки «Спадщина хранителів» і літопис: лише відоме, без дублів; навігація. */
Z('desk');act('artOpen','kdiary');act('artRead','kdiary');act('artBack');
A(topicFacts('legacy').some(f=>f.id==='legacy.gen')&&topicFacts('legacy').some(f=>f.id==='legacy.ostap'),'після щоденника — покоління й спроба Остапа');
A(refLinkable('zone:kstudy')&&refTopic('zone:kstudy')==='legacy','запис кімнати веде до нотаток');
act('tab','chron');act('chronRef','zone:kstudy');A(s.jt==='notes'&&JN.note==='legacy','літопис → нотатки');act('artBack');A(s.tab==='chron','назад до літопису');
enter();act('noteOpen','legacy');act('artBack');A(localCurrent()==='kstudy','з кімнати до нотаток і назад');

/* 7. Збереження поточної версії й санітизація. */
reload();A(localCurrent()==='kstudy'&&kp().plate===1&&s.oddRead.kdiary===1,'reload у кімнаті');
base();openPassage();act('zoneEnter','keeper');act('zoneEnter','kstudy');drain();
s.localProgress.kstudy={...kp(),desk:'так',glass:1,device:0,shelfLow:1,bogus:5};reload();
A(kp().desk===1&&s.odd.kdiary===1&&!kp().glass&&!kp().shelfLow,'санітизація: прапорці й залежності');
base();s.localProgress.kstudy={visited:1,shelf:1};raw=JSON.stringify(s);load();A(!Object.keys(kp()).length,'без проходу — без стану кімнати');

/* 8. Незмінність .4, «Мартина», інших документів, study. */
base();A(OD.logpage&&OD.navnote&&OD.keeperbook&&OD.letter1&&!OD.kdiary.book&&OD.kdiary.xp===0,'інші документи на місці; нові — xp:0, не книги');
A(KL_GOAL.join()==='2,3,1'&&NAV_SOLUTION.join()==='0,2,3','механізми .4 і «Мартина» не змінено');
A(localDef('study')===null&&typeof rStudy==='function','звичайний кабінет Остапа — окремо');
// Debug: валідний прохід, без знахідок.
base();DBG.find(d=>d[0]==='Кімната за дверима')[1]();
A(localCurrent()==='keeper'&&s.localProgress.hall.open===1&&!s.odd.kdiary,'debug — на порозі з відкритим проходом, без знахідок');

console.log('fails',fails);
})();
`);
