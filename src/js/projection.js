// Aoi 6.17 • head space is centred on the nose bridge. Texture points use
// 1254² artwork. The rest shape projects back to the measured 6.16 turnaround.
const AoiProject=(()=>{
 const rad=Math.PI/180;
 let plate;const buffers=[{},{}];
 function surface(p,b,m,vowel,smile,surprised){
  if(!plate)plate=AoiEyes.base(artHD.head);
  const layer=buffers[Number(!!labDrawing)];
  let {face,cache}=layer;
  if(!face){
   face=document.createElement('canvas');face.width=face.height=1254;face.stamp=1;layer.face=face
  }
  const gx=bound(p.eye*20-p.yaw*4+p.slosh*.43,-23,23);
  const gy=bound((p.eyeV||0)*10-5*p.nod,-11,11);
  const gleam=bound(-p.slosh*.4,-2.5,2.5);
  const key=[gx,gy,gleam,b*100,m*100,Number(smile),Number(surprised)].map(x=>Math.round(x*2)).join(',')+'|'+JSON.stringify(vowel);
  if(key===cache)return face;
  const g=face.getContext('2d');
  g.globalCompositeOperation='copy';g.drawImage(plate,0,0);g.globalCompositeOperation='source-over';
  for(const r of [false,true])AoiEyes.eye(g,r,b,gx,gy,gleam,smile,surprised);
  drawAoiLip(g,m,vowel,smile,surprised);
  layer.cache=key;face.stamp++;return face
 }
 function mesh(p,open=0,blink=0,surprised=false){
  const tx=bound(p.yaw,-1,1),ty=bound(p.nod,-1,1);
  // Project the live face around the neck. Most of a bow is already
  // carried by the torso and neck, so only a small extra pitch remains.
  const bow=bound(p.bowDepth||0);
  const a=tx*15*rad,b=(ty*10+bow*5.25)*rad;
  const C=Math.cos(a),S=Math.sin(a),T=Math.sin(b),U=Math.cos(b);
  const sign=Math.sign;
  const jaw=open*9;
  return function project(x,y){
   const d=x-627,r=Math.abs(d),side=sign(d);
   const X=d*(.916+.119*ease((r-237)/272));
   const Y=1175+(AoiRig.hairY(y)-174)*AoiRig.k/.208;
   const dy=Y-760;
   // Depth of the cranial dome, eye sockets, bridge, lips and jaw, all in
   // one coordinate system. The jaw blends to one arc before reaching its tip.
   const chin=ease((y-987)/179),taper=ease((y-817)/207);
   const hairTop=1-ease((y-385)/280);
   const zRoot=-38+72*ease((y-20)/340);
   const root=zRoot+(1-ease((r-150)/389))*235*ease((y-74)/382);
   const eyeBand=bump(y,480,681,811,932);
   const radius=348-63*taper+100*chin;
   const nx=Math.min(1.27,r/radius);
   const coord=nx*nx;
   const flatten=1-.66*chin;
   const plane=272+59*taper-60*chin;
   const z=plane-flatten*coord*(119+44*taper)+
    135*(1-ease((r-14)/158))*bump(y,753,870,921,1022)+
    24*(1-ease((r-32)/124))*bump(y,923,993,1040,1107);
   const sideLock=ease((r-(287-96*taper-85*chin))/(226-50*taper));
   const exterior=1-(1-sideLock)*(1-hairTop);
   const hair=(root*(.90+.10*hairTop)-85*ease((r-342)/182)-82*ease((y-675)/460));
   const Z=(1-exterior)*z+exterior*hair;
   // Perspective compression increases towards the far temple. Angles are
   // applied around the same pivot for both eyes, the lip contour and chin.
   const zi=Z*C-X*S;
   const depthDiff=zi-Z;
   const scale=1+depthDiff*.000162;
   const close=1-exterior;
   let xx=(X*C+Z*S)*scale;
   xx-=X*tx*tx*(.091*eyeBand+.025*taper)*(1-chin)*close;
   // Resolve pitch over a connected cheek, nose and jaw surface. The
   // tall, narrow relief used for yaw would push the nose into the lip.
   // This broader plane keeps the original chin outline under the mouth.
   let pitchZ=zi;
   if(p.liveFace&&T){
    const mask=ease((y-485)/251)*(1-ease((r-241)/112));
    const ridge=52*(1-ease((r-8)/180))*bump(y,708,876,910,1082);
    const mound=18*(1-ease(r/208))*bump(y,846,986,1041,1188);
    const oval=271-69*Math.min(1,r*r/(324*324));
    const depth=(oval+ridge+mound)*C-X*S;
    pitchZ+=mask*(depth-pitchZ)
   }
   let yy=760+(dy*U+pitchZ*T*.84)*scale;
   // Slide the painted parting over a round crown. The rim has little
   // parallax, so the silhouette retains its arc when viewed at a shallow angle.
   // Keep the brow on the eye plane and blend the sides into the bob.
   const dome=p.liveFace?1-ease((y-446-105*ease((r-204)/206))/239):0;
   if(dome&&(S||T)){
    // Radius of the main lock, fitted to the opaque silhouette. The
    // short flyaway above it turns with its root at the top of the head.
    const h=y<185?45+Math.max(0,y-85)**2/200:y-90;
    const radius=Math.sqrt(h*(820-.72*h));
    const rim=18+41*bound((519-y)/402);
    const peak=128+149*ease((y-104)/365);
    const u=r/radius; // radial fraction, 1 at the contour
    const relief=rim+(peak-rim)*(1-ease((u-.24)/.73));
    // The crescent is a solid clasp, mounted on the curved temple.
    const clasp=bump(d,126,252,373,492)*bump(y,337,425,561,667)*(1-ease((u-.81)/.16));
    const zClasp=115-.31*(d-306);
    const capX=X+S*(relief+clasp*(zClasp-relief));
    xx+=dome*(capX-xx);
    // The two jewel pins below the crescent share its rigid support.
    const pins=bump(d,211,306,424,506)*bump(y,471,525,634,731);
    xx+=pins*(X+S*zClasp-xx);
    // Pitch changes the visible top of the hair, but the edge remains
    // tangent to the skull, even when a turn and a nod overlap.
    const edge=dome*ease((u-.44)/.50);
    const rimY=28*ease((y-92)/529);
    yy+=edge*(760+dy*U+rimY*T*.84-yy)
   }
   yy+=jaw*ease((y-940)/215)*(1-ease((r-100)/155));
   // Skull carries the roots. Mid lengths and tips react to different
   // frequencies. The crescent and its pins move with the hair at the temple.
   const petal=ease((r-232)/176),tuft=1-ease((y-32)/110);
   const rear=ease((r-369)/174)+.26*ease((y-1003)/183)*(1-ease((r-230)/156));
   const end=ease((y-757)/432)*ease((r-137)/149);
   const fringe=bump(y,133,470,571,756)*(1-ease((r-144)/(p.liveFace?187:240)));
   const sway=(p.mid+(p.rear-p.mid)*rear)*petal*ease((y-232)/490)*(1-.86*dome);
   const tips=p.end+(p.back-p.end)*rear;
   const wind=(sway*(1-end)+tips*end+.78*p.bangs*fringe+tuft*(p.liveFace?1.12:2.2)*p.bangs);
   const free=petal*(1-.91*dome);
   const loose=bound(wind+side*p.fan*(end+.22*free),-16,16);
   xx+=3.55*loose;
   yy+=3.5*(p.fall*(.19*free+.66*end+.12*tuft)+loose*.17*side*free);
   yy+=(blink*6-open*5-(surprised?15:0))*bump(y,540,618,665,707)*bump(r,49,102,217,305);
   return {x:627+xx,y:yy}
  }
 }
 // Canvas-only fallback uses the same projection on a coarser grid.
 function raster(img,warp){
  const n=23,k=29,w=1254/n,h=1254/k;
  for(let j=0;j<k;j++)for(let i=0;i<n;i++){
   const x=i*w,y=j*h,A=warp(x,y),B=warp(x+w,y),D=warp(x,y+h),F=warp(x+w,y+h);
   const mx=(A.x+B.x+D.x+F.x)/4,my=(A.y+B.y+D.y+F.y)/4;
   c.save();c.translate(mx,my);
   c.transform((B.x-A.x+F.x-D.x)/(2*w),(B.y-A.y+F.y-D.y)/(2*w),(D.x-A.x+F.x-B.x)/(2*h),(D.y-A.y+F.y-B.y)/(2*h),0,0);
   c.drawImage(img,x-2,y-2,w+4,h+4,-w/2-2,-h/2-2,w+4,h+4);c.restore()
  }
 }
 function render(bl,m,gpu){
  const p=stance,base=sheetPoint(217,AoiRig.y(174));
  const px=base.x+p.leadX+21*Math.sin(p.roll),py=base.y+p.leadY*.65;
  const neck=sheetPoint(217,AoiRig.y(170));
  const nod=bound(p.nod,-1,1),turn=bound(p.yaw,-1,1);
  const smile=B.smile||s.face===1,surprised=s.face===2;
  const lid=bound(bl*1.03),open=bound(m);
  const warp=mesh(p,open,lid,surprised);
  const chin=warp(627,1175);
  const sy=.208*(1-.073*B.bow-.022*B.nod);
  const hx=(chin.x-627)*.218,hy=(chin.y-1175)*sy;
  const dx=hx*Math.cos(p.roll)-hy*Math.sin(p.roll),dy=hx*Math.sin(p.roll)+hy*Math.cos(p.roll);
  const tx=px+dx*.24,ty=py-42;
  c.save();
  c.beginPath();c.moveTo(tx-26,ty);c.lineTo(tx+26,ty);
  c.quadraticCurveTo(neck.x+24,neck.y+3,neck.x+26,neck.y+13);
  c.quadraticCurveTo(neck.x,neck.y+21,neck.x-26,neck.y+13);
  c.quadraticCurveTo(neck.x-24,neck.y+3,tx-26,ty);c.closePath();
  const shadow=c.createLinearGradient(px+dx,py+dy-17,neck.x,neck.y+21);
  shadow.addColorStop(0,'#a35b59');shadow.addColorStop(.73,'#eda58f');shadow.addColorStop(1,'#ffd4bf');
  c.fillStyle=shadow;c.fill();c.strokeStyle='#5b3745';c.lineWidth=.8;c.stroke();
  c.save();c.clip();c.translate(px+dx*.84,py+dy*.85);c.rotate(p.roll+.07*turn);
  c.fillStyle='rgba(130,52,63,'+(.22+.063*nod)+')';
  c.beginPath();c.moveTo(-51,-37);c.lineTo(47,-37);c.lineTo(46,-8);
  c.quadraticCurveTo(11,10,2,10);c.quadraticCurveTo(-9,11,-47,-7);c.fill();c.restore();
  c.translate(px,py);c.rotate(p.roll);c.scale(.218,sy);c.translate(-627,-1175);
  const img=surface(p,lid,open,p.vowel||'',smile,surprised);
  if(gpu&&detail.begin()){detail.draw(img,[0,0,1254,1254],76,88,warp);detail.flush()}
  else raster(img,warp);
  c.restore()
 }
 return {render,mesh}
})();
function aoiLegacy(bl,m,gpu){AoiProject.render(bl,m,gpu)}
