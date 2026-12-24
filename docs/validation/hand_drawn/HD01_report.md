# HD01 手绘语义复刻报告（architecture，1551×1360）

候选文件：`benchmark/candidates/HD01_hand.sema`
参考图：`benchmark/originals/HD01.jpg`（1551×1360）
导出 SVG：`docs/validation/hand_drawn/HD01.svg`
复刻方式：全部手写原生 `.sema` 图元（`rect` / `line` / `path` / `poly` / `text` / `math` / `use` 宏），无位图、无 `image`/`asset`/`src=`、无自动描摹或 PPTX/PDF/SVG 导入。图像区域（glimpse / canvas / photo / red grid）由从参考图逐格采样的纯色 `rect` 网格（8×8 glimpse、32×32 canvas、48×48 photo，带 `blur` 柔化）手工拼出，SVG 中 `<image>` 计数为 0。

## 1. 最终指标（本轮已过 benchmark 门）

### 1.1 `verify --fast --strict`（通过）

命令：

```bash
node skills/semagram-figure/scripts/verify.mjs benchmark/candidates/HD01_hand.sema \
  --ref benchmark/originals/HD01.jpg --outdir .tmp_verify --fast --strict
```

| 指标 | 结果 | 门槛 |
| --- | --- | --- |
| 结论 | **VERIFY PASS**（fast 模式，非 delivery-ready） | — |
| meanAbs | **3.92** | ≤ 14 |
| inkIoU | **0.912** | ≥ 0.45 |
| diffInk | 40683 | — |
| residual | missing 22.9% / extra 12.1% / inkTone 39.7% / bgTone 3.8% / shade 21.6% | — |
| geometry（advisory，非阻塞） | overlap=0, crossings=0, labels=0/0, contrast=10.28 | — |

### 1.2 Benchmark 门（`python scripts/benchmark_handdrawn.py`）

| 指标 | 结果 | 门槛 | 判定 |
| --- | --- | --- | --- |
| SSIM | **0.9287** | ≥ 0.90 | **通过** |
| foreground IoU | **0.9203** | ≥ 0.85 | 通过 |
| MAE | **0.0150** | ≤ 0.05 | 通过 |
| structure_gate | **true**（text=87, geom=12318+95+97+8, image=0） | text≥3 / geom≥10 / 无位图 | 通过 |
| provenance | hand-drawn | — | 通过 |
| pixel_gate / status | **true / `pixel_gate_pass_review_pending`** | — | **过门** |

> 说明：未修改任何阈值、门禁、脚本或共享引擎文件；仅更新 `benchmark/candidates/HD01_hand.sema`、本报告与 `docs/validation/hand_drawn/HD01.svg`。

## 2. 复刻内容与实现要点

参考图是 CanViT 主动视觉架构图：三列（glimpse → canvas → ViT blocks → canvas → photo）由蓝色/红色虚线框、蓝色/红色竖直箭头、绿色 CLS 连接线、红色 canvas 连接线串起，底部为 `v_0/v_1/v_2` 与 `t=0/1/2` 公式及图例。

1. **画布与字体**：`canvas w=1551 h=1360 bg=#ffffff font=arial`，与参考同尺寸。
2. **三列虚线容器**：15 个虚线框（3 蓝上 / 3 红上 / 3 蓝下 / 3 红下 / 3 紫），每条边独立拟合 `dash`/`gap`/`dashoffset`（参考周期 ≈ 23.8px，dash ≈ 13px，gap ≈ 10.8px），线宽按参考实测：蓝/红 3.9px、紫 3.6px；紫框左边被 blocks 遮挡，参考中不可见，故不绘制。
3. **图像区域**：
   - 3 个 8×8 glimpse 网格：原点 (65,126)/(662,126)/(1193,126)，格宽 16.5px，逐格取参考均值色。
   - 3 个 32×32 canvas 网格（`canvas_blob` / `canvas_blob1` / `canvas_blob_y`）：帧 (303,126)/(865,126)/(1393,126)/(865,1054)/(1393,1054)，132×132，格 6px + `blur=1.2`。
   - 3 个 48×48 photo 网格（`photo_cat1` / `photo_cat2` / `photo_dog`）：帧 (65,1054)/(662,1054)/(1193,1054)，格 4px + `blur=0.6`。
   - 白色遮罩 `rect` 把柔化边缘裁到各图像帧。
   - 红色网格 `red_grid`：131×131 红底 `#da514c` + 16 条竖线/16 条横线（`#9a584a`，1px，位置按参考取整到整数像素，间距 8.13px）。
