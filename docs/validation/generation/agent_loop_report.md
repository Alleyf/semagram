# agent_loop — 从文字描述直接生成顶会级系统图（round 8）

## 1. 任务与交付

- 描述：一张顶会级系统图：一个带反馈回路的智能体循环（Planner → Tool Use → Memory → Critic → 回到 Planner），中间有 token 流（tokens 原子）与一个小的注意力热力图，右侧一个性能随轮次上升的曲线（带 marker 与轴标签），底部一行图例说明三种颜色角色（规划 / 工具 / 反馈）。整体 1000×420 左右，白底、无衬线、低饱和强调色、细线、圆角一致，箭头方向清晰、无交叉。
- 路径：不看任何参考图，直接用 Semagram 原生 DSL 手写 `.sema`（未走 `mechanism.mjs` spec，原因见 gap #3/#14）。
- 交付：
  - `docs/validation/generation/agent_loop.sema`（手写原生 DSL，44 个几何原子 + 25 个 text）
  - `docs/validation/generation/agent_loop.svg`（1000×420，Arial + Cambria Math，纯矢量，0 `<image>`，21 KB）
  - `docs/validation/generation/agent_loop_report.md`（本文件）
- 分支：`gen/agent_loop-r8`（基于 `feat/round-7`）。

## 2. 最终门禁结果

命令：

```bash
node skills/semagram-figure/scripts/verify.mjs docs/validation/generation/agent_loop.sema \
  --design --strict --geometry --outdir .tmp_gen/agent_loop
```

结果：**VERIFY PASS**（`report.ok = true`，`mode = full`）

| 步骤 | 结果 | 明细 |
| --- | --- | --- |
| compile | ok | `semagram; 1000x420`，lint 0 告警 |
| pptx-audit | ok | `shapes=158 equations=1 fonts=Arial/Cambria Math` |
| review | skip | 无 `--ref`（design 模式） |
| detail-audit | ok | `micro=9 types=6 textBlocks=0 ratio=1.00` |
| style-audit | **ok（0 告警）** | `ok (bands, panels, history, legend, ink, type, palette)` |
| geometry | **ok（clean=true）** | `overlap=0 crossings=0 labels=0/0 contrast=5.02`；advisory 全绿 |
| complexity | ok | `primitives=159 (rect=79 text=46 path=20 line=12 ellipse=1 polyline=1) svg=21KB`；limits 1500/800/1536KB |

说明：`verify` 末尾提示 `NOT delivery-ready: PowerPoint open test required`，因为任务指定的门禁命令未带 `--open`；本次交付以 `--design --strict --geometry` 全通过为准，未做 PowerPoint 实开测试。

### 2.1 figure-audit（独立运行）

```text
DETAIL PASS [semagram] micro=9 types=6 textBlocks=0 ratio=1.00  agent_loop.sema
  blocks: text:25 line:7 rect:6 icon:4 circle:3 tokens:1 heatmap:1 math:1 vec:1 path:1 curve:1
```

- 微图 9 个（≥6）：`icon`×4、`tokens`×1、`heatmap`×1、`vec`×1、`math`×1、`curve`×1；类型 6 种（≥3）。
- 带文字 `rect`（textBoxes）= 0：所有文字均为独立 `text`/`math`，没有用 `label=` 的 `rect` 堆说明框。
- 占比 `micro/(micro+card) = 1.00`（≥0.4）。
- 注：`tokens` 已纳入 `RICH_DSL` 且能过 full verify 的 PPTX 导出（round 7 打磨已修）；但 `bin/geometry.mjs` 仍未展开 `tokens`（gap #2）。

### 2.2 style-audit（独立运行，带编译后 SVG）

```bash
node skills/semagram-figure/scripts/style-audit.mjs \
  docs/validation/generation/agent_loop.sema docs/validation/generation/agent_loop.svg
# STYLE ok
```

| 指标 | 值 | 阈值/说明 |
| --- | --- | --- |
| bands（全宽带） | 0 | ≤3 |
| panels（大色块圆角面板） | 0 | 0（面板白底、卡片 `#f8fafc` 近白） |
| dashed（虚线容器） | 0 | ≤6 |
| blockArrows | 0 | ≤4（数据流用细 `line`/`path`） |
| prose（解释句） | 0 | ≤2（全部名词短语） |
| dots | 3 | <6（底部图例 3 个圆点，另有 `Legend` 文案） |
| medianTextPctW | 1.15% | ≥1.15%（中位字号 11.5px / 1000px） |
| grayTextPct | 0% | ≤18% |
| inkStrokePct | 95% | ≥40% |
| fills | 19 | ≤60 |
| hueFamilies | 3 | ≤4（blue / cyan / orange） |
| typeSizes | 5 | ≤7（16 / 13.5 / 11.5 / 10 + 数学上标 7.36） |
| textColors | 4 | ≤5（`#111827` / `#334155` / `#0f766e` / `#b45309`） |
| strokeWidths | 5 | ≤6（作者 3 种：1.0 / 1.2 / 1.6；chart 内部 2.2 / 0.9） |
| radii | 3 | ≤5（8 / 6 / 4） |
| nearAlign | 0 | ≤12（全部源码坐标落在 4px 网格） |

