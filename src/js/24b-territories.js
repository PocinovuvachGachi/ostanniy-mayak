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
  pools:{n:'Прибережні калюжі',sc:'',pos:[105,80],open:()=>!!s.f.crab1,gate:'Після першої сутички з крабом.',pop:TIDE_POP,
    d:'Між камінням на відпливі ворушаться краби. Глибші калюжі тримають важчих.',
    z:['Мілкі калюжі','Глибокі калюжі','Лігво старого краба'],z3d:'Під плоским каменем живе стара родина крабів. Вони не пустять без бою.',
    first:[()=>add('fish',2),()=>add('fish',2)],win3(){giveI('cshell',4);odd('oldClaw');return'Лігво спорожніло. Між панцирями лежить велетенська стара клешня.'}},
  nests:{n:'Скелясті гнізда',sc:'',pos:[262,62],open:()=>!!s.f.zinovii,gate:'Після порятунку Зиновія.',pop:15*60,
    d:'Під скелями — чаячі гнізда. Зграя боронить їх від кожного, хто підійде.',
    z:['Підніжжя скель','Гніздовий карниз','Захист гнізда'],z3d:'Найстаріше гніздо стереже ціла зграя з ватажком.',
    first:[()=>add('prov',1),()=>add('prov',1)],win3(){add('prov',6);giveI('feather',3);odd('rarePlume');return'Зграя розлітається. У гнізді — яйця й рідкісне сиве перо.'}},
  wrecks:{n:'Затоплені уламки',sc:'deck',pos:[34,104],open:()=>!!s.localProgress.deck?.openHatch,gate:'Після того, як відчиниш люк «Мартина».',pop:TIDE_POP,
    d:'Затоплена корма «Мартина» оголюється на відпливі. Краби облюбували розбитий вантаж.',
    z:['Мілина біля корми','Затоплений трюм','Охоронці вантажу'],z3d:'Біля розбитого ящика тримаються найбільші краби уламків.',
    first:[()=>add('scrap',3),()=>add('scrap',3)],win3(){return terrComponent()}},
  stash:{n:'Пацючі сховища',sc:'deck',pos:[188,122],open:()=>!!s.f.rats,gate:'Після того, як очистиш трюм «Мартина».',pop:15*60,
    d:'У нижніх сховищах «Мартина» — інші пацюки, не ті, що були в трюмі.',
    z:['Бічні комори','Нижні сховища','Гніздо великої зграї'],z3d:'Найглибше сховище — гніздо великої зграї з ватажком.',
    first:[()=>add('prov',2),()=>add('prov',2)],win3(){add('prov',8);add('scrap',6);return'Гніздо порожнє. Пацюки стягнули сюди чималий запас провізії й брухту.'}},
  nets:{n:'Покинуті сіті',sc:'',pos:[52,96],open:()=>!!s.f.horpyna,gate:'Після того, як Горпина розповість про свій хутір.',pop:20*60,
    d:'Рештки чужих сітей тягнуться в туман. У них заплуталися ті, кого забрала Мла.',
    z:['Край сітей','Плутанина сітей','Засідка в сітях'],z3d:'Глибше в сітях хтось чекає, поки ти підійдеш.',
    first:[()=>add('lore',1),()=>giveI('net')],win3(){giveI('net',2);add('lore',10);return'Сіті порожні. Дві ще цілі — згодяться в бою. І записи про те, як Мла ховається у воді.'}},
  mist:{n:'Межа Мли',sc:'',pos:[150,96],open:()=>!!s.floors.gallery&&!!s.f.drown1,gate:'Після відновлення оглядової й першої зустрічі з утопленим.',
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
  rift:{n:'Кам’яна розколина',sc:'',pos:[72,40],ok:()=>!!s.f.crab1&&!!s.floors.work,d:'У розколині між валунами застряг довгоклешневий краб, а поруч — його сусід.',win(){add('scrap',3);return'Розколина вільна.'}},
  cargo:{n:'Покинутий вантаж',sc:'deck',pos:[96,30],ok:()=>!!s.f.rats,d:'Біля розбитих бочок шарудять двоє худих пацюків.',win(){add('prov',3);return'У бочках лишилася провізія.'}},
  tracks:{n:'Сліди з води',sc:'',pos:[180,92],ok:()=>!!s.f.drown1,d:'Мокрі сліди виходять із моря й губляться між камінням. Хтось іще вийшов із туману.',win(){add('lore',2);return'Ще один утоплений повернувся в пісок.'}},
  night:{n:'Нічний напад',sc:'',pos:[222,96],ok:()=>!!s.f.siege1,d:'Після облоги біля води лишилися ті, хто не відступив разом із Млою.',win(){add('fish',4);return'Берег знову тихий.'}},
};

