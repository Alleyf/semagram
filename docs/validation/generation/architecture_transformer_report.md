# architecture_transformer — 按论文图风格重做 Transformer Block 架构图（round 13）

## 1. 任务与交付

- 描述：Transformer 架构图——输入 tokens → embedding → multi-head attention → add & norm → FFN → add & norm → 输出；左侧残差旁路；右侧训练损失曲线。按 round 13 论文图硬规则重做：去掉图内大标题/副标题/右上角元信息；面板平涂无阴影；去掉图标贴片；模块用平涂矩形/细边（不嵌套白卡）；加入真实产物（`code` attention 伪代码、`table` 超参/层数表、`heatmap` 注意力矩阵、真实 token 序列、`curve` 训练损失）；字号放大到中位 ≥1.4%W；流程式不等宽版式 + 跨面板箭头 + 虚线分隔 + 编号徽章。
- 路径：PaperBanana 式 Retriever → Planner → Stylist → Visualizer → Critic。先看 5 张同类顶会原图（A02 / A03 / HD01 / HD02 / HD05 / HD06），再按 `docs/GENERATION_GAP_ANALYSIS_R13.md`、`docs/STYLE_GUIDE.md` §0（第 1–19 条）与 `docs/TOP_CONFERENCE_ANATOMY.md` 重写 `.sema`。
- 交付：
  - `docs/validation/generation/architecture_transformer.sema`（1160×740，3 个不等宽平涂面板）
  - `docs/validation/generation/architecture_transformer.svg`（1160×740，Arial + Times 数学字体，纯矢量，46 KB）
  - `docs/validation/generation/architecture_transformer_report.md`（本文件）
- 分支：`gen/architecture_transformer-r13`（基于 `feat/round-13`，commit 见文末）。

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
| pptx-audit | ok | `shapes=282 equations=9 fonts=Arial/Cambria Math` |
| review | skip | 无 `--ref`（design 模式） |
| detail-audit | ok | `micro=14 types=8 textBlocks=0 ratio=1.00 concrete=illustration/threeD/data/tokens/math` |
| style-audit | advisory ok | `ok (bands, panels, history, legend, ink, type, palette, dashboard, paper-style, round13)`，0 告警 |
| geometry | ok | `overlap=0 crossings=0 labels=0/0 contrast=6.78`；advisory 全部通过（obstacles / whitespace / alignment / hierarchy / palette / colorblind） |
| complexity | ok | `primitives=291 (text=138 rect=85 line=36 path=22 polygon=9 polyline=1) svg=46KB`；上限 1500/800/1536KB |

说明：`verify` 末尾仍提示 `NOT delivery-ready: PowerPoint open test required`（Windows 上未带 `--open` 的已知 blocker，与 round 12 相同）；本次以任务指定的 `--design --strict --geometry` 全通过为准，未做 PowerPoint 实开测试。

### 2.2 style-audit（独立运行，含 round 13 / 13b 指标）

```bash
node skills/semagram-figure/scripts/style-audit.mjs docs/validation/generation/architecture_transformer.sema
# STYLE ok
```

