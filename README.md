# 齿境 3D

手机和桌面浏览器的口腔解剖教学图谱。需要 WebGL 2。无需注册，不保存照片。主库有 31 项数据库外形、12 项分层示意，联网拓展库有 63 项。模型未经临床精度验证，仅供教学观察。

[进入课堂](https://dentistry-atlas.pages.dev/) · [上颌左中切牙 FDI 21](https://dentistry-atlas.pages.dev/#tooth=fdi21) · [中切牙分层示意](https://dentistry-atlas.pages.dev/#tooth=incisor) · [上下颌恒牙列](https://dentistry-atlas.pages.dev/#tooth=bothArches)

## 项目背景

这是一位口腔医学教师为课堂设计的中文 3D 图谱。老师把二维码放进课件，学生用手机扫码，在浏览器中观察牙体和牙列、旋转放大、对照内部组织。课堂的优先需求是快速找到正确牙位、看清形态、辨认材料来源，在中国大陆手机网络下也尽量减少首次加载和对外部服务的依赖。

当前版本有两个检索入口。主库提供本地可加载的外形与分层模型，拓展库通过 Sketchfab 原站播放器补充院校资料。**“恒牙外形图谱”是数据库外形的说明标题**，没有额外一组模型。选择不同材料时，能操作的结构也不同。

| 教学目的 | 当前材料 | 适合的操作 |
| --- | --- | --- |
| 观察牙冠、牙根、左右侧或牙列位置 | 数据库外形，28 个单牙和 3 组牙列 | 旋转、缩放、整体着色，单牙可切换对侧 |
| 讲解牙釉质、牙本质、牙髓、牙骨质 | 12 个分层示意 | 纵剖、组织标注、分层显隐和配色 |
| 观察髓腔、变异、乳牙、颞下颌关节等 | 63 个联网拓展条目 | 查看原作者模型、来源与授权信息，需联网 |

单牙外形没有可独立显示的内部组织。分层示意中的结构标签用于辨认组织，当前没有为所有条目编写逐项讲解。授课时可先展示 21 的外形，再切到中切牙分层示意，说明哪些内部结构经过简化。

**开发者和 AI 接手请先读 [AGENTS.md](AGENTS.md)**。其中记录了项目演进、数据对应关系、已验证范围和待讨论的统一模型库方案。统一入口和新增教学讲解尚未实施，照片转 3D 的优化也已暂停。

## 课堂使用

1. 把部署包上传到 Cloudflare Pages，打开生产域名，点“课堂二维码”下载入口码。该二维码指向当前站点根路径，请避免用临时预览地址制作课件。
2. 学生可用中文名、牙位（例如 FDI 21）、英文名或别名检索，两库间可以保留关键词跳转。主库可按外形或示意、上下颌、左右侧和牙类筛选。拓展库可按专题、颌位、牙类、来源筛选。点牙名旁箭头可跳回主库。拖动旋转，双指缩放和平移。外形图谱支持整体着色，分层示意支持组织颜色、显隐和纵剖面。切换风格会重新应用预设颜色。
3. 右上角“清屏”可放大至整个窗口。轻触画面切换工具栏，可选择冠面、侧面和风格。分层示意还支持纵剖面。右上角退出。浏览器支持时使用原生全屏，否则使用视口铺满模式。
4. 点“拍照转 3D”后允许相机权限，对准牙齿、牙列、口腔或颅骨插图，点“拍照生成 3D”。也可从相册选图。默认直接处理整张图，不查询或切换图库。明暗浮雕预览出现后可以先拖动，深度估计完成后画面自动更新。支持双指缩放和平移、“正面”“斜视”和立体感调节。“去远景”会按估计的深度和画面中心区域隐藏部分背景，可能误删结构，可点“全图”恢复。
5. 单独点“扫图卡码”后才用 jsQR 打开配套二维码指定的模型，支持旧版 dentistry: 编号和新版网址。手机系统相机也能直接扫新版二维码。
6. 拓展模型使用 Sketchfab 官方嵌入播放器，点选后联网打开。62 项由邓迪大学牙科学院账号 DundeeDental 发布，另有一项来自 In Between Studio 的个人印模。仅署名许可（CC BY 4.0）条目使用从 Sketchfab API 获取并转成 WebP 的预览图。其余条目只嵌入原站播放器。原名、来源及授权字段见 references.json，来源网址为 https://sketchfab.com/models/ 后接 uid。

图卡默认指向 https://dentistry-atlas.pages.dev/ 。更换域名时请更新 main.js 的 classroomURL 并重新生成图卡。

## 外形与分层的来源

[BodyParts3D 4.0](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/README_e.html) 提供 28 个恒牙表面模型（FDI 11–17、21–27、31–37、41–47）。来源为 IS-A 网格简化版。atlas.json 记录每项的 FMA、文件标识和英文原名。程序只对单牙做刚体旋转、居中、等比缩放和格式转换。三组牙列视图保留相对位置，不包含智齿。每项可用 #tooth=fdi21 等地址直接打开。模型可用于辨认外形及位置，不能视作标准牙长、牙尖细节、根管数或咬合关系的依据。

BodyParts3D, © The Database Center for Life Science licensed under [CC Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/).

原有 12 种分层示意保留各自图卡和编号，左右同名牙共用一份剖面。上颌中切牙示意的外形取自 FJ1265（21），转为牙冠朝上的方向并经过体素化和平滑。全部内部组织和其他 11 个示意外形均为程序化近似。未将邓迪大学题名和描述不一致的两条记录（14f64de96c2b40bebaceb04ff582686f、b77dcbc5052e4740b87cdb1964649742）纳入拓展库。

## 开发与发布

使用 Node.js 22.12+，本次测试用 Node.js 24。预生成的 GLB、缩略图和深度模型资源都在 `public/`，无需安装建模工具。常规开发无需 API 密钥。

在项目根目录安装依赖并启动开发服务器。

    npm ci
    npm run dev

只构建网页时运行 `npm run build`，静态文件输出到 `dist/`。如需同时生成部署包和离线版，运行以下命令。

    npm run package

最后一条命令需要 Python 3，会生成 artifacts/dentistry-pages.zip 及 dentistry-offline.html。离线版可下载到电脑后用 Chrome 或 Edge 打开。手机相机需要安全上下文，请用 HTTPS 生产站点。

现有生产站点是 Cloudflare Pages 的 `dentistry-atlas` 项目，生产分支为 `main`，采用直接上传。GitHub 保存源码和素材，推送代码与发布站点是两个独立操作。需要发布时，可在已授权的机器上运行 `npm run deploy`，也可在 Cloudflare 控制台向现有项目上传 `artifacts/dentistry-pages.zip`。部署包根目录包含 `index.html`。不要将部署凭据放进代码或浏览器。发布后检查生产域名、课堂扫码和手机权限。

## 验证与模型生成

安装 Python Playwright，并确保系统路径中有名为 `chromium` 的浏览器可执行文件，运行 `npm run smoke`。测试拦截本地测试域名的请求并使用构建目录响应，验证桌面和手机布局、组织图层、模拟相机、相册与离线资源。测试域名不可对外分享。

用 python -m http.server 4176 --directory dist 提供本地构建，再运行 python tools/interaction.py 验证扫码不依赖模型、清屏、资源复用和拓展模型入口。

运行 python tools/catalog_test.py http://127.0.0.1:4176/ 验证模型查询、跨库检索、外形与分层切换、来源信息和弹窗返回状态。测试会拦截 Sketchfab 播放器请求。

仅重新建模时需另装 numpy、scipy、scikit-image、trimesh、fast-simplification。从上述 DBCLS 下载 isa_BP3D_4.0_obj_99.zip 后执行 python tools/import_atlas.py 文件路径。然后运行 python tools/teeth.py 和 sh tools/compress.sh 重建示意。运行 Vite 开发服务器后，用 python tools/atlas_thumbs.py http://127.0.0.1:5173/ 重新渲染外形缩略图。请使用实际 Vite 地址。


## 照片立体视图与验证

照片在浏览器本机处理，不上传。首次生成时才从本站加载约 39 MB 的量化模型和运行库，后续可复用浏览器缓存。单文件离线版内置资源。Web Worker 使用 ONNX Runtime Web 的单线程 WASM 后端运行 Depth Anything V2 Small，模型输入长边为 294 像素。页面把相对深度映射到网格高度，用最长边 1440 像素以内的原图作纹理。下载无进度 20 秒或推理超过 30 秒会保留明暗浮雕并提供重试。

单张照片只能估计可见表面的相对起伏。视角有限，不能恢复背面、被遮挡的牙根、内部结构或从人脸推断真实颅骨。普通平面图、反光、低对比度及文字都可能导致误差。请只选取教学所需的局部图片，软件没有自动筛选身体部位或口腔疾病的功能。不得据此测量或诊断。

模型来源见 public/notices.txt 和 public/depth/。运行 node tools/prepare-depth.mjs 可核对 SHA-256 并更新对应版本的本地运行库。权重分两段保存以符合 Pages 单文件大小限制。更换版本需同步修改资源路径、大小、校验和及工作线程版本。

用 python tools/scan_test.py http://127.0.0.1:4176/ 测试模拟摄像头、相册、立体感、取消与下载失败重试。用 python tools/scan_test.py offline 测试离线包。示例取自图谱中的单牙图和邓迪大学恒牙列缩略图，仅作功能测试，未经临床验证。
