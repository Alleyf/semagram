# conceptual_compare — 论文图风格重做（round 12）

任务：按顶会论文图风格重做 3 面板注意力上下文机制对比图（conceptual）：(a) Sliding Window → (b) Dense Global → (c) Learned Sparse。要求粉彩面板 + 深色标题文字（不要高饱和标题条）、大插图（80–140px）、示例输入输出（`chip_row` 真实 token、`dot_row` 注意力权重）、跨面板流程箭头 ≥2、虚线分隔、编号徽章、≤3 色系 + 1 警示色、4 级字号。

交付物：

- `docs/validation/generation/conceptual_compare.sema`（重写，1160×760，Arial + Cambria Math）
- `docs/validation/generation/conceptual_compare.svg`（63 KB）
- `docs/validation/generation/conceptual_compare_report.md`（本文件）

分支：`gen/conceptual_compare-r12`（基于 `feat/round-12`，含 round 12 新引擎能力）。

---

## 1. 最终门禁结果

```bash
node skills/semagram-figure/scripts/verify.mjs docs/validation/generation/conceptual_compare.sema \
  --design --strict --geometry --outdir .tmp_gen/conceptual_compare
```

结果：**VERIFY PASS**（`report.ok = true`；`NOT delivery-ready` 仅因未加 `--open` 做 PowerPoint 实测打开）。

| 步骤 | 结果 | 指标 |
| --- | --- | --- |
| compile | ok | `semagram; 1160x760`，lint 0 告警 |
| pptx-audit | ok | `shapes=516 equations=3 fonts=Arial/Cambria Math` |
| detail-audit | **PASS** | `micro=16 types=5 textBlocks=0 ratio=1.00 concrete=illustration/data/tokens/math` |
| style-audit | **ok（0 告警）** | 见下表 |
| geometry | **ok（clean=true）** | `overlap=0 crossings=0 labels=0/0 contrast=6.81`；advisory 全绿 |
| complexity | ok | `primitives=430 (rect=238 text=118 line=49 path=22 polyline=3) svg=63KB`；上限 1500/800/1536KB |

### style-audit（独立运行，`--json`）

```bash
node skills/semagram-figure/scripts/style-audit.mjs docs/validation/generation/conceptual_compare.sema
# STYLE ok
```

| 指标 | 值 | 说明 |
| --- | --- | --- |
| **warnings** | **0** | `ok (bands, panels, history, legend, ink, type, palette, dashboard, paper-style)` |
| **headerBars** | **0** | 无 `title_style=bar`、无高饱和标题条；面板用 `title_style=line` + 深色标题 |
| **cardGrid** | **0** | 无同尺寸圆角白卡阵列 |
| **whiteCards** | **0** | 面板内不铺白卡；热图白底为 `rx=0` 绘图区，不计白卡 |
| **flowArrows** | **5** | 2 条跨面板箭头（wider / sparser）+ 1 条总结平面虚线箭头（learned sparsity）+ 2 条坐标轴箭头 |
| **dashedZones** | **3** | 横向虚线分隔线 + 甜点区虚线框 + learned-sparsity 虚线箭头 |
| **stepBadges** | **3** | 3 个 `illustration kind=step_badge`（1/2/3） |
| **hues** | **hueFamilies=3 / saturatedHues=3** | 橙（a）/ 蓝（b）/ 绿（c）；警示色 `#e11d48` 只用于 cross/warn 图标 |
| **pastelArea / satArea / whiteArea** | 0.22 / 0.001 / 0.65 | 粉彩 0.22 在 0.15–0.35 目标内；高饱和 0.1% |
| **customIllustrations / icons / genericIcons** | 6 / 3 / 0.33 | 3 大插图 + 3 编号徽章；3 个 filled 图标；通用图标占比 0.33 |
| **placeholderTokens** | 0 | 无 `n1..n4`/`m1..m4`/`t1..t5` |
| **shadowDensity / rxUniformity** | 3 / 0.56 | 阴影只给 3 个面板；圆角 5 级（1.75/2/6/10/16） |
| **medianTextPctW** | 1.03%（阈值 1.0%） | 4 级字号 26/19/14/12；`typeSizes=5`（含 step_badge 内部 10.6px 文本） |
| **grayTextPct / inkStrokePct** | 0% / 84% | 正文墨色 + `#475569` 注释；结构描边以墨色为主 |
| **fills / textColors / strokeWidths / radii** | 21 / 3 / 4 / 5 | 色板收敛；文字仅 `#111827`/`#475569`/白（徽章内） |
| **prose / bands / dashed / blockArrows / nearAlign** | 0 / 0 / 1 / 0 / 0 | 全部名词短语；无全宽带；无粗渐变箭头；无近失对齐 |

