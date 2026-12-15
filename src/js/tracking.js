// MoveNet Lightning: 192px RGB input, 17 COCO keypoints in normalized y,x,score order.
let estimatorBackend='',estimatorWorker=null,pendingBody=null,workerFailed=false
const bodyInputCanvas=document.createElement('canvas')
bodyInputCanvas.width=bodyInputCanvas.height=192
function releaseWorker(){
 estimatorWorker?.terminate();estimatorWorker=null
 if(pendingBody){pendingBody.reject(new Error('カメラ停止'));pendingBody=null}
}
function startEstimator(){
 const runtime=[...document.scripts].find(tag=>tag.textContent.includes('var faceapi=(()=>')).textContent
 const code=`
 let estimator=null
 onmessage=async e=>{
 try{
 const tf=faceapi.tf
 if(e.data.graph){
 const paths={}
 for(const [name,buffer] of Object.entries(e.data.wasm))paths[name]=URL.createObjectURL(new Blob([buffer],{type:'application/wasm'}))
 try{tf.setWasmPaths(paths);if(!await tf.setBackend('wasm'))await tf.setBackend('cpu')}catch{await tf.setBackend('cpu')}
 await tf.ready();postMessage({backend:tf.getBackend()})
 const graph=e.data.graph
 estimator=await tf.loadGraphModel(tf.io.fromMemory({modelTopology:graph.modelTopology,signature:graph.signature,weightSpecs:graph.weightsManifest[0].weights,weightData:e.data.weights}))
 return
 }
 let input=tf.tensor4d(e.data.pixels,[1,192,192,3],'int32'),output
 try{output=estimator.execute(input);postMessage({points:Array.from(await output.data())})}
 finally{input.dispose();output?.dispose()}
 }catch(error){postMessage({error:error.message})}
 }`
 // Initialization and inference are serialized even while TensorFlow loads its weights.
 const serial=code.replace('onmessage=async e=>','const handle=async e=>')+';let queue=Promise.resolve();onmessage=e=>{queue=queue.then(()=>handle(e))}'
 const url=URL.createObjectURL(new Blob([runtime,'\n',serial],{type:'text/javascript'}))
 try{estimatorWorker=new Worker(url)}finally{URL.revokeObjectURL(url)}
 estimatorWorker.onerror=e=>{workerFailed=true;pendingBody?.reject(new Error(e.message));releaseWorker()}
 estimatorWorker.onmessage=e=>{
  if(e.data.backend){estimatorBackend=e.data.backend;return}
  const request=pendingBody;pendingBody=null
  if(e.data.error){workerFailed=true;request?.reject(new Error(e.data.error));releaseWorker()}
  else request?.resolve(e.data.points)
 }
 const weights=Uint8Array.from(atob(document.getElementById('bodyWeights').textContent),c=>c.charCodeAt(0))
 const wasm=Object.fromEntries(Object.entries(JSON.parse(document.getElementById('wasmFiles').textContent)).map(([k,v])=>[k,Uint8Array.from(atob(v),c=>c.charCodeAt(0)).buffer]))
 estimatorWorker.postMessage({wasm,graph:JSON.parse(document.getElementById('bodyGraph').textContent),weights:weights.buffer},[weights.buffer,...Object.values(wasm)])
}
async function detectInWorker(input){
 if(workerFailed||typeof Worker==='undefined')return detectBody(input)
 try{
 if(!estimatorWorker)startEstimator()
 const W=input.videoWidth,H=input.videoHeight,r=192/Math.max(W,H),w=Math.round(W*r),h=Math.round(H*r),x=Math.floor((192-w)/2),y=Math.floor((192-h)/2)
 const g=bodyInputCanvas.getContext('2d',{willReadFrequently:true});g.fillStyle='black';g.fillRect(0,0,192,192);g.drawImage(input,x,y,w,h)
 const rgba=g.getImageData(0,0,192,192).data,rgb=new Uint8Array(192*192*3)
 for(let i=0,j=0;i<rgba.length;i+=4){rgb[j++]=rgba[i];rgb[j++]=rgba[i+1];rgb[j++]=rgba[i+2]}
 const values=await new Promise((resolve,reject)=>{pendingBody={resolve,reject};estimatorWorker.postMessage({pixels:rgb},[rgb.buffer])})
 return Array.from({length:17},(_,i)=>({x:(values[3*i+1]*192-x)/w,y:(values[3*i]*192-y)/h,score:values[3*i+2]}))
 }catch(e){if(!workerFailed)throw e;return detectBody(input)}
}

