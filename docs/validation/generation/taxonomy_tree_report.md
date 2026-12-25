# taxonomy_tree — 从文字描述生成顶会级分类树图（round 7）

## 1. 任务与交付

- 描述：三层分类树（taxonomy）图：根节点 → 3 个分支（每个分支一个彩色圆角标签 + 代表图标）→ 每个分支 3–4 个叶子（小圆角框 + 一行名词短语），分支右侧配一个横向条形图（`bars dir=h`）显示各分支方法数量；双栏宽（约 900×320）。
- 路径：不看任何参考图，直接用 Semagram 原生 DSL 手写 `.sema`（未走 `mechanism.mjs` spec；原因见 gap #5）。
- 主题：Parameter-Efficient Fine-Tuning（PEFT）分类树，3 个分支 / 11 个代表方法：
  - **Adapter-based**（蓝，`tools` 图标）：Bottleneck、Parallel、AdapterFusion、Compacter（4）
  - **Prompt-based**（琥珀，`chat` 图标）：Prompt tuning、Prefix tuning、P-tuning v2（3）
  - **Low-rank updates**（青绿，`link` 图标）：LoRA、AdaLoRA、QLoRA、DoRA（4）
  - 右侧 `bars dir=h`：Adapter 4、Prompt 3、Low-rank 4；底部 `n_k` 与 `N = n_1 + n_2 + n_3 = 11`。
- 交付：
  - `docs/validation/generation/taxonomy_tree.sema`
  - `docs/validation/generation/taxonomy_tree.svg`（900×320，Arial + Cambria Math，纯矢量）
  - `docs/validation/generation/taxonomy_tree_report.md`（本文件）
- 分支：`gen/taxonomy_tree-r6`（基于 `feat/round-7`）。

## 2. 最终门禁结果

命令：

```bash
node skills/semagram-figure/scripts/verify.mjs docs/validation/generation/taxonomy_tree.sema \
  --design --strict --geometry --outdir .tmp_gen/taxonomy_tree
```

结果：**VERIFY PASS**（`report.ok = true`，`strict = true`，`mode = full`）

| 步骤 | 结果 | 明细 |
| --- | --- | --- |
| compile | ok | `semagram; 900x320`，lint 0 告警 |
| pptx-audit | ok | `shapes=57 equations=2 fonts=Arial/Cambria Math` |
| review | skip | 无 `--ref`（design 模式） |
| detail-audit | ok | `micro=7 types=3 textBlocks=0 ratio=1.00` |
| style-audit | advisory ok | `ok (bands, panels, history, legend, ink, type, palette)` |
| geometry | ok | `overlap=0 crossings=0 labels=0/0 contrast=5.02`；**无 advisory** |

说明：`verify` 末尾提示 `NOT delivery-ready: PowerPoint open test required`，因为任务指定的门禁命令未带 `--open`；本次交付以 `--design --strict --geometry` 全通过为准，未做 PowerPoint 实开测试（与 `pipeline_rag` 一致）。

### 2.1 figure-audit（独立运行）

```text
DETAIL PASS [semagram] micro=7 types=3 textBlocks=0 ratio=1.00  taxonomy_tree.sema
  blocks: text:18 rect:16 icon:4 math:2 path:1 bars:1
```

- 微图 7 个（≥6）：`icon` 4（根 `cpu` + 分支 `tools`/`chat`/`link`）、`bars` 1、`math` 2（`n_k`、`N = n_1 + n_2 + n_3 = 11`）；类型 3 种（≥3）。
- 带文字 `rect`（textBoxes）= 0：所有文字均用独立 `text`/`math`，没有用带 `label=` 的 `rect` 堆说明框。
- 占比 `micro/(micro+card) = 1.00`（≥0.4）。

### 2.2 style-audit（独立运行）

```text
STYLE ok
```

| 指标 | 值 | 阈值/说明 |
| --- | --- | --- |
| bands（全宽带） | 0 | ≤3 |
| panels（大色块圆角面板） | 0 | 0 |
| dashed（虚线容器） | 0 | ≤6 |
| blockArrows | 0 | ≤4 |
| prose（解释句） | 0 | ≤2 |
| dots | 0 | <6，无需图例 |
| medianTextPctW | 1.33% | ≥1.15% |
| grayTextPct | 11% | ≤18%（含 4 个白字标签，见 gap #7） |
| inkStrokePct | 100% | ≥40% |
| fills | 18 | ≤60（含 `<defs>` marker 颜色，见 gap #6） |
| hueFamilies | 4 | ≤4（实际语义色系 3 个 + marker 噪声） |
| typeSizes | 4 | ≤7（16 / 12 / 10 / 数学下标 7.68） |
| textColors | 4 | ≤5（`#0f172a` / `#ffffff` / `#111827` / `#334155`） |
| strokeWidths | 6 | ≤6（0.6 / 1.2 / 1.4 / 1.7 / 1.8 / 2，其中 1.7/2 来自图标内部） |
| radii | 4 | ≤5（2 / 6 / 10 / 16） |
| nearAlign | 0 | ≤12 |

