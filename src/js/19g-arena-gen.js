/* ============ P4.8.7.2: МОДУЛЬНА ПРОЦЕДУРНА ГЕНЕРАЦІЯ АРЕН (#227) ============
   Чиста детермінована функція: профіль, ранг, ENC, seed, версія генератора й дозволена композиція → повна стартова
   розкладка для prepareArena(enc, provided) з окремими метаданими. Не читає й не змінює s, не викликає Math.random,
   не торкається бойового RNG. Етапи: профіль → розмір → композиція → модулі → вхід і спавн → валідація.
   Після вичерпання спроб — детермінована резервна конфігурація тієї ж зони (той самий склад і мотив III).
   Алфавіт клітинок — чинний (.~+#E); туман і сіті поки лише оформлення та резервні місця модифікаторів. */
const AGEN_V=1,AGEN_TRIES=32;
// Робочі межі етапу I за кількістю ворогів (не абсолютні для наступних етапів). Ширина й висота непарні.
const AGEN_SIZE={1:{w:[9,11],h:[7,7]},2:{w:[11,13],h:[7,9]},3:{w:[11,15],h:[9,9]},4:{w:[13,15],h:[9,9]}};
const AGEN_MAX={w:25,h:17};// розширюваність: лише синтетичні тести, у грі не вмикається
function agHash(...parts){let h=0x811c9dc5;const t=parts.join('|');for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0}
  h^=h>>>16;h=Math.imul(h,0x85ebca6b)>>>0;h^=h>>>13;return h>>>0}
function agRng(seed){let a=seed>>>0;const f=()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};
  f.r=(lo,hi)=>lo+f()*(hi-lo);f.i=(lo,hi)=>lo+Math.floor(f()*(hi-lo+1));f.pick=a=>a[Math.floor(f()*a.length)];
  f.w=(items,w)=>{let sum=0;for(const v of w)sum+=Math.max(0,v);let x=f()*sum;for(let k=0;k<items.length;k++){x-=Math.max(0,w[k]);if(x<0)return items[k]}return items[items.length-1]};
  return f}
const agFam=t=>/crab/.test(t)?'crab':/gull/.test(t)?'gull':/rat/i.test(t)?'rat':/drown/.test(t)?'drowned':'other';

/* ---- профілі: арт-ключ, композиції I–II (перші дві — для рангу I), III, схеми старту, явні діапазони ---- */
// water — частка води, pass — частка прохідних клітинок (не # і не +), solid — частка перешкод для рангів I/II/III.
const AGEN_PROF={
  pools:{a:'pools',comps:['pools_pond','pools_branch','pools_maze','pools_flood','pools_dry'],iii:'pools_slab',in:0,
    sch:{front:3,split:2,ambush:1,defend:2},water:[0,.42],pass:[.72,1],slot:'tidepool'},
  nests:{a:'rack',comps:['nests_ledge','nests_foot','nests_corr','nests_boulders','nests_crevice'],iii:'nests_crown',in:0,
    sch:{front:2,split:3,ambush:1,defend:2},water:[0,.25],pass:[.66,1],slot:'nest'},
  wrecks:{a:'shoal',comps:['wrecks_scatter','wrecks_stern','wrecks_hull','wrecks_hold','wrecks_deck'],iii:'wrecks_martin',in:0,
    sch:{front:2,split:1,ambush:2,defend:2},water:[0,.5],pass:[.68,1],slot:'cargo'},
  stash:{a:'store',comps:['stash_cargo','stash_broken','stash_maze','stash_corr','stash_rooms'],iii:'stash_core',in:1,
    sch:{front:1,split:2,ambush:3,defend:1},water:[0,0],pass:[.66,1],slot:'cargo'},
  nets:{a:'shore',comps:['nets_shoal','nets_rocky','nets_strip','nets_cluster','nets_huts'],iii:'nets_tangle',in:0,
    sch:{front:2,split:1,ambush:3,defend:1},water:[0,.42],pass:[.7,1],slot:'net'},
  mist:{a:'isle',comps:['mist_plain','mist_low','mist_corr','mist_islets','mist_ring'],iii:'mist_islet',in:0,
    sch:{front:2,split:2,ambush:2,defend:1},water:[0,.55],pass:[.74,1],slot:'fog'},
};
const AGEN_SOLID={1:.16,2:.24,3:.28};// стеля частки перешкод за рангом (I прості відкриті маршрути)

/* ---- полотно в системі «глибина від входу × поперек» ----
   d=0 — край входу, d=D−1 — дальній край; l — поперечна вісь. Поворот (бік входу) і віддзеркалення (flip) задає кадр,
   тож кожен модуль автоматично повертається разом зі входом. */
function agCanvas(W,H,side,flip,R,o){
  const D=side==='L'||side==='R'?W:H,L=side==='L'||side==='R'?H:W,m=Array.from({length:H},()=>Array(W).fill('.'));
  const xy=(d,l)=>{const q=flip?L-1-l:l;return side==='L'?[d,q]:side==='R'?[W-1-d,q]:side==='T'?[q,d]:[q,H-1-d]};
  const ok=(d,l)=>d>=0&&l>=0&&d<D&&l<L;
  const g={W,H,D,L,m,R,side,flip,rank:o.rank,k:o.safe?.5:o.rank===1?.62:o.rank===2?1:1.08,xy,ok,
    get:(d,l)=>{if(!ok(d,l))return'#';const[x,y]=xy(d,l);return m[y][x]},
    set:(d,l,t)=>{if(!ok(d,l))return;const[x,y]=xy(d,l);m[y][x]=t},
    fd:f=>Math.max(0,Math.min(D-1,Math.round(f*(D-1)))),fl:f=>Math.max(0,Math.min(L-1,Math.round(f*(L-1)))),
    each(fn){for(let d=0;d<D;d++)for(let l=0;l<L;l++)fn(d,l)},
    // Неправильний овал: радіус коливається за кутом (три гармоніки з випадковими фазами) — без прямокутних швів.
    blob(cd,cl,rd,rl,t,rough=.3,only){const a=[R.r(0,6.3),R.r(0,6.3),R.r(0,6.3)],b=[R.r(.4,1),R.r(.2,.7),R.r(.1,.5)];
      g.each((d,l)=>{const dd=(d-cd)/Math.max(.5,rd),dl=(l-cl)/Math.max(.5,rl),th=Math.atan2(dl,dd);
        const rr=1+rough*(b[0]*Math.sin(th+a[0])+b[1]*Math.sin(2*th+a[1])+b[2]*Math.sin(3*th+a[2]))/1.6;
        if(dd*dd+dl*dl<=rr*rr&&(!only||only.includes(g.get(d,l))))g.set(d,l,t)})},
    // Товста лінія (стіна, гребінь, настил, протока).
    seg(d0,l0,d1,l1,t,th=1,only){const vx=d1-d0,vy=l1-l0,len2=vx*vx+vy*vy||1;
      g.each((d,l)=>{let u=((d-d0)*vx+(l-l0)*vy)/len2;u=Math.max(0,Math.min(1,u));const px=d0+u*vx-d,py=l0+u*vy-l;
        if(px*px+py*py<=(th*.5+.04)**2&&(!only||only.includes(g.get(d,l))))g.set(d,l,t)})},
    ring(cd,cl,rd,rl,w,t,gaps){const G=gaps||[];g.each((d,l)=>{const dd=(d-cd)/rd,dl=(l-cl)/rl,r=Math.sqrt(dd*dd+dl*dl);
      if(Math.abs(r-1)*Math.min(rd,rl)>w*.5+.05)return;const th=Math.atan2(dl,dd);
      if(G.some(([a,ww])=>Math.abs(Math.atan2(Math.sin(th-a),Math.cos(th-a)))<ww))return;g.set(d,l,t)})},
    near(d,l,ts,r=1){for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++)if((a||b)&&ts.includes(g.get(d+a,l+b))&&g.ok(d+a,l+b))return true;return false},
    // Окремі укриття/камені: k клітинок навколо центру, не суміжні між собою (група, а не розсип по всьому полю).
    covers(cd,cl,k,r,t='+',on='.'){const C=[];g.each((d,l)=>{if(Math.abs(d-cd)<=r&&Math.abs(l-cl)<=r&&d>=3&&g.get(d,l)===on)C.push([d,l])});
      let n=0;for(let i=0;i<C.length*2&&n<k;i++){const[d,l]=C[Math.floor(R()*C.length)];if(g.get(d,l)!==on||g.near(d,l,['+','#']))continue;g.set(d,l,t);n++}},
  };
  return g}

