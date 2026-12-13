"""Render database thumbnails with the same camera and geometry as the viewer."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import base64, json, sys, shutil

with sync_playwright() as p:
    b=p.chromium.launch(executable_path=shutil.which("chromium"),args=["--enable-unsafe-swiftshader","--use-angle=swiftshader"])
    t=b.new_page(viewport={"width":500,"height":650})
    t.goto(sys.argv[1],wait_until="domcontentloaded")
    t.evaluate("""async ()=>{
        const {createViewer}=await import('/viewer.js')
        const host=document.createElement('div')
        host.style='width:300px;height:300px'
        document.body.append(host)
        window.atlasViewer=createViewer(host,()=>{})
    }""")
    for item in json.loads(Path('atlas.json').read_text()):
        data=t.evaluate("""async item=>{
           const v=atlasViewer;
           const bytes=await (await fetch('/models/'+item.id+'.glb')).arrayBuffer()
           await v.load(item.id,bytes,()=>true,item)
           v.camera.position.sub(v.orbit.target).setLength(8.75).add(v.orbit.target)
           v.orbit.update()
           v.paint({study:false, colors:{enamel:'#fff8e5'}})
           return v.renderer.domElement.toDataURL('image/webp',.96)
        }""",item)
        Path('public/'+item['id']+'.webp').write_bytes(base64.b64decode(data.split(',')[1]))
    b.close()
