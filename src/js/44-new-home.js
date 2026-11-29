/* «Новий дім» (P4.6.6a): хатина у дворі за стадіями, її інтер'єр, Горпина й Петрик. Той самий піксель, палітра й світло зліва-згори,
   що в дворі, камбузі й портретах. Логіка й тексти — 27b-new-home.js. */
const NH_HUT_X=95,NH_HUT_Y=102;                    // вільна ділянка між маяком і кузнею (перевірено на повному дворі)
const HOR_W=22,HOR_H=32,PET_W=14,PET_H=22;
// До переселення родина живе в маяку, а вдень Горпина латає сіті посеред двору; після — біля своєї хатини.
const NH_YARD_POS={horpyna:[[288,176],[132,118]],petryk:[[313,186],[300,186]]};
const NH_ZONE_POS={horpyna:[202,78],petryk:[84,92]};
const NH_WALL=['L','M','N','O'],NH_OLDWALL=['9','a','M','b'],NH_THATCH=['V','X','Y','e'],NH_OLDTHATCH=['8','W','L','X'];

/* ---- хатина у дворі: 0 руїна … 4 житло; party — тепліше світло ---- */
function nhHutDraw(st,party){
  const b=pbuf(34,38),fresh=st>=2,roofNew=st>=3;
  const W=fresh?NH_WALL:NH_OLDWALL;
  // Призьба й тінь.
  prect(b,2,34,30,3,fresh?'M':'L');prect(b,2,34,30,1,fresh?'N':'M');prect(b,1,37,32,1,'x');
  // Стіни: мазанка, світло зліва.
  hiRect(b,3,19,28,16,(i,j,x,y)=>{
    if(!fresh&&((x>21&&x<27&&y>21&&y<27)||(x>4&&x<8&&y>28)))return (Math.floor(x)+Math.floor(y))%3?'X':'W';
    const v=.75-(x-3)/60-(y-19)/80+(hh2(i>>1,j>>1)-.5)*.12;return W[Math.max(0,Math.min(3,Math.floor(v*4)))]});
  prect(b,3,19,1,16,W[3]);prect(b,30,19,1,16,W[0]);prect(b,3,34,28,1,W[0]);
  // Вікно.
  if(st<2){prect(b,7,23,7,6,'x');pline(b,7,23,13,28,'W');pline(b,13,23,7,28,'X');prect(b,6,22,9,1,'W')}
  else{prect(b,7,23,7,6,'W');prect(b,8,24,5,4,st>=4?(party?'I':'J'):'S');if(st<4)pset(b,8,24,'U');prect(b,10,24,1,4,'W');prect(b,8,25,5,1,'W');prect(b,6,29,9,1,'X')}
  // Двері.
  if(st<2){prect(b,19,24,7,10,'x');polyFill(b,[[19,24],[23,23],[23,34],[19,34]],(x,y)=>pset(b,x,y,(x+y)%4?'V':'W'))}
  else{prect(b,19,24,7,10,'X');prect(b,19,24,7,1,'Y');pline(b,22,24,22,33,'W');pset(b,24,29,'g');if(st>=4)pset(b,20,26,party?'I':'Y')}
  // Стріха: чотирисхила, стара з дірами або нова золотава.
  const R=roofNew?NH_THATCH:NH_OLDTHATCH;
  hiRect(b,0,6,34,14,(i,j,x,y)=>{
    const ins=(19.5-y)*1.05;if(x<ins-1||x>33-ins+1||y>19.5)return;
    if(!roofNew&&((x>12&&x<20&&y>8&&y<15)||(x>24&&x<28&&y>12&&y<17)))return Math.floor(x)%3===0?'V':'x';
    const streak=hh2(i,Math.floor(j/5))<.18;const v=.8-(y-6)/22-(x>17?.18:0)+(streak?-.25:0);
    return R[Math.max(0,Math.min(3,Math.floor(v*4)))]});
  pline(b,1,19,33,19,roofNew?'X':'V');pline(b,0,20,34,20,roofNew?'W':'8');
  // Комин.
  if(roofNew){prect(b,23,2,4,7,'N');prect(b,23,2,1,7,'O');prect(b,22,1,6,1,'M')}
  else{prect(b,23,6,4,3,'a');pset(b,25,5,'9')}
  // Трава на призьбі до розчищення.
  if(st<1)for(const x of [4,9,15,27,30]){pline(b,x,34,x-1,31,'k');pset(b,x+1,33,'r')}
  // Після переселення: сіті на жердині й лава біля стіни.
  if(st>=4){prect(b,31,22,1,13,'W');pline(b,31,22,33,22,'X');for(let y=23;y<31;y+=2)pline(b,32,y,33,y+1,'b');prect(b,13,31,5,2,'X');prect(b,13,31,5,1,'Y')}
  return b;
}
const nhHutArt=HI(nhHutDraw);
const nhHutKey=()=>nhStage()+(nhPartyDone()?'p':'');

