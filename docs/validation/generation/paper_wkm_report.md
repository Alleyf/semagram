# paper_wkm — 只读论文文字生成主图，并与原主图 F01 对比（round 9）

## 1. 任务与交付

- 论文：**Agent Planning with World Knowledge Model**（Qiao et al., NeurIPS 2024, arXiv:2405.14205v4）。
- 生成阶段只读论文文字（Abstract / Introduction / Method §3.1–3.4），**未打开** `benchmark/originals/F01.jpg`、`benchmark/candidates/F01_hand.sema`、`docs/validation/hand_drawn/F01*`、`docs/validation/generation/*` 中任何 F01 相关文件，也未搜索论文图片。
- 交付：
  - `docs/validation/generation/paper_wkm.sema`
  - `docs/validation/generation/paper_wkm.svg`（1160×640，Arial + Cambria Math，纯矢量）
  - `docs/validation/generation/paper_wkm_report.md`（本文件）
- 分支：`gen/paper_wkm-r9`（基于 `feat/round-8`）。
- 生成阶段先提交（commit `ebfea5986`）后才打开原图做对比。

## 2. 论文方法摘要（读到的要点）

- 问题：LLM 作为 agent 做交互式规划（POMDP，部分可观测）时，早期环境信息少 → **blind trial-and-error**；后期信息冗余 → 对当前世界状态认知混乱 → **hallucinatory actions**。
- 人类有 mental world knowledge model：任务前提供 **global task knowledge**（环境/任务常识、workflow），任务中维护 **local state knowledge**（当前世界状态认知）。
- 方法：参数化 **World Knowledge Model (WKM)**，与 agent 模型用 **LoRA 共享同一 backbone**。
  - **Task knowledge synthesis**：用 expert 轨迹（chosen）与 experienced agent 采样轨迹（rejected）对比，prompt agent 自合成 task knowledge κ。
  - **State knowledge summarization**：对 expert 轨迹每一步自总结 state knowledge s_t，与前后动作组成三元组 `(a_t, s_t, a_{t+1})`，构建 **state knowledge base B**（不直接拼进上下文，而是检索）。
  - **Training**：agent 用 `(u, κ, τ_w)` 训练；WKM 用带 state knowledge 的 `(u, κ, τ_w')` 训练（额外预测 κ 与 s）。
  - **Inference**：WKM 先由 u 生成 κ 拼进历史 `h_t=(u,κ,a0,o0,…,at,ot)` 做全局引导；每步 WKM 由 h_t 生成 s_t，以 s_t 为 query 在 B 中做 kNN 检索（约束 `a_pre = a_t`），统计 next action 得到 `P_know`；agent 给出 `P_agent`；加权融合 `a_{t+1} = argmax(γ·p_agent + (1−γ)·p_know)`。
- 论文 Figure 1 的 caption：**Traditional agent planning vs. Agent planning with world knowledge model**；Figure 2 才是合成→训练→推理流程。因此主图按 Figure 1 的「传统 vs. WKM」对比来设计，同时在 (b) 面板内把 task knowledge、state knowledge、KB 检索与加权预测的机制画全。

## 3. 主图文字描述（生成前写下的设计）

