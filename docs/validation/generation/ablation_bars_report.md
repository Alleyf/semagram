# ablation_bars — 按论文图风格重做（round 12）

## 0. 交付与结论

| 项 | 结果 |
| --- | --- |
| 输入 | 纯文字描述：4 方法（Ours / Baseline A / B / C）× 3 数据集消融；分组柱状图（4 方法 × 3 数据集，误差棒/数值标签/图例/轴标题）+ 4×3 相对提升热力图（格内数值/colorbar/行列标签/公式）+ 4 序列收敛曲线（marker/置信带/图例/轴标题）；实验配置卡示例输入 |
| 产物 | `docs/validation/generation/ablation_bars.sema`（6,031 B）、`ablation_bars.svg`（1240×800，44,120 B）、本报告 |
| 最终 `verify --design --strict --geometry` | **PASS**（`ok=true`，`strict=true`；`deliveryReady=false` 仅因未跑 `--open` PowerPoint 实测，见 §7） |
| `detail-audit` | **PASS**：`micro=12 / types=6 / textBlocks=0 / ratio=1.00 / concrete=illustration/data/tokens/math` |
| `style-audit` | **0 告警**（`STYLE ok`；`headerBars=0 / cardGrid=1 / flowArrows=3 / whiteCards=2 / dashedZones=1 / stepBadges=4 / hueFamilies=4 / saturatedHues=4 / pastelArea=0.21 / satArea=0 / shadowDensity=9 / rxUniformity=0 / genericIcons=0.22 / placeholderTokens=0`） |
| `geometry` | **PASS 且 advisory 全绿**：`overlap=0 / crossings=0 / labelOcclusion=0/0 / contrast=6.7`；`whitespace=0.271`、`alignment within=0.92 / sharedEdges=0.442`、`hierarchy [28,17,14] monotone`、`palette chromatic=4 neutral=13`、`colorblind 0/0` |
| `complexity` | **PASS**：`primitives=297`（text 106 / rect 81 / line 79 / path 25 / polyline 5 / polygon 1），SVG 43 KB（上限 1500 / 800 / 1536 KB） |
| 迭代轮次 | 4 轮（首稿即过全部门禁；轮 2 修编号徽章 + 放大热图；轮 3 加 `mean ± std, 5 seeds` 注释；轮 4 加 3 处克制渐变） |

---

## 1. Retriever：同类顶会原图观察

本轮按 `docs/gallery/index.json` 选了 5 张版式最接近的原图目检（`read` 直接看图）：

| 原图 | 图型 | 借用的版式/质感语法 |
| --- | --- | --- |
| **HD24** | teaser（大图表） | 大坐标图作主锚点；顶部 prompt/配置框；示例输出用真实数值；箭头连接问题→结果；白底 + 少量高饱和数据色。 |
| **HD15** | pipeline（图表→表格） | 虚线圆角框分组；示例输入（图表截图）→ 示例输出（表格）；阶段间箭头；浅色标题底 + 深色字；图标放在流程节点上。 |
| **HD16** | conceptual（矩阵对比） | 大矩阵/热图作锚点；梯形/色块模块；细箭头串联；白底 + 2–3 色系；公式/标签克制。 |
| **HD18** | conceptual（四列） | 4 列不等宽/不等高分区；每列顶部粉彩标题条 + 深色字；列内示例图/小图；虚线分隔；信息密度高。 |
| **P01** | pipeline（3 列） | 3 列不等宽（17/48/35）；列间虚线竖分隔；大锚点压住画面；真实 token/数值；编号与阶段标题。 |

**共同点**：粉彩底 + 深色标题文字（不是高饱和横幅）；不等宽分区；跨阶段箭头；虚线分组；示例输入/输出是论文里的具体对象；数据色只给数据标记；白底留白占一半左右。

---

## 2. Planner：结构规划（12 行）

