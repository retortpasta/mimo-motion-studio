// Generic 2.5D VTuber character rig driven by per-character assets/<id>/meta.json.
// Features crown-preserving spherical head projection (zero upper-head denting),
// continuous multi-stage eyes with iris jiggle & vowel lip sync, secondary bust
// & skirt physics, articulated arms, fox/cat ear motion, twin-tail & charm springs.
const VTUBER_IDS=['lunaria','momoka','tsubaki','neon'];
const vtMetas={},vtCache={},vtLoading={};
const isVTuber=(id=s.avatar)=>!!(s.mint&&VTUBER_IDS.includes(id));
const specialCast=(id=s.avatar)=>!!(s.mint&&(id==='aoi'||id==='kohaku'||VTUBER_IDS.includes(id)));

function vtuberMeta(id){
 if(!vtMetas[id]){
  const el=$('vtMeta_'+id);
  if(el)vtMetas[id]=JSON.parse(el.textContent);
 }
 return vtMetas[id]||null;
}

const irisCenters={lunaria:[283,273],momoka:[741,273],tsubaki:[283,751],neon:[741,751]};
let irisSheet;
function loadIrises(){
 if(!irisSheet)irisSheet=decode($('vtIrises').textContent).catch(err=>{irisSheet=null;throw err});
 return irisSheet
}

// Remove the printed eyes once without changing alpha at the temples.
function buildVTuberFaceKit(faceImg,f,atlas,id){
 const canvas=()=>{const q=document.createElement('canvas');q.width=q.height=1024;return q};
 const socket=canvas(),g=socket.getContext('2d');
 g.drawImage(faceImg,0,0);
 g.globalCompositeOperation='source-atop';
 for(const [side,e] of [[-1,f.leftEye],[1,f.rightEye]]){
  g.save();
  g.translate(e.cx+side*e.rx*.12,e.cy-e.ry*.08);
  g.scale(e.rx*1.51,e.ry*1.57);
  const skin=g.createRadialGradient(0,0,.77,0,0,1);
  skin.addColorStop(0,f.skinColor);skin.addColorStop(1,f.skinColor+'00');
  g.fillStyle=skin;g.fillRect(-1,-1,2,2);g.restore()
 }
 const live=canvas();live.stamp=1;
 return {id,atlas,center:irisCenters[id],socket,live,lastKey:''}
}

function drawVTuberEye(g,kit,e,side,lash,blink,joy,surprised,gx,gy,pulse){
 // Local x points toward the temple. Both lids meet on a curved lash line.
 // Moving the upper lid over a full-sized iris keeps the pupil round.
 const open=1-blink,rx=e.rx*.94,ry=e.ry;
 const tilt={momoka:-.13,lunaria:0,tsubaki:.10,neon:.04}[kit.id];
 const inner=.10+.065*blink,outer=(.04-tilt)*open+.145*blink;
 const seam=.68-1.26*joy-.48*open*(1-joy);
 const upper=blink*seam-open*(surprised?1.13:.88);
 const lower=blink*seam+open*(.90-.38*joy);
 const u=upper+.08*open,v=upper-.14*open;
 g.save();g.translate(e.cx,e.cy);g.scale(side*rx,ry);
 const lid=new Path2D();
 lid.moveTo(-1,inner);lid.bezierCurveTo(-.59,u,.53,v,1,outer);
 const aperture=new Path2D(lid);
 aperture.bezierCurveTo(.53,lower+.08*open,-.59,lower,-1,inner);
 aperture.closePath();
 if(open>0){
  g.save();g.clip(aperture);
  g.fillStyle='#fffafb';g.fillRect(-1,-1.3,2,2.6);
  g.save();
  // The sheet shares one light direction. Mirror placement, never catchlights.
  g.translate(side*gx*.010-.055,gy*.012-.01);
  const factor=(surprised?.88:1)*pulse;
  const ix=bound(e.irisR/rx,.62,.69)*factor,iy=bound(e.irisR/ry,.82,.91)*factor;
  g.scale(side*ix,iy);
  const [x,y]=kit.center;
  g.beginPath();g.arc(0,0,1,0,Math.PI*2);g.clip();
  g.drawImage(kit.atlas,x-155,y-168,310,336,-1,-1,2,2);
  g.restore();
  const shade=g.createLinearGradient(0,.72*upper,0,.72*upper+.72*open);
  shade.addColorStop(0,'#321f4344');shade.addColorStop(1,'#48204000');
  g.fillStyle=shade;g.fillRect(-1,-1.3,2,2.6);
  g.globalAlpha=ease((blink-.52)/.44);g.fillStyle=lash;g.fill(aperture);
  g.restore();
  g.strokeStyle=lash;g.globalAlpha=.33*open;g.lineWidth=.041;g.stroke(aperture);
  g.save();g.translate(0,-.31);g.globalAlpha=.18*open;g.stroke(lid);g.restore();
 }
 const wing=new Path2D(lid);
 wing.quadraticCurveTo(1.13,outer-.045,1.20,outer-.18-.18*open);
 wing.quadraticCurveTo(1.08,outer-.135,.96,outer-.115-.13*open);
 wing.bezierCurveTo(.53,v-.32-.10*open,-.59,u-.09,-1,inner);
 g.globalAlpha=1;g.fillStyle=lash;g.fill(wing);
 g.strokeStyle=lash;g.lineWidth=.044+.046*blink;g.lineCap='round';g.stroke(lid);
 // Use a point on the upper cubic at t=.90 so the lash never detaches.
 const root=.001*inner+.027*u+.243*v+.729*outer;
 g.beginPath();g.moveTo(.84,root-.025);
 g.quadraticCurveTo(.99,root-.12,.97,root-.27-.18*open);
 g.quadraticCurveTo(.89,root-.17,.72,root-.15);
 g.fill();
 g.restore()
}

