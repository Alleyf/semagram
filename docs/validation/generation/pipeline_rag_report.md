# pipeline_rag — 从文字描述生成顶会级流水线图（round 6）

## 1. 任务与交付

- 描述：4 阶段检索增强生成（RAG）方法流水线图：Query Encoder → Retriever（向量索引 + Top-k 文档）→ Reranker → Generator（带引用输出），带检索分数条形图/热力图微图与 token 序列，双栏宽约 900×260。
- 路径：不看任何参考图，直接用 Semagram 原生 DSL 手写 `.sema`（未走 `mechanism.mjs` spec，原因见 gap #10）。
- 交付：
  - `docs/validation/generation/pipeline_rag.sema`
  - `docs/validation/generation/pipeline_rag.svg`（900×260，Arial + Cambria Math，纯矢量）
  - `docs/validation/generation/pipeline_rag_report.md`（本文件）
- 分支：`gen/pipeline_rag-r6`（基于 `feat/round-6`，commit 见文末）。

## 2. 最终门禁结果

命令：

```bash
node skills/semagram-figure/scripts/verify.mjs docs/validation/generation/pipeline_rag.sema \
  --design --strict --geometry --outdir .tmp_gen/pipeline_rag
```

结果：**VERIFY PASS**（`report.ok = true`）

| 步骤 | 结果 | 明细 |
| --- | --- | --- |
| compile | ok | `semagram; 900x260`，lint 0 告警 |
| pptx-audit | ok | `shapes=155 equations=10 fonts=Arial/Cambria Math` |
| review | skip | 无 `--ref`（design 模式） |
| detail-audit | ok | `micro=16 types=5 textBlocks=0 ratio=1.00` |
| style-audit | advisory ok | `ok (bands, panels, history, legend, ink, type, palette)` |
| geometry | ok | `overlap=0 crossings=0 labels=0/0 contrast=4.86`；advisory：`alignment, palette, colorblind` |

说明：`verify` 末尾提示 `NOT delivery-ready: PowerPoint open test required`，因为任务指定的门禁命令未带 `--open`；本次交付以 `--design --strict --geometry` 全通过为准，未做 PowerPoint 实开测试。

### 2.1 figure-audit（独立运行）

```text
DETAIL PASS [semagram] micro=16 types=5 textBlocks=0 ratio=1.00  pipeline_rag.sema
  blocks: text:32 rect:25 line:11 math:10 zone:4 circle:4 vec:2 bars:2 heatmap:1 icon:1
```

- 微图 16 个（≥6）：`math` 10、`vec` 2、`bars` 2、`heatmap` 1、`icon` 1；类型 5 种（≥3）。
- 带文字 `rect`（textBoxes）= 0：所有文字均用独立 `text`/`math`，没有用带 `label=` 的 `rect` 堆说明框。
- 占比 `micro/(micro+card) = 1.00`（≥0.4）。

### 2.2 style-audit（独立运行）

```text
STYLE ok
```

| 指标 | 值 | 阈值/说明 |
| --- | --- | --- |
| bands（全宽带） | 0 | ≤3 |
| panels（大色块圆角面板） | 0 | 0 |
| dashed（虚线容器） | 4 | ≤6（4 个阶段 zone） |
| blockArrows | 0 | ≤4（数据流用细 `line` 箭头） |
| prose（解释句） | 0 | ≤2 |
| dots | 4 | <6，无需图例 |
| medianTextPctW | 1.17% | ≥1.15% |
| grayTextPct | 5% | ≤18% |
| inkStrokePct | 98% | ≥40% |
| fills | 28 | ≤60 |
| hueFamilies | 4 | ≤4（rose / blue / amber / teal） |

### 2.3 geometry（L1 硬门 + advisory）

- 硬门：`overlap=0`、`crossings=0`、`labels=0/0`、`contrast` 检查 42 条文字，最小对比度 **4.86**（≥4.5），0 违例。
- 留白：`coverage=0.843`，`whitespace=0.157`（advisory 通过）。
- 层级：字号 `[13.5, 12, 10.5]`，步长 `[1.125, 1.143]`，`monotone=true`（advisory 通过）。
- 对齐：`withinTolerance=0.315`、`sharedEdgeFraction=0.485`（advisory 未过；原因见 §4 与 gap #1）。
- 配色：`chromatic=12`（>8，advisory 未过；深色墨线被计入彩色，见 gap #9）。
- 色盲：protanopia 3 对、deuteranopia 4 对（advisory 未过；均为低饱和阶段底色，不是数据编码，见 gap #8）。

