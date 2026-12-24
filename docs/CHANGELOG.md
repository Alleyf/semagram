# 变更说明

本文件记录 Semagram 的实质性变更。数字全部取自仓库内报告文件，非估算。

## 2026-12-24 · 量图骨架：面板按填充率判定，字号按墨迹轮廓反推

语义重写的上限由量图精度决定，不由绘制引擎决定。同一张参考图，`import:pptx` 从 DrawingML 读到精确几何时能到 0.85–0.91，而 `rewrite_skeleton.py` 从位图量出来的骨架只有 0.55 左右——差距全在测量。这一轮把测量端的三处系统性误差修掉。

- **面板不再碎成字缝**。此前按精确色值取连通域，标题字把横幅切成几块，JPEG 抖动又把白色周围抖出一堆假填充。现在色板先把相差 ≤6 的相邻色并成一个墨色（`palette()`），面板在 3×3 中值滤波后的图上按 ±5 容差取连通域，再要求该连通域覆盖自己外接框的 60% 以上——作者画的矩形填满自己的框，被图元切开的碎片和两墨之间的抗锯齿色不填。1400×460 三联图从 9 块碎片变成 6 块真面板，`inkIoU` 0.2785 → 0.377。
- **字号按墨迹轮廓反推，不再按外接框高**。外接框从升部顶跨到降部底，直接除以行高比会同时高估有降部的行、低估全小写的行。现在按行墨迹投影找基线（降部只有几笔窄笔画，投影很弱），用基线上方的字高除以 cap 比。文字占位因此第一次和参考文字一样大。
- **占位不再和箭头重复**。连接线的外接框会罩住它贴着的标签，同一片墨迹此前既出一个 `path` 又出一个 `text`；现在文字行与箭头框重叠超过 75% 就丢弃文字。另加两道形状闸：高超过宽 2.5 倍的竖箭头杆不是文字行，单个又大又方的密实块是图标不是文字。

- **实测（16 例公开原图，同一套指标）**：骨架 SSIM 均值 0.5169 → 0.5395（16 例中 14 例提升，F01 +0.092、T03 +0.055、HD08 +0.036、F03 +0.048），`inkIoU` 均值 0.2623 → 0.2533（碎片面板被合并后覆盖面积略降，换来形状正确）。
- **实测（LeanRAG 三联图）**：手写语义重写 `examples/kg_aggregation_leanrag.sema` 是 SSIM 0.511 / MAE 0.0716 / inkIoU 0.3581；同一张图改用「骨架量出的位置 + 真实文字」重写后是 **0.6056 / 0.0613 / 0.3827**。手绘的图标与网络图不参与这次对比——按眼位补画会往参考没有墨的地方加墨，实测反而把 SSIM 从 0.6035 拉回 0.5456，所以量图路线只保留能测准的部分。

## 2026-12-24 · 位图复刻改为语义重写，移除栅格追踪

位图复刻此前有两条路：本地原子追踪与 VTracer。两条路都能把像素分做高，但产物是匿名路径——VTracer 把同色区域并成一条多子路径的 `path`，浏览器里 Ctrl+A 选不中任何元素，PPT 里也不是一个个图元；原子追踪虽然一形状一节点，但字形被简化成豆腐块，质量远低于仓库里那些语义重写的复刻（`examples/tsne_case_reference_replica.sema`、`examples/land_replica/`）。结论是路线错了，不是参数错了。

