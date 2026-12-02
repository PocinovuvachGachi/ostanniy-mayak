/* Бурштин (P4.6.6e, #185): тюлень у точній сітці буфера, тими самими інструментами, що й мешканці (03b-npc-art.js).
   Палітра — та сама сіро-блакитна, що була в sealArt; очі бурштинові. Пози: idle (голова піднята), gift (з дарунком),
   happy (мружиться після погладжування), play (дивиться вгору, на рибку), stone (з дзвінким камінцем у пащі).
   Тюлень лежить на мокрому камені головою ліворуч, ласти й хвостові ласти видно. 30×22 логічних (45×33 точок). */
const AMB_R=['2','3','4','5','6'];
function amberSealBuf(pose='idle'){
  const b=npcBuf(30,22);
  // Камінь під тюленем.
  npcPoly(b,[[2,33],[5,25],[16,23],[34,22],[42,25],[44,33]],(x,y)=>npcRamp(['D','E','F','G'],.75-(y-22)/14-(x-2)/120,x,y));
  for(let x=3;x<44;x++)if(hh2(x,7)<.3)npcPut(b,x,32,'R');
  const up=pose==='play',tilt=pose==='happy';
  // Тулуб: видовжений еліпс, що звужується до хвоста; світле черево.
  for(let y=8;y<=31;y++)for(let x=8;x<=42;x++){
    const t=Math.max(0,(x-22)/18),rx=16,ry=6.6*(1-t*.55),cy=up?21.5-Math.max(0,22-x)*.18:22.6+t*.6;
    const nx=(x+.5-23)/rx,ny=(y+.5-cy)/ry;if(nx*nx+ny*ny>1)continue;
    const belly=ny>.45;npcPut(b,x,y,belly?(ny>.78?'5':'6'):npcRamp(AMB_R,npcLit(nx*.7,ny*.9)-.08,x,y));
  }
  // Плямки на спині (тюлень, а не камінь).
  for(const[x,y]of[[18,18],[24,17],[29,19],[21,20],[33,20],[27,21],[15,20],[25,19],[31,22]])npcPut(b,x,y,'2');
  // Хвостові ласти віялом праворуч.
  npcPoly(b,[[38,23],[44,19],[43,22],[45,26],[39,25]],(x,y)=>y<22?'5':'4');npcLine(b,40,23,44,20,'3');
  // Голова й шия: піднята (idle/stone/gift), запрокинута (happy), вгору (play).
  const hx=up?9:tilt?9:8.5,hy=up?11:tilt?13:14.5;
  npcEll(b,(hx+15)/2,(hy+21)/2,5.4,5.6,AMB_R,-.02);
  npcEll(b,hx,hy,5.6,5.2,AMB_R,0);
  const sx=up?hx-2.4:hx-4.4,sy=up?hy-3.6:tilt?hy-1.6:hy+1.6;   // морда
  npcEll(b,sx,sy,3.2,2.5,['4','5','6','7'],.05);npcLine(b,sx-2.4,sy+1.4,sx+1,sy+1.8,'3');
  npcPut(b,sx-2.6,sy-.6,'0');npcPut(b,sx-2.2,sy-1.2,'1');                       // ніс
  for(const d of[-1,1])npcLine(b,sx-1.5,sy+.4+d*.6,sx-6,sy+d*1.8+.6,'u');       // вуса
  // Очі: великі бурштинові, з темною зіницею й відблиском; щасливий — мружиться.
  const ex=up?hx-.6:hx-1.6,ey=up?hy-3.4:tilt?hy-2.6:hy-1.4;
  if(tilt){npcLine(b,ex-1.2,ey,ex+.8,ey-.8,'1');npcLine(b,ex+2.2,ey-.6,ex+4,ey-1.2,'1')}
  else for(const dx of[0,3.6]){npcPut(b,ex+dx,ey,'f');npcPut(b,ex+dx+1,ey,'f');npcPut(b,ex+dx,ey+1,'f');npcPut(b,ex+dx+1,ey+1,'0');npcPut(b,ex+dx,ey-1,'1');npcPut(b,ex+dx+1,ey-1,'1');npcPut(b,ex+dx,ey,'g')}
  // Передній ласт: спокійно на камені, щасливий — помахує.
  if(tilt)npcPoly(b,[[16,23],[21,15],[23,17],[19,25]],(x,y)=>y<19?'5':'4');
  else npcPoly(b,[[14,25],[20,24],[22,28],[15,29]],(x,y)=>y<27?'5':'4');
  // Реквізит біля морди — не на очах.
  if(pose==='gift')for(const[x,y,c]of[[3,30,'O'],[4,30,'u'],[5,30,'O'],[4,29,'O']])npcPut(b,x,y,c);
  if(pose==='stone'){npcEll(b,sx-2.6,sy+3.4,2.2,1.8,['D','E','F','G'],.2);npcPut(b,sx-3.4,sy+2.6,'H');npcPut(b,sx-3,sy+2.4,'q')}
  return npcSpriteDone(b);
}
// Зворотна сумісність: чинні SHF.seal/sealgift малюють тим самим новим спрайтом (у той самий буфер 30×22).
function sealArt(b,gift){const t=amberSealBuf(gift?'gift':'idle');if(b.W===t.W&&b.H===t.H){b.p=t.p;return}blitTo(b,t,0,0)}

