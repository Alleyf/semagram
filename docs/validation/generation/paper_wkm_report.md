# paper_wkm — 顶会 teaser 级主图重做（round 11）

## 1. 任务与交付

- 论文：**Agent Planning with World Knowledge Model**（Qiao et al., NeurIPS 2024, arXiv:2405.14205）。
- 目标：在 round 10 基础上把 teaser 冲击力再推一档——对照原主图 F01 的构图（搜索树占 ~35–39%W、机器人跨面板顶边、大书本/网络插图、红/绿路径与图例），把主锚点放大到 25–40%W，加入示例输入/输出（任务卡、轨迹 chips），保持双粉彩面板、4 级字号、`style-audit` 0 告警、`verify --design --strict --geometry` PASS。
- **生成阶段不看 F01**：先按论文文字 + `docs/TOP_CONFERENCE_ANATOMY.md` / `docs/STYLE_GUIDE.md` / `docs/DSL_SPEC.md` / `docs/ATOM_CATALOG.md` / `skills/semagram-figure/SKILL.md` 与 `docs/gallery/` 的其它 teaser/framework 原图（F03、HD06、HD08、HD21、HD23、HD24）重做，提交 `0dcb18d54` 之后才打开 `docs/gallery/F01.webp` 与下载的 `F01.jpg` 做对比；对比后只补了「first step」根节点标签与报告，未按 F01 重排构图。
- 交付：
  - `docs/validation/generation/paper_wkm.sema`
  - `docs/validation/generation/paper_wkm.svg`（1160×720，Arial + Cambria Math，纯矢量）
  - `docs/validation/generation/paper_wkm_report.md`（本文件）
- 分支：`gen/paper_wkm-r11`（基于 `feat/round-10`，含 round 10 引擎能力：`illustration`、`icon style=duotone|filled`、`panel`、`shadow=`、渐变、`grouped_bars`、多序列 `curve`、`heatmap cell_labels/colorbar_title`）。

## 2. 论文方法摘要（读到的要点）

- 问题：LLM agent 做交互式规划（POMDP）时，早期环境信息少 → **blind trial-and-error**；后期信息冗余 → 对当前世界状态认知混乱 → **hallucinatory actions**。
- 人类有 mental world knowledge model：任务前提供 **global task knowledge**（环境/任务常识、workflow），任务中维护 **local state knowledge**（当前世界状态认知）。
- 方法：参数化 **World Knowledge Model (WKM)**，与 agent 模型用 LoRA 共享同一 backbone。
  - **Task knowledge synthesis**：expert 轨迹（chosen）vs experienced agent 采样轨迹（rejected）对比，自合成 task knowledge κ。
  - **State knowledge summarization**：对 expert 轨迹每一步自总结 state knowledge s_t，组成 `(a_t, s_t, a_{t+1})` 三元组，构建 **state knowledge base B**（不直接拼进上下文，而是检索）。
  - **Inference**：WKM 先由任务 u 生成 κ 拼进历史 `h_t=(u,κ,a0,o0,…,at,ot)` 做全局引导；每步 WKM 由 h_t 生成 s_t，以 s_t 为 query 在 B 中做 kNN 检索，统计 next action 得到 `P_know`；agent 给出 `P_agent`；加权融合 `a_{t+1} = argmax(γ·p_agent + (1−γ)·p_know)`。
- 论文 Figure 1 的 caption 是 **Traditional agent planning vs. Agent planning with world knowledge model**；主图按「传统 vs. WKM」双面板 teaser 设计。

## 3. Retriever：同类顶会原图观察（生成阶段，均非 F01）

| 图 | 版式 | 锚点与图标 | 配色/质感 | 本轮借鉴 |
| --- | --- | --- | --- | --- |
| F03（ICLR 2025, framework） | 3 个粉彩面板 + 右列流程 | 多色卡通插图（医生/学生/机器人）、大图标、照片 | 粉彩底 + 白卡 + 粗墨边 + 圆角 | 面板内「大插图 + 标签 + 小卡片」的密度 |
| HD08（ICLR 2027, framework） | 4 列粉彩面板 | 大图标（文档/听诊器/图表/机器人）、小卡片 | 蓝/黄/绿/粉四色粉彩 + 白卡 | 粉彩面板区分语义；图标尺寸大（≥40px） |
| S01（ICML 2025, teaser） | 上下对比 + 中间大渐变条 | 大图标（工具/文档/叉）、节点图 | 白底 + 蓝紫渐变条 + 粗墨边 | 渐变条作为视觉焦点；红/绿/蓝语义色 |
| HD21（ICLR 2023, teaser） | 3×4 照片网格 | 单格大照片 + 小图标 | 高饱和照片 + 白底 | 大锚点占面板 25–50%；网格密度 |
| HD23（CVPR 2025, teaser） | 3 行 × 多列示例网格 | 单图 34%W×22%H、3D 朝向小图标 | 照片 + 白底 + 列标签 | 大锚点 + 列标签的 teaser 节奏 |
| HD06（AAAI 2027, framework） | 上中下三带 + 白卡 | 视频帧照片、时间线、热图 | 白卡 + 彩色标题条 + 细墨边 | 标题条 + 白卡的层级；每段一个机制微图 |
| HD24（teaser） | 左大坐标图 + 右长文本 | 大图表 47%W×73%H | 白底 + 红/绿箭头 | 单一超大锚点 + 少量大标签的冲击力 |

