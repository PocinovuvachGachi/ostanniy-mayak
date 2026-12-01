/* Дивовижі Петрика (P4.6.6d): дитячий малюнок із пляшки, карта Петрика, поличка (велика й у хатині), ділянки каміння.
   Малюнок і карта — «олівцями на папері»: k=1 (кожна точка — піксель аркуша), тремтливі лінії, без кольорокорекції доби.
   Поличка в хатині й каміння на березі — у масштабі сцени (HI), тим самим стилем, що й решта предметів. */
const pkPaper=(w,h,seed)=>{const b=pbuf(w,h);b.ng=1;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const e=Math.min(x,y,w-1-x,h-1-y),v=hh2(x+seed,y*3+seed);
    pset(b,x,y,e===0?(v<.5?'M':'.'):e===1&&v<.35?'N':v<.05?'N':'O')}
  // загнутий куточок
  for(let k=0;k<5;k++)for(let j=0;j<=k;j++)pset(b,w-1-j,k-j>=0?k-j:0,'.');
  return b};
// Олівцева лінія: легке тремтіння, місцями подвоєння.
function pkCray(b,x0,y0,x1,y1,c,seed=0){const n=Math.max(1,Math.round(Math.max(Math.abs(x1-x0),Math.abs(y1-y0))));
  for(let i=0;i<=n;i++){const t=i/n,j=(hh2(i+seed,seed*7)-.5)*.9,x=Math.round(x0+(x1-x0)*t+j*(Math.abs(y1-y0)>Math.abs(x1-x0)?1:0)),y=Math.round(y0+(y1-y0)*t+j*(Math.abs(y1-y0)>Math.abs(x1-x0)?0:1));
    pset(b,x,y,c);if(hh2(i,seed+3)<.25)pset(b,x+1,y,c)}}
function pkRing(b,cx,cy,rx,ry,c,seed=0,fill){for(let a=0;a<Math.max(24,(rx+ry)*5);a++){const t=a/Math.max(24,(rx+ry)*5)*Math.PI*2,w=1+(hh2(a,seed)-.5)*.12;pset(b,Math.round(cx+Math.cos(t)*rx*w),Math.round(cy+Math.sin(t)*ry*w),c)}
  if(fill)for(let y=Math.ceil(cy-ry+1);y<cy+ry-.5;y++)for(let x=Math.ceil(cx-rx+1);x<cx+rx-.5;x++)if(((x-cx)/(rx-1))**2+((y-cy)/(ry-1))**2<1&&((x*2+y)%3))pset(b,x,y,fill)}
// Заштрихована пляма з олівцевим контуром (камінь, острівець).
function pkBlob(b,cx,cy,rx,ry,fill,line,seed=0){for(let y=Math.floor(cy-ry);y<=Math.ceil(cy+ry);y++)for(let x=Math.floor(cx-rx);x<=Math.ceil(cx+rx);x++){const d=((x-cx)/rx)**2+((y-cy)/ry)**2;
    if(d>1)continue;pset(b,x,y,d>.55?line:((x+y+seed)%3?fill:line==='D'?'H':fill))}}
function pkX(b,x,y,r=3){pkCray(b,x-r,y-r,x+r,y+r,'j',5);pkCray(b,x+r,y-r,x-r,y+r,'j',9);pset(b,x,y,'i')}
function pkTower(b,x,y,h,w=8){ // x — лівий край, y — низ
  for(let k=0;k<h;k++){const ww=Math.round(w-k*2/h*1.6),x0=x+Math.round((w-ww)/2);pset(b,x0,y-k,'D');pset(b,x0+ww,y-k,'D');if(k%5===2)for(let i=1;i<ww;i++)if((i+k)%2)pset(b,x0+i,y-k,'j');else if((i*3+k)%4===0)pset(b,x0+i,y-k,'G')}
  pkCray(b,x,y,x+w,y,'D',2);const tx=x+Math.round(w/2),ty=y-h;pkCray(b,tx-3,ty,tx+3,ty,'D',4);
  for(const[dx,dy]of[[-4,-3],[4,-3],[0,-6],[-6,0],[6,0],[-3,-6],[3,-6]])pkCray(b,tx+Math.sign(dx)*2,ty-2+Math.sign(dy),tx+dx,ty-2+dy,'f',dx+9);
  pkRing(b,tx,ty-2,2,2,'g',3,'g')}
