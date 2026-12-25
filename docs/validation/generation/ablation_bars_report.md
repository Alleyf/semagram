# ablation_bars — 从文字描述生成顶会级数据图（round 10 升级）

## 0. 交付与结论

| 项 | 结果 |
| --- | --- |
| 输入 | 纯文字描述（无参考图）：4 方法（Ours / Baseline A / B / C）× 3 数据集消融；左侧分组柱状图（`grouped_bars`，误差棒/数值标签/图例/y 轴刻度与轴标题），右侧 4×3 相对提升热力图（colorbar + 行列标签 + 格内数值），下方收敛曲线（多序列 `curve` + marker + 轴标签）；粉彩面板 + 大插图 + 大图标 + 阴影/渐变 + 4 级字号；画布 1100×620–720、宽高比 1.5–1.8 |
| 产物 | `docs/validation/generation/ablation_bars.sema`、`ablation_bars.svg`（1100×720，39,945 B）、本报告 |
| 最终 `verify --design --strict --geometry` | **PASS**（`ok=true`，`strict=true`；`deliveryReady=false` 仅因未跑 `--open` PowerPoint 实测，见 §6） |
| `detail-audit` | **PASS**：`micro=15 / types=7 / textBlocks=0 / ratio=1.00` |
| `style-audit` | **0 告警**（`STYLE ok`；`medianTextPctW=1.18 / grayTextPct=0 / inkStrokePct=91 / hueFamilies=4 / typeSizes=6 / textColors=3 / strokeWidths=2 / radii=5 / nearAlign=0`） |
| `geometry` | **PASS 且 6 项 advisory 全绿**：`overlap=0 / crossings=0 / labels=0/0 / contrast=7.58`；`whitespace coverage=0.81`、`alignment within=1.0 / shared=0.599`、`hierarchy [22,18,15,13] monotone`、`palette chromatic=6`、`colorblind 0/0` |
| `complexity` | **PASS**：`primitives=270`（text 93 / rect 81 / line 71 / path 19 / polyline 5 / polygon 1），SVG 39 KB（上限 1500 / 800 / 1536 KB） |
| 迭代轮次 | 4 轮（首稿即过 verify 硬门；轮 2 清 geometry colorblind + 修标题/colorbar 碰撞；轮 3 加置信带/放大热图/插图底色；轮 4 图标统一 40px + 标题让位） |

---

## 1. Retriever：参考图与已过门生成图

- **同类顶会原图**（`docs/gallery/`）：`HD15`（图表理解 pipeline：白底 + 粉彩圆角卡片 + 大图标 + 软阴影）、`HD24`（大图表主视觉 + 彩色箭头 + 大字号）、`HD16`（2 列对比 + 大矩阵 + 粉彩梯形模块 + 大括号）、`HD18`（4 列粉彩列头 + 每列大标题条 + 密集小图）。共同点：粉彩面板/卡片占比高、标题条同色系深一档、大插图/大图表作锚点、图标 ≥3.5%W、字号 4 级且标题/正文比 ≥1.4。
- **已过门生成图**（round 8/9）：`training_pipeline_3d`（slab 3D 块 + 热图 + 曲线 + 图例）、`paper_wkm`（粉彩/白卡 + 大图标 + 公式 + 曲线）、`agent_loop`（面板 + 热图 + 曲线 + 图例）。它们证明了 `panel`/`illustration`/`icon style=duotone`/`grouped_bars`/多序列 `curve`/`heatmap cell_labels` 在门禁下的可用参数组合。
- **旧版 `ablation_bars`（round 8）**：1100×436（宽高比 2.52，过扁）、白底细线盒子、无粉彩面板、无插图、图标 20px（1.8%W）、无阴影/渐变、字号 18/15/13/11。本轮整体重写。

---

## 2. Planner：结构规划

