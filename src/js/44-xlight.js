/* ============ РУХОМЕ СВІТЛО Й ПАНЕЛЬ ІНСТРУМЕНТІВ: ВИГЛЯД І ВВІД (P4.7.2) ============
   Пляма — той самий растр, що й чинні вогні сцен (lightURL: смуги яскравості з дизерингом, mix-blend-mode: screen),
   лише одне джерело розміром 2r×2r, яке рухається над базовим світлом зони (lightLayers лишається як було).
   Невиявлені деталі малюються в шарі .xl-hid, видимому тільки крізь маску плями. Позиції в логічних координатах
   сцени (LZW×LZH), тож не залежать від масштабу, прокрутки чи щільності пікселів. */

Object.assign(ICO,{
  xhand:['............','....d.d.....','...dedede...','...dedede.d.','...deeeedde.','...deeeeede.','..ddeeeeed..','..deeeeeed..','...deeeed...','....dddd....','............','............']
});

/* ---- піксельні деталі (палітра трюму) ---- */
function xlWearArt(){
  const b=pbuf(34,10);
  for(const [x,y,w] of [[1,6,30],[4,3,26],[9,0,18]]){
    pline(b,x,y+2,x+w,y,'d');pline(b,x+2,y+3,x+w-1,y+1,'e');
    for(let i=4;i<w-3;i+=5)pset(b,x+i,y+2-Math.round(i/w*2),'b');
  }
  pset(b,6,8,'c');pset(b,20,6,'c');pset(b,27,4,'c');
  return b;
}
function xlTallyArt(){
  const b=pbuf(12,16);
  for(const [gx,gy] of [[1,1],[1,9]]){
    for(let i=0;i<4;i++){pline(b,gx+i*2,gy,gx+i*2,gy+5,'e');pset(b,gx+i*2+1,gy+5,'c')}
    pline(b,gx-1,gy+5,gx+8,gy,'b');
  }
  return b;
}
function xlPinsArt(seen){
  const b=pbuf(20,16);
  ppoly(b,[[2,2],[18,1],[18,14],[2,15]],seen?'d':'c');
  pline(b,2,15,18,14,'9');pline(b,18,1,18,14,'9');
  for(const [x,y] of [[3,3],[16,2],[16,12],[3,13]]){pset(b,x,y,'0');pset(b,x+1,y,'8')}
  return b;
}

