# 生成图 vs 顶会图：风格 / 质感 / 内容差距的根因分析（round 12）

> 样本：`docs/gallery/*.webp` 45 张顶会原图（NeurIPS / ICML / ICLR / ACL / AAAI / CVPR，覆盖 architecture / framework / pipeline / conceptual / teaser / taxonomy）；`docs/validation/generation/*.sema` 11 张「按描述生成」图（用 `compile.mjs` 渲染 PNG 后目检）。
> 方法：目检为主（45 张原图全部看过，11 张生成图全部看过），PIL/numpy 像素统计 + SVG/sema 结构统计为辅。逐图数据见 `docs/validation/generation/gap_report.md`。
> 结论：**生成图不是「不够精致」，而是「画错了东西」**——它们把论文机制图画成了 SaaS 仪表盘：粉彩面板 + 高饱和标题条 + 内部白卡 + 等宽网格 + 通用图标；而顶会图是「流程 + 具体数据流 + 论文定制插图/照片/3D + 克制的 1–2 个色系」。11 张生成图全部通过 `detail-audit` 与 `style-audit`（0 告警），说明现有审计对「仪表盘味」完全失明。

---

## 0. 摘要：5 条根因（按影响排序）

| # | 根因 | 一句话证据 | 影响 |
| --- | --- | --- | --- |
| 1 | **版式：卡片网格替代流程式布局** | 生成图 11/11 有白卡（均值 11.5 张）、10/11 有标题条、9/11 跨面板箭头为 0；原图仅 1/45 是白卡网格，38/45 有跨面板流程箭头。 | 最高：直接决定「仪表盘 vs 论文图」的第一眼观感。 |
| 2 | **配色：高饱和标题条 + 色相/饱和度偏高** | 生成图 32 条标题条中 9 条 S≥0.6、11 条 S≥0.5（`#b45309` 0.95、`#1d4ed8` 0.87、`#6d28d9` 0.82、`#0f766e` 0.87、`#fbbf24` 0.86）；色相家族 2.9 vs 2.1；彩色像素平均饱和度 0.465 vs 0.396；粉彩面积 0.289 vs 0.180。 | 高：标题条把「粉彩底 + 深色字」的论文感变成「彩色横幅 + 白卡」的 Web 感。 |
| 3 | **内容：只画抽象模块名与通用图标，不画论文具体数据流与示例** | 生成图 0/11 使用 `asset`；插图只用 11 种通用 kind（brain/network/robot/search_tree/chart…），图标 23 种通用 kind；原图 26/45 含照片/渲染/截图，P01 有 pcap 文件堆、真实 hex token、BERT 内部层、包序列点阵。 | 高：没有「这篇论文独有」的视觉语言，换一篇论文也能用。 |
| 4 | **质感：扁平矢量 + 统一描边/圆角/阴影，缺照片、手绘、3D 渲染、纹理** | 生成图 0 照片/0 栅格；11/11 以圆角矩形为主（rx 5–8 种），9–21 处阴影、2–7 处渐变；插图是 duotone 扁平图标。原图有手绘卡通（F01/P01/HD06/HD11/HD28/HD30）、3D 渲染（HD10/HD14/HD25）、照片（26/45）、纹理（HD09 波形/HD12 噪声/HD16 热图）。 | 中高：缺少「作者专门画的」质感与记忆点。 |
| 5 | **流程：Planner 不先选版式模板与参考原图；Stylist 规则被卡片模板带偏；Critic 没有仪表盘味检查** | 11/11 `detail-audit` PASS + `style-audit` 0 告警，但目检全部仪表盘味；`style-audit` 无标题条/白卡网格/跨面板箭头/asset/插图检查；`figure-audit` 把 `panel`/`icon`/`math`/`illustration` 算作微图；`mechanism.mjs` 的 `links` 可选；`STYLE_GUIDE` §0/§3/§5 与 `TOP_CONFERENCE_ANATOMY` §3.2 明文要求「标题条 + 内部白卡」。 | 最高（元根因）：规则、模板、审计三者共同把生成推向仪表盘。 |

---

## 1. 量化对比（原图 n=45 vs 生成图 n=11）

### 1.1 像素级（PIL/numpy，640px 归一化；原图为 webp 缩略图，生成图为 1160px 渲染 PNG）

| 指标 | 原图（均值 / 中位） | 生成图（均值 / 中位） | 解读 |
| --- | --- | --- | --- |
| 平均饱和度 `mean_sat` | 0.123 / 0.100 | 0.118 / 0.122 | 接近；但生成图饱和集中在标题条/图标，原图集中在数据/插图。 |
| 彩色像素平均饱和度 `sat_colored` | 0.396 / 0.383 | **0.465 / 0.426** | 生成图彩色更「艳」+17%。 |
| 粉彩面积占比 `pastel_frac` | 0.180 / 0.136 | **0.289 / 0.321** | 生成图粉彩面积 +61%：每个面板都铺满粉彩底。 |
| 高饱和面积占比 `highsat_frac` | 0.058 / 0.025 | 0.056 / 0.049 | 总量接近，但生成图高饱和在标题条/图标，原图在数据点/插图/照片。 |
| 色相家族数 `hue_families` | **2.09 / 2.0** | **2.91 / 3.0** | 原图 60% 只有 1–2 个色系；生成图普遍 3–4 个。 |
| Colorfulness（Hasler） | 38.6 / 33.8 | **43.9 / 43.4** | 生成图整体更花。 |
| 白色面积占比 `white_frac` | 0.536 / 0.584 | 0.430 / 0.405 | 原图留白更多；生成图被粉彩面板/白卡填满。 |
| 边缘密度 `edge` | 0.046 / 0.045 | 0.041 / 0.039 | 接近；生成图线条更规整、更少手绘细节。 |

