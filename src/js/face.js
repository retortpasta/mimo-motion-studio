const Aoi18=(()=>{
 let parts;
 const caches=[{},{}];
 function skin(p,blink,open,smile,surprise){
  const layer=caches[Number(!!labDrawing)];
  const gx=bound(p.eye*19-p.yaw*3.1+p.slosh*.39,-22,22);
  const gy=bound((p.eyeV||0)*10-4.2*p.nod,-11,11);
  const spark=bound(-p.slosh*.37,-2.5,2.5);
  const vowel=p.vowel||'';
  // Include both coordinates of the hair shadow. Scrubbing a pose must
  // give the same pixels regardless of which expression preceded it.
  const inputs=[gx,gy,spark,blink*88,open*88,smile*80,Number(surprise),p.yaw*37,p.nod*31,p.end,p.fall];
  const key=(labDrawing||reviewStart!==null?inputs:inputs.map(x=>Math.round(x*2))).join(',')+'|'+JSON.stringify(vowel);
  if(key===layer.key)return layer.face;
  if(!layer.face){
   const z=layer.face=document.createElement('canvas');z.width=z.height=1254;z.stamp=1
  }
  const g=layer.face.getContext('2d');
  g.globalCompositeOperation='copy';g.drawImage(parts.plate,0,0);g.globalCompositeOperation='source-over';
  for(const r of [false,true])AoiEyes18.eye(g,r,blink,gx,gy,spark,smile,surprise);
  // Soft cheek planes and the shadow beneath the nose vary with the light.
  const turn=bound(p.yaw,-1,1),a=Math.abs(turn);
  function shade(x,y,r,h,c,alpha,rot=0){
   g.save();g.translate(x,y);g.rotate(rot);g.scale(r,h);g.globalAlpha=bound(alpha);
   const z=g.createRadialGradient(0,0,0,0,0,1);z.addColorStop(0,c);z.addColorStop(1,c+'00');g.fillStyle=z;g.fillRect(-1,-1,2,2);g.restore()
  }
  g.save();g.globalCompositeOperation='source-atop';
  for(let side of [-1,1]){
   const far=Math.max(0,turn*side),near=Math.max(0,-turn*side);
   shade(627+side*190,891-4*blink-10*smile,143,100,'#e96368',.045+.046*open+.062*far+.061*smile);
   shade(627+side*164,851,103,34,'#fffef7',.18*near+.041);
   shade(627+side*258,928,111,139,'#bd625b',.045+.17*far,-side*.24);
   shade(627+side*165,1002,94,106,'#f5a59b',.056*near);
  }
  shade(626-12*turn,907-5*p.nod,27+11*a,35,'#f19183',.095+.18*a,turn*.3);
  shade(627+6*turn,883,34,39,'#fffeef',.13*a);
  // Project the actual silhouette of the moving locks onto the skin.
  g.globalAlpha=.17;g.drawImage(parts.shade,223+p.end*1.6+turn*9,584+p.fall*.7);
  g.restore();
  drawAoiLip(g,open,vowel,smile,surprise);
  layer.key=key;layer.face.stamp++;return layer.face
 }
 function init(){
  if(parts)return;
  parts=AoiPlanes.prepare(artHD.head);
  const q=document.createElement('canvas');q.width=808;q.height=402;
  const g=q.getContext('2d');g.filter='blur(4px)';g.drawImage(parts.locks,0,0);
  g.filter='none';g.globalCompositeOperation='source-in';g.fillStyle='#b65753';g.fillRect(0,0,q.width,q.height);parts.shade=q;
 }
 function drawLayer(img,warp,n,k,gpu){
  if(gpu){detail.draw(img,[0,0,img.width,img.height],n,k,warp);return}
  const cols=Math.ceil(n/2),rows=Math.ceil(k/2);
  const w=img.width/cols,h=img.height/rows;
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const x=i*w,y=j*h,A=warp(x,y),B=warp(x+w,y),D=warp(x,y+h),F=warp(x+w,y+h);
   c.save();c.translate((A.x+B.x+D.x+F.x)/4,(A.y+B.y+D.y+F.y)/4);
   c.transform((B.x-A.x+F.x-D.x)/(2*w),(B.y-A.y+F.y-D.y)/(2*w),(D.x-A.x+F.x-B.x)/(2*h),(D.y-A.y+F.y-B.y)/(2*h),0,0);
   c.drawImage(img,x-1,y-1,w+2,h+2,-w/2-1,-h/2-1,w+2,h+2);c.restore()
  }
 }
 function render(bl,m,gpu){
  init();
  const p=stance,base=sheetPoint(217,AoiRig.y(174));
  const forward=bound(p.bowDepth||0);
  const px=base.x+p.leadX+21*Math.sin(p.roll),py=base.y+p.leadY*.65+7*forward;
  const neck=sheetPoint(217,AoiRig.y(170));
  const nod=bound(p.nod,-1,1),turn=bound(p.yaw,-1,1);
  // The greeting has a continuous joy track. Keep its eyelids, cheeks and
  // mouth on the same curve, including while reopening after the bow.
  const smile=s.face===1?1:bound(p.joy??(B.smile?1:0)),surprised=s.face===2;
  const lid=bound(bl*1.03),open=bound(m);
  const warp=AoiPlanes.project(p,open,lid,surprised);
  const chin=warp.face(627,1175);
  // The head comes slightly closer, without widening the jaw or
  // applying a second vertical squash on top of its perspective.
  const zoom=1+.012*forward;
  const sx=.218*zoom,sy=.208*zoom;
  const place=()=>{c.translate(px,py);c.rotate(p.roll);c.scale(sx,sy);c.translate(-627,-1175)};
  const hx=(chin.x-627)*sx,hy=(chin.y-1175)*sy;
  const dx=hx*Math.cos(p.roll)-hy*Math.sin(p.roll),dy=hx*Math.sin(p.roll)+hy*Math.cos(p.roll);
  const tx=px+dx*.22,ty=py-42;
  c.save();place();
  const gl=!!(gpu&&detail.begin());
  drawLayer(parts.rear,warp.back,40,21,gl);
  if(gl)detail.flush();
  c.restore();
  c.save();
  c.beginPath();c.moveTo(tx-26,ty);c.lineTo(tx+26,ty);
  c.quadraticCurveTo(neck.x+24,neck.y+3,neck.x+26,neck.y+13);
  c.quadraticCurveTo(neck.x,neck.y+21,neck.x-26,neck.y+13);
  c.quadraticCurveTo(neck.x-24,neck.y+3,tx-26,ty);c.closePath();
  const shadow=c.createLinearGradient(px+dx*.2,py+dy-13,neck.x,neck.y+22);
  shadow.addColorStop(0,'#a45958');shadow.addColorStop(.64,'#efaa94');shadow.addColorStop(1,'#ffdcc9');
  c.fillStyle=shadow;c.fill();c.strokeStyle='#633745';c.lineWidth=.77;c.stroke();
  c.save();c.clip();
  c.translate(px+dx*.83,py+dy*.85);c.rotate(p.roll+.08*turn);
  const shade=c.createLinearGradient(0,-5,0,13);shade.addColorStop(0,'#72314473');shade.addColorStop(.75,'#84304529');shade.addColorStop(1,'#99444100');
  c.fillStyle=shade;c.beginPath();c.moveTo(-52,-40);c.lineTo(52,-40);c.lineTo(52,-8);
  c.quadraticCurveTo(10,11,2,11);c.quadraticCurveTo(-9,12,-52,-9);c.globalAlpha=.46;c.fill();
  c.globalAlpha=.32;
  for(let i=1;i<=4;i++){c.translate(0,.8);c.fill()}
  c.restore();
  place();
  const img=skin(p,lid,open,smile,surprised);
  const gl2=!!(gl&&detail.begin());
  drawLayer(img,warp.face,80,96,gl2);drawLayer(parts.locks,warp.front,56,38,gl2);
  if(gl2)detail.flush();
  c.restore()
 }
 return {render,pieces:()=>{init();return parts}}
})();
function aoiFace(bl,m,gpu){Aoi18.render(bl,m,gpu)}


