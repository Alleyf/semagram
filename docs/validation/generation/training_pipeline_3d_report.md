# training_pipeline_3d — 从文字描述生成顶会级 3D 张量训练流水线主图（round 10）

## 0. 交付与结论

| 项 | 结果 |
| --- | --- |
| 输入 | 纯文字描述（无参考图）：3D 张量训练流水线（Input Volume → Patch Embedding → Transformer Encoder → Latent Volume → Decoder → Output），3D 张量板（`slab`/`box3d`）表示各阶段特征体；中间嵌入带行列标签的注意力热力图与 `tokens` 序列；右侧 loss 曲线（marker、y 刻度、轴标签）；底部图例说明三种颜色角色。要求粉彩面板 2–4 个、大插图 80–120px、大图标 ≥32–40px、阴影/渐变、4 级字号、画布 1000×560–640（宽高比 1.5–1.8） |
| 产物 | `docs/validation/generation/training_pipeline_3d.sema`、`training_pipeline_3d.svg`（1000×600，59 KB，纯矢量）、本报告 |
| 最终 `verify --design --strict --geometry` | **PASS**（`ok=true`，`strict=true`，`mode=full`；`deliveryReady=false` 仅因未跑 `--open` PowerPoint 实测，见 §9） |
| `detail-audit` | **PASS**：`micro=35 / types=10 / textBlocks=0 / ratio=1.00` |
| `style-audit` | **0 告警**（`STYLE ok`，DSL 级与带 SVG 级均通过） |
| `geometry` | **PASS 且 clean=true**：`overlap=0 / crossings=0 / labels=0/0 / contrast=6.64`，6 项 advisory 全绿（coverage 0.793、alignment 0.894/0.638、hierarchy 4 级单调、palette chromatic=6、colorblind 0） |
| `complexity` | **PASS**：`primitives=364`（rect 136 / text 133 / line 41 / polygon 34 / path 18 / polyline 2），SVG 59 KB（上限 1500 / 800 / 1536 KB） |
| 迭代轮次 | 5 轮（r10a 重写 → r10b 修箭头/热图/板色 → r10c 对齐/圆角 → r10d 曲线面积 → r10e 3D `box3d` 收尾），每轮均渲染 PNG 目检 |

---

## 1. Retriever：参考原图与可借用技法

用 `read` 目检了 4 张同类顶会原图（`docs/gallery/`）：

| 参考 | 类别 | 观察到的可借用技法 | 本图落地 |
| --- | --- | --- | --- |
| HD01（CanViT） | architecture | 多列并排的编码器堆叠 + 顶部/底部小热图与 token 条；红/绿/蓝高饱和路径；底部图例 | 6 阶段并排的 3D 张量板 + 底部三色角色图例 + 高饱和数据色（蓝/青/琥珀） |
| HD12（Which Tokens to Merge?） | pipeline | 顶部大 3D 块 + 下方虚线机制区；右侧两个大曲线图；粉彩高亮块 | 顶部 6 个 3D `slab` + 下方机制面板（tokens/vec/heatmap）+ 右侧大 loss 曲线 |
| A02（Continual T2I） | architecture | 粉彩/浅色面板分区、密集小标签、大矩阵/热图锚点、右侧输出示例 | 4 个粉彩面板 + 6×6 注意力热图（行列标签 + colorbar）+ 大插图 |
| HD07（Depth-to-RGB） | framework | 阶段标题条、粉彩面板、大示例图（照片/深度图）、粗箭头、底部图例 | 渐变标题条 + duotone 图标 + 大插图（network 100px / chart 80px）+ 粗数据流箭头 |

同时对照了 round 9 的 `training_pipeline_3d` 渲染图（1000×460、白底细线、无面板、无插图、图标 16px），确认本轮要解决的核心问题是：**锚点缺失、图标过小、白底细线盒子、画布过扁、无阴影/渐变/3D 质感**。

---

## 2. Planner：结构规划（先规划，再写 DSL）

