// Re-use Minto's separate face parts at the scale of the character sheet.
// The crown is pinned. The two sides and the back share boundary vertices.
let portrait=null;
function preparePortrait(){
 const parts=Object.fromEntries(s.list.map(o=>[o.id,o]));
 if(!['front','back','skin','iris_L','iris_R','mouth','open'].every(k=>parts[k]&&images.has(parts[k].url)))return null;
 const panel=(w,h)=>{const el=document.createElement('canvas');el.width=w;el.height=h;return el};
 const face=panel(672,688),ink=face.getContext('2d');
 const bangs=panel(1122,934),surface=panel(930,792);
 function draw(g,id,x=0,y=0){
  const piece=parts[id];if(!piece||!piece.show)return;
  const im=images.get(piece.url);if(!im)return;
  g.save();g.globalAlpha=piece.alpha/100;g.drawImage(im,piece.x+piece.dx+x,piece.y+piece.dy+y,piece.width,piece.height);g.restore()
 }
 const front=bangs.getContext('2d');draw(front,'front');draw(front,'star');
 const rear=panel(1122,934);draw(rear.getContext('2d'),'back');
 const maskL=new Path2D('M357 545 Q435 495 503 576 Q498 610 455 610 Q381 625 357 545Z');
 const maskR=new Path2D();maskR.addPath(maskL,new DOMMatrix([-1,0,0,1,1125,0]));
 function faceParts(bl,m,p){
  const g=ink;g.setTransform(1,0,0,1,-225,-208);g.clearRect(225,208,672,688);
  draw(g,'skin');
  const smile=s.face===1||B.smile;
  const surprised=s.face===2;
  for(const side of [-1,1]){
   const k=side>0?'_R':'_L';
   const squeeze=bound(bl*1.08);
   const center=side<0?432:693;
   g.save();g.translate(center,565);g.rotate(side*(.034*B.bow-.026*m)+.031*p.yaw);g.translate(-center,-565);
   draw(g,'brow'+k,2*p.yaw,(surprised?-20:0)+5*squeeze-5*m+side*p.roll*19+2*p.nod);
   g.restore();
   if(squeeze<.94){
    g.save();g.translate(0,571+7*squeeze);g.scale(1,(1-.94*squeeze)*(surprised?1.09:1));g.translate(0,-571);
    draw(g,'sclera'+k);
    g.save();g.clip(side<0?maskL:maskR);
    draw(g,'iris'+k,18*p.eye+p.slosh*.42,bound(9*p.nod+v*8,-12,12));g.restore();
    draw(g,'lashes'+k);
    g.restore()
   }else draw(g,(smile?'smile':'closed')+k);
  }
  if(m<.09)draw(g,'mouth');
  else{
   g.save();g.translate(564,735);g.scale(surprised?.7:1,.22+.92*m);g.translate(-564,-735);draw(g,'open');g.restore()
  }
 }
 const gl=surface.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true});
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
     const mid=ease((y-235)/378),end=ease((y-486)/377);
     for(let i=0;i<cols;i++){
      const q=i/(cols-1),x=q*layer.width+(skin?225:0),d=x-561,ax=Math.abs(d);
      let dx=0,dy=0;
      if(skin){
       // A shallow face volume gives the nose and eyes more parallax than the ears.
       const depth=Math.max(0,1-(d/278)**2-((y-570)/403)**2);
       dx=p.yaw*(59*depth-8)-d*.024*p.yaw*p.yaw;
       dy=p.nod*(37*depth-4)-.016*p.yaw*d
      }else{
       const strand=ease((ax-108)/215),fringe=ease((y-189)/254)*(1-end)*(1-strand);
       const side=mid*(1-end)*p.mid+end*p.end;
       const back=mid*(1-end)*p.rear+end*p.back;
       const weight=ease((ax-46)/195);
       const drift=(weight*side+(1-weight)*back)*(1-.67*fringe)+fringe*p.bangs;
       const fan=bound(d/210,-1,1)*p.fan*end;
       const layerDepth=fringe*44+strand*13*mid-13*end*(1-strand);
       dx=3.78*(drift+fan)+p.yaw*layerDepth;
       dy=3.78*(p.fall*(.24*mid+.76*end)+.20*end*side*bound(d/280,-1,1))
          +(28*fringe-13*end)*p.nod-.011*p.yaw*d*mid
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
  for(let y=64;y<896;y+=8){
   const a=row(y),b=row(y+8);
   c.save();c.transform(1,0,(b[0]-a[0])/8,(b[1]-a[1])/8,a[0],a[1]);
   c.drawImage(img,0,y,1122,8.4,0,0,1122,8.4);c.restore()
  }
 }
}
function paintPortrait(bl,m,angle){
 if(!portrait){flatPortrait(bl,m,angle);return}
 const p=stance,base=sheetPoint(217,245);
 const scaleX=.255,scaleY=.269*(1-.073*B.bow-.022*B.nod);
 const pivotX=base.x+p.leadX+34*Math.sin(p.roll);
 const pivotY=base.y-44+p.leadY;
 const part=back=>{
  c.save();c.translate(pivotX,pivotY);c.rotate(p.roll);c.scale(scaleX,scaleY);c.translate(-561,-742);
  c.imageSmoothingQuality='high';portrait(back,bl,m,p);c.restore()
 };
 part(true);
 // Connect the jaw pivot to the two real collar anchors even while looking up.
 const l=sheetPoint(192,245),r=sheetPoint(242,245);
 const shadow=c.createLinearGradient(base.x,base.y-38,base.x,base.y+5);
 shadow.addColorStop(0,'#a36060');shadow.addColorStop(.7,'#d49281');shadow.addColorStop(1,'#efb7a6');
 c.save();c.beginPath();c.moveTo(l.x,l.y);c.quadraticCurveTo(base.x,base.y+4,r.x,r.y);
 c.quadraticCurveTo(r.x-2,base.y-19,pivotX+25,pivotY-6);
 c.lineTo(pivotX-25,pivotY-6);c.quadraticCurveTo(l.x+2,base.y-19,l.x,l.y);
 c.fillStyle=shadow;c.fill();c.strokeStyle='#8a5550';c.lineWidth=1.05;c.stroke();c.restore();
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
