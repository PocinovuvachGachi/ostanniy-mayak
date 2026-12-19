/* Припливний грот (P4.7.6): природна печера під скелями берега. Піксель-арт кодом у PAL.
   Рівень води — шар над об'єктами за чинним shoreTideLevel (ступені 0…1); водойма й затоплений прохід — завжди з водою.
   Знак хранителів на плиті — та сама drawKeeperSign із кабінету (P4.7.5), не перемальований. */
const GROT_WATER_HIGH=76,GROT_WATER_LOW=128;
const grotWaterY=lvl=>Math.round(GROT_WATER_HIGH+(GROT_WATER_LOW-GROT_WATER_HIGH)*lvl);
// Щілина між скелями на березі (сцена берега 288×120): до відкриття — вузька, після — темний прохід.
function grotCrackArt(open){
  const b=pbuf(26,16);
  ppoly(b,[[0,16],[2,6],[6,2],[11,1],[12,16]],'8');ppoly(b,[[13,16],[14,3],[19,0],[24,4],[26,16]],'9');
  pline(b,2,7,6,2,'a');pline(b,14,3,19,0,'a');pline(b,19,0,24,4,'b');
  for(let i=0;i<14;i++){pset(b,1+Math.floor(hh2(i,4)*10),6+Math.floor(hh2(i,5)*9),'1');pset(b,14+Math.floor(hh2(i,6)*11),4+Math.floor(hh2(i,7)*11),'8')}
  // Щілина: темна смуга між каменями.
  for(let y=4;y<16;y++){const w=open?(y>8?3:2):1;prect(b,12,y,w,1,'0');if(open&&y>10)pset(b,12+w,y,'1')}
  // Мокрий низ: водорості й темна смуга води, що відступила.
  for(let x=0;x<26;x++){pset(b,x,15,x%3?'k':'3');if(hh2(x,9)<.45)pset(b,x,14,'k')}
  return b;
}
function grotShoreHS(W,H){
  if(grotSeamVisible())return ob('grot:seam','grotSeam','',obURL('grot:crack',()=>HI(grotCrackArt)(false)),200,106,W,H,'Оглянути смугу солі','<b>Біла смуга на камені</b><br>Слід моря обривається між двома скелями.');
  if(!grotCrackVisible())return '';
  return ob('grot:crack','grotLook','',obURL('grot:crack',()=>HI(grotCrackArt)(false)),200,106,W,H,'Оглянути щілину між скелями','<b>Щілина між скелями</b><br>На відпливі між каменями біля води темніє вузький прохід.');
}
/* ---- тло: скеля, виступ, чаша водойми, полиця, тесаний прохід; без моря ---- */
function grottoBg(){
  const b=pbuf(LZW,LZH,'1'),R=rng(7606);
  // Шари скелі: похилі пласти, між ними темні шви; на гранях — світліші плями.
  for(let y=0;y<LZH;y++)for(let x=0;x<LZW;x++){
    const v=y+Math.sin(x/23)*4+Math.sin(x/7+y/11)*1.2+x*.06,band=Math.floor(v/9),f=v-band*9,sp=hh2(x,y);
    pset(b,x,y,f<.8?'0':f<1.8?(hh2(band,x>>4)<.55?'2':'1'):sp<.05?'0':sp>.97?'2':'1');
  }
  for(let i=0;i<26;i++){let x=Math.floor(R()*LZW),y=Math.floor(R()*90);for(let k=0;k<6+R()*8;k++){pset(b,x,y,'0');x+=R()<.5?1:0;y+=1}}
  // Склепіння темніше вгорі; кілька сталактитів.
  for(let y=0;y<16;y++)for(let x=0;x<LZW;x++)if(hh2(x,y)<(16-y)/18)pset(b,x,y,'0');
  for(const [x,l] of [[78,9],[104,6],[188,11],[232,7],[262,9]]){for(let y=0;y<l;y++){prect(b,x-Math.max(0,(l-y)/4),y,1+Math.max(0,(l-y)/2),1,y<l-2?'2':'3')}}
  // Отвір входу: денне світло знадвору.
  polyFill(b,[[18,46],[22,10],[34,2],[50,4],[60,16],[62,46]],(x,y)=>pset(b,x,y,y<14?'5':y<28?'4':'3'));
  // Сухий виступ біля входу.
  polyFill(b,[[0,50],[110,50],[118,58],[112,64],[0,64]],(x,y)=>pset(b,x,y,y<52?'a':y<56?'9':'8'));
  for(let i=0;i<40;i++)pset(b,Math.floor(R()*108),52+Math.floor(R()*10),'a');
  // Схил від виступу до дна й дно гроту.
  polyFill(b,[[0,64],[112,64],[124,100],[320,100],[320,150],[0,150]],(x,y)=>pset(b,x,y,hh2(x,y)<.3?'9':'8'));
  for(let i=0;i<160;i++){const x=Math.floor(R()*LZW),y=100+Math.floor(R()*50);pset(b,x,y,R()<.5?'a':'9')}
  // Нижня кам'яна полиця.
  prect(b,196,108,72,4,'a');prect(b,196,112,72,8,'9');pline(b,196,120,267,120,'8');
  // Чаша водойми: камінь довкола, вода всередині завжди.
  hiRect(b,GROT_POOL.x-4,GROT_POOL.y-3,GROT_POOL.w+8,GROT_POOL.h+6,(i,j,x,y)=>{
    const u=((x-GROT_POOL.x-GROT_POOL.w/2)/(GROT_POOL.w/2+4))**2+((y-GROT_POOL.y-GROT_POOL.h/2)/(GROT_POOL.h/2+3))**2;
    if(u>1)return '';if(u>.78)return 'a';return y<GROT_POOL.y+5?'3':hh2(i>>1,j)<.08?'4':'2'});
  // Гладка плита зі стертими борознами — природна зачіпка напису (видно завжди).
  polyFill(b,[[210,50],[218,47],[254,48],[262,52],[261,88],[212,90]],(x,y)=>pset(b,x,y,hh2(x>>2,y>>2)<.12?'1':'2'));pline(b,218,47,254,48,'3');
  for(let i=0;i<9;i++){const x=214+i*5;pline(b,x,54+(i%3),x+2,54+(i%3),'1');pline(b,x+1,74+(i%2),x+3,74+(i%2),'1')}
  // Тесаний прохід праворуч: арка з блоків, усередині вода під самим склепінням.
  hiRect(b,284,68,36,82,(i,j,x,y)=>{
    const cx=302,inner=((x-cx)/13)**2+((y-90)/20)**2<1||y>=90&&Math.abs(x-cx)<13;
    const outer=((x-cx)/18)**2+((y-86)/20)**2<1||y>=86&&Math.abs(x-cx)<18;
    if(inner)return y<84?'0':hh2(i,j>>1)<.1?'3':'2';
    if(outer){const row=Math.floor((y-66)/5),col=Math.floor((x-284+(row%2)*3)/6);return (y-66)%5===0||(x-284+(row%2)*3)%6===0?'8':hh2(col,row)<.5?'a':'9'}
    return '';});
  // Природні краї: темні кути.
  for(let y=0;y<LZH;y++)for(let x=0;x<10;x++)if(hh2(x,y)<(10-x)/12)pset(b,LZW-1-x,y,'0');
  return b;
}
// Вода гроту — окремий шар над об'єктами: те, що під рівнем, видно крізь неї тьмяно.
function grotWaterArt(lvl){
  const y0=grotWaterY(lvl),b=pbuf(LZW,LZH-y0+1);
  for(let y=0;y<b.h;y++)for(let x=0;x<LZW;x++){
    if(y0+y<64&&x<112)continue;
    pset(b,x,y,y===0?(hh2(x>>2,0)<.5?'5':'4'):y<3?'3':hh2(x>>1,y)<.06?'3':'2');
  }
  return b;
}
function grottoScenery(p){
  const lvl=shoreTideLevel(tidePhase()),y0=grotWaterY(lvl);
  const deco=(k,url,x,y,w,h,cls,z)=>`<img class="grot-deco ${cls||''}" data-sk="${k}" data-sig="${k}:${hsh(url)}:${cls||''}" src="${url}" alt="" aria-hidden="true" style="${PCT(x,y,w,h,LZW,LZH)};z-index:${z}">`;
  let h='';
  // Водорості світяться природно; без світла — помітніше (css).
  h+=`<span class="grot-glow" data-sk="grot-glow" data-sig="glow" aria-hidden="true" style="${PCT(168,44,32,48,LZW,LZH)}"></span>`;
  // Силуети риб у водоймі: на повній — повільна тінь біля дна, на відпливі — срібні спинки.
  const fishLow=tideLow();
  h+=deco('grot-fish',pxURL('grot:fish:'+Number(fishLow),()=>HI(grotFishArt)(fishLow)),GROT_POOL.x+20,GROT_POOL.y+12,32,10,'grot-swim'+(fishLow?' grot-silver':''),118+GROT_POOL.y);
  // Краплі зі склепіння.
  for(const [i,x] of [[0,128],[1,236]])h+=`<i class="grot-drip d${i}" data-sk="grot-drip${i}" data-sig="drip${i}" aria-hidden="true" style="left:${(x/LZW*100).toFixed(2)}%;top:${(18/LZH*100).toFixed(2)}%"></i>`;
  if(p.mark)h+=deco('grot-mark',pxURL('grot:mark',()=>HI(grotMarkArt)()),60,30,26,9,'',61);
  h+=deco('grot-water',pxURL('grot:water:'+lvl,()=>HI(grotWaterArt)(lvl)),0,y0,LZW,LZH-y0+1,'grot-water',300);
  return h;
}
function grotExitArt(){
  const b=pbuf(30,36);
  ppoly(b,[[0,36],[2,10],[10,1],[22,0],[29,8],[30,36]],'9');
  polyFill(b,[[4,36],[6,12],[12,5],[20,4],[26,11],[26,36]],(x,y)=>pset(b,x,y,y<14?'6':y<24?'5':'4'));
  for(let i=0;i<6;i++)pline(b,6+i*3,30-i,9+i*3,30-i,'3');
  return b;
}
function grotLedgeArt(seen){
  const b=pbuf(40,14);
  for(let i=0;i<7;i++){const x=i*6-1,h=5+(i*5)%6;polyFill(b,[[x,14],[x+1,14-h],[x+5,13-h],[x+6,14]],(px,py)=>pset(b,px,py,py<14-h+1.5?'b':i%2?'a':'9'))}
  pline(b,0,13,39,13,'8');if(seen)pline(b,1,12,38,12,'b');return b;
}
function grotChalkArt(taken){
  const b=pbuf(20,13);
  ppoly(b,[[0,13],[2,8],[8,6],[15,7],[20,13]],'9');pline(b,2,8,8,6,'a');pline(b,8,6,15,7,'a');
  if(taken){prect(b,6,7,8,2,'6');pset(b,5,8,'5');pset(b,14,8,'5');return b}
  ppoly(b,[[5,9],[6,4],[10,1],[14,3],[15,9]],'7');pline(b,6,4,10,1,'7');pset(b,11,5,'6');pset(b,8,7,'6');pline(b,5,9,15,9,'5');
  return b;
}
function grotMarkArt(){
  const b=pbuf(26,9);
  pline(b,0,6,25,6,'7');pline(b,0,7,25,7,'6');
  for(const x of [0,12,25])pline(b,x,3,x,8,'7');
  pline(b,10,3,12,1,'7');pline(b,12,1,14,3,'7');
  return b;
}
function grotMineralArt(seen){
  const b=pbuf(34,16);
  for(let i=0;i<5;i++){let x=2+i*7,y=1+(i%2)*3;for(let k=0;k<6;k++){const nx=x+(hh2(i,k)<.5?1:2),ny=y+2;pline(b,x,y,nx,ny,k%2?'6':'5');x=nx;y=ny}}
  for(let i=0;i<10;i++)pset(b,1+Math.floor(hh2(i,2)*32),1+Math.floor(hh2(i,3)*14),'7');
  if(seen)pset(b,17,8,'h');return b;
}
function grotAlgaeArt(seen){
  const b=pbuf(18,34);
  for(let i=0;i<7;i++){let x=1+i*2.6;for(let y=0;y<34;y+=2){x+=hh2(i,y)<.5?-.5:.5;pset(b,x,y,y%6?'l':'k');pset(b,x,y+1,'k')}}
  if(seen)pset(b,8,2,'7');return b;
}
function grotPoolArt(seen){
  const b=pbuf(GROT_POOL.w,GROT_POOL.h);
  hiRect(b,0,0,GROT_POOL.w,GROT_POOL.h,(i,j,x,y)=>{
    const u=((x-GROT_POOL.w/2)/(GROT_POOL.w/2))**2+((y-GROT_POOL.h/2)/(GROT_POOL.h/2))**2;
    if(u>1)return '';if(u>.82)return hh2(i>>1,j>>1)<.5?'9':'a';return y<6?'3':hh2(i>>2,j)<.05?'4':'';});
  if(seen)pline(b,24,6,48,6,'5');return b;
}
function grotFishArt(silver){
  const b=pbuf(32,10),c=silver?'6':'1',d=silver?'7':'0';
  for(const [x,y,s0] of [[2,3,1],[18,5,.8]]){
    hiRect(b,x,y,10*s0,4*s0,(i,j,px,py)=>((px-x-5*s0)/(5*s0))**2+((py-y-2*s0)/(2*s0))**2<=1?(py<y+1.4*s0?d:c):'');
    pline(b,x+10*s0,y+2*s0,x+12*s0,y,c);pline(b,x+10*s0,y+2*s0,x+12*s0,y+4*s0,c);
  }
  return b;
}
function grotRodArt(bite){
  const b=pbuf(18,36);
  pline(b,2,35,15,2,'d');pline(b,3,35,16,2,'c');pline(b,15,2,16,20,'6');
  ppoly(b,[[0,30],[6,28],[8,36],[0,36]],'9');return b;
}
function grotShelfArt(){
  const b=pbuf(72,14);
  prect(b,0,0,72,3,'a');prect(b,0,3,72,10,'9');pline(b,0,13,71,13,'8');
  for(let i=0;i<14;i++)pset(b,2+Math.floor(hh2(i,8)*68),1+Math.floor(hh2(i,9)*2),'b');
  return b;
}
function grotStepsArt(){
  const b=pbuf(12,38);
  ppoly(b,[[0,0],[5,0],[12,38],[4,38]],'8');
  for(let i=0;i<6;i++){const y=i*6.5,x=i*1.3;prect(b,x,y,6,3,'9');pline(b,x,y,x+5,y,'b');if(i%2)pset(b,x+1,y+2,'k')}
  return b;
}
function grotStonesArt(taken){
  const b=pbuf(18,10);
  for(const [x,y,w] of [[0,5,5],[5,6,4],[10,4,5],[14,6,4],[3,2,4]])polyFill(b,[[x,y+3],[x+1,y],[x+w-1,y],[x+w,y+3]],(px,py)=>pset(b,px,py,py<y+1?'a':'9'));
  if(!taken){hiRect(b,7,0,6,5,(i,j,px,py)=>((px-10)/3)**2+((py-2.5)/2.5)**2<=1?(Math.floor(px*2)%2?'a':'b'):'');pset(b,10,4,'9')}
  return b;
}
function grotCrystalArt(){
  const b=pbuf(10,10);
  ppoly(b,[[2,10],[3,3],[5,0],[7,3],[8,10]],'6');pline(b,5,0,5,10,'7');pline(b,3,3,5,0,'7');pset(b,6,5,'q');pset(b,4,7,'5');
  ppoly(b,[[0,10],[1,6],[2,10]],'5');ppoly(b,[[8,10],[9,7],[10,10]],'5');
  return b;
}
/* Плита знаків: два ряди нерозшифрованих контурів; в нижньому ряду — знак кабінету (drawKeeperSign). */
function grotSigns(b,ox,oy,c,dim){
  const g=(pts)=>{for(let i=1;i<pts.length;i++)pline(b,ox+pts[i-1][0],oy+pts[i-1][1],ox+pts[i][0],oy+pts[i][1],c)};
  const arc=(cx,cy,r,a0,a1,n=8)=>g(Array.from({length:n+1},(_,i)=>{const a=a0+(a1-a0)*i/n;return[cx+Math.cos(a)*r,cy+Math.sin(a)*r]}));
  const dot=(x,y)=>pset(b,ox+x,oy+y,dim||c);
  // Верхній ряд: чотири незрозумілі контури без схожості на літери.
  arc(6,9,5,Math.PI,2*Math.PI);g([[6,4],[6,1]]);g([[2,6],[0,4]]);g([[10,6],[12,4]]);dot(6,7);
  g([[15,2],[19,6],[23,2]]);g([[15,7],[19,11],[23,7]]);dot(19,13);
  arc(31,7,4,0,1.6*Math.PI,10);arc(31,7,1.6,0,1.6*Math.PI,5);
  g([[38,6],[46,6]]);g([[39,6],[38,10]]);g([[42,6],[43,2]]);g([[45,6],[44,10]]);dot(42,10);
  // Нижній ряд: три цятки під дугою, знак кабінету, гребінь із хвилею.
  arc(7,27,5,1.1*Math.PI,1.9*Math.PI);dot(4,27);dot(7,29);dot(10,27);
  drawKeeperSign(b,ox+15,oy+17,.13,c,dim||c);
  g([[36,22],[38,20],[40,22],[42,20],[44,22]]);g([[36,27],[44,27]]);for(const x of [37,40,43])g([[x,27],[x,30]]);
}
function grotInscArt(){
  const b=pbuf(56,46);
  polyFill(b,[[2,4],[10,1],[46,2],[54,6],[53,42],[4,44]],(x,y)=>pset(b,x,y,'2'));pline(b,10,1,46,2,'3');
  grotSigns(b,3,4,'5','4');
  return b;
}
// Замальовка для нотаток: папір і знаки чорнилом (без відтінку доби).
function grotInscSketch(){
  const b=pbuf(64,46);b.ng=1;
  prect(b,0,0,64,46,'b');pline(b,0,45,63,45,'a');pline(b,63,0,63,45,'a');
  grotSigns(b,5,5,'c','8');
  return b;
}
function grotPassageArt(seen){
  const b=pbuf(38,84);
  hiRect(b,0,0,38,84,(i,j,x,y)=>{
    const cx=20,outer=((x-cx)/18)**2+((y-20)/20)**2<1||y>=20&&Math.abs(x-cx)<18;
    const inner=((x-cx)/13)**2+((y-24)/20)**2<1||y>=24&&Math.abs(x-cx)<13;
    if(inner)return y<18?'0':'';
    if(!outer)return '';
    const row=Math.floor(y/5),sh=(row%2)*3;return y%5===0||(x+sh)%6<1?'8':hh2(Math.floor((x+sh)/6),row)<.5?'a':'9';});
  if(seen)pline(b,8,4,30,4,'b');return b;
}