function pkWaves(b,x0,x1,y,seed){for(let x=x0;x<x1;x++){const v=Math.round(Math.abs(((x+seed)%6)-3)*.7);pset(b,x,y+v,'S')}}

/* ---- малюнок із пляшки: вежа з вогнем, ланцюжок каменів, калюжа-око, хрестик на погляді ока ---- */
function pkDrawingArt(){
  const b=pkPaper(96,64,11);
  // море далеко: хвилі низько, вода відійшла
  pkWaves(b,4,90,9,0);pkWaves(b,10,84,13,3);
  for(const[x,y]of[[60,5],[66,4],[72,6]]){pset(b,x,y,'E');pset(b,x+1,y-1,'E');pset(b,x+2,y,'E')}
  // берег-лінія й сонце
  pkCray(b,4,17,90,18,'M',1);pkRing(b,86,6,3,3,'g',1,'g');
  // вежа ліворуч
  pkTower(b,6,58,40,9);
  // ланцюжок каменів від підніжжя вежі в море
  for(let k=0;k<7;k++){const t=k/6,x=21+t*30,y=55-t*36,r=Math.max(1.3,3.6-t*2.2);pkBlob(b,x,y,r,r*.72,'G','D',k)}
  // калюжа-око: зіниця ліворуч, дивиться на камені
  pkRing(b,74,40,11,6,'S',2,'T');pkRing(b,74,40,11,6,'S',8);
  for(let y=37;y<=43;y++)for(let x=65;x<=70;x++)if(((x-67.5)/2.6)**2+((y-40)/3)**2<=1)pset(b,x,y,'0');
  pset(b,66,38,'u');pset(b,67,38,'u');
  for(const[x,y]of[[64,33],[68,32],[72,31],[77,31],[81,32],[85,34]])pkCray(b,x,y,x-1,y-3,'D',x);   // вії
  // мокре каміння під низькими хвилями: сині риски
  for(const[x,y]of[[40,47],[45,48],[51,47],[56,48],[61,47],[38,44],[66,47]])pkCray(b,x,y,x+2,y,'S',x);
  // камінь із двома горбами біля хрестика (між ланцюжком і хрестиком, не торкаючись каменів)
  {const H=(X,Y)=>((X-42)/2.6)**2+((Y-40)/4)**2<=1||((X-47.5)/2.4)**2+((Y-41.2)/2.9)**2<=1||(Y>=41&&Y<=45&&X>=39.5&&X<=50&&((X-44.8)/5.4)**2+((Y-43.5)/2)**2<=1);
    for(let y=35;y<=46;y++)for(let x=38;x<=51;x++){if(!H(x,y))continue;const edge=[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>!H(x+dx,y+dy));
      pset(b,x,y,edge?'D':y<40&&x<44?'H':(x+y)%3?'G':'F')}}
  // погляд ока: пунктир ліворуч; хрестик одразу за горбатим каменем, ще до ланцюжка
  for(let x=59;x<64;x+=2)pset(b,x,40,'H');
  pkX(b,55,40,3);
  // три крапки в кутку — як на одвірку
  for(const x of[84,87,90])pset(b,x,58,'x');
  return b;
}

