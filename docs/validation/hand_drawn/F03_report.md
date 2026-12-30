# F03 手画复刻报告（framework，956×486）

## 1. 最终指标（Round 12）

| 门禁 | 指标 | 结果 | 阈值 | 判定 |
| --- | --- | --- | --- | --- |
| `verify --fast --strict`（Chrome） | meanAbs | **9.96** | ≤ 14 | **PASS** |
| `verify --fast --strict`（Chrome） | inkIoU | **0.761** | ≥ 0.45 | **PASS** |
| `verify --fast --strict`（Chrome） | ssim | 0.8279 | — | — |
| `verify --fast --strict`（Chrome） | inkIoU_soft | 0.742 | — | — |
| `verify --fast --strict`（Chrome） | diffInk | 23042 | — | — |
| `verify` 残差分解（Chrome） | missing / extra / inkTone / bgTone / shade | 29.3% / 17.8% / 30.9% / 3% / 19.1% | — | — |
| `verify --fast --strict --renderer inkscape` | meanAbs | **9.5** | ≤ 14 | **PASS** |
| `verify --fast --strict --renderer inkscape` | inkIoU | **0.772** | ≥ 0.45 | **PASS** |
| `verify --fast --strict --renderer inkscape` | ssim | 0.8373 | — | — |
| `verify --fast --strict --renderer inkscape` | inkIoU_soft | 0.751 | — | — |
| `verify --fast --strict --renderer inkscape` | diffInk | 22596 | — | — |
| `verify` 残差分解（Inkscape） | missing / extra / inkTone / bgTone / shade | 16.8% / 19% / 38.7% / 4.6% / 20.9% | — | — |
| benchmark vector 门 | SSIM | **0.84288** | ≥ 0.90 | FAIL |
| benchmark vector 门 | ssim_soft | 0.90540 | — | — |
| benchmark vector 门 | foreground IoU | **0.85051** | ≥ 0.85 | **PASS** |
| benchmark vector 门 | MAE | **0.039105** | ≤ 0.05 | **PASS** |
| benchmark 结构门 | text / 几何 / 位图 | 73 / 202 / 58 | text ≥ 3、几何 ≥ 10、无 flat 位图 | **PASS** |
| benchmark 结构门 | `mosaic_cells` / `mosaic_suspect` | 0 / false | ≤ 400 | **PASS** |
| benchmark 结构门 | `flat_assets` | 0 | 0 | **PASS** |
| benchmark `pixel_gate` | 综合 | **false** | 全过 | FAIL（仅 SSIM 未达） |

- 编译：`compile ok`，956×486，SVG 结构计数 text=73、path=39、rect=36、ellipse=0、line=69、image=58、g=97；SVG 265KB。
- **verify 硬门通过**（Chrome 9.96 / Inkscape 9.5，均 ≤ 14；inkIoU 0.761 / 0.772 ≥ 0.45），已导出 `docs/validation/hand_drawn/F03.svg`。
- **benchmark 指标大幅提升**：SSIM 0.7727 → **0.84288**（+0.0702），ssim_soft 0.8588 → **0.90540**，foreground IoU 0.7847 → **0.85051**（首次过 0.85 门），MAE 0.04836 → **0.039105**（−0.00925，≤ 0.05）。`pixel_gate` 仅剩 SSIM 0.8429 < 0.90 未达（IoU、MAE、结构门全过）。
- 迭代记录：Round 6 结束 15.76 / 0.577（Chrome）、15.51 / 0.591（Inkscape），SSIM 0.6772 / IoU 0.7392 / MAE 0.0620 → Round 7 删除红面板左卡多余内容 15.60 → 图标裁成无损 PNG 位图 13.70 → 3 个 doc 图标回退为图元（消除 flat_assets）13.88 → 卡片边框重定位 13.81 → 直线箭头加粗/箭头放大 13.73 → 编号框/灰色方块/偏好对框/底部红字校准 13.61 → 画布底色 #fdfdf7 + 徽章左移 1px 13.56（Inkscape 口径）→ Round 8 卡片边框/箭头/面板校准 12.68（Inkscape）、SSIM 0.7388 / IoU 0.7682 / MAE 0.0517 → Round 9 几何微移 + doc 宏重绘 + 文字坐标下降 + RAG 标签重做 + 曲线箭头微移 12.03（Inkscape）、SSIM 0.7536 / IoU 0.7772 / MAE 0.0490 → Round 10 全量文字换 Comic Sans MS 并逐行重拟合 + 全局文字 blur 0.6→0.5 12.06（Inkscape）、SSIM 0.7671 / IoU 0.7803 / MAE 0.04925 → Round 11 剩余 3 行 Ink Free 换 Comic Sans MS + 15 行文字坐标下降 11.83（Inkscape）、SSIM 0.7727 / IoU 0.7847 / MAE 0.04836 → Round 12 面板/卡片虚线边框改逐边 line 并逐边拟合周期/相位 + 角点延伸、doc 宏重绘与重裁、qbox/偏好对框/GT 框/柱状图/编号框渐变/曲线箭头/橙字重做、多行文字微调 9.5（Inkscape）、SSIM 0.84288 / IoU 0.85051 / MAE 0.039105。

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

