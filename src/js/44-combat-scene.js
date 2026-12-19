/* ============ АРЕНА БОЮ ЯК СЦЕНА ============
   Замість сітки однакових кахлів — одна картинка місця в стилі сцен: пісок плямами, дошки трюму, плити,
   валуни з тінню, вода з глибиною й піною, рамка й притемнені краї. Клітинки поверх неї прозорі:
   видно лише, куди можна піти й кого вдарити. Надворі арена тоне в синяві ночі, як і сцени (градація GR);
   усередині (трюм, печера) — завжди напівтемрява, а світло несе герой. */
const ARK={pierv:{fl:'sand'},pierfog:{fl:'plank'},shore:{fl:'sand'},pools:{fl:'sand'},rack:{fl:'sand'},shoal:{fl:'sand'},spit:{fl:'sand',lt:1},isle:{fl:'sand'},shoreL:{fl:'sand'},
  yardA:{fl:'sand',col0:'brick'},bay:{fl:'mud'},hold:{fl:'plank',wall:'hull',in:1},store:{fl:'plank',wall:'barn',in:1},
  cave:{fl:'rock',wall:'cave',in:1},mine:{fl:'rock',wall:'cave',in:1},tower:{fl:'flag',wall:'brick',in:1},
  monastery:{fl:'flag',wall:'arch'},guard:{fl:'flag'},cliff:{fl:'heath'},fort:{fl:'heath'},bog:{fl:'bog'},heartL:{fl:'ice'},heartA:{fl:'ice'}};
const ARDK={N:'M',M:'L',L:'D',O:'N',u:'U',U:'T',T:'S',S:'R',R:'Q',Q:'P',P:'B',H:'G',G:'F',F:'E',E:'D',D:'x',Z:'s',r:'Z',s:'x',k:'s',l:'k',
  Y:'X',X:'W',W:'V',V:'x',o:'(',')':'o','(':'x',q:'p',p:'z',z:'D',C:'B',B:'A',A:'x',x:'x',8:'x',9:'8',a:'9',b:'a',c:'V',d:'c',e:'d',i:'t',t:'x',w:'v',v:'t'};
const arLt=c=>({M:'N',N:'O',L:'M',D:'E',E:'F',F:'G',G:'H',s:'Z',Z:'r',V:'W',W:'X',X:'Y',k:'l',p:'q',q:'H'}[c]||c);
const arDk=(c,n)=>{for(let k=0;k<(n||1);k++)c=ARDK[c]||c;return c};
/* підлога: колір у точці (x,y) арени */
function arFloor(fl,x,y,wet){
  if(fl==='sand'||fl==='mud'){const c=sandC(x,y,fl==='mud'?'L':wet?'M':'N');if(fl==='mud'){const v=vnz(x,y,9,41);if(v>.66)return v>.76?'D':'L'}return c}
  if(fl==='plank'){const row=Math.floor(y/5),sx=(row*37)%23,jt=((x+sx)%29===0);if(y%5===4||jt)return'V';if(jt||((x+sx)%29===1&&y%5===1))return'x';return woodC(x,y,WD,.44+(hh2(row,Math.floor((x+sx)/29))-.5)*.16,row)}
  if(fl==='rock'){const v=vnz(x,y,7,13)*.7+vnz(x,y,3,5)*.3;if(hh2(x,y)<.02)return'G';return v<.35?'D':v<.62?'E':'F'}
  if(fl==='flag'){const r=Math.floor(y/7),ox=(r%2)*5,cx=Math.floor((x+ox)/10);if(y%7===6||(x+ox)%10===9)return'D';const t=hh2(cx,r);if(hh2(x,y)<.04)return'E';return t<.3?'E':t<.8?'F':'G'}
  if(fl==='heath'){const v=vnz(x,y,8,7);if(v>.72)return hh2(x,y)<.35?')':'o';if(hh2(x,y)<.03)return'F';return v<.3?'s':v<.55?'Z':'r'}
  if(fl==='bog'){const v=vnz(x,y,6,17);if(v>.74)return hh2(x,y)<.4?'Q':'P';return v<.35?'s':v<.6?'Z':hh2(x,y)<.15?'l':'k'}
  if(fl==='ice'){const v=vnz(x,y,10,29);if(hh2(x>>1,y)<.012)return'F';return v<.3?'p':v<.65?'q':'H'}
  return'N'}