let shoulderModelPromise=null,bodyTarget=null,bodyNeutral=null,lastBodyAt=0
let bodyError='',lastPointFrame=null
const trackingCanvas=document.getElementById('trackingCanvas')
async function prepareBody(){
 if(!shoulderModelPromise){
  shoulderModelPromise=(async()=>{
   const tf=faceapi.tf
   const graph=JSON.parse(document.getElementById('bodyGraph').textContent)
   const weights=Uint8Array.from(atob(document.getElementById('bodyWeights').textContent),c=>c.charCodeAt(0))
   return tf.loadGraphModel(tf.io.fromMemory({modelTopology:graph.modelTopology,signature:graph.signature,weightSpecs:graph.weightsManifest[0].weights,weightData:weights.buffer}))
  })().catch(e=>{shoulderModelPromise=null;throw e})
 }
 return shoulderModelPromise
}
async function detectBody(input){
 const model=await prepareBody(),tf=faceapi.tf
 const width=input.videoWidth||input.naturalWidth||input.width,height=input.videoHeight||input.naturalHeight||input.height
 const ratio=192/Math.max(width,height),w=Math.max(1,Math.round(width*ratio)),h=Math.max(1,Math.round(height*ratio)),left=Math.floor((192-w)/2),top=Math.floor((192-h)/2)
 const batch=tf.tidy(()=>tf.browser.fromPixels(input).resizeBilinear([h,w]).pad([[top,192-h-top],[left,192-w-left],[0,0]]).toInt().expandDims())
 let output
 try{
  output=model.execute(batch)
  const values=await output.data()
  return Array.from({length:17},(_,i)=>({x:(values[i*3+1]*192-left)/w,y:(values[i*3]*192-top)/h,score:values[i*3+2]}))
 }finally{batch.dispose();output?.dispose()}
}
function solveUpperBody(points,aspect){
 const [l,r]=points.slice(5,7)
 if(Math.min(l.score,r.score)<.28)return null
 const cx=(l.x+r.x)/2,cy=(l.y+r.y)/2,span=Math.hypot((l.x-r.x)*aspect,l.y-r.y)
 if(span<.06)return null
 const roll=Math.atan2(r.y-l.y,Math.max(.03,(l.x-r.x)*aspect))
 if(!bodyNeutral)bodyNeutral={cx,cy,roll,span}
 function lift(shoulder,elbow,wrist,side){
  const vector=(a,b)=>({x:(b.x-a.x)*aspect*side,y:b.y-a.y});
  const upperVector=vector(shoulder,elbow),foreVector=vector(elbow,wrist);
  const upperSize=Math.hypot(upperVector.x,upperVector.y),foreSize=Math.hypot(foreVector.x,foreVector.y);
  const measured=elbow.score>=.28&&upperSize>.08*span,seen=wrist.score>=.26;
  if(!measured&&seen){
   const target=vector(shoulder,wrist),radius=Math.hypot(target.x,target.y);
   const L=span*.77,F=span*.70,d=bound(radius,Math.abs(L-F)+.001,L+F-.001);
   const guideBend=upperVector.y*foreVector.x-upperVector.x*foreVector.y;
   const sign=elbow.score>.14&&Math.abs(guideBend)>span*span*.04?Math.sign(guideBend):target.y<0?1:-1;
   const bend=sign*Math.acos(bound((d*d-L*L-F*F)/(2*L*F),-1,1));
   const upper=Math.atan2(target.x,target.y)-Math.atan2(F*Math.sin(bend),L+F*Math.cos(bend));
   return {upperValid:true,foreValid:true,estimated:true,seen,upper,bend,upperScale:1,foreScale:1,lift:bound((shoulder.y-wrist.y)/span+.72),angle:0}
  }
  const upperValid=measured,foreValid=measured&&seen&&foreSize>.08*span;
  const upper=Math.atan2(upperVector.x,upperVector.y),fore=Math.atan2(foreVector.x,foreVector.y);
  const bend=Math.atan2(Math.sin(fore-upper),Math.cos(fore-upper));
  return {upperValid,foreValid,seen,upper,bend,upperScale:bound(upperSize/(span*.77),.52,1.06),foreScale:bound(foreSize/(span*.70),.52,1.06),lift:seen?bound((shoulder.y-wrist.y)/span+.72):0,angle:0}
 }
 return {shift:bound((cx-bodyNeutral.cx)*aspect/bodyNeutral.span,-1,1),rise:bound((bodyNeutral.cy-cy)/bodyNeutral.span,-.8,.8),roll:bound(bodyNeutral.roll-roll,-.55,.55),left:lift(l,points[7],points[9],1),right:lift(r,points[8],points[10],-1)}
}
function drawTracking(points){
 const g=trackingCanvas.getContext('2d'),W=trackingCanvas.width,H=trackingCanvas.height
 g.fillStyle='#272638';g.fillRect(0,0,W,H)
 if(!video.videoWidth)return
 const f=Math.min(W/video.videoWidth,H/video.videoHeight),w=f*video.videoWidth,h=f*video.videoHeight,x=(W-w)/2,y=(H-h)/2
 g.drawImage(video,x,y,w,h)
 const toCanvas=p=>[x+p.x*w,y+p.y*h]
 if(!points)return
 for(const [i,j] of [[5,6],[5,7],[7,9],[6,8],[8,10]]){
  if(Math.min(points[i].score,points[j].score)<.28)continue
  g.strokeStyle='#66ffe8';g.lineWidth=2.5;g.beginPath();g.moveTo(...toCanvas(points[i]));g.lineTo(...toCanvas(points[j]));g.stroke()
 }
 for(const p of points.slice(5,11))if(p.score>.28){g.fillStyle='white';g.beginPath();g.arc(...toCanvas(p),3.5,0,7);g.fill()}
}
const previewToggle=document.getElementById('showCameraPreview')
function wipeCameraPreview(){
 trackingCanvas.parentElement.hidden=true
 trackingCanvas.getContext('2d').clearRect(0,0,trackingCanvas.width,trackingCanvas.height)
}
function clearBody(){releaseWorker();workerFailed=false;bodyTarget=bodyNeutral=lastPointFrame=null;lastBodyAt=0;bodyError='';
 previewToggle.checked=false;wipeCameraPreview()
 bodyInputCanvas.getContext('2d').clearRect(0,0,192,192)}
