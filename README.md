# 齿镜 3D

手机和桌面浏览器的口腔解剖教学图谱。需要 WebGL 2。无需账号。模型库默认显示 100 个本地主题，包含 52 个牙位和 48 个组合视图。26 个分层示意覆盖 32 个恒牙和 20 个乳牙牙位。另有 248 份联网参考，可从同一入口切换。摄像头可实时匹配指定教材图并叠加已有模型。模型未经临床精度验证，仅供教学观察。

[进入课堂](https://dentistry-atlas.pages.dev/) · [上颌左中切牙 FDI 21](https://dentistry-atlas.pages.dev/#tooth=fdi21) · [中切牙分层示意](https://dentistry-atlas.pages.dev/#tooth=incisor) · [上下颌恒牙列](https://dentistry-atlas.pages.dev/#tooth=bothArches)

[下载带课堂二维码的 PNG 海报](https://dentistry-atlas.pages.dev/posters/Dentistry-3D.png) · [下载 A4 海报 PDF](https://dentistry-atlas.pages.dev/posters/Dentistry-3D-A4.pdf) · [仓库原图](public/posters/Dentistry-3D.png) · [牙位、模型与资料对照表](COVERAGE.md)

## 项目背景

这是一位口腔医学教师为课堂设计的中文 3D 图谱。老师把二维码放进课件，学生用手机扫码，在浏览器中观察牙体和牙列、旋转放大、对照内部组织。课堂的优先需求是快速找到正确牙位、看清形态、辨认材料来源，在中国大陆手机网络下也尽量减少首次加载和对外部服务的依赖。

[课堂图卡](https://dentistry-atlas.pages.dev/#cards) · [A4 打印版](https://dentistry-atlas.pages.dev/lessons/classroom.pdf) · [手机直接扫描](https://dentistry-atlas.pages.dev/#scan) · [扫描入口二维码](https://dentistry-atlas.pages.dev/lessons/scan.png)

[本地模型](https://dentistry-atlas.pages.dev/#library) 和 [联网参考](https://dentistry-atlas.pages.dev/#references) 分页展示。输入关键词后点击「搜索」或按回车提交。输入过程中列表保持不变，分类及下拉筛选沿用上次提交的关键词。重置可同时清空输入、已提交的关键词和筛选。两个分类分别显示匹配数量。例如搜索 21，本地有 1 个牙位，联网有 5 份资料。切换分类保留搜索词、颌位、牙类、侧别及两边都有的专题。当前分类没有结果时可直接跳转查看另一类的命中项。每个主题给出观察要点，单牙外形和示意都提供组织讲解。教学文字仍需授课教师核对。

| 教学目的 | 当前材料 | 适合的操作 |
| --- | --- | --- |
| 观察牙冠、牙根、左右侧或牙列位置 | 数据库外形，28 个单牙和 3 组完整牙列（均不含第三磨牙） | 旋转、缩放、整体着色，单牙可切换对侧 |
| 观察牙列分区、咬合、牙龈、颌骨 | 6 个分区、3 组咬合、3 组牙龈、3 组颌骨视图 | 移动几何剖切面、选择单牙，牙龈或颌骨可单独改色 |
| 观察乳牙、第三磨牙 | 12 个左右共用的示意模型，按 24 个牙位分别检索 | 切换教学外形与剖面，结合联网标本复核 |
| 辨认口底与舌、唾液腺、舌骨上肌、颌面骨、颞下颌关节、鼻腔、软腭、咽与吞咽相关结构 | 30 个区域解剖视图 | 旋转、重点结构改色和几何剖切 |
| 讲解牙釉质、牙本质、牙髓、牙骨质 | 26 个分层示意 | 纵剖、组织标注、分层显隐和配色 |
| 观察髓腔、变异、乳牙、颞下颌关节等 | 248 份联网参考 | 查看原作者模型、来源与授权信息，需联网 |

数据库单牙外形只有牙体表面，牙冠和牙根标注用于大致定位。可展开「组织讲解与来源」阅读釉质等组织的作用。牙髓位置和组织显隐仅在有分层的示意上展示。切换剖面会改变来源和方向，左右侧共用示意。[上颌第一磨牙](https://dentistry-atlas.pages.dev/#tooth=upperMolar) 对应 16/26，[上颌第二磨牙](https://dentistry-atlas.pages.dev/#tooth=upperMolar2) 对应 17/27。两种示意均采用双颊根、一腭根的形态，剖面经过两条颊根。牙根、根管数目和走行有个体差异。

[牙龈与牙列](https://dentistry-atlas.pages.dev/#tooth=bothArchGum)、[颌骨与牙列](https://dentistry-atlas.pages.dev/#tooth=bothArchBone) 等 48 个组合视图的「看剖面」提供可移动的几何剖切面。剖切只截断表面网格，不能显示真实的骨小梁、髓腔等内部组织。可从「单牙剖面」选择组合中的牙位进入分层示意。

### 如何理解牙位和参考份数

- 点选[下颌左尖牙](https://dentistry-atlas.pages.dev/#tooth=fdi33)后，外形、剖面的标题下方均显示「牙位 · FDI 33」。直接打开未指定侧别的[通用图卡](https://dentistry-atlas.pages.dev/#tooth=lowerCanine)时显示 33 / 43。
- 「教学参考」只列当前主题的关联作品，优先展示同牙位资料。同等条件下优先院校作品。点开[下颌左尖牙](https://dentistry-atlas.pages.dev/#tooth=fdi33)，可切换牙体外形、牙髓解剖、理想形态。作品较多时用下拉框选择。资料来源一栏显示发布者，展开可见原题名、原站及授权。需要跨主题查找时进入「模型库 → 联网参考」，选中作品后可切回对应的本地外形或剖面。
- 可在[腭帆提肌](https://dentistry-atlas.pages.dev/#tooth=levatorArch)、[咽缩肌群](https://dentistry-atlas.pages.dev/#tooth=constrictorsArch)和[骨性鼻中隔与硬腭](https://dentistry-atlas.pages.dev/#tooth=septumArch)中观察空间关系。组合模型中的牙弓帮助定位，不能据此判断肌肉起点。修复学资料可在联网参考筛选「窝洞分类」「固定修复」「活动义齿」，对照局部形态。英文原作可能使用美国通用编号，本站检索按 FDI。牙位和病例请结合原作说明核对。
- 52 个牙位中有 26 个具备单一牙位匹配的院校资料。其余按左右共用、对侧同名牙、同类示例或牙列背景标注。下颌右乳侧切牙 82 的镜像作品源于 72。组合的区域对照可能包含本地模型未展示的结构，例如关节盘。完整关联和原作链接见 [COVERAGE.md](COVERAGE.md)。
- 乳牙和第三磨牙采用本站程序化教学外形，左右共用，演示一种形态。不能用于判断特定侧别的细节或患者的牙根、根管数量。教学文字与示意形态须由任课教师审阅。

开发者和 AI 接手请阅读 [AGENTS.md](AGENTS.md)，了解演进过程、已实现范围、资料对应关系和回归测试。

## 学生的修改会保存在哪里

颜色、组织显隐、风格及剖切位置只在当前页面内存中使用。刷新回到初始状态，其他设备与新标签页不受影响。可点「恢复默认」恢复当前风格的配色及显示全部组织。课堂站点只提供静态文件，没有供学生保存公共模型或修改课程资料的接口。

「登记教材图」单独使用本机浏览器的 IndexedDB，供下次识别。共用设备的同一个浏览器配置文件可以看到已登记的资料，用完后请删除。普通改色不会触发登记。联网参考使用原站播放器，第三方站点的浏览记录和存储由原站控制。

## 课堂使用

1. 投影打开「模型库 → 课堂图卡」，点一张图放大。也可以打印上面的 A4 版并剪开。学生用手机系统相机扫入口二维码，或从首页点「扫描 3D」。使用支持 WebGL 2 的 HTTPS 浏览器并允许相机权限。
2. 在「实时匹配」中对准一张完整图卡，让独特图案居中，保持清晰、避免反光。内置 21、23、24、36、上颌恒牙列和上下颌恒牙列。识别时画面叠加外形，点「打开 3D 模型」进入可旋转的主视图。没有相机也可「选择图片」从相册匹配。未命中可手动选模型。
3. 自有素材用「登记教材图」先选关联牙位或牙列，再选有权使用的脱敏图片。在当前浏览器登记后重扫同一张图。登记文件含灰度图及特征，保存在本站的 IndexedDB，可逐张删除。每个模型一张，最多 6 张。清除网站数据会移除登记内容。教师手机上的自定义登记不会自动同步给学生。普通扫描、相册匹配和照片浮雕不保存或上传照片。请勿使用含患者身份信息的图片。
4. 模型库支持名称、别名、英文、FDI、专题及上下颌、牙类、左右侧、资源类型组合查询。试搜「上颌中切牙」对照 11 和 21，点 21 依次试「看外形」「看剖面」「教学参考」。清屏后轻触画面切换工具栏。拖动旋转，双指缩放或平移。可切换写实与教材风格，分层模型可分组织改色。
5. 「扫图卡码」用 jsQR 识别 26 张二维码图卡，兼容旧版 `dentistry:` 编号和生产网址。「照片浮雕」才运行下文的单图深度估计。没有自动判别疾病、分割陌生口内照片或从照片重建真实牙体的能力。
6. 联网参考点选后才向 Sketchfab 请求播放器。145 份来自院校账号，103 份来自其他作者或项目。只有 CC BY 4.0 预览图通过 API 取得并转成 WebP。其他条目只嵌入原站。原名、来源及许可见 references.json，作品网址为 https://sketchfab.com/models/ 后接 uid。

「课堂二维码」取当前站点根路径。已有纸质图卡使用 https://dentistry-atlas.pages.dev/ 。变更域名时请更新 main.js 的 classroomURL 和扫描入口二维码，保留旧链接的兼容性。

## 实时匹配的范围与许可

- [MindAR](https://github.com/hiukim/mind-ar-js) 使用 MIT 许可。项目固定 npm 的 mind-ar 1.2.5，在 public/mindar/ 保存图像跟踪所需的三个发行文件及原许可。按需从同域加载。每个登记图的特征对应一个本地模型 ID。相似教材图仍可能误匹配，教学前核对屏幕显示的牙名和 FDI。模型叠加位置用于演示，无法测量真实尺寸。
- [SegmentAnyTooth](https://github.com/thangngoc89/SegmentAnyTooth) 代码为 MIT。[预训练权重协议](https://github.com/thangngoc89/SegmentAnyTooth/blob/main/SegmentAnyTooth_license_agreement.pdf) 要求签署申请且限定内部研究、测试和评估。本站未接入其权重，也未验证教材图逐牙识别。
- [Teeth3DS](https://github.com/abenhamadou/3DTeethSeg_MICCAI_Challenges) 为带标注的三维颌扫描数据。项目列出的 CC BY-NC-ND 4.0 许可限制改编材料的再发布。本站未将扫描数据拆分发布，也未用它识别照片。

## 外形与分层的来源

[BodyParts3D 4.0](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/README_e.html) 提供 28 个恒牙表面模型（FDI 11–17、21–27、31–37、41–47）。来源为 IS-A 网格简化版。atlas.json 记录每项的 FMA、文件标识和英文原名。程序只对单牙做刚体旋转、居中、等比缩放和格式转换。48 个组合视图保留各结构的原始相对位置，不包含智齿。每项可用 #tooth=fdi21 等地址直接打开。模型可用于辨认外形及位置，不能视作标准牙长、牙尖细节、根管数或咬合关系的依据。

BodyParts3D, © The Database Center for Life Science licensed under [CC Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/).

组合素材来自同一版 BodyParts3D。导入脚本核对牙龈 FJ1252、FJ1253，左、右上颌骨 FJ3269、FJ3375 及下颌骨 FJ3289 的原始名称、FJ 和 FMA 编号。区域解剖使用 58 个额外的骨、肌、韧带、舌、软骨和腺体等结构网格。较大的咽部网格进一步简化，保留来源编号。导入脚本按文件头验证来源，保留空间关系。多个教学视图使用同一套数据。

26 种分层示意保留各自图卡和编号，左右同名牙共用一份剖面。上颌中切牙示意的外形取自 FJ1265（21），转为牙冠朝上的方向并经过体素化和平滑。全部内部组织和其他 25 个示意外形均为程序化近似。未将邓迪大学题名和描述不一致的两条记录（14f64de96c2b40bebaceb04ff582686f、b77dcbc5052e4740b87cdb1964649742）纳入参考资料。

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

执行 `node tools/coverage.mjs` 检查牙位覆盖、双向关联、资源完整性及作品去重，并生成对照表。

安装 Python Playwright，并确保系统路径中有名为 `chromium` 的浏览器可执行文件，运行 `npm run smoke`。测试拦截本地测试域名的请求并使用构建目录响应，验证桌面和手机布局、组织图层、模拟相机、相册与离线资源。测试域名不可对外分享。

用 `python -m http.server 4176 --directory dist` 提供本地构建，再运行 `python tools/interaction.py` 验证扫码不依赖模型、清屏、资源复用和联网参考入口。执行 `python tools/session_test.py` 检查两次独立会话之间的颜色、图层、刷新和恢复默认，并监测本站存储和写入请求。

运行 python tools/catalog_test.py http://127.0.0.1:4176/ 验证分类切换、双分类计数、联网作品去重、专题筛选、外形与分层切换、来源信息和弹窗返回状态。测试会拦截 Sketchfab 播放器请求。

实时匹配测试及素材重建需要 Python Playwright、系统 Chromium、支持 WebGL 2 的驱动和中文字体。在构建目录的服务运行时执行下列测试，覆盖模拟视频切换、相册、空白输入和本地登记删除。离线测试需先运行 `npm run package`。

    python tools/match_test.py http://127.0.0.1:4176/
    python tools/match_test.py offline

如需重建内置图卡，先更新 lessons.json，再单独从 public 目录提供服务。在另一个终端执行第二条命令。工具会重新绘制 WebP 并将中间图案编译到 atlas-v1.mind。目标顺序必须与清单一致。更换目标集请同时更新版本路径、缓存规则、打包脚本和测试。重新构建并运行 smoke 后可将 artifacts/lesson-cards.pdf 复制到 public/lessons/classroom.pdf，再次构建发布。

    python -m http.server 4360 --bind 127.0.0.1 --directory public
    python tools/lesson_cards.py http://127.0.0.1:4360/

仅重新建模时需另装 numpy、scipy、scikit-image、trimesh、fast-simplification。从上述 DBCLS 下载 isa_BP3D_4.0_obj_99.zip 后执行 python tools/import_atlas.py 文件路径。然后运行 python tools/teeth.py 和 sh tools/compress.sh 重建示意。运行 Vite 开发服务器后，用 python tools/atlas_thumbs.py http://127.0.0.1:5173/ 重新渲染外形缩略图及上颌磨牙、乳牙和第三磨牙示意图。请使用实际 Vite 地址。


## 照片立体视图与验证

照片在浏览器本机处理，不上传。首次生成时才从本站加载约 39 MB 的量化模型和运行库，后续可复用浏览器缓存。单文件离线版内置资源。Web Worker 使用 ONNX Runtime Web 的单线程 WASM 后端运行 Depth Anything V2 Small，模型输入长边为 294 像素。页面把相对深度映射到网格高度，用最长边 1440 像素以内的原图作纹理。下载无进度 20 秒或推理超过 30 秒会保留明暗浮雕并提供重试。

单张照片只能估计可见表面的相对起伏。视角有限，不能恢复背面、被遮挡的牙根、内部结构或从人脸推断真实颅骨。普通平面图、反光、低对比度及文字都可能导致误差。请只选取教学所需的局部图片，软件没有自动筛选身体部位或口腔疾病的功能。不得据此测量或诊断。

模型来源见 public/notices.txt 和 public/depth/。运行 node tools/prepare-depth.mjs 可核对 SHA-256 并更新对应版本的本地运行库。权重分两段保存以符合 Pages 单文件大小限制。更换版本需同步修改资源路径、大小、校验和及工作线程版本。

用 python tools/scan_test.py http://127.0.0.1:4176/ 测试模拟摄像头、相册、立体感、取消与下载失败重试。用 python tools/scan_test.py offline 测试离线包。示例取自图谱中的单牙图和邓迪大学恒牙列缩略图，仅作功能测试，未经临床验证。
