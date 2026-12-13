import { createScanner } from "./scanner";
import {
  createIcons,
  Search,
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
import atlas from "./atlas.json";
import { createCatalog, authorName, toothKind } from "./catalog";

const icons = {
  Search,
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
const diagrams = [
  ["molar", "下颌第一磨牙", "Mandibular first molar", "36 / 46", 1.12],
  ["incisor", "上颌中切牙", "Maxillary central incisor", "11 / 21", 0.78],
  ["canine", "上颌尖牙", "Maxillary canine", "13 / 23", 0.62],
  ["premolar", "上颌第一前磨牙", "Maxillary first premolar", "14 / 24", 0.85],
  [
    "premolar2",
    "下颌第二前磨牙",
    "Mandibular second premolar",
    "35 / 45",
    0.79,
  ],
  ["molar2", "下颌第二磨牙", "Mandibular second molar", "37 / 47", 1.03],
  ["upperLateral", "上颌侧切牙", "Maxillary lateral incisor", "12 / 22", 0.63],
  [
    "lowerCentral",
    "下颌中切牙",
    "Mandibular central incisor",
    "31 / 41",
    0.465,
  ],
  ["lowerLateral", "下颌侧切牙", "Mandibular lateral incisor", "32 / 42", 0.52],
  ["lowerCanine", "下颌尖牙", "Mandibular canine", "33 / 43", 0.56],
  [
    "lowerFirst",
    "下颌第一前磨牙",
    "Mandibular first premolar",
    "34 / 44",
    0.72,
  ],
  [
    "upperSecond",
    "上颌第二前磨牙",
    "Maxillary second premolar",
    "15 / 25",
    0.84,
  ],
];
const models = [
  ...diagrams,
  ...atlas.map((a) => [a.id, a.title, a.english, a.fdi]),
];
const surfaces = new Map(atlas.map((item) => [item.id, item]));
const isAtlas = () => surfaces.has(models[index][0]);
const databaseURL =
  "https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/README_e.html";
$(".library small").textContent = models.length;
$("#extra small").textContent = references.length;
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
    isAtlas() ||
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
    dual = [0, 3, 5].includes(index);
  const positions = {
    enamel: [
      [-0.91 * w, 1.32, 0],
      [-0.88 * w, 1.48, 0],
      [-0.67 * w, 1.7, 0],
      [-0.6 * w, 1.6, 0.37],
      [-0.35 * w, 1.75, 0.3],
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
  keys.forEach((key, i) => {
    const node = tags.children[i];
    node.hidden = true;
    if (!labels || !ready || state.hidden.has(key) || spinning) return;
    let pos;
    for (const xyz of positions[key]) {
      pos = viewer.locate(key, xyz);
      if (pos) break;
    }
    if (!pos) return;
    const [x, y] = pos,
      left = i % 2 === 0;
    const pad = width < 480 ? 37 : 66;
    const spacing = Math.min(width / 2 - pad, height * 0.46);
    const tx = width / 2 + (left ? -spacing : spacing),
      ty = height * [0.245, 0.345, 0.536, 0.657][i];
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
async function select(i) {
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
  $("h1").textContent = name;
  $("#english").textContent = en;
  Array.from($("#gallery").children).forEach((b) =>
    press(b, b.dataset.id === id),
  );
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
$("#retry").onclick = () => select(index);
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
// Keep legacy QR indices stable while ordering the library by source and FDI.
const ordered = [
  ...cards.slice(diagrams.length),
  ...cards.slice(0, diagrams.length),
];
for (const item of ordered) {
  const { id, title, fdi, i } = item;
  const btn = document.createElement("button");
  btn.dataset.id = id;
  btn.dataset.source = item.file || item.parts ? "atlas" : "diagram";
  const note = item.parts
    ? item.parts.length + " 颗恒牙"
    : item.file
      ? "FDI " + fdi
      : fdi;
  btn.innerHTML =
    '<img alt="" src="' +
    thumb(id) +
    '"><div>' +
    title +
    "<span>" +
    note +
    "</span><em>" +
    (item.file || item.parts ? "数据库外形" : "分层示意") +
    "</em></div>";
  btn.onclick = () => {
    select(i);
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  $("#gallery").append(btn);
}
const library = createCatalog(
  $("#libraryTools"),
  $("#gallery"),
  ordered,
  false,
  (query) => openReferences(query),
);
$("#browse").onclick = () => {
  $(".library").scrollIntoView({ behavior: "smooth" });
};
$("#surfaceColor").oninput = (e) => {
  state.surfaceColor = e.target.value;
  paint();
};
function showDetails(id) {
  const item = surfaces.get(id),
    card = cards[index];
  $("#origin").textContent = item
    ? "BodyParts3D" + (item.fdi ? " · FDI " + item.fdi : "")
    : id === "incisor"
      ? "分层示意 · 参考 21 外形"
      : "本站分层示意 · " + card.fdi;
  $("aside").classList.toggle("surfaceMode", !!item);
  $("#atlasInfo").hidden = !item;
  for (const key of ["#labels", "#focusCut"]) $(key).hidden = !!item;
  const related = $("#related");
  related.replaceChildren();
  function link(label, action) {
    const btn = document.createElement("button");
    btn.textContent = label;
    btn.onclick = action;
    related.append(btn);
  }
  if (item) {
    const note = item.parts
      ? item.parts.length + " 颗恒牙，保留数据库中的相对位置，不含第三磨牙。"
      : "牙位 " + item.fdi + " · " + item.fma + " · " + item.file;
    $("#atlasDetail").innerHTML =
      "<b>恒牙外形图谱</b><p>" +
      note +
      '</p>日本生命科学数据库中心（DBCLS）<br><a href="' +
      databaseURL +
      '" target="_blank" rel="noopener">BodyParts3D 4.0 ↗</a><p>仅显示牙体表面。网格已简化，不能用于精细形态测量。</p>';
    const diagram = cards.find(
      (c) => !c.file && !c.parts && item.fdi && c.fdi.includes(item.fdi),
    );
    if (diagram) link("查看分层示意", () => select(diagram.i));
    if (item.fdi) {
      const pair = cards.find(
        (c) =>
          c.file &&
          c.fdi !== item.fdi &&
          c.jaw === item.jaw &&
          c.fdi[1] === item.fdi[1],
      );
      if (pair) link("对侧牙 " + pair.fdi, () => select(pair.i));
    }
  } else {
    for (const c of cards.filter((c) => c.file && card.fdi.includes(c.fdi))) {
      link((c.title.includes("左") ? "左" : "右") + "侧外形 " + c.fdi, () =>
        select(c.i),
      );
    }
  }
  const match = references.find(
    (r) =>
      r.fdi &&
      r.group === "恒牙" &&
      card.fdi.split(" / ").some((n) => r.fdi.split(" / ").includes(n)),
  );
  if (match)
    link("院校参考", () => {
      openReferences(match.fdi.split(" / ")[0]);
      showReference(match);
    });
}
$("#cut").onchange = (e) => {
  state.cut = e.target.checked;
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
  refBrowser = refFocus = null;
  content.replaceChildren();
  dialog.classList.remove("reference", "scanning");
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
$("#cards").onclick = async () => {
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
    '<p>下列图卡对应本站 12 个分层示意模型。也可在本站使用「拍照转 3D → 扫图卡码」。</p><div id="sheet">' +
      cells.join("") +
      '</div><button class="primary" id="print">打印或存为 PDF</button>',
  );
  $("#print").onclick = () => window.print();
};
const scanner = createScanner({
  models,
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

// Third-party viewers are created only after a deliberate selection.
const refItems = references.map((r) => ({
  ...r,
  kind: toothKind(r.fdi),
  source: r.profile.endsWith("/DundeeDental") ? "邓迪大学牙科学院" : "其他作者",
}));
let refBrowser, refScroll, refFocus;
$("#extra").onclick = () => openReferences();
function openReferences(query = "") {
  dialog.classList.add("reference");
  open(
    "拓展模型 · Sketchfab",
    '<section id="refBrowser"><div class="catalogTools" id="refTools"></div><div id="refGrid"></div></section>',
  );
  refBrowser = $("#refBrowser");
  for (const ref of refItems) {
    const button = document.createElement("button");
    button.dataset.uid = ref.uid;
    const thumbSrc = ref.license === "by" ? thumb("ref-" + ref.uid) : "";
    const preview = thumbSrc
      ? '<img loading="lazy" src="' + thumbSrc + '" alt="">'
      : '<span class="embedBadge"><i data-lucide="box"></i>' +
        ref.group +
        "</span>";
    button.innerHTML =
      preview +
      "<b>" +
      ref.title +
      "</b><small>" +
      (ref.fdi ? "FDI " + ref.fdi + " · " : "") +
      authorName(ref) +
      "</small>";
    button.onclick = () => showReference(ref);
    $("#refGrid").append(button);
  }
  const search = createCatalog(
    $("#refTools"),
    $("#refGrid"),
    refItems,
    true,
    (query) => {
      dialog.close();
      library.search(query);
      $(".library").scrollIntoView();
    },
  );
  if (query) search.search(query);
  refBrowser.insertAdjacentHTML(
    "beforeend",
    "<p>点选后联网打开 Sketchfab 原版模型。配色、剖面仅适用于本站相应模型。</p>",
  );
  refresh();
  dialog.scrollTop = 0;
}
function showReference(ref) {
  refScroll = dialog.scrollTop;
  refFocus = refBrowser.querySelector('[data-uid="' + ref.uid + '"]');
  const page = "https://sketchfab.com/models/" + ref.uid;
  const license = ref.license
    ? '<a href="https://creativecommons.org/licenses/' +
      ref.license +
      '/4.0/" target="_blank" rel="noopener">CC ' +
      ref.license.toUpperCase() +
      " 4.0</a>"
    : "仅在线嵌入，版权归原作者";
  content.innerHTML =
    '<div class="row"><button id="back">‹ 返回列表</button><a href="' +
    page +
    '" target="_blank" rel="noopener noreferrer">打开原站 ↗</a></div><iframe title="' +
    ref.title +
    '" src="' +
    page +
    '/embed?autostart=1" allow="autoplay; fullscreen; xr-spatial-tracking" allowfullscreen></iframe><p><b>' +
    ref.title +
    "</b> · " +
    ref.original +
    '<br><a href="' +
    ref.profile +
    '" target="_blank" rel="noopener">' +
    ref.author +
    "</a> · " +
    license +
    "</p>";
  $("#back").onclick = () => {
    content.replaceChildren(refBrowser);
    dialog.scrollTop = refScroll;
    refFocus?.focus({ preventScroll: true });
  };
  dialog.scrollTop = 0;
}

function fromCard() {
  const selected = models.findIndex(([id]) => location.hash === "#tooth=" + id);
  select(Math.max(0, selected));
}
window.addEventListener("hashchange", fromCard);
fromCard();