/* ---- пляма й шари сцени ---- */
const xlSpotKey=L=>'xls:'+L.id+':'+L.r;
function xlSpotURL(L){return lightURL(xlSpotKey(L),[{x:L.r,y:L.r,r:L.r,c:L.c,a:L.a,n:4}],L.r*2,L.r*2)}
// Маска видимості деталей: повністю непрозора в ядрі плями, з дизерингованим краєм у тій самій сітці, що й світло.
const XLM={};
function xlMaskURL(L){
  const key=L.r+':'+L.core;if(XLM[key])return XLM[key];let u='';
  try{const k=SK,w=Math.round(L.r*2*k),cv=document.createElement('canvas');if(!cv.getContext)return'';cv.width=cv.height=w;
    const g=cv.getContext('2d'),im=g.createImageData(w,w),c=w/2;
    for(let j=0;j<w;j++)for(let i=0;i<w;i++){const d=Math.hypot(i+.5-c,j+.5-c)/c,t=(1-d)/(1-L.core*.8);
      if(t>=1||t>0&&t>bay(i,j))im.data[(j*w+i)*4+3]=255}
    g.putImageData(im,0,0);u=cv.toDataURL('image/png')}catch(e){u=''}
  return XLM[key]=u;
}
function xlHiddenHTML(id,L){
  const p=localState(id),W=LZW,H=LZH;let h='';
  const z=localDef(id),X=XL_ZONES[id];
  for(const [k,d] of Object.entries(X.details)){
    if(p.xl?.[k]||d.ready&&!d.ready())continue;
    const o=z.objects[k];
    if(!L.cap.has(d.kind==='inspect'?'plain':d.kind))continue;
    const spec=obURL('zone:obj:'+id+':'+k+':0',()=>HI(o.art)(false,p));
    h+=`<img class="xl-d${d.kind==='hold'?' xl-faint':''}" src="${spec[0]}" alt="" style="${PCT(o.x,o.y,spec[2],spec[3],W,H)}">`;
  }
  for(const [k,f] of Object.entries(XL_FINE[id]||{})){
    const o=z.objects[k];
    if(!o||o.ready&&!o.ready(p)||p[k]||!L.cap.has(f.need))continue;
    if(k==='navMarks'){const spec=obURL('xl:fine:navDoor',()=>HI(navigatorDoorArt)(true));h+=`<img class="xl-d" src="${spec[0]}" alt="" style="${PCT(o.x,o.y,spec[2],spec[3],W,H)}">`}
  }
  return h;
}
// Шари режиму: маска з деталями, пляма й «ручка» для дотику/клавіатури. Підписи (data-sig) стабільні,
// тож patchStage зберігає вузли між перерендерами й не губить захоплення вказівника.
function xlLayers(id){
  if(!xlActive()||XL.zone!==id)return '';
  const L=lightNow(),W=LZW,H=LZH,u=xlSpotURL(L),m=xlMaskURL(L),hid=xlHiddenHTML(id,L);
  const core=Math.max(14,xlCore(L));
  return `<span class="xl-hid" data-sk="xlhid" data-sig="${hsh(hid+m)}" aria-hidden="true" style="-webkit-mask-image:url(${m});mask-image:url(${m})">${hid}</span>`+
    `<img class="xl-spot" data-sk="xlspot" data-sig="${hsh(u)}" src="${u}" alt="" aria-hidden="true" style="${PCT(XL.x-L.r,XL.y-L.r,L.r*2,L.r*2,W,H)}">`+
    `<span class="xl-h" data-sk="xlh" data-sig="xlh:${L.id}" tabindex="0" role="button" aria-label="Пляма світла: стрілки рухають, Enter оглядає освітлене, Escape повертає руки" aria-describedby="xlsr" style="${PCT(XL.x-core,XL.y-core,core*2,core*2,W,H)}"></span>`;
}

/* ---- панель ---- */
function xlToolIcon(id){return id==='hands'?'xhand':XTOOLS[id].icon()}
function xlPanelHTML(){
  if(!toolPanelShown())return '';
  const tools=panelTools(),on=xlActive(),fold=!!s.tools.fold;
  const cur=on?'light':'hands',curName=on?XTOOLS.light.n():'Руки';
  const b=(id,name,pressed)=>`<button type="button" class="xlb${pressed?' on':''}" data-a="xlTool" data-i="${id}" aria-pressed="${pressed}">${pimg(icoURL(xlToolIcon(id)),24,24,'','')}<span>${name}</span></button>`;
  let h=`<div class="xlp${fold?' fold':''}${on?' active':''}" role="toolbar" aria-label="Дослідницькі інструменти">`+
    `<button type="button" class="xlf" data-a="xlFold" data-i="" aria-expanded="${!fold}" aria-label="${fold?'Розгорнути інструменти':'Згорнути інструменти'}">${pimg(icoURL(xlToolIcon(cur)),24,24,'','')}<span class="xlfn">${fold?curName:'Інструменти'}</span><span class="xlfa" aria-hidden="true">${fold?'▸':'▾'}</span></button>`;
  if(!fold){
    h+=b('hands','Руки',!on);
    for(const id of tools)h+=b(id,XTOOLS[id].n(),on&&id==='light');
    const better=betterLightOwned();
    if(better)h+=btn('Взяти: '+IT[better].n.toLowerCase(),'equip',better,{cls:'xl-sub'});
  }
  return h+`<p class="xl-stat" id="xlstat">${on?(XL.status||''):''}</p></div>`;
}

