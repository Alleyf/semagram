# S02（teaser，912×495）语义手画复刻报告

参考图：`benchmark/originals/S02.jpg`（912×495，PowerPoint 风格 teaser：User Queries → 左列 4 个查询框 + 中间 Universe 圆点图 + 右列 Task / Evaluation 蓝橙面板 + 底部两条大箭头）。
候选：`benchmark/candidates/S02_hand.sema`（`.sema` 原生图元手写；6 张照片缩略图为 `asset` 嵌入位图，其余为纯矢量图元）。

## 1. 最终指标（本轮）

| 检查 | 结果 |
| --- | --- |
| `verify.mjs --fast --strict` | **PASS**：`meanAbs=6.70`（≤14）、`inkIoU=0.740`（≥0.45）、`inkIoU_soft=0.901`、`diffInk=47083` |
| `python scripts/benchmark_handdrawn.py` | **`pixel_gate: true`**，`status: pixel_gate_pass_review_pending`，`structure_gate: true`，`mosaic_suspect: false` |
| benchmark 指标 | `SSIM=0.9016`（≥0.90 ✓，上轮 0.8815，**+0.0201**）、`ssim_soft=0.9575`、`MAE=0.0226`（≤0.05 ✓）、`foreground_iou=0.9641`（≥0.85 ✓） |
| 结构门 | `structure_gate: true`；SVG 计数：`text=92, path=20, rect=34, ellipse=0, polygon=2, line=22, image=6, g=210`；`mosaic_cells=0`（≤400 ✓） |
| 导出 | `docs/validation/hand_drawn/S02.svg`（79.8 KB，6 个 `<image>` 已内联 data URI） |

说明：
- `verify` 的 `geometry` 行仍显示 `[FAIL] contrast=1.42`（18 处，advisory，仅 `--geometry` 才作为门禁）。来源是参考图本身蓝/橙面板上的绿色选项文字（`#169c3c` 压在 `#a4c3eb`/`#ffd69c` 上）；复刻忠实保留参考配色，未改字色。
- `verify` 的 `inkIoU`（0.740）与 benchmark 的 `foreground_iou`（0.964）口径不同：前者对 `blur` 敏感（见 gap #5），后者是 `min(RGB)<0.92` 的前景掩码。

### 1.1 与上轮的对比

| 指标 | 上轮（15×15 色块网格） | 本轮（asset 嵌入位图 + 精修） | 变化 |
| --- | --- | --- | --- |
| SSIM | 0.8815 | **0.9016** | +0.0201 |
| ssim_soft | 0.9511 | **0.9575** | +0.0064 |
| MAE | 0.0256 | **0.0226** | −0.0030 |
| foreground_iou | 0.9624 | **0.9641** | +0.0017 |
| verify meanAbs | 7.42 | **6.70** | −0.72 |
| verify inkIoU | 0.736 | **0.740** | +0.004 |
| rect 数 / mosaic_cells | 1384 / 1350（`mosaic_suspect=true`） | **34 / 0**（`mosaic_suspect=false`） | 结构门通过 |
| image 数 | 0 | **6** | 照片保留为嵌入位图 |

## 2. 本轮改动与逐项收益

基线：上轮 `SSIM=0.8815 / ssim_soft=0.9511 / MAE=0.0256 / IoU=0.9624 / verify meanAbs=7.42 / inkIoU=0.736`，`mosaic_suspect=true`（1350 个 3–4px 色块 rect）。

| 改动 | 收益（SSIM） | 说明 |
| --- | --- | --- |
| 6 张照片缩略图：删除 1350 个 15×15 色块 `rect`，改为 `crop_asset.mjs` 裁出的 6 个 `asset` 嵌入位图（`benchmark/candidates/assets/S02_th1..6.png`，`src="./assets/..."`） | 0.8815 → 0.8921（**+0.0106**） | 照片区域局部 SSIM 从 0.752 提到 **0.983–0.993**；`mosaic_cells` 1350 → 0，`mosaic_suspect=false`，结构门通过 |
| 修正裁图对齐：`crop_asset.mjs` 对奇数坐标/尺寸的 yuv420p JPEG 会向下取偶（见 gap #1），改用覆盖照片区域的偶数 box 并同步 `asset` 的 x/y/w/h（th1 326,50,48×50；th2 326,114,48×50；th3 326,178,48×50；th4 326,256,62×48；th5 326,318,62×48；th6 326,380,62×48） | 0.8818 → 0.8921（**+0.0103**，相对奇数 box 的错误裁图） | 错误裁图会缩 1px 并因 `preserveAspectRatio="xMidYMid meet"` 居中偏移 0.5px，局部 SSIM 仅 0.57–0.84；修正后 0.98+ |
| 文字逐元素亚像素/字号/blur 优化（3 轮坐标下降，批量 tile 渲染评估：dx,dy∈{−0.3,0,0.3}、blur∈{0.2..0.6}、size×{0.97..1.03}；共 92 个 `text` 的 x/y/size/blur 微调） | 0.8921 → 0.9016（**+0.0095**） | 仅改 `text` 的 x/y/size/blur，不改内容/字体/颜色；第 1 轮 +0.0052、第 2 轮 +0.0035、第 3 轮 +0.0009 |
| Universe 圆点描边色改为参考图实测中值（蓝 `#2e6abe`、绿 `#178f48`、红 `#b42029`、橙 `#ef9e2c`）；6 条连线色改为实测（蓝 `#3a66b0`、橙 `#e6a03e`） | +0.0012 | 参考图 JPEG 4:2:0 色度抽样把 3px 细描边/2px 连线糊成更暗、更灰的颜色；用实测色匹配像素，圆点区域局部 SSIM 0.795 → 0.807 |
| **合计** | **0.8815 → 0.9016（+0.0201）** | `verify meanAbs 7.42→6.70`，`inkIoU 0.736→0.740` |

