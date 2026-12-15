// Meshes share a single display-sized render target. UVs stay in the original
// texture coordinate systems, even at high zoom. No intermediate sheet raster.
let detail, artHD,drawJoints;
const blue=()=>s.mint&&s.avatar==='aoi';
const amber=()=>s.mint&&s.avatar==='kohaku';
function makeDetail(){
 const surface=document.createElement('canvas');
 const opts={alpha:true,antialias:false,premultipliedAlpha:true,preserveDrawingBuffer:false,depth:false};
 const gl=surface.getContext('webgl2',opts)||surface.getContext('webgl',opts);
 if(!gl)return null;
 const levels=typeof gl.texStorage2D==='function';
 const program=gl.createProgram();
 for(const [type,source] of [
  [gl.VERTEX_SHADER,'attribute vec4 position;varying highp vec2 st;void main(){gl_Position=vec4(position.xy,0.,1.);st=position.zw;}'],
  [gl.FRAGMENT_SHADER,'precision highp float;varying highp vec2 st;uniform sampler2D asset;void main(){vec4 p=texture2D(asset,st);gl_FragColor=p/max(.985,p.a);}']]){
   const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))return null;
   gl.attachShader(program,shader)
 }
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
 gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
 const a=gl.getAttribLocation(program,'position');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,4,gl.FLOAT,false,0,0);
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 const textures=new Map(),panels=new Map();let matrix,sx,sy;
 surface.addEventListener('webglcontextlost',ev=>ev.preventDefault());
 surface.addEventListener('webglcontextrestored',()=>{detail=undefined});
 function begin(){
  if(gl.isContextLost())return false;
  const scale=Math.min(1,2304/Math.max(c.canvas.width,c.canvas.height));
  const width=Math.round(c.canvas.width*scale),height=Math.round(c.canvas.height*scale);
  if(width!==surface.width||height!==surface.height){surface.width=width;surface.height=height}
  gl.viewport(0,0,width,height);gl.clear(gl.COLOR_BUFFER_BIT);
  matrix=c.getTransform();sx=2/c.canvas.width;sy=2/c.canvas.height;return true
 }
 function draw(img,box,xc,yc,warp){
  let texture=textures.get(img);
  if(!texture){
   texture={id:gl.createTexture(),revision:-1};textures.set(img,texture);
   gl.bindTexture(gl.TEXTURE_2D,texture.id);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,levels?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   for(const w of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,w,gl.CLAMP_TO_EDGE)
  }else gl.bindTexture(gl.TEXTURE_2D,texture.id);
  if(texture.revision!==(img.stamp||0)){
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
   if(levels)gl.generateMipmap(gl.TEXTURE_2D);
   texture.revision=img.stamp||0
  }
  const dim=xc*4096+yc;
  let panel=panels.get(dim);
  if(!panel){
   const faces=[];
   for(let j=0;j<yc;j++)for(let i=0;i<xc;i++){
    const n=j*(xc+1)+i;
    faces.push(n,n+1,n+xc+1,n+xc+1,n+1,n+xc+2)
   }
   panel={data:new Float32Array((xc+1)*(yc+1)*4),count:faces.length,idx:gl.createBuffer()};
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,panel.idx);
   gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(faces),gl.STATIC_DRAW);
   panels.set(dim,panel)
  }else gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,panel.idx);
  let n=0; const d=panel.data,[x0,y0,w,h]=box;
  const m=matrix,ax=m.a*sx,bx=m.c*sx,tx=m.e*sx-1,ay=-m.b*sy,by=-m.d*sy,ty=1-m.f*sy;
  for(let j=0;j<=yc;j++){
   const y=y0+h*j/yc;
   for(let i=0;i<=xc;i++){
    const x=x0+w*i/xc,p=warp(x,y);
    d[n++]=ax*p.x+bx*p.y+tx;d[n++]=ay*p.x+by*p.y+ty;
    d[n++]=x/img.width;d[n++]=y/img.height
   }
  }
  gl.bufferData(gl.ARRAY_BUFFER,d,gl.DYNAMIC_DRAW);
  gl.drawElements(gl.TRIANGLES,panel.count,gl.UNSIGNED_SHORT,0)
 }
 function flush(){
  c.save();c.resetTransform();c.drawImage(surface,0,0,c.canvas.width,c.canvas.height);c.restore()
 }
 return {begin,draw,flush,gl}
}
// Composite the fallback in model space before any screen downsampling.
let stripPanel;
function stripStart(){
 if(!stripPanel){
  const board=document.createElement('canvas');board.width=1888;board.height=2260;
  stripPanel=board.getContext('2d');stripPanel.imageSmoothingQuality='medium'
 }
 stripPanel.resetTransform();stripPanel.clearRect(0,0,1888,2260);
 stripPanel.setTransform(1.25,0,0,1.25,672,400)
}
function drawStrips(img,[x,y,w,h],xc,yc,map){
 const g=stripPanel;
 // Local affine transforms follow both the bends in a sleeve and finger gaps.
 // Use small patches and overlap adjacent edges by one panel pixel.
 const cols=xc===64?16:Math.max(3,Math.ceil(xc/5)),rows=xc===64?40:Math.ceil(yc*.66);
 const dw=w/cols,dh=h/rows;
 const row=t=>Array.from({length:cols+1},(_,i)=>map(x+dw*i,t));
 let a=row(y);
 for(let j=0;j<rows;j++){
  const top=y+j*dh,b=row(top+dh);
  for(let i=0;i<cols;i++){
   const A=a[i],B=a[i+1],D=b[i],F=b[i+1];
   const ux=(B.x-A.x+F.x-D.x)/(2*dw),uy=(B.y-A.y+F.y-D.y)/(2*dw);
   const vx=(D.x-A.x+F.x-B.x)/(2*dh),vy=(D.y-A.y+F.y-B.y)/(2*dh);
   const padX=Math.min(dw*.45,.8/Math.max(.01,Math.hypot(ux,uy)));
   const padY=Math.min(dh*.45,.8/Math.max(.01,Math.hypot(vx,vy)));
   const l=i?padX:0,t=j?padY:0;
   const rw=dw+l+(i===cols-1?0:padX),rh=dh+t+(j===rows-1?0:padY);
   g.save();g.transform(ux,uy,vx,vy,(A.x+B.x+D.x+F.x)/4,(A.y+B.y+D.y+F.y)/4);
   g.drawImage(img,x+i*dw-l,top-t,rw,rh,-dw*.5-l,-dh*.5-t,rw,rh);g.restore()
  }
  a=b
 }
}
function stripFinish(){
 c.drawImage(stripPanel.canvas,-672/1.25,-400/1.25,1888/1.25,2260/1.25)
}
let textureMesh;
function wearHD(shirt){
 if(blue())return AoiRig.clothes(shirt);
 const torso=sheetPoint;{
  const isK=amber();
  const pants=isK&&artHD.kohakuPants?artHD.kohakuPants:artHD.pants;
  const jacket=isK&&artHD.kohakuJacket?artHD.kohakuJacket:artHD.jacket;
  if(!shirt){
   const pW=isK?.468:.465,pTop=isK?645:655,pH=1464-pTop;
   return textureMesh(pants,[215,10,596,1519],20,56,(x,y)=>torso(217+(x-512)*pW,pTop+(y-10)*pH/1519));
  }
  const jW=isK?.278:.302,jTop=isK?238:244,jH=isK?438:481;
  textureMesh(jacket,[80,55,864,1453],30,58,(x,y)=>{
   let wx=217+(x-512)*jW,wy=jTop+(y-55)*jH/1453;
   const p=stance;
   // Soft secondary bust bounce + breathing fullness + subtle hem sway
   const cy=jTop+jH*.34,cx=Math.abs(wx-217);
   const by=(wy-cy)/62,bx=(cx-38)/54,bustW=Math.exp(-(by*by+bx*bx));
   wx+=((p.bustX||0)*.9+(wx-217)*(p.bustScale||0)*1.3+(p.yaw||0)*4.2)*bustW;
   wy+=(p.bustY||0)*1.05*bustW;
   const hemW=ease((wy-(jTop+jH*.72))/(jH*.28));
   wx+=(p.skirtX||0)*.28*hemW;
   return torso(wx,wy)
  })
 }
}
function sleeveHD(side,state,map,fore){
 if(blue())return AoiRig.sleeve(side,state,map,fore);
 const isK=amber();
 const arm=isK&&artHD.kohakuArm?artHD.kohakuArm:artHD.arm;
 const sign=-side;
 // The same three joints drive the outer cloth and the separate palm, aligned to turnaround shoulders.
 const sX=isK?108:103,sY=isK?324:334,eX=isK?96:92,eY=isK?512:518,wX=isK?53:55,wY=isK?737:720;
 const topY=isK?305:316,spanY=wY-topY;
 const axis=y=>y<eY?sX+(eX-sX)*(y-sY)/(eY-sY):eX+(wX-eX)*Math.min(1,(y-eY)/(wY-eY));
 function pos(offset,y){return map(217+sign*(axis(y)-217+offset-2.5*bump(y,topY,sY,405,628)),y)}
 let spread=state.wavePalm||0;
 if(state.palmIndex>=0)spread=(state.palmIndex-10)/7;
 const roll=ease((spread-.04)/.79);
 if(roll>.27){
  const opening=ease((roll-.27)/.73);
  const fan=bound(opening*(.91+.09*(state.waveSwing||0)));
  textureMesh(artHD.open,[226,0,556,684],20,34,(x,y)=>{
   const t=(684-y)/684;
   const factor=(.97-.32*(1-opening))*(1-.34*(1-fan)*ease((t-.3)/.54));
   return pos((488-x)*.136*factor,wY-1+t*(108-4*(1-opening)))
  })
 }else{
  textureMesh(arm,[226,1716,242,456],14,28,(x,y)=>{
   const m=(y-1716)/456;
   return pos((x-344)*.205*(1-roll*1.45*ease(m/.43)),wY-2+114*m)
  })
 }
 {
  const baseW=isK?.193:.197,growW=isK?.031:.032;
  textureMesh(arm,fore?[155,747,413,969]:[155,0,413,1716],14,85,(x,y)=>{
   const t=y/1716;
   return pos((x-361+12*ease(t/.53))*(baseW+growW*ease((t-.14)/.30)),topY+spanY*t)
  })
 }
}
function paintHD(bl,m,a){
 if(isVTuber())return paintVTuber(bl,m,a);
 if(detail===undefined)detail=makeDetail();
 const gpu=detail&&detail.begin();
 textureMesh=gpu?detail.draw:drawStrips;drawJoints=[];if(!gpu)stripStart();
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 for(const state of armStates)drawArmhole(state);
 wearHD(false);
 for(const side of [-1,1])drawPrintArm(side);
 wearHD(true);
 for(const side of [-1,1])if(armStates[side<0?0:1].bend<-.55)drawPrintArm(side,true);
 if(gpu)detail.flush();else stripFinish();
 if(!labBodyPass){if(blue())aoiFace(bl,m,gpu);else paintPortrait(bl,m,a)}
 if(skeletonView&&!s.obs)for(const draw of drawJoints)draw()
}

