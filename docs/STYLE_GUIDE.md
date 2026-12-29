# 顶会级矢量图风格指南（Stylist）

本指南是「按描述生成」路径的 Stylist 产物：把顶会原图的质感解剖（`docs/TOP_CONFERENCE_ANATOMY.md`）与通过 `verify --design --strict --geometry`、`style-audit` 的生成图（`docs/validation/generation/*.sema`）里稳定有效的选择，沉淀成可直接套用的 token 与版式规则。参考 PaperBanana 的 Retriever → Planner → Stylist → Visualizer → Critic 闭环：先检索相似参考图，再规划结构，按本指南定风格，用 DSL 出图，最后用审计工具当 Critic 迭代。

> **round 13 修订**：round 12 的 10 张生成图虽然通过了审计，但目检仍像「幻灯片/仪表盘」。根因与量化证据见 `docs/GENERATION_GAP_ANALYSIS_R13.md`：图内标题/副标题/venue 徽章、统一 `rx=16` + 深边 + 阴影面板、圆角方形图标贴片、没有真实产物（照片/渲染/代码/表格）、字号比顶会小 38%、编造的占位数据。本节规则以 round 13 为准，与旧条目冲突时以本节为准。

## 0. 硬规则（先看）

1. **禁止图内标题/副标题/venue 徽章**：图内不写论文标题、副标题、会议/年份徽章、右上角元信息；标题交给论文 caption。图内只允许面板标题（≤1.3× 正文）和分区标签。`style-audit` 的 `figureTitle`/`subtitle`/`venueBadge` 必须为 0。
2. **面板平涂，不要卡片 UI**：面板用浅色平涂（粉彩或白），**默认无阴影**；描边用细浅边（`sw≤1.2`，同色系深色或 `stroke=none`），圆角 ≤8 或直角；优先 `panel style=paper`（平涂、无描边、直角、无阴影）。禁止所有面板统一 `rx=16` + 深边 + 阴影（`style-audit` 的 `panelShadow`、`panelRxUniform` 必须为 0）。
3. **禁止图标贴片**：`icon` 用 `style=line`（无底），或改用 `illustration` 手绘插图；禁止 `style=duotone|filled` 的圆角方形底（`style-audit` 的 `iconTiles` 必须为 0）。
4. **每图 ≥2 类真实产物**：`asset`（照片/渲染/截图）、`photo_frame`、`render_grid`、`code`、`table`、`chart`、`bars`、`curve`、`heatmap`、`matrix`、`point_cloud`、`waveform`、`molecule`、`pcap_stack`、`packet_dots`、`code_window`、`doc_stack` 至少 2 类，其中至少 1 个是「论文具体对象」（照片/渲染/代码/表格/真实数据图）。`style-audit` 的 `mediaArtifacts` ≥2。
5. **字号放大**：中位字号 ≥1.4%W（顶会原图均值 1.87%W，范围 1.15–3.08%W）；文字行数控制在顶会量级（约 30 行/1000px 宽），用图形而不是小字表达机制。`style-audit` 的 `textScale` ≥1.4。
6. **真实数据**：禁止 `Dataset 1/2/3`、`Baseline A/B/C`、`Method A/B`、`Model A/B`、`d1/d2/d3`、`D1/D2/D3` 等占位符；用论文真实数据集名、真实数值、真实示例（如 `CIC-IDS`、`KitNET/DT/IF/MLP/SVM/LR`、`5056/C05A`、`[CLS]/[SEP]`、`LLaVA-1.5`）。`style-audit` 的 `genericLabels` 必须为 0。
7. **流程式版式，不是卡片网格**：2–4 个不等宽面板 + 1 个主锚点（≥10%W×18%H）+ ≥2 条跨面板箭头；禁止等宽等高面板阵列（`style-audit` 的 `cardGrid`、`flowArrows`）。
8. **虚线分隔分区**：多阶段/多分支用虚线（`dash="3,3"`）分隔，每图 ≥1 条虚线分隔线或虚线分组框；虚线只用于分组边界，不用于装饰（`style-audit` 的 `dashedZones` ≥1）。
9. **编号步骤用圆形徽章**：阶段/步骤用 `illustration kind=step_badge n=1`（r=10–12，深色底白字或同色系深底），放在阶段标题左侧；pipeline/framework/architecture 每图 ≥2 个编号徽章（`style-audit` 的 `stepBadges` ≥2）。
10. **质感层次**：手绘插图（`illustration`）≥2 个、3D 块（`box3d`/`slab`）或真实图像 ≥1 个；描边 2–3 级（1.0 细线 / 1.6–1.8 结构 / 2.2–2.6 流程），圆角 2–3 级（小元素 4–8 / 大面板 0–8），阴影只给 1–2 个锚点（不是每张卡），渐变 2–4 处（3D 块/插图/背景带）。
11. **信息密度**：每图 ≥6 个机制微图（heatmap/curve/bars/tokens/vec/slab/box3d/graph/layers/illustration），≥1 个主锚点（≥10%W×18%H），≥2 个次锚点（≥6%W），非白像素 ≥0.50。
12. **禁止仪表盘味**：禁止「每面板顶部彩色标题条 + 内部白卡 + 等宽等高网格 + 每卡一个图标」的组合，出现即返工（`style-audit` 的 `headerBars`、`cardGrid`、`whiteCards`、`flowArrows`）。
13. **零渲染硬伤**：图内不得出现 `[native code]`、`function …(` 等脚本泄漏（`style-audit` 的 `nativeCode` 必须为 0）；不得出现 `R_{seen}`、`a_{i,k}`、`d_ff` 这类纯文本伪公式——公式一律用 `math` 原子（`pseudoMath` 必须为 0）。
14. **图内不放免责批注**：`示意`、`非真实`、`illustrative`、`schematic`、`not real`、`placeholder` 等说明句移到 caption/正文（`disclaimers` 必须为 0）；图内只留模块名、关键符号与核心流向。
15. **克制配色与视觉重心**：2–3 个低饱和主色调（雾蓝/灰紫/暖橙）+ 大量白底与浅灰辅助线；非核心模块降饱和，只有核心创新模块给强调色；图例必须覆盖所有语义色，模块边框色不得承载语义（边框统一浅灰/墨色）。
16. **一个具体例子贯穿全图（One-Example-Through-All）**：用同一个具体示例（实体/事件/样本/查询）从输入走到输出，前后模块的示例保持一致，不要前面写 `h=Alice, t=Museum_A`、后面变成抽象 `h → e_2 → e_3 → t`。
17. **不放「假数据图表」**：没有真实实验数据时，用无刻度的抽象色条/概率条表达分数排序，用简洁的双向箭头 + 公式节点表达对齐/损失；不要画带小数刻度的柱状图/收敛曲线再在旁边写「非真实实验曲线」。
18. **反馈回路走外轨**：跨模块的反向/反馈箭头沿最外侧空白走正交折线（直角或小圆角），用虚线区分「训练/反馈流」与实线「前向推理流」，**不得穿过任何子框或文字**（`geometry` 的 `obstacles` advisory 必须为 0）；面板宽度按内容分配（核心模块 ≥40%W，其余收窄），画布宽高比 1.3–2.3（`style-audit` 的 `aspectRatio`、`equalPanels`）。
19. **统一英文排版**：投国际顶会时图内全部用规范英文 + 无衬线字体（Arial/Helvetica/Inter/Roboto）+ 衬线/LaTeX 数学字体；线宽统一（0.75–1.5pt 级别）、圆角比例一致、图标用同一套极简线性风格或手绘几何图形。
20. **公式必须真的渲染出来**：`math` 原子只支持引擎已实现的 LaTeX 子集（`\frac` `\sqrt` `\sum` `\hat/\bar/\tilde/\vec` `\mathrm/\mathbf/\mathcal/\mathbb` 与 `normalizeMathSymbols` 里的符号/函数名）；未识别的命令会把字面反斜杠画进图里（如 `\argmax`、`\,`）。`style-audit` 的 `mathLeak` 必须为 0；写完公式先渲染 PNG 目检，不要只看审计数字。
21. **主图只讲方法与创新，不做实验看板**：method / architecture / pipeline / framework / conceptual / teaser 类主图禁止 `code` / `code_window` 代码块、`table` 结果表/超参表、`curve` 损失曲线——这些内容属于 Table 1 / Experimental Setup / Appendix；腾出的空间放大核心计算模块（注意力权重连线、特征融合、状态更新路径）并留 15%–20% 呼吸留白。数据类图（ablation / taxonomy）以数据为内容，用 `canvas figure=data` 显式声明豁免 `resultTables`/`lossCurves`。`style-audit`：`codeBlocks` 任何图都必须为 0；`resultTables`、`lossCurves` 在 method 类必须为 0。
22. **去卡通化**：禁止机器人、书本、风景照、浏览器小窗、圆柱数据库这类具象卡通插画；改用极简线条图标（`icon style=line`）、几何节点、张量立方体（`box3d`/`slab`）或真实数据缩略图（`asset`/`heatmap`/`render_grid`）。`style-audit`：`cartoonIcons` 必须为 0。
23. **极细描边**：结构描边 0.5–0.75pt（≈0.7–1.0px），浅灰 `#cbd5e1`/`#94a3b8` 或同色系深色；禁止粗黑描边大面积使用（`stroke-width > 1.2` 的占比 ≤ 20%）；文字/胶囊/矩阵框优先无边框浅色填充。`style-audit`：`thickStrokes`（>1.2px 占比）。
24. **计算图表达力，不靠大色块分区**：用张量/矩阵/向量/图结构的几何（3D 立方体、矩阵格、向量条、节点-边图、注意力连线）表达机制；面板底色面积 ≤ 35% 画布（`style-audit` `panelArea`），优先白底 + 留白 + 对齐基准线 + 清晰数据流箭头；留 15%–20% 呼吸留白（`geometry` `whitespace` ≥ 0.15）。
25. **零溢出**：文字/组件不得冲出所在面板或画布边界（`style-audit` `overflow` 必须为 0）；标题与下划线留 4–6px 间距；面板内边距 ≥ 12px。
26. **不重复内容**：同一组标签/结论不在两个面板重复出现（`style-audit` `dupContent` 必须为 0）。
27. **符号间距**：公式/文本里的关系符号（`≥ ≤ ⇒ → = +`）两侧留空格；写 `r_t \geq \tau \Rightarrow accept` 而不是 `r_t\geq\tau\Rightarrow accept`（`style-audit` `tightSymbols` 必须为 0）。
28. **真实数据缩略图**：医学/CV 图用真实灰度切片（`asset`）或 3D 体素网格（`box3d`/`slab`/`render_grid`），不用风景照图标；重建结果用真实灰度图或体素网格，不用几何形状占位；注意力矩阵不要画成完美对角（用合理的非对角权重）。
29. **字号下限（生成图）**：声明 `canvas figure=method|data` 的生成图，中位字号必须 ≥ 1.5%W（`style-audit` `textScale`，顶会原图均值 1.87%W）；小于 1.5%W 时优先放大正文/标签字号、删掉可有可无的小字注释，而不是继续缩字塞内容。生成图同样跑 `node scripts/qa_gate.mjs --set gen-dev|gen-holdout`（溢出/压盖/穿线/穿节点/残留/图元数）。
30. **基础图元默认风格走 `topconf` 档，且可编辑**：`canvas figure=method|data` 的生成图默认应用 `topconf` style tokens（`rect` 浅灰细边 `#cbd5e1` 0.8 / rx 6、`circle` `#94a3b8` 0.8、`dot` `#2563eb` 白边 0.8、`line/path/edge` `#334155` 1.2、`text` 无衬线 16、`panel` 平涂无边框 rx 10 + 文字标题、`zone` `#cbd5e1` 0.8 rx 8、图表轴 `#94a3b8` 0.8、内部图元标签 12、强调色 `#2563eb/#f59e0b/#7c3aed/#0f766e/#d97706/#1d4ed8`）；需要改基础风格时用 `style rect.stroke=... rect.sw=... text.font=...` 覆盖 token，而不是逐元素硬改；`style profile=legacy` 可退回旧默认。图元输出带 `data-prim="<type>"` 便于在矢量编辑器里按类型选中与批量改样式。基础层与构图层的差距量化见 `docs/PRIMITIVE_STYLE_AUDIT.md`（默认值只占一部分；密度/色相家族/饱和度/边密度是下一层瓶颈）。
31. **容器底色与强调层级**：白底画布上的白底容器（`panel`/`rect`，内部有子模块或图表）改为浅灰 `#f1f5f9` 填充 + 细边（`#cbd5e1` 0.8 或语义色 1.0），让内部白模块/图表浮起来（盲评 +1.0–2.0）；**语义粉彩面板**（`#eaf2fd`/`#eefaf8`/`#fff6df`/`#fff8e7` 等编码阶段/主题的底色）保留其色相，不要改成中性灰（盲评 4 张各 −0.5，丢失阶段语义与暖冷平衡）；强调色用「左侧 accent bar（5px 宽、rx=2、`stroke=none`）」或「容器语义色描边」，不要替换面板底色；不要为凑色相家族数引入图例之外的色相（盲评判为与图例语义冲突）。
32. **内部图元描边走 token（图表/张量/芯片/表格/代码）**：`bars`/`grouped_bars`/`curve`/`vec`/`slab`/`box3d`/`chip_row`/`dot_row`/`tokens`/`table`/`code`/`wave`/`heatmap`/`badge` 的内部描边不再硬编码深墨，统一走 `图元.属性` token；`topconf` 档下柱状图平涂无描边、坐标轴 `#94a3b8` 1.0、3D 张量块/向量条 `#94a3b8` 0.8–0.9、芯片 `#cbd5e1` 0.8、表格/代码 `#e2e8f0`（盲评 5 张各 +1.0–1.5）；需要深墨描边时用 `style bars.stroke=#111827 bars.sw=0.6` 显式覆盖，而不是改引擎。
34. **内部图元文字走 token，且字号不低于 1.0%W**：图表刻度/数值、热图轴标签、表格单元格、张量/向量/芯片标签的颜色与字号统一走 `图元.属性` token（`bars.value_color`、`heatmap.cell_ink`、`code.keyword_color`、`vec.label_size`、`slab.label_size`、`box3d.label_size` 等），`topconf` 档下文字色跟随 `ink`/`muted`（`style ink=#0f172a` 会一并传播）；生成图内部文字中位字号 ≥ 1.0%W（`style-audit` `internalTextScale`），`topconf` 档内部标签字号统一 12（五级字号表的最小一级），且标签宽度不得超出所在槽位（`labelFit`：`grouped_bars` 组标签槽、`heatmap` 列宽、`table` 列宽、`chip_row`/`tokens` 芯片宽、`bars dir=h` 的 `label_w`）。
33. **同一信息只出现一次（去重）**：同一公式（`math`）、同一组短 `chip_row` 标签、同一图例项不得在图内出现两次；`table` 不要逐格复制 `bars`/`grouped_bars`/`curve` 的数值，改为聚合/排名/差值等新视角（如 Mean Acc + Rank）；图例只放一处（`style-audit` `dupContent` 会统计 `chip_row` 重复、公式重复、表格与图表数值重复）。
35. **数据图是等高子图网格，不是流程图**：`canvas figure=data` 的 ablation / benchmark 图把结果表还给 LaTeX（主图不放汇总表），剩下的 2–3 个统计图排成等高对齐的 `(a)(b)(c)` 子图网格——同一 y、同一高度、同一坐标轴字号，共享图例放顶部（可配一条虚线分隔），**禁止用流程箭头把统计图表串成流水线**（那是 BI 看板味）。`style-audit`：`dataFigureArrows` 必须为 0；`equalPanels` 对 `figure=data` 豁免（等高子图是正确做法）；`(a)(b)(c)` 子图标签计入 `stepBadges`；数据图豁免 `artifacts`（真实数据就是它的具体对象）。
36. **核心模块视觉加权 + 消除大块无效留白**：多阶段架构图必须有一个视觉锚点——核心创新阶段标题放大 ≥1.15×（或改强调色），其余阶段标题降级；**不要用单侧粗色条做加权**（见第 40 条）。面板/容器内不得出现大块无效留白（内容停在面板 60% 宽、或容器内部两个内容簇之间出现 >12% 宽的空洞）。`style-audit`：`coreWeight` 必须为 1，`panelSlack`、`emptyGap` 必须为 0。
37. **同一组胶囊/矩阵的几何一致 + 极简方向提示**：同一张图里同一语义的 `chip_row` 用同一 `w/h/gap/size`（跨栏对比时三栏胶囊必须等宽等高同间距，矩阵也同尺寸）；注意力矩阵上方加极简 `Key →` / `Query ↓` 方向提示（16px 次要色），不要用整句说明，也不要在矩阵下方再写一遍「query rows · key cols」。
38. **胶囊内边距与容器对称边距**：胶囊/芯片内部水平留白 `paddingX = (w − 最长文字宽)/2 ≥ max(0.25×字号, 6px)`（文字不贴边）；一组并排胶囊在父容器内、且该行独占一行并定义容器内容跨度时，左右外边距差 `|左边距 − 右边距| ≤ 4px`（不居中就是排版事故）。`style-audit`：`chipPadding`、`chipSymmetry` 必须为 0。注意 `canvas snap=4` 会把 `w` 与 `x` 吸附到 4 的倍数，写宽度时按吸附后的值算（例如 `w=62` 实际渲染 64）。
39. **低收益轮次熔断**：每轮结束跑 `python scripts/round_yield.py <before_png_dir> <after_png_dir>`；若 ≥70% 的图逐像素一致且其余图改动 <2%，判定 `LOW-YIELD (RSI micro-tuning)`——下一轮禁止再调 ±1px 字号/间距，必须换结构（体裁 / 主次层次 / 留白 / 容器几何）。
40. **禁止网页卡片风装饰色条（单侧粗竖条 / 标题下粗色块下划线）**：贴着面板/卡片左边缘的 2–6px 彩色竖条（Notion Callout / Bootstrap Alert 的 `border-left` 语言）、卡片内缩的左侧竖条、文本块左侧竖条，以及标题正下方 `h≥3` 的粗色块下划线，在学术主图里一律显得廉价、像后台看板。层级改用**克制的面色分层**：阶段面板 = 极浅底色（低饱和 tint）+ 四边均匀细边框（0.6–0.8px 同色系深一档灰彩）；分类节点/小卡片 = 浅底 + 同色细边框，或用**标题颜色 / 小圆点 / 编号徽章**编码类别；输入/输出文本块 = 柔和浅底 + 均匀细实线框。`style-audit`：`noWebCardAccent` 必须为 0；代码 diff 行标（`rect ... semantic=diff_marker`）是语义标记，显式豁免。
41. **五级字号表 + 三级线宽表 + 学术字体栈**：一张图只允许五级字号 **12 / 16 / 20 / 24 / 28**（微标签 / 小字 / 正文 / 小节 / 标题），相邻两级差 ≥12%；结构描边只允许三级 **0.8 / 1.2 / 1.6**（细线 / 结构线 / 强调线），相邻两级差 ≥15%；字体只用学术字体栈（Arial / Helvetica / Times New Roman / SimSun / sans-serif / serif，公式用 Times New Roman）。`math` 上下标与 `illustration`/`icon` 内部派生字号/线宽不计入；`text`/`math` 的 `maxw` 自动缩字会向下吸附到字号表，不再产生 17.65 这类表外字号。`style-audit`：`typeLevels` ≤5、`typeMinRatio` ≥1.12、`typeOffScale` = 0、`strokeLevels` ≤3、`strokeMinRatio` ≥1.15、`strokeOffScale` = 0、`fontStack` = 0。
42. **导出卫生 + 位图白名单 + 溯源**：导出 SVG 自动清理未被引用的 `<filter>` / `<marker>` / `<linearGradient>` / `<radialGradient>` / `<clipPath>`（used == defined，引擎 `tidySvg` 在序列化末尾裁剪）；序列化数字统一舍入（几何/字号/描边/透明度 2 位小数，`scale()` 3 位），消除 `15.600000000000001`、`9.984000000000002` 这类浮点尾巴。**位图只允许真实证据**（扩散噪声图、生成样例、频谱图、点云、特征图、OS 截图、真实驾驶帧）：用 `asset ... semantic=<槽位语义>`（引擎映射为 `data-semantic="asset_thumbnail|asset_data|asset_logo"`），并配细边框（同 bbox 的描边 rect）、不放大（自然分辨率 ≥ 显示尺寸）、不拉伸、面积 ≤ 25% 画布，且该位图字节的 sha256 必须在 `assets/cache/manifest.json` 有溯源记录（`bitmapUnprovenanced` = 0、`bitmapSemanticMismatch` = 0）；合成/生成或检索回来的示意位图必须在图内显式标注 `synthetic` / `placeholder`（`bitmapSyntheticUnlabeled` = 0）。UI 框、图标、坐标轴、热力图、箭头与文字必须保持纯矢量（引擎对 `cols*rows>256` 的密集热力图自动栅格化的 `<image data-prim="heatmap">` 属于数据驱动生成，不在白名单检查内）。`style-audit`：`defsUnused` = 0、`floatNoise` = 0、`bitmapWhitelist` = 0（生成图）。
43. **放大呼出与状态徽章走原语**：局部放大用 `zoom_callout`（源框 `x y w h` + 目标面板 `tx ty tw th` + 两条发散连线 + 可选 `label=`），目标面板面积须 ≥1.5× 源框、≥80×60、不与源框重叠；细节内容直接放在目标面板内（面板底色默认取描边色的 92% 浅 tint，可 `fill=` 覆盖）。状态/属性用 `status_badge`（`status=ok|fail|warn|info|frozen|train|ours|new|neutral` 决定粉彩底 + 状态墨色 + 前置图标；`text=` ≤18 字符；`size=` 吸附到 12/16/20/24/28；药丸高默认 `size+8`）。两者都是微标签原语：不要用 `rect`+`text`+`line` 手拼放大框或状态胶囊，也不要把状态写成整句。`style-audit`：`zoomCallout` = 0（违规数）、`statusBadge` = 0（违规数）、`statusBadges` ≤6。
44. **三路 Asset 回填层（槽位声明 → provider → 缓存 → 溯源）**：`.sema` 里只声明槽位（`asset id=... x= y= w= h= semantic=<槽位语义> ...`，不写 `src`），由 `node bin/asset-backfill.mjs backfill <file.sema> [--online]` 解析并回填 `src="assets/cache/<sha256>.<ext>"`。三条路由：① `photo_sample` / `teaser_sample` → **imagegen**（提示词强制 `no text, no labels, clean academic figure style`，固定 `seed`，输出 ≥ 显示尺寸 2× 的 PNG，`is_synthetic: true`）；② `data_bitmap`（`kind=noise_map|spectrogram|waveform|point_cloud|feature_map`）→ **python**（离线 `scripts/asset_gen.py`，numpy/scipy/matplotlib，固定 seed，2×–3× PNG，配色对齐画布色板，`is_synthetic: true`）；③ `logo` / `icon` / `illustration` → **registry**（`query="iconify:lucide:database"` / `"simpleicons:pytorch"` / `"undraw:<slug>"`，入库前 `sanitizeSvg` 剥离 `<script>`/事件处理器/外链/嵌套 `<image>`、规范 `viewBox` 与宽高、内部 `<defs>` ID 加唯一前缀、可按 `color=` 重写 `currentColor`/fill，`is_synthetic: false`，保留 `license` 与 `source_url`）。所有资产落盘 `assets/cache/<sha256>.<ext>`，`assets/cache/manifest.json` 记录 `id`、`semantic`、`provider`、`query_or_prompt`、`source_url`、`seed`、`license`、`width`、`height`、`sha256`、`is_synthetic`（另含 `file`、`mime`）。**CI / `npm test` / `qa_gate` / `regression_gate` 默认 offline-only**：只读本地缓存，缓存缺失时显式报错并提示先跑 `backfill --online`；`node bin/asset-backfill.mjs verify` 校验 manifest 字段、文件存在、sha256 与尺寸。含位图/图标槽位的图必须同时产出「纯矢量占位版（无 `src`，引擎渲染虚线占位框）vs 三路回填版」对照。

