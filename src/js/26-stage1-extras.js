/* ============ ЕТАП I: ІНСТРУМЕНТИ Й ПЕРШИЙ СЕКРЕТ ============
   Граблі — перший інструмент, що змінює берег: уламок віддає більше брухту.
   Три камені з вибитими літерами (P4.7.4, #195): перший — на піску біля маяка, другий виходить із води на відпливі,
   третій показує Петрик біля фундаменту. Гра не складає слів сама: прочитані фрагменти лишаються в нотатках, а сховок
   під вогнищем у нижній залі знаходять оглядом плити (25g-keeper-lock), навіть не прочитавши жодного каменя. */
IT.rake={n:'Граблі',ic:'E',d:'Розбирати уламок легше: +1 брухту за кожен раз.'};ICO.rake=['.........ddd','........d...','.......d....','......d.....','.....d......','....d.......','...d........','..d.........','.aaaaaaaa...','.a.a.a.a....','.a.a.a.a....','............'];
RC.push({id:'rake',src:'Брухт з уламка сиплеться крізь пальці. Граблі допомогли б.',out:'rake',c:{wood:10,scrap:6},req:()=>!!(s.floors.work&&s.f.wreck&&(noGap()||(s.c.scrap||0)>=8||(s.rcSeen||{}).rake))});
const RUNE={a:{t:'«ПІД»',d:'Плаский камінь на піску, на ньому глибоко вибито: «ПІД». Вибито давно — краї обточила вода.',ok:()=>!!s.f.crab1},
  b:{t:'«…ВО…»',d:'На відпливі з води виступив камінь, обліплений мідіями. Під ними — літери: «ВО». Далі відбито.',ok:()=>!!s.f.rats&&tideLow()},
  c:{t:'«…ГНЕМ»',d:'Петрик тягне тебе за рукав до підніжжя маяка: між каменями фундаменту — плита з написом «ГНЕМ».',ok:()=>!!s.f.horpyna}};
const runeOwn=k=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(RUNE,k);
const runesAll=()=>Object.keys(RUNE).every(k=>(s.runes||{})[k]);
// Перший огляд каменя — напис у нотатках і 5 досвіду один раз; повторний — той самий опис, без досвіду. Без готового слова.
function runeRead(k){
  if(!runeOwn(k))return;const R=RUNE[k];
  if(!R.ok())return;
  if((s.runes||{})[k]){say(R.d,'world');return}
  s.runes={...(s.runes||{}),[k]:1};xp(5);dirty=1;
  say(`${R.d} Напис ${R.t} тепер у нотатках.`,'find');
}
// Сховок: єдина авторитетна точка відкриття. Лише в нижній залі зблизька, коли гравець сам оглянув і перевірив плиту
// (стан зали, а не переданий аргумент), без діалогу чи бою. Винагорода — та сама й одноразова.
const cacheReady=()=>!s.f.cache&&localCurrent()==='hall'&&localCanAct()&&hallReady()&&!!hallP().plate&&!!hallP().plateTest;
function cacheOpen(){if(!cacheReady())return false;s.f.cache=1;s.h.sp=(s.h.sp||0)+1;xp(20);odd('keeperkey');chronNote('stones');book('keeper');
  dlg({k:'find',title:'Сховок під вогнищем',img:{t:'icon',id:'key'},body:`<p>Під плитою біля вогнища — залізна скринька. Усередині ключ на шкіряному шнурку і зошит Остапа: як читати погоду, як тримати жар, як говорити з людьми, що приходять із моря.</p>`,gains:['+1 очко умінь','Дивина й книга']});return true}
