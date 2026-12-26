# conceptual_compare — 顶会论文图风格重做（round 13）

任务：按 round 13 论文图硬规则重做 3 面板注意力上下文机制对比图（conceptual）：(a) Sliding window → (b) Dense global → (c) Learned sparse。去掉图内标题/副标题/venue 徽章；面板平涂无阴影；去掉图标贴片；加入真实产物（`code` 伪代码 ×3、`table` 成本对比、`heatmap` 注意力矩阵 ×3、`bars` 权重条、真实 token 序列）；字号放大到中位 ≥1.4%W；流程式不等宽版式 + 跨面板箭头 + 虚线分隔 + 编号徽章；并满足 round 13b 的零渲染硬伤、公式用 `math`、无免责批注、外轨箭头、克制配色、One-Example-Through-All、不放假数据图表、英文排版。

交付物：

- `docs/validation/generation/conceptual_compare.sema`（重写，1180×900，Arial + Cambria Math）
- `docs/validation/generation/conceptual_compare.svg`（53 KB，纯矢量）
- `docs/validation/generation/conceptual_compare_report.md`（本文件）

分支：`gen/conceptual_compare-r13`（基于 `feat/round-13`，含 round 13/13b 引擎与审计能力）。未 push、未开 PR。

---

## 1. Retriever：同类顶会原图观察

用 `read` 看了 `docs/gallery/` 的 7 张 conceptual / 相近图型原图（按 `index.json` 的 `pattern=conceptual` 选，另参考 2 张 framework/teaser 的流程语法）：

| 图 | 版式 | 面板/标题 | 真实产物 | 字号与密度 | 本轮借鉴 |
| --- | --- | --- | --- | --- | --- |
| A01（ACL 2023, conceptual） | 上中下流程，多分支 | 无图内标题；粉彩/彩色平涂条，无阴影 | 真实文本 + 照片 + 音频波形 + 虚线分组 | 标签大、密 | 无标题；平涂面板；真实示例贯穿；虚线分组 |
| C01（ACL 2026, conceptual） | 3 行对比 + 右列推理 | 无图内标题；细边白底面板 | 真实代码片段、图表、题目示例 | 字号大、信息密 | 真实代码/表格作为产物；行式对比 |
| HD16（ICML 2026, conceptual） | 左右对比 + 中间模块 | 无图内标题；平涂色块、细边 | 矩阵热图、公式、箭头 | 大字号 | 矩阵作主锚点；公式节点；流程箭头 |
| HD18（NeurIPS 2026, conceptual） | 多列分类 + 真实图像网格 | 无图内标题；分区色带 | 大量真实图像/示例 | 密 | 真实产物密度；分区标题 |
| C02（ICML 2024, conceptual） | 3 列方法对比 + 底部标注 | 无图内标题；细边白底 + 彩色模块 | 真实图像/序列示例 | 中大字 | 3 列不等宽对比；同一示例贯穿 |
| HD17（ICLR 2027, conceptual） | 上下两带 + 虚线分组 | 无图内标题；平涂带 + 细边 | 真实对话/时间线 | 密 | 虚线分隔；编号步骤 |
| HD20（ICLR 2027, conceptual） | 流程式多阶段 + 外轨回传 | 无图内标题；平涂浅底 | 真实帧/示例 | 大字号 | 流程式版式；外轨箭头不穿内容 |

结论：顶会 conceptual 图**没有图内大标题/副标题/venue 徽章**；面板是平涂浅底或细边白底、无阴影；真实产物（代码/表格/矩阵/真实示例）是主体；字号大、内容密；流程式不等宽版式 + 箭头 + 虚线分组 + 编号步骤。

## 2. Planner：结构规划（12 行）

