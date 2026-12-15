function sleevePose(state,dt){
 state.waveFollow=0;state.waveSwing=0;state.wavePalm=0;state.palmIndex=-1;
 const elapsed=t-exerciseStart-(state.side>0?.075:0),manual=elapsed<3.4&&armExercise;
 const auto=s.playDemo&&!feed&&t-start>2.8;
 const clock=autoClock%15,third=clock>=4&&clock<7.3,fourth=clock>=9.5&&clock<12.8;
 const extend=manual?(armExercise==='reach'?bump(elapsed,0,.75,2.25,3.3):0):auto&&third?bump(clock-4,0,.75,2.25,3.3):0;
 const fold=manual?(armExercise==='fold'?bump(elapsed,0,.74,2.15,3.25):0):auto&&fourth?bump(clock-9.5,0,.74,2.15,3.25):0;
 const waveTime=t-start<2.7&&action===4?t-start:auto?clock-.22:-5;
 const wave=!manual&&state.side<0?bump(waveTime,0,.6,1.93,2.58):0;
 const idle=s.body*.001*Math.sin(t*1.3+state.side*.7);
 let upper=.13+idle+wave*.96+extend*(state.side>0?1.33:1.38)+fold*(state.side>0?.75:.80);
 let bend=-.13+wave*(1.69+.19*Math.sin(waveTime*9))+extend*(state.side>0?.095:.14)-fold*(state.side>0?2.43:2.52);
 let wrist=-.12*extend+wave*.25*Math.sin(waveTime*9-.7)-fold*.13,us=1,fs=1;
 if(s.sheetModel!==false&&!split){
  const name=manual?armExercise:waveTime>=0&&waveTime<=2.7?'wave':auto&&third?'reach':auto&&fourth?'fold':'';
  const when=manual?elapsed:name==='wave'?waveTime:clock-(name==='reach'?4:9.5)-(state.side>0?.09:0);
  if(name==='wave'&&state.side<0&&(!feed||reviewStart!==null)){
   const envelope=bump(when,.49,.72,2.19,2.43);
   state.waveSwing=envelope*Math.sin((when-.70)*Math.PI*2/.53);
   state.waveFollow=envelope*Math.sin((when-.70)*Math.PI*2/.53-.70);state.waveTime=when;state.wavePalm=bump(when,.26,.64,2.17,2.69);
  }
  const [lift,flex,turn]=sheetGesture(state,name,when);
  const liveIdle=!name&&!manual&&reviewStart===null&&!helloNow&&!blue()?1:0;
  const br=spr.air?.x||0;
  const breathArm=liveIdle*(.018*br+.014*Math.sin(t*1.65+state.side*.9));
  const breathElbow=liveIdle*(.026*Math.sin(t*1.65-.55+state.side*.8)-.018*br);
  const breathWrist=liveIdle*(.048*Math.sin(t*1.65-1.15+state.side*.8));
  upper=.13+lift+idle*.30+breathArm+.51*B.flight+.06*B.crouch;
  // Forward rotation shortens the forearm projection without thinning the cuff.
  if(name==='fold')fs=1-.33*bump(when,.48,1.08,2.18,2.90);
  if(name==='raise'&&(!feed||reviewStart!==null)){
   const open=bump(when,.79,1.34,2.07,2.77);
   // Aoi interpolates the palm mesh continuously. The original sprite atlas
   // still uses discrete poses.
   if(open>0)state.palmIndex=10+(blue()?open*7:Math.round(open*7));
  }
  bend=-.13+flex+idle*.12+breathElbow+.29*B.flight+.13*B.crouch;
  wrist=turn+breathWrist-.09*B.flight;
 }
 // Use the same wave chain for the greeting, the normal action and the full review.
 if(blue()&&s.sheetModel!==false&&!split&&state.side<0&&!manual&&(helloNow||waveTime>=0&&waveTime<=2.7)){
  const a=helloNow||aoiWave19(waveTime);
  upper=a.upper+idle*.30;bend=a.bend+idle*.12;wrist=a.wrist;fs=a.fore;
  state.waveTime=a.waveT;state.wavePalm=a.openHand;state.waveSwing=a.sweep;state.waveFollow=a.follow;
 }
 if(helloNow&&state.side>0){
  upper+=.063*helloNow.shoulder-.04*helloNow.bow;
  bend-=.078*helloNow.shoulder+.06*helloNow.bow;
  wrist+=.038*helloNow.shoulder
 }
 const tracked=feed&&bodyTarget&&performance.now()-lastBodyAt<420;
 const observed=!touchTest&&reviewStart===null&&tracked&&(state.side>0?bodyTarget.left:bodyTarget.right);
 if(observed?.upperValid){
  upper=observed.upper;us=observed.upperScale;
  if(observed.foreValid){bend=observed.bend;fs=observed.foreScale}
  else{bend=-.15;wrist=0}
 }
 driveArm(state,'upper',upper,dt,13,true);
 driveArm(state,'bend',bound(bend,-2.57,2.57),dt,15);
 driveArm(state,'wrist',bound(wrist-.035*(state.velocity.bend||0),-.55,.55),dt,12);
 driveArm(state,'upperScale',us,dt,11);
 driveArm(state,'foreScale',fs,dt,12);
}
function shoulderSocket(side){
 const torso=s.list.find(p=>p.id==='body');
 const anchor={x:561+side*305,y:1070};
 const scaleY=1-.00045*B.y,roll=B.roll*.61;
 const relX=anchor.x-561,relY=(anchor.y-1750)*scaleY;
 return {x:561+B.x*.36+relX*Math.cos(roll)-relY*Math.sin(roll)+(torso?.dx||0),
 y:1750+B.y*.62+relX*Math.sin(roll)+relY*Math.cos(roll)-B.rise*.35+(torso?.dy||0)};
}
function armChain(state){
 const S=shoulderSocket(state.side);
 // Scapular elevation increases as the upper arm lifts away from the side.
 const shrug=18*(1-Math.cos(state.upper));
 S.x+=state.side*shrug*.22;
 S.y-=shrug;
 function endpoint(p,length,a){return {x:p.x+state.side*length*Math.sin(a),y:p.y+length*Math.cos(a)}}
 const E=endpoint(S,upperLength*state.upperScale,state.upper);
 const W=endpoint(E,foreLength*state.foreScale,state.upper+state.bend);
 return {S,E,W}
}
function inSegment(start,end,side,paint){
 c.save();c.translate(start.x,start.y);c.scale(side,1);
 const dx=(end.x-start.x)*side,dy=end.y-start.y;
 c.rotate(-Math.atan2(dx,dy));paint(Math.hypot(dx,dy));c.restore()
}
// The source image runs from shoulder cap to fingertips. Its elbow, cuff and wrist
// stay registered in texture space while the joint chain moves underneath.
let sleeveRaster;
const armSpace={left:-1270,top:-430,width:3662,height:3190};
function sleeveVertices(state,layer,firstRow,lastRow){
 const {S,E,W}=armChain(state),side=state.side;
 const A=state.upper,F=A+state.bend,H=F+state.wrist;
 const ray=a=>({x:side*Math.sin(a),y:Math.cos(a)});
 const angles=[A,F,H],dirs=angles.map(ray),pivots=[S,E,W];
 const elbow=upperLength*state.upperScale,wrist=elbow+foreLength*state.foreScale;
 const bands=[0,elbow,wrist],blend=(a,b,q)=>a+(b-a)*q;
 function sample(y){
  let d=y<925?(y-192)*elbow/(925-192):y<1703?elbow+(y-925)*(wrist-elbow)/(1703-925):wrist+(y-1703)*.50;
  let segment=d<elbow?0:d<wrist?1:2,angle=angles[segment],p=pivots[segment],r=dirs[segment];
  let x=p.x+(d-bands[segment])*r.x,cy=p.y+(d-bands[segment])*r.y;
  for(const [joint,radius] of [[1,Math.min(100,.32*elbow,.32*(wrist-elbow))],[2,34]]){
   const offset=d-bands[joint];if(Math.abs(offset)>=radius)continue;
   const q=(offset+radius)/(2*radius),before=dirs[joint-1],after=dirs[joint],center=pivots[joint];
   // Quadratic centreline has a continuous tangent at both ends of the bend.
   x=center.x-radius*(1-q)**2*before.x+radius*q*q*after.x;
   cy=center.y-radius*(1-q)**2*before.y+radius*q*q*after.y;
   angle=Math.atan2(blend(before.x,after.x,q)*side,blend(before.y,after.y,q));
  }
  const scale=.51-.065*Math.min(1,Math.max(0,y/1703));const normal={x:side*Math.cos(angle),y:-Math.sin(angle)};
  return [0,1].map(u=>{const off=(u*724-350)*scale;return [x+off*normal.x+layer.dx,cy+off*normal.y+layer.dy,u,y/2172]})
 }
 const vertices=[];let prev=sample(firstRow);
 const rows=Math.ceil((lastRow-firstRow)/55);
 for(let i=1;i<=rows;i++){
  const next=sample(firstRow+(lastRow-firstRow)*i/rows);
  for(const pt of [prev[0],prev[1],next[0],next[0],prev[1],next[1]])vertices.push(...pt);
  prev=next
 }
 return new Float32Array(vertices)
}
function makeSleeveRaster(){
 const surface=document.createElement('canvas');surface.width=1831;surface.height=1595;
 const gl=surface.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true});
 if(!gl)return null;
 const program=gl.createProgram();
 for(const [type,src] of [[gl.VERTEX_SHADER,'attribute vec4 vertex;varying vec2 uv;void main(){uv=vertex.zw;gl_Position=vec4((vertex.x+1270.)/3662.*2.-1.,1.-(vertex.y+430.)/3190.*2.,0.,1.);}'],[gl.FRAGMENT_SHADER,'precision mediump float;varying vec2 uv;uniform sampler2D cloth;void main(){gl_FragColor=texture2D(cloth,uv);}']]){
 const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);gl.attachShader(program,shader)
 }
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
 gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
 const attr=gl.getAttribLocation(program,'vertex');gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,4,gl.FLOAT,false,0,0);
 const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
 for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
 for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
 let previousImage=null;
 return (img,verts)=>{
 if(gl.isContextLost())return false;
 if(previousImage!==img){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);previousImage=img}
 gl.clear(gl.COLOR_BUFFER_BIT);gl.bufferData(gl.ARRAY_BUFFER,verts,gl.STREAM_DRAW);gl.drawArrays(gl.TRIANGLES,0,verts.length/4);
 c.drawImage(surface,armSpace.left,armSpace.top,armSpace.width,armSpace.height);return true
 }
}
function drawSleeveMesh(img,verts){
 if(sleeveRaster===undefined)sleeveRaster=makeSleeveRaster();
 if(sleeveRaster&&sleeveRaster(img,verts))return;
 // Strip-wise Canvas fallback for browsers without WebGL.
 for(let n=0;n<verts.length;n+=24){
  const [x,y,,v,x2,y2,,,xn,yn,,vn]=verts.subarray(n,n+12);
  const height=(vn-v)*img.height;if(height<=0)continue;
  c.save();c.transform((x2-x)/img.width,(y2-y)/img.width,(xn-x)/height,(yn-y)/height,x,y);
  c.drawImage(img,0,v*img.height,img.width,height,0,0,img.width,height+.5);c.restore()
 }
}
function renderSleeves(pass){
 const layer=s.list.find(p=>p.id==='upperSleeve'),lower=s.list.find(p=>p.id==='waveArm');
 if(!layer||!lower)return;
 for(const state of armStates){
  // The shoulder sits behind the collar. Bent forearms can pass in front of the vest.
  const edge=925;
  const waveTime=(action===4&&t-start<2.7)?t-start:(s.playDemo&&!feed&&t-start>2.8?autoClock%15-.22:-10);
  const palm=pass==='lower'&&state.side<0&&waveTime>.35&&waveTime<2.04&&!feed&&!(armExercise&&t-exerciseStart<3.4);
  if(palm&&lower.show){
   const {E,W}=armChain(state);
   c.save();c.globalAlpha*=lower.alpha/100;c.translate(lower.dx,lower.dy);
   inSegment(E,W,state.side,length=>{c.translate(0,length);c.rotate(-state.wrist);c.scale(-.32,-.32);c.translate(-490,-700);c.clip(outline);c.drawImage(images.get(lower.url),0,0)});
   c.restore()
  }
  const data=pass==='upper'?layer:lower;if(!data.show)continue;
  const fromRow=pass==='upper'?0:edge,end=pass==='upper'?edge:(palm?1714:2172);
  const verts=sleeveVertices(state,data,fromRow,end),img=images.get(layer.url);
  c.save();c.globalAlpha*=data.alpha/100;drawSleeveMesh(img,verts);c.restore()
 }
}
function drawJointGuide(){
 for(const a of armStates){
  const {S,E,W}=armChain(a);c.save();c.lineWidth=5;c.strokeStyle='#096962';c.beginPath();c.moveTo(S.x,S.y);c.lineTo(E.x,E.y);c.lineTo(W.x,W.y);c.stroke();
  for(const [pt,color] of [[S,'#80f4db'],[E,'#ffc46a'],[W,'#be9aff']]){c.beginPath();c.arc(pt.x,pt.y,13,0,Math.PI*2);c.fillStyle=color;c.fill();c.stroke()}
  c.restore()
 }
}
function testArm(which){
 s.bust=false;stopReview();leavePose();armExercise=which;exerciseStart=t;start=-20;action=0;ui()
}
function arm(im,opposite=false){
 const elevation=opposite?B.otherHand:B.hand,angle=opposite?B.otherAngle:B.inputAngle
 if(opposite){c.translate(1122,0);c.scale(-1,1)}
 let edge=561-701*cv.width/Math.min(cv.height,cv.width*1.25)/(.91*s.zoom);let slide=Math.max(0,edge+122);c.translate(212+slide*.7+B.x*.19,1500+B.y*.33+860*(1-elevation))
 c.rotate(-.092-.16*(1-elevation)+(opposite?0:B.wave*.124)+angle*.34)
 c.scale(.54,.54);c.translate(-485,-1536)
 c.save();c.translate(492,679);c.rotate((opposite?0:B.wrist*.205)+angle*.18);c.translate(-492,-679);c.clip(outline);c.drawImage(im,0,0);c.restore()
 c.clip(sleevePath);c.drawImage(im,0,0)
}

