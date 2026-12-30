# taxonomy_tree — Method Figure 重做（round 14）

## 0. 交付与结论

| 项 | 结果 |
| --- | --- |
| 主题 | Parameter-Efficient Fine-Tuning（PEFT）分类树：3 个家族 / 11 个代表方法 + 7 方法可训练参数表 + LoRA 几何实例 |
| 图类 | `canvas figure=data`（数据类图：`table` 作为数据内容，豁免 `resultTables`/`lossCurves`；`codeBlocks` 仍为 0） |
| 产物 | `docs/validation/generation/taxonomy_tree.sema`（重写）、`taxonomy_tree.svg`（1200×800，25 KB，纯矢量）、本报告 |
| 分支 | `gen/taxonomy_tree-r14`（基于 `feat/round-13`，含 round 14 审计检查与 `figure=data` 豁免） |
| 最终 `verify --design --strict --geometry` | **PASS**（`ok=true`，`strict=true`，`mode=full`；`deliveryReady=false` 仅因未跑 `--open` PowerPoint 实开） |
| `detail-audit` | **PASS**：`micro=15 / types=4 / textBlocks=0 / ratio=1.00 / concrete=threeD/data/tokens/math` |
| `style-audit` | **0 告警**（`figureKind=data`；`codeBlocks=0 resultTables=1(豁免) lossCurves=0 cartoonIcons=0 panelArea=0.17 overflow=0 dupContent=0 tightSymbols=0 thickStrokes=0`；round 13/13b/13c 全部指标达标） |
| `geometry` | **PASS**：`overlap=0 crossings=0 labels=0/0 obstacles=0 contrast=4.74`；advisory 全绿：`whitespace=0.637`、`within=0.904 sharedEdges=0.815`、`hierarchy=[22,20,18,16] monotone`、`palette chromatic=6`、`colorblind=0` |
| `complexity` | **PASS**：`primitives=164`（text 76 / rect 51 / path 20 / line 15 / polygon 2），SVG 25 KB（上限 1500 / 800 / 1536 KB） |
| 像素密度（PIL，1200×800） | 非白 **0.314**、粉彩 0.204、高饱和 0.030、暗部 0.018、平均饱和度 0.152 |
| 迭代轮次 | 4 轮渲染目检（r1 初稿 → r2 去 `\n` 伪公式 + 维度标注 16→18px + 箭头起点 384→380 → r3 `frozen` 左对齐到面板基线 → r4 两个分区标题对齐到 y=456） |
| 提交 | 见文末（`git log -1`；未 push、未开 PR） |

---

## 1. Retriever：同类顶会原图与信息分工

- 读了 `docs/GENERATION_GAP_ANALYSIS_R14.md`（4 个根本原因 + 逐张缺陷 + round 14 硬规则 21–28）、`docs/STYLE_GUIDE.md` §0（28 条硬规则，重点 21–28）、`docs/TOP_CONFERENCE_ANATOMY.md`、`docs/DSL_SPEC.md`、`docs/ATOM_CATALOG.md`、`skills/semagram-figure/SKILL.md`，并核对了 `style-audit.mjs` 的 round 14 检查实现（`codeBlocks`/`resultTables`/`lossCurves`/`cartoonIcons`/`panelArea`/`overflow`/`dupContent`/`tightSymbols`/`thickStrokes`）与 `figure-audit.mjs` 的微图/具体产物口径。
- 用 `read` 目检了 6 张 `docs/gallery/*.webp`（taxonomy 类为主）：

| 图 | 类别 | 观察到的可借用技法 | 本图落地 |
| --- | --- | --- | --- |
| HD28（AAAI 2027） | taxonomy | **白底 + 正交分类树**（根在左、同级等距、细线连接、小色块节点）；无大面积粉彩底板；编号分区；真实数据片段 | 白底正交树（根 PEFT 在上、3 家族一行、11 叶子等距）；细线 `#475569 sw=1.0`；浅色节点；无大底板 |
| HD27（ICLR 2027） | taxonomy | 上下两带（Scientific / Engineering）；白卡 + 细边；真实表格/曲线/代码；信息分工清楚 | 上下两带（上：分类树；下：数据表 + LoRA 实例）；细浅边；真实数据表 |
| HD26（NeurIPS 2025） | taxonomy | 径向分类 + 四象限粉彩底；大字号；图例 | 不照搬径向/大粉彩底（与 round 14「面板底色 ≤35%」冲突）；只借用「大字号 + 图例」 |
| HD29（ICLR 2027） | taxonomy | 8 格应用场景网格 + 图标；每格 Input/Reasoning/Answer | 不适用（多格卡片阵列）；避免等宽卡片网格 |
| T03（ACL 2025） | taxonomy | 不等宽面板 + 跨面板箭头 + 虚线分隔 + 真实截图 | 借用「跨区箭头 + 虚线分隔」；不借用机器人/卡通图标 |
| HD30（ICLR 2027） | taxonomy | 径向 world-state + 视频数据集 + benchmark 三栏；高密度 | 不照搬高密度三栏；本图只保留「分类树 + 数据表 + 一个核心实例」 |

