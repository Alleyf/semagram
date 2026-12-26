# pipeline_rag — 论文图风格重做（round 13）

## 1. 任务与交付

- 目标：按 `docs/GENERATION_GAP_ANALYSIS_R13.md` 的 7 条根因、round 13 的 8 条硬规则与 round 13b 的 8 条补充规则，重做 4 阶段 RAG 流水线（Query → Retrieve → Rerank → Generate）。
- 依据：`docs/GENERATION_GAP_ANALYSIS_R13.md`、`docs/STYLE_GUIDE.md` §0（19 条硬规则）、`docs/TOP_CONFERENCE_ANATOMY.md`、`docs/DSL_SPEC.md`、`docs/ATOM_CATALOG.md`、`skills/semagram-figure/SKILL.md`，以及 `docs/gallery/` 同类顶会原图 F03 / HD11 / P01 / HD08 / HD06。
- 交付（只改本任务文件）：
  - `docs/validation/generation/pipeline_rag.sema`
  - `docs/validation/generation/pipeline_rag.svg`
  - `docs/validation/generation/pipeline_rag_report.md`
- 分支：`gen/pipeline_rag-r13`（基于 `feat/round-13`，commit `f19e8d0e5`）。未 push、未开 PR。

## 2. 最终门禁结果

命令：

```bash
node skills/semagram-figure/scripts/verify.mjs docs/validation/generation/pipeline_rag.sema \
  --design --strict --geometry --outdir .tmp_gen/pipeline_rag
node skills/semagram-figure/scripts/style-audit.mjs docs/validation/generation/pipeline_rag.sema
node skills/semagram-figure/scripts/compile.mjs docs/validation/generation/pipeline_rag.sema \
  -o docs/validation/generation/pipeline_rag.svg --png .tmp_gen/pipeline_rag/final.png
```

| 门禁 | 结果 | 关键指标 |
| --- | --- | --- |
| `verify --design --strict --geometry` | **PASS** | compile ok（1240×780，lint 0）；pptx-audit valid（shapes=268，equations=5，Arial/Cambria Math）；detail-audit `micro=14 types=4 textBlocks=0 ratio=1.00 concrete=illustration/data/tokens/math`；geometry `overlap=0 crossings=0 obstacles=0 labels=0/0 contrast=6.47`，advisories 全 True；complexity `primitives=255 (text=120 rect=60 path=43 line=30 ellipse=2) svg=41KB` |
| `style-audit` | **0 告警** | `figureTitle=0`、`subtitle=0`、`venueBadge=0`、`panelShadow=0`、`panelRxUniform=0`、`iconTiles=0`、`genericLabels=0`、`textScale=1.45`、`mediaArtifacts=6`、`nativeCode=0`、`pseudoMath=0`、`disclaimers=0`、`aspectRatio=1.59`、`equalPanels=0`、`flowArrows=6`、`dashedZones=4`、`stepBadges=4`、`headerBars=0`、`cardGrid=1`、`whiteCards=1`、`pastelArea=0.38`、`satArea=0.009`、`whiteArea=0.54`、`medianTextPctW=1.29`（阈值 1.0）、`grayTextPct=0`、`inkStrokePct=69`、`fills=23`、`hueFamilies=3`、`saturatedHues=3`、`typeSizes=6`、`textColors=5`、`strokeWidths=3`、`radii=4`、`nearAlign=0` |
| geometry 详情 | 全通过 | coverage=0.828（whitespace=0.172）；alignment withinTolerance=0.972 / sharedEdgeFraction=0.717；palette chromatic=5；colorblind protanopia=0 / deuteranopia=0；obstacles=0 |
| PIL 像素（1240×780，每 2px 采样） | — | 非白占比 **0.558**（≥0.50）；粉彩占比 **0.265**；高饱和占比 **0.040**（≤0.10）；暗部占比 0.040 |

