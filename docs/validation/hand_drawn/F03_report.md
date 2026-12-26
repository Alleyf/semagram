# F03 手画复刻报告（framework，956×486）

## 1. 最终指标（Round 11）

| 门禁 | 指标 | 结果 | 阈值 | 判定 |
| --- | --- | --- | --- | --- |
| `verify --fast --strict`（Chrome） | meanAbs | **12.24** | ≤ 14 | **PASS** |
| `verify --fast --strict`（Chrome） | inkIoU | **0.680** | ≥ 0.45 | **PASS** |
| `verify --fast --strict`（Chrome） | ssim | 0.7591 | — | — |
| `verify --fast --strict`（Chrome） | inkIoU_soft | 0.665 | — | — |
| `verify --fast --strict`（Chrome） | diffInk | 31301 | — | — |
| `verify` 残差分解（Chrome） | missing / extra / inkTone / bgTone / shade | 31.3% / 19.1% / 30.2% / 5.1% / 14.3% | — | — |
| `verify --fast --strict --renderer inkscape` | meanAbs | **11.83** | ≤ 14 | **PASS** |
| `verify --fast --strict --renderer inkscape` | inkIoU | **0.692** | ≥ 0.45 | **PASS** |
| `verify --fast --strict --renderer inkscape` | ssim | 0.7686 | — | — |
| `verify --fast --strict --renderer inkscape` | inkIoU_soft | 0.675 | — | — |
| `verify --fast --strict --renderer inkscape` | diffInk | 31719 | — | — |
| `verify` 残差分解（Inkscape） | missing / extra / inkTone / bgTone / shade | 20.3% / 21.3% / 37.4% / 5.8% / 15.2% | — | — |
| benchmark vector 门 | SSIM | **0.7727** | ≥ 0.90 | FAIL |
| benchmark vector 门 | ssim_soft | 0.8588 | — | — |
| benchmark vector 门 | foreground IoU | **0.7847** | ≥ 0.85 | FAIL |
| benchmark vector 门 | MAE | **0.04836** | ≤ 0.05 | **PASS** |
| benchmark 结构门 | text / 几何 / 位图 | 73 / 169 / 58 | text ≥ 3、几何 ≥ 10、无 flat 位图 | **PASS** |
| benchmark 结构门 | `mosaic_cells` / `mosaic_suspect` | 0 / false | ≤ 400 | **PASS** |
| benchmark 结构门 | `flat_assets` | 0 | 0 | **PASS** |
| benchmark `pixel_gate` | 综合 | **false** | 全过 | FAIL（SSIM/IoU 未达） |

- 编译：`compile ok`，956×486，SVG 结构计数 text=73、path=40、rect=36、ellipse=0、line=33、image=58、g=97；SVG 253KB。
- **verify 硬门通过**（Chrome 12.24 / Inkscape 11.83，均 ≤ 14；inkIoU 0.680 / 0.692 ≥ 0.45），已导出 `docs/validation/hand_drawn/F03.svg`。
- **benchmark 指标继续提升**：SSIM 0.7671 → **0.7727**（+0.0055），ssim_soft 0.8534 → **0.8588**，foreground IoU 0.7803 → **0.7847**，MAE 0.04925 → **0.04836**（−0.00089，仍 ≤ 0.05）。`pixel_gate` 仍因 SSIM < 0.90、IoU < 0.85 未通过。
- 迭代记录：Round 6 结束 15.76 / 0.577（Chrome）、15.51 / 0.591（Inkscape），SSIM 0.6772 / IoU 0.7392 / MAE 0.0620 → Round 7 删除红面板左卡多余内容 15.60 → 图标裁成无损 PNG 位图 13.70 → 3 个 doc 图标回退为图元（消除 flat_assets）13.88 → 卡片边框重定位 13.81 → 直线箭头加粗/箭头放大 13.73 → 编号框/灰色方块/偏好对框/底部红字校准 13.61 → 画布底色 #fdfdf7 + 徽章左移 1px 13.56（Inkscape 口径）→ Round 8 卡片边框/箭头/面板校准 12.68（Inkscape）、SSIM 0.7388 / IoU 0.7682 / MAE 0.0517 → Round 9 几何微移 + doc 宏重绘 + 文字坐标下降 + RAG 标签重做 + 曲线箭头微移 12.03（Inkscape）、SSIM 0.7536 / IoU 0.7772 / MAE 0.0490 → Round 10 全量文字换 Comic Sans MS 并逐行重拟合 + 全局文字 blur 0.6→0.5 12.06（Inkscape）、SSIM 0.7671 / IoU 0.7803 / MAE 0.04925 → Round 11 剩余 3 行 Ink Free 换 Comic Sans MS + 15 行文字坐标下降 11.83（Inkscape）、SSIM 0.7727 / IoU 0.7847 / MAE 0.04836。

