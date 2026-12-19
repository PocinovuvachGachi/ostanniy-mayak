/* ============ ACTIONS ============ */
function act0(a,i){
  if(a.indexOf('c_')===0){const before=willNow();cAct(a,i);if(a==='c_will'&&before!==willNow())save();return}
  if(a==='fieldTravel'){
    if(i==='hold'&&strPassage()&&atShore()&&martinHoldReady()&&localCanAct()&&localEnter('deck'))localEnter('hold');
    return;
  }
  if(a==='fieldAction'){fieldAction(i);return}
  // Альтернативний склад рецепта (Імпровізатор / INT7): та сама гілка craft з іншою ціною.
  if(a==='craftAlt'){craftAlt(i);return}
  if(a==='zoneWork'){fwWork(i);return}
  if(a==='cargoOpen'){cargoOpen(i);dirty=1;save();return}
  if(a==='stanceLesson'){practiceLesson(i);return}
  if(a==='trial'){doTrial(i);return}
  if(a==='rethink'){rethink(i);return}
  if(a==='tclose'){const id=+i;const x=Number.isInteger(id)&&id>0?s.log.find(x=>x&&x.id===id):null;if(x){x.cl=1;for(const y of s.log)if(y&&y!==x&&!y.cl&&y.m===x.m&&y.t===x.t)y.cl=1}lastToast=null;dirty=1;return}
  if(a==='quietStart'){
    const d=s.dlg[0];
    if(d?.k==='tutorial'&&['ember','shore'].includes(d.tut)){
      s.dlg.shift();s.quietLessons=true;
      say('Підказки, креслення й рецепти можна переглянути в довіднику. Змінити це можна в налаштуваннях.','info');
      dirty=1;save()
    }
    return
  }
  if(a==='quietRead'){quietRead(i);return}
  if(a==='quietLessons'){s.quietLessons=!s.quietLessons;dirty=1;save();return}
  if(a==='keepStores'){
    if(s.b.hearth&&!s.cb){s.keepStores=!s.keepStores;dirty=1;save()}
    return
  }
  if(a==='yardTrace'){readYardTrace(i);return}
  if(a==='tutList'){tutLibrary();return}
  if(a==='tutRead'){tutRead(i);return}
  if(a==='tutFight'){tutFight();return}
  if(a==='dlgok'){const d=(s.dlg||[]).shift();readOddDocument(d?.odd);if(d?.winchTalk)confirmWinchTalk();dirty=1;return}
  if(a==='bellOpen'){s.bellHold=0;dirty=1;return}
  if(a==='bellDefer'){s.bellHold=1;dirty=1;return}
  if(a==='bpop'){if(i===ZINOVII_CARD&&popB!==i&&(!zinoviiCardContext()||!localCanAct()))return;if(nhCardId(i)&&popB!==i&&(!nhCardContext()||!localCanAct()))return;popB=popB===i?'':(i||'');terrPrepSel='';terrScoutSel='';if(popB==='cl:shelf')shelfSelected='';dirty=1;return}
  if(a==='hsgo'||a==='hsbd'){hlT=(a==='hsbd'?'bd-':'sec-')+i;dirty=1;return}
  if(a==='novgo'){(s.dlg||[]).shift();if(!s.cb&&s.tabs.hero){s.localZone='';s.tab='hero';s.ht=i}dirty=1;return}
  if(a==='dlggo'){(s.dlg||[]).shift();if(!s.cb&&s.tabs[i]){s.localZone='';s.tab=i}dirty=1;return}
  if(a==='evr'){(s.dlg||[]).shift();if(i==='keep'){trust('silent',15,'ти прихистив утікача');trust('rot',-10,'у Причалі незадоволені');if(s.f.people&&(s.pop||0)<2*(s.b.house||0)){s.pop++;say('Колишній Мовчун лишається біля маяка й обіцяє працювати.','world')}else{add('coin',10);say('Вранці він іде, лишивши кілька монет і подяку.','world')}}
    else if(i==='away'){trust('rot',3);say('Ти зачиняєш двері. Кроки віддаляються в туман.','world')}else{trust('rot',15,'ти видав Мовчуна');trust('silent',-15,'ти видав свого');add('coin',20)}dirty=1;return}
  if(a==='evf'){(s.dlg||[]).shift();if(i==='give'){const g=Math.min(30,Math.floor(s.r.prov));s.r.prov-=g;const n=Math.round(15*g/30);trust('rot',Math.max(2,n),'ти нагодував Причал');say(`Ти віддаєш ${R('prov',g)}. Ганна мовчки тисне тобі руку.`,'world')}else{trust('rot',-8,'ти відмовив голодним')}dirty=1;return}
  if(a==='crabPrepare'){if(s.dlg[0]?.crabw){s.dlg.shift();s.tab='shore';dirty=1}return}
  if(a==='fightGo'){if(i==='crab1'&&s.dlg[0]?.crabw&&!s.cb&&!s.raid){s.dlg.shift();beginFirstCrab()}return}
  if(a==='bg'){const B=BGS[i];if(!B||s.h.bg)return;for(const k in B.a)s.h.a[k]+=B.a[k];for(const k in B.k)s.h.k[k]+=B.k[k];s.h.bg=i;s.h.fp++;s.h.hp=Math.min(maxHP(),s.h.hp+5*(B.a.con||0));s.dlg=(s.dlg||[]).filter(d=>!d.bgsel);
    say(`Ти згадуєш: колись ти був — ${B.n.toLowerCase()}. Минуле ще дасть про себе знати.`,'info');dirty=1;return}
  if(a==='raidGo'||a==='raidHide'){(s.dlg||[]).shift();raidResolve(a==='raidGo');dirty=1;return}
  if(a==='reset'){resetAsk=1;dirty=1;return}
  if(a==='resetNo'){resetAsk=0;dirty=1;return}
  if(a==='resetYes'){invalidBattleSave=false;s=fresh();deckHaulAt=0;xlReset();jnReset();hallSanitize();resetAsk=0;save();dirty=1;return}
  if(s.cb)return;
  if(a==='zoneEnter'){localEnter(i);return}
  if(a==='zoneBack'){localBack(i);return}
  if(a==='zoneAct'){localAct(i);return}
  if(a==='klTurn'){klTurn(i);return}
  if(a==='klCheck'){klCheck();return}
  if(a==='klReset'){klReset();return}
  if(a==='keyLook'){keyLook();return}
  if(a==='xlTool'){toolSelect(i);return}
  if(a==='xlFold'){s.tools.fold=s.tools.fold?0:1;dirty=1;save();return}
  if(a==='xlInspect'){xlInspect();return}
  if(a==='atmosObserve'){atmosphereObserve(i);return}
  if(a==='smallYard'){smallYardAction(i);return}
  if(a==='smallShore'){smallShoreAction(i);return}
  if(a==='manualPoint'){manualHookPoint(i);return}
  if(a==='manualPull'){manualHookPull(i);return}
  if(a==='shellInspect'){shellInspect(i);return}
  if(a==='shellPassLook'){shellPassLook();return}
  if(a==='medGlintLook'){medGlintLook();return}
  if(['medBench','medFlip','medClean','medInspect'].includes(a)){medAction(a);return}
  if(a==='martinObject'){martinObjectTalk(i);return}
  if(a==='grotSeam'&&!localCurrent()){grotSeam();return}
  if(a==='grotLook'&&!localCurrent()){grotLook();return}
  if(localCurrent()&&LOCAL_OUTDOOR_ACTIONS.has(a))return;
  const F=s.f;
  switch(a){
  case 'crabRetry':if(atShore()&&firstCrabWaiting()&&!s.raid&&!s.dlg.length){if(tutKnown('combat')||noGap())beginFirstCrab();else crabWarn()}break;
  case 'tab':popB='';JN.sel='';JN.stack=[];QJ.sel='';if(s.tabs[i])s.localZone='';if(SUBT[i]){if(s.tabs[i]){zoomPrep(i);s.tab='tower';ttGo(i)}break}if(s.tabs[i]){zoomPrep(i);s.tab=i;delete s.newTab[i];snap9(i)}break;
  case 'chok':s.chSeen=s.chs.length;break;
  case 'jt':s.jt=i;JGLAST[jGroupOf(i).id]=i;JN.sel='';JN.stack=[];QJ.sel='';JN.focus='act:jt:'+i;break;
  case 'jg':journalGroup(i);JN.sel='';JN.stack=[];QJ.sel='';JN.focus='act:jg:'+i;break;
  case 'qPin':questPin(i);JN.focus='act:qUnpin:'+i+'||q-det-h';break;
  case 'qUnpin':questUnpin(i);JN.focus='act:qPin:'+i+'||q-det-h';break;
  case 'qSel':questSel(i);break;
  case 'qBack':questBack();break;
  case 'qOpen':questOpen(i);break;
  case 'qCat':questCat(i);break;
  case 'qToggle':questToggle(i);break;
  case 'qArch':questArch(i);break;
  case 'qPanel':questPanel();break;
  case 'look':if(!F.looked&&s.tot.ember>=10){F.looked=1;unlock('shore');say('Ти ступаєш за поріг. Вітер пахне сіллю. Унизу прибій перекочує мокрі гілки. Може, серед них є сухі? Відкрито: Берег.','story')}break;
  case 'blow':if(!s.b.hearth&&!onCd('blow')){setCd('blow',2);add('ember',3);s.c.blow=(s.c.blow||0)+1;tutOffer('ember')}break;
  case 'driftRack':if(driftRackCanBuild()){
    pay(DRIFT_RACK_COST);F.driftRack=1;
    say('Ти закріплюєш дві жердини на березі. Між ними осідатиме плавник, який приносить прибій. Тепер у вогнища буде звідки брати паливо.','world');
  }break;
  case 'hook':if(shoreHookReady()&&afford(HOOKC)){pay(HOOKC);F.hook=1;novUse('tool:hook');tutOffer('hook');dlg({k:'find',title:'Багор',img:{t:'ob',k:'hook3',f:'hookObj3'},body:'<p>Ти прив’язуєш до довгої жердини зігнутий цвях із уламків. Тепер плавник, що пропливає за кілька кроків від берега, теж твій.</p>'})}break;
  case 'gather':if(!onCd('gather')){setCd('gather',1);add('wood',wolf()*(F.hook?2:1)*shoreWorkRate());s.c.gather++;
    if(s.c.gather===6){say('Між водоростями блищить пляшка, заткнута воском. Усередині записка. Відкрито: Журнал.','story');page(1)}
    if(s.c.gather===60)odd('gull','У плавнику застрягла вирізана з дерева чайка.');
    if(F.hook&&atShore())s.hookWater.gathers=Math.min(HOOK_FIRST_GATHERS,s.hookWater.gathers+1);
    rakeBeachAction();
    if(s.c.gather!==6&&s.c.gather!==60)queueShoreFind('gather');
  }break;
  case 'hookWater':hookWaterTake(i);break;
  case 'rakeSand':rakeSandSearch(i);break;
  case 'drybuild':dryBuild();break;
  case 'dryload':dryLoad();break;
  case 'drytake':dryTake();break;
  case 'pool':poolPick();break;
  case 'mussels':musselPick(i);break;
  case 'saltwort':saltPick(i);break;
  case 'fordStock':
    if(atShore()&&popB==='sh:ford'&&s.f.fordSeen&&!s.f.fordDone&&i&&fordReady()?.id===i&&localCanAct()){
      s.fordStock=s.fordStock===i?'':i;dirty=1;save()
    }
    break;
  case 'ford':fordPart(i);break;
  case 'fordSignal':fordSignal();break;
  case 'shfgo':shfGo(i);break;
  case 'rune':runeRead(i);break;
  case 'wfeed':wolfFeed();break;
  case 'wname':wolfName(i||null);break;
  case 'wlearn':wLearn(i);break;
  case 'wlesson':wLesson();break;
  case 'three':threeLights();break;
  case 'shelfInspect':if(popB==='cl:shelf'&&(!i||OD[i]&&s.odd[i])){
    if(i)artOpen(i);else shelfSelected='';
  }break;
  case 'shelfMode':if(popB==='cl:shelf'&&['items','docs'].includes(i)){shelfMode=i;shelfSelected=''}break;
  case 'shelfRead':case 'artRead':if((popB==='cl:shelf'||s.tab==='journal')&&oddKnown(i)){readOddDocument(i);JN.focus='art-h-'+i}break;
  case 'artOpen':artOpen(i);break;
  case 'artBack':artBack();break;
  case 'noteOpen':noteOpen(i);break;
  case 'chronRef':chronRef(i);break;
  case 'chronF':if(CHRON_F.some(f=>f.id===i)){chronF=i;JN.focus='act:chronF:'+i}break;
  case 'shelfGive':if(popB==='cl:shelf'&&s.odd[i]){
    const gift=OD[i]?.gift;
    if(gift?.ready()&&!s.oddFate[i]&&!s.dlg.length){
      s.oddFate[i]=1;gift.react();
    }
  }break;
  case 'earlySoupLearn':earlySoupLearn();break;
  case 'zinoviiTalk':zinoviiTalk();break;
  case 'zhSoup':zhSoupTalk();break;
  case 'zhGalley':zhGalleyTalk();break;
  case 'zhBoat':zhBoat();break;
  case 'zhDiary':zhDiaryTalk();break;
  case 'zhDinner':zhDinner();break;
  case 'zhGive':zhGive(i);break;
  case 'nhLook':nhLook();break;
  case 'nhOffer':nhOffer();break;
  case 'nhTalk':nhTalk(i);break;
  case 'nhAsk':nhAsk(i);break;
  case 'nhParty':nhParty();break;
  case 'nhLesson':nhLesson();break;
  case 'nhOrder':nhOrderStart(i);break;
  case 'nhOrderCancel':nhOrderCancel();break;
  case 'nhOrderCollect':nhOrderCollect();break;
  case 'nhOrderView':nhOrderView();break;
  case 'trapUp':trapUp();break;
  case 'pkOpen':pkOpen();break;
  case 'pkDrawing':pkShowDrawing();break;
  case 'pkHint':pkHint();break;
  case 'pkLook':pkLook(i);break;
  case 'pkGive':pkGive();break;
  case 'pkMap':pkShowMap();break;
  case 'pkItem':pkItem(i);break;
  case 'amberPet':amberPet(i);break;
  case 'amberWatch':amberWatch(i);break;
  case 'amberPlay':amberPlay(i);break;
  case 'amberTalk':amberTalk(i);break;
  case 'amberChime':amberChime();break;
  case 'amberChimeLook':amberChimeLook();break;
  case 'trapCatch':trapCatchTake();break;
  case 'zinoviiAsk':zinoviiAsk(i);break;
  case 'drill':drillStart(i);break;
  case 'terrGo':terrGo(i);break;
  case 'terrLook':terrLook(i);break;
  case 'terrScout':terrScout(i);break;
  case 'terrPrep':terrPrep(i);break;
  case 'terrBelt':terrPrepBelt(i);break;
  case 'oneGo':oneGo(i);break;
  case 'hand':if(!s.cb)heroSwap('');break;
  case 'wq':wqUp(i);break;
  case 'modIn':modIn(i);break;
  case 'modOut':modOut(i);break;
  case 'martinLadle':if(i!=='card'||zinoviiCardContext()&&localCanAct()&&!s.dlg.length)martinLadleTalk(i==='find');break;
  case 'martinLog':if(i!=='card'||zinoviiCardContext()&&localCanAct()&&!s.dlg.length)martinLogTalk(i==='find');break;
  case 'navLog':navLog();break;
  case 'navTalk':navTalk();break;
  case 'winchTalk':winchTalk();break;
  case 'holdOil':holdOil();break;
  case 'scrapw':if(F.wreck&&!onCd('scrapw')){
    setCd('scrapw',2);s.c.scrap=(s.c.scrap||0)+1;
    add('scrap',(1+(s.rs.metal?1:0)+(s.h.ft.thrifty?1:0)+(has('rake')?1:0))*shoreWorkRate());
    {const extra=fxAction('scrap');if(extra)add('scrap',extra)}
    rakeBeachAction();queueShoreFind('scrapw');
  }break;
  case 'rodReach':rodObserve(i==='hook');break;
  case 'fishing':if(F.rod&&!onCd('fishing')&&(i!=='deep'||F.rodUp&&atShore())){
    const place=i==='deep'?'deep':'shore';
    setCd('fishing',3);add('fish',wolf());s.c.fish++;
    // Бонус страви — лише звичайна риба й лише коли кошик не повний: інакше заряд не витрачається.
    if(s.r.fish<capOf('fish')){const extra=fxAction('fish');if(extra)add('fish',extra)}
    if(!F.crab1&&!F.crabWarn&&s.c.fish>=5){F.crabWarn=1;crabWarn()}
    rakeBeachAction();fishBiteCheck(place);
  }break;
  case 'bld':{const b=i==='hearth'?HEARTH:BD.find(x=>x.id===i);if(!b||i==='hearth'&&!driftRackBuilt()&&!noGap()||(!noGap()&&i!=='hearth'&&!s.b[i]&&!b.show())||(b.max&&(s.b[i]||0)>=b.max))break;const c=bCost(b);if(afford(c)){pay(c);s.b[i]=(s.b[i]||0)+1;if(i==='hearth')tutOffer('hearth');novUse('b:'+i);upT[i]=Date.now();if(typeof setTimeout==="function")setTimeout(()=>{dirty=1},1700);
    say(i==='hearth'&&s.b[i]===1?'Ти складаєш вогнище з плавника й кладеш у нього жарину. Полум’я оживає. Плавник для нього збирає уловлювач на березі.':`${b.n}: рівень ${s.b[i]}.`,'world')}break}
  case 'floor':{const ix=FL.findIndex(x=>x.id===i),f=FL[ix];if(!f||s.floors[i])break;if(ix>0&&!s.floors[FL[ix-1].id])break;
    if((f.req&&!f.req())||!afford(f.c,f.it))break;pay(f.c,f.use);s.floors[i]=1;
    if(i==='work'){unlock('work');say('Майстерня знову пахне смолою й залізом. На верстаку знову можна працювати.','story')}
    if(i==='gallery'){F.galleryAt=s.play||0;s.h.rethinkSigns=(s.h.rethinkSigns||0)+1;say('Отримано Знак переосмислення. Зиновій допоможе переглянути твій розвиток.','lvl')}
    if(i==='gallery'&&!s.f.fordSeen){s.f.fordSeen=1;dlg({k:'story',title:'Вогні за протокою',img:{t:'scene',id:'shore'},body:'<p>З оглядової далеко видно. За протокою, на великому острові, ночами горять вогні — там живуть люди. А на відпливі з води виходить смуга каміння: брід. Позначити б його, щоб не збитися в тумані.</p>',gains:['Відкрилося: брід на відпливі']});tutOffer('ford')}
    if(i==='study'){unlock('study');say('Ключ Ганни підходить. Відкрито: Кабінет.','story')}
    if(i==='lantern')say('Ліхтарню відбудовано. Лінза стоїть у рамі, але дзеркала треба налаштувати, щоб світло пішло в море.','story');
    dlg({k:'story',title:`Відновлено: ${f.n}`,img:{t:'yard'},body:`<p>${f.d}</p>`,gains:[{work:'Майстерня відновлена',gallery:'З оглядової видно брід за протокою',study:'Відкрилися: дослідження, книги й скриня Остапа',lantern:'Відкрилося: налаштування дзеркал, щоб запалити маяк'}[i]]});
    break}
  case 'mirror':if(s.floors.lantern&&!F.won&&s.mirrors[i]){s.mirrors[i]=s.mirrors[i]==='/'?'\\':'/';if(beam().out){F.won=1;dlg({k:'story',title:'Маяк горить',img:{t:'yard'},body:'<p>Промінь пробиває вікно ліхтарні й лягає на воду. Великий вогонь маяка горить над шхерами, а Мла відступає.</p><p>Але це ще не кінець. Наступного ранку до Гнилого Причалу заходить чужий корабель.</p>',gains:['Кораблі платять мито: +2 монети щосекунди','У гавані Гнилого Причалу чекає капітанка: друга дія','Набіги Мли тривають, тож хранитель потрібен і далі']});say('Промінь пробиває вікно ліхтарні й лягає на воду. Великий вогонь маяка горить над шхерами!','story')}}break;
  case 'craft':{const rc=RC.find(x=>x.id===i);if((i==='hookUp'||i==='rodUp'||i==='winchRestore'||i==='artiMount')&&!atWorkshop())break;if(i==='winchRestore'&&!localCanAct())break;if(i==='lamp'&&(holdDarkSeen()||smallLightPath())&&!legacyLampPlan()&&(!atWorkshop()||!localCanAct()))break;if(!rc||(i==='rod'?!shoreRodReady():!rcVisible(rc)))break;const c=i==='rod'?rc.c:rcCost(rc);
    if((rc.craft||0)>st('craft')||!afford(c,rc.it))break;pay(c,rc.it);novUse('r:'+i);if(i!=='rod')s.f.craft1=1;
    if(rc.id==='winchRestore'){restoreWinch();break}
    if(rc.id==='artiMount'){artiMountMade();break}
    if(rc.id==='rodUp'){
      F.rodUp=1;
      dlg({k:'find',title:rc.n,img:rcImg(rc),body:'<p>Дерев’яна котушка тихо обертається під пальцями. Волосінь сходить рівно, без ривків.</p>',gains:['Глибша вода доступна для закидання']});
      break;
    }
    if(rc.id==='hookUp'){F.hookUp=1;dlg({k:'find',title:'Посилений багор',img:rcImg(rc),body:'<p>Ти стягуєш нове древко металевою скобою. Коли пробуєш зігнути його об коліно, дерево тримає.</p>'});break}
    if(rc.tool){if(rc.id==='rod'){F.rod=1;say('Вудка готова. Тепер на березі можна рибалити.','find');tutOffer('rod')}else{if(rc.id==='pack1')F.pack=1;if(rc.id==='pack2')F.pack=2;if(rc.id==='belt1')F.belt=1;dlg({k:'find',title:`Зроблено: ${rc.n}`,img:{t:'icon',id:rc.id==='belt1'?'belt':'pack'},body:`<p>${rc.d}</p>`,gains:[`Рюкзак: ${packSlots()} зброї, вантаж до ${loadCap()}`,`Пояс: ${beltSlots()} предмети`]})}}else{giveI(rc.out);if(isWeap(rc.out)&&!IT[rc.out].impro&&fuL('work')>=2){s.wq=s.wq||{};s.wq[rc.out]=1}let ex='';if(rc.multi&&Math.random()<0.05*st('craft')){giveI(rc.out);ex=' Вдалося зробити дві!'}say(`Зроблено: ${I(IT[rc.out].n)}.${ex}`,'find');if(i==='rake')tutOffer('rake')}break}
  case 'rs':rsStart(i);break;
  case 'repok':s.report=null;break;
  case 'attr':if(s.nv.grow&&Object.hasOwn(s.h.a,i)&&s.h.pts>=attrPrice(s.h.a[i]+1)){s.h.pts-=attrPrice(s.h.a[i]+1);s.h.a[i]++;if(i==='con'){if(s.h.retrainedCon)s.h.retrainedCon--;else s.h.hp+=5}}break;
  case 'skill':if(s.nv.grow&&s.h.sp>0&&Object.hasOwn(s.h.k,i)&&s.h.k[i]<skillCap()){s.h.sp--;s.h.k[i]++}break;
  case 'feat':{
    const f=FT.find(x=>x.id===i);
    if(f&&s.nv.tal&&tVis(f)&&featOk(f)&&s.h.fp>=featPrice(i)){
      s.h.fp-=featPrice(i);s.h.ft[i]=1;say('Новий талант: '+U(f.n)+'.','lvl');
    }
    break;
  }
  case 'artiEquip':artiEquip(i);break;
  case 'artiUnequip':artiUnequip(i);break;
  case 'artiRecord':artiRecordRead();break;
  case 'artiSearch':artiSearch(i);break;
  case 'artiTrial':artiTrialStart();break;
  case 'artiFuseAsk':artiFuseAsk();break;
  case 'artiFuse':artiFuse();break;
  case 'equip':if(!s.cb&&has(i)&&IT[i].slot){const sl=IT[i].slot;if(sl==='weapon'||sl==='ranged'){if(!packHas(i)){if(s.pack.length>=packSlots()){const old=s.eq[sl];if(!old||!packHas(old)){say('Рюкзак повний. Виклади щось із нього у вкладці «Спорядження».');break}s.pack[s.pack.indexOf(old)]=i;say(`${IT[old].n} лишається в маяку, а в рюкзак іде ${IT[i].n}.`)}else s.pack.push(i)}s.hand=sl}s.eq[sl]=i;s.h.hp=Math.min(s.h.hp,maxHP())}break;
  case 'packAdd':if(has(i)&&IT[i].slot&&(IT[i].slot==='weapon'||IT[i].slot==='ranged')&&!packHas(i)&&s.pack.length<packSlots())s.pack.push(i);break;
  case 'packRem':if(s.cb)break;s.pack=s.pack.filter(x=>x!==i);for(const sl of['weapon','ranged'])if(s.eq[sl]===i)s.eq[sl]='';break;
  case 'beltAdd':beltChange(i,true);break;
  case 'beltRem':beltChange(i,false);break;
  case 'wup':{const F=famOf(i),tier=wF(i),cst=wfCost(tier),rel=REL[F]&&REL[F][tier];if(s.cb||!cst||!WF[F]||!s.b.forge||!has(i)||IT[i].impro||wmLv(i)<WFM[tier]||!rel||!has(rel)||!afford(cst))break;const old=wN(i);pay(cst);s.inv[rel]--;s.wf=s.wf||{};s.wf[F]=tier+1;
    say(`Кузня: ${I(old)} тепер ${I(wN(i))}.`,'find');dlg({k:'find',title:`Удосконалено: ${wN(i)}`,img:{t:'wico',id:i},body:`<div class="fgx" aria-hidden="true"><span class="fgh"></span><b></b><b></b><b></b><b></b><b></b></div><p>${tier&&s.mst.kindrat?`${P('Кіндрат')} гартує сталь, і ${old.toLowerCase()} стає зовсім іншою зброєю.`:`Кузня гуде до ночі. ${IT[rel].n} лягає на своє місце, і ${old.toLowerCase()} виходить з горна новою зброєю.`}</p>`,gains:['+2 урону',`Нова особливість: ${WF[F][tier].tr}`,`Діє на всю бойову зброю сімейства «${WFAM[F].n}»`,'Старі особливості й прийоми майстерності лишаються']});break}
  case 'wk+':if(BD.find(b=>b.id===i)&&WKB.includes(i)&&freeW()>0&&((s.wk||{})[i]||0)<(s.b[i]||0)){s.wk=s.wk||{};s.wk[i]=(s.wk[i]||0)+1}break;
  case 'wk-':removeWorker(i);break;
  case 'olheal':if(s.mst.olesya&&!onCd('olheal')&&s.h.hp<maxHP()){setCd('olheal',120);s.h.hp=maxHP();say(`${P('Олеся')} перев’язує тебе й мастить рани зіллям. Ти знову повний сил.`)}break;
  case 'schooner':if(s.b.shipyard&&!F.schooner&&afford(SCHOONER)){pay(SCHOONER);F.schooner=1;reveal('monastery');reveal('guardians');dlg({k:'story',title:'Шхуна «Остап»',img:{t:'yard'},body:`<p>${P('Захар')} б’є пляшкою об форштевень. ${Q('Назвемо її «Остап». Старий хоч і бурчатиме, але буде радий')}. Шхуна сходить на воду.</p>`,gains:['Тепер можна плисти на північні острови','Похід на шхуні коштує 4 провізії']})}break;
  case 'bogstep':if(!F.bogPath){const row=BOGP[s.bog||0],o=row&&row[+i];if(!o)break;
    if(o[1]){s.bog=(s.bog||0)+1;if(s.bog>=BOGP.length){F.bogPath=1;s.bog=0;xp(30);dlg({k:'find',title:'Шлях через болото',img:{t:'scene',id:'bog'},body:'<p>Остання кочка пружинить під ногою, і ти стоїш на сухому порозі хати Устини.</p>',gains:['Хата Устини тепер доступна']})}else say(`${o[0]} тримає. Ступаєш далі.`)}
    else{s.bog=0;s.bogFail=(s.bogFail||0)+1;s.h.hp=Math.max(1,s.h.hp-4);say('Нога провалюється в чорну воду. Ти ледве вибираєшся назад на край болота: −4 здоров’я.')}}break;
  case 'unequip':if(s.cb)break;s.eq[i]='';s.h.hp=Math.min(s.h.hp,maxHP());break;
  case 'use':useHealingItem(i);break;
  case 'useConfirm':useConfirm(i);break;
  case 'fxDropAsk':fxDropAsk(i);break;
  case 'fxDrop':fxDrop(i);break;
  case 'quietLesson':quietLesson(i);break;
  case 'quietCook':quietCook(i);break;
  case 'quietCancel':quietCancel();break;
  case 'eatfull':eatFull();break;
  case 'brothLearn':brothLearn();break;
  case 'brothDrink':drinkBroth();break;
  case 'fishRecipe':learnFishRecipe(i);break;
  case 'kitchenSetupTalk':kitchenSetupTalk();break;
  case 'kitchenSetup':kitchenSetup();break;
  case 'kitchenOrderView':kitchenOrderView();break;
  case 'kitchenOrder':startKitchenOrder(i);break;
  case 'kitchenOrderCancel':cancelKitchenOrder();break;
  case 'kitchenOrderCollect':collectKitchenOrder();break;
  case 'cook':cook(i);break;
  case 'cookp':cook(i,'plain');break;
  case 'cookPick':{const [d,sp]=String(i).split(':');if(DISH.find(x=>x.id===d)?.pick)cook(d,sp)}break;
  case 'curt':if(CUR.includes(i)){s.cur=s.cur||{on:{},t:0,gain:0};s.cur.on[i]=!s.cur.on[i]}break;
  case 'tt':popB='';if(i==='cut'||s.tabs[i]){if(localDef(s.localZone)?.tab==='tower')s.localZone='';zoomPrep(i);ttGo(i)}break;
  case 'eat':eatOne('fish');break;
  case 'eatp':eatOne('prov');break;
  case 'scan':{const nx=scanTarget();if(nx&&s.r.ember>=scanCost()){s.r.ember-=scanCost();s.scans++;novMark();reveal(nx);say(SCANMSG[nx]+' Місце з’явилося на мапі.','world')}break}
  case 'go':{const[ok,why]=canGo(i);if(!ok){say(why);break}s.localZone='';snap9('map');if(LOC[i].sea){const pv=seaCost(LOC[i]);s.r.prov-=pv;say(`Ти виходиш у море. Витрачено ${R('prov',pv)}.`,'world')}s.at=i;s.tab='map';popB='';if(!s.visited[i]){s.visited[i]=1;xp(5);if(LOC[i].first)LOC[i].first()}wolfSniff(i);break}
  case 'leave':s.at='';popB='';break;
  case 'la':doLA(i);break;
  case 'qf':doLA(i,1);break;
  case 'riddle':{const A=findA(i);if(s.done[i])break;let el=null;try{const q=[...document.querySelectorAll(`input[data-rid="${i}"]`)];el=q.find(e=>e.value&&e.value.trim())||q[0]||null}catch(e){}if(!el)el=$('rd-'+i.replace(/\./g,'-'));const v=(el?el.value:'').trim().toLowerCase();
    if(v&&A.riddle.ans.some(x=>v.includes(x))){s.done[i]=1;const sn=snap(),q0=(s.dlg||[]).length,m=A.run();trustAct(i);say(m,'find');s.dlg=s.dlg||[];s.dlg.splice(q0,0,{k:'find',title:'Загадку розгадано',body:`<p>${m}</p>`,gains:gainsOf(sn)})}
    else if(!v)say('Спершу впиши відповідь.');
    else{s.wrong[i]=(s.wrong[i]||0)+1;say('Ні, відповідь не та. Подумай ще.')}break}
  case 'bell':{const n=+i;s.bell.push(n);const k=s.bell.length-1;
    if(s.bell[k]!==BELLSEQ[k]){s.bell=[];s.bellFail++;s.h.hp=Math.max(1,s.h.hp-3);say('Дзвони збиваються на какофонію, і звук б’є по вухах: −3 здоров’я. Тиша. Можна почати знову.')}
    else if(s.bell.length===BELLSEQ.length){s.bell=[];F.crypt=1;xp(20);dlg({k:'find',title:'Склеп відчинено',img:{t:'scene',id:'reef'},body:'<p>Дзвони відповіли диханню моря. Під дзвіницею відчинився кам’яний люк.</p>',gains:['Тепер можна спуститися в склеп']});say('Останній удар дзвону котиться над водою, і риф здригається. Під дзвіницею відчиняється кам’яний люк.','find')}
    else say(`${BELLS[n][0]} гуде над водою.`);break}
  case 'stone':if(!F.stones){const n=+i;s.stones[n]=(s.stones[n]+1)%4}break;
  case 'stonesTry':if(!F.stones){if(s.stones.every(d=>d===2)){F.stones=1;odd('holestone');book('stones');add('herb',8);xp(30);dlg({k:'find',title:'Камені-сторожі',img:{t:'scene',id:'cliffs'},body:'<p>Три стрілки дивляться на маяк. Камені глухо гудуть, і з-під найбільшого викочується камінь із діркою.</p>',gains:['Книга «Пісні каменярів»','+8 трав']});say(`Камені глухо гудуть, і з-під найбільшого викочується ${I('камінь із діркою')}. Під ним — книга ${I('«Пісні каменярів»')} і сухий пучок трав (${R('herb',8)}).`,'find')}else{s.stoneFail++;say('Нічого. Камені мовчать.')}}break;
  case 'dial':{const n=+i;s.chest[n]=(s.chest[n]+1)%CHEST.length;break}
  case 'chestTry':if(!F.chest){if(s.chest.every((v,k)=>v===CHESTCODE[k])){F.chest=1;F.bpCrossbow=1;odd('pipe');xp(30);if(!s.pages.includes(6))page(6);dlg({k:'find',title:'Скриня Остапа відчинилася',img:{t:'icon',id:'crossbow'},body:`<p>Замок клацає. У скрині — креслення арбалета, люлька й лист: ${Q('Хто розгадав мою скриню, той упорається й з маяком. — О.')}</p>`,gains:['Рецепт арбалета в майстерні']});say(`Замок клацає. У скрині — креслення ${I('арбалета')}, люлька й лист: ${Q('Хто розгадав мою скриню, той упорається й з маяком. — О.')}`,'find')}else{s.chestFail++;say('Коліщата зупиняються, але кришка не піддається.')}}break;
  case 'buy':{const it=SHOP.find(x=>x.id===i),p=price(it.p);if(s.r.coin<p||(it.show&&!it.show()))break;s.r.coin-=p;
    if(it.res)for(const k in it.res)add(k,it.res[k]);else if(it.book)book(it.book);else if(it.reveal)reveal(it.reveal);else giveI(i);say(`Куплено: ${I(it.n)}.`,'find');break}
  case 'tog':s.on[i]=s.on[i]===false;break;
  case 'reserve':if(s.b[i]&&reserveInputs(i).length){s.reserveFree=s.reserveFree||{};s.reserveFree[i]=reserveOn(i)?1:0}break;
  case 'ht':s.ht=i;break;
  case 'tsel':s.tsel=i;break;
  case 'freq':{const q=(s.req||{})[i];if(!q||!afford(q.give))break;pay(q.give);for(const k in q.rew)add(k,q.rew[k]);trust(i,6,q.n.toLowerCase());for(const[g,n]of q.side||[])trust(g,n);delete s.req[i];s.reqT=s.reqT||{};s.reqT[i]=Date.now()+300000;say(`Прохання виконано: ${q.n}. Отримано ${costTxt(q.rew)}.`,'find');break}
  case 'fdecl':if((s.req||{})[i]){delete s.req[i];s.reqT=s.reqT||{};s.reqT[i]=Date.now()+300000;trust(i,-2)}break;
  case 'def':{const d=DEF.find(x=>x.id===i);if(!d||(d.req&&!d.req())||defL(i)>=d.max||!afford(defCost(d)))break;pay(defCost(d));s.def=s.def||{};s.def[i]=defL(i)+1;say(`Оборона: ${d.n}, рівень ${s.def[i]}.`,'world');break}
  case 'repair':{const b=BD.find(x=>x.id===i);if(!b||!(s.dmgB||{})[i])break;const c=repCost(b);if(!afford(c))break;pay(c);delete s.dmgB[i];if(i==='pot')s.potTransfer.inheritedDamage={};say(`Полагоджено: ${b.n}.`,'world');break}
  case 'repairPotPart':repairPotPart(i);break;
  case 'lure':if(!s.raid&&(s.threat||0)<100&&s.r.ember>=150*s.h.lvl&&thrOn()){s.r.ember-=150*s.h.lvl;s.lure=1;s.threat=100;say('Ти палиш на березі приманку з олії й риб’ячого жиру. Мла вже йде.','fight')}break;
  case 'flsel':if(FLN[i])s.flsel=i;break;
  case 'flu':{const tr=fuL(i),U2=(FLU[i]||[])[tr];if(!U2||!floorBuilt(i)||!U2.req()||!afford(U2.c))break;pay(U2.c);s.fu=s.fu||{};s.fu[i]=tr+1;dlg({k:'world',title:`Покращено: ${U2.n}`,img:{t:'yard'},body:`<p>${FLN[i]} стає кращою, ніж була за Остапа.</p>`,gains:[U2.d]});break}
  case 'beam':{const n=+i;if(!s.f.won||n===(s.beam||0)||n<0||n>5||s.r.oil<3)break;s.r.oil-=3;s.beam=n;break}
  case 'flot':{const f=s.flot;if(!f)break;s.flot=null;s.flotT=Date.now()+(150+Math.random()*120)*1000;flotTake(f.k,+i>1?+i:1);break}
  case 'flotmg':{const f=s.flot;if(!f)break;if(f.k==='bottle'){act('flot');break}mgRun('flot',()=>{f.until=Math.max(f.until,Date.now()+90000);mgFlot(f.k)},r=>act('flot',r>1?String(r):'1'));break}
  case 'rsel':{if(RS.find(r=>r.id===i))s.rsSel=i;break}
  // Улов із гроту забирають лише в гроті (зона сама обробляє свої дії).
  case 'bigfish':if(fishBonusFits()&&bitePlace()!=='grotto')fishBiteResolve(true);break;
  case 'fishRelease':if(s.bite&&bitePlace()!=='grotto')fishBiteResolve(false);break;
  case 'smith':{if(!s.b.forge||onCd('smith')||s.hot)break;const c={scrap:4,ember:2};if(!afford(c)){say(`Для кування треба ${costTxt(c)}.`,'world');break}pay(c);setCd('smith',4);const n=smithN();add('iron',n);
    if(Date.now()-(s.hotT||0)>180000&&Math.random()<1/7){s.hotT=Date.now();if(mgHabit('forge')||s.quickMG)mgRun('forge',null,smithEnd);else{s.hot={until:Date.now()+30000};say('Заготовка розжарилася як слід: ще удар у слушну мить, і метал віддасть більше.','find')}}break}
  case 'smithhot':{if(!s.hot)break;s.hot=null;mgRun('forge',()=>mgForge('smith'),smithEnd);break}
  case 'mghab':{s.mgHab=s.mgHab||{};s.mgHab[i]=s.mgHab[i]?0:1;break}
  case 'sett':break;
  case 'qmg':s.quickMG=s.quickMG?0:1;break;
  case 'exp':{const X=EXP[i];if(!X||!s.f.boat||freeW()<X.crew||!afford(X.c)||(s.exp||[]).some(e=>e.id===i))break;pay(X.c);s.exp=s.exp||[];s.exp.push({id:i,until:Date.now()+X.t*1000,crew:X.crew});say(`${X.n}: команда відпливає від пристані.`,'world');break}
  case 'trade':{const sh=s.ship,o=sh&&sh.offers[+i];if(!o||sh.done.includes(+i)||!afford(o.give))break;pay(o.give);const sm=1+0.05*st('speech');for(const k in o.get)add(k,Math.round(o.get[k]*sm));trust('sails',2);sh.done.push(+i);say(`Обмін: віддано ${costTxt(o.give)}, отримано ${costTxt(o.get)}.`,'find');break}
  case 'gogrow':s.localZone='';s.tab='hero';s.ht='grow';snap9('hero');break;
  case 'signal':if(s.floors.gallery&&!onCd('signal')&&s.r.ember>=sigCost()){s.r.ember-=sigCost();s.sig=(s.sig||0)+1;setCd('signal',120);
    const mu=s.rs.signals?1.5:1,g={coin:Math.round((10+Math.floor(Math.random()*20))*mu),scrap:Math.round((6+Math.floor(Math.random()*8))*mu),iron:Math.round((1+Math.floor(Math.random()*3))*mu),tar:Math.round((1+Math.floor(Math.random()*3))*mu),oil:Math.round((4+Math.floor(Math.random()*6))*mu),prov:2};for(const k in g)add(k,g[k]);
    let extra='';if(Math.random()<0.25){const x=['bomb','bandage','glass'][Math.floor(Math.random()*3)];giveI(x);extra=`, а ще ${I(IT[x].n)}`}
    say(`Сигнальне вогнище палає. Корабель, що минав шхери, скидає для тебе вантаж: ${costTxt(g)}${extra}.`,'find');trust('sails',1)}break;
  case 'dism':{const v=dismVal(i);if(!v||!canDism(i))break;s.inv[i]--;for(const k in v)add(k,v[k]);say(`Розібрано: ${I(IT[i].n)}. Отримано ${costTxt(v)}.`,'find');break}
  case 'sell':{const it=SELL.find(x=>x.id===i);if(!afford(it.r,it.it))break;pay(it.r,it.it);add('coin',sellG(it.g));break}
  }
  dirty=1}
