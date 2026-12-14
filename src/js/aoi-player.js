const openHello=(()=>{
 const el=id=>document.getElementById('ah'+id),d=document.getElementById('helloDialog');
 const audio=el('Audio'),canvas=el('Canvas'),seek=el('Seek');
 const modes=[...d.querySelectorAll('[data-shot]')],go=[...d.querySelectorAll('[data-at]')];
 let cur=0,mode='portrait',rate=1,run=false,raf=null,startMs=0,usingAudio=false,token=0;
 const pressed=id=>el(id).getAttribute('aria-pressed')==='true';
 const set=(id,b)=>el(id).setAttribute('aria-pressed',String(b));
 function paint(i,force=false){
  i=bound(Math.round(i),0,189);
  if(!force&&i===cur)return;
  cur=i;
  AoiHello.paint(canvas,i,mode,pressed('Rig'),true,pressed('Loop'));
  seek.value=i;
  const sec=i/25;
  el('Index').textContent=String(i).padStart(3,'0')+' F';
  el('Time').textContent=sec.toFixed(2)+' s';
  const line=AoiHello.track.segments.find(a=>sec>=a[0]-.04&&sec<a[1]+.17);
  el('Line').hidden=!pressed('Text')||!line;
  el('Line').textContent=line?line[2]:'';
  const active=i<23?0:i<72?1:i<134?2:3;
  el('Stage').textContent=go[active].textContent;
  go.forEach((b,k)=>b.setAttribute('aria-current',String(active===k)));
  seek.setAttribute('aria-valuetext',el('Stage').textContent+' '+i+'フレーム');
  el('Back').disabled=!i;el('Next').disabled=i===189
 }
 function pauseClip(){
  ++token;run=false;audio.pause();cancelAnimationFrame(raf);raf=null;
  el('Play').textContent=cur===189?'最初から':'再生'
 }
 function show(i){pauseClip();paint(i,true);el('Play').textContent=cur===189?'最初から':'再生'}
 function nextFrame(){
  if(!d.open||!run)return;
  const time=usingAudio?audio.currentTime:(performance.now()-startMs)*.001*rate;
  if(time>=7.598||(usingAudio&&audio.ended)){
   paint(189);pauseClip();if(pressed('Loop'))playClip();return
  }
  paint(Math.floor(time*25+1e-5));raf=requestAnimationFrame(nextFrame)
 }
 function playClip(){
  if(!d.open||run)return;
  if(cur===189)paint(0,true);
  const stamp=++token;
  run=true;el('Play').textContent='一時停止';
  const fallback=()=>{
   if(!run||stamp!==token)return;
   usingAudio=false;audio.pause();startMs=performance.now()-cur*40/rate;
   el('Message').hidden=false;el('Message').textContent='音声を再生できないため、字幕付きで再生します。';
   set('Text',true);set('Voice',false)
  };
  usingAudio=true;audio.muted=!pressed('Voice');
  try{audio.playbackRate=rate;audio.currentTime=cur/25;audio.play().catch(fallback)}
  catch(_){fallback()}
  raf=requestAnimationFrame(nextFrame)
 }
 const toggle=()=>run?pauseClip():playClip();
 canvas.onclick=el('Play').onclick=toggle;
 el('Close').onclick=()=>{pauseClip();d.close()};
 d.addEventListener('close',()=>{pauseClip();el('Notes').open=false});
 d.addEventListener('cancel',pauseClip);
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&d.open)pauseClip()});
 el('Speed').onclick=()=>{
  const was=run;
  pauseClip();rate=rate===1?.5:1;el('Speed').textContent=rate+'×';
  if(was)playClip()
 };
 for(const btn of modes)btn.onclick=()=>{
  mode=btn.dataset.shot;
  modes.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
  paint(cur,true)
 };
 for(const id of ['Voice','Rig','Loop','Text'])el(id).onclick=()=>{
  set(id,!pressed(id));audio.muted=!pressed('Voice');paint(cur,true)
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
  paint(0,true);playClip()
 }
})();