### 1.2 结构级（SVG/sema 解析 + 目检；原图结构计数为目检，误差 ±1）

| 指标 | 原图（n=45） | 生成图（n=11） | 差距 |
| --- | --- | --- | --- |
| 有彩色标题条（面板顶部色条 + 标题字） | 9/45（20%）：P01、A01、F03、T03、HD04、HD06、HD18、HD27、HD29 | **10/11（91%）**，共 32 条（均值 2.9） | 生成图把少数派做法变成默认模板。 |
| 白卡（白色圆角卡片，面积 >0.2% 画布） | 约 3/45（7%）有 ≥3 张（HD29/HD06/HD08）；均值 <0.5 | **11/11（100%）**，均值 11.5 张（4–21） | 生成图 100% 白卡化。 |
| 白卡 + 标题条网格（≥3 同尺寸卡片/面板成行） | 1/45（HD29 的 2×4 网格） | **7/11（64%）**：diffupac、ablation、conceptual、rag、agent_loop、radial、training | 仪表盘味的核心组合。 |
| 跨面板流程箭头（连接两个面板/阶段的箭头） | 约 38/45 有 ≥2 条；均值 ~3.5 | **2/11 有**（pipeline_rag 3 条、training_pipeline_3d 1 条）；9/11 为 0；均值 0.36 | 生成图是「并排卡片」，不是「流程」。 |
| 虚线分隔/分组框 | 约 30/45（67%） | **2/11**（diffupac 1、radial 2）；9/11 为 0 | 缺少阶段边界与分组语法。 |
| 照片/渲染/截图（栅格图） | **26/45（58%）** | **0/11（0%）**，`asset` 原子 0 次 | 最大内容/质感缺口。 |
| 手绘/定制插图（非通用图标） | 约 15/45（F01 机器人、P01 pcap 堆、HD06 烧瓶/书、HD11 图标、HD27 分子、HD28 树、HD30 机器人、HD19 机械臂…） | 11/11 有 `illustration`（均值 2.45），但只用 11 种通用 kind | 有插图，但没有「论文定制」插图。 |
| 3D 块/等距元素 | 约 10/45（HD05/HD10/HD12/HD14/HD16/HD25/HD27…） | 13 处（`box3d` 6 + `slab` 7），均值 1.18 | 数量接近，但生成图 3D 块多为装饰性小方块。 |
| 编号步骤徽章 | 约 7/45（HD06、HD11、HD20、HD27、HD28、P03…） | 9 处（3/11 图有） | 接近；但生成图常用 ①② 文本而非圆形徽章。 |
| 通用图标 `icon` | 原图功能图标多与论文对象绑定（分子、波形、点云、图表） | 59 个（均值 5.36），23 种通用 kind（target/graph/cross/sync/brain/gear…） | 图标「通用化」。 |
| 机制微图（heatmap/curve/bars/tokens/vec/slab/box3d/graph/layers） | 每图 2–6 类 | `detail-audit` 报 4–10 类、micro 9–36，全部 PASS | 审计数字好看，但微图常是装饰性小图。 |
| `style-audit` 告警 | — | **0 告警（11/11）** | 审计对仪表盘味失明。 |

### 1.3 三组重点对照（目检）

| 对照 | 原图 | 生成图 | 关键差距 |
| --- | --- | --- | --- |
| `paper_diffupac` vs **P01** | 3 列不等宽（17% / 48% / 35%）一条主线；顶部 3 条浅蓝标题条；列间虚线竖分隔；中间巨大浅蓝 BERT 框（token 椭圆、Token/Position/Segment embedding 行、隐状态、两个黄色头）；右列纵向点序列链 `z_0 → z_{t-1} → z_t → z_T` + 前向/反向箭头；左列 pcap 文件堆 + 包头部小表 + 真实 hex `5056C05A…`。 | 2 行 6 区（上 3 面板 + 下 3 面板）；5 个粉彩面板 + 1 白卡；6 条渐变标题条（含 `#fbbf24` S=0.86）；16 张白卡；0 条跨面板箭头；token 用抽象 `n1..n4 / m1..m4`；BERT 被压成 embedding 行 + slab + 两个头卡片；下排 40% 面积给热图/字典/柱状图。 | 网格化、标题条化、抽象化；丢了 BERT 大框与点序列这两个「DiffuPac 独有」的视觉锚点。报告自述「6 区网格比原图的三列更仪表盘」。 |
| `paper_wkm` vs **F01** | 2 个粉彩面板（黄/蓝），无标题条；顶部机器人跨面板；两棵大搜索树（红/绿路径）；世界知识模型插图（书本/网络）；轨迹图标；柱状图；图例；无白卡。 | 2 个粉彩面板 + 2 条高饱和标题条（`#b45309` S=0.95、`#1d4ed8` S=0.87，白字）；14 张白卡（Task/Trajectory/Action probs/Task knowledge/State knowledge…）；机器人 + 搜索树 + 柱状图；0 条跨面板箭头；2 条箭头只是图例。 | 标题条 + 白卡把 teaser 变成「两张仪表盘」；缺世界知识模型插图、轨迹图标、书本/网络；搜索树被卡片挤压。 |
| `radial_taxonomy` vs **T02** | 单幅径向时间线：蓝色渐变同心环 + 约 100 个带标签节点 + 年份刻度 + 类别弧 + 图例；无卡片。 | 4 个卡片（Taxonomy 大卡 + Survey at a glance + Positioning map + Papers per family）；3 条高饱和标题条（`#6d28d9` 0.82、`#0f766e` 0.87、`#b45309` 0.95）；21 张白卡；6 家族 14 叶子（T02 约 100 节点）；0 条跨卡片箭头。 | 信息密度差 5–7 倍；径向图被装进卡片；标题条抢走焦点。 |

