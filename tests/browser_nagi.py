"""Validate the bundled Nagi entry point in offline Chromium."""
from pathlib import Path
import argparse
import struct
from playwright.sync_api import sync_playwright

ap=argparse.ArgumentParser()
ap.add_argument('--chromium')
args=ap.parse_args()
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=args.chromium,args=['--enable-unsafe-swiftshader'])
    for width in (320,1280):
        ctx=browser.new_context(viewport={'width':width,'height':840},offline=True)
        page=ctx.new_page()
        errors=[]; http=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('request',lambda r:http.append(r.url) if r.url.startswith(('https:', 'http:')) else None)
        page.goto((root/'index.html').as_uri())
        page.locator('#nagiOpen').click()
        page.wait_for_function("nagiCanvas.getContext('2d').getImageData(292,270,1,1).data[3] > 0")
        canvas=page.locator('#nagiCanvas')
        data=lambda: canvas.evaluate('(e)=>e.toDataURL()')
        base=data()
        # A partial blink reveals the open eye below the moving lash.
        # Freeze the demo clock to cover closing and reopening in both blinks.
        page.evaluate("""() => {
            const raf=window.requestAnimationFrame, g=nagiCanvas.getContext('2d');
            const draw=g.drawImage, parts=JSON.parse(nagiData.textContent).parts;
            let tick, visible;
            window.requestAnimationFrame=fn=>{tick=fn;return -1};
            g.drawImage=function(im,x,y,...args){
                visible.add(parts.find(p=>p.sx===x&&p.sy===y)?.id);
                return draw.call(this,im,x,y,...args)
            };
            try{
                nagiPlay.click();
                for(const [time,eye,lid] of [[0,true,false],[820,true,true],[880,false,true],
                     [980,true,true],[1080,true,false],[4420,true,true],[4490,false,true],
                     [4550,true,true],[4690,true,false]]){
                    visible=new Set();tick(time);
                    for(const s of ['L','R']){
                        if(visible.has('eye'+s)!==eye||visible.has('blink'+s)!==lid)
                            throw Error('Nagi eyelids at '+time)
                    }
                }
            }finally{window.requestAnimationFrame=raf;g.drawImage=draw;nagiReset.click()}
        }""")
        for angle in (-15,15):
            page.locator('#nagiYaw').evaluate('(e,value)=>{e.value=value;e.dispatchEvent(new Event("input"))}',angle)
            assert page.locator('#nagiAngle').text_content()==f'{angle}°'
            assert data()!=base
        page.locator('#nagiReset').click()
        assert data()==base
        for label in ('まばたき','開口','微笑み'):
            page.get_by_role('button', name=label, exact=True).click()
            assert data()!=base
            page.locator('#nagiReset').click()
            assert data()==base
        page.locator('#nagiWave').evaluate('(e)=>{e.value=100;e.dispatchEvent(new Event("input"))}')
        assert data()!=base
        page.locator('#nagiSplit').check()
        assert data()!=base
        page.get_by_text('レイヤーを個別に表示・保存',exact=True).click()
        assert page.locator('#nagiParts li').count()==21
        page.get_by_text('後ろ髪',exact=True).click()
        assert not page.get_by_role('checkbox',name='後ろ髪',exact=True).is_checked()
        assert page.locator('#nagiDialog').evaluate('(e)=>e.scrollWidth<=e.clientWidth+1')
        page.locator('#nagiReset').click()
        with page.expect_download() as png:
            page.locator('#nagiExport').click()
        raw=png.value.path().read_bytes()
        assert raw[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>II',raw[16:24])==(585,780)
        with page.expect_download() as layer:
            page.get_by_role('button',name='後ろ髪をPNG保存').click()
        assert layer.value.suggested_filename=='nagi-backHair.png'
        page.locator('#nagiClose').click()
        assert not page.locator('#nagiDialog').is_visible()
        assert not errors and not http,(errors,http)
        ctx.close()
    browser.close()
print('OK: Nagi at 320/1280 px, 21 parts, motion, export, and no network')
