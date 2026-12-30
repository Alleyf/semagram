# 参考图复刻工作流（测量 → 编写 → 复核）

> **唯一路线：语义手画。** 参考图只用来量图，候选必须由 `.sema` 原生图元手写而成。
> 栅格描摹（vectorize）已移除；PPTX/PDF 导入的几何不能当作复刻候选（`scripts/benchmark_handdrawn.py`
> 会把它们排除在通过数之外）。

## 0. 位图复刻：语义重写，不做栅格追踪

位图没有结构可导入。把它描成匿名路径（一条 `path` 里几千条子轮廓）能凑像素分，但浏览器里选不中、PPT 里不是图元、也没法改一个字，所以本仓库不做追踪。流程是「量 → 重写」：

```bash
npm run rewrite -- ref.png -o figure.sema --json measure.json
```

`scripts/rewrite_skeleton.py` 给出骨架：面板（大面积浅色填充）、分隔线（细长连通域）、文字行（连通域按垂直重叠聚类，字号由墨高反推）各带 `id`，文字是 `TEXT_n` 占位。接下来是作者的工作：把占位换成真实文字、删掉多余框、补箭头与图标——每一步都是改一个具名节点，改完 `node bin/semagram.mjs figure.sema -o figure.svg --lint` 自检。

参考实现：`examples/kg_aggregation_leanrag.sema`。

## 1. 量图（用 probe，不写临时脚本）

```bash
node .workbuddy/skills/semagram-figure/scripts/probe.mjs ref.png [--json] [--focus x,y,w,h]
```

一次调用输出（约 2 KB）：尺寸与底色、调色板（含每色包围盒）、连通域 `blocks`（`frame` 外框 / `block` 实心块 / `line` 分隔线）、`textLines`（文字行 bbox、`h` 墨高、`sizeHint` 字号提示）。要点：

- **外框/面板**：取 `frame` 或调色板中浅色填充的 `bbox`；抗锯齿会加宽 1–2 px。
- **色块**：`palette` 的 `bbox` 或 `block`；堆叠色块用 `stack ... dir=up-right front=first`。
- **文字**：`textLines` 的 `h` 用来校准 `size`（拉丁文墨高约为 0.72–0.95 em；含括号/上下标时偏大，以渲染复核为准）。
- **曲线**：`wave ... frame=0 pad= cycles= amp_px=`，周期/振幅按 `probe` 的 bbox 与像素扫描确定。
- 需要逐行像素时再用 `probe --density` 或 `ffmpeg -f rawvideo -pix_fmt rgba`，不要每次重写脚本。

## 2. 映射到源码

- 画布尺寸 = 参考图尺寸；`canvas w=.. h=.. font=arial`（或 `times`）。
- 外框、色块用显式 `rect`；不要依赖自动布局改变像素位置。
- 公式全部用 `math`（`expr="R_{N1}"`），不要用 `text` 拼。
- 文本用 `font=sans`（Arial）并设 `align=middle`；字号按 `textLines.h` 校准。
- 修改已有源码前先 `inspect.mjs <src> [--grep 词|--near x,y|--id 子串]` 定位图元与行号，不要整份读取（Scene 的 `outline` 会占 15–30 KB/公式）。

## 3. 编译与复核

```bash
S=.workbuddy/skills/semagram-figure/scripts
node $S/verify.mjs examples/<name>.sema --ref ref.png --outdir out/check --fast --strict
```

- `--fast` 跳过 PPTX 导出/审计与 PowerPoint，约 0.7 s/轮；输出带 `[FAST: PPTX audit skipped — not delivery-ready]`，最终交付必须去掉 `--fast` 加 `--open`（两者互斥）。
- 输出 `hotspots: (x,y):diffPx→节点ID或DSL行号`，直接按映射回源码修改。
- `diff.png` 仅在热点坐标无法解释时查看；`meanAbs` 受字体/抗锯齿影响，`inkIoU` 对几何错位更敏感。
- 阈值默认 `maxMean=14`、`minIoU=0.45`（`--max-mean`/`--min-iou` 可调），只用于门禁。
- **停止规则**：过阈值且 top-3 热点已修或可解释即停；最多 2 轮返修，残差如实写入交付说明。

## 4. PPTX 复核

```bash
node .workbuddy/skills/semagram-figure/scripts/pptx-audit.mjs out/<name>.pptx --font arial --open
```

检查：

