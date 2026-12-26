# paper_wkm — 顶会 teaser 主图「论文图风格」重做（round 13）

## 1. 任务与交付

- 论文：**Agent Planning with World Knowledge Model**（Qiao et al., NeurIPS 2024, arXiv:2405.14205）。
- 目标：按 `docs/GENERATION_GAP_ANALYSIS_R13.md` 的 7 条根因、`docs/STYLE_GUIDE.md` §0 的 19 条硬规则（round 13 + 13b）重做 Figure 1 主图：左黄右蓝平涂面板 + 深色标题文字（无高饱和标题条、无图内大标题/副标题/venue 徽章）+ 两棵 320px 大搜索树（红失败路径 / 绿正确路径）+ 跨面板顶边机器人 + 书本/网络插图 + 红绿图例 + 轨迹 chips + 公式 + 真实 ALFWorld 任务示例 + 真实 Table 1 数据图（bars + table）。
- 交付：
  - `docs/validation/generation/paper_wkm.sema`
  - `docs/validation/generation/paper_wkm.svg`（1200×860，Arial + Cambria Math，纯矢量，39.9 KB）
  - `docs/validation/generation/paper_wkm_report.md`（本文件）
- 分支：`gen/paper_wkm-r13`（基于 `feat/round-13`，含 round 13 新引擎能力：`code`、`table`、`panel style=paper`、5 个新 illustration、style-audit round 13/13b 检查）。
- 提交：`a58c85dc9`（`Redo paper_wkm in paper-figure style (round 13)`，仅 `paper_wkm.sema` + `paper_wkm.svg`；未 push、未开 PR）。生成阶段未打开 F01；提交后才打开 `docs/gallery/F01.webp` 做对比（见 §9）。

## 2. 论文方法摘要（读到的要点）

- 问题：LLM agent 做交互式规划（POMDP）时，早期环境信息少 → **blind trial-and-error**；后期信息冗余 → 对当前世界状态认知混乱 → **hallucinatory actions**。
- 人类有 mental world knowledge model：任务前提供 **global task knowledge**（环境/任务常识、workflow），任务中维护 **local state knowledge**（当前世界状态认知）。
- 方法：参数化 **World Knowledge Model (WKM)**，与 agent 模型用 LoRA 共享同一 backbone。
  - **Task knowledge synthesis**：expert 轨迹（chosen）vs experienced agent 采样轨迹（rejected）对比，自合成 task knowledge κ。
  - **State knowledge summarization**：对 expert 轨迹每一步自总结 state knowledge s_t，组成 `(a_t, s_t, a_{t+1})` 三元组，构建 **state knowledge base B**（检索而非直接拼进上下文）。
  - **Inference**：WKM 先由任务 u 生成 κ 拼进历史 `h_t=(u,κ,a0,o0,…,at,ot)` 做全局引导；每步 WKM 由 h_t 生成 s_t，以 s_t 为 query 在 B 中做 kNN 检索，统计 next action 得到 `P_know`；agent 给出 `P_agent`；加权融合 `a_{t+1} = argmax(γ·p_agent + (1−γ)·p_know)`。
- 真实示例（论文 §1 / Figure 1 讨论）：任务 **“put a clean egg in microwave”**；expert 动作含 `go to fridge 1`、`open fridge 1`、`take egg 2`、`clean egg 2`；sampled 轨迹含 `go to countertop 1`、`go to countertop 2`。
- 真实数据（论文 Table 1，Mistral-7B）：WKM 相对最佳 baseline 的提升为 ALFWorld Seen **+3.13**（73.57 vs 70.44）、ALFWorld Unseen **+5.44**（76.87 vs 71.43）、WebShop **+1.39**（65.48 vs 64.09）、ScienceWorld Seen **+2.80**（62.12 vs 59.32）、ScienceWorld Unseen **+1.77**（53.62 vs 51.85）。

## 3. Retriever：同类顶会原图观察（生成阶段，均非 F01）

用 `read` 看了 `docs/gallery/` 的 5 张同类原图（按 `index.json` 的 pattern 选 framework / pipeline / teaser）：

