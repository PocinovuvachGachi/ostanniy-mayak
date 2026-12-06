/* P4.6.4f–h: бойові й дослідницькі страви без лікування, солонець і кулінарна книга.
   Рецепти — у спільному DISH (кухня, тихий жар і книга читають ті самі записи), бонуси — у FOOD_FX.
   Числа пробні, до аудиту P4.10. */
Object.assign(IT,{
  saltwort:{n:'Солонець',ic:'*',d:'Соковита солона трава з каменів біля мідій. Інгредієнт для кухні.'},
  broth:{n:'Міцний бульйон',ic:'(~)',use:'food',fx:{id:'guard',p:6,left:1,w:2}},
  fishcake:{n:'Рибні коржики',ic:'(~)',use:'food',fx:{id:'step',p:1,left:1,w:2}},
  spicedflounder:{n:'Пряна камбала',ic:'(~)',use:'food',fx:{id:'aim',p:10,left:1,w:2}},
  breakfast:{n:'Сніданок рибалки',ic:'(~)',use:'food',fx:{id:'catch',p:1,left:6,w:3}},
  ration:{n:'Береговий пайок',ic:'(~)',use:'food',fx:{id:'salvage',p:1,left:8,w:3}}
});
// Смачна якість кожної страви задана окремо: сила, тривалість або місткість — за рецептом.
const DISH_TASTY={
  broth:{fx:{id:'guard',p:9,left:1,w:2}},
  fishcake:{fx:{id:'step',p:1,left:2,w:2}},
  spicedflounder:{fx:{id:'aim',p:10,left:2,w:2}},
  breakfast:{fx:{id:'catch',p:1,left:8,w:2}},
  ration:{fx:{id:'salvage',p:1,left:12,w:3}}
};
const DISH_FLAVOR={
  broth:'Кістки й голови вариться довго, аж поки ложка не стоїть.',
  fishcake:'Товчена риба з провізією, підсмажена на краю казана.',
  spicedflounder:'Камбала, натерта солонцем. Від неї ясніє в очах.',
  breakfast:'Так снідали рибалки з «Мартина» перед світанком.',
  ration:'Сухе й ситне, щоб руки не слабли над уламками.'
};
Object.assign(ICO,{
  saltwort:['............','.....6......','...6.6..6...','....666.6...','..6..66.6...','...6.666....','....6.6.....','.....66.....','.....6......','....EEE.....','...EEEEE....','............'],
  broth:ICO.soup,fishcake:ICO.dried,spicedflounder:ICO.bakedflounder,breakfast:ICO.ash,ration:ICO.dried
});
DISH.push(
  {id:'broth',c:{fish:4,wood:2},who:'Зиновій',how:'Кістки й голови — у казан, і хай кипить, доки не загусне. Перед бійкою гріє, мов кожух.',learn:()=>quietKnown('soup')},
  {id:'fishcake',c:{fish:3,prov:1},who:'Зиновій',how:'Товчеш рибу з провізією, ліпиш коржики й тримаєш на краю жару. Ноги після них самі несуть.',learn:()=>!!s.f.kitchenEquipped},
  {id:'breakfast',c:{prov:1,wood:2},who:'Зиновій',how:'Окраєць провізії, підігрітий на трісках. Кажуть, після нього риба сама йде на гачок.',learn:()=>!!s.f.kitchenEquipped&&(s.c.fish||0)>=20},
  {id:'ration',c:{fish:2,prov:1},who:'Зиновій',how:'Сухе й ситне, щоб руки не слабли над уламками.',learn:()=>!!s.f.kitchenEquipped&&!!s.f.deckSeen},
  {id:'spicedflounder',c:{wood:1},it:{flounder:1,saltwort:1},who:'Зиновій',how:'Камбалу натри солонцем і тримай над жаром, доки шкірка не зарум’яниться.',learn:()=>!!s.f.kitchenEquipped&&!!s.seenI?.flounder&&!!s.seenI?.saltwort}
);
for(const id of Object.keys(DISH_TASTY)){
  IT[id].d=foodEffectsText(IT[id],id)+'. '+DISH_FLAVOR[id];
  addTastyDish(id,'Смачн'+(['fishcake'].includes(id)?'і ':id==='broth'||id==='breakfast'||id==='ration'?'ий ':'а ')+IT[id].n.charAt(0).toLowerCase()+IT[id].n.slice(1),DISH_TASTY[id]);
}
ILD.saltwort=IT.saltwort.d;