1. 画布 **1180×900**（宽高比 **1.31**，落在 1.3–2.3），白底，Arial，`snap=4`，`rect_rx=0`；无图内标题/副标题/venue 徽章。
2. 顶部 **共享示例条**（`panel style=paper` 近白底 + 细边，y=24..100）：真实句子 `The cat sat on the mat it saw`（8 个 token chip），query = `saw`（琥珀），long-range target = `cat`（粉），红色弧线箭头 `long-range link` 从 `saw` 指回 `cat`；右侧短标签 `query token: saw` / `target: cat` / `gap = 6 tokens` / `w = 3 · k = 3`。
3. 三条短箭头从示例条指向三个机制面板（跨面板流程箭头）。
4. **3 个不等宽平涂面板**（y=116..596，h=480）：(a) Sliding window `x=24 w=288`（暖黄 `#fff6df`，`style=paper`）；(b) Dense global `x=340 w=300`（近白 `#f4f9ff` + 细浅边，作 baseline）；(c) Learned sparse `x=668 w=488`（**41.4%W 核心面板**，浅绿 `#e9f8ee`，`style=paper`）。全部无阴影、直角。
5. 每个面板：`illustration kind=step_badge` 编号徽章（1/2/3，28px）+ 24px 面板标题 + 18px 参数副题（`window w = 3` / `all pairs · 8 tokens` / `learned top-k · k = 3`）。
6. 每个面板：**同一 8-token 序列** `chip_row`（query `saw` 琥珀、target `cat` 粉、被关注 token 用面板同色系浅色、未关注白底），与顶部示例完全一致。
7. 每个面板：**8×8 因果注意力热图**（同一蓝阶 `#f8fafc→#1d4ed8`、`vmin=0 vmax=1`）：(a) 带宽 3 的带状下三角；(b) 全下三角；(c) 每行 top-3 稀疏。第 8 行（query `saw`）用面板强调色描边；`cat` 单元（row 8, col 2）用红色描边——(a) 为 0 且红色虚线 + `×`（missed），(b)/(c) 为 0.34/0.46 实线（found）。主锚点：(c) 热图 196×196 = 16.6%W × 21.8%H。
8. 每个面板：复杂度公式（`math`）：`O(n·w)` / `O(n²)` / `O(n·k)`（核心面板 24px）；结论短标签：`Misses 'cat'`（红）/ `All pairs noisy` / `Finds 'cat'`（青绿）+ `long-range, low cost`；核心面板另有 `top-3 keys` 与 3 个真实权重 chip `cat .46` / `it .34` / `mat .20`。
9. 每个面板底部：**真实伪代码块**（`code`，等宽 + 语法着色 + 文件名条）：`window.py`（5 行）/ `dense.py`（4 行）/ `sparse.py`（4 行），与热图/公式一一对应。
10. 面板间流程箭头：`wider`（a→b）、`sparse`（b→c），位于面板底部间隙，标签在箭头下方（不压代码块）。
11. 虚线分隔：y=622 横向虚线分隔面板区与底部对比区；底部右侧图例用虚线框。
12. 底部对比区：左 **真实成本表**（`table`，`n = 4096`，`w = 256`，`k = 64`，fp16）：`Mechanism / Sees 'cat' / Pairs / Memory` = Sliding window `No / 1.05M / 2.1 MB`、Dense global `Yes / 16.8M / 33.6 MB`、Learned sparse `Yes / 0.26M / 0.52 MB`（由 n、w、k 直接推导）；右 **权重条**（`bars`，`Attention weight on 'cat'` = 0 / 0.34 / 0.46，与热图 row 8 一致）+ **图例**（6 项覆盖全部语义色：3 个面板色 + Query token + Target 'cat' + Missed link）。色系：暖黄/蓝/青绿 3 个低饱和主色 + 红警示色 + 大量白底；字号 3 级 24/20/18（代码与 token 14）。

## 3. Stylist / Visualizer：关键实现

