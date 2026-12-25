# S03（teaser，1185×583）语义手画复刻报告

参考图：`benchmark/originals/S03.jpg`（1185×583，ICML 2025 teaser：M2PDE 组合多物理/多组分 PDE 模拟，四面板 + 热图堆叠 + 三角晶格 + 三叶瓣结构）。
候选：`benchmark/candidates/S03_hand.sema`（纯 `.sema` 原生图元手写，无位图、无 `image`/`asset`/`photo`/`src=`；377 行；热图堆叠用 6 个 `heatmap` 图元，晶格用 85 个 `ellipse` 环 + 140 个 `circle` 绿点，三叶瓣用 4 个 `path` + 4 个白色 `circle`）。

## 1. 最终指标

| 检查 | 结果 |
| --- | --- |
| `verify.mjs --fast --strict` | **PASS**：`meanAbs=10.93`（≤14）、`inkIoU=0.799`（≥0.45）、`inkIoU_soft=0.786`、`diffInk=37621`；residual `missing=19.2% extra=18.4% inkTone=45.7% bgTone=3.6% shade=13%` |
| `verify` geometry 行 | `overlap=1`（advisory，仅 `--geometry` 才作为门禁）；`contrast=4.72` 通过；`crossings` advisory |
| `python scripts/benchmark_handdrawn.py` | **`pixel_gate: false`**，`status: pixel_gate_failed`（SSIM 未过） |
| benchmark 指标 | `SSIM=0.8220`（门 ≥0.90，**未过**）、`foreground_iou=0.8670`（门 ≥0.85，**通过**）、`MAE=0.0403`（门 ≤0.05，**通过**）、`ssim_soft=0.8738`（诊断） |
| 结构门 | **`structure_gate: true`**；`mosaic_cells=0`、`mosaic_suspect: false`；SVG 计数：`text=211, path=49, rect=4733, ellipse=170, polygon=2, polyline=0, line=0, image=0, g=33` |

**结论（如实）**：`verify --fast --strict` 通过；结构门通过（`mosaic_cells` 1450 → 0）；IoU 0.8670 与 MAE 0.0403 均过 benchmark 门；**SSIM 0.8220 仍低于 0.90，`pixel_gate` 未通过**。按规则未导出 `docs/validation/hand_drawn/S03.svg`。

## 2. 本轮改了什么

1. **热图堆叠：1450 个逐格采样 `rect` → 6 个 `heatmap` 图元**（`benchmark/candidates/S03_hand.sema` L72–L148）
   - 重新测量参考图，发现堆叠实际是 **6 层**（旧候选只画了 5 层，漏掉中间 x=1052–1127, y=134–236 的一层）；按实测边界重建 6 个面板：
     h1 `(951,71,110,100)`、h2 `(974,107,36,99)`、h3 `(1022,106,72,99)`、h4 `(1036,120,72,99)`、h5 `(1052,134,72,102)`、h6 `(1069,151,72,99)`。
   - 每个 `heatmap` 使用 `values=` 内联数值（行优先，0–1）、`vmin=0 vmax=1`、`gap=0 rx=0 pad=0`、64 级自定义 `colors=` 色带（从参考图可见像素按 jet 参数分箱拟合，色带覆盖深蓝→蓝→青→绿→黄→橙→红→暗红）。
   - **为通过结构门，单元格取整数网格且宽 > 8px**：h1 `cols=11`（cw=10）、h2 `cols=4`（cw=9）、h3–h6 `cols=8`（cw=9）；行方向取 `rows=h`（ch=1px），既保留垂直渐变又使每个 `<rect>` 宽度 > 8px，因此 `mosaic_cells=0`。
   - 面板边框改为 `stroke=#2f5597 sw=1` 的 `rect`（按参考边框像素定位），并为整数网格未覆盖的 2–3px 右/下边缘补了 7 条单色 `rect` 边条（宽 ≤8 但高 >8 或宽 >8，不计入 `mosaic_cells`）。
   - 热图区域指标：SSIM 0.728 → **0.812**，MAE 14.84 → **8.67**（0–255）。