const terrS=id=>{s.terr=s.terr&&typeof s.terr==='object'?s.terr:{};const o=s.terr[id]=s.terr[id]||{};for(const k of['w1','w2'])o[k]=Math.max(0,Math.floor(Number(o[k])||0));return o};
const terrPopReady=id=>{const T=TERR[id],o=terrS(id);return T.pop===TIDE_POP?tideLow()&&tideCyc()>=(o.cyc||0):Date.now()>=(o.next||0)};
function terrWhy(id,z){const T=TERR[id],o=terrS(id);if(!T.open())return T.gate;
  if(z>=2&&T.deep&&!T.deep())return T.deepGate;
  if(z===2&&o.w1<2)return`Глибше пустять після ${2-o.w1===1?'ще однієї перемоги':'двох перемог'} у першій зоні.`;
  if(z===3){if(o.done)return'Завершено.';const n1=Math.max(0,3-o.w1),n2=Math.max(0,2-o.w2);
    if(n1||n2)return`Щоб дістатися сюди, потрібні ще перемоги: ${[n1?`у першій зоні — ${n1}`:'',n2?`у другій — ${n2}`:''].filter(Boolean).join(', ')}.`;return''}
  if(!terrPopReady(id))return T.pop===TIDE_POP?(tideLow()?'Цього відпливу тут уже билися — популяція повернеться з наступним.':'Чекай відпливу: зараз тут вода.'):`Популяція відновлюється — повернись згодом (≈ ${Math.max(1,Math.ceil(((terrS(id).next||0)-Date.now())/60000))} хв).`;
  return''}
const terrVisible=id=>TERR[id].open();
// Бій починається лише зі сцени, де стоїть точка входу (берег чи палуба «Мартина»).
const terrHere=sc=>sc?s.tab==='shore'&&!s.at&&localCurrent()===sc:atShore();
function terrGo(arg){const[id,zs]=String(arg).split(':'),z=+zs,T=TERR[id];if(!T||![1,2,3].includes(z)||s.cb||s.raid||terrWhy(id,z)||!localCanAct()||!terrHere(T.sc))return;
  const o=terrS(id),E0=ENC['t_'+id+z];
  const fk='fx'+z,xpk=z===3||!o[fk]?1:.35;if(z<3)o[fk]=1;
  popB='';s.h.hp=Math.max(s.h.hp,1);startFight('t_'+id+z,'T:'+id+':'+z);const c=s.cb;if(!c)return;c.xpk=xpk;c.title=`${T.n}: ${T.z[z-1]}`;
  // Еліта: лише після Горпини; II — кожна третя перемога там, III — завжди.
  const ep=z===3?TERR_ELITE[id]:z===2&&o.w2%3===2?TERR_ELITE2[id]:null;
  if(ep&&s.f.horpyna){const u=c.u.filter(v=>v.ai)[ep[0]];if(u&&!(ep[1]==='vet'&&/crab/.test(u.t))){u.trait=ep[1];foeInit(u,c.win);if(ep[1]==='hard')u.hp=u.max;cbLog(`Серед них — ${foeName(u).toLowerCase()}.`)}}
  foePlanAll(c);foeLesson(c)}