- **无图内标题/副标题/venue 徽章**：图内最高层级是 24px 面板标题（≤1.3× 正文 18px）；顶部只有 20px 的 `Example input` 与 `query token: saw`（≤18 字符，不触发 `subtitle`）。
- **平涂面板**：`panel style=paper fill=#fff6df` / `#e9f8ee`（无描边、直角、无阴影）；baseline 面板 `fill=#f4f9ff stroke=#cbd5e1 sw=1.2 rx=0`（近白，不计粉彩）；`panelShadow=0`、`panelRxUniform=0`、`equalPanels=0`。
- **真实产物（4 类，8 个）**：`code` ×3（`window.py` / `dense.py` / `sparse.py`，14px 等宽，关键字/字符串/注释/数字着色，`line_numbers=0`）、`table` ×1（17→18px，表头 + 斑马行）、`heatmap` ×3（8×8 因果矩阵，同一蓝阶）、`bars` ×1（0 / 0.34 / 0.46）；另有 `chip_row` ×5（真实 token 序列与 top-3 权重）、`math` ×3、`illustration` ×3（编号徽章）。`mediaArtifacts=8`。
- **One-Example-Through-All**：同一句子 `The cat sat on the mat it saw`、同一 query `saw`、同一 target `cat` 从顶部示例条 → 三个面板的 token 行 → 三个热图的 row 8 / col 2 → 结论（Misses / All pairs / Finds）→ 成本表 `Sees 'cat'` 列 → 权重条 `Attention weight on 'cat'`，前后数值一致（0 / 0.34 / 0.46）。
- **公式全部用 `math`**：`\mathcal{O}(n \cdot w)`、`\mathcal{O}(n^{2})`、`\mathcal{O}(n \cdot k)`；文本里无 `_{}`/`^{}`/反斜杠/下划线伪公式（`pseudoMath=0`）。
- **无免责批注**：图内只有模块名、参数、示例与结论；注意力矩阵/权重是示例的注意力分布，说明放在本报告与 caption（`disclaimers=0`）。
- **克制配色**：暖黄 `#b45309`/`#fff6df`、蓝 `#1d4ed8`/`#eaf4ff`、青绿 `#0f766e`/`#e9f8ee` 三个低饱和主色 + 红 `#be123c` 警示色；query 琥珀 `#fbbf24`、target 粉 `#fecdd3`；面板/代码/表格边框统一墨色 `#334155`，边框不承载语义；图例 6 项覆盖全部语义色。
- **色盲安全**：初版绿色 `#15803d` 与红 `#be123c` 在 deuteranopia 下 ΔE=6.4，改为青绿 `#0f766e` 后 protanopia/deuteranopia 均 0 冲突。
- **字号**：24（面板标题）/ 20（分区标题、核心公式、关键结论）/ 18（正文、参数、图例、表、条）/ 14（代码、token chip）；中位 18px = **1.53%W**（阈值 1.4%W）；层级步长 1.20 / 1.111 / 1.286 单调。
- **线宽/圆角**：线宽 4 级（0.7 表格行线 / 1.0 细边 / 1.2 baseline 面板 / 2.0 高亮框 / 2.2 箭头）；圆角 2 级（2 热图高亮框 / 4 token chip、代码块、图例色块）；无阴影（`shadowDensity=0`）。
- **箭头**：示例条 → 3 面板（3 条）+ 面板间 `wider` / `sparse`（2 条），共 5 条跨面板箭头；弧线 `long-range link` 在示例条内，不穿任何子框或文字（`obstacles` advisory = true）。

## 4. 最终门禁结果

```bash
node skills/semagram-figure/scripts/verify.mjs docs/validation/generation/conceptual_compare.sema \
  --design --strict --geometry --outdir .tmp_gen/conceptual_compare
```

结果：**VERIFY PASS**（`report.ok = true`；`NOT delivery-ready` 仅因未加 `--open` 做 PowerPoint 实测打开）。

| 步骤 | 结果 | 指标 |
| --- | --- | --- |
| compile | ok | `semagram; 1180x900`，lint 0 告警 |
| pptx-audit | ok | `shapes=412 equations=3 fonts=Arial/Cambria Math` |
| detail-audit | **PASS** | `micro=12 types=4 textBlocks=0 ratio=1.00 concrete=illustration/data/tokens/math` |
| style-audit | **ok（0 告警）** | 见下表 |
| geometry | **ok（clean=true）** | `overlap=0 crossings=0 labels=0/0 contrast=4.98`；advisory 全绿 |
| complexity | ok | `primitives=413 (rect=265 text=120 path=17 line=11) svg=53KB`；上限 1500/800/1536KB |

### style-audit（独立运行，`--json`）

```bash
node skills/semagram-figure/scripts/style-audit.mjs docs/validation/generation/conceptual_compare.sema
# STYLE ok
```

