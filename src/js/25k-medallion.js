/* P4.7.7: запасний шлях, стан поверхонь і висновки про оглянуті знаки. */
const MED_CASTS=30,MED_FULL=15;
const MED_SIDES=['face','back'];
const MED_TXT={
  face:'На лицьовому боці вибито ромб, перетятий віссю, з двосхилим контуром і точкою всередині. Уздовж краю йдуть тонкі поділки.',
  back:'На звороті — кільце з тонкими поділками й незвичайні пази. Для чого вони, поки незрозуміло.',
  study:'Знак на медальйоні повторює знак із латунної таблички в кабінеті.',
  grotto:'Знак на медальйоні повторює один зі знаків на плиті в гроті.',
  all:'Один знак повторюється на трьох речах: медальйоні, табличці з кабінету й плиті гроту.'
};
const medSideSeen=id=>!!(s.odd.medallion&&s.medallion?.[id+'Seen']);
const MED_SIDE_NAME={face:'Лицьовий бік',back:'Зворот'};
const medCleaned=()=>MED_SIDES.every(id=>s.medallion[id]===MED_FULL);
function medArchiveText(){
  if(medCleaned())return MED_SIDES.every(medSideSeen)?'Обидва боки очищено й оглянуто.':'Обидва боки очищено. Деталі ще можна роздивитися біля верстака.';
  if(MED_SIDES.some(id=>s.medallion[id]))return 'Частину патини вже знято.';
  return OD.medallion.d;
}
function medArchiveImage(){
  const seen=MED_SIDES.find(medSideSeen);
  return seen?pimg(medSurfaceURL(seen,MED_FULL),72,72,'',MED_SIDE_NAME[seen]):pimg(icoURL(artIcon('medallion')),72,72,'','');
}
function medArchiveSides(){
  return MED_SIDES.filter(medSideSeen).map((id,index)=>`<div class="med-known" data-med-known="${id}">
    ${index?pimg(medSurfaceURL(id,MED_FULL),56,56,'',MED_SIDE_NAME[id]):''}<div><b>${MED_SIDE_NAME[id]}</b><p>${MED_TXT[id]}</p></div></div>`).join('');
}
const medStudyMatch=()=>medSideSeen('face')&&!!s.localProgress.kstudy?.plate;
const medGrotMatch=()=>medSideSeen('face')&&grotInscSeen();
const medGlintVisible=()=>s.medallionCasts>=MED_CASTS&&!s.odd.medallion&&s.bite?.odd!=='medallion'&&atShore()&&tideLow();
function medCountCast(place){
  if(!atShore()||!['shore','deep'].includes(place)||s.odd.medallion||s.medallionCasts>=MED_CASTS)return;
  s.medallionCasts++;
  dirty=1;
}
function medGlintLook(){
  if(!medGlintVisible()||!localCanAct()||s.dlg.length)return;
  odd('medallion','Дві хвилі розходяться, і між камінням на мить блискає мідь.');
  save();
}
function medSanitize(){
  const m=s.medallion;
  s.medallionCasts=Number.isFinite(s.medallionCasts)?clamp(Math.trunc(s.medallionCasts),0,MED_CASTS):0;
  s.medallion={side:m?.side==='back'?'back':'face'};
  for(const id of MED_SIDES){
    const bits=s.odd.medallion&&Number.isInteger(m?.[id])?clamp(m[id],0,MED_FULL):0;
    s.medallion[id]=bits;
    s.medallion[id+'Seen']=bits===MED_FULL&&m?.[id+'Seen']===1?1:0;
  }
}
const medBenchReady=()=>!!(s.odd.medallion&&s.floors.work&&atWorkshop()&&!localCurrent());
const medAtBench=()=>medBenchReady()&&popB==='wk:medallion'&&localCanAct()&&!s.dlg.length;
function medAction(action){
  if(action==='medBench'){
    if(!medBenchReady()||!localCanAct()||s.dlg.length)return;
    popB='wk:medallion';dirty=1;return;
  }
  if(!medAtBench())return;
  const m=s.medallion,id=m.side;
  if(action==='medFlip')m.side=id==='face'?'back':'face';
  if(action==='medClean'){
    const slot=[0,1,2,3].find(i=>!(m[id]&(1<<i)));
    if(slot!==undefined)medClean(id,slot);
  }
  if(action==='medInspect'&&m[id]===MED_FULL&&!medSideSeen(id)){
    m[id+'Seen']=1;
    say(MED_TXT[id],'world');
    chronRec({k:'note',n:id==='face'?'Лице медальйона':'Зворот медальйона',
      d:MED_TXT[id],img:null,mj:1,ref:'medallion:'+id});
    medCompare();
  }
  dirty=1;save();
}
function medClean(id,slot){
  if(!medAtBench()||s.medallion.side!==id||!Number.isInteger(slot)||slot<0||slot>3)return false;
  const m=s.medallion,bit=1<<slot;
  if(m[id]&bit)return false;
  m[id]|=bit;save();
  return true;
}
function medCompare(){
  const study=medStudyMatch(),grotto=medGrotMatch();
  if(study&&grotto){
    chronRec(medRec('all'));return;
  }
  if(study)chronRec(medRec('study'));
  if(grotto)chronRec(medRec('grotto'));
}
const medRec=id=>({k:'note',n:'Мідний медальйон',d:MED_TXT[id],img:null,mj:1,
  ref:id==='all'?'note:medallion':'medallion:'+id});
