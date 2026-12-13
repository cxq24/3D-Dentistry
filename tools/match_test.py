"""Use generated dental targets on a simulated phone. No camera photos leave the device."""
import shutil,sys,time,json
from pathlib import Path
from playwright.sync_api import sync_playwright

url=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:4382/'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    t=b.new_page(viewport=dict(width=390,height=844),has_touch=True)
    t.set_default_timeout(30000)
    errors=[];requests=[]
    t.on('pageerror',lambda m:(errors.append(str(m)),print('error',str(m)[:280])))
    t.on('console',lambda m: print(m.type,m.text[:150]) if m.type=='error' else None)
    t.on('request',lambda r:requests.append(r.url))
    if url=='offline':
        t.context.set_offline(True)
        t.route("https://offline.test/",lambda r:r.fulfill(path="artifacts/dentistry-offline.html"))
        t.goto('https://offline.test/',timeout=100000)
    else:
        t.goto(url,wait_until='domcontentloaded')
    t.wait_for_selector('#status[hidden]',state='attached')
    t.screenshot(path='/tmp/unified-main.png')
    t.evaluate("""async ()=>{
        const c=document.createElement('canvas');c.width=620;c.height=500;
        const ctx=c.getContext('2d');
        let img;
        window.changeTarget=async name=>{
            const next=new Image();
            next.src=globalThis.dentalFiles?.['lessons/'+name+'.webp']||'/lessons/'+name+'.webp'
            await next.decode(); img=next
        }
        await changeTarget('fdi21')
        let angle=.09;
        const draw=()=>{
            ctx.fillStyle='#e4ded4'; ctx.fillRect(0,0,620,500)
            ctx.save();ctx.translate(310,250);ctx.rotate(angle)
            ctx.drawImage(img,-246,-197,492,394);ctx.restore();
        }
        Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:async()=>{
          window.cam=c.captureStream(10);const timer=setInterval(()=>{draw();if(!cam.active)clearInterval(timer)},80)
          return cam
        }}})
    }""")
    start=time.monotonic()
    t.tap('#scan')
    try:
        t.wait_for_function('document.querySelector("#msg").textContent.includes("上颌左中切牙")')
        print("Matched 21 in", round(time.monotonic()-start,1))
        t.wait_for_timeout(650)
        t.screenshot(path='/tmp/mindar-test.png')
        t.evaluate("()=>changeTarget('fdi36')")
        t.wait_for_function('document.querySelector("#msg").textContent.includes("下颌左第一磨牙")')
        t.tap('#snap')
        t.wait_for_selector('#status[hidden]',state='attached')
        assert t.evaluate('!cam.active') and 'FDI 36' in t.inner_text('#origin')
        assert not any('/depth/' in path for path in requests)
        print("Live tracking switched to 36 and released camera")
    except Exception:
        print(t.inner_text('#content'));t.screenshot(path='/tmp/failar.png');raise
    t.evaluate("()=>{navigator.mediaDevices.getUserMedia=async()=>{throw Error('denied')}}")
    for item in json.loads(Path('lessons.json').read_text()):
        t.tap('#scan')
        t.wait_for_selector('#capture',state='hidden')
        t.locator("input[type=file]").set_input_files('public/lessons/'+item['id']+'.webp')
        t.wait_for_selector('dialog',state='hidden')
        t.wait_for_selector('#status[hidden]',state='attached')
        print(item['id'],t.inner_text('h1'))
        assert t.inner_text('h1')==item['name']
    t.tap('#scan')
    t.wait_for_selector('#capture',state='hidden')
    blank=t.evaluate("""()=>{const c=document.createElement('canvas');c.width=c.height=450;return c.toDataURL()}""")
    import base64
    t.locator("input[type=file]").set_input_files(dict(name='blank.png',mimeType='image/png',buffer=base64.b64decode(blank.split(',')[1])))
    t.wait_for_function('document.querySelector("#msg").textContent.includes("没有匹配")')
    print("Unrelated input rejected")
    if url!="offline":
        t.tap('#register')
        t.wait_for_selector('#addTarget:enabled')
        t.select_option('#linkModel','fdi21')
        # Generate an independent test slide with an existing rendered model.
        slide=t.evaluate("""async()=>{const canvas=document.createElement('canvas');canvas.width=500;canvas.height=425;
         const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,500,425)
         const im=new Image();im.src='/fdi21.webp';await im.decode();ctx.drawImage(im,30,15,380,380)
         ctx.fillStyle='#055465';ctx.font='bold 26px Arial';ctx.fillText('21 - Maxillary central incisor',22,47);
         for(let i=0;i<6;i++)ctx.fillText(['M','D','11','21','Incisor','Crown'][i],i%2?360:65,100+i*54);
         return canvas.toDataURL()}""")
        pic=dict(name='lecture.png',mimeType='image/png',buffer=base64.b64decode(slide.split(',')[1]))
        t.locator('#linkFile').set_input_files(pic)
        t.wait_for_function('document.querySelector("#msg").textContent.includes("已登记")')
        t.tap('#resume')
        t.wait_for_selector('#capture',state='hidden')
        t.locator('input[type=file]').set_input_files(pic)
        t.wait_for_selector('dialog',state='hidden')
        assert '21' in t.inner_text('#origin')
        t.tap('#scan');t.tap('#register');t.tap('#registered button')
        t.wait_for_selector('#registered button',state='detached')
        t.tap('#close')
        print('Teacher target registration, match and deletion passed')
    assert not errors,errors
    b.close()