function calibrateCamera(){calibration++;pose=null;rest=bodyNeutral=null;bodyTarget=null;say('次に検出した姿勢を基準にします')}
function trackingModeChanged(){previewToggle.checked=false;wipeCameraPreview();calibration++;s.trackBody=mode5.checked;trackStatus.textContent='両肩を探索中';bodyError='';bodyTarget=bodyNeutral=null;tracker5.hidden=!feed||!s.trackBody}
function showBody(points){
 lastPointFrame=points;bodyTarget=solveUpperBody(points,video.videoWidth/video.videoHeight);lastBodyAt=performance.now()
 trackStatus.textContent=bodyTarget?'肩を検出　手首 '+[bodyTarget.left,bodyTarget.right].filter(a=>a.seen).length+'/2':'両肩が映る位置に移動してください'
 if(cameraSettings.open&&previewToggle.checked){
  trackingCanvas.parentElement.hidden=false
  drawTracking(points)
 }
}

let feed=null,video=document.createElement('video'),pose=null,ready=false,epoch=0,rest=null
const bound=(n,a=0,b=1)=>Math.max(a,Math.min(b,n))
async function prepareFace(){
 if(ready)return
 const tf=faceapi.tf
 const probe=document.createElement('canvas').getContext('webgl')
 const ext=probe?.getExtension('WEBGL_debug_renderer_info')
 const renderer=ext?probe.getParameter(ext.UNMASKED_RENDERER_WEBGL):''
 const accelerated=probe&&!/swiftshader|llvmpipe|software/i.test(renderer)
 probe?.getExtension('WEBGL_lose_context')?.loseContext()
 try{
 const preferred=accelerated?'webgl':'wasm'
 if(!accelerated){
 const paths=Object.fromEntries(Object.entries(JSON.parse(document.getElementById('wasmFiles').textContent)).map(([name,value])=>[name,URL.createObjectURL(new Blob([Uint8Array.from(atob(value),c=>c.charCodeAt(0))],{type:'application/wasm'}))]))
 tf.setWasmPaths(paths)
 }
 if(!await tf.setBackend(preferred))await tf.setBackend('cpu')}
 catch{await tf.setBackend('cpu')}
 await tf.ready()
 for(let [key,net] of [['det',faceapi.nets.tinyFaceDetector],['marks',faceapi.nets.faceLandmark68TinyNet]]){
 let model=JSON.parse($(key).textContent),bytes=Uint8Array.from(atob(model.bin),x=>x.charCodeAt(0))
 net.loadFromWeightMap(tf.io.decodeWeights(bytes.buffer,model.spec))}
 ready=true
}
// Mic mode matches broad, smoothed spectral peaks to five mouth shapes. This
// is a continuous animation control, not an ASR decoder. Samples stay local.
const AoiSpeech=(()=>{
 const vowels='AIUEO',guide=[[795,1320],[320,2410],[347,1210],[525,2060],[505,930]];
 const bins=new Float32Array(256);
 let prev={A:1,I:0,U:0,E:0,O:0};
 function read(db,rate){
  const step=rate/(2*db.length);
  const band=(f,w)=>{
   let s=0,n=0;
   for(let i=Math.max(1,Math.floor((f-2*w)/step));i<db.length&&i*step<=f+2*w;i++){
    const z=(i*step-f)/w,k=Math.exp(-.5*z*z);
    s+=k*Math.pow(10,Math.max(-110,db[i])/16);n+=k
   }
   return Math.log(Math.max(1e-10,s/Math.max(n,1)))
  };
  const values=guide.map(([first,second])=>.92*band(first,113)+1.09*band(second,164));
  const max=Math.max(...values),gain=values.map(x=>Math.exp(1.45*(x-max))),sum=gain.reduce((a,b)=>a+b,0);
  return Object.fromEntries(gain.map((n,i)=>[vowels[i],n/sum]))
 }
 function choose(dt,m){
  if(ana&&m>.035){
   ana.getFloatFrequencyData(bins);
   const q=read(bins,ac.sampleRate),k=1-Math.exp(-dt*23);
   for(const v of vowels)prev[v]+=k*(q[v]-prev[v]);
   return {...prev}
  }
  if(pose&&!touchTest&&pose.stretch!==undefined){
   const round=ease((-pose.stretch-.03)/.19),w=ease((pose.stretch+.02)/.21);
   return {A:(1-w)*(1-round),E:w*m,I:w*(1-m),U:round*(1-m),O:round*m}
  }
  if(ana)return prev;
  if(s.playDemo&&!feed&&s.face===0&&m>.01){
   const n=autoClock*3.85,k=Math.floor(n),q=ease((n-k-.24)/.72),line='AIEOUAEIUO';
   return {[line[k%line.length]]:1-q,[line[(k+1)%line.length]]:q}
  }
  return ''
 }
 return {choose,read}
})();

