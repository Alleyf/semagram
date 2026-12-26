# agent_loop — 论文图风格重做（round 13）

## 1. 任务与交付

- 描述：带反馈回路的智能体循环（Planner → Tool Use → Memory → Critic → 回到 Planner）。
- 重做目标（`docs/GENERATION_GAP_ANALYSIS_R13.md` + `docs/STYLE_GUIDE.md` §0 第 1–19 条）：去掉图内大标题/副标题/venue 徽章；面板改平涂无阴影；去掉图标贴片；加入真实产物（`code` 补丁、`table` 每轮结果、`doc_stack`/`code_window` 示例输入输出、`heatmap` 检索注意力、`curve` 成功率曲线）；字号放大到中位 ≥1.4%W；流程式不等宽版式 + 跨面板箭头 + 虚线外轨反馈 + 编号徽章；同一具体示例贯穿全图。
- 交付：
  - `docs/validation/generation/agent_loop.sema`（原生 DSL，完全重写）
  - `docs/validation/generation/agent_loop.svg`（1160×760，Arial + Times New Roman 数学 + Consolas 代码，纯矢量，0 `<image>`，39,793 bytes）
  - `docs/validation/generation/agent_loop_report.md`（本文件）
- 分支：`gen/agent_loop-r13`（基于 `feat/round-13`，含 round 13/13b 引擎：`code`、`table`、`panel style=paper`、`illustration` 31 kind、`style-audit` round 13/13b 检查）。

## 2. 最终门禁结果

### 2.1 verify（design / strict / geometry）

```bash
node skills/semagram-figure/scripts/verify.mjs docs/validation/generation/agent_loop.sema \
  --design --strict --geometry --outdir .tmp_gen/agent_loop
```

结果：**VERIFY PASS**（`report.ok = true`）

| 步骤 | 结果 | 明细 |
| --- | --- | --- |
| compile | ok | `semagram; 1160x760`，lint 0 告警 |
| pptx-audit | ok | `shapes=260 equations=4 fonts=Arial/Cambria Math` |
| review | skip | 无 `--ref`（design 模式） |
| detail-audit | ok | `micro=16 types=5 textBlocks=0 ratio=1.00 concrete=illustration/threeD/data/tokens/math` |
| style-audit | **ok（0 告警）** | `ok (bands, panels, history, legend, ink, type, palette, dashboard, paper-style, round13)` |
| geometry | **ok（clean=true）** | `overlap=0 crossings=0 labels=0/0 contrast=6.44`；advisory 全部通过 |
| complexity | ok | `primitives=268 (text=129 rect=89 path=26 line=16 polygon=5 ellipse=2 polyline=1) svg=39KB`；limits 1500/800/1536KB |

说明：`verify` 末尾仍提示 `NOT delivery-ready: PowerPoint open test required`（任务命令未带 `--open`）；本次以 `--design --strict --geometry` 全通过为准。

### 2.2 style-audit（独立运行，含 round 13 / 13b 指标）

```bash
node skills/semagram-figure/scripts/style-audit.mjs docs/validation/generation/agent_loop.sema --json
```

