# 顶会级矢量图风格指南（Stylist）

本指南是「按描述生成」路径的 Stylist 产物：把顶会原图的质感解剖（`docs/TOP_CONFERENCE_ANATOMY.md`）与通过 `verify --design --strict --geometry`、`style-audit` 的生成图（`docs/validation/generation/*.sema`）里稳定有效的选择，沉淀成可直接套用的 token 与版式规则。参考 PaperBanana 的 Retriever → Planner → Stylist → Visualizer → Critic 闭环：先检索相似参考图，再规划结构，按本指南定风格，用 DSL 出图，最后用审计工具当 Critic 迭代。

## 0. 硬规则（先看）

1. **每张图至少 1 个视觉锚点**：占画布宽 ≥10%、高 ≥18% 的主视觉（大插图 `illustration`、3D 块 `box3d`/`slab`、大热图/大矩阵、大图表、照片 `asset`），再加 ≥2 个次锚点（≥6%W 的热图/图表/插图）。没有锚点的图 = 文本框堆砌，不合格。
2. **图标不许小**：功能图标 ≥3.5%W（900px 画布 ≥32px，1160px ≥40px），主插图 ≥9%W（≥80–110px）；禁止 12–16px 图标当视觉焦点。图标用 `illustration`（多色、带填充）或 `icon style=duotone|filled`。
3. **粉彩面板 + 高饱和焦点，禁止高饱和标题条**：2–5 个粉彩圆角面板（`#eaf4ff`/`#e9f8ee`/`#fff6df`/`#fdeef2`/`#f2eefc`/`#e6f7f7`，`rx=14–18`，`shadow="2,3,6,0.14"`），内部白卡 `#ffffff`（`rx=10–12`），强调色只给焦点元素与数据。面板标题用 `panel title_style=text|line`（深色标题文字 + 可选细强调线/顶部 3.5px 同色系强调线），**不要用 `title_style=bar`，也不要用高饱和 `rect` 当标题条**（`style-audit` 的 `headerBars` 检查：> 2 个告警）。
4. **≤3 色系 + 1 警示色**：高饱和色相家族 ≤4（蓝/绿/黄/粉/紫/青中选 3 个主色系 + 1 个警示色），同一语义跨面板不换色；面板底色与内部强调色同色系（`style-audit` 的 `hues` 检查）。
5. **必须用流程箭头连接阶段，禁止等宽等高卡片阵列**：跨面板/跨阶段流程箭头 ≥2（`line`/`path` `arrow=end` 或 `edge`，可用 `label=` 自动放标签），配合虚线分隔、示例输入输出、手绘插图或 3D 块；**禁止等宽等高圆角白卡阵列**（同 w/h、`rx ≥ 6` 的白卡 ≥ 5 个即仪表盘卡片网格，`style-audit` 的 `cardGrid` 检查），改用不等宽/不等高分区、粉彩面板分组或留白。
6. **虚线分隔分区**：多阶段/多分支用虚线（`dash="3,3"`）分隔，每图 ≥1 条虚线分隔线或虚线分组框；虚线只用于分组边界，不用于装饰。
7. **编号步骤用圆形徽章**：阶段/步骤用 `illustration kind=step_badge n=1`（r=10–12，深色底白字或同色系深底），放在阶段标题左侧；pipeline/framework/architecture 每图 ≥2 个编号徽章。
8. **每图 ≥1 个示例输入/输出**：真实照片/渲染/截图/文档/图表/插图（`asset` 或 `illustration`，如 `file_stack`/`photo_frame`/`render_grid`/`document`），放在流程起点/终点；示例必须是论文里的具体对象（pcap 文件、包序列、图像、代码、表格、分子、点云），不是通用图标。
9. **每图 ≥1 个手绘插图或 3D 块**：手绘多色插图（非 duotone 图标）或 `box3d`/`slab`/3D 渲染；插图 ≥9%W，带轮廓 + 填充 + 阴影；3D 块用顶面/侧面双色。
10. **论文原术语与真实数据**：标签用论文原术语（如 MUM/SSP、`z_t`、`L_VLB`、WordPiece、pcap、session），token/示例用真实值（`5056/C05A`、`[CLS]/[SEP]/[MASK]`），禁止 `n1..n4`/`m1..m4`/`t1..t5` 占位符；公式用 `math`。
11. **质感层次**：描边 2–3 级（1.0 细线 / 1.6–1.8 结构 / 2.2–2.6 流程），圆角 2–3 级（面板 14–18 / 小元素 6–8），阴影只给 1–2 个锚点（不是每张卡），渐变 2–4 处（3D 块/插图/背景带），允许手绘不规则形状与纹理（波形/噪声/点云/热图）。
12. **信息密度与反仪表盘**：每图 ≥6 个机制微图（heatmap/curve/bars/tokens/vec/slab/box3d/graph/layers/illustration），≥1 个主锚点（≥10%W×18%H），≥2 个次锚点（≥6%W），非白像素 ≥0.50；禁止「每面板顶部彩色标题条 + 内部白卡 + 等宽等高网格 + 每卡一个图标」的组合，出现即返工。根因与证据见 `docs/GENERATION_GAP_ANALYSIS.md`。