/* ---- Горпина: хустка, кожушок, сіть у руках; 4 кадри як у Зиновія ---- */
function drawHorpyna(pose,frame){
  const b=pbuf(HOR_W,HOR_H),look=frame===3,work=pose==='work',hx=look?-1:0;
  hiRect(b,2,29,18,3,(i,j,x,y)=>((x-11)/9)**2+((y-30.5)/1.5)**2<1?'D':'');
  // Спідниця й фартух.
  polyFill(b,[[5,18],[17,18],[19,30],[3,30]],(x,y)=>pset(b,x,y,x<8?'s':x<15?'Z':'k'));
  polyFill(b,[[8,19],[14,19],[15,29],[7,29]],(x,y)=>pset(b,x,y,x<10?'M':'N'));
  for(const x of[8,11,14])pset(b,x,29,'i');pset(b,10,27,'t');pset(b,12,27,'t');
  prect(b,6,30,3,1,'x');prect(b,13,30,3,1,'x');
  // Кожушок і вишита сорочка.
  polyFill(b,[[5,10],[9,9],[13,9],[17,10],[18,18],[4,18]],(x,y)=>pset(b,x,y,x<7?'E':x<15?'F':'D'));
  prect(b,9,10,4,7,'O');pline(b,10,10,10,16,'t');pline(b,12,10,12,16,'i');prect(b,9,10,4,1,'j');
  // Голова, хустка з горошком.
  prect(b,8+hx,4,6,5,'m');prect(b,8+hx,7,6,2,'n');pset(b,9+hx,5,'x');pset(b,12+hx,5,'x');pset(b,10+hx,7,'#');pset(b,11+hx,7,'#');
  polyFill(b,[[7+hx,5],[8+hx,1],[11+hx,0],[14+hx,1],[15+hx,5],[14+hx,3],[8+hx,3]],(x,y)=>pset(b,x,y,x<10+hx?'Z':'k'));
  pset(b,9+hx,1,'O');pset(b,12+hx,2,'O');pset(b,14+hx,4,'O');prect(b,14+hx,8,3,2,'Z');pset(b,16+hx,10,'k');
  // Руки: плетіння (човник ходить), робота (дошка на плечі) або спокій.
  if(work){
    pline(b,0,8,21,6,'Y');pline(b,0,9,21,7,'X');
    pline(b,5,11,4,9,'E');prect(b,3,8,2,2,'m');pline(b,17,11,18,8,'D');prect(b,17,7,2,2,'m');
  }else if(pose==='weave'){
    // Сіть звисає між руками до колін; права рука з човником ходить туди-сюди.
    const sx=[14,15,16,15][frame];
    hiRect(b,4,15,15,12,(i,j,x,y)=>{const sag=15+(x-4)*(sx+1-x)/6;if(x<5||x>sx+2||y<sag-4||y>sag+3)return'';
      const u=Math.floor(x*1.5+y*1.5),v=Math.floor(x*1.5-y*1.5);return (u%3===0||v%3===0)?(y<sag?'N':'b'):''});
    pline(b,5,13,6,15,'E');prect(b,5,15,2,2,'m');pline(b,17,12,sx+1,15,'D');prect(b,sx,15,2,2,'m');
    prect(b,sx+1,13,1,4,'Y');pset(b,sx+1,12,'X');
  }else{
    pline(b,5,11,6,16,'E');prect(b,6,16,2,2,'m');pline(b,17,11,16,16,'D');prect(b,15,16,2,2,'m');
  }
  return b;
}
const horpynaFrame=HI(drawHorpyna);
const horpynaStrip=HI(pose=>{const b=pbuf(HOR_W*4,HOR_H);for(let n=0;n<4;n++)blitTo(b,drawHorpyna(pose,n),n*HOR_W,0);return b});

