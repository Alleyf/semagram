# pipeline_rag — Method Figure 重做（round 14）

## 1. 任务与交付

- 目标：按 `docs/GENERATION_GAP_ANALYSIS_R14.md` 的 4 个根因、round 14 硬规则 21–28 与逐张改造清单，把 RAG 流水线图从「技术海报/课程讲义」重做为「顶会论文 Method Figure」：只讲 4 阶段数据流与核心机制，删掉代码块、结果表、卡通插画与底部重复 summary strip。
- 依据：`docs/GENERATION_GAP_ANALYSIS_R14.md`、`docs/STYLE_GUIDE.md` §0（28 条硬规则）、`docs/TOP_CONFERENCE_ANATOMY.md`、`docs/DSL_SPEC.md`、`docs/ATOM_CATALOG.md`、`skills/semagram-figure/SKILL.md`，以及 `docs/gallery/` 同类顶会原图 P01 / P03 / F03 / HD11 / HD13。
- 交付（只改本任务文件）：
  - `docs/validation/generation/pipeline_rag.sema`
  - `docs/validation/generation/pipeline_rag.svg`
  - `docs/validation/generation/pipeline_rag_report.md`
- 分支：`gen/pipeline_rag-r14`（基于 `feat/round-13`，该分支已含 round 14 审计检查与 `canvas figure=method|data`）。未 push、未开 PR。

## 2. 最终门禁结果

命令：

```bash
node skills/semagram-figure/scripts/verify.mjs docs/validation/generation/pipeline_rag.sema \
  --design --strict --geometry --outdir .tmp_gen/pipeline_rag
node skills/semagram-figure/scripts/style-audit.mjs docs/validation/generation/pipeline_rag.sema
node skills/semagram-figure/scripts/compile.mjs docs/validation/generation/pipeline_rag.sema \
  -o docs/validation/generation/pipeline_rag.svg --png .tmp_gen/pipeline_rag/r5.png
```

| 门禁 | 结果 | 关键指标 |
| --- | --- | --- |
| `verify --design --strict --geometry` | **PASS** | compile ok（1240×728，lint 0）；pptx-audit valid（shapes=196，equations=8，Arial/Cambria Math）；detail-audit `micro=13 types=6 textBlocks=0 ratio=1.00 concrete=illustration/threeD/data/tokens/math`；geometry `overlap=0 crossings=0 obstacles=0 labels=0/0 contrast=4.96`，advisories 全 True；complexity `primitives=222 (text=117 rect=58 line=20 path=16 polygon=11) svg=34KB` |
| `style-audit` | **0 告警** | round 14：`codeBlocks=0`、`resultTables=0`、`lossCurves=0`、`cartoonIcons=0`、`panelArea=0.34`、`overflow=0`、`dupContent=0`、`tightSymbols=0`、`thickStrokes=0`；round 13：`figureTitle=0`、`subtitle=0`、`venueBadge=0`、`panelShadow=0`、`panelRxUniform=0`、`iconTiles=0`、`genericLabels=0`、`textScale=1.45`、`mediaArtifacts=2`；round 13b：`nativeCode=0`、`pseudoMath=0`、`disclaimers=0`、`aspectRatio=1.7`、`equalPanels=0`；round 13c：`mathLeak=0`；其余：`flowArrows=7`、`dashedZones=7`、`stepBadges=4`、`headerBars=0`、`cardGrid=0`、`whiteCards=0`、`pastelArea=0.35`、`satArea=0.014`、`whiteArea=0.63`、`medianTextPctW=1.29`（阈值 1.0）、`grayTextPct=0`、`inkStrokePct=100`、`fills=29`、`hueFamilies=3`、`saturatedHues=3`、`typeSizes=6`、`textColors=5`、`strokeWidths=1`、`radii=2`、`nearAlign=0`、`panels=2`、`saturatedPanels=0`、`shadowDensity=0`、`rxUniformity=0`、`bands=0`、`dots=0`、`prose=0` |
| geometry 详情 | 全通过 | coverage=0.451（whitespace=0.549）；alignment withinTolerance=0.957 / sharedEdgeFraction=0.612；palette chromatic=4；colorblind protanopia=0 / deuteranopia=0；obstacles=0 |
| PIL 像素（1240×728，每 2px 采样） | — | 非白占比 **0.398**；粉彩占比 **0.300**；高饱和占比 **0.043**（≤0.10）；暗部占比 0.027 |

