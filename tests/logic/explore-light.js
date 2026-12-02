/* P4.7.2 (#191): панель дослідницьких інструментів і рухоме світло каганця/штормового ліхтаря в трюмі
   й штурманському відсіку «Мартина». Відкриття функції, згортання й reload, екіпірування, спадкування властивостей,
   відсутність витрат і нагород, виявлення/огляд, скидання утримання, Enter, міграція старих сейвів, сюжет без змін. */
require('../harness.js')(String.raw`
(()=>{
let fails=0;
const A=(ok,m)=>{if(!ok){fails++;console.log('FAIL',m)}};
let raw,now=1.8e12;Date.now=()=>now;
localStorage.getItem=()=>raw;localStorage.setItem=(k,t)=>{raw=t};
const reload=()=>{save();load()};
const drain=()=>{while(s.dlg.length)act('dlgok')};
const base=(light='lamp',extra={})=>{
  s=fresh();XL.on=false;XL.hold={};s.tabs.shore=1;s.tab='shore';s.f.deckSeen=1;s.f.zinovii=1;Object.assign(s.f,extra);
  s.tutSeen={};s.tutPending=[];
  s.localProgress.deck={beamMoved:1,openHatch:1};
  if(light){giveI(light);s.eq.light=light}
};
const hold=()=>{act('tab','shore');act('zoneEnter','deck');act('zoneEnter','hold')};
const at=(x,y)=>{xlMove(x,y)};
const box=(id,k)=>xlTargets(id).find(t=>t.k===k);
const centre=t=>[t.x+t.w/2,t.y+t.h/2];
const snap=()=>JSON.stringify([s.r,s.inv,s.pack,s.eq,s.h.xp,s.h.lvl,s.odd,s.oset]);

/* 1. Відкриття функції лише фактичним входом до трюму зі світлом. */
base('lamp');
A(!toolOpen('light')&&!toolPanelShown(),'до трюму панелі немає');
act('tab','shore');act('zoneEnter','deck');
A(!toolOpen('light')&&!toolPanelShown()&&!xlPanelHTML(),'на палубі (і з каганцем у руці) панелі немає');
act('zoneEnter','hold');
A(localCurrent()==='hold'&&toolOpen('light')&&toolPanelShown(),'перший вхід у трюм зі світлом відкриває ручну функцію');
A((s.tutPending||[]).includes('xlight')||tutKnown('xlight'),'пропоновано коротку довідку');
const panel=xlPanelHTML();
A(/data-i="hands"/.test(panel)&&/data-i="light"/.test(panel)&&!/лінз|багор|граблі|вудк/i.test(panel),'на панелі лише руки й наявне світло, без майбутніх інструментів');
act('zoneBack','hold');act('zoneBack','deck');
A(!toolPanelShown(),'поза темними зонами панель не показується');

/* 2. Старі збереження. */
base('lamp');s.localProgress.hold={visited:1};reload();
A(toolOpen('light'),'старий сейв із відвіданим трюмом: функція відкрита без нової події');
base('lamp');s.localProgress.hold={navDoor:1,navMarks:1,navRings:[0,2,3],navOpen:1};s.localProgress.navigator={navCache:1};
s.f.rats=1;giveI('sextant');s.odd.navnote=1;s.odd.logpage=1;
const old=JSON.stringify(s.localProgress),oldGoods=snap();reload();
A(toolOpen('light')&&JSON.stringify({deck:s.localProgress.deck,hold:s.localProgress.hold,navigator:s.localProgress.navigator})===old&&snap()===oldGoods,
  'navMarks/navOpen/navCache/кільця й нагороди старого сейву незмінні');
base('lamp');reload();
A(!toolOpen('light'),'невідвіданий трюм нічого не відкриває');
base('');s.f.rats=1;reload();
A(!toolOpen('light'),'стара перемога без відвідування нової зони не відкриває функцію наперед');

/* 3. Згортання зберігається, режим — ні. */
base('lamp');hold();drain();
act('xlFold');A(s.tools.fold===1&&/xlp fold/.test(xlPanelHTML()),'панель згортається');
act('xlTool','light');A(xlActive(),'ліхтар вмикає режим');
reload();
A(s.tools.fold===1&&!XL.on&&!xlActive(),'після reload згортання лишилось, режим і пляма — ні');
act('xlFold');A(s.tools.fold===0,'розгортання');
act('xlTool','bogus');A(!xlActive(),'невідомий інструмент нічого не вмикає');

/* 4. Санітизація стану. */
base('lamp');s.tools='x';s.localProgress.hold={visited:1,xl:{xlWear:1,bad:1}};s.localProgress.navigator={xl:'зламано'};reload();
A(s.tools&&typeof s.tools.open==='object'&&s.tools.fold===0,'зіпсоване tools відновлено');
A(JSON.stringify(s.localProgress.hold.xl)==='{"xlWear":1}'&&s.localProgress.navigator.xl===undefined,'невідомі й зіпсовані факти виявлення відкинуто');
base('lamp');s.localProgress.hold={visited:1,xlWear:1};reload();
A(s.localProgress.hold.xl?.xlWear===1,'оглянута деталь без факту виявлення отримує його');

/* 5. Властивості світла: пряме покращення успадковує все. */
const L1=lightProps('lamp'),L2=lightProps('storm');
A([...L1.cap].every(c=>L2.cap.has(c))&&L2.r>=L1.r&&L2.tier>L1.tier,'штормовий ліхтар має всі властивості каганця й ширшу пляму');
A(!L1.cap.has('fine')&&L2.cap.has('fine'),'дрібні позначки бачить лише штормовий ліхтар');
A(lightProps('nope')===null&&lightProps('lamp',['немає']).r===L1.r,'невідоме джерело й модуль нічого не ламають');
A(Object.keys(LIGHT_MODS).length===0,'модулів (лінз) зараз немає');

/* 6. Екіпірування тільки штатне. */
base('lamp');giveI('storm');s.eq.light='lamp';hold();drain();
A(betterLightOwned()==='storm'&&/data-a="equip" data-i="storm"/.test(xlPanelHTML()),'панель пропонує взяти кращий ліхтар зі штатною дією');
act('xlTool','light');act('equip','storm');
A(s.eq.light==='storm'&&xlActive()&&lightNow().id==='storm'&&!betterLightOwned(),'заміна світла в режимі');
A(!/data-a="equip" data-i="lamp"/.test(xlPanelHTML())&&has('lamp'),'слабший каганець не пропонується, але лишається в спорядженні');
act('unequip','light');render();
A(!xlActive()&&localCurrent()!=='hold','без світла режим припиняється, зона повертає на палубу');
base('lamp');hold();act('equip','storm');A(s.eq.light==='lamp','екіпірувати відсутній предмет не можна');

/* 7. Виявлення й огляд без витрат і нагород. */
base('lamp',{rats:1});s.localProgress.hold={navDoor:1};hold();drain();
let before=snap();const logN=s.log.length;
act('xlTool','light');
const wear=box('hold','xlWear');
A(wear&&!s.localProgress.hold.xl,'деталь ще не виявлено');
at(...centre(wear));
A(s.localProgress.hold.xl?.xlWear===1,'звичайна деталь виявляється миттєво в ядрі плями');
A(!s.localProgress.hold.xlWear,'виявлення не є оглядом');
const tally=box('hold','xlTally');
at(...centre(tally));
A(!s.localProgress.hold.xl.xlTally,'деталь з утриманням не виявляється одразу');
now+=300;xlScan();A(!s.localProgress.hold.xl.xlTally,'300 мс — ще ні');
at(20,140);now+=200;at(...centre(tally));xlScan();
A(!s.localProgress.hold.xl.xlTally,'вихід із плями скидає утримання');
now+=420;xlScan();
A(s.localProgress.hold.xl.xlTally===1,'0,4 с утримання виявляє риски');
act('zoneAct','hold:xlTally');
A(s.localProgress.hold.xlTally===1&&/лічать бочки/.test(s.log[0].m),'свідомий огляд дає опис');
const n1=s.log.length;act('zoneAct','hold:xlTally');
A(s.log.length===n1&&localDef('hold').objects.xlTally.ready(s.localProgress.hold),'повторний огляд доступний і не дублює запис');
A(JSON.stringify([s.r,s.inv,s.pack,s.eq,s.h.xp,s.h.lvl,s.odd,s.oset])===before,'жодних витрат олії, ресурсів, досвіду чи знахідок');
reload();
A(s.localProgress.hold.xl.xlWear&&s.localProgress.hold.xl.xlTally&&s.localProgress.hold.xlTally,'факти виявлення й огляду переживають reload');

/* 8. Утримання скидається при виході із зони. */
base('lamp',{rats:1});hold();drain();act('xlTool','light');at(...centre(box('hold','xlTally')));now+=300;xlScan();
act('zoneBack','hold');render();act('zoneEnter','hold');act('xlTool','light');at(...centre(box('hold','xlTally')));
now+=150;xlScan();A(!s.localProgress.hold.xl?.xlTally,'після виходу із зони утримання починається спочатку');

/* 9. Свідомий огляд «inspect»: нейтральна назва до огляду. */
base('storm',{rats:1});s.localProgress.hold={navDoor:1,navMarks:1,navOpen:1};hold();drain();act('zoneEnter','navigator');drain();
act('xlTool','light');at(...centre(box('navigator','xlPins')));
const pins=localDef('navigator').objects.xlPins,np=s.localProgress.navigator;
A(np.xl?.xlPins===1&&localLabel(pins,np)==='Оглянути темні цятки'&&!np.xlPins,'цятки видно, але суть невідома');
act('xlInspect');
A(np.xlPins===1&&localLabel(pins,np)==='Оглянути сліди від цвяшків','Enter на освітленій деталі — свідомий огляд');

/* 10. Позначки замка: властивість світла, факт — чинна дія. */
base('lamp',{rats:1});s.localProgress.hold={navDoor:1};hold();drain();
act('xlTool','light');at(...centre(box('hold','navDoor')||{x:258,y:11,w:51,h:60}));
A(!s.localProgress.hold.navMarks&&!localDef('hold').objects.navMarks.ready(s.localProgress.hold),'каганець не дає роздивитися позначки (чинна умова)');
base('storm',{rats:1});s.localProgress.hold={navDoor:1};hold();drain();
act('xlTool','light');const door=box('hold','navMarks');at(...centre(door));
A(!s.localProgress.hold.navMarks,'наведення штормового світла не замінює огляд позначок');
xlStop();act('zoneAct','hold:navMarks');
A(s.localProgress.hold.navMarks===1&&xlActive()&&Math.abs(XL.x-(door.x+door.w/2))<2,'кнопка огляду вмикає світло, наводить його на кільця й фіксує позначки');
A(navRings(s.localProgress.hold).join()==='1,1,1'&&!s.localProgress.hold.navOpen,'огляд не розв’язує замок');

/* 11. Enter не запускає бій і не відчиняє скриньку. */
base('lamp');hold();drain();act('xlTool','light');
const rats=localDef('hold').objects.rats;at(rats.x+10,rats.y+10);act('xlInspect');
A(!s.cb,'Enter біля пацюків не починає бою');
base('storm',{rats:1});s.localProgress.hold={navDoor:1,navMarks:1,navOpen:1};hold();drain();act('zoneEnter','navigator');drain();
act('xlTool','light');const ch=localDef('navigator').objects.navCache;at(ch.x+8,ch.y+8);act('xlInspect');
A(!s.localProgress.navigator.navCache&&!has('sextant'),'Enter не відчиняє скриньку');
act('xlInspect');act('zoneAct','navigator:navCache');drain();
A(s.localProgress.navigator.navCache&&has('sextant'),'скринька відчиняється чинною дією, як раніше');

/* 12. Звичайний сюжет від палуби до бою не потребує світлового режиму. */
base('lamp');hold();drain();
A(!xlActive()&&localDef('hold').objects.rats.ready(),'бій із пацюками доступний без режиму');
act('zoneAct','hold:rats');drain();A(s.cb&&s.cb.win===MARTIN_RATS_WIN&&!xlActive(),'бій починається штатно, режим не діє');
render();A(!xlActive(),'у бою режим не діє');

/* 13. Повне очищення тимчасового стану (рев'ю #192): вихід, зміна зони, завантаження, бій. */
const dirtyXL=()=>{XL.hold={xlTally:now};XL.status='щось';XL.lastStatus='щось';XL.spoken='щось';XL.timer=77;XL.say=78;XL.focus=1;XL.refocus='light';XL.away=true;
  XLP.drag={id:7,gen:XL.gen,sc:{isConnected:true},el:null,moved:false};XLP.tap={id:8,gen:XL.gen};XLP.skip={gen:XL.gen,t:now}};
const clean=()=>!XL.on&&XL.zone===''&&XL.x===0&&XL.y===0&&!Object.keys(XL.hold).length&&XL.status===''&&XL.lastStatus===''&&XL.spoken===''&&!XL.focus&&!XL.refocus&&!XL.away&&!XL.paused&&!XL.timer&&!XL.say&&!XLP.drag&&!XLP.tap&&!XLP.skip;
base('lamp',{rats:1});hold();drain();act('xlTool','light');at(200,90);dirtyXL();let g0=XL.gen;
act('zoneBack','hold');
A(clean()&&XL.gen>g0,'зміна зони очищає режим, пляму, утримання, жести й озвучення');
base('lamp',{rats:1});hold();drain();act('xlTool','light');at(200,90);dirtyXL();g0=XL.gen;reload();
A(clean()&&XL.gen>g0,'завантаження збереження нічого не успадковує від попередньої гри');
base('lamp');hold();drain();act('xlTool','light');at(200,90);dirtyXL();g0=XL.gen;
act('zoneAct','hold:rats');render();
A(clean()&&XL.gen>g0&&s.cb,'початок бою очищає тимчасовий стан');
base('lamp',{rats:1});hold();drain();act('xlTool','light');at(200,90);dirtyXL();g0=XL.gen;
act('xlTool','hands');
A(!XL.on&&XL.gen>g0&&!XLP.drag&&!XLP.tap&&!XLP.skip&&!Object.keys(XL.hold).length&&XL.refocus==='light','«Руки» вимикають режим, скасовують жести й повертають фокус');
xlInputReset();g0=XL.gen;XLP.drag={id:1,gen:XL.gen};xlStop();
A(!XLP.drag&&XL.gen>g0,'вихід поза режимом теж скасовує незавершений жест');

/* 14. Пауза на діалог: утримання не зараховує час діалогу. */
base('lamp',{rats:1});s.localProgress.hold={navDoor:1};hold();drain();act('xlTool','light');
const tl=box('hold','xlTally');at(...centre(tl));
now+=200;dlg({k:'world',title:'Тест',body:'<p>…</p>'});render();
A(XL.paused&&!Object.keys(XL.hold).length,'діалог призупиняє режим і скидає утримання');
now+=1000;xlScan();A(!s.localProgress.hold.xl?.xlTally,'під час діалогу нічого не виявляється');
drain();render();A(!XL.paused&&XL.on,'після діалогу режим продовжується');
now+=250;xlScan();A(!s.localProgress.hold.xl?.xlTally,'час до діалогу не зараховано (200 + 250 мс < нового відліку)');
now+=200;xlScan();A(s.localProgress.hold.xl?.xlTally===1,'після паузи потрібні повні 0,4 с світла');

/* 15. Курсор поза сценою: пляма лишається, утримання не триває. */
base('lamp',{rats:1});s.localProgress.hold={navDoor:1};hold();drain();act('xlTool','light');
at(...centre(box('hold','xlTally')));now+=200;XL.away=true;XL.hold={};
now+=600;xlScan();A(!s.localProgress.hold.xl?.xlTally&&XL.on,'поза сценою нічого не виявляється, режим лишається');
XL.away=false;xlMove(XL.x,XL.y);now+=200;xlScan();A(!s.localProgress.hold.xl?.xlTally,'повернення починає відлік спочатку');
now+=250;xlScan();A(s.localProgress.hold.xl?.xlTally===1,'0,4 с у сцені — виявлено');

/* 16. Спільний диспетчер інструментів. */
base('lamp',{rats:1});hold();drain();
A(toolActive()===''&&/data-i="hands" aria-pressed="true"/.test(xlPanelHTML())&&/data-i="light" aria-pressed="false"/.test(xlPanelHTML()),'без режиму натиснуто «Руки»');
toolSelect('light');A(toolActive()==='light','інструмент вмикається через контракт XTOOLS');
toolSelect('light');A(toolActive()===''&&XL.refocus==='light','повторне натискання вимикає');
s.tools.open={};toolSelect('light');A(toolActive()==='','невідкритий інструмент не вмикається');

/* 17. Нова гра (resetYes): тимчасовий стан світла не переходить у нову гру. */
base('lamp',{rats:1});hold();drain();act('xlTool','light');at(200,90);dirtyXL();g0=XL.gen;
act('reset');act('resetYes');
A(clean()&&XL.gen>g0&&!toolOpen('light')&&localCurrent()==='','нова гра очищає режим, пляму, утримання, жести, таймери й озвучення');
A(XLP.dead&&XLP.dead.id===7,'незавершений дотик старої гри позначено мертвим (його клік буде погашено)');

/* 18. Озвучення подій (aria-live через XL.spoken). */
base('lamp',{rats:1});s.localProgress.hold={navDoor:1};hold();drain();act('xlTool','light');
at(...centre(box('hold','xlWear')));
A(XL.spoken==='Світло вихоплює світлі дошки біля трапа.','виявлення одразу озвучується');
at(...centre(box('hold','xlWear')));act('xlInspect');
A(/витерті до світлого дерева/.test(XL.spoken),'огляд з клавіатури озвучує побачене');
xlAnnounce();A(XL.spoken===XL.status&&/Світло біля трапа/.test(XL.spoken),'стан плями озвучується після зупинки руху');
dlg({k:'world',title:'Тест',body:'<p>…</p>'});render();
A(XL.paused&&XL.spoken===''&&XL.status==='','пауза очищає озвучення');
xlAnnounce(true);A(XL.spoken==='','під час паузи нічого не озвучується');
drain();render();at(XL.x+1,XL.y);xlAnnounce();
A(/Світло/.test(XL.spoken),'після паузи озвучення відновлюється');
act('xlTool','hands');A(XL.spoken==='','вихід із режиму очищає озвучення');

console.log('fails',fails);
})();
`);