NOTE_TOPICS.push({id:'medallion',n:OD.medallion.n});
const medClue=(known,text,ref)=>({topic:'medallion',kind:'fact',known,text,ref});
CLUE['medallion.find']=medClue(()=>!!s.odd.medallion,()=>OD.medallion.d,'odd:medallion');
for(const id of MED_SIDES)CLUE['medallion.'+id]=medClue(()=>medSideSeen(id),()=>MED_TXT[id],'odd:medallion');
CLUE['medallion.study']=medClue(medStudyMatch,()=>MED_TXT.study,'zone:kstudy');
CLUE['medallion.grotto']=medClue(medGrotMatch,()=>MED_TXT.grotto,'grot:insc');
CLUE['medallion.all']=medClue(()=>medStudyMatch()&&medGrotMatch(),()=>MED_TXT.all,'odd:medallion');

ART_ACTS.push({
  id:'medallionBench',ready:(id,ctx)=>id==='medallion'&&ctx==='bench',
  html:()=>btn('Перевернути','medFlip')+
    btn('Очистити наступну ділянку','medClean','',{ok:()=>s.medallion[s.medallion.side]!==MED_FULL})+
    btn('Оглянути очищену сторону','medInspect','',{ok:()=>s.medallion[s.medallion.side]===MED_FULL&&!medSideSeen(s.medallion.side)}),
  hint:(id,ctx)=>id==='medallion'&&['shelf','journal'].includes(ctx)&&!medCleaned()?
    'Патину можна зняти біля верстака в майстерні.':''
});

for(const id of MED_SIDES)Object.assign(CLUE['medallion.'+id],{
  img:()=>medSurfaceURL(id,MED_FULL),iw:64,ih:64
});
CLUE['legacy.medallion']={topic:'legacy',kind:'fact',known:medStudyMatch,text:()=>MED_TXT.study,ref:'odd:medallion'};
CLUE['grotto.medallion']={topic:'grotto',kind:'fact',known:medGrotMatch,text:()=>MED_TXT.grotto,ref:'odd:medallion'};
CHRON_REF.medallion={
  valid:id=>MED_SIDES.includes(id)?medSideSeen(id):id==='study'?medStudyMatch():id==='grotto'&&medGrotMatch(),
  topic:()=>'medallion'
};