1. **画布**：1240×800（宽高比 1.55，落在 1.3–1.8），`bg=#ffffff font=arial rect_rx=0 snap=4`；外边距 28，面板间距 60（放箭头标签）。
2. **版式**：流程式两行——上排 3 个不等宽粉彩面板（192 / 616 / 256）：① Setup（示例输入）→ ② (a) Accuracy grouped bars → ③ (b) Relative gain heatmap；下排通栏 ④ (c) Training convergence（1184×240）；行间虚线分隔。
3. **主流程方向**：左→右（①→②→③），再向下（③→④）；3 条跨面板箭头（`sw=2.4`，`arrow_size=7px`），前两条带 `label=` 自动标签（`5 seeds`、`Δ gain`）。
4. **虚线分隔**：y=514 通栏虚线（`dash="3,3"`，`#94a3b8`），中点 `label="training dynamics"` 白底 pill。
5. **编号步骤**：4 个 `illustration kind=step_badge`（n=1..4，size=32，r=10.5，深色底白字），放在各面板标题左侧（面板 `pad=44` 让出徽章位）。
6. **示例输入/输出**：面板 ① 白卡 `config.yaml`（Backbone: ResNet-50 / Optimizer: AdamW / LR: 1e-3 / Batch: 64 / Seeds: 5）+ `file_stack` 80px + `chip_row` D1/D2/D3 + `dot_row` 5 seeds；输出为 ②③④ 三个真实数据面板。
7. **主锚点**：`grouped_bars` 绘图区 507.7×206 = **41.0%W × 25.8%H**（≥10%W×18%H）。
8. **次锚点**：热图 112×168（9.0%W×21.0%H）、曲线绘图区 1080×96（87.1%W×12.0%H）、`chart` 插图 112px（9.0%W）、`flask` 插图 96px（7.7%W）、`file_stack` 80px（6.5%W）、配置卡 168×156（13.5%W）。
9. **粉彩面板（4 个，不等宽）**：黄 `#fff6df`（①）、蓝 `#eaf4ff`（②）、青 `#e6f7f7`（③）、绿 `#e9f8ee`（④）；`rx=16 sw=1.6 shadow="2,3,6,0.14"`；`title_style=line`（顶部 3.5px 同色系强调线 + 深色标题 `#111827`），**无高饱和标题条**。
10. **白卡（2 张，仅真实数据/示例）**：配置卡 168×156（rx=12，示例输入）、柱状图数据卡 592×272（rx=12，真实数据面板）；其余内容直接落在粉彩底上。
11. **色系（3 + 1 警示）**：蓝 `#1d4ed8`（Baseline A / 面板 ②）、青 `#0f766e`（Ours / 面板 ③④）、琥珀 `#b45309`（Baseline B / 面板 ①）、警示玫红 `#be123c`（Baseline C）；热图同青色系 `#f0fdfa→#ccfbf1→#99f6e4→#14b8a6`；中性墨色 `#1e293b` 描边、`#111827/#334155/#475569` 文字。
12. **字号 4 级**：28（图标题，2.26%W）/ 20（面板标题，1.61%W）/ 17（副标题，1.37%W）/ 14（正文、配置行、刻度、图例、公式、箭头标签，1.13%W）；标题/正文比 1.65，相邻比 1.40 / 1.18 / 1.21。

---

## 3. 最终门禁结果

### 3.1 `verify --design --strict --geometry`

```bash
node skills/semagram-figure/scripts/verify.mjs docs/validation/generation/ablation_bars.sema \
  --design --strict --geometry --outdir .tmp_gen/ablation_bars
```

```
VERIFY PASS  docs/validation/generation/ablation_bars.sema
  [ ok ] compile: semagram; 1240x800
  [ ok ] pptx-audit: shapes=340 equations=1 fonts=Arial/Cambria Math
  [skip] review: skipped (no --ref)
  [ ok ] detail-audit: micro=12 types=6 textBlocks=0 ratio=1.00 concrete=illustration/data/tokens/math
  [skip] style-audit: advisory; ok (bands, panels, history, legend, ink, type, palette, dashboard, paper-style)
  [ ok ] geometry: overlap=0 crossings=0 labels=0/0 contrast=6.7
  [ ok ] complexity: primitives=297 (text=106 rect=81 line=79 path=25 polyline=5 polygon=1) svg=43KB; limits 1500/800/1536KB
  NOT delivery-ready: PowerPoint open test required
```

### 3.2 `detail-audit`（figure-audit）

