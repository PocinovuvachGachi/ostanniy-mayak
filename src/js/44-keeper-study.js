/* Кімната за дверима (P4.7.5): занедбаний кабінет хранителів — кладка, пил, старе дерево, потемнілі прилади, папери.
   Піксель-арт кодом у PAL. Знак таблички — одна функція drawKeeperSign для таблички, замальовки й креслення. */
// Знак за погодженим ескізом (референс 280×185): ромб M140 25 L204 92 L140 159 L76 92 Z; вісь M140 48 V136;
// двосхилий контур M104 112 V91 L140 64 L176 91 V112; відгалуження M95 92 H76 і M185 92 H204; точка cx140 cy100 r10.
function drawKeeperSign(b,ox,oy,sc,c,dot){
  const P=(x,y)=>[ox+(x-76)*sc,oy+(y-25)*sc],L=(a,b2,c2,d)=>{const p=P(a,b2),q=P(c2,d);pline(b,Math.round(p[0]),Math.round(p[1]),Math.round(q[0]),Math.round(q[1]),c)};
  L(140,25,204,92);L(204,92,140,159);L(140,159,76,92);L(76,92,140,25);
  L(140,48,140,136);
  L(104,112,104,91);L(104,91,140,64);L(140,64,176,91);L(176,91,176,112);
  L(95,92,76,92);L(185,92,204,92);
  const [cx,cy]=P(140,100),r=Math.max(1,10*sc);
  polyFill(b,Array.from({length:12},(_,a)=>[cx+Math.cos(a/12*6.283)*r,cy+Math.sin(a/12*6.283)*r]),(x,y)=>pset(b,x,y,dot||c));
}
// Окрема замальовка знака (нотатки): папір і знак чорнилом; size — ширина в пікселях.
function keeperSignArt(size){
  const sc=size/128,w=Math.ceil(128*sc)+6,h=Math.ceil(134*sc)+6,b=pbuf(w,h);b.ng=1; // папір: без відтінку доби
  prect(b,0,0,w,h,'b');pline(b,0,h-1,w,h-1,'a');pline(b,w-1,0,w-1,h,'a');
  drawKeeperSign(b,3,3,sc,'c','8');return b;
}
function kstudyBg(){
  const b=pbuf(LZW,LZH,'8');
  for(let row=0;row<15;row++){const y=row*8,off=(row%2)*9;
    for(let x=-off;x<LZW;x+=18){const n=hh2(x+row*5,row);prect(b,x+1,y+1,16,6,n<.3?'8':n<.75?'9':'a');if(n>.85)pline(b,x+2,y+1,x+12,y+1,'a')}}
  // Балка під стелею й павутиння в кутах.
  prect(b,0,0,LZW,6,'c');pline(b,0,6,LZW,6,'0');for(let x=0;x<LZW;x+=40)prect(b,x,0,4,7,'d');
  for(const [x0,dir] of [[0,1],[LZW-1,-1]])for(let i=0;i<14;i++){pset(b,x0+dir*i,7+i,'6');pset(b,x0+dir*(i>>1),7+i,'5');if(i%4===0)pline(b,x0,7+i,x0+dir*i,7,'5')}
  // Дерев'яна підлога з пилом.
  for(let y=112;y<LZH;y++)for(let x=0;x<LZW;x++)pset(b,x,y,(Math.floor((y-112)/6))%2?'c':'d');
  for(let y=112;y<LZH;y+=6)pline(b,0,y,LZW,y,'8');
  for(let i=0;i<220;i++){const x=Math.floor(hh2(i,3)*LZW),y=112+Math.floor(hh2(i,9)*38);pset(b,x,y,'a')}
  // Темніші краї кімнати.
  for(let y=0;y<LZH;y++)for(let x=0;x<14;x++)if(hh2(x,y)<(14-x)/16){pset(b,x,y,'0');pset(b,LZW-1-x,y,'0')}
  // Підставка приладу з тьмяною табличкою (видно й без світла; світло лише виявляє її як деталь).
  prect(b,178,102,40,10,'c');pline(b,178,102,217,102,'d');prect(b,192,104,12,6,'9');pset(b,193,105,'a');
  return b;
}
function kstudyExitArt(){const b=pbuf(30,40);ppoly(b,[[2,40],[2,8],[8,2],[22,2],[28,8],[28,40]],'9');ppoly(b,[[6,40],[6,10],[10,6],[20,6],[24,10],[24,40]],'0');
  for(let i=0;i<4;i++)prect(b,7+i*2,30-i*7,16-i*4,2,'a');return b}