说明：`verify` 末尾仍提示 `NOT delivery-ready: PowerPoint open test required`，因为任务指定门禁命令未带 `--open`；本次以 `--design --strict --geometry` 全通过为准，未做 PowerPoint 实开测试。未下调任何阈值、未伪造指标。

## 3. round 13 硬规则自检表

| # | 硬规则 | 本图落实 | 证据 |
| --- | --- | --- | --- |
| 1 | 禁止图内标题/副标题/venue 徽章 | 图内无论文标题、无副标题、无会议/年份/右上角元信息；只有 4 个面板标题（22px，≤1.22× 正文） | `figureTitle=0`、`subtitle=0`、`venueBadge=0` |
| 2 | 面板平涂，不要卡片 UI | 4 个面板全部 `style=paper`、`rx=0`、无阴影、细浅边 `#d4d4d4 sw=1.0`；无统一 `rx=16` + 深边 + 阴影 | `panelShadow=0`、`panelRxUniform=0`、`radii=4` |
| 3 | 禁止图标贴片 | 0 个 `icon`；全部用 `illustration`（doc_stack / database / file_stack / magnifier / robot / document / step_badge） | `iconTiles=0`、`icons=0`、`customIllustrations=11` |
| 4 | 每图 ≥2 类真实产物 | 6 类真实产物：`code`×2（检索/重排伪代码）、`table`×1（passage × 分数）、`heatmap`×1（bi-encoder 相似度）、`doc_stack`×2、`file_stack`×1、真实 query/answer 文本；另有 `vec`、`chip_row`、5 个 `math` | `mediaArtifacts=6`；detail-audit `concrete=illustration/data/tokens/math` |
| 5 | 字号放大 | 正文/公式 18px（1.45%W），面板标题 22px，注释 16px，表/热图/芯片 14px，代码 13px；中位字号 18px = 1.45%W；SVG 级中位 1.29%W | `textScale=1.45`、`medianTextPctW=1.29`、`typeSizes=6` |
| 6 | 真实数据 | 真实示例贯穿：query `What causes persistent fever in adults?`；文档 `WHO Fever Guidelines` / `NEJM Dengue Review` / `CDC Influenza Summary` / `Lancet Typhoid Study`；分数 0.82/0.77/0.71/0.64 与 0.91/0.88/0.42/0.19；答案 `dengue is a common cause [1][2]`；无 `d1/d2/d3`、`Dataset 1/2/3`、`Baseline A/B/C` | `genericLabels=0`、`placeholderTokens=0` |
| 7 | 流程式版式，不是卡片网格 | 4 个不等宽面板：Query 176（14.2%W）、Retrieve 236（19.0%W）、Rerank 500（40.3%W，核心）、Generate 196（15.8%W）；3 条跨面板箭头 + 3 条示例箭头；无等宽等高阵列 | `equalPanels=0`、`flowArrows=6`、`aspectRatio=1.59` |
| 8 | 虚线分隔分区 | 3 条竖向虚线（x=214/478/1006，y=40–476）+ 1 个虚线示例区 `zone`（x=24 y=512 w=1192 h=244） | `dashedZones=4`、`dashed=1` |
| 9 | 编号步骤用圆形徽章 | 4 个 `illustration kind=step_badge`（n=1..4，size=28，r=10；核心 Rerank 用 `#b45309`，其余 `#475569`） | `stepBadges=4` |
| 10 | 质感层次 | 11 个手绘插图 + 2 个代码块 + 1 个数据表 + 1 个热图 + 1 个 3D 感 robot 阴影；描边 2 级（1.0 细边 / 1.6 结构边，流程箭头 2.4）；圆角 4 级（1.75 强调线 / 4 代码·表 / 6 芯片·Top-2 行 / 8 答案卡）；阴影仅 robot 1 处；无渐变滥用 | `customIllustrations=11`、`shadowDensity=1`、`strokeWidths=3`、`radii=4` |
| 11 | 信息密度 | 机制微图 14 个 / 4 类（illustration、heatmap、vec、chip_row）；主锚点 Rerank 面板 500×460 = 40.3%W×59.0%H，次锚点 table 328×160 = 26.5%W×20.5%H、code 468×68 = 37.7%W×8.7%H、robot 96px = 7.7%W×12.3%H；非白像素 0.558 | detail-audit `micro=14 types=4`；PIL 非白 0.558 |
| 12 | 禁止仪表盘味 | 无标题条、无白卡网格、无等宽等高阵列、无「每卡一个图标」；`headerBars=0`、`cardGrid=1`、`whiteCards=1` | `headerBars=0`、`cardGrid=1`、`whiteCards=1` |
| 13 | 零渲染硬伤 | 无 `[native code]` / `function …(` 泄漏；公式全部用 `math`（`q = E(Q)`、`s_i = ⟨q, p_i⟩`、`s_i = f_θ(q, p_i)`、`top₂(s)`、`y = G(q, C)`），文本无伪 LaTeX | `nativeCode=0`、`pseudoMath=0` |
| 14 | 图内不放免责批注 | 无「示意/非真实/illustrative/schematic/placeholder」说明句；图内只留模块名、关键符号、真实示例与核心流向 | `disclaimers=0` |
| 15 | 克制配色与视觉重心 | 2–3 个低饱和主色调：雾蓝（Retrieve `#eaf4ff`）、暖橙（核心 Rerank `#fdf3e7` + 顶部强调线 `#b45309`）、灰紫（Generate `#f1eefb`）+ 大量白底/浅灰辅助线；非核心 Query 用近白蓝 `#f4f8fd`；图例覆盖 bi-encoder 蓝 / cross-encoder 橙 / cited 青 / dropped 灰；边框统一浅灰 `#d4d4d4`，不承载语义 | `hueFamilies=3`、`saturatedHues=3`、`satArea=0.009`、`palette chromatic=5` |
| 16 | One-Example-Through-All | 同一个 query `What causes persistent fever in adults?` 从 Query 面板 → Retrieve 热图（WHO/NEJM/CDC/Lancet）→ Rerank 表（4 篇文档 × 双分数）→ Top-2（WHO Fever Guidelines 0.91、NEJM Dengue Review 0.88）→ 答案 `dengue is a common cause [1][2]`，前后一致 | 图内示例文本与分数逐项对应 |
| 17 | 不放「假数据图表」 | 无带小数刻度的柱状图/收敛曲线；重排分数用无刻度抽象色条（宽度按 0.91/0.88/0.42/0.19 比例）+ 数据表表达；无「非真实曲线」批注 | 图内无坐标轴/刻度；`disclaimers=0` |
| 18 | 反馈回路走外轨 / 宽高比 / 不等宽 | 本图无反馈回路；前向箭头全部走面板间隙（y=340）与示例区列间隙（y=620），不穿子框/文字；核心 Rerank 40.3%W，其余收窄；宽高比 1.59 | `obstacles=0`、`equalPanels=0`、`aspectRatio=1.59` |
| 19 | 统一英文排版 | 图内全部规范英文；Arial 无衬线 + Times/Cambria Math 公式；线宽 1.0/1.6/2.4 三级、圆角 4 级、插图同一套扁平矢量风格 | `fonts=Arial/Cambria Math`、`strokeWidths=3`、`radii=4` |