45. **Planner 拓扑决策层 + 反模板门禁（Round 30）**：写生成图 `.sema` 之前必须先选定拓扑原型并在头部注释声明 `# topology: <原型> — <理由 ≥12 字>`（`node bin/topology-plan.mjs list` 查看，`check <file.sema>` 校验）。五种方法原型：`dual-line-dataflow`（双线/多面板数据流：≥2 条并行轨道）、`branch-converge`（并行分支汇聚 + 机制对齐：同源 ≥2 分支且 ≥2 汇入同一目标，或 ≥2 条并行分支列）、`running-example`（中心运行示例贯穿 ≥2 阶段：同一示例值在相距 ≥18%H 处重复出现）、`closed-loop`（闭环反馈：一条箭头从后段回到前段）、`zoom-multiscale`（局部放大：≥1 个 `zoom_callout`）；数据图用 `subplot-grid`。**禁止跨论文复用「1/2/3 顶栏三栏 + 水平虚线分割 + 底部杂项堆砌」模板**（`templateThreeCol`）：3 个同排面板 + 顶栏 1/2/3 徽章 + 面板下方全宽水平虚线 + 底部 ≥3 类无连线杂项即命中。**禁止装饰性组件**：`labels=1..n` 编号点阵或无标签悬浮点阵（`decorativeDotRow`）、默认琥珀色 `slab` 悬浮在面板外且无连线（`genericSlab`）、`✓ single GPU` / `💡 trainable` / `✓ 15 tasks` / `end-to-end` / `zero-shot` / `extensible …` / `sandboxed …` 这类宣传胶囊（`genericBadge`）、底部平铺 ≥3 条孤立公式（`orphanFormula`）。**数据流驱动与视觉完整性**：每个核心模块/子图/公式/位图锚点必须通过连线、括号、分组或共享图例体现输入输出与因果；公式放进它描述的模块面板内或用箭头指向，不要做「方法小抄」。`style-audit`：`topologyPlan` = 0、`topologyFit` = 0、`templateThreeCol` = 0、`decorativeDotRow` = 0、`genericSlab` = 0、`genericBadge` = 0、`orphanFormula` = 0。