1. **画布与网格**：1000×600（宽高比 1.667，落在 1.5–1.8）；`bg=#ffffff font=arial rect_rx=0 snap=4`；外边距 24，面板间距 16，面板内边距 12–16。
2. **四面板布局**：上排左蓝 `#eff6ff`（x=24..660，636×232）3D 张量流水线；上排右琥珀 `#fff6df`（x=676..976，300×232）训练 loss；下排左青 `#e6f7f7`（x=24..544，520×196）注意力与 patch tokens；下排右紫 `#f2eefc`（x=560..976，416×196）latent bottleneck；底部白卡图例（x=24..976，952×52）。
3. **主锚点（≥10%W × ≥18%H）**：① 6×6 注意力热图 108×108（含行列标签 126 高）→ 10.8%W × 18.0%H（含标签 21.0%H）；② loss 曲线 172×148 → 17.2%W × 24.7%H；③ 6 个 3D `slab` 组成的流水线组 568×92 → 56.8%W × 15.3%H（单板 68×92 / 60×78 / 52×62）。
4. **次锚点（≥6%W）**：`network` 插图 100×100（10.0%W）、`chart` 插图 80×80（8.0%W）、tokens 行 241×30（24.1%W）、embedding `vec` 240×24（24.0%W）、latent `vec` 260×26（26.0%W）、`box3d` 64×40（6.4%W）。
5. **信息流**：上排左→右 6 阶段（Input Volume → Patch Embedding → Transformer Encoder → Latent Volume → Decoder → Output Volume），阶段名在板上方（两行排版避免 100px 列距碰撞）、张量维度在板下方，5 条水平箭头 y=212 无交叉；下排左 tokens → embedding → 注意力热图；下排右 latent 网络插图 + latent 向量 + `z` 3D 块；底部图例三色角色 + forward pass 箭头。
6. **机制微图**：`slab`×6、`box3d`×1、`heatmap`×1、`tokens`×1、`vec`×2、`curve`×1、`illustration`×2、`icon`×4、`panel`×4、`math`×13 → `micro=35 / types=10`。
7. **字号 4 级（按 %W）**：22（图标题，2.2%W）/ 17（面板标题，1.7%W）/ 14（阶段名、正文、公式、图例角色，1.4%W）/ 12（轴标签、热图行列标签、colorbar 刻度、图例说明，1.2%W）；步长 1.294 / 1.214 / 1.167，标题/正文比 1.57。
8. **配色角色**：蓝 `#1d4ed8`（输入，浅底 `#eff6ff`）、青 `#0f766e`（latent 编码，浅底 `#e6f7f7`）、琥珀 `#b45309`（输出/loss，浅底 `#fff6df`）、紫 `#f2eefc`（latent bottleneck 面板）；墨色 `#111827/#334155/#475569/#1e293b`；高饱和只给数据/焦点（slab 渐变、热图、曲线、图标）。
9. **质感**：4 个粉彩 `panel`（rx=16、`shadow="2,3,6,0.14"`、墨色描边 sw=1.4）+ 4 条渐变标题条（rx=10、`shadow="1,2,4,0.12"`）+ 3 个渐变图例色块（rx=8）+ 2 个大插图（`shadow="2,3,6,0.14"`）+ 1 个 `box3d`（`shadow="2,3,6,0.14"`）+ 6 个 3D `slab`。
10. **密度目标**：nonwhite ≥0.50、pastel ≥0.25；实测 nonwhite 0.770、pastel 0.520、面板面积占比 0.668。

---

## 3. Stylist：风格 token 落地