| 指标 | 值 | 阈值/说明 |
| --- | --- | --- |
| **figureTitle** | **0** | 图内无大标题（面板标题 22px 由 `panel` 原子生成，≤1.3× 正文 17px） |
| **subtitle** | **0** | 无副标题/说明句 |
| **venueBadge** | **0** | 无会议/年份/右上角元信息 |
| **panelShadow** | **0** | 3 个面板全部 `style=paper`（无描边、rx=0、无阴影） |
| **panelRxUniform** | **0** | 面板 rx=0；模块矩形 rx=4 |
| **iconTiles** | **0** | 无 `icon` 原子（`icons=0`），无 duotone/filled 贴片 |
| **genericLabels** | **0** | 无 `Dataset 1/2/3`、`Baseline A/B/C`、`d1/d2/d3` 等占位标签 |
| **textScale** | **1.47%W** | ≥1.4（中位 17px / 1160px） |
| **mediaArtifacts** | **5** | ≥2（`code` 1 + `table` 1 + `heatmap` 2 + `curve` 1） |
| **nativeCode** | **0** | 无 `[native code]` / `function …(` 泄漏 |
| **pseudoMath** | **0** | 公式全部用 `math` 原子（9 个），文本/表格/标签无伪 LaTeX |
| **disclaimers** | **0** | 图内无「示意/非真实/illustrative」等免责批注 |
| **aspectRatio** | **1.57** | ≤2.4（1160×740，落在 1.3–2.3） |
| **equalPanels** | **0** | 面板宽 248 / 480 / 344（核心 41.4%W） |
| headerBars | 0 | 面板全部 `title_style=text` + 灰色细下划线 |
| cardGrid | 0 | 无白卡阵列 |
| whiteCards | 0 | 模块矩形 rx=4，不计白卡；无嵌套白卡 |
| flowArrows | 4 | ≥2（3 条真实跨面板箭头 + 1 条图例箭头） |
| dashedZones | 4 | ≥1（P1 阶段虚线、P3 阶段虚线、反馈虚线箭头、图例虚线） |
| stepBadges | 3 | ≥2（①②③ 三个 `step_badge`，r=10.43，深灰底白字） |
| pastelArea | 0.20 | ≤0.45（仅核心面板 `#fdf5e9` 计入粉彩；模块覆盖其 44%） |
| satArea | 0 | ≤0.10（高饱和只在数据/焦点） |
| whiteArea | 0.39 | 留白约 39% |
| shadowDensity | 0 | ≤12（`box3d shadow=0`，全图无阴影） |
| rxUniformity | 0 | ≤0.8（rx 0 / 4 两级） |
| dots | 5 | <6，且图例点 24px 内有文案 |
| prose | 0 | 无解释句 |
| bands / dashed / blockArrows | 0 / 0 / 0 | 均通过 |
| placeholderTokens | 0 | 无 `n1..n4` 等占位符 |
| genericIcons | 0 | 无通用图标 |
| assets / customIllustrations / icons / threeD | 0 / 4 / 0 / 2 | 插图 4（3 个 step_badge + 1 个 network），3D 2（slab + box3d） |
| medianTextPctW | 1.29% | ≥1.0%（1160px 双栏阈值；SVG 级中位含 code/table/chip/heatmap 的 15px 标签） |
| grayTextPct | 0% | ≤18% |
| inkStrokePct | 90% | ≥40% |
| fills | 25 | ≤60 |
| hueFamilies / saturatedHues | 4 / 3 | ≤4 / ≤4（蓝 / 黄 / 橙 / 红；高饱和蓝 + 红） |
| typeSizes | 6 | ≤7（22 / 19 / 17 / 15 / 13.8 / 12.0） |
| textColors | 5 | ≤5（`#111827` / `#475569` / `#be123c` / `#ffffff` / `#334155`） |
| strokeWidths | 5 | ≤6（1.0 / 1.2 / 2.0 / 2.2 / 2.4） |
| radii | 2 | ≤5（0 / 4） |
| nearAlign | 0 | ≤12（全部坐标落在 4px 网格） |
| panels / saturatedPanels | 0 / 0 | 面板 `style=paper` rx=0，不计入大圆角面板 |

### 2.3 geometry（L1 硬门 + advisory）

- 硬门：`overlap=0`、`crossings=0`、`labels=0/0`、`contrast` 最小 **6.78**（45 项检查，≥4.5），0 违例。
- advisory：`obstacles=true`（0 障碍）、`whitespace=true`（`coverage=0.855`、`whitespace=0.145`）、`alignment=true`（`withinTolerance=0.899`、`medianDeviation=0`、`maxDeviation=2`、`sharedLines=36`、`sharedEdgeFraction=0.581`）、`hierarchy=true`（`sizes=[19,17,15]`、`steps=[1.118,1.133]`、`monotone=true`）、`palette=true`、`colorblind=true`（protanopia 0 对、deuteranopia 0 对）。
- 计数：`atoms=91`、`text=45`、`shapes=41`、`edges=0`、`labels=0`。

### 2.4 figure-audit / lint（独立运行）

```text
DETAIL PASS [semagram] micro=14 types=8 textBlocks=0 ratio=1.00 concrete=illustration/threeD/data/tokens/math
  blocks: panel:3 illustration:4 text:21 chip_row:3 line:15 slab:1 math:9 wave:1 dot_row:1 box3d:1 rect:4 circle:5 heatmap:2 path:1 curve:1 code:1 table:1
Lint: 0 warnings
```

## 3. round 13 / 13b 硬规则自检表

