/* P4.8.3 (#214, рев'ю #215): перерозподіл і таланти з бонусами вмінь, дорогі кроки характеристик,
   чернетка через save/load, повторна оплата, спільні правила дерева, опанування після перерозподілу,
   постійність змін у світі, узгоджена часткова оплата доручення. */
require('../harness.js')(`(()=>{
let fails=0;
function check(ok,label){if(!ok){fails++;console.log('FAIL',label)}}
const roundTrip=()=>{const raw=JSON.stringify(s);s=JSON.parse(raw)};
function hero(bg){s=fresh();s.f.zinovii=1;s.f.looked=1;s.tab='home';s.nv.grow=1;s.nv.tal=1;act('bg',bg);s.dlg=[];s.h.rethinkSigns=1;return s.h}

// 1. Бонус «Язикатого» до Переконання: у чернетці без нього «Торгаш» недоступний, а з ним — доступний.
{const h=hero('scribe');h.fp=3;act('feat','tongue');check(h.ft.tongue&&featStat('speech')===4,'язикатий: Переконання 2+2');
 act('feat','trader');check(h.ft.trader,'торгаш через бонус язикатого');
 rethink('preview');rethink('feat');
 const d=s.dlg[0];check(d?.rethink&&d.btns.some(b=>b[2]==='feat/tongue')&&!d.btns.some(b=>b[2]==='feat/trader'),'чернетка: торгаш лише після язикатого');
 rethink('feat/tongue');check(s.dlg[0].btns.some(b=>b[2]==='feat/trader'),'після язикатого торгаш доступний у чернетці');
 // Чернетка переживає save/load; підтвердження повторно перевіряє все.
 roundTrip();rethink('feat/trader');rethink('confirm');
 check(s.h.ft.tongue&&s.h.ft.trader&&s.h.rethinkSigns===0,'чернетка після reload підтверджена');
 rethink('confirm');check(s.h.rethinkSigns===0,'повторне підтвердження без знака нічого не робить');}
// 2. «Тінь» додає Скритність: «Розчинитися» (stealth 4, після тіні) у чернетці без тіні недоступне.
{const h=hero('cabin');h.k.stealth=2;h.fp=3;act('feat','shadow');h.k.stealth=2;
 const ok=featOk(FT.find(f=>f.id==='vanish'));
 rethink('preview');rethink('feat');
 check(!s.dlg[0].btns.some(b=>b[2]==='feat/vanish'),'без тіні розчинитися не пропонується');
 rethink('feat/shadow');
 const ready=s.dlg[0].btns.some(b=>b[2]==='feat/vanish');
 check(ready===talentOkIn(FT.find(f=>f.id==='vanish'),s.h.a,s.h.k,{shadow:1})&&ready===ok,'чернетка й звичайне дерево дають однакову відповідь');
 act('dlgok');}
// 3. Механіка з дослідження: бонус однаковий у дереві й чернетці.
{const h=hero('carpenter');s.rs.mech=1;h.k.mech=2;
 check(featStat('mech')===3&&reqValue('mech',h.a,h.k,h.ft)===3,'дослідження механізмів +1 до вимоги');
 const f=FT.find(x=>x.id==='trap');check(featOk(f)===talentOkIn(f,h.a,h.k,h.ft),'капкан: одна перевірка');}
// 4. Дорогі кроки характеристик: повертається фактично сплачене.
{const h=hero('carpenter');const base=h.a.str;h.pts=100;
 for(let i=0;i<10;i++)act('attr','str');
 let paid=0;for(let t=base+1;t<=h.a.str;t++)paid+=attrPrice(t);
 check(h.a.str===base+10&&h.pts===100-paid,'купівля понад 10 за шкалою');
 const pts=h.pts;rethink('preview');rethink('confirm');
 check(s.h.a.str===base&&s.h.pts===pts+paid,'повернено '+paid+' очок, а не кількість кроків');}
// 5. Залежні таланти: перерозподіл не лишає дерево в невалідному стані, а чернетка відтворює порядок.
{const h=hero('carpenter');h.fp=5;h.a.str=6;h.a.dex=4;h.k.melee=4;act('feat','heavy');act('feat','riposte');act('feat','shove');
 check(h.ft.heavy&&h.ft.shove,'Таран після Важкої руки');
 rethink('preview');rethink('feat');check(!s.dlg[0].btns.some(b=>b[2]==='feat/shove'),'Таран без Важкої руки не пропонується');act('dlgok');}
// 6. Опанування після перерозподілу: призупинено нижче порога, поновлюється без нової нагороди.
{const h=hero('carpenter');h.a.str=4;h.trials={str:2};
 check(trainedFour('str')&&abList().length>=0,'поштовх опановано');
 rethink('preview');rethink('confirm');
 check(s.h.a.str<4&&!trainedFour('str')&&s.h.trials.str===2,'нижче порога — призупинено, факт опанування збережено');
 const log=s.log.length;s.h.pts=5;act('attr','str');act('attr','str');
 check(trainedFour('str')&&s.log.length===log,'поновлено без нових повідомлень і нагород');
 check(strPassage(),'підперті балки лишаються у світі');}
// 7. Позначена стежка на уступ (DEX+PER) лишається після перерозподілу; особисті роботи — лише за порога.
{const h=hero('cabin');h.a.dex=4;h.a.per=4;h.trials={dex:2,per:2};s.f.deckSeen=1;s.f.tideSeen=1;s.tideEpoch=0;s.fw.path=1;
 rethink('preview');rethink('confirm');
 check(!trainedFour('dex')&&!trainedFour('per')&&s.fw.path===1,'стежка збережена, навички призупинені');
 check(fwLedgeOpen()&&fwCanRock('ledge'),'уступ за позначеною стежкою доступний і після перерозподілу');
 check(!FW_ACTIONS.tracks.ready(),'читання слідів нижче порога недоступне');}
// 8. Доручення Горпини не списує власний плавник; довіра одноразова; Дипломат — у два кроки.
{const h=hero('carpenter');s.f.horpyna=1;h.ft.diplomat=1;s.r.wood=5;
 act('fieldAction','errand');check(s.fw.helper===1&&!s.fw.trust&&s.r.wood===5,'Дипломат: домовленість без витрат');
 act('fieldAction','errandFinish');check(s.fw.trust===1&&s.r.wood===5,'вантаж перенесено разом із Петриком');
 act('fieldAction','errand');act('fieldAction','errandFinish');check(s.fw.trust===1&&s.r.wood===5,'довіра одноразова');}
{const h=hero('carpenter');s.f.horpyna=1;h.a.con=4;h.trials={con:2};s.r.wood=0;
 act('fieldAction','errand');check(s.fw.trust===1&&s.r.wood===0,'опанована витривалість: одним заходом');}
// 9. Читання слідів — один раз за цикл припливу; поза берегом без ефекту.
{const h=hero('carpenter');h.a.per=4;h.trials={per:2};s.tab='shore';s.f.tideSeen=1;s.dbgTide='low';s.tideEpoch=0;
 act('fieldAction','tracks');const spot=JSON.stringify(s.fw.spot);act('fieldAction','tracks');
 check(s.fw.cyc.tracks===tideCyc()&&JSON.stringify(s.fw.spot)===spot,'сліди — раз за цикл');
 s.tab='home';const before=JSON.stringify(s.fw);act('fieldAction','tracksCache');check(JSON.stringify(s.fw)===before,'схованка поза берегом не діє');}
// 10. Ухилення стійки та завдання: досяжність порога 4 у переліку журналу, без порожніх обіцянок нижче порога.
{const h=hero('cabin');s.f.drown1=1;h.a.dex=3;
 const q=stanceQuests().find(q=>q.id==='personal.stance.evade');
 check(!q.parts[0].obj[0].vis(),'вправа рівня 4 прихована при Спритності 3');h.a.dex=4;check(q.parts[0].obj[0].vis(),'і відкрита при 4');}
console.log('fails',fails)
})()`);
