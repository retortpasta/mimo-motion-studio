const sheetWidth=435,sheetHeight=1478;
let sheetRig=null,neutralSheet=false;
function sheetCanvas(){const el=document.createElement('canvas');el.width=sheetWidth;el.height=sheetHeight;return el}
function clippedSheet(image,path){
 const el=sheetCanvas(),g=el.getContext('2d');g.clip(path);g.drawImage(image,0,0);return el
}
async function prepareSheet(){
 const image=document.querySelector('#sheetDialog img');await image.decode();
 const master=sheetCanvas(),g=master.getContext('2d');g.drawImage(image,192,15,290,985,0,0,sheetWidth,sheetHeight);
 const pixels=g.getImageData(0,0,sheetWidth,sheetHeight),rgba=pixels.data;
 // Flood only background connected to the outside. Reference registration lines have low chroma.
 const seen=new Uint8Array(sheetWidth*sheetHeight),stack=[];
 function visit(n){if(n<0||n>=seen.length||seen[n])return;seen[n]=1;let i=n*4;
 const lo=Math.min(rgba[i],rgba[i+1],rgba[i+2]),hi=Math.max(rgba[i],rgba[i+1],rgba[i+2]);
 if(lo>198&&hi-lo<20){rgba[i+3]=0;stack.push(n)}}
 for(let y=0;y<sheetHeight;y++){visit(y*sheetWidth);visit((y+1)*sheetWidth-1)}
 for(const [x,y] of [[216,1225],[120,501],[315,505]])visit(y*sheetWidth+x);
 while(stack.length){const n=stack.pop();if(n%sheetWidth)visit(n-1);if(n%sheetWidth<sheetWidth-1)visit(n+1);visit(n-sheetWidth);visit(n+sheetWidth)}
 g.putImageData(pixels,0,0);
 // Restore the light laces lost in the background flood fill.
 g.save();g.beginPath();g.rect(288,1356,35,41);g.clip();
 g.translate(430,0);g.scale(-1,1);g.drawImage(master,104,1356,40,41,104,1356,40,41);g.restore()
 const leftPath=new Path2D('M0 298 L67 320 Q86 305 109 325 Q121 359 116 400 Q126 448 113 493 Q111 536 91 584 Q82 628 76 660 Q75 680 82 689 L77 712 L79 746 L71 833 L0 852Z');
 const rightPath=new Path2D('M435 298 L368 320 Q348 305 327 325 Q313 357 317 401 Q306 448 320 491 Q323 541 342 588 Q353 628 355 661 Q358 682 352 690 L357 715 L355 746 L362 833 L435 852Z');
 const headPath=new Path2D('M64 0 H368 V229 Q319 253 252 246 L242 243 Q215 253 190 243 L180 246 Q132 249 78 234 Z');
 const head=clippedSheet(master,headPath),left=clippedSheet(master,leftPath),right=clippedSheet(master,rightPath);
 const body=sheetCanvas(),bg=body.getContext('2d');bg.drawImage(master,0,0);bg.globalCompositeOperation='destination-out';
 for(const part of [head,left,right])bg.drawImage(part,0,0);


 // Keep neck and legs in the original frame. The jacket has its own uninterrupted contour.
 const jacket=new Image();
 jacket.src="data:image/png;base64,{{base64:assets/minto/jacket.png}}";
 await jacket.decode();
 bg.globalCompositeOperation='source-over';
 bg.clearRect(0,249,435,469);
 bg.fillStyle='#f1b9a1';bg.fillRect(193,223,48,28);
 bg.clearRect(0,718,81,126);
 bg.clearRect(353,718,82,126);
 bg.save();
 bg.beginPath();bg.rect(0,245,435,482);bg.clip();
 bg.imageSmoothingQuality='high';
 bg.drawImage(jacket,44,226,347,510);
 bg.restore();
 
 sheetRig={master,head,body,arms:[left,right],jacket};
 const closing=new Image();closing.src='data:image/webp;base64,{{base64:assets/minto/palm-sequence.webp}}';await closing.decode();
 const arm=sheetCanvas(),ctx=arm.getContext('2d');ctx.drawImage(left,0,0);
 const patch=document.createElement('canvas');patch.width=104;patch.height=124;
 sheetRig.articulated={arm,ctx,patch,ink:patch.getContext('2d'),closing,index:-1,x:0};
 const rightArm=sheetCanvas(),rightCtx=rightArm.getContext('2d'),rightPatch=document.createElement('canvas');
 rightCtx.drawImage(right,0,0);rightPatch.width=104;rightPatch.height=124;
 sheetRig.otherPalm={arm:rightArm,ctx:rightCtx,patch:rightPatch,ink:rightPatch.getContext('2d'),closing,index:-1,x:327};


}
function sheetChoice(which){
 if(specialCast()&&which!=='sheet'){showArt();return}stopReview();s.bust=false;
 s.sheetModel=which==='sheet';neutralSheet=false;split=0;if(paused)pause();tab(false);ui()
}
function alignSheet(){
 if(specialCast()){showArt();return}
 stopReview();
 neutralSheet=!neutralSheet;
 if(neutralSheet){s.playDemo=false;start=-20;action=0;armExercise='';s.sheetModel=true;split=0;s.zoom=1;s.x=s.y=0;if(paused)pause()}
 ui()
}
let sleeveSurface,bodySurface;
function makeSleeveSurface(bodyMesh=false){
 const canvas=document.createElement('canvas');canvas.width=bodyMesh?640:768;canvas.height=bodyMesh?1570:768;
 const left=bodyMesh?100:500,top=bodyMesh?20:210;
 const projection=bodyMesh?'(point.x+100.)/320.-1.,1.-(point.y+20.)/785.':'(point.x-box.x)/box.z*2.-1.,1.-(point.y-box.y)/box.z*2.';
 const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:true});
 if(!gl)return null;
 const program=gl.createProgram();
 for(const [type,source] of [[gl.VERTEX_SHADER,'attribute vec4 point;uniform vec3 box;varying vec2 uv;void main(){uv=point.zw;gl_Position=vec4('+projection+',0.,1.);}'],[gl.FRAGMENT_SHADER,'precision mediump float;uniform sampler2D sleeve;varying vec2 uv;void main(){gl_FragColor=texture2D(sleeve,uv);}']]){
  const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);gl.attachShader(program,shader)
 }
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
 gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
 const area=gl.getUniformLocation(program,'box');
 const attr=gl.getAttribLocation(program,'point');gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,4,gl.FLOAT,false,0,0);
 const cols=bodyMesh?25:9,rows=bodyMesh?108:139,indices=[];
 for(let row=0;row<rows-1;row++)for(let col=0;col<cols-1;col++){const i=row*cols+col;indices.push(i,i+1,i+cols,i+cols,i+1,i+cols+1)}
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
 const textures=new WeakMap(),data=new Float32Array(cols*rows*4);
 return function(img,from,map){
  let tex=textures.get(img);
  if(!tex){tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
   for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);
   for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);textures.set(img,tex)
  }else{gl.bindTexture(gl.TEXTURE_2D,tex);
   const art=img===sheetRig.otherPalm.arm?sheetRig.otherPalm:sheetRig.articulated;
   if(img===art.arm&&art.uploaded!==art.index){
    gl.texSubImage2D(gl.TEXTURE_2D,0,art.x,716,gl.RGBA,gl.UNSIGNED_BYTE,art.patch);
    art.uploaded=art.index
   }
  }
  let k=0,x0=1e4,y0=1e4,x1=-1e4,y1=-1e4;for(let row=0;row<rows;row++){const y=img===sheetRig.head?258*row/(rows-1):bodyMesh?Math.min(1478,220+12*row):295+4*row;for(let col=0;col<cols;col++){const x=from+(bodyMesh?435:132)*col/(cols-1),p=map(x,y);
    if(!bodyMesh){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y)}
    data[k++]=p.x;data[k++]=p.y;data[k++]=x/435;data[k++]=y/1478}}
  let ox=0,oy=0,span=768;
  if(!bodyMesh){
   ox=Math.floor(x0)-3;oy=Math.floor(y0)-3;
   span=Math.max(768,Math.ceil(Math.max(x1-ox,y1-oy))+3);
   gl.uniform3f(area,ox,oy,span)
  }
  gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
  if(bodyMesh)c.drawImage(canvas,-left,-top);
  else{
   const w=Math.min(span,Math.ceil(x1-ox)+2),h=Math.min(span,Math.ceil(y1-oy)+2);
   c.drawImage(canvas,0,0,w*768/span,h*768/span,ox,oy,w,h)
  }
 }
}

function waveTexture(state){
 const right=state.side>0,original=sheetRig.arms[+right];
 if(!state.wavePalm&&!(state.palmIndex>=0))return original;
 const art=right?sheetRig.otherPalm:sheetRig.articulated;
 const index=state.palmIndex>=0?state.palmIndex:Math.min(81,Math.max(0,Math.round(state.waveTime*30)));
 if(index!==art.index){
  art.index=index;const g=art.ink;
  g.clearRect(0,0,104,124);g.drawImage(original,art.x,716,104,124,0,0,104,124);
  g.save();if(right){g.translate(104,0);g.scale(-1,1)}
  g.beginPath();g.moveTo(0,-2);g.lineTo(77,7);g.lineTo(77,124);g.lineTo(0,124);g.closePath();g.clip();
  g.clearRect(0,0,104,124);g.drawImage(art.closing,index%10*104,Math.floor(index/10)*124,104,124,0,0,104,124);
  g.restore();
  art.ctx.clearRect(art.x,716,104,124);art.ctx.drawImage(art.patch,art.x,716);
 }
 return art.arm
}
