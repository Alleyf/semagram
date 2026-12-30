# conceptual_compare — 顶会 Method Figure 重做（round 14）

任务：把稀疏注意力对比图从「技术海报 / 课程讲义」重做成「顶会论文的方法架构图（Method Figure）」。按 round 14 硬规则删掉 3 个 `code` 块（`window.py` / `dense.py` / `sparse.py`）、`table`（Cost at n=4096）与 `bars`（Attention weight on 'cat'），修掉三个面板 token 序列溢出/贴边，放大 3 个 8×8 因果注意力热图与核心机制，改用白底 + 0.8px 浅灰细边 + 留白 + 对齐基准线，并满足 round 13/13b/13c/14 全部审计指标。

交付物：

- `docs/validation/generation/conceptual_compare.sema`（重写，1180×760，Arial + Cambria Math，`figure=method`）
- `docs/validation/generation/conceptual_compare.svg`（45 KB，纯矢量）
- `docs/validation/generation/conceptual_compare_report.md`（本文件）

分支：`gen/conceptual_compare-r14`（基于 `feat/round-13`，含 round 14 审计检查与 `canvas figure=method|data` 豁免）。未 push、未开 PR。

> 工作区说明：主工作区在本轮被并行 subagent 反复切换分支（`gen/architecture_transformer-r14` → `gen/paper_wkm-r14`），为避免互相覆盖，本任务在独立 worktree `C:/Users/Administrator/.capy/work/conceptual_compare-r14` 上完成，分支 `gen/conceptual_compare-r14` 已提交在仓库中。

---

## 1. Retriever：同类顶会原图观察

用 `read` 看了 4 张 `pattern=conceptual` 的顶会原图（`docs/gallery/A01.webp`、`C02.webp`、`HD16.webp`、`HD20.webp`）：

| 图 | 版式 | 信息分工 | 几何表达 | 描边/留白 | 本轮借鉴 |
| --- | --- | --- | --- | --- | --- |
| A01（ACL 2023） | 顶部真实示例条 → 三列编码器 → 底部损失 | 只讲数据流与对比目标，无实验表 | 真实文本/波形、平涂色带、箭头 | 平涂无粗边、留白少 | 顶部共享示例条；同一示例贯穿；无底部看板 |
| C02（ICML 2024） | 三列 (a)(b)(c) 方法对比 | 每列只讲一个机制，无结果表 | 真实图像缩略图、箭头、模块 | 白底 + 细边、无阴影 | 三列不等宽对比；每列一个机制；白底细边 |
| HD16（ICML 2026） | 左右对比 + 中间模块 | 只讲矩阵选择与融合，无实验看板 | 大矩阵网格作锚点、细箭头、公式 | 白底、几乎无边框、大量留白 | 白底 + 矩阵作主锚点；细箭头；无大色块分区 |
| HD20（ICLR 2027） | 上下两带 + 外轨虚线 | 只讲数据流与状态更新 | 真实帧、节点-边、虚线反馈 | 白底、细线、留白 | 外轨虚线不穿内容；数据流方向清晰 |

结论：顶会 Method Figure **只讲数据流与核心创新**，没有底部结果表/柱状图/代码块；主视觉是矩阵/张量/真实示例，而不是彩色背景板；白底 + 细浅边 + 留白 + 对齐基准线比大面积色块更接近论文主图；同一示例贯穿全图。

## 2. Planner：结构规划（12 行）

