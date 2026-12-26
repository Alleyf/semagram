# taxonomy_tree — 论文图风格重做（round 13）

## 0. 交付与结论

| 项 | 结果 |
| --- | --- |
| 主题 | Parameter-Efficient Fine-Tuning（PEFT）分类树：3 个家族 / 11 个代表方法 |
| 产物 | `docs/validation/generation/taxonomy_tree.sema`（重写）、`taxonomy_tree.svg`（1200×800，26 KB，纯矢量）、本报告 |
| 分支 | `gen/taxonomy_tree-r13`（基于 `feat/round-13`，含 round 13/13b 引擎与审计能力） |
| 最终 `verify --design --strict --geometry` | **PASS**（`ok=true`，`strict=true`，`mode=full`；`deliveryReady=false` 仅因未跑 `--open` PowerPoint 实开） |
| `detail-audit` | **PASS**：`micro=17 / types=4 / textBlocks=0 / ratio=1.00 / concrete=illustration/threeD/tokens/math` |
| `style-audit` | **0 告警**（`figureTitle=0 subtitle=0 venueBadge=0 panelShadow=0 panelRxUniform=0 iconTiles=0 genericLabels=0 textScale=1.5 mediaArtifacts=3 nativeCode=0 pseudoMath=0 disclaimers=0 aspectRatio=1.5 equalPanels=0`） |
| `geometry` | **PASS**：`overlap=0 crossings=0 labels=0/0 obstacles=0 contrast=5.02`；advisory 全绿：`whitespace=0.13`、`within=0.894 sharedEdges=0.678`、`hierarchy=[22,18,16] monotone`、`palette chromatic=4`、`colorblind=0` |
| `complexity` | **PASS**：`primitives=161`（text 82 / rect 44 / path 18 / line 15 / polygon 2），SVG 26 KB（上限 1500 / 800 / 1536 KB） |
| 像素密度（PIL，1200×800） | 非白 **0.523**、白底 0.536、粉彩 0.356、高饱和 0.017、平均饱和度 0.062 |
| 迭代轮次 | 4 轮渲染目检（r1 初稿 → r2 表格/代码 16→18px、去掉顶部/底部箭头标签、code_window 56→64、图例 r=7→8 → r3 底部 `example` 标签 + 代码说明下移 → r4 根节点加宽 80→88、跨面板箭头起点内移 504→488、表格表头改中性 slate、代码块浅蓝底） |
| 提交 | 见文末（`git log -1`；未 push、未开 PR） |

---

## 1. Retriever：文档与同类顶会原图

- 读了 `docs/GENERATION_GAP_ANALYSIS_R13.md`、`docs/STYLE_GUIDE.md` §0（round 13 修订版 19 条硬规则）、`docs/TOP_CONFERENCE_ANATOMY.md`、`docs/DSL_SPEC.md`、`docs/ATOM_CATALOG.md`、`skills/semagram-figure/SKILL.md`，并核对了 `style-audit.mjs` / `figure-audit.mjs` / `src/core/geometry.mjs` 的 round 13/13b 检查实现。
- 用 `read` 目检了 4 张 `docs/gallery/*.webp`（taxonomy 类）：

| 图 | 类别 | 观察到的可借用技法 | 本图落地 |
| --- | --- | --- | --- |
| HD28（AAAI 2027） | taxonomy | 根在左、正交树连线、同级等距；①②③④ 编号圆；虚线分区；真实文档/数据库/代码片段；**无图内大标题** | 根在左的正交分类树 + 3 个 `step_badge` + 3 条虚线分隔 + 真实 table/code |
| HD27（ICLR 2027） | taxonomy | 平涂浅底面板 + 细边；真实代码窗口、表格、曲线、分子/蛋白渲染；深色面板标题；无标题条 | `panel style=paper` 平涂面板 + `code` 代码块 + `table` 数据表 + `code_window` 插图 |
| HD30（ICLR 2027） | taxonomy | 径向分类 + 真实照片/图表；大字号；低饱和底 + 少量强调色；图例 | 低饱和蓝/琥珀/青 + 墨色；大字号 22/18/16；底部图例 |
| T03（ACL 2025） | taxonomy | 不等宽流程面板 + 跨面板箭头 + 虚线分隔 + 真实截图/代码；面板标题深色文字 | 3 个不等宽面板（480/648/648）+ 3 条跨面板箭头 + 3 条虚线 |

结论：顶会 taxonomy 图普遍是「**无图内标题** + 平涂浅底/细边面板 + 真实产物（表格/代码/截图/渲染）+ 大字号 + 流程式不等宽版式 + 编号徽章 + 虚线分区」；本图按此语法重写。

---

## 2. Planner：结构规划（10 行）