/* ---- карта Петрика: лише відомі місця ---- */
function pkMapArt(){
  const b=pkPaper(96,72,23),on=k=>pkMapItems().some(m=>m.k===k);
  // море навколо: олівцеві хвилі
  for(const[y,x0]of[[8,6],[64,10],[20,80],[50,78]])pkWaves(b,x0,x0+12,y,y);
  // острів: нерівний контур і пісок
  const R=(t)=>26+Math.sin(t*3)*4+Math.sin(t*5+1)*2.4,cx=44,cy=38;
  for(let a=0;a<220;a++){const t=a/220*Math.PI*2,r=R(t);pset(b,Math.round(cx+Math.cos(t)*r*1.15),Math.round(cy+Math.sin(t)*r*.82),'X')}
  for(let y=10;y<68;y++)for(let x=6;x<88;x++){const t=Math.atan2((y-cy)/.82,(x-cx)/1.15),d=Math.hypot((x-cx)/1.15,(y-cy)/.82);if(d<R(t)-1.5&&(x+y*2)%4===0)pset(b,x,y,'N')}
  // компасна троянда (у Петрика тепер є компас): N угорі
  pkCray(b,10,4,10,14,'D',1);pkCray(b,5,9,15,9,'D',2);pset(b,10,3,'j');pset(b,9,4,'j');pset(b,11,4,'j');
  if(on('tower'))pkTower(b,30,40,18,6);
  if(on('hut')){pkCray(b,40,40,48,40,'W',3);pkCray(b,40,40,40,34,'W',4);pkCray(b,48,40,48,34,'W',5);pkCray(b,39,34,44,30,'j',6);pkCray(b,44,30,49,34,'j',7);pset(b,44,37,'g')}
  if(on('traps'))for(const x of[34,40,46]){pkCray(b,x,51,x+4,53,'d',x);pkCray(b,x,51,x,55,'d',x+1);pkCray(b,x,55,x+4,53,'d',x+2);pset(b,x,50,'w')}
  if(on('pool')){pkRing(b,58,48,4,2.5,'S',3,'T');pset(b,56,48,'0')}
  if(on('path'))for(let k=0;k<6;k++){const t=k/5;pkBlob(b,27-t*17,46+t*16,1.9-t*.7,1.4-t*.5,'G','D',k)}
  if(on('cache')){pkX(b,50,47,2)}
  if(on('wreck')){pkCray(b,64,56,74,56,'W',2);pkCray(b,64,56,66,59,'W',3);pkCray(b,74,56,72,59,'W',4);pkCray(b,66,59,72,59,'W',5);for(const x of[66,69,72])pkCray(b,x,56,x,53,'d',x)}
  if(on('seal')){pkRing(b,80,44,3,1.8,'a',2,'9');pset(b,77,43,'x');pset(b,76,42,'a');pset(b,76,44,'a')}
  if(on('runes')){const R=s.runes||{};for(const[k,x,y]of[['a',80,50],['b',46,54],['c',21,47]])if(R[k]){pkBlob(b,x,y,2.2,1.5,'G','D',x);pset(b,x-1,y,'x');pset(b,x,y,'x');pset(b,x+1,y-1,'x')}}
  if(on('hearth')){pkCray(b,22,38,24,34,'f',2);pkCray(b,24,38,25,35,'g',3);pkCray(b,26,38,25,34,'f',4);pkX(b,24,41,2)}
  if(on('big')){for(let x=1;x<16;x++)pset(b,x,Math.round(64+Math.sqrt(x)*1.4+(hh2(x,4)-.5)),'X');for(let x=2;x<14;x+=3)pset(b,x,69,'N');pkCray(b,14,58,9,62,'j',3);pset(b,9,61,'j');pset(b,10,63,'j')}
  return b;
}