| # | 硬规则 | 本图落实 | 证据 |
| --- | --- | --- | --- |
| 1 | 禁止图内标题/副标题/venue 徽章 | 图内只有 3 个面板标题（22px，1.29× 正文 17px）+ 分区标签；无论文标题、副标题、会议/年份徽章、右上角元信息 | `figureTitle=0`、`subtitle=0`、`venueBadge=0`；目检 |
| 2 | 面板平涂，不要卡片 UI | 3 个面板全部 `style=paper`（平涂浅底、无描边、rx=0、无阴影）；模块用 rx=4 平涂矩形 + 细墨边 `#334155 sw=1.2`，不嵌套白卡 | `panelShadow=0`、`panelRxUniform=0`、`whiteCards=0`、`cardGrid=0` |
| 3 | 禁止图标贴片 | 无 `icon` 原子；步骤用 `step_badge` 圆形编号，FFN 用 `network` 手绘插图 | `iconTiles=0`、`icons=0`、`customIllustrations=4` |
| 4 | 每图 ≥2 类真实产物 | `code`（`attention.py` 伪代码）、`table`（Transformer-base 配置表）、`heatmap`（6×6 注意力矩阵 + 图例色块）、`curve`（训练损失）、真实 token 序列（3 个 `chip_row` + `dot_row`）、`slab`/`box3d`/`wave` | `mediaArtifacts=5`；目检 |
| 5 | 字号放大 | 中位字号 17px = 1.47%W；3 级正文（19/17/15）+ 面板标题 22；文字行数 21 行（DSL `text`），低于顶会约 30 行/1000px | `textScale=1.47`、`medianTextPctW=1.29`、`typeSizes=6` |
| 6 | 真实数据 | 真实句子 “The cat sat on the mat.” 与 6 个 token；Transformer-base 真实超参（Layers 6 / Model dim 512 / FFN dim 2048 / Heads 8 / Params 65M / Warmup 4k / Steps 100k）；真实 scaled dot-product attention 伪代码 | `genericLabels=0`、`placeholderTokens=0`；目检 |
| 7 | 流程式版式 | 左→中→右三列不等宽 248 / 480 / 344（核心 41.4%W）；3 条真实跨面板箭头（`X`、`logits`、`∇L`）+ 1 条图例箭头；中列内部 4 条主流程箭头 + 左侧残差旁路 | `flowArrows=4`、`equalPanels=0`、`aspectRatio=1.57` |
| 8 | 虚线分隔分区 | P1 token/embedding 与 embedding 输出之间虚线（y=500）；P3 损失曲线与代码/配置之间虚线（y=280）；反馈箭头虚线；图例虚线 | `dashedZones=4`、`dashed=0` |
| 9 | 编号步骤用圆形徽章 | ① Input & Embedding、② Transformer Block、③ Training & Attention 三个 `step_badge`（r=10.43，深灰 `#334155` 底白字） | `stepBadges=3` |
| 10 | 质感层次 | 手绘插图 4（3 个 step_badge + network）、3D 2（`slab` 嵌入张量 + `box3d` ×6 layers）、热图/波形/代码/表格/曲线；描边 5 级（1.0/1.2/2.0/2.2/2.4）、圆角 2 级（0/4）、阴影 0 | `customIllustrations=4`、`threeD=2`、`strokeWidths=5`、`radii=2`、`shadowDensity=0` |
| 11 | 信息密度 | 机制微图 14 / 8 类；主锚点：中列面板 480×676（41.4%W×91.4%H）、注意力热图 176×124（15.2%W×16.8%H）、配置表 304×208（26.2%W×28.1%H）、代码块 304×128（26.2%W×17.3%H）、损失曲线 304×140（26.2%W×18.9%H）；次锚点：slab 100×72、network 84×84、wave 200×44 | `micro=14 types=8 ratio=1.00`、`coverage=0.855` |
| 12 | 禁止仪表盘味 | 无「彩色标题条 + 内部白卡 + 等宽等高网格 + 每卡一个图标」组合；通用图标 0 | `headerBars=0`、`cardGrid=0`、`whiteCards=0`、`genericIcons=0` |
| 13 | 零渲染硬伤 | 无脚本泄漏；公式全部用 `math` 原子（`d_model=512`、`PE∈R^{6×512}`、`X∈R^{6×512}`、`LayerNorm(x+FFN(x))`、`LayerNorm(x+Attn(x))`、`FFN(x)=W₂·σ(W₁x)`、`d_ff=2048, ReLU`、`softmax(QKᵀ/√d_k)V`、`h=8, d_k=64`） | `nativeCode=0`、`pseudoMath=0`；目检无字面反斜杠 |
| 14 | 图内不放免责批注 | 图内只留模块名、关键符号与核心流向；无「示意/非真实/illustrative/schematic/placeholder」 | `disclaimers=0` |
| 15 | 克制配色与视觉重心 | 3 个低饱和面板：雾蓝 `#f3f7fc`（输入）、暖米 `#fdf5e9`（核心块）、灰紫 `#f4f2fa`（训练）；语义色：蓝 `#1d4ed8`（注意力/嵌入）、琥珀 `#b45309`（残差/FFN）、红 `#be123c`（损失/∇L）；模块边框统一墨色 `#334155`，不承载语义；图例覆盖残差、注意力权重、训练损失、阶段边界 | `hueFamilies=4`、`saturatedHues=3`、`satArea=0`、`inkStrokePct=90`；目检 |
| 16 | One-Example-Through-All | 同一句子 “The cat sat on the mat.” → 6 个 token `The/cat/sat/on/the/mat` → 嵌入 `X∈R^{6×512}` → 6×6 注意力热图（同一组 token 标签）→ 输出 token（同一组 6 个 token，末位 `mat` 高亮） | 目检；`chip_row` 3 处、`heatmap` xlabels 一致 |
| 17 | 不放「假数据图表」 | 损失曲线只给整数刻度（4/6/8/10）与步数刻度（0/25k/50k/75k/100k），无小数刻度、无图内免责声明；真实超参放在配置表；注意力热图是机制矩阵 | 目检；`disclaimers=0`；见 §6 说明 |
| 18 | 反馈回路走外轨 | `∇L` 反馈箭头沿 P2/P3 之间的外侧空白走水平虚线（y=160，从 P3 左缘到 P2 右缘），不穿过任何子框或文字；前向流为实线；核心面板 41.4%W；宽高比 1.57 | `obstacles=true`（0）、`equalPanels=0`、`aspectRatio=1.57`；目检 |
| 19 | 统一英文排版 | 图内全部规范英文；正文 Arial，数学 Times/Cambria Math；线宽 5 级、圆角 2 级、无图标贴片 | 目检；`fonts=Arial/Cambria Math` |

