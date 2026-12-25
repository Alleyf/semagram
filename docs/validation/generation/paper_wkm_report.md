# paper_wkm — 顶会 teaser 级主图重做（round 10）

## 1. 任务与交付

- 论文：**Agent Planning with World Knowledge Model**（Qiao et al., NeurIPS 2024, arXiv:2405.14205）。
- 目标：按论文文字重做 Figure 1 风格的 teaser 主图，达到顶会主图质感（大插图锚点、粉彩面板、红/绿路径对比、图例、4 级字号、阴影/渐变）。
- 生成阶段只读论文文字与 `docs/TOP_CONFERENCE_ANATOMY.md` / `docs/STYLE_GUIDE.md` / `docs/DSL_SPEC.md` / `docs/ATOM_CATALOG.md` / `skills/semagram-figure/SKILL.md`，并参考 `docs/gallery/` 中其它 teaser/framework 原图（F03、HD06、HD08、S01、HD21）；**生成阶段未打开** `benchmark/originals/F01.jpg`、`docs/gallery/F01.webp`、`benchmark/candidates/F01_hand.sema`、`docs/validation/hand_drawn/F01*` 或任何 F01 相关文件。
- 交付：
  - `docs/validation/generation/paper_wkm.sema`
  - `docs/validation/generation/paper_wkm.svg`（1160×640，Arial + Cambria Math，纯矢量）
  - `docs/validation/generation/paper_wkm_report.md`（本文件）
- 分支：`gen/paper_wkm-r10`（基于 `feat/round-10`，含 round 10 引擎能力：`illustration`、`icon style=duotone|filled`、`panel`、`shadow=`、渐变、`grouped_bars`、多序列 `curve`、`heatmap cell_labels/colorbar_title`）。

## 2. 论文方法摘要（读到的要点）

- 问题：LLM agent 做交互式规划（POMDP）时，早期环境信息少 → **blind trial-and-error**；后期信息冗余 → 对当前世界状态认知混乱 → **hallucinatory actions**。
- 人类有 mental world knowledge model：任务前提供 **global task knowledge**（环境/任务常识、workflow），任务中维护 **local state knowledge**（当前世界状态认知）。
- 方法：参数化 **World Knowledge Model (WKM)**，与 agent 模型用 LoRA 共享同一 backbone。
  - **Task knowledge synthesis**：expert 轨迹（chosen）vs experienced agent 采样轨迹（rejected）对比，自合成 task knowledge κ。
  - **State knowledge summarization**：对 expert 轨迹每一步自总结 state knowledge s_t，组成 `(a_t, s_t, a_{t+1})` 三元组，构建 **state knowledge base B**（不直接拼进上下文，而是检索）。
  - **Inference**：WKM 先由任务 u 生成 κ 拼进历史 `h_t=(u,κ,a0,o0,…,at,ot)` 做全局引导；每步 WKM 由 h_t 生成 s_t，以 s_t 为 query 在 B 中做 kNN 检索，统计 next action 得到 `P_know`；agent 给出 `P_agent`；加权融合 `a_{t+1} = argmax(γ·p_agent + (1−γ)·p_know)`。
- 论文 Figure 1 的 caption 是 **Traditional agent planning vs. Agent planning with world knowledge model**；主图按「传统 vs. WKM」双面板 teaser 设计，同时在 (b) 面板内把 task knowledge、state knowledge、KB 检索与加权预测的机制画全。

## 3. Retriever：同类顶会原图观察

生成前用 `read` 看了 5 张 `docs/gallery/*.webp`（均非 F01）：

| 图 | 版式 | 锚点与图标 | 配色/质感 | 可借鉴点 |
| --- | --- | --- | --- | --- |
| F03（ICLR 2025, framework） | 3 个粉彩面板 + 右列流程 | 多色卡通插图（医生/学生/机器人）、大图标、照片 | 粉彩底 + 白卡 + 粗墨边 + 圆角 | 面板内「插图 + 标签 + 小卡片」的密度；多色插图作为记忆点 |
| HD06（AAAI 2027, framework） | 上中下三带 + 白卡 | 视频帧照片、时间线、热图 | 白卡 + 彩色标题条 + 细墨边 | 标题条 + 白卡的层级；每段一个机制微图 |
| HD08（ICLR 2027, framework） | 4 列粉彩面板 | 大图标（文档/听诊器/图表/机器人）、小卡片 | 蓝/黄/绿/粉四色粉彩 + 白卡 | 粉彩面板区分语义；图标尺寸大（≥40px） |
| S01（ICML 2025, teaser） | 上下对比 + 中间大渐变条 | 大图标（工具/文档/叉）、节点图 | 白底 + 蓝紫渐变条 + 粗墨边 | 渐变条作为视觉焦点；红/绿/蓝语义色 |
| HD21（ICLR 2023, teaser） | 3×4 照片网格 | 单格大照片 + 小图标 | 高饱和照片 + 白底 | 大锚点占面板 25–50%；网格密度 |

