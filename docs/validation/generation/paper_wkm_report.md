# paper_wkm — 顶会 teaser Method Figure 重做（round 14）

## 1. 任务与交付

- 论文：**Agent Planning with World Knowledge Model**（Qiao et al., NeurIPS 2024, arXiv:2405.14205）。
- 目标：按 `docs/GENERATION_GAP_ANALYSIS_R14.md` 与 `docs/STYLE_GUIDE.md` §0 第 21–28 条，把 round 13 的「技术海报」重做成「顶会论文 Method Figure」：删掉底部结果看板（WKM gain `bars` + Main results `table`）、删掉橙色卡通机器人 / `book` / `photo_frame` 等卡通插画；改用几何化知识卡片（细浅边圆角 rect + 2 行文字）、点阵（小圆点网格）、`box3d` 立方体 B，并在右侧蓝面板内加清晰数据流箭头；保留并放大两棵搜索树（细 0.8–1.2px 图结构）、(a)/(b) 对比、真实 ALFWorld 任务与 expert/sampled 动作序列（底部留 ≥24px 边距）、One-Example-Through-All（egg in fridge → clean in sinkbasin）；修掉机器人挤压面板、底部结果表外轨虚线逻辑不通、底部轨迹贴死画布下边缘。
- 交付：
  - `docs/validation/generation/paper_wkm.sema`
  - `docs/validation/generation/paper_wkm.svg`（1200×760，Arial + Cambria Math，纯矢量，28,035 bytes）
  - `docs/validation/generation/paper_wkm_report.md`（本文件）
- 分支：`gen/paper_wkm-r14`（基于 `feat/round-13` `9772403b8`，含 round 14 新审计检查与 `canvas figure=method|data` 豁免）。提交：见 `git log gen/paper_wkm-r14 -1`（`Redo paper_wkm as a Method Figure (round 14)`；未 push、未开 PR）。

## 2. 论文方法摘要

- 问题：LLM agent 做交互式规划（POMDP）时，早期环境信息少 → **blind trial-and-error**；后期信息冗余 → 对当前世界状态认知混乱 → **hallucinatory actions**。
- 人类有 mental world knowledge model：任务前提供 **global task knowledge**（环境/任务常识、workflow），任务中维护 **local state knowledge**（当前世界状态认知）。
- 方法：参数化 **World Knowledge Model (WKM)**，与 agent 模型用 LoRA 共享同一 backbone。
  - **Task knowledge synthesis**：expert 轨迹（chosen）vs experienced agent 采样轨迹（rejected）对比，自合成 task knowledge κ。
  - **State knowledge summarization**：对 expert 轨迹每一步自总结 state knowledge s_t，组成 `(a_t, s_t, a_{t+1})` 三元组，构建 **state knowledge base B**（检索而非直接拼进上下文）。
  - **Inference**：WKM 先由任务 u 生成 κ 拼进历史 `h_t=(u,κ,a0,o0,…,at,ot)` 做全局引导；每步 WKM 由 h_t 生成 s_t，以 s_t 为 query 在 B 中做 kNN 检索，统计 next action 得到 `P_know`；agent 给出 `P_agent`；加权融合 `a_{t+1} = argmax(γ·p_agent + (1−γ)·p_know)`。
- 真实示例（论文 §1 / Figure 1 讨论）：任务 **“put a clean egg in microwave”**；expert 动作含 `go to fridge 1`、`open fridge 1`、`take egg 2`、`clean egg 2`；sampled 轨迹含 `go to countertop 1`、`go to countertop 2`；task knowledge 含 `egg in fridge` → `clean in sinkbasin`。

## 3. Retriever：同类顶会原图观察

用 `read` 看了 `docs/gallery/` 的 8 张同类原图（按 `index.json` 的 pattern 选 teaser / framework / pipeline / conceptual）：

