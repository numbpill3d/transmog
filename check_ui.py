"""Run offline browser checks and regenerate README screenshots."""
import json
import shutil
from threading import Thread

from playwright.sync_api import sync_playwright
from server import Handler, ThreadingHTTPServer, ROOT


def check(browser, url):
    page = browser.new_page(viewport={"width": 1360, "height": 1080})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(url)
    page.wait_for_selector(".card")
    page.evaluate("Promise.all([...document.images].map(img => img.decode()))")
    docs = ROOT.parent / "docs"
    docs.mkdir(exist_ok=True)
    page.screenshot(path=docs / "home.png", full_page=True)
    page.locator(".card").first.click()
    page.locator(".years").get_by_text("2015").click()
    page.select_option("select", label="2010")
    page.wait_for_selector("aside h3")
    assert page.locator("article strong").all_text_contents() == ["2010-12-23", "2015-11-12"]
    page.evaluate("Promise.all([...document.images].map(img => img.decode()))")
    page.locator("#results").screenshot(path=docs / "compare.png")
    with page.expect_download() as result:
        page.locator(".toolbar button").click()
    report = json.loads(result.value.path().read_text())
    assert report["earlier"]["stamp"].startswith("2010")
    assert report["later"]["stamp"].startswith("2015")
    older = set(report["earlier"]["analysis"]["pages"])
    newer = set(report["later"]["analysis"]["pages"])
    assert set(report["changes"]["pages"]["missing"]) == older - newer
    assert set(report["changes"]["pages"]["added"]) == newer - older
    page.set_viewport_size({"width": 375, "height": 820})
    assert page.evaluate("document.body.scrollWidth <= innerWidth")
    page.select_option("select", "-1")
    assert page.locator("article").count() == 1
    assert not errors, errors


if __name__ == "__main__":
    with ThreadingHTTPServer(("127.0.0.1", 0), Handler) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as pw:
                browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
                check(browser, f"http://127.0.0.1:{server.server_port}")
                browser.close()
        finally:
            server.shutdown()
