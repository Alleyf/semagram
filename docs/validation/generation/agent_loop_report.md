# agent_loop — 顶会主图质感升级（round 10）

## 1. 任务与交付

- 描述：带反馈回路的智能体循环（Planner → Tool Use → Memory → Critic → 回到 Planner），中间 token 流（`tokens`）与小注意力热力图，右侧性能随轮次上升的曲线（带 marker 与轴标签），底部图例说明三种颜色角色（规划 / 工具 / 反馈）。
- 升级目标：粉彩面板（2–4 个）+ 大插图（robot/brain/document/magnifier/gear 等 80–120px）+ 大图标（≥32–40px）+ 阴影/渐变 + 4 级字号；画布 1000×560–640（宽高比 1.5–1.8）。
- 交付：
  - `docs/validation/generation/agent_loop.sema`（原生 DSL，重写）
  - `docs/validation/generation/agent_loop.svg`（1000×600，Arial + Times New Roman 数学，纯矢量，0 `<image>`，38 KB）
  - `docs/validation/generation/agent_loop_report.md`（本文件）
- 分支：`gen/agent_loop-r10`（基于 `feat/round-10`，含 round 10 引擎：`illustration`、`icon style=duotone|filled`、`panel`、`shadow`、渐变、多序列 `curve`、`heatmap` 色条/轴标签等）。

## 2. 最终门禁结果

命令：

```bash
node skills/semagram-figure/scripts/verify.mjs docs/validation/generation/agent_loop.sema \
  --design --strict --geometry --outdir .tmp_gen/agent_loop
```

结果：**VERIFY PASS**（`report.ok = true`，`mode = full`）

| 步骤 | 结果 | 明细 |
| --- | --- | --- |
| compile | ok | `semagram; 1000x600`，lint 0 告警 |
| pptx-audit | ok | `shapes=266 equations=2 fonts=Arial/Cambria Math` |
| review | skip | 无 `--ref`（design 模式） |
| detail-audit | ok | `micro=16 types=7 textBlocks=0 ratio=1.00` |
| style-audit | **ok（0 告警）** | `ok (bands, panels, history, legend, ink, type, palette)` |
| geometry | **ok（clean=true）** | `overlap=0 crossings=0 labels=0/0 contrast=4.61`；全部 advisory 通过 |
| complexity | ok | `primitives=235 (rect=93 text=71 path=38 line=27 polygon=2 ellipse=2 polyline=2) svg=37KB`；limits 1500/800/1536KB |

说明：`verify` 末尾仍提示 `NOT delivery-ready: PowerPoint open test required`（任务命令未带 `--open`），与 round 8/9 相同；本次以 `--design --strict --geometry` 全通过为准。

### 2.1 style-audit（独立运行）

```bash
node skills/semagram-figure/scripts/style-audit.mjs docs/validation/generation/agent_loop.sema
# STYLE ok
```

| 指标 | 值 | 阈值/说明 |
| --- | --- | --- |
| warnings | 0 | — |
| bands | 0 | ≤3 |
| panels | 0（审计失效，实际 3） | 见 gap #1：`panels` 检查正则里的 `\b` 被写成字面退格 0x08，永远匹配不到 `rect`；按预期逻辑手工复算为 3 个粉彩面板、0 个高饱和面板 |
| saturatedPanels | 0 | 0 |
| dots | 0 | <6（图例用 `icon`，不用圆点） |
| prose | 0 | ≤2（全部名词短语） |
| blockArrows | 0 | ≤4 |
| dashed | 0 | ≤6 |
| medianTextPctW | 1.2% | 阈值 1.07%（1000px 线性档） |
| grayTextPct | 0% | ≤18% |
| inkStrokePct | 95% | ≥40% |
| fills | 23 | ≤60 |
| hueFamilies | 3 | ≤4（蓝 / 青 / 橙黄） |
| typeSizes | 4 | ≤7（22 / 17 / 14 / 12） |
| textColors | 4 | ≤5（`#111827` / `#475569` / `#b45309` / `#0f766e`） |
| strokeWidths | 4 | ≤6（作者 3 种：1.2 / 1.5 / 2.4；另含 heatmap 色条刻度 0.8） |
| radii | 3 | ≤5（16 / 12 / 6） |
| nearAlign | 0 | ≤12（全部源码坐标落在 4px 网格） |

