---
name: semagram-figure
description: 用 Semagram 引擎制作/复刻论文插图并交付可编辑 PPTX、SVG、PNG 的完整工作流。适用于画论文框架图、架构图、实验示意图，按参考图做像素级复刻，或根据 PDF 论文 / idea 方法描述做参考设计（给定参考图则参考设计；未给定则自动选择同领域顶会顶刊参考图再设计）。非复刻配图走机制级生成层（Mechanism Spec → 机制微图 tokens/tensor/heatmap/bars/curve/graph/chain/merge/layers/vec/db/formula → 原生 DSL），并由 detail-audit 硬门禁拒绝文本框堆砌。包含 DSL 与 Scene JSON 两条路径、参考图几何探针与设计指南、源码紧凑检视、字体与原生公式规范、PPTX 结构审计、参考图 diff 复核脚本与工作台差异可视化。
---

# Semagram Figure

混合式产品：**引擎内核（`bin/*.mjs`）负责确定性编译与导出 → 本 Skill 负责让 AI 按流程写、审、改 → 工作台负责让人看、拖、导**。脚本覆盖「量图 → 编写/编译 → 渲染 → 复核 → PPTX 审计 → 工作台手修」全流程。

## 复杂图必经流程与 RSI（递归自改进）

1. 冻结任务。复刻保存独立参考、原始尺寸、文字与公式清单、关键端点、遮挡顺序。量图后锁定验收线。原创先从科学命题推导视觉编码，画两种拓扑不同的草图，例如时间对齐的快照与事件轨迹，按能否读回机制、跨线数、双栏缩印可读性择优。图库只借用局部技法，不能强套三段式或为过审计堆图元。不同图型不适用的审计项记录原因，另行复核。
2. 分层依据是预期修改动作。需要改值、改关系或单独高亮的文字、公式、节点、边、矩阵单元及图例用原生图元，重复结构用参数化组。只整体换位或替换的徽标、复杂插画优先独立矢量资产，照片、纹理、实测像素场保留独立原图。图像上的框、引线、标尺和标签单独绘制。每张贴图核对来源、裁边与替换范围，禁止整图垫底。检验改一个值、移动一组、替换一张图能否互不干扰。
3. 分治先冻结画布、字体、线宽、全局坐标、模块边界、端口、ID 前缀与层序。独立模块各写一个片段，一个合成者按背景、局部图元、跨区连线、标注顺序合并，检查接缝、遮挡、端口与图例。共享布局与全图验收串行。并行候选必须经过同一全图验证。
4. 复杂图迭代运行 `node scripts/rsi.mjs baseline.sema candidate.sema --ref original.png --outdir runs`（原创以 `--design` 代替 `--ref ...`）。每轮保留独立结果，查看 decision.json，按热点或审计意见提出一个可验证修改，保留旧稿。只有未退化且改善的候选才进入人工复核。无改善回退，遵守下文轮次上限。原创需人工判定创新性，不能用像素或告警数选冠军。
5. 定稿单独跑 `verify.mjs ... --strict --open --release`，按模式加 `--ref` 或 `--design`。只认 deliveryReady 为机器通过，还须人工核对科学含义、编辑边界、缩印和实际导出效果。记录失败原因→修改→前后指标→反例。跨项目规则须在独立留出图上复测并人工确认后才写入技能，禁止自动放宽阈值或修改自身代码。

## 工程复核补充

- 独立矢量片段可用 `node bin/compose.mjs plan.json output.sema 2` 编排，使用包内引擎时从 runtime 运行。计划含 canvas 字符串、tasks 数组（id、source、dependsOn）和可选 edges 数组，可选 assetDirs 指向资源目录（片段内的 asset/photo 会在编译前内联为 data URI）。每段必须自包含，跨区连线留给 edges。合成后仍执行整图复核。
- **并行不是提速手段**：整图编译只需约 20 ms，40 个样例合计 153 ms，而 worker 启动与模块加载要约 125 ms。实测 Land 拆 10 片段后，串行中位 65 ms，2 路 118 ms、4 路 109 ms，并行反而慢 0.55–0.6 倍，且输出与串行逐字节一致。分治的价值在于多智能体分工、局部返修与编辑边界，不在于墙钟时间。除非单个片段编译超过数百毫秒，否则用 `jobs=1`。
- `verify --open` 在 Windows 上额外渲染 PowerPoint 第一页，查看 `officeParity` 和 `office-diff.png`。`compile.nativeTrace` 的行号按宏展开后计，缺失对象及未注册图元阻断导出。`canvas profile=screen` 只用于实际屏幕作品，按结构和目标屏幕可读性复核。论文图保留默认模式。
- `refpick` 的 alternatives 提供候选编码与反例，需由作者根据语义取舍。RSI 可用 `--hypothesis` 记录修改假设，不自动修改基线或跨图规则。

