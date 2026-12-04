/* P4.7.9. Спрайти над морем і мокрим камінням, той самий береговий шар FX. */
function seaSilhouetteArt(){
  const b=pbuf(22,8);
  ppoly(b,[[0,5],[5,3],[10,2],[17,3],[21,5],[20,7],[7,7]],'2');
  pline(b,1,6,8,7,'4');pline(b,16,7,21,5,'4');
  // На тлі темної спини не видно ані голови, ані виду тварини.
  ppoly(b,[[4,5],[8,2],[12,0],[17,1],[20,4],[15,5],[9,6]],'0');
  pline(b,8,3,13,1,'1');
  return b;
}
function shoreHermitArt(hidden){
  const b=pbuf(18,11);
  ppoly(b,[[0,9],[3,7],[7,8],[9,11],[1,11]],'D');
  ppoly(b,[[12,10],[15,7],[18,8],[18,11],[13,11]],'F');
  ppoly(b,[[4,7],[5,4],[8,3],[10,1],[14,2],[16,5],[14,8],[8,9]],'l');
  pline(b,6,5,10,4,'O');pline(b,8,7,13,5,'a');pline(b,12,3,15,4,'Y');
  if(!hidden){
    pline(b,13,7,16,7,'v');pline(b,16,6,17,4,'i');pline(b,16,7,17,6,'i');
    pset(b,17,6,'0');pline(b,9,8,8,10,'c');pline(b,13,8,12,10,'c');pline(b,15,8,16,9,'c');
  }
  return b;
}
function shoreTrailsArt(){
  const b=pbuf(18,11);
  ppoly(b,[[12,11],[14,7],[17,7],[18,9],[18,11]],'F');
  for(const [x,y] of [[2,1],[6,5],[11,4],[13,8]]){
    pline(b,x,y,x+3,y+1,'D');pline(b,x+1,y+1,x+4,y+3,'D');pset(b,x+1,y+2,'L');
  }
  return b;
}
const ATMOS_SPRITES={
  silhouette:seaSilhouetteArt,hermit:shoreHermitArt,trails:shoreTrailsArt
};
const WAVE_STREAKS=[[42,38,10],[101,31,11],[42,47,11],[99,43,12]];
function glowWaveArt(){
  const b=pbuf(SW,SH);
  for(const[x,y,len] of WAVE_STREAKS)for(let i=0;i<len;i++)if(i%5!==3){
    const yy=y+(i>len/2?1:0);
    pset(b,x+i,yy,i%4?'T':'U');if(i%4===0)pset(b,x+i,yy+1,'S');
  }
  return b;
}
function fxWaveAfterglow(){
  // Сліди сидять на воді й гаснуть по одному, незалежно від звичайних відблисків.
  for(const [idx,[x,y,len]] of WAVE_STREAKS.entries()){
    const phase=(FX.t*.42+idx*.39)%1,a=Math.sin(phase*Math.PI)*.8;
    for(let i=0;i<len;i++)if((i+idx)%5!==3){
      const yy=y+Math.floor(phase*5)+Number(i>len/2);
      fxB(x+i,yy,fxCol(i%4?'T':'U',a));
      if(i%4===0)fxB(x+i,yy+1,fxCol('S',a*.7));
    }
  }
}
function atmosphereShoreHS(W,H){
  const active=atmosphereVisible();
  if(!active)return '';
  const {id,retreat,observed,serial}=active;
  if(id==='waves'){
    const url=pxURL('atmos:waves:still',()=>HI(glowWaveArt)());
    return `<img class="atmos-wave-still" data-sk="atmos:waves" data-sig="${serial}" src="${url}" alt="">`;
  }
  const draw=ATMOS_SPRITES[id];
  if(!draw)return '';
  // Край води між старими точками. Коли в калюжі є бойові краби,
  // спостереження лишається доступним біля сусіднього плаского каміння.
  const [x,y]=id==='silhouette'?[40,25]:shfVisible()==='poolcrab'?[82,105]:[124,91];
  const hidden=!!retreat;
  const spec=obURL('atmos:'+id+':'+Number(hidden),()=>HI(draw)(hidden));
  return ob('atmos:'+id,observed?'':'atmosObserve',atmosphereActionId(active),spec,x,y,W,H,
    SHORE_ATMOS[id].label,'',{cls:'atmos-sprite '+id+(hidden?' retreat':'')});
}
