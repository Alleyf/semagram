# 语义手画复刻与引擎进化手册（Replication Playbook）

本手册是「位图 → 语义 Scene → 成图」复刻能力的指导文档：唯一路线是**语义手画**（量图后写 `.sema` 原生图元），
栅格描摹与 PPTX/PDF 导入都不算复刻能力。目标是通过持续复刻不同类型的顶会图，沉淀原子几何元素与绘图流程，
最终做到任意复杂位图都能用有限个可编辑元素精确复刻，并能直接按描述生成高质量、有质感的顶会级图。

## 1. 唯一路线：语义手画

- 参考图只用来量图（`probe.mjs`），候选必须由 `.sema` 原生图元手写而成。
- 栅格描摹（`vectorize.py`）已移除；`import_pptx.py` / `import_pdf.py` 的几何不能当作复刻候选。
- 手画候选放在 `benchmark/candidates/<id>_hand.sema`（或手写 Scene JSON `benchmark/candidates/<id>.scene.json`）。
- 进度指标：`python scripts/benchmark_handdrawn.py` 的 `hand_drawn_pass`（只统计 metadata 里没有
  `source: DrawingML` / `import: PDF display list` 的候选；`.sema` 候选一律算手画）。

## 2. 局部精修 RSI（增删改查）

生成 `.sema` 之后，质检不过时**不重画整张图**，而是用 `iterate.mjs` 做局部精修：

| 动作 | 操作 | 说明 |
| --- | --- | --- |
| 查 | `inspect.mjs <src> [--type text,math] [--id 子串] [--grep 词] [--near x,y]` | 定位元素与行号；`verify.mjs` 的热点已映射到行号/节点 ID |
| 改 | `{op:"shift", id|line, dx, dy}`、`{op:"set", id|line, attr, value}`、`{op:"replace", id|line, from, to}` | 位移、改属性、替换文本/颜色；Scene 支持 `style.*` 与 `scaleFactor` |
| 增 | DSL `{op:"insert", id|line, text, before}`；Scene `{op:"add", value, parent, index}` | 补画缺失图元/节点 |
| 删 | DSL `{op:"remove", id|line}`；Scene `{op:"remove", id}` | 去掉多余图元/节点（删 group 连带子树） |

自动提案：`--propose align`（文字/公式位移；`--align-types text,math,rect,line,path` 可把几何图元也纳入；宏实例自动改 `use` 行）、`--propose palette`（逐形状取参考色）、`--propose remove`
（候选有墨、参考无墨的区域 → 覆盖该区域的元素）。

**门禁与回滚**：每轮只应用一条编辑 → 重渲染 → 整图门禁裁决（`meanAbs` 下降、`inkIoU` 不降、`diffInk` 不增、
12 个 tile 无单区退化）→ 不通过就回滚。`--write` 才写回源文件，`best.*` 始终是当前最优版本。

## 3. 防 RSI 自进化恶化

- **每轮一条假设**：一条编辑、一个理由、一个假设，结果写进 `report.json`（接受/拒绝/原因）。
- **整图门禁 + 局部不退化**：见上；局部收益不能以其他区域退化为代价。
- **轮次与渲染预算**：`--rounds` / `--render-budget` 封顶，避免无限自旋。
- **阈值只收紧不放宽**：不得为了过门下调 `maxMean` / `minIoU` 或 benchmark 阈值。
- **保留旧稿**：每轮产物在 `rounds/` 下，`best.*` 可回溯；不覆盖历史。
- **跨图回归门**：`node scripts/regression_gate.mjs` 冻结一组手画复刻基线（指标/清单/引擎指纹），
  引擎改动后重跑，任一图退化超过漂移阈值即失败；允许一图改善，但不允许任何一图退化。
- **规则改动需人工复核**：跨图规则（写入 skill/引擎的通用规则）必须在独立留出图上复测并人工确认。

## 4. 并行复刻（subagents）

- 按图型分批：conceptual / architecture / framework / pipeline / teaser / taxonomy，每批每种图型 1 张。
- 每个 subagent 独立工作树/分支，只写自己的 `benchmark/candidates/<id>_hand.sema` 与报告，不改共享引擎文件；
  引擎缺口写成 gap 清单交回整合者。
- 每个 subagent 的循环：`probe` → 手写 `.sema` → `verify --fast --strict` → `iterate --propose align/palette/remove`
  → 记录指标与热点 → 报告。
- 整合者：汇总 gap、串行改引擎、跑回归门、合并分支。

## 5. 原子几何元素沉淀（粒度原则）

**原子 = 不可再分的基础图元**（`rect` / `circle` / `ellipse` / `line` / `poly` / `path` / `text` / `math` /
`arrow` / `brace` / `wave` / `zone` / `banner` …）**或自包含的图标/贴图/logo**（robot、book、pin、check、
cross、graph、doc…），整体使用、不再拆。

**不是原子**：中间复合体（「带标题和箭头的卡片」「一个面板」）——由原子经 `def/use` 宏或 group 组合，不新增图元。

判定顺序：
1. 能再拆成更小的、仍有独立语义的图元 → 不是原子（用组合）。
2. 拆开后不能作为整体复用 → 保持整体（icon/logo）。
3. 在 ≥2 张不同图里重复出现 → 才值得沉淀为原子或宏。

每个原子配测试，并在 `docs/ATOM_CATALOG.md` 记「粒度判定 → 适用图型 → 实测参数」。

## 6. 流程与度量

1. 量图：`node skills/semagram-figure/scripts/probe.mjs ref.png --json`
2. 手写 `.sema`（显式像素坐标；公式用 `math`；文字用 `text`；容器用 `zone`/`rect`+`dash`）
3. 质检：`node skills/semagram-figure/scripts/verify.mjs fig.sema --ref ref.png --outdir out --fast --strict`
4. 局部精修：`node skills/semagram-figure/scripts/iterate.mjs fig.sema --ref ref.png --propose align --rounds 8`
5. 回归门：`node scripts/regression_gate.mjs`
6. 基准报告：`python scripts/benchmark_handdrawn.py`
7. 过门交付：每过门一张图，导出可下载 SVG 并在汇报里附上：
   `node bin/semagram.mjs benchmark/candidates/<id>_hand.sema -o docs/validation/hand_drawn/<id>.svg`
   （Scene 候选改用 `node bin/scene.mjs`），同时更新 `docs/validation/hand_drawn/contact_sheet.jpg`。