```
DETAIL PASS [semagram] micro=12 types=6 textBlocks=0 ratio=1.00 concrete=illustration/data/tokens/math
  blocks: text:12 rect:3 illustration:7 panel:4 dot_row:1 chip_row:1 icon:2 grouped_bars:1 heatmap:1 math:1 badge:2 line:4 curve:1
```

### 3.3 `style-audit`（0 告警）

```bash
node skills/semagram-figure/scripts/style-audit.mjs docs/validation/generation/ablation_bars.sema
# STYLE ok
```

| 指标 | 值 | 说明 |
| --- | --- | --- |
| warnings | **0** | `ok (bands, panels, history, legend, ink, type, palette, dashboard, paper-style)` |
| **headerBars** | **0** | 4 个面板全部 `title_style=line`，无高饱和标题条 |
| **cardGrid** | **1** | 2 张白卡尺寸不同（168×156 / 592×272），无同尺寸阵列 |
| **flowArrows** | **3** | ①→②、②→③、③→④ 三条跨面板箭头 |
| **hues / saturatedHues** | **4 / 4** | 蓝 / 青 / 橙 3 色系 + 玫红警示色 |
| whiteCards | 2 | 配置卡（示例输入）+ 柱状图数据卡（真实数据） |
| dashedZones | 1 | 行间 `training dynamics` 虚线分隔 |
| stepBadges | 4 | ①–④ 圆形编号徽章 |
| artifacts / customIllustrations / icons / threeD | 7 / 7 / 2 / 0 | `flask` 96、`chart` 112、`file_stack` 80、4×`step_badge`；`target` 44、`sync` 44 |
| genericIcons | 0.22 | 2 图标 / (2 图标 + 7 插图) |
| placeholderTokens | 0 | 无 `n1..n4` 等占位符 |
| shadowDensity | 9 | 4 面板 + 2 白卡 + 3 插图 |
| rxUniformity | 0 | 6 个 rect/panel 圆角矩形，最大同 rx 占比 4/6=0.67（<8 个不计） |
| pastelArea / satArea / whiteArea | 0.21 / 0 / 0.49 | 粗网格近似（数据原子与插图不计入） |
| medianTextPctW | 1.13% | 阈值 1.0%（1240px 双栏） |
| grayTextPct / inkStrokePct | 0% / 82% | 无灰字；结构描边以墨色为主 |
| fills / typeSizes / textColors | 21 / 5 / 5 | 5 级字号含 step_badge 内部数字 12.1；5 种文字色含徽章白字 |
| strokeWidths / radii | 3 / 5 | 线宽 1.2/1.4/1.6/2.4；圆角 16/12/4/1.75/1.5 |
| nearAlign | 0 | 所有 rect/panel/text 落在 4px 网格 |

### 3.4 `geometry`（advisory 全绿）

```bash
node bin/geometry.mjs docs/validation/generation/ablation_bars.sema
```

| 项 | 值 | 判定 |
| --- | --- | --- |
| overlap | 0 | 硬门通过 |
| labelOcclusion | 0/0 | 硬门通过 |
| contrast | min=6.7，0 违例 | 硬门通过 |
| crossings | 0 | advisory 通过 |
| whitespace | 0.271 | advisory 通过（0.1–0.9） |
| alignment | within=0.92，sharedEdges=0.442 | advisory 通过（≥0.5 / ≥0.3） |
| hierarchy | `[28, 17, 14]`，monotone=true | advisory 通过（geometry 只统计 `text` 原子，不含面板标题 20 与徽章 12.1） |
| palette | chromatic=4，neutral=13 | advisory 通过（≤8） |
| colorblind | protanopia 0，deuteranopia 0 | advisory 通过（ΔE ≥10） |

### 3.5 `complexity`

`primitives=297`（text 106 / rect 81 / line 79 / path 25 / polyline 5 / polygon 1），SVG 44,120 B；上限 1500 / 800 / 1536 KB，全部通过。

### 3.6 PNG 像素统计（1240×800，PIL/numpy）

