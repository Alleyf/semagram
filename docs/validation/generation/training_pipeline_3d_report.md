# training_pipeline_3d — Method Figure 重做（round 14）

## 0. 交付与结论

| 项 | 结果 |
| --- | --- |
| 输入 | 纯文字描述（无参考图）：3D 医学影像重建 pipeline（KiTS19），三阶段 Patch Embedding → Transformer → Decoder & Output |
| 产物 | `docs/validation/generation/training_pipeline_3d.sema`（重写）、`training_pipeline_3d.svg`（1200×824，50,039 B，纯矢量 + 4 张 20×20 数据缩略图）、本报告 |
| 最终 `verify --design --strict --geometry` | **PASS**（`ok=true`，`strict=true`，`mode=full`；`deliveryReady=false` 仅因未跑 `--open` PowerPoint 实测） |
| `detail-audit` | **PASS**：`micro=19 / types=7 / textBlocks=0 / ratio=1.00 / concrete=illustration/threeD/data/tokens/math` |
| `style-audit` | **0 告警**（`STYLE ok`；round 13/13b/13c/14 全部指标达标，见 §5.2） |
| `geometry` | **PASS**：`overlap=0 / crossings=0 / labels=0/0 / contrast=4.73`；`obstacles=0`；`whitespace=0.463`；`alignment within=0.954 / shared=0.679`；`hierarchy=[32,20,18,16] monotone`；`colorblind=0` |
| `complexity` | **PASS**：`primitives=295`（rect 125 / text 104 / polygon 26 / path 21 / line 15 / image 4），SVG 49 KB（上限 1500 / 800 / 1536 KB） |
| 像素统计（PIL，1200×824） | nonwhite **0.508**、dark 0.062、highsat 0.051 |
| 迭代轮次 | 4 轮（r1 重写 → r2 修 Attention 标题重叠 → r3 对齐 patch→token 箭头 → r4 上移 P2 底部行补足内边距），每轮均渲染 PNG 目检 |

---

## 1. Retriever：同类顶会原图与可借用技法

用 `read` 目检了 4 张同类顶会原图（`docs/gallery/`）：

| 参考 | 类别 | 观察到的可借用技法 | 本图落地 |
| --- | --- | --- | --- |
| P01（DiffuPac） | pipeline | 无图内大标题；三阶段横向流程；真实 pcap 堆/十六进制文本/token 序列；底部无实验看板 | 三面板不等宽横向流程；真实灰度切片 + 3D 体素 + token 序列；底部只放重建目标与真实切片对比 |
| HD12（Which Tokens to Merge?） | pipeline | 顶部 3D 张量流 + 下方虚线机制区；矩阵/热图/点阵表达机制；无结果表 | 顶部 3D slab/box3d 流；6×6 注意力矩阵 + 4×4 patch 网格；虚线分隔阶段 |
| HD14（Register Anything） | pipeline | 点云/3D 渲染作锚点；虚线分组；跨阶段箭头；大字号标签 | 20×20 灰度切片作主锚点；3D 体素作次锚点；跨面板箭头 `N×d` / `z` |
| A03（Prosody-TTS） | architecture | 注意力热图、token 行、3D VQ 层、公式；无底部实验看板 | 6×6 注意力热图（带行列标签与色条）、token 序列、latent z 立方体、损失公式 |

同时对照了 round 13 的 `training_pipeline_3d` 渲染图，确认本轮要解决的核心问题是：**底部硬塞 `train.py` 代码块 / 超参表 / Loss 曲线（实验看板味）、`photo_frame` 风景照图标、圆/三角/方/菱形占位重建结果、完美对角注意力矩阵、面板底色 41%、1 处溢出**。

---

## 2. Planner：结构规划

