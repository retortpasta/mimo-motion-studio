// Joint offsets in the front drawing, with the pelvis as the turning point.
// Dynamics are simulated once per time step. Painting a pose never advances a spring.
function followStep(dt,angle){
 const sin=Math.sin,cos=Math.cos;
 const g=s.body*.01,cloth=(s.drape??62)*.01,signal=(s.inertia??67)/67;
 
 const amp=touchTest?0:reviewStart===null&&feed?.12:1;
 const bend=action===9?t-start:-1;
 const drift=(closeReview?.16:1)*amp*g*(.67*sin(1.54*t-.33)+.26*sin(2.49*t+.4)+.22*sin(.78*t));
 // An intentional glance, a weight shift, then a return to rest.
 const look=bump(bend,0,.42,.72,1.27)-.94*bump(bend,.78,1.34,1.75,2.38)+.30*bump(bend,1.94,2.48,2.55,3.21);
 const focus=bump(bend,0,.2,3.38,3.72);
 const wave=B.hand;
 const fixed=bump(t,11.84,12.32,14.05,14.69)*(reviewStart!==null?1:0);
 const slip=(1-.8*focus)*(1-.6*fixed);
 const lead=helloNow?helloNow.lean:drift*slip+look*(.64+.59*g)+.41*u-.39*wave+.29*B.look;
 const dial=Math.min(1.5,signal);
 const gaze=helloNow?helloNow.eyes:bound(lead+.69*u+.54*B.look+.27*wave,-1,1);
 const pitch=helloNow?helloNow.pitch:bound(.43*v+(touchTest?0:.17*sin(1.75*t+.54)*g)+.87*B.bow+.74*B.nod-.19*B.flight+.19*B.crouch,-1,1);
 function move(name,goal,rate,loss=.8){
  const r=spr[name]??={x:0,v:0};
  return oscillator(r,goal,dt,rate,loss)
 }
 const grabX=move('baseVX',bound(pullX/Math.max(dt,.008),-730,730),27,.8);
 const grabY=move('baseVY',bound(pullY/Math.max(dt,.008),-660,660),27,.8);
 pullX=pullY=0;
 const tuning=responseProfile(),mix=tuning.blend;
 // Read the same target in parallel. Keep a small joint-to-joint offset.
 const headCommand=lead-grabX*.00067*dial;
 const eye=move('fixate',gaze,Math.min(108,29*tuning.face),.94);
 const yaw=move('pan',helloNow?helloNow.head:blue()?bound(gaze+.13*B.look,-1,1):gaze*.76+.19*B.look,13*tuning.face,.91);
 const head=move('balance',headCommand,11.8*tuning.face,.89);
 const chest=move('ribs',head*(1-mix)+headCommand*mix,9.5*tuning.body,.91);
 const hip=move('pelvis',chest*(1-mix*.78)+headCommand*mix*.78,7.75*tuning.body,.94);
 const nod=move('pitch',pitch,14*tuning.face,.91);
 const roll=move('earLine',helloNow?helloNow.roll:.84*angle+.123*(head*(1-mix)+headCommand*mix)+.67*B.tilt-.03*wave+.012*g*sin(2.9*t),14*tuning.face,.92);
 const [l,r]=armStates;
 const left=Math.sin(l.upper),right=Math.sin(r.upper);
 const diff=left-right, reach=ease((Math.min(l.upper,r.upper)-1.25)/1.2);
 const sh=s.shoulder/100;
 const lift=(a)=>ease((a-.15)/2.05);
 // Shared clavicle and sleeve pivots. The rib cage reacts before the pelvis settles.
 const collarL=move('clavL',sh*(17*lift(l.upper)+5*left+5*wave),13*tuning.body,.88);
 const collarR=move('clavR',sh*(17*lift(r.upper)+5*right),13*tuning.body,.88);
 const hips=.20*B.x+11*hip-9*diff+3*g*sin(.87*t);
 const bank=.37*B.roll+.054*chest+.017*diff;
 const lean=hips+bank*263+10*diff+10*chest;
 const tilt=-.017*diff-.022*hip-.008*g*sin(.83*t);
 const compression=42*B.crouch+7*B.impact;
 // Project the torso around the waist. The head dips a little after
 // the clavicles and settles independently when the torso straightens.
 const bowDepth=blue()?bound(move('bowDepth',B.bow,17.8,.83)):0;
 const dip=47*B.bow+10*B.nod-.22*B.rise-6*reach+6*B.crouch+3.4*(chest*chest);
 const leadX=bound((head-chest)*12+5*yaw,-10,10);
 const leadY=bound(B.headY*.25-.008*grabY*dial+1.8*sin(t*2.3)*g,-5,7);
 const headX=lean+leadX+107*roll;
 const headY=dip+compression-96*B.flight+leadY;
 // Moving suspension points, in the same units as the front drawing.
 function velocity(id,x,cap){
  const r=spr[id]??={prev:x,v:0};
  if(dt>0){r.v+=(bound((x-r.prev)/dt,-cap,cap)-r.v)*(1-Math.exp(-28*dt));r.prev=x}
  return r.v
 }
 const vx=velocity('crownX',headX,290),vy=velocity('crownY',headY,470),spin=velocity('turnRate',roll,1.95);
 const across=velocity('jacketX',lean,200),up=velocity('jacketY',headY-leadY,460);
 const sway=sin(1.83*t+.06)+.42*sin(3.34*t+.61);
 const breeze=amp*(1-.9*focus)*(closeReview?.14:1)*sway;
 const air=s.wind/100;
 const flow=bound(60*sin(roll)-(blue()?bound(3.52*spr.pan.v,-18,18)*dial:0)-dial*(vx*.068+spin*5+.020*grabX)+3.6*breeze,-25,25);
 const loose=tuning.loose;
 const hairMid=move('hairMid',flow*.59,13.6*loose,.73);
 const hairEnd=move('hairEnd',hairMid*1.37+flow*.28-.019*spr.hairMid.v*dial,10.9*loose,.64);
 const rearMid=move('rearMid',flow*.57-.01*vx*dial,10.5*loose,.75);
 const rearEnd=move('rearEnd',1.49*rearMid-.016*spr.rearMid.v*dial,8.9*loose,.68);
 const fringe=move('fringe',.32*flow-.011*spr.pan.v*34*dial,17.7*loose,.76);
 const fall=move('hairFall',bound(-(.055*vy+.021*grabY+(blue()?spr.pitch.v*2.48:0))*dial,-21,21),15.5*loose,.63);
 const spread=move('fan',.26*Math.abs(flow)+.01*Math.abs(vy)*dial+1.9*breeze,11.3*loose,.74);
 const clothX=move('fabric',bound(-(.057*across+.015*grabX)*dial+bank*33,-13,13),12.8*loose,.70);
 const clothY=move('jolt',bound(-(.036*up+.015*grabY)*dial,-13,13),17*loose,.78);
 const waist=move('waist',.65*clothX-.055*velocity('seat',hips,110)*dial,9.4*loose,.72);
 const hood=move('hood',.63*clothY-.038*(spr.clavL.v+spr.clavR.v)*dial,13.2*loose,.71);
 const sleeve=move('sleeve',bound(-(.00049*across+.000085*grabX)*dial+.20*bank,-.083,.083),10.8*loose,.76);
 const settle=move('settle',sleeve,8.2*loose,.7);
 const slosh=move('glints',bound(-.25*spr.fixate.v-.021*vx,-9,9)*dial,19*loose,.74);
 // Secondary living-animation springs: bust, skirt, ears, twin-tails, accessories & eye jiggle.
 const liveAnim=reviewStart===null&&!touchTest&&!helloNow;
 const airX=spr.air?.x||0,airV=spr.air?.v||0;
 const bustY=move('bustY',bound(-(.028*up+.018*grabY-3.8*airX-.65*airV+10*B.impact-6.5*B.flight)*dial,-11,11),13.5*loose,.44);
 const bustX=move('bustX',bound(-(.022*across+.012*grabX+2.4*spr.pan.v)*dial+bank*16,-8,8),12.2*loose,.46);
 const bustScale=move('bustScale',bound(.034*airX-.0026*bustY,-.045,.055),11*loose,.52);
 const skirtX=move('skirtX',bound(-(.066*across+.024*grabX)*dial+bank*36-hips*.22+3.4*breeze,-20,20),8.2*loose,.48);
 const skirtFlare=move('skirtFlare',bound(.095*B.flight+.048*B.impact+.016*Math.abs(spr.pan.v)+.018*Math.abs(breeze)+.0005*Math.abs(across),0,.18),9.6*loose,.52);
 const skirtWave=amp*(.72*sin(2.45*t+.3)+.36*sin(3.95*t+1.4));
 // Periodic subtle ear twitches during live idle
 const twitchPulse=(period,offset)=>{
  if(!liveAnim)return 0;
  const ph=(t+offset)%period;
  return bump(ph,0,.06,.11,.24)*sin(ph*Math.PI/.12)*.32;
 };
 const earMood=s.face===1?.20:s.face===3?.34:s.face===2?-.26:0;
 const earDropL=move('earDropL',bound(earMood+.18*B.bow-.0012*vy*dial+.04*roll+twitchPulse(6.1,1.3),-.35,.55),16.5*loose,.40);
 const earDropR=move('earDropR',bound(earMood+.18*B.bow-.0012*vy*dial-.04*roll+twitchPulse(8.7,4.2),-.35,.55),16.5*loose,.40);
 const accSwing=move('accSwing',bound(flow*.86-.024*vx*dial+3.6*breeze,-28,28),11.0*loose,.44);
 const accBounce=move('accBounce',bound(-(.044*vy+.019*grabY)*dial+6*B.impact,-18,18),14.2*loose,.46);
 const twinL=move('twinL',bound(flow*1.08+4.6*sin(1.92*t+.2)*amp-.026*vx*dial,-32,32),8.5*loose,.46);
 const twinR=move('twinR',bound(flow*1.08+4.6*sin(1.92*t+1.35)*amp-.026*vx*dial,-32,32),8.8*loose,.46);
 const eyeJiggleX=move('eyeJigX',bound(-.34*spr.fixate.v-.015*vx,-7,7)*dial,23,.36);
 const eyeJiggleY=move('eyeJigY',bound(-.26*spr.pitch.v-.012*vy,-5,5)*dial,23,.36);
 const microEyeX=liveAnim?(.042*sin(1.13*t)+.025*sin(2.87*t+1.2)):0;
 const microEyeY=liveAnim?(.028*sin(.91*t+.7)+.016*sin(2.31*t)):0;
 const neonGlow=.5+.5*sin(2.7*t);
 const vowelVal=s.mint&&reviewStart===null?AoiSpeech.choose(dt,B.lip):'';
 B.bobX=air*hairEnd;B.bobY=air*fall;B.sway=air*spread;
 B.rig={hips,lean,bank,tilt,dip,bowDepth,compression,collarL,collarR,load:bound(hips/27,-1,1),
   leadX,leadY,yaw,nod,roll,eyeV:bound(v+microEyeY,-1,1),vowel:vowelVal,eye:bound((helloNow?1:.65)*eye+.42*u+microEyeX,-1,1),slosh,
   mid:air*hairMid,end:air*hairEnd,back:air*rearEnd,rear:air*rearMid,bangs:air*fringe,
   fall:air*fall,fan:air*spread,hem:waist*cloth,clothX:clothX*cloth,clothY:clothY*cloth,
   hood:hood*cloth,pend:sleeve,pend2:settle,breath:airX,cloth,
   bustX:bustX*cloth,bustY:bustY*cloth,bustScale:bustScale*cloth,
   skirtX:skirtX*cloth,skirtFlare:skirtFlare*cloth,skirtWave:skirtWave*cloth,
   earDropL,earDropR,accSwing:accSwing*air,accBounce:accBounce*air,
   twinL:twinL*air,twinR:twinR*air,eyeJiggleX,eyeJiggleY,neonGlow}
}
function wholePose(){return B.rig}
let stance;
function sheetPoint(x,y){
 const p=stance,dx0=x-217,z=Math.abs(dx0);
 const side=bound(dx0/26,-1,1);
 const upper=blue()?ease((687-y)/432):ease((735-y)/475),leg=ease((y-724)/604);
 const knee=ease((y-756)/279)*ease((1327-y)/292);
 const softness=(1-side*p.load)*(blue()?.29:1.95);
 const depth=bound((p.compression+17*B.tuck+softness)/51);
 const forward=Math.sqrt(depth*(2-depth));
 const kneeOffset=side*(11*forward+4.8*B.tuck)-p.hips*.17;
 const volume=(x-216-side*71)*.052*forward;
 let dx=(1-leg)*(p.hips+(p.lean-p.hips)*upper)+knee*(kneeOffset+volume);
 const roll=(p.tilt+(p.bank-p.tilt)*upper)*(1-leg);
 let dy=(1-leg)*p.compression+p.dip*upper+dx0*roll;
 dy+=knee*(6*forward-11*B.tuck)+leg*B.tuck*(-10-3*side);
 if(y<766){
  const bow=(p.bowDepth||0)*upper;
  dx+=dx0*.035*bow;
  dy+=bow*(5+5*ease(z/108));
  const outside=ease((z-18)/112), arm=dx0<0?p.collarL:p.collarR;
  const joint=outside*bump(y,240,310,354,530);
  const fabric=bump(y,289,388,477,607);
  const lower=blue()?bump(y,455,570,663,724):bump(y,475,634,700,760);
  const edge=outside*bump(y,242,280,302,373);
  const tension=arm*outside*bump(y,322,386,420,584);
  const fullness=1+.016*p.breath*fabric;
  dx+=dx0*(fullness-1)+side*(.14*tension-.12*joint*arm)
     +p.clothX*fabric*(.26+.59*outside)+lower*p.hem+edge*p.clothX*.5;
  dy+=-joint*arm-.38*tension+p.hood*edge+p.clothY*(.18+.70*outside)*fabric
     +p.clothY*.69*lower-.19*dx0*p.tilt*lower-2.4*p.breath*fabric;
 }
 return {x:x+dx,y:y+dy}
}

