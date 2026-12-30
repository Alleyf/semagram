# architecture_transformer — Transformer 架构 Method Figure（round 14）

## 1. 任务与交付

- 描述：Transformer 架构主图（method / architecture）。按 round 14「顶会论文的方法架构图（Method Figure）」重做：**删掉** `code`（attention.py）、`table`（Transformer-base 配置表）、`curve`（Training loss）；**修掉** `Input & Embedding` 标题冲出面板、标题下划线贴字、`softmax(QK^T/√d_k)V` 排版偏挤、右侧被代码块/配置表挤占；保留并放大核心计算图（token 序列、embedding 矩阵、positional encoding 波形、residual stream 旁路、Multi-Head Attention + 6×6 非对角注意力热图、FFN、Add & Norm、logits、∇L 外轨虚线反馈、阶段分隔虚线）。
- 路径：PaperBanana 式 Retriever → Planner → Stylist → Visualizer → Critic。先看 4 张同类顶会原图（A02 / A03 / HD01 / HD05），再按 `docs/GENERATION_GAP_ANALYSIS_R14.md`、`docs/STYLE_GUIDE.md` §0（第 1–28 条）与 `docs/TOP_CONFERENCE_ANATOMY.md` 重写 `.sema`。
- 交付：
  - `docs/validation/generation/architecture_transformer.sema`（1160×740，`figure=method`；1 个浅蓝核心面板 + 2 个白底细边阶段区）
  - `docs/validation/generation/architecture_transformer.svg`（1160×740，Arial + Times 数学字体，纯矢量，51 KB）
  - `docs/validation/generation/architecture_transformer_report.md`（本文件）
- 分支：`gen/architecture_transformer-r14`（基于 `feat/round-13`，含 round 14 审计检查与 `canvas figure=method|data`）。

## 2. 最终门禁结果

### 2.1 verify（`--design --strict --geometry`）

```bash
node skills/semagram-figure/scripts/verify.mjs docs/validation/generation/architecture_transformer.sema \
  --design --strict --geometry --outdir .tmp_gen/architecture_transformer
```

结果：**VERIFY PASS**（`report.ok = true`）

| 步骤 | 结果 | 明细 |
| --- | --- | --- |
| compile | ok | `semagram; 1160x740`，`--lint` 0 告警 |
| pptx-audit | ok | `shapes=275 equations=15 fonts=Arial/Cambria Math` |
| review | skip | 无 `--ref`（design 模式） |
| detail-audit | ok | `micro=15 types=9 textBlocks=0 ratio=1.00 concrete=illustration/threeD/data/tokens/math` |
| style-audit | advisory ok | `ok (bands, panels, history, legend, ink, type, palette, dashboard, paper-style, round13)`，0 告警 |
| geometry | ok | `overlap=0 crossings=0 labels=0/0 contrast=6.29`；advisory 全部通过（obstacles / whitespace / alignment / hierarchy / palette / colorblind） |
| complexity | ok | `primitives=323 (text=148 rect=99 line=41 path=26 polygon=9) svg=51KB`；上限 1500/800/1536KB |

说明：`verify` 末尾仍提示 `NOT delivery-ready: PowerPoint open test required`（Windows 上未带 `--open` 的已知 blocker，与 round 12/13 相同）；本次以任务指定的 `--design --strict --geometry` 全通过为准，未做 PowerPoint 实开测试。

### 2.2 style-audit（独立运行，含 round 13 / 13b / 13c / 14 全部指标）

```bash
node skills/semagram-figure/scripts/style-audit.mjs docs/validation/generation/architecture_transformer.sema
# STYLE ok
```

