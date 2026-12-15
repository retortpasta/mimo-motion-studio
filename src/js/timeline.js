const fullWalk=[
 [0,'待機',0],[.8,'手を振る',4],[3.8,'両腕を上げ下げ','raise'],
 [7.6,'横へ伸ばす','reach'],[11.4,'肘をたたむ','fold'],
 [15.2,'お辞儀',5],[17.2,'ジャンプ',3],[18,'着地','land']
];
const reviewRate=25;
let lastReviewFrame=479,walkthrough=fullWalk,closeReview=false;
const swayWalk=[
 [0,'視線の移動',9],[1.08,'切り返し','hold'],[2.16,'揺れ戻り','hold'],
 [3.5,'首を傾ける',7],[5.36,'うなずく',1],[6.34,'静止',0]
];
let reviewSpeed=1;
function toggleSpeed(){
 reviewSpeed=reviewSpeed===1?.5:1;
 slowMode.textContent=reviewSpeed+'×';
 slowMode.classList.toggle('on',reviewSpeed<1)
}
function chooseTrack(close){
 closeReview=close;walkthrough=close?swayWalk:fullWalk;
 lastReviewFrame=close?189:479;reviewSeek.max=lastReviewFrame;
 reviewSeek.setAttribute('aria-label',(close?'揺れ':'全身')+'チェックのフレーム位置');
 const highlights=close?[18,40,65,110,147,179]:[0,65,140,230,325,400,443,452];
reviewLabel.replaceChildren(...walkthrough.map((a,i)=>new Option(a[1],String(highlights[i]))));
}
chooseTrack(false);
let reviewStart=null,reviewIndex=-1,reviewFrame=-1;
let cursorTime=0,reviewDirty=false;
function stopReview(){
 closeTouch();
 if(reviewStart!==null){
  armExercise='';start=-20;action=0;
  reviewStart=null;reviewIndex=-1;
 }
 reviewPanel.hidden=true;
 closeReview=false;runSway.classList.remove('on');runSway.textContent='揺れを試す';
 quickSway.textContent='揺れを試す';quickSway.classList.remove('on');
 runFull.textContent='全身の動きを通して見る';
 quickReview.textContent='全身チェック';
 quickReview.classList.remove('on');
 runFull.classList.remove('on')
}
function leavePose(){
 if(neutralSheet){neutralSheet=false;alignBtn.classList.remove('on')}
 split=0;
 if(paused)pause()
}
function rewindMotion(){
 t=0;start=-20;exerciseStart=-20;action=0;armExercise='';
 reviewIndex=-1;reviewFrame=-1;spr={};u=v=pullX=pullY=0;
 for(const state of armStates){
  Object.assign(state,{upper:.13,bend:-.13,wrist:0,upperScale:1,foreScale:1,velocity:{}})
 }
}
function playReview(close=false){
 closeTouch();
 if(reviewStart!==null){
  const same=close===closeReview;
  stopReview();leavePose();ui();if(same)return
 }
 chooseTrack(close);
 s.sheetModel=true;s.playDemo=false;s.face=0;
 leavePose();tab(false);fit();
 rewindMotion();reviewStart=0;cursorTime=0;reviewDirty=true;updateCast();
 reviewPanel.hidden=false;
 if(close){
  runSway.textContent='揺れの確認を終了';runSway.classList.add('on');
  quickSway.textContent='確認終了';quickSway.classList.add('on');return
 }
 runFull.textContent='全身チェックを終了';
 runFull.classList.add('on');
 quickReview.textContent='チェック終了';
 quickReview.classList.add('on')
}
// A rig reset invalidates reviewFrame until the next paint. The playhead stays put.
function reviewCursor(){return Math.min(lastReviewFrame,Math.floor(cursorTime*reviewRate+1e-6))}
function seekReview(target){
 if(reviewStart===null)return;
 if(!paused)pause();
 cursorTime=bound(target,0,lastReviewFrame)/reviewRate;
 reviewDirty=true;
 renderReview(0)
}
function reviewStep(frameNo){
 t=frameNo/reviewRate;
 while(reviewIndex+1<walkthrough.length&&t>=walkthrough[reviewIndex+1][0]){
  reviewIndex++;
  const [time,label,move]=walkthrough[reviewIndex];
  if(move!=='land'&&move!=='hold'){
   action=typeof move==='number'?move:0;
   start=action?time:-20;
   armExercise=typeof move==='string'?move:''
  }
  exerciseStart=time;
  reviewLabel.selectedIndex=reviewIndex
 }
 let blink=s.blink?Math.max(0,1-Math.abs(t%(1.4+240/s.blink)-1)*8):0;
 if(closeReview){
  // Unequal closing/opening times, at the gaze transition and nod.
  blink=s.blink?Math.max(...[.94,3.13,5.65].map(time=>bump(t,time,time+.085,time+.102,time+.244))):0
 }
 if(s.face===1||s.face===3)blink=1;
 stepBody(1/reviewRate,false,Math.max(s.open/100,[0,.5,.92,0][s.face]),blink);
 for(const state of armStates)sleevePose(state,1/reviewRate);followStep(1/reviewRate,s.tilt*Math.PI/180)
}
function renderReview(dt){
 if(isVTuber()&&!vtCache[s.avatar])return;
 cursorTime+=dt*reviewSpeed;
 const target=reviewCursor();
 if(cursorTime>=(lastReviewFrame+1)/reviewRate&&!paused)pause();
 const r=screenScale();
 const width=Math.round(cv.clientWidth*r),height=Math.round(cv.clientHeight*r);
 if(target===reviewFrame&&!reviewDirty&&width===cv.width&&height===cv.height)return;
 if(target<reviewFrame)rewindMotion();
 while(reviewFrame<target)reviewStep(++reviewFrame);
 if(cv.width!==width||cv.height!==height){cv.width=width;cv.height=height}
 c.clearRect(0,0,width,height);c.save();
 paintPrint(B.blink,B.lip,s.tilt*Math.PI/180,0);c.restore();
 reviewSeek.value=target;reviewNumber.textContent=target+' / '+lastReviewFrame+' F';
 reviewBack.disabled=target===0;reviewNext.disabled=target===lastReviewFrame;
 reviewDirty=false
}

function toggleSplit(){
 if(specialCast()){showArt();return}stopReview();neutralSheet=false;
 split=split?0:1;
 if(paused)pause();
 ui()
}
function showcase(){
 stopReview();
 s.playDemo=neutralSheet||!s.playDemo;
 leavePose();armExercise='';start=-20;action=0;
 if(s.playDemo)autoClock=0;
 ui()
}

function resetPieces(){for(let a of s.list){a.dx=a.dy=0;a.show=true;a.alpha=100}s.list.sort((a,b)=>a.z-b.z);sel=0;rail()}

