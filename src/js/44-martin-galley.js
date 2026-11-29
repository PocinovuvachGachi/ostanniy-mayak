/* Камбуз «Мартина» й речі з нього на кухні маяка (P4.6.5). Те саме дерево, сіль і світло, що на палубі й у трюмі. */
const GALLEY_WOOD=['8','c','d','e','b'];
// Низькі двері кормової надбудови: перекошені з уламком реї або відчинені.
function galleyDoorArt(open,seen){
  const b=pbuf(46,46);
  // Низька кормова надбудова: дах, передня стінка й двері в ній.
  ppoly(b,[[1,12],[10,2],[45,2],[45,14],[38,44],[2,45]],'8');
  polyFill(b,[[3,12],[11,4],[43,4],[37,13]],(x,y)=>pset(b,x,y,woodC(EXX,EXY,DECK_BOARDS,.62,59)));
  pline(b,3,12,37,13,'b');pline(b,11,4,43,4,'e');
  polyFill(b,[[37,13],[43,4],[43,14],[37,43]],(x,y)=>pset(b,x,y,woodC(EXX,EXY,GALLEY_WOOD,.3,60)));
  polyFill(b,[[3,13],[37,14],[37,43],[3,44]],(x,y)=>pset(b,x,y,woodC(EXX,EXY,GALLEY_WOOD,.45-(y-13)/120,61)));
  for(const y of [21,30,38])pline(b,3,y,37,y,'c');
  ppoly(b,[[12,18],[30,18],[30,44],[12,44]],'0');
  if(open){
    ppoly(b,[[12,18],[17,20],[17,44],[12,44]],'c');pline(b,13,19,13,43,'e');
    pline(b,20,30,28,30,'9');pline(b,19,37,29,37,'8');
  }else{
    polyFill(b,[[13,19],[29,19],[29,44],[13,44]],(x,y)=>pset(b,x,y,woodC(EXX,EXY,GALLEY_WOOD,.55,63)));
    pline(b,21,19,21,43,'c');pline(b,28,19,29,44,'0');
    for(const y of [22,39]){prect(b,13,y,3,2,'9');pset(b,13,y,'q')}
    // Уламок реї, що засів між одвірком і стулкою.
    ppoly(b,[[4,40],[34,24],[37,27],[7,44]],'8');
    polyFill(b,[[5,40],[34,25],[36,27],[7,42]],(x,y)=>pset(b,x,y,woodC(EXX,EXY,DECK_WOOD,.72,67)));
    pline(b,5,40,34,25,'b');
    if(seen){pline(b,34,24,39,20,'n');pset(b,39,19,'q')}
  }
  return b;
}
function galleyExitArt(){
  const b=pbuf(40,30);
  ppoly(b,[[2,2],[32,0],[38,28],[0,30]],'8');
  ppoly(b,[[5,4],[30,3],[34,26],[4,27]],'4');
  for(let y=6;y<26;y+=5)pline(b,6,y,32,y-1,'5');
  pline(b,5,4,30,3,'6');pline(b,4,27,34,26,'2');
  return b;
}
function galleyBg(){
  const b=pbuf(LZW,LZH,'0'),R=rng(311);
  // Задня стінка — дошки, закіптявлені вище печі.
  polyFill(b,[[0,10],[320,0],[320,112],[0,118]],(x,y)=>{
    const row=Math.floor((y+x*.03)/9),edge=(y+x*.03)%9;
    let c=woodC(EXX,EXY,GALLEY_WOOD,.2+(row%3)*.04-(x<130?.1*(1-y/118):0)+(Math.abs(x-170)<40?.08*(1-y/118):0),71+row);
    if(edge<.7)c='8';
    pset(b,x,y,c);
  });
  // Підлога з нахилом до правого борту.
  polyFill(b,[[0,118],[320,112],[320,150],[0,150]],(x,y)=>{
    const col=Math.floor((x-(y-112)*.8)/23);
    let c=woodC(EXX,EXY,DECK_BOARDS,.18+(y-112)/150,79+col);
    if(((x-(y-112)*.8)%23+23)%23<.9)c='8';
    pset(b,x,y,c);
  });
  pline(b,0,118,320,112,'8');pline(b,0,119,320,113,'c');
  // Бімси під стелею.
  for(const x of [34,124,212,298]){
    ppoly(b,[[x,0],[x+12,0],[x+11,112],[x+3,114]],'8');
    pline(b,x+3,0,x+4,112,'c');pline(b,x+9,1,x+9,110,'d');
  }
  ppoly(b,[[0,0],[320,0],[320,9],[0,15]],'8');pline(b,0,15,320,9,'c');
  // Щілина в даху: денне світло й сіль на дошках.
  ppoly(b,[[160,0],[182,0],[176,7],[164,8]],'5');pline(b,163,7,177,6,'6');
  for(let i=0;i<620;i++){
    const x=Math.floor(R()*320),y=Math.floor(R()*150),u=pget(b,x,y);
    if(u==='d'||u==='e')pset(b,x,y,R()<.35?'a':'c');
  }
  // Полиця на стіні праворуч і поличка над піччю (речі на них — окремі об'єкти).
  for(const [x,y,w] of [[204,47,40],[92,30,30]]){
    prect(b,x,y,w,3,'d');prect(b,x,y,w,1,'e');prect(b,x+2,y+3,2,5,'c');prect(b,x+w-4,y+3,2,5,'c');
  }
  // Мотузок і порожня банка на полиці.
  pline(b,236,40,241,46,'b');pline(b,241,46,236,46,'a');
  prect(b,228,40,6,7,'9');prect(b,228,40,6,1,'q');
  // Гачки для черпаків над піччю: один порожній.
  for(const x of [58,66,74]){pline(b,x,18,x,22,'9');pset(b,x+1,22,'q')}
  pline(b,58,22,56,31,'d');pline(b,66,22,65,30,'d');
  return b;
}
function galleyStoveArt(seen){
  const b=pbuf(66,82);
  hiRect(b,4,8,58,74,(i,j,x,y)=>{
    const row=Math.floor(y/5),off=row%2?4:0,m=Math.floor(y)%5===4||(Math.floor(x)+off)%9===0;
    if(x>16&&x<50&&y>40&&y<70)return y<43?'9':'0';
    return m?'8':hh2((i+off)/9|0,row)<.3?'c':hh2(row,(i+off)/9|0)<.25?'9':'i';
  });
  prect(b,0,4,66,6,'9');prect(b,0,4,66,1,'p');prect(b,24,0,18,5,'8');
  // Заслінка на гачку.
  ppoly(b,[[16,40],[50,40],[50,44],[16,44]],'9');prect(b,30,46,6,4,'p');pset(b,32,47,'q');
  pline(b,50,42,55,46,seen?'q':'p');
  prect(b,18,66,30,4,'8');
  // Видряпаний напис на цеглі.
  if(seen)for(let x=8;x<15;x+=2)pset(b,x,30,'b');
  return b;
}
function galleyTableArt(seen){
  const b=pbuf(74,42);
  ppoly(b,[[2,10],[60,4],[72,10],[14,18]],'d');
  polyFill(b,[[3,10],[60,5],[71,10],[14,17]],(x,y)=>pset(b,x,y,woodC(EXX,EXY,GALLEY_WOOD,.62,83)));
  ppoly(b,[[14,18],[72,10],[72,15],[14,23]],'c');
  for(const [x,y] of [[16,22],[64,14]]){ppoly(b,[[x,y],[x+5,y],[x+4,y+18],[x,y+19]],'8');pline(b,x+2,y,x+2,y+17,'c')}
  ppoly(b,[[4,12],[6,10],[7,26],[5,27]],'8');
  // Порізи ножем і рядок рисок.
  for(const [x0,y0,x1,y1] of [[10,10,24,13],[30,8,40,12],[44,7,56,9]])pline(b,x0,y0,x1,y1,'c');
  for(let x=20;x<52;x+=3)pset(b,x,15-(x-20)/6,seen?'b':'c');
  if(seen){pset(b,58,7,'b');pset(b,59,7,'b');pset(b,60,8,'b')}
  return b;
}
function galleyCupboardArt(seen){
  const b=pbuf(50,70);
  ppoly(b,[[2,2],[46,0],[48,66],[3,70]],'8');
  ppoly(b,[[5,4],[44,3],[45,64],[6,67]],'c');
  for(const y of [22,42])pline(b,6,y,44,y-1,'d');
  if(seen){
    // Дверцята висять на одній завісі, полиці порожні.
    ppoly(b,[[5,4],[18,8],[20,40],[6,44]],'d');pline(b,6,5,18,9,'e');
    for(const y of [12,30,50])pset(b,24+(y%7),y,'b');
  }else{
    ppoly(b,[[5,4],[25,3],[26,64],[6,66]],'d');ppoly(b,[[25,3],[44,3],[45,64],[26,64]],'d');
    polyFill(b,[[6,5],[24,4],[25,63],[7,65]],(x,y)=>pset(b,x,y,woodC(EXX,EXY,GALLEY_WOOD,.58,87)));
    pline(b,25,4,26,63,'8');
    prect(b,21,32,2,5,'9');prect(b,28,32,2,5,'9');
    ppoly(b,[[26,4],[44,4],[44,30],[28,34]],'8');pline(b,28,34,44,30,'n');
  }
  return b;
}
function galleyBoatArt(){
  const b=pbuf(26,18);
  ppoly(b,[[1,11],[24,11],[20,17],[5,17]],'c');
  polyFill(b,[[2,11],[23,11],[19,16],[5,16]],(x,y)=>pset(b,x,y,y<13?'e':'d'));
  pline(b,3,13,21,13,'c');pline(b,1,11,24,11,'b');
  prect(b,12,1,1,10,'d');pset(b,12,0,'e');
  ppoly(b,[[13,2],[19,8],[13,8]],'7');pline(b,13,2,13,8,'6');
  return b;
}
function galleyBookArt(){
  const b=pbuf(22,14);
  ppoly(b,[[1,6],[19,3],[21,10],[3,13]],'c');
  ppoly(b,[[2,6],[18,4],[19,9],[4,11]],'b');
  pline(b,3,7,17,5,'a');pline(b,4,9,18,7,'a');pline(b,10,5,11,10,'9');
  pset(b,6,8,'5');pset(b,14,6,'5');
  return b;
}
function galleyChestArt(seen,open){
  const b=pbuf(60,40);
  // Скринька.
  ppoly(b,[[20,18],[44,14],[50,20],[26,25]],open?'0':'d');
  ppoly(b,[[26,25],[50,20],[50,30],[26,36]],'c');
  ppoly(b,[[20,18],[26,25],[26,36],[20,30]],'8');
  if(open){ppoly(b,[[20,18],[22,6],[44,2],[44,14]],'c');pline(b,24,8,42,4,'e');pline(b,30,6,33,12,'b')}
  else{pline(b,28,19,36,17,'e');pset(b,32,18,'7');pset(b,33,17,'7')}
  // Уламки лави поверх, доки їх не розібрано.
  if(!open){
    ppoly(b,[[0,14],[54,4],[58,9],[4,22]],'8');
    polyFill(b,[[1,14],[54,5],[57,9],[4,20]],(x,y)=>pset(b,x,y,woodC(EXX,EXY,GALLEY_WOOD,.55,91)));
    ppoly(b,[[6,20],[12,18],[14,38],[8,40]],'c');
    if(!seen)ppoly(b,[[30,26],[58,16],[60,22],[33,32]],'8');
  }
  return b;
}
function galleyScenery(){
  const W=LZW,H=LZH,L={win:[{x:170,y:18,r:150,e:.7,c:[192,212,206],a:.5}],fire:[]};
  return lightLayers(W,H,L);
}