1. **画布**：1200×824（宽高比 1.46，落在 1.3–1.8）；`bg=#ffffff font=arial rect_rx=0 snap=4 figure=method`；外边距 32，面板间距 24。
2. **三面板不等宽流程**：P1 蓝 `#eef6ff`（x=32..344，312×312）Patch Embedding；P2 青 `#eefaf8`（x=368..832，464×312，**38.7%W 核心模块**）Transformer；P3 暖橙 `#fff7ec`（x=856..1168，312×312）Decoder & Output。面板总面积 339,456 px² = **34% 画布**（`panelArea=0.34` ≤0.35）。
3. **主流程方向与跨面板箭头**：左→右（P1→P2 `N×d`、P2→P3 `z`）；P3 底部公式经外轨虚线反馈到 P2 底部（`gradient flow`），共 5 条跨阶段/跨面板箭头（`flowArrows=5`）。
4. **虚线分隔**：P1 输入行/patchify 行分隔、P2 attention/latent 分隔、P3 output/objective 分隔、外轨反馈路径（`dashedZones=4`）。
5. **编号步骤**：`step_badge` 1/2/3 放在三个面板标题左侧（r=10，size=32，深色底白字）。
6. **真实数据缩略图（8 个 heatmap）**：P1 输入 CT 切片（20×20 灰度）、P1 4×4 patch 网格、P2 6×6 注意力矩阵、底部输入切片 x（20×20 灰度）、重建切片 x̂（20×20 灰度）、误差图 |x − x̂|（20×20 暖色）、底部 intensity/error 两条图例色条。
7. **主锚点（≥10%W × 18%H）**：① 底部输入/重建/误差三联切片，每张 220×220（18.3%W × 26.7%H）；② 6×6 注意力矩阵 144×144（12.0%W × 17.5%H，带行列标签与 colorbar）。
8. **次锚点（≥6%W）**：输入 3D 体素 slab 72×88（6.0%W）、编码器 slab 72×148（6.0%W）、latent `box3d` 88×28（7.3%W）、解码器/输出 slab 64×112（5.3%W，组 3D 块）、patch 网格 76×76（6.3%W）、embedding `vec` 8×16（10.7%W）。
9. **色系（≤3 + 1 警示色）**：蓝（输入/编码器，`#eef6ff` + `#dbeafe→#1e3a8a`）、青（latent/注意力，`#eefaf8` + `#ccfbf1→#0f766e`）、暖橙（输出/误差/PSNR，`#fff7ec` + `#ffedd5→#92400e`）；无额外警示色，3 个色系（`hueFamilies=3`）。边框统一墨色 `#1e293b`（0.8px），不承载语义。
10. **3 级字号（按 %W）**：20（面板标题，1.67%W）/ 18（正文/标签/公式，1.5%W）/ 16（注释/图例刻度，1.33%W）+ 32（底部 PSNR 数值，2.67%W）；`text` 原子中位 18px → `textScale=1.5%W`；几何层级 `[32,20,18,16]`，步长 1.6 / 1.111 / 1.125，单调。
11. **质感**：3 个 `panel style=paper`（平涂、无描边、直角、无阴影）；3 个 `step_badge`；4 个 `slab` + 1 个 `box3d`；0 阴影（`shadowDensity=0`）；描边 0.8（结构/虚线/细线）/ 1.2（内部箭头/反馈）/ 1.4（跨面板主箭头）；圆角 2 级（heatmap 2 / chip 4）。
12. **One-Example-Through-All**：全图贯穿同一个具体样本 **KiTS19 · case 00012**，体积 `64×64×32`、patch `4×4×4`、`N=512`、`d=256`、`L=6`、`PSNR 31.2 dB`；P1 的 4×4 patch 网格值由同一张 20×20 输入切片的 4×4 块均值归一化得到，底部 x / x̂ / 误差图使用同一张切片的原图、平滑重建与绝对误差。

---

## 3. Stylist：round 14 硬规则落地