/* ---- синхронізація DOM із пам'яттю (без render) ---- */
function xlScene(){return document.querySelector?.('#stage .scn[data-scn="zone-'+XL.zone+'"]')||null}
function xlSync(){
  if(typeof document==='undefined'||!document.querySelector)return;
  let sr=document.getElementById('xlsr');
  if(!sr&&document.body?.appendChild){sr=document.createElement('p');sr.id='xlsr';sr.className='sr';sr.setAttribute('role','status');sr.setAttribute('aria-live','polite');document.body.appendChild(sr)}
  const stat=document.getElementById('xlstat');
  if(!xlActive()){if(stat&&stat.textContent)stat.textContent='';if(XL.refocus){XL.refocus=0;document.querySelector('[data-a="xlTool"][data-i="light"]')?.focus({preventScroll:true})}return}
  const sc=xlScene();if(!sc)return;
  const L=lightNow(),W=LZW,H=LZH,core=Math.max(14,xlCore(L));
  const pct=(v,t)=>(v/t*100).toFixed(3)+'%';
  const spot=sc.querySelector('.xl-spot'),hnd=sc.querySelector('.xl-h'),hid=sc.querySelector('.xl-hid');
  if(spot){spot.style.left=pct(XL.x-L.r,W);spot.style.top=pct(XL.y-L.r,H)}
  if(hnd){hnd.style.left=pct(XL.x-core,W);hnd.style.top=pct(XL.y-core,H)}
  if(hid){
    const cw=sc.clientWidth||1,ch=sc.clientHeight||1;
    const size=`${(L.r*2/W*cw).toFixed(1)}px ${(L.r*2/H*ch).toFixed(1)}px`,pos=`${((XL.x-L.r)/W*cw).toFixed(1)}px ${((XL.y-L.r)/H*ch).toFixed(1)}px`;
    for(const k of['maskSize','webkitMaskSize'])hid.style[k]=size;
    for(const k of['maskPosition','webkitMaskPosition'])hid.style[k]=pos;
  }
  // Виявлені деталі поза плямою тьмяні, у плямі — повністю видимі.
  const p=localState(XL.zone);
  for(const el of sc.querySelectorAll('.ob.xl-known')){
    const k=(el.dataset.i||'').split(':')[1],o=localDef(XL.zone).objects[k];
    if(!o)continue;
    const spec=obURL('zone:obj:'+XL.zone+':'+k+':'+Number(!!p[k]),()=>HI(o.art)(!!p[k],p));
    el.classList.toggle('xl-lit',xlBoxHit({x:o.x,y:o.y,w:spec[2],h:spec[3]},XL.x,XL.y,L.r));
  }
  if(stat&&stat.textContent!==XL.status)stat.textContent=XL.status;
  xlClr(XL.say);XL.say=xlSet(()=>xlAnnounce(),450);
  if(XL.focus&&hnd){XL.focus=0;hnd.focus({preventScroll:true})}
}

