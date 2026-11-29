/* Єдиний художній дизайн мешканців маяка: Зиновій, Горпина, Петрик (P4.6.6a, рев'ю #178).
   Портрет і спрайти кожного персонажа малюються з одного «паспорта» NPC_REF: ті самі кольори одягу, головний убір,
   зачіска, вуса, статура. Малюємо в точній сітці буфера (1 точка = 1 піксель екрана при k=1,5), а не в логічних
   пікселях: так обличчя й руки не «стрибають» нерівними 1/2-точковими блоками. Світло зліва згори, темний контур.
   Інші NPC лишаються на конструкторі portrait3. */
const NPC_REF={
  zinovii:{age:'близько 50',build:'кремезний, широкі плечі, круглий живіт',head:'світла в’язана шапка з підгорнутим краєм',
    hair:'темні скроні, довгі темні вуса підковою, щетина',clothes:'біла сорочка з червоною вишивкою на комірі, закочені рукави; сірий полотняний фартух із нагрудником і шлейками; темні штани, чоботи',
    face:'добродушний, примружені очі, рум’янець'},
  horpyna:{age:'за тридцять',build:'струнка, рівна постава',head:'зелена хустка в білий горошок, зав’язана ззаду на потилиці; з-під хустки — темно-русе волосся',
    hair:'темно-русе',clothes:'біла сорочка з червоною вишивкою на рукавах і комірі; коричневий кептар; темно-червона спідниця; світлий фартух із червоною смугою',
    face:'уважний погляд, рішучі брови, ледь помітна усмішка'},
  petryk:{age:'8–9 років',build:'тонкий, великувата голова, коротка шия, вузькі плечі, довгі ноги',head:'без шапки, світло-русий чуб стирчить',
    hair:'світло-русе, скуйовджене',clothes:'біла сорочка навипуск із червоним поясом, сині закасані штани, босий',
    face:'круглі щоки, кирпатий ніс, великі очі, ластовиння, жвава усмішка'}};
// Рампи кольорів (від тіні до світла) — ключі PAL.
const NR={skin:['#',':','n',';','m','!'],linen:['M','N','O','O'],cream:['L','M','N','O'],grey:['D','E','F','G','H'],
  brownV:['V','W','X','Y'],green:['s','Z','k','r','l'],red:['V','t','v','w'],blue:['P','Q','R','S'],hairD:['x','V','8','9'],hairL:['W','X','d','e','Y'],hairM:['V','c','d','e']};

/* ---- інструменти в точній сітці ---- */
function npcBuf(w,h){const o=PK;PK=SK;const b=pbuf(w,h);PK=o;b.m=new Uint8Array(b.W*b.H);return b}
function npcPut(b,x,y,c){x=Math.round(x);y=Math.round(y);if(c==='.'||x<0||y<0||x>=b.W||y>=b.H)return;b.p[y*b.W+x]=c;b.m[y*b.W+x]=1}
// Рампа з порядковим дизерингом лише на шві між тонами.
function npcRamp(R,v,x,y){const n=R.length-1,t=Math.max(0,Math.min(1,v))*n,k=Math.min(n-1,Math.floor(t)),f=Math.max(0,Math.min(1,(t-k-.5)*6+.5));return f>bay(x&3,y&3)?R[k+1]:R[k]}
// Освітлення зліва згори для точки на «кулі»/«циліндрі».
const npcLit=(nx,ny)=>{const nz=Math.sqrt(Math.max(0,1-nx*nx-ny*ny));return Math.max(0,Math.min(1,.18+.9*(-.55*nx-.45*ny+.7*nz)))};
function npcEll(b,cx,cy,rx,ry,R,bias=0,skip){for(let y=Math.floor(cy-ry);y<=Math.ceil(cy+ry);y++)for(let x=Math.floor(cx-rx);x<=Math.ceil(cx+rx);x++){
  const nx=(x+.5-cx)/rx,ny=(y+.5-cy)/ry;if(nx*nx+ny*ny>1||(skip&&skip(x,y)))continue;npcPut(b,x,y,npcRamp(R,npcLit(nx*.9,ny*.9)+bias,x,y))}}
function npcPoly(b,pts,fn){let y0=1e9,y1=-1e9;for(const p of pts){y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])}
  for(let y=Math.floor(y0);y<=Math.ceil(y1);y++){const xs=[];for(let i=0;i<pts.length;i++){const a=pts[i],c=pts[(i+1)%pts.length];
      if((a[1]<=y+.5&&c[1]>y+.5)||(c[1]<=y+.5&&a[1]>y+.5))xs.push(a[0]+(y+.5-a[1])*(c[0]-a[0])/(c[1]-a[1]))}
    xs.sort((p,q)=>p-q);for(let k=0;k+1<xs.length;k+=2)for(let x=Math.round(xs[k]);x<Math.round(xs[k+1]);x++){const c=fn(x,y);if(c)npcPut(b,x,y,c)}}}
