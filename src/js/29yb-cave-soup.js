/* ============ ЮШКА З ПЕЧЕРНОЇ РИБИ (P4.7.6, #199) ============
   Один рецепт у спільному DISH: 2 звичайні риби, 1 плавник і ОДНА особлива риба з гроту на вибір (pick) — сріблянка або
   тіньовик. Навчає Зиновій за чинною контекстною моделлю (fishRecipesReady), щойно отримано хоча б один вид і є кухня.
   Готується звично, одна звичайна порція, без мінігри, смачної якості, тихого жару й замовлень. Оплата атомарна.
   Ефект — FOOD_FX.tide (29w): +3 здоров’я на початку 2–5-го ходу героя, лише в бою. Числа пробні, до аудиту P4.10. */
Object.assign(IT,{cavesoup:{n:'Юшка з печерної риби',ic:'(~)',use:'food',fx:{id:'tide',p:3,left:1,w:2}}});
IT.cavesoup.d=foodEffectsText(IT.cavesoup,'cavesoup')+'. З’їсти перед боєм: тепло приходить уже під час сутички.';
ICO.cavesoup=['............','.....6......','...6...6....','...899998...','..89679798..','.8976979798.','.89797679798','..89999998..','...8ff98....','....888.....','............','............'];
ILD.cavesoup=IT.cavesoup.d;
DISH.push({id:'cavesoup',c:{fish:2,wood:1},pick:GROT_SPECIES,ingredient:'cavefish',who:'Зиновій',
  learn:()=>GROT_SPECIES.some(id=>!!s.f[id+'Caught']),ask:'Запитати про печерну рибу',
  how:'Печерну рибу не вари довго: вона ніжна. Дві звичайні рибини дадуть навар, а її клади наприкінці.'});
// Лише відомі види: невідомий не називаємо завчасно.
const dishPickKnown=D=>(D.pick||[]).filter(id=>!!s.f[id+'Caught']||!!s.seenI?.[id]);
function dishCostTxt(D){
  const base=costTxt(D.c,D.it);
  if(!D.pick)return base;
  const L=dishPickKnown(D).map(id=>IT[id].n.toLowerCase());
  return base+(L.length?` і 1 ${L.join(' або ')}`:'');
}
function dishPickButtons(D,free){
  return dishPickKnown(D).map(id=>btn('Приготувати: '+IT[id].n.toLowerCase(),'cookPick',D.id+':'+id,{ok:()=>free()&&dishOk(D)&&has(id)})).join('');
}