/* ---- модулі: форма, варіації, кадр входу дає поворот і віддзеркалення ---- */
const AGM={
  // водойма: неправильна калюжа з каменями на березі (варіація: друга мала калюжа поруч)
  pond(g,cd,cl,rd,rl,stones=2){g.blob(cd,cl,rd,rl,'~',.35,['.']);const R=g.R;let n=0;
    for(let i=0;i<40&&n<stones;i++){const d=Math.round(cd+R.r(-rd-1,rd+1)),l=Math.round(cl+R.r(-rl-1,rl+1));if(d<3||g.get(d,l)!=='.'||!g.near(d,l,['~'])||g.near(d,l,['#','+']))continue;g.set(d,l,R()<.5?'#':'+');n++}},
  // скельне скупчення: валун 1–4 клітинки й осип пів-укриттів поруч
  rocks(g,cd,cl,sz,scree=1){g.blob(cd,cl,sz,sz*g.R.r(.7,1.2),'#',.35,['.','~']);g.covers(cd,cl,scree,Math.ceil(sz)+1)},
  // руїни/уламки: відрізок або «Г» з одним проломом
  ruin(g,cd,cl,len,ang,t='#',gap=1){const R=g.R,d1=cd+Math.cos(ang)*len,l1=cl+Math.sin(ang)*len;g.seg(cd,cl,d1,l1,t,1,['.','~']);
    if(R()<.45){const a2=ang+(R()<.5?1.57:-1.57),k=len*R.r(.4,.7);g.seg(d1,l1,d1+Math.cos(a2)*k,l1+Math.sin(a2)*k,t,1,['.','~'])}
    if(gap){const u=R.r(.3,.7);g.set(Math.round(cd+(d1-cd)*u),Math.round(cl+(l1-cl)*u),'.')}},
  // прохід: поперечний бар'єр (вода, скеля, стіна) з 1–2 проходами
  pass(g,dd,t,th,gaps,gw=1){const R=g.R,pts=[];for(let i=0;i<gaps;i++)pts.push(R.i(1,g.L-2));
    for(let l=0;l<g.L;l++){const w=Math.max(1,Math.round(th+R.r(-.6,.6)));for(let k=0;k<w;k++){const d=dd+k-Math.floor(w/2);if(d<3)continue;
      if(pts.some(p=>Math.abs(p-l)<=gw-1))continue;if(g.get(d,l)!=='E')g.set(d,l,t)}}
    for(const p of pts)for(let k=-2;k<=2;k++)if(g.get(dd+k,p)===t&&t!=='~')g.set(dd+k,p,'.')},
  // відкрита ділянка: розчищений неправильний овал
  open(g,cd,cl,rd,rl){g.blob(cd,cl,rd,rl,'.',.3)},
  // група укриттів: дуга з 2–4 пів-укриттів
  arc(g,cd,cl,r,k,t='+',a0){const R=g.R,s0=a0??R.r(0,6.3),span=R.r(1.6,3.4);for(let i=0;i<k;i++){const a=s0+span*(k>1?i/(k-1):.5);
    const d=Math.round(cd+Math.cos(a)*r),l=Math.round(cl+Math.sin(a)*r*.9);if(d>=3&&g.get(d,l)==='.')g.set(d,l,t)}},
  // смуга вздовж поперечного краю (вода, скеля): товщина змінюється з глибиною
  band(g,side,t0,t1,t,from=3){const R=g.R,ph=R.r(0,6.3);for(let d=from;d<g.D;d++){const u=d/(g.D-1),w=Math.round(t0+(t1-t0)*u+Math.sin(u*5+ph)*.7);
    for(let k=0;k<w;k++){const l=side?g.L-1-k:k;if(g.get(d,l)!=='E')g.set(d,l,t)}}},
};

/* ---- каталог: 30 правил I–II і 6 центральних композицій III. Не статичні карти: кожне правило — модулі з
   варіативними параметрами; III має обов'язковий центральний мотив (anchor) і процедурну периферію. ---- */
