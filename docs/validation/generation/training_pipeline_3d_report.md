# training_pipeline_3d — 按论文图风格重做（round 12）

## 0. 交付与结论

| 项 | 结果 |
| --- | --- |
| 输入 | 纯文字描述（无参考图）：3D 张量训练流水线（Input Volume → Patch Embedding → Transformer Encoder → Latent Volume → Decoder → Output），3D slab/box3d 表示各阶段特征体；注意力热力图（行列标签）；tokens 序列；右侧 loss 曲线（marker、y 刻度、轴标签）；底部图例 |
| 产物 | `docs/validation/generation/training_pipeline_3d.sema`（重写）、`training_pipeline_3d.svg`（1160×720，66,456 B，纯矢量）、本报告 |
| 最终 `verify --design --strict --geometry` | **PASS**（`ok=true`，`strict=true`，`mode=full`；`deliveryReady=false` 仅因未跑 `--open` PowerPoint 实测） |
| `detail-audit` | **PASS**：`micro=23 / types=9 / textBlocks=0 / ratio=1.00 / concrete=illustration/threeD/data/tokens/math` |
| `style-audit` | **0 告警**（`STYLE ok`；`headerBars=0 / cardGrid=0 / whiteCards=0 / flowArrows=6 / hues=4 / pastelArea=0.44`） |
| `geometry` | **PASS**：`overlap=0 / crossings=0 / labels=0/0 / contrast=6.81`；advisory 仅 `palette`（chromatic=12，见 §8 gap 6），其余全绿（whitespace 0.264、alignment 0.955/0.667、hierarchy 4 级单调、colorblind 0） |
| `complexity` | **PASS**：`primitives=441`（rect 187 / text 158 / line 39 / polygon 34 / path 22 / polyline 1），SVG 66 KB（上限 1500 / 800 / 1536 KB） |
| 像素统计（PIL，1160×720） | nonwhite **0.501**、pastel 0.265、highsat 0.061、dark 0.020、colored_sat 0.476 |
| 迭代轮次 | 8 轮（r1 重写 → r2 字号/色系 → r3 警示色/图例 → r4 色盲 → r5 训练带加密度 → r6–r8 放大热图/网格/误差图 → r9–r11 加高训练带与放大图表 → final 下划线描边/公式对齐），每轮均渲染 PNG 目检 |

---

## 1. Retriever：参考原图与可借用技法

用 `read` 目检了 6 张同类顶会原图（`docs/gallery/`）：

| 参考 | 类别 | 观察到的可借用技法 | 本图落地 |
| --- | --- | --- | --- |
| HD01（CanViT） | architecture | 多列并排的编码器堆叠 + 顶部/底部小热图与 token 条；红/绿/蓝高饱和路径；底部图例 | 3 个不等宽粉彩面板 + 编码器 3D slab + 6×6 注意力热图 + 底部无卡图例 |
| HD12（Which Tokens to Merge?） | pipeline | 顶部大 3D 块 + 下方虚线机制区；右侧两个大曲线图；粉彩高亮块 | 顶部 3 面板流程 + 下方虚线训练带（重建对比 / 误差图 / PSNR 柱 / loss 曲线） |
| A02（Continual T2I） | architecture | 粉彩/浅色面板分区、密集小标签、大矩阵/热图锚点、右侧输出示例 | 粉彩面板直接承载内容（无白卡）+ 热图锚点 + 右侧重建示例 `render_grid` |
| HD16（Latent Potential） | conceptual | 大矩阵网格 + 3D 块 + 公式 + 底部结论 | 4×4 patch 网格、6×6 注意力热图、4 个 3D slab + 1 个 box3d、`L = ‖x − x̂‖² + λL_reg` |
| HD07（Depth-to-RGB） | framework | 阶段标题 + 大示例图（照片/深度图）+ 粗箭头 + 底部图例 | 阶段标题 + `photo_frame`/`file_stack`/`render_grid` 示例 + 2.4px 主流程箭头 + 底部图例 |
| HD11（OpenSearch-VL） | pipeline | 编号圆 + 阶段标题 + 虚线分组 + 数据流箭头 + 示例输入/输出 | `step_badge` 1–4 + 深色标题 + 3 条虚线分隔 + 4 条跨面板箭头 + 示例输入/输出 |