### 2.3 geometry（L1 硬门 + advisory）

- 硬门：`overlap=0`、`crossings=0`、`labels=0/0`、`contrast` 检查 26 条文字，最小对比度 **5.02**（≥4.5），0 违例。
- 留白：`coverage=0.733`，`whitespace=0.267`（advisory 通过）。
- 对齐：`withinTolerance=0.619`、`medianDeviation=0.18`、`maxDeviation=2`、`sharedLines=31`、`sharedEdgeFraction=0.511`（advisory 通过）。
- 层级：字号 `[16, 13.5, 11.5, 10]`，步长 `[1.185, 1.174, 1.15]`，`monotone=true`（advisory 通过）。
- 配色：`chromatic=3`（`#1d4ed8` / `#0f766e` / `#b45309`）、`neutral=6`（advisory 通过）。
- 色盲：protanopia 0 对、deuteranopia 0 对（advisory 通过）。

## 3. 生成过程与轮次

共 **首稿 + 3 轮看图迭代**（4 次渲染）。首稿即通过 `verify --design --strict --geometry` 全部门禁（含全部 advisory），后续轮次全部由目视 PNG 驱动，用于修「门禁看不见」的视觉缺陷与对齐 STYLE_GUIDE 的 token 预算。

### 轮 0：读规范 → 结构规划 → 首稿

- 先读 `docs/STYLE_GUIDE.md`、`docs/DSL_SPEC.md`、`docs/ATOM_CATALOG.md`、`skills/semagram-figure/SKILL.md`，并浏览 `docs/validation/generation/*.sema` 与 `*_report.md` 的版式、配色与 gap 清单；核对 `figure-audit.mjs` 的 `RICH_DSL`、`style-audit.mjs` 与 `src/core/geometry.mjs` 的阈值。
- 结构规划（Planner）：
  1. 画布 1000×420，`snap=4`，白底 Arial；顶部 16px 图标题；左右两个等高面板（左 660×316，右 292×316，16px 外边距、16px 面板间距）；底部一行图例。
  2. 左面板 (a) Agent loop：4 张 128×64 卡片横排（Planner → Tool Use → Memory → Critic），36px 间隔放细箭头；卡片下方中央放 token 流（6 个 `tokens` 芯片）→ 短箭头 → 6×6 注意力 `heatmap`（带 colorbar）；token 下方放 `math` 公式与 6 格 `vec` 权重条；反馈回路从 Critic 底部下行、沿左面板底部与左边缘回到 Planner 左缘（琥珀色 `path`，带 `feedback` 标签），全程不穿过任何内容。
  3. 右面板 (b) Performance by round：`curve` 6 个点（42→80%）带内置 marker，手绘 y 刻度 40/60/80、y 轴标 `Success rate (%)`、x 轴标 `Round`，末点标 `80%`。
  4. 字号 4 级：16（图标题）/ 13.5（面板标题）/ 11.5（卡片标题、正文、微图标签、轴标、图例）/ 10（刻度、色条、`feedback`、`80%`）；圆角 3 种：8（面板）/ 6（卡片）/ 4（token 芯片）；线宽 3 种：1.0（刻度、vec 描边）/ 1.2（面板、卡片、token 描边）/ 1.6（全部箭头与反馈回路）；强调色 3 个：蓝 `#1d4ed8`=规划、青 `#0f766e`=工具/记忆与性能曲线、琥珀 `#b45309`=反馈；墨色描边 + 中性浅底。
  5. 机制微图：`tokens`、`heatmap`、`vec`、`math`、`curve`、`icon`×4，共 9 个 / 6 类，避免文本框堆砌。
- 首稿渲染（r1）：`verify --design --strict --geometry` **PASS**，`style-audit` 0 告警，`detail-audit` PASS，geometry 硬门与全部 advisory 通过。
- 目视 r1 PNG 发现：反馈 `path` 的左侧竖直段（x=100）从 Critic 底部直上 Planner 底部，**穿过 "Token stream" 标签与 "plan" token 芯片**；所有审计均未报出（gap #1）。