function paintJacket(){
 if(bodySurface===undefined)bodySurface=makeSleeveSurface(true);
 const body=sheetRig.body;
 if(bodySurface){bodySurface(body,0,sheetPoint);return}
 // Composite bands in model space so subpixel antialiasing does not open seams.
 paintBands(body,0,435,224,1478,5,sheetPoint,true)
}
let jacketBuffer,sleeveBuffer;
function paintBands(img,from,width,first,last,step,map,torso=false){
 const xoff=torso?100:500,yoff=torso?20:210;
 let buf=torso?jacketBuffer:sleeveBuffer;
 if(!buf){
  const el=document.createElement('canvas');el.width=torso?640:1450;el.height=torso?1570:1080;
  buf=el.getContext('2d');if(torso)jacketBuffer=buf;else sleeveBuffer=buf
 }
 buf.setTransform(1,0,0,1,0,0);buf.clearRect(0,0,buf.canvas.width,buf.canvas.height);
 for(let y=first;y<last;y+=step){
  const a=map(from,y),b=map(from+width,y),n=map(from,y+step);
  buf.setTransform((b.x-a.x)/width,(b.y-a.y)/width,(n.x-a.x)/step,(n.y-a.y)/step,a.x+xoff,a.y+yoff);
  const h=Math.min(step+1.9,img.height-y);
  buf.drawImage(img,from,y,width,h,0,0,width,h)
 }
 c.drawImage(buf.canvas,-xoff,-yoff)
}
const eyePatch=new Path2D('M158 146 Q163 133 181 140 Q198 143 203 158 Q202 174 180 173 Q160 172 158 146Z');
function paintBlink(amount){
 if(amount<.015)return;
 const closure=ease(amount);
 for(const flip of [false,true]){
  c.save();
  if(flip){c.translate(433,0);c.scale(-1,1)}
  c.clip(eyePatch);
  const skin=c.createLinearGradient(157,150,201,165);
  skin.addColorStop(0,'#ecc0b0');skin.addColorStop(.48,'#fce0d4');skin.addColorStop(1,'#ffe4da');
  c.fillStyle=skin;c.fillRect(155,132,52,47);
  if(closure<.94){
   c.save();c.translate(0,165*closure);c.scale(1,1-closure);
   if(flip){c.translate(433,0);c.scale(-1,1)}
   const x=flip?229:157;
   c.drawImage(sheetRig.head,x,138,47,34,x,138,47,34);c.restore()
  }
  if(closure>.65){
   c.globalAlpha=ease((closure-.65)/.26);c.strokeStyle='#482e37';c.lineWidth=3;c.lineCap='round';
   c.beginPath();c.moveTo(161,158);c.quadraticCurveTo(178,B.smile||s.face===1?144:169,199,159);c.stroke()
  }
  c.restore()
 }
}
function bobPoint(x,y){
 const distance=Math.abs(x-217);
 const strand=ease((distance-53)/49)*ease((y-106)/124);
 const side=x<217?-1:1;
 return {
  x:x+strand*(B.bobX+side*B.sway),
  y:y+strand*(B.bobY+.25*side*B.bobX)
 }
}
function paintHair(){
 const head=sheetRig.head;
 if(!s.wind){c.drawImage(head,0,0);return}
 if(bodySurface){bodySurface(head,0,bobPoint);return}
 // The canvas fallback pins the middle of the face and only flexes the edges.
 c.drawImage(head,153,0,128,250,153,0,128,250);
 for(let y=0;y<250;y+=2){
  for(const x of [0,281]){
   const width=x?154:153;
   const edge=bobPoint(x?332:102,y);
   const dx=edge.x-(x?332:102);
   const start=x?x:dx;
   c.drawImage(head,x,y,width,2,start,y,width+(x?dx:-dx),2.15)
  }
 }
}
