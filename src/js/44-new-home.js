/* «Новий дім» (P4.6.6a): хатина у дворі за стадіями, її інтер'єр, Горпина й Петрик. Той самий піксель, палітра й світло зліва-згори,
   що в дворі, камбузі й портретах. Логіка й тексти — 27b-new-home.js. */
const NH_HUT_X=95,NH_HUT_Y=94;                    // вільна ділянка між маяком і кузнею (перевірено на повному дворі)
const HOR_W=22,HOR_H=32,PET_W=16,PET_H=24;
// До переселення родина живе в маяку, а вдень Горпина латає сіті посеред двору; після — біля своєї хатини.
const NH_YARD_POS={horpyna:[[288,176],[132,118]],petryk:[[313,184],[300,184]]};
const NH_ZONE_POS={horpyna:[202,78],petryk:[84,92]};
const NH_WALL=['L','M','N','O'],NH_OLDWALL=['9','a','M','b'],NH_THATCH=['V','X','Y','e'],NH_OLDTHATCH=['8','W','L','X'];

/* ---- хатина у дворі: 0 руїна … 4 житло; party — тепліше світло ----
   Мазанка в три чверті: фасад із дверима й вікном, затінена бічна стіна, чотирисхила стріха з навісом,
   призьба, комин. Малюємо в точній сітці (як мешканців), щоб стріха й побілка мали дрібну фактуру. */
