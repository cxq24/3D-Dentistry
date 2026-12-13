// Both camera and album input stay on the device. Only known model IDs may be opened.
const $ = (s) => document.querySelector(s);
const waitLimit = (promise, ms) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);
    promise.then(resolve, reject).finally(() => clearTimeout(timer));
  });
function snapshot(source, limit) {
  const width = source.videoWidth || source.naturalWidth || source.width;
  const height = source.videoHeight || source.naturalHeight || source.height;
  if (!(width && height)) throw new Error("empty image");
  const canvas = document.createElement("canvas");
  const ratio = Math.min(1, limit / Math.max(width, height));
  canvas.width = Math.max(1, Math.round(width * ratio));
  canvas.height = Math.max(1, Math.round(height * ratio));
  canvas
    .getContext("2d", { willReadFrequently: true })
    .drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}
async function readCode(canvas, exhaustive = false) {
  const { default: jsQR } = await import("jsqr");
  const { width: w, height: h } = canvas;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const image = ctx.getImageData(0, 0, w, h);
  return jsQR(image.data, w, h, {
    inversionAttempts: exhaustive ? "attemptBoth" : "dontInvert",
  })?.data;
}
export function createScanner({
  models,
  atlas,
  read,
  cardURL,
  open,
  dialog,
  choose,
  examples,
  browse,
}) {
  let sequence = 0,
    stream,
    dispose,
    timer,
    help;
  const live = (id) => id === sequence && dialog.open;
  function stop() {
    sequence++;
    clearTimeout(timer);
    clearTimeout(help);
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
    dispose?.();
    dispose = null;
    dialog.classList.remove("photo");
  }
  function go(key) {
    const i = models.findIndex(([id]) => id === key);
    if (i < 0) return;
    stop();
    dialog.close();
    choose(i);
  }
  async function enroll() {
    stop();
    const id = sequence;
    open(
      "登记教材图",
      `
   <p class="guide">先选一个牙位或牙列，再选与它对应的教材原图。下次在本机扫描同一张图时，就能调出该模型。</p>
   <label class="modelSelect">关联的本地模型<select id="linkModel">${atlas.map((m) => '<option value="' + m.id + '">' + m.title + " " + m.fdi + "</option>").join("")}</select></label>
   <p class="guide">只使用有权使用、已脱敏的图片。建议保留图注与独特细节。特征含灰度图，仅保存在本浏览器，每个模型一张，最多 6 张。重复登记将替换原记录。</p>
   <input id="linkFile" type="file" accept="image/*" hidden>
   <div id="actions"><button class="primary" id="addTarget">选择图片并登记</button><button id="resume">返回扫描</button></div>
   <p role="status" id="msg"></p><div id="registered"></div>`,
    );
    const msg = $("#msg"),
      add = $("#addTarget"),
      list = $("#registered"),
      file = $("#linkFile"),
      model = $("#linkModel");
    $("#resume").onclick = () => start();
    add.disabled = true;
    try {
      const { customTargets, registerImage, deleteTarget } = await import(
        "./tracking"
      );
      async function refresh() {
        const entries = await customTargets();
        if (!live(id)) return;
        list.replaceChildren();
        for (const entry of entries) {
          const row = document.createElement("div"),
            b = document.createElement("button");
          row.className = "row";
          row.textContent =
            atlas.find((m) => m.id === entry.id)?.title || "已登记教材图";
          b.textContent = "删除";
          b.onclick = async () => {
            await deleteTarget(entry.id);
            await refresh();
          };
          row.append(b);
          list.append(row);
        }
        add.disabled = false;
      }
      await refresh();
      add.onclick = () => file.click();
      file.onchange = async () => {
        const picked = file.files?.[0];
        if (!picked || !live(id)) return;
        file.value = "";
        add.disabled = model.disabled = true;
        const key = model.value;
        const image = new Image();
        image.src = URL.createObjectURL(picked);
        let active = true;
        try {
          const entries = await customTargets();
          if (entries.length >= 6 && !entries.some((e) => e.id === key))
            throw Error("已达 6 张，请先删除一张。");
          await waitLimit(image.decode(), 8000);
          msg.textContent = "正在准备教材图…";
          await waitLimit(
            registerImage(
              key,
              image,
              (p) => {
                if (active && live(id))
                  msg.textContent = "正在提取图像特征 " + Math.round(p) + "%";
              },
              () => active && live(id),
            ),
            35000,
          );
          if (live(id)) {
            msg.textContent = "已登记，返回扫描即可测试。";
            await refresh();
          }
        } catch (e) {
          msg.textContent = /[一-龥]/.test(e.message)
            ? e.message
            : "登记失败，请换用清晰的图片或检查本机存储。";
        } finally {
          active = false;
          URL.revokeObjectURL(image.src);
          add.disabled = model.disabled = false;
        }
      };
    } catch {
      msg.textContent = "当前浏览器无法使用本机存储，请尝试普通浏览窗口。";
    }
  }
  function start(initial = "match") {
    stop();
    let mode = initial,
      matched = null;
    open(
      "扫描 3D",
      `
    <div class="scanModes"><button id="matchMode">实时匹配</button><button id="qrMode">扫图卡码</button><button id="photoMode">照片浮雕</button></div>
    <p class="guide"></p>
    <div id="capture"><video muted autoplay playsinline></video></div>
    <p id="msg" role="status"></p>
    <div id="actions"><button id="snap" class="primary" disabled></button><button id="pick">选择图片</button></div>
    <input type="file" accept="image/*" hidden>
    <div id="matchTools"><button id="examples">示例图卡</button><button id="register">登记教材图</button><button id="manual">手动选模型</button></div>
    <div class="privacy">图片在本机处理，不上传</div>`,
    );
    dialog.classList.add("scanning");
    const video = $("#capture video"),
      file = $("#content input"),
      msg = $("#msg"),
      snap = $("#snap"),
      capture = $("#capture");
    $("#register").onclick = enroll;
    $("#examples").onclick = () => {
      stop();
      dialog.classList.remove("scanning");
      examples();
    };
    $("#manual").onclick = () => {
      stop();
      dialog.close();
      browse();
    };
    function guide() {
      for (const key of ["match", "qr", "photo"])
        $("#" + key + "Mode").setAttribute(
          "aria-pressed",
          String(mode === key),
        );
      $("#matchTools").hidden = mode !== "match";
      $(".scanning .guide").textContent =
        mode === "match"
          ? "对准整张示例图卡或本机已登记的教材图，保持清晰。普通口内照暂不自动判定牙位。"
          : mode === "qr"
            ? "对准配套图卡的二维码，打开对应的教学模型。"
            : "按照片估计可见表面起伏，不匹配牙位。" +
              (globalThis.dentalFiles
                ? "深度模型已内置。"
                : "首次需加载约 39 MB。");
    }
    function noCamera(text) {
      stop();
      capture.hidden = true;
      snap.disabled = false;
      snap.textContent = "重开相机";
      snap.onclick = camera;
      msg.textContent = text;
    }
    function codeId(code) {
      return models.find(
        ([id]) => code === "dentistry:" + id || code === cardURL(id),
      )?.[0];
    }
    async function scanCode(id) {
      if (!live(id)) return;
      try {
        const code = await waitLimit(readCode(snapshot(video, 640)), 6000);
        if (!live(id)) return;
        const key = codeId(code);
        if (key) return go(key);
        if (code) msg.textContent = "请使用本站配套图卡的二维码。";
        timer = setTimeout(() => scanCode(id), 250);
      } catch {
        if (live(id)) noCamera("无法读取图卡码，请重试。");
      }
    }
    async function processImage(source) {
      let image;
      try {
        image = snapshot(source, 1440);
      } catch {
        return noCamera("无法读取画面，请重新拍摄或选择图片。");
      }
      stop();
      const id = sequence;
      if (mode !== "photo") {
        snap.disabled = true;
        capture.hidden = true;
        msg.textContent =
          mode === "qr" ? "正在读取图卡码…" : "正在匹配已登记图片…";
        try {
          const key =
            mode === "qr"
              ? codeId(await waitLimit(readCode(image, true), 6000))
              : await waitLimit(
                  import("./tracking").then((m) => m.matchStill(image)),
                  15000,
                );
          if (!live(id)) return;
          if (key) return go(key);
          noCamera(
            mode === "qr"
              ? "未找到本站图卡码。"
              : "没有匹配到已登记图片。请对准整张图卡、登记教材图或手动选模型。",
          );
        } catch {
          if (live(id)) noCamera("未能完成匹配，请重试或手动选模型。");
        }
        return;
      }
      dialog.classList.add("photo");
      open(
        "照片立体视图",
        `
        <div id="photoViewport"><div id="preparing">正在准备画面…</div></div>
        <p id="depthStatus" role="status">正在加载 3D 组件…</p>
        <div class="depthControls"><label for="strength">立体感</label><input type="range" min="0" max="160" value="90" id="strength" disabled><button id="front">正面</button><button id="tilt">斜视</button><button id="near" aria-pressed="false" disabled>去远景</button></div>
        <div class="privacy">拖动旋转 · 双指缩放 · 单图估计仅展示可见面，不能用于诊断</div>
        <div id="actions"><button id="again" class="primary">重新拍摄</button><button id="pick">换一张图</button></div>`,
      );
      $("#again").onclick = () => start("photo");
      $("#content").append(file);
      $("#pick").onclick = () => file.click();
      try {
        const { showPhoto } = await waitLimit(import("./photo.js"), 12000);
        if (live(id)) dispose = showPhoto(image);
      } catch (e) {
        if (!live(id)) return;
        console.warn("3D viewer", e);
        $("#photoViewport").replaceChildren(image);
        $("#depthStatus").textContent =
          "无法启动 3D，请使用支持 WebGL 2 的浏览器或检查网络后重试。";
      }
    }

    file.onchange = async () => {
      const photo = file.files?.[0];
      if (!photo || !dialog.open) return;
      file.value = "";
      const id = sequence;
      const img = new Image();
      img.src = URL.createObjectURL(photo);
      try {
        await waitLimit(img.decode(), 8000);
        if (live(id)) await processImage(img);
      } catch {
        if (live(id))
          ($("#depthStatus") || msg).textContent =
            "无法读取这张图片，请尝试 JPG 或 PNG。";
      } finally {
        URL.revokeObjectURL(img.src);
      }
    };
    $("#pick").onclick = () => {
      noCamera("请从相册选择图片，或重新打开相机。");
      file.click();
    };
    function found(key) {
      matched = key;
      snap.textContent = key ? "打开 3D 模型" : "拍照匹配";
      msg.textContent = key
        ? "已匹配 · " + models.find((m) => m[0] === key)[1]
        : "对准卡片中间的图案，保持相机稳定";
    }
    async function track(id) {
      msg.textContent = "正在启动图像跟踪…";
      try {
        const cleanup = await waitLimit(
          import("./tracking").then((m) =>
            m.trackVideo({
              video,
              valid: () => live(id),
              found,
              read,
              report: (text) => {
                if (live(id)) msg.textContent = text;
              },
            }),
          ),
          15000,
        );
        if (!live(id)) {
          cleanup?.();
          return;
        }
        dispose = cleanup;
        found(null);
        help = setTimeout(() => {
          if (live(id) && !matched)
            msg.textContent =
              "未匹配到图卡。可调整距离、点拍照匹配或手动选模型。";
        }, 6500);
      } catch {
        if (live(id)) noCamera("图像跟踪暂不可用，请检查网络或手动选模型。");
      }
    }
    function ready() {
      clearTimeout(timer);
      snap.disabled = false;
      snap.textContent =
        mode === "qr" ? "拍照扫码" : mode === "photo" ? "生成浮雕" : "拍照匹配";
      snap.onclick = () => (matched ? go(matched) : processImage(video));
      msg.textContent =
        mode === "qr" ? "正在扫描配套二维码…" : "画面清晰后，点击下方按钮拍摄";
      if (mode === "qr") scanCode(sequence);
      if (mode === "match") track(sequence);
    }
    function switchMode(next) {
      if (next === mode) return;
      mode = next;
      matched = null;
      guide();
      if (stream && video.readyState >= 2) {
        sequence++;
        clearTimeout(timer);
        clearTimeout(help);
        dispose?.();
        dispose = null;
        ready();
      } else if (capture.hidden) noCamera("请选择图片或重新打开相机。");
    }
    for (const key of ["match", "qr", "photo"])
      $("#" + key + "Mode").onclick = () => switchMode(key);
    async function camera() {
      stop();
      matched = null;
      const id = sequence;
      capture.hidden = false;
      snap.disabled = true;
      snap.textContent = "启动相机";
      msg.textContent = "正在请求相机权限…";
      timer = setTimeout(() => {
        if (live(id)) noCamera("相机启动超时，请检查权限或从相册选图。");
      }, 9000);
      try {
        const media = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1440 },
            height: { ideal: 1080 },
          },
          audio: false,
        });
        if (!live(id)) {
          media.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = media;
        video.srcObject = media;
        await video.play();
        if (live(id)) ready();
      } catch {
        if (live(id)) noCamera("相机不可用，请允许相机访问，或从相册选图。");
      }
    }
    guide();
    camera();
  }
  return { start, stop };
}
