"""Exercise the built starter at a project subpath in Chromium."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json
import shutil
import tempfile
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main():
    screenshots = ROOT / "browser-checks"
    screenshots.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as temporary:
        shutil.copytree(ROOT / "dist", Path(temporary) / "example-tool")
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=temporary))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as p:
                import os
                browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'))
                page = browser.new_page(viewport={"width": 1280, "height": 1000})
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                url=f"http://127.0.0.1:{server.server_port}/example-tool/"
                page.goto(url+"?event=fiona&metric=ping-slash24&zone=local&units=change&hour=1664013600")
                page.wait_for_selector("#results:visible")
                assert page.locator("#low").inner_text()=="-54.0%"
                assert page.locator("#rows tr").count()==4
                assert "365 blocks, compared with 793" in page.inner_text("#answer")
                assert "54% fewer" in page.inner_text("#meaning")
                assert "ten devices" in page.inner_text(".lesson")
                page.click(".lesson summary")
                assert "192.0.2.255" in page.inner_text(".lesson")
                page.click(".lesson summary")
                assert "about 46 this hour" in page.inner_text("#takeaway")
                assert "93.4% of typical" in page.inner_text("#signals")
                assert "53 hours later" in page.inner_text("#nearby")
                assert "230,000 customers restored" in page.inner_text("#nearby")
                page.screenshot(path=str(screenshots / "fiona.png"))
                page.click("#jump-report")
                assert "count for this hour" in page.inner_text("#power-heading")
                assert "79.4% of typical" in page.inner_text("#signals")
                assert page.is_hidden("#jump-report")
                page.click("#later")
                assert "hour=1664290800" in page.url
                page.click("#last")
                assert page.is_disabled("#later")
                page.click("#jump-low")
                assert "hour=1664013600" in page.url
                page.select_option("#metric","bgp")
                assert "6.6% fewer" in page.inner_text("#meaning")
                assert page.locator("#low").inner_text()=="-6.6%"
                page.select_option("#event","island")
                assert page.locator("#rows tr").count()==6
                page.locator("#rows button").first.click()
                assert page.locator("#hour").input_value()!="0"
                page.select_option("#zone","utc")
                with page.expect_download() as saved: page.click("#download")
                assert saved.value.suggested_filename=="grid-dark-island.csv"
                for recent in ["recent-fiona","recent-island"]:
                    page.select_option("#event",recent)
                    assert "no matched utility bulletins" in page.locator("#power").inner_text()
                    assert page.is_hidden("#jump-report")
                    assert page.is_hidden("#reports table")
                    assert int(page.locator("#dailySummary").inner_text().split()[0])>=1
                page.select_option("#event","nov-2026")
                page.select_option("#metric","ping-slash24")
                # A rolling region with too few baseline hours selects blocks.
                # Exercise the example independently of that earlier selection.
                page.select_option("#units","blocks")
                page.select_option("#units","change")
                saved = json.loads((ROOT / "dist/nov-2026.json").read_text())
                series = saved["signals"]["ping-slash24"]
                typical = series["baseline"]
                low = min(p[3] for p in series["points"] if p[3] is not None)
                assert 0 < low < typical
                def formatted(value):
                    return page.evaluate("n=>n.toLocaleString('en-CA',{maximumFractionDigits:4})", value)
                base_text, low_text = formatted(typical), formatted(low)
                difference = formatted(typical - low) + " fewer"
                assert page.locator("#coverage").inner_text()=="80 / 168"
                page.locator("#jump-low").click()
                assert difference in page.locator("#difference").inner_text()
                assert f"{100*(1-low/typical):.1f}% fewer" in page.locator("#meaning").inner_text()
                assert f"zero line means {base_text} blocks" in page.locator("#axis").inner_text()
                assert page.locator("#pair strong").all_inner_texts()==[base_text+" blocks",low_text+" blocks"]
                page.locator("details:has(#reading) summary").click()
                assert f"{low_text} ÷ {base_text}" in page.locator("#reading").inner_text()
                page.locator("#gaps button").click()
                assert "0 of 6" in page.locator("#reading").inner_text()
                assert "No usable reading" in page.locator("#answer").inner_text()
                assert "No reading" in page.inner_text("#signals")
                assert page.is_hidden("#takeaway")
                assert page.locator("#pair strong").last.inner_text()=="Unavailable"
                page.select_option("#zone","local")
                assert "0 of 6" in page.locator("#reading").inner_text()
                page.reload()
                page.wait_for_selector("#results:visible")
                assert "0 of 6" in page.locator("#meaning").inner_text()
                page.locator("#jump-low").click()
                page.select_option("#units","blocks")
                assert low_text in page.locator("#low").inner_text()
                page.select_option("#metric","bgp")
                assert "103 hours" in page.locator("#gaps button").inner_text()
                page.select_option("#metric","ping-slash24")
                page.select_option("#units","percent")
                assert "100% line" in page.locator("#axis").inner_text()
                page.locator(".examples a").nth(1).click()
                page.locator("#answer").wait_for()
                assert difference in page.locator("#difference").inner_text()
                page.locator(".comparison").scroll_into_view_if_needed()
                page.screenshot(path=str(screenshots / "desktop.png"))
                page.set_viewport_size({"width":320,"height":844})
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
                page.screenshot(path=str(screenshots / "mobile.png"))
                page.locator("#gap-example").click()
                page.locator("#answer").wait_for()
                assert "No usable reading" in page.locator("#answer").inner_text()
                assert "No reading" in page.inner_text("#signals")
                assert page.is_hidden("#takeaway")
                page.goto(url+"?event=ice-qc&hour=1680786000")
                page.wait_for_selector("#peer a")
                assert "Québec · -13.3%" in page.inner_text("#peer")
                assert "Ontario · -0.8%" in page.inner_text("#peer")
                assert page.locator("#rows button").count()==1
                page.click("#peer a")
                page.wait_for_selector("#rows button")
                assert "event=ice-on" in page.url and "hour=1680786000" in page.url
                assert page.locator("#rows button").count()==4
                page.select_option("#event","fiona-pei")
                assert "daybreak" in page.inner_text("#nearby")
                assert page.is_hidden("#jump-report")
                assert page.locator("#rows button").count()==0
                page.goto(url+"#canada")
                page.wait_for_selector("#regions a")
                assert page.locator("#regions a").count()==13
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
                page.screenshot(path=str(screenshots / "canada.png"))
                page.locator('#regions a[href*="event=recent-nl"]').click()
                page.wait_for_selector("#results:visible")
                assert "Newfoundland and Labrador" in page.inner_text("#title")
                assert page.is_hidden("#peer")
                page.select_option("#metric","bgp")
                page.click('.starts a[href="#canada"]')
                assert "Published routes" in page.inner_text("#week")
                assert "metric=bgp" in page.locator("#regions a").first.get_attribute("href")
                page.select_option("#event","recent-nu")
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
                assert not errors, errors
                browser.close()
            print("Browser checks passed: project subpath, source data, interactive filters, CSV and mobile layout")
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