1. 画布 **1180×760**（宽高比 **1.55**，落在 1.3–1.8），白底，Arial，`snap=4`，`rect_rx=0`，`figure=method`；无图内标题/副标题/venue 徽章。
2. 顶部 **共享示例条**（`panel` 白底 + 0.8px `#cbd5e1` 细边，y=12..124，面积 14% 画布）：真实句子 `The cat sat on the mat it saw`（8 个 token chip），query `saw`（琥珀）、target `cat`（粉），红色弧线 `long-range link` 从 `saw` 指回 `cat`；右侧短标签 `query token: saw` / `target: cat` / `gap = 6 tokens` / `w = 3 · k = 3`。
3. 三条短箭头从示例条指向三个机制列（跨面板流程箭头）。
4. **3 个不等宽白底细边列**（`rect` 白底 + 0.8px `#cbd5e1`，y=144..640，h=496）：(a) Sliding window `x=24 w=304`；(b) Dense global `x=348 w=316`；(c) Learned sparse `x=684 w=472`（**40.0%W 核心列**）。列间 20px 间隙，无阴影、直角。
5. 每列：`step_badge`（1/2/3，28px）+ 24px 面板标题 + 18px 参数（`window w = 3` / `all pairs · 8 tokens` / `learned top-k · k = 3`）。
6. 每列：**同一 8-token 序列** `chip_row`（14px，query `saw` 琥珀、target `cat` 粉、被关注 token 用同色系浅色、未关注 `#f1f5f9`），与顶部示例完全一致；每列左右内边距 ≥16px，token 芯片完整落在列内。
7. 每列：**放大的 8×8 因果注意力热图**（同一蓝阶 `#f8fafc→#1d4ed8`，`vmin=0 vmax=1`，`gap=1.5`，`rx=0` 方格式矩阵）：(a) 224×224 带宽 3 带状下三角；(b) 232×232 全下三角；(c) 256×256 每行 top-3 稀疏。第 8 行（query `saw`）用列强调色 1.0px 细框；`cat` 单元（row 8, col 2）用红色 1.0px 框——(a) 为 0 且红色虚线 + `×`（missed），(b)/(c) 为 0.34/0.46 实线（found）。主锚点：(c) 热图 256×256 = 21.7%W × 33.7%H。
8. 每列：复杂度公式（`math`）：`O(n·w)` / `O(n²)` / `O(n·k)`（20px）；结论短标签：`Misses 'cat'`（红）/ `Sees 'cat'`（墨灰）/ `Finds 'cat'`（青绿）+ 次级标签 `long-range missed` / `noisy` / `long-range` + `low cost`；核心列另有 `top-3 keys` 与 3 个真实权重 chip `cat .46`（粉）/ `it .34` / `mat .20`（青）。
9. 核心列热图下方：`query rows · key cols` 与 `causal mask` 两个短标签，说明矩阵轴与因果掩码（只出现一次，不重复）。
10. 列间流程箭头：`a→b`、`b→c` 位于 20px 间隙中部（y=392），不穿列框/文字。
11. 虚线分隔：y=656 横向虚线分隔机制区与图例；底部 7 项图例（Sliding window / Dense global / Learned sparse / Query token / Target 'cat' / Missed link / Found link）覆盖全部语义色。
12. 色系：橙 `#b45309`/`#fbbf24`/`#ffedd5`、蓝 `#1d4ed8`/`#60a5fa`/`#dbeafe`、青绿 `#0f766e`/`#ccfbf1`、红 `#be123c`/`#fecdd3` 共 4 个色系 + 中性灰白；字号 3 级 24/20/18 + token 14 + 徽章内部 12.3（中位 18px = 1.53%W）；留白 23.6%。

## 3. Stylist / Visualizer：关键实现