- **移除**：`scripts/vectorize.py`、`scripts/vectorize_vtracer.py`、`scripts/test_vectorize.py`、`npm run vectorize` / `test:vectorize`、`import:pptx --vectorize-images`、工作台的位图导入分支与 CI 步骤。位图导入现在直接报错并指向语义重写。
- **新增 `scripts/rewrite_skeleton.py`**（`npm run rewrite`）：量图并输出 `.sema` 骨架——面板（大面积浅色填充）、分隔线（细长连通域）、文字行（连通域按垂直重叠聚类，字号由墨高按行高比反推）各带 `id`，文字留占位。作者把占位换成真实文字、补箭头图标即可，每一步都是改一个具名节点。
- **新增 `examples/kg_aggregation_leanrag.sema`**：1400×460 三联图的完整语义重写，全部由 `rect` / `text` / `path` / `poly` / `circle` / `icon` 组成，每个元素有 id。
- **引擎修复**：文字重叠自检此前按原始字符串估宽，`{#hex:...}` 内联颜色标记被算成字宽，彩色标签一律误报重叠；现在按可见文字与真实字宽测量。`canvas font=` 与节点 `font=` 现在接受任意字体族名（此前非 arial/times 的族名被静默换成衬线体），圆体图稿可以按原字体重写。
- **门禁补漏：拒绝「从参考图描出来的候选」**。`scripts/benchmark.py` 新增 `traced_from_reference()`：候选元数据声明 `source=raster-vectorization` 且 `image_sha256` 等于锁定参考的 SHA256 时，像素门禁直接判负——那是把答案键压缩了一遍，不是复刻。`scripts/test_benchmark_gate.py` 增加三条断言（描参考图判负、正常绘制不判负、描别的位图不判负）。
- **参考口径回退**：A02/F03/HD08/HD09/HD10/HD24/HD27 七例的参考退回画廊原图（这些候选来自画廊 deck，deck 画的就是那张图；换成论文图后候选与参考是两幅不同的画，分数没有意义）。T01/T03/F02/C03 仍用论文原图（它们只有 480px 缩略图）。
- **实测（本机，48 例）**：evaluated 43、pixel_pass 37、HD 26/30。缺候选 5 例（A02/C01/F02/C03/T01，没有矢量源，需语义重写）；未过 6 例（F03 0.802、T03 0.531、HD09 0.801、HD10 0.916 但 IoU 0.800、HD24 0.890、HD27 0.872）。同一批候选对画廊参考的分数：HD08 0.854、HD09 0.802、HD10 0.917、HD24 0.888、HD27 0.878、T03 0.885、F03 0.799、C01 0.825——这才是可编辑绘制路线的真实水平。

- **测试**：新增 `scripts/test_rewrite_skeleton.py`（骨架必须产出带 id 的 rect/rule/text、且能编译成 SVG），接入 `release_gate` 与 CI。

## 2026-12-24 · 引擎回归门禁：指标退化即阻断 PR 合并

引擎每次迭代后，复刻能力是否比上一版更好，此前只能靠零散的 A/B 快照与人工记忆。新增 `scripts/regression_gate.mjs`，在**同一台 runner** 上把 PR 引擎与 base 分支引擎做 A/B，覆盖复刻质量、无参考结构质量、效率与能力覆盖；硬阻断或未被补偿的退化即非零退出，配合分支保护阻止合并。

