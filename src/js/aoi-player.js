const openHello=(()=>{
 const el=id=>document.getElementById('ah'+id),d=document.getElementById('helloDialog');
 const audio=el('Audio'),canvas=el('Canvas'),seek=el('Seek');
 const modes=[...d.querySelectorAll('[data-shot]')],go=[...d.querySelectorAll('[data-at]')];
 let cur=0,mode='portrait',rate=1,run=false,raf=null,startMs=0,usingAudio=false,token=0;
 const pressed=id=>el(id).getAttribute('aria-pressed')==='true';
 const set=(id,b)=>el(id).setAttribute('aria-pressed',String(b));
 function paint(i,force=false){
  i=bound(Math.round(i),0,end);
  if(!force&&i===cur)return;
  cur=i;
  AoiHello.paint(canvas,i,mode,pressed('Rig'),true,pressed('Loop'));
  seek.value=i;
  const sec=i/fps;
  el('Index').textContent=String(i).padStart(3,'0')+' F';
  el('Time').textContent=sec.toFixed(2)+' s';
  const line=AoiHello.track.segments.find(a=>sec>=a[0]-.04&&sec<a[1]+.17);
  el('Line').hidden=!pressed('Text')||!line;
  el('Line').textContent=line?line[2]:'';
  const active=i<23?0:i<72?1:i<134?2:3;
  el('Stage').textContent=go[active].textContent;
  go.forEach((b,k)=>b.setAttribute('aria-current',String(active===k)));
  seek.setAttribute('aria-valuetext',el('Stage').textContent+' '+i+'フレーム');
  // Move focus before disabling either endpoint; otherwise arrow keys stop reaching the dialog.
  if(d.open&&((!i&&document.activeElement===el('Back'))||(i===end&&document.activeElement===el('Next'))))el('Play').focus();
  el('Back').disabled=!i;el('Next').disabled=i===end
 }
 // Keep the audio clock at subframe precision. A delayed paint should
 // never seek the voice back to the beginning of the last drawn frame.
 let position=0;
 const duration=AoiHello.track.duration, fps=AoiHello.fps, end=AoiHello.count-1;
 const clock=()=>usingAudio?audio.currentTime:(performance.now()-startMs)*.001*rate;
 function pauseClip(){
  if(run)position=bound(clock(),0,duration);
  ++token;run=false;audio.pause();cancelAnimationFrame(raf);raf=null;
  paint(Math.floor(position*fps+1e-5));
  el('Play').textContent=cur===end?'最初から':'再生'
 }
 function show(i){
  pauseClip();paint(i,true);position=cur/fps;
  el('Play').textContent=cur===end?'最初から':'再生'
 }
 function nextFrame(){
  if(!d.open||!run)return;
  const time=clock();
  if(time>=duration-.002||(usingAudio&&audio.ended)){
   pauseClip();position=duration;paint(end);el('Play').textContent='最初から';
   if(pressed('Loop'))playClip();
   return
  }
  paint(Math.floor(time*fps+1e-5));raf=requestAnimationFrame(nextFrame)
 }
 function startAudio(from){
  const stamp=++token;
  function fallback(){
   if(!run||stamp!==token)return;
   usingAudio=false;audio.pause();startMs=performance.now()-from*1000/rate;
   el('Message').hidden=false;el('Message').textContent='音声を再生できないため、字幕付きで再生します。';
   set('Text',true);set('Voice',false);paint(cur,true)
  }
  usingAudio=true;audio.muted=!pressed('Voice');
  try{
   audio.playbackRate=rate;
   if(Math.abs(audio.currentTime-from)>.0001)audio.currentTime=from;
   audio.play().then(()=>{if(stamp===token)el('Message').hidden=true},fallback)
  }catch(_){fallback()}
 }
 function playClip(){
  if(!d.open||run)return;
  if(cur===end){position=0;paint(0,true)}
  run=true;el('Play').textContent='一時停止';
  startAudio(position);raf=requestAnimationFrame(nextFrame)
 }
 const toggle=()=>run?pauseClip():playClip();
 canvas.onclick=el('Play').onclick=toggle;
 el('Close').onclick=()=>{pauseClip();d.close()};
 d.addEventListener('close',()=>{if(!d.open){pauseClip();el('Notes').open=false}});
 d.addEventListener('cancel',pauseClip);
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&d.open)pauseClip()});
 el('Speed').onclick=()=>{
  const time=run?clock():position;
  rate=rate===1?.5:1;el('Speed').textContent=rate+'×';
  if(run){
   if(usingAudio)audio.playbackRate=rate;
   else startMs=performance.now()-time*1000/rate
  }
 };
 for(const btn of modes)btn.onclick=()=>{
  mode=btn.dataset.shot;
  modes.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
  paint(cur,true)
 };
 for(const id of ['Voice','Rig','Loop','Text'])el(id).onclick=()=>{
  set(id,!pressed(id));audio.muted=!pressed('Voice');
  if(id==='Voice'&&pressed('Voice')&&run&&!usingAudio)startAudio(clock());
  paint(cur,true)
 };
 el('Back').onclick=()=>show(cur-5);el('Next').onclick=()=>show(cur+5);
 go.forEach(b=>b.onclick=()=>show(+b.dataset.at));
 seek.onpointerdown=pauseClip;seek.oninput=()=>show(+seek.value);
 d.addEventListener('keydown',e=>{
  if(e.target===seek||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();show(cur+(e.key==='ArrowLeft'?-5:5))}
 });
 el('Png').onclick=()=>{
  pauseClip();const still=document.createElement('canvas');
  still.width=1440;still.height=1800;AoiHello.paint(still,cur,mode,false,true,pressed('Loop'));
  const filename='Mimo-Aoi-'+String(cur).padStart(3,'0')+'.png';
  still.toBlob(blob=>blob&&download(blob,filename),'image/png')
 };
 return function(){
  if(d.open||!blue()||!artHD)return;
  d.showModal();d.scrollTop=0;el('Message').hidden=true;
  position=0;paint(0,true);playClip()
 }
})();