## 1.5 Round 12 改动与收益

本轮只做局部精修，未重写、未新增位图、未引入色块网格。核心是**把 3 个面板与 6 个卡片的虚线边框从单条 `rect` 改为「fill-only rect + 逐边 `line`」**，从而可以逐边独立拟合虚线周期/相位/dashoffset 与线宽/模糊，并把每条边延伸到角点；同时重做 doc 宏、qbox、偏好对框、GT 框、柱状图、编号框、曲线箭头与橙字，并对多行文字做微调。

- **3 个面板虚线边框改逐边 `line`**（`linecap=butt`，逐边拟合周期/相位/dashoffset）：黄面板 (16.46,237.92,326.88×233.51) `sw=3.5 blur=0.75`、绿面板 (353.5,212.2,454.5×125) `sw=3.5 blur=0.5`、红面板 (353.7,347.45,454.3×124.35) `sw=3.4 blur=0.5`，周期 P≈12.3px；面板 1/2 几何修正为 p1 `rect x=10.6 y=10.6 w=437.5 h=189.8 rx=2`、p2 `rect x=451.3 y=10.7 w=367.7 h=189.4 rx=2`。参考面板虚线周期实测约 12.3px（此前单 rect 只能取 11/12px 且无法逐边对齐相位）。
- **6 个卡片虚线边框改逐边 `line`**：p3c1 (20.3,365.1,158×95.8)、p3c2 (178.2,366.1,157.9×95.8)、gc1 (476,219.3,150.9×81.3)、gc2 (645.8,218,155.7×81.1)、rc1 (476,355,150.9×83.3)、rc2 (646.1,355,150.8×85)，`stroke=#111111 sw=2.1 dash="2.20,1.91" blur=0.2`（P≈4.11px），逐边 dashoffset 对齐点阵相位。
- **角点延伸**：把 3 个面板与 6 个卡片的 24 条边框线全部延伸到矩形角点（起点回退 2px 并把 dashoffset 减 2 mod P，保持中段相位不变），补齐参考图四角的墨迹；红/绿/黄面板四角与 6 个卡片四角均按参考实测修正。IoU 0.84909 → **0.85051**（过 0.85 门），SSIM 0.84086 → **0.84288**，MAE 0.03932 → **0.039105**。
- **doc 宏重绘**：`rect y+1.5 h=24.5 stroke=#323c32 sw=1.2`；三条横线 y+6.5/y+14/y+21、x+5..x+17 与 x+4..x+11、`stroke=#5c665d sw=1.2`；折角下移 0.5、加宽；`use doc` 位置 doc_a2 (622,95)、doc_t1 (577,158)；`doc_t2` (601,157,22×27)、`doc_t3` (640,157,23×27) 重新裁切。
- **qbox 重做**：`rect x=712.5 y=42.8 w=100 h=46.0 rx=2 fill=#ecf8ec stroke=#a1b9a1 sw=2.8 dash="3,2.1" blur=0.4`；`Question` 文字 `scale_x=0.95 x=683 y=81.5 size=10.2 ls=0.4`。
- **偏好对框**：`rect x=826.5 y=30.3 w=114.0 h=43.5 rx=2 fill=#d4d6d1 stroke=#0a0a0a sw=1.4 blur=0.3`。
- **GT 框**：`rect x=207.5 y=243.5 w=124 h=83 rx=2 fill=#fffdf5 stroke=#c08a55 sw=1.2 blur=0.6`。
- **相似度柱状图 4 根柱**按参考实测改为 (732,169,7×13)、(741,154,6×28)、(749,164,6×18)、(757,172,7×10)。
- **3 个编号框填充**改为渐变 `fill=#96b4cd->#64809b dir=down`。
- **8 条曲线箭头**改为 `sw=1.5 arrow_size=6 blur=0.4`。
- **`Think it by Self` 橙色文字**改为 `blur=0.45 x=157 y=358.5 size=12.5 ls=0.6 color=#d9821a scale_x=1.19`。
- **粉色箭头 L123**：`line x1=702 y1=163 x2=622 y2=134.5 stroke=#f0a091 sw=1.3 arrow=end arrow_size=7.5 blur=0.7`。
- **多行文字微调**（L155 `RAG-Based Preference Fine-Tuning`、L170 `Direct Copy Homework from Others`、L93 `Is there any`、L254 `Learn How to Copy`、L95 `opacity present?`、L138 `Constructed`、L139 `Preference Pairs`、L142 `Preference Data`、L146 `Fine-Tuning`、L150 `Stronger Med-LVLM`、L113 `Similarity Scores`、L107 `Top-k Reports`、L35 `Domain-Aware`、L100 `Adaptive-k Reports`、L171 `Think it by Self`、L253 `Cannot Solve`、L296 `Copied homework`、L297 `Avoid Interference`）。
- **无效尝试（未保留）**：黄面板边框内移 0.35px（IoU 0.8480→0.8474）、标题 3 缩窄（SSIM 0.8402→0.8395）、卡片边框 `sw=1.6/2.0/2.3`（均差于 2.1）、卡片 dash `2.30,1.81`（IoU 0.8491→0.8485）、红面板 dash `6.55,5.78`（红边 523→574）、黄面板 dash `6.60,5.72`（黄边 894→956）、GT 框渐变填充（破坏 IoU）、粉箭头 `arrow_size=10` / 颜色 `#e88a78`、L76 标题缩小到 13.4（SSIM 0.8429→0.8425）、L155 `scale_x` 网格（1.00~1.30 均未超过当前 1.25）。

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

