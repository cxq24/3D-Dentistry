"""Render thumbnails and silhouette reference images with the actual viewer on Vite dev."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import base64, sys, shutil
out=Path(sys.argv[1])
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=shutil.which("chromium"),args=["--enable-unsafe-swiftshader","--use-angle=swiftshader"])
    t=b.new_page(viewport={"width":500,"height":650})
    t.goto("http://127.0.0.1:3183/")
    t.wait_for_selector('#status[hidden]',state='attached')
    t.evaluate("""async ()=>{
    const {createViewer}=await import('/viewer.js')
    const {tissues}=await import('/tissues.js')
    const host=document.createElement('div')
    host.style='width:300px;height:300px'
    document.body.append(host)
    window.v=createViewer(host,()=>{})
    window.paint={hidden:new Set(),study:false,colors:Object.fromEntries(Object.entries(tissues).map(([k,v])=>[k,v[2]]))}
    }""")
    for model in Path('public/models').glob('*.glb'):
        key=model.stem
        if key.startswith("fdi") or "Arch" in key: continue
        images=t.evaluate("""async key=>{
        const bytes=await (await fetch('/models/'+key+'.glb')).arrayBuffer()
        await v.load(key,bytes,()=>true)
        const images=[]
        for(const cut of [false,true]){
          for(const a of [.38,0,.92]){
            v.camera.position.set(Math.sin(a),.18,Math.cos(a)).setLength(9.25).add(v.orbit.target)
            v.orbit.update()
            v.paint({...paint,cut})
            images.push(v.renderer.domElement.toDataURL('image/webp',.96))
          }
        }
        return images
        }""",key)
        for i,data in enumerate(images):
            (out/(key+'-'+str(i)+'.webp')).write_bytes(base64.b64decode(data.split(',')[1]))
        print(key,flush=True)
    b.close()