function kstudyShelfArt(seen,lowTaken){
  const b=pbuf(46,86);prect(b,0,0,46,86,'c');prect(b,2,2,42,82,'8');pline(b,0,0,45,0,'d');pline(b,0,0,0,85,'d');
  const C=['i','k','e','o','t','d','n','3'];
  for(let r=0;r<4;r++){const y=4+r*20;prect(b,2,y+16,42,2,'d');
    for(let x=3,i=0;x<42;i++){const w=2+((i+r)%3),h=10+((i*7+r)%6);
      if(r===1&&i===4&&s.odd.kreg){x+=5;continue}
      if(r===3&&i===2&&lowTaken){x+=6;continue}
      prect(b,x,y+16-h,w,h,C[(i*3+r)%C.length]);pset(b,x,y+16-h,'a');x+=w+(i%4===3?2:0)}}
  for(let i=0;i<40;i++)pset(b,2+Math.floor(hh2(i,1)*42),Math.floor(hh2(i,2)*84),'a');
  if(seen)pline(b,1,1,44,1,'e');return b}
// Стара карта на стіні: папір, обриси суходолу (за чинною мапою гри), пунктири й незрозумілі позначки, кнопки.
function kstudyMapArt(seen){
  const b=pbuf(50,34);prect(b,0,0,50,34,'b');prect(b,1,1,48,32,'m');pline(b,0,33,49,33,'n');
  const L=kstudyLand();for(let y=0;y<30;y++)for(let x=0;x<46;x++){const l=L(x/46*160,y/30*108);if(l&&(!L((x-1)/46*160,y/30*108)||!L(x/46*160,(y-1)/30*108)))pset(b,2+x,2+y,'c')}
  for(let i=0;i<6;i++)pset(b,22+i*2,28-i*2,'n');
  for(const[x,y]of[[9,8],[38,6],[42,22]]){pset(b,x,y,'i');pset(b,x+1,y+1,'i');pset(b,x+1,y,'i');pset(b,x,y+1,'i')}
  for(const[x,y]of[[1,1],[48,1],[1,32],[48,32]])pset(b,x,y,'9');if(seen)pline(b,2,1,47,1,'h');return b}
