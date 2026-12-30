# polish_generated — 从文字描述直接生成顶会级插图（round 7）

## 1. 任务与描述

- 任务：不看任何参考图，仅凭一段文字描述，用 Semagram 原生 DSL 生成一张顶会级机制插图，并过 `verify --design --strict --geometry`、`figure-audit`、`style-audit`、`geometry` 全部门禁。
- 使用的描述（自拟，写入 `.sema` 头部注释）：

> **Speculative decoding（推测解码）**：一个小的 draft model 自回归地提出 γ 个候选 token；target model 在一次并行前向里给所有位置打分；rejection sampling 接受最长匹配前缀，并对第一个被拒绝的位置从残差分布重采样；底部用曲线和柱状图给出 acceptance rate 与 speedup 随 γ 的变化。

- 路径：直接手写原生 DSL（未走 `mechanism.mjs` spec；原因见 gap #7）。
- 交付：
  - `docs/validation/generation/polish_generated.sema`
  - `docs/validation/generation/polish_generated.svg`（900×360，Arial + Cambria Math，纯矢量，lint 0 告警）
  - `docs/validation/generation/polish_generated_report.md`（本文件）
- 分支：`gen/polish_generated-r6`（基于 `feat/round-7`）。

## 2. 最终门禁结果

命令：

```bash
node skills/semagram-figure/scripts/verify.mjs docs/validation/generation/polish_generated.sema \
  --design --strict --geometry --outdir .tmp_gen/polish_generated
```

结果：**VERIFY PASS**（`report.ok = true`）

| 步骤 | 结果 | 明细 |
| --- | --- | --- |
| compile | ok | `semagram; 900x360`，lint 0 告警 |
| pptx-audit | ok | `shapes=143 equations=2 fonts=Arial/Cambria Math` |
| review | skip | 无 `--ref`（design 模式） |
| detail-audit | **ok** | `micro=9 types=6 textBlocks=0 ratio=1.00` |
| style-audit | **ok（0 告警）** | `medianTextPctW=1.17`、`grayTextPct=5`、`inkStrokePct=57`、`fills=23`、`hueFamilies=4`、`typeSizes=5`、`textColors=3`、`strokeWidths=6`、`radii=3`、`nearAlign=0` |
| geometry | **ok（clean=true）** | `overlap=0 crossings=0 labels=0/0 contrast=5.02`；`whitespace=0.158`；`alignment within=0.619 shared=0.552`；`hierarchy [13.5,12,10.5] monotone`；`palette chromatic=4 neutral=5`；`colorblind=0`；advisory 全绿 |

说明：`verify` 末尾提示 `NOT delivery-ready: PowerPoint open test required`，因为任务指定的门禁命令未带 `--open`；本次交付以 `--design --strict --geometry` 全通过为准，未做 PowerPoint 实开测试。

### 2.1 figure-audit（独立运行）

```text
DETAIL PASS [semagram] micro=9 types=6 textBlocks=0 ratio=1.00  polish_generated.sema
  blocks: text:35 rect:19 circle:4 line:4 icon:2 bars:2 math:2 heatmap:1 vec:1 curve:1
```

- 微图 9 个（≥6）：`bars`×2、`math`×2、`icon`×2、`heatmap`×1、`vec`×1、`curve`×1；类型 6 种（≥3）。
- `textBlocks=0`：没有任何带 `label` 的 `rect`，所有文字均为独立 `text`/`math`，机制全部落在微图上。
- 占比 `micro/(micro+card) = 1.00`（≥0.4）。

### 2.2 style-audit（独立运行，带编译后 SVG）

```bash
node skills/semagram-figure/scripts/style-audit.mjs \
  docs/validation/generation/polish_generated.sema docs/validation/generation/polish_generated.svg
# STYLE ok
```