// Blend continuous vowel parameters [halfW, height, lift, cornerY, roundness, teeth, tongue].
const vtVowelKeys={
 A:[.58,.72,.16,-.09,.28,.68,.47],
 I:[.68,.28,.08,-.15,.06,.95,.30],
 U:[.30,.32,.11, .02,.94,.08,.34],
 E:[.64,.48,.13,-.12,.15,.88,.42],
 O:[.38,.68,.21, .06,.98,.22,.44],
 talk:[.54,.60,.14,-.08,.32,.66,.45]
};
function vtVowelPose(vowel,surprised){
 if(!vowel)return surprised?vtVowelKeys.O:vtVowelKeys.talk;
 if(typeof vowel==='string')return vtVowelKeys[vowel]||vtVowelKeys.talk;
 let tot=0;const out=[0,0,0,0,0,0,0];
 for(const k of ['A','I','U','E','O']){
  const w=Number(vowel[k]);
  if(!(w>0&&Number.isFinite(w)))continue;
  tot+=w;for(let i=0;i<7;i++)out[i]+=w*vtVowelKeys[k][i];
 }
 return tot?out.map(n=>n/tot):vtVowelKeys.talk;
}

function renderVTuberFace(kit,f,bl,m,p,smile,surprised){
 const gx=bound(p.eye*16-p.yaw*2.4+(p.slosh||0)*.28+(p.eyeJiggleX||0)*1.3,-20,20);
 const gy=bound((p.eyeV||0)*8-3.2*p.nod+(p.eyeJiggleY||0),-11,11);
 const vowel=p.vowel||'';
 const inputs=[gx,gy,bl,m,smile,Number(surprised),p.breath];
 const key=inputs.join(',')+'|'+JSON.stringify(vowel);
 if(key===kit.lastKey)return kit.live;
 kit.lastKey=key;
 const g=kit.live.getContext('2d');
 g.clearRect(0,0,1024,1024);
 g.drawImage(kit.socket,0,0);

 // Continuous multi-stage eyelids (full open -> soft half-lid -> drowsy -> closed / smile crescent).
 const squeeze=ease(bl/.92);
 const joy=bound(smile);
 const breathPulse=1+.018*(p.breath||0);
 const skinCol=f.skinColor||'#fce5db';
 const lashCol=f.lashColor||'#2b2028';
 const blushCol=f.blushColor||'#f2819b';

 for(const [side,e] of [[-1,f.leftEye],[1,f.rightEye]]){
  drawVTuberEye(g,kit,e,side,lashCol,squeeze,joy,surprised,gx,gy,breathPulse);

  // 3. Soft cheek blush + gentle lower-lid glow on smile & speaking
  const blushAlpha=.06+.20*joy+.05*m;
  g.save();g.globalAlpha=blushAlpha;
  const bx=e.cx+side*e.rx*.26,by=e.cy+e.ry*1.58-e.ry*.18*joy;
  const bg=g.createRadialGradient(bx,by,0,bx,by,e.rx*.95);
  bg.addColorStop(0,blushCol);bg.addColorStop(1,'rgba(242,129,155,0)');
  g.fillStyle=bg;g.fillRect(bx-e.rx,by-e.rx,e.rx*2,e.rx*2);
  g.restore();
 }

 // 4. Continuous vowel-blended anime lip sync (smooth transition from original closed smile)
 const openQ=bound(m);
 if(openQ>.035){
  const mo=f.mouth;
  const [vw,vh,vlift,vcorner,vround,vteeth,vtongue]=vtVowelPose(vowel,surprised);
  const mix=ease(openQ/.12);
  const morph=openQ*(2-openQ);
  const baseW=Math.max(42,mo.w*1.04);
  const W=baseW*(.48+(vw-.48)*morph)*(1+.08*joy-.06*vround*morph);
  const H=Math.max(2,baseW*vh*openQ);
  const top=-baseW*vlift*openQ,low=top+H;
  const corner=baseW*vcorner*morph-baseW*.07*joy;
  g.save();g.globalAlpha=mix;
  g.translate(mo.cx,mo.cy);
  // Soft skin feathered patch hiding the closed smile line
  const maskR=Math.max(mo.w*1.06,W*1.36),maskH=Math.max(mo.h*1.45,20);
  g.save();g.scale(maskR,maskH);
  const sk=g.createRadialGradient(0,0,.55,0,0,1);
  sk.addColorStop(0,skinCol);sk.addColorStop(1,skinCol+'00');
  g.fillStyle=sk;g.fillRect(-1,-1,2,2);g.restore();
  // Mouth contour
  g.translate(0,H*.08);
  const cav=new Path2D();
  cav.moveTo(-W,corner);
  cav.bezierCurveTo(-W*(.55+.35*vround),top-H*.05,-W*.28,top,0,top);
  cav.bezierCurveTo(W*.28,top,W*(.55+.35*vround),top-H*.05,W,corner);
  cav.bezierCurveTo(W*(.68+.22*vround),low*.85,W*.35,low,0,low);
  cav.bezierCurveTo(-W*.35,low,-W*(.68+.22*vround),low*.85,-W,corner);
  cav.closePath();
  const cGrd=g.createLinearGradient(0,top,0,low);
  cGrd.addColorStop(0,'#541e30');cGrd.addColorStop(.5,'#873147');cGrd.addColorStop(1,'#b54f62');
  g.fillStyle=cGrd;g.fill(cav);
  g.save();g.clip(cav);
  // Tongue gradient
  const tTop=low-H*vtongue;
  const tGrd=g.createLinearGradient(0,tTop,0,low+2);
  tGrd.addColorStop(0,'#ff9b9d');tGrd.addColorStop(1,'#df6276');
  g.fillStyle=tGrd;g.beginPath();g.ellipse(0,low+.12*H,W*.76,Math.max(2,low+.12*H-tTop),0,0,Math.PI*2);g.fill();
  // Upper teeth band
  if(H>5&&vteeth>.2){
   const th=top+Math.min(H*.38,14)*vteeth;
   g.fillStyle='#fffaf6';g.globalAlpha=mix*bound((H-4)/8)*bound((vteeth-.18)*2.5);
   g.fillRect(-W*.85,top-4,W*1.7,th-top+4);
   g.globalAlpha=mix;
  }
  g.restore();
  g.strokeStyle=lashCol;g.lineWidth=2.2;g.lineJoin='round';g.stroke(cav);
  g.restore();
 }

 kit.live.stamp++;
 return kit.live;
}