**关于规则 17 的说明**：任务明确要求「右侧训练损失曲线」，因此保留了 `curve` 原子。为避免「假数据图表 + 免责声明」的反模式，曲线只使用整数 y 刻度与步数 x 刻度，不写小数刻度，也不在图内写「非真实曲线」；真实可核对的 Transformer-base 超参（Layers 6 / Model dim 512 / FFN dim 2048 / Heads 8 / Params 65M / Warmup 4k / Steps 100k）放在配置表中。曲线数值本身是一条平滑的示意训练轨迹（非某次实验日志），这一点如实记录在报告里，不放进图内。

## 4. 生成过程（Retriever → Planner → Stylist → Visualizer → Critic）

### 4.1 Retriever（看同类顶会原图）

用 `read` 看了 6 张 architecture / framework 原图：

- **A03**（ACL 2023）：无图内标题；彩色模块块 + 细箭头 + 虚线框；频谱热图、波形、真实 token 作数据锚点；字号大。
- **HD05**（ICML 2024）：无图内标题；平涂粉彩面板 + 细墨边、无阴影；大号标签；虚线框分组；编解码器块。
- **HD01**（NeurIPS 2026）：无图内标题；流程式多阶段 + 红/绿/蓝跨阶段箭头；小热图/特征图作锚点；底部图例。
- **A02**（NeurIPS 2024）：无图内标题；高密度架构 + 真实图像示例 + 热图/矩阵锚点。
- **HD02**（NeurIPS 2026）：无图内标题；平涂浅底面板 + 细边；真实输入图像；大号模块标签；虚线分组。
- **HD06**（AAAI 2027）：无图内标题；平涂面板 + 细边；真实视频帧/代码/表格片段；编号徽章；同一示例（the piler）贯穿全图；虚线分隔。

