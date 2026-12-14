// Extra hair planes in Aoi's original portrait coordinates. Root margins are
// kept on both levels. All occlusion and silhouette masks are baked only once.
const AoiPlanes=(()=>{
 const canvas=(w,h)=>{const q=document.createElement('canvas');q.width=w;q.height=h;return q};
 const abs=Math.abs;
 function profile(y){
  const heights=[248,243,238,232,225,218,209,200,189,177,165,151,138,123,108,92,76,58,39,18,3];
  const z=bound((y-980)*.1,0,heights.length-1.001),n=Math.floor(z);
  return heights[n]+(z-n)*(heights[n+1]-heights[n])
 }
 function prepare(head){
  const plate=AoiEyes18.base(head);
  const G=plate.getContext('2d'),f=G.getImageData(0,0,1254,1254);
  const src=f.data;
  const R=canvas(686,283),F=canvas(808,402);
  const gr=R.getContext('2d'),gf=F.getContext('2d');
  const r=gr.createImageData(686,283),h=gf.createImageData(808,402);
  const j=(x,y)=>4*(y*1254+x);
  // Preserve the jaw's original ink and split away the two lower nape tufts.
  // Additional dark strands overlap underneath the jaw as it slides forward.
  for(let y=914;y<1197;y++)for(let x=284;x<970;x++){
   const u=abs(x-626.6),inner=profile(y);
   const i=j(x,y),k=((y-914)*686+x-284)*4;
   // Keep the two continuous cobalt tips from root to point in front.
   // Nape ends before the clear wedge between those tips and the jaw.
   const split=259-.51*bound(y-1061,0,39)+21*ease((y-1101)/12);
   const blend=2+13*(1-ease((y-1011)/50));
   const cut=ease((split-u)/blend+.5);
   const cap=ease((y-933)/54)*cut*(1-ease((y-1138)/11));
   if(cap===0)continue;
   const boundary=y<980?248+35*ease((980-y)/25):inner;
   const side=ease((u-boundary+1)/2);
   const flow=bound((y-960)/158);
   const soft=3*Math.sin(.082*u+.026*y)+5*Math.sin(.039*u-.011*y);
   const val=[29+31*flow+soft,30+40*flow+soft,59+73*flow+soft];
   const bottom=1051+bound((u-77)/65)*41;
   const w=cap*ease((u-76)/48)*(1-ease((y-bottom+13)/15))*(1-ease((y-1040)/63)*ease((u-144)/24));
   const raised=ease((u-boundary-2)/10);
   const use=raised*ease((y-979)/12)*ease((src[i+2]-src[i]+8)/17);

   const alpha=src[i+3]/255;
   for(let n=0;n<3;n++)r.data[k+n]=val[n]+use*(src[i+n]-val[n]);
   r.data[k+3]=255*((1-use)*w+use*cap*alpha);
   const lift=ease((y-978)/20)*cut*side*(1-ease((y-1138)/11));
   src[i+3]*=1-lift
  }
  // Underpaint only pixels that belong to a moving strand. This keeps the
  // edge of a swinging lock from leaving a second copy on the skin.
  for(let y=573;y<975;y++)for(let x=223;x<1031;x++){
   const g=j(x,y),a=src[g],b=src[g+2],r=src[g+1],i=((y-573)*808+x-223)*4;
   const side=x>626?1:-1;
   const u=side>0?1253-x:x;
   let k=0,amp=0,base;
   if(y>753&&y<961&&u>253&&u<484){
    const reach=ease((y-760)/65)*ease((u-282)/50);
    const crop=1-ease((u-341-(y-802)*.69)/17);
    const limit=crop+(1-crop)*ease((y-822)/26);
    const lower=side>0?956:943;
    const tip=1-ease((y-lower+2)/6);
    const shade=ease((b-a+41)/45)*ease((254-a)/33);
    const anchor=1-ease((y-lower+27)/26)*(1-ease((u-319)/36));
    k=reach*tip*shade*limit*anchor;
    // Restore skin underneath both blue tips and their old painted shadows.
    const edge=320+.00135*Math.max(0,y-771)**2;
    const inside=ease((u-edge+4)/20)*ease((y-776)/48)*limit;
    const oldShadow=ease((y-788)/30)*(1-ease((y-832)/22))*(1-ease((u-358)/22));
    const mask=ease((b-a+60)/21);
    const blush=ease((y-880)/83);
    const penumbra=ease((y-883)/26)*(1-ease((y-951)/15))*ease((u-368)/23)*(1-ease((u-427)/30));
    amp=inside*Math.max(mask*tip,penumbra,oldShadow);
    let light=ease((u-323)/65);
    base=[222+30*light,155+40*light+24*blush,149+42*light+21*blush];
   }else if(y>=608&&y<803&&x>479&&x<691){
    const left=496+ease((y-639)/169)*91;
    const j=ease((x-left+7)/18)*ease((y-662)/32)*ease((671-x)/14);
    const shade=ease((b-a+4)/30);
    k=shade*j;
    amp=bound((b-a+31)/19)*ease((y-677)/22)*ease((x-left+4)/16)*ease((671-x)/14);
    const w=ease((y-651)/72);
    base=[251,211+14*w,200+17*w]
   }else continue;
   if(k>.001){
    for(let n=0;n<3;n++)h.data[i+n]=src[g+n];
    h.data[i+3]=255*k
   }
   if(amp>0)for(let n=0;n<3;n++)src[g+n]+=(base[n]-src[g+n])*amp
  }
  G.putImageData(f,0,0);gr.putImageData(r,0,0);gf.putImageData(h,0,0);
  // Close the painted nape under the cut line with swept, tapered strands.
  // They sit behind the contour, so they can only appear as the jaw turns.
  const strip=canvas(686,283);
  strip.getContext('2d').drawImage(R,0,0);
  for(let side of [-1,1]){
   gr.save();gr.translate(343,-914);gr.scale(side,1);
   gr.globalCompositeOperation='destination-over';
   const plume=(start,tip,delta,width,material)=>{
    const z=gr.createLinearGradient(0,1010,0,tip);z.addColorStop(0,'#1e2141');z.addColorStop(.56,'#2f396e');z.addColorStop(1,'#5465a6');
    const path=new Path2D();path.moveTo(start-width,1000);
    path.bezierCurveTo(start-width*1.44,tip-48,start+delta+2,tip-34,start+delta,tip);
    path.bezierCurveTo(start+delta+22,tip-22,start+width,tip-43,start+width,1000);
    path.closePath();
    gr.save();gr.clip(path);
    // Reuse hand-painted indigo strands from the nape within the new contour.
    gr.globalAlpha=.82;
    gr.drawImage(strip,343+material,73,74,138,start-width-8,986,2*width+19,tip-985);
    gr.restore();
    gr.fillStyle=z;gr.fill(path);gr.strokeStyle='#1c2145';gr.lineWidth=2.4;gr.stroke(path)
   };
   plume(160,1117,-24,40,159);
   plume(124,1127,-18,31,182);
   plume(86,1098,-26,28,155);
   // Keep the outer strand curved as it moves out from behind the ear.
   const bridge=new Path2D();
   bridge.moveTo(174,973);bridge.lineTo(266,981);bridge.bezierCurveTo(264,1038,260,1070,227,1096);
   bridge.bezierCurveTo(236,1066,202,1054,180,1061);bridge.closePath();
   const edge=gr.createLinearGradient(212,993,268,1081);
   edge.addColorStop(0,'#1d2344');edge.addColorStop(.62,'#2d396b');edge.addColorStop(1,'#5768ae');
   gr.fillStyle=edge;gr.fill(bridge);gr.lineWidth=2;gr.strokeStyle='#202650';gr.stroke(bridge);
   gr.fillStyle='#354278';
   gr.beginPath();gr.moveTo(113,1030);gr.lineTo(182,1030);gr.lineTo(175,1085);
   gr.quadraticCurveTo(147,1111,120,1091);gr.fill();
   gr.restore()
  }
  return {plate,rear:R,locks:F}
 }
 function project(p,open,blink,surprise){
  const yaw=bound(p.yaw,-1,1),pitch=bound(p.nod,-1,1),bow=bound(p.bowDepth||0);
  const pose=Object.create(p);
  Object.assign(pose,{liveFace:true,mid:p.mid*.79,back:p.back*.87,end:p.end*.84,bangs:p.bangs*.65,fall:p.fall*.85,rear:p.rear*.75,fan:p.fan*.92});
  const weights={A:1,I:.24,U:.35,E:.62,O:.93};
  let depth=weights[p.vowel]??.84;
  if(p.vowel&&typeof p.vowel==='object'){
   let w=0,d=0;for(const k in weights){const v=p.vowel[k]||0;d+=v*weights[k];w+=v}
   if(w)depth=d/w
  }
  const original=AoiProject.mesh(pose,open*depth,blink,surprise);
  const mouth=original(627,1020);
  const sine=Math.sin(yaw*Math.PI/12);
  function face(x,y){
   const q=original(x,y);
   const d=x-627,r=abs(d),side=Math.sign(d);
   // Only loose lengths slide forward. Keep the face, its lip anchor
   // and the crown in one coordinate space throughout the bow.
   const ends=ease((r-250)/153)*ease((y-561)/456);
   q.y+=bow*ends*21;q.x-=side*bow*ends*8;
   const near=-side*yaw,far=-near;
   const jaw=ease((y-910)/250);
   const band=bump(y,784,928,1043,1174);
   const spread=ease((r-65)/159);
   const arc=band*spread*(1-ease((r-274)/122));
   // The contour follows the zygoma above the mouth, and a much smaller
   // moving arc at the jaw. In between, turn the cheek under the far eye.
   const lean=yaw*arc*(8+12*far-21*jaw);
   const cheek=ease((r-48)/136)*bump(y,805,887,979,1066)*(1-ease((r-192)/123));
   q.x+=lean+yaw*cheek*(9+9*far)+yaw*(1-ease(r/95))*6*bump(y,921,993,1037,1148);
   q.y+=arc*(near*5.5+pitch*6.2)-cheek*(open*3.4+blink*5.1);
   q.x+=yaw*ease((y-1036)/119)*(1-ease((r-12)/136))*8;
   // Keep the two corners of an open mouth attached to the lower half of
   // the muzzle. The far corner turns away, the close cheek lifts a little.
   const lip=bump(y,937,997,1074,1146)*(1-ease((r-81)/96));
   const xLip=mouth.x+5*yaw+d*(.916-.079*yaw*yaw-.00106*d*yaw)-yaw*(y-1020)*.098;
   const yLip=mouth.y+(y-1020)*(.866+open*depth*.046)+yaw*d*(.024-.042*pitch);
   q.x+=(xLip-q.x)*lip;
   q.y+=(yLip-q.y)*lip;
   if(p.raiseBrow||p.joy){
    const lift=(p.raiseBrow||0)*17+(p.joy||0)*4;
    q.y-=lift*bump(y,528,611,654,699)*bump(r,54,114,209,290);
    q.y-=(p.joy||0)*4.8*bump(y,905,973,1040,1110)*bump(r,23,65,86,178)
   }
   q.x+=sine*31*(1-ease((r-73)/256))*bump(y,123,393,477,627);
   return q
  }
  function back(u,v){
   const x=284+u,y=914+v,t=ease((y-875)/255),d=x-627;
   const q=original(x,y);
   const w=t;
   const scale=.916+.119*ease((abs(d)-237)/272);
   const dx=-yaw*22+t*(2.85*p.back+bound(d/80,-1,1)*p.fan*1.65);
   const baseY=1175+(AoiRig.hairY(y)-174)*AoiRig.k/.208+bow*28;
   q.x+=(627+scale*d+dx-q.x)*w;
   q.y+=(baseY-pitch*8+p.fall*2.35-q.y)*w;
   return q
  }
  function front(u,v){
   let x=u+223,y=v+573,d=x-627,r=abs(d),side=Math.sign(d);
   const q=face(x,y),b=ease((y-674)/118)*(1-ease((r-78)/84));
   const k=ease((y-812)/140)*ease((334-r)/115)*ease((r-57)/125);
   const tip=bound(1.73*p.end+.35*p.mid,-24,24);
   q.x+=b*(8*yaw+bound(2.9*p.bangs,-22,22))+k*(tip+8*yaw+side*2*p.fan);
   q.y+=bow*(b*9+k*12)+b*(pitch*12+p.fall*.94)+k*(p.fall*1.6+side*tip*.20+pitch*5);
   return q
  }
  return {face,front,back}
 }
 return {project,prepare,profile}
})();

