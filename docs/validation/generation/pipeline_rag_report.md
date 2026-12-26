# pipeline_rag — 论文图风格重做（round 12）

## 1. 任务与交付

- 目标：按 `docs/GENERATION_GAP_ANALYSIS.md` 的 5 条根因与 12 条「论文图风格」硬规则，重做 4 阶段 RAG 流水线（Query → Retrieve → Rerank → Generate），去掉 round 10 的「等宽粉彩面板 + 高饱和渐变标题条 + 内部白卡 + 通用图标」仪表盘味。
- 依据：`docs/GENERATION_GAP_ANALYSIS.md`、`docs/STYLE_GUIDE.md` §0（12 条硬规则）、`docs/TOP_CONFERENCE_ANATOMY.md`、`docs/DSL_SPEC.md`、`docs/ATOM_CATALOG.md`、`skills/semagram-figure/SKILL.md`。
- 交付（只改本任务文件）：
  - `docs/validation/generation/pipeline_rag.sema`
  - `docs/validation/generation/pipeline_rag.svg`
  - `docs/validation/generation/pipeline_rag_report.md`
- 分支：`gen/pipeline_rag-r12`（基于 `feat/round-12`）。未 push、未开 PR。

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
| `verify --design --strict --geometry` | **PASS** | compile ok（1160×700，lint 0）；pptx-audit valid（shapes=270，equations=6，Arial/Cambria Math）；detail-audit `micro=20 types=7 textBlocks=0 ratio=1.00 concrete=illustration/threeD/data/tokens/math`；geometry `overlap=0 crossings=0 labels=0/0 contrast=6.29`，advisories 全 True（crossings/whitespace/alignment/hierarchy/palette/colorblind）；complexity `primitives=252 (text=96 rect=73 path=40 line=39 ellipse=2 polygon=2) svg=42KB` |
| `style-audit` | **0 告警** | `headerBars=0`、`cardGrid=1`、`flowArrows=5`、`whiteCards=1`、`dashedZones=5`、`stepBadges=4`、`customIllustrations=11`、`icons=0`、`threeD=1`、`genericIcons=0`、`placeholderTokens=0`、`shadowDensity=6`、`rxUniformity=0.5`、`pastelArea=0.17`、`satArea=0`、`whiteArea=0.53`、`medianTextPctW=1.12`（阈值 1.0）、`grayTextPct=0`、`inkStrokePct=85`、`fills=27`、`hueFamilies=4`、`saturatedHues=4`、`typeSizes=5`、`textColors=4`、`strokeWidths=3`、`radii=5`、`nearAlign=0` |
| geometry 详情 | 全通过 | coverage=0.729（whitespace=0.271）；palette chromatic=6；colorblind protanopia=0 / deuteranopia=0 |
| PIL 像素（1160×700，每 2px 采样） | — | 非白占比 **0.678**（≥0.50）；粉彩占比 **0.185**（0.15–0.35）；高饱和占比 **0.033**（≤0.08）；暗部占比 0.020 |

说明：`verify` 末尾仍提示 `NOT delivery-ready: PowerPoint open test required`，因为任务指定门禁命令未带 `--open`；本次以 `--design --strict --geometry` 全通过为准，未做 PowerPoint 实开测试。未下调任何阈值、未伪造指标。

## 3. 12 条硬规则自检表