说明：`verify` 末尾仍提示 `NOT delivery-ready: PowerPoint open test required`，因为任务指定门禁命令未带 `--open`；本次以 `--design --strict --geometry` 全通过为准，未做 PowerPoint 实开测试。未下调任何阈值、未伪造指标。

## 3. round 14 硬规则自检表

| # | 硬规则 | 本图落实 | 证据 |
| --- | --- | --- | --- |
| 1 | 主图只讲方法与创新，不做实验看板 | 删掉 2 个 `code` 伪代码块、`table`（Passage × Bi-encoder × Cross-encoder）、`curve`；`canvas figure=method`；图内只保留 4 阶段数据流、2 个热图、紧凑分数条、公式与真实示例 | `codeBlocks=0`、`resultTables=0`、`lossCurves=0` |
| 2 | 去卡通化 | 删掉 `doc_stack`/`file_stack`/`database`/`magnifier`/`robot`/`document`；改用 `box3d`（Dense encoder / Cross-encoder / Generator）、`slab`（Vector index）、`heatmap`×2、`vec`、`chip_row`、`step_badge`、极简几何节点 | `cartoonIcons=0`、`customIllustrations=4`（仅 step_badge）、`threeD=4` |
| 3 | 极细描边 | 面板/卡片/3D 块/坐标轴 `sw=0.8`（#334155），流程箭头 `sw=1.2`（#1e293b），虚线分隔 `sw=0.8`（#a3a3a3）；无粗黑描边；胶囊/分数条/图例色块 `stroke=none` | `thickStrokes=0`、`strokeWidths=1`、`inkStrokePct=100` |
| 4 | 计算图表达力，不靠大色块分区 | 白底 + 2 个粉彩面板（Retrieve 240×460、Rerank 432×460，合计 34.2% 画布）+ 对齐基准线 + 数据流箭头；4×4 bi-encoder 相似度热图（非对角）、3×3 cross-encoder token interaction 热图（非对角）、0–1.0 分数轴、3D 张量块、向量条、token 胶囊 | `panelArea=0.34`、`pastelArea=0.35`、`whiteArea=0.63`、geometry `whitespace=0.549` |
| 5 | 零溢出 | 所有面板内元素距面板边 ≥12px；标题/下划线 4px 间距；底部图例距画布下边缘 76px；无元素冲出面板或画布 | `overflow=0`、`nearAlign=0` |
| 6 | 不重复内容 | 删掉底部重复 query/answer 的 summary strip；query 只在 Query 阶段出现，答案只在 Generate 阶段出现；两个 `chip_row`（`q,[SEP],d` 与 `[1] WHO,[2] NEJM`）互不重复 | `dupContent=0` |
| 7 | 符号间距 | 所有公式关系符号两侧留空格：`s_i = \langle q, p_i \rangle`、`s_i = f_\theta(q, p_i)`、`C = \mathrm{top}_2(r)`、`y = G(q, C)`、`q \in \mathbb{R}^d`；文本 `Top-k = 4` | `tightSymbols=0` |
| 8 | 真实数据缩略图 | 真实 query「What causes persistent fever in adults?」；真实文档名 WHO Fever Guidelines / NEJM Dengue Review / CDC Influenza Summary / Lancet Typhoid Study；真实分数 0.91/0.88/0.42/0.19；真实答案「dengue is a common cause [1][2]」；两张非对角热图（bi-encoder 4×4、cross-encoder 3×3） | 图内示例文本与分数逐项对应；`genericLabels=0`、`placeholderTokens=0` |
| 9 | round 13/13b/13c 规则 | 无图内标题/副标题/venue 徽章；面板无阴影、无统一 rx=16；无图标贴片；中位字号 18px=1.45%W；2 类真实产物（heatmap×2）；无 `[native code]`、无伪 LaTeX、无免责批注；宽高比 1.70；面板不等宽；公式全部渲染（`mathLeak=0`）；无反馈回路；One-Example-Through-All；规范英文 + Arial + Cambria Math | `figureTitle=0`、`subtitle=0`、`venueBadge=0`、`panelShadow=0`、`panelRxUniform=0`、`iconTiles=0`、`textScale=1.45`、`mediaArtifacts=2`、`nativeCode=0`、`pseudoMath=0`、`disclaimers=0`、`aspectRatio=1.7`、`equalPanels=0`、`mathLeak=0` |

## 4. 生成过程（PaperBanana 式 Retriever → Planner → Stylist → Visualizer → Critic）

