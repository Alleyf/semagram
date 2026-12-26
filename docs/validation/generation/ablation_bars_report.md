# ablation_bars — 按论文图风格重做（round 13）

## 0. 交付与结论

| 项 | 结果 |
| --- | --- |
| 输入 | 消融实验数据图：4 方法（DiffuPac / KitNET / DT / IF）× 3 数据集（CIC-IDS2017 / UNSW-NB15 / CIC-DDoS2019）分组柱状图 + 4×3 相对提升热力图 + 4 序列收敛曲线；round 13 追加真实产物（`code` 训练伪代码、`table` 方法 × 数据集 × 数值）与论文图风格 |
| 产物 | `docs/validation/generation/ablation_bars.sema`、`ablation_bars.svg`（1240×780，38,228 B）、本报告 |
| 最终 `verify --design --strict --geometry` | **PASS**（`ok=true`，`strict=true`；`deliveryReady=false` 仅因未跑 `--open` PowerPoint 实测） |
| `detail-audit` | **PASS**：`micro=9 / types=4 / textBlocks=0 / ratio=1.00 / concrete=illustration/data/math` |
| `style-audit` | **0 告警**（`STYLE ok`；round 13 指标全绿，见 §4.3） |
| `geometry` | **PASS 且 advisory 全绿**：`overlap=0 / crossings=0 / labelOcclusion=0/0 / contrast=7.04`；`obstacles=true`、`whitespace=0.151`、`alignment within=0.979 / sharedEdges=0.552`、`hierarchy [18,16] monotone`、`palette chromatic=3 neutral=9`、`colorblind 0/0` |
| `complexity` | **PASS**：`primitives=288`（text 115 / rect 76 / line 70 / path 22 / polyline 4 / polygon 1），SVG 37 KB（上限 1500 / 800 / 1536 KB） |
| 迭代轮次 | 4 轮（首稿即过全部门禁；轮 2 修 ②→③ 箭头压 `UNSW-NB15` 标签 + 去掉柱顶数值标签；轮 3 放大数据标签与代码字号；轮 4 去掉代码文件名条 + 热图轴标签 13px + 放大 pcap 插图） |

---

## 1. Retriever：同类顶会原图观察

按 `docs/gallery/index.json` 选了 5 张版式最接近的原图目检（`read` 直接看图）：

| 原图 | 图型 | 借用的版式/质感语法 |
| --- | --- | --- |
| **HD15** | pipeline（图表→表格） | **无图内标题**；白底 + 虚线圆角框分组；真实产物（图表截图、数据表、文本）；阶段间箭头；浅色标题条 + 深色字。 |
| **HD16** | conceptual（矩阵对比） | **无图内标题**；平涂粉彩梯形模块（无阴影/无深边）；大矩阵作锚点；细箭头串联；白底 + 2–3 色系。 |
| **P01** | pipeline（3 列） | **无图内标题**；3 列不等宽；列间虚线竖分隔；真实产物（pcap 堆、token 行、矩阵）；高信息密度；阶段编号。 |
| **HD18** | conceptual（四列） | **无图内标题**；4 列不等宽/不等高；每列浅色标题 + 深色字；真实照片/小图；虚线分隔；高密度。 |
| **HD24** | teaser（大图表） | **无图内标题**；大坐标图作主锚点；真实数值；白底 + 少量高饱和数据色；箭头连接问题→结果。 |

**共同点**：图内没有论文标题/副标题/venue 徽章；面板平涂或白底、无阴影、无深色粗边；真实产物（图表/表格/代码/截图/插图）占视觉重心；字号大、标签少而准；不等宽流程式版式 + 虚线分隔 + 箭头；白底与浅色留白占一半左右。

---

## 2. Planner：结构规划（12 行）