| 图 | 版式 | 信息分工 | 几何表达 / 质感 | 本轮借鉴 |
| --- | --- | --- | --- | --- |
| F01（NeurIPS 2024, framework） | 左黄右蓝两面板 teaser | 只讲 (a) trial-and-error vs (b) WKM 数据流；无底部结果表 | 大搜索树、红失败/绿正确路径、task/state knowledge、轨迹 | 内容结构：两面板对比、搜索树主锚点、红/绿路径、真实任务与轨迹 |
| HD13（ICLR 2027, pipeline） | 白底 + 虚线分组 + 小粉彩模块 | 只讲 skill 构建/训练/推理数据流；无底部实验看板 | 细箭头、细虚线框、公式内联、大量留白 | **最接近本轮气质**：白底、细浅边、细箭头、留白、无看板 |
| HD06（AAAI 2027, framework） | 白底 + 虚线分组 + 编号步骤 | 只讲记忆构建/检索/验证流程 | 真实数据缩略图、细边、编号徽章 | 白底 + 虚线分区 + 编号徽章 + 真实数据缩略图 |
| S01（ICML 2025, teaser） | 上下对比 + 中间大渐变条 | 只讲 locate-then-edit 对比 | 红/绿语义对比、大标签、真实文本 | 红/绿语义对比、大标签、示例贯穿 |
| P02（ACL 2026, teaser） | 4 步流程 + 右侧评估列 | 流程 + 评估 | 真实表格/折线/柱状图 | 反例：底部/右侧实验看板会抢主体；本轮明确不做 |
| HD21 / HD22 / HD25（teaser） | 真实图像/渲染网格为主 | 只讲输入→输出与核心生成机制 | 真实数据缩略图、细边、留白 | 真实数据缩略图优先于卡通图标；主图不做结果表 |

结论：顶会 Method Figure 的共同点是「**主图只讲数据流与核心创新** + 白底/极浅底 + 0.5–0.75pt 细描边 + 张量/矩阵/节点-边图等几何表达 + 15–20% 呼吸留白 + 对齐基准线 + 清晰数据流箭头」；底部塞结果表/柱状图/Loss 曲线/代码块是技术海报味。本轮以 HD13 的「白底 + 细边 + 留白」为气质基准，以 F01 的「两面板对比 + 搜索树 + 红/绿路径 + 真实轨迹」为内容基准。

## 4. Planner：结构规划（12 行）

