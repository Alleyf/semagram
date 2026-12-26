# taxonomy_tree — 按论文图风格重做（round 12）

## 1. 任务与交付

- 目标：按 `docs/GENERATION_GAP_ANALYSIS.md` 的 5 条根因与 `docs/STYLE_GUIDE.md` §0 的 12 条硬规则，重做「Parameter-Efficient Fine-Tuning（PEFT）分类树」生成图，去掉 SaaS 仪表盘味（高饱和标题条 + 白卡网格 + 等宽面板 + 通用图标）。
- 交付：
  - `docs/validation/generation/taxonomy_tree.sema`（重写，1200×780，Arial + Cambria Math）
  - `docs/validation/generation/taxonomy_tree.svg`（纯矢量，约 30 KB）
  - `docs/validation/generation/taxonomy_tree_report.md`（本文件）
- 分支：`gen/taxonomy_tree-r12`（基于 `feat/round-12`）。
- 主题：PEFT 分类树，3 个家族 / 11 个代表方法：
  - **Adapter-based**（蓝）：Bottleneck、Parallel、AdapterFusion、Compacter（4）
  - **Prompt-based**（琥珀）：Prompt tuning、Prefix tuning、P-tuning v2（3）
  - **Low-rank**（青）：LoRA、AdaLoRA、QLoRA、DoRA（4）

## 2. 最终门禁结果

### 2.1 verify（design + strict + geometry）

```bash
node skills/semagram-figure/scripts/verify.mjs docs/validation/generation/taxonomy_tree.sema \
  --design --strict --geometry --outdir .tmp_gen/taxonomy_tree
```

结果：**VERIFY PASS**

| 步骤 | 结果 | 明细 |
| --- | --- | --- |
| compile | ok | `semagram; 1200x780`，lint 0 告警 |
| pptx-audit | ok | `shapes=196 equations=1 fonts=Arial/Cambria Math` |
| review | skip | 无 `--ref`（design 模式） |
| detail-audit | ok | `micro=19 types=5 textBlocks=0 ratio=1.00 concrete=illustration/threeD/data/tokens/math` |
| style-audit | advisory ok | `ok (bands, panels, history, legend, ink, type, palette, dashboard, paper-style)`，**0 告警** |
| geometry | ok | `overlap=0 crossings=0 labels=0/0 contrast=7.58` |
| complexity | ok | `primitives=169 (text=69 rect=47 path=27 line=24 polygon=2) svg=30KB`；上限 1500/800/1536KB |

说明：`verify` 末尾仍提示 `NOT delivery-ready: PowerPoint open test required`，因为任务门禁命令未带 `--open`；本次交付以 `--design --strict --geometry` 全通过为准，未做 PowerPoint 实开测试。

### 2.2 style-audit（独立运行，含仪表盘味指标）

```bash
node skills/semagram-figure/scripts/style-audit.mjs docs/validation/generation/taxonomy_tree.sema --json
```

结果：**0 告警**（`detail: ok (bands, panels, history, legend, ink, type, palette, dashboard, paper-style)`）

