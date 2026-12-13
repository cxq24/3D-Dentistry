// All assets come from this deployment, or from the self-contained offline HTML.
self.onmessage = async ({ data: { pixels, w, h, files } }) => {
  try {
    const path = (name) => files?.[name] || "./depth/" + name;
    let loaded = 0,
      percent = 0;
    async function load(name, size) {
      const res = await fetch(path(name));
      if (!res.ok) throw Error("Download failed: " + name);
      const bytes = new Uint8Array(size);
      const reader = res.body.getReader();
      let offset = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        bytes.set(value, offset);
        offset += value.length;
        loaded += value.length;
        const progress = Math.floor((loaded * 100) / 39164342);
        if (progress !== percent)
          self.postMessage({ progress: (percent = progress) });
      }
      if (offset !== size) throw Error("Incomplete " + name);
      return bytes;
    }
    const [ort, wasm, a, b] = await Promise.all([
      import(path("ort-1.23.2.mjs")),
      load("ort-1.23.2.wasm", 11905541),
      load("da2s-fcf51f1b-a.bin", 14000000),
      load("da2s-fcf51f1b-b.bin", 13258801),
    ]);
    self.postMessage({ computing: true });
    ort.env.wasm.numThreads = 1;
    if (files) {
      // A data URL cannot resolve Emscripten’s relative WASM path.
      ort.env.wasm.wasmPaths = {
        mjs: files.glue,
        wasm: URL.createObjectURL(
          new Blob([wasm], { type: "application/wasm" }),
        ),
      };
    } else {
      ort.env.wasm.wasmBinary = wasm;
    }
    const model = new Uint8Array(a.length + b.length);
    model.set(a);
    model.set(b, a.length);
    const session = await ort.InferenceSession.create(model, {
      executionProviders: ["wasm"],
    });
    const input = new Float32Array(3 * w * h);
    for (let c = 0; c < 3; c++) {
      const mean = [0.485, 0.456, 0.406][c],
        std = [0.229, 0.224, 0.225][c];
      for (let i = 0; i < w * h; i++)
        input[c * w * h + i] = (pixels[4 * i + c] / 255 - mean) / std;
    }
    const result = await session.run({
      pixel_values: new ort.Tensor("float32", input, [1, 3, h, w]),
    });
    const depth = result.predicted_depth.data.slice();
    if (depth.length !== w * h || !depth.every(Number.isFinite))
      throw Error("Invalid depth");
    self.postMessage({ depth }, [depth.buffer]);
  } catch (error) {
    self.postMessage({ error: String(error) });
  }
};