1. **画布**：1240×780（宽高比 1.59，落在 1.3–2.3），`bg=#ffffff font=arial rect_rx=0 snap=4`；外边距 16，面板间距 32（放箭头/标签）。
2. **版式**：流程式两行、5 个不等宽平涂面板——上排 ① Training setup（240）→ ② Accuracy by method（540，主锚点）→ ③ Relative gain（364）；下排 ④ Training convergence（700）→ ⑤ Accuracy summary（476）。
3. **主流程方向**：左→右（①→②→③），再向下（②→④、②→⑤）；4 条跨面板箭头（`sw=2.2`，`arrow_size=7px`），竖向箭头带 `label=` 自动标签（`train`、`summary`）。
4. **虚线分隔**：y=392 通栏虚线（`dash="3,3"`，`#94a3b8`）分隔「结果分析」与「训练动态」；x=732 竖虚线分隔 ④ 与 ⑤。
5. **编号步骤**：5 个 `illustration kind=step_badge`（n=1..5，size=24，r=11，深墨底白字），放在各面板标题左侧（面板 `pad=48` 让出徽章位）。
6. **真实产物（6 类）**：`code`（`train.py` 伪代码：DiffuPac / AdamW / 100 epochs / backward / step）、`grouped_bars`（4 方法 × 3 数据集 + 误差棒 + 图例 + ylabel）、`heatmap`（3 数据集 × 4 方法相对提升 + 格内数值 + colorbar + 公式）、`curve`（4 序列收敛 + 置信带 + 图例 + 轴标题）、`table`（方法 × 数据集 × 准确率）、`illustration kind=pcap_stack`（pcap 文件堆）。
7. **主锚点**：`grouped_bars` 绘图区 508×272 = **41.0%W × 34.9%H**（≥10%W×18%H）。
8. **次锚点**：热图 200×140（16.1%W×17.9%H）、曲线 668×256（53.9%W×32.8%H）、表格 444×170（35.8%W×21.8%H）、代码块 208×156（16.8%W×20.0%H）、pcap 插图 56px。
9. **平涂面板（5 个，不等宽）**：`panel style=paper`（无描边、直角、无阴影）——黄 `#fff6df`（①）、浅灰白 `#f8fafc`（②④）、青 `#e6f7f7`（③）、淡紫 `#f2eefc`（⑤）；标题 `title_style=text` + 同色系细下划线，无高饱和标题条。
10. **真实数据**：数据集 CIC-IDS2017 / UNSW-NB15 / CIC-DDoS2019（2.8M / 2.5M / 5.6M flows）；方法 DiffuPac / KitNET / DT / IF；准确率 94.6/91.8/96.2、88.4/84.6/90.1、85.2/81.3/87.4、82.7/78.9/84.6；相对提升 7.0/8.5/6.8、0/0/0、-3.6/-3.9/-3.0、-6.5/-6.7/-6.1；收敛 loss 1.00→0.34/0.46/0.54/0.63。柱状图、热力图、表格、曲线数值互相一致。
11. **色系（3 + 1 警示）**：青 `#0f766e`（DiffuPac）、蓝 `#1d4ed8`（KitNET）、琥珀 `#b45309`（DT）、警示玫红 `#be123c`（IF）；热图同青色系 `#f0fdfa→#0f766e`；墨色 `#111827/#334155/#475569`，辅助线 `#94a3b8/#cbd5e1`。
12. **字号 3 级（显式 text）**：22（面板标题，1.77%W）/ 18（正文，1.45%W）/ 16（次要注释，1.29%W）；数据标签 15/14/13，代码 14，编号徽章 12.65；显式中位 18px = **1.45%W**（≥1.4%W）。

---

## 3. Stylist：round 13 硬规则落地

- **不写图内标题/副标题/venue 徽章/右上角元信息**：画布顶部只有 5 个面板标题（22px，≤1.3× 正文的 1.22 倍）与编号徽章；无任何 `text` 位于 y<14%H。
- **面板平涂**：5 个面板全部 `panel style=paper`（无描边、rx=0、无阴影）；阴影 0 处；面板宽度 240/540/364/700/476 不等宽。
- **不用图标贴片**：0 个 `icon`；用 5 个 `step_badge` + 1 个 `pcap_stack` 手绘插图。
- **真实产物 ≥2 类**：6 类（code / table / grouped_bars / heatmap / curve / pcap_stack）。
- **真实数据**：无 `Dataset 1/2/3`、`Baseline A/B/C`、`D1/D2/D3`；`genericLabels=0`。
- **流程式版式**：4 条跨面板箭头 + 2 条虚线分隔 + 5 个编号徽章 + 主锚点 41%W×35%H。
- **公式用 `math`**：相对提升公式 `Δ = (Acc − Acc_KitNET) / Acc_KitNET × 100` 用 `math` 原子；`pseudoMath=0`。
- **无免责批注**：`disclaimers=0`；图内只有模块名、数据集/方法名、数值与公式。
- **反馈/回传箭头**：本图无反馈回路；4 条前向箭头均走面板间隙，不穿子框/文字，`geometry obstacles=true`。
- **One-Example-Through-All**：同一组数据集（CIC-IDS2017 / UNSW-NB15 / CIC-DDoS2019）与方法（DiffuPac / KitNET / DT / IF）从代码、柱状图、热力图、曲线贯穿到表格，数值一致。
- **配色克制**：3 个低饱和主色 + 1 警示色 + 白/浅灰；柱状图与曲线图例覆盖 4 个语义色，热图用 colorbar 覆盖色阶；面板无边框，边框不承载语义。