> 双栏对比主图，1160×640。左面板 (a)「Traditional agent planning」：任务指令 “Put a clean egg in the microwave” → LLM agent π_θ（next-token prediction，`a_{t+1} ~ π_θ(·|h_t)`）→ 历史 token 行 `[u][a0][o0][a1][o1][…]` → 试错轨迹（go to countertop ✗、go to fridge ✗、heat egg (unclean) ✗、clean egg in sinkbasin ✓）与回环箭头；右侧 Agent 动作概率条形图（heat 0.62 最高，rose 高亮 = hallucinated action）；底部成功率曲线（6→12%，低而平 = blind trial-and-error）。
> 右面板 (b)「Agent planning with WKM」：上行全局分支——任务 u → WKM π_φ → Task knowledge κ 卡片（egg likely in fridge；1 locate & take egg；2 clean in sinkbasin；3 heat in microwave），κ 拼进历史 token 行 `[u][κ][a0][o0][a1][o1]`；下行局部分支——WKM 由 h_t 生成 State knowledge s_t（“Found and took the egg. Next: clean egg in sink.”）→ 在 State knowledge base B 上做 kNN 检索（6 个条目 × sim / a_pre match 两行热图，前 3 个高亮）→ P_know 横向条形图（clean 0.67 / take 0.33 / heat 0）与 P_agent 横向条形图（heat 0.50 / clean 0.35 / take 0.15）→ 加权公式 `a_{t+1} = argmax(γ p_agent + (1−γ) p_know)`（γ=0.4）→ 最终动作 chip “clean egg in sinkbasin ✓”。配色：rose=失败/幻觉，amber=task knowledge，blue=state knowledge/检索，teal=WKM/最终动作；白底细墨边面板，无大色块。

## 4. 结构规划（Planner，10 行）

1. 画布 1160×640，白底，Arial，`snap=4`，`rect_rx=0`；标题 20px，面板标题 16px，正文 13.5px，注释 12px。
2. 左右两个等宽对比面板：(a) 496px（x=20..516），(b) 600px（x=544..1144），间距 28px，白底 + 墨色描边 `#1e293b sw=1.2`，圆角 8。
3. (a) 自上而下：任务指令 chip → LLM agent 盒（robot 图标 + π_θ + 公式）→ 历史 token 行 → 左列试错轨迹 4 个 chip + 回环虚线箭头，右列 Agent 概率竖条图；底部成功率曲线。
4. (b) 上行全局：任务 chip → WKM 盒（brain 图标 + π_φ）→ Task knowledge κ 卡片（4 行 workflow），κ 用折线箭头连到历史 token 行的 κ token。
5. (b) 下行局部：历史 token 行 → WKM 盒 / Agent 盒 → State knowledge s_t 卡片 → kNN 检索热图（sim / match 两行，6 列，colorbar）→ P_know 横向条。
6. (b) 右侧概率与融合：P_agent 横向条（heat 最高）→ P_know 横向条（clean 最高）→ 两行加权公式 + γ=0.4 → 最终动作 chip。
7. 信息流方向：全局 u→κ 自左向右；局部 h_t→s_t→B→P_know 自上而下再向右；Agent→P_agent 自左向右；两路概率在公式处汇合，输出最终动作。
8. 机制微图：tokens×2、bars×3、curve×1、heatmap×1、math×16、icon×10；无带文字 `rect` 堆说明框。
9. 配色角色：rose `#be123c`=失败/幻觉/传统；amber `#b45309`=task knowledge；blue `#1d4ed8`=state knowledge/检索/输入；teal `#0f766e`=WKM/最终动作；中性 `#f8fafc/#e2e8f0/#cbd5e1`。
10. 字号层级 4 级（20 / 16 / 13.5 / 12），线宽 3 级（1.0 / 1.2 / 1.6），圆角 3 级（8 / 6 / 4；图表内部另有 bars rx=2）。

## 5. 最终门禁结果

命令：

```bash
node skills/semagram-figure/scripts/verify.mjs docs/validation/generation/paper_wkm.sema \
  --design --strict --geometry --outdir .tmp_gen/paper_wkm
```

结果：**VERIFY PASS**（`report.ok = true`）