function measure(p){
 const dist=(a,b)=>Math.hypot(p[a].x-p[b].x,p[a].y-p[b].y)
 let d=Math.max(1,dist(36,45)),eye=(dist(37,41)+dist(38,40)+dist(43,47)+dist(44,46))/(2*(dist(36,39)+dist(42,45))||1)
 let roll=Math.atan2(p[45].y-p[36].y,p[45].x-p[36].x)
 let vals={x:(p[30].x-(p[36].x+p[45].x)/2)/d,y:(p[30].y-(p[36].y+p[45].y)/2)/d,roll,eye,width:dist(48,54)/d,lip:dist(62,66)/d}
 if(!rest)rest=vals
 return {x:bound((rest.x-vals.x)*6,-1,1),y:bound((vals.y-rest.y)*7,-1,1),angle:bound(rest.roll-roll,-.5,.5),blink:bound((.78-eye/Math.max(.14,rest.eye))*2.9),stretch:vals.width/Math.max(rest.width,.01)-1,mouth:bound((vals.lip-rest.lip-.012)*7)}
}
// Discard busy frames instead of queueing a history of poses. The face and
// body channels can make progress independently, each with only one job.
let stopSampling=null;
function sampleLiveVideo(id){
 let faceBusy=false,bodyBusy=false,stopped=false,frameId,stamp=-1,lastFace=-Infinity,lastBody=-Infinity;
 const native=typeof video.requestVideoFrameCallback==='function';
 function cancel(){
  stopped=true;clearInterval(watchdog);
  if(native)video.cancelVideoFrameCallback?.(frameId);else cancelAnimationFrame(frameId)
 }
 stopSampling=cancel;
 function current(){return !stopped&&id===epoch&&!!feed}
 // No frame callback is guaranteed after a device stalls. Age both channels
 // from the sampled frame, not from the end of a potentially slow inference.
 const staleMs=650;
 let lastFrame=performance.now(),lastPreview=-Infinity;
 function updateStatus(now){
  const label=now-lastFrame>staleMs?'映像待ち ・ 停止':pose||bodyTarget?'追跡中 ・ 停止':'人物を探索中 ・ 停止';
  if(cam.textContent!==label)cam.textContent=label
 }
 const watchdog=setInterval(()=>{
  if(!current())return;
  const now=performance.now();
  if(now-lastFace>staleMs)pose=null;
  if(now-lastBody>staleMs&&bodyTarget){
   bodyTarget=null;
   if(!bodyError)trackStatus.textContent='両肩を探索中'
  }
  if(now-lastPreview>staleMs&&lastPointFrame){lastPointFrame=null;wipeCameraPreview()}
  updateStatus(now)
 },125);
 async function faceFrame(sampled){
  faceBusy=true;
  const calibrationAtStart=calibration;
  try{
   const hit=await faceapi.detectSingleFace(video,new faceapi.TinyFaceDetectorOptions({inputSize:224,scoreThreshold:.45})).withFaceLandmarks(true);
   if(!current()||calibrationAtStart!==calibration)return;
   const now=performance.now();
   if(now-sampled>staleMs)return;
   let next=hit?measure(hit.landmarks.positions):null;
   if(next){
    if(pose&&now-lastFace<180){
     // Attenuate landmark noise when stationary, opening the filter for a clear turn.
     const seconds=bound((now-lastFace)/1000,.008,.18);
     for(const k of ['x','y','angle','mouth']){
      const delta=next[k]-pose[k];
      const confidence=ease(Math.abs(delta)/(k==='angle'?.065:.15));
      const bandwidth=(11+confidence*responseProfile().input*1.5);
      next[k]=pose[k]+delta*(1-Math.exp(-seconds*bandwidth))
     }
    }
    pose=next;lastFace=sampled
   }else if(now-lastFace>135)pose=null;
   updateStatus(now)
  }catch(e){if(current()){stopCam();say('顔の検出が中断されました。カメラを再開してください')}}
  finally{faceBusy=false}
 }
 async function bodyFrame(sampled){
  bodyBusy=true;
  const calibrationAtStart=calibration;
  try{
   const pts=await detectInWorker(video);
   if(!current()||s.trackBody===false||calibrationAtStart!==calibration)return;
   const now=performance.now();
   if(now-sampled>staleMs)return;
   lastPreview=sampled;
   if(pts?.[5]?.score>=.28&&pts?.[6]?.score>=.28){lastBody=sampled;showBody(pts)}
   else if(now-lastBody>140)showBody(pts)
  }catch(err){
   if(current()&&calibrationAtStart===calibration){bodyError='肩・腕の検出を停止しました。顔のみ追跡します';trackStatus.textContent=bodyError;bodyTarget=null;wipeCameraPreview()}
  }finally{bodyBusy=false}
 }
 function onFrame(now,meta){
  if(!current())return;
  frameId=native?video.requestVideoFrameCallback(onFrame):requestAnimationFrame(onFrame);
  const frame=meta?.presentedFrames??video.currentTime;
  if(stamp===frame||video.readyState<2||document.hidden)return;
  stamp=frame;lastFrame=performance.now();
  if(!bodyBusy&&s.mint&&s.trackBody!==false&&!bodyError)bodyFrame(lastFrame);
  if(!faceBusy)faceFrame(lastFrame)
 }
 onFrame(performance.now())
}