| 指标 | 值 | 阈值/说明 |
| --- | --- | --- |
| **figureKind** | `method` | 默认 method；禁止 code / 结果表 / 超参表 / loss 曲线 |
| **codeBlocks** | **0** | 无 `code` / `code_window` |
| **resultTables** | **0** | 无 `table`（结果表/超参表已删） |
| **lossCurves** | **0** | 无 `curve`（Training loss 已删） |
| **cartoonIcons** | **0** | 无 robot/book/photo_frame/code_window/database/server/cloud/brain 等具象卡通插图 |
| **panelArea** | **0.34** | ≤0.35（仅核心面板 456×632 = 33.6% 画布；两侧为白底细边 `rect`） |
| **overflow** | **0** | 无文字/组件冲出面板边界 |
| **dupContent** | **0** | 无重复短 `chip_row`（token 序列 6 项为 One-Example-Through-All 豁免；Q/K/V 只出现一次） |
| **tightSymbols** | **0** | 关系符号两侧留空格；`QK^T` 避开 `\top` 子串误报 |
| **thickStrokes** | **0.03** | ≤0.20（结构描边 0.8px，流程箭头 1.2px；仅 1 处 >1.2px） |
| **figureTitle** | **0** | 图内无大标题（阶段标题 22px，≤1.3× 正文 17px） |
| **subtitle** | **0** | 无副标题/说明句 |
| **venueBadge** | **0** | 无会议/年份/右上角元信息 |
| **panelShadow** | **0** | 核心面板 `style=paper`（无描边、rx=0、无阴影）；白底区 `rect` 无阴影 |
| **panelRxUniform** | **0** | 仅 1 个 `panel`（rx=0）；白底区 rx=8；模块 rx=4 |
| **iconTiles** | **0** | 无 `icon` 原子，无 duotone/filled 贴片 |
| **genericLabels** | **0** | 无 `Dataset 1/2/3`、`Baseline A/B/C`、`d1/d2/d3` 等占位标签 |
| **textScale** | **1.47%W** | ≥1.4（中位 17px / 1160px） |
| **mediaArtifacts** | **3** | ≥2（注意力 `heatmap` + 图例 `heatmap` + next-token `bars`） |
| **nativeCode** | **0** | 无 `[native code]` / `function …(` 泄漏 |
| **pseudoMath** | **0** | 公式全部用 `math` 原子（15 个），文本/标签无伪 LaTeX |
| **disclaimers** | **0** | 图内无「示意/非真实/illustrative」等免责批注 |
| **aspectRatio** | **1.57** | ≤2.4（1160×740，落在 1.3–2.3） |
| **equalPanels** | **0** | 仅 1 个 `panel`；阶段区宽 256 / 456 / 352 不等宽 |
| **mathLeak** | **0** | 编译后 SVG 无字面反斜杠（`\sum_{t}` 带花括号、`\top` 已换 `^T`） |
| headerBars | 0 | 面板无标题条；阶段标题为手写深色文字 + 细下划线 |
| cardGrid | 1 | <5（左 256×632、右 352×632 不同尺寸） |
| whiteCards | 2 | ≤2（左右两个白底阶段区；核心面板为浅蓝 `panel`） |
| flowArrows | 10 | ≥2（跨阶段 X / H 箭头 + 外轨反馈 + 右区梯度连接等） |
| dashedZones | 9 | ≥1（2 条阶段分隔竖虚线、2 条区内分隔虚线、反馈虚线、梯度连接虚线、图例虚线等） |
| stepBadges | 3 | ≥2（①②③ 三个 `step_badge`，r=10.43，深灰 `#334155` 底白字） |
| pastelArea | 0.19 | ≤0.45（仅核心面板 `#eaf2fd` 计入粉彩） |
| satArea | 0 | ≤0.10（高饱和只在数据/焦点） |
| whiteArea | 0.81 | 白底为主，留白 18.3% |
| shadowDensity | 0 | ≤12（`box3d shadow=0`，全图无阴影） |
| rxUniformity | 0 | ≤0.8（rx 0 / 4 / 8 三级） |
| dots | 5 | <6（2 个 `+` 圆 + 3 个残差节点圆） |
| prose | 0 | 无解释句 |
| bands / dashed / blockArrows | 0 / 0 / 0 | 均通过 |
| placeholderTokens | 0 | 无 `n1..n4` 等占位符 |
| genericIcons | 0 | 无通用图标 |
| assets / customIllustrations / icons / threeD | 0 / 4 / 0 / 2 | 插图 4（3 个 step_badge + 1 个 network 节点图），3D 2（`slab` 嵌入张量 + `box3d` ×6 layers） |
| medianTextPctW | 1.29% | ≥1.0%（1160px 双栏阈值；SVG 级中位含 12px 热图标签与 15px 注释） |
| grayTextPct | 0% | ≤18% |
| inkStrokePct | 76% | ≥40% |
| fills | 29 | ≤60 |
| hueFamilies / saturatedHues | 3 / 3 | ≤4 / ≤4（蓝 / 琥珀 / 红；slate 为中性） |
| typeSizes | 5 | ≤7（22 / 19 / 17 / 15 / 12） |
| textColors | 5 | ≤5（`#111827` / `#475569` / `#92400e` / `#be123c` / `#ffffff`） |
| strokeWidths | 4 | ≤6（0.75 / 0.8 / 0.95 / 1.2；0.75/0.95 来自 slab/vec 内部） |
| radii | 3 | ≤5（0 / 4 / 8） |
| nearAlign | 0 | ≤12（全部坐标落在 4px 网格） |
| panels / saturatedPanels | 0 / 0 | 核心面板 rx=0，不计入大圆角面板 |

### 2.3 geometry（L1 硬门 + advisory）