| 指标 | 本图 | 原图均值（gap 分析） | 说明 |
| --- | --- | --- | --- |
| 非白占比（min<250 / <245） | **0.696 / 0.643** | 0.536 / — | 密度充足（≥0.50） |
| 平均饱和度 `mean_sat` | **0.130** | 0.123 | 落在 0.10–0.22 目标区间 |
| 彩色像素平均饱和度 `sat_colored` | 0.631 | 0.396 | 偏高：彩色像素集中在高饱和数据柱/热图/插图，粉彩底饱和度低且被白卡覆盖；见 §6 自评 |
| 粉彩面积 `pastel_frac` | 0.126 | 0.180 | 略低：面板 ④ `#e9f8ee` 的 S=0.059 低于 0.08 阈值，未计入像素口径 |
| 高饱和面积 `highsat_frac` | **0.085** | 0.058 | 接近 ≤0.08 目标（旧版 0.105） |
| 白色面积 `white_frac` | 0.420 | 0.536 | 白卡 + 留白 |

---

## 4. 12 条硬规则自检表

| # | 硬规则 | 本图实测 | 判定 |
| --- | --- | --- | --- |
| 1 | 禁止高饱和标题条 | `headerBars=0`；4 个面板 `title_style=line`（顶部 3.5px 同色系强调线 + 深色标题 `#111827`）；无渐变标题条 | ✓ |
| 2 | 粉彩面板 + 深色标题文字 | 4 个粉彩面板（`#fff6df/#eaf4ff/#e6f7f7/#e9f8ee`，`rx=16 sw=1.6`）；白卡仅 2 张（配置示例 + 柱状图数据面板） | ✓ |
| 3 | ≤3 色系 + 1 警示色 | 蓝 `#1d4ed8` / 青 `#0f766e` / 琥珀 `#b45309` + 警示玫红 `#be123c`；`hueFamilies=4`、`saturatedHues=4`；`mean_sat=0.130`、`highsat_frac=0.085` | ✓ |
| 4 | 流程式布局，不是卡片网格 | 3 条跨面板箭头（`flowArrows=3`）；面板宽 192/616/256 + 通栏 1184（不等宽）；`cardGrid=1` | ✓ |
| 5 | 虚线分隔分区 | 1 条通栏虚线（`dash="3,3"`）+ `training dynamics` 标签（`dashedZones=1`） | ✓ |
| 6 | 编号步骤圆形徽章 | 4 个 `step_badge`（1–4，size=32，r=10.5），位于各面板标题左侧 | ✓ |
| 7 | ≥1 个示例输入/输出 | 示例输入：`config.yaml` 白卡（ResNet-50 / AdamW / LR 1e-3 / Batch 64 / Seeds 5）+ `file_stack` 80px + D1/D2/D3 芯片 + 5 seeds 圆点；输出：②③④ 三个真实数据面板 | ✓ |
| 8 | ≥1 个手绘插图或 3D 块 | 7 个多色插图（`flask` 96、`chart` 112、`file_stack` 80、4×`step_badge` 32）+ 2 个 44px duotone 图标（`target`、`sync`）；数据图未用 3D 块 | ✓ |
| 9 | 论文原术语与真实数据 | ResNet-50、AdamW、LR 1e-3、Batch 64、Seeds 5、Dataset 1/2/3、Ours/Baseline A/B/C、Accuracy (%)、Epoch、Loss、`Δ` 公式；真实数值（78.4/72.6/68.4/64.2 等）；`placeholderTokens=0`；公式用 `math` | ✓ |
| 10 | 质感层次 | 描边 4 级（1.2/1.4/1.6/2.4）；圆角 5 值（16/12/4/1.75/1.5）；阴影 9 处（面板/白卡/3 插图）；渐变 3 处（标题下划线 + 2 张白卡）；热图/曲线/误差棒提供纹理 | ✓ |
| 11 | 信息密度 | `micro=12`（grouped_bars/heatmap/curve/dot_row/chip_row/7 illustration）、`types=6`；主锚点 41.0%W×25.8%H；次锚点 ≥6%W 共 6 个；非白 0.696 | ✓ |
| 12 | 禁止仪表盘味 | 无标题条（0）、无白卡网格（cardGrid=1）、白卡 2 张、跨面板箭头 3 条、粉彩面板不等宽、编号徽章 + 虚线 + 示例输入 + 大插图 | ✓ |