| 指标 | 值 | 阈值/说明 |
| --- | --- | --- |
| **headerBars** | **0** | 高饱和标题条 0（面板用 `title_style=line`：3.5px 同色系顶部强调线 + 深色标题） |
| **cardGrid** | **1** | 同尺寸圆角白卡最大组 1 张（≤4；两张白卡尺寸不同：300×216 / 416×216） |
| **hues** | **hueFamilies=3 / saturatedHues=3** | ≤4（蓝 / 琥珀 / 青 3 个主色系 + 玫红警示色） |
| **flowArrows** | **3** | ≥2（树面板→方法统计 1 条 + 底部示例流程 2 条） |
| whiteCards | 2 | ≤2（只给真实示例输入/输出） |
| dashedZones | 1 | ≥1（底部示例流程虚线分组框） |
| dashed | 1 | ≤6 |
| stepBadges | 3 | ≥2（`illustration kind=step_badge` 1/2/3） |
| bands | 1 | ≤3（底部虚线 zone 宽 1152 ≥ 0.85W） |
| panels | 2 | 2–4 个粉彩面板（660×330 / 452×330，不等宽） |
| saturatedPanels | 0 | 0 |
| assets / customIllustrations / icons / threeD | 0 / 7 / 0 / 1 | 插图 7（book、file_stack、document、stack_cards、step_badge×3）；3D 块 1（box3d） |
| genericIcons | 0 | ≤0.7（0 个通用 icon） |
| placeholderTokens | 0 | 0（无 `n1..n4`/`m1..m4` 占位符） |
| shadowDensity | 6 | ≤12（2 面板 + book + file_stack + stack_cards + box3d） |
| rxUniformity | 0.44 | ≤0.8（rx=8 共 4 个、rx=12 共 3 个、rx=16 共 2 个） |
| pastelArea | 0.40 | ≤0.45（顶会原图中位 0.14；本图 2 面板 + 3 分支节点 + 警示 pill） |
| satArea | 0 | ≤0.10（高饱和只给数据条/圆点/强调线，不铺大色块） |
| whiteArea | 0.59 | 与原图 `white_frac` 中位 0.584 一致（见 gap #7） |
| medianTextPctW | 1.00% | 阈值 1.00%（1200px 双栏档）；中位字号 12px |
| grayTextPct | 0% | ≤18% |
| inkStrokePct | 96% | ≥40% |
| fills | 21 | ≤60 |
| typeSizes | 4 | ≤7（26 / 18 / 14 / 12） |
| textColors | 4 | ≤5（`#111827` / `#334155` / `#475569` / `#ffffff`） |
| strokeWidths | 3 | ≤6（style-audit 计入 1.2 / 1.6 / 2.4；白卡/虚线框 1.4 未计入） |
| radii | 5 | ≤5（面板/zone 16、白卡/pill 12、节点/芯片 8 + 内部强调线 1.75、bars 2） |
| nearAlign | 0 | ≤12 |

### 2.3 geometry（L1 硬门 + advisory）

```bash
node bin/geometry.mjs docs/validation/generation/taxonomy_tree.sema --check
```

- 硬门：`overlap=0`、`crossings=0`、`labelOcclusion=0/0`、`contrast min=7.58`（0 违例）。
- advisory 全过：
  - 留白：`whitespace=0.218`（coverage 0.782，0.1–0.9）。
  - 对齐：`within 0.5px of 4px grid=0.937`（≥0.5）、`sharedEdges=0.741`（≥0.3）。
  - 层级：`sizes=[26, 18, 14, 12]`、`monotone=true`（步长 1.444 / 1.286 / 1.167）。
  - 配色：`chromatic=5`（≤8）、`neutral=14`、`colorblind=0`（protanopia / deuteranopia 均无碰撞）。
- 原子：`atoms=102 text=50 shapes=46 edges=0`（line/path 箭头不计入 geometry 的 `edges`，见 gap #5）。

### 2.4 figure-audit（独立运行）

```text
DETAIL PASS [semagram] micro=19 types=5 textBlocks=0 ratio=1.00 concrete=illustration/threeD/data/tokens/math  taxonomy_tree.sema
  blocks: text:20 chip_row:8 illustration:7 rect:7 path:4 line:3 panel:2 dot_row:2 bars:1 zone:1
```

- 微图 19 个（≥6）：`illustration` 7、`chip_row` 8、`dot_row` 2、`bars` 1、`box3d` 1；类型 5 种（≥3）。
- 带文字 `rect`（textBlocks）= 0：所有文字独立 `text`/`math`/`chip_row`/`dot_row`/`bars`/`box3d`。
- 具体产物 5 类：`illustration` / `threeD` / `data` / `tokens` / `math`（≥2 类，且含 illustration/3D）。

## 3. 12 条硬规则自检表

