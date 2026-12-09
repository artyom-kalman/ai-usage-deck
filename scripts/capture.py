"""Screenshot every slide. Usage: capture.py <base_url> <out_dir> [lang] [width] [height]"""
import pathlib
import sys

from playwright.sync_api import sync_playwright

url, out = sys.argv[1], pathlib.Path(sys.argv[2])
lang = sys.argv[3] if len(sys.argv) > 3 else "ko"
width = int(sys.argv[4]) if len(sys.argv) > 4 else 1920
height = int(sys.argv[5]) if len(sys.argv) > 5 else 1080
out.mkdir(parents=True, exist_ok=True)

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path="/usr/bin/chromium", headless=True)
    page = browser.new_page(viewport={"width": width, "height": height})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.goto(f"{url}/?static=1&lang={lang}#1", wait_until="networkidle")
    page.wait_for_function("() => window.__ready === true")
    page.evaluate("() => document.fonts.ready")
    for i in range(page.evaluate("() => window.__slides")):
        page.evaluate(f"() => window.__go({i})")
        page.wait_for_timeout(300)
        page.screenshot(path=str(out / f"{lang}-{width}-{i + 1:02d}.png"))
        overflow = page.evaluate(
            "() => [...document.querySelectorAll('#stage *')].filter(e => e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflow !== 'visible').map(e => e.id || e.className).slice(0, 5)"
        )
        fits = page.evaluate("() => document.documentElement.scrollHeight <= innerHeight + 1")
        print(i + 1, "fits" if fits else "TALLER THAN VIEWPORT", overflow)
    print("errors", errors)
    browser.close()
