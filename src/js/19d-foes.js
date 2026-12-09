/* ============ P4.8.5: ПРОТИВНИКИ ЕТАПУ I — профілі видів, еліти, мораль (#219, рішення 7529146142) ============
   Дані виду (EN) лишаються спільними для всієї гри. Профіль FOE додає новій моделі ходу: власні ОД, стелю руху,
   точність, максимум фокусу, опір контролю, інтелект, мораль, ліміт атак і видові дії. Ворог із профілем (u.ai)
   ходить планувальником з 20b-foe-ai.js; інші види (II+), боси, ролі облоги, союзники й навчальні цілі — чинним кодом.
   Перший сюжетний краб (crab1) і вправи Зиновія — чинна спрощена модель (без u.ai). Робочі числа — до P4.8.10. */

// Нові різновиди етапу I. Числа базові: HP ще множиться на DIFF_HP×mult, шкода — на DIFF_DMG×mult, як для всіх.
// p — короткий цикл для швидкого бою й бестіарію; у тактичному бою їх замінює профіль.
Object.assign(EN,{
  crabArm:{n:'Панцирний краб',ch:'к',hp:18,arm:2,eva:0,mv:2,xp:16,fam:'crab',d:'Важкий і повільний краб у товстому панцирі. Перед подвійним затиском розводить клешні — після нього на мить розкривається.',
    p:[['hit',4,'Клешня'],['hit',7,'Подвійний затиск']],loot(){giveI('cshell')}},
  crabLong:{n:'Довгоклешневий краб',ch:'к',hp:15,arm:0,eva:5,mv:2,xp:14,fam:'crab',d:'Тонкий краб із довгими клешнями. Дістає за дві клітинки й любить ухопити за ногу.',
    p:[['hit',3,'Довга клешня'],['hit',4,'Захоплення']],loot(){giveI('cshell')}},
  gullDive:{n:'Чайка-пікірувальниця',ch:'ч',hp:10,arm:0,eva:25,mv:4,fly:1,xp:9,fam:'gull',d:'Темніша й важча за звичайних чайок. Заздалегідь обирає місце й пікірує туди каменем.',
    p:[['hit',3,'Дзьоб'],['hit',7,'Пікірування']],loot(){giveI('feather')}},
  ratSwift:{n:'Спритний пацюк',ch:'р',hp:8,arm:0,eva:30,mv:5,xp:6,fam:'rat',pack:1,d:'Худий і швидкий. Одним ривком перетинає пів сховища.',
    p:[['hit',2,'Укус'],['hit',2,'Укус']]},
  ratBig:{n:'Великий пацюк',ch:'Р',hp:18,arm:1,eva:5,mv:3,xp:14,fam:'rat',pack:1,d:'Старий сірий пацюк завбільшки з кота. Зграя тримається біля нього.',
    p:[['hit',5,'Сильний укус']],loot(){add('prov',1)}},
  drownedNet:{n:'Обплутаний утопленик',ch:'у',hp:32,arm:1,eva:0,mv:2,xp:26,mist:1,fam:'drowned',d:'Утопленик у рештках рибальських сітей. Кидає їх на живих і тягне до води.',
    p:[['hit',6,'Мокрі руки'],['hit',6,'Кидок сітки']],loot(){if(Math.random()<.25)giveI('net')}},
});

/* Профілі. acts: k — вид дії для виконавця; cost — ОД; dmg — базова шкода; rng — дальність; cd — перезарядка у власних ходах;
   tele — 'zone' (обрана клітинка не переноситься) чи 'power' (потужна атака, оголошена заздалегідь); atk — чи рахується атакою. */
