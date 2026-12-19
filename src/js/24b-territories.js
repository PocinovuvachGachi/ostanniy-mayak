/* ============ P4.8.5: БОЙОВІ ТЕРИТОРІЇ ЕТАПУ I ТА ОДНОРАЗОВІ СУТИЧКИ (#219, рішення 7529146142) ============
   Шість територій на чинних сценах: точка входу відкриває картку трьох зон. I і II — повторювані, зі спільним
   відновленням популяції на територію (приплив або час); II — після 2 перемог у I; III — після 3 перемог у I та 2 у II,
   одноразова, без таймера й припливу, нагорода рівно раз. Поразка й відступ не зараховуються. Жодна зона не потрібна
   сюжету. Повторний досвід I/II ×0,35, перша спроба кожної зони — повний. Матеріали — за фактично переможеними.
   Робочі числа — до P4.8.10. */
Object.assign(ENC,{
  t_pools1:{a:'pools',h:[1,3],e:[['crab',7,2],['crab',8,4]]},
  t_pools2:{a:'pools',h:[1,3],e:[['crab',7,2],['crab',8,4],['crabArm',9,3]]},
  t_pools3:{a:'pools',h:[1,3],noQuick:1,e:[['crab',7,2],['crab',8,4],['crab',8,5],['crabArm',9,3]]},
  t_nests1:{a:'rack',h:[1,3],e:[['gull',8,1],['gull',9,4]]},
  t_nests2:{a:'rack',h:[1,3],e:[['gull',8,1],['gull',9,4],['gullDive',10,2]]},
  t_nests3:{a:'rack',h:[1,3],noQuick:1,e:[['gull',8,1],['gull',9,4],['gull',9,5],['gullDive',10,2]]},
  t_wrecks1:{a:'shoal',h:[1,3],e:[['crab',7,2],['crab',8,4]]},
  t_wrecks2:{a:'shoal',h:[1,3],e:[['crabArm',8,3],['crabLong',7,2]]},
  t_wrecks3:{a:'shoal',h:[1,3],noQuick:1,e:[['crabArm',8,3],['crabLong',7,2],['crabLong',9,5]]},
  t_stash1:{a:'store',h:[1,3],e:[['rat',7,2],['rat',8,4]]},
  t_stash2:{a:'store',h:[1,3],e:[['rat',7,2],['ratSwift',8,4],['ratBig',9,1]]},
  t_stash3:{a:'store',h:[1,3],noQuick:1,e:[['ratBig',8,3],['rat',7,2],['rat',6,5],['ratSwift',9,1]]},
  t_nets1:{a:'shore',h:[1,3],e:[['drowned',8,3]]},
  t_nets2:{a:'shore',h:[1,3],e:[['drowned',8,3],['drownedNet',9,5]]},
  t_nets3:{a:'shore',h:[1,3],noQuick:1,e:[['drowned',7,3],['drowned',8,5],['drownedNet',9,2]]},
  t_mist1:{a:'isle',h:[1,3],e:[['drowned',8,1],['drowned',9,4]]},
  t_mist2:{a:'isle',h:[1,3],e:[['drowned',8,1],['drowned',9,4],['drownedNet',6,5]]},
  t_mist3:{a:'isle',h:[1,3],noQuick:1,e:[['drowned',8,1],['drowned',9,4],['drowned',9,2],['drownedNet',6,5]]},
  o_rift:{a:'pools',h:[1,3],noQuick:1,e:[['crab',7,2],['crabLong',8,4]]},
  o_cargo:{a:'store',h:[1,3],noQuick:1,e:[['ratSwift',7,2],['ratSwift',8,4]]},
  o_tracks:{a:'shore',h:[1,3],noQuick:1,e:[['drowned',8,3],['crab',7,5]]},
  o_night:{a:'shore',h:[1,3],noQuick:1,e:[['drowned',8,3],['drowned',9,5],['gull',7,1]]},
});
// Еліта: лише після Горпини, у II/III, одна на бій. До Горпини III йде спеціалізованим звичайним складом.
const TERR_ELITE={pools:[3,'hard'],nests:[3,'leader'],wrecks:[1,'hard'],stash:[0,'hard'],nets:[2,'hard'],mist:[0,'fury']};
const TERR_ELITE2={pools:[2,'swift'],nests:[2,'swift'],wrecks:[0,'wary'],stash:[2,'swift'],nets:[1,'hard'],mist:[2,'hard']};
const TIDE_POP='tide';
const TERR={
  pools:{n:'Прибережні калюжі',sc:'',pos:[70,14],open:()=>!!s.f.crab1,gate:'Після першої сутички з крабом.',pop:TIDE_POP,
    d:'Між камінням на відпливі ворушаться краби. Глибші калюжі тримають важчих.',
    z:['Мілкі калюжі','Глибокі калюжі','Лігво старого краба'],z3d:'Під плоским каменем живе стара родина крабів. Вони не пустять без бою.',
    first:[()=>add('fish',2),()=>add('fish',2)],win3(){giveI('cshell',4);odd('oldClaw');return'Лігво спорожніло. Між панцирями лежить велетенська стара клешня.'}},
  nests:{n:'Скелясті гнізда',sc:'',pos:[139,2.5],open:()=>!!s.f.zinovii,gate:'Після порятунку Зиновія.',pop:15*60,
    d:'Під скелями — чаячі гнізда. Зграя боронить їх від кожного, хто підійде.',
    z:['Підніжжя скель','Гніздовий карниз','Захист гнізда'],z3d:'Найстаріше гніздо стереже ціла зграя з ватажком.',
    first:[()=>add('prov',1),()=>add('prov',1)],win3(){add('prov',6);giveI('feather',3);odd('rarePlume');return'Зграя розлітається. У гнізді — яйця й рідкісне сиве перо.'}},
  wrecks:{n:'Затоплені уламки',sc:'deck',pos:[0,118],open:()=>!!s.localProgress.deck?.openHatch,gate:'Після того, як відчиниш люк «Мартина».',pop:TIDE_POP,
    d:'Затоплена корма «Мартина» оголюється на відпливі. Краби облюбували розбитий вантаж.',
    z:['Мілина біля корми','Затоплений трюм','Охоронці вантажу'],z3d:'Біля розбитого ящика тримаються найбільші краби уламків.',
    first:[()=>add('scrap',3),()=>add('scrap',3)],win3(){return terrComponent()}},
  stash:{n:'Пацючі сховища',sc:'deck',pos:[188,120],open:()=>!!s.f.rats,gate:'Після того, як очистиш трюм «Мартина».',pop:15*60,
    d:'У нижніх сховищах «Мартина» — інші пацюки, не ті, що були в трюмі.',
    z:['Бічні комори','Нижні сховища','Гніздо великої зграї'],z3d:'Найглибше сховище — гніздо великої зграї з ватажком.',
    first:[()=>add('prov',2),()=>add('prov',2)],win3(){add('prov',8);add('scrap',6);return'Гніздо порожнє. Пацюки стягнули сюди чималий запас провізії й брухту.'}},
  nets:{n:'Покинуті сіті',sc:'debris',pos:[230,96],open:()=>!!s.f.horpyna,gate:'Після того, як Горпина розповість про свій хутір.',pop:20*60,
    d:'Рештки чужих сітей тягнуться в туман. У них заплуталися ті, кого забрала Мла.',
    z:['Край сітей','Плутанина сітей','Засідка в сітях'],z3d:'Глибше в сітях хтось чекає, поки ти підійдеш.',
    first:[()=>add('lore',1),()=>giveI('net')],win3(){giveI('net',2);add('lore',10);return'Сіті порожні. Дві ще цілі — згодяться в бою. І записи про те, як Мла ховається у воді.'}},
  mist:{n:'Межа Мли',sc:'',pos:[42,2],open:()=>!!s.floors.gallery&&!!s.f.drown1,gate:'Після відновлення оглядової й першої зустрічі з утопленим.',
    deep:()=>!!s.f.siege1,deepGate:'Глибше — після першої облоги маяка.',pop:25*60,
    d:'Там, де туман стоїть над водою, з нього виходять утоплені.',
    z:['Край туману','Туманна смуга','Осередок Мли'],z3d:'У самій глибині смуги туман густішає навколо чогось живого.',
    first:[()=>add('lore',2),()=>add('lore',2)],win3(){add('lore',15);odd('mlaCore');s.bstNote=Object.assign(s.bstNote||{},{mla:1});return'Туман розступається. На мокрому камені лишилася холодна грудка, що світиться зсередини.'}},
};
// Одноразові знахідки III — видимі дивини з описом; не продаються й не витрачаються. Застосування — у наступних підетапах.
Object.assign(OD,{
  oldClaw:{n:'Клешня старого краба',d:'Завбільшки з долоню, тверда, як камінь. Зберігай: колись знадобиться.'},
  rarePlume:{n:'Рідкісне сиве перо',d:'Перо ватажка зграї. Легке й міцне, не схоже на звичайне чаяче.'},
  mlaCore:{n:'Холодна грудка Мли',d:'Світиться зсередини й не нагрівається в долоні. Що це — ще треба зрозуміти.'},
});
// Компонент зброї для уламків: для активної ближньої зброї, якого ще немає; інакше — запасний ресурс.
function terrComponent(){const w=meleeW(),M=w?Object.keys(IT).filter(m=>IT[m].mod&&IT[m].mod.for.includes(w)&&!has(m)&&modOf(w)!==m):[];
  if(M.length){giveI(M[0]);return`У розбитому ящику — справний ${IT[M[0]].n.toLowerCase()}. Саме для твоєї зброї.`}
  add('scrap',12);add('tar',2);return'У розбитому ящику — ковальський брухт і смола.'}