## 3. 生成过程与轮次

共 **3 轮成图迭代**（首稿 + 2 轮精修），首稿即通过 `verify --design --strict --geometry`；后续轮次用于修 lint、语义一致性与审美。

### 轮 0：读规范 → 首稿

- 先读 `skills/semagram-figure/SKILL.md`、`docs/DSL_SPEC.md`、`docs/ATOM_CATALOG.md`、`docs/REPLICATION_PLAYBOOK.md`、`references/design-taste.md`、`references/mechanism-spec.md`、`references/dsl-cheatsheet.md`，并核对 `figure-audit.mjs` 的 `RICH_DSL`、`style-audit.mjs` 与 `src/core/geometry.mjs` 的硬门/阈值。
- 直接手写 900×260 DSL：4 个等高虚线 `zone`（150/256/176/240 px，18 px 间隔），跨阶段箭头统一在 y=155；每阶段一个机制微图组：
  - Query Encoder：3 个 query token 胶囊 → Encoder 模块 → 6 格 rose 渐变 `vec` + `q = E(Q) ∈ ℝ^d`。
  - Retriever：5×6 `heatmap` 向量索引 + 6 格 query `vec` + 5 柱 `bars` 检索分数（含 0.5 阈值虚线）+ 3 张 Top-k 文档卡（`d_1,d_2,d_3`）+ `s_i = ⟨q, d_i⟩`。
  - Reranker：Cross-Encoder 模块 → 3 柱 `bars` 重排分数（`d2,d1,d3`）+ `s_i = f_θ(q, d_i)`。
  - Generator：4 个 context token 胶囊 → Generator 模块（chat 图标）→ Answer 卡（两行答案 + 彩色引用 `[1][2]` + `d2/d1` 引用 chip）+ `y = G(q, C)`。
- 首轮 `compile.mjs`：1 条 lint 告警（富文本 `{#0f766e:[1]}` 的原始标记被计入宽度，误报与 `d1` chip 重叠）。
- 首轮 `verify --design --strict --geometry`：**PASS**（`micro=15 types=5 textBlocks=0 ratio=1.00`，style ok，geometry 硬门全过；advisory：alignment/hierarchy/palette/colorblind）。

### 轮 1：lint 修复 + 层级/编号

- 看 900×260 PNG 后：
  - 把阶段标题前的 3×12 色条改为 1–4 编号圆徽章（白字 + 阶段主色），增强流水线阅读顺序。
  - 把 `infection {#0f766e:[1]}{#0f766e:[2]}.` 拆成 `infection` + 独立 `[1][2].` 两个 `text`，消除 lint 误报。
  - 字号层级改为 13.5（标题）/ 12（模块与公式）/ 10.5（正文与标签）；去掉 `bars labels=`（内部 10px 灰字），改为自绘 10.5px 墨色 x 标签，使 geometry `hierarchy` 变为单调（`[13.5,12,10.5]`，步长 1.125/1.143）。
- 复核：PASS；`style-audit` 中位字号 1.17%W、灰字 5%、墨色描边 98%。

### 轮 2：语义一致性 + 机制细节

- 渲染 2× PNG 检查细节，发现：
  - 检索分数阈值线画在 0.5，但第 4 根柱是 0.55，阈值没有把 Top-3（0.91/0.84/0.72）与其余两根分开；改为 **τ=0.65**，加 `τ` 标注，后两根柱统一灰色，Top-3 用蓝色阶。
  - 热力图第 2 行（d2）原本最深，与检索分数 d1>d2>d3 及重排 d2 升到第一的叙事不一致；交换第 1/2 行，使 d1 最深、d2 次之、d3 第三。
  - Reranker 公式基线从 y=216 调到 y=226，与 Retriever/Generator 底部公式对齐。
- 最终复核：PASS（`micro=16 types=5`，`equations=10`，geometry 硬门全过）。

## 4. 审美自评

