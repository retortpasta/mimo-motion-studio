// Draw the underarm panel behind both the original jacket front and the moving sleeve.
// Aoi's landmarks are in front artwork pixels. X is measured outwards from
// the zipper at 368. World scale is unchanged for tracking and the camera.
const AoiRig=(()=>{
 const k=1464/1006;
 const y=t=>(t-7)*k,x=(offset,side)=>217+side*offset*k;
 const pin=(side,dx,t)=>({x:x(dx,side),y:y(t)});
 const joint=side=>[pin(side,79,232),pin(side,89,357),pin(side,113,511)];
 function table(stops){
  return z=>{
   let i=2;while(i<stops.length-2&&stops[i]<z)i+=2;
   const t=(z-stops[i-2])/(stops[i]-stops[i-2]);
   return stops[i-1]+(stops[i+1]-stops[i-1])*t
  }
 }
 const coatY=table([9,169,65,181,120,197,165,211,255,239,365,277,455,306,625,355,675,370,850,425,917,439,1007,465]);
 const coatScale=table([9,.292,112,.285,165,.301,248,.286,370,.282,520,.279,616,.271,735,.288,834,.284,915,.278,996,.301]);
 const trouserY=table([13,439,56,465,120,498,219,546,245,563,306,601,408,670,455,697,553,746,731,850,811,898,853,921,914,953,1014,1013]);
 // Width and distance between legs are independent. The shoe centers sit
 // directly below the knees even when the original atlas has a wide stance.
 const trouserWidth=table([13,.704,55,.705,90,.638,121,.628,170,.604,220,.579,260,.581,364,.587,405,.595,469,.61,612,.629,760,.637,851,.658,922,.643,1014,.619]);
 const separation=table([13,0,215,0,290,2,376,5,443,8,546,13,643,17,734,19,850,22,955,19,1014,18]);
 const sleeveY=table([70,209,132,228,276,272,415,315,515,356,550,367,694,407,872,474,917,486,993,511.8]);
 const sleeveW=table([70,.218,171,.235,258,.235,420,.269,545,.297,648,.324,774,.32,848,.322,914,.34,993,.341]);
 const sleeveX=table([70,869,175,865,344,862,460,858,560,853,653,850,766,848,858,846,993,847]);
 const hairY=table([0,6,90,21,405,75,642,105,771,122,879,138,1014,154,1175,174,1240,187,1254,189]);
 function clothes(shirt){
  if(!shirt)return textureMesh(artHD.blue,[1050,0,414,1024],44,84,(u,v)=>{
   const d=u-1255+.95*ease((v-440)/300);
   const u1=d*trouserWidth(v)-bound(d/36,-1,1)*separation(v);
   return sheetPoint(217+k*u1,y(trouserY(v)))
  });
  // The side seam starts to pull before the top of the jacket actually
  // lifts. Using a single weight exposed a pointed corner during a wave.
  const pulls=armStates.map(({upper})=>({
   lift:ease((upper-.46)/1.76),seam:ease((upper-1.13)/1.07)
  }));
  textureMesh(artHD.blue,[73,0,622,1024],36,70,(u,v)=>{
   const side=u<383?-1:1,dist=Math.abs(u-383);
   const {lift,seam}=pulls[+(side>0)];
   const outside=ease((dist-102)/178);
   const cap=bump(v,90,171,236,432)*Math.pow(outside,1.6);
   const upper=dist*coatScale(v);
   // Let the outer seam roll inward as the upper arm rises past the shoulder.
   const soften=seam*lift*cap*(1-ease((v-172)/155));
   const dx=upper+lift*cap*(1-7*ease((v-160)/168))-8.5*soften;
   const spread=ease((dist-55)/217);
   const bottom=spread*ease((v-836)/160);
   const ride=(.35+.65*spread)*lift*6.9*ease((v-430)/426);
   const ty=coatY(v)+bottom*7.6-seam*cap*16+10.1*soften-ride;
   return sheetPoint(x(dx,side),y(ty))
  })
 }
 // The front and back of the hand meet at a single edge-on silhouette.
 // Sample the painted areas in each row, so gaps between fingers close
 // while the fingers themselves retain their width. Only one face is drawn.
 const palmProfiles=new WeakMap();
 function palmProfile(src,box){
  if(palmProfiles.has(src))return palmProfiles.get(src);
  const [ox,oy,w,h]=box;
  const z=document.createElement('canvas');z.width=w;z.height=h;
  const g=z.getContext('2d');g.drawImage(src,ox,oy,w,h,0,0,w,h);
  const rgba=g.getImageData(0,0,w,h).data;
  const columns=64,rows=80,grid=new Float32Array((columns+1)*(rows+1));
  const line=new Float32Array(w+1);
  for(let j=0;j<=rows;j++){
   const y=bound(Math.round(j*h/rows),0,h-1);
   for(let i=0;i<w;i++){
    const px=(i+y*w)*4;
    line[i+1]=line[i]+.002+rgba[px+3]/255
   }
   for(let i=0;i<=columns;i++)grid[j*(columns+1)+i]=line[Math.round(i*w/columns)]/line[w]
  }
  const filtered=new Float32Array(grid.length);
  const front=w>250;
  for(let j=0;j<=rows;j++){
   const base=front?Math.max(j,10):Math.min(j,75);
   const width=front?2.8:2.7;
   for(let i=0;i<=columns;i++){
    let sum=0,weight=0;
    for(let n=Math.max(0,base-10);n<=Math.min(rows,base+10);n++){
     const a=Math.exp(-.5*((base-n)/width)**2);
     weight+=a;sum+=a*grid[n*(columns+1)+i]
    }
    filtered[j*(columns+1)+i]=sum/weight
   }
  }
  const read=(x,y)=>filtered[Math.round((y-oy)*rows/h)*(columns+1)+Math.round((x-ox)*columns/w)];
  palmProfiles.set(src,read);return read
 }
 function palm(side,state,pos){
  const a=bound(state.palmIndex>=0?(state.palmIndex-10)/7:(state.wavePalm||0));
  const turn=.31,front=a>=turn;
  const src=front?artHD.open:artHD.arm;
  const face=front?[226,0,556,684]:[226,1716,242,456];
  const sweep=bound(state.waveSwing||0,-1,1),follow=bound(state.waveFollow||0,-1,1);
  const amount=front?Math.pow((a-turn)/(1-turn),.80):1-a/turn;
  const e=ease(front?amount:amount*(.29+.71*amount));
  if(!a){
   textureMesh(src,face,14,28,(u,v)=>{const t=(v-1716)/456;return pos((u-344)*.153+6.2*ease((t-.4)/.6),507+82*t)});
   return
  }
  const read=palmProfile(src,face);
  const flex=.42+.22*follow+.085*sweep*sweep;
  textureMesh(src,face,64,80,(u,v)=>{
   const t=front?(684-v)/673:(v-1716)/450;
   const profile=(read(u,v)-.5)*(front?-2:2);
   const half=8.45+1.02*ease(t/.25)-2.15*ease((t-.57)/.28)-3.85*ease((t-.84)/.19);
   const edge=profile*half+1.8*ease(t/.7)+2.5*ease((t-.6)/.4);
   const length=507+76*t;
   if(!front){
    const h=(v-1716)/456,back=(u-344)*.153+6.2*ease((h-.4)/.6);
    return pos(edge+(back-edge)*e,length+(507+82*h-length)*e)
   }
   const f=(u-226)/556;
   // Relative MCP to fingertip travel for the five digits. Soft valley
   // boundaries keep the webbing continuous as the fingers draw together.
   const pinky=(1-ease((f-(.038+.399*v/556))/.06))*ease((v-111)/60);
   const index=ease((f-(.582-.10*v/556))/.043);
   const thumb=ease((f-(.85-.21*v/556))/.072)*ease((v-246)/66);
   const ring=1-ease((f-(.33+.133*v/556))/.048);
   // Project the knuckles and finger shafts separately. A changing
   // number of visible fingers must not move the neighboring fingertips.
   const root=317+21*ring+22*pinky+110*thumb;
   const span=306-23*ring-98*pinky-43*index-154*thumb;
   const reach=bound((root-v)/span),curl=reach*reach;
   const fan=2+4*ring+3*pinky-6.3*index-6*thumb;
   const center=269-63*ring-64*pinky+75*index;
   // Maintain finger thickness as the palm passes through its edge-on view.
   const shaft=(center-f*556-fan*reach*10)*(.062+.020*(1-ease(amount/.42)));
   const line=shaft+3.36*ring+2.4*pinky-3.46*index+.32+3.25*reach-1.05*pinky*reach;
   // The little finger tucks behind the ring finger in profile. The
   // thumb passes behind the hand as it turns away from the viewer.
   const tuck=(1-ease(amount/.53))*thumb*ease((t-.23)/.2);
   const edgeOn=edge+(line-edge)*ease((456-v)/172)*(1-thumb)+2.25*tuck;
   const phase=.065*index-.039*ring-.05*pinky-.11*thumb;
   const spread=ease(amount+phase*reach*4*amount*(1-amount));
   const bend=.13+.46*ring+.31*pinky+.23*index-.11*thumb;
   const lag=(sweep-follow)*(.39+2.3*bend);
   const dx=(488-u)*.101*(1-.056*sweep*sweep)+curl*(lag-fan*flex*bend)
          +2.9*thumb*(1-amount)*ease((t-.18)/.26);
   const dy=508+79*t-curl*((1-spread)*(4.7+2.5*bend)+flex*bend*5.3);
   return pos(edgeOn+(dx-edgeOn)*spread,length+(dy-length)*e)
  })
 }
 function sleeve(side,state,map,fore){
  const [S,E,W]=joint(side);
  const axis=yy=>yy<E.y?S.x+(E.x-S.x)*(yy-S.y)/(E.y-S.y):E.x+(W.x-E.x)*Math.min(1,(yy-E.y)/(W.y-E.y));
  const pos=(off,ty)=>{const yy=y(ty);return map(axis(yy)-side*off*k,yy)};
  palm(side,state,pos);
  const tug=ease((state.upper-.8)/1.33);
  // Roll the outer cap toward the collar at intermediate angles. Keep
  // the inside edge underneath the seam and leave the elbow unchanged.
  const capRise=5.6*bump(state.upper,.61,1.06,1.27,1.67);
  textureMesh(artHD.blue,fore?[760,467,211,535]:[760,50,211,952],16,90,(u,v)=>{
   const ty=sleeveY(v)-9*tug*(1-ease((v-67)/259));
   const curve=-1.8*bump(ty,312,344,374,395)+3*bump(ty,376,406,435,470)-1.9*bump(ty,446,473,498,515);
   const point=pos((u-sleeveX(v))*sleeveW(v)-curve,ty);
   if(capRise&&v<345)point.y-=capRise*bump(v,71,102,170,345)*ease((824-u)/28);
   return point
  })
 }
 return {k,x,y,pin,joint,clothes,sleeve,hairY}
})();

