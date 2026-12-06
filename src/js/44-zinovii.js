/* Присутність Зиновія визначають чинні стани маяка. Кадри існують лише в сцені. */
const ZINOVII_CARD='cl:zinovii', ZIN_W=30, ZIN_H=36;
const zinoviiPresent=()=>!!(s.f.zinovii||s.mst.zinovii);
const zinoviiCardContext=()=>zinoviiPresent()&&(s.tab==='home'&&s.f.looked&&!s.at||atFishKitchen());
const zinoviiInteractionHere=()=>s.tab==='home'||popB===ZINOVII_CARD&&zinoviiPresent()&&atFishKitchen();

// Теми виводяться тільки за чинними передумовами, не зберігають нових лічильників.
function zinoviiConversationTopics(){
  const topics=[{id:'martin',label:'Про «Мартин»',text:'Ми йшли на маяк, а вогню не було видно. Ту ніч не забудеш.'}];
  if(s.bdSeen?.smoke||s.b.smoke)topics.push({id:'smoke',label:'Про коптильню',text:'Рибу треба берегти. Добре підібрані тріски, тихий дим — і припаси не переведуться так швидко.'});
  if(s.tabs.kitchen)topics.push({id:'kitchen',label:'Про казан',text:'Казан не любить поспіху. Підкидай тріски, коли вогонь стихає. За рівним кипінням легше встежити.'});
  return [...topics,...zhTopics(),...smallZinTopics(),...atmosphereTopics('zinovii')];
}
function zinoviiConversationMenu(){
  return {k:'story',zinoviiConversation:'menu',title:'Розмова із Зиновієм',img:{t:'face',id:'zinovii'},
    body:`<p>${P('Зиновій')} відкладає свою справу. ${Q(zhGreeting())}</p>`,
    btns:[...zinoviiConversationTopics().map(t=>[t.label,'zinoviiAsk',t.id]),['Закінчити розмову','dlgok']]};
}
function zinoviiTalk(){
  if(!zinoviiCardContext()||!localCanAct()||s.dlg.length)return;
  dlg(zinoviiConversationMenu());save();
}
function zinoviiAsk(id){
  const d=s.dlg[0];
  if(!zinoviiCardContext()||s.cb||s.raid||MG||s.bellHold||!d?.zinoviiConversation)return;
  if(!d.btns?.some(b=>b[1]==='zinoviiAsk'&&b[2]===id))return;
  if(id==='back'&&d.zinoviiConversation!=='menu')s.dlg[0]=zinoviiConversationMenu();
  else{
    if(d.zinoviiConversation!=='menu')return;
    const topic=zinoviiConversationTopics().find(t=>t.id===id);if(!topic)return;
    topic.heard?.();
    s.dlg[0]={k:'story',zinoviiConversation:topic.id,title:topic.label,img:{t:'face',id:'zinovii'},
      body:`<p>${Q(topic.text)}</p>`,
      btns:[['Ще запитання','zinoviiAsk','back'],['Закінчити розмову','dlgok']]};
  }
  dirty=1;save();
}
const zinoviiTopicGroup=(title,html)=>html?`<div class="zinovii-topic"><h3>${title}</h3><div class="act zinovii-topics">${html}</div></div>`:'';
function zinoviiFindButtons(){
  return (martinLadleReady()?btn(MARTIN_LADLE_LABEL,'martinLadle','card'):'')+
    (martinLogReady()?btn(martinLogLabel(),'martinLog','card'):'')+martinObjectButtons()+zhFindButtons();
}
function zinoviiCardBody(){
  const {role}=MST.zinovii;
  const description=s.bdSeen?.smoke||s.b.smoke?MST.zinovii.d:'З «Мартина». Тепер живе біля маяка.';
  const knowledge=(winchTopicReady()?btn('Показати механізм Зиновію','winchTalk'):'')+navTalkButton()+earlySoupButton()+brothLessonButton()+fishRecipeButtons()+quietLessonControls();
  const topics=zinoviiTopicGroup('Розмова',btn('Поговорити','zinoviiTalk')+zhTalkButtons()+(s.h.rethinkSigns&&s.nv.grow?btn('Переглянути розвиток','rethink','preview'):''))+
    zinoviiTopicGroup('Знання',knowledge)+zinoviiTopicGroup('Знахідки',zinoviiFindButtons())+
    zinoviiTopicGroup('Допомога',holdOilHTML()+kitchenSetupControls()+
      (canUseKitchenOrders()?btn('Замовлення на кухні','kitchenOrderView'):''));
  return `<div class="pcard zinovii-profile">${pimg(faceURL('zinovii'),48,48,'','')}<div><span class="role">${role}</span><span class="m">${description}</span></div></div>`+
    topics;
}

