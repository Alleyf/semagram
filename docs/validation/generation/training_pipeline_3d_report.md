# training_pipeline_3d — 从文字描述生成顶会级 3D 张量流水线总览图（round 9）

## 0. 交付与结论

| 项 | 结果 |
| --- | --- |
| 输入 | 纯文字描述（无参考图）：3D 张量训练流水线（Input Volume → Patch Embedding → Transformer Encoder → Latent Volume → Decoder → Output），`slab` 表示各阶段特征体，箭头连接；中间嵌入带行列标签的注意力热力图与 `tokens` 序列；右侧 loss–epoch 下降曲线（marker、y 刻度、轴标签）；底部三色角色图例（输入 / 编码 / 输出）；1000×460 左右、白底、无衬线、低饱和强调色、细线、圆角一致、箭头无交叉 |
| 产物 | `docs/validation/generation/training_pipeline_3d.sema`、`training_pipeline_3d.svg`（1000×460，33 KB，纯矢量）、本报告 |
| 最终 `verify --design --strict --geometry` | **PASS**（`ok=true`，`strict=true`，`mode=full`；`deliveryReady=false` 仅因未跑 `--open` PowerPoint 实测，见 §6） |
| `detail-audit` | **PASS**：`micro=17 / types=6 / textBlocks=0 / ratio=1.00` |
| `style-audit` | **0 告警**（`STYLE ok`，DSL 级与带 SVG 级均通过） |
| `geometry` | **PASS 且 clean=true**：`overlap=0 / crossings=0 / labels=0/0 / contrast=4.86`，6 项 advisory 全绿 |
| `complexity` | **PASS**：`primitives=243`（rect 94 / text 80 / polygon 32 / path 21 / line 15 / polyline 1），SVG 33 KB（上限 1500 / 800 / 1536 KB） |
| 迭代轮次 | 3 轮（首稿即过 verify 硬门；第 2 轮 style 0 告警；第 3 轮面积填充与 2× 目检收尾） |

---

## 1. Planner：结构规划（先写规划，再写 DSL）

1. **画布与网格**：1000×460，`bg=#ffffff font=arial rect_rx=0 snap=4`；外边距 24，主流水线 x=24..760，右侧 loss 面板 x=772..976，底部图例 y=396..420。
2. **信息流**：上排左→右 6 阶段（Input Volume → Patch Embedding → Transformer Encoder → Latent Volume → Decoder → Output Volume），阶段名在板上方、张量维度在板下方，5 条水平箭头连接相邻 slab，无交叉。
3. **3D 张量板**：6 个 `slab`，尺寸随分辨率变化（64×80 → 56×64 → 56×64 → 48×48 → 56×64 → 64×80），n=5/4/4/3/4/5 条切片，`tilt=0.22`；颜色按角色：输入蓝、编码青、输出琥珀。
4. **中间 inset**：x=192..592（中心 x=392 与主流水线中心对齐），左侧 `tokens` 行 p1..p6 + `Patch tokens` + 注意力公式 `A = softmax(QK^⊤/√d)`，右侧 6×6 `heatmap`（行列标签 p1..p6、colorbar 0–0.6、对角主导注意力），中间短箭头连接。
5. **右侧 loss 面板**：x=772..976，标题 `Training loss` + `sync` 图标，`curve` 6 点下降曲线（2.4→0.72，marker r=4，y 刻度 0–2.5，x 刻度 0–50），手写 `Loss`/`Epoch` 轴标与 `0.72` 终值，浅青 `poly` 面积填充 + 两条与 y 刻度对齐的虚线网格。
6. **底部图例**：y=396 分隔线，`Legend` + 3 个彩色圆点（蓝=Input volume、青=Encoding、琥珀=Output volume），严格对应描述的三色角色。
7. **字号层级（4 级）**：16（图标题）/ 14（面板标题）/ 12（阶段名、标签、刻度、图例、公式）/ 10.5（副标题、轴标题、终值标注）；步长 1.143 / 1.167 / 1.143。
8. **配色角色**：蓝 `#1d4ed8`（输入，浅底 `#dbeafe`）、青 `#0f766e`（编码，浅底 `#ccfbf1`）、琥珀 `#b45309`（输出，浅底 `#fef3c7`）；loss 曲线用青 `#0f766e`（原因见 gap #1）；中性 `#f8fafc/#cbd5e1/#e2e8f0`、墨色 `#111827/#1e293b/#334155`。
9. **圆角/线宽**：rx 3 种（2 热图格 / 4 token 芯片 / 8 面板与 inset）；作者显式线宽 2 种（1.2 面板/轴/token/网格、1.6 主流程箭头），加上原子内部 0.75/0.8（slab）、0.9（curve marker）、0.95（math 根号）、2.2（curve 折线），SVG 共 7 种；style-audit 只统计到 5 种（见 gap #7）。
10. **机制微图**：`slab`×6、`heatmap`×1、`tokens`×1、`curve`×1、`math`×7、`icon`×1 → `micro=17 / types=6`。