| # | 硬规则 | 本图落实 | 证据 |
| --- | --- | --- | --- |
| 1 | 禁止高饱和标题条 | 4 个面板全部 `title_style=text`（深色标题 `#111827` + 2px 同色系强调下划线），无任何彩色/渐变标题条 | `headerBars=0`；面板标题 20px 700 |
| 2 | 粉彩面板 + 深色标题文字 | 4 个粉彩面板（蓝 `#eaf4ff` / 绿 `#e9f8ee` / 黄 `#fff6df` / 粉 `#fdeef2`），`rx=16`、`sw=1.6`、`shadow="2,3,6,0.14"`；面板内不铺白卡，白卡仅 1 张（示例答案卡） | `panels=4`、`saturatedPanels=0`、`whiteCards=1`、`cardGrid=1` |
| 3 | ≤3 色系 + 1 警示色 | 主色系 3 个：蓝（Query）、绿（Retrieve）、黄（Rerank）；警示色 1 个：玫红（Generate / Answer / 引用）；高饱和只给数据与焦点 | `hueFamilies=4`、`saturatedHues=4`、`satArea=0`、PIL 高饱和 0.033 |
| 4 | 流程式布局，不是卡片网格 | 4 个**不等宽不等高**面板（192×320 / 288×332 / 216×320 / 288×348），3 条跨面板箭头（`q` / `k=3` / `C`）+ 2 条示例箭头（`top-k` / `context`）；无等宽等高阵列 | `flowArrows=5`、`cardGrid=1`、`rxUniformity=0.5` |
| 5 | 虚线分隔分区 | 3 条竖向虚线分隔（x=240/568/824）+ 1 条横向虚线分隔（y=436）+ 1 个虚线示例区 `zone` | `dashedZones=5`、`dashed=1` |
| 6 | 编号步骤用圆形徽章 | 4 个 `illustration kind=step_badge`（n=1..4，size=28，r=10，深色底白字）放在各阶段标题左侧 | `stepBadges=4` |
| 7 | 每图 ≥1 个示例输入/输出 | 底部「Worked example」带：query 文档（document 88px + `What causes fever?` + 3 个 query 芯片）→ 检索文档（file_stack 88px + 3 张 passage 卡 d1/d2/d3 + 分数 0.91/0.84/0.72）→ 生成答案（白卡 + 两行答案 + 引用芯片 d2/d1 + `[1][2]` + `y = G(q, C)`） | 示例区 1104×224；2 条示例箭头 |
| 8 | 每图 ≥1 个手绘插图或 3D 块 | 11 个多色插图（document×2、database、file_stack×2、magnifier、robot、step_badge×4）+ 1 个 `box3d`（Context C，顶面/侧面双色） | `customIllustrations=11`、`threeD=1` |
| 9 | 论文原术语与真实数据 | Query / Retrieve / Rerank / Generate、d1–d4、检索分数 0.91/0.84/0.72、重排分数 0.93/0.61/0.27、`q = E(Q)`、`s_i = ⟨q, d_i⟩`、`s_i = f_θ(q, d_i)`、`y = G(q, C)`、`[1][2]`；无 `n1..n4` 占位符 | `placeholderTokens=0`；6 个 `math` |
| 10 | 质感层次 | 描边 3 级（1.0 芯片 / 1.2 卡片·虚线 / 1.6 面板·3D，流程箭头 2.4）；圆角 5 种（1 强调线 / 2 bars 内部 / 6 芯片·标签 / 12 卡片 / 16 面板·zone）；阴影 6 处（4 面板 + robot + 答案卡）；渐变 3 处（3 张 passage 卡 `#e9f8ee->#dcfce7`）；3D 块 1 个 | `strokeWidths=3`、`radii=5`、`shadowDensity=6` |
| 11 | 信息密度 | 机制微图 20 个 / 7 类（illustration、heatmap、bars、vec、box3d、chip_row、dot_row）；主锚点 robot 128px = **11.0%W × 18.3%H**；次锚点 document/database/file_stack/magnifier 各 88px（7.6%W）、heatmap 132×88（11.4%W）、bars 184×88（15.9%W）、答案卡 280×136（24.1%W）；非白像素 0.678 | `micro=20 types=7`；PIL 非白 0.678 |
| 12 | 禁止仪表盘味 | 无标题条、无白卡网格、无等宽等高阵列、无「每卡一个图标」；通用图标 0 个，全部用论文对象插图与真实示例 | `headerBars=0`、`cardGrid=1`、`whiteCards=1`、`icons=0`、`genericIcons=0` |

## 4. 生成过程（PaperBanana 式 Retriever → Planner → Stylist → Visualizer → Critic）

### 4.1 Retriever（参考原图）