- `edge A -> B route=avoid from_port=right to_port=left pad=6` 按边界盒正交避障。端口可省略或选 left/right/top/bottom。普通矩形、模块、照片、圆与立体盒默认参与，可用 `obstacle=0` 排除背景。`obstacle=1` 也让 `text avoid=1` 避让该对象。无路时检查边界、间距和端口。复刻保留手工坐标。多条正交线时，先写主线，再在后续 `route=avoid` 边上加 `avoid_edges=1`，按源码顺序降低与已布正交避障线重叠或相交的概率。`pad` 控制候选绕行间距。布局受限时允许交叉，不处理手工路径或曲线，不保证全局最优。
- 连续图元用 `pptx_group="Attention_Query"` 建立独立命名组。`/` 可写入最多 12 层 XML 分组，但实测 PowerPoint 打开时可能扁平化，需独立移动的模块优先使用不同的单层名称。跨图层、不连续的同名组分别保留，避免改变遮挡顺序。导出追踪中的 groups 列出父组名称及 ID。
- `locked=1` 禁用工作台拖拽，`hidden=1` 从成图及原生导出中排除该对象与关联边，仍可用隐藏对象做坐标参照。锁定不限制源码编辑。
- RSI 的 `--holdout manifest.json` 接收相对清单文件的 decision.json 路径数组。训练及留出轮各限一对，须同假设、不同参考图和不同源码摘要。输出 human-rule-review 仅允许提交人工复核。不得用同一图的裁剪或转码版本充当独立证据。

## 路径选择

| 场景 | 路径 | 命令入口 |
|---|---|---|
| 复刻论文参考图、需要精确像素坐标 | Scene JSON | `bin/scene.mjs` + `verify.mjs` |
| 画架构/流程示意、需要自动布局、宏、公式、主题 | `.sema` DSL | `bin/semagram.mjs` + `verify.mjs` |
| PDF 论文 / idea → 参考设计新图（给定参考图） | Mechanism Spec → 机制微图 DSL | `paper_brief.mjs` → `ref_guide.mjs` → `bin/mechanism.mjs` → `verify.mjs --ref ... --design` |
| PDF 论文 / idea → 参考设计新图（无参考图，自动选顶会素材） | Mechanism Spec + `refpick` | `paper_brief.mjs` → `refpick.mjs` → `ref_guide.mjs` → `bin/mechanism.mjs` → `verify.mjs --design` |
| 人工拖拽微调、叠加参考图、像素差异分析 | 工作台 | `npm run studio` → `http://127.0.0.1:8765/` |
| 从文字计划生成初稿 | Design plan | `bin/design.mjs plan.json -o scene.json` |
| 增量修改已有 Scene（含补上缺失对象） | Patch | `bin/patch.mjs base.json patch.json -o candidate.json`：`set` / `remove` / `replaceMath` / `add` |
| 无参考图时的布局与可读性自检（L1） | Geometry | `bin/geometry.mjs <src> [--check]`：重叠 / 交叉 / 标签碰撞 / 留白 / 对齐 / 字号层级 / WCAG 对比度 / 配色 / 色盲；`verify.mjs --geometry` 把它变成门禁步骤 |
| 文字压底色读不清 | Contrast | `node bin/contrast.mjs on <bg> <fg>` 取最小改动的达标墨色，`pair <bg> <fg>` 在文字与填充间选改动更小的一侧；`--lint` 会对未达标的文字报 `对比度不足` |

先读 `references/dsl-cheatsheet.md` 或 `references/scene-spec-digest.md`；**动笔前先过 `references/design-taste.md`（House Style 令牌：墨色描边/粉彩填充/≤4 色系/字号层级/名词短语，阈值见 `references/style-benchmark.md` 实测）**；复刻清单见 `references/replication-workflow.md`，PDF/idea 参考设计见 `references/paper-to-figure-workflow.md`，机制 spec 语法与微图块见 `references/mechanism-spec.md`，顶会参考图库与图型语法见 `references/venue-atlas.md`，格式与依赖见 `references/export-matrix.md`。

## 效率与上下文纪律（先读；直接决定 token 成本、速度与质量）

1. **不整份读文件**。禁止 Read：`semagram_scene.html`（构建产物，11 MB）、`semagram.html`（构建产物，265 KB）、`benchmark/candidates/*`（0.3–1.3 MB）、`dist/`、含 `outline` 的 Scene JSON（单个公式 15–30 KB）、`report.json`（读脚本汇总行即可）。定位源码一律用 `inspect.mjs`：
   - `inspect.mjs fig.sema` 列出图元与行号；`--type text,math`、`--grep 关键词`、`--id 子串`、`--near x,y` 精确过滤，输出通常 < 4 KB。
   - `inspect.mjs fig.scene.json --id label_2` 只取目标节点，不吐出 `outline`。
   - 差距归因用 `scripts/residual_decompose.mjs --cases <ids>`：把误差拆成缺墨 / 多墨 / 墨内色调 / 底色 / 细微明暗，先判断该补内容还是该配色。