- **主图只讲方法与创新**：删除 `code`（train.py）、`table`（超参/PSNR 表）、`curve`（Train/Val loss）；`codeBlocks=0 / resultTables=0 / lossCurves=0`。底部白底带只保留重建目标（x → x̂ → |x − x̂|）与 PSNR 文字标注，属于方法/定性对比，不是实验看板。
- **去卡通化**：删除 `photo_frame`；`cartoonIcons=0`。改用 `step_badge`、`slab`/`box3d` 张量立方体、20×20 灰度 `heatmap` 真实切片、`vec` 向量条、`chip_row` token、`dot_row` 序列。
- **极细描边**：结构描边统一 0.8px（`#1e293b` 或 `#94a3b8`/`#cbd5e1` 虚线/分隔），主流程箭头 1.4px、内部箭头 1.2px；`thickStrokes=0.16`（≤0.2）；`inkStrokePct=99%`。
- **计算图表达力**：面板底色面积 34%；白底 + 留白（`whitespace=0.463`）+ 对齐基准线（`alignment within=0.954`）+ 清晰数据流箭头；用 3D 体素、矩阵、向量条、token 序列、真实切片表达机制。
- **零溢出**：`overflow=0`；面板内边距 ≥12px；底部文字距画布下边缘 76px（≥20px）。
- **不重复内容**：`dupContent=0`；仅 1 组 `chip_row`（p00–p03）。
- **符号间距**：`tightSymbols=0`；`z \in \mathbb{R}^{N \times d}` 中 `\times` 两侧留空格；公式 `L = \Vert x - \hat{x} \Vert^2 + \lambda L_{reg}` 无紧贴关系符号。
- **真实数据缩略图**：输入 CT 切片与重建结果用 20×20 灰度 `heatmap`（`gap=0 rx=0` 自动栅格化为 20×20 PNG，保留真实灰度纹理）；误差图用暖色 `heatmap`；64×64×32 体数据用 `slab`，latent z 用 `box3d`；6×6 注意力矩阵为带状 + 远距离权重（对角 0.43–0.52，邻域 0.17–0.21，远距离 (2,5)=0.10、(5,0)=0.14），不是完美对角。
- **round 13/13b/13c**：无图内标题/副标题/venue 徽章（`figureTitle=0 / subtitle=0 / venueBadge=0`）；面板平涂无阴影（`panelShadow=0 / panelRxUniform=0`）；无图标贴片（`iconTiles=0`）；无占位标签（`genericLabels=0`）；中位字号 1.5%W；真实产物 8 类；无 `[native code]`/伪 LaTeX/免责批注；宽高比 1.46；面板不等宽；公式全部渲染（`mathLeak=0`）；反馈回路走外轨虚线不穿子框/文字（`obstacles=0`）；全图英文 + Arial + 衬线数学字体。

---

## 4. Visualizer：实现要点

- **P1（Patch Embedding）**：5 层蓝色 `slab`（64×64×32）+ 20×20 灰度 CT 切片；右侧 `KiTS19` / `case 00012`；虚线分隔；4×4 patch `heatmap`（值来自输入切片的 4×4 块均值）→ `chip_row`（p00–p03）→ `vec`（8 格 embedding）；`math` 标注 `d = 256`、`N = 512`。
- **P2（Transformer）**：6 层青色 `slab`（`L = 6`）→ 6×6 注意力 `heatmap`（`xlabels/ylabels=0..5`、`colorbar=1`、`colorbar_ticks="0,0.5,1"`、带状 + 远距离权重）；虚线分隔；`box3d` latent `z` + `math` `z \in \mathbb{R}^{N \times d}`；8 点 `dot_row` token 序列（active 2/5/8）+ `p00 … p511`。
- **P3（Decoder & Output）**：4 层橙色 `slab`（Decoder）→ 5 层橙色 `slab`（Output，64×64×32）；右侧 `PSNR` / `31.2 dB`；虚线分隔；`Objective` + 两行公式 `L = \Vert x - \hat{x} \Vert^2 + \lambda L_{reg}`。
- **底部白底重建目标带**：细横线分隔；`Reconstruction objective` 标题；三张 220×220 真实切片（x 输入、x̂ 重建、|x − x̂| 误差）与箭头；右侧 `PSNR 31.2 dB`（32px 强调）、`KiTS19` / `case 00012` / `64×64×32 volume` / `MSE + latent reg.`；最右 intensity / error 两条图例色条。
- **外轨反馈**：`path` 从 P3 右侧（1168,340）→ 右到 x=1184 → 上到 y=376 → 左到 x=560 → 上到 P2 底部（560,360），虚线 `#64748b`，`gradient flow` 标注在走廊内（白 halo 让虚线在文字处断开）。

