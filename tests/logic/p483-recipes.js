/* P4.8.3 (#214, коментар 7462295807): Імпровізатор — часткова фізично обґрунтована заміна брухту плавником 1:2
   за конкретними рецептами; INT7 — залізо замість брухту лише в ремонті (3:1). Через справжній handler craftAlt:
   знижки, нестача, оплата, ненульовий брухт, вимоги рецепта, reload, перерозподіл. */
require('../harness.js')(`(()=>{
let fails=0;
function check(ok,label){if(!ok){fails++;console.log('FAIL',label)}}
function bench(){
  s=fresh();s.f.zinovii=1;s.f.looked=1;s.nv.grow=1;s.nv.tal=1;s.tab='home';act('bg','carpenter');s.dlg=[];
  s.floors.work=1;s.tabs.tower=1;s.tabs.work=1;s.tab='tower';s.tt='work';s.f.wreck=1;s.f.craft1=1;
  s.rcSeen=Object.fromEntries(RC.map(r=>[r.id,1]));s.c.scrap=99;s.h.k.craft=5;
  for(const k of RES)s.r[k]=0;return s.h;
}
const rc=id=>RC.find(r=>r.id===id);
const alt=(id,kind)=>rcAltCosts(rc(id)).find(v=>v.kind===kind)?.c;
// 1. Лише конкретні рецепти: металеві вироби без заміни.
{bench();s.h.ft.improvise=1;
 for(const id of ['mail','hookUp','rod'])check(!rcAltCosts(rc(id)).length,id+': без дерев’яної заміни (метал)');
 for(const id of ['rake','lamp','bracers'])check(!!alt(id,'improvise'),id+': є частковий склад');}
// 2. Частка: до половини брухту після знижок, округлення вниз; брухт лишається; 1:2.
{bench();s.h.ft.improvise=1;
 for(const [id,share] of [['rake',.5],['lamp',.25],['bracers',.5],['rodUp',.5],['winchRestore',.25]]){
   const base=rcCost(rc(id)),a=alt(id,'improvise'),n=Math.floor(base.scrap*share);
   check(a.scrap===base.scrap-n&&a.scrap>=1&&a.scrap>=base.scrap/2&&(a.wood||0)===(base.wood||0)+2*n,id+': '+JSON.stringify(base)+' → '+JSON.stringify(a));
   for(const k of Object.keys(base))if(k!=='scrap'&&k!=='wood')check(a[k]===base[k],id+': '+k+' без змін');
 }
 // Зі знижками (Ковальство + облаштований верстак) частка рахується від зменшеного брухту.
 s.h.ft.smith=1;s.fu={...(s.fu||{}),work:1};const base=rcCost(rc('lamp')),a=alt('lamp','improvise');
 check(base.scrap<12&&a.scrap===base.scrap-Math.floor(base.scrap*.25),'знижки враховано до заміни: '+JSON.stringify(base)+' → '+JSON.stringify(a));}
// 3. Потреба 1 брухт — заміни немає.
{bench();s.h.ft.improvise=1;RC_ALT.tiny={improvise:{share:.5,why:'тест'}};RC.push({id:'tiny',out:'oar',c:{wood:1,scrap:1}});
 check(!rcAltCosts(rc('tiny')).length,'1 брухт — без заміни');RC.pop();delete RC_ALT.tiny;}
// 4. Справжній handler: оплата саме альтернативного складу, вимоги рецепта зберігаються.
{bench();s.h.ft.improvise=1;const a=alt('rake','improvise');Object.assign(s.r,{wood:a.wood,scrap:a.scrap});
 act('craftAlt','rake:improvise');check(has('rake')&&s.r.wood===0&&s.r.scrap===0,'граблі з підручного: сплачено '+JSON.stringify(a));}
{bench();s.h.ft.improvise=1;const a=alt('rake','improvise');Object.assign(s.r,{wood:a.wood,scrap:a.scrap-1});
 act('craftAlt','rake:improvise');check(!has('rake')&&s.r.wood===a.wood,'нестача: нічого не списано');}
{bench();s.h.ft.improvise=1;s.r.wood=99;s.r.scrap=99;s.r.oil=99;const it={cshell:3};
 act('craftAlt','bracers:improvise');check(!has('bracers'),'наручі без панцирів не робляться (вимога рецепта лишилась)');}
{bench();const a=rcCost(rc('rake'));Object.assign(s.r,{wood:99,scrap:99});act('craftAlt','rake:improvise');
 check(!has('rake')&&s.r.scrap===99,'без таланту альтернатива недоступна');}
{bench();s.h.ft.improvise=1;s.r.wood=99;s.r.scrap=99;act('craftAlt','mail:improvise');act('craftAlt','rake:int7');
 check(s.r.wood===99&&s.r.scrap===99,'підроблені варіанти не діють');}
// 5. INT7: ремонт лебідки — залізо 3:1, без обходу сюжетних гейтів.
{bench();s.h.a.int=7;s.h.trials={int:2,int7:2};
 check(!rcAltCosts(rc('hookUp')).length&&!rcAltCosts(rc('rodUp')).some(v=>v.kind==='int7'),'INT7 лише для ремонту');
 const base=rcCost(rc('winchRestore')),a=alt('winchRestore','int7');
 check(!a.scrap&&a.iron===Math.ceil(base.scrap/3)&&a.wood===base.wood,'лебідка: '+JSON.stringify(a));
 Object.assign(s.r,{wood:a.wood,iron:a.iron});act('craftAlt','winchRestore:int7');
 check(!s.portableWinch.restored&&s.r.iron===a.iron,'без розмови із Зиновієм ремонт недоступний');
 s.localProgress.deck={winchTaken:1};s.portableWinch.discussed=1;act('craftAlt','winchRestore:int7');
 check(s.portableWinch.restored===1&&s.r.iron===0&&s.r.wood===0,'ремонт залізом після сюжетної розмови');
 act('craftAlt','winchRestore:int7');check(s.portableWinch.restored===1,'повтор не відбувається');}
// 6. Блок: INT7 — залізні деталі (4 плавника + 1 залізо).
{bench();s.h.a.int=7;s.h.trials={int:2,int7:2};s.portableWinch.discussed=1;s.r.wood=4;s.r.iron=1;
 act('fieldAction','blockIron');check(s.fw.block===1&&!s.r.wood&&!s.r.iron,'блок залізними деталями');}
// 7. Reload і перерозподіл: варіант доступний лише за чинних умов.
{bench();s.h.ft.improvise=1;const raw=JSON.stringify(s);localStorage.setItem(KEY,raw);load();
 check(!!alt('rake','improvise'),'після reload варіант на місці');
 s.tab='home';s.h.rethinkSigns=1;rethink('preview');rethink('confirm');s.tab='tower';
 check(!s.h.ft.improvise&&!rcAltCosts(rc('rake')).length,'після перерозподілу без таланту — без варіанта');}
// 8. Інтерфейс: обидва склади видно, кнопка з фактичною оплатою.
{bench();s.h.ft.improvise=1;const h=rcAltButtons(rc('lamp'));
 check(h.includes('craftAlt')&&h.includes('lamp:improvise')&&h.includes('Чаша для олії'),'кнопка й пояснення в картці');}
// 9. Усі списки верстака показують альтернативи: картка рецепта, перелік вкладки та запасний перелік (понад 15 креслень).
{bench();s.h.ft.improvise=1;s.h.a.int=7;s.h.trials={int:2,int7:2};s.portableWinch.discussed=1;s.localProgress.deck={winchTaken:1};
 const vis=RC.filter(rcVisible);const html=roomPopHTML('wk:bench')+roomPopHTML('wk:r:rake')+TR.tower();
 const withAlt=vis.filter(r=>rcAltCosts(r).length);
 check(withAlt.length>=2,'є рецепти з альтернативами: '+withAlt.map(r=>r.id).join(','));
 for(const r of withAlt)for(const v of rcAltCosts(r))check(html.includes('data-i="'+r.id+':'+v.kind+'"'),r.id+':'+v.kind+' видно у верстаку (vis '+vis.length+')');
 // Запасний перелік: рецепти після 15-го. Додаємо 15 простих креслень попереду, щоб рецепти з альтернативами опинилися в ньому.
 const extra=Array.from({length:15},(_,i)=>({id:'test'+i,out:'oar',c:{wood:1},multi:1}));RC.unshift(...extra);for(const r of extra)s.rcSeen[r.id]=1;
 try{const all=RC.filter(rcVisible),tail=all.slice(15).filter(r=>rcAltCosts(r).length),benchHTML=roomPopHTML('wk:bench');
   check(all.length>15&&tail.length>=2,'запасний перелік містить рецепти з альтернативами: '+tail.map(r=>r.id).join(','));
   for(const r of tail)for(const v of rcAltCosts(r))check(benchHTML.includes('data-i="'+r.id+':'+v.kind+'"'),r.id+':'+v.kind+' у запасному переліку');}
 finally{RC.splice(0,15)}}
console.log('fails',fails)
})()`);