function terrWin(id,z){const T=TERR[id],o=terrS(id);let m='';
  if(z===3){if(o.done)return'';o.done=1;m=T.win3();chronRec({k:'find',n:`${T.n}: ${T.z[2]}`,d:m,img:{t:'scene',id:'shore'},ref:'terr3:'+id});return m}
  const k='w'+z,first=!o['r'+z];o[k]++;if(first){o['r'+z]=1;T.first[z-1]()}
  if(T.pop===TIDE_POP)o.cyc=tideCyc()+1;else o.next=Date.now()+T.pop*1000;
  m=`${T.z[z-1]}: чисто.${first?' Знайдено дещо корисне.':''}`;
  if(z===1&&o.w1===2)m+=' Тепер можна піти глибше.';if(o.w1>=3&&o.w2>=2&&!o.done&&(z===1&&o.w1===3||z===2&&o.w2===2))m+=` Відкрилося: ${T.z[2]}.`;
  return m}
function oneGo(id){const O=ONEOFF[id];if(!O||s.cb||s.raid||!O.ok()||(s.oneoff||{})[id]||!localCanAct()||!terrHere(O.sc))return;popB='';s.h.hp=Math.max(s.h.hp,1);
  startFight('o_'+id,'O:'+id);if(s.cb){s.cb.title=O.n;foeLesson(s.cb)}}
function oneWin(id){s.oneoff=Object.assign(s.oneoff||{},{[id]:1});return ONEOFF[id].win()}

/* ---- сцени: точки входу й картки ---- */
function terrArt(id){const b=pbuf(30,22),P=(x,y,c)=>pset(b,x,y,c),E=(cx,cy,rx,ry,c)=>{for(let y=Math.floor(cy-ry);y<=cy+ry;y++)for(let x=Math.floor(cx-rx);x<=cx+rx;x++)if(((x-cx)/rx)**2+((y-cy)/ry)**2<=1)P(x,y,c)};
  if(id==='pools')return shfObj3('poolcrab');
  if(id==='nests'){E(15,17,14,5,'9');E(15,16,12,3,'a');E(10,12,5,2,'d');E(10,11,4,1,'e');P(9,11,'7');P(11,11,'7');E(21,8,3,2,'6');P(19,8,'7');P(24,7,'g');pline(b,18,6,22,5,'5')}
  else if(id==='wrecks'){E(15,18,15,4,'3');E(15,18,12,2,'4');pline(b,5,6,11,18,'c');pline(b,6,6,12,18,'d');pline(b,13,5,17,18,'d');pline(b,14,5,18,18,'e');E(22,15,3,2,'j');P(20,13,'i');P(24,13,'i')}
  else if(id==='stash'||id==='cargo'){prect(b,4,8,9,10,'d');prect(b,4,8,9,1,'e');prect(b,4,12,9,1,'c');E(20,14,5,4,'d');pline(b,16,12,24,12,'c');pline(b,16,16,24,16,'c');
    E(13,19,3,1.4,'9');P(10,19,'a');P(16,18,'0');pline(b,16,20,19,20,'m')}
  else if(id==='nets'){for(let x=3;x<28;x+=4)pline(b,x,3,x+2,20,'5');for(let y=5;y<20;y+=4)pline(b,2,y,28,y+1,'5');E(8,6,1.4,1.4,'j');E(22,9,1.4,1.4,'j');E(15,15,2,3,'2');P(14,13,'h')}
  else if(id==='mist'){for(let y=3;y<21;y++)for(let x=0;x<30;x++)if((x*7+y*13)%9<4)P(x,y,y<11?'6':'5');E(15,13,2.4,6,'2');P(14,10,'h');P(16,10,'h')}
  else if(id==='rift'){E(15,15,14,6,'9');E(15,14,12,4,'a');pline(b,6,9,14,16,'0');pline(b,14,16,22,10,'0');E(16,13,2,1.4,'j');pline(b,12,11,8,8,'j')}
  else if(id==='tracks'){prect(b,0,17,30,5,'b');for(const[x,y]of[[4,15],[8,12],[12,14],[16,11],[20,13],[24,10]]){E(x,y,1.4,2,'3');P(x,y-2,'3')}}
  else if(id==='night'){E(15,19,15,3,'3');E(15,11,4,7,'1');E(15,6,3,3,'1');P(14,6,'h');P(16,6,'h');pline(b,22,4,25,3,'6');pline(b,25,3,28,4,'6')}
  return b}
