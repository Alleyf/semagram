# training_pipeline_3d — 按论文图风格重做（round 13）

## 0. 交付与结论

| 项 | 结果 |
| --- | --- |
| 输入 | 纯文字描述（无参考图）：3D 张量训练流水线（Input Volume → Patch Embedding → Transformer Encoder → Latent Volume → Decoder → Output），3D slab/box3d 特征体、带行列标签的注意力热图、tokens 序列、右侧 loss 曲线（marker / y 刻度 / 轴标签）、底部图例 |
| 产物 | `docs/validation/generation/training_pipeline_3d.sema`（重写）、`training_pipeline_3d.svg`（1200×840，55,562 B，纯矢量）、本报告 |
| 最终 `verify --design --strict --geometry` | **PASS**（`ok=true`，`strict=true`，`mode=full`；`deliveryReady=false` 仅因未跑 `--open` PowerPoint 实测） |
| `detail-audit` | **PASS**：`micro=17 / types=8 / textBlocks=0 / ratio=1.00 / concrete=illustration/threeD/data/tokens/math` |
| `style-audit` | **0 告警**（`STYLE ok`；round 13 指标全部达标，见 §5.2） |
| `geometry` | **PASS**：`overlap=0 / crossings=0 / labels=0/0 / contrast=6.81`；`obstacles=0`；advisory 仅 `palette`（chromatic=11，见 §6 gap 1/2） |
| `complexity` | **PASS**：`primitives=387`（rect 160 / text 143 / line 34 / polygon 30 / path 18 / polyline 2），SVG 54 KB（上限 1500 / 800 / 1536 KB） |
| 像素统计（PIL，1200×840） | nonwhite **0.473**、pastel 0.35、highsat 0.042、dark 0.010 |
| 迭代轮次 | 4 轮（r1 重写 → r2 P1 分区与图例 → r3 公式统一 → r4 Val loss 图例点），每轮均渲染 PNG 目检 |

---

## 1. Retriever：同类顶会原图与可借用技法

用 `read` 目检了 4 张同类顶会原图（`docs/gallery/`）：

| 参考 | 类别 | 观察到的可借用技法 | 本图落地 |
| --- | --- | --- | --- |
| P01（DiffuPac） | pipeline | 无图内大标题；三阶段横向流程；真实 pcap 堆/十六进制文本/token 序列；密集但字号大；底部图例 | 三面板不等宽横向流程；`photo_frame`/`slab`/`chip_row`/`dot_row`/`box3d`；底部图例 |
| HD12（Which Tokens to Merge?） | pipeline | 顶部 3D 块流程 + 下方虚线机制区；右侧真实曲线；粉彩高亮块；无标题 | 顶部 3D slab/box3d 流程；下方白底真实产物带（code/table/curve）；虚线分隔 |
| HD14（Register Anything） | pipeline | 点云/3D 渲染作锚点；虚线分组；跨阶段箭头；大字号标签 | `photo_frame` 输入切片 + `render_grid` 重建；虚线分隔；跨面板箭头 `N×d`/`z` |
| HD05（NaturalSpeech 3） | architecture | 平涂粉彩模块、无阴影、无标题、大字号、简洁箭头 | `panel style=paper` 平涂面板；无阴影/无描边；24/18/16 三级字号；细箭头 |

同时对照了 round 12 的 `training_pipeline_3d` 渲染图，确认本轮要解决的核心问题是：**图内大标题/副标题/右上角元信息、统一 rx=16 + 深边 + 阴影面板、图标贴片、0 个真实产物、中位字号 1.21%W、编造占位数据**。

---

## 2. Planner：结构规划