2. **量图不写临时脚本**。`probe.mjs ref.png` 一次给出尺寸、底色、调色板包围盒、块/框/线连通域、文字行 bbox 与字号提示（约 2 KB、0.2 s）。不要再手写 ffmpeg/PIL 测量脚本，也不要目测坐标。
   - `review.mjs` 比对时会先按画布框近似等比居中，再按**墨迹包围盒**配准（近似等比 + 平移，宽高比偏差 >8% 拒绝），因为论文原图多自带白边；配准参数写在 `candidateFit.ink`，`--no-ink-fit` 退回旧行为。候选画布远比原图小时，用 `compile.mjs --scale <n>` 按原图密度渲染再比，别把低分辨率导出放大后当成复刻误差。
   - 逐元素对齐用 `align.mjs src.sema --ref ref.png --cand cand.png`，它按行/列墨迹剖面给出每个文字与公式的位移建议。**局部像素误差与整图误差不同向**：批量套用会让整图变差，因此必须加 `--verify --greedy`，由整图门禁逐条决定是否采纳；不加 `--verify` 时只出报告、不改文件。它是收尾助手，不能替代前期量图。
   - 批量收尾用 `iterate.mjs src --ref ref.png [--edits edits.json | --propose align | --propose palette | --propose remove | --propose tracking]`：每轮只应用一条假设，重渲染后按整图门禁接受或回滚，记录原因、假设与前后指标；达到轮次/渲染预算即停并输出残余热点（含映射到行号/ID）。不改输入文件，成果在 `<outdir>/best.*`；确认后才加 `--write`。
   - `--propose remove` 用于 DSL 与 Scene：找出「候选有墨、参考无墨」的区域，映射到覆盖该区域的元素并逐条提出删除（DSL 删整行，Scene 删节点/边，删 group 连带子树与指向它的连线；拒绝删 canvas/row/col/grid/stack/dag/def/use/end/注释/空行），每条仍过整图门禁。
   - `--propose tracking` 只用于 Scene：同一字体在两种栅格器里字宽不同，整幅标签会统一偏移零点几个百分点；它在 -0.24 / -0.12 / +0.12 / +0.24 px 四档整幅字距里实测，只有整图 `meanAbs` 优于基线才接受。
   - `--propose palette` 只用于 Scene 输入：它按填充色与描边色分组，在参考图上取渲染像素下方的实际颜色作为目标，一组颜色作为一次裁决。取样有两种口径：按颜色全局分组（同一颜色的图元一起改）和按图元局部取样（用 `loadElements` 的元素框，只统计该图元实际覆盖的像素），后者不会让「本该淡蓝的白色面板」被整幅的真白区域投票淹没；文字则按元素框内**参考图的墨迹**取色，因此「用背景色画的标签」也能被发现。配色改的是色调而非结构，因此该路径跳过墨迹重叠/差异墨迹两条代理指标，改判整图 `meanAbs` 降幅（≥0.05）与分区平衡，但墨迹重叠掉超过 0.03 仍拒绝。它拒绝「有墨迹的图元改成近白」——那是位置或内容问题，不是配色问题，会提示改用 `--propose align`；墨迹重叠下降超过 0.03 也拒绝，避免用结构换色调。加 `--batch-palette` 把所有颜色并成一次「整体配色」裁决，单色改动都不足以过门禁时用它。
   - 门禁通用放宽：允许单个分区回吐整图收益的 1/4（下限 0.5），即“大面积修好、局部略退”仍算收益；分区回吐超过该额度仍回滚。
3. **迭代走快循环**：`verify.mjs <src> --ref ref.png --outdir out --fast --strict`（跳过 PPTX 导出/审计与 PowerPoint，约 0.7 s/轮）。快循环输出会带 `[FAST: PPTX audit skipped — not delivery-ready]` 且 `report.json` 中 `mode:"fast"`、`deliveryReady:false`，**不能当成交付结果**；`--fast` 与 `--open` 互斥。只有最终交付才去掉 `--fast` 并加 `--open`（约 3 s）。
4. **热点直接定位到源码**：`verify`/`review` 默认把 hotspot 映射到节点 ID 或 DSL 行号（如 `hotspots: (720,128):2140→label_1@L29`）；按该行号/ID 定点 Edit，不全文重写。Scene 大文件用 `bin/patch.mjs` 事务补丁，不重新生成整份 JSON。
5. **少看图**：先按热点坐标与映射修；只有坐标无法解释时才看 `diff.png`，不要每轮都贴参考图或截图。
6. **停止规则**：`review` 过阈值且 top-3 hotspot 已修或可解释即停；最多 2 轮返修，仍不过则如实交付残差与热点清单，不无限循环。`--strict` 用于最终门禁。需要连续多条单点修正时用 `iterate.mjs`，由轮次/渲染预算与整图门禁共同决定停点，被回滚的假设连同其指标一起写进 `report.json`。
7. **回复不贴整份源码**：只给文件路径、指标与改动行号/ID。
8. **手画复刻与回归门**：手画候选写到 `benchmark/candidates/<id>_hand.sema`（手写 `.sema` 原生图元，禁止位图/导入），`python scripts/benchmark_handdrawn.py` 统计 `hand_drawn_pass`；引擎改动后先跑 `node scripts/regression_gate.mjs`（手画基线，漂移阈值 meanAbs 0.25 / inkIoU 0.01 / tile 1.0 / diffInk 10%），再跑 `npm test`。原子图元与宏见 `docs/ATOM_CATALOG.md`，完整流程见 `docs/REPLICATION_PLAYBOOK.md`。