const FOE={
  crab:{ap:4,acc:85,mob:2,focus:10,ctl:'normal',int:1,mor:75,atk:2,roles:['захисник'],
    a:{k:'hit',n:'Клешня',cost:2,dmg:3},sp:{shell:{k:'shell',n:'Ховається в панцир',cost:2,cd:2,atk:0}}},
  crabArm:{ap:4,acc:85,mob:2,focus:10,ctl:'heavy',int:1,mor:80,atk:1,roles:['захисник'],
    a:{k:'hit',n:'Клешня',cost:3,dmg:4},sp:{clamp:{k:'clamp',n:'Подвійний затиск',cost:3,dmg:7,cd:3,tele:'power'}}},
  crabLong:{ap:4,acc:85,mob:2,focus:15,ctl:'normal',int:1,mor:72,atk:2,roles:['контролер'],
    a:{k:'hit',n:'Довга клешня',cost:2,dmg:3,rng:2},sp:{grab:{k:'grab',n:'Захоплення',cost:3,dmg:4,cd:3}}},
  gull:{ap:6,acc:80,mob:4,focus:15,ctl:'light',int:2,mor:72,atk:1,roles:['рухливий'],hitRun:1,
    a:{k:'hit',n:'Наліт',cost:2,dmg:3}},
  gullDive:{ap:6,acc:80,mob:4,focus:15,ctl:'light',int:2,mor:76,atk:1,roles:['агресор'],hitRun:1,
    a:{k:'hit',n:'Дзьоб',cost:2,dmg:3},sp:{dive:{k:'dive',n:'Пікірування',cost:4,dmg:7,cd:3,tele:'zone'}}},
  rat:{ap:5,acc:85,mob:4,focus:15,ctl:'light',int:2,mor:72,atk:2,roles:['агресор'],pack:2,
    a:{k:'hit',n:'Укус',cost:2,dmg:3}},
  ratSwift:{ap:6,acc:85,mob:5,focus:15,ctl:'light',int:2,mor:70,atk:2,roles:['мисливець'],pack:2,
    a:{k:'hit',n:'Укус',cost:2,dmg:2},sp:{dash:{k:'dash',n:'Ривок',cost:2,cd:2,atk:0,steps:3}}},
  ratBig:{ap:4,acc:85,mob:3,focus:15,ctl:'normal',int:2,mor:85,atk:1,roles:['ватажок','підтримка'],pack:2,leader:1,
    a:{k:'hit',n:'Укус',cost:3,dmg:4},sp:{maul:{k:'maul',n:'Сильний укус',cost:3,dmg:5,cd:2},rally:{k:'rally',n:'Скликає зграю',cost:1,cd:2,atk:0}}},
  drowned:{ap:4,acc:85,mob:2,focus:20,ctl:'heavy',int:1,mor:null,atk:1,roles:['агресор','контролер'],
    a:{k:'hit',n:'Мокрі руки',cost:3,dmg:8},sp:{wrap:{k:'wrap',n:'Тягне на дно',cost:3,dmg:7,cd:3},throat:{k:'throat',n:'Хапає за горло',cost:4,dmg:10,cd:3,tele:'power'}}},
  drownedNet:{ap:4,acc:85,mob:2,focus:20,ctl:'normal',int:1,mor:null,atk:1,roles:['контролер'],
    a:{k:'hit',n:'Мокрі руки',cost:3,dmg:6},sp:{net:{k:'net',n:'Кидок сітки',cost:3,rng:3,cd:3,dmg:0}}},
};
/* Адаптер (u.ai===2): звичайні види поза каталогом I (і види каталогу в боях II+) — профіль із чинних даних.
   ОД = рух (стеля mv) + 3 на одну дію з чинного циклу; дія виконується чинним кодом (поведінка та сама), а нова модель
   додає видимі ОД, мораль і втечу/здачу, категорії опору, резерв фокусу розумних (інтелект ≥ 3). */
const FOE_AUTO={};
const foeFearT=t=>{const T=EN[t];return!!(T.boss||T.mist||FAM_FOG.includes(t)||/drown|ghost|wraith|sentinel|spirit|fog|mla/i.test(t))};
const FAM_FOG=['drowned','icedrowned','mistling','wraith'];
// Інтелект людей адаптера: 3 — резерв фокусу; 4 — стрілець тримає дистанцію й укриття, рукопашник бере в кліщі;
// 5 — ще й координація: у ближній не вступає першим, доки союзник не дістане героя.
const FOE_INT={brute:3,scout:4,harpooner:4,smuggler:4,medic:5};
function foeAuto(t){if(FOE_AUTO[t])return FOE_AUTO[t];const T=EN[t],hum=typeof HUMAN!=='undefined'&&!!HUMAN[t];
  const hit=(T.p||[]).find(p=>p[1]>0),fear=foeFearT(t);
  return FOE_AUTO[t]={ap:(T.mv||0)+3,acc:85,mob:T.mv||0,focus:hum?25:fear?20:15,ctl:HEAVY.includes(t)||T.heavy?'heavy':'normal',int:hum?(FOE_INT[t]||3):fear?1:2,
    mor:fear?null:hum?75:72,atk:1,roles:[hum?'людина':'звір'],a:{k:'hit',n:hit?hit[2]:'Удар',cost:3,dmg:hit?hit[1]:0},auto:1}}