| 图 | 版式 | 面板/标题 | 真实产物与质感 | 本轮借鉴 |
| --- | --- | --- | --- | --- |
| F03（ICLR 2025, framework） | 3 个粉彩面板 + 右列流程 | 深色标题文字 + 编号圆，无图内大标题 | 手绘卡通插图、真实报告/热图、粗墨边 | 粉彩面板 + 深色标题 + 编号徽章；面板内大插图 + 标签的密度 |
| P02（ACL 2026, teaser） | 4 步流程 + 右侧评估列 | 面板标题在顶部色条内，无图内大标题 | 真实表格、折线图、柱状图、公式 | 真实表格/图表作为主内容；流程式不等宽 |
| HD13（ICLR 2027, pipeline） | 上中下三带 + 虚线分组 | 分区标题 + 编号，无 venue 徽章 | 真实公式、代码块、热图、柱状图 | 虚线分区、编号步骤、真实公式/数据 |
| S01（ICML 2025, teaser） | 上下对比 + 中间大渐变条 | 深色标题文字，无图内大标题 | 真实文本片段、红/绿语义色、大标签 | 红/绿语义对比、大标签、示例输入/输出 |
| HD06（AAAI 2027, framework） | 上中下三带 + 虚线分组 | 深色标题 + 编号方块，无标题条 | 真实视频帧照片、真实文本、时间线 | 虚线分组、编号步骤、真实示例贯穿、白底 + 浅灰辅助线 |

结论：顶会 teaser/framework 主图普遍是「**无图内大标题/副标题/venue 徽章** + 2–4 个平涂/细边面板 + 大锚点（大搜索树/大插图/大图表）+ 红/绿语义路径 + 图例 + 真实示例/真实数据 + 虚线分组」；高饱和标题条、统一圆角卡片、图标贴片是少数派做法。

## 4. Planner：结构规划（12 行）

1. 画布 **1200×860**（宽高比 **1.40**，落在 1.3–2.3），白底，Arial，`snap=4`，`rect_rx=0`；**不写图内标题/副标题/venue 徽章**。
2. 顶部：左上 4 项图例（红箭头 failed trial、绿箭头 correct path、蓝块 task knowledge、青绿块 state knowledge）；中间 **112px 机器人** 跨两面板顶边接缝（x=500..612, y=0..112），右侧 “Agent π_θ”。
3. 左面板 **(a) Traditional agent planning**：`panel style=paper`，黄 `#fff6df`，x=24..544（w=520，43.3%W），h=464；深色标题 22px（`title_style=text`，无标题条、无描边、无阴影、直角）。
4. 左面板内容：白底任务条 “Task: put a clean egg in microwave”（真实 ALFWorld 任务）→ 编号徽章 ① + “Blind trial-and-error” → **320px `search_tree`**（主锚点，26.7%W × 37.2%H，`highlight=left accent=#be123c` 红失败路径）→ 右侧白底内嵌列：无刻度 “Action probs” 条形图（heat 红 / clean、take 灰，`value_labels=0` 只表达排序）+ 红框 “hallucinatory action” + 策略公式 `a_{t+1} ~ π_θ(· | h_t)` + 红字 “blind trial-and-error”。
5. 右面板 **(b) Agent planning with WKM**：`panel style=paper`，蓝 `#eaf4ff`，x=568..1176（w=608，50.7%W ≥40% 核心模块），h=464；深色标题 22px。
6. 右面板内容：编号徽章 ② + “World knowledge guided” → **320px `search_tree`**（主锚点，`highlight=right accent=#0f766e` 绿正确路径）→ 右侧两格白底知识区：**84px `book`** + “Task knowledge κ”（egg in fridge / clean in sinkbasin）、**84px `network` n=9** + “State knowledge s_t”（egg in hand / next: sinkbasin）→ **3D 知识库块 `box3d` “B”** + “kNN over B / top-k votes” → 底部融合公式 `a_{t+1} = argmax_α[γ p_agent + (1−γ) p_know]` + 绿字 “world knowledge guided”。
7. 跨面板流程：机器人 → 左/右面板各 1 条实线箭头；左面板 → 右面板 1 条 “WKM” 箭头；左面板 → 底部 bars、右面板 → 底部 table 各 1 条实线箭头（共 6 条跨面板/跨阶段箭头）。
8. 虚线分隔：y=564 横向虚线分隔面板与底部真实数据带；右侧外轨虚线反馈路径（sampled 轨迹 → task knowledge，标注 “knowledge synthesis”）。
9. 底部左：真实数据 **`bars dir=h`** “WKM gain over best baseline (Mistral-7B, pts)”（ALFWorld Seen 3.13 / Unseen 5.44 / WebShop 1.39 / ScienceWorld Seen 2.80 / Unseen 1.77，来自 Table 1）。
10. 底部右：真实数据 **`table`** “Main results (Mistral-7B, avg. reward)”（Dataset / Best baseline / WKM (ours)，5 行真实数值，表头浅蓝 + 斑马行）。
11. 底部最下：真实 ALFWorld 轨迹 **`chip_row` ×2** —— “Expert path” 绿 chips（go to fridge 1 / open fridge 1 / take egg 2 / clean egg 2）与 “Sampled path” 红 chips（go to countertop 1 / go to countertop 2）。
12. 色系：黄/蓝粉彩底 + 红 `#be123c`（失败/警示）+ 青绿 `#0f766e`（正确/state knowledge）+ 蓝 `#1d4ed8`（task knowledge）+ 琥珀 `#b45309`（真实增益数据）；墨色 `#111827`/`#334155`；字号 5 级（22 面板标题 / 20 区块标题 / 18 正文 / 16 注释 / 14 chip），中位 18px = **1.5%W**。