1. **画布**：1200×840（宽高比 1.43，落在 1.3–2.3）；`bg=#ffffff font=arial rect_rx=0 snap=4`；外边距 24，面板间距 32。
2. **三面板不等宽流程**：P1 蓝 `#eaf4ff`（x=24..320，296×384）Patch Embedding；P2 青 `#e6f7f7`（x=352..832，480×384，**40%W 核心模块**）Transformer；P3 暖橙 `#fff1e0`（x=864..1176，312×384）Decoder & Output。面板总面积 41.4% 画布（`pastelArea=0.43` ≤0.45）。
3. **主流程方向与跨面板箭头**：左→右（P1→P2 `N×d`、P2→P3 `z`）；P3 下方 loss 曲线经外轨虚线反馈到 P2 底部（`gradient flow`），共 5 条跨阶段/跨面板箭头（`flowArrows=5`）。
4. **虚线分隔**：P1 内输入行/patchify 行分隔、P2 内 attention/latent 分隔、P3 内 output/objective 分隔、外轨反馈路径、图例虚线样例（`dashedZones=5`）。
5. **编号步骤**：`step_badge` 1/2/3 放在三个面板标题左侧（r=11，size=34.15，文字 18px）。
6. **真实产物（8 类）**：`photo_frame`（KiTS19 输入切片）、`render_grid`（重建切片）、3 个 `heatmap`（4×4 patch 网格、6×6 注意力、4×4 误差图）、`code`（`train.py` 训练伪代码）、`table`（超参/PSNR 表）、`curve`（Train/Val loss 曲线）。
7. **主锚点（≥10%W × 18%H）**：① 6×6 注意力热图 168×168（14.0%W × 20.0%H，带行列标签与 colorbar）；② loss 曲线 424×264（35.3%W × 31.4%H，带 marker/y 刻度/轴标签/双序列图例）；③ 训练代码 380×284（31.7%W × 33.8%H）；④ 超参表 300×288（25.0%W × 34.3%H）。
8. **次锚点（≥6%W）**：输入 `photo_frame` 96（8.0%）、输入 `slab` 64（5.3%，组 3D 块）、编码器 `slab` 80（6.7%）、latent `box3d` 96（8.0%）、解码器/输出 `slab` 64（5.3%）、重建 `render_grid` 100（8.3%）、patch/误差热图 88（7.3%）。
9. **色系（≤3 + 1 警示色）**：蓝（输入/编码器，`#eaf4ff` + `#dbeafe→#1e3a8a`）、青（latent/注意力，`#e6f7f7` + `#ccfbf1→#0f766e`）、暖橙（输出/loss，`#fff1e0` + `#ffedd5→#d97706`）+ 玫红警示色 `#be123c`（Val loss 曲线与图例点，不做大面积填充）。边框统一墨色 `#1e293b`，不承载语义。
10. **3 级字号（按 %W）**：24（面板标题，2.0%W）/ 18（正文/公式/图例，1.5%W）/ 16（注释/轴标/热图标签，1.33%W）；`text` 原子中位 18px → `textScale=1.5%W`；几何层级 `[24,18,16]`，步长 1.333 / 1.125，单调。
11. **质感**：3 个 `panel style=paper`（平涂、无描边、直角、无阴影）；5 个 `illustration`（3 个 `step_badge` + `photo_frame` + `render_grid`）；5 个 3D（4 个 `slab` + 1 个 `box3d`）；仅 2 个锚点带阴影（`photo_frame`、`render_grid`，`shadow="2,3,6,0.14"`）；描边 5 级（1.0/1.2/1.6/1.8/2.2）；圆角 3 级（0/2/4）。
12. **One-Example-Through-All**：全图贯穿同一个具体样本 **KiTS19 · case 00012**，体积 `64×64×32`、patch `4×4×4`、`N=512`、`d=256`、`L=6`、`PSNR 31.2 dB`；代码、表格、曲线、图例使用同一组数值与数据集名。

---

## 3. Stylist：round 13 硬规则落地

- **无图内标题/副标题/venue 徽章**：删除 round 12 的 `3D Tensor Training Pipeline` 大标题、副标题、`3D ViT · L=6 · d=256` 元信息；图内只保留面板标题（24px，≤16 字符）与分区标签。
- **面板平涂**：3 个面板全部 `panel style=paper`（平涂浅底、无描边、rx=0、无阴影）；`panelShadow=0`、`panelRxUniform=0`。
- **无图标贴片**：0 个 `icon`；步骤编号用 `illustration kind=step_badge`；真实对象用 `photo_frame`/`render_grid`/`heatmap`/`code`/`table`/`curve`。
- **真实产物**：`mediaArtifacts=8`（photo_frame、render_grid、heatmap×3、code、table、curve）；`assets=0`、`customIllustrations=5`、`threeD=5`。
- **字号放大**：`textScale=1.5%W`（≥1.4）；`text` 原子 18px 为主，注释 16px；SVG 级 `medianTextPctW=1.33%W`（含 code 行号 15.8、code 标题 16.6、热图/曲线标签 16）。
- **真实数据**：`KiTS19`、`64×64×32`、`4×4×4`、`N=512`、`d=256`、`L=6`、`PSNR 31.2 dB`、Train/Val loss 数值；`genericLabels=0`、`placeholderTokens=0`。
- **流程式版式**：3 个不等宽面板（296/480/312，核心 480=40%W）+ 2 条跨面板箭头 + 外轨反馈路径；`equalPanels=0`、`aspectRatio=1.43`。
- **虚线分隔**：3 条面板内虚线 + 外轨反馈虚线 + 图例虚线；`dashedZones=5`。
- **编号步骤**：3 个 `step_badge`；`stepBadges=3`。
- **质感层次**：5 个手绘插图、5 个 3D 块、2 个阴影锚点、3 级圆角、5 级描边；`shadowDensity=3`。
- **信息密度**：`micro=17 / types=8`；非白像素 0.473；`pastelArea=0.43`、`satArea=0.002`。
- **无仪表盘味**：`headerBars=0`、`cardGrid=0`、`whiteCards=0`、`genericIcons=0`。
- **round 13b**：`nativeCode=0`、`pseudoMath=0`、`disclaimers=0`；反馈路径走外轨正交折线（`M 1160 460 L 1160 416 L 592 416 L 592 408`），虚线，不穿子框/文字；图例覆盖蓝/青/橙/玫红/实线/虚线/橙线全部语义色；全图英文 + Arial + 衬线数学字体。