## 1.1 Round 8 改动与收益

本轮只做局部精修，未重写、未新增位图、未引入色块网格：

- **6 个虚线卡片边框重定位 + 边框样式**：按参考逐边实测修正 p3 左/右卡（底边原短 8~9px，改为 y=364.5/365.5、h=96.5/96）、绿左/右卡、红左/右卡；边框 `blur=0.8 → 0.2`、逐卡 `dashoffset` 对齐点阵相位（0/0/1/2/3/3）。SSIM 0.7234 → 0.7348，MAE 13.56 → 13.49，soft 0.8070 → 0.8222。
- **15 条直线箭头端点校准**：按参考墨迹 bbox 修正起止点（如 L126 y1 116→111/y2 174→169、L133 y1 372→364、L105 x1 544→549、L108 x1 704→706/x2 664→667 等）。MAE 13.49 → 13.42，SSIM 0.7348 → 0.7363。
- **面板边框位置与底色**：黄/绿/红面板上移 1px（黄 y=238 h=233、绿 y=212 h=125、红 y=347 h=125）；绿/红面板底色 `#fbfdf9`/`#f7f7ef` → `#fefef6`（参考实测 254,254,246）。MAE 13.42 → 13.18，SSIM 0.7363 → 0.7388。
- **无效尝试（已回退）**：全局文字 `stroke=` 加粗（sw 0.3~1.0，MAE +0.02~0.06，SSIM 略升）、全局文字 blur 0.15~1.2（0.6 为局部最优）、全局换 Comic Sans MS/MV Boli/Segoe Print（字形宽度与基线不匹配，局部误差 +16~+100k）、箭头全局加粗/放大（sw 1.8~2.2、arrow_size 8~10，MAE +0.09~0.77）、面板边框改色/去模糊（均变差）。

## 1.2 Round 9 改动与收益

本轮只做局部精修，未重写、未新增位图、未引入色块网格：

- **24 处几何微移**（按逐元素移除差分定位误差贡献，再以整图 MAE 验证）：面板 1 五条箭头端点校准（如 L37 +2,-4、L39 -1,+2、L49 +4,-1、L50 +4,0）；面板 2 箭头（L105 y-3、L104 +2,-1、L102 y+1、L103 x+1、L108 x-1、L106 x-1、L38 x+1、L101 y+1）；右列三条箭头（L126 -1,+1、L133 -1,0、L129 +1,+2）；相似度柱状图 3 根柱左移 1px；编号 3 圆 cy 223→224；编号 1 框 x 23→22；灰方块 x 190→189；红右卡曲线箭头 -2,+4。MAE 0.05171 → 0.05048（−0.00123），SSIM 0.7388 → 0.7448，IoU 0.7682 → 0.7696，soft 0.8255 → 0.8310。
- **doc 宏重绘**：页面 19×25 → 20×25、填充 #f4f4f0 → #fdfdf7、边框 sw 1.5 → 1.2、blur 0.8 → 0.4；三条横线拆为独立 path（sw 1.5，颜色 #444/#888/#555）；右下折角由实心三角改为沙漏形描边（两个三角形）。MAE 0.05048 → 0.05039（−0.00009），SSIM 0.7448 → 0.7462，IoU 0.7696 → 0.7707，soft 0.8310 → 0.8329。
- **文字坐标下降**（x/y/size/letter_spacing/scale_x，逐行以整图 MAE 为目标并加 SSIM/IoU 护栏）：25 行文字微调，如 L75 Med-LVLM ls 0.71→1.31、L55 Retriever y 97.5→95.5、L182 Image y 416→414/size 12.1→11.3、L159 Think it by Self size 13.17→12.37、L59 (Pathology) y 177→176、L248 Image y 407→409.5、L217 Image y 267→269、L156 Original Image size 11→10.2、L187 Med-LVLM ls 0.77→0.6、L171 Med-LVLM x 103.5→105、L207 Med-LVLM x 565→563、L222 Med-LVLM y 264→266、L242 Med-LVLM size 11.5→9.9、L260 Copied homework ls 1.81→1.21、L261 Avoid Interference scale_x 1.25→1.28。MAE 0.05039 → 0.04983（−0.00056），SSIM 0.7462 → 0.7497，IoU 0.7707 → 0.7738，soft 0.8329 → 0.8375。
- **4 个 RAG 标签重做**：原 Comic Sans MS bold size 11.9/14、scale_x 1.562/1.25、letter_spacing -1.11/0 导致字形挤压且整体偏左；改为 Arial bold size 11、scale_x 0.95、letter_spacing 1.0、blur 0.6，并按参考实测中心重定位（x=110/268.5/562/730，y=447/445/296/434）。MAE 0.04983 → 0.04930（−0.00053），SSIM 0.7497 → 0.7515，IoU 0.7738 → 0.7754，soft 0.8375 → 0.8395。
- **8 条曲线箭头微移**：p3 左/右卡与绿/红卡曲线箭头整体平移（L173 +0,+2；L174 +2,+2；L189 -2,+2；L190 +2,+2；L210 -2,-2；L255 +1,+1；L256 -2,-2）。MAE 0.04930 → 0.04913（−0.00017），SSIM 0.7515 → 0.7527，IoU 0.7754 → 0.7763，soft 0.8395 → 0.8408。
- **第二轮文字微调**（7 行）：L55 Retriever x 367→365、L248 Image y 407→409.5、L217 Image x 666→665、L182 Image size 12.1→11.3、L242 Med-LVLM size 11.5→9.9、L253 Med-LVLM y 393.5→397.5。MAE 0.04913 → 0.04900（−0.00013），SSIM 0.7527 → 0.7536，IoU 0.7763 → 0.7772，soft 0.8408 → 0.8421。
- **无效尝试（未保留）**：L223 换字体网格（MV Boli/Comic Sans MS/Segoe Print/Ink Free，最佳 MV Boli sx 0.9 ls 1.0 blur 0.5 局部 185.7k，但整图 MAE 0.05174 差于基线 0.05171）；10 条主文字 blur 0–0.6 × stroke 0–0.7 扫描（blur 0.6 仍最优，加 stroke 均变差）；L75 Med-LVLM 参数网格（局部最优 22.7k，整图 MAE 不变 0.04929）；L64 标题 x/size/ls/scale_x 微调（无整图收益）；L226 Learn How to Copy y 微调（无收益）。