| 步骤 | 结果 | 明细 |
| --- | --- | --- |
| compile | ok | `semagram; 1160x640`，lint 0 告警 |
| pptx-audit | ok | `shapes=250 equations=16 fonts=Arial/Cambria Math` |
| review | skip | 无 `--ref`（design 模式） |
| detail-audit | ok | `micro=33 types=6 textBlocks=0 ratio=1.00` |
| style-audit | **ok（0 告警）** | `bands=0 panels=0 prose=0 dashed=0 blockArrows=0`；`medianTextPctW=1.16`、`grayTextPct=4`、`inkStrokePct=70`、`fills=19`、`hueFamilies=3`、`typeSizes=5`、`textColors=5`、`strokeWidths=6`、`radii=4`、`nearAlign=0` |
| geometry | **ok（clean=true）** | `overlap=0 crossings=0 labels=0/0 contrast=5.02`；`whitespace=0.141`；`alignment within=0.63 shared=0.588`；`hierarchy [20,16,13.5,12] monotone`；`palette chromatic=4 neutral=8`；`colorblind=0`；advisory 全绿 |
| complexity | ok | `primitives=268 (text=142 rect=81 path=27 line=17 polyline=1) svg=39KB`；limits 1500/800/1536KB |

说明：`verify` 末尾提示 `NOT delivery-ready: PowerPoint open test required`，因为任务指定的门禁命令未带 `--open`；本次交付以 `--design --strict --geometry` 全通过为准，未做 PowerPoint 实开测试。

### 5.1 figure-audit（独立运行）

```text
DETAIL PASS [semagram] micro=33 types=6 textBlocks=0 ratio=1.00  paper_wkm.sema
  blocks: text:43 rect:17 math:16 icon:10 line:7 circle:5 path:4 bars:3 tokens:2 curve:1
```

- 微图 33 个（≥6）：`math` 16、`icon` 10、`bars` 3、`tokens` 2、`curve` 1、`heatmap` 1；类型 6 种（≥3）。
- 带文字 `rect`（textBoxes）= 0；占比 `micro/(micro+card) = 1.00`（≥0.4）。

## 6. 生成轮次（首稿 + 3 轮看图迭代）

### 轮 0：读规范 → 首稿

- 读 `docs/STYLE_GUIDE.md`、`docs/DSL_SPEC.md`、`docs/ATOM_CATALOG.md`、`skills/semagram-figure/SKILL.md`、`references/design-taste.md`，并参考 `docs/validation/generation/pipeline_rag.sema`、`conceptual_compare.sema`、`agent_loop.sema` 的版式与 token。
- 用 `web_fetch` 读 arXiv HTML 的 Abstract / Introduction，并下载 HTML 到 `.tmp_gen/paper_wkm/paper.html` 提取 §3 Method 全文（`.tmp_gen/paper_wkm/method.txt`）。
- 首稿 1160×640：两面板 + tokens/bars/curve/heatmap/math/icon。`verify --design --strict --geometry` 首轮即 PASS，但 `style-audit` 有 3 条告警：`panels=1`（κ 卡片 232×124 粉彩底 + rx=6 被算作大色块面板）、`history=0`（出现 “History” 文案但无倾斜快照卡）、`prose=3`（任务句与 s_t 两句超过 24 字符）。

### 轮 1：style-audit 清零

- κ 卡片改白底 + 左侧 amber 竖条（保留 amber 描边与图标），消除 `panels`。
- “History” 改为 “Trajectory”（论文用 historical trajectory，语义不变），消除 `history` 误报。
- 任务指令加粗（`weight=700`），s_t 两句缩短为 “Found and took the egg.” / “Next: clean egg in sink.”（≤24 字符），`prose=0`。
- 此时 `strokeWidths=7`：`circle` 即使 `stroke=none` 仍输出默认 `stroke-width=1.5`，被 style-audit 计入；给所有 circle 显式 `sw=1.2` 后 `strokeWidths=6`，style-audit 0 告警。

### 轮 2：1×/2× 目视修复