- 硬门：`overlap=0`、`crossings=0`、`labels=0/0`、`contrast` 最小 **6.29**（51 项检查，≥4.5），0 违例。
- advisory：`obstacles=true`（0 障碍）、`whitespace=true`（`coverage=0.817`、`whitespace=0.183`，落在 15%–20% 目标内）、`alignment=true`（`withinTolerance=0.946`、`medianDeviation=0`、`maxDeviation=2`、`sharedLines=42`、`sharedEdgeFraction=0.625`）、`hierarchy=true`（`sizes=[22,19,17,15]`、`steps=[1.158,1.118,1.133]`、`monotone=true`）、`palette=true`（`chromatic=8`）、`colorblind=true`（protanopia 0 对、deuteranopia 0 对）。
- 计数：`atoms=92`、`text=51`、`shapes=33`、`edges=0`、`labels=0`（`edges=0` 是引擎口径：DSL 手写 `line/path` 箭头未进入 geometry 的 edge 提取，见 §6 gap 3；已人工逐条核对箭头不穿文字/子框）。

### 2.4 figure-audit / lint（独立运行）

```text
DETAIL PASS [semagram] micro=15 types=9 textBlocks=0 ratio=1.00 concrete=illustration/threeD/data/tokens/math
  blocks: text:27 line:24 math:15 rect:6 circle:5 illustration:4 chip_row:2 vec:2 heatmap:2 path:2
Lint: 0 warnings
```

## 3. round 14 硬规则自检表

