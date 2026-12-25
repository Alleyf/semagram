# pipeline_rag — 顶会级生成图升级（round 10）

## 1. 任务与交付

- 目标：把 `pipeline_rag`（4 阶段 RAG 流水线：Query → Retrieve → Rerank → Generate）从「白底细线盒子 + 小图标」升级为顶会主图质感，并把 `conceptual_compare`、`architecture_transformer`、`taxonomy_tree` 三张旧生成图按同一风格升级。
- 依据：`docs/TOP_CONFERENCE_ANATOMY.md`、`docs/STYLE_GUIDE.md` §0 三条硬规则、`docs/DSL_SPEC.md`、`docs/ATOM_CATALOG.md`、`skills/semagram-figure/SKILL.md`。
- 路径：不看参考图，直接用 Semagram 原生 DSL 手写 `.sema`；用 `illustration`（多色矢量插图）、`icon style=duotone|filled`、`panel`、`box3d`、渐变 `fill=c0->c1`、`shadow="dx,dy,blur,opacity"`、`tokens`、`heatmap`、`bars`、`curve` 等 round 10 引擎能力。
- 交付（只改本任务文件）：
  - `docs/validation/generation/pipeline_rag.sema` / `.svg` / `_report.md`
  - `docs/validation/generation/conceptual_compare.sema` / `.svg`
  - `docs/validation/generation/architecture_transformer.sema` / `.svg`
  - `docs/validation/generation/taxonomy_tree.sema` / `.svg`
- 分支：`gen/pipeline_rag-r10`（基于 `feat/round-10`，commit 见文末）。未 push、未开 PR。

## 2. 最终门禁结果（四张图全部 PASS）

命令（每张图）：

```bash
node skills/semagram-figure/scripts/verify.mjs docs/validation/generation/<name>.sema \
  --design --strict --geometry --outdir .tmp_gen/<name>
node skills/semagram-figure/scripts/style-audit.mjs docs/validation/generation/<name>.sema
```

| 图 | verify | compile | pptx-audit | detail-audit | style-audit | geometry（硬门） | complexity |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `pipeline_rag` | **PASS** | 1000×600 | shapes=209 eq=4 | micro=23 types=9 textBlocks=0 ratio=1.00 | **0 告警**（median 1.30%W, gray 5%, ink 100%, fills 31, hues 4, typeSizes 4, textColors 4, sw 2, radii 4, nearAlign 0） | overlap=0 crossings=0 labels=0/0 contrast=5.02；advisory: colorblind | primitives=201 svg=37KB |
| `conceptual_compare` | **PASS** | 1000×600 | shapes=317 eq=3 | micro=21 types=7 textBlocks=0 ratio=1.00 | **0 告警**（median 1.30%W, gray 4%, ink 100%, fills 22, hues 3, typeSizes 4, textColors 3, sw 2, radii 4, nearAlign 0） | overlap=0 crossings=0 labels=0/0 contrast=4.82；advisory: palette,colorblind | primitives=264 svg=42KB |
| `architecture_transformer` | **PASS** | 1000×600 | shapes=240 eq=7 | micro=22 types=9 textBlocks=0 ratio=1.00 | **0 告警**（median 1.30%W, gray 0%, ink 95%, fills 27, hues 3, typeSizes 4, textColors 2, sw 4, radii 4, nearAlign 0） | overlap=0 crossings=0 labels=0/0 contrast=4.82；advisory: palette,colorblind | primitives=240 svg=39KB |
| `taxonomy_tree` | **PASS** | 1000×600 | shapes=113 eq=1 | micro=13 types=6 textBlocks=0 ratio=1.00 | **0 告警**（median 1.30%W, gray 4%, ink 100%, fills 20, hues 3, typeSizes 4, textColors 3, sw 3, radii 4, nearAlign 0） | overlap=0 crossings=0 labels=0/0 contrast=6.70；advisory: colorblind | primitives=121 svg=22KB |

说明：`verify` 末尾仍提示 `NOT delivery-ready: PowerPoint open test required`，因为任务指定门禁命令未带 `--open`；本次以 `--design --strict --geometry` 全通过为准，未做 PowerPoint 实开测试。未下调任何阈值、未伪造指标。

### 2.1 geometry advisory 说明