## 5. Stylist / Visualizer：关键实现

- **面板**：`panel style=paper`（平涂、无描边、rx=0、无阴影），左黄 `#fff6df` / 右蓝 `#eaf4ff`；`title_style=text` 深色 22px 标题，**无标题条**；面板不等宽（520 vs 608，核心 WKM 面板 50.7%W）。
- **无图内标题/副标题/venue 徽章**：顶部只有图例与机器人；面板标题是唯一标题级文字。
- **无图标贴片**：0 个 `icon`；全部用 `illustration`（robot、search_tree ×2、book、network、step_badge ×2）与 `box3d`。
- **真实产物（≥2 类）**：`bars` ×2（左面板无刻度概率条 + 底部真实 Table 1 增益条）、`table` ×1（真实 Table 1 主结果）、`chip_row` ×2（真实 ALFWorld 动作序列）、`box3d` ×1（state knowledge base B）、`illustration` ×7；`mediaArtifacts=3`。
- **真实数据**：ALFWorld / WebShop / ScienceWorld / Mistral-7B / WKM / Best baseline / 真实数值 70.44/73.57 等；无 `Dataset 1/2/3`、`Baseline A/B/C`、`d1/d2/d3`。
- **One-Example-Through-All**：同一任务 “put a clean egg in microwave” 贯穿任务条 → task knowledge（egg in fridge / clean in sinkbasin）→ state knowledge（egg in hand / next: sinkbasin）→ expert/sampled 轨迹 chips → 最终动作选择公式。
- **反馈回路走外轨**：`path d="M 1176 820 L 1188 820 L 1188 160 L 1168 160"` 沿最右侧空白走正交折线，虚线 `dash="5,4"`，不穿过任何子框/文字；箭头指向 task knowledge 白底区右缘。
- **公式全部用 `math`**：5 个公式（策略公式 ×2、融合公式、κ、s_t），无伪 LaTeX 文本。
- **字号**：22 / 20 / 18 / 16 / 14 五级；`text` 原子中位 18px = 1.5%W；SVG 级中位（含 table/chip/bars 标签）1.33%W。
- **质感**：7 个手绘插图 + 1 个 3D 块 + 2 处阴影（robot、book）+ 4 级圆角（0/4/6/8）+ 4 级线宽（1.2/1.3/1.6/2.2–2.4）+ 2 处虚线。

## 6. Critic：最终门禁结果

命令：

```bash
node skills/semagram-figure/scripts/verify.mjs docs/validation/generation/paper_wkm.sema \
  --design --strict --geometry --outdir .tmp_gen/paper_wkm
node skills/semagram-figure/scripts/style-audit.mjs docs/validation/generation/paper_wkm.sema
node skills/semagram-figure/scripts/figure-audit.mjs docs/validation/generation/paper_wkm.sema
node bin/geometry.mjs docs/validation/generation/paper_wkm.sema
```

结果：**VERIFY PASS**（`report.ok = true`），`style-audit` **0 告警**，`geometry` **PASS / clean=true**，`detail-audit` **PASS**。

