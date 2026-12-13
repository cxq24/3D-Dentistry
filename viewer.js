import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

import { tissues } from "./tissues";
export function createViewer(host, onChange) {
  const renderer = new T.WebGLRenderer({
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: import.meta.env.DEV,
  });
  renderer.localClippingEnabled = true;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
  host.append(renderer.domElement);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(30, 1, 0.1, 100);
  const pmrem = new T.PMREMGenerator(renderer),
    room = new RoomEnvironment();
  scene.environment = pmrem.fromScene(room, 0.04, 0.1, 100, {
    size: 64,
  }).texture;
  room.dispose();
  pmrem.dispose();
  const sun = new T.DirectionalLight(0xfffaf2, 1.62);
  sun.position.set(-4, 6, 4);
  const rim = new T.DirectionalLight(0xe3f4ff, 1.55);
  rim.position.set(4, 3, -3);
  scene.add(sun, rim, new T.HemisphereLight(0xffffff, 0xffe7db, 0.25));
  camera.position.set(3, 2, 10);
  const orbit = new OrbitControls(camera, renderer.domElement);
  orbit.autoRotateSpeed = 1.6;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const cache = new Map();
  let group,
    base = 10,
    frame,
    lastTime,
    surface,
    materials = {};
  function render() {
    renderer.render(scene, camera);
    onChange(Math.round((100 * base) / orbit.getDistance()));
  }
  function frameLoop(time) {
    frame = null;
    orbit.update(Math.min(0.06, (time - lastTime) / 1000 || 0));
    lastTime = time;
    if (orbit.autoRotate) frame = requestAnimationFrame(frameLoop);
  }
  function spin(enabled) {
    orbit.autoRotate = enabled;
    if (enabled && !frame) frame = requestAnimationFrame(frameLoop);
  }
  function zoom(factor) {
    const offset = camera.position.clone().sub(orbit.target);
    camera.position.copy(orbit.target).addScaledVector(offset, factor);
    orbit.update();
  }
  function reset(view = "front") {
    const top = view === "top";
    const upper = surface?.jaw === "上颌";
    const arch = surface?.parts;
    orbit.target.set(0, top ? 0 : -0.16, 0);
    const direction = top
      ? [0, upper ? -1 : 1, 0.001]
      : view === "side"
        ? [1, 0.05, 0]
        : surface
          ? arch
            ? [
                "颌骨",
                "分区观察",
                "鼻腔与上颌",
                "软腭与咽",
                "舌骨与吞咽",
              ].includes(surface.topic)
              ? [0.27, upper ? -0.28 : 0.28, 1]
              : [0.18, !surface.jaw ? -0.03 : upper ? -1.05 : 1.05, 1]
            : [0.15, upper ? -0.09 : 0.09, 1]
          : [0.39, 0.22, 1];
    camera.position
      .set(...direction)
      .setLength(
        top
          ? Math.max(arch ? 8.9 : 5.7, (arch ? 8.9 : 5.7) / camera.aspect)
          : base,
      )
      .add(orbit.target);
    orbit.update();
  }
  function resize() {
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    const expanded = host.parentElement.classList.contains("big");
    const factor = orbit.getDistance() / base;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    // Reserve space for controls in the standard layout only.
    base = expanded
      ? Math.max(8.95, 5.24 / camera.aspect)
      : Math.max(9.7, (7.92 * h) / Math.max(1, h - 140), 5.75 / camera.aspect);
    if (surface?.parts) base = Math.max(base, 8.9 / camera.aspect);
    orbit.minDistance = base * 0.32;
    orbit.maxDistance = base * 1.85;
    camera.position
      .sub(orbit.target)
      .setLength(base * factor)
      .add(orbit.target);
    orbit.update();
    render();
  }
  orbit.addEventListener("change", render);
  new ResizeObserver(resize).observe(host);
  resize();

  async function prepare(id, bytes, atlas) {
    if (cache.has(id)) return cache.get(id);
    const data = (await loader.parseAsync(bytes, "")).scene;
    const mats = {};
    if (atlas) {
      const bounds = new T.Box3().setFromObject(data);
      const plane = new T.Plane(new T.Vector3(0, 0, -1), 0);
      data.userData.section = { plane, bounds };
      data.traverse((part) => {
        if (!part.isMesh) return;
        part.material.dispose();
        const key = !part.name.startsWith("FJ")
          ? "surface"
          : atlas.muscles?.includes(part.name)
            ? "muscle"
            : atlas.highlight && !atlas.highlight.includes(part.name)
              ? "bone"
              : "support";
        mats[key] ??= new T.MeshStandardMaterial({ side: T.DoubleSide });
        part.material = mats[key];
      });
      cache.set(id, { data, mats });
      return cache.get(id);
    }
    for (const key of Object.keys(tissues)) {
      mats[key] = new T.MeshStandardMaterial({ vertexColors: true });
      for (const mode of ["Full", "Cut"]) {
        const m = data.getObjectByName(key + mode);
        if (!m) continue;
        m.material.dispose();
        m.material = mats[key];
        const p = m.geometry.attributes.position;
        const colors = new Float32Array(p.count * 3);
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i),
            y = p.getY(i),
            z = p.getZ(i);
          const ridge =
            0.013 * Math.sin(39 * x + 7 * y + Math.sin(19 * z)) +
            0.01 * Math.cos(61 * y + 28 * z);
          const light =
            0.94 - 0.18 * Math.exp(-((y - 0.3) ** 2) / 0.14) + ridge;
          const face = mode === "Cut" && z > -0.005;
          colors[i * 3] = light;
          colors[i * 3 + 1] = light * (face ? 0.98 : 1);
          colors[i * 3 + 2] = light * (face ? 0.91 : 1);
        }
        m.geometry.setAttribute("color", new T.BufferAttribute(colors, 3));
      }
    }
    cache.set(id, { data, mats });
    return cache.get(id);
  }
  async function load(id, bytes, current, atlas) {
    const next = await prepare(id, bytes, atlas);
    if (!current()) return;
    if (group) scene.remove(group);
    surface = atlas;
    group = next.data;
    materials = next.mats;
    scene.add(group);
    resize();
    reset();
  }
  function paint({
    study,
    cut,
    colors,
    hidden,
    surfaceColor,
    supportColor,
    section,
    depth = 0,
  }) {
    if (!group) return;
    scene.environmentIntensity = study ? 0.27 : 0.39;
    sun.intensity = study ? 1.35 : 1.02;
    if (surface) {
      const { plane, bounds } = group.userData.section;
      plane.constant = T.MathUtils.lerp(
        bounds.min.z,
        bounds.max.z,
        0.5 + depth / 200,
      );
      for (const mat of Object.values(materials))
        mat.clippingPlanes = section && surface.parts ? [plane] : null;
      if (materials.bone) materials.bone.color.set("#d8c7ac");
      if (materials.muscle) materials.muscle.color.set("#b75b60");
      if (materials.support) {
        const gum = surface.topic === "牙龈";
        materials.support.color.set(
          supportColor || surface.tint || (gum ? "#d17178" : "#cfbc9d"),
        );
        materials.support.roughness = study ? 0.92 : 0.65;
      }
      materials.surface.color.set(surfaceColor || colors.enamel);
      if (!study) materials.surface.color.multiplyScalar(0.87);
      materials.surface.roughness = study ? 0.9 : 0.46;
      render();
      return;
    }
    for (const key in materials) {
      const m = materials[key];
      m.color.set(colors[key]);
      m.roughness = study ? 0.9 : key === "enamel" ? 0.28 : 0.46;
      m.vertexColors = !study;
      m.needsUpdate = true;
      for (const mode of ["Full", "Cut"]) {
        const part = group.getObjectByName(key + mode);
        if (part)
          part.visible =
            !hidden.has(key) && (key === "pulp" || cut === (mode === "Cut"));
      }
    }
    render();
  }
  // Raycast a projected anatomical landmark so a label never points through an opaque layer.
  const ray = new T.Raycaster();
  function locate(key, xyz) {
    const v = new T.Vector3(...xyz).project(camera);
    ray.setFromCamera(v, camera);
    const hit = ray.intersectObjects(
      group.children.filter((m) => m.visible),
      true,
    )[0];
    if (!hit) return null;
    if (surface) {
      // Hide a marker if another part occludes the selected crown or root region.
      if (Math.abs(hit.point.y - xyz[1]) > 0.32) return null;
    } else if (!hit.object.name.startsWith(key)) return null;
    return [
      ((v.x + 1) * host.clientWidth) / 2,
      ((1 - v.y) * host.clientHeight) / 2,
    ];
  }
  return {
    load,
    paint,
    spin,
    reset,
    zoom,
    locate,
    orbit,
    camera,
    renderer,
    render,
  };
}