## 1.3 Round 10 改动与收益

本轮只做局部精修，未重写、未新增位图、未引入色块网格。核心发现：参考图文字是**直立圆体**（与 Comic Sans MS 字形最接近），而候选此前大量正文用 Ink Free（斜体、细、浅，参考文字 meanL≈90，候选≈140~187），导致文字区域 SSIM 极低（局部 0.19~0.40）。把 Ink Free 行换成 Comic Sans MS 并按行重拟合 `size/letter_spacing/scale_x` 后，局部 SSIM 普遍提升 0.03~0.14，MAE 基本持平或下降。

- **全量文字字体替换 + 逐行参数拟合**：45 行 Ink Free 正文/标签（标题 1/3、Radiology/Pathology/Retriever、Domain/Label、Original Image、Unrelated Image、Med-LVLM、RAG 周边、Preference Data、Stronger Med-LVLM、Direct Copy Homework、Think it by Self、Cannot Solve、Learn How to Copy、Copied homework、Avoid Interference 等）改为 Comic Sans MS，按行以局部 SSIM（约束局部 MAE 不升 >0.004）网格搜索 `size×0.85/0.92/1.0`、`letter_spacing 0/0.5/1.0`、`scale_x 0.9/1.0`、`blur 0.5`；3 个竖排标签（IU-Xray/MIMIC/Quilt）同步换字体。SSIM 0.7536 → 0.7632，MAE 0.04900 → 0.04947，IoU 0.7772 → 0.7786。
- **标题 2 重拟合**：`Adaptive Retrieved Context Selection` 由 size 15.12 / ls 1.13 / sx 0.85 → size 14.0 / ls 1.30 / sx 0.90 / x 482 / y 28.5 / blur 0.5（局部 MAE 0.1232→0.1153，局部 SSIM 0.3895→0.4261）。SSIM → 0.7638，MAE → 0.04937，IoU → 0.7791。
- **全局文字 blur 0.6/0.60 → 0.5**（保留 L226 的 1.10 等特例）：参考文字更锐更黑，0.5 比 0.6 在 SSIM/MAE/IoU 三项同时更好。SSIM → 0.7650，MAE → 0.04925，IoU → 0.7802。
- **剩余两行 + 竖排标签**：L259 `Copied homework is Wrong`、L260 `Avoid Interference from Incorrect Homework` 换 Comic Sans MS 并拟合（size 13.09/12.0、ls 1.0、sx 1.0、blur 0.5）；3 个竖排标签 size×0.9、ls 0.5。SSIM → 0.7658，MAE → 0.04942，IoU → 0.7801。
- **11 行已有 Comic Sans MS 文字再拟合**（Domain、Medical、opacity present?、Adaptive-k Reports、Similarity Scores、Constructed、Preference Pairs、Fine-Tuning、3 处 Med-LVLM）：逐行 `size×0.92/1.0/1.08`、`ls±0.3`、`sx±0.06`、`blur 0.45/0.55` 网格，11 行局部 SSIM 与局部 MAE 全部改善（如 L65 Medical 0.6424→0.7206、L221 Med-LVLM 0.6104→0.6824、L186 Med-LVLM 0.4591→0.5304）。SSIM 0.7658 → **0.7671**，MAE 0.04942 → **0.04925**，IoU 0.7801 → **0.7803**，ssim_soft 0.8528 → **0.8534**。
- **无效尝试（未保留）**：
  - 面板边框（黄/绿/红）加粗 sw 3~3.5、去模糊 blur 0.4~0.6、dash 改 `6,6.5`、位置微调：全部变差（SSIM 0.7620~0.7660 < 0.7671），参考边框虽更粗更饱和，但虚线相位/抗锯齿与当前 `sw=2.5 blur=0.8` 组合已是最优。
  - L224 `Cannot Solve Problems by Self` 手动 Comic Sans 拟合（s13 ls1.4 sx0.95 x596 y315.5）：SSIM +0.0002 但 MAE +0.0001、IoU -0.0004，未保留。
  - 全局文字 stroke 加粗（sw 0.15~0.45）虽 SSIM +0.002~0.004，但 MAE 升到 0.0501~0.0533 越过 0.05 门，未保留。
  - 全局文字 blur 0.2~0.4（SSIM 0.7531~0.7553 < 0.7650）与 0.7（0.7513）均差于 0.5。
  - 文字颜色改纯黑 #000000：SSIM 0.7526、MAE 0.04969，变差。