结论：顶会 taxonomy 主图（尤其 HD28）的语法是「**白底 + 正交树 + 细线 + 小色块节点 + 真实数据**」，而不是「大粉彩面板 + 代码块 + 卡通插图」。本图按此重写，把「实验看板」内容压缩为一张真实数据表，把 LoRA 实例改成几何化（3D 块 + 矩阵 + 公式）。

---

## 2. Planner：结构规划（10 行）

1. **画布**：1200×800（宽高比 1.5，落在 1.3–1.8）；`bg=#ffffff font=arial rect_rx=0 snap=4 figure=data`；外边距 32，上下带间距 20。
2. **两个信息带**：上带（y=44–376）正交分类树；下带（y=424–764）左数据表 + 右 LoRA 几何实例；中间 `y=404` 一条虚线分隔。
3. **面板底色面积**：只有右下 LoRA 实例一个 `panel`（488×340 = 16.6 万 px²，占画布 **17%** ≤35%）；其余全部白底 + 留白 + 对齐基准线。
4. **主锚点**：分类树（918×332，76.5%W × 41.5%H）；次锚点：真实数据表（608×272，50.7%W × 34%H）、LoRA 几何实例（488×340，40.7%W × 42.5%H）。
5. **主流程方向**：上带分类树 → 下带左数据表（`x=440` 向下箭头）→ 右下 LoRA 实例（LoRA 行高亮 + 琥珀箭头 `x=640→680`）；2 条跨区箭头。
6. **分类树**：根 `PEFT / 11 methods`（深墨 `#1e293b`，rx=8）→ 3 家族（`Adapter-based` / `Prompt-based` / `Low-rank`，rx=6，粉彩蓝/琥珀/青）→ 11 叶子（`chip_row`，rx=4，浅色底 + 细浅边 `#94a3b8 sw=0.8`）；同级等距（叶子 pitch=42，家族中心 240/600/960）；正交 `path` 连接（`#475569 sw=1.0`）。
7. **三色图例**：右上 `dot_row`（r=7，蓝 `#1d4ed8` / 琥珀 `#b45309` / 青 `#0f766e`，标签 `Adapter,Prompt,Low-rank`，16px）。
8. **真实数据表**：`table` 8 行 × 4 列（表头 + 7 方法），`size=18 row_h=34`，白底 + 中性 slate 表头 `#f1f5f9` + 斑马行 `#f8fafc`，细边 `#475569 sw=0.8`；LoRA 行用琥珀细框高亮（`rect fill=none stroke=#b45309 sw=1.0`）。
9. **LoRA 几何实例**：`box3d` 冻结 `LLaMA-7B`（140×56，depth=8，`#eaf4ff`，`sw=0.8`，无阴影）+ `frozen` 标注；矩阵 A（r×d，6×2 灰度 `heatmap` 96×32）+ B（d×r，2×6 灰度 `heatmap` 32×96），细浅边 rect + 维度标注 `r \times d` / `d \times r`；公式 `W' = W_0 + BA`（`math` 22px，白底细边带）；`0.21% trainable`（18px 琥珀粗体）+ `r = 8`（`math` 18px）。
10. **色系与字号**：蓝 / 琥珀 / 青 3 色系 + slate 墨色；3 级字号 20（分区标题）/ 18（正文、节点、表格、矩阵标签）/ 16（注释、图例、`frozen`、底部说明）+ 22（公式）；中位 18px = **1.5%W**（≥1.4%W）；留白 63.7%（`geometry whitespace=0.637`，≥0.15）。

---

## 3. Stylist / Visualizer：关键实现