结论：顶会 teaser/framework 主图普遍是「2–4 个粉彩面板 + 大插图/大图标 + 白卡 + 彩色标题条 + 红/绿语义路径 + 图例」，字号相对画布大（标题 2.0–2.4%W），图标 3.5–6%W，主插图 9–15%W。

## 4. Planner：结构规划（10 行）

1. 画布 **1160×640**（宽高比 1.81，落在 1.3–1.8 边缘/teaser 允许范围），白底，Arial，`snap=4`，`rect_rx=0`。
2. 顶部：图标题 26px 粗体（x=28,y=40）+ 右上图例（红箭头 failed trial、绿箭头 correct path、琥珀块 task knowledge、蓝块 state knowledge）。
3. 左右两个等宽粉彩面板：(a) 黄 `#fff6df`（x=24..568）、(b) 蓝 `#eaf4ff`（x=592..1136），各 544×540，rx=18，`shadow="2,3,6,0.14"`；面板内顶部为圆角标题条（琥珀 `#b45309` / 蓝 `#1d4ed8`，白字 20px 粗体）+ 4px 渐变强调条。
4. 两面板共享同一任务卡（白卡 + 44px `doc_search` duotone 图标 + 16px 粗体任务句），保证对比公平。
5. (a) 中段：112px `robot` 插图（LLM agent π_θ）+ 140px `search_tree` 插图（`depth=3 highlight=left accent=#be123c` 红色失败路径）+ 4 个轨迹 chip（3 个红叉失败动作 + 1 个绿勾正确动作）。
6. (a) 下段：两个白卡机制微图——横向条形图「Agent action probs」（heat 0.62 玫瑰高亮 = hallucinated action）与「Success rate (%)」曲线（6→12%，低而平 = blind trial-and-error）。
7. (a) 底条：公式 `a_{t+1} ~ π_θ(· | h_t)` + 玫瑰文字「blind trial-and-error」+ 玫瑰 chip「hallucinated action」。
8. (b) 中段：104px `brain` 插图（WKM π_φ）+ 两张知识白卡——`book` 80px「Task knowledge κ」（egg likely in fridge；1 locate → 2 clean → 3 heat；global 标签）与 `network` 80px「State knowledge s_t」（Found and took the egg. / Next: clean egg in sink.；local 标签）。
9. (b) 下段：132px `search_tree`（`highlight=right accent=#0f766e` 绿色正确路径，Guided search）+ 白卡「kNN over B」4×2 热图（sim / match，colorbar）+ 白卡「Knowledge probs」横向条形图（clean 0.67 蓝高亮、take 0.33、heat 0）。
10. (b) 底条：融合公式 `a_{t+1} = argmax(γ p_agent + (1−γ) p_know)`、γ=0.4、绿勾 chip「clean egg in sinkbasin」。信息流：左面板自上而下「任务 → agent → 试错树/轨迹 → 概率/曲线 → 公式」；右面板「任务 → WKM → 全局 κ / 局部 s_t → 检索/概率 → 融合 → 最终动作」。配色角色：琥珀=task knowledge/传统面板，蓝=state knowledge/WKM 面板，青绿=正确路径/最终动作，玫瑰=失败/幻觉；4 级字号 26/20/16/13.5；线宽 1.4/1.6/2.4；圆角 18/10/8/4/2。

## 5. Stylist / Visualizer：关键实现

