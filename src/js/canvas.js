const ink='#302940',cream='#fff6df',dark='#39344c',peach='#ff9f81',mint='#7ee2cc'
function fill(p,a,b=ink,n=5){c.fillStyle=a;c.fill(p);if(b){c.strokeStyle=b;c.lineWidth=n;c.stroke(p)}}
function oval(x,y,r,h,a,b,n){let p=new Path2D();p.ellipse(x,y,r,h,0,0,7);fill(p,a,b,n)}
function path(d,...a){fill(new Path2D(d),...a)}
function both(fn){for(let j of [-1,1]){c.save();c.scale(j,1);fn(j);c.restore()}}
function demo(bl,m,angle){
c.lineJoin='round';c.lineCap='round'
path('M-128 208 Q-116 85 -68 70 H68 Q116 85 128 208Z','#7560db')
both(()=>{path('M69 128 Q93 130 98 208 H64Z','#5743ac',null);oval(61,146,7,7,ink);path('M61 146L55 181','white',cream,6)})
path('M-118 78 Q-135 126 0 141 Q135 126 118 78Z','#ab96ff')
path('M0 151L6 164L20 169L6 175L0 190L-6 175L-20 169L-6 164Z',mint)
c.save();c.translate(u*11,88+v*8);c.rotate(angle);c.translate(0,-88)
both(()=>{c.save();c.translate(96,-81);c.rotate(w*.12);path('M-82 13 Q-38 -78 11 -99 Q34 -110 39 -78 Q48 -30 39 55Z',dark);path('M-42 2 Q-13 -56 13 -68 Q29 -41 23 6Z',peach,null);c.restore()})
path('M0 -135 C-104 -135 -143 -83 -149 -5 Q-169 113 0 114 Q169 113 149 -5 C143 -83 104 -135 0 -135Z',dark)
both(()=>{oval(132,7,35,55,'#5945af');oval(150,8,22,42,mint);oval(153,7,8,25,'#42b7aa',null)})
path('M0 -78 C-29 -75 -16 -39 -79 -40 C-155 -44 -169 103 0 106 C169 103 155 -44 79 -40 C16 -39 29 -75 0 -78Z',cream,null)
both(j=>{c.save();c.translate(62+u*7,7+v*5);oval(24,33,23,10,'#ffb8a5',null)
if(bl>.86){path(s.face===1?'M-18 2Q0 -17 18 2':'M-18 0Q0 10 18 0',cream,ink,7)}
else{c.scale(1,(1-bl)*(s.face===2?1.25:1));oval(0,0,19,25,ink,null);oval(0,10,14,11,'#be7241',null);oval(j*u*6,v*5,12,18,ink,null);oval(-7*j,-10,6,7,'white',null);oval(6*j,9,3,3,'white',null)}c.restore()
path('M102 22L128 17M103 34L123 39',cream,ink,3)})
c.translate(9*u,6*v);oval(0,25,8,5,ink,null)
if(m>.08){oval(0,43+m*10,13,5+m*14,'#752f4a');oval(0,47+m*14,8,3+m*6,peach,null)}
path('M-24 35 Q-14 49 0 34 Q14 49 24 35',cream,ink,4)
c.translate(-9*u,-6*v);c.rotate(.055*w);path('M-44 -131 Q-33 -155 11 -145 L0 -163 Q46 -157 55 -113 Q32 -75 -11 -83 Q2 -92 1 -105 Q-16 -86 -53 -96 Q-27 -111 -44 -131',dark)
path('M79 -99L86 -81L104 -74L86 -67L79 -48L72 -67L54 -74L72 -81Z','#ffe890',null)
c.restore()}
function paint(bl,m,a){
let H=s.h,W=s.width,closed=bl>.75,hasClose=s.list.some(p=>p.kind==='閉じ目'&&p.show)
for(let p of s.list){
let k=p.kind;if(!p.show||k==='閉じ目'&&!closed||closed&&hasClose&&['目','瞳'].includes(k)||k==='開口'&&m<.17||k==='口'&&m>=.17&&s.list.some(q=>q.kind==='開口'&&q.show))continue
let img=images.get(p.url),x=p.x+p.dx,y=p.y+p.dy,b=p.width,h=p.height
c.save();c.globalAlpha=p.alpha/100
if(k!=='体'){let px=W*.5,py=H*s.pivot;c.translate(px+u*W*.015,py+v*H*.008);c.rotate(a);c.translate(-px,-py)}
if(k==='髪'){c.translate(x+b/2,y);c.rotate(w*.026);c.translate(-x-b/2,-y)}
if(k==='瞳'){x+=u*W*.006;y+=v*H*.003}
if(['目','瞳'].includes(k)&&!hasClose){y+=h*.48*bl;h*=1-.96*bl}
if(k==='開口'||k==='口'){let f=k==='開口'?.55+.55*m:1+m*.55;y+=h*(1-f)/2;h*=f}
c.drawImage(img,x,y,b,h);if(s.rig){c.translate(x,y);features(img,s.rig,bl,m)}c.restore()}}
const levels=[{body:22,shoulder:31,breath:36,wind:22},{body:62,shoulder:65,breath:53,wind:52},{body:91,shoulder:96,breath:77,wind:78}]
Object.assign(base,levels[1]);s={...base,...s}