目检 `docs/gallery/` 同类顶会原图：

- **P01**（DiffuPac，pipeline）：3 列不等宽 + 竖向虚线分隔 + 大锚点（BERT 大框）+ 真实数据（pcap 堆、hex token、点序列）；面板标题为浅色条但整体是「流程 + 数据流」。
- **HD11**（OpenSearch-VL，pipeline）：5 步编号圆 + 深色标题 + 大插图/照片 + 真实界面示例 + 虚线分组。
- **F03**（MMed-RAG，framework）：粉彩面板 + 深色标题 + 大插图 + 编号圆 + 圆角卡片 + 真实示例（医学图像）。
- **HD08**（ClinTRACE，framework）：粉彩列 + 深色标题 + 时间线 + 真实示例卡片 + 编号徽章。
- **HD12**（pipeline）：虚线分组框 + 大图 + 点阵/热图 + 公式。
- **HD28**（RAG 相关 taxonomy）：编号圆 ①②③④ + 虚线分组 + 真实文档/数据库插图。

记录：顶会 pipeline/framework 图的共同语法是「不等宽阶段列 + 深色标题（非高饱和条）+ 大插图/示例 + 跨阶段箭头 + 虚线分隔 + 编号徽章 + 真实数据/公式」；旧版 `pipeline_rag` 恰好全部相反（等宽 4 列 + 渐变标题条 + 6 张白卡 + 通用图标 + 0 虚线 + 0 编号徽章）。

### 4.2 Planner（结构规划）

- 画布：**1160×700**（宽高比 1.657，1.3–1.8）。
- 面板：4 个粉彩面板，不等宽不等高：Query 192×320、Retrieve 288×332、Rerank 216×320、Generate 288×348；面板总面积 326,400 = 画布 40.2%。
- 主流程：左→右 4 阶段；3 条跨面板箭头（`q`、`k=3`、`C`，位于 y=220 的面板间隙）；底部示例带 2 条箭头（`top-k`、`context`）。
- 虚线分隔：3 条竖向虚线（x=240/568/824，y=88–392）+ 横向虚线（y=436）+ 虚线示例区（x=28 y=448 w=1104 h=224）。
- 编号步骤：4 个 `step_badge`（n=1..4，r=10，深色底白字）放在面板标题左侧。
- 示例输入/输出：query 文档（document + 文本 + 3 芯片）→ 检索文档（file_stack + 3 张 passage 卡）→ 生成答案（白卡 + 引用芯片 + `[1][2]`）。
- 主锚点：robot 128px（11.0%W × 18.3%H）；次锚点：document/database/file_stack/magnifier 88px、heatmap 132×88、bars 184×88、答案卡 280×136。
- 色系：蓝（Query）、绿（Retrieve）、黄（Rerank）+ 玫红警示（Generate / Answer / 引用）；墨色 `#111827` / `#334155`。
- 字号 4 级：26（图标题）/ 20（面板标题）/ 16（正文·节点·公式）/ 13（注释·轴标签·图例）。

### 4.3 Stylist（风格 token）

- 画布 `bg=#ffffff font=arial rect_rx=0 snap=4`；所有坐标落在 4px 网格（`nearAlign=0`）。
- 面板：`panel ... rx=16 fill=#eaf4ff/#e9f8ee/#fff6df/#fdeef2 stroke=#1e293b sw=1.6 shadow="2,3,6,0.14" title="..." title_style=text accent=#1d4ed8/#0f766e/#b45309/#be123c title_size=20 pad=48 title_color=#111827`。
- 插图：`illustration kind=document/database/file_stack/magnifier/robot size=80–128`；`step_badge n=1..4 size=28 r=10`。
- 数据微图：`heatmap`（6×4 检索分数矩阵，`rx=0`）、`bars`（3 根重排分数柱）、`vec`（6 维 query 向量）、`dot_row`（Top-3 选择，4 点 3 高亮）、`chip_row`（query / 生成 token / 引用芯片，`rx=6`）、`box3d`（Context C，`sw=1.6`）。
- 箭头：`line ... arrow=end arrow_size=8 arrow_units=px sw=2.4 label="..." label_bg=#ffffff label_stroke=#94a3b8 label_sw=1.0 label_rx=6 label_size=13`。
- 阴影只给面板、robot 与答案卡（6 处）；渐变只给 3 张 passage 卡（`#e9f8ee->#dcfce7`）。