| # | 硬规则 | 本图落实 | 证据 |
| --- | --- | --- | --- |
| 1 | 禁止高饱和标题条 | 两个面板用 `panel title_style=line`：顶部 3.5px 同色系强调线 + 深色标题 `#111827`；无 `title_style=bar`、无高饱和 `rect` 标题条 | `headerBars=0` |
| 2 | 粉彩面板 + 深色标题文字 | 2 个不等宽粉彩面板：树 `#eaf4ff` 660×330、统计 `#fff6df` 452×330，`rx=16 sw=1.6`；白卡仅 2 张（示例输入/输出） | `panels=2, saturatedPanels=0, whiteCards=2` |
| 3 | ≤3 色系 + 1 警示色 | 蓝 `#1d4ed8/#eaf4ff`、琥珀 `#b45309/#fff6df`、青 `#0f766e/#ccfbf1` + 玫红警示 `#be123c/#fee2e2`（`Δθ ≪ θ` pill） | `hueFamilies=3, saturatedHues=3` |
| 4 | 流程式布局，不是卡片网格 | 2 个不等宽面板（660/452）+ 底部示例流程；3 条跨面板/跨阶段箭头（`count`、`freeze θ`、`adapt`）；无等宽等高卡片阵列 | `flowArrows=3, cardGrid=1` |
| 5 | 虚线分隔分区 | 底部示例流程用 `zone dash="3,3"` 虚线分组框（1152×300） | `dashedZones=1, dashed=1` |
| 6 | 编号步骤用圆形徽章 | 3 个 `illustration kind=step_badge`（1/2/3）放在面板/分区标题左侧 | `stepBadges=3` |
| 7 | 每图 ≥1 个示例输入/输出 | 输入：`file_stack` 80px + `document` 72px + 真实 token 行 `[CLS] the cat [SEP]`；输出：`stack_cards` 80px + `math` `θ' = θ + Δθ` + 家族芯片行 | `customIllustrations=7, concrete=illustration/threeD/data/tokens/math` |
| 8 | 每图 ≥1 个手绘插图或 3D 块 | 大书插图 `book` 148px（主锚点 12.3%W × 19.0%H）；`file_stack`/`document`/`stack_cards` 多色插图；`box3d` `LLaMA-7B · frozen` | `customIllustrations=7, threeD=1` |
| 9 | 论文原术语与真实数据 | PEFT、Adapter-based / Prompt-based / Low-rank、11 个方法原名、LLaMA-7B、GLUE、`[CLS]/[SEP]`、`θ' = θ + Δθ`；无占位符 | `placeholderTokens=0` |
| 10 | 质感层次 | 线宽 1.2（芯片/圆点）/ 1.4（白卡/虚线框）/ 1.6（面板/节点/树连线）/ 2.4（流程箭头）；圆角 3 级（16 面板/zone、12 白卡/pill、8 节点/芯片）；阴影 6 处只给面板与锚点插图/3D；3 个分支节点用浅→浅同色系渐变 | `strokeWidths=3, radii=5, shadowDensity=6` |
| 11 | 信息密度 | 19 个机制微图 / 5 种类型；主锚点 `book` 148px；次锚点 `file_stack` 80px、`stack_cards` 80px、`document` 72px；`whiteArea=0.59`（与原图中位 0.584 一致） | `micro=19 types=5` |
| 12 | 禁止仪表盘味 | 无高饱和标题条、无白卡网格、无等宽面板阵列、无每卡一图标；0 个通用 `icon` | `headerBars=0, cardGrid=1, genericIcons=0` |

## 4. 生成轮次与每轮改动

### 轮 0：Retriever + Planner

- 读 `docs/GENERATION_GAP_ANALYSIS.md`、`docs/STYLE_GUIDE.md` §0、`docs/DSL_SPEC.md`、`docs/ATOM_CATALOG.md`、`skills/semagram-figure/SKILL.md`，并核对 `style-audit.mjs`、`figure-audit.mjs`、`src/core/geometry.mjs` 的实际阈值。
- 看同类顶会原图：`HD28`（树 + 编号徽章 + 虚线分区 + 示例文件堆）、`HD27`（粉彩面板 + 深色标题 + 编号步骤 + 代码/曲线/3D 块）、`HD26`（多面板 + 中心锚点 + 真实文本示例）、`T03`（流程箭头 + 虚线分组 + 真实界面截图）、`HD30`（粉彩面板 + 大插图 + 真实数据）、`T02`（径向分类 + 大量节点）。
- 版式规划（8–12 行）：
  - 画布 1200×780（宽高比 1.54，落在 1.3–1.8）。
  - 2 个不等宽粉彩面板：树面板 660×330（蓝 `#eaf4ff`）+ 方法统计面板 452×330（琥珀 `#fff6df`）；底部 1152×300 虚线 zone 承载示例输入/输出。
  - 主流程：左树（根 → 3 分支 → 11 叶子）→ 右方法计数；底部 示例输入 → 冻结主干 → 示例输出。
  - 跨面板箭头 3 条：`count`（树→统计）、`freeze θ`（输入→主干）、`adapt`（主干→输出）。
  - 虚线分隔 1 条：底部示例 zone。
  - 编号步骤 3 个：`step_badge` 1/2/3。
  - 示例输入/输出：`file_stack` + `document` + `[CLS] the cat [SEP]`；`stack_cards` + `θ' = θ + Δθ` + 家族芯片。
  - 主锚点：`book` 148px（≥10%W×18%H）；次锚点：`file_stack` 80px、`stack_cards` 80px、`document` 72px。
  - 色系：蓝 / 琥珀 / 青 + 玫红警示；4 级字号 26 / 18 / 14 / 12。
  - 面板面积预算：2 面板 + 分支节点 + 警示 pill 合计 `pastelArea≈0.40`（≤0.45）。