## 1. 画布与网格

- 宽高比 1.3–1.8（双栏 1160×640–760、单栏 900×560–680）；只有 3 列并排且内容极密时才用 2.0–2.5。**不要做 2.5–3.5 的扁长条**（元素被压扁、字号相对变小）。
- 画布统一 `bg=#ffffff font=arial snap=4`；几何坐标落在 4px 网格上（`snap=4` 自动吸附，文字锚点手动对齐到 4px）。
- 外边距 2.5–4%W（900px 下 24–36px）；面板间距 1.8–2.5%W；面板内边距 1.5–2%W。
- 非白像素占比 ≥0.50（密集类 ≥0.60）；每图 4–10 个子面板/卡片、6–20 个微图/图标、1–3 个示例输入/输出。

## 2. 字号层级（4 级，按画布宽 %W）

| 角色 | 900px 画布 | 1160px 画布 | 字重 | 颜色 |
| --- | --- | --- | --- | --- |
| 图标题 | 18–22 | 23–28 | 700 | `#111827` |
| 面板标题 / 阶段名 | 14–17 | 19–22 | 700 | `#111827` |
| 节点标签 / 正文 | 12–14 | 16–18 | 400–600 | `#111827` |
| 注释 / 轴标签 / 图例 | 10.5–12 | 13.5–15 | 400 | `#475569` |

- 标题/正文比 ≥1.4；相邻级别比 ≥1.15；字号种类 ≤4（`style-audit` 上限 6）。
- 中位字号阈值按画布宽度分档：单栏 760–900px ≥ 1.15%W；双栏 1100–1400px ≥ 1.0%W（900–1100px 线性过渡）。
- 公式用 `math`，字号与同级正文一致；`math` 内部上下标字号不计入层级。
- 标签用名词短语，不写完整句子（`style-audit` 的 `prose` 检查）。

## 3. 颜色

- 墨色：主文字 `#111827`，次文字 `#334155`，弱文字 `#475569`（`style-audit` 不计入灰字统计）；描边 `#1e293b`（`sw=1.5–2.0`@900px / `1.8–2.4`@1160px）或 `#cbd5e1`（`sw=1.0`，分隔线/虚线）。
- 粉彩面板底（低饱和、高明度）：蓝 `#eaf4ff`、绿 `#e9f8ee`、黄 `#fff6df`、粉 `#fdeef2`、紫 `#f2eefc`、青 `#e6f7f7`；面板标题用 `title_style=text`（深色标题 + 可选 `accent=` 细下划线）或 `title_style=line`（顶部 3.5px 同色系强调线 + 深色标题），**不要高饱和标题条**（`title_style=bar` 仅保留兼容，仪表盘味）。
- 高饱和焦点/数据色（最多 3 个主色 + 1 个警示色）：青 `#0f766e`、蓝 `#1d4ed8`、琥珀 `#b45309`、玫红 `#be123c`；数据图用 2–4 个高饱和色 + 图例。
- 色系 ≤4 个（蓝/绿/黄/粉/紫/青中选 3–4 个）+ 1 个警示色；同一语义跨面板不换色；面板底色与内部强调色同色系。
- 彩色圆点/色块必须配一行图例（`style-audit` 的 `dots` 检查：图例词含 subject/candidate/query/known/emerging/legend/dataset/method/baseline/ours/model，或圆点 24px 内放标签）；色盲安全：任意两个语义色在 protanopia/deuteranopia 下 ΔE ≥ 10（`geometry` 的 colorblind 检查）。
- 平均饱和度目标 0.15–0.30（teaser 可更高）；不要满屏高饱和。

## 4. 形状、线条与质感