1. **画布**：1200×800（宽高比 1.5，落在 1.3–2.3）；`bg=#ffffff font=arial rect_rx=0 snap=4`；外边距 24，面板间距 24/20。
2. **三个不等宽平涂面板**：左 `Taxonomy`（x=24,y=24,w=480,h=752，40%W，粉彩蓝 `#eaf4ff`，`panel style=paper`）；右上 `Trainable budget`（x=528,y=24,w=648,h=416，白底 + 细浅边 `#cbd5e1`）；右下 `LoRA instantiation`（x=528,y=460,w=648,h=316，暖近白 `#fffbf2` + 细浅边）。
3. **主锚点**：左侧分类树面板 480×752（40%W × 94%H）；次锚点：真实数据表 608×288（50.7%W × 36%H）、代码块 320×171（26.7%W × 21.4%H）、3D 块 160×52、`code_window` 64px。
4. **主流程方向**：左分类树 → 右上方法/可训练参数表 → 右下 LoRA 实例化；3 条跨面板箭头（树→表、表→LoRA 实例、树→LoRA 实例）。
5. **虚线分隔**：3 条 `dash="4,4"` 线——面板 1 与右列之间竖线（x=516）、面板 2/3 之间横线（y=450）、面板 3 内代码与示例流之间竖线（x=884）。
6. **编号步骤**：3 个 `illustration kind=step_badge`（1 蓝 `#1d4ed8`、2 琥珀 `#b45309`、3 青 `#0f766e`，size=28，r=10.4348），放在面板标题左侧。
7. **真实产物（≥2 类）**：`table`（方法 × 年份 × 可训练参数 × 主干）、`code`（LoRA 层代码，`lora.py`）、`illustration kind=code_window`（64px）；另有 `box3d`（LLaMA-7B frozen）、`chip_row`×11、`dot_row`、`math`。
8. **One-Example-Through-All**：LoRA r=8 on LLaMA-7B，0.21% trainable，all linear layers——表格 LoRA 行 → 面板 3 适配器 → 公式 `W' = W_0 + BA`，代码注释 `# LoRA: all linear, r=8` 前后一致。
9. **色系（≤3 + 1 警示色）**：蓝（Adapter / 结构）、琥珀（Prompt / 强调）、青（Low-rank）；墨色 `#111827/#1e293b/#334155/#475569`；白底 + 浅灰辅助线；无高饱和大色块。
10. **字号 3 级（按 %W）**：22（面板标题，1.83%W）/ 18（正文、表格、代码、芯片、公式，1.5%W）/ 16（注释、图例、3D 标签，1.33%W）；中位 18px = **1.5%W**（≥1.4%W）；显式 `text` 行 16 行（≤30 行量级）。

---

## 3. Stylist / Visualizer：关键实现

- **无图内标题/副标题/venue 徽章**：画布顶部只有 3 个面板标题（`Taxonomy` / `Trainable budget` / `LoRA instantiation`，22px，≤1.3× 正文 18px）；无右上角元信息、无会议/年份徽章。
- **平涂面板**：3 个面板全部 `panel style=paper`（rx=0、无阴影；面板 1 无描边，面板 2/3 细浅边 `#cbd5e1 sw=1.2`）；`panelShadow=0`、`panelRxUniform=0`、`headerBars=0`、`whiteCards=0`、`cardGrid=0`。
- **分类树**：根 `PEFT / 11 methods`（墨色 `#1e293b`，rx=8）→ 3 个家族节点（`Adapter-based` 4 / `Prompt-based` 3 / `Low-rank` 4，rx=6，粉彩底 + 墨边）→ 11 个叶子 `chip_row`（rx=4，粉彩底 + 墨边，18px 半粗）；正交 `path` 连线（`M/H/V`，sw=1.6，linecap=round）；同级等距（叶子 pitch=48，家族中心 221/397/573）。
- **真实数据表**：`table` 8 行 × 4 列（表头 + 7 方法），`size=18 row_h=36`，中性 slate 表头 `#e2e8f0`，斑马行 `#f8fafc`，细边 `#cbd5e1`；数据全部为论文真实值（见 §3.1）。
- **真实代码块**：`code` 5 行，`size=18`，`title="lora.py"`，`line_numbers=0`，浅蓝底 `#eef6ff`，关键字/数字/注释自动着色；内容为 LoRA 低秩分支 `A = Linear(d, r, bias=False)`、`B = Linear(r, d, bias=False)`、`return W0 @ x + B(A(x)) * s`。
- **示例流**：`box3d` `LLaMA-7B frozen`（160×52，depth=8，top/side 双色，唯一阴影 `shadow="2,3,6,0.14"`）→ `inject` 箭头 → 适配器 `LoRA r=8 / 0.21% trainable`（rx=6，粉彩琥珀）→ `merge` 箭头 → `math` `W' = W_0 + BA`。
- **跨面板箭头**：3 条 `line arrow=end sw=2.2`（树→表 y=104、表→LoRA 实例 x=700、树→LoRA 实例 y=712）；`LoRA` 标签在面板 2/3 间隙，`example` 标签在底部箭头下方；无反馈回路，因此无外轨回传箭头。
- **虚线分隔**：3 条 `line dash="4,4" sw=1.2 stroke=#94a3b8`；`dashedZones=3`。
- **图例**：面板 1 底部 `dot_row`（r=8，蓝/琥珀/青三色 + `Adapter,Prompt,Low-rank` 标签），覆盖全部语义色；模块边框统一墨色 `#1e293b`，不承载语义。
- **公式**：唯一公式 `W' = W_0 + BA` 用 `math` 原子（无伪 LaTeX）；图内无 `R_{seen}`、`a_{i,k}` 等文本公式。
- **线宽/圆角/阴影**：显式线宽 1.0（表格/代码边）/1.2（芯片/虚线/圆点）/1.4（3D 块/适配器）/1.6（节点/树连线）/2.0（inject/merge）/2.2（跨面板箭头）；圆角 3 级（4 芯片/表格、6 家族/适配器/代码、8 根节点）；阴影仅 1 处（`box3d`，`shadowDensity=1`）。

