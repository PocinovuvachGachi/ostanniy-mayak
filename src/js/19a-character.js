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
  // Щит з одноручною зброєю додає своє поглинання за кожне ОД; без щита формула P4.8.3 незмінна.
  return id==='guard'?ap*(n+shieldGuard()):Math.floor(ap/n);
}
// Вправа стійки рахує лише події свого рівня. Лічильник фази (c.stancePhase) прив’язаний до стійки й рівня:
// після покращення посеред фази наступна вправа починається з нуля, а на початку кожної фази ворогів лічильник скидається.
function learnStance(c,id,amount,special){
  if(c.drill)return; // навчальна сутичка не тренує стійки: інакше її можна було б фармити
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
// Особливий прийом для вправ рівня 10 (погоджено, коментар 7459602843): підготовлений сильний удар, ривок, гарпун.
// Зона Панцирника зараховується лише захисту: від неї не ухиляються.
const stanceSpecial=(u,k)=>!!u?.wind||['charge','shellSweep','hook'].includes(k);
function dodgeHit(c,special){
  if(!c.dodges)return false;
  // Майстерний бонус залежить від рівня на момент прийняття стійки, а не від покращення посеред фази.
  c.dodges--;if(c.dodgeRank===3&&!c.dodgeAP)c.dodgeAP=1;
  learnStance(c,'evade',1,special);cbLog('Ти ухиляєшся від удару.');if(typeof artiDodged==='function')artiDodged(c);return true;
}
function stanceEnd(c,id){
  if(!HERO_STANCES[id].open()||c.ap<=0)return;
  const n=stanceYield(id,c.ap);
  if(!n)return;
  if(id==='guard'){c.guard=c.guard0=n;c.guardSh=c.ap*shieldGuard()}else{c.dodges=n;c.dodgeRank=stanceRank('evade')}
  const left=id==='guard'?0:c.ap-n*HERO_STANCES[id].rates[stanceRank(id)];
  cbLog(HERO_STANCES[id].name+(id==='guard'?': запас щита ':': кількість ухилень ')+n+(left?', невикористані ОД: '+left:'')+'.');
  c.ap=0;c.stancePhase=null;endTurn();dirty=1;
}

const FOUR_TRIALS={
  str:{name:'Фізичний вплив',site:()=>localCurrent()==='deck',start:'Оглянути завал із дощок',finish:'Підперти балки й розчистити прохід',result:'Балки тримаються. Тепер можна пройти навпростець до відкритого люка.'},
  dex:{name:'Координація',site:()=>atShore()&&s.f.tideSeen,start:'Знайти опору на уступі',finish:'Пройти вузьким уступом і повернутися',result:'Ти запам’ятав зачепи. Тепер кам’яний уступ над калюжами тобі під силу.'},
  con:{name:'Загартованість',site:()=>s.tab==='home'&&s.f.horpyna,start:'Допомогти Горпині скласти вантаж',finish:'Перенести зв’язку до хатини',result:'Ти знайшов, як зручно перехоплювати важку зв’язку.'},
  per:{name:'Спостережливість',site:()=>atShore()&&s.f.tideSeen,start:'Придивитися до слідів біля калюж',finish:'Зіставити сліди на мокрих каменях',result:'Тепер ти відрізняєш свіжі сліди від тих, що лишилися з минулою водою.'},
  int:{name:'Винахідливість',site:()=>atWorkshop()&&s.floors.work,start:'Розібрати затискач на верстаку',finish:'Підігнати клин і перевірити затискач',result:'Клин утримує пружину. Тепер ти можеш звільняти заклинені деталі.'}
};
// Поріг 7: друга вправа на тій самій або суміжній ділянці; починається після опанування порога 4.
const SEVEN_TRIALS={
  str:{name:'Руйнівна сила',site:()=>localCurrent()==='deck',start:'Оглянути важкі поперечини біля борту',finish:'Разом зрушити поперечини',
    result:'Поперечини вкладені поруч. Тепер ти знаєш, як розбирати важкі завали руками.',step:'З верхньої балки можна зняти навантаження, підперши нижню.'},
  dex:{name:'Акробатика',site:()=>localCurrent()==='ledge',start:'Перестрибнути розколину на уступі',finish:'Пройти уступом до верхніх скель і назад',
    result:'Ти перелітаєш розколини, не дивлячись під ноги. Верхні скелі тепер тобі під силу.',step:'Ти знаходиш місце для розбігу над розколиною.'},
  con:{name:'Фізична стійкість',site:()=>atShore()&&tideKnown()&&!tideLow(),start:'Встояти в прибої біля каміння',finish:'Витягти колоду з прибою',
    result:'Хвиля б’є в груди, а ти стоїш. Тепер прибій тобі не страшний.',step:'Перша хвиля збиває з ніг, друга вже ні.'},
  per:{name:'Передбачення',site:()=>atShore()&&tideLow(),start:'Простежити, звідки приходять сліди',finish:'Відновити, хто й коли тут проходив',
    result:'Сліди складаються в послідовність. Ти помічаєш, де хтось причаївся, ще до того, як він рушить.',step:'Сліди перетинаються, і ти розбираєш, які з них новіші.'},
  int:{name:'Імпровізація',site:()=>atWorkshop()&&!!s.floors.work,start:'Знайти несправність у старому механізмі',finish:'Полагодити механізм тим, що є під рукою',
    result:'Механізм знову працює, хоч деталі й чужі. Тепер ти бачиш, чим можна замінити бракуюче.',step:'Ти простукуєш вузли й знаходиш, де заїдає.'}
};
const sevenReady=k=>s.h.a[k]>=7&&s.h.trials?.[k]===2&&!trainedThreshold(k,7)&&SEVEN_TRIALS[k].site();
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
  for(const [k,t] of Object.entries(SEVEN_TRIALS))if(sevenReady(k))html+=btn(s.h.trials?.[k+'7']?t.finish:t.start,'trial',k+'7');
  // Зміни у світі (підперті балки, позначена стежка) постійні й після перерозподілу; особисті навички — лише за чинного порога.
  if(strPassage()&&atShore()&&s.f.deckSeen&&martinHoldReady())html+=btn('Пройти розчищеним проходом до трюму','fieldTravel','hold');
  html+=fwButtons();
  return html?'<section class="act">'+html+'</section>':'';
}
function doTrial(k){
  if(/^[a-z]+7$/.test(k)){
    const st=k.slice(0,-1),t=SEVEN_TRIALS[st];
    if(!t||!localCanAct()||!s.nv.grow||!sevenReady(st))return;
    const trials=s.h.trials??={};trials[k]=(trials[k]||0)+1;
    say(trials[k]===2?t.result:t.step,'world');
    dirty=1;save();return;
  }
  if(!Object.hasOwn(FOUR_TRIALS,k)||!s.nv.grow||!localCanAct()||s.h.a[k]<4||!FOUR_TRIALS[k].site()||trainedFour(k))return;
  const trials=s.h.trials??={};trials[k]=(trials[k]||0)+1;
  say(trials[k]===2?FOUR_TRIALS[k].result:FOUR_TRIALS[k].start+'.','world');
  dirty=1;save();
}
function trialQuests(){
  return [...Object.entries(FOUR_TRIALS).map(([key,t])=>({
    id:'personal.threshold.'+key,cat:'personal',t:()=>t.name,d:()=>t.start+'.',
    final:()=>s.h.trials?.[key]===2,parts:[{id:'practice',t:()=>t.name,
      obj:[{id:'q.threshold.'+key,t:()=>s.h.trials?.[key]?t.finish:t.start,
        vis:()=>s.nv.grow&&s.h.a[key]>=4&&t.site(),done:()=>s.h.trials?.[key]===2,need:'opt'}]}]
  })),...Object.entries(SEVEN_TRIALS).map(([key,t])=>({
    id:'personal.threshold.'+key+'7',cat:'personal',t:()=>t.name,d:()=>t.start+'.',
    final:()=>s.h.trials?.[key+'7']===2,parts:[{id:'practice',t:()=>t.name,
      obj:[{id:'q.threshold.'+key+'7',t:()=>s.h.trials?.[key+'7']?t.finish:t.start,
        vis:()=>s.nv.grow&&s.h.a[key]>=7&&s.h.trials?.[key]===2&&(t.site()||!!s.h.trials?.[key+'7']),done:()=>s.h.trials?.[key+'7']===2,need:'opt'}]}]
  }))];
}
function shoveSquare(c,u){
  if(!validTarget(u)||isObj(u)||EN[u.t].boss||EN[u.t].exact||EN[u.t].hp>20||dist(c.hx,c.hy,u.x,u.y)!==1)return null;
  const x=u.x+sgn(u.x-c.hx),y=u.y+sgn(u.y-c.hy);
  return canStand(c,x,y,EN[u.t].swim?'swim':'walk')&&!unitAt(c,x,y)?[x,y]:null;
}
function canVault(c,x,y){
  if(!inBounds(c,x,y)||gripU(c)||dist(c.hx,c.hy,x,y)!==2)return false;
  const mx=(x+c.hx)/2,my=(y+c.hy)/2;
  if(!Number.isInteger(mx)||!Number.isInteger(my))return false;
  const mid=unitAt(c,mx,my);
  return mid?!mid.hid&&arenaObjectDef(mid)?.height==='low':tileAt(c,mx,my)==='+';
}

