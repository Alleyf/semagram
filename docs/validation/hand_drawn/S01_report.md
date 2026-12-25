# S01（teaser，1196×463）语义手画复刻报告

参考图：`benchmark/originals/S01.jpg`（1196×463，ICML 2025 teaser：单跳 Prompt Edit vs 多跳 Furtherance Edit / Failed Multi-hop Query Test）。
候选：`benchmark/candidates/S01_hand.sema`（纯 `.sema` 原生图元手写，无位图、无 `image`/`asset`/`photo`/`src=`）。

## 1. 最终指标

| 检查 | 结果 |
| --- | --- |
| `verify.mjs --fast --strict` | **PASS**：`meanAbs=7.87`（≤14）、`inkIoU=0.920`（≥0.45）、`diffInk=13595` |
| `verify.mjs --strict`（完整模式，无 `--open`） | compile ok；pptx-audit ok（`shapes=113, equations=0, fonts=Arial`）；review ok（同上）；仅缺 PowerPoint 打开实测 |
| `python scripts/benchmark_handdrawn.py` | **`pixel_gate: true`**，`status: pixel_gate_pass_review_pending` |
| benchmark 指标 | `SSIM=0.9240`（≥0.90）、`foreground_iou=0.9151`（≥0.85）、`MAE=0.0266`（≤0.05） |
| 结构门 | `structure_gate: true`；SVG 计数：`text=24, path=48, rect=44, polygon=6, ellipse=0, line=0, image=0, g=51` |

说明：`verify` 的 `geometry` 行显示 `contrast=3.7`（advisory，仅 `--geometry` 才作为门禁）。来源是参考图本身的
「Language Model」黑字压在青蓝渐变条 `#2398b9` 上，对比度约 3.7:1；复刻忠实保留参考配色，未改字色。

## 2. 画了什么（元素清单 / 结构）

按参考图像素坐标显式定位（`canvas w=1196 h=463 bg=#ffffff font=arial`），共 113 个原生图元：

- **三个圆角面板框**（`rect rx=12 sw=3.6 stroke=#2d2b84`）：
  - (a) `x=43 y=25.9 w=515.5 h=142.2`；(c) `x=629.5 y=25.9 w=515.5 h=142.2`；(b) `x=250.9 y=293.1 w=711.6 h=151.7`。
  - 标题处边框断开：用 3 个白色 `rect` 遮罩（`stroke=none`）盖住标题背后的边框，再叠标题文字。
- **标题**（`text`，Arial bold，`#000050`）：`(a) Single-hop Prompt Edit`（size 21.35）、`(c) Furtherance Edit with Multi-hop Prompt`（21.35）、`(b) Failed Multi-hop Query Test`（21.4）。
- **面板 (a)**：`Existing Locate-then-edit`（24.8 bold）；编辑句拆成 4 个 `text` 段（`Edit:` bold、正文 regular、`Madrid` bold `#8b0000`、`Hartford` bold `#5a0eb4`）+ 1 条 `path` 箭头 + 1 条通长下划线 `path`。
- **面板 (c)**：文档+放大镜图标（`rect` + 3 行 `path` + `circle` + `path` 手柄，蓝 `#3860a0` / 橙 `#e8a33d`）；`Related fact`（bold）+ 橙色 `(Barcelona,located,Spain)`（`#a86828`）；两行编辑句各拆成 3–4 个 `text` 段 + 箭头 `path` + 两条下划线 `path`。
- **渐变条**：`x=11.5 y=181.5 w=1173 h=89 rx=11`，左 `#292e80` → 右 `#2398b9`。因引擎 `rect` 不支持渐变填充，用 2 个圆角端帽 `rect` + 32 条等宽纯色 `rect` 条带（`rx=0 stroke=none`）逼近线性渐变；右侧叠 `Language\nModel`（23.5 bold，`align=middle lh=1.234`）。
- **交叉工具图标 ×2**（面板 a/c 底边与渐变条交界处）：`def tools` 宏（橙色圆盘 `circle` + 扳手双描边 `path`/C 形钳口 `poly`/环形尾 `circle` + 锤头/锤爪 `poly` + 粉色锤柄双描边 `path`），`use tools ox=0` 与 `use tools ox=382`。
- **面板 (b)**：`Shallow Layer`（`#084888`）、`Deep Layer`（`#3090a8`）；两个放大镜图标（`def magnifier` 宏：白底紫边 `circle` + 橙芯紫边手柄双描边 `path`，`use` 两次）；`(Spain)`（27.5 bold `#084888`）、`(Madrid)`（26 bold `#8b0000`），其背后各有一个白色 `rect` 遮罩断开面板上边框；`Pablo Picasso`（21.1 bold）+ 下划线；斜向箭头 `path`；两个 `?`（18 bold）+ 下划线；三个节点圆（`circle r=17.5`，填充 `#003060` / `#004898` / `#2098b8`，黑描边）+ 两条水平箭头 `path`；红色叉 `path`（`#b01c1c sw=9.5`）；底部问题句（21.3 regular）+ 下划线。