### 3.1 表格数据来源（真实值）

| 方法 | 年份 | 可训练参数 | 主干 | 来源 |
| --- | --- | --- | --- | --- |
| Adapter | 2019 | 3.6% | BERT-base | Houlsby et al., 2019（adapters 约 3.6% BERT 参数） |
| Prefix tuning | 2021 | 0.1% | GPT-2 | Li & Liang, 2021（约 0.1% 参数） |
| P-tuning v2 | 2021 | 0.1–0.3% | BERT | Liu et al., 2021（0.1%–0.3% 可训练参数） |
| LoRA | 2021 | 0.21% | LLaMA-7B | DoRA 论文 Table 15（LLaMA-7B, r=8, 0.21%） |
| QLoRA | 2023 | 0.2% | LLaMA-7B | QLoRA 论文 §4（7B LLaMA, r=64 all linear, 约 0.2%） |
| AdaLoRA | 2023 | 0.08% | DeBERTaV3 | AdaLoRA 论文（DeBERTaV3-base 183M, 0.08%） |
| DoRA | 2024 | 0.22% | LLaMA-7B | DoRA 论文 Table 15（LLaMA-7B, r=8, 0.22%） |

- 面板 2 底部标注 `17× fewer trainable params`：3.6% / 0.21% ≈ 17.1×。
- 面板 3 示例与表格 LoRA 行一致：`LoRA r=8`、`0.21% trainable`、`r=8 · all linear`。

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
| pptx-audit | ok | `shapes=177 equations=1 fonts=Arial/Cambria Math` |
| review | skip | 无 `--ref`（design 模式） |
| detail-audit | ok | `micro=17 types=4 textBlocks=0 ratio=1.00 concrete=illustration/threeD/tokens/math` |
| style-audit | advisory ok | `ok (bands, panels, history, legend, ink, type, palette, dashboard, paper-style, round13)`，**0 告警** |
| geometry | ok | `overlap=0 crossings=0 labels=0/0 contrast=5.02`；advisory 全绿 |
| complexity | ok | `primitives=161 (text=82 rect=44 path=18 line=15 polygon=2) svg=26KB`；上限 1500/800/1536KB |

说明：`verify` 末尾提示 `NOT delivery-ready: PowerPoint open test required`，因为门禁命令未带 `--open`；本次交付以 `--design --strict --geometry` 全通过为准，未做 PowerPoint 实开测试。

### 4.2 style-audit（独立运行，含 round 13/13b 指标）

```bash
node skills/semagram-figure/scripts/style-audit.mjs docs/validation/generation/taxonomy_tree.sema --json
```

结果：**0 告警**（`detail: ok (bands, panels, history, legend, ink, type, palette, dashboard, paper-style, round13)`）