function dismVal(id){const rc=RC.find(r=>r.out===id);let c={};if(rc){for(const k in rc.c)if(k!=='ember'){const v=Math.floor(rc.c[k]/2);if(v>0)c[k]=v}}else c=Object.assign({},DIS[id]||{});return Object.keys(c).length?c:null}
function canDism(id){const it=IT[id];if(!it||!it.slot||!has(id))return false;const eqd=(s.eq[it.slot]===id||packHas(id))?1:0;return s.inv[id]>eqd}
let RCOPEN=0;
function rcVisible(rc){if(rc.id==='rod')return false;
  if(rc.id==='lamp'&&!legacyLampPlan()&&holdOwnedLight())return false;
  if(rc.id==='winchRestore')return !!winchRestoreReady();
  if(rc.id==='artiMount')return artiMountReady();
  if(rc.id==='rodUp')return !!(s.floors.work&&s.f.rod&&s.f.rodLimitSeen&&!s.f.rodUp&&(RCOPEN||s.rcSeen?.rodUp));
  if(rc.id==='hookUp')return !!(s.floors.work&&s.f.hook&&s.f.hookLimitSeen&&!s.f.hookUp&&(RCOPEN||s.rcSeen?.hookUp));
  if(!noGap()&&!RCOPEN&&(!s.floors.work||!s.rcSeen||!s.rcSeen[rc.id]))return false;if(rc.req&&!rc.req())return false;if(rc.tool)return rc.id==='rod'?!s.f.rod:rc.id==='pack1'?!(s.f.pack>=1):rc.id==='pack2'?s.f.pack===1:rc.id==='belt1'?!s.f.belt:false;if(!rc.multi&&has(rc.out))return false;if(rc.id==='sling'&&!s.tabs.hero)return false;return true}


/* Мла збирається на метушню: її додають лише дії гравця. Поки біля маяка тихо — вона дрімає. */
const MLA_A={smith:0.15,gather:0.08,scrapw:0.15,fishing:0.2,blow:0.05,bld:1.5,floor:2,craft:1,wup:1.5,schooner:2,exp:0.8};
let paidN=0;
let actOk=1;
function act(a,i){return withActionNotice(()=>actWithNotice(a,i))}
function actWithNotice(a,i){manualHookGuard();orderResumeRequired=false;nhOrderResume=false;s.lastAct=Date.now();const w=MLA_A[a],fx=SFXA[a];actOk=1;if(!w&&!fx){act0(a,i);tacticalProgress();manualHookGuard();return}const cd0=s.cd[a],p0=paidN,ap0=s.cb?s.cb.ap:null;act0(a,i);tacticalProgress();
  actOk=s.cd[a]!==cd0||paidN!==p0||(s.cb&&ap0!==null&&s.cb.ap!==ap0)?1:0;if(actOk){if(w)mlaAdd(w);if(fx)sfx(fx)}}
