# HD01 手绘语义复刻报告（architecture，1551×1360）

候选文件：`benchmark/candidates/HD01_hand.sema`
参考图：`benchmark/originals/HD01.jpg`（1551×1360）
导出 SVG：`docs/validation/hand_drawn/HD01.svg`
复刻方式：语义手画原生 `.sema` 图元（`rect` / `line` / `path` / `poly` / `text` / `math` / `use` 宏）+ 照片/自然图像区域保留为嵌入位图（`asset` + `src=` 相对路径，由 `crop_asset.mjs` 从参考图裁出，CLI/verify 自动内联为 data URI）。无栅格描摹、无自动矢量化、无 PPTX/PDF/SVG 导入。

## 1. 本轮改造（色块网格 → 嵌入位图）

上一轮把 11 个图像区域拆成纯色 `rect` 网格（3 张 8×8 glimpse、5 张 32×32 canvas、3 张 48×48 photo，共 12032 个 ≤8px 的 `rect`），benchmark 结构门因 `mosaic_cells=12032 > 400` 判 `mosaic_suspect=true` 失败。本轮：

1. 用 `crop_asset.mjs` 从参考图按实测帧边界（均为 132×132）裁出 11 张 PNG 嵌入位图，放在 `benchmark/candidates/assets/`：
   - glimpse：`HD01_glimpse1.png` (65,126)、`HD01_glimpse2.png` (662,126)、`HD01_glimpse3.png` (1193,126)
   - canvas：`HD01_canvas1.png` (303,126)、`HD01_canvas2.png` (865,126)、`HD01_canvas3.png` (1393,126)、`HD01_canvas2b.png` (865,1054)、`HD01_canvas3b.png` (1393,1054)
   - photo：`HD01_photo1.png` (65,1054)、`HD01_photo2.png` (662,1054)、`HD01_photo3.png` (1193,1054)
2. 删除 6 个色块网格宏（`canvas_blob` / `canvas_blob1` / `canvas_blob_y` / `photo_cat1` / `photo_cat2` / `photo_dog`）、3 组 glimpse 网格（192 个 `rect`）以及 32 条白色柔化遮罩 `rect`，改为 11 条 `asset` 行（位置/尺寸与原帧一致）。
3. 红色网格 `red_grid`（131×131 红底 + 16 竖线 + 16 横线）是真实线条不是色块，保留 `rect` + `line` 画法；其余语义结构（15 个虚线框、`vstack`/`hstack`/`gray3`、`blocks`、`wr`、箭头、连接线、公式、图例）保持不动。
4. 候选文件从 10488 行 / ~836KB 降到 262 行；SVG 中 `<image>` 计数 11，`mosaic_cells` 从 12032 降到 0。

## 2. 最终指标（本轮已过 benchmark 门）

### 2.1 `verify --fast --strict`（通过）

命令：

```bash
node skills/semagram-figure/scripts/verify.mjs benchmark/candidates/HD01_hand.sema \
  --ref benchmark/originals/HD01.jpg --outdir .tmp_verify --fast --strict
```

| 指标 | 结果 | 门槛 |
| --- | --- | --- |
| 结论 | **VERIFY PASS**（fast 模式，非 delivery-ready） | — |
| meanAbs | **3.47**（上轮 3.92） | ≤ 14 |
| inkIoU | **0.914**（上轮 0.912） | ≥ 0.45 |
| inkIoU_soft | 0.906 | — |
| diffInk | 39510（上轮 40683） | — |
| residual | missing 25.9% / extra 13.4% / inkTone 42.2% / bgTone 4.3% / shade 14.2% | — |
| geometry（advisory，非阻塞） | overlap=0, crossings=0, labels=0/0, contrast=10.28 | — |

### 2.2 Benchmark 门（`python scripts/benchmark_handdrawn.py`）

| 指标 | 结果 | 门槛 | 判定 |
| --- | --- | --- | --- |
| SSIM | **0.9395**（上轮 0.9287） | ≥ 0.90 | **通过** |
| ssim_soft（诊断） | 0.9646 | — | — |
| foreground IoU | **0.9206**（上轮 0.9203） | ≥ 0.85 | 通过 |
| MAE | **0.01329**（上轮 0.0150） | ≤ 0.05 | 通过 |
| structure_gate | **true**（text=87, geom=273, image=11） | text≥3 / geom≥10 / 无 mosaic | 通过 |
| mosaic_cells / mosaic_suspect | **0 / false**（上轮 12032 / true） | ≤ 400 | 通过 |
| provenance | hand-drawn | — | 通过 |
| pixel_gate / status | **true / `pixel_gate_pass_review_pending`** | — | **过门** |

> 说明：未修改任何阈值、门禁、脚本或共享引擎文件；仅更新 `benchmark/candidates/HD01_hand.sema`、`benchmark/candidates/assets/HD01_*.png`、本报告与 `docs/validation/hand_drawn/HD01.svg`。