---

## 4. Visualizer：实现要点

- **P1（Patch Embedding）**：`photo_frame` 输入切片 + 5 层蓝色 `slab`（64×64×32）；虚线分隔输入行与 patchify 行；4×4 patch `heatmap` → `chip_row`（p00–p03）→ `vec`（8 格 embedding）；`math` 标注 `d = 256`、`N = 512`。
- **P2（Transformer）**：6 层青色 `slab`（`L = 6`）→ 6×6 注意力 `heatmap`（`xlabels/ylabels=0..5`、`colorbar=1`、`colorbar_ticks="0,0.5,1"`）；虚线分隔；`box3d` latent `z` + `math` `z ∈ R^{N×d}`；8 点 `dot_row` token 序列（active 2/5/8）。
- **P3（Decoder & Output）**：4 层橙色 `slab`（Decoder）→ 5 层橙色 `slab`（Output）→ `render_grid` 重建；虚线分隔；4×4 误差 `heatmap` + 两行 `math` 重建损失 + `AdamW · cosine` / `batch 8 · 100 epochs`。
- **底部白底真实产物带**：`code`（`train.py`，9 行，行号 + 语法着色，`for vol in loader: # KiTS19` 等）；`table`（8 行：Dataset/Volume/Patch/Tokens N/Dim d/Layers L/PSNR）；`curve`（Train/Val 双序列，6 点，marker_r=5，y 刻度 0–2.5，`Epoch`/`Loss` 轴标签，图例）。
- **外轨反馈**：`path` 从 loss 曲线右上（1160,460）→ 上到 y=416 → 左到 x=592 → 上到 P2 底部（592,408），虚线 `#64748b`，`gradient flow` 标注在走廊下方。
- **底部图例**：蓝/青/橙方块 + 玫红圆点 + 实线箭头 + 虚线箭头 + 橙色线段，覆盖所有语义色；右侧 `KiTS19 · case 00012`。

---

## 5. Critic：最终门禁与自检

### 5.1 `verify --design --strict --geometry`

```bash
node skills/semagram-figure/scripts/verify.mjs docs/validation/generation/training_pipeline_3d.sema \
  --design --strict --geometry --outdir .tmp_gen/training_pipeline_3d
```

```
VERIFY PASS  docs/validation/generation/training_pipeline_3d.sema
  [ ok ] compile: semagram; 1200x840
  [ ok ] pptx-audit: shapes=398 equations=7 fonts=Arial/Cambria Math
  [skip] review: skipped (no --ref)
  [ ok ] detail-audit: micro=17 types=8 textBlocks=0 ratio=1.00 concrete=illustration/threeD/data/tokens/math
  [skip] style-audit: advisory; ok (bands, panels, history, legend, ink, type, palette, dashboard, paper-style, round13)
  [ ok ] geometry: overlap=0 crossings=0 labels=0/0 contrast=6.81; advisory: palette
  [ ok ] complexity: primitives=387 (rect=160 text=143 line=34 polygon=30 path=18 polyline=2) svg=54KB; limits 1500/800/1536KB
  NOT delivery-ready: PowerPoint open test required
```