结论：顶会 teaser/framework 主图普遍是「2–4 个粉彩面板 + 1–2 个超大锚点（≥25%W）+ 大插图/大图标 + 白卡 + 彩色标题条 + 红/绿语义路径 + 图例」，字号相对画布大（标题 2.0–2.4%W），图标 3.5–6%W，主插图 9–15%W。

## 4. Planner：结构规划（10 行）

1. 画布 **1160×720**（宽高比 **1.611**，落在 1.3–1.8 且更接近顶会中位 1.44），白底，Arial，`snap=4`，`rect_rx=0`。
2. 顶部：图标题 26px 粗体（x=28,y=40）+ 右上图例（红箭头 failed trial、绿箭头 correct path、琥珀块 task knowledge、蓝块 state knowledge）。
3. 左右两个等宽粉彩面板：(a) 黄 `#fff6df`（x=24..568）、(b) 蓝 `#eaf4ff`（x=592..1136），各 544×600，rx=18，`shadow="2,3,6,0.14"`；面板内顶部为圆角标题条（琥珀 `#b45309` / 蓝 `#1d4ed8`，白字 20px 粗体）+ 4px 渐变强调条。
4. **共享 agent 机器人跨面板顶边**：132px `robot` 插图居中于两面板接缝（x=514..646, y=50..182），面板顶边 y=96 → 46px 探出面板上方、86px 压入面板；下方白底胶囊「LLM agent π_θ」。
5. 两面板共享同一任务卡（白卡 + 44px `doc_search` duotone 图标 + 16px 粗体任务句），作为**示例输入**；任务卡在机器人两侧留出 496..664 的中缝。
6. (a) 主锚点：**320px `search_tree`**（27.6%W×44.4%H，`depth=3 highlight=left accent=#be123c` 红色失败路径），根节点旁「first step」；右侧 4 个轨迹 chips（3 红叉失败动作 + 1 绿勾正确动作）作为**示例输出**。
7. (a) 机制微图：白卡「Action probs」横向条形图（heat 0.62 玫瑰高亮 = hallucinated action、clean 0.24、take 0.14）；底条公式 `a_{t+1} ~ π_θ(· | h_t)` + 玫瑰文字「blind trial-and-error」+ 玫瑰 chip「hallucinated action」。
8. (b) 主锚点：**320px `search_tree`**（`highlight=right accent=#0f766e` 绿色正确路径），根节点旁「first step」；右侧两张知识白卡——**152px `book`**「Task knowledge κ」（egg likely in fridge；locate → clean → heat）与 **152px `network`**（n=10）「State knowledge s_t」（Found and took the egg. / Next: clean egg in sink.）。
9. (b) 底条：融合公式 `a_{t+1} = argmax(γ p_agent + (1−γ) p_know)` + 绿勾 chip「clean egg in sinkbasin」（**示例输出**）。
10. 信息流：左面板自上而下「任务 → 试错树/轨迹 → 动作概率 → 公式」；右面板「任务 → 引导树 + 全局 κ / 局部 s_t → 融合 → 最终动作」。配色角色：琥珀=task knowledge/传统面板，蓝=state knowledge/WKM 面板，青绿=正确路径/最终动作，玫瑰=失败/幻觉；4 级字号 26/20/16/13.5；线宽 1.4/1.6/2.4；圆角 18/10/8/4/2。

## 5. Stylist / Visualizer：关键实现