### 4.1 Retriever（参考原图）

目检 `docs/gallery/` 同类顶会原图：

- **P01**（DiffuPac，pipeline，NeurIPS 2024）：无图内标题；3 列不等宽 + 竖向虚线分隔；真实 pcap 堆、hex token、点序列；大锚点 BERT 框；流程箭头。
- **P03**（Track, Inpaint, Resplat，pipeline，NeurIPS 2025）：无图内标题；左输入示例 → 右方法流程；真实渲染图；编号徽章；细边浅底。
- **F03**（MMed-RAG，framework，ICLR 2025）：无图内标题；4 个编号面板 + 右侧流程列；平涂浅底 + 细边；真实医学图像；编号徽章；跨面板箭头；虚线分组。
- **HD11**（OpenSearch-VL，pipeline，NeurIPS 2026）：无图内标题；6 个编号面板；真实 Wikipedia 图、VQA 示例；虚线框；箭头；大字号；高信息密度。
- **HD13**（SkillFM，pipeline，ICLR 2027）：无图内标题；多阶段细虚线分组；张量/向量/矩阵几何；公式与数据流箭头；无底部实验看板。

记录：顶会 Method Figure 的共同语法是「无图内标题 + 白底/浅底细边 + 编号徽章 + 数据流箭头 + 张量/矩阵/向量几何 + 真实示例贯穿 + 图例」，**没有**底部结果表/柱状图/Loss 曲线/代码块。round 13 的 `pipeline_rag` 把 35%–45% 空间给了代码/表格/底部示例条，且用 7 个卡通插画和 53% 面积的面板底色，本轮逐项替换。

### 4.2 Planner（结构规划）

- 画布：**1240×728**（宽高比 1.70，1.3–1.8）。
- 模块：4 个阶段列（Query → Retrieve → Rerank → Generate），其中 **2 个粉彩面板**：Retrieve 240×460（19.4%W）、**Rerank 432×460（34.8%W，核心模块）**；Query（160 宽）与 Generate（208 宽）留在白底上，用竖向虚线与对齐基准线分区。面板总面积 309,120 / 902,720 = **34.2%**（≤35%）。
- 主流程：左→右 4 阶段；3 条跨阶段箭头（`q`、`top-k`、`ctx`，y=340，位于 48px 列间隙）；竖向虚线在箭头带（y=300–380）留缺口，避免标签压线。
- 核心计算模块（放大）：
  - Retrieve：4×4 bi-encoder 相似度热图（rows=queries `fever/dengue/flu/typhoid`，cols=passages `WHO/NEJM/CDC/Lancet`，非对角，值 0.47–0.86）+ `s_i = ⟨q, p_i⟩` + `Top-k = 4` + Vector index `slab` + `p_i = E(d_i)`。
  - Rerank：左列 cross-encoder 机制（`s_i = f_θ(q, p_i)`、`q [SEP] d` token 胶囊、Cross-encoder `box3d`、`top_2(s)`、3×3 token interaction 热图非对角）；右列紧凑分数条（WHO 0.91、NEJM 0.88、CDC 0.42、Lancet 0.19，Top-2 teal / dropped gray，虚线阈值 + 0–1.0 分数轴）+ `C = top_2(r)`。
- 真实数据缩略图/张量几何：2 张 `heatmap`（非对角）、1 个 `vec`、1 个 `slab`、3 个 `box3d`、2 个 `chip_row`、4 个 `step_badge`。
- 色系：雾蓝（bi-encoder / Retrieve）、暖橙（cross-encoder / Rerank）、青（cited / Top-2）、中性灰（dropped）+ 墨色；≤3 色系 + 1 个语义色；图例覆盖全部语义色。
- 字号 3 级：22（阶段标题）/ 18（正文·公式·示例·分数）/ 16（标签·图例）；数据微图 14（轴标签·注释）/ 12（热图轴标签）；中位 18px = 1.45%W。
- 留白：geometry whitespace=0.549（≥0.15）；面板内边距 ≥12px；底部图例距下边缘 76px。

### 4.3 Stylist（风格 token）

