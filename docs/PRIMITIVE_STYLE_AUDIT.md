# 基础图元风格根因审计（Primitive Style Audit · Round 18）

> 问题：生成图（Track B）与顶会主图的差距，是否有一部分来自**最基础图元（rect / circle / line / path / text / panel / zone / edge）本身的默认风格**——即上层再怎么调，底层默认值仍把图拉向「线框 + 仪表盘 + 衬线」？
> 结论：**是，但只占一部分**。基础层默认值确实与顶会风格不符（已在本轮通过可编辑 style tokens + `topconf` profile 修复）；但当前 10 张生成图已经逐条覆盖了这些默认值，实测差距主要来自**构图层的密度 / 饱和度 / 色相家族 / 边密度**，不是默认值本身。

## 1. 方法

1. **默认值探针**：用最小 DSL 逐个编译 `rect` / `circle` / `dot` / `ellipse` / `line` / `path` / `text` / `panel` / `zone` / `edge`，读取引擎实际输出的 SVG 属性（`node` 脚本，未入库）。
2. **像素统计**：45 张顶会原图（`docs/gallery/*.webp`）与 10 张生成图（`docs/validation/generation/*.sema`，Inkscape 导出 PNG）统一缩到 **520px 宽**后统计：非白占比、粉彩占比（S 0.04–0.35 且 V ≥ 0.85）、高饱和占比（S > 0.5）、暗部占比（V < 0.35）、Colorfulness（Hasler–Süsstrunk）、色相家族数（30° 一档、占比 > 3%）、边密度（灰度相邻像素差均值）。取中位数。
3. **SVG 属性统计**：解析 10 张生成图 SVG 的 `stroke` / `stroke-width` / `fill` / `rx` / `font-family` / `font-size` 分布。

## 2. 默认值探针：基础图元默认风格 vs 顶会典型

| 图元 | 引擎默认（legacy） | 顶会典型 | 判定 |
| --- | --- | --- | --- |
| `rect` | fill `#ffffff`，stroke `#111827`（墨色），sw `1.3`，rx `8` | 粉彩/白底 + 同色系深色或浅灰 `#cbd5e1` 细边（0.7–1.0），或 `stroke=none`；小元素 rx 3–6 | 默认是「深墨线框」，不是顶会 |
| `circle` | fill `#ffffff`，stroke `#111827`，sw `1.5` | 粉彩/高饱和填充 + 同色系或白色细边（0.8–1.2） | 同上 |
| `dot` | fill `#4a86c5`（旧蓝），stroke `#111827`，sw `1.35` | 高饱和强调色（`#2563eb` 等）+ 白边 | 旧调色板 |
| `line` / `path` | stroke `#111827`，sw `1.4`，三角箭头 6（随 sw 缩放） | 语义色或 `#334155`，sw 1.2–1.8，箭头 8–10px | 默认黑墨箭头偏重 |
| `edge` | stroke `#111827`，sw `1.35` | 同上 | 同上 |
| `text` | 字体 **Times New Roman（衬线）**，size `12.5`，fill `#111827` | 标签用无衬线（Arial/Helvetica），公式用衬线 | 默认字体错位 |
| `panel` | fill `#f8fafc`，stroke `#cbd5e1`，sw `1.2`，rx `12`，`title_style=bar`（高饱和标题条） | 粉彩平涂、无标题条、深色文字标题、rx 8–14、细边或无边框 | 默认是「仪表盘卡片」 |
| `zone` | fill `#ffffff`，stroke `#475569`，sw `1.4`，rx `12` | 浅灰 `#cbd5e1` 虚线 1.0–1.2 或粉彩底 | 默认描边偏重 |
| `theme.original` | known `#4a86c5`、emerging `#fce588`、query `#9d83be`、clsGreen `#4f7c3c`、repBrown `#7c3008`、genBlue `#2f578e`、accent `#7c3aed` | `#2563eb` / `#f59e0b` / `#7c3aed` / `#0f766e` / `#d97706` / `#1d4ed8` | 旧调色板（偏暗、偏饱和） |

**基础层还缺三样东西**：