- **粉彩面板**：`rect` 粉彩底 + rx=18 + `shadow="2,3,6,0.14"`；面板内顶部圆角标题条（rx=18 胶囊，白字 20px 粗体）+ 4px 渐变强调条（`#f59e0b->#d97706` / `#60a5fa->#1d4ed8`）。
- **大插图（`illustration`）**：`search_tree` 320px ×2（27.6%W，红/绿路径）、`robot` 132px（11.4%W，跨面板顶边）、`book` 152px（13.1%W）、`network` 152px n=10（13.1%W）；全部带 `shadow="2,3,6,0.14"`（book/network 0.12）。相比 round 10：树 140/132→320/320（+2.3×），机器人 112→132，书本/网络 80→152（+1.9×）。
- **功能图标**：任务卡 `icon kind=doc_search size=44 style=duotone color=#1d4ed8 accent=#b45309`（3.8%W）；轨迹/底条内联状态图标 `cross`/`tick` 24px（2.1%W，均配文字标签，非唯一视觉焦点）。
- **白卡**：`rect` 白底 + rx=10 + `#1e293b sw=1.6` + `shadow="2,3,6,0.12"`；知识卡用琥珀/蓝描边区分 global/local。
- **机制微图**：`bars dir=h` ×1（横向条，`label_size=13.5`）、`math` ×2（`\sim`、`\argmax`、`\gamma`、`\mathrm`）、`icon` ×8、`illustration` ×5；`detail-audit` micro=16、types=4（illustration/icon/bars/math）。
- **字号**：26（图标题）/ 20（面板标题）/ 16（任务、卡片标题、公式、区块标题）/ 13.5（正文、图表标签、图例、注释）；中位 13.5px = 1.16%W。
- **配色**：粉彩 `#fff6df`（传统）/ `#eaf4ff`（WKM）；强调色琥珀 `#b45309`、蓝 `#1d4ed8`、青绿 `#0f766e`、玫瑰 `#be123c`；墨色 `#1e293b`/`#111827`/`#334155`。文字颜色 4 种（`#111827`、`#334155`、`#ffffff`、`#be123c`）。
- **质感**：面板/卡片/插图软阴影；2 条渐变强调条；多色矢量插图（robot/book/network/search_tree）承担 3D/等距视觉锚点角色（teaser 版式不强制 `box3d`/`slab`）。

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
| compile | ok | `semagram; 1160x720`，lint 0 告警 |
| pptx-audit | ok | `shapes=225 equations=2 fonts=Arial/Cambria Math` |
| review | skip | 无 `--ref`（design 模式） |
| detail-audit | ok | `micro=16 types=4 textBlocks=1 ratio=0.94`（illustration 5、icon 8、bars 1、math 2） |
| style-audit | **ok（0 告警）** | `bands=0 panels=2 saturatedPanels=0 prose=0 dashed=0 blockArrows=0`；`medianTextPctW=1.16`、`grayTextPct=4`、`inkStrokePct=47`、`fills=17`、`hueFamilies=3`、`typeSizes=4`、`textColors=4`、`strokeWidths=2`、`radii=5`、`nearAlign=0` |
| geometry | **ok（clean=true）** | `overlap=0 crossings=0 labels=0/0 contrast=5.02`；`whitespace=0.182`（coverage 0.818）；`alignment within=0.922 shared=0.583`；`hierarchy [26,20,16,13.5] monotone`；`palette chromatic=7 neutral=7`；`colorblind=0`；advisory 全绿 |
| complexity | ok | `primitives=186 (text=56 line=69 rect=39 path=22) svg=37KB`；limits 1500/800/1536KB |

说明：`verify` 末尾提示 `NOT delivery-ready: PowerPoint open test required`，因为任务指定的门禁命令未带 `--open`；本次交付以 `--design --strict --geometry` 全通过为准，未做 PowerPoint 实开测试。

### 6.1 自检表（对照 `TOP_CONFERENCE_ANATOMY.md` / `STYLE_GUIDE.md`）

