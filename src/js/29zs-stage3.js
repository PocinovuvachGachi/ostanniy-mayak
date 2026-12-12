/* ============ ЕТАП III: ФОРТ, ЗОШИТ ОСТАПА, ТРИ МАЯКИ, РЕЛІКВІЇ ============
   - Бої з ролями (#20): сигнальник на пристані сурмить — якщо не прибрати, прийде підмога; у дворі громила, гарпунник
     і знахар; Гнат Сірий на половині сил кличе своїх.
   - Зошит Остапа: аркуші 6–9 — у скрині кабінету, у склепі під дзвіницею, у хаті Устини, у копальні.
   - Секрет «Три маяки»: розповідь про три маяки, зоряна мапа з хибного вогню й аркуші зошита складаються в одне.
   - Четвертий набір: «Реліквії Мовчунів» (+1 очко вмінь).
   - Кінець етапу: Остап у кабінеті розгортає креслення великої лінзи — «Тепер — світло». */
EN.signal={n:'Мовчун-сигнальник',ch:'с',hp:22,arm:0,eva:15,mv:3,xp:20,d:'Тримає ріг. Якщо засурмить двічі — з форту прибіжить підмога. Прибери його першим.',p:[['hit',5,'Ніж'],['horn',0,'Сурмить у ріг'],['hit',5,'Ніж'],['horn',0,'Сурмить у ріг']]};
SPR.signal=SPR.scout;
Object.assign(ENC,{fortpier:{a:'fort',h:[1,3],e:[['scout',8,2],['scout',8,4],['signal',10,3],['barrel',6,4]]},
  fortyard:{a:'fort',h:[1,3],e:[['brute',8,3],['harpooner',9,1],['medic',10,4],['barrel',6,2]]}});
/* ріг: друге сурмління — підмога (не більше двох на бій) */
function hornAct(c,u){u.horn=(u.horn||0)+1;if(u.horn<2){cbLog(`${E(EN[u.t].n)} сурмить у ріг! Ще раз — і прибіжить підмога.`);return}
  if((c.reinf||0)>=2){cbLog(`${E(EN[u.t].n)} сурмить, але ніхто вже не біжить.`);return}c.reinf=(c.reinf||0)+1;u.horn=0;const q=freeNear(c,c.map[0].length-1,u.y);if(!q){cbLog('Ріг лунає, та підмоги не видно.');return}
  const v=foeSummon(c,mkUnit('scout',q[0],q[1],c.mult||1));c.u.push(v);fxP({t:'appear',x:v.x,y:v.y},140,v);cbLog(`На поклик рогу прибігає ${E(EN.scout.n)}!`)}
/* Гнат на половині сил кличе своїх (раз) */
function gnatPhase(c,u){if(u.t!=='gnat'||u.ph||u.hp>u.max/2)return;u.ph=1;cbLog(`${E(EN.gnat.n)} реве: «До мене, мовчуни!»`);
  for(const[x,y]of[[c.map[0].length-2,1],[c.map[0].length-2,c.map.length-2]]){const q=freeNear(c,x,y);if(!q)continue;const v=foeSummon(c,mkUnit('scout',q[0],q[1],c.mult||1));c.u.push(v);fxP({t:'appear',x:v.x,y:v.y},140,v)}}
/* Зошит Остапа */
Object.assign(PG,{
  6:'Мовчуни взяли не мене — вони взяли лінзу. Я розколов її на три частини, і тепер вони думають, що мене можна змусити її скласти. Хай думають. — О.',
  7:'Дзвони під дзвіницею відповідають морю: високий — приплив, низький — відплив, середній — коли вода стоїть. Склеп відчиняється тим, хто слухає. — О.',
  8:'Устина каже, що туман на болоті стоїть навіть удень, бо там його ніхто не кличе — і ніхто не жене. Мла не зла. Вона — як вода: тече туди, де нижче. — О.',
  9:'Маяків було три. Наш, на Мисі — і третій, на півночі. Третій не світить кораблям: він світить у воду. Звідти й іде туман. Я бачив його лише раз. Більше не піду сам. — О.'});