- **同机 A/B**：用 `git worktree` 检出 base 分支并构建，base 与 head 两个引擎处理同一批候选图、示例与参考图。环境因素在两侧抵消，剩下的才是引擎改动。参考图优先用本地 `benchmark/originals/` 全分辨率原图，CI 默认用仓库内 `docs/gallery/*.webp` 缩略图；两侧始终用同一张参考图，参考图被改动直接阻断。
- **复刻质量**：`meanAbs`、`inkIoU`、SSIM（7×7 均匀窗口）、MAE、前景 IoU、差异墨迹、最差分区、像素门禁通过数；逐例与聚合双重容差。候选图本身被修改时同时给出 engine-only 与 end-to-end 两组对比。
- **无参考结构质量**：L1 几何报告（重叠 / 交叉 / 标签遮挡 / 对比度 / 建议项）、图层报告、画廊审计（错误 / 告警 / 混合渲染 / 字节数）、原生 PPTX（有效数 / 公式 / 位图 / 形状）、跨格式一致性（SSIM / MAE / PDF 位图 / 可提取文字）、编辑稳定性、冻结复刻基线。
- **效率**：DSL + Scene 编译耗时、原生 PPTX 导出耗时（同进程交错测量取中位数）、SVG / PPTX 字节数、节点 / 边数、Lint 告警。
- **能力覆盖**：复刻评测数、几何通过 / clean 数、图层通过数、审计 ok 数、PPTX 有效数与公式数、跨格式通过数、编辑稳定性与冻结基线状态；任一计数减少即阻断。
- **允许的权衡**：区分硬阻断与可补偿的软退化。结构/能力/内容完整性、`gate` 通过丢失、缺失案例、编译/渲染失败、参考图变化与超出软上限的退化始终阻断；软上限内的质量退化可由编译/PPTX 导出提速 ≥20% 或 SVG/PPTX 体积缩小 ≥10% 补偿，效率软退化可由质量显著提升（`meanAbs` ≥0.5 或相对 3%、`inkIoU` ≥0.02、SSIM ≥0.01、`gate` 通过 +1）补偿。被接受的权衡写入报告 `Accepted tradeoffs` 与 PR 评论；`--no-tradeoffs` 可切回严格模式。
- **CI 与分支保护**：`.github/workflows/ci.yml` 新增 `regression-gate` job，在每次 PR 与 push 到 `main` 时运行；上传报告 artifact、写入 job summary，并在 PR 上创建/更新一条带指标表的评论。`docs/REGRESSION_GATE.md` 给出把 `test` 与 `regression-gate` 设为 `main` 必需状态检查的 `gh api` 命令。
- **冻结基线与守卫**：`npm run regression:freeze` 写入 `docs/validation/regression/baseline.json`；PR 修改基线时要求 `engineDigest` 与 PR 构建一致、环境指纹一致时不得变差、删除直接阻断。基线守卫复用同一套 tradeoff 规则。基线未改动时不会因「过期」阻断，A/B 门禁仍是权威。
- **测试**：新增 `tests/regression_tests.mjs`（像素指标、复刻/效率/结构/能力比较、容差边界、tradeoff 接受/拒绝/硬阻断、CLI 冒烟）并接入 `npm test`。
- **实测（本机 Windows，缩略图参考，base = head = `4600dd5`）**：复刻 44/44 例可测、44 例 SVG 逐字节一致，`meanAbs 8.8326`、`inkIoU 0.8288`、SSIM `0.8637`、门禁通过 43/44；编译 163.5 ms、PPTX 导出 834.8 ms、SVG 2,425,248 字节、PPTX 9,577,733 字节；几何 47/47 通过（10 clean）、图层 48/48、画廊审计 72 ok / 92 warning / 0 error / 12 hybrid、PPTX DSL 41/41 有效（187 公式）、Scene 4/7 有效（31 公式）、跨格式 2/2、编辑稳定性通过、冻结基线通过；全量门禁约 1 分 50 秒。故意把 Scene 字号缩到 0.9× 后，A01/HD05 两例即触发 15 条阻断（`meanAbs`、`inkIoU`、SSIM、MAE、前景 IoU、差异墨迹、最差分区与聚合项），验证门禁能抓住真实退化。tradeoff 验证：构造基线 `meanAbs` 比当前好 0.35、编译/PPTX 耗时慢约 47% 的场景，门禁 PASS 并列出 45 条 accepted tradeoffs；`--no-tradeoffs` 下同一场景 FAIL（45 条阻断）；把 `meanAbs` 差距扩大到 0.7（超出软上限）后，即使提速约 47% 仍 FAIL（45 条硬阻断、0 tradeoff）。

## 2026-12-24 · 构图与路由：动态列宽、主/支路权重、panel/cluster 分组、边标签避障与总线布线

路线图 P1-2 的剩余能力。逐图调坐标不能泛化，所以把「模块怎么排、线怎么走、标签放哪」做成编译器行为：

- **`design.mjs` 动态尺寸**：列宽按该层最长标签/说明在 140–200px 间取值（4px 网格，并受 10000px 画布预算约束），模块高度随换行变化；短标签不再浪费宽度，长标签不再挤成多行。
- **主/支路权重**：按数据流求最长输入→输出链作为主路，主路流描边 2、分支 1.25，主路模块描边 1.5、其余 1；`flow.weight` 可显式给 `"main"` / `"branch"` 或 0.5–4 的数值覆盖。
- **`panel` / `cluster` 分组**：模块可声明所属 panel 与 cluster，生成两层嵌套的背景容器（标题 + 圆角框，画在模块之前）。成员在版面上必须连续、cluster 必须属于唯一 panel 且落在其 panel 内、容器标题放不下或容器互相重叠都直接报错，不静默画错。
- **自动总线**：同一对层之间 ≥3 条前向流自动走 `route:"bus"`，共用一条主干。
- **`scene.mjs` 总线式布线**：`route:"bus"` + 同组共享的 `bus` id，组内连线共用一条主干（左右端口走竖干、上下端口走横干），各自只画分支；主干或分支被障碍挡住、端口朝向不一致时整组退回独立正交路由；缺 `bus` id 报 `ROUTE` 诊断。
- **`scene.mjs` 边标签避障**：默认仍是「最长段中点」，只有压到文字、别的标签或实心形状时才沿自身路径滑到第一个空位，且不会落在共享主干上；`labelPosition`（0–1）按路径长度比例固定标签位置。无冲突的既有示例输出逐字节不变（`docs/validation/geometry/report.json` 除 `relation_induction` 外无差异）。
- **示例与报告**：`examples/relation_induction.scene.json` 由 plan 重新生成（892×224，列宽 200/200/200/200/168，主路 2px）；新增 `examples/panel_grouping.plan.json` + `.scene.json`（两层 panel/cluster + 4 条总线边，1104×260，几何全绿）；`docs/validation/geometry/report.json` 与 `docs/validation/layers/report.json` 刷新。
- **实测**：47/47 可编译示例过硬检查，`clean` 9→**10** 例（新增 `panel_grouping`）；80 模块 8×10 计划 0 行文字溢出、70 条总线边 0 交叉、0 重叠、0 标签遮挡；带 panel/cluster 的 6 模块计划几何全绿。新增 `tests/routing_tests.mjs`（总线主干/回退/缺 id、标签避障/固定位置、动态列宽、主支路权重、panel/cluster 校验与几何、80 模块溢出与交叉）并接入 `npm test`。