46. **Planner 证据清单层 + 数值溯源门禁（Round 31）**：写生成图 `.sema` 之前，先从论文 Abstract+Method 提取证据清单并在头部注释声明 `# evidence: modules=<m1>|<m2>|<m3>; examples=<e1>|<e2>; numbers=<n1>|<n2>; illustrative=<i1>; abbr=ABBR=全称`（`~` 前缀表示有意省略；`node bin/topology-plan.mjs evidence <file.sema>` 校验）。**关键模块**：≥3 个来自 Method 的核心模块/子图，必须真的画进图里（`evidenceCoverage`），漏画关键模块（如 π0 的 Internet pre-training / 多构型输出、MegaBlocks 的 per-token Expert Indices）比多画次要公式更严重。**具体示例**：≥1 个论文里的真实示例/数据集/数值（`examples=`），机制/系统论文优先用论文自己的运行示例。**数值溯源**：图中有 `bars`/`grouped_bars`/`table`/`heatmap`/`curve` 等数值数据图元时，必须声明 `numbers=`（来自论文正文的数值）或 `illustrative=`（示意值，必须点名并出现在图中，`illustrativeUnlabeled`）；禁止自造无来源数值（如凭空写 Elo 1042/1088、length 42/88、数据混合 9.1/10.6/79.7）冒充论文结果；示意标注放在元数据层（`# evidence: illustrative=…`），图内不加「示意/illustrative」免责文字（`disclaimers` 门禁）。**未解释缩写**：同一面板/放大目标内 ≥4 个或全图 ≥8 个未展开的全大写缩写（`abbrUnexplained`）须在图中给出全称（`BCSR (Block Compressed Sparse Row)`）或用 `abbr=ABBR=全称` 声明且全称出现在图中；标准缩写表（LLM/GPU/VAE/MoE/BCSR/SDD 等）豁免。`style-audit`：`evidencePlan` = 0、`evidenceCoverage` = 0、`numberProvenance` = 0、`illustrativeUnlabeled` = 0、`abbrUnexplained` = 0。