| 规则 | 要求 | 本图实测 | 结论 |
| --- | --- | --- | --- |
| 宽高比 | 1.3–1.8 | 1160×720 = **1.611** | 达标（更接近顶会中位 1.44） |
| 主视觉锚点 | ≥1 个 ≥10%W×18%H；目标 25–40%W | 左 `search_tree` 320px = **27.6%W×44.4%H**；右 `search_tree` 320px = **27.6%W×44.4%H** | 达标（2 个，均在 25–40%W） |
| 次锚点 | ≥2 个 ≥6%W | `robot` 132px（**11.4%W**，跨面板顶边）、`book` 152px（**13.1%W**）、`network` 152px（**13.1%W**） | 达标（3 个，均 ≥11%W） |
| 主插图尺寸 | ≥9%W（80–160px） | tree 320、robot 132、book 152、network 152 | 达标（全部 ≥11%W） |
| 功能图标 | ≥3.5%W（1160px ≥40px） | `doc_search` 44px = **3.8%W** ×2；内联 `cross`/`tick` 24px = 2.1%W ×6（均配文字，非唯一焦点） | 主图标达标；内联状态图标为最小允许值 24px |
| 粉彩面板 | 2–4 个，粉彩底 + 圆角 + 软阴影 | 2 个（`#fff6df` / `#eaf4ff`），rx=18，`shadow="2,3,6,0.14"`；几何面积 2×544×600 / (1160×720) = **78.2%** 画布 | 达标（teaser 双面板特例） |
| 粉彩像素占比 | ≥0.25（低饱和浅色像素） | **0.400**（V≥0.88、S 0.04–0.35、非白；round 10 为 0.296） | 达标 |
| 非白像素占比 | ≥0.50（密集类 ≥0.60） | **0.627**（round 10 为 0.521） | 达标 |
| 高饱和像素占比 | 0.05–0.35 | **0.147** | 达标 |
| 暗部占比 | 参考 F01 0.044 | **0.031**（round 10 为 0.024） | 接近 |
| 字号 4 级 | 1160px：23–28 / 19–22 / 16–18 / 13.5–15 | **26 / 20 / 16 / 13.5**；中位 1.16%W；标题/正文 1.625；相邻比 1.30/1.25/1.185 | 达标 |
| 文字颜色 | ≤5 | **4**（`#111827`、`#334155`、`#ffffff`、`#be123c`） | 达标 |
| 色系 | ≤4 + 1 警示色 | style-audit `hueFamilies=3`（橙/蓝/青；红为警示色）；geometry `chromatic=7`、`colorblind=0` | 达标 |
| 阴影/渐变 | ≥2 类质感元素 | 阴影（面板/卡片/插图）+ 渐变（2 条强调条）+ 多色插图 | 达标 |
| 圆角 | 面板 14–18 / 卡片 10–12 / pill 6–8 | 18 / 10 / 8（另有 4 图例块、2 渐变条）= **5 种** | 达标（style-audit 上限 5） |
| 线宽 | 结构 1.5–2.0 / 箭头 2.2–2.6 | 1.6 结构、1.4 chip/pill、2.4 图例箭头（style-audit `strokeWidths=2`） | 达标 |
| 留白 | 无 >8%W 纯白空区 | geometry `whitespace=0.182`；面板内由树/卡片/插图填满 | 达标 |
| 对齐 | 4px 网格、共享边 | `within=0.922`、`shared=0.583`、`nearAlign=0` | 达标 |
| 对比度 | WCAG AA | 最小 **5.02**（白字 on `#b45309` 标题条），0 违规 | 达标 |
| 密度 | 微图 ≥6、类型 ≥3、ratio ≥0.4 | micro=16、types=4、textBlocks=1、ratio=0.94 | 达标 |

## 7. 生成轮次与每轮改动

### 轮 0：Retriever + 首稿（v1）

- 读 `TOP_CONFERENCE_ANATOMY.md`、`STYLE_GUIDE.md`、`DSL_SPEC.md`、`ATOM_CATALOG.md`、`SKILL.md`；看 `docs/gallery/` 的 F03、HD06、HD08、HD21、HD23、HD24（均非 F01）。
- 用临时 `.sema` 测试 320px `search_tree`（`depth=3 highlight=left|right`）、160px `robot`/`book`/`network`/`brain`/`database` 的渲染效果，确认大尺寸下插图清晰、描边不糊。
- 首稿 1160×720：双粉彩面板 + 两棵 320px 搜索树（红/绿路径）+ 132px 机器人跨面板顶边 + 152px 书本/网络 + 任务卡 ×2 + 轨迹 chips ×4 + Action probs 条形图 + 2 条公式 + 最终动作 chip + 图例。
- 首轮 `verify`：`geometry overlap=2`（白底胶囊 `rect@504,188` 与两面板部分重叠，被判定为节点碰撞）；`style-audit` 告警 `radii=6`（胶囊 rx=14 使圆角种类达到 6）。

### 轮 1：消除胶囊重叠与圆角种类（v2）

- 把「白底胶囊 rect + 独立 text」改为 `rect ... label="LLM agent π_θ" label_size=13.5 label_color=#111827 weight=bold`，胶囊不再被 geometry 识别为含文本节点，`overlap=0`；同时把胶囊 rx 从 14 改为 10，圆角种类降为 5（18/10/8/4/2），`style-audit` 0 告警。
- 副作用：`detail-audit` 的 `textBlocks` 从 0 变为 1（带 label 的 rect 被计为文本块），`ratio` 0.94 仍远高于 0.4。