- `\kappa` 不被 math 支持，渲染成 “kappa”；改用 Unicode `κ`。
- 面板 (b) 历史 token 行与 `P_agent` 标题/条形图左缘相撞；token 宽 44→40、gap 6→4，行尾 854→820，`P_agent` 标题与条形图左移出冲突区。
- “Trajectory h_t” 与 κ 折线箭头在 x=632 处相撞；去掉 h_t 数学标签，箭头落点改到 κ token 中心 x=624。
- “kNN over B” 标签被 s_t→heatmap 的竖直箭头穿过；标签右移到 x=664/724。
- 公式 `\arg\max` 渲染出字面反斜杠、`\,` 渲染出字面 “\,”；改为 `\mathrm{argmax}` 并去掉 `\,`。
- 给 s_t 卡片加蓝色左竖条，与 κ 卡片形成对称；Agent→P_agent 箭头改为肘形指向 “heat” 行（幻觉动作）；heatmap→P_know 箭头改从热图右下角出发，避免从 colorbar “0” 标签起步。

### 轮 3：2× 细节复核

- 2× 渲染检查：公式 “argmax” 干净、两处肘形箭头不穿字、热图 y 标签 “match” 不越出面板内边距、所有文字对比度 ≥5.02。
- 最终 `verify` PASS、`style-audit` 0 告警、geometry `clean=true`（advisory 全绿）。

## 7. 与原主图 F01.jpg 的对比

### 7.1 原图获取说明

本 worktree 的 `benchmark/originals/` 只有 `manifest.json`，没有 `F01.jpg`。按 manifest 中 F01 的 `image_url` 下载到 `.tmp_gen/paper_wkm/F01.jpg`（814×336，与 manifest `size` 一致；`docs/assets/benchmark/F01.webp` 是 760×314 的副本）。生成阶段未打开这些文件，生成提交后才用于对比。

### 7.2 review 指标

```bash
node skills/semagram-figure/scripts/review.mjs \
  --ref .tmp_gen/paper_wkm/F01.jpg \
  --cand .tmp_gen/paper_wkm/paper_wkm.png \
  --out .tmp_gen/paper_wkm/diff.png --json
```

| 指标 | 值 | 说明 |
| --- | --- | --- |
| meanAbs | **39.55** | 复刻阈值 14；design 对比仅咨询 |
| ssim | **0.3992** | 结构相似度 |
| inkIoU | **0.098** | 墨迹重叠；复刻阈值 0.45 |
| aspectDelta | **0.2518** | 原图 814×336（2.42:1）vs 候选 1160×640（1.81:1） |
| ink-fit | **skipped** | 墨迹包围盒宽高比差 33.2%，拒绝配准（不强行拉伸） |
| residual | missingInk 48.3%、extraInk 10%、toneInInk 14.9%、backgroundTone 25.5% | 主要差异来自结构/版式不同，而非配色 |
| pass | false | 设计对比不要求过复刻阈值 |

并排对比图：`.tmp_gen/paper_wkm/side_by_side.png`（原图在上、生成图在下，同宽 1160）。

### 7.3 目检各维度对比