/* ---- Петрик: вихрастий, у полотняній сорочці, без шапки; роздивляється, грається або носить дрібноту ---- */
function drawPetryk(pose,frame){
  const b=pbuf(PET_W,PET_H),look=frame===3,hop=pose==='play'&&frame===2?1:0,hx=look?1:0;
  hiRect(b,1,20,12,2,(i,j,x,y)=>((x-7)/6)**2+((y-21)/1)**2<1?'D':'');
  // Штани, ноги.
  prect(b,4,14-hop,3,6,'R');prect(b,8,14-hop,3,6,'Q');prect(b,4,19-hop,3,1,'m');prect(b,8,19-hop,3,1,'n');
  // Сорочка з вишитим коміром, підперезана.
  polyFill(b,[[3,7],[11,7],[12,15],[2,15]],(x,y)=>pset(b,x,y,x<5?'O':x<10?'N':'M'));
  pline(b,5,7,9,7,'j');pset(b,7,8,'i');prect(b,2,13,10,1,'t');
  // Голова й вихор.
  prect(b,4+hx,1,6,6,'m');prect(b,4+hx,5,6,2,'n');pset(b,5+hx,3,'x');pset(b,8+hx,3,'x');pset(b,6+hx,5,'#');pset(b,9+hx,4,'j');
  polyFill(b,[[3+hx,3],[4+hx,0],[8+hx,-1],[11+hx,1],[10+hx,3],[7+hx,1],[5+hx,2]],(x,y)=>pset(b,x,y,x<7+hx?'d':'c'));pset(b,9+hx,0,'d');
  if(pose==='play'){
    // Тримає над головою дерев’яний корабель-тріску.
    const ty=[4,3,2,3][frame];pline(b,2,8,1,ty+1,'N');pline(b,12,8,13,ty+1,'M');
    prect(b,0,ty-1,14,2,'X');prect(b,0,ty-1,14,1,'Y');pline(b,7,ty-1,7,ty-5,'W');polyFill(b,[[8,ty-5],[11,ty-2],[8,ty-2]],(x,y)=>pset(b,x,y,'u'));
  }else if(pose==='carry'){
    prect(b,8,9,5,4,'X');prect(b,8,9,5,1,'Y');pset(b,10,8,'u');pset(b,9,8,'6');pline(b,3,8,4,12,'N');
  }else{
    // Тримається за мамину спідницю або показує знахідку.
    pline(b,3,8,2,12,'N');pset(b,2,13,'m');pline(b,11,8,12,11-(frame===1?2:0),'M');pset(b,12,12-(frame===1?2:0),'m');
    if(frame===1)pset(b,13,8,'u');
  }
  return b;
}
const petrykFrame=HI(drawPetryk);
const petrykStrip=HI(pose=>{const b=pbuf(PET_W*4,PET_H);for(let n=0;n<4;n++)blitTo(b,drawPetryk(pose,n),n*PET_W,0);return b});

const NH_ACTIVITY={
  horpyna:{weave:'Горпина латає сіть, човник так і ходить.',work:'Горпина несе дошки до хатини.',stand:'Горпина поправляє хустку.'},
  petryk:{stand:'Петрик тримається біля матері й роздивляється все навколо.',play:'Петрик пускає по піску корабель із тріски.',carry:'Петрик несе кошик із дрібними знахідками.'}};