---

## 2. 最终门禁结果

### 2.1 `verify --design --strict --geometry`

```bash
node skills/semagram-figure/scripts/verify.mjs docs/validation/generation/training_pipeline_3d.sema \
  --design --strict --geometry --outdir .tmp_gen/training_pipeline_3d
```

```
VERIFY PASS  docs/validation/generation/training_pipeline_3d.sema
  [ ok ] compile: semagram; 1000x460
  [ ok ] pptx-audit: shapes=222 equations=7 fonts=Arial/Cambria Math
  [skip] review: skipped (no --ref)
  [ ok ] detail-audit: micro=17 types=6 textBlocks=0 ratio=1.00
  [skip] style-audit: advisory; ok (bands, panels, history, legend, ink, type, palette)
  [ ok ] geometry: overlap=0 crossings=0 labels=0/0 contrast=4.86
  [ ok ] complexity: primitives=243 (rect=94 text=80 polygon=32 path=21 line=15 polyline=1) svg=32KB; limits 1500/800/1536KB
  NOT delivery-ready: PowerPoint open test required
```

### 2.2 `figure-audit`

```
DETAIL PASS [semagram] micro=17 types=6 textBlocks=0 ratio=1.00  training_pipeline_3d.sema
  blocks: text:18 line:7 math:7 slab:6 circle:3 rect:2 path:2 tokens:1 heatmap:1 icon:1
```

- 机制微图 17 个（≥6）：`slab` 6、`math` 7、`tokens` 1、`heatmap` 1、`curve` 1、`icon` 1；类型 6 种（≥3）。
- 带文字 `rect`（textBoxes）= 0：所有文字均用独立 `text`/`math`，没有用带 `label=` 的 `rect` 堆说明框。
- 占比 `micro/(micro+card) = 1.00`（≥0.4）。

### 2.3 `style-audit`（0 告警）

```bash
node skills/semagram-figure/scripts/style-audit.mjs docs/validation/generation/training_pipeline_3d.sema
node skills/semagram-figure/scripts/style-audit.mjs docs/validation/generation/training_pipeline_3d.sema docs/validation/generation/training_pipeline_3d.svg
# 两次均输出 STYLE ok
```