- **无图内标题/副标题/venue 徽章**：画布顶部只有 3 个分区标题（`Taxonomy` / `Trainable budget` / `LoRA instantiation`，20px，≤1.3× 正文 18px）；无右上角元信息、无会议/年份徽章。
- **去卡通化**：0 个 `illustration`、0 个 `icon`；用 `box3d`（冻结主干）、2 个灰度 `heatmap`（低秩矩阵 A/B）、`table`（真实数据）、`chip_row`（叶子节点）、`dot_row`（图例）、`math`（公式）表达机制。`cartoonIcons=0`、`codeBlocks=0`。
- **极细描边**：全部显式 `sw ≤ 1.2`；结构描边 0.8–1.0（树连接 `#475569 sw=1.0`、家族节点 `#475569 sw=1.0`、叶子 `#94a3b8 sw=0.8`、表格外框 `#475569 sw=0.8`、面板 `#94a3b8 sw=0.8`、公式带 `#cbd5e1 sw=0.8`）；`thickStrokes=0`（0% >1.2px）。
- **面板底色面积**：仅 1 个 `panel`（LoRA 实例，暖近白 `#fff8e7`，rx=8，细边 `#94a3b8 sw=0.8`，无阴影）；`panelArea=0.17`（≤0.35）；`panelShadow=0`、`panelRxUniform=0`。
- **计算图表达力**：正交分类树（根→家族→叶子）；灰度矩阵 A/B 用非均匀权重（不是完美对角/纯色占位）；`box3d` 冻结主干；公式带 `W' = W_0 + BA`；数据流箭头从树→表→LoRA 实例。
- **零溢出**：`overflow=0`；面板内边距 ≥24px（左/右）、≥12px（上）；标题与下划线间距 4–6px（`Taxonomy` 基线 54 / 下划线 64；`Trainable budget` 456 / 464；`LoRA instantiation` 456 / 464）；底部元素距画布下边缘 28–36px。
- **不重复内容**：删掉 round 13 的 `4 methods` / `3 methods` 重复文案（家族节点只留家族名，叶子数量由树结构直接可见）；`dupContent=0`；11 个叶子 `chip_row` 各自唯一。
- **符号间距**：`r \times d`、`d \times r`、`W' = W_0 + BA`、`r = 8` 关系符号两侧均留空格；`tightSymbols=0`。
- **公式真实渲染**：`math` 3 处（`W' = W_0 + BA`、`r \times d`、`d \times r`、`r = 8` 共 4 个 `math` 原子）；`mathLeak=0`、`pseudoMath=0`。
- **One-Example-Through-All**：表格 LoRA 行（`LoRA | 2021 | 0.21% | LLaMA-7B`）用琥珀框高亮 → 琥珀箭头指向 LoRA 实例面板 → `LLaMA-7B`（frozen）+ `r = 8` + `0.21% trainable` + `W' = W_0 + BA`，前后一致。
- **线宽/圆角/阴影**：显式线宽 0.8 / 1.0 / 1.2（style-audit 计入 0.8 / 1.0 两级，`<line>` 的 1.2 不计入）；圆角 4 级（2 高亮框 / 4 叶子+表格 / 6 家族+公式带 / 8 根节点+面板）；阴影 0 处（`shadowDensity=0`，`box3d shadow=0`）。
- **对齐基准线**：两个下带分区标题基线统一 `y=456`；面板内容左基线 `x=704`；表格左基线 `x=32`；叶子列 `x=180/540/900`（等距 360）；家族中心 `240/600/960`（等距 360）。

### 3.1 表格数据来源（真实值，与 round 13 一致）

| 方法 | 年份 | 可训练参数 | 主干 | 来源 |
| --- | --- | --- | --- | --- |
| Adapter | 2019 | 3.6% | BERT-base | Houlsby et al., 2019（adapters 约 3.6% BERT 参数） |
| Prefix tuning | 2021 | 0.1% | GPT-2 | Li & Liang, 2021（约 0.1% 参数） |
| P-tuning v2 | 2021 | 0.1–0.3% | BERT | Liu et al., 2021（0.1%–0.3% 可训练参数） |
| LoRA | 2021 | 0.21% | LLaMA-7B | DoRA 论文 Table 15（LLaMA-7B, r=8, 0.21%） |
| QLoRA | 2023 | 0.2% | LLaMA-7B | QLoRA 论文 §4（7B LLaMA, r=64 all linear, 约 0.2%） |
| AdaLoRA | 2023 | 0.08% | DeBERTaV3 | AdaLoRA 论文（DeBERTaV3-base 183M, 0.08%） |
| DoRA | 2024 | 0.22% | LLaMA-7B | DoRA 论文 Table 15（LLaMA-7B, r=8, 0.22%） |

- 底部标注 `17× fewer trainable params`：3.6% / 0.21% ≈ 17.1×。
- 矩阵 A/B 的数值为示意权重（非均匀、非完美对角），用于几何表达低秩分支，不冒充实验数据；`figure=data` 的数据内容是表格。

---

## 4. Critic：最终门禁结果

### 4.1 verify（design + strict + geometry）

```bash
node skills/semagram-figure/scripts/verify.mjs docs/validation/generation/taxonomy_tree.sema \
  --design --strict --geometry --outdir .tmp_gen/taxonomy_tree
```

结果：**VERIFY PASS**