门禁：
- `verify --fast --strict`：`meanAbs ≤ 14`、`inkIoU ≥ 0.45`（复刻基线）。
- benchmark：vector 门 `SSIM ≥ 0.90`、`IoU ≥ 0.85`、`MAE ≤ 0.05`，结构门（text ≥ 3、几何 ≥ 10、无位图）。
- `verify` 的 `complexity` 门（微观图元数 + 宏观 SVG 体积）：图元总数 ≤ 1500、单一类型 ≤ 800、SVG ≤ 1.5MB；超限说明细化方式有问题（逐格 rect 网格、栅格描摹、过细纹理），应改用原子/嵌入位图/密集 `heatmap` 自动栅格化。可用 `--max-primitives`/`--max-per-type`/`--max-svg-kb` 临时覆盖。
- 按描述生成路径的风格与 Critic 清单见 `docs/STYLE_GUIDE.md`（PaperBanana 式 Retriever → Planner → Stylist → Visualizer → Critic）。

当前基线（阶段 2 第十三轮之后）：48 张原图，手画候选 **19 张**（A01 / A02 / A03 / C01 / C02 / C03 / F01 / F02 / F03 / HD01 / P01 / P02 / P03 / S01 / S02 / S03 / T01 / T02 / T03），
`hand_drawn_pass` **15 张**：HD01（SSIM 0.940 / IoU 0.921 / MAE 0.013，11 张嵌入位图照片）、C02（0.926 / 0.926 / 0.024，18 张嵌入位图照片）、
S01（0.924 / 0.915 / 0.027）、S03（0.907 / 0.939 / 0.022，4 张嵌入位图 3D 曲面插图 + 6 个密集 heatmap 自动栅格化）、P03（0.904 / 0.986 / 0.023，17 张嵌入位图猫图）、
C03（0.902 / 0.972 / 0.030，15 个 4×4 矩阵网格为 `heatmap` 图元）、S02（0.902 / 0.964 / 0.023，6 张嵌入位图缩略图）、T01（0.900 / 0.988 / 0.030，4 个 logo 贴图 + 13 处文字亚像素精修，第十二轮过门）、
A01（0.883 / 0.954 / 0.031，照片嵌入位图）、A03（0.855 / 0.949 / 0.039）、P02（0.853 / 0.877 / 0.028）、T03（0.852 / 0.972 / 0.032）、F01（0.852 / 0.990 / 0.038）、P01（0.851 / 0.942 / 0.031）、
C01（0.850 / 0.805 / 0.033，建筑照片 + Python logo 嵌入位图）。
19 张全部通过结构门（`mosaic_cells` ≤ 400，照片/插图均为 `<image>` 嵌入位图，无位图网格）与 `complexity` 门（图元 122–756、SVG 21–364KB）。

未过门 4 张（括号内为诊断字段 `ssim_soft`，双图 σ=1px 模糊后的 SSIM，不参与门禁）：
- T02 0.871 / 0.990 / 0.029（0.937，只差 SSIM 0.029）、F03 0.843 / 0.851 / 0.039（0.905，IoU 与 MAE 已过，只差 SSIM 0.057）；
- A02 0.757 / 0.876 / 0.055（0.864，IoU 已过，MAE 差 0.005）、F02 0.630 / 0.771 / 0.057（0.800）。

`verify --fast --strict`（`--renderer inkscape`，与 benchmark 门禁同栅格器）：18 张通过（meanAbs 3.39–13.75），1 张未过（F02 15.05）。

第十二轮（`feat/round-12`）要点：10 个「按描述生成」subagent + 4 个复刻 subagent（F02/T02/F03/A02）并行。
T01 过 pixel_gate（SSIM 0.898→0.9004，verify 8.21→8.14，4 个 logo 贴图按参考 WebP 逐像素重裁 + 13 处文字亚像素精修）；A02 verify 13.95→13.75（SSIM 0.753→0.757）；T02 0.843→0.871（verify 8.56→7.83，径向扇区边界线 + 箭头网络修正 + 药丸文字拟合）；F03 0.773→0.843（verify 11.83→9.50，IoU 0.785→0.851 过门；面板几何 + 逐边虚线相位 + 角点延伸 + 粉箭头 + 文字微调）；F02 0.627→0.630（verify 15.22→15.05，文字 blur 拟合）。
引擎/质检：`panel title_style=text|line|bar` + `accent=`、`dot_row`、`chip_row`、`illustration kind=file_stack|step_badge`（共 26 个 kind）、`line/path label=`（白 halo / `label_bg=` 药丸）；`style-audit` 新增仪表盘味与论文图风格检查（`headerBars`/`cardGrid`/`flowArrows`/`hues`/`whiteCards`/`dashedZones`/`stepBadges`/`artifacts`/`genericIcons`/`placeholderTokens`/`shadowDensity`/`rxUniformity`/`pastelArea`/`satArea`）；`figure-audit` 不再把 `panel`/`icon`/`math` 算微图并新增 `concrete` 检查；`icon kind=chart` 补齐（此前静默回退 `cpu`）+ 未知 icon kind 编译期 lint；`mechanism` 面板 ≥2 且未给 `links` 时自动连接相邻面板；`ref_guide` 输出 `anchors`/`examples`/`headerBars`/`flow`/`dashed`；`geometry` 报告按当前引擎重新生成。
第十一轮（`feat/round-11`）要点：5 个复刻 subagent + 2 个引擎 subagent + 3 个「按描述生成」subagent 并行。
A02 过 verify 门（verify 14.57→13.95，SSIM 0.738→0.753）；T01 0.895→0.898（verify 8.39→8.21，差 0.002 过 pixel_gate）、T02 0.834→0.843（verify 8.64→8.56，白色箭头 8→35 条）、F03 0.767→0.773（verify 12.06→11.83）、F02 0.614→0.627（verify 15.64→15.22）。
引擎/质检：`illustration` 再 +8 个 kind（`quadrant`/`radial`/`stack_cards`/`photo_frame`/`render_grid`/`waveform`/`point_cloud`/`matrix`，共 24 个）；`geometry` overlap 局部 `round` 遮蔽修复（`area`/`fraction` 恢复数值）；`math` 补 `\kappa`/`\varphi`/`\vartheta`/`\chi`/`\zeta`/`\eta`/`\iota`/`\nu`/`\xi`/`\upsilon`/`\varrho`/`\varsigma`/`\varpi`/`\Re`/`\Im`/`\aleph`/`\triangle`/`\square`/`\diamond`/`\blacksquare`；`curve ylabel=`（旋转 -90 且避让刻度）、`grouped_bars` 内部字号从 `label_size=` 派生、`bars` x 轴标签复用 `label_size=`、`heatmap colorbar_title=` 避让顶部刻度、格内数值去尾零、`tokens item_colors=`；`geometry` 的 `palette.chromatic` 排除文字色与粉彩填充、`contrast` 解析渐变填充、`rot=-90` 文本用锚点；`icon` 专用分支 `db/gpu/server/lock/clock` 包 `data-prim="icon"` 且 `style=duotone` 输出浅色底。