---

## 4. 最终门禁结果

### 4.1 `verify --design --strict --geometry`

```bash
node skills/semagram-figure/scripts/verify.mjs docs/validation/generation/ablation_bars.sema \
  --design --strict --geometry --outdir .tmp_gen/ablation_bars
```

```
VERIFY PASS  docs/validation/generation/ablation_bars.sema
  [ ok ] compile: semagram; 1240x780
  [ ok ] pptx-audit: shapes=316 equations=1 fonts=Arial/Cambria Math
  [skip] review: skipped (no --ref)
  [ ok ] detail-audit: micro=9 types=4 textBlocks=0 ratio=1.00 concrete=illustration/data/math
  [skip] style-audit: advisory; ok (bands, panels, history, legend, ink, type, palette, dashboard, paper-style, round13)
  [ ok ] geometry: overlap=0 crossings=0 labels=0/0 contrast=7.04
  [ ok ] complexity: primitives=288 (text=115 rect=76 line=70 path=22 polyline=4 polygon=1) svg=37KB; limits 1500/800/1536KB
  NOT delivery-ready: PowerPoint open test required
```

### 4.2 `detail-audit`

```
DETAIL PASS [semagram] micro=9 types=4 textBlocks=0 ratio=1.00 concrete=illustration/data/math
  blocks: text:10 line:6 illustration:6 panel:5 circle:3 badge:2 code:1 grouped_bars:1 heatmap:1 math:1
  (top-10 only; curve:1 and table:1 are also present — micro=9 = illustration 6 + grouped_bars 1 + heatmap 1 + curve 1)
```

### 4.3 `style-audit`（0 告警）

```bash
node skills/semagram-figure/scripts/style-audit.mjs docs/validation/generation/ablation_bars.sema
# STYLE ok
```

| 指标 | 值 | 说明 |
| --- | --- | --- |
| warnings | **0** | `ok (bands, panels, history, legend, ink, type, palette, dashboard, paper-style, round13)` |
| **figureTitle / subtitle / venueBadge** | **0 / 0 / 0** | 无图内大标题、副标题、会议/年份徽章 |
| **panelShadow / panelRxUniform** | **0 / 0** | 5 个面板全部 `style=paper`（无阴影、rx=0） |
| **iconTiles** | **0** | 无 `icon style=duotone|filled`；0 个 icon |
| **genericLabels** | **0** | 无 Dataset 1/2/3、Baseline A/B/C、D1/D2/D3 |
| **textScale** | **1.45%W** | 显式 `text` 中位 18px / 1240；≥1.4 通过 |
| **mediaArtifacts** | **6** | code / table / grouped_bars / heatmap / curve / pcap_stack |
| **nativeCode / pseudoMath / disclaimers** | **0 / 0 / 0** | 无脚本泄漏、无伪 LaTeX、无免责批注 |
| **aspectRatio / equalPanels** | **1.59 / 0** | 1240×780；面板宽 240/540/364/700/476 不等宽 |
| **headerBars / cardGrid / whiteCards** | **0 / 0 / 0** | 无标题条、无白卡阵列、无白卡 |
| **flowArrows / dashedZones / stepBadges** | **4 / 2 / 5** | 4 条跨面板箭头、2 条虚线、5 个编号徽章 |
| **pastelArea / satArea / whiteArea** | **0.23 / 0 / 0.59** | 粉彩 23%（≤45%），高饱和 0（粗网格），白 59% |
| **hueFamilies / saturatedHues** | **4 / 4** | 青 / 蓝 / 橙 / 玫红（3 主色 + 1 警示） |
| **typeSizes / textColors / strokeWidths / radii** | **7 / 4 / 2 / 5** | 字号 22/18/16/15/14/13/12.65；文字色 4；线宽 2；圆角 5 |
| **nearAlign / grayTextPct / inkStrokePct** | **0 / 0% / 83%** | 4px 网格对齐；无灰字；墨色描边 83% |
| **shadowDensity / rxUniformity / prose / dots** | **0 / 0 / 0 / 3** | 无阴影；无圆角均一；无解释句；3 个数据点圆点 |
| **medianTextPctW（SVG 全量）** | **1.13%W** | 阈值 1.0%W（双栏 1240px）通过；见 §7 说明 |
| **customIllustrations / icons / assets / threeD** | **6 / 0 / 0 / 0** | 5 个 step_badge + 1 个 pcap_stack |
| **placeholderTokens / genericIcons** | **0 / 0** | 无 n1..n4 占位符；无通用图标 |

