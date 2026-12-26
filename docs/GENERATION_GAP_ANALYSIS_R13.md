# 生成图 vs 顶会图 差距分析（round 13）

> 背景：round 12 按 12 条硬规则重做了 10 张生成图（`docs/validation/generation/*.sema`），全部通过 `verify --design --strict --geometry` 且 `style-audit` 0 告警。但用户反馈「风格、质感、内容等各方面仍与顶会图差异很大」。本文用可复现的量化证据定位**剩余根因**，并给出 round 13 的改造清单。
>
> 样本：10 张生成图（`docs/validation/generation/*.sema`，`compile.mjs` 渲染 PNG 后量测）vs 45 张顶会原图（`docs/gallery/*.webp`）。脚本：`~/.capy/work/r13_analyze.py`（像素 + 结构）、`~/.capy/work/r13_probe_compare.mjs`（`probe.mjs` 文字量测）。

## 1. 量化证据

| 指标 | 10 张生成图 | 45 张顶会原图 | 结论 |
| --- | --- | --- | --- |
| 图内大标题（≥1.6× 中位字号、y<0.12H） | **9/10** | 0/45（只有面板/分区标题） | 生成图是「幻灯片/海报」版式；顶会图标题在 caption 里 |
| 副标题 + 右上角元信息/venue 徽章 | **9/10** | 0/45 | 同上 |
| 面板圆角 rx | **全部 16**（3.0 个/图） | 0–16 不等，多数无圆角或小圆角 | 统一 rx=16 是 UI 卡片模板 |
| 面板描边 + 阴影 | 3.0 描边 / **2.8 阴影** 每图 | 多数无阴影，描边细/浅/彩色 | 「圆角 + 深边 + 阴影」= 卡片 UI 语言 |
| 图标贴片（`icon style=duotone|filled`） | **1.1 个/图** | 0（手绘插图或纯线图标） | 圆角方形贴片像 App 图标 |
| 嵌入照片/渲染/截图（`asset`/`photo_frame`/`render_grid`） | **0/10** | 26/45（58%） | 顶会图大量使用真实图像/渲染/截图 |
| 代码/表格（`code`/`table`） | **0/10**（引擎无此原子） | HD06/HD27 等有代码/文本片段 | 缺「真实产物」原子 |
| 中位字号（`probe` 文字行高 / 画布宽） | **1.16%W** | **1.87%W**（1.15–3.08%） | 生成图文字小 38%，靠小字塞信息 |
| 文字行数（`probe`，上限 40） | 40.0 | 31.8 | 生成图文字更多更碎 |
| 粉彩面积 / 白色面积 | 0.25 / 0.46 | 0.18 / 0.52 | 像素配色已接近，不是主要差距 |
| 色相家族 / 平均饱和度 | 2.1 / 0.37 | 2.7 / 0.39 | 同上 |
| 通用占位标签（`Dataset 1/2/3`、`Baseline A/B/C`、`d1/d2/d3`） | ablation_bars、pipeline_rag 等 | 0 | 内容是编造的，不是论文真实数据 |
| 等宽等高面板阵列 | 多数 3–4 个等高面板 | 流程式、不等宽、有主锚点 | 版式仍是卡片网格 |

## 2. 根因（按影响排序）

1. **图内标题/副标题/venue 徽章（元根因，9/10）**：round 12 的 12 条硬规则没有禁止图内标题，subagent 沿用「幻灯片」习惯画了 `DiffuPac: …` + 副标题 + `NeurIPS 2024` 徽章。顶会图的标题在论文 caption 里，图内只有面板/分区标题。这一条单独就让图看起来像 slide。
2. **统一的「圆角 + 深描边 + 阴影」面板（10/10）**：`panel` 默认 `rx=16`、`sw=1.5`、`shadow`，所有面板同一套参数，形成 UI 卡片模板。顶会图的面板多是**平涂浅底、无边框或细浅边、直角或小圆角、几乎无阴影**；颜色和留白承担分组，而不是边框和阴影。
3. **图标贴片（duotone/filled 圆角方块）**：`icon style=duotone|filled` 的圆角方形底 + 字形像 App 图标；顶会图用**手绘插图**（pcap 堆、分子、机器人、书本）或**纯线图标**（无底）。
4. **没有真实产物（0/10）**：顶会图 58% 有照片/渲染/截图，还有代码、表格、真实曲线/热图/矩阵；生成图只有抽象的 chips/heatmap/bars/curve，没有 `asset`/`photo_frame`/`render_grid`/`code`/`table`。引擎也缺 `code`/`table` 原子。
5. **文字小 38%、更碎**：生成图中位字号 1.16%W，顶会图 1.87%W；生成图用 40 行小字塞信息，顶会图用更少、更大的标签 + 图形表达。`style-audit` 的 `type=1` 阈值（1.0–1.15%W）只挡住了「过小」，没有挡住「比顶会小一档」。
6. **内容是编造的占位符**：`Dataset 1/2/3`、`Baseline A/B/C`、`d1/d2/d3`、`0.62/0.24/0.14` 这类通用值；顶会图用论文真实数据集名、真实数值、真实示例（`5056/C05A`、`[CLS]/[SEP]`、`LLaVA-1.5`、`KitNET/DT/IF/MLP/SVM/LR`）。
7. **版式仍是等宽卡片网格**：3–4 个等高圆角面板并排 + 底部一行；顶会图是流程式（不等宽、主锚点大、箭头跨面板、内容决定尺寸）。