记录到的版式语法：**无图内标题 + 2–3 个不等宽平涂面板（无阴影/细边）+ 大号标签 + 真实产物（代码/表格/热图/曲线/真实示例）+ 跨面板箭头 + 虚线分隔 + 编号徽章 + 底部图例**。

### 4.2 Planner（结构规划）

- 画布：1160×740（宽高比 1.57，落在 1.3–1.8）。
- 3 个不等宽平涂面板：左 248（21.4%W，输入与嵌入）、中 480（41.4%W，核心 Transformer Block）、右 344（29.7%W，训练与注意力）；间距 20px，外边距 24px。
- 主流程：左→中→右；中列内部自下而上（MHA → Add & Norm → FFN → Add & Norm → 输出），左侧残差旁路（x=320）从输入分叉到两个 Add & Norm。
- 跨面板箭头：`X`（P1→P2，y=600）、`logits`（P2→P3，y=139）、`∇L` 虚线反馈（P3→P2，y=160）。
- 虚线分隔：P1 y=500、P3 y=280；编号徽章：①②③。
- 真实产物：`code`（attention.py）、`table`（Transformer-base config）、`heatmap`（6×6 注意力）、`curve`（训练损失）、真实 token 序列（`chip_row` ×3、`dot_row`）。
- 主锚点：中列面板 480×676（41.4%W×91.4%H）；次锚点：注意力热图 176×124、配置表 304×208、代码块 304×128、损失曲线 304×140。
- 色系：雾蓝 / 暖米 / 灰紫 3 个低饱和面板 + 蓝 / 琥珀 / 红 3 个语义色 + 墨色/浅灰辅助线。
- 字号 3 级：面板标题 22、分区/模块标题 19、正文 17、注释 15（中位 17 = 1.47%W）。

### 4.3 Stylist（风格规则）

- 不写图内标题/副标题/venue 徽章/右上角元信息。
- 面板全部 `panel style=paper`（平涂、无描边、rx=0、无阴影）；模块用 rx=4 平涂矩形 + 细墨边 `#334155 sw=1.2`，不嵌套白卡。
- 不用 `icon`；步骤用 `illustration kind=step_badge`，FFN 用 `illustration kind=network`。
- 真实产物 5 类（code/table/heatmap/curve/tokens）；真实数据（句子、token、Transformer-base 超参、attention 伪代码）。
- 字号放大（中位 17px = 1.47%W）；减少小字与文字行数。
- 流程式不等宽版式 + 主锚点；`step_badge` 编号；`line/path label=` 箭头标签；虚线分隔；底部图例覆盖所有语义色。

### 4.4 Visualizer（写 `.sema`）

- 3 个 `panel style=paper`（`#f3f7fc` / `#fdf5e9` / `#f4f2fa`），标题 `title_style=text` + 灰色细下划线 `accent=#94a3b8`。
- P1：真实句子 + 6 token `chip_row` → `slab` 嵌入张量 + `d_model=512` → `wave` 位置编码 + `PE∈R^{6×512}` → 虚线 → `X∈R^{6×512}` + `dot_row`。
- P2：输出 token `chip_row`（末位 `mat` 高亮）+ `box3d` ×6 layers；Add & Norm 2 → FFN（公式 + `d_ff=2048, ReLU` + `network` 插图）→ Add & Norm 1 → MHA（公式 + `h=8, d_k=64` + Q/K/V `chip_row` + 6×6 注意力 `heatmap`）；左侧残差旁路（琥珀色 `path` + 分支 + 旋转标签）。
- P3：训练损失 `curve`（整数刻度）→ 虚线 → `code`（attention.py 伪代码）→ `table`（Transformer-base 配置）。
- 底部图例：残差流 / 注意力权重 / 训练损失 / 阶段边界。

### 4.5 Critic（迭代记录）