1. 画布 **1200×760**（宽高比 **1.58**，落在 1.3–1.8），白底，Arial，`snap=4`，`rect_rx=0`，`figure=method`；**不写图内标题/副标题/venue 徽章**。
2. 顶部只留 4 项图例（failed trial 红箭头 / correct path 青绿箭头 / task knowledge 蓝块 / state knowledge 青绿块）；**不放机器人**。
3. 两个不等宽面板：**(a)** `x=24 y=72 w=472 h=300`（暖黄 `#fff8e6`），**(b)** `x=536 y=72 w=576 h=300`（浅蓝 `#eef6ff`）；细浅边 `#e2e8f0 sw=0.8 rx=8`，无阴影；面板底色面积 `(472+576)×300 / (1200×760) = 34%`（≤35%）。
4. 面板 (a)：任务条 “Task: put a clean egg in microwave” → 编号徽章 ① “Blind trial-and-error” → **240×~180 细线搜索树**（红失败路径 + 叶子 ✗）→ 右列：无刻度 Action probs 条形图（heat 红 / clean、take 灰）、红框 “hallucinatory action”、策略公式 `a_{t+1} ~ π_θ`。
5. 面板 (b)：编号徽章 ② “WKM-guided planning” → **240×~180 细线搜索树**（青绿正确路径 + 叶子 ✓）→ 右列：**Task knowledge 卡片**（κ；`egg in fridge` / `→ clean in sinkbasin`）、**State knowledge 卡片**（s_t；`egg in hand` / `next: sinkbasin`）、**8×3 点阵热图**（非对角权重）、**`box3d` 立方体 B**、融合公式 `a_{t+1} = argmax_α[γ p_agent + (1−γ) p_know]`。
6. 面板 (b) 内数据流箭头：Task 卡片 → 树根（蓝，全局引导）；Task 卡片 → 融合公式（κ）；State 卡片 → 点阵（`query`）；点阵 → 立方体 B（`kNN`）；立方体 B → 融合公式（`p_know`）。
7. 跨面板箭头：(a) → (b) 的 “WKM” 箭头；(b) → 底部 Expert path 的青绿箭头。
8. 虚线分隔 `y=416`；底部带：**Trajectory comparison** → **Expert path**（4 个青绿 chips：`go to fridge 1` / `open fridge 1` / `take egg 2` / `clean egg 2`）+ `→ clean in sinkbasin`；**Sampled path**（2 个红 chips：`go to countertop 1` / `go to countertop 2`）+ ✗。
9. 外轨虚线反馈回路：Sampled path 右端 → 右侧外轨 `x=1140` → Task knowledge 卡片右缘，标注 `knowledge synthesis`（语义：expert vs sampled 轨迹对比合成 task knowledge κ）。
10. 底部边距：最低元素 `knowledge synthesis` 基线 `y=648`，画布高 760 → **112px 底部留白**（≥24px，不贴边）。
11. 色系：极浅黄/蓝面板底 + 红 `#be123c`（失败/幻觉）+ 青绿 `#0f766e`（正确/state）+ 蓝 `#1d4ed8`（task knowledge）+ 中性 slate `#475569`/`#334155`/`#111827`；3 个高饱和色系 + 中性灰。
12. 字号：22 面板标题 / 20 分区标题 / 18 正文与标签 / 16 注释与 chips；`text` 中位 18px = **1.5%W**；几何留白 `whitespace=0.421`，白底面积 66%。

## 5. Stylist / Visualizer：关键实现

- **去卡通化**：0 个 `robot` / `book` / `photo_frame` / `document` / `database` / `server` / `cloud` / `brain` / `lightbulb` / `magnifier` / `gear` / `flask` / `user` / `folder` / `chart`；只保留 `step_badge` ×2（编号阶段徽章）、`box3d` B、`heatmap` 点阵、`bars` 动作概率、`chip_row` ×2。
- **搜索树**：用 `line` + `circle` 手绘（普通边/节点 `#475569 sw=0.8`，高亮路径 `sw=1.2`，节点 `r=5/6.5`，叶子 ✗/✓），每棵 15 节点、240×~180px。原因：`search_tree` 插图内部固定 `#1e293b` 描边且视觉线宽约 2px（`sw = 2.0/scale`），没有 `sw=` 覆盖，无法满足 round 14 的 0.7–1.0px 细描边；手绘图结构同时满足「保留并放大搜索树」与「细描边」。
- **知识卡片**：细浅边圆角 rect（`rx=6 sw=0.8`，task 卡 `#eff6ff` + `#93c5fd`，state 卡 `#ecfdf5` + `#6ee7b7`）+ 2 行文字；task 卡 `egg in fridge` / `→ clean in sinkbasin`，state 卡 `egg in hand` / `next: sinkbasin`。
- **点阵**：`heatmap` 8×3、`gap=4 rx=4`、`colors="#f1f5f9,#bfdbfe,#1d4ed8"`、非对角权重（0.9 / 0.8 / 0.7 / 0.8 分布在非对角位置），视觉上读作小圆点网格，同时计入真实数据缩略图（`mediaArtifacts`）。
- **立方体 B**：`box3d` 64×40 `depth=8`，`fill=#dbeafe top=#bfdbfe side=#93c5fd`，`stroke=#475569 sw=0.8`，`label="B" label_size=18 label_color=#111827`。
- **数据流箭头**：面板 (b) 内 5 条（Task→树根、Task→公式、State→点阵、点阵→B、B→公式）+ 跨面板 WKM 箭头 + (b)→Expert path 箭头 + 外轨虚线反馈回路。
- **One-Example-Through-All**：任务 `put a clean egg in microwave` → task knowledge `egg in fridge → clean in sinkbasin` → state knowledge `egg in hand / next: sinkbasin` → expert path `go to fridge 1 / open fridge 1 / take egg 2 / clean egg 2` → `→ clean in sinkbasin`；sampled path 作为反例。
- **反馈回路走外轨**：`path d="M 534 594 L 544 594 L 544 624 L 1140 624 L 1140 156 L 1096 156"`，正交折线、虚线 `dash="5,4"`，不穿任何子框/文字；替代 round 13 从底部结果表绕回右上角的不合理虚线。
- **无实验看板**：无 `table`、无 `curve`、无 `code`、无底部 WKM gain `bars`；保留的 `bars` 仅表达 (a) 中无刻度的动作概率排序（机制微图，非实验结果）。
- **公式全部 `math`**：4 个公式（`\kappa`、`s_t`、`a_{t+1} \sim \pi_{\theta}`、`a_{t+1} = \argmax_{\alpha}[\gamma p_{\mathrm{agent}} + (1-\gamma) p_{\mathrm{know}}]`），渲染后 `mathLeak=0`。
- **其他**：无图内标题/副标题/venue 徽章；无面板阴影；无统一 rx=16；无图标贴片；无占位标签；无 `[native code]`；无伪 LaTeX；无免责批注；无重复 `chip_row`；关系符号两侧留空格。