| 指标 | 值 | 阈值/说明 |
| --- | --- | --- |
| bands / panels / dashed / blockArrows | 0 / 0 / 0 / 0 | 无全宽带、无大色块圆角面板、无虚线容器、无粗渐变箭头 |
| prose | 0 | 无解释句，全部为名词短语 |
| dots | 4 | 仅 4 个阶段编号徽章圆，<6 无需图例 |
| medianTextPctW | 1.17% | 中位字号 10.5px / 900px（≥1.15%） |
| grayTextPct | 5% | 次要墨色 `#334155`（≤18%） |
| inkStrokePct | 57% | 结构描边以墨色 `#1e293b`/`#334155` 为主（≥40%） |
| fills / hueFamilies | 23 / 4 | 4 个色系：amber（draft）、blue（verify）、rose（accept/reject）、teal（output） |
| typeSizes | 5 | 13.5 / 12 / 11 / 10.5 / 7.68（math 下标） |
| textColors | 3 | `#111827` / `#334155` / `#ffffff` |
| strokeWidths | 6 | 1.0 / 1.5 + 引擎内部 bars 0.6、vec 0.95、curve 点 0.9、icon 1.7 |
| radii | 3 | 2（热图格/柱）、6（芯片/模块/卡片）、10（阶段/分析面板） |
| nearAlign | 0 | 所有 rect/text 的 x/y/w/h 落在 4px 网格 |

### 2.3 geometry（L1 硬门 + advisory）

```bash
node bin/geometry.mjs docs/validation/generation/polish_generated.sema --check
# PASS  atoms=67 text=37 shapes=25 edges=0
# overlap=0 crossings=0 labelOcclusion=0/0 whitespace=0.158
# alignment: within 0.5px of 4px grid=0.619 sharedEdges=0.552
# hierarchy: sizes=[13.5, 12, 10.5] monotone=true
# contrast: min=5.02 violations=0
# palette: chromatic=4 neutral=5 colorblind=0
# advisories: (none)
```

- 硬门：`overlap=0`、`labelOcclusion=0/0`、`contrast` 检查 37 条文字，最小对比度 **5.02**（≥4.5），0 违例。
- 咨询项全部转绿：alignment（0.619 ≥ 0.5，sharedEdges 0.552 ≥ 0.3）、hierarchy（13.5/12/10.5，步长 1.125/1.143 ≥ 1.1）、palette（chromatic 4 ≤ 8）、colorblind（protanopia/deuteranopia 均无 ΔE<10 冲突）、whitespace（coverage 0.842，在 0.1–0.9 内）。
- `geometry.clean = true`。

## 3. 图的内容与视觉编码

画布 900×360，上下两行：上行 4 阶段机制流水线（y=12..208），下行 2 个定量分析面板（y=220..348）。

| 区域 | 标题 / 副标题 | 机制微图 | 说明 |
| --- | --- | --- | --- |
| 1 Draft（amber） | Draft / γ = 4 proposals | 4 个 token 芯片 + lightning 图标 + 4 柱 `bars`（0.72/0.58/0.64/0.49） | draft model 自回归提出 4 个候选 token 及其概率 |
| 2 Verify（blue） | Verify / one parallel pass | target 图标 + 4×5 `heatmap`（行=位置 1..4，列=候选词，对角线为提议 token 的 target 概率 0.81/0.42/0.70/0.25） | target model 一次并行前向给所有位置打分；第 4 行 off-diagonal 0.40 暗示残差重采样 |
| 3 Accept（rose） | Accept / rejection sampling | `math` `p = min(1, p_t / p_d)` + accept/reject 芯片 + 4 格 rose `vec`（resample） + `math` `max(0, p_t - p_d)` | 拒绝采样规则与残差分布 |
| 4 Output（teal） | Output / accepted prefix | 3 个 accepted 芯片 + 1 个 bonus 芯片 + 输出卡 + "1 target pass → 4 tokens" | 接受前缀 + bonus token，一次 target 前向产出 4 个 token |
| 左下 | Acceptance rate vs. γ | 5 点 `curve`（0.95→0.44，x 标签 1..5） | 接受率随 γ 增大而下降 |
| 右下 | Speedup vs. γ | 5 柱 `bars`（1.00/1.42/1.78/2.02/2.16，x 标签 1..5） | 加速比随 γ 增大而上升 |

设计要点：

