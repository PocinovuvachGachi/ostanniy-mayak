/* P4.7.3 (#193): полиця, архів, огляд, нотатки й літопис над чинними фактами.
   Порожній старт, перша річ і перший документ окремо, непрочитане, набори в різних порядках і стара виплата, подарунок і показ
   у контексті, зворот сторінки, нотатки лише з відомого, посилання й ref, збереження значущих записів, міграція, побічні ефекти. */
require('../harness.js')(String.raw`
(()=>{
let fails=0;const A=(ok,m)=>{if(!ok){fails++;console.log('FAIL',m)}};
let raw;localStorage.getItem=()=>raw;localStorage.setItem=(k,v)=>{raw=v};
const reload=()=>{save();load()};
const drain=()=>{while(s.dlg.length)act('dlgok')};
const base=()=>{s=fresh();s.tabs.shore=1;s.tabs.tower=1;s.tabs.journal=1;s.tabs.chron=1;s.b.hearth=1;s.tab='home';s.tutSeen={};s.tutPending=[];popB='';jnReset()};
const refs=()=>s.mom.filter(m=>m.ref).map(m=>m.ref);
const jt=t=>{act('tab','journal');act('jt',t)};
const sub=()=>[...rJournal().matchAll(/data-a="jt" data-i="([a-z]+)"/g)].map(x=>x[1]);
const openShelf=()=>{act('tab','tower');act('bpop','cl:shelf')};

/* 1. Порожній старт: жодних порожніх секцій, вкладок і записів. */
base();
A(!sub().includes('shelf')&&!sub().includes('documents')&&!sub().includes('notes'),'на старті немає полиці, архіву й нотаток у журналі');
A(!shelfVisible()&&!shelfSections().length&&!notesTopics().length&&!refs().length,'на старті фізичної полиці, секцій, тем і посилань немає');

/* 2. Перша фізична річ. */
base();odd('seaglass');drain();
A(sub().includes('shelf')&&!sub().includes('documents'),'перша річ відкриває полицю, але не архів');
A(shelfSections().map(g=>g.id).join()==='shore'&&!/shelf-space/.test(galleryHTML('artOpen')),'одна секція «Дари берега», без порожніх місць');
A(refs().join()==='odd:seaglass','знахідка — один запис літопису з ref');
odd('seaglass');readOddDocument('seaglass');setCheck('seaglass');
A(refs().length===1,'повтор знахідки чи огляду не дублює запис');

/* 3. Перший документ окремо: архів без порожньої полиці, текст не розкривається до читання. */
base();odd('letter1',undefined,{popup:false});
A(sub().includes('documents')&&!sub().includes('shelf'),'лише документ: архів є, полиці речей немає');
A(shelfVisible()&&shelfPopHTML().includes('Лист у пляшці')&&!/data-a="shelfMode"/.test(shelfPopHTML()),'фізична полиця веде до архіву без порожньої галереї');
jt('documents');
A(rJournal().includes('не прочитано')&&!rJournal().includes(OD.letter1.d.slice(1,40)),'непрочитаний документ у списку без тексту');
act('artOpen','letter1');
A(rJournal().includes('Прочитати')&&!rJournal().includes(OD.letter1.d.slice(1,40)),'у картці — лише явна дія «Прочитати»');
const m1=s.mom.find(m=>m.ref==='odd:letter1');
A(m1&&!m1.d.includes(OD.letter1.d.slice(1,40))&&!notesHTML('martin').includes('Мамо'),'літопис і нотатки не розкривають текст документа');
act('artRead','letter1');
A(s.oddRead.letter1&&rJournal().includes(OD.letter1.d.slice(1,40)),'після читання текст видно');
const xpRead=s.h.xpb;act('artRead','letter1');A(s.h.xpb===xpRead&&refs().filter(r=>r==='odd:letter1').length===1,'повторне читання без наслідків');

/* 4. Набір «Мартина»: обидва порядки й стара виплата — рівно одна нагорода й один запис. */
for(const order of ['itemsFirst','pageFirst']){
  base();s.f.zinovii=1;const fp0=s.h.fp||0;
  // Як у грі: після знахідки шлях отримання викликає setCheck (collFind, readOddDocument).
  const items=()=>{for(const k of ['mplate','mbell','mladle']){odd(k,undefined,{popup:false});setCheck(k)}};
  const page=()=>{odd('logpage',undefined,{popup:false});readOddDocument('logpage')};
  if(order==='itemsFirst'){items();A(!s.oset?.martin,'без прочитаної сторінки набір не завершено');page()}else{page();A(!s.oset?.martin,'лише сторінка — набір ще не зібрано');items()}
  drain();
  A(s.oset.martin&&s.h.fp===fp0+1&&refs().filter(r=>r==='set:martin').length===1,'набір: '+order+' — одна нагорода, один запис');
  reload();setCheck('mplate');setCheck('logpage');openShelf();act('shelfInspect','logpage');popB='';
  A(s.h.fp===fp0+1&&refs().filter(r=>r==='set:martin').length===1,'набір: '+order+' — reload і повторні перевірки нічого не повторюють');
  const sets=setsHTML('artOpen');
  A(sets.includes('Набір зібрано')&&sets.includes(OD.logpage.n),'завершений набір показує позначку, винагороду й документ-посилання');
}
base();s.f.martinSet=1;s.h.fp=1;for(const k of ['mplate','mbell','mladle','logpage'])s.odd[k]=1;s.oddRead.logpage=1;reload();
setCheck('logpage');
A(s.h.fp===1&&s.oset.martin,'стара виплата за «Мартин» не повторюється');

/* 5. Незавершений набір: лише відомі члени, без кількості й майбутньої винагороди. */
base();odd('spiral',undefined,{popup:false});
const part=setsHTML('artOpen');
A(part.includes(OD.spiral.n)&&!part.includes(OD.pearl.n)&&!part.includes(OD.ear.n)&&!part.includes(OSET.shells.gt)&&!/\d+\s*\/\s*\d+|%/.test(part),'незавершений набір: лише відоме, без N/M, відсотків і винагороди');

/* 6. Подарунок і показ — лише в чинному контексті; у журналі — пояснення, де це зробити. */
base();s.f.horpyna=1;odd('woodhorse',undefined,{popup:false});
jt('shelf');act('artOpen','woodhorse');
A(!rJournal().includes(OD.woodhorse.gift.label)&&rJournal().includes('біля полиці'),'у журналі подарунок недоступний, є підказка');
act('shelfGive','woodhorse');A(!s.oddFate.woodhorse,'дія подарунка з журналу не спрацьовує');
openShelf();act('shelfInspect','woodhorse');
A(shelfPopHTML().includes(OD.woodhorse.gift.label),'біля фізичної полиці подарунок є');
act('shelfGive','woodhorse');drain();
A(s.oddFate.woodhorse&&shelfPopHTML().includes(OD.woodhorse.gift.record)&&shelfIcon('woodhorse')==='lore','після подарунка — пам’ятний запис, предмет не повертається');
popB='';
base();s.f.zinovii=1;odd('mladle',undefined,{popup:false});
jt('shelf');act('artOpen','mladle');
A(!rJournal().includes(MARTIN_LADLE_LABEL)&&rJournal().includes('Зиновієм'),'у журналі показати черпак не можна, є підказка');
openShelf();act('shelfInspect','mladle');A(shelfPopHTML().includes(MARTIN_LADLE_LABEL),'біля полиці показати черпак можна, як раніше');
popB='';

/* 7. Зворот сторінки й набір: шлях у архів. */
base();s.f.rats=1;s.localProgress.hold={navDoor:1};s.odd.logpage=1;s.oddRead.logpage=1;
jt('documents');act('artOpen','logpage');
A(rJournal().includes('Оглянути зворот сторінки'),'зворот сторінки — у картці архіву');
act('navLog');A(s.localProgress.hold.navLog&&rJournal().includes(NAV_REVERSE),'зворот прочитано в архіві');

/* 8. Нотатки — лише відоме; виявлене світлом відрізняється від оглянутого; свідчення — після розмови. */
base();
A(!notesTopics().length,'без фактів тем немає');
s.localProgress.hold={visited:1,xl:{xlWear:1}};
A(notesTopics().map(t=>t.id).join()==='martin'&&notesHTML('martin').includes('Виявлено, ще не оглянуто')&&!notesHTML('martin').includes('витерті до світлого дерева'),'виявлена деталь — без опису');
s.localProgress.hold.xlWear=1;
A(notesHTML('martin').includes('витерті до світлого дерева'),'оглянута деталь — із чинним описом');
A(!notesHTML('martin').includes(NAV_TALK_Q.slice(0,30)),'свідчення Зиновія ще не відоме');
s.localProgress.hold.navTalk=1;A(notesHTML('martin').includes(NAV_TALK_Q.slice(0,30)),'після розмови свідчення в нотатках');
A(!/Припущення/.test(notesHTML('martin')),'припущень немає — розділ не показується');
s.runes={a:1};A(notesTopics().some(t=>t.id==='stones')&&notesHTML('stones').includes(RUNE.a.d.slice(0,20))&&!notesHTML('stones').includes(RUNE.b.d.slice(0,20)),'камені: лише прочитаний напис');

/* 9. Посилання й ref: невідоме не стає активним посиланням. */
base();
A(!refValid('odd:medallion')&&!refValid('odd:nope')&&!refValid('bogus')&&!refValid('set:shells')&&!refValid(42),'невідомі й невалідні ref не дійсні');
chronRef('odd:medallion');A(s.tab==='home','перехід за невідомим ref не відбувається');
odd('medallion',undefined,{popup:false});act('tab','chron');
A(rChron().includes('data-a="chronRef" data-i="odd:medallion"'),'відома знахідка має посилання в літописі');
chronRef('odd:medallion');render();
A(s.tab==='journal'&&s.jt==='shelf'&&JN.sel==='medallion'&&JN.stack.at(-1)?.v==='chron'&&rJournal().includes('До літопису'),'перехід із літопису до огляду');
act('artBack');A(s.tab==='chron','повернення до літопису');

/* 10. Захищене збереження: 1000 звичайних подій не витісняють значущих. */
base();odd('seaglass',undefined,{popup:false});odd('letter1',undefined,{popup:false});
for(let i=0;i<1000;i++)mom('lvl','Рівень '+i,'');
const free=s.mom.filter(m=>!momProt(m)).length;
A(free===MOM_FREE&&s.mom.some(m=>m.ref==='odd:seaglass')&&s.mom.some(m=>m.ref==='odd:letter1')&&s.mom[0].k==='start','звичайні — кільцевий буфер 400, значущі й початок збережені');
A(s.mom.filter(m=>m.k==='lvl').at(-1).n==='Рівень 999'&&s.mom.filter(m=>m.k==='lvl')[0].n==='Рівень 600','витісняються найстаріші звичайні');

/* 11. Міграція старих збережень: невідома дата, без вигаданого часу, без нагород, ідемпотентно. */
base();s.play=5000;s.eraT=[0,1200];s.disc.village=1;
s.mom=[{t:0,k:'start',n:'Пробудження',d:'',img:null,mj:1,e:0},{t:1300,k:'disc',n:LOC.village.n,d:'',img:null,mj:0,e:1}];
for(let i=0;i<398;i++)s.mom.push({t:1400+i,k:'lvl',n:'Старе '+i,d:'',img:null,mj:0,e:1});
s.odd={seaglass:1,logpage:1};s.oddRead={};s.oset={};
const xp0=s.h.xpb,play0=s.play,era0=JSON.stringify(s.eraT),oldDates=s.mom.map(m=>m.t).join();
reload();
A(s.mom.find(m=>m.k==='disc').ref==='loc:village','старому відкриттю додано ref без дубля');
const rest=s.mom.filter(m=>m.nd);
A(rest.map(m=>m.ref).sort().join()==='odd:logpage,odd:seaglass','відомі знахідки відновлено з пам’яті');
A(rest.every(m=>m.nd===1)&&s.play===play0&&JSON.stringify(s.eraT)===era0&&s.h.xpb===xp0,'невідома дата, без змін часу, доби й досвіду');
A(s.mom.filter(m=>!m.nd).map(m=>m.t).join()===oldDates,'старі записи й дати збережено');
A(!s.mom.find(m=>m.ref==='odd:logpage').d.includes('туман прийшов'),'відновлений запис документа без тексту');
const n0=s.mom.length;reload();reload();A(s.mom.length===n0,'міграція ідемпотентна');
base();delete s.mom;s.odd={seaglass:1};raw=JSON.stringify(s);load();
A(s.mom[0].k==='start'&&s.mom.some(m=>m.ref==='odd:seaglass'&&m.nd),'старе збереження без літопису: відтворено й доповнено');

/* 12. Усі фізичні речі мають секцію, документи — групу; рендер без побічних ефектів. */
A(Object.keys(OD).filter(k=>!OD[k].doc).every(k=>sectOf(k)!==SHELF_OTHER),'кожна чинна фізична річ має тематичну секцію');
A(Object.keys(OD).filter(k=>OD[k].doc).every(k=>docGroupOf(k)!==DOC_OTHER),'кожен чинний документ має групу архіву');
base();for(const k of Object.keys(OD))s.odd[k]=1;s.runes={a:1,b:1,c:1};s.f.cache=1;
s.jt='shelf';const snap=JSON.stringify(s);
galleryHTML('artOpen');archiveHTML('artOpen');notesHTML('martin');notesHTML('stones');rChron();setsHTML('artOpen');rJournal();
A(JSON.stringify(s)===snap,'рендер полиці, архіву, нотаток і літопису нічого не змінює');
A(shelfShown().length===SHELF_MAX&&shelfSections().every(g=>shelfShown().includes(g.list.at(-1))),'велика колекція: на фізичній полиці представник кожної секції');
A(physItems().every(id=>galleryHTML('artOpen').includes('data-i="'+id+'"')),'у галереї доступна кожна річ');

/* 13. Нова гра й імпорт: нічого не переноситься. */
JN.sel='x';JN.stack=[{v:'chron'}];act('reset');act('resetYes');
A(!physItems().length&&!refs().length,'нова гра без старих знахідок і посилань');

console.log('fails',fails);
})();
`);