## 6. Critic：最终门禁结果

命令：

```bash
node skills/semagram-figure/scripts/verify.mjs docs/validation/generation/paper_wkm.sema \
  --design --strict --geometry --outdir .tmp_gen/paper_wkm
node skills/semagram-figure/scripts/style-audit.mjs docs/validation/generation/paper_wkm.sema
node skills/semagram-figure/scripts/figure-audit.mjs docs/validation/generation/paper_wkm.sema
node bin/geometry.mjs docs/validation/generation/paper_wkm.sema
node skills/semagram-figure/scripts/compile.mjs docs/validation/generation/paper_wkm.sema \
  -o docs/validation/generation/paper_wkm.svg --png .tmp_gen/paper_wkm/paper_wkm.png
```

结果：**VERIFY PASS**（`report.ok = true`），`style-audit` **0 告警**，`geometry` **PASS / clean=true**，`detail-audit` **PASS**。

| 步骤 | 结果 | 明细 |
| --- | --- | --- |
| compile | ok | `semagram; 1200x760`，lint 0 告警 |
| pptx-audit | ok | `shapes=172 equations=4 fonts=Arial/Cambria Math` |
| detail-audit | ok | `micro=7 types=5 textBlocks=0 ratio=1.00 concrete=illustration/threeD/data/tokens/math` |
| style-audit | ok（advisory） | `ok (bands, panels, history, legend, ink, type, palette, dashboard, paper-style, round13)`，0 告警 |
| geometry | ok | `overlap=0 crossings=0 labels=0/0 contrast=5.02`；`atoms=87 text=37 shapes=47 edges=0`；`whitespace=0.421`；`alignment within=0.925 sharedEdges=0.621`；`hierarchy sizes=[20,18,16] monotone=true`；`palette chromatic=7 neutral=12 colorblind=0` |
| complexity | ok | `primitives=168 (text=62 rect=43 line=40 path=21 polygon=2) svg=27KB`；上限 1500/800/1536KB |
| review | skip | 无 `--ref`（`--design` 模式像素复核为咨询项） |
| PowerPoint open | 未跑 | `verify` 提示 `NOT delivery-ready: PowerPoint open test required`；本轮只交付 `.sema`/`.svg`，未跑 `--open` |

**style-audit 全量指标（round 13 / 13b / 13c / 14，0 告警）**：