const AGEN_COMP={
  pools_pond:{n:'центральна водойма',paint(g){const R=g.R,cd=g.fd(R.r(.45,.65)),cl=g.fl(R.r(.35,.65));
    AGM.pond(g,cd,cl,Math.max(1.2,g.D*R.r(.1,.17)*Math.sqrt(g.k)),Math.max(1.1,g.L*R.r(.13,.22)),g.rank>1?3:2);
    if(R()<.5)AGM.pond(g,g.fd(R.r(.75,.95)),g.fl(R.pick([.15,.85])),1,1,0);g.anchor=[cd,cl]}},
  pools_branch:{n:'розгалужені калюжі',paint(g){const R=g.R,c0=[g.fd(R.r(.5,.65)),g.fl(R.r(.4,.6))],arms=R.i(2,g.rank>1?4:3);
    for(let i=0;i<arms;i++){const a=R.r(-2.4,2.4),len=R.r(2,3.6)*Math.sqrt(g.k)+1,e=[c0[0]+Math.cos(a)*len,c0[1]+Math.sin(a)*len*.8];
      g.seg(c0[0],c0[1],e[0],e[1],'~',1,['.']);g.blob(e[0],e[1],R.r(.8,1.4),R.r(.8,1.3),'~',.3,['.'])}
    g.blob(c0[0],c0[1],1.2,1.1,'~',.2,['.']);g.covers(c0[0],c0[1],g.rank>1?2:1,3);g.anchor=c0}},
  pools_maze:{n:'кам’яний лабіринт',paint(g){const R=g.R,n=Math.round(R.i(3,5)*g.k)+1;
    for(let i=0;i<n;i++){const d=g.fd(R.r(.3,.92)),l=g.fl(R.r(.1,.9)),ang=(i%2?1.57:0)+R.r(-.35,.35);AGM.ruin(g,d,l,R.r(1.5,3.2),ang,'#',0)}
    for(let i=0;i<2;i++)g.blob(g.fd(R.r(.35,.9)),g.fl(R.r(.15,.85)),R.r(.7,1.2),R.r(.7,1.2),'~',.3,['.']);g.anchor=[g.fd(.65),g.fl(.5)]}},
  pools_flood:{n:'затоплений берег',paint(g){const R=g.R,sd=R()<.5?0:1;AGM.band(g,sd,R.r(.6,1.4),R.r(g.L*.3,g.L*.45),'~');
    const d=g.fd(R.r(.55,.85)),l=g.fl(sd?.82:.18);g.blob(d,l,R.r(.7,1.2),R.r(.6,1),'.',.2);if(R()<.7)g.set(d,l,R()<.5?'#':'+');
    AGM.rocks(g,g.fd(R.r(.4,.7)),g.fl(sd?.35:.65),R.r(.5,.9),g.rank>1?1:0);g.anchor=[g.fd(.7),g.fl(.5)]}},
  pools_dry:{n:'суха мілина',paint(g){const R=g.R,gr=Math.round(R.i(2,3)*g.k)||1;
    for(let i=0;i<gr;i++)AGM.arc(g,g.fd(R.r(.35,.85)),g.fl(R.r(.2,.8)),R.r(1,1.6),R.i(2,3),R()<.3?'#':'+');
    for(let i=0;i<R.i(1,2);i++)g.blob(g.fd(R.r(.5,.95)),g.fl(R.pick([.05,.95])),R.r(.8,1.4),R.r(.8,1.5),'~',.3,['.']);g.anchor=[g.fd(.7),g.fl(.5)]}},
  pools_slab:{n:'великий плаский камінь серед водойм',iii:1,paint(g){const R=g.R,cd=g.fd(R.r(.58,.68)),cl=g.fl(R.r(.42,.58)),rd=Math.max(1.6,g.D*.15),rl=Math.max(1.3,g.L*.2);
    g.blob(cd,cl,rd+R.r(1.3,2),rl+R.r(1.1,1.7),'~',.35,['.']);g.blob(cd,cl,rd,rl,'.',.15);
    const ways=R.i(2,3);for(let i=0;i<ways;i++){const a=(i===0?Math.PI:R.r(-2.6,2.6));g.seg(cd,cl,cd+Math.cos(a)*(rd+3),cl+Math.sin(a)*(rl+3),'.',1)}
    AGM.arc(g,cd,cl,Math.min(rd,rl)+.4,R.i(2,3),'+');for(let i=0;i<R.i(1,3);i++)g.blob(g.fd(R.r(.3,.95)),g.fl(R.pick([.08,.92])),R.r(.6,1.1),R.r(.6,1.1),'~',.3,['.']);
    AGM.rocks(g,g.fd(R.r(.3,.45)),g.fl(R.pick([.2,.8])),.4,0);
    g.anchor=[cd,cl];g.motif=Math.max(rd,rl)}},

  nests_ledge:{n:'відкритий карниз',paint(g){const R=g.R,sd=R()<.5?0:1;AGM.band(g,sd,R.r(.6,1.2),R.r(1,2),'#');AGM.band(g,1-sd,R.r(.4,1),R.r(.6,1.3),'~');
    AGM.rocks(g,g.fd(R.r(.45,.8)),g.fl(R.r(.35,.65)),R.r(.4,.7),g.rank>1?1:0);g.anchor=[g.fd(.7),g.fl(.5)]}},
  nests_foot:{n:'підніжжя скелі',paint(g){const R=g.R,cl=g.fl(R.pick([.05,.95]));g.blob(g.D-1,cl,g.D*R.r(.18,.26)*Math.sqrt(g.k),g.L*R.r(.3,.42),'#',.4);
    AGM.arc(g,g.D-1,cl,g.D*.28+1.2,R.i(2,4),'+',Math.PI);if(R()<.6)AGM.rocks(g,g.fd(R.r(.4,.6)),g.fl(R.r(.3,.7)),.5,0);g.anchor=[g.fd(.75),cl]}},
  nests_corr:{n:'скелястий коридор',paint(g){const R=g.R,w=Math.max(1,Math.floor((g.L-3)/2));AGM.band(g,0,R.r(.6,1.2),Math.min(w,R.r(1,2)),'#');AGM.band(g,1,R.r(.6,1.2),Math.min(w,R.r(1,2)),'#');
    g.blob(g.fd(R.r(.5,.8)),g.fl(R.pick([.1,.9])),1.2,1.1,'.',.2);if(g.rank>1)g.covers(g.fd(.6),g.fl(.5),1,2);g.anchor=[g.fd(.7),g.fl(.5)]}},
  nests_boulders:{n:'група валунів',paint(g){const R=g.R,n=Math.round(R.i(4,6)*g.k)+1,pts=[];
    for(let i=0;i<40&&pts.length<n;i++){const d=g.fd(R.r(.3,.92)),l=g.fl(R.r(.08,.92));if(pts.some(([a,b])=>Math.abs(a-d)+Math.abs(b-l)<3))continue;pts.push([d,l]);g.blob(d,l,R.r(.4,1),R.r(.4,.9),'#',.3,['.'])}
    g.covers(g.fd(.6),g.fl(.5),g.rank>1?2:1,3);g.anchor=[g.fd(.65),g.fl(.5)]}},
  nests_crevice:{n:'розколина',paint(g){const R=g.R,dd=g.fd(R.r(.45,.6)),kink=R.r(-1.2,1.2);
    g.seg(dd,0,dd+kink,g.L/2,'#',1);g.seg(dd+kink,g.L/2,dd+R.r(-1,1),g.L-1,'#',1);
    for(let i=0;i<R.i(2,3);i++){const l=R.i(1,g.L-2);for(let d=dd-2;d<=dd+2;d++)if(g.get(d,l)==='#')g.set(d,l,'.')}
    if(R()<.7)AGM.rocks(g,g.fd(R.r(.75,.92)),g.fl(R.r(.2,.8)),.5,g.rank>1?1:0);g.anchor=[g.fd(.8),g.fl(.5)]}},
  nests_crown:{n:'скелястий карниз із гніздами',iii:1,paint(g){const R=g.R,cd=g.fd(R.r(.66,.74)),cl=g.fl(R.r(.4,.6)),rd=Math.max(2.2,g.D*.22),rl=Math.max(2,g.L*.34);
    g.ring(cd,cl,rd,rl,1.2,'#',[[Math.PI,1.05]]);AGM.arc(g,cd,cl,1.4,R.i(3,4),'+',R.r(-1.2,0));const sd=R()<.5?0:1;AGM.band(g,sd,0,R.r(.6,1.2),'~',2);
    if(R()<.6)AGM.rocks(g,g.fd(R.r(.3,.45)),g.fl(sd?.25:.75),.5,0);g.anchor=[cd,cl];g.motif=Math.max(rd,rl)}},

  wrecks_scatter:{n:'розкидані уламки',paint(g){const R=g.R,n=Math.round(R.i(4,6)*g.k)+1;
    for(let i=0;i<n;i++)AGM.ruin(g,g.fd(R.r(.3,.92)),g.fl(R.r(.1,.9)),R.r(1,2.2),R.r(0,6.3),R()<.55?'#':'+',0);
    for(let i=0;i<R.i(1,2);i++)g.blob(g.fd(R.r(.4,.95)),g.fl(R.r(.1,.9)),R.r(.8,1.4),R.r(.8,1.3),'~',.3,['.']);g.anchor=[g.fd(.65),g.fl(.5)]}},
  wrecks_stern:{n:'відкрита корма',paint(g){const R=g.R,cl=g.fl(R.r(.4,.6)),w=Math.max(2,Math.round(g.L*R.r(.22,.3))),d0=g.fd(g.k<1?R.r(.58,.68):R.r(.42,.55));
    g.seg(d0,cl-w,g.D-2,cl-w,'#',1);g.seg(d0,cl+w,g.D-2,cl+w,'#',1);g.seg(g.D-2,cl-w,g.D-1,cl,'#',1);g.seg(g.D-1,cl,g.D-2,cl+w,'#',1);
    g.set(R.i(d0+1,g.D-3),R()<.5?cl-w:cl+w,'.');if(g.k<1)g.set(g.D-1,cl,'.');g.covers(g.fd(.8),cl,g.rank>1?2:1,1);
    for(let i=0;i<R.i(1,2);i++)g.blob(g.fd(R.r(.3,.6)),g.fl(R.pick([.05,.95])),1.1,1,'~',.3,['.']);g.anchor=[g.fd(.78),cl]}},
  wrecks_hull:{n:'розбитий корпус',paint(g){const R=g.R,cd=g.fd(R.r(.55,.65)),cl=g.fl(R.r(.42,.58)),rd=Math.max(2.4,g.D*.3),rl=Math.max(2,g.L*.3);
    g.ring(cd,cl,rd,rl,1,'#',[[Math.PI+R.r(-.4,.4),.5],[R.r(-2,2),.45],...(R()<.5?[[R.r(-2,2),.4]]:[])]);g.blob(cd+1,cl,rd*.5,rl*.5,'~',.3,['.']);
    g.covers(cd,cl,1,1);g.anchor=[cd,cl]}},
  wrecks_hold:{n:'затоплений трюм',paint(g){const R=g.R,cd=g.fd(R.r(.55,.68)),cl=g.fl(.5);g.blob(cd,cl,g.D*R.r(.2,.27),g.L*R.r(.28,.36),'~',.3,['.']);
    g.seg(cd-g.D,cl+R.r(-1,1),cd+g.D,cl+R.r(-1,1),'.',1);if(R()<.6)g.seg(cd+R.r(-1,1),0,cd+R.r(-1,1),g.L-1,'.',1);
    AGM.arc(g,cd,cl,Math.min(g.D*.27,g.L*.36)+.8,R.i(2,3),'+');g.anchor=[cd,cl]}},
  wrecks_deck:{n:'вузький настил',paint(g){const R=g.R,w=Math.max(1,Math.floor((g.L-3)/2));AGM.band(g,0,R.r(1,1.8),Math.min(w,R.r(1.8,3)),'~');AGM.band(g,1,R.r(1,1.8),Math.min(w,R.r(1.8,3)),'~');
    for(let i=0;i<R.i(1,2);i++)g.blob(g.fd(R.r(.45,.85)),g.fl(R.pick([.1,.9])),R.r(.8,1.2),R.r(.8,1.2),'.',.2);
    g.covers(g.fd(.65),g.fl(.5),g.rank>1?2:1,2);g.anchor=[g.fd(.72),g.fl(.5)]}},
  wrecks_martin:{n:'великий фрагмент корпусу «Мартина»',iii:1,paint(g){const R=g.R,cd=g.fd(R.r(.58,.66)),cl=g.fl(R.r(.44,.56)),rd=Math.max(2.6,g.D*.28),rl=Math.max(2.2,g.L*.3);
    g.ring(cd,cl,rd,rl,1.1,'#',[[Math.PI+R.r(-.3,.3),.42],[R.r(-1.8,1.8),.42]]);g.covers(cd,cl,2,1);
    for(let i=0;i<R.i(1,3);i++)g.blob(g.fd(R.r(.25,.95)),g.fl(R.pick([.05,.95])),R.r(.8,1.3),R.r(.8,1.2),'~',.3,['.']);g.anchor=[cd,cl];g.motif=Math.max(rd,rl)}},

  stash_cargo:{n:'вантажна комора',paint(g){const R=g.R,rows=Math.max(1,Math.round(R.i(2,3)*g.k));
    for(let i=0;i<rows;i++){const d=g.fd(.35+.55*(i+R.r(.2,.8))/rows);let l=R.i(1,2);while(l<g.L-2){const n=R.i(1,3);for(let k=0;k<n&&l<g.L-1;k++,l++)g.set(d,l,'+');l+=R.i(1,2)}}g.anchor=[g.fd(.7),g.fl(.5)]}},
  stash_broken:{n:'розбите сховище',paint(g){const R=g.R,n=g.rank>1?2:1;
    for(let i=0;i<n;i++){const d=g.fd(.4+.4*i/Math.max(1,n-1)+R.r(-.05,.05));g.seg(d,1,d+R.r(-1,1),g.L-2,'#',1);for(let k=0;k<2;k++){const l=R.i(1,g.L-2);g.set(d,l,'.');g.set(d,l+1,'.');g.set(d+1,l,'.');g.set(d-1,l,'.')}}
    g.covers(g.fd(.6),g.fl(.5),R.i(2,3),3);g.anchor=[g.fd(.75),g.fl(.5)]}},
  stash_maze:{n:'лабіринт ящиків',paint(g){const R=g.R;for(let d=3;d<g.D-1;d+=2)for(let l=1;l<g.L-1;l+=2)if(R()<.5*g.k+.15){const t=R()<.7?'+':'#';g.set(d,l,t);if(R()<.4)g.set(d+(R()<.5?1:0),l+(R()<.5?1:0),t)}
    g.anchor=[g.fd(.7),g.fl(.5)]}},
  stash_corr:{n:'вузькі коридори',paint(g){const R=g.R,a=g.fl(.33),b=g.fl(.67);
    for(const l of [a,b]){g.seg(3,l,g.D-2,l,'#',1);for(let k=0;k<R.i(1,2);k++)g.set(R.i(3,g.D-2),l,'.')}
    g.covers(g.fd(.7),g.fl(R.pick([.12,.88])),1,1);g.anchor=[g.fd(.75),g.fl(.5)]}},
  stash_rooms:{n:'суміжні приміщення',paint(g){const R=g.R,dd=g.fd(R.r(.45,.6));g.seg(dd,0,dd,g.L-1,'#',1);
    for(let k=0;k<(g.rank>1?1:2);k++)g.set(dd,R.i(1,g.L-2),'.');g.set(dd,R.pick([1,g.L-2]),'.');
    const ll=g.fl(R.r(.4,.6));g.seg(dd+1,ll,g.D-2,ll,'#',1);g.set(R.i(dd+1,g.D-2),ll,'.');g.covers(g.fd(.8),g.fl(.5),R.i(1,2),2);g.anchor=[g.fd(.78),g.fl(.5)]}},
  stash_core:{n:'центральна вантажна комора',iii:1,paint(g){const R=g.R,cd=g.fd(R.r(.55,.62)),cl=g.fl(.5),rd=Math.max(2,Math.min(Math.round(g.D*.18),g.D-3-cd)),rl=Math.max(2,Math.min(Math.round(g.L*.28),cl-2));
    const d0=cd-rd,d1=cd+rd,l0=cl-rl,l1=cl+rl;g.seg(d0,l0,d0,l1,'#',1);g.seg(d1,l0,d1,l1,'#',1);g.seg(d0,l0,d1,l0,'#',1);g.seg(d0,l1,d1,l1,'#',1);
    const o1=cl+R.i(-1,0),o2=R.i(d0+1,d1-2),sd=R()<.5?l0:l1;g.set(d0,o1,'.');g.set(d0,o1+1,'.');g.set(o2,sd,'.');g.set(o2+1,sd,'.');if(R()<.6)g.set(d1,cl+R.i(-1,1),'.');g.set(R()<.5?d0:d1,R()<.5?l0:l1,'+');
    g.covers(cd,cl,2,1);g.anchor=[cd,cl];g.motif=Math.max(rd,rl)}},

  nets_shoal:{n:'відкрита мілина',paint(g){const R=g.R;for(let i=0;i<R.i(2,3);i++)g.blob(g.fd(R.r(.35,.95)),g.fl(R.r(.1,.9)),R.r(.7,1.4),R.r(.7,1.4),'~',.3,['.']);
    for(let i=0;i<Math.max(1,Math.round(2*g.k));i++)g.covers(g.fd(R.r(.4,.85)),g.fl(R.r(.2,.8)),R.i(1,2),1);g.anchor=[g.fd(.7),g.fl(.5)]}},
  nets_rocky:{n:'кам’янистий берег',paint(g){const R=g.R;for(let d=g.D-1;d>=g.D-2;d--)for(let l=0;l<g.L;l++)if(d===g.D-1||R()<.5)g.set(d,l,'~');
    for(let i=0;i<Math.round(R.i(2,3)*g.k)+1;i++)AGM.rocks(g,g.fd(R.r(.45,.88)),g.fl(R.r(.1,.9)),R.r(.4,.8),i?0:1);g.anchor=[g.fd(.7),g.fl(.5)]}},
  nets_strip:{n:'затоплена смуга',paint(g){const R=g.R;AGM.pass(g,g.fd(R.r(.45,.6)),'~',R.r(1.2,2.4),R.i(1,2),1);
    for(let i=0;i<R.i(1,2);i++)g.covers(g.fd(R.r(.7,.9)),g.fl(R.r(.2,.8)),1,1);g.anchor=[g.fd(.78),g.fl(.5)]}},
  nets_cluster:{n:'скупчення сітей',paint(g){const R=g.R,cd=g.fd(R.r(.55,.7)),cl=g.fl(R.r(.3,.7));AGM.arc(g,cd,cl,R.r(1.3,2),Math.round(R.i(3,5)*g.k)+1,'+');
    g.set(cd+R.i(-1,1),cl+R.i(-1,1),'#');if(R()<.6)g.blob(g.fd(R.r(.8,.95)),g.fl(R.r(.1,.9)),1,1,'~',.3,['.']);g.anchor=[cd,cl]}},
  nets_huts:{n:'покинуті укриття',paint(g){const R=g.R,n=g.rank>1?2:1;
    for(let i=0;i<n;i++){const cd=g.fd(R.r(.45,.85)),cl=g.fl(n>1?(i?R.r(.65,.8):R.r(.2,.35)):R.r(.3,.7)),o=R.pick([[1,0],[-1,0],[0,1],[0,-1]]);
      for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){if(!a&&!b)continue;if(a===o[0]&&b===o[1]||(o[0]&&a===o[0]&&R()<.6)||(o[1]&&b===o[1]&&R()<.6))continue;if(g.get(cd+a,cl+b)==='.')g.set(cd+a,cl+b,(a+b)%2?'+':'#')}}
    g.anchor=[g.fd(.7),g.fl(.5)]}},
  nets_tangle:{n:'велике скупчення покинутих сітей',iii:1,paint(g){const R=g.R,cd=g.fd(R.r(.6,.7)),cl=g.fl(R.r(.42,.58)),rd=Math.max(2,g.D*.2),rl=Math.max(1.8,g.L*.26);
    g.ring(cd,cl,rd,rl,1,'+',[[Math.PI+R.r(-.4,.4),.5],[R.r(-1.6,1.6),.4]]);g.set(cd,cl+R.pick([-1,1]),'#');
    for(let i=0;i<R.i(1,3);i++)g.blob(g.fd(R.r(.25,.95)),g.fl(R.pick([.05,.95])),R.r(.7,1.2),R.r(.7,1.2),'~',.3,['.']);g.anchor=[cd,cl];g.motif=Math.max(rd,rl)}},

  mist_plain:{n:'відкрита рівнина',paint(g){const R=g.R;for(let l=0;l<g.L;l++)if(R()<.7)g.set(g.D-1,l,'~');
    for(let i=0;i<Math.round(R.i(2,3)*g.k)+1;i++){const d=g.fd(R.r(.35,.85)),l=g.fl(R.r(.1,.9));if(!g.near(d,l,['#']))g.set(d,l,'#')}g.anchor=[g.fd(.7),g.fl(.5)]}},
  mist_low:{n:'затоплена низина',paint(g){const R=g.R;for(let i=0;i<R.i(2,3);i++)g.blob(g.fd(R.r(.35,.9)),g.fl(R.r(.15,.85)),R.r(1,1.8)*Math.sqrt(g.k)+.3,R.r(1,1.7),'~',.4,['.']);
    AGM.rocks(g,g.fd(R.r(.4,.8)),g.fl(R.r(.2,.8)),.5,g.rank>1?1:0);g.anchor=[g.fd(.7),g.fl(.5)]}},
  mist_corr:{n:'туманний коридор',paint(g){const R=g.R,w=Math.max(1,Math.floor((g.L-3)/2));AGM.band(g,0,R.r(.6,1.4),Math.min(w,R.r(1,2)),'~');AGM.band(g,1,R.r(.6,1.4),Math.min(w,R.r(1,2)),'~');
    for(let i=0;i<R.i(1,2);i++){const d=g.fd(R.r(.4,.85)),l=g.fl(R.r(.3,.7));if(!g.near(d,l,['#','+']))g.set(d,l,R()<.5?'#':'+')}g.anchor=[g.fd(.72),g.fl(.5)]}},
  mist_islets:{n:'кам’яні острівці',paint(g){const R=g.R;g.blob(g.fd(.68),g.fl(.5),g.D*.34,g.L*.48,'~',.25,['.']);
    for(let i=0;i<R.i(3,4);i++){const d=g.fd(R.r(.4,.92)),l=g.fl(R.r(.12,.88));g.blob(d,l,R.r(.7,1.3),R.r(.7,1.2),'.',.2);if(R()<.5*g.k)g.set(d,l,'#')}
    g.anchor=[g.fd(.7),g.fl(.5)]}},
  mist_ring:{n:'кільце туману',paint(g){const R=g.R,cd=g.fd(R.r(.55,.65)),cl=g.fl(.5),rd=Math.max(2,g.D*.25),rl=Math.max(1.8,g.L*.32),gaps=[];
    for(let i=0;i<R.i(3,4);i++)gaps.push([R.r(-3.1,3.1),.55]);gaps.push([Math.PI,.6]);
    g.each((d,l)=>{const dd=(d-cd)/rd,dl=(l-cl)/rl,r=Math.hypot(dd,dl);if(Math.abs(r-1)*Math.min(rd,rl)<.55&&!gaps.some(([a,w])=>Math.abs(Math.atan2(Math.sin(Math.atan2(dl,dd)-a),Math.cos(Math.atan2(dl,dd)-a)))<w)&&R()<.45*g.k+.1&&!g.near(d,l,['#','+']))g.set(d,l,R()<.6?'#':'+')});
    g.anchor=[cd,cl];g.fogRing=[rd,rl]}},
  mist_islet:{n:'кам’яний острівець серед густого туману',iii:1,paint(g){const R=g.R,cd=g.fd(R.r(.6,.7)),cl=g.fl(R.r(.42,.58)),rd=Math.max(1.6,g.D*.16),rl=Math.max(1.4,g.L*.22);
    g.blob(cd,cl,rd+R.r(1.2,2),rl+R.r(1,1.6),'~',.35,['.']);g.blob(cd,cl,rd,rl,'.',.2);AGM.arc(g,cd,cl,Math.min(rd,rl)+.3,R.i(2,3),'#',R.r(-1,1));
    g.seg(cd,cl,cd-rd-3,cl+R.r(-1,1),'.',1);AGM.rocks(g,g.fd(R.r(.3,.45)),g.fl(R.pick([.15,.85])),.4,0);g.anchor=[cd,cl];g.motif=Math.max(rd,rl)}},
};
for(const id in AGEN_COMP)AGEN_COMP[id].id=id;