| 指标 | 值 | 阈值/说明 |
| --- | --- | --- |
| warnings | **0** | — |
| figureTitle / subtitle / venueBadge | **0 / 0 / 0** | 无图内标题、副标题、会议/年份徽章 |
| panelShadow / panelRxUniform | **0 / 0** | 5 个面板全部 `style=paper`、`rx=0`、无阴影 |
| iconTiles / icons | **0 / 0** | 无图标贴片；7 个 `illustration` + 1 个 `slab` |
| genericLabels / placeholderTokens | **0 / 0** | 无 `Dataset 1/2/3`、`Baseline A/B/C`、`d1/d2/d3`、`n1..t5` |
| textScale | **1.72%W** | ≥1.4；DSL 文本中位 20px（24/20/18 三级） |
| mediaArtifacts | **6** | ≥2；`code`、`table`、`heatmap`、`curve`、`doc_stack`、`code_window` |
| nativeCode / pseudoMath / disclaimers | **0 / 0 / 0** | 无脚本泄漏、无伪 LaTeX、无免责批注 |
| aspectRatio / equalPanels | **1.53 / 0** | 1.3–2.3；5 个面板宽度 300/360/412/500/592 全不等 |
| headerBars / cardGrid / whiteCards | **0 / 0 / 0** | 无仪表盘味 |
| panels / saturatedPanels | **0 / 0** | paper 面板 `rx=0` 不计入圆角面板；无高饱和面板 |
| flowArrows | **4** | ≥2；3 条跨面板主流程箭头 + 1 条反馈回路 |
| dashedZones / dashed | **4 / 0** | ≥1；反馈虚线、Feedback 分隔线、图例分隔线、图例虚线样例；无虚线容器 |
| stepBadges | **4** | ≥2；Planner/Tool Use/Memory/Critic 各 1 个 `step_badge` |
| customIllustrations / threeD / assets | **7 / 1 / 0** | `step_badge`×4、`doc_stack`、`database`、`code_window`；1 个 3D `slab` |
| genericIcons | **0** | ≤0.7 |
| shadowDensity / rxUniformity | **0 / 0** | 无阴影；圆角仅 4/6 两级 |
| pastelArea / satArea / whiteArea | **0.39 / 0 / 0.20** | pastelArea ≤0.45；高饱和面积 0；底行浅灰面板不计入白/粉彩 |
| medianTextPctW（SVG 级） | **1.55%W** | 阈值 1.0%（1160px 双栏档） |
| grayTextPct | **4%** | ≤18%（仅代码行号） |
| inkStrokePct | **84%** | ≥40% |
| fills | **26** | ≤60 |
| hueFamilies / saturatedHues | **4 / 3** | ≤4；蓝/绿/琥珀/玫红 + 中性墨色 |
| typeSizes | **6** | ≤7（24 / 20 / 18 / 15 / 13.2 / 12.3） |
| textColors | **5** | ≤5（`#111827` / `#475569` / `#9f1239` / `#ffffff` / `#94a3b8`） |
| strokeWidths | **3** | ≤6（1.0 / 1.2 / 2.2；table 行线 0.7 为内部 `<line>`，不计入） |
| radii | **2** | ≤5（4 / 6） |
| nearAlign | **0** | ≤12（全部坐标落在 4px 网格） |

### 2.3 geometry（L1 硬门 + advisory）

- 硬门：`overlap=0`、`crossings=0`、`labels=0/0`、`contrast` 检查 51 条文字，最小对比度 **6.44**（≥4.5），0 违例。
- 留白：`coverage=0.795`，`whitespace=0.205`（advisory 通过）。
- 对齐：`withinTolerance=0.953`、`medianDeviation=0`、`maxDeviation=2`、`sharedLines=51`、`sharedEdgeFraction=0.626`（advisory 通过）。
- 层级：字号 `[24, 20, 18]`，步长 `[1.2, 1.111]`，`monotone=true`（advisory 通过）。
- 配色：`chromatic=5`（上限 8）、`neutral=13`（advisory 通过）。
- 色盲：protanopia 0 对、deuteranopia 0 对（advisory 通过）。
- 障碍：`obstacles=0`（advisory 通过；注意 geometry 只检查 `edge` 图元，本图反馈回路用 `path` 绘制，见 §8 gap #11；目检确认不穿任何面板/文字）。
- `clean=true`（全部硬门与 advisory 通过）。

### 2.4 detail-audit / figure-audit

```text
DETAIL PASS [semagram] micro=16 types=5 textBlocks=0 ratio=1.00 concrete=illustration/threeD/data/tokens/math  agent_loop.sema
  blocks: text:28 illustration:7 chip_row:6 line:6 panel:5 math:4 circle:4 code:1 slab:1 heatmap:1 (+ table:1 curve:1)
```