## 1.4 Round 11 改动与收益

本轮只做局部精修，未重写、未新增位图、未引入色块网格。核心是清掉 Round 10 遗留的 3 行 Ink Free（斜体细字）并对其余热点文字做坐标下降；本轮用常驻 `inkscape --shell` 渲染（单次 ~0.13s，比逐次启动快 ~15×）做逐行 `x/y/size/scale_x/letter_spacing/blur` 搜索。

- **L133 `Preference`（右列）Ink Free → Comic Sans MS**：size 14.40 / ls −0.64 → size 12.22 / sx 0.90 / ls 0 / x 881.5 / y 342 / blur 0.4。局部 SSIM 0.3499 → 0.6559，局部 MAE 0.1075 → 0.0892；整图 SSIM 0.76715 → 0.76780，MAE 0.04925 → 0.04917，IoU 0.7803 → 0.7807。
- **L182 `Image`（p3 右卡）Ink Free → Comic Sans MS bold**：size 11.3 / ls −1.89 / x 206 → size 9.50 / sx 0.90 / ls 1.0 / x 202 / y 413 / bold。局部 SSIM 0.1741 → 0.5208，局部 MAE 0.1330 → 0.1059；整图 SSIM 0.76780 → 0.76825，MAE 0.04917 → 0.04913，IoU 0.7807 → 0.7810。
- **L216 `Original`（绿右卡）Ink Free → Comic Sans MS**：size 10.5 / ls 0.86 / x 666 / y 256 → size 10.50 / sx 0.90 / ls 0.5 / x 665 / y 258。局部 SSIM 0.2265 → 0.3801；整图 SSIM 0.76825 → 0.76842，MAE 0.04913 → 0.04914，IoU 0.7810 → 0.7811。
- **15 行文字坐标下降**（局部 MAE 为目标，逐行整图验证）：
  - L23 `Domain-Aware Retrieval Mechanism`：size 12.50→11.62、sx 1.00→1.10、ls 0→−0.15、x 48→49；SSIM 0.77025→0.77052，MAE 0.04881→0.04874。
  - L81 `Is there any`：x 762→759、size 11.90→12.61；SSIM 0.77052→0.77102，MAE 0.04874→0.04866，IoU 0.7830→0.7834。
  - L82 `focal airspace`：x 761→760、size 13.09→12.17、sx 0.90→0.99、ls 0→−0.13、blur 0.45→0.40；SSIM 0.77102→0.77136，MAE 0.04866→0.04860，IoU 0.7834→0.7835。
  - L134 `Fine-Tuning`：ls 0.30→0.10；SSIM 0.77136→0.77178，MAE 0.04860→0.04852，IoU 0.7835→0.7836。
  - L143 `RAG-Based Preference Fine-Tuning`：x 48→47、size 13.09→11.13、sx 1.00→1.25、ls 0.50→0.06、blur 0.50→0.60；SSIM 0.76842→0.76860，MAE 0.04914→0.04907，IoU 0.7811→0.7815。
  - L153 `Unrelated Image`（GT 卡）：blur 0.50→0.40；SSIM 0.77222→0.77228，MAE 0.04844→0.04842，IoU 0.7842→0.7843。
  - L156 `Original Image`（GT 卡）：x 260→259、y 320→321、ls 0→0.50；SSIM 0.77228→0.77267，MAE 0.04842→0.04836，IoU 0.7843→0.7847。
  - L158 `Direct Copy Homework from Others`：x 168→169、size 13.58→12.63、sx 1.00→1.10、ls 0→−0.17、blur 0.50→0.40；SSIM 0.76943→0.77025，MAE 0.04893→0.04881，IoU 0.7822→0.7830。
  - L165 `Original`（p3 左卡）：x 39→41；SSIM 0.77178→0.77195，MAE 0.04852→0.04850，IoU 0.7836→0.7838。
  - L166 `Image`（p3 左卡）：y 417→418、size 9.35→7.47、sx 0.90→1.125、ls 0→−0.39；SSIM 0.77195→0.77207，MAE 0.04850→0.04847，IoU 0.7838→0.7840。
  - L181 `Unrelated`（p3 右卡）：x 204.5→203.5、y 402→401、sx 0.90→0.846；SSIM 0.77207→0.77222，MAE 0.04847→0.04844，IoU 0.7840→0.7842。
  - L236 `Original`（红左卡）：y 394→395；SSIM 0.76860→0.76872，MAE 0.04907→0.04905。
  - L237 `Image`（红左卡）：y 405→408、blur 0.50→0.40；SSIM 0.76872→0.76906，MAE 0.04905→0.04899，IoU 0.7815→0.7818。
  - L253 `Med-LVLM`（红右卡）：x 732.5→731.5、y 397.5→400.5；SSIM 0.76906→0.76943，MAE 0.04899→0.04893，IoU 0.7818→0.7822。
