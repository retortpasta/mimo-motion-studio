"""Verify the actual downloaded Aoi OBS page. Run after build.py."""

import argparse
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
        page = browser.new_page(viewport={"width": 1280, "height": 900})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.add_init_script("""window.deviceCalls = 0;
            navigator.mediaDevices.getUserMedia = async () => {
              deviceCalls++; throw Error("Device not allowed");
            }""")
        page.goto(html.as_uri())
        page.locator("#aoiPalette button").last.click()
        page.select_option("#bg", index=2)  # Green in editor, transparent in OBS.
        page.locator("header .primary").click()
        with page.expect_download() as download:
            page.locator('#exp button[onclick="save(true)"]').click()
        output = Path(tmp) / "obs.html"
        download.value.save_as(output)
        page.goto(output.as_uri())
        page.wait_for_function("!!artHD && !!originalKit && !!detail")
        page.evaluate("""() => {
          if (!s.obs || s.outfit !== 3 || !blue() || deviceCalls)
            throw Error('Failed to restore Aoi in OBS without devices');
          for (const node of [cv, ...document.querySelectorAll('html,body,main,section,article')]) {
            const css = getComputedStyle(node);
            if (css.backgroundColor !== 'rgba(0, 0, 0, 0)' || css.backgroundImage !== 'none')
              throw Error('Opaque OBS background on ' + node.tagName);
          }
          if (document.querySelector('header').getClientRects().length)
            throw Error('Editor visible in OBS');
        }""")
        if errors:
            raise RuntimeError(errors)
        browser.close()
        print("OK: OBS export restores Aoi wardrobe and transparency without devices")


if __name__ == "__main__":
    main()
