/* Ятері у дворі (P4.6.6c, #181): ряд конусних ятерів на піску біля води, у точній сітці буфера (як мешканці, 03b).
   До вдосконалення — потерта сіть сіро-бура, з дірками, розсохлі обручі. Після — свіже світле плетиво, просмолені
   обручі, вохряні поплавці з кори на мотузці й кілок із червоною ганчіркою. Світло зліва згори.
   Особливий улов — окремий об'єкт над рядом: ятір, у якому б'ється велика риба, і піднятий поплавець. */
const TRAP_SP=14;   // логічний крок між ятерями
// Один ятір: устя ліворуч, хвіст праворуч, вісь трохи піднімається до хвоста; ґрунт — рядок gy (точна сітка).
function trapUnit(b,ox,gy,up,seed,full){
  const L=15,R0=6,R1=1.6,hoops=[0,5,10];
  const r=x=>R0+(R1-R0)*x/L,cy=x=>gy-R0-.5+(R0-r(x))*.55;
  // сіть: тіньовий, основний і світлий тон; обручі: тінь, дерево, відблиск
  const tw=up?['L','M','N']:['V','W','L'],hp=up?['V','X','Y']:['W','L','M'];
  for(let x=-2;x<=L+3;x++)for(let y=0;y<=1;y++){const nx=(x-L/2)/(L/2+3);if(nx*nx+(y/1.4)**2<=1&&((x+y)&1))npcPut(b,ox+x,gy+y,'a')}
  for(let x=0;x<=L;x++){const c=cy(x),rr=r(x);for(let y=Math.floor(c-rr);y<=Math.ceil(c+rr);y++){
    const d=(y+.5-c)/rr;if(Math.abs(d)>1)continue;
    const X=ox+x,mesh=(X+y)%3===0||(X-y+300)%3===0;
    // потерта сіть: дірки, крізь які видно пісок
    if(!up&&x>1&&hh2((X>>1)*7+seed*13,(y>>1)*3)<.16){npcPut(b,X,y,mesh?'a':'9');continue}
    npcPut(b,X,y,mesh?(d<-.15?tw[2]:tw[1]):(d<.1&&((X+y)&1)?tw[1]:tw[0]))}}
  for(const hx of hoops){const rr=r(hx)+.3,c=cy(hx),rx=Math.max(1.2,rr*.34);
    for(let a=0;a<96;a++){const t=a/96*Math.PI*2,x=ox+hx+Math.cos(t)*rx,y=c+Math.sin(t)*rr;
      npcPut(b,x,y,Math.sin(t)>.35?hp[0]:Math.cos(t)<-.3||Math.sin(t)<-.6?hp[2]:hp[1])}}
  // устя: темний отвір і горловина-воронка всередині
  {const c=cy(0),ry=R0-1.2,rx=Math.max(1,ry*.3);for(let y=Math.ceil(c-ry);y<=Math.floor(c+ry);y++)for(let x=Math.floor(ox-rx);x<=ox+rx;x++)if(((x+.5-ox)/rx)**2+((y+.5-c)/ry)**2<=1)npcPut(b,x,y,'8');
    npcPut(b,ox,Math.round(c),tw[1]);npcPut(b,ox,Math.round(c)-1,tw[2])}
  // хвіст, зав'язаний мотузкою до кілка
  const tx=ox+L+1,ty=Math.round(cy(L));npcPut(b,tx,ty,hp[1]);npcLine(b,tx+1,ty,tx+3,ty+1,up?'M':'L');
  const kx=tx+4;npcLine(b,kx,gy+1,kx,gy-(up?10:7),'W');npcLine(b,kx+1,gy,kx+1,gy-(up?9:6),'X');
  if(up&&seed%2===0)npcStamp(b,kx+2,gy-9,['t.','vv','tv','.t']);
  // поплавець із кори над устям (лише вдосконалені)
  if(up){const fy=Math.round(cy(0)-R0-4);npcLine(b,ox,fy+2,ox,Math.round(cy(0)-R0),'M');npcStamp(b,ox-2,fy-1,['.wv.','wgwv','vwvv','.vv.'])}
  // особливий улов: велика срібна риба між обручами
  if(full){const c=Math.round(cy(6));npcStamp(b,ox+1,c-3,['...xxx.......','.xxu77xx...x.','x7u7777766xx6x','x0777776666x6x','.x66666666x.6x','..xx666xx...x.','....xxx.......'])}
}
// Ряд: 2/4/6 ятерів у шаховому порядку; up — вдосконалені Горпиною.
function trapsArt(g,up){
  const n=g===1?2:g===2?4:6,b=npcBuf(n*TRAP_SP+6,22);
  for(let i=0;i<n;i++){const ox=Math.round((i*TRAP_SP+2)*SK),gy=Math.round(((i%2)?20:15)*SK);trapUnit(b,ox,gy,up,i,false)}
  npcOutline(b,'x',(x,y)=>y<b.H-2);b.m=null;return b;
}
BLD3.traps=(g,up=trapsUpgraded())=>trapsArt(g,!!up);
BKEY.traps=()=>trapsUpgraded()?'u':'';
// Особливий улов: над рядом ятерів б'ється велика срібна риба — вигнута дугою, з бризками й колами на воді.
function trapCatchArt(){
  const b=npcBuf(26,18),cx=19,cy=13,ang=-.42,ca=Math.cos(ang),sa=Math.sin(ang),RX=11.5,RY=4.4;
  // кола на воді (нижня половина — під рибою)
  for(const[rx,ry,c,ph]of[[15,2.6,'T',0],[10,1.8,'U',1]])for(let a=0;a<120;a++){const t=a/120*Math.PI*2;if(Math.sin(t)<-.15||(a>>2)%3===ph)continue;
    npcPut(b,cx+Math.cos(t)*rx,23+Math.sin(t)*ry,c)}
  // тіло: еліпс, повернутий угору хвостом; світло зліва згори, темна спинка, світле черево
  const body=[];
  for(let y=0;y<b.H;y++)for(let x=0;x<b.W;x++){const dx=x+.5-cx,dy=y+.5-cy,u=dx*ca+dy*sa,v=-dx*sa+dy*ca;
    const taper=1-Math.max(0,u/RX)*.45,nx=u/RX,ny=v/(RY*taper);if(nx*nx+ny*ny>1)continue;
    npcPut(b,x,y,ny<-.45?(ny<-.75?'3':'4'):npcRamp(['5','6','7','u'],npcLit(nx*.8,ny*.9)+.15,x,y))}
  // хвіст (праворуч угорі) і плавець
  const P=(u,v)=>[cx+u*ca-v*sa,cy+u*sa+v*ca];
  {const[t0x,t0y]=P(RX-1,0),[t1x,t1y]=P(RX+5,-4),[t2x,t2y]=P(RX+5,4);
    npcPoly(b,[[t0x,t0y],[t1x,t1y],[(t1x+t2x)/2-.5,(t1y+t2y)/2],[t2x,t2y]],(x,y)=>((x+y)&1)?'4':'5')}
  {const[f0x,f0y]=P(-1,-RY+.3),[f1x,f1y]=P(3,-RY-2.2),[f2x,f2y]=P(4,-RY+.5);npcPoly(b,[[f0x,f0y],[f1x,f1y],[f2x,f2y]],()=>'4')}
  {const[ex,ey]=P(-RX+2.6,-1);npcPut(b,ex,ey,'x');npcPut(b,ex-1,ey-1,'u')}
  {const[gx,gy]=P(-RX+4.2,.4);npcLine(b,gx,gy-1.5,gx+.6,gy+1.6,'5')}  // зябра
  npcOutline(b,'x',(x,y)=>y<b.H-5);
  // бризки — без контуру
  for(const[x,y]of[[4,8],[6,4],[3,15],[9,1],[33,4],[36,9],[31,1],[7,19],[34,19]]){npcPut(b,x,y,'u');if((x+y)&1)npcPut(b,x+1,y,'U')}
  b.m=null;return b;
}
// Знак особливого улову у дворі: ятір з рибою над рядом, у воді. Та сама дія, що й кнопка в картці та списку.
const trapCatchVisible=()=>!!(s.b.traps&&trapCatch().pend);
function trapCatchHS(W,H){
  if(!trapCatchVisible())return '';
  const short=trapCatchShort(trapCatch().pend);
  return ob('trapcatch','trapCatch','',obURL('tcatch',trapCatchArt),Math.round(BANC.traps[0]+6),191,W,H,'Забрати особливий улов',
    '<b>Особливий улов</b><br>У ятері щось велике б’ється між обручами. Улов чекатиме, поки ти його забереш.'+(short?`<br>Кошик для риби повний: звільни місце ще для ${short} риби.`:''),
    {pulse:1,always:1,cls:'tcatch',inner:'<i class="bang">!</i>',z:400});
}