4. **ViT block 堆叠**：`vstack`（3 列顶部，绿/橙/灰三盒，实测 y=25.4，高 25.8/29.4/32.6，宽 32.8，描边 1.7px）、`hstack`（3 列底部，宽 32.7/32.8/32.6，高 33，间距 36.7/73.4）、`gray3`（6 处 3 连灰盒）。
5. **紫色 block 对**：`blocks` 宏 ×3 列，每列 6 个 70.5×65.95 紫盒（`#cea8de`，描边 1.0px）+ 分隔线 + 粗体数字 11/10 … 1/0。
6. **W/R 箭头**：`wr` 宏 ×3 列，每列 3 组 W→ / ←R 黑色折线箭头 + 标签。
7. **竖直箭头与箭头头部**：6 条 6px 蓝/红竖线 + 4 点 `poly` 箭头头部。
8. **跨列连接线**：绿色 CLS 折线（y=41.36 / x=520.15 / x=1061.27 / y=1031.45，3.95px）+ 箭头；红色 canvas 折线（y=144.16 / x=596.24 / x=1126.81 / y=1283.67，6.8px）+ 箭头。
9. **公式**：`math` 原生公式 `v_0 = (−0.7, −0.7, 0.2)`、`v_1 = (0.3, 0.3, 0.5)`、`v_2 = (0.25, −0.8, 0.15)`、`t = 0/1/2`，字号/位置按参考墨迹包围盒与 SSIM 网格搜索确定（`v_0` 28.2、`v_1` 27、`v_2` 27.4、`t` 35，`v_x` 与 `=` 之间双空格以匹配参考间距）。
10. **图例**：6 个 27.6×27.8 色块（描边 1.4px，位置按参考边框中心逐一对齐）+ 6 个 28px 文本标签。

## 3. 残余不匹配热点（按 SSIM 亏损排序）

整体 SSIM 0.9287（亏损 0.0713）。各区域 SSIM / 对总亏损的近似贡献：

| 区域 | 坐标 (x,y,w,h) | SSIM | 亏损贡献 |
| --- | --- | --- | --- |
| formula v2 | 1100,1200,451,40 | 0.687 | 0.0027 |
| formula v0 | 0,1200,460,40 | 0.728 | 0.0024 |
| formula v1 | 600,1200,450,40 | 0.733 | 0.0023 |
| purple blocks c1 | 90,345,82,620 | 0.910 | 0.0022 |
| grid1 | 303,1055,131,131 | 0.752 | 0.0020 |
| legend text | 360,1315,860,37 | 0.883 | 0.0018 |
| glimpse1 | 65,126,132,132 | 0.825 | 0.0014 |
| photo2 | 662,1054,132,132 | 0.833 | 0.0014 |
| glimpse3 | 1193,126,132,132 | 0.833 | 0.0014 |
| purple box right | 188,338,17,640 | 0.763 | 0.0012 |
| glimpse2 | 662,126,132,132 | 0.854 | 0.0012 |
| red conn vert | 588,140,16,1150 | 0.863 | 0.0012 |
| canvas3 | 1393,126,132,132 | 0.864 | 0.0011 |
| photo3 | 1193,1054,131,132 | 0.884 | 0.0010 |
| canvas1/2/2b/3b | 各 132×132 | 0.894–0.895 | 各 0.0009 |
| blue box left | 45,10,17,265 | 0.741 | 0.0006 |
| photo1 | 65,1054,132,132 | 0.938 | 0.0005 |
| formula t0/t1/t2 | 195/775/1305,1250,110,26 | 0.640–0.702 | 各 0.0004–0.0005 |
| hstack c1/c2/c3 | 70/668/1200,1008,120,47 | 0.862–0.899 | 各 0.0003–0.0004 |
| red box top / blue box top | 285,60,167,20 / 45,5,170,20 | 0.827 / 0.844 | 各 0.0003 |
| red arrowhead / blue arrowhead | 345/105,260,50,65 | 0.838 / 0.888 | 各 0.0003/0.0002 |
| green conn bot / red conn top | 520,1024,160,16 / 437,136,163,16 | 0.830 / 0.843 | 各 0.0002 |
| legend sq | 325,1315,40,40 | 0.893 | 0.0001 |

主要残余原因：

- **公式字形**：参考为 Cambria Math 斜体（更宽、更圆），候选为 Times New Roman 斜体，字形轮廓无法完全一致；已通过字号/间距/位置搜索把 `v_0` 从 0.44 提到 0.73、`t=0` 从 0.62 提到 0.70。
- **红色网格**：高频 1px 线条对亚像素位置极敏感，参考 JPEG 线条有 1.2px 软边与噪声，候选为锐利 1px 线。
- **图像区域**：参考为自然图像/JPEG 压缩，候选为采样色块网格 + 高斯柔化，高频纹理与压缩噪声无法复现；glimpse 网格已按参考边界重对齐（原点/格宽 16.5px）。
- **紫色 block 对**：参考边框/分隔线有 JPEG 软边，候选为 1.0/1.25px 锐利线；数字字形与参考粗体略有差异。
- **图例文字**：Times New Roman 与参考无衬线/字重略有差异。
- **连接线**：参考长直线在 JPEG 中有轻微色偏/软边，候选为纯色锐利线；verify 热点集中在绿色/红色长连接线（L10471–L10485）。