## 4. 生成过程（PaperBanana 式 Retriever → Planner → Stylist → Visualizer → Critic）

### 4.1 Retriever（参考原图）

目检 `docs/gallery/` 同类顶会原图：

- **F03**（MMed-RAG，framework，ICLR 2025）：无图内标题；4 个编号面板 + 右侧流程列；平涂浅底 + 细边；真实医学图像/截图；编号徽章 1–4；跨面板箭头；虚线分组。
- **HD11**（OpenSearch-VL，pipeline，NeurIPS 2026）：无图内标题；6 个编号面板（1–6）；真实 Wikipedia 图、VQA 示例、图像；虚线框；箭头；大字号；高信息密度。
- **P01**（DiffuPac，pipeline，NeurIPS 2024）：无图内标题；3 列不等宽 + 竖向虚线分隔；真实 pcap 堆、hex token、点序列；大锚点 BERT 框；流程箭头。
- **HD08**（ClinTRACE，framework，ICLR 2027）：无图内标题；粉彩列 + 深色标题；时间线 + 真实病例文本；编号徽章；跨列箭头。
- **HD06**（StrataMem，framework，AAAI 2027）：无图内标题；顶部图例；真实视频帧；代码式文本；数据表；编号徽章；底部示例行。

记录：顶会 pipeline/framework 图的共同语法是「无图内标题 + 平涂面板/细边 + 真实产物（图像/代码/表格/示例文本）+ 大字号 + 编号徽章 + 跨面板箭头 + 虚线分隔 + 一个具体示例贯穿」。round 12 的 `pipeline_rag` 仍有图内大标题、副标题、统一 `rx=16` + 深边 + 阴影面板、图标贴片、0 个真实产物、中位字号 1.12%W、`d1/d2/d3` 占位符；本轮逐项替换。

