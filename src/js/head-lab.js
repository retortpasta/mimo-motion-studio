// A deterministic 12-second performance. Every time is freshly seekable.
// The same normalized turn drives both versions, with 1 mapped to 15 degrees.
function headCue(t){
 const go=(a,b)=>ease((t-a)/(b-a)),arc=(a,b,c,d)=>go(a,b)-go(c,d);
 const yaw=15*(go(.28,1.14)-2*go(1.86,3)+go(3.65,4.38)
  +.91*arc(4.42,5.13,5.38,6.42)-arc(6.47,7.26,7.74,8.77)+arc(7.74,8.77,9.46,10.35)
  -.63*arc(9.88,10.52,10.76,11.44));
 const pitch=10*(-go(4.46,5.04)+2*go(5.36,6.02)-go(6.23,6.67)-.64*arc(6.56,7.21,7.7,8.85)+.75*arc(7.7,8.85,9.48,10.08)-.4*arc(9.78,10.33,10.76,11.39));
 const blink=Math.max(...[1.92,4.06,6.63,7.86,10.54].map((a,i)=>bump(t,a,a+.094,a+(i===2?.243:.133),a+(i===2?.452:.314))));
 const start=7.16,segment=.48;
 const i=Math.floor((t-start)/segment),letter='AIUEO'[i]||'';
 const u=(t-start)-segment*i;
 const mouth=letter?bump(u,0,.112,.319,.48):0;
 return {yaw,pitch,blink,vowel:letter,open:mouth,
  eye:.47*(go(.18,.61)-2*go(1.74,2.26)+go(3.49,4.13))+.32*arc(4.27,4.82,5.42,6.11)-.44*arc(6.33,6.87,7.54,8.32)+.49*arc(7.54,8.32,9.32,9.88)-.39*arc(9.81,10.21,10.6,11.24),
  eyeV:-.36*arc(4.32,4.76,5.23,5.83)+.38*arc(5.24,5.83,6.16,6.56)}
}

let hairKeys;
function sampleHair(t){
 if(!hairKeys){
  hairKeys=[];
  const nodes={},dt=1/100;
  let prev=0,prevY=0;
  const spring=(k,x,f,d)=>oscillator(nodes[k]??={x:0,v:0},x,dt,f,d);
  for(let i=0;i<=1200;i++){
   const q=headCue(i/100);
   const speed=(q.yaw-prev)/(15*dt),lift=(q.pitch-prevY)/(10*dt);
   prev=q.yaw;prevY=q.pitch;
   const force=bound(-speed*4.7,-16,16);
   const mid=spring('m',force*.67,14,.69),end=spring('e',mid*1.3+.23*force,11.4,.58);
   const rear=spring('r',force*.54,10.7,.71),back=spring('b',rear*1.43,9.6,.6);
   const bangs=spring('f',force*.49,19.5,.77),fall=spring('y',-lift*2.6,15,.65);
   hairKeys.push({mid,end,rear,back,bangs,fall,fan:.23*Math.abs(end),slosh:.45*bangs})
  }
 }
 const q=bound(t*100,0,1200),i=Math.floor(q),a=hairKeys[i],b=hairKeys[i+1]||a;
 const pose={};for(let k in a)pose[k]=a[k]+(b[k]-a[k])*(q-i);
 return pose
}
function headSequence(seconds){return {...headCue(seconds),...sampleHair(seconds)}}
let labBase,labFrame,labBodyPass=false,labDrawing=false;
function renderHeadPair(canvas,q){
 if(!artHD)return;
 const W=canvas.width/2,H=canvas.height;
 const before={c,B,stance,v,face:s.face,arms:armStates.slice(),j:drawJoints,sk:skeletonView};
 const dest=canvas.getContext('2d');
 try{
  if(!labBase||labBase.width!==W||labBase.height!==H){
   labBase=document.createElement('canvas');labFrame=document.createElement('canvas');
   labBase.width=labFrame.width=W;labBase.height=labFrame.height=H;
   c=labBase.getContext('2d');
   const sky=c.createRadialGradient(W/2,H*.45,W*.23,W/2,H*.38,W*.83);
   sky.addColorStop(0,'#ffffff');sky.addColorStop(.69,'#e7f3ff');sky.addColorStop(1,'#cbdcfd');
   c.fillStyle=sky;c.fillRect(0,0,W,H);
   const z=W/320;
   c.translate(W/2-217*z,H*.054);c.scale(z,z);
   labBodyPass=true;bindPose();labBodyPass=false
  }
  labDrawing=true;v=0;s.face=0;skeletonView=false;
  const {yaw=0,pitch=0,blink=0,open=0,vowel=''}=q;
  stance=new Proxy({...q,yaw:yaw/15,nod:pitch/10,vowel},{get:(o,key)=>o[key]??0});
  B={rig:stance,tuck:0,flight:0,nod:0,bow:0,smile:false};
  c=labFrame.getContext('2d');
  const scale=W/320;
  if(detail===undefined)detail=makeDetail();
  for(let i=0;i<2;i++){
   c.resetTransform();c.drawImage(labBase,0,0);
   c.translate(W/2-217*scale,H*.054);c.scale(scale,scale);
   (i?aoiFace:aoiLegacy)(blink,open,!!detail);
   dest.drawImage(labFrame,i*W,0)
  }
  dest.fillStyle='#fff';dest.fillRect(W-2,0,4,H)
 }finally{
  c=before.c;B=before.B;stance=before.stance;v=before.v;s.face=before.face;
  armStates.splice(0,2,...before.arms);drawJoints=before.j;skeletonView=before.sk;labBodyPass=false;labDrawing=false
 }
}