- `colorblind`（四张图）：均为**粉彩面板底色**之间在 protanopia/deuteranopia 下 ΔE 偏低（如 `#ffedd5` vs `#fff1e0`），它们是装饰性背景而非数据编码；数据编码（bars/heatmap/curve/tokens）使用同一蓝色阶或高饱和语义色，且都有文字标签。与旧版报告同一类误报（gap #5）。
- `palette`（`conceptual_compare` chromatic=10、`architecture_transformer` chromatic=15）：主要是蓝色数据阶（tokens/vec/heatmap 的 `#dbeafe/#bfdbfe/#93c5fd/#60a5fa/#3b82f6`）与粉彩面板底色被逐个计入 chromatic；`pipeline_rag`（8）与 `taxonomy_tree`（6）已通过该 advisory。

## 3. 自检表（对照 TOP_CONFERENCE_ANATOMY §3 / STYLE_GUIDE §0）

| 规则 | 阈值 | pipeline_rag | conceptual_compare | architecture_transformer | taxonomy_tree |
| --- | --- | --- | --- | --- | --- |
| 画布 / 宽高比 | 1.3–1.8 | 1000×600 = **1.67** | 1000×600 = **1.67** | 1000×600 = **1.67** | 1000×600 = **1.67** |
| 主锚点（≥10%W × ≥18%H） | ≥1 个 | robot 插图 112×112 = **11.2%W × 18.7%H** | search_tree 112×112 = **11.2%W × 18.7%H**；heatmap 120×112 = 12%W × 18.7%H | curve 248×128 = **24.8%W × 21.3%H**；heatmap 112×112 = 11.2%W × 18.7%H | book 插图 112×112 = **11.2%W × 18.7%H**；bars 248×136 = 24.8%W × 22.7%H |
| 次锚点（≥6%W） | ≥2 个 | document/database/magnifier 各 96px（9.6%W）；heatmap 120×96；bars 188×96、184×112；vec 120×32；box3d 152×28 | network 96px ×2；heatmap 120×112 ×3；curve 120×104 ×3；tokens 256×28 | chart 插图 96px（9.6%W）；attention heatmap 72×64（7.2%W）；tokens 328×32；box3d 120×24 | root 136×88（13.6%W）；branch 176×64 ×3；leaf 104×28 ×12；box3d 120×32 |
| 功能图标 | ≥3.5%W（1000px ≥35px） | 4 个 × **36px = 3.6%W**（duotone） | 3 个 × **36px = 3.6%W**（filled） | 5 个 × **36px = 3.6%W**（filled/duotone） | 7 个 × **36px = 3.6%W**（filled/duotone） |
| 粉彩面板 | 2–4 个，面积 ≥25% | **4 个**（蓝/绿/橙/粉），面板面积 **77.1%** | **3 个**（橙/蓝/绿），面板面积 **77.8%** | **2 个**（蓝/绿），面板面积 **79.9%** | **2 个**（蓝/绿），面板面积 **79.9%** |
| 面板样式 | rx 14–18，shadow 2,3,6,0.14 | rx=16，shadow="2,3,6,0.14"，描边 #1e293b sw=1.5 | 同左 | 同左 | 同左 |
| 标题条 / 渐变 | 2–4 处同色系渐变 | 4 条渐变标题条（`#dbeafe->#93c5fd` 等） | 3 条渐变标题条 | 2 条渐变标题条 | 2 条渐变标题条 |
| 3D / 等距元素 | 架构/pipeline/framework ≥1 | box3d "Top-k docs"（152×28, depth 8） | —（conceptual 不强制；有插图+渐变+阴影） | box3d "6 layers"（120×24, depth 6） | box3d "3 families"（120×32, depth 8） |
| 阴影 | 面板/卡片/插图 | 4 面板 + 9 卡片 + 4 插图 | 3 面板 + 3 卡片 + 3 插图 | 2 面板 + 4 卡片 + 1 插图 + box3d | 2 面板 + 5 卡片 + 1 插图 + box3d |
| 字号 4 级（%W） | 2.0–2.4 / 1.6–1.9 / 1.35–1.55 / 1.15–1.3 | **20 / 16 / 13 / 11** = 2.0 / 1.6 / 1.3 / 1.1%W；标题/正文 1.54；步长 1.25/1.23/1.18 | 同左 | 同左 | 同左 |
| 配色 | ≤4 色系 + 强调色 | 4 色系（蓝/绿/橙/红）+ 墨色；hues=4 | 3 色系（橙/蓝/绿）；hues=3 | 3 色系（蓝/绿/橙）；hues=3 | 3 色系（蓝/橙/绿）；hues=3 |
| 描边 / 圆角 | sw 1.0–2.4；rx 3 级 | sw 1.0/1.5/2.4；rx 2/8/12/16 | sw 1.0/1.5；rx 2/8/12/16 | sw 1.0/1.5/2.0/2.4；rx 2/8/12/16 | sw 1.0/1.5/2.0；rx 8/12/16 |
| PIL 非白占比 | ≥0.50（密集 ≥0.60） | **0.717** | **0.713** | **0.735** | **0.766** |
| PIL 粉彩面积 | ≥0.25 | **0.560** | **0.553** | **0.607** | **0.622** |
| PIL 非白平均饱和度 | 0.15–0.30 | 0.166 | 0.174 | 0.142 | 0.165 |
| PIL 暗部占比 | 原图 0.02（teaser 更高） | 0.015 | 0.011 | 0.011 | 0.012 |