### 轮 2：目检 1×/2×/50% 后的版式微调（v3）

- 左面板「Trajectory」标题与任务卡间距仅 4px → 标题下移 4px（y=236），4 个 chips 同步下移 4px（244/288/332/376），与下方 Action probs 卡片保持 8px 间距。
- 左底条与右公式卡内容垂直居中：左底条公式 y=632、说明 y=660、chip y=620..664；右公式 y=620、chip y=636..680，上下留白 8–24px。
- 50% 缩略图复核：两棵大树、机器人、书本、网络、红/绿路径、chips 均可一眼辨认；2× 局部复核无碰撞。

### 轮 3：提交后打开 F01 对比，补根节点标签（v5，最终）

- 先提交 `0dcb18d54`（sema + svg），随后打开 `docs/gallery/F01.webp` 与 `F01.jpg`（814×336）做并排对比与 `review` 指标。
- 对照 F01 的「first step」根节点标注，在两棵树根节点右侧各加 13.5px 灰蓝文字「first step」（x=228/792, y=242），不改变构图；`verify` 仍 PASS、`style-audit` 0 告警、`geometry` clean。
- 最终 SVG 重新编译，报告更新后 amend 为最终提交。

## 8. 与原主图 F01 的对比

### 8.1 原图获取说明

生成阶段提交 `0dcb18d54` 之后才打开 F01；`docs/gallery/F01.webp`（520px 缩略图）用于目检，`F01.jpg`（814×336，与 manifest `size` 一致）按 manifest 的 `image_url` 下载到 `.tmp_gen/paper_wkm/F01.jpg` 用于 `review` 与像素统计。生成阶段未使用任何 F01 文件。

### 8.2 review 指标

```bash
node skills/semagram-figure/scripts/review.mjs \
  --ref .tmp_gen/paper_wkm/F01.jpg \
  --cand .tmp_gen/paper_wkm/final.png \
  --out .tmp_gen/paper_wkm/diff.png --json
```

| 指标 | 本图（round 11） | round 10 | 说明 |
| --- | --- | --- | --- |
| meanAbs | **42.94** | 44.48 | 复刻阈值 14；design 对比仅咨询（略优于 round 10） |
| ssim | **0.3694** | 0.3298 | 结构相似度（优于 round 10） |
| inkIoU | **0.113** | 0.115 | 墨迹重叠；复刻阈值 0.45（基本持平） |
| inkIoU_soft | **0.121** | 0.124 | 模糊后墨迹重叠 |
| aspectDelta | **0.335** | 0.2518 | 原图 814×336（2.42:1）vs 候选 1160×720（1.61:1）；本图更接近顶会中位 1.44，但离 F01 的扁宽更远 |
| ink-fit | **skipped** | skipped | 墨迹包围盒宽高比差 51.0%，拒绝配准（不强行拉伸） |
| residual | missingInk 38.9%、extraInk 17.1%、toneInInk 23.3%、backgroundTone 17.4%、shade 3.3% | missingInk 37.4%、extraInk 19.8%、toneInInk 22.3%、backgroundTone 18.1%、shade 2.5% | 主要差异来自结构/版式不同（F01 两棵大树占满面板、无任务卡/公式/知识卡） |
| pass | false | false | 设计对比不要求过复刻阈值 |

并排对比图：`.tmp_gen/paper_wkm/side_by_side.png`（F01 在上、本图在下，同宽 1160）；差异图：`.tmp_gen/paper_wkm/diff.png`。

### 8.3 像素/密度对比（同一口径）