// The two long hairstyles extend beyond the head atlas. Trace the locks on
// the reference sheet once at load time, in its original pixel coordinates.
function longHairLayers(id,sheet,fringe){
 const fox=id==='tsubaki';
 // Only the right half is clear of the back-view ribbon. Reflect it about
 // the centre part to keep sleeve fabric and the white background out.
 const rear=fox?
  'M1196 96 Q1256 90 1261 166 C1260 270 1290 302 1298 361 Q1301 383 1291 396 Q1300 370 1282 325 Q1291 391 1260 402 Q1266 381 1254 331 Q1258 391 1236 403 L1240 383 Q1231 401 1219 408 L1226 374 Q1209 408 1196 412Z':
  'M1250 86 Q1320 77 1324 154 C1326 221 1350 253 1366 273 C1400 304 1409 327 1383 346 Q1375 370 1395 371 Q1362 384 1369 347 Q1395 325 1352 285 C1387 332 1313 357 1357 385 Q1332 385 1329 350 Q1318 380 1301 382 Q1300 398 1312 402 Q1282 397 1281 359 Q1281 391 1272 395 L1271 375 Q1250 394 1250 410Z';
 const lock=fox?
  'M285 190 Q292 232 282 271 Q272 303 281 317 L280 300 Q284 318 296 322 Q290 313 293 294 L299 311 Q291 288 301 245 L300 205Z':
  'M224 189 Q224 216 235 247 C237 263 207 273 221 290 Q216 279 224 275 Q222 291 240 298 Q227 284 241 263 Q257 255 244 222 L237 202Z';
 const layer=(w,h)=>{const q=document.createElement('canvas');q.width=w;q.height=h;return q.getContext('2d')};
 const back=layer(1280,1664),front=layer(1024,1280);
 const chin=fox?232:218,scale=fox?3.8:3.79;
 for(const side of [-1,1]){
  back.save();back.translate(640-side,840);back.scale(side*(fox?4.9:scale),scale);
  back.translate(fox?-1196:-1250,-chin);
  back.clip(new Path2D(rear));back.drawImage(sheet,0,0);back.restore()
 }
 // Preserve the original accessories outside the two side locks.
 front.drawImage(fringe,0,0);
 if(fox){
  // The white sheet border below the right ear overlaps the dark rear lock.
  front.save();front.globalCompositeOperation='destination-out';
  front.fill(new Path2D('M752 398 Q764 427 768 462 H790 V398Z'));
  front.restore()
 }
 front.save();front.globalCompositeOperation='destination-out';
 const fade=front.createLinearGradient(0,695,0,835);
 fade.addColorStop(0,'transparent');fade.addColorStop(1,'black');
 front.fillStyle=fade;front.fillRect(0,695,1024,500);front.restore();
 // Keep the ends of the tassel and charms opaque.
 if(fox)front.drawImage(fringe,175,690,98,115,175,690,98,115);
 else front.drawImage(fringe,811,690,98,111,811,690,98,111);
 for(const side of [-1,1]){
  front.save();front.translate(512,840);front.scale(-side*scale,scale);
  front.translate(fox?-339.5:-285,-chin);
  front.clip(new Path2D(lock));front.drawImage(sheet,0,0);front.restore()
 }
 return {back:back.canvas,front:front.canvas}
}

