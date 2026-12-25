# conceptual_compare — 从文字描述直接生成（round 6）

任务：仅凭文字描述（三面板概念对比图：(a) 传统方法 / (b) 现有改进 / (c) 本文方法，每面板含机制微图 + 简短标注，底部一行结论标签，双栏宽约 900×300），不看任何参考图，用 Semagram 原生 DSL 生成顶会级插图。

交付物：

- `docs/validation/generation/conceptual_compare.sema`（手写原生 DSL，51 个原子）
- `docs/validation/generation/conceptual_compare.svg`（900×300，Arial + Cambria Math，0 lint 告警）
- `docs/validation/generation/conceptual_compare_report.md`（本文件）

分支：`gen/conceptual_compare-r6`（基于 `feat/round-6`，含 round 6 引擎）。

---

## 1. 最终门禁结果

命令：

```bash
npm run build   # 新 worktree 首次需要生成 semagram.html / semagram_scene.html
node skills/semagram-figure/scripts/verify.mjs docs/validation/generation/conceptual_compare.sema \
  --design --strict --geometry --outdir .tmp_gen/conceptual_compare
```

结果：**VERIFY PASS**（`report.ok = true`，`mode = full`，`deliveryReady = false` 仅因未加 `--open` 做 PowerPoint 实测打开）。

| 步骤 | 结果 | 指标 |
| --- | --- | --- |
| compile | ok | semagram；900×300；lint 0 warnings |
| pptx-audit | ok | shapes=205，equations=3，fonts=Arial/Cambria Math |
| review | skip | 无 `--ref`（design 模式） |
| detail-audit | **PASS** | micro=12，types=4，textBlocks=0，ratio=1.00 |
| style-audit | advisory ok | 无告警（bands/panels/history/legend/ink/type/palette 全过） |
| geometry | **ok** | overlap=0，crossings=0，labels=0/0，contrast=5.02；无 advisory |

### figure-audit（独立运行）

```bash
node skills/semagram-figure/scripts/figure-audit.mjs docs/validation/generation/conceptual_compare.sema
# DETAIL PASS [semagram] micro=12 types=4 textBlocks=0 ratio=1.00
# blocks: text:30 rect:6 circle:3 vec:3 math:3 heatmap:3 curve:3
```

- 微图 12 个：`heatmap`×3、`curve`×3、`vec`×3、`math`×3；类型 4 种（阈值 ≥6 / ≥3）。
- 即使不计 `math`，仍有 9 个微图 / 3 种类型（heatmap、curve、vec），过门禁不依赖公式凑数。
- `textBlocks=0`：没有任何带 `label` 的 `rect`，所有文字均为独立 `text`/`math`，原理全部落在机制微图上。

### style-audit（独立运行，带编译后 SVG）

```bash
node skills/semagram-figure/scripts/style-audit.mjs \
  docs/validation/generation/conceptual_compare.sema docs/validation/generation/conceptual_compare.svg
# STYLE ok
```

| 指标 | 值 | 说明 |
| --- | --- | --- |
| bands / panels / dashed / blockArrows | 0 / 0 / 0 / 0 | 无全宽带、无大色块圆角面板、无虚线容器、无粗渐变箭头 |
| prose | 0 | 无解释句，全部为名词短语 |
| dots | 3 | 仅 3 个面板徽章圆，无图例告警 |
| medianTextPctW | 1.20% | 中位字号 10.8px / 900px（阈值 ≥1.15%） |
| grayTextPct | 8% | 仅次要墨色 `#334155`（阈值 ≤18%） |
| inkStrokePct | 78% | 结构描边以墨色 `#1e293b` 为主（阈值 ≥40%） |
| fills / hueFamilies | 19 / 3 | 3 个色系：琥珀（传统）、蓝（现有）、绿（本文）+ 单色蓝热图色带 |

### geometry（`bin/geometry.mjs`）

```bash
node bin/geometry.mjs docs/validation/generation/conceptual_compare.sema
# PASS  atoms=51 text=33 shapes=9 edges=0
# overlap=0 crossings=0 labelOcclusion=0/0 whitespace=0.193
# alignment: within 0.5px of 4px grid=0.525 sharedEdges=0.716
# hierarchy: sizes=[14, 12, 10.8] monotone=true
# contrast: min=5.02 violations=0
# palette: chromatic=8 neutral=2 colorblind=0
# advisories: (none)
```

