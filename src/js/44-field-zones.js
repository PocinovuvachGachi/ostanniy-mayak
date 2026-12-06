/* Піксель-арт нових ділянок P4.8.3: завал уламків, кам'яний уступ, верхні скелі, ніс «Мартина», вантажна ніша.
   Палітра PAL; фони LZW×LZH, як інші локальні зони. */
function fwSea(b,top,h,seed){
  const R=rng(seed);rampV(b,0,top,LZW,h,['3','2','3','4']);
  for(let n=0;n<140;n++){const x=Math.floor(R()*LZW),y=top+Math.floor(R()*h);prect(b,x,y,1+Math.floor(R()*7),1,R()<.3?'5':'4')}
}
function fwStones(b,list,c1='9',c2='a',c3='8'){
  for(const [x,y,w,h] of list){
    ppoly(b,[[x,y+h*.6],[x+w*.2,y+h*.15],[x+w*.55,y],[x+w*.9,y+h*.2],[x+w,y+h*.7],[x+w*.7,y+h],[x+w*.15,y+h]],c1);
    ppoly(b,[[x+w*.2,y+h*.2],[x+w*.55,y+h*.05],[x+w*.85,y+h*.25],[x+w*.5,y+h*.45]],c2);
    pline(b,x+w*.15,y+h-1,x+w*.75,y+h-1,c3);
  }
}
function debrisBg(){
  const b=pbuf(LZW,LZH);
  rampV(b,0,0,LZW,22,['6','5','6']);fwSea(b,22,26,411);
  for(let y=48;y<LZH;y++)for(let x=0;x<LZW;x++){const r=hh2(x,y);pset(b,x,y,r>.93?'a':r<.05?'9':y<56?'b':(x+y)%17<1?'a':'b')}
  for(let i=0;i<26;i++){const x=Math.floor(hh2(i,3)*300),y=60+Math.floor(hh2(i,9)*80);pline(b,x,y,x+6+i%11,y-(i%3),i%2?'d':'c')}
  fwStones(b,[[0,100,40,30],[270,92,50,40],[230,128,30,18]]);
  return b;
}
function debrisEntryArt(){
  const b=pbuf(28,15);
  ppoly(b,[[0,14],[4,7],[12,4],[23,3],[28,9],[26,15]],'c');
  for(const [x0,y0,x1,y1,c] of [[2,12,23,5,'d'],[4,14,27,8,'e'],[6,8,17,2,'d'],[11,13,16,6,'b']])pline(b,x0,y0,x1,y1,c);
  pset(b,14,7,'q');pset(b,20,9,'p');
  return b;
}
function debrisHeapArt(seen){
  const b=pbuf(70,40);
  ppoly(b,[[0,38],[8,18],[24,10],[46,6],[64,14],[70,36]],'c');
  for(let i=0;i<9;i++){const y=12+i*3;pline(b,6+i*2,y+14,60-i,y-4+i%3,i%2?'d':'e')}
  pline(b,10,30,58,12,seen?'b':'a');pline(b,20,36,64,22,'8');
  for(const [x,y] of [[22,20],[38,16],[50,24]])prect(b,x,y,2,2,'p');
  return b;
}
function debrisWreckArt(big){
  const w=big?96:72,h=big?56:44,b=pbuf(w,h);
  ppoly(b,[[0,h-2],[w*.1,h*.45],[w*.35,h*.2],[w*.7,h*.15],[w,h*.4],[w*.95,h-1]],'c');
  for(let x=8;x<w-6;x+=big?9:11){pline(b,x,h-3,x+4,h*.2,'d');pline(b,x+1,h-3,x+5,h*.22,'e')}
  pline(b,2,h*.55,w-3,h*.35,'8');pline(b,4,h*.6,w-4,h*.4,'b');
  if(big)for(const x of [20,44,70])prect(b,x,h*.3,3,3,'p');
  return b;
}
function ledgeBg(){
  const b=pbuf(LZW,LZH);
  rampV(b,0,0,LZW,20,['6','5','6']);
  ppoly(b,[[0,20],[60,14],[140,8],[220,12],[320,4],[320,150],[0,150]],'9');
  for(let y=20;y<LZH;y++)for(let x=0;x<LZW;x++){const r=hh2(x*3,y*5);if(r>.92)pset(b,x,y,'a');else if(r<.04)pset(b,x,y,'8')}
  ppoly(b,[[0,78],[90,70],[200,66],[320,72],[320,86],[0,92]],'a');pline(b,0,92,320,86,'8');
  const low=tideLow()||fw().path;
  rampV(b,0,112,LZW,38,low?['3','2','3']:['4','3','4','5']);
  for(const [x,y,w] of [[30,118,40],[130,124,60],[240,116,50]])ppoly(b,[[x,y+6],[x+w*.3,y],[x+w,y+3],[x+w*.8,y+10],[x+5,y+12]],low?'2':'4');
  return b;
}
function ledgeEntryArt(){
  const b=pbuf(26,20);
  ppoly(b,[[0,20],[2,7],[10,2],[22,3],[26,12],[24,20]],'9');
  ppoly(b,[[2,10],[12,7],[25,9],[25,13],[3,14]],'a');pline(b,3,14,25,13,'8');
  pset(b,9,5,'l');pset(b,17,8,'k');
  return b;
}
function ledgeTwigArt(){
  const b=pbuf(44,22);
  for(let i=0;i<6;i++)pline(b,2+i*6,18-i%3,12+i*5,4+i%4,i%2?'d':'e');
  for(const x of [6,18,30,38]){pline(b,x,21,x-2,13,'k');pline(b,x+1,21,x+3,14,'l')}
  return b;
}
function ledgePathArt(){
  const b=pbuf(60,16);
  for(let i=0;i<5;i++){const x=4+i*12,y=12-i*2;ppoly(b,[[x,y+3],[x+3,y],[x+9,y],[x+10,y+3]],'b');pset(b,x+5,y+1,'g')}
  return b;
}
function cliffsBg(){
  const b=pbuf(LZW,LZH);
  rampV(b,0,0,LZW,60,['6','5','5','6']);
  fwSea(b,60,40,617);
  ppoly(b,[[150,62],[200,56],[230,60],[226,70],[160,72]],'c');pline(b,175,60,182,40,'8');pline(b,176,60,183,40,'d');
  ppoly(b,[[0,100],[40,84],[110,90],[180,80],[260,86],[320,78],[320,150],[0,150]],'9');
  for(let y=80;y<LZH;y++)for(let x=0;x<LZW;x++){const r=hh2(x*7,y*3);if(r>.9)pset(b,x,y,'a');else if(r<.05)pset(b,x,y,'8')}
  return b;
}
function cliffsEntryArt(){
  const b=pbuf(34,30);
  ppoly(b,[[0,30],[6,10],[14,0],[24,4],[34,18],[30,30]],'9');ppoly(b,[[8,10],[14,2],[22,6],[16,14]],'a');
  pline(b,8,28,16,6,'b');
  return b;
}
function cliffsLookoutArt(){
  const b=pbuf(40,26);
  ppoly(b,[[0,26],[6,12],[20,6],[34,10],[40,26]],'9');ppoly(b,[[8,12],[20,8],[30,12],[18,16]],'a');
  pline(b,18,6,20,0,'8');pset(b,20,0,'g');
  return b;
}
function bowBg(){return localDeckBg()}
function bowEntryArt(){return deckingArt(true)}
function deckingArt(fixed){
  const b=pbuf(44,22);
  for(let i=0;i<5;i++){const y=3+i*4;pline(b,0,y,44,y-2,'c');pline(b,0,y+1,44,y-1,i===2&&!fixed?'0':'d')}
  if(!fixed)ppoly(b,[[14,6],[28,5],[30,14],[16,15]],'0');
  else for(const x of [12,24,34])prect(b,x,8,3,2,'e');
  return b;
}
function bowFigureArt(seen){
  const b=pbuf(40,46);
  ppoly(b,[[16,46],[12,24],[16,8],[24,2],[30,10],[28,30],[24,46]],'d');
  pline(b,18,10,26,40,seen?'b':'e');pline(b,14,30,30,28,'c');
  return b;
}
function bowRiggingArt(){
  const b=pbuf(70,60);
  pline(b,34,60,34,0,'c');pline(b,35,60,35,0,'d');pline(b,6,10,64,8,'d');
  for(const [x0,x1] of [[6,34],[64,35]])pline(b,x0,10,x1,58,'8');
  prect(b,46,2,10,7,'c');prect(b,47,3,8,4,'e');
  return b;
}
function cargoBg(){
  const b=martinHoldBg();
  const open=localState('cargo').open;
  ppoly(b,[[80,20],[240,16],[250,120],[70,126]],open?'1':'0');
  if(open){prect(b,90,110,140,4,'c');for(const y of [116,122])pline(b,84,y,236,y-2,'d')}
  return b;
}
function cargoEntryArt(){
  const b=pbuf(40,26);
  ppoly(b,[[2,2],[38,0],[40,26],[0,26]],'0');
  for(const y of [6,12,18])pline(b,0,y+4,40,y,'d');
  return b;
}
function cargoBeamsArt(){
  const b=pbuf(100,70);
  for(const [x0,y0,x1,y1] of [[0,60,96,8],[4,68,100,30],[10,20,90,64]]){
    for(let d=0;d<6;d++)pline(b,x0,y0+d,x1,y1+d,d<2?'e':d<4?'d':'c');
  }
  return b;
}
function cargoCrateArt(seen){
  const b=pbuf(40,30);
  prect(b,1,seen?0:6,38,8,'c');prect(b,2,seen?1:7,36,5,'e');
  prect(b,1,12,38,17,'d');for(const x of [4,34])prect(b,x,12,2,17,'p');pline(b,1,20,38,20,'c');
  if(seen)for(const x of [10,18,26])prect(b,x,14,4,3,'8');
  return b;
}