const KEY_LOOK='Зблизька видно більше: маяк на голівці вибито так, що промінь дивиться вгору, а борідка не пласка — три уступи різної глибини, наче ключ має щось провернути, а не просто відсунути засув.';
Object.assign(OD,{keeperkey:{n:'Ключ хранителя',d:'Важкий, з вибитим маяком на голівці. Від якого він замка — Остап не написав.',more:()=>s.f.keyLook?KEY_LOOK:''}});ODI.keeperkey='key';
if(typeof BK!=='undefined')BK.keeper='Зошит хранителя';
// Три різні камені в межах колишнього сліду 16×10 (сусідні точки берега розставлено під нього): плаский на піску з обточеними
// краями, обліплений мідіями на відпливі, тесана плита фундаменту з кутами й мохом.
function runeArt(k,read){
  const b=pbuf(16,10);const mark=(xs,y,hgt)=>{if(read)for(const x of xs)prect(b,x,y,1,hgt,'b')};
  if(k==='b'){polyFill(b,[[0,9],[2,3],[6,1],[11,0],[15,3],[16,9]],(x,y)=>pset(b,x,y,y<3?'a':y>7?'8':'9'));
    for(const[x,y]of[[2,6],[4,8],[12,7],[14,5],[8,9]]){pset(b,x,y,'1');pset(b,x+1,y,'2')}
    for(const x of[6,9,12])prect(b,x,3,1,3,'8');mark([6,9,12],3,3);pline(b,2,3,6,1,'b');return b}
  if(k==='c'){prect(b,0,0,16,10,'9');prect(b,1,1,14,8,'a');pline(b,1,1,14,1,'b');pline(b,1,8,14,8,'8');
    for(const x of[4,7,10])prect(b,x,3,2,4,'8');mark([4,7,10],3,4);pset(b,13,8,'k');pset(b,2,8,'l');pset(b,14,7,'l');return b}
  polyFill(b,[[0,8],[1,3],[5,1],[11,1],[15,4],[14,9],[3,9]],(x,y)=>pset(b,x,y,y<3?'b':y>7?'9':'a'));
  pline(b,1,3,5,1,'q');for(const x of[5,8,11])prect(b,x,3,1,3,'8');mark([5,8,11],3,3);return b}
globalThis.runeArt=HI(runeArt);
const runeSketchURL=k=>runeOwn(k)?pxURL('runeSk:'+k,()=>runeArt(k)):'';
// Непрочитаний камінь — об'єкт сцени без пульсу й постійних підказок; зона натискання — уся форма каменя. Прочитаний лишається
// в сцені слідом дослідження: декорація з висвітленими літерами, без зони натискання й під іншими точками берега (не перекриває
// Петрика, піщаних ділянок тощо). Повторний огляд — списком і в нотатках, із замальовкою.
const RUNE_POS={a:[244,96],b:[84,70],c:[34,100]};
function shoreRuneHS(W,H){let h='';for(const k in RUNE){if(!RUNE[k].ok())continue;const[x,y]=RUNE_POS[k],read=!!(s.runes||{})[k];
    h+=read?ob('runeRead:'+k,'','',obURL('rune3r:'+k,()=>runeArt(k,1)),x,y,W,H,'','',{z:2,cls:'quiet-trace'}):
      ob('rune:'+k,'rune',k,obURL('rune3:'+k,()=>runeArt(k)),x,y,W,H,'Оглянути камінь','<b>Камінь</b><br>Щось у ньому не таке, як у сусідніх.')}return h}
// Списком — ті самі камені, щойно вони на березі.
function shoreRuneList(){return Object.keys(RUNE).filter(k=>RUNE[k].ok()).map(k=>`<div class="act">${btn((s.runes||{})[k]?'Камінь із написом '+RUNE[k].t:k==='b'?'Оглянути камінь на відпливі':k==='c'?'Оглянути плиту біля фундаменту':'Оглянути плаский камінь','rune',k)}</div>`).join('')}