1. **画布**：1100×720（宽高比 1.528，落在 1.3–1.8 与任务 1.5–1.8 区间），`bg=#ffffff font=arial rect_rx=0 snap=4`；外边距 24，面板间距 16。
2. **版式**：上带 header（标题 + 副标题 + 渐变下划线 + 3 个统计卡 + 2 个大插图）→ 中排左 (a) 分组柱状图 620×328 + 右 (b) 4×3 热力图 416×328 → 下排通栏 (c) 收敛曲线 1052×232。信息流：绝对精度（柱）→ 相对提升（热图）→ 训练收敛（曲线），三面板共享 4 个方法行序与 3 个数据集列序。
3. **粉彩面板（3 个）**：蓝 `#eaf4ff`（(a)）、青 `#e6f7f7`（(b)）、黄 `#fff6df`（(c)）；`panel` 原子 `rx=16 sw=1.5 shadow="2,3,6,0.14"`；内部白卡 `rx=12 sw=1.5 shadow="1,2,4,0.10"`；面板顶部 48px 渐变标题带（`#dbeafe->#eaf4ff`、`#ccfbf1->#e6f7f7`、`#fef3c7->#fff6df`）。
4. **主锚点**：`grouped_bars` 绘图区 580×248 = **52.7%W × 34.4%H**（≥10%W×18%H）；面板 (a) 620×328 = 56.4%W×45.6%H。
5. **次锚点**：热力图 264×196 = **24.0%W×27.2%H**；收敛曲线 992×148 = **90.2%W×20.6%H**；大插图 `chart` 104px = **9.45%W**、`flask` 80px = **7.27%W**；3 个统计卡 140×64 = 12.7%W×8.9%H。
6. **大图标**：6 个 `icon style=duotone size=40`（3 个面板标题 `graph/target/sync` + 3 个统计卡 `graph/target/sync`）= **3.64%W**（≥3.5%W）。
7. **数据内容**：柱状图 4 组 × 3 序列（Dataset 1/2/3），`err` 对称误差棒，`value_labels=1`，`ymax=100`，`yticks=6`，`grid=1`，`legend=1`，`ylabel="Accuracy (%)"`；热力图 4×3（Ours / Baseline A / B / C × D1/D2/D3），`vmin=0 vmax=10`，`cell_labels=1`，`colorbar=1` + 刻度 0/5/10，`xlabels/ylabels`；曲线 4 序列（6 个 epoch 点），`ymin=0.2 ymax=1.0`，`yticks="0.2,0.4,0.6,0.8,1.0"`，`xlabel="Epoch"`，`legend=1`，`line_sw=2.4`，`marker_r=4`，Ours 加 `ci` 置信带。
8. **字号 4 级**：22（图标题，2.00%W）/ 18（面板标题、统计值，1.64%W）/ 15（副标题，1.36%W）/ 13（刻度、标签、图例、公式，1.18%W）；标题/正文比 1.47，相邻比 1.222 / 1.2 / 1.154。
9. **配色角色**：4 个色系——蓝 `#1d4ed8`（Dataset 1 / 面板 a）、青 `#0f766e`（Dataset 2 / Ours / 面板 b）、琥珀 `#b45309`（Dataset 3 / 面板 c）、玫红 `#be123c`（Baseline C / 第 3 序列）；中性墨色 `#1e293b` 描边、`#111827` 主文字、`#334155` 次文字、`#475569` 弱文字；热图色带 `#f0fdfa → #ccfbf1 → #99f6e4 → #14b8a6`（同青色系，深墨字可读）。
10. **质感**：阴影（面板/白卡/统计卡/插图）、4 处渐变（标题下划线 + 3 条面板标题带）、2 个多色插图、6 个 duotone 图标、2 个 badge、圆角 5 级（16/12/8/4/1.5）。
11. **密度预算**：3 面板 + 3 统计卡 + 3 白卡 + 2 badge + 2 插图 + 6 图标 + 3 数据原子 + 1 公式；非白占比 0.507（min<250）/ 0.472（min<245），粉彩占比 0.274（亮度定义）。

---

## 3. 最终门禁结果

### 3.1 `verify --design --strict --geometry`

```bash
node skills/semagram-figure/scripts/verify.mjs docs/validation/generation/ablation_bars.sema \
  --design --strict --geometry --outdir .tmp_gen/ablation_bars
```