- **粉彩面板**：`rect` 粉彩底 + rx=18 + `shadow="2,3,6,0.14"`；面板内顶部圆角标题条（rx=18 胶囊，白字 20px 粗体）+ 4px 渐变强调条（`#f59e0b->#d97706` / `#60a5fa->#1d4ed8`）。
- **大插图（`illustration`）**：robot 112px、search_tree 140px（左）/132px（右）、brain 104px、book 80px、network 80px（n=8）；全部带 `shadow="2,3,6,0.14"`（book/network 0.12）。红/绿路径通过 `search_tree highlight=left|right accent=#be123c|#0f766e` 实现。
- **功能图标**：任务卡 `icon kind=doc_search size=44 style=duotone color=#1d4ed8 accent=#b45309`（3.8%W）；轨迹/底条内联状态图标 `cross`/`tick` 24px（2.1%W，均配文字标签，非唯一视觉焦点）。
- **白卡**：`rect` 白底 + rx=10 + `#1e293b sw=1.6` + `shadow="2,3,6,0.12"`；知识卡用琥珀/蓝描边区分 global/local。
- **机制微图**：`bars dir=h` ×2（横向条，`label_size=13.5` 保持字号层级）、`curve` ×1（`yticks="0,10"`）、`heatmap` ×1（4×2，`xlabels/ylabels/colorbar=1`）、`math` ×3（`\sim`、`\argmax`、`\gamma`）、`icon` ×8、`illustration` ×6。
- **字号**：26（图标题）/ 20（面板标题）/ 16（任务、卡片标题、公式）/ 13.5（正文、图表标签、图例、注释）；中位 13.5px = 1.16%W。
- **配色**：粉彩 `#fff6df`（传统）/ `#eaf4ff`（WKM）；强调色琥珀 `#b45309`、蓝 `#1d4ed8`、青绿 `#0f766e`、玫瑰 `#be123c`；墨色 `#1e293b`/`#111827`/`#334155`。文字颜色 4 种（`#111827`、`#334155`、`#ffffff`、`#be123c`）。
- **质感**：面板/卡片/插图软阴影；2 条渐变强调条；多色矢量插图（robot/book/network/brain/search_tree）承担 3D/等距视觉锚点角色（teaser 版式不强制 `box3d`/`slab`）。

## 6. 最终门禁结果

命令：

```bash
node skills/semagram-figure/scripts/verify.mjs docs/validation/generation/paper_wkm.sema \
  --design --strict --geometry --outdir .tmp_gen/paper_wkm
node skills/semagram-figure/scripts/style-audit.mjs docs/validation/generation/paper_wkm.sema
node skills/semagram-figure/scripts/figure-audit.mjs docs/validation/generation/paper_wkm.sema
node bin/geometry.mjs docs/validation/generation/paper_wkm.sema
```

结果：**VERIFY PASS**（`report.ok = true`），`style-audit` **0 告警**，`geometry` **PASS / clean=true**。

| 步骤 | 结果 | 明细 |
| --- | --- | --- |
| compile | ok | `semagram; 1160x640`，lint 0 告警 |
| pptx-audit | ok | `shapes=315 equations=3 fonts=Arial/Cambria Math` |
| review | skip | 无 `--ref`（design 模式） |
| detail-audit | ok | `micro=21 types=6 textBlocks=0 ratio=1.00`（illustration 6、icon 8、math 3、bars 2、curve 1、heatmap 1） |
| style-audit | **ok（0 告警）** | `bands=0 panels=0 prose=1 dashed=0 blockArrows=0`；`medianTextPctW=1.16`、`grayTextPct=4`、`inkStrokePct=54`、`fills=17`、`hueFamilies=3`、`typeSizes=4`、`textColors=4`、`strokeWidths=2`、`radii=5`、`nearAlign=0` |
| geometry | **ok（clean=true）** | `overlap=0 crossings=0 labels=0/0 contrast=5.02`；`whitespace=0.179`（coverage 0.821）；`alignment within=0.938 shared=0.719`；`hierarchy [26,20,16,13.5] monotone`；`palette chromatic=7 neutral=9`；`colorblind=0`；advisory 全绿 |
| complexity | ok | `primitives=269 (text=89 rect=78 line=71 path=30 polyline=1) svg=48KB`；limits 1500/800/1536KB |

说明：`verify` 末尾提示 `NOT delivery-ready: PowerPoint open test required`，因为任务指定的门禁命令未带 `--open`；本次交付以 `--design --strict --geometry` 全通过为准，未做 PowerPoint 实开测试。

### 6.1 自检表（对照 `TOP_CONFERENCE_ANATOMY.md` / `STYLE_GUIDE.md`）