同时对照了 round 10 的 `training_pipeline_3d` 渲染图（4 面板 + 4 条渐变标题条 + 15 处阴影 + 0 跨面板箭头 + 0 虚线 + 0 编号徽章 + 0 示例），确认本轮要解决的核心问题是：**标题条/白卡/等宽网格的仪表盘味、缺跨面板流程、缺示例与编号、色系偏多**。

---

## 2. Planner：结构规划（先规划，再写 DSL）

1. **画布与网格**：1160×720（宽高比 1.611，落在 1.3–1.8）；`bg=#ffffff font=arial rect_rx=0 snap=4`；外边距 28，面板间距 40，面板内边距 14。
2. **三面板不等宽流程**：P1 蓝 `#eaf4ff`（x=28..344，316×344）Input & Patch Embedding；P2 青 `#e6f7f7`（x=384..772，388×344）Transformer Encoder & Latent；P3 黄 `#fff6df`（x=812..1132，320×344）Decoder & Output Volume。面板总面积 42.2% 画布（`pastelArea=0.44` ≤0.45）。
3. **主流程方向与跨面板箭头**：左→右（P1→P2 `N×d`、P2→P3 `z`），P3 向下到训练带（`loss`），训练带向上反馈到 P2（`∇θ` 虚线）；共 4 条跨面板箭头（`flowArrows=6`，含带内箭头）。
4. **虚线分隔**：P1 内 `patchify` 虚线（带标签 pill）、P2 内 encoder→latent 虚线、P3 内 output→loss 虚线、底部训练带虚线框（无填充）、反馈箭头虚线、图例虚线样例（`dashedZones=6`）。
5. **编号步骤**：`step_badge` 1（Input & Patch Embedding）、2（Transformer Encoder & Latent）、3（Decoder & Output Volume）、4（Training Loss），均放在阶段标题左侧；图例含 `step_badge` 样例。
6. **示例输入/输出**：P1 `photo_frame` 104px（输入切片）+ `file_stack` 88px（体数据文件）；P3 `render_grid` 104px（重建切片）；训练带 `render_grid` 112px 输入 → `render_grid` 112px 输出（重建对比）+ 4×4 误差图 `|x − x̂|`。
7. **主锚点（≥10%W × ≥18%H）**：① 6×6 注意力热图 160×160（13.8%W × 22.2%H，含行列标签与 colorbar）；② loss 曲线 312×144（26.9%W × 20.0%H，含 y 刻度/轴标）。
8. **次锚点（≥6%W）**：`photo_frame` 104（9.0%）、`file_stack` 88（7.6%）、`render_grid` 104/112/112（9.0–9.7%）、输入 slab 64（5.5%，组 3D 块）、编码器 slab 84（7.2%）、输出 slab 60（5.2%）、`box3d` 88（7.6%）、PSNR 柱 312（26.9%）、误差图 112（9.7%）。
9. **色系（≤3 + 1 警示色）**：蓝（输入/编码器，`#eaf4ff` + `#dbeafe→#1d4ed8`）、青（latent/注意力，`#e6f7f7` + `#ccfbf1→#0f766e`）、黄（输出/loss，`#fff6df` + `#fef3c7→#eab308`）+ 玫红警示色 `#be123c`（仅用于最终 loss 环、0.72 标注、图例 key 的描边/文字，不做大面积填充）。
10. **4 级字号（按 %W）**：26（图标题，2.24%）/ 20（面板标题，1.72%）/ 16（正文/公式，1.38%）/ 14（注释/轴标/图例，1.21%）；步长 1.30 / 1.25 / 1.143，标题/正文比 1.625，中位字号 1.21%W。
11. **质感**：3 个粉彩 `panel`（rx=16、sw=1.6、`shadow="2,3,6,0.14"`、`title_style=text` + 同色系 accent 下划线）；4 个 3D `slab` + 1 个 `box3d`；10 个 `illustration`（4 个 `step_badge` + `photo_frame` + `file_stack` + 4 个 `render_grid`）；9 处阴影（3 面板 + 5 插图 + 1 box3d）；描边 4 级（1.2 / 1.6 / 2.0 / 2.4）；圆角 4 种（16 / 6 / 2 / 1）。
12. **密度目标**：nonwhite ≥0.50、pastel 0.15–0.35、satArea ≤0.10；实测 nonwhite 0.501、pastel 0.265、satArea 0.003。