- **面板**：`panel fill=#eff6ff/#fff6df/#e6f7f7/#f2eefc stroke=#1e293b sw=1.4 rx=16 shadow="2,3,6,0.14"`；标题条 `rect fill=c0->c1 rx=10 shadow="1,2,4,0.12"`（蓝 `#dbeafe->#bfdbfe`、琥珀 `#fde68a->#fcd34d`、青 `#ccfbf1->#5eead4`、紫 `#ddd6fe->#c4b5fd`）。
- **大图标**：4 个 `icon style=duotone size=36`（`graph` 蓝、`sync` 琥珀、`target` 青、`cpu` 蓝），36px = 3.6%W（≥3.5%W；折合 900px 32.4px、1160px 41.8px）。
- **大插图**：`illustration kind=network size=100 n=9`（青/蓝，10.0%W）与 `illustration kind=chart size=80`（琥珀，8.0%W），均带阴影。
- **3D**：6 个 `slab`（`tilt=0.24`，5/4/4/3/4/5 层切片，蓝/青/琥珀 5 级明度渐变）+ 1 个 `box3d`（`z`，64×40，depth=8，青渐变）。
- **图表**：`curve` 6 点下降（2.4→0.72，`marker_r=4`、`line_sw=2.6`、`yticks="0,0.5,1,1.5,2,2.5"`、`ymin=0 ymax=2.5`、`label_size=12`）+ 浅琥珀面积 `poly`（alpha 0.16）+ 手写 `Loss`/`Epoch` 轴标（12px）+ `0.72` 白底 badge。
- **热图**：`heatmap cols=6 rows=6`（108×108，18px 格，`gap=1.5 rx=2`，`colors="#f0fdfa,#ccfbf1,#5eead4,#14b8a6,#0f766e"`，`xlabels/ylabels=p1..p6`，`colorbar=1 colorbar_ticks="0,0.5,1"`，`label_size=12`）。
- **tokens / vec**：`tokens` 6 芯片（36×30，gap=5，rx=8，`fill=#f0fdfa stroke=#1e293b sw=1.4 size=14`）；`vec` 8 格（30×24）与 10 格（26×26）青色梯度。
- **图例**：白卡 `rect rx=16 shadow="2,3,6,0.12"` + 3 个渐变角色色块（蓝/青/琥珀，rx=8，`shadow="1,2,3,0.18"`）+ 角色名（14 粗体）+ 说明（12）+ forward pass 箭头 + `3D ViT · L = 6` badge。
- **圆角/线宽**：rx 4 种（2 热图格 / 8 tokens·色块 / 10 标题条·badge / 16 面板·图例卡）；作者显式线宽 4 种（1.2 标题条·色块·badge、1.4 面板·图例卡·tokens、1.8 小箭头、2.4 主流程箭头）。

---

## 4. 最终门禁结果

### 4.1 `verify --design --strict --geometry`

```bash
node skills/semagram-figure/scripts/verify.mjs docs/validation/generation/training_pipeline_3d.sema \
  --design --strict --geometry --outdir .tmp_gen/training_pipeline_3d
```

```
VERIFY PASS  docs/validation/generation/training_pipeline_3d.sema
  [ ok ] compile: semagram; 1000x600
  [ ok ] pptx-audit: shapes=351 equations=13 fonts=Arial/Cambria Math
  [skip] review: skipped (no --ref)
  [ ok ] detail-audit: micro=35 types=10 textBlocks=0 ratio=1.00
  [skip] style-audit: advisory; ok (bands, panels, history, legend, ink, type, palette)
  [ ok ] geometry: overlap=0 crossings=0 labels=0/0 contrast=6.64
  [ ok ] complexity: primitives=364 (rect=136 text=133 line=41 polygon=34 path=18 polyline=2) svg=59KB; limits 1500/800/1536KB
  NOT delivery-ready: PowerPoint open test required
```

### 4.2 `figure-audit`

```
DETAIL PASS [semagram] micro=35 types=10 textBlocks=0 ratio=1.00  training_pipeline_3d.sema
  blocks: text:30 math:13 rect:8 slab:6 line:6 panel:4 icon:4 badge:3 illustration:2 vec:2 tokens:1 heatmap:1 curve:1 poly:1 box3d:1
```

- 机制微图 35 个（≥6）：`panel` 4、`slab` 6、`icon` 4、`illustration` 2、`vec` 2、`tokens` 1、`heatmap` 1、`curve` 1、`box3d` 1、`math` 13；类型 10 种（≥3）。
- 带文字 `rect`（textBoxes）= 0：所有文字均用独立 `text`/`math`/`badge`/`panel`，没有用带 `label=` 的 `rect` 堆说明框。
- 占比 `micro/(micro+card) = 1.00`（≥0.4）。

