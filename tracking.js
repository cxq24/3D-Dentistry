// MindAR matches registered pictures to a stable local ID, with no patient inference.
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import lessons from "./lessons.json";

const dbName = "dentistry-targets-v1";
function store(mode, action) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(dbName, 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore("lessons", { keyPath: "id" });
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction("lessons", mode);
      const result = action(tx.objectStore("lessons"));
      tx.oncomplete = () => {
        db.close();
        resolve(result.result);
      };
      tx.onabort = () => {
        db.close();
        reject(tx.error);
      };
    };
  });
}
export const customTargets = () => store("readonly", (s) => s.getAll());
export const deleteTarget = (id) => store("readwrite", (s) => s.delete(id));
const lib = async () => {
  const path =
    globalThis.dentalFiles?.mindar ||
    new URL("/mindar/mindar-image.prod.js", location.href).href;
  return import(/* @vite-ignore */ path);
};
export async function registerImage(id, img, progress, active) {
  const { Compiler } = await lib();
  const compiler = new Compiler();
  const canvas = document.createElement("canvas");
  const w = img.naturalWidth,
    h = img.naturalHeight;
  if (Math.min(w, h) < 160 || Math.max(w, h) > Math.min(w, h) * 2.5)
    throw Error("请裁成比例接近方形、短边至少 160 像素的图片。");
  const scale = Math.min(1, 480 / Math.max(w, h));
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const [result] = await compiler.compileImageTargets([canvas], progress);
  if (!active()) return;
  const { maximaPoints, minimaPoints } = result.matchingData[0];
  if (
    maximaPoints.length + minimaPoints.length < 32 ||
    result.trackingData[0].points.length < 8
  )
    throw Error("图片特征不足，请选择细节丰富、背景有辨识度的教材图。");
  await store("readwrite", (s) => s.put({ id, bytes: compiler.exportData() }));
}
async function resources() {
  const [{ Controller, Compiler }, base, custom] = await Promise.all([
    lib(),
    fetch(globalThis.dentalFiles?.targets || "/lessons/atlas-v1.mind").then(
      (r) => {
        if (!r.ok) throw Error("targets");
        return r.arrayBuffer();
      },
    ),
    customTargets().catch(() => []),
  ]);
  if (!custom.length) return { Controller, bytes: base, items: lessons };
  const compiler = new Compiler();
  const list = compiler.importData(base);
  for (const item of custom)
    list.push(...new Compiler().importData(item.bytes));
  compiler.data = list;
  return {
    Controller,
    bytes: compiler.exportData(),
    items: [...lessons, ...custom],
  };
}
function release(controller) {
  controller.stopProcessVideo();
  controller.onUpdate = null;
  controller.worker.terminate();
  // MindAR 1.2.5 keeps reusable detector tensors beyond stopProcessVideo().
  for (const group of Object.values(
    controller.cropDetector.detector.tensorCaches,
  ))
    for (const tensor of Object.values(group)) tensor.dispose?.();
  for (const key of [
    "featurePointsListT",
    "imagePixelsListT",
    "imagePropertiesListT",
  ])
    for (const tensor of controller.tracker?.[key] || []) tensor.dispose();
}
export async function matchStill(image) {
  const { Controller, bytes, items } = await resources();
  // Centre the complete page inside the detector's 256px central crop.
  const frame = document.createElement("canvas");
  frame.width = 400;
  frame.height = 398;
  const ctx = frame.getContext("2d");
  const c = new Controller({ inputWidth: 400, inputHeight: 398 });
  try {
    c.addImageTargetsFromBuffer(bytes);
    for (const size of [250, 370]) {
      const scale = size / Math.max(image.width, image.height);
      const w = image.width * scale,
        h = image.height * scale;
      ctx.fillStyle = "#eceff1";
      ctx.fillRect(0, 0, 400, 398);
      ctx.drawImage(image, 200 - w / 2, 199 - h / 2, w, h);
      const { featurePoints } = await c.detect(frame);
      const { targetIndex } = await c._workerMatch(
        featurePoints,
        items.map((_, i) => i),
      );
      if (targetIndex >= 0) return items[targetIndex].id;
    }
    return null;
  } finally {
    release(c);
  }
}

