"""Keyboard checks against the built page at a narrow mobile viewport."""


def check_keyboard(browser, html):
    page = browser.new_page(viewport={"width": 320, "height": 640})
    try:
        page.goto(html.as_uri())
        page.wait_for_function("typeof artHD !== 'undefined' && !!artHD && !helloBtn.hidden")
        summary = page.locator("#cameraSettings summary")
        summary.focus()
        label = page.locator("#play").get_attribute("aria-label")
        page.keyboard.press("Space")
        assert page.locator("#cameraSettings").evaluate("(el) => el.open")
        page.keyboard.press("Space")
        assert not page.locator("#cameraSettings").evaluate("(el) => el.open")
        assert page.locator("#play").get_attribute("aria-label") == label
        page.locator("#helloBtn").focus()
        page.keyboard.press("Enter")
        page.locator("#ahSeek").focus()
        page.keyboard.press("End")
        page.keyboard.press("ArrowLeft")
        page.locator("#ahNext").focus()
        page.keyboard.press("Enter")
        assert page.locator("#ahSeek").input_value() == "189"
        assert page.locator("#ahPlay").evaluate("(el) => document.activeElement === el")
        page.keyboard.press("ArrowLeft")
        assert page.locator("#ahSeek").input_value() == "184"
        page.keyboard.press("Escape")
        assert page.locator("#helloBtn").evaluate("(el) => document.activeElement === el")
    finally:
        page.close()