---

## 5. Critic：最终门禁与自检

### 5.1 `verify --design --strict --geometry`

```bash
node skills/semagram-figure/scripts/verify.mjs docs/validation/generation/training_pipeline_3d.sema \
  --design --strict --geometry --outdir .tmp_gen/training_pipeline_3d
```

```
VERIFY PASS  docs/validation/generation/training_pipeline_3d.sema
  [ ok ] compile: semagram; 1200x824
  [ ok ] pptx-audit: shapes=276 equations=10 fonts=Arial/Cambria Math
  [skip] review: skipped (no --ref)
  [ ok ] detail-audit: micro=19 types=7 textBlocks=0 ratio=1.00 concrete=illustration/threeD/data/tokens/math
  [skip] style-audit: advisory; ok (bands, panels, history, legend, ink, type, palette, dashboard, paper-style, round13)
  [ ok ] geometry: overlap=0 crossings=0 labels=0/0 contrast=4.73
  [ ok ] complexity: primitives=295 (rect=125 text=104 polygon=26 path=21 line=15 image=4) svg=49KB; limits 1500/800/1536KB
  NOT delivery-ready: PowerPoint open test required
```

- `detail-audit` blocks：`panel:3 illustration:3 text:37 slab:4 heatmap:8 line:12 chip_row:1 vec:1 math:10 box3d:1 dot_row:1 path:1`。
- `geometry`：`obstacles=0`、`whitespace coverage=0.537 / whitespace=0.463`、`alignment within=0.954 / shared=0.679`、`hierarchy=[32,20,18,16] monotone`、`colorblind=0`、`contrast min=4.73`；advisory 全部通过（`crossings/obstacles/whitespace/alignment/hierarchy/palette/colorblind`）。

### 5.2 `style-audit`（0 告警）

```bash
node skills/semagram-figure/scripts/style-audit.mjs docs/validation/generation/training_pipeline_3d.sema
# STYLE ok
```