// Циліндрична тінь для одягу: v від положення між лівим і правим краєм.
const npcCyl=(R,x,x0,x1,y,bias=0)=>npcRamp(R,.85-.75*(x-x0)/Math.max(1,x1-x0)+bias,x,y);
// Малюнок рядками; '.' — прозоро. Мапа замінює умовні літери на ключі PAL.
function npcStamp(b,x0,y0,rows,map={}){rows.forEach((r,j)=>{for(let i=0;i<r.length;i++){let c=r[i];if(c==='.'||c===' ')continue;if(map[c])c=map[c];npcPut(b,x0+i,y0+j,c)}})}
function npcLine(b,x0,y0,x1,y1,c){const n=Math.max(1,Math.round(Math.max(Math.abs(x1-x0),Math.abs(y1-y0))));for(let i=0;i<=n;i++)npcPut(b,x0+(x1-x0)*i/n,y0+(y1-y0)*i/n,typeof c==='function'?c(i,n):c)}
// Темний контур навколо силуету (лише по сторонах, без кутів — м'якший піксель).
function npcOutline(b,c='x',limit){const m=b.m.slice(),W=b.W,H=b.H;for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(m[y*W+x])continue;
  if(limit&&!limit(x,y))continue;
  const n=(xx,yy)=>xx>=0&&yy>=0&&xx<W&&yy<H&&m[yy*W+xx];if(n(x+1,y)||n(x-1,y)||n(x,y+1)||n(x,y-1))b.p[y*W+x]=c}}
function npcMirrorX(b){const W=b.W,H=b.H;for(let y=0;y<H;y++){const row=b.p.slice(y*W,y*W+W).reverse(),mr=b.m.slice(y*W,y*W+W).reverse();for(let x=0;x<W;x++){b.p[y*W+x]=row[x];b.m[y*W+x]=mr[x]}}return b}

/* ---- тло портрета: ті самі дошки, що й у portrait3 ---- */
function npcPortraitBg(b){const BG=['x','V','W'];for(let y=0;y<b.H;y++)for(let x=0;x<b.W;x++){const lx=Math.floor(x/1.5),ly=Math.floor(y/1.5),pl=lx%5;b.p[y*b.W+x]=pl===4?BG[0]:pl===0&&lx<14&&ly<24?BG[2]:BG[1]}}
function npcPortraitDone(b){npcOutline(b,'x');b.m=null;return b}

// Голова: овал зі світлом зліва згори; jaw звужує підборіддя, cheek додає повноти щокам (дитина).
function npcHead(b,cx,cy,rx,ry,jaw=.3,cheek=0,bias=0){
  for(let y=Math.floor(cy-ry);y<=Math.ceil(cy+ry);y++)for(let x=Math.floor(cx-rx-2);x<=Math.ceil(cx+rx+2);x++){
    const t=(y+.5-cy)/ry,w=rx*(t>0?1-jaw*t*t+cheek*Math.sin(Math.min(1,t*1.6)*Math.PI)*.12:1),nx=(x+.5-cx)/w;
    if(nx*nx+t*t>1)continue;npcPut(b,x,y,npcRamp(NR.skin,npcLit(nx*.85,t*.75)+bias,x,y))}}