| 规则 | 要求 | 本图实测 | 结论 |
| --- | --- | --- | --- |
| 宽高比 | 1.3–1.8（teaser 可到 1.9–2.0） | 1160×640 = **1.81** | 达标（贴上限） |
| 主视觉锚点 | ≥1 个 ≥10%W×18%H | 左 `search_tree` 140px = **12.1%W×21.9%H**；右 `search_tree` 132px = **11.4%W×20.6%H** | 达标（2 个） |
| 次锚点 | ≥2 个 ≥6%W | `robot` 112px（9.7%W）、`brain` 104px（9.0%W）、`book` 80px（6.9%W）、`network` 80px（6.9%W）、`heatmap` 96×88（8.3%W） | 达标（5 个） |
| 主插图尺寸 | 80–140px（≥9%W） | robot 112、tree 140/132、brain 104、book 80、network 80 | 达标 |
| 功能图标 | ≥3.5%W（1160px ≥40px） | `doc_search` 44px = **3.8%W** ×2；内联 `cross`/`tick` 24px = 2.1%W ×6（均配文字，非唯一焦点） | 主图标达标；内联状态图标为最小允许值 24px |
| 粉彩面板 | 2–4 个，粉彩底 + 圆角 + 软阴影 | 2 个（`#fff6df` / `#eaf4ff`），rx=18，`shadow="2,3,6,0.14"`；几何面积 2×39.6% = **79.1%** 画布 | 达标（teaser 双面板特例） |
| 粉彩像素占比 | ≥0.25（低饱和浅色像素） | **0.296**（V≥0.88、S 0.04–0.35、非白）；严格 V 0.90–0.98 口径 0.078（面板底色 V=1.0） | 达标（宽松口径） |
| 非白像素占比 | ≥0.50 | **0.521** | 达标 |
| 高饱和像素占比 | 0.05–0.35 | **0.122** | 达标 |
| 字号 4 级 | 1160px：23–28 / 19–22 / 16–18 / 13.5–15 | **26 / 20 / 16 / 13.5**；中位 1.16%W；标题/正文 1.625；相邻比 1.30/1.25/1.185 | 达标 |
| 文字颜色 | ≤5 | **4**（`#111827`、`#334155`、`#ffffff`、`#be123c`） | 达标 |
| 色系 | ≤4 + 1 警示色 | style-audit `hueFamilies=3`（橙/蓝/青；红为警示色）；geometry `chromatic=7`、`colorblind=0` | 达标 |
| 阴影/渐变 | ≥2 类质感元素 | 阴影（面板/卡片/插图）+ 渐变（2 条强调条）+ 多色插图 | 达标 |
| 圆角 | 面板 14–18 / 卡片 10–12 / pill 6–8 | 18 / 10 / 8（另有 4 图例块、2 渐变条/条图内部） | 达标 |
| 线宽 | 结构 1.5–2.0 / 箭头 2.2–2.6 | 1.6 结构、1.4 chip、2.4 图例箭头（style-audit `strokeWidths=2`） | 达标 |
| 留白 | 无 >8%W 纯白空区 | geometry `whitespace=0.179`；面板内由卡片/插图填满 | 达标 |
| 对齐 | 4px 网格、共享边 | `within=0.938`、`shared=0.719`、`nearAlign=0` | 达标 |
| 对比度 | WCAG AA | 最小 **5.02**（白字 on `#b45309` 标题条），0 违规 | 达标 |
| 密度 | 微图 ≥6、类型 ≥3、ratio ≥0.4 | micro=21、types=6、textBlocks=0、ratio=1.00 | 达标 |

## 7. 生成轮次与每轮改动

### 轮 0：Retriever + 首稿

- 读 `TOP_CONFERENCE_ANATOMY.md`、`STYLE_GUIDE.md`、`DSL_SPEC.md`、`ATOM_CATALOG.md`、`SKILL.md`；看 `docs/gallery/` 的 F03、HD06、HD08、S01、HD21。
- 用临时 `.sema` 测试 16 个 `illustration` 与 `search_tree highlight=left|right accent=` 的渲染效果，确认 112–160px 下清晰；测试 `\argmax`、`\pi_{\theta}`、`\mathcal{B}` 等 math 语法（`\kappa` 仍渲染成字面量，改用 Unicode κ）。
- 首稿 1160×640：双粉彩面板 + 5 个大插图 + 2 棵树（红/绿路径）+ 轨迹 chips + 横向条 ×2 + 曲线 + 热图 + 3 条公式 + 图例。首轮 `verify` 仅 geometry `overlap=2`（面板顶部「圆角标题条 + 直角补块」两个 rect 重叠 83.3%），其余全过。

### 轮 1：消除标题条重叠

- 把「圆角标题条 + 直角补块」改为面板内单个圆角胶囊标题条（`rect x=36/604 y=84 w=520 h=40 rx=18`），与面板形成包含关系；`verify` 变为 **PASS**，geometry `overlap=0`。
- 同时确认 `style-audit` 0 告警、`detail-audit` micro=22 types=6。

### 轮 2：目检 1×/2× 后的版式修正

- 热图 6 列在 96px 宽下 `e1…e6` 标签挤在一起 → 改为 **4 列**（`e1…e4`，values 0.92/0.88/0.81/0.34 与 1/1/1/0），标签间距 24px，清晰可读。
- 「Knowledge probs」标题与 `P_know` 公式相撞 → 删除公式，保留标题；条形图宽度 144→140，避免 0.67 数值标签贴到卡片右缘。
- 左右搜索树 148/132 不对称、两面板底条高度不一致 → 左树 140、右树 132；两面板机制行统一 `y=380..528`，底条统一 `y=536..608`；条形图/曲线加高到 104px。
- 2× 渲染复核：公式、热图标签、条形图数值、卡片边距均无碰撞。

