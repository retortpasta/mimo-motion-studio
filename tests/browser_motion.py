"""Optional visual regression checks. Build index.html and install Playwright first."""

import argparse
from pathlib import Path

from playwright.sync_api import sync_playwright


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--chromium", help="Path to a Chromium executable")
    args = parser.parse_args()
    html = Path(__file__).resolve().parents[1] / "index.html"
    if not html.is_file():
        parser.error("Run python3 build.py first.")
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=args.chromium, args=["--enable-unsafe-swiftshader"]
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

          // Sample the central face mesh, including the nose and upper lip.
          // A negative oriented area indicates an inverted triangle.
          let minimum = Infinity;
          for(let i=0; i<count; i++){
            const b=AoiHello.pose(i).body;
            const warp=AoiPlanes.project(b.rig,b.lip,b.blink,false).face;
            for(let x=484; x<770; x+=12)for(let y=820; y<1140; y+=12){
              const q=warp(x,y), h=warp(x+12,y), v=warp(x,y+12);
              const area=((h.x-q.x)*(v.y-q.y)-(h.y-q.y)*(v.x-q.x))/144;
              if(!(area>0)) throw Error('Face inversion at '+[i,x,y]);
              minimum=Math.min(area,minimum);
            }
          }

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
          return {frames:count,loopDeltaDegrees:delta,minArea:minimum,shoeEdges:baseline};
        }""")
        if errors:
            raise RuntimeError(errors)
        print(result)
        browser.close()


if __name__ == "__main__":
    main()