### 2.2 geometry（L1 硬门 + advisory）

- 硬门：`overlap=0`、`crossings=0`、`labels=0/0`、`contrast` 检查 37 条文字，最小对比度 **4.61**（≥4.5），0 违例。
- 留白：`coverage=0.789`，`whitespace=0.211`（advisory 通过）。
- 对齐：`withinTolerance=0.918`、`medianDeviation=0`、`maxDeviation=2`、`sharedLines=37`、`sharedEdgeFraction=0.603`（advisory 通过）。
- 层级：字号 `[22, 17, 14, 12]`，步长 `[1.294, 1.214, 1.167]`，`monotone=true`（advisory 通过）。
- 配色：`chromatic=8`（上限 8）、`neutral=6`（advisory 通过；`#475569` 文本色也被计入 chromatic，见 gap #2）。
- 色盲：protanopia 0 对、deuteranopia 0 对（advisory 通过）。

### 2.3 figure-audit（独立运行）

```text
DETAIL PASS [semagram] micro=16 types=7 textBlocks=0 ratio=1.00  agent_loop.sema
  blocks: text:29 rect:10 icon:5 illustration:5 line:6 path:1 math:2 tokens:1 vec:1 heatmap:1 curve:1
```

- 微图 16 个（≥6）：`icon`×5、`illustration`×5、`line`×6、`path`×1、`math`×2、`tokens`×1、`vec`×1、`heatmap`×1、`curve`×1；类型 7 种（≥3）。
- 带文字 `rect`（textBoxes）= 0：所有文字均为独立 `text`/`math`，没有用 `label=` 的 `rect` 堆说明框。
- 占比 `micro/(micro+card) = 1.00`（≥0.4）。

## 3. Retriever：参考图与借鉴点

用 `read` 目检了 4 张同类顶会原图（`docs/gallery/`）：

- **F01**（Agent Planning with World Knowledge Model，NeurIPS 2024，framework）：双粉彩面板（黄/蓝）+ 顶部大机器人插图 + 面板内搜索树/状态知识 + 底部图例；借鉴「粉彩面板 + 大插图 + 角色图例」的整体骨架。
- **F03**（MMed-RAG，ICLR 2025，framework）：蓝/绿/右列多面板 + 圆角白卡 + 大图标/小插图 + 彩色箭头；借鉴「面板内白卡 + 图标 + 标签」的密度。
- **HD08**（临床推理，framework）：蓝/黄/绿/粉四列粉彩面板 + 顶部标题条 + 每列 2–4 行图标+卡片；借鉴「面板标题 + 同色系强调」的层级。
- **T03**（CRAB，ACL 2025，taxonomy）：粉彩大面板 + 机器人/环境插图 + 编号圆 + 图例；借鉴「大插图作为视觉锚点、图标与标签成组」的质感。

## 4. Planner：结构规划（12 行）

