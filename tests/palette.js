// Run during paused Aoi review. All four grades keep exactly the same shape.
() => {
 const buttons=$('aoiPalette').children;
 const grade=i=>{
  buttons[i].click();renderReview(0);
  if(s.outfit!==i||buttons[i].getAttribute('aria-pressed')!=='true')throw Error('Palette state');
  return cv.toDataURL()
 };
 const hash=new Set(),start=grade(0);
 const silhouette=()=>c.getImageData(0,0,cv.width,cv.height).data;
 const alpha=silhouette();
 for(const n of [0,1,2,3]){
  hash.add(grade(n));
  const actual=silhouette();
  for(let i=3;i<actual.length;i+=4)if(actual[i]!==alpha[i])throw Error('Palette changed alpha')
 }
 if(hash.size!==4||grade(0)!==start)throw Error('Irreversible wardrobe change');
 return hash.size
}