// Taper the two short outer locks into the longer rear strands before
// the straight cut at y=756 in the 1024px headset layer.
function neonFringe(image){
 const layer=document.createElement('canvas');
 layer.width=image.width;layer.height=image.height;
 const ctx=layer.getContext('2d');
 ctx.drawImage(image,0,0);
 ctx.globalCompositeOperation='destination-out';
 const fade=ctx.createLinearGradient(0,695,0,756);
 fade.addColorStop(0,'transparent');fade.addColorStop(1,'black');
 ctx.fillStyle=fade;
 for(const x of [0,787])ctx.fillRect(x,695,237,61);
 return layer
}

async function ensureVTuber(id){
 if(vtCache[id])return vtCache[id];
 if(vtLoading[id])return vtLoading[id];
 const meta=vtuberMeta(id);
 if(!meta)return null;
 const parts=['turnaround','body','arm','face','front','back','irises'];
 vtLoading[id]=Promise.all(parts.map(k=>{
  if(k==='irises')return loadIrises();
  const el=$('vtImg_'+id+'_'+k);
  return el?decode(el.textContent):Promise.resolve(null);
 })).then(([turnaround,body,arm,face,front,back,atlas])=>{
  if(id==='tsubaki'||id==='lunaria')({back,front}=longHairLayers(id,turnaround,front));
  if(!turnaround||!body||!arm||!face||!front||!back)return null;
  if(id==='neon')front=neonFringe(front);
  const kit=buildVTuberFaceKit(face,meta.face,atlas,id);
  // Register the reference landmarks to the chin and the soles in model space.
  const {guides,h}=meta.turnaroundFront;
  const chin=guides[0][0];
  const toWorldY=y=>meta.head.chinY+(1465-meta.head.chinY)*(y-chin)/(h-chin);
  const anatomy={
   shoulderY:toWorldY(guides[1][0]),
   waistY:toWorldY(guides[2][0]),
   kneeY:toWorldY(guides[4][0])
  };
  const pack={id,meta,turnaround,body,arm,face,front,back,kit,anatomy};
  vtCache[id]=pack;
  reviewDirty=true;
  return pack;
 }).catch(error=>{
  console.error('Could not load '+id,error);
  return null
 }).finally(()=>{delete vtLoading[id]});
 return vtLoading[id];
}