| # | 硬规则 | 本图落实 | 证据 |
| --- | --- | --- | --- |
| 21 | 主图只讲方法与创新，不做实验看板 | 删除 `code`（attention.py）、`table`（Transformer-base 配置表）、`curve`（Training loss）；主图只保留数据流：tokens → embedding + PE → residual stream → MHA（6×6 注意力）→ Add & Norm → FFN → Add & Norm → hidden states → logits → next-token distribution → ∇L 反馈；训练目标只留一行公式 `\mathcal{L} = -\sum_t \log p(y_t \mid y_{<t})` | `figureKind=method`、`codeBlocks=0`、`resultTables=0`、`lossCurves=0`；目检 |
| 22 | 去卡通化 | 无 robot/book/photo_frame/code_window/database/server/cloud/brain 等；只用 `step_badge` 编号圆、`network` 节点-边图、`slab`/`box3d` 张量立方体、`heatmap`/`bars`/`vec`/`wave` 真实数据微图 | `cartoonIcons=0`、`icons=0`、`customIllustrations=4`、`threeD=2`；目检 |
| 23 | 极细描边 | 结构描边 0.8px（`#475569` 模块 / `#cbd5e1` 白底区 / `#94a3b8` 分隔线），流程箭头 1.2px；无粗黑描边大面积使用；模块/胶囊用浅色填充 + 细边 | `thickStrokes=0.03`（≤0.2）、`strokeWidths=4`、`inkStrokePct=76%`；目检 |
| 24 | 计算图表达力，不靠大色块分区 | 白底画布 + 1 个浅蓝核心面板（33.6% 画布）+ 2 个白底细边阶段区；用 token 芯片、2.5D embedding slab、PE 波形、6×6 注意力热图、hidden/logits 向量条、next-token 分布条、残差竖轨、外轨虚线反馈表达机制；留白 18.3% | `panelArea=0.34`、`whitespace=0.183`、`pastelArea=0.19`、`whiteArea=0.81`；目检 |
| 25 | 零溢出 | 所有文字/组件均在所在容器内；阶段标题与下划线间距约 5.3px（基线 60、下划线 y=70、22px Arial 降部约 4.7px）；面板内边距 ≥12px；底部图例距画布下边缘 24px | `overflow=0`；目检；geometry 无越界 |
| 26 | 不重复内容 | 同一组短 `chip_row` 不重复；Q/K/V 只出现一次；token 序列 6 项只作为输入示例出现一次（输出用 logits 向量 + 分布条 + `ŷ = mat` 表达） | `dupContent=0`；目检 |
| 27 | 符号间距 | 公式/文本关系符号两侧留空格；`QK^T` 避开 `\top` 子串；`\sum_{t}` 带花括号避免 mathLeak | `tightSymbols=0`、`mathLeak=0`；目检 |
| 28 | 真实数据缩略图 | 注意力热图为 6×6 非对角权重（行 0 关注 `mat`、行 1 关注 `mat`、行 2 关注 `cat`、行 3 关注 `sat`、行 5 关注 `cat`，对角不占优）；next-token 分布为真实示例概率 `mat 0.62 / on 0.14 / the 0.10 / sat 0.08 / cat 0.06`；token 序列为真实句子 “The cat sat on the mat.” | 目检；`heatmap` values 非对角；`bars` values；`genericLabels=0` |
| 1 | 禁止图内标题/副标题/venue 徽章 | 图内只有 3 个阶段标题（22px，1.29× 正文 17px）+ 分区标签；无论文标题、副标题、会议/年份徽章 | `figureTitle=0`、`subtitle=0`、`venueBadge=0`；目检 |
| 2 | 面板平涂，不要卡片 UI | 核心面板 `style=paper`（平涂浅蓝、无描边、rx=0、无阴影）；两侧白底区 rx=8 细浅边；模块 rx=4 白底 + 0.8px 细边，不嵌套白卡 | `panelShadow=0`、`panelRxUniform=0`、`whiteCards=2`、`cardGrid=1` |
| 3 | 禁止图标贴片 | 无 `icon` 原子；步骤用 `step_badge` 圆形编号；FFN 用 `network` 节点-边图 | `iconTiles=0`、`icons=0` |
| 4 | 每图 ≥2 类真实产物 | `heatmap`（6×6 注意力 + 图例色块）、`bars`（next-token 分布）、`vec`（hidden states / logits 向量条）、`slab`（embedding 张量）、`box3d`（×6 layers）、`wave`（PE 波形）、真实 token 序列 | `mediaArtifacts=3`；目检 |
| 5 | 字号放大 | 中位字号 17px = 1.47%W；4 级字号 22 / 19 / 17 / 15（+ 12px 徽章/热图标签）；文字行数 27 行（DSL `text`） | `textScale=1.47`、`typeSizes=5`、`hierarchy.monotone=true` |
| 6 | 真实数据 | 真实句子 “The cat sat on the mat.” 与 6 个 token；真实 scaled dot-product attention 公式；真实 next-token 分布；无占位标签 | `genericLabels=0`、`placeholderTokens=0`；目检 |
| 7 | 流程式版式 | 左→中→右三阶段不等宽 256 / 456 / 352（核心 39.3%W）；跨阶段箭头 `X`（P1→P2）、`H`（P2→P3）；外轨 ∇L 反馈；核心面板内部 4 条主流程箭头 + 左侧残差旁路 | `flowArrows=10`、`equalPanels=0`、`aspectRatio=1.57` |
| 8 | 虚线分隔分区 | 2 条阶段分隔竖虚线（x=292 / 772）；左区 embedding/embedded input 分隔虚线（y=484）；右区 prediction/training objective 分隔虚线（y=468）；反馈虚线、梯度连接虚线、图例虚线 | `dashedZones=9`、`dashed=0` |
| 9 | 编号步骤用圆形徽章 | ① Input & Embedding、② Transformer Block、③ Output & Feedback 三个 `step_badge`（r=10.43，深灰 `#334155` 底白字） | `stepBadges=3` |
| 10 | 质感层次 | 插图 4（3 个 step_badge + network）、3D 2（slab + box3d）、热图/波形/向量条/分布条；描边 4 级、圆角 3 级、阴影 0 | `customIllustrations=4`、`threeD=2`、`strokeWidths=4`、`radii=3`、`shadowDensity=0` |
| 11 | 信息密度 | 机制微图 15 / 9 类；主锚点：核心面板 456×632（39.3%W×85.4%H）、注意力热图 140×136（12.1%W×18.4%H）；次锚点：embedding slab 120×76、PE 波形 212×48、hidden/logits 向量条 192×32 / 216×32、next-token 分布 300×148 | `micro=15 types=9 ratio=1.00`、`coverage=0.817` |
| 12 | 禁止仪表盘味 | 无「彩色标题条 + 内部白卡 + 等宽等高网格 + 每卡一个图标」组合；通用图标 0 | `headerBars=0`、`cardGrid=1`、`whiteCards=2`、`genericIcons=0` |
| 13 | 零渲染硬伤 | 无脚本泄漏；公式全部用 `math` 原子（15 个）；无字面反斜杠 | `nativeCode=0`、`pseudoMath=0`、`mathLeak=0`；目检 |
| 14 | 图内不放免责批注 | 图内只留模块名、关键符号与核心流向 | `disclaimers=0` |
| 15 | 克制配色与视觉重心 | 蓝（数据/注意力/向量）、琥珀 `#92400e`（残差流）、红 `#be123c`（梯度反馈）3 个语义色 + 中性 slate/白底；核心面板浅蓝 `#eaf2fd`；图例覆盖残差、注意力权重、前向流、梯度流、阶段边界 | `hueFamilies=3`、`saturatedHues=3`、`satArea=0`、`inkStrokePct=76%`；目检 |
| 16 | One-Example-Through-All | 同一句子 “The cat sat on the mat.” → 6 个 token → embedding + PE → `X` → Transformer Block → `H` → logits `z` → next-token distribution（`mat` 最高）→ `ŷ = mat` | 目检；`chip_row` 6 项、`bars` 标签 `mat,on,the,sat,cat`、`ŷ = mat` |
| 17 | 不放「假数据图表」 | 无 loss 曲线、无结果柱状图；next-token 分布是机制微图（同一示例的概率分布），非实验对比；注意力热图是机制矩阵 | 目检；`lossCurves=0`、`resultTables=0` |
| 18 | 反馈回路走外轨 | ∇L 反馈沿画布底部外轨（y=680，面板下方 24px）从右区回到左区 embedding，并在 x=620 分支进入核心面板底部；不穿过任何子框或文字；前向流为实线；核心面板 39.3%W；宽高比 1.57 | `obstacles=true`（0）、`equalPanels=0`、`aspectRatio=1.57`；目检 |
| 19 | 统一英文排版 | 图内全部规范英文；正文 Arial，数学 Times/Cambria Math；线宽 4 级、圆角 3 级、无图标贴片 | 目检；`fonts=Arial/Cambria Math` |
| 20 | 公式必须真的渲染出来 | 15 个 `math` 原子全部渲染为矢量字形；`\sum_{t}` 带花括号、`\left(\right)`、`\frac`、`\sqrt`、`\top` 已换 `^T`；无字面反斜杠 | `mathLeak=0`；目检 |