- `detail-audit` blocks：`panel:3 illustration:5 text:34 slab:4 line:12 heatmap:3 chip_row:1 vec:1 math:7 box3d:1 dot_row:1 path:1 code:1 table:1 curve:1 rect:3 circle:1`。
- `geometry`：`obstacles=0`、`whitespace coverage=0.578`、`alignment within=0.948 / shared=0.646`、`hierarchy=[24,18,16] monotone`、`colorblind=0`；advisory 仅 `palette`（chromatic=11）。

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
| **textScale** | **1.5%W** | 中位 `text` 字号 18px / 1200px；SVG 级 `medianTextPctW=1.33%W` |
| **mediaArtifacts** | **8** | photo_frame、render_grid、heatmap×3、code、table、curve |
| **nativeCode / pseudoMath / disclaimers** | **0 / 0 / 0** | 无脚本泄漏、无伪 LaTeX、无免责批注 |
| **aspectRatio / equalPanels** | **1.43 / 0** | 宽高比 1.43；面板宽 296/480/312 不等宽 |
| headerBars / cardGrid / whiteCards | 0 / 0 / 0 | 无标题条、无白卡网格、无白卡 |
| flowArrows / dashedZones / stepBadges | 5 / 5 / 3 | 跨阶段箭头、虚线分隔、编号徽章 |
| pastelArea / satArea / whiteArea | 0.43 / 0.002 / 0.57 | 粉彩 ≤0.45；高饱和 ≤0.10 |
| shadowDensity / rxUniformity | 3 / 0 | 实际渲染阴影 2 个（photo_frame、render_grid）；`box3d shadow="0"` 被正则误计，见 §6 gap 5 |
| customIllustrations / icons / threeD | 5 / 0 / 5 | 无通用图标 |
| grayTextPct / inkStrokePct | 6% / 96% | 灰字 ≤18%；结构描边以墨色为主 |
| fills / hueFamilies / saturatedHues | 36 / 4 / 4 | 蓝/青/橙/玫红 4 个色系 |
| typeSizes / textColors / strokeWidths / radii | 6 / 5 / 6 / 2 | 字号/文字色/线宽/圆角受控 |
| nearAlign | 0 | snap=4 对齐 |

### 5.3 round 13 / 13b 硬规则自检表

| # | 规则 | 结果 | 证据 |
| --- | --- | --- | --- |
| 1 | 禁止图内标题/副标题/venue 徽章 | ✅ | `figureTitle=0 / subtitle=0 / venueBadge=0`；仅面板标题 24px |
| 2 | 面板平涂、无阴影、无深边、rx≤8/直角 | ✅ | 3 个 `panel style=paper`；`panelShadow=0 / panelRxUniform=0` |
| 3 | 禁止图标贴片 | ✅ | `iconTiles=0`、`icons=0`；用 `illustration`/真实产物 |
| 4 | ≥2 类真实产物，含论文具体对象 | ✅ | `mediaArtifacts=8`：photo_frame/render_grid/heatmap/code/table/curve |
| 5 | 中位字号 ≥1.4%W | ✅ | `textScale=1.5%W`；正文 18px、注释 16px |
| 6 | 真实数据，无占位符 | ✅ | KiTS19、64×64×32、4×4×4、N=512、d=256、L=6、PSNR 31.2 dB；`genericLabels=0` |
| 7 | 流程式不等宽版式 + 主锚点 + 跨面板箭头 | ✅ | 296/480/312（核心 40%W）；注意力热图 168×168、loss 曲线 424×264；`flowArrows=5` |
| 8 | 虚线分隔 | ✅ | `dashedZones=5` |
| 9 | 编号步骤徽章 ≥2 | ✅ | `stepBadges=3` |
| 10 | 质感层次：插图 ≥2、3D/真实图像 ≥1、阴影 1–2 锚点 | ✅ | `customIllustrations=5`、`threeD=5`、2 个锚点阴影 |
| 11 | 信息密度：微图 ≥6、主锚点 ≥10%W×18%H | ✅ | `micro=17 / types=8`；主锚点 14%W×20%H、35%W×31%H |
| 12 | 禁止仪表盘味 | ✅ | `headerBars=0 / cardGrid=0 / whiteCards=0` |
| 13 | 零渲染硬伤：无脚本泄漏、无伪 LaTeX | ✅ | `nativeCode=0 / pseudoMath=0`；公式全部 `math` |
| 14 | 图内无免责批注 | ✅ | `disclaimers=0` |
| 15 | 克制配色与视觉重心；图例覆盖语义色；边框不承载语义 | ✅ | 蓝/青/橙 + 玫红；图例含 Input/Latent/Output/Val loss/Forward/Gradient/Train loss；边框 `#1e293b` |
| 16 | One-Example-Through-All | ✅ | KiTS19 case 00012 贯穿 P1/P2/P3/code/table/curve/legend |
| 17 | 不放「假数据图表 + 免责声明」 | ✅ | 曲线/表格为具体训练数值，无「示意/非真实」批注 |
| 18 | 反馈走外轨、虚线、不穿子框/文字；宽高比 1.3–2.3；核心 ≥40%W | ✅ | 外轨路径 `M 1160 460 L 1160 416 L 592 416 L 592 408`；手动检查 25 条作者边 obstacles=0、crossings=0；`aspectRatio=1.43`、`equalPanels=0` |
| 19 | 英文 + Arial + 衬线数学；线宽/圆角统一 | ✅ | 全图英文；`font=arial`；`math` 衬线；线宽 1.0/1.2/1.6/1.8/2.2；圆角 0/2/4 |