- 微图 16 个（≥6）：`illustration`×7、`chip_row`×6、`slab`×1、`heatmap`×1、`curve`×1；类型 5 种（≥3）。
- 具体产物 5 类：`illustration` / `threeD`（slab）/ `data`（heatmap、curve）/ `tokens`（chip_row）/ `math`。
- 带文字 `rect`（textBoxes）= 0；占比 `micro/(micro+card) = 1.00`（≥0.4）。

### 2.5 像素统计（PIL，1160×760 渲染 PNG）

| 指标 | 本图 | 目标/参考 |
| --- | --- | --- |
| nonwhite | **0.695** | ≥0.50（顶会原图中位 0.574） |
| pastel_frac | **0.307** | 0.15–0.35（顶会原图中位 0.18–0.23） |
| highsat_frac | **0.047** | ≤0.08（顶会原图均值 0.06） |
| white_frac | 0.305 | 顶会原图中位 0.536（本图底行浅灰面板降低白底） |
| colored_frac | 0.296 | — |
| mean_sat_colored | **0.189** | 0.15–0.30 |
| sat_colored_frac | **0.107** | ≤0.42 |

## 3. Retriever：参考图与借鉴点

用 `read` 目检了 5 张同类顶会原图（`docs/gallery/`）：

- **F01**（Agent Planning with World Knowledge Model，NeurIPS 2024，framework）：无图内标题；两块粉彩面板（黄/蓝）+ 大机器人 + 搜索树 + 底部图例；借鉴「无标题 + 粉彩平涂面板 + 角色图例」。
- **HD06**（StrataMem，AAAI 2027，framework）：编号分区 1/2/3、真实视频帧、表格/卡片、虚线分隔、密集信息；借鉴「编号徽章 + 真实产物（表格/帧）+ 虚线分区」。
- **HD11**（OpenSearch-VL，NeurIPS 2026，pipeline）：编号步骤 1–5、虚线分组框、真实图像、勾/叉、阶段间箭头；借鉴「编号步骤 + 虚线分组 + 示例输入/输出 + 流程箭头」。
- **HD13**（SkillFM，ICLR 2027，pipeline）：虚线分区、代码/公式框、流程箭头、小标签；借鉴「虚线分区 + 代码/公式节点 + 流程式版式」。
- **HD20**（Act First, Reason Later，ICLR 2027，conceptual）：真实帧、编号步骤、虚线反馈箭头、公式节点；借鉴「虚线反馈回路 + 公式节点 + 同一示例贯穿」。

共同点：**没有图内大标题**；面板平涂/细边/无阴影；真实产物（照片/代码/表格/数据图）；字号大；内容密；流程式不等宽版式；编号徽章 + 虚线分区 + 图例。

## 4. Planner：结构规划（12 行）