### 轮 3：细节与语义补强

- 右树下方加「Guided search」标签（与左「Trial-and-error」对称）；底条收紧到 `y=540..608`，给标签留 4.6px 间距。
- 两张知识卡右侧空白处加 `global`（琥珀）/ `local`（蓝）小标签，强化 global/local 语义并平衡卡片密度。
- WKM 下方副标题由「global + local」改为「knowledge prior」，避免与面板副标题、卡片标签三处重复。
- 最终 `verify` PASS、`style-audit` 0 告警、geometry `clean=true`（advisory 全绿，最小对比度 5.02）。

## 8. 与原主图 F01 的对比

### 8.1 原图获取说明

生成阶段提交（commit `b7246108f`）之后才打开 F01；随后把本节对比写入报告并 amend（最终提交见 `git log -1`）。本 worktree 的 `benchmark/originals/` 只有 `manifest.json`，没有 `F01.jpg`；按 manifest 的 `image_url` 下载到 `.tmp_gen/paper_wkm/F01.jpg`（814×336，与 manifest `size` 一致）。`docs/gallery/F01.webp`（520px 缩略图）与 `docs/assets/benchmark/F01.webp`（760×314）未用于生成，仅作对照备份。

### 8.2 review 指标

```bash
node skills/semagram-figure/scripts/review.mjs \
  --ref .tmp_gen/paper_wkm/F01.jpg \
  --cand .tmp_gen/paper_wkm/paper_wkm.png \
  --out .tmp_gen/paper_wkm/diff.png --json
```

| 指标 | 本图（round 10） | round 9 旧稿 | 说明 |
| --- | --- | --- | --- |
| meanAbs | **44.48** | 39.55 | 复刻阈值 14；design 对比仅咨询 |
| ssim | **0.3298** | 0.3992 | 结构相似度 |
| inkIoU | **0.115** | 0.098 | 墨迹重叠；复刻阈值 0.45 |
| inkIoU_soft | **0.124** | — | 模糊后墨迹重叠 |
| aspectDelta | **0.2518** | 0.2518 | 原图 814×336（2.42:1）vs 候选 1160×640（1.81:1） |
| ink-fit | **skipped** | skipped | 墨迹包围盒宽高比差 33.7%，拒绝配准（不强行拉伸） |
| residual | missingInk 37.4%、extraInk 19.8%、toneInInk 22.3%、backgroundTone 18.1%、shade 2.5% | missingInk 48.3%、extraInk 10%、toneInInk 14.9%、backgroundTone 25.5% | 主要差异来自结构/版式不同，而非配色 |
| pass | false | false | 设计对比不要求过复刻阈值 |

并排对比图：`.tmp_gen/paper_wkm/side_by_side.png`（F01 在上、本图在下，同宽 1160）；差异图：`.tmp_gen/paper_wkm/diff.png`。

说明：本图比 round 9 旧稿的 meanAbs/ssim 更差、inkIoU 略好，是因为本图把大量面积给了机制卡片（知识卡、热图、条形图、曲线、公式），与 F01 的「两棵大树 + 少量标签」构图差异更大；像素指标在 aspectDelta=25.2%、ink-fit 拒绝配准的前提下只能当结构差异参考，不能当质量判据。

### 8.3 像素/密度对比（同一口径）

| 指标 | F01 原图 | 本图 | 差异 |
| --- | --- | --- | --- |
| 宽高比 | 2.42（814×336） | 1.81（1160×640） | 本图更接近顶会中位 1.44，但比 F01 高 |
| 非白像素占比 | **0.805** | **0.521** | F01 更满（几乎无白卡）；本图白卡多 |
| 粉彩浅色像素占比（V≥0.88、S 0.04–0.35） | **0.626** | **0.296** | F01 面板几乎全粉彩；本图被白卡覆盖 |
| 高饱和像素占比（S>0.45） | 0.043 | **0.122** | 本图强调色/条形/标题条更饱和 |
| 暗部占比（V<0.35） | 0.044 | 0.024 | F01 粗墨边/手绘线更多 |
| 最大视觉锚点 | 搜索树约 **35–39%W**（~290–315px/814） | 搜索树 **12.1%W**（140px/1160） | F01 树是绝对主角；本图树受 140px 规格限制 |
| 机器人插图 | 约 **8.6%W**（~70px/814），跨面板顶边 | **9.7%W**（112px/1160），面板内 | 本图机器人略大，但不在顶边 |
| 主要标签字号 | 约 1.5–2.0%W（“agent model” ~2.0%W） | 1.16–2.24%W（标题 2.24、面板 1.72、正文 1.38、注释 1.16） | F01 标签整体更大；本图信息多、注释偏小 |