- **排版**：4 个等高阶段容器 + 18 px 间隔 + 统一 y=155 跨阶段箭头，左到右阅读路径清晰；阶段内“输入 token → 模块 → 微图/输出 → 公式”自上而下，模块圆角 6 px、token 4 px、zone 10 px，圆角层级一致。Retriever 最宽（索引 + 分数条 + 文档卡），Query Encoder 最窄，宽度按内容分配而非等分。
- **层级**：13.5 粗体阶段标题 + 编号徽章；12 粗体模块名与公式；10.5 正文/标签；9.5 仅用于 `bars` 内部数值。三级单调字号（geometry `hierarchy=true`），中位字号 1.17%W。
- **配色**：4 个语义色系全图一致——rose=query/阈值，blue=检索与索引，amber=重排，teal=生成；粉彩填充 + 深墨描边（`#1e293b`/`#334155`），墨色描边占比 98%，28 个填充色，4 个色系。没有渐变底、阴影、大色块面板。
- **留白**：覆盖率 0.843、留白 0.157；各阶段底部公式对齐（Stage 2/3/4 均在 y=226），Stage 1 因多一行“dense query vector”公式在 y=206。Stage 1 底部留白略多，但内容已填到 y=206，不显空。
- **不足**：① 对齐 advisory 未过（居中文字框与手调坐标不在 4 px 网格上）；② 配色 advisory 未过（深墨描边被计入 chromatic）；③ 色盲 advisory 未过（rose/teal 粉彩阶段底色在红/绿色盲下接近，但它们是阶段底色而非数据编码，且有文字标签）；④ Stage 1 模块无图标而 Stage 4 有 chat 图标，略有不对称（为不挤压 118 px 模块文字而取舍）。

## 5. 引擎与流程 gap 清单（按对“一次出图过门禁”的影响排序）

1. **缺自动布局/网格吸附**：手写坐标难以落在 4 px 网格上，且居中文字框的估算宽度让 geometry `alignment` 很难达标（本次 `withinTolerance=0.315`）。建议：canvas 增加 `snap=4` 或 `align` 工具，把元素锚点/宽高吸附到网格；或 geometry 对齐检查改用元素锚点坐标而非估算文字框边缘。
2. **富文本标记污染 lint 宽度估算**：`{#0f766e:[1]}` 被 lint 按原始字符串计宽，误报与邻近 chip 重叠，只能拆成多个 `text`。建议：lint 复用渲染器的富文本剥离逻辑再估宽。
3. **`bars`/`curve`/`heatmap` 内部字号与颜色写死**：`bars` 数值标签固定 9.5px、x 标签固定 10px `theme.muted`；`heatmap` 标签 9.5px `theme.muted`。这会引入额外字号（破坏 `hierarchy` advisory）、拉低中位字号、增加灰字占比，且无法按图调整。建议：开放 `value_size=`、`label_size=`、`label_color=`、`value_color=`、`axis_color=`，并支持 `value_labels=0` 隐藏数值标签。
4. **缺横向条形图**：重排分数/Top-k 分数天然适合横向条，但 `bars` 只有纵向。建议：`bars dir=h`（标签在左、条向右延伸）。
5. **DSL 缺 `tokens` 微图**：`tokens` 只在 mechanism spec 里有，手写 DSL 只能用 `rect`+`text` 拼 token 胶囊；这些 `rect` 不计入 rich 微图，若用 `label=` 还会被算成 textBox。建议：把 `tokens`（items/gap/tone/separator）提升为 DSL 图元并纳入 `RICH_DSL`。
6. **`bars` 缺阈值/参考线与绘图区几何**：本次 τ=0.65 的虚线位置是按 `bars` 内部公式（`ox=x+28, oy=y+h-22, pw=w-36, ph=h-32, maxV=max*1.12`）手算的，改数值就要重算。建议：`bars threshold=0.65 threshold_label="τ"`，或在 IR 中暴露绘图区坐标。
7. **跨容器连线仍需手写坐标**：阶段间箭头是固定 y=155 的 `line`，内容移动就要手改；`edge` 只支持节点 ID，`zone` 不作为可连接节点。建议：支持 `line x1=z1.r y1=z2.cy` 这类相对锚点，或 `edge z1 -> z2`。
8. **色盲 advisory 对非数据底色误报**：rose/teal 粉彩阶段底色在 protanopia/deuteranopia 下 ΔE 低，被 geometry 报出，但它们不是数据编码。建议：只对同一图表/图例内的数据填充做色盲对比，或提供 `role=decor` 排除标记。
9. **配色 advisory 把深墨描边计入 chromatic**：`#1e293b`/`#334155`/`#0f172a` 的 chroma 约 0.09–0.13，超过 0.08 阈值，导致 `chromatic=12 > 8`。建议：把低彩度深色（chroma<0.15 且亮度<0.35）归为中性墨色，或对描边单独计数。
10. **mechanism spec 不适合紧凑横向流水线**：spec 的面板横向排布、块纵向堆叠，难以表达 900×260 的四阶段横向流水线 + 每阶段内并排微图；手写 DSL 更快。建议：spec 增加 `layout:"pipeline"` 或 `row` 块（并排微图）与固定画布高度支持。
11. **新 worktree 缺 `semagram.html`**：`compile.mjs`/`bin/semagram.mjs` 直接报 `Missing semagram.html (a build artifact). Run "npm run build" first.`，需要额外构建步骤。建议：缺失时自动回退到 `src/core/engine.js` 或自动触发构建。
12. **`math` 缺 `\top`、`\mid`**：内积只能写 `\langle q, d_i \rangle`，条件概率的 `\mid` 不支持。建议：补充 `\top`、`\mid`、`\prime` 等常用命令。
13. **style-audit 与 design-taste 对 zone 描边有张力**：design-taste 建议 zone 描边取段主色，但 style-audit 的 `inkOutline≥40%` 偏好深墨描边。本次用深墨虚线 zone + 彩色编号徽章折中。建议：style-audit 把虚线 zone 框排除出 `inkOutline` 分母，或在文档中明确该取舍。