| 指标 | 值 | 阈值/说明 |
| --- | --- | --- |
| **figureTitle** | **0** | 图内无大标题（面板标题 22px < 1.6× 中位 18px） |
| **subtitle** | **0** | 无副标题/说明句（面板标题长度 8/16/18 ≤18） |
| **venueBadge** | **0** | 无会议/年份/元信息徽章 |
| **panelShadow** | **0** | 面板无阴影（`panel style=paper`） |
| **panelRxUniform** | **0** | 面板 rx=0（paper 直角），非统一 rx≥12 |
| **iconTiles** | **0** | 无 `icon style=duotone|filled` 贴片；`icons=0` |
| **genericLabels** | **0** | 无 `Dataset 1/2/3`、`Baseline A/B/C`、`d1/d2/d3` 等占位标签 |
| **textScale** | **1.5%W** | ≥1.4（中位 18px / 1200px） |
| **mediaArtifacts** | **3** | ≥2（`table` + `code` + `illustration kind=code_window`） |
| **nativeCode** | **0** | 无 `[native code]` / `function …(` 泄漏 |
| **pseudoMath** | **0** | 无文本伪 LaTeX；公式用 `math` |
| **disclaimers** | **0** | 无「示意/非真实/illustrative」批注 |
| **aspectRatio** | **1.5** | ≤2.4（1200/800） |
| **equalPanels** | **0** | 面板宽 480/648/648，不等宽 |
| headerBars | 0 | 无高饱和标题条 |
| cardGrid | 0 | 无同尺寸圆角白卡阵列 |
| whiteCards | 0 | 无圆角白卡（面板 rx=0） |
| flowArrows | 3 | ≥2（树→表、表→LoRA 实例、树→LoRA 实例） |
| dashedZones | 3 | ≥1（3 条虚线分隔） |
| stepBadges | 3 | ≥2（`step_badge` 1/2/3） |
| panels | 0 | 平涂 `style=paper` 面板 rx=0，不计入圆角粉彩面板统计（见 §8 gap #1） |
| saturatedPanels | 0 | 0 |
| customIllustrations / threeD / assets / icons | 4 / 1 / 0 / 0 | `step_badge`×3 + `code_window`；`box3d`×1 |
| genericIcons | 0 | ≤0.7 |
| placeholderTokens | 0 | 0 |
| shadowDensity | 1 | ≤12（仅 `box3d`） |
| rxUniformity | 0 | ≤0.8（显式 rect rx=8/6，芯片 rx=4 由 `chip_row` 展开） |
| pastelArea | 0.39 | ≤0.45（面板 1 粉彩蓝 + 家族节点 + 适配器） |
| satArea | 0 | ≤0.10 |
| whiteArea | 0.60 | 近似口径（实际 PNG 白底 0.536，非白 0.523） |
| medianTextPctW | 1.5% | 阈值 1.0%（双栏档）；中位 18px |
| grayTextPct | 0% | ≤18% |
| inkStrokePct | 87% | ≥40% |
| fills | 20 | ≤60 |
| hueFamilies / saturatedHues | 3 / 3 | ≤4（蓝/琥珀/青） |
| typeSizes | 5 | ≤7（12 step_badge 内部、16、16.6 代码标题、18、22） |
| textColors | 4 | ≤5（`#111827` / `#334155` / `#b45309` / `#ffffff`） |
| strokeWidths | 4 | ≤6（style-audit 计入 1 / 1.2 / 1.4 / 1.6；箭头 2.0/2.2 为 `line` 未计入） |
| radii | 3 | ≤5（4 / 6 / 8；rx=0 不计） |
| nearAlign | 0 | ≤12 |
| prose | 0 | 无解释句 |
| dots | 0 | 无独立 `dot`/`circle` 行（图例用 `dot_row`） |

### 4.3 geometry（L1 硬门 + advisory）

```bash
node bin/geometry.mjs docs/validation/generation/taxonomy_tree.sema --check
```

- 硬门：`overlap=0`、`crossings=0`、`labelOcclusion=0/0`、`contrast min=5.02`（0 违例）。
- advisory 全过：
  - `obstacles=0`（无 `edge` 原子；跨面板箭头为 `line`，不穿过子框/文字）。
  - 留白：`whitespace=0.13`（coverage 0.87，0.1–0.9）。
  - 对齐：`within 0.5px of 4px grid=0.894`（≥0.5）、`sharedEdges=0.678`（≥0.3）。
  - 层级：`sizes=[22, 18, 16]`、`monotone=true`（步长 1.222 / 1.125）。
  - 配色：`chromatic=4`（≤8）、`neutral=10`、`colorblind=0`（protanopia / deuteranopia 均无碰撞）。
- 原子：`atoms=62 text=31 shapes=27 edges=0`。

### 4.4 figure-audit（独立运行）

```text
DETAIL PASS [semagram] micro=17 types=4 textBlocks=0 ratio=1.00 concrete=illustration/threeD/tokens/math  taxonomy_tree.sema
  blocks: text:16 chip_row:11 line:8 rect:5 illustration:4 path:4 panel:3 dot_row:1 table:1 code:1
```