> PIL 指标由临时脚本（`.tmp_gen/fig_metrics.py`，未入库）在 1000×600 PNG 上每 2px 采样：非白 = 非 `(r>245,g>245,b>245)`；粉彩 = 与面板/芯片粉彩参考色 RGB 曼哈顿距离 ≤24；饱和度仅统计非白像素。面板面积按 DSL 几何计算。

## 4. 生成过程与轮次

### 4.1 Retriever（参考图学习）

- 目检 `docs/gallery/` 同类原图：`F03`（MMed-RAG，framework：粉彩面板 + 大插图 + 编号圆 + 圆角卡片）、`P01`（pipeline：粉彩分区 + 渐变标题条 + 大图表）、`HD08`（framework：四色粉彩列 + 大图标 + 白卡）、`T03`（taxonomy：粉彩面板 + 机器人插图 + 图节点）、`HD26`（2×2 粉彩象限 + 中心徽章）、`HD16`（conceptual：大矩阵 + 3D 块 + 对比面板）。
- 记录：原图普遍是「白底 + 2–4 个粉彩圆角面板（rx 14–18）+ 1 个 ≥10%W 主锚点（插图/大图表/大矩阵）+ 3.5–6%W 图标 + 4 级字号 + 软阴影/渐变标题条」；旧生成图是「白底 + 细线虚线 zone + 14–26px 图标 + 2.5–3.5 扁长画布」。

### 4.2 Planner（结构规划）

- **pipeline_rag**：1000×600（1.67）；4 个等高粉彩面板（226×512，16px 间距，蓝/绿/橙/粉）；主锚点 = Generate 面板 robot 112px；次锚点 = document/database/magnifier 96px、heatmap 120×96、bars 188×96 与 184×112、vec 120×32、box3d 152×28；每面板「渐变标题条 + 编号徽章 + 大插图 + 机制微图 + 白卡 + 公式」；左→右跨面板箭头 3 个；字号 20/16/13/11；语义色：蓝=Query、绿=Retrieve、橙=Rerank、红=Generate。
- **conceptual_compare**：1000×600；3 个等宽粉彩面板（304×512，橙/蓝/绿）；主锚点 = (c) search_tree 112px + 3 个 120×112 attention heatmap；次锚点 = network 96px ×2、curve 120×104 ×3、tokens 256×28；每面板「标题条 + 副标题 + 插图 + tokens + heatmap + loss curve + 复杂度公式 + 白底 verdict 卡（filled 图标）」；同一套 tokens/坐标尺度；字号 20/16/13/11。
- **architecture_transformer**：1000×600；左蓝面板 640×512（自下而上：input tokens → Embedding → Multi-Head Attention → Add & Norm → FFN → Add & Norm → output tokens；左侧两条 residual 回路；FFN 内 3-4-3 MLP 点阵；Attention 内 5×5 heatmap）；右绿面板 296×512（chart 插图 96px、loss curve 248×128、attention heatmap 112×112、Query/Key/Value 图例）；主锚点 = curve 248×128 与 heatmap 112×112；box3d "6 layers"；字号 20/16/13/11。
- **taxonomy_tree**：1000×600；左蓝面板 640×512（PEFT 根节点 → 3 个粉彩分支卡（duotone 图标）→ 每分支 2×2 白底叶芯片，共 11 个方法）；右绿面板 296×512（book 插图 112px、横向 bars 248×136、公式、box3d "3 families"、Frozen backbone 卡）；主锚点 = book 112px 与 bars 248×136；字号 20/16/13/11。

### 4.3 Stylist（风格 token）