## 2026-12-24 · 生成器的版式纪律：字号阶梯、色盲安全色板、4px 网格与色系口径

硬门禁全绿之后，建议项里仍有三类大面积未达标：字号层级 30/46 不单调、主色数 35/46 超 8、色盲安全 39/46 有塌缩对、4px 网格对齐 40/46 偏低。逐图调参不能泛化，所以把版式纪律做进生成器，并把三个度量口径改成它们本来要测的东西：

- **度量口径修正**（`src/core/contrast.mjs` + `src/core/geometry.mjs`）：
  - `isChromatic` 的彩度阈值从 18 提到 48：石板灰文字（`#334155`、`#64748b`，彩度 34–39）与纸色底（`#eff6ff`、`#dbeafe`，彩度 10–35）是中性色，不再算「有彩色」。
  - 主色数按**色系**计：新增 `hueOf` / `hueFamily`，同一色相的深浅、淡色、深色归为一个色系；报告同时给出 `palette.hues`（色系数，决定建议项）与 `palette.chromatic`（十六进制个数，仅作信息）。
  - 色盲安全改为比较**色系代表色**（每个色系里最饱和的非纸色成员），同色相深浅不再互相误报；蓝 `#2563eb` 与紫 `#7c3aed` 在红绿色盲下 ΔE 1.7 的塌缩仍会被抓出。
  - 网格对齐只量**形状边**：文字框宽度由字体度量决定，不是版式决策，不再拉低对齐率。
- **`mechanism.mjs`**：6 档字号阶梯（16 / 11 / 9.5 / 8.2 / 7 / 6，相邻 ≥1.1×，动态字号用 `snapSize` / `fitSize` 落到阶梯上）；8 个色相在 protanopia / deuteranopia 下两两 ΔE ≥ 15（琥珀 `#f59e0b`、紫 `#6b21a8` 替换原来的 `#d97706` / `#7c3aed`）；面板、块、卡片、图表坐标与间距统一吸附 4px 网格；≥4 个同形同色的矩形自动打 `pptx_group`，PowerPoint 里可整组移动、图层报告读作 grid。
- **`design.mjs`**：模块尺寸、间距、标题与说明基线吸附 4px 网格。
- **示例与报告**：`dual_memory_agent`、`wkm_mechanism` 由 spec 重新生成（spec 图例色同步到新色板），`relation_induction.scene.json` 由 plan 重新生成；`docs/validation/geometry/report.json` 与 `docs/validation/layers/report.json` 刷新。
- **实测**：46/46 过硬检查不变；建议项失败数 alignment 40→27、hierarchy 30→28、palette 35→**0**、colorblind 39→16；`clean` 1→**9**，三张生成图全部 clean。新增 `tests/layout_tests.mjs`（色系口径、色盲代表色、形状边对齐、生成器字号/网格/色板/分组、提交报告断言）并接入 `npm test`。

## 2026-12-24 · 对比度感知的墨色解析：生成器与 Lint 共用一套颜色数学

L1 几何报告发现 10 例对比度未达 AA。逐图改色只能修一次，所以把「文字落在什么底色上、最少改多少才能读」做成引擎能力：