### 轮 1：首稿 + 审计拦截修复

- 写首版 `.sema`：2 面板（`title_style=line`）、3 个 `step_badge`、根节点 + 正交树连线 + 3 分支 + 8 个 `chip_row` 叶子、`dot_row` 图例、`book` 148px + `bars dir=h`、底部虚线 zone + 2 张白卡 + `box3d` + `dot_row` 层序列 + `math` + 警示 pill。
- 首轮 `verify --design --strict --geometry`：**PASS**（detail-audit `micro=19 types=5`，geometry `overlap=0 crossings=0 contrast=7.58`）。
- 首轮 `style-audit` 拦截 1 项：`radii=6`（面板 `title_style=line` 强调线 rx=1.75、`bars` rx=2、箭头标签 `label_bg` rx=4、芯片/节点 rx=8、白卡/pill rx=12、面板/zone rx=16）。
  - 修复：3 条带标签箭头加 `label_rx=8`，把 rx=4 合并到 8 → `radii=5`，0 告警。
- 同时发现 `typeSizes=5`：`step_badge` 内部文字在 SVG 里是未缩放的 `font-size=10.50`（视觉上被 `size/24` 放大到 14px），被 style-audit 计为第 5 种字号。
  - 修复：`step_badge size=28 r=10.4348` → 内部 `font-size=12.00`，视觉字号 `12×28/24=14px`，与正文 14px 一致 → `typeSizes=4`。
- 色盲预检：最初青绿分支用 `#15803d` + 玫红 `#be123c`，deuteranopia ΔE=6.4 <10；改为青 `#0f766e/#ccfbf1` 后所有色对 ΔE≥17.5 → `colorblind=0`。

### 轮 2：PNG 目检 + 视觉精修

- 编译 PNG 用 `read` 直接看图：整体已从「白卡 + 标题条」变为「粉彩面板 + 深色标题 + 树 + 示例流程」；发现 3 处可改进：
  1. 树面板底部图例离面板下沿偏近（9px）→ `dot_row` 上移 4px 到 y=396，下沿留 13px。
  2. 输出卡警示 pill 文案 `Δθ < 1%` 与下方 `trainable params < 1%` 重复 → 改为 `Δθ ≪ θ`，保留警示色但不重复信息。
  3. 分支节点纯平涂略显平 → 3 个分支节点加浅→浅同色系渐变（`#dbeafe->#eff6ff`、`#ffedd5->#fff7ed`、`#ccfbf1->#f0fdfa`）。
- 尝试给根节点加 `#1e293b->#334155` 渐变时，compile lint 误报 `PEFT #ffffff on #eaf4ff 1.11:1`（lint 未按渐变平均色判断背景）→ 回退根节点为纯色 `#1e293b`，保留 3 个分支渐变；compile lint 0 告警，geometry 仍 `contrast=7.58`。

### 轮 3：PNG 目检 + 示例插图放大

- 再次编译 PNG 目检：示例输入卡里 `file_stack`（76px）与 `document`（68px）偏小、整体偏左。
- 调整：`file_stack` 76→80px、`document` 68→72px，重新居中到输入卡中部（x=92 / x=200），标签同步移到 x=132 / x=236。
- 最终复跑：`verify --design --strict --geometry` PASS；`style-audit` 0 告警；`figure-audit` PASS；`geometry` 全 advisory 通过；编译最终 `taxonomy_tree.svg`。

## 5. 审美自评

