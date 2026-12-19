require('../harness')(`(()=>{
let fails=0;const A=(ok,m)=>{if(!ok){fails++;console.log('FAIL',m)}},J=JSON.stringify;
const fixed=(t,far='.')=>({map:['########',...Array(5).fill('E.'+t+far.repeat(3)),'########'],h:[1,3],
  positions:[[6,3]],meta:{entry:{x:0,y:3},slots:[[6,4]],seed:42}});
A(arenaScoutHint(fixed('...'))==='dry','суцільна суха смуга');
A(arenaScoutHint(fixed('~..'))==='wet','мокрий перехід');
A(arenaScoutHint(fixed('#..'))==='unclear','не обіцяє проходу крізь стіну');
const far=fixed('~..','#');far.positions=[[7,1],[7,2]];far.meta.slots=[];far.meta.seed=123;far.objects=[{n:'секрет'}];far.scenario={reward:6};
A(arenaScoutHint(far)===arenaScoutHint(fixed('~..')),'поза смугою геометрія, вороги, предмети й винагороди не впливають');
s=fresh();Object.assign(s.f,{crab1:1,looked:1,tideSeen:1});s.tabs.shore=1;s.tab='shore';s.dbgTide='low';s.dlg=[];s.eq.weapon='oar';
act('bpop','tz:pools');act('terrScout','pools:1');const o=terrS('pools');
A(!o.lay&&!terrCanScout('pools',1),'до першої перемоги немає розвідки');
o.w1=1;const before=J([s.h,s.inv,s.r,s.arenaHist]);act('terrScout','pools:2');
A(!o.lay&&!terrCanScout('pools',2),'ще закриту II не розвідуємо');
act('terrScout','pools:1');const L=J(o.lay[1]),hint=terrScoutHTML('pools',1);
A(hint.includes('terr-scout')&&!s.cb&&!o.lay[1].started&&J([s.h,s.inv,s.r,s.arenaHist])===before,'одна підказка без витрат, бою та історії входів');
act('terrLook','pools:1');act('terrScout','pools:1');act('terrScout','pools:1');
A(J(o.lay[1])===L&&terrScoutHTML('pools',1)===hint,'огляд і розвідка використовують ту саму арену');
o.w1=3;o.w2=2;act('terrScout','pools:3');A(!terrCanScout('pools',3)&&!o.lay[3],'III секрет не розвідується');
const snap=J(s),gi=localStorage.getItem;localStorage.getItem=()=>snap;load();localStorage.getItem=gi;s.dbgTide='low';s.tab='shore';s.dlg=[];
popB='';act('bpop','tz:pools');act('terrScout','pools:1');
A(J(terrS('pools').lay[1])===L&&terrScoutHTML('pools',1)===hint,'після reload ті самі seed і підказка');
act('terrGo','pools:1');A(s.cb&&J(s.cb.map)===J(JSON.parse(L).map)&&!terrScoutSel,'старт на збереженому полі закриває підказку');
console.log('fails',fails)})()`);