### 4.4 `geometry`（advisory 全绿）

```bash
node bin/geometry.mjs docs/validation/generation/ablation_bars.sema
```

| 项 | 值 | 判定 |
| --- | --- | --- |
| overlap | 0 | 硬门通过 |
| labelOcclusion | 0/0 | 硬门通过 |
| contrast | min=7.04，0 违例 | 硬门通过 |
| crossings | 0 | advisory 通过 |
| obstacles | true（0 处箭头穿框/压字） | advisory 通过 |
| whitespace | 0.151 | advisory 通过（0.1–0.9） |
| alignment | within=0.979，sharedEdges=0.552 | advisory 通过（≥0.5 / ≥0.3） |
| hierarchy | `[18, 16]`，monotone=true | advisory 通过（geometry 只统计 `text` 原子，不含面板标题 22 与数据标签） |
| palette | chromatic=3，neutral=9 | advisory 通过（≤8） |
| colorblind | protanopia 0，deuteranopia 0 | advisory 通过（ΔE ≥10） |

### 4.5 `complexity`

`primitives=288`（text 115 / rect 76 / line 70 / path 22 / polyline 4 / polygon 1），SVG 38,228 B；上限 1500 / 800 / 1536 KB，全部通过。

### 4.6 PNG 像素统计（1240×780，PIL/numpy）

| 指标 | 本图 | 顶会原图参考（gap 分析） | 说明 |
| --- | --- | --- | --- |
| 非白占比（lum<0.98） | **0.821** | 0.536–0.574 | 密度充足（≥0.50） |
| 白色面积（lum>0.955 & chroma<0.06） | 0.597 | 0.52–0.54 | 白底 + 浅灰面板 |
| 粉彩面积（lum≥0.86 & 0.06<chroma≤0.36） | 0.165 | 0.18–0.23 | 3 个粉彩面板（黄/青/淡紫） |
| 高饱和面积（chroma≥0.35 & lum≤0.82） | **0.088** | 0.058–0.06 | 数据柱 + 热图深格 + 徽章，≤0.10 |
| 平均饱和度 | **0.120** | 0.123–0.16 | 低饱和主色 + 白底 |
| probe 文字行高（前 40 行中位） | 12px = **0.97%W** | 1.87%W（顶会）/ 1.16%W（round 12） | 见 §7 诚实说明：本图含 code/table/heatmap 等密集小标签，probe 全量中位低于 1.4%W；官方 `textScale` 门禁为 1.45%W |

---

## 5. round 13 硬规则自检表（§0 第 1–19 条）