| 步骤 | 结果 | 明细 |
| --- | --- | --- |
| compile | ok | `semagram; 1200x800`，lint 0 告警 |
| pptx-audit | ok | `shapes=156 equations=4 fonts=Arial/Cambria Math` |
| review | skip | 无 `--ref`（design 模式） |
| detail-audit | ok | `micro=15 types=4 textBlocks=0 ratio=1.00 concrete=threeD/data/tokens/math` |
| style-audit | advisory ok | `ok (bands, panels, history, legend, ink, type, palette, dashboard, paper-style, round13)`，**0 告警** |
| geometry | ok | `overlap=0 crossings=0 labels=0/0 contrast=4.74`；advisory 全绿 |
| complexity | ok | `primitives=164 (text=76 rect=51 path=20 line=15 polygon=2) svg=25KB`；上限 1500/800/1536KB |

说明：`verify` 末尾提示 `NOT delivery-ready: PowerPoint open test required`，因为门禁命令未带 `--open`；本次交付以 `--design --strict --geometry` 全通过为准，未做 PowerPoint 实开测试。

### 4.2 style-audit（独立运行，含 round 13/13b/13c/14 全部指标）

```bash
node skills/semagram-figure/scripts/style-audit.mjs docs/validation/generation/taxonomy_tree.sema --json
```

结果：**0 告警**（`detail: ok (bands, panels, history, legend, ink, type, palette, dashboard, paper-style, round13)`）

| 指标 | 值 | 阈值/说明 |
| --- | --- | --- |
| **figureKind** | **data** | `canvas figure=data`，数据类图豁免 `resultTables`/`lossCurves` |
| **codeBlocks** | **0** | 任何图都必须为 0（已删 `code` 与 `code_window`） |
| **resultTables** | **1** | 数据类图豁免；表格是任务要求的 7 方法数据内容 |
| **lossCurves** | **0** | 无 Loss 曲线 |
| **cartoonIcons** | **0** | 无机器人/书本/风景照/浏览器小窗/圆柱数据库 |
| **panelArea** | **0.17** | ≤0.35（仅 LoRA 实例面板 488×340） |
| **overflow** | **0** | 无元素冲出面板/画布 |
| **dupContent** | **0** | 无重复 `chip_row`；`4 methods` 重复文案已删 |
| **tightSymbols** | **0** | 关系符号两侧留空格 |
| **thickStrokes** | **0** | ≤0.2（0% 描边 >1.2px） |
| **figureTitle** | **0** | 无图内大标题（分区标题 20px < 1.6× 中位 18px） |
| **subtitle** | **0** | 无副标题/说明句 |
| **venueBadge** | **0** | 无会议/年份/元信息徽章 |
| **panelShadow** | **0** | 面板无阴影 |
| **panelRxUniform** | **0** | 仅 1 个面板，rx=8 |
| **iconTiles** | **0** | 无 `icon` 贴片（`icons=0`） |
| **genericLabels** | **0** | 无占位标签 |
| **textScale** | **1.5%W** | ≥1.4（中位 18px / 1200px） |
| **mediaArtifacts** | **3** | ≥2（`table` + 2×`heatmap`） |
| **nativeCode** | **0** | 无 `[native code]` / `function …(` 泄漏 |
| **pseudoMath** | **0** | 无文本伪 LaTeX；公式用 `math` |
| **disclaimers** | **0** | 无「示意/非真实/illustrative」批注 |
| **aspectRatio** | **1.5** | ≤2.4（1200/800） |
| **equalPanels** | **0** | 仅 1 个面板，不存在等宽面板阵列 |
| **mathLeak** | **0** | 编译后 SVG 无字面反斜杠 |
| headerBars | 0 | 无高饱和标题条 |
| cardGrid | 1 | ≤4（仅公式带 1 个白底圆角 rect） |
| whiteCards | 1 | ≤2（公式带） |
| flowArrows | 2 | ≥2（树→表、表→LoRA 实例） |
| dashedZones | 1 | ≥1（上下带分隔虚线） |
| stepBadges | 0 | 仅 1 个面板，不触发「多面板 ≥2 徽章」规则 |
| panels | 1 | ≤5（LoRA 实例面板） |
| saturatedPanels | 0 | 0 |
| customIllustrations / threeD / assets / icons | 0 / 1 / 0 / 0 | `box3d`×1；无卡通插图 |
| genericIcons | 0 | ≤0.7 |
| placeholderTokens | 0 | 0 |
| shadowDensity | 0 | ≤12（无阴影） |
| rxUniformity | 0 | ≤0.8（rx=2/4/6/8 四级） |
| pastelArea | 0.17 | ≤0.45（仅 LoRA 面板 + 节点浅底） |
| satArea | 0 | ≤0.10 |
| whiteArea | 0.82 | 近似口径（实际 PNG 非白 0.314） |
| medianTextPctW | 1.5% | 阈值 1.0%（双栏档）；中位 18px |
| grayTextPct | 1% | ≤18% |
| inkStrokePct | 41% | ≥40%（树连接/家族边/box3d/箭头用 `#475569`） |
| fills | 19 | ≤60 |
| hueFamilies / saturatedHues | 3 / 3 | ≤4（蓝/琥珀/青） |
| typeSizes | 4 | ≤7（16 / 18 / 20 / 22） |
| textColors | 5 | ≤5（`#111827` / `#334155` / `#b45309` / `#ffffff` / `#e2e8f0`） |
| strokeWidths | 2 | ≤6（style-audit 计入 0.8 / 1.0；`<line>` 的 1.2 不计入） |
| radii | 4 | ≤5（2 / 4 / 6 / 8） |
| nearAlign | 0 | ≤12 |
| prose | 0 | 无解释句 |
| dots | 0 | 无独立 `dot`/`circle` 行（图例用 `dot_row`） |