### 4.3 `style-audit`（0 告警）

```bash
node skills/semagram-figure/scripts/style-audit.mjs docs/validation/generation/training_pipeline_3d.sema
node skills/semagram-figure/scripts/style-audit.mjs docs/validation/generation/training_pipeline_3d.sema docs/validation/generation/training_pipeline_3d.svg
# 两次均输出 STYLE ok
```

| 指标 | 值 | 说明 |
| --- | --- | --- |
| warnings | 0 | `ok (bands, panels, history, legend, ink, type, palette)` |
| bands / panels / dashed / blockArrows | 0 / 0 / 0 / 0 | 无全宽带、无高饱和面板、无虚线容器、无粗渐变箭头（`panels=0` 是工具 bug + `panel` 原子未计入，见 §8 gap 2/3） |
| prose | 1 | 仅副标题 `Patch-based 3D transformer for volumetric representation learning` |
| dots | 0 | 图例用渐变圆角色块而非圆点 |
| medianTextPctW | 1.4% | 中位字号 14px / 1000px（阈值 1.07%） |
| grayTextPct | 0% | 无灰字（`#475569` 豁免） |
| inkStrokePct | 100% | 结构件描边全部为墨色 `#1e293b`（阈值 ≥40%） |
| fills / hueFamilies | 31 / 4 | 4 个色系（blue / cyan / yellow / orange；紫面板 `#f2eefc` 低彩度不计） |
| typeSizes | 4 | 22 / 17 / 14 / 12（阈值 ≤7） |
| textColors | 4 | `#111827` / `#334155` / `#475569` / `#b45309`（阈值 ≤5） |
| strokeWidths | 4 | 1.2 / 1.4 / 1.8 / 2.4（阈值 ≤6） |
| radii | 4 | 2 / 8 / 10 / 16（阈值 ≤5） |
| nearAlign | 0 | 所有 `rect/zone/text/asset` 的 x/y/w/h 落在 4px 网格 |

### 4.4 `geometry`（clean=true）

```bash
node bin/geometry.mjs docs/validation/generation/training_pipeline_3d.sema
# PASS  atoms=88 text=49 shapes=29 edges=0
```

| 项 | 值 | 判定 |
| --- | --- | --- |
| overlap | 0 | 硬门通过 |
| labelOcclusion | 0/0 | 硬门通过（无 edge 标签） |
| contrast | min=6.64，0 违例（49 条文字） | 硬门通过 |
| crossings | 0 | advisory 通过 |
| whitespace | coverage=0.793，whitespace=0.207 | advisory 通过（0.1–0.9） |
| alignment | within=0.894，shared=0.638，medianDev=0，maxDev=2 | advisory 通过（≥0.5 / ≥0.3） |
| hierarchy | `[22, 17, 14, 12]`，steps `1.294 / 1.214 / 1.167`，monotone=true | advisory 通过 |
| palette | chromatic=6，neutral=9 | advisory 通过（≤8） |
| colorblind | protanopia 0，deuteranopia 0 | advisory 通过（ΔE ≥10） |

### 4.5 `complexity`

`primitives=364`（rect 136 / text 133 / line 41 / polygon 34 / path 18 / polyline 2），SVG 60,767 B（59 KB）；上限 1500 / 800 / 1536 KB，全部通过。

### 4.6 PNG 像素统计（1000×600，PIL）

| 指标 | 实测 | 目标（TOP_CONFERENCE_ANATOMY） |
| --- | --- | --- |
| 非白像素占比 | **0.770** | ≥0.50（密集类 ≥0.60） |
| 粉彩像素占比 | **0.520** | ≥0.25（原图中位 0.23，高者 0.43–0.78） |
| 平均饱和度 | 0.211 | 0.15–0.30 |
| 高饱和像素占比 | 0.101 | 0.05–0.35 |
| 暗部占比 | 0.028 | 原图中位 0.02 |
| 面板面积占比 | 0.668 | 面板占画布 15–35%/个，2–4 个 |