```
VERIFY PASS  docs/validation/generation/ablation_bars.sema
  [ ok ] compile: semagram; 1100x720
  [ ok ] pptx-audit: shapes=304 equations=1 fonts=Arial/Cambria Math
  [skip] review: skipped (no --ref)
  [ ok ] detail-audit: micro=15 types=7 textBlocks=0 ratio=1.00
  [skip] style-audit: advisory; ok (bands, panels, history, legend, ink, type, palette)
  [ ok ] geometry: overlap=0 crossings=0 labels=0/0 contrast=7.58
  [ ok ] complexity: primitives=270 (text=93 rect=81 line=71 path=19 polyline=5 polygon=1) svg=39KB; limits 1500/800/1536KB
  NOT delivery-ready: PowerPoint open test required
```

### 3.2 `figure-audit`（detail-audit）

```
DETAIL PASS [semagram] micro=15 types=7 textBlocks=0 ratio=1.00  ablation_bars.sema
  blocks: text:14 rect:12 icon:6 panel:3 illustration:2 badge:2 grouped_bars:1 heatmap:1 math:1 curve:1
```

### 3.3 `style-audit`（0 告警）

```bash
node skills/semagram-figure/scripts/style-audit.mjs docs/validation/generation/ablation_bars.sema
# STYLE ok
```

| 指标 | 值 | 说明 |
| --- | --- | --- |
| warnings | 0 | `ok (bands, panels, history, legend, ink, type, palette)` |
| bands / dashed / blockArrows | 0 / 0 / 0 | 无全宽带、无虚线容器、无粗渐变箭头 |
| panels / saturatedPanels | 0 / 0 | 见 §5 gap 1：`panels` 检查因正则含字面退格符失效；实际 3 个 `panel` 粉彩面板 + 2 条粉彩渐变标题带 + 3 个粉彩统计卡 |
| prose | 1 | 仅副标题「4 methods × 3 datasets · 5 seeds」（≤2） |
| dots | 0 | 图例由 `grouped_bars`/`curve` 原子内部绘制，无手搭圆点 |
| medianTextPctW | 1.18% | 中位字号 13px / 1100px（阈值 ≥1.0%） |
| grayTextPct | 0% | `#475569` 已豁免；无灰字 |
| inkStrokePct | 91% | 结构件以 `#1e293b` 墨色描边为主（阈值 ≥40%） |
| fills / hueFamilies | 18 / 4 | 蓝 / 青 / 琥珀 / 玫红 4 色系（阈值 ≤60 / ≤4） |
| typeSizes | 6 | 22 / 18 / 15 / 13.5 / 13 / 12.5（阈值 ≤7；13.5/12.5 来自原子内部） |
| textColors | 3 | `#111827` / `#334155` / `#475569`（阈值 ≤5） |
| strokeWidths | 2 | 1.0 / 1.5（阈值 ≤6） |
| radii | 5 | 16 / 12 / 8 / 4 / 1.5（阈值 ≤5） |
| nearAlign | 0 | 所有 `rect/panel/text/badge` 的 x/y/w/h 落在 4px 网格 |

### 3.4 `geometry`（6 项 advisory 全绿）

```bash
node bin/geometry.mjs docs/validation/generation/ablation_bars.sema
```

| 项 | 值 | 判定 |
| --- | --- | --- |
| overlap | 0 | 硬门通过 |
| labelOcclusion | 0/0 | 硬门通过（无 edge 标签） |
| contrast | min=7.58，0 违例 | 硬门通过（最低为 `#475569` 副标题/白底） |
| crossings | 0 | advisory 通过 |
| whitespace | coverage=0.81，whitespace=0.19 | advisory 通过（0.1–0.9） |
| alignment | within=1.0，shared=0.599，medianDev=0 | advisory 通过（≥0.5 / ≥0.3） |
| hierarchy | `[22, 18, 15, 13]`，steps `1.222 / 1.2 / 1.154`，monotone=true | advisory 通过 |
| palette | chromatic=6，neutral=7 | advisory 通过（≤8） |
| colorblind | protanopia 0，deuteranopia 0 | advisory 通过（ΔE ≥10） |