1. 画布 1160×760（宽高比 1.53，落在 1.3–2.3），白底 Arial，`snap=4`，`rect_rx=0`。
2. 无图内标题/副标题/venue 徽章；图内只有面板标题（24px，1.33× 正文 18px）。
3. 上行 3 个不等宽粉彩 `panel style=paper`：Planner 300（蓝 `#eaf4ff`）、Tool Use 360（绿 `#e6f7ec`）、Memory 412（琥珀 `#fff6df`）；全部直角、无描边、无阴影。
4. 下行 2 个不等宽浅灰 `panel style=paper`：Feedback & revision 500、Critic 592（51%W，主锚点）；`#e8edf3` 平涂 + 细浅边 `#cbd5e1` sw=1.0、rx=0、无阴影。
5. 阶段标题：`illustration kind=step_badge` ①–④（size=40，r=10.7，深色底白字）+ 24px 粗体深色标题；Feedback 为支撑面板，无编号。
6. 主流程：3 条跨面板箭头（`line`，sw=2.2，`arrow_size=7`，`arrow_units=px`）连接 Planner→Tool Use→Memory→Critic（Memory 向下进入 Critic）。
7. 反馈回路：Critic 左缘 → 面板间 20px 通道 → 行间 40px 通道 → Planner 底缘的正交折线（`path`，玫红 `#9f1239`，sw=2.2，`dash="6,4"`，`label="feedback"` 白底圆角 pill），不穿任何面板/文字。
8. Planner：`doc_stack` 示例输入 `issue.md` + `csvkit #412` + `fix testEmptyRow`；`chip_row` 计划 token `read,edit,test,done`；公式 `\pi_\theta(a_t \mid s_t, m_t)` + `policy`。
9. Tool Use：`code` 补丁块（`csvkit/parser.py`，5 行 Python，行号 + 关键字/字符串着色，15px）；`chip_row` 工具调用 `read,patch,test`。
10. Memory：`database` + 3D `slab`（4 层琥珀）+ `episodic buffer` / `top-k = 3` / 槽位 `patch,test,log`；4×4 `heatmap` 检索注意力（R1–R4，色条 0–1）。
11. Critic：`table` 每轮结果（Round/Patch/Tests/Score，3 行）+ `curve` 成功率（42→78→94，整数刻度 40/70/100）+ 裁决 chips `revise,revise,accept` + 公式 `r_t \geq \tau \Rightarrow \mathrm{accept}`。
12. Feedback & revision：`code_window` 示例输出 `review.md` + 裁决 chips + 虚线分隔 + `memory update` 公式 `m_{t+1} = m_t \oplus (a_t, o_t, r_t)` + `t \leftarrow t + 1` + `next plan` chips `edit,test,done`；底部图例覆盖 4 个模块色 + 虚线反馈 + `example: csvkit #412`。

## 5. Stylist：round 13 硬规则落地（19 条自检）