- `valid: true`，`missing` 为空，`equations` 等于 `math` 节点数。
- `fonts.latin` 仅含 `Arial`（或 `Times New Roman`）与 `Cambria Math`；`fonts.eastAsia` 含 `宋体`。
- `powerpointOpen.opened: true`。
- 人工用 PowerPoint 打开看：文字不折行、公式为可编辑公式、色块/波形与 SVG 一致。

## 4.1 收尾闭环（一条假设一轮）

热点清到还剩一批“文字/公式差几像素”时，不要手工逐条试坐标，交给闭环：

```bash
node .workbuddy/skills/semagram-figure/scripts/iterate.mjs fig.sema \
  --ref ref.png --propose align --align-shift 8 --rounds 6 --render-budget 24
# 配色偏移用实测提案（仅 Scene）：按填充色分组，取样参考图同位置的色调，逐组过整图门禁
node .workbuddy/skills/semagram-figure/scripts/iterate.mjs fig.scene.json   --ref ref.png --propose palette --rounds 20 --raster
# 多余内容用删除提案：候选有墨、参考无墨的区域映射到覆盖元素，逐条过整图门禁
node .workbuddy/skills/semagram-figure/scripts/iterate.mjs fig.sema --ref ref.png --propose remove --rounds 8

# 文字整体偏宽/偏窄（同一字体在两种栅格器里字宽不同）用字距实测提案：试 -0.24/-0.12/+0.12/+0.24 px 四档整幅字距
node .workbuddy/skills/semagram-figure/scripts/iterate.mjs fig.scene.json   --ref ref.png --propose tracking --raster
```

- 每轮只应用一条位移（或 `--edits edits.json` 里的 `set` / `replace` / `insert` / `remove` / `add`），重渲染后由整图门禁裁决：`meanAbs` 有收益、`inkIoU` 不降、差异墨迹不增、12 区无单区退化，才接受；否则回滚。
- 结果写在 `<outdir>/report.json`：每轮的原因、假设、前后 `meanAbs/inkIoU/diffInk` 与决策，以及结束时仍存在的残余热点（已映射到行号 / 节点 ID）。
- 输入文件默认不改，确认后才加 `--write`；`best.*` 始终是当前最优版本。

## 4.2 手画覆盖率

```bash
python scripts/benchmark_handdrawn.py
```

只统计 metadata 里没有 `source: DrawingML` / `import: PDF display list` 的候选，输出
`docs/validation/hand_drawn/report.json`：`originals / hand_drawn / hand_drawn_pass / imported / missing`。
当前基线（e27d98d2）：48 张原图里手画候选 1 张（T01），通过 0 张；其余 38 张是导入、9 张缺候选。

## 4.3 跨图回归门（防自进化恶化）

```bash
node scripts/regression_gate.mjs            # 检查 docs/validation/regression/baselines.json 里的全部手画基线
node scripts/regression_gate.mjs --freeze   # 有意更新基线时重新冻结（当前源文件 + 参考图）
```

- 清单在 `docs/validation/regression/baselines.json`（`id / input / ref / font / theme`），每图基线由
  `scripts/baseline.mjs freeze` 写到 `docs/validation/regression/<id>.json`（指标、清单、引擎指纹、源/参考摘要）。
- 判定：允许一图改善，但不允许任何一图退化超过漂移阈值（`meanAbs +0.25`、`inkIoU -0.01`、单 tile `+1.0`、
  `diffInk +10%`）；公式/图片/连线数量减少视为内容丢失直接失败。
- 参考图（gallery originals）不随仓库分发：缺参考的用例会被跳过并标注；有原图的环境加 `--require-refs` 强制失败。
- 引擎改动后先跑回归门，再跑 `npm test`；规则改动（写入 skill/引擎的通用规则）必须在独立留出图上复测并人工确认。

## 5. 常见偏差与修法

| 偏差 | 原因 | 修法 |
|---|---|---|
| 文字整体偏大/偏小 | 参考图字号与 SVG 字号换算 | 按 bbox 高度校准 `size` |
| 文字基线偏上/偏下 | `text` 的 y 是基线 | 调 `y` 或 math 的 `y` |
| 色块堆叠方向反 | `stack` 默认向右下、后画在上 | `dir=up-right front=first` 或改坐标 |
| 波形周期/振幅不对 | 默认 `cycles=3`、`amp=0.42` | 设 `cycles`、`amp_px`、`pad`、`t0/t1` |
| 公式变成普通文本 | 用了 `text` | 改 `math` |
| PPTX 打开失败 | 包缺 master/layout/theme | 用 8.1+ 引擎重新 `npm run build` 并导出，跑 `pptx-audit.mjs` |
