// Time, upper arm, elbow and wrist in radians relative to the hanging sleeve.
const sheetGestures={
 raise:[[0,0,0,0],[.23,.14,.20,-.05],[.60,.88,.34,-.09],[.94,1.66,.28,-.12],[1.32,2.53,.16,.06],[1.70,2.55,.16,.085],[2.05,2.17,.21,.035],[2.43,1.54,.30,.02],[2.84,.70,.30,.09],[3.24,.07,.07,.04],[3.40,0,0,0]],
 wave:[[0,0,0,0],[.18,.04,.35,-.06],[.42,.62,1.47,-.12],[.68,1.04,1.92,.03],[2.27,1.04,1.92,.03],[2.43,.92,1.67,.07],[2.57,.45,.87,.14],[2.70,0,0,0]],
 reach:[[0,0,0,0],[.20,.12,.27,-.08],[.50,.56,.54,-.18],[.87,1.15,.18,-.13],[1.16,1.50,-.10,-.01],[1.68,1.49,-.08,-.035],[2.02,1.47,-.08,-.025],[2.38,1.08,.24,.04],[2.70,.56,.42,.12],[3.13,.10,.18,.04],[3.38,0,0,0]],
 fold:[[0,0,0,0],[.22,.10,-.14,-.06],[.54,.47,-.76,-.08],
       [.91,.75,-1.89,.04],[1.24,.74,-2.39,.08],[1.82,.73,-2.37,.08],
       [2.05,.74,-2.35,.08],[2.44,.72,-1.80,.04],[2.86,.40,-.72,-.10],[3.36,0,0,0]]

};
function sheetGesture(state,name,time){
 const keys=sheetGestures[name],right=state.side>0;
 if(!keys||time<0||time>keys.at(-1)[0]||(name==='wave'&&right))return [0,0,0];
 const end=keys.findIndex(k=>k[0]>=time);
 if(end<1)return [0,0,0];
 const a=keys[end-1],b=keys[end],span=b[0]-a[0],q=(time-a[0])/span;
 // Use one tangent on either side of each key. Only holds and changes
 // of direction come to rest. Uneven key timing is measured in seconds.
 function tangent(j,i){
  if(j<=0||j>=keys.length-1)return 0;
  const l=keys[j-1],m=keys[j],r=keys[j+1];
  const h0=m[0]-l[0],h1=r[0]-m[0];
  const prev=(m[i]-l[i])/h0,next=(r[i]-m[i])/h1;
  if(prev*next<=0)return 0;
  const w0=h0+2*h1,w1=2*h0+h1;
  return (w0+w1)/(w0/prev+w1/next)
 }
 return [1,2,3].map(i=>{
  const offset=span*q*(1-q)*((1-q)*tangent(end-1,i)-q*tangent(end,i));
  return a[i]+(b[i]-a[i])*ease(q)+offset
 })
}
