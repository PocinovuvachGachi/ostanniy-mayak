/* Світ має крок 48. Камера переводить локальні одиниці в CSS px, DPR
   застосовує браузер. Стан живе лише до кінця цього екземпляра бою. */
let arenaCamera=null;
const cameraButtons=()=>'<div class="cam-tools" role="group" aria-label="Камера поля бою">'+
  [['hero','До героя'],['fit','Вся арена'],['out','−','Віддалити'],['in','+','Наблизити'],
   ['left','←','Огляд ліворуч'],['up','↑','Огляд угору'],['down','↓','Огляд униз'],['right','→','Огляд праворуч']]
  .map(([id,label,name])=>`<button type="button" data-camera="${id}" aria-label="${name||label}">${label}</button>`).join('')+'</div>';
function cameraCell(c,v,x,y){
  const i=Math.floor((x-v.x)/v.p),j=Math.floor((y-v.y)/v.p);
  return inBounds(c,i,j)?i+','+j:null;
}
function mountCamera(c){
  const old=arenaCamera,box=c&&$('arena-view');
  if(old&&old.c===c&&old.box===box)return;
  old?.dispose();arenaCamera=null;
  if(!c||!box?.addEventListener)return;
  const world=$('gwrap'),panel=box.closest('.tac'),tools=panel.querySelector('.cam-tools');
  const {w,h}=gridSize(c),v=old?.c===c?old.v:{mode:'auto'};
  const ctl=new AbortController(),points=new Map(),timers=[];
  const on=(el,t,f,options={})=>el.addEventListener(t,f,{...options,signal:ctl.signal});
  let raf=0,hold=0,start=null,pinch=null,blocked=false,allow=null,drag=false;
  const limit=(off,n,size)=>n<=size?(size-n)/2:clamp(off,size-n,0);
  const transform=()=>`translate(${v.x}px,${v.y}px) scale(${v.p/48})`;
  // CSS інтерполює зсув і масштаб. На початку вводу підхоплюємо
  // показаний кадр, у тому числі коли наступний ще чекає в rAF.
  let following=false;
  function freeze(){
    if(!following)return;
    following=false;
    cancelAnimationFrame(raf);
    const css=getComputedStyle(world).transform;
    const m=css==='none'?new DOMMatrixReadOnly():new DOMMatrixReadOnly(css);
    v.x=m.e;v.y=m.f;v.p=48*m.a;
    world.style.transition='none';
    world.style.transform=transform();
  }
  function paint(smooth=false){
    following=smooth&&!RM();
    v.x=limit(v.x,w*v.p,v.a);v.y=limit(v.y,h*v.p,v.b);
    cancelAnimationFrame(raf);
    raf=requestAnimationFrame(()=>{
      world.style.transition=following?'transform 150ms ease-out':'none';
      world.style.transform=transform();
    });
  }
  function frame(x,y,p,smooth=false){
    v.p=clamp(p,v.fit,96);v.x=v.a/2-(x+.5)*v.p;v.y=v.b/2-(y+.5)*v.p;
    paint(smooth);
  }
  function pair(x,y,X,Y,p,smooth){
    frame((x+X)/2,(y+Y)/2,Math.min(p,v.a/(Math.abs(x-X)+3),v.b/(Math.abs(y-Y)+3)),smooth);
  }
  function initial(){
    if(v.fit>=36)return frame(c.hx,c.hy,v.fit);
    let target=null,d=Infinity;
    for(const u of alive(c)){
      if(u.hid||u.gone||EN[u.t].struct)continue;
      const r=dist(c.hx,c.hy,u.x,u.y);
      if(r<d){target=u;d=r}
    }
    if(target)pair(c.hx,c.hy,target.x,target.y,48);
    else frame(c.hx,c.hy,48);
  }
  function cancel(){
    clearTimeout(hold);points.clear();start=pinch=allow=null;blocked=true;
  }
  function resize(){
    const a=box.clientWidth,b=box.clientHeight;
    if(!a||!b||a===v.a&&b===v.b&&w===v.w&&h===v.h)return;
    cancel();
    const x=(v.a/2-v.x)/v.p-.5,y=(v.b/2-v.y)/v.p-.5;
    Object.assign(v,{a,b,w,h,fit:Math.min(a/w,b/h,60)});
    if(v.mode==='manual')frame(x,y,v.p);
    else if(v.mode==='fit')frame(0,0,v.fit);
    else initial();
  }
  function zoom(p,x=v.a/2,y=v.b/2,i=(x-v.x)/v.p,j=(y-v.y)/v.p){
    v.mode='manual';v.p=clamp(p,v.fit,96);v.x=x-i*v.p;v.y=y-j*v.p;paint();
  }
  function pan(dx,dy){
    v.mode='manual';v.x+=dx;v.y+=dy;paint();
  }
  const arrows={left:[1,0],right:[-1,0],up:[0,1],down:[0,-1]};
  function command(id){
    freeze();
    if(id==='hero'){v.mode='auto';frame(c.hx,c.hy,48)}
    else if(id==='fit'){v.mode='fit';frame(0,0,v.fit)}
    else if(arrows[id]){const [x,y]=arrows[id];pan(x*v.p,y*v.p)}
    else zoom(v.p*(id==='in'?1.25:.8));
  }
  on(tools,'click',e=>{const id=e.target.dataset.camera;if(id)command(id)});
  on(tools,'keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    const id=({'+':'in','=':'in','-':'out',ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'})[e.key];
    if(id){e.preventDefault();command(id)}
    e.stopPropagation();
  });
  const local=e=>{const r=box.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
  on(box,'wheel',e=>{
    if(!box.contains(document.activeElement)||e.ctrlKey||e.metaKey||!e.deltaY)return;
    e.preventDefault();freeze();zoom(v.p*(e.deltaY<0?1.25:.8),...local(e));
  },{passive:false});
  function fingers(){
    const [[x,y],[X,Y]]=points.values();
    return [(x+X)/2,(y+Y)/2,Math.max(1,Math.hypot(x-X,y-Y))];
  }
  function block(){clearTimeout(hold);blocked=true;hideTip()}
  on(box,'pointerdown',e=>{
    if(e.button!==0)return;
    freeze();
    const [x,y]=local(e),cell=e.target.closest('[data-a="c_cell"]');
    (cell||box).setPointerCapture(e.pointerId);
    points.set(e.pointerId,[x,y]);allow=null;
    if(points.size===1){
      drag=false;start={x,y,ox:v.x,oy:v.y,id:cameraCell(c,v,x,y)};
      blocked=!cell||cell.dataset.i!==start.id;
      if(!blocked&&e.pointerType!=='mouse')hold=setTimeout(()=>{
        block();showTip(cell,e.clientX,e.clientY);timers.push(setTimeout(()=>{if(tipEl===cell)hideTip()},2500));
      },450);
    }else{
      block();v.mode='manual';
      const [a,b,d]=fingers();pinch={d,p:v.p,i:(a-v.x)/v.p,j:(b-v.y)/v.p};
    }
  });
  function move(e){
    if(!points.has(e.pointerId))return;
    const [x,y]=local(e);points.set(e.pointerId,[x,y]);
    if(points.size>=2){
      const [a,b,d]=fingers();zoom(pinch.p*d/pinch.d,a,b,pinch.i,pinch.j);
    }else if(!pinch&&(drag||Math.hypot(x-start.x,y-start.y)>=8)){
      drag=true;
      block();v.x=start.ox;v.y=start.oy;pan(x-start.x,y-start.y);
    }
  }
  on(box,'pointermove',move);
  on(box,'pointerup',e=>{
    if(!points.has(e.pointerId))return;
    move(e);clearTimeout(hold);points.delete(e.pointerId);
    if(!blocked&&start.id===cameraCell(c,v,...local(e)))allow=start.id;
    if(!points.size)pinch=start=null;
  });
  on(box,'lostpointercapture',e=>{if(points.has(e.pointerId))cancel()});
  on(box,'pointercancel',cancel);on(window,'blur',cancel);
  on(box,'contextmenu',e=>e.preventDefault());
  on(box,'dragstart',e=>e.preventDefault());
  // Єдина активація через нативний click. Клавіатура й допоміжні засоби мають detail=0.
  on(box,'click',e=>{
    const cell=e.target.closest('[data-a="c_cell"]');
    if(e.detail&&(!allow||allow!==cell?.dataset.i||allow!==cameraCell(c,v,...local(e)))){
      e.preventDefault();e.stopImmediatePropagation();
    }
    allow=null;
  },{capture:true});
  function outside(x,y,m=.1){
    const a=v.x+(x+.5)*v.p,b=v.y+(y+.5)*v.p;
    return a<v.a*m||a>v.a*(1-m)||b<v.b*m||b>v.b*(1-m);
  }
  on(box,'keydown',e=>{
    if(!e.key.startsWith('Arrow')||e.shiftKey||!e.target.dataset.i)return;
    freeze();
    const [x,y]=e.target.dataset.i.split(',').map(Number),[dx,dy]=arrows[e.key.slice(5).toLowerCase()];
    const next=world.querySelector(`[data-i="${x-dx},${y-dy}"]`);
    e.stopPropagation();e.preventDefault();
    if(next){next.focus({preventScroll:true});if(outside(x-dx,y-dy))frame(x-dx,y-dy,v.p)}
  });
  function follow(list,k,total){
    if(v.mode!=='auto')return;
    const later=(delay,fn)=>timers.push(setTimeout(()=>{if(v.mode==='auto'&&!points.size)fn()},delay));
    // Один кадр на групу дій. Прихована фігура не є джерелом камери.
    let group=false;
    for(const e of list){
      if(e.t==='turn'){group=!!e.hidden;continue}
      if(e.t==='appear'){group=false;continue}
      if(group||!['shot','mv','bump'].includes(e.t))continue;
      const {x0,y0,x1,y1}=e;
      if(!inBounds(c,x0,y0)||!inBounds(c,x1,y1)||e.hidden)continue;
      group=true;
      later(e.at*k,()=>{if(outside(x0,y0)||outside(x1,y1))pair(x0,y0,x1,y1,v.p,true)});
    }
    later(total,()=>{if(outside(c.hx,c.hy))frame(c.hx,c.hy,v.p,true)});
  }
  const ro=new ResizeObserver(resize);ro.observe(box);
  resize();paint();
  if(v.mode==='auto'&&(!c.fx?.length||RM())&&outside(c.hx,c.hy,0))frame(c.hx,c.hy,v.p);
  arenaCamera={v,c,box,follow,dispose(){
    cancel();ro.disconnect();ctl.abort();cancelAnimationFrame(raf);timers.forEach(clearTimeout);
  }};
}