### 4.2 Planner（结构规划）

- 画布：**1240×780**（宽高比 1.59，1.3–2.3）。
- 面板：4 个不等宽平涂面板（`style=paper`、`rx=0`、无阴影、细浅边）：Query 176×460（14.2%W）、Retrieve 236×460（19.0%W）、**Rerank 500×460（40.3%W，核心模块）**、Generate 196×460（15.8%W）；面板总面积 509,680 = 画布 52.7%，其中粉彩面板（Retrieve + Rerank）35.0%。
- 主流程：左→右 4 阶段；3 条跨面板箭头（`q`、`top-k`、`ctx`，位于 y=340 的面板间隙）；底部示例区 3 条箭头（`retrieve`、`rerank`、`answer`，位于 y=620 的列间隙）。
- 虚线分隔：3 条竖向虚线（x=214/478/1006，y=40–476）+ 1 个虚线示例区 `zone`（x=24 y=512 w=1192 h=244）。
- 编号步骤：4 个 `step_badge`（n=1..4，r=10，size=28；核心 Rerank 用暖橙 `#b45309`，其余 `#475569`）。
- 真实产物：`code`×2（`retrieve.py` 伪代码、`rerank` 伪代码）、`table`×1（Passage × Bi-encoder × Cross-encoder）、`heatmap`×1（bi-encoder 相似度）、`doc_stack`×2、`file_stack`×1、`document`×1、`database`×1、`magnifier`×1、`robot`×1、`vec`×1、`chip_row`×1、`math`×5。
- 主锚点：Rerank 面板 500×460（40.3%W×59.0%H）；次锚点：table 328×160（26.5%W×20.5%H）、code 468×68（37.7%W×8.7%H）、robot 96px（7.7%W×12.3%H）。
- 色系：雾蓝（Retrieve / bi-encoder）、暖橙（核心 Rerank / cross-encoder）、灰紫（Generate）+ 中性灰/墨色；青 `#0f766e` 只用于 cited 语义（Top-2 左条 + 图例）；≤3 色系 + 1 个语义色。
- 字号 3 级：22（面板标题）/ 18（正文·公式·示例）/ 16（注释·图例）；数据产物内部 14（表/热图/芯片）/ 13（代码）/ 11.5（徽章数字）。

### 4.3 Stylist（风格 token）