- 画布 `bg=#ffffff font=arial rect_rx=0 snap=4 figure=method`；所有坐标落在 4px 网格（`nearAlign=0`）。
- 面板：`panel ... style=paper fill=#eaf4ff|#fdf3e7 stroke=#334155 sw=0.8 rx=6`；无标题条、无阴影、无统一 rx=16。
- 阶段标题：`illustration kind=step_badge`（n=1..4，size=28，r=10；核心 Rerank 用 `#b45309`，其余 `#334155`）+ 22px 粗体标题；Rerank 标题下 4px 处 2px 暖橙强调线。
- 3D 块：`box3d`（`shadow=0`、`stroke=#334155 sw=0.8`、`label_size=14/16`）；`slab`（4 层蓝色张量板）。
- 热图：`heatmap` 4×4（`vmin=0.4 vmax=1`，蓝阶 `#eaf4ff→#1d4ed8`）与 3×3（`vmin=0 vmax=1`，橙阶 `#fff7ed→#b45309`），`label_size=12`，`gap=2`，`rx=0`。
- 分数条：`rect` 无描边，teal `#0f766e`（Top-2）/ 中性灰 `#d4d4d4`（dropped）；0–1.0 轴 `sw=0.8`。
- 箭头：`line ... stroke=#1e293b sw=1.2 arrow=end arrow_size=6/7 arrow_units=px`；跨阶段箭头带 `label="q|top-k|ctx" label_size=16 label_pos=above label_offset=8`（默认白 halo）。
- 配色：蓝 `#1d4ed8/#3b82f6/#60a5fa/#93c5fd`、暖橙 `#b45309/#fb923c/#f6c66a`、青 `#0f766e`、中性 `#111827/#334155/#475569/#a3a3a3/#d4d4d4`；无高饱和标题条、无渐变滥用。

### 4.4 Critic（看图迭代，5 轮渲染）

- **轮 1（r1，重写首稿）**：从零重写 `.sema`：4 阶段 + 2 个粉彩面板（Retrieve/Rerank）+ 白底 Query/Generate；删掉全部 `code`/`table`/`doc_stack`/`file_stack`/`database`/`magnifier`/`robot`/`document` 与底部 summary strip；新增 4×4 非对角 bi-encoder 热图、3×3 非对角 cross-encoder token interaction 热图、紧凑分数条 + 0–1.0 轴、3 个 `box3d`、1 个 `slab`、2 个 `chip_row`、4 个 `step_badge`、图例。
  - `verify --design --strict --geometry`：**PASS**；`style-audit`：**0 告警**（round 14 全部指标达标）。
  - 目检发现：`top-k` / `ctx` 箭头标签压在竖向虚线上（白 halo 遮断虚线）；图例距面板 92px 偏远；`Top-2 kept` 与 NEJM 分数条仅约 4px。
- **轮 2（r2，虚线缺口 + 间距）**：
  - 3 条竖向虚线在箭头带 y=300–380 断开为 6 段，箭头与标签落在缺口内；`Top-2 kept` 上移、cut line 下移到 y=292、`dropped` 下移到 y=314；图例上移到 y=644；`token interaction` 标签贴近热图。
  - 目检：箭头标签不再压线；但画布 760 偏高、底部留白 100px 偏空。
- **轮 3（r3，收紧画布）**：
  - 画布 1240×760 → **1240×728**；面板高 480 → 460（panelArea 0.34）；虚线 y2=572；图例移到 y=636；Generate 公式 y=548；`C = top_2(r)` y=520。
  - 目检：整体重心更集中；`Top-2 kept` 与 NEJM 条仍略紧。
- **轮 4（r4，分数区呼吸感）**：
  - cut line y=296、`Top-2 kept` y=286、`dropped` y=318；CDC/Lancet 两行与 0–1.0 轴整体下移 4px；`C = top_2(r)` y=524。
  - 目检：`Top-2 kept` 与 NEJM 条、虚线间距均 ≥7px；但 Cross-encoder `box3d` 右侧面（x=706）与 `Top-2 kept`（x=708）仅 2px。
- **轮 5（r5，右列让位）**：
  - Rerank 右列整体右移 8px（x=708 → 716）；分数轴改为 716–900（184px=1.0，刻度 716/808/900）；分数条宽 168/162/76/36；`C = top_2(r)` x=716。
  - 目检：`box3d` 侧面与 `Top-2 kept` 留 10px；分数条与 0/0.5/1.0 刻度对齐；终检 `verify` **PASS**、`style-audit` **0 告警**、geometry advisories 全 True。

### 4.5 审计拦截项汇总