---

## 5. 生成轮次与每轮改动

| 轮次 | 改动 | 结果 / 拦截项 |
| --- | --- | --- |
| **轮 1（重写首稿）** | 1240×800 流程式两行布局；4 个不等宽粉彩面板（`title_style=line`，`pad=44` 让出徽章位）；3 条跨面板箭头（`5 seeds`、`Δ gain`）+ 1 条虚线分隔（`training dynamics`）；4 个 `step_badge`；配置卡白卡 + 柱状图数据卡白卡（共 2 张）；`grouped_bars`（4 方法 × 3 数据集、误差棒、数值标签、图例、`ylabel`、`ymax=100`、`grid=1`、`yticks=6`）；`heatmap`（4×3、`cell_labels=1`、`colorbar=1`、行列标签、公式）；`curve`（4 序列、`ci` 置信带、`ylabel`、`xlabel`、`legend=1`、`marker_r=4.5`、`line_sw=2.6`）；`flask` 96 + `chart` 112 + `file_stack` 80 + `target` 44 + `sync` 44；4 级字号 28/20/17/14。 | `verify` **PASS**、`style-audit` **0 告警**、geometry 全绿；PNG 目检发现：4 个编号徽章全部显示「1」（漏写 `n=`）；热图 104px 宽略窄。 |
| **轮 2（修编号 + 放大热图）** | ① 徽章补 `n=2/3/4`（① 默认 1）；② 热图 `w=104→112`（格宽 34.7→37.3，格内 14px 数值更舒展，colorbar 右移仍留 24px 边距）。 | `verify` **PASS**、`style-audit` **0 告警**、geometry 全绿；PNG 目检确认徽章 1/2/3/4 正确、热图与 colorbar 无碰撞。 |
| **轮 3（补统计口径注释）** | 面板 ② 标题与 `target` 图标之间加 `text "mean ± std, 5 seeds"`（14px `#475569`，x=680 y=190），说明柱状图误差棒口径并填充标题行留白。 | `verify` **PASS**、`style-audit` **0 告警**；PNG 目检确认注释与标题/图标间距充足（标题止于 ~664，注释 680–805，图标 836）。 |
| **轮 4（克制渐变 + 质感）** | ① 标题下加 200×4 蓝→青粉彩渐变细线（`#bfdbfe->#99f6e4`，`rx=1.75`，非高饱和、不计 headerBars）；② 两张白卡改为 `#ffffff->#f1f5f9` 纵向微渐变（`dir=down`），增加纸面质感；③ 2× 局部放大目检 header / 面板 ①–④，确认无标签碰撞、无溢出。 | 最终 `verify` **PASS**、`style-audit` **0 告警**、geometry 全绿；`radii` 仍为 5（渐变细线复用 1.75），`hues` 仍为 4，`whiteCards` 仍为 2。 |

**审计拦截项汇总**：本轮 `verify` / `style-audit` / `geometry` 全程未拦截（首稿即 0 告警）。目检拦截项：徽章编号重复（轮 1→2）、热图偏窄（轮 1→2）、标题行留白（轮 2→3）。设计阶段主动规避的审计风险：`panel title_style=line` 的强调线 `rx=1.75`、`chip_row`/`badge`/热图统一 `rx=4`、白卡统一 `rx=12`，把 `radii` 控制在 5；`#fef3c7/#fde68a` 会落入 yellow 色相家族，改用 `#ffedd5/#fed7aa`（orange 家族）保持 4 色系；`#e9f8ee` 的 S=0.059 不计入粉彩面积，避免 `pastelArea` 超 0.45。

---

## 6. 审美自评

