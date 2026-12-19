/* ============ v14: CHRONICLE ============ */
const DAYS=120;
const MON=['листопада','грудня','січня','лютого','березня','квітня','травня','червня','липня','серпня','вересня','жовтня'],MDAYS=[30,31,31,28,31,30,31,30,31,31,30,31];
const dayOf=t=>1+Math.floor((t||0)/DAYS);
function dateOf(t){let d=dayOf(t)-1,y=1,m=0;while(d>=MDAYS[m]){d-=MDAYS[m];m++;if(m===12){m=0;y++}}return{d:d+1,m,y}}
const dateShort=t=>{const q=dateOf(t);return`${q.d} ${MON[q.m]}`};
const dateTxt=t=>{const q=dateOf(t);return`${q.d} ${MON[q.m]} ${q.y}-го року по Згасанні`};
const ERA=[{n:'Доба Попелу',d:'Згаслий маяк, жарина в долонях і берег, що ледь пам’ятає людей.'},
  {n:'Доба Шхер',d:'З оглядової видно обрій: острови, селища й чужі вогні в тумані.',ch:'c2'},
  {n:'Доба Світла',d:'Великий вогонь знову горить, і Мла відступає від берега.',ch:'c7'},
  {n:'Доба Вітрил',d:'Корабель біля причалу, нові люди й дорога туди, звідки приходить Мла.',ch:'c8'},
  {n:'Нова доба',d:'Мла замовкла. Що буде далі, вирішать ті, хто береже вогонь.',ch:'c10'}];
const MK={start:'початок',beat:'подія',chap:'розділ',boss:'звитяга',people:'люди',disc:'відкриття',fac:'громади',lvl:'зростання',raid:'оборона',era:'доба',find:'знахідка',set:'набір',note:'дослідження'};
/* P4.7.3: один літопис s.mom. Значущі відкриття мають стабільний ref (odd:<id>, set:<id>, loc:<id>, zone:<id>, note:<тема>,
   boss:<ворог>) — один запис на ref, повтор нічого не додає (повторна перемога над ватажком — звичайний запис без ref).
   Збереження: записи з дійсним ref і віхи (початок, доби, розділи) не витісняються; решта — кільцевий буфер MOM_FREE.
   Фільтри — групи чинних видів MK; група без жодного запису не показується. */
const MOM_FREE=400,MOM_KEEP=new Set(['start','era','chap']);
const momProt=m=>!!m&&(!!m.ref||MOM_KEEP.has(m.k));
function momTrim(){
  let over=s.mom.filter(m=>!momProt(m)).length-MOM_FREE;
  for(let i=0;i<s.mom.length&&over>0;)if(!momProt(s.mom[i])){s.mom.splice(i,1);over--}else i++;
}
const CHRON_F=[{id:'all',n:'Усі'},{id:'ev',n:'Події',k:['start','beat','chap','boss','people','raid']},{id:'disc',n:'Відкриття',k:['disc','find','set']},
  {id:'res',n:'Дослідження',k:['note']},{id:'dev',n:'Розвиток',k:['lvl','fac']}];