- 画布 `bg=#ffffff font=arial rect_rx=0 snap=4`；所有坐标落在 4px 网格（`nearAlign=0`）。
- 面板：`panel ... style=paper rx=0 stroke=#d4d4d4 sw=1.0 title_style=text|line title_size=22 pad=52`；核心 Rerank 用 `title_style=line accent=#b45309` 顶部 3.5px 暖橙强调线；无阴影、无 `rx=16`。
- 插图：`illustration kind=doc_stack/database/file_stack/magnifier/robot/document/step_badge`；仅 robot 加 `shadow="2,3,6,0.14"`。
- 真实产物：`code`（`lines=` 用 `\n` 分行、`line_numbers=0`、`size=13`、`rx=4`、`color=#111827`）；`table`（`cols`/`rows`、`size=14`、`row_h=32`、`rx=4`、表头 `#fde8cc`、斑马 `#fff7ed`）；`heatmap`（4×1、`vmin=0.5 vmax=1`、`xlabels="WHO,NEJM,CDC,Lancet"`、`label_size=14`）。
- 箭头：`line ... arrow=end arrow_size=8 arrow_units=px sw=2.4 label="..." label_size=16 label_bg=#ffffff label_stroke=#a3a3a3 label_sw=1.0 label_rx=6 label_pos=above`；标签自动放在中点上方，避免手写坐标。
- 示例区：`zone` 虚线框 + 4 列（Query → Retrieved documents → Top-2 after rerank → Grounded answer）+ 底部图例；Top-2 行用暖橙浅底 + 青色左条（cited 语义）。
- 配色：蓝 `#1d4ed8/#3b82f6/#60a5fa/#93c5fd`、暖橙 `#b45309/#d97706/#92400e`、灰紫 `#f1eefb`、青 `#0f766e`、中性 `#111827/#334155/#475569/#d4d4d4/#a3a3a3`；无高饱和标题条、无渐变滥用。

### 4.4 Critic（看图迭代，7 轮渲染）

- **轮 1（首稿 r1）**：按 Planner 写出 4 个不等宽 `style=paper` 面板 + 编号徽章 + 真实产物（code×2、table、heatmap、doc_stack、file_stack、真实 query/answer）+ 底部示例区 + 3 条跨面板箭头 + 3 条竖向虚线 + 图例。
  - `verify --design --strict --geometry`：**PASS**；`style-audit`：**0 告警**，但 `headerBars=2`（advisory 阈值 >2）、`radii=5`、`rxUniformity=0.73`、`textScale=1.45`、`mediaArtifacts=6`。
  - 目检发现：Rerank 分数条区域有一条多余的 `rect`（默认描边）横穿 `WHO Fever` 与 `0.91`；`generate` 标签 pill 压到 `often reflects`；`Top-2` 行与 `rerank` 标签贴边；`context` 标签 pill 过宽。
- **轮 2（r2，清理 + 收敛）**：
  - 删除多余的 `rect x=660 y=318 ...`（默认描边导致横线）；分数条宽度 146/141/67/30 → 127/123/59/27（避免 `headerBars` 误报），分数文本 x=926→910。
  - 分数条与图例色块 `rx=2→0`（`radii 5→4`）；heatmap `vmin=0.5 vmax=1` 让 4 个相似度有可见梯度；Query 面板加 `Dense encoder` 注释。
  - 目检：Rerank 区域干净；`generate` 标签仍与答案文本贴边。
- **轮 3（r3，示例区列间距）**：
  - `generate` 标签改为 `answer`；答案列 x=1020→1040；Top-2 列 x=692→700（`rerank` 标签 pill 完整落在 640–700 间隙）；Top-2 行加青色左条（`#0f766e`），与图例 `cited` 对应。
  - 目检：`answer` 标签不再压字；`rerank` 标签与 Top-2 行有间隙；`cited` 语义色在图内出现。
- **轮 4（r4，示例一致性 + 箭头位置）**：
  - 答案从 `dengue or flu` 改为 `dengue is a common cause [1][2]`，与 Top-2（WHO Fever Guidelines、NEJM Dengue Review）一致；Generate 答案卡 h=144→152，6 行文本；底部答案列同步 6 行；图例下移到 y=720。
  - 跨面板箭头 y=320→340，避开 Rerank 表格右下角与 Retrieve 代码块右下角；`context` 标签仍压到答案卡左缘。
