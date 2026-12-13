import { createScanner } from "./scanner";
import {
  createIcons,
  Search,
  Globe,
  ScanLine,
  QrCode,
  Tags,
  Maximize,
  Minimize,
  Axis3d,
  PanelRight,
  Boxes,
  Minus,
  Plus,
  Rotate3d,
  RotateCcw,
  Move,
  SlidersHorizontal,
  Box,
  BookOpen,
  Layers,
  LayoutGrid,
  Images,
  ChevronRight,
  X,
  Eye,
  EyeOff,
} from "lucide";
import { tissues } from "./tissues";
import references from "./references.json";
import { lesson, functionFor, tissueNotes } from "./teaching";
import lessons from "./lessons.json";
import diagrams from "./diagrams.json";
import atlas from "./atlas.json";
import {
  createCatalog,
  authorName,
  scope,
  isAcademic,
  toothKind,
  buildSubjects,
} from "./catalog";

const icons = {
  Search,
  Globe,
  ScanLine,
  QrCode,
  Tags,
  Maximize,
  Minimize,
  Axis3d,
  PanelRight,
  Boxes,
  Minus,
  Plus,
  Rotate3d,
  RotateCcw,
  Move,
  SlidersHorizontal,
  Box,
  BookOpen,
  Layers,
  LayoutGrid,
  Images,
  ChevronRight,
  X,
  Eye,
  EyeOff,
};
const refresh = () => createIcons({ icons });
const $ = (s) => document.querySelector(s);
const press = (el, state) => el.setAttribute("aria-pressed", state);
const classroomURL = "https://dentistry-atlas.pages.dev/";
const cardURL = (id) => classroomURL + "#tooth=" + id;
const models = [
  ...diagrams,
  ...atlas.map((a) => [a.id, a.title, a.english, a.fdi]),
];
const surfaces = new Map(atlas.map((item) => [item.id, item]));
const databaseURL =
  "https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/README_e.html";

const thumb = (id) =>
  globalThis.dentalFiles?.[id + ".webp"] ||
  "/" + id + ".webp" + (id === "incisor" ? "?v=bp21" : "");
const keys = Object.keys(tissues);
const state = { study: false, cut: true, colors: {}, hidden: new Set() };
let index = 0,
  labels = true,
  spinning = false,
  ready = false,
  viewer;
const tags = $("#tags"),
  lines = $("#leaders"),
  stage = $("#stage");