| 指标 | 值 | 说明 |
| --- | --- | --- |
| **warnings** | **0** | `ok (bands, panels, history, legend, ink, type, palette, dashboard, paper-style, round13)` |
| **figureTitle / subtitle / venueBadge** | **0 / 0 / 0** | 无图内大标题、副标题、会议/年份徽章 |
| **panelShadow / panelRxUniform** | **0 / 0** | 面板平涂无阴影；面板 rx=0（`style=paper` / 直角） |
| **iconTiles / genericLabels** | **0 / 0** | 无图标贴片；无 `Dataset 1/2/3`、`Baseline A/B/C`、`d1/d2/d3` |
| **textScale / medianTextPctW** | **1.53%W / 1.53%W** | 阈值 1.4%W（SVG 级旧阈值 1.0%W） |
| **mediaArtifacts** | **8** | `code`×3 + `table`×1 + `heatmap`×3 + `bars`×1 |
| **nativeCode / pseudoMath / disclaimers** | **0 / 0 / 0** | 无脚本泄漏、无伪 LaTeX、无免责批注 |
| **aspectRatio / equalPanels** | **1.31 / 0** | 宽高比 1.31；面板宽 288/300/488 不等宽（核心 41.4%W） |
| **headerBars / cardGrid / whiteCards** | **0 / 0 / 0** | 无标题条、无白卡网格、无白卡 |
| **flowArrows / dashedZones / stepBadges** | **5 / 4 / 3** | 5 条跨面板箭头；4 处虚线（分隔线 + 图例框 + missed 单元 + 图例虚线块）；3 个编号徽章 |
| **pastelArea / satArea / whiteArea** | **0.14 / 0.001 / 0.63** | 粉彩 14%（顶会中位 0.14）；高饱和 0.1%；白底 63% |
| **hues / hueFamilies / saturatedHues** | **4 / 4** | 暖黄 / 蓝 / 青绿 / 红（≤4） |
| **rxUniformity / shadowDensity** | **0.5 / 0** | 圆角 2 级（2 / 4）；无阴影 |
| **typeSizes / textColors / strokeWidths / radii** | **6 / 5 / 4 / 2** | 字号 6 种（含代码 12.3/12.9/14）；文字 5 色；线宽 4 级；圆角 2 级 |
| **grayTextPct / inkStrokePct** | **0% / 74%** | 无灰字；结构描边以墨色为主 |
| **prose / bands / dashed / placeholderTokens / nearAlign** | **0 / 0 / 3 / 0 / 0** | 全部名词短语；无全宽带；虚线容器 3；无占位符；无近失对齐 |
| **customIllustrations / icons / genericIcons** | **3 / 0 / 0** | 3 个编号徽章；无通用图标 |

### geometry（`bin/geometry.mjs`）

```bash
node bin/geometry.mjs docs/validation/generation/conceptual_compare.sema
# PASS  atoms=131 text=68 shapes=48 edges=0
# overlap=0 crossings=0 labelOcclusion=0/0 whitespace=0.35
# alignment: within 0.5px of 4px grid=0.791 sharedEdges=0.637
# hierarchy: sizes=[24, 20, 18, 14] monotone=true
# contrast: min=4.98 violations=0
# palette: chromatic=7 neutral=12 colorblind=0
# advisories: (none)
```

- 硬检查：overlap=0、labelOcclusion=0/0、contrast min=4.98（≥4.5）全部通过。
- 咨询项全部转绿：crossings / obstacles / whitespace（coverage 0.65）/ alignment（within 0.791、shared 0.637）/ hierarchy（4 级单调，步长 1.20/1.111/1.286）/ palette（chromatic=7 ≤8）/ colorblind（protanopia/deuteranopia 均 0）。
- `geometry.clean = true`。

### figure-audit（独立运行）

```bash
node skills/semagram-figure/scripts/figure-audit.mjs docs/validation/generation/conceptual_compare.sema
# DETAIL PASS [semagram] micro=12 types=4 textBlocks=0 ratio=1.00 concrete=illustration/data/tokens/math
# blocks: text:30 rect:16 line:6 chip_row:5 panel:4 illustration:3 heatmap:3 math:3 code:3 path:1
```

## 5. round 13 硬规则自检表