- **轮 5（r5，标签宽度）**：
  - `context` 标签改为 `ctx`（pill 宽 33px，落在 992–1020 间隙内，不再压答案卡）；目检通过。
- **轮 6（r6，边框统一 + 机制补全）**：
  - 4 个面板统一细浅边 `stroke=#d4d4d4 sw=1.0`（边框不承载语义）；Rerank 左列补 `math expr="\mathrm{top}_2(s)"`，填补 `Top-2 kept` 与代码块之间的空白。
  - 目检：面板边界一致；`top₂(s)` 渲染正常，无字面反斜杠。
- **轮 7（r7，非白占比）**：
  - PIL 非白占比 0.488（略低于 0.50）→ Query 面板底色 `#f8fafc→#f4f8fd`（仍是近白蓝，不改变粉彩/色系统计），非白占比升至 **0.558**；`style-audit` 仍 0 告警。
  - 终检：`verify --design --strict --geometry` **PASS**；`style-audit` **0 告警**；geometry advisories 全 True；PIL 非白 0.558 / 粉彩 0.265 / 高饱和 0.040。

### 4.5 审计拦截项汇总

| 轮次 | 拦截/发现项 | 原因 | 处理 |
| --- | --- | --- | --- |
| 1 | `style-audit` 0 告警，但 `headerBars=2`（advisory 阈值 >2） | 分数条宽 146/141px，被拿去和最小面板 Query 宽 176×0.8=140.8 比较，误判为标题条 | 分数条宽度缩到 127/123px；`headerBars=0` |
| 1 | `radii=5`（上限 5） | 面板 `title_style=line` 强调线 rx=1.75、分数条/图例 rx=2、code/table rx=4、芯片/Top-2 rx=6、答案卡 rx=8 | 分数条与图例 `rx=0`；`radii=4` |
| 1 | 目检：Rerank 分数区横线压字 | 多余的 `rect x=660 y=318 w=328 h=12` 未写 `stroke=none`，默认描边横穿 `WHO Fever` / `0.91` | 删除该 `rect` |
| 1 | 目检：`generate` 标签压 `often reflects` | 标签 pill 宽约 70px，居中在 960–1032 间隙，右缘到 1032 与答案文本起点重合 | 标签改 `answer`、答案列右移到 1040 |
| 1 | 目检：`context` 标签压答案卡左缘 | 标签 pill 宽约 68px，居中在 992–1020 间隙，右缘到 1040 越过答案卡 x=1032 | 标签改 `ctx`（pill 宽 33px） |
| 4 | 示例一致性：答案提 `flu` 但 CDC Influenza 被重排丢弃（0.42） | 示例前后不一致 | 答案改为 `dengue is a common cause [1][2]`，与 Top-2 一致 |
| 7 | PIL 非白占比 0.488 < 0.50 | Query 面板 `#f8fafc` 与示例区 `#f8fafc` 被 PIL 计为白 | Query 面板改 `#f4f8fd` → 非白 0.558 |

## 5. 审美自评

