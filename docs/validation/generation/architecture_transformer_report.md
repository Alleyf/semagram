# architecture_transformer — 从文字描述生成顶会级 Transformer Block 架构图（round 7）

## 1. 任务与交付

- 描述：一个 Transformer Block 架构图：底部输入 token 序列（`tokens` 芯片）→ Embedding 矩阵（小 heatmap）→ Multi-Head Attention（含一个 6×6 注意力热图 + 带 colorbar）→ Add & Norm → FFN（两层 MLP 节点 + 激活）→ Add & Norm → 输出 token；左侧两条残差连接箭头；右侧一个小 loss 曲线；双栏宽（约 900×360）。
- 路径：不看任何参考图，直接用 Semagram 原生 DSL 手写 `.sema`（未走 `mechanism.mjs` spec，原因见 gap #12）。
- 交付：
  - `docs/validation/generation/architecture_transformer.sema`
  - `docs/validation/generation/architecture_transformer.svg`（900×360，Arial + Cambria Math，纯矢量）
  - `docs/validation/generation/architecture_transformer_report.md`（本文件）
- 分支：`gen/architecture_transformer-r6`（基于 `feat/round-7`，commit 见文末）。

## 2. 最终门禁结果

命令：

```bash
node skills/semagram-figure/scripts/verify.mjs docs/validation/generation/architecture_transformer.sema \
  --design --strict --geometry --outdir .tmp_gen/architecture_transformer
```

结果：**VERIFY PASS**（`report.ok = true`）

| 步骤 | 结果 | 明细 |
| --- | --- | --- |
| compile | ok | `semagram; 900x360`，`--lint` 0 告警 |
| pptx-audit | ok | `shapes=250 equations=7 fonts=Arial/Cambria Math` |
| review | skip | 无 `--ref`（design 模式） |
| detail-audit | ok | `micro=11 types=4 textBlocks=0 ratio=1.00` |
| style-audit | advisory ok | `ok (bands, panels, history, legend, ink, type, palette)`，0 告警 |
| geometry | ok | `overlap=0 crossings=0 labels=0/0 contrast=5.02`；advisory 全部通过 |

说明：`verify` 末尾提示 `NOT delivery-ready: PowerPoint open test required`，因为任务指定的门禁命令未带 `--open`；本次交付以 `--design --strict --geometry` 全通过为准，未做 PowerPoint 实开测试。

### 2.1 figure-audit（独立运行）

```text
DETAIL PASS [semagram] micro=11 types=4 textBlocks=0 ratio=1.00  architecture_transformer.sema
  blocks: line:37 text:31 rect:18 circle:17 math:7 heatmap:2 path:2 curve:1 vec:1
```

- 微图 11 个（≥6）：`math` 7、`heatmap` 2、`curve` 1、`vec` 1；类型 4 种（≥3）。
- 带文字 `rect`（textBoxes）= 0：所有文字均用独立 `text`/`math`，没有用带 `label=` 的 `rect` 堆说明框。
- 占比 `micro/(micro+card) = 1.00`（≥0.4）。
- 注：最终稿未使用 `tokens` 原子（原因见 gap #1），token 行由 12 个 `rect`+`text` 芯片手写；`tokens` 目前也不在 `figure-audit.mjs` 的 `RICH_DSL` 中（gap #2）。

### 2.2 style-audit（独立运行）

```text
STYLE ok
```

| 指标 | 值 | 阈值/说明 |
| --- | --- | --- |
| bands（全宽带） | 0 | ≤3 |
| panels（大色块圆角面板） | 0 | 0（模块卡均为白底 + 墨色描边） |
| dashed（虚线容器） | 0 | ≤6（仅右侧分隔线用 `line dash`，不计入） |
| blockArrows | 0 | ≤4（数据流用细 `line` 箭头） |
| prose（解释句） | 0 | ≤2 |
| dots | 17 | ≥6，但已有 `Query` 图例文案，不告警 |
| medianTextPctW | 1.17% | ≥1.15% |
| grayTextPct | 0% | ≤18% |
| inkStrokePct | 95% | ≥40% |
| fills | 25 | ≤60 |
| hueFamilies | 4 | ≤4（blue / cyan / yellow / orange；琥珀在色相上拆成 yellow+orange） |
| typeSizes | 5 | ≤7（16 / 14 / 12 / 10.5 + 数学下标 7.68） |
| textColors | 4 | ≤5（#111827 / #334155 / #0f766e / #b45309） |
| strokeWidths | 6 | ≤6（0.9 / 1.0 / 1.2 / 1.4 / 1.6 / 2.2） |
| radii | 3 | ≤5（4 / 6 / 8） |
| nearAlign | 0 | ≤12（全部坐标落在 4px 网格） |