### geometry（`bin/geometry.mjs`）

```bash
node bin/geometry.mjs docs/validation/generation/conceptual_compare.sema
# PASS  atoms=167 text=90 shapes=70 edges=0
# overlap=0 crossings=0 labelOcclusion=0/0 whitespace=0.435
# alignment: within 0.5px of 4px grid=0.863 sharedEdges=0.74
# hierarchy: sizes=[26, 19, 14, 12] monotone=true
# contrast: min=6.81 violations=0
# palette: chromatic=6 neutral=11 colorblind=0
# advisories: (none)
```

- 硬检查：overlap=0、labelOcclusion=0/0、contrast min=6.81（≥4.5）全部通过。
- 咨询项全部转绿：whitespace coverage=0.565（0.1–0.9）、alignment within=0.863 / sharedEdges=0.74、hierarchy 4 级单调（步长 1.368/1.357/1.167）、palette chromatic=6（≤8）、colorblind protanopia/deuteranopia 均 0 冲突。
- `geometry.clean = true`。

### figure-audit（独立运行）

```bash
node skills/semagram-figure/scripts/figure-audit.mjs docs/validation/generation/conceptual_compare.sema
# DETAIL PASS [semagram] micro=16 types=5 textBlocks=0 ratio=1.00 concrete=illustration/data/tokens/math
# blocks: text:39 rect:9 line:8 illustration:6 panel:3 chip_row:3 dot_row:3 heatmap:3 math:3 icon:3
```

- 机制微图 16 个 / 5 类：`heatmap`×3、`curve`×1、`illustration`×6（3 大插图 + 3 编号徽章）、`chip_row`×3、`dot_row`×3。
- 具体产物 4 类：`illustration` / `data`（heatmap+curve）/ `tokens`（chip_row+dot_row）/ `math`；`textBlocks=0`。

---

## 2. Retriever → Planner → Stylist → Visualizer → Critic

### 2.1 Retriever（同类顶会原图）

用 `read` 看了 `docs/gallery/` 的 8 张 conceptual 原图：A01、C01、C02、HD16、HD17、HD18、HD19、HD20。记录：

- **版式**：C02 三列 (a)(b)(c) 流程式对比（每列小流程 + 示例图 + 底部结论）；HD16 两列 (a)/(b) + 中央 LOES 框 + 大矩阵 + 编号层 `[3,4,6]`；C01 三行模型对比 + 右侧推理示例；HD20 顶部参考轨迹 + 编号 ①② + 虚线框 + 底部异步生成。
- **面板标题**：HD16/HD17/HD20 用深色标题文字（无标题条）；C02/HD18 用浅色列头；A01 是少数用彩色标题条的原图（9/45）。
- **色系**：HD16 仅蓝/绿/黄 3 色；C02 紫/橙/红/蓝但低饱和；HD20 黄/紫/绿低饱和 + 红叉警示。
- **流程箭头**：C02 列间粗箭头；HD16 编码器→矩阵→解码器纵向箭头；HD20 虚线箭头连接阶段。
- **虚线分隔**：HD20 虚线框分组；HD17 虚线框包住交互层。
- **编号徽章**：HD20 ①②；HD28 ①②③④。
- **示例输入/输出**：C02 狗照片 + DNA 序列；C01 推理问答截图；HD18 每格 input/context + GT target 小图；HD20 真实轨迹帧。
- **插图/3D**：HD16 梯形 encoder/decoder + 大矩阵；C02 手绘小人/圆柱；HD19 真实机械臂照片。