let moving = false;
function annotate() {
  if (
    surfaces.get(models[index][0])?.parts ||
    !labels ||
    !ready ||
    moving ||
    spinning ||
    stage.classList.contains("quiet")
  ) {
    if (lines.childElementCount) lines.replaceChildren();
    tags.hidden = true;
    return;
  }
  tags.hidden = false;
  const width = stage.clientWidth,
    height = stage.clientHeight;
  const w = models[index][4],
    dual = [
      "molar",
      "premolar",
      "molar2",
      "upperMolar",
      "upperMolar2",
      "primaryUpperMolar1",
      "primaryUpperMolar2",
      "primaryLowerMolar1",
      "primaryLowerMolar2",
      "lowerThird",
      "upperThird",
    ].includes(models[index][0]);
  const positions = {
    enamel: [
      [-0.91 * w, 1.32, 0],
      [-0.88 * w, 1.48, 0],
      [-0.67 * w, 1.7, 0],
      [-0.6 * w, 1.6, 0.37],
      [-0.35 * w, 1.75, 0.3],
      [-0.7 * w, 1.42, 0],
      [-0.52 * w, 1.58, 0],
      [-0.36 * w, 1.72, 0],
      [-0.25 * w, 1.76, 0],
      [-0.5 * w, 1.44, 0],
    ],
    dentin: [
      [0.64 * w, 0.84, 0],
      [0.63 * w, 0.65, 0],
      [0.47 * w, 1.14, 0],
    ],
    pulp: [
      [0, 0.58, 0.1],
      [0.28 * w, 0.52, 0],
      [0, 0.4, 0],
    ],
    cement: [
      [w * (dual ? 0.95 : 0.68), -0.81, 0],
      [w * (dual ? 0.97 : 0.6), -1.12, 0],
      [w * (dual ? 0.96 : 0.55), -1.27, 0],
      [w * (dual ? 0.85 : 0.43), -1.55, 0.18],
    ],
  };
  let svg = "";
  const outer = surfaces.get(models[index][0]);
  const sign = outer?.jaw === "上颌" ? -1 : 1;
  const markers = outer ? ["crown", "root"] : keys;
  Array.from(tags.children).forEach((n) => (n.hidden = true));
  markers.forEach((key, i) => {
    const node = tags.children[i + (outer ? keys.length : 0)];
    node.hidden = true;
    if (!labels || !ready || state.hidden.has(key) || spinning) return;
    let pos;
    const points = outer
      ? [0, -0.2, 0.2, -0.36, 0.36].map((x) => [
          x,
          sign * (i === 0 ? 1.19 : -0.95),
          0,
        ])
      : positions[key];
    for (const xyz of points) {
      pos = viewer.locate(key, xyz);
      if (pos) break;
    }
    if (!pos) return;
    const [x, y] = pos,
      left = i % 2 === 0;
    const pad = width < 480 ? 37 : 66;
    const spacing = Math.min(width / 2 - pad, height * 0.46);
    const tx = width / 2 + (left ? -spacing : spacing),
      ty = outer
        ? Math.max(116, Math.min(height - 110, y - 25))
        : height * [0.245, 0.345, 0.536, 0.657][i];
    if (
      x < 0 ||
      x > width ||
      y < 66 ||
      y > height - 100 ||
      (left ? x - tx : tx - x) < (width < 480 ? 30 : 46)
    )
      return;
    node.hidden = false;
    node.style.left = tx + "px";
    node.style.top = ty + "px";
    const bend = x + (tx - x) * 0.39;
    svg +=
      '<path d="M' +
      tx +
      " " +
      ty +
      " L" +
      bend +
      " " +
      ty +
      " L" +
      x +
      " " +
      y +
      '" fill="none" stroke="#618b91"/><circle cx="' +
      x +
      '" cy="' +
      y +
      '" r="4" fill="#07837c" stroke="white" stroke-width="1.7"/>';
  });
  lines.innerHTML = svg;
}
function paint() {
  $("#focusCut").textContent = state.cut ? "完整外形" : "纵剖面";
  $("#focusStyle").textContent = state.study ? "写实风格" : "教材风格";
  if (ready) viewer.paint(state);
  press($("#real"), !state.study);
  press($("#study"), state.study);
  press($("#labels"), labels);
  for (const k of keys) {
    const el = $("#" + k);
    el.value = state.colors[k];
    el.style.setProperty("--swatch", el.value);
    const off = state.hidden.has(k);
    el.parentElement.classList.toggle("off", off);
    const btn = el.parentElement.querySelector("button");
    btn.innerHTML = '<i data-lucide="' + (off ? "eye-off" : "eye") + '"></i>';
    btn.setAttribute("aria-label", (off ? "显示" : "隐藏") + tissues[k][0]);
  }
  refresh();
}
function palette(study) {
  state.study = study;
  state.surfaceColor = tissues.enamel[study ? 3 : 2];
  state.supportColor = supportDefault();
  $("#supportColor").value = state.supportColor;
  $("#surfaceColor").value = state.surfaceColor;
  for (const k of keys) state.colors[k] = tissues[k][study ? 3 : 2];
  paint();
}
function spin(value) {
  spinning = value;
  viewer?.spin(value);
  press($("#spin"), value);
  annotate();
}

let requestId = 0,
  engine,
  activeFetch;