### 2.1 本轮无效尝试（已回退，记录备查）

- **全局文字 blur 扫描**（0.3/0.4/0.5/0.6/0.7/0.8）：0.4 最优（0.89206），其余 0.89075/0.88701/0.87843/0.87070/0.86416；逐元素 blur 才有效。
- **全局文字字号缩放**（×0.97/0.98/0.99/1.01/1.02）：1.0 最优（0.99→0.87917、1.01→0.88734）；逐元素 size 才有效。
- **全局文字颜色/字距**：`#000000` 最优（`#0a0a0a` 持平、`#111111` 略降）；`letter_spacing` ±0.05–0.1 均降分。
- **圆点填充调暗**（实测 `#8dacd7/#82be96/#d4898b/#e8be86`）：单独改填充 0.89206 → 0.89193（略降）；填充+描边 0.89277，与只改描边 0.89275 持平，故保留原填充。
- **圆点 `sw` 2.5/3.5**：均劣于 `sw=3`。
- **`iterate --propose align`**：16 个提案，8 轮全部 `drop`（MAE 7.04 → 7.04），说明上轮已把元素位置对齐到亚像素最优。
- **Universe 连线 `sw` 1.6/1.8/2.2、blur 0.3/0.4/0.6**：均略劣于 `sw=2 / blur=0.5`。

## 3. 仍不匹配的区域（热点坐标 + 原因）

`verify` 残余分解：`missingInk=5.6%`、`extraInk=3.1%`、`inkTone=56.2%`、`bgTone=6.7%`、`shade=28.3%`。

按 SSIM 损失分解（总损失 43585）：平坦区 JPEG 噪声 29.8%、非平坦区 70.2%。

| 区域 | 损失占比 | 原因 |
| --- | --- | --- |
| 全部 10px 级文字（92 个 `text`） | ~48% | 参考图 Calibri Bold 被 PowerPoint 缩放 + JPEG 糊化，候选为 Inkscape/FreeType 直接栅格化；字形轮廓一致但笔画内部位置/字重差 ~0.5px，`inkTone=56.2%` 主因。逐元素 x/y/size/blur 已优化到局部最优 |
| 平坦面板/白底（JPEG 块噪声） | 29.8% | 参考图平坦区有 std 1–2/255 的 JPEG 噪声，候选为纯色（方差 0），SSIM 对比度项天然吃亏（实测平坦区平均损失 0.049）；加无相关纹理只会更差，属参考图噪声上限 |
| Universe 面板（局部 SSIM 0.807） | 13.9% | 参考圆点填充比面板色暗 ~20/255（PowerPoint 透明/阴影叠加 + JPEG），圆环/连线边缘被 JPEG 4:2:0 糊化；描边/连线已用实测色，填充调暗会降 SSIM |
| Task 蓝/橙面板（文字+下划线） | 16.7% / 17.8% | 10px 文字 + 1px 下划线；下划线 `sw=1 blur=0.5` 与参考 JPEG 糊化仍有差异 |
| Evaluation 蓝/橙面板（柱状图+旋转标签+5px 数值） | 13.4% / 9.2% | 5px 数值标签（`v1–v6`、`bv1–bv8`）在参考图中几乎糊成色块，局部 SSIM 0.29–0.66；旋转 −25° 的 x 轴标签字形 hinting 差异 |
| 6 张照片缩略图 | ~1% | 局部 SSIM 0.983–0.993，已接近 JPEG 解码差异上限（ffmpeg 与 PIL 解码 MAE 1.6–3.5/255） |
| 底部两条大箭头 | 3.2% | `poly` 边界与参考 JPEG 边缘糊化差异 |

## 4. 引擎缺口（gap 清单）