- **无效尝试（未保留）**：
  - L225 `Cannot Solve Problems by Self`（最后一行 Ink Free，仍是最大热点）：Comic Sans MS bold size 13.5 / sx 1.0 / ls 0.4 / x 596.5 / y 315 / blur 0.4 局部 SSIM 0.298→0.4025、整图 SSIM +0.0007，但整图 MAE +0.0003（0.04944）、IoU −0.0003，未保留；30 种本机字体按参考 cap 高/宽度匹配扫描（Comic Sans MS/Segoe UI/Calibri/Candara/Corbel/Trebuchet/Verdana/Tahoma/Arial/Segoe Print/MV Boli/Century Gothic/Lucida Sans/DejaVu/Liberation/Georgia/Cambria/Constantia/Palatino/Consolas/Cascadia/Segoe UI Semibold/Ink Free/Franklin/Rockwell/Gill Sans/Tw Cen/Perpetua 等）均未超过 Ink Free 基线的局部 MAE（0.1369），最佳 Segoe Print 0.1739、Comic Sans MS bold 0.17~0.19。
  - L260 `Copied homework is Wrong`、L88 `Adaptive-k Reports`、L83 `opacity present?`、L133 `Preference` 二次坐标下降：未找到进一步整图收益，保持原参数。

## 2. Round 7 改了什么

### 2.1 内容纠错（红面板左卡）

- 参考图红面板左卡（475,354,152×84）只有 xray → robot → check、`Original Image`、`Med-LVLM` 和右下角 trophy；候选多画了 retriever、两条曲线箭头和 `RAG`。删除这 4 行后局部误差从 301k 降到 ~204k，整图 15.81 → 15.60。

### 2.2 图标裁成嵌入位图（`asset`，无损 PNG 1:1）

