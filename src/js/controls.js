// Gains affect damping and filter bandwidth, never the playback clock.
s.response??=1;
const tunings=[
 {input:21,face:1.45,body:1.48,arm:1.48,action:1.08,loose:1.12,blend:.40},
 {input:52,face:2.95,body:2.68,arm:2.72,action:1.34,loose:1.46,blend:.72},
 {input:96,face:4.25,body:3.9,arm:3.8,action:1.55,loose:1.7,blend:.86}
];
function responseProfile(){return tunings[s.response]||tunings[1]}
function setResponse(i){
 s.response=i;
 if(reviewStart!==null)rewindMotion();
 ui()
}
// Stable closed-form oscillator. One time step includes the entire input sample.
function oscillator(obj,goal,dt,frequency,damping){
 if(dt<=0)return obj.x;
 const e=obj.x-goal,v=obj.v,decay=frequency*damping;
 const omega=frequency*Math.sqrt(1-damping*damping);
 const fade=Math.exp(-decay*dt),cos=Math.cos(omega*dt),sn=Math.sin(omega*dt)/omega;
 obj.x=goal+fade*(e*cos+(v+e*decay)*sn);
 obj.v=fade*(v*cos-(e*frequency*frequency+decay*v)*sn);
 return obj.x
}
const baseMotion=new Set(['weight','turn','spine','height','bank','shoulder','neck','reach','dip','lean','hand','otherHand','otherAngle','inputAngle']);
function trackInput(dt,perform){
 const useDemo=perform&&!pointerIn&&!X&&!Y;
 const aimX=pose&&!touchTest?pose.x:s.track?(useDemo?.65*Math.sin(1.32*autoClock):X):0;
 const aimY=pose&&!touchTest?pose.y:s.track?(useDemo?.48*Math.cos(1.75*autoClock):Y):0;
 const rate=responseProfile().input;
 const factor=1-Math.exp(-dt*rate);
 u+=(aimX-u)*factor;v+=(aimY-v)*factor
}