/* ---- кухня маяка: підвіконня й стіна біля вікна ---- */
const kitBoat3=HI(function(cloth){
  const b=pbuf(30,20);
  if(cloth){ppoly(b,[[0,16],[30,16],[28,20],[2,20]],'7');pline(b,1,18,29,18,'j');for(let x=3;x<28;x+=4)pset(b,x,19,'j')}
  ppoly(b,[[2,10],[26,10],[22,16],[6,16]],'c');
  polyFill(b,[[3,10],[25,10],[21,15],[6,15]],(x,y)=>pset(b,x,y,y<12?'e':'d'));
  pline(b,2,10,26,10,'b');
  prect(b,14,0,1,10,'d');ppoly(b,[[15,1],[21,8],[15,8]],'7');
  return b});
const kitShipBook3=HI(function(){const b=pbuf(14,10);ppoly(b,[[0,4],[12,2],[14,8],[2,10]],'c');ppoly(b,[[1,4],[11,3],[12,7],[3,8]],'b');pline(b,6,3,7,8,'9');return b});
const kitPan3=HI(function(){
  const b=pbuf(16,26);
  pline(b,8,0,8,3,'9');
  prect(b,7,3,2,10,'c');prect(b,7,3,1,10,'d');
  hiRect(b,0,12,16,14,(i,j,x,y)=>((x-8)/7.5)**2+((y-19)/6.5)**2<=1?(((x-8)/7.5)**2+((y-19)/6.5)**2>.6?'f':x<7?'g':'e'):'');
  return b});
function zhKitchenHS(W,H){
  const k=zhKitchenThings();let h='';
  if(k.pan)h+=ob('kt:pan','','',obURL('kt-pan',kitPan3),280,40,W,H,'','');
  if(k.boat)h+=ob('kt:boat','bpop','kt:boat',obURL('kt-boat:'+Number(k.cloth),()=>kitBoat3(k.cloth)),300,68,W,H,'Кораблик на підвіконні',
    `<b>Кораблик</b><br>${zhKitchenText()}`);
  if(k.book)h+=ob('kt:shipbook','','',obURL('kt-shipbook',kitShipBook3),326,78,W,H,'','');
  return h;
}
function zhKitchenPop(){
  return `<div class="bpop" role="dialog" aria-label="Кораблик"><div class="bph"><b>Кораблик</b><button type="button" class="bpx" data-a="bpop" data-i="" aria-label="Закрити">✕</button></div>`+
    `<div class="shelf-item">${pimg(icoURL('o_boat'),56,56,'','')}<div><p>${OD.mboat.d}</p><p class="m">${zhKitchenText()}</p></div></div></div>`;
}