- **只讲方法与创新**：删除全部 `code`（3）、`table`（1）、`bars`（1）；`codeBlocks=0`、`resultTables=0`、`lossCurves=0`。腾出的空间用于放大热图（160/172/196 → 224/232/256）与核心列 top-3 权重 chip。
- **去卡通化**：无 `illustration` 卡通插画；仅 3 个 `step_badge` 编号徽章；`cartoonIcons=0`。机制由矩阵（heatmap）、向量/序列（chip_row）、图边（弧线）表达。
- **极细描边**：列框/示例条 0.8px `#cbd5e1`；token 芯片 0.8px `#475569`；热图高亮框 1.0px 同色系深色/红；箭头 1.2px `#334155`；弧线 1.2px `#be123c`。`thickStrokes=0`（>1.2px 占比 0%），`strokeWidths=3`（0.8/1.0/1.2），`inkStrokePct=69%`。
- **计算图表达力**：白底 + 细浅边列 + 对齐基准线（列顶 y=144、标题基线 y=180、参数 y=212、token 行 y=232、热图顶 y=284、公式/标注左对齐 x=40/364/700/976）；热图作主锚点；token 行与热图列对齐；第 8 行/`cat` 单元高亮；弧线表达 long-range link。
- **面板底色面积**：三个机制列用白底 `rect` + 0.8px 浅灰细边（白底不计入有色面板面积）；顶部示例条用 `panel` 白底细边（面积 14%）；`panelArea=0.14` ≤0.35。
- **零溢出**：每列内边距 ≥16px；token 行总宽：A 269px（列内宽 272）、B 277px（列内宽 284）、C 426px（列内宽 440）；顶部示例条 token 行 412px（面板内宽 1100）；`overflow=0`。底部图例距画布下边缘 68px（≥20px）。
- **不重复内容**：顶部/三列 token 序列为 8 项（>4，One-Example-Through-All 豁免）；核心列 3 个权重 chip 各 1 项且互不重复；`dupContent=0`。
- **符号间距**：文本/公式中无紧贴关系符号；`tightSymbols=0`。
- **真实数据缩略图/真实权重**：3 个 8×8 因果热图均为非对角真实权重（每行和为 1；Sliding window 带宽 3；Dense global 全下三角；Learned sparse 每行 top-3）；`cat` 单元权重 0 / 0.34 / 0.46 与核心列 `cat .46` 一致；`mediaArtifacts=3`，`concrete=illustration/data/tokens/math`。
- **One-Example-Through-All**：同一句子 `The cat sat on the mat it saw`、同一 query `saw`、同一 target `cat` 从顶部示例条 → 三列 token 行 → 三个热图 row 8 / col 2 → 结论（Misses / Sees / Finds）→ 核心列 top-3 权重，前后一致。
- **公式**：全部用 `math` 原子：`\mathcal{O}(n \cdot w)`、`\mathcal{O}(n^{2})`、`\mathcal{O}(n \cdot k)`；`mathLeak=0`、`pseudoMath=0`。
- **无免责批注**：图内只有模块名、参数、示例与结论；`disclaimers=0`。
- **配色/色盲安全**：4 个色系（橙/蓝/青绿/红）+ 中性灰白；`hueFamilies=4`、`saturatedHues=2`；`geometry` colorblind protanopia/deuteranopia 均 0 冲突；图例 7 项覆盖全部语义色。
- **字号**：24（面板标题）/ 20（关键结论、公式、示例条标题）/ 18（正文、参数、图例、次级标签）/ 14（token 与权重 chip）/ 12.3（step_badge 内部）；DSL 中位 18px = **1.53%W**（阈值 1.4%W）；SVG 中位 14px = 1.19%W（阈值 1.0%W）；`typeSizes=5`、`textColors=5`。
- **线宽/圆角**：线宽 3 级（0.8/1.0/1.2）；圆角 2 级（2 热图高亮框 / 4 token、权重 chip 与图例色块）；无阴影（`shadowDensity=0`）；`rxUniformity=0.54`。
- **箭头**：示例条 → 3 列（3 条）+ 列间 `a→b`、`b→c`（2 条），共 5 条跨面板箭头；全部位于列间隙/列上方，不穿列框或文字。

## 4. 最终门禁结果

```bash
node skills/semagram-figure/scripts/verify.mjs docs/validation/generation/conceptual_compare.sema \
  --design --strict --geometry --outdir .tmp_gen/conceptual_compare
```

结果：**VERIFY PASS**（`report.ok = true`；`NOT delivery-ready` 仅因未加 `--open` 做 PowerPoint 实测打开）。

| 步骤 | 结果 | 指标 |
| --- | --- | --- |
| compile | ok | `semagram; 1180x760`，lint 0 告警 |
| pptx-audit | ok | `shapes=342 equations=3 fonts=Arial/Cambria Math` |
| detail-audit | **PASS** | `micro=13 types=3 textBlocks=0 ratio=1.00 concrete=illustration/data/tokens/math` |
| style-audit | **ok（0 告警）** | 见下表 |
| geometry | **ok（clean=true）** | `overlap=0 crossings=0 labels=0/0 contrast=5.47`；advisory 全绿 |
| complexity | ok | `primitives=348 (rect=245 text=80 path=17 line=6) svg=45KB`；上限 1500/800/1536KB |