| 指标 | F01 原图 | 本图 round 11 | round 10 | 差异/说明 |
| --- | --- | --- | --- | --- |
| 宽高比 | 2.423（814×336） | **1.611**（1160×720） | 1.81（1160×640） | 本图更接近顶会中位 1.44；F01 是扁宽双面板特例 |
| 非白像素占比 | **0.801** | **0.627** | 0.521 | 本图较 round 10 +0.106，仍低于 F01（F01 几乎无白卡） |
| 粉彩浅色像素占比（V≥0.88、S 0.04–0.35） | **0.627** | **0.400** | 0.296 | 本图较 round 10 +0.104，白卡占比下降 |
| 高饱和像素占比（S>0.45） | 0.068 | **0.147** | 0.122 | 本图强调色/路径/标题条更饱和 |
| 暗部占比（V<0.35） | 0.044 | **0.031** | 0.024 | F01 粗墨边/手绘线更多；本图较 round 10 略增 |
| 最大视觉锚点 | 搜索树约 **35–39%W** | 搜索树 **27.6%W**（320px/1160） | 12.1%W（140px/1160） | 本图锚点放大 2.3×，进入 25–40%W 目标区间，仍小于 F01 |
| 机器人插图 | 约 **8.6%W**，每面板一个、跨顶边 | **11.4%W**（132px/1160），一个共享机器人跨两面板顶边 | 9.7%W（112px），面板内 | 本图机器人更大且跨顶边；F01 是每面板一个 |
| 书本/网络插图 | 约 4–6%W（小图标） | **13.1%W**（152px/1160） | 6.9%W（80px） | 本图书本/网络远大于 F01，承担次锚点 |
| 主要标签字号 | 约 1.5–2.0%W | 1.16–2.24%W（标题 2.24、面板 1.72、正文 1.38、注释 1.16） | 同左 | F01 标签整体更大；本图信息多、注释偏小 |

### 8.4 目检各维度对比

| 维度 | F01 原图 | 本图 paper_wkm（round 11） | 谁更好 / 为什么 |
| --- | --- | --- | --- |
| **结构** | 两面板各一棵**占满面板的大搜索树**（约 35–39%W）：左树多条红 trial-and-error 分支 + 一条绿 correct path + 淡虚线分支，右树绿路径直达；每面板顶部一个橙色机器人跨顶边（agent model）；左上有红/绿箭头 legend，右上有绿箭头 legend；左树红框叶「hallucinatory action」+ 底部红叉，右树底部绿勾；右面板左侧 book（task knowledge）、network（world knowledge model）、小 network（state knowledge）、紫 know. probs 条、黑 agent probs 条、trajectories 图标。 | 两面板各一棵**320px 大搜索树**（27.6%W）：左树红路径、右树绿路径，根旁「first step」；一个 132px 机器人跨两面板顶边接缝（LLM agent π_θ）；顶部 legend；左面板任务卡 + 4 个轨迹 chips + Action probs 条 + 公式 + hallucinated action chip；右面板任务卡 + 152px book/network 知识卡 + 融合公式 + 最终动作 chip。 | **F01 更 teaser**：树更大、占满面板，红/绿分支同树对比，机器人每面板一个，一眼讲完「试错 vs 正确路径」。**本图机制更完整**：任务卡/轨迹 chips/具体 κ、s_t 文本/概率数值/融合公式/γ 都是 F01 没有的；书本/网络锚点更大。 |
| **信息量** | 少而精：树拓扑、红/绿路径、first step、hallucinatory action、task/state knowledge、know./agent probs、trajectories、legend；文字标签约 10 个。 | 多而细：16 个机制微图（illustration 5、icon 8、bars 1、math 2），任务卡 ×2、轨迹 chips ×4、具体知识文本、概率数值、2 条公式、最终动作 chip。 | **本图信息量更大**（方法细节、可读数值、示例输入/输出）；**F01 信息密度更高**（用树和图标在更小画布里讲完对比）。 |
| **排版** | 814×336（2.42:1），两面板等宽，左黄右蓝粉彩底；机器人跨顶边；树占满面板；legend 在面板内；标签相对画布大。 | 1160×720（1.61:1），两面板等宽 544px，左黄右蓝粉彩底；机器人跨两面板顶边接缝；胶囊标题条 + 白卡；4 级字号 26/20/16/13.5；4px 网格对齐（within=0.922、nearAlign=0）。 | **F01 排版更适合 teaser**：横向紧凑、焦点集中、缩到双栏仍能读。**本图排版更适合方法图**：分区清楚、对齐严格、信息可检索；树已放大到 27.6%W，但白卡仍多。 |
| **配色** | 左面板浅黄、右面板浅蓝；红=试错/幻觉，绿=正确路径，橙=机器人，紫=know. probs，黑=agent probs；高饱和、强对比。 | 左面板 `#fff6df`、右面板 `#eaf4ff`；玫瑰=失败/幻觉，青绿=正确路径/最终动作，琥珀=task knowledge，蓝=state knowledge；粉彩面积 0.400（round 10 为 0.296）；色盲安全（0 冲突）。 | **F01 配色更直观**：红/绿直接对应错/对，黄/蓝面板一眼区分；但红绿对色盲不友好。**本图配色更规范**：低饱和底 + 高饱和焦点、语义跨面板一致、色盲安全；粉彩面积明显提升。 |
| **可读性** | 树节点无标签，靠颜色和位置读；小字 “know. probs / agent probs” 偏小；但 “trial-and-error / correct path / hallucinatory action / agent model” 等关键标签大而清楚。 | 所有标签 13.5–26px，对比度 ≥5.02；概率有数值（0.62/0.24/0.14）、公式可读、知识文本具体；但 13.5px 注释在 1160px 下相对偏小。 | **F01 关键概念更易读**（大标签 + 颜色 + 图标）；**本图细节更易读**（数值、公式、知识文本），整体缩放后可读性仍不如 F01。 |
| **锚点/图标** | 树 ~37%W、机器人 ~8.6%W；book/network 小插图约 4–6%W；图标手绘感强。 | 树 27.6%W、机器人 11.4%W、书本/网络 13.1%W、doc_search 图标 3.8%W；内联状态图标 2.1%W。 | **F01 主锚点更大**（树占满面板）；**本图锚点数量更多、尺寸更均衡**（2 个 27.6%W 主锚点 + 3 个 ≥11%W 次锚点 + 44px 主图标），树已成为面板主角。 |
| **质感/审美** | 手绘/插画感：粗墨边、圆角粉彩面板、橙色机器人、书本、网络节点、红绿箭头；像 NeurIPS teaser，亲和力与记忆点强。 | 干净矢量：粉彩面板 + 白卡 + 软阴影 + 渐变强调条 + 多色矢量插图 + 统一 4px 网格；大插图 + 大锚点，teaser 感明显强于 round 10。 | **F01 审美更有辨识度**（手绘插图 + 大树构图）；**本图更精致、规范、信息完整**，视觉记忆点已集中到两棵大树 + 跨顶边机器人 + 大书本/网络。 |