| 指标 | 值 | 说明 |
| --- | --- | --- |
| warnings | 0 | `ok (bands, panels, history, legend, ink, type, palette)` |
| bands / panels / dashed / blockArrows | 0 / 0 / 0 / 0 | 无全宽带、无大色块面板、无虚线容器、无粗渐变箭头 |
| prose | 1 | 仅副标题 `Patch-based 3D transformer`（26 字符） |
| dots | 3 | 3 个图例圆点；配 `Legend` 文案 |
| medianTextPctW | 1.2% | 中位字号 12px / 1000px（阈值 ≥1.15%） |
| grayTextPct | 1% | 仅副标题、`Epoch`、`Loss` 用 `#475569`（阈值 ≤18%） |
| inkStrokePct | 94% | 结构件以 `#1e293b`/`#111827` 墨色描边为主（阈值 ≥40%） |
| fills / hueFamilies | 31 / 4 | 4 个色系（blue / cyan / yellow / orange；orange 的 4 个 fill 全部来自 marker 定义与图例点，见 gap #1；red 仅 marker `#dc2626` 1 个，不计） |
| typeSizes | 4 | 16 / 14 / 12 / 10.5（阈值 ≤7） |
| textColors | 4 | `#111827` / `#334155` / `#475569` / `#0f766e`（阈值 ≤5） |
| strokeWidths | 5 | 0.75 / 0.8 / 0.9 / 0.95 / 1.2（0.95 为 math 根号内部；style-audit 未计入 `line` 的 1.6 与 `polyline` 的 2.2，SVG 实际 7 种，见 gap #7） |
| radii | 3 | 2 / 4 / 8（阈值 ≤5） |
| nearAlign | 0 | 所有 `rect/zone/text` 的 x/y/w/h 落在 4px 网格 |

### 2.4 `geometry`（clean=true）

```bash
node bin/geometry.mjs docs/validation/generation/training_pipeline_3d.sema
```

| 项 | 值 | 判定 |
| --- | --- | --- |
| overlap | 0 | 硬门通过 |
| labelOcclusion | 0/0 | 硬门通过（无 edge 标签） |
| contrast | min=4.86，0 违例（25 条文字） | 硬门通过（最低为 `#0f766e` 终值标注；geometry 按面积填充 `poly` 包围盒计，实际在白底上约 6.5，见 gap #8） |
| crossings | 0 | advisory 通过 |
| whitespace | coverage=0.359，whitespace=0.641 | advisory 通过（0.1–0.9） |
| alignment | within=0.524，shared=0.372，medianDev=0.33，maxDev=2 | advisory 通过（≥0.5 / ≥0.3） |
| hierarchy | `[16, 14, 12, 10.5]`，steps `1.143 / 1.167 / 1.143`，monotone=true | advisory 通过 |
| palette | chromatic=6，neutral=5 | advisory 通过（≤8） |
| colorblind | protanopia 0，deuteranopia 0 | advisory 通过（ΔE ≥10） |

### 2.5 `complexity`

`primitives=243`（rect 94 / text 80 / polygon 32 / path 21 / line 15 / polyline 1），SVG 33,129 B；上限 1500 / 800 / 1536 KB，全部通过。

---

## 3. 生成过程与轮次

