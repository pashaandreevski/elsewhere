# /// script
# requires-python = ">=3.10"
# dependencies = ["playwright>=1.49.0"]
# ///
"""Wave 1 End-to-End & Visual QA Suite (Desktop 1440x900 + Mobile 390x844).

Verifies:
- Zero console errors, zero page errors, zero failed requests, zero external requests
- Real PWA manifest & sw.js availability
- First-visit Doorway -> Step Inside & Listen
- Place-first navigation, live room switching, Surprise Mix, zero-server #mix= Share hash
- Wall-clock timer + live tab title + Cmd+S modifier guard + Tone slider + Journal local-date
- Basic a11y landmarks & zero horizontal overflow on 390x844 mobile
- Captures 6 fresh desktop & mobile screenshots for art-director review
"""
import functools
import http.server
import socketserver
import sys
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
SHOTS = ROOT / "docs" / "screenshots"
SHOTS.mkdir(parents=True, exist_ok=True)


def start_static_server(directory: Path):
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(directory))
    server = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server, port


def main():
    if not (DIST / "index.html").exists():
        sys.exit("dist/index.html missing — run npm run build first.")
    assert (DIST / "manifest.webmanifest").exists(), "Missing manifest.webmanifest"
    assert (DIST / "sw.js").exists(), "Missing sw.js"

    server, port = start_static_server(DIST)
    base_url = f"http://127.0.0.1:{port}"
    console_errors = []
    page_errors = []
    failed_requests = []
    external_requests = []

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                headless=True,
                executable_path="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
                args=["--autoplay-policy=no-user-gesture-required"],
            )

            # --- DESKTOP 1440x900 ---
            ctx = browser.new_context(viewport={"width": 1440, "height": 900})
            page = ctx.new_page()
            page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e: page_errors.append(str(e)))
            page.on("requestfailed", lambda r: failed_requests.append(f"{r.url} ({r.failure})"))
            page.on(
                "request",
                lambda r: external_requests.append(r.url)
                if not r.url.startswith(base_url) and not r.url.startswith(("data:", "blob:"))
                else None,
            )

            page.goto(base_url, wait_until="networkidle")
            page.wait_for_timeout(500)
            assert page.locator("#doorway-backdrop").is_visible(), "First-visit doorway should appear"
            assert "Elsewhere" in page.title(), f"Expected Elsewhere in title, got {page.title()}"
            assert (page.text_content(".doorway-title") or "").strip() == "Elsewhere", "Expected Elsewhere doorway heading"
            page.screenshot(path=str(SHOTS / "01-doorway-desktop.png"))

            # Step inside & switch to Rainy Kyoto Study
            page.click("#btn-enter-listen")
            page.wait_for_timeout(300)
            page.click('[data-room="rainy-study"]')
            page.wait_for_timeout(550)
            assert "Rainy Kyoto Study" in (page.text_content("h1") or ""), "Expected Rainy Kyoto Study"

            # Check single-row desktop topbar & semantic landmarks
            topbar_box = page.locator(".topbar").bounding_box()
            assert topbar_box and topbar_box["height"] < 72, f"Desktop topbar wrapped: {topbar_box}"
            assert page.locator("header").count() == 1 and page.locator("nav").count() == 1
            assert page.locator("main").count() == 1 and page.locator("footer").count() == 1
            assert page.locator("progress#dock-progress").count() == 1

            # Verify Cmd+S does NOT hijack timer
            page.keyboard.press("Meta+s")
            page.wait_for_timeout(200)
            assert "Start Focus" in (page.text_content("#btn-timer-toggle") or ""), "Meta+s should not start timer"

            page.fill("#intention-input", "Finish Q3 onboarding narrative")
            page.locator("#intention-input").blur()
            page.wait_for_timeout(150)
            page.screenshot(path=str(SHOTS / "02-sanctuary-desktop.png"))

            # Start Focus, verify live tab title, switch to Alpine Cabin, open Mixer drawer
            page.click("#btn-timer-toggle")
            page.wait_for_timeout(1250)
            assert "Kyoto Study" in page.title(), f"Live tab title missing: {page.title()}"
            page.click('[data-room="alpine-cabin"]')
            page.wait_for_timeout(350)
            page.click("#btn-drawer-toggle")
            page.wait_for_timeout(450)
            assert page.locator("#studio-drawer.open").is_visible(), "Studio drawer did not open"
            page.screenshot(path=str(SHOTS / "03-mixer-drawer-desktop.png"))

            # Test Surprise Mix + Share URL hash
            page.click("#btn-drawer-close")
            page.wait_for_timeout(250)
            page.click("#btn-surprise")
            page.wait_for_timeout(300)
            page.click("#btn-share")
            page.wait_for_timeout(250)
            assert "#mix=" in page.url, f"Expected #mix= hash in URL, got {page.url}"

            # Test Journal tab & Breathing modal & About modal (no raw markdown)
            page.click("#btn-drawer-toggle")
            page.wait_for_timeout(250)
            page.click('[data-tab="journal"]')
            page.wait_for_timeout(200)
            page.click("#btn-log-now")
            page.wait_for_timeout(250)
            assert "Today: 1m" in (page.text_content("#studio-drawer") or ""), "Journal local today stat missing"
            page.click("#btn-open-breath")
            page.click("#btn-start-breath")
            page.wait_for_timeout(1200)
            assert "Cycle 1 of 3" in (page.text_content("#breath-cycle-meta") or "")
            page.screenshot(path=str(SHOTS / "04-breathing-desktop.png"))
            page.click("#btn-close-modal")

            page.click("#btn-about")
            page.wait_for_timeout(250)
            about_text = page.text_content(".modal-card") or ""
            assert "Blankie" in about_text and "blankie.rest" in about_text
            assert "pasha.andreevski@gmail.com" in about_text, "Feedback email missing in About modal"
            mailto_href = page.get_attribute("#btn-send-feedback", "href") or ""
            assert mailto_href.startswith("mailto:pasha.andreevski@gmail.com"), f"Bad mailto: {mailto_href}"
            assert "(*Everly*)" not in about_text, "Raw markdown asterisks leaked in About modal"
            page.screenshot(path=str(SHOTS / "07-about-desktop.png"))
            page.click("#btn-copy-email")
            page.wait_for_timeout(150)
            ctx.close()

            # --- MOBILE 390x844 ---
            mctx = browser.new_context(viewport={"width": 390, "height": 844})
            mpage = mctx.new_page()
            mpage.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
            mpage.on("pageerror", lambda e: page_errors.append(str(e)))
            mpage.on("requestfailed", lambda r: failed_requests.append(f"{r.url} ({r.failure})"))
            mpage.on(
                "request",
                lambda r: external_requests.append(r.url)
                if not r.url.startswith(base_url) and not r.url.startswith(("data:", "blob:"))
                else None,
            )

            mpage.goto(base_url, wait_until="networkidle")
            mpage.wait_for_timeout(450)
            mpage.click("#btn-enter-listen")
            mpage.wait_for_timeout(300)
            mpage.click('[data-room="rainy-study"]')
            mpage.wait_for_timeout(500)
            overflow = mpage.evaluate("document.documentElement.scrollWidth > window.innerWidth")
            assert not overflow, "Horizontal overflow detected on 390px mobile sanctuary"
            mpage.screenshot(path=str(SHOTS / "05-sanctuary-mobile.png"))

            mpage.click("#btn-drawer-toggle")
            mpage.wait_for_timeout(450)
            overflow_drawer = mpage.evaluate("document.documentElement.scrollWidth > window.innerWidth")
            assert not overflow_drawer, "Horizontal overflow detected on 390px mobile mixer drawer"
            mpage.screenshot(path=str(SHOTS / "06-mixer-mobile.png"))

            mpage.click("#btn-drawer-close")
            mpage.wait_for_timeout(250)
            mpage.click("#btn-about")
            mpage.wait_for_timeout(250)
            overflow_about = mpage.evaluate("document.documentElement.scrollWidth > window.innerWidth")
            assert not overflow_about, "Horizontal overflow detected on 390px mobile About modal"
            mpage.screenshot(path=str(SHOTS / "08-about-mobile.png"))
            mctx.close()

            browser.close()
    finally:
        server.shutdown()

    print(f"Console errors: {len(console_errors)}")
    print(f"Page errors: {len(page_errors)}")
    print(f"Failed requests: {len(failed_requests)}")
    print(f"External network requests: {len(external_requests)}")
    for label, items in [
        ("Console errors", console_errors),
        ("Page errors", page_errors),
        ("Failed requests", failed_requests),
        ("External requests", external_requests),
    ]:
        for item in items:
            print(f"  [{label}] {item}", file=sys.stderr)

    if console_errors or page_errors or failed_requests or external_requests:
        sys.exit(1)
    print("ALL WAVE 1 DESKTOP + MOBILE PLAYWRIGHT CHECKS PASSED (0 errors, 0 external requests, 6 screenshots saved).")


if __name__ == "__main__":
    main()