1. **`crop_asset.mjs` 对奇数坐标/尺寸的 JPEG 裁图会静默取偶（本轮新发现，影响最大）**
   - 证据：`crop_asset.mjs --box 327,51,47,48` 输出 46×48（不是 47×48）；`--box 326,51,48,48` 实际裁自 y=50（MAE 9.87 vs 正确对齐 1.57）。原因是 ffmpeg 在 yuv420p 上做 `crop` 时把 x/y 向下取偶、w/h 向下取偶；`format=rgb24,crop=47:48:327:51` 可得到精确 47×48（MAE 0.97）。
   - 影响：`asset` 尺寸与 box 不一致时，`preserveAspectRatio="xMidYMid meet"` 会把图居中缩放，产生 0.5–1px 偏移，局部 SSIM 从 0.98 掉到 0.57–0.84。
   - 建议：`crop_asset.mjs` 的 `vf` 改为 `format=rgb24,crop=w:h:x:y`（或 `crop=...:exact=1` 并先转 rgb24），保证任意 box 精确裁切；同时在 `asset` 渲染时若图片宽高比与 w/h 不一致给出 warning。

2. **`line` + `blur=` 会裁掉箭头 marker（延续上轮）**
   - 证据：水平线 bbox 高度为 0，`filter` 区域 `h=120%` 仍为 0，marker 被完全裁掉；去掉 `blur` 后箭头正常出现。
   - 建议：滤镜区域对零宽/零高 bbox 设最小 padding（≥8px），或把 marker 尺寸计入 bbox。

3. **小字栅格化与 PowerPoint 不一致（延续上轮）**
   - 证据：10px Calibri Bold 在 Inkscape/FreeType 与参考图（PowerPoint 缩放 + JPEG）间笔画内部位置差 0.5–1px；`text-rendering`、`font-kerning` 等 SVG 属性 Inkscape 不生效；逐元素 x/y/size/blur 优化后单行局部 SSIM 上限约 0.62–0.75。
   - 建议：文档明确「10px 级小字 SSIM 受渲染器 hinting 限制」；如需像素级复刻可考虑 `text` 的 `outline=1`（转 path，牺牲可编辑性）或 `scale_y=` 微调。

4. **`circle`/`ellipse` 不支持填充透明度或渐变（延续上轮）**
   - 证据：参考圆点填充比面板色暗约 20/255（PowerPoint 透明/阴影叠加），引擎 `circle` 仅纯色 `fill`；调暗纯色虽降 MAE 但降 SSIM。
   - 建议：支持 `fill_opacity=` 或 `fill=c0->c1` 渐变（与 `rect` 对齐）。

5. **`verify` 的 ink mask 对 `blur` 敏感（延续上轮）**
   - 证据：形状 `blur=0.5` 使 benchmark SSIM 提升，但 `verify` inkIoU 明显偏低（本轮 0.740，而 benchmark `foreground_iou=0.964`）。
   - 建议：ink mask 阈值考虑 `blur` 或改用软阈值。

6. **几何对比度告警与参考图一致（非缺陷，记录备查）**
   - 证据：`geometry` 报 18 处 contrast 违规（最小 1.42），全部来自参考图本身的绿色选项文字压在蓝/橙面板上。
   - 建议：`verify` 对与参考图同位置的对比度违规标注 faithful，减少误报。

7. **`asset` 缺少像素级对齐/裁切控制**
   - 证据：`asset` 只有 `fit=cover|meet`，没有 `preserveAspectRatio="none"` 或 crop 偏移；当裁图尺寸与 box 差 1px 时只能靠改 box 规避（本轮做法）。
   - 建议：支持 `fit=fill`（拉伸到 w×h）或 `crop=x,y,w,h`，便于照片区域与参考像素严格对齐。

## 5. 使用的 `.sema` 图元与迭代过程

- **图元**：`rect`（面板、查询框、评测柱）、`circle`（Universe 节点）、`line`（下划线、Universe 连线、箭头）、`poly`（底部两条大箭头）、`text`（全部文字，`font="Calibri"`、`weight=bold`、`color`、`align=middle|end`、`rot`、`blur`）、`asset`（6 张照片缩略图，`src="./assets/S02_th1..6.png"`）。
- **未使用**：`math`（无公式）、`icon`、`edge`、`heatmap`/`bars`/`curve`（评测图仅 6/8 根柱，用 `rect` 更贴合参考边界）。
- **迭代过程**：上轮基线 0.8815（1350 色块 rect，`mosaic_suspect=true`）→ 6 张照片改为 `asset` 嵌入位图（+0.0106，结构门通过）→ 修正 `crop_asset` 奇数 box 取偶导致的 1px 错位（+0.0103）→ 3 轮文字逐元素 x/y/size/blur 批量优化（+0.0095）→ 圆点描边/连线实测色（+0.0012）→ 最终 `SSIM=0.9016 / ssim_soft=0.9575 / MAE=0.0226 / IoU=0.9641 / verify meanAbs=6.70 / inkIoU=0.740`，`pixel_gate=true`、`structure_gate=true`、`mosaic_cells=0`。