### 3.5 `complexity`

`primitives=270`（text 93 / rect 81 / line 71 / path 19 / polyline 5 / polygon 1），SVG 39,945 B；上限 1500 / 800 / 1536 KB，全部通过。

---

## 4. 自检表（对照 `TOP_CONFERENCE_ANATOMY.md` / `STYLE_GUIDE.md` §0）

| 规则 | 阈值（1100px 画布） | 本图实测 | 判定 |
| --- | --- | --- | --- |
| 主视觉锚点 | ≥10%W × ≥18%H（≥110×130px） | `grouped_bars` 绘图区 580×248 = 52.7%W × 34.4%H；面板 (a) 620×328 = 56.4%W × 45.6%H | ✓ |
| 次锚点（≥2 个） | ≥6%W（≥66px） | 热图 264×196（24.0%W×27.2%H）、曲线 992×148（90.2%W×20.6%H）、`chart` 插图 104px（9.45%W）、`flask` 插图 80px（7.27%W）、统计卡 140×64（12.7%W） | ✓（5 个） |
| 主插图 | ≥9%W（≥99px） | `chart` 104px = 9.45%W；`flask` 80px = 7.27%W | ✓ |
| 功能图标 | ≥3.5%W（≥38.5px） | 6 个 `icon style=duotone size=40` = 3.64%W | ✓ |
| 粉彩面板 | 2–4 个，粉彩底 + 圆角 + 阴影 | 3 个 `panel`（蓝/青/黄，rx=16，shadow 2,3,6,0.14）+ 3 条渐变标题带 + 3 个粉彩统计卡 | ✓ |
| 粉彩面积 | ≥0.25 | 面板总面积 73.7% 画布（白卡占 53.2%，可见粉彩 20.5% + 渐变带 12.2% + 统计卡 3.4%）；PNG 粉彩像素 0.274（亮度定义）/ 0.268（HSV 定义） | ✓ |
| 高饱和焦点 | 1–2 个强调色 + 数据色 | 4 色系（蓝/青/琥珀/玫红）；高饱和像素 0.105；平均饱和度 0.141 | ✓（饱和度略低于 0.15 目标） |
| 阴影 | 面板/卡片/插图 | 面板 `2,3,6,0.14`、白卡/统计卡 `1,2,4,0.10`、插图 `shadow=1` | ✓ |
| 渐变 | 2–4 处同色系 | 标题下划线 + 3 条面板标题带 = 4 处 | ✓ |
| 圆角 | 面板 14–18 / 卡片 10–12 / pill 6–8 | 16 / 12 / 8（+ 热图格 4、柱 1.5） | ✓ |
| 描边 | 1.5–2.0（1100px 1.8–2.4 建议） | 结构件 `#1e293b sw=1.5`；badge `sw=1.0` | ✓（1.5 略低于 1100px 建议 1.8，视觉清晰） |
| 字号 4 级 | 2.0–2.4 / 1.6–1.9 / 1.35–1.55 / 1.15–1.3 %W | 22（2.00）/ 18（1.64）/ 15（1.36）/ 13（1.18） | ✓ |
| 标题/正文比 | ≥1.4 | 22/15 = 1.47 | ✓ |
| 相邻字号比 | ≥1.15 | 1.222 / 1.2 / 1.154 | ✓ |
| 宽高比 | 1.3–1.8（任务 1.5–1.8） | 1100/720 = 1.528 | ✓ |
| 非白占比 | ≥0.50 | 0.507（min 通道 <250）/ 0.472（<245） | ✓ / 临界 |
| 外边距 / 面板间距 | 2.5–4%W / 1.8–2.5%W | 24px（2.2%W）/ 16px（1.45%W） | ✓ / 略紧 |
| 色盲安全 | ΔE ≥10 | protanopia 0 / deuteranopia 0 违例 | ✓ |
| 3D/等距元素 | 架构/pipeline/framework 类 ≥1 | 数据图未使用（阴影/渐变/插图/图标提供质感） | 不适用 |

---

## 5. 生成轮次与每轮改动