- 新增 `src/core/contrast.mjs`：WCAG 对比度、Lab ΔE、Machado 2009 色盲模拟，以及 `readableOn(background, preferred, {minRatio})`（沿黑/白方向按 1% 步进，取 Lab ΔE 最小的达标色，保留色相；返回的十六进制本身达标，不靠浮点余量）与 `readablePair(background, foreground)`（文字与填充谁动得少改谁）。`geometry.mjs` 改为从这里复用颜色数学。
- 生成器接入：`mechanism.mjs` 的面板弱化文字、徽章、标签、热力图数值、链/合并/分层卡片的文字都按所在填充解析；`scripts/gen_architecture.py` 通过 `bin/contrast.mjs --json` 批量解析主题色块；`design.mjs` 的标题/说明墨色按模块填充解析。
- Lint：`engine.js` 的 `runLint` 新增对比度检查（`对比度不足: "…" #fg on #bg 2.75:1 < 4.5:1`），按绘制顺序（back → mid → front）取文字背后最上层实心形状，半透明填充先与画布合成，`{#color:…}` 行内色段逐个检查；`build.mjs` 把 `contrast.mjs` 内联进 `engine.js` 与 Scene 包，保持零依赖单文件。
- 几何适配器修正：DSL 画布 `bg=bg` 等主题名先解析再测（此前被当成透明画布跳过对比度）；行内色段 `{#0ea5e9:…}` 补回 `#`；DSL 原子按图层顺序排序，与渲染器一致。
- 示例与预设：10 例失败示例与 `engine.js` 内置预设按解析结果改色（`fame_training_framework` 白字压 `#f57922` → 填充 `#ba5c1a`；`mer_tkgr_arch`/`transfir_v5` 的 `#94a3b8`、`#0ea5e9`、`#7ead62`、`#9d83be` 等按 `readableOn` 结果替换；`dual_memory_agent`/`wkm_mechanism`/`semagram_architecture` 由生成器重新生成）。
- 实测：`docs/validation/geometry/report.json` 46/46 可编译示例全部过硬检查，对比度违规 0 处（原 60 处）；`npm run audit:gallery` 无新增告警；新增 `tests/contrast_tests.mjs` 并接入 `npm test`。

## 2026-12-23 · L1 几何报告：不依赖参考图的布局与可读性门禁

复刻管线靠 `meanAbs` / `inkIoU` 对参考图打分，但无原图生成时没有参考图可对，且像素指标看不出重叠、标签碰撞与低对比度。新增 `src/core/geometry.mjs`（纯函数）+ `bin/geometry.mjs`（CLI），从渲染器实际画出的原子与路由后的连线计算九项指标：

- **硬检查**（决定 `pass`）：节点重叠（同尺寸错位堆叠、半透明叠加、圆-圆维恩、包含关系、无文字徽章按分层放行）、边标签与文字/其他标签碰撞、WCAG 对比度（正文 4.5、大字 3.0；大字按 24px / 18.66px 粗体；透明画布跳过）。
- **建议项**（只报告）：连线交叉数、留白率、4px 网格对齐偏差与共享边比例、字号层级单调性（≤6 档且相邻 ≥1.1×）、主色数（≤8 有彩色）、色盲安全（Machado 2009 模拟，ΔE76 < 10 视为塌缩）。
- 数据来源：Scene 走 `compileScene({audit:true})`（本次为 audit 补上路由后的边与标签位置）；DSL 读 `doc.items` 与 SVG `layer_edges`（路径采样成折线，标签取药丸矩形）。
- 接入：`npm run geometry -- <src> [--check]`、`npm run geometry:all`（写 `docs/validation/geometry/report.json`）、`verify.mjs --geometry`（默认只报告，加 flag 才判死）、CI 断言报告不过期、`tests/geometry_tests.mjs` 进 `npm test`。
- 实测（46 个可编译示例）：36 例过硬检查；10 例因对比度未达 AA 失败（`fame_training_framework` 白字压 `#f57922` 2.75、`mer_tkgr_arch` `#94a3b8` 2.56、`semagram_architecture` 白字压 `#0284c7` 4.1、`trustllm_exact_replica` `#0d9488` 3.74、`tsne_case` `#d64c4c` 4.2、`dual_memory_agent` / `wkm_mechanism` `#64748b` 压 `#e9f3fe` 4.24、`semagram_hero_banner` 4.37）；重叠 0、标签碰撞 0、交叉 0。这些是真实缺陷，未顺手改示例，如实记录在报告里。

## 2026-12-23 · 工作台改为构建产物

`semagram.html` 与 `semagram_scene.html` 原本有意入库（`.gitignore` 头部写着 clone-and-open）。代价是每次 `npm run build` 都产生一次 11 MiB 的提交，而仓库 HTML 体积的 91% 都来自后者这一份产物。

