"""Build Nagi's Mimo atlas from the downloaded Gemini frontal master.
Usage: python tools/split_nagi.py original.jpg --expressions expressions.jpg (Pillow, NumPy).
Artist-reviewed mask/rig coordinates are in 585×780 stage units.
"""
import argparse
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets' / 'nagi'
S = 2
W, H = 585, 780
HEAD = [(230,58),(360,58),(360,185),(328,191),(306,183),(293,186),(277,183),(253,191),(226,188)]
FACE = [(258,137),(266,127),(274,121),(270,132),(281,126),(289,115),(285,128),(298,120),(306,102),(308,113),(316,124),(326,133),(334,133),(337,139),(337,148),(331,154),(325,159),(320,166),(308,174),(293,184),(279,179),(268,172),(261,161),(253,156),(252,146)]
FRINGE = [(255,136),(253,107),(265,89),(286,74),(313,83),(328,103),(333,128),(326,133),(315,124),(308,112),(306,102),(300,119),(291,127),(284,130),(288,117),(275,129),(270,133),(275,121),(266,128),(258,139)]
PARTS = [
 ('pants', 'パンツ', [(263,330),(324,330),(341,345),(347,357),(354,375),(362,421),(361,709),(223,709),(223,418),(233,375),(243,356)]),
 ('shoeL','靴・画面左',[(231,692),(294,692),(290,760),(226,760)]),
 ('shoeR','靴・画面右',[(294,692),(351,692),(360,760),(290,760)]),
 ('torso','ジャケットとインナー',[(238,194),(264,181),(319,181),(351,196),(350,232),(349,286),(359,343),(354,363),(224,361),(231,347),(228,329),(232,305),(233,271),(233,226)]),
 ('neck','首',[(277,173),(308,173),(307,184),(309,192),(315,200),(315,209),(306,216),(289,218),(275,216),(268,209),(269,200),(277,192)]),
 ('armL','上腕・画面左',[(205,196),(260,195),(249,219),(235,250),(231,276),(226,309),(207,324),(174,317),(170,303)]),
 ('armR','上腕・画面右',[(325,195),(377,195),(415,310),(409,320),(371,323),(356,308),(351,275),(349,249),(335,220)]),
 ('foreL','前腕・画面左',[(189,294),(217,298),(230,318),(228,345),(222,371),(210,397),(194,408),(179,407),(164,400),(159,389),(157,356)]),
 ('foreR','前腕・画面右',[(398,294),(365,301),(354,322),(359,350),(364,371),(375,396),(389,409),(404,407),(420,399),(425,386),(430,358)]),
 ('handL','手・画面左',[(171,393),(193,402),(199,451),(141,458),(143,409)]),
 ('handR','手・画面右',[(394,400),(413,392),(437,404),(438,456),(379,456)]),
]

def mask(poly):
    im = Image.new('L', (W*S,H*S))
    ImageDraw.Draw(im).polygon([(round(x*S),round(y*S)) for x,y in poly], fill=255)
    return np.asarray(im)
def area(x,y,w,h):
    return (x,y,x+w,y+h)
def crop_layer(src, m):
    a = src.copy()
    a[:,:,3] = np.minimum(a[:,:,3], m)
    layer = Image.fromarray(a)
    b = layer.getbbox(alpha_only=True)
    if not b: raise ValueError('empty mask')
    return layer.crop(b), [n/S for n in b[:2]]
def polybox(x,y,w,h):
    return [(x,y),(x+w,y),(x+w,y+h),(x,y+h)]