- 微图 17 个（≥6）：`chip_row` 11、`illustration` 4、`dot_row` 1、`box3d` 1；类型 4 种（≥3）。
- 带文字 `rect`（textBlocks）= 0。
- 具体产物 4 类：`illustration` / `threeD` / `tokens` / `math`（≥2 类，且含 illustration/3D）。

### 4.5 像素统计（PIL，1200×800）

| 指标 | 本图 | 顶会参考（gap 分析） | 说明 |
| --- | --- | --- | --- |
| 非白像素 | **0.523** | 0.48（生成图 round 12） | ≥0.50，达标 |
| 白底 | 0.536 | 0.52 | 与顶会中位一致 |
| 粉彩 | 0.356 | 0.18（顶会中位） | 面板 1 粉彩蓝 + 家族/适配器节点；未超 0.45 |
| 高饱和 | 0.017 | 0.06（顶会均值） | 高饱和只给图例点/强调文字/代码着色 |
| 平均饱和度 | 0.062 | 0.39（顶会均值，含照片） | 本图无照片，低饱和纸面风格 |

---

## 5. round 13 硬规则自检表（19 条）

| # | 硬规则 | 本图落实 | 证据 |
| --- | --- | --- | --- |
| 1 | 禁止图内标题/副标题/venue 徽章 | 无图内大标题/副标题/会议年份徽章；只有 3 个面板标题（22px，≤1.3× 正文 18px） | `figureTitle=0 subtitle=0 venueBadge=0` |
| 2 | 面板平涂，不要卡片 UI | 3 个 `panel style=paper`（rx=0、无阴影；面板 1 无描边，面板 2/3 细浅边 `#cbd5e1 sw=1.2`） | `panelShadow=0 panelRxUniform=0 headerBars=0` |
| 3 | 禁止图标贴片 | 0 个 `icon`；用 `step_badge`×3 + `code_window` 手绘插图 | `iconTiles=0 icons=0 customIllustrations=4` |
| 4 | 每图 ≥2 类真实产物 | `table`（真实方法/年份/参数/主干）+ `code`（LoRA 代码）+ `code_window` 插图；另有 `box3d`、`chip_row`、`dot_row`、`math` | `mediaArtifacts=3`；`concrete=illustration/threeD/tokens/math` |
| 5 | 字号放大 | 3 级 22/18/16；中位 18px = 1.5%W；显式 `text` 16 行 | `textScale=1.5 medianTextPctW=1.5` |
| 6 | 真实数据 | 7 个方法真实年份/可训练参数/主干（见 §3.1）；无占位符 | `genericLabels=0 placeholderTokens=0` |
| 7 | 流程式版式 | 3 个不等宽面板（480/648/648）+ 主锚点 480×752（40%W×94%H）+ 3 条跨面板箭头 | `equalPanels=0 flowArrows=3` |
| 8 | 虚线分隔分区 | 3 条 `dash="4,4"` 分隔线（面板 1/右列、面板 2/3、面板 3 内代码/示例） | `dashedZones=3` |
| 9 | 编号步骤圆形徽章 | 3 个 `illustration kind=step_badge`（1/2/3） | `stepBadges=3` |
| 10 | 质感层次 | 4 个插图（`step_badge`×3 + `code_window`）、1 个 `box3d`、1 处阴影、圆角 3 级（4/6/8）、线宽 4 级（1.0/1.2/1.4/1.6）+ 箭头 2.0/2.2；3D 块用 top/side 双色代替渐变（平涂纸面风格） | `customIllustrations=4 threeD=1 shadowDensity=1 radii=3 strokeWidths=4` |
| 11 | 信息密度 | 微图 17 / 类型 4；主锚点 480×752；次锚点 table 608×288、code 320×171、box3d 160×52、code_window 64；非白 0.523 | `micro=17 types=4`；PIL 非白 0.523 |
| 12 | 禁止仪表盘味 | 无标题条、无白卡网格、无等宽面板、无每卡一图标 | `headerBars=0 cardGrid=0 whiteCards=0` |
| 13 | 零渲染硬伤 | 无 `[native code]` / `function …(`；无文本伪公式，公式用 `math` | `nativeCode=0 pseudoMath=0` |
| 14 | 图内不放免责批注 | 无「示意/非真实/illustrative」说明句 | `disclaimers=0` |
| 15 | 克制配色与视觉重心 | 蓝/琥珀/青 3 个低饱和主色 + 墨色 + 大量白底；非核心模块降饱和；图例覆盖三色；模块边框统一墨色 | `hueFamilies=3 saturatedHues=3 satArea=0`；图例 `Adapter/Prompt/Low-rank` |
| 16 | One-Example-Through-All | LoRA r=8 on LLaMA-7B, 0.21% trainable, all linear：表格 LoRA 行 → 面板 3 适配器 → 公式 `W' = W_0 + BA`；代码注释一致 | 表格行 `LoRA|2021|0.21%|LLaMA-7B`；适配器 `LoRA r=8 / 0.21% trainable` |
| 17 | 不放假数据图表 | 无带小数刻度的假柱状图/收敛曲线；用真实数据表 + 真实代码 + 公式 | 无 `curve`/`bars` 假数据 |
| 18 | 反馈回路走外轨 | 无反馈/回传箭头；3 条跨面板箭头均为前向，不穿子框/文字 | `obstacles=0` |
| 19 | 统一英文排版 | 图内全部规范英文 + Arial + Cambria Math（`math`）；线宽/圆角/图标风格统一 | `pptx-audit fonts=Arial/Cambria Math`；`textColors=4` |

