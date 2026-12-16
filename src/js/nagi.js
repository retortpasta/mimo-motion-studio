// Nagi is self-contained and doesn't use the camera or touch the active cast.
(() => {
 const $n=id=>document.getElementById(id),dlg=$n('nagiDialog'),can=$n('nagiCanvas'),g=can.getContext('2d');
 const yaw=$n('nagiYaw'),wave=$n('nagiWave'),play=$n('nagiPlay'),split=$n('nagiSplit'),status=$n('nagiStatus');
 const root=JSON.parse($n('nagiData').textContent),parts=new Map(root.parts.map(p=>[p.id,p]));
 const expressions=[...dlg.querySelectorAll('[data-nagi-expression]')],hidden=new Set();
 let atlas,loading,blink=false,mouth='',animation=0,start=null;
 const deg=Math.PI/180;
 const hinge=(x,y,angle,fn)=>{g.save();g.translate(x,y);g.rotate(angle);g.translate(-x,-y);fn();g.restore()};
 function layer(id,dx=0,dy=0){
  if(hidden.has(id))return;
  const p=parts.get(id);
  g.drawImage(atlas,p.sx,p.sy,p.w,p.h,p.x+dx,p.y+dy,p.w/root.scale,p.h/root.scale);
 }
 // Keep the painted eye at its original size as the upper lash travels
 // down. The static poses and layer exports still use the complete sprites.
 function eye(side,b){
  if(!b){layer('eye'+side);return}
  if(b===1){layer('blink'+side);return}
  const x=side==='L'?273:311;
  const top=135+6*b,low=147-6*b;
  // The atlas crops include skin. Reveal only the almond-shaped aperture,
  // so the crop's rectangular lower edge never moves across the cheek.
  g.save();
  g.beginPath();g.moveTo(x-11,139);
  g.bezierCurveTo(x-5,top,x+5,top,x+11,139);
  g.bezierCurveTo(x+5,low,x-5,low,x-11,139);
  g.clip();layer('eye'+side);g.restore();
  g.save();
  g.beginPath();g.moveTo(x-14,130);g.lineTo(x+14,130);
  g.lineTo(x+14,140);
  g.bezierCurveTo(x+5,top+1.6,x-5,top+1.6,x-14,140);
  g.closePath();g.clip();layer('blink'+side,0,(b-1)*4.5);g.restore()
 }
 function arm(side,amount){
  const isL=side==='L',sign=isL?1:-1;
  hinge(isL?235:351,220,amount*sign,()=>{
   layer('arm'+side);
   hinge(isL?205:380,309,amount*sign*.56,()=>{layer('hand'+side);layer('fore'+side)});
  });
 }
 function render(turn=Number(yaw.value),hand=Number(wave.value)/100,closed=blink,lip=mouth){
  if(!atlas)return;
  g.clearRect(0,0,can.width,can.height);g.save();g.scale(can.width/root.width,can.height/root.height);
  if(split.checked){
   const scale=.79,dx=(1-scale)*root.width*.5,dy=(1-scale)*root.height*.5;
   g.translate(dx,dy);g.scale(scale,scale);
   layer('pants',0,60);layer('shoeL',-24,88);layer('shoeR',24,88);
   layer('handL',-89,105);layer('handR',89,105);layer('foreL',-79,33);layer('foreR',79,33);
   layer('armL',-94,-12);layer('armR',94,-12);layer('torso',0,19);layer('neck',0,-13);
   layer('backHair',-145,-56);layer('face',-49,-60);layer('fringe',90,-64);
   layer('eyeL',76,12);layer('eyeR',99,12);layer('mouth',118,32);
   layer('blinkL',97,46);layer('blinkR',115,46);layer('mouthOpen',123,61);layer('mouthSmile',152,61);
  }else{
   layer('pants');layer('shoeL');layer('shoeR');arm('R',0);
   if(hand>.002 && !hidden.has('armL') && !hidden.has('torso')){
    // The source never depicts cloth under the opposite seam. Add a small
    // opaque fabric gusset behind the moving arm, entirely under the jacket.
    g.fillStyle='#777080';g.beginPath();g.moveTo(232,221);g.lineTo(241,240);
    g.lineTo(238,307);g.quadraticCurveTo(228-hand*4,279,226-hand*18,267);
    g.quadraticCurveTo(225-hand*8,255,226-hand*10,243);g.closePath();g.fill()
   }
   arm('L',hand*.4);
   layer('torso');layer('neck');
   g.save();g.translate(turn*.24,0);
   hinge(292,182,turn*.17*deg,()=>{
    // A small projection change, not a generated frame or a skeletal profile.
    g.translate(292,0);g.scale(1-Math.abs(turn)*.002,1);g.translate(-292,0);
    layer('backHair');layer('face');layer('fringe');
    eye('L',Number(closed));eye('R',Number(closed))
    layer(lip||'mouth');
   });g.restore();
  }
  g.restore();
 }
 function pauseDemo(){
  cancelAnimationFrame(animation);animation=0;start=null;
  play.textContent='デモ再生';play.setAttribute('aria-pressed','false');
 }
 function frame(t){
  if(!dlg.open){pauseDemo();return}
  if(start===null)start=t;
  const s=(t-start)/1000%5.8, blinkNow=Math.max(bump(s,.78,.86,.91,1.05),bump(s,4.38,4.46,4.51,4.65));
  const turn=Math.sin(s*Math.PI*2/5.8)*13;
  const tWave=Math.max(0,Math.sin(Math.PI*(s-1)/2.8));
  const hand=s>1&&s<3.8?tWave*(.74+.23*Math.sin((s-1)*11)):0;
  render(turn,hand,blinkNow,s>2.5&&s<3.15?'mouthSmile':'');
  $n('nagiAngle').textContent=Math.round(turn)+'°';
  animation=requestAnimationFrame(frame);
 }
 function refresh(){
  pauseDemo();$n('nagiAngle').textContent=yaw.value+'°';
  for(const b of expressions)b.setAttribute('aria-pressed',String(b.dataset.nagiExpression==='blink'?blink:mouth===b.dataset.nagiExpression));
  render();
 }
 function downloadNagi(canvas,name){
  canvas.toBlob(blob=>{if(!blob){status.textContent='PNGを作成できませんでした';return}
   const url=URL.createObjectURL(blob),a=document.createElement('a');
   a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
   status.textContent=name+' を保存しました';
  },'image/png');
 }
 function individual(p){
  const img=document.createElement('canvas');img.width=p.w;img.height=p.h;
  img.getContext('2d').drawImage(atlas,p.sx,p.sy,p.w,p.h,0,0,p.w,p.h);
  downloadNagi(img,'nagi-'+p.id+'.png');
 }
 const labels=$n('nagiParts');
 for(const p of root.parts){
  const row=document.createElement('li'),label=document.createElement('label'),check=document.createElement('input'),save=document.createElement('button');
  check.type='checkbox';check.checked=true;check.onchange=()=>{if(check.checked)hidden.delete(p.id);else hidden.add(p.id);refresh()};
  label.append(check,' '+p.label);save.type='button';save.textContent='PNG';save.setAttribute('aria-label',p.label+'をPNG保存');
  save.onclick=()=>{if(atlas)individual(p)};row.append(label,save);labels.append(row)
 }
 // The new built-in is an independent sample, leaving Aoi and Mint settings alone.
 $n('nagiOpen').onclick=async()=>{
  dlg.showModal();
  try{
   if(!loading)loading=decode($n('nagiAtlas').textContent.trim());
   atlas=await loading;
   if(dlg.open)render()
  }catch{loading=null;status.textContent='ナギの素材を読み込めませんでした'}
 };
 $n('nagiClose').onclick=()=>dlg.close();
 dlg.addEventListener('close',pauseDemo);
 play.onclick=()=>{
  if(animation){refresh();return}
  if(!atlas)return;
  split.checked=false;start=null;play.textContent='デモ停止';play.setAttribute('aria-pressed','true');
  animation=requestAnimationFrame(frame);
 };
 $n('nagiReset').onclick=()=>{
  yaw.value=wave.value='0';blink=false;mouth='';split.checked=false;hidden.clear();
  labels.querySelectorAll('input').forEach(q=>{q.checked=true});refresh()
 };
 yaw.oninput=wave.oninput=split.onchange=refresh;
 for(const b of expressions)b.onclick=()=>{
  const key=b.dataset.nagiExpression;
  if(key==='blink')blink=!blink;else mouth=mouth===key?'':key;
  refresh()
 };
 $n('nagiExport').onclick=()=>{if(atlas){refresh();downloadNagi(can,'Mimo-Nagi.png')}};
})();