// DEX7 акробатика: стрибок через сусіднє низьке укриття або видимого ворога на вільну клітинку за ним.
function canLeap(c,x,y){
  if(!inBounds(c,x,y)||gripU(c)||dist(c.hx,c.hy,x,y)!==2)return false;
  const mx=(x+c.hx)/2,my=(y+c.hy)/2;
  if(!Number.isInteger(mx)||!Number.isInteger(my))return false;
  const mid=unitAt(c,mx,my);
  return tileAt(c,mx,my)==='+'||!!mid&&mid.hp>0&&!mid.hid&&!EN[mid.t].ally&&!EN[mid.t].struct&&(!arenaObjectDef(mid)||arenaObjectDef(mid).height==='low');
}
// CON7 фізична стійкість: отрута пече на 1 замість 2.
const poisonTick=()=>trainedThreshold('con',7)?1:2;
// PER7 передбачення: на початку ходу героя засідки в межах 3 клітинок помічено заздалегідь.
function foresight(c){
  if(!trainedThreshold('per',7))return;
  for(const u of c.u)if(u.hp>0&&u.hid&&dist(u.x,u.y,c.hx,c.hy)<=3){u.hid=0;cbLog(`Ти помічаєш засідку: ${E(EN[u.t].n)}.`);fxP({t:'appear',x:u.x,y:u.y},140,u)}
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

function talentKnown(f){
  switch(f.id){
    case 'lever':case 'precise':return !!s.f.deckSeen;
    case 'improvise':return !!s.floors.work;
    case 'mechanic':return !!s.portableWinch?.discussed;
    case 'climber':return !!s.f.tideSeen;
    case 'diplomat':return !!s.f.horpyna;
    default:return true;
  }
}

function movableCover(c){
  return c.u.filter(u=>u.hp>0&&!u.hid&&(u.t==='barrel'||arenaObjectDef(u)?.movable)&&dist(c.hx,c.hy,u.x,u.y)===1);
}
function coverDestination(c,u,x,y){
  if(!u||!canStand(c,x,y,'walk')||dist(x,y,u.x,u.y)!==1||unitAt(c,x,y)||c.hx===x&&c.hy===y)return false;
  if((c.gen||arenaObjectDef(u))&&tileAt(c,x,y)!=='.')return false;
  // Кожна ділянка, до якої можна було дістатись до перенесення,
  // має лишитися досяжною. Саму нову клітинку бочки не порівнюємо.
  const before=costMap(c,c.hx,c.hy,'walk'),ox=u.x,oy=u.y;
  let after;
  try{u.x=x;u.y=y;after=costMap(c,c.hx,c.hy,'walk')}finally{u.x=ox;u.y=oy}
  return before.every((row,yy)=>row.every((d,xx)=>!Number.isFinite(d)||xx===x&&yy===y||Number.isFinite(after[yy][xx])));
}