let chronF='all';
function mom(k,n,d,img,mj,cid,ref){s.mom=Array.isArray(s.mom)?s.mom:[];if(ref&&s.mom.some(m=>m.ref===ref))return;const m={t:Math.round(s.play||0),k,n,d:d||'',img:img||null,mj:mj?1:0,e:Math.max(0,(s.eraT||[0]).length-1)};if(cid)m.cid=cid;if(ref)m.ref=ref;s.mom.push(m);momTrim();dirty=1}
const CHRON_TACTICS={
  cargo:{n:'Вантаж під контролем',d:'Коли стропи затріщали, ти вчасно збив вантаж і звільнив прохід. Уламки нікого не зачепили.'},
  plank:{n:'Удар по нестійкому настилу',d:'Ти розхитав дошки потужним ударом. Настил проламався під ворогом.'},
};
function chronTactic(id){
  if(!own(CHRON_TACTICS,id))return;
  const {n,d}=CHRON_TACTICS[id];
  mom('beat',n,d,null,0,null,'tac:'+id);
}
// Значущі факти: знахідка (усі OD унікальні), завершений набір, приховане місце, підтверджений висновок. Текст документа
// не розкривається. Тексти — чинні (опис речі, OSET, LOC, факт нотаток), нових немає.
const chronFindRec=id=>({k:'find',n:OD[id].n,d:OD[id].doc?'Документ лежить в архіві хранителя.':OD[id].d,img:{t:'icon',id:ODI[id]},ref:'odd:'+id});
const chronSetRec=st=>({k:'set',n:OSET[st].n,d:'Набір зібрано: '+OSET[st].gt+'.',img:null,mj:1,ref:'set:'+st});
const chronLocRec=id=>({k:'disc',n:LOC[id].n,d:LOC[id].d,img:{t:'scene',id:id==='bay'?'bayHigh':id},ref:'loc:'+id});
const NAV_ZONE_REC={k:'disc',n:'Штурманський відсік',d:'За засувкою з трьома кільцями відкрився вузький відсік штурмана.',img:null,ref:'zone:navigator'};
// Висновок дослідження — лише встановлений факт теми (CLUE kind fact) з його чинним текстом.
const CHRON_NOTES={stones:'stones.cache',grotto:'grotto.match'};
const chronNoteRec=t=>({k:'note',n:NOTE_TOPICS.find(x=>x.id===t).n,d:CLUE[CHRON_NOTES[t]].text(),img:null,mj:1,ref:'note:'+t});
function chronRec(r){mom(r.k,r.n,r.d,r.img,r.mj,null,r.ref)}
function chronFind(id){if(oddKnown(id))chronRec(chronFindRec(id))}
function chronNote(t){if(CHRON_NOTES[t]&&CLUE[CHRON_NOTES[t]].known())chronRec(chronNoteRec(t))}
/* Санітизація й міграція (при кожному завантаженні, ідемпотентно; true — щось змінено, сейв треба записати):
   1. Відкидає непридатні записи (не об'єкт, без виду чи назви); виправляє поля, не чіпаючи наявних дат (зіпсована дата —
      «невідома»).
   2. ref: невідомий чи вже недійсний знімається (запис лишається, але без захисту); дублікати одного ref зливаються —
      лишається найраніший датований запис.
   3. Старим записам місць і звитяг додає ref за однозначною назвою.
   4. Давній f.martinSet нормалізує в oset.martin без виплати.
   5. Відомим фактам без запису (знахідки, набори, усі відкриті місця, відсік, висновки) додає запис «відновлено з пам'яті»:
      nd — дата невідома; s.play, eraT, досвід, нагороди не змінюються, нових подій і діалогів немає. */
