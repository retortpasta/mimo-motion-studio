// Exercises input lifetime without using or requesting access to physical devices.
async () => {
 const ctx=new AudioContext(),mock=document.createElement('canvas'),media=navigator.mediaDevices;
 const real=media.getUserMedia,init=prepareFace,sample=sampleLiveVideo;
 const requests=[],tracks=[];
 const check=(ok,label)=>{if(!ok)throw Error(label)};
 try{
  prepareFace=async()=>{};
  sampleLiveVideo=()=>{};
  media.getUserMedia=kind=>new Promise(resolve=>requests.push(()=>{
   const input=kind.audio?ctx.createMediaStreamDestination().stream:mock.captureStream(15);
   tracks.push(...input.getTracks());resolve(input);
   if(kind.video)mock.getContext('2d').fillRect(0,0,1,1)
  }));
  for(let i=0;i<2;i++)for(const [start,button] of [[camera,cam],[listen,mic]]){
   for(const late of [true,false]){
    const pending=start();await Promise.resolve();
    check(button.disabled,'request interlock');
    if(late)window.dispatchEvent(new Event('pagehide'));
    requests.shift()();await pending;
    if(!late){check(tracks.at(-1).readyState==='live','start');await start()}
    check(!button.disabled&&!feed&&!stream&&!ana,'input released');
    check(tracks.every(t=>t.readyState==='ended'),'stale input');
   }
  }
  return tracks.length
 }finally{
  media.getUserMedia=real;prepareFace=init;sampleLiveVideo=sample;
  tracks.forEach(t=>t.stop());await ctx.close()
 }
}