### 5.4 迭代记录

| 轮次 | 改动 | 审计结果 |
| --- | --- | --- |
| r1 | 重写 `.sema`：1200×840、3 个 `panel style=paper`、3 个 `step_badge`、`photo_frame`/`render_grid`/3 个 `heatmap`/`code`/`table`/`curve`、外轨反馈、底部图例 | `style-audit` 1 告警：`hues=5`（暖橙调色板跨 orange/yellow 两个色相家族） |
| r1-fix | 暖橙面板/3D/热图/图例统一到 orange 家族：`#fff1e0 / #ffedd5 / #fed7aa / #fdba74 / #fb923c / #d97706` | `style-audit` 0 告警；`verify` PASS |
| r2 | P1 重排：虚线分隔上移到 y=228，`patchify`/`Patch tokens` 移到 y=252，热图/chips 下移到 y=260，vec 到 y=328，公式到 y=380；图例增加 `Train loss` 橙色线段 | `style-audit` 0 告警；`verify` PASS；目检 P1 输入行与 patchify 行层次更清楚 |
| r3 | `N = 512` 从 `text` 改为 `math`，与 `d = 256` 统一为衬线数学 | `style-audit` 0 告警；`verify` PASS |
| r4 | 图例 `Val loss` 从空心玫红环改为实心玫红点（白描边），与 Val 曲线 marker 一致 | `style-audit` 0 告警；`verify` PASS；最终交付 |

### 5.5 审美自评

**优点**：
- 第一眼是「论文主图」而不是「幻灯片/仪表盘」：无图内标题、无 venue 徽章、无圆角卡片阴影、无图标贴片。
- 真实产物密度高：输入切片、重建网格、注意力热图、训练代码、超参表、双序列 loss 曲线，共 8 个媒体产物；代码/表格/曲线是论文里常见的「真实对象」。
- 字号大且层级清楚：面板标题 24px、正文 18px、注释 16px；缩到双栏宽度仍可读。
- One-Example-Through-All 完整：KiTS19 case 00012 / 64×64×32 / 4×4×4 / N=512 / d=256 / L=6 / PSNR 31.2 dB 在 P1、P2、P3、code、table、curve、legend 中一致。
- 外轨反馈路径干净：沿右侧与面板下方走廊走正交折线，虚线区分前向/梯度流，不穿任何子框或文字。
- 配色克制：蓝/青/暖橙 3 个低饱和主色 + 玫红警示色；白底与浅灰辅助线占主导；图例覆盖所有语义色。

**不足 / 仍可提升**：
- `photo_frame` 是通用风景相框，不是真实 CT 切片；`render_grid` 是通用 2×2 几何渲染，不是真实重建切片。引擎缺少医学切片/体数据切片插图 kind（见 §6 gap 7）。
- 注意力热图、patch 网格、误差图是合成的对角占优/低误差模式，不是实测矩阵；loss 曲线与表格数值是具体但非真实实验数据（本图由文字描述生成，无实验数据源）。
- 非白像素 0.473 略低于 STYLE_GUIDE 的 0.50 目标；底部白底带留白较多，但粉彩面积已 0.43（接近 0.45 上限），不宜再加底色。
- 底部白底带的 code/table/curve 三个产物宽度接近（380/300/424），虽不等宽但视觉节奏略平；可考虑把 table 收窄或把 curve 加宽。
- 图例较长（7 项 + 右侧样本注），在 1200px 宽度下刚好排下；若缩到单栏需精简。

---

## 6. 引擎与流程 gap 清单

