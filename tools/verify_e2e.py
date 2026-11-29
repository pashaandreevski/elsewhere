# /// script
# requires-python = ">=3.10"
# dependencies = ["playwright>=1.49.0"]
# ///
"""Elsewhere v2 + Opt-In Offline Mode E2E & Visual QA Suite (Desktop 1440x900 + Mobile 390x844).

Verifies:
- Zero console errors, zero page errors, zero failed requests, zero external requests (during normal flows)
- dist/offline-manifest.json & passive sw.js + PNG PWA icons
- v2 Cozy Progression (Embers, visual-first Atelier Shop, Cedar Shelf, 9 Seals, Dispatch toast, Demo restore)
- Opt-In Offline checks:
  (a) Clean profile waits 5s -> 0 elsewhere-* caches
  (b) Offline switch -> Saving X/Y -> Ready ✓, all manifest files cached, persist() logged
  (c) True offline reload (Network.setCacheDisabled + offline) -> JS, CSS, 3 fonts, room image, audio play
  (d) Toggle Off -> 0 elsewhere-* caches -> offline reload fails as expected
  (e) Migration -> legacy elsewhere-offline-a101489063 deleted on SW activate, pack untouched
  (f) Background update -> newer buildId downloaded automatically, old pack deleted
  (g) Partial failure (404) -> Offline: Retry (never Ready ✓)
- Captures fresh desktop & mobile screenshots for art-director visual review
"""
import functools
import http.server
import json
import socketserver
import sys
import threading
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
SHOTS = ROOT / "docs" / "screenshots"
SHOTS.mkdir(parents=True, exist_ok=True)