### style-audit（独立运行，`--json`）

```bash
node skills/semagram-figure/scripts/style-audit.mjs docs/validation/generation/conceptual_compare.sema
# STYLE ok
```

| 指标 | 值 | 说明 |
| --- | --- | --- |
| **warnings** | **0** | `ok (bands, panels, history, legend, ink, type, palette, dashboard, paper-style, round13)` |
| **figureTitle / subtitle / venueBadge** | **0 / 0 / 0** | 无图内大标题、副标题、会议/年份徽章 |
| **panelShadow / panelRxUniform** | **0 / 0** | 无面板阴影；面板/列框 rx=0 |
| **iconTiles / genericLabels** | **0 / 0** | 无图标贴片；无占位标签 |
| **textScale / medianTextPctW** | **1.53%W / 1.19%W** | DSL 中位 18px（阈值 1.4%W）；SVG 中位 14px（阈值 1.0%W） |
| **mediaArtifacts** | **3** | `heatmap` ×3（另有真实 token 序列、`math`、`step_badge`） |
| **nativeCode / pseudoMath / disclaimers / mathLeak** | **0 / 0 / 0 / 0** | 无脚本泄漏、无伪 LaTeX、无免责批注、无公式命令泄漏 |
| **aspectRatio / equalPanels** | **1.55 / 0** | 宽高比 1.55；三列宽 304/316/472（核心 40.0%W） |
| **figureKind / codeBlocks / resultTables / lossCurves** | **method / 0 / 0 / 0** | 无代码块、无结果表/超参表、无 Loss 曲线 |
| **cartoonIcons** | **0** | 无机器人/书本/风景照/浏览器/数据库等卡通插画 |
| **panelArea** | **0.14** | 顶部示例条白底 `panel` 占 14%；三列为白底 `rect` 细边（白底不计入有色面板面积） |
| **overflow** | **0** | 无元素冲出面板/画布；每列 token 行左右内边距 ≥16px |
| **dupContent** | **0** | 无重复短 `chip_row`；token 序列为 8 项（One-Example-Through-All） |
| **tightSymbols** | **0** | 关系符号两侧留空格 |
| **thickStrokes** | **0** | >1.2px 描边占比 0%；结构描边 0.8–1.0px |
| **inkStrokePct / fills** | **69% / 20** | 墨色细描边为主；填充色 20 种 |
| **hueFamilies / saturatedHues** | **4 / 2** | 橙/蓝/青绿/红 4 色系；高饱和 2 族 |
| **typeSizes / textColors / strokeWidths / radii** | **5 / 5 / 3 / 2** | 字号 5 种；文字 5 色；线宽 3 级；圆角 2 级 |
| **grayTextPct / nearAlign** | **0% / 0** | 无灰字；无近失对齐 |
| **flowArrows / dashedZones / stepBadges** | **5 / 3 / 3** | 5 条跨面板箭头；3 处虚线（分隔线 + missed 单元 + 图例虚线块）；3 个编号徽章 |
| **rxUniformity / shadowDensity** | **0.54 / 0** | 圆角 2 级；无阴影 |
| **pastelArea / satArea / whiteArea** | **0 / 0.001 / 1** | 审计口径只统计 `rect/panel/zone` 填充（见 gap #4）；实际图中有浅色 token chip 与蓝色热图 |
| **prose / dashed / panels / customIllustrations / icons** | **0 / 2 / 0 / 3 / 0** | 全部名词短语；虚线容器 2；无彩色面板；3 个编号徽章；无通用图标 |

### geometry（`bin/geometry.mjs`）

```bash
node bin/geometry.mjs docs/validation/generation/conceptual_compare.sema
# PASS  atoms=127 text=68 shapes=49 edges=0
# overlap=0 crossings=0 labelOcclusion=0/0 whitespace=0.236
# alignment: within 0.5px of 4px grid=0.755 sharedEdges=0.608
# hierarchy: sizes=[24, 20, 18, 14] monotone=true
# contrast: min=5.47 violations=0
# palette: chromatic=7 neutral=8 colorblind=0
```

