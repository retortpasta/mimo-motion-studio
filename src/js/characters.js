function screenScale(){
 return Math.min(devicePixelRatio,cv.clientWidth<610?3:2,Math.max(1,2200/Math.max(1,cv.clientHeight,cv.clientWidth)))
}
function updateCast(){
 $('aoiPalette').hidden=!blue();
 castRow.hidden=!s.mint;headLabBtn.hidden=helloBtn.hidden=!blue();
 document.documentElement.classList.toggle('blue',!!blue());
 const near=reviewStart!==null?closeReview:touchTest||s.bust&&s.sheetModel!==false;
 const toggle=(b,on)=>{b.classList.toggle('on',!!on);b.setAttribute('aria-pressed',String(!!on))};
 toggle(aoiPick,blue());toggle(mintPick,!blue());toggle(bustPick,near);toggle(fullPick,!near);
 sheetButton.textContent='三面図';
 la.textContent=blue()?'パーツを見る':'レイヤー';
 modelControls.hidden=!!blue();modelControls.previousElementSibling.hidden=!!blue();
}
function setView(near){
 stopReview();leavePose();s.bust=near;s.sheetModel=true;tab(false);fit()
}
function pickCast(key){
 if(touchTest)closeTouch();
 if(s.sheetModel===false||split||neutralSheet){leavePose();fit()}
 const changed=s.avatar!==key;
 s.sheetModel=true;s.avatar=key;
 // Arm springs and shoulder placement depend on the character. Preserve
 // the playhead but rebuild its history with the selected rig.
 if(changed&&reviewStart!==null)rewindMotion();
 ui();
 if(paused&&reviewStart===null)pause()
}
function bindPose(){
 const prev={B,stance,arms:armStates.slice(),j:drawJoints,sk:skeletonView,v,face:s.face};
 const p=new Proxy({},{get:(o,key)=>0});stance=p;B={rig:p,tuck:0,flight:0,nod:0,bow:0,smile:false};
 skeletonView=false;s.face=0;v=0;
 for(let i=0;i<2;i++)armStates[i]={side:i?1:-1,upper:.13,bend:-.13,wrist:0,upperScale:1,foreScale:1,velocity:{},wavePalm:0,palmIndex:-1};
 try{paintHD(0,0,0)}
 finally{stance=prev.stance;B=prev.B;drawJoints=prev.j;skeletonView=prev.sk;v=prev.v;s.face=prev.face;armStates.splice(0,2,...prev.arms)}
}

let poseStill,priorStill,designStill,fitMode=0,latest=true;
async function openFit(){
 if(!blue())return sheetDialog.showModal();
 if(!artHD)return;
 if(!designStill){
  [designStill,priorStill]=await Promise.all(['turnArt','oldAoi'].map(id=>decode($(id).textContent)))
 }
 if(!poseStill){
  poseStill=document.createElement('canvas');poseStill.width=520;poseStill.height=1510;
  const main=c;c=poseStill.getContext('2d');
  try{c.translate(43,21);bindPose()}finally{c=main}
 }
 if(!aoiSheet.open)aoiSheet.showModal();
 sheetTab(0)
}
function sheetTab(n){
 fitMode=n;
 for(let [i,el] of Array.from(sheetTabs.children).entries()){
  el.classList.toggle('on',i===n);el.setAttribute('aria-pressed',String(i===n))
 }
 fitMixer.hidden=n!==2;
 fitNote.textContent=[
  '左から正面、側面、背面。高さを比べるための設定画です。',
  '左から前版、三面図の正面、修正版。頭の上の一房から靴底までを同じ高さにそろえています。',
  'スライダーで三面図とモデルを見比べられます。補助線は三面図のあご、肩、裾、指先、膝の高さです。'
 ][n];mixPick(latest)
}
function mixPick(now){
 latest=now;for(const [i,el] of Array.from(mixChoice.children).entries()){
  el.classList.toggle('on',!!i===now);el.setAttribute('aria-pressed',String(!!i===now))
 }
 drawFit()
}
const registration=[[174,'あご'],[211,'肩'],[464,'裾'],[588,'指先'],[694,'膝']];
function figure(g,which,center,yTop,span){
 g.save();g.imageSmoothingQuality='high';
 if(which===1){
  const z=span/1006;
  g.drawImage(designStill,196,0,344,1024,center-172*z,yTop-7*z,344*z,1024*z)
 }else{
  const z=span/1463;
  g.drawImage(which?poseStill:priorStill,center-260*z,yTop-22*z,520*z,1510*z)
 }
 g.restore()
}
function drawFit(){
 const m=fitMode;
 const width=fitView.width=m===2?590:m===1?1250:1350,height=fitView.height=m===2?1090:1150;
 const g=fitView.getContext('2d');g.fillStyle='white';g.fillRect(0,0,width,height);
 const yTop=m===2?40:91;
 const point=(str,x,y,size,col='#132a54',align='center')=>{g.fillStyle=col;g.font='bold '+size+'px "Noto Sans CJK JP",sans-serif';g.textAlign=align;g.fillText(str,x,y)};
 if(m===0)g.drawImage(designStill,-102,yTop-7);
 else if(m===1)[270,638,1006].forEach((x,i)=>figure(g,i,x,yTop,1006));
 else{
  const amount=Number(mixRatio.value)/100;
  figure(g,1,304,yTop,1006);
  g.fillStyle='rgba(255,255,255,'+amount+')';g.fillRect(0,0,width,height);
  g.globalAlpha=amount;figure(g,latest?2:0,304,yTop,1006);g.globalAlpha=1
 }
 if(m<2){
  const labels=m===0?['正面','側面','背面']:['v6.15','三面図','v6.23'];
  (m===0?[266,662,1063]:[270,638,1006]).forEach((x,i)=>point(labels[i],x,55,36,m===1&&i===2?'#2554ce':'#283451'))
 }
 if(fitGuides.checked)for(let [y,txt] of registration){
  const v=yTop+y-7;
  g.beginPath();g.moveTo(88,v);g.lineTo(width-13,v);g.lineWidth=1.6;g.setLineDash([8,6]);g.strokeStyle='#4483d577';g.stroke();
  point(txt,75,v+9,25,'#4c6f9c','right')
 }
}