/* ---- Зиновій: портрет ---- */
function npcFaceZinovii(){
  const b=npcBuf(32,32);npcPortraitBg(b);
  // Плечі й сорочка; фартух-нагрудник зі шлейками; вишитий комір.
  npcPoly(b,[[1,48],[3,40],[9,35],[18,33],[30,33],[39,35],[45,40],[47,48]],(x,y)=>npcCyl(NR.linen,x,2,46,y,.1));
  npcPoly(b,[[15,39],[33,39],[34,48],[14,48]],(x,y)=>npcCyl(NR.grey,x,14,34,y,.05));
  for(const [a,c] of [[[11,35],[16,39]],[[37,35],[32,39]]])for(let k=0;k<3;k++)npcLine(b,a[0]+k,a[1],c[0]+k,c[1],k===0?'E':'F');
  npcPoly(b,[[19,33],[29,33],[24,39]],(x,y)=>npcRamp(NR.skin,.3+(24-x)*.02,x,y));
  npcLine(b,18,33,24,39,(i)=>i%2?'i':'j');npcLine(b,30,33,24,39,(i)=>i%2?'j':'i');
  for(const x of[21,27])npcPut(b,x,45,'D');npcLine(b,15,39,33,39,'E');
  // Коротка міцна шия в тіні під підборіддям.
  for(let y=28;y<35;y++)for(let x=19;x<30;x++)npcPut(b,x,y,npcRamp(NR.skin,.28-(y-28)*.02+(24-x)*.02,x,y));
  npcHead(b,24,21,10.4,11.6,.3);
  npcEll(b,13.4,22,1.9,2.8,NR.skin,-.05);npcEll(b,34.6,22,1.9,2.8,NR.skin,-.25);npcPut(b,13,22,':');npcPut(b,35,22,'#');
  for(let x=17;x<32;x++)npcPut(b,x,33,(x>19&&x<29)?':':'.');
  // Скроні з темним волоссям.
  for(const [x0,x1] of [[13,16],[32,35]])for(let y=16;y<21;y++)for(let x=x0;x<x1;x++)if((x+y)%3||y<19)npcPut(b,x,y,y<18?'8':'V');
  // В'язана шапка: купол із рубчиком і підгорнутий край.
  for(let y=4;y<16;y++)for(let x=11;x<38;x++){const nx=(x+.5-24)/12.2,ny=(y+.5-15.5)/10.5;if(nx*nx+ny*ny>1)continue;
    npcPut(b,x,y,npcRamp(NR.cream,npcLit(nx*.85,ny*.85)+(x%3===0?-.16:0),x,y))}
  for(let y=14;y<18;y++)for(let x=11;x<38;x++){if(y===17&&(x<12||x>36))continue;npcPut(b,x,y,npcRamp(NR.cream,.72-(x-11)/40-(y===17?.3:0)+((x+y)%3===0?-.1:0),x,y))}
  npcLine(b,12,14,36,14,'M');
  // Обличчя: брови, примружені добрі очі, широкий ніс, рум'янець, вуса підковою, щетина.
  npcStamp(b,14,18,[
    '..bBBB.......BBBb',
    '.b...............b',
    '...KKKK.....KKKK',
    '...:cx:.....:xc:',
    '....nn.......nn',
    '.ww............ww',
    '........m!n:',
    '.......:#n#:',
    '.....mMMMMMMMm',
    '...mMggMMMMMMMMm',
    '...MMm.#####.mMM',
    '...MMm..lll..mMM',
    '....Mm.T.T.T.mM',
    '....M...T.T...M',
    '.....m..T.T..m'],{B:'V',b:'8',K:'x',M:'x',m:'8',g:'9',T:':',l:'m'});
  npcPut(b,25,20,':');npcPut(b,25,21,':');npcPut(b,23,21,'m');
  return npcPortraitDone(b);
}

/* ---- Горпина: портрет ---- */
function npcFaceHorpyna(){
  const b=npcBuf(32,32);npcPortraitBg(b);
  // Сорочка з вишивкою на плечах, коричневий кептар, червоне намисто.
  npcPoly(b,[[3,48],[5,40],[11,35],[19,33],[29,33],[37,35],[43,40],[45,48]],(x,y)=>npcCyl(NR.linen,x,4,44,y,.12));
  for(const [x0,y0] of [[8,39],[36,39]])for(let k=0;k<6;k++)npcPut(b,x0+(k%3)+(x0>20?0:0),y0+Math.floor(k/3)*2,(k%2)?'i':'j');
  npcPoly(b,[[3,48],[5,41],[10,37],[15,36],[18,48]],(x,y)=>npcRamp(NR.brownV,.75-(x-3)/30,x,y));
  npcPoly(b,[[45,48],[43,41],[38,37],[33,36],[30,48]],(x,y)=>npcRamp(NR.brownV,.45-(x-30)/40,x,y));
  npcLine(b,15,36,18,48,'Y');npcLine(b,33,36,30,48,'X');
  for(let y=28;y<36;y++)for(let x=20;x<28;x++)npcPut(b,x,y,npcRamp(NR.skin,.36-(y-28)*.02+(24-x)*.02,x,y));
  for(let x=19;x<30;x++)npcPut(b,x,35+(Math.abs(x-24.5)<3?1:0),(x%2)?'j':'i');
  npcLine(b,20,33,28,33,':');
  // Кінці хустки ззаду, за шиєю.
  npcPoly(b,[[29,26],[33,27],[35,35],[31,34]],(x,y)=>npcRamp(NR.green,.35-(y-26)*.02,x,y));
  // Овальне обличчя.
  npcHead(b,24,21.5,8.9,10.6,.38,0,.06);
  npcEll(b,15,23,1.6,2.4,NR.skin,-.05);
  // Хустка: накриває голову, обрамлює обличчя, біля скронь видно волосся.
  for(let y=5;y<27;y++)for(let x=11;x<38;x++){const nx=(x+.5-24)/12.3,ny=(y+.5-17)/12.4;if(nx*nx+ny*ny>1)continue;
    const face=((x+.5-24)/8.4)**2+((y+.5-22.5)/9.6)**2<1&&y>14;if(face)continue;
    const dot=((x*5+y*3)%11===0)&&y<24;npcPut(b,x,y,dot?'O':npcRamp(NR.green,npcLit(nx*.8,ny*.8),x,y))}
  for(let x=16;x<33;x++){const y=Math.round(14.5+Math.abs(x-24)*.18);npcPut(b,x,y,'r')}
  npcStamp(b,16,15,['..WXdXW....WdXW','.W.........W..W']);
  // Обличчя: рішучі брови, уважні очі, прямий ніс, ледь помітна усмішка.
  npcStamp(b,16,18,[
    '..cWWc...cWWc',
    '',
    '..KKK.....KKK',
    '.;uxc.....uxc:',
    '..nn......nn',
    '.w....m.....w',
    '......n',
    '.....:n#',
    '.........',
    '.....::#:',
    '......;;',
    '',
    '.......'],{K:'x',L:'#',W:'V'});
  return npcPortraitDone(b);
}

