const STANCE_STEPS=[0,4,7,10];
const HERO_STANCES={
  guard:{stat:'con',name:'Захист',open:()=>s.f.crab1||s.cb?.win==='crab1',rates:[2,3,4,5]},
  evade:{stat:'dex',name:'Ухилення',open:()=>s.f.drown1||s.f.siege1,rates:[4,3,2,2]}
};
function stanceRank(id){
  const stat=HERO_STANCES[id].stat;
  return STANCE_STEPS.filter((v,i)=>!i||s.h.a[stat]>=v&&(s.h.stances?.[id]||0)>=i).length-1;
}
function stanceYield(id,ap){
  const n=HERO_STANCES[id].rates[stanceRank(id)];
  return id==='guard'?ap*n:Math.floor(ap/n);
}
// Вправа стійки рахує лише події свого рівня. Лічильник фази (c.stancePhase) прив’язаний до стійки й рівня:
// після покращення посеред фази наступна вправа починається з нуля, а на початку кожної фази ворогів лічильник скидається.
function learnStance(c,id,amount,special){
  const rank=stanceRank(id),next=rank+1,def=HERO_STANCES[id];
  if(next>3||!def.open()||s.h.a[def.stat]<STANCE_STEPS[next])return;
  const counters=s.h.practice??={};
  const ph=c.stancePhase;
  if(!ph||ph.id!==id||ph.rank!==rank)c.stancePhase={id,rank,n:0};
  c.stancePhase.n++;
  if(rank===0)counters[id]=(counters[id]||0)+amount;
  const ready=rank===0?counters[id]>=(id==='guard'?20:3):rank===1?c.stancePhase.n>=(id==='guard'?3:2):!!special;
  if(ready){(s.h.stances??={})[id]=next;say('Опановано покращення стійки «'+def.name+'».','lvl')}
}
// Особливий прийом для вправ рівня 10: підготовлений (подвійний) удар, ривок або зона Панцирника.
const stanceSpecial=(u,k)=>!!u?.wind||['charge','shellSweep','hook'].includes(k);
function dodgeHit(c,special){
  if(!c.dodges)return false;
  // Майстерний бонус залежить від рівня на момент прийняття стійки, а не від покращення посеред фази.
  c.dodges--;if(c.dodgeRank===3&&!c.dodgeAP)c.dodgeAP=1;
  learnStance(c,'evade',1,special);cbLog('Ти ухиляєшся від удару.');return true;
}
function stanceEnd(c,id){
  if(!HERO_STANCES[id].open()||c.ap<=0)return;
  const n=stanceYield(id,c.ap);
  if(!n)return;
  if(id==='guard')c.guard=n;else{c.dodges=n;c.dodgeRank=stanceRank('evade')}
  const left=id==='guard'?0:c.ap-n*HERO_STANCES[id].rates[stanceRank(id)];
  cbLog(HERO_STANCES[id].name+(id==='guard'?': запас щита ':': кількість ухилень ')+n+(left?', невикористані ОД: '+left:'')+'.');
  c.ap=0;c.stancePhase=null;endTurn();dirty=1;
}