| # | 规则 | 本图落实 | 证据 |
| --- | --- | --- | --- |
| 1 | 禁止图内标题/副标题/venue 徽章 | 无图内标题；最高层级是 24px 面板标题；顶部只有短标签 | `figureTitle=0 subtitle=0 venueBadge=0` |
| 2 | 面板平涂，不要卡片 UI | (a)/(c) `panel style=paper` 无描边直角无阴影；(b) 近白 + 细浅边；无统一 rx=16 | `panelShadow=0 panelRxUniform=0` |
| 3 | 禁止图标贴片 | 无 `icon`；用 `illustration kind=step_badge` 编号徽章 | `iconTiles=0 icons=0` |
| 4 | 每图 ≥2 类真实产物 | `code`×3、`table`、`heatmap`×3、`bars`、真实 token 序列 | `mediaArtifacts=8` |
| 5 | 字号放大 | 24/20/18（代码与 token 14）；中位 18px = 1.53%W | `textScale=1.53` |
| 6 | 真实数据 | 真实句子 `The cat sat on the mat it saw`；n=4096/w=256/k=64 推导的 1.05M/16.8M/0.26M 与 2.1/33.6/0.52 MB；示例权重 0/0.34/0.46 | `genericLabels=0` |
| 7 | 流程式版式 | 示例条 → 3 个不等宽面板（288/300/488，核心 41.4%W）→ 底部对比；5 条跨面板箭头；主锚点 (c) 热图 16.6%W×21.8%H | `equalPanels=0 flowArrows=5` |
| 8 | 虚线分隔 | y=622 横向虚线；图例虚线框；missed 单元红色虚线框 | `dashedZones=4` |
| 9 | 编号步骤徽章 | 3 个 `step_badge`（1/2/3）在面板标题左侧 | `stepBadges=3` |
| 10 | 质感层次 | 3 个手绘徽章插图 + 真实代码/表格/热图/条形；线宽 4 级、圆角 2 级、无阴影 | `customIllustrations=3` |
| 11 | 信息密度 | 12 个机制微图（heatmap×3、bars、illustration×3、chip_row×5），4 类；非白像素 0.65 | `micro=12 types=4` |
| 12 | 禁止仪表盘味 | 无标题条、无白卡网格、无等宽卡片阵列 | `headerBars=0 cardGrid=0 whiteCards=0` |
| 13 | 零渲染硬伤 | 无 `[native code]`/`function(`；公式全部 `math` | `nativeCode=0 pseudoMath=0` |
| 14 | 图内不放免责批注 | 图内只有模块名、参数、示例、结论 | `disclaimers=0` |
| 15 | 克制配色与视觉重心 | 暖黄/蓝/青绿 3 主色 + 红警示；核心面板 (c) 青绿强调；边框统一墨色；图例 6 项覆盖全部语义色 | `hueFamilies=4 satArea=0.001` |
| 16 | One-Example-Through-All | 同一句子/query `saw`/target `cat` 贯穿示例条 → token 行 → 热图 row 8/col 2 → 结论 → 表 → 权重条 | 数值 0/0.34/0.46 一致 |
| 17 | 不放假数据图表 | 权重条是示例注意力分布（与热图一致），无 y 轴小数刻度、无收敛曲线、无免责声明 | `bars` 0/0.34/0.46 |
| 18 | 反馈回路走外轨 | 无反馈回路；跨面板箭头只在面板间隙，不穿子框/文字；核心面板 41.4%W；宽高比 1.31 | `obstacles=true aspectRatio=1.31` |
| 19 | 统一英文排版 | 全英文；Arial 正文 + Cambria Math 公式；线宽/圆角/徽章风格统一 | `fonts=Arial/Cambria Math` |

## 6. 生成轮次与每轮改动

| 轮次 | 改动 | 结果 |
| --- | --- | --- |
| **R1** | 重写 `.sema`：1180×900；顶部共享示例条（token chip + `long-range link` 弧线）；3 个不等宽平涂面板（288/300/488）；每面板 badge + 标题 + 参数 + token 行 + 8×8 热图（row 8 与 `cat` 单元高亮）+ `math` 复杂度 + 结论 + `code` 伪代码；面板间 `wider`/`sparse` 箭头；底部 `table` + `bars` + 6 项图例；虚线分隔。 | `style-audit` 0 告警；`verify` PASS；geometry advisory：`hierarchy`（15/14 步长 1.071）、`colorblind`（`#be123c` vs `#15803d` ΔE=6.4）。目检：`wider`/`sparse` 标签压在代码块边角上。 |
| **R2** | ① 绿色 `#15803d` → 青绿 `#0f766e`（修复 deuteranopia 冲突，对比度 4.57→4.98）；② 所有 `chip_row` 字号统一 14（与代码 14 对齐，修复 hierarchy 步长）；③ 代码块上移到 y=444，面板间箭头下移到 y=588 且 `label_pos=below`，虚线分隔下移到 y=622（标签落在面板与分隔线之间的空白带，不再压代码块）。 | `style-audit` 0 告警；geometry advisory 全绿（`clean=true`）；目检标签不再压代码块。 |
| **R3** | ① 字号整体放大：17→18、19→20（面板标题 24 不变），中位字号 1.44%W → **1.53%W**；② 图例第一行左移（`Dense global` 866、`Learned sparse` 1006），避免 `Learned sparse` 贴到虚线框；③ `all pairs · n = 8` → `all pairs · 8 tokens`，避免与成本表 `n = 4096` 混淆。 | `style-audit` 0 告警；`verify` PASS；geometry `clean=true`；目检图例留白正常、字号更接近顶会。 |

## 7. 审美自评