### 轮 1：反馈回路改走线（r2）

- 反馈回路改为 `M592 152 V328 H24 V120 H36`：从 Critic 底部下行 → 沿面板底部（y=328）左行 → 沿面板左缘（x=24）上行 → 右转 12px 进入 Planner 左缘（y=120），箭头指向 Planner；`feedback` 标签移到水平段中点上方（x=312, y=320）。
- 复核：`verify` PASS、`style-audit` ok、geometry clean；目视 r2 与 2× PNG 确认回路不再穿过任何文字/芯片，箭头方向清晰、无交叉。

### 轮 2：2× 细节 + STYLE_GUIDE token 收敛（r3）

2× 渲染（2000×840）逐区检查发现并修正：

- **圆角 4 → 3 种**：heatmap 格 `rx=1.5` 是第 4 种圆角（style-audit 上限 5，不会告警，但违反 STYLE_GUIDE 的 ≤3），改为 `rx=0` 方格热图。
- **作者线宽 4 → 3 种**：tokens→heatmap 短箭头 `sw=1.4` 是第 4 种，统一为 `sw=1.6`；全部箭头 `arrow_size` 统一为 5。
- **曲线刻度对齐**：`curve y=98` 被 `snap=4` 吸附到 100，`oy` 由 284 变 286，手算的 y 刻度（204/164/124）与真实值位置（206/166/126）差 2px；把 curve 放到 `y=100`，刻度线改到 206/166/126，刻度文字 208/168/128（4px 网格）。
- **轴标居中**：旋转 y 轴标 `Success rate (%)` 从 y=180 移到 y=196（绘图区垂直中心）。
- **源码 4px 网格**：卡片标题 y=118→120、`weights` y=286→284，源码与 `snap=4` 后几何一致。
- 复核：`verify` PASS、`style-audit` 0 告警、geometry clean（advisory 全绿）、lint 0。

### 轮 3：2× 分区裁图复核 + 面板标号（r4，最终稿）

- 用 2× PNG 裁出中心（token/attention/formula/weights）、右面板（curve/刻度/轴标）、顶部（卡片/箭头/图标）、底部图例四个区域逐一检查：无标签碰撞、无溢出、无箭头压字；token 芯片文字居中；热图对角线 + sink 列模式清晰；曲线 marker 与刻度对齐；图例圆点与文字垂直居中。
- 把面板标题改为 `(a) Agent loop` / `(b) Performance by round`，明确双面板结构并消除与图标题的重复。
- 最终 `verify --design --strict --geometry` PASS、`style-audit` 0 告警、`figure-audit` PASS、geometry clean。

## 4. 审美自评

- **排版**：1000×420 双面板；左面板 660×316、右面板 292×316，16px 外边距与 16px 面板间距；卡片行 y=88..152、中心微图区 y=168..288、反馈回路 y=328、面板底 y=360，垂直节奏稳定；卡片 4 等宽（128px）+ 36px 等距箭头，中心 tokens（56..384）→ 24px 箭头 → heatmap（408..504）→ colorbar（512..540），水平对齐清晰；全部源码坐标落在 4px 网格，`nearAlign=0`、`withinTolerance=0.619`、`sharedEdgeFraction=0.511`。
- **层级**：4 级单调字号 16 / 13.5 / 11.5 / 10（步长 1.185 / 1.174 / 1.15）；图标题 16 粗体 → 面板标题 13.5 粗体（带 (a)/(b)）→ 卡片标题与微图标签 11.5 粗体 → 正文/轴标 11.5 次墨色 → 刻度/色条/注释 10；中位字号 1.15% 画布宽，缩到 50% 仍能读出循环、token 流、注意力热图与性能曲线。
- **配色**：3 个低饱和强调色 + 中性墨色：蓝 `#1d4ed8`=规划（Planner 图标、图例、注意力热图色带）、青 `#0f766e`=工具/记忆（Tool Use / Memory 图标、性能曲线、`80%`）、琥珀 `#b45309`=反馈（Critic 图标、反馈回路、`feedback` 标签、图例）；卡片 `#f8fafc` 近白底 + `#1e293b` 墨色描边（墨色描边占比 95%），无渐变底、无阴影、无大色块面板（panels=0）；`chromatic=3`、`hueFamilies=3`、色盲模拟 0 冲突。
- **留白**：coverage 0.733 / whitespace 0.267；面板内边距 16–20px，卡片内边距 12px，中心微图与反馈回路之间 40px，图例与面板之间 24px；无重叠、无标签遮挡，最小对比度 5.02。
- **不足**：① 反馈回路拐角是尖角（`path` 无 `linejoin=round`，gap #8），2× 下略硬；② 注意力热图只有 colorbar 无行列标签（6×6 在 96px 下加标签会挤，语义靠 "Token stream" 与 "Attention" 标题）；③ 公式 `A = softmax(QK^⊤ / √d)` 的上标 `⊤` 在 11.5px 下偏小；④ Memory 与 Tool Use 同为青色（把记忆归入工具角色），若读者严格按图例一对一映射可能略疑惑；⑤ 右面板曲线无 y 网格线，只有 3 个刻度；⑥ 1000px 宽下正文 11.5px（双栏约 5.8pt），处于可读性下沿但高于 5pt 门槛。

