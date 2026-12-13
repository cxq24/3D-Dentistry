"""Exercise the release in Chromium, with all HTTPS requests intercepted locally."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlsplit
import base64
import shutil

def respond(route):
    path = urlsplit(route.request.url).path.lstrip("/") or "index.html"
    asset = Path("dist") / path
    if asset.is_file():
        route.fulfill(path=asset)
    else:
        route.fulfill(status=404, body="")

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=shutil.which("chromium"),args=["--enable-unsafe-swiftshader","--use-angle=swiftshader"])
    t = browser.new_page(viewport={"width":1380,"height":940}, has_touch=True)
    t.set_default_timeout(45000)
    errors = []
    t.on("pageerror",lambda e:errors.append(str(e)))
    t.route("**/*", respond)
    t.goto("https://atlas.test")
    def loaded():
        t.wait_for_selector("#status[hidden]",state="attached")
        t.wait_for_function('Array.from(document.images).every(img=>img.complete&&img.naturalWidth>0)')
    loaded()
    assert t.title().startswith("齿镜 3D") and "".join(t.inner_text(".brand").split())=="齿镜3D"
    assert t.get_attribute('link[rel="icon"][sizes="any"]', "href") == t.get_attribute(".brand img", "src")
    assert t.locator("#tags button:visible").count()>=3
    t.screenshot(path="artifacts/desktop.png")
    print("Loaded desktop")
    t.click("#study")
    assert t.input_value("#enamel")=="#b1e5ff"
    t.click("#cut")
    t.click("#plus")
    assert t.inner_text("#scale")!="100%"
    t.click("#reset")
    assert t.inner_text("#scale")=="100%"
    t.locator("#layers button").first.click()
    assert t.locator(".layer.off").count()==1
    t.locator("#dentin").evaluate("e=>{e.value='#00ffff';e.dispatchEvent(new Event('input'))}")
    assert t.input_value("#dentin")=="#00ffff"
    t.click("#restore")
    assert t.input_value("#dentin")=="#ffca35"
    t.click("#cut")
    t.set_viewport_size({"width":390,"height":844})
    t.wait_for_timeout(650)
    t.screenshot(path="artifacts/mobile.png", full_page=True)
    assert t.evaluate("document.documentElement.scrollWidth<=390")
    t.click("#cards")
    loaded()
    assert t.locator("#targetSheet img").count()==6
    t.pdf(path="artifacts/lesson-cards.pdf",format="A4",print_background=True)
    t.click("#toCodes")
    t.wait_for_selector("#sheet")
    loaded()
    assert t.locator("#sheet>div").count()==26
    code = t.locator("#sheet>div").nth(2).locator("img").nth(1).get_attribute("src")
    t.pdf(path="artifacts/cards.pdf",format="A4",print_background=True)
    t.click("#close")
    t.click("#share")
    assert t.get_attribute("#content a[download]", "download")=="齿镜3D.png"
    qr=t.locator("#content img").get_attribute("src")
    assert len(qr)>1000
    t.click("#close")
    print("Controls and card generation passed")
    t.evaluate("""async code=>{
      const canvas=document.createElement("canvas"),img=new Image()
      img.src=code;await img.decode()
      canvas.width=canvas.height=400
      const ctx=canvas.getContext("2d")
      ctx.fillStyle="white";ctx.fillRect(0,0,400,400)
      window.testCamera=canvas.captureStream(5)
      navigator.mediaDevices.getUserMedia=async()=>{
        const timer=setInterval(()=>{
          ctx.drawImage(img,40,40,320,320)
          if(!testCamera.active) clearInterval(timer)
        },80)
        return testCamera
      }
    }""",code)
    t.tap("#scan")
    t.tap("#qrMode")
    t.wait_for_function('document.querySelector("h1").textContent==="上颌尖牙"')
    loaded()
    assert t.evaluate("!testCamera.active")
    print("Camera scan selected upper canine and released camera")
    t.evaluate("()=>{navigator.mediaDevices.getUserMedia=async()=>{throw Error('permission denied')}}")
    t.tap("#scan")
    t.tap("#qrMode")
    t.wait_for_selector("video", state="hidden")
    t.locator("input[type=file]").set_input_files({"name":"test.png","mimeType":"image/png","buffer":base64.b64decode(code.split(",")[1])})
    t.wait_for_selector("dialog",state="hidden")
    loaded()
    assert not errors,errors
    print("Gallery upload passed")
    t.close()
    t = browser.new_page(viewport={"width":1180,"height":830})
    t.on("pageerror",lambda e:errors.append(str(e)))
    t.context.set_offline(True)
    # Keep the large inline HTML below the browser protocol limit per message.
    # Stream one document with the network disabled, including the inline module.
    t.evaluate("() => { document.open() }")
    with Path("artifacts/dentistry-offline.html").open(encoding="utf-8") as offline:
        while chunk := offline.read(2 * 1024 * 1024):
            t.evaluate("chunk => document.write(chunk)", chunk)
    t.evaluate("() => document.close()")
    t.wait_for_function("typeof document.querySelector('#scan')?.onclick === 'function'", timeout=45000)
    loaded()
    assert t.locator("#gallery button").count()==100
    models=list(Path('public/models').glob('*.glb'))
    assert len(models)==102
    for file in models:
        t.evaluate("id=>{history.replaceState(null,'','#tooth='+id);window.dispatchEvent(new Event('hashchange'))}", file.stem)
        loaded()
        assert t.inner_text("h1") and not t.is_visible('#retry')
        if file.stem.startswith('fdi') or 'Arch' in file.stem:
            assert t.is_visible('#related button:text("看剖面")'),file.stem
    assert not errors,errors
    print("All 102 offline models loaded")
    browser.close()