| 指标 | 值 | 指标 | 值 |
| --- | --- | --- | --- |
| `figureTitle` | **0** | `subtitle` | **0** |
| `venueBadge` | **0** | `panelShadow` | **0** |
| `panelRxUniform` | **0** | `iconTiles` | **0** |
| `genericLabels` | **0** | `textScale` | **1.5%W** |
| `mediaArtifacts` | **2** | `nativeCode` | **0** |
| `pseudoMath` | **0** | `disclaimers` | **0** |
| `aspectRatio` | **1.58** | `equalPanels` | **0** |
| `mathLeak` | **0** | `figureKind` | **method** |
| `codeBlocks` | **0** | `resultTables` | **0** |
| `lossCurves` | **0** | `cartoonIcons` | **0** |
| `panelArea` | **0.34** | `overflow` | **0** |
| `dupContent` | **0** | `tightSymbols` | **0** |
| `thickStrokes` | **0** | `medianTextPctW`（SVG 级） | **1.33%W** |
| `grayTextPct` | **0%** | `inkStrokePct` | **59%** |
| `fills` | **21** | `hueFamilies` | **4** |
| `saturatedHues` | **4** | `typeSizes` | **5** |
| `textColors` | **5** | `strokeWidths` | **2** |
| `radii` | **4** | `nearAlign` | **0** |
| `flowArrows` | **5** | `dashedZones` | **2** |
| `stepBadges` | **2** | `whiteCards` | **0** |
| `cardGrid` | **0** | `headerBars` | **0** |
| `pastelArea` | **0.34** | `satArea` | **0.001** |
| `whiteArea` | **0.66** | `shadowDensity` | **0** |
| `rxUniformity` | **0.38** | `prose` | **0** |
| `placeholderTokens` | **0** | `genericIcons` | **0** |
| `dots` | **30** | `panels` | **2** |
| `saturatedPanels` | **0** | `bands` | **0** |
| `blockArrows` | **0** | `dashed` | **0** |
| `assets` | **0** | `customIllustrations` | **2** |
| `icons` | **0** | `threeD` | **1** |

**detail-audit blocks**：`line:38 circle:30 text:27 rect:6 math:4 panel:2 illustration:2 chip_row:2 bars:1 heatmap:1`。

**probe（最终 PNG）**：`1200x760 ink=39.9% bg=#ffffff palette=8 blocks=14 text=40`（非白像素 39.9%；`text` 为 probe 上限 40）。

## 7. round 14 硬规则自检表