- 硬检查：overlap=0、labelOcclusion=0/0、contrast min=5.47（≥4.5）全部通过。
- 咨询项全部转绿：crossings=0、obstacles=0、whitespace=0.236（≥0.15）、alignment（within 0.755、shared 0.608）、hierarchy（4 级单调，步长 1.2/1.111/1.286）、palette（chromatic=7 ≤8）、colorblind（protanopia/deuteranopia 均 0）。
- `geometry.clean = true`。

### figure-audit（独立运行）

```bash
node skills/semagram-figure/scripts/figure-audit.mjs docs/validation/generation/conceptual_compare.sema
# DETAIL PASS [semagram] micro=13 types=3 textBlocks=0 ratio=1.00 concrete=illustration/data/tokens/math
# blocks: text:30 rect:16 chip_row:7 line:6 illustration:3 heatmap:3 math:3 panel:1 path:1
```

## 5. round 14 硬规则自检表

| # | 规则 | 本图落实 | 证据 |
| --- | --- | --- | --- |
| 1 | 主图只讲方法与创新，不做实验看板 | 删除 3 个 `code`、`table`、`bars`；只保留示例条 + 三机制列 + 图例 | `codeBlocks=0 resultTables=0 lossCurves=0` |
| 2 | 去卡通化 | 无卡通 `illustration`；仅 3 个 `step_badge`；机制用热图/矩阵、token 序列、弧线表达 | `cartoonIcons=0` |
| 3 | 极细描边 | 列框/示例条 0.8px `#cbd5e1`；token chip 0.8px `#475569`；热图高亮框 1.0px；箭头/弧线 1.2px | `thickStrokes=0 strokeWidths=3 inkStrokePct=69` |
| 4 | 计算图表达力，不靠大色块分区 | 白底 + 细浅边列 + 留白 + 对齐基准线；3 个放大的 8×8 热图作锚点；token 行与热图列对齐 | `panelArea=0.14 whitespace=0.236` |
| 5 | 零溢出 | 每列内边距 ≥16px；token 行完整落在列内；底部图例距下边缘 68px | `overflow=0`；A 269/272、B 277/284、C 426/440 |
| 6 | 不重复内容 | 同一 token 序列贯穿（8 项豁免）；核心列 3 个权重 chip 各 1 项 | `dupContent=0` |
| 7 | 符号间距 | 无紧贴关系符号；公式用 `math` | `tightSymbols=0` |
| 8 | 真实数据缩略图/真实权重 | 3 个非对角因果热图（每行和为 1）；`cat` 权重 0 / 0.34 / 0.46 与 `cat .46` 一致 | `mediaArtifacts=3`；`concrete=illustration/data/tokens/math` |
| 9 | round 13/13b/13c 规则 | 无图内标题/副标题/venue 徽章；无面板阴影；无统一 rx=16；无图标贴片；无占位标签；中位字号 1.53%W；真实产物 3；无 `[native code]`/伪 LaTeX/免责批注；宽高比 1.55；面板不等宽；无 `mathLeak`；反馈/流程箭头不穿内容；One-Example-Through-All；英文 + Arial + Cambria Math | 见 §4 全部指标 |

## 6. 生成轮次与每轮改动