const FOUR_TRIALS={
  str:{name:'Фізичний вплив',site:()=>localCurrent()==='deck',start:'Оглянути завал із дощок',finish:'Підперти балки й розчистити прохід',result:'Балки тримаються. Тепер можна пройти навпростець до відкритого люка.'},
  dex:{name:'Координація',site:()=>atShore()&&s.f.tideSeen,start:'Знайти опору на уступі',finish:'Пройти вузьким уступом і повернутися',result:'Ти запам’ятав зачепи. До припливних калюж можна спуститися з уступу.'},
  con:{name:'Загартованість',site:()=>s.tab==='home'&&s.f.horpyna,start:'Допомогти Горпині скласти вантаж',finish:'Перенести зв’язку до хатини',result:'Ти знайшов, як зручно перехоплювати важку зв’язку.'},
  per:{name:'Спостережливість',site:()=>atShore()&&s.f.tideSeen,start:'Придивитися до слідів біля калюж',finish:'Зіставити сліди на мокрих каменях',result:'Тепер ти відрізняєш свіжі сліди від тих, що лишилися з минулою водою.'},
  int:{name:'Винахідливість',site:()=>atWorkshop()&&s.floors.work,start:'Розібрати затискач на верстаку',finish:'Підігнати клин і перевірити затискач',result:'Клин утримує пружину. Тепер ти можеш звільняти заклинені деталі.'}
};
const trainedThreshold=(stat,threshold)=>s.h.a[stat]>=threshold&&s.h.trials?.[threshold===4?stat:stat+threshold]===2;
const trainedFour=k=>trainedThreshold(k,4);
// Підперті балки на палубі лишаються на місці незалежно від поточної Сили.
const strPassage=()=>s.h.trials?.str===2;
function trialButtons(){
  if(!s.nv.grow||!localCanAct())return '';
  let html='';
  for(const [k,t] of Object.entries(FOUR_TRIALS)){
    if(s.h.a[k]<4||!t.site()||trainedFour(k))continue;
    html+=btn(s.h.trials?.[k]?t.finish:t.start,'trial',k);
  }
  if(s.h.a.str>=7&&localCurrent()==='deck'&&!trainedThreshold('str',7))html+=btn(s.h.trials?.str7?'Разом зрушити поперечини':'Оглянути важкі поперечини біля борту','trial','str7');
  // Зміни у світі (підперті балки, позначена стежка) постійні й після перерозподілу; особисті навички — лише за чинного порога.
  if(strPassage()&&atShore()&&s.f.deckSeen&&martinHoldReady())html+=btn('Пройти розчищеним проходом до трюму','fieldTravel','hold');
  if((fieldWork().ledge&&s.h.ft.climber||fieldWork().bypass)&&atShore()&&localEntries().includes('shoreNiche'))html+=btn('Зійти бічною стежкою до ніші','zoneEnter','shoreNiche');
  if(fieldWork().errand&&!fieldWork().carry&&s.tab==='home'&&!trainedFour('con')&&s.r.wood>=1)html+=btn('Віднести одну оберемку плавника','fieldAction','bundle');
  if(trainedFour('dex')&&atShore()&&tideLow())html+=btn('Спуститися з уступу до калюж','pool');
  for(const [id,a] of Object.entries(FIELD_ACTIONS))if(a.ready())html+=btn(a.label,'fieldAction',id);
  return html?'<section class="act">'+html+'</section>':'';
}
function doTrial(k){
  if(k==='str7'){
    if(!localCanAct()||!s.nv.grow||s.h.a.str<7||localCurrent()!=='deck'||trainedThreshold('str',7))return;
    const t=s.h.trials??={};t.str7=(t.str7||0)+1;
    say(t.str7===2?'Поперечини вкладені поруч: важка конструкція більше не затуляє бічну нішу.':'З верхньої балки можна зняти навантаження, підперши нижню.','world');
    dirty=1;save();return;
  }
  if(!Object.hasOwn(FOUR_TRIALS,k)||!s.nv.grow||!localCanAct()||s.h.a[k]<4||!FOUR_TRIALS[k].site()||trainedFour(k))return;
  const trials=s.h.trials??={};trials[k]=(trials[k]||0)+1;
  say(trials[k]===2?FOUR_TRIALS[k].result:FOUR_TRIALS[k].start+'.','world');
  dirty=1;save();
}
function trialQuests(){
  return Object.entries(FOUR_TRIALS).map(([key,t])=>({
    id:'personal.threshold.'+key,cat:'personal',t:()=>t.name,d:()=>t.start+'.',
    final:()=>s.h.trials?.[key]===2,parts:[{id:'practice',t:()=>t.name,
      obj:[{id:'q.threshold.'+key,t:()=>s.h.trials?.[key]?t.finish:t.start,
        vis:()=>s.nv.grow&&s.h.a[key]>=4&&t.site(),done:()=>s.h.trials?.[key]===2,need:'opt'}]}]
  }));
}
function shoveSquare(c,u){
  if(!validTarget(u)||isObj(u)||EN[u.t].boss||EN[u.t].exact||EN[u.t].hp>20||dist(c.hx,c.hy,u.x,u.y)!==1)return null;
  const x=u.x+sgn(u.x-c.hx),y=u.y+sgn(u.y-c.hy);
  return canStand(c,x,y,EN[u.t].swim?'swim':'walk')&&!unitAt(c,x,y)?[x,y]:null;
}
function canVault(c,x,y){
  if(gripU(c)||dist(c.hx,c.hy,x,y)!==2)return false;
  const mx=(x+c.hx)/2,my=(y+c.hy)/2;
  return Number.isInteger(mx)&&Number.isInteger(my)&&tileAt(c.a,mx,my)==='+'&&!unitAt(c,mx,my);
}