| # | 规则 | 本轮落实 | 证据 |
| --- | --- | --- | --- |
| 21 | 主图只讲方法与创新，不做实验看板 | 删掉底部 WKM gain `bars` 与 Main results `table`；无 `code`/`code_window`/`curve`；仅保留 (a) 无刻度动作概率 `bars`（机制微图）、点阵 `heatmap`、`box3d` B、`chip_row` 轨迹 | `codeBlocks=0 resultTables=0 lossCurves=0`；目检无底部看板 |
| 22 | 去卡通化 | 删掉机器人、`book`、`photo_frame`；无任何 `CARTOON_KINDS` 插图；改用 `step_badge`、`box3d`、`heatmap` 点阵、`bars`、`chip_row` | `cartoonIcons=0`；`customIllustrations=2`（仅 step_badge） |
| 23 | 极细描边 | 结构描边 0.8px（`#475569`/`#e2e8f0`/`#cbd5e1`），数据流 1.0px，高亮路径/跨面板 1.2px；无 >1.2px 描边；无粗黑描边 | `thickStrokes=0`；`strokeWidths=2`；`inkStrokePct=59%` |
| 24 | 计算图表达力，不靠大色块分区 | 面板底色面积 34%；白底 + 留白 + 对齐基准线 + 清晰数据流箭头；搜索树/知识卡片/点阵/立方体 B/公式几何表达机制 | `panelArea=0.34`；`whitespace=0.421`；`whiteArea=0.66`；`pastelArea=0.34` |
| 25 | 零溢出 | 面板内边距 ≥20px；标题与下划线留 6px；底部最低元素距画布下边缘 112px | `overflow=0`；目检无压边/溢出 |
| 26 | 不重复内容 | Expert path（4 项）与 Sampled path（2 项）`chip_row` 不同；无重复 verdict chips；每块信息只出现一次 | `dupContent=0` |
| 27 | 符号间距 | 公式 `a_{t+1} = \argmax_{\alpha}[\gamma p_{\mathrm{agent}} + (1-\gamma) p_{\mathrm{know}}]`、文本 `→ clean in sinkbasin` 关系符号两侧留空格 | `tightSymbols=0` |
| 28 | 真实数据缩略图 | 点阵 `heatmap` 用非对角权重（0.9/0.8/0.7/0.8）；`box3d` 立方体 B；真实 ALFWorld 动作序列；无风景照/几何占位 | 目检 + 源码；`mediaArtifacts=2` |
| 13 | 无图内标题/副标题/venue 徽章 | 无图内大标题/副标题/会议年份；只有面板标题与分区标题 | `figureTitle=0 subtitle=0 venueBadge=0` |
| 13 | 面板平涂、无阴影、无统一 rx=16 | 两面板极浅黄/蓝平涂 + 细浅边 `sw=0.8 rx=8`，无阴影 | `panelShadow=0 panelRxUniform=0` |
| 13 | 无图标贴片、无占位标签 | 0 个 `icon`；无 `Dataset 1/2/3`、`Baseline A/B/C` 等 | `iconTiles=0 genericLabels=0` |
| 13 | 字号放大 | 4 级字号（22/20/18/16）；`text` 中位 18px = 1.5%W | `textScale=1.5`；SVG 级 `medianTextPctW=1.33` |
| 13 | 真实产物 ≥2 类 | `bars`（动作概率）+ `heatmap`（点阵）+ `box3d` B + `chip_row` 轨迹 + `step_badge` | `mediaArtifacts=2`；detail `concrete=illustration/threeD/data/tokens/math` |
| 13b | 零渲染硬伤 / 无伪公式 / 无免责批注 | 无脚本泄漏；公式全部 `math`；无「示意/非真实/illustrative」 | `nativeCode=0 pseudoMath=0 disclaimers=0` |
| 13b | 宽高比 / 面板不等宽 | 1200×760 = 1.58；面板 472 vs 576 | `aspectRatio=1.58 equalPanels=0` |
| 13c | 公式必须真的渲染出来 | 4 个 `math` 公式均渲染，无字面反斜杠 | `mathLeak=0`；目检 |
| 18 | 反馈回路走外轨 | 外轨正交虚线 `path` 从 Sampled path 绕右侧到 Task knowledge 卡片，不穿子框/文字；语义为 knowledge synthesis | 目检；`geometry overlap=0 crossings=0` |
| 16 | One-Example-Through-All | `put a clean egg in microwave` → `egg in fridge → clean in sinkbasin` → `egg in hand / next: sinkbasin` → expert path → `→ clean in sinkbasin` | 目检 + 源码 |
| 19 | 统一英文排版 | 全英文 + Arial + Cambria Math；线宽/圆角/配色统一 | `fonts=Arial/Cambria Math`；目检 |

## 8. 生成轮次与每轮改动