| 轮次 | 拦截/发现项 | 原因 | 处理 |
| --- | --- | --- | --- |
| 1 | `style-audit` 0 告警（round 14 全部指标一次达标） | 重写时直接按 round 14 规则设计：2 面板 34.2%、无 code/table/curve、无卡通、细描边、无重复、无溢出 | 保留 |
| 1 | 目检：`top-k` / `ctx` 标签压竖向虚线 | 标签居中在 48px 列间隙中点，恰好落在虚线 x=500/980 上，白 halo 遮断虚线 | 虚线在 y=300–380 断开，箭头与标签落在缺口内 |
| 1 | 目检：`Top-2 kept` 距 NEJM 条仅约 4px | NEJM 条 y=254–264，`Top-2 kept` 基线 y=282（文字顶约 268） | 轮 2 下移 cut line 到 292；轮 4 再整体下移 4px 到 296/286 |
| 2 | 目检：画布 760 底部留白 100px 偏空 | 面板高 480 + 图例 y=644 | 画布收紧到 728、面板高 460、图例 y=636 |
| 4 | 目检：Cross-encoder `box3d` 侧面距 `Top-2 kept` 仅 2px | 右列 x=708，box3d x=570 w=128 depth=8 → 侧面到 706 | 右列右移到 x=716，轴/条/公式同步右移 |
| 5 | 终检 | — | `verify` PASS、`style-audit` 0 告警、geometry 全 True |

## 5. 审美自评

- **优点**：
  - 第一眼是「论文 Method Figure」而不是技术海报：无图内标题/副标题/venue 徽章；白底 + 2 个浅色细边面板（Retrieve/Rerank）+ 4 个编号阶段 + 数据流箭头；没有底部结果表/柱状图/Loss 曲线/代码块/卡通插画。
  - 信息分工正确：主图只讲 4 阶段数据流与核心机制（bi-encoder 相似度热图、cross-encoder token interaction 热图、重排分数条与阈值、grounded answer），实验/实现细节留给正文与 Appendix。
  - 计算图表达力：2 张非对角热图（4×4 与 3×3）、3 个 3D 张量块（Dense encoder / Cross-encoder / Generator）、1 个 2.5D 张量板（Vector index）、向量条、token 胶囊、0–1.0 分数轴；不是纯文本框堆砌。
  - 真实示例贯穿：query → 4 篇真实文档 → 双分数（bi-encoder 热图 + cross-encoder 分数条）→ Top-2 → 带引用答案，前后自洽（0.91/0.88 对应 WHO/NEJM，答案引用 [1][2]）。
  - 极细描边与克制配色：结构描边 0.8px / 箭头 1.2px；蓝/暖橙/青 3 个色系 + 中性灰；图例覆盖全部语义色；高饱和面积 0.014（PIL 0.043）。
  - 字号放大：正文/公式 18px（1.45%W），阶段标题 22px，标签 16px，注释 14px，热图轴标签 12px；SVG 级中位 1.29%W。
  - 留白充足：geometry whitespace=0.549，面板内边距 ≥12px，底部图例距下边缘 76px；无溢出、无贴边、无重复内容。
- **不足**：
  - 非白像素占比 0.398，低于 round 12 的「非白 ≥0.50」经验值；这是 round 14「面板底色 ≤35% + 白底 + 留白」的直接结果（round 13 的 0.558 来自 52.7% 面板 + 底部 zone）。如果评审要求非白 ≥0.50，需要放宽 panelArea 或增加白底区内容，二者与 round 14 规则存在张力。
  - geometry whitespace=0.549，高于任务描述的「15%–20% 呼吸留白」；在 panelArea ≤35% 且无底部 zone 的约束下，白底面积天然较大。视觉上并不空，但若要求更密，可把面板内热图/分数条再放大或增加 Retrieve 的文档列表。
  - Query 列下半部（y=484–572）留白较多；Generate 列答案卡为 7 行短句，略显窄高。
  - 两张热图轴标签为 12px，缩到单栏印刷宽度时偏小；这是「热图 4 列/3 列 + 面板宽度」的取舍。
  - 无真实照片/渲染（`asset`）；RAG 文本流水线没有天然图像对象，用热图/张量块/真实文本替代，符合「真实数据缩略图」要求但视觉质感不如带照片的 teaser。

## 6. 引擎与流程 gap 清单