## 硬门禁（不满足不得交付）

1. **编译零 error**：`compile.mjs` 返回 `ok: true`；lint 告警逐条确认（密集图的「字号偏小」可接受，但要在交付说明写明）。`--check` 会把任何 lint 告警升级为失败，仅适合干净的小图。
2. **PPTX 必须过审计**：`pptx-audit.mjs` 必须 `valid: true`；Windows 上最终再加 `--open` 用 PowerPoint COM 实测打开（报错 13010 的根因是包内缺 `slideMaster`/`slideLayout`/`theme`，脚本会列出 `missing`）。
3. **有参考图必须复核**：`review.mjs` 产出 `diff.png`、`meanAbs`、`inkIoU` 与 `hotspots`。只凭「编译成功」不算视觉正确；hotspot 必须回到源码修，不得靠阈值放水。**复刻**用 `verify --strict` 硬门禁；**参考设计（新内容，参考版式）**用 `verify --design --strict`，像素指标为咨询性，不要求达到复刻阈值；参考图不得嵌入交付物。
4. **非复刻图必须过细节审计（`detail-audit`）**：`verify --design` 自动调用 `figure-audit.mjs`，要求机制微图 ≥ 6、类型 ≥ 3、`micro/(micro+card) ≥ 0.4`；`--strict` 下不通过即 FAIL（`--no-detail` 可临时关闭，但不得用于交付）。**禁止用 `card`/带文字 `rect` 堆砌原理说明**：原理必须落到 `tokens / tensor / heatmap / bars / curve / graph / chain / merge / layers / vec / db / formula` 等机制微图；`card` 只做阶段说明。手写 `.sema` 也受同一审计约束。**round 12 起**：`panel`/`icon`/`math` 不再算微图（分别计为 `containers`/`labels`），并新增 `concrete` 检查——非纯数据图必须覆盖 ≥2 类具体产物（`asset`/`illustration`/3D/数据微图/真实 tokens/`math`）且至少 1 个 `asset`/`illustration`/`box3d`/`slab`；机制 spec 要求数据型微图 ≥3。
5. **字体规范**：英文默认 `Arial`（Nature/Science 等综合顶刊、多数 CS 视觉会议）；投 IEEE 或部分 CS 会议用 `Times New Roman`（`--font times` 或 `canvas ... font=times`）；中文统一 `宋体`（PPTX `<a:ea typeface="宋体"/>`）。不得出现 Calibri/Georgia 等未声明字体。
6. **公式必须是公式**：DSL 与 Scene 的 `math` 在 PPTX 中均导出为原生 OMML（`a14:m` / `m:oMathPara`，Cambria Math），可继续编辑；**禁止用 `text` 拼公式**。Scene 的 `outline` 只用于 SVG 精确渲染，PPTX 由 `export_pptx.py` 识别 `data-math` 生成 OMML。机制 spec 的 `formula` 块与 `math` 同源；多字符下标写 `_{...}`。
7. **版式品味审计（`style-audit`，咨询性）**：`verify --design` 自动跑 `style-audit.mjs`，把 `references/design-taste.md` + `references/style-benchmark.md` 的硬条目变成提示：全宽带/大色块面板/历史未用斜卡/无图例、解释句、粗箭头数、虚线容器数、中位字号、灰字占比、结构描边墨色占比、填充色数与色系数。**round 12 起新增论文图风格检查**：`headerBars`（高饱和标题条）、`cardGrid`/`whiteCards`（白卡网格/白卡 >2）、`flowArrows`（跨面板箭头 <2）、`dashedZones`（无虚线分隔）、`stepBadges`（多面板图 <2 个编号徽章）、`artifacts`（无 asset/illustration/3D）、`genericIcons`（通用图标占比 >0.7）、`placeholderTokens`（`n1..n4`/`m1..m4`/`t1..t5`）、`shadowDensity`（>12）、`rxUniformity`（>0.8）、`pastelArea`（>0.45）、`satArea`（>0.10）。**round 13 起新增论文图风格检查**：`figureTitle`/`subtitle`/`venueBadge`（图内标题/副标题/venue 徽章）、`panelShadow`（面板阴影）、`panelRxUniform`（所有面板统一 rx≥12）、`iconTiles`（`icon style=duotone|filled` 贴片）、`genericLabels`（`Dataset 1/2/3`、`Baseline A/B/C`、`d1/d2/d3` 等占位标签）、`textScale`（中位字号 <1.4%W）、`mediaArtifacts`（真实产物 <2 类）。它不阻塞交付，但每条告警都要有明确理由或改掉；`--no-style` 可临时关闭。
8. **人工修改回工作台**：不在对话里反复贴 JSON。`npm run studio` 打开工作台：左侧场景 JSON 默认折叠；滚轮缩放画布、拖动空白处平移；参考图/原图在网格画布上与绘制图左右 / 上下 / 叠加对照，可拖动平移并用底部胶囊缩放 / 旋转；选中图层显示蓝色选框、半透明填充、ID 标签与四角手柄。对比菜单选「差异分析」：**热图 / 错位（红=缺失、蓝=多出、黑=重合）/ 分屏 / 闪烁**四种视图，实时显示 `meanAbs / inkIoU / 差异墨迹 / 热点格`，点击热点自动放大并选中最近图层；差异按参考图当前平移/缩放/旋转对齐计算。