### 4.3 geometry（L1 硬门 + advisory）

```bash
node bin/geometry.mjs docs/validation/generation/taxonomy_tree.sema --check
```

- 硬门：`overlap=0`、`crossings=0`、`labelOcclusion=0/0`、`contrast min=4.74`（0 违例）。
- advisory 全过：
  - `obstacles=0`（无 `edge` 原子；4 条箭头均为 `line`，不穿过子框/文字）。
  - 留白：`whitespace=0.637`（coverage 0.363，0.1–0.9；≥0.15）。
  - 对齐：`within 0.5px of 4px grid=0.904`（≥0.5）、`sharedEdges=0.815`（≥0.3）。
  - 层级：`sizes=[22, 20, 18, 16]`、`monotone=true`（步长 1.1 / 1.111 / 1.125）。
  - 配色：`chromatic=6`（≤8）、`neutral=13`、`colorblind=0`（protanopia / deuteranopia 均无碰撞）。
- 原子：`atoms=62 text=32 shapes=21 edges=0`。

### 4.4 figure-audit（独立运行）

```text
DETAIL PASS [semagram] micro=15 types=4 textBlocks=0 ratio=1.00 concrete=threeD/data/tokens/math  taxonomy_tree.sema
  blocks: text:14 chip_row:11 line:8 rect:8 path:4 math:4 heatmap:2 dot_row:1 table:1 panel:1
```

- 微图 15 个（≥6）：`chip_row` 11、`heatmap` 2、`box3d` 1、`dot_row` 1；类型 4 种（≥3）。
- 带文字 `rect`（textBlocks）= 0。
- 具体产物 4 类：`threeD` / `data` / `tokens` / `math`（≥2 类，且含 `box3d`）。

### 4.5 像素统计（PIL，1200×800）

| 指标 | 本图 | round 13 | 说明 |
| --- | --- | --- | --- |
| 非白像素 | **0.314** | 0.523 | 去掉 87% 面板底与代码块后下降；白底 + 留白是 round 14 的方向 |
| 粉彩 | **0.204** | 0.356 | 仅 LoRA 面板 + 节点浅底，≤0.45 |
| 高饱和 | **0.030** | 0.017 | 图例点、琥珀高亮/文字、矩阵深格 |
| 暗部 | **0.018** | — | 根节点 + 深色矩阵格 |
| 平均饱和度 | **0.152** | 0.062 | 低饱和纸面风格，略高于 round 13 |

---

## 5. round 14 硬规则自检表（21–28 + round 13/13b/13c）