- 两个文件移出索引并写入 `.gitignore`；`npm run build` 仍然生成它们，`npm run pack:skill` 仍然把它们打进技能包（该脚本先 build 再打包）。
- CI 的 `test` job 在构建后上传 `workbench` artifact，不想本地构建的人可以直接下载。
- README 的「构建与自检」「仓库结构」、`docs/RELEASE_READINESS.md`、`docs/SCENE_SPEC.md` 与技能说明同步为「克隆后先 build / 从 artifact 取」。
- 说明边界：**克隆体积不会因此变小**——`.git` 的 pack 仍是 132.8 MiB，历史里已有这些 blob，除非重写历史（未做）。收益是工作区少 11.4 MiB、语言占比回归真实、diff 不再被构建产物淹没。

## 2026-12-23 · CI 接上剩下的回归脚本

`ci.yml` 原来只覆盖 `npm test`、画廊审计、PPTX 结构、浏览器冒烟、格式与导入、公开基准与工作流七项，其余回归脚本只能靠人记得跑。补齐后：

- `test` job 增加「层报告不过期」（`verify:layers` 写入后用 `git diff --exit-code` 断言）与「冻结基线仍然成立」（`baseline check`），两者都是纯 Node/chrome 步骤，秒级。
- `extended-scene` job 增加 `test:scene-omml`、`verify:bridge`（Inkscape 对拍）、`test:vectorize`、`edit-stability`、`pack:skill`。
- 新增非阻塞 `release-gate` job：跑 `npm run release:gate` 并上传 `docs/validation/release/`，门禁仍按设计 fail-closed、不阻断合并，但状态每次可见。
- `benchmark:originals`、`bench:ab`、`bench:ab:office`、`test:drawingml` 与 `baseline freeze` 需要不可分发的原图或真实 PowerPoint，仍在本地跑；`ci.yml` 头部写明原因，避免以后被误认为遗漏。
- 本机验证：`test:scene-omml`、`verify:layers`（无 diff）、`baseline check`（`12.81 / 0.759` 复核通过）、`edit-stability`、`pack:skill` 均通过；`verify:bridge` 与 `test:vectorize` 依赖 Inkscape/cairo，本机没有，交给 CI 的 `extended-scene` job 验证。

## 2026-12-23 · 指标口径复核与 P0–P2 待办重排

按外部评审报告逐条核对当前 `main`（`3effcb8`），结论写入 README 的「质量门禁与实测数据 / 指标口径」与「TODO」两节。

- 复核成立的项：发布门禁 11 项阻塞、`originals` 10/19（HD 9/11）、`public_benchmark` 参考图 0 份导致 0/18、`R-0001` 实际状态为 `proposed`（证据随引擎指纹变化失效）、`ci.yml` 未接 12 个 `package.json` 脚本、`semagram_scene.html` 11.1 MiB、README 旧的 251 KB / 12.2 MB / 6 个测试 / 30+12 脚本计数过期、`design.mjs` 5 类 role 与固定 `bw=176/gx=26/gy=14`、`export_pptx.py` 拒绝 `clip-path`/`mask`/`filter` 与旋转渐变。
- 需要更正的项：`registry/rsi_elements.json` 是 **6** 个原子而非 8 个；评测报告里 `innerHTML` / `document.write` 的「局部 XSS」用三类载荷未能复现（文字与属性均经 `esc()`），真实输入面是导入器与 `registry` 里原样注入的 `svg_template`；`HD08` 已由 #8 修到 13.84（19/19、均值 7.18），只是 A/B 报告未重跑。
- README 更新：修正构建体积、测试与脚本计数、`bin/` 目录清单；新增「指标口径（三处数字为什么不一样）」；把未完成的 P0–P2 重排成带 L1/L2/L3 绑定与验收标准（DoD）的表格，历史条目改标「已完成」。

## 2026-12-23 · 局部精修支持补上缺失对象

复刻误差里有相当一部分不是「画歪了」而是「没画」（`residual_decompose` 显示 S01 有 65% 误差属于缺墨），而此前的补丁只能改已有对象，这类问题只能整图重做。现在「补上」也走同一条事务路径。

- `src/core/patch.mjs` 新增 `add` 操作：`{target:"node"|"edge", op:"add", value, parent?, index?}`，可插到顶层任意层序或指定分组内（带 `layout` 的容器按插入位置重新排版）。守卫沿用同一套 fail-closed：新对象必须带字符串 `id`，路径不得与已有节点路径或连线 id 冲突（两者在编译器里共用一个命名空间），`parent` 必须是以 `group` 类型存在、索引越界拒绝，`add` 不得携带 `field`/`before`；编译后仍做诊断不回归检查与 design contract 检查（声明了 `designPlan` 的图不允许新增连线，因为拓扑是冻结的）。返回体新增 `added:{node,edge}` 计数。
- 同一批次内「先 add 再 set」可用：每次 add 后重建索引，后续操作能直接指向新对象。
- `iterate.mjs` 的闭合回路可以把「新增」当作一条假设：Scene 用 `{op:"add", value, parent, index}`，DSL 用 `{op:"insert", id|line, text, before}` 插入一行源码，仍由整图门禁裁决，退化即回滚。
- 实测（`~/.capy/work/missing-demo`，420×160 夹具）：基线缺一个标签时渲染与参考图 `MAE 0.323`；一条 `add` 操作后 `MAE 0.000`，逐像素与参考图相同；`npm test` 全部 11 个套件通过。

