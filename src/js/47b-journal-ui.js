/* ============ ЖУРНАЛ ХРАНИТЕЛЯ: дворівнева навігація й піктограми (P4.7.3, доручення автора до #194) ============
   Перший рівень — чотири тематичні розділи, другий — чинні підвкладки активного розділу. Розділ з'являється, лише коли в ньому
   є хоч одна доступна підвкладка (ті самі умови, що й раніше); ідентифікатори s.jt не змінено. Останню відкриту підвкладку
   розділу пам'ятаємо лише в пам'яті. Піктограми — піксельні, кодом, з палітри PAL. */
Object.assign(ICO,{
  j_story:['..iiiiiiii..','..ijjjjjjih.','..ijjjjjjih.','..ijgggjjih.','..ijjjjjjih.','..ijjjjjjih.','..ijjjjjjih.','..ijjjjjjih.','..iiiiiiiih.','..hhhhhhhh..','......g.....','......g.....'],
  j_know:['...3333.....','..366663....','.36777663...','.36766663...','.36666663...','.36666663...','..366663....','...3333d....','.......dd...','........dd..','.........dd.','..........d.'],
  j_world:['...444444...','..44444444..','.444llll444.','.44lllkll44.','444llkkkll44','4444lllll444','44444ll44444','444444444ll4','.4444444lll.','.44444444l4.','..44444444..','...444444...'],
  j_ref:['............','.dddddddddd.','.deeeeeeeed.','.de999999ed.','.deeeeeeeed.','.de9999eeed.','.deeeeeeeed.','.de99999eed.','.deeeeeeeed.','.de999eeeed.','.dddddddddd.','............'],
  // Типи завдань: головні — золота зірка, другорядні — блакитний компас, доручення — зелений аркуш із позначкою,
  // особисті історії — фіолетове серце. Колір завжди супроводжує піктограма й назва.
  q_main:['.....ff.....','.....gg.....','....fggf....','ffffgghgffff','.fgggghhggf.','..fghhhhgf..','...fghhgf...','...fggggf...','..fgg..ggf..','..fg....gf..','.ff......ff.','............'],
  q_side:['....3333....','..33444433..','.3444ii4443.','.34466ii443.','344466ii4443','3446666ii443','344776666443','34447766.443','.34447766443','.3444444443.','..33444433..','....3333....'],
  q_task:['............','.kkkkkkkkkk.','.kllllllllk.','.kllllllhlk.','.klllllhhlk.','.khlllhhllk.','.khhlhhlllk.','.klhhhllllk.','.kllhlllllk.','.kllllllllk.','.kkkkkkkkkk.','............'],
  q_personal:['............','..oo....oo..','.oooo..oooo.','oo7ooooooooo','o77ooooooooo','oooooooooooo','.oooooooooo.','..oooooooo..','...oooooo...','....oooo....','.....oo.....','............']
});
const JGROUPS=[
  {id:'story',n:'Історія',full:'Історія й завдання',ico:'j_story',subs:['goals','story']},
  {id:'know',n:'Знання',full:'Знання й дослідження',ico:'j_know',subs:['shelf','documents','notes','pages']},
  {id:'world',n:'Світ',full:'Світ',ico:'j_world',subs:['chars','foes']},
  {id:'ref',n:'Довідка',full:'Довідка й записи',ico:'j_ref',subs:['cook','gloss','log','help']}
];
const JGLAST={};
const jGroupOf=jt=>JGROUPS.find(g=>g.subs.includes(jt))||JGROUPS[0];
// Чинні підвкладки (ті самі умови появи, що й до дворівневої навігації).
function journalSubs(){
  return [['goals','Завдання',1],['story','Сюжет',s.chs.length||Object.keys(s.bts||{}).length],['pages','Записи Остапа',s.pages.length],
    ['chars','Персонажі',Object.keys(s.met).length],['foes','Бестіарій',Object.keys(s.seenE).filter(k=>EN[k]&&!EN[k].obj&&!EN[k].ally).length],
    ['shelf','Полиця',physItems().length],['documents','Архів',docItems().length],['notes','Нотатки',notesTopics().length],
    ['cook','Кулінарна книга',Object.keys(s.rcp||{}).length],['gloss','Словник',Object.keys(s.glSeen||{}).length],['log','Події',1],['help','Довідник',tutIds().length]]
    .filter(x=>x[2]);
}
function journalGroups(sub){
  return JGROUPS.map(g=>({...g,L:g.subs.map(id=>sub.find(x=>x[0]===id)).filter(Boolean)})).filter(g=>g.L.length);
}
// Вибір розділу: остання відкрита в ньому підвкладка, інакше перша доступна.
function journalGroup(gid){
  const g=journalGroups(journalSubs()).find(x=>x.id===gid);if(!g)return;
  const last=JGLAST[gid];
  s.jt=g.L.some(x=>x[0]===last)?last:g.L[0][0];
}
function journalNavHTML(sub){
  const G=journalGroups(sub),cur=jGroupOf(s.jt),act=G.find(g=>g.id===cur.id)||G[0];
  const gb=g=>`<button type="button" class="jgb g-${g.id}${g===act?' on':''}" data-a="jg" data-i="${g.id}" aria-pressed="${g===act}" aria-label="${g.full}">${pimg(icoURL(g.ico),18,18,'','')}<span>${g.n}</span></button>`;
  return `<nav class="jnav g-${act.id}" aria-label="Розділи журналу">
    <div class="jg" role="group" aria-label="Розділи журналу">${G.map(gb).join('')}</div>
    <div class="js" role="group" aria-label="${act.full}">${act.L.map(x=>`<button type="button" class="jsb${s.jt===x[0]?' on':''}" data-a="jt" data-i="${x[0]}" aria-pressed="${s.jt===x[0]}">${x[1]}</button>`).join('')}</div></nav>`;
}