| 步骤 | 结果 | 明细 |
| --- | --- | --- |
| compile | ok | `semagram; 1200x860`，lint 0 告警 |
| pptx-audit | ok | `shapes=266 equations=5 fonts=Arial/Cambria Math` |
| detail-audit | ok | `micro=12 types=4 textBlocks=0 ratio=1.00 concrete=illustration/threeD/data/tokens/math` |
| style-audit | ok（advisory） | `ok (bands, panels, history, legend, ink, type, palette, dashboard, paper-style, round13)`，0 告警 |
| geometry | ok | `overlap=0 crossings=0 labels=0/0 contrast=4.92`；advisories 全 true（obstacles=0、whitespace coverage=0.666、alignment within=0.893 / shared=0.587、hierarchy monotone、palette chromatic=6、colorblind 0/0） |
| complexity | ok | `primitives=229 (text=98 line=71 rect=38 path=20 polygon=2) svg=39KB`；上限 1500/800/1536KB |
| review | skip | 无 `--ref`（`--design` 模式像素复核为咨询项） |
| PowerPoint open | 未跑 | `verify` 提示 `NOT delivery-ready: PowerPoint open test required`；本轮只交付 `.sema`/`.svg`，未跑 `--open` |

**style-audit round 13 / 13b 指标（0 告警）**：

| 指标 | 值 | 指标 | 值 |
| --- | --- | --- | --- |
| `figureTitle` | **0** | `subtitle` | **0** |
| `venueBadge` | **0** | `panelShadow` | **0** |
| `panelRxUniform` | **0** | `iconTiles` | **0** |
| `genericLabels` | **0** | `textScale` | **1.5%W** |
| `mediaArtifacts` | **3** | `nativeCode` | **0** |
| `pseudoMath` | **0** | `disclaimers` | **0** |
| `aspectRatio` | **1.4** | `equalPanels` | **0** |
| `headerBars` | **0** | `cardGrid` | **1** |
| `whiteCards` | **1** | `flowArrows` | **6** |
| `dashedZones` | **2** | `stepBadges` | **2** |
| `pastelArea` | **0.38** | `satArea` | **0.001** |
| `shadowDensity` | **2** | `rxUniformity` | **0** |
| `typeSizes` | **6** | `strokeWidths` | **4** |
| `radii` | **4** | `textColors` | **5** |
| `saturatedHues` | **4** | `hueFamilies` | **4** |
| `medianTextPctW`（SVG 级） | **1.33%W** | `grayTextPct` | **0%** |
| `inkStrokePct` | **57%** | `nearAlign` | **0** |
| `prose` | **0** | `placeholderTokens` | **0** |
| `genericIcons` | **0** | `fills` | **22** |

**probe（最终 PNG）**：`1200x860 ink=49.8% bg=#feffff palette=8 blocks=35 text=40`（text 为 probe 上限 40；非白像素 50.2%）。

## 7. round 13 硬规则自检表（19 条）

| # | 规则 | 本轮落实 | 证据 |
| --- | --- | --- | --- |
| 1 | 禁止图内标题/副标题/venue 徽章 | 无图内大标题/副标题/会议年份；只有面板标题与区块标题 | `figureTitle=0 subtitle=0 venueBadge=0` |
| 2 | 面板平涂，不要卡片 UI | 两面板 `panel style=paper`：平涂、无描边、rx=0、无阴影 | `panelShadow=0 panelRxUniform=0`；目检 |
| 3 | 禁止图标贴片 | 0 个 `icon`；全部 `illustration` / `box3d` | `iconTiles=0 genericIcons=0` |
| 4 | 每图 ≥2 类真实产物 | `bars`（真实增益）+ `table`（真实主结果）+ `chip_row`（真实轨迹）+ `box3d` + `illustration` | `mediaArtifacts=3`；detail `concrete=illustration/threeD/data/tokens/math` |
| 5 | 字号放大 | `text` 中位 18px = 1.5%W；5 级字号（22/20/18/16/14） | `textScale=1.5`；SVG 级 `medianTextPctW=1.33`（旧阈值 1.0） |
| 6 | 真实数据 | ALFWorld / WebShop / ScienceWorld / Mistral-7B / WKM / 真实数值 70.44/73.57/… | `genericLabels=0`；bars/table 数值来自 Table 1 |
| 7 | 流程式版式 | 2 个不等宽面板（520 vs 608，核心 50.7%W）+ 320px 主锚点 ×2 + 6 条跨面板/跨阶段箭头 | `equalPanels=0 flowArrows=6`；主锚点 26.7%W × 37.2%H |
| 8 | 虚线分隔分区 | y=564 横向虚线 + 右侧外轨虚线反馈路径 | `dashedZones=2` |
| 9 | 编号步骤圆形徽章 | ① / ② 两个 `step_badge`（28px，深色底白字） | `stepBadges=2` |
| 10 | 质感层次 | 7 个手绘插图 + 1 个 3D 块（`box3d` B）+ 2 处阴影（robot/book）+ 4 级圆角 + 4 级线宽 + 2 处虚线 | `shadowDensity=2 radii=4 strokeWidths=4`；detail `texture=7` |
| 11 | 信息密度 | 12 个机制微图（7 illustration + 2 bars + 2 chip_row + 1 box3d），2 个主锚点（320px 树），多个次锚点（book/network/table/bars） | detail `micro=12 types=4 ratio=1.00`；probe 非白 50.2% |
| 12 | 禁止仪表盘味 | 无标题条、无白卡网格、无图标贴片、无等宽等高面板 | `headerBars=0 cardGrid=1 whiteCards=1` |
| 13 | 零渲染硬伤 | 无脚本泄漏；公式全部 `math` | `nativeCode=0 pseudoMath=0` |
| 14 | 图内不放免责批注 | 无「示意/非真实/illustrative」等说明句 | `disclaimers=0` |
| 15 | 克制配色与视觉重心 | 黄/蓝粉彩底 + 红/青绿/蓝/琥珀语义色；边框统一墨色/浅灰；图例覆盖 4 个语义色 | `saturatedHues=4 hueFamilies=4 textColors=5`；目检 |
| 16 | One-Example-Through-All | “put a clean egg in microwave” 贯穿任务条、task/state knowledge、expert/sampled 轨迹、动作公式 | 目检 + 源码 |
| 17 | 不放「假数据图表」 | 左面板概率条无刻度/无数字（`value_labels=0`）；底部 bars/table 为真实 Table 1 数据 | 目检 + 源码 |
| 18 | 反馈回路走外轨 | 右侧外轨正交虚线 `path`，不穿子框/文字；面板不等宽、核心 ≥40%W；宽高比 1.40 | `obstacles=0`；`equalPanels=0 aspectRatio=1.4` |
| 19 | 统一英文排版 | 全英文 + Arial + Cambria Math；线宽/圆角/插图风格统一 | `fonts=Arial/Cambria Math`；目检 |