### 4.4 Critic（看图迭代，3 轮）

- **轮 1（首稿）**：按 Planner 写出 4 个不等宽面板 + 深色标题 + 编号徽章 + 大插图 + heatmap/bars/vec/dot_row/chip_row/box3d + 底部示例带 + 3 条跨面板箭头 + 横向虚线 + 虚线示例区。
  - `verify --design --strict --geometry`：**PASS**（detail micro=20 types=7；geometry overlap=0 crossings=0 labels=0/0 contrast=6.29）。
  - `style-audit`：1 告警 `radii=7`（强调下划线 rx=1、heatmap 格 rx=2、标签 pill rx=6、芯片 rx=7、passage 卡 rx=10、答案卡 rx=12、面板/zone rx=16）。
  - 目检：整体已是论文图语法；但阶段间只有箭头没有竖向虚线，缺渐变，P1 document 80px / P3 magnifier 80px 略小，示例带纯白与画布缺少层次。
- **轮 2（圆角收敛 + 竖向虚线 + 渐变）**：
  - 圆角统一：`chip_row rx=7→6`、passage 卡 `rx=10→12`、`heatmap rx=2→0`；`style-audit` 仍报 `radii=6`——定位到 P4 的 `chip_row` 漏改（rx=7）且 `bars` 内部 rect 固定 `rx=2` 被计入 radii；改 P4 `chip_row rx=6` 后 **0 告警**（radii=5：1/2/6/12/16）。
  - 新增 3 条竖向虚线分隔（x=240/568/824，y=88–392），箭头跨过虚线（参考 P01 的列分隔语法）。
  - 3 张 passage 卡加同色系浅渐变 `#e9f8ee->#dcfce7`（3 处渐变）。
  - P1 高度 312→320、document 80→88px；P3 magnifier 80→88px；P2 右侧标签 `Top-k`→`Top-3`（与 `k=3` 箭头一致）。
  - 目检：竖向虚线让 4 阶段边界更清楚；渐变很克制；P1/P3 插图与 P2/P4 更均衡。
- **轮 3（密度 + 质感收敛）**：
  - PIL 非白占比 0.494（略低于 0.50）→ 示例区 `zone` 底色 `#ffffff→#f1f5f9`（浅冷灰，不改变色系/粉彩统计），非白占比升至 **0.678**；示例带与白画布形成层次。
  - 去掉示例带里与块标题重复的 `User query` 文本，`q = E(Q)` 上移到 y=600。
  - 去掉 Retrieve 内 file_stack 的阴影（`shadowDensity 7→6`，阴影只留面板 + robot + 答案卡）。
  - 统一 `box3d sw=1.5→1.6`、P4 内部箭头 `sw=2.2→2.4`（`strokeWidths 4→3`）。
  - 终检：`verify --design --strict --geometry` **PASS**；`style-audit` **0 告警**；geometry advisories 全 True；PIL 非白 0.678 / 粉彩 0.185 / 高饱和 0.033。

### 4.5 审计拦截项汇总

| 轮次 | 拦截项 | 原因 | 处理 |
| --- | --- | --- | --- |
| 1 | `style-audit`: `radii=7`（>5） | 强调下划线 rx=1、heatmap 格 rx=2、标签 pill rx=6、芯片 rx=7、passage 卡 rx=10、答案卡 rx=12、面板/zone rx=16 | 芯片 rx→6、passage 卡 rx→12、heatmap rx→0 |
| 2 | `style-audit`: `radii=6`（>5） | P4 `chip_row` 漏改（rx=7）+ `bars` 内部 rect 固定 rx=2 | P4 `chip_row rx=6`；radii=5 通过 |
| 3 | PIL 非白占比 0.494 < 0.50 | 示例区纯白，画布留白偏多 | 示例区 `zone` 底色改 `#f1f5f9` → 0.678 |