## 3. 复刻内容与实现要点

参考图是 CanViT 主动视觉架构图：三列（glimpse → canvas → ViT blocks → canvas → photo）由蓝色/红色虚线框、蓝色/红色竖直箭头、绿色 CLS 连接线、红色 canvas 连接线串起，底部为 `v_0/v_1/v_2` 与 `t=0/1/2` 公式及图例。

1. **画布与字体**：`canvas w=1551 h=1360 bg=#ffffff font=arial`，与参考同尺寸。
2. **三列虚线容器**：15 个虚线框（3 蓝上 / 3 红上 / 3 蓝下 / 3 红下 / 3 紫），每条边独立拟合 `dash`/`gap`/`dashoffset`（参考周期 ≈ 23.8px，dash ≈ 13px，gap ≈ 10.8px），线宽按参考实测：蓝/红 3.9px、紫 3.6px；紫框左边被 blocks 遮挡，参考中不可见，故不绘制。
3. **图像区域（嵌入位图）**：11 个 132×132 `asset`，帧边界由参考图逐像素扫描确认（glimpse/canvas/photo 均为 132×132，无圆角/描边）；PNG 无损裁图在 1:1 渲染下逐像素还原参考，各区域 SSIM 0.9989–0.9997。
4. **红色网格 `red_grid`**：131×131 红底 `#da514c` + 16 条竖线/16 条横线（`#9a584a`，1px，位置按参考取整到整数像素，间距 8.13px），保留 `rect` + `line` 画法。
5. **ViT block 堆叠**：`vstack`（3 列顶部，绿/橙/灰三盒，实测 y=25.4，高 25.8/29.4/32.6，宽 32.8，描边 1.7px）、`hstack`（3 列底部，宽 32.7/32.8/32.6，高 33，间距 36.7/73.4）、`gray3`（6 处 3 连灰盒）。
6. **紫色 block 对**：`blocks` 宏 ×3 列，每列 6 个 70.5×65.95 紫盒（`#cea8de`，描边 1.0px）+ 分隔线 + 粗体数字 11/10 … 1/0。
7. **W/R 箭头**：`wr` 宏 ×3 列，每列 3 组 W→ / ←R 黑色折线箭头 + 标签。
8. **竖直箭头与箭头头部**：6 条 6px 蓝/红竖线 + 4 点 `poly` 箭头头部。
9. **跨列连接线**：绿色 CLS 折线（y=41.36 / x=520.15 / x=1061.27 / y=1031.45，3.95px）+ 箭头；红色 canvas 折线（y=144.16 / x=596.24 / x=1126.81 / y=1283.67，6.8px）+ 箭头。
10. **公式**：`math` 原生公式 `v_0 = (−0.7, −0.7, 0.2)`、`v_1 = (0.3, 0.3, 0.5)`、`v_2 = (0.25, −0.8, 0.15)`、`t = 0/1/2`，字号/位置按参考墨迹包围盒与 SSIM 网格搜索确定（`v_0` 28.2、`v_1` 27、`v_2` 27.4、`t` 35，`v_x` 与 `=` 之间双空格以匹配参考间距）。
11. **图例**：6 个 27.6×27.8 色块（描边 1.4px，位置按参考边框中心逐一对齐）+ 6 个 28px 文本标签。

## 4. 残余不匹配热点与原因

整体 SSIM 0.9395（亏损 0.0605，上轮 0.0713）。图像区域换成嵌入位图后，11 个图像帧的 SSIM 从 0.75–0.94 提升到 0.9989–0.9997，几乎不再贡献亏损；剩余亏损集中在非图像区域：

| 热点 | 坐标 (x,y) | diffPx | 对应元素 |
| --- | --- | --- | --- |
| 绿色 CLS 竖线 / 红色 canvas 竖线 | 512,624 | 182 | L233、L237 长连接线 |
| 绿色 CLS 竖线 / 红色 canvas 竖线 | 1056,624 | 180 | L235、L239 长连接线 |
| 红色 canvas 竖线 | 1120,624 | 137 | L235、L239 长连接线 |
| 公式 `t = 0` | 240,1248 | 136 | L246 `math` |
| 绿色 CLS 竖线 / 红色 canvas 竖线 | 592,624 | 124 | L233、L237 长连接线 |
| 公式 `t = 1` | 816,1248 | 124 | L247 `math` |
| 红色网格 | 303,1055,131,131 | — | `red_grid`（区域 SSIM 0.752） |

主要残余原因：