const buffers = new Map();
function readModel(id, signal) {
  if (buffers.has(id)) return buffers.get(id);
  return fetch(
    globalThis.dentalFiles?.[id + ".glb"] ||
      "/models/" + id + ".glb" + (id === "incisor" ? "?v=bp21" : ""),
    { signal },
  ).then(async (r) => {
    if (!r.ok) throw new Error("Model HTTP " + r.status);
    const data = await r.arrayBuffer();
    buffers.set(id, data);
    return data;
  });
}
function getViewer() {
  if (!engine)
    engine = import("./viewer")
      .then(({ createViewer }) => {
        viewer = createViewer($("#scene"), (percent) => {
          $("#scale").textContent = percent + "%";
          annotate();
        });
        viewer.orbit.addEventListener("start", () => {
          moving = true;
          spin(false);
        });
        viewer.orbit.addEventListener("end", () => {
          moving = false;
          annotate();
        });
        return viewer;
      })
      .catch((e) => {
        engine = null;
        throw e;
      });
  return engine;
}
let selectedSubject, sharedDiagram;
async function select(i, subject, section = false) {
  const token = ++requestId;
  const current = () => token === requestId;
  activeFetch?.abort();
  activeFetch = new AbortController();
  const abort = activeFetch;
  const pending = setTimeout(() => abort.abort(), 20000);
  ready = false;
  index = i;
  spin(false);
  const [id, name, en] = models[i];
  selectedSubject =
    subject ||
    subjects.find((s) => s.local?.id === id) ||
    subjects.find(
      (s) => s.diagram?.id === id && (id !== "incisor" || s.fdi === "21"),
    );
  sharedDiagram = !subject && !surfaces.has(id);
  if (sharedDiagram) setCut(true);
  $("h1").textContent = subject?.title || name;
  $("#english").textContent = subject?.english || en;
  Array.from($("#gallery").children).forEach((b) =>
    press(b, b.dataset.id === selectedSubject.id),
  );
  state.section = section;
  state.depth = 0;
  $("#depthPlane").value = 0;
  state.supportColor = supportDefault();
  $("#supportColor").value = state.supportColor;
  showDetails(id);
  $("#poster").src = thumb(id);
  $("#poster").hidden = false;
  $("#scene").style.visibility = "hidden";
  $("#retry").hidden = true;
  $("#status").hidden = false;
  $("#status").textContent = "加载三维模型…";
  try {
    const [bytes, renderer] = await Promise.all([
      readModel(id, abort.signal),
      getViewer(),
    ]);
    if (!current()) return;
    await renderer.load(id, bytes, current, surfaces.get(id));
    if (!current()) return;
    state.hidden.clear();
    ready = true;
    paint();
    $("#poster").hidden = true;
    $("#scene").style.visibility = "";
    $("#status").hidden = true;
  } catch (err) {
    if (!current()) return;
    console.error(err);
    buffers.delete(id);
    $("#status").textContent = /WebGL/i.test(err.message)
      ? "请使用支持 WebGL 2 的浏览器"
      : "模型未加载，请重试";
    $("#retry").hidden = false;
  } finally {
    clearTimeout(pending);
  }
}
$("#retry").onclick = () =>
  select(index, sharedDiagram ? undefined : selectedSubject, state.section);
for (const key of keys) {
  const [name, en] = tissues[key];
  const div = document.createElement("div");
  div.className = "layer";
  div.innerHTML =
    '<input type="color" id="' +
    key +
    '" aria-label="' +
    name +
    '颜色"><b>' +
    name +
    "<span>" +
    en +
    "</span></b><button></button>";
  $("#layers").append(div);
  $("#" + key).oninput = (e) => {
    state.colors[key] = e.target.value;
    paint();
  };
  div.querySelector("button").onclick = () => {
    if (state.hidden.has(key)) state.hidden.delete(key);
    else state.hidden.add(key);
    paint();
  };
  const tag = document.createElement("button");
  tag.textContent = name;
  tag.hidden = true;
  tag.onclick = () => $("#" + key).click();
  tags.append(tag);
}
for (const name of ["牙冠", "牙根"]) {
  const btn = document.createElement("button");
  btn.textContent = name;
  btn.hidden = true;
  btn.onclick = () => {
    $("#lessonDetails").open = true;
    if (!stage.classList.contains("big"))
      $("#lessonDetails").scrollIntoView({ block: "center" });
  };
  tags.append(btn);
}
const cards = models.map(([id, title, english, fdi], i) => {
  const item = surfaces.get(id);
  return {
    id,
    title,
    english,
    fdi,
    i,
    jaw: title.slice(0, 2),
    kind: toothKind(fdi),
    group: item ? "数据库外形" : "分层示意",
    author: item ? "BodyParts3D" : "本站",
    side: item?.fdi ? (title.includes("左") ? "左侧" : "右侧") : "",
    ...item,
  };
});
const refItems = references.map((r) => ({ ...r, kind: toothKind(r.fdi) }));
const subjects = buildSubjects(cards, refItems);
const library = createCatalog(
  $("#libraryTools"),
  $("#gallery"),
  subjects,
  refItems,
  thumb,
  refresh,
  (subject, resource) => {
    if (resource.kind === "ref") return openReference(subject, resource.entry);
    if (resource.kind === "diagram" || subject.schematic)
      setCut(resource.kind === "diagram");
    select(resource.entry.i, subject);
    window.scrollTo({ top: 0, behavior: "instant" });
  },
);
$("#browse").onclick = $("#openLibrary").onclick = () =>
  $(".library").scrollIntoView({ behavior: "smooth" });
