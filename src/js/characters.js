function screenScale(){
 return Math.min(devicePixelRatio,cv.clientWidth<610?3:2,Math.max(1,2200/Math.max(1,cv.clientHeight,cv.clientWidth)))
}
function updateCast(){
 $('aoiPalette').hidden=!blue();
 castRow.hidden=!s.mint;headLabBtn.hidden=helloBtn.hidden=!blue();
 const root=document.documentElement.classList;
 root.toggle('blue',!!blue());
 root.toggle('amber',!!amber());
 for(const id of VTUBER_IDS)root.toggle(id,!!(s.mint&&s.avatar===id));
 const near=reviewStart!==null?closeReview:touchTest||s.bust&&s.sheetModel!==false;
 const toggle=(b,on)=>{if(!b)return;b.classList.toggle('on',!!on);b.setAttribute('aria-pressed',String(!!on))};
 toggle(aoiPick,blue());toggle(mintPick,s.mint&&s.avatar==='mint');toggle(kohakuPick,amber());
 for(const id of VTUBER_IDS)toggle($(id+'Pick'),s.mint&&s.avatar===id);
 toggle(bustPick,near);toggle(fullPick,!near);
 sheetButton.hidden=!s.mint;
 la.textContent=specialCast()?'パーツを見る':'レイヤー';
 modelControls.hidden=specialCast();modelControls.previousElementSibling.hidden=specialCast();
}
function setView(near){
 stopReview();leavePose();s.bust=near;s.sheetModel=true;tab(false);fit()
}
// Requests for the model sheet and the parts preview can finish out of order.
let previewRequest=0,paintedCast=null;
async function prepareCast(id){
 if(!await ensureVTuber(id)&&isVTuber()&&s.avatar===id){
  pickCast('aoi');
  say('素材を読み込めませんでした。キャラクターを選び直してください。')
 }
}
function pickCast(key){
 previewRequest++;
 if(touchTest)closeTouch();
 if(s.sheetModel===false||split||neutralSheet){leavePose();fit()}
 const changed=s.avatar!==key;
 s.sheetModel=true;s.avatar=key;
 if(isVTuber(key))prepareCast(key);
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

let poseStill,poseSpan,poseKey,priorStill,designStill,fitMode=0,latest=true,fitCast='aoi',fitDesign,fitCrop;
function measureCanvasY(cnv){
 const ctx=cnv.getContext('2d',{willReadFrequently:true});
 const d=ctx.getImageData(0,0,cnv.width,cnv.height).data,W=cnv.width,H=cnv.height;
 let top=H,bot=-1;
 for(let y=0;y<H;y++){
  for(let x=0;x<W;x++){
   if(d[(y*W+x)*4+3]>24){if(y<top)top=y;if(y>bot)bot=y;break}
  }
 }
 return bot>=top?{top,span:bot-top+1}:{top:22,span:1463}
}
async function fitSpec(id){
 if(id==='aoi'){
  if(!designStill){
   [designStill,priorStill]=await Promise.all(['turnArt','oldAoi'].map(k=>decode($(k).textContent)))
  }
  return {title:'アオイの三面図',image:designStill,
   crop:{x:196,y:0,w:344,h:1024,top:7,span:1006,guides:registration}};
 }
 if(isVTuber(id))return vtuberFitSpec(id);
 const kohaku=id==='kohaku',image=document.querySelector(kohaku?'#kohakuSheet img':'#sheetDialog img');
 await image.decode();
 const crop=kohaku?
  {x:196,y:9,w:344,h:1005,top:0,span:1005,guides:[[163,'あご'],[198,'肩'],[456,'裾'],[577,'指先'],[706,'膝']]}:
  {x:163,y:28,w:344,h:964,top:0,span:964,guides:[[146,'あご'],[199,'肩'],[470,'裾'],[540,'指先'],[686,'膝']]};
 return {title:kohaku?'コハクの三面図':'ミントの三面図',image,crop}
}
async function openFit(){
 if(!s.mint||!artHD)return;
 const id=s.avatar,request=++previewRequest;
 const spec=await fitSpec(id);
 if(!spec||request!==previewRequest||!s.mint||s.avatar!==id)return;
 fitCast=id;fitDesign=spec.image;fitCrop=spec.crop;
 $('aoiTitle').textContent=spec.title;
 const key=fitCast+':'+s.outfit;
 if(!poseStill||poseKey!==key){
  poseStill=document.createElement('canvas');poseStill.width=fitCast==='aoi'?520:720;poseStill.height=1510;
  const main=c;c=poseStill.getContext('2d');
  try{c.translate(poseStill.width/2-217,21);bindPose()}finally{c=main}
  poseSpan=fitCast==='aoi'?{top:22,span:1463}:measureCanvasY(poseStill);
  poseKey=key
 }
 mixChoice.hidden=fitCast!=='aoi';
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
  fitCast==='aoi'?'左から前版、三面図の正面、修正版。頭の上の一房から靴底までを同じ高さにそろえています。':'左が三面図の正面、右が現在のモデルです。頭頂から靴底までを同じ高さにそろえて体格を確認できます。',
  '補助線は'+fitCrop.guides.map(g=>g[1]).join('、')+'の高さです。'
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
  const fc=fitCrop,z=span/fc.span;
  g.drawImage(fitDesign,fc.x,fc.y,fc.w,fc.h,center-fc.w*z/2,yTop-fc.top*z,fc.w*z,fc.h*z)
 }else{
  const ps=which?poseSpan:{top:22,span:1463},z=span/ps.span;
  const w=which?poseStill.width:520;
  g.drawImage(which?poseStill:priorStill,center-w*z/2,yTop-ps.top*z,w*z,1510*z)
 }
 g.restore()
}
function drawFit(){
 const m=fitMode,isAoi=fitCast==='aoi';
 const width=fitView.width=m===2?590:m===1?(isAoi?1250:1080):1350,height=fitView.height=m===2?1090:1150;
 const g=fitView.getContext('2d');g.fillStyle='white';g.fillRect(0,0,width,height);
 const yTop=m===2?40:91,span=1006;
 let guideScale=span/fitCrop.span;
 const point=(str,x,y,size,col='#132a54',align='center')=>{g.fillStyle=col;g.font='bold '+size+'px "Noto Sans CJK JP",sans-serif';g.textAlign=align;g.fillText(str,x,y)};
 if(m===0){
  if(isAoi)g.drawImage(designStill,-102,yTop-7);
  else{
   const z=Math.min((width-130)/fitDesign.width,span/fitCrop.span);
   guideScale=z;
   const dw=fitDesign.width*z,dh=fitDesign.height*z;
   g.drawImage(fitDesign,88+(width-100-dw)/2,yTop-(fitCrop.y+fitCrop.top)*z,dw,dh)
  }
 }else if(m===1){
  if(isAoi)[270,638,1006].forEach((x,i)=>figure(g,i,x,yTop,span));
  else{figure(g,1,330,yTop,span);figure(g,2,820,yTop,span)}
 }else{
  const amount=Number(mixRatio.value)/100;
  figure(g,1,304,yTop,span);
  g.fillStyle='rgba(255,255,255,'+amount+')';g.fillRect(0,0,width,height);
  g.globalAlpha=amount;figure(g,isAoi&&!latest?0:2,304,yTop,span);g.globalAlpha=1
 }
 if(m<2){
  const labels=m===0?['正面','側面','背面']:isAoi?['v6.15','三面図','v6.23']:['三面図','現在モデル'];
  const xs=m===0?[266,662,1063]:isAoi?[270,638,1006]:[330,820];
  xs.forEach((x,i)=>point(labels[i],x,55,36,m===1&&i===xs.length-1?'#2554ce':'#283451'))
 }
 if(fitGuides.checked)for(let [y,txt] of fitCrop.guides){
  const v=yTop+(y-fitCrop.top)*guideScale;
  g.beginPath();g.moveTo(88,v);g.lineTo(width-13,v);g.lineWidth=1.6;g.setLineDash([8,6]);g.strokeStyle='#4483d577';g.stroke();
  point(txt,83,v+9,txt.length>3?19:25,'#4c6f9c','right')
 }
}