### 2.2 Planner（结构规划）

1. **画布**：1160×760（宽高比 1.53，落在 1.3–1.8；双栏宽）。
2. **版式**：流程式 3 面板，不等宽 308 / 328 / 380（左→右 (a)→(b)→(c)），间距 48px；面板 y=84..456（h=372）。
3. **主流程**：跨面板箭头 2 条（(a)→(b) `wider`，(b)→(c) `sparser`），位于注意力权重行高度 y=268；底部总结平面再加 1 条虚线箭头 `learned sparsity`（Dense → Ours）。
4. **虚线分隔**：y=472 横向虚线分隔主图与底部总结带；右下甜点区虚线框；learned-sparsity 虚线箭头。
5. **编号步骤**：3 个 `step_badge`（1/2/3）骑在面板左上边框上，标题左对齐。
6. **示例输入/输出**：每面板 8 个真实 token 芯片（`The, cat, sat, on, the, mat, it, saw`，查询 token `it` 用面板色浅底高亮）；`dot_row` 8 个注意力权重（真实数值，和为 1）；8×8 注意力热图；底部共享 3 序列验证损失曲线 + 上下文覆盖 vs 代价总结平面。
7. **主锚点**：3 张 140×140 热图（12.1%W × 18.4%H，满足 ≥10%W×18%H）；次锚点：3 张 88px 插图（7.6%W）、420×150 损失曲线、510×148 总结平面。
8. **色系**：3 主色系——橙 `#b45309`（a）、蓝 `#1d4ed8`（b）、绿 `#15803d`（c）+ 1 警示色 `#e11d48`（cross/warn 图标）；粉彩底 `#fff6df` / `#eaf4ff` / `#e9f8ee`；热图单色蓝阶 `#f1f5f9→#dbeafe→#60a5fa→#1d4ed8`。
9. **字号 4 级**：26（图标题）/ 19（面板标题、复杂度公式）/ 14（副标题、标签、结论、图标题）/ 12（芯片、权重、刻度、图例、注释）。
10. **质感**：3 面板软阴影；3 张多色矢量插图（network×2、search_tree×1）；3 张热图纹理；4 级描边（1.0/1.2/1.6/2.0/2.4）；5 级圆角（1.75 面板强调线/2 热图格/6 芯片/10 甜点区/16 面板）；无装饰性渐变。
11. **反仪表盘**：无标题条、无白卡网格、无等宽等高卡片阵列；面板内直接以粉彩底承载内容。
12. **科学叙事**：同一 8-token 输入、同一查询 token `it`；滑窗只看最近 3 个 token（漏掉 `cat`）；全局看所有 token（噪声 + O(n²)）；学习稀疏选中 `cat`/`mat`/`it`（长程 + O(n·k)）。

### 2.3 Stylist（12 条硬规则执行）

- 面板 `title_style=line`（顶部 3.5px 同色系强调线 + 深色标题 `#111827`），**未使用 `title_style=bar`**。
- 面板内不铺白卡；热图白底为 `rx=0` 绘图区（不计白卡）。
- 插图 88px（80–140 区间）；图标 `style=filled` 40px（36–44 区间）。
- 序列用 `chip_row` / `dot_row`，不手拼圆点/芯片；编号用 `step_badge`；箭头标签用 `line/path label=`。
- 文字只用 `#111827` / `#475569`（+ 徽章内白字），色盲安全（`#e11d48` 替代 `#be123c` 后 CVD 0 冲突）。

### 2.4 Visualizer

`.sema` 手写原生 DSL，167 个编译原子；`snap=4`；所有面板/热图/芯片/文字锚点落在 4px 网格（within=0.863）。

### 2.5 Critic（3 轮看图迭代）

见第 4 节。

---

## 3. 12 条硬规则自检表