## 3. 仍不匹配的区域（热点坐标 + 原因）

`verify` 残余热点（均非结构性错位，文字词边界已对齐到 1 px 内）：

| 热点 | 映射 | 原因 |
| --- | --- | --- |
| (928,400) | `question@L147` | 参考图与 Chrome 的 Arial 字形栅格化/字重分布不同（参考图 x-height 顶行墨量 336/300，候选 297/392），非位置问题 |
| (416,112) | `a_arrow@L26` / `panel_a` | 箭头 marker 尺寸由 `sw` 固定为 6×sw，箭头头部比参考略短/略窄（参考 407–442，候选 406–439） |
| (720,144)、(336,144) | `toolsR` / `toolsL` | 交叉锤子+扳手是手绘近似图标（C 形钳口、锤头/锤爪多边形），轮廓与参考有 1–3 px 偏差；该图标是整图 SSIM 最大残差来源（局部 SSIM≈0.43） |
| (208,16)、(400,16) | `title_a@L16` | 标题字宽与参考差 1–2 px（参考 `Edit` 400–438，候选 401–438），字形栅格化差异 |
| (256,112) | `a_rest@L24` | 同上，正文词宽差 1 px |

整体残差以**字体栅格化差异**为主：参考图文字宽度比 Chrome 渲染的 Arial 约宽 3%，已按实测宽度逐条校准字号（如 24.8 / 21.35 / 21.3），但字形笔画分布仍无法逐像素一致。

## 4. 引擎缺口（gap 清单）

1. **`rect` 不支持渐变填充**
   - 证据：`src/core/engine.js` 中只有 `block_arrow` 生成 `<linearGradient>`；`rect` 的 `fill` 仅走 `resolveColor` 纯色。本图 1172×89 的水平渐变条只能用 2 个圆角端帽 + 32 条纯色 `rect` 条带硬拼（32 个图元只为画 1 个条）。
   - 建议：给 `rect` 增加渐变属性（如 `fill=#292e80->#2398b9 dir=right` 或 `grad=c0,c1`），原子粒度上属于 `rect` 的填充属性，不新增复合图元；或新增原子 `gradient_bar x y w h rx c0 c1 dir`（自包含、可复用）。

2. **没有 `line` / `arrow` 图元（文档与引擎不一致）**
   - 证据：`docs/DSL_SPEC.md` 与速查表把 `line` 列为几何图元，但 `engine.js` 的 `switch (it.type)` 没有 `line`/`arrow` 分支；所有直线、箭头、下划线只能用 `path d="M..L.."` 写。
   - 建议：补 `line x1 y1 x2 y2 stroke sw arrow=end|both dash=` 原子（或修正文档）；箭头头部尺寸建议开放 `arrow_size`（当前 marker 固定 `markerWidth=6` 随 `sw` 缩放，无法独立匹配参考箭头 15×12 px）。

3. **单行混排样式（粗体/颜色/下划线分段）不支持**
   - 证据：`renderRichSpans` 只解析 `{#hex:text}`（颜色）与 `$italic$`（斜体），不支持分段 bold/underline；`weight` 与 `underline=1` 都是整个 `text` 节点级。本图 3 条编辑句都混排「粗体 `Edit:` + 常规正文 + 粗体彩色 `Madrid`/`Hartford` + 通长下划线」，被迫拆成 4–5 个 `text` 节点并手量每段 x 坐标，再手画 `path` 下划线（共 13 个 text + 5 条下划线 path）。
   - 建议：扩展 rich span 语法支持 `{b|#8b0000|u:text}` 之类的分段属性（原子粒度：`text` 的 span 属性）；或提供 `textline` 宏（按段自动排布、共享基线、自动下划线），避免手量分段坐标。