/* ---- поличка для огляду (велика, як у діалозі) ---- */
const pkShelfKey=()=>[nhHorseGiven()?'h':'',pk().open?'b':'',pk().gave?'g':''].join('');
function pkShelfArt(){
  const b=pbuf(72,50);b.ng=1;
  // побілена стіна хатини, як у сцені: світла, з легкими плямами
  for(let y=0;y<50;y++)for(let x=0;x<72;x++){const v=hh2(x>>1,y>>1);pset(b,x,y,v<.12?'M':v>.97?'O':'N')}
  const shelf=(y)=>{prect(b,2,y,68,3,'Y');prect(b,2,y+2,68,1,'W');prect(b,6,y+3,2,4,'W');prect(b,64,y+3,2,4,'W')};
  shelf(22);
  // мушля, перо, камінець, коник, свищик
  // перо за мушлею
  pline(b,12,21,16,4,'6');pline(b,13,21,17,5,'u');for(let k=6;k<18;k+=2)pset(b,15-(k-6)*.3,21-k,'u');
  // мушля-гребінець: віяло з ребрами
  for(let y=13;y<22;y++)for(let x=3;x<15;x++){const dx=x-9,dy=21-y,r=Math.hypot(dx,dy*1.1);if(r>6.2||dy<0)continue;const a=Math.atan2(dx,dy);pset(b,x,y,r>5.4?'5':Math.round(a*4)%2?'6':'u')}
  prect(b,7,21,5,1,'5');
  // гладенький камінець-«драконове яйце»
  for(let y=15;y<22;y++)for(let x=17;x<24;x++){const d=((x-20.5)/3.2)**2+((y-18.5)/3.4)**2;if(d<=1)pset(b,x,y,d>.7?'F':x<20&&y<18?'H':'G')}
  if(nhHorseGiven())pblit(b,ICO.o_horse.slice(1,11).map(r=>r.slice(1,10)),27,12);
  // глиняний свищик-пташка: тулуб, хвостик, дзьобик-свисток
  for(let y=15;y<22;y++)for(let x=50;x<61;x++){const d=((x-55)/5)**2+((y-18.5)/3.2)**2;if(d<=1)pset(b,x,y,d>.72?'v':y<17?'w':'w')}
  pline(b,60,17,63,14,'v');pline(b,60,18,63,15,'w');pset(b,49,18,'v');pset(b,48,18,'v');pset(b,52,17,'x');pline(b,53,20,57,20,'j');
  if(pk().open||pk().gave){
    shelf(44);
    if(pk().open){prect(b,6,30,5,14,'R');prect(b,7,27,3,3,'R');prect(b,7,25,3,2,'d');prect(b,7,31,1,10,'U');prect(b,10,31,1,12,'Q');}
    if(pk().gave){
      for(let y=35;y<44;y++)for(let x=16;x<27;x++){const d=((x-21.5)/5.5)**2+((y-39.5)/4.5)**2;if(d<=1)pset(b,x,y,d>.6?'d':'O')}
      pline(b,21,37,22,42,'j');pset(b,21,36,'j');pset(b,22,43,'x');pset(b,21,39,'x');
      for(const[x,c]of[[32,'j'],[36,'l'],[40,'u']]){prect(b,x,40,3,3,c);pset(b,x,40,'.');pset(b,x+2,42,'.')}
      // малюнок і карта, притиснуті камінцем і пришпилені на стіні
      prect(b,46,32,18,12,'O');pline(b,46,32,63,32,'N');pset(b,50,36,'j');pset(b,51,37,'j');pset(b,51,35,'j');pset(b,49,37,'j');prect(b,58,36,3,2,'T');prect(b,52,42,4,2,'l');
      prect(b,40,1,24,12,'O');for(let a=0;a<40;a++){const t=a/40*Math.PI*2;pset(b,Math.round(52+Math.cos(t)*8),Math.round(7+Math.sin(t)*4),'X')}pset(b,49,7,'D');pset(b,49,6,'D');pset(b,54,8,'j');pset(b,55,9,'j');pset(b,51,1,'x')}
  }
  return b;
}

/* ---- у хатині: нижня поличка (пляшка, компас, камінці) і карта на стіні ---- */
function pkLowShelfArt(){
  const b=pbuf(27,12);prect(b,0,9,27,2,'Y');prect(b,0,10,27,1,'W');prect(b,3,11,2,1,'W');prect(b,22,11,2,1,'W');
  if(pk().open){prect(b,2,3,3,6,'R');prect(b,3,1,1,2,'R');pset(b,3,0,'d');pset(b,2,4,'U');pset(b,2,5,'U')}
  if(pk().gave){hiRect(b,8,4,6,5,(i,j,x,y)=>{const d=((x-11)/3)**2+((y-6.5)/2.5)**2;return d<=1?(d>.55?'d':'O'):''});pset(b,11,5,'j');pset(b,11,6,'j');
    for(const[x,c]of[[16,'j'],[18,'l'],[20,'u']])pset(b,x,8,c);prect(b,16,8,5,1,'.');pset(b,16,8,'j');pset(b,18,8,'l');pset(b,20,8,'u');pset(b,17,8,'w');pset(b,19,8,'k')}
  return b;
}
function pkWallMapArt(){
  const b=pbuf(24,16);prect(b,0,1,24,15,'O');prect(b,0,15,24,1,'N');prect(b,23,1,1,15,'N');
  hiRect(b,3,3,18,11,(i,j,x,y)=>{const d=((x-12)/8)**2+((y-8.5)/5)**2;return d>.82&&d<=1?'X':''});
  pset(b,9,7,'D');pset(b,9,8,'D');pset(b,9,6,'g');prect(b,11,8,2,1,'j');pset(b,14,10,'T');pset(b,15,10,'T');pset(b,13,9,'j');
  pset(b,12,0,'x');pset(b,12,1,'D');
  return b;
}