---

## 6. 生成轮次与每轮改动

### 轮 0：Retriever + Planner

- 读 gap 分析、STYLE_GUIDE §0（19 条）、TOP_CONFERENCE_ANATOMY、DSL_SPEC、ATOM_CATALOG、SKILL.md，核对 `style-audit.mjs` / `figure-audit.mjs` / `geometry.mjs` 的 round 13/13b 检查。
- 目检 HD28 / HD27 / HD30 / T03 四张 taxonomy 类顶会原图，记录「无标题、平涂、真实产物、大字号、流程式版式」语法。
- 规划 3 个不等宽平涂面板 + 正交分类树 + 真实表格/代码 + LoRA 示例流 + 3 条跨面板箭头 + 3 条虚线 + 3 个编号徽章；确定真实数据表（7 方法）与 One-Example-Through-All（LoRA r=8 on LLaMA-7B, 0.21%）。

### 轮 1：首稿（r1）

- 写出首版 `.sema`：1200×800；面板 1 粉彩蓝 `panel style=paper` 480×752；面板 2 白底细边 648×416（`table` 8 行 × 4 列，size=16，row_h=36）；面板 3 暖近白 648×316（`code` 5 行 size=16 + `box3d` + 适配器 + `math`）；3 个 `step_badge`；3 条跨面板箭头；3 条虚线；`code_window` 56px；图例 `dot_row` r=7。
- 首轮 `verify --design --strict --geometry`：**PASS**；`style-audit` **0 告警**（`textScale=1.5`、`medianTextPctW=1.33`、`mediaArtifacts=3`、`flowArrows=3`、`dashedZones=3`、`stepBadges=3`、`figureTitle=0`、`subtitle=0`、`venueBadge=0`、`panelShadow=0`、`panelRxUniform=0`、`iconTiles=0`、`genericLabels=0`、`nativeCode=0`、`pseudoMath=0`、`disclaimers=0`、`aspectRatio=1.5`、`equalPanels=0`）。
- 目检发现：表格/代码 16px 偏小（SVG 中位 1.33%W）；顶部 `11 methods` 标签 pill 压住虚线分隔；底部 `example` 标签与代码说明拥挤；`code_window` 56px 偏小；图例点 r=7 偏小。

### 轮 2：放大真实产物 + 清理标签（r2）

- `table` size 16→18、`code` size 18；`code_window` 56→64（x=1100→1092, y=472→468）；图例 `dot_row` r=7→8。
- 去掉顶部箭头 `11 methods` 标签与底部箭头 `example` 标签（避免压虚线/拥挤）。
- 结果：`medianTextPctW` 1.33→**1.5%W**（SVG 中位 18px），`textScale=1.5`；`style-audit` 仍 0 告警；`verify` PASS。
- 目检：表格/代码更清晰，`code_window` 更醒目；底部 `r=8 · all linear` 与箭头之间留白偏大。

### 轮 3：底部标签与说明间距（r3）

- 底部箭头恢复 `example` 标签（`label_pos=below`），并把 `r=8 · all linear` 从 y=744 下移到 y=752，避免与标签 pill 相碰。
- 结果：`style-audit` 0 告警；`verify` PASS；目检底部标签与说明间距 10px，不再拥挤。

### 轮 4：根节点/箭头/表格/代码精修（r4，最终）

- 根节点 `rect` 宽 80→88（x=48→44），`11 methods` 左右留白更均匀；根→家族主干起点 128→132。
- 跨面板箭头起点 504→488（进入面板 1 内 16px），箭头更清晰。
- 表格表头 `#f1f5f9`→`#e2e8f0`（中性 slate，避免与 Adapter 蓝语义混淆）；代码块底 `#f8fafc`→`#eef6ff`（浅蓝，与分类树面板呼应，同时把实际非白像素从 0.464 提到 **0.523**）。
- 结果：`verify --design --strict --geometry` **PASS**；`style-audit` **0 告警**；`geometry` 硬门 + advisory 全过；`figure-audit` PASS；PIL 非白 0.523、白底 0.536、粉彩 0.356、高饱和 0.017。

