import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
const $ = (s) => document.querySelector(s);

// DINOv2 uses 14px patches. Preserve the texture aspect ratio independently.
function sample(image) {
  const scale = 294 / Math.max(image.width, image.height);
  const dim = (n) => 14 * Math.max(6, Math.round((n * scale) / 14));
  const w = dim(image.width),
    h = dim(image.height);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#c4dcdf";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(image, 0, 0, w, h);
  return { pixels: ctx.getImageData(0, 0, w, h).data, w, h };
}
function smooth(values, w, h, rounds) {
  const tmp = new Float32Array(values.length);
  for (let round = 0; round < rounds; round++) {
    for (let i = 0; i < values.length; i++) {
      const x = i % w;
      tmp[i] =
        (values[x ? i - 1 : i] +
          2 * values[i] +
          values[x < w - 1 ? i + 1 : i]) *
        0.25;
    }
    for (let i = 0; i < values.length; i++) {
      values[i] =
        (tmp[i >= w ? i - w : i] +
          2 * tmp[i] +
          tmp[i < values.length - w ? i + w : i]) *
        0.25;
    }
  }
  return values;
}
function normalize(depth, w, h) {
  const sorted = depth.slice().sort();
  const low = sorted[Math.floor(sorted.length * 0.01)],
    high = sorted[Math.floor(sorted.length * 0.99)];
  if (high - low < 1e-5) throw Error("No depth variation");
  return smooth(
    depth.map((z) => T.MathUtils.clamp((z - low) / (high - low), 0, 1) - 0.5),
    w,
    h,
    4,
  );
}
// Limit gradients at depth discontinuities so background pixels do not
// form jagged vertical walls where the silhouette meets the backdrop.
function softenEdges(source, w, h) {
  const z = source.slice();
  const step = 6 / Math.max(w, h);
  for (let i = 0; i < z.length; i++) {
    if (i % w) z[i] = Math.max(z[i], z[i - 1] - step);
    if (i >= w) z[i] = Math.max(z[i], z[i - w] - step);
  }
  for (let i = z.length - 1; i >= 0; i--) {
    if ((i + 1) % w) z[i] = Math.max(z[i], z[i + 1] - step);
    if (i < z.length - w) z[i] = Math.max(z[i], z[i + w] - step);
  }
  return smooth(z, w, h, 3);
}
// Suppress disconnected corners (e.g. a book edge) when focusing on the centre.
function foreground(raw, w, h) {
  const mask = raw.map((z) => T.MathUtils.smoothstep(z, -0.12, 0.02));
  const seen = new Uint8Array(w * h),
    stack = [];
  function add(i) {
    if (!seen[i] && mask[i] > 0.15) {
      seen[i] = 1;
      stack.push(i);
    }
  }
  for (let y = Math.floor(h * 0.3); y < h * 0.7; y++) {
    for (let x = Math.floor(w * 0.3); x < w * 0.7; x++) add(y * w + x);
  }
  if (!stack.length) return mask;
  while (stack.length) {
    const i = stack.pop();
    if (i % w) add(i - 1);
    if ((i + 1) % w) add(i + 1);
    if (i >= w) add(i - w);
    if (i < mask.length - w) add(i + w);
  }
  return mask.map((v, i) => (seen[i] ? v : 0));
}
export function showPhoto(image) {
  const host = $("#photoViewport"),
    status = $("#depthStatus"),
    slider = $("#strength");
  const { w, h, pixels } = sample(image);
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  host.replaceChildren(renderer.domElement);
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 20);
  const width = image.width / Math.max(image.width, image.height),
    height = image.height / Math.max(image.width, image.height);
  const geometry = new T.PlaneGeometry(width, height, w - 1, h - 1);
  const texture = new T.CanvasTexture(image);
  texture.colorSpace = T.SRGBColorSpace;
  const material = new T.MeshLambertMaterial({
    map: texture,
    side: T.DoubleSide,
    transparent: true,
    vertexColors: true,
    alphaTest: 0.15,
  });
  const colors = new T.BufferAttribute(new Float32Array(4 * w * h).fill(1), 4);
  geometry.setAttribute("color", colors);
  const mesh = new T.Mesh(geometry, material);
  scene.add(mesh);
  const key = new T.DirectionalLight(0xffffff, 1.05);
  key.position.set(-1, 1, 1.6);
  scene.add(new T.AmbientLight(0xffffff, Math.PI - 0.79), key);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.minAzimuthAngle = -1.06;
  controls.maxAzimuthAngle = 1.06;
  controls.minPolarAngle = 0.65;
  controls.maxPolarAngle = Math.PI - 0.65;
  controls.minZoom = 0.7;
  controls.maxZoom = 5;
  const draw = () => renderer.render(scene, camera);
  controls.addEventListener("change", draw);
  let focused = false;
  const bounds = new T.Box3();
  function view(angle) {
    controls.target.set(0, 0, 0);
    camera.position.set(3 * Math.sin(angle), 0, 3 * Math.cos(angle));
    camera.zoom = 1;
    if (focused) {
      const extent = bounds.getSize(new T.Vector3());
      bounds.getCenter(controls.target);
      camera.position.add(controls.target);
      camera.zoom = Math.min(
        4,
        Math.max(
          1,
          0.88 *
            Math.min(
              (2 * camera.right) / extent.x,
              (2 * camera.top) / extent.y,
            ),
        ),
      );
    }
    camera.updateProjectionMatrix();
    controls.update();
    draw();
  }
  $("#front").onclick = () => view(0);
  $("#tilt").onclick = () => view(0.54);
  const observer = new ResizeObserver(resize);
  function resize() {
    const cw = host.clientWidth,
      ch = host.clientHeight;
    if (!cw || !ch) return;
    const factor = Math.max(width / cw, height / ch) * 0.55;
    camera.left = -cw * factor;
    camera.right = cw * factor;
    camera.top = ch * factor;
    camera.bottom = -ch * factor;
    camera.updateProjectionMatrix();
    renderer.setSize(cw, ch, false);
    draw();
  }
  observer.observe(host);
  // Immediate, clearly labelled luminance emboss until the depth network is ready.
  let relief = smooth(
    Float32Array.from(
      { length: w * h },
      (_, i) =>
        (0.3 * pixels[i * 4] +
          0.59 * pixels[i * 4 + 1] +
          0.11 * pixels[i * 4 + 2] -
          128) /
        510,
    ),
    w,
    h,
    12,
  );
  function reshape() {
    const pos = geometry.attributes.position;
    const strength = Number(slider.value) * 0.002 * Math.min(width, height);
    for (let i = 0; i < pos.count; i++) pos.setZ(i, relief[i] * strength);
    pos.needsUpdate = true;
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    draw();
  }
  function enableFocus(raw) {
    const toggle = $("#near"),
      mask = foreground(raw, w, h);
    // Only hide distant pixels on request. This is a depth cutoff, not a tissue label.
    toggle.disabled = false;
    toggle.onclick = () => {
      focused = !focused;
      bounds.makeEmpty();
      const p = new T.Vector3();
      for (let i = 0; i < raw.length; i++) {
        const opacity = focused ? mask[i] : 1;
        colors.setW(i, opacity);
        if (opacity > 0.2)
          bounds.expandByPoint(
            p.fromBufferAttribute(geometry.attributes.position, i),
          );
      }
      colors.needsUpdate = true;
      toggle.setAttribute("aria-pressed", String(focused));
      toggle.textContent = focused ? "全图" : "去远景";
      view(0.32);
    };
  }
  slider.disabled = false;
  slider.oninput = reshape;
  resize();
  view(0.34);
  reshape();
  let worker, timeout, blob;
  const files = globalThis.dentalFiles?.depth;
  function cancel() {
    clearTimeout(timeout);
    worker?.terminate();
    worker = null;
    if (blob) URL.revokeObjectURL(blob);
    blob = null;
  }
  function fallback(err) {
    console.warn("Depth unavailable", err);
    cancel();
    host.dataset.state = "fallback";
    status.textContent = "深度估计未完成，当前仅为明暗浮雕。";
    const retry = document.createElement("button");
    retry.textContent = "重试";
    retry.onclick = run;
    status.append(retry);
  }
  function deadline(ms) {
    clearTimeout(timeout);
    timeout = setTimeout(() => fallback("timeout"), ms);
  }
  function run() {
    host.dataset.state = "preview";
    status.textContent = "明暗浮雕预览 · 正在加载深度模型…";
    try {
      if (files)
        blob = URL.createObjectURL(
          new Blob([globalThis.dentalFiles.worker], {
            type: "text/javascript",
          }),
        );
      worker = new Worker(blob || "/depth-worker-v1.js");
      worker.onerror = (e) => {
        e.preventDefault();
        fallback(e.message);
      };
      worker.onmessage = ({ data }) => {
        if (data.error) return fallback(data.error);
        if (data.depth) {
          try {
            const raw = normalize(data.depth, w, h);
            relief = softenEdges(raw, w, h);
            enableFocus(raw);
            reshape();
          } catch (e) {
            return fallback(e);
          }
          cancel();
          host.dataset.state = "ready";
          status.textContent = "单图深度估计完成 · 可拖动查看立体效果";
        } else if (data.computing) {
          status.textContent = "明暗浮雕预览 · 正在本机估计深度…";
          deadline(30000);
        } else {
          status.textContent =
            "明暗浮雕预览 · 加载深度模型 " + data.progress + "%";
          deadline(20000);
        }
      };
      deadline(20000);
      worker.postMessage({ pixels, w, h, files });
    } catch (error) {
      fallback(error);
    }
  }
  run();
  return () => {
    cancel();
    observer.disconnect();
    controls.dispose();
    geometry.dispose();
    material.dispose();
    texture.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  };
}