| # | 规则 | 本图落地 |
| --- | --- | --- |
| 1 | 禁止图内标题/副标题/venue 徽章 | `figureTitle=0`、`subtitle=0`、`venueBadge=0`；无顶部标题带；只有 24px 面板标题（1.33× 正文）。 |
| 2 | 面板平涂，不要卡片 UI | 5 个面板全部 `style=paper`、`rx=0`、无阴影；上行粉彩平涂、下行浅灰 `#e8edf3` + 细浅边 `#cbd5e1` sw=1.0；`panelShadow=0`、`panelRxUniform=0`、`rxUniformity=0`。 |
| 3 | 禁止图标贴片 | `icons=0`、`iconTiles=0`；7 个 `illustration`（`step_badge`×4、`doc_stack`、`database`、`code_window`）+ 1 个 3D `slab`。 |
| 4 | 每图 ≥2 类真实产物 | `mediaArtifacts=6`：`code`（补丁）、`table`（每轮结果）、`heatmap`（检索注意力）、`curve`（成功率）、`doc_stack`（issue.md）、`code_window`（review.md）；另有 `slab` 3D。 |
| 5 | 字号放大 | `textScale=1.72%W`（DSL 文本中位 20px）；SVG 中位 `1.55%W`；文本三级 24/20/18（步长 1.2/1.111）；数据标签 15px；代码行号 13.2px；徽章 12.3px。 |
| 6 | 真实数据 | 同一具体示例：`csvkit #412`、`testEmptyRow`、`parse_row`、`11/12 → 12/12 → 13/13`、`0.42 → 0.78 → 0.94`、`revise → revise → accept`；`genericLabels=0`、`placeholderTokens=0`。 |
| 7 | 流程式版式 | 5 个不等宽面板（300/360/412/500/592）；Critic 592=51%W ≥40%W 主锚点；4 条跨面板箭头；`equalPanels=0`、`cardGrid=0`、`flowArrows=4`。 |
| 8 | 虚线分隔分区 | 反馈回路 `dash="6,4"`；Feedback 内分隔线 `dash="4,4"`；图例分隔线 `dash="4,4"`；图例虚线样例；`dashedZones=4`、`dashed=0`（无虚线容器）。 |
| 9 | 编号步骤用圆形徽章 | 4 个 `illustration kind=step_badge`（①–④，size=40，r=10.7，深色底白字）；`stepBadges=4`。 |
| 10 | 质感层次 | 7 个多色插图 + 1 个 3D `slab` + `code`/`table`/`heatmap`/`curve` 真实产物；线宽 1.0/1.2/2.2（table 行线 0.7 为内部线）；圆角 4/6 两级；按 round 13 平涂规则不使用面板阴影/渐变，3D 层次由 `slab` 分层色承担。 |
| 11 | 信息密度 | `micro=16`、`types=5`；主锚点 Critic 592×320（51%W × 42%H）；次锚点 code 328×120、table 340×128、heatmap 132×160、curve 204×176；nonwhite 0.695。 |
| 12 | 禁止仪表盘味 | `headerBars=0`、`cardGrid=0`、`whiteCards=0`、`panels=0`（paper 直角）、`flowArrows=4`、`dashedZones=4`、`stepBadges=4`、`genericIcons=0`。 |
| 13 | 零渲染硬伤 | `nativeCode=0`、`pseudoMath=0`；SVG 无 `[native code]` / `function` / `undefined` / `NaN`；公式全部用 `math` 原子（`\pi_\theta`、`m_{t+1}`、`r_t \geq \tau`、`t \leftarrow t + 1`）。 |
| 14 | 图内不放免责批注 | `disclaimers=0`；无「示意/非真实/illustrative/schematic/not real/placeholder」。 |
| 15 | 克制配色与视觉重心 | 4 个低饱和强调色（蓝 `#3b5b9a` / 绿 `#2f6b4a` / 琥珀 `#8a5a2b` / 玫红 `#9f1239`）+ 墨色 `#111827`/`#475569` + 浅灰 `#e8edf3`；`hueFamilies=4`、`saturatedHues=3`、`chromatic=5`、CVD 0 对；图例覆盖 4 个模块色 + 反馈虚线；面板边框统一中性 `#cbd5e1`，不承载语义。 |
| 16 | One-Example-Through-All | `csvkit #412` / `testEmptyRow` / `parse_row` 从 Planner 输入 → Tool Use 补丁 → Memory 槽位 → Critic 表格/曲线/裁决 → Feedback review.md/next plan 全程一致。 |
| 17 | 不放「假数据图表」 | 曲线只用整数刻度 40/70/100，数值 42/78/94 与表格 Score 0.42/0.78/0.94 一一对应；无小数刻度、无免责声明；表格是每轮示例结果，不是编造的对比实验。 |
| 18 | 反馈回路走外轨 | 虚线正交折线 `M 544 524 H 534 V 344 H 164 V 324` 沿面板间 20px 通道 + 行间 40px 通道走外轨，不穿任何面板/文字；`obstacles=0`；宽高比 1.53；Critic 51%W；`equalPanels=0`。 |
| 19 | 统一英文排版 | 图内全部规范英文；Arial 无衬线 + Times New Roman 数学 + Consolas 代码；线宽 1.0/1.2/2.2；圆角 4/6；无图标贴片。 |

## 6. 生成轮次与每轮改动

共 **4 轮**（首稿 + 3 轮看图/审计迭代），每轮都跑 `style-audit`、`verify --design --strict --geometry` 并渲染 PNG 目检。

**审计拦截项**：4 轮 `style-audit` 均为 **0 告警**、`verify` 均 PASS，没有触发审计拦截；迭代由目检（字号、语义色冲突、留白）与像素统计（nonwhite 0.401 → 0.695）驱动。

### 轮 1（r1）：完全重写首稿