**按描述生成（generation track）**：`docs/validation/generation/` 下有十张从纯文字描述生成的图（`pipeline_rag`、`conceptual_compare`、`architecture_transformer`、`taxonomy_tree`、`ablation_bars`、`agent_loop`、`training_pipeline_3d`、`paper_wkm`、`paper_diffupac`、`radial_taxonomy`），
均通过 `verify --design --strict --geometry`（geometry 0 违例、style-audit 0 告警、complexity 通过）。生成流程按 PaperBanana 式 Retriever → Planner → Stylist → Visualizer → Critic；风格依据 `docs/TOP_CONFERENCE_ANATOMY.md` 与 `docs/STYLE_GUIDE.md`（§0 二十条「论文图风格」硬规则：禁止图内标题/副标题/venue 徽章、面板平涂无阴影、禁止图标贴片、≥2 类真实产物、字号 ≥1.4%W、真实数据、流程式不等宽版式、虚线分隔、编号徽章、质感层次、信息密度、禁止仪表盘味、零渲染硬伤、不放免责批注、克制配色、One-Example-Through-All、不放假数据图表、反馈回路走外轨、统一英文排版、公式必须真的渲染出来）。
第十四轮：用户评审指出 round 13 生成图仍是「技术海报/课程讲义」而非「顶会 Method Figure」——根因分析 `docs/GENERATION_GAP_ANALYSIS_R14.md`（4 条根因：信息分工错、粗黑描边 + 卡通图标、跨图套模板缺计算图表达力、自动排版溢出；逐张缺陷表）；`STYLE_GUIDE.md` §0 追加第 21–28 条（主图只讲方法与创新、去卡通化、极细描边、计算图表达力不靠大色块分区、零溢出、不重复内容、符号间距、真实数据缩略图）；`style-audit` 新增 round 14 检查（`codeBlocks`/`resultTables`/`lossCurves`/`cartoonIcons`/`panelArea`/`overflow`/`dupContent`/`tightSymbols`/`thickStrokes`）与 `canvas figure=data` 豁免；10 张生成图按 round 14 规则重做（method 类删代码块/结果表/超参表/Loss 曲线，数据类标 `figure=data` 保留数据内容）：全部 `verify --design --strict --geometry` PASS + `style-audit` 0 告警（`codeBlocks=0 resultTables=0 lossCurves=0 cartoonIcons=0 panelArea 0–0.34 overflow=0 dupContent=0 tightSymbols=0 thickStrokes 0–0.16 textScale 1.41–1.55`）；`paper_diffupac`/`paper_wkm`/`training_pipeline_3d`/`architecture_transformer`/`agent_loop`/`conceptual_compare`/`pipeline_rag` 改为白底 + 细浅边（0.8px）+ 张量/矩阵/节点-边图几何，`training_pipeline_3d` 用真实灰度 CT 切片与体素网格、注意力矩阵改非对角，`agent_loop` 去掉重复 `revise/revise/accept` 并修符号间距，`conceptual_compare` token 序列不再溢出。
第二十三轮（`feat/round-23`）要点：共性问题「版式结构（体裁 / 主次层次 / 留白分布）」——用户评审指出 Round 21/22 几乎无肉眼差异（RSI 空转信号），并点名三处结构性缺陷：`ablation_bars` 用流程箭头把柱状图/热力图/折线图/汇总表串成 BI 看板（体裁错，表格本该还给 LaTeX）；`paper_diffupac` 的 Pcap 预处理与 Diffusion 核心创新视觉重量一样（缺视觉锚点）、底部 Targeted Noising 框图例与公式各据一端（208px 空洞）、模块 ③ forward/reverse 箭头浮在最右与扩散链不耦合；`conceptual_compare` 三栏 Token 胶囊 `w=31/32/48`、`gap=3/3/6`、`h=28/28/32`（左中挤、右宽）且注意力矩阵缺 Query/Key 方向提示。`style-audit` 新增 4 个结构指标：`dataFigureArrows`（`figure=data` 画布上「图表→图表」串联箭头 ≥2 告警；树边/注释箭头只碰一个数据图元不误报）、`panelSlack`（面板内内容 bbox 距右/下边 >18% 告警）、`emptyGap`（面板/`zone` 容器内内容 x 区间合并后出现 >12% 宽内部空洞告警；`heatmap` colorbar/刻度、`chip_row`/`tokens`/`dot_row` 整行宽度计入 bbox）、`coreWeight`（`figure=method` 且 ≥2 阶段容器时，阶段标题同字号同墨色且无 accent bar/加粗描边面板 → 告警）；并修正 4 条既有口径：`equalPanels` 对 `figure=data` 豁免（等高子图是正确做法）、`(a)(b)(c)` 子图标签计入 `stepBadges`（新增 `subplotLabels`）、`artifacts` 对 `figure=data` 豁免、`inkOutline` 在结构描边总数为 0 时跳过；`figure-audit` 的 `DATA_ATOMS` 补上 `grouped_bars`（此前缺失导致纯数据图走不进 `pureData` 分支，`verify --design --strict` 误判 `ablation_bars` 为 text-box heavy）。Dev 修复 6 张：`ablation_bars` 体裁重做（画布 1400×800→1400×600，删 4 条流程箭头 / 5 个 step_badge / 虚线分隔 / Datasets 小图 / Accuracy summary 汇总表，改 3 个等高子图 `(a) Accuracy by method` / `(b) Relative gain vs. KitNET` / `(c) Training convergence`，同 y=104 同 h=456 同 `label_size=16`，共享图例置顶 22px + 一条虚线分隔；`textScale` 1.09→1.57%W、`internalTextScale` 1.07→1.14%W）；`paper_diffupac` 阶段 ③ 标题 21→26px 琥珀色 + 面板左侧 5px accent bar、阶段 ①② 标题 21→20px 降级、`S_benmal` 移到 FAISS 输出箭头旁 / `z_0` 回左列、forward/reverse 箭头从 1056/1080 移到 1030/1062 并用 y=240/384 两条横线括在 z_0…z_T 链上（标签移到箭头尖端）、底部条热图 300→440 宽 + 图例竖排 + `L_VLB` 居中右半区（空洞 208px→0）；`conceptual_compare` 三栏胶囊统一 `w=32 h=32 gap=4 size=15`、三块矩阵统一 284×284、面板宽 304/316/472→316/316/460、每个矩阵上方加 `Key →` / `Query ↓` 16px 提示并删掉重复的「query rows · key cols」、三栏底部公式/结论/注释同一 y 节奏；`agent_loop` Critic 24→28px 深红 + 左侧 accent bar；`pipeline_rag` Rerank 22→26px + 左侧 accent bar，并把 33 处 18px 正文提到 19px（`textScale` 1.45→1.53%W，清掉上一轮遗留差距）；`training_pipeline_3d` Transformer 20→24px + 左侧 accent bar。盲评（随机盲序，前 = Round 22 提交版渲染）：`ablation_bars` 9.5→18.0、`paper_diffupac` 15.5→18.0、`conceptual_compare` 14.5→18.0、`agent_loop` 17.0→17.5、`pipeline_rag` 17.0→17.5、`training_pipeline_3d` 16.5→17.0（6 张合计 90.0→106.0，+16.0，6/6 提升 0 退化）；其余 4 张 Dev 逐像素一致。门禁：`npm test` 绿（新增 8 组 round 23 style-audit 断言）；`regression_gate` 19/19（meanAbs 169.21→169.58、inkIoU 15.794→15.783 不变，未改引擎）；`qa_gate` 生成 Dev 7/7、生成 Holdout 3/3、复刻 Dev 11/11、复刻 Holdout 3/8；`style-audit` 生成 Dev 7/7 ok、生成 Holdout 3/3 ok；`verify --design --strict --geometry` 生成 11/11 PASS；`geometry:all` 无 diff。`STYLE_GUIDE.md` §0 新增第 35–37 条。新发现漏检：`dupContent` 抓不到重复的文字事实（`training_pipeline_3d` 底部条重复 PSNR/KiTS19/64×64×32/objective）、`conceptual_compare` learned-sparse 矩阵数据偏密、`agent_loop` 示例数字与 test-group 网格不自洽、`pipeline_rag` bi-encoder 矩阵行标签与 query token 不一致、`ablation_bars` Δ 公式仍偏小（19px）。
第二十二轮（`feat/round-22`）要点：共性问题「内部图元文字（颜色/字号）硬编码、不可 token 编辑，且内部文字字号普遍低于 1.0%W、标签压盖漏检」——Round 20 只把内部图元描边 token 化，文字仍写死 `#111827`/`#1e293b`/`#0f172a`/`#475569`/`#94a3b8` 与 8.5–11.5px 字号，`style` 指令与 `topconf` 档覆盖不到；10 张生成图内部图元文字中位字号 1.07–1.50%W（ablation_bars 1.07、pipeline_rag 1.13、conceptual_compare 1.19、radial_taxonomy 1.25、architecture_transformer 1.29、training_pipeline_3d 1.33、paper_wkm 1.33、agent_loop 1.38、paper_diffupac 1.47、taxonomy_tree 1.50），而 `style-audit` 的 `textScale` 只统计 DSL `text` 行、`geometry`/`qa_gate` 只看到 DSL `text`/`math`，内部标签再小或相互压盖都不告警。引擎新增 42 个内部图元文字 token（`STYLE_TOKENS` 65→107：`bars.label_color/value_color/label_size`、`grouped_bars.*`、`curve.label_color/label_size`、`heatmap.label_color/cell_ink/cell_ink_light/label_size`、`table.color/header_color/size`、`code.color/title_color/lineno_color/comment_color/string_color/number_color/keyword_color/size`、`vec.label_color/top_color/label_size/top_size`、`slab.label_color/label_size/side_label_size`、`box3d.label_color/label_size`、`wave.label_color/label_size`、`dot_row.label_color/label_size`、`badge.color/size`、`chip_row.size/color`、`tokens.size/color`）；`topconf` 档下文字色走 `ink`/`muted` token（`style ink=` 会传播到内部标签），字号比 legacy 大 1–1.5px（`bars`/`grouped_bars`/`curve`/`heatmap` 9.5→10.5、`vec` 11.5→12、`slab` 8.5/9.5→9.5/10.5、`box3d` 11.5→12、`wave` 10→10.5、`badge` 10.5→11、`chip_row` 11→11.5、`tokens` 10.5→11），legacy 保持原值（复刻回归 0 变化）。`style-audit` 新增 `internalTextScale`（编译后 SVG 中内部图元文字中位字号占画布宽，`figure=` 画布 <1.0%W 告警）与 `labelFit`（`grouped_bars` 组标签槽、`heatmap` 列宽、`table` 列宽、`chip_row`/`tokens` 芯片宽、`bars dir=h` 的 `label_w` 与 Arial advance 宽度表比对，超出告警）。Dev 修复 3 张：`paper_diffupac` MUM `chip_row` 宽 56→64 / gap 6→4（`[MASK]` 58px 超出 56px 芯片，`labelFit` 首次检出）、`conceptual_compare` 7 处 `chip_row` 14→15（`internalTextScale` 1.19→1.27%W）、`ablation_bars` 的 `table`/`curve`/热图格内数值/`5-seed mean`/Δ 公式放大 1–2px（`grouped_bars` 13 与 `bars` 15 已到槽宽上限保持不动）。盲评（随机盲序）：`paper_diffupac` 16.5→17.5、`ablation_bars` 15.0→15.5、`conceptual_compare` 17.0→17.5（合计 48.5→50.5，+2.0）；其余 4 张 Dev 与 3 张 Holdout 字节一致。门禁：`npm test` 绿（新增 §51 内部文字 token 测试 + `internalTextScale`/`labelFit` 断言）；`regression_gate` 19/19（meanAbs 169.21→169.58、inkIoU 15.794→15.783 不变）；`qa_gate` 生成 Dev 7/7、生成 Holdout 3/3、复刻 Dev 11/11、复刻 Holdout 3/8 均不变；`style-audit` 生成 Dev 7/7 ok、生成 Holdout 2/3 ok（`pipeline_rag` textScale 1.45 已知差距）；`verify --design --strict --geometry` 生成 Dev 7/7 PASS。`STYLE_GUIDE.md` §0 新增第 34 条。
第二十一轮（`feat/round-21`）要点：共性问题「同一信息在图内重复出现（重复公式/图例、表格逐格复制图表数值）」——盲评最低的两个分正是它：`paper_diffupac` 底部条重复了右列的 `q(z_t|z_{t-1})` / `p_θ(z_{t-1}|z_t)` 公式与 forward/reverse 标签（Conciseness 4.0），`ablation_bars` 的 Accuracy summary 表逐格复制了分组柱状图的 12 个数值（Conciseness 3.5 / Readability 3.5）；`radial_taxonomy` 的 Survey corpus 表 Papers 列与 Papers per family 柱状图数值完全相同。质检：`style-audit` 的 `dupContent` 从「只查短 `chip_row` 重复」扩展为三类——短 `chip_row` 重复、公式重复（`math expr` 长度 ≥8 且含字母与 `\ ^ _ =`，排除 `d = 256` 这类维度标注）、表格数值与图表重复（表格数值格 ≥3 且 ≥60% 出现在同一张 `bars`/`grouped_bars`/`curve` 的数值里）；`tests/tooling_tests.mjs` 新增三类断言（含「Mean/Rank 汇总表不算重复」的反例）。Dev 修复 3 张：`paper_diffupac` 删掉底部条的 forward/reverse 图例行（右列保留公式与标签），图例点与 `L_VLB` 与热图垂直居中；`ablation_bars` 的 Accuracy summary 表改为 `Method | Mean Acc | Rank`（94.2/87.7/84.6/82.1，1–4）；`radial_taxonomy` 的 Survey corpus 表删掉 Papers 列（计数保留在柱状图），Models 列获得更宽空间。盲评（随机盲序）：`paper_diffupac` 14.5→16.5、`ablation_bars` 12.5→14.5、`radial_taxonomy` 15.5→16.5（合计 42.5→47.5，+5.0）；其余 4 张 Dev 与 3 张 Holdout 字节一致。门禁：`npm test` 绿；`regression_gate` 19/19（meanAbs 169.21→169.58、inkIoU 15.794→15.783 不变）；`qa_gate` 生成 Dev 7/7、生成 Holdout 3/3、复刻 Dev 11/11、复刻 Holdout 3/8 均不变；`style-audit` 生成 Dev 7/7 ok、生成 Holdout 2/3 ok（`pipeline_rag` textScale 1.45 已知差距）；`verify --design --strict --geometry` 生成 Dev 7/7 PASS。`STYLE_GUIDE.md` §0 新增第 33 条。
第二十轮（`feat/round-20`）要点：共性问题「内部图元（数据/张量类）的描边与内部样式硬编码为 legacy 深墨、不可 token 编辑」——Round 18 只覆盖 27 个核心图元默认值，`bars`/`grouped_bars`/`curve`/`vec`/`slab`/`box3d`/`chip_row`/`dot_row`/`tokens`/`table`/`code`/`wave`/`heatmap`/`badge` 内部仍写死 `theme.ink`/`#111827`/`#1e293b`/`#1f2937` 与固定线宽，7 张生成 Dev 图共约 150 处深墨描边作者无法通过 `style` 覆盖（探针与顶会对照见 `docs/PRIMITIVE_STYLE_AUDIT.md` §8：C01 柱无描边、HD27 细灰轴、HD10 灰边立方体）。引擎新增 38 个内部图元 token（`STYLE_TOKENS` 27→65：`bars.*`/`grouped_bars.*`/`curve.*`/`vec.*`/`slab.*`/`box3d.*`/`chip_row.*`/`dot_row.*`/`tokens.*`/`table.*`/`code.*`/`wave.*`/`heatmap.*`/`badge.*`），`topconf` 档下柱平涂无描边、坐标轴 `#94a3b8` 1.0、3D/向量块 `#94a3b8` 0.8–0.9、芯片 `#cbd5e1` 0.8、表格/代码 `#e2e8f0`，legacy 保持原值（复刻回归 0 变化）；`style-audit` 的 `inkOutline` 口径修正为「中性描边（`lum<0.92 && chroma<0.18`）」，不再把浅灰细描边误判为彩色描边（复刻 19 张中 12 张上升、无一变差）。盲评（5 张受影响生成 Dev 图，随机盲序）：`ablation_bars` 17.0→18.5、`architecture_transformer` 17.0→18.5、`training_pipeline_3d` 17.0→18.5、`radial_taxonomy` 17.5→18.5、`paper_diffupac` 17.5→18.5（合计 86.0→92.5，+6.5）；`conceptual_compare`/`taxonomy_tree` 无内部图元变化（18.0 / 18.5 不变）；生成 Holdout 3 张字节一致。门禁：`npm test` 绿（新增 §50 内部图元 token 测试）；`regression_gate` 19/19（meanAbs 169.21→169.58、inkIoU 15.794→15.783 不变）；`qa_gate` 生成 Dev 7/7、生成 Holdout 3/3、复刻 Dev 11/11、复刻 Holdout 3/8 均不变；`style-audit` 生成 Dev 7/7 ok、生成 Holdout 2/3 ok（`pipeline_rag` textScale 1.45 已知差距）；`verify --design --strict --geometry` 生成 Dev 7/7 PASS。`STYLE_GUIDE.md` §0 新增第 32 条。
第十九轮（`feat/round-19`）要点：共性问题「生成图构图层的容器底色与强调层级」——白底画布上的白底容器（`panel`/`rect`）缺少分组与视觉重量（washed out），而把语义粉彩面板改成中性灰又会丢语义。对 7 张生成 Dev 图做「容器底色 / 强调色」实验并用只读 subagent 做两轮随机盲序四维盲评（对照各图 `*_report.md`）：① 白底容器改浅灰 `#f1f5f9` 填充：`conceptual_compare` 三列（+ 琥珀/蓝/青绿语义色描边 1.0）16.0→18.0（+2.0，Aesthetics 3.0→4.5、Readability 4.0→4.5）、`ablation_bars` 五个 panel 14.5→15.5（+1.0，Aesthetics 3.0→4.0）；② 语义粉彩面板改中性灰 `#eef2f6`/`#f2f5f8` 被盲评判为退化：`paper_diffupac` 16.5→16.0、`training_pipeline_3d` 18.0→17.5、`architecture_transformer` 16.5→16.0、`taxonomy_tree` 16.5→16.0（各 −0.5，丢失阶段语义与暖冷平衡）→ 全部回滚；③ 引入图例外的色相（紫 Q/K/V、teal FFN、深色 `× 6 layers` box3d）被盲评判为与图例语义冲突、过度强调次要注释（−0.5）→ 回滚；④ 家族节点左侧 accent bar（5px 宽、rx=2、`stroke=none`，蓝/琥珀/青绿）被盲评称为 "a nice refinement"：`taxonomy_tree` 18.0→18.5（+0.5）→ 保留。最终本轮只保留 3 张图的容器/强调改动（`conceptual_compare`、`ablation_bars`、`taxonomy_tree`），其余 4 张与 Holdout 3 张字节一致；6 张生成图 SVG 用当前引擎重新生成（补齐 Round 18 的 `data-prim`）。`STYLE_GUIDE.md` §0 新增第 31 条（容器底色与强调层级）。门禁：`qa_gate` 生成 Dev 7/7、生成 Holdout 3/3、复刻 Dev 11/11、复刻 Holdout 3/8 均不变；`style-audit` 生成 Dev 7/7 ok、生成 Holdout 2/3 ok（`pipeline_rag` textScale 1.45 已知差距）；`verify --design --strict --geometry` 生成 Dev 7/7 PASS、生成 Holdout 3/3 PASS；`regression_gate` 19/19（聚合 meanAbs 169.21→169.58、inkIoU 15.794→15.783 不变）；`npm test` 绿。新发现漏检缺陷：像素统计的 `pastel` 把「语义粉彩面板」与「白底容器」混为一谈（改灰可降 pastel 但盲评 −0.5）；`sat`/`dark` 以非白像素为分母，浅灰大面积填充会稀释（`conceptual_compare` sat 0.061→0.022、`ablation_bars` 0.253→0.096，但盲评 +2.0/+1.0）；`style-audit` 的 `inkOutline` 把语义色描边一律算作非墨线（`taxonomy_tree` 彩色描边触发 19% advisory）；`#eef2f6` 上琥珀文字对比度 4.46 < 4.5（verify 拦住，需 `#f2f5f8` 4.59）；生成图 SVG 与引擎不同步（3 张缺 `data-prim`）。
第十八轮（`feat/round-18`）要点：基础图元风格根因审计 + 图元样式可编辑。审计 `docs/PRIMITIVE_STYLE_AUDIT.md`：默认值探针显示 legacy 默认是「深墨线框（`rect`/`circle`/`line`/`path`/`edge` 描边 `#111827` 1.3–1.5）+ 衬线默认文本（Times）+ 仪表盘面板（`panel title_style=bar`）+ 旧调色板」，且默认值硬编码不可编辑、SVG 图元无 `data-prim`；像素统计（45 张顶会原图 vs 10 张生成图，统一 520px 宽中位数）显示生成图 nonwhite 0.370 vs 0.534、pastel 0.649 vs 0.340、高饱和 0.051 vs 0.079、暗部 0.029 vs 0.050、colorfulness 0.101 vs 0.133、色相家族 4 vs 6、边密度 0.048 vs 0.090——现有生成图已逐条覆盖默认值（改默认后 10 张图 0.00% 像素变化），差距主要在构图层。引擎新增 `STYLE_TOKENS`（27 个 `图元.属性` token + 主题色 token）、`STYLE_PROFILES`（`legacy`/`topconf`）、DSL `style key=value ...` / `style profile=topconf|legacy` 指令、`compile(code, { tokens })`、`Semagram.registerTokens/tokens/profiles`、CLI `--tokens <json|profile>`；`canvas figure=method|data` 默认应用 `topconf`（浅灰细边 0.9/rx 6、无衬线标签、平涂无边框面板 rx 10 + 文字标题、`#334155` 连线、现代强调色），复刻画布保持 legacy（冻结基线稳定）；`rect`/`circle`/`dot`/`ellipse`/`line`/`path`/`text`/`panel`/`zone`/`edge`/`poly`/`box3d` 输出 `data-prim="<type>"` 便于矢量编辑器按类型选中改样式。`npm test` 绿（新增 `style` 指令 / profile / `data-prim` / `--tokens` 测试）；`regression_gate` 19/19（聚合 meanAbs 169.21→169.58，inkIoU 15.794→15.783）；`qa_gate` 复刻 Dev 11/11、复刻 Holdout 3/8、生成 Dev 7/7、生成 Holdout 3/3 均不变；`style-audit` 9/10 ok（`pipeline_rag` textScale 1.45 已知差距）。
第十七轮（`feat/round-17`，3 轮 PR 第 3 轮）要点：共性问题「生成图（Track B）字号偏小、缺少与复刻同口径的自动化门禁」（10 张生成图 `textScale` 1.41–1.55%W，低于顶会均值 1.87%W）。`style-audit` 对 `canvas figure=method|data` 的生成图把中位字号下限从 1.4%W 提到 1.5%W（`minTextScale`，普通画布仍 1.4%W）；`scripts/qa_gate.mjs` 新增 `--set gen-dev|gen-holdout`（生成集接入溢出/压盖/穿线/穿节点/残留/图元数门禁，基线写入 `docs/validation/qa_gate/baseline.json` 的 `gen-dev`/`gen-holdout`）；`STYLE_GUIDE.md` §0 新增第 29 条。生成 Dev 修复 4 张：paper_diffupac（17→18）、architecture_transformer（17→18）、radial_taxonomy（18→20 + `LLaVA-1.5` 标签 x=1084→1060 修溢出）、ablation_bars（20→21），`textScale` 1.47/1.47/1.41/1.43 → 1.55/1.55/1.56/1.50，全部 `verify --design --strict --geometry` PASS + `style-audit` 0 告警；生成 Dev QA 6/7 → 7/7 pass（overflow 1→0）；生成 Holdout 3/3 pass 不变（pipeline_rag `textScale` 1.45 保留为已知差距，不针对 Holdout 调优）。`npm test` 绿（新增 `minTextScale` 1.5/1.4 阈值测试）。
第十六轮（`feat/round-16`，3 轮 PR 第 2 轮）要点：共性问题「连线穿过非端点节点」（`arrowThroughNode`）。引擎新增 `line route=ortho`（正交避障路由：稀疏网格 + Dijkstra + 转弯惩罚，绕开不透明实心形状，`clearance=` 默认 4px，编译为圆角连接 `<path>`）；`line`/`path` 的 `overlay=1` 输出 `data-overlay="1"`（矩阵网格线/坐标轴/柱状图折线等刻意覆盖线）；`use` 宏展开的图元包 `<g data-prim="macro">`（插图内部笔画不算连线）。几何/QA：`dslAtoms` 记录 `backdrop`；`arrowThroughNode` 改为只统计不透明实心形状（空心环/轮廓不算节点）、`backdrop=1` 不算节点、被后绘制不透明形状遮挡的连线不算可见穿模、`overlay=1` 不算穿节点、宏内部笔画不算连线。Dev 修复 3 张（C01 柱状图折线 `overlay=1`；A03 红色网格线 `overlay=1` + 加号节点圆移到括号线之后；T02 四个同心底盘 `backdrop=1`）：Round 1 门禁下 Dev `arrowThroughNode` 50 → 新门禁 7 → 修复后 0，Dev QA 8/11 → 11/11 pass（overflow/textOverlap/textLineCross/codeResidue 保持 0）。Holdout 3/8 pass 不变（overflow=1 textOverlap=1 textLineCross=6 arrowThroughNode=4 codeResidue=0；候选未改，arrowThroughNode 14→4 来自门禁口径修正）。`regression_gate` 19/19（聚合 meanAbs 169.21→169.59，inkIoU 15.794→15.782）；`benchmark_handdrawn` `hand_drawn_pass` 15 不变；`npm test` 绿（新增 route=ortho / overlay / backdrop / occlusion 测试）。
第十五轮（`feat/round-15`，3 轮 PR 第 1 轮）要点：建立 Dev/Holdout 划分（`docs/validation/benchmark_split.json`：复刻 Dev 11 张 / Holdout 8 张，生成 Dev 7 张 / Holdout 3 张）、四维盲评标准（`docs/validation/review/RUBRIC.md`）与自动化 QA 门禁 `scripts/qa_gate.mjs`（`overflow`/`textOverlap`/`textLineCross`/`arrowThroughNode`/`codeResidue`/`elementCount`，基线 `docs/validation/qa_gate/baseline.json`）。引擎/几何：`text maxw=`（自动缩字号适配宽度）、`text wrap=`（按词换行）、`math maxw=`、`text clip=1`、`text verbatim=1`（逐字复刻截图原文，QA 不判残留）；`bin/geometry.mjs` 递归公式宽度估算（script 0.64 / frac 0.78 / sqrt 0.92 / sum 1.48）、字体因子（Arial Narrow 0.82 / Calibri 0.90）、旋转文字 OBB（`poly`）、`halo`/`clip`/`verbatim` 标记、`
` 分行。QA 门禁口径：文字用字形 body（em box 去掉上下留白；纯基线标点如 `...`/`·`/`-` 只占基线上方窄带；`math` 上沿按 cap height 收缩）做重叠/穿线/溢出判定；`halo`/芯片底豁免穿线；容器内占比 ≥0.7 才算 inside；`arrowThroughNode` 只统计连线穿非端点实心小形状（沿边框豁免）。Dev 修复 7 张（A02/A03/C01/F01/F02/P01/S02）：Dev QA 2/11 → 4/11 pass，overflow 4→0、textOverlap 5→0、textLineCross 25→0、codeResidue 3→0；`arrowThroughNode` 50 留待第 2 轮。Holdout 回归 1/8 pass 不变（overflow=1 textOverlap=1 textLineCross=6 arrowThroughNode=14 codeResidue=0，无退化）。`regression_gate` 19/19（聚合 meanAbs 169.21→169.58，inkIoU 15.794→15.783，全部在漂移阈值内）；`benchmark_handdrawn` `hand_drawn_pass` 15 不变；`npm test` 绿（新增 maxw/wrap 与 QA 门禁缺陷类测试）。
第十三轮：量化根因分析 `docs/GENERATION_GAP_ANALYSIS_R13.md`（9/10 有图内标题/副标题/venue 徽章、全部面板统一 rx=16+深边+阴影、图标贴片 1.1/图、真实产物 0、中位字号 1.16%W vs 顶会 1.87%W、编造占位数据）+ round 13b（来自一张 TKG 主图评审的 8 条规则）；引擎新增 `code`（等宽代码块，行号 + 语法着色）、`table`（数据表，表头 + 斑马行 + 对齐）、`panel style=paper`（平涂、无描边、直角、无阴影）、`illustration` 新增 `molecule`/`code_window`/`doc_stack`/`pcap_stack`/`packet_dots`（共 31 个 kind）；`style-audit` 新增 round 13/13b/13c 检查（`figureTitle`/`subtitle`/`venueBadge`/`panelShadow`/`panelRxUniform`/`iconTiles`/`genericLabels`/`textScale`/`mediaArtifacts`/`nativeCode`/`pseudoMath`/`disclaimers`/`aspectRatio`/`equalPanels`/`mathLeak`）；`geometry` 新增 `obstacles` advisory（边穿过非端点小形状或文字）；`math` 修复 `\argmax`/`\max`/`\log` 等函数名后跟 `_` 不归一化、`\,` `\;` `\:` `\!` 间距命令、`\\` 双反斜杠折叠（此前会把字面反斜杠画进图里）。10 张生成图全部按 round 13/13b 规则重做：去掉图内标题/副标题/venue 徽章、3–5 个 `panel style=paper` 不等宽面板（核心 ≥40%W）、无图标贴片、真实产物 3–8 类（`code`/`table`/`heatmap`/`curve`/`grouped_bars`/`photo_frame`/`render_grid`/`pcap_stack`/`doc_stack`/`code_window`/`box3d`）、中位字号 1.41–1.72%W、One-Example-Through-All、反馈回路走外轨虚线，逐张 `verify --design --strict --geometry` PASS + `style-audit` 0 告警（`mathLeak=0`）；回归门 19/19 无退化（聚合 meanAbs 170.33→170.32）。
第十二轮：根因分析 `docs/GENERATION_GAP_ANALYSIS.md` + 证据 `docs/validation/generation/gap_report.md`（11 张生成图全部通过旧审计但目检全是仪表盘味）；10 张生成图按 12 条硬规则全部重做（不等宽粉彩面板 + `title_style=text|line` 深色标题、`step_badge` 编号、跨面板箭头 3–8 条、虚线分隔 1–6 条、示例输入/输出、大插图 80–148px、真实 token/hex/公式、白卡 ≤2），逐张 `verify --design --strict --geometry` PASS + `style-audit` 0 告警（`headerBars=0`、`cardGrid≤1`、`pastelArea≤0.44`）；`paper_diffupac` 与 P01、`paper_wkm` 与 F01 在生成提交后再做对比（`paper_diffupac` review meanAbs 40.77、`paper_wkm` 40.77→对比见各自报告）。
第十一轮：`paper_wkm` teaser 冲击力升级（搜索树 320px = 27.6%W×44.4%H、机器人 132px 跨面板顶边、书本/网络 152px、非白 0.63、粉彩 0.40；与 F01 对比 review meanAbs 42.94 / ssim 0.369）；第二篇论文主图验证 `paper_diffupac`（只读 NeurIPS 2024 DiffuPac 论文文字生成，6 区：三阶段粉彩面板 + 12×8 噪声热图 + 模型字典 + 规避率分组柱状图，549 图元 / 84KB）；新类型 `radial_taxonomy`（中心徽章 + 6 分类 + 14 叶子 + 2×2 象限 + 柱状对比，214 图元 / 46KB）。