- **版式**：左树（根 → 3 分支 → 11 叶子）→ 右方法计数，底部示例输入 → 冻结主干 → 示例输出；2 个不等宽面板 + 1 个虚线 zone，阅读路径清晰。树同级行距 76px、叶子 2×2 芯片等距；根节点与中间分支同中心线 y=272；所有坐标落在 4px 网格（geometry `within=0.937`）。
- **标题与面板**：两个面板用 `title_style=line`（3.5px 顶部同色系强调线 + 深色居中标题），没有高饱和标题条；白卡只保留示例输入/输出 2 张，且尺寸不同（300×216 / 416×216），不构成卡片网格。
- **配色**：蓝 / 琥珀 / 青 3 个主色系 + 玫红警示；粉彩只做面板/节点/芯片底，高饱和只给数据条、图例圆点、激活层圆点与强调线；`satArea=0`、`hueFamilies=3`、色盲 0 碰撞。
- **质感**：大书插图 148px 作为主锚点；`file_stack`/`document`/`stack_cards` 多色插图 + `box3d` 3D 块 + 3 个分支浅渐变；线宽 4 档（1.2/1.4/1.6/2.4）、圆角 3 级（8/12/16）、阴影只给面板与锚点（6 处）。
- **信息密度**：19 个机制微图 / 5 种类型；真实术语与真实 token（`[CLS] the cat [SEP]`、`LLaMA-7B`、`GLUE`、`θ' = θ + Δθ`）；无占位符、无通用 icon。
- **不足**：
  1. 树节点仍是圆角矩形 + 芯片，没有手绘不规则树形；相比 HD28 的手绘树/文件堆，定制感仍偏「规整矢量」。
  2. 没有栅格照片/渲染/截图（`asset=0`），示例全部用矢量插图；若论文有真实截图/照片，应优先用 `asset` 替换 `file_stack`/`document`。
  3. 底部示例流程与顶部树面板是「上下两段」，不是一条贯穿全图的单一主线；跨面板箭头只有顶部 1 条 + 底部 2 条。
  4. `book` 148px 略高于任务建议的 80–140px（为满足主锚点 ≥18%H 取 148px）。
  5. `whiteArea=0.59`（非白 0.41），与硬规则 11 的字面「非白像素 ≥0.50」不一致，但与顶会原图 `white_frac` 中位 0.584 一致（见 gap #7）。
  6. 渐变只有 3 处（分支节点），未达到硬规则 10 的「2–4 处」上限但偏少；根节点渐变因 lint 误报回退。

## 6. 引擎与流程 gap 清单

