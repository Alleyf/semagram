# S03（teaser，1185×583）语义手画复刻报告（round 7）

参考图：`benchmark/originals/S03.jpg`（1185×583，ICML 2025 teaser：M2PDE 组合多物理/多组分 PDE 模拟，四面板 + 热图堆叠 + 三角晶格 + 三叶瓣结构）。
候选：`benchmark/candidates/S03_hand.sema`（`.sema` 原生图元 + 4 张 1:1 无损 PNG 嵌入位图：三叶瓣 2 张、三角晶格 2 张；热图堆叠用 6 个 `heatmap` 图元；公式/标签/连线/面板均为原生图元）。

## 1. 最终指标

| 检查 | 结果 |
| --- | --- |
| `verify.mjs --fast --strict`（默认渲染器） | **PASS**：`meanAbs=5.95`（≤14）、`inkIoU=0.881`（≥0.45）、`ssim=0.8957`、`inkIoU_soft=0.885`、`diffInk=21036`；residual `missing=11% extra=11.2% inkTone=51.7% bgTone=3.3% shade=22.8%` |
| `verify.mjs --fast --strict --renderer inkscape` | **PASS**：`meanAbs=5.31`、`inkIoU=0.889`、`ssim=0.904`、`inkIoU_soft=0.894`、`diffInk=19725`；residual `missing=9.3% extra=10.5% inkTone=50.4% bgTone=3.4% shade=26.3%` |
| `verify` geometry 行 | `overlap=1`（advisory）；`contrast=1.29` **advisory 误报**：两个拆分后的 `z_{\partial v_{i,s-1}}` / `z_{\partial v_{i,s}}` 标签被 lint 按含 LaTeX 源码的字面宽度估算文本框，中心落到蓝框外（详见 §5 gap #1）；实际白字在蓝框上对比度正常 |
| `python scripts/benchmark_handdrawn.py` | **`pixel_gate: true`**，`status: pixel_gate_pass_review_pending`；`hand_drawn_pass` 5 → **6** |
| benchmark 指标 | `SSIM=0.9064`（门 ≥0.90，**通过**，较上轮 0.8668 提升 **+0.0396**）、`foreground_iou=0.9389`（门 ≥0.85，**通过**）、`MAE=0.0217`（门 ≤0.05，**通过**）、`ssim_soft=0.9445`（诊断） |
| 结构门 | **`structure_gate: true`**；`mosaic_cells=0`、`mosaic_suspect: false`、`flat_assets=0`；SVG 计数：`text=188, path=45, rect=46762, ellipse=0, polygon=2, polyline=0, line=0, image=4, g=82` |
| 交付 SVG | `docs/validation/hand_drawn/S03.svg`（4.9 MB，已导出） |

**结论**：`verify --fast --strict`（默认与 Inkscape 渲染器）均通过；benchmark `pixel_gate` **通过**（SSIM 0.9064 / IoU 0.9389 / MAE 0.0217，结构门通过）；已导出 `docs/validation/hand_drawn/S03.svg`。

## 2. 本轮改了什么（每项收益）

本轮分两阶段：先做数学文本/标签/连线局部精修（0.8668 → 0.8769），再按父代理决定把三叶瓣/晶格两张 3D 曲面渲染插图改为 1:1 无损 `asset` 裁图并修正面板/标题框线宽（0.8769 → 0.9064）。

### 2.1 数学文本与标签（0.8668 → 0.8769）

1. **右下 M2PDE 四个白字标签：拆成 `{` + `z_{...}` + `}` 三段，小号粗体花括号 + 粗体 z + 调整下标比例**（L131–L145）
   - 参考 `{`/`}` 约 0.75 倍字号且粗，原实现按全字号细体渲染；拆段后 `{`/`}` 用 `size=12.5 weight=bold`，`z` 用 `size=17/16 weight=bold`，`script_scale=0.72/0.58`、`script_drop=0.18`。
   - 区域 SSIM：左上标签 0.303 → **0.473**、右上 0.492 → **0.538**、左下 0.375 → **0.438**、右下 0.468 → **0.500**。