function drawVTuberArm(pack,side,state,fore=false){
 const {arm,meta}=pack;
 const j=meta.joints;
 const mirror=side>0;
 const S={x:mirror?434-j.shoulder[0]:j.shoulder[0],y:j.shoulder[1]};
 const E={x:mirror?434-j.elbow[0]:j.elbow[0],y:j.elbow[1]};
 const W={x:mirror?434-j.wrist[0]:j.wrist[0],y:j.wrist[1]};
 const restAngle=Math.atan2(-(j.wrist[0]-j.shoulder[0]),j.wrist[1]-j.shoulder[1]);
 const swing=state.waveSwing||0;
 const loose=1-ease((Math.abs(state.upper-.13)+Math.abs(state.bend+.13))/.82);
 const trail=loose*side*stance.pend;
 // Subtract neutral armStates rest (.13 / -.13) so bindPose matches turnaround 1:1.
 const dUpper=state.upper-.13,dBend=state.bend+.13;
 // The straightened sleeves already fan out at rest. Compensate as the arm rises.
 const lift=ease(Math.abs(dUpper)/.95);
 const tilt1=dUpper+.034*swing+.45*trail-restAngle*lift;
 const tilt2=dUpper+dBend+.32*swing+.85*trail-restAngle*lift;
 const tilt3=tilt2+state.wrist+.24*(state.waveFollow||0)+side*loose*stance.pend2+(j.restWrist||0)*loose;
 const shrug=1-Math.cos(tilt1),origin=sheetPoint(S.x,S.y);
 origin.x+=side*2.5*shrug;origin.y-=11*shrug;

 function rot(x,y,a){const cs=Math.cos(a),sn=Math.sin(a);return {x:x*cs+side*y*sn,y:y*cs-side*x*sn}}
 function bone(end,begin,piv,ang,sc){const d=rot(end.x-begin.x,end.y-begin.y,ang);return {x:piv.x+d.x*sc,y:piv.y+d.y*sc}}
 const upperLen=Math.hypot(E.x-S.x,E.y-S.y),foreLen=Math.hypot(W.x-E.x,W.y-E.y);
 const ePt=bone(E,S,origin,tilt1,state.upperScale);
 let depth=state.foreScale;
 if(state.bend<-.65&&(!feed||reviewStart!==null)){
  const inward=-side*rot(W.x-E.x,W.y-E.y,tilt2).x;
  if(inward>0){
   const midline=sheetPoint(217,ePt.y).x;
   const handLength=(arm.height-128)*j.armScale-upperLen-foreLen;
   const space=side*(ePt.x-midline)-handLength-19;
   depth=Math.min(depth,Math.max(.38,space/inward));
  }
 }
 const wPt=bone(W,E,ePt,tilt2,depth);

 const sc=j.armScale,pivY=128;
 const wristImgY=pivY+(upperLen+foreLen)/sc;
 const elbowImgY=pivY+upperLen/sc;
 const box=fore?[0,elbowImgY,arm.width,arm.height-elbowImgY]:[0,0,arm.width,arm.height];

 const mapArm=(u,v)=>{
  const off=(u-256)*sc*(mirror?-1:1);
  const along=(v-pivY)*sc;

  const bendBlend=ease((v-elbowImgY+95)/190);
  const cuffBlend=ease((v-wristImgY+55)/110);
  let ax,ay;
  if(along<=upperLen){
   const t=along/Math.max(1,upperLen);
   ax=S.x+(E.x-S.x)*t;ay=S.y+(E.y-S.y)*t;
  }else{
   const t=(along-upperLen)/Math.max(1,foreLen);
   ax=E.x+(W.x-E.x)*t;ay=E.y+(W.y-E.y)*t;
  }
  const restPt={x:ax,y:ay};
  const pU=bone(restPt,S,origin,tilt1,state.upperScale);
  const pF=bone(restPt,E,ePt,tilt2,depth);
  const pH=bone(restPt,W,wPt,tilt3,1);
  const segAng=(tilt1*(1-bendBlend)+tilt2*bendBlend)*(1-cuffBlend)+tilt3*cuffBlend;
  const fullAng=segAng+restAngle;
  const across=rot(off,0,fullAng);
  const px=(pU.x*(1-bendBlend)+pF.x*bendBlend)*(1-cuffBlend)+pH.x*cuffBlend+across.x;
  const py=(pU.y*(1-bendBlend)+pF.y*bendBlend)*(1-cuffBlend)+pH.y*cuffBlend+across.y;
  const free=lift+(1-lift)*ease((v-45)/140);
  const anc=sheetPoint(ax+off*Math.cos(restAngle),ay-side*off*Math.sin(restAngle));
  return {x:anc.x+(px-anc.x)*free,y:anc.y+(py-anc.y)*free};
 };

 textureMesh(arm,box,14,fore?36:64,mapArm);
 if(!fore&&skeletonView&&!s.obs)drawJoints.push(()=>{
  c.save();c.strokeStyle='#008679';c.lineWidth=2;
  c.beginPath();c.moveTo(origin.x,origin.y);c.lineTo(ePt.x,ePt.y);c.lineTo(wPt.x,wPt.y);c.stroke();
  for(const pt of [origin,ePt,wPt]){c.beginPath();c.arc(pt.x,pt.y,4,0,Math.PI*2);c.fillStyle='orange';c.fill()}
  c.restore();
 });
}