1. **没有可编辑的样式层**：默认值硬编码在 `engine.js` 的每个 `case` 里，没有 token 表、没有 profile、没有 CLI/API 覆盖入口；想改基础风格只能改引擎源码。
2. **SVG 图元没有 `data-prim` 标记**：只有数据原子（`bars`/`curve`/`heatmap`）、`icon`、`illustration`、`math` 带 `data-prim`；`rect`/`circle`/`line`/`path`/`text`/`panel`/`zone`/`edge` 没有，矢量编辑器或脚本里无法按图元类型选中/批量改样式。
3. **默认值没有「顶会档」**：`figure=method|data` 的生成图与复刻图共用同一套 legacy 默认值。

## 3. 像素统计：顶会原图 vs 生成图（统一 520px 宽，中位数）

| 指标 | 顶会原图（45） | 生成图（10） | 差距 |
| --- | --- | --- | --- |
| 非白像素占比 | 0.534 | 0.370 | **−31%**（生成图更空） |
| 粉彩占比 | 0.340 | 0.649 | **+91%**（生成图大面积平涂粉彩） |
| 高饱和占比（S>0.5） | 0.079 | 0.051 | **−35%**（强调色不足） |
| 暗部占比（V<0.35） | 0.050 | 0.029 | **−42%**（缺深色锚点） |
| Colorfulness | 0.133 | 0.101 | **−24%** |
| 色相家族数 | 6 | 4 | **−2**（配色偏单一） |
| 边密度 | 0.090 | 0.048 | **−47%**（线条/细节少） |

逐图（生成图 @520px）：`ablation_bars` nonwhite 0.10、`conceptual_compare` 0.18、`radial_taxonomy` 0.24 最空；`paper_wkm` pastel 0.88、`pipeline_rag` 0.81、`paper_diffupac` 0.78 最「粉彩化」；`architecture_transformer` 只有 2 个色相家族。

## 4. SVG 属性统计（10 张生成图）

- 描边色：`#111827`、`#475569`、`#1e293b`、`#94a3b8`、`#cbd5e1` 为主（墨色/灰，几乎没有语义色描边）。
- 线宽：`0.8`、`0.75`、`0.9`、`1.2` 为主（符合 round 14「极细描边」规则）。
- 圆角：`0`（canvas `rect_rx=0`）、`2`、`4`、`6`、`8`。
- 字体：Arial + Times New Roman（canvas `font=arial`，公式用 Times）。
- 填充：`#111827`/`#475569`（文字）、`#ffffff`、`#dbeafe`、`#f1f5f9` 等。

**关键事实**：10 张生成图的 146 个 `rect` 全部显式写了 `stroke`/`fill`，185 个 `line` 全部显式写了 `stroke`/`sw`，352 个 `text` 全部显式写了 `color`，canvas 全部声明 `font=arial`。也就是说，**现有生成图已经逐条覆盖了基础默认值**——把默认值改成顶会档后，10 张图的渲染结果 **0.00% 像素变化**（逐张比对确认）。

## 5. 结论

1. **基础层默认值确实不符合顶会**（深墨线框、衬线默认字体、仪表盘面板、旧调色板），且**不可编辑**——这是「上层再怎么优化都逼近不了」的一部分原因：新图/新作者只要漏写一个属性，就会落回旧风格；想改只能改引擎。
2. **但当前 10 张生成图的差距不是默认值造成的**：它们已经覆盖了默认值，实测差距在构图层的密度（−31%）、粉彩占比（+91%）、高饱和（−35%）、暗部（−42%）、色相家族（4 vs 6）、边密度（−47%）。
3. 因此本轮（Round 18）修基础层：**可编辑 style tokens + `topconf` profile + `data-prim` 可编辑标记**；构图层差距留到下一轮（Round 19：密度 / 色相家族 / 饱和度 / 边密度 / 字号）。

## 6. Round 18 修复内容