const foeP=u=>!u||!u.ai?null:u.ai===1?FOE[u.t]:foeAuto(u.t);
const foeProf=foeP;
// Еліти етапу I: одна властивість, видима назва, ознака на спрайті й окрема піктограма. Старий випадковий ELITE на I вимкнено.
const TRAIT={
  hard:{n:'Загартований',d:'більше здоров’я; важче зрушити чи звалити'},
  swift:{n:'Спритний',d:'частіше ухиляється й ходить далі'},
  fury:{n:'Лютий',d:'лізе в ближній бій, б’є сильніше й не тікає'},
  vet:{n:'Досвідчений',d:'має більше очок дії й фокусу'},
  leader:{n:'Ватажок',d:'підбадьорює своїх; якщо впаде — зграя здригнеться'},
  wary:{n:'Обережний',d:'тримає дистанцію й прикривається'},
};
const CTL_STEP=['light','normal','heavy','super'];
// Надважка категорія — лише з профілю (жоден вид I її не має); «загартований» обважнює на крок, але не до надважкої.
const foeCtl=u=>{const P=foeProf(u);if(!P)return heavyU(u)?'heavy':'normal';if(P.ctl==='super')return'super';const i=CTL_STEP.indexOf(P.ctl)+(u.trait==='hard'?1:0);return CTL_STEP[Math.min(2,i)]};
const foeAP=u=>{const P=foeProf(u);return P?P.ap+(u.trait==='vet'?1:0):0};
const foeMob=u=>{const P=foeProf(u);return P?P.mob+(u.trait==='swift'?1:0):EN[u.t].mv};
const foeEvaAdd=u=>(u.trait==='swift'?15:0)-(u.evaDn?15:0);
const foeLeader=u=>!!u&&(u.trait==='leader'||!!foeProf(u)?.leader);
const foeName=u=>(u.trait?TRAIT[u.trait].n+' '+EN[u.t].n.charAt(0).toLowerCase()+EN[u.t].n.slice(1):EN[u.t].n);

/* ---- мораль: внутрішнє число 0–100; гравцеві — лише піктограма стану й слова ---- */
const MOR={up:85,ok:70,unsure:40,fear:20};
const MOR_N={up:'Піднесення',ok:'Впевненість',unsure:'Невпевненість',fear:'Страх',panic:'Паніка',none:'Безстрашний'};
const MOR_D={up:'Рветься в бій і не думає відступати.',ok:'Б’ється звично.',unsure:'Вагається: тримається своїх і не лізе сам.',
  fear:'Наляканий: не наближається й шукає, куди втекти.',panic:'У паніці: тікає з поля бою.',none:'Не знає страху: мораль на нього не діє.'};
const foeFearless=u=>!foeProf(u)||foeProf(u).mor==null;
function morState(u){if(foeFearless(u))return'none';const m=u.mor??70;return m>=MOR.up?'up':m>=MOR.ok?'ok':m>=MOR.unsure?'unsure':m>=MOR.fear?'fear':'panic'}
const MOR_SAY={up:'сповнюється завзяття',ok:'оговтується',unsure:'вагається',fear:'лякається',panic:'панікує'};
// Зміна моралі з причиною; повідомлення — лише коли змінився стан, без чисел. Безстрашні не отримують ні штрафів, ні бонусів.
function morAdd(u,d,why){if(!u||!u.ai||u.hp<=0||foeFearless(u))return;const s0=morState(u);
  const floor=u.trait==='fury'?MOR.unsure:0;u.mor=clamp(Math.round((u.mor??70)+d),floor,100);const s1=morState(u);
  if(s1!==s0&&s.cb){cbLog(`${E(foeName(u))} ${MOR_SAY[s1]}${why?` — ${why}`:''}.`);u.intDirty=1}}
const foeSide=(c,u)=>c.u.filter(v=>v!==u&&v.hp>0&&v.ai&&!v.gone);