function paintVTuber(bl,m,a){
 const id=s.avatar;
 const pack=vtCache[id];
 if(!pack)return;
 const {meta,body,front,back,kit,anatomy}=pack;
 const p=stance;
 const h=meta.head,bb=meta.bodyBox;
 const smile=s.face===1?1:bound(p.joy??B.eyeJoy??(B.smile?1:0)),surprised=s.face===2;
 const liveFace=renderVTuberFace(kit,meta.face,bl,m,p,smile,surprised);

 if(detail===undefined)detail=makeDetail();
 const gpu=detail&&detail.begin();
 textureMesh=gpu?detail.draw:drawStrips;drawJoints=[];if(!gpu)stripStart();
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';

 // Head world transform (anchor chin at (512, 840) -> (neckX, chinY))
 const chinBase=sheetPoint(h.neckX,h.chinY);
 const collarBase=sheetPoint(h.neckX,h.neckY);
 const px=chinBase.x+p.leadX+24*Math.sin(p.roll);
 const py=chinBase.y+p.leadY;
 const hsX=h.scale,hsY=h.scale*(1-.065*B.bow-.02*B.nod);
 const cs=Math.cos(p.roll),sn=Math.sin(p.roll);
 const normScale=.38/Math.max(.18,hsX);
 const eyeMidY=(meta.face.leftEye.cy+meta.face.rightEye.cy)*.5;
 const eyeSpan=Math.max(80,Math.abs(meta.face.rightEye.cx-meta.face.leftEye.cx));
 // Spherical crown radius fitted to the head silhouette so upper head stays smoothly round on yaw/pitch.
 const headR=eyeSpan*1.58;
 const crownTopY=eyeMidY-eyeSpan*1.45;
 const toWorld=(lx,ly)=>{
  const dx=(lx-512)*hsX,dy=(ly-840)*hsY;
  return {x:px+dx*cs-dy*sn,y:py+dx*sn+dy*cs};
 };

 // Share the crown projection across the three layers.
 const crownTurn=(x,y)=>{
  const d=x-512,ax=Math.abs(d);
  const uDome=Math.min(1,ax/headR);
  // Smooth bell curve: 1.0 at center parting/brow, smoothly 0.0 at temple/crown contour.
  const dome=1-ease((uDome-.12)/.86);
  const vTop=ease((y-(crownTopY-eyeSpan*.2))/(eyeSpan*.95));
  const yawAmt=bound(p.yaw,-1,1),nodAmt=bound(p.nod,-1,1);
  const tx=(yawAmt*(34*dome*(.38+.62*vTop))-d*.014*yawAmt*yawAmt*dome)*normScale;
  const ty=(nodAmt*(22*dome*(.38+.62*vTop))-.011*yawAmt*d*dome)*normScale;
  return {tx,ty,dome};
 };

 const faceWarp=(x,y)=>{
  const {tx,ty}=crownTurn(x,y);
  const d=x-512;
  // Extra gentle nose/cheek parallax only in the lower-mid face, never pulling the forehead contour.
  const lowerFace=Math.max(0,1-(d/(eyeSpan*1.05))**2-((y-(eyeMidY+eyeSpan*.28))/(eyeSpan*.95))**2);
  const dx=tx+bound(p.yaw,-1,1)*9*lowerFace*normScale;
  const dy=ty+bound(p.nod,-1,1)*5*lowerFace*normScale;
  return toWorld(x+dx,y+dy);
 };

 const hairWarp=(x,y,isBack)=>{
  const d=x-512,ax=Math.abs(d),sideSign=d<0?-1:1;
  const {tx,ty,dome}=crownTurn(x,y);
  const topY=eyeMidY-eyeSpan*.55,spanY=Math.max(180,1024-topY);
  const mid=ease((y-topY)/(spanY*.48)),end=ease((y-(topY+spanY*.28))/(spanY*.56));
  const strand=ease((ax-eyeSpan*.54)/(eyeSpan*.88));
  const fringe=isBack?0:ease((y-(eyeMidY-eyeSpan*.68))/(eyeSpan*.55))*(1-end)*(1-strand);
  const sideSway=mid*(1-end)*p.mid+end*p.end;
  const rearSway=mid*(1-end)*p.rear+end*p.back;
  const weight=ease((ax-eyeSpan*.24)/(eyeSpan*.80));
  const drift=(weight*sideSway+(1-weight)*rearSway)*(1-.60*fringe)+fringe*p.bangs;
  const fan=bound(d/Math.max(110,eyeSpan*.95),-1,1)*p.fan*end;
  const extraDepth=isBack?(-12*end*dome):(fringe*7*dome);
  let dx=tx+(3.8*(drift+fan)+bound(p.yaw,-1,1)*extraDepth)*normScale;
  let dy=ty+(3.5*(p.fall*(.22*mid+.78*end))+.18*end*sideSway*bound(d/(eyeSpan*1.2),-1,1))*normScale;

  // Character-specific living ear, twin-tail & accessory physics!
  if(id==='tsubaki'&&!isBack){
   // White fox ears above forehead: independent lively left/right ear pivot & twitch!
   // Blend the rotation out over the ear base, before the flower and bangs.
   const earMask=ease(ax/(eyeSpan*.54))*(1-ease((y-(eyeMidY-eyeSpan*2.05))/(eyeSpan*1.02)));
   if(earMask>.001){
    const pivX=512+sideSign*eyeSpan*.78,pivY=eyeMidY-eyeSpan*1.40;
    const drop=sideSign<0?(p.earDropL||0):(p.earDropR||0);
    const ang=sideSign*bound(drop,-.35,.55)*.52;
    const rx=x-pivX,ry=y-pivY,ca=Math.cos(ang),sa=Math.sin(ang);
    dx+=(rx*(ca-1)-ry*sa)*earMask;
    dy+=(rx*sa+ry*(ca-1))*earMask;
   }
   // Camellia flower & gold tassel on viewer's left temple: pendulum swing!
   const tassel=ease((-(d)-eyeSpan*.55)/(eyeSpan*.45))*ease((y-(eyeMidY-eyeSpan*.7))/(eyeSpan*.55));
   if(tassel>.001){
    dx+=(p.accSwing||0)*1.9*tassel*normScale;
    dy+=(p.accBounce||0)*1.1*tassel*normScale;
   }
  }else if(id==='neon'&&!isBack){
   // Cat-ear gaming headset bounce & gentle ear tilt on reactions
   const earMask=ease(ax/(eyeSpan*.58))*(1-ease((y-(eyeMidY-eyeSpan*1.18))/(eyeSpan*.60)));
   if(earMask>.001){
    const drop=sideSign<0?(p.earDropL||0):(p.earDropR||0);
    const pivX=512+sideSign*eyeSpan*.86,pivY=eyeMidY-eyeSpan*.96;
    const ang=sideSign*bound(drop,-.35,.55)*.22;
    const rx=x-pivX,ry=y-pivY,ca=Math.cos(ang),sa=Math.sin(ang);
    dx+=(rx*(ca-1)-ry*sa+(p.accSwing||0)*.28*normScale)*earMask;
    dy+=(rx*sa+ry*(ca-1)+(p.accBounce||0)*.55*normScale)*earMask;
   }
  }else if(id==='lunaria'&&!isBack){
   // Side bun velvet ribbon & dangling moon/star charms on viewer's right
   const charm=ease((d-eyeSpan*.68)/(eyeSpan*.42))*ease((y-(eyeMidY-eyeSpan*.68))/(eyeSpan*.48));
   if(charm>.001){
    dx+=(p.accSwing||0)*2.4*charm*normScale;
    dy+=(p.accBounce||0)*1.3*charm*normScale;
   }
  }else if(id==='momoka'&&isBack){
   // Independent bouncy left & right twin-tails anchored at the gingham ribbons!
   const twSide=ease((ax-eyeSpan*.86)/(eyeSpan*.55));
   if(twSide>.001){
    const twRootY=eyeMidY-eyeSpan*.72;
    const twFall=ease((y-twRootY)/Math.max(120,1024-twRootY));
    const twSway=sideSign<0?(p.twinL||0):(p.twinR||0);
    dx+=(twSway*2.6+sideSign*(p.fan||0)*1.6)*twSide*twFall*normScale;
    dy+=((p.accBounce||0)*1.35+sideSign*twSway*.22)*twSide*twFall*normScale;
   }
  }
  if(y>840){
   // Gravity limits how far the ends follow a head tilt.
   const weight=ease((y-840)/720);
   dx+=weight*(p.back*2.7*normScale+(y-840)*.64*Math.sin(p.roll));
  }
  return toWorld(x+dx,y+dy);
 };

 // Body mesh warp: secondary bust bounce, chest ribbon motion & flowing skirt sway/flare!
 const sY=anatomy.shoulderY,wY=anatomy.waistY,kY=anatomy.kneeY;
 const chestY=sY+(wY-sY)*.44;
 const skirtEndY=wY+(kY-wY)*.64;
 const bodyWarp=(u,v)=>{
  let wx=bb.x+u*bb.w/1024,wy=bb.y+v*bb.h/1536;
  const dx0=wx-217,ax=Math.abs(dx0);
  // 1. Soft bust bounce + breathing fullness + 3D turn parallax
  const by=(wy-chestY)/58,bx=(ax-36)/54,bustW=Math.exp(-(by*by+bx*bx));
  if(bustW>.003){
   wx+=((p.bustX||0)*1.05+dx0*(p.bustScale||0)*1.45+(p.yaw||0)*5.2)*bustW;
   wy+=(p.bustY||0)*1.2*bustW;
  }
  // 2. Chest bow / brooch accent sway (center upper chest)
  const rby=(wy-(sY+(wY-sY)*.22))/42,rbx=ax/44,bowW=Math.exp(-(rby*rby+rbx*rbx));
  if(bowW>.003){
   wx+=(p.accSwing||0)*.22*bowW;
   wy+=(p.bustY||0)*.65*bowW;
  }
  // 3. Flowing skirt sway, jump flare & subtle hem wave (keeps legs/shoes anchored!)
  if(wy>wY&&wy<skirtEndY+64){
   const tSkirt=ease((wy-wY)/Math.max(40,skirtEndY-wY));
   const skirtMask=tSkirt*(1-ease((wy-skirtEndY)/46));
   if(skirtMask>.002){
    const flare=dx0*(p.skirtFlare||0)*1.25;
    const wave=p.skirtWave||0;
    const pleatWave=Math.sin(dx0*.048+wave*1.8+t*2.6)*3.6*wave;
    wx+=((p.skirtX||0)*1.12+flare)*skirtMask;
    wy+=(pleatWave-Math.abs(p.skirtX||0)*.16)*skirtMask;
   }
  }
  return sheetPoint(wx,wy);
 };

 // 1. Back hair behind body & neck
 textureMesh(back,[0,0,back.width,back.height],32,42,(x,y)=>hairWarp(x+512-back.width/2,y,true));
 if(gpu)detail.flush();else stripFinish();

 // 2. Slim natural neck behind collar/body so chokers, kimono collars & necklines overlap naturally
 const nh=(h.neckWidth||36)*.5;
 const collarWidth=nh+(id==='momoka'?16:2);
 const nl=sheetPoint(h.neckX-collarWidth,h.neckY+22),nr=sheetPoint(h.neckX+collarWidth,h.neckY+22);
 const nGrd=c.createLinearGradient(collarBase.x,py-10,collarBase.x,collarBase.y+22);
 nGrd.addColorStop(0,h.neckTopColor||'#c99694');
 nGrd.addColorStop(.55,h.neckMidColor||'#f0cfc4');
 nGrd.addColorStop(1,h.neckBotColor||'#fce5db');
 c.save();c.beginPath();
 c.moveTo(nl.x,nl.y);c.quadraticCurveTo(collarBase.x,collarBase.y+24,nr.x,nr.y);
 c.quadraticCurveTo(nr.x-2,(collarBase.y+py)*.5,px+nh,py-38);
 c.lineTo(px-nh,py-38);c.quadraticCurveTo(nl.x+2,(collarBase.y+py)*.5,nl.x,nl.y);
 c.closePath();
 c.fillStyle=nGrd;c.fill();
 c.strokeStyle=h.outlineColor||'#634555';c.lineWidth=.9;c.stroke();
 c.restore();

 // 3. Arms + full body (with bust/skirt physics) + forearms + face + front hair/ears/accessories
 // The kimono has a narrow bodice under the hair. Connect the sleeve cap
 // to the bodice even when the hair swings clear of the raised shoulder.
 if(id==='tsubaki'){
  const [sx,sy]=meta.joints.shoulder;
  for(const side of [-1,1]){
   const root=sheetPoint(side<0?sx:434-sx,sy);
   const join=sheetPoint(217+side*67,sy);
   const shrug=1-Math.cos(armStates[side<0?0:1].upper-.13);
   c.save();c.translate(join.x,join.y);c.scale(side,1);
   const x=side*(root.x-join.x)+2.5*shrug,y=root.y-join.y-11*shrug;
   c.beginPath();c.moveTo(-6,-42);c.quadraticCurveTo(x,-48,x+9,y-14);
   c.lineTo(x+5,y+12);c.quadraticCurveTo(x-20,26,-4,54);
   c.fillStyle='#f4eaea';c.fill();c.strokeStyle='#795965';c.lineWidth=1;c.stroke();c.restore()
  }
 }
 const gpu2=detail&&detail.begin();
 textureMesh=gpu2?detail.draw:drawStrips;if(!gpu2)stripStart();
 for(const side of [-1,1])drawVTuberArm(pack,side,armStates[side<0?0:1],false);
 textureMesh(body,[0,0,1024,1536],34,68,bodyWarp);
 for(const side of [-1,1])if(armStates[side<0?0:1].bend<-.55)drawVTuberArm(pack,side,armStates[side<0?0:1],true);
 textureMesh(liveFace,[0,0,1024,1024],28,28,faceWarp);
 textureMesh(front,[0,0,1024,front.height],32,38,(x,y)=>hairWarp(x,y,false));
 if(gpu2)detail.flush();else stripFinish();

 // 4. Subtle animated cyan LED glow on Neon's cat-ear gaming headset
 if(id==='neon'&&p.neonGlow){
  const glow=.08+.12*(p.neonGlow||0);
  c.save();c.globalCompositeOperation='lighter';
  for(const sideSign of [-1,1]){
   const pt=hairWarp(512+sideSign*eyeSpan*1.04,eyeMidY-eyeSpan*1.92,false);
   const rg=c.createRadialGradient(pt.x,pt.y,0,pt.x,pt.y,26);
   rg.addColorStop(0,'rgba(64,245,235,'+glow+')');rg.addColorStop(1,'rgba(64,245,235,0)');
   c.fillStyle=rg;c.beginPath();c.arc(pt.x,pt.y,26,0,Math.PI*2);c.fill();
  }
  c.restore();
 }

 if(skeletonView&&!s.obs)for(const draw of drawJoints)draw();
}