### 2.3 geometry（L1 硬门 + advisory）

- 硬门：`overlap=0`、`crossings=0`、`labels=0/0`、`contrast` 检查 20 条文字，最小对比度 **5.02**（≥4.5），0 违例。
- `pass=true`、`clean=true`：**全部 advisory 通过**。
  - 留白：`coverage=0.329`，`whitespace=0.671`（0.1–0.9）。
  - 对齐：`withinTolerance=0.685`（≥0.5）、`sharedEdgeFraction=0.625`（≥0.3）、`medianDeviation=0`、`maxDeviation=1.83`、`sharedLines=30`。
  - 层级：字号 `[16, 12]`，步长 `[1.333]`，`monotone=true`。
  - 配色：`chromatic=6`（≤8）、`neutral=5`。
  - 色盲：protanopia 0 对、deuteranopia 0 对。

## 3. 生成过程与轮次

共 **4 轮**（首稿 + 3 轮修正/精修），首稿编译成功但 `verify` 因 `tokens` 无原生几何被拦；第 1 轮后即通过全部门禁，第 2–3 轮用于布局/网格/审美打磨。

### 轮 0：读规范 → 首稿

- 先读 `skills/semagram-figure/SKILL.md`、`docs/DSL_SPEC.md`、`docs/ATOM_CATALOG.md`、`docs/REPLICATION_PLAYBOOK.md`、`references/design-taste.md`，并核对 `figure-audit.mjs` 的 `RICH_DSL`、`style-audit.mjs`、`src/core/geometry.mjs` 与 `bin/geometry.mjs` 的硬门/阈值。
- 直接手写 900×320 DSL：
  - 根节点：`#1e293b` 圆角块 120×56 + 白色 `cpu` 图标 + “PEFT”。
  - 3 个分支：饱和色胶囊 140×32（蓝 `#1d4ed8` / 琥珀 `#b45309` / 青绿 `#0f766e`）+ 白色图标（`gear` / `chat` / `sync`）+ 白色粗体标签。
  - 叶子：用 round 7 新 `tokens` 原子画 11 个 84×24 芯片（蓝/琥珀/青绿粉彩填充 + 墨色描边）。
  - 右侧：白色圆角面板 + `bars dir=h`（4/3/4）+ `n_k` + `N = \sum_{k=1}^{3} n_k = 11`。
- 首轮 `compile.mjs --png` 成功；`verify --design --strict --geometry` 在 compile 步骤失败：
  `L21/L27/L33 tokens: no native geometry`（`tokens` 没有 PPTX 原生几何，见 gap #1）。
- 同时检查 SVG 发现 `\sum_{k=1}^{3}` 在 SVG 中把 `^{3}` 渲染成字面 `^ { 3 }`（SVG 数学渲染器只处理 `\sum_{...}` 下标，见 gap #2）。

### 轮 1：解除阻塞 + 统一线宽/图标

- 把 3 行 `tokens` 换成 11 组 `rect` + `text` 叶子芯片（原生 PPTX 几何、geometry 可检查文字对比度/重叠）。
- 公式改为 `N = n_1 + n_2 + n_3 = 11`，SVG 与 OMML 均正确渲染。
- 首轮 `style-audit` 报 `strokeWidths=10`：4 个图标的内部描边宽度（1.6/1.7/1.8/2/2.6）被计入全图线宽种类。改用 `cpu`（2/1.8）、`tools`（1.8/2）、`chat`（1.7）、`link`（1.8），并把自身线宽统一为 1.2/1.4/1.8，使并集降到 6 种（0.6/1.2/1.4/1.7/1.8/2）。
- 复核：**VERIFY PASS**（`micro=7 types=3 textBlocks=0 ratio=1.00`，style ok，geometry 硬门全过，contrast 5.02）。
- 看 900×320 PNG：内容偏上（底部留白 64px），geometry `alignment` advisory 未过（`withinTolerance=0.482`）。

### 轮 2：纵向布局 + 4px 网格