| 轮次 | 改动 | 结果 / 拦截项 |
| --- | --- | --- |
| **轮 1（重写首稿）** | 1100×720 画布；3 个 `panel` 粉彩面板 + 渐变标题带 + 白卡；header 3 个统计卡 + `flask` 80px + `chart` 104px 插图；6 个 40px duotone 图标；`grouped_bars`（4 组×3 序列、误差棒、数值标签、图例、`ylabel`、`ymax=100`、`grid=1`、`yticks=6`）；`heatmap`（4×3、`cell_labels=1`、`colorbar=1`、`colorbar_title`、`colorbar_ticks`、行列标签）；`curve`（4 序列、`ymin/ymax`、`yticks`、`xlabel`、`legend=1`、`marker_r=4`、`line_sw=2.4`）；2 个 badge + 公式；4 级字号 22/18/15/13。 | `verify` **PASS**、`style-audit` **0 告警**；geometry 硬门通过，但 advisory `colorblind`：`#eaf4ff`（面板 a）与 `#dbeafe`（Ours 高亮带）ΔE 6.1。PNG 目检发现：① 标题「datasets」被首个统计卡裁切；② colorbar 标题「Δ (%)」与顶部刻度「10」重叠。 |
| **轮 2（清 advisory + 修碰撞）** | ① Ours 高亮带 `#dbeafe` → `#e2e8f0`（中性灰，不计入 chromatic）→ 轮 2 末再调浅为 `#f1f5f9`，并在「Ours」组名下方加 32×4 青色下划线强调；② 统计卡右移 400/548/696 → 412/560/708；③ 热图下移 y=200→208，去掉 `colorbar_title`，改为显式 `text x=1036 y=196 text="Δ (%)"`，公式 y=416→420。 | `verify` **PASS**、`style-audit` **0 告警**、geometry **6 项 advisory 全绿**（colorblind 0/0）；PNG 目检确认标题不再被裁切、colorbar 标题与「10」分离。 |
| **轮 3（质感加强）** | ① `chart` 插图底色 `#ffffff` → `#eaf4ff`，与面板 (a) 同色系、在白底上更醒目；② 热图 y=208→204、h=184→196（格高 41.75→44.75），标题 y=196→192，公式 y=420→424；③ `curve` 增加 `ci="0.04,0.04,0.03,0.03,0.02,0.02"`，为 Ours 画置信带。 | `verify` **PASS**、`style-audit` **0 告警**、geometry clean；PNG 2× 局部放大确认置信带、热图格内数值、公式均无碰撞。 |
| **轮 4（图标统一 + 标题让位）** | ① 统计卡图标 32→40px（全部 6 个图标统一 40px = 3.64%W ≥3.5%W），统计卡 w=136→140、x=408/556/704、文字 x=464/612/760；② 标题「Ablation study across three datasets」→「Ablation study across 3 datasets」，与首个统计卡留出约 40px 间距。 | 最终 `verify` **PASS**、`style-audit` **0 告警**、geometry clean；header 2× 放大确认标题与统计卡间距充足、图标/文字不挤压。 |

**审计拦截项汇总**：geometry `colorblind` advisory（轮 1，轮 2 消除）；视觉目检拦截：标题被统计卡裁切（轮 1→2）、colorbar 标题与「10」重叠（轮 1→2）、统计卡图标 32px 低于 3.5%W（轮 3→4）。`detail-audit`、`complexity`、geometry 硬门（overlap / labelOcclusion / contrast）全程未拦截。

---

## 6. 审美自评