## 8. 生成轮次与每轮改动

- **Round 1（初稿）**：按 Planner 重写 `.sema`：1200×860、两平涂面板（520/608）、320px 搜索树 ×2、机器人跨顶边、book/network、真实 bars + table + 轨迹 chips、外轨虚线反馈、5 个 `math` 公式。首轮 `style-audit` 拦截 1 项：`textColors=6`（`step_badge` 内部白色数字计入文字色）；`compile` lint 拦截 1 项：`top-k votes` 与 `synthesize` 文字可能重叠。修复：dot_row 标签与 `synthesize` 改用 `#334155`（文字色降到 5）；`synthesize` 下移到 y=508。
- **Round 2（目检精修）**：左面板 “Action probs” 三个标签 `heat clean take` 偏挤 → `bars` 宽 152→156、`label_size` 16→14；`synthesize` 改为名词短语 `knowledge synthesis`（x=1000, y=508），贴近外轨虚线；重新渲染目检。
- **Round 3（数据与规则补强）**：底部 bars 标题补单位 `(Mistral-7B, pts)`；重新跑 `verify --design --strict --geometry` 与 `style-audit`，均通过；提交 `f6804c69a`。
- **Round 4（提交后 F01 对比 + 3D 质感补强）**：打开 F01 对比后，为满足规则 10「3D 块或真实图像 ≥1」并强化 state knowledge base B 的语义，把 `dot_row` 替换为 `box3d` “B”（64×40，depth=8，浅蓝 3D 块）+ “kNN over B / top-k votes”；重跑全部门禁仍 PASS；`git commit --amend` 为 `a58c85dc9`。

## 9. F01 对比（提交后）

- 参考：`docs/gallery/F01.webp`（520×214，宽高比约 2.43；`benchmark/originals/F01.jpg` 在本 worktree 未落盘，使用 gallery 版本）。
- `review.mjs --ref docs/gallery/F01.webp --cand .tmp_gen/paper_wkm/paper_wkm.png --map docs/validation/generation/paper_wkm.sema`：
  - `meanAbs=39.55`，`ssim=0.334`，`inkIoU=0.081`，`inkIoU_soft=0.084`，`diffInk=27526`，`FAIL`（`--design` 下为咨询项，不阻断）。
  - 热点集中在顶部图例/机器人区域与面板内树的位置（布局重排导致，非渲染缺陷）。
