// Re-use Minto's separate face parts at the scale of the character sheet.
// The crown is pinned. The two sides and the back share boundary vertices.
let portrait=null,kohakuPortrait=null;
// Local coordinates follow the left eye in the Mint & Kohaku portraits.
// Deform the eyelids, never the iris. Both lids share their endpoints and
// converge on one curve, so a half-blink cannot show two sets of lashes.
function portraitEye(g,kind,side,blink,smile,surprised,draw){
 const b=ease(blink/.92),open=1-b;
 const seam=594-75*smile-31*open*(1-smile);
 const outer=559+(2+14*smile)*b,inner=572+(-5+6*smile)*b;
 const a=(surprised?512:520)*open+seam*b,d=(surprised?516:524)*open+seam*b;
 const lowA=621*open+seam*b,lowD=626*open+seam*b;
 const top=new Path2D();top.moveTo(360,outer);top.bezierCurveTo(395,a,452,d,501,inner);
 const gap=new Path2D(top);gap.bezierCurveTo(452,lowD,395,lowA,360,outer);gap.closePath();
 g.save();
 if(side>0){g.translate(1125,0);g.scale(-1,1)}
 if(kind==='iris'||kind==='sclera'){
  if(open>0){
   g.clip(gap);
   if(kind==='iris'){
    if(side>0){g.translate(1125,0);g.scale(-1,1)}
    draw();
    g.globalAlpha*=ease((b-.48)/.48);g.fillStyle='#32172a';g.fillRect(305,490,520,150)
   }else{
    const shade=g.createLinearGradient(0,(a+d)*.38+(outer+inner)*.12,0,604);
    shade.addColorStop(0,'#bcafc5');shade.addColorStop(.63,'#f3edf7');shade.addColorStop(1,'#fffafb');
    g.fillStyle=shade;g.fillRect(350,495,160,135)
   }
  }
 }else{
  const wing=new Path2D(top);
  wing.bezierCurveTo(452,d-6-4*open,395,a-10-19*open,356,outer-12-10*open);
  wing.quadraticCurveTo(342,outer-9-6*open,339-27*open,outer-19-9*open);
  wing.quadraticCurveTo(345,outer-3,360,outer+3);
  wing.closePath();
  const ink=g.createLinearGradient(359,0,500,0);
  ink.addColorStop(0,'#220f22');ink.addColorStop(.35,'#2d1126');ink.addColorStop(.55,'#583249');ink.addColorStop(1,'#32172a');
  g.fillStyle=ink;g.fill(wing);g.strokeStyle='#32172a';g.lineWidth=1.6+2*b;g.stroke(top);
  // Base each tuft on the moving lash rather than a second lid image.
  for(const t of [.06,.18,.31]){
   const r=1-t,x=360*r**3+3*395*t*r*r+3*452*t*t*r+501*t**3;
   const y=outer*r**3+3*a*t*r*r+3*d*t*t*r+inner*t**3;
   const h=(1.14-t)*open;
   g.beginPath();g.moveTo(x-3,y-4);
   g.quadraticCurveTo(x-6,y-9,x-9-13*h,y-10-37*h);
   g.quadraticCurveTo(x-5,y-9-9*h,x+13,y-5);g.fill()
  }
  if(open>0){
   g.globalAlpha*=open;
   g.strokeStyle='#803d48';g.lineWidth=2.5;
   g.beginPath();g.moveTo(360,outer);g.bezierCurveTo(395,lowA,452,lowD,501,inner);g.stroke();
   g.fillStyle='#642338';
   for(const t of [.14,.28,.42]){
    const r=1-t,x=360*r**3+3*395*t*r*r+3*452*t*t*r+501*t**3;
    const y=outer*r**3+3*lowA*t*r*r+3*lowD*t*t*r+inner*t**3;
    g.beginPath();g.moveTo(x-4,y-3);g.quadraticCurveTo(x-4,y,x-10,y+5);
    g.lineTo(x+4,y+2);g.fill()
   }
   g.translate(0,-31);g.globalAlpha*=.55;g.lineWidth=2;g.stroke(top)
  }
 }
 g.restore()
}

