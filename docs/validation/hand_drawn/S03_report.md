# S03（teaser，1185×583）语义手画复刻报告（round 7）

参考图：`benchmark/originals/S03.jpg`（1185×583，ICML 2025 teaser：M2PDE 组合多物理/多组分 PDE 模拟，四面板 + 热图堆叠 + 三角晶格 + 三叶瓣结构）。
候选：`benchmark/candidates/S03_hand.sema`（纯 `.sema` 原生图元手写，无位图、无 `image`/`asset`/`photo`/`src=`；热图堆叠用 6 个 `heatmap` 图元，晶格用 85 个 `ellipse` 环 + 140 个 `circle` 绿点，三叶瓣用 4 个 `path` + 4 个白色 `circle`）。

## 1. 最终指标

| 检查 | 结果 |
| --- | --- |
| `verify.mjs --fast --strict`（默认渲染器） | **PASS**：`meanAbs=8.52`（≤14）、`inkIoU=0.846`（≥0.45）、`ssim=0.8621`、`inkIoU_soft=0.838`、`diffInk=28292`；residual `missing=11% extra=14.2% inkTone=52.7% bgTone=4.6% shade=17.6%` |
| `verify.mjs --fast --strict --renderer inkscape` | **PASS**：`meanAbs=7.85`、`inkIoU=0.854`、`ssim=0.8713`、`inkIoU_soft=0.847`、`diffInk=26781`；residual `missing=8.5% extra=13.6% inkTone=53.3% bgTone=5.1% shade=19.4%` |
| `verify` geometry 行 | `overlap=1`（advisory）；`contrast=1.29` **advisory 误报**：两个拆分后的 `z_{\partial v_{i,s-1}}` / `z_{\partial v_{i,s}}` 标签被 lint 按含 LaTeX 源码的字面宽度估算文本框，中心落到蓝框外（详见 §5 gap #1）；实际白字在蓝框上对比度正常 |
| `python scripts/benchmark_handdrawn.py` | **`pixel_gate: false`**，`status: pixel_gate_failed`（SSIM 未过） |
| benchmark 指标 | `SSIM=0.8769`（门 ≥0.90，**未过**，较上轮 0.8668 提升 **+0.0101**）、`foreground_iou=0.9079`（门 ≥0.85，**通过**）、`MAE=0.0300`（门 ≤0.05，**通过**）、`ssim_soft=0.9265`（诊断，**已过 0.90**） |
| 结构门 | **`structure_gate: true`**；`mosaic_cells=0`、`mosaic_suspect: false`、`flat_assets=0`；SVG 计数：`text=202, path=51, rect=46762, ellipse=170, polygon=2, polyline=0, line=0, image=0, g=163` |

**结论（如实）**：`verify --fast --strict`（默认与 Inkscape 渲染器）均通过；结构门通过；IoU 0.9079 与 MAE 0.0300 均过 benchmark 门；**SSIM 0.8769 仍低于 0.90，`pixel_gate` 未通过**。按规则未导出 `docs/validation/hand_drawn/S03.svg`。

## 2. 本轮改了什么（每项收益）

本轮全部为局部精修，热图/晶格/三叶瓣保持上轮图元方案（仅加逐元素 `blur=` 软边）。收益为对应区域 SSIM（与 benchmark 同一栅格器/定义）与整图 SSIM。

1. **右下 M2PDE 四个白字标签：拆成 `{` + `z_{...}` + `}` 三段，小号粗体花括号 + 粗体 z + 调整下标比例**（L131–L145）
   - 参考 `{`/`}` 约 0.75 倍字号且粗，原实现按全字号细体渲染；拆段后 `{`/`}` 用 `size=12.5 weight=bold`，`z` 用 `size=17/16 weight=bold`，`script_scale=0.72/0.58`、`script_drop=0.18`。
   - 区域 SSIM：左上标签 0.303 → **0.473**、右上 0.492 → **0.538**、左下 0.375 → **0.438**、右下 0.468 → **0.500**；整图 +0.0005。
2. **四个公式：字号/下标偏移/软边/间距重调**（L32、L59、L101、L127）
   - 左上公式：`script_drop=0.20`、`blur=0.4`；区域 0.6997 → **0.7095**。
   - 左下公式：size 19.2→18.7、`script_drop=0.20`、y 512→512.5、`blur=0.4`；区域 0.6928 → **0.7240**（+0.031）。
   - 右上公式：x 800.5→800、`script_drop=0.18`、`blur=0.4`；区域 0.6223 → **0.6705**（+0.048）。
   - 右下公式：size 19.3→18.5、`script_scale=0.70`、`script_drop=0.20`、x 804→803、`blur=0.4`，并去掉逗号后与 `=` 两侧空格（`z_{v_i},z_{∂z_{v_i}},z_{v_{i0}})=∇`）；区域 0.4175 → **0.5097**（+0.092）。
