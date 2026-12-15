// Run in the paused full-body review. Compare the jacket triangles in model
// units and the moving hand at a fixed wrist location, independent of zoom.
() => {
 const old={textureMesh,c,stance},frame=reviewFrame;
 let minimum=Infinity;
 function jacket(img,[x,y,w,h],cols,rows,map){
  const points=Array.from({length:rows+1},(_,j)=>
    Array.from({length:cols+1},(_,i)=>map(x+i*w/cols,y+j*h/rows)));
  const area=(a,b,c)=>((b.x-a.x)*(c.y-a.y)-(c.x-a.x)*(b.y-a.y))*rows*cols/w/h;
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const a=points[j][i],b=points[j][i+1],d=points[j+1][i],e=points[j+1][i+1];
   minimum=Math.min(minimum,area(a,b,d),area(e,d,b))
  }
 }
 const board=document.createElement('canvas');
 board.width=330;board.height=390;
 const ctx=board.getContext('2d',{willReadFrequently:true});
 const wrist=AoiRig.joint(-1)[2];
 function silhouette(a){
  c=ctx;c.resetTransform();c.clearRect(0,0,330,390);
  c.translate(165,356);c.scale(-2.7,-2.7);
  textureMesh=(img,box,n,k,warp)=>{if(box[0]===226)detail.draw(img,box,n,k,warp)};
  detail.begin();
  AoiRig.sleeve(-1,{palmIndex:-1,wavePalm:a,upper:0},
    (x,y)=>({x:x-wrist.x,y:y-wrist.y}),false);
  detail.flush();
  return ctx.getImageData(0,0,330,390).data
 }
 try{
  textureMesh=jacket;rewindMotion();
  for(let i=0;i<=190;i++){
   reviewStep(++reviewFrame);
   if(i<95)continue;
   stance=wholePose();AoiRig.clothes(true);
   if(!(minimum>.05))throw Error('Shoulder mesh collapsed at '+i)
  }
  const a=silhouette(.309),b=silhouette(.310);
  let both=0,either=0;
  for(let i=3;i<a.length;i+=4){
   if(a[i]>128&&b[i]>128)both++;
   if(a[i]>128||b[i]>128)either++
  }
  if(!(both/either>.85))throw Error('Finger width jumps at the palm transition');
  return {minJacketArea:minimum,handOverlap:both/either}
 }finally{
  ({textureMesh,c,stance}=old);seekReview(frame)
 }
}