let calibration=0;
function stopCam(){epoch++;stopSampling?.();stopSampling=null;clearBody();tracker5.hidden=true;feed?.getTracks().forEach(t=>t.stop());feed=null;video.srcObject=null;pose=rest=null;cam.textContent='カメラ OFF';cam.className='';zero.hidden=true;cam.disabled=false}
function inputError(device,error){
 if(!navigator.mediaDevices?.getUserMedia)return 'HTTPS または localhost で開き、対応ブラウザを使ってください'
 switch(error?.name){
  case 'NotAllowedError':case 'SecurityError':return device+'の使用をブラウザと端末の設定で許可してください'
  case 'NotFoundError':case 'OverconstrainedError':return device+'が見つかりません。接続を確認してください'
  case 'NotReadableError':case 'AbortError':return device+'を使用中のアプリを閉じ、再試行してください'
  default:return device+'を開始できません。ページを再読み込みしてください'
 }
}
async function camera(){
 if(feed){stopCam();return}
 const id=++epoch;stopReview();leavePose();ui();
 cam.disabled=true;cam.textContent='準備中…';trackStatus.textContent='両肩を探索中'
 try{
 if(!navigator.mediaDevices?.getUserMedia)throw new Error()
 await prepareFace()
 if(epoch!==id)return;
 const acquired=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:480},height:{ideal:360},facingMode:'user'},audio:false})
 if(epoch!==id){acquired.getTracks().forEach(t=>t.stop());return}
 feed=acquired;
 feed.getVideoTracks()[0].onended=()=>{if(epoch===id)stopCam()}
 video.srcObject=feed;video.muted=true;video.playsInline=true;await video.play()
 if(epoch!==id)return;
 cam.disabled=false;cam.className='on';zero.hidden=false
 previewToggle.checked=false;wipeCameraPreview();cameraSettings.open=s.mint;tracker5.hidden=s.trackBody===false||!s.mint
 sampleLiveVideo(id)
 }catch(e){if(epoch!==id)return;stopCam();say(inputError('カメラ',e))}}
addEventListener('pagehide',()=>{stopCam();stopMic()})