- 从 round 12 的「图内大标题 + 副标题 + 4 个 rx=16 深边阴影面板 + 图标贴片 + 编造曲线」重写为「无标题 + 5 个 `panel style=paper` 平涂面板 + 真实产物 + 编号徽章 + 虚线外轨反馈」。
- 首稿：1160×780；上行 3 个粉彩面板（300/360/412），下行 2 个白底细边面板（540/552）；`code`/`table`/`heatmap`/`curve` 14px；曲线绿色；底部图例。
- 门禁：verify PASS、style-audit **0 告警**、geometry clean=true；`textScale=1.55`、`mediaArtifacts=6`、`figureTitle=0`、`panelShadow=0`、`iconTiles=0`、`genericLabels=0`。
- 目检：版式成立，但底行偏高、表格/代码字号偏小、曲线绿色与 Tool Use 语义色冲突、Feedback 面板右下偏空。

### 轮 2（r2）：收紧底行 + 放大数据字号 + 中性曲线

- 画布 1160×780 → 1160×760；底行面板高 340 → 320；图例上移 20px。
- `code`/`table`/`heatmap`/`curve` 字号 14 → 15；曲线系列色 `#2f6b4a` → 中性墨色 `#1e293b`，避免与 Tool Use 绿色语义混淆。
- 门禁：verify PASS、style-audit 0 告警；`typeSizes=6`、`textScale=1.55`、`pastelArea=0.39`、`nearAlign=0`。
- 目检：表格/代码更易读；底行更紧凑；曲线不再抢模块语义色。

### 轮 3（r3）：强化主锚点 + 补全反馈闭环

- Critic 面板 552 → 592（51%W，主锚点），Feedback 面板 540 → 500；通道中心移到 x=534，反馈路径改为 `M 544 524 H 534 V 344 H 164 V 324`。
- Critic：表格 320 → 340 宽；曲线 184×148 → 204×176；内容整体右移/放大。
- Feedback：新增 `next plan` 标签 + `chip_row` `edit,test,done`，展示反馈后跳过 `read` 的修订计划，补全「反馈 → 下一轮计划」闭环。
- 门禁：verify PASS、style-audit 0 告警；`textScale=1.72`、`flowArrows=4`、`equalPanels=0`、`aspectRatio=1.53`。
- 目检：主次更清楚（Critic 明显大于其余面板）；Feedback 右下不再空；反馈路径仍在空白通道内。

### 轮 4（r4，最终稿）：底行浅灰平涂 + 密度校准

- 底行 2 个面板填充 `#ffffff` → `#e8edf3`（浅冷灰，平涂、无阴影、细浅边 `#cbd5e1`），提高信息密度并让白色 `code`/`table` 块从底板上浮出。
- 像素统计：nonwhite 0.401 → **0.695**；pastel_frac 0.302 → 0.307；highsat_frac 0.047；white_frac 0.599 → 0.305；mean_sat_colored 0.189；sat_colored_frac 0.107。
- 审计：`pastelArea` 保持 0.39（`#e8edf3` 既不计粉彩也不计白底）；`whiteArea=0.20`；0 告警。
- 最终微调：Critic 公式 `x=600 → 560` 与 `Verdict` 左对齐；更新文件头注释。
- 最终门禁：verify PASS、style-audit 0 告警、geometry clean=true、detail-audit PASS、complexity 268 primitives / 39KB。

## 7. 审美自评