function nhHutDraw(st,party,work){
  const b=npcBuf(34,46),fresh=st>=2,roofNew=st>=3,W=b.W;
  const set=(x,y,c)=>npcPut(b,x,y,c);
  const FW=fresh?['L','M','N','O','O']:['9','a','M','b','b'],SW=fresh?['L','L','M','N']:['8','9','a','M'];
  // Призьба (глиняний виступ) з підведеною смугою, фасад і бічна стіна.
  npcPoly(b,[[2,58],[39,58],[49,61],[49,65],[39,64],[2,64]],(x,y)=>y<59||(x>39&&y<60+(x-39)*.3)?(fresh?'Y':'a'):x>39?(fresh?'W':'9'):(fresh?(y>61?'W':'X'):'9'));
  npcPoly(b,[[3,30],[39,30],[39,59],[3,59]],(x,y)=>{
    if(!fresh&&((x>27&&x<35&&y>33&&y<40)||(x>5&&x<10&&y>50)))return (x+(y>>1))%3?'X':'V';  // осипана глина, видно тин
    const v=.82-(x-3)/70-(y-30)/120+(hh2(x>>1,y>>1)-.5)*.12;return npcRamp(FW,v,x,y)});
  npcPoly(b,[[39,30],[49,35],[49,62],[39,59]],(x,y)=>npcRamp(SW,.4-(x-39)/40+(hh2(x,y>>1)-.5)*.1,x,y));
  // Тінь від навісу стріхи.
  for(let x=3;x<49;x++)for(let k=0;k<3;k++){const y=(x<39?31:31+Math.round((x-39)*.5))+k;if(b.m[y*W+x])npcPut(b,x,y,k<2?(fresh?'L':'8'):(fresh?'M':'9'))}
  // Вікно: забите навхрест або нова рама з синіми лиштвами; після переселення світиться.
  if(st<2){for(let y=40;y<51;y++)for(let x=8;x<19;x++)set(x,y,'x');npcLine(b,8,40,18,50,'X');npcLine(b,8,41,17,50,'W');npcLine(b,18,40,8,50,'Y');npcLine(b,18,41,9,50,'X');}
  else{for(let y=39;y<52;y++)for(let x=7;x<20;x++)set(x,y,(x===7||x===19||y===39||y===51)?'R':'S');
    for(let y=41;y<50;y++)for(let x=9;x<18;x++)set(x,y,st>=4?(party?(y<44?'h':'I'):(y<44?'I':'J')):(y<45?'Q':'P'));
    for(let y=41;y<50;y++)set(13,y,'W');for(let x=9;x<18;x++)set(x,45,'W');if(st<4){set(10,42,'T');set(15,42,'T')}
    for(let x=6;x<21;x++)set(x,52,'Y')}
  // Двері: проломлені або нові дощані з клямкою.
  if(st<2){for(let y=41;y<59;y++)for(let x=25;x<34;x++)set(x,y,'x');npcPoly(b,[[25,41],[30,43],[30,58],[25,58]],(x,y)=>(x+y)%3?'V':'W')}
  else{for(let y=40;y<59;y++)for(let x=25;x<34;x++)set(x,y,x===25?'Y':x===33?'V':(x-25)%3===0?'W':'X');for(let x=24;x<35;x++)set(x,39,'Y');set(31,49,'g');set(31,50,'e');
    if(party)for(const [x,y] of [[27,41],[28,40],[30,40],[31,41],[29,40]])set(x,y,(x+y)%2?'i':'k')}
  // Стріха: передній схил і бічний гребінь, шари соломи, товстий звис.
  const R=roofNew?['W','X','Y','e','b']:['V','W','L','X','M'];
  const thatch=(x,y,v)=>{const band=(y%5===0)?-.3:0,straw=hh2(x,y>>2)<.22?-.25:hh2(x+7,y>>2)>.85?.18:0;return npcRamp(R,v+band+straw,x,y)};
  npcPoly(b,[[-1,33],[41,33],[35,7],[11,7]],(x,y)=>{
    // Діри в старій стрісі: рвані краї, крізь них — темні крокви.
    const hole=(cx,cy,rx,ry)=>((x+.5-cx)/rx)**2+((y+.5-cy)/ry)**2+(hh2(x,y)-.5)*.5<1;
    if(!roofNew&&(hole(20,17,6,4.5)||hole(32,24,3,3)))return (Math.abs((x-y*.6)%7)<1.2||Math.abs((x+y*.5)%9)<1)?'W':'x';
    return thatch(x,y,.82-(y-7)/60-(x>30?.1:0))});
  npcPoly(b,[[35,7],[41,33],[51,37],[44,11]],(x,y)=>thatch(x,y,.35-(x-38)/50));
  for(let x=-1;x<42;x++){set(x,33,roofNew?'W':'V');set(x,34,roofNew?'V':'x')}npcLine(b,41,33,51,37,roofNew?'W':'V');npcLine(b,41,34,51,38,'V');
  for(let x=11;x<36;x++)set(x,7,roofNew?'Y':'L');
  if(!roofNew)for(const [x,y] of [[2,35],[12,36],[37,35],[20,36]]){set(x,y,'L');set(x,y+1,'X')}  // звисає стара солома
  // Комин.
  if(roofNew){for(let y=0;y<10;y++)for(let x=31;x<36;x++)set(x,y,x===31?'O':x===35?'M':'N');for(let x=30;x<37;x++)set(x,0,'M')}
  else{for(let y=5;y<9;y++)for(let x=31;x<35;x++)set(x,y,(x+y)%2?'a':'9')}
  // До розчищення: бур'ян на призьбі, після переселення: лава, сіті на жердині, мальви.
  if(st<1)for(const x of[4,9,14,21,36,44]){npcLine(b,x,64,x-1,59,'k');set(x+1,62,'r');set(x-1,60,'l')}
  if(st>=4){for(let x=6;x<22;x++){set(x,56,'Y');set(x,57,'W')}set(7,58,'W');set(20,58,'W');
    npcLine(b,46,36,46,62,'X');npcLine(b,44,38,49,38,'X');for(let y=39;y<52;y+=2)npcLine(b,44,y,49,y+1,'N');
    for(const [x,top] of [[1,47],[3,50],[36,49]]){npcLine(b,x,59,x,top,'k');set(x,top,'i');set(x+1,top+1,'j');set(x-1,top+2,'i');set(x,top+4,'w')}}
  // Місце для плетіння (#179): рама з недоплетеною сіткою біля бічної стіни, ослінчик, кошик поплавців.
  if(work){npcLine(b,41,44,41,63,'X');npcLine(b,49,46,49,64,'W');npcLine(b,40,44,50,46,'Y');
    for(let y=46;y<57;y++)for(let x=42;x<49;x++)if(((x+y)%3===0||(x-y+30)%3===0)&&y<52+((x*3)%4))set(x,y,'N');
    for(let x=38;x<43;x++){set(x,61,'Y');set(x,62,'X')}set(38,63,'W');set(42,63,'W');
    for(let x=44;x<48;x++){set(x,62,'X');set(x,63,'W')}set(45,61,'d');set(46,61,'e')}
  b.m=null;return b;
}
const nhHutArt=HI(nhHutDraw);
const nhHutKey=()=>nhStage()+(nhPartyDone()?'p':'')+(nh().work?'w':'');