## 标准流程

1. **量图**：`probe.mjs ref.png` 记录画布尺寸、面板框、色块、文字行 bbox/字号提示。
2. **看现有源码**（如修改已有图）：`inspect.mjs` + 过滤；无源码则按量图结果写 `.sema`（`font=sans` + `math`）或 Scene JSON（`fontFamily: "Arial"` + `math`，`outline` 由 `scripts/prepare_math.py` 生成）。
3. **快循环**：`verify.mjs src --ref ref.png --outdir out --fast --strict`；按 `hotspots` 的 ID/行号定点修，最多 2 轮。
4. **最终交付**：`verify.mjs src --ref ref.png --outdir out --font arial --open --strict`，确认 `compile` / `pptx-audit` / `review` 全 ok；检查 PPTX 中文字不换行、公式可编辑、字体 Arial/Times New Roman + 宋体。
5. **人工收尾**：工作台点图层高亮核对，必要时拖拽微调后重新导出。
6. **记录**：关键坐标、阈值与结论写入 `.workbuddy/memory/YYYY-MM-DD.md`。

## 生成图拓扑决策（Round 30，写 `.sema` 前必做）

1. `node bin/topology-plan.mjs list` 看 5 种方法拓扑原型（`dual-line-dataflow` 双线/多面板数据流、`branch-converge` 并行分支汇聚 + 机制对齐、`running-example` 中心运行示例、`closed-loop` 闭环反馈、`zoom-multiscale` 局部放大；数据图用 `subplot-grid`）。
2. 按论文机制选定 1 个原型，把 `# topology: <原型> — <理由 ≥12 字>` 写在 `.sema` 头部；**禁止默认三栏模板**（3 个同排面板 + 顶栏 1/2/3 徽章 + 全宽水平虚线 + 底部杂项堆砌）。
3. 写完跑 `node bin/topology-plan.mjs check <file.sema>` 与 `style-audit`：`topologyPlan` / `topologyFit` / `templateThreeCol` / `decorativeDotRow` / `genericSlab` / `genericBadge` / `orphanFormula` 必须全为 0；公式挂到它描述的模块上，不要做底部「方法小抄」。

## 生成图证据清单（Round 31，写 `.sema` 前必做）

1. 从论文 Abstract+Method 提取证据清单：≥3 个核心模块/子图（`modules=`）、≥1 个论文真实示例/数据集/数值（`examples=`）、论文数值（`numbers=`）与示意值（`illustrative=`，必须点名并出现在图中）。
2. 在 `.sema` 头部写 `# evidence: modules=a|b|c; examples=x|y; numbers=…; illustrative=…; abbr=ABBR=全称`（`~` 前缀表示有意省略）。
3. 数值必须来自论文正文；禁止自造无来源数值（Elo 1042/1088、length 42/88、数据混合 9.1/10.6/79.7 这类）冒充论文结果；示意值放元数据层声明，图内不加「示意/illustrative」免责文字。
4. 同一面板/放大目标内 ≥4 个未展开的全大写缩写（如 SDDT/DSTD/DSDT/DDTS）必须在图中给出全称（`BCSR (Block Compressed Sparse Row)`）或用 `abbr=ABBR=全称` 声明且全称出现在图中。
5. 写完跑 `node bin/topology-plan.mjs evidence <file.sema>` 与 `style-audit`：`evidencePlan` / `evidenceCoverage` / `numberProvenance` / `illustrativeUnlabeled` / `abbrUnexplained` 必须全为 0。

## 布局连通性（Round 32，写 `.sema` 时必做）

