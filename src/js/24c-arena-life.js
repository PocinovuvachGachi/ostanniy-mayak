/* ============ P4.8.7.2: ЖИТТЄВИЙ ЦИКЛ ЗГЕНЕРОВАНИХ АРЕН ТЕРИТОРІЙ ТА ПЕРЕДБОЙОВИЙ ОГЛЯД (#227) ============
   Один початковий layout на доступний цикл кожної зони I–II і один на зону III до перемоги. Створюється під час
   явного огляду або першого входу й одразу зберігається штатним save(). Цикл I–II (o.gen) зростає лише після
   перемоги в I чи II (спільне відновлення популяції території), тож огляд, закриття картки, reload, поразка, відступ
   і зміна зони не дають нової конфігурації. Seed виводиться з солі збереження, зони й циклу (без Math.random), тому
   навіть повторне створення після втрати запису дає ту саму арену. Зберігається повна карта/старт/метадані окремо
   від змінної c.map бою. Активний бій після reload продовжує збережений s.cb і не генерується повторно. */
const ARENA_HIST_N=6;
// Сіль збереження: створюється один раз, без бойового RNG.
const arenaSalt=()=>{if(!Number.isSafeInteger(s.arenaSalt)||s.arenaSalt<=0)s.arenaSalt=(agHash('salt',Date.now(),s.ts||0)%2147483646)+1;return s.arenaSalt};
const terrGen=(id,z)=>z===3?0:Math.max(0,Math.floor(Number(terrS(id).gen)||0));
function terrLays(id){const o=terrS(id);if(!o.lay||typeof o.lay!=='object'||Array.isArray(o.lay))o.lay={};return o.lay}
// Поточна розкладка зони або (make) нова для цього циклу. Розкладка попереднього циклу I–II відкидається.
function terrLay(id,z,make){const lay=terrLays(id),cur=lay[z],gen=terrGen(id,z);
  if(cur&&cur.gen===gen)return cur;
  if(cur)delete lay[z];
  if(!make)return null;
  const enc=ENC['t_'+id+z],seed=agHash(arenaSalt(),id,z,gen),comp=arenaPickComp(id,z,(s.arenaHist||{})[id],seed);
  const L=arenaGenerate({zone:id,rank:z,enc,seed,v:AGEN_V,comp});if(!L)return null;
  const rec={gen,...L};delete rec.meta.m;rec.meta=JSON.parse(JSON.stringify(rec.meta));lay[z]=rec;save();return rec}
// Історія композицій профілю: лише реально розпочаті нові конфігурації, рівно раз на розкладку.
function terrLayStarted(id,L){if(L.started)return;L.started=1;const H=s.arenaHist=s.arenaHist&&typeof s.arenaHist==='object'?s.arenaHist:{};
  const a=Array.isArray(H[id])?H[id]:[];a.push(L.meta.comp);H[id]=a.slice(-ARENA_HIST_N)}