function practiceLesson(id){
  if(!Object.hasOwn(HERO_STANCES,id)||!zinoviiCardContext()||!localCanAct()||s.dlg.length||!HERO_STANCES[id].open())return;
  const ap=maxAP(),n=stanceYield(id,ap);
  if(!n)return;
  const c={log:[],stancePhase:null,dodges:id==='evade'?n:0,dodgeRank:stanceRank(id)};
  let absorbed=0,responses=0;
  // Три навчальні удари за одну фазу. Останній — сильний прийом.
  for(const damage of (stanceRank(id)===2?[4,2,2]:[2,2,4])){
    if(id==='guard'){
      const used=Math.min(n-absorbed,damage);
      if(!used)break;
      absorbed+=used;learnStance(c,id,used,damage===4&&used===damage);
    }else if(c.dodges){c.dodges--;responses++;learnStance(c,id,1,damage===4)}
  }
  dlg({k:'story',title:'Навчання із Зиновієм',body:id==='guard'?
    `<p>Зиновій показує серію з двох коротких ударів і потужного завершального замаху. За ${ap} ОД твій щит поглинув ${absorbed} шкоди.</p>`:
    `<p>Зиновій проводить серію навчальних випадів. За ${ap} ОД тобі вдалося ухилитися ${responses} разів.</p>`});
  save();dirty=1;
}
function stanceQuests(){
  return Object.entries(HERO_STANCES).map(([id,def])=>({
    id:'personal.stance.'+id,cat:'personal',t:()=>def.name,d:()=>'Практикуй стійку в бою або із Зиновієм.',
    final:()=>s.h.stances?.[id]===3,
    parts:[{id:'practice',t:()=>def.name,obj:STANCE_STEPS.slice(1).map((threshold,index)=>({
      id:'q.stance.'+id+threshold,t:()=>id==='guard'?['Поглинути щитом 20 шкоди ('+Math.min(20,s.h.practice?.guard||0)+'/20).','Прикритися від трьох ударів за фазу ворога.','Прийняти потужний удар без втрати здоров’я.'][index]:
      ['Ухилитися від трьох атак ('+Math.min(3,s.h.practice?.evade||0)+'/3).','Ухилитися двічі за фазу ворога.','Ухилитися від особливого прийому.'][index],
      vis:()=>def.open()&&s.h.a[def.stat]>=threshold&&(s.h.stances?.[id]||0)>=index,
      done:()=>(s.h.stances?.[id]||0)>index,need:'opt'
    }))}]
  }));
}