/* ---- Петрик: портрет 8–9 років ---- */
function npcFacePetryk(){
  const b=npcBuf(32,32);npcPortraitBg(b);
  // Вузькі плечі, сорочка навипуск із вишитим коміром.
  npcPoly(b,[[7,48],[9,41],[14,37],[21,35.5],[27,35.5],[34,37],[39,41],[41,48]],(x,y)=>npcCyl(NR.linen,x,8,40,y,.12));
  // Тонка коротка шия.
  for(let y=31;y<37;y++)for(let x=21;x<28;x++)npcPut(b,x,y,npcRamp(NR.skin,.42-(y-31)*.02+(24-x)*.02,x,y));
  npcLine(b,24,37,24,42,'M');for(let x=20;x<29;x++)npcPut(b,x,36+(Math.abs(x-24)<2?1:0),(x%2)?'j':'i');npcPut(b,23,39,'j');npcPut(b,25,41,'i');
  // Кругле обличчя з повними щоками й маленьким підборіддям.
  npcHead(b,24,22.5,9.6,10,.5,1,.1);
  npcEll(b,14.2,24,1.7,2.4,NR.skin,0);npcEll(b,33.8,24,1.7,2.4,NR.skin,-.25);npcPut(b,34,24,'#');
  // Скуйовджений світло-русий чуб: чубчик на лобі, вихри догори.
  for(let y=7;y<20;y++)for(let x=12;x<37;x++){const nx=(x+.5-24)/11.6,ny=(y+.5-19)/11;if(nx*nx+ny*ny>1)continue;
    const fringe=y>=15&&!(y-15<(1+((x*7)%5))*.8);if(fringe)continue;
    npcPut(b,x,y,npcRamp(NR.hairL,npcLit(nx*.8,ny*.8)+((x+(y>>1))%3===0?-.15:0),x,y))}
  for(const [x,y,h] of [[16,7,2],[21,5,3],[26,6,2],[31,8,2],[13,11,2],[35,12,2]])for(let k=0;k<h;k++)npcPut(b,x+(k%2),y+k,k?'e':'d');
  for(const x of[13,14,34,35])for(let y=17;y<21;y++)if((x+y)%2)npcPut(b,x,y,'d');
  // Великі очі нижче середини, підняті брови, кирпатий ніс, ластовиння, жвава усмішка.
  npcStamp(b,19,19,[
    'dXd....dXd',
    '',
    'xxx....xxx',
    'uxc....uxc',
    'xxc....xxc',
    '.n......n',
    '',
    '....nm',
    '....:#',
    '',
    '..x....x',
    '...xxxx',
    '....;;'],{X:'e'});
  for(const [x,y,c] of [[16,25,'w'],[17,25,'w'],[31,25,'w'],[32,25,'w'],[18,26,'n'],[20,25,'n'],[28,25,'n'],[30,26,'n']])npcPut(b,x,y,c);
  return npcPortraitDone(b);
}
const NPC_FACE={zinovii:npcFaceZinovii,horpyna:npcFaceHorpyna,petryk:npcFacePetryk};

/* ================= СПРАЙТИ (сцени): та сама палітра й деталі, що в портретах =================
   Кадри: 0 — спокій, 1–2 — рух у занятті, 3 — погляд на хранителя (наведення, фокус, вибір). */