/* Одноразові сутички поза територіями (без часу, чекають гравця). */
const ONEOFF={
  rift:{n:'Кам’яна розколина',sc:'',pos:[96,2.5],ok:()=>!!s.f.crab1&&!!s.floors.work,d:'У розколині між валунами застряг довгоклешневий краб, а поруч — його сусід.',win(){add('scrap',3);return'Розколина вільна.'}},
  cargo:{n:'Покинутий вантаж',sc:'deck',pos:[96,20],ok:()=>!!s.f.rats,d:'Біля розбитих бочок шарудять двоє худих пацюків.',win(){add('prov',3);return'У бочках лишилася провізія.'}},
  tracks:{n:'Сліди з води',sc:'debris',pos:[190,96],ok:()=>!!s.f.drown1,d:'Мокрі сліди виходять із моря й губляться між камінням. Хтось іще вийшов із туману.',win(){add('lore',2);return'Ще один утоплений повернувся в пісок.'}},
  night:{n:'Нічний напад',sc:'',pos:[8,29],ok:()=>!!s.f.siege1,d:'Після облоги біля води лишилися ті, хто не відступив разом із Млою.',win(){add('fish',4);return'Берег знову тихий.'}},
};

const terrS=id=>{s.terr=s.terr&&typeof s.terr==='object'?s.terr:{};const o=s.terr[id]=s.terr[id]||{};for(const k of['w1','w2'])o[k]=Math.max(0,Math.floor(Number(o[k])||0));return o};
const terrPopReady=id=>{const T=TERR[id],o=terrS(id);return T.pop===TIDE_POP?tideLow()&&tideCyc()>=(o.cyc||0):Date.now()>=(o.next||0)};
function terrWhy(id,z){const T=TERR[id],o=terrS(id);if(!T.open())return T.gate;
  if(z>=2&&T.deep&&!T.deep())return T.deepGate;
  if(z===2&&o.w1<2)return`Глибше пустять після ${2-o.w1===1?'ще однієї перемоги':'двох перемог'} у першій зоні.`;
  if(z===3){if(o.done)return'Завершено.';const n1=Math.max(0,3-o.w1),n2=Math.max(0,2-o.w2);
    if(n1||n2)return`Щоб дістатися сюди, потрібні ще перемоги: ${[n1?`у першій зоні — ${n1}`:'',n2?`у другій — ${n2}`:''].filter(Boolean).join(', ')}.`;return''}
  if(!terrPopReady(id))return T.pop===TIDE_POP?(tideLow()?'Цього відпливу тут уже билися. Повертайся з наступним відпливом.':'Чекай відпливу: зараз тут вода.'):`Тут поки тихо. Зазирни пізніше (≈ ${Math.max(1,Math.ceil(((terrS(id).next||0)-Date.now())/60000))} хв).`;
  return''}