## 4. 生成过程（Retriever → Planner → Stylist → Visualizer → Critic）

### 4.1 Retriever（看同类顶会原图）

用 `read` 看了 4 张 architecture 原图：

- **A02**（NeurIPS 2024）：无图内标题；高密度架构 + 真实图像示例 + 热图/矩阵锚点；模块用浅色块 + 细边，数据流箭头清晰。
- **A03**（ACL 2023）：无图内标题；彩色模块块 + 细箭头 + 虚线框；频谱热图、波形、真实 token 作数据锚点；字号大。
- **HD01**（NeurIPS 2026）：无图内标题；流程式多阶段 + 红/绿/蓝跨阶段箭头；小热图/特征图作锚点；底部图例。
- **HD05**（ICML 2024）：无图内标题；平涂粉彩面板 + 细墨边、无阴影；大号标签；虚线框分组；编解码器块；底部图例。

记录到的 Method Figure 语法：**无图内标题 + 白底/少量浅色面板 + 细边（0.5–0.75pt）+ 大号标签 + 张量/矩阵/向量/波形/热图几何 + 跨阶段箭头 + 外轨虚线反馈 + 虚线阶段分隔 + 底部图例**；主图只讲数据流与核心机制，不塞代码/表格/损失曲线。

### 4.2 Planner（结构规划）

- 画布：1160×740（宽高比 1.57，落在 1.3–1.8）。
- 3 个阶段容器：左白底区 256×632（Input & Embedding）、中浅蓝核心面板 456×632（Transformer Block，33.6% 画布）、右白底区 352×632（Output & Feedback）；间距 24px，外边距 24px。
- 主流程：左→中→右；中列内部自下而上（MHA → Add & Norm → FFN → Add & Norm → Hidden states），左侧残差竖轨（x=324）从输入分叉到两个 Add & Norm；右区自上而下（logits → next-token distribution → training objective → gradient feedback）。
- 跨阶段箭头：`X`（P1→P2，y=600）、`H`（P2→P3，y=140）；外轨 ∇L 虚线反馈（y=680，从右区底部回到左区底部，x=620 分支进入核心面板）。
- 虚线分隔：阶段竖虚线 x=292 / 772；左区 y=484；右区 y=468。
- 真实产物：`heatmap`（6×6 非对角注意力）、`bars`（next-token 分布）、`vec`（hidden/logits 向量条）、`slab`（embedding 张量）、`box3d`（×6 layers）、`wave`（PE 波形）、真实 token 序列（`chip_row` ×2、`dot_row`）。
- 主锚点：核心面板 456×632（39.3%W×85.4%H）；次锚点：注意力热图 140×136、next-token 分布 300×148、embedding slab 120×76、PE 波形 212×48。
- 色系：蓝（数据/注意力/向量）+ 琥珀 `#92400e`（残差流）+ 红 `#be123c`（梯度反馈）+ 中性 slate/白底；核心面板浅蓝 `#eaf2fd`。
- 字号 4 级：阶段标题 22、分区/模块标题 19、正文 17、注释 15（+ 12px 徽章/热图标签）；中位 17 = 1.47%W。
- 留白目标 15%–20%：实际 `whitespace=0.183`。

### 4.3 Stylist（风格规则）