47. **布局连通性门禁（Round 32）**：`figure=method` 生成图里，**含数据图元（`bars`/`grouped_bars`/`table`/`heatmap`/`curve`）的面板/分区必须与主流程有连线/箭头相连**（`unwiredDataPanel` = 0）——禁止把 pass@1 结果柱状图、X2I 数据集柱状图、step rewards 柱状图这类「结果看板」悬浮在右下角/底部且不与任何模块连线；要么用箭头把它接入主流程（如从对应模块指向结果面板），要么把数值挂到它描述的模块面板内，要么删掉与论文方法无关的结果图表。**禁止断连行**（`disconnectedRows` = 0）：图被分成 ≥2 行面板（同 y ±8、等高 ±15%、每行 ≥2 个）时，行与行之间必须有连线/箭头（含 `zoom_callout` 源框→目标面板）；「顶栏 1..n 编号卡片 + 底栏卡片」两行互不相连即命中。迭代/闭环方法（MCTS*、RL 自训练、agent 遍历）必须画出回边/闭环，不得线性化成 1→2→3→4 单向流程。**示意数值**：`illustrative=` 声明的数值若图内无克制标注（如 `e.g.`）且非论文真实数值，只看图的 Critic 会判「无来源示意数值」；优先改用论文正文数值，确需示意时在图内加克制的 `e.g.` 角标（`disclaimers` 门禁只拦「示意/illustrative/非真实」这类免责句，不拦 `e.g.`）。`style-audit`：`unwiredDataPanel` = 0、`disconnectedRows` = 0。