### 8.4 目检各维度对比

| 维度 | F01 原图 | 本图 paper_wkm | 谁更好 / 为什么 |
| --- | --- | --- | --- |
| **结构** | 两面板各一棵**大搜索树**：左树红 trial-and-error 分支多 + 一条绿 correct path；右树分支少、绿路径直达；顶部橙色机器人跨面板顶边；左上有红/绿箭头 legend；右面板左侧 network（world knowledge model）+ book（task knowledge）+ 小 network（state knowledge）+ know./agent probs 小条形图 + trajectories 图标；叶节点红框 “hallucinatory action”；根节点 “first step”。 | 两面板各一棵**中等搜索树**（140/132px，红/绿路径）+ 机器人/大脑/书本/网络插图 + 轨迹 chips + 横向条 ×2 + 成功率曲线 + kNN 热图 + 3 条公式 + 顶栏 legend；右面板知识卡写具体 κ/s_t 文本与 global/local 标签。 | **F01 结构更 teaser**：一棵大树 + 机器人一眼讲完「试错 vs 正确路径」，缩到双栏宽仍可读。**本图机制更完整**：task/state knowledge 的具体内容、kNN 检索、P_agent/P_know 数值、加权融合公式与 γ 都是 F01 没有的。 |
| **信息量** | 少而精：树拓扑、红/绿路径、first step、hallucinatory action、task/state knowledge、know./agent probs、trajectories、legend；文字标签约 10 个。 | 多而细：21 个机制微图（illustration 6、icon 8、math 3、bars 2、curve 1、heatmap 1），具体知识文本、概率数值、公式、γ、成功率曲线。 | **本图信息量更大**（方法细节、可读数值、检索机制）；**F01 信息密度更高**（用树和图标在更小画布里讲完对比）。 |
| **排版** | 814×336（2.42:1），两面板等宽，左黄右蓝粉彩底；机器人跨面板顶边；树占满面板；legend 在左上/右上；标签相对画布大。 | 1160×640（1.81:1），两面板等宽 544px，左黄右蓝粉彩底；胶囊标题条 + 白卡网格；4 级字号 26/20/16/13.5；4px 网格对齐（within=0.938、nearAlign=0）。 | **F01 排版更适合 teaser**：横向紧凑、焦点集中、留白多、缩到双栏仍能读。**本图排版更适合方法图**：分区清楚、对齐严格、信息可检索；但卡片多、树相对小，缩到 50% 时注释与热图标签会吃力。 |
| **配色** | 左面板浅黄 `#fefdd8`、右面板浅蓝 `#d5ebfd`；红=试错/幻觉，绿=正确路径，橙=机器人，紫=know. probs，黑=agent probs；高饱和、强对比。 | 左面板 `#fff6df`、右面板 `#eaf4ff`；玫瑰=失败/幻觉，青绿=正确路径/最终动作，琥珀=task knowledge，蓝=state knowledge；粉彩更浅，白卡更多；色盲安全（0 冲突）。 | **F01 配色更直观**：红/绿直接对应错/对，黄/蓝面板一眼区分；但红绿对色盲不友好。**本图配色更规范**：低饱和底 + 高饱和焦点、语义跨面板一致、色盲安全；但面板底色更淡、白卡削弱了粉彩面积。 |
| **可读性** | 树节点无标签，靠颜色和位置读；小字 “know. probs / agent probs” 偏小；但 “trial-and-error / correct path / hallucinatory action / agent model” 等关键标签大而清楚。 | 所有标签 13.5–26px，对比度 ≥5.02；概率有数值（0.62/0.24/0.14、0.67/0.33/0）、公式可读；但 13.5px 注释在 1160px 下相对偏小，热图/条形图标签在 50% 缩放下吃力。 | **F01 关键概念更易读**（大标签 + 颜色 + 图标）；**本图细节更易读**（数值、公式、知识文本），但整体缩放后可读性不如 F01。 |
| **锚点/图标** | 树 ~37%W、机器人 ~8.6%W；book/network 小插图约 4–6%W；图标手绘感强。 | 树 12.1%W、机器人 9.7%W、大脑 9.0%W、书本/网络 6.9%W、doc_search 图标 3.8%W；内联状态图标 2.1%W。 | **F01 主锚点更大**（树占满面板）；**本图锚点数量更多、尺寸达标**（2 个主锚点 + 5 个次锚点 + 44px 主图标），但树没有成为绝对主角。 |
| **质感/审美** | 手绘/插画感：粗墨边、圆角粉彩面板、橙色机器人、书本、网络节点、红绿箭头；像 NeurIPS teaser，亲和力与记忆点强。 | 干净矢量：粉彩面板 + 白卡 + 软阴影 + 渐变强调条 + 多色矢量插图 + 统一 4px 网格；更“精致方法图”，但手绘温度与单一视觉焦点弱于 F01。 | **F01 审美更有辨识度**（手绘插图 + 大树构图）；**本图更精致、规范、信息完整**，但视觉记忆点不如 F01 集中。 |