function nhPose(who,zone){
  const st=nhStage();
  if(who==='horpyna')return zone?(st>=4?'weave':'work'):'weave';
  if(zone)return st>=4?'play':'carry';
  return st>=4?'play':'stand';
}
function nhResidentHS(who,x,y,W,H,zone){
  const pose=nhPose(who,zone),id=NH_CARDS[who],w=who==='horpyna'?HOR_W:PET_W,h=who==='horpyna'?HOR_H:PET_H;
  const spec=obURL('nh:'+who+':'+pose,()=>(who==='horpyna'?horpynaFrame:petrykFrame)(pose,0));
  const strip=pxURL('nh-frames:'+who+':'+pose,()=>(who==='horpyna'?horpynaStrip:petrykStrip)(pose));
  return ob(id,'bpop',id,spec,x,y,W,H,NH_NPC[who].n,`<b>${NH_NPC[who].n}</b><br>${NH_ACTIVITY[who][pose]}`,{
    dialog:popB===id,cls:'nh-resident'+(popB===id?' sel':''),
    inner:innerAt(0,0,w,h,w,h,'nh-frames '+who+' '+pose,`background-image:url(${strip})`)});
}
function nhYardHS(W,H){
  if(!s.f.looked)return '';
  const key=nhHutKey(),spec=obURL('nh:hut:'+key,()=>nhHutArt(nhStage(),nhPartyDone()));
  const enter=!!nh().offer;
  const smoke=nhStage()>=3?smkIn(24,1,34,38):'';
  let h=enter?ob('nh:hut','zoneEnter','hut',spec,NH_HUT_X,NH_HUT_Y,W,H,nhSettled()?'Хатина Горпини':'Стара хатина',
      `<b>${nhSettled()?'Хатина Горпини':'Стара хатина'}</b><br>${nhSettled()?'Тут тепер живуть Горпина й Петрик.':'Зайти й подивитися, що вже зроблено.'}`,{inner:smoke})
    :ob('nh:hut','nhLook','',spec,NH_HUT_X,NH_HUT_Y,W,H,'Оглянути стару хатину',`<b>Стара хатина</b>${nh().look?'<br>'+NH_LOOK:''}`,{inner:smoke});
  if(horpynaPresent()){
    const i=nhSettled()?1:0;
    h+=nhResidentHS('horpyna',...NH_YARD_POS.horpyna[i],W,H,false)+nhResidentHS('petryk',...NH_YARD_POS.petryk[i],W,H,false);
  }
  return h;
}

/* ---- інтер'єр хатини (LZW×LZH): двері ліворуч, вікно, мисник, піч праворуч ---- */
function nhInteriorDraw(st,party){
  const b=pbuf(LZW,LZH,'0'),wall=st>=2?NH_WALL:NH_OLDWALL;
  // Задня стіна-мазанка, світло від вікна й печі.
  hiRect(b,0,0,LZW,112,(i,j,x,y)=>{
    const win=Math.max(0,1-Math.hypot(x-124,y-48)/(st>=2?110:70)),stove=st>=3?Math.max(0,1-Math.hypot(x-262,y-90)/90)*(party?.5:.3):0;
    let v=.36+win*.42+stove-(y<14?.2:0)+(hh2(i>>2,j>>2)-.5)*.1;
    if(st<2&&((x>36&&x<52&&y>60&&y<82)||(x>186&&x<206&&y>22&&y<50)))return (Math.floor(x/2)+Math.floor(y/2))%3?'W':'V';
    if(party)v+=.06;
    return wall[Math.max(0,Math.min(3,Math.floor(v*4)))]});
  // Глиняна долівка.
  hiRect(b,0,112,LZW,38,(i,j,x,y)=>{const v=.45+(y-112)/90+(hh2(i>>2,j>>1)-.5)*.14+(party?.05:0);return ['8','L','M','9'][Math.max(0,Math.min(3,Math.floor(v*4)))]});
  pline(b,0,112,LZW,112,'L');prect(b,0,108,LZW,4,st>=2?'M':'a');prect(b,0,108,LZW,1,st>=2?'N':'b');
  // Стеля: дошки й сволок; до перекриття — діра в небо.
  prect(b,0,0,LZW,6,'V');for(let x=0;x<LZW;x+=18)pline(b,x,0,x,5,'W');
  prect(b,0,6,LZW,6,'X');prect(b,0,6,LZW,1,'Y');prect(b,0,11,LZW,1,'W');
  if(st<3){polyFill(b,[[150,0],[236,0],[228,10],[160,11]],(x,y)=>pset(b,x,y,y<4?'B':y<8?'C':'R'));for(const x of[168,190,212])pline(b,x,0,x+2,11,'V');pset(b,180,3,'u');pset(b,205,2,'6')}
  // Лава попід задньою стіною.
  prect(b,74,96,74,4,'X');prect(b,74,96,74,1,'Y');for(const x of[78,110,142])prect(b,x,100,3,8,'W');
  // Сміття й листя до розчищення.
  if(st<1)for(let k=0;k<40;k++){const x=20+(k*53)%280,y=112+(k*17)%34;prect(b,x,y,3+(k%3),1,k%4?'W':'X');if(k%5===0)pset(b,x+1,y-1,'l')}
  // Рушник над вікном і сіті біля нього — після переселення.
  if(st>=4){prect(b,104,24,40,2,'u');for(let x=106;x<142;x+=4)pset(b,x,25,'i');prect(b,104,26,3,12,'u');prect(b,141,26,3,12,'u');
    hiRect(b,182,30,24,40,(i,j,x,y)=>((Math.floor(x)+Math.floor(y))%4===0||(Math.floor(x)-Math.floor(y))%4===0)?'b':'');pline(b,182,30,206,30,'X');}
  // Свято: гілочки калини на сволоку.
  if(party)for(const x of[56,150,212]){
    pline(b,x,12,x+3,24,'s');pline(b,x+1,12,x+7,20,'s');
    for(const[dx,dy]of[[0,13],[4,15],[6,19],[2,22],[8,18]])hiRect(b,x+dx-1,dy,4,3,(i,j,px,py)=>((px-x-dx-1)**2+(py-dy-1.5)**2<1.6)?(py<dy+1.2?'l':'k'):'');
    for(const[dx,dy]of[[3,25],[4,24],[5,25],[4,26],[9,22],[10,21],[9,23],[1,26]])pset(b,x+dx,dy,(dx+dy)%2?'i':'j')}
  return b;
}
const nhInteriorBg=()=>nhInteriorDraw(nhStage(),nhPartyDone());
const nhBgKey=()=>nhHutKey();