- 按用户规则「贴图图标/logo 这类自包含图标可以裁成嵌入位图」，用 `crop_asset.mjs` 把 40 个自包含图标实例（retriever×7、spine×3、micro、check×4、cross×3、angry×3、angry_s、trophy×4、doc×2、thumbs、question、pencil×3、db、cycle、muscle）从参考图裁成无损 PNG，替换原宏/`use` 图元；裁剪框逐个人工核对，避开文字/箭头/边框。
- 收益：整图 15.60 → **13.70**（−1.90），SSIM 0.6804 → 0.7201，IoU 0.7427 → 0.7581。图标区域误差从 ~1.17M 降到 ~0.1M。
- **flat_assets 处理**：`doc_a1`/`doc_a2`/`doc_t1` 三个白纸图标 64×64 4-bit 颜色数仅 39/41/44（< 48），会触发 `flat_assets`；把这 3 个 doc 回退为原生 `doc` 宏（rect+path），保留 `doc_t2`/`doc_t3` 位图（53/48 色）。代价 13.70 → 13.88，`flat_assets` 回到 0。

### 2.3 卡片边框与箭头

- 6 个虚线卡片边框按参考实测重定位：p3 左 (21,366,157×86)、p3 右 (178,366,158×86)、绿左 (476,219,150×81)、绿右 (645,217,156×82)、红左 (476,354,150×84)、红右 (645,354,151×86)；13.88 → 13.81。
- 33 条直线箭头 `sw=1 → 1.5`、`arrow_size=6 → 6.5`、`blur=0.8 → 0.5`；13.81 → 13.73，SSIM 0.7180 → 0.7205。

### 2.4 小元素与文字校准

- 编号框：p3 `1` 框 (23,292,18×20)、绿 `2` 框 (361,278,20×20)、红 `3` 框 (363,414,21×21)，填充色 #7f9bb5 → #8ea8c3，文字居中/字号 13；红 `3` 原坐标 x=375 偏出框外，已修正。
- Ground-Truth 灰方块 (247,246,26×24) 填充 #6b6b6b → #575456。
- 偏好对框边框 `sw=2.5 blur=0.3`；`Avoid Interference from Incorrect Homework` 由 `blur=1.10` 改为 `blur=0.40`、size 12.0。
- 画布底色 #fefef6 → #fdfdf7；三个蓝色徽章圆左移 1px（cx 28/464/28 → 27/463/27）。
- 以上合计 13.73 → 13.56（Inkscape 口径）。

## 3. 无效尝试（已回退）

- **全局文字加粗/去模糊**：`text stroke= sw=0.3~0.7` + `blur=0.25~0.4` 使 meanAbs 从 15.81 升到 16.47~18.02（SSIM 略升）；全局 `blur=0.2~0.5` 使 meanAbs 升到 13.89~14.23（blur=0.5 时 SSIM 0.7173 略升，但收益小于箭头/边框改动）。
- **字体扫描**：对 `Adaptive Retrieved Context Selection` 扫描 18 种本机字体（Ink Free/Segoe Print/MV Boli/Comic Sans MS/Candara/Corbel/Gabriola/Calibri/Sylfaen/Constantia 等），最优与最差仅差 0.13 meanAbs（13.87~14.00），字形差异不可通过换字体消除。
- **放大/加粗标题与 Med-LVLM**：`RAG-Based Preference Fine-Tuning` 试 size 15~17 + scale_x 0.78~0.88 + stroke 0.5~0.8，均变差（14.00~14.08）；`Med-LVLM` 试 Comic Sans 15/16 + scale_x 0.70/0.75 或 Ink Free 14~16，均变差（13.74~13.76）。
- **RAG 标签**：`blur=0.2~0.3`、加 stroke 0.4~0.5、size 12.5 均变差（13.75~13.80）。
- **卡片边框加粗**：`sw=2.5~3`、`dash="3,2"` 等使 meanAbs 升到 14.47~14.63（虚线相位与参考点阵错位，加粗后落在参考空隙里）。
- **面板虚线边框**：调整位置/粗细/dash 周期（黄 `7,5.4`、绿 `4.5,7.8`、红 `7,5.4`）均变差（13.83~13.98）。
- **曲线箭头加粗**：`sw=1.5~2`、`arrow_size=5~6` 均变差（13.79~13.88）。
- **小字加粗**：`Original`/`Image` 去 blur + stroke 均变差（13.62~13.66）。
- **画布纯白**：`bg=#ffffff` 使 meanAbs 升到 13.76（外边缘变好但面板间奶油色间隙变差）。

## 4. 残余热点与原因