---

## 2. 逐条根因：现象 → 证据 → 修复方案

### 根因 1：版式——卡片网格替代流程式布局（影响最大）

**现象**
- 生成图默认「粉彩面板 + 顶部彩色标题条 + 内部白卡 + 等宽网格」；阶段之间并排摆放，没有箭头连接；面板内是「图标 + 标签 + 小卡片」的重复单元。
- 原图默认「流程式布局」：不等宽列（P01 17/48/35、HD01 左右不等、HD11 四阶段不等宽）、跨面板箭头、虚线分隔、纵向链（P01 的 z 链、HD28 的 ①②③④、HD27 的 ①–⑦）、大锚点压住画面（P01 的 BERT 框、F01 的搜索树、T02 的径向环）。

**证据**
- 跨面板箭头：生成图 9/11 为 0，均值 0.36；原图 38/45 有 ≥2 条，均值 ~3.5。`paper_diffupac` 6 条箭头全在面板内；`paper_wkm` 2 条箭头只是图例；`radial_taxonomy` 20 条箭头全是卡片内 hub→leaf。
- 白卡：生成图 11/11，均值 11.5 张；原图约 3/45 有 ≥3 张。
- 标题条：生成图 10/11，均值 2.9 条；原图 9/45。
- 等宽网格：`pipeline_rag` 4 个 226×512 等宽面板；`conceptual_compare` 3 个 304×512；`agent_loop` 4+4 个 120×144 白卡；`paper_diffupac` 2 行 6 区；`ablation_bars` 3 卡；`radial_taxonomy` 4 卡；`training_pipeline_3d` 4 卡；`taxonomy_tree` 2 卡。
- 规则来源：`docs/STYLE_GUIDE.md` §0 第 3 条「内部白卡 `#ffffff`（`rx=10–12`）」、§3「面板标题条用同色系深一档（可 `fill=c0->c1` 渐变）」、§5「粉彩面板 + 白卡」；`docs/TOP_CONFERENCE_ANATOMY.md` §3.2「顶部彩色标题条 + 内部白卡」、§3.6「每图 4–10 个子面板/卡片」；`src/core/mechanism.mjs` 面板等高等宽、`links` 可选（不写就不画跨面板箭头）。

**修复方案**
- **风格规则**：用 §4 的硬规则替换 `STYLE_GUIDE.md` §0；删除「内部白卡」默认项与「标题条」默认项；白卡只用于真实数据/示例（表格、代码、文档、图表），每图 ≤2 个。
- **引擎原子**：
  - `panel` 增加 `header=plain|bar`，默认 `plain`（深色标题文字 + 2–3px 同色系强调下划线，不画色条）；`bar` 仅保留给兼容旧图。
  - 新增 `flow_arrow`（跨面板正交箭头，自动避障，主流程 2.2–2.6px / 反馈 1.6–2.0px 曲线）与 `dashed_zone`（虚线分组框/分隔线）宏。
  - `mechanism.mjs`：`panels.length ≥ 2` 且未写 `links` 时按面板顺序自动生成跨面板箭头（或直接报错要求显式 links）；面板宽度按 `flex` 不等宽；新增 `layout` 模板（flow / teaser / taxonomy / architecture / conceptual / pipeline），每个模板带 anchor slot 与 example slot。
- **流程步骤**：Planner 第 0 步先选「图型模板 + 同图型参考原图」（pipeline→P01/HD11/HD12，framework/teaser→F01/HD06/HD08，taxonomy→T02/HD26/HD27/HD28，architecture→A02/HD01/HD03），输出「版式契约」：列数/列宽比、跨面板箭头清单、虚线分区、锚点槽位、示例槽位、2–3 个粉彩色 + 1 个强调色。
- **审计检查**（`style-audit` 新增，`verify --design --strict` 下 blocking）：
  - `headerBars`：标题条数 >0 告警（`headerBars=N: 面板标题改用深色文字 + 强调下划线，禁止彩色标题条`）。
  - `whiteCards`：白卡 >2 告警；`cardGrid`：≥4 个同尺寸白卡/面板成行告警。
  - `crossArrows`：`panels ≥ 2 && crossArrows == 0` 告警（`crossArrows=0: 多面板必须有跨面板流程箭头`）。
  - `dashedZones`：多阶段图 `dashed == 0` 告警。
  - `stepBadges`：pipeline/framework/architecture 图 `badges < 2` 告警。

---

### 根因 2：配色——高饱和标题条 + 色相/饱和度偏高

**现象**
- 生成图每个面板顶部一条渐变/纯色标题条，颜色从粉彩一路饱和到 `#b45309`、`#1d4ed8`、`#6d28d9`、`#0f766e`、`#fbbf24`；白字或深字压在色条上，形成「彩色横幅 + 白卡」的 Web 仪表盘配色。
- 原图是「低饱和粉彩底 + 深色标题文字 + 少量高饱和焦点（数据点、插图、照片、警示）」，多数图只有 1–2 个色系。