| 维度 | 原图 F01.jpg | 生成图 paper_wkm | 谁更好 / 为什么 |
| --- | --- | --- | --- |
| **结构** | 两面板各一棵**搜索树**：节点=圆、边=箭头；左树大量红色 trial-and-error 分支 + 一条绿色 correct path，右树分支更少、绿色路径直达成功；顶部橙色机器人 “agent model”；右面板左侧 “world knowledge model” 网络图标 + 书本 “task knowledge” + 小网络 “state knowledge” + “know. probs / agent probs” 小条形图 + “trajectories” 图标。 | 两面板都是**线性流程 + 机制微图**：(a) 任务→agent→历史 token→试错 chip 列表 + Agent 概率条 + 成功率曲线；(b) 任务→WKM→κ 卡片；历史→WKM/Agent→s_t 卡片→kNN 热图→P_agent/P_know 条→加权公式→动作 chip。 | **原图结构更好**：搜索树一眼传达“试错分支多 vs 知识引导后分支少、走对路”，是 Figure 1 的核心对比；生成图把“试错”压成 4 个线性 chip，丢掉了分支/回溯的拓扑。**生成图机制更完整**：task knowledge 的具体 workflow、state knowledge 文本、KB 检索热图、P_agent/P_know 数值与加权公式都是原图没有的。 |
| **信息量** | 少而精：树拓扑、红/绿路径、first step、hallucinatory action、task/state knowledge、know./agent probs、trajectories、legend。文字标签约 10 个，图标承担大量语义。 | 多而细：33 个机制微图（math 16、icon 10、bars 3、tokens 2、curve 1、heatmap 1），16 条公式，任务/知识/状态的具体文本，概率数值与 γ。 | **生成图信息量更大**（方法细节、可读数值、检索机制）；**原图信息密度更高**（用树和图标在更小画布里讲完对比）。原图的 “trajectories（expert ✓ / sampled ✗）” 与 “first step” 是生成图没有的。 |
| **排版** | 814×336（2.42:1），两面板等宽，左黄右蓝粉彩底；机器人跨在面板顶边，树占满面板；legend 在左上；标签相对画布很大（“agent model” 约 16px / 814 ≈ 2.0%W）。 | 1160×640（1.81:1），两面板 496/600 宽，白底细墨边；标题 20 / 面板 16 / 正文 13.5 / 注释 12，中位字号 1.16%W；信息按“全局上行 + 局部下行 + 概率右列”分区。 | **原图排版更适合 teaser**：横向紧凑、焦点集中（机器人+树）、留白多、缩到双栏宽仍能读；**生成图排版更适合方法图**：分区清楚、对齐严格（`nearAlign=0`、`within=0.63`），但密度高、字号相对画布偏小，缩到 50% 时公式与热图标签会吃力。 |
| **配色** | 左面板浅黄 `#fefdd8`、右面板浅蓝 `#d5ebfd`；红=试错/幻觉，绿=正确路径，橙=机器人，紫=task knowledge/know. probs，黑=agent probs；高饱和、强对比。 | 白底 + 4 个低饱和强调色：rose=失败/幻觉，amber=task knowledge，blue=state knowledge/检索，teal=WKM/最终动作；粉彩填充 + 墨色描边（`inkStrokePct=70`），`hueFamilies=3`、`chromatic=4`、色盲模拟 0 冲突。 | **原图配色更直观**：红/绿直接对应“错/对”，黄/蓝面板一眼区分两种设定；但红绿对色盲不友好。**生成图配色更规范**：符合 STYLE_GUIDE 的低饱和 + 墨色描边 + 色盲安全，语义跨面板一致；但缺少原图那种“面板底色区分”的即时感。 |
| **可读性** | 树节点无标签，靠颜色和位置读；小字 “know. probs / agent probs” 在 814px 下约 9–11px，偏小；但 “trial-and-error / correct path / hallucinatory action / agent model” 等关键标签大而清楚。 | 所有标签 12–20px，对比度 ≥5.02；概率有数值（0.62/0.24/0.14、0.50/0.35/0.15、0.67/0.33/0），公式可读；但 1160px 下 13.5px 正文相对偏小，热图 y 标签 “match” 贴近面板内边距。 | **原图关键概念更易读**（大标签 + 颜色 + 图标）；**生成图细节更易读**（数值、公式、知识文本），但整体缩放后可读性不如原图。 |
| **审美** | 手绘/插画感：橙色机器人、书本、网络节点、圆角粉彩面板、粗描边，像 NeurIPS teaser；有亲和力、记忆点强。 | 干净矢量方法图：细墨边白面板、统一 4px 网格、线图标（robot/brain/pin/tick/cross）、横向条形图与热图；更“技术报告”而非“teaser”。 | **原图审美更有辨识度**（插画图标 + 粉彩面板 + 树形构图）；**生成图更克制、更符合论文方法图的规范**，但视觉记忆点弱于原图。 |

### 7.4 「只看文字描述」丢失了哪些原图才有的信息