function nhDoorExitArt(){
  const st=nhStage(),b=pbuf(36,80);
  prect(b,0,0,36,80,'W');prect(b,0,0,3,80,'X');prect(b,33,0,3,80,'V');prect(b,0,0,36,3,'X');
  prect(b,4,4,28,76,st>=2?'X':'x');
  if(st>=2){for(const x of[11,18,25])pline(b,x,4,x,79,'W');prect(b,4,4,28,1,'Y');prect(b,26,40,3,3,'g')}
  else{polyFill(b,[[4,4],[18,8],[18,79],[4,79]],(x,y)=>pset(b,x,y,(x+y)%5?'V':'W'));for(let y=10;y<78;y+=9)pset(b,22+(y%3),y,'6')}
  return b;
}
function nhNotchesArt(){
  const b=pbuf(10,70);prect(b,2,0,6,70,'X');prect(b,2,0,1,70,'Y');prect(b,7,0,1,70,'V');
  for(const[y,d]of[[22,1],[30,2],[36,1],[44,3],[50,2]])  {pline(b,2,y,6,y,'V');for(let k=0;k<d;k++)pset(b,4+k,y+2,'W')}
  if(nhSettled()){pline(b,2,58,6,58,'b');pset(b,4,60,'W')}
  return b;
}
function nhWindowArt(state,hl){
  const b=pbuf(40,40);prect(b,0,0,40,40,'W');prect(b,0,0,40,2,'X');prect(b,2,2,36,34,state?'S':'x');
  if(state){hiRect(b,2,2,36,34,(i,j,x,y)=>y<14?'R':y<26?'S':'T');prect(b,19,2,2,34,'W');prect(b,2,18,36,2,'W');pset(b,6,6,'U');pset(b,25,6,'U');prect(b,0,36,40,4,'Y')}
  else{pline(b,2,2,37,35,'X');pline(b,37,2,2,35,'X');pline(b,2,3,36,35,'Y');prect(b,0,36,40,4,'W');for(const[x,y]of[[8,10],[30,26]])pset(b,x,y,'6')}
  return b;
}
function nhMysnykArt(){
  const b=pbuf(28,44);prect(b,0,0,28,44,'.');prect(b,0,0,2,44,'X');prect(b,26,0,2,44,'X');
  for(const y of[12,26,40]){prect(b,0,y,28,3,'Y');prect(b,0,y+2,28,1,'W')}
  // Глиняні миски з поливою й калиновим розписом; світло зліва.
  for(const[x,y]of[[3,3],[11,4],[19,3],[4,17],[13,18],[20,17]]){
    hiRect(b,x,y,7,9,(i,j,px,py)=>{const d=((px-x-3.5)/3.5)**2+((py-y-6)/4)**2;if(d>1||py<=y+2)return'';return d>.7?'c':py<y+4?'O':(px-x)<3?'e':'d'});
    pset(b,x+3,y+6,'i');pset(b,x+2,y+7,'j');pset(b,x+4,y+7,'k')}
  prect(b,6,31,16,9,'d');prect(b,6,31,16,1,'e');pset(b,13,35,'i');
  return b;
}
function nhStoveArt(state,hl){
  const b=pbuf(84,88),R=state?NH_WALL:NH_OLDWALL;
  // Комин угору, сама піч, припічок і чело.
  prect(b,50,0,18,30,R[1]);prect(b,50,0,3,30,R[3]);prect(b,65,0,3,30,R[0]);prect(b,49,0,1,30,'L');prect(b,68,0,1,30,'L');for(let y=6;y<30;y+=7)pline(b,51,y,66,y,R[0]);
  if(!state){polyFill(b,[[50,6],[58,0],[68,0],[68,12]],(x,y)=>pset(b,x,y,'.'));pset(b,56,14,'W');pset(b,61,20,'X')}
  hiRect(b,0,26,84,62,(i,j,x,y)=>{const v=.82-(x)/160-(y-26)/200+(hh2(i>>1,j>>1)-.5)*.1;if(!state&&((Math.abs(x-30)<1&&y>40&&y<70)||(Math.abs(x-60+(y-30)*.2)<.8&&y>30&&y<60)))return'L';return R[Math.max(0,Math.min(3,Math.floor(v*4)))]});
  prect(b,0,26,84,2,R[3]);prect(b,0,60,84,3,R[0]);prect(b,0,60,84,1,R[3]);
  prect(b,12,34,30,22,'x');polyFill(b,[[12,40],[18,34],[36,34],[42,40],[42,56],[12,56]],(x,y)=>pset(b,x,y,state?'V':'x'));
  if(state){prect(b,18,48,18,8,'K');prect(b,20,50,14,5,'J');prect(b,24,52,6,3,'I');
    pline(b,56,34,60,30,'i');pset(b,58,32,'j');pset(b,60,34,'k')}
  else{prect(b,20,49,10,7,'W');prect(b,22,47,6,2,'d');pset(b,24,46,'c')}
  if(nhPartyDone()){prect(b,52,52,10,8,'d');prect(b,52,52,10,1,'e');prect(b,64,54,8,6,'c')}
  return b;
}
function nhSvolokArt(){
  const b=pbuf(24,24);prect(b,0,0,24,8,'X');prect(b,0,0,24,1,'Y');prect(b,0,7,24,1,'W');
  hiRect(b,3,1,6,6,(i,j,x,y)=>Math.hypot(x-6,y-4)<2.6?(Math.hypot(x-6,y-4)<1.2?'Y':'V'):'');for(const[dx,dy]of[[0,-3],[0,3],[-3,0],[3,0]])pset(b,6+dx,4+dy,'V');
  pline(b,14,2,18,2,'V');pline(b,16,0,16,5,'V');
  prect(b,20,8,2,6,'G');hiRect(b,17,13,7,8,(i,j,x,y)=>Math.abs(Math.hypot(x-20.5,y-16)-2.6)<.8&&y>15?'G':'');
  return b;
}
function nhCornerArt(){
  const b=pbuf(27,20);prect(b,0,14,27,3,'Y');prect(b,0,16,27,1,'W');prect(b,2,17,2,3,'W');prect(b,23,17,2,3,'W');
  // Перо чайки за мушлею, мушля, камінець-«драконове яйце», коник (якщо подарований), свищик-пташка.
  pline(b,4,13,6,3,'u');pline(b,5,13,7,4,'6');
  hiRect(b,0,8,7,6,(i,j,x,y)=>((x-3.5)/3.4)**2+((y-11.5)/2.6)**2<=1?(y<11?'u':'6'):'');
  hiRect(b,7,10,4,4,(i,j,x,y)=>((x-9)/2)**2+((y-12)/2)**2<=1?(x<9?'H':'G'):'');
  if(nhHorseGiven())pblit(b,ICO.o_horse.slice(1,11).map(r=>r.slice(1,10)),11,4);
  prect(b,21,10,5,4,'w');prect(b,21,10,5,1,'j');pset(b,25,9,'w');pset(b,22,12,'x');
  return b;
}
function nhRubbleArt(){
  const b=pbuf(84,44);
  hiRect(b,0,10,84,34,(i,j,x,y)=>{const top=26-Math.sin(x/84*Math.PI)*16+(hh2(i>>2,0)-.5)*4;if(y<top)return'';const v=hh2(i>>1,j>>1);return v<.25?'W':v<.5?'X':v<.75?'L':'M'});
  ppoly(b,[[4,20],[78,8],[80,13],[6,25]],'W');pline(b,5,20,78,9,'Y');
  for(const[x,y]of[[20,30],[44,22],[60,30]])pline(b,x,y,x+6,y-2,'X');
  pset(b,38,30,'l');pset(b,52,26,'k');pset(b,30,24,'l');
  return b;
}
function nhSettleArt(){
  const b=pbuf(60,30);
  for(let k=0;k<5;k++){prect(b,2+k*2,20-k*3,46,3,k%2?'X':'Y');prect(b,2+k*2,22-k*3,46,1,'W')}
  hiRect(b,46,8,14,18,(i,j,x,y)=>((x-53)/7)**2+((y-18)/9)**2<=1?((Math.floor(x)+Math.floor(y))%3?'M':'N'):'');
  return b;
}
function nhTableArt(festive){
  const b=pbuf(66,34);prect(b,2,8,62,4,'Y');prect(b,2,11,62,1,'W');prect(b,6,12,3,22,'W');prect(b,57,12,3,22,'W');
  prect(b,18,6,30,3,'u');for(let x=20;x<46;x+=4)pset(b,x,7,'i');prect(b,18,9,3,6,'u');prect(b,45,9,3,6,'u');
  hiRect(b,24,0,12,7,(i,j,x,y)=>((x-30)/6)**2+((y-6)/5.5)**2<=1?(y<3?'e':'d'):'');
  // Після новосілля на столі лишаються хлібина й свічка.
  prect(b,52,1,2,6,'O');pset(b,52,0,'I');pset(b,53,0,'h');
  if(festive){hiRect(b,38,2,10,5,(i,j,x,y)=>((x-43)/5)**2+((y-5)/2.5)**2<=1?(y<4?'g':'f'):'');prect(b,8,4,7,4,'N');prect(b,9,3,5,1,'R');pset(b,52,4,'I');prect(b,52,5,1,3,'O')}
  return b;
}