**证据**
- 32 条生成图标题条中 9 条 S≥0.6、11 条 S≥0.5：`paper_wkm` `#b45309`(0.95)/`#1d4ed8`(0.87)；`radial_taxonomy` `#6d28d9`(0.82)/`#0f766e`(0.87)/`#b45309`(0.95)；`paper_diffupac` `#fde0a0->#fbbf24`(0.86)；`training_pipeline_3d` `#fde68a->#fcd34d`(0.69)/`#ccfbf1->#5eead4`(0.60)；`conceptual_compare` `#ffedd5->#fdba74`(0.54)；`pipeline_rag` `#ffedd5->#fdba74`(0.54)。
- 色相家族：生成图 2.9 vs 原图 2.1；原图 60% 只有 1–2 个色系（P01=1、F01=1、A02=1、A03=1、C01=1、F03=1、HD03=1、HD05=2、HD06=1、HD12=1、HD26=1、HD27=1、HD29=1…）。
- 彩色像素平均饱和度：0.465 vs 0.396；粉彩面积：0.289 vs 0.180；colorfulness：43.9 vs 38.6。
- 规则来源：`STYLE_GUIDE.md` §3「面板标题条用同色系深一档（可渐变）」；`TOP_CONFERENCE_ANATOMY.md` §3.2「顶部彩色标题条（同色系深一档，可渐变，白字或深字）」；`STYLE_GUIDE.md` §0「粉彩面板 + 高饱和焦点」被实现成「每个面板一条高饱和标题条」。

**修复方案**
- **风格规则**：每图 ≤3 个色系 + 1 个警示色；标题条禁止；面板底粉彩 S 0.08–0.25、V≥0.90；高饱和色只给数据标记与焦点（≤8% 面积），不得用于大色块/标题条；平均饱和度 0.10–0.22，彩色像素平均饱和度 ≤0.42，粉彩面积 0.15–0.35；标题文字 `#111827`，强调下划线 2–3px 同色系深一档。
- **引擎原子**：`panel` 的 tone 表只保留粉彩 fill + 深色 `deep` 文字色；`header` 原子默认 `style=plain`；编译期 `palette` lint 对高饱和大面积填充告警；`style-audit` 新增 `headerBarSat`（任一标题条 S>0.45 告警）、`hueFamilies`（>3 告警）、`pastelArea`（>0.38 告警）、`satColored`（>0.42 告警）、`highsatArea`（>0.10 告警）。
- **流程步骤**：Stylist 从参考原图取 2–3 个粉彩色 + 1 个强调色，禁止每面板一色；Planner 的版式契约里写死色板。
- **审计检查**：`style-audit` 的 `palette` 检查扩展上述阈值；`geometry` 的 palette/colorblind 检查保留。

---

### 根因 3：内容——抽象模块名 + 通用图标，缺论文具体数据流与示例

**现象**
- 生成图把论文机制压缩成「模块名 + 通用图标 + 抽象 token 芯片 + 小热图/小柱状图」；没有论文里的真实对象：pcap 文件堆、真实 hex 字节、包序列点阵、BERT 内部层、狗的照片、图表截图、分子结构、点云、波形、代码片段。
- 原图每张都有「这篇论文独有」的视觉语言：P01 的 BERT 大框 + 点序列、F01 的机器人 + 两棵搜索树 + 世界知识模型、A02 的狗照片 + 注意力矩阵、HD15 的图表截图 + 表格、HD27 的分子渲染 + 代码 + 曲线、HD21/HD22/HD23/HD25 的照片/渲染。

**证据**
- `asset` 原子：生成图 0/11；原图 26/45 含照片/渲染/截图（58%）。
- 生成图插图只用 11 种通用 kind：`network` 5、`brain` 4、`robot` 3、`search_tree` 3、`chart` 3、`database` 2、`magnifier` 2、`book` 2、`flask` 1、`gear` 1、`document` 1；图标 23 种通用 kind：`target` 8、`graph` 6、`cross` 5、`sync` 4、`brain` 4、`gear` 3、`chart` 3、`shield` 3、`tick` 3…
- `paper_diffupac`：token 用 `n1..n4 / m1..m4` 抽象占位，原图用真实 hex `5056/C05A/7508`；没有 pcap 文件堆、包头部小表、BERT 内部 embedding/隐状态行、包序列点阵；报告自述「token 用抽象的 n1..n4 / m1..m4（原图用真实 hex token）」。
- `paper_wkm`：有机器人 + 搜索树 + 柱状图，但缺世界知识模型插图、轨迹图标、书本/网络；14 张白卡替代了 F01 的「大插图 + 搜索树」。
- `radial_taxonomy`：6 家族 14 叶子；T02 约 100 个节点 + 年份刻度 + 类别弧。
- `pipeline_rag`：通用文档/机器人/图表图标；HD11 有照片、Wikipedia 图、编号徽章、真实界面。
- 规则/审计来源：`mechanism-spec.md` 的微图块是通用类型（tokens/tensor/heatmap/bars/curve/graph/chain/merge/layers/vec/db/formula），没有「论文具体示例」槽位；`figure-audit.mjs` 的 `RICH_DSL` 把 `panel`、`icon`、`math`、`illustration` 都算作微图，6 个面板 + 图标即可过 `micro≥6`；`paper_brief.mjs` 抽了 sections/equations/captions/results，但 Planner 没有「artifact inventory」步骤。