- **可编辑 style tokens**：`STYLE_TOKENS`（27 个 token：`rect.fill/stroke/sw/rx`、`circle.*`、`dot.*`、`ellipse.*`、`line.*`、`path.*`、`edge.*`、`arrow.size`、`text.font/size/color`、`math.color`、`panel.fill/stroke/sw/rx/title_style`、`zone.*`、`poly.*`，以及主题色 token `ink/muted/known/emerging/query/clsGreen/repBrown/genBlue/accent`）。
- **`style` 指令**（DSL 顶层）：`style rect.stroke=#cbd5e1 rect.sw=0.9 text.font=arial` 或 `style profile=topconf|legacy`。
- **`topconf` profile**：`rect` 浅灰细边 0.9 / rx 6；`circle` `#94a3b8` 1.0；`dot` `#2563eb` 白边 1.0；`line/path/edge` `#334155`；`text` 无衬线；`panel` 平涂无边框 rx 10 + 文字标题；`zone` `#cbd5e1` 1.0 rx 8；主题强调色换为 `#2563eb/#f59e0b/#7c3aed/#0f766e/#d97706/#1d4ed8`。
- **自动档位**：`canvas figure=method|data`（生成图）默认应用 `topconf`；复刻画布保持 legacy 默认（冻结回归基线逐字节稳定）；`style profile=legacy` 可显式退回。
- **API / CLI**：`compile(code, { tokens })`、`Semagram.registerTokens({...})`、`Semagram.tokens`、`Semagram.profiles`；`node bin/semagram.mjs in.sema -o out.svg --tokens tokens.json|topconf|legacy`。
- **可编辑 SVG**：`rect`/`circle`/`dot`/`ellipse`/`line`/`path`/`text`/`panel`/`zone`/`edge`/`poly`/`box3d` 输出 `data-prim="<type>"`（与既有 `math`/`icon`/`illustration`/`bars`/`curve`/`heatmap` 一致），配合 `id=` 的 `id="node_<id>" data-id="<id>"` 可在矢量编辑器/脚本里按类型选中与批量改样式。

## 7. 回归验证

- `npm test` 全绿（新增 `style` 指令 / profile / `data-prim` / `--tokens` 测试）。
- `regression_gate` 19/19（聚合 meanAbs 169.21→169.58，inkIoU 15.794→15.783，与 Round 17 一致）。
- `qa_gate`：复刻 Dev 11/11、复刻 Holdout 3/8（不变）、生成 Dev 7/7、生成 Holdout 3/3。
- `style-audit`：9/10 ok（`pipeline_rag` textScale 1.45 为已知 Holdout 差距）。
- 10 张生成图渲染前后 **0.00% 像素变化**（它们已显式覆盖默认值，profile 只影响新图/漏写属性的图）。

## 8. Round 20：内部图元（数据/张量类）的渲染特征审计

Round 18 只覆盖了 27 个核心图元默认值；Round 20 把探针推进到**内部图元**（`bars`/`grouped_bars`/`curve`/`heatmap`/`table`/`code`/`vec`/`slab`/`box3d`/`chip_row`/`dot_row`/`tokens`/`wave`/`badge`）——它们内部直接写死 `theme.ink`/`#111827`/`#1e293b`/`#1f2937` 与固定线宽，**不受 `style` 指令与 `topconf` 档影响**。

**探针（`canvas figure=method`，最小 DSL 编译后读 SVG 属性）**：

| 内部图元 | Round 19 渲染（硬编码） | 顶会原图典型 | 判定 |
| --- | --- | --- | --- |
| `bars` / `grouped_bars` 柱 | `stroke=#111827` 0.5–0.6（深墨描边） | 平涂无描边（C01 绿色柱无边框） | 深墨描边 |
| `bars` / `grouped_bars` 坐标轴 | `#111827` 1.2 | 细灰 `#94a3b8` 1.0（C01 / HD27） | 黑轴偏重 |
| `curve` 坐标轴 | `#111827` 1.2 | 细灰 `#94a3b8` 1.0（HD27） | 黑轴偏重 |
| `slab`（2.5D 张量条） | `#111827` 0.75–0.8 | 细灰 `#94a3b8` 0.8（HD10 立方体灰边） | 深墨描边 |
| `vec`（向量条） | `#111827` 0.95 | 细灰 `#94a3b8` 0.8 | 深墨描边 |
| `box3d`（3D 立方体） | `#1f2937` 1.3 | 细灰 `#94a3b8` 0.9（HD10） | 深墨描边 |
| `chip_row` / `dot_row` / `tokens` | `#1e293b` / `ink` 1.2 | 细浅灰 `#cbd5e1` 0.8 或白边 | 深墨描边 |
| `table` / `code` | `#cbd5e1` 1.0 / `#e2e8f0` 表头 | `#e2e8f0` 网格 / `#f1f5f9` 表头 | 偏重 |