## 5. 引擎与流程 gap 清单（按对「一次出图过门禁」的影响排序）

1. **geometry/lint 不检查「线穿过文字/芯片」（最高影响）**：首稿反馈 `path` 的竖直段穿过 "Token stream" 标签和 "plan" token 芯片，但 `verify --design --strict --geometry` 仍报 `overlap=0 crossings=0 labels=0/0 contrast=5.02`、lint 0 告警，全部通过；只有看 PNG 才发现。`overlap` 只比较实心节点，`crossings` 只比较边与边，文字与描边（`path`/`line`）没有相交检查。建议：在 `geometry` 增加 stroke-vs-text 检查（把 `path`/`line` 采样成折线，与 text box 求交；或至少对 `path`/`line` 的 bbox 与 text box 相交告警），并在 `lint` 里对 `path`/`line` 穿字给出提示。这是「一次出图过门禁」最大的盲区。
2. **`tokens` 在 geometry 中只展开第一个芯片**：`bin/geometry.mjs` 的 `dslAtoms` 没有 `tokens` 分支，落入通用 `x/y/w/h` 分支，box 只覆盖第一个芯片（本次 `[56,192,104,216]`，实际行宽到 384）；其余 5 个芯片不参与 overlap/coverage/alignment，6 个 token 标签也不做对比度检查（本次 `contrast.checked=26`，未含 token 文字）。建议：按 `items` 展开每个芯片的 box 与 text run（与 SVG 渲染同公式 `x + i*(w+gap)`），并让 `tokens` 的 `w` 语义在渲染器与 geometry 间一致。
3. **`curve` 缺 y 轴刻度/轴标/绘图区几何，且 `snap` 会移动绘图区**：描述要求「带 marker 与轴标签」，但 `curve` 只有 x labels 与固定 r=3 marker；`xlabel`/`ylabel` 字号是 `label_size+0.5`（会多出一个字号、破坏 4 级层级），无 y 刻度/网格；本次按内部公式 `ox=x+32, oy=y+h-22, pw=w-42, ph=h-32, maxV=max*1.1` 手算 y 刻度与轴标，且 `y=98` 被 `snap=4` 吸附到 100 导致刻度整体偏 2px。建议：`curve` 增加 `y_ticks=`/`y_labels=`/`y_label=`/`x_label=`（字号复用 `label_size`）、`marker=`/`marker_size=`，并在 IR 暴露绘图区 box；文档写明 `snap` 对 chart 原子的作用。
4. **style-audit 的 token 预算比 STYLE_GUIDE 宽松**：style-audit 允许 `radii ≤5`、`strokeWidths ≤6`、`typeSizes ≤7`，而 STYLE_GUIDE 要求圆角 ≤3、线宽 ≤3、字号 ≤4。首稿 heatmap `rx=1.5`（第 4 种圆角）与 tokens→heatmap 箭头 `sw=1.4`（第 4 种作者线宽）都不会触发 style-audit 告警，只能人工对照指南发现。建议：style-audit 增加 `--strict-tokens`（radii ≤3、作者线宽 ≤3、字号 ≤4）并在 `verify --design` 中启用，或把默认阈值对齐 STYLE_GUIDE。
5. **1000px 宽画布下 STYLE_GUIDE 字号 token 与 style-audit/lint 阈值冲突**：`medianTextPctW ≥1.15%` 要求 1000px 宽图中位字号 ≥11.5px，而指南正文 token 是 10–10.5px；lint 的「字号偏小」阈值（双栏 5pt）在 1000px 下要求字号 ≥9.92px，指南注释 token 9–9.5px 会触发 lint。本次把字号整体放大到 16 / 13.5 / 11.5 / 10（≈ 指南 ×1.11），中位 11.5px 恰好 1.15%、lint 0。建议：style-audit 的 median 阈值按 900px 参考宽归一化（`medianPx / W * 900`），或 STYLE_GUIDE 增加 1000px 列（正文 11.5–12、注释 10–10.5）。
6. **`heatmap` 色条标签格式/宽度写死，单元格圆角计入 radii 预算**：`Number(vhi.toFixed(2))` 在 vmin=0/vmax=1 时显示 "1"/"0"（不是 "1.0"/"0.0"），无 `colorbar_labels=0`/`colorbar_format=`；色条宽 8px、间距 8px 写死；热图格 `rx=1.5` 会成为第 4 种圆角（本次设 `rx=0` 才压到 3 种）。建议：开放 `colorbar_w=`/`colorbar_gap=`/`colorbar_labels=0`/`colorbar_format=`，并把图表内部圆角（heatmap cell、bars 柱）排除出 radii 预算或在指南中注明热图用 `rx=0`。
7. **图表内部线宽计入 style-audit `strokeWidths`**：curve 折线 2.2、marker 0.9、轴 1.2、vec 1.0 都被计入，SVG `strokeWidths=5`（作者只写了 1.0/1.2/1.6 三种）；若再加一种作者线宽或 `bars`（0.6）就会超 6。建议：style-audit 排除 chart 内部描边，或暴露 `curve_sw=`/`marker_sw=`/`vec_sw=`。
8. **`path` 正交折线无 `linejoin=round`**：反馈回路 `M592 152 V328 H24 V120 H36` 的 90° 拐角是尖角，`linecap=round` 只作用于端点。建议：`path`/`line` 暴露 `linejoin=round|miter`，或提供 `corner_radius=` 让反馈回路拐角圆润。
9. **`tokens` 不支持逐芯片宽度/样式**：`search` 比 `plan` 宽，但 `w=` 是整行统一；本次用 48px 统一宽度容纳最长 token。建议：`items` 支持 `{text,w,fill}` 对象或 `widths=` 列表。
10. **`vec` 无格间隙**：6 格 attention weights 连成一条渐变条，离散权重感弱；建议 `vec gap=`（延续 round 7 gap）。
11. **`icon` 内部硬编码颜色/线宽**：`checklist` 含固定绿色 `#16a34a`，`scale` 有 `fill-opacity=0.22`；本次避开 `checklist` 改用 `target`。建议：`icon mono=1` 或统一内部线宽/单色。
12. **`verify --design` 未带 `--open` 仍提示 `NOT delivery-ready: PowerPoint open test required`**：与 `report.ok=true` 并列易误读；本次按任务命令未加 `--open`，以 `--design --strict --geometry` 全通过为准。建议：design 模式区分「design gate passed；PPTX open 未测」。
13. **geometry 对齐用文字估算框、lint 文字重叠忽略 `rot`**：`withinTolerance=0.619` 通过，但文字盒的估算宽高边几乎不可能落在 4px 网格上，本次靠 6 个 rect + tokens/heatmap/vec/curve/icons 的网格边把比例拉过 0.5；lint 的旋转 y 轴标签按水平盒估算，容易误报/漏报。建议：对齐检查对 text 用锚点 x/y 而非估算盒边；lint 复用引擎 `measureW` 并处理 `rot`。