- 标题/副标题下移到 y=36/56；分支行距 80→88px（中心 y=92/180/268）；根节点 120×64（y=148..212），与中间分支同中心 y=180；胶囊 140×32（y=76/164/252）；叶子 84×24（y=80/168/256）；图表面板 184×208（x=696, y=76..284）；`bars` 172×120（x=704, y=108）。
- 所有矩形/路径/`bars` 边线吸附到 4px 网格；文字基线取 4 的倍数（96/184/272、196、244、268）。
- 复核：**VERIFY PASS**；geometry `withinTolerance` 0.482→**0.685**，`sharedEdgeFraction=0.625`，**全部 advisory 通过**；style-audit 仍 0 告警。
- 看 2× PNG 与局部裁图：整体平衡，底部留白 36px、顶部 20px。

### 轮 3：审美收尾

- 2× 裁图检查发现第三个胶囊 “Low-rank” 右侧空 53px，改为 “Low-rank updates”（12px bold 宽 93.2px，胶囊内宽 104px，右侧留 10.8px）；条形图标签仍用短名 “Low-rank” 以适配 `bars dir=h` 固定 46px 标签槽。
- 复核：**VERIFY PASS**；`figure-audit` PASS；`style-audit` ok；`geometry` `pass=true, clean=true`。
- 生成最终 `docs/validation/generation/taxonomy_tree.svg`。

## 4. 审美自评

- **排版**：左根节点（y=180）→ 正交主干（x=160，16px 短枝）→ 3 行分支（88px 行距）→ 4 列叶子网格（84×24，8px 间距）→ 右侧图表面板（与内容上下沿 76/284 对齐）。所有形状边线落在 4px 网格；胶囊/叶子/图表标题共享基线 y=96/184/272；根节点与中间分支同中心线。整体左到右阅读路径清晰，无交叉、无遮挡。
- **层级**：16px 粗体标题 → 12px 分支/叶子/图表标题/公式 → 10px 条形图标签与数值；三级字号（style-audit 计 4 种，含数学下标 7.68）；中位字号 1.33%W；全图 0 条解释句，只用名词短语。
- **配色**：3 个语义色系（蓝=Adapter、琥珀=Prompt、青绿=Low-rank）+ 墨色 `#1e293b`/`#334155`；叶子用粉彩填充（`#dbeafe`/`#fef3c7`/`#ccfbf1`）+ 墨色描边，分支胶囊与条形用饱和色编码类别/数据；墨色描边占比 100%；6 个彩色；色盲模拟 0 碰撞；最小对比度 5.02（白字 on `#b45309`）。
- **留白**：覆盖率 0.329、留白 0.671；上 20px / 下 36px / 左 24px / 右 20px；图表面板底部 13px 内边距；无全宽带、无大色块面板、无虚线容器、无装饰分隔线。
- **不足**：① 叶子 “AdapterFusion” 在 84px 芯片内偏紧（文字 73.4px，左右各约 5px）；② 图表面板是白底墨边圆角卡片，略偏“卡片感”，但作为图表容器可接受；③ `n_k` 标签较小且孤立；④ 3 叶子的 Prompt 分支在第 4 列留空，树形自然但视觉略不对称；⑤ 根节点 16px 图标相对 120×64 根块偏小；⑥ `tools` 图标在 1× 下内部线条偏细。

## 5. 引擎与流程 gap 清单（按对“一次出图过门禁”的影响排序）