| 轮次 | 改动 | 结果 / 拦截项 |
| --- | --- | --- |
| **轮 1（首稿）** | 按 Planner 写出完整 `.sema`：6 个 `slab`（蓝/青/琥珀渐变）+ 5 条 `line` 箭头 + 6 个 `math` 维度标签；中间 inset（`tokens` p1..p6 + 6×6 `heatmap` 行列标签 + colorbar + 公式）；右侧 `curve`（rose `#be123c`）+ 手写轴标/终值；底部 4 项图例（含 Loss）；`snap=4`。 | `verify --design --strict --geometry` **PASS**（detail-audit `micro=17 types=6`，geometry `overlap=0 crossings=0 contrast=6.29`，complexity 242）；`style-audit` **1 条告警**：`hues=5`。目视 1× PNG：版式成立，但热图列标签偏挤、琥珀色带被拆成 yellow+orange、rose loss 曲线又引入 red 色系。 |
| **轮 2（配色 + 间距 + 图标）** | ① 琥珀色带改为全 yellow 色相（`#facc15`/`#eab308`），Output 图例点先改 `#eab308`；② 发现 style-audit 仍报 `hues=5`，根因是引擎在 `<defs>` 里为固定主题色输出箭头 marker（含 `#b45309/#d97706/#f59e0b` 三个 orange 与 `#dc2626` 一个 red），被 style-audit 计入 fills；于是把 loss 曲线从 rose 改为 teal `#0f766e`，去掉第 4 个 `Loss` 图例项，恢复描述要求的三色图例（Input/Encoding/Output），Output 图例点恢复 `#b45309`（与 STYLE_GUIDE 琥珀 token 一致）；③ 热图 w=96→108（x=448→440）、箭头 x2=428→420、h=104→112，改善行列标签间距；④ 面板图标 `graph`→`sync`。 | `style-audit` **0 告警**（`STYLE ok`）；`verify` **PASS**；geometry 硬门与 advisory 全绿。 |
| **轮 3（审美收尾）** | ① 在 loss 曲线下加浅青面积填充（`poly` alpha=0.35）；② 加两条与 y 刻度对齐的虚线网格（用 `path` 避免 `snap=4` 把 166.5/242.2 吸附到 168/244）；③ 2× 与 1× PNG 逐区目检：slab 顶面/端面、箭头、维度标签、inset 行列标签、colorbar、曲线 marker/终值/轴标、图例均无碰撞。 | 最终 `verify` **PASS**（contrast=4.86），`style-audit` 0 告警，geometry clean，complexity 243 primitives / 33 KB。 |

**审计拦截项汇总**：`style-audit` 的 `hues=5`（轮 1、轮 2，唯一告警）；geometry 的 `contrast` 因面积填充包围盒从 6.29 降到 4.86（仍 ≥4.5，未拦截）；`detail-audit`、`complexity`、geometry 硬门（overlap / labelOcclusion / contrast）全程未拦截。

---

## 4. 审美自评

- **排版**：1000×460；主流水线 6 阶段列宽 96/112/128/96/88/96、间距 24，阶段名与 slab 中心对齐，5 条箭头统一 y=172；inset 中心 x=392 与主流水线中心对齐；右侧面板与 inset 底边对齐 y=384；底部图例与标题左对齐 x=24。全部几何坐标落在 4px 网格（`nearAlign=0`）。
- **层级**：16（图标题）/ 14（面板标题）/ 12（阶段名、标签、刻度、图例、公式）/ 10.5（副标题、轴标题、终值）四级单调；阶段名 12 粗体、维度公式 12、面板标题 14 粗体、图标题 16 粗体；主次清晰。
- **配色**：蓝/青/琥珀三语义色 + 中性墨色；slab 用同色系 4–5 级明度渐变，浅顶面 + 深底条；loss 曲线用青色（与编码同色系，但位于独立面板且有标题，不混淆）；无渐变底、无阴影、无大色块面板（`panels=0`）。
- **留白**：coverage=0.359、whitespace=0.641；slab 间 48–88px 箭头通道，inset 内 12–24px 内边距，右侧面板 32px 底部留白，底部图例 40px 下边距；整体疏朗但不空。
- **不足**：① 热图行标签 p1..p6 在 16px 行高下仍偏紧（12px 字号），若降到 11px 会破坏 12/11 的 1.1 层级步长；② loss 曲线用青色而非 STYLE_GUIDE 的玫红，原因是 style-audit 的 marker 统计 bug（gap #1）；③ 3D slab 的顶面与最上层切片同色，3D 明暗对比偏弱；④ 图例右侧留白较大（图例仅占左侧约 360px）。

---

## 5. 引擎与流程 gap 清单（按对「一次出图过门禁」的影响排序）