### 2.3 geometry（L1 硬门 + advisory）

- 硬门：`overlap=0`、`crossings=0`、`labels=0/0`、`contrast` 检查全部文字，最小对比度 **5.02**（≥4.5），0 违例。
- 留白：`coverage=0.533`，`whitespace=0.467`（advisory 通过）。
- 对齐：`withinTolerance=0.627`、`medianDeviation=0`、`maxDeviation=2`、`sharedLines=68`、`sharedEdgeFraction=0.665`（advisory 通过）。
- 层级：字号 `[16, 14, 12, 10.5]`，步长 `[1.143, 1.167, 1.143]`，`monotone=true`（advisory 通过）。
- 配色：`chromatic=7`（≤8）、`neutral=4`（advisory 通过）。
- 色盲：protanopia 0 对、deuteranopia 0 对（advisory 通过）。

## 3. 生成过程与轮次

共 **3 轮成图迭代**（首稿 + 2 轮精修），首稿即完成视觉设计，但被 `tokens` 原生几何缺口拦在 compile；第 1 轮修通门禁并解决标签重叠，第 2 轮做 2× 目视精修与语义打磨。

### 轮 0：读规范 → 首稿

- 先读 `skills/semagram-figure/SKILL.md`、`docs/DSL_SPEC.md`、`docs/ATOM_CATALOG.md`、`docs/REPLICATION_PLAYBOOK.md`、`references/design-taste.md`、`references/mechanism-spec.md`，并核对 `figure-audit.mjs` 的 `RICH_DSL`、`style-audit.mjs` 与 `src/core/geometry.mjs` 的硬门/阈值。
- 直接手写 900×360 DSL：底部输入 token 行 → Embedding 卡（6×8 小 heatmap + `E ∈ ℝ^{n×d}`）→ Multi-Head Attention 卡（6×6 注意力 heatmap + colorbar + `softmax(QK^⊤/√d_k)V` + 8 格 query `vec`）→ Add & Norm → FFN 卡（4-5-4 MLP 节点 + GELU 激活 + `W_2 σ(W_1 x)`）→ Add & Norm → 顶部输出 token 行；左侧两条琥珀色残差折线箭头；右侧 `Training loss` 曲线 + 公式 + 残差图例；`x=620` 虚线分隔主图与右侧 inset。
- 首轮 `compile.mjs` 成功渲染 SVG/PNG，但 `verify --design --strict --geometry` **FAIL**：
  - `[FAIL] compile: L19 tokens: no native geometry; L101 tokens: no native geometry`（`tokens` 原子在 PPTX 原生导出中缺分支）。
- 目视首稿 PNG 发现：
  - 6×6 注意力 heatmap 的 `ylabels="q1..q6"` 在 8.33px 行高下与 10.5px 字号重叠；
  - `style-audit` 告警 `typeSizes=9`（`curve` 的 xlabel/ylabel 用 `label_size+0.5=11`；`\sum`/`\sqrt` 产生 17.8/11.04/7.44/7.0656 等数学内部字号）与 `strokeWidths=7`（MLP 连线 0.8、vec 0.95、残差圆点默认 1.5 等）。

### 轮 1：修通门禁 + 可读性

- **绕过 `tokens` 原生几何缺口**：把输入/输出 token 行改为 12 个 `rect`+`text` 芯片（`w=48 h=24 gap=8 rx=4`，x=168..496，中心 x=332），视觉与 `tokens` 原子一致；同时把 `tokens` 缺口记入 gap #1/#2。
- **注意力热图**：去掉 `xlabels`/`ylabels`，heatmap 改为 `64×64`、`pad=0`、`colorbar=1`，保留 `Query` 旋转标签；6×6 格子 10.67px，不再重叠。
- **loss 曲线**：去掉 `curve` 的 `xlabel`/`ylabel`（避免 11px 字号），改用手写 `text`（10.5px）"steps"/"loss"。
- **FFN MLP**：节点半径 3.5→4，连线统一 `sw=1.0`；残差圆点显式 `sw=1.0`；`vec` 显式 `sw=1.0`。
- **数学公式**：`\sum`/`\sqrt` 改为 Unicode `∑`/`√`（`L = -∑_{t} log p(y_t | x)`、`softmax(QK^{⊤}/√d_k)V`），避免数学内部字号把 `typeSizes` 推到 9；`E ∈ ℝ^{n × d}` 用 Unicode `∈`/`×`。
- 复核：`verify --design --strict --geometry` **PASS**；`style-audit` 0 告警；geometry 硬门与全部 advisory 通过。

### 轮 2：2× 目视精修 + 语义打磨