**修复方案**
- **流程步骤**：Planner 增加「artifact inventory」：从论文文字抽取真实 token/字符串（hex、`[CLS]/[SEP]/[MASK]`、字段名、文件名、数据集样本）、公式、数值、阶段名；每个面板至少 1 个具体 artifact；示例输入/输出必须是论文里的对象，不是通用图标。
- **引擎原子**：
  - `asset` 使用规范 + 占位渲染（照片/渲染/截图/图表截图；`clip=round shadow=1`）；无外部图片时用 `illustration` 的论文定制 kind 或 `heatmap`/`wave`/`point_cloud` 大图替代。
  - `illustration` 新增多色手绘 kind：`pcap_stack`、`bert_layers`、`packet_dots`、`search_tree`（已有，增强）、`robot_agent`、`book_stack`、`network_graph`、`molecule`、`waveform`、`point_cloud`、`chart_screenshot`、`code_window`、`doc_stack`。
  - 新增 `layers`（BERT/Transformer 层堆叠）、`dot_row`（包序列/状态序列圆点行）、`code`、`table`、`doc` 原子；`tokens` 支持真实字符串与特殊 token 样式。
- **风格规则**：每图 ≥1 个示例输入/输出（照片/文档/渲染/插图/图表截图）；标签用论文原术语（MUM/SSP、`z_t`、`L_VLB`、WordPiece、pcap、session），禁止 `n1..n4` 占位符；公式用 `math`。
- **审计检查**：
  - `figure-audit.mjs`：`RICH_DSL` 移除 `panel`、`icon`、`math`（或单独计为 `containers`/`labels`）；新增 `concrete` 检查：`asset + illustration + tokens(真实值) + math + heatmap/curve/bars` 至少覆盖 2 类，且 `asset + illustration ≥ 1`。
  - `style-audit` 新增 `genericIcons`（icon 数 / (icon + illustration + asset) > 0.7 告警）、`placeholderTokens`（`n1..n4`/`m1..m4`/`t1..t5` 等占位符告警）。
  - `detail-audit` 要求 `micro ≥ 6` 且其中至少 3 个是「数据型微图」（heatmap/curve/bars/tokens/vec/slab/box3d/graph/layers），不能靠 panel/icon 凑数。

---

### 根因 4：质感——扁平矢量 + 统一描边/圆角/阴影，缺照片、手绘、3D、纹理

**现象**
- 生成图全部是扁平矢量：圆角矩形 + 均匀描边 + 统一软阴影 + 2–7 处同色系渐变；插图是 duotone 扁平图标；没有照片、没有手绘不规则形状、没有 3D 渲染、没有纹理（噪声/波形/点云）。
- 原图质感层次丰富：手绘卡通（F01 机器人、P01 pcap 堆、HD06 烧瓶/书、HD11 图标、HD27 分子、HD28 树、HD30 机器人）、3D 渲染（HD10/HD14 点云、HD25 世界）、照片（26/45）、纹理（HD09 波形、HD12 噪声、HD16 热图）、粗细对比明显的描边（2–3 级）。

**证据**
- 生成图：`asset` 0；`images` 0；11/11 以圆角矩形为主（SVG `rounded_rects` 24–138，rx 种类 5–8）；阴影 9–21 处/图；渐变 2–7 处/图；`illustration` 27 个全是扁平 duotone；`box3d` 6 + `slab` 7（均值 1.18），多为装饰性小方块。
- 原图：照片/渲染/截图 26/45；手绘/定制插图约 15/45；3D 约 10/45；纹理 3/45；描边 2–3 级（细线 1.0 / 结构 1.6–2.0 / 流程 2.2–2.6）。
- 规则来源：`STYLE_GUIDE.md` §4「圆角 3 级 / 线宽 3 级 / 阴影统一 / 渐变 2–4 处」被实现成「每个卡片都圆角 + 阴影 + 渐变」；`illustration` 原子本身是扁平 duotone；没有 `texture`/`photo` 原子；`asset` 在生成流程里从未被使用。

**修复方案**
- **引擎原子**：
  - `illustration` 增加 `style=handdrawn|flat|3d` 与多色填充/明暗/轮廓；新增论文定制 kind（见根因 3）。
  - `asset` 支持 `clip=round shadow=1`、占位渲染；新增 `texture`（noise/waveform/point_cloud/heatmap 纹理）与 `sketch`（手绘抖动描边）原子。
  - `box3d`/`slab` 自动顶面/侧面双色 + 软阴影；`shadow` 只允许挂在锚点元素上（编译期 lint：阴影数 > 8 告警）。
- **风格规则**：每图 ≥1 个手绘插图或 3D 块或照片/渲染；描边 2–3 级且有对比（1.0 细线 / 1.6–1.8 结构 / 2.2–2.6 流程）；圆角 2–3 级（面板 14–18 / 小元素 6–8），不要所有 rect 同一 rx；阴影只给 1–2 个锚点；渐变 2–4 处（3D 块/插图/背景带）；允许手绘不规则形状与纹理。
- **流程步骤**：Stylist 按图型选质感策略（teaser：照片/渲染 + 手绘；architecture：3D 块 + 热图/波形；taxonomy：径向/树 + 定制图标；pipeline：示例输入/输出 + 手绘插图）。
- **审计检查**：`style-audit` 新增 `texture`（`asset + illustration + box3d + slab + heatmap + wave ≥ 2`）、`shadowDensity`（>12 告警）、`rxUniformity`（>80% rect 同一 rx 告警）、`swLevels`（>4 告警）；`detail-audit` 要求至少 1 个 `asset`/`illustration`/`box3d`/`slab`。

---

### 根因 5：流程——Planner 不选模板/参考；Stylist 被卡片模板带偏；Critic 无仪表盘检查

**现象**
- 生成流程是「读论文文字 → 按 STYLE_GUIDE 写 sema → 跑 verify/style-audit → 通过即交付」。Planner 没有先选「版式模板 + 同图型参考原图」；Stylist 的规则本身要求标题条 + 白卡；Critic 只跑 `detail-audit`/`style-audit`/`geometry`，没有「仪表盘味」检查，也没有与参考原图并排目检的强制步骤。
- 结果：11/11 生成图审计全绿，但目检全部仪表盘味；生成报告自己承认「6 区网格比原图更仪表盘」「token 用抽象 n1..n4」「记忆点不如原图的 BERT 大框集中」。