// Товста кінцівка з циліндричною тінню (світло зліва).
function npcLimb(b,x0,y0,x1,y1,w,R,bias=0){const n=Math.max(1,Math.ceil(Math.hypot(x1-x0,y1-y0)*2));for(let i=0;i<=n;i++){const cx=x0+(x1-x0)*i/n,cy=y0+(y1-y0)*i/n;
  for(let y=Math.floor(cy-w/2);y<=Math.ceil(cy+w/2);y++)for(let x=Math.floor(cx-w/2);x<=Math.ceil(cx+w/2);x++){const d=Math.hypot(x+.5-cx,y+.5-cy);if(d>w/2)continue;npcPut(b,x,y,npcRamp(R,.75-(x+.5-cx)/w*.9+bias,x,y))}}}
const npcHand=(b,x,y)=>{npcPut(b,x,y,'m');npcPut(b,x+1,y,';');npcPut(b,x,y+1,';');npcPut(b,x+1,y+1,'n')};
function npcShadow(b,cx,y,rx){for(let x=Math.floor(cx-rx);x<=Math.ceil(cx+rx);x++)for(const dy of[0,1]){const d=((x+.5-cx)/rx)**2+(dy*.9)**2;if(d<=1&&!b.m[(y+dy)*b.W+x])b.p[(y+dy)*b.W+x]='D'}}
// post — реквізит поверх контуру (сіть, пара): тонкі предмети не обводимо, щоб не ставали шаховими.
function npcSpriteDone(b,shadow,post){npcOutline(b,'x');if(shadow)npcShadow(b,...shadow);if(post)post();b.m=null;return b}