---

## 7. 审美自评

- **版式**：左侧 40%W 粉彩分类树（根→3 家族→11 叶子，正交连线、同级等距）→ 右上真实数据表 → 右下 LoRA 实例化（代码 + 冻结主干→适配器→合并公式）；3 个不等宽面板 + 3 条跨面板箭头 + 3 条虚线分隔 + 3 个编号徽章，阅读路径清晰，不是等宽卡片网格。
- **标题与面板**：无图内大标题/副标题/venue 徽章；面板全部 `style=paper` 平涂无阴影，面板 1 无描边、面板 2/3 细浅边；只有 `box3d` 一处阴影。整体是「纸面」而不是「幻灯片/仪表盘」。
- **真实产物**：真实数据表（7 方法 × 年份 × 可训练参数 × 主干，全部论文真实值）、真实 LoRA 代码块（语法着色）、`code_window` 插图、`box3d` 冻结主干、`math` 合并公式；One-Example-Through-All 贯穿表格与示例面板。
- **字号与密度**：3 级字号 22/18/16，中位 1.5%W（DSL 与 SVG 口径一致）；显式 `text` 仅 16 行；表格/代码 18px 可读；非白 0.523、白底 0.536，接近顶会纸面密度。
- **配色**：蓝/琥珀/青 3 个低饱和主色 + 墨色 + 白底；高饱和只给图例点、`17× fewer` 强调文字与代码着色；`satArea=0`、`hueFamilies=3`、色盲 0 碰撞；图例覆盖三色，模块边框统一墨色。
- **不足**：
  1. 没有栅格照片/渲染/截图（`asset=0`）；真实产物以表格、代码、矢量插图为主。PEFT 分类图本身没有照片对象，若论文有实验截图/渲染可替换 `code_window` 或增加 `asset`。
  2. 渐变 0 处（3D 块用 top/side 双色代替）；平涂纸面风格下可接受，但若追求更强质感可给 `box3d` 加同色系渐变。
  3. 面板 1 底部（叶子结束 664 到图例 730）与面板 3 底部（代码结束 695 到说明 752）留白略多；整体仍属「组间呼吸」，未出现 >8%W 的纯白空区。
  4. 顶部树→表箭头无标签（为避免压虚线）；语义由根节点 `11 methods` 与表格标题承担。
  5. `panels=0`（style-audit 只统计 rx≥6 的圆角粉彩面板）；本图按 round 13 用 `style=paper` 直角平涂面板，属口径差异而非缺陷（见 §8 gap #1）。

---

## 8. 引擎与流程 gap 清单