1. 画布 1000×600（宽高比 1.667，落在 1.5–1.8），白底 Arial，`snap=4`，`rect_rx=0`。
2. 3 个粉彩面板：左 `(a) Agent loop` 608×448（`#eff6ff` 蓝）、右 `(b) Performance by round` 328×448（`#e9f8ee` 绿）、底部图例 952×48（`#fff6df` 黄）；全部 `rx=16`、墨色描边 `sw=1.5`、`shadow="2,3,6,0.14"`。
3. 主锚点 1：机器人插图 112px（11.2%W × 18.7%H），放在循环下方白卡左侧，作为「Agent」主视觉。
4. 主锚点 2：右侧性能曲线绘图区 246×288（24.6%W × 48.0%H），双序列（With feedback / No feedback）+ marker + y 刻度 + 轴标签。
5. 主锚点 3：注意力热力图 108×108（10.8%W × 18.0%H），6×6 对角+汇聚列模式，带行列标签与色条。
6. 次锚点：4 张角色卡各 80px 插图（8.0%W × 13.3%H：brain / gear / database / magnifier）；token 行 224×32（22.4%W）；权重 `vec` 120×20（12.0%W）。
7. 循环：4 张白卡（120×144，`rx=12`，`shadow="2,3,6,0.14"`）横排，24px 间隔，墨色箭头 `sw=2.4 arrow_size=7`；Critic 底部经圆角折线回到 Planner 底部（琥珀 `#b45309`，`feedback` 标签）。
8. 中间白卡（568×184，`rx=12`）：左机器人 + 中 token 流/公式/权重条 + 右注意力热力图，三列对齐。
9. 右侧面板：顶部图标+标题+渐变强调条，其下双序列图例行，再下曲线（`curve` 多序列、`marker_r=5`、`line_sw=2.4`、`yticks="40,50,60,70,80"`），轴标签 `Success rate (%)` / `Round` 用独立 `text`（避免 `curve` 内置轴标 +0.5px 字号）。
10. 底部图例：3 个 36px `icon style=duotone`（target / tools / scale）+ 角色名（14 粗体）+ 说明（12），对应规划蓝 / 工具青 / 反馈琥珀。
11. 字号 4 级：22（图标题）/ 17（面板标题）/ 14（卡片标题、标签、公式、图例角色）/ 12（副标题、轴标、刻度、token、热图标签、图例说明）；标题/正文比 1.57，相邻比 1.294 / 1.214 / 1.167。
12. 配色：3 个粉彩底（非高饱和）+ 3 个角色强调色（蓝 `#1d4ed8`=规划、青 `#0f766e`=工具/记忆/性能、琥珀 `#b45309`=反馈）+ 墨色 `#1e293b`；插图按角色色重着色（brain 蓝紫、gear/database 青、magnifier 琥珀），机器人保留多色作为主视觉。

## 5. 生成轮次与每轮改动

共 **首稿 + 3 轮看图迭代**（4 次渲染，r1–r4）。首稿即通过 `verify --design --strict --geometry` 全部门禁与 `style-audit` 0 告警；后续轮次由目视 PNG/2× 裁图驱动。

### 轮 0（r1）：重写首稿

- 完全重写 `.sema`：从旧版 1000×420 白底细线盒升级为 1000×600 三粉彩面板 + 5 张大插图 + 5 个大图标 + 8 处阴影 + 2 处渐变 + 4 级字号。
- 首稿门禁：verify PASS、style-audit 0 告警、geometry clean=true、detail-audit `micro=16 types=7`。
- 目视 r1 发现：① 热图色条标题 `attn` 与顶部刻度 `1` 上下挤在一起；② 4 张卡片插图默认配色（脑粉紫、齿轮灰、数据库青、放大镜蓝）与图例三色角色映射不够一致；③ 反馈回路 90° 拐角是尖角；④ 热图与 `done` token 间距偏小（15px）。

### 轮 1（r2）：角色色 + 圆角回路 + 色条清理

- 插图按角色重着色：brain `color=#3b82f6 accent=#8b5cf6 fill=#dbeafe`、gear/database `color=#0f766e accent=#f59e0b fill=#ccfbf1`、magnifier `color=#b45309 accent=#f59e0b fill=#fef3c7`；机器人保留默认橙/蓝。
- 反馈回路改为圆角折线：`M 544 272 V 292 Q 544 300 536 300 H 120 Q 112 300 112 292 V 272`。
- 去掉 `colorbar_title="attn"`，消除与刻度 `1` 的碰撞。
- 复核：verify PASS、style-audit 0 告警、geometry clean。

### 轮 2（r3）：图例图标放大 + 中部垂直节奏

- 图例图标 32 → 36px（3.6%W，满足 STYLE_GUIDE §0 的 ≥3.5%W），文字相应右移 4px（180 / 472 / 772）。
- 中部白卡内容下移 4px 并放大热图到 112×112，使机器人标签、热图底边、权重条底边更接近同一基线。
- 目视 r3 发现：热图放大后 `done` token 与 `p1` 行标签间距缩到 15px，略挤。

### 轮 3（r4，最终稿）：热图回退 108px 并右移

- 热图改为 `x=456 y=368 w=108 h=108`，`Attention` 标签移到 `x=440`；`done` 与 `p1` 间距恢复到 19px，色条右缘距白卡右边 8px。
- 最终复核：verify PASS、style-audit 0 告警、geometry clean=true、detail-audit PASS；目视 r4 全图与 2× 裁图（反馈回路、热图、图例、顶部卡片）无碰撞、无溢出、箭头方向正确。