- 硬检查：overlap=0、labelOcclusion=0/0、contrast min=5.02（≥4.5）全部通过。
- 咨询项全部转绿：alignment（0.525 ≥ 0.5，sharedEdges 0.716 ≥ 0.3）、hierarchy（14/12/10.8，步长 1.167/1.111 ≥ 1.1）、palette（chromatic 8 ≤ 8）、colorblind（protanopia/deuteranopia 均无 ΔE<10 冲突）、whitespace（coverage 0.807，在 0.1–0.9 内）。
- `geometry.clean = true`。

---

## 2. 图的内容与视觉编码

科学叙事（概念对比，不依赖具体论文数据）：**注意力上下文机制**。

| 面板 | 标题 / 副标题 | 机制微图 | 标注 | 结论标签 |
| --- | --- | --- | --- | --- |
| (a) 琥珀 | Traditional / Sliding-window attention | 6-token 序列 + 6×6 带状局部注意力热图 + 高平台损失曲线 + `𝒪(n w)` | Local context / No long-range links | Fixed local window → high loss |
| (b) 蓝 | Existing improvements / Dense global attention | 6-token 序列 + 6×6 稠密噪声注意力热图 + 震荡下降损失曲线 + `𝒪(n²)` | Global context / Noisy, costly | Dense global → noisy, costly |
| (c) 绿 | Ours / Learned sparse attention | 6-token 序列 + 6×6 结构化稀疏热图（对角 + 2×2 块 + 全局 sink 列）+ 平滑低损失曲线 + `𝒪(n k)` | Selective context / Long-range, low cost | Selective sparse → low loss, low cost |

设计要点：

- 三个面板使用**同一组 token 序列**与**同一热图色带**（`#e8eef7 → #dbeafe → #93c5fd → #3b82f6 → #1d4ed8`），保证注意力模式可直接横向比较；面板语义色只用于徽章、复杂度公式、曲线与底部结论标签。
- 热图数值为手写 6×6 矩阵（`values=` 内联）：(a) 对角 1.0 / ±1 0.55 / ±2 0.12 / 其余 0.02；(b) 对角 1.0 + 0.22–0.62 的稠密噪声；(c) 对角 1.0 + 两个 2×2 块 0.60 + 最后一列 sink 0.85 + 其余 0.02。
- 损失曲线为单序列 6 点：0.95→0.83（高平台）、0.95→0.67（震荡）、0.95→0.30（平滑收敛）。
- 复杂度用原生 `math`（`\mathcal{O}(n w)` / `\mathcal{O}(n^{2})` / `\mathcal{O}(n k)`），PPTX 导出为 3 个原生 OMML 公式。
- 底部一行 3 个白底 + 语义色描边的结论胶囊，与三面板等宽对齐。

---

## 3. 生成过程与轮次（3 轮看图迭代）

### 第 0 轮：初稿（手写 DSL，一次过门禁）

- 直接手写 `.sema`：900×300，3 面板 280 宽（x=16/310/604），每面板 = 徽章 + 标题 + 副标题 + `vec` token 行 + 复杂度 `math` + 6×6 `heatmap` + `curve` + 2 行标注，底部 3 个浅色胶囊。
- 首次 `verify --design --strict --geometry` 即 **PASS**（detail 12/4/1.00，style ok，geometry 硬检查全过），但 geometry 咨询项为 `alignment, hierarchy, palette`：
  - alignment：4px 网格命中率 0.373（<0.5）；
  - hierarchy：字号 `[14, 11.5, 11, 10.5]`，11.5/11 = 1.045 < 1.1，不单调；
  - palette：chromatic=10（>8）。
- 看图发现：热图低值格 `#f8fafc` 与白底几乎无差，6×6 网格在 (a)/(c) 中读不出“矩阵”只读出“几个深色格”；(c) 的 sink 列 0.75 偏淡。

### 第 1 轮：网格对齐 + 字号层级