48. **模块组合优先 + 公式过载门禁（Round 33）**：方法图应靠**模块组合、连接与层级嵌套**表达机制，而不是堆公式（标杆：Gated DeltaNet Figure 1 原图 0 公式——嵌套 block（H1/H2 外层块包含 MLP/SWA/Gated DeltaNet/Mamba2 内层块）+ 残差 ⊕ 连接 + 虚线 zoom_callout 展开 Block Design（Linear→Conv→L2→q,k；Linear→Conv→v；Linear→α,β；Gated Delta Rule→Norm→⊗ 输出门→Linear））。规则：① 公式只保留 1–2 条核心公式，并挂在它描述的模块面板内（不要平铺推导/并行形式）；② 用嵌套容器（外层 block 包含内层子模块）、残差/跳连/回边/门控路径、`zoom_callout` 展开表达层级与数据流；③ 同一列竖排 ≥4 条 `math` 即公式墙（`formulaWall`），`math` > 6 条且公式数 > 连线数（`line`+`path`+`zoom_callout`）即公式过载（`formulaOverload`）。`style-audit`：`formulaWall` = 0、`formulaOverload` = 0。

49. **分型风格（Round 34）**：模块组合 + 嵌套 + 连接是 **architecture / pipeline** 类主图的风格，不是万能模板——不同图类型按顶会惯例分别处理（用户 2026-12-29 反馈：「也不是一股脑全改成这种风格，该用这种风格采用，不同类型对应的不同，以顶会不同类型为准」）。生成图 `.sema` 头部必须写 `# figure-type: <类型>`，取 `architecture` / `pipeline` / `data` / `comparison` / `running-example` / `concept`：
   - `architecture`（架构/机制主图）：嵌套容器（外层 block 包含内层子模块）+ 残差/跳连/回边/门控路径 + `zoom_callout` 展开关键子模块；公式 ≤2 条挂在模块内（`formulaWall`/`formulaOverload` 只对此类与 `pipeline` 生效）。
   - `pipeline`（系统/流水线图）：≥3 个阶段容器 + 阶段间连接箭头 + 每阶段机制微图；同样适用公式门禁。
   - `data`（数据/实验图）：对齐子图网格（`(a) ` 子图标签）+ 真实数值数据图元（`bars`/`grouped_bars`/`heatmap`/`curve`/`table`）；不要流程箭头串联、不要嵌套模块 + zoom。
   - `comparison`（对比/分类图）：同行或同列对齐的比较容器（同 y ±8 或同 x ±8）+ 同一套微图与坐标尺度；不要嵌套模块 + zoom。
   - `running-example`（运行示例图）：同一示例值贯穿多阶段（跨 ≥18%H 重复出现），按步骤推进。
   - `concept`（概念图）：视觉隐喻（`illustration`/`asset`/`box3d`/`slab`）+ 文本；不要嵌套模块 + zoom。
   `style-audit`：`figureTypePlan` = 0（缺失/未知类型告警）、`figureTypeFit` = 1（声明的类型必须在布局里可见：architecture ≥1 嵌套容器 + ≥2 连接；pipeline ≥3 容器 + ≥2 连接；data ≥2 数据图元或 ≥2 `(a) ` 子图标签；comparison ≥2 容器同行 y±8 或同列 x±8；running-example 同一示例值跨 ≥18%H；concept ≥1 视觉隐喻产物 + 文本）、`styleTypeMismatch` = 0（data/comparison/concept 被套上 ≥2 嵌套容器 + `zoom_callout` 即告警）。

