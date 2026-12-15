// Synthetic landmarks exercise the production camera lifecycle, not face detector
// accuracy or rendering. No webcam, microphone, model weights or network needed.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

function face(x=0, y=20) {
  const positions = Array.from({length:68}, () => ({x:0, y:0}));
  for (const [i,px,py] of [
    [36,-50,0],[45,50,0],[39,-20,0],[42,20,0],
    [37,-35,-4],[41,-35,4],[38,-30,-4],[40,-30,4],
    [43,25,-4],[47,25,4],[44,30,-4],[46,30,4],
    [30,x,y],[48,-20,50],[54,20,50],[62,0,49],[66,0,51]
  ]) positions[i] = {x:px, y:py};
  return {landmarks:{positions}};
}

async function run() {
  let now=0, callback, hit=face(), stopped=false;
  const timers = new Set();
  const canvas = {parentElement:{},checked:false,addEventListener(){},getContext:()=>({clearRect(){}})};
  const video = {
    readyState:4, currentTime:0, play:async()=>{},
    requestVideoFrameCallback(fn){ callback=fn; return 1; },
    cancelVideoFrameCallback(){ callback=null; }
  };
  const track = {stop(){stopped=true}};
  const media = {getVideoTracks:()=>[track], getTracks:()=>[track]};
  const context = vm.createContext({
    document:{createElement:tag=>tag==='video'?video:canvas, getElementById:()=>canvas},
    navigator:{mediaDevices:{getUserMedia:async opts=>{assert.equal(opts.audio,false);return media}}},
    faceapi:{TinyFaceDetectorOptions:class{},detectSingleFace:()=>({withFaceLandmarks:()=>hit})},
    setInterval(fn){timers.add(fn);return fn}, clearInterval(fn){timers.delete(fn)},
    performance:{now:()=>now}, addEventListener(){}, matchMedia:()=>({addEventListener(){}}),
    s:{mint:false,track:true}, cam:{}, tracker5:{}, zero:{}, cameraSettings:{}, trackStatus:{},
    moves:{append(){}}, bg:{options:[{}]}, cv:{}, X:0,Y:0,u:0,v:0,stopReview(){},leavePose(){}
  });
  for(const name of ['tracking','controls']){
    const file=path.join(__dirname,'..','src','js',name+'.js');
    vm.runInContext(fs.readFileSync(file,'utf8'),context,{filename:file});
  }
  context.prepareFace=async()=>{};
  context.ui=()=>{};
  context.say=msg=>{if(/停止しました|開始できません/.test(msg))throw Error(msg)};
  const read=()=>vm.runInContext('pose',context);
  const flush=()=>new Promise(resolve=>setImmediate(resolve));
  async function frame(time,result){
    now=time;hit=result;
    callback(now,{presentedFrames:time});
    await flush();
    context.trackInput(.1,false);
  }
  await context.camera(); await flush();
  assert.equal(read().x,0);
  await frame(210,face(-20)); assert.equal(read().x,1);
  await frame(410,face(20)); assert.equal(read().x,-1);
  await frame(620,face(0,40)); assert.equal(read().y,1);
  await frame(720,null); assert.equal(read().y,1,'short detection gap');
  await frame(760,null); assert.equal(read(),null,'face lost');
  await frame(960,face(-20)); assert.equal(read().x,1,'reacquired');

  let resolveLate;
  await frame(980,new Promise(resolve=>{resolveLate=resolve}));
  // A stalled stream supplies neither a new frame nor an explicit no-face result.
  for(let i=0;i<24;i++){
    now+=125;
    for(const tick of timers)tick();
    context.trackInput(.125,false);
  }
  assert.equal(read(),null,'stalled video must not freeze the last expression');
  assert.ok(Math.abs(context.u)<.001,'stalled camera returns to rest');
  assert.doesNotMatch(context.cam.textContent,/追跡中/);
  resolveLate(face(-20));
  await flush();
  assert.equal(read(),null,'late inference must not revive expired pose');
  await frame(4100,face(20)); assert.equal(read().x,-1,'resume after stall');
  context.calibrateCamera();
  await frame(4300,face(20)); assert.equal(read().x,0,'recalibrated');
  await context.camera();
  assert.ok(stopped);
  assert.equal(callback,null);
  assert.equal(timers.size,0);
  assert.equal(read(),null);
  console.log('OK — synthetic camera turns, pitch, lost face, stall, resume and stop');
}
run().catch(error=>{console.error(error);process.exitCode=1});