## 2026-12-23 · 第四轮整改（提交 `c7fa2bd`）

### 摘要

本轮把路线图中的三项落地：文字对齐自动化、并行收益实测、跨图留出验证。两项结论与预设相反，已据实测结果改写实现、README 与技能说明。

| 方向 | 结论 |
| --- | --- |
| 文字对齐 | 新增 `align.mjs`；**局部像素误差与整图误差不同向**，回写必须经整图门禁 |
| 并行绘制 | 新增 `compose.mjs`；**并行不是提速手段**，2 路与 4 路反而更慢 |
| 跨图泛化 | 新增四个留出脚本；导出层改动在 10 个未调优图稿上全部改善 |

### 引擎改动

- 新增 `src/core/native-geometry.js`：SVG 到原生图元的共享几何转换层，覆盖曲线、转角、边界、箭头、图层与细节级别。
- PPTX 导出层修正五处：
  - 圆角按矩形短边计算 `a:gd name="adj"` 调整值，此前所有圆角都被渲染成默认半径。
  - 虚线以线宽为单位输出 `a:custDash`，此前一律退化为 `a:prstDash val="dash"`，自定义虚线节奏全部丢失。
  - 矩形描边宽度按 0.75 换算为 `a:ln w`。
  - OMML 公式垂直位置从 `y − 1.25 × size` 改为 `y − 1.55 × size`，公式不再偏上。
  - 右对齐公式的文本框宽度与起点修正，`align=end` 不再溢出。
- `route=avoid` 新增 `avoid_edges=1`：后续正交连线对已布路径的重合长度与交叉计入代价，并在先前路径旁生成候选通道。默认行为不变，按源码顺序贪心布线，不保证全局最优。

### 新增工具

| 文件 | 用途 |
| --- | --- |
| `bin/compose.mjs` | DAG 分片编排：依赖排序、环检测、有界并发、超时、重试、失败隔离、缓存、资源内联 |
| `bin/font-metrics.mjs` | 读取 TrueType/TTC 的 `hmtx`，缺字回退估算 |
| `skills/semagram-figure/scripts/align.mjs` | 逐元素文字与公式对齐建议，按行/列墨迹剖面定位 |
| `scripts/holdout_regression.mjs` | 全部样例的编译与 PPTX 审计健康度 |
| `scripts/holdout_parity.mjs` | 当前引擎与基线引擎的 SVG 渲染像素对比 |
| `scripts/holdout_pptx_parity.mjs` | 当前引擎与基线引擎的 PPTX 包结构对比 |
| `scripts/holdout_office_parity.mjs` | PowerPoint 实测渲染对比，复用单次 COM 会话 |

### 用法变更

```text
# 分片编排：计划含 canvas、tasks、可选 assetDirs 与 edges
node bin/compose.mjs plan.json output.sema [jobs]

# 逐元素对齐：不加 --verify 只出报告，不改文件
node skills/semagram-figure/scripts/align.mjs fig.sema --ref ref.png --cand out.png
node skills/semagram-figure/scripts/align.mjs fig.sema --ref ref.png --cand out.png --verify --greedy --out patched.sema

# 多条正交连线避让
edge A -> B route=avoid from_port=right to_port=left
edge C -> D route=avoid avoid_edges=1
```

### 实测数据

Land 复刻按 1611 × 644 原图校准，生成器与提交的 `.sema` 逐字节一致。

| 指标 | 初版 | 上一轮 | 本轮 |
| --- | ---: | ---: | ---: |
| 原图 MAE | 26.52 | 17.29 | **13.74** |
| 墨迹 IoU | 0.621 | 0.755 | **0.813** |
| 墨迹差异像素 | 160,661 | 97,270 | **72,792** |
| 12 分区最差 MAE | 39.08 | 25.74 | **20.01** |
| Office 对 SVG MAE | 11.30 | 12.28 | 12.38 |
| 审计对象 / 原生公式 / 位图 | 947 / 56 / 9 | 975 / 56 / 10 | 978 / 56 / 10 |