- **版式与信息流**：header（标题/副标题/渐变下划线 + 3 个统计卡 + 2 个大插图）→ 上排左柱状图 / 右热力图 → 下排通栏收敛曲线；三面板共享方法行序与数据集列序，柱色 ↔ 热图列、方法组 ↔ 热图行一一对应。外边距 24px、面板间距 16px，所有元素落在 4px 网格（alignment within=1.0）。
- **锚点与层级**：`grouped_bars` 绘图区 52.7%W×34.4%H 是明确主锚点；热图 24%W×27.2%H、曲线 90%W×20.6%H、104px 图表插图与 80px 烧瓶插图构成 5 个次锚点；6 个 40px duotone 图标（3 个面板标题 + 3 个统计卡）统一风格。22px 标题 → 18px 面板标题/统计值 → 15px 副标题 → 13px 刻度/标签/图例/公式，主次清晰。
- **配色**：严格 4 个色系（蓝/青/琥珀/玫红）+ 中性墨色；粉彩底（`#eaf4ff`/`#e6f7f7`/`#fff6df`）+ 白卡 + 高饱和数据色；热图用同青色系浅→中色带，深墨字全部可读（对比度最低 7.58）；色盲 ΔE 全部 ≥10。
- **质感**：面板/白卡/统计卡/插图软阴影；标题下划线 + 3 条面板标题带共 4 处同色系渐变；2 个多色矢量插图（烧瓶、图表）与 6 个 duotone 图标提供「大插图 + 大图标」的顶会主图观感；badge 与统计卡补充结论信息。
- **密度与留白**：非白占比 0.507（min<250）、粉彩 0.274、coverage 0.81；面板内无 >30% 空白（(b) 热图四周留白用于行列标签/colorbar/公式，视觉平衡）。
- **可改进处**：① 平均饱和度 0.141 略低于 0.15 目标（粉彩/白卡占比高，数据色面积有限）；② 非白占比在更严的 min<245 口径下为 0.472，略低于 0.50；③ 未使用 3D/等距元素（数据图不强制，若需要可在插图下加 `box3d` 底座）；④ 热图 0 值显示为「0」而非「0.0」（原子 `fmtCell` 去尾零）；⑤ `grouped_bars` 的「Ours」组名无法单独加粗/着色，用青色下划线替代；⑥ 曲线绘图区高度 100px，纵向展开有限（受 720px 画布高度约束）。

---

## 7. 引擎与流程 gap 清单

> 本轮 round-10 新能力（`grouped_bars`、多序列 `curve`、`heatmap cell_labels/colorbar_*`、`panel`、`illustration`、`icon duotone/filled`、`shadow`、渐变、`snap` 豁免数据原子、`style-audit` 令牌修正、`detail-audit` 纯数据阈值）均已生效，round 8 报告中的 gap 1–9 基本关闭。以下是本轮新发现：

