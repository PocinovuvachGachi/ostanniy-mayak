/* P4.7.8. Дослідницькі точки використовують координати й кнопки чинних сцен. */
function wallBrickArt(stage){
  const b=pbuf(30,21);
  ppoly(b,[[3,6],[26,4],[27,14],[5,17]],stage==='open'?'0':'9');
  pline(b,4,6,25,4,'8');pline(b,5,17,27,14,'b');
  if(stage==='scratch'){pline(b,7,7,14,5,'q');pline(b,13,8,19,6,'b')}
  if(stage==='open')pline(b,8,15,23,13,'a');
  return b;
}
function smallRockArt(open=false){
  const b=pbuf(28,19);
  ppoly(b,[[1,15],[5,9],[13,5],[22,6],[27,12],[25,17],[8,19]],'9');
  ppoly(b,[[5,9],[13,5],[22,6],[23,10],[13,12],[6,12]],'a');
  pline(b,4,15,25,13,'8');
  if(open)ppoly(b,[[8,14],[16,11],[23,13],[25,17],[10,18]],'8');
  return b;
}
function oldTreeArt(marked,box){
  const b=pbuf(49,57);
  ppoly(b,[[17,51],[21,42],[21,24],[12,18],[10,9],[14,8],[19,16],[24,19],[26,8],[31,6],[34,14],[29,27],[28,43],[33,49],[45,55],[26,54],[22,57],[5,56]],'c');
  pline(b,23,44,25,17,'e');pline(b,25,17,28,10,'d');
  for(const [x,y,w,h] of [[0,1,22,20],[15,0,24,20],[31,8,18,17],[7,13,22,15]]){
    hiRect(b,x,y,w,h,(i,j,px,py)=>{const d=((px-x-w*.5)/(w*.5))**2+((py-y-h*.5)/(h*.5))**2;
      return d>1?'':d>.78?'k':hh2(i,j)<.18?'l':py-y<h*.45?'l':'B'});
  }
  for(const [x,y] of [[22,32],[24,34],[22,38],[25,42]])pline(b,x,y,x+2,y-2,'b');
  if(marked){pline(b,24,45,27,45,'q');pline(b,25,44,25,47,'q')}
  if(box){prect(b,30,48,12,7,'d');pline(b,30,48,41,48,'e');pset(b,35,52,'g')}
  return b;
}
const SHADOW_STONE_X=40,SHADOW_STONE_Y=225;
function morningShadowArt(){
  const b=pbuf(YW,YH);
  ppoly(b,[[43,190],[53,189],[66,234],[55,239],[47,225]],'8');
  return b;
}
function oldTreeBankArt(){
  const b=pbuf(85,35);
  polyFill(b,[[0,33],[6,20],[23,13],[42,8],[68,9],[84,18],[83,25],[58,33]],
    (x,y)=>pset(b,x,y,y>27?'8':hh2(x,y)>.92?'a':'9'));
  pline(b,27,14,64,11,'a');pline(b,65,12,82,19,'9');
  return b;
}
function smallYardHS(W,H){
  if(!yardSecretsHere())return '';
  let h='';
  if(shadowVisible()){
    if(smallDawn())h+=`<img class="small-dawn-shadow" data-sk="small:dawn" data-sig="small:dawn" src="${pxURL('small:dawn',()=>HI(morningShadowArt)())}" alt="">`;
    h+=ob('small:shadowStone','smallYard','shadowStone',obURL('small:shadow:'+Number(!!s.f.shadowStone),()=>HI(smallRockArt)(!!s.f.shadowStone)),
      SHADOW_STONE_X,SHADOW_STONE_Y,W,H,SMALL_YARD.shadowStone.label(),'Камінь лежить навскіс, гострим кінцем до стежки.');
  }
  // Крона та коріння лишаються в одному місці на всіх рівнях забудови.
  const id=SMALL_YARD.treeBox.ready()?'treeBox':SMALL_YARD.treeSign.ready()?'treeSign':'oldTree';
  const key=Number(!!s.f.treeSign)+':'+Number(id==='treeBox');
  h+=ob('small:tree-bank','','',obURL('small:tree-bank',()=>HI(oldTreeBankArt)()),342,138,W,H,'','',{z:7});
  return h+ob('small:tree','smallYard',id,obURL('small:tree:'+key,()=>HI(oldTreeArt)(!!s.f.treeSign,id==='treeBox')),
    381,94,W,H,SMALL_YARD[id].label(),s.f.treeSign?'Твоя зарубка поруч зі старими іменами.':'На корі видніються зарубки.');
}