function chronMigrate(){
  let ch=false;
  if(!Array.isArray(s.mom)){s.mom=[];ch=true}
  const ok=m=>m&&typeof m==='object'&&!Array.isArray(m)&&typeof m.k==='string'&&typeof m.n==='string';
  const L0=s.mom.length;s.mom=s.mom.filter(ok);if(s.mom.length!==L0)ch=true;
  // Попередня версія приймала відкриту після поразки вкладку «Герой» за перемогу над крабом.
  if(!s.f.crab1){
    if(s.bts?.crab){delete s.bts.crab;ch=true}
    const n=s.mom.length;
    s.mom=s.mom.filter(m=>m.k!=='beat'||m.cid!=='c2'||!['Зустріч у прибої','Перша кров'].includes(m.n));
    if(s.mom.length!==n)ch=true;
  }
  for(const m of s.mom){
    if(!Number.isFinite(m.t)){m.t=0;m.nd=1;ch=true}
    if(!Number.isInteger(m.e)||m.e<0||m.e>=ERA.length){m.e=Number.isInteger(m.e)&&m.e>0?ERA.length-1:0;ch=true}
    if(typeof m.d!=='string'){m.d='';ch=true}
    if('ref' in m&&!refValid(m.ref)){delete m.ref;ch=true}
  }
  const best={};
  for(const m of s.mom)if(m.ref){const b=best[m.ref];if(!b||(b.nd&&!m.nd)||(!b.nd===!m.nd&&m.t<b.t))best[m.ref]=m}
  const L1=s.mom.length;s.mom=s.mom.filter(m=>!m.ref||best[m.ref]===m);if(s.mom.length!==L1)ch=true;
  const has=new Set(s.mom.map(m=>m.ref).filter(Boolean));
  // Map, а не звичайні об'єкти: назва запису з сейву може бути «__proto__» чи «constructor».
  const byName=new Map();for(const id of Object.keys(LOC)){const n=LOC[id].n;byName.set(n,[...(byName.get(n)||[]),id])}
  const bossBy=new Map();for(const t of Object.keys(EN))if(EN[t].boss)bossBy.set(`Переможено: ${EN[t].n}`,t);
  for(const m of s.mom)if(!m.ref){
    let r='';
    if(m.k==='disc'){const L=(byName.get(m.n)||[]).filter(id=>own(s.disc,id)&&s.disc[id]);if(L.length===1)r='loc:'+L[0]}
    else if(m.k==='boss'&&bossBy.has(m.n))r='boss:'+bossBy.get(m.n);
    if(r&&!has.has(r)){m.ref=r;has.add(r);ch=true}
  }
  if(s.f.martinSet&&!(s.oset||{}).martin){s.oset={...(s.oset||{}),martin:1};ch=true}
  const e=Math.max(0,(s.eraT||[0]).length-1),t=Math.round(s.play||0);
  const add=r=>{if(has.has(r.ref))return;s.mom.push({t,k:r.k,n:r.n,d:r.d,img:r.img||null,mj:r.mj?1:0,e,ref:r.ref,nd:1});has.add(r.ref);ch=true};
  for(const id of Object.keys(s.disc||{}))if(own(LOC,id)&&s.disc[id])add(chronLocRec(id));
  for(const id of Object.keys(s.odd||{}))if(oddKnown(id))add(chronFindRec(id));
  for(const st of Object.keys(OSET))if(setDone(st))add(chronSetRec(st));
  if(s.localProgress?.hold?.navOpen)add(NAV_ZONE_REC);
  for(const r of grotChronRecs())add(r);
  for(const tp of Object.keys(CHRON_NOTES))if(CLUE[CHRON_NOTES[tp]].known())add(chronNoteRec(tp));
  if(ch)momTrim();
  return ch;
}
function eraCheck(){s.eraT=s.eraT||[0];while(s.eraT.length<ERA.length&&s.chs.includes(ERA[s.eraT.length].ch)){const E=s.eraT.length;s.eraT.push(Math.round(s.play||0));mom('era',ERA[E].n,ERA[E].d,null,1);
  dlg({k:'story',title:`Настає ${ERA[E].n.charAt(0).toLowerCase()+ERA[E].n.slice(1)}`,body:`<p>${ERA[E].d}</p><p class="stamp">✎ ${dateTxt(s.play)}</p>`})}}
const yardSt=()=>({looked:s.f.looked,hearth:s.b.hearth,won:s.f.won,floors:Object.assign({},s.floors),b:Object.assign({},s.b),wood:s.r.wood,boat:s.f.boat,schooner:s.f.schooner,pop:s.pop||0});
function hsh(x){let h=0;for(let i=0;i<x.length;i++)h=(h*31+x.charCodeAt(i))|0;return(h>>>0).toString(36)}
function momImg(i){if(!i)return'';
  if(i.t==='scene')return pimg(sceneURL(i.id),192,80,'','');
  if(i.t==='yard'){const st=Object.assign({lk:1},i.st||yardSt()),k=hsh(JSON.stringify(st));return pimg(pxURL('cy3:'+k,()=>yardFull3(st)),192,107,'','')}
  const u=i.t==='face'?faceURL(i.id):i.t==='icon'?icoURL(i.id):i.t==='wico'?wIco(i.id):i.t==='spr'?sprURL(i.id):i.t==='hero'?heroURL(s.eq):'';return u?pimg(u,48,48,'chr-f',''):''}
function chronBackfill(){const M=[{t:0,k:'start',n:'Пробудження',d:'Ти прокидаєшся в темряві з єдиною жариною в долонях.',img:null,mj:1,e:0}],T=[],eraT=[0];let e=0;
  CH.forEach((ch,ix)=>{for(const b of ch.beats)if(s.bts&&s.bts[b[0]])T.push({k:'beat',n:b[1],d:b[3],img:null,mj:0,cid:ch.id});if(s.chs.includes(ch.id))T.push({k:'chap',n:`Розділ ${ROM(ix+1)} · ${ch.n}`,d:ch.d,img:ch.img&&ch.img.t==='yard'?{t:'yard',st:null}:ch.img,mj:1,cid:ch.id})});
  const P=s.play=Math.max(s.play||0,900,T.length*240);
  T.forEach((m,i)=>{m.t=Math.round((i+1)/(T.length+1)*P);m.ap=1;m.e=e;M.push(m);if(m.k==='chap'){const done=new Set(T.slice(0,i+1).filter(x=>x.k==='chap').map(x=>x.cid));while(eraT.length<ERA.length&&done.has(ERA[eraT.length].ch)){const E=eraT.length;eraT.push(m.t);e=E;M.push({t:m.t,k:'era',n:ERA[E].n,d:ERA[E].d,img:null,mj:1,e:E,ap:1})}}});
  s.mom=M;s.eraT=eraT}