/* ---- голови в сцені (маленькі, з тими самими рисами) ---- */
function npcHeadZinovii(b,hx,hy,look){
  npcHead(b,hx,hy,6.2,7,.22,0,.05);
  npcPut(b,hx-7,hy+1,'n');npcPut(b,hx+6,hy+1,':');npcPut(b,hx-7,hy+2,':');
  for(let y=Math.floor(hy-10);y<hy-1;y++)for(let x=Math.floor(hx-7.5);x<hx+7.5;x++){const nx=(x+.5-hx)/7.4,ny=(y+.5-hy+1.5)/7.8;if(nx*nx+ny*ny>1)continue;npcPut(b,x,y,npcRamp(NR.cream,npcLit(nx*.8,ny*.8)+(x%3===0?-.15:0),x,y))}
  for(let x=Math.floor(hx-7.5);x<hx+7.5;x++){npcPut(b,x,hy-4,npcRamp(NR.cream,.7-(x-hx+7)/16,x,hy-4));npcPut(b,x,hy-3,npcRamp(NR.cream,.62-(x-hx+7)/16,x,hy-3));npcPut(b,x,hy-2,npcRamp(NR.cream,.4-(x-hx+7)/18,x,hy-2))}
  npcPut(b,hx-6,hy-1,'V');npcPut(b,hx+5,hy-1,'V');npcPut(b,hx-6,hy,'V');npcPut(b,hx+5,hy,'V');
  const P=(pts,c)=>pts.forEach(([x,y])=>npcPut(b,hx+x,hy+y,c));
  P([[-4,-1],[-3,-1],[1,-1],[2,-1]],'V');                       // брови
  if(look)P([[-3,0],[2,0]],'x'),P([[-4,0],[1,0]],'u');else P([[-4,0],[-3,0],[1,0],[2,0]],'x'); // очі: примружені / дивляться
  P([[-5,2],[3,2]],'w');P([[-1,1],[-1,2]],';');P([[0,1],[0,2]],':');
  P([[-3,3],[-2,3],[-1,3],[0,3],[1,3],[2,3]],'8');P([[-2,3],[-1,3]],'9');  // вуса підковою
  P([[-4,4],[-3,4],[2,4],[3,4],[-4,5],[3,5]],'8');P([[-4,6],[3,6]],'V');
  P(look?[[-1,4],[0,4]]:[[-1,4]],look?'#':'n');P([[-2,6],[0,6]],':');            // губа, щетина
}
function npcHeadHorpyna(b,hx,hy,look){
  // Кінці хустки за шиєю (справа), обличчя, хустка в горошок із вузлом ззаду.
  npcPoly(b,[[hx+3,hy+3],[hx+6,hy+3],[hx+7,hy+9],[hx+4,hy+8]],(x,y)=>npcRamp(NR.green,.3,x,y));
  npcHead(b,hx,hy+.5,4.6,5.6,.38,0,.08);
  for(let y=Math.floor(hy-7);y<hy+4;y++)for(let x=Math.floor(hx-6.5);x<hx+7;x++){const nx=(x+.5-hx)/6.3,ny=(y+.5-hy+1)/6.6;if(nx*nx+ny*ny>1)continue;
    const face=((x+.5-hx)/4.3)**2+((y+.5-hy-1.2)/5)**2<1&&y>=hy-2;if(face)continue;
    npcPut(b,x,y,(x*5+y*3)%9===0&&y<hy+2?'O':npcRamp(NR.green,npcLit(nx*.8,ny*.8),x,y))}
  npcPut(b,hx+6,hy-1,'Z');npcPut(b,hx+7,hy,'k');npcPut(b,hx+7,hy-1,'Z');
  npcStamp(b,hx-3,hy-2,look?[
    '.d...d',
    'cc...cc',
    'xc...xc',
    'w..;..w',
    '...n',
    '..:##',
    '...;'
  ]:[
    '.d...d',
    'cc...cc',
    'xx...xx',
    'w..;..w',
    '...n',
    '..:#:',
    ''],{});
}
function npcHeadPetryk(b,hx,hy,look,up){
  // Дитяча голова: кругле лице з повними щоками, маленьке підборіддя; чуб стирчить.
  npcHead(b,hx,hy,3.9,4.3,.5,1,.14);
  npcPut(b,hx-4,hy+.5,'n');npcPut(b,hx+4,hy+.5,':');
  for(let y=Math.floor(hy-6);y<hy-1;y++)for(let x=Math.floor(hx-5);x<hx+5;x++){const nx=(x+.5-hx)/4.8,ny=(y+.5-hy+.6)/5.2;if(nx*nx+ny*ny>1)continue;
    if(y>=hy-2&&((x*3)%4===1))continue;npcPut(b,x,y,npcRamp(NR.hairL,npcLit(nx*.8,ny*.8)+((x+y)%3===0?-.14:0),x,y))}
  for(const [x,y] of [[-3,-6],[-1,-7],[1,-6],[4,-4],[-5,-3]])npcPut(b,hx+x,hy+y,'d');
  const P=(pts,c)=>pts.forEach(([x,y])=>npcPut(b,hx+x,hy+y+(up?-0:0),c));
  P([[-3,-2],[1,-2]],'d');P([[-2,-2],[2,-2]],'e');                 // підняті брови
  P([[-2,0],[1,0]],'x');P(look?[[-2,-1],[1,-1]]:[],'x');P(look?[[-3,0],[2,0]]:[],'u');
  P([[-3,1],[2,1]],'w');P([[0,1]],'n');P([[-3,2],[2,2]],'n');
  if(look)P([[-1,2],[1,2]],':'),P([[0,3]],'x');else P([[0,3]],'#');
}
/* ---- Зиновій: 30×36 (45×54 точок) ---- */
function npcSpriteZinovii(pose,frame){
  const b=npcBuf(30,36),look=frame===3,hx=21,hy=13;
  // Чоботи й темні штани.
  for(const x0 of[14,24]){for(let y=46;y<52;y++)for(let x=x0;x<x0+7;x++)npcPut(b,x,y,y===46?'8':x===x0?'9':'x');}
  for(let y=38;y<47;y++)for(let x=14;x<31;x++)if(!(x>=21&&x<=23&&y>41))npcPut(b,x,y,npcCyl(NR.brownV,x,14,31,y,-.1));
  // Тулуб: біла сорочка, круглий живіт.
  npcEll(b,22,30,11.5,10.5,NR.linen,.05);
  // Фартух: нагрудник і поли, шлейки на плечах.
  npcPoly(b,[[15,25],[29,25],[32,42],[12,42]],(x,y)=>npcCyl(NR.grey,x,12,32,y,.05));
  npcLine(b,15,25,13,20,'E');npcLine(b,16,25,14,20,'F');npcLine(b,29,25,30,20,'E');npcLine(b,28,25,29,20,'F');
  npcLine(b,12,35,31,35,'E');npcPut(b,20,38,'D');npcPut(b,24,38,'D');
  // Комір із вишивкою під підборіддям.
  for(let x=17;x<26;x++)npcPut(b,x,19,(x%2)?'i':'j');
  // Руки за позою: закочені рукави (біле) і передпліччя (шкіра).
  const arm=(sx,sy,ex,ey,hx2,hy2)=>{npcLimb(b,sx,sy,ex,ey,4.4,NR.linen);npcLimb(b,ex,ey,hx2,hy2,3.4,NR.skin,.05);npcHand(b,hx2-1,hy2-1)};
  if(pose==='rest'){
    // Гріє руки об кухоль біля грудей; кухоль трохи підіймається.
    const my=[30,29,28,30][frame];
    arm(12,22,10,29,17,my+1);arm(32,22,34,29,27,my+1);
    for(let y=my-3;y<my+3;y++)for(let x=19;x<26;x++)npcPut(b,x,y,x===19?'Y':x>24?'W':'X');for(let x=19;x<26;x++)npcPut(b,x,my-3,'e');
    npcPut(b,26,my-1,'W');npcPut(b,26,my,'W');if(frame===2){npcPut(b,21,my-5,'6');npcPut(b,23,my-6,'6')}
  }else if(pose==='smoke'){
    // Перебирає тріски для коптильні: оберемок у лівій руці, права підкладає.
    arm(12,22,10,30,15,34);
    for(let k=0;k<5;k++)npcLine(b,10+k,30+k%2,19+k,35+k%2,k%2?'X':'Y');
    const rx=[34,36,33,34][frame],ry=[31,28,33,31][frame];arm(32,22,35,27,rx,ry);
    npcLine(b,rx-1,ry-3,rx+2,ry+2,'Y');
  }else if(pose==='kitchen'){
    // Витирає руки рушником.
    const t=[0,1,2,0][frame];
    arm(12,22,11,29,19+t,33);arm(32,22,33,29,25+t,33);
    for(let y=31;y<37;y++)for(let x=18+t;x<27+t;x++)npcPut(b,x,y,y===31?'u':(x+y)%5===0?'i':'O');
  }else{
    // Помішує ополоником у малому казані праворуч.
    const lx=[38,40,41,38][frame],ly=[34,33,35,34][frame];
    arm(12,22,11,30,16,34);arm(32,22,35,28,lx-4,ly-6);
    npcLine(b,lx-4,ly-7,lx+1,ly+5,'d');npcLine(b,lx-3,ly-7,lx+2,ly+5,'e');npcPut(b,lx+2,ly+6,'8');
  }
  npcHeadZinovii(b,hx,hy,look);
  return npcSpriteDone(b,[22,52,12]);
}