def start_static_server(directory: Path):
    state = {"delay_ms": 0, "force_404": None, "override_manifest": None}

    class TestHandler(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=str(directory), **kwargs)

        def do_GET(self):
            clean_path = self.path.split("?", 1)[0]
            if state["force_404"] and clean_path == state["force_404"]:
                self.send_response(404)
                self.send_header("Content-Type", "text/plain")
                self.end_headers()
                self.wfile.write(b"Simulated 404")
                return
            if state["override_manifest"] is not None and clean_path == "/offline-manifest.json":
                body = json.dumps(state["override_manifest"]).encode("utf-8")
                self.send_response(200)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)
                return
            if state["delay_ms"] > 0 and clean_path.startswith(("/rooms/", "/audio/", "/voices/")):
                time.sleep(state["delay_ms"] / 1000.0)
            super().do_GET()

    server = socketserver.ThreadingTCPServer(("127.0.0.1", 0), TestHandler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server, port, state


def run_offline_checks_a_to_g(browser, base_url: str, manifest: dict, server_state: dict):
    print("\n--- Running Opt-In Offline Checks (a - g) ---")
    manifest_urls = [f["url"] for f in manifest["files"]]
    expected_build = manifest["buildId"]
    total_bytes = manifest["totalBytes"]
    print(f"Manifest buildId={expected_build}, files={len(manifest_urls)}, totalBytes={total_bytes} ({total_bytes / (1024*1024):.2f} MB)")

    # (a) Opt-in guarantee: clean profile, open site, wait 5s -> ZERO elsewhere-* caches
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    page = ctx.new_page()
    persist_logs = []
    page.on("console", lambda m: persist_logs.append(m.text) if "Elsewhere Offline" in m.text else None)

    page.goto(base_url, wait_until="networkidle")
    page.wait_for_timeout(5000)
    caches_after_5s = page.evaluate("async () => (await caches.keys()).filter(k => k.startsWith('elsewhere-'))")
    assert caches_after_5s == [], f"Check (a) FAILED: unexpected caches after 5s: {caches_after_5s}"
    print("[PASS] (a) Opt-in respected: 0 elsewhere-* caches after 5s on clean profile")

    page.click("#btn-enter-listen")
    page.wait_for_timeout(250)
    page.click('[data-room="rainy-study"]')
    page.wait_for_timeout(350)
    page.click("#btn-drawer-toggle")
    page.wait_for_timeout(350)
    off_state = page.get_attribute("#btn-offline-toggle", "data-offline-state")
    off_text = (page.text_content("#btn-offline-toggle") or "").strip()
    assert off_state == "off" and "Offline Mode" in off_text, f"Expected off state, got state={off_state!r}, text={off_text!r}"
    page.screenshot(path=str(SHOTS / "14-offline-off.png"))

    # (b) Download with live progress capture -> Saving X/38 -> Ready ✓
    server_state["delay_ms"] = 90
    page.click("#btn-offline-toggle")
    page.wait_for_function(
        "() => (document.getElementById('btn-offline-toggle')?.textContent || '').includes('Saving')",
        timeout=5000,
    )
    page.wait_for_timeout(220)
    saving_text = (page.text_content("#btn-offline-toggle") or "").strip()
    assert "Saving" in saving_text, f"Expected Saving progress text, got {saving_text!r}"
    page.screenshot(path=str(SHOTS / "15-offline-saving.png"))
    server_state["delay_ms"] = 0

    page.wait_for_function(
        "() => (document.getElementById('btn-offline-toggle')?.textContent || '').includes('Ready')",
        timeout=20000,
    )
    ready_text = (page.text_content("#btn-offline-toggle") or "").strip()
    assert "Ready" in ready_text, f"Check (b) FAILED: expected Ready, got {ready_text!r}"
    page.screenshot(path=str(SHOTS / "16-offline-ready.png"))

    cache_audit = page.evaluate(
        """async (expectedUrls) => {
            const keys = await caches.keys();
            const packKey = keys.find(k => k.startsWith('elsewhere-offline-pack-'));
            if (!packKey) return { ok: false, reason: 'no pack cache', keys };
            const cache = await caches.open(packKey);
            const entries = await cache.keys();
            const missing = [];
            for (const u of expectedUrls) {
                const hit = await cache.match(u, { ignoreSearch: true });
                if (!hit) missing.push(u);
            }
            const hasManifest = Boolean(await cache.match('./offline-manifest.json', { ignoreSearch: true }));
            const persisted = navigator.storage && navigator.storage.persisted ? await navigator.storage.persisted() : null;
            return {
                ok: missing.length === 0 && hasManifest,
                packKey,
                entryCount: entries.length,
                manifestFileCount: expectedUrls.length,
                missing,
                hasManifest,
                persisted,
            };
        }""",
        manifest_urls,
    )
    assert cache_audit["ok"], f"Check (b) FAILED: {cache_audit}"
    print(
        f"[PASS] (b) Download complete: saving_state={saving_text!r} -> {ready_text!r}; "
        f"cache={cache_audit['packKey']} ({cache_audit['manifestFileCount']} manifest files + manifest.json = {cache_audit['entryCount']} entries); "
        f"persisted()={cache_audit['persisted']}; logs={persist_logs}"
    )

    # (c) True offline reload with HTTP cache disabled (Network.setCacheDisabled)
    cdp = ctx.new_cdp_session(page)
    cdp.send("Network.enable")
    cdp.send("Network.setCacheDisabled", {"cacheDisabled": True})
    ctx.set_offline(True)

    page.reload(wait_until="domcontentloaded")
    page.wait_for_timeout(900)
    offline_check = page.evaluate(
        """async () => {
            await document.fonts.ready;
            const families = Array.from(document.fonts)
                .filter(f => f.status === 'loaded')
                .map(f => f.family.replace(/['"]/g, ''));
            const img = document.querySelector('#sanctuary-art img');
            const title = document.querySelector('h1')?.textContent?.trim() || '';
            return {
                title,
                imgLoaded: Boolean(img && img.complete && img.naturalWidth > 0),
                families: Array.from(new Set(families)),
            };
        }"""
    )
    assert offline_check["title"] == "Rainy Kyoto Study", f"Check (c) FAILED: bad title {offline_check}"
    assert offline_check["imgLoaded"], f"Check (c) FAILED: room image not loaded offline: {offline_check}"
    for req_font in ["Fraunces Variable", "Manrope Variable", "JetBrains Mono Variable"]:
        assert any(req_font in f for f in offline_check["families"]), f"Check (c) FAILED: font {req_font} missing: {offline_check['families']}"
    page.click("#btn-master-play")
    page.wait_for_timeout(300)
    assert page.locator("#btn-master-play.playing").count() == 1, "Check (c) FAILED: audio did not start offline"
    print(f"[PASS] (c) Offline launch (HTTP cache disabled): title={offline_check['title']!r}, imgLoaded=True, fonts={offline_check['families']}, audioPlaying=True")

    # (d) Disable offline -> 0 caches -> offline reload fails as expected
    ctx.set_offline(False)
    cdp.send("Network.setCacheDisabled", {"cacheDisabled": False})
    page.click("#btn-drawer-toggle")
    page.wait_for_timeout(300)
    page.click("#btn-offline-toggle")
    page.wait_for_timeout(400)
    off_state_after = page.get_attribute("#btn-offline-toggle", "data-offline-state")
    off_again = (page.text_content("#btn-offline-toggle") or "").strip()
    assert off_state_after == "off" and "Offline Mode" in off_again, f"Check (d) FAILED: expected off state, got state={off_state_after!r}, text={off_again!r}"
    caches_after_disable = page.evaluate("async () => (await caches.keys()).filter(k => k.startsWith('elsewhere-'))")
    assert caches_after_disable == [], f"Check (d) FAILED: leftover caches: {caches_after_disable}"

    cdp.send("Network.setCacheDisabled", {"cacheDisabled": True})
    ctx.set_offline(True)
    reload_failed = False
    try:
        page.reload(wait_until="domcontentloaded", timeout=5000)
    except Exception:
        reload_failed = True
    assert reload_failed, "Check (d) FAILED: offline reload unexpectedly succeeded after disabling offline mode"
    print("[PASS] (d) Disable offline: 0 elsewhere-* caches and offline reload properly fails")
    ctx.close()

    # (e) Migration: legacy elsewhere-offline-a101489063 deleted on SW activate; pack untouched
    mctx = browser.new_context(viewport={"width": 1440, "height": 900})
    mpage = mctx.new_page()
    mpage.goto(base_url, wait_until="networkidle")
    mpage.wait_for_timeout(400)
    mig = mpage.evaluate(
        """async () => {
            const regs = await navigator.serviceWorker.getRegistrations();
            for (const r of regs) await r.unregister();
            await caches.open('elsewhere-offline-a101489063');
            await caches.open('elsewhere-offline-pack-keepme');
            const reg = await navigator.serviceWorker.register('./sw.js?migrate=1');
            await new Promise((resolve) => {
                const sw = reg.installing || reg.waiting || reg.active;
                if (!sw || sw.state === 'activated') return resolve();
                sw.addEventListener('statechange', () => {
                    if (sw.state === 'activated') resolve();
                });
            });
            await new Promise(r => setTimeout(r, 250));
            return await caches.keys();
        }"""
    )
    assert "elsewhere-offline-a101489063" not in mig, f"Check (e) FAILED: legacy cache survived: {mig}"
    assert "elsewhere-offline-pack-keepme" in mig, f"Check (e) FAILED: pack cache deleted: {mig}"
    print(f"[PASS] (e) Migration: legacy elsewhere-offline-a101489063 removed, pack untouched ({mig})")
    mctx.close()

    # (f) Background Update: old buildId cached -> server serves new buildId -> new pack cached & old deleted
    uctx = browser.new_context(viewport={"width": 1440, "height": 900})
    upage = uctx.new_page()
    upage.goto(base_url, wait_until="networkidle")
    upage.wait_for_timeout(300)
    upage.click("#btn-enter-listen")
    upage.click("#btn-drawer-toggle")
    upage.wait_for_timeout(200)
    upage.click("#btn-offline-toggle")
    upage.wait_for_function(
        "() => (document.getElementById('btn-offline-toggle')?.textContent || '').includes('Ready')",
        timeout=20000,
    )
    new_build = f"{expected_build}v2"
    server_state["override_manifest"] = {**manifest, "buildId": new_build}
    try:
        upage.reload(wait_until="networkidle")
        # Poll caches cleanly from Python so async caches.keys() is strictly verified
        upd_keys = []
        for _ in range(40):
            upd_keys = upage.evaluate("async () => await caches.keys()")
            if f"elsewhere-offline-pack-{new_build}" in upd_keys and f"elsewhere-offline-pack-{expected_build}" not in upd_keys:
                break
            upage.wait_for_timeout(250)
        assert f"elsewhere-offline-pack-{new_build}" in upd_keys, f"Check (f) FAILED: new pack missing: {upd_keys}"
        assert f"elsewhere-offline-pack-{expected_build}" not in upd_keys, f"Check (f) FAILED: old pack not deleted: {upd_keys}"
        print(f"[PASS] (f) Background update: old pack replaced with {new_build} ({upd_keys})")
    finally:
        server_state["override_manifest"] = None
    uctx.close()

    # (g) Partial Failure (real HTTP 404 from server) -> Offline: Retry (never Ready ✓)
    fctx = browser.new_context(viewport={"width": 1440, "height": 900})
    fpage = fctx.new_page()
    fpage.goto(base_url, wait_until="networkidle")
    fpage.wait_for_timeout(300)
    fpage.click("#btn-enter-listen")
    fpage.click("#btn-drawer-toggle")
    fpage.wait_for_timeout(250)
    server_state["force_404"] = "/rooms/alpine-cabin.jpg"
    try:
        fpage.click("#btn-offline-toggle")
        fpage.wait_for_function(
            "() => (document.getElementById('btn-offline-toggle')?.textContent || '').includes('Retry')",
            timeout=15000,
        )
        retry_state = fpage.get_attribute("#btn-offline-toggle", "data-offline-state")
        retry_text = (fpage.text_content("#btn-offline-toggle") or "").strip()
        assert retry_state == "error" and "Retry" in retry_text, f"Check (g) FAILED: expected error/Retry, got state={retry_state!r}, text={retry_text!r}"
        leftover_fail = fpage.evaluate("async () => (await caches.keys()).filter(k => k.startsWith('elsewhere-offline-pack-'))")
        assert leftover_fail == [], f"Check (g) FAILED: broken pack left behind: {leftover_fail}"
        print(f"[PASS] (g) Partial failure (HTTP 404): button shows {retry_text!r}, not Ready, 0 broken packs left")
    finally:
        server_state["force_404"] = None
    fctx.close()


def main():
    if not (DIST / "index.html").exists():
        sys.exit("dist/index.html missing — run npm run build first.")
    assert (DIST / "manifest.webmanifest").exists(), "Missing manifest.webmanifest"
    assert (DIST / "sw.js").exists(), "Missing sw.js"
    assert (DIST / "offline-manifest.json").exists(), "Missing offline-manifest.json"
    for icon in ["icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"]:
        assert (DIST / icon).exists(), f"Missing PWA icon {icon}"

    manifest = json.loads((DIST / "offline-manifest.json").read_text())
    urls = [f["url"] for f in manifest["files"]]
    assert "./" in urls and "./index.html" in urls, "Manifest missing ./ or ./index.html"
    assert not any("video/" in u or "sw.js" in u or "offline-manifest.json" in u for u in urls), "Excluded files leaked into manifest"

    server, port, server_state = start_static_server(DIST)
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

            # --- DESKTOP 1440x900 (v2 + Visual Shop QA) ---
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
            page.wait_for_timeout(450)
            assert page.locator("#doorway-backdrop").is_visible(), "First-visit doorway should appear"
            page.screenshot(path=str(SHOTS / "01-doorway-desktop.png"))

            page.click("#btn-enter-listen")
            page.wait_for_timeout(300)
            page.click('[data-room="rainy-study"]')
            page.wait_for_timeout(550)
            assert "Rainy Kyoto Study" in (page.text_content("h1") or "")

            topbar_box = page.locator(".topbar").bounding_box()
            assert topbar_box and topbar_box["height"] < 72, f"Desktop topbar wrapped: {topbar_box}"
            chip_texts = [t.strip() for t in page.locator(".duration-chips .preset-chip").all_text_contents()]
            assert chip_texts == ["15m", "30m", "45m", "60m"]

            page.keyboard.press("Meta+s")
            page.wait_for_timeout(150)
            assert "Start Focus" in (page.text_content("#btn-timer-toggle") or "")

            page.fill("#intention-input", "Finish Q3 onboarding narrative")
            page.locator("#intention-input").blur()
            page.wait_for_timeout(150)

            # Verify MediaSession metadata populated automatically
            ms_title = page.evaluate("() => navigator.mediaSession?.metadata?.title || ''")
            assert ms_title == "Finish Q3 onboarding narrative", f"Expected MediaSession title, got {ms_title!r}"
            page.screenshot(path=str(SHOTS / "02-sanctuary-desktop.png"))

            # Verify unified Focus Pause (pauses timer + sound) and independent Speaker toggle
            page.click("#btn-timer-toggle")
            page.wait_for_timeout(300)
            assert (page.text_content("#btn-timer-toggle") or "").strip() == "Pause", "Expected Pause CTA while running"
            assert page.locator("#btn-master-play.playing").count() == 1, "Sound should be playing during Focus"
            page.screenshot(path=str(SHOTS / "19-active-sprint-dock.png"))

            # Pause Focus -> pauses BOTH timer and sound cleanly
            page.click("#btn-timer-toggle")
            page.wait_for_timeout(250)
            assert (page.text_content("#btn-timer-toggle") or "").strip() == "Resume", "Expected Resume CTA when paused"
            assert page.locator("#btn-master-play.playing").count() == 0, "Focus Pause must also pause soundscape"

            # Resume Focus -> resumes BOTH timer and sound seamlessly
            page.click("#btn-timer-toggle")
            page.wait_for_timeout(300)
            assert (page.text_content("#btn-timer-toggle") or "").strip() == "Pause", "Expected Pause CTA on Resume"
            assert page.locator("#btn-master-play.playing").count() == 1, "Focus Resume must restore soundscape"

            # Speaker toggle silences sound independently without pausing Focus timer
            page.click("#btn-master-play")
            page.wait_for_timeout(200)
            assert page.locator("#btn-master-play.playing").count() == 0, "Speaker button should silence sound"
            assert (page.text_content("#btn-timer-toggle") or "").strip() == "Pause", "Timer must keep running when sound silenced"
            page.click("#btn-master-play")
            page.wait_for_timeout(250)
            assert page.locator("#btn-master-play.playing").count() == 1, "Speaker button should restore sound"
            page.click("#btn-timer-reset")
            page.wait_for_timeout(200)
            print("[PASS] Unified Focus Pause + independent Speaker audio toggle verified")

            # Simulate 30m session -> Wave 3 Closure Dispatch (Outcomes + 5m Break)
            page.click("#btn-atelier-pill")
            page.wait_for_timeout(250)
            page.locator("#panel-atelier-shop .demo-summary").scroll_into_view_if_needed()
            page.click("#panel-atelier-shop .demo-summary")
            page.wait_for_timeout(150)
            page.click('#panel-atelier-shop [data-demo-action="sim-30"]')
            page.wait_for_timeout(450)
            assert page.locator("#seal-dispatch.has-closure").is_visible(), "Closure Dispatch missing"
            assert page.locator('[data-dispatch-outcome="shipped"]').is_visible(), "Outcome chips missing"
            assert page.locator("#btn-dispatch-break").is_visible(), "5m Break button missing"
            page.screenshot(path=str(SHOTS / "09-v2-dispatch-desktop.png"))

            # Test 5m Break Mode from Closure Dispatch + verify economy invariant (0 extra Embers)
            embers_before_break = int((page.text_content(".ember-count") or "0").strip())
            page.click("#btn-dispatch-break")
            page.wait_for_timeout(300)
            assert page.locator(".break-badge").is_visible(), "Break badge missing in dock"
            assert page.locator("#btn-break-breath").is_visible(), "Breathe shortcut missing in Break dock"
            page.screenshot(path=str(SHOTS / "17-w3-break-desktop.png"))
            page.click("#btn-timer-reset")  # Skip Break
            page.wait_for_timeout(200)
            assert page.locator(".break-badge").count() == 0, "Break badge did not clear on Skip"
            embers_after_break = int((page.text_content(".ember-count") or "0").strip())
            assert embers_after_break == embers_before_break, "Break mode must never award Embers"

            # Trigger another 30m demo session and mark Shipped -> clears intention & tags Journal
            page.click("#btn-atelier-pill")
            page.wait_for_timeout(200)
            page.click("#tab-atelier-shop")
            page.wait_for_timeout(150)
            page.locator("#panel-atelier-shop .demo-summary").scroll_into_view_if_needed()
            page.click("#panel-atelier-shop .demo-summary")
            page.wait_for_timeout(120)
            page.click('#panel-atelier-shop [data-demo-action="sim-30"]')
            page.wait_for_timeout(350)
            page.click('[data-dispatch-outcome="shipped"]')
            page.wait_for_timeout(250)
            assert (page.input_value("#intention-input") or "") == "", "Shipped outcome should clear intention"

            # Open Keepsakes -> verify Cedar Shelf + 12-Week Quiet Days Mosaic + Postcard PNG export
            page.click("#btn-atelier-pill")
            page.wait_for_timeout(250)
            page.click("#tab-atelier-keepsakes")
            page.wait_for_timeout(300)
            assert page.locator(".cedar-shelf-svg").is_visible()
            assert page.locator(".quiet-mosaic-svg").is_visible(), "12-Week Quiet Days Mosaic missing"
            # Tap a mosaic tile and verify readout updates
            page.locator(".mosaic-cell").last.click()
            page.wait_for_timeout(120)
            readout_txt = (page.text_content("#mosaic-readout") or "").strip()
            assert "focused" in readout_txt or "Rest day" in readout_txt, f"Unexpected mosaic readout: {readout_txt!r}"
            # Verify real PNG download from Save Postcard PNG
            with page.expect_download(timeout=10000) as dl_info:
                page.click("#btn-export-postcard")
            dl = dl_info.value
            dl_path = dl.path()
            assert dl.suggested_filename.endswith(".png"), f"Expected PNG download, got {dl.suggested_filename}"
            raw_hdr = Path(dl_path).read_bytes()[:8]
            assert raw_hdr == b"\x89PNG\r\n\x1a\n", "Downloaded Postcard is not a valid PNG"
            print(f"[PASS] Wave 3 Postcard PNG exported cleanly: {dl.suggested_filename} ({Path(dl_path).stat().st_size} bytes)")
            page.screenshot(path=str(SHOTS / "10-v2-keepsakes-desktop.png"))

            page.click("#tab-atelier-shop")
            page.wait_for_timeout(250)
            page.click('[data-buy-sound="vinyl"]')
            page.wait_for_timeout(200)
            page.click('[data-buy-light="candlelight"]')
            page.wait_for_timeout(250)
            page.evaluate("document.querySelector('.atelier-scroll').scrollTop = 0")
            page.wait_for_timeout(150)
            page.screenshot(path=str(SHOTS / "11-v2-atelier-shop-desktop.png"))

            page.click('[data-jump-mixer="true"]')
            page.wait_for_timeout(400)
            assert page.locator("#btn-offline-toggle").is_visible(), "Offline toggle missing in Mixer"
            # Verify Mixer close button is completely inside drawer bounds (never clipped)
            drawer_box = page.locator("#studio-drawer").bounding_box()
            close_box = page.locator("#btn-drawer-close").bounding_box()
            assert drawer_box and close_box and (close_box["x"] + close_box["width"]) <= (drawer_box["x"] + drawer_box["width"] - 4), (
                f"Mixer close button clipped: drawer={drawer_box}, close={close_box}"
            )
            page.screenshot(path=str(SHOTS / "03-mixer-drawer-desktop.png"))

            # Verify Journal shows Shipped outcome & hides disabled Log Partial Block when idle
            page.click('[data-tab="journal"]')
            page.wait_for_timeout(200)
            journal_txt = page.text_content(".drawer-body") or ""
            assert "Shipped" in journal_txt, "Shipped outcome missing in Journal"
            assert page.locator("#btn-log-now").count() == 0, "Log Partial Block should be hidden when timer is idle"

            page.click("#btn-drawer-close")
            page.wait_for_timeout(200)
            page.click("#btn-about")
            page.wait_for_timeout(250)
            about_text = page.text_content(".modal-card") or ""
            assert "Offline Copy" in about_text and "Hardware Keys" in about_text
            assert "Persistence:" not in about_text, "Raw Persistence jargon should be removed from About"
            page.screenshot(path=str(SHOTS / "07-about-desktop.png"))
            page.click("#btn-close-modal")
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
            mpage.wait_for_timeout(250)
            mpage.click('[data-room="rainy-study"]')
            mpage.wait_for_timeout(450)
            assert not mpage.evaluate("document.documentElement.scrollWidth > window.innerWidth")
            assert not mpage.locator("#btn-pip").is_visible(), "Desktop-only PiP button must not show on mobile"
            mpage.screenshot(path=str(SHOTS / "05-sanctuary-mobile.png"))

            mpage.click("#btn-atelier-pill")
            mpage.wait_for_timeout(250)
            mpage.locator("#panel-atelier-shop .demo-summary").scroll_into_view_if_needed()
            mpage.click("#panel-atelier-shop .demo-summary")
            mpage.wait_for_timeout(150)
            mpage.click('#panel-atelier-shop [data-demo-action="grant-150"]')
            mpage.wait_for_timeout(200)
            mpage.click('[data-buy-light="midnight-aurora"]')
            mpage.wait_for_timeout(200)
            mpage.click("#panel-atelier-shop .demo-summary")
            mpage.evaluate("document.querySelector('.atelier-scroll').scrollTop = 0")
            mpage.wait_for_timeout(150)
            assert not mpage.evaluate("document.documentElement.scrollWidth > window.innerWidth")
            mpage.screenshot(path=str(SHOTS / "12-v2-atelier-mobile.png"))

            mpage.locator("#panel-atelier-shop .demo-summary").scroll_into_view_if_needed()
            mpage.click("#panel-atelier-shop .demo-summary")
            mpage.wait_for_timeout(150)
            mpage.click('#panel-atelier-shop [data-demo-action="sim-60"]')
            mpage.wait_for_timeout(450)
            assert not mpage.evaluate("document.documentElement.scrollWidth > window.innerWidth")
            # Verify mobile Row 1 never wraps even with 3-digit Embers + unread dot, and room strip clears dispatch
            m_brand = mpage.locator(".brand").bounding_box()
            m_actions = mpage.locator(".topbar-actions").bounding_box()
            m_strip = mpage.locator(".room-strip").bounding_box()
            m_disp = mpage.locator("#seal-dispatch").bounding_box()
            assert m_brand and m_actions and abs(m_brand["y"] - m_actions["y"]) < 10, (
                f"Mobile topbar Row 1 wrapped: brand={m_brand}, actions={m_actions}"
            )
            assert m_strip and m_disp and m_disp["y"] >= (m_strip["y"] + m_strip["height"] + 4), (
                f"Mobile Closure Dispatch overlaps room strip: strip={m_strip}, dispatch={m_disp}"
            )
            mpage.screenshot(path=str(SHOTS / "18-w3-dispatch-mobile.png"))
            mpage.click("#btn-atelier-pill")
            mpage.wait_for_timeout(250)
            assert mpage.locator(".quiet-mosaic-svg").is_visible(), "Quiet Days Mosaic missing on mobile"
            assert not mpage.evaluate("document.documentElement.scrollWidth > window.innerWidth")
            mpage.screenshot(path=str(SHOTS / "13-v2-keepsakes-mobile.png"))
            mpage.click("#btn-atelier-close")
            mpage.wait_for_timeout(200)

            mpage.click("#btn-drawer-toggle")
            mpage.wait_for_timeout(400)
            assert not mpage.evaluate("document.documentElement.scrollWidth > window.innerWidth")
            mpage.screenshot(path=str(SHOTS / "06-mixer-mobile.png"))

            mpage.click("#btn-drawer-close")
            mpage.wait_for_timeout(200)
            mpage.click("#btn-about")
            mpage.wait_for_timeout(250)
            assert not mpage.evaluate("document.documentElement.scrollWidth > window.innerWidth")
            mpage.screenshot(path=str(SHOTS / "08-about-mobile.png"))
            mctx.close()

            # --- OPT-IN OFFLINE VERIFICATION SUITE (a - g) ---
            run_offline_checks_a_to_g(browser, base_url, manifest, server_state)

            browser.close()
    finally:
        server.shutdown()

    print(f"\nConsole errors: {len(console_errors)}")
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
    print("ALL V2 + OPT-IN OFFLINE (a-g) DESKTOP + MOBILE CHECKS PASSED.")


if __name__ == "__main__":
    main()