const fieldWork=()=>s.h.fieldWork||{};
const fieldBench=()=>atWorkshop()&&!!s.floors.work;
const FIELD_ACTIONS={
  lid:{label:'Підважити кришку ящика',ready:()=>fieldBench()&&s.h.ft.lever&&!fieldWork().lid,
    text:'Під кришкою лежить затиснута пружина з латунним штифтом.'},
  pin:{label:'Вийняти крихкий штифт',ready:()=>fieldBench()&&s.h.ft.precise&&!fieldWork().pin,
    text:'Штифт цілий. Ним можна закріпити допоміжний блок.'},
  wedge:{label:'Витесати клин із плавника',ready:()=>fieldBench()&&s.h.ft.improvise&&!fieldWork().wedge&&s.r.wood>=1,
    run:()=>pay({wood:1}),text:'Клин підігнано до паза. Він утримає блок під час ремонту.'},
  release:{label:'Звільнити деталь затискачем',ready:()=>fieldBench()&&trainedFour('int')&&!fieldWork().release,
    text:'Затискач утримує пружину. Ти вивільняєш допоміжний шків.'},
  repair:{label:'Зібрати допоміжний блок',ready:()=>fieldBench()&&s.h.ft.mechanic&&s.portableWinch?.discussed&&!fieldWork().repair&&(fieldWork().pin||fieldWork().release||fieldWork().wedge||fieldWork().lid),
    text:'Блок знову вільно обертається. Тепер ним можна пересувати важкі дошки.'},
  beam:{label:'Підважити важкі дошки',ready:()=>localCurrent()==='deck'&&(trainedThreshold('str',7)||trainedFour('str')&&trainedFour('int')||s.h.ft.mechanic&&fieldWork().repair)&&!fieldWork().beam,
    text:'Під дошками відкрилася бічна ніша. Підняті балки стали опорою для проходу.'},
  ledge:{label:'Піднятися до кам’яного карниза',ready:()=>atShore()&&s.h.ft.climber&&s.f.tideSeen&&!fieldWork().ledge,
    text:'За карнизом є суха площадка. Звідси видно, як вода обтікає камені.'},
  tracks:{label:'Простежити, де закінчуються свіжі сліди',ready:()=>atShore()&&tideLow()&&trainedFour('per')&&!fieldWork().tracks,
    text:'За грядою каменів лишилися відбитки лапок. Від краю калюжі вони ведуть на сухий пісок.'},
  bypass:{label:'Обійти слизьку ділянку за слідами',ready:()=>atShore()&&trainedFour('dex')&&trainedFour('per')&&fieldWork().tracks&&!fieldWork().bypass,
    text:'Ти позначаєш сухий спуск. Стежкою можна користуватися й після припливу.'},
  errand:{label:'Запитати Горпину про роботу у дворі',ready:()=>s.tab==='home'&&!!s.f.horpyna&&s.h.ft.diplomat&&!fieldWork().errand,
    text:'Горпина просить віднести до хатини в’язку плавника. Можна принести її частинами.'},
  carry:{label:'Перенести в’язку до хатини',ready:()=>s.tab==='home'&&s.f.horpyna&&!fieldWork().carry&&(trainedFour('con')||fieldWork().errand&&s.r.wood>=2-(fieldWork().bundles||0)),
    // Без опанованої витривалості — дві оберемки; уже віднесені частини зараховуються.
    run:()=>{if(!trainedFour('con'))pay({wood:2-(s.h.fieldWork?.bundles||0)})},text:'Біля порога лежить сухе паливо. Горпина дякує за допомогу.'}
};
function fieldAction(id){
  if(id==='bundle'&&s.nv.grow&&localCanAct()&&s.tab==='home'&&fieldWork().errand&&!fieldWork().carry&&s.r.wood>=1){
    pay({wood:1});const f=s.h.fieldWork;f.bundles=(f.bundles||0)+1;if(f.bundles>=2)f.carry=1;
    say(f.carry?'Паливо перенесено. Горпина дякує за допомогу.':'Першу оберемку складено біля порога.','world');dirty=1;save();return;
  }
  if(!Object.hasOwn(FIELD_ACTIONS,id)||!s.nv.grow||!localCanAct())return;
  const a=FIELD_ACTIONS[id];if(!a.ready())return;
  a.run?.();(s.h.fieldWork??={})[id]=1;say(a.text,'world');dirty=1;save();
}

function talentKnown(f){
  switch(f.id){
    case 'lever':case 'precise':case 'improvise':return !!s.floors.work;
    case 'mechanic':return !!s.portableWinch?.discussed;
    case 'climber':return !!s.f.tideSeen;
    case 'diplomat':return !!s.f.horpyna;
    default:return true;
  }
}

function movableCover(c){
  return c.u.filter(u=>u.hp>0&&!u.hid&&u.t==='barrel'&&dist(c.hx,c.hy,u.x,u.y)===1);
}
function coverDestination(c,u,x,y){
  if(!u||!canStand(c,x,y,'walk')||dist(x,y,u.x,u.y)!==1||unitAt(c,x,y)||c.hx===x&&c.hy===y)return false;
  // Кожна ділянка, до якої можна було дістатись до перенесення,
  // має лишитися досяжною. Саму нову клітинку бочки не порівнюємо.
  const before=costMap(c,c.hx,c.hy,'walk'),ox=u.x,oy=u.y;
  let after;
  try{u.x=x;u.y=y;after=costMap(c,c.hx,c.hy,'walk')}finally{u.x=ox;u.y=oy}
  return before.every((row,yy)=>row.every((d,xx)=>!Number.isFinite(d)||xx===x&&yy===y||Number.isFinite(after[yy][xx])));
}
