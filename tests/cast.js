// Use the same Chromium renderer and fixed clock as the Aoi review.
async () => {
 const check=(ok,msg)=>{if(!ok)throw Error(s.avatar+': '+msg)};
 const stats={};
 stopReview();aoiPick.click();frame(300);
 await openFit();sheetTab(2);mixPick(false);aoiSheet.close();
 const still=cv.toDataURL();
 // Leave before the first decode resolves. Neither a blank frame nor a
 // late preview may replace the new selection.
 lunariaPick.click();frame(340);
 check(cv.toDataURL()===still,'blank frame while loading');
 const pending=openFit();
 kohakuPick.click();await pending;
 check(!aoiSheet.open&&poseKey!=='lunaria:'+s.outfit,'stale reference');
 tsubakiPick.click();
 const art=showArt();
 mintPick.click();await art;
 check(!artDialog.open,'stale parts preview');
 // A failed decode must be retryable and must not stop the animation loop.
 const layer=$('vtImg_neon_arm'),url=layer.textContent;
 try{
  layer.textContent='data:image/png;base64,AA==';
  neonPick.click();await ensureVTuber('neon');
  check(!vtLoading.neon&&blue(),'failed selection did not recover')
 }finally{layer.textContent=url}
 for(const id of ['mint','kohaku',...VTUBER_IDS]){
  stopReview();
  $(id+'Pick').click();
  const pack=isVTuber()?await ensureVTuber(id):null;
  check(s.avatar===id&&(!isVTuber()||pack),'cast selection');
  playReview();seekReview(0);
  await openFit();
  check(aoiSheet.open&&fitCast===id,'reference sheet');
  sheetTabs.children[1].click();
  const g=poseStill.getContext('2d'),w=poseStill.width,h=poseStill.height;
  check(poseSpan.span>1350&&poseSpan.span<1500,'unexpected standing height');
  for(const x of [0,w-2]){
   const edge=g.getImageData(x,0,2,h).data;
   check(!edge.some((v,i)=>i%4===3&&v>40),'hand clipped by reference canvas')
  }
  sheetTabs.children[2].click();
  check(!mixChoice.getClientRects().length,'Aoi version buttons visible');
  const overlays=new Set();
  for(const ratio of [0,50,100]){
   mixRatio.value=ratio;mixRatio.dispatchEvent(new Event('input'));
   overlays.add(fitView.toDataURL())
  }
  check(overlays.size===3,'opacity slider');
  mixRatio.value=50;aoiSheet.close();

  const peaks={},jump=[];
  rewindMotion();
  for(let i=0;i<=lastReviewFrame;i++){
   reviewStep(++reviewFrame);
   if(pack&&i>=430&&i<=470)jump.push({...B.rig});
   for(const k of ['bustY','skirtX','end','accSwing','twinL','twinR','earDropL','neonGlow']){
    const v=B.rig[k];
    check(Number.isFinite(v),k+' invalid at '+i);
    peaks[k]=Math.max(peaks[k]||0,Math.abs(v))
   }
  }
  check(Object.values(peaks).every(v=>v>.01&&v<60),'secondary motion range');
  for(const frame of [54,140,230,325,443]){
   seekReview(frame);
   const row=c.getImageData(0,0,cv.width,2).data;
   check(!row.some((v,i)=>i%4===3&&v>128),'clipped by stage at '+frame);
   check(!detail.gl.getError(),'WebGL error at '+frame)
  }
  const landing=cv.toDataURL();
  seekReview(0);seekReview(443);
  check(cv.toDataURL()===landing,'non-repeatable landing');
  playReview(true);seekReview(18);
  // Follow the actual sprites through a blink. Measure both axes at the
  // draw call: the visible area can shrink, but not the texture itself.
  const proto=CanvasRenderingContext2D.prototype,originalDraw=proto.drawImage;
  const sizes=[];
  try{
   proto.drawImage=function(img,...args){
    if(pack?img===pack.kit.atlas:args.length===4&&args[2]===90&&args[3]===89){
     const t=this.getTransform();
     sizes.push([Math.hypot(t.a,t.b)*args.at(-2),Math.hypot(t.c,t.d)*args.at(-1)])
    }
    return originalDraw.call(this,img,...args)
   };
   let reference;
   for(const amount of [0,.18,.35,.5,.68,.82,1,.72,.45,.2,0]){
    sizes.length=0;
    if(pack)pack.kit.lastKey='';
    paintHD(amount,0,0);
    check(sizes.length===(amount===1?0:2),'iris count at '+amount);
    if(!reference)reference=sizes[0];
    for(const size of sizes){
     check(size.every((v,k)=>Math.abs(v-reference[k])<1e-5),'iris squeezed at '+amount)
    }
   }
  }finally{proto.drawImage=originalDraw}
  if(pack){
   // Check both triangles of each forehead panel with combined pitch and yaw.
   const {kit,meta,front}=pack;
   const draw=detail.draw,prev=stance;
   let minArea=Infinity,panels=0;
   try{
    detail.draw=(img,[x,y,w,h],nx,ny,map)=>{
     if(img!==front&&img!==kit.live)return;
     const area=(a,b,d)=>(b.x-a.x)*(d.y-a.y)-(b.y-a.y)*(d.x-a.x);
     const row=j=>Array.from({length:nx+1},(_,i)=>map(x+i*w/nx,y+j*h/ny));
     let a=row(0);
     for(let j=1;j<=ny&&y+j*h/ny<=meta.face.leftEye.cy;j++){
      const b=row(j);
      for(let i=0;i<nx;i++){
       minArea=Math.min(minArea,area(a[i],a[i+1],b[i]),area(b[i+1],b[i],a[i+1]));
       panels++
      }
      a=b
     }
    };
    for(const rig of jump){
     stance=rig;paintHD(0,0,0)
    }
    for(const yaw of [-1,0,1])for(const nod of [-1,1]){
     stance={...prev,yaw,nod};
     paintHD(0,0,0)
    }
   }finally{detail.draw=draw;stance=prev}
   check(panels>0&&minArea>0,'folded forehead');
   // With a fixed gaze, the central vertical slice of iris should narrow
   // monotonically. A closed lid must leave only a single dark stroke.
   const eye=meta.face.leftEye;
   let last=Infinity;
   for(const amount of [0,.125,.25,.375,.5,.625,.75,.875,1]){
    const face=renderVTuberFace(kit,meta.face,amount,0,{eye:0,yaw:0,nod:0},0,false);
    const col=face.getContext('2d').getImageData(eye.cx,eye.cy-eye.ry,1,2*eye.ry).data;
    let dark=0,runs=0,ink=false;
    for(let i=0;i<col.length;i+=4){
     const next=col[i]<200;
     if(next){dark++;if(!ink)runs++}
     ink=next
    }
    check(dark<=last+2,'iris reopened at '+amount);
    if(amount===1)check(runs===1&&dark<eye.ry*.4,'closed eye residue');
    last=dark
   }
  }
  const shapes=new Set();
  for(const vowel of 'AIUEO'){
   stance={...B.rig,vowel};c.clearRect(0,0,cv.width,cv.height);
   c.save();c.translate(cv.width/2,cv.height/2);
   c.scale(2,2);c.translate(-217,-(pack?.meta.head.chinY||244)+32);
   paintHD(0,.85,0);c.restore();
   shapes.add(cv.toDataURL())
  }
  check(shapes.size===5,'vowels share a mouth pose');
  stats[id]=poseSpan.span
 }
 stopReview();aoiPick.click();
 await openFit();sheetTab(2);
 check(!latest&&mixChoice.firstElementChild.matches('[aria-pressed=true]'),'Aoi comparison reset');
 aoiSheet.close();
 const blob=await new Promise(resolve=>cv.toBlob(resolve));
 await loadModel([new File([blob],'custom.png',{type:'image/png'})]);
 await openFit();
 check(!s.mint&&!sheetButton.getClientRects().length&&!aoiSheet.open,'built-in reference for import');
 return stats
}