def stage_alpha(im):
    a = np.array(im.convert('RGB').resize((W*S,H*S),Image.Resampling.LANCZOS),dtype=np.int16)
    green = a[:,:,1]-np.maximum(a[:,:,0],a[:,:,2])
    alpha=np.clip(255*(85-green.astype(float))/68,0,255).astype(np.uint8)
    a[:,:,1]=np.minimum(a[:,:,1], np.maximum(a[:,:,0],a[:,:,2])+np.maximum(0,25-green//5))
    return np.dstack((np.clip(a,0,255).astype('uint8'),alpha))
def main():
    ap=argparse.ArgumentParser(); ap.add_argument('master',type=Path); ap.add_argument('--expressions',type=Path,required=True)
    args=ap.parse_args()
    source=stage_alpha(Image.open(args.master)); parts=[]
    def add(key,label,alpha,src=source):
        im, xy = crop_layer(src, alpha)
        parts.append(dict(id=key,label=label,x=xy[0],y=xy[1],w=im.width,h=im.height,im=im))
    for key,label,p in PARTS: add(key,label,mask(p))
    head, face, fringe = mask(HEAD), mask(FACE), mask(FRINGE)
    add('backHair','後ろ髪',np.minimum(head,255-np.maximum(face,fringe)))
    # Keep eyes and mouth removable rather than painting them twice.
    detail=[('eyeL','目・画面左',(260,133,25,16)),('eyeR','目・画面右',(298,132,28,17)),
            ('mouth','口',(278,159,29,14))]
    clean=source.copy()
    for _,_,(x,y,w,h) in detail:
        left,top,right,bottom=[round(q*S) for q in area(x,y,w,h)]
        # Use nearby skin shade, not a hole through the head. The original
        # feature PNG is laid back over this area at rest.
        tone=np.median(source[bottom:bottom+5,left+4:right-4,:3].reshape(-1,3),axis=0)
        clean[top:bottom,left:right,:3]=tone
    add('face','顔',np.minimum(head,face),clean)
    add('fringe','前髪とピン',np.minimum(head,fringe))
    for key,label,rect in detail: add(key,label,np.minimum(face,mask(polybox(*rect))))
    # Source rectangles here use a 495×660 view of the original expression sheet.
    # Register individual eye/mouth patches; do not swap in a second full face.
    expr=Image.open(args.expressions).convert('RGB').resize((990,1320),Image.Resampling.LANCZOS)
    for key,label,rect,target in (
        ('blinkL','閉じ目・画面左',(321,126,360,151),(259,132,28,17)),
        ('blinkR','閉じ目・画面右',(384,126,424,151),(297,131,30,17)),
        ('mouthOpen','口・開く',(101,495,148,519),(277,158,31,16)),
        ('mouthSmile','口・笑顔',(348,490,395,518),(276,158,33,17)),
    ):
        x,y,w,h=target
        patch=expr.crop(tuple(q*2 for q in rect)).resize((w*S,h*S),Image.Resampling.LANCZOS).convert('RGBA')
        alpha=Image.new('L',patch.size)
        ImageDraw.Draw(alpha).rounded_rectangle((2,2,w*S-3,h*S-3),radius=8,fill=255)
        patch.putalpha(alpha.filter(ImageFilter.GaussianBlur(1.6)))
        parts.append(dict(id=key,label=label,x=x,y=y,w=patch.width,h=patch.height,im=patch))
    # Store tightly cropped layers with one sampling gutter for Canvas/WebGL.
    # The manifest retains native artwork registration, not atlas positions.
    maxw=780; x=y=2; row=0
    for p in parts:
        if x+p['w']+2>maxw: x=2; y+=row+4; row=0
        p['sx'],p['sy']=x,y
        x+=p['w']+4; row=max(row,p['h'])
    atlas=Image.new('RGBA',(maxw,y+row+2))
    for p in parts:
        im=p.pop('im')
        atlas.paste(im,(p['sx'],p['sy']))
    OUT.mkdir(parents=True,exist_ok=True)
    atlas.save(OUT/'atlas.webp',lossless=True,method=6)
    (OUT/'rig.json').write_text(json.dumps({'width':W,'height':H,'scale':S,'parts':parts},ensure_ascii=False,indent=2)+'\n')
    print(len(parts),'layers, atlas',atlas.size)
if __name__=='__main__': main()