| 轮次 | 改动 | 结果 |
| --- | --- | --- |
| **R1** | 重写 `.sema`：1180×760；顶部白底示例条（token chip + `long-range link` 弧线）；3 个不等宽白底细边列（304/316/472）；每列 badge + 标题 + 参数 + token 行 + 8×8 热图（224/232/240）+ 公式 + 结论；核心列 top-3 权重 chip；列间箭头；虚线分隔 + 7 项图例。 | `style-audit` 1 告警：`rxUniformity=1`（热图 cell rx=2 与高亮框/图例同 rx）。目检：核心列 top-3 chip 横向排布冲出画布右边界（`chip_row` 只能横向）。 |
| **R2** | ① 热图 `rx=0`（方格式矩阵，消除 192 个 rx=2 cell）；② 图例色块 `rx=4`、无边框色块加 `stroke=none`、位置吸附 4px 网格；③ 修复 `rxUniformity`。 | `style-audit` 0 告警；目检仍发现 top-3 chip 横向溢出（`chip_row` 无纵向模式），A/B 热图偏小、右侧留白偏多。 |
| **R3** | ① 核心列 top-3 权重改为 3 条独立 `chip_row` 纵向堆叠（`cat .46` / `it .34` / `mat .20`，x=960，y=468/502/536）；② A/B 热图放大到 224/232，同步重算第 8 行/`cat` 单元高亮框与 `×` 坐标，公式/标注下移。 | `style-audit` 0 告警；`geometry` PASS（clean=true）；目检无溢出、热图更突出。 |
| **R4** | ① 核心列热图放大到 256×256（21.7%W×33.7%H），同步重算高亮框；② 核心列右侧标注/权重 chip 右移到 x=976；③ 热图下方 `query rows · key cols` / `causal mask` 下移到 y=568/598。 | `verify --design --strict --geometry` PASS；`style-audit` 0 告警；目检核心列更饱满、留白均衡。 |
| **R5** | ① 核心列 `cat .46` 权重 chip 改为粉色 `#fecdd3`（与 target `cat` 语义色一致），`it .34` / `mat .20` 保持青绿；② 最终渲染与门禁复核。 | `verify` PASS；`style-audit` 0 告警；`geometry` clean=true；目检语义色贯穿一致。 |

## 7. 审美自评

- **优点**：整体已从「技术海报」转为「白底 + 矩阵锚点 + 细浅边 + 留白」的 Method Figure：顶部一个真实示例条（token 序列 + long-range 弧线）→ 三个不等宽机制列（核心列 40%W）→ 底部图例；没有任何代码块/结果表/柱状图/Loss 曲线；3 个 8×8 因果热图放大到 224/232/256，非对角真实权重，Sliding window 的 `cat` 漏检用红色虚线框 + `×` 明确标出，Dense global / Learned sparse 用红色实线框标出找到 `cat`；token 行与热图列对齐，query `saw` / target `cat` 语义色贯穿顶部示例、三列 token 行、热图高亮与核心列权重 chip；描边 0.8–1.2px、无粗黑边、无阴影；字号 24/20/18 + 14，中位 1.53%W；配色 4 色系 + 中性灰白，图例完整、色盲安全；所有审计 0 告警、geometry clean。
- **与顶会原图的差距**：① 顶会原图常用真实照片/渲染/截图作锚点，本图是概念对比，没有自然图像，靠热图/真实 token 序列/公式承担真实感；② 热图是示例注意力分布（非真实模型输出），但数值与示例、权重 chip 一致，且图内无免责批注；③ 列间箭头较短（20px 间隙内 16px 箭头），视觉上不如大流程图的长箭头醒目；④ 三列白底细边比 HD16 的「完全无边框」略多一层框线，但符合「白底 + 细浅边」规则并明确 token 内边距；⑤ 核心列底部仍有约 40px 留白，可再放一个小的「top-3 of 8 keys」注释，但当前留白也符合呼吸感要求。
- **结论**：达到 round 14 硬规则与 0 告警门禁，风格上已从「技术海报/实验看板」转为「白底 + 矩阵锚点 + 细浅边 + 留白」的 Method Figure；若继续打磨，优先补真实模型注意力矩阵或把列间箭头改为更长的跨区流程线。

## 8. 引擎与流程 gap 清单