## 6. 结论

- 从纯文字描述出发，**首稿即通过 `verify --design --strict --geometry` 全部门禁**；3 轮迭代后 `micro=16 / types=5 / textBlocks=0 / ratio=1.00`，`style-audit` 无告警，geometry 硬门全过（最小对比度 4.86）。
- 未下调任何阈值，未伪造指标；剩余 3 条 geometry advisory（alignment/palette/colorblind）已逐条解释，均不影响门禁与可读性。

---

## Round 7 polish（round 7 打磨）

### 改动摘要

- **4px 网格 + `snap=4`**：画布加 `snap=4`，所有 `rect/zone/text/math/vec/heatmap/bars/icon` 的 x/y/w/h 与文本基线落在 4px 网格；`text` 改用 `align=start`（x 落在网格）或 `align=middle`（x 落在网格），消除 style-audit 的 34 处 `nearAlign`。
- **配色收敛**：粉彩填充改为中性浅底 `#f1f5f9` / `#f8fafc`，语义色只用于描边、徽章、柱/热图/向量；全图仅 4 个彩色（rose `#be123c`、blue `#1d4ed8`、amber `#b45309`、teal `#0f766e`），CVD 最小 ΔE=17.5，`colorblind=0`；文字颜色收敛为 5 种（`#111827` / `#334155` / `#ffffff` / `#0f766e` / `#be123c`）。
- **线宽/圆角统一**：线宽只用 `1.0`（细线/容器/芯片）与 `1.5`（模块/卡片/箭头），加上引擎内部 `bars 0.6`、`vec 0.95`、`icon 1.7`，共 5 种；圆角统一为 `2`（热图格/文档行）、`6`（芯片/模块/卡片）、`10`（阶段容器），共 3 种。
- **机制细节**：检索分数从 5 柱改为 4 柱（0.91/0.84/0.72/0.31）并加宽到 140px，避免 10.5px 数值标签互相重叠，同时让 τ=0.65 阈值线清晰分开 Top-3 与第 4 根柱；热图加 `ylabels="d1..d5"`；Stage 3 柱宽 156px、x 标签居中到柱心；Stage 1/2 的 `vec` 加高。
- **`tokens` 图元尝试**：先用 round 7 新增的 `tokens` 原子画 token 行，SVG/PNG 正常，但 `verify` 的 native PPTX 导出报 `tokens: no native geometry`（见 gap #1），只能回退为 `rect + text` 芯片；`tokens` 的 `w` 在 geometry 里也被当作整行宽度，计量不准。