- **版式**：1160×760（1.53）；上行 3 个不等宽粉彩面板（300/360/412），下行 2 个不等宽浅灰面板（500/592）；Critic 592=51%W 作主锚点；4 条跨面板箭头；反馈虚线沿 20px 列通道 + 40px 行通道走外轨；底部图例条。全部坐标落在 4px 网格，`nearAlign=0`、`withinTolerance=0.953`、`sharedEdgeFraction=0.626`。
- **层级**：3 级文本 24/20/18（步长 1.2/1.111），数据标签 15，代码行号 13.2，徽章 12.3；中位字号 1.55%W（SVG）/ 1.72%W（DSL），接近顶会原图均值 1.87%W；缩到 50% 仍能读出循环、补丁、表格、热图与曲线。
- **配色**：蓝/绿/琥珀/玫红 4 个低饱和强调色 + 墨色 + 浅灰；`hueFamilies=4`、`saturatedHues=3`、`chromatic=5`、CVD 0 冲突；图例覆盖全部语义色；面板边框中性，不承载语义。
- **质感**：`code` 语法着色、`table` 表头/斑马行、`heatmap` 4×4 注意力 + 色条、`curve` 折线 + marker、`doc_stack`/`database`/`code_window` 手绘插图、3D `slab`；无阴影/渐变（按 round 13 平涂规则）；纯矢量 0 `<image>`。
- **不足**：① 主题是通用智能体循环，没有照片/渲染类真实图像锚点，真实产物以代码/表格/热图/曲线为主；② 底行浅灰面板使 `whiteArea=0.20`（style-audit）/ 0.305（PIL），低于顶会原图中位 0.52，但换来了 nonwhite 0.695 与更清楚的区域分层；③ 曲线是同一示例的每轮得分（42/78/94），不是论文实验曲线，已用整数刻度并与表格数值对齐、不加免责声明；④ `issue.md`/`review.md` 用 `doc_stack`/`code_window` 插图表示，不是真实文件截图；⑤ `revise,revise,accept` 裁决 chips 在 Feedback 与 Critic 各出现一次，属于有意的跨面板一致性，略有重复。

## 8. 引擎与流程 gap 清单（按影响排序）

