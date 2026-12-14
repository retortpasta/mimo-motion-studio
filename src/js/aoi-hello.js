// Angles are measured from the relaxed arm. A wrist reversal trails the elbow.
// Pose timing lives in seconds so it also works with camera-independent playback.
let helloNow=null;
function aoiWave19(time){
 const t=time;
 const rise=(a,b)=>ease((t-a)/(b-a)),gate=(a,b,c,d)=>rise(a,b)-rise(c,d);
 const shoulder=gate(.028,.711,2.025,2.695);
 const facePalm=gate(.29,.708,2.156,2.625);
 const at=x=>{
  // Unequal extrema give a larger first beat and a quiet release.
  const keys=[[.53,0],[.77,.74],[1.06,-1],[1.35,.88],[1.61,-.73],[1.865,.54],[2.107,-.32],[2.34,0]];
  for(let i=1;i<keys.length;i++){
   const [a,u]=keys[i-1],[b,w]=keys[i];
   if(x>=a&&x<=b)return u+(w-u)*(.5-.5*Math.cos(Math.PI*(x-a)/(b-a)))
  }return 0
 };
 const sweep=at(t),follow=at(t-.057);
 const elbow=gate(.025,.584,2.055,2.69);
 const high=gate(.33,.765,1.97,2.35);
 return {upper:.13+.953*shoulder+.053*high+.01*at(t+.07),
  bend:-.13+1.852*elbow+.112*high+.182*gate(.02,.27,.28,.55)+.084*gate(2.01,2.2,2.22,2.49),
  wrist:.045*facePalm-.17*gate(.04,.32,.38,.64)+.098*gate(2.03,2.288,2.31,2.595),
  fore:1-.404*gate(.055,.33,.37,.664)-.4*gate(2.072,2.334,2.434,2.68),
  openHand:facePalm,sweep,follow,waveT:t,shoulder}
}
const AoiHello=(()=>{
 const track={"duration":7.6,"sampleRate":48000,"segments":[[0.56,0.8,"あっ"],[1.33,2.34,"こんにちは"],[2.9,3.705,"アオイです"],[4.32,5.385,"よろしくね"]],"phones":[[0.56,0.71,"a"],[0.71,0.8,"cl"],[1.33,1.495,"k"],[1.495,1.645,"o"],[1.645,1.69,"N"],[1.69,1.735,"n"],[1.735,1.82,"i"],[1.82,1.92,"ch"],[1.92,2.015,"i"],[2.015,2.05,"w"],[2.05,2.34,"a"],[2.9,3.06,"a"],[3.06,3.185,"o"],[3.185,3.31,"i"],[3.31,3.355,"d"],[3.355,3.475,"e"],[3.475,3.615,"s"],[3.615,3.705,"U"],[4.32,4.425,"y"],[4.425,4.535,"o"],[4.535,4.57,"r"],[4.57,4.66,"o"],[4.66,4.745,"sh"],[4.745,4.785,"I"],[4.785,4.87,"k"],[4.87,4.975,"u"],[4.975,5.03,"n"],[5.03,5.385,"e"]]};
 const fps=25,count=190,frames=[],loopTail=new Map();
 function speech(t){
  let sum=0,weights={A:0,I:0,U:0,E:0,O:0},op=0;
  for(const [a,b,sym] of track.phones){
   if(t<a-.085||t>b+.078)continue;
   const vowel=sym.toUpperCase();
   if(!(vowel in weights))continue;
   const span=b-a;
   const anticip=span>.12?.084:.067;
   const value=ease((t-a+anticip)/(anticip+.021))*(1-ease((t-b+.03)/.096));
   const level=sym===vowel?.13:({A:.90,I:.76,U:.72,E:.83,O:.86}[vowel]);
   const tail=span>.20?1-.29*ease((t-a-.10)/(span-.08)):1;
   weights[vowel]+=value;sum+=value;op+=value*level*tail
  }
  return {mouth:op/Math.max(1,sum),vowel:sum>.001?weights:''}
 }
 function cue(t,loop=false){
  const go=(a,b)=>ease((t-a)/(b-a)),arc=(a,b,c,d)=>go(a,b)-go(c,d);
  const pulse=(x,d=.27)=>arc(x,x+.089,x+.123,x+d);
  const arm=aoiWave19(t-.875);
  const bow=arc(5.34,5.947,6.071,6.85);
  // A single greeting ends in eye contact. A repeating one looks back
  // towards the starting mark, first with the eyes and then the neck.
  const glance=arc(-1,-.7,.345,.882)+(loop?go(7.035,7.475):0);
  const refocus=loop?go(6.93,7.095):0;
  const head=.82*glance-.14*arc(.72,.967,1.02,1.37)-.22*arc(1.43,1.93,2.22,2.75)+.18*arc(3.11,3.68,3.96,4.36)-.105*arc(4.47,4.93,5.05,5.58);
  const eyes=.57*(refocus+arc(-1,-.6,.174,.308))-.31*arc(.176,.323,.62,.966)+.09*arc(1.33,1.52,2.19,2.56)-.105*arc(3.03,3.27,3.59,3.95);
  const pitch=.12*glance-.37*arc(.37,.61,.68,.98)+.32*arc(1.15,1.485,1.57,2.04)
   -.16*arc(2.1,2.35,2.58,2.96)+.36*arc(3.17,3.476,3.54,3.97)-.26*arc(4.28,4.93,5.11,5.44)+.91*bow-.08*arc(6.62,6.956,7.01,7.39);
  const lean=.19*(arc(-1,-.6,.51,1.08)+(loop?go(7.04,7.54):0))+.245*arc(.74,1.6,2.65,3.6)-.27*arc(3.17,3.91,4.31,5.45);
  const roll=.037*glance-.102*arc(.84,1.5,2.3,2.91)+.056*arc(2.98,3.68,3.78,4.37)-.145*arc(4.28,4.94,5.07,5.6)+.025*arc(6.48,6.96,7.14,7.58);
  const blink=Math.max(pulse(.268,.239),pulse(2.56),pulse(3.91,.235),arc(5.4,5.55,6.235,6.567));
  const smile=arc(1.73,2.12,2.31,2.52)+arc(4.61,5.1,6.29,6.69);
  return {...arm,...speech(t),head,eyes,pitch,lean,roll,bow,blink,smile,
   raiseBrow:arc(.19,.476,.695,1.21),eyeV:-.25*arc(.18,.35,.648,1.14)+.39*bow}
 }
 function compile(){
  if(frames.length===count)return;
  const keep={s,t,start,action,armExercise,exerciseStart,reviewStart,closeReview,touchTest,split,B,spr,pullX,pullY,u,v,arms:armStates.slice()};
  try{
   s={...s,avatar:'aoi',face:0,body:56,shoulder:66,breath:51,wind:56,drape:57,response:1,inertia:65,playDemo:false,sheetModel:true};
   split=0;touchTest=false;closeReview=true;reviewStart=0;
   spr={};B={};pullX=pullY=u=v=0;action=4;start=.875;armExercise='';exerciseStart=-20;
   for(let i=0;i<2;i++)armStates[i]={side:i?1:-1,upper:.13,bend:-.13,wrist:0,upperScale:1,foreScale:1,velocity:{}};
   const cache=[],preRoll=new Map();
   // Use the same simulation clock on both sides of the wrap. Each pre-roll
   // sample carries the previous cycle's bow recovery and trailing dynamics.
   for(let k=-190;k<(count-1)*4+1;k++){
    t=k*.01;
    const h=helloNow=k<0?cue(track.duration+t,true):cue(t);
    stepBody(.01,false,h.mouth,h.blink);
    B.lip=h.mouth;B.blink=h.blink;B.smile=h.smile>.45;B.bow=h.bow*.85;
    for(const a of armStates)sleevePose(a,.01);
    followStep(.01,0);
    Object.assign(B.rig,{eyeV:h.eyeV,vowel:h.vowel,raiseBrow:h.raiseBrow,joy:h.smile});
    if(k%4)continue;
    const sample={body:{...B},arms:armStates.map(a=>({...a,velocity:{...a.velocity}})),h};
    if(k<0){preRoll.set(count+k/4,sample);continue}
    cache.push(sample);
    if(t<6.52)continue;
    // Blend joint parameters, never two drawings. The two simulations
    // share the bow and breath blends in before the gaze shifts.
    const weight=ease((t-6.52)/.40),to=preRoll.get(k/4);
    function join(a,b){
     const o={...b};
     for(const key in a)if(typeof a[key]==='number'&&typeof b[key]==='number')
      o[key]=a[key]+(b[key]-a[key])*weight;
     return o
    }
    const body=join(sample.body,to.body);
    body.rig=join(sample.body.rig,to.body.rig);
    const arms=sample.arms.map((a,i)=>join(a,to.arms[i]));
    loopTail.set(k/4,{body,arms,h:to.h})
   }
   frames.splice(0,frames.length,...cache)
  }finally{
   helloNow=null;
   ({s,t,start,action,armExercise,exerciseStart,reviewStart,closeReview,touchTest,split,B,spr,pullX,pullY,u,v}=keep);
   armStates.splice(0,2,...keep.arms)
  }
 }
 function pose(i,loop=false){
  compile();i=bound(Math.round(i),0,count-1);
  return loop&&loopTail.has(i)?loopTail.get(i):frames[i]
 }
 function paint(canvas,i,style='portrait',guides=false,clear=true,loop=false){
  const frame=pose(i,loop);
  const keep={c,B,stance,v,face:s.face,arms:armStates.slice(),sk:skeletonView,j:drawJoints,labDrawing};
  const w=canvas.width,h=canvas.height;
  const hand=armStates;
  try{
   labDrawing=true;B=frame.body;stance=B.rig;v=0;s.face=0;
   skeletonView=guides;
   hand.splice(0,2,...frame.arms);
   c=canvas.getContext('2d');c.save();c.resetTransform();
   if(clear)c.clearRect(0,0,w,h);
   const wide=style==='full',head=style==='face',tt=i/25;
   // No camera truck in full view. In portrait, lead the hand slightly
   // so there is room for its outer arc without a sudden pan.
   const room=ease((tt-.32)/1.14)-ease((tt-3.28)/1.31);
   const f=wide?Math.min(w/1080,h/1575):head?Math.min(w/443,h/485):Math.min(w/800,h/900);
   const x=w*(.5+room*(wide?0:head?-.024:.099)),y=wide?(h-1464*f)*.5:head?h*.104:h*.074;
   c.translate(x-217*f,y);c.scale(f,f);
   paintHD(B.blink,B.lip,0);
   return frame
  }finally{
   c.restore();c=keep.c;B=keep.B;stance=keep.stance;v=keep.v;s.face=keep.face;
   armStates.splice(0,2,...keep.arms);drawJoints=keep.j;skeletonView=keep.sk;labDrawing=keep.labDrawing
  }
 }
 return {paint,pose,cue,track,fps,count}
})();