`verify` 残差分解（Chrome）：`missingInk` 31.3% > `inkTone` 30.2% > `extraInk` 19.1% > `shade` 14.3% > `bgTone` 5.1%。误差构成：

- **文字（仍占约 45%）**：Round 11 把剩余 3 行 Ink Free（`Preference`、p3 右卡 `Image`、绿右卡 `Original`）换成 Comic Sans MS 并对 15 行热点文字做坐标下降后，文字区域局部 SSIM 明显提升（如 L133 0.35→0.66、L182 0.17→0.52、L156 0.61→0.61 等），但参考字体仍比 Comic Sans MS 更粗更黑（参考文字 meanL≈90，候选≈120~150），且字宽/基线逐行有 1~2px 差异；继续加粗（stroke）会把墨迹加到参考空隙里使 MAE 越过 0.05。最后一行 Ink Free `Cannot Solve Problems by Self`（L225，热点 (552,288)）换 Comic Sans MS 局部 SSIM 可 +0.10 但整图 MAE +0.0003、IoU −0.0003，未保留。
- **图标位图（约 0.1M）**：40 个图标已裁成 1:1 无损 PNG，剩余主要是 JPEG 重采样/渲染器差异。
- **自然图像 asset（约 0.14M）**：学生/机器人/胸片 21 个位图，剩余为 JPEG 噪声与渲染差异。
- **边框/箭头/面板/背景（约 1.5M）**：卡片虚线相位与参考点阵不完全一致；面板虚线周期/相位错位（实测参考黄/红面板周期约 12.5px、候选 11/12px，但改 dash/加粗/去模糊均使整图变差）；箭头位置与参考有 1~2px 偏差。
- **3 个 doc 图元（约 0.09M）**：为满足 `flat_assets=0` 回退为图元，参考白纸图标的细灰线与折角无法逐像素重合；当前最大热点 (576,160) 即 `doc` 宏（L7/L15）。

### 为什么 benchmark `pixel_gate` 仍未过（诚实说明）

`pixel_gate` 要求 SSIM ≥ 0.90、IoU ≥ 0.85、MAE ≤ 0.05。Round 11 把 SSIM 从 0.7671 推到 **0.7727**、IoU 0.7803 → **0.7847**、MAE 0.04925 → **0.04836**（仍过 0.05）。剩余差距主要来自参考图非标准字体的字形/字重差异（文字仍占残差约 45%）与 JPEG 软边；在「文字/框/箭头仍用图元、图标/照片用位图」的约束下，SSIM 0.90 不可达（playbook 的 oracle 实验也显示同类图即使整块替换为参考像素也仅 0.86~0.93）。未下调任何阈值、未伪造指标。

## 5. 引擎 gap 清单

1. **参考圆体字重/字形仍无法完全匹配**：参考图文字是直立圆体且比 Comic Sans MS 更粗更黑（meanL≈90 vs 120~150），本机无对应字重；`stroke` 伪粗体因字形位置不重合反而增加 MAE。
   - 建议：提供可变字重（`weight=500/600`）或字形级对齐工具，而非整行缩放；文档记录「直立圆体参考图优先 `Comic Sans MS` + 逐行 `size/letter_spacing/scale_x` 拟合」。
2. **逐行字体拟合缺少工具**：Round 10/11 用外部脚本对每行做 `font/size/letter_spacing/scale_x/blur` 网格搜索与坐标下降才拿到 +0.0135 / +0.0055 SSIM；`iterate --propose align` 只做位移，不搜索字号/字距/字体。
   - 建议：`iterate` 增加 `--propose text`（逐行字体/字号/字距/scale_x/blur 坐标下降，局部 SSIM/MAE 双目标）。
3. **虚线相位/周期不可自动拟合**：`rect dash=` 从路径起点起算，参考面板周期约 12.5px、候选 11/12px；手动改 dash/加粗/去模糊均变差。
   - 建议：`iterate --propose` 增加 dash 相位/周期搜索。
4. **`flat_assets` 诊断对白纸类图标过严**：`doc` 图标 64×64 4-bit 颜色数 39~44，被计为 flat；实际是自包含图标而非图表。
   - 建议：`flat_assets` 排除尺寸 ≤ 32px 的小图标，或按颜色数/边缘复杂度区分图标与热力图。
5. **`iterate --propose align` 对宏内文本/图标收益有限**：宏内坐标是 `${x}` 占位符，`shift` 只能改宏默认值或 `use` 参数。
   - 建议：让 `iterate` 对 `use` 行生成参数级 shift 提案。