let releaseLab=null;
function openHeadLab(){if(!blue()||!artHD)return;
 const dialog=document.getElementById('headLabDialog');
 if(dialog.open)return;
 releaseLab?.();
 const byId=name=>dialog.querySelector('#hl'+name);
 const canvas=byId('Canvas'),play=byId('Play'),seek=byId('Seek');
 const yaw=byId('Yaw'),pitch=byId('Pitch'),blink=byId('Blink');
 const vowels=Array.from(dialog.querySelectorAll('[data-vowel]'));
 const modes=Array.from(dialog.querySelectorAll('[data-hl-mode]'));
 const events=new AbortController();
 const on=(node,type,fn)=>node.addEventListener(type,fn,{signal:events.signal});
 const span=Number(seek.max);
 let current,seconds=0,startTime=0,requestId=null;
 let drag=null,hair=null,hairFrame=null;
 function setViewType(name){
  dialog.dataset.view=name;
  for(const button of modes)button.setAttribute('aria-pressed',String(button.dataset.hlMode===name));
  canvas.setAttribute('aria-label',name==='pair'?'同じ角度と表情で比較。左が修正前、右が修正後。':name==='before'?'修正前のアオイ':'修正後のアオイ')
 }
 function playback(running){
  play.classList.toggle('hlPlaying',running);
  play.querySelector('span').textContent=running?'一時停止':'デモ再生'
 }
 function stop(){
  if(requestId!==null)cancelAnimationFrame(requestId);
  requestId=null;playback(false)
 }
 function show(pose){
  current=pose;
  renderHeadPair(canvas,pose);
  seek.value=seconds;
  byId('Time').textContent=seconds.toFixed(1)+' / '+span+'秒';
  seek.setAttribute('aria-valuetext',seconds.toFixed(1)+'秒');
  yaw.value=pose.yaw;pitch.value=pose.pitch;blink.value=pose.blink*100;
  function angle(n,neg,pos){return (n<0?neg:n>0?pos:'')+Math.abs(n)+'°'}
  function write(name,node,txt){
   byId(name+'Val').textContent=txt;
   node.setAttribute('aria-valuetext',txt)
  }
  write('Yaw',yaw,angle(+yaw.value,'左 ','右 '));
  write('Pitch',pitch,angle(+pitch.value,'上 ','下 '));
  write('Blink',blink,blink.value+'%');
  const selected=pose.open>.04?(pose.vowel||'A'):'';
  for(const button of vowels)button.setAttribute('aria-pressed',String(button.dataset.vowel===selected))
 }
 function takeControl(){
  endDrag();stop();
  if(hairFrame!==null)cancelAnimationFrame(hairFrame);
  hairFrame=null;hair=null
 }
 function manual(vowel=current.vowel,opening=current.open){
  takeControl();seconds=0;
  show({yaw:+yaw.value,pitch:+pitch.value,blink:blink.value/100,open:opening,vowel})
 }
 function neutral(angle){
  takeControl();seconds=0;
  show({yaw:angle,pitch:0,blink:0,open:0,vowel:''})
 }
 function run(now){
  if(!dialog.open)return;
  seconds=Math.max(0,now-startTime)/1000%span;
  show(headSequence(seconds));
  requestId=requestAnimationFrame(run)
 }
 function endDrag(e){
  if(!drag||e&&e.pointerId!==drag.id)return;
  const {id}=drag;
  drag=null;
  if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id)
 }
 // Free dragging only. Integrate short, bounded impulses in model degrees
 // so a finger moving beyond the rotation limits cannot build up energy.
 const decay=.057;
 const still={eye:0,eyeV:0,bangs:0,mid:0,end:0,rear:0,back:0,fall:0,fan:0,slosh:0};
 function advanceHair(now){
  const h=hair;
  if(now-h.last>=680){hair=null;return still}
  const node=h.nodes;
  while(h.time<now){
   const next=Math.min(now,h.time+10),dt=(next-h.time)/1000;
   h.time=next;
   const fade=Math.exp(-.5*dt/decay),turn=h.turn*fade,lift=h.lift*fade;
   h.turn*=fade*fade;h.lift*=fade*fade;
   const spring=(k,goal,f,d)=>oscillator(node[k],goal,dt,f,d);
   const mid=spring('mid',.67*turn,17,.72),rear=spring('rear',.54*turn,14.3,.74);
   spring('end',1.23*mid+.17*turn,14.3,.60);
   spring('back',1.33*rear,12.5,.67);
   spring('bangs',.49*turn,21.5,.76);
   spring('fall',lift,17,.72)
  }
  const {mid,end,rear,back,bangs,fall}=node;
  return {mid:mid.x,end:end.x,rear:rear.x,back:back.x,bangs:bangs.x,fall:fall.x,
   fan:.23*Math.abs(end.x),slosh:.45*bangs.x,eye:h.eye*Math.exp(-(now-h.eyeStart)/80),eyeV:h.eyeV*Math.exp(-(now-h.eyeStart)/80)}
 }
 function drift(){
  hairFrame=null;
  if(!dialog.open||!hair)return;
  const now=performance.now();
  // Skip a redundant paint when a move already drew this frame.
  if(now-hair.time>=7){
   current={...current,...advanceHair(now)};
   renderHeadPair(canvas,current)
  }
  if(hair)hairFrame=requestAnimationFrame(drift)
 }
 function dragPose(dx,dy){
  const now=performance.now();
  const strands=hair?advanceHair(now):current;
  if(!hair){
   const nodes={};
   for(const key of ['bangs','mid','end','rear','back','fall'])nodes[key]={x:strands[key]||0,v:0};
   hair={nodes,time:now,last:now,turn:0,lift:0,eye:current.eye||0,eyeV:current.eyeV||0,eyeStart:now}
  }
  hair.turn=bound(hair.turn-dx*4.7/(15*decay),-14,14);
  hair.lift=bound(hair.lift-dy*2.6/(10*decay),-8,8);
  hair.last=now;seconds=0;
  show({...current,...strands,yaw:+yaw.value,pitch:+pitch.value});
  if(hairFrame===null)hairFrame=requestAnimationFrame(drift)
 }
 on(canvas,'pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||drag)return;
  e.preventDefault();stop();
  const width=canvas.getBoundingClientRect().width/2;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:+yaw.value,pitch:+pitch.value,
   gain:30/Math.min(245,Math.max(85,width*.56))};
  canvas.setPointerCapture(e.pointerId)
 });
 on(canvas,'pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const lastYaw=yaw.value,lastPitch=pitch.value;
  drag.yaw=Math.max(-15,Math.min(15,drag.yaw+(e.clientX-drag.x)*drag.gain));
  drag.pitch=Math.max(-10,Math.min(10,drag.pitch+(e.clientY-drag.y)*drag.gain));
  drag.x=e.clientX;drag.y=e.clientY;
  yaw.value=drag.yaw;pitch.value=drag.pitch;
  if(yaw.value!==lastYaw||pitch.value!==lastPitch)dragPose(yaw.value-lastYaw,pitch.value-lastPitch)
 });
 for(const evt of ['pointerup','pointercancel','lostpointercapture'])on(canvas,evt,endDrag);
 for(const button of modes)on(button,'click',()=>{endDrag();setViewType(button.dataset.hlMode)});
 releaseLab=()=>{takeControl();events.abort();releaseLab=null};
 on(dialog,'close',()=>{if(!dialog.open)releaseLab?.()});
 on(byId('Close'),'click',()=>dialog.close());
 on(byId('Reset'),'click',()=>neutral(0));
 on(play,'click',()=>{
  if(requestId!==null)return stop();
  takeControl();
  playback(true);startTime=performance.now()-seconds*1000;
  requestId=requestAnimationFrame(run)
 });
 on(seek,'pointerdown',stop);
 on(seek,'input',()=>{
  takeControl();seconds=Number(seek.value);show(headSequence(seconds))
 });
 for(const range of [yaw,pitch,blink]){
  on(range,'pointerdown',stop);
  on(range,'input',()=>manual())
 }
 for(const button of vowels)on(button,'click',()=>{
  const value=button.dataset.vowel;
  manual(value,value?1:0)
 });
 setViewType('pair');dialog.showModal();dialog.scrollTop=0;neutral(15)
}