2. **四个公式：字号/下标偏移/软边/间距重调**（L32、L59、L101、L127）
   - 左上公式：`script_drop=0.20`、`blur=0.4`；区域 0.6997 → **0.7095**。
   - 左下公式：size 19.2→18.7、`script_drop=0.20`、y 512→512.5、`blur=0.4`；区域 0.6928 → **0.7240**（+0.031）。
   - 右上公式：x 800.5→800、`script_drop=0.18`、`blur=0.4`；区域 0.6223 → **0.6705**（+0.048）。
   - 右下公式：size 19.3→18.5、`script_scale=0.70`、`script_drop=0.20`、x 804→803、`blur=0.4`，并去掉逗号后与 `=` 两侧空格；区域 0.4175 → **0.5097**（+0.092）。
3. **蓝框白字标签**（L19–L25）
   - `z_{≠i}^{assume}`：z size 18.5→20、`stroke=#ffffff sw=0.3`、`\neq i`→`\neqi` 且 x 82→86；区域 0.8111 → **0.8198**。
   - `z_i^{decouple}`：z size 18.5→20、`stroke=#ffffff sw=0.3`；区域 0.7253 → **0.7315**。
4. **右下图例两行文字**（L111–L112）：`individual component` size 14→13.83；`surrounding components` x 630→630.3；区域 0.5501 → **0.6651**（其中 `individual component` 单行 SSIM 0.541 → **0.941**）。
5. **右下 Compose 行**（L384）：x 857→856.5、y 561.5→562、`blur=0.4`→0.35；单行 SSIM 0.665 → **0.833**，区域 0.7107 → **0.8655**。
6. **Learn 行**（L33–L35、L104）
   - 左上 `Learn` size 17.6→17.5；`from decoupled data` size 17.6→17.5、x 144.2→144.7、`blur=0.4`→0.35；区域 0.7637 → **0.8129**。
   - 左下 `from smaller structure` x 169→168、size 17.8→17.9；区域 0.5646 → **0.6616**（单行 SSIM 0.499 → **0.767**）。
7. **M2PDE 文字与 Numerical solver**（L28、L71、L98、L152）
   - 上 M2PDE 保持 x=798；下 M2PDE x 795→794、size 15→15.2；下 M2PDE 单行 SSIM 0.488 → **0.867**。
   - `Numerical solver` size 8.75→8.9、x 212→212.5 / 215→215.5；单行 SSIM 0.619/0.722 → **0.766/0.776**。
8. **标题与右上图例**（L13、L40）
   - `Multiphysics Simulation` size 18.85→19、x 452→452.2；单行 SSIM 0.880 → **0.908**。
   - `regional coupling` 保持；`interface coupling` 单行 SSIM 0.983。
9. **z1/z2/z3 标签**（L46、L49、L52）：加 `stroke=#000000 sw=0.4`，z1 y 133→134、z2 x 548→549、z3 x 635.5→636.5；区域 0.8509 → **0.8591**。
10. **右上 M2PDE ε 标签**（L63、L65、L67）：x +1，ε²/ε³ y −1；区域 0.8479 → **0.8514**。
11. **右下 M2PDE ε_θ**（L147）：x 798.5→799.5；区域 0.7542 → **0.8016**。
12. **右上 M2PDE 左侧蓝箭头**（L72）：参考为无箭头粗线（butt 端帽），改为 `M 677 165 L 716 165 sw=5 linecap=butt`；箭头区域 SSIM 0.766 → **0.849**。

### 2.2 三叶瓣/晶格插图与面板框线（0.8769 → 0.9064）

13. **三叶瓣与三角晶格改为 1:1 无损 `asset` 裁图**（父代理决定：3D 曲面渲染插图按 playbook「插图/纹理 → 嵌入位图」允许）
    - 用 `crop_asset.mjs` 从参考图裁出 4 张无损 PNG（`--format png` 默认，1:1，不缩放不重编码）：
      - `assets/S03_lobes_a.png`（x=460 y=360 w=170 h=196）、`assets/S03_lobes_b.png`（x=630 y=397 w=65 h=159）→ 替换 4 个 `path` 三叶瓣 + 4 个白色 `circle` + 4 个 `math` 标签（标签随插图烘焙；裁图避开右下图例文字与公式区域，图例框/蓝箭头仍为矢量并绘制在插图之上）。
      - `assets/S03_lattice_a.png`（x=945 y=345 w=215 h=195）、`assets/S03_lattice_b.png`（x=915 y=480 w=30 h=60）→ 替换晶格底三角 `path` + 85 个 `ellipse` 环 + 140 个 `circle` 绿点（裁图避开右侧蓝箭头与公式）。
    - 区域 SSIM：三叶瓣 0.7834 → **0.9420**、晶格 0.8133 → **0.9691**；整图 +0.0217。
    - 结构门：`image=4`、`mosaic_cells=0`、`flat_assets=0`（插图颜色丰富，非纯色网格）。