| # | 硬规则 | 本图实测 | 判定 |
| --- | --- | --- | --- |
| 1 | 禁止图内标题/副标题/venue 徽章 | `figureTitle=0 / subtitle=0 / venueBadge=0`；顶部只有面板标题（22px）与编号徽章 | ✓ |
| 2 | 面板平涂，不要卡片 UI | 5 个 `panel style=paper`（无描边、rx=0、无阴影）；`panelShadow=0 / panelRxUniform=0` | ✓ |
| 3 | 禁止图标贴片 | `iconTiles=0`；0 个 icon，改用 5 个 `step_badge` + `pcap_stack` | ✓ |
| 4 | 每图 ≥2 类真实产物 | `mediaArtifacts=6`：code / table / grouped_bars / heatmap / curve / pcap_stack | ✓ |
| 5 | 字号放大 | `textScale=1.45%W`（≥1.4）；显式 text 18/16px；面板标题 22px；数据标签 15/14/13px | ✓ |
| 6 | 真实数据 | CIC-IDS2017 / UNSW-NB15 / CIC-DDoS2019；DiffuPac / KitNET / DT / IF；`genericLabels=0` | ✓ |
| 7 | 流程式版式 | 5 个不等宽面板（240/540/364/700/476）+ 主锚点 41%W×35%H + 4 条跨面板箭头；`equalPanels=0` | ✓ |
| 8 | 虚线分隔分区 | 2 条虚线（y=392 通栏、x=732 竖分隔）；`dashedZones=2` | ✓ |
| 9 | 编号步骤圆形徽章 | 5 个 `step_badge`（1–5，r=11，深墨底白字）；`stepBadges=5` | ✓ |
| 10 | 质感层次 | 6 个插图（5 徽章 + pcap 堆）、2 条虚线、3 个粉彩面板 + 2 个浅灰面板、2 级线宽、5 种圆角；无阴影（面板平涂） | ✓ |
| 11 | 信息密度 | `micro=9 / types=4`；非白 0.821；主锚点 41%W×35%H；次锚点 5 个 | ✓ |
| 12 | 禁止仪表盘味 | `headerBars=0 / cardGrid=0 / whiteCards=0 / flowArrows=4`；无标题条、无白卡网格 | ✓ |
| 13 | 零渲染硬伤 | `nativeCode=0 / pseudoMath=0`；公式用 `math` 原子 | ✓ |
| 14 | 图内不放免责批注 | `disclaimers=0`；图内只有模块名、数据集/方法名、数值与公式 | ✓ |
| 15 | 克制配色与视觉重心 | 青/蓝/橙 3 主色 + 玫红警示；白底 59% + 浅灰辅助线；图例覆盖 4 个语义色；面板无边框 | ✓ |
| 16 | One-Example-Through-All | 同一组数据集/方法贯穿 code → bars → heatmap → curve → table，数值一致 | ✓ |
| 17 | 不放「假数据图表」 | 消融数据图按任务要求给出真实数据集/方法名与一致数值；无「示意/非真实」批注 | ✓ |
| 18 | 反馈回路走外轨 | 无反馈回路；4 条前向箭头走面板间隙，不穿子框/文字；`obstacles=true`；宽高比 1.59 | ✓ |
| 19 | 统一英文排版 | 全英文；Arial 正文 + 衬线数学字体；线宽 2 级、圆角 5 值、图标统一线性/手绘 | ✓ |

---

## 6. 生成轮次与每轮改动