let mesh,autoClock=0,split=0,lag=0,lagV=0
function createMesh(){
 let surface=document.createElement('canvas');surface.width=720;surface.height=900
 const gl=surface.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false})
 if(!gl)return null
 let p=gl.createProgram(),cache=new WeakMap()
 function shader(type,code){let a=gl.createShader(type);gl.shaderSource(a,code);gl.compileShader(a);if(!gl.getShaderParameter(a,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(a));gl.attachShader(p,a)}
 shader(gl.VERTEX_SHADER,`attribute vec2 pos; varying vec2 uv; uniform vec4 motion; uniform vec4 spine; uniform float lean;
 void main(){uv=pos;vec2 pt=pos;
 float x=pos.x-.5,y=pos.y;
 float mask=max(0.,1.-pow(abs(x)*3.7,2.)-pow(abs(y-.41)*3.9,2.));
 if(motion.w==2.){
 float bind=1.-smoothstep(.56,1.,y);
 float edge=1.-smoothstep(.37,.50,abs(x));
 float shoulder=smoothstep(.09,.33,abs(x))*(1.-smoothstep(.8,1.,y));
 float yaw=spine.x*.45+motion.x*.035;
 pt.x+=edge*(spine.x*bind+yaw*(.25-x*x)*sin((y-.56)*7.)+x*lean*.10*bind);
 pt.y+=bind*spine.y+shoulder*(-spine.w+x*spine.z*.80)-lean*.025*shoulder;
 }else if(motion.w==0.){
 pt.x+=motion.x*(.005+.022*mask);
 pt.y+=motion.y*(.003+.012*mask);
 }else{
 float factor=smoothstep(.19,.65,y);
 pt.x+=motion.x*.009*motion.w+motion.z*factor*(.016+.018*abs(x))+.008*motion.x*mask;
 pt.y+=motion.y*.007*motion.w+motion.z*factor*x*.024;
 }
 gl_Position=vec4(pt.x*2.-1.,1.-2.*pt.y,0.,1.);}`)
 shader(gl.FRAGMENT_SHADER,'precision mediump float;varying vec2 uv;uniform sampler2D tex;void main(){gl_FragColor=texture2D(tex,uv);}')
 gl.linkProgram(p);gl.useProgram(p)
 let grid=[],N=32,M=40
 for(let j=0;j<M;j++)for(let i=0;i<N;i++)for(let [x,y] of [[0,0],[1,0],[0,1],[0,1],[1,0],[1,1]])grid.push((i+x)/N,(j+y)/M)
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(grid),gl.STATIC_DRAW)
 let loc=gl.getAttribLocation(p,'pos');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0)
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
 let uniform=gl.getUniformLocation(p,'motion'),spine=gl.getUniformLocation(p,'spine'),lean=gl.getUniformLocation(p,'lean')
 return (im,z,sway)=>{if(gl.isContextLost())return im
 let tex=cache.get(im)
 if(!tex){tex=gl.createTexture();cache.set(im,tex);gl.bindTexture(gl.TEXTURE_2D,tex)
 for(let k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im)}
 else gl.bindTexture(gl.TEXTURE_2D,tex)
 gl.uniform4f(spine,B.x/1122,B.y/1402,B.roll,B.rise/1402);gl.uniform1f(lean,B.lean);gl.uniform4f(uniform,u,v,sway,z);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,grid.length/2);return surface}
}
function renderMinto(bl,m,a,dt){
 const jointed=s.list.some(p=>p.id==='upperSleeve');
 if(jointed)for(const state of armStates)sleevePose(state,dt);
 if(mesh===undefined){try{mesh=createMesh()}catch{mesh=null}}
 let drift=s.wind*.01,force=(a*2+w*.46-B.torque*1.15-B.roll*3)*drift
 lagV+=(35*(force-lag)-6*lagV)*dt;lag+=lagV*dt
 let swing=bound(lag+drift*.22*Math.sin(t*2),-1.2,1.2)
 let spreadScale=Math.min(.62,.47*cv.width/cv.height);let amount=s.obs?0:split,shift=amount*260
 c.save();c.translate(561,675);c.scale(1-amount*(1-spreadScale),1-amount*(1-spreadScale));c.translate(-561,-675)
 for(let p of s.list){
 let id=p.id,k=id.split('_')[0],side=id.endsWith('_R')?1:-1
 if(id==='upperSleeve')continue;
 if(jointed&&id==='body'&&!split)renderSleeves('upper');
 if(!p.show)continue
 let close=bl>.84,smiling=s.face===1||B.smile
 if((k==='smile'&&!(close&&smiling))||(k==='closed'&&!(close&&!smiling))||(['sclera','iris','lashes'].includes(k)&&close)||(id==='mouth'&&m>.115)||(id==='open'&&m<=.115))continue
 let im=images.get(p.url)
 c.save();c.globalAlpha=p.alpha/100;c.translate(p.dx,p.dy)
 function pivot(x,y,r,sx=1,sy=1){c.translate(x,y);c.rotate(r);c.scale(sx,sy);c.translate(-x,-y)}
 if(id==='waveArm'&&jointed){if(!split)renderSleeves('lower');c.restore();continue}
 if(id==='waveArm'){if(!split){for(const side of [false,true])if((side?B.otherHand:B.hand)>.015){c.save();arm(im,side);c.restore()}}c.restore();continue}
 if(id!=='body'){
 c.translate(B.x+B.headX+11*u,B.y+B.headY+7*v);
 pivot(561,789,a+B.tilt,1+B.lean*.06,1-.055*B.down+.027*B.lean);
 if(jointed)pivot(561,865,0,.66,.66)
 }
 if(id==='body'&&jointed){
 c.translate(561+B.x*.36,1750+B.y*.62+shift*.72);c.rotate(B.roll*.61);c.scale(1,1-.00045*B.y);c.translate(-561,-1750);
 c.drawImage(im,151,740-B.rise*.35,820,1330+B.rise*.35);
 c.restore();continue
 }
 if(id==='body'){
 c.translate(0,shift*.72)
 if(mesh)im=mesh(im,2,0)
 else{c.translate(B.x,B.y);pivot(561,775,B.roll,1+.06*B.lean,1+(B.rise-B.y)/605)}
 }
 else if(['back','front','skin'].includes(id)){
 let z=id==='skin'?0:id==='back'?-1:1
 c.translate(shift*z*2.99,-shift*.48)
 if(z<0)pivot(561,473,0,.94,.986)
 if(mesh)im=mesh(im,z,z===1?swing:lag*.78)
 else if(z)pivot(561,330,-.035*swing*z)
 }else if(id==='star'){
 c.translate(shift*2.99+u*13,-shift*.48+v*9)
 pivot(762,401,.21*(lag-force)+.09*swing)
 }else{
 c.translate(u*(id==='mouth'||id==='open'?18:24),v*17-shift*.48)
 if(k==='brow'){c.translate(0,-(s.face===2?19:bl*5)-shift*.40-8*m+side*B.tilt*25);pivot(561+side*122,472,side*(.045*m+.055*bl))}
 if(['iris','sclera','lashes'].includes(k)){
 pivot(561,570,0,1,(1-bl*.96)*(s.face===2?1.1:1))
 if(k==='iris'){
 c.save();if(side===1){c.translate(1125,0);c.scale(-1,1)}
 c.clip(new Path2D('M360 549 Q435 500 501 577 Q495 608 456 605 Q382 624 360 549Z'))
 if(side===1){c.scale(-1,1);c.translate(-1125,0)}
 c.translate(12*u,8*v);c.drawImage(im,p.x,p.y);c.restore();c.restore();continue}
 }
 if(id==='open')pivot(564,736,0,s.face===2?.68:1,.24+m*.91)
 }
 c.drawImage(im,p.x,p.y,p.width,p.height);c.restore()
 }
 if(jointed&&skeletonView&&!split&&!s.obs)drawJointGuide();
 c.restore()
}