- 用 `compile.mjs --scale 2` 渲染 1800×720 PNG 逐区检查：
  - 残差箭头在 Embedding→MHA、Add&Norm→FFN 的间隙取点（y=256 / y=136），折线在 x=40 竖直上行，箭头落在 Add&Norm 左缘 x=196，tap 圆点与箭头方向清楚；
  - 主数据流 6 条 12px 竖直箭头统一在 x=332，穿过 token 行芯片间隙，不压字；
  - MLP 的 4-5-4 节点、GELU 盒与连线在 2× 下可读；
  - 右侧 loss 曲线、`steps`/`loss` 轴标、公式与残差图例对齐。
- 语义打磨：副标题从 `Residual stack` 改为 `Post-norm residual stack`（图中 Add & Norm 位于子层之后，语义更准确；长度 24，不触发 prose 告警）。
- 最终用 `node bin/semagram.mjs ... -o docs/validation/generation/architecture_transformer.svg --lint` 生成交付 SVG（lint 0 告警），再跑一次 `verify --design --strict --geometry` 确认 PASS。

## 4. 审美自评

- **排版**：900×360 双栏宽；主列 x=64..600（536px），右侧 loss inset x=640..884，左侧残差通道 x=16..56；7 行自下而上（输入 token → Embedding → MHA → Add&Norm → FFN → Add&Norm → 输出 token），行间统一 12px，主数据流箭头统一 x=332；全部几何坐标落在 4px 网格（`snap=4`），`nearAlign=0`、`sharedEdgeFraction=0.665`。圆角层级一致：模块卡 8px、Add&Norm 6px、token 芯片 4px。
- **层级**：16px 粗体标题（Transformer Block）/ 14px 粗体模块名 / 12px 正文与公式 / 10.5px 微标签与轴标；4 级单调字号（步长 1.143/1.167/1.143），中位字号 1.17%W；正文 0 灰字（#334155 为深灰蓝，不计灰字）。
- **配色**：3 个语义色系 + 中性墨色——蓝=Embedding/Attention/MLP，琥珀=Add & Norm/残差，青=输出 token/loss；粉彩填充 + 深墨描边（#1e293b/#111827），墨色描边占比 95%，25 个填充色；style-audit 按色相细分把琥珀拆成 yellow+orange，故 `hueFamilies=4`（≤4）；无渐变底、无阴影、无大色块面板（panels=0）。
- **留白**：覆盖率 0.533、留白 0.467；卡片间 12px 间隙，右侧 inset 与主列用 x=620 虚线分隔；无重叠、无标签遮挡，最小对比度 5.02。
- **不足**：① 6×6 注意力热图为了不重叠去掉了行列标签，只保留 `Query` 旋转标签与 colorbar，行列语义依赖模块标题；② loss 曲线没有 y 轴刻度标签（小 inset 取舍）；③ 右侧面板图例下方仍有少量空白；④ FFN 的 4-5-4 连线在 900px 宽下较密，2× 下清晰但 1× 缩印略密；⑤ 因 `tokens` 原生几何缺口，最终 token 行是手写芯片而非 `tokens` 原子。

## 5. 引擎与流程 gap 清单（按对“一次出图过门禁”的影响排序）