| # | 硬规则 | 本图落实 | 证据 |
| --- | --- | --- | --- |
| 1 | 禁止高饱和标题条 | 3 面板均 `title_style=line`（3.5px 同色系强调线 + 深色标题 `#111827`）；无 `title_style=bar`、无宽短高饱和 rect | `headerBars=0` |
| 2 | 粉彩面板 + 深色标题文字 | 3 个粉彩面板 `#fff6df`/`#eaf4ff`/`#e9f8ee`，`rx=16`，`sw=1.6`；面板内不铺白卡 | `panels=3`、`saturatedPanels=0`、`whiteCards=0` |
| 3 | ≤3 色系 + 1 警示色 | 橙/蓝/绿 3 色系 + `#e11d48` 警示（cross/warn 图标）；高饱和只给数据点、图标、强调线 | `hueFamilies=3`、`saturatedHues=3`、`satArea=0.001` |
| 4 | 流程式布局，不是卡片网格 | 3 面板不等宽 308/328/380；2 条跨面板箭头 `wider`/`sparser` + 1 条总结平面虚线箭头；无等宽卡片阵列 | `flowArrows=5`、`cardGrid=0` |
| 5 | 虚线分隔分区 | y=472 横向虚线分隔线；右下甜点区虚线框；learned-sparsity 虚线箭头 | `dashedZones=3` |
| 6 | 编号步骤用圆形徽章 | 3 个 `step_badge`（1/2/3）骑在面板左上边框，标题左对齐 | `stepBadges=3` |
| 7 | 每图 ≥1 个示例输入/输出 | 每面板 8 个真实 token 芯片（查询 `it` 高亮）+ 8 个真实注意力权重 + 8×8 热图；底部损失曲线与总结平面 | `chip_row=3`、`dot_row=3`、`heatmap=3`、`curve=1` |
| 8 | 每图 ≥1 个手绘插图或 3D 块 | 3 张 88px 多色插图：network n=6（a）、network n=10（b）、search_tree depth=2 highlight=left（c） | `customIllustrations=6`（含 3 徽章） |
| 9 | 论文原术语与真实数据 | 真实 token 序列、真实权重（和为 1）、`\mathcal{O}(n \cdot w)` / `\mathcal{O}(n^{2})` / `\mathcal{O}(n \cdot k)`；无占位符 | `placeholderTokens=0`、`math=3` |
| 10 | 质感层次 | 描边 4 级（1.0/1.2/1.6/2.0/2.4）；圆角 5 级（1.75/2/6/10/16）；阴影 3 处（仅面板）；3 插图 + 3 热图纹理；无装饰性渐变 | `strokeWidths=4`、`radii=5`、`shadowDensity=3` |
| 11 | 信息密度 | 机制微图 16 个 / 5 类；主锚点 140×140（12.1%W×18.4%H）；次锚点 88px 插图、420px 曲线、510px 总结平面；非白覆盖 0.565 | `micro=16 types=5`、`whitespace=0.435` |
| 12 | 禁止仪表盘味 | 无标题条 + 无白卡 + 无等宽网格 + 无每卡一图标；流程箭头/虚线/徽章/示例/插图齐备 | `headerBars=0`、`cardGrid=0`、`whiteCards=0` |

---

## 4. 生成轮次与每轮改动

### 第 1 轮：按论文图语法重写（初稿）

- 画布 1160×760；3 个不等宽粉彩面板（308/328/380）；`panel title_style=line` + 深色标题；3 个 `step_badge` 骑在面板左上边框；3 张 88px 插图（network n=5 / network n=10 / search_tree）；每面板 `chip_row` 8 个真实 token（查询 `it` 浅色高亮）+ `dot_row` 8 个权重 + 8×8 热图 + 复杂度公式 + filled 图标结论；2 条跨面板箭头（wider / sparser）；y=472 虚线分隔；底部 3 序列损失曲线 + 上下文覆盖 vs 代价总结平面（3 点 + 甜点区虚线框）。
- 首轮审计：`style-audit` 1 告警 `radii=6`（面板强调线 rx=1.75、箭头标签 pill rx=4、热图格 rx=2、芯片 rx=6、甜点区 rx=10、面板 rx=16）；`geometry` advisory `colorblind=1`（`#15803d` vs `#be123c` 在 deuteranopia 下 ΔE=6.4）；`prose=1`（"Sparse selection · k links" 26 字符）。
- 目检：整体结构成立；network n=5 略空；警示色与绿色在色盲模拟下过近。

