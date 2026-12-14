// Exercise the same triangle diagonal and subdivisions as renderer.js.
// A positive area alone does not detect a compressed nose or receding chin.
() => {
  const layers = [['face',1254,1254,80,96], ['front',808,402,56,38], ['back',686,283,40,21]];
  const neutral = {
    ...AoiHello.pose(0).body.rig, yaw:0, nod:0, bowDepth:0, roll:0, joy:0,
    mid:0, rear:0, bangs:0, fan:0, end:0, back:0, fall:0, raiseBrow:0, vowel:''
  };
  let minArea=Infinity, minLowerFace=Infinity, maxCrown=0, bowFrames=0;
  function checkMesh(warps, pose) {
    for (const [name,w,h,cols,rows] of layers) {
      const warp=warps[name], stepX=w/cols, stepY=h/rows;
      function area(a,b,c) {
        return ((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x))/(stepX*stepY);
      }
      // Keep only the previous row of vertices.
      const row=Array.from({length:cols+1},(_,x)=>warp(x*stepX,0));
      for (let y=1;y<=rows;y++) {
        let left=warp(0,y*stepY);
        for (let x=0;x<cols;x++) {
          const next=warp((x+1)*stepX,y*stepY);
          const a=Math.min(area(row[x],row[x+1],left),area(next,left,row[x+1]));
          if (!(a>0)) throw Error('Inversion in '+name+' at '+[pose,x,y]);
          minArea=Math.min(a,minArea);
          row[x]=left;
          left=next;
        }
        row[cols]=left;
      }
    }
  }

  // Measure the proportions independently of camera distance and head roll.
  function shape(warp) {
    const [top,brow,nose,lip,chin]=[42,575,900,1020,1175].map(y=>warp(627,y).y);
    const width=warp(875,980).x-warp(379,980).x;
    return [(brow-top)/width,(lip-nose)/width,(chin-lip)/width];
  }
  const rest=shape(AoiPlanes.project(neutral,0,0,false).face);
  for (let i=0;i<AoiHello.count;i++) {
    const {rig,lip,blink}=AoiHello.pose(i).body;
    const warps=AoiPlanes.project(rig,lip,bound(blink*1.03),false);
    if (rig.bowDepth>.1 && lip<.01) {
      const [crown,nose,jaw]=shape(warps.face).map((v,j)=>v/rest[j]);
      // Allow foreshortening, but protect both halves of the lower face.
      if (!(crown<1.12 && nose>.87 && jaw>.87))
        throw Error('Distorted bow at '+i+' F (crown, nose, jaw): '+[crown,nose,jaw]);
      maxCrown=Math.max(crown,maxCrown);
      minLowerFace=Math.min(nose,jaw,minLowerFace);
      bowFrames++;
    }
    checkMesh(warps,i+' F');
  }
  if (!bowFrames) throw Error('Bow poses were not tested');
  const angles=[-1,-.5,0,.5,1];
  let combinations=0;
  for (const yaw of angles) for (const nod of angles) for (const bowDepth of [0,.5,1]) {
    checkMesh(AoiPlanes.project({...neutral,yaw,nod,bowDepth},0,0,false),[yaw,nod,bowDepth]);
    combinations++;
  }
  // Include the final head transform so a non-uniform canvas scale cannot
  // silently bring the squash back after a correct local projection.
  const draw=detail.draw, heights=[];
  try {
    detail.draw=function(img,box,cols,rows,warp) {
      if (cols===80 && rows===96) {
        const matrix=c.getTransform();
        const y=v=>matrix.transformPoint(warp(627,v)).y;
        heights.push(y(1175)-y(900));
      }
      return draw.apply(this,arguments);
    };
    for (const i of [102,150]) AoiHello.paint(ahCanvas,i,'face');
  } finally {
    detail.draw=draw;
  }
  const screenRatio=heights[1]/heights[0];
  if (heights.length!==2 || !(screenRatio>.88 && screenRatio<1.04))
    throw Error('Unexpected nose–chin height at the bottom of the bow: '+screenRatio);
  if (detail.gl.getError()) throw Error('WebGL face render failed');
  return {combinations,bowFrames,minArea,minLowerFace,maxCrown,screenRatio};
}