function chronPass(m){const f=CHRON_F.find(f=>f.id===chronF);return !f||!f.k||f.k.includes(m.k)}
function rChron(){const M=s.mom||[],E=s.eraT||[0],now=s.play||0,ei=E.length-1;
  let h=`<section class="chr"><div class="chr-h"><div><h2>Літопис маяка${ih(`Стрічка гортається вбік, коліщатком або пальцем. Наведи на картку, щоб прочитати запис повністю.${M.some(m=>m.ap)?' Дати зі знаком ≈ відновлено з пам’яті, тож вони приблизні.':''}`)}</h2><span class="hand">Сьогодні ${dateTxt(now)}</span></div><div class="chips"><span class="chip">день <b>${dayOf(now)}</b></span><span class="chip">${ERA[ei].n}</span><span class="chip">подій <b>${M.filter(m=>m.k!=='era').length}</b></span></div></div>`;
  h+=`<p class="hand">Записано рукою хранителя.</p>`;
  const fs=CHRON_F.filter(f=>f.id==='all'||M.some(m=>f.k.includes(m.k)));if(!fs.some(f=>f.id===chronF))chronF='all';
  if(fs.length>2)h+=`<div class="bm chr-f" role="group" aria-label="Фільтр літопису">${fs.map(f=>`<button type="button" data-a="chronF" data-i="${f.id}" aria-pressed="${chronF===f.id}" class="${chronF===f.id?'on':''}">${f.n}</button>`).join('')}</div>`;
  h+=`<div class="chr-tl" tabindex="0" aria-label="Стрічка часу">`;
  for(let e=0;e<=ei;e++){const ms=M.filter(m=>(m.e||0)===e&&m.k!=='era'&&chronPass(m));
    const card=m=>`<div class="chr-c k-${m.k}${m.mj?' mj':''}" ${TA(`<b>${m.n}</b><br>${m.nd?'Відновлено з пам’яті, дата невідома':(m.ap?'приблизно ':'')+dateTxt(m.t)}<br>${m.d}`)}><span class="chr-d">${m.nd?'дата невідома':`${m.ap?'≈ ':''}день ${dayOf(m.t)}`}</span>${m.img?`<div class="chr-i">${momImg(m.img)}</div>`:''}<span class="chr-k">${MK[m.k]||''}</span><b>${m.n}</b>${m.d?`<p>${m.d}</p>`:''}${m.ref&&refLinkable(m.ref)?btn('Переглянути','chronRef',m.ref,{cls:'chr-ln'}):''}</div>`;
    h+=`<div class="chr-era e${e}"><div class="chr-eh" ${TA(`<b>${ERA[e].n}</b><br>${ERA[e].d}`)}><span class="chr-en">доба ${ROM(e+1)}</span><b>${ERA[e].n}</b><span class="m">з ${dateShort(E[e]||0)}${e===ei?' й донині':` по ${dateShort(E[e+1])}`}</span></div><div class="chr-row">${ms.map(card).join('')}${e===ei?`<div class="chr-now">сьогодні<br>день ${dayOf(now)}</div>`:''}</div></div>`}
  h+=`</div></section>`;
  const st0=CH.map((c,ix)=>ix).filter(chStarted);
  h+=`<section class="chrp"><h2>Розділи</h2><ol class="chr-chs">${st0.map(ix=>{const c=CH[ix],m=M.find(x=>x.k==='chap'&&x.cid===c.id),dn=s.chs.includes(c.id);return`<li class="e${m?m.e||0:ei}"><span class="no">${ROM(ix+1)}</span><span><b>${chName(c)}</b>${c.side?' <span class="m">· побічний</span>':''}</span><span class="when">${dn?(m?`${m.ap?'≈ ':''}день ${dayOf(m.t)}, ${dateShort(m.t)}`:'завершено'):'триває'}</span></li>`}).join('')}</ol>${s.chs.length<CH.length?'<p class="m">Що буде далі, ще не записано.</p>':''}</section>`;
  return h}