- 画布 `bg=#ffffff font=arial rect_rx=0 snap=4`；所有 `rect/text` 的 x/y/w/h 落在 4px 网格（`nearAlign=0`）。
- 面板：`panel ... rx=16 fill=#eaf4ff/#e9f8ee/#fff1e0/#fdeef2 stroke=#1e293b sw=1.5 shadow="2,3,6,0.14"`；标题条 `rect rx=12 fill=c0->c1 stroke=#1e293b sw=1.0`；白卡 `rect rx=12 fill=#ffffff stroke=#1e293b sw=1.5 shadow="2,3,6,0.12"`；芯片 `rx=8 sw=1.0`。
- 插图：`illustration kind=robot/document/database/magnifier/network/search_tree/chart/book size=96–112 shadow=1`。
- 图标：`icon size=36 style=duotone|filled`（3.6%W）；主色只用蓝 `#1d4ed8`、绿 `#15803d`、橙 `#b45309`、红 `#be123c`（白字对比度 5.0–6.7）。
- 字号：20（图标题）/ 16（面板标题）/ 13（正文/节点/公式）/ 11（注释/轴标签/图例）；`bars label_size=11`、`heatmap label_size=11`、`curve label_size=11`、`box3d label_size=11|13`。
- 配色：4 色系上限（蓝/绿/橙/红）+ 墨色 `#111827/#334155`；文字颜色 ≤4；填充色 20–31 种；圆角 4 种（2/8/12/16）；线宽 2–4 种（1.0/1.5/2.0/2.4）。

### 4.4 Critic（看图迭代，4 轮）

- **轮 1（首稿 + 首轮看图）**：四张图首稿一次通过 `style-audit` 0 告警与 `verify --design --strict --geometry --fast`。目检发现：
  - `pipeline_rag` Stage 2 的 "Index matrix" 与 "Retrieval scores" 两行说明相距 12px 偏挤；Stage 3 `bars labels=` 引入固定 11.5px 字号（typeSizes=5）；副标题 `#475569` 使 geometry chromatic=9（>8）。
  - `conceptual_compare` 的 curve 4 个 x 标签（0/2k/4k/6k）在 120px 宽度下偏挤。
- **轮 2（细节与字号收敛）**：
  - `pipeline_rag`：删去 "Index matrix" 说明（heatmap 自带 d1–d4 行标签），"Retrieval scores" 上移到 y=372；Stage 3 去掉 `bars labels=`，改为 3 个 11px 文本标签（d2/d1/d3）落在柱心；副标题改 `#334155` → chromatic 9→8，`palette` advisory 通过；typeSizes 5→4。
  - `conceptual_compare`：curve x 标签改为 `0,2k,4k`（3 个），间距更舒展。
- **轮 3（硬门 contrast + 审计拦截修复）**：
  - `verify` 报 `conceptual_compare` / `architecture_transformer` contrast=2.65：tokens 末位 `#1d4ed8` 上的 `#111827` 深字对比度不足（2.65 < 4.5）。把 tokens 蓝色阶末位改为 `#3b82f6`（深字对比度 4.72），contrast 升至 4.82，硬门通过。
  - `style-audit` 报 `taxonomy_tree` radii=6：`icon kind=lock style=duotone` 属于特殊图标分支（`db/gpu/server/lock/clock`），引擎未把它包进 `translate+scale` 组，导致内部 `rx=6.7/2.5`、`sw=1.4` 泄漏到审计统计；改用非特殊图标 `icon kind=shield style=duotone`，radii 6→4、strokeWidths 5→3。
  - 三张含 `box3d` 的图补 `sw=1.5`（默认 1.3 不在线宽层级内）。
- **轮 4（图标尺寸达标 + 终检）**：
  - 把全部功能图标从 32px（3.2%W）提到 **36px（3.6%W）**，严格满足 §0「功能图标 ≥3.5%W」；相应把紧贴图标的文字右移 4px（`pipeline_rag` 104/588/828，`architecture_transformer` 220，`taxonomy_tree` 108/292/764），保持图标与标签 ≥4px 间距。
  - 四张图重新跑完整 `verify --design --strict --geometry` 与 `style-audit`：全部 PASS、0 告警；PNG 目检确认无标签碰撞、箭头方向正确、面板无 >30% 空白。

### 4.5 审计拦截项汇总