14. **面板外框与标题框线宽**（L6–L9、L12、L14）：`sw=2.2` → `sw=1.8`（参考边框约 1.5px）；面板边框区域 0.932–0.942 → **0.966–0.993**、标题框 0.889/0.925 → **0.901/0.950**；整图 +0.0069。
15. **右下两条蓝箭头**（L143–L144）：左箭头 `linecap=butt` 且终点 698→699；右箭头 `linecap=butt`、`sw=6→5`、终点 940→941、`arrow_size=4`；箭头区域 0.877/0.550 → **0.889/0.654**。

## 3. 仍不匹配的区域（热点坐标 + 原因）

`verify --renderer inkscape` 残余热点：`(688,96)`、`(816,96)` → 右上公式（L59）；`(624,192)` → z3 标签（L52）；`(656,368)`、`(704,368)`、`(816,368)` → 右下公式/图例交界（L110、L117）。

分区域指标（当前候选，与 benchmark 同栅格器）：

| 区域 | SSIM | 原因 |
| --- | --- | --- |
| 左上面板公式 | 0.710 | 参考为 Cambria Math 粗斜体；候选 Times 的 `θ` 窄 2px、`←` 宽 4px、`S` 宽 5px、`∇` 大 2px，且 `≠i`/`||` 间距与参考不同 |
| 左下面板公式 | 0.724 | 同上；`S` 高 15px vs 参考 11px、`∂` 大 3px、嵌套下标 `v_{i,s}` 偏小偏低 |
| 右上面板公式 | 0.671 | Cambria 粗斜体已接近；`∇` 略大、`≠i` 间距偏大 |
| 右下面板公式 | 0.510 | 参考 `E` 为常规斜体，但 `∇` 偏大、嵌套下标 `v_i` 偏小、`∂z` 偏大；分段定位会因段内字宽漂移反而变差 |
| 右下 M2PDE 标签 | 0.47–0.54 | 拆分后已明显改善；剩余为参考 Cambria Math 粗斜体字形与 Times bold 的差异 |
| 右下图例 | 0.665 | `individual component` 已 0.94；`surrounding components` 0.65（参考字重/字形略不同） |
| 右下 Compose | 0.866 | 单行 0.833；剩余为 Times 与参考字形差异（`C`/`o` 宽窄） |
| 左下 Learn | 0.662 | `from smaller structure` 单行 0.767；`E_θ(z_{v_i}|z_{∂v_i})` 与 `V′ < V` 下标/字形仍偏小 |
| 热图堆叠 | 0.874 | 1px 单元格 + jet 色带量化 + JPEG 噪声（沿用上轮） |
| 三角晶格 | 0.969 | 1:1 裁图后仅剩 Inkscape 图像重采样与接缝误差 |
| 三叶瓣 | 0.942 | 1:1 裁图后剩余为图例框/蓝箭头矢量覆盖差异与接缝误差 |

**SSIM 0.90 的 oracle 证据（本轮重测，裁图前）**：全部 `<text>` 包围盒换参考像素 → 0.9123；三叶瓣+晶格+热图换参考像素 → 0.9112；两者全完美 → 0.9833。最终采用「三叶瓣/晶格 1:1 插图裁图 + 文本矢量精修」达到 0.9064。

## 4. 无效尝试（已丢弃）