const terrVisible=id=>TERR[id].open();
// Бій починається лише зі сцени, де стоїть точка входу (берег чи палуба «Мартина»).
const terrHere=sc=>sc?s.tab==='shore'&&!s.at&&localCurrent()===sc:atShore();
function terrGo(arg){const[id,zs]=String(arg).split(':'),z=+zs,T=TERR[id];if(!T||![1,2,3].includes(z)||s.cb||s.raid||terrWhy(id,z)||!localCanAct()||!terrHere(T.sc))return;
  const o=terrS(id),L=terrLay(id,z,true);
  popB='';terrLookSel='';terrPrepSel='';terrScoutSel='';s.h.hp=Math.max(s.h.hp,1);startFight('t_'+id+z,'T:'+id+':'+z,L);const c=s.cb;if(!c)return;if(L)terrLayStarted(id,L);c.defer=1;c.title=`${T.n}: ${T.z[z-1]}`;
  // Еліта: лише після Горпини; II — кожна третя перемога там, III — завжди.
  const ep=z===3?TERR_ELITE[id]:z===2&&o.w2%3===2?TERR_ELITE2[id]:null;
  if(ep&&s.f.horpyna){const u=c.u.filter(v=>v.ai)[ep[0]];if(u&&!(ep[1]==='vet'&&/crab/.test(u.t))){u.trait=ep[1];foeInit(u,c.win);if(ep[1]==='hard')u.hp=u.max;cbLog(`Серед них — ${foeName(u).toLowerCase()}.`)}}
  foePlanAll(c)}
