/* Нижня зала зблизька, плита сховку, кладка з панеллю, кільця механізму й поріг за стіною (P4.7.4). Піксель-арт кодом, PAL. */
function hallBg(){
  const b=pbuf(LZW,LZH,'8'),lit=s.on.hearth!==false;
  // Кладка: ряди каменів зі швами, нерівні відтінки.
  for(let row=0;row<14;row++){const y=row*8,off=(row%2)*11;
    for(let x=-off;x<LZW;x+=22){const c=hh2(x+row*7,row)<.25?'9':hh2(x,row+3)<.6?'a':'9';prect(b,x+1,y+1,20,6,c);pline(b,x+1,y+1,x+20,y+1,c==='a'?'b':'a')}}
  rampV(b,0,0,LZW,10,['0','8','8']);
  // Підлога з плит.
  for(let y=112;y<LZH;y++)for(let x=0;x<LZW;x++)pset(b,x,y,(Math.floor((x+(y-112)*.6)/26)+Math.floor((y-112)/9))%2?'a':'9');
  for(let y=112;y<LZH;y+=9)pline(b,0,y,LZW,y,'8');
  for(let x=-40;x<LZW;x+=26)pline(b,x,112,x+24,LZH,'8');
  // Вогнище: кам'яна обрамівка, отвір, жар або попіл (праворуч від виходу, щоб не перекривати його).
  const H=24;
  ppoly(b,[[46+H,40],[122+H,40],[126+H,116],[42+H,116]],'b');ppoly(b,[[50+H,44],[118+H,44],[121+H,112],[47+H,112]],'a');
  prect(b,40+H,34,90,7,'b');pline(b,40+H,34,129+H,34,'q');pline(b,40+H,40,129+H,40,'9');
  ppoly(b,[[60+H,62],[108+H,62],[110+H,112],[58+H,112]],'0');
  if(lit){ppoly(b,[[68+H,112],[74+H,92],[80+H,100],[84+H,82],[90+H,98],[96+H,90],[100+H,112]],'f');ppoly(b,[[74+H,112],[79+H,99],[84+H,90],[89+H,102],[94+H,112]],'g');
    ppoly(b,[[80+H,112],[84+H,98],[88+H,112]],'h');prect(b,64+H,108,40,4,'n');for(const x of[66,76,90,100])pset(b,x+H,107,'j')}
  else{prect(b,64+H,108,40,4,'9');for(const x of[70,82,94])pset(b,x+H,107,'f')}
  // Дрова біля стіни.
  for(let i=0;i<7;i++){const r=Math.floor(i/3),c=i%3,x=14+c*9+r*4,y=104-r*6;prect(b,x,y,9,5,'d');prect(b,x,y,9,1,'e');pset(b,x+1,y+2,'c');pset(b,x+7,y+2,'c')}
  // Сходи праворуч угору.
  for(let i=0;i<9;i++){const y=112-i*10;prect(b,262+i*5,y-4,56-i*5,4,'b');prect(b,262+i*5,y,56-i*5,1,'9')}
  return b;
}
function hallExitArt(){
  const b=pbuf(30,40);ppoly(b,[[2,40],[2,8],[8,2],[22,2],[28,8],[28,40]],'b');ppoly(b,[[6,40],[6,10],[10,6],[20,6],[24,10],[24,40]],'0');
  for(let i=0;i<5;i++)prect(b,7+i*2,34-i*6,16-i*2,2,'9');return b;
}
// Плита біля вогнища: 0 — на місці (ледь вища за сусідні, чистий шов), 1 — підважена, 2 — відсунута з порожньою скринькою.
function hallPlateArt(st){
  const b=pbuf(34,16);
  if(st===2){ppoly(b,[[3,4],[29,4],[31,14],[1,14]],'0');prect(b,9,6,16,7,'9');prect(b,10,7,14,5,'1');pline(b,9,6,24,6,'a');
    ppoly(b,[[20,0],[33,1],[33,6],[22,6]],'a');pline(b,20,0,33,1,'b');return b}
  ppoly(b,[[2,3],[30,2],[32,13],[1,14]],'8');ppoly(b,[[3,st?1:3],[29,st?0:2],[31,12],[2,13]],'a');
  pline(b,3,st?1:3,29,st?0:2,'q');pline(b,2,13,31,12,'9');
  for(const[x,y]of[[8,7],[17,9],[24,6]])pset(b,x,y,'b');
  if(st)prect(b,4,12,26,2,'0');return b;
}
// Кладка біля сходів: 0 — рівний шов і нещільний камінь; 2 — відсунута стіна, сходинки вниз.
function hallWallArt(st){
  const b=pbuf(48,46);
  if(st===2){ppoly(b,[[2,2],[46,2],[46,46],[2,46]],'9');ppoly(b,[[8,6],[40,6],[40,46],[8,46]],'0');
    for(let i=0;i<5;i++){prect(b,10+i*3,40-i*7,28-i*6,2,'8');prect(b,10+i*3,40-i*7,28-i*6,1,'9')}
    ppoly(b,[[40,4],[47,2],[47,46],[40,46]],'a');pline(b,40,4,40,46,'b');return b}
  // Кладка не перемальовується: лише надто рівний шов і камінь, що сидить глибше, з тінню (прозоре довкола, щоб злитися зі стіною).
  pline(b,23,2,23,44,'0');pline(b,24,2,24,44,'8');
  prect(b,14,18,20,8,'9');pline(b,14,18,33,18,'0');pline(b,14,18,14,25,'0');pline(b,15,25,33,25,'a');pset(b,30,21,'a');pset(b,18,22,'a');
  for(const y of[10,34])pset(b,23,y,'a');
  return b;
}
// Панель у сцені: рама, три малі кільця з поточним знаком угорі, щілина (з ключем, якщо вставлено).
function hallPanelArt(p){
  const b=pbuf(48,46),r=klRings(p);
  ppoly(b,[[1,1],[47,1],[47,45],[1,45]],'8');ppoly(b,[[3,3],[45,3],[45,43],[3,43]],'9');pline(b,3,3,45,3,'a');
  for(let i=0;i<3;i++){const cx=9+i*15,cy=17;polyFill(b,Array.from({length:12},(_,a)=>[cx+Math.cos(a/12*6.283)*6,cy+Math.sin(a/12*6.283)*6]),(x,y)=>pset(b,x,y,'e'));
    polyFill(b,Array.from({length:10},(_,a)=>[cx+Math.cos(a/10*6.283)*4,cy+Math.sin(a/10*6.283)*4]),(x,y)=>pset(b,x,y,'c'));klSymbol(b,r[i],cx-3,cy-3,'h',1);
    pset(b,cx,cy-8,'i');for(let n=0;n<=i;n++)pset(b,cx-1+n,6,'b')}
  for(const x of[16,31]){pset(b,x,17,'a');pset(b,x,16,'p');pset(b,x,18,'p')}
  prect(b,21,30,6,10,'0');prect(b,23,32,2,6,'8');if(p.keyIn){prect(b,22,27,4,4,'g');pset(b,23,28,'h')}
  return b;
}
// Знаки: 0 маяк, 1 вогонь, 2 хвиля, 3 зірка. sc=2 — великий (для кілець механізму), 1 — малий (для сцени).
function klSymbol(b,k,x,y,c,sm){
  if(sm){
    if(k===0){prect(b,x+3,y,1,1,'g');prect(b,x+2,y+1,3,5,c);prect(b,x+1,y+6,5,1,c)}
    else if(k===1){prect(b,x+3,y,1,2,'g');prect(b,x+2,y+2,3,3,'f');prect(b,x+1,y+4,5,3,'f');pset(b,x+3,y+5,'h')}
    else if(k===2){for(const dy of[2,5]){pset(b,x,y+dy+1,c);pset(b,x+1,y+dy,c);pset(b,x+2,y+dy,c);pset(b,x+3,y+dy+1,c);pset(b,x+4,y+dy+1,c);pset(b,x+5,y+dy,c);pset(b,x+6,y+dy,c)}}
    else{prect(b,x+3,y,1,7,c);prect(b,x,y+3,7,1,c);prect(b,x+2,y+2,3,3,c)}
    return;
  }
  if(k===0){ // маяк: вежа зі світлом нагорі
    prect(b,x+4,y,3,2,'g');pset(b,x+5,y-1,'h');prect(b,x+3,y+2,5,2,c);prect(b,x+3,y+4,5,1,'i');prect(b,x+2,y+5,7,3,c);prect(b,x+2,y+8,7,1,'i');prect(b,x+1,y+9,9,2,c);
  }else if(k===1){ // вогонь: язик полум'я
    ppoly(b,[[x+5,y],[x+8,y+4],[x+9,y+8],[x+7,y+11],[x+3,y+11],[x+1,y+8],[x+2,y+4],[x+4,y+6]],'f');
    ppoly(b,[[x+5,y+4],[x+7,y+8],[x+6,y+10],[x+4,y+10],[x+3,y+8]],'g');pset(b,x+5,y+8,'h');
  }else if(k===2){ // хвиля: два гребені
    for(const dy of[2,7]){pline(b,x,y+dy+2,x+2,y+dy,c);pline(b,x+2,y+dy,x+4,y+dy,c);pline(b,x+4,y+dy,x+6,y+dy+2,c);pline(b,x+6,y+dy+2,x+8,y+dy,c);pline(b,x+8,y+dy,x+10,y+dy+1,c)}
  }else{ // зірка: чотири промені
    ppoly(b,[[x+5,y],[x+6.5,y+4],[x+11,y+5.5],[x+6.5,y+7],[x+5,y+11],[x+3.5,y+7],[x,y+5.5],[x+3.5,y+4]],c);
  }
}
// Кільце механізму: латунний обід із зубцями, темне поле, чотири знаки (маяк угорі, вогонь ліворуч, хвиля внизу, зірка праворуч):
// поворот кільця за стрілкою на чверть приводить угору знак, що був ліворуч, — тобто наступний (+1).
function klRingArt(){
  const b=pbuf(44,44),C=22;
  for(let a=0;a<24;a++){const t=a/24*6.283;prect(b,C+Math.cos(t)*20-1,C+Math.sin(t)*20-1,3,3,a%2?'d':'e')}
  polyFill(b,Array.from({length:28},(_,a)=>[C+Math.cos(a/28*6.283)*19,C+Math.sin(a/28*6.283)*19]),(x,y)=>pset(b,x,y,'e'));
  polyFill(b,Array.from({length:28},(_,a)=>[C+Math.cos(a/28*6.283)*16,C+Math.sin(a/28*6.283)*16]),(x,y)=>pset(b,x,y,y<C?'c':'8'));
  for(let a=0;a<28;a++){const t=a/28*6.283;if(Math.sin(t)<-.3)pset(b,C+Math.cos(t)*18,C+Math.sin(t)*18,'g')}
  klSymbol(b,0,C-5,4,'h');klSymbol(b,1,5,C-6,'h');klSymbol(b,2,C-5,C+8,'q');klSymbol(b,3,C+6,C-5,'h');
  prect(b,C-3,C-3,6,6,'a');prect(b,C-2,C-2,4,4,'9');pset(b,C,C,'b');
  return b;
}
// Нерухома позначка над кільцем: читають знак під нею.
function klMarkArt(){const b=pbuf(44,44);ppoly(b,[[18,0],[26,0],[22,5]],'i');pline(b,18,0,26,0,'j');return b}
function klGearArt(){
  const b=pbuf(16,16),C=8;
  for(let a=0;a<8;a++){const t=a/8*6.283;prect(b,C+Math.cos(t)*6-1,C+Math.sin(t)*6-1,2,2,'p')}
  polyFill(b,Array.from({length:16},(_,a)=>[C+Math.cos(a/16*6.283)*5,C+Math.sin(a/16*6.283)*5]),(x,y)=>pset(b,x,y,'a'));
  prect(b,C-1,C-1,2,2,'8');pset(b,C-3,C-3,'q');return b;
}
// Замальовка ключа для нотаток: голівка з маяком, три уступи борідки.
function keeperKeySketch(){
  const b=pbuf(36,22);b.ng=1;polyFill(b,Array.from({length:14},(_,a)=>[9+Math.cos(a/14*6.283)*7,11+Math.sin(a/14*6.283)*7]),(x,y)=>pset(b,x,y,'9'));
  prect(b,8,7,2,8,'g');pset(b,8,6,'h');prect(b,16,10,18,3,'9');prect(b,26,13,2,3,'9');prect(b,29,13,2,5,'9');prect(b,32,13,2,7,'9');return b;
}
ICO.kbook=['............','.cccccccccc.','.c9bbbbbbbc.','.c9b77777bc.','.c9bbbbbbbc.','.c9b7777bbc.','.c9bbbbbbbc.','.c9b777bbbc.','.c9bbbbbbbc.','.cccccccccc.','...dd.......','...d........'];
// Сцена зали: відсування стіни після правильної перевірки (одна анімація; reduced motion — одразу кінцевий стан).
function hallScenery(p){
  const age=Date.now()-KL_FX.openAt;
  if(!p.open||!KL_FX.openAt||age>=KL_OPEN_MS)return '';
  return `<img class="kl-wall-slide" data-sk="kl-slide" data-sig="kl-slide" src="${pxURL('kl:wallclosed',()=>HI(hallWallArt)(0))}" style="--kl-age:-${age}ms;${PCT(214,52,48,46,LZW,LZH)};z-index:130" alt="" aria-hidden="true">`;
}
function keeperStairsBg(){
  const b=pbuf(LZW,LZH,'0');
  for(let row=0;row<19;row++)for(let x=-(row%2)*10;x<LZW;x+=20){prect(b,x+1,row*8+1,18,6,hh2(x,row)<.5?'8':'9')}
  for(let i=0;i<7;i++){const y=60+i*13,w=180-i*14;prect(b,70+i*7,y,w,4,'9');prect(b,70+i*7,y,w,1,'a')}
  rampV(b,0,0,LZW,40,['1','8','8']);return b;
}
function keeperStepsArt(seen){const b=pbuf(60,24);for(let i=0;i<3;i++){prect(b,i*6,i*8,60-i*12,4,'a');prect(b,i*6,i*8,60-i*12,1,seen?'b':'q');prect(b,24,i*8+1,12-i*2,2,'b')}return b}
function keeperDoorArt(seen){const b=pbuf(40,56);ppoly(b,[[2,56],[2,8],[8,2],[32,2],[38,8],[38,56]],'9');ppoly(b,[[6,56],[6,10],[10,6],[30,6],[34,10],[34,56]],'c');
  for(let x=10;x<34;x+=6)pline(b,x,8,x,56,'8');for(const y of[16,40])prect(b,6,y,28,2,'p');pset(b,28,30,seen?'g':'a');return b}
