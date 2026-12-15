"""Test real outfit clicks, both renderers, a transparent PNG and a reopened project."""

import argparse
import base64
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--chromium", help="Path to a Chromium executable")
    args = parser.parse_args()
    html = Path(__file__).resolve().parents[1] / "index.html"
    with sync_playwright() as pw, TemporaryDirectory() as tmp:
        browser = pw.chromium.launch(executable_path=args.chromium,
                                     args=["--enable-unsafe-swiftshader"])
        page = browser.new_page(viewport={"width": 390, "height": 844})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.add_init_script("window.requestAnimationFrame = fn => (window.tick = fn)")
        page.goto(html.as_uri())
        page.wait_for_function("typeof tick === 'function'", polling=100)
        page.evaluate("tick(0)")
        buttons = page.locator("#aoiPalette button")
        buttons.first.wait_for(state="visible")
        assert buttons.all_text_contents() == ["青", "翡翠", "すみれ", "えんじ"]
        # Compare the same hand-wave pose before and after each button press.
        # The center crop covers Aoi's face, excluding the raised sleeve.
        for i in [0, 1, 2, 3, 0]:
            buttons.nth(i).click()
            assert page.locator('#aoiPalette [aria-pressed=true]').all_text_contents() == [
                buttons.nth(i).text_content()]
            print(i, page.evaluate("""i => {
              const canvas = document.createElement('canvas');
              canvas.width=432; canvas.height=540;
              const g=canvas.getContext('2d',{willReadFrequently:true});
              const gpu=detail;
              if(!gpu)throw Error('WebGL required');
              const stats=[];
              try {
                for(const [key,backend] of [['gl',gpu],['canvas',null]]){
                  detail=backend;
                  AoiHello.paint(canvas,65,'portrait');
                  const data=g.getImageData(0,0,432,540).data;
                  const face=g.getImageData(210,80,100,70).data;
                  if(!window[key+'Original']){
                    window[key+'Original']={data,face,seen:new Set()};
                  }
                  const orig=window[key+'Original'];
                  if(!face.every((v,k)=>v===orig.face[k]) ||
                     face.filter((v,k)=>k%4===3 && v>127).length < 4000)
                      throw Error('Missing or recolored face: '+key);
                  let changed=0,delta=0,shape=0;
                  for(let k=0;k<data.length;k+=4){
                    delta=Math.max(delta,Math.abs(orig.data[k+3]-data[k+3]));
                    if((orig.data[k+3]>127)!==(data[k+3]>127))shape++;
                    if(data[k]!==orig.data[k]||data[k+1]!==orig.data[k+1]||
                       data[k+2]!==orig.data[k+2])changed++;
                  }
                  // Canvas samples an Image and a regraded canvas slightly differently.
                  // Bound the changed silhouette to less than 0.05% of the frame.
                  if(shape>100 || (!i && delta!==0))throw Error("Changed outline: "+key);
                  if(i ? changed<5000 : changed!==0)throw Error('Unexpected dye: '+key);
                  orig.seen.add(canvas.toDataURL());
                  if(i && orig.seen.size!==i+1)
                     throw Error('Dye collision: '+key);
                  stats.push({changed,delta,shape});
                }
              } finally {detail=gpu}
              return stats;
            }""", i))
        buttons.last.click()
        page.locator("#mintPick").click()
        assert page.locator("#aoiPalette").is_hidden()
        page.locator("#aoiPick").click()
        with page.expect_download() as saved:
            page.locator('header button[onclick="save(false)"]').click()
        project = Path(tmp) / "saved.html"
        saved.value.save_as(project)
        page.goto(project.as_uri())
        buttons.last.wait_for(state="visible")
        assert buttons.last.get_attribute("aria-pressed") == "true"
        page.locator("#helloBtn").click()
        page.locator("#ahSeek").evaluate("e=>{e.value='65';e.dispatchEvent(new Event('input'))}")
        with page.expect_download() as image:
            page.locator("#ahPng").click()
        assert image.value.suggested_filename == "Mimo-Aoi-065.png"
        content = base64.b64encode(image.value.path().read_bytes()).decode("ascii")
        page.evaluate("""async png => {
          const im=await decode('data:image/png;base64,'+png);
          if(im.width!==1440||im.height!==1800)throw Error('Wrong PNG dimensions');
          const cv=document.createElement('canvas');cv.width=1440;cv.height=1800;
          const g=cv.getContext('2d',{willReadFrequently:true});
          g.drawImage(im,0,0);
          const read=()=>g.getImageData(0,0,1440,1800).data;
          const pixels=read();
          if(pixels[3]!==0)throw Error('Opaque background');
          AoiHello.paint(cv,65,'portrait');
          const expected=read();
          setOutfit(0);
          AoiHello.paint(cv,65,'portrait');
          const original=read();
          let dyed=0;
          for(let k=0;k<pixels.length;k+=4){
            if(expected[k+3]!==255)continue;
            if(pixels[k]!==expected[k])throw Error('Export mismatch');
            if(original[k]!==expected[k])dyed++;
          }
          if(dyed<50000)throw Error('Lost dye in project or PNG');
        }""", content)
        assert not errors, errors
        print("OK: all outfits, reversion, face, cast, project and PNG")
        browser.close()


if __name__ == "__main__":
    main()