| # | 硬规则 | 本图落实 | 证据 |
| --- | --- | --- | --- |
| 21 | 主图只讲方法与创新，不做实验看板 | `figure=data`；无代码块、无 Loss 曲线、无超参表；唯一 `table` 是任务要求的 7 方法数据内容 | `codeBlocks=0 lossCurves=0 resultTables=1(豁免)` |
| 22 | 去卡通化 | 0 个 `illustration`/`icon`；用 `box3d`、灰度 `heatmap`、`table`、几何节点、`math` | `cartoonIcons=0 customIllustrations=0 icons=0` |
| 23 | 极细描边 | 全部 `sw ≤ 1.2`；结构边 0.8–1.0；浅灰 `#94a3b8/#cbd5e1` + 同色系深 slate `#475569` | `thickStrokes=0`；`strokeWidths=2` |
| 24 | 计算图表达力，不靠大色块分区 | 仅 1 个 17% 面板；白底 + 正交树 + 矩阵 + 3D 块 + 数据流箭头；留白 63.7% | `panelArea=0.17`；`whitespace=0.637` |
| 25 | 零溢出 | 面板内边距 ≥12px；标题/下划线间距 4–6px；底部元素距下边缘 ≥28px | `overflow=0` |
| 26 | 不重复内容 | 删掉 `4 methods`/`3 methods` 重复文案；11 个叶子唯一；无重复 `chip_row` | `dupContent=0` |
| 27 | 符号间距 | `r \times d`、`d \times r`、`W' = W_0 + BA`、`r = 8` 两侧留空格 | `tightSymbols=0` |
| 28 | 真实数据缩略图 | 本图非医学/CV；用真实数据表 + 非均匀灰度权重矩阵（非完美对角/纯色占位） | `table` 真实值；2 个 `heatmap` 非均匀值 |
| 1 | 禁止图内标题/副标题/venue 徽章 | 仅 3 个分区标题（20px，≤1.3× 正文 18px） | `figureTitle=0 subtitle=0 venueBadge=0` |
| 2 | 面板平涂，不要卡片 UI | 1 个平涂面板（无阴影、rx=8、细边）；其余白底 | `panelShadow=0 panelRxUniform=0 headerBars=0` |
| 3 | 禁止图标贴片 | 0 个 `icon` | `iconTiles=0 icons=0` |
| 4 | 每图 ≥2 类真实产物 | `table` + 2×`heatmap`；另有 `box3d`、`chip_row`、`dot_row`、`math` | `mediaArtifacts=3`；`concrete=threeD/data/tokens/math` |
| 5 | 字号放大 | 4 级 16/18/20/22；中位 18px = 1.5%W；显式 `text` 14 行 | `textScale=1.5 medianTextPctW=1.5` |
| 6 | 真实数据 | 7 方法真实年份/可训练参数/主干（见 §3.1）；无占位符 | `genericLabels=0 placeholderTokens=0` |
| 7 | 流程式版式 | 2 个信息带 + 1 个面板 + 主锚点分类树（76.5%W）+ 2 条跨区箭头 | `equalPanels=0 flowArrows=2` |
| 8 | 虚线分隔分区 | 1 条 `dash="4,4"` 上下带分隔线 | `dashedZones=1` |
| 9 | 编号步骤圆形徽章 | 单面板 + 分类树/数据表版式，不使用编号徽章（`panels=1` 不触发多面板规则） | `stepBadges=0`（说明见 §8 gap #10） |
| 10 | 质感层次 | `box3d`×1、`heatmap`×2、`table`、`chip_row`×11、`dot_row`、`math`×4；无阴影；圆角 4 级；线宽 0.8/1.0/1.2 | `threeD=1 shadowDensity=0 radii=4` |
| 11 | 信息密度 | 微图 15 / 类型 4；主锚点 918×332；次锚点 table 608×272、panel 488×340；非白 0.314 | `micro=15 types=4`；PIL 0.314 |
| 12 | 禁止仪表盘味 | 无标题条、无白卡网格、无等宽面板、无每卡一图标 | `headerBars=0 cardGrid=1 whiteCards=1` |
| 13 | 零渲染硬伤 | 无 `[native code]`；无文本伪公式 | `nativeCode=0 pseudoMath=0` |
| 14 | 图内不放免责批注 | 无「示意/非真实/illustrative」说明句 | `disclaimers=0` |
| 15 | 克制配色与视觉重心 | 蓝/琥珀/青 3 色系 + slate 墨色；只有 LoRA 实例给暖色面板；图例覆盖三色 | `hueFamilies=3 saturatedHues=3 satArea=0` |
| 16 | One-Example-Through-All | LoRA r=8 on LLaMA-7B, 0.21% trainable：表格 LoRA 行（高亮）→ 面板 `LLaMA-7B` + `r = 8` + `0.21% trainable` + `W' = W_0 + BA` | 表格行 `LoRA|2021|0.21%|LLaMA-7B`；面板一致 |
| 17 | 不放假数据图表 | 无带小数刻度的假柱状图/收敛曲线；用真实数据表 + 几何矩阵 + 公式 | 无 `curve`/`bars` |
| 18 | 反馈回路走外轨 | 无反馈/回传箭头；4 条箭头均为前向，不穿子框/文字 | `obstacles=0` |
| 19 | 统一英文排版 | 全部规范英文 + Arial + Cambria Math（`math`）；线宽/圆角风格统一 | `pptx-audit fonts=Arial/Cambria Math`；`textColors=5` |
| 20 | 公式必须真的渲染出来 | 4 个 `math` 原子；编译后 SVG 无字面反斜杠 | `mathLeak=0` |

---

## 6. 生成轮次与每轮改动

### 轮 0：Retriever + Planner

- 读 gap 分析 R14、STYLE_GUIDE §0（28 条）、TOP_CONFERENCE_ANATOMY、DSL_SPEC、ATOM_CATALOG、SKILL.md，核对 `style-audit.mjs` 的 round 14 检查与 `figure-audit.mjs` 口径。
- 目检 HD28 / HD27 / HD26 / HD29 / T03 / HD30 六张 taxonomy 类顶会原图，记录「白底 + 正交树 + 细线 + 小色块节点 + 真实数据」语法。
- 规划：上带正交分类树（根 PEFT → 3 家族 → 11 叶子）+ 右上三色图例；下带左真实数据表 + 右 LoRA 几何实例（唯一 17% 面板）；2 条跨区箭头 + 1 条虚线分隔；One-Example-Through-All（LoRA r=8 on LLaMA-7B, 0.21%）。