- **Round 1（初稿重写）**：按 Planner 重写 `.sema`：1200×820 两面板 Method Figure；删掉机器人/`book`/`photo_frame`、底部 WKM gain `bars` 与 Main results `table`；手绘两棵细线搜索树（红失败路径 / 青绿正确路径 + ✗/✓）；右面板加 Task/State 知识卡片、8×3 点阵 `heatmap`、`box3d` B 与 5 条数据流箭头；底部真实 Expert/Sampled 轨迹 chips；外轨虚线反馈回路。首轮 `style-audit` **0 告警**、`verify --design --strict --geometry` **PASS**（审计拦截项：无）。目检发现：底部留白过大（1200×820 下内容止于 y≈576，底部空 244px）；融合公式上方两条箭头末端与公式贴得较近。
- **Round 2（压缩画布 + 箭头避让）**：画布 1200×820 → **1200×760**（面板底色面积 34%）；Task/State 卡片、点阵、立方体 B 上移；融合公式箭头 `y2` 336/338；✓ 标记移到叶子右侧 `(796,336)`；底部带整体上移。目检发现：`Sampled path` 标签（约 125px 宽）与第一个 chip（`x=136`）贴得太近/轻微重叠。
- **Round 3（标签避让 + 底部带下移平衡）**：两行 chips `x=136 → 156`，Expert 注释 `x=920 → 940`，✗ `x=532 → 552`，反馈回路起点 `x=514 → 534`；底部带整体下移 24px（分隔线 392→416、分区标题 440→464、Expert chips 476→500、Sampled chips 548→572、反馈横线 600→624、`knowledge synthesis` 624→648、(b)→Expert 箭头 `y2` 472→496）。目检：标签与 chip 间距清晰，底部留白 112px，上下更平衡。
- **Round 4（公式箭头净空）**：Task 卡片→公式箭头 `y2` 336→334，立方体 B→公式箭头 `y2` 338→334，使箭头尖端与融合公式顶部留出清晰间隙。最终 `style-audit` 0 告警、`verify` PASS、`geometry` PASS。
- **审计拦截项**：无（首轮 `style-audit` 与 `verify` 即通过）；4 轮迭代均由渲染 PNG 目检驱动（底部留白、标签贴边、箭头贴公式）。
- **环境备注**：本机 `python3` 是 Windows Store 占位（exit 49），一次 heredoc 编辑未生效；已改用真实 `python` 重新应用并核对源码。此为本地环境问题，与图本身无关。

## 9. 审美自评

- **优点**：
  - 气质已从「技术海报」转为「Method Figure」：白底、极浅黄/蓝面板 + 0.8px 细浅边、无卡通图标、无底部结果表/柱状图/Loss 曲线/代码块；留白 42.8%（几何）/ 66% 白底。
  - 信息分工清晰：左 (a) 传统 agent 的 blind trial-and-error（红失败路径 + 幻觉动作 + 无刻度动作概率），右 (b) WKM 引导（青绿正确路径 + Task/State 知识卡片 + 点阵 + 立方体 B + 融合公式）；跨面板 WKM 箭头与 (b)→Expert path 箭头把对比关系串起来。
  - 右面板数据流完整：Task 卡片 → 树根（全局引导）、Task 卡片 → 公式（κ）、State 卡片 → 点阵（query）、点阵 → 立方体 B（kNN）、立方体 B → 公式（p_know）；箭头均为细线 + 小箭头，不抢主体。
  - One-Example-Through-All 贯穿：任务 `put a clean egg in microwave` → `egg in fridge → clean in sinkbasin` → `egg in hand / next: sinkbasin` → expert 动作 `go to fridge 1 / open fridge 1 / take egg 2 / clean egg 2` → `→ clean in sinkbasin`；sampled 轨迹 `go to countertop 1 / go to countertop 2` 作为反例。
  - 反馈回路语义合理：sampled 轨迹 → 外轨虚线 → Task knowledge 卡片，标注 `knowledge synthesis`，替代 round 13 从底部结果表绕回的不合理虚线；不穿任何文字/子框。
  - 配色克制：极浅黄/蓝底 + 红 `#be123c` / 青绿 `#0f766e` / 蓝 `#1d4ed8` 三个语义色 + slate 中性色；高饱和面积 0.1%；色盲检查 0 告警。
  - 字号与排版：4 级字号（22/20/18/16），中位 18px = 1.5%W；Arial + Cambria Math；公式全部真实渲染；底部留白 112px，无贴边。