## 6. 自检表（对照 TOP_CONFERENCE_ANATOMY / STYLE_GUIDE §0）

| 规则 | 要求 | 本图实测 | 结论 |
| --- | --- | --- | --- |
| 主视觉锚点 | ≥1 个 ≥10%W × 18%H | 机器人 112px = 11.2%W × 18.7%H；曲线绘图区 246×288 = 24.6%W × 48.0%H；热图 108px = 10.8%W × 18.0%H | 通过（3 个） |
| 次锚点 | ≥2 个 ≥6%W | 4 张卡片插图 80px = 8.0%W × 13.3%H；token 行 224px = 22.4%W；权重条 120px = 12.0%W | 通过 |
| 主插图 | ≥9%W（80–120px） | 机器人 112px（11.2%W）；brain/gear/database/magnifier 80px（8.0%W） | 通过 |
| 功能图标 | ≥3.5%W（1000px ≥35px），≥32–40px | 标题图标 36px（3.6%W，filled）；图例图标 36px（3.6%W，duotone） | 通过 |
| 粉彩面板 | 2–4 个，粉彩底 + 圆角 + 阴影 + 标题条 | 3 个：左 `#eff6ff` 45.4%、右 `#e9f8ee` 24.5%、图例 `#fff6df` 7.6%；`rx=16`、`shadow="2,3,6,0.14"`、渐变强调条 | 通过 |
| 粉彩面积 | ≥0.25（原图中位 0.23，高者 0.43–0.78） | PIL 实测 pastel 0.467；面板总面积 77.5% 画布 | 通过 |
| 非白密度 | ≥0.50（密集类 ≥0.60） | PIL 实测 nonwhite 0.605 | 通过 |
| 字号 4 级 | 2.0–2.4 / 1.6–1.9 / 1.35–1.55 / 1.15–1.3 %W | 22 / 17 / 14 / 12 px = 2.2 / 1.7 / 1.4 / 1.2 %W；标题/正文 1.57；相邻比 1.294 / 1.214 / 1.167 | 通过 |
| 宽高比 | 1.3–1.8（任务 1.5–1.8） | 1000×600 = 1.667 | 通过 |
| 质感元素 | ≥2 类（阴影/渐变/3D/照片纹理） | 阴影 8 处（3 面板 + 4 卡片 + 1 白卡）+ 渐变 2 处（蓝/绿强调条） | 通过（2 类） |
| 配色 | ≤4 色系 + 1–2 强调色；色盲安全 | 3 个粉彩底 + 蓝/青/琥珀 3 个强调色 + 墨色；style-audit hueFamilies=3；geometry 色盲 0 冲突 | 通过 |
| 圆角/线宽 | 面板 14–18 / 卡片 10–12 / pill 6–8；线宽 3 级 | 16 / 12 / 6；作者线宽 1.2 / 1.5 / 2.4（另含热图色条刻度 0.8） | 通过 |
| 平均饱和度 | 0.15–0.30 | PIL 实测 0.142（略低于 0.15，接近原图中位 0.16） | 接近（如实记录） |
| 暗部占比 | 原图中位 0.02 | PIL 实测 0.014 | 接近 |
| 微图/文本框 | micro ≥6、types ≥3、textBlocks=0 | micro=16、types=7、textBlocks=0、ratio=1.00 | 通过 |

## 7. 审美自评

