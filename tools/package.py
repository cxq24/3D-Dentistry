"""Bundle the static deployment and a standalone offline demonstration."""
import base64
import json
from pathlib import Path
import re
import shutil

dist = Path("dist")
out = Path("artifacts")
out.mkdir(exist_ok=True)
shutil.make_archive(str(out/"dentistry-pages"), "zip", dist)
files = {"worker": (dist/"depth-worker-v1.js").read_text(), "depth": {}}
files["depth"]["glue"] = "data:text/javascript;base64," + base64.b64encode(Path("node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs").read_bytes()).decode()
for file in (dist/"depth").iterdir():
    if file.suffix in [".wasm", ".bin", ".mjs"]:
        typ = "text/javascript" if file.suffix == ".mjs" else "application/octet-stream"
        files["depth"][file.name] = "data:" + typ + ";base64," + base64.b64encode(file.read_bytes()).decode()
for file in dist.rglob("*"):
    if file.suffix in [".glb", ".webp"]:
        typ = "image/webp" if file.suffix == ".webp" else "model/gltf-binary"
        files[file.name] = "data:" + typ + ";base64," + base64.b64encode(file.read_bytes()).decode()
dist = Path(".offline-build")
html = (dist/"index.html").read_text()
html = html.replace("/molar.webp", files["molar.webp"])
css, = (dist/"assets").glob("*.css")
js, = (dist/"assets").glob("*.js")
html = re.sub(r'<link [^>]+stylesheet[^>]*>', lambda _: "<style>"+css.read_text()+"</style>", html)
inline = "globalThis.dentalFiles="+json.dumps(files)+";\n"+js.read_text().replace("</script", "<\\/script")
html = re.sub(r'<script [^>]*src=[^>]*></script>', lambda _: '<script type="module">'+inline+'</script>', html)
html += "\n<!--"+("\n".join(p.read_text() for p in [Path("public/notices.txt"),*Path("public/depth").glob("*.txt")])).replace("--","- -")+"-->"
(out/"dentistry-offline.html").write_text(html)
