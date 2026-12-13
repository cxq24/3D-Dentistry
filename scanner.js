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
export function createScanner({ models, cardURL, open, dialog, choose }) {
  let sequence = 0,
    stream,
    dispose,
    timer;
  function stop() {
    sequence++;
    clearTimeout(timer);
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
    dispose?.();
    dispose = null;
    dialog.classList.remove("photo");
  }
  function start() {
    stop();
    let qr = false;
    open(
      "拍照转 3D",
      `
      <div class="scanModes"><button id="photoMode" aria-pressed="true">图片转 3D</button><button id="qrMode" aria-pressed="false">扫图卡码</button></div>
      <p class="guide"></p>
      <div id="capture"><video muted autoplay playsinline></video></div>
      <p id="msg" role="status"></p>
      <div id="actions"><button id="snap" class="primary" disabled>拍照生成 3D</button><button id="pick">选择图片</button></div>
      <input type="file" accept="image/*" hidden>
      <div class="privacy">图片只在本机处理，不上传</div>`,
    );
    dialog.classList.add("scanning");
    const video = $("#capture video"),
      file = $("#content input"),
      msg = $("#msg"),
      snap = $("#snap"),
      capture = $("#capture");

    const live = (id) => id === sequence && dialog.open;
    function guide() {
      $("#photoMode").setAttribute("aria-pressed", String(!qr));
      $("#qrMode").setAttribute("aria-pressed", String(qr));
      $(".scanning .guide").textContent = qr
        ? "对准配套图卡的二维码，打开对应的教学模型。"
        : "对准牙齿、口腔或颅骨图，尽量让图片占满画面。" +
          (globalThis.dentalFiles
            ? "深度模型已内置。"
            : "首次生成需加载约 39 MB，建议使用 Wi-Fi。");
    }
    function noCamera(text) {
      stop();
      capture.hidden = true;
      snap.disabled = false;
      snap.textContent = "重开相机";
      snap.onclick = camera;
      msg.textContent = text;
    }
    function openCard(code) {
      const index = models.findIndex(
        ([id]) => code === "dentistry:" + id || code === cardURL(id),
      );
      if (index < 0) return false;
      stop();
      dialog.close();
      choose(index);
      return true;
    }
    async function scanCode(id) {
      if (!live(id)) return;
      try {
        const code = await waitLimit(readCode(snapshot(video, 640)), 6000);
        if (!live(id)) return;
        if (code && openCard(code)) return;
        if (code) msg.textContent = "请使用本站配套图卡的二维码。";
        timer = setTimeout(() => scanCode(id), 220);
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
      if (qr) {
        msg.textContent = "正在读取图卡码…";
        try {
          const code = await waitLimit(readCode(image, true), 6000);
          if (live(id) && !openCard(code))
            noCamera("未找到本站图卡码，请重新拍摄或选择图片。");
        } catch {
          if (live(id)) noCamera("图卡码读取失败，请重试。");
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
      $("#again").onclick = start;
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
    function ready() {
      clearTimeout(timer);
      snap.disabled = false;
      snap.textContent = qr ? "拍照扫码" : "拍照生成 3D";
      snap.onclick = () => processImage(video);
      msg.textContent = qr
        ? "正在扫描配套二维码…"
        : "画面清晰后，点击下方按钮拍摄";
      if (qr) scanCode(sequence);
    }
    function mode(value) {
      if (qr === value) return;
      qr = value;
      guide();
      if (stream && video.readyState >= 2) {
        sequence++;
        ready();
      }
    }
    $("#qrMode").onclick = () => mode(true);
    $("#photoMode").onclick = () => mode(false);
    async function camera() {
      stop();
      const id = sequence;
      capture.hidden = false;
      snap.disabled = true;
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