// Повний досвід — за першу ПЕРЕМОГУ зони; далі ×0,35. Поразки нічого не дають (облік, матеріали й досвід відкладено до перемоги).
const terrXPK=(id,z)=>z===3||!terrS(id)['r'+z]?1:.35;
// Завершення ідемпотентне: уже пройдена III нічого не дає вдруге (ні нагороди, ні відкладеного досвіду).
// Завершення бою — рівно раз на об'єкт бою (c.terrDone): повторний виклик не рухає лічильники, відновлення й нагороди.
function terrWin(id,z,c){const T=TERR[id],o=terrS(id);let m='';if(z===3&&o.done||c&&c.terrDone)return'';if(c)c.terrDone=1;deferPay(c,terrXPK(id,z));terrLayWin(id,z);
  if(z===3){o.done=1;m=T.win3();chronRec({k:'find',n:`${T.n}: ${T.z[2]}`,d:m,img:{t:'scene',id:'shore'},ref:'terr3:'+id});return m}
  const k='w'+z,first=!o['r'+z];o[k]++;if(first){o['r'+z]=1;T.first[z-1]()}
  if(T.pop===TIDE_POP)o.cyc=tideCyc()+1;else o.next=Date.now()+T.pop*1000;
  m=`${T.z[z-1]}: чисто.${first?' Знайдено дещо корисне.':''}`;
  if(z===1&&o.w1===2)m+=' Тепер можна піти глибше.';if(o.w1>=3&&o.w2>=2&&!o.done&&(z===1&&o.w1===3||z===2&&o.w2===2))m+=` Відкрилося: ${T.z[2]}.`;
  return m}
function oneGo(id){const O=ONEOFF[id];if(!O||s.cb||s.raid||!O.ok()||(s.oneoff||{})[id]||!localCanAct()||!terrHere(O.sc))return;popB='';s.h.hp=Math.max(s.h.hp,1);
  startFight('o_'+id,'O:'+id);if(s.cb){s.cb.defer=1;s.cb.title=O.n}}
function oneWin(id,c){if((s.oneoff||{})[id])return'';deferPay(c,1);s.oneoff=Object.assign(s.oneoff||{},{[id]:1});return ONEOFF[id].win()}