/* ---- вибір розміру: непарні цілі в межах; за того самого складу вищий ранг не зменшує поле систематично ---- */
function agSizeOpts(n){const S=AGEN_SIZE[Math.max(1,Math.min(4,n))],W=[],H=[];for(let w=S.w[0];w<=S.w[1];w+=2)W.push(w);for(let h=S.h[0];h<=S.h[1];h+=2)H.push(h);return{W,H}}
function agPickSize(n,rank,R){const{W,H}=agSizeOpts(n),wt=a=>a.map((_,i)=>{const p=a.length>1?i/(a.length-1):.5;return 1+(rank-2)*.5*(2*p-1)});return[R.w(W,wt(W)),R.w(H,wt(H))]}

/* ---- старт: чотири схеми; вид ворога задає улюблені клітинки; ШІ не змінюється ---- */
function agSchemeOpts(prof,rank,n){const P=AGEN_PROF[prof].sch,ks=['front','split','ambush','defend'].filter(k=>k!=='split'||n>1);
  return{ks,w:ks.map(k=>P[k]+(rank===3&&k==='defend'?3:0)+(rank===1&&k==='front'?1:0))}}
function agSpawn(g,enc,scheme,hd,hl){const R=g.R,n=enc.e.length,an=g.anchor||[g.fd(.7),g.fl(.5)],out=[],taken=new Set([hd+','+hl]);
  const free=(d,l)=>g.ok(d,l)&&!solid(g.get(d,l))&&g.get(d,l)!=='E'&&!taken.has(d+','+l)&&Math.max(Math.abs(d-hd),Math.abs(l-hl))>=3;
  const cnt=(d,l,ts)=>{let k=0;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)if((a||b)&&ts.includes(g.get(d+a,l+b)))k++;return k};
  for(let i=0;i<n;i++){const t=enc.e[i][0],f=agFam(t);let best=null,bv=-1e9;
    const grp=i%2,slot=(i+1)/(n+1);
    g.each((d,l)=>{if(!free(d,l))return;const fd=d/(g.D-1),fl=l/Math.max(1,g.L-1),tt=g.get(d,l);let v=0;
      if(scheme==='front')v+=3*Math.min(fd,.85)-2.5*Math.abs(fl-slot);
      else if(scheme==='split')v+=2*Math.min(fd,.8)-3*Math.abs(fl-(grp?.85:.15));
      else if(scheme==='ambush')v+=(cnt(d,l,['#','+'])?2:0)+1.5*Math.abs(fl-hl/Math.max(1,g.L-1))-2*Math.abs(fd-.6);
      else v+=-Math.max(Math.abs(d-an[0]),Math.abs(l-an[1]))*.9+fd;
      if(f==='crab')v+=(cnt(d,l,['~'])?1.2:0)+(cnt(d,l,['#'])?.6:0)+(tt==='~'?.4:0);
      else if(f==='gull')v+=.25*(8-cnt(d,l,['#','+']))-(tt==='~'?.6:0);
      else if(f==='rat')v+=.4*Math.min(3,cnt(d,l,['#','+']))+(fl<.2||fl>.8?.8:0)-(tt==='~'?1:0);
      else if(f==='drowned')v+=(cnt(d,l,['~'])?1.2:0)+(tt==='~'?.6:0);
      for(const[a,b]of out)if(Math.max(Math.abs(a-d),Math.abs(b-l))<=1)v-=1.2;
      v+=R()*1.4;if(v>bv){bv=v;best=[d,l]}});
    if(!best)return null;out.push(best);taken.add(best.join(','))}
  return out}