1. **`chip_row` 只支持横向排布（引擎）**：核心列 top-3 权重 chip 需要纵向堆叠，只能拆成 3 条 `chip_row`（每条 1 项）。建议 `chip_row` 增加 `dir=h|v`（或 `cols=` 自动换行），避免手写多条。
2. **`panelArea` 只统计 `panel` 行（审计）**：本图三列用白底 `rect` + 0.8px 浅灰细边（规则 24 明确允许「白底 + 细浅边」），`panelArea` 只报顶部示例条 0.14；若未来有人用白底 `panel` 画三列，会被误报为 >0.35。建议 `panelArea` 只统计非近白填充的 `panel`/`rect`，或文档明确「白底细边不计入」。
3. **`rxUniformity` 只看 DSL `rect`/`panel` 行（审计）**：`chip_row` 的 rx=4 与 `heatmap` cell 的 rx=2 不计入，导致 R1 中 192 个热图 cell（rx=2）把 `rxUniformity` 推到 1.0；改成热图 `rx=0` + 图例色块 `rx=4` 后才降到 0.54。建议把 `chip_row`/`heatmap` 纳入圆角统计，或明确只统计作者显式 `rect`/`panel`。
4. **`pastelArea`/`satArea`/`whiteArea` 只统计 `rect`/`panel`/`zone` 填充（审计）**：`chip_row` 的浅色 token chip 与 `heatmap` 的蓝色矩阵都不计入，导致本图报 `pastelArea=0`、`whiteArea=1`，与目检不符（实际有大量浅色 chip 与蓝色热图）。建议 painter's algorithm 展开 `chip_row`/`heatmap` 填充，或在报告中注明口径。
5. **`inkStrokePct` 不统计 `<line>` 箭头（审计）**：`line` 编译为 `<line>`，不在 `<(rect|polygon|circle|path)>` 正则内，箭头颜色不影响 `inkStrokePct`；同时 `chip_row` 的 0.8px 描边贡献了大部分墨色占比。若按规则 23 把 token chip 改为无边框，`inkStrokePct` 可能跌破 40% 触发 `inkOutline`。建议把 `<line>` 纳入统计，或在无边框 chip 场景放宽 `inkOutline`。
6. **`overflow` 把 `chip_row` 当成单个芯片（审计）**：`overflow` 读取 `chip_row` 的 `w=`（单芯片宽）而非 `n*w + (n-1)*gap`，因此无法检测 token 行整体冲出面板（R1 的 top-3 横向溢出就是目检发现的，审计未报）。建议 `overflow` 对 `chip_row` 计算总宽。
7. **`textScale` 与 SVG `medianTextPctW` 口径不同（审计）**：`textScale` 只统计 DSL `text` 行（本图 18px = 1.53%W），SVG `medianTextPctW` 还统计 `chip_row`/`step_badge` 内部文字（本图 14px = 1.19%W）。两者都过各自阈值，但同一张图出现两个「中位字号」容易误读；建议统一口径或在报告中并列说明。
8. **`heatmap` 缺少行/单元高亮 API（引擎）**：第 8 行与 `cat` 单元的高亮框只能按 `cw=(w-7*gap)/8` 手算坐标 + `snap=0` 画 `rect`，3 个热图各 2 个框共 6 处手算。建议 `heatmap` 支持 `highlight_rows=` / `highlight_cells=`（或 `outline=`）。
9. **`step_badge` 内部字号进入 `typeSizes`（引擎/审计）**：`size=28` 的徽章文字渲染为 12.34px，成为第 5 种字号；本图未超 7 种上限，但若与 12–13px 小字同图可能撞车。建议审计对 `illustration` 内部文字不计入 `typeSizes`（与 `math` 内部上下标同理）。
10. **流程 gap：主工作区被并行 subagent 共享切换分支**：本轮主工作区在 `gen/architecture_transformer-r14` 与 `gen/paper_wkm-r14` 之间切换，若直接在其中 `git checkout -b` 会互相覆盖。建议父代理为每个 subagent 预建独立 worktree，或在任务说明中要求 subagent 自行 `git worktree add`（本任务已按后者处理）。
11. **流程 gap：图库缺少「注意力机制对比」专门参考**：`docs/gallery` 的 conceptual 参考以多模态/扩散/推理为主，没有「稀疏注意力 vs 全注意力」矩阵对比图；本轮借用 A01/C02/HD16/HD20 的通用语法（无标题、白底、矩阵锚点、真实示例、无底部看板）。建议补 1–2 张带矩阵/序列对比的 conceptual 参考图。