function preparePortrait(overrides=null){
 const parts=Object.fromEntries(s.list.map(o=>[o.id,o]));
 if(!['front','back','skin','iris_L','iris_R','mouth','open'].every(k=>parts[k]&&images.has(parts[k].url)))return null;
 const panel=(w,h)=>{const el=document.createElement('canvas');el.width=w;el.height=h;return el};
 const face=panel(672,688),ink=face.getContext('2d');
 const bangs=panel(1122,934),surface=panel(930,792);
 function draw(g,id,x=0,y=0){
  const piece=parts[id];if(!piece||!piece.show)return;
  if(overrides&&Object.prototype.hasOwnProperty.call(overrides,id)&&!overrides[id])return;
  const im=(overrides&&overrides[id])||images.get(piece.url);if(!im)return;
  g.save();g.globalAlpha*=piece.alpha/100;g.drawImage(im,piece.x+piece.dx+x,piece.y+piece.dy+y,piece.width,piece.height);g.restore()
 }
 const front=bangs.getContext('2d');draw(front,'front');draw(front,'star');
 const rear=panel(1122,934);draw(rear.getContext('2d'),'back');
 function faceParts(bl,m,p){
  const g=ink;g.setTransform(1,0,0,1,-225,-208);g.clearRect(225,208,672,688);
  draw(g,'skin');
  const smile=s.face===1?1:bound(p.joy??B.eyeJoy??(B.smile?1:0));
  const surprised=s.face===2;
  for(const side of [-1,1]){
   const k=side>0?'_R':'_L';
   const squeeze=bound(bl*1.08);
   const center=side<0?432:693;
   g.save();g.translate(center,565);g.rotate(side*(.034*B.bow-.026*m)+.031*p.yaw);g.translate(-center,-565);
   draw(g,'brow'+k,2*p.yaw,(surprised?-20:0)+5*squeeze-5*m+side*p.roll*19+2*p.nod);
   g.restore();
   for(const kind of ['sclera','iris',bl>=.92?(smile>.5?'smile':'closed'):'lashes']){
    const part=parts[kind+k];if(!part?.show)continue;
    g.save();
    if(kind!=='iris'){g.globalAlpha=part.alpha/100;g.translate(part.dx,part.dy)}
    portraitEye(g,kind,side,bl,smile,surprised,()=>{
     draw(g,'iris'+k,18*p.eye+(p.slosh||0)*.42+(p.eyeJiggleX||0)*1.2,
       bound(9*p.nod+(p.eyeV??v)*8+(p.eyeJiggleY||0),-13,13))
    });
    g.restore()
   }
  }
  const opening=ease((m-.025)/.105);
  if(opening<1){g.save();g.globalAlpha=1-opening;draw(g,'mouth');g.restore()}
  if(opening>0){
   const [width,height]=vtVowelPose(p.vowel,surprised);
   g.save();g.globalAlpha=opening;g.translate(564,735);
   g.scale(width/.54,(.10+1.04*m)*height/.64);
   g.translate(-564,-735);draw(g,'open');g.restore()
  }
 }
 // The silhouette is inside the alpha texture. Multisampling the outer
 // rectangle adds a resolve pass to both draws without smoothing the hair.
 const gl=surface.getContext('webgl',{alpha:true,antialias:false,depth:false,premultipliedAlpha:true});
 let render;
 if(gl){
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,'attribute vec4 vertex;varying vec2 uv;void main(){gl_Position=vec4((vertex.x-561.)/620.,1.-vertex.y/528.,0.,1.);uv=vertex.zw;}'],[gl.FRAGMENT_SHADER,'precision mediump float;uniform sampler2D layer;varying vec2 uv;void main(){gl_FragColor=texture2D(layer,uv);}']]){
   const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);gl.attachShader(program,sh)
  }
  gl.linkProgram(program);
  if(gl.getProgramParameter(program,gl.LINK_STATUS)){
   gl.useProgram(program);
   const cols=39,rows=36,A=new Float32Array(cols*rows*4),idx=[],tex=new Map();
   for(let j=0;j<rows-1;j++)for(let i=0;i<cols-1;i++){
    let n=j*cols+i;idx.push(n,n+1,n+cols,n+cols,n+1,n+cols+1)
   }
   gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
   const loc=gl.getAttribLocation(program,'vertex');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,4,gl.FLOAT,false,0,0);
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(idx),gl.STATIC_DRAW);
   gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
   gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
   for(const layer of [rear,face,bangs]){
    const o=gl.createTexture();tex.set(layer,o);gl.bindTexture(gl.TEXTURE_2D,o);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,layer)
   }
   function mesh(layer,p){
    gl.bindTexture(gl.TEXTURE_2D,tex.get(layer));
    const skin=layer===face;
    if(skin)gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,layer);
    let ptr=0;
    for(let j=0;j<rows;j++){
     const h=j/(rows-1),y=h*layer.height+(skin?208:0);
     const mid=ease((y-300)/340),end=ease((y-520)/360);
     for(let i=0;i<cols;i++){
      const q=i/(cols-1),x=q*layer.width+(skin?225:0),d=x-561,ax=Math.abs(d);
      // Unified spherical crown dome shared by face, bangs & back hair so upper head never dents on yaw/pitch.
      const uDome=Math.min(1,ax/385);
      const dome=1-ease((uDome-.15)/.83);
      const vTop=ease((y-75)/240);
      const crownX=p.yaw*(48*dome*(.36+.64*vTop))-d*.016*p.yaw*p.yaw*dome;
      const crownY=p.nod*(31*dome*(.36+.64*vTop))-.012*p.yaw*d*dome;
      let dx=crownX,dy=crownY;
      if(skin){
       // Subtle nose/cheek relief only in lower-mid face, blending seamlessly into the dome.
       const cheekDepth=Math.max(0,1-(d/240)**2-((y-625)/240)**2);
       dx+=p.yaw*12*cheekDepth;
       dy+=p.nod*7*cheekDepth;
      }else{
       const isRear=layer===rear;
       const strand=ease((ax-115)/215);
       const fringe=isRear?0:ease((y-280)/200)*(1-end)*(1-strand);
       const side=mid*(1-end)*p.mid+end*p.end;
       const backW=mid*(1-end)*p.rear+end*p.back;
       const weight=ease((ax-55)/195);
       const drift=(weight*side+(1-weight)*backW)*(1-.62*fringe)+fringe*p.bangs;
       const fan=bound(d/210,-1,1)*p.fan*end;
       // Ahoge bounce at very top crown (y < 145)
       const ahoge=overrides&&!isRear?(1-ease((y-55)/95))*(1-ease((ax-35)/110)):0;
       const extraDepth=isRear?(-14*end*dome):(fringe*10*dome);
       dx+=3.9*(drift+fan)+p.yaw*extraDepth+ahoge*(p.accSwing||0)*2.1;
       dy+=3.8*(p.fall*(.22*mid+.78*end)+.20*end*side*bound(d/280,-1,1))
          +ahoge*(p.accBounce||0)*1.3;
      }
      A[ptr++]=x+dx;A[ptr++]=y+dy;A[ptr++]=q;A[ptr++]=h
     }
    }
    gl.bufferData(gl.ARRAY_BUFFER,A,gl.DYNAMIC_DRAW);gl.drawElements(gl.TRIANGLES,idx.length,gl.UNSIGNED_SHORT,0)
   }
   render=(back,p)=>{
    gl.clear(gl.COLOR_BUFFER_BIT);
    if(back)mesh(rear,p);else{mesh(face,p);mesh(bangs,p)}
    c.drawImage(surface,-59,0,1240,1056)
   }
  }
 }
 return (back,bl,m,p)=>{
  if(!back)faceParts(bl,m,p);
  if(render&&!gl.isContextLost()){render(back,p);return}
  // Canvas-only mode preserves the separate eyes and mouth.
  if(!back)c.drawImage(face,225+19*p.yaw,208+11*p.nod);
  const img=back?rear:bangs;
  const row=y=>{
   const m=ease((y-210)/390),w=ease((y-460)/407);
   const mid=.76*p.mid+.24*p.rear,tip=.76*p.end+.24*p.back;
   return [3.78*(mid*m*(1-w)+tip*w+p.bangs*.29*m*(1-w))+15*p.yaw*m,
           y+3.78*p.fall*(.21*m+.79*w)]
  };
  for(let y=0;y<img.height;y+=8){
   const a=row(y),b=row(y+8),h=Math.min(8.4,img.height-y);
   c.save();c.transform(1,0,(b[0]-a[0])/8,(b[1]-a[1])/8,a[0],a[1]);
   c.drawImage(img,0,y,img.width,h,0,0,img.width,h);c.restore()
  }
 }
}
function paintPortrait(bl,m,angle){
 const active=amber()&&kohakuPortrait?kohakuPortrait:portrait;
 if(!active){flatPortrait(bl,m,angle);return}
 const p=stance,isK=amber();
 const chinBase=sheetPoint(217,isK?245:244),collarBase=sheetPoint(217,isK?270:274);
 const scaleX=.268,scaleY=(isK?.274:.276)*(1-.073*B.bow-.022*B.nod);
 const pivotX=chinBase.x+p.leadX+28*Math.sin(p.roll);
 const pivotY=chinBase.y+p.leadY;
 const part=back=>{
  c.save();c.translate(pivotX,pivotY);c.rotate(p.roll);c.scale(scaleX,scaleY);c.translate(-561,-867);
  c.imageSmoothingQuality='high';active(back,bl,m,p);c.restore()
 };
 part(true);
 // Slim natural neck connecting the jaw pivot cleanly into the collar.
 const nh=isK?16:17;
 const l=sheetPoint(217-nh-2,isK?270:274),r=sheetPoint(217+nh+2,isK?270:274);
 const shadow=c.createLinearGradient(collarBase.x,pivotY-32,collarBase.x,collarBase.y+6);
 shadow.addColorStop(0,'#a36060');shadow.addColorStop(.65,'#dfb09f');shadow.addColorStop(1,'#f8d3c2');
 c.save();c.beginPath();c.moveTo(l.x,l.y);c.quadraticCurveTo(collarBase.x,collarBase.y+5,r.x,r.y);
 c.quadraticCurveTo(r.x-3,(collarBase.y+pivotY)*.5,pivotX+nh,pivotY-32);
 c.lineTo(pivotX-nh,pivotY-32);c.quadraticCurveTo(l.x+3,(collarBase.y+pivotY)*.5,l.x,l.y);
 c.fillStyle=shadow;c.fill();c.strokeStyle='#8a5550';c.lineWidth=.9;c.stroke();c.restore();
 part(false)
}

function flatPortrait(bl,m,angle){
 const neck=sheetPoint(218,244);
 const tilt=angle*.66+B.tilt*.68+stance.bank*.52;
 c.save();c.translate(neck.x,neck.y);c.rotate(tilt);
 c.transform(1,0,-B.look*.029,1-.12*B.bow-.038*B.nod,B.headX*.12,Math.max(-3,B.headY*.19));
 c.translate(-218,-244);
 paintHair();
 paintBlink(bl);
 if(m>.10){
  c.fillStyle='#833e4b';c.beginPath();c.moveTo(202,201);
  c.quadraticCurveTo(217,207-m*7,230,201);
  c.quadraticCurveTo(216,210+m*14,202,201);c.fill();
  if(m>.45){c.fillStyle='#ec918c';c.beginPath();c.ellipse(216,205+m*4,6*m,2*m,0,0,2*Math.PI);c.fill()}
 }
 c.restore()
}