- 面板改为 276 宽、x=20/312/604（全部 4 的倍数，左右边距 20，面板间距 16），内边距统一 16px；`vec`、`heatmap`、`curve`、标题、标注、胶囊全部对齐到 4px 网格。
- 字号收敛为 3 级：标题 14 bold / 公式与胶囊 12 / 正文 10.8（步长 1.167、1.111）。
- 结果：alignment 0.373 → **0.525**，hierarchy **monotone=true**；palette 仍为 10。

### 第 2 轮：热图可读性 + 配色收敛

- 热图色带首档 `#f8fafc` → `#e8eef7`，低值格可见，三张热图都能读出完整 6×6 矩阵与稀疏结构。
- (c) sink 列 0.75 → 0.85，与对角 1.0 形成清晰层次。
- 底部胶囊由浅色填充改为**白底 + 语义色描边 sw=1.2**，去掉 2 个 chromatic 填充色：palette 10 → **8**，geometry 咨询项全部转绿。
- 结果：`geometry.clean=true`，style ok，verify PASS。

### 第 3 轮：2× 细节复核

- `compile.mjs --scale 2` 渲染 1800×600 检查：文字无碰撞、公式 `𝒪(n w)` / `𝒪(n²)` / `𝒪(n k)` 清晰、热图格线均匀、曲线点与坐标轴对齐、胶囊文字居中。
- 未再改动，定稿。

---

## 4. 审美自评

- **排版**：三面板等宽等高（276×236），外边距 20、面板间距 16、内边距 16；每面板内部形成“标题带 → token 行 + 复杂度 → 热图 | 曲线并排（顶底对齐）→ 图注 → 两行标注”的稳定节奏；底部结论胶囊与面板左右对齐。4px 网格命中率 0.525、共享边比例 0.716，无重叠、无标签遮挡。
- **层级**：3 级字号（14 / 12 / 10.8）单调；主墨色 `#111827`、次墨色 `#334155`、语义色只给数据编码与结论；标题加粗、标注首行加粗、图注/轴标用次墨色，缩到 50% 仍能读出三段结构。
- **配色**：3 个语义色系（琥珀=传统、蓝=现有、绿=本文）+ 单色蓝热图色带；白底细墨边面板（`#1e293b` sw=1.2），无渐变底、无阴影、无大色块；chromatic=8、hueFamilies=3、色盲模拟无冲突。
- **留白**：coverage 0.807 / whitespace 0.193；面板内无孤立空白，标注与图注间距 12–16px，底部胶囊与面板间距 12px。
- **不足**：900px 宽下正文 10.8px（按双栏 504pt 约 6.0pt），处于顶会可读性下沿；热图只有定性模式，没有行列标签/色条；曲线为单序列且无 y 轴刻度；复杂度 `𝒪(n w)` 用空格代替 `\cdot`。

---

## 5. 引擎与流程 gap 清单（按对「一次出图过门禁」的影响排序）

