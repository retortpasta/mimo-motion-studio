// Upper and lower lids are independent bands. Each band is sampled along the
// painted contour in Aoi's atlas, then curved over a full-sized iris.
const AoiEyes18=(()=>{
 const L=286,T=674,W=278,H=180,layers=[];
 const ramp=(g,x,y,X,Y,colors)=>{
  let grad=g.createLinearGradient(x,y,X,Y);colors.forEach(([a,b])=>grad.addColorStop(a,b));return grad
 };
 const surface=(w,h)=>{let q=document.createElement('canvas');q.width=w;q.height=h;return q};
 function contour(K,x){
  let i=1;while(i<K.length-1&&K[i][0]<x)i++;
  const [a,p]=K[i-1],[b,q]=K[i],t=bound((x-a)/(b-a));
  const [m,l]=K[Math.max(0,i-2)],[n,r]=K[Math.min(i+1,K.length-1)];
  return p+(q-p)*t*t*(3-2*t)+t*(1-t)*(b-a)*((1-t)*(q-l)/(b-m)-t*(r-p)/(n-a))
 }
 const upper=[[287,746],[324,753],[345,759],[364,758],[380,747],[400,738],[420,732],[443,730],[462,731],[483,736],[504,746],[528,763],[552,786]];
 const lower=[[335,760],[351,770],[364,758],[370,779],[380,793],[395,804],[413,814],[433,818],[451,818.5],[474,817],[492,815],[508,811],[534,798],[552,786]];
 const wing=[[287,746],[299,747],[316,746],[330,743],[343,738],[352,731],[364,729]];
 const root=[[287,746],[304,749],[324,753],[337,757],[348,763],[356,770],[364,776],[378,787]];
 const rightLock=[[338,726],[356,724],[367,713],[384,707],[399,695],[415,688],[440,681],[490,688],[530,704],[556,732]];
 const leftLock=[[338,718],[355,706],[366,707],[383,707],[396,702],[408,694],[428,685],[477,689],[510,699],[535,719],[557,748]];
 function base(img){
  const z=surface(1254,1254),g=z.getContext('2d');g.drawImage(img,0,0);
  const id=g.getImageData(0,0,1254,1254),pixels=id.data,original=new Uint8ClampedArray(pixels);
  for(let r of [0,1]){
   const idx=(x,y)=>(y*1254+(r?1253-x:x))*4;
   const layer=layers[r]={cols:[],tile:surface(W,H),stamp:null,r};
   const tex=layer.ink=new Uint8ClampedArray(W*H*4);
   layer.result=layer.tile.getContext('2d').createImageData(W,H);
   for(let x=L;x<L+W;x++){
    const u=contour(upper,x),low=contour(lower,x),lock=contour(r?rightLock:leftLock,x);
    const up=contour(wing,x),down=contour(root,x);
    const f=bound((x-364)/188);
    layer.cols.push({x,u,low,f});
    for(let y=T;y<T+H;y++){
     const i=idx(x,y),j=((y-T)*W+x-L)*4;
     const p=original[i],q=original[i+1],b=original[i+2];
     const hairX=(r?338:335)+.0017*(y-747)**2;
     let alpha=0;
     if(x<339){
      alpha=ease((down+2-y)/3)*ease((y-up+2)/3)*ease((x-290)/7);
     }else if(y<=u+1||x<364){
      alpha=ease((y-lock)/6)*ease((551-x)/6);
      if(x<364)alpha*=ease((down+5-y)/7);
      else alpha*=ease((u+1.2-y)/2.6);
      if(b>p+8&&((x>514&&y<733&&!r)||(x<402&&y<(r?719:711))))alpha=0;
      alpha*=ease((252-q)/64);
     }else if(y>=low-2&&x<535){
      alpha=ease((y-low+2)/3)*ease((low+21-y)/8)*ease((530-x)/30);
      alpha*=ease((229-q)/60);
     }
     tex[j]=p;tex[j+1]=q;tex[j+2]=b;tex[j+3]=255*alpha;
     // Smooth the narrow crossing of the painted wing over each side lock.
     if(x<hairX){
      if(x<340&&y>=up-7&&y<=down+9){
       let a=idx(x,Math.floor(up)-10),e=idx(x,Math.ceil(down)+10);
       let t=ease((y-up+5)/(down-up+11));
       const mix=ease((y-up+7)/6)*ease((down+9-y)/7)*ease((x-L)/7);
       for(let k=0;k<3;k++)pixels[i+k]+=mix*(original[a+k]+(original[e+k]-original[a+k])*t-pixels[i+k])
      }
      continue
     }
     if(y<lock-4||y<(r?721:710)&&x<413&&b>p+9||!r&&y<748&&x>518&&b>p+8)continue;
     const reserve=y>=786&&x<381&&b>p+5?ease((y-786)/27):0;
     const blend=ease((y-lock+5)/10)*ease((L+W-x)/15)*ease((T+H-y)/22)*(1-reserve);
     const fade=ease((x-hairX+1)/18),a=ease((x-344)/177),s=ease((y-795)/68);
     const shadow=Math.exp(-((y-740)**2)/1470);
     const skin=[255-2*a,214+13*a-6*shadow-s*9,201+16*a-8*shadow-s*6];
     const hard=[171,91,94];
     for(let k=0;k<3;k++)pixels[i+k]+=blend*(hard[k]+(skin[k]-hard[k])*fade-pixels[i+k])
    }
   }
  }
  g.putImageData(id,0,0);return z
 }
 function project(layer,blink,smile,surprised){
  const b=Math.round(blink*160)/160,key=b+'/'+smile+'/'+surprised;
  if(layer.stamp===key)return;
  const {ink,cols,tile,result}=layer,pix=result.data;
  pix.fill(0);
  const rim=layer.rim=new Path2D(),fold=layer.fold=new Path2D(),aperture=layer.aperture=new Path2D();
  const lowerLine=[];
  const thickness=1-(.23-.11*smile)*b;
  for(let j=0;j<W;j++){
   const {x,u,low,f}=cols[j],w=4*f*(1-f);
   const edge=bound((364-x)/69);
   // A lifted cheek supports the lower lid before the eye closes. Both
   // lids approach a shared arc so changing expression cannot split them.
   const close=786-f+25*w+smile*(13-8*f-58*w);
   const cheek=smile*(1-b)*w;
   const U=(x<364?u+b*(close-758)-b*edge*(11-8*smile):u+(close-u)*b)
     +2.5*cheek-(surprised?8*w*(1-b):0);
   const D=low+(close-low)*b-13*cheek+(surprised?3*w*(1-b):0);
   cols[j].lashY=U;
   if(x>=364&&x<=552){
    lowerLine.push([x,D]);if(x===364)fold.moveTo(x,U-25);else fold.lineTo(x,U-25-b*4*w);
    if(x===364){rim.moveTo(x,U);aperture.moveTo(x,U-1)}
    else{rim.lineTo(x,U);aperture.lineTo(x,U-1)}
   }
   const sup=U-58,inf=Math.min(T+H-1,D+22);
   for(let y=Math.max(T,Math.floor(sup));y<=inf;y++){
    const lower=x>=364&&y>(U+D)*.5;
    if(lower&&y<D-1.5||!lower&&x>=364&&y>U+1)continue;
    const texY=lower?y-D+low:u+(y-U)/thickness;
    const row=Math.floor(texY),frac=texY-row;
    if(row<T||row>=T+H-1)continue;
    const si=((row-T)*W+j)*4,di=((y-T)*W+j)*4;
    let fade=lower?1-ease((b-.47)/.53):1;
    if(!lower){
      if(x<364)fade*=1-ease((x-332)/32)*ease((texY-u+.75)/8)*(.52+.48*b);
      fade*=1-ease((b-.04)/.76)*ease((u-texY-14)/8)*ease((x-325)/20);
      fade*=1-ease((b-.31)/.64)*ease((u-texY-11)/8)*ease((x-421)/47);
      fade*=1-ease((b-.1)/.62)*ease((u-texY-10)/10)*ease((x-305)/29)*(1-ease((x-363)/37));
      fade*=1-ease((b-.04)/.58)*ease((x-473)/32)*ease((u-texY-7)/9);
    }
    const a=ink[si+3]*(1-frac),d=ink[si+W*4+3]*frac;
    if(a+d===0)continue;
    // The painted lash's specular highlight rolls away as the lid lowers.
    const matte=lower?0:ease((b-.22)/.7)*ease((x-404)/35)*ease((512-x)/36);
    for(let k=0;k<3;k++){
     const col=(ink[si+k]*a+ink[si+W*4+k]*d)/(a+d);
     const tint=k===0?46:k===1?24:47;
     pix[di+k]=col+matte*(Math.min(col,tint)-col)
    }
    pix[di+3]=(a+d)*fade
   }
  }
  for(let i=lowerLine.length-1;i>=0;i--)aperture.lineTo(...lowerLine[i]);
  aperture.closePath();layer.stamp=key;tile.getContext('2d').putImageData(result,0,0)
 }

 function eye(g,right,b,ex,ey,glint,smile,surprised){
  const layer=layers[+right];project(layer,b,smile,surprised);
  const {rim,aperture,tile}=layer;
  g.save();if(right){g.translate(1254,0);g.scale(-1,1)}
  g.lineJoin='round';g.lineCap='round';
  if(b<.995){
   g.save();g.clip(aperture);
   g.fillStyle=ramp(g,362,744,549,800,[[0,'#ddb6b2'],[.3,'#fcf1f4'],[.6,'#fffaff'],[1,'#f0cfc6']]);g.fillRect(340,690,235,165);
   const X=459+(right?-ex:ex),Y=768+ey+4*b,wide=surprised?.91:1;
   g.save();g.translate(X,Y);g.scale(wide,wide);
   const zone=new Path2D();zone.ellipse(0,0,54.5,57,0,0,Math.PI*2);g.clip(zone);
   g.fillStyle=ramp(g,0,-57,0,57,[[0,'#1b1026'],[.56,'#235de9'],[.98,'#76c2e0'],[1,'#193675']]);g.fillRect(-57,-59,114,120);
   // Lens texture, retaining the illustrated blue facets of the original iris.
   if(right){g.scale(-1,1);g.drawImage(artHD.head,740,732,108,84,-54,-36,108,84);g.scale(-1,1)}
   else g.drawImage(artHD.head,405,732,108,84,-54,-36,108,84);
   g.fillStyle=ramp(g,0,-52,0,-23,[[0,'#130f2a'],[.47,'#1b1457'],[1,'#1a165100']]);g.fillRect(-57,-60,114,44);
   g.fillStyle=ramp(g,0,38,0,56,[[0,'#7ffbff00'],[.68,'#aeffff'],[1,'#4179bd']]);g.fillRect(-57,37,114,20);
   g.strokeStyle='#211b4dab';g.lineWidth=4;g.stroke(zone);
   g.fillStyle='white';g.beginPath();g.ellipse((right?8:7)+glint,-23,7.7,7.5,0,0,Math.PI*2);g.fill();
   g.fillStyle='#eeffffde';g.beginPath();g.ellipse(-37-1.3*glint,27,6,3,-.35,0,Math.PI*2);g.fill();
   g.restore();
   g.save();g.translate(0,1);g.strokeStyle='#200f3e07';for(let w=5;w<54;w+=5){g.lineWidth=w;g.stroke(rim)}g.restore();
   g.fillStyle='rgba(255,255,255,.87)';g.beginPath();g.ellipse(X+7*wide+glint,Y-23*wide,7*wide,7*wide,0,0,Math.PI*2);g.fill();
   g.restore();

  }
  if(b>.25){
   g.save();g.globalAlpha=.46*ease((b-.25)/.38);g.strokeStyle=ramp(g,374,698,530,745,[[0,'#bd7d6700'],[.48,'#b66052c7'],[1,'#a74f4300']]);g.lineWidth=1.8;g.stroke(layer.fold);g.restore()
  }
  g.strokeStyle=ramp(g,364,740,553,780,[[0,'#372138'],[.62,'#271227'],[1,'#80333288']]);g.lineWidth=2;g.stroke(rim);
  g.drawImage(tile,L,T);
  if(b<.99){
   g.save();g.globalAlpha=(1-b)*.85;
   g.strokeStyle=ramp(g,518,806,552,784,[[0,'#db827d00'],[.9,'#d5604c73'],[1,'#ba595d70']]);g.lineWidth=2;g.stroke(aperture);g.restore()
  }
  if(b>.24){
   // As the lid turns over the eye, the fine hairs sweep down with the lash line.
   const w=ease((b-.24)/.73);
   g.globalAlpha=w*(.87-.30*smile);
   g.fillStyle='#301426';
   for(const x of [373,389,412,434,467]){
    const root=layer.cols[x-L].lashY,c=1-(x-366)/130;
    let p=new Path2D();
    p.moveTo(x-7,root-2);p.quadraticCurveTo(x-11*c,root+3,x-16*c,root+5+c*4);
    p.quadraticCurveTo(x-5*c,root+1,x+6,root-2);p.closePath();g.fill(p)
   }
  }
  g.restore()
 }
 return {base,eye}
})();