// Після перемоги I/II — новий цикл для обох зон території; після III — розкладка більше не потрібна.
function terrLayWin(id,z){const o=terrS(id),lay=terrLays(id);if(z===3){delete lay[3];return}o.gen=terrGen(id,1)+1;delete lay[1];delete lay[2]}
// Санітизація під час завантаження: пошкоджений запис не перезаписується мовчки — переноситься в s.arenaBad
// (останні 6) із попередженням у консолі; нова розкладка того самого циклу відтворюється з того самого seed.
function arenaSanitize(){if(s.cb&&s.cb.gen!=null&&!arenaCbMetaOk(s.cb.gen))delete s.cb.gen;
  if(s.arenaHist&&typeof s.arenaHist==='object'&&!Array.isArray(s.arenaHist)){for(const k of Object.keys(s.arenaHist)){const ok=own(AGEN_PROF,k)?new Set([...AGEN_PROF[k].comps,AGEN_PROF[k].iii]):null;
      if(!ok||!Array.isArray(s.arenaHist[k]))delete s.arenaHist[k];else s.arenaHist[k]=s.arenaHist[k].filter(v=>ok.has(v)).slice(-ARENA_HIST_N)}}else delete s.arenaHist;
  if(!s.terr||typeof s.terr!=='object')return;
  for(const id of Object.keys(s.terr)){const o=s.terr[id];if(!o||typeof o!=='object'||!o.lay)continue;if(!own(TERR,id)||typeof o.lay!=='object'||Array.isArray(o.lay)){delete o.lay;continue}
    for(const k of Object.keys(o.lay)){const z=+k,L=o.lay[k];if(![1,2,3].includes(z)||!arenaLayOk(L,id,z)||!Number.isSafeInteger(L.gen)){
      s.arenaBad=(Array.isArray(s.arenaBad)?s.arenaBad:[]).concat([{id,z:k,lay:L}]).slice(-6);delete o.lay[k];
      const re=terrLayRegen(id,z,L);if(re)o.lay[k]=re;
      console.warn('Пошкоджена розкладка арени',id,k,'— копію збережено в arenaBad;',re?'відтворено з її seed і композиції':'нову буде створено для цього ж циклу')}}}}
// Відтворення з уцілілих метаданих: генератор детермінований за (seed, композиція), тож результат той самий.
function terrLayRegen(id,z,L){try{const m=L&&L.meta;if(!m||!Number.isSafeInteger(m.seed)||!arenaAllowed(id,z).includes(m.comp)||!Number.isSafeInteger(L.gen)||L.gen!==terrGen(id,z))return null;
  const R=arenaGenerate({zone:id,rank:z,enc:ENC['t_'+id+z],seed:m.seed,v:AGEN_V,comp:m.comp});if(!R)return null;delete R.meta.m;return{gen:L.gen,...R,...(L.started?{started:1}:{})}}catch(e){return null}}

/* ---- передбойовий огляд: окрема дія; видно загальну форму поля й лише ділянку біля входу ---- */
let terrLookSel='';
const ARENA_LOOK_R=2;// робоче правило: геометрія на 2 клітинки від входу, решта невідома
function terrCanLook(id,z){const T=TERR[id];return !!T&&!terrWhy(id,z)&&!s.cb&&!s.raid&&localCanAct()&&terrHere(T.sc)}
function terrLook(arg){const[id,zs]=String(arg).split(':'),z=+zs;if(terrLookSel===id+':'+z){terrLookSel='';dirty=1;return}
  if(!TERR[id]||![1,2,3].includes(z)||!terrCanLook(id,z))return;if(!terrLay(id,z,true))return;terrLookSel=id+':'+z;dirty=1}
// Єдина видима проєкція для тексту, пікселів і кешу. Об’єкти, вороги та події бою сюди не входять.
function arenaLookView(L){const {x:ex,y:ey}=L.meta.entry||{x:0,y:0};
  return{map:L.map.map((row,y)=>Array.from(row,(t,x)=>Math.max(Math.abs(x-ex),Math.abs(y-ey))<=ARENA_LOOK_R?t:'?').join('')),
    hero:L.h,ind:!!AGEN_PROF[L.meta.zone]?.in}}
function arenaLookText(V){const tiles=new Set(V.map.join('')),parts=[];
  if(tiles.has('.'))parts.push(V.ind?'суха підлога':'суха ділянка');
  if(tiles.has('~'))parts.push('вода');
  if(tiles.has('v'))parts.push('слизькі водорості');
  if(tiles.has('p'))parts.push('старий настил');
  if(tiles.has('m'))parts.push('низька Мла');
  if(tiles.has('#'))parts.push(V.ind?'стіна':'скеля');
  if(tiles.has('+'))parts.push('низьке укриття');
  return(parts.length?'Біля входу: '+parts.join(', ')+'. ':'')+'Далі не видно.'}
