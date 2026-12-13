"""Use a synthetic camera and local dental illustrations. No physical phone required."""
import base64, shutil, sys, time
from playwright.sync_api import sync_playwright

url=sys.argv[1] if len(sys.argv)>1 else "http://127.0.0.1:4176/"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    t=b.new_page(viewport=dict(width=390,height=844),has_touch=True)
    t.set_default_timeout(45000)
    errors=[]
    requests=[]
    t.on("pageerror",lambda e: errors.append(str(e)))
    t.on("console",lambda m:print(m.text[:300]) if m.type in ['warning','error'] else None)
    t.on("request",lambda r:requests.append(r.url))
    if url=="offline":
        t.context.set_offline(True)
        t.route("https://offline.test/",lambda route:route.fulfill(path="artifacts/dentistry-offline.html"))
        t.goto("https://offline.test/")
    else:
        t.goto(url,wait_until="domcontentloaded")
    t.wait_for_selector("#status[hidden]",state="attached")
    title=t.inner_text("h1")
    t.evaluate("""async()=>{
      const c=document.createElement('canvas');c.width=480;c.height=400
      const ctx=c.getContext('2d'), img=new Image()
      img.src=globalThis.dentalFiles?.["ref-2f69d7b59c3e4a6a8bcae041bd8e591b.webp"] || "/ref-2f69d7b59c3e4a6a8bcae041bd8e591b.webp"
      await img.decode()
      Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:async()=>{
        window.cam=c.captureStream(6)
        const timer=setInterval(()=>{
          ctx.fillStyle='#dee7eb';ctx.fillRect(0,0,480,400)
          ctx.drawImage(img,0,65,480,270)
          if(!cam.active)clearInterval(timer)
        },80)
        return cam
      }}})
    }""")
    t.tap("#scan"); t.tap("#photoMode")
    t.wait_for_selector("#snap:enabled")
    assert not any('/depth/' in r for r in requests)
    t.screenshot(path="/tmp/scan-camera.png")
    start=time.monotonic()
    t.tap("#snap")
    t.wait_for_selector('#photoViewport canvas')
    print('Preview',round(time.monotonic()-start,2))
    assert t.evaluate("!cam.active")
    def ready():
        t.wait_for_selector('#photoViewport:is([data-state=ready],[data-state=fallback])')
        print(t.inner_text('#depthStatus'),round(time.monotonic()-start,2))
        assert t.get_attribute('#photoViewport','data-state')=='ready'
        assert t.inner_text("h1")==title
    ready()
    t.tap("#near")
    assert t.get_attribute("#near","aria-pressed")=="true"
    t.tap("#tilt")
    t.screenshot(path="/tmp/scan-depth.png")
    projected=t.locator('#photoViewport').screenshot()
    t.locator('#strength').fill('0')
    assert projected != t.locator('#photoViewport').screenshot()
    t.tap('#front')
    start=time.monotonic()
    t.locator('input[type=file]').set_input_files('public/molar.webp')
    t.wait_for_function('document.querySelector("#strength").value==="90"')
    ready()
    t.screenshot(path="/tmp/scan-molar.png")
    t.tap('#again')
    t.wait_for_selector('#snap:enabled')
    t.tap('#close')
    t.wait_for_function('!cam.active')
    if url.startswith('http://127.'):
        t.route('**/depth/*.bin',lambda r:r.abort())
        t.tap("#scan"); t.tap("#photoMode")
        t.locator('input[type=file]').set_input_files(dict(name='bad.jpg',mimeType='image/jpeg',buffer=b'bad'))
        t.wait_for_function('document.querySelector("#msg").textContent.includes("无法读取")')
        t.locator('input[type=file]').set_input_files('public/canine.webp')
        t.wait_for_selector('#photoViewport[data-state=fallback]')
        t.unroute('**/depth/*.bin')
        t.tap('#depthStatus button')
        ready()
    if t.locator('dialog').is_visible():
        t.tap('#close')
    assert not any("sketchfab.com/" in r for r in requests)
    if url!="offline":
        t.tap('#cards'); t.tap('#toCodes')
        t.wait_for_selector('#sheet img')
        code=t.locator("#sheet>div").nth(2).locator('img').nth(1).get_attribute("src")
        t.tap('#close')
        t.tap('#scan')
        t.tap('#qrMode')
        t.locator("input[type=file]").set_input_files({"name":"code.png","mimeType":"image/png","buffer":base64.b64decode(code.split(",")[1])})
        t.wait_for_function('document.querySelector("h1").textContent==="上颌尖牙"')
        t.wait_for_selector("dialog",state="hidden")
        print("QR opens the requested card only in code mode")
    assert not errors,errors
    print('Photo capture, depth, controls and cleanup passed')
    b.close()