### 轮 1：首稿（r1）

- 写出首版 `.sema`：1200×800 `figure=data`；白底；上带正交树（根 120×56、家族 180×52、叶子 168×34，`#475569 sw=1.0` 连接、`#94a3b8 sw=0.8` 叶子边）；右上 `dot_row` 三色图例；下带 `table` 608×272（`size=18 row_h=34`）+ LoRA 行琥珀高亮；右下 `panel` 488×340（`#fff8e7`，17% 画布）+ `box3d` LLaMA-7B + 2 个灰度 `heatmap` 矩阵 A/B + 公式带 `W' = W_0 + BA` + `0.21% trainable` + `r = 8`；2 条跨区箭头 + 1 条虚线。
- 首轮 `verify --design --strict --geometry`：**PASS**；`style-audit` 仅 1 条告警：`pseudoMath=1`（`box3d label="LLaMA-7B\nfrozen"` 中的 `\nfrozen` 被伪 LaTeX 正则 `\\[a-zA-Z]{2,}` 命中）。
- 目检：整体已从「技术海报」转为「白底方法图」；`frozen` 两行标签与 `LLaMA-7B` 同粗同大，略抢；维度标注 16px 偏小；树→表箭头起点 384 略低。

### 轮 2：去伪公式 + 放大维度标注（r2）

- `box3d` 改为单行 `label="LLaMA-7B"`，新增独立 `text "frozen"`（16px `#334155`）放在箭头左侧；`pseudoMath` 1→**0**。
- 矩阵维度标注 `r \times d` / `d \times r` 16→18px，与矩阵标签 A/B 同级。
- 树→表箭头起点 `y=384→380`，贴近树带下缘（叶子底 376）。
- 结果：`style-audit` **0 告警**；`verify` PASS；目检 `frozen` 位于箭头左侧、略偏左，读起来像箭头的注释而非主干的标注。

### 轮 3：`frozen` 对齐面板左基线（r3）

- `frozen` 从 `x=760 align=end` 改为 `x=704`（与面板内容左基线、`box3d` 左缘对齐），箭头保持在 `x=774` 居中向下。
- 结果：`style-audit` 0 告警；`verify` PASS；目检 `frozen` 与 `LLaMA-7B` 左缘对齐，箭头居中，层次清楚。

### 轮 4：两个分区标题对齐（r4，最终）

- `Trainable budget` 标题基线 `y=448→456`、下划线 `456→464`，与 `LoRA instantiation` 标题基线 `y=456`、下划线 `464` 对齐；下带两个分区标题形成同一水平基准线。
- 结果：`style-audit` **0 告警**；`verify --design --strict --geometry` **PASS**；`geometry` 全绿；目检无溢出、无贴边、无重复、无卡通、无看板。
- 最终 SVG 写入 `docs/validation/generation/taxonomy_tree.svg`（25 KB）。

---

## 7. 审美自评

- **气质**：从 round 13 的「三块大粉彩面板 + 代码块 + 卡通小窗 + 表格」转为「白底 + 正交分类树 + 真实数据表 + 几何 LoRA 实例」。信息分工清楚：上带回答「PEFT 方法有哪些家族/代表方法」，下带左回答「代表方法的可训练参数/主干/年份」，下带右回答「LoRA 如何用低秩矩阵实现 0.21% 可训练」。没有底部实验看板、没有代码块、没有卡通图标。
- **几何表达**：分类树用正交折线 + 等距节点；LoRA 实例用 `box3d` 冻结主干 + 两个灰度权重矩阵（非均匀值）+ 公式带 + 数据流箭头；比 round 13 的 `code` + `code_window` 更接近顶会 Method Figure 的计算图表达。
- **描边与留白**：全部细线（0.8–1.0），无粗黑描边；只有 1 个 17% 面板，其余白底 + 留白；对齐基准线（分区标题 y=456、面板内容 x=704、表格 x=32、叶子列等距 360）。
- **可改进处**：
  1. 非白像素 0.314，低于 STYLE_GUIDE §1 的 0.50 参考值；这是去掉 87% 面板底与代码块后的必然结果，视觉上偏「轻」，但符合 round 14「白底 + 留白」方向。若审稿人希望更饱满，可把叶子高度 34→38、pitch 42→46，或把表格行高 34→36（需同步下移/压缩底部说明）。
  2. 公式带（440×64 白底）左右留白较多；可收窄到 ~300px 并居中，但当前作为「合并权重」横带与上下箭头对齐，视觉上更稳。
  3. 矩阵 A/B 与公式之间只有 B 底部一条箭头；若想更明确表达 `BA` 乘积，可在 A/B 之间加一个细 `×` 或把 A 也连到 B，但会增加线条，当前公式 `W' = W_0 + BA` 已足够。
  4. 树→表箭头从 `x=440` 空白处起笔（树带下缘），没有直接连到某个节点；这是「树整体 → 代表方法表」的语义，若改成从某个家族引出会误导为只取该家族。