/* ---- Горпина: 22×32 (33×48 точок) ---- */
function npcSpriteHorpyna(pose,frame){
  const b=npcBuf(22,32),look=frame===3,hx=16,hy=9;let weave=null;
  // Темно-червона спідниця до кісточок, світлий фартух із червоною смугою, чоботи.
  npcPoly(b,[[9,27],[23,27],[26,45],[6,45]],(x,y)=>npcCyl(['V','t','t','v'],x,6,26,y,.1));
  npcPoly(b,[[11,27],[21,27],[22,42],[10,42]],(x,y)=>npcCyl(NR.cream,x,10,22,y,.15));
  for(let x=10;x<23;x++){npcPut(b,x,40,'v');npcPut(b,x,41,(x%2)?'j':'t')}
  for(const x0 of[10,18])for(let x=x0;x<x0+5;x++){npcPut(b,x,45,'V');npcPut(b,x,46,'x')}
  // Сорочка й кептар.
  npcPoly(b,[[10,16],[22,16],[24,28],[8,28]],(x,y)=>npcCyl(NR.linen,x,8,24,y,.15));
  npcPoly(b,[[9,16],[13,16],[13,28],[8,28]],(x,y)=>npcRamp(NR.brownV,.7,x,y));
  npcPoly(b,[[19,16],[23,16],[24,28],[19,28]],(x,y)=>npcRamp(NR.brownV,.35,x,y));
  npcLine(b,13,16,13,27,'Y');npcLine(b,19,16,19,27,'W');
  for(let x=13;x<20;x++)npcPut(b,x,16,(x%2)?'j':'i');for(const y of[19,21])npcPut(b,16,y,'i');
  const sleeve=(sx,sy,ex,ey,px,py)=>{npcLimb(b,sx,sy,ex,ey,3.4,NR.linen,.1);for(let k=0;k<2;k++)npcPut(b,ex-1+k,ey,'j');npcLimb(b,ex,ey+1,px,py,2.6,NR.skin,.08);npcHand(b,px-1,py-1)};
  if(pose==='weave'){
    // Тримає сіть лівою рукою, правою веде човник — сіть провисає до колін.
    const sx=[24,26,27,25][frame],sy=[28,27,29,28][frame];
    sleeve(10,18,8,24,11,30);sleeve(22,18,24,23,sx,sy);
    npcLine(b,sx+1,sy-3,sx+1,sy+2,'Y');npcPut(b,sx+1,sy-4,'X');
    weave=()=>{for(let y=29;y<42;y++)for(let x=10;x<sx+1;x++){const sag=29+(x-10)*(sx-x)/14;if(y<sag||y>sag+9)continue;
      const u=x+y,v=x-y;if(((u%4)+4)%4===0||((v%4)+4)%4===0)b.p[y*b.W+x]=y>sag+6?'L':'M'}
      npcLine(b,11,30,sx,sy,'N');for(let x=12;x<sx;x+=4)b.p[(30+Math.round((x-11)*(sy-30)/Math.max(1,sx-11)))*b.W+x]='X'};
  }else if(pose==='work'){
    // Несе під правою рукою оберемок дощок — збоку, лице й постать відкриті.
    const lift=[0,1,1,0][frame];
    for(let k=0;k<3;k++)npcLine(b,22+k,13-lift,29+k,43-lift,k===0?'Y':k===1?'X':'W');
    npcLine(b,21,13-lift,26,13-lift,'e');
    sleeve(22,18,25,24,25,28-lift);sleeve(10,18,8,25,11,31);
  }else{
    // Стоїть, склавши руки на фартусі.
    const d=[0,0,1,0][frame];
    sleeve(10,18,9,24,14,28+d);sleeve(22,18,23,24,18,28+d);
  }
  npcHeadHorpyna(b,hx,hy,look);
  return npcSpriteDone(b,[16,46,10],weave);
}