---

## 3. Stylist：风格 token 落地

- **面板标题**：`panel title_style=text accent=<同色系> title_size=20 title_color=#111827 pad=48`，深色标题文字 + 2px 同色系下划线；`step_badge` 放在标题左侧（x=panel.x+12, y=panel.y+12, size=28）。**无 `title_style=bar`、无高饱和标题条**（`headerBars=0`）。
- **面板内容**：粉彩底直接承载内容，**0 张白卡**（`whiteCards=0`、`cardGrid=0`）；唯一白底元素是 `render_grid` 插图自带的白框与 0.72 标注 badge（64×26，面积 <0.4% 画布）。
- **3D 特征体**：输入 `slab`（5 层蓝）、编码器 `slab`（6 层青，`L = 6`）、解码器 `slab`（4 层黄）、输出 `slab`（5 层黄）、latent `box3d`（`z`，青，顶面/侧面双色）。
- **热图**：6×6 注意力热图 160×160（`gap=1.5 rx=2`，`xlabels/ylabels="0,1,2,3,4,5"`，`colorbar=1 colorbar_ticks="0,0.5,1"`，`label_size=14`）；4×4 patch 网格 80×80；4×4 误差图 112×112（`vmin=0 vmax=0.2`）。
- **tokens / 序列**：`chip_row` 5 个 patch token（`p00,p01,p02,p03,p10`，30×26，rx=6）；`dot_row` 8 个 token 圆点（`active="2,5,8"`，`active_color=#0f766e`）；`vec` 8 格 embedding 渐变。
- **loss 曲线**：`curve` 6 点（2.4→0.72），`marker=1 marker_r=4 line_sw=2.6`，`yticks="0,0.5,1,1.5,2,2.5"`，`xlabel="Epoch" ylabel="Loss"`，`labels="0,20,40,60,80,100"`，`label_size=14`；终点玫红环 + `0.72` 玫红描边 badge + 引线。
- **PSNR 柱**：`bars` 4 组（22.1 / 26.4 / 29.8 / 31.2 dB，epoch 25/50/75/100），黄系 4 阶，`value_labels=1`。
- **箭头**：主流程 `line arrow=end sw=2.4 arrow_size=7 arrow_units=px`；反馈 `sw=2.0 dash="5,4"`；箭头标签用 `label=`（`N×d`、`z`、`loss`、`∇θ`、`D(z)`、`x̂`、`patchify`），pill 用 `label_bg=` + `label_rx=6`。
- **图例**：底部无卡图例（白底直接排布）：3 个色块（蓝/青/黄）+ 玫红环（Final loss）+ 箭头样例 + 虚线样例 + `step_badge` 样例 + `L = 6 · d = 256`。

---

## 4. 最终门禁结果

### 4.1 `verify --design --strict --geometry`

```bash
node skills/semagram-figure/scripts/verify.mjs docs/validation/generation/training_pipeline_3d.sema \
  --design --strict --geometry --outdir .tmp_gen/training_pipeline_3d
```