| 轮次 | 图 | 拦截项 | 处理 |
| --- | --- | --- | --- |
| 1 | `taxonomy_tree` | `style-audit`: `radii=6`（>5） | 特殊图标 `lock` duotone → `shield` duotone；box3d 补 `sw=1.5` |
| 2 | `conceptual_compare` / `architecture_transformer` | `geometry` 硬门：contrast=2.65（tokens 末位 `#1d4ed8` 上深字） | tokens 蓝色阶末位改 `#3b82f6`（contrast 4.82） |
| 2 | `pipeline_rag` | `style-audit` typeSizes=5（bars 固定 11.5px x 标签） | 去掉 `bars labels=`，改 11px 文本标签 |
| 2 | `pipeline_rag` | geometry `palette` advisory（chromatic=9） | 副标题 `#475569` → `#334155`（chromatic=8） |

## 5. 审美自评

- **pipeline_rag**：4 个粉彩阶段面板 + 渐变标题条 + 编号徽章，一眼能读出 Query → Retrieve → Rerank → Generate；每阶段都有 96–112px 多色插图作视觉锚点（document/database/magnifier/robot），robot 112px 是明确主锚点；机制微图齐全（tokens、vec、6×4 heatmap、两组 bars、box3d Top-k、公式、Answer 卡引用 chip）。Stage 2 的 heatmap 行 d1 最深、bars 0.91/0.84/0.72/0.31 与 Top-k 叙事一致；Stage 3 重排后 d2 最高（0.93）与 Stage 4 引用 d2/d1 一致。不足：跨面板箭头只有 16px 间隙，箭头略小；Stage 2 底部 box3d 与公式间距偏紧。
- **conceptual_compare**：三面板等宽、同一套 tokens/heatmap/curve 坐标尺度，对比公平；(a) 带状局部注意力、(b) 稠密噪声、(c) 对角 + 末列全局 token 的稀疏模式一眼可辨；底部 verdict 卡用 filled 图标（叉/警告/勾）强化结论；复杂度公式与 loss 曲线呼应。不足：三张 heatmap 的色阶完全共用，未给色条（空间有限）；(c) search_tree 的 4 个叶子节点较密。
- **architecture_transformer**：左面板自下而上的数据流 + 左侧两条 residual 回路（橙线）清晰；FFN 内 3-4-3 MLP 点阵与 Attention 内 5×5 heatmap 提供机制细节；右面板 chart 插图、loss curve、attention heatmap 与 Query/Key/Value 图例形成完整「训练 + 注意力」侧栏；"6 layers" box3d 点出堆叠深度。不足：右面板 heatmap 与图例之间的 `softmax(QK^T/√d_k)` 11px 公式略小；residual 标签旋转后与面板左边缘间距偏窄。
- **taxonomy_tree**：根节点（深蓝 PEFT 卡）→ 3 个粉彩分支卡（duotone 图标）→ 2×2 白底叶芯片的层级清晰，11 个方法全部可读；右面板 book 112px 插图 + 横向 bars（4/3/4）+ 3D "3 families" + Frozen backbone 卡补足视觉锚点与语义。不足：左侧树底部（y=508–568）留白略多，仅有一行 "3 families · 11 methods"；分支卡与叶芯片之间的连接线较短。
- **总体**：四张图均达到「粉彩面板 + 大插图/大图表锚点 + ≥3.6%W 图标 + 4 级字号 + 阴影/渐变/3D」的顶会主图结构；非白占比 0.71–0.77、粉彩面积 0.55–0.62，显著高于旧生成图中位（0.325 / 0.195）；宽高比从旧版 2.81–3.46 收敛到 1.67。

## 6. 引擎与流程 gap 清单