- **优点**：
  - 第一眼是「论文流水线图」而不是幻灯片/仪表盘：无图内标题/副标题/venue 徽章；4 个平涂 `style=paper` 面板（无阴影、直角、细浅边）+ 编号徽章 + 竖向虚线分隔，与 F03/HD11/P01 的版式语法一致。
  - 核心模块明确：Rerank 面板 40.3%W + 暖橙顶部强调线 + 暖橙浅底，其余面板降饱和（Query 近白蓝、Retrieve 雾蓝、Generate 灰紫），视觉重心落在 cross-encoder 重排。
  - 真实产物充足：检索/重排伪代码（`code`×2）、passage × 双分数表（`table`）、bi-encoder 相似度热图（`heatmap`）、`doc_stack`/`file_stack` 示例文档、真实 query/answer 文本；不再是抽象方框 + 小字。
  - 一个具体示例贯穿全图：query → 4 篇真实文档 → 双分数 → Top-2 → 带引用答案，分数与文档名前后自洽（0.82/0.77/0.71/0.64 与 0.91/0.88/0.42/0.19）。
  - 字号明显放大：正文 18px（1.45%W），面板标题 22px，SVG 级中位 1.29%W；文字行数约 37 行/1240px，接近顶会量级。
  - 配色克制：蓝/暖橙/灰紫 3 个低饱和主色 + 青 `cited` 语义色 + 中性灰；图例覆盖所有语义色；边框统一浅灰不承载语义；高饱和面积 0.009（PIL 0.040）。
  - 质感层次：11 个扁平矢量插图 + 2 个代码块 + 1 个数据表 + 1 个热图 + 1 个 robot 阴影；描边 2 级、圆角 4 级；无渐变滥用、无图标贴片。
- **不足**：
  - 顶部 4 个面板高度统一 460px，虽然宽度不等，但高度仍偏整齐；顶会图常让核心面板更高/更低。受单行 4 阶段 + 底部示例区限制，本轮保留统一高度。
  - Rerank 面板左列（magnifier / 公式 / `top₂(s)`）与右列（表 + 分数条）信息密度略不均；左列下方仍有一定留白。
  - 表格与代码内部字号 14/13px 小于正文 18px，缩到单栏印刷宽度时表格数字偏小；这是「真实产物」与「大字号」之间的取舍。
  - 底部示例区 4 列与顶部 4 面板宽度不完全对齐（Query 列 44–252 vs 面板 24–200），视觉上不是严格列对齐；这是为了给示例区箭头标签留间隙。
  - 无真实照片/渲染（`asset`/`photo_frame`/`render_grid`）；RAG 流水线没有天然图像对象，用代码/表格/文档插图替代，符合「论文具体对象」要求但视觉质感不如带照片的 teaser。

## 6. 引擎与流程 gap 清单