1. **搜索树 / 分支探索的视觉隐喻**：原图用两棵搜索树对比“试错分支多”与“知识引导后分支少、走对路”；论文文字只说了 “brainless trial-and-error”“hallucinatory actions”，没有说用树。生成图用线性 chip 列表 + 概率条 + 成功率曲线替代，丢掉了分支、回溯、路径选择的拓扑。
2. **“first step” 标注**：原图在树根处标出第一步，强调早期规划；文字未提。
3. **“world knowledge model” 的网络图标**：原图把 WKM 画成一个节点网络，并把 task knowledge（书本）与 state knowledge（小网络）作为它的两个输出；文字只说 WKM 是参数化模型。生成图用 brain 图标 + 两个 WKM 盒（global/local），语义忠实但不如原图统一。
4. **“trajectories” 图标（expert ✓ / sampled ✗）**：原图左下角用两个小轨迹图标表示 expert 与 sampled 轨迹；文字在 §3.1 描述了 expert/sampled 对比，但生成图只画了推理阶段，没有画知识合成阶段的轨迹对比。
5. **“hallucinatory action” 红色节点框**：原图把幻觉动作放在树叶节点上（多个分支各有一个红框）；生成图只在 (a) 的 chip 列表和 “heat” 高柱上体现。
6. **红/绿箭头 legend**：原图左上角用两条箭头 + 文字做图例；生成图用彩色 chip 与文字说明，没有独立 legend。
7. **机器人作为视觉焦点**：原图机器人跨在面板顶边、尺寸大；生成图的 robot 图标只有 22–24px，在盒子里。
8. **粉彩面板底色（黄/蓝）**：原图用面板底色区分 (a)/(b)；生成图用白底 + 彩色 (a)/(b) 徽章。
9. **2.42:1 的紧凑横版**：原图 814×336，适合论文顶部 teaser；生成图 1160×640（1.81:1），更像整栏方法图。这也是 review 的 `aspectDelta=25.2%`、ink-fit 拒绝配准、meanAbs/inkIoU 偏低的主要原因。

### 7.5 差距原因

- **文字描述与视觉隐喻的差距**：论文文字给的是方法机制（task knowledge、state knowledge、KB 检索、加权预测），不是 Figure 1 的构图；原图的搜索树、机器人/书本/网络图标、红绿路径是作者为“一眼对比”设计的插画语言，单靠文字无法唯一还原。
- **画布比例与密度取舍**：为了让 33 个机制微图、16 条公式和具体知识文本可读，生成图选了 1160×640；原图是 814×336 的 teaser。像素指标（meanAbs 39.55、ssim 0.399、inkIoU 0.098）主要反映结构/比例差异，不代表生成图“画错了”。
- **设计目标不同**：原图回答“为什么需要 WKM”（试错 vs 正确路径）；生成图回答“WKM 怎么工作”（全局 κ + 局部 s_t + kNN + 加权融合）。两者互补；如果只做 Figure 1 复刻，应改用搜索树 + 图标 + 红绿路径；如果做方法总览，生成图的机制覆盖更完整。

## 8. 引擎与流程 gap 清单（按对出图的影响排序）