### 最终门禁结果

命令：

```bash
node skills/semagram-figure/scripts/verify.mjs docs/validation/generation/pipeline_rag.sema \
  --design --strict --geometry --outdir .tmp_gen/pipeline_rag
```

结果：**VERIFY PASS**（`report.ok = true`）

| 步骤 | 结果 | 明细 |
| --- | --- | --- |
| compile | ok | `semagram; 900x260`，lint 0 告警 |
| pptx-audit | ok | `shapes=156 equations=10 fonts=Arial/Cambria Math` |
| detail-audit | ok | `micro=16 types=5 textBlocks=0 ratio=1.00` |
| style-audit | **ok（0 告警）** | `medianTextPctW=1.17`、`grayTextPct=5`、`inkStrokePct=68`、`fills=24`、`hueFamilies=3`、`typeSizes=4`、`textColors=5`、`strokeWidths=5`、`radii=3`、`nearAlign=0` |
| geometry | **ok（clean=true）** | `overlap=0 crossings=0 labels=0/0 contrast=5`；`whitespace=0.137`；`alignment within=0.614 shared=0.58`；`hierarchy [13.5,12,10.5] monotone`；`palette chromatic=4 neutral=7`；`colorblind=0`；advisory 全绿 |

### 看图迭代（3 轮）

1. **轮 1（结构重排）**：中性浅底 + 语义色描边；4px 网格 + `snap=4`；`tokens` 原子画 token 行。结果：style-audit 0 告警、geometry clean，但 `verify` 编译失败（`tokens: no native geometry`）。
2. **轮 2（回退 tokens + 源坐标对齐）**：`tokens` 改为 `rect + text` 芯片；style-audit 报 `nearAlign=13`（`snap=4` 只作用于编译后几何，style-audit 读源码），把源码里 `y=62/170/178/182/194`、`x=74/118/730/846` 等改为 4 的倍数（与 snap 后坐标一致，渲染不变），`nearAlign=0`。
3. **轮 3（2× 细节）**：2× PNG 发现检索分数 5 柱的 10.5px 数值标签互相重叠；改为 4 柱 + 宽 140px，τ 线仍清晰分开 Top-3 与 0.31；同时加高 Stage 1/2 的 `vec`、把 Stage 3 柱宽调到 156px 让 d2/d1/d3 标签落在柱心。最终 `verify` PASS、geometry clean、style 0 告警。

### 本轮新增 gap

1. **`tokens` 原子缺 native PPTX 几何**（阻断）：round 7 只加了 SVG 渲染分支，`shared` 集合与 native 导出 switch 都没有 `tokens`，`verify` 直接报 `tokens: no native geometry`。任何用 `tokens` 的图都无法过 `verify --design --strict`。建议把 `tokens` 加入 `shared`（走 SVG fragment 路径）或在 native 导出里展开为 rect+text。
2. **`tokens` 不在 `figure-audit` 的 `RICH_DSL`**：即使 native 导出修好，手写 `.sema` 里的 `tokens` 也不计入微图。建议加入 `RICH_DSL`。
3. **`snap=4` 与 style-audit `nearAlign` 口径不一致**：style-audit 读源码 x/y/w/h，不读编译后几何；`snap=4` 已把几何吸附到网格，但源码非 4 倍数仍报 nearAlign。建议 style-audit 复用编译后原子，或对源码应用 canvas snap。
4. **`bars` 数值标签在窄柱下重叠**：5 柱/136px 时 10.5px 数值标签互相压住；没有 `value_labels=0` 或自动隐藏/旋转。建议加 `value_labels=0`、`value_format=`，或在 `step < label width` 时自动缩小/隐藏。
5. **`heatmap` 的 `ylabels` 固定在 `x-4`**：热图左移时 y 标签可能越出容器；`xlabels` 在 `pad=0` 时会画到 `y+h` 之外。建议 `pad` 自动为轴标签预留，或提供 `label_pad=`。
6. **`icon` 内部线宽污染 style-audit `strokeWidths`**：`cpu` 图标带 1.8/2、`lightning` 1.7，叠加 `bars 0.6`、`vec 0.95` 后很容易超过 6 种；本次把 `cpu` 换成 `target` 才压到 6。建议 style-audit 排除图标内部描边，或统一图标线宽。
