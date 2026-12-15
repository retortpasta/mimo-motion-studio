// Compare visible alpha, independent of color and subpixel texture sampling.
() => {
 const gpu=detail;
 const render=(backend,i,mode)=>{
  detail=backend;
  AoiHello.paint(ahCanvas,i,mode,false,true);
  return ahCanvas.getContext('2d').getImageData(0,0,ahCanvas.width,ahCanvas.height).data
 };
 const scores=[];
 try{
  for(const [f,mode] of [[33,'portrait'],[48,'portrait'],[65,'portrait'],[150,'face']]){
   const a=render(gpu,f,mode),b=render(null,f,mode);
   let intersection=0,union=0;
   for(let k=3;k<a.length;k+=4){
    const left=a[k]>127,right=b[k]>127;
    if(left||right)union++;
    if(left&&right)intersection++
   }
   const score=intersection/union;
   if(!(score>.985))throw Error('Canvas mismatch at '+f+': '+score);
   scores.push(score)
  }
 }finally{detail=gpu}
 return Math.min(...scores)
}
