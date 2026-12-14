// Eye surfaces in the coordinates of Aoi's portrait. Only the iris moves within
// the palpebral aperture. The two lids share a curve at full closure.
const AoiEyes=(()=>{
 const shape=(g,d,color,w=0)=>{let p=new Path2D(d);if(w){g.strokeStyle=color;g.lineWidth=w;g.stroke(p)}else{g.fillStyle=color;g.fill(p)}};
 const ramp=(g,x,y,X,Y,colors)=>{
  let grad=g.createLinearGradient(x,y,X,Y);colors.forEach(([a,b])=>grad.addColorStop(a,b));return grad
 };
 // Keep the painted lash highlights and the fine hairs as two independent
 // pieces. Move them along the upper and lower lid rather than resizing the iris.
 const trim=[];
 function lashes(img,r){
  const z=document.createElement('canvas');z.width=280;z.height=163;
  const g=z.getContext('2d');g.translate(-285,-680);
  if(r){g.translate(1254,0);g.scale(-1,1)}
  g.drawImage(img,0,0);
  const pic=g.getImageData(0,0,280,163),px=pic.data;
  const upper=[[287,746],[326,755],[345,758],[365,759],[380,747],[395,739],[410,734],[426,731],[444,730],[460,731],[480,736],[500,744],[520,756],[540,774],[554,786]];
  const lower=[[345,763],[362,772],[380,793],[394,805],[412,814],[430,818],[450,819],[470,818],[494,816],[510,814],[537,806],[553,785]];
  const at=(a,x)=>{let i=1;while(i<a.length-1&&x>a[i][0])i++;
   return a[i-1][1]+bound((x-a[i-1][0])/(a[i][0]-a[i-1][0]))*(a[i][1]-a[i-1][1])};
  const res=[];
  for(const k of [0,1]){
   const q=document.createElement('canvas');q.width=280;q.height=163;
   const h=q.getContext('2d'),b=h.createImageData(280,163);
   for(let x=285;x<565;x++){
    const u=at(upper,x),l=at(lower,x);
    for(let y=680;y<843;y++){
     const i=((y-680)*280+x-285)*4;
     let a=k?ease((y-l+3)/5)*ease((l+17-y)/6)*ease((x-345)/21)*ease((532-x)/36):
       ease((u+1-y)/2)*ease((y-Math.max(690+(x-430)**2*.0023,u-52))/7)*ease((555-x)/10)*ease((x-291)/17);
     if(!k)a*=ease((y-741+bound((x-339)/45)*54)/9);
     if(!k)a*=ease((y-(686+ease((x-488)/76)*64))/11);
     if(!a)continue;
     for(let j=0;j<3;j++)b.data[i+j]=px[i+j];
     b.data[i+3]=255*a
    }
   }
   h.putImageData(b,0,0);res.push(q)
  }
  trim[r]=res
 }
 function inkLid(g,right,b,a){
  if(b>.81)return;
  const pair=trim[+right];
  g.save();
  for(let k of [0,1]){
   g.globalAlpha=(k?.89:.96)*(1-ease((b-.02)/(k?.27:.34)));
   if(!b&&!a){g.drawImage(pair[k],285,680);continue}
   for(let x=0;x<280;x+=2){
    const f=bound((x+285-357)/192);
    const arch=4*f*(1-f);
    const delta=(24-25*f+(k?-25:64)*arch)*b-(k?-.31:1)*a*arch;
    g.drawImage(pair[k],x,0,2,163,x+285,680+delta,2.04,163)
   }
  }
  g.restore()
 }
 function base(img){
  lashes(img,0);lashes(img,1);
  const z=document.createElement('canvas');z.width=z.height=1254;
  const g=z.getContext('2d');g.drawImage(img,0,0);
  // Bake a clean face once at display init. Fade back to the source cheeks and
  // respect the narrow diagonal boundaries against the front locks.
  const pic=g.getImageData(0,0,1254,1254),data=pic.data;
  const idx=(x,y,right)=>(y*1254+(right?1253-x:x))*4;
  for(let r of [0,1]){
   for(let y=686;y<=858;y++)for(let x=284;x<594;x++){
    const i=idx(x,y,r);
    const edge=(r?338:335)+.0017*(y-747)**2;
    if(x<edge){
     const f=bound((x-285)/50),low=752+13*f,high=745-8*f;
     if(y>high&&y<low){
      const a=idx(x-2,Math.floor(high)-2,r),b=idx(x+2,Math.ceil(low)+1,r),q=(y-high)/(low-high);
      for(let j=0;j<3;j++)data[i+j]=data[a+j]*(1-q)+data[b+j]*q
     }
     continue
    }
    const fade=x-edge;
    const roof=Math.max(674+.00295*(x-445)**2,(r?722:710)-.5*(x-343));
    const alpha=ease((y-roof)/10)*ease((590-x)/31)*ease((857-y)/24)*ease((x-343+(y<771?12:(831-y)*.16))/9);
    if(alpha<.001)continue;
    if(data[i+2]>data[i]+8&&(x>520&&y<728&&!r||x<387&&y<716&&r||x>376&&x<413&&y<705&&!r))continue;
    const q=ease((x-344)/177),s=ease((y-803)/53);
    const innerShadow=Math.exp(-((y-738)**2)/1470),k=ease((fade+1)/19);
    const soft=[255-3*q,214+13*q-4*innerShadow-s*11,202+16*q-6*innerShadow-7*s];
    const hard=[170,89,92];
    for(let j=0;j<3;j++)data[i+j]=data[i+j]*(1-alpha)+alpha*(soft[j]*k+hard[j]*(1-k))
   }
  }
  g.putImageData(pic,0,0);return z
 }
 function eye(g,right,b,ex,ey,glint,smile,surprised){
  const mix=(x,y)=>x+(y-x)*b;
  g.save();if(right){g.translate(1254,0);g.scale(-1,1)}
  g.lineJoin='round';g.lineCap='round';
  const y0=mix(757,smile?795:781),y1=mix(786,smile?790:783);
  const x0=365-7*b,x1=552-10*b;
  const a=surprised?8*(1-b):0;
  const ua=mix(710,smile?739:826)-a,ub=mix(728,smile?749:816)-a;
  const la=mix(850,smile?739:826)+.34*a,lb=mix(822,smile?749:816)+.34*a;
  const top='M'+x0+' '+y0+' C411 '+ua+' 498 '+ub+' '+x1+' '+y1;
  const lx=mix(377,411),rx=mix(478,498);
  const low='M'+x0+' '+y0+' C'+lx+' '+la+' '+rx+' '+lb+' '+x1+' '+y1;
  const curve=(f,U,V)=>{const i=1-f;return [x0*i*i*i+3*(U===la?lx:411)*f*i*i+3*(U===la?rx:498)*f*f*i+x1*f*f*f,y0*i*i*i+3*U*f*i*i+3*V*f*f*i+y1*f*f*f]};
  // Thin warm fold, then the sclera with its moving lash shadow.
  g.save();g.translate(0,-28+7*b);g.globalAlpha=(1-b)*(.2+.6*ease(b/.25));
  shape(g,top,ramp(g,363,0,553,0,[[0,'#b5413711'],[.48,'#933c39'],[1,'#ae56482a']]),2.65);
  g.translate(0,-4);shape(g,top,'#fffbef9c',1.4);g.restore();
  if(b<.998){
   const aperture=new Path2D(top+' C'+rx+' '+lb+' '+lx+' '+la+' '+x0+' '+y0+'Z');
   g.save();g.clip(aperture);
   g.fillStyle=ramp(g,362,744,549,800,[[0,'#ddb6b2'],[.3,'#fcf1f4'],[.6,'#fffaff'],[1,'#f0cfc6']]);g.fillRect(340,690,235,165);
   const X=459+(right?-ex:ex),Y=768+ey+4*b,wide=surprised?.91:1;
   g.save();g.translate(X,Y);g.scale(wide,wide);
   const zone=new Path2D();zone.ellipse(0,0,54.5,57,0,0,Math.PI*2);g.clip(zone);
   g.fillStyle=ramp(g,0,-57,0,57,[[0,'#1b1026'],[.56,'#235de9'],[.98,'#76c2e0'],[1,'#193675']]);g.fillRect(-57,-59,114,120);
   // Lens texture, retaining the illustrated blue facets of the original iris.
   if(right){g.scale(-1,1);g.drawImage(artHD.head,740,732,108,84,-54,-36,108,84);g.scale(-1,1)}
   else g.drawImage(artHD.head,405,732,108,84,-54,-36,108,84);
   g.fillStyle=ramp(g,0,-52,0,-23,[[0,'#130f2a'],[.47,'#1b1457'],[1,'#1a165100']]);g.fillRect(-57,-60,114,44);
   g.fillStyle=ramp(g,0,38,0,56,[[0,'#7ffbff00'],[.68,'#aeffff'],[1,'#4179bd']]);g.fillRect(-57,37,114,20);
   g.strokeStyle='#211b4dab';g.lineWidth=4;g.stroke(zone);
   g.fillStyle='white';g.beginPath();g.ellipse((right?8:7)+glint,-23,7.7,7.5,0,0,Math.PI*2);g.fill();
   g.fillStyle='#eeffffde';g.beginPath();g.ellipse(-37-1.3*glint,27,6,3,-.35,0,Math.PI*2);g.fill();
   g.restore();
   g.save();g.translate(0,2);
   shape(g,top,'#3015422c',38);shape(g,top,'#21134220',14);g.restore();
   g.fillStyle='rgba(255,255,255,.87)';g.beginPath();g.ellipse(X+7*wide+glint,Y-23*wide,7*wide,7*wide,0,0,Math.PI*2);g.fill();
   g.restore();
   g.save();g.globalAlpha=(1-b)*(.44+ease(b/.46)*.55);
   shape(g,low,ramp(g,368,0,542,0,[[0,'#852e33'],[.4,'#824048'],[.64,'#ae6160'],[1,'#df695600']]),2.6);
   for(const [i,f] of [.05,.14,.23,.35,.48,.57,.73].entries()){
    const [x,y]=curve(f,la,lb);const l=i%2?10:7,off=f>.58?6:-11;
    shape(g,'M'+(x-3)+' '+y+' q0 1 '+off+' '+l+' q5 -9 '+(6-off)+' '+(-l),'#5f303bca')
   }
   g.restore()
  }
  const k=(smile?17:15),off=mix(21,k);
  const wing=' C'+(x1-46)+' '+(ub-off*.50)+' 416 '+(ua-off*1.48)+' '+(x0-12)+' '+(y0-18)+' Q'+(x0-32)+' '+(y0-10)+' '+(x0-72+21*b)+' '+(y0-12-7*b)+' Q'+(x0-43)+' '+(y0-3)+' '+(x0-29)+' '+y0+' Q'+(x0-6)+' '+(y0+16*(1-b))+' '+(x0+16*(1-b))+' '+(y0+31*(1-b))+' Q'+(x0+3)+' '+(y0+16*(1-b))+' '+x0+' '+y0+' Z';
  const pigment=ramp(g,317,738,546,780,[[0,'#29121f'],[.41,'#180f24'],[.67,'#37203d'],[1,'#893734']]);
  g.globalAlpha=.85+.15*ease(b/.45);shape(g,top+wing,pigment);shape(g,top+wing,'#311221',1.9);
  for(const [i,f] of [.045,.16,.285,.407,.536,.755].entries()){
   const [x,y]=curve(f,ua,ub);if(i===5&&b>.35)continue;
   g.globalAlpha=bound(.32+b*1.8);
   let dx=[-41,-32,-27,-22,-12,21][i],dy=([21,25,29,34,29,23][i])*(1-.46*b),sg=i===5?-1:1;
   shape(g,'M'+(x+7*sg)+' '+(y-10)+' Q'+(x-6*sg)+' '+(y-11)+' '+(x+dx)+' '+(y-dy-4)+' Q'+(x-9*sg)+' '+(y-17)+' '+(x-15*sg)+' '+(y-9)+'Z','#241326')
  }
  g.globalAlpha=1;g.save();g.translate(-6,-8);g.globalAlpha=.4;
  shape(g,top,ramp(g,365,0,543,0,[[0,'#80586500'],[.57,'#b894ce42'],[.7,'#d5c6f77a'],[.85,'#d3999500'],[1,'#d3999500']]),3.3);g.restore();
  inkLid(g,right,b,a);g.restore()
 }
 return {base,eye}
})();