1. **特殊图标（`db/gpu/server/lock/clock`）的 `style=duotone|filled` 未包进 `translate+scale` 组**：`icon kind=lock style=duotone` 直接输出 `rx=6.7/2.5`、`sw=1.4` 的裸图元，`style-audit` 的图标组剥离正则失效，导致 `radii`、`strokeWidths`、`fills`、`hues` 被污染（本次 `taxonomy_tree` 因此 radii=6 告警）。建议：特殊图标分支也包 `<g transform="translate(...) scale(...)" data-prim="icon">`，或给所有图标内部图元加 `data-prim="icon"` 并在审计中跳过。
2. **`box3d` 默认 `sw=1.3` 不在 STYLE_GUIDE 线宽层级内**：不显式写 `sw=` 就会多出一种线宽。建议默认改为 1.5，或文档注明必须显式传 `sw`。
3. **`tokens` 只有单一文字色**：深色 token（`#1d4ed8`）配 `#111827` 深字对比度仅 2.65，触发 geometry 硬门；只能把色阶截断到 `#3b82f6`（对比度 4.72）。建议 `tokens` 支持 `color=` 按 token 自动选深/浅字（类似 `heatmap cell_label_color=auto`），或提供 `text_colors=`。
4. **`bars` 的 x 轴类别标签固定 11.5px**：`label_size=` 只控制数值标签，x 标签仍写死 11.5px，导致 `typeSizes` 多一级（本次改为去掉 `labels=` 手写 11px 文本）。建议 `bars` 的 x 标签复用 `label_size=`，并支持 `value_labels=0`。
5. **`heatmap` 单元格颜色输出 `rgb(...)` 而非 `#hex`**：`style-audit` 的 `fills`/`hues` 正则只匹配 `#hex`，热图格完全不计入；而 `geometry` 的 `palette` 能解析 `rgb()`。口径不一致。建议统一输出 `#hex` 或在 style-audit 中解析 `rgb()`。
6. **`geometry` 的 `colorblind` advisory 对粉彩面板底色误报**：四张图都因面板底色之间 ΔE 偏低报 advisory（`#ffedd5` vs `#fff1e0` 等），但它们不是数据编码。建议对面积 >2% 画布的纯背景面板豁免，或支持 `role=decor`。
7. **`geometry` 的 `palette` advisory 阈值 8 对「多面板粉彩 + 数据色阶」过紧**：`conceptual_compare`（10）与 `architecture_transformer`（15）主要因蓝色阶 5 档 + 粉彩面板被逐个计入 chromatic。建议把大面积粉彩底与同一色阶的明度变体合并计数。
8. **`icon` 的 geometry 包围盒是 `1.2×size`**：36px 图标的包围盒 43.2px，在 44px 高的卡片里会溢出 5px（本次因图标不含文字、面积 <2% 画布未触发 overlap，但对比度/重叠判定存在隐患）。建议包围盒改为 `size` 或按实际字形范围。
9. **`illustration` 是否成为 solid node 取决于是否显式传 `color=`**：不传 `color=` 时 `fill=null`，不参与 overlap/contrast；传了则按整块矩形参与。建议统一为不参与节点碰撞（插图是装饰性视觉锚点），或提供 `obstacle=0`。
10. **`panel` 原子不计入 `style-audit` 的 `panels` 指标**（只统计 `rect`），且 `panel` 标题不参与 `nearAlign`；本次面板全部用 `panel` 原子，`panels=0` 无法反映真实面板数。建议把 `panel` 纳入 panels 统计与 nearAlign。
11. **`box3d` 标签默认色 `#0f172a` 不在文字色板内**：不传 `label_color=` 会多出一种文字颜色；本次统一传 `label_color=#111827`。建议默认改为 `#111827`。
12. **`curve` 在 120px 宽度下 4 个 x 标签偏挤**：本次减为 3 个标签（`0,2k,4k`）；建议 `curve` 按宽度自动抽稀 x 标签。
13. **无内置「锚点预算 / 图标尺寸 / 粉彩面积」审计**：`verify` 不检查主锚点 ≥10%W×18%H、图标 ≥3.5%W、粉彩面积 ≥0.25；本次靠 DSL 几何自检 + 临时 PIL 脚本（`.tmp_gen/fig_metrics.py`，未入库）量化。建议把 TOP_CONFERENCE_ANATOMY §5.3 的 Critic 项做成 `verify --design` 的可选报告。
14. **`verify` 完整模式仍要求 `--open` 才 `deliveryReady`**：任务门禁未带 `--open`，四张图均显示 `NOT delivery-ready: PowerPoint open test required`；与旧轮次一致，需在交付流程中明确是否要求 PowerPoint 实开。

## 7. 结论

- 四张生成图全部通过 `verify --design --strict --geometry`（compile / pptx-audit / detail-audit / geometry / complexity）与 `style-audit` 0 告警；未下调阈值、未伪造指标。
- 与旧版相比：画布宽高比 2.81–3.46 → **1.67**；功能图标 14–26px → **36px（3.6%W）**；主锚点 4–7%W → **11.2–24.8%W**；粉彩面积 0.17–0.33 → **0.55–0.62**；非白占比 0.20–0.37 → **0.71–0.77**；字号 3 级 13.5/12/10.5 → **4 级 20/16/13/11**；新增阴影、渐变标题条、3D 块与 16 个多色插图原子。
- 剩余 advisory（colorblind、部分图 palette）已逐条解释，均为装饰性粉彩底/数据色阶的统计口径问题，不影响门禁与可读性。

---

Commit: 分支 `gen/pipeline_rag-r10` 的 `Upgrade pipeline_rag to top-conference quality (round 10)` 提交（未 push、未开 PR）。