### 8.5 差距原因

- **文字描述与视觉隐喻的差距**：论文文字给的是方法机制（task knowledge、state knowledge、KB 检索、加权预测），不是 Figure 1 的构图；F01 的「两棵大树 + 机器人跨顶边 + 红绿箭头 + 极简标签」是作者为「一眼对比」设计的插画语言，单靠文字无法唯一还原。
- **任务规格与 F01 的取舍**：任务要求大插图 80–140px，本图树取 140/132px（12.1%/11.4%W），而 F01 的树约 35–39%W；本图把剩余面积给了知识卡、热图、条形图、曲线与公式，因此树不是绝对主角。
- **画布比例**：本图按任务要求取 1160×640（1.81:1），F01 是 814×336（2.42:1）的紧凑 teaser；aspectDelta=25.2% 导致 ink-fit 拒绝配准，像素指标只能作结构差异参考。
- **粉彩面积**：本图面板面积 79.1%，但内部白卡覆盖了大量粉彩，像素级粉彩浅色占比 0.296，低于 F01 的 0.626；F01 的面板几乎直接露出粉彩底。
- **设计目标不同**：F01 回答「为什么需要 WKM」（试错 vs 正确路径）；本图回答「WKM 怎么工作」（全局 κ + 局部 s_t + kNN + 加权融合）。两者互补。

### 8.6 如果做参考引导迭代（下一轮可选，不属于本轮纯文字生成）

- 把两棵搜索树放大到 240–300px（21–26%W），让树成为面板主角；机器人移到面板顶边跨出（F01 的做法），右面板也用机器人或 WKM 大插图作顶边焦点。
- 减少白卡数量或把知识卡改成半透明/粉彩底，让面板粉彩露出更多（目标粉彩浅色占比 ≥0.45）。
- 正文/注释字号上调到 17/14（1.47/1.21%W），更接近 F01 的 1.5–2.0%W。
- 若定位纯 teaser，可考虑 1160×520–560（2.1–2.2:1）的紧凑横版；若定位方法总览，保持 1160×640 并保留现有机制卡。
- 这些改动需要以 F01 为参考图做 reference-guided design，会改变「仅文字生成」的评测口径；本轮先如实记录差距。

## 9. 引擎与流程 gap 清单（按对出图的影响排序）

