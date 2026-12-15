// Follow the main opaque lock on both sides of the parting. A clean triangle
// mesh can still have a noticeable dent when only the middle moves inwards.
() => {
  const plate=document.createElement('canvas');
  plate.width=plate.height=1254;
  const g=plate.getContext('2d');
  g.drawImage(artHD.head,0,0);
  const alpha=g.getImageData(0,0,1254,471).data;
  const sections=[];
  for(let y=165;y<=470;y+=5) {
    // Ignore detached flyaways when measuring the shape of the skull.
    let left=627,right=627;
    const solid=x=>alpha[4*(y*1254+x)+3]>125;
    while(left>0 && solid(left))left--;
    while(right<1253 && solid(right+1))right++;
    if(right-left<400)throw Error('Missing crown at '+y);
    sections.push([left,right,y]);
  }
  const still={yaw:0,nod:0,bowDepth:0,mid:0,rear:0,back:0,end:0,fall:0,fan:0,bangs:0};
  const face=p=>AoiPlanes.project(p,0,0,false).face;
  // Subtract the line between the top and temple in projected space.
  // This removes translation and tilt but preserves local changes in shape.
  function arc(warp,side) {
    const points=sections.map(row=>warp(row[side],row[2]));
    const a=points[0],b=points.at(-1);
    return points.map(pt=>pt.x-a.x-(pt.y-a.y)*(b.x-a.x)/(b.y-a.y));
  }
  const base=face(still);
  const edges=[arc(base,0),arc(base,1)];
  function deviation(warp) {
    return Math.max(...edges.map((ref,j)=>Math.max(...arc(warp,j)
      .map((x,i)=>Math.abs(x-ref[i])))));
  }
  const width=f=>f(995,476).x-f(882,476).x;
  function pinLength(f){
    const a=f(955,628),b=f(1040,594);
    return Math.hypot(b.x-a.x,b.y-a.y);
  }
  let staticMax=0,labMax=0,helloMax=0,pinMax=0;
  for(let degrees=-15;degrees<=15;degrees++) {
    const warp=face({...still,yaw:degrees/15});
    const delta=deviation(warp);
    if(!(delta<1.5))throw Error('Crown distortion at '+degrees+'°: '+delta);
    staticMax=Math.max(staticMax,delta);
    if(!degrees)continue;
    const root=warp(727,135).x-base(727,135).x;
    const fringe=warp(711,421).x-base(711,421).x;
    if(!(root*degrees>0 && root/fringe>.3 && root/fringe<.8))
      throw Error('Parting out of step with hairline at '+degrees+'°');
    if(!(Math.abs(width(warp)/width(base)-1)<.11))
      throw Error('Crescent stretched at '+degrees+'°');
  }
  // A straight-ahead yaw sweep misses dents that appear only while nodding.
  // Probe quarter-degree turns at every whole degree of pitch, including both
  // endpoints. Keep the limit in artwork coordinates, independent of screen DPI.
  let combinedMax=0,combinedCount=0;
  for(let step=-60;step<=60;step++)for(let pitch=-10;pitch<=10;pitch++){
    const delta=deviation(face({...still,yaw:step/60,nod:pitch/10}));
    if(!(delta<1.5))
      throw Error('Crown distortion at yaw '+step/4+'°, pitch '+pitch+'°: '+delta);
    combinedMax=Math.max(combinedMax,delta);
    combinedCount++;
  }
  for(let i=0;i<300;i++) {
    const q=headSequence(i/25);
    const f=AoiPlanes.project({...q,yaw:q.yaw/15,nod:q.pitch/10},q.open,q.blink,false).face;
    labMax=Math.max(labMax,deviation(f));
    const stretch=Math.abs(pinLength(f)/pinLength(base)-1);
    if(!(stretch<.12))throw Error('Lower hairpin stretched at '+i+': '+stretch);
    pinMax=Math.max(pinMax,stretch);
  }
  for(let i=0;i<AoiHello.count;i++) {
    const {rig,lip,blink}=AoiHello.pose(i).body;
    const f=AoiPlanes.project(rig,lip,bound(blink*1.03),false).face;
    helloMax=Math.max(helloMax,deviation(f));
  }
  if(!(labMax<3 && helloMax<3))
    throw Error('Crown distortion in motion: '+[labMax,helloMax]);
  return {staticMax,combinedMax,combinedCount,labMax,helloMax,pinMax};
}