**位图 vs 图元的边界（用户决定，必须分清）**：
- **该裁的（嵌入位图 `asset`）**：照片、自然图像、纹理、logo/图标贴图 —— 没有语义图元可表达，用 `crop_asset.mjs` 裁成**无损 PNG**（默认 PNG，1:1 像素，不重编码、不缩放），`src=` 相对路径，CLI/verify 自动内联 data URI。
- **不该裁的（必须图元绘制）**：热力图、矩阵/注意力网格、像素热力图、图表、色块网格 —— 用 `heatmap`（`values`/`cols`/`rows`/`gap`/`rx`/`pad`/`colors`）、`rect`、`bars`、`curve` 等图元画，**不得**裁成位图。benchmark 的 `flat_assets` 诊断统计颜色数很少的嵌入位图（疑似图表被裁）。
- 结构门允许 `<image>`（照片），`mosaic_cells`（≤8px 纯色 rect，排除 `heatmap` 单元格）> 400 判 `mosaic_suspect` 并失败。
- 裁图默认无损 PNG（`--format jpeg` 才用 JPEG）；`--scale 2` 可生成 2× 位图（放大查看更清晰，但 1× 渲染略软，默认 1×）。
本轮 7 张色块网格候选（HD01/C02/S02/P03/S03/C03/F02）改造为嵌入位图/图表图元；随后把 F02 的 3 个热力图和 C03 的 15 个 4×4 矩阵网格从位图改回 `heatmap` 图元（C03 verify 11.75→17.30、SSIM 0.756→0.657，是「图元绘制」对模糊 480px 参考的代价）。

**关于「锐利矢量 vs JPEG 参考」的系统性差距**：多张图做了 oracle 上限实验（把参考图某一类像素直接拷进候选）：
T02 即使整块蓝色区域完美也只有 SSIM 0.857；P03 把照片/文字/剪影/图标四类区域全换成参考像素后整图也只有 0.934；
S03 把整个右下面板换成参考像素后 0.895；P01/P02/S02 双图 σ=1px 模糊后 SSIM 分别到 0.899/0.891/0.958。
结论：门禁的原始 SSIM 对「参考是 JPEG、候选是清晰矢量」的图存在结构性折损，**不得**靠给候选加模糊去凑分
（实测加 blur 反而降 SSIM），也**不得**下调阈值；`ssim_soft` 只作为诊断，用来区分「结构没对齐」与「只差边缘软硬」。