/* ---- Горпина й Петрик: кадри з єдиного дизайну (03b-npc-art.js) ---- */
function drawHorpyna(pose,frame){return npcSpriteHorpyna(pose,frame)}
const horpynaFrame=HI(drawHorpyna);
const horpynaStrip=HI(pose=>{const b=pbuf(HOR_W*4,HOR_H);for(let n=0;n<4;n++)blitTo(b,drawHorpyna(pose,n),n*HOR_W,0);return b});

function drawPetryk(pose,frame){return npcSpritePetryk(pose,frame)}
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
    dialog:popB===id,cls:'nh-resident'+(popB===id?' sel':''),z:NH_Z_FRONT+y+h,
    inner:innerAt(0,0,w,h,w,h,'nh-frames '+who+' '+pose,`background-image:url(${strip})`)});
}
/* Аудит P4.6.6f: у пізньому дворі всі будівлі мають широкі прямокутники з прозорими полями, вільної землі немає.
   Маленькі об'єкти «Нового дому» (мешканці, хатина, знак улову) лежать поверх цих полів, щоб клік по видимому
   персонажу чи хатині не потрапляв у прозорий край кузні, опудала чи ям. Центри будівель лишаються їхніми. */
const NH_Z_FRONT=400,NH_Z_HUT=260;
function nhYardHS(W,H){
  if(!s.f.looked)return '';
  const key=nhHutKey(),spec=obURL('nh:hut:'+key,()=>nhHutArt(nhStage(),nhPartyDone(),!!nh().work));
  const enter=!!nh().offer;
  const smoke=(nhStage()>=3?smkIn(22,0,34,46):'')+amberChimeInner(34,46);
  let h=enter?ob('nh:hut','zoneEnter','hut',spec,NH_HUT_X,NH_HUT_Y,W,H,nhSettled()?'Хатина Горпини':'Стара хатина',
      `<b>${nhSettled()?'Хатина Горпини':'Стара хатина'}</b><br>${nhSettled()?'Тут тепер живуть Горпина й Петрик.':'Зайти й подивитися, що вже зроблено.'}`,{inner:smoke,z:NH_Z_HUT})
    :ob('nh:hut','nhLook','',spec,NH_HUT_X,NH_HUT_Y,W,H,'Оглянути стару хатину',`<b>Стара хатина</b>${nh().look?'<br>'+NH_LOOK:''}`,{inner:smoke,z:NH_Z_HUT});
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
    /* сіті біля вікна тепер малює об'єкт «місце для плетіння» (до й після облаштування) */}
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
// Місце для плетіння в хатині (#179), 40×42 логічних = 60×63 точок; усе в межах буфера й hotspot.
// До облаштування — стара сіть на двох кілках і бухта мотузки; після — рама з недоплетеною сіткою,
// мотки на кілках, ослінчик і кошик поплавців. Кольори — рампи дерева й мотузки з NR, світло зліва.
function nhSkein(b,x0,y0,h){
  // Моток: кільце мотузки, перехоплене зверху, з видимими витками.
  npcPut(b,x0+3,y0,'W');npcPut(b,x0+4,y0,'W');
  for(let y=y0+1;y<y0+h;y++){const t=(y-y0)/h,w=Math.round(2+Math.sin(t*Math.PI)*2.2);
    for(let x=x0+3.5-w;x<=x0+3.5+w;x++){const edge=x<=x0+3.5-w+.5||x>=x0+3.5+w-.5;
      npcPut(b,x,y,edge?'X':((y*2+x)%5<1?'L':(y*2+x)%5<2?'M':(x<x0+3.5?'O':'N')))}}
  for(let x=x0+1;x<x0+7;x++)npcPut(b,x,y0+2,'W');
}
function nhNetMesh(b,x0,x1,top,bottomAt,col='X',hi='e'){
  // Ромбічна сіть: нитки через 6 точок (вічко видно), вузли світліші — читається на білій стіні.
  for(let x=x0;x<=x1;x++){const yb=bottomAt(x);for(let y=top;y<=yb;y++){const u=((x+y)%6+6)%6,v=((x-y)%6+6)%6;
    if(u===0&&v===0)npcPut(b,x,y,hi);else if(u===0||v===0)npcPut(b,x,y,col)}}
}
function nhWorksiteArt(built){
  const b=npcBuf(40,42),set=(x,y,c)=>npcPut(b,x,y,c);
  const peg=(x,y)=>{set(x,y,'V');set(x+1,y,'W');set(x+2,y,'X');set(x+1,y+1,'V')};
  if(!built){
    // Стара сіть провисає між двома кілками, бухта мотузки під нею.
    peg(14,6);peg(44,6);
    nhNetMesh(b,16,46,8,x=>8+Math.round(Math.sin((x-16)/30*Math.PI)*20)+((x*7)%5===0?3:0),'W','X');
    for(let x=16;x<47;x++)set(x,8+Math.round(Math.sin((x-16)/30*Math.PI)*3),'X');
    // Бухта мотузки висить на третьому кілку.
    peg(29,36);
    for(let r=0;r<3;r++)for(let a=0;a<48;a++){const ang=a/48*Math.PI*2,x=30.5+Math.cos(ang)*(7-r*1.6),y=48+Math.sin(ang)*(9-r*2);set(x,y,r%2?'W':'X')}
    for(let y=57;y<62;y++)set(33+(y%2),y,'X');
    b.m=null;return b}
  // Кілки з двома мотками мотузки ліворуч угорі.
  peg(3,4);peg(12,4);nhSkein(b,2,6,15);nhSkein(b,11,6,13);
  // Рама: стояки з об'ємом (світла грань ліворуч), поперечки, кілочки-кінці.
  for(const x0 of[23,53]){for(let y=3;y<59;y++){set(x0,y,'Y');set(x0+1,y,'X');set(x0+2,y,'W')}}
  for(let x=21;x<58;x++){set(x,4,'e');set(x,5,'Y');set(x,6,'X');set(x,7,'W')}set(20,5,'X');set(58,5,'W');
  for(let x=26;x<53;x++){set(x,52,'Y');set(x,53,'W')}
  // Верхня тятива з поплавцями й недоплетена сіть: ліва частина довша, права ще коротка.
  for(let x=26;x<53;x++)set(x,9,'X');
  nhNetMesh(b,26,52,10,x=>x<40?40-Math.round((x-26)*.15):Math.round(38-(x-40)*1.1));
  for(const x of[28,34,40,46])for(const [dx,dy,c] of[[0,8,'d'],[1,8,'e'],[0,9,'c'],[1,9,'d']])set(x+dx,dy,c);
  // Човник на нитці під недоплетеним краєм.
  set(47,26,'X');set(47,27,'X');for(let y=28;y<34;y++){set(46,y,'e');set(47,y,y<30?'Y':'X')}set(46,34,'W');
  // Настінна полиця внизу на кронштейнах: на ній стоїть рама, кошик і в'язка човників із котушками.
  for(let x=0;x<60;x++){set(x,59,'e');set(x,60,'Y');set(x,61,'X');set(x,62,'W')}
  for(const x of[4,52]){for(let k=0;k<4;k++)set(x+k,62-k<59?59:62,'W')}
  for(const [x,c1,c2] of[[3,'O','M'],[9,'N','L']]){for(let y=51;y<59;y++)for(let dx=0;dx<5;dx++){set(x+dx,y,(y===51||y===58)?'X':(y+dx)%3===0?c2:c1)}}
  for(let k=0;k<3;k++){for(let y=47;y<59;y++){set(15+k*2,y,k%2?'X':'Y')}set(15+k*2,46,'e')}
  // Кошик поплавців перед рамою: плетіння, обідок, поплавці з кори й один фарбований.
  for(let y=48;y<59;y++){const w=y<50?12:12-Math.round((y-50)*.4);for(let x=37-w;x<=37+w;x++){if(x<27)continue;
    const edge=x===37-w||x===37+w;set(x,y,edge?'V':((x+Math.floor(y/2))%2?'X':'Y'))}}
  for(let x=25;x<50;x++){set(x,47,'e');set(x,48,'d')}
  // Поплавці: овальні шматки кори (світла грань ліворуч) і один фарбований — біло-червоний.
  const flt=(x,y,a,b2,c3)=>{for(let dy=0;dy<4;dy++)for(let dx=0;dx<5;dx++){if((dy===0||dy===3)&&(dx===0||dx===4))continue;set(x+dx,y+dy,dy===3?c3:dx<2?a:b2)}};
  flt(26,43,'e','d','c');flt(32,43,'d','c','W');flt(38,43,'u','i','t');flt(44,43,'e','d','c');
  b.m=null;return b;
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
  const talk=btn('Поговорити','nhTalk',who)+(who==='horpyna'?nhHorpynaButtons():pkPetrykButtons());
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