function drawArmhole(state){
 const side=state.side,angle=state.upper-.13,raised=ease((angle-.44)/1.35);
 if(raised<=0)return;
 const S=blue()?AoiRig.joint(side)[0]:amber()?{x:side<0?108:326,y:324}:{x:side<0?103:331,y:334};
 const shoulderX=S.x,root=sheetPoint(shoulderX,S.y);
 const shrug=1-Math.cos(angle),ox=root.x+side*3*shrug,oy=root.y-14*shrug;
 const attach=(length,width)=>({x:ox+side*(length*Math.sin(angle)+width*Math.cos(angle)),y:oy+length*Math.cos(angle)-width*Math.sin(angle)});
 // The blue sleeve is narrower. Keep the end of the underarm panel
 // behind its inner contour, even when both arms reach overhead.
 const tuck=blue()?raised:0;
 const under=attach(53*raised+10,-24+9*tuck),top=attach(37*raised+9,16);
 const neck=sheetPoint(shoulderX-side*29,S.y-21);
 const rib=sheetPoint(shoulderX-side*(blue()?39:43),S.y+64);
 const hollow=sheetPoint(shoulderX+side*raised*(16-15*tuck),S.y+28-19*raised);
 const cloth=c.createLinearGradient(top.x,top.y,rib.x,rib.y);
 const seam=blue()?outfitSeam:amber()?kohakuSeam:mintSeam;
 cloth.addColorStop(0,seam[0]);cloth.addColorStop(.45,seam[1]);cloth.addColorStop(1,seam[2]);
 c.save();c.beginPath();c.moveTo(neck.x,neck.y);
 c.quadraticCurveTo(ox,oy-8,top.x,top.y);c.lineTo(under.x,under.y);
 c.quadraticCurveTo(hollow.x,hollow.y,rib.x,rib.y);c.lineTo(neck.x,neck.y);
 c.fillStyle=cloth;c.fill();c.beginPath();c.moveTo(under.x,under.y);
 c.quadraticCurveTo(hollow.x,hollow.y,rib.x,rib.y);c.strokeStyle=seam[3];c.lineWidth=1.3;c.stroke();c.restore()
}
function drawPrintArm(side,fore=false){
 const state=armStates[side<0?0:1];
 const [shoulder,elbow,wrist]=blue()?AoiRig.joint(side):amber()?[{x:side<0?108:326,y:324},{x:side<0?96:338,y:512},{x:side<0?53:381,y:737}]:[{x:side<0?103:331,y:334},{x:side<0?92:342,y:518},{x:side<0?55:379,y:720}];
 const swing=state.waveSwing||0;
 const loose=1-ease((Math.abs(state.upper-.13)+Math.abs(state.bend+.13))/.82);
 const trail=loose*side*stance.pend;
 const tilt1=state.upper-.13+.034*swing+.52*trail;
 const tilt2=state.upper+state.bend+.41*swing+trail;
 const tilt3=tilt2+state.wrist+.26*(state.waveFollow||0)+side*loose*stance.pend2;
 const shrug=1-Math.cos(tilt1),origin=sheetPoint(shoulder.x,shoulder.y);
 origin.x+=side*3*shrug;origin.y-=14*shrug;
 function rotate(x,y,a){let cs=Math.cos(a),sn=Math.sin(a);return {x:x*cs+side*y*sn,y:y*cs-side*x*sn}}
 function bone(end,begin,pivot,ang,scale){let d=rotate(end.x-begin.x,end.y-begin.y,ang);return {x:pivot.x+d.x*scale,y:pivot.y+d.y*scale}}
 const e=bone(elbow,shoulder,origin,tilt1,state.upperScale);
 let depth=state.foreScale;
 if(state.bend<-.65&&(!feed||reviewStart!==null)){
  const inward=-side*rotate(wrist.x-elbow.x,wrist.y-elbow.y,tilt2).x;
  if(inward>0){
   const midline=sheetPoint(217,e.y).x;
   const fingers=112*Math.max(0,-Math.sin(tilt3))+18*Math.abs(Math.cos(tilt3));
   const space=side*(e.x-midline)-fingers-9;
   depth=Math.min(depth,Math.max(.44,space/inward));
  }
 }
 const w=bone(wrist,elbow,e,tilt2,depth);
 const map=(x,y)=>{
  const joint=ease((y-elbow.y+37)/74),cuff=ease((y-wrist.y+22)/44);
  const axisX=y<elbow.y?shoulder.x+(elbow.x-shoulder.x)*(y-shoulder.y)/(elbow.y-shoulder.y):elbow.x+(wrist.x-elbow.x)*Math.min(1,(y-elbow.y)/(wrist.y-elbow.y));
  const axis={x:axisX,y},upper=bone(axis,shoulder,origin,tilt1,state.upperScale),fore=bone(axis,elbow,e,tilt2,depth),hand=bone(axis,wrist,w,tilt3,1);
  const across=rotate(x-axisX,0,(tilt1*(1-joint)+tilt2*joint)*(1-cuff)+tilt3*cuff);
  const drape=bump(y,379,468,546,706)*stance.cloth;
  const softness=drape*(.47*stance.clothY+side*.37*stance.clothX);
  const px=(upper.x*(1-joint)+fore.x*joint)*(1-cuff)+hand.x*cuff+across.x+softness*Math.sin(tilt1)*.59;
  const py=(upper.y*(1-joint)+fore.y*joint)*(1-cuff)+hand.y*cuff+across.y+softness*.6;
  const anchor=sheetPoint(x,y),free=ease((y-(shoulder.y-35))/68);
  if(y<shoulder.y+33&&tilt1>.55){
   const grip=ease((tilt1-.55)/1.05);
   const arc=rotate(x-shoulder.x,y-shoulder.y,tilt1*(.9+.1*free));
   const bx=origin.x+arc.x,by=origin.y+arc.y;
   return {x:(anchor.x+(px-anchor.x)*free)*(1-grip)+bx*grip,y:(anchor.y+(py-anchor.y)*free)*(1-grip)+by*grip}
  }
  return {x:anchor.x+(px-anchor.x)*free,y:anchor.y+(py-anchor.y)*free}
 };
 sleeveHD(side,state,map,fore);
 if(!fore&&skeletonView&&!s.obs)drawJoints.push(()=>{c.save();c.strokeStyle='#008679';c.lineWidth=2;c.beginPath();c.moveTo(origin.x,origin.y);c.lineTo(e.x,e.y);c.lineTo(w.x,w.y);c.stroke();for(const p of [origin,e,w]){c.beginPath();c.arc(p.x,p.y,4,0,Math.PI*2);c.fillStyle='orange';c.fill()}c.restore()})
}