function terrHS(parent,W,H){let h='';const CH=(id,k,ix,o)=>ob(k,'bpop',ix,obURL('tz3:'+id,()=>HI(()=>terrArt(id))()),o.pos[0],o.pos[1],W,H,o.n,`<b>${o.n}</b><br>${o.d}`,{pulse:1});
  for(const id in TERR){const T=TERR[id];if(T.sc!==parent||!terrVisible(id))continue;h+=CH(id,'tz:'+id,'tz:'+id,T)}
  for(const id in ONEOFF){const O=ONEOFF[id];if(O.sc!==parent||!O.ok()||(s.oneoff||{})[id])continue;h+=CH(id,'tz:o:'+id,'tz:o:'+id,O)}
  return h}
function terrPopHTML(pid){const head=(n)=>`<div class="bpop" role="dialog" aria-label="${n}"><div class="bph"><b>${n}</b><button type="button" class="bpx" data-a="bpop" data-i="" aria-label="Закрити">✕</button></div>`;
  if(pid.startsWith('tz:o:')){const id=pid.slice(5),O=ONEOFF[id];if(!O)return'';
    return head(O.n)+`<p class="m">${O.d}</p><p class="m">Одноразова сутичка: після перемоги сюди вже не повернешся.</p><div class="act">${btn('До бою','oneGo',id,{ok:()=>O.ok()&&!(s.oneoff||{})[id]&&!s.cb})}</div></div>`}
  const id=pid.slice(3),T=TERR[id];if(!T)return'';const o=terrS(id);
  const row=z=>{const why=terrWhy(id,z),hidden3=z===3&&!o.done&&(o.w1<3||o.w2<2),nm=hidden3?'Глибше':T.z[z-1];
    const cnt=z<3?`<span class="m"> · перемог тут: ${o['w'+z]}</span>`:'';
    const st=z===3&&o.done?'<span class="st">Завершено</span>':'';
    return`<div class="terr-row"><b>${z===3?'III':z===2?'II':'I'}. ${nm}</b>${cnt} ${st}<br><span class="m">${z===3?(hidden3?'Щось ховається в самій глибині.':o.done?'Тут уже порожньо. Нагороду отримано.':T.z3d+' Одноразова сутичка, без поспіху: приплив і час тут не важать.'):''}${why&&!(z===3&&o.done)?' '+why:''}</span>
      ${z===3&&o.done?'':`<div class="act">${btn('До бою','terrGo',id+':'+z,{ok:()=>!terrWhy(id,z)&&!s.cb})}</div>`}</div>`};
  return head(T.n)+`<p class="m">${T.d}</p>${row(1)}${row(2)}${row(3)}<p class="m">Території не обов’язкові. Популяція перших двох зон відновлюється з часом; поразка чи відступ не зараховуються.</p></div>`}
// Доступний список дій (клавіатура, читач екрана): ті самі картки, що й точки на сцені.
function terrList(sc){let h='';for(const id in TERR)if(TERR[id].sc===sc&&terrVisible(id))h+=`<div class="act">${btn(TERR[id].n,'bpop','tz:'+id)}</div>`;
  for(const id in ONEOFF){const O=ONEOFF[id];if(O.sc===sc&&O.ok()&&!(s.oneoff||{})[id])h+=`<div class="act">${btn(O.n,'bpop','tz:o:'+id)}</div>`}return h}