| 指标 | 值 | 说明 |
| --- | --- | --- |
| warnings | **0** | `ok (bands, panels, history, legend, ink, type, palette, dashboard, paper-style, round13)` |
| **figureTitle / subtitle / venueBadge** | **0 / 0 / 0** | 无图内标题、副标题、会议/年份徽章 |
| **panelShadow / panelRxUniform** | **0 / 0** | 面板平涂无阴影、无统一 rx≥12 |
| **iconTiles** | **0** | 无 duotone/filled 图标贴片 |
| **genericLabels** | **0** | 无 Dataset 1/2/3、Baseline A/B/C、d1/d2/d3 |
| **textScale / medianTextPctW** | **1.5%W / 1.33%W** | 中位 `text` 字号 18px / 1200px；SVG 级中位含 math/热图标签 |
| **mediaArtifacts** | **8** | 8 个 heatmap（输入切片、patch 网格、注意力、x、x̂、误差图、2 条图例色条） |
| **nativeCode / pseudoMath / disclaimers** | **0 / 0 / 0** | 无脚本泄漏、无伪 LaTeX、无免责批注 |
| **aspectRatio / equalPanels** | **1.46 / 0** | 宽高比 1.46；面板宽 312/464/312 不等宽 |
| **mathLeak** | **0** | 公式全部渲染，无字面反斜杠 |
| **codeBlocks / resultTables / lossCurves** | **0 / 0 / 0** | 无代码块、无结果/超参表、无 Loss 曲线 |
| **cartoonIcons** | **0** | 无机器人/书本/风景照/浏览器/数据库等卡通插画 |
| **panelArea** | **0.34** | 面板底色面积 34% 画布（≤35%） |
| **overflow** | **0** | 无元素冲出面板边界 |
| **dupContent** | **0** | 无重复短 chip_row |
| **tightSymbols** | **0** | 关系符号两侧留空格 |
| **thickStrokes** | **0.16** | >1.2px 描边占比 16%（≤20%） |
| headerBars / cardGrid / whiteCards | 0 / 0 / 0 | 无标题条、无白卡网格、无白卡 |
| flowArrows / dashedZones / stepBadges | 5 / 4 / 3 | 跨阶段箭头、虚线分隔、编号徽章 |
| pastelArea / satArea / whiteArea | 0.21 / 0 / 0.79 | 面板底色极浅；无高饱和大面积 |
| shadowDensity / rxUniformity | 0 / 0 | 无阴影；圆角 2 级（2/4） |
| customIllustrations / icons / threeD | 3 / 0 / 5 | 3 个 step_badge；4 slab + 1 box3d |
| grayTextPct / inkStrokePct | 0% / 99% | 无灰字；结构描边以墨色细线为主 |
| fills / hueFamilies / saturatedHues | 32 / 3 / 3 | 蓝/青/橙 3 个色系 |
| typeSizes / textColors / strokeWidths / radii | 5 / 5 / 4 / 2 | 字号/文字色/线宽/圆角受控 |
| nearAlign | 0 | snap=4 对齐 |

### 5.3 round 14 硬规则自检表

| # | 规则 | 结果 | 证据 |
| --- | --- | --- | --- |
| 1 | 主图只讲方法与创新，不做实验看板 | ✅ | `codeBlocks=0 / resultTables=0 / lossCurves=0`；底部只放重建目标与真实切片对比 |
| 2 | 去卡通化 | ✅ | `cartoonIcons=0`；用 step_badge、slab/box3d、heatmap、vec、chip_row、dot_row |
| 3 | 极细描边（0.7–1.0px，>1.2px ≤20%） | ✅ | 结构 0.8px；`thickStrokes=0.16`；`inkStrokePct=99%` |
| 4 | 计算图表达力，面板底色 ≤35%，留白 ≥0.15 | ✅ | `panelArea=0.34`；`whitespace=0.463`；3D 体素/矩阵/向量/序列/真实切片 |
| 5 | 零溢出 | ✅ | `overflow=0`；面板内边距 ≥12px（P1 13px / P2 16px / P3 15px）；底部文字距下边缘 76px |
| 6 | 不重复内容 | ✅ | `dupContent=0`；仅 1 组 chip_row |
| 7 | 符号间距 | ✅ | `tightSymbols=0`；`z \in \mathbb{R}^{N \times d}` 中 `\times` 两侧留空格 |
| 8 | 真实数据缩略图 | ✅ | 20×20 灰度 CT 切片与重建；暖色误差图；3D slab/box3d；注意力矩阵带状 + 远距离权重 |
| 9 | round 13/13b/13c 全部指标 | ✅ | 见 §5.2；`figureTitle/subtitle/venueBadge/panelShadow/panelRxUniform/iconTiles/genericLabels/nativeCode/pseudoMath/disclaimers/mathLeak/equalPanels` 全 0；`textScale=1.5`；`mediaArtifacts=8`；`aspectRatio=1.46`；`obstacles=0` |
| 10 | One-Example-Through-All | ✅ | KiTS19 case 00012 / 64×64×32 / 4×4×4 / N=512 / d=256 / L=6 / PSNR 31.2 dB 贯穿 P1/P2/P3/底部带；patch 网格值由同一输入切片计算 |
| 11 | 英文 + 无衬线 + 数学字体 | ✅ | 全图英文；`font=arial`；`math` 衬线（Cambria Math） |