50. **模型模块内部架构 + 面板级连通（Round 35）**：神经网络模型块（Transformer / Encoder / Decoder / Latent Transformer / LLM / Actor / Critic / Planner / Memory / Retriever 等）**必须画出内部子模块架构**，不能用一个文字块代替（用户 2026-12-29 反馈：「把生成图中神经网络模型的内部模块架构图画出来而不是单纯一个文本块」）：在模型块容器内画嵌套子模块（`self-attention` / `cross-attention` / `MLP` / 位置编码 / 残差 ⊕ / 卷积 stem / 投影 等嵌套 `rect` 或 `illustration`），参考 Whisper Figure 1（Encoder = 2×Conv1D+GELU → 正弦位置编码 → N×[self-attention + MLP]；Decoder = 学习位置编码 → N×[self-attention + cross-attention + MLP] → next-token prediction）与 BLT Figure 2（Local Encoder / Latent Transformer / Local Decoder 嵌套模块 + cross-attn 连接）。`style-audit`：`hollowModule` = 0（面积 ≥1.2% 画布的容器，标题匹配模型关键词且内部既无嵌套容器（≥0.3% 画布）也无结构图元 → 告警；MLP / Linear / Attention 等原子操作、Policy Gradient / Loss 等目标块、以及 <1.2% 的小块不检查）。**面板级连通**：每个顶层容器（≥2% 画布）都必须被至少一条连线/箭头（`line`/`path`/`zoom_callout`）触及，`floatingPanel` = 0（悬浮面板要么用箭头接入数据流，要么合并进被连线的主面板）。**无标签矩阵**：`illustration kind=matrix` 且 size ≥ 80 时必须在左侧或下方 24px 内给出行/列标签（如 `18` / `wrong`），`unlabeledMatrix` = 0（无标签的 3×3/4×4 矩阵是装饰）。底栏面板不要复述顶栏卡片内容（重复清单在 Conciseness 扣分）。
51. **参考图驱动生成（Round 36）**：给定内容 → 自动检索同类型顶会参考图 → 按参考图骨架生成，而不是凭空排版（用户 2026-12-29 08:48 UTC 反馈：「复刻原图然后学习原图的风格、排版、样式、组件、组合等等，当前直接生成的还是太丑了，而且要有参考能力比如给定要生成的内容，自动检索相似类型顶会参考图，然后严格按照参考图生成」）。流程：① `refpick.mjs` 从随包 45 张顶会图集（`skills/semagram-figure/references/venue-catalog.json`）检索同 pattern 的参考图；② `node bin/refgen.mjs --content content.json [--type architecture] --out fig.sema`：按内容面板数把参考图骨架（`references/venue-skeletons.json` 的归一化面板几何 / 栏数 / 宽高比 / 色系 / 正文字号）拟合到画布（bbox 归一化，保留参考图的相对面板比例与沟槽），输出面板框、阶段徽章、模块卡片（可嵌套 `sub` 子块）、数据面板与沿沟槽走的网格邻接箭头，并在头部写 `# reference: <atlas id> — <为何该参考图贴合本内容>`；③ 生成者只填充/细化内容（模块内部子块、残差、公式、真实示例/数值），**不改面板几何**。门禁（`style-audit` 7l 段）：`referencePlan`（必须有 `# reference: <id> — <理由 ≥8 字>`，id 必须在 `venue-skeletons.json` 中；早于 Round 36 的冻结图用 `# reference: legacy — …` 显式标注）、`referenceFit`（栏数 ±1、面板数 ±2、面板归一化几何 IoU ≥0.35、宽高比 ±0.4（或与 clamp 到 [1.3,1.8] 的参考一致）、≥1 色系重合、中位字号 ±0.5%W）。参考图只学版式/配色/字号/组件组合，不复制其文字、图标与数据。
52. **引擎图元保真：对比原图/参考图修引擎缺陷（Round 37）**：用户 2026-12-29 13:37 UTC 反馈「生成的与原图和参考图都差远了，请检查对比修复引擎存在的问题」。做法：把「原图 / 参考图 / 生成图」逐项对比（节点形状、描边墨色、分类色、箭头、跨度标注、token 字形、矩阵/热图、图例、子图说明），差在引擎能力就**通用修引擎**（禁止单图打补丁），差在排版就重排。本轮定位并修复的引擎级缺陷：① `brace` 只认老写法 `x/y/dir/w/h`——按跨度写的 `brace x1=.. x2=.. y=..` / `x=.. y1=.. y2=..` 不报错却画到 (0,0)（画布左缘出现巨型括号），顶会图最常见的「跨度 + 标签」标注根本画不出来；现支持横向 `x1/x2/y`（`side=top|bottom`）与竖向 `x/y1/y2`（`side=left|right`）+ `depth`（别名 `size`）+ `label/label_size/label_rot`，老写法字节稳定。② `illustration kind=render_grid` 画的是圆角 App 图标（彩色格子 + 9 种白色卡通形状），与「渲染小图网格」语义相反（r28–r36 多张图在用）；现重写为软渐变缩略图网格（天空带 + 低透明度太阳 + 地平线山形 + 深色前景 + 细白缝，`n=2..4` / `cols` / `rows`，每格 `data-tile="1"`）。③ `tokens` 在 topconf 下是无描边圆角胶囊（网页 chip 味），而原图/参考图的 token 是**墨色细描边方形字形**，`vec` 描边还是浅灰 `#94a3b8`；现新增 `tokens.rx` token，topconf 改 `tokens.stroke=#111827 sw=1.1 rx=2`、`vec.stroke=#111827 sw=1`，`chip_row` 保留圆角胶囊（状态/标签），`tokens` 专画 token 序列。④ `heatmap` 默认 `gap=1` 在 1240px 下几乎无缝，格子糊成色块，且没有单元格描边 API；现 topconf `gap=2 cell_rx=1.5`，新增 `cell_stroke=`/`cell_sw=`（token `heatmap.cell_stroke/cell_sw`）。⑤ topconf 默认 `arrow.size=6`（随 sw 1.2 只有 7.2px 头），顶会原图箭头是约 10–12px 实心三角；现 topconf `arrow.size=9`（legacy 保持 6，19 张复刻基线字节稳定）。⑥ 缺 `legend` 原语：参考图（HD03 / ShowUI 原图等）顶部或底部都有图例行，生成图只能重复标签；现新增 `legend x= y= items="Visual token,Textual token" colors="#d9f2d0,#fde68a" [dir=row|col] [shape=swatch|line|dot] [size=] [swatch=] [gap=] [item_gap=] [lh=] [stroke=] [sw=]`，SVG + PPTX 原生 + geometry/_elements 原子。⑦ `op sym="x"` 渲染小写 x，现 `x/X/*` 归一化为 `×`（变量 x 的圆形节点用 `circle` + `math`）。生成图写法约定：token 序列用 `tokens`/`vec`（方形墨边）；跨度标注用 `brace x1=.. x2=.. y=.. label=..`；图例用 `legend`；注意力掩码/矩阵用 `heatmap`（有值给 `values=` + `cell_labels=1`）；样本/截图用 `render_grid`；变量节点用 `circle` + `math`。示范：按此重做三张挑战图 `docs/validation/challenge/r37_{sd3,showui,medusa}.sema`（药丸节点 + 墨色描边 + 粉/绿/淡紫分类色 + 细黑箭头 + 花括号标签 + token 方形字形矩阵 + 图例 + `(a)/(b)` 子图说明，分别照 HD03 / P01 / HD04 骨架，`referenceFit=1`，style-audit 0 告警、qa_gate PASS、verify PASS）。