$("#surfaceColor").oninput = (e) => {
  state.surfaceColor = e.target.value;
  paint();
};
function supportDefault() {
  if (selectedSubject?.tint) return selectedSubject.tint;
  const gum = selectedSubject?.topic === "牙龈";
  return gum
    ? state.study
      ? "#ec7191"
      : "#d17178"
    : state.study
      ? "#dab585"
      : "#cfbc9d";
}
$("#supportColor").oninput = (e) => {
  state.supportColor = e.target.value;
  paint();
};
$("#depthPlane").oninput = (e) => {
  state.depth = +e.target.value;
  paint();
};
function setCut(value) {
  state.cut = value;
  $("#cut").checked = value;
}
function showDetails(id) {
  const item = surfaces.get(id),
    s = selectedSubject,
    diagram = !item;
  const source = s.fdi
    ? "牙位 · FDI " + (sharedDiagram ? cards[index].fdi : s.fdi)
    : state.section
      ? "几何剖切 · 表面模型"
      : "外形观察";
  $("#origin").textContent = source;
  $("aside").classList.toggle("surfaceMode", !!item);
  $("#atlasInfo").hidden = diagram;
  $("#sectionTools").hidden = !state.section;
  $("#supportPicker").hidden =
    !item?.extras || !Object.keys(item.extras).length;
  $("#supportPicker span").textContent = s.focus
    ? s.focus + "颜色"
    : s.topic === "牙龈"
      ? "牙龈颜色"
      : "颌骨颜色";
  $("#partPicker").hidden = !item?.parts;
  if (item?.parts) {
    const choice = $("#partChoice");
    const teeth = subjects.filter(
      (o) => item.parts.includes(o.fdi) && o.diagram,
    );
    choice.replaceChildren(
      new Option("选择牙位", ""),
      ...teeth.map((o) => new Option(o.fdi + " · " + o.title, o.id)),
    );
    choice.onchange = () => {
      const tooth = teeth.find((o) => o.id === choice.value);
      if (!tooth) return;
      setCut(true);
      select(tooth.diagram.i, tooth);
      window.scrollTo(0, 0);
    };
  }
  $("#labels").hidden = !!item?.parts;
  $("#focusCut").hidden = !diagram;
  const related = $("#related");
  related.replaceChildren();
  function viewTab(label, action, active) {
    const b = document.createElement("button");
    b.textContent = label;
    b.onclick = action;
    press(b, active);
    related.append(b);
  }
  if (item?.parts) {
    const toggleSection = (active) => {
      state.section = active;
      showDetails(id);
      paint();
    };
    viewTab("看外形", () => toggleSection(false), !state.section);
    viewTab("看剖面", () => toggleSection(true), state.section);
  } else if (s.local)
    viewTab(
      "看外形",
      () => {
        if (s.schematic) setCut(false);
        select(s.local.i, s);
      },
      !!item || (s.schematic && !state.cut),
    );
  if (s.diagram)
    viewTab(
      "看剖面",
      () => {
        setCut(true);
        select(s.diagram.i, s);
      },
      diagram && state.cut,
    );
  if (s.academic.length)
    viewTab(
      "院校参考（" + s.academic.length + " 份）",
      () => openReference(s),
      false,
    );
  const paired = s.opposite && subjects.find((o) => o.fdi === s.opposite);
  $("#lesson").innerHTML =
    '<div class="lessonTitle"><b>观察要点</b>' +
    (paired
      ? '<button id="opposite">对侧牙 ' + paired.fdi + " ›</button>"
      : "") +
    "</div><p>" +
    (s.schematic ? "本站教学示意，左右共用。 " : "") +
    lesson(s) +
    (diagram && (id === "upperMolar" || id === "upperMolar2")
      ? " 此剖面经过两条颊根，腭根位于后方。旋转模型观察三根，根管数量仅作示意。"
      : "") +
    "</p>";
  if (paired)
    $("#opposite").onclick = () =>
      select((diagram && state.cut ? paired.diagram : paired.local).i, paired);
  const note = diagram
    ? id === "incisor"
      ? "外形参考 21，内部组织为本站示意，左右共用。"
      : "本站分层示意，" +
        cards[index].fdi +
        " 左右共用。牙根和根管形态经过简化。"
    : '<a target="_blank" rel="noopener" href="' +
      databaseURL +
      '">BodyParts3D 4.0 ↗</a> · ' +
      (item.parts
        ? item.parts.length +
          " 颗恒牙，不含第三磨牙。" +
          Object.entries(item.extras || {})
            .map(([file, fma]) => fma + " · " + file)
            .join("、")
        : item.fma + " · " + item.file + "。表面网格已简化。");
  $("#atlasDetail").textContent = item?.file
    ? "牙冠负责切咬或咀嚼，牙根通过牙周组织获得支持。"
    : "";
  $("#explanation").innerHTML =
    "<p>" +
    (s.topic === "咬合关系"
      ? "仅展示数据库中上下牙齿的相对位置，不能用于判断真实咬合接触或测量间隙。"
      : functionFor(s.kind)) +
    "</p>" +
    (item?.parts
      ? ""
      : Object.entries(tissueNotes)
          .map(
            ([key, text]) =>
              "<p><b>" + tissues[key][0] + "</b>　" + text + "</p>",
          )
          .join("")) +
    "<p>" +
    note +
    "</p>";
  $("#lessonDetails summary").textContent = item?.parts
    ? s.focus
      ? "区域解剖与来源"
      : "牙列讲解与来源"
    : "组织讲解与来源";
}
$("#cut").onchange = (e) => {
  state.cut = e.target.checked;
  showDetails(models[index][0]);
  paint();
};
$("#real").onclick = () => palette(false);
$("#study").onclick = () => palette(true);
$("#restore").onclick = () => {
  state.hidden.clear();
  palette(state.study);
};
$("#labels").onclick = () => {
  labels = !labels;
  paint();
};
$("#spin").onclick = () => spin(!spinning);