/* Солонець: раз за відплив біля мідій, після облаштування кухні. Без випадковості. */
function saltCycle(now=tideRenderTime??Date.now()){
  if(!s.f.kitchenEquipped||!atShore()||!tideKnown()||!tideLow(tidePhase(now)))return null;
  const cycle=tideCyc(now);
  return s.saltCyc!=null&&cycle<=s.saltCyc?null:cycle;
}
function saltPick(id){
  const cycle=saltCycle(Date.now());
  if(cycle==null||id!==String(cycle)||s.cb||s.raid||s.dlg.length)return;
  s.saltCyc=cycle;giveI('saltwort');
  say('Ти зриваєш пучок солонцю з мокрого каменя. Він хрумтить і пахне морем.','find');
  save();
}
function shoreSaltHS(W,H){
  const cycle=saltCycle();
  return cycle==null?'':ob('saltwort','saltwort',String(cycle),obURL('saltwort3',()=>sprBuf(ICO.saltwort,12,12)),MUSSEL_X+20,MUSSEL_Y+1,W,H,
    'Зірвати солонець','<b>Солонець</b><br>Соковита трава між каменями.',{});
}

/* ---- кулінарна книга: лише освоєне, без дій приготування ---- */
function dishCat(id){
  const D=DISH.find(d=>d.id===id);
  if(D?.prov)return 'stock';
  const it=IT[id],fx=itemFx(id);
  if(it.use==='heal'||it.use==='regen')return 'heal';
  if(it.use==='will')return 'fight';
  return FOOD_FX[fx?.id]?.on==='fight'?'fight':'explore';
}
const DISH_CATS=[['heal','Лікування'],['fight','Бій'],['explore','Дослідження'],['stock','Запаси']];
// Лише способи, доступні гравцеві зараз: до кухні — вогнище, мінігра — тільки на кухні.
function dishMethods(D){
  const m=[];
  if(s.tabs.kitchen)m.push('звично');
  else if(['ash','soup','willbroth'].includes(D.id))m.push('звично, біля вогнища');
  if(s.tabs.kitchen&&!D.ingredient&&!D.plain)m.push('біля казана');
  if(QUIET_DISHES.includes(D.id)&&quietKnown(D.id))m.push('тихий жар');
  if(KITCHEN_ORDER_RECIPES.includes(D.id)&&s.f.kitchenEquipped)m.push('замовлення Зиновію');
  return m;
}
// Результат рецепта: страва з ефектом або переробка в запаси (копчена тріска → провізія).
function dishResultLine(D,tasty){
  if(D.prov)return `+${D.prov} провізії до комори`;
  const id=D.id+(tasty?'_t':'');
  return IT[id]?foodEffectsText(IT[id],id):'';
}
const dishEffectLine=id=>IT[id]?foodEffectsText(IT[id],id):'';
function cookbookHTML(){
  const L=DISH.filter(D=>rcpKnown(D.id));
  if(!L.length)return '<p class="m">Поки жодного рецепта.</p>';
  return DISH_CATS.map(([cat,title])=>{
    const R=L.filter(D=>dishCat(D.id)===cat);
    if(!R.length)return '';
    return `<p class="jh">${title}</p><div class="cards cookbook">${R.map(D=>{
      const t=IT[D.id+'_t'];
      return `<div class="card"><h4>${pimg(icoURL(D.id),20,20,'','')} ${IT[D.id].n}</h4>
        <span class="m">${D.how}</span>
        <p class="m"><b>Інгредієнти:</b> ${dishCostTxt(D)}</p>
        <p class="m"><b>${t?'Звичайна':'Результат'}:</b> ${dishResultLine(D,false)}</p>
        ${t?`<p class="m"><b>Смачна:</b> ${dishResultLine(D,true)}${s.tabs.kitchen?'':' (з’явиться разом із кухнею)'}</p>`:''}
        <p class="m"><b>Способи:</b> ${dishMethods(D).join(', ')}</p></div>`}).join('')}</div>`;
  }).join('')+'<p class="hint">Книга лише для читання: готують біля вогнища або на кухні. Ситість займають тільки бонуси страв.</p>';
}