/* відстань від клітинки до суходолу (для глибини води) */
function arDepth(m){const H=m.length,W=m[0].length,D=m.map(r=>[...r].map(t=>t==='~'?99:0));let ch=1;while(ch){ch=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(D[y][x]===0)continue;let v=99;
  for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const yy=y+dy,xx=x+dx;if(yy<0||yy>=H||xx<0||xx>=W)continue;v=Math.min(v,D[yy][xx]+1)}if(v<D[y][x]){D[y][x]=v;ch=1}}}return D}
function arenaBuf(a,m,G){const K=ARK[a]||{fl:AFL[a]||'sand'},H=m.length,W=m[0].length,C=24,q=C/16,P=v=>Math.round(v*q),b=pbuf(W*C,H*C),PW=W*C,PH=H*C,fl=K.fl,ind=!!K.in;
  const T=(x,y)=>x<0||y<0||x>=W||y>=H?'#':m[y][x],DP=arDepth(m),wallish=(x,y)=>T(x,y)==='#'&&ind&&(x===0||y===0||x===W-1||y===H-1);
  /* 1. підлога й вода */
  for(let y=0;y<PH;y++)for(let x=0;x<PW;x++){const cx=Math.floor(x/C),cy=Math.floor(y/C),t=T(cx,cy);
    if(t==='~'){const fx=x%C,fy=y%C;let near=99;for(const[dx,dy,dd]of[[1,0,C-fx],[-1,0,fx+1],[0,1,C-fy],[0,-1,fy+1]]){const n=T(cx+dx,cy+dy);if(n!=='~'&&n!=='#'||(n==='#'&&!ind&&cx+dx>=0&&cy+dy>=0&&cx+dx<W&&cy+dy<H))near=Math.min(near,dd)}
      const dep=Math.min(3,DP[cy][cx]-1+(near<99?0:.5)),R=fl==='ice'?['C','B','A','A']:['S','R','Q','P'],w=vnz(x,y*2.2,9,3);
      let c=R[Math.max(0,Math.min(3,Math.floor(dep+(w-.5)*.8)))];if(near<=2*q&&hh2(x,y)<.7-near/q*.25)c='u';else if(near<=4*q&&bay(x,y)<.35)c=fl==='ice'?'G':'T';
      else if(w>.7&&(y%4===0)&&hh2(x>>2,y)<.5)c=fl==='ice'?'C':'T';pset(b,x,y,c);continue}
    let wet=0;if(fl==='sand'){for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]])if(T(cx+dx,cy+dy)==='~'){const fx=x%C,fy=y%C,dd=dx>0?C-fx:dx<0?fx+1:dy>0?C-fy:fy+1;if(dd<=5*q)wet=1}}
    pset(b,x,y,arFloor(fl,x,y,wet||t==='v'))}
  /* 2. вихід: стежка й світлі стрілки */
  for(let cy=0;cy<H;cy++)for(let cx=0;cx<W;cx++)if(T(cx,cy)==='E'){const x0=cx*C,y0=cy*C;for(let y=2;y<C-2;y++)for(let x=0;x<C;x++)if(hh2(x0+x,y0+y)<.45)pset(b,x0+x,y0+y,arLt(pget(b,x0+x,y0+y)));
    // Стрілки дивляться назовні: ліворуч (усі фіксовані арени), або до свого краю у згенерованих.
    const dir=cx===0?'L':cx===W-1?'R':cy===0?'T':cy===H-1?'B':'L';
    for(const o of[3,8])for(let i=0;i<P(4);i++){const a=P(o)+i,p1=P(4)+i,p2=P(11)-i;
      if(dir==='L'){pset(b,x0+a,y0+p1,'u');pset(b,x0+a,y0+p2,'u')}else if(dir==='R'){pset(b,x0+C-1-a,y0+p1,'u');pset(b,x0+C-1-a,y0+p2,'u')}
      else if(dir==='T'){pset(b,x0+p1,y0+a,'u');pset(b,x0+p2,y0+a,'u')}else{pset(b,x0+p1,y0+C-1-a,'u');pset(b,x0+p2,y0+C-1-a,'u')}}}
  if(G)arenaDeco(b,m,G,C,q,T);
  // Намальовані пасма є саме на клітинці з підвищеною ціною руху.
  for(let cy=0;cy<H;cy++)for(let cx=0;cx<W;cx++)if(T(cx,cy)==='v'){
    const x0=cx*C,y0=cy*C;
    for(const [x,y,n] of [[4,9,4],[8,13,5],[12,8,4],[12,13,3]]){
      pline(b,x0+P(x),y0+P(y),x0+P(x+1),y0+P(y-n),'Z');
      pset(b,x0+P(x+1),y0+P(y-n),'r')}}

  /* 3. тіні від валунів і ящиків */
  for(let cy=0;cy<H;cy++)for(let cx=0;cx<W;cx++){const t=T(cx,cy);if((t!=='#'||wallish(cx,cy))&&t!=='+')continue;const x0=cx*C+P(4),y0=cy*C+P(9);
    for(let y=0;y<P(10);y++)for(let x=0;x<C;x++){if(((x/q-8)/8)**2+((y/q-5)/4.2)**2>1)continue;const px=x0+x,py=y0+y;if(px>=PW||py>=PH)continue;const tt=T(Math.floor(px/C),Math.floor(py/C));if(tt==='~'||tt==='#')continue;if(bay(px,py)<.7)pset(b,px,py,arDk(pget(b,px,py)))}}
  /* 4. стіни, валуни, колони, ящики */
  for(let cy=0;cy<H;cy++)for(let cx=0;cx<W;cx++){const t=T(cx,cy),x0=cx*C,y0=cy*C;
    if(t==='#'&&(wallish(cx,cy)||(K.col0&&cx===0))){const wt=K.col0&&cx===0?K.col0:K.wall;const lip=T(cx,cy+1)!=='#'&&cy<H-1;
      for(let y=0;y<C;y++)for(let x=0;x<C;x++){const X=x0+x,Y=y0+y;let c;
        if(wt==='hull'){c=(Y%5===4)?'x':woodC(X,Y,WD,.28+(hh2(Math.floor(Y/5),Math.floor(X/23))-.5)*.14,7);const rb=X%16;if(rb>=6&&rb<9)c=rb===6?'X':rb===8?'x':'W'}
        else if(wt==='barn'){const k=X%7;c=k===6?'V':k===0?'Y':hh2(X>>1,Y>>2)<.04?'W':'X';if(Y%24===20||Y%24===21)c=Y%24===20?'Y':'V'}
        else if(wt==='brick'){const r=Math.floor(Y/5),o=(r%2)*4;c=(Y%5===4||(X+o)%8===7)?'D':hh2(Math.floor((X+o)/8),r)<.5?'E':'F'}
        else{const v=vnz(X*.7,Y*1.5,5,23)*.65+vnz(X,Y,1.8,11)*.35;c=v<.28?'x':v<.62?'D':v<.8?'E':'F'}
        if(lip&&y>=C-3)c=y===C-1?'x':(wt==='hull'||wt==='barn'?(y===C-3?'Y':'X'):wt==='brick'?'F':hh2(X,Y)<.5?'E':'F');
        pset(b,X,Y,c)}continue}
    if(t==='m'){ // низькі острівці Мли: темний контур і холодні світлі крапки
      for(const [sx,sy,r] of [[5,11,3],[9,7,4],[12,11,2]])for(let y=0;y<C;y++)for(let x=0;x<C;x++){
        const d=((x/q-sx)/r)**2+((y/q-sy)/(r*.66))**2;
        if(d<=1)pset(b,x0+x,y0+y,d>.7?'D':hh2(x0+x,y0+y)<.19?'H':'F')
      }
      continue}
    if(t==='p'||t==='r'){ // поперечні дошки зі щілинами та діагональною тріщиною
      for(let y=P(2);y<C-P(2);y++)for(let x=P(2);x<C-P(2);x++){const ix=Math.floor(x/q),iy=Math.floor(y/q),seam=(iy-2)%4;
        let c=seam===3||ix===2||ix===13?'x':seam===0?'Y':woodC(x0+x,y0+y,WD,.2,5);
        if(t==='r'&&iy>=5&&iy<=10&&ix>5+iy%3&&ix<11-iy%2)c=iy===5||iy===10?'D':'x';
        else if(iy>=4&&iy<=9&&ix===8+(iy%3))c='x';
        if((ix===3||ix===12)&&seam===1)c='E';
        pset(b,x0+x,y0+y,c)}
      continue}
    if(t==='#'&&G&&G.zone==='wrecks'){arenaHullChunk(b,x0,y0,C,q,cx,cy,T);continue}
    if(t==='#'){const pillar=ind||K.wall==='arch';const rk=fl==='rock'||fl==='flag'||fl==='ice'?'G':'H';
      if(pillar&&(K.wall==='hull'||K.wall==='barn')){prect(b,x0+P(5),y0,P(6),C,'W');prect(b,x0+P(5),y0,P(2),C,'X');prect(b,x0+P(10),y0,P(1),C,'V');prect(b,x0+P(3),y0+C-P(3),P(10),P(3),'V');continue}
      if(pillar&&K.wall==='arch'){prect(b,x0+P(3),y0+P(1),P(10),C-P(1),'F');prect(b,x0+P(3),y0+P(1),P(3),C-P(1),'G');prect(b,x0+P(11),y0+P(1),P(2),C-P(1),'E');prect(b,x0+P(2),y0,P(12),P(2),'G');prect(b,x0+P(2),y0+C-P(2),P(12),P(2),'E');continue}
      for(let y=-P(4);y<C;y++)for(let x=0;x<C;x++){const X=x0+x,Y=y0+y;if(Y<0)continue;const nx=(x/q-7.5)/7.4,ny=(y/q-7)/(8.2+hh2(cx,cy)*1.5),r=nx*nx+ny*ny+(vnz(X,Y,3,cx*7+cy)-.5)*.35;if(r>1)continue;
        const l=-nx*.6-ny*.8+(vnz(X,Y,2,51)-.5)*.5;let c=l>.55?rk:l>.05?'F':l>-.45?'E':'D';if(r>.86)c='x';else if(fl==='heath'&&ny<-.3&&vnz(X,Y,2.5,3)>.62)c=hh2(X,Y)<.5?'r':'Z';else if(fl==='sand'&&ny>.35&&hh2(X,Y)<.08)c='u';pset(b,X,Y,c)}continue}
    if(t==='+'){const gk=G&&AGEN_HALF[G.zone],kind=gk?(gk==='nest'&&!(G.rank===3||hh2(cx,cy)<.4)?'pile':gk):ind||fl==='sand'||fl==='mud'?(hh2(cx,cy)<.5?'crate':'barrel'):fl==='bog'?'stump':'pile';
      if(kind==='nest'||kind==='net'){arenaHalfDeco(b,x0,y0,C,q,kind);continue}
      if(kind==='crate'){for(let y=0;y<C;y++)for(let x=1;x<C-1;x++){const X=x0+x,Y=y0+y,u=x/q,v=y/q;let c=v<5?(hh2(X,Y)<.15?'X':'Y'):(y%6===1?'W':'X');if(x===1||x===C-2||y===0||y===C-1)c='x';else if(v>=5&&v<5.7)c='V';else if(v>5&&(x===2||x===C-3))c='W';else if(v>5&&u>=7.2&&u<8.8)c='V';pset(b,X,Y,c)}pset(b,x0+P(3),y0+P(7),'G');pset(b,x0+P(12),y0+P(7),'G')}
      else if(kind==='barrel'){for(let y=0;y<C;y++)for(let x=P(2);x<C-P(2);x++){const X=x0+x,Y=y0+y,v=y/q,nx=(x/q-7.5)/5.4,lim=1-(y<P(2)||y>C-P(3)?.22:0);if(Math.abs(nx)>lim)continue;let c=Math.abs(nx)>lim-.14||y===0||y===C-1?'x':v<4?(Math.abs(nx)<.55?'X':'W'):nx<-.45?'Y':nx<.35?'X':'W';if((Math.floor(v)===5||Math.floor(v)===12)&&c!=='x')c='G';pset(b,X,Y,c)}}
      else if(kind==='stump'){for(let y=P(3);y<C-1;y++)for(let x=P(3);x<C-P(3);x++){const u=x/q,v=y/q,nx=(u-7.5)/4.5;if(Math.abs(nx)>1)continue;pset(b,x0+x,y0+y,v<6?(Math.hypot(u-7.5,v-4.5)<1.5?'X':'Y'):nx<0?'W':'V')}pline(b,x0+P(2),y0+C-2,x0+P(13),y0+C-2,'Z')}
      else for(const[ox,oy,r]of[[5,10,4],[11,10,3.6],[8,6,3.6]])for(let y=-P(4);y<P(5);y++)for(let x=-P(5);x<P(5);x++){const u=x/q,v=y/q;if((u/r)**2+(v/(r*.8))**2>1)continue;const l=-u*.5-v*.8;pset(b,x0+P(ox)+x,y0+P(oy)+y,l>1.5?'G':l>-1?'F':'E')}}}
  /* 5. притемнені краї (усередині — сильніше) */
  for(let y=0;y<PH;y++)for(let x=0;x<PW;x++){if(wallish(Math.floor(x/C),Math.floor(y/C)))continue;const e=Math.min(x,y,PW-1-x,PH-1-y)-(ind?C:0),R=(ind?14:12)*q;if(e>=R)continue;const f=Math.max(0,1-Math.max(0,e)/R)*(ind?.8:.7);
    if(bay(x,y)<f)pset(b,x,y,arDk(pget(b,x,y),f>.75?2:1))}
  if(ind)b.ng=1;else b.k=SK;return b}