1. **`style-audit` 的 `panels` 检查失效**：`skills/semagram-figure/scripts/style-audit.mjs` 第 66–70 行的正则里混入了字面退格字符（`^H`，如 `/^rect^H/`、`/^Hw=/`），导致 `panels` 永远为 0、粉彩/高饱和面板检查从不触发。本图实际有 2 个粉彩面板（几何面积 79.1%），报告里只能手工核对。建议清理这些控制字符并补测试。
2. **geometry 的 overlap 诊断字段为 `false`**：`src/core/geometry.mjs` 第 126 行在 overlap 循环内定义了局部 `const round = x => ...`，遮蔽了外层 `round(v,n)` 取整函数，第 140 行 `area: round(area)` / `fraction: round(fraction,3)` 实际调用的是类型判断函数，输出 `false`。检测本身仍有效，但报告无法看出重叠面积/比例。建议重命名局部变量。
3. **`math` 仍不支持 `\kappa`**：渲染成字面量 `\kappa`；本次在 `text` 中用 Unicode `κ` 绕过。`\argmax`、`\pi_{\theta}`、`\mathcal{B}`、`\sim`、`\mid`、`\gamma` 均已正常。建议在 `normalizeMathSymbols` 补 `\kappa` 等常用希腊字母。
4. **`bars dir=h` 数值标签易溢出**：0.67 的条在 `w=144` 时数值标签贴到卡片右缘，只能缩到 `w=140` 并把 `0.00` 写成 `0`。建议数值标签右对齐到 `x+w` 内或自动缩短条长。
5. **`bars` 纵向标签字号 = `label_size+0.5`**：会把 13.5 变成 14.0，破坏严格 4 级字号层级（`hierarchy` 相邻比 <1.1）；横向条保持 `label_size` 原值。`grouped_bars` 的组标签 `+0.5`、数值标签 `-0.5` 也有同样问题。建议统一用 `label_size`。
6. **`heatmap` 的 `xlabels` 不自动避让**：6 列在 96px 宽下 13.5px 标签会挤成 `e1e2e3e4e5e6`；只能减到 4 列。`colorbar` 刻度默认 `[vhi, vlo]`，标签紧贴色条与卡片边缘。建议提供 `xlabel_step`/自动隐藏或旋转，以及 `colorbar_tick_pad`。
7. **渐变填充不被 geometry 的对比度检查解析**：`fill=c0->c1` 的 rect 在 `parseColor` 返回 null，文字若压在渐变条上会按白色画布计算对比度（白字→1.0 误报）。本图把文字放在纯色标题条上，渐变只用于无文字的 4px 强调条。建议 geometry 解析渐变首/末色或取平均色。
8. **`panel` 原子不支持标题条/渐变/右对齐副标题**：本次用 `rect` + `text` 手搭面板；另外 `style-audit` 的 `panels` 只统计 `rect`，不统计 `panel`。建议 `panel` 增加 `title_bar=`/`title_grad=` 或让审计同时识别 `panel`。
9. **`illustration` 的 geometry 包围盒是整块正方形**：标签必须放在插图外；`search_tree` 的 `highlight` 只支持单条路径（left/right），无法同时画「多条失败分支 + 一条正确路径」。本图用两棵树（红/绿各一）对比，若要在同一棵树上画多红一绿需要手画节点或扩展 `highlight` 为多路径。
10. **`review.mjs` 的 ink-fit 对宽高比差异 >8% 直接跳过**：F01 为 2.42:1，本图 1.81:1，像素指标只能作咨询参考（见 §8）。
11. **`benchmark/originals/F01.jpg` 在 worktree 缺失**：只有 `manifest.json`，对比时需按 `image_url` 下载或使用 `docs/gallery/F01.webp`。建议提供 `fetch_originals.mjs` 或把 originals 纳入构建步骤。
12. **`style-audit` 的 `textColors` 计入 math 字形颜色**：本图文字颜色 4 种（含白色标题字），若再给公式加蓝/青强调色会超过 5 种。建议 math 颜色单独计数或上限放宽到 6。

## 10. 结论

- 从论文文字 + 同类顶会 teaser 参考出发，重做了 1160×640 双粉彩面板 teaser 主图：左黄「Traditional agent planning」+ 红路径搜索树 + 机器人 + 试错轨迹 + 概率/成功率；右蓝「Agent planning with WKM」+ 绿路径搜索树 + 大脑/书本/网络插图 + task/state knowledge 卡 + kNN 热图 + 知识概率 + 加权融合公式 + 最终动作。
- 最终 `verify --design --strict --geometry` **PASS**，`style-audit` **0 告警**，geometry **clean=true**（overlap=0、crossings=0、contrast=5.02、colorblind=0），`detail-audit` micro=21/types=6/textBlocks=0/ratio=1.00。
- 自检表对照 `TOP_CONFERENCE_ANATOMY.md`：主锚点 2 个（12.1%W×21.9%H、11.4%W×20.6%H）、次锚点 5 个、主插图 80–140px、主图标 44px（3.8%W）、2 个粉彩面板（79.1% 面积）、非白 0.521、粉彩浅色 0.296、4 级字号 26/20/16/13.5、宽高比 1.81、阴影+渐变+多色插图；仅内联状态图标为 24px（最小允许值，均配文字）。
- 与 F01 的对比见 §8：review 指标 `meanAbs=44.48 / ssim=0.3298 / inkIoU=0.115`（aspectDelta 25.2%，ink-fit 拒绝配准，design 对比仅咨询）；像素密度 F01 更高（非白 0.805 vs 0.521、粉彩浅色 0.626 vs 0.296），本图高饱和焦点更多（0.122 vs 0.043）。目检结论：F01 在「单一大树锚点、机器人跨顶边、紧凑 teaser、标签相对更大」上更好；本图在「方法机制完整度、具体知识/数值/公式、色盲安全、对齐与质感规范」上更好。差距主要来自文字描述无法还原 F01 的插画构图，以及任务规格把插图限制在 80–140px、画布取 1.81:1。
- 引擎/流程 gap 见 §9（最优先：`style-audit` panels 正则控制字符、geometry overlap 的 `round` 遮蔽、`\kappa` 支持）。