1. `figure=method` 里含数据图元（`bars`/`grouped_bars`/`table`/`heatmap`/`curve`）的面板/分区必须与主流程有连线/箭头相连（`unwiredDataPanel` = 0）：不要把 pass@1 结果柱状图、数据集柱状图、step rewards 柱状图悬浮在右下角/底部；用箭头接入主流程，或把数值挂到它描述的模块面板内。
2. 图被分成 ≥2 行面板时，行与行之间必须有连线/箭头（含 `zoom_callout` 源框→目标面板），禁止「顶栏 1..n 编号卡片 + 底栏卡片」两行互不相连（`disconnectedRows` = 0）。
3. 迭代/闭环方法（MCTS*、RL 自训练、agent 遍历）必须画出回边/闭环，不得线性化成 1→2→3→4 单向流程。
4. 示意数值优先改用论文正文数值；确需示意时在图内加克制的 `e.g.` 角标（不要写「示意/illustrative」免责句）。

## 模块组合优先（Round 33，写 `.sema` 时必做）

1. 先画模块组合与层级：外层 block 包含内层子模块（嵌套 `panel`/`rect`），用残差/跳连/回边/门控路径（`line`/`path` arrow=end）连接，用 `zoom_callout` 展开关键子模块（参考 Gated DeltaNet Figure 1：0 公式，全是嵌套 block + 残差 ⊕ + zoom callout）。
2. 公式只保留 1–2 条核心公式，并挂在它描述的模块面板内；不要平铺推导、并行形式或记号表。
3. 写完跑 `style-audit`：`formulaWall` / `formulaOverload` 必须为 0（同一列竖排 ≥4 条 math 即公式墙；math > 6 条且公式数 > 连线数即公式过载）。

## 图类型分型（Round 34，写 `.sema` 时必做）

1. 先判图类型，再选风格：在头部注释写 `# figure-type: <类型>`，取 `architecture` / `pipeline` / `data` / `comparison` / `running-example` / `concept`。**不要把所有图都套成「模块组合 + 嵌套 + 连接」**——那是 architecture / pipeline 类主图的风格。
2. 按类型惯例出图：
   - `architecture`：嵌套容器（外层 block 包含内层子模块）+ 残差/跳连/回边/门控路径 + `zoom_callout` 展开关键子模块；公式 ≤2 条挂在模块内。
   - `pipeline`：≥3 个阶段容器 + 阶段间连接箭头 + 每阶段机制微图；同样适用公式门禁。
   - `data`：对齐子图网格（`(a) ` 子图标签）+ 真实数值数据图元（`bars`/`grouped_bars`/`heatmap`/`curve`/`table`）；不要流程箭头串联、不要嵌套模块 + zoom。
   - `comparison`：同行或同列对齐的比较容器（同 y ±8 或同 x ±8）+ 同一套微图与坐标尺度；不要嵌套模块 + zoom。
   - `running-example`：同一示例值贯穿多阶段（跨 ≥18%H 重复出现），按步骤推进。
   - `concept`：视觉隐喻（`illustration`/`asset`/`box3d`/`slab`）+ 文本；不要嵌套模块 + zoom。
3. 写完跑 `style-audit`：`figureTypePlan` = 0、`figureTypeFit` = 1、`styleTypeMismatch` = 0（`formulaWall`/`formulaOverload` 只对 architecture/pipeline 生效）。

## 模型模块内部架构（Round 35，写 `.sema` 时必做）

1. 模型块（Transformer / Encoder / Decoder / Latent Transformer / LLM / Actor / Critic / Planner / Memory / Retriever 等）不要只写一个标签框：在容器内画嵌套子模块（self-attention / cross-attention / MLP / 位置编码 / 残差 ⊕ / 卷积 stem / 投影），参考 Whisper Figure 1 与 BLT Figure 2。
2. 每个顶层面板（≥2% 画布）都要有连线/箭头接入数据流（`floatingPanel` = 0）；底栏面板不要复述顶栏卡片内容。
3. `illustration kind=matrix` 且 size ≥ 80 时在左侧或下方加行/列标签（`unlabeledMatrix` = 0）。
4. 写完跑 `style-audit`：`hollowModule` = 0、`floatingPanel` = 0、`unlabeledMatrix` = 0。

## 参考图驱动生成（Round 36，写 `.sema` 前必做）

生成新图不要凭空排版：先检索同类型顶会参考图，再按参考图骨架起稿（用户 2026-12-29 反馈：「要有参考能力比如给定要生成的内容，自动检索相似类型顶会参考图，然后严格按照参考图生成」）。

