"""Optional visual regression checks. Build index.html and install Playwright first."""

import argparse
from pathlib import Path

from playwright.sync_api import sync_playwright
from keyboard import check_keyboard


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--chromium", help="Path to a Chromium executable")
    args = parser.parse_args()
    html = Path(__file__).resolve().parents[1] / "index.html"
    if not html.is_file():
        parser.error("Run python3 build.py first.")
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=args.chromium, args=["--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required"]
        )
        page = browser.new_page(viewport={"width": 390, "height": 844})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        # Freeze the live clock while the test drives poses by frame number.
        page.add_init_script("window.requestAnimationFrame = fn => (window.tick = fn)")
        page.goto(html.as_uri())
        page.wait_for_function("typeof tick === 'function'", polling=100)
        result = page.evaluate("""() => {
          tick(0);
          if(!blue() || !detail) throw Error('Aoi and WebGL are required');
          const count = AoiHello.count;
          const first = AoiHello.pose(0).body.rig;
          const last = AoiHello.pose(count - 1, true).body.rig;
          const delta = Math.abs(first.yaw-last.yaw) * 15;
          if(delta > .1 || Math.abs(first.eye-last.eye) > .01)
            throw Error('Loop discontinuity');
          if(Math.abs(AoiHello.pose(count-1).body.rig.yaw) > .01)
            throw Error('Single playback should end facing forward');

          // Compare the shoe silhouettes at the actual greeting resolution.
          const ctx=ahCanvas.getContext('2d',{willReadFrequently:true});
          let baseline;
          for(let i=0; i<count; i+=5){
            AoiHello.paint(ahCanvas,i,'full',false,true,true);
            const pixels=ctx.getImageData(0,830,720,70).data;
            const edges=[];
            for(let x=0;x<720;x++)for(let y=0;y<70;y++){
              if(pixels[(720*y+x)*4+3]>127){edges.push(x);break}
            }
            if(!edges.length) throw Error('Shoes missing');
            const limits=[edges[0],edges.at(-1)];
            if(!baseline)baseline=limits;
            if(limits.some((n,j)=>Math.abs(n-baseline[j])>1))
              throw Error('Sliding foot at '+i);
          }
          playReview();
          seekReview(65);
          const old=cv.toDataURL();
          seekReview(135);
          const g=cv.getContext('2d');
          const row=g.getImageData(0,0,cv.width,3).data;
          if(row.some((a,i)=>i%4===3&&a>127)) throw Error('Insufficient headroom');
          seekReview(65);
          if(old!==cv.toDataURL()) throw Error('Seeking changed frame 65');
          if(detail.gl.getError()) throw Error('WebGL error');
          return {frames:count,loopDeltaDegrees:delta,shoeEdges:baseline};
        }""")
        for name in ("head", "crown", "arms", "fallback", "palette", "interactions"):
            test = Path(__file__).with_name(name + ".js").read_text(encoding="utf-8")
            result[name] = page.evaluate(test)
        for height in (620, 844):
            page.set_viewport_size({"width": 390, "height": height})
            page.evaluate("""() => {
              tick(240);
              if (cv.height!==Math.round(cv.clientHeight*screenScale()) ||
                  cv.width!==Math.round(cv.clientWidth*screenScale()))
                throw Error('Canvas stretched on a height-only resize');
            }""")
        for name in ("playback", "devices"):
            test = Path(__file__).with_name(name + ".js").read_text(encoding="utf-8")
            result[name] = page.evaluate(test)
        if result["playback"] or result["devices"] != 8:
            raise RuntimeError(result)
        cast = Path(__file__).with_name("cast.js").read_text(encoding="utf-8")
        result["castHeights"] = page.evaluate(cast)
        if errors:
            raise RuntimeError(errors)
        check_keyboard(browser, html)
        print(result)
        # A separate page is required because the portrait captures its own
        # WebGL context at startup, independently of the body renderer.
        fallback = browser.new_page(viewport={"width": 320, "height": 640})
        fallback.add_init_script("""const get = HTMLCanvasElement.prototype.getContext;
            HTMLCanvasElement.prototype.getContext = function(type, ...args) {
                return type.startsWith('webgl') ? null : get.call(this, type, ...args);
            };
            window.requestAnimationFrame = fn => window.tick = fn;
        """)
        fallback.goto(html.as_uri())
        fallback.wait_for_function("typeof tick === 'function'", polling=100)
        height = fallback.evaluate("""async () => {
            tick(0); kohakuPick.click(); await openFit();
            return poseSpan.span;
        }""")
        if abs(height - result["castHeights"]["kohaku"]) > 3:
            raise RuntimeError(f"Canvas clipped Kohaku's hair ({height})")
        browser.close()


if __name__ == "__main__":
    main()