1. **`style-audit` 的 `strokeWidths` / `thickStrokes` / `inkStrokePct` 不统计 `line` 描边**：SVG 级 `swEls` 只匹配 `rect|polygon|circle|path`，本图 20 条 `line`（箭头 sw=1.2、虚线/轴 sw=0.8）未计入，导致 `strokeWidths=1`、`inkStrokePct=100` 看起来比实际更「单一」。建议把 `line` 纳入统计，或注明口径。
2. **`style-audit` 的 `overflow` 不检查 `box3d`/`slab`/`heatmap`/`chip_row`**：只检查 `text`/`math`/`illustration`/`icon`/`circle`/`dot`；本图 `box3d` 的顶面/侧面（y-depth、x+w+depth）与热图 `ylabels` 可能越出面板而不被告警。本轮靠人工目检与坐标计算保证 ≥12px 内边距。建议把 3D 块外扩与热图标签外扩纳入 overflow。
3. **`style-audit` 的 `mediaArtifacts` 不计 `box3d`/`slab`/`vec`/`chip_row`**：本图有 3 个 `box3d`、1 个 `slab`、1 个 `vec`、2 个 `chip_row`，但只有 2 张 `heatmap` 计入 `mediaArtifacts`；为达到 ≥2 必须放第二张热图。建议把 3D 张量块与真实数据微图也计入，或明确「真实产物」只认 `asset/code/table/heatmap/bars/curve/...`。
4. **`style-audit` 的 `headerBars` 仍按最小面板宽比较**：短高饱和 `rect` 与「最小面板宽 × 0.8」比较，而不是与所在面板比较；本图 Rerank 分数条宽 168px，若面板最小宽再小一点就会被误判为标题条（当前 240×0.8=192 刚好避开）。建议按包含关系找所在面板（同 round 13 gap #1）。
5. **`geometry` 的 `obstacles` / `labels` 只检查 `edge`**：`line`/`path` 箭头与 `label=` 不进入 edges/labels，本图 `obstacles=0`、`labels=0/0` 不能证明箭头标签没有压到虚线/面板；本轮靠目检与「虚线留缺口」保证。建议把带 `arrow=` 的 `line`/`path` 与 `label=` 注册进 geometry。
6. **round 14 的 `panelArea ≤35%` 与「whitespace 15%–20% / 非白 ≥0.50」存在张力**：面板底色被压到 35% 以下、又删掉底部 zone 后，geometry coverage 自然落到 ~0.45（whitespace ~0.55），PIL 非白 ~0.40。建议在 `STYLE_GUIDE.md` 明确：method 图的 whitespace 是「下限 ≥0.15」还是「目标带 0.15–0.20」，以及非白 ≥0.50 是否仍适用于 method 图。
7. **`heatmap` 轴标签无自动避让**：当单元格宽度小于标签宽度时（如 4 列 × 30px + `Lancet` 12px），xlabels 会重叠且无告警；本轮通过把 Retrieve 面板加宽到 240、热图 164px（41px/格）与 3×3 热图 128px（42.7px/格）规避。建议 `heatmap` 支持标签旋转/缩写或给出 lint 提示。
8. **`box3d` 与 `slab` 的内部描边口径不一致**：`slab` 在 `INTERNAL_PRIMS` 中跳过线宽/墨色统计，`box3d` 不在，3 个 `box3d` 的 9 条 0.8px 描边全部计入 `inkStrokePct`；同时 `box3d` 默认带阴影，Method Figure 必须显式写 `shadow=0`。建议统一内部图元口径，或给 `box3d` 增加 `shadow=0` 默认/提示。
9. **`math` 的 `\langle`/`\rangle` 归一化会插入空格**：`s_i = \langle q, p_i \rangle` 渲染为 `s_i = ⟨ q, p_i ⟩`，括号内偏松；不影响可读性，但若追求 LaTeX 紧凑度可减少 `\langle` 后的空格处理。
10. **`textScale` 与 SVG `medianTextPctW` 口径差**：DSL 级 `textScale=1.45`（只统计 `text` 行），SVG 级 `medianTextPctW=1.29`（含 math 字形、热图标签、chip 文本）；两者都过阈值（1.4 / 1.0），但报告里同时给出更诚实。
11. **`panel` 的 `pad` 仍耦合标题 x/y**（round 13 gap #8 未变）：本图改用面板上方的手动阶段标题 + `step_badge`，完全绕开 `panel title=`，因此不受影响；若后续要用面板内标题，仍建议拆 `title_pad_x`/`title_pad_y`。
12. **`style-audit` 的 `rxUniformity` 对原子内圆角失明**（round 13 gap #3 未变）：`chip_row`/`box3d`/`heatmap` 内部圆角不计入；本图 `radii=2`（4/6）来自面板与答案卡，口径可接受。
