"""Run against a locally served release or public deployment. No real camera used."""
import sys
import shutil
from playwright.sync_api import sync_playwright

url=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:4176/'
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=shutil.which("chromium"),args=["--enable-unsafe-swiftshader","--use-angle=swiftshader"])
    t=browser.new_page(viewport=dict(width=390,height=844),has_touch=True)
    blocked,errors,requests=[],[],[]
    t.on('pageerror',lambda e: errors.append(str(e)))
    t.on('request',lambda req:requests.append(req.url))
    t.route("**/assets/viewer-*.js",lambda route:blocked.append(route))
    t.add_init_script("""Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:()=>new Promise(()=>{})}})""")
    t.goto(url+'#tooth=canine',wait_until='domcontentloaded')
    t.wait_for_function("!!document.querySelector('#scan').onclick")
    assert t.inner_text("h1")=="上颌尖牙" and t.inner_text("#origin")=="牙位 · FDI 13 / 23"
    t.tap('#scan')
    t.wait_for_selector('dialog[open] #pick',timeout=2500)
    assert blocked and t.is_visible('#status')
    print("Scanner opens with both 3D engine and camera permissions pending")
    t.tap('#close')
    blocked.pop().continue_()
    t.wait_for_selector('#status[hidden]',state='attached',timeout=40000)
    assert not any('molar.glb' in path for path in requests)
    t.tap('#expand')
    t.wait_for_selector('#stage.big.quiet')
    assert not t.is_visible('.bar') and not t.is_visible('#tags')
    t.tap('#scene')
    t.wait_for_selector('.bar')
    t.tap('#focusStyle')
    assert t.input_value('#enamel')=='#b1e5ff'
    t.tap('#focusCut')
    assert not t.is_checked('#cut')
    t.tap('#crown')
    t.tap('#reset')
    t.tap('#scene')
    t.wait_for_selector('#stage.quiet')
    t.tap('#expand')
    t.wait_for_selector('#stage:not(.big)')
    print('Direct link, full screen and tools passed')
    t.locator('#gallery button').first.tap()
    t.wait_for_selector('#status[hidden]',state='attached')
    t.locator('#gallery [data-id=fdi13]').tap()
    t.wait_for_selector('#status[hidden]',state='attached')
    t.tap('#related button:text("看剖面")')
    t.wait_for_selector('#status[hidden]',state='attached')
    assert len([p for p in requests if 'canine.glb' in p])==1
    t.locator('#gallery [data-id=fdi21]').tap()
    assert not any('sketchfab.com' in path for path in requests)
    t.route('https://sketchfab.com/**',lambda route:route.fulfill(status=200,body='test viewer'))
    t.tap('#related button:text("教学参考")')
    t.wait_for_selector("iframe")
    assert t.locator('iframe').get_attribute('src').startswith('https://sketchfab.com/models/')
    t.tap('#close')
    assert not errors,errors
    print('Cache reuse and opt-in embeds passed')
    browser.close()
