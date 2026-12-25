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

自动提案：`--propose align`（文字/公式位移）、`--propose palette`（逐形状取参考色）、`--propose remove`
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

当前基线（阶段 2 第四轮之后）：48 张原图，手画候选 **19 张**（A01 / A02 / A03 / C01 / C02 / C03 / F01 / F02 / F03 / HD01 / P01 / P02 / P03 / S01 / S02 / S03 / T01 / T02 / T03），
`hand_drawn_pass` **7 张**：A01（SSIM 0.855 / IoU 0.936 / MAE 0.035）、A03（0.854 / 0.949 / 0.039）、
F01（0.852 / 0.990 / 0.038）、S01（0.924 / 0.915 / 0.027）、T03（0.852 / 0.972 / 0.032）、
HD01（0.929 / 0.920 / 0.015，`mosaic_suspect=true`）、C02（0.903 / 0.921 / 0.029，`mosaic_suspect=true`）。

未过门 12 张（括号内为诊断字段 `ssim_soft`，双图 σ=1px 模糊后的 SSIM，不参与门禁）：
- S02 0.881 / 0.963 / 0.026（0.951）—— 差 0.019，文字字形栅格化 + 缩略图；
- P01 0.813 / 0.920 / 0.037（0.896）、S03 0.812 / 0.847 / 0.044（0.863）、P03 0.803 / 0.963 / 0.038（0.885）；
- P02 0.791 / 0.821 / 0.038（0.891）、C01 0.791 / 0.748 / 0.043（0.874）；
- T01 0.770 / 0.984 / 0.054（0.876）、T02 0.712 / 0.979 / 0.046（0.808）、C03 0.671 / 0.928 / 0.064（0.814）；
- F03 0.539 / 0.652 / 0.099（0.616）、A02 0.399 / 0.752 / 0.135（0.518）、F02 0.350 / 0.698 / 0.101（0.534）。

`verify --fast --strict`：14 张通过（meanAbs 3.92–12.83），5 张未过（C03 17.37、F02 25.81、F03 25.95、A02 35.26；T01 15.55）。

**关于「锐利矢量 vs JPEG 参考」的系统性差距**：多张图做了 oracle 上限实验（把参考图某一类像素直接拷进候选）：
T02 即使整块蓝色区域完美也只有 SSIM 0.857；P03 把照片/文字/剪影/图标四类区域全换成参考像素后整图也只有 0.934；
P01/P02/S02 双图 σ=1px 模糊后 SSIM 分别到 0.896/0.891/0.951。结论：门禁的原始 SSIM 对「参考是 JPEG、候选是清晰矢量」
的图存在结构性折损，**不得**靠给候选加模糊去凑分（实测加 blur 反而降 SSIM），也**不得**下调阈值；
`ssim_soft` 只作为诊断，用来区分「结构没对齐」与「只差边缘软硬」。

**照片/自然图像区域的规则**：照片**保留为嵌入位图**（`asset` 图元 + `src=` 相对路径，CLI/verify 自动内联为 data URI），
**不要**拆成纯色 `rect` 网格。裁图用统一工具（不要手写 base64）：

```bash
node skills/semagram-figure/scripts/crop_asset.mjs --ref benchmark/originals/<id>.jpg   --box x,y,w,h --out benchmark/candidates/assets/<id>_photo1.jpg --id photo1 [--clip round|circle] [--rx 8]
# 输出可直接粘贴的 asset 行：asset id=photo1 x=.. y=.. w=.. h=.. src="./assets/<id>_photo1.jpg"
```

`asset` 支持 `fit=cover|meet`、`clip=round|circle`、`rx=`、`shadow=1`；SVG 输出 `<image>`，PPTX 导出为嵌入图片。
benchmark 结构门：允许 `<image>`（照片），但 `mosaic_cells`（宽高都 ≤ 8px 的纯色 `rect` 数量）> 400 视为色块糊图，
`mosaic_suspect=true` 且结构门直接失败。热力图/图表必须用 `heatmap`/`bars`/`curve` 等图表图元，不能用色块网格代替。