// Кеш фону: карта + (для згенерованих) профіль і декоративний seed. Декор не змінює логіку клітинок.
const arenaURL=c=>{const m=c.map,G=c.gen&&arenaCbMetaOk(c.gen)?c.gen:null;return pxURL('ar3:'+c.a+':'+m.join('/')+(G?':g'+G.zone+G.rank+':'+G.deco:''),()=>arenaBuf(c.a,m,G))};
/* ---- P4.8.7.2: оформлення згенерованих арен за профілем (лише пікселі підлоги; укриття, вихід і загрози не перекриває) ---- */
const AGEN_HALF={pools:'pile',nests:'nest',mist:'pile',nets:'net'};// wrecks/stash — чинні ящики й бочки
function arenaHalfDeco(b,x0,y0,C,q,kind){const P=v=>Math.round(v*q);
  if(kind==='nest'){for(let y=P(5);y<P(13);y++)for(let x=P(2);x<P(14);x++){const u=(x/q-8)/6,v=(y/q-9)/3.6,r=u*u+v*v;if(r>1)continue;pset(b,x0+x,y0+y,r>.55?(hh2(x0+x,y0+y)<.5?'d':'c'):r>.3?'e':'8')}
    for(const[ox,oy]of[[6.5,8.5],[9,8],[8,9.6]])prect(b,x0+P(ox),y0+P(oy),P(1.5),P(1.2),'7')}
  else{for(const[ox,oy,r]of[[5,10,4],[11,10,3.6],[8,7,3.4]])for(let y=-P(4);y<P(4);y++)for(let x=-P(5);x<P(5);x++){const u=x/q,v=y/q;if((u/r)**2+(v/(r*.75))**2>1)continue;pset(b,x0+P(ox)+x,y0+P(oy)+y,-u*.5-v*.8>0?'a':'9')}
    for(let k=2;k<C-2;k+=P(3))for(let i=0;i<C-6;i++){const X=x0+3+i,Y1=y0+P(4)+((i+k)%P(9)),Y2=y0+C-P(3)-((i+k)%P(9));if(Y1<y0+C-2)pset(b,X,Y1,'5');if(Y2>y0+2)pset(b,X,Y2,'5')}}}