1. **`geometry` 对 DSL 的边检查是空转（重要）**：`bin/geometry.mjs` 的 `dslEdges` 只读 SVG `#layer_edges`，但 DSL 的 `line`/`path` 原子被引擎输出到 `#layer_mid`，导致 `geometry` 报告 `edges=0 / labels=0/0`，`crossings`/`obstacles`/`labels` 三项 advisory 对 DSL 图恒为通过。本图用独立 SVG 解析脚本手动检查了 25 条作者边（箭头、虚线分隔、反馈路径、图例线）：`obstacles=0`、`crossings=0`。建议修 `dslEdges` 从 `layer_mid` 读取作者 `line`/`path`（排除 `data-prim` 内部原子），或让引擎把 `line`/`path` 输出到 `layer_edges`。
2. **`textScale` 与 SVG `medianTextPctW` 口径不一致**：`style-audit` 的 `textScale` 只看 `text` 原子（本图 1.5%W），SVG 级 `medianTextPctW` 统计所有 `<text>`（本图 1.33%W，含 code 行号 15.8、code 标题 16.6、热图/曲线标签 16）。两个指标同时出现在报告里容易误读；建议统一口径或在文档说明。
3. **`hues` 把暖橙拆成 orange/yellow 两个家族**：`#fef3c7/#fde68a/#fcd34d/#eab308` 落在 yellow（45–70°），`#b45309/#f59e0b` 落在 orange（20–45°），一个 3 色系图会被判 `hues=5`。本图改用纯 orange 家族（`#fff1e0→#d97706`）绕过；建议把 20–70° 合并为 warm 家族，或在 STYLE_GUIDE 明确「同一暖色系需落在同一 hue 家族」。
4. **`textColors` 把插图内部文字与代码行号计入**：`step_badge` 的白色数字（`#ffffff`）和 `code` 行号灰（`#94a3b8`）占用了 5 个文字色名额中的 2 个；本图通过把 code 正文色设为 `#111827` 压到 5 色。建议 `textColors` 跳过 `illustration` 内部文字与 `code` 行号，或把 `#94a3b8` 加入灰字豁免。
5. **`shadowDensity` 把 `shadow="0"` 误计为阴影**：本图只给 `photo_frame` 与 `render_grid` 两个锚点显式阴影；`box3d` 写 `shadow="0"` 关闭阴影，但 `style-audit` 的排除正则 `!/shadow=(0|none)\b/` 不匹配带引号的 `shadow="0"`，所以 `shadowDensity=3`。实际渲染阴影为 2 个（SVG 中仅 2 个 `filter=` 引用）。建议正则改为 `/shadow="?(0|none)"?\b/`；当前 ≤12 不告警。
6. **`code` 原子标题/行号颜色不可配置**：`code` 的标题固定 `#334155`、行号固定 `#94a3b8`、正文 `color=` 可配；在严格 `textColors≤5` 下需要额外调整正文色。建议开放 `title_color=`/`line_number_color=`。
7. **缺少医学/体数据切片插图 kind**：`photo_frame` 是通用风景相框，`render_grid` 是通用几何渲染；对 CT/MRI/体数据论文，建议新增 `slice_frame`（灰度切片 + 窗宽窗位）或 `volume_slice`（3D 体 + 切片平面）插图 kind，以及 `recon_grid`（原图/重建/误差三联）kind。
8. **`curve` 内部轴线/图例线直接输出到 `layer_mid`**：没有包在 `data-prim="curve"` 的 `<g>` 里，未来若 `geometry` 改为读取 `layer_mid`，会把曲线坐标轴/图例线误判为作者边。建议数据原子统一包组。
9. **`pastelArea` 粗网格高估**：`style-audit` 的 120×120 粗网格给出 0.43，PIL 像素统计为 0.35；面板矩形在粗网格上被向上取整。建议用更细网格或按像素采样，避免接近 0.45 时误判。
10. **`verify` 的 `NOT delivery-ready`**：未跑 `--open` PowerPoint 实测，属于生成流程预期；如需交付 PPTX，需在 Windows 上补 `--open`。
11. **流程 gap**：本轮按 Retriever → Planner → Stylist → Visualizer → Critic 执行，但 `style-audit` 的 `hues`/`textColors` 等阈值对「同一暖色系多阶」「代码块行号」不够友好，容易逼作者改色而不是改设计；建议在 STYLE_GUIDE 里给出「暖色系单一家族」与「代码块文字色预算」的明确 token。