/* ---- резервні місця майбутніх модифікаторів (без поведінки): лише метадані ---- */
function agSlots(map,prof,seed,E){const R=agRng(agHash(seed,'slots')),k=AGEN_PROF[prof].slot,C=[];
  for(let y=0;y<map.length;y++)for(let x=0;x<map[0].length;x++){const t=map[y][x];if(t==='E'||Math.max(Math.abs(x-E[0]),Math.abs(y-E[1]))<3)continue;
    if(k==='tidepool'?t==='~':k==='nest'||k==='net'?t==='+':k==='cargo'?t==='+'||t==='#':t!=='#')C.push([x,y])}
  const out=[];for(let i=0;i<4&&C.length;i++){const j=Math.floor(R()*C.length);out.push({k,x:C[j][0],y:C[j][1]});C.splice(j,1)}return out}

/* ---- одна спроба: композиція → модулі → вхід → кишені → спавн. Повертає кандидата (ще без валідації) ---- */
function agAttempt(o,comp,seed,size){const R=agRng(seed),P=AGEN_PROF[o.zone],n=o.enc.e.length;
  const [W,H]=size||agPickSize(n,o.rank,R);
  const sw=comp.sides||{L:3,R:3,T:1,B:1},side=R.w(Object.keys(sw),Object.values(sw)),flip=R()<.5;
  const g=agCanvas(W,H,side,flip,R,o);
  if(P.in)g.each((d,l)=>{if(!d||!l||d===g.D-1||l===g.L-1)g.set(d,l,'#')});
  comp.paint(g);
  // Вхід: край берега, пролом, двері чи прохід — клітинка E на краю, герой поруч на сухій клітинці, невеликий майданчик.
  const le=g.fl(R.r(.3,.7)),hd=1,hl=le;
  for(let d=0;d<=2;d++)for(let l=le-1;l<=le+1;l++)if(g.ok(d,l)&&!(P.in&&(d===0||l===0||l===g.L-1)))g.set(d,l,'.');
  if(!P.in)for(let l=le-2;l<=le+2;l+=4)if(g.get(1,l)==='~'||solid(g.get(1,l)))g.set(1,l,'.');
  g.set(0,le,'E');g.set(1,le,'.');
  // Кишені, куди герой не дійде, засипаються скелею: на полі немає ізольованих клітинок.
  const m=g.m,[ex,ey]=g.xy(0,le),[hx,hy]=g.xy(hd,hl),seen=m.map(r=>r.map(()=>0)),q=[[hx,hy]];seen[hy][hx]=1;
  const pass=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&!solid(m[y][x]);
  while(q.length){const[x,y]=q.pop();for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const nx=x+dx,ny=y+dy;if(!pass(nx,ny)||seen[ny][nx])continue;if(dx&&dy&&(!pass(x+dx,y)||!pass(x,y+dy)))continue;seen[ny][nx]=1;q.push([nx,ny])}}
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(!seen[y][x]&&!solid(m[y][x]))m[y][x]='#';
  const so=agSchemeOpts(o.zone,o.rank,n),scheme=R.w(so.ks,so.w),sp=agSpawn(g,o.enc,scheme,hd,hl);
  if(!sp)return null;
  const positions=sp.map(([d,l])=>g.xy(d,l));
  // Один виразний приклад у II: лише край води, не стартовий майданчик і не спавн.
  if(o.zone==='pools'&&o.rank===2&&comp.id==='pools_branch'){
    const weed=[];
    for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++)if(m[y][x]==='.'&&dist(hx,hy,x,y)>=3&&
      !positions.some(([px,py])=>px===x&&py===y)&&[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>m[y+dy][x+dx]==='~'))weed.push([x,y]);
    if(weed.length){const[x,y]=weed[agHash(seed,'weed')%weed.length];m[y][x]='v'}}
  const patch=o.rank!==2?null:o.zone==='wrecks'&&comp.id==='wrecks_deck'?['p','loose-boards']:
    o.zone==='mist'&&comp.id==='mist_corr'?['m','low-mist-clump']:null;
  if(patch){
    const dry=[];
    for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++)if(m[y][x]==='.'&&dist(hx,hy,x,y)>=3&&
      !positions.some(([px,py])=>px===x&&py===y))dry.push([x,y]);
    if(dry.length){const[x,y]=dry[agHash(seed,patch[1])%dry.length];m[y][x]=patch[0]}
  }
  const map=m.map(r=>r.join('')),an=g.anchor?g.xy(Math.round(g.anchor[0]),Math.round(g.anchor[1])):null;
  return{a:P.a,map,h:[hx,hy],positions,palis:[],traps:[],scenario:{tide:!!o.enc.tide,waves:JSON.parse(JSON.stringify(o.enc.waves||[]))},
    meta:{v:AGEN_V,zone:o.zone,rank:o.rank,comp:comp.id,seed:o.seed>>>0,w:W,h:H,side,scheme,entry:{x:ex,y:ey,side},
      anchor:an,motif:g.motif?Math.round(g.motif*10)/10:0,deco:agHash(o.seed,'deco'),slots:agSlots(map,o.zone,o.seed,[ex,ey])}}}