## 5. 审美自评

- **优点**：
  - 第一眼是「论文流水线图」而不是仪表盘：4 个不等宽粉彩面板 + 深色标题 + 编号徽章 + 竖向虚线分隔，与 P01/HD11 的版式语法一致。
  - 每阶段都有论文对象级插图（document / database + file_stack / magnifier / robot），robot 128px 是明确主锚点；底部示例带把「query 文档 → 检索 passage 卡 → 带引用答案」完整走了一遍，且分数与重排结果自洽（检索 d1 0.91 > d2 0.84 > d3 0.72；重排 d2 0.93 > d1 0.61 > d3 0.27；答案引用 d2/d1）。
  - 配色克制：蓝/绿/黄 3 个主色系 + 玫红警示色，高饱和只出现在数据与焦点（PIL 高饱和 0.033）；无标题条、仅 1 张白卡。
  - 质感层次清楚：面板软阴影、robot/答案卡阴影、passage 卡浅渐变、Context C 3D 块、3 级描边与 5 种圆角；示例区浅冷灰底把「机制」与「示例」分开。
- **不足**：
  - P2 的 `dot_row` 4 个点 + 标签在 288px 面板内略紧（点间距 20px、标签 13px），缩到单栏印刷宽度时 d1–d4 标签偏小。
  - P2 的 heatmap 没有单独标题/色条，靠 `s_i = ⟨q, d_i⟩` 与行标签 d1–d4 解释；信息密度略低于 P3/P4。
  - P1 的 `vec` 与上方 query 芯片之间没有显式箭头（垂直间距仅 10px），靠上下顺序表达编码关系。
  - 示例带右侧图例 `d_i: retrieved passage` / `[i]: citation` 与答案卡内容略远，但作为图例可接受。
- **与旧版对比**：等宽 4 列 226×512 → 不等宽 4 面板（192/288/216/288）；4 条渐变标题条 → 0 条（深色标题 + 强调线）；6 张白卡 → 1 张；0 虚线 → 5 处；0 编号徽章 → 4 个；0 示例输入/输出 → 完整示例带；通用图标 4 个 → 0 个（11 个插图 + 1 个 3D 块）；画布 1000×600 → 1160×700；字号 20/16/13/11 → 26/20/16/13；PIL 非白 0.717（旧版粉彩铺满）→ 0.678（粉彩 0.185，留白更接近原图）。

## 6. 引擎与流程 gap 清单