function say(a){msg.textContent=a;clearTimeout(timer);timer=setTimeout(()=>msg.textContent='',4500)}
function refreshSetting(key){
 reviewDirty=true;
 if(reviewStart!==null){rewindMotion();return}
 // Explicit mouth edits must be visible without advancing the frozen springs.
 if(paused&&s.mint&&(key==='open'||key==='face')){
  spr.lip={x:Math.max(s.open/100,[0,.5,.92,0][s.face]),v:0}
 }
}
function range(obj,key,title,min=0,max=100){
 const l=document.createElement('label'),o=document.createElement('output'),r=document.createElement('input');
 l.textContent=title;r.type='range';r.min=min;r.max=max;r.value=o.value=obj[key];
 r.oninput=()=>{o.value=obj[key]=+r.value;refreshSetting(key)};
 l.append(o,r);return l
}
function tune(){if(paused)pause();motion.hidden=layers.hidden=true;adjust.hidden=false;la.classList.remove('on');mo.classList.remove('on');adj.classList.add('on');noRig.hidden=!!s.rig;rigUI()}
function tab(b){if(b&&specialCast()){showArt();return}if(b)closeTouch();if(b&&reviewStart!==null){stopReview();leavePose()}if(b&&s.mint&&s.sheetModel!==false){s.sheetModel=false;neutralSheet=false;say('レイヤー編集は上半身モデルに切り替わります');ui()}adjust.hidden=true;adj.classList.remove('on');motion.hidden=b;layers.hidden=!b;la.classList.toggle('on',b);mo.classList.toggle('on',!b);if(b)rail()}
function ui(){
 reviewDirty=true;updateCast();
 for(const [i,b] of Array.from(responseButtons.children).entries()){
  b.classList.toggle('on',s.response===i);b.setAttribute('aria-pressed',String(s.response===i))
 }
 testFollow.textContent=touchTest?'テスト終了':'指で試す';
 testFollow.classList.toggle('on',touchTest);
 exitTest.hidden=!touchTest;
 stage.classList.toggle('testing',touchTest);
 follow.disabled=touchTest;
 stage.classList.toggle('fullView',!!s.mint&&s.sheetModel!==false&&!split);
 printChoice.classList.toggle('on',s.sheetModel!==false);oldChoice.classList.toggle('on',s.sheetModel===false);alignBtn.classList.toggle('on',neutralSheet);armTools.hidden=!s.list.some(p=>p.id==="upperSleeve");bones6.classList.toggle("on",skeletonView);bones6.setAttribute("aria-pressed",String(skeletonView));mode5.checked=s.trackBody!==false;cameraSettings.hidden=!s.mint;
dynamics.hidden=!s.mint;classic.hidden=s.mint
for(let [i,btn] of [...moods.children].entries())btn.classList.toggle('on',Object.keys(levels[i]).every(k=>levels[i][k]===s[k]))

followCard.hidden=quickSway.hidden=demoBar.hidden=!s.mint;adj.hidden=!!s.mint
autoBtn.className=s.playDemo?'on':'';autoBtn.textContent=s.playDemo?'Ⅱ 自動演技':'▷ 自動演技'
breakBtn.className=split?'on':'';breakBtn.textContent=specialCast()?'素材を見る':split?'元に戻す':'分解表示'

badge.textContent=(s.mint?(blue()?'Aoi':amber()?'Kohaku':isVTuber()?(vtuberMeta(s.avatar)?.badge||s.avatar):'Minto'):s.name.slice(0,32))+(paused?'  ・ 一時停止':'');pct.textContent=Math.round(s.zoom*100)+'%';follow.classList.toggle('on',s.track)
faces.replaceChildren(...['ふつう','にっこり','びっくり','おやすみ'].map((n,j)=>{let b=document.createElement('button');b.textContent=['•‿•　','^‿^　','° o °　','– ‿ –　'][j]+n;b.className=s.face===j?'on':'';b.onclick=()=>{s.face=j;refreshSetting('face');ui()};return b}))
sliders.replaceChildren(...Object.keys(base).slice(0,5).map((k,i)=>s.mint&&k==='wind'?null:range(s,k,['呼吸','髪・揺れ','まばたき頻度','口の開き','首の傾き °'][i],i===4?-25:0,i===4?25:100)).filter(Boolean))
swayTuning.replaceChildren(...(s.mint?[range(s,'wind','髪の揺れ'),range(s,'drape','服の揺れ'),range(s,'inertia','揺り返し')]:[]))
torso.replaceChildren(...(s.mint?[range(s,'body','体重移動'),range(s,'shoulder','肩の動き')]:[]))
hint.textContent=touchTest?'画面をなぞると目と顔が指を追います。指を離すと正面に戻ります。':s.mint?'全身をドラッグすると髪や服が遅れて動きます。倍率の数字で位置をリセット。Q・W・E・R / A・S・D・F でアクション。':s.rig?(s.rig.enabled?'目・口の連動が有効です。':'位置を推定できませんでした。')+'「顔調整」で位置を修正できます。カメラは正面を向いて開始し、映像は端末内で処理します。':'ドラッグで移動、倍率の数字で位置をリセット。スペースで停止。'+(s.list.length?' 表情は目・口のパーツ構成に依存します。':' 画像のドロップにも対応。')
bg.selectedIndex=s.bg;stage.style.background=['','repeating-conic-gradient(#ececf2 0 25%,white 0 50%) 0/24px 24px','#00ff00','#242339'][s.bg]}
bg.onchange=()=>{s.bg=bg.selectedIndex;ui()}
const slimWindow=matchMedia('(max-width:790px)');
function fitBackgroundLabel(){bg.options[0].textContent=slimWindow.matches?'グラデ':'グラデーション'}
slimWindow.addEventListener('change',fitBackgroundLabel);fitBackgroundLabel();
function toggle(k){s[k]=!s[k];ui()}
function reset(){s.bust=true;stopReview();leavePose();armExercise="";Object.assign(s,base,s.mint?levels[1]:{},{face:0,inertia:67,drape:62,response:1});action=0;start=-10;ui()}
function fit(){s.zoom=1;s.x=s.y=0;ui()}
function scaleBy(a){s.zoom=Math.max(.2,Math.min(5,s.zoom+a));ui()}
function pause(){
 if(paused&&reviewStart!==null&&reviewCursor()===lastReviewFrame){cursorTime=0;rewindMotion()}
 paused=!paused;play.textContent=paused?'▶':'Ⅱ';
 play.setAttribute('aria-label',paused?'再生':'一時停止');ui()}