function view(key) {
  spin(false);
  viewer?.reset(key);
}
$("#reset").onclick = () => view("front");
$("#crown").onclick = () => view("top");
$("#side").onclick = () => view("side");
$("#minus").onclick = () => viewer?.zoom(1.17);
$("#plus").onclick = () => viewer?.zoom(1 / 1.17);
$("#focusStyle").onclick = () => palette(!state.study);
$("#focusCut").onclick = () => $("#cut").click();

let tipTimer;
function focusMode(active) {
  stage.classList.toggle("big", active);
  stage.classList.toggle("quiet", active);
  document.body.style.overflow = active ? "hidden" : "";
  const expand = $("#expand");
  expand.innerHTML = active
    ? '<i data-lucide="minimize"></i><strong>退出</strong>'
    : '<i data-lucide="maximize"></i><strong>清屏</strong>';
  expand.title = active ? "退出清屏" : "清屏展示";
  expand.setAttribute("aria-label", expand.title);
  press(expand, active);
  refresh();
  clearTimeout(tipTimer);
  $("#focusTip").hidden = !active;
  if (active) tipTimer = setTimeout(() => ($("#focusTip").hidden = true), 2400);
  annotate();
}
function toggleFocus() {
  const active = !stage.classList.contains("big");
  focusMode(active);
  if (active && document.fullscreenEnabled && stage.requestFullscreen) {
    stage.requestFullscreen().catch(() => {}); // CSS fills the viewport in in-app browsers.
  } else if (!active && document.fullscreenElement === stage)
    document.exitFullscreen().catch(() => {});
}
$("#expand").onclick = toggleFocus;
document.addEventListener("fullscreenchange", () => {
  if (!document.fullscreenElement && stage.classList.contains("big"))
    focusMode(false);
});
document.addEventListener("keydown", (e) => {
  if (
    e.key === "Escape" &&
    !document.fullscreenElement &&
    stage.classList.contains("big")
  )
    focusMode(false);
});
let tap;
const surface = $("#scene");
surface.addEventListener("pointerdown", (e) => {
  tap = e.isPrimary ? [e.clientX, e.clientY, performance.now()] : null;
});
surface.addEventListener("pointerup", (e) => {
  if (!tap || !stage.classList.contains("big")) return;
  if (
    performance.now() - tap[2] < 350 &&
    Math.hypot(e.clientX - tap[0], e.clientY - tap[1]) < 8
  ) {
    stage.classList.toggle("quiet");
    $("#focusTip").hidden = true;
    annotate();
  }
  tap = null;
});
palette(false);

const dialog = $("dialog"),
  content = $("#content");