`verify` 残差分解（Chrome）：`inkTone` 30.9% > `missingInk` 29.3% > `extraInk` 17.8% > `shade` 19.1% > `bgTone` 3%。误差构成：

- **文字（仍占残差最大头）**：Round 12 对 18 行文字做了微调，但参考字体仍比 Comic Sans MS 更粗更黑（参考文字 meanL≈90，候选≈120~150），且字宽/基线逐行有 1~2px 差异；继续加粗（stroke）会把墨迹加到参考空隙里使 MAE 上升。当前最大文字热点为 L76 `Adaptive Retrieved Context Selection`（1746px，候选墨迹比参考多 30%）、L155 `RAG-Based Preference Fine-Tuning`（909px）、L170 `Direct Copy Homework from Others`（908px）。
- **面板/卡片虚线边框（约 3.1k px）**：Round 12 改逐边 `line` 并逐边拟合周期/相位 + 角点延伸后，边框总失配从 ~5.5k 降到 3.1k（黄面板 894、红面板 523、p2 279、rc2 281、rc1 232、gc2 190、p3c1 165、p3c2 154、gc1 152、绿面板 171、p1 36）；剩余主要是参考 JPEG 虚线长短不均（参考黄面板周期 11.85~12.6px 抖动、红面板 12.0~12.3px）与候选均匀 dash 的逐段相位漂移，继续加长/缩短 dash 均使整图变差。
- **图标位图（约 0.1M）**：40 个图标已裁成 1:1 无损 PNG，剩余主要是 JPEG 重采样/渲染器差异。
- **自然图像 asset（约 0.14M）**：学生/机器人/胸片 21 个位图，剩余为 JPEG 噪声与渲染差异。
- **箭头/小元素**：粉色箭头 L123（374 miss，参考箭头头部更大且与文字重叠）、GT 框（328 miss，参考边框有渐变/阴影）、橙字 `Think it by Self`（230 miss）等，均为 1~2px 级偏差或 JPEG 软边。
- **3 个 doc 图元**：为满足 `flat_assets=0` 保留为图元，Round 12 重绘后与参考白纸图标的细灰线/折角更接近，但无法逐像素重合。

### 为什么 benchmark `pixel_gate` 仍未过（诚实说明）

`pixel_gate` 要求 SSIM ≥ 0.90、IoU ≥ 0.85、MAE ≤ 0.05。Round 12 把 SSIM 从 0.7727 推到 **0.84288**（+0.0702）、ssim_soft 0.8588 → **0.90540**、IoU 0.7847 → **0.85051**（过 0.85 门）、MAE 0.04836 → **0.039105**（过 0.05 门）。**IoU、MAE、结构门全部通过，仅 SSIM 0.8429 < 0.90 未达**。`ssim_soft`（双图 σ=1px 模糊后）已达 0.9054，说明结构已基本对齐；剩余 SSIM 差距是「清晰矢量 vs JPEG 缩略图软边」的固有差距（benchmark 源码注释也把 ssim_soft 定义为区分结构失配与 crisp-vector-vs-JPEG softness gap 的诊断量）。在「文字/框/箭头仍用图元、图标/照片用位图、不得靠加模糊凑 SSIM」的约束下，SSIM 0.90 不可达。未下调任何阈值、未伪造指标。