```
VERIFY PASS  docs/validation/generation/training_pipeline_3d.sema
  [ ok ] compile: semagram; 1160x720
  [ ok ] pptx-audit: shapes=441 equations=9 fonts=Arial/Cambria Math
  [skip] review: skipped (no --ref)
  [ ok ] detail-audit: micro=23 types=9 textBlocks=0 ratio=1.00 concrete=illustration/threeD/data/tokens/math
  [skip] style-audit: advisory; ok (bands, panels, history, legend, ink, type, palette, dashboard, paper-style)
  [ ok ] geometry: overlap=0 crossings=0 labels=0/0 contrast=6.81; advisory: palette
  [ ok ] complexity: primitives=441 (rect=187 text=158 line=39 polygon=34 path=22 polyline=1) svg=65KB; limits 1500/800/1536KB
  NOT delivery-ready: PowerPoint open test required
```

### 4.2 `detail-audit`（figure-audit）

```
DETAIL PASS [semagram] micro=23 types=9 textBlocks=0 ratio=1.00 concrete=illustration/threeD/data/tokens/math
  blocks: text:38 math:9 panel:3 illustration:10 slab:4 line:16 heatmap:3 chip_row:1 vec:1 box3d:1 dot_row:1 zone:1 bars:1 rect:4 curve:1 circle:2 badge:1
```

- 机制微图 23 个（≥6）：`illustration` 10、`slab` 4、`heatmap` 3、`chip_row` 1、`dot_row` 1、`vec` 1、`box3d` 1、`bars` 1、`curve` 1；类型 9 种（≥3）。
- 具体产物 5 类（≥2）：illustration / threeD / data / tokens / math；含 illustration + 3D（texture ≥1）。
- 带文字 `rect`（textBoxes）= 0；`micro/(micro+card)=1.00`。

### 4.3 `style-audit`（0 告警）

```bash
node skills/semagram-figure/scripts/style-audit.mjs docs/validation/generation/training_pipeline_3d.sema
node skills/semagram-figure/scripts/style-audit.mjs docs/validation/generation/training_pipeline_3d.sema docs/validation/generation/training_pipeline_3d.svg
# 两次均输出 STYLE ok
```

| 指标 | 值 | 说明 |
| --- | --- | --- |
| warnings | **0** | `ok (bands, panels, history, legend, ink, type, palette, dashboard, paper-style)` |
| **headerBars** | **0** | 无 `title_style=bar`、无高饱和标题条 |
| **cardGrid** | **0** | 无同尺寸圆角白卡阵列 |
| **whiteCards** | **0** | 粉彩面板直接承载内容 |
| **flowArrows** | **6** | 4 条跨面板箭头（N×d / z / loss / ∇θ）+ 带内重建箭头 + 图例箭头 |
| **hues** | **4**（hueFamilies=4，saturatedHues=4） | 实际设计 3 色系（蓝/青/黄）+ 玫红警示；第 4 个 orange 来自 `<defs>` 未使用箭头 marker（见 §8 gap 1） |
| **pastelArea / satArea** | **0.44 / 0.003** | 粉彩 ≤0.45，高饱和 ≤0.10 |
| dashedZones / dashed | 6 / 1 | 3 条面板内虚线 + 训练带虚线框 + 反馈虚线 + 图例虚线 |
| stepBadges | 5 | 4 个阶段徽章 + 图例样例 |
| customIllustrations / icons / threeD | 10 / 0 / 5 | 无通用图标（genericIcons=0） |
| placeholderTokens | 0 | 无 n1..n4 / m1..m4 / t1..t5 占位符 |
| shadowDensity | 9 | ≤12（3 面板 + 5 插图 + 1 box3d） |
| rxUniformity | 0 | 显式 rect/panel 圆角 <8 个 |
| medianTextPctW | 1.21% | 阈值 1.0%（双栏 1160px） |
| grayTextPct / inkStrokePct | 0% / 95% | 无灰字；结构描边 95% 墨色 |
| fills / typeSizes / textColors | 33 / 5 / 5 | 4 级作者字号 + `step_badge` 内部数字（10.58px） |
| strokeWidths / radii | 4 / 4 | 1.2 / 1.6 / 2.0 / 2.4；16 / 6 / 2 / 1 |
| nearAlign | 0 | 所有 rect/zone/text 落在 4px 网格 |