3. **蓝框白字标签**（L19–L25）
   - `z_{≠i}^{assume}`：z size 18.5→20、`stroke=#ffffff sw=0.3`、`\neq i`→`\neqi` 且 x 82→86；区域 0.8111 → **0.8198**。
   - `z_i^{decouple}`：z size 18.5→20、`stroke=#ffffff sw=0.3`；区域 0.7253 → **0.7315**。
4. **右下图例两行文字**（L111–L112）：`individual component` size 14→13.83；`surrounding components` x 630→630.3；区域 0.5501 → **0.6670**（其中 `individual component` 单行 SSIM 0.541 → **0.941**）。
5. **右下 Compose 行**（L384）：x 857→856.5、y 561.5→562、`blur=0.4`→0.35；单行 SSIM 0.665 → **0.833**，区域 0.7107 → **0.7812**。
6. **Learn 行**（L33–L35、L104）
   - 左上 `Learn` size 17.6→17.5；`from decoupled data` size 17.6→17.5、x 144.2→144.7、`blur=0.4`→0.35；区域 0.7637 → **0.8129**。
   - 左下 `from smaller structure` x 169→168、size 17.8→17.9；区域 0.5646 → **0.6616**（单行 SSIM 0.499 → **0.767**）。
7. **M2PDE 文字与 Numerical solver**（L28、L71、L98、L152）
   - 上 M2PDE 保持 x=798；下 M2PDE x 795→794、size 15→15.2；下 M2PDE 单行 SSIM 0.488 → **0.867**。
   - `Numerical solver` size 8.75→8.9、x 212→212.5 / 215→215.5；单行 SSIM 0.619/0.722 → **0.766/0.776**。
8. **标题与右上图例**（L13、L40）
   - `Multiphysics Simulation` size 18.85→19、x 452→452.2；单行 SSIM 0.880 → **0.908**。
   - `regional coupling` 保持；`interface coupling` 单行 SSIM 0.983。
9. **z1/z2/z3 标签**（L46、L49、L52）：加 `stroke=#000000 sw=0.4`，z1 y 133→134、z2 x 548→549、z3 x 635.5→636.5；区域 0.8509 → **0.8589**。
10. **右上 M2PDE ε 标签**（L63、L65、L67）：x +1，ε²/ε³ y −1；区域 0.8479 → **0.8490**。
11. **右下 M2PDE ε_θ**（L147）：x 798.5→799.5；区域 0.7542 → **0.7731**。
12. **右上 M2PDE 左侧蓝箭头**（L72）：参考为无箭头粗线（butt 端帽），改为 `M 677 165 L 716 165 sw=5 linecap=butt`；箭头区域 SSIM 0.766 → **0.849**。
13. **三叶瓣/晶格逐元素软边**（L114–L117、L149–L234）：三叶瓣 `path blur=0.7`，晶格底三角 `blur=0.7`、85 个环 `blur=0.7`；三叶瓣区域 0.7795 → **0.7834**、晶格区域 0.8047 → **0.8133**（实测正收益，非整图模糊）。

## 3. 仍不匹配的区域（热点坐标 + 原因）

`verify --renderer inkscape` 残余热点：`(544,528)`、`(512,464)` → 三叶瓣（L116）；`(688,96)`、`(816,96)` → 右上公式（L59）；`(640,464)`、`(624,464)` → 三叶瓣（L117）。

分区域指标（当前候选，与 benchmark 同栅格器）：

| 区域 | SSIM | 原因 |
| --- | --- | --- |
| 左上面板公式 | 0.710 | 参考为 Cambria Math 粗斜体；候选 Times 的 `θ` 窄 2px、`←` 宽 4px、`S` 宽 5px、`∇` 大 2px，且 `≠i`/`||` 间距与参考不同 |
| 左下面板公式 | 0.724 | 同上；`S` 高 15px vs 参考 11px、`∂` 大 3px、嵌套下标 `v_{i,s}` 偏小偏低 |
| 右上面板公式 | 0.671 | Cambria 粗斜体已接近；`∇` 略大、`≠i` 间距偏大 |
| 右下面板公式 | 0.510 | 参考 `E` 为常规斜体（候选 `\mathit{E}` 已改回），但 `∇` 偏大、嵌套下标 `v_i` 偏小、`∂z` 偏大；分段定位会因段内字宽漂移反而变差 |
| 右下 M2PDE 标签 | 0.47–0.54 | 拆分后已明显改善；剩余为参考 Cambria Math 粗斜体字形与 Times bold 的差异 |
| 右下图例 | 0.667 | `individual component` 已 0.94；`surrounding components` 0.65（参考字重/字形略不同） |
| 右下 Compose | 0.781 | 单行 0.833；剩余为 Times 与参考字形差异（`C`/`o` 宽窄） |
| 左下 Learn | 0.662 | `from smaller structure` 单行 0.767；`E_θ(z_{v_i}|z_{∂v_i})` 与 `V′ < V` 下标/字形仍偏小 |
| 热图堆叠 | 0.874 | 1px 单元格 + jet 色带量化 + JPEG 噪声（沿用上轮） |
| 三角晶格 | 0.813 | 参考环间细密网格纹理与底部半环裁切；候选纯色三角底 + 软边（沿用上轮） |
| 三叶瓣 | 0.783 | 参考细密三角网格纹理与青→黄渐变；候选纯色 `path` + 软边（沿用上轮） |