- **不足**：
  - 搜索树是手绘 15 节点二叉树，分支丰富度不如论文原图的搜索树；仅高亮路径叶子有 ✗/✓ 标记。
  - 点阵是 8×3 小热图，读作点阵/权重缩略图，但不是完整的 knowledge-base embedding 可视化。
  - 融合公式为 16px（略小于正文 18px）以适配面板并避开箭头；(a) 中策略公式缩短为 `a_{t+1} \sim \pi_{\theta}` 以避免溢出。
  - 底部 `knowledge synthesis` 下方仍有约 112px 留白，整体略偏上；作为呼吸留白可接受，但若再压缩画布会逼近 35% 面板面积上限。
  - (a) 中动作概率 `bars` 是无刻度机制排序（非真实实验数据）；真实数据缩略图主要是点阵 `heatmap`。
  - 立方体 B（64×40）相对知识卡片偏小；若右面板再宽 40–60px 可放大。

## 10. 引擎与流程 gap 清单

1. **`search_tree` 插图无法调细描边**：内部硬编码 `#1e293b` 描边，视觉线宽固定约 2px（`sw = 2.0/scale`），没有 `sw=`/`stroke=` 覆盖；与 round 14「0.7–1.0px 细描边」冲突。本轮改用手绘 `line`/`circle` 图结构。建议给 `search_tree` 增加 `sw=`/`stroke=`/`node_r=`/`leaf_markers` 参数，或新增 `graph_tree` 原子。
2. **`step_badge` 内部白字计入 `textColors`**：SVG 级 `textColors` 上限 5，`step_badge` 的白字占 1 个名额，迫使其余文字只用 4 色。建议跳过插图内部文字，或豁免深底徽章白字。
3. **`style-audit` 的 `overflow` 对 `math` 宽度估计偏保守**：用 `plain.length * size * 0.56` 估算，导致融合公式只能降到 16px、策略公式被迫缩短；实际渲染宽度明显更小。建议用实测 math 宽度或更小的系数。
4. **`panelArea` 不区分填充色**：所有 `panel` 行都计入 35% 预算，即使白底 + 细浅边（round 14 明确允许）也占额度。建议对近白面板豁免或降权。
5. **`dots` 检查把图节点当图例圆点**：所有 `circle`（搜索树 30 个节点）都计入 `dots`，要求存在 legend 词或 24px 内标签；本轮靠 `query` 标签通过。建议区分图结构节点与图例圆点。
6. **`geometry` 的 `obstacles` 只检查 `edge` 原子**：带 `arrow=` 的 `line`/`path` 不进入障碍检查；本图外轨反馈回路是 `path`，`obstacles=0` 实际未检查该路径。建议把带箭头的 `line`/`path` 纳入障碍检查。
7. **`mediaArtifacts` 不计 `box3d` / `chip_row` / `step_badge`**：本轮需要 `bars` + `heatmap` 才达到 2 类；建议把 `box3d`/`chip_row` 计入具体产物，或在文档中明确口径。
8. **`box3d` 默认标签色 `#0f172a`**：会新增一种文字色；本轮显式 `label_color=#111827`。建议默认与正文墨色一致。
9. **`verify --design` 的 delivery-ready 提示**：未跑 `--open` 时提示 `NOT delivery-ready: PowerPoint open test required`；本轮只交付 `.sema`/`.svg`，未跑 PowerPoint 实测，如实记录。
10. **流程：共享 worktree 并发切分支**：本机多个 sibling subagent 共用同一 worktree 并切换分支；本轮提交最初落在 `gen/taxonomy_tree-r14`，随后 cherry-pick 到 `gen/paper_wkm-r14` 并把 `gen/taxonomy_tree-r14` 恢复到 `a19b0d22e`。建议每个 subagent 使用独立 worktree 或分支锁，避免跨分支提交。
11. **流程：Windows `python3` 是 Store 占位**：`python3` 返回 exit 49 且无输出；脚本/编辑应使用 `python`。不影响图生成，但会影响自动化脚本。