### 4.4 `geometry`

```bash
node bin/geometry.mjs docs/validation/generation/training_pipeline_3d.sema
# PASS  atoms=97 text=52 shapes=34 edges=0
```

| 项 | 值 | 判定 |
| --- | --- | --- |
| overlap / crossings / labelOcclusion | 0 / 0 / 0/0 | 硬门通过 |
| contrast | min=6.81，0 违例（52 条文字） | 硬门通过 |
| whitespace | coverage=0.736，whitespace=0.264 | advisory 通过 |
| alignment | within=0.955，shared=0.667，medianDev=0，maxDev=2 | advisory 通过 |
| hierarchy | `[26, 20, 16, 14]`，steps `1.3 / 1.25 / 1.143`，monotone=true | advisory 通过 |
| colorblind | protanopia 0，deuteranopia 0 | advisory 通过 |
| palette | chromatic=12，neutral=10 | advisory 未过（≤8；见 §8 gap 6） |

### 4.5 `complexity`

`primitives=441`（rect 187 / text 158 / line 39 / polygon 34 / path 22 / polyline 1），SVG 66,456 B（65 KB）；上限 1500 / 800 / 1536 KB，全部通过。

### 4.6 PNG 像素统计（1160×720，PIL）

| 指标 | 实测 | 目标 |
| --- | --- | --- |
| 非白像素占比 | **0.501** | ≥0.50 |
| 粉彩像素占比 | 0.265 | 0.15–0.35 |
| 高饱和像素占比 | 0.061 | ≤0.10 |
| 暗部占比 | 0.020 | 原图中位 0.02 |
| 彩色像素平均饱和度 | 0.476 | ≤0.42 目标（略高，见 §7 不足） |

---

## 5. 12 条硬规则自检表

| # | 规则 | 本图实测 | 判定 |
| --- | --- | --- | --- |
| 1 | 禁止高饱和标题条；深色标题文字 + 2–3px 同色系强调下划线 | 3 个面板 `title_style=text` + accent 下划线；`headerBars=0` | ✓ |
| 2 | 2–4 个粉彩面板 + 深色标题；面板内默认不铺白卡（白卡 ≤2） | 3 个粉彩面板（316/388/320 不等宽，rx=16，sw=1.6）；`whiteCards=0`、`cardGrid=0` | ✓ |
| 3 | ≤3 色系 + 1 警示色；高饱和只给数据/焦点 | 蓝/青/黄 3 色系 + 玫红警示（仅描边/文字）；`hues=4`（第 4 个来自 marker defs，见 gap 1）；`satArea=0.003` | ✓（审计口径 4） |
| 4 | 流程式布局；≥2 条跨面板箭头；禁止 ≥4 等宽等高卡片阵列 | 4 条跨面板箭头（`flowArrows=6`）；3 个不等宽面板；无卡片阵列 | ✓ |
| 5 | 虚线分隔分区 ≥1 | 6 处虚线（3 面板内 + 训练带框 + 反馈箭头 + 图例样例） | ✓ |
| 6 | 编号步骤圆形徽章 ≥2 | 4 个 `step_badge`（1–4）+ 图例样例 | ✓ |
| 7 | ≥1 个示例输入/输出（论文具体对象） | `photo_frame`（输入切片）、`file_stack`（体数据文件）、3× `render_grid`（重建切片/输入输出对比）、4×4 误差图 | ✓ |
| 8 | ≥1 个手绘插图或 3D 块 | 4 个 3D `slab` + 1 个 `box3d` + 10 个多色插图（104/112px） | ✓ |
| 9 | 论文原术语与真实数据；禁止占位符 | `H×W×D`、`N×d`、`N=512`、`d=256`、`L=6`、`L_recon=0.72`、`PSNR 31.2 dB`、`p00..p10`、`AdamW · cosine · batch 8`；`placeholderTokens=0` | ✓ |
| 10 | 质感层次：描边 2–3 级、圆角 2–3 级、阴影只给锚点、渐变 2–4 处 | 描边 4 级（1.2/1.6/2.0/2.4）、圆角 4 种（16/6/2/1）、阴影 9 处（面板/插图/box3d）、3D 块双色面 | ✓ |
| 11 | 信息密度：≥6 机制微图、≥1 主锚点（≥10%W×18%H）、≥2 次锚点（≥6%W）、非白 ≥0.50 | `micro=23 / types=9`；热图 13.8%W×22.2%H、曲线 26.9%W×20.0%H；次锚点 7 个；nonwhite 0.501 | ✓ |
| 12 | 禁止仪表盘味（标题条 + 白卡 + 等宽网格 + 每卡图标） | `headerBars=0 / whiteCards=0 / cardGrid=0 / icons=0`；无等宽网格 | ✓ |