## 1. 画布与网格

- 宽高比 1.3–1.8（双栏 1160×640–760、单栏 900×560–680）；只有 3 列并排且内容极密时才用 2.0–2.5。**不要做 2.5–3.5 的扁长条**（元素被压扁、字号相对变小）。
- 画布统一 `bg=#ffffff font=arial snap=4`；几何坐标落在 4px 网格上（`snap=4` 自动吸附，文字锚点手动对齐到 4px）。
- 外边距 2.5–4%W（900px 下 24–36px）；面板间距 1.8–2.5%W；面板内边距 1.5–2%W。
- 非白像素占比 ≥0.50（密集类 ≥0.60）；每图 2–4 个面板、6–20 个微图/插图、2–4 类真实产物、1–3 个示例输入/输出。

## 2. 字号层级（按画布宽 %W）

| 角色 | 字号（五级表） | 字重 | 颜色 |
| --- | --- | --- | --- |
| 标题（面板/阶段名） | 28（或 24） | 700 | `#111827` |
| 小节（核心阶段名） | 24 | 700 | `#111827` |
| 正文（节点标签/说明） | 20（或 16） | 400–600 | `#111827` |
| 小字（轴标签/图例/注释） | 16 | 400 | `#475569` |
| 微标签（内部图元标签/刻度） | 12 | 400–600 | `#475569` |

- 不设「图标题」级别（图内不写标题）；面板标题/正文比 ≥1.15；字号只能取 **12 / 16 / 20 / 24 / 28** 五级（`style-audit` 的 `typeLevels` ≤5、`typeOffScale` = 0）。
- 中位字号 ≥1.4%W（`style-audit` 的 `textScale`）；旧阈值 1.0–1.15%W 只挡「过小」，顶会原图均值 1.87%W。
- 公式用 `math`，字号与同级正文一致；`math` 内部上下标字号不计入层级。
- 标签用名词短语，不写完整句子（`style-audit` 的 `prose` 检查）。

## 3. 颜色

- 墨色：主文字 `#111827`，次文字 `#334155`，弱文字 `#475569`（`style-audit` 不计入灰字统计）；描边 `#1e293b`（`sw=1.2–1.6`）或 `#cbd5e1`（`sw=1.0`，分隔线/虚线）。
- 粉彩平涂底（低饱和、高明度）：蓝 `#eaf4ff`、绿 `#e9f8ee`、黄 `#fff6df`、粉 `#fdeef2`、紫 `#f2eefc`、青 `#e6f7f7`；面板标题用 `title_style=text`（深色标题 + 可选 `accent=` 细下划线）或 `title_style=line`（顶部 3.5px 同色系强调线 + 深色标题），**不要高饱和标题条**（`title_style=bar` 仅保留兼容，仪表盘味）。
- 高饱和焦点/数据色（最多 2–3 个主色 + 1 个警示色）：青 `#0f766e`、蓝 `#1d4ed8`、琥珀 `#b45309`、玫红 `#be123c`；数据图用 2–4 个高饱和色 + 图例。
- 色系 1–3 个（蓝/绿/黄/粉/紫/青中选 2–3 个）+ 1 个警示色；同一语义跨面板不换色；面板底色与内部强调色同色系。
- 彩色圆点/色块必须配一行图例（`style-audit` 的 `dots` 检查：图例词含 subject/candidate/query/known/emerging/legend/dataset/method/baseline/ours/model，或圆点 24px 内放标签）；色盲安全：任意两个语义色在 protanopia/deuteranopia 下 ΔE ≥ 10（`geometry` 的 colorblind 检查）。
- 平均饱和度目标 0.15–0.30（teaser 可更高）；不要满屏高饱和。

## 4. 形状、线条与质感

- 面板：`panel style=paper`（平涂、无描边、直角、无阴影）或 `rx≤8` + `stroke=none`/细浅边；小元素 `rx=4–8`；pill/token `rx=4–6`。不要所有面板统一 `rx=16`。
- 线宽 3 级：**0.8**（分隔/虚线/内部细边/图表轴）、**1.2**（结构描边/节点/流程箭头）、**1.6**（强调线）。`style-audit` 的 `strokeLevels` ≤3、`strokeOffScale` = 0；`illustration`/`icon`/`math` 内部派生线宽不计入，`stroke="none"` 的元素跳过。
- 阴影：只给 1–2 个锚点（照片/3D 块/主插图），`shadow="2,3,6,0.12–0.18"`，光源统一左上；**面板默认无阴影**（`style-audit` 的 `panelShadow` 必须为 0）。
- 渐变：3D 块面、背景带、箭头用 `fill=c0->c1`（同色系浅→深）；每图 2–4 处，避免彩虹渐变；不要用高饱和渐变标题条。
- 3D/等距元素：张量/记忆/模块用 `box3d`/`slab` 或梯形 + 顶面/侧面双色；架构、pipeline、framework 类每图 ≥1 处。
- 真实产物：代码用 `code`（等宽、行号、语法着色），数据表用 `table`（表头 + 斑马行），照片/渲染/截图用 `asset`/`photo_frame`/`render_grid`，论文对象用 `illustration`（`pcap_stack`/`packet_dots`/`molecule`/`doc_stack`/`code_window`/`file_stack`/`matrix`/`point_cloud`/`waveform` 等）。
- 箭头统一 `arrow=end arrow_size=5 arrow_units=px`；主流程用 `line`/`path`，反馈回路用 `path` 曲线或折线；箭头标签直接用 `label="..."`（默认白底 halo，或 `label_bg=#ffffff` 圆角底），不要手写标签坐标。
- 序列/芯片用 `dot_row`（圆点序列，`active=` 高亮）与 `chip_row`（彩色芯片行），不要用 N 个 `circle`/`rect`+`text` 手拼；堆叠文件用 `illustration kind=file_stack`/`pcap_stack`/`doc_stack`，步骤编号用 `illustration kind=step_badge`。