| 轮次 | 改动 | 审计/目检结果 |
| --- | --- | --- |
| **R1** | 从零重写：3 个 `style=paper` 面板 248/480/344；code/table/heatmap/curve/tokens；左侧残差；3 条跨面板箭头；虚线；编号徽章；底部图例 | `style-audit` 1 告警：`textColors=6`（`code` 默认文字色 `#1e293b` 叠加语法色）；目检发现 math 里的 `\,` / `\ ` 渲染成字面反斜杠（`W_2 \, σ`、`d_ff = 2048, \ ReLU`、`h = 8, \ d_k`）；注意力热图偏淡；表格 6 行 |
| **R2** | `code` 加 `color=#111827`；math 去掉 `\,` / `\ `（改用 `\cdot` 与普通空格）；热图 `vmax=0.7` + 更强色带；表格 `row_h=26` 并补 `Warmup 4k` 行 | `style-audit` **0 告警**；`verify` PASS；目检发现徽章与面板标题间距仅 ~4px、热图 6 个 token 标签偏挤 |
| **R3** | 面板 `pad=44→40`，徽章左移 6px（x=32/300/800）；热图 168→176px；图例热图色块与注意力热图色带对齐 | `style-audit` **0 告警**；`verify` PASS；目检：标题与徽章间距正常、热图标签可读、无碰撞 |

最终目检（R3 渲染 PNG）：无图内标题；3 个平涂面板无阴影；模块平涂细边；真实代码/表格/热图/曲线/token；残差旁路清晰；跨面板箭头与虚线反馈不穿框；字号大、密度足；图例与语义色一致。

## 5. 审美自评

**做得好的地方**：
- 彻底去掉了 round 12 的「幻灯片味」：无图内标题/副标题/venue 徽章，面板平涂无阴影，无图标贴片，无嵌套白卡。
- 真实产物密度高：代码块、配置表、注意力热图、损失曲线、真实 token 序列，5 类真实产物（`mediaArtifacts=5`），比 round 12 的 0 个真实产物有质变。
- 字号从 round 12 的 1.16%W 提到 1.47%W（+27%），正文 17px、模块标题 19px、面板标题 22px，缩到双栏后仍可读。
- 版式是流程式不等宽三列（核心 41.4%W），残差旁路在左、训练在右，主次清楚；跨面板箭头 + 虚线反馈 + 编号徽章齐全。
- 配色克制：3 个低饱和面板 + 3 个语义色（蓝/琥珀/红）+ 墨色/浅灰辅助线；模块边框统一墨色，不承载语义；图例覆盖所有语义色；色盲检查 0 碰撞。
- One-Example-Through-All：同一句子/6 个 token 从输入贯穿到注意力热图与输出。

**仍可提升的地方**：
- 没有真实照片/渲染/截图（`assets=0`）。本图的「论文具体对象」是文本、代码、表格、热图与曲线；如果目标论文有真实输入样例（如文档截图），可再加 1 个 `asset` 作主锚点。
- 损失曲线是平滑示意轨迹（非某次实验日志）；已用整数刻度、无免责声明、真实配置表来降低「假数据图表」味，但严格来说仍不是实测曲线。
- 注意力热图只有 x 轴 token 标签（6 列），没有 y 轴标签（为避免与公式/标题碰撞）；读者需从上下文理解行也是同一组 token。
- 面板底色接近白色（雾蓝/暖米/灰紫都很浅），在低质量投影上三块面板的区分度可能偏弱；这是为了满足 `pastelArea≤0.45` 与「大量白底」的折中。
- 中列模块矩形仍是浅灰/浅蓝/浅米平涂 + 墨边，视觉上比顶会原图的彩色模块块更克制；如果希望更强的「论文块」感，可把 MHA/FFN 模块底色再加深一档（但会增加 `pastelArea`）。

## 6. 引擎与流程 gap 清单