1. **`tokens` 原子缺原生 PPTX 几何（直接阻断 compile）**：`verify` 全量编译时 `tokens` 报 `no native geometry`，导致任何使用 round 7 新 `tokens` 的交付图无法过门；同时 `tokens` 不在 `figure-audit.mjs` 的 `RICH_DSL` 中，`bin/geometry.mjs` 的 `dslAtoms` 也只把 `tokens` 记成第一个芯片的盒子、不产出文字 run。建议：在 `exportNativePptx` 的 `drawFragment` 中为 `tokens` 补原生几何（逐芯片 rect + text）；把 `tokens` 加入 `RICH_DSL`；`dslAtoms` 按 `items` 展开每个芯片的 box 与文字 run（对比度/重叠/对齐才能被检查）。
2. **SVG 数学 `\sum_{...}^{...}` 上标未解析**：`\sum_{k=1}^{3}` 在 SVG 中渲染为 `∑` + 下标 `k=1` + 字面 `^{3}`（OMML 正常）。本次只能改写为 `N = n_1 + n_2 + n_3 = 11`。建议：在 SVG 数学渲染的 `\sum`/`\prod` 分支中，解析下标后的可选 `^{...}` 并叠放在 `∑` 上方（与 OMML 的 `m:sup` 对齐），补测试。
3. **`style-audit` 把图标内部描边宽度计入全图线宽**：4 个图标各自带 1.6–2.6 的内部 `stroke-width`，使 `strokeWidths=10` 告警，即使图本身只有 5 种线宽；本次被迫挑选内部线宽与自身线宽重叠的图标（`cpu`/`tools`/`chat`/`link`）并把自身线宽改成 1.2/1.4/1.8 才压到 6。建议：`style-audit` 统计 `stroke-width` 时跳过 `icon` 生成的 `<g>` 内部（或只统计顶层图元），或给 `icon` 增加 `mono=1` 统一内部线宽。
4. **`detail-audit` 的 `RICH_DSL` 不含 `tokens` 与树/分类图元**：分类树的核心（叶子芯片）用 `rect`+`text` 画时不计入微图，本次只能靠 4 个 `icon` + 1 个 `bars` + 2 个 `math` 凑到 `micro=7/types=3`；若描述里没有图标或条形图，纯分类树会因 `micro<6` 被拒。建议：把 `tokens` 和 `tree`/`taxonomy`（或带 `role=leaf` 的芯片）纳入 `RICH_DSL`，并在文档中说明分类树可用 `icon`+`bars`+`math` 承载机制微图。
5. **缺自动布局/树容器；geometry 对齐把文字盒底边计入网格**：手写树仍需手工坐标与正交 `path`；`snap=4` 只吸附几何坐标，12px 文字的盒底边 `y+3` 仍偏离 4px 网格，导致 `alignment` advisory 需要手工调基线。建议：增加 `tree`/`taxonomy` 布局容器（root + branches + leaves + 可选 side chart）或 `connector` 原子；`geometry` 对齐检查忽略字体度量产生的文字盒底边（或按基线/字号吸附）。
6. **`style-audit` 扫描 `<defs>` 里的 marker 颜色**：SVG 为所有主题色预生成箭头 marker（`#f59e0b`/`#dc2626`/`#7c3aed` 等），被计入 `fills=18` 与 `hueFamilies=4`，而图实际只用 3 个色系。建议：`style-audit` 跳过 `<defs>`，或只统计被引用的 marker。
7. **`style-audit` 把白字计为灰字**：`grayTextPct` 用“亮度 >0.32 且 chroma <0.16”判灰，白色文字（on 饱和胶囊/深色根节点）被计入；本次 4/25=11% 侥幸低于 18%，若根节点用两行白字就会超线。建议：排除位于饱和/深色填充上的近白文字，或按实际背景对比度判定。
8. **`bars dir=h` 标签槽固定 46px、缺绘图区几何与数值颜色控制**：类别标签右对齐在 `hox-5`，长标签（如 “Low-rank updates”）会溢出面板；本次只能让胶囊写全名、条形图写短名。建议：增加 `label_w=`（或按最长标签自动算槽宽）、`value_color=`、`axis_color=`，并在 IR 中暴露绘图区坐标（延续 `pipeline_rag` 的 gap #6）。
9. **`iterate.mjs` 必须带 `--ref`**：纯描述生成没有参考图，无法使用 `--propose align/palette/remove` 做自动精修；本次只能手工看 PNG 迭代。建议：增加无参考的 `--design` 模式，按 geometry/style 审计提出对齐、对比度、间距、字号层级修正，而不是像素 diff。
10. **`icon` 内部硬编码填充与固定 24×24 线宽**：如 `gear` 中心固定 `#e2e8f0`，在饱和胶囊上不随 `color` 变化；内部线宽也不受控。建议：`icon` 增加 `mono=1`（全部用 `color` 描边、无硬编码填充）或 `fill=none`，并统一内部线宽。
11. **`bars` 内部文字不在 geometry atoms 中**：条形图的类别标签/数值不参与对比度与重叠检查（本次靠人工看 2× 裁图确认）。建议：`dslAtoms` 为 `bars` 产出内部文字 run 与绘图区 box。
12. **Windows 上 `verify` 未带 `--open` 时始终 `NOT delivery-ready`**：任务门禁命令不含 `--open`，但 `deliveryReady` 仍为 false（仅此一条 blocker）。建议：对不交付 PPTX 的纯 SVG/描述生成任务提供 `--no-open` 或文档化的交付口径，避免与 `report.ok=true` 混淆。

## 6. 结论

- 从纯文字描述出发，**第 1 轮修正后即通过 `verify --design --strict --geometry` 全部门禁**；4 轮后 `micro=7 / types=3 / textBlocks=0 / ratio=1.00`，`style-audit` 0 告警，`geometry` `pass=true, clean=true`（硬门 + 全部 advisory 通过，最小对比度 5.02）。
- 未下调任何阈值，未伪造指标；`tokens` 因缺原生 PPTX 几何未进入最终交付（已改用 `rect`+`text` 叶子并在 gap #1 记录）；`iterate` 因必须带 `--ref` 未运行（gap #9）；未做 PowerPoint `--open` 实开测试。