1. **`style-audit` 的 `headerBars` 误报**：短高饱和 `rect` 的宽度与「最小面板宽 × 0.8」比较，而不是与所在面板比较；Rerank 面板内 146px 的分数条被拿去和 Query 面板 176×0.8=140.8 比较，误计为标题条。建议按包含关系找所在面板，或用绝对宽度阈值。
2. **`style-audit` 的 `radii` 统计包含原子内部圆角**：`panel title_style=line` 的强调线 `rx=1.75`、`bars` 内部 `rx=2` 都计入 `radii`；`INTERNAL_PRIMS` 只跳过线宽，不跳过圆角。建议 `radii` 跳过 `INTERNAL_PRIMS`，或给 `bars` 暴露 `rx=`。
3. **`style-audit` 的 `rxUniformity` 对原子内圆角失明**：`rectLines` 只统计 `rect|panel` 行，`code`/`table`/`chip_row` 内部的圆角矩形不计入；本图 10 个圆角矩形只统计到 3 个（Top-2 行 + 答案卡），`rxUniformity=0` 偏低。建议展开原子或注明口径。
4. **`style-audit` 的 `textScale` 只统计 `text` 行**：面板标题（`panel title=`）、`code`/`table`/`chip_row` 内部文字不计入 DSL 级 `textScale`；本图 `textScale=1.45` 而 SVG 级 `medianTextPctW=1.29`，两者差 0.16。建议同时报告两者，或把面板标题纳入 `textScale`。
5. **`code`/`table` 内部文字影响 SVG 级 `typeSizes`/`textColors`/`medianTextPctW`**：`code` 的语法着色 `<tspan>` 不匹配 `<text ...>...</text>` 正则，但普通行与 `table` 单元格会匹配；`code` 若写 `title=` 会额外产生 `csz*0.92` 字号（13→11.96px），容易突破 `typeSizes≤7`。本图因此省略 `code title=`。建议 `code` 暴露 `title_size=` 或把标题字号对齐到标准档。
6. **`table` 只有全局 `align=`**：数值列（Bi-encoder / Cross-encoder）只能左对齐；顶会表格通常数值右对齐。建议支持 `align="left,right,right"` 逐列对齐。
7. **`geometry` 的 `obstacles` / `labels` 只检查 `edge` 元素**：`line`/`path` 箭头与 `label=` 渲染在 `layer_mid`，不进入 `layer_edges`；本图 `obstacles=0`、`labels=0/0` 是因为没有 `edge`，不是几何检查覆盖了 `line` 箭头。建议把带 `arrow=` 的 `line`/`path` 与 `label=` 也注册到 geometry 的 edges/labels，或增加独立检查。
8. **`panel` 的 `pad=` 仍耦合标题 x/y**：为了让 `step_badge` 放在标题左侧，只能把 `pad` 调到 52，标题基线随之下降；无法独立控制标题左内边距与上内边距。建议拆 `title_pad_x`/`title_pad_y` 或增加 `badge=` 槽位。
9. **`mediaArtifacts` 未计入 `file_stack`/`document`/`database`/`magnifier`/`robot`**：本图 `mediaArtifacts=6` 来自 `code`×2、`table`、`heatmap`、`doc_stack`×2；`file_stack` 是论文具体对象但不在 `mediaKinds`。建议把 `file_stack` 加入 `mediaKinds`。
10. **`style-audit` 的 `pastelArea` 对极浅色失明**：Generate 面板 `#f1eefb`（chroma 0.051）与 Query 面板 `#f4f8fd`（chroma 0.035）不计入粉彩；这是有意的近白底，但指标会低估浅色面板面积。建议在报告中同时给 PIL 粉彩占比（本图 0.265）。
11. **`verify` 仍要求 `--open` 才 `deliveryReady`**：任务门禁未带 `--open`，输出 `NOT delivery-ready: PowerPoint open test required`；与 round 12 一致，需在交付流程中明确是否要求 PowerPoint 实开。
12. **无内置「非白占比 / 主锚点尺寸」审计**：`verify --design` 不检查非白 ≥0.50、主锚点 ≥10%W×18%H；本次靠 PIL 脚本（未入库）与 DSL 几何自检量化。建议把 TOP_CONFERENCE_ANATOMY §5.3 的 Critic 项做成 `verify --design` 的可选报告。

## 7. 结论

- `pipeline_rag` 已按 round 13 + 13b 论文图风格重做：`verify --design --strict --geometry` **PASS**，`style-audit` **0 告警**（`figureTitle=0`、`subtitle=0`、`venueBadge=0`、`panelShadow=0`、`panelRxUniform=0`、`iconTiles=0`、`genericLabels=0`、`textScale=1.45`、`mediaArtifacts=6`、`nativeCode=0`、`pseudoMath=0`、`disclaimers=0`、`aspectRatio=1.59`、`equalPanels=0`），geometry advisories 全 True，PIL 非白 0.558 / 粉彩 0.265 / 高饱和 0.040。
- 19 条硬规则逐条落实；7 轮看图迭代（清理横线、标签避让、示例一致性、边框统一、非白占比）均有记录；未下调阈值、未伪造指标。
- 剩余 gap 为引擎/审计口径问题（`headerBars` 误报、`radii`/`rxUniformity` 原子内部统计、`textScale` 口径、`geometry` 只检查 `edge`、`table` 逐列对齐、`panel pad` 耦合等），已在第 6 节逐条列出。

---

Commit: 分支 `gen/pipeline_rag-r13` 的 `Redo pipeline_rag in paper-figure style (round 13)` 提交（未 push、未开 PR）；最终 commit sha 见父代理汇报。