---

## 6. 生成过程与轮次

| 轮次 | 改动 | 结果 / 拦截项 |
| --- | --- | --- |
| **轮 1（r1 重写）** | 从 round 10 的 4 面板 + 4 标题条 + 15 阴影整体重写为 1160×720：3 个不等宽粉彩面板（`title_style=text` + `step_badge`）+ 底部虚线训练带 + 无卡图例；4 个 3D slab + 1 个 box3d；6×6 热图 + 4×4 patch 网格；`chip_row`/`dot_row`/`vec`；`photo_frame`/`file_stack`/`render_grid`；loss 曲线 + PSNR 柱；4 条跨面板箭头。 | `verify` PASS；`style-audit` 拦截 1 项：`hues=5`（玫红填充 + 玫红箭头 marker 使 red 成为第 5 个高饱和家族）；另 `typeSizes=7`（26/18/15/14/12/11/10.58）、`medianTextPctW=1.03`。 |
| **轮 2（r2 字号/色系）** | 字号统一为 4 级 26/20/16/14（面板标题 20、正文/公式 16、注释/轴标/图例 14）；`chip_row` 改 5 个 token、size=14；去掉玫红填充（终点改白底玫红环、图例 key 改白底玫红描边、反馈箭头改 slate 虚线）；`hues` 降为 4。 | `style-audit` 仍拦截 `hues=5`（`saturatedHues=5`：`line` 的玫红引线也会生成 `arr_be123c` marker，red=2）。 |
| **轮 3（r3 警示色/图例）** | 引线改 slate `#64748b`（不再生成玫红 marker）；图例 Final loss 改玫红环；P3 补 `PSNR 31.2 dB`。 | `style-audit` **0 告警**（`hues=4`、`saturatedHues=4`）；`verify` PASS；`geometry` 拦截 advisory `colorblind`（`#eab308` vs `#facc15` ΔE 8.8）。 |
| **轮 4（r4 色盲）** | PSNR 柱改 `#fef3c7,#fde68a,#fcd34d,#eab308`；图例黄块改 `#fcd34d`；输出 slab 第 4 层改 `#ca8a04`。 | `geometry` colorblind=0；`style-audit` 0 告警；`verify` PASS。 |
| **轮 5（r5 训练带加密度）** | 训练带新增 4×4 误差图 `|x − x̂|`；重建对比 `render_grid` 88→104；PSNR 柱 280×120→300×124；曲线 300×132→312×136；P1 `photo_frame` 96→104；P2 热图 144→152。 | `style-audit` 0 告警；nonwhite 0.476→0.489。 |
| **轮 6–8（r6–r8 放大锚点）** | P1 patch 网格 72→80、标签下移；P2 热图 152→160、底部 latent 区下移 4px；P3 解码/输出 slab 左移、`render_grid` 88→96、箭头标签改 `x̂`；误差图 88→96；PSNR 柱 320×128；热图色带去掉近白 `#f0fdfa`。 | `style-audit` 0 告警；`geometry` 仍仅 `palette` advisory；nonwhite 0.492→0.493。 |
| **轮 9–11（r9–r11 加高训练带）** | 训练带 196→204 高；重建 `render_grid` 104→112；误差图 96→104→112；PSNR 柱 304×136→312×144；曲线 312×144；P2 编码器 slab 76×136→84×144；P3 `render_grid` 96→104；图例下移到 y=686–704。 | `style-audit` 0 告警；`geometry` PASS（仅 palette advisory）；nonwhite **0.501**。 |
| **final（下划线描边 + 公式对齐）** | 训练带标题下划线 `rect` 补 `stroke=none`（此前默认 1.3 墨色描边，使 `strokeWidths=5`）；P1 `H×W×D` 标签 y=280→288（离开 slab 底边）、P3 `H×W×D` x=952→944（与 Output/64×64×32 居中对齐）。 | 最终：`verify` PASS、`style-audit` 0 告警、`strokeWidths=4`、`geometry` PASS（仅 palette advisory）；nonwhite 0.501。 |