---

## 8. 引擎与流程 gap 清单

| # | 类型 | 现象 | 建议 |
| --- | --- | --- | --- |
| 1 | 审计口径 | `box3d label="LLaMA-7B\nfrozen"` 触发 `pseudoMath=1`：`\n` + 后续字母被 `\\[a-zA-Z]{2,}` 命中 | `pseudoMath` 检查前先剥离 `\n` 转义，或允许 `label` 中的 `\n` 换行 |
| 2 | 审计口径 | `panelArea` 只统计 `panel` 行，不统计大面积粉彩 `rect`/`zone` 背景；可用 `rect` 绕过 35% 检查 | 把面积超过阈值（如 >3% 画布）的非白 `rect`/`zone` 也计入面板底色面积，或在文档中明确口径 |
| 3 | 审计口径 | `thickStrokes` 把 `box3d` 内部描边计入（`box3d` 不在 `INTERNAL_PRIMS`），默认 `sw=1.3` 会贡献粗描边 | 把 `box3d` 加入 `INTERNAL_PRIMS`，或明确要求 `box3d sw≤1.2` |
| 4 | 审计口径 | `strokeWidths` 只统计 `rect/polygon/circle/path`，不统计 `<line>`（下划线/箭头），本图实际 0.8/1.0/1.2 只报 2 级 | 把 `<line>` 纳入线宽统计，或在报告中注明口径 |
| 5 | 审计口径 | `dupContent` 只检查重复 `chip_row`，不检查重复 `text`（如 round 13 的 `4 methods` 出现两次） | 增加短文本重复检查（排除图例/标题词），或新增 `dupText` 指标 |
| 6 | 审计口径 | `overflow` 只检查「中心在 `panel` 内」的元素，不检查面板外元素是否冲出画布 | 增加画布边界溢出检查（所有 text/math/box/table 距画布边缘 ≥ 阈值） |
| 7 | 规则冲突 | `inkStrokePct ≥40%` 要求深墨描边，而 round 14 规则 23 建议浅灰 `#cbd5e1/#94a3b8`；本图用 `#475569` 树连接/家族边/box3d/箭头才达到 41% | 为 round 14 重新校准 `inkStrokePct`（把 `#475569` 计入墨色或降低阈值），或在 STYLE_GUIDE 明确「连接线/结构边用深 slate，节点边用浅灰」 |
| 8 | 指标口径 | `geometry whitespace=0.637` 远高于「15–20% 呼吸留白」目标：该指标是 1 - 原子框并集覆盖率，去掉大面板后必然升高 | 把「呼吸留白」与「空白画布」分开报告，或增加非白像素密度 advisory，避免过疏 |
| 9 | 流程 | 图库 45 张里 taxonomy 类只有 7 张，且没有「分类树 + 数据表 + 几何实例」的 Method Figure 参考；HD28 最接近但仍是多分区图 | 图库补充「taxonomy + data table + geometric instantiation」类参考，或在 `venue-atlas.md` 增加 taxonomy Method Figure 语法条目 |
| 10 | 规则适用 | `stepBadges` 只在 `panels ≥2` 时要求；本图单面板 + 分类树/数据表，`stepBadges=0` 合理，但报告需说明 | 在 STYLE_GUIDE 明确「taxonomy / data 类单面板图不强制编号徽章」 |
| 11 | 引擎 | `box3d` 默认带阴影（`shadow` 未写时 `DEFAULT_SHADOW`），与 round 14「面板/结构默认无阴影」不一致，需要显式 `shadow=0` | `box3d` 默认改为无阴影，或提供 `shadow=0` 的文档提示 |
| 12 | 引擎 | `heatmap` 无外框，矩阵需要额外 `rect fill=none` 才能有细边；`table` 行线宽固定为 `sw*0.7`（0.56），与结构线 0.8 不完全一致 | 给 `heatmap` 增加 `frame=1`/`stroke=` 选项；`table` 行线宽可配置 |

---

## 9. 提交

- 分支：`gen/taxonomy_tree-r14`（基于 `feat/round-13`）
- 提交：`git add docs/validation/generation/taxonomy_tree* && git commit -m 'Redo taxonomy_tree as a Method Figure (round 14)'`
- 未 push、未开 PR。