1. **`step_badge` 内部文字字号未按缩放计入 style-audit**：SVG 里 `step_badge` 的 `<text font-size>` 是 24×24 坐标系下的原始值（如 10.5），实际视觉字号被外层 `scale(size/24)` 放大；`style-audit` 直接统计原始 `font-size`，导致 `typeSizes` 多出 1 级。本次只能调 `r=10.4348 size=28` 让原始值恰好等于 12.00。建议：`style-audit` 跳过 `illustration` 组内文字，或按 `scale` 折算字号。
2. **compile lint 不识别渐变背景的对比度**：根节点用 `fill=#1e293b->#334155` 时，lint 把白字背景判成面板 `#eaf4ff`，误报 `1.11:1`；`geometry` 的 `parseFillColor` 能正确取渐变平均色。建议：compile lint 复用 `parseFillColor` 的渐变解析。
3. **`radii` 把内部强调线/数据条/标签 pill 计入圆角种类**：`panel title_style=line` 的 3.5px 强调线（rx=1.75）、`bars` 内部条（rx=2）、`path label_bg` 默认 pill（rx=4）都会进入 `radii`；本次靠 `label_rx=8` 把 6 种压到 5 种。建议：像 `illustration`/`icon` 一样跳过这些原子内部圆角，或把 `label_rx` 默认值设为 8。
4. **`geometry` 的 `edges` 不包含 `line`/`path` 箭头**：`bin/geometry.mjs` 只把 `edge` 原子计入 `edges`，本图 3 条 `line` 箭头在 geometry 里 `edges=0`，因此 crossings / labelOcclusion 实际未覆盖这些箭头。建议：把带 `arrow=` 的 `line`/`path` 也转成 edge 参与交叉/标签遮挡检查。
5. **`geometry` 未纳入面板标题、`box3d` 标签、`bars` 标签**：`panel`/`box3d`/`bars` 走通用 `x/y/w/h` 分支，只产出外框，不产出标题/标签文字原子；这些文字的对比度、对齐、重叠不在 geometry 检查内。建议：为 `panel.title`、`box3d.label`、`bars` 的类别/数值标签补文字原子。
6. **`dot_row` 标签锚点不在 4px 网格**：`bin/geometry.mjs` 里 `dot_row` 标签 anchor y = `cy + r + 3 + lsz*0.8`（如 400+6+3+9.6=418.6），使 alignment 的 `within` 略降（本图 0.937）。建议：标签锚点按 `snap` 取整，或暴露 `label_offset=`。
7. **硬规则 11「非白像素 ≥0.50」与 `pastelArea ≤0.45`、原图 `white_frac` 中位 0.584 冲突**：本图 `whiteArea=0.59`（非白 0.41），与顶会原图中位一致；若强行做到非白 ≥0.50，需要把面板/白卡铺到 >50% 画布，必然突破 `pastelArea ≤0.45`。建议：把规则改为「非白像素 ≥0.38（或 whiteArea ≤0.62）」并写入 `style-audit` 的 `whiteArea` 检查，避免规则之间互相矛盾。
8. **`pastelArea ≤0.45` 对 3 面板 + 底部示例带的版式很紧**：本图 2 面板 660×330 + 452×330 已占 40%，再加分支节点/警示 pill 到 0.40；若按原计划 3 面板（输入/树/输出）会超过 0.45。建议：在 `STYLE_GUIDE` 里给出「面板总面积预算 ≤40% 画布」的换算表，或在 `style-audit` 里对面板面积给出实时提示。
9. **`style-audit` 的 `dots` 图例检查不覆盖 `dot_row`**：`dots` 只统计 `dot|circle` 行，`dot_row` 生成的圆点不触发「彩色圆点需图例」检查；本图 `dot_row` 自带 `labels=`，但其他图可能漏图例。建议：把 `dot_row` 纳入 `dots` 统计或检查其 `labels=`。
10. **`style-audit` 的 `strokeWidths` 未计入白卡/虚线框的 1.4**：本图作者显式写了 1.2 / 1.4 / 1.6 / 2.4 四档，但 style-audit 报 `strokeWidths=3`（1.4 未计入，原因待查：可能被 `svgBody` 的 illustration 正则误删或统计口径跳过）。不影响门禁，但报告口径与源码不一致。建议：核对 `swEls` 过滤逻辑并在报告中列出计入的线宽值。
11. **`illustration` 跳过正则对嵌套 `<g>` 不稳**：`style-audit` 用非贪婪 `[\s\S]*?</g>` 删除 `translate(...) scale(...)` 组，若插图内部有嵌套 `<g>`，可能只删掉第一段、把剩余内部图元计入 `radii`/`fills`。本图 `file_stack`/`stack_cards`/`document` 未触发，但属于潜在脆弱点。建议：按 `data-prim="illustration"` 做括号配对删除，或让引擎把插图整体包成单个 `<g>`。
12. **无参考图时 `iterate.mjs` 仍不可用**：本次仍靠手工看 PNG 迭代（3 轮），无法用 `iterate --propose` 自动提出对齐/配色/删除建议。建议：补 `--design` 模式的无参考迭代（按 geometry/style 审计提建议）。

## 7. 结论

- 重写后的 `taxonomy_tree` 已从「2 张卡片 + 高饱和标题条 + 12 张白卡 + 0 跨面板箭头」变为「2 个不等宽粉彩面板（深色标题 + 顶部强调线）+ 正交分类树 + 大书插图/条形图 + 底部虚线示例流程（file_stack/document/tokens → box3d/dot_row → stack_cards/math/chips）+ 3 个编号徽章 + 3 条跨面板箭头」。
- 最终门禁：`verify --design --strict --geometry` **PASS**；`style-audit` **0 告警**（`headerBars=0, cardGrid=1, hueFamilies=3, flowArrows=3`）；`figure-audit` **PASS**（`micro=19 types=5 textBlocks=0 ratio=1.00`）；`geometry` 硬门 + 全部 advisory 通过（`overlap=0 crossings=0 contrast=7.58 colorblind=0`）。
- 未下调任何阈值、未伪造指标；未做 PowerPoint `--open` 实开测试；`asset=0`（无栅格照片/截图）与 `whiteArea=0.59`（非白 0.41）已在自评与 gap 清单中如实记录。