1. **`style-audit` 的 `panels` 统计与 `panel style=paper` 口径不一致**：`panels` 只统计 `rx>=6` 且非近白的 `rect/panel`；round 13 推荐的 `panel style=paper` 默认 `rx=0`，导致本图 `panels=0`（尽管有 3 个平涂面板）。`stepBadges` 检查又以 `panels>=2` 为前提，若图里只用 `style=paper` 且没写编号徽章，会漏报。建议：`panels` 统计改为「面积 >3% 画布的非近白 `panel`/`rect`，不论 rx」，或单独增加 `paperPanels` 指标。
2. **`style-audit` 的 `strokeWidths` 不统计 `line` 图元**：`swEls` 正则只匹配 `rect|polygon|circle|path`，本图跨面板箭头（`line sw=2.2`）与 `inject/merge`（`line sw=2.0`）未计入，报告 `strokeWidths=4`（1/1.2/1.4/1.6）而源码实际 6 档。建议：把 `line` 纳入 `swEls`，或在报告中列出计入值。
3. **`style-audit` 的 `typeSizes` 计入 `step_badge` 内部字号**：`step_badge` 的 `<text font-size="12.00">` 在 `translate(...) scale(...)` 组内，但字号统计循环未跳过 `illustration` 组（只跳过 `math` 组），导致 `typeSizes=5`（12/16/16.6/18/22）。视觉上 `step_badge` 字号被 `size/24` 放大到约 14px，且代码标题 16.6 是 `18×0.92`。建议：字号统计跳过 `data-prim="illustration"` 组，或按 `scale` 折算。
4. **`geometry` 的 `edges` 不包含 `line`/`path` 箭头**：`dslEdges` 只从 `#layer_edges` 读取 `edge` 原子；本图 3 条跨面板箭头 + 2 条 `inject/merge` 均为 `line`，因此 `edges=0`、`obstacles=0`、`labels=0/0` 实际未覆盖这些箭头。建议：把带 `arrow=` 的 `line`/`path` 也转成 edge 参与交叉/遮挡/障碍检查。
5. **`geometry` 未展开 `code`/`table` 内部文字**：`code`/`table` 走通用 `x/y/w/h` 分支（且本图未写 `h`，直接跳过），内部文字不参与对比度/重叠/对齐检查。建议：为 `code`/`table` 补文字原子（至少标题/表头/首列），或明确文档说明其不参与 L1 检查。
6. **`geometry` 未纳入 `box3d` 标签**：`box3d` 走通用分支，只产出外框，不产出 `label` 文字原子；本图 `LLaMA-7B frozen` 的对比度/对齐不在 geometry 检查内。建议：为 `box3d.label` 补文字原子。
7. **`style-audit` 的 `pastelArea`/`whiteArea` 只按 `rect/panel/zone` 填充近似**：`table`/`code`/`illustration` 的填充不计入，导致 `whiteArea=0.60` 而实际 PNG 白底 0.536、非白 0.523；本图通过把代码块改浅蓝把实际非白提到 0.523，但 style-audit 的 `whiteArea` 不变。建议：把 `table`/`code` 的 `fill` 纳入像素近似，或在报告中注明口径。
8. **`style-audit` 的 `textScale` 只看显式 `text` 行**：`table`/`code`/`chip_row`/`dot_row`/`math` 的字号不计入 DSL 中位；本图显式 `text` 中位 18px（1.5%W），SVG 中位也是 18px（1.5%W），两者一致；但若表格/代码字号小于正文，`textScale` 不会反映。建议：`textScale` 同时报告 SVG 中位（已有 `medianTextPctW`），并在文档中明确两者口径。
9. **`figure-audit` 的 `RICH_DSL` 未包含 `code`/`table`**：本图 `code`/`table` 是核心真实产物，但不计入 `micro`（`micro=17` 来自 `chip_row`/`illustration`/`dot_row`/`box3d`）。建议：把 `code`/`table` 纳入 `RICH_DSL` 或新增 `artifacts` 计数，避免「真实产物多但 micro 低」的图被误判。
10. **`style-audit` 的 `pseudoMath` 正则对 `text` 中的下划线较敏感**：`[A-Za-z]_[A-Za-z0-9]` 会命中 `q_proj`、`W_0` 等；本图把 `q_proj` 改为 `q, v` / `all linear`，公式用 `math`，规避了误报。建议：文档提示「代码/变量名放 `code` 或 `math`，不要放 `text`」。
11. **无参考图时 `iterate.mjs` 仍不可用**：本次仍靠手工看 PNG 迭代（4 轮），无法用 `iterate --propose` 自动提出对齐/配色/删除建议。建议：补 `--design` 模式的无参考迭代（按 geometry/style 审计提建议）。
12. **`box3d` 默认带阴影**：`box3d` 未写 `shadow=` 时默认加 `DEFAULT_SHADOW`；本图显式写 `shadow="2,3,6,0.14"` 以计入 `shadowDensity=1`。建议：在文档中注明 `box3d` 默认阴影，或提供 `shadow=0` 关闭。

---

## 9. 结论

- 重写后的 `taxonomy_tree` 从 round 12 的「图内大标题 + 副标题 + 右上角元信息 + 统一 rx=16 深边阴影面板 + 图标贴片 + 编造占位数据 + 中位字号 1.16%W」变为「**无图内标题/副标题/venue 徽章 + 3 个 `panel style=paper` 平涂面板 + 正交分类树 + 真实数据表 + 真实 LoRA 代码块 + `code_window` 插图 + `box3d` 冻结主干 + `math` 合并公式 + 3 条跨面板箭头 + 3 条虚线分隔 + 3 个编号徽章 + 中位字号 1.5%W + 真实论文数据**」。
- 最终门禁：`verify --design --strict --geometry` **PASS**；`style-audit` **0 告警**（round 13/13b 全部指标达标：`figureTitle=0 subtitle=0 venueBadge=0 panelShadow=0 panelRxUniform=0 iconTiles=0 genericLabels=0 textScale=1.5 mediaArtifacts=3 nativeCode=0 pseudoMath=0 disclaimers=0 aspectRatio=1.5 equalPanels=0`）；`figure-audit` **PASS**（`micro=17 types=4 textBlocks=0 ratio=1.00`）；`geometry` 硬门 + 全部 advisory 通过（`overlap=0 crossings=0 obstacles=0 contrast=5.02 colorblind=0`）。
- 未下调任何阈值、未伪造指标；未做 PowerPoint `--open` 实开测试；`asset=0`（无栅格照片/截图）、渐变 0 处、`panels=0`（`style=paper` rx=0 口径）已在自评与 gap 清单中如实记录。