function nicheBankArt(night){
  const b=pbuf(31,23);
  ppoly(b,[[0,18],[5,8],[13,4],[21,2],[27,6],[31,16],[25,22],[2,23]],'9');
  ppoly(b,[[0,17],[5,8],[13,4],[20,3],[17,10],[9,13]],'a');
  ppoly(b,[[9,20],[13,14],[22,11],[25,16],[25,20]],'0');
  if(night)for(const [x,y] of [[14,17],[18,16],[21,17],[22,19]])pset(b,x,y,'U');
  return b;
}
function shoreNicheArt(){
  const b=pbuf(LZW,LZH,'8');
  for(let y=0;y<LZH;y++)for(let x=0;x<LZW;x++){
    const cut=105+11*Math.sin(x/38);
    const pebble=hh2(x,y),band=(y+x*.09)%13;
    pset(b,x,y,y<cut?band<2?'8':pebble>.9?'a':'9':pebble>.9?'9':pebble<.09?'8':'a');
  }
  ppoly(b,[[74,111],[116,83],[186,49],[242,51],[301,78],[320,114],[292,132],[157,138]],'1');
  ppoly(b,[[133,110],[167,81],[242,75],[294,98],[309,122],[282,132],[195,135]],'2');
  for(let i=0;i<33;i++){
    const x=147+Math.floor(hh2(i,4)*150),y=104+Math.floor(hh2(i,7)*25);
    pline(b,x,y,Math.min(309,x+2+i%9),y,'3');
  }
  return b;
}
function blueGlowArt(){
  const b=pbuf(39,25);
  for(const [x,y] of [[4,15],[10,10],[11,18],[16,14],[22,5],[25,12],[31,8],[34,16]]){
    prect(b,x-1,y,3,1,'4');pset(b,x,y,'U');pset(b,x,y+1,'5');
  }
  return b;
}
function blueAlgaeArt(){
  const b=pbuf(32,20);
  for(let x=3;x<30;x+=4){
    pline(b,x,17,x-2,7+x%8,'k');pline(b,x,16,x+2,10-x%3,'l');
    if(x%3===0)pset(b,x,14,'U');
  }
  return b;
}
function smallShoreProp(id,empty=false){
  const compact=['ring','smallChest','crate'].includes(id),b=pbuf(compact?22:28,id==='ring'||id==='smallChest'?17:18);
  if(id==='ring'){
    ppoly(b,[[0,17],[3,9],[10,7],[14,11],[11,18]],'9');
    ppoly(b,[[14,18],[17,8],[22,4],[27,9],[27,18]],'a');
    pline(b,9,13,13,10,'q');pline(b,13,10,17,13,'p');pline(b,17,13,13,15,'d');pline(b,13,15,9,13,'e');
  }else if(id==='smallChest'){
    prect(b,1,empty?1:5,20,9,'c');prect(b,2,empty?2:6,18,5,'e');prect(b,2,10,18,7,'d');
    pline(b,1,10,20,10,'c');prect(b,10,10,3,4,'g');
  }else{
    ppoly(b,[[0,12],[7,7],[23,3],[27,5],[25,12],[9,16]],'d');
    pline(b,3,12,25,5,'e');pline(b,6,14,24,9,'c');
    pline(b,14,8,18,10,empty?'n':'q');pline(b,18,7,14,11,'c');
    if(id==='swallowCargo'){prect(b,9,7,14,7,'V');pline(b,9,8,22,8,'Y')}
  }
  return b;
}
const SMALL_SHORE_POS={ring:[265,101],smallChest:[265,103],swallowBoard:[92,97],crate:[89,17],swallowCargo:[92,97]};
function smallShoreHS(W,H){
  let h='';
  for(const [id,item] of Object.entries(SMALL_SHORE)){
    // Клеймо й рештки в одній групі каміння. Після підказки видно місце вантажу.
    if(!item.ready()||id==='swallowBoard'&&swallowCargoVisible())continue;
    const [x,y]=SMALL_SHORE_POS[id],empty=!!s.odd.oldSounding&&id==='smallChest'||!!s.f.swallowCargo&&id==='swallowCargo';
    h+=ob('small:'+id,'smallShore',id,obURL('small:'+id+':'+Number(empty),()=>HI(smallShoreProp)(id,empty)),x,y,W,H,item.label(),'');
  }
  for(const id of Object.keys(MANUAL_HOOK_TARGETS)){
    if(!manualTargetVisible(id))continue;
    const [x,y]=SMALL_SHORE_POS[id];
    h+=ob('small:'+id,manualTargetAction(id),id,obURL('small:'+id,()=>HI(smallShoreProp)(id)),x,y,W,H,manualTargetLabel(id),'');
  }
  if(manualHookFx&&Date.now()-manualHookFx.at<600){
    const [x,y]=SMALL_SHORE_POS[manualHookFx.id],u=pxURL('small:pull:'+Number(!!s.f.hookUp),()=>hookPullToolArt(!!s.f.hookUp,false));
    h+=`<img class="small-hook-pull" data-sk="small:pull" data-sig="${manualHookFx.at}" src="${u}" style="${PCT(x-10,y-21,31,38,W,H)}" alt="">`;
  }
  return h;
}
ICO.o_sounding=['............','.....bb.....','....b..b....','.....bb.....','.....pp.....','....ppqp....','....ppqp....','...ppppqp...','...pppppp...','..pppppppp..','..99999999..','............'];
ICO.xhook=['............','.......ee...','......e..e..','.........e..','........ee..','.......de...','......ed....','.....ed.....','....ed......','...ed.......','..ed........','............'];