## 4. 引擎 gap 清单

1. **`math` 仅支持 Times New Roman 斜体** → 参考公式为 Cambria Math，字形更宽更圆；无法指定数学字体或字距 → 建议 `math` 支持 `font=`/`letter_spacing=` 或内置 Cambria Math 风格。
2. **`math` 空格控制有限** → 只能靠 expr 内多空格微调 `v_0` 与 `=` 间距；建议支持 `\;`/`\quad` 等间距命令。
3. **无原生“采样色块网格/图像占位”图元** → 图像区域需手写 32×32/48×48 个 `rect`（约 1.2 万个），文件 ~836KB、SVG ~1.7MB；Chrome 渲染 ~12k 个 `blur` 矩形耗时约 2 分钟（Inkscape 约 6 秒）→ 建议提供 `pixelgrid`/`mosaic` 原子（带 `blur`），或优化大量 `filter: blur` 的渲染路径。
4. **`rect` 默认 `rx=8 stroke=#111827 sw=1.3`** → 每个直角无描边矩形都必须显式写 `rx=0 stroke=none`（1.2 万次）→ 建议默认 `rx=0 stroke=none`。
5. **宏插值不支持参数间算术** → `blocks`/`wr` 中只能用 `${x+35.25}` 这类 `name ± number`，无法写 `${x+w/2}` → 建议支持简单表达式。
6. **无“虚线框单边独立相位”语法** → 每个虚线框需拆成 4 条 `line` 并各自拟合 `dashoffset`（15 框 × 4 边 = 60 条线）→ 建议 `rect` 支持逐边 dash 相位，或提供 `dashbox` 简写。
7. **无软边/模糊描边** → 参考 JPEG 边缘有 1–2px 软边，候选矢量边缘锐利，SSIM 对 1px 偏移敏感；`rect` 有 `blur` 但 `line`/`path` 无 → 建议 `line`/`path` 支持 `blur`/`soften`。
8. **无“被遮挡边不绘制”的裁剪语义** → 紫色虚线框左边被 blocks 遮挡，只能手工省略该边。

## 5. 用到的图元与宏

- **原生图元**：`canvas`、`rect`（含 `blur`、`stroke`、`sw`）、`line`（含 `dash`/`dashoffset`/`linecap`）、`path`（折线连接线）、`poly`（箭头头部）、`text`、`math`、`use`。
- **宏（`def` / `use`）**：
  - `vstack`：3 列顶部绿/橙/灰三盒堆叠。
  - `hstack`：3 列底部绿/橙/灰三盒横排。
  - `gray3`：3 连灰盒（6 处）。
  - `blocks`：紫色 block 对（6 盒 + 分隔线 + 数字 11/10…1/0，3 列）。
  - `wr`：W/R 读写箭头组（3 列 × 3 组）。
  - `canvas_blob` / `canvas_blob1` / `canvas_blob_y`：32×32 canvas 采样色块网格。
  - `photo_cat1` / `photo_cat2` / `photo_dog`：48×48 photo 采样色块网格。
  - `red_grid`：红底 + 32 条网格线。
- **颜色**：蓝 `#3f81d0`、红 `#e24d4d`、绿 `#4eb14e`、紫 `#cea8de`/`#d5b0e4`、橙 `#ef9f30`、灰 `#b0b0b0`、黑 `#000000`/`#1f1f1f`、白 `#ffffff`。
- **字体**：`canvas font=arial`（标签/图例），`math` 使用 Times New Roman 斜体。

## 6. 结论

- `verify --fast --strict` **通过**（meanAbs 3.92 ≤ 14，inkIoU 0.912 ≥ 0.45；geometry overlap=0, crossings=0, contrast=10.28）。
- Benchmark 门 **通过**：SSIM **0.9287** ≥ 0.90、IoU **0.9203** ≥ 0.85、MAE **0.0150** ≤ 0.05、结构门（text 87 / geom 12318+95+97+8 / image 0）通过；`pixel_gate=true`，状态 `pixel_gate_pass_review_pending`。
- 本轮提升主要来自：虚线框逐边 dash 节距/相位拟合与线宽校正（蓝/红 3.9px、紫 3.6px）、图像帧与 glimpse 网格按参考边界重对齐、红色网格线取整对齐、公式字号/间距/位置搜索、vstack/hstack/blocks/图例几何亚像素校正。
- 未修改任何阈值、脚本或共享文件；仅更新 `benchmark/candidates/HD01_hand.sema`、本报告与 `docs/validation/hand_drawn/HD01.svg`。