- **版式**：1000×600 三面板（左 608×448、右 328×448、底 952×48），外边距 24px，面板间距 20px（左右面板 16px 间隔、面板与图例 20px），面板内边距 16–28px；左面板「标题 → 4 角色卡 → 反馈回路 → 白卡（机器人 / token 流 / 注意力）」四段垂直节奏清晰；右面板「标题 → 图例 → 曲线 → 轴标」；底部图例一行三组。全部源码坐标落在 4px 网格，`nearAlign=0`、`withinTolerance=0.918`、`sharedEdgeFraction=0.603`。
- **层级**：4 级单调字号 22 / 17 / 14 / 12（步长 1.294 / 1.214 / 1.167）；图标题 22 粗体 → 面板标题 17 粗体（带 36px filled 图标与渐变强调条）→ 卡片标题/标签/公式/图例角色 14 → 副标题/轴标/刻度/token/热图标签/图例说明 12；中位字号 1.2%W，缩到 50% 仍能读出循环、token 流、注意力热图与性能曲线。
- **配色**：3 个粉彩底（蓝/绿/黄）+ 3 个角色强调色（蓝=规划、青=工具/记忆/性能、琥珀=反馈）+ 墨色描边；插图按角色重着色后，Planner 蓝紫脑、Tool Use/Memory 青齿轮/数据库、Critic 琥珀放大镜与图例三色一一对应；token 芯片按角色着色（plan 蓝、act/read/code/test 青、done 琥珀）；机器人保留橙/蓝多色作为主视觉焦点。平均饱和度 0.142，粉彩 0.467，高饱和只出现在插图、图标、曲线与强调条。
- **质感**：8 处软阴影（光源统一左上）、2 处同色系渐变强调条、5 张多色矢量插图（80–112px）、5 个 36px 大图标（filled/duotone）、圆角 3 级、墨色结构描边 95%；没有照片/位图，纯矢量可编辑。
- **不足**：① 平均饱和度 0.142 略低于指南 0.15（粉彩底占比高、强调色克制所致）；② 未使用 `box3d`/`slab` 3D 块（本图是循环/框架图，数据库插图已提供圆柱 3D 感，阴影+渐变已满足 2 类质感规则）；③ 注意力热图 6×6 在 108px 下未放格内数值（放 12px 数值会挤，语义靠行列标签 + 色条）；④ 反馈回路用二次曲线实现圆角，`path` 本身无 `linejoin=round`；⑤ 图例图标 36px 的 geometry 盒（×1.2=43.2px）底边略超出图例面板 1.2px（视觉 tile 居中，无实际溢出）。

## 8. 引擎与流程 gap 清单（按影响排序）