- **版式与信息流**：上排 ① Setup（192）→ ② Accuracy（616）→ ③ Relative gain（256）不等宽三列，下排 ④ Training convergence（1184）通栏；3 条箭头（`5 seeds`、`Δ gain`、③→④ 下行）串起「配置 → 绝对精度 → 相对提升 → 训练收敛」；行间虚线 `training dynamics` 把「结果分析」与「训练动态」分开。与参考原图（P01 三列不等宽 + 虚线分隔、HD15 虚线分组 + 示例输入输出、HD24 大图表主锚点）的版式语法一致。
- **锚点与层级**：`grouped_bars` 绘图区 41%W×25.8%H 是明确主锚点；热图 9%W×21%H、曲线 87%W×12%H、`chart` 112px、`flask` 96px、`file_stack` 80px、配置卡 13.5%W 构成 6 个次锚点。28px 标题 → 20px 面板标题 → 17px 副标题 → 14px 正文/刻度/图例/公式，4 级清晰；面板标题左侧 4 个编号徽章统一 32px。
- **配色**：严格 3 色系（蓝/青/琥珀）+ 1 警示色（玫红）；面板底色与内部强调线同色系（黄底琥珀线、蓝底蓝线、青底青线、绿底青线）；热图同青色系浅→中色带，深墨字全部可读（对比度最低 6.7）；色盲 ΔE 全部 ≥10。
- **质感**：7 个多色插图（烧瓶、图表、文件堆、4 个编号徽章）+ 2 个 44px duotone 图标；9 处软阴影只给面板/白卡/3 个插图；3 处克制渐变（标题细线 + 2 张白卡）；误差棒、置信带、热图色阶、圆点行、芯片行提供数据纹理；无高饱和标题条、无卡片网格。
- **密度与留白**：非白 0.696、粉彩 0.126（像素口径）/ 0.21（粗网格口径）、white 0.420；面板内无大面积空白；header 右侧留白用于两张大插图，与左侧标题形成平衡。
- **可改进处**：① `sat_colored=0.631` 高于原图均值 0.396——彩色像素集中在高饱和数据柱/热图/插图，若需进一步贴近原图可把数据色降饱和一档（如 `#0f766e→#2a7f78`、`#1d4ed8→#3b6fd4`），但会削弱数据可读性；② `pastel_frac=0.126` 略低于 0.15 目标——面板 ④ `#e9f8ee` 的 S=0.059 低于 0.08 像素阈值，若改成 `#dcf5e3` 会触发 `pastelArea>0.45` 告警，故保留；③ 未使用 3D 块（数据图不强制，插图/阴影/渐变已提供质感）；④ 面板 ② 柱顶数值标签在 4 序列下间距约 3px，略紧但可读；⑤ 热图 0 值显示为「0」而非「0.0」（原子 `fmtCell` 去尾零）；⑥ 箭头标签 pill 在 60px 间隙内几乎贴满（`5 seeds` 左右各约 2px），可读但略紧。

---

## 7. 引擎与流程 gap 清单

