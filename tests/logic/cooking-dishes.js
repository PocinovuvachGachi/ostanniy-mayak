/* P4.6.4f–h: п'ять нелікувальних страв, солонець, тихий жар бульйону, кулінарна книга, межі бонусів. */
require('../harness.js')(String.raw`
(()=>{
let failures=0;
const A=(ok,m)=>{if(!ok){failures++;console.log('FAIL',m)}};
let raw,now=Date.now();
Date.now=()=>now;
localStorage.getItem=()=>raw;
localStorage.setItem=(k,v)=>{raw=v};
const drain=()=>{while(s.dlg.length)act('dlgok')};
const NEW=['broth','fishcake','spicedflounder','breakfast','ration'];
const kitchen=()=>{
  s=fresh();popB='';MG=null;NOGAP=1;
  Object.assign(s.tabs,{shore:1,tower:1,kitchen:1,hero:1,journal:1});
  Object.assign(s.f,{looked:1,zinovii:1,people:1,tracks:1,tideSeen:1,rod:1,wreck:1});s.mst.zinovii=1;s.b.hearth=1;
  s.rcp={ash:1,soup:1};s.r.fish=40;s.r.wood=60;s.r.scrap=30;s.r.prov=20;s.c.cook=3;s.tideEpoch=now;
  s.tab='tower';s.tt='kitchen';
};
const learn=()=>{for(let n=0;n<8;n++){kitTick();drain()}};

// Відкриття: поступово, у будь-якому порядку, без спойлерів.
kitchen();learn();
A(NEW.every(id=>!rcpKnown(id)),'до облаштування кухні нових рецептів немає');
A(!rJournal().includes('Міцний бульйон')&&!rShore().includes('солонець'),'ні книга, ні берег не згадують майбутнього');
s.f.kitchenEquipped=1;learn();
A(rcpKnown('fishcake')&&!rcpKnown('breakfast')&&!rcpKnown('ration')&&!rcpKnown('broth')&&!rcpKnown('spicedflounder'),'облаштування — лише коржики');
s.f.deckSeen=1;learn();A(rcpKnown('ration'),'палуба — береговий пайок');
s.c.fish=20;learn();A(rcpKnown('breakfast'),'20 закидань — сніданок рибалки');
s.quiet={soup:1};learn();A(rcpKnown('broth'),'тихий жар юшки — міцний бульйон');
A(!rcpKnown('spicedflounder'),'без інгредієнтів пряної камбали немає');

// Солонець: раз за відплив, лише після облаштування кухні.
s.tab='shore';const epoch=s.tideEpoch;now=epoch+559999;
A(saltCycle()===null,'повна вода — без солонцю');
now=epoch+599600;const cyc=saltCycle();A(cyc!=null&&rShore().includes('Зірвати солонець'),'відплив — солонець у списку дій');
act('saltwort',String(cyc));act('saltwort',String(cyc));
A(s.inv.saltwort===1&&saltCycle()===null,'одна порція за відплив');
save();load();A(saltCycle()===null&&s.inv.saltwort===1,'reload не повертає збір');
giveI('flounder');s.tab='tower';learn();A(rcpKnown('spicedflounder'),'камбала й солонець — пряна камбала');

// Приготування: чинна ціна, страва без HP, поза поясом, за повного здоров'я.
for(const id of NEW){
  const D=DISH.find(d=>d.id===id);s.r.fish=40;s.r.wood=60;s.r.prov=20;if(D.it)for(const k in D.it)giveI(k,D.it[k]);
  const before={fish:s.r.fish,wood:s.r.wood,prov:s.r.prov,fl:s.inv.flounder||0,sw:s.inv.saltwort||0};
  drain();act('cookp',id);drain();
  A(s.inv[id]===1&&!IT[id].v&&!IT[id].regen,'приготовано без лікування: '+id);
  A(Object.entries(D.c).every(([k,v])=>s.r[k]===before[k]-v)&&(!D.it||s.inv.flounder===before.fl-1&&s.inv.saltwort===before.sw-1),'точна ціна: '+id);
  A(!s.belt.includes(id)&&!beltItem(id),'не потрапляє в бойовий пояс: '+id);
}
// Мінігра q>=3 — дві смачні порції за одну оплату; смачна якість за рецептом.
pay(DISH.find(d=>d.id==='breakfast').c);cookDone('breakfast',3);
A(s.inv.breakfast_t===2&&IT.breakfast_t.fx.left===8&&IT.breakfast_t.fx.w===2,'смачний сніданок: 8 закидань, ситість 2');
A(IT.broth_t.fx.p===9&&IT.fishcake_t.fx.left===2&&IT.spicedflounder_t.fx.left===2&&IT.spicedflounder_t.fx.p===10&&IT.ration_t.fx.left===12,'смачні варіанти за погодженням');
A(IT.broth_t.n==='Смачний міцний бульйон'&&IT.fishcake_t.n==='Смачні рибні коржики'&&IT.spicedflounder_t.n==='Смачна пряна камбала','назви смачних страв');

// Споживання за повного HP і комбінації в межах ситості.
drain();s.h.a.con=3;s.h.hp=maxHP();s.h.fx={};
const cap=satietyCap();// 4 + 1 (Тіло) + 1 (кухня) + 1 (юшка)
A(cap===7,'місткість 7 у цьому стані');
act('use','broth');act('use','fishcake');act('use','spicedflounder');
A(s.h.fx.guard?.p===6&&s.h.fx.step&&s.h.fx.aim?.p===10&&satietyUsed()===6&&s.h.hp===maxHP(),'три бойові бонуси за повного HP, ситість 6');
act('use','breakfast');A(s.dlg[0]?.body.includes('Бракує ситості')&&!s.dlg[0].btns&&has('breakfast'),'четвертий бонус не вміщується — пояснення без витрати');
s.tab='hero';s.nv.bag=1;s.ht='bag';A(rHero().includes('Бракує ситості'),'причину видно в торбі');s.tab='tower';
act('dlgok');act('fxDropAsk','aim');act('fxDrop','aim');act('use','breakfast');
A(s.h.fx.catch?.left===6&&satietyUsed()===7&&!s.dlg.length,'після відмови — сніданок поміщається');
fxAdd({id:'ap1',p:1,left:2,w:0});let ok=true;try{s.tab='hero';render();s.tab='tower';render()}catch(e){ok=false;console.log(e.message)}A(ok,'верхня панель і картка героя з бонусами малюються');delete s.h.fx.ap1;
startFight('rats','x');
A(s.cb.shield===6&&s.cb.freeStep===1&&!s.cb.aim&&s.h.fx.catch.left===6,'бій: захист і перший крок; дослідницький бонус не витрачено');
const ap=s.cb.ap,D=heroMoveMap(s.cb),raw0=costMap(s.cb,s.cb.hx,s.cb.hy,'walk');let cell=null;
for(let y=0;y<s.cb.map.length&&!cell;y++)for(let x=0;x<s.cb.map[0].length;x++)if(raw0[y][x]===ap+1&&canStand(s.cb,x,y,'walk')&&!unitAt(s.cb,x,y)){cell=[x,y];break}
if(cell){A(D[cell[1]][cell[0]]===ap,'підказка й дія бачать ту саму знижку');heroMove(cell[0],cell[1]);A(s.cb.ap===0&&!s.cb.freeStep,'хід на ap+1 клітинок за ap ОД');
  A(heroMoveMap(s.cb)[cell[1]][cell[0]]===0,'після кроку знижки немає')}
save();load();A(s.cb&&s.h.fx.guard?.left===0&&satietyUsed()===7,'reload бою: вага бойових бонусів тримається');
s.cb=null;fxTidy();A(!s.h.fx.guard&&!s.h.fx.step&&s.h.fx.catch&&satietyUsed()===3,'після бою бойові бонуси пішли, сніданок лишився');

// Дослідницькі бонуси: лише звичайна риба й брухт; знахідки й особливий улов незмінні за того самого зерна.
const run=(withFx)=>{
  kitchen();s.tab='shore';Object.assign(s.f,{rod:1,wreck:1,kitchenEquipped:1});s.c.fish=10;s.r.fish=0;s.r.scrap=0;
  if(withFx){fxAdd({id:'catch',p:1,left:30,w:3});fxAdd({id:'salvage',p:1,left:30,w:3})}
  Math.random=rng(42);
  for(let n=0;n<30;n++){s.cd={};act('fishing');drain();s.cd={};act('scrapw');drain()}
  return {fish:s.r.fish,scrap:s.r.scrap,odd:JSON.stringify(s.odd),bite:JSON.stringify(s.bite),sp:JSON.stringify(s.fishSpecies),inv:JSON.stringify(Object.keys(s.inv).sort())};
};
const a=run(false),b=run(true);
A(b.odd===a.odd&&b.sp===a.sp&&b.bite===a.bite&&b.inv===a.inv,'бонуси не змінюють знахідок, особливого улову й колекцій');
A(b.fish>a.fish&&b.scrap-a.scrap===30,'бонус дає лише звичайну рибу й брухт');

// Тихий жар бульйону: окреме освоєння, +1 ситості.
kitchen();s.f.kitchenEquipped=1;s.quiet={soup:1};s.c.quietSoup=1;s.rcp.broth=1;quietPlanTick();drain();quietPlanTick();
const c0=satietyCap();
A(s.f.quietOffer?.ash||s.f.quietOffer?.broth,'уроки тихого жару пропонуються по одному');
s.f.quietOffer={ash:1,broth:1};act('quietLesson','broth');drain();
A(quietKnown('broth')&&s.inv.broth_t===1&&satietyCap()===c0+1,'урок бульйону: смачна порція й +1 ситості');
act('quietCook','broth');for(let n=0;n<45;n++){now+=1000;quietPotTick()}
A(s.inv.broth_t===2,'бульйон тихим жаром');
A(!KITCHEN_ORDER_RECIPES.includes('broth'),'замовлення Зиновію на етапі I без змін');

// Книга: лише освоєне, категорії, без приготування.
kitchen();s.f.kitchenEquipped=1;s.rcp={ash:1,soup:1,broth:1,breakfast:1};s.quiet={soup:1};s.jt='cook';
const book=rJournal();
A(book.includes('Кулінарна книга')&&book.includes('Лікування')&&book.includes('Бій')&&book.includes('Дослідження'),'категорії лише наявних страв');
A(book.includes('захист 9')&&book.includes('ситість 2')&&book.includes('тихий жар')&&book.includes('замовлення Зиновію'),'ефекти обох якостей, місткість і способи');
A(!book.includes('Рибні коржики')&&!book.includes('Пряна камбала')&&!book.includes('data-a="cook"')&&!book.includes('data-a="quietCook"'),'без невідомих рецептів і без дистанційного приготування');
s.rcp={ash:1};A(!rJournal().includes('>Бій<'),'порожня категорія прихована');

// Старі збереження: нічого нового не з'являється само.
kitchen();delete s.saltCyc;s.h.fx=undefined;raw=JSON.stringify(s);load();
A(!s.h.fx.guard&&saltCycle()===null&&rcpKnown('ash')&&!rcpKnown('fishcake'),'старе збереження завантажується без змін');

// #167: підказка уроку бульйону не обіцяє замовлень; книга — переробка на провізію й чесні способи.
kitchen();s.f.kitchenEquipped=1;s.quiet={soup:1};s.c.quietSoup=1;s.rcp.broth=1;s.f.quietOffer={broth:1};act('quietLesson','broth');
A(s.dlg[0]?.gains?.[0]&&!s.dlg[0].gains[0].includes('замовлення'),'урок бульйону без обіцянки замовлення');drain();
s.f.quietOffer={ash:1};s.quiet={soup:1};act('quietLesson','ash');A(s.dlg[0]?.gains?.[0].includes('замовлення'),'урок риби в золі згадує замовлення');drain();
kitchen();s.f.kitchenEquipped=1;s.rcp={ash:1,smokedcod:1,bakedflounder:1,broth:1};s.jt='cook';
const bk=rJournal();
A(bk.includes('Запаси')&&bk.includes('+3 провізії до комори')&&bk.includes('Результат:'),'копчена тріска: вихід провізії в окремій категорії');
A(dishMethods(DISH.find(d=>d.id==='smokedcod')).join()==='звично'&&dishMethods(DISH.find(d=>d.id==='broth')).join()==='звично,біля казана','способи лише справжні');
popB='kt:book';A(kitPopHTML('kt:book').includes('+3 провізії до комори'),'книга на кухні — той самий зміст');popB='';
// До кухні: лише вогнище, без мінігри.
s=fresh();Object.assign(s.f,{looked:1});s.b.hearth=1;s.rcp={ash:1};s.tabs.journal=1;s.jt='cook';
A(dishMethods(DISH.find(d=>d.id==='ash')).join()==='звично, біля вогнища'&&rJournal().includes('з’явиться разом із кухнею'),'рання риба в золі: лише вогнище');

// Бойовий рядок ефектів: поточний бій, оновлення й reload.
kitchen();s.f.kitchenEquipped=1;fxAdd({id:'guard',p:6,left:2,w:2});fxAdd({id:'step',p:1,left:1,w:2});fxAdd({id:'aim',p:10,left:1,w:2});fxAdd({id:'ap1',p:1,left:3,w:2});
startFight('rats','x');rTop();
let top=els.top.innerHTML;
A(top.includes('захист <b>6</b>')&&top.includes('легкий крок')&&top.includes('влучність <b>+10%</b>')&&!top.includes('Бадьорість'),'під час бою видно захист, крок і влучність; без залишку боїв');
fxShield(s.cb,4);s.cb.freeStep=0;rTop();top=els.top.innerHTML;
A(top.includes('захист <b>2</b>')&&!top.includes('легкий крок'),'після використання рядок оновлюється');
save();load();rTop();top=els.top.innerHTML;A(top.includes('захист <b>2</b>')&&top.includes('влучність'),'reload бою зберігає рядок');
s.cb.shield=0;s.cb.aim=0;rTop();A(!els.top.innerHTML.includes('cb-food'),'вичерпано — рядка немає');
s.cb=null;rTop();A(!els.top.innerHTML.includes('влучність')&&els.top.innerHTML.includes('Бадьорість'),'після бою — лише залишок бонусів поза боєм');

console.log('fails',failures);
})();
`);