**证据**
- `style-audit.mjs` 现有检查：bands、panels（仅高饱和/面板数 >5）、history、dots、prose、block_arrow（>4）、dashed（>6）、ink、type、palette（fills>60、hues>4）、sw（>6）、rx（>5）、nearAlign。**没有**标题条、白卡、卡片网格、跨面板箭头、asset、插图、纹理、通用图标、占位符检查。
- `figure-audit.mjs` 的 `RICH_DSL` 包含 `panel`、`icon`、`math`、`illustration`，所以 `ablation_bars`（3 panel + 6 icon + 2 illustration + 1 heatmap + 1 curve + 1 bars）报 `micro=15`，`paper_wkm`（5 illustration + 8 icon + 1 bars + 2 math）报 `micro=16`——数字好看，但真正机制微图很少。
- `src/core/mechanism.mjs`：`links` 可选（`hasLinks = Array.isArray(spec.links) && spec.links.length > 0`），不写就不画跨面板箭头；面板等高、按 flex 等宽；`renderBlock` 的标题是深色文字（这点比手写 sema 好），但块本身是卡片式堆叠。
- `ref_guide.mjs` 输出 `layout.columns/rows/panels`、`palette/tones`、`typography`、`specHints`、`borrow/avoid`，但没有「跨面板箭头 / 虚线分区 / 示例输入输出 / 锚点类型」字段；`refpick.mjs` 按标题/关键词/图型打分，不按版式特征。
- 文档自相矛盾：`skills/semagram-figure/references/design-taste.md` 第 84 行把「圆角卡片矩阵、大色块面板、渐变底、阴影」列为模板味；`docs/TOP_CONFERENCE_ANATOMY.md` 第 11 行自述「当前风格规则在反向拉低质感」；但 `STYLE_GUIDE.md` §0/§3/§5 与 `TOP_CONFERENCE_ANATOMY.md` §3.2 又明文要求标题条 + 白卡 + 阴影 + 渐变。
- 生成报告口径：`paper_diffupac_report.md` 明确「生成阶段未打开 P01」「6 区网格比原图的三列更仪表盘」；`paper_wkm_report.md` 明确「生成阶段不看 F01」「对比后只补了 first step 根节点标签，未按 F01 重排构图」。为了证明「只读文字」，Planner 放弃了同图型参考原图的版式/质感指导——但「按描述生成」允许参考版式（不嵌入、不复制文字/图标/数据）。

**修复方案**
- **流程步骤**：
  - Planner 第 0 步：选图型模板 + 同图型参考原图（从 `docs/gallery` 或 `refpick` 的 top-3 里选版式最接近的，而不是只看标题相似度）；输出「版式契约 + artifact inventory + 色板」。
  - Stylist：按 §4 硬规则执行；禁止标题条/白卡网格；从参考原图取粉彩色与质感策略。
  - Critic：新增 `dashboard-audit`（或 `style-audit --dashboard`）并设为 `verify --design --strict` 的 blocking 检查；强制「与参考原图并排目检」至少 1 轮，记录「仪表盘味」自评。
- **引擎/脚本**：
  - `mechanism.mjs`：`panels ≥ 2` 自动 links；新增 `layout` 模板与 anchor/example 槽位；`panel` 默认 plain header。
  - `ref_guide.mjs`：输出 `flow`（跨面板箭头数/方向）、`dashed`（分区数）、`examples`（照片/渲染/截图/插图数量与位置）、`anchors`（主/次锚点类型与面积）、`headerBars`（是否有标题条）——让 Planner 直接照抄版式语法。
  - `refpick.mjs`：增加 pattern 权重与「版式特征」匹配（多列/流程/径向/网格），避免选到同领域但版式不同的图。
- **审计检查**：新增 `dashboard-audit.mjs`（或并入 `style-audit`），检查项见 §5；`verify --design --strict` 下 blocking；把 11 张现有生成图作为反例基线（必须全部被拦下），3 张参考引导重做图作为正例（必须通过）。

---

## 3. 「论文图风格」硬规则（可直接替换 `docs/STYLE_GUIDE.md` §0）

> 这 12 条是 round 12 的硬约束；与旧 §0 冲突时以本节为准。`style-audit` 的 `dashboard` 检查逐条对应。