- **配色**：4 个语义色系（amber=draft、blue=verify、rose=accept/reject、teal=output），全部为深色强调色；填充统一用中性浅底 `#f1f5f9`/`#f8fafc`，语义色只用于描边、徽章、柱/热图/向量。文字只用 3 色（墨色 `#111827`、次墨 `#334155`、白 `#ffffff`）。
- **层级**：3 级字号（13.5 标题 / 12 模块与公式 / 10.5 正文与标签），步长 1.125/1.143；标题加粗，副标题与轴标用次墨色。
- **对齐**：所有盒子/芯片/热图/柱/曲线/文字锚点落在 4px 网格；上行 4 个阶段等高（196px）、16px 间隔；下行 2 个面板等宽（432px）、12px 间隔；上行与下行左右边对齐（x=12..888）。
- **留白**：coverage 0.842 / whitespace 0.158；阶段内边距 12–16px，面板内边距 16–24px，无孤立空白。
- **数学**：`\min`、`\max` 函数名渲染为正体（round 7 能力）；公式为原生 `math`，PPTX 导出 2 个 OMML 公式。

## 4. 生成过程与轮次

从描述到过门共 **4 轮编译迭代**（首稿 + 3 轮看图修改），首稿即通过 geometry 硬门与 figure-audit，style-audit 在轮 1 清零。

### 轮 0：读规范 → 首稿

- 读 `skills/semagram-figure/SKILL.md`、`docs/DSL_SPEC.md`、`docs/ATOM_CATALOG.md`、`docs/REPLICATION_PLAYBOOK.md`，核对 `figure-audit.mjs` 的 `RICH_DSL`、`style-audit.mjs` 与 `src/core/geometry.mjs` 的阈值。
- 手写 900×360 DSL：上行 4 阶段（Draft → Verify → Accept → Output），下行 2 个分析面板（acceptance rate 曲线、speedup 柱状图）；所有坐标落在 4px 网格，`snap=4`。token 行用 `rect + text` 芯片（round 7 的 `tokens` 原子因 native 导出缺几何，见 gap #1）。
- 首轮 `compile` 通过；`style-audit` 报 `strokeWidths=8`（`cpu` 图标内部 1.8/2、`lightning` 1.7，叠加 bars 0.6、vec 0.95、curve 点 0.9、自身 1.0/1.5）；geometry clean；figure-audit PASS（micro=9 types=6）。

### 轮 1：图标线宽收敛

- 把 `icon kind=cpu` 换成 `icon kind=target`（只用 1.7 线宽），`strokeWidths` 8 → 6，style-audit 告警清零。
- 复核：geometry clean、figure-audit PASS。

### 轮 2：看图修标签碰撞（1×）

- 看 900×360 PNG 发现：上行阶段盒高 184px 时，Stage 1/4 的副标题（y=52）与 token 芯片（y=48..68）重叠；Stage 2 的 "target p" 与热图（y=112）只隔 1.4px。
- 上行盒高 184 → 196（y=12..208），内容整体下移 12–16px；下行面板 y=208 → 220、高 140 → 128；Stage 1 柱高 56 → 52 并加 "draft p" 标签；Stage 2 热图 y=112 → 116；Stage 3 公式/芯片/vec 下移；Stage 4 芯片/卡片/说明下移。副标题与内容不再重叠。

### 轮 3：2× 细节复核

- 渲染 1800×720 检查：token 芯片文字不溢出、热图 4×5 格线均匀、accept/reject 芯片与 resample vec 对齐、输出卡两行文字不碰边、下行曲线/柱状图数值标签不重叠。
- 把左下 "accept" 轴标 x=40 → 36，避免与曲线 y 轴（x=72）贴边；其余未再改动。
- 最终 `verify --design --strict --geometry`：**PASS**；style-audit 0 告警；geometry clean；figure-audit PASS。

## 5. 审美自评

