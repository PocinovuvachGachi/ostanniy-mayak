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
  // Від підніжжя під кладкою до вузького сліду, який закінчується під каменем.
  ppoly(b,[[40,195],[74,195],[67,214],
    [SHADOW_STONE_X+17,SHADOW_STONE_Y+14],[SHADOW_STONE_X+5,SHADOW_STONE_Y+13],[45,216]],'8');
  return b;
}
const OLD_TREE_BANK_X=342,OLD_TREE_BANK_Y=138;
let oldTreeBank=null;
const getOldTreeBank=()=>oldTreeBank??=HI(oldTreeBankArt)();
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
  h+=ob('small:tree-bank','','',obURL('small:tree-bank',getOldTreeBank),OLD_TREE_BANK_X,OLD_TREE_BANK_Y,W,H,'','',{z:7});
  return h+ob('small:tree','smallYard',id,obURL('small:tree:'+key,()=>HI(oldTreeArt)(!!s.f.treeSign,id==='treeBox')),
    381,94,W,H,SMALL_YARD[id].label(),s.f.treeSign?'Твоя зарубка поруч зі старими іменами.':'На корі видніються зарубки.');
}

function nicheBankArt(night){
  const b=pbuf(19,13);
  // Низький отвір між пластами; колір і край переходять у береговий скіс.
  ppoly(b,[[0,12],[3,5],[7,2],[12,1],[16,4],[19,11],[16,13],[2,13]],'9');
  ppoly(b,[[1,11],[3,5],[7,2],[12,1],[9,5],[6,6]],'a');
  ppoly(b,[[5,12],[7,8],[12,5],[16,8],[17,12]],'0');
  if(night)for(const [x,y] of [[8,11],[12,10],[14,11]])pset(b,x,y,'U');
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
  const b=pbuf(id==='swallowBoard'||id==='swallowCargo'?28:22,id==='crate'?10:13);
  if(id==='ring'){
    ppoly(b,[[0,12],[3,6],[8,4],[12,8],[10,13]],'9');
    ppoly(b,[[12,13],[14,5],[18,2],[21,6],[21,13]],'a');
    pline(b,6,9,10,6,'q');pline(b,10,6,14,9,'p');pline(b,14,9,10,11,'d');pline(b,10,11,6,9,'e');
  }else if(id==='smallChest'){
    prect(b,1,empty?0:3,20,9,'c');prect(b,2,empty?1:4,18,5,'e');prect(b,2,8,18,5,'d');
    pline(b,1,8,20,8,'c');prect(b,10,8,3,4,'g');
  }else if(id==='crate'){
    ppoly(b,[[0,9],[3,3],[6,2],[10,8],[14,5],[17,2],[21,5],[21,9]],'9');
    ppoly(b,[[4,8],[8,5],[16,4],[16,7],[10,9]],'d');
    pline(b,7,7,15,5,'e');pset(b,12,7,'q');
  }else{
    ppoly(b,[[0,11],[7,6],[23,2],[27,4],[25,10],[9,13]],'d');
    pline(b,3,10,25,4,'e');pline(b,6,12,24,8,'c');
    pline(b,14,6,18,8,empty?'n':'q');pline(b,18,5,14,9,'c');
    if(id==='swallowCargo'){prect(b,9,5,14,7,'V');pline(b,9,6,22,6,'Y')}
  }
  return b;
}
// Сухі проміжки лишають місце гроту, рунам і Петрику навіть при пізніх берегових подіях.
const SMALL_SHORE_POS={ring:[232,109],smallChest:[232,109],swallowBoard:[2,109],crate:[31,87],swallowCargo:[2,109]};
function smallShoreHS(W,H){
  let h='';
  for(const [id,item] of Object.entries(SMALL_SHORE)){
    // Клеймо й рештки в одній групі каміння. Після підказки видно місце вантажу.
    if(!item.ready()||id==='swallowBoard'&&swallowCargoVisible())continue;
    const [x,y]=SMALL_SHORE_POS[id],empty=!!s.odd.oldSounding&&id==='smallChest'||!!s.f.swallowCargo&&id==='swallowCargo';
    h+=ob('small:'+id,empty?'':'smallShore',id,obURL('small:'+id+':'+Number(empty),()=>HI(smallShoreProp)(id,empty)),x,y,W,H,item.label(),'',empty?{z:2,cls:'quiet-trace'}:{});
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