- **长连接线**：参考为 JPEG 压缩的 6.8px 红线 / 3.95px 绿线，边缘有 1–2px 软边与轻微色偏；候选为纯色锐利矢量线，SSIM 对 1px 偏移与软硬边敏感。
- **公式字形**：参考为 Cambria Math 斜体（更宽、更圆），候选为 Times New Roman 斜体，字形轮廓无法完全一致。
- **红色网格**：高频 1px 线条对亚像素位置极敏感，参考 JPEG 线条有 1.2px 软边与噪声，候选为锐利 1px 线；按要求保留 `line` 画法，未改为位图。
- **紫色 block 对 / 图例文字**：参考边框/分隔线有 JPEG 软边，候选为 1.0/1.25px 锐利线；数字与标签字形和参考粗体/无衬线略有差异。

## 5. 引擎 gap 清单

1. **`math` 仅支持 Times New Roman 斜体** → 参考公式为 Cambria Math，字形更宽更圆；无法指定数学字体或字距 → 建议 `math` 支持 `font=`/`letter_spacing=` 或内置 Cambria Math 风格。
2. **`math` 空格控制有限** → 只能靠 expr 内多空格微调 `v_0` 与 `=` 间距；建议支持 `\;`/`\quad` 等间距命令。
3. **`rect` 默认 `rx=8 stroke=#111827 sw=1.3`** → 每个直角无描边矩形都必须显式写 `rx=0 stroke=none` → 建议默认 `rx=0 stroke=none`。
4. **宏插值不支持参数间算术** → `blocks`/`wr` 中只能用 `${x+35.25}` 这类 `name ± number`，无法写 `${x+w/2}` → 建议支持简单表达式。
5. **无“虚线框单边独立相位”语法** → 每个虚线框需拆成 4 条 `line` 并各自拟合 `dashoffset`（15 框 × 4 边 = 60 条线）→ 建议 `rect` 支持逐边 dash 相位，或提供 `dashbox` 简写。
6. **无软边/模糊描边** → 参考 JPEG 边缘有 1–2px 软边，候选矢量边缘锐利，SSIM 对 1px 偏移敏感；`rect` 有 `blur` 但 `line`/`path` 无 → 建议 `line`/`path` 支持 `blur`/`soften`。
7. **无“被遮挡边不绘制”的裁剪语义** → 紫色虚线框左边被 blocks 遮挡，只能手工省略该边。
8. **`asset` 无 `id` 冲突/重复引用校验提示** → 本轮 11 个 `asset` 各自独立裁图（同一 canvas 宏原来复用 3 次，现在拆成 3 张独立 PNG）；若引擎支持同一 `src` 多处复用或 `asset` 宏参数化，可减少重复资源 → 建议 `def` 宏支持 `asset` 行，或文档说明 `asset` 可在宏内使用。

## 6. 用到的图元与宏

- **原生图元**：`canvas`、`rect`（含 `stroke`、`sw`）、`line`（含 `dash`/`dashoffset`/`linecap`）、`path`（折线连接线）、`poly`（箭头头部）、`text`、`math`、`asset`（嵌入位图）、`use`。
- **宏（`def` / `use`）**：
  - `vstack`：3 列顶部绿/橙/灰三盒堆叠。
  - `hstack`：3 列底部绿/橙/灰三盒横排。
  - `gray3`：3 连灰盒（6 处）。
  - `blocks`：紫色 block 对（6 盒 + 分隔线 + 数字 11/10…1/0，3 列）。
  - `wr`：W/R 读写箭头组（3 列 × 3 组）。
  - `red_grid`：红底 + 32 条网格线。
- **嵌入位图**：11 个 `asset`（`benchmark/candidates/assets/HD01_*.png`，由 `crop_asset.mjs` 裁出）。
- **颜色**：蓝 `#3f81d0`、红 `#e24d4d`、绿 `#4eb14e`、紫 `#cea8de`/`#d5b0e4`、橙 `#ef9f30`、灰 `#b0b0b0`、黑 `#000000`/`#1f1f1f`、白 `#ffffff`。
- **字体**：`canvas font=arial`（标签/图例），`math` 使用 Times New Roman 斜体。

## 7. 结论

- `verify --fast --strict` **通过**（meanAbs 3.47 ≤ 14，inkIoU 0.914 ≥ 0.45；geometry overlap=0, crossings=0, contrast=10.28）。
- Benchmark 门 **通过**：SSIM **0.9395** ≥ 0.90、IoU **0.9206** ≥ 0.85、MAE **0.01329** ≤ 0.05、结构门（text 87 / geom 273 / image 11，`mosaic_cells=0`）通过；`pixel_gate=true`，状态 `pixel_gate_pass_review_pending`。
- 本轮提升来自：11 个图像区域由色块网格改为 `crop_asset.mjs` 裁出的嵌入位图（`asset`），`mosaic_cells` 12032 → 0，结构门恢复通过，SSIM 0.9287 → 0.9395、MAE 0.0150 → 0.01329。
- 未修改任何阈值、脚本或共享文件；仅更新 `benchmark/candidates/HD01_hand.sema`、`benchmark/candidates/assets/HD01_*.png`、本报告与 `docs/validation/hand_drawn/HD01.svg`。
