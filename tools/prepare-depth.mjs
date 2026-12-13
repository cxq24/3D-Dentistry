// Fetch the pinned Apache-2.0 Small weights and split under the Pages asset size limit.
import {
  readFileSync,
  writeFileSync,
  existsSync,
  mkdirSync,
  copyFileSync,
} from "node:fs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
const sum = "fcf51f1b230362b28690bb9d1809bf0431f29cad20534e3f589bd7285547f20d";
const url =
  "https://huggingface.co/onnx-community/depth-anything-v2-small/resolve/4472b7362082ad9968fee890ca0f1e5aca36b93d/onnx/model_quantized.onnx";
const dir = "public/depth/";
mkdirSync(dir, { recursive: true });
const parts = ["da2s-fcf51f1b-a.bin", "da2s-fcf51f1b-b.bin"].map(
  (f) => dir + f,
);
const model = process.argv[2]
  ? readFileSync(process.argv[2])
  : parts.every((p) => existsSync(p))
    ? Buffer.concat(parts.map((p) => readFileSync(p)))
    : execFileSync("curl", ["-fsSL", url], { maxBuffer: 30 * 1024 * 1024 });
if (createHash("sha256").update(model).digest("hex") !== sum)
  throw Error("Depth Anything checksum mismatch");
writeFileSync(parts[0], model.subarray(0, 14000000));
writeFileSync(parts[1], model.subarray(14000000));
const runtime = "node_modules/onnxruntime-web/dist/";
copyFileSync(runtime + "ort.wasm.bundle.min.mjs", dir + "ort-1.23.2.mjs");
copyFileSync(runtime + "ort-wasm-simd-threaded.wasm", dir + "ort-1.23.2.wasm");