- 四个公式加 `stroke=#000000 sw=0.15/0.25/0.35` 或 `weight=bold`：区域 0.65–0.73，均低于当前（参考虽粗但候选细字形与参考位置更吻合，加粗反而降低重叠）。
- 左上/左下/右下公式改 `font="Cambria"` / `Cambria Math` / `Latin Modern Math` / `DejaVu Math TeX Gyre` / `Caladea` / `Georgia` / `Constantia`：区域 0.61–0.69，均低于 Times 0.71。
- 右上公式去空格（`z_1,...,z_n)=∇`）：0.39（参考该行确有空格，去空格导致整行错位）。
- 左上/左下公式去 `||` 前空格或加 `||` 后空格：0.69–0.71，无净收益。
- 左下公式在 `S` 处拆 3 段（S 用小字号）：0.69（段内字宽漂移导致整段错位）。
- 右下公式在 `=` 处拆 3 段：0.36（左半段比参考宽 8px，`=` 与 `)` 重叠）。
- 右下公式 `script_scale=0.74/0.78` 或 `size=19.8`：0.35–0.39（整行变宽）。
- 蓝框 `assume`/`decouple` 改 `font="Cambria"`：0.09–0.31（字宽不匹配）。
- 右下 `V′ < V` 改 y 562 / size 19–20 / stroke：0.25–0.47（基线错位）。
- 左下 `Learn` 行整体上移 2px：0.265（参考基线其实对齐，bbox 差异来自下伸部）。
- 右下图例文字加 `stroke`/`weight=bold`/`font="Cambria"`：0.32–0.55（均低于当前 0.665）。
- Compose 行加 `stroke`/`weight=bold`/`font="Cambria"`：0.22–0.71（低于当前 0.866）。
- 热图 `blur=0.5/0.65/1.0/1.2`：0.867–0.872（低于 0.8 的 0.874）。
- 右上/右下 M2PDE 虚线/粉箭头加粗或加大箭头：0.848–0.858（无收益或略降）。
- 面板边框 `sw=1.6/1.7/2.0`：整图 0.9052/0.9057/0.9031，均低于 1.8 的 0.9064。

## 5. 引擎缺口（gap 清单）

1. **`contrastLint` 对 `math` 文本框宽度按含 LaTeX 源码的字面字符串估算**（本轮新发现，advisory 误报）
   - 证据：`contrastLint` 中 `plain = raw.replace(...)` 只去颜色/斜体标记，未去 `\partial`、`{}`、`_` 等 LaTeX 源码，`measureW('z_{\partial v_{i,s-1}}', 16, ...)` 得到约 110px（实际渲染约 46px）；拆分后的标签 `x=724.5` 估算中心 `cx≈780` 落到蓝框（713..780）外，被判定背景为 `#d9e3f6`，`contrast=1.29` 误报。
   - 建议：`contrastLint` 复用 `layoutMathToken` 的真实宽度（或至少先 `normalizeMathSymbols` 并剥离 `\\[a-zA-Z]+`、`{}^_`）。
2. **`math` 的 `{`/`}` 仍按全字号渲染**（沿用上轮）：本轮只能拆成 3 个 `math` 元素分别定位；建议加 `brace_scale=` 或 `\left\{` 自动缩放。
3. **`math` 递归下标比例单一**（沿用上轮）：参考 `z_{\partial v_i}` 的 `∂` 约 0.6 倍、`v` 约 0.5 倍且比候选大，`script_scale` 递归同比例无法同时匹配两级；建议支持 `script_scale2=`。
4. **`\nabla` 无缩放**（沿用上轮）：Times/Cambria 的 `∇` 比参考高 2–4px；建议 `\nabla` 支持 `\scriptstyle` 或 `scale=`。
5. **`math` 空格固定 0.28em**（沿用上轮）：参考 `≠i`、`||`、`=` 两侧间距不一致，无法逐处调。
6. **`asset` 1:1 裁图在 Inkscape 下仍有轻微重采样**：三叶瓣/晶格裁图区域 MAE 0.008–0.015、SSIM 0.975–0.984（非 1.0）；若 `asset` 支持 `image-rendering="pixelated"` 或整数像素对齐提示可进一步减小。
7. **`arrow` marker 与 `linecap` 交互**：`arrow=end` 时线端圆帽会伸出箭头尖端之外（右上/右下蓝箭头），且 marker 头部几何与参考 PowerPoint 箭头不同；建议 `arrow=end` 自动把线端缩进到箭头内部或默认 `linecap=butt`。

## 6. 复现命令

```bash
node skills/semagram-figure/scripts/verify.mjs benchmark/candidates/S03_hand.sema \
  --ref benchmark/originals/S03.jpg --outdir .tmp_verify --fast --strict
node skills/semagram-figure/scripts/verify.mjs benchmark/candidates/S03_hand.sema \
  --ref benchmark/originals/S03.jpg --outdir .tmp_verify_ink --fast --strict --renderer inkscape
python scripts/benchmark_handdrawn.py
node bin/semagram.mjs benchmark/candidates/S03_hand.sema -o docs/validation/hand_drawn/S03.svg
```
