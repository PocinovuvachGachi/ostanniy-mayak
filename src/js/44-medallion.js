/* Спільний знак drawKeeperSign. Патина закриває пікселі до очищення відповідних ділянок. */
const MED_SIZE=64;
function medSurfaceArt(id,bits){
  const b=pbuf(MED_SIZE,MED_SIZE);
  b.ng=1;
  ppoly(b,[[26,9],[26,4],[29,1],[35,1],[38,4],[38,9],[35,12],[29,12]],'e');
  prect(b,30,4,5,4,'0');
  for(let y=10;y<MED_SIZE;y++)for(let x=0;x<MED_SIZE;x++){
    const dx=x-32,dy=y-35,r=Math.hypot(dx,dy);
    if(r>27)continue;
    const a=Math.atan2(dy,dx);
    pset(b,x,y,r>25?'d':r>22&&Math.cos(a*24)>.85?'c':r>23?'f':hh2(x,y)<.08?'e':'f');
  }
  if(id==='face'){
    drawKeeperSign(b,17,19,.23,'c','d');
  }else{
    for(let k=0;k<24;k++){
      const a=k*Math.PI/12;
      pline(b,Math.round(32+Math.cos(a)*17),Math.round(35+Math.sin(a)*17),
        Math.round(32+Math.cos(a)*20),Math.round(35+Math.sin(a)*20),'d');
    }
    for(const [x,y,w,h] of [[24,25,4,12],[36,28,5,15],[29,43,7,3]]){
      prect(b,x,y,w,h,'c');pline(b,x,y+h-1,x+w-1,y+h-1,'d');
    }
  }
  for(let y=9;y<MED_SIZE;y++)for(let x=0;x<MED_SIZE;x++){
    const slot=medQuadrant(x/MED_SIZE,y/MED_SIZE);
    if(Math.hypot(x-32,y-35)>25||(bits&(1<<slot)))continue;
    const grain=hh2(x,y);
    pset(b,x,y,grain<.1?'k':grain>.88?'l':'k');
  }
  if(id==='face'&&!(bits&2)){pline(b,42,26,45,25,'l');pline(b,42,28,45,27,'l')}
  return b;
}
const medQuadrant=(x,y)=>(x>=.5?1:0)+(y>=.5?2:0);
const medSurfaceURL=(id,bits)=>pxURL('med:'+id+':'+bits,()=>medSurfaceArt(id,bits));
const medBenchButton=()=>medBenchReady()?btn('Мідний медальйон на верстаку','medBench'):'';
let medStroke=null;
function medBenchHTML(){
  const id=s.medallion.side,side=id==='face'?'Лицьовий бік':'Зворот';
  // Залишаємо зображення тим самим DOM-вузлом, доки палець або миша на ньому.
  const bits=medStroke?.id===id?medStroke.bits:s.medallion[id];
  return `<div class="bpop wide med-bench" role="dialog" aria-label="Мідний медальйон на верстаку">
    <div class="bph"><b>Верстак</b><button type="button" class="bpx" data-a="bpop" data-i="" aria-label="Закрити">✕</button></div>
    <div class="med-surface"><b>${side}</b><img class="px" draggable="false" data-med-side="${id}" src="${medSurfaceURL(id,bits)}" alt="${side} медальйона">
    <p class="m">Проведи по патині пальцем або мишею. Можна скористатися кнопкою очищення.</p></div>
    ${artDetailHTML('medallion','bench')}</div>`;
}
function medPointerMove(e){
  const st=medStroke;
  if(!st||st.pointer!==e.pointerId)return;
  const r=st.el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
  const dx=x-st.x,dy=y-st.y,d=Math.hypot(dx,dy);
  if(d<.04)return;
  const steps=Math.min(50,Math.ceil(d/.04));
  for(let i=1;i<=steps;i++){
    const a=st.x+dx*i/steps,b=st.y+dy*i/steps;
    if(Math.hypot(a-.5,b-35/MED_SIZE)<=25/MED_SIZE)medClean(st.id,medQuadrant(a,b));
  }
  st.x=x;st.y=y;
  st.el.src=medSurfaceURL(st.id,s.medallion[st.id]);
}
function medPointerEnd(e){
  if(medStroke?.pointer!==e.pointerId)return;
  medStroke=null;dirty=1;
}
document.addEventListener('pointerdown',e=>{
  const el=e.target.closest?.('[data-med-side]');
  if(!el||!medAtBench()||medStroke||e.button!==0)return;
  const r=el.getBoundingClientRect(),id=el.dataset.medSide;
  medStroke={el,id,bits:s.medallion[id],pointer:e.pointerId,x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};
  el.setPointerCapture?.(e.pointerId);
});
document.addEventListener('pointermove',medPointerMove);
document.addEventListener('pointerup',medPointerEnd);
document.addEventListener('pointercancel',medPointerEnd);
document.addEventListener('lostpointercapture',medPointerEnd);

// Дотик до огляду відразу після мазка може лишитися без синтетичного click.
// Підтверджуємо лише короткий рух на тій самій кнопці; сама дія ідемпотентна.
let medInspectTouch=null;
document.addEventListener('pointerdown',e=>{
  const button=e.pointerType==='touch'&&e.target.closest?.('.med-bench [data-a="medInspect"]:enabled');
  if(button)medInspectTouch={button,id:e.pointerId,x:e.clientX,y:e.clientY};
});
document.addEventListener('pointerup',e=>{
  const tap=medInspectTouch;
  if(tap?.id!==e.pointerId)return;
  medInspectTouch=null;
  if(tap.button.contains(e.target)&&Math.hypot(tap.x-e.clientX,tap.y-e.clientY)<10)tap.button.click();
});
document.addEventListener('pointercancel',e=>{if(medInspectTouch?.id===e.pointerId)medInspectTouch=null});