### 第 2 轮：审计清零 + 配色/细节修正

- 警示色 `#be123c` → `#e11d48`（与绿/橙/蓝在 protanopia/deuteranopia 下 ΔE 均 ≥10）。
- 两条跨面板箭头加 `label_rx=2`（与热图格/色条一致），`radii` 6 → **5**。
- (c) 副标题缩短为 "Sparse selection"（消除 prose）；(a) network n=5 → n=6（更饱满）。
- 结果：`style-audit` **0 告警**；`geometry` **clean=true**（colorblind=0）；`verify` PASS。
- 2× 渲染复核：芯片文字、权重标签、公式、图例无碰撞/溢出。

### 第 3 轮：总结平面叙事 + 标签避让

- (c) 副标题改为 "Sparse selection · k=3"（22 字符，仍不触发 prose）。
- 总结平面新增 Dense (b) → Ours (c) 的绿色虚线箭头 `learned sparsity`；"Ours (c)" 标签移到点右侧；标签 pill 改 `label_pos=left`，避免超出甜点区右边框。
- 结果：`style-audit` 0 告警、`geometry` clean、`verify` PASS；2× 复核标签 pill 完全落在虚线框内，无碰撞。
- 定稿。

---

## 5. 审美自评

- **第一眼**：白底 + 3 个粉彩面板 + 大热图/大插图，没有标题条与白卡网格；读起来是「三列对比 + 底部总结」的论文主图，而不是 SaaS 仪表盘。
- **叙事**：同一 8-token 输入与查询 `it` 贯穿三面板；权重行与热图行上下对应（第 7 行 = 查询 `it` 的权重）；(c) 热图用绿框标出长程单元 `it → cat`；底部损失曲线与「覆盖 vs 代价」平面把三面板收束成一句结论。
- **层级**：26/19/14/12 四级字号；面板标题 19 bold、公式 19、正文/结论 14、注释/刻度/芯片 12；缩到 50% 仍能读出三段结构与底部总结。
- **配色**：橙/蓝/绿 3 色系 + 玫红警示；粉彩底低饱和、高饱和只给数据点/图标/强调线；色盲安全；热图统一蓝阶保证横向可比。
- **质感**：3 张多色插图 + 3 张热图 + 3 处面板软阴影 + 4 级描边；没有装饰性渐变与多余圆角；整体干净、克制。
- **不足**：
  - 热图没有行列标签（8×8 下会挤），读者需通过权重行与查询 token 推断行列语义；
  - 损失曲线为示意数据（非真实实验），只承担概念对比；
  - 无 3D 块/照片（本图是概念对比，插图 + 热图已满足质感要求）；
  - `step_badge` 内部 10.6px 文本被 style-audit 计入 `typeSizes`（5 级而非 4 级），属引擎内部文本口径问题。

---

## 6. 引擎与流程 gap 清单