function zinoviiPopHTML(){
  return `<div class="bpop zinovii-pop" role="dialog" aria-label="Зиновій"><div class="bph"><b>Зиновій</b><button type="button" class="bpx" data-a="bpop" data-i="" aria-label="Закрити картку Зиновія">✕</button></div>${zinoviiCardBody()}</div>`;
}

function focusZinoviiCard(open){
  if(!zinoviiCardContext()||!localCanAct())return;
  document.querySelector(open?'#popl .zinovii-pop .bpx':'#stage [data-sk="cl:zinovii"]')?.focus({preventScroll:true});
}

// Кадри Зиновія — єдиний дизайн із портретом (03b-npc-art.js).
function drawZinovii(pose,frame){return npcSpriteZinovii(pose,frame)}
const zinoviiFrame=HI(drawZinovii);
const zinoviiStrip=HI(pose=>{
  const b=pbuf(ZIN_W*4,ZIN_H);
  for(let n=0;n<4;n++)blitTo(b,drawZinovii(pose,n),n*ZIN_W,0);
  return b;
});
const ZINOVII_ACTIVITY={
  rest:'Зиновій гріє руки об кухоль.',
  smoke:'Зиновій перебирає тріски для коптильні.',
  kitchen:'Зиновій витирає руки полотном біля столу.',
  order:'Зиновій помішує страву в малому казані.'
};
function zinoviiHS(pose,x,y,W,H){
  const spec=obURL('zinovii:'+pose,()=>zinoviiFrame(pose,0));
  const strip=pxURL('zinovii-frames:'+pose,()=>zinoviiStrip(pose));
  return ob(ZINOVII_CARD,'bpop',ZINOVII_CARD,spec,x,y,W,H,'Зиновій',
    `<b>Зиновій</b><br>${ZINOVII_ACTIVITY[pose]}`,{
      dialog:popB===ZINOVII_CARD,cls:'zinovii-resident'+(popB===ZINOVII_CARD?' sel':''),
      inner:innerAt(0,0,ZIN_W,ZIN_H,ZIN_W,ZIN_H,'zinovii-frames '+pose,`background-image:url(${strip})`)
    });
}
function zinoviiYardHS(buildings,W,H){
  if(!zinoviiPresent())return '';
  const pose=s.b.smoke&&s.on.smoke!==false&&!s.dmgB?.smoke?'smoke':'rest';
  // Перед коптильнею лишається менше місця, коли поряд виростають інші цехи.
  const workspot=pose==='smoke'&&[[224,158],[207,158]].find(([x,y])=>!buildings.some(([bx,by,bw,bh])=>
    x<bx+bw+2*OP&&x+ZIN_W+2*OP>bx&&y<by+bh+2*OP&&y+ZIN_H+2*OP>by));
  const [x,y]=workspot||[97,151];
  return zinoviiHS(pose,x,y,W,H);
}

function rethinkPlan(){
  const h=s.h,bg=BGS[h.bg];
  if(!bg)return null;
  const a={},k={};
  let pts=0,sp=0,fp=0;
  for(const key of Object.keys(h.a)){
    a[key]=2+(bg.a[key]||0);
    for(let target=a[key]+1;target<=h.a[key];target++)pts+=attrPrice(target);
  }
  for(const key of Object.keys(h.k)){
    k[key]=bg.k[key]||0;
    sp+=h.k[key]-k[key];
  }
  for(const f of FT)if(h.ft[f.id])fp+=featPrice(f.id);
  return {a,k,pts,sp,fp};
}
function rethink(mode){
  if(!zinoviiCardContext()||s.cb||s.raid||MG||!s.nv.grow||!(s.h.rethinkSigns>0))return;
  const plan=rethinkPlan();
  if(!plan||!(plan.pts+plan.sp+plan.fp))return;
  if(mode==='preview'&&!s.dlg.length){
    dlg({k:'story',rethink:true,title:'Перерозподіл у Зиновія',
      body:`<p>За один Знак переосмислення ти повернеш очки характеристик (${plan.pts}), умінь (${plan.sp}) і талантів (${plan.fp}). Здібності походження залишаться з тобою.</p>`,
      btns:[['Підтвердити','rethink','confirm'],['Скасувати','dlgok']]});
  }else if(mode==='confirm'&&s.dlg[0]?.rethink){
    const h=s.h;
    h.retrainedCon=(h.retrainedCon||0)+h.a.con-plan.a.con;
    h.a=plan.a;h.k=plan.k;h.ft={};
    h.pts+=plan.pts;h.sp+=plan.sp;h.fp+=plan.fp;
    h.hp=Math.min(h.hp,maxHP());h.rethinkSigns--;s.dlg.shift();
    save();dirty=1;
  }
}