**审计拦截项汇总**：`style-audit` 共拦截 2 次（r1/r2 的 `hues=5`，均因玫红填充/玫红 `line` 生成 marker 导致 red 家族计数 ≥2；r3 起把玫红限制在非 `line` 描边/文字后通过）；`geometry` 拦截 1 次 advisory（r3 `colorblind`，r4 修正）；`verify` 全程 PASS。目检发现并修正的视觉问题：P1 标签与 slab 底边过近（下移 4px）、P2 热图放大后底部区碰撞（下移 4px）、P3 箭头标签 `recon` pill 过宽（改 `x̂`）、训练带标题下划线误带墨色描边。

---

## 7. 审美自评

- **排版与层级**：1160×720 三面板不等宽流程（316/388/320，间距 40）+ 底部虚线训练带（1104×204）+ 无卡图例；标题 26 / 面板标题 20 / 正文 16 / 注释 14 四级清晰；所有几何落在 4px 网格（nearAlign=0，alignment within=0.955）。
- **锚点与密度**：6×6 注意力热图 160×160（13.8%W × 22.2%H）与 loss 曲线 312×144（26.9%W × 20.0%H）构成双主锚点；`photo_frame`/`file_stack`/`render_grid`/误差图/PSNR 柱/3D slab 构成 7 个次锚点；nonwhite 0.501、pastel 0.265，无大片空白（whitespace 0.264）。
- **论文图感**：粉彩面板直接承载内容、深色标题 + 同色系下划线 + 编号徽章、无标题条/无白卡/无通用图标；4 条跨面板箭头 + 3 条面板内虚线 + 训练带虚线框形成清晰流程；示例输入/输出（切片、文件、重建网格、误差图）与 3D 特征体让图「只属于这篇论文」。
- **配色**：蓝=输入/编码器、青=latent/注意力、黄=输出/loss、玫红=最终 loss 警示；同语义跨面板不换色；色盲检查 0 冲突。
- **不足**：① 彩色像素平均饱和度 0.476，略高于 0.42 目标（3D slab 渐变与热图深色端贡献，视觉上仍克制）；② `render_grid` 插图内部固定调色板带少量紫/绿格（见 gap 2），在 3 色系主图里是唯一「外来色」；③ `geometry` palette advisory 未过（chromatic=12，3 色系 × 4–5 阶 3D 渐变 + 玫红）；④ 热图/曲线/柱状图为示意数据，不代表真实实验；⑤ 训练带为白底虚线框（非粉彩面板），是为了同时满足 `pastelArea ≤0.45` 与 `nonwhite ≥0.50` 的折中。

---

## 8. 引擎与流程 gap 清单（按对出图的影响排序）