## 3. round 13 硬规则（追加到 `STYLE_GUIDE.md` §0.1）

1. **禁止图内标题/副标题/venue 徽章**：图内不写论文标题、副标题、会议/年份徽章、右上角元信息；标题交给论文 caption。图内只允许面板标题（≤1.3× 正文）和分区标签。
2. **面板平涂**：面板用浅色平涂（粉彩或白），**默认无阴影**；描边用细浅边（`sw≤1.2`，同色系深色或 `stroke=none`），圆角 ≤8 或直角；禁止所有面板统一 `rx=16` + 深边 + 阴影。
3. **禁止图标贴片**：`icon` 用 `style=line`（无底），或改用 `illustration` 手绘插图；禁止 `style=duotone|filled` 的圆角方形底。
4. **每图 ≥1 个真实产物**：`asset`（照片/渲染/截图）、`photo_frame`、`render_grid`、`code`、`table`、`chart`、`bars`、`curve`、`heatmap`、`matrix`、`point_cloud`、`waveform` 至少 2 类，其中至少 1 个是「论文具体对象」（照片/渲染/代码/表格/真实数据图）。
5. **字号放大**：中位字号 ≥1.4%W（顶会原图均值 1.87%W）；文字行数 ≤ 顶会量级（约 30 行/1000px 宽），用图形而不是小字表达机制。
6. **真实数据**：禁止 `Dataset 1/2/3`、`Baseline A/B/C`、`Method A/B`、`d1/d2/d3` 等占位符；用论文真实数据集名、真实数值、真实示例。
7. **流程式版式**：2–4 个不等宽面板 + 1 个主锚点（≥10%W×18%H）+ 跨面板箭头；禁止等宽等高面板阵列。
8. **质感层次**：手绘插图（`illustration`）≥2 个、3D 块（`box3d`/`slab`）或真实图像 ≥1 个；描边 2–3 级、圆角 2–3 级、阴影只给 1–2 个锚点。

## 4. 改造清单

### P0（引擎 + 审计）
- `style-audit` 新增：`figureTitle`、`subtitle`、`venueBadge`、`panelShadow`、`panelRxUniform`、`iconTiles`、`genericLabels`、`textScale`（中位字号 <1.4%W）、`mediaArtifacts`（真实产物 <2 类）。
- 引擎新增原子：`code`（等宽代码块，行号 + 关键字/字符串/注释着色）、`table`（数据表，表头 + 斑马行 + 对齐）；`illustration` 新增 `molecule`、`code_window`、`doc_stack`、`pcap_stack`、`packet_dots`。
- `panel` 支持 `style=paper`（平涂、无描边、rx=0、无阴影）作为论文图默认写法。