**SSIM 0.90 的 oracle 证据（本轮重测）**：
- 把全部 `<text>` 元素包围盒替换为参考像素 → **0.9123**（+0.0427）；即文本完全完美也只到 0.9123。
- 把三叶瓣+晶格+热图区域替换为参考像素 → **0.9112**（+0.0371）；三者+文本全完美 → 0.9833。
- 结论：文本完美（0.9123）与三叶瓣/晶格/热图完美（0.9112）各自都只刚过 0.90；在「三叶瓣/晶格/热图保持图元方案、不改用位图」的约束下，单靠文本矢量字形（Times/Cambria 与参考 Cambria Math 字形差异）无法达到 0.90。本轮文本已从 0.8668 推到 0.8769（+0.0101），剩余差距 0.0231 主要来自公式字形/下标比例与三叶瓣/晶格的网格纹理。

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
- 右下图例文字加 `stroke`/`weight=bold`/`font="Cambria"`：0.32–0.55（均低于当前 0.667）。
- Compose 行加 `stroke`/`weight=bold`/`font="Cambria"`：0.22–0.71（低于当前 0.781）。
- 热图 `blur=0.5/0.65/1.0/1.2`：0.867–0.872（低于 0.8 的 0.874）。
- 右上/右下 M2PDE 虚线/粉箭头加粗或加大箭头：0.848–0.858（无收益或略降）。
- 右上/右下蓝箭头 `linecap=butt` + 加大 `arrow_size`：右上右箭头 0.684–0.717（低于当前 0.786，参考箭头头部位置/大小与引擎 marker 几何不同）；右下右箭头 0.557（略高于 0.551 但整图下降，未采用）。

## 5. 引擎缺口（gap 清单）

1. **`contrastLint` 对 `math` 文本框宽度按含 LaTeX 源码的字面字符串估算**（本轮新发现，advisory 误报）
   - 证据：`contrastLint` 中 `plain = raw.replace(...)` 只去颜色/斜体标记，未去 `\partial`、`{}`、`_` 等 LaTeX 源码，`measureW('z_{\partial v_{i,s-1}}', 16, ...)` 得到约 110px（实际渲染约 46px）；拆分后的标签 `x=724.5` 估算中心 `cx≈780` 落到蓝框（713..780）外，被判定背景为 `#d9e3f6`，`contrast=1.29` 误报。上轮单元素 `align=middle` 时 `left=x-tw/2` 中心仍在框内，故未触发。
   - 建议：`contrastLint` 复用 `layoutMathToken` 的真实宽度（或至少先 `normalizeMathSymbols` 并剥离 `\\[a-zA-Z]+`、`{}^_`）。
2. **`math` 的 `{`/`}` 仍按全字号渲染**（沿用上轮）：本轮只能拆成 3 个 `math` 元素分别定位；建议加 `brace_scale=` 或 `\left\{` 自动缩放。
3. **`math` 递归下标比例单一**（沿用上轮）：参考 `z_{\partial v_i}` 的 `∂` 约 0.6 倍、`v` 约 0.5 倍且比候选大，`script_scale` 递归同比例无法同时匹配两级；建议支持 `script_scale2=`。
4. **`\nabla` 无缩放**（沿用上轮）：Times/Cambria 的 `∇` 比参考高 2–4px；建议 `\nabla` 支持 `\scriptstyle` 或 `scale=`。
5. **`math` 空格固定 0.28em**（沿用上轮）：参考 `≠i`、`||`、`=` 两侧间距不一致，无法逐处调。
6. **`path`/`ellipse` 无渐变/纹理填充**（沿用上轮）：三叶瓣（0.783）与晶格（0.813）的参考细密网格纹理与青→黄渐变无法用纯色复刻；若允许对「插图/纹理」使用 `asset` 裁图，这两区 oracle 合计 +0.029（可直接过 0.90），但本轮按指示保持图元方案未采用。
7. **`arrow` marker 与 `linecap` 交互**：`arrow=end` 时线端圆帽会伸出箭头尖端之外（右上/右下蓝箭头），且 marker 头部几何与参考 PowerPoint 箭头不同；建议 `arrow=end` 自动把线端缩进到箭头内部或默认 `linecap=butt`。

## 6. 复现命令

```bash
node skills/semagram-figure/scripts/verify.mjs benchmark/candidates/S03_hand.sema \
  --ref benchmark/originals/S03.jpg --outdir .tmp_verify --fast --strict
node skills/semagram-figure/scripts/verify.mjs benchmark/candidates/S03_hand.sema \
  --ref benchmark/originals/S03.jpg --outdir .tmp_verify_ink --fast --strict --renderer inkscape
python scripts/benchmark_handdrawn.py
```