1. **`style-audit` 把 `<defs>` 里的箭头 `<marker>` 路径计入 fills，导致 `hueFamilies` 虚高（最高影响）**：引擎为固定主题色输出 `arr_b45309` / `arr_d97706` / `arr_f59e0b` / `arr_dc2626` 等 marker，`style-audit.mjs` 的 `els` 正则匹配所有 `<rect|polygon|circle|path>`，把 marker 里的 `<path fill=...>` 也算进 fills。结果 orange 恒有 ≥3 个 fill（marker 的 `#b45309/#d97706/#f59e0b`，加 Output 图例点 `#b45309` 共 4 个），再加 amber 的 yellow 与 rose 的 red，`hueFamilies` 必然 5；本轮被迫把 loss 曲线从 rose 改为 teal、删掉第 4 个图例项（改用 teal 后 red 只剩 marker `#dc2626` 一个，<3 不计，`hueFamilies=4`：blue/cyan/yellow/orange）。**建议**：style-audit 在匹配前剥离 `<defs>...</defs>`（或 `<marker>...</marker>`）；engine 只为实际使用的 arrow 颜色输出 marker。
2. **`slab` 忽略 `stroke=`/`sw=`，内部描边写死 `theme.ink` + 0.75/0.8**：作者无法控制张量板描边颜色/粗细；内部线宽还会计入 style-audit 的 `strokeWidths`。**建议**：`slab` 支持 `stroke=`/`sw=`（默认 `theme.ink`/0.8），或暴露 `edge_sw=`；style-audit 排除原子内部描边。
3. **`curve` 内部坐标映射未文档化且写死（`ox=x+32, oy=y+h-22, pw=w-42, ph=h-32, maxV=max*1.1`），且无 `ymin/ymax`、`line_sw`、`marker_stroke`、`area`、`grid`、多序列**：本轮为了加两条与 y 刻度对齐的网格线、面积填充和 `0.72` 终值标注，只能按公式手算 6 个点的坐标。**建议**：在 `DSL_SPEC.md` 写明映射，暴露 `ymin/ymax`、`line_sw`、`marker_stroke`、`area=1`、`grid=1`、`series=`。
4. **`curve` 的 `xlabel`/`ylabel` 用 `label_size+0.5`**：`label_size=12` 时轴标变成 12.5px，凭空多出一个字号、破坏 4 级层级；本轮改用手写 `text`（10.5px）`Epoch`/`Loss`。**建议**：轴标复用 `label_size` 或新增 `axis_label_size=`。
5. **`heatmap` 行标签在行高 < `label_size*1.15` 时必然拥挤，无自动跳过/旋转/步进；colorbar 宽度（8px）、间距（8px）、标签（vhi/vlo）写死**：本轮只能把热图加高到 112px（行高 16px）、加宽到 108px（列宽 18px），并预留右侧 40px 给 colorbar 标签。**建议**：增加 `label_step=`/`label_rotate=`、行高不足自动跳过并 lint 提示；开放 `colorbar_w=`/`colorbar_ticks=`/`colorbar_title=`。
6. **`tokens` 在 `bin/geometry.mjs` 落入通用 `x/y/w/h` 分支，几何盒只覆盖第一个芯片**（`x..x+w`），不是整行 `x..x+n*(w+gap)-gap`；因此 geometry 看不到 token 行整体，也不检查芯片内文字对比度。**建议**：为 `tokens` 增加专用分支，计算整行盒并可选输出逐芯片 text box。
7. **`style-audit` 的 `strokeWidths` 只匹配 `<rect|polygon|circle|path>`，忽略 `<line>` 与 `<polyline>`，却把 math 内部根号笔画计入**：本轮 1.6px 主流程箭头（`line`）和 2.2px 曲线（`polyline`）都没被计入，而 `\sqrt` 的 0.95px 根号 `<path>` 被计入，报告 `strokeWidths=5`（0.75/0.8/0.9/0.95/1.2）而 SVG 实际有 0.75/0.8/0.9/0.95/1.2/1.6/2.2 七种。**建议**：把 `line`/`polyline` 纳入统计，并排除 math `<g data-prim="math">` 与 defs/marker 内部描边。
8. **geometry 的 contrast 用 solid 的包围盒而非真实多边形**：面积填充 `poly` 的包围盒覆盖了 `0.72` 标签，导致对比度从 6.29 降到 4.86（实际标签在白底上，对比度约 6.5）。**建议**：对 `poly` 用点在多边形内判断文字背景。
9. **geometry 的 alignment advisory 对文字估算框敏感**：`withinTolerance=0.524`（阈值 0.5）、`sharedEdgeFraction=0.372`（阈值 0.3），余量很小；文字右/上/下边由估算宽度决定，天然不在 4px 网格。**建议**：对 `text`/`math` 用锚点坐标参与对齐统计，或按元素类型给不同容差。
10. **`detail-audit` 把 `math` 计入机制微图**：本轮 7 个 `math`（6 个维度标签 + 1 个公式）贡献了 7 个 micro，实际机制微图是 6 slab + 1 heatmap + 1 tokens + 1 curve + 1 icon = 10。虽然阈值 6 仍过，但「6 个公式 + 1 个 slab」也能过 detail-audit，削弱了门禁语义。**建议**：把 `math` 从机制微图计数中拆出，或要求至少 2 种非 math 微图。
11. **缺 `legend` 原子**：图例只能 `circle`+`text` 手搭，项间距靠估算文字宽度手算。**建议**：新增 `legend items="Input volume:#1d4ed8,Encoding:#0f766e,Output volume:#b45309" x= y= size= dot_r= gap= title=`。
12. **`snap=4` 会吸附 `line` 的 `x1/y1/x2/y2`**：网格线 y=166.5/242.2 会被吸到 168/244，与 `curve` 的 y 刻度错位；本轮改用 `path`（不吸附）画网格线。**建议**：`snap` 跳过数据驱动坐标，或支持元素级 `snap=0`。
13. **`tokens` 芯片宽度统一**：`[CLS]`/`[SEP]` 等特殊 token 会溢出 28px 芯片；本轮用 `p1..p6`。**建议**：支持 `widths=` 或逐项对象。
14. **`style-audit` 的 `hueFamilies` 把中性 slate 色（`#475569`/`#cbd5e1`/`#64748b`）计入 blue/cyan 色系**（chroma 0.086–0.133 ≥ 0.08）；`fills` 只匹配 hex，忽略 heatmap 的 `rgb()` 格色（本轮 `fills=31` 低估了实际颜色数）。**建议**：提高色相统计的 chroma 阈值（≥0.12）并解析 `rgb()`。
15. **`verify` 在未加 `--open` 时始终 `deliveryReady=false`**（`NOT delivery-ready: PowerPoint open test required`），即使 `--design --strict --geometry` 全过。**建议**：在任务门禁说明中明确交付级需 `--open`，或在无 PowerPoint 环境下把该 blocker 降级为提示。

---

## 6. 诚实声明

- 未下调任何阈值、未修改 `src/`、`bin/`、`skills/`、`scripts/`、`tests/` 或 `docs/` 下其它文件；仅新增 `docs/validation/generation/training_pipeline_3d*`。
- 所有指标均来自本轮实际运行的 `verify.mjs` / `figure-audit.mjs` / `style-audit.mjs` / `bin/geometry.mjs` 输出，未伪造。
- `verify` 输出 `NOT delivery-ready: PowerPoint open test required` 是因为本轮按任务要求只跑 `--design --strict --geometry`，未加 `--open` 做 PowerPoint COM 实测；`pptx-audit` 本身已通过（`shapes=222 equations=7 fonts=Arial/Cambria Math`）。
- 无参考图，`review` 步骤按 `--design` 模式跳过；审美判断基于 3 轮 PNG 渲染（1× 与 2×）目检。
- 数据为示意性数值（6 点 loss 曲线 2.4→0.72、6×6 对角主导注意力矩阵），用于验证「按描述生成」路径的版式与机制表达能力，不代表任何真实实验结果。
