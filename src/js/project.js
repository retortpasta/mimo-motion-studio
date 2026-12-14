
let c=cv.getContext('2d');const $=id=>document.getElementById(id),base={breath:45,wind:38,blink:65,open:0,tilt:0},init=JSON.parse($('data').textContent)
let s=init||{...base,name:'Mugi  /  Demo',track:true,face:0,zoom:1,x:0,y:0,list:[],bg:0},images=new Map(),sel=0,paused=false,t=0,last=0,X=0,Y=0,u=0,v=0,w=0,speed=0,action=0,start=-10,stream,ac,ana,buf,timer,drag
s.avatar??='aoi';s.bust??=true;
s.inertia??=67;s.drape??=62;
const source='<!doctype html>'+document.documentElement.outerHTML
// Estimate symmetrical eye regions and lip position on frontal anime busts.
function locate(im){
 let a=document.createElement('canvas'),W=a.width=360,H=a.height=Math.min(800,Math.round(W*im.height/im.width)),g=a.getContext('2d')
 g.drawImage(im,0,0,W,H);let pixels=g.getImageData(0,0,W,H).data
 function score(x,y,lip=false){
 let i=(y*W+x)*4,r=pixels[i],g=pixels[i+1],b=pixels[i+2]
 if(pixels[i+3]<180)return 0
 return lip?(r>g*1.6&&r>b*1.3&&g<119&&r>68?1:0):Math.max(0,1-(r+g+b)/430)}
 let ex=42,ey=H*.4,best=0
 for(let y=Math.floor(H*.19);y<H*.58;y++){
 let sum=0,weighted=0
 for(let x=19;x<=67;x++){let q=Math.min(score(180-x,y),score(180+x,y));sum+=q;weighted+=x*q}
 if(sum>best){best=sum;ey=y;ex=weighted/sum}}
 // Dark eyelashes extend outwards. Locate both irises by vertical ink density.
 let inner=ex,win=0
 for(let i=Math.round(ex*.57);i<ex*1.1;i++){
 let q=0
 for(let dx=-6;dx<=6;dx++)for(let j=0;j<ex*.39;j++)q+=Math.min(score(180+i+dx,ey+j),score(180-i-dx,ey+j))
 if(q>win){win=q;inner=i}}
 ex=inner*.875
 let my=ey+ex*1.48,span=0,peak=0
 for(let y=Math.round(ey+ex*.95);y<Math.min(H,ey+ex*2.3);y++){
 let q=0,max=0
 for(let x=-22;x<=22;x++){let z=score(x+180,y,true);q+=z;if(z)max=Math.max(max,Math.abs(x))}
 if(q>peak){peak=q;my=y;span=max}}
 let round=Math.round
 return {enabled:best>5&&peak>3,cx:500,cy:round((ey+ex*.18)/H*1000),gap:round(ex/W*1000),ew:round(ex*1.52/W*1000),eh:round(ex*1.21/H*1000),my:round(my/H*1000),mw:round(Math.max(span*2.5,ex*.92)/W*1000),mx:500}
}
function rigUI(){
 let r=s.rig;rigpanel.hidden=!r;rigpanel.replaceChildren();if(!r)return
 let toggle=document.createElement('button');toggle.textContent=r.enabled?'✓ 目・口を連動中':'目・口の連動を有効化';toggle.className=r.enabled?'on':'';toggle.onclick=()=>{r.enabled=!r.enabled;rigUI()}
 let note=document.createElement('p');note.textContent='正面のバストアップ向け。枠を目と唇に合わせてください。数値は画像の幅・高さを1000とした比率です。'
 rigpanel.append(toggle,note)
 for(let [k,title,min,max] of [['cx','目の中心線',100,900],['cy','目の高さ',60,900],['gap','目の間隔（片側）',20,300],['ew','目の幅',20,400],['eh','目の縦幅',10,250],['mx','口の左右',50,950],['my','口の高さ',50,950],['mw','口の幅',10,400]])rigpanel.append(range(r,k,title,min,max))
}
function features(im,r,bl,m){
 let W=s.width/1000,H=s.h/1000,guide=!rigpanel.hidden&&!adjust.hidden&&!s.obs
 function box(x,y,b,h){if(!guide)return;c.save();c.strokeStyle='#04c6bc';c.lineWidth=3*W;c.setLineDash([9*W,5*W]);c.strokeRect(x-b/2,y-h/2,b,h);c.restore()}
 for(let side of [-1,1]){
 let x=(r.cx+side*r.gap)*W,y=r.cy*H,b=r.ew*W,h=r.eh*H
 if(r.enabled&&bl>.025){
 c.save();c.translate(x,y)
 // Taper toward the outer lashes, leaving hair outside the lid.
 c.save();c.scale(side*b,h);c.beginPath();c.moveTo(-.46,.015)
 c.bezierCurveTo(-.44,-.44,.04,-.44,.29,-.49)
 c.lineTo(.34,-.30);c.lineTo(.47,-.35);c.lineTo(.42,-.24);c.lineTo(.55,-.25);c.lineTo(.49,-.15);c.lineTo(.62,-.11)
 c.lineTo(.49,.05);c.quadraticCurveTo(.41,.46,.03,.475)
 c.quadraticCurveTo(-.38,.49,-.46,.015);c.closePath();c.clip()
 let sx=x-side*.34*b
 c.drawImage(im,sx-b*.05,y+h*.42,b*.10,h*.04,-.51,-.5,1.25,1.1)
 c.restore()
 let f=Math.max(0,1-bl*1.2)
 if(f>.05)c.drawImage(im,x-b/2,y-h/2,b,h,-b/2,-h*.5*f,b,h*f)
 if(bl>.58){c.strokeStyle='#311a2a';c.lineCap='round';c.lineWidth=b*.045;c.beginPath();c.scale(side,1);c.moveTo(-b*.34,0);c.quadraticCurveTo(0,h*(s.face===1?-.28:.28),b*.40,-h*.028);c.lineTo(.59*b,-h*.095);c.stroke()}
 c.restore()}
 box(x,y,b,h)}
 let x=r.mx*W,y=r.my*H,b=r.mw*W,h=b*.44
 if(r.enabled&&m>.035){
 c.save();c.translate(x,y);c.scale(b,b)
 c.beginPath();c.ellipse(0,0,.6,.22,0,0,Math.PI*2);c.clip()
 c.drawImage(im,x-.6*b,y-.22*b,1.2*b,b*.055,-.6,-.22,1.2,.44);c.restore()
 c.save();c.translate(x,y);c.scale(b,b);let a=.405-.125*m
 c.beginPath();c.moveTo(-a,-.052);c.quadraticCurveTo(0,.07-.36*m,a,-.052);c.bezierCurveTo(.15,.068+.38*m,-.15,.068+.38*m,-a,-.052);c.closePath();c.fillStyle='#701c33';c.fill();c.strokeStyle='#51172a';c.lineWidth=.019;c.stroke();c.clip()
 c.fillStyle='#ec7181';c.beginPath();c.ellipse(0,.07+.28*m,.25,.15*m,0,0,Math.PI*2);c.fill()
 if(m>.28){c.fillStyle='#fff7ea';c.fillRect(-.27,-.3,.54,.315-.105*m)}c.restore()}
 box(x,y,b,h)}