// Об’єкт не змінює прийняту геометрію, стартові позиції чи RNG зустрічі.
function agAddObjects(L,o){
  if(o.rank!==2)return L;
  const t=o.zone==='stash'&&L.meta.comp==='stash_cargo'?'arenaCrate':
    o.zone==='nests'&&L.meta.comp==='nests_boulders'?'arenaBoulder':
    o.zone==='nets'&&L.meta.comp==='nets_cluster'?'arenaNet':
    o.zone==='wrecks'&&L.meta.comp==='wrecks_hold'?'barrel':
    o.zone==='wrecks'&&L.meta.comp==='wrecks_hull'?'arenaCargo':
    o.zone==='stash'&&L.meta.comp==='stash_broken'?'arenaRack':null;
  if(!t)return L;
  const C=[],[hx,hy]=L.h;
  for(let y=1;y<L.map.length-1;y++)for(let x=1;x<L.map[y].length-1;x++)
    if(L.map[y][x]==='.'&&dist(hx,hy,x,y)>=3&&!L.positions.some(([px,py])=>x===px&&y===py))C.push([x,y]);
  const R=agRng(agHash(L.meta.deco,t==='arenaCrate'?'crate':t));
  for(let i=0;i<8&&C.length;i++){
    const [[x,y]]=C.splice(Math.floor(R()*C.length),1),X={...L,objects:[{t,x,y}]};
    const V=arenaCheck(X,o.enc,{big:o.big,zone:o.zone,rank:o.rank});
    if(V.ok){X.meta={...L.meta,m:V.m};return X}
  }
  return L;
}

