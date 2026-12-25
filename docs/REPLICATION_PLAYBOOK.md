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

当前基线（阶段 2 第六轮之后）：48 张原图，手画候选 **19 张**（A01 / A02 / A03 / C01 / C02 / C03 / F01 / F02 / F03 / HD01 / P01 / P02 / P03 / S01 / S02 / S03 / T01 / T02 / T03），
`hand_drawn_pass` **11 张**：HD01（SSIM 0.940 / IoU 0.921 / MAE 0.013，11 张嵌入位图照片）、C02（0.926 / 0.926 / 0.024，18 张嵌入位图照片）、
S01（0.924 / 0.915 / 0.027）、P03（0.904 / 0.986 / 0.023，17 张嵌入位图猫图）、S02（0.902 / 0.964 / 0.023，6 张嵌入位图缩略图）、
A01（0.855 / 0.936 / 0.035）、A03（0.854 / 0.949 / 0.039）、P02（0.853 / 0.877 / 0.028）、T03（0.852 / 0.972 / 0.032）、
F01（0.852 / 0.990 / 0.038）、C01（0.850 / 0.805 / 0.033，建筑照片 + Python logo 嵌入位图）。
19 张全部通过结构门（`mosaic_cells` ≤ 400，照片均为 `<image>` 嵌入位图，无位图网格）。

未过门 8 张（括号内为诊断字段 `ssim_soft`，双图 σ=1px 模糊后的 SSIM，不参与门禁）：
- S03 0.855 / 0.892 / 0.034（0.908）、P01 0.832 / 0.926 / 0.034（0.908）、T01 0.825 / 0.986 / 0.044（0.923）；
- C03 0.769 / 0.957 / 0.045（0.882）、T02 0.712 / 0.979 / 0.046（0.808）；
- F03 0.621 / 0.678 / 0.072（0.701）、A02 0.588 / 0.804 / 0.093（0.707）、F02 0.423 / 0.743 / 0.082（0.613）。

`verify --fast --strict`：16 张通过（meanAbs 3.47–12.84），3 张未过（F03 17.49、F02 20.94、A02 24.04）。

第六轮（`feat/round-5`）要点：9 个 subagent 并行，P02 与 C01 过门（11/19）；C03 的 15 个矩阵网格改为 30×30 实测 `heatmap`（verify 17.30→12.56、SSIM 0.657→0.769）；
A02 的 9 张照片、F03 的 21 张插图/胸片/机器人、C01 的建筑照片与 logo 改为嵌入位图（A02 verify 35.26→24.04、SSIM 0.399→0.588；F03 25.95→17.49、0.539→0.621）；
引擎/质检：`math` 重音改居中笔画（`\hat`/`\bar`/`\tilde`/`\vec`）与 `\left.`/`\right.`、`text stroke=` 同色描边加粗、`ellipse blur=` 改像素 σ 并包住描边（旧实现把 `blur=0.3` 量化成 σ5.5）、`arrow_units=px`、
宏展开元素带 `macro={name,useLine,bodyLine}` 让 `align`/`iterate --propose align` 改 `use` 行而非共享宏体行、`--align-types` 可纳入几何图元、`review` ink-fit 的 ink box 只统计与相邻墨迹相连的像素（单个 JPEG 噪声像素不再触发整图缩放）。
F03 的 oracle 实验：即使把全部图标与偏好对框都裁成位图，raw meanAbs 也只能到 14.51 —— 密集彩色插图 + 压缩圆体文字在「文字/框/箭头/图标仍用图元」的约束下 ≤14 不可达。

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