const ostapPg=()=>[6,7,8,9].filter(n=>s.pages.includes(n)).length;
function pgFind(n,where){if(s.pages.includes(n))return'';page(n);xp(20);return` Між ${where} — аркуш із зошита Остапа.`}
{const S=LOC.reef.spots.find(x=>x.id==='crypt');S.acts.push({id:'page',t:'Оглянути склеп при світлі',once:1,run(){return'Склеп тихий і сухий.'+pgFind(7,'кам’яних плит')}})}
{const S=LOC.bog.spots.find(x=>x.id==='hut');S.acts.push({id:'page',t:'Подивитися на полиці Устини',once:1,show:()=>!!(s.mst||{}).ustyna,run(){return'На полиці — сушені гриби, пучки трав і кілька старих листів.'+pgFind(8,'листів')}})}
{const S=LOC.mine.spots[LOC.mine.spots.length-1];S.acts.push({id:'page',t:'Обшукати куток коваля',once:1,show:()=>!!(s.mst||{}).kindrat,run(){odd('mknife');setCheck('mknife');return'У кутку, де спав Кіндрат, — ніж, викуваний для Мовчунів, і зім’ятий аркуш.'+pgFind(9,'речей')}})}
/* Реліквії Мовчунів */
Object.assign(OD,{
  mhorn:{n:'Ріг сигнальника',d:'Бичачий ріг із вирізаною чайкою. Двічі — «на поміч», тричі — «тікайте».',set:'silent'},
  mbadge:{n:'Кістяна бляха Мовчунів',d:'Без слів, без імені: лише знак — закрите око. Її носив Гнат.',set:'silent'},
  mknife:{n:'Ніж із копальні',d:'Викуваний Кіндратом під примусом. На лезі він таємно вибив маленький маяк.',set:'silent'}});
Object.assign(ODI,{mhorn:'feather',mbadge:'coin',mknife:'knife'});
OSET.silent={n:'Реліквії Мовчунів',gain:()=>{s.h.sp=(s.h.sp||0)+1},gt:'+1 очко вмінь'};
{const S=LOC.fort.spots.find(x=>x.id==='pier');const F=S.acts.find(a=>a.id==='fight'),w0=F.win;F.win=function(){const r=w0&&w0();odd('mhorn');setCheck('mhorn');return r||'Вартові лежать. Один із них впустив ріг.'}}
{const S=LOC.fort.spots.find(x=>x.id==='tower');for(const id of['fight','talk']){const A=S.acts.find(a=>a.id===id);if(!A)continue;const k=A.win?'win':'run',f0=A[k];A[k]=function(){const r=f0.apply(this,arguments);odd('mbadge');setCheck('mbadge');return r}}}
/* Три маяки: розповідь, зоряна мапа й аркуші зошита */
const threeReady=()=>(s.c.tale||0)>=2&&!!s.odd.star&&ostapPg()>=3;
function threeLights(){if(!threeReady()||s.f.three)return;s.f.three=1;xp(60);
  dlg({k:'story',title:'Три маяки',img:{t:'icon',id:'o_star'},body:`<p>Ти розкладаєш на столі Остапа зоряну мапу з хибного вогню, його аркуші й згадуєш розповідь старого Луки. Три вогні: ваш маяк, Вітряний Мис — і третій, далеко на півночі, позначений не зіркою, а колом із крапкою посередині.</p><p>Остап казав: третій світить не кораблям, а у воду. Туман іде звідти. Якщо колись погасити Млу — то там.</p>`,gains:['Таємниця трьох маяків']})}
/* кінець етапу: креслення лінзи */
function lightPlan(){if(!s.f.ostap||s.f.lightPlan||!s.floors.study)return;s.f.lightPlan=1;
  dlg({k:'story',title:'Тепер — світло',img:{t:'face',id:'ostap'},body:`<p>Остап сидить у своєму кабінеті так, ніби ніколи його не покидав. Він розгортає на столі пожовклий аркуш — креслення великої лінзи, три уламки й ліхтарню над ними.</p><p>${Q('Ти запалив вогонь. Люди повірили. Мовчуни більше не тримають ні мене, ні лінзу. Тепер — світло')}.</p>`,gains:['Креслення великої лінзи']})}
function stage3Tick(){lightPlan()}