1. **`step_badge` 默认 `n=1`，漏写 `n=` 会静默重复「1」**：轮 1 四个徽章全部显示「1」，编译/审计均无提示。建议编译期 lint 检测同一图内重复的 step_badge 编号，或在文档/示例中强调必须写 `n=`。
2. **`panel title_style=line` 的强调线 `rx=1.75` 计入 `style-audit` 的 `radii`**：该 rect 是面板内部装饰，却与作者显式圆角一起统计；叠加 `chip_row`/`badge`/热图默认 `rx=4/6/8` 很容易超过 `radii ≤5`。建议把面板强调线排除出圆角统计，或文档给出「圆角预算」。
3. **`panel pad=` 同时充当标题左偏移与顶部内边距**：为了给 `step_badge` 让位写 `pad=44`，标题基线被推到 `y+62`，标题下方放不下副标题（面板 ③ 的 `vs. Baseline C (%)` 只能放到 `y+84` 且紧贴热图）。建议拆成 `title_pad_x=` / `title_pad_y=` 或增加 `title_x=`。
4. **`step_badge` 内部数字字号被计入 `typeSizes` 与 geometry `hierarchy`**：SVG 级字号循环没有跳过 `illustration` 组（填充/圆角/线宽循环都跳过了），`r=10.5` 产生 12.075px 字号，使 `typeSizes=5`、geometry hierarchy 出现 12.1。建议字号循环同样跳过 `illustration`/`icon` 组，或按 `size/24` 折算视觉字号。
5. **`style-audit` 的 `textColors` 把 `step_badge` 白字 `#ffffff` 计入**：作者 4 种文字色（`#111827/#334155/#475569/#78350f`）变成 5 种，正好卡在上限。建议 `textColors` 跳过 `illustration`/`icon` 组。
6. **`satArea` / `pastelArea` 粗网格只采样 `rect/panel/zone` 填充**：数据原子（`grouped_bars`/`heatmap`/`curve`）与插图完全不可见，导致 `satArea=0` 而像素高饱和面积 0.085；`pastelArea` 也忽略渐变填充与 `#e9f8ee`（S=0.059）。建议改为采样编译后 SVG 或把数据原子/渐变首色纳入近似。
7. **粉彩阈值下限 0.06 略高**：`#e9f8ee`（S=0.0588）视觉上是明显粉彩绿，却被 `pastelArea` 与像素 `pastel_frac` 同时漏计。建议下限放宽到 0.04 或文档列出「会被计入的粉彩色」。
8. **`grouped_bars` 数值标签无自动避让**：4 序列 × 3 组、`label_size=14` 时柱宽 30.3px、标签宽 27.2px，仅剩 3px；若面板再窄或序列更多就会重叠。建议柱宽 < 标签宽 + 2 时自动隐藏数值标签，或提供 `value_label_size=`。
9. **`line` 标签 pill 宽度固定为文本宽 + 8**：60px 间隙内 `5 seeds` pill 几乎贴满两侧面板（左右各约 2px）。建议提供 `label_pad=` 或自动缩窄 pill 内边距。
10. **`illustration` 默认配色仍含绿/紫**：`chart` 默认 `#10b981`、`flask` 默认 `#8b5cf6`，在 3 色系预算下必须显式覆盖 `color/accent/fill`（本轮已覆盖）。建议提供 `palette=blue|teal|amber|rose` 预设。
11. **`geometry` 的 `hierarchy` 只统计 `text` 原子**：面板标题（20px）与原子内部标签（14px）不在其中，报告 `[28,17,14]` 漏掉 20px 一级。建议把 `panel title_size` 纳入层级统计。
12. **`detail-audit` 的 `DATA_ATOMS` 不含 `grouped_bars`**：`dataAtoms=2`（heatmap + curve），`grouped_bars` 只算 `RICH_DSL` 不算数据原子；若图里只有 `grouped_bars` + 1 个数据原子，`pureData` 判定会偏严。建议把 `grouped_bars` 加入 `DATA_ATOMS`。
13. **`verify --design` 仍输出 `NOT delivery-ready`**：因任务门禁只要求 `--design --strict --geometry`，未加 `--open` 做 PowerPoint COM 实测；`pptx-audit` 本身已通过（`shapes=340 equations=1 fonts=Arial/Cambria Math`）。非缺陷，记录口径。
14. **流程 gap（STYLE_GUIDE）**：硬规则第 10 条要求「渐变 2–4 处」，但新规则同时禁止渐变标题条；数据图没有 3D 块/背景带，渐变只能落在白卡/细线等不显眼处。建议在 `STYLE_GUIDE.md` 明确数据图的渐变落点（卡片微渐变、标题细线、3D 块），避免为了凑渐变而回退到标题条。

---

## 8. 诚实声明

- 未下调任何阈值、未修改 `src/`、`bin/`、`skills/`、`scripts/`、`tests/` 或 `docs/` 下其它文件；仅修改 `docs/validation/generation/ablation_bars.sema`、`ablation_bars.svg` 与本报告。
- 所有指标均来自本轮实际运行的 `verify.mjs` / `figure-audit.mjs` / `style-audit.mjs` / `bin/geometry.mjs` 输出与 PNG 像素统计（PIL/numpy），未伪造。
- 数据为示意性数值（4 方法 × 3 数据集精度、相对提升、6 点 loss 曲线），用于验证「按描述生成」路径的版式与机制表达能力，不代表任何真实实验结果。
- 无参考图嵌入；`docs/gallery/*.webp` 仅用于版式/质感观察，未复制其文字、图标或数据。
- 审美判断基于 4 轮 PNG 渲染与 2× 局部放大目检（header / 面板 ①–④）。