/* ---- дерев'яна рибка Петрика (реквізит гри) і дзвінкий камінець ---- */
function amberToyArt(){const b=npcBuf(8,5);npcEll(b,5,3.6,3.6,1.8,['W','X','Y','e'],.1);npcPoly(b,[[8,3.5],[11,1],[11,6]],()=>'X');npcPut(b,3,3,'x');npcLine(b,5,2,5,5,'W');return npcSpriteDone(b)}
function amberStoneArt(){const b=npcBuf(6,5);npcEll(b,4.5,4,3.4,2.6,['F','G','H','q'],.15);npcPut(b,3,3,'u');return npcSpriteDone(b)}

/* ---- вітряний дзвіночок біля хатини: камінець і мушлі на нитках ---- */
function amberChimeArt(){
  const b=npcBuf(10,18);
  npcLine(b,1,1,14,1,'W');npcLine(b,1,2,14,2,'X');                     // планка під стріхою
  for(const x of[3,7.5,12])npcLine(b,x,3,x,x===7.5?13:10,'N');         // нитки
  npcEll(b,7.5,16,2.6,2.2,['F','G','H','q'],.15);npcPut(b,6.5,15,'u');  // дзвінкий камінець посередині
  for(const[x,y]of[[3,12],[12,12]]){npcEll(b,x,y,1.8,1.6,['6','7','u','u'],.1);npcLine(b,x-1,y,x+1,y-1,'5')} // мушлі
  for(const[x,y]of[[3,6],[12,6],[7.5,7]])npcPut(b,x,y,'v');            // червоні намистини
  return npcSpriteDone(b);
}

/* ---- на березі: Бурштин на камені (картка) і Петрик на сухому піску (декор, не картка) ---- */
const AMB_POS=[194,44];        // той самий камінь, що й у SHF.seal/sealgift (на 3 вище, щоб рамка не зачіпала уламків)
const AMB_PETRYK_POS=[264,94]; // сухий пісок праворуч від уламків, далеко від води
function amberHS(W,H){
  if(!amberHere())return '';
  const pose=amberPose(),fx=amberFxOn()?amberFx:null;
  const toy=fx&&fx.toy?`<i class="amb-toy${fx.pose==='stone'?' stone':''}" style="background-image:url(${pxURL(fx.pose==='stone'?'amb:stone':'amb:toy',fx.pose==='stone'?amberStoneArt:amberToyArt)})" aria-hidden="true"></i>`:'';
  let h=ob(AMB_CARD,'bpop',AMB_CARD,obURL('amber:'+pose,()=>amberSealBuf(pose)),AMB_POS[0],AMB_POS[1],W,H,'Бурштин',
    '<b>Бурштин</b><br>Лежить на камені до кінця відпливу. Можна погладити, спостерігати чи погратися з ним разом із Петриком.',
    {z:NH_Z_HUT+AMB_POS[1],dialog:popB===AMB_CARD,cls:'amber'+(fx?' amb-'+fx.pose:'')+(popB===AMB_CARD?' sel':''),idle:'amb-idle',inner:toy});
  const spec=obURL('nh:petryk:stand',()=>petrykFrame('stand',0)),strip=pxURL('nh-frames:petryk:stand',()=>petrykStrip('stand'));
  h+=ob('amb:petryk','','',spec,AMB_PETRYK_POS[0],AMB_PETRYK_POS[1],W,H,'','',{cls:'nh-resident',z:-5,inner:innerAt(0,0,PET_W,PET_H,PET_W,PET_H,'nh-frames petryk stand',`background-image:url(${strip})`)});   // декор — позаду точок берега
  return h;
}
/* ---- на хатині: дзвіночок під стріхою праворуч від дверей. Двір навколо хатини тісний (маяк, кузня, Горпина, Зиновій),
   тож дзвіночок — частина зображення хатини (декоративний вкладений шар, гойдається), а оглядають його з картки Петрика. ---- */
function amberChimeSmallArt(){
  const b=npcBuf(6,11);npcLine(b,0,0,8,0,'W');
  for(const x of[1.5,4.5,7.5])npcLine(b,x,1,x,x===4.5?11:8,'L');
  npcEll(b,4.5,13.4,2,1.7,['D','E','F','G'],.15);npcPut(b,3.6,12.6,'H');
  for(const x of[1.5,7.5])npcEll(b,x,9.6,1.3,1.2,['6','7','u','u'],.1);
  b.m=null;return b;   // без чорного контуру: дрібна річ під стріхою, як нитки й мушлі на тлі стіни
}
function amberChimeInner(w,h){
  if(!amberChimeShown())return '';
  return innerAt(24.5,21,6,11,w,h,'amb-chime-in',`background-image:url(${pxURL('amb:chime-s',amberChimeSmallArt)})`);
}
