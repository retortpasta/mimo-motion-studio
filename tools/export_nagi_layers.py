"""Export the 21 native RGBA parts as PNGs and include their registration."""
import argparse
import io
import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser(description=__doc__)
p.add_argument('output', type=Path)
a=p.parse_args()
atlas=Image.open(ROOT/'assets/nagi/atlas.webp')
rig=json.loads((ROOT/'assets/nagi/rig.json').read_text())
with ZipFile(a.output,'w',compression=ZIP_DEFLATED) as z:
    pmeta=[]
    for part in rig['parts']:
        x,y=part['sx'],part['sy']
        buf=io.BytesIO()
        image=atlas.crop((x,y,x+part['w'],y+part['h']))
        if not image.getbbox(alpha_only=True): raise ValueError(part['id'])
        path='layers/'+part['id']+'.png'
        image.save(buf,format='PNG',optimize=True)
        z.writestr(path,buf.getvalue())
        pmeta.append({**{k:v for k,v in part.items() if k not in ('sx','sy')},'file':path})
    z.writestr('layer-positions.json',json.dumps({**rig,'parts':pmeta},indent=2,ensure_ascii=False)+'\n')
    z.writestr('SOURCE.txt','Nagi / Mimo Motion Studio 6.25\nArtwork: Generated in Google Gemini. Additional masks and rig: Mimo project.\n各PNGは透過・パーツの実寸で切り抜いています。配置は layer-positions.json のx/y（585×780座標）を使います。PNGの画素寸法は座標の2倍です。\n')
with ZipFile(a.output) as z:
    if z.testzip() is not None: raise ValueError('ZIP corruption')
print(f'{len(rig["parts"])} parts, {a.output.stat().st_size} bytes')