- 不写图内标题/副标题/venue 徽章/右上角元信息；阶段标题手写 22px 深色 + 细下划线（y=70，`snap=0`，与降部留约 5px）。
- 核心面板 `panel style=paper`（平涂浅蓝、无描边、rx=0、无阴影）；两侧白底区 `rect rx=8 fill=#ffffff stroke=#cbd5e1 sw=0.8`；模块 `rect rx=4 fill=#ffffff stroke=#475569 sw=0.8`，不嵌套白卡。
- 不用 `icon`；步骤用 `illustration kind=step_badge`，FFN 用 `illustration kind=network`（节点-边图，非卡通）。
- 真实产物 3 类（heatmap/bars/vec）+ 3D 2 类（slab/box3d）+ 波形 + 真实 token；真实数据（句子、token、非对角注意力权重、next-token 分布）。
- 字号放大（中位 17px = 1.47%W）；减少小字与文字行数。
- 流程式不等宽版式 + 主锚点；`step_badge` 编号；`line/path label=` 箭头标签；虚线阶段分隔；底部图例覆盖所有语义色。
- 描边统一 0.8px（结构）/ 1.2px（流程箭头），无粗黑描边；`thickStrokes=0.03`。

### 4.4 Visualizer（写 `.sema`）

- 3 个阶段容器：左白底区、中浅蓝 `panel`、右白底区；2 条阶段竖虚线。
- P1：真实句子 + 6 token `chip_row` → `slab` 嵌入张量 + `E ∈ R^{6×512}` → `wave` 位置编码 + `PE ∈ R^{6×512}` → 虚线 → `Embedded input` + `X = E + PE` + `X ∈ R^{6×512}` + `dot_row`。
- P2：`Hidden states` 向量条 + `H ∈ R^{6×512}` + `box3d` ×6 layers；Add & Norm 2 → FFN（公式 + `d_ff = 2048, ReLU` + `network` 节点图）→ Add & Norm 1 → MHA（`softmax(QK^T/√d_k)V` 19px + `h = 8, d_k = 64` + Q/K/V `chip_row` + 6×6 非对角注意力 `heatmap`）；左侧残差竖轨（`#92400e`）+ 分支箭头 + 底部标签。
- P3：`Output logits` 向量条 + `z ∈ R^{|V|}` → `bars` next-token 分布（`mat 0.62 / on 0.14 / the 0.10 / sat 0.08 / cat 0.06`）→ `ŷ = mat` + `predicted next token` → 虚线 → `Training objective` + `L = -Σ_t log p(y_t | y_{<t})` + `∇_θ L` + `gradient feedback` + 梯度连接虚线。
- 外轨反馈：`path` 从右区底部 (960,656) 下到 y=680，左行到 x=152，上到左区底部 (152,660)，`∇L` 标签；x=620 分支进入核心面板底部。
- 底部图例：残差流 / 注意力权重 / 前向流 / 梯度流 / 阶段边界。

### 4.5 Critic（迭代记录）

| 轮次 | 改动 | 审计/目检结果 |
| --- | --- | --- |
| **R1** | 从零重写为 Method Figure：删掉 code/table/curve；1 个浅蓝核心面板 + 2 个白底细边阶段区；token 序列、embedding slab、PE 波形、残差竖轨、MHA + 6×6 非对角热图、FFN、Add & Norm、hidden/logits 向量条、next-token 分布、外轨 ∇L 反馈、阶段虚线、底部图例 | `style-audit` 2 告警：`tightSymbols=1`（`QK^\top` 含 `\to` 子串被误报）、`mathLeak=1`（`\sum_t` 无花括号渲染成字面 `\` + `sum`）；`verify` geometry FAIL：`contrast=4.45`（`Residual stream` `#b45309` 在 `#eaf2fd` 上 4.45 < 4.5）；目检：标题不再溢出、softmax 公式宽松、无看板/卡通 |
| **R2** | `QK^\top` → `QK^T`；`\sum_t` → `\sum_{t}`；残差琥珀 `#b45309` → `#92400e`（对比度 6.29） | `style-audit` **0 告警**；`verify` PASS；目检：公式无泄漏、残差标签可读 |
| **R3** | 视觉精修：`box3d` 由黄改蓝（避免与残差琥珀语义冲突）；`network` 节点图改 slate/蓝（同时把 geometry `palette.chromatic` 从 9 降回 8）；next-token 分布加数值标签 `0.62/0.14/0.10/0.08/0.06`；右区加梯度连接虚线箭头（从 `gradient feedback` 指向外轨） | `style-audit` **0 告警**；`verify` PASS（geometry advisory 全绿）；目检：语义色统一（蓝=数据/注意力，琥珀=残差，红=梯度），右区更完整，留白 18.3% |

最终目检（R3 渲染 PNG）：无图内标题；白底 + 1 个浅蓝核心面板 + 2 个白底细边阶段区；无代码/表格/损失曲线；无卡通图标；结构描边细（0.8px）、无粗黑描边；标题与下划线间距约 5px；`softmax(QK^T/√d_k)V` 19px 宽松排版；6×6 注意力热图非对角；残差竖轨清晰；外轨 ∇L 虚线反馈不穿框；阶段虚线分隔；底部图例完整；留白 18.3%；无溢出/重复/符号挤。