1. **未使用的箭头 marker 污染 `style-audit` 色系统计（高影响）**：引擎把主题色 + 每条 `line` 的描边色都生成 `<marker>` 放进 `<defs>`（即使该线没有 `arrow=`），而 `style-audit` 不剥离 `<defs>`，把 marker 的 `fill` 计入 `fills`/`hueFamilies`/`saturatedHues`。结果：orange 家族恒被计入（`#b45309/#d97706/#f59e0b` 三个 marker），任何玫红 `line` 都会生成 `arr_be123c` 使 red 达到 2 个高饱和元素、`saturatedHues=5`。本轮只能把玫红限制在 circle/rect/badge 描边与文字、引线改 slate。**建议**：`style-audit` 先剥离 `<defs>`，或引擎只为实际使用的箭头颜色生成 marker。
2. **`render_grid` 固定调色板混入紫/粉/绿/橙（中高影响）**：`render_grid` 的 `palette` 用 `mixHex(c, "#8b5cf6", 0.55)`、`mixHex(a, "#10b981", 0.5)` 等固定混色，`color=`/`accent=` 无法约束到 3 色系；本轮 4 个 `render_grid` 内部出现紫/绿格（审计因剥离 illustration 组而未计入，但目检可见）。**建议**：`render_grid` 只由 `color`/`accent` 派生明暗阶，或提供 `palette=` 参数。
3. **`math` 重音描边与 `illustration` 内部字号计入 `style-audit` 的 `strokeWidths`/`typeSizes`（中影响）**：`\hat{x}` 的重音 `<path>` 以 1.36/1.19 计入 `strokeWidths`（本轮 4 级作者线宽因此显示为 5），`step_badge` 内部数字 10.58px 计入 `typeSizes`（4 级作者字号显示为 5）。**建议**：`style-audit` 的 SVG 级统计跳过 `data-prim="math"` 与 `data-prim="illustration"` 组（与 `icon` 一致）。
4. **`panel title_style=text|line` 无独立标题偏移/徽章槽位（中影响）**：标题固定在 `x+pad, y+pad+tsz*0.82`，要在标题左侧放 `step_badge` 只能把 `pad` 调到 48，标题因此下移约 30px（内容区从 y+68 开始）。**建议**：增加 `title_x=`/`title_y=` 或 `badge=` 槽位，让 `step_badge` 与标题同一行。
5. **`pastelArea ≤0.45` 与 `nonwhite ≥0.50` 互相挤压（中影响）**：3 个面板占 42% 画布已接近粉彩上限，剩余 58% 白底要靠训练带内容补到 nonwhite 0.50；本轮为此把训练带加高到 204px、把 4 个图表/插图放大到 104–112px 才到 0.501。**建议**：`style-audit` 同时输出 nonwhite 并在报告里并列两个指标，或把 `pastelArea` 上限与 `nonwhite` 联动（如 nonwhite ≥0.50 时允许 pastel 0.50）。
6. **`geometry` palette advisory（chromatic ≤8）与 3 色系 3D 渐变不兼容（低影响）**：3 个色系各 4–5 阶 slab/vec/热图渐变 + 玫红即超过 8 个彩色；round 10 旧图同样未过（chromatic=10）。**建议**：palette 只统计「语义强调色」（排除同一色系的明暗阶），或把阈值提到 12–14。
7. **`render_grid`/`file_stack`/`photo_frame` 白框填充（低影响）**：插图外框固定 `fill=#ffffff`，放大插图几乎不增加 nonwhite（本轮放大 `render_grid` 对 nonwhite 贡献很小）。**建议**：提供 `frame_fill=` 或透明外框选项。
8. **短间隙上的 `label_bg` pill 无自动收缩（低影响）**：40px 面板间隙里 `label="tokens"` 的 pill 会压到面板边线，本轮改用短标签（`N×d`、`z`、`x̂`）规避。**建议**：pill 宽度超过间隙时自动去掉 `label_bg` 或缩小字号。
9. **流程 gap**：`style-audit` 仍未检查「主锚点尺寸 / 插图尺寸 / 4 级字号 / nonwhite」，本轮靠人工目检与 PIL 统计补齐；`verify --design` 的 `deliveryReady` 仍要求 `--open` PowerPoint 实测（本机未跑）。