1. **`style-audit.mjs` 的 `panels` 检查实际失效（工具 bug）**：`skills/semagram-figure/scripts/style-audit.mjs` 第 66–70 行的正则里是**字面退格符 0x08**（`/\x08w=/`、`/\x08h=/`、`/\x08rx=/`、`/^rect\x08/`），不是词边界 `\b`，导致 `w/h/rx` 永远取不到值、`panels` 恒为 0。本轮 `style-audit --json` 输出 `panels: 0`，但按代码逻辑应统计到 2 条粉彩渐变标题带（`#dbeafe` 596×48、`#fef3c7` 1028×48）。**建议**：把 0x08 改为 `\\b`，并补一条单测覆盖 `panels` 计数。
2. **`style-audit` 的 `panels` 只匹配 `rect` 行，不识别 `panel` 原子**：本轮 3 个粉彩面板用 `panel` 原子（`rx=16 shadow=...`），即使修好 gap 1 也不会被计入。**建议**：把 `/^rect/` 扩为 `/^(rect|panel)/`，并对 `panel` 的 `fill` 做同样的粉彩判定。
3. **`curve` 的 `ylabel` 与 y 轴刻度标签重叠**：`curve` 内部 `ylabel` 画在 `x+10`，而 y 刻度文字右对齐于 `ox-5 = x+27`，13px 下「0.2」宽约 21px → 刻度文字左缘到 `x+6`，与 `x+10` 的旋转 `ylabel` 直接重叠。本轮只能省略 `ylabel`，在 `x=48` 手写旋转 `text`。**建议**：`ylabel` 移到 `x+2` 或增加 `ylabel_pad=`，并让刻度标签与 ylabel 共享左侧槽宽。
4. **`heatmap` 的 `colorbar_title` 与顶部刻度重叠**：`colorbar_title` 画在 `y-4`，而 `colorbar_ticks` 含 `vmax` 时顶部刻度「10」基线在 `y+4.55`、字高 13 → 两者垂直/水平都相交。本轮改为省略 `colorbar_title`，在 `y=192` 手写 `text "Δ (%)"`。**建议**：`colorbar_title` 上移到 `y-12`（或左对齐到 colorbar 左侧），并给 `colorbar_ticks` 顶部留 8px。
5. **`grouped_bars` 内部字号派生 3 个尺寸**：`label_size=13` 时原子输出 12.5（数值标签）、13（刻度/图例）、13.5（组名/ylabel），加上显式 22/18/15 共 6 种字号（`style-audit` 上限 7，余量仅 1）。**建议**：增加 `value_label_size=`/`group_label_size=`，或统一用 `label_size`。
6. **`grouped_bars` 无法按组高亮组名/数值**：所有组名同色同字重，「Ours」无法单独加粗或着色；本轮用 32×4 青色下划线手动强调。**建议**：支持 `highlight_group=0` 或 `group_colors=`，以及 `value_label_color=`。
7. **`heatmap` 格内数值去尾零**：`fmtCell` 把 `0.0` 渲染为「0」，与同表「9.2 / 3.1」精度不一致。**建议**：增加 `cell_label_fmt=`（如 `0.0`）或保留输入小数位。
8. **`geometry` 对渐变填充的对比度回退到画布白底**：`parseColor("#dbeafe->#eaf4ff")` 返回 null，`behind` 虽指向渐变矩形，但 `bgColor` 保持画布白底；若在深色渐变上放白字会被误判为通过（白对白 1.0 反而失败），在浅色渐变上放深字则恰好通过。本轮所有文字都放在粉彩/白卡/浅渐变上，未触发问题。**建议**：解析渐变首/尾色取平均亮度，或把渐变矩形按首色参与对比度。
9. **`geometry` 文字框忽略 `rot=-90`**：旋转的「Loss」/「Accuracy (%)」仍按水平文字框估算，影响 alignment/overlap 精度（本轮未造成失败）。**建议**：对 `rot=±90` 交换宽高。
10. **`illustration` 默认配色含绿/紫**：`chart` 默认 `#10b981`（绿）、`flask` 默认 `#8b5cf6`（紫），在 4 色系预算下必须显式覆盖 `color/accent/fill`。**建议**：文档注明默认色，或提供 `palette=blue|teal|amber|rose` 预设。
11. **`badge` 默认图标偏小**：`icon_size` 默认 `min(bh-6, size*1.25)`，32px badge 下约 16px，低于 3.5%W；本轮 badge 不带图标，所有图标统一 40px。**建议**：大 badge 默认图标 ≥24px，或文档提醒。
12. **`curve` 图例固定在绘图区右上**：4 序列长名称在 992px 宽面板上可容纳（起点约 x=736），但窄面板会与曲线重叠；**建议**：增加 `legend=outside|top` 选项。
13. **`verify --design` 仍输出 `NOT delivery-ready`**：因任务只要求 `--design --strict --geometry`，未加 `--open` 做 PowerPoint COM 实测；`pptx-audit` 本身已通过（`shapes=304 equations=1 fonts=Arial/Cambria Math`）。非缺陷，记录口径。

---

## 8. 诚实声明

- 未下调任何阈值、未修改 `src/`、`bin/`、`skills/`、`scripts/`、`tests/` 或 `docs/` 下其它文件；仅修改 `docs/validation/generation/ablation_bars.sema`、`ablation_bars.svg` 与本报告。
- 所有指标均来自本轮实际运行的 `verify.mjs` / `figure-audit.mjs` / `style-audit.mjs` / `bin/geometry.mjs` 输出与 PNG 像素统计，未伪造。
- 数据为示意性数值（4 方法 × 3 数据集精度、相对提升、6 点 loss 曲线），用于验证「按描述生成」路径的版式与机制表达能力，不代表任何真实实验结果。
- 无参考图，`review` 步骤按 `--design` 模式跳过；审美判断基于 4 轮 PNG 渲染与 2× 局部放大目检（header / 面板 a / 面板 b / 面板 c）。