let KS_LAND=null;
function kstudyLand(){
  if(!KS_LAND){const o=PK;PK=1;const all={};for(const k of Object.keys(LOC))all[k]=1;const m=mapBuf({disc:all,visited:{},boat:0,won:0,gnat:0});PK=o;KS_LAND=m}
  const m=KS_LAND;return(x,y)=>{x=Math.floor(x);y=Math.floor(y);if(x<0||y<0||x>=m.w||y>=m.h)return false;return !'234'.includes(m.p[y*m.w+x])};
}
// Замальовка карти в нотатках: обриси без назв, пунктири від маяка, кілька позначок без пояснень.
function kstudyMapSketch(){
  const W=160,H=108,b=pbuf(W,H);b.ng=1;prect(b,0,0,W,H,'b');
  const L=kstudyLand();
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){if(L(x,y)){if(!L(x-1,y)||!L(x+1,y)||!L(x,y-1)||!L(x,y+1))pset(b,x,y,'c');else if((x+y)%5===0)pset(b,x,y,'m')}else if((x*3+y*7)%41===0)pset(b,x,y,'a')}
  const [tx,ty]=MAPPT.tower;prect(b,tx-1,ty-4,3,5,'c');pset(b,tx,ty-5,'f');
  for(const [dx,dy,n] of [[1.6,-1,26],[-1.4,-.6,22],[.3,1,6]])for(let i=2;i<n;i+=2)pset(b,tx+dx*i,ty+dy*i,'n');
  for(const[x,y,k]of[[57,28,'o'],[117,62,'x'],[150,98,'o'],[8,14,'x']]){if(k==='x'){pline(b,x-2,y-2,x+2,y+2,'i');pline(b,x+2,y-2,x-2,y+2,'i')}else for(let a=0;a<8;a++)pset(b,x+Math.round(Math.cos(a/8*6.283)*2.5),y+Math.round(Math.sin(a/8*6.283)*2.5),'i')}
  for(let i=0;i<W;i++){pset(b,i,0,'a');pset(b,i,H-1,'a')}for(let j=0;j<H;j++){pset(b,0,j,'a');pset(b,W-1,j,'a')}
  return b;
}
// Невідомий прилад: дерев'яна основа, темний металевий корпус, нахилені кільця з поділками, синювате скло з тріщиною, гніздо.
function kstudyDevice(b,ox,oy,sc,ink){
  const S=v=>v*sc,X=x=>ox+S(x),Y=y=>oy+S(y);
  const fill=(pts,c)=>ppoly(b,pts.map(([x,y])=>[X(x),Y(y)]),ink?null:c);
  if(!ink){fill([[2,50],[42,50],[44,58],[0,58]],'c');pline(b,X(2),Y(50),X(42),Y(50),'d');
    fill([[16,40],[28,40],[30,50],[14,50]],'9');pline(b,X(16),Y(40),X(28),Y(40),'q')}
  else{for(const[a,c2,d,e]of[[2,50,42,50],[42,50,44,58],[44,58,0,58],[0,58,2,50],[16,40,28,40],[28,40,30,50],[14,50,16,40]])pline(b,X(a),Y(c2),X(d),Y(e),'c')}
  // Кільця (еліпси під різними нахилами).
  const ring=(rx,ry,tilt,c,ticks)=>{for(let a=0;a<64;a++){const t=a/64*6.283,x=Math.cos(t)*rx,y=Math.sin(t)*ry,xx=x*Math.cos(tilt)-y*Math.sin(tilt),yy=x*Math.sin(tilt)+y*Math.cos(tilt);
    pset(b,X(22+xx),Y(22+yy),c);if(ticks&&a%8===0)pset(b,X(22+xx*1.12),Y(22+yy*1.12),c)}};
  ring(20,8,-.35,ink?'c':'e',1);ring(17,17,0,ink?'c':'a',1);ring(19,6,.6,ink?'c':'d',0);
  // Скло.
  if(!ink){polyFill(b,Array.from({length:16},(_,a)=>[X(22)+Math.cos(a/16*6.283)*S(8),Y(22)+Math.sin(a/16*6.283)*S(8)]),(x,y)=>pset(b,x,y,y<Y(19)?'5':y<Y(25)?'4':'3'));
    pset(b,X(19),Y(18),'7');pset(b,X(20),Y(17),'6')}
  else for(let a=0;a<24;a++)pset(b,X(22)+Math.cos(a/24*6.283)*S(8),Y(22)+Math.sin(a/24*6.283)*S(8),'3');
  pline(b,X(16),Y(17),X(22),Y(23),'0');pline(b,X(22),Y(23),X(24),Y(28),'0');
  // Гніздо.
  prect(b,X(31),Y(44),Math.max(2,S(5)),Math.max(2,S(4)),'0');pline(b,X(31),Y(44),X(36),Y(44),ink?'c':'a');
}
function kstudyDeviceArt(seen){const b=pbuf(44,58);kstudyDevice(b,0,0,1,false);if(seen)pset(b,4,51,'e');return b}
function kstudyDeviceSketch(){const b=pbuf(60,60);b.ng=1;prect(b,0,0,60,60,'b');kstudyDevice(b,8,0,.95,true);return b}
// Табличка: латунь із вибитим знаком (виявлена світлом — помітніша; оглянута — блищить).
function kstudyPlateArt(seen){const b=pbuf(16,9);prect(b,0,0,16,9,'c');prect(b,3,1,10,7,seen?'g':'e');pline(b,3,1,12,1,seen?'h':'g');
  drawKeeperSign(b,5,1.5,.045,'c','8');return b}