/* ---- Петрик: 16×24 (24×36 точок), 8–9 років ---- */
function npcSpritePetryk(pose,frame){
  const b=npcBuf(16,24),look=frame===3;
  if(pose==='play'){
    // Присів навпочіпки й пускає кораблик із тріски по піску — кораблик біля рук, лице відкрите.
    const hx=10,hy=13,bx=[13,15,17,15][frame];
    npcLimb(b,8,27,7,31,3,NR.blue);npcLimb(b,12,27,14,31,3,NR.blue,-.2);
    npcLimb(b,7,31,9,33,2.4,NR.skin);npcLimb(b,14,31,16,33,2.4,NR.skin);
    npcPoly(b,[[6,17],[15,17],[16,28],[5,28]],(x,y)=>npcCyl(NR.linen,x,5,16,y,.12));for(let x=6;x<16;x++)npcPut(b,x,25,(x%2)?'t':'v');
    for(let x=8;x<14;x++)npcPut(b,x,17,(x%2)?'j':'i');
    npcLimb(b,14,19,bx,30,2.4,NR.linen,.1);npcHand(b,bx,30);npcLimb(b,7,19,6,26,2.4,NR.linen,.15);npcHand(b,6,26);
    // Кораблик: корпус, щогла, вітрило.
    for(let x=bx-1;x<bx+6;x++){npcPut(b,x,33,'X');npcPut(b,x,34,'W')}npcPut(b,bx+6,33,'W');npcLine(b,bx+2,33,bx+2,27,'V');npcPoly(b,[[bx+3,27],[bx+6,32],[bx+3,32]],()=>'O');
    npcHeadPetryk(b,hx,hy,look,false);
    return npcSpriteDone(b,[11,34,8]);
  }
  const hx=12,hy=8,step=pose==='stand'&&frame===2?1:0;
  npcLimb(b,11,12,12,14,2.4,NR.skin,-.05);
  // Босі ноги, закасані сині штани, сорочка навипуск із червоним поясом.
  npcLimb(b,10,24,10-step,31,3,NR.blue);npcLimb(b,14,24,14,31,3,NR.blue,-.2);
  for(const [x,y] of[[9-step,32],[13,32]]){npcPut(b,x,y,';');npcPut(b,x+1,y,'n');npcPut(b,x,y+1,'m');npcPut(b,x+1,y+1,'n');npcPut(b,x+2,y+1,':')}
  npcPoly(b,[[8,14],[16,14],[18,26],[6,26]],(x,y)=>npcCyl(NR.linen,x,6,18,y,.12));
  for(let x=7;x<18;x++){npcPut(b,x,22,(x%2)?'t':'v');}npcPut(b,16,23,'t');npcPut(b,17,24,'v');
  for(let x=9;x<15;x++)npcPut(b,x,14,(x%2)?'j':'i');npcPut(b,12,15,'i');
  if(pose==='carry'){
    // Несе кошик із дрібними знахідками на згині руки.
    npcLimb(b,8,15,6,21,2.4,NR.linen,.15);npcHand(b,6,21);
    npcLimb(b,16,15,18,20,2.4,NR.linen,.05);npcLimb(b,18,20,15,22,2.2,NR.skin);
    const by=[21,20,21,21][frame];
    npcPoly(b,[[13,by],[22,by],[21,by+5],[14,by+5]],(x,y)=>(x+y)%2?'X':'Y');npcLine(b,13,by,22,by,'e');
    npcPut(b,16,by-1,'u');npcPut(b,18,by-1,'6');npcPut(b,20,by-1,'H');
  }else{
    // Стоїть біля матері: одна рука за спиною, другою показує знахідку (кадр 1).
    npcLimb(b,8,15,6,21,2.4,NR.linen,.15);npcHand(b,5,21);
    const up=frame===1;npcLimb(b,16,15,up?19:18,up?11:21,2.4,NR.linen,.05);npcHand(b,up?19:17,up?10:21);
    if(up){npcPut(b,20,9,'u');npcPut(b,21,9,'6');npcPut(b,20,8,'6')}
  }
  npcHeadPetryk(b,hx,hy,look,frame===1);
  return npcSpriteDone(b,[12,34,7]);
}