## 5. 审美自评

**做得好的地方**：
- 彻底去掉了 round 13 的「技术海报/实验看板」气质：删掉 attention.py 代码块、Transformer-base 配置表、Training loss 曲线，主图只讲数据流与核心机制；右侧不再被代码/表格挤占，改为 logits → next-token 分布 → training objective → gradient feedback 的方法叙事。
- 版式从「3 个满高粉彩面板」改为「白底 + 1 个浅蓝核心面板（33.6% 画布）+ 2 个白底细边阶段区」，面板底色面积 0.34 ≤ 0.35，留白 18.3%，更接近顶会 Method Figure 的白底 + 对齐基准线 + 数据流箭头。
- 描边从 round 13 的 1.0–2.4px 降到 0.8px（结构）/ 1.2px（箭头），`thickStrokes=0.03`，无粗黑描边；模块用白底 + 细边，核心面板平涂无阴影。
- 计算图表达力增强：token 芯片、2.5D embedding slab、PE 波形、6×6 非对角注意力热图、hidden/logits 向量条、next-token 分布条、残差竖轨、外轨虚线反馈；核心计算模块（MHA 376×160、FFN 376×92、热图 140×136）比 round 13 更大。
- 修掉 round 13 逐张缺陷：`Input & Embedding` 标题不再溢出（22px 标题宽 189px，左区内部 216px，右侧留 7px）；标题下划线与降部留约 5.3px；`softmax(QK^T/√d_k)V` 用 19px + `\left(\right)` + `\frac`，宽 204px，与热图留 8px 间距；右侧无代码/配置表。
- 配色语义统一：蓝=数据/注意力/向量，琥珀 `#92400e`=残差流，红 `#be123c`=梯度反馈；`box3d` 与 `network` 也归入蓝色系，避免与残差琥珀混淆；图例覆盖全部语义色；色盲检查 0 碰撞。
- One-Example-Through-All：同一句子 “The cat sat on the mat.” → 6 token → embedding + PE → X → H → logits → next-token 分布（`mat` 最高）→ `ŷ = mat`。
- 审计全绿：`verify --design --strict --geometry` PASS；`style-audit` 0 告警；round 14 全部指标达标（`codeBlocks=0`、`resultTables=0`、`lossCurves=0`、`cartoonIcons=0`、`panelArea=0.34`、`overflow=0`、`dupContent=0`、`tightSymbols=0`、`thickStrokes=0.03`）。

**仍可提升的地方**：
- 没有真实照片/渲染/截图（`assets=0`）。本图的「论文具体对象」是文本、张量、注意力热图、next-token 分布与公式；Transformer 架构图本身通常不需要照片，但若目标论文有真实输入样例（如文档截图），可再加 1 个 `asset` 作主锚点。
- 注意力热图只有 x 轴 token 标签（6 列），没有 y 轴标签（左侧仅 8px 间距，放不下 `ylabels`）；读者需从上下文理解行也是同一组 token。可在热图上方加一行小字 `queries` / 下方 `keys`，但会挤压 MHA 公式与热图间距。
- 热图标签 12px（1.03%W）偏小；6 列 140px 宽时 12px 是保证不挤的上限。若引擎支持 `label_rotate=` 或 `label_every=`，可放大到 13–14px。
- 右区底部（gradient feedback 下方）仍有约 70px 留白；已用梯度连接虚线箭头填充，但整体右区比左/中区略松。这是为了留白 15%–20% 的折中。
- 阶段标题下划线是手写 `line`（`snap=0`）而非 `panel` 标题；`panel` 的 `title_style=text` 下划线固定在基线下 5px，对带降部的标题（`Embedding` 的 `g`）会贴字，因此本次改为手写标题 + 下划线。

## 6. 引擎与流程 gap 清单