/* ---- сцени: точки входу й картки ---- */
// Невеликі піксельні значки (22×16): на березі мало вільного місця.
function terrArt(id){const b=pbuf(22,16),P=(x,y,c)=>pset(b,x,y,c),E=(cx,cy,rx,ry,c)=>{for(let y=Math.floor(cy-ry);y<=cy+ry;y++)for(let x=Math.floor(cx-rx);x<=cx+rx;x++)if(((x-cx)/rx)**2+((y-cy)/ry)**2<=1)P(x,y,c)};
  if(id==='pools'){E(11,11,10,4,'9');E(7,11,4,2,'3');E(15,12,4,1.6,'3');E(8,9,2,1.2,'j');P(6,8,'i');P(10,8,'i');E(15,10,1.6,1,'j')}
  else if(id==='nests'){E(11,12,10,4,'9');E(11,11,8,2,'a');E(7,8,4,1.6,'d');P(6,7,'7');P(8,7,'7');E(15,5,2.4,1.4,'6');P(13,5,'7');P(18,4,'g')}
  else if(id==='wrecks'){E(11,13,11,3,'3');pline(b,3,3,8,13,'c');pline(b,4,3,9,13,'d');pline(b,10,2,13,13,'e');E(16,10,2.4,1.6,'j');P(15,8,'i');P(18,8,'i')}
  else if(id==='stash'||id==='cargo'){prect(b,2,4,8,9,'d');prect(b,2,4,8,1,'e');prect(b,2,8,8,1,'c');E(15,10,4,3,'d');pline(b,11,8,19,8,'c');E(9,14,2.4,1.2,'9');P(12,13,'0')}
  else if(id==='nets'){for(let x=2;x<21;x+=4)pline(b,x,2,x+2,14,'5');for(let y=3;y<15;y+=3)pline(b,1,y,21,y+1,'5');E(6,4,1.2,1.2,'j');E(16,6,1.2,1.2,'j');E(11,10,1.6,2.4,'2');P(11,8,'h')}
  else if(id==='mist'){for(let y=1;y<15;y++)for(let x=0;x<22;x++)if((x*7+y*13)%9<4)P(x,y,y<8?'6':'5');E(11,9,2,4.5,'2');P(10,7,'h');P(12,7,'h')}
  else if(id==='rift'){E(11,10,10,5,'9');E(11,9,8,3,'a');pline(b,3,5,10,11,'0');pline(b,10,11,17,6,'0');E(12,8,1.6,1,'j');pline(b,9,7,6,5,'j')}
  else if(id==='tracks'){prect(b,0,12,22,4,'b');for(const[x,y]of[[3,10],[7,8],[11,10],[15,7],[19,9]]){E(x,y,1,1.6,'3');P(x,y-2,'3')}}
  else if(id==='night'){E(11,14,11,2,'3');E(11,8,3,5,'1');E(11,3,2.4,2.4,'1');P(10,3,'h');P(12,3,'h');pline(b,15,2,18,1,'6');pline(b,18,1,21,2,'6')}
  return b}
function terrHS(parent,W,H){let h='';const CH=(id,k,ix,o)=>ob(k,'bpop',ix,obURL('tz3:'+id,()=>HI(()=>terrArt(id))()),o.pos[0],o.pos[1],W,H,o.n,`<b>${o.n}</b><br>${o.d}`,{pulse:1});
  for(const id in TERR){const T=TERR[id];if(T.sc!==parent||!terrVisible(id))continue;h+=CH(id,'tz:'+id,'tz:'+id,T)}
  for(const id in ONEOFF){const O=ONEOFF[id];if(O.sc!==parent||!O.ok()||(s.oneoff||{})[id])continue;h+=CH(id,'tz:o:'+id,'tz:o:'+id,O)}
  return h}
// P4.8.8: необов’язкова підготовка на вході. Панель лише змінює чинний пояс.
let terrPrepSel='';
function terrCanPrep(id){return own(TERR,id)&&!!s.nv.bag&&[1,2,3].some(z=>terrCanLook(id,z))}
function terrPrep(id){if(popB!=='tz:'+id||!terrCanPrep(id))return;terrPrepSel=terrPrepSel===id?'':id;dirty=1}
function terrPrepBelt(arg){const [id,mode,item]=String(arg).split(':');
  if(popB!=='tz:'+id||terrPrepSel!==id||!terrCanPrep(id)||!['add','rem'].includes(mode))return;
  if(beltChange(item,mode==='add')){dirty=1;save()}}
