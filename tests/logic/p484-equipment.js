/* P4.8.4: якісна еволюція зброї, сімейна майстерність, щити, вага, рюкзак і пояс, вправи, модифікації, збереження. */
require('../harness.js')(`
let fails=0,raw='';
const A=(ok,message)=>{if(!ok){fails++;console.log('FAIL',message)}};
localStorage.setItem=(_,value)=>{raw=value};
localStorage.getItem=()=>raw;
const RND0=Math.random;
function base(){s=fresh();s.f.crab1=1;s.f.looked=1;s.tabs.hero=1;s.floors.work=1;s.dlg=[];NOGAP=1}
function arena(t='crab',hp=500,enc='rats'){
  s.dlg=[];startFight(enc,'test');const c=s.cb;
  c.map=['.........','.........','.........','.........','.........'];c.hx=1;c.hy=2;
  c.u=[mkUnit(t,2,2,1)];c.u[0].hp=c.u[0].max=hp;c.sel=0;setGrid(c);beltStart(c);return [c,c.u[0]];
}
const setA=(o)=>{for(const k in o)s.h.a[k]=o[k]};

/* 1. Формула шкоди D0+floor((X−1)·A0/2) і таблиця з аудиту (STR/DEX 2/4/7/10). */
base();
const T={oar:[4,6,9,12],knife:[3,4,6,7],harpoon:[6,8,11,14],sling:[4,6,9,12],club:[6,8,11,14],spear:[7,9,12,15],axe:[8,11,16,20]};
for(const id in T){giveI(id);[2,4,7,10].forEach((X,k)=>{setA({str:X,dex:X});A(weapDmg(id)===T[id][k],'шкода '+id+' при '+X+': '+weapDmg(id)+' ≠ '+T[id][k])})}
setA({str:2,dex:2,per:4});giveI('crossbow');giveI('pistol');
A(weapDmg('crossbow')===7+2&&weapDmg('pistol')===11+2,'механічна й вогнепальна: чинний бонус PER/2 збережено');
s.fu={work:2};A(weapDmg('club')===6,'майстерня ≥2 більше не дає +1 до всієї зброї');s.fu={};
s.wq.club=1;A(weapDmg('club')===7,'якість «удосконалена» дає +1');s.wq.oar=1;A(weapDmg('oar')===4,'господарська річ якості не має');

/* 2. Одна активна зброя, ціна зміни, кулаки, заборона атак неактивною. */
base();setA({str:3,dex:2});giveI('oar');giveI('sling');s.hand='weapon';
let [c,u]=arena();
A(handW()==='weapon'&&meleeW()==='oar'&&!rangedW(),'на старті в руках весло');
u.x=5;c.ap=9;const ap0=c.ap;act('c_shoot');A(c.ap===ap0,'постріл неактивною пращею не можна');
act('c_hand');A(c.ap===ap0-2&&rangedW()==='sling','зміна на пращу коштує 2 ОД');
u.x=2;const ap1=c.ap;act('c_atk');A(c.ap===ap1,'удар веслом, поки в руках праща, неможливий');
s.h.ft.qswap=1;act('c_hand');A(c.ap===ap1-1&&meleeW()==='oar','талант «Швидка зміна»: 1 ОД');delete s.h.ft.qswap;
giveI('knife');s.pack=['oar','sling','knife'];c.ap=3;act('c_sw','knife');A(meleeW()==='knife'&&c.ap===1,'зброя з рюкзака — та сама ціна 2 ОД за одну зміну');
c.ap=1;act('c_sw','oar');A(meleeW()==='knife','без 2 ОД зміни немає');
s.inv.rjacket=1;act('equip','rjacket');A(s.eq.armor!=='rjacket','у бою обладунок не міняють');s.belt=[];s.inv.bandage=1;act('beltAdd','bandage');A(!s.belt.includes('bandage'),'у бою пояс не поповнюють');
s.cb=null;act('hand');A(rangedW()==='sling','поза боєм зміна безкоштовна');act('equip','oar');A(meleeW()==='oar','«Взяти в руки» робить зброю активною');

/* 3. Щит: лише з одноручною, стійка додає guard за ОД, вага навіть за спиною; прикриття гасить перший прямий удар. */
base();setA({con:2});giveI('oar');giveI('club');giveI('wshield');s.pack=['oar','club'];act('equip','oar');act('equip','wshield');
A(s.eq.shield==='wshield'&&!shieldOn(),'з веслом (дві руки) щит за спиною');
const w0=carried();act('unequip','shield');A(carried()===w0-2,'щит важить навіть неактивний');act('equip','wshield');
A(stanceYield('guard',3)===6,'без щита стійка як у P4.8.3 (2 за ОД)');
act('equip','club');A(shieldOn()&&stanceYield('guard',3)===9,'малий щит з палицею: +1 за ОД');
giveI('cshield');act('equip','cshield');A(stanceYield('guard',3)===12,'панцирний: +2 за ОД');
s.sm=60;[c,u]=arena();A(abList().includes('s_bash')&&abList().includes('s_cover')&&!abList().includes('s_stun'),'прийоми щита за рівнем майстерності щита');
c.ap=5;act('c_ab','s_cover');A(c.cover===6&&c.cds.s_cover===3,'прикриття панцирним щитом — 6');
c.ap=5;act('c_ab','s_cover');A(c.ap===5,'прикриття не накопичується');
Math.random=()=>.0;s.h.hp=100;const hp0=s.h.hp;enemyAct(c,u);const lost=hp0-s.h.hp;Math.random=RND0;
A(c.cover===0&&lost===Math.max(0,foeDamage(c,u,EN.crab.p[0][1],false,true)-6),'прикриття гасить перший прямий удар');
A(c.smPend===1,'поглинання щитом рахується в майстерність щита');
c.ap=9;act('c_sw','oar');A(!abList().includes('s_bash')&&!shieldOn(),'з дворучною прийоми щита недоступні');

/* 4. Майстерність сімейства: перенесення, ліміти, дія, поклики, поразка, перемога. */
base();setA({str:6});giveI('oar');giveI('club');act('equip','oar');
[c,u]=arena('rat',500);Math.random=()=>.0;
for(let k=0;k<8;k++){c.ap=9;act('c_atk')}
A(c.wmPend.blunt===5,'не більше 5 XP з атак на одного ворога');
const v=mkUnit('rat',2,3,1);v.hp=v.max=500;c.u.push(v);c.sel=1;c.ap=9;act('c_atk');A(c.wmPend.blunt===6,'інший ворог дає ще');
const sm=mkUnit('rat',1,3,1);sm.sum=1;sm.hp=sm.max=500;c.u.push(sm);c.sel=2;c.ap=9;act('c_atk');A(c.wmPend.blunt===6,'покликані вороги не годують майстерність');
lose();A(!(s.wm.blunt>0),'поразка: XP бою не записується');
[c,u]=arena('rat',3);c.ap=9;act('c_atk');Math.random=RND0;
A(!s.cb&&s.wm.blunt===1+3+5,'перемога: 1 за удар, 3 за перемогу, 5 за новий вид: '+s.wm.blunt);
[c,u]=arena('rat',3);Math.random=()=>.0;c.ap=9;act('c_atk');Math.random=RND0;A(s.wm.blunt===9+1+3,'вид уже знайомий — без +5');
act('equip','club');A(wmLv('club')===wmLv('oar')&&wmLv('club')===0,'палиця бере майстерність весла');
s.wm.blunt=60;A(wmLv('club')===2&&weapAcc('club')===10,'рівень 2: +5 до влучності (палиця +5 своїх)');
s.wm.blunt=230;A(weapDmg('club')===5+Math.floor(5*2/2)+1,'рівень 4: +1 урону');
// нічия між сімействами — перше влучання, а не зброя в руках наприкінці
base();setA({str:4,dex:4});giveI('oar');giveI('knife');s.pack=['oar','knife'];act('equip','oar');
[c,u]=arena('rat',500);Math.random=()=>.0;c.ap=9;act('c_atk');c.ap=9;act('c_sw','knife');u.hp=1;c.ap=9;act('c_atk');Math.random=RND0;
A(s.wm.short===1&&s.wm.blunt===1+3+5,'за рівності перемога йде сімейству, що влучило першим: '+JSON.stringify(s.wm));

/* 5. Прийоми: набір за конструкцією, CD після зміни, серія з одним фокусом, важкі вороги, імунітет, кровотеча, пробоїна. */
base();setA({str:6,dex:6,per:6});giveI('oar');giveI('club');giveI('harpoon');giveI('spear');s.pack=['oar','club','harpoon','spear'];s.wm={blunt:380,pole:380};
act('equip','oar');A(techOf('oar').join()==='f_push','весло вміє лише відштовхнути');
act('equip','club');A(techOf('club').join()==='f_push,f_daze,f_arc','палиця: три прийоми');
A(techOf('harpoon').join()==='pull,f_hold,f_pierce'&&techOf('spear').join()==='f_lunge3,f_hold,f_pierce','гарпун: линва замість випаду');
[c,u]=arena('rat',500);Math.random=()=>.0;c.ap=9;act('c_ab','f_daze');A(u.stun===1&&u.stunImm===2&&c.cds.f_daze===3,'приголомшення');
enemyAct(c,u);c.cds={};c.ap=9;act('c_ab','f_daze');A(!u.stun,'вдруге поспіль не приголомшиш');
c.ap=9;act('c_sw','spear');A(c.cds.f_daze===3,'перезарядка лишається після зміни зброї');
const big=mkUnit('shellback',2,2,1);big.hp=big.max=500;c.u=[big];c.sel=0;c.ap=9;act('c_sw','club');c.cds={};big.focus=15;c.ap=9;act('c_ab','f_push');
A(big.x===2&&!big.stun&&focusValue(big)===5,'важкий ворог не зсувається, але втрачає 10 зосередження');
Math.random=RND0;
base();setA({dex:6});giveI('knife');act('equip','knife');s.wm={short:380};s.f.crab1=1;
[c,u]=arena('rat',500);c.focus=20;c.focusSpend=10;Math.random=()=>.99;c.ap=9;act('c_ab','f_flurry');
A(focusValue(c)===20-10+3*FOCUS.miss&&c.wmPend.short===undefined,'серія: фокус лише на першому ударі, промахи не переносять гарантії');
Math.random=()=>.0;c.cds={};c.ap=9;act('c_ab','f_cut');A(u.bleed===2&&u.bleedD===2,'поріз: кровотеча 2 на 2 ходи');
s.h.ft.bleed=1;c.focusSpend=0;c.cds={};c.ap=9;act('c_atk');A(u.bleed===3&&u.bleedD===2,'кровотечі не складаються');
Math.random=RND0;
base();setA({str:6});giveI('axe');act('equip','axe');s.wm={chop:380};
[c,u]=arena('drowned',500);Math.random=()=>.0;c.ap=9;act('c_ab','f_ruin');A(u.armDown===2&&u.armDownT===2,'руйнівний удар: −2 броні на 2 ходи');
enemyAct(c,u);enemyAct(c,u);A(!u.armDown,'пробоїна минає');Math.random=RND0;
base();setA({dex:6});giveI('sling');act('equip','sling');s.wm={throw:380};s.h.ft.qshot=1;
[c,u]=arena('rat',500);u.x=6;A(abList().includes('f_qs')&&!abList().includes('qshot'),'швидкий кидок пращею замінює талант');
u.focus=12;Math.random=()=>.0;c.ap=9;act('c_ab','f_knock');A(focusValue(u)===7,'збивальний постріл: −5 зосередження');
c.ap=9;act('c_ab','f_qs');A(c.ap===8,'швидкий кидок — 1 ОД');Math.random=RND0;

/* 6. Ніж: половина природного ухилення; стійки ворога не чіпає. */
base();giveI('knife');act('equip','knife');[c,u]=arena('gull',50);A(evaOf(u)===10,'ніж: чайка 20 → 10');u.veil=1;A(evaOf(u)===40,'завіса лишається');

/* 7. Наручі, рукавиці, вага, пояс. */
base();setA({con:4});giveI('bracers');giveI('gloves');act('equip','bracers');A(s.eq.extra==='bracers'&&armor()===1,'наручі — додатковий слот, броня 1');
[c,u]=arena();A(foeDamage(c,u,10,false,true)===foeDamage(c,u,10,false,false)-1,'наручі гасять ще 1 лише прямого удару зблизька');
s.cb=null;act('equip','gloves');s.h.trials={con:2};s.h.trials4={con:2};
[c,u]=arena();c.wrap=1;endTurn();A(c.ap>=maxAP()-Math.max(0,(trainedFour('con')?1:2)-1),'рукавиці: −1 штрафу обвивання, без від’ємного');
base();giveI('oar');giveI('club');s.pack=['oar','club'];s.f.pack=1;s.f.belt=1;giveI('bomb',8);s.belt=['bomb'];giveI('cloak');act('equip','cloak');
A(carried()===3+2+1+1+1+1,'вага: зброя, плащ, ранець, пояс і вид на поясі: '+carried());
[c,u]=arena();A(c.beltN.bomb===3,'на поясі лише 3 бомби з 8');for(let k=0;k<4;k++){c.ap=9;u.x=4;act('c_bomb')}A(s.inv.bomb===5&&!beltHas('bomb'),'після трьох кидків пояс порожній, решта запасу вдома');

/* 8. Модифікації й кузня. */
base();s.f.rats=1;giveI('club');giveI('oar');giveI('m_clubhead');giveI('m_clubbal');
act('modIn','oar:m_clubhead');A(!modOf('oar')&&has('m_clubhead'),'весло не модифікують');
act('modIn','club:m_clubhead');A(modOf('club')==='m_clubhead'&&!has('m_clubhead')&&weapWt('club')===3,'навершя на палиці: +1 ваги');
act('modIn','club:m_clubbal');A(modOf('club')==='m_clubbal'&&has('m_clubhead'),'заміна повертає попередній компонент');
act('modOut','club');A(!modOf('club')&&has('m_clubbal'),'зняття повертає компонент');
[c,u]=arena();act('modIn','club:m_clubbal');A(!modOf('club'),'у бою модифікації не міняють');s.cb=null;
s.b.forge=1;s.r.iron=50;s.r.ember=1e5;s.wm={blunt:200};relicFor('hold');A(has('r_oar1'),'реліквія з трюму лишається');
act('wup','oar');A(!wF('oar')&&has('r_oar1'),'господарське весло не кують');act('wup','club');A(wF('club')===1&&wN('club')==='Окована палиця','форма сімейства на бойовій палиці');

/* 9. Рецепти й поступове відкриття. */
base();const vis=id=>{RCOPEN=1;try{return rcVisible(RC.find(r=>r.id===id))}finally{RCOPEN=0}};
A(vis('knife')&&vis('oar'),'ніж і весло від старту');A(vis('harpoon')&&!vis('rspear'),'гарпун після краба без креслення; посилений спис — за кресленням «Чайки»');
A(!vis('club')&&!vis('wshield')&&!vis('spear')&&!vis('axe')&&!vis('cshield')&&!vis('m_blade'),'бойова зброя й щити ще закриті');
s.f.zinovii=1;A(vis('club')&&vis('wshield')&&vis('cloak'),'Зиновій: палиця, малий щит, плащ');
s.f.rats=1;A(vis('spear')&&vis('gloves')&&vis('m_clubhead')&&vis('m_tip'),'«Мартин»: спис, рукавиці, модифікації');
s.f.horpyna=1;A(vis('axe')&&vis('rjacket')&&vis('carapace')&&vis('cshield'),'поселенці: сокира, куртка, панцир, панцирний щит');
s.floors.gallery=1;A(vis('m_blade')&&vis('m_axebal'),'Оглядова: модифікації сокири');s.f.bpHarpoon=1;A(vis('rspear'),'креслення з «Чайки» відкриває посилений спис');
s.r.wood=99;s.r.scrap=99;act('craft','club');A(has('club')&&s.r.wood===75&&s.r.scrap===89,'оплата рецепта палиці');

/* 10. Вправи із Зиновієм: одноразова винагорода, помилка не карає, без зброї сімейства недоступні. */
base();s.f.zinovii=1;s.tab='home';giveI('oar');
A(drillList().some(([F])=>F==='blunt')&&!drillList().some(([F])=>F==='pole'),'вправи лише для сімейств, які маєш');
act('drill','blunt.0');A(s.dlg[0]?.drill==='blunt.0.0','вправа почалася');
const wrong=s.dlg[0].btns.find(b=>b[1]==='drillAns'&&!b[2].endsWith('.0'));act('drillAns',wrong[2]);A(s.dlg[0].drill==='blunt.0.0'&&!(s.wm.blunt>0),'помилка: повтор кроку без втрат');
act('drillAns','blunt.0.0.0');act('drillAns','blunt.0.1.0');A(s.wm.blunt===10&&drillDone('blunt',0),'вправа опанована: +10');
s.dlg=[];act('drill','blunt.0');A(!s.dlg.length,'повторно та сама вправа не дає нічого');

/* 11. Збереження: поточна версія й проста сумісність старих ключів. */
base();giveI('club');giveI('sling');giveI('wshield');giveI('m_clubhead');s.pack=['club','sling'];act('equip','club');act('equip','sling');act('equip','wshield');
s.f.rats=1;act('modIn','club:m_clubhead');s.wm={blunt:70};s.sm=12;s.drill={blunt0:1};s.wq={club:1};save();load();
A(rangedW()==='sling'&&modOf('club')==='m_clubhead'&&s.wm.blunt===70&&s.sm===12&&s.drill.blunt0&&wQual('club')&&s.eq.shield==='wshield','reload зберігає руку, модифікацію, майстерність, якість, вправи');
const d=JSON.parse(raw);d.wm={oar:150,club:20,sling:33};d.wf={oar:1};d.eq.armor='bracers';d.eq.extra=undefined;giveI('bracers');d.inv.bracers=1;raw=JSON.stringify(d);load();
A(s.wm.blunt===150&&s.wm.throw===33&&!s.wm.oar&&s.wf.blunt===1,'старі ключі майстерності й кузні — за сімейством, найбільше значення');
A(s.eq.extra==='bracers'&&s.eq.armor==='','наручі зі старого слота переходять у додатковий');

/* 12. Швидкий бій і вольовий удар — лише активною зброєю. */
base();s.f.zinovii=1;s.will={value:2};giveI('oar');giveI('sling');act('equip','oar');act('equip','sling');
[c,u]=arena();A(willWhy('strike',u)==='Спершу візьми в руки зброю ближнього бою.','вольовий удар не з пращею в руках');
s.cb=null;s.f.quick=1;s.kills.rat=1;const qh=s.h.hp=maxHP();quickFight('rats','x');A(s.h.hp<=qh,'швидкий бій відбувся активною пращею');

console.log('fails',fails)`);