let session = 0;
function open(title, html) {
  $("#title").textContent = title;
  content.innerHTML = html;
  if (!dialog.open) dialog.showModal();
}
$("#close").onclick = () => dialog.close();
dialog.onclose = () => {
  session++;
  scanner.stop();

  content.replaceChildren();
  dialog.classList.remove("reference", "scanning", "lessonCards");
};
const qr = async (value, width) =>
  (await import("qrcode")).default.toDataURL(value, {
    width,
    margin: 4,
    color: { dark: "#122f40" },
  });
$("#share").onclick = async () => {
  if (
    location.protocol !== "https:" ||
    ["localhost", "127.0.0.1"].includes(location.hostname)
  ) {
    open(
      "课堂二维码",
      "<p>这是本地预览。部署到 HTTPS 公网地址后，在这里生成并下载课堂入口码。</p>",
    );
    return;
  }
  open("课堂二维码", "<p>正在生成二维码…</p>");
  const ticket = session;
  const image = await qr(location.origin + "/", 720).catch(() => null);
  if (ticket !== session || !dialog.open) return;
  if (!image) {
    content.textContent = "二维码组件加载失败，请重试。";
    return;
  }
  open(
    "课堂二维码",
    '<img width="300" alt="课堂二维码" src="' +
      image +
      '"><p>学生使用手机扫码即可打开图谱</p><a download="齿境3D.png" href="' +
      image +
      '">下载二维码</a>',
  );
};
function examples() {
  dialog.classList.add("lessonCards");
  open(
    "课堂图卡",
    `<div class="cardMenu"><button id="toCodes">二维码图卡</button><button id="scanCards" class="primary">开始扫描</button></div>
 <p>将下图投影或打印。学生打开「扫描 3D → 实时匹配」，对准一张完整图卡。点击图片可以单独放大。</p>
 <div id="targetSheet">${lessons.map((l) => '<button title="' + l.name + '"><img src="' + (globalThis.dentalFiles?.["lessons/" + l.id + ".webp"] || "/lessons/" + l.id + ".webp") + '" alt="' + l.name + '"></button>').join("")}</div>
 <p class="credits">BodyParts3D, © The Database Center for Life Science · CC BY 4.0 · 模型经调整方向、缩放及渲染</p>
 <button id="print" class="primary">打印或存为 PDF</button>`,
  );
  dialog.scrollTop = 0;
  $("#targetSheet").onclick = (e) => {
    const cell = e.target.closest("button");
    if (!cell) return;
    const active = cell.classList.toggle("single");
    for (const other of $("#targetSheet").children)
      other.hidden = active && cell !== other;
    $("#targetSheet").classList.toggle("zoomed", active);
  };
  $("#print").onclick = () => window.print();
  $("#toCodes").onclick = printCodes;
  $("#scanCards").onclick = () => {
    dialog.classList.remove("lessonCards");
    scanner.start();
  };
}
$("#cards").onclick = examples;
async function printCodes() {
  dialog.classList.remove("lessonCards");
  open("配套图卡", "<p>正在生成图卡…</p>");
  const ticket = session;
  const cells = await Promise.all(
    diagrams.map(
      async ([id, name]) =>
        '<div><img src="' +
        thumb(id) +
        '" alt=""><img src="' +
        (await qr(cardURL(id), 460)) +
        '" alt="识别码"><br>' +
        name +
        "</div>",
    ),
  ).catch(() => null);
  if (ticket !== session || !dialog.open) return;
  if (!cells) {
    content.textContent = "图卡组件加载失败，请重试。";
    return;
  }
  open(
    "配套图卡",
    "<p>下列图卡对应本站 " +
      diagrams.length +
      ' 个分层示意模型。也可在本站使用「扫描 3D → 扫图卡码」。</p><div id="sheet">' +
      cells.join("") +
      '</div><button class="primary" id="print">打印或存为 PDF</button>',
  );
  $("#print").onclick = () => window.print();
}
const scanner = createScanner({
  models,
  atlas,
  read: readModel,
  examples,
  browse: () => $("#browse").click(),
  cardURL,
  open,
  dialog,
  choose(i) {
    library.reset();
    select(i);
    window.scrollTo(0, 0);
  },
});
$("#scan").onclick = () => {
  spin(false);
  scanner.start();
};