/* ---- ввід ---- */
function xlPoint(sc,e){
  const r=sc.getBoundingClientRect(),cw=sc.clientWidth||r.width,ch=sc.clientHeight||r.height;
  return [(e.clientX-r.left-(sc.clientLeft||0))/cw*LZW,(e.clientY-r.top-(sc.clientTop||0))/ch*LZH];
}
const XLP={drag:null,tap:null,skip:false,tapEnd:0};
if(typeof document!=='undefined'&&document.addEventListener){
  document.addEventListener('pointermove',e=>{
    if(!xlActive())return;
    const sc=e.target.closest?.('.scn');
    if(e.pointerType==='mouse'){
      if(!sc||sc!==xlScene())return;
      sc.dataset.xlin='mouse';const[x,y]=xlPoint(sc,e);xlMove(x,y);return;
    }
    const d=XLP.drag;
    if(d&&d.id===e.pointerId){
      if(Math.hypot(e.clientX-d.sx,e.clientY-d.sy)>4)d.moved=true;
      if(d.moved){const s0=xlScene();if(s0){const[x,y]=xlPoint(s0,e);xlMove(x,y)}}
      e.preventDefault();return;
    }
    const t=XLP.tap;
    if(t&&t.id===e.pointerId&&Math.hypot(e.clientX-t.sx,e.clientY-t.sy)>10)XLP.tap=null;
  },{passive:false});
  document.addEventListener('pointerdown',e=>{
    if(!xlActive()||e.pointerType==='mouse')return;
    const sc=e.target.closest?.('.scn');
    if(!sc||sc!==xlScene())return;
    sc.dataset.xlin='touch';
    const h=e.target.closest('.xl-h');
    if(h){XLP.drag={id:e.pointerId,sx:e.clientX,sy:e.clientY,moved:false};try{h.setPointerCapture(e.pointerId)}catch(er){}return}
    XLP.tap={id:e.pointerId,sx:e.clientX,sy:e.clientY,btn:!!e.target.closest('[data-a]')};
  });
  const end=(e,cancel)=>{
    const d=XLP.drag;
    if(d&&d.id===e.pointerId){
      XLP.drag=null;
      const h=document.querySelector('.xl-h');
      try{h?.releasePointerCapture(e.pointerId)}catch(er){}
      if(cancel)return;
      XLP.skip=true;
      // Дотик до плями без руху — це дотик до того, що під нею: звичайна дія, а не огляд.
      if(!d.moved){
        const under=document.elementsFromPoint?.(e.clientX,e.clientY)?.find(n=>n!==h&&!n.closest?.('.xl-h')&&n.closest?.('.scn [data-a]'));
        under?.closest('[data-a]')?.click();
      }
      return;
    }
    const t=XLP.tap;
    if(t&&t.id===e.pointerId){
      XLP.tap=null;
      if(cancel||t.btn||!xlActive())return;
      const sc=xlScene();if(!sc)return;
      // Клік, що браузер надішле після цього дотику, не має натиснути деталь, яку світло щойно виявило під пальцем.
      XLP.tapEnd=Date.now();
      const[x,y]=xlPoint(sc,e);xlMove(x,y);
    }
  };
  document.addEventListener('pointerup',e=>end(e,false));
  document.addEventListener('pointercancel',e=>end(e,true));
  // Клік після перетягування чи дотику до плями не стає ще й оглядом.
  document.addEventListener('click',e=>{
    if(XLP.skip&&e.target.closest?.('.xl-h')||XLP.tapEnd&&Date.now()-XLP.tapEnd<700&&e.target.closest?.('.scn')){XLP.skip=false;XLP.tapEnd=0;e.preventDefault();e.stopImmediatePropagation();return}
    XLP.skip=false;XLP.tapEnd=0;
  },true);
  // Фокус на пляму переводимо лише тоді, коли режим увімкнули з клавіатури.
  document.addEventListener('pointerdown',()=>{XL.kbd=false},true);
  document.addEventListener('keydown',e=>{XL.kbd=true},true);
  document.addEventListener('keydown',e=>{
    if(!XL.on||e.defaultPrevented)return;
    if(!xlActive()){xlStop();return}
    const ae=document.activeElement,tag=(ae?.tagName||'').toLowerCase();
    if(['input','textarea','select'].includes(tag)||ae?.closest?.('#dlg')||(s.dlg||[]).length||typeof MG!=='undefined'&&MG)return;
    if(e.key==='Escape'){
      if(popB)return;
      xlStop();XL.refocus=1;e.preventDefault();if(typeof render==='function')render();return;
    }
    if(!ae?.classList?.contains('xl-h'))return;
    if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!e.repeat){act('xlInspect');if(typeof render==='function')render()}return}
    const step=e.shiftKey?18:6,M={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if(M){e.preventDefault();xlMove(XL.x+M[0]*step,XL.y+M[1]*step)}
  },true);
  if(typeof addEventListener==='function')addEventListener('resize',()=>{if(xlActive())xlSync()});
}
