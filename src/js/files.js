function rail(){
parts.replaceChildren();if(!s.list.length){parts.textContent='デモはコードで描画しています。画像を読み込むとここで編集できます。';edit.replaceChildren();return}
s.list.forEach((p,i)=>{let d=document.createElement('div'),b=document.createElement('button'),ch=document.createElement('input');d.className='row';ch.type='checkbox';ch.checked=p.show;ch.onchange=()=>p.show=ch.checked;b.textContent=p.label||p.id;b.className=i===sel?'on':'';b.onclick=()=>{sel=i;rail()};d.append(ch,b);parts.prepend(d)})
let p=s.list[sel],k=document.createElement('select');for(let n of kinds)k.add(new Option(n,n));k.value=p.kind;k.onchange=()=>p.kind=k.value
if(s.mint){k=document.createElement('button');k.textContent='全層リセット';k.onclick=resetPieces}
edit.replaceChildren(document.createElement('hr'),k)
for(let a of [1,-1]){let b=document.createElement('button');b.textContent=a>0?'↑ 前へ':'↓ 奥へ';b.onclick=()=>{if(s.list[sel+a]){s.list.splice(sel,1);sel+=a;s.list.splice(sel,0,p);rail()}};edit.append(b)}
edit.append(range(p,'alpha','不透明度'),range(p,'dx','左右',-s.width,s.width),range(p,'dy','上下',-s.h,s.h))}
const fail=a=>{throw Error(a)},nameOf=a=>a.split('/').pop(),decode=async url=>{let im=new Image();im.src=url;await im.decode();return im}
function download(blob,name){let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);exp.close()}
function save(obs){let json=JSON.stringify({...s,...(touchTest?restoreTouch:null),obs}).replaceAll('<','\\u003c');download(new Blob([source.replace(/(<script id="data"[^>]*>)[^<]*/,(_,tag)=>tag+json)],{type:'text/html'}),obs?'Mimo-OBS.html':'Mimo-project.html')}
function shot(){
 if(s.mint&&s.sheetModel!==false&&paintedCast!==s.avatar){
  exp.close();say('描画の完了後にもう一度撮影してください。');return
 }
 cv.toBlob(b=>download(b,'Mimo.png'))
}
async function unpack(file){
let arr=await file.arrayBuffer(),dv=new DataView(arr),u=i=>dv.getUint32(i,true),h=i=>dv.getUint16(i,true),i=arr.byteLength-22,out=[],total=0
while(i>=0&&u(i)!==0x06054b50)i--
if(i<0)fail('ZIP を開けません')
let offset=u(i+16)
for(let n=0;n<h(i+10);n++){
let j=offset,local=u(j+42),a=local+30+h(local+26)+h(local+28),name=new TextDecoder().decode(arr.slice(j+46,j+46+h(j+28)))
offset+=46+h(j+28)+h(j+30)+h(j+32)
if(!/\.(json|png|webp|jpe?g)$/i.test(name)||name.includes('__MACOSX'))continue
if(h(j+10)!==0&&h(j+10)!==8)fail('ZIP を展開してフォルダで選択してください')
let stream=new Blob([arr.slice(a,a+u(j+20))]).stream()
if(h(j+10))stream=stream.pipeThrough(new DecompressionStream('deflate-raw'))
let chunks=[]
for await(let chunk of stream){total+=chunk.length;if(total>180e6)fail('展開サイズが180MBを超えます');chunks.push(chunk)}
out.push(new File(chunks,name,{type:/png$/i.test(name)?'image/png':/webp$/i.test(name)?'image/webp':/json$/i.test(name)?'application/json':'image/jpeg'}))}
return out}
function role(id){
return /eye.*(closed|smile)/.test(id)?'閉じ目':/iris|highlight|pupil/.test(id)?'瞳':/brow|face|nose|head|ear|bang|front_hair/.test(id)?'頭':/eye|lash/.test(id)?'目':/mouth.*(open|tongue|teeth|cavity|_a$)/.test(id)?'開口':/mouth/.test(id)?'口':/hair|tail|ribbon|ahoge|sidelock/.test(id)?'髪':'体'}
async function loadModel(fs){
help.close();say('読み込み中…')
try{
if(fs.length===1&&/\.zip$/i.test(fs[0].name))fs=await unpack(fs[0])
let file=fs.find(f=>/^(rig\.model|manifest|rig|rig_manifest)\.json$/i.test(nameOf(f.name))),d=file?JSON.parse(await file.text()):{},imgs=fs.filter(f=>/\.(png|webp|jpe?g)$/i.test(f.name)).sort((a,b)=>a.name.localeCompare(b.name,'ja',{numeric:true}))
let raw=file?d.parts||d.layers:imgs.map(f=>({file:f.name,id:nameOf(f.name).replace(/\.[^.]+$/,'')}))
if(!Array.isArray(raw)||!raw.length||raw.length>150)fail('画像またはモデル定義を確認してください（最大150枚）')
let W=d.canvas?.width||d.width||d.canvasWidth||d.canvasW,H=d.canvas?.height||d.height||d.canvasHeight||d.canvasH,map=new Map(),list=[],pixels=0
for(let [i,p] of raw.entries()){
let id=String(p.id||p.name||i),ref=p.file||p.src||p.imageUrl||p.path||id+'.png',f=imgs.find(g=>nameOf(g.name)===nameOf(ref))||imgs.find(g=>nameOf(g.name)===id+'.png')
if(!f)fail('画像がありません　'+nameOf(ref))
let url=await new Promise((ok,no)=>{let r=new FileReader;r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(f.slice(0,f.size,/png$/i.test(f.name)?'image/png':/webp$/i.test(f.name)?'image/webp':'image/jpeg'))}),im=await decode(url);map.set(url,im)
let width=im.width,height=im.height;pixels+=width*height;if(pixels>120e6)fail('画像の合計が1億2000万画素を超えます')
W=W||width;H=H||height
let full=W===width&&H===height
if(!file&&!full)fail('複数画像は同じキャンバスサイズに揃えてください')
let b=p.bounds||{},norm=b.w<=1&&b.h<=1,x=p.x??p.bbox?.[0]*W,y=p.y??p.bbox?.[1]*H
if(!Number.isFinite(x))x=(b.x||0)*(norm?W:1)
if(!Number.isFinite(y))y=(b.y||0)*(norm?H:1)
let key=String(p.role||id).toLowerCase(),kind=raw.length===1?'頭':role(key)
if(full&&d.mimo!=='mint3'){x=y=0
if(['目','瞳','口','開口','髪'].includes(kind)){
let tmp=document.createElement('canvas');tmp.width=W;tmp.height=H;let g=tmp.getContext('2d');g.drawImage(im,0,0);let data=g.getImageData(0,0,W,H).data,L=W,T=H,R=-1,B=-1
for(let n=3;n<data.length;n+=4)if(data[n]){let a=(n>>2)%W,b=Math.floor((n>>2)/W);L=Math.min(L,a);R=Math.max(R,a);T=Math.min(T,b);B=Math.max(B,b)}
if(R>=0){x=L;y=T;width=R-L+1;height=B-T+1;let cut=g.getImageData(x,y,width,height);tmp.width=width;tmp.height=height;g.putImageData(cut,0,0);map.delete(url);url=tmp.toDataURL();map.set(url,await decode(url))}
}}
list.push({id,label:p.label,url,x,y,width,height,kind,show:! /starry|mouth_(pout|surprised|smile|i$|o$)|eye.*smile/.test(key)&&(p.visible!==false||['閉じ目','開口'].includes(kind)),alpha:Math.round((p.opacity??1)*100),dx:0,dy:0,z:p.z??p.zIndex??i})
}
if(!(W>0&&H>0&&W<=20000&&H<=20000))fail('キャンバスサイズを確認してください')
let rig=!file&&list.length===1?locate(map.get(list[0].url)):null;stopReview();neutralSheet=false;images=map;sel=0;split=0;s={...s,avatar:'mint',bust:false,sheetModel:false,mint:d.mimo==='mint3',playDemo:d.mimo==='mint3',rig,...base,face:0,list:list.sort((a,b)=>a.z-b.z),width:W,h:H,pivot:d.neckPivot?.[1]??d.anchors?.neck?.[1]??.38,name:String(d.modelName||nameOf(file?.name||imgs[0].name))};paused=false;play.textContent='Ⅱ';portrait=s.mint?preparePortrait():null;fit();tab(false);say(list.length+' 枚を読み込みました')
}catch(e){say(e.message||'読み込めませんでした')}}
for(let el of [files,folder])el.onchange=()=>{if(el.files.length)loadModel([...el.files]);el.value=''}
ondragover=e=>e.preventDefault();ondrop=e=>{e.preventDefault();loadModel([...e.dataTransfer.files])}