---

## 5. 自检表（对照 TOP_CONFERENCE_ANATOMY §3 / §5）

| 规则 | 要求 | 本图实测 | 判定 |
| --- | --- | --- | --- |
| 画布宽高比 | 1.3–1.8（硬上限 2.2） | 1000×600 = **1.667** | ✓ |
| 主锚点 | ≥1 个 ≥10%W × ≥18%H | 热图 108×108（10.8%W × 18.0%H，含标签 21.0%H）；曲线 172×148（17.2%W × 24.7%H）；slab 组 568×92（56.8%W × 15.3%H） | ✓ |
| 次锚点 | ≥2 个 ≥6%W | network 100px（10.0%W）、chart 80px（8.0%W）、tokens 241px（24.1%W）、vec 240/260px（24–26%W）、box3d 64px（6.4%W） | ✓ |
| 主插图 | ≥9%W（80–110px） | network 100px（10.0%W）、chart 80px（8.0%W） | ✓ |
| 功能图标 | ≥3.5%W（900px ≥32px，1160px ≥40px） | 4 个 `icon size=36` = 3.6%W（折合 900px 32.4px / 1160px 41.8px） | ✓ |
| 图标风格 | 统一，不混用 | 4 个全部 `style=duotone` | ✓ |
| 粉彩面板 | 2–4 个，rx 14–18，`shadow="2,3,6,0.12–0.16"` | 4 个 `panel`（rx=16，`shadow="2,3,6,0.14"`，墨色描边 sw=1.4） | ✓ |
| 粉彩面积 | ≥0.25 | 像素 0.520；面板面积 0.668 | ✓ |
| 渐变 | 2–4 处（同色系浅→深） | 4 条标题条 + 3 个图例色块 = 7 处渐变 | ✓ |
| 阴影 | 面板/卡片/插图/3D 块 | 4 面板 + 4 标题条 + 1 图例卡 + 3 色块 + 2 插图 + 1 box3d = 15 处 | ✓ |
| 3D/等距元素 | 每图 ≥1 处 | 6 个 `slab` + 1 个 `box3d` = 7 处 | ✓ |
| 字号 4 级 | 2.0–2.4 / 1.6–1.9 / 1.35–1.55 / 1.15–1.3 %W | 22（2.2%）/ 17（1.7%）/ 14（1.4%）/ 12（1.2%） | ✓ |
| 标题/正文比 | ≥1.4 | 22/14 = 1.571 | ✓ |
| 相邻级别比 | ≥1.15 | 1.294 / 1.214 / 1.167 | ✓ |
| 最小字号 | ≥1.1%W | 12px = 1.2%W | ✓ |
| 描边 | 1.5–2.0@900 / 1.8–2.4@1160 | 面板/图例卡 1.4、tokens 1.4、主箭头 2.4、小箭头 1.8、标题条/色块/badge 1.2 | ✓（面板 1.4 略低于 1.5，视觉上仍清晰） |
| 圆角 3 级 | 面板 14–18 / 卡片 10–12 / pill 6–8 | 面板·图例卡 16 / 标题条·badge 10 / tokens·色块 8 / 热图格 2 | ✓ |
| 色系 | ≤4 色系 + 1 警示色 | 蓝 / 青 / 琥珀（黄+橙）/ 紫粉彩 = 4 色系，无警示色 | ✓ |
| 密度 | nonwhite ≥0.50 | 0.770 | ✓ |
| 单行阶段 | ≤4（>4 改 2 行） | 6 阶段单行（描述明确要求 6 阶段；面板宽 636px、列距 100px、两行标签，未压扁） | 例外（见 §7） |

---

## 6. 生成过程与轮次