6. **逐行渲染缺少常驻渲染器**：本轮为逐行搜索临时用 `inkscape --shell` 常驻进程（单次导出 ~0.13s，比逐次启动 ~2.2s 快 ~15×）；`verify`/`iterate` 每次仍重新启动 Inkscape。
   - 建议：`iterate`/`verify` 批量评估时复用常驻 Inkscape shell 或提供 `--render-server`。

## 6. 结论

Round 11 在 Round 10 基础上做局部精修：把剩余 3 行 Ink Free（`Preference`、p3 右卡 `Image`、绿右卡 `Original`）换成 Comic Sans MS 并逐行拟合，对 15 行热点文字（标题 1/3、`Is there any`/`focal airspace`、`Fine-Tuning`、`Direct Copy Homework from Others`、GT 卡/p3 卡/红卡 `Original`/`Image`/`Unrelated`/`Med-LVLM` 等）做 `x/y/size/scale_x/letter_spacing/blur` 坐标下降，把指标从 verify meanAbs 12.44 / 12.06（Chrome/Inkscape）、benchmark SSIM 0.7671 / IoU 0.7803 / MAE 0.04925 提升到 **verify meanAbs 12.24（Chrome）/ 11.83（Inkscape）、inkIoU 0.680 / 0.692、benchmark SSIM 0.7727 / ssim_soft 0.8588 / IoU 0.7847 / MAE 0.04836**。

**verify 硬门（meanAbs ≤ 14、inkIoU ≥ 0.45）通过**，结构门通过（text 73、几何 169、mosaic_cells 0、flat_assets 0），已导出 `docs/validation/hand_drawn/F03.svg`。**benchmark MAE 保持过门（0.04836 ≤ 0.05）**；`pixel_gate` 仍因 SSIM 0.7727 < 0.90、IoU 0.7847 < 0.85 未通过。剩余差距主要来自参考图非标准圆体字形/字重（文字仍占残差约 45%）与 JPEG 软边；如实记录，未下调阈值、未伪造指标。

---

## Round 12（`feat/round-12`）

**最终指标（实测）**
- `verify --fast --strict --renderer inkscape`：**PASS** — meanAbs **9.92**（≤14）、inkIoU **0.755**（≥0.45）、ssim 0.825、diffInk 24473；complexity 279 图元（text=73 line=69 image=58 path=43 rect=36）、SVG 264KB。
- `python scripts/benchmark_handdrawn.py`：SSIM **0.8303**（0.7727→+0.0576）、foreground IoU **0.8420**（0.7847→+0.0573）、MAE **0.0407**（≤0.05，PASS）、ssim_soft **0.8965**（0.8588→+0.0377）；结构门通过（mosaic_cells 0、flat_assets 0）。
- `pixel_gate` 仍为 false：IoU 0.8420 距 0.85 差 0.008；SSIM 0.8303 距 0.90 仍远（文字字体/JPEG 软边结构性差距）。

**本轮改动（均在 `benchmark/candidates/F03_hand.sema`）**
1. **面板 1/2 几何修正**：p1 由 (10,8,440×194) 改为 (10.6,10.6,437.5×189.8)，p2 由 (451,11,367×189) 改为 (451.3,10.7,367.7×189.4)；p1 边框带错配 2772→36 px。
2. **3 个面板 + 6 个卡片虚线边框改为逐边 `line` + 拟合相位**：参考图每条边虚线相位独立（非连续路径），原单 rect 无法对齐。按参考逐边拟合周期（面板 12.3px、卡片 4.1px）、线宽/模糊（黄 sw3.5 blur0.75、绿 sw3.5 blur0.5、红 sw3.4 blur0.5、卡片 sw1.9 blur0.2）与 dashoffset，并用渲染结果闭环微调 0.5px 相位；边框带错配 16000→3589 px。
3. **粉色箭头 L123**：由 (700,152)→(646,132) 改为 (702,163)→(624,134)、颜色 #f08a8a→#f0a091、sw1.5→1.3、blur0.5→0.7；该元素错配 708→约 100 px。
4. **L155 `RAG-Based Preference Fine-Tuning` 文字微调**：x 47→45.5、y 228.5→228.25、size 11.13→10.88、blur 0.60→0.53（局部 MAE 23.24→21.81）。

**剩余热点**：文字仍占残差主体（标题 2/3、`Direct Copy Homework from Others`、`Cannot …` 等），参考为非标准圆体字重 + JPEG 软边；`docs/validation/hand_drawn/F03.svg` 已按新候选重新导出。