1. **style-audit 的 `panels` 检查失效（最高影响）**：`skills/semagram-figure/scripts/style-audit.mjs` 第 66–70 行的正则里 `\b` 被写成字面退格字符 0x08（`cat -A` 显示 `^H`）：`/^rect\x08/`、`/\x08w=/`、`/\x08h=/`、`/\x08rx=/`，导致 `panels` 永远为 0、`saturatedPanels` 永远为 0，高饱和大色块告警永远不会触发。本次按预期逻辑手工复算为 3 个粉彩面板、0 个高饱和面板。建议改回 `\b` 并补一条测试（粉彩面板计数 ≥1、高饱和面板告警）。
2. **geometry `palette` 把文字色计入 chromatic**：`bin/geometry.mjs` 的 `palette` 对 `ordered` 中所有原子（含 `text`）的 `fill` 计数，导致 `#475569`（STYLE_GUIDE 的弱文字 token，已在 `grayText` 中豁免）被算作 chromatic；本图因此 chromatic=8，正好顶到上限 8。建议 palette 只统计形状/描边/边，或把 `#475569` 加入 palette 豁免。
3. **`isChromatic` 的 0.9 亮度阈值与推荐粉彩色冲突**：TOP_CONFERENCE_ANATOMY §3.2 推荐的 `#eaf4ff` 亮度 0.894 < 0.9，会被算作 chromatic；而 `#eff6ff`（0.915）、`#e9f8ee`（0.906）、`#fff6df`（0.925）不算。本次因此改用 `#eff6ff` 作蓝色面板底。建议把粉彩判定（lum ≥0.86 且 chroma ≤0.36）统一用于 palette/colorblind 豁免，或把阈值降到 0.86。
4. **geometry 不解析渐变填充**：`fill=c0->c1` 在 `parseColor` 返回 null，渐变条上的文字对比度会回退到下层粉彩/白底计算，渐变填充也不计入 palette。若在深色渐变条上放白字，会误判对比度。建议对比度取渐变较深一档，palette 取较深一档或跳过。
5. **`illustration` 带 `color=` 时被当作纯色实心块**：geometry 用 `fill=resolve(a.color)`，本图 4 张角色插图因此各贡献一个 chromatic（`#3b82f6` / `#0f766e` / `#b45309`），把 chromatic 推到 8。建议像 `icon` 一样把 `illustration` 视为复合图元（内部颜色不计入 palette/colorblind，或只计主色）。
6. **`icon` 的 geometry 盒是 `size*1.2` 且 duotone 仍按主色计 fill**：36px 图标盒 43.2px，图例图标盒底边 581.2 超出面板底 580；duotone 实际是浅色 tile + 主色字形，但 geometry 用主色当背景。建议盒用 `size`，duotone 用 `lighten(color,0.82)` 作 fill。
7. **`heatmap` 色条内部刻度线计入 style-audit `strokeWidths`**：色条刻度 `stroke-width=0.8` 没有 `data-prim="heatmap"`，使作者线宽预算多出 1 种（本图 4 种，仍 ≤6）。另外 `colorbar_title` 固定在 `y-4`，当色条从热图顶边开始时与顶部刻度标签（`1`）上下相撞，本次只能去掉标题。建议给色条内部加 `data-prim`，并把标题放到顶部刻度上方留 6px 间距。
8. **`curve` 内置 `xlabel`/`ylabel` 字号是 `label_size+0.5`**：会多出一个字号（如 12.5），破坏 4 级字号预算；本次用独立 `text` 画轴标。建议轴标复用 `label_size` 或开放 `axis_label_size`。
9. **`curve` 多序列图例固定在绘图区右上角**：与上升曲线末端的 `80%` 标注冲突；本次在绘图区上方自绘图例行（`legend=0`）。建议开放 `legend_pos=top|bottom|outside` 或默认放在绘图区外。
10. **`tokens` 芯片宽度固定**：12px 下 `search` 约 37px，放不进 34px 芯片，本次改用 `plan,act,read,code,test,done`。建议支持逐项宽度或 `w=auto`。
11. **`vec` 无格间隙**：6 格权重条连成一条渐变条，离散权重感偏弱；建议补 `gap=`。
12. **`path` 无 `linejoin=round`**：反馈回路 90° 拐角只能靠二次曲线 `Q` 手写圆角；建议开放 `linejoin` 或 `corner_radius`。
13. **`panel` 原子不支持渐变填充，且 style-audit 只扫描 `rect`**：`panel` 不进 `panels` 统计；本次用 `rect` 画面板以便审计（但审计本身因 gap #1 失效）。建议 `panel` 支持渐变并纳入 style-audit。
14. **`verify --design` 未带 `--open` 仍提示 `NOT delivery-ready`**：与 `report.ok=true` 并列易误读；建议 design 模式区分「design gate passed；PPTX open 未测」。
15. **`geometry` 对齐统计不含图表内部标签**：`heatmap`/`curve` 的行列标签与刻度不参与 alignment，`withinTolerance` 主要由面板/卡片/文本锚点决定；本图通过把卡片宽度改为 120（中心 112/256/400/544 落在 4px 网格）把 `withinTolerance` 提到 0.918。建议把图表标签锚点也纳入统计。

## 9. 结论

- 重写后的 `agent_loop` 达到顶会主图质感：1000×600（1.667）、3 个粉彩面板、5 张大插图（80–112px）、5 个 36px 大图标、8 处阴影、2 处渐变、4 级字号（22/17/14/12）、3 个角色色与底部图例一一对应；PIL 实测 nonwhite 0.605、pastel 0.467。
- 最终门禁：`verify --design --strict --geometry` **PASS**（detail-audit `micro=16 types=7 textBlocks=0 ratio=1.00`、geometry `clean=true`、contrast min 4.61、complexity 235 primitives / 37KB）、`style-audit` **0 告警**、`figure-audit` PASS。
- 未下调任何阈值，未伪造指标；`style-audit` 的 `panels=0` 是审计脚本自身 bug（gap #1），本图实际 3 个粉彩面板已手工复算并记录。

## 10. 复现命令

```bash
node skills/semagram-figure/scripts/verify.mjs docs/validation/generation/agent_loop.sema \
  --design --strict --geometry --outdir .tmp_gen/agent_loop
node skills/semagram-figure/scripts/style-audit.mjs docs/validation/generation/agent_loop.sema
node skills/semagram-figure/scripts/figure-audit.mjs docs/validation/generation/agent_loop.sema
node bin/geometry.mjs docs/validation/generation/agent_loop.sema --json
node skills/semagram-figure/scripts/compile.mjs docs/validation/generation/agent_loop.sema \
  -o docs/validation/generation/agent_loop.svg --png .tmp_gen/agent_loop/final.png
```