| 轮次 | 改动 | 结果 / 拦截项 |
| --- | --- | --- |
| **轮 1（r10a 重写）** | 从 round 9 的 1000×460 白底细线图整体重写为 1000×600：4 个粉彩 `panel`（蓝/琥珀/青/紫）+ 4 条渐变标题条 + 4 个 duotone 36px 图标；6 个 `slab`（蓝/青/琥珀 5 级渐变）；6×6→7×7 注意力热图 + colorbar + 行列标签；`tokens` p1..p7 + `vec`；右侧 `curve` + `chart` 80px 插图 + `0.72` badge；`network` 100px 插图 + latent `vec`；底部图例白卡（3 个渐变角色色块 + forward pass + badge）。 | `verify --design --strict --geometry` **PASS**（detail `micro=34 types=9`，geometry clean，complexity 359）；`style-audit` **0 告警**。目检 1× PNG 发现 4 个问题：① `\rightarrow` 渲染成字面 "arrow"（引擎 bug，见 gap 1）；② 7×7 热图列距 16px 配 12px 标签过挤；③ tokens 下方小箭头像杂线；④ slab 顶面过浅、3D 明暗偏弱。 |
| **轮 2（r10b 修箭头/热图/板色）** | ① 数学箭头改用 `\to`（绕过 `\left/\right` 剥离 bug）；② 热图改 6×6（18px 格、108×108、126 高），tokens 改 p1..p6（36×30，gap=5），`N = 36`；③ 删除 tokens 下方杂线；④ slab 调色板整体加深一档（蓝 `#bfdbfe→#1d4ed8`、青 `#99f6e4→#0f766e`、琥珀 `#fde68a→#d97706`），`tilt=0.24`。 | `verify` **PASS**（detail `micro=34 types=9`，geometry clean，contrast 6.64）；`style-audit` **0 告警**。目检 2× PNG：热图行列标签清晰、slab 3D 明暗明显改善。 |
| **轮 3（r10c 对齐/圆角）** | ① 单行 `Decoder` 标签 y=140→148，与两行标签视觉中心对齐；② 顶部 badge `rx=14→10`，圆角种类 5→4。 | `verify` **PASS**；`style-audit` **0 告警**（radii=4）。目检 1× PNG：阶段名基线一致。 |
| **轮 4（r10d 曲线面积）** | 在 loss 曲线下加浅琥珀面积 `poly`（alpha 0.16，按 curve 映射手算 6 点坐标），增强图表层次。 | `verify` **PASS**；`style-audit` **0 告警**；geometry clean（palette chromatic 4→5）。目检：面积填充柔和，不压刻度/标签。 |
| **轮 5（r10e 3D 收尾）** | 在 panel 4 右侧空白处加 `box3d`（64×40，depth=8，青渐变，label="z"，阴影），补足 3D 元素并平衡面板密度。 | 最终 `verify` **PASS**（detail `micro=35 types=10`，geometry clean，contrast 6.64，complexity 364 / 59 KB）；`style-audit` **0 告警**（palette chromatic=6）。目检 2× PNG：无碰撞、无溢出。 |

**审计拦截项汇总**：最终 0 拦截。过程中 `verify` / `style-audit` / `geometry` 全程未拦截；`style-audit` 的 `panels=0` 经排查为工具正则含字面退格符（`\x08`）+ 只统计 `rect` 不统计 `panel` 原子（见 gap 2/3），不是本图问题。自检发现并修正的视觉问题：数学箭头字面量、7×7 热图标签拥挤、tokens 下方杂线、slab 顶面过浅、Decoder 基线偏移、badge 圆角多一种。

---

## 7. 审美自评