| 轮次 | 改动 | 结果 / 拦截项 |
| --- | --- | --- |
| **轮 1（重写首稿）** | 1240×780 两行流程式布局；5 个 `panel style=paper` 不等宽面板（240/540/364/700/476）；去掉图内标题/副标题/venue 徽章；5 个 `step_badge`；`code`（train.py 7 行伪代码）+ `grouped_bars`（4 方法 × 3 数据集 + 误差棒 + 数值标签）+ `heatmap`（3×4 + 格内数值 + colorbar + math 公式）+ `curve`（4 序列 + 置信带）+ `table`（方法 × 数据集 × 准确率）+ `pcap_stack`；4 条跨面板箭头 + 2 条虚线；真实数据集/方法/数值；显式 text 18/16px。 | `verify` **PASS**、`style-audit` **0 告警**、geometry 全绿；PNG 目检发现：① ②→③ 箭头压住热图 `UNSW-NB15` 行标签；② 柱顶 12 个数值标签互相重叠（`88.4/85.2/82.7` 等）。 |
| **轮 2（修碰撞 + 去冗余数值标签）** | ① 重排上排宽度：P2 568→540、P3 336→364，热图右移 x=964→970，②→③ 箭头 860→832..856，行标签不再被箭头压住；② 去掉 `grouped_bars value_labels=1`（12 个柱顶标签在 4 序列 × 3 组下必然重叠；精确数值由 ⑤ 表格承担，避免重复与拥挤）；③ 竖向 `summary` 箭头 x=820→800。 | `verify` **PASS**、`style-audit` **0 告警**、geometry 全绿；PNG 目检确认箭头与 `UNSW-NB15` 间距 20px、柱状图干净无重叠。 |
| **轮 3（放大数据标签与代码字号）** | ① `grouped_bars` / `curve` / 箭头标签 14→15px；② 热图轴标签 13→14px、格内数值保持 14px；③ 代码 13→14px（行宽 22 字符内，`for e in range(100):`），代码块 h=164→176；④ 数据集列表下移。 | `style-audit` 拦截 `typeSizes=8`（22/18/16/15/14/13/12.9/12.7）；PNG 目检发现热图 `DiffuPac` 与 `KitNET` 轴标签相碰。 |
| **轮 4（收敛字号种类 + 修热图标签）** | ① 去掉 `code title="train.py"`（去掉 12.9 一档），代码块 h=176→156，数据集列表上移（y=280/304/328/352）；② 热图轴标签 14→13px（`DiffuPac` 与 `KitNET` 留 4.8px 间距）；③ `pcap_stack` 48→56px。 | 最终 `verify` **PASS**、`style-audit` **0 告警**（`typeSizes=7`）、geometry 全绿；PNG 目检确认无标签碰撞、无溢出、无箭头压字。 |

**审计拦截项汇总**：轮 3 被 `style-audit` 拦截 `typeSizes=8`（>7），轮 4 通过去掉代码文件名条收敛到 7 档；其余轮次 `verify` / `style-audit` / `geometry` 均未拦截。目检拦截项：②→③ 箭头压行标签（轮 1→2）、柱顶数值标签重叠（轮 1→2，改为表格承载精确值）、热图轴标签相碰（轮 3→4）。

---

## 7. 审美自评

- **版式与信息流**：上排 ① Training setup（240）→ ② Accuracy by method（540，主锚点）→ ③ Relative gain（364），下排 ④ Training convergence（700）→ ⑤ Accuracy summary（476）；4 条箭头（①→②、②→③、②→④ `train`、②→⑤ `summary`）串起「配置 → 绝对精度 → 相对提升 / 训练收敛 → 汇总表」；y=392 通栏虚线与 x=732 竖虚线分隔阶段。与参考原图（HD15 虚线分组 + 真实表格、HD16 平涂粉彩 + 大矩阵锚点、P01 不等宽列 + 虚线分隔、HD24 大图表锚点）的版式语法一致。
- **锚点与层级**：`grouped_bars` 绘图区 41%W×35%H 是明确主锚点；热图 16%W×18%H、曲线 54%W×33%H、表格 36%W×22%H、代码块 17%W×20%H 构成 4 个次锚点；22px 面板标题 → 18px 正文 → 16px 注释 → 15/14/13px 数据标签，层级清晰；5 个编号徽章统一 24px。
- **配色**：严格 3 主色（青/蓝/橙）+ 1 警示色（玫红）；面板底色与内部强调线同色系（黄底琥珀线、浅灰底蓝/青线、青底青线、淡紫底蓝线）；热图同青色系浅→深，深格白字、浅格墨字，对比度最低 7.04；色盲 ΔE 全部 ≥10。
- **质感**：5 个 `step_badge` + 1 个 `pcap_stack` 手绘插图；代码块语法着色（关键字蓝、字符串青、数字琥珀、注释灰）；表格表头 + 斑马行；热图色阶 + colorbar；曲线置信带 + 圆点 marker；误差棒；无阴影、无高饱和标题条、无白卡网格。
- **密度与留白**：非白 0.821、白 0.597、粉彩 0.165、高饱和 0.088、平均饱和度 0.120；面板内无大面积空白，标题行留白由 pcap 插图与统计口径注释平衡。
- **可改进处 / 诚实说明**：
  1. **probe 全量文字行高中位 0.97%W**（前 40 行，12px/1240）低于顶会 1.87%W 与 round 12 的 1.16%W：本图包含 `code`（7 行 14px）、`table`（20 格 14px）、`heatmap`（12 格 + 11 轴标签 13–14px）等密集小标签，probe 按连通域行高统计会被这些小字拉低；官方 round 13 `textScale`（显式 `text` 原子中位）为 **1.45%W**，通过 ≥1.4 门禁。若后续要求 probe 口径也 ≥1.4%W，需要减少表格/代码行数或把数据标签整体放大到 17–18px（会牺牲 4×3 热图与 4 列表格的列宽）。
  2. **柱顶数值标签已移除**：4 序列 × 3 组共 12 个柱顶标签在 540px 宽面板内必然重叠（14px 标签宽 ~29px > 柱间距 ~27px）；精确数值由 ⑤ `table` 承担，柱状图保留误差棒、图例、y 轴刻度与网格。若必须保留柱顶标签，需要把面板加宽到 ≥640px 或减到 3 序列。
  3. **代码块无文件名条**：为把 `typeSizes` 从 8 收敛到 7（≤7 门禁），去掉了 `code title="train.py"`（12.9px 一档）；代码块仍保留等宽字体与语法着色。
  4. **未使用 3D 块**：数据图以真实产物（code/table/heatmap/curve/bars）与 pcap 插图提供质感，未加 `box3d`/`slab`；若需要更强质感可把 pcap 堆换成 `slab` 张量块，但会偏离「消融实验数据图」语义。