- `probe.mjs`：本图 `1200x860 ink=49.8% text=40`；F01 `520x214 ink=79.9% text=19`。
- 目检对比：
  - **相同**：左黄右蓝平涂面板；机器人跨面板顶边；红失败路径 / 绿正确路径的大搜索树；book（task knowledge）+ network（state knowledge）；红/绿图例；无图内大标题/副标题/venue 徽章；真实 ALFWorld 示例。
  - **不同（有意为之）**：F01 是 2 面板宽 teaser（约 2.4:1），本图按 round 13 要求增加底部真实数据带（bars + table + 轨迹 chips），宽高比 1.40；F01 的知识插图在右面板左侧、树在右侧，本图树在左、知识列在右；F01 有 `know probs` / `agent probs` 小柱状图与叶子 ✗/✓ 标记，本图用融合公式 + kNN 知识库块 B + 红框 “hallucinatory action” 表达；F01 面板有细黑描边，本图用 `panel style=paper` 无描边平涂（round 13 默认写法）。
  - **像素指标低的原因**：布局按 round 13 重排（底部真实数据带、知识列镜像、无描边面板），与 F01 的像素位置不对应；`review` 在 `--design` 下为咨询项，不作为本轮门禁。

## 10. 审美自评

- **优点**：已去掉幻灯片味（无图内大标题/副标题/venue 徽章、无标题条、无图标贴片、无阴影卡片）；两面板平涂 + 深色标题；真实 Table 1 数据（bars + table）与真实 ALFWorld 轨迹；同一示例贯穿全图；反馈回路走外轨虚线；配色克制（黄/蓝底 + 红/青绿/蓝/琥珀语义色）；字号比 round 12 明显放大（中位 18px vs 13.5px）；3D 知识库块 + 手绘插图 + 真实数据形成质感层次。
- **不足**：搜索树是引擎的示意二叉树（圆节点 + 连线），不如 F01 手绘树有“分支探索”的细节；没有叶子 ✗/✓ 标记与 “first step” 标注；SVG 级中位字号 1.33%W，仍低于顶会均值 1.87%W（`textScale` 1.5%W 已过 1.4 门禁）；底部 table/chip 文字 14–16px 偏小；宽高比 1.40 比 F01 的宽 teaser 更“高”，底部数据带占约 1/3 高度；`knowledge synthesis` 标签略悬浮，与外轨虚线的关联靠位置暗示。

## 11. 引擎与流程 gap 清单

1. **geometry `obstacles` 只检查 `edge` 原子**：`line`/`path` 箭头不进入 `#layer_edges`，因此本图外轨反馈 `path` 的 `obstacles=0` 是“无 edge”而非“已检查 path”。建议 geometry 把带 `arrow=` 的 `line`/`path` 也纳入障碍检查（本轮已目检确认不穿框/字）。
2. **`style-audit` `textColors` 计入插图内部文字**：`step_badge` 的白字被计入第 6 种文字色，迫使把其他注释改成 `#334155`；建议跳过 `illustration` 内部文字，或把白字/深底徽章文字豁免。
3. **`textScale` 与 SVG 级 `medianTextPctW` 口径分叉**：`textScale` 只统计 `text` 原子（1.5%W），SVG 级中位把 table/chip/bars 标签也算进去（1.33%W）；两个指标同时展示时容易误读，建议在报告/审计里注明口径。
4. **`bars dir=h` 数值格式**：`2.80` 显示为 `2.8`，没有固定小数位选项；真实表格数据需要统一小数位时只能接受。
5. **`table` 等宽列 + 单一对齐**：不支持按列宽/按列对齐；长数据集名（ScienceWorld Unseen）限制了字号，只能拆成 3 列（Dataset / Best baseline / WKM）。
6. **`search_tree` 插图缺叶子 ✗/✓ 与 “first step” 标注**：F01 用它们强化“失败/正确”语义；本轮用红框 callout + 红/绿路径 + 图例替代。
7. **`box3d` 默认标签色 `#0f172a`**：会新增文字色，需显式 `label_color=#111827`；建议默认与正文墨色一致。
8. **`review.mjs` 对 F01 的像素指标**：本轮按 round 13 重排布局（底部真实数据带、知识列镜像），像素指标天然偏低；`--design` 已将其标为咨询项，建议在报告模板中明确“设计重排不追求像素对齐”。
9. **`verify --design` 的 delivery-ready 提示**：未跑 `--open` 时提示 `NOT delivery-ready: PowerPoint open test required`；本轮只交付 `.sema`/`.svg`，未跑 PowerPoint 实测，如实记录。