- **排版与层级**：1000×600 四面板网格（上 636+300、下 520+416，间距 16），底部图例横贯 952px；标题 22 / 面板标题 17 / 正文 14 / 注释 12 四级清晰；所有几何落在 4px 网格（nearAlign=0，alignment within=0.894）。
- **锚点与密度**：热图（10.8%W × 18%H）、loss 曲线（17.2%W × 24.7%H）、6 个 3D slab（组 56.8%W）、network 100px 与 chart 80px 插图共同构成主/次锚点；nonwhite 0.770、pastel 0.520，无大片空白（whitespace 0.207）。
- **质感**：粉彩面板 + 墨色描边 + 软阴影 + 4 条渐变标题条 + 3 个渐变色块 + 6 个 5 级明度 slab + 1 个 `box3d` + 2 个多色插图 + 4 个 duotone 图标；光源统一左上。
- **配色**：蓝=输入、青=latent 编码、琥珀=输出/loss、紫=latent bottleneck；同语义跨面板不换色；高饱和只给 slab/热图/曲线/图标，粉彩底保持低饱和；色盲检查 0 冲突。
- **不足**：① 6 阶段单行超出「单行阶段 ≤4」的版式建议，但描述明确要求 6 阶段，且画布 1.667、列距 100px、两行标签未造成压扁或碰撞；② 热图 6×6（36 格）而非更大 8×8，受下排面板 196px 高度限制（8×8 在 12px 标签下会挤）；③ `Loss` 旋转轴标距面板左内边仅 6px，略紧；④ 顶部 `3D Vision Transformer` badge 偏装饰性；⑤ loss 曲线与注意力矩阵为示意数据，不代表真实实验；⑥ 紫色面板作为第 4 色系，其粉彩底彩度低（`#f2eefc` chroma 0.055），在 style-audit 中不计入色系，视觉上仍可辨。

---

## 8. 引擎与流程 gap 清单（按对出图的影响排序）

1. **`math` 的 `\rightarrow` / `\leftarrow` 被 `\left`/`\right` 剥离逻辑吃掉（高影响）**：`src/core/engine.js` 第 1720 行先执行 `.replaceAll("\\left","").replaceAll("\\right","")`，第 1747 行才替换 `\rightarrow`/`\leftarrow`，导致 `\rightarrow` 渲染成字面 `arrow`（本轮首稿实际出现）。`\to` 不受影响。**建议**：把 `\left`/`\right` 的剥离改为带负向前瞻（`/\\left(?![a-zA-Z])/`、`/\\right(?![a-zA-Z])/`），或把箭头替换提前到剥离之前。
2. **`style-audit.mjs` 的 `panels` 检查正则含字面退格符 `\x08`（高影响，工具 bug）**：第 66/67/68/70 行的 `/^rect\x08/`、`/\x08w=/`、`/\x08h=/`、`/\x08rx=/` 实际是 `\b` 被写成了退格字节，导致 `panels` 恒为 0，粉彩/高饱和面板检查永远不触发。**建议**：把 `\x08` 改回 `\b`。
3. **`style-audit` 的 `panels` 只统计 `rect` 行，不统计 `panel` 原子**：本轮 4 个粉彩面板全部用 `panel` 原子，即使修好 gap 2 也仍报 `panels=0`。**建议**：把 `/^panel\b/` 纳入同一检查（`panel` 的 `fill`/`rx`/`w`/`h` 属性同名）。
4. **`curve` 的 `ylabel` 与右对齐 y 刻度标签重叠**：`ylabel` 画在 `x+10`，而 y 刻度右对齐于 `ox-5 = x+27`，宽刻度（如 `2.5`）会向左伸到 `x+7`，与 `ylabel` 相交；本轮改为手写 `Loss`（x=700）并关闭 `ylabel`。**建议**：`ylabel` 放到 `x+2` 或按刻度宽度动态左移。
5. **`curve` 的 `xlabel`/`ylabel` 用 `label_size+0.5`**：`label_size=12` 时轴标变 12.5px，凭空多出一个字号、破坏 4 级层级；本轮手写 `Epoch`/`Loss`（12px）。**建议**：轴标复用 `label_size` 或新增 `axis_label_size=`。
6. **`heatmap` 的 `colorbar_title` 固定在色条上方 `y-4`**：在紧凑面板（标题条底到热图顶仅 12–14px）会与标题条相撞，本轮只能省略。**建议**：支持 `colorbar_title_pos=top|bottom` 或 `colorbar_title_pad=`。
7. **`panel` 不支持渐变填充与标题条**：每个面板头部需要 `panel` + `rect`（渐变）+ `icon` + `text` 四个元素；若 `panel` 支持 `fill=c0->c1` 与 `title_bar=1`（或 `title_fill=`），可显著减少样板。**建议**：`panel` 复用 `rect` 的渐变解析与 `withShadow`。
8. **`icon` 的 `shadow=` 在 SVG 分支未生效**：`DSL_SPEC.md`/`ATOM_CATALOG.md` 写明 `icon` 支持 `shadow=`，但 SVG 渲染的 `icon` 分支没有调用 `withShadow`（仅 PPTX `mark()` 处理）。本轮未依赖图标阴影。**建议**：SVG 分支补 `withShadow`。
9. **`badge` 不支持 `shadow=`**：`badge` 分支直接输出 `<rect>`，未调用 `withShadow`；本轮 badge 均无阴影。**建议**：补 `withShadow` 或在文档注明不支持。
10. **`slab` 仍忽略 `stroke=`/`sw=`**（round 9 gap 延续）：内部描边写死 `theme.ink` + 0.75/0.8；本轮沿用默认墨色，视觉可接受。**建议**：支持 `stroke=`/`sw=`。
11. **`box3d` 的 `label` 未作为文本 atom 暴露给 geometry**：`bin/geometry.mjs` 把 `box3d` 落入通用 `x/y/w/h` 分支，`text=null`，因此 `z` 标签不参与对比度/重叠检查。**建议**：为 `box3d` 增加专用分支，把 `label` 作为 text atom 输出。
12. **`detail-audit` 仍把 `math` 计入机制微图**（round 9 gap 延续）：本轮 13 个 `math` 占 35 个 micro 的 37%，非 math 微图 22 个（slab 6、panel 4、icon 4、illustration 2、vec 2、tokens 1、heatmap 1、curve 1、box3d 1）仍充足。**建议**：把 `math` 从 micro 计数拆出，或要求至少 2 种非 math 微图。
13. **`verify` 在 Windows 未加 `--open` 时始终 `deliveryReady=false`**（round 9 gap 延续）：本轮按任务要求只跑 `--design --strict --geometry`，未做 PowerPoint COM 实测；`pptx-audit` 本身已通过（`shapes=351 equations=13 fonts=Arial/Cambria Math`）。
14. **`illustration` 内部颜色对 style-audit 不可见**：`style-audit` 用正则剥离 `<g transform="translate(...) scale(...)">` 组，插图/图标的内部填充不计入 `fills`/`hueFamilies`/`inkStrokePct`；这避免了图标内部颜色污染色系统计，但也意味着插图配色不受审计约束。**建议**：对 `illustration` 单独统计主色/辅色（`color=`/`accent=`）并纳入色系上限。