1. **写 `content.json`**：`figureType` / `title` / `topology`（原型 + 理由）/ `keywords` / `modules`（≥3）/ `examples` / `numbers` / `illustrative` / `abbr` / `panels[]`；每个 panel 用 `kind`：`modules`（`items` 可写 `{title, sub:[...]}` 画模块内部子块）/ `chips` / `list` / `formula` / `heatmap` / `bars`，可带 `extra` 注释行。
2. **起稿**：`node bin/refgen.mjs --content content.json --type architecture --out fig.sema --report report.json`。脚本用 `refpick` 检索同 pattern 参考图（45 张顶会图集），把参考图的归一化面板几何 / 栏数 / 宽高比 / 色系 / 正文字号拟合到画布，输出面板框、阶段徽章、模块卡片、数据面板与沿沟槽走的网格邻接箭头，并在头部写 `# reference: <atlas id> — <理由>`。
3. **只填充内容**：在面板内细化模块内部子块、残差/跳连、≤2 条公式、真实示例与数值；**不要改面板矩形几何**（`referenceFit` 的面板 IoU 依赖它）。
4. **复核**：`node skills/semagram-figure/scripts/style-audit.mjs fig.sema` → `referencePlan` = 1、`referenceFit` = 1、其余 0 告警；再跑 `qa_gate` 与 `verify --design --strict --geometry`。

早于 Round 36 的历史图在头部保留 `# reference: legacy — …`；新图不允许用 legacy。

## PDF / Idea → 机制级参考设计新图

**不要直接手写文本框堆砌图**；按下面四步走机制级生成层（规范见 `references/mechanism-spec.md`）：

1. **提 Brief**：`paper_brief.mjs --pdf paper.pdf --out out/brief.json`（或 `--file idea.txt` / `--text "..."`）。除标题/摘要/关键词外，`brief.mechanism` 提供 `contributions / sections / equations / captions / results`，机制拆解只从这里取材，不整篇读 PDF。
2. **参考图与设计指南**：
   - 已给定（PDF + 给定参考图）：`ref_guide.mjs --ref ref.png --brief out/brief.json --json > out/ref_guide.json`，得到 `layout.columns/panels`、`palette/tones`、`typography`、`specHints`、`borrow/avoid`。
   - 未给定：`refpick.mjs --brief out/brief.json --k 3` 从随包 45 张顶会图库选同领域参考（可加 `--pattern`），再对选中图跑 `ref_guide.mjs`。参考图仅作版式参考，不嵌入交付物、不复制其文字/图标/数据。
3. **写机制 Spec 并编译**：把内容拆成 2–3 个机制阶段（面板），每阶段用 2–3 种**机制微图**表达原理（`tokens / tensor / heatmap / bars / curve / graph / chain / merge / layers / vec / db / formula`），`card` 只做阶段说明。写 `fig.spec.json` 后 `node bin/mechanism.mjs fig.spec.json -o fig.sema --json`（分发包为 `node $SKILL/runtime/bin/mechanism.mjs ...`），再按需手改 `.sema`。
4. **复核交付**：迭代 `verify.mjs fig.sema [--ref ref.png --design] --outdir out/check --fast --strict`；交付去掉 `--fast` 加 `--open --strict`。`--design` 自动执行 `detail-audit`（微图 ≥ 6、类型 ≥ 3、`micro/(micro+card) ≥ 0.4`），不通过不得交付；也可单独跑 `figure-audit.mjs fig.sema|fig.spec.json`。有参考但为参考设计时必须加 `--design`；逐像素复刻不加。

已实测样例：`examples/wkm_mechanism.spec.json → .sema`（PDF F01 + 给定参考 F01，19 微图 / 10 类型）、`examples/dual_memory_agent.spec.json → .sema`（idea 无参考 → 自动选 F01，18 微图 / 10 类型）；旧版 `examples/wkm_agent_planning.sema` 保留为 `detail-audit FAIL` 反例。详见 `references/paper-to-figure-workflow.md`。

## 脚本（零 npm 依赖，Node ≥ 18）

脚本在 `scripts/`，自动定位仓库根或 `<skill>/runtime/`。先跑 `doctor.mjs` 确认 Node / Chrome / ffmpeg / 字体 / PowerPoint 可用。

```bash
S=.workbuddy/skills/semagram-figure/scripts

node $S/doctor.mjs
node $S/probe.mjs ref.png [--json] [--focus x,y,w,h] [--density] [--max 40]
node $S/align.mjs fig.sema --ref ref.png --cand out/f.png [--shift 5] [--verify --greedy] [--out out/f.sema]
node $S/iterate.mjs fig.sema --ref ref.png --propose align --rounds 6 [--write]   # 逐条假设 + 整图门禁 + 残差清单
node $S/paper_brief.mjs --pdf paper.pdf --out out/brief.json    # 或 --file idea.txt / --text "..."
node $S/refpick.mjs --brief out/brief.json --k 3 [--pattern framework] [--json]
node $S/ref_guide.mjs --ref ref.png --brief out/brief.json [--out out/ref_guide.json] [--json]
node bin/mechanism.mjs fig.spec.json -o fig.sema --json      # 机制 spec -> .sema（分发包：runtime/bin/mechanism.mjs）
node $S/figure-audit.mjs fig.sema                            # 细节审计：微图/类型/占比
node $S/inspect.mjs fig.sema [--type text,math] [--grep 词] [--id 子串] [--near x,y] [--limit 80]
node $S/compile.mjs fig.sema -o out/f.svg --png out/f.png --pptx out/f.pptx --font arial
node $S/review.mjs --ref ref.png --cand out/f.png --map fig.sema --out out/diff.png
node $S/pptx-audit.mjs out/f.pptx --font arial --open
node $S/verify.mjs fig.sema --ref ref.png --outdir out/check --fast --strict   # 复刻迭代
node $S/verify.mjs fig.sema --ref ref.png --outdir out/check --fast --design --strict  # 参考设计迭代
node $S/verify.mjs fig.sema --ref ref.png --outdir out/check --font arial --design --open --strict  # 参考设计交付
node $S/verify.mjs fig.sema --ref ref.png --outdir out/check --font arial --open --strict  # 复刻交付
```