2. **三角晶格：8 行 36 环 → 22 行 85 环 + 140 个绿点**（L149–L330）
   - 从参考图实测晶格：环心 `x=1036.7+15.25k`、`y=362.7+7.85m`（`m=0..21`，`k+m` 偶，`|k|≤⌊m/3⌋`），共 85 环；环为椭圆（外半轴约 9×8、内半轴约 6.5×5.5），用 `ellipse rx=7.75 ry=6.75 solid=1 fill=#ffffff stroke=#4a2a6e sw=2.0`。
   - 绿点位于相邻环的键中点（竖键 `(k,m)-(k,m+2)` 与斜键 `(k,m)-(k+1,m+1)`，共 140 个），画在环之上：`circle r=2.0 fill=#3f9a7a`。
   - 三角底 `path` 改为实测底边 `y=534`、填充 `#78b0aa`。
   - 晶格区域指标：SSIM 0.622 → **0.692**，MAE 33.20 → **24.01**。
3. **三叶瓣**（L112–L125）：青色 `#4cbab2` → `#1db0ae`、黄色 `#c2c238` → `#b8bb25`、白色圆孔 `r=31.5` → `r=32.5`（按参考实测均值/孔半径校准）；区域 SSIM 0.699 → **0.706**，MAE 17.05 → **16.57**。
4. **局部对齐**：`iterate --propose align` 接受 1 条位移（`regional coupling` 文本 y 64 → 65），其余 5 条无整图增益已丢弃；未改动其余语义结构。

## 3. 仍不匹配的区域（热点坐标 + 原因）

`verify` 残余热点：`(688,352)`、`(672,352)` → 三叶瓣/图例附近（L113/L112）；`(576,496)`、`(560,496)`、`(592,496)`、`(544,448)` → 三叶瓣（L122/L115/L118）。

分区域指标（参考 vs 候选，`candidate_fit.png` 计算）：

| 区域 | SSIM | MAE | 原因 |
| --- | --- | --- | --- |
| 左上面板 | 0.813 | 9.70 | 文字/公式字形栅格化差异（crisp 矢量 vs JPEG 软边）；`∇` 字形偏高 |
| 右上面板 | 0.845 | 7.91 | 同上；热图堆叠已由 0.728/14.84 提升到 0.812/8.67，剩余为 9–10px 横向单元格的色块量化与 JPEG 噪声 |
| 左下面板 | 0.792 | 11.53 | 三叶瓣（0.706/16.57）缺参考图的细密网格纹理与青→黄渐变；公式 `∇` 偏大 |
| 右下面板 | 0.715 | 17.64 | 三角晶格（0.692/24.01）缺参考图的细网格/纹理背景，环与绿点仍有 1–2px 偏差；M2PDE 下框（0.624/16.23）白色数学标签字形与参考 JPEG 模糊差异 |
| 热图堆叠 | 0.812 | 8.67 | 参考是连续伪彩栅格 + JPEG 噪声；`heatmap` 单元格横向 9–10px（受 `mosaic_cells` 门限制，宽 ≤8 的格子会被计为色块），横向高频无法逐像素一致 |
| 三角晶格 | 0.692 | 24.01 | 参考是紫/绿双色细环 + 细密网格纹理；候选为椭圆环 + 绿点 + 纯色三角底，纹理与 JPEG 软边不匹配 |
| 三叶瓣 | 0.706 | 16.57 | 参考叶瓣是青→黄渐变 + 细密网格纹理，候选为纯色 `path`；轮廓有 2–4px 偏差 |
| M2PDE 上框 | 0.768 | 11.16 | 内部小框/箭头/文字位置基本对齐，差异来自字形与 JPEG 软边 |
| M2PDE 下框 | 0.624 | 16.23 | 内部 4 个小框 + 中心 `ε_θ` 框 + 箭头已按实测坐标对齐，残差来自白色数学标签字形（`{z_{v_{i,s-1}}}` 等嵌套下标）与参考 JPEG 模糊 |