function arenaHullChunk(b,x0,y0,C,q,cx,cy,T){const P=v=>Math.round(v*q);for(let y=0;y<C;y++)for(let x=P(1);x<C-P(1);x++){const X=x0+x,Y=y0+y,v=y/q,row=Math.floor(v/3);
    let c=(Math.floor(v)%3===2)?'c':woodC(X,Y,WD,.3+(hh2(row,cx)-.5)*.14,row);if(x===P(1)||x===C-P(1)-1)c='x';if(T(cx,cy-1)!=='#'&&y<P(2))c=y===0?'x':'e';if(hh2(X>>1,Y)<.03)c='9';pset(b,X,Y,c)}}
function arenaDeco(b,m,G,C,q,T){const R=agRng(G.deco>>>0),H=m.length,W=m[0].length,an=G.anchor,mot=G.motif||0,P=v=>Math.round(v*q);
  const dA=(x,y)=>an?Math.hypot(x-an[0],y-an[1]):99;
  for(let cy=0;cy<H;cy++)for(let cx=0;cx<W;cx++){const t=T(cx,cy),x0=cx*C,y0=cy*C;
    if(G.zone==='mist'&&t!=='#'&&t!=='+'&&t!=='E'){const dense=G.rank===3&&dA(cx,cy)>mot+.6,n=dense?4:R()<.35?2:0;
      for(let k=0;k<n;k++){const yy=y0+R.i(2,C-3),xs=x0+R.i(0,C/2),len=R.i(P(4),P(10));for(let i=0;i<len;i++)if(bay(xs+i,yy)<.8)pset(b,Math.min(x0+C-1,xs+i),yy,arLt(arLt(pget(b,Math.min(x0+C-1,xs+i),yy))))}continue}
    if(t!=='.')continue;
    if(G.zone==='pools'&&G.rank===3&&dA(cx,cy)<=mot+.2){for(let y=0;y<C;y++)for(let x=0;x<C;x++){const X=x0+x,Y=y0+y,v=vnz(X,Y,6,77);pset(b,X,Y,hh2(X,Y)<.02?'D':v<.35?'E':v<.75?'F':'G')}continue}
    if(R()>.24)continue;const X=x0+R.i(3,C-8),Y=y0+R.i(3,C-6);
    if(G.zone==='pools'){if(R()<.5){pset(b,X,Y,'u');pset(b,X+1,Y,'G');pset(b,X,Y+1,'G')}else for(let i=0;i<P(3);i++)pset(b,X+i,Y+(i&1),'E')}
    else if(G.zone==='nests'){if(R()<.5)for(let i=0;i<P(4);i++)pset(b,X+i,Y+((i>>1)&1),R()<.5?'d':'c');else{pset(b,X,Y,'7');pset(b,X+2,Y+1,'7');pset(b,X+1,Y+3,'6')}}
    else if(G.zone==='wrecks'){for(let i=0;i<P(5);i++)pset(b,X+i,Y,'d');pset(b,X+1,Y+1,'x')}
    else if(G.zone==='stash'){for(let i=0;i<P(4);i++)pset(b,X+i,Y+(i%3===0?1:0),'e');pset(b,X+2,Y+2,'b')}
    else if(G.zone==='nets'){for(let i=0;i<P(5);i++){pset(b,X+i,Y+(i%4),'5');pset(b,X+i,Y+3-(i%4),'5')}}}}
const arenaIn=a=>!!(ARK[a]&&ARK[a].in);