function kstudyWaxArt(seen){const b=pbuf(14,7);for(const[x,h]of[[1,4],[4,6],[7,3],[10,5]]){prect(b,x,0,2,h,seen?'h':'g');pset(b,x,h,'g')}return b}
function kstudyDeskArt(seen){
  const b=pbuf(50,40);prect(b,0,10,50,4,'d');pline(b,0,10,49,10,'e');prect(b,2,14,3,26,'c');prect(b,45,14,3,26,'c');prect(b,4,18,42,2,'c');
  for(const[x,y,w,h]of[[6,6,12,4],[16,7,10,3],[28,5,9,5]])prect(b,x,y,w,h,'7'),pline(b,x,y+h-1,x+w-1,y+h-1,'b');
  pline(b,8,7,14,7,'a');pline(b,30,6,35,6,'a');
  if(!seen){prect(b,18,6,9,4,'c');pline(b,18,6,26,6,'d')}
  prect(b,40,4,3,6,'h');pset(b,41,3,'0');prect(b,38,9,7,1,'g');prect(b,33,7,3,3,'0');pline(b,34,2,36,7,'a');
  return b}
function kstudyCabinetArt(seen){
  const b=pbuf(34,86);prect(b,0,0,34,86,'c');prect(b,2,2,30,82,'8');pline(b,0,0,33,0,'d');pline(b,16,2,16,84,'c');
  for(let r=0;r<3;r++){const y=8+r*26;prect(b,2,y+18,30,2,'c');
    for(const[x,h,c]of[[4,12,'p'],[8,8,'q'],[12,10,'a'],[19,12,'p'],[24,6,'q'],[28,9,'a']])prect(b,x,y+18-h,2,h,c);}
  pset(b,13,40,'e');pset(b,19,40,'e');
  if(seen){ppoly(b,[[17,2],[30,6],[30,82],[17,84]],'d');pline(b,17,2,30,6,'e')}
  else for(let y=4;y<84;y+=6)pset(b,24+(y%12?1:0),y,'5');
  return b}
// Ілюстрація документа «Незавершене креслення»: прилад і винесені частини, тонким чорнилом.
function kstudyDrawingArt(){
  const b=pbuf(96,72);b.ng=1;prect(b,0,0,96,72,'7');for(let y=6;y<72;y+=6)for(let x=0;x<96;x+=2)pset(b,x,y,'6');
  kstudyDevice(b,6,6,.95,true);
  // Винесені частини: кільце з поділками, скло, гніздо; деякі лінії обриваються (креслення не закінчене).
  for(let a=0;a<40;a++){const t=a/40*6.283;pset(b,76+Math.cos(t)*10,18+Math.sin(t)*4,'c');if(a%5===0)pset(b,76+Math.cos(t)*12,18+Math.sin(t)*5,'c')}
  for(let a=0;a<20;a++){const t=a/20*6.283;if(a<14)pset(b,76+Math.cos(t)*5,40+Math.sin(t)*5,'3')}
  prect(b,72,56,6,4,'c');pline(b,64,58,71,58,'a');pline(b,60,18,66,18,'a');pline(b,60,40,70,40,'a');
  for(const[x,y]of[[84,30],[86,48],[82,64]])pline(b,x,y,x+8,y,'a');
  return b}
Object.assign(ICO,{
  kdiary:['............','.ccccccccc..','.cdddddddc..','.cd77777dc..','.cdddddddc..','.cd7777ddc..','.cdddddddc..','.cd777dddc..','.cdddddddc..','.ccccccccc..','..h.........','..h.........'],
  kreg:['............','.ccccccccccc','.c9bbbbbbbbc','.c9b88888bbc','.c9bbbbbbbbc','.c9b8888bbbc','.c9bbbbbbbbc','.c9b88888bbc','.c9bbbbbbbbc','.c9bbbbbbbbc','.ccccccccccc','............'],
  kobs:['............','.33333333333','.3b77777777b','.3b7..4..77b','.3b7.4.4.77b','.3b74...4.7b','.3b77777777b','.3b7888877.b','.3b77777777b','.33333333333','............','............'],
  kdraw:['............','.77777777777','.7....c....7','.7..ccccc..7','.7.c.333.c.7','.7.c.3.3.c.7','.7.c.333.c.7','.7..ccccc..7','.7...c.c...7','.7.ccccccc.7','.77777777777','............']
});
