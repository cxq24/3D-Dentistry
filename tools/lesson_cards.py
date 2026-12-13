"""Render printable targets, then compile the exact published pixels with MindAR 1.2.5."""
import base64, json, shutil, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
dest=Path("public/lessons")
items=json.loads(Path("lessons.json").read_text())
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    page=browser.new_page()
    page.on('console',lambda m:print(m.type,m.text[:160],flush=True) if m.type in ['error','log'] else None)
    page.on('pageerror',lambda m:print(str(m)[:200],flush=True))
    page.goto(sys.argv[1])
    page.evaluate('document.body.replaceChildren()')
    for i,item in enumerate(items):
        image=page.evaluate("""async ([i,item])=>{
          const canvas=document.createElement('canvas');
          canvas.width=720;canvas.height=576;
          const c=canvas.getContext('2d'), navy='#123450',paper='#f7faf5';
          const accent=['#00796b','#285596','#a94624','#744481','#126879','#865613'][i];
          const img=new Image();img.src='/'+item.id+'.webp';await img.decode();
          let seed=(i+7)*34543;
          function rand(){seed=seed*16807%2147483647;return seed/2147483647}
          c.fillStyle=paper;c.fillRect(0,0,720,576);
          c.fillStyle=accent;c.fillRect(0,0,720,12);
          const text=(s,size,x,y,color=navy)=>{
            c.font='bold '+size+'px Arial, sans-serif';c.fillStyle=color;c.fillText(s,x,y);
          }
          text("齿境   /   "+item.en,23,32,54);
          text("0"+(i+1),24,653,54,accent);
          c.fillStyle=navy;c.fillRect(30,78,660,391);
          // Distributed non-repeating features also distinguish similarly shaped teeth.
          for(let y=0;y<8;y++)for(let x=0;x<14;x++){
            const u=56+x*46.6, v=105+y*47.8;
            if(Math.abs(u-360)<(i>=4?145:85) && Math.abs(v-270)<164)continue;
            c.save();c.translate(u+rand()*7,v+rand()*6);c.rotate(rand()*6.28);
            c.fillStyle=[paper,'#8ddbd0','#ffc57d','#69a4ba','#3c6b82'][Math.floor(rand()*5)];
            const r=6+rand()*12;
            switch(Math.floor(rand()*5)){
              case 0:c.beginPath();c.moveTo(-r,r);c.lineTo(0,-r);c.lineTo(r,r);c.fill();break;
              case 1:c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill();c.fillStyle=navy;c.fillRect(-r/2,-r/2,r,r);break;
              case 2:c.fillRect(-r,-r,2*r,2*r);c.fillStyle=navy;c.fillRect(-r/2,-r/2,1.5*r,1.5*r);break;
              case 3:c.fillRect(-r,-r/3,2*r,r*.66);c.fillRect(-r/3,-r,r*.66,2*r);break;
              default:c.fillRect(-r,-r,1.2*r,1.2*r);c.fillRect(.5*r,.5*r,.65*r,.65*r)
            }
            c.restore()
          }
          c.drawImage(img,155,68,410,410);
          c.fillStyle=accent;c.fillRect(30,488,90,66);
          text(item.code,39,49,535,paper);text(item.name,31,143,535);
          text(item.hint,20,510,533,accent);
          return canvas.toDataURL('image/webp',.96)
        }""",[i,item])
        (dest/(item["id"]+".webp")).write_bytes(base64.b64decode(image.split(',')[1]))
    packed=page.evaluate("""async items=>{
       const {Compiler}=await import('/mindar/mindar-image.prod.js')
       const compiler=new Compiler()
       const inputs=await Promise.all(items.map(async item=>{
         const img=new Image();img.src='/lessons/'+item.id+'.webp';await img.decode();
         const tile=document.createElement("canvas");tile.width=400;tile.height=236;tile.getContext("2d").drawImage(img,30,78,660,391,0,0,400,236);return tile;
       }))
       let progress=-1;
       await compiler.compileImageTargets(inputs,n=>{if(Math.floor(n/10)>progress)console.log('percent',10*(progress=Math.floor(n/10)))})
       const buf=compiler.exportData(),reader=new FileReader();
       return await new Promise(resolve=>{reader.onload=()=>resolve(reader.result);reader.readAsDataURL(new Blob([buf]))})
    }""",items)
    (dest/"atlas-v1.mind").write_bytes(base64.b64decode(packed.split(',')[1]))
    browser.close()