- **排版**：上行 4 阶段等高、16px 间隔，下行 2 个分析面板等宽、12px 间隔，左右边与上行对齐；每阶段形成“标题/副标题 → 输入芯片或模块 → 箭头 → 微图 → 公式/说明”的稳定节奏。4px 网格命中率 0.619、共享边 0.552，无重叠、无标签遮挡。
- **层级**：3 级字号（13.5 / 12 / 10.5）单调；阶段编号徽章 + 粗体标题建立阅读顺序；模块名与公式 12px 粗体，正文/轴标 10.5px 次墨色；缩到 50% 仍能读出四阶段与两个分析面板。
- **配色**：4 个语义色系（amber/blue/rose/teal）+ 中性浅底 + 墨色描边；文字仅 3 色；无渐变底、无阴影、无大色块面板；chromatic=4、hueFamilies=4、色盲模拟无冲突。
- **留白**：coverage 0.842 / whitespace 0.158；阶段盒内边距 12–16px，分析面板内边距 16–24px；上行与下行之间 12px 间隔，无孤立空白。
- **不足**：① 上行 Stage 1 的 4 根柱只有 52px 高，柱体偏矮（为给 "draft p" 标签留位）；② 热图只有行标签 1..4，没有列标签/色条，列语义靠对角线模式推断；③ 下行曲线为单序列、无 y 轴刻度；④ 900px 宽下正文 10.5px（双栏 504pt 约 5.9pt），处于顶会可读性下沿；⑤ 4 个阶段盒与 2 个分析面板都是白底细边，视觉上略平，靠徽章/描边/微图区分语义。

## 6. 引擎与流程 gap 清单（按对“一次出图过门禁”的影响排序）