1. **缺对比图自动布局容器**：三面板等宽 + 底部结论行 + 共享基线全靠手算坐标；`row/col/grid` 不支持“等宽面板 + 页脚槽 + 跨面板基线对齐”。geometry 的 alignment 咨询项又要求 4px 网格命中率 ≥0.5，而文字盒左右边由估算字宽决定，只能靠手调 x/y 碰运气。建议：新增 `compare`/`panel_row` 容器（等宽面板、统一内边距、可选 footer 行），并让 `geometry.mjs` 列出偏离网格的具体原子，便于一次对齐。
2. **`curve` 轴标签硬编码 10px 灰字且仅支持单序列**：`xlabel/ylabel` 固定 `theme.muted`、10px，直接拉低 `medianTextPctW` 并抬高 `grayTextPct`；本轮只能删掉 `xlabel/ylabel`，改用手工 `text` 画 “loss / steps”。同时缺 y 轴刻度、目标基线、多序列与图例、末点数值标注。建议：开放 `xlabel_size/color`、`ylabel_size/color`、`baseline=`、多序列 `series=`。
3. **`heatmap` 缺行列标签、色条与高亮**：只有底部 `labels`，没有行标签、轴标题、colorbar/图例、单格描边高亮；`pad` 默认 18 在无标签时多留一条空白（本轮显式 `pad=0`）。另外热图格以 `rgb()` 输出，style-audit 的 fills/hue 与 geometry 的 palette 统计完全看不到热图颜色。建议：`row_labels=`、`colorbar=1`、`highlight=[[r,c]]`、无标签时 `pad` 默认 0，并让审计统计热图色带。
4. **`vec` 能力偏窄**：`stroke=` 被忽略（硬编码 `theme.ink`），无格间隙、无单格高亮/描边、标签只能用斜体数学字体，也没有配套括号/刻度。本轮 token 行无法标出 (c) 的 sink token。建议：支持 `gap=`、`highlight=i`、`stroke=` 生效、`label_font=`，并让 geometry 统计 `vec` 的 `colors`。
5. **detail-audit 口径可被绕过**：手写 `.sema` 只把“带 `label` 的 `rect`”计为 textBox，普通 `text` 元素不计；同时 `math` 被算作微图。理论上 3 个 `math` + 3 个 `icon` + 大量 `text` 也能过门禁。建议：按文字原子数量/面积估算文字占比，并要求至少 2 种非 `math` 微图类型。
6. **缺 `pill`/`tag` 原子**：结论胶囊只能用 `rect + text` 拆开画（用 `rect label=` 会被计为 textBox）。建议新增 `tag`/`pill` 原子（自带文字居中、圆角、语义色），且不计入 textBox。
7. **审计阈值对常用墨色不友好**：style-audit 把 `#334155`（亮度 0.326）计为灰字；geometry 把 `#1e293b`（亮度 0.0216）计为 chromatic，导致“墨色描边 + 3 语义色”很容易超过 chromatic ≤8。建议：palette 统计排除近墨色（chroma < 0.18 且亮度 < 0.25），灰字阈值放宽到 ~0.36 或排除次墨色。
8. **新 worktree 首次 verify 缺构建产物**：`verify.mjs` 直接报 `Missing semagram.html ... Run "npm run build" first`，需要额外一步。建议 verify/compile 检测缺失时自动构建，或在 `doctor.mjs` 中提示。
9. **`verify --design` 未加 `--open` 时仍打印 “NOT delivery-ready: PowerPoint open test required”**：设计门禁已全过，但提示语容易被误读为失败。建议区分“design gate passed；PPTX open 未测”。
10. **无参考图时缺迭代助手**：`iterate.mjs --propose` 依赖 `--ref`，design 模式没有针对网格对齐、字号层级、配色的提案；本轮只能手动 compile → 看图 → 改坐标。建议增加 `iterate --design --propose grid|type|palette`。
11. **`math` 缺 `\cdot`/`\times`**：复杂度只能写 `\mathcal{O}(n w)`（空格），`n w` 间距略松。建议补 `\cdot`、`\times` 并收紧运算符间距。
12. **`style-audit.mjs` 独立运行时需显式传编译后 SVG** 才会执行颜色/字号/墨色检查；只传 `.sema` 时仅跑 DSL 级检查。建议在 CLI 帮助与文档中写明，或自动编译临时 SVG。

---

## 6. 复现命令

```bash
npm run build
node skills/semagram-figure/scripts/verify.mjs docs/validation/generation/conceptual_compare.sema \
  --design --strict --geometry --outdir .tmp_gen/conceptual_compare
node skills/semagram-figure/scripts/figure-audit.mjs docs/validation/generation/conceptual_compare.sema
node skills/semagram-figure/scripts/style-audit.mjs \
  docs/validation/generation/conceptual_compare.sema docs/validation/generation/conceptual_compare.svg
node bin/geometry.mjs docs/validation/generation/conceptual_compare.sema
node skills/semagram-figure/scripts/compile.mjs docs/validation/generation/conceptual_compare.sema \
  -o docs/validation/generation/conceptual_compare.svg --png .tmp_gen/conceptual_compare/conceptual_compare.png
```

---

## Round 7 polish（round 7 打磨）

### 改动摘要