let touchTest=false,restoreTouch=null;
function closeTouch(){
 if(!touchTest)return;
 touchTest=false;pointerIn=false;X=Y=0;
 if(restoreTouch)Object.assign(s,restoreTouch);
 restoreTouch=null;aimPoint.hidden=true;
}
function tryFollow(){
 if(touchTest){closeTouch();ui();return}
 stopReview();leavePose();tab(false);
 restoreTouch={zoom:s.zoom,x:s.x,y:s.y,track:s.track,playDemo:s.playDemo,sheetModel:s.sheetModel};
 Object.assign(s,{sheetModel:true,zoom:1,x:0,y:0,track:true,playDemo:false});
 rewindMotion();pointerIn=true;touchTest=true;X=Y=0;
 ui()
}
function pointHere(e){
 const b=cv.getBoundingClientRect();
 X=bound((e.clientX-b.left)/b.width*2-1,-1,1);
 Y=bound((e.clientY-b.top)/b.height*2-1,-1,1);
 pointerIn=true;
 if(touchTest){
  aimPoint.hidden=false;aimPoint.style.left=(50+50*X)+'%';aimPoint.style.top=(50+50*Y)+'%'
 }
}
const codes='qwerasdf'
for(let [i,label] of ['うなずく','イヤイヤ','ジャンプ','手を振る','お辞儀','肩をすくめる','首をかしげる','笑う'].entries()){
 let b=document.createElement('button');b.innerHTML='<kbd>'+codes[i].toUpperCase()+'</kbd>'+label;b.onclick=()=>act(i+1);moves.append(b)}
function act(a){
 stopReview();leavePose();armExercise='';if(a===3||a===4)s.bust=false;start=t;action=a;ui()
}
onkeydown=e=>{if(document.querySelector('dialog[open]')||/^(INPUT|SELECT|SUMMARY|TEXTAREA)$/.test(e.target.tagName)||e.target.isContentEditable)return;if(s.mint&&!e.ctrlKey&&!e.metaKey&&!e.repeat&&codes.includes(e.key.toLowerCase()))act(1+codes.indexOf(e.key.toLowerCase()));if(['1','2','3','4'].includes(e.key)){s.face=+e.key-1;refreshSetting('face');ui()}if(e.code==='Space'&&e.target.tagName!='BUTTON'){e.preventDefault();pause()}}
// A canvas drag drives the rig through the moving base, without modifying the recorded reviews.
let pullX=0,pullY=0,pointerIn=false;
cv.onpointerdown=e=>{if(!e.isPrimary)return;cv.setPointerCapture(e.pointerId);if(touchTest){pointHere(e);return}drag=[e.clientX,e.clientY,s.x,s.y]}
cv.onpointermove=e=>{if(!e.isPrimary)return;if(touchTest){pointHere(e);return}pointerIn=true;if(drag){
 reviewDirty=true;
 const nx=drag[2]+(e.clientX-drag[0])/cv.clientWidth;
 const ny=drag[3]+(e.clientY-drag[1])/cv.clientHeight;
 if(reviewStart===null&&s.mint&&s.sheetModel!==false&&!split&&!neutralSheet&&!paused){
  const unit=Math.max(.05,Math.min(cv.clientWidth/1360,(cv.clientHeight-64)/1740)*s.zoom);
  pullX=bound(pullX+(nx-s.x)*cv.clientWidth/unit,-65,65);
  pullY=bound(pullY+(ny-s.y)*cv.clientHeight/unit,-63,63);
 }
 s.x=nx;s.y=ny
}else{X=e.offsetX/cv.clientWidth*2-1;Y=e.offsetY/cv.clientHeight*2-1}}
cv.onlostpointercapture=e=>{if(e.isPrimary)drag=null};
function resetAim(){pointerIn=false;X=Y=0;aimPoint.hidden=true}
cv.onpointerleave=e=>{if(e.isPrimary)resetAim()};
cv.onpointerup=cv.onpointercancel=e=>{if(e.isPrimary&&touchTest&&e.pointerType!=='mouse')resetAim()};
let micEpoch=0;
function stopMic(){
 micEpoch++;
 stream?.getTracks().forEach(a=>a.stop());
 stream=null;ana=null;buf=null;ac?.close();ac=null;
 mic.textContent='マイク OFF';mic.className='';mic.disabled=false
}
async function listen(){
 if(stream){stopMic();return}
 const id=++micEpoch;
 mic.disabled=true;mic.textContent='準備中…';
 try{
  const acquired=await navigator.mediaDevices.getUserMedia({audio:true});
  if(id!==micEpoch){acquired.getTracks().forEach(a=>a.stop());return}
  stream=acquired;
  stream.getAudioTracks()[0].onended=()=>{if(id===micEpoch)stopMic()};
  ac=new AudioContext();ana=ac.createAnalyser();ana.fftSize=512;
  ana.smoothingTimeConstant=.37;buf=new Uint8Array(512);
  ac.createMediaStreamSource(stream).connect(ana);
  mic.textContent='マイク ON';mic.className='on';mic.disabled=false
 }catch(e){
  if(id!==micEpoch)return;
  stopMic();say(inputError('マイク',e))
 }
}