1. **`math` 不支持 LaTeX 间距命令**：`\,`、`\ `、`\;` 会被当作普通字符渲染成字面反斜杠（R1 目检发现 `W_2 \, σ`、`d_ff = 2048, \ ReLU`、`h = 8, \ d_k`）。目前只能用普通空格或 `\cdot`。建议在 `normalizeMathSymbols` 里把 `\,`/`\;`/`\:`/`\ ` 映射为空格或窄空格。
2. **`code` 默认文字色 `#1e293b` 与论文墨色 `#111827` 不一致**：叠加关键字/数字/注释语法色后容易把 `textColors` 推过 5 种（R1 的 `textColors=6`）。本次通过 `color=#111827` + 伪代码不含关键字/数字/注释规避；建议 `code` 支持 `syntax=0` 或让 `textColors` 跳过代码语法色。
3. **`code` 标题/行号字号是派生值**：标题 `size*0.92`、行号 `size*0.88`，会额外增加 `typeSizes`；本次 `line_numbers=0` + `size=15` 仍产生 13.8 的标题字号（第 6 个字号）。建议加 `title_size=` 或把派生字号吸附到字号层级。
4. **`table` 单元格被 `pseudoMath` 检查**：`cols`/`rows` 里的 `d_model`、`d_ff`、`d_k` 会命中 `[A-Za-z]_[A-Za-z0-9]`，导致真实参数名不能直接写进表格；本次改用 `Model dim` / `FFN dim` / `Head dim`。建议表格单元格豁免 `pseudoMath`，或支持 `math` 单元格。
5. **`heatmap` 密集 token 标签偏挤**：6 列 176px、15px 标签时相邻标签仅 2–3px 间隙；没有 `label_rotate` / 自动缩写 / 隔列显示。建议加 `label_rotate=` 或 `label_every=`。
6. **`curve` 的 x 标签按数据点索引放置**：要给 0/25k/50k/75k/100k 五个刻度，必须写 9 个数据点 + 空标签占位（`labels="0,,25k,,50k,,75k,,100k"`）。建议加 `xticks=` / `xlabels=` 独立于数据点。
7. **`step_badge` 字号 = `r*1.15`**：为让编号字号落在 12.0（不增加 `typeSizes`），只能写非整数 `r=10.43`。建议加 `font_size=` 或把字号吸附到整数。
8. **`panel` 的 `pad=` 同时控制标题 x 与 y**：为了让徽章与标题垂直对齐，只能把 `pad` 设成 40 并手动把徽章放在 `y=64`。建议拆出 `title_x=` / `title_y=` 或支持 `badge=`。
9. **`box3d` 默认带阴影**：`box3d` 不写 `shadow=0` 会默认加投影，与 round 13「面板/模块平涂无阴影」冲突；`panelShadow` 只查 `panel`，不会拦截 `box3d` 阴影（只有 `shadowDensity` 计数）。本次显式 `shadow=0`。
10. **`figure-audit` 未把 `code`/`table` 计入微图或具体产物**：`RICH_DSL` 与 `CONCRETE_GROUPS` 都没有 `code`/`table`，round 13 新增的真实产物对 `detail-audit` 的 `micro`/`concrete` 没有贡献；本次靠 heatmap/curve/illustration/slab/box3d/chip_row/math 通过。建议把 `code`/`table` 加入 `CONCRETE_GROUPS`（至少作为 `artifact` 类）。
11. **`style-audit` 的 `textScale` 与 `medianTextPctW` 口径不同**：`textScale` 只看 DSL `text` 行（本次 1.47%W），`medianTextPctW` 看 SVG 全部 `<text>`（本次 1.29%W，含 code/table/chip/heatmap 的 15px 标签）。两者都通过，但报告里需要解释差异；建议在文档里写明口径。
12. **`mediaArtifacts` 会把图例热图色块算作一个产物**：本次 `heatmap=2` 包含图例 2×2 色块，实际论文产物是 4 类（code/table/attention heatmap/curve）。建议图例小色块不计入 `mediaArtifacts`。
13. **`flowArrows` 会把图例箭头算作跨面板箭头**：图例箭头两端都在面板外，`insidePanel` 返回 -1，条件 `!(a !== -1 && a === b)` 成立，因此计数 +1。本次有 3 条真实跨面板箭头，不受影响；但该口径可能让无跨面板箭头的图误通过。
14. **`panel style=paper` 无描边时，近白面板的边界只靠底色区分**：本次三个面板底色都很浅（`#f3f7fc` / `#fdf5e9` / `#f4f2fa`），在低质量投影上区分度有限。`style=paper` 支持显式 `stroke=` 覆盖，但一旦加描边就不再是「无描边」；建议提供 `style=paper` + `stroke=#e2e8f0 sw=1` 的推荐组合或文档示例。
15. **流程 gap**：`verify --design --strict --geometry` 在 Windows 上仍提示 `NOT delivery-ready: PowerPoint open test required`；本次按任务要求未跑 `--open`，PPTX 结构审计通过（`shapes=282 equations=9 fonts=Arial/Cambria Math`），但未做 PowerPoint 实开验证。

## 7. 提交

- 分支：`gen/architecture_transformer-r13`（基于 `feat/round-13`）
- 提交：`Redo architecture_transformer in paper-figure style (round 13)`（commit sha 见 `git log -1`）
- 未 push、未开 PR（按任务要求）。
