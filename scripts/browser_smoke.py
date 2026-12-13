"""Critical browser journeys. Pass the URL of an isolated seeded release build."""
from pathlib import Path
import os
import re
import sys
from playwright.sync_api import expect, sync_playwright


def smoke(url):
    with sync_playwright() as pw:
        options = {"args":["--enable-unsafe-swiftshader"]}
        if os.getenv("CHROMIUM_PATH"):
            options["executable_path"] = os.environ["CHROMIUM_PATH"]
        browser = pw.chromium.launch(**options)
        page = browser.new_page(reduced_motion="reduce", viewport={"width":1280,"height":850})
        page.set_default_timeout(30000)
        errors = []
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.goto(url, wait_until="domcontentloaded")
        expect(page.locator(".vehicle-card")).to_have_count(3)
        page.get_by_label("Make",exact=True).select_option("Ford")
        page.get_by_label("Search vehicles").fill("missing")
        expect(page.locator(".vehicle-card")).to_have_count(0)
        page.get_by_label("Search vehicles").fill("Mustang")
        page.locator(".vehicle-card").click()
        expect(page.get_by_text("Procedural concept preview")).to_be_visible()
        page.get_by_role("button",name=re.compile("Load detailed")).click()
        body=page.locator("[data-rendered-paint]")
        expect(body).to_have_count(1,timeout=90000)
        red=page.get_by_role("button",name=re.compile("Rapid Red",re.I))
        red.click()
        expect(red).to_have_attribute("aria-pressed","true")
        paint=page.evaluate("document.documentElement.style.getPropertyValue('--color-accent')")
        expect(body).to_have_attribute("data-rendered-paint",paint)
        page.get_by_role("button",name="Rear",exact=True).click()
        page.get_by_role("button",name="Use lightweight preview").click()
        page.get_by_role("button",name=re.compile("Dark Horse")).click()
        expect(page.get_by_role("button",name=re.compile("10.Speed",re.I))).to_be_disabled()
        expect(page.get_by_text("500",exact=True)).to_be_visible()
        initial_price=page.locator("aside").inner_text()
        page.reload(wait_until="domcontentloaded")
        expect(red).to_have_attribute("aria-pressed","true")
        assert page.locator("aside").inner_text()==initial_price
        page.get_by_role("button",name="Save Build").click()
        expect(page.get_by_text("Saved on this device and to the server.")).to_be_visible()
        saved=page.evaluate("JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>k.startsWith('configurauto.garage.'))))")
        page.get_by_label("Display name").fill("Browser Driver")
        page.get_by_label("Summary",exact=True).fill("Precise control through sweeping corners.")
        page.get_by_role("button",name="Post review").click()
        expect(page.get_by_text("Precise control through sweeping corners.")).to_be_visible()
        page.get_by_role("link",name="Review this build").click()
        expect(page.locator("input[type=file]")).to_have_count(0)
        page.get_by_label("Language").select_option("es")
        page.get_by_label("Review style").select_option("track")
        page.get_by_role("button",name="Create review").click()
        expect(page.locator(".transcript")).to_contain_text("500 caballos")
        expect(page.get_by_text("Concept vehicle on an illustrative set.")).to_be_visible()
        first=page.locator("section h2").inner_text()
        page.get_by_role("button",name="Create review").click()
        expect(page.locator("section h2")).not_to_have_text(first)
        expect(page.get_by_text(re.compile("Sample script"))).to_be_visible()
        page.get_by_role("link",name="Garage",exact=True).click()
        page.get_by_role("button",name="Rename").click()
        page.get_by_label("Build name").fill("Red GT")
        page.get_by_role("button",name="Save name").click()
        expect(page.get_by_role("heading",name="Red GT")).to_be_visible()
        page.get_by_role("link",name="Open / Edit").click()
        expect(red).to_have_attribute("aria-pressed","true")
        assert page.locator("aside").inner_text()==initial_price
        page.goto(url+"/build/"+saved["serverId"],wait_until="domcontentloaded")
        expect(red).to_have_attribute("aria-pressed","true")
        page.get_by_role("link",name="Garage",exact=True).click()
        page.get_by_role("button",name="Remove from garage").click()
        expect(page.get_by_text("Save a configuration to keep it in this browser.")).to_be_visible()
        page.get_by_role("link",name="Compare",exact=True).click()
        expect(page.locator("thead th")).to_have_count(4)
        page.get_by_role("button",name=re.compile("^Remove")).first.click()
        expect(page.locator("thead th")).to_have_count(3)
        page.get_by_label("Add vehicle").select_option(index=1)
        expect(page.locator("thead th")).to_have_count(4)
        page.get_by_role("link",name="Competition").click()
        for mode in ["drag","pull"]:
            page.get_by_label("Event",exact=True).select_option(mode)
            page.get_by_role("button",name="Start event").click()
            expect(page.get_by_role("status")).to_contain_text("wins",timeout=20000)
            winner=page.get_by_role("status").inner_text()
            page.get_by_role("button",name="Replay").click()
            expect(page.get_by_role("status")).to_have_text(winner,timeout=20000)
        page.set_viewport_size({"width":390,"height":844})
        page.get_by_role("link",name="Garage",exact=True).click()
        page.get_by_label("Search vehicles").focus()
        page.keyboard.press("Tab")
        expect(page.get_by_label("Make",exact=True)).to_be_focused()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.route("**/cars",lambda route:route.abort())
        page.reload(wait_until="domcontentloaded")
        expect(page.get_by_text(re.compile("API unavailable"))).to_be_visible()
        expect(page.locator(".vehicle-card")).to_have_count(3)
        assert not errors, errors
        browser.close()
        print("Chromium journeys passed: catalogue, 3D material, camera, fitment, specs, price, refresh, API/local/share restore, reviews, studio rotation, garage, compare, drag, pull, replay, keyboard, mobile, API failure.")


if __name__ == "__main__":
    smoke(sys.argv[1])