export async function trackVideo({ video, valid, found, report, read }) {
  const { Controller, bytes, items } = await resources();
  if (!valid()) return;
  const factor = Math.min(
    1,
    720 / Math.max(video.videoWidth, video.videoHeight),
  );
  const w = Math.round(video.videoWidth * factor),
    h = Math.round(video.videoHeight * factor);
  video.width = w;
  video.height = h === w ? h - 1 : h;
  const c = new Controller({
    inputWidth: video.width,
    inputHeight: video.height,
    warmupTolerance: 1,
    missTolerance: 3,
  });
  let renderer,
    active = -1,
    closed = false;
  const abort = new AbortController();
  const scene = new T.Scene(),
    camera = new T.Camera(),
    pivot = new T.Group();
  pivot.matrixAutoUpdate = false;
  const meshes = new Map();
  function dispose() {
    if (closed) return;
    closed = true;
    abort.abort();
    release(c);
    for (const mesh of meshes.values())
      mesh.traverse((o) => {
        if (o.isMesh) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
    if (renderer) {
      renderer.domElement.remove();
      renderer.dispose();
      renderer.forceContextLoss();
    }
  }
  try {
    const { dimensions } = c.addImageTargetsFromBuffer(bytes);
    camera.projectionMatrix.fromArray(c.getProjectionMatrix());
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    const light = new T.DirectionalLight(0xffffff, 2.1);
    light.position.set(1, 1, 3);
    scene.add(pivot, light, new T.HemisphereLight(0xffffff, 0xc8dfe8, 1.8));
    renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(video.width, video.height, false);
    renderer.domElement.className = "arOverlay";
    video.after(renderer.domElement);
    const loader = new GLTFLoader();
    async function attach(i) {
      const id = items[i].id;
      if (!meshes.has(id)) {
        const buffer = await read(id, abort.signal);
        if (closed) return;
        const model = (await loader.parseAsync(buffer, "")).scene;
        if (closed) return;
        model.traverse((o) => {
          if (!o.isMesh) return;
          o.material.dispose();
          o.material = new T.MeshStandardMaterial({
            color: o.name.startsWith("FJ")
              ? id.endsWith("Gum")
                ? 0xd17178
                : 0xcfbc9d
              : 0xfff2d5,
            roughness: 0.51,
            side: T.DoubleSide,
          });
        });
        model.scale.setScalar(0.18);
        model.position.z = 0.08;
        model.rotation.y = 0.38;
        meshes.set(id, model);
      }
      if (active === i && !closed) {
        pivot.clear();
        pivot.add(meshes.get(id));
        renderer.render(scene, camera);
      }
    }
    c.onUpdate = ({ type, targetIndex: i, worldMatrix }) => {
      if (closed || !valid() || type !== "updateMatrix") return;
      if (!worldMatrix) {
        if (active === i) {
          pivot.clear();
          renderer.clear();
          active = -1;
          found(null);
        }
        return;
      }
      const [a, b] = dimensions[i];
      pivot.matrix
        .fromArray(worldMatrix)
        .multiply(new T.Matrix4().makeTranslation(a / 2, b / 2, 0))
        .scale(new T.Vector3(a, a, a));
      pivot.matrixWorldNeedsUpdate = true;
      if (i !== active) {
        active = i;
        pivot.clear();
        found(items[i].id);
        attach(i).catch(() => {
          if (!closed) report("叠加加载失败，可点下方按钮打开模型。");
        });
      }
      if (pivot.children.length)
        pivot.children[0].rotation.y =
          0.5 + 0.4 * Math.sin(performance.now() / 950);
      renderer.render(scene, camera);
    };
    c.processVideo(video);
    return dispose;
  } catch (err) {
    dispose();
    throw err;
  }
}