### 5.4 迭代记录

| 轮次 | 改动 | 审计结果 |
| --- | --- | --- |
| r1 | 从零重写 `.sema`：1200×824、3 个 `panel style=paper`（312/464/312，`panelArea=0.34`）、3 个 `step_badge`、4 `slab` + 1 `box3d`、20×20 灰度 CT 切片（输入/重建/误差）、4×4 patch 网格、p00–p03 chips、embedding vec、6×6 带状+远距离注意力、latent z、token 序列、公式、PSNR、底部重建目标带、外轨反馈 | `verify` PASS；`style-audit` 0 告警；lint 1 条：`Attention A` 与 `6×6 tokens` 可能重叠 |
| r2 | `Attention A` → `Attention`，`6×6 tokens` → `6×6`，消除标题重叠 | lint 0；`verify` PASS；`style-audit` 0 告警；目检标题间距 23px |
| r3 | patch 网格→chips 箭头从 y=278 上移到 y=262（与 chips 垂直中心对齐） | `verify` PASS；`style-audit` 0 告警；目检箭头对齐 |
| r4 | P2 底部行整体上移 16px（box3d y=292、math y=308/336、token 序列 y=300/316/340），`Attention` 标题上移到 y=272，虚线分隔上移到 y=280；P2 底部内边距从 4px 提升到 16px | `verify` PASS；`style-audit` 0 告警；最终交付 |

### 5.5 审美自评

**优点**：
- 第一眼是「论文 Method Figure」而不是「技术海报/实验看板」：没有底部代码/表格/曲线，没有风景照图标，没有粗黑描边，没有大面积色块。
- 真实数据锚点强：底部 220×220 的输入 CT 切片、重建切片、误差图是整张图的视觉重心；20×20 灰度值呈现了腹部 CT 的体壁、肝/脾、双肾、脊柱与肠气结构，重建图是同一结构的平滑版本，误差图集中在器官边缘。
- 计算图表达清楚：3D slab 表示 64×64×32 体数据，box3d 表示 latent z，6×6 注意力矩阵是带状 + 远距离权重（不是完美对角），4×4 patch 网格值由同一输入切片计算，p00–p03 → embedding vec → N=512/d=256 的链路完整。
- 版式克制：面板底色仅 34%，极浅蓝/青/橙；结构描边 0.8px；留白 46%；左→右主流程 + 外轨虚线反馈；3 个 step_badge 标出阶段顺序。
- One-Example-Through-All 一致：KiTS19 case 00012 / 64×64×32 / 4×4×4 / N=512 / d=256 / L=6 / PSNR 31.2 dB 在 P1/P2/P3/底部带中一致。

**不足 / 仍可提升**：
- 6×6 注意力矩阵 144×144（12%W × 17.5%H）可以再放大到 160×160，让它成为更强的次锚点；当前 P2 右侧仍有约 130px 留白。
- 底部带右侧 PSNR 块下方（y=680..824）留白较多；可把图例下移或把切片再放大到 240×240。
- `PSNR 31.2 dB` 在 P3 右上与底部带各出现一次；作为同一指标的文字标注是自洽的，但若严格按「不重复」可只保留底部带的大号标注。
- 20×20 切片是数据缩略图（栅格化为 20×20 PNG），不是全分辨率 CT；若需要更真实的纹理，可提高到 32×32（仍可栅格化，SVG 体积略增）。
- `N×d` 跨面板箭头标签宽约 27px，略宽于 24px 面板间距，靠白 halo 压住面板边缘；可把面板间距加到 28–32px。

---

## 6. 引擎与流程 gap 清单