function showArt(){
 const ctx=artPreview.getContext('2d');
 ctx.clearRect(0,0,1500,1040);
 ctx.imageSmoothingQuality='high';ctx.drawImage(artHD.head,16,211,596,596);
 ctx.drawImage(artHD.blue,62,0,1424,1024,630,196,850,611);
 artDialog.showModal()
}

async function loadArtHD(){
 const pick=key=>images.get(s.list.find(i=>i.id===key)?.url);
 const [head,blue,pants]=await Promise.all(['blueHead','blueKit','mintPants'].map(k=>decode($(k).textContent)));
 artHD={head,blue,pants,arm:pick('upperSleeve'),open:pick('waveArm'),jacket:sheetRig.jacket};
 originalKit=blue;setOutfit(s.outfit)
}

// Aoi's jacket, sleeves and trousers share a single atlas. Recolor just the
// cobalt dye, not the silver piping, skin, eye textures or the backdrop.
const outfitDyes=[[0,0,0],[-.17,.47,-.50],[.60,.08,-.23],[.98,-.02,-.75]];
const mintSeam=['#b1a6bb','#ddd6e3','#eee9f0','#a499ae'];
let originalKit,dyeBoard,outfitSeam;
function dyeCobalt(p,[dr,dg,db]){
 for(let i=0;i<p.length;i+=4){
  if(!p[i+3])continue;
  const blue=p[i+2]-Math.max(p[i],p[i+1]);
  if(blue<=16)continue;
  const amount=blue*Math.min(1,(blue-16)/42);
  p[i]+=dr*amount;p[i+1]+=dg*amount;p[i+2]+=db*amount
 }
}
function setOutfit(key){
 if(!originalKit)return;
 const n=Number.isInteger(key)&&outfitDyes[key]?key:0;
 if(outfitSeam&&s.outfit===n&&artHD.blue===(n?dyeBoard:originalKit))return;
 const dye=outfitDyes[n];
 if(n){
  // One reusable texture; always start with the source, never a prior dye.
  if(!dyeBoard){
   dyeBoard=document.createElement('canvas');
   dyeBoard.width=originalKit.width;dyeBoard.height=originalKit.height;
   dyeBoard.stamp=0
  }
  const g=dyeBoard.getContext('2d',{willReadFrequently:true});
  const {width,height}=dyeBoard;
  g.clearRect(0,0,width,height);g.drawImage(originalKit,0,0);
  const raw=g.getImageData(0,0,width,height);
  dyeCobalt(raw.data,dye);g.putImageData(raw,0,0);dyeBoard.stamp++
 }
 const seam=new Uint8ClampedArray([17,24,68,255,26,42,111,255,40,63,163,255,16,22,56,255]);
 dyeCobalt(seam,dye);
 outfitSeam=[0,4,8,12].map(i=>'rgb('+seam.slice(i,i+3).join(',')+')');
 artHD.blue=n?dyeBoard:originalKit;
 s.outfit=n;poseStill=null;reviewDirty=true;
 Array.from($('aoiPalette').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)))
}