- **文字颜色 9 → 3**：复杂度公式与底部结论胶囊文字统一为墨色 `#111827`，正文/次要标签用 `#334155`，徽章白字 `#ffffff`；语义色只保留在徽章填充、曲线、胶囊描边。style-audit `textColors=3`，告警清零。
- **token 行可读性**：`vec` 加 `labels="t1..t6"`，去掉上方冗余的 "tokens" 标签，token 行上移 4px；t1..t6 与 6×6 热图的行列对应更明确。
- **4px 网格 + `snap=4`**：所有面板/热图/曲线/vec/胶囊/文字 x/y 落在 4px 网格；徽章文字 `align=middle`（x 在网格）、"attention map" 与胶囊文字改 `align=start`（x 在网格），geometry `alignment` 从 0.525 提到 0.578，`nearAlign=0`。
- **数学排版**：复杂度改为 `\mathcal{O}(n \cdot w)` / `\mathcal{O}(n \cdot k)`（`\cdot` 引擎已支持），比空格分隔更规范。
- **配色/色盲**：去掉 `#92400e` / `#14532d` 两个胶囊文字色后，chromatic 从 5 降到 3（amber/blue/green），CVD 无冲突；`geometry.clean=true`。

### 最终门禁结果

命令：

```bash
node skills/semagram-figure/scripts/verify.mjs docs/validation/generation/conceptual_compare.sema \
  --design --strict --geometry --outdir .tmp_gen/conceptual_compare
```

结果：**VERIFY PASS**（`report.ok = true`）

| 步骤 | 结果 | 明细 |
| --- | --- | --- |
| compile | ok | `semagram; 900x300`，lint 0 告警 |
| pptx-audit | ok | `shapes=220 equations=3 fonts=Arial/Cambria Math` |
| detail-audit | ok | `micro=12 types=4 textBlocks=0 ratio=1.00` |
| style-audit | **ok（0 告警）** | `medianTextPctW=1.28`、`grayTextPct=5`、`inkStrokePct=78`、`fills=19`、`hueFamilies=3`、`typeSizes=5`、`textColors=3`、`strokeWidths=4`、`radii=3`、`nearAlign=0` |
| geometry | **ok（clean=true）** | `overlap=0 crossings=0 labels=0/0 contrast=5.02`；`whitespace=0.193`；`alignment within=0.578 shared=0.698`；`hierarchy [14,12,10.8] monotone`；`palette chromatic=3 neutral=4`；`colorblind=0`；advisory 全绿 |

### 看图迭代（3 轮）

1. **轮 1（配色与 token 行）**：文字颜色 9→3；`vec` 加 t1..t6 标签、去掉 "tokens" 标签；徽章/图注/胶囊文字对齐到 4px 网格；`snap=4`。结果：style-audit 0 告警、geometry clean。
2. **轮 2（2× 细节）**：1800×600 检查 t1..t6 在 28×16 格内不溢出、热图 6×6 与曲线无碰撞、胶囊文字居中；未发现碰撞。
3. **轮 3（数学排版）**：复杂度改为 `\mathcal{O}(n \cdot w)` / `\mathcal{O}(n \cdot k)`，2× 复核 `·` 清晰、右对齐不变；最终 `verify` PASS、geometry clean、style 0 告警。

### 本轮新增 gap

1. **`vec` 无格间隙/单格高亮**：token 行 6 格连成一条渐变条，t1..t6 靠标签区分；若要强调 sink token 或选中格，需要 `gap=` / `highlight=i`。本次用 `labels` 缓解。
2. **`style-audit` 独立运行需显式传编译后 SVG**：只传 `.sema` 时只跑 DSL 级检查，会误报 `STYLE ok`（本轮 `textColors=9` 只有传 SVG 才暴露）。建议 CLI 自动编译临时 SVG 或在帮助里写明。
3. **`curve` 单序列、无基线/刻度**：三面板的损失曲线只能单条；若要与 baseline 对比需并排画两条。建议 `series=` 与 `baseline=`。
4. **`heatmap` 无行列标签/色条**：6×6 热图只有底部标签；`xlabels/ylabels/colorbar` 已支持，但 96px 宽下 6 个标签会挤，且 `pad=0` 时 `xlabels` 会溢出。建议自适应标签密度或提供 `colorbar` 紧凑模式。
5. **`math` 的 `\cdot` 未写入 DSL_SPEC**：引擎已支持（`engine.js` 替换为 `·`），但文档符号表未列；建议补文档。