## 6. 结论

- 从纯文字描述出发，**首稿即通过 `verify --design --strict --geometry` 全部门禁**（含全部 geometry advisory）；3 轮看图迭代后最终稿 `micro=9 / types=6 / textBlocks=0 / ratio=1.00`，`style-audit` 0 告警，geometry `clean=true`（最小对比度 5.02），lint 0。
- 本轮没有审计项拦住出图；真正拦住首稿的是**目视检查**（反馈线穿字）与 **STYLE_GUIDE 的 token 预算**（圆角/线宽种类，style-audit 未按指南阈值检查）——已作为 gap #1、#4 记录。
- 未下调任何阈值，未伪造指标；剩余不足（尖角拐弯、热图无行列标签、公式上标偏小、Memory 与 Tool Use 同色、曲线无 y 网格）已在 §4 如实记录。

## 7. 复现命令

```bash
node skills/semagram-figure/scripts/verify.mjs docs/validation/generation/agent_loop.sema \
  --design --strict --geometry --outdir .tmp_gen/agent_loop
node skills/semagram-figure/scripts/figure-audit.mjs docs/validation/generation/agent_loop.sema
node skills/semagram-figure/scripts/style-audit.mjs \
  docs/validation/generation/agent_loop.sema docs/validation/generation/agent_loop.svg
node skills/semagram-figure/scripts/compile.mjs docs/validation/generation/agent_loop.sema \
  -o docs/validation/generation/agent_loop.svg --png .tmp_gen/agent_loop/final.png
```