1. **`tokens` 原子缺 PPTX 原生几何，直接阻断 full verify（最高影响）**：首稿使用 `tokens` 后，`verify --design --strict --geometry` 在 compile 阶段失败：`[FAIL] compile: L19 tokens: no native geometry; L101 tokens: no native geometry`。根因是 `src/core/engine.js` 的 `exportNativePptx` 没有 `tokens` 分支（SVG 渲染器有）。任何使用 round 7 新 `tokens` 原子的图都无法通过 full verify/PPTX 审计，只能退回手写 `rect`+`text`。建议：为 `tokens` 补原生几何分支（按 SVG 同样的 `x + i*(w+gap)` 输出 rect + text），并在 `tests/run_tests.mjs` §33 增加“含 tokens 的 full compile/PPTX 导出”用例。
2. **`tokens` 未纳入 `figure-audit.mjs` 的 `RICH_DSL`**：即使补上原生几何，`tokens` 也不计入微图数与类型数，生成路径会误以为“用了 tokens 仍不够 micro”。建议：把 `"tokens"` 加入 `RICH_DSL`（与 `heatmap`/`curve`/`bars`/`vec` 同级）。
3. **`heatmap` 的 `xlabels`/`ylabels` 在短行高下必然重叠**：标签字号固定为 `label_size`，而行高是 `(h-pad)/rows`；6×6 热图放在 72px 卡片内时行高 8.33px < 10.5px，`q1..q6` 叠在一起。没有自动隐藏/旋转/步进选项。建议：当行高 < `label_size*1.1` 时自动跳过 ylabels（或提供 `ylabels=0`/`label_step=`/`label_rotate=`），并在 lint 中提示“标签行高不足”。
4. **`curve` 的 `xlabel`/`ylabel` 字号是 `label_size + 0.5`**：`label_size=10.5` 时轴标变成 11px，凭空多出一个字号，破坏 3–5 级层级并触发 `style-audit` 的 `typeSizes` 告警。建议：轴标复用 `label_size`，或新增 `axis_label_size=`；本次只能删掉 `xlabel`/`ylabel` 改用手写 `text`。
5. **数学内部字号污染 `style-audit` 的 `typeSizes`**：`\sum` 输出 17.8px 与 7.44px 下标，`\sqrt` 输出 11.04px 与 7.0656px，普通下标 7.68px；这些是 SVG `<text>`，被 `style-audit` 当成正文层级。首稿 `typeSizes=9` 告警，改用 Unicode `∑`/`√` 后才降到 5。建议：`style-audit` 跳过数学 `<g>` 内的 `<text>`（或按 `font-family` 含 Times/Cambria Math 排除），或让数学渲染器把缩放字形输出为 `<path>`；否则作者会被迫放弃 `\sum`/`\sqrt` 等规范写法。
6. **图元内部描边宽度计入 `style-audit` 的 `strokeWidths`**：`curve` 的点圆 0.9 / 曲线 2.2、`vec` 默认 0.95、`circle` 默认 1.5 都会计入；首稿 `strokeWidths=7` 告警。建议：`style-audit` 只统计作者显式 `sw=` 的结构件，或为 `curve`/`vec` 暴露 `curve_sw=`/`point_sw=`/`cell_sw=`；本次通过显式 `sw=1.0` 与去掉 0.8 连线压到 6。
7. **`snap=4` 只吸附几何，不吸附文字锚点/估算框**：geometry 的 `alignment` 仍只有 `withinTolerance=0.627`（虽通过）；居中文字的估算宽度不是 4 的倍数。建议：`snap` 同时吸附 `text`/`math` 的 `x`/`y`，或 geometry 对齐检查对 `align=middle` 使用锚点坐标；也可提供 `align`/`distribute` 辅助命令。
8. **`heatmap` colorbar 几何写死**：`cbx=x+w+8`、`cbw=8`、标签在 `cbx+cbw+3`，没有 `colorbar_w=`/`colorbar_gap=`/`colorbar_labels=0`。小热图容易顶到卡片右缘；本次只能预留 60px 右边距。建议：开放 colorbar 宽度/间距/标签开关，或在 IR 中暴露 colorbar 包围盒。
9. **`curve` 缺 y 轴刻度与 marker**：小 loss inset 没有 y 刻度标签；若要补，只能按内部公式（`ox=x+32, oy=y+h-22, pw=w-42, ph=h-32, maxV=max*1.1`）手算坐标。建议：支持 `y_labels=`/`y_ticks=`/`marker=`，并在 `DSL_SPEC.md` 写明绘图区几何。
10. **`tokens` 原子不支持逐芯片宽度/混合样式**：`[CLS]` 等特殊 token 常需要更宽或不同底色；当前 `w=`/`gap=`/`colors=` 是整行统一。建议：`items` 支持 `{text,w,fill,stroke}` 对象或 `widths=` 列表。
11. **full verify 在 Windows 上始终提示 `NOT delivery-ready: PowerPoint open test required`**：即使 `--design --strict --geometry` 全通过，任务指定命令仍不是 delivery-ready；需要 `--open` 才能消掉 blocker。建议：在任务门禁说明中明确“交付级需加 `--open`”，或让 `--design` 模式在无 PowerPoint 时把该 blocker 降级为提示。
12. **`mechanism.mjs` spec 不适合“竖直流 + 左侧残差 + 右侧 inset”的紧凑架构图**：spec 的面板横向排布、块纵向堆叠，难以表达 900×360 内主列 + 左侧残差通道 + 右侧 loss inset 的自由布局；手写 DSL 更快。建议：spec 增加 `layout:"block"` 或允许 block 显式 `x/y`，否则架构类图继续以手写 DSL 为主路径。

## 6. 结论

- 从纯文字描述出发，最终稿通过 `verify --design --strict --geometry` 全部门禁：`micro=11 / types=4 / textBlocks=0 / ratio=1.00`，`style-audit` 0 告警，geometry 硬门与全部 advisory 通过（最小对比度 5.02）。
- 3 轮迭代：首稿被 `tokens` 原生几何缺口拦在 compile；第 1 轮改手写芯片并解决热图标签重叠/字号/线宽告警；第 2 轮 2× 目视精修与语义打磨。
- 未下调任何阈值，未伪造指标；剩余不足（热图无行列标签、loss 无 y 刻度、右侧少量留白）已在 §4 如实记录。