/* Сушарня — перша обробка улову, до автоматичної коптильні. Одна партія, без псування. */
const DRYC={wood:12,scrap:2},DRYF=4,DRYT=60;
const dryBusy=()=>!!s.dryUntil;
const dryReady=()=>dryBusy()&&(s.play||0)>=s.dryUntil;
const drySpace=()=>s.r.prov+1<=capOf('prov');
const drySecs=()=>Math.max(0,Math.ceil((s.dryUntil||0)-(s.play||0)));
function dryTick(){
  if(dryReady()&&!s.f.dryAlert){s.f.dryAlert=1;dirty=1}
  if(!s.f.dryPlan&&!s.f.gullrack&&!s.b.smoke&&s.f.rod&&s.f.crab1&&s.floors.work&&(s.c.fish||0)>=8&&novCan()){
    s.f.dryPlan=1;novMark();dlg({k:'find',title:'Риба на вітрі',body:'<p>Улов уже не влазить на долоні. На березі дме рівний вітер — можна натягнути линву між двома жердинами й сушити рибу.</p>',gains:['Відкрилася можливість збудувати сушарню']})}}
function dryBuild(){if(!s.f.dryPlan||s.f.dryRack||!afford(DRYC))return;pay(DRYC);s.f.dryRack=1;tutOffer('dryrack');dirty=1}
function dryLoad(){if(!s.f.dryRack||dryBusy()||s.r.fish<DRYF)return;pay({fish:DRYF});s.dryUntil=(s.play||0)+DRYT;s.f.dryHung=1;s.f.dryAlert=0;dirty=1}
function dryTake(){if(!dryReady()||!drySpace())return;s.dryUntil=0;s.f.dryAlert=0;add('prov',1);s.f.dryMade=1;dirty=1}
function dryRack3(stage){const b=pbuf(36,24);for(const x of[4,30]){prect(b,x,3,2,21,'V');prect(b,x,3,1,21,'Y');pline(b,x-3,23,x+5,23,'D')}
  pline(b,5,5,31,5,'e');pline(b,5,6,31,6,'W');
  if(stage)for(const x of[10,16,22,28]){pline(b,x,6,x,9,'D');prect(b,x-1,10,3,7,stage===2?'e':'5');pset(b,x-1,10,'7');pset(b,x,16,stage===2?'d':'4');pline(b,x,17,x-2,20,'V');pline(b,x,17,x+2,20,'V')}
  return b}
const dryRackArt=HI(dryRack3);
function dryRackHS(W,H){if(!s.f.dryPlan&&!s.f.dryRack)return'';const busy=dryBusy(),ready=dryReady(),stage=ready?2:busy?1:0;
  const a=!s.f.dryRack?'drybuild':ready?'drytake':busy?'hsgo':'dryload',i=busy&&!ready?'dryrack':'';
  const lab=!s.f.dryRack?'Збудувати сушарню':ready?'Зняти сушену рибу':busy?'Риба сушиться':'Розвісити рибу';
  const tip=!s.f.dryRack?'Ціна: '+costTxt(DRYC):ready?'Готова провізія.':busy?'Риба сохне на вітрі.':'Розвісь '+DRYF+' риби.';
  return ob('dryrack',a,i,obURL('dryrack3:'+stage,()=>dryRackArt(stage)),154,92,W,H,lab,'<b>Сушарня</b><br>'+tip,{pulse:!busy||ready,always:!busy||ready,ok:!s.f.dryRack?afford(DRYC):ready?drySpace():busy||s.r.fish>=DRYF})}
function rDryRack(){if(!s.f.dryPlan&&!s.f.dryRack)return'';if(!s.f.dryRack)return '<section id="sec-dryrack"><h2>Сушарня</h2><p class="m">Жердини та линва для сушіння улову.</p>'+btn('Збудувати сушарню','drybuild','',{ok:()=>afford(DRYC)})+' <span class="ccs">'+costTxt(DRYC)+'</span></section>';
  return '<section id="sec-dryrack"><h2>Сушарня</h2>'+ (dryReady()?'<p>Риба висохла.</p>'+btn('Зняти провізію','drytake','',{ok:drySpace}):dryBusy()?'<p>Риба сохне: '+V(drySecs)+' с.</p>':'<p class="m">4 риби → 1 провізія. Сушіння триває хвилину.</p>'+btn('Розвісити рибу','dryload','',{ok:()=>s.r.fish>=DRYF}))+'</section>'}
