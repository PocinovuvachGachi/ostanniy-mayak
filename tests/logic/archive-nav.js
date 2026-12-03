/* P4.7.3, рев'ю #194: міграція літопису (втрачені місця, давній набір «Мартина», санітизація без скидання сейву),
   висновки досліджень у літописі, повернення між літописом, наборами, речами, архівом і нотатками, скидання навігації. */
require('../harness.js')(String.raw`
(()=>{
let fails=0;const A=(ok,m)=>{if(!ok){fails++;console.log('FAIL',m)}};
let raw;localStorage.getItem=()=>raw;localStorage.setItem=(k,v)=>{raw=v};
const reload=()=>{save();load()};
const drain=()=>{while(s.dlg.length)act('dlgok')};
const base=()=>{s=fresh();s.tabs.shore=1;s.tabs.tower=1;s.tabs.journal=1;s.tabs.chron=1;s.tabs.map=1;s.b.hearth=1;s.tab='home';s.tutSeen={};s.tutPending=[];popB='';jnReset()};
const R=r=>s.mom.filter(m=>m.ref===r);
const START={t:0,k:'start',n:'Пробудження',d:'',img:null,mj:1,e:0};
const MARTIN=Object.keys(OD).filter(k=>OD[k].set==='martin');

/* 1. Точний випадок рев'ю: start, відоме місце, давня виплата за «Мартина» без oset. */
base();s.mom=[{...START}];s.disc.village=1;s.f.martinSet=1;s.oset={};
chronMigrate();
A(R('loc:village').length===1&&R('loc:village')[0].nd===1,'відоме місце без запису відновлено з невідомою датою');
A(s.oset.martin===1&&R('set:martin').length===1,'давній набір нормалізовано й записано');

/* 2. Старий буфер витіснив відкриття місць; сейв без літопису з відомими місцями. */
base();s.play=9000;s.eraT=[0];s.disc={village:1,reef:1};s.mom=[{...START}];
for(let i=0;i<400;i++)s.mom.push({t:100+i,k:'lvl',n:'Старе '+i,d:'',img:null,mj:0,e:0});
const xp0=s.h.xpb,sp0=s.h.sp||0,play0=s.play;
reload();
A(R('loc:village').length===1&&R('loc:reef').length===1&&s.mom.filter(m=>m.nd).every(m=>m.t===play0),'місця, витіснені старим буфером, відновлено');
A(s.play===play0&&s.h.xpb===xp0&&(s.h.sp||0)===sp0,'без змін часу, досвіду й умінь');
A(raw.includes('"ref":"loc:reef"'),'міграцію одразу записано в сейв');
const n1=s.mom.length;reload();reload();A(s.mom.length===n1,'повторні завантаження нічого не додають');
base();delete s.mom;s.disc={village:1};s.chs=[];raw=JSON.stringify(s);load();
A(s.mom[0].k==='start'&&R('loc:village').length===1,'сейв без літопису: відоме місце відновлено');

/* 3. Давній завершений набір одразу після завантаження, без ручного відкриття сторінки й без повторної виплати. */
base();for(const k of MARTIN)s.odd[k]=1;s.oddRead.logpage=1;s.f.martinSet=1;s.oset={};s.mom=[{...START}];
const g0=JSON.stringify([s.h.xpb,s.h.sp,s.r,s.inv]);
reload();
A(s.oset.martin===1&&R('set:martin').length===1&&setDone('martin'),'набір завершено одразу після завантаження');
A(setsHTML('artOpen').includes('Набір зібрано')&&!setsHTML('artOpen').includes('бракує'),'полиця показує набір завершеним');
A(JSON.stringify([s.h.xpb,s.h.sp,s.r,s.inv])===g0&&!s.dlg.length,'без повторної виплати й діалогів');
setCheck('logpage');A(R('set:martin').length===1&&!s.dlg.length,'перевірка набору після міграції нічого не дублює');
reload();A(R('set:martin').length===1,'повторне завантаження без дубля');
// Давня гілка setCheck (без міграції) теж пише запис.
base();for(const k of MARTIN)s.odd[k]=1;s.f.martinSet=1;s.oset={};s.mom=[{...START}];
setCheck('mbell');A(s.oset.martin===1&&R('set:martin').length===1,'давня гілка setCheck записує набір у літопис');

/* 4. Санітизація: зіпсовані записи не скидають гру. */
base();s.play=7777;s.f.looked=1;s.disc.village=1;
s.mom=[{...START},null,42,'x',[1],{k:'lvl'},{t:'зле',k:'lvl',n:'Рівень 2',d:5,e:-1},{t:50,k:'disc',n:LOC.village.n,d:'',e:0,ref:{x:1}},
  {t:60,k:'lvl',n:'Дивне',d:'',e:0,ref:'zzz:1'},{t:70,k:'find',n:'Ще не знайдене',d:'',e:0,ref:'odd:medallion'}];
reload();
A(s.play>=7777&&s.f.looked===1,'зіпсовані записи не скидають сейв');
A(s.mom.length===5&&s.mom.every(m=>m&&typeof m.k==='string'),'непридатні записи відкинуто, решту збережено');
const lv=s.mom.find(m=>m.n==='Рівень 2');A(lv&&lv.nd===1&&lv.d===''&&lv.e===0,'зіпсована дата стає невідомою, поля виправлено');
A(s.mom.find(m=>m.n==='Дивне'&&!m.ref)&&s.mom.find(m=>m.n==='Ще не знайдене'&&!m.ref),'невідомі й недійсні ref знято, записи лишилися');
A(R('loc:village').length===1&&R('loc:village')[0].t===50,'запис із поганим ref отримав дійсний за назвою, дата збережена');
base();s.play=5000;s.f.looked=1;raw=JSON.stringify({...s,mom:{a:1}});load();
A(s.f.looked===1&&Array.isArray(s.mom)&&s.mom[0].k==='start','літопис-не-масив відтворено без скидання гри');
// Дублікати ref: лишається найраніший датований.
base();s.odd.seaglass=1;s.mom=[{...START},{t:900,k:'find',n:'a',d:'',e:0,ref:'odd:seaglass',nd:1},{t:300,k:'find',n:'b',d:'',e:0,ref:'odd:seaglass'},{t:200,k:'find',n:'c',d:'',e:0,ref:'odd:seaglass'}];
chronMigrate();A(R('odd:seaglass').length===1&&R('odd:seaglass')[0].t===200,'дублікати ref злито в найраніший запис');

/* 4б. Рев'ю #194 (повторне): ключі з Object.prototype у ref, назвах і ідентифікаторах не скидають сейв. */
for(const bad of ['constructor','__proto__','toString','hasOwnProperty']){
  base();s.play=6543;s.f.looked=1;s.disc.village=1;s.odd.seaglass=1;s.h.xpb=77;s.r.wood=13;
  s.mom=[{...START},
    {t:20,k:'find',n:'old',e:0,d:'',ref:bad+':abc'},{t:21,k:'find',n:'old2',e:0,d:'',ref:'odd:'+bad},{t:22,k:'set',n:'s',e:0,d:'',ref:'set:'+bad},
    {t:23,k:'disc',n:'l',e:0,d:'',ref:'loc:'+bad},{t:24,k:'boss',n:'b',e:0,d:'',ref:'boss:'+bad},{t:25,k:'note',n:'n',e:0,d:'',ref:'note:'+bad},
    {t:26,k:'disc',n:bad,e:0,d:''},{t:27,k:'boss',n:bad,e:0,d:''},{t:28,k:'lvl',n:'Рівень',e:999,d:''}];
  const raw0=JSON.parse(JSON.stringify(s));raw0.odd[bad]=1;raw0.disc[bad]=1;raw=JSON.stringify(raw0);
  let err='';try{load()}catch(e){err=e.message}
  A(!err&&s.play===6543&&s.f.looked===1&&s.h.xpb===77&&s.r.wood===13,bad+': сейв завантажено без скидання '+err);
  A(s.mom.length>=10&&s.mom.filter(m=>m.ref).every(m=>refValid(m.ref)),bad+': записи лишилися, недійсні ref знято');
  A(R('loc:village').length===1&&R('odd:seaglass').length===1&&!R('odd:'+bad).length&&!R('loc:'+bad).length,bad+': відомі факти відновлено, сторонні ключі — ні');
  A(!refValid(bad+':abc')&&!refValid('odd:'+bad)&&!refLinkable('set:'+bad)&&!oddKnown(bad),bad+': ref із ключем прототипу недійсний');
  A(s.mom.find(m=>m.n==='Рівень').e===ERA.length-1,bad+': доба поза межами обмежена');
  act('tab','chron');let H='';try{H=rChron()}catch(e){H='ERR '+e.message}A(!H.startsWith('ERR'),bad+': літопис рендериться '+H.slice(0,60));
  act('chronRef',bad+':abc');A(s.tab==='chron',bad+': перехід за таким ref нічого не робить');
}

/* 5. Звитяги: перша перемога над ватажком захищена, повторні — звичайний буфер. */
base();s.mom=[{...START},{t:10,k:'boss',n:'Переможено: '+EN.gnat.n,d:'',e:0},{t:20,k:'boss',n:'Переможено: '+EN.gnat.n,d:'',e:0}];
chronMigrate();A(R('boss:gnat').length===1&&R('boss:gnat')[0].t===10&&s.mom.filter(m=>m.k==='boss').length===2,'стара звитяга отримала ref, повтор лишився звичайним');
A(s.mom.filter(m=>m.k==='boss'&&momProt(m)).length===1,'захищена лише перша звитяга');

/* 6. Висновок дослідження: сховок каменів — запис «дослідження» з посиланням на тему. */
base();s.runes={a:1,b:1,c:1};act('tab','chron');
s.floors.hall=1;s.tabs.tower=1;act('tab','tower');act('tt','cut');act('zoneEnter','hall');for(const k of['plate','plateTest','plateLift'])act('zoneAct','hall:'+k);drain();act('zoneBack','hall');
const nt=R('note:stones')[0];
A(nt&&nt.k==='note'&&R('odd:keeperkey').length===1&&s.mom.filter(m=>m.k==='note').length===1,'сховок: один запис дослідження поруч зі знахідкою');
A(nt.d===CLUE['stones.cache'].text(),'текст висновку — чинний факт нотаток');
act('tab','chron');let h=rChron();
A(h.includes('data-a="chronF" data-i="res"')&&h.includes('data-a="chronRef" data-i="note:stones"'),'фільтр «Дослідження» і посилання на тему');
act('chronF','res');h=rChron();A(h.includes('Камені з написами')&&!h.includes('>Ключ хранителя<'),'фільтр показує лише дослідження');
act('chronRef','note:stones');A(s.tab==='journal'&&s.jt==='notes'&&JN.note==='stones','перехід до теми нотаток');
A(notesHTML(JN.note).includes('data-a="artBack"')&&notesHTML(JN.note).includes('До літопису'),'у нотатках кнопка повернення до літопису');
act('artBack');A(s.tab==='chron'&&chronF==='res'&&JN.focus==='act:chronRef:note:stones','назад до літопису з тим самим фільтром і фокусом');
cacheOpen();A(R('note:stones').length===1,'повторне відкриття нічого не додає');
// Міграція старого сейву з відкритим сховком.
base();s.runes={a:1,b:1,c:1};s.f.cache=1;s.odd.keeperkey=1;s.mom=[{...START}];reload();
A(R('note:stones').length===1&&R('note:stones')[0].nd===1,'старий сейв: висновок відновлено з пам’яті');

/* 7. Відсік «Мартина» веде до теми «Мартин», щойно вона відома. */
base();s.localProgress={hold:{navOpen:1}};chronRec(NAV_ZONE_REC);
A(refValid('zone:navigator')&&!refLinkable('zone:navigator'),'без відомої теми посилання немає');
s.localProgress.hold.navTalk=1;A(refLinkable('zone:navigator'),'тема відома — посилання є');
act('tab','chron');act('chronRef','zone:navigator');A(s.jt==='notes'&&JN.note==='martin','відсік → нотатки «Мартин»');

/* 8. Ланцюжок: літопис → річ → нотатки → назад → річ → назад → літопис. */
base();s.odd.logpage=1;s.oddRead.logpage=1;s.localProgress={hold:{navLog:1}};chronFind('logpage');
act('tab','chron');act('chronF','disc');act('chronRef','odd:logpage');
A(s.tab==='journal'&&s.jt==='documents'&&JN.sel==='logpage','літопис → документ');
A(artDetailHTML('logpage','journal').includes('data-a="noteOpen" data-i="martin"'),'в огляді є посилання на нотатки');
act('noteOpen','martin');A(s.jt==='notes'&&rJournal().includes('До «'+OD.logpage.n+'»'),'нотатки з кнопкою назад до документа');
act('artBack');A(s.jt==='documents'&&JN.sel==='logpage'&&rJournal().includes('До літопису'),'назад до документа, далі — до літопису');
act('artBack');A(s.tab==='chron'&&chronF==='disc'&&JN.focus==='act:chronRef:odd:logpage'&&!JN.stack.length,'назад до літопису з фільтром і фокусом');

/* 9. Літопис → набір → річ набору → назад → набір → назад → літопис. */
base();for(const k of MARTIN)s.odd[k]=1;s.oddRead.logpage=1;setCheck('logpage');drain();
act('tab','chron');act('chronRef','set:martin');
A(s.jt==='shelf'&&!JN.sel&&JN.focus==='set-martin'&&rJournal().includes('До літопису'),'набір у галереї з кнопкою до літопису');
act('artOpen','mbell');A(JN.sel==='mbell'&&rJournal().includes('До полиці'),'річ набору — назад до полиці');
act('artBack');A(s.jt==='shelf'&&!JN.sel&&JN.focus==='act:artOpen:mbell'&&rJournal().includes('До літопису'),'назад до набору, далі — до літопису');
act('artBack');A(s.tab==='chron'&&JN.focus==='act:chronRef:set:martin','назад до літопису');

/* 10. Фізична полиця → нотатки → назад до вікна полиці з тією самою річчю. */
base();s.odd.mladle=1;s.f.martinLadleStory=1;act('tab','tower');act('bpop','cl:shelf');act('shelfInspect','mladle');
A(shelfPopHTML().includes('data-a="noteOpen" data-i="martin"'),'з фізичної полиці є посилання на нотатки');
act('noteOpen','martin');A(s.tab==='journal'&&s.jt==='notes'&&!popB&&rJournal().includes('До полиці в залі'),'фізична полиця → нотатки');
act('artBack');A(popB==='cl:shelf'&&shelfSelected==='mladle'&&JN.focus==='art-h-mladle','назад у вікно полиці на ту саму річ');
// Без доступу до фізичної полиці повернення веде до полиці журналу, а не обходить умову.
act('noteOpen','martin');s.b.hearth=0;act('artBack');A(!popB&&s.tab==='journal'&&s.jt==='shelf','без вогнища — полиця журналу');

/* 11. Ручна зміна вкладки, завантаження й нова гра очищають навігацію. */
base();s.odd.seaglass=1;chronFind('seaglass');act('tab','chron');act('chronF','disc');act('chronRef','odd:seaglass');
act('jt','notes');A(!JN.stack.length&&!JN.sel,'ручна підвкладка очищає шлях');
act('tab','chron');act('chronRef','odd:seaglass');act('tab','home');A(!JN.stack.length&&!JN.sel,'ручна вкладка очищає шлях');
act('tab','chron');act('chronRef','odd:seaglass');act('tab','tower');act('bpop','cl:shelf');act('shelfInspect','seaglass');act('shelfMode','items');
JN.note='stones';JN.chronX=50;JN.focus='x';chronF='disc';shelfSelected='seaglass';
reload();
A(!JN.stack.length&&!JN.sel&&!JN.note&&JN.chronX==null&&!JN.focus&&chronF==='all'&&!shelfSelected&&shelfMode==='items','завантаження скидає тимчасову навігацію');
JN.stack=[{v:'chron'}];JN.sel='seaglass';chronF='disc';shelfSelected='seaglass';shelfMode='docs';
act('reset');act('resetYes');
A(!JN.stack.length&&!JN.sel&&chronF==='all'&&!shelfSelected&&shelfMode==='items','нова гра скидає тимчасову навігацію');
A(!raw.includes('"stack"')&&!('JN' in s),'навігація не потрапляє в сейв');

/* 11б. Розділ журналу пам'ятає підвкладку лише до завантаження чи нової гри. */
base();act('tab','journal');act('jt','foes');act('jt','goals');A(JGLAST.world==='foes','розділ пам’ятає підвкладку');
reload();A(!Object.keys(JGLAST).length,'завантаження скидає пам’ять розділів');
act('jt','foes');act('reset');act('resetYes');A(!Object.keys(JGLAST).length,'нова гра скидає пам’ять розділів');

/* 12. Кнопки лише для відкритих цілей. */
base();s.mom=[{...START},{t:5,k:'find',n:'x',d:'',e:0,ref:'odd:medallion'}];act('tab','chron');
A(!rChron().includes('data-a="chronRef"'),'невідома ціль — без кнопки');
act('chronRef','odd:medallion');A(s.tab==='chron'&&!JN.stack.length,'перехід за невідомим ref нічого не робить');
s.odd.medallion=1;act('tab','journal');act('chronRef','odd:medallion');A(s.tab==='journal'&&!JN.stack.length,'посилання літопису діє лише з літопису');

console.log('fails',fails);
})();
`);