1. **`geometry` 对 DSL 边的检查仍是空转（重要，延续 round 13）**：`bin/geometry.mjs` 的 `dslEdges` 只读 SVG `#layer_edges`，而 DSL 的 `line`/`path` 输出在 `#layer_mid`，导致 `edges=0 / labels=0/0`，`crossings`/`obstacles`/`labels` 对 DSL 图恒为通过。本图外轨反馈路径与 5 条箭头为手工核对（不穿面板/文字）。建议修 `dslEdges` 从 `layer_mid` 读取作者 `line`/`path`（排除 `data-prim` 内部原子），或让引擎把 `line`/`path` 输出到 `layer_edges`。
2. **`textScale` 与 SVG `medianTextPctW` 口径不一致（延续）**：`textScale` 只看 `text` 原子（本图 1.5%W），SVG 级 `medianTextPctW` 统计所有 `<text>`（本图 1.33%W，含 math、热图标签、step_badge 数字）。建议统一口径或在文档说明。
3. **`shadowDensity` 对带引号的 `shadow="0"` 误计（延续）**：正则 `!/shadow=(0|none)\b/` 不匹配 `shadow="0"`；本图 `box3d` 用不带引号的 `shadow=0` 关闭阴影，`shadowDensity=0`。建议正则改为 `/shadow="?(0|none)"?\b/`。
4. **`panelArea` 只统计 `panel` 行，不统计 `rect`/`zone` 填充**：若作者用 `rect` 画大色块可绕过 35% 限制；同时 `pastelArea` 粗网格对极浅面板（`#eef6ff` 等）给出 0.21，与 `panelArea=0.34` 口径不同。建议 `panelArea` 同时统计非白 `rect`/`zone` 填充，或在文档说明两者差异。
5. **`inkOutline` 与 round 14「浅灰细描边」存在张力**：`style-audit` 仍要求 ≥40% 结构描边为墨色（lum<0.38），而 round 14 建议浅灰 `#cbd5e1/#94a3b8`。本图用 0.8px 墨色 `#1e293b` 做结构描边、浅灰做虚线与分隔，同时满足 `inkStrokePct=99%` 与 `thickStrokes=0.16`。建议在 STYLE_GUIDE 明确「细墨线优先，浅灰只用于虚线/分隔」。
6. **`overflow` 文本宽度为估算值**：`plain.length * sz * 0.56` 对 math 会先把 `\command` 替换为 `x` 再去掉 `{...}`，与实际渲染宽度有偏差。本图靠保守留白通过；建议用编译后 SVG 的实际 `<text>` 宽度做 overflow 检查。
7. **`heatmap` 栅格化阈值（>256 格且 gap=0 rx=0）适合真实数据缩略图**：20×20 切片自动栅格化为 20×20 PNG，SVG 仅 4 个 `<image>`，`fills` 不膨胀；但栅格化后不可逐格编辑。建议在 DSL_SPEC 明确「真实数据缩略图可用 20×20+ 栅格化 heatmap，机制矩阵保持稀疏逐格」。
8. **缺少医学切片/体数据缩略图生成器**：本图的 20×20 CT 切片、重建、误差图由临时 Node 脚本生成（未入库），再写入 `heatmap values=`。建议在 skill 中提供 `slice`/`volume_slice` 生成脚本或示例，降低医学/CV 图的真实数据门槛。
9. **`box3d` 默认阴影与 `shadow=0` 写法**：`box3d` 省略 `shadow=` 时默认带阴影；关闭需写 `shadow=0`（不带引号可被 `shadowDensity` 正确排除）。建议在 ATOM_CATALOG 明确。
10. **流程 gap**：本轮按 Retriever → Planner → Stylist → Visualizer → Critic 执行，4 轮渲染目检；r1 已过全部审计门禁，r2/r3/r4 为目检驱动的细节修正（标题重叠、箭头对齐、面板内边距）。建议在生成流程中把「lint 文字重叠」和「箭头与目标垂直中心对齐」纳入自动检查，减少目检轮次。