1. **`tokens` 原子缺 native PPTX 几何（阻断）**：round 7 新增的 `tokens` 只有 SVG 渲染分支，`shared` 集合与 native 导出 switch 都没有它；`verify` 直接报 `tokens: no native geometry`，任何使用 `tokens` 的图都无法过 `verify --design --strict`。在 pipeline_rag 打磨中首稿用 `tokens` 画 token 行，`verify` 报错后只能回退为 `rect + text` 芯片；本图因此从一开始就用 `rect + text` 芯片。建议：把 `tokens` 加入 native 导出的 `shared` 集合（走 SVG fragment 路径），或在 native 导出里展开为 rect+text；同时修正 geometry 对 `tokens` 的 box 计量（当前把单芯片 `w` 当整行宽度）。
2. **`tokens` 不在 `figure-audit` 的 `RICH_DSL`**：即使 native 导出修好，手写 `.sema` 里的 `tokens` 也不计入微图（只在 mechanism spec 的 `MICRO_TYPES` 里）。建议加入 `RICH_DSL`，否则“用 tokens 替代 rect+text”会被 detail-audit 视为没有微图。
3. **`snap=4` 与 style-audit `nearAlign` 口径不一致**：`snap=4` 只吸附编译后几何，style-audit 读源码 x/y/w/h；源码里 `y=62/170/182` 等非 4 倍数仍会报 nearAlign（本次在 pipeline_rag 上实测 13 处）。建议 style-audit 复用编译后原子，或对源码应用 canvas snap。
4. **`icon` 内部线宽污染 style-audit `strokeWidths`**：`cpu` 图标带 1.8/2、`lightning` 1.7、`target` 1.7，叠加 `bars 0.6`、`vec 0.95`、`curve` 点 0.9 后，很容易超过 6 种；本次把 `cpu` 换成 `target` 才压到 6。建议 style-audit 排除图标内部描边，或统一图标线宽。
5. **`bars` 数值标签在窄柱下重叠，且无法隐藏**：5 柱/136px 时 10.5px 数值标签互相压住；没有 `value_labels=0`、`value_format=`，也无法控制数值标签字号/颜色（`label_size` 同时影响 x 标签，且 x 标签用 `label_size+0.5`）。建议加 `value_labels=0`、`value_size=`、`value_color=`、`value_format=`，并在 `step < label width` 时自动缩小/隐藏。
6. **`heatmap` 轴标签与 `pad` 耦合**：`xlabels` 画在 `y + h - pad + hlsz + 2`，`pad=0` 时会落到热图下方甚至容器外；`ylabels` 固定在 `x-4`，热图靠左时可能越出容器。本次只用 `ylabels`。建议 `pad` 自动为轴标签预留，或提供 `label_pad=`。
7. **缺“上流水线 + 下分析”/等宽面板自动布局**：上行 4 阶段 + 下行 2 面板、等高/等宽/共享基线全靠手算坐标；`row/col/grid` 不支持“等宽面板 + 页脚槽 + 跨面板基线对齐”。建议新增 `compare`/`panel_row` 容器（等宽面板、统一内边距、可选 footer 行），或让 `grid` 支持 `cols=2` 的等宽 + 等高约束。
8. **文字居中依赖估算字宽，geometry 对齐用文字盒边缘**：`align=middle` 的文字盒左右边几乎不可能落在 4px 网格上；本次大量改用 `align=start` + 手算 x 来同时满足视觉居中与 geometry alignment。建议 geometry 对文字用锚点（x/y）而非估算盒边缘计对齐，或提供 `align=center` 相对父盒居中。
9. **`bars`/`curve`/`heatmap` 内部字号与颜色仍不完全可控**：`bars` x 标签固定 `label_size+0.5`、`curve` 的 `xlabel/ylabel` 固定 `label_size+0.5` 且 `theme.muted`、`heatmap` 默认 9.5px；这些会引入额外字号/灰字，影响 `typeSizes`/`grayTextPct`/`medianTextPctW`。建议统一用 `label_size`/`label_color`，并开放 `xlabel_size`/`ylabel_size`。
10. **`curve` 单序列、无基线/刻度；`bars` 无参考线**：acceptance rate 只能画一条；speedup 想加 1× 基线需要手算 `bars` 内部几何再画 `line`。建议 `curve series=`、`curve baseline=`、`bars baseline=`/`threshold=`。
11. **`heatmap` 无单格高亮/注释；`vec` 无格间隙/单格高亮**：想强调“提议 token 对角线”或“被拒绝的位置”只能靠数值；`vec` 的 6 格连成一条渐变条。建议 `heatmap highlight=[[r,c]]`、`vec gap=`/`highlight=i`。
12. **`style-audit` 独立运行需显式传编译后 SVG**：只传 `.sema` 时只跑 DSL 级检查，会误报 `STYLE ok`（本轮 `textColors=9` 只有传 SVG 才暴露）；`verify` 输出里又把已运行的 style-audit 标成 `[skip]`，容易误读。建议 CLI 自动编译临时 SVG，或把 `[skip]` 改成 `[advisory]`。
13. **`\cdot`/`\times` 引擎已支持但 DSL_SPEC 未列**：`engine.js` 已把 `\cdot` 替换为 `·`、`\times` 替换为 `×`，但 `docs/DSL_SPEC.md` 的符号表没有列出；本次在 conceptual_compare 里用了 `\cdot`。建议补文档。
14. **`verify --design` 未加 `--open` 时仍打印 “NOT delivery-ready: PowerPoint open test required”**：设计门禁已全过，但提示语容易被误读为失败。建议区分“design gate passed；PPTX open 未测”。

## 7. 复现命令

```bash
node skills/semagram-figure/scripts/verify.mjs docs/validation/generation/polish_generated.sema \
  --design --strict --geometry --outdir .tmp_gen/polish_generated
node skills/semagram-figure/scripts/figure-audit.mjs docs/validation/generation/polish_generated.sema
node skills/semagram-figure/scripts/style-audit.mjs \
  docs/validation/generation/polish_generated.sema docs/validation/generation/polish_generated.svg
node bin/geometry.mjs docs/validation/generation/polish_generated.sema --check
node skills/semagram-figure/scripts/compile.mjs docs/validation/generation/polish_generated.sema \
  -o docs/validation/generation/polish_generated.svg --png .tmp_gen/polish_generated/final.png
```

## 8. 结论

- 从纯文字描述出发，首稿即通过 geometry 硬门与 figure-audit；4 轮编译迭代后 `verify --design --strict --geometry` **PASS**，`micro=9 / types=6 / textBlocks=0 / ratio=1.00`，style-audit **0 告警**，geometry **clean=true**（最小对比度 5.02）。
- 未下调任何阈值，未伪造指标；`tokens` 原子因 native 导出缺失而回退为 `rect + text`，已作为最高优先级 gap 记录。
