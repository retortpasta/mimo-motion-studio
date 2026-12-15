// Run with Playwright after loading the standalone page. Works with rAF frozen.
async () => {
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const fail=[];
 const check=(ok,why)=>{ if (!ok) fail.push(why) };
 const seek=frame=>{
   ahSeek.value=frame;
   ahSeek.dispatchEvent(new Event('input'));
 };
 const play=ahAudio.play;
 try {
   helloBtn.click();
   await wait(120);
   check(!ahAudio.paused,'silent on first open');
   seek(40); ahPlay.click();
   // The media clock can advance while a previously rendered frame is still visible.
   ahAudio.currentTime=1.76;
   ahSpeed.click();
   check(ahAudio.currentTime>=1.755,'speed change rewound audio');
   check(ahAudio.playbackRate===.5,'half speed failed');
   ahAudio.currentTime=1.94;
   ahPlay.click();
   check(ahAudio.paused,'pause failed');
   ahPlay.click();
   check(ahAudio.currentTime>=1.935,'resume rewound audio');
   ahSpeed.click();
   seek(74); ahPlay.click();
   check(Math.abs(ahAudio.currentTime-74/25)<.05,'explicit seek failed');
   ahClose.click();
   helloBtn.click();
   await wait(300);
   check(!ahAudio.paused && ahAudio.currentTime>0,'stale close event stopped playback');
   ahClose.click();
   await wait(150);
   ahAudio.play=()=>Promise.reject(Error('synthetic audio failure'));
   helloBtn.click();
   await wait(120);
   check(!ahMessage.hidden && ahText.ariaPressed==='true' && ahVoice.ariaPressed==='false','fallback did not switch to captions');
   ahAudio.play=play;
   ahVoice.click();
   await wait(350);
   check(!ahAudio.paused && !ahAudio.muted && ahAudio.currentTime>0,'unable to recover voice');
   check(ahMessage.hidden,'stale audio error message');
 } finally {
   ahAudio.play=play;
   if(helloDialog.open) ahClose.click();
 }
 return fail;
}