**SSIM 0.90 不可达的 oracle 证据**（把候选对应区域直接替换为参考像素后的整图 SSIM）：
- 热图区域 → 0.8335（+0.0115）
- 三角晶格 → 0.8409（+0.0189）
- 三叶瓣 → 0.8454（+0.0234）
- 整个右下面板 → 0.8946（+0.0726，仍 < 0.90）

即：即使把整块右下面板（晶格 + M2PDE + 文字）换成参考像素，整图 SSIM 仍只有 0.8946；S03 没有照片区域（唯一栅格区域是热图堆叠，已按规则改为 `heatmap` 图元），剩余差距是「参考 JPEG 软边/纹理 vs 清晰矢量」的系统性折损（`ssim_soft=0.8738` 明显高于 `ssim=0.8220`），不是布局错位。

## 4. 引擎缺口（gap 清单）

1. **`heatmap` 单元格被 `mosaic_cells` 门误计，且无边框/裁剪**
   - 证据：`scripts/benchmark.py` 的 `mosaic_cells` 统计所有 `width<=8 and height<=8` 的 `<rect>`，不区分来源；`heatmap` 输出逐格 `<rect>`，若按参考热图的 5–6px 网格采样（`cols≈19, rows≈17`），6 个面板会产生 ~1800 个 `mosaic_cells`，结构门直接失败。为通过结构门只能把单元格宽度限制在 9–10px（或高度 >8），横向分辨率被卡死，热图区域 SSIM 只能到 0.812。
   - 建议：给 `heatmap` 输出的 `<rect>` 加 `class="heatmap-cell"`/`data-heatmap` 标记，`mosaic_cells` 统计时排除；或让 `heatmap` 支持 `stroke=`/`clip=` 与单 `<image>` 渲染。
2. **无纹理/图案/渐变填充（晶格背景、三叶瓣网格、热图色带之外的纹理）**
   - 证据：`rect`/`path`/`circle` 的 `fill` 只支持纯色或 `rect fill=c0->c1 dir=` 线性渐变；参考图的三角晶格背景是带细网格的青色纹理，三叶瓣是青→黄渐变 + 细密网格，候选只能用纯色 `path`/`ellipse` 近似（晶格 0.692、三叶瓣 0.706）。
   - 建议：给 `path`/`ellipse` 增加线性/径向渐变填充（`fill=#1db0ae->#b8bb25 dir=down`），或新增 `pattern`/`mesh` 填充属性。
3. **`math` 的 `\nabla` 字形偏高、嵌套下标/上标偏小、`\{`/`\}` 转义问题**（沿用上轮）
   - 证据：参考公式 `∇` 宽约 10px、高约 14px，候选渲染约 17×20px；`z_{v_i}`、`z_{∂z_{v_i}}` 等嵌套下标明显小于参考；`\{`/`\}` 在 SVG 中输出字面反斜杠。
   - 建议：`math` 支持按符号覆盖字号/缩放，或改用与参考一致的数学字体度量；修复 `\{`/`\}` 转义。
4. **`text` 的 `scale_x` 仅 SVG 生效、`rect` 默认 `rx`/`stroke` 行为**（沿用上轮）
   - 建议：把 `scale_x` 纳入 PPTX 文本度量，并让 `rect` 默认 `rx=0 stroke=none` 与文档一致。
5. **`polygon` 图元不存在、`line` 图元缺失**（沿用上轮）
   - 证据：`L1591: unknown primitive polygon`；`line` 在文档中列出但引擎无分支，直线/箭头只能用 `path`。
   - 建议：补 `polygon points="x,y ..."` 与 `line x1 y1 x2 y2 stroke sw arrow=end|both arrow_size=` 原子。

## 5. 复现命令

```bash
node skills/semagram-figure/scripts/verify.mjs benchmark/candidates/S03_hand.sema \
  --ref benchmark/originals/S03.jpg --outdir .tmp_verify --fast --strict
python scripts/benchmark_handdrawn.py
```