// The same subject owns the local views and its opt-in external resources.
function openReference(subject, preferred) {
  spin(false);
  dialog.classList.add("reference");
  open(
    subject.title + " · 联网参考",
    '<div id="sourceTypes"></div><div id="resourceChoices"></div><div id="compareLocal"></div><div id="onlineView"></div>',
  );
  const choices = $("#resourceChoices");
  function show(ref) {
    const matches = preferred
      ? subjects.filter((s) => s.refs.includes(ref))
      : [subject];
    // Direct matches come first when the online record also illustrates another side.
    matches.sort(
      (a, b) =>
        Number(!ref.fdi.includes(a.fdi)) - Number(!ref.fdi.includes(b.fdi)),
    );
    const compare = $("#compareLocal");
    const choice = document.createElement("select");
    choice.setAttribute("aria-label", "本地对照模型");
    for (const s of matches)
      choice.add(new Option(s.title + (s.fdi ? " · " + s.fdi : ""), s.id));
    const current = () => matches[choice.selectedIndex];
    const label = document.createElement("small");
    choice.onchange = () => {
      label.textContent = scope(current(), ref);
    };
    compare.replaceChildren(label, choice);
    choice.onchange();
    for (const cut of [false, true]) {
      const b = document.createElement("button");
      b.textContent = cut ? "看剖面" : "看外形";
      b.onclick = () => {
        const s = current();
        dialog.close();
        library.setSource("local");
        if (s.schematic || (s.diagram && cut)) setCut(cut);
        select((cut && s.diagram ? s.diagram : s.local).i, s, !!s.parts && cut);
        window.scrollTo(0, 0);
      };
      compare.append(b);
    }
    const page = "https://sketchfab.com/models/" + ref.uid;
    const license = ref.license
      ? '<a href="https://creativecommons.org/licenses/' +
        ref.license +
        '/4.0/" target="_blank" rel="noopener">CC ' +
        ref.license.toUpperCase() +
        " 4.0</a>"
      : "仅在线嵌入，版权归原作者";
    for (const btn of choices.children) press(btn, btn.dataset.uid === ref.uid);
    $("#onlineView").innerHTML =
      '<p class="onlineLesson"><b>观察要点　</b>' +
      lesson(ref) +
      '</p><iframe title="' +
      ref.title +
      '" src="' +
      page +
      '/embed?autostart=1" allow="autoplay; fullscreen; xr-spatial-tracking" allowfullscreen></iframe><p><a target="_blank" rel="noopener" href="' +
      page +
      '">' +
      ref.original +
      ' ↗</a><br><a href="' +
      ref.profile +
      '" target="_blank" rel="noopener">' +
      authorName(ref) +
      "</a> · " +
      license +
      "</p>";
  }
  function list(refs) {
    choices.replaceChildren();
    for (const ref of refs) {
      const btn = document.createElement("button");
      btn.textContent = ref.title + " · " + authorName(ref);
      if (!preferred) {
        const range = document.createElement("small");
        range.textContent = scope(subject, ref);
        btn.append(range);
      }
      btn.dataset.uid = ref.uid;
      btn.onclick = () => show(ref);
      choices.append(btn);
    }
    show(refs[0]);
  }
  const tabs = $("#sourceTypes");
  if (preferred) list([preferred]);
  else {
    for (const academic of [true, false]) {
      const refs = subject.refs.filter((r) => isAcademic(r) === academic);
      if (!refs.length) continue;
      const button = document.createElement("button");
      button.textContent =
        (academic ? "院校参考" : "其他来源") + "（" + refs.length + " 份）";
      button.onclick = () => {
        for (const b of tabs.children) press(b, b === button);
        list(refs);
      };
      tabs.append(button);
    }
    tabs.firstElementChild.click();
  }
  dialog.scrollTop = 0;
}
function fromCard() {
  const key = location.hash.slice("#tooth=".length);
  const subject = subjects.find((s) => s.schematic && s.id === key);
  if (subject) {
    setCut(false);
    select(subject.local.i, subject);
  } else {
    const selected = models.findIndex(
      ([id]) => location.hash === "#tooth=" + id,
    );
    select(Math.max(0, selected));
  }
  if (["#library", "#references"].includes(location.hash)) {
    library.setSource(location.hash === "#references" ? "online" : "local");
    $(".library").scrollIntoView();
  }
  if (location.hash === "#cards") examples();
  if (location.hash === "#scan") scanner.start();
}
window.addEventListener("hashchange", fromCard);
fromCard();