/* ---- берег: ділянка каміння на відпливі (усі три однакові за стилем, щоб не видавати відповідь) ---- */
// Чотири ділянки різняться формою каміння й тим, що навколо (вода, мідії, сухий пісок), — щоб їх можна було зіставити
// з малюнком; жодна не позначена як «правильна». Точна сітка, світло зліва згори, темний контур.
const PK_GREY=['D','E','F','G','H'];
function pkSpotArt(kind){
  const b=npcBuf(15,9),W=b.W,H=b.H,R=rng(300+kind.length*7+kind.charCodeAt(0)),wet=kind!=='round';
  if(kind==='round'){for(const[x,y,r]of[[6,9,3.6],[12.5,9.4,3.2],[17.5,9.8,2.6],[9.5,5.4,2.8]])npcEll(b,x,y,r,r*.85,['E','F','G','H','q'],.02)}
  else if(kind==='slab'){npcEll(b,11,9.6,9.4,2.4,PK_GREY,-.05);npcEll(b,3.2,11.2,1.8,1.3,PK_GREY,-.1);npcEll(b,19.6,11.2,1.6,1.1,PK_GREY,-.1)}
  else{ // два горби: лівий вищий, правий нижчий, з сідловиною
    npcEll(b,8.6,7.2,4,4.6,PK_GREY,-.08);npcEll(b,14.6,8.6,3.6,3.4,PK_GREY,-.1);npcEll(b,11.6,10.4,7.2,2,PK_GREY,-.12);
    npcEll(b,3,11.4,1.6,1.1,PK_GREY,-.1);npcEll(b,20,11.6,1.4,1,PK_GREY,-.1)}
  npcOutline(b,'x');
  if(wet){for(let x=1;x<W-1;x++){if(b.p[(H-2)*W+x]==='.'&&hh2(x,kind.length)<.6)b.p[(H-2)*W+x]='R';if(hh2(x*3,kind.length)<.25)b.p[(H-1)*W+x]='u'}
    for(let k=0;k<5;k++){const x=2+Math.floor(R()*(W-4)),y=H-4+Math.floor(R()*2);if(b.p[y*W+x]!=='.'&&b.p[y*W+x]!=='x')b.p[y*W+x]=R()<.5?'r':'Z'}}
  else for(let x=2;x<W-2;x++)if(b.p[(H-1)*W+x]==='.'&&hh2(x,3)<.7)b.p[(H-1)*W+x]='L';
  if(kind==='humpm')for(let k=0;k<9;k++){const x=4+Math.floor(R()*(W-8)),y=Math.floor(H*.55+R()*H*.3);if(b.p[y*W+x]!=='.'&&b.p[y*W+x]!=='x'){b.p[y*W+x]='P';if(x+1<W&&b.p[y*W+x+1]!=='.')b.p[y*W+x+1]='Q'}}
  b.m=null;return b;
}
function pkShoreHS(W,H){
  if(!pkSpotsOn())return '';
  let h='';for(const k in PK_SPOTS){const S=PK_SPOTS[k],lab=S.label();
    h+=ob('pk:'+k,'pkLook',k,obURL('pkspot:'+S.kind,()=>pkSpotArt(S.kind)),S.x,S.y,W,H,lab,`<b>Каміння на відпливі</b><br>Вода відійшла, і між каменями можна зазирнути.`,{z:NH_Z_HUT+S.y})}
  return h;
}