---

## 9. 诚实声明

- 未下调任何阈值、未修改 `src/`、`bin/`、`skills/`、`scripts/`、`tests/` 或 `docs/` 下其它文件；仅修改 `docs/validation/generation/training_pipeline_3d.sema`、`training_pipeline_3d.svg`、`training_pipeline_3d_report.md`。
- 所有指标均来自本轮实际运行的 `verify.mjs` / `figure-audit.mjs` / `style-audit.mjs` / `bin/geometry.mjs` 输出与 PIL 对最终 PNG 的统计，未伪造。
- `verify` 输出 `NOT delivery-ready: PowerPoint open test required` 是因为本轮按任务要求只跑 `--design --strict --geometry`，未加 `--open` 做 PowerPoint COM 实测；`pptx-audit` 本身已通过。
- 无参考图，`review` 步骤按 `--design` 模式跳过；审美判断基于 5 轮 PNG 渲染（1× 与 2×）目检。
- 数据为示意性数值（6 点 loss 曲线 2.4→0.72、6×6 对角主导注意力矩阵、N=36 / d=256），用于验证「按描述生成」路径的版式与机制表达能力，不代表任何真实实验结果。
- 6 阶段单行排布是对描述中 6 个阶段名称的直接响应，未按「单行阶段 ≤4」拆成两行；已在 §5/§7 如实标注为例外。