---

## 8. 引擎与流程 gap 清单

1. **`style-audit` 的 `textScale` 只统计显式 `text` 原子**：`code`/`table`/`heatmap`/`grouped_bars`/`curve` 内部标签不计入 `textScale`，因此可以出现 `textScale=1.45%W` 而 SVG 全量 `medianTextPctW=1.13%W`、probe 行高中位 0.97%W 的落差。建议 round 14 把 `textScale` 改为「显式 text + 数据原子标签」的加权中位，或同时报告 `probe` 口径，避免「显式 text 放大、数据标签仍小」的漏洞。
2. **`grouped_bars` 不支持数值标签避让/旋转/隔柱显示**：4 序列 × 3 组、面板宽 ≤560px 时，`value_labels=1` 的 14px 标签必然与相邻柱重叠（标签宽 ~29px > 柱间距 ~27px）。建议增加 `value_labels=auto`（仅当柱间距 ≥ 标签宽时显示）或 `value_labels=1 label_rotate=90`，或在柱顶标签间自动错层。
3. **`heatmap` 轴标签不支持换行/旋转**：长数据集名（`CIC-DDoS2019`）在 4 列 200px 宽热图上只能靠 13px 字号 + 左侧 90px 留白；建议支持 `xlabels` 换行（`\n`）或 `xlabel_rotate=30`，并让 `label_pad` 自动为 ylabels 预留左侧空间（当前需手算 heatmap x）。
4. **`code` 原子无「行宽自适应」**：`code` 按 `size=` 固定字号，超宽行会溢出面板；且 `title=` 会引入 `size*0.92` 的额外字号档，容易触发 `typeSizes>7`。建议 `code` 支持 `fit=1`（按 `w` 自动缩字号）或 `title_size=` 可显式对齐到已有字号档。
5. **`panel style=paper` 的标题下划线计入 `radii`（rx=1）**：`title_style=text accent=` 画出的 2px 下划线带 `rx=1`，会占用 `radii` 预算（本图 5 档：1/1.5/2/4/6，刚好 ≤5）。建议把装饰性下划线排除在 `radii` 统计外，或允许 `accent_rx=0`。
6. **`style-audit` 的 `dashed` 只统计 `zone|rect`**：本图用 `line dash="3,3"` 做分隔，`dashed=0` 但 `dashedZones=2`；两个指标口径不一致，建议统一。
7. **`geometry` 的 `hierarchy` 只统计显式 `text`**：面板标题（22px）与数据标签（15/14/13px）不参与层级检查，`hierarchy=[18,16]` 不能反映真实字号层级；建议把 panel title 与数据原子 `label_size` 纳入。
8. **流程 gap**：`style-audit` 的 `typeSizes` 上限 7 对「面板标题 + 正文 + 注释 + 数据标签 + 代码 + 徽章」的密集数据图偏紧（本图去掉代码文件名条才收敛到 7）；建议对 `code`/`table` 内部字号单独计数或放宽到 8。