`verify.mjs` 退出码：`0` 当前模式全通过；`1` 编译失败 / PPTX 审计失败 /（`--strict` 时）lint、review 或 `detail-audit` 未达标。汇总打印到 stdout（含热点映射），完整报告写入 `<outdir>/report.json`（紧凑 JSON，AI 不必读取；`mode` 为 `fast`/`full`，只有 `full` 且 `deliveryReady:true` 才可交付）。`review.mjs`/`verify.mjs` 默认用源文件做热点映射，`--no-map` 关闭。`--design` 把像素复核标为 `review(design)` 咨询项（`report.reviewMode:"design"`），`--strict` 不因复刻阈值拦截，并自动执行 `detail-audit`（`report.detailAudit`；`--no-detail` 关闭，不建议）；复刻不要加 `--design`。

## 分发（自包含 Skill 包）

源仓库执行 `npm run pack:skill`（`npm run build` + `scripts/pack_skill.mjs`），产出 `dist/semagram-figure/` 与 `dist/semagram-figure-skill-<version>.zip`：`SKILL.md` + `references/`（含 `venue-catalog.json` 与 `atlas/` 45 张顶会参考缩略图，约 1.3 MB）+ `scripts/` + `runtime/`（`bin/`、`src/`、`scripts/`、`examples/`、`registry/` 含 JSON 目录与示例引用的图片素材、两个单文件工作台）+ `INSTALL.md` + `skill-manifest.json`。`findRoot()` 优先用 `<skill>/runtime/`，脱离源仓库可运行全部脚本与 CLI（`paper_brief`/`refpick`/`ref_guide`/`figure-audit`/`mechanism` 离线可用，PDF 文本提取需 `pdftotext` 或 Python PyMuPDF/pypdf）。`benchmark/originals`（约 23 MB）不随包分发，本地服务下工作台按 `/api/capabilities.originals=false` 隐藏「载入原图」或降级为缩略图；`refpick` 仍返回随包 `preview` 与 `paper/pdf` 链接。

接收方：解压后把 `semagram-figure/` 复制到 `~/.workbuddy/skills/semagram-figure/`（或项目 `.workbuddy/skills/`，必须真实目录，不要 junction），运行 `node ~/.workbuddy/skills/semagram-figure/scripts/doctor.mjs` 自检。

「完整功能」= 自包含包 + 本机外部运行时：Node ≥ 18（必需）；Chrome/Edge（PNG）；ffmpeg（`probe`/`review`）；Python ≥ 3.10 + `python-pptx / fonttools / Pillow / defusedxml`（Scene PPTX/PDF 与工作台）；Inkscape / LibreOffice（PDF 导入导出、公式轮廓）；Windows + PowerPoint（`--open`）。缺项由 `doctor.mjs` 标 WARN 并降级。

## 常见故障

- **PPTX 打不开（13010）**：`pptx-audit.mjs` 看 `missing`；缺 master/layout/theme 时重新 `npm run build` 后导出。
- **PPTX 文字换行**：文本盒必须 `wrap="none"` 且零内边距；引擎已修，手改 XML 时保留。
- **公式变成普通文字**：检查 `<a14:m>`；`text` 不会生成公式。
- **PNG 尺寸不对**：Chrome 截图视口由 SVG `width/height` 决定，`compile.mjs` 自动读取。
- **probe/review 报 ffmpeg 缺失**：安装 ffmpeg 或加入 PATH；`doctor.mjs` 标出。

## 参考

- `references/dsl-cheatsheet.md` — DSL 图元、`wave`/`stack`、字体与公式、CLI
- `references/scene-spec-digest.md` — Scene JSON 最小子集与诊断
- `references/replication-workflow.md` — 复刻的测量 → 对齐 → 复核清单
- `references/paper-to-figure-workflow.md` — PDF / idea → 机制级参考设计（给定或自动选顶会参考图）流程与实测
- `references/mechanism-spec.md` — 机制 spec v1 语法、微图块字段表、设计规则与细节审计
- `references/venue-atlas.md` — 45 张顶会参考图库、六种图型版式语法与自动选择用法
- `references/export-matrix.md` — 导出格式依赖、字体/公式行为与审计项