async function vtuberFitSpec(id){
 if(!VTUBER_IDS.includes(id))return null;
 const pack=await ensureVTuber(id);
 if(!pack||!pack.turnaround)return null;
 const tf=pack.meta.turnaroundFront;
 return {
  title:pack.meta.name+'の三面図',
  image:pack.turnaround,
  crop:{x:tf.x,y:tf.y,w:tf.w,h:tf.h,top:0,span:tf.h,guides:tf.guides}
 };
}

async function showVTuberArt(id,request){
 const pack=await ensureVTuber(id);
 if(!pack||request!==previewRequest||!isVTuber()||s.avatar!==id)return;
 const ctx=artPreview.getContext('2d');
 ctx.clearRect(0,0,1500,1040);
 ctx.imageSmoothingQuality='high';
 $('artTitle').textContent=pack.meta.name+'　/　モデル素材';
 $('artCaption').textContent=pack.meta.desc+'　左から頭部（後ろ髪・顔・前髪）、胴体・衣装・靴、片腕。三面図から比率をそろえて構成しています。';
 const unit=480/1024;
 ctx.drawImage(pack.back,264-pack.back.width*unit/2,180,pack.back.width*unit,pack.back.height*unit);
 ctx.drawImage(pack.face,24,180,480,480);
 ctx.drawImage(pack.front,24,180,480,pack.front.height*unit);
 ctx.drawImage(pack.body,520,85,540,810);
 ctx.drawImage(pack.arm,1110,95,275,825);
 artDialog.showModal();
}