function arenaLookBuf(V){const {map:m,ind,hero:[hx,hy]}=V,H=m.length,W=m[0].length,C=6,b=pbuf(W*C,H*C);
  const col={'.':ind?'X':'N','~':'R','#':ind?'W':'E','+':ind?'Y':'G','E':'u',v:'l',p:'d',m:'p'};
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const t=m[y][x],known=t!=='?';
    for(let j=0;j<C;j++)for(let i=0;i<C;i++){let c=known?(col[t]||col['.']):((x*C+i+y*C+j)%5===0?'2':'1');
      if(known&&(i===0||j===0))c=arDk(c);pset(b,x*C+i,y*C+j,c)}}
  if(m[hy]?.[hx]&&m[hy][hx]!=='?')prect(b,hx*C+2,hy*C+2,2,2,'g');
  for(let x=0;x<W*C;x++){pset(b,x,0,'x');pset(b,x,H*C-1,'x')}for(let y=0;y<H*C;y++){pset(b,0,y,'x');pset(b,W*C-1,y,'x')}return b}
function terrLookHTML(id,z){const L=terrLay(id,z,false);if(!L)return'';
  const V=arenaLookView(L),h=V.map.length,w=V.map[0].length,k='alk:'+JSON.stringify(V);
  const wide=w>=13?'Простора ділянка':'Невелика ділянка';
  return`<figure class="terr-look"><img src="${pxURL(k,()=>arenaLookBuf(V))}" alt="Схема місцевості біля входу" style="aspect-ratio:${w}/${h};max-width:${w*18}px"><figcaption class="m">${wide}. ${arenaLookText(V)}</figcaption></figure>`}


// P4.8.8: один висновок про ближній підхід. Читаємо лише смугу біля входу, не бойові дані.
let terrScoutSel='';
const TERR_SCOUT_DEPTH=4;
const terrCanScout=(id,z)=>own(TERR,id)&&(z===1||z===2)&&terrS(id).w1>0&&terrCanLook(id,z);
function terrScout(arg){const[id,zs]=String(arg).split(':'),z=+zs,k=id+':'+z;
  if(popB!=='tz:'+id||!terrCanScout(id,z))return;
  if(terrScoutSel===k){terrScoutSel='';dirty=1;return}
  if(terrLay(id,z,true)){terrScoutSel=k;dirty=1}}
function arenaScoutHint(L){const e=L.meta.entry;if(!e)return 'unclear';
  const [hx,hy]=L.h,dx=hx-e.x,dy=hy-e.y,N=TERR_SCOUT_DEPTH;
  if(Math.abs(dx)+Math.abs(dy)!==1)return 'unclear';
  // d — кроки вглиб від входу, a — поперек. За межами смуги мапу не читаємо.
  const t=(d,a)=>L.map[e.y+d*dy+a*dx]?.[e.x+d*dx-a*dy];
  function route(wet){const todo=[[1,0]],seen=new Set(['1:0']);
    for(let i=0;i<todo.length;i++){const[d,a]=todo[i];if(d===N)return true;
      for(const [dd,aa] of [[1,0],[-1,0],[0,1],[0,-1]]){const u=d+dd,v=a+aa,k=u+':'+v;
        if(u<1||u>N||Math.abs(v)>ARENA_LOOK_R||seen.has(k))continue;
        const tile=t(u,v);if(tile!=='.'&&!(wet&&(tile==='~'||tile==='v')))continue;
        seen.add(k);todo.push([u,v])}}
    return false}
  return route(false)?'dry':route(true)?'wet':'unclear'}
const TERR_SCOUT_TEXT={
  dry:'За входом простягається суха смуга. Далі місцевість не розгледіти.',
  wet:'На ближньому підході видно прохід через мокру ділянку, а суцільної сухої смуги не видно.',
  unclear:'Одразу за входом не вдалося розгледіти чіткого підходу.'
};
function terrScoutHTML(id,z){if(terrScoutSel!==id+':'+z||!terrCanScout(id,z))return'';
  const L=terrLay(id,z,false);return L?`<p class="terr-scout m">${TERR_SCOUT_TEXT[arenaScoutHint(L)]}</p>`:''}
