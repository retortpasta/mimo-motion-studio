// Enter with the 390px-wide full-body review paused at 65F.
async () => {
 const frameTick=window.tick;
 const check=(ok,label)=>{if(!ok)throw Error(label)};
 const image=()=>cv.toDataURL();
 let cases=0;
 for(const near of [false,true]){
  if(near)playReview(true);
  const f=near?110:443;
  for(const button of [mintPick,aoiPick]){
   seekReview(f);button.click();renderReview(0);
   const switched=image();
   seekReview(0);seekReview(f);
   check(image()===switched,'State leaked across character switch at '+f);
   responseButtons.children[1].click();reviewNext.click();
   check(reviewFrame===f+5,'Frame advance after settings change');
   reviewBack.click();
   check(reviewFrame===f&&image()===switched,'Seek round trip at '+f);
   seekReview(lastReviewFrame);faces.children[0].click();play.click();renderReview(.04);
   check(!paused&&reviewFrame===1,'Replay from final frame');
   cases++
  }
 }
 stopReview();leavePose();
 for(let i=0;i<2;i++){
  openHeadLab();
  const closed=new Promise(resolve=>headLabDialog.addEventListener('close',()=>resolve(),{once:true}));
  hlClose.click();openHeadLab();await closed;
  hlReset.click();check(hlYaw.value==='0','Reset ignored after reopening');
  hlPlay.click();check(hlPlay.classList.contains('hlPlaying'),'Playback ignored after reopening');
  hlClose.click();check(!headLabDialog.open,'Dialog stuck')
 }
 // A pose must render identically regardless of the preceding hair or gaze.
 const pair=document.createElement('canvas');pair.width=1280;pair.height=675;
 const snap=q=>{renderHeadPair(pair,q);return pair.toDataURL()};
 for(const yaw of [-5,0,15]){
  const q={yaw,fall:10};
  snap({...q,fall:-10});
  const original=snap(q);
  snap({...q,eye:-.47});
  check(original===snap(q),'Stale eye shadow at '+yaw)
 }
 frameTick(40);frameTick(80);
 if(!paused)pause();
 frameTick(120);
 const initial=image(),now=t;
 scaleBy(.2);frameTick(160);
 check(t===now&&initial!==image(),'Paused zoom');
 const slider=sliders.querySelectorAll('input')[2];
 slider.value='100';slider.dispatchEvent(new Event('input'));frameTick(200);
 check(t===now&&B.lip===1,'Paused mouth edit');
 window.tick=frameTick;
 return cases
}