### 8.5 差距原因与 round 11 的改进

- **round 11 已改进**：搜索树 140/132px → 320/320px（12.1%W → 27.6%W，进入 25–40%W 目标）；机器人 112px 面板内 → 132px 跨面板顶边；书本/网络 80px → 152px（6.9%W → 13.1%W）；新增任务卡 ×2（示例输入）与轨迹 chips ×4（示例输出）；画布 1160×640 → 1160×720（1.81 → 1.61，更接近顶会中位 1.44）；粉彩像素占比 0.296 → 0.400、非白 0.521 → 0.627；新增「first step」根节点标签；`review` meanAbs 44.48 → 42.94、ssim 0.3298 → 0.3694。
- **仍存在的差距**：F01 树约 35–39%W，本图 27.6%W（受面板内 chips/知识卡/公式占位限制，再放大需删减机制内容）；F01 左树同时画多条红失败分支 + 一条绿正确路径，本图 `search_tree` 原子只支持单条高亮路径；F01 每面板一个机器人，本图一个共享机器人（语义上更贴合「共享 agent 模型」）；F01 有 know. probs + agent probs 两组条形图，本图只保留 Action probs + 融合公式；F01 是 2.42:1 扁宽特例，本图按任务要求取 1.3–1.8。
- **设计目标不同**：F01 回答「为什么需要 WKM」（试错 vs 正确路径）；本图回答「WKM 怎么工作」（全局 κ + 局部 s_t + 加权融合），并保留示例输入/输出。

## 9. 引擎与流程 gap 清单（按对出图的影响排序）