1. **`panel` 标题的 `pad` 同时控制 x/y**：想「编号徽章在标题左侧、标题不向下掉」只能把徽章骑在面板上边框；建议拆成 `title_pad_x` / `title_pad_y` 或 `title_x=`。
2. **`panel title_style=line` 的强调线 rx=1.75 被 style-audit 计入 `radii`**：引擎生成的形状不应算作者圆角选择；本轮靠箭头 `label_rx=2` 把 `radii` 从 6 降到 5。建议审计跳过引擎生成的强调线，或把 rx 归到 2。
3. **`step_badge` 内部 `<text>` 被 style-audit 计入字号**：`size=28` 时内部字号约 10.6px，使 `typeSizes` 从 4 变 5，并可能拉低中位字号；建议像 icon 一样跳过 illustration 内部文本，或只统计主字号。
4. **`chip_row` 单一文字色**：查询芯片只能换底色，不能换文字色（如深底白字）；也没有逐芯片描边色。建议支持 `text_colors=` 或 `active=`/`active_color=`。
5. **`dot_row` 权重只能靠标签**：`active=` 是二值高亮，不能按权重调圆点大小/深浅；建议支持 `values=` 映射半径或色阶，让「注意力权重」直接由圆点编码。
6. **`curve` 图例内嵌且易溢出**：`legend=1` 画在绘图区右上角，3 个长序列名会超出窄图；本轮改为手绘外部图例。建议支持 `legend_pos=bottom` 或外部图例。
7. **`curve` 的 `xlabel` 画在 `y+h+4`**：紧贴下一个元素时容易压线；建议把 `xlabel` 纳入 `h` 预算或提供 `xlabel_offset=`。
8. **`line/path label_bg` 默认 `label_rx=4`**：与芯片 rx=6、热图格 rx=2 不同，容易多出一个圆角值；建议默认 `label_rx=2` 或跟随全局圆角档位。
9. **`style-audit` 的 `flowArrows` 把坐标轴箭头也算作流程箭头**：总结平面的两条坐标轴（`line arrow=end`）被计入 `flowArrows`，指标可被图表轴「凑数」；建议只统计端点靠近面板边界/跨面板的箭头，或排除坐标轴。
10. **`style-audit` 的 `pastelArea` 只对 `rect/panel/zone` 做画家算法**：`heatmap`/`chip_row`/`dot_row`/`illustration` 不参与，导致审计粉彩面积（0.22）低于视觉粉彩面积；另外 `#e9f8ee` 的 chroma=0.059 刚好低于 pastel 阈值（>0.06），绿色面板被算作「既非粉彩也非白」。建议把 pastel 下限放宽到 0.05 或把新原子纳入面积估算。
11. **`geometry` 把 `#cbd5e1` 计为 chromatic**：max-min=22 ≥18 且相对亮度 0.66 <0.9，占掉 8 个 chromatic 名额之一；建议提高 chroma 阈值或把低彩浅灰视为中性。
12. **`style-audit` 的 `dots` 只统计 `dot`/`circle` 行**：`dot_row` 的圆点不参与图例检查；本轮 `dot_row` 自带标签所以无影响，但若用 `dot_row` 做无标签图例会被漏检。
13. **`verify --design` 仍打印 `NOT delivery-ready: PowerPoint open test required`**：设计门禁已全过，提示语易误读；建议区分「design gate passed；PPTX open 未测」。
14. **`figure-audit` 的 `concrete` 把 `math` 算作具体产物类别**：3 个公式即可凑一类；本轮真实具体产物是 `illustration`/`data`/`tokens`，建议把 `math` 降为辅助类别或要求 `asset/illustration/3D` 至少 1 个（已满足）。
15. **流程**：`verify` 全量约 17s（含 PPTX 导出），快速迭代用 `compile.mjs` + `style-audit.mjs` + `geometry.mjs`（约 2–3s/轮）更顺手；建议在 `SKILL.md` 明确这条快循环。

---

## 7. 复现命令

```bash
npm run build
node skills/semagram-figure/scripts/verify.mjs docs/validation/generation/conceptual_compare.sema \
  --design --strict --geometry --outdir .tmp_gen/conceptual_compare
node skills/semagram-figure/scripts/style-audit.mjs docs/validation/generation/conceptual_compare.sema
node skills/semagram-figure/scripts/figure-audit.mjs docs/validation/generation/conceptual_compare.sema
node bin/geometry.mjs docs/validation/generation/conceptual_compare.sema
node skills/semagram-figure/scripts/compile.mjs docs/validation/generation/conceptual_compare.sema \
  -o docs/validation/generation/conceptual_compare.svg --png .tmp_gen/conceptual_compare/conceptual_compare.png
```