1. **`math` 不支持 `\kappa`，且 `\argmax` / `\max` / `\,` 渲染异常**：`\kappa` 渲染成 “kappa”；`\argmax` 渲染出字面 “\argmax”；`\max` 渲染出 “\max”；`\,` 渲染出字面 “\,”。本次用 Unicode `κ`、`\mathrm{argmax}`、去掉 `\,` 绕过。建议：在 `normalizeMathSymbols` 补 `\kappa`（及 `\iota`/`\zeta`/`\eta`/`\xi`/`\nu`/`\chi` 等常用希腊字母），修正函数名替换顺序/边界，支持 `\,`/`\;`/`\!` 间距。
2. **`style-audit` 的 `panels` 阈值误伤正常卡片**：232×124（占画布 3.9%）的 κ 卡片因粉彩底 + rx=6 被判为大色块面板；方法图里这种尺寸的卡片很常见。建议：提高面积阈值（如 6–8%），或排除被面板包含/带文字的卡片。
3. **`style-audit` 的 `history` 检查对 “History” 文案误报**：只要出现 “history” 字样就要求 3–4 张倾斜快照卡，即使图里是 token 序列而非历史快照。本次改名 “Trajectory” 绕过。建议：只在存在历史条带/序列容器时触发，或提供 `history=0` 排除。
4. **`style-audit` 把 `stroke="none"` 的 circle 默认 `stroke-width=1.5` 计入 `strokeWidths`**：5 个无描边圆让线宽种类从 6 变 7，触发告警。建议：统计时跳过 `stroke="none"` 的形状。
5. **`style-audit` 的 `radii` 计入 `bars` 内部 `rx=2`**：作者只用 8/6/4 三种圆角，但 bars 内部固定 rx=2 使 `radii=4`，与 STYLE_GUIDE 的“圆角 ≤3”冲突。建议：把图表内部圆角排除出 radii 预算，或暴露 `bar_rx=`。
6. **`style-audit` 的 `textColors` 计入 math 字形颜色**：为了 ≤5 种文字颜色，κ/s_t 卡片标题只能用墨色，不能像原图那样用 amber/blue 强调。建议：math 颜色单独计数，或把上限放宽到 6。
7. **`bars dir=h` 的数值标签可能溢出图表宽度**：0.50 的条在 `w=288` 时数值标签贴到右边界，只能缩到 `w=280` + `label_w=52`。建议：数值标签右对齐到 `x+w` 内，或自动缩短条长。
8. **`heatmap` 的 `ylabels` 固定画在 `x-4` 且右对齐**：热图必须右移到 x=604 才不让 “match” 越出面板内边距。建议：提供 `label_pad=` 或自动为 y 标签预留左边距。
9. **`tokens` 行宽需手算**：`tokens` 不暴露总宽，和历史行/右侧图表对齐时要手算 `n*w+(n-1)*gap`，本次因行尾 854 与 `P_agent` 标题相撞才缩到 40/4。建议：提供 `total_w=` 或 `align=right`。
10. **`review.mjs` 对宽高比差异大的设计对比直接跳过 ink-fit**：原图 2.42:1、候选 1.81:1，墨迹包围盒差 33.2%，拒绝配准，meanAbs/inkIoU 只能当“结构差异”参考。建议：design 模式输出 aspect-normalized 指标，或允许 `--fit=canvas` 并标注不可比。
11. **`benchmark/originals/F01.jpg` 在 worktree 缺失**：只有 `manifest.json`，需要按 `image_url` 手动下载；建议提供 `fetch_originals.mjs` 或把 originals 纳入 LFS/构建步骤。
12. **`tokens` 已可过 native PPTX（本轮验证）**：`tokens` 在 `verify --design --strict` 下 `pptx-audit` 通过，round 7 报告的 “no native geometry” 已修复；但 `tokens` 仍不在 `style-audit` 的 nearAlign 统计里（只统计 rect/zone/text/asset/image），对 token 行对齐无感知。

## 9. 结论

- 从纯论文文字出发，首稿即通过 `verify --design --strict --geometry` 全部门禁；3 轮看图迭代后最终稿 `micro=33 / types=6 / textBlocks=0 / ratio=1.00`，`style-audit` 0 告警，geometry `clean=true`（advisory 全绿，最小对比度 5.02）。
- 与原主图 F01 的 review 指标为 `meanAbs=39.55 / ssim=0.3992 / inkIoU=0.098`（aspectDelta 25.2%，ink-fit 拒绝配准）；差距主要来自**结构隐喻不同**（原图搜索树 vs 生成图机制流水线）与**画布比例不同**（2.42:1 vs 1.81:1），而非配色或可读性缺陷。
- 原图在“一眼对比、插画记忆点、紧凑横版”上更好；生成图在“方法机制完整度、数值/公式可读性、配色规范与色盲安全”上更好。只看文字会丢失搜索树、first step、trajectories 图标、书本/网络图标、红绿 legend 等原图特有的视觉隐喻。