1. **禁止高饱和标题条**：面板标题用深色文字 `#111827`（700）+ 2–3px 同色系强调下划线，或直接放在粉彩面板左上角；禁止在面板顶部画彩色/渐变标题条。标题条只允许粉彩底（S≤0.25）且不得渐变到高饱和；`style-audit` 的 `headerBars` 必须为 0。
2. **粉彩面板 + 深色标题文字**：2–4 个粉彩面板（`#eaf4ff`/`#e9f8ee`/`#fff6df`/`#fdeef2`/`#f2eefc`/`#e6f7f7`），`rx=14–18`，细墨边 `sw=1.4–1.8`；面板内默认不铺白卡，直接用面板底承载内容；白卡只用于真实数据/示例（表格、代码、文档、图表），每图 ≤2 个。
3. **每图 ≤3 个色系 + 1 个警示色**：色相家族 ≤3（蓝/绿/黄/粉/紫/青中选 2–3）+ 1 个警示色（红/玫红）；高饱和色只给数据标记与焦点（≤8% 面积），不得用于大色块/标题条；平均饱和度 0.10–0.22，彩色像素平均饱和度 ≤0.42，粉彩面积 0.15–0.35。
4. **流程式布局，不是卡片网格**：≥2 个阶段必须用跨面板箭头连接（每图 ≥2 条跨面板箭头；主流程 2.2–2.6px，反馈 1.6–2.0px 曲线/折线）；禁止 ≥4 个等宽等高卡片/面板阵列；面板宽度按内容不等宽（如 17%/48%/35%）。
5. **虚线分隔分区**：多阶段/多分支用虚线（`dash="3,3"`）分隔，每图 ≥1 条虚线分隔线或虚线分组框；虚线只用于分组边界，不用于装饰。
6. **编号步骤用圆形徽章**：阶段/步骤用 ① 或圆形徽章（r=10–12，深色底白字或同色系深底），放在阶段标题左侧；pipeline/framework/architecture 每图 ≥2 个编号徽章。
7. **每图 ≥1 个示例输入/输出**：真实照片/渲染/截图/文档/图表/插图（`asset` 或 `illustration`），放在流程起点/终点；示例必须是论文里的具体对象（pcap 文件、包序列、图像、代码、表格、分子、点云），不是通用图标。
8. **每图 ≥1 个手绘插图或 3D 块**：手绘多色插图（非 duotone 图标）或 `box3d`/`slab`/3D 渲染；插图 ≥9%W，带轮廓 + 填充 + 阴影；3D 块用顶面/侧面双色。
9. **论文原术语与真实数据**：标签用论文原术语（如 MUM/SSP、`z_t`、`L_VLB`、WordPiece、pcap、session），token/示例用真实值（`5056/C05A`、`[CLS]/[SEP]/[MASK]`），禁止 `n1..n4`/`m1..m4`/`t1..t5` 占位符；公式用 `math`。
10. **质感层次**：描边 2–3 级（1.0 细线 / 1.6–1.8 结构 / 2.2–2.6 流程），圆角 2–3 级（面板 14–18 / 小元素 6–8），阴影只给 1–2 个锚点（不是每张卡），渐变 2–4 处（3D 块/插图/背景带），允许手绘不规则形状与纹理（波形/噪声/点云/热图）。
11. **信息密度**：每图 ≥6 个机制微图（heatmap/curve/bars/tokens/vec/slab/box3d/graph/layers/illustration），≥1 个主锚点（≥10%W×18%H），≥2 个次锚点（≥6%W），非白像素 ≥0.50。
12. **禁止仪表盘味**：禁止「每面板顶部彩色标题条 + 内部白卡 + 等宽等高网格 + 每卡一个图标」的组合；出现即返工。

---

## 4. 改造清单（按优先级）

### P0（阻塞交付，先做）

| 项 | 文件 | 具体改动 |
| --- | --- | --- |
| 替换 §0 硬规则 | `docs/STYLE_GUIDE.md` | 用 §3 的 12 条替换 §0；修订 §3（删「标题条」默认、色系 ≤3 + 1 警示、饱和度/粉彩面积阈值）、§4（删「阴影统一/圆角 3 级」的强制项，改为 2–3 级 + 锚点阴影）、§5（删「粉彩面板 + 白卡」，改为流程式布局 + 示例槽位）。 |
| 消除文档矛盾 | `docs/TOP_CONFERENCE_ANATOMY.md`、`skills/semagram-figure/references/design-taste.md` | §3.2 删「顶部彩色标题条 + 内部白卡」；§3.6「每图 4–10 个子面板/卡片」改为「2–4 个流程阶段 + ≤2 个数据卡」；与 design-taste 第 84 行统一口径。 |
| 新增 dashboard 审计 | `skills/semagram-figure/scripts/style-audit.mjs`（或新 `dashboard-audit.mjs`） | 新增检查：`headerBars`、`whiteCards`、`cardGrid`、`crossArrows`、`dashedZones`、`stepBadges`、`assets`、`customIllustrations`、`hueFamilies`、`satBars`、`pastelArea`、`satColored`、`shadowDensity`、`rxUniformity`、`genericIcons`、`placeholderTokens`、`concreteArtifacts`；`verify --design --strict` 下 blocking。 |
| 修 detail-audit 漏洞 | `skills/semagram-figure/scripts/figure-audit.mjs` | `RICH_DSL` 移除 `panel`/`icon`/`math`（或单独计为容器/标签）；新增 `concrete` 检查（`asset`/`illustration`/真实 `tokens`/`math`/数据型微图）；要求数据型微图 ≥3。 |
| 修 mechanism 模板 | `src/core/mechanism.mjs` | `panel` 默认 plain header；`panels ≥ 2` 自动 links（或强制显式 links）；新增 `layout` 模板（flow/teaser/taxonomy/architecture/conceptual/pipeline）与 anchor/example 槽位；面板按 `flex` 不等宽。 |

### P1（引擎能力 + 流程）

