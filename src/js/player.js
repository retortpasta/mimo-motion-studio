function paintPrint(bl,m,a,dt){
 if(!sheetRig)return;
 const W=cv.width,H=cv.height;
 const inset=s.obs?0:Math.min(64*W/Math.max(1,cv.clientWidth),H*.16);
 const focus=closeReview||touchTest||s.bust&&reviewStart===null&&!neutralSheet;
 const autoWide=focus&&!closeReview&&!touchTest&&s.playDemo&&!feed?bump(autoClock%15,3.68,4.91,6.60,7.68):0;
 const f=(focus?Math.min(W/(706+627*autoWide),(H-inset)/615):Math.min(W/1360,(H-inset)/1740))*s.zoom;
 c.translate(W*(.5+s.x)-217.5*f,focus?H*s.y+52*f:(H-inset)*.5+H*s.y-630*f);
 c.scale(f,f);
 if(neutralSheet&&!specialCast()){c.drawImage(sheetRig.master,0,0);return}
 if(reviewStart===null){
  for(const state of armStates)sleevePose(state,dt);
  followStep(dt,a)
 }
 stance=wholePose();
 c.translate(0,-96*B.flight);
 paintHD(bl,m,a);
 paintedCast=s.avatar;

}

function frame(now){
if(headLabDialog.open||helloDialog.open||(isVTuber()&&!vtCache[s.avatar])){last=now;requestAnimationFrame(frame);return}
let dt=bound((now-last)/1000,0,(s.mint&&s.sheetModel!==false) ? .085 : .04);last=now
if(reviewStart!==null){
 renderReview(paused?0:dt);requestAnimationFrame(frame);return
}
if(paused&&layers.hidden&&adjust.hidden&&!reviewDirty&&
   cv.width===Math.round(cv.clientWidth*screenScale())&&cv.height===Math.round(cv.clientHeight*screenScale())){
 requestAnimationFrame(frame);return
}
reviewDirty=false;
if(paused)dt=0;{
t+=dt;let perform=s.mint&&s.playDemo&&!feed
if(perform)autoClock+=dt
if(s.mint){for(let [i,b] of [...moves.children].entries()){b.classList.toggle('on',i+1===action&&t-start<[.85,1.14,1,2.55,1.68,1,1.6,1.36][i])}
moves.children[3].disabled=!s.list.some(p=>p.id==='waveArm'&&p.show)}
let j=Math.max(0,1-(t-start)/.85),q=Math.sin(j*Math.PI*2)*j
trackInput(dt,perform);
speed+=((Math.sin(t*2.4)*s.wind/50+u-w)*38-speed*7)*dt;w+=speed*dt
let breath=Math.sin(t*2.15)*s.breath/100,bl=s.face===1||s.face===3?1:s.blink?Math.max(0,1-Math.abs(t%(1.4+240/s.blink)-1)*8):0,m=Math.max(s.open/100,[0,.5,.92,0][s.face])
if(s.face===0&&s.blink){
 const period=1.4+240/s.blink,bt=t%period;
 if(blue())bl=bump(bt,.903,.99,1.024,1.163);
 else if(s.mint){
  // Natural asymmetric anime blink (quick close 75ms, soft hold, gentle slow open 165ms) + occasional double-blink.
  const mainBlink=bump(bt,.88,.955,.985,1.15);
  const cycle=Math.floor(t/period);
  const dblBlink=(cycle%3===2)?bump(bt,1.22,1.29,1.31,1.44)*.92:0;
  bl=Math.max(mainBlink,dblBlink);
 }
}
if(perform&&s.face===0&&!ana){let z=autoClock%6
 if(z>1.5&&z<3.45||z>4.4&&z<5.25)m=Math.max(m,.13+.61*Math.abs(Math.sin(z*10.8)))}
if(pose&&!touchTest){if(s.face===0)bl=pose.blink;m=Math.max(m,pose.mouth)}
if(ana){
 ana.getByteTimeDomainData(buf);
 const rms=Math.sqrt(buf.reduce((n,y)=>n+(y-128)**2,0)/buf.length);
 m=Math.max(m,blue()?bound((rms-1.2)/13.8):Math.min(1,rms/15))
}
if(s.mint){
 const substeps=Math.max(1,Math.ceil(dt/.04));
 for(let i=0;i<substeps;i++)stepBody(dt/substeps,perform,m,bl);bl=B.blink;m=B.lip}
let r=screenScale(),W=Math.round(cv.clientWidth*r),H=Math.round(cv.clientHeight*r)
if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
c.clearRect(0,0,W,H);c.save()
let b=s.list.length?s.width:400,h=s.list.length?s.h:406,f=Math.min(W/b,H/h)*s.zoom*.91
if(s.mint&&s.sheetModel!==false&&sheetRig&&!split){
 paintPrint(bl,m,(touchTest?0:(pose?.angle||0))+s.tilt*Math.PI/180+.045*u,dt);c.restore();requestAnimationFrame(frame);return
 }
if(s.mint&&s.list.some(p=>p.id==='upperSleeve')){
 f=Math.min(W/3210,H/2180)*s.zoom;
 c.translate(W*(.5+s.x),H*(.5+s.y)+(h*.5-1330)*f);c.scale(f,f)
 }else if(s.mint){c.translate(W*(.5+s.x),H*(.5+s.y)+h*f*.017);c.scale(f,f)}
else{c.translate(W*(.5+s.x),H*(.5+s.y)-h*f*(breath*.012+(action===3?.18*Math.sin(j*Math.PI):0)-(action===1?.06*q:0)))
c.scale(f,f*(1+.012*breath))}let a=(perform?.038*Math.sin(autoClock*1.9):0)+(pose?.angle||0)+s.tilt*Math.PI/180+.075*u+.026*breath+(action===2?.34*q:0)
if(s.list.length){c.translate(-b/2,-h/2);if(s.mint){let su=u,sv=v;u=bound(u+B.look,-1,1);v=bound(v+B.down,-1,1);renderMinto(bl,m,a-(action===2?.34*q:0),dt);u=su;v=sv}else paint(bl,m,a)}else demo(bl,m,a)
c.restore()}
requestAnimationFrame(frame)}
const kinds=['体','頭','髪','目','瞳','閉じ目','口','開口']