1. **`tightSymbols` 对 `\top` 误报**：`QK^\top` 含子串 `\to`，审计按 `indexOf("\\to")` 命中并把 `^` 当作缺空格，报 `tightSymbols=1`。本次改用 `QK^T` 规避。建议 `REL` 匹配加词边界（如 `\\to(?![a-zA-Z])`），避免 `\top`/`\to` 前缀冲突。
2. **`math` SVG 渲染器只支持 `\sum_{...}` 带花括号**：`\sum_t` 会渲染成字面 `\` + `sum` + 下标 `t`，触发 `mathLeak=1`（OMML 路径支持无花括号）。本次改为 `\sum_{t}`。建议 SVG 路径与 OMML 对齐，支持 `\sum_t` / `\sum^`，或在文档中明确要求花括号。
3. **`geometry` 不把 DSL 手写 `line`/`path` 箭头当作 edge**：本次 `geometry.counts.edges=0`、`labels=0`，因此 `obstacles`/`crossings`/`labels` advisory 对手写箭头是空检查（round 13 同样如此）。本次已人工逐条核对箭头不穿文字/子框，但审计本身没有验证。建议把带 `arrow=end|both` 的 `line`/`path` 也纳入 edge 提取与障碍/交叉检查。
4. **`panelArea` 只统计 `panel` 行**：白底 `rect` 阶段区不计入；若作者用大面积浅色 `rect`/`zone` 铺底，`panelArea` 会低估。本次两侧为纯白 `#ffffff` + 细边，核心面板 0.34，口径诚实；建议把大面积非白 `rect`/`zone` 也计入，或在文档中说明「白底细边不计入」。
5. **`overflow` 只检查 `panel` 边界**：白底 `rect` 阶段区不是 `panel`，其内部文字溢出不会被 `overflow` 捕获。本次靠人工目检与 geometry 对齐保证；建议把大面积 `rect`/`zone` 容器也作为 overflow 父框。
6. **`whiteCards` 把白底阶段区当白卡**：左右两个白底 `rect rx=8` 被计为 `whiteCards=2`（阈值 ≤2，刚好通过）；若图有 3 个白底阶段区就会告警，尽管它们是阶段容器而非卡片。建议对面积 >10% 画布的阶段容器豁免 `whiteCards`。
7. **`step_badge` 字号 = `r*1.15`**：为让编号字号落在 12.0（不增加 `typeSizes`），仍需非整数 `r=10.43`。建议加 `font_size=` 或把字号吸附到整数。
8. **`box3d` 默认带阴影**：不写 `shadow=0` 会默认加投影；`panelShadow` 只查 `panel`，不会拦截 `box3d` 阴影。本次显式 `shadow=0`。建议 paper profile 下 `box3d` 默认无阴影，或把 `box3d` 纳入 `panelShadow`。
9. **`heatmap` 密集 token 标签无旋转/隔列**：6 列 140px 宽时 12px 标签刚好不挤（每格 23.3px，`The` 约 19px）；无法放大到 13–14px。建议加 `label_rotate=` 或 `label_every=`。
10. **`mediaArtifacts` 把图例热图色块算作一个产物**：本次 `mediaArtifacts=3` 包含图例 3×2 色块；实际论文产物是注意力热图 + next-token 分布（+ 向量条/slab/box3d）。建议小尺寸图例色块不计入 `mediaArtifacts`。
11. **`flowArrows` 口径**：只有 1 个 `panel` 时，白底 `rect` 阶段区内的箭头（右区 logits→bars、梯度连接等）两端都在 panel 外，`insidePanel` 返回 -1，条件 `!(a !== -1 && a === b)` 成立，全部计入 `flowArrows`（本次 10）。这会让单面板图也轻松过 `flowArrows≥2`。建议把大面积 `rect`/`zone` 阶段容器也纳入 `panelsBox`。
12. **`panel` 标题下划线固定基线下 5px**：对带降部的标题（`Embedding` 的 `g`）会贴字，无法配置间距；本次改为手写标题 + `line y=70 snap=0`（降部下方约 5.3px）。建议 `panel` 增加 `accent_gap=` 或按标题降部自动下移。
13. **流程 gap**：`verify --design --strict --geometry` 在 Windows 上仍提示 `NOT delivery-ready: PowerPoint open test required`；本次按任务要求未跑 `--open`，PPTX 结构审计通过（`shapes=275 equations=15 fonts=Arial/Cambria Math`），但未做 PowerPoint 实开验证。
14. **流程 gap（共享 worktree 并发）**：本机 worktree 被多个 round 14 子代理共享，期间 HEAD 被切到其它 `gen/*-r14` 分支，直接 `git commit` 会把提交落到别人的分支上。本次最终用 git plumbing（临时 index + `commit-tree` + `update-ref`）在 `gen/architecture_transformer-r14` 上生成干净提交，未改动其它分支。建议每个子代理使用独立 worktree，或在任务说明中明确「提交前检查 `git branch --show-current`」。

## 7. 提交

- 分支：`gen/architecture_transformer-r14`（基于 `feat/round-13` / `9772403b8`）
- 提交：`Redo architecture_transformer as a Method Figure (round 14)`（仅包含 `docs/validation/generation/architecture_transformer*` 三个文件；commit sha 见 `git log -1 gen/architecture_transformer-r14`）
- 未 push、未开 PR（按任务要求）。
- 备注：因共享 worktree 期间 HEAD 被切到其它分支，最终通过 git plumbing 在 `gen/architecture_transformer-r14` 上生成干净提交（父提交 `9772403b8`，仅含本图 3 个文件），未改动其它分支。