function showArt(){
 const request=++previewRequest;
 if(isVTuber())return showVTuberArt(s.avatar,request);
 const ctx=artPreview.getContext('2d');
 ctx.clearRect(0,0,1500,1040);
 ctx.imageSmoothingQuality='high';
 if(amber()&&artHD.kohakuJacket){
  $('artTitle').textContent='コハク　/　モデル素材';
  $('artCaption').textContent='左から前髪・後ろ髪、上着、袖、パンツと靴。両腕は左右対称に配置し、表情ベースと手はミントと共通です。';
  ctx.drawImage(artHD.kohakuBack,24,180,460,575);
  ctx.drawImage(artHD.kohakuFront,24,180,460,575);
  ctx.drawImage(artHD.kohakuJacket,492,185,390,585);
  ctx.drawImage(artHD.kohakuArm,895,120,245,735);
  ctx.drawImage(artHD.kohakuPants,1120,185,375,562);
 }else{
  $('artTitle').textContent='アオイ　/　モデル素材';
  $('artCaption').textContent='左から頭部、上着、袖、パンツと靴。両腕は左右対称に配置し、手はミントと共通です。';
  ctx.drawImage(artHD.head,16,211,596,596);
  ctx.drawImage(artHD.blue,62,0,1424,1024,630,196,850,611);
 }
 artDialog.showModal()
}

async function loadArtHD(){
 const pick=key=>images.get(s.list.find(i=>i.id===key)?.url);
 const [head,blue,pants,kohakuJacket,kohakuPants,kohakuArm,kohakuBack,kohakuFront,kohakuIrisL,kohakuIrisR,kohakuBrowL,kohakuBrowR,kohakuLashesL,kohakuLashesR,kohakuMouth]=await Promise.all([
  'blueHead','blueKit','mintPants','kohakuJacket','kohakuPants','kohakuArm','kohakuBack','kohakuFront',
  'kohakuIrisL','kohakuIrisR','kohakuBrowL','kohakuBrowR','kohakuLashesL','kohakuLashesR','kohakuMouth'
 ].map(k=>$(k)?decode($(k).textContent):Promise.resolve(null)));
 artHD={head,blue,pants,arm:pick('upperSleeve'),open:pick('waveArm'),jacket:sheetRig.jacket,kohakuJacket,kohakuPants,kohakuArm,kohakuBack,kohakuFront};
 if(kohakuBack&&kohakuFront){
  kohakuPortrait=preparePortrait({
   back:kohakuBack,front:kohakuFront,iris_L:kohakuIrisL,iris_R:kohakuIrisR,
   brow_L:kohakuBrowL,brow_R:kohakuBrowR,lashes_L:kohakuLashesL,lashes_R:kohakuLashesR,mouth:kohakuMouth,star:null
  })
 }
 originalKit=blue;setOutfit(s.outfit)
}

// Aoi's jacket, sleeves and trousers share a single atlas. Recolor just the
// cobalt dye, not the silver piping, skin, eye textures or the backdrop.
const outfitDyes=[[0,0,0],[-.17,.47,-.50],[.60,.08,-.23],[.98,-.02,-.75]];
const mintSeam=['#b1a6bb','#ddd6e3','#eee9f0','#a499ae'];
const kohakuSeam=['#b8ab9f','#e8e0d6','#f7f2eb','#8f8175'];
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