**量化**（7 张生成 Dev 图编译后 SVG 中，内部图元上的深墨描边数）：`paper_diffupac` slab 13、`training_pipeline_3d` slab 44 + vec 8 + box3d 3、`architecture_transformer` slab 13 + vec 24 + bars 6、`ablation_bars` bars 16 + curve 7、`radial_taxonomy` bars 7 —— 共 **~150 处**作者无法通过 `style` 覆盖的深墨描边。

**结论**：这是「上层再怎么优化也逼近不了顶会」的第二层原因——即使作者把 `rect.stroke`/`line.stroke` 全改成浅灰，图表/张量类内部图元仍会画出深墨线框（盲评称 "looks like default matplotlib"、"wireframe-heavy"）。

## 9. Round 20 修复内容

- **新增 38 个内部图元 token**（`STYLE_TOKENS` 27 → 65）：`bars.stroke/sw/axis/axis_sw/rx`、`grouped_bars.stroke/sw/axis/axis_sw/grid/rx`、`curve.axis/axis_sw/marker_stroke/marker_sw`、`vec.stroke/sw`、`slab.stroke/sw`、`box3d.stroke/sw`、`chip_row.stroke/sw/rx`、`dot_row.stroke/sw`、`tokens.stroke/sw`、`table.fill/stroke/sw/header_fill/zebra/rx`、`code.fill/stroke/sw/title_fill/rx`、`wave.fill/stroke/sw`、`heatmap.cell_rx/gap`、`badge.fill`。
- **`topconf` 档内部图元默认值**：`bars`/`grouped_bars` 柱 `stroke=none`（平涂）、坐标轴 `#94a3b8` 1.0；`curve` 轴 `#94a3b8` 1.0；`slab`/`vec` `#94a3b8` 0.8；`box3d` `#94a3b8` 0.9；`chip_row`/`tokens` `#cbd5e1` 0.8；`dot_row` 白边 1.0；`table` 网格 `#e2e8f0` + 表头 `#f1f5f9`；`code` 描边 `#e2e8f0` + 标题条 `#f1f5f9`；`wave` `#cbd5e1` 1.0；`badge` `#f1f5f9`。legacy 保持原深墨值（复刻回归 0 变化）。
- **`style-audit` `inkOutline` 口径修正**：原规则只把 `lum<0.38 && chroma<0.18` 的深墨描边算作「墨线」，浅灰中性描边（`#94a3b8`/`#cbd5e1`/`#e2e8f0`）被误判为「彩色描边」→ 改为 `lum<0.92 && chroma<0.18`（中性描边，深墨或浅灰都算），告警只在**饱和色描边占多数**时触发。复刻 19 张候选中 12 张 `inkOutline` 上升（C01 28→47%、F01 41→73%、P01 27→60%、C03 20→63%、F03 44→93%），无一变差。
- **盲评（5 张受影响生成 Dev 图，随机盲序）**：`ablation_bars` 17.0→**18.5**、`architecture_transformer` 17.0→**18.5**、`training_pipeline_3d` 17.0→**18.5**、`radial_taxonomy` 17.5→**18.5**、`paper_diffupac` 17.5→**18.5**（合计 86.0→92.5，+6.5）；评语："flat bars without dark outlines, lighter curves, light axes; clean modern data-figure look"、"light gray 3D slab outlines ... crisp and restrained"、"dark ink edges make the slabs look like heavy wireframes"。
- **回归**：`npm test` 绿（新增 §50 内部图元 token 测试）；`regression_gate` 19/19（meanAbs 169.21→169.58 / inkIoU 15.794→15.783 不变）；`qa_gate` 生成 Dev 7/7、生成 Holdout 3/3、复刻 Dev 11/11、复刻 Holdout 3/8 均不变；`style-audit` 生成 Dev 7/7 ok、生成 Holdout 2/3 ok（`pipeline_rag` textScale 1.45 已知差距）；`verify --design --strict --geometry` 生成 Dev 7/7 PASS。