/* ---- головна функція ----
   o: {zone, rank, enc, seed, v, comp} (+ лише для тестів: size:[W,H], big, forceFail). Повертає розкладку з meta. */
function arenaGenerate(o){
  if(o.v!=null&&o.v!==AGEN_V)throw Error('Невідома версія генератора арен');
  const P=AGEN_PROF[o.zone];if(!P||![1,2,3].includes(o.rank)||!o.enc||!Array.isArray(o.enc.e)||!o.enc.e.length)throw Error('Некоректний вхід генератора');
  const allowed=arenaAllowed(o.zone,o.rank),cid=o.comp||allowed[0];if(!allowed.includes(cid))throw Error('Композиція не дозволена для рангу');
  const comp=AGEN_COMP[cid],tries=o.tries??AGEN_TRIES;
  for(let t=0;t<tries;t++){const L=agAttempt(o,comp,agHash(o.seed>>>0,'try',t),o.size);if(!L)continue;
    if(o.forceFail)continue;const V=arenaCheck(L,o.enc,{big:o.big,zone:o.zone,rank:o.rank});if(V.ok){L.meta.tries=t+1;L.meta.fallback=0;L.meta.m=V.m;return agAddObjects(L,o)}}
  return arenaFallback(o,comp)}
// Резервна конфігурація: та сама композиція (для III — той самий мотив) у спрощеному варіанті, фіксовані зерна.
// Обмежений перебір без рекурсії; тест доводить, що для кожної з 18 зон вона валідна.
function arenaFallback(o,comp){for(let k=0;k<16;k++){const fs=agHash('fallback',o.zone,o.rank,k),L=agAttempt({...o,safe:1,seed:fs},comp,fs,o.size);if(!L)continue;
    const V=arenaCheck(L,o.enc,{big:o.big,zone:o.zone,rank:o.rank});if(V.ok){L.meta.seed=o.seed>>>0;L.meta.tries=AGEN_TRIES;L.meta.fallback=k+1;L.meta.m=V.m;return agAddObjects(L,o)}}
  return null}
const arenaAllowed=(zone,rank)=>{const P=AGEN_PROF[zone];return rank===3?[P.iii]:P.comps.slice(0,rank===1?2:5)};
// Зважений вибір композиції з урахуванням історії профілю: недавні — нижча вага, давно не бачені — вища, усі > 0.
function arenaPickComp(zone,rank,hist,seed){const list=arenaAllowed(zone,rank);if(list.length===1)return list[0];
  const H=Array.isArray(hist)?hist:[],w=list.map(id=>{const k=H.lastIndexOf(id);if(k<0)return 1.6;const age=H.length-1-k;return Math.min(1.2,.25+.3*age)});
  return agRng(agHash(seed>>>0,'comp')).w(list,w)}

/* ---- строгий валідатор (реальні правила costMap/canStand/LOS/cover) ----
   Без винятків legacy. Повертає {ok, why[], m:{метрики}}. */
function arenaHeroSteps(c){let k=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const x=c.hx+dx,y=c.hy+dy;
  if(!canStand(c,x,y,'walk')||unitAt(c,x,y))continue;if(dx&&dy&&(!canStand(c,c.hx+dx,c.hy,'walk')||!canStand(c,c.hx,c.hy+dy,'walk')))continue;k++}return k}