/* ---- живі шари інтер'єру: мешканці, тепле світло печі після складання ---- */
function nhInteriorScenery(){
  let h='';
  if(horpynaPresent())h+=nhResidentHS('horpyna',...NH_ZONE_POS.horpyna,LZW,LZH,true)+nhResidentHS('petryk',...NH_ZONE_POS.petryk,LZW,LZH,true);
  if(nhStage()>=3)h+=`<i class="nh-warm${nhPartyDone()?' party':''}" data-sk="nh-warm" data-sig="${nhHutKey()}" style="${PCT(176,30,144,112,LZW,LZH)}" aria-hidden="true"></i>`;
  if(nhSettled())h+=`<i class="nh-warm lamp${nhPartyDone()?' party':''}" data-sk="nh-lamp" data-sig="${nhHutKey()}" style="${PCT(140,48,120,80,LZW,LZH)}" aria-hidden="true"></i>`;
  return h;
}

/* ---- картки Горпини й Петрика: та сама будова, що й у Зиновія ---- */
function nhCardBody(who){
  const N=NH_NPC[who];
  const desc=who==='horpyna'?(nhSettled()?'Плете сіті й ятері. Тепер живе з Петриком у своїй хатині біля маяка.':'Плете сіті й ятері. Поки що вони з Петриком живуть у маяку.'):
    (nhSettled()?'Горпинин син. Має в хатині власний куточок із дивовижами.':'Горпинин син. Нишпорить по калюжах і приносить дивовижі.');
  const role=who==='horpyna'?MST.horpyna.role:'малий шукач дивовиж';
  const talk=btn('Поговорити','nhTalk',who)+(who==='horpyna'?nhHorpynaButtons():'');
  return `<div class="pcard zinovii-profile">${pimg(faceURL(N.face),48,48,'','')}<div><span class="role">${role}</span><span class="m">${desc}</span></div></div>`+
    zinoviiTopicGroup('Розмова',talk);
}
function nhPopHTML(id){
  const who=id===NH_CARDS.petryk?'petryk':'horpyna',n=NH_NPC[who].n;
  return `<div class="bpop zinovii-pop nh-pop" data-card="${id}" role="dialog" aria-label="${n}"><div class="bph"><b>${n}</b><button type="button" class="bpx" data-a="bpop" data-i="" aria-label="Закрити картку: ${n}">✕</button></div>${nhCardBody(who)}</div>`;
}
const nhInlineCard=who=>`<div class="card zinovii-card nh-card"><b class="npc">${NH_NPC[who].n}</b>${nhCardBody(who)}</div>`;
function focusNhCard(id,open){
  if(!nhCardContext()||!localCanAct())return;
  document.querySelector(open?'#popl .nh-pop .bpx':`#stage [data-sk="${id}"]`)?.focus({preventScroll:true});
}