- **优点**：无图内标题，整体是「示例条 → 三机制对比 → 成本/权重总结」的流程式论文图；面板平涂、无阴影、不等宽（核心面板 41.4%W）；真实产物密度高（3 段可读伪代码、3 个注意力热图、成本表、权重条、真实 token 序列）；同一示例 `saw → cat` 贯穿全图且数值自洽；字号 1.53%W、层级 24/20/18 清晰；配色 3 主色 + 1 警示色，图例完整；色盲安全；无任何审计告警。
- **与顶会原图的差距**：① 顶会原图常用真实照片/渲染/截图作锚点，本图是概念对比，没有自然图像，靠热图/代码/表格承担真实感；② 热图是示例注意力分布（非真实模型输出），但数值与示例、表格、权重条一致，且图内无免责批注；③ 面板间箭头较短（28px 间隙），视觉上不如顶会大流程图的长箭头醒目；④ 底部右侧图例与权重条之间留白略多，信息密度可再提高（例如加一个 `query → key` 的小示意）；⑤ 代码块行号关闭（见 gap #1），少了一点「真实代码截图」的质感。
- **结论**：达到 round 13 硬规则与 0 告警门禁，风格上已从「幻灯片/仪表盘」转为「平涂 + 真实产物 + 大字号 + 流程式」的论文图；若继续打磨，优先补真实模型注意力矩阵或把面板间箭头改为更长的跨区流程线。

## 8. 引擎与流程 gap 清单

1. **`code` 行号与 `textColors` 冲突（引擎/审计）**：`code` 行号固定 `#94a3b8`，会被 style-audit 计入 `textColors`（>5 告警）与 `grayTextPct`；本图只能 `line_numbers=0`。建议 style-audit 跳过 `code`/`table` 内部文本（或引擎把 code 包进 `data-prim="code"` 组并在审计中豁免）。
2. **`code` 标题/行号字号派生（引擎/审计）**：标题 `0.92×size`、行号 `0.88×size` 会额外增加 `typeSizes`；3 个不同 size 的代码块很容易超过 7 种字号上限。本图统一 `size=14` 规避。建议审计对 code 内部字号只计主字号。
3. **`table` 内部行线宽计入 `strokeWidths`（审计）**：`table` 行线 `0.7×sw` 被计入作者线宽（`table`/`code` 不在 `INTERNAL_PRIMS`），压缩了可用线宽级数。建议把 `table`/`code` 加入 `INTERNAL_PRIMS`。
4. **`heatmap` 缺少行/单元高亮 API（引擎）**：row 8 与 `cat` 单元的高亮框只能手算坐标 + `snap=0` 画 `rect`；建议 `heatmap` 支持 `highlight_rows=` / `highlight_cells=`（或 `outline=`），避免手算 `cw/ch/gap`。
5. **`step_badge` 内部字号与代码行号字号撞车（引擎）**：`size=28` 的徽章文字渲染为 12.34px，与代码行号 12.32px 四舍五入后同为 12.3；虽不告警，但字号层级统计被内部字号污染。建议审计对 `illustration` 内部文字不计入 `typeSizes`。
6. **`panel style=paper` 的粉彩面积口径（审计）**：`#fff6df`（lum 0.965）在 `pastelArea` 中被算作白色，导致两块粉彩面板只报 0.14；指标本身不阻断，但与目检不一致，建议统一 pastel 判定阈值。
7. **`pseudoMath` 对合法 snake_case 误伤（审计）**：`[A-Za-z]_[A-Za-z0-9]` 会把 `top_k`、`window_size` 这类正常文本判为伪公式；本图改用 `top-k`、`w = 3` 规避。建议只对 `_{`/`^{`/反斜杠或数学上下文报错。
8. **`bars` 零值标签位置（引擎）**：`value_labels` 默认开启时，0 值柱的 `0` 标签贴在基线上，视觉略突兀；可考虑零值标签上移或允许 `value_labels=0` 时保留轴标签。
9. **流程 gap**：`docs/gallery` 没有「注意力机制对比」专门参考图，只能借用 conceptual 图型的通用语法（无标题、平涂、真实产物、大字号）；建议补 1–2 张带代码/矩阵对比的 conceptual 参考图。
10. **流程 gap**：round 13 的 `code`/`table` 原子与 style-audit 的 `textColors`/`typeSizes` 规则没有联动测试，首个使用 `code` 的生成图就会踩到 gap #1/#2；建议在 `tests/tooling_tests.mjs` 加一张含 `code`+`table` 的样例图回归。