## 5. 版式模式（六类，详见 `TOP_CONFERENCE_ANATOMY.md` §2）

- **Teaser（主视觉）**：2 个粉彩面板并排（如黄 `#fff6df` + 蓝 `#eaf4ff`），每面板一个搜索树/流程 + 大插图（机器人/书本/网络/文档，`illustration` 80–140px）+ 红/绿路径对比 + 图例；画布 1160×520–640；无图内标题。
- **Architecture（架构）**：2–3 列（输入/编码器 → 主干堆叠 → 输出/曲线），大热图/3D 块/矩阵作锚点，残差旁路，token 行，颜色图例；模块用平涂矩形/细边，不要嵌套白卡。
- **Framework（框架/系统）**：左输入示例（照片/文档插图/代码）→ 中间模块堆叠（平涂面板）→ 右输出/结果；大插图与示例输入是锚点。
- **Pipeline（流水线）**：左→右 3–5 阶段，每阶段上方阶段名，下方机制微图（`tokens`/`heatmap`/`curve`/`bars`/`vec`/`slab`/`graph`/`illustration`/`code`/`table`），阶段间 16–24px 箭头。
- **Conceptual（概念/对比）**：2–3 个不等宽粉彩面板，面板内同一套微图与同一坐标尺度；大矩阵/大热图作锚点；无图内标题/副标题。
- **Taxonomy（分类/综述）**：根在左/上，2–3 层，同级等距，正交折线或 `edge`；中心徽章/大圆/2×2 象限作锚点。
- 每张图至少 2 个机制微图（`heatmap`/`curve`/`bars`/`tokens`/`vec`/`slab`/`graph`/`illustration`/`icon`），不要用纯文本框堆砌（`figure-audit` 的 `micro` 检查）。

## 6. 复杂度预算（`verify` 的 `complexity` 门）

- 图元总数 ≤ 1500，单一类型 ≤ 800，SVG ≤ 1.5MB。
- 密集热力图（`cols*rows > 256` 且 `gap=0 rx=0`）由引擎自动栅格化为一张 `<image>`；稀疏热力图保留逐格 `rect`。
- 照片/插图/纹理/logo 用 `asset`（1:1 无损 PNG）；热力图/矩阵/图表必须用图元；程序化插图用 `illustration` 原子。

## 7. Critic 清单（出图后逐项跑）

1. `node skills/semagram-figure/scripts/verify.mjs <sema> --design --strict --geometry --outdir .tmp/<name>`：detail-audit、geometry、complexity 全过。
2. `node skills/semagram-figure/scripts/style-audit.mjs <sema>`：0 告警（只传 `.sema` 时自动编译临时 SVG 跑 SVG 级检查：字号/线宽/圆角种类、近失对齐、灰字、prose、panels、dashed、dots 图例；仪表盘味：`headerBars`、`cardGrid`、`hues`、`flowArrows`、`whiteCards`、`dashedZones`、`stepBadges`、`artifacts`、`genericIcons`、`placeholderTokens`、`shadowDensity`、`rxUniformity`、`pastelArea`、`satArea`；round 13 论文图风格：`figureTitle`、`subtitle`、`venueBadge`、`panelShadow`、`panelRxUniform`、`iconTiles`、`genericLabels`、`textScale`、`mediaArtifacts`；round 13b：`nativeCode`、`pseudoMath`、`disclaimers`、`aspectRatio`、`equalPanels`；round 13c：`mathLeak`；round 14 Method Figure：`codeBlocks`、`resultTables`、`lossCurves`、`cartoonIcons`、`panelArea`、`overflow`、`dupContent`、`tightSymbols`；round 23 结构：`dataFigureArrows`、`panelSlack`、`emptyGap`、`coreWeight`、`subplotLabels`；round 24 胶囊几何：`chipPadding`、`chipSymmetry`；round 25 去网页卡片风：`noWebCardAccent`；round 26 字号/线宽/字体栈：`typeLevels`、`typeMinRatio`、`typeOffScale`、`strokeLevels`、`strokeMinRatio`、`strokeOffScale`、`fontStack`；round 27 导出卫生与位图白名单：`defsUnused`、`floatNoise`、`bitmapWhitelist`；round 28 高阶原语：`zoomCallout`、`statusBadge`、`statusBadges`；round 29 三路 Asset 回填与溯源：`bitmapUnprovenanced`、`bitmapSemanticMismatch`、`bitmapSyntheticUnlabeled`；round 30 拓扑决策与反模板：`topologyPlan`、`topologyFit`、`templateThreeCol`、`decorativeDotRow`、`genericSlab`、`genericBadge`、`orphanFormula`；round 31 证据清单与溯源：`evidencePlan`、`evidenceCoverage`、`numberProvenance`、`illustrativeUnlabeled`、`abbrUnexplained`；round 32 布局连通性：`unwiredDataPanel`、`disconnectedRows`；round 33 公式过载：`formulaWall`、`formulaOverload`；round 34 分型风格：`figureTypePlan`、`figureTypeFit`、`styleTypeMismatch`；round 35 模型模块内部架构与面板级连通：`hollowModule`、`floatingPanel`、`unlabeledMatrix`；round 36 参考图驱动：`referencePlan`、`referenceFit`）。
3. 渲染 PNG 用 `read` 直接看图，对照 §0 硬规则与 `TOP_CONFERENCE_ANATOMY.md` §5 检查清单：无图内标题、面板平涂、无图标贴片、真实产物、字号、锚点大小、粉彩面板、密度、阴影/渐变/3D、标签碰撞、箭头方向，至少 3 轮。
4. 记录每轮改动与审计拦截项，写进 `_report.md` 的 gap 清单。
5. 轮次收益：`python scripts/round_yield.py <before_png_dir> <after_png_dir>`——`LOW-YIELD` 时下一轮必须换结构，不许继续 ±1px 微调。
6. 引擎图元保真自查（Round 37）：token 序列是否用方形墨边字形（`tokens`/`vec`，不是无描边圆角胶囊）；跨度标注是否用 `brace x1=.. x2=.. y=.. label=..` / `brace x=.. y1=.. y2=.. label=..`；图例是否用 `legend`；`render_grid` 是否是小图网格（不是卡通图标）；热图是否有格缝/数值（`gap`/`cell_stroke`/`cell_labels=1`）；箭头是否够大（topconf 默认 `arrow.size=9`）；变量节点是否用 `circle` + `math`。
7. 对比原图 / 参考图逐项核对（节点形状、描边墨色、分类色、箭头、跨度标注、token 字形、矩阵、图例、子图说明）：差在引擎能力就通用修引擎并补测试；差在排版就按参考图骨架重排。