1. **`code` 标题条硬编码颜色/字号**：`title=` 会额外产生 `#334155` 文本色与 `0.92×` 字号；为守住 `textColors≤5` 与 `typeSizes≤7`，本图省略了代码标题条，改用 `text` 标签 `csvkit/parser.py`。建议标题色可配或复用正文色。
2. **`code` 行号硬编码 `#94a3b8` 与 `0.88×` 字号**：行号会新增一个灰文本色与一个字号（13.2px）；本图靠 `step_badge` 12.3px 与行号 13.2px 仍控制在 6 个字号。建议行号颜色/字号可配，或 `style-audit` 跳过代码内部文本。
3. **`table` 行分隔线用 `0.7×` 线宽**：`table` 的 `sw=1.0` 会额外产生 `0.7` 线宽；`style-audit` 只统计 `rect/polygon/circle/path`，`<line>` 不计入，因此本图 `strokeWidths=3`（1.0/1.2/2.2）未受影响；若后续把 `line` 纳入统计会多一级线宽。建议行线复用 `sw` 或固定 1.0。
4. **`table` 列宽等分**：`w/ncol` 等分，长单元格会溢出到相邻列；本图把 `drop empty rows` 缩成 `drop rows` 并把表宽加到 340 才放下。建议支持逐列宽度或自动收缩。
5. **`heatmap` 色条画在 `w` 之外**：`colorbar=1` 的色条在 `x+w+8`，刻度再向右延伸；声明的 `w` 不包含色条，布局时容易撞右边界。本图把 `w` 从 160 收到 132 才留出刻度空间。建议把色条宽度计入 `w` 或提供 `colorbar_w` 总宽语义。
6. **`heatmap` ylabels 在网格左侧**：与左列内容（本图 Memory 槽位 chips）容易碰撞；本图去掉 ylabels，只保留 xlabels `R1–R4`。建议支持 `ylabel_pos=right` 或自动预留左侧空间。
7. **`style-audit` 的 `panels` 只统计 `rx≥6` 的面板**：`panel style=paper`（`rx=0`）不计入 `panels`，导致 `stepBadges` 的 `panels>=2` 前置条件被跳过；本图有 4 个徽章不受影响，但若只用 1 个徽章也不会告警。建议把 paper 面板计入 `panels`（或单独统计）。
8. **`style-audit` 的 `pastelArea` 不区分「浅灰纸面」与「白底」**：`#e8edf3` 既不计粉彩也不计白底，`whiteArea` 降到 0.20；这正好用来提高 nonwhite 而不触发 `pastelArea>0.45`，但指标语义上缺少「中性纸面」桶。建议增加 `neutralPaperArea` 或说明口径。
9. **`style-audit` 的 `typeSizes` 计入 `code`/`table`/`step_badge` 内部字号**：作者文本 3 级（24/20/18）+ 数据 15 + 代码行号 13.2 + 徽章 12.3 = 6，已接近 7 上限；再加一种数据字号就会告警。建议内部原子字号不计入或按 `data-size` 只计一次。
10. **`style-audit` 的 `textColors` 计入内部原子文本色**：代码行号 `#94a3b8`、代码标题 `#334155`、徽章白字 `#ffffff` 都会计入；本图恰好 5 种（`#111827`/`#475569`/`#9f1239`/`#ffffff`/`#94a3b8`），再加一个强调色文本就会告警。建议排除 `code`/`table`/`illustration` 内部文本色。
11. **`geometry` 的 `edges` 只读 `edge` 图元**：`line`/`path` 箭头不进 `#layer_edges`，因此 `obstacles`/`crossings` 不会检查它们；本图反馈回路用 `path`（为了 18px pill 标签与虚线样式），`obstacles=0` 是「无 edge」而非「已检查 path」。目检确认路径不穿面板/文字。建议把带 `arrow=` 的 `line`/`path` 纳入 geometry 边检查，或明确文档说明。
12. **`path` 多段折线的标签定位**：`label=` 取路径中点，多段正交路径的中点不一定落在最长段；本图标签落在水平段上，但若路径比例变化可能落到竖段。建议支持 `label_seg=` 或最长段中点。
13. **`curve` 图例固定右上**：与上升曲线末端冲突；本图用 `legend=0`，靠表格与轴标签表达。建议开放 `legend_pos=top|bottom|outside`。
14. **`step_badge` 内部字号按 24 坐标系输出**：`r=10.7` 输出 `font-size=12.3`，但实际渲染被 `size/24` 放大到约 20.5px；`style-audit` 读到的是 12.3，导致字号统计与视觉不一致。建议输出 `data-size` 或跳过 `illustration` 内部文本。
15. **`verify --design` 仍打印 `NOT delivery-ready`**：未带 `--open` 时与 `report.ok=true` 并列易误读；建议 design 模式区分「design gate passed；PPTX open 未测」。
16. **流程 gap：缺少像素级 nonwhite / pastel / sat 门禁**：本图 nonwhite 0.695 是手工用 PIL 统计后迭代的（r4 改底行浅灰）；`verify`/`style-audit` 只有近似 `pastelArea`/`satArea`/`whiteArea`。建议把 PIL 指标做成 `verify --design` 的 advisory 或 `style-audit --pixels`。

## 9. 结论

- 最终稿 `docs/validation/generation/agent_loop.sema` 通过 `verify --design --strict --geometry`（PASS、geometry clean=true）与 `style-audit` **0 告警**；round 13/13b 全部硬指标达标：`figureTitle=0`、`subtitle=0`、`venueBadge=0`、`panelShadow=0`、`panelRxUniform=0`、`iconTiles=0`、`genericLabels=0`、`textScale=1.72`、`mediaArtifacts=6`、`nativeCode=0`、`pseudoMath=0`、`disclaimers=0`、`aspectRatio=1.53`、`equalPanels=0`、`flowArrows=4`、`dashedZones=4`、`stepBadges=4`、`pastelArea=0.39`、`headerBars=0`、`cardGrid=0`。
- 视觉上从「幻灯片/仪表盘」转为「论文主图」：无图内标题、平涂无阴影面板、无图标贴片、真实代码/表格/热图/曲线、字号放大、流程式不等宽版式、虚线外轨反馈、同一示例贯穿全图。
- 已知限制：无照片/渲染类真实图像锚点；底行浅灰面板使白底占比低于顶会中位；曲线为示例每轮得分而非论文实验曲线；`issue.md`/`review.md` 为插图而非截图。以上均在 §7 如实记录。