## 5. 引擎 gap 清单

1. **参考圆体字重/字形仍无法完全匹配**：参考图文字是直立圆体且比 Comic Sans MS 更粗更黑（meanL≈90 vs 120~150），本机无对应字重；`stroke` 伪粗体因字形位置不重合反而增加 MAE。
   - 建议：提供可变字重（`weight=500/600`）或字形级对齐工具，而非整行缩放；文档记录「直立圆体参考图优先 `Comic Sans MS` + 逐行 `size/letter_spacing/scale_x` 拟合」。
2. **逐行字体拟合缺少工具**：Round 10~12 用外部脚本对每行做 `font/size/letter_spacing/scale_x/blur` 网格搜索与坐标下降才拿到 +0.0135 / +0.0055 / +0.0702 SSIM；`iterate --propose align` 只做位移，不搜索字号/字距/字体。
   - 建议：`iterate` 增加 `--propose text`（逐行字体/字号/字距/scale_x/blur 坐标下降，局部 SSIM/MAE 双目标）。
3. **虚线边框无法逐边拟合**：`rect dash=` 只能整圈一个 dash/dashoffset，且从路径起点起算，无法逐边对齐相位；Round 12 只能手工拆成 4 条 `line` 并逐边拟合周期/相位/dashoffset。
   - 建议：`rect` 支持 `dash-top/dash-right/dash-bottom/dash-left` 或 `iterate --propose` 增加逐边 dash 相位/周期搜索。
4. **`flat_assets` 诊断对白纸类图标过严**：`doc` 图标 64×64 4-bit 颜色数 39~44，被计为 flat；实际是自包含图标而非图表。
   - 建议：`flat_assets` 排除尺寸 ≤ 32px 的小图标，或按颜色数/边缘复杂度区分图标与热力图。
5. **`iterate --propose align` 对宏内文本/图标收益有限**：宏内坐标是 `${x}` 占位符，`shift` 只能改宏默认值或 `use` 参数。
   - 建议：让 `iterate` 对 `use` 行生成参数级 shift 提案。
6. **逐行渲染缺少常驻渲染器**：Round 11/12 为逐行搜索临时用 `inkscape --shell` 常驻进程（单次导出 ~0.13s，比逐次启动 ~2.2s 快 ~15×）；`verify`/`iterate` 每次仍重新启动 Inkscape。
   - 建议：`iterate`/`verify` 批量评估时复用常驻 Inkscape shell 或提供 `--render-server`。

## 6. 结论

Round 12 在 Round 11 基础上做局部精修：把 3 个面板与 6 个卡片的虚线边框从单条 `rect` 改为「fill-only rect + 逐边 `line`」并逐边拟合周期/相位/dashoffset、把 24 条边框线延伸到角点；重绘 doc 宏并重裁 `doc_t2`/`doc_t3`、重做 qbox/偏好对框/GT 框/相似度柱状图/编号框渐变/8 条曲线箭头/橙字/粉色箭头；对 18 行文字做微调。指标从 verify meanAbs 12.24 / 11.83（Chrome/Inkscape）、benchmark SSIM 0.7727 / IoU 0.7847 / MAE 0.04836 提升到 **verify meanAbs 9.96（Chrome）/ 9.5（Inkscape）、inkIoU 0.761 / 0.772、benchmark SSIM 0.84288 / ssim_soft 0.90540 / IoU 0.85051 / MAE 0.039105**。

**verify 硬门（meanAbs ≤ 14、inkIoU ≥ 0.45）通过**，结构门通过（text 73、几何 202、mosaic_cells 0、flat_assets 0），已导出 `docs/validation/hand_drawn/F03.svg`。**benchmark IoU（0.85051 ≥ 0.85）与 MAE（0.039105 ≤ 0.05）均过门**；`pixel_gate` 仅因 SSIM 0.84288 < 0.90 未通过（ssim_soft 0.90540 已过 0.90，差距为清晰矢量 vs JPEG 软边）。如实记录，未下调阈值、未伪造指标。