function terrPrepHTML(id){if(!terrCanPrep(id))return'';const open=terrPrepSel===id;
  const toggle=btn('Підготуватися','terrPrep',id,{exp:open,cls:'toggle'});
  if(!open)return `<div class="act">${toggle}</div>`;
  const belt=s.belt.filter(k=>beltItem(k)),avail=Object.keys(s.inv).filter(k=>beltItem(k)&&has(k)&&!belt.includes(k)),pen=overPen();
  const row=(k,add)=>{const n=Math.min(s.inv[k]||0,beltCap(k)),name=esc(IT[k].n);
    const a=add?'Почепити':'Зняти',effect=k==='snare'?'Зупиняє рух на один хід, але не ухилення':itemShort(k),spare=(s.inv[k]||0)-n;
    return `<li><span>${name} × ${n}<small class="m">${esc(effect)}${spare>0?` · у запасі ще ${spare}`:''}</small></span>${btn(a,'terrBelt',id+':'+(add?'add':'rem')+':'+k,{lab:a+': '+name,ok:!add||beltCanAdd(k),cls:'toggle'})}</li>`};
  return `<div class="act">${toggle}</div><section class="terr-prep" aria-label="Підготовка до бою">
    <p class="m">Здоров’я: ${Math.max(0,Math.ceil(s.h.hp))} / ${maxHP()}. Пояс: ${belt.length} з ${beltSlots()}.${pen?' Перевантаження: −'+pen+' ОД у бою.':''}</p>
    <p class="m">На поясі</p>${belt.length?'<ul>'+belt.map(k=>row(k,false)).join('')+'</ul>':'<p class="m">Поки порожньо.</p>'}
    ${avail.length?'<p class="m">Можна почепити</p><ul>'+avail.map(k=>row(k,true)).join('')+'</ul>':'<p class="m">У запасі немає інших речей для поясу.</p>'}
  </section>`}
function terrPopHTML(pid){const head=(n)=>`<div class="bpop" role="dialog" aria-label="${n}"><div class="bph"><b>${n}</b><button type="button" class="bpx" data-a="bpop" data-i="" aria-label="Закрити">✕</button></div>`;
  if(pid.startsWith('tz:o:')){const id=pid.slice(5),O=ONEOFF[id];if(!O)return'';
    return head(O.n)+`<p class="m">${O.d}</p><p class="m">Можеш повернутися пізніше. Після перемоги цей бій не повториться.</p><div class="act">${btn('До бою','oneGo',id,{ok:()=>O.ok()&&!(s.oneoff||{})[id]&&!s.cb})}</div></div>`}
  const id=pid.slice(3),T=TERR[id];if(!T)return'';const o=terrS(id);
  const row=z=>{const why=terrWhy(id,z),hidden3=z===3&&!o.done&&(o.w1<3||o.w2<2),nm=hidden3?'Глибше':T.z[z-1];
    const cnt=z<3?`<span class="m"> · перемог тут: ${o['w'+z]}</span>`:'';
    const st=z===3&&o.done?'<span class="st">Завершено</span>':'';
    return`<div class="terr-row"><b>${z===3?'III':z===2?'II':'I'}. ${nm}</b>${cnt} ${st}<br><span class="m">${z===3?(hidden3?'Щось ховається в самій глибині.':o.done?'Тут уже тихо. Ти забрав знахідку.':T.z3d+' Можеш підготуватись і прийти за будь-якої води. Після перемоги цей бій не повториться.'):''}${why&&!(z===3&&o.done)?' '+why:''}</span>
      ${z===3&&o.done?'':`<div class="act">${btn('Оглянути','terrLook',id+':'+z,{ok:()=>terrCanLook(id,z),pressed:terrLookSel===id+':'+z,cls:'toggle'})}${terrCanScout(id,z)?btn('Розвідати підхід','terrScout',id+':'+z,{exp:terrScoutSel===id+':'+z,cls:'toggle'}):''}${btn('До бою','terrGo',id+':'+z,{ok:()=>!terrWhy(id,z)&&!s.cb})}</div>`}${terrLookSel===id+':'+z&&terrCanLook(id,z)?terrLookHTML(id,z):''}${terrScoutHTML(id,z)}</div>`};
  return head(T.n)+`<p class="m">${T.d}</p>${terrPrepHTML(id)}${row(1)}${row(2)}${row(3)}<p class="m">Можна пройти повз і повернутися пізніше.${ih('Перші дві ділянки відновлюються разом. Після першої перемоги на кожній з них повторний бій дає 35% досвіду. Відступ або поразка не забирають наступної спроби.')}</p></div>`}
// Доступний список дій (клавіатура, читач екрана): ті самі картки, що й точки на сцені.
function terrList(sc){let h='';for(const id in TERR)if(TERR[id].sc===sc&&terrVisible(id))h+=`<div class="act">${btn(TERR[id].n,'bpop','tz:'+id)}</div>`;
  for(const id in ONEOFF){const O=ONEOFF[id];if(O.sc===sc&&O.ok()&&!(s.oneoff||{})[id])h+=`<div class="act">${btn(O.n,'bpop','tz:o:'+id)}</div>`}return h}