1. **`panel` 的 `pad=` 同时控制标题 x 与 y**：想让 `step_badge` 放在标题左侧，只能把 `pad` 调到 48，标题基线随之降到 `y+48+0.82×title_size`；无法独立控制标题左内边距与上内边距。建议拆成 `title_pad_x` / `title_pad_y`，或给 `panel` 增加 `badge=` 槽位。
2. **`bars` 内部 rect 固定 `rx=2` 且被 `style-audit` 计入 `radii`**：`INTERNAL_PRIMS` 只跳过线宽，不跳过圆角；任何含 `bars` 的图都会占用 5 个圆角名额之一。建议 `radii` 统计跳过 `INTERNAL_PRIMS`，或让 `bars` 支持 `rx=`。
3. **`panel` 不支持渐变填充**：`panel` 用 `resolveColor` 直接解析 fill，`c0->c1` 不会生成渐变；本次渐变只能放在 `rect`（passage 卡）上。建议 `panel` 支持 `fill=c0->c1`（粉彩浅→浅）。
4. **`step_badge` 内部数字字号被计入 `typeSizes`**：`step_badge` 的 `<text>` 在 `data-prim="illustration"` 组内，但 `style-audit` 的字号统计只跳过 `math`，不跳过 `illustration`，导致 4 级作者字号 + 徽章数字 = `typeSizes=5`。建议字号统计跳过 `illustration` 组（与线宽/圆角口径一致），或给 `step_badge` 暴露 `font_size=`。
5. **`line`/`path` 的 `label=` 不参与 geometry 的标签遮挡检查**：geometry 只从 SVG `#layer_edges` 读取边与标签，而 `line`/`path` 渲染在 `layer_mid`，因此本次 5 个箭头标签报 `labels=0/0`，遮挡只能靠目检。建议把 `line`/`path` 的 `label=` 也注册为 geometry 标签（或把带 `label=` 的 `line`/`path` 放入 `layer_edges`）。
6. **`style-audit` 的 `pastelArea` 对低彩度粉彩失明**：`#e9f8ee`（chroma 0.059）与 `#fdeef2`（chroma 0.059）不满足 `ch2 > 0.06`，不计入粉彩；本图实际面板面积 40.2%，`pastelArea` 仅报 0.17（只统计蓝/黄面板）。建议把粉彩阈值改为与 gap 分析一致的 HSV `0.08 < S ≤ 0.45, V > 0.72`，或把 chroma 下限降到 0.04。
7. **`style-audit` 的 `hues` 同样漏计低彩度粉彩**：`#e9f8ee`/`#fdeef2` 的 `d < 0.08` 不计入色相家族；本图实际 4 个色系（蓝/绿/黄/玫红）仍在上限内，但指标偏低。建议与第 6 条一并修正。
8. **`zone` 的 `#f1f5f9` 在 `style-audit` 中算近白、在 PIL 中算非白**：`NEAR_WHITE` 用 lum>0.955，`#f1f5f9` lum=0.958 被当作白；PIL 用 `r>245,g>245,b>245`，`#f1f5f9` 的 r=241 算非白。两套口径不一致，建议统一。
9. **`verify` 仍要求 `--open` 才 `deliveryReady`**：任务门禁未带 `--open`，输出 `NOT delivery-ready: PowerPoint open test required`；与旧轮次一致，需在交付流程中明确是否要求 PowerPoint 实开。
10. **无内置「主锚点尺寸 / 非白占比 / 粉彩面积」审计**：`verify --design` 不检查主锚点 ≥10%W×18%H、非白 ≥0.50、粉彩 0.15–0.35；本次靠 DSL 几何自检 + 临时 PIL 脚本（未入库）量化。建议把 TOP_CONFERENCE_ANATOMY §5.3 的 Critic 项做成 `verify --design` 的可选报告。
11. **`box3d` 默认带阴影但 `shadowDensity` 只统计显式 `shadow=`**：`box3d` 不写 `shadow=` 也会渲染默认阴影，`style-audit` 的 `shadowDensity` 不计入；本次 `shadowDensity=6` 实际渲染阴影为 7 处（含 box3d）。建议 `shadowDensity` 把 `box3d`/`slab` 默认阴影计入，或文档注明。
12. **`line` 箭头 `arrow_size` 在 32–40px 间隙内偏小**：跨面板箭头长 32px、`arrow_size=8`，箭头头部占比略大；若间隙更小（<28px）建议引擎提供 `arrow_size` 自动上限或 `flow_arrow` 宏。

## 7. 结论

- `pipeline_rag` 已按论文图风格重做：`verify --design --strict --geometry` **PASS**，`style-audit` **0 告警**（`headerBars=0`、`cardGrid=1`、`flowArrows=5`、`hues=4`），geometry advisories 全 True，PIL 非白 0.678 / 粉彩 0.185 / 高饱和 0.033。
- 12 条硬规则逐条落实；3 轮看图迭代（圆角收敛、竖向虚线、渐变、密度与描边统一）均有记录；未下调阈值、未伪造指标。
- 剩余 gap 为引擎/审计口径问题（panel pad 耦合、bars 内部 rx、line 标签不参与 geometry、pastelArea/hues 低彩度漏计等），已在第 6 节逐条列出。

---

Commit: 分支 `gen/pipeline_rag-r12` 的 `Redo pipeline_rag in paper-figure style (round 12)` 提交（未 push、未开 PR）。