4. **边框被标题/文字打断需要手工白遮罩**
   - 证据：参考图三个面板标题处、`(Spain)`/`(Madrid)` 处边框断开；引擎 `rect` 只能画整圈描边，没有「描边缺口」或「裁剪」能力。本图用了 5 个白色 `rect` 遮罩（3 个标题 + 2 个实体词）叠在边框上。
   - 建议：`rect` 增加 `stroke_gap`/`title` 属性，或提供 `panel title="..."` 宏（自动在顶/底边留缺口并放标题）；渐变条圆角裁剪同理，若有 `clip=rounded` 就不需要端帽技巧。

5. **图标库缺少本图两类图标，且 `doc_search` 不支持双色**
   - 证据：`ICONS` 有 `doc_search`（文档+放大镜）但整枚图标只用单一 `color`，参考图是蓝色文档 + 橙色放大镜；交叉锤子+扳手（`tools`）与独立放大镜（`magnifier`）在 `ICONS` 中不存在，只能手绘 10+ 个 `circle/path/poly`。
   - 建议：新增原子图标 `icon kind=tools`（锤子+扳手）与 `icon kind=search`（放大镜），并给 `icon` 增加 `accent` 第二色参数（`doc_search` 用 `color` 画文档、`accent` 画放大镜）。两者在 ≥2 张图（本图各出现 2 次）可复用，符合原子粒度原则。

6. **`rect` 不支持自身旋转**
   - 证据：`rect` 的 `rot` 只作用于 `label` 文字，矩形本体不旋转；锤头是 45° 旋转矩形，只能用 `poly` 手写四个角点。
   - 建议：让 `rect` 的 `rot` 作用于整个矩形（原子属性），或保留 `poly` 作为旋转矩形的通用写法并在文档注明。

7. **文字缺少字距/目标宽度控制**
   - 证据：参考图（疑似 PowerPoint/其他栅格器）Arial 字宽比 Chrome 渲染宽约 3%，`text` 没有 `letter_spacing`/`text_length` 属性，只能逐条试字号校准（本图校准了 10 余个字号）。
   - 建议：`text` 增加 `letter_spacing` 或 `text_length`（SVG `textLength`）属性，便于像素级复刻时匹配参考字宽。

8. **`def/use` 宏没有显式 `end` 且文档未说明**
   - 证据：`docs/DSL_SPEC.md` 写 `def name ... end`，但 `engine.js` 的 `def` 解析靠「后续行缩进」判断宏体结束，写 `end` 会被当成缺属性的图元报错（`L89: 缺少属性 (end)`）。本图最终按缩进写法去掉 `end`。
   - 建议：解析器兼容可选 `end` 行，或修正文档为「缩进块，无需 end」。

## 5. 使用的 `.sema` 图元与宏

- **图元**：`rect`（面板、遮罩、渐变条带、文档图标）、`circle`（节点、放大镜、图标圆盘/环）、`path`（箭头、下划线、图标手柄/线条）、`poly`（扳手钳口、锤头/锤爪）、`text`（全部文字，Arial，`font=sans`、`weight=bold`、`color`、`align=middle`、`lh`、`\n` 多行）。
- **未使用**：`math`（本图无公式）、`icon`（图标库不匹配，改为手绘）、`edge`（箭头均为显式坐标 `path`）、位图类节点（`image`/`asset`/`photo` 均为 0）。
- **宏 / `def` / `use`**：
  - `def tools ox=0` → `use tools id=toolsL ox=0`、`use tools id=toolsR ox=382`（交叉锤子+扳手图标，参数化 x 偏移）。
  - `def magnifier ox=381 hx=400` → `use magnifier id=magL ox=381 hx=400`、`use magnifier id=magR ox=757.5 hx=776`（放大镜图标，参数化圆心与手柄起点）。
- **迭代过程**：初稿 `meanAbs=14.79 / inkIoU=0.813 / SSIM=0.879` → 按实测词边界校准字号/基线 → 重绘图标与渐变条几何 → `iterate --propose align`（4 条位移）+ `--edits`（2 条 x 位移）→ 最终 `meanAbs=7.87 / inkIoU=0.920 / SSIM=0.9240`。
