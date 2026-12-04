/* P4.7.7: спогади про речі з чинного набору «Мартина». */
const MARTIN_MEMENTOS={
  mplate:{label:'Показати дошку з назвою Зиновію',
    text:'Літери з борту блищали, якщо їх відмити. На палубі тим часом вітер так і норовив знести вечерю. От ми й прилаштовували миски поміж згорнутих линв, щоб не бігати за ними від борту до борту.'},
  mbell:{label:'Показати язичок дзвона Зиновію',
    text:'На вахті по дзвону знали, коли мінятися. У камбузі я теж прислухався: хто з вахти, той прийде по гаряче, хоч би яка була година.'}
};
const martinObjectReady=id=>own(MARTIN_MEMENTOS,id)&&s.f.zinovii&&s.odd[id]&&!s.f['martinTalk:'+id];
function martinObjectTalk(id){
  if(!martinObjectReady(id)||!localCanAct()||s.dlg.length)return;
  const inCard=popB===ZINOVII_CARD&&zinoviiCardContext();
  const inShelf=popB==='cl:shelf'&&shelfVisible()&&shelfSelected===id;
  if(!inCard&&!inShelf)return;
  s.f['martinTalk:'+id]=1;
  dlg({k:'story',title:OD[id].n,img:{t:'face',id:'zinovii'},body:'<p>'+Q(MARTIN_MEMENTOS[id].text)+'</p>'});
  save();
}
function martinObjectButtons(){
  return Object.keys(MARTIN_MEMENTOS).filter(martinObjectReady)
    .map(id=>btn(MARTIN_MEMENTOS[id].label,'martinObject',id)).join('');
}
ART_ACTS.push({
  id:'martinObject',ready:(id,ctx)=>ctx==='shelf'&&martinObjectReady(id),
  html:id=>btn(MARTIN_MEMENTOS[id].label,'martinObject',id)
});
for(const [id,m] of Object.entries(MARTIN_MEMENTOS)){
  CLUE['martin.'+id]={topic:'martin',kind:'say',known:()=>!!(s.odd[id]&&s.f['martinTalk:'+id]),
    text:()=>Q(m.text),ref:'odd:'+id};
}