| 项 | 文件 | 具体改动 |
| --- | --- | --- |
| 新原子/扩展 | `src/`（DSL 解析/渲染）、`docs/ATOM_CATALOG.md`、`docs/DSL_SPEC.md` | `panel header=plain|bar`；`flow_arrow`、`dashed_zone`、`step_badge` 宏；`illustration style=handdrawn|flat|3d` + 论文定制 kind（`pcap_stack`/`bert_layers`/`packet_dots`/`robot_agent`/`book_stack`/`network_graph`/`molecule`/`waveform`/`point_cloud`/`chart_screenshot`/`code_window`/`doc_stack`）；`layers`、`dot_row`、`code`、`table`、`doc`、`texture`、`sketch` 原子；`asset` 占位渲染与 `clip=round shadow=1`。 |
| Planner 流程 | `skills/semagram-figure/references/paper-to-figure-workflow.md`、`SKILL.md` | 第 0 步选图型模板 + 同图型参考原图；输出「版式契约 + artifact inventory + 色板」；禁止「只读文字所以不看参考」的自我设限（参考仅作版式/质感指导，不嵌入、不复制文字/图标/数据）。 |
| Stylist 规则 | `docs/STYLE_GUIDE.md`、`references/design-taste.md` | 按 §3 硬规则；按图型选质感策略；禁止每面板一色/每卡一阴影/每卡一图标。 |
| Critic 流程 | `SKILL.md`、`verify.mjs` | 强制 `dashboard-audit` + 与参考原图并排目检 1 轮；记录「仪表盘味」自评与返工项；`verify --design --strict` 下 dashboard 检查 blocking。 |
| ref_guide / refpick | `scripts/ref_guide.mjs`、`scripts/refpick.mjs` | `ref_guide` 输出 `flow`/`dashed`/`examples`/`anchors`/`headerBars`；`refpick` 增加 pattern 与版式特征权重。 |

### P2（样例重做与回归）

| 项 | 文件 | 具体改动 |
| --- | --- | --- |
| 重做 3 张重点样例 | `docs/validation/generation/paper_diffupac.sema`、`paper_wkm.sema`、`radial_taxonomy.sema` | `paper_diffupac` 按 P01：3 列不等宽 + 虚线竖分隔 + BERT 大框（embedding/隐状态行）+ 包序列点阵 + 真实 hex；`paper_wkm` 按 F01：双粉彩面板无标题条 + 机器人跨面板 + 两棵大搜索树 + 世界知识模型插图 + 轨迹图标；`radial_taxonomy` 按 T02：单幅径向 + 约 80–100 节点 + 年份刻度 + 图例。 |
| 回归基线 | `docs/validation/generation/gap_report.md`、`tests/` | 把 11 张现有生成图作为 dashboard-audit 反例基线（必须全部被拦下）；3 张重做图作为正例（必须通过）；把 dashboard 检查加入 `npm test`。 |

---

## 5. 附：证据与复现

- 逐图数据：`docs/validation/generation/gap_report.md`（11 张生成图的面板/白卡/标题条/跨面板箭头/虚线/asset/插图/图标/3D/微图/色相/饱和度/粉彩/高饱和 + 目检结论）。
- 像素统计：PIL/numpy 脚本（640px 归一化；HSV 阈值：彩色 `S>0.15,V>0.2`，粉彩 `0.08<S≤0.45,V>0.72`，高饱和 `S>0.55,V>0.35`，白 `S<0.06,V>0.92`；色相家族按 36 个 10° bin、>0.4% 占比、间隔 >20° 合并）。
- 结构统计：SVG 解析（rect/rx/fill/line/path/marker/dash/text/image）+ sema 原子计数；原图结构计数为目检（45 张全部看过），误差 ±1。
- 局限：原图为 520px webp 缩略图，像素指标受压缩影响；「仪表盘味」是组合特征，单一像素指标无法完全捕捉，因此结论以目检为主、数字为辅；原图结构计数为目检估计，用于量级对比而非精确统计。

---

## 6. round 12 落地情况

| 项 | 状态 | 落点 |
| --- | --- | --- |
| 12 条硬规则写入 `STYLE_GUIDE.md` §0 | 完成 | `docs/STYLE_GUIDE.md` |
| 论文图风格原子：`panel title_style=text|line|bar` + `accent=`、`dot_row`、`chip_row`、`illustration kind=file_stack|step_badge`、`line/path label=` | 完成 | `src/core/engine.js`、`docs/DSL_SPEC.md`、`docs/ATOM_CATALOG.md`、`tests/run_tests.mjs` §46 |
| 仪表盘味审计：`headerBars`、`cardGrid`、`flowArrows`、`hues` | 完成 | `skills/semagram-figure/scripts/style-audit.mjs`、`tests/tooling_tests.mjs` §8 |
| 论文图风格审计：`whiteCards`、`dashedZones`、`stepBadges`、`artifacts`、`genericIcons`、`placeholderTokens`、`shadowDensity`、`rxUniformity`、`pastelArea`、`satArea` | 完成 | 同上 |
| detail-audit 漏洞：`panel`/`icon`/`math` 不再算微图；新增 `concrete` 检查（≥2 类具体产物 + 至少 1 个 asset/illustration/3D；机制 spec 数据微图 ≥3） | 完成 | `skills/semagram-figure/scripts/figure-audit.mjs`、`tests/tooling_tests.mjs` §8b |
| `icon kind=chart` 静默回退 `cpu`；未知 icon kind 编译期 lint | 完成 | `src/core/engine.js`、`tests/run_tests.mjs` §47 |
| `mechanism.mjs`：面板 ≥2 且未给 `links` 时自动连接相邻面板 | 完成 | `src/core/mechanism.mjs`、`tests/tooling_tests.mjs` §4 |
| `ref_guide` 输出 `anchors`/`examples`/`headerBars`/`flow`/`dashed`（分隔线估计） | 完成 | `skills/semagram-figure/scripts/ref_guide.mjs` |
| 10 张生成图按论文图风格重做 | 进行中（round 12 subagents） | `docs/validation/generation/*.sema` |
| `refpick` 版式特征权重、`illustration` 论文定制 kind（`pcap_stack`/`bert_layers`/`packet_dots` 等）、`layers`/`code`/`table`/`doc`/`texture`/`sketch` 原子 | 未做（后续轮次） | — |