- 圆角 3 级：面板 `rx=14–18`，卡片 `rx=10–12`，pill/token `rx=6–8`（900px 画布）；`canvas rect_rx=0` 时显式写 `rx`。
- 线宽 3 级：`1.0–1.2`（分隔/虚线/内部细边）、`1.5–2.0`（结构描边/节点）、`2.2–2.6`（主流程箭头）。`style-audit` 只统计作者显式 `sw=`；`curve`/`vec`/`bars`/`heatmap` 等原子内部线宽不计入，`stroke="none"` 的元素跳过。
- 阴影：面板/卡片/照片/3D 块用 `shadow="2,3,6,0.12–0.18"`，光源统一左上；不要全图投影。
- 渐变：3D 块面、背景带、箭头用 `fill=c0->c1`（同色系浅→深）；每图 2–4 处，避免彩虹渐变；不要用高饱和渐变标题条。
- 3D/等距元素：张量/记忆/模块用 `box3d`/`slab` 或梯形 + 顶面/侧面双色；架构、pipeline、framework 类每图 ≥1 处。
- 粉彩面板是顶会常态（`style-audit` 的 `panels` 检查只对高饱和色块或 >4 个面板告警）；虚线只用于真正的分组边界（`dash="3,3"`）。
- 箭头统一 `arrow=end arrow_size=5 arrow_units=px`；主流程用 `line`/`path`，反馈回路用 `path` 曲线或折线；箭头标签直接用 `label="..."`（默认白底 halo，或 `label_bg=#ffffff` 圆角底），不要手写标签坐标。
- 序列/芯片用 `dot_row`（圆点序列，`active=` 高亮）与 `chip_row`（彩色芯片行），不要用 N 个 `circle`/`rect`+`text` 手拼；堆叠文件用 `illustration kind=file_stack`，步骤编号用 `illustration kind=step_badge`。

## 5. 版式模式（六类，详见 `TOP_CONFERENCE_ANATOMY.md` §2）

- **Teaser（主视觉）**：2 个粉彩面板并排（如黄 `#fff6df` + 蓝 `#eaf4ff`），每面板一个搜索树/流程 + 大插图（机器人/书本/网络/文档，`illustration` 80–140px）+ 红/绿路径对比 + 图例；画布 1160×520–640。
- **Architecture（架构）**：2–3 列（输入/编码器 → 主干堆叠 → 输出/曲线），大热图/3D 块/矩阵作锚点，残差旁路，token 行，颜色图例。
- **Framework（框架/系统）**：左输入示例（照片/文档插图）→ 中间模块堆叠（粉彩面板 + 白卡）→ 右输出/结果；大插图与示例输入是锚点。
- **Pipeline（流水线）**：左→右 3–5 阶段，每阶段上方阶段名，下方机制微图（`tokens`/`heatmap`/`curve`/`bars`/`vec`/`slab`/`graph`/`illustration`），阶段间 16–24px 箭头。
- **Conceptual（概念/对比）**：2–3 个等宽粉彩面板，顶部标题 + 副标题，面板内同一套微图与同一坐标尺度；大矩阵/大热图作锚点。
- **Taxonomy（分类/综述）**：根在左/上，2–3 层，同级等距，正交折线或 `edge`；中心徽章/大圆/2×2 象限作锚点。
- 每张图至少 2 个机制微图（`heatmap`/`curve`/`bars`/`tokens`/`vec`/`slab`/`graph`/`illustration`/`icon`），不要用纯文本框堆砌（`figure-audit` 的 `micro` 检查）。

## 6. 复杂度预算（`verify` 的 `complexity` 门）

- 图元总数 ≤ 1500，单一类型 ≤ 800，SVG ≤ 1.5MB。
- 密集热力图（`cols*rows > 256` 且 `gap=0 rx=0`）由引擎自动栅格化为一张 `<image>`；稀疏热力图保留逐格 `rect`。
- 照片/插图/纹理/logo 用 `asset`（1:1 无损 PNG）；热力图/矩阵/图表必须用图元；程序化插图用 `illustration` 原子。

## 7. Critic 清单（出图后逐项跑）

1. `node skills/semagram-figure/scripts/verify.mjs <sema> --design --strict --geometry --outdir .tmp/<name>`：detail-audit、geometry、complexity 全过。
2. `node skills/semagram-figure/scripts/style-audit.mjs <sema>`：0 告警（只传 `.sema` 时自动编译临时 SVG 跑 SVG 级检查：字号/线宽/圆角种类、近失对齐、灰字、prose、panels、dashed、dots 图例；仪表盘味检查：`headerBars` 高饱和标题条 > 2、`cardGrid` 同尺寸圆角白卡 ≥ 5、`hues` 高饱和色相家族 > 4、`flowArrows` 跨面板/跨阶段箭头 < 2）。
3. 渲染 PNG 用 `read` 直接看图，对照 §0 三条硬规则与 `TOP_CONFERENCE_ANATOMY.md` §5 检查清单：锚点大小、图标尺寸、粉彩面板、密度、字号、阴影/渐变/3D、标签碰撞、箭头方向，至少 3 轮。
4. 记录每轮改动与审计拦截项，写进 `_report.md` 的 gap 清单。