1. **`illustration search_tree` 只支持单条高亮路径**（`highlight=left|right`）：无法在同一棵树上画「多条红失败分支 + 一条绿正确路径」（F01 左树的做法），也无法给不同分支上不同颜色。本图只能用「左树红路径 / 右树绿路径」两棵树对比。建议扩展 `highlight=left|right|both` 或 `paths=` 多路径/多色。
2. **跨面板胶囊被 geometry 判为节点重叠**：白底胶囊 `rect` + 独立 `text` 跨两面板接缝时，胶囊因包含文本被 `isNode` 识别，与两面板各重叠 84% → `overlap=2`。本图改用 `rect label=...` 绕过，但 `detail-audit` 因此把该胶囊计为 `textBlocks=1`。建议 geometry 对「小尺寸标签胶囊（面积 < 2% 画布）」豁免节点碰撞，或提供 `badge`/`pill` 原子不计入 textBlocks。
3. **`rect label=` 计入 `detail-audit` 的 textBlocks**：带 label 的胶囊/标签 rect 被当作文本块，降低 `micro/(micro+card)` 比例（本图 0.94）。建议区分「装饰性标签胶囊」与「内容卡片」。
4. **`style-audit` 圆角种类上限 5**：胶囊用 rx=14 会与面板 18/卡片 10/chip 8/图例 4/渐变条 2 凑成 6 种告警；本图把胶囊降到 rx=10 才过。建议把「胶囊/徽章」圆角归入卡片档或上限放宽到 6。
5. **`geometry` 的 overlap 诊断字段仍为 `false`**：`src/core/geometry.mjs` 第 126 行局部 `const round = x => ...` 遮蔽外层 `round(v,n)`，第 140 行 `area: round(area)` / `fraction: round(fraction,3)` 输出 `false`（round 10 已记录，本分支未修）。检测本身有效，但报告无法看重叠面积/比例。
6. **`math` 仍不支持 `\kappa`**：渲染成字面量 `\kappa`；本次在 `text` 中用 Unicode `κ` 绕过。`\argmax`、`\pi_{\theta}`、`\mathrm`、`\sim`、`\mid`、`\gamma` 均正常。
7. **`illustration` 的 geometry 包围盒是整块正方形**：320px 树的实际墨迹只占正方形的一部分，标签必须放在正方形外；本图把「first step」放在根节点右侧空白处，靠目检确认不碰节点。
8. **`review.mjs` 的 ink-fit 对宽高比差异 >8% 直接跳过**：F01 为 2.42:1，本图 1.61:1，aspectDelta=33.5%，像素指标只能作咨询参考（见 §8）。
9. **`benchmark/originals/F01.jpg` 在 worktree 缺失**：只有 `manifest.json`，对比时需按 `image_url` 下载或使用 `docs/gallery/F01.webp`。建议提供 `fetch_originals.mjs` 或把 originals 纳入构建步骤。
10. **`style-audit` 的 `textColors` 计入 math 字形颜色**：本图文字颜色 4 种（含白色标题字），若再给公式加蓝/青强调色会超过 5 种。建议 math 颜色单独计数或上限放宽到 6。
11. **`panel` 原子不支持标题条/渐变/右对齐副标题**：本次仍用 `rect` + `text` 手搭面板；建议 `panel` 增加 `title_bar=`/`title_grad=`，并让 `style-audit` 的 `panels` 同时识别 `panel`。
12. **`bars dir=h` 数值标签在窄卡片内偏挤**：0.62 的数值标签贴到卡片右缘（w=156 时刚好），再窄会溢出；建议数值标签右对齐到 `x+w` 内或自动缩短条长。

## 10. 结论

- round 11 把 `paper_wkm` 从「精致方法图」推向「teaser 主图」：两棵 320px 搜索树（27.6%W×44.4%H，红/绿路径）、132px 机器人跨两面板顶边、152px 书本/网络知识插图、任务卡 ×2（示例输入）、轨迹 chips ×4（示例输出）、Action probs 条形图、2 条公式、最终动作 chip、顶部图例；画布 1160×720（1.611），双粉彩面板（几何面积 78.2%），4 级字号 26/20/16/13.5。
- 最终 `verify --design --strict --geometry` **PASS**，`style-audit` **0 告警**，geometry **clean=true**（overlap=0、crossings=0、contrast=5.02、colorblind=0），`detail-audit` micro=16/types=4/textBlocks=1/ratio=0.94。
- 自检表对照 `TOP_CONFERENCE_ANATOMY.md`：主锚点 2 个（27.6%W×44.4%H）、次锚点 3 个（11.4%W、13.1%W、13.1%W）、主图标 44px（3.8%W）、2 个粉彩面板（78.2% 面积）、非白 0.627、粉彩浅色 0.400、高饱和 0.147、暗部 0.031、4 级字号、宽高比 1.611、阴影+渐变+多色插图；仅内联状态图标为 24px（最小允许值，均配文字）。
- 与 F01 的对比见 §8：review 指标 `meanAbs=42.94 / ssim=0.3694 / inkIoU=0.113`（aspectDelta 33.5%，ink-fit 拒绝配准，design 对比仅咨询）；像素密度 F01 更高（非白 0.801 vs 0.627、粉彩浅色 0.627 vs 0.400），本图高饱和焦点更多（0.147 vs 0.068）。目检结论：F01 在「单一大树占满面板、同树红/绿分支、每面板机器人、扁宽紧凑」上更好；本图在「锚点尺寸进入 25–40%W、大书本/网络、示例输入/输出、方法机制完整度、色盲安全、对齐与质感规范」上更好。
- 引擎/流程 gap 见 §9（最优先：`search_tree` 多路径高亮、跨面板胶囊的节点重叠豁免、geometry overlap 的 `round` 遮蔽）。