### P1（重做 10 张生成图）——已完成（10/10）
- 去掉图内标题/副标题/venue 徽章；面板改平涂无阴影；去掉图标贴片；加入真实产物（照片/渲染/代码/表格/真实数据图）；字号放大到 ≥1.4%W；真实数据集/数值/示例；流程式不等宽版式。
- 结果：10 张全部 `verify --design --strict --geometry` PASS + `style-audit` 0 告警（`figureTitle=0 subtitle=0 venueBadge=0 panelShadow=0 panelRxUniform=0 iconTiles=0 genericLabels=0 textScale 1.41–1.72 mediaArtifacts 3–8 nativeCode=0 pseudoMath=0 disclaimers=0 aspectRatio 1.31–1.59 equalPanels=0`）；每张 3–5 个 `panel style=paper` 不等宽面板、3–6 条跨面板箭头、2–5 条虚线分隔、3–5 个 `step_badge`、真实产物 3–8 类（`code`/`table`/`heatmap`/`curve`/`grouped_bars`/`photo_frame`/`render_grid`/`pcap_stack`/`doc_stack`/`code_window`/`box3d`）、One-Example-Through-All 贯穿。

### P2（流程）
- Planner 强制「先看 3–5 张同图型顶会原图，抄版式语法（无标题、平涂、真实产物、字号）」；Critic 跑 `style-audit` 新增检查并逐条对照。

---

## 5. round 13b：来自一张 TKG 主图评审的补充规则

用户给出一张 TKG 主图（模块 ① 双通道融合 / ② 关系归纳 / ③ 门控与降级 / ④ 原型更新）的评审意见，归纳出 8 条可推广的硬规则（已写入 `STYLE_GUIDE.md` §0 第 13–19 条，并落到审计）：

| 问题 | 规则 | 审计 |
| --- | --- | --- |
| 代码渲染 Bug：`function sub() { [native code] }` | 图内不得出现脚本泄漏 | `style-audit` `nativeCode` |
| 伪 LaTeX：`R_{seen}`、`a_{i,k}`、`z_{ind}`、`L_align` 纯文本 | 公式一律用 `math` 原子 | `style-audit` `pseudoMath` |
| 免责批注：「数值为示意分数」「非真实实验曲线」「权重 0.6/0.4 为示意」 | 说明句移到 caption | `style-audit` `disclaimers` |
| 回传箭头横穿模块 ③ 子框并压字 | 反馈回路走外轨正交折线 + 虚线，不穿子框/文字 | `geometry` `obstacles` advisory |
| 4 个等宽高饱和圆角大框、3.2:1 扁长 | 不等宽（核心模块 ≥40%W）、宽高比 1.3–2.3、低饱和 2–3 主色 + 白底 | `style-audit` `equalPanels`、`aspectRatio`、`hues` |
| 图例与配色不一致（模块 ① 蓝色不在图例里；边框色承载语义） | 图例覆盖所有语义色；边框色不承载语义 | 规则 + 目检 |
| 示例前后割裂（① 用 Alice/Museum_A，② 变成抽象 h→e2→e3→t） | One-Example-Through-All | 规则 + 目检 |
| 假数据图表 + 免责声明 | 无真实数据时用抽象色条/概率条 + 公式节点 | 规则 + `disclaimers` |

---

## 6. round 13c：公式渲染泄漏（目检发现）

重做后的 10 张图逐张渲染 PNG 目检时发现：`paper_wkm` 的 `a_{t+1} = \argmax_{\alpha}[…]` 和 `architecture_transformer` 的 `softmax(QK^\top/\sqrt{d_k})\,V` 把字面反斜杠画进了图里（`\argmax`、`\,`）。根因在引擎 `normalizeMathSymbols`：

1. 函数名归一化用 `\b` 收尾，而 `\argmax_{\alpha}` 后面紧跟 `_`（`_` 在 JS 正则里是词字符），`\b` 不成立 → `\argmax` 没被归一化；`\max_{x}`、`\log_{2}` 同理。
2. `\,` `\;` `\:` `\!` 这类间距命令没有归一化。
3. `.sema` 里按惯例写 `\\argmax`（双反斜杠），引擎不做 `\\` → `\` 折叠，会先留下一个孤立反斜杠。

修复：`normalizeMathSymbols` 开头折叠 `\\` → `\`；函数名归一化改用 `(?![A-Za-z])`；新增 `\,` `\;` `\:` `\!` → 空格。审计：`style-audit` 新增 `mathLeak`（编译后 SVG 的 `<text>` 里出现字面反斜杠即告警），`STYLE_GUIDE.md` §0 第 20 条；`tests/tooling_tests.mjs` 覆盖「不支持的 `\unknowncmd` 必须告警 / `\argmax` `\,` `\sum` 必须 0 泄漏」。修复后 10 张生成图重编译全部 `mathLeak=0`，回归门 19/19 无退化（聚合 meanAbs 170.33→170.32）。