**并行收益实测**（Land 拆 10 个可独立编译片段）：

| 并发 | 中位耗时 | 相对串行 | 输出一致 |
| --- | ---: | ---: | --- |
| 1 路 | 65 ms | 1.00 | 基准 |
| 2 路 | 118 ms | 0.55 | 逐字节一致 |
| 4 路 | 109 ms | 0.60 | 逐字节一致 |

根因：整图编译约 20 ms（40 个样例合计 153 ms），worker 启动与模块加载约 125 ms。`jobs=1` 因此改为进程内编译，不再付启动开销。分治的价值在多智能体分工、局部返修与编辑边界，不在墙钟时间。

**留出验证**（以「回退本轮三处引擎改动」的引擎为基线）：

| 图稿 | 基线 MAE | 当前 MAE | 变化 |
| --- | ---: | ---: | ---: |
| adatkg_arch | 8.913 | 8.781 | −0.132 |
| adatkg_mech | 6.556 | 6.017 | −0.539 |
| adatkg_ultra | 8.195 | 7.708 | −0.487 |
| autolayout_demo | 5.041 | 4.859 | −0.182 |
| dag_boxplot_demo | 3.817 | 3.688 | −0.129 |
| detail_levels_demo | 6.776 | 6.019 | −0.757 |
| dual_memory_agent | 8.061 | 7.731 | −0.330 |
| fame_training_framework | 10.857 | 9.685 | −1.172 |
| five_types_showcase | 8.906 | 7.992 | −0.914 |
| gallery_blip2 | 7.513 | 6.768 | −0.745 |

10 个样例全部改善、0 例退化，平均 −0.539，且 10 个样例的 SVG 渲染逐字节一致，证明改动只作用于导出层。

### 回归

`npm test`（41 例、33 类、4,626 源对象映射）、`npm run test:workflow`、Chromium 冒烟、`doctor.mjs` 均通过。技能源目录与本地安装副本逐字节一致，离线包 `dist/semagram-figure-skill-0.0.1.zip` 已同步。

### 破坏性变更

无。`route=avoid` 的旧默认行为保留，`compose.mjs` 的 `jobs=1` 语义未变，DSL 语法无新增必填项。

### 已知限制

- Land 仍保留 101 条「双栏字号偏小」提示，复刻按原图字号，需按物理尺寸检查缩印。
- `align.mjs` 只处理文字与公式，不处理路径、矩阵网格与照片位置。
- 留出集只有 10 例且只覆盖导出层；公式数学等价仍未自动验证，图片在 PowerPoint 中的色彩管理未复核。
- 统一几何与语义 IR、全局布局优化、真正的多智能体并行绘制、跨样本 RSI 闭环、Linux/macOS 验证仍开放。

### 踩坑记录

以下问题在实现中实际发生并已修复，记录以便复用：

1. Chrome `--screenshot` 必须用绝对路径，相对路径静默失败，只在 stderr 报「系统找不到指定的路径」。
2. SVG 不能用 ffprobe 取尺寸，`imageSize()` 返回无效值导致 `--window-size` 报错，须解析 `width`/`height` 属性。
3. PowerPoint COM 逐文件启动极慢（10 例超过 10 分钟），必须单次会话批量导出。
4. 脚本内 `fs.rmSync` 会触发工作区 safe-delete 守卫，临时目录留在原地不删。
5. 生成器依赖 Pillow，但默认 `python` 指向的 3.13 环境没有该包；本机需用 `C:/Python311/python.exe`。

## 2026-12-23 · 第三轮整改

Land 复刻首次通过默认复刻门槛（MAE 13.74 ≤ 14，墨迹 IoU 0.813 ≥ 0.45），`deliveryReady=true`，经 Windows PowerPoint 实测打开。修复圆角、虚线与公式基线，新增多线避让的初版。

## 2026-12-23 · 第二轮整改

Land 复刻引入检测框分离、照片估补、独立命名组与嵌套组展平问题修复；Office 实际打开改为只读导出第一页比较。引入 `route=avoid` 正交避障、`obstacle`、`hidden`、`locked` 属性与宋体 TTC 度量。

## 2026-12-23 · 第一轮整改

建立 [技术评审与整改记录](TECHNICAL_REVIEW.md)，完成 41 例、33 类、4,600 个源对象到原生 PPTX 的映射审计，补齐字体度量、导出问题检查与源码定位。