function arenaCheck(L,enc,o={}){const why=[],F=m=>why.push(m),map=L&&L.map;
  if(!Array.isArray(map)||!map.length||!map.every(r=>arenaRow(r)&&r.length===map[0].length))return{ok:false,why:['форма карти'],m:{}};
  const W=map[0].length,H=map.length,n=enc.e.length;
  if(W%2!==1||H%2!==1)F('парність розміру');
  if(o.big){if(W>AGEN_MAX.w||H>AGEN_MAX.h)F('розмір поза межами')}
  else{const S=AGEN_SIZE[Math.max(1,Math.min(4,n))];if(W<S.w[0]||W>S.w[1]||H<S.h[0]||H>S.h[1])F('розмір поза межами етапу')}
  const Es=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(map[y][x]==='E')Es.push([x,y]);
  if(Es.length!==1)F('вихід має бути один');const ex=Es[0]||[-1,-1],edge=(x,y)=>x===0||y===0||x===W-1||y===H-1,corner=(x,y)=>(x===0||x===W-1)&&(y===0||y===H-1);
  if(Es[0]&&(!edge(...ex)||corner(...ex)))F('вихід не на краю');
  const [hx,hy]=L.h||[];const c={map,hx,hy,u:[],fire:[]};
  if(!inBounds(c,hx,hy)||map[hy][hx]!=='.')return{ok:false,why:[...why,'герой не на сухій клітинці'],m:{}};
  if(o.rank===3&&!arenaWeatherSpots({map,gen:{entry:{x:ex[0],y:ex[1]}}},arenaWeatherGround).length)F('немає безпечної ділянки для модифікатора III');
  if(!Array.isArray(L.positions)||L.positions.length!==n)return{ok:false,why:[...why,'неповна розкладка'],m:{}};
  const keys=new Set([hx+','+hy]);
  for(let i=0;i<n;i++){const[x,y]=L.positions[i]||[],t=enc.e[i][0],mode=EN[t]&&EN[t].fly?'fly':'walk';
    if(!inBounds(c,x,y)){F('позиція поза полем');continue}const k=x+','+y;if(keys.has(k))F('позиції не унікальні');keys.add(k);
    if(!canStand(c,x,y,mode==='fly'?'walk':mode)||map[y][x]==='E')F('ворог не може стояти');if(dist(x,y,hx,hy)<3)F('ворог надто близько');
    c.u.push({t,x,y,hp:1})}
  if(why.length)return{ok:false,why,m:{}};
  const foes=c.u.slice();
  let objects;
  try{objects=arenaObjectUnits(L,c)}catch(e){return{ok:false,why:[e.message],m:{}}}
  c.u.push(...objects);
  const steps=arenaHeroSteps(c);if(steps<2)F('мало кроків героя');
  const ws=wolfStartCell(c,true);
  let stepsW=0;if(!ws)F('немає місця вовкові');else{
    c.u.push({t:'wolfpet',x:ws[0],y:ws[1],hp:1});stepsW=arenaHeroSteps(c);
    if(!Number.isFinite(costMap(c,hx,hy,'walk')[ex[1]]?.[ex[0]]))F('вовк перекриває шлях до виходу');
    c.u.pop();if(stepsW<2)F('вовк замикає героя')}
  const DH=costMap(c,hx,hy,'walk');if(!Number.isFinite(DH[ex[1]]?.[ex[0]]))F('вихід недосяжний');
  const appr=[],rng=[];
  for(const u of foes){let best=Infinity;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const x=u.x+dx,y=u.y+dy;if((!dx&&!dy)||!canStand(c,x,y,'walk')||unitAt(c,x,y))continue;best=Math.min(best,DH[y][x])}
    if(!Number.isFinite(best))F('немає клітинки атаки');appr.push(best);
    const mode=EN[u.t].fly?'fly':'walk',DE=costMap(c,u.x,u.y,mode,u);let ok=false;
    for(let dy=-1;dy<=1&&!ok;dy++)for(let dx=-1;dx<=1&&!ok;dx++){const x=hx+dx,y=hy+dy;if((dx||dy)&&canStand(c,x,y,'walk')&&Number.isFinite(DE[y]?.[x]))ok=true}
    if(!ok)F('ворог не може вступити в бій');
    let r=Infinity;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const d=dist(x,y,u.x,u.y);if(d<2||d>6||!Number.isFinite(DH[y][x])||unitAt(c,x,y)&&!(x===hx&&y===hy))continue;if(DH[y][x]<r&&los(c,x,y,u.x,u.y))r=DH[y][x]}
    if(!Number.isFinite(r))F('немає дальньої позиції');rng.push(r)}
  // Зв'язність: кожна прохідна клітинка досяжна (без кишень і пасток).
  const D0=costMap({map,hx,hy,u:objects,fire:[]},hx,hy,'walk');let pass=0,reach=0,water=0,sol=0,cov=0;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const t=map[y][x];if(solid(t)){sol++;continue}if(objects.some(u=>u.x===x&&u.y===y))continue;pass++;if(t==='~')water++;if(Number.isFinite(D0[y][x])){reach++;
    let near=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if((dx||dy)&&solid(map[y+dy]?.[x+dx]??'.'))near=1;cov+=near}}
  if(reach!==pass)F('є недосяжні клітинки');
  const P=AGEN_PROF[o.zone],inner=P&&P.in?(W-2)*(H-2):W*H,pf=pass/inner,wf=water/inner,sf=(P&&P.in?sol-(2*W+2*H-4):sol)/inner;
  if(P){if(pf<P.pass[0]||pf>P.pass[1])F('частка прохідних поза діапазоном профілю');if(wf>P.water[1])F('забагато води');
    if(o.rank&&sf>AGEN_SOLID[o.rank]+(P.in?.06:0))F('забагато перешкод для рангу')}
  const near=Math.min(...appr);if(near>14)F('надто довге зближення');
  if(cov<(o.rank>1?3:1))F('замало укриттів');
  // Укриття ворогів від стартової позиції героя (метрика) і альтернативний маршрут до найближчого.
  const foeCov=foes.filter(u=>!los(c,hx,hy,u.x,u.y)||cover(c,u.x,u.y,hx,hy)>0).length;
  let alt=0;{const u=c.u[appr.indexOf(near)];if(u&&Number.isFinite(near)){let tx=-1,ty=-1;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const x=u.x+dx,y=u.y+dy;if(inBounds(c,x,y)&&DH[y][x]===near&&!unitAt(c,x,y)){tx=x;ty=y}}
    const p=tx<0?[]:cbPath(c,hx,hy,tx,ty,'walk');if(p.length>2){const mm=map.map(r=>r.split(''));for(const[x,y]of p.slice(1,-1))mm[y][x]='#';const c2={...c,map:mm.map(r=>r.join(''))};alt=Number.isFinite(costMap(c2,hx,hy,'walk')[ty][tx])?1:0}else alt=1}}
  return{ok:!why.length,why,m:{w:W,h:H,steps,stepsW,near,far:Math.max(...appr),appr,rng,pass:+pf.toFixed(3),water:+wf.toFixed(3),solid:+sf.toFixed(3),cover:cov,foeCov,alt,
    minDist:Math.min(...foes.map(u=>dist(u.x,u.y,hx,hy)))}}}
// Повна перевірка збереженої розкладки зони (структура, метадані, строгий валідатор).
function arenaLayOk(L,zone,rank){try{const enc=ENC['t_'+zone+rank];if(!L||typeof L!=='object'||!L.meta||L.meta.v!==AGEN_V||L.meta.zone!==zone||L.meta.rank!==rank)return false;
  if(!arenaAllowed(zone,rank).includes(L.meta.comp)||L.a!==AGEN_PROF[zone].a||!Array.isArray(L.palis)||!Array.isArray(L.traps)||!L.scenario||!Array.isArray(L.scenario.waves))return false;
  return arenaCheck(L,enc,{zone,rank}).ok}catch(e){return false}}
// Метадані в бою: лише те, що потрібно оформленню й діагностиці (без копії карти).
function arenaCbMeta(m){return{v:m.v,zone:m.zone,rank:m.rank,comp:m.comp,seed:m.seed,deco:m.deco>>>0,side:m.side,entry:m.entry?{...m.entry}:null,anchor:Array.isArray(m.anchor)?m.anchor.slice(0,2):null,motif:+m.motif||0}}
const arenaCbMetaOk=g=>!!g&&typeof g==='object'&&own(AGEN_PROF,g.zone)&&Number.isSafeInteger(g.deco)&&(g.anchor==null||Array.isArray(g.anchor)&&g.anchor.every(Number.isSafeInteger));
