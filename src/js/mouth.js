// Mouth controls in Aoi's native head coordinates. Blend the geometry of
// phonemes before drawing a single contour, including during consonant closure.
const drawAoiLip=(()=>{
 // Half width, aperture, lip lift, corner Y, roundness, teeth, tongue height.
 const keys={
  A:[77,82,18, -9,.28, .68,.47],
  I:[90,30, 8,-16,.05,1.00,.29],
  U:[34,33,12,  1,.94, .05,.32],
  E:[85,53,14,-13,.14, .91,.43],
  O:[46,78,24,  8,1.0, .20,.44],
  talk:[72,69,16,-8,.32,.69,.46]
 };
 function pose(vowel,surprise){
  if(!vowel)return surprise?keys.O:keys.talk;
  if(typeof vowel==='string')return keys[vowel]||keys.talk;
  let total=0;
  const result=[0,0,0,0,0,0,0];
  for(const name of ['A','I','U','E','O']){
   const w=Number(vowel[name]);
   if(!(w>0&&Number.isFinite(w)))continue;
   total+=w;
   for(let i=0;i<7;i++)result[i]+=w*keys[name][i]
  }
  return total?result.map(n=>n/total):keys.talk
 }
 // At rest the source illustration contains its own closed lip. Blend the
 // complete rendered lip as one unit over the last few pixels of travel.
 let lipPatch;
 return function drawAoiLip(g,open,vowel,smile,surprise){
  const q=Math.max(0,Math.min(1,open||0));
  const joy=bound(Number(smile)||0);
  if(!q&&!joy)return;
  const [width,height,lift,corner,round,teeth,tongue]=pose(vowel,surprise);
  const mix=ease(Math.max(q/.062,joy/.34));
  const target=g;
  if(mix<1){
   if(!lipPatch){
    const patch=document.createElement('canvas');
    patch.width=232;patch.height=156;lipPatch=patch.getContext('2d')
   }
   g=lipPatch;g.setTransform(1,0,0,1,-511,-964);g.clearRect(511,964,232,156)
  }
  const morph=q*(2-q),R=round*morph;
  const W=71.5+(width-71.5)*morph+joy*(7-5*R);
  const H=height*q,top=-lift*q,low=top+H;
  const edge=-12.5+(corner+12.5)*morph-joy*(6-5*R);
  const t=(a,b,r)=>a+(b-a)*r;
  const gauss=(x,y,rx,ry,color,falloff=0)=>{
   g.save();g.translate(x,y);g.scale(rx,ry);
   const fill=g.createRadialGradient(0,0,falloff,0,0,1);
   fill.addColorStop(0,color);fill.addColorStop(1,color.slice(0,7)+'00');
   g.fillStyle=fill;g.fillRect(-1,-1,2,2);g.restore()
  };
  const ellipse=(x,y,rx,ry,fill)=>{
   g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=fill;g.fill()
  };
  g.save();g.translate(627,1020.5);g.lineCap='round';g.lineJoin='round';
  // Feathered skin extends beyond the original pink gloss but stops below
  // the nose. The original closed texture is exact at zero aperture.
  gauss(0,0,112,49,'#fde1daff',.78);
  const blush=1-.21*R;
  gauss(0,low+4,W*.83,23*blush,'#f98590bd',.12);
  gauss(0,top-1,W*.93,10,'#f5858eb5',.19);
  const rim=new Path2D();
  rim.moveTo(-W,edge);
  const upper1=t(edge+9,top,morph)-R*1.5;
  const upper2=top-t(3,1.6,morph)-1.6*R;
  const ux=W*t(.75,1,morph*(.44+.56*round)),vx=W*t(.25,.30+.22*round,morph);
  rim.bezierCurveTo(-ux,upper1,-vx,upper2,0,top);
  rim.bezierCurveTo(vx,upper2,ux,upper1,W,edge);
  const bottom=new Path2D();
  bottom.moveTo(W,edge);
  const bx=t(ux,W*(.88+.12*round),morph*q),mx=t(vx,W*(.38+.14*round),morph*q);
  const lower1=Math.max(upper1+H*.22,t(edge+9,edge+H*(.52-.18*round),morph));
  const lower2=low-3*(1-morph);
  bottom.bezierCurveTo(bx,lower1,mx,lower2,0,low);
  bottom.bezierCurveTo(-mx,lower2,-bx,lower1,-W,edge);
  const cavity=new Path2D(rim);
  cavity.bezierCurveTo(bx,lower1,mx,lower2,0,low);
  cavity.bezierCurveTo(-mx,lower2,-bx,lower1,-W,edge);
  cavity.closePath();
  g.save();g.clip(cavity);
  const shade=g.createLinearGradient(0,top-4,0,low+1);
  shade.addColorStop(0,'#552132');shade.addColorStop(.44,'#8c3449');shade.addColorStop(1,'#bc5565');
  g.fillStyle=shade;g.fill(cavity);
  const tip=low-H*tongue;
  const pink=g.createLinearGradient(0,tip,0,low+1);
  pink.addColorStop(0,'#ff9c9c');pink.addColorStop(.55,'#f5848e');pink.addColorStop(1,'#e16477');
  ellipse(0,low+.11*H,W*(.74+.1*R),low+.11*H-tip+.01,pink);
  gauss(-W*.23,tip+.065*H,W*.3,H*.105+.01,'#ffc8bdab');
  if(H>3){
   const high=top+Math.min(14,H*.40)*teeth;
   const tooth=g.createLinearGradient(0,top-2,0,high);
   tooth.addColorStop(0,'#cc8990');tooth.addColorStop(.62,'#fff4eb');tooth.addColorStop(1,'#fffaf6');
   g.beginPath();g.moveTo(-W*.86,top-26);g.lineTo(W*.86,top-26);
   g.quadraticCurveTo(W*.8,high-8.4,W*.68,high-4);
   g.quadraticCurveTo(0,high+4,-W*.68,high-4);
   g.quadraticCurveTo(-W*.8,high-8.4,-W*.86,top-26);g.closePath();
   g.globalAlpha=Math.min(1,(H-3)/9)*Math.min(1,Math.max(0,teeth-.20)*3);
   g.fillStyle=tooth;g.fill()
  }
  g.restore();
  const ink=g.createLinearGradient(-W,0,W,0);
  for(const [x,color] of [[0,'#220b15'],[.27,'#692032'],[.5,'#902f3d'],[.73,'#692032'],[1,'#220b15']])ink.addColorStop(x,color);
  g.lineWidth=2.0+.75*q;g.strokeStyle=ink;g.stroke(rim);
  g.strokeStyle='#903c48';g.lineWidth=1.85+.55*q;g.globalAlpha=q;g.stroke(bottom);g.globalAlpha=1;
  for(const s of [-1,1]){
   g.save();g.translate(W*s,edge);g.rotate(s*(-.42+.54*R));
   ellipse(0,0,4.2-1.1*morph-1.35*R,2.05-.65*R,'#3e1420');
   g.restore()
  }
  const shine=low+9.5;
  ellipse(W*.083,shine,W*.078,1.5,'#fff9f2');
  ellipse(-W*.046,shine+.1,1.8,1.22,'#fff2ed');
  ellipse(-W*.145,shine-.6,1.15,.85,'#fff5ed');
  g.restore()
  if(mix<1){
   target.save();target.globalAlpha*=mix;target.drawImage(g.canvas,511,964);target.restore()
  }
 }
})();

