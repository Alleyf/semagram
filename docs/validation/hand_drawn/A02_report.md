# A02 手绘语义复刻报告（architecture，1005×405）

候选文件：`benchmark/candidates/A02_hand.sema`
参考图：`benchmark/originals/A02.jpg`（1005×405）
复刻方式：混合（手写原生 `.sema` 图元 + 9 张照片嵌入位图 `asset`）。文字/框/箭头/矩阵/公式/热力图均为原生图元；9 张自然照片（左面板 3 张任务图、中面板 2 张输出图、右面板 4 张宫殿图）用 `crop_asset.mjs` 从参考图 1:1 裁成无损 PNG，以相对 `src=` 写入 `asset`。无自动描摹、无 PPTX/PDF/SVG 导入。
未导出 `docs/validation/hand_drawn/A02.svg`（未过门，按流程不加入交付 SVG）。

## 1. 最终指标（未过门，如实记录）

### 1.1 `verify --fast --strict`

命令（`--renderer inkscape` 与 benchmark 门禁栅格器一致；默认 Chrome 栅格器单列）：

```bash
node skills/semagram-figure/scripts/verify.mjs benchmark/candidates/A02_hand.sema \
  --ref benchmark/originals/A02.jpg --outdir .tmp_verify --fast --strict --renderer inkscape
```

| 指标 | 本轮结果（r10） | 上轮结果（r9） | 门槛 | 判定 |
| --- | --- | --- | --- | --- |
| 结论 | **VERIFY FAIL** | VERIFY FAIL | — | 未过门 |
| meanAbs（inkscape） | **14.57** | 15.89 | ≤ 14 | 未过（差 0.57） |
| meanAbs（默认 Chrome） | **15.24** | 16.86 | ≤ 14 | 未过（差 1.24） |
| ssim（inkscape） | **0.7369** | 0.7080 | — | — |
| ssim（Chrome） | **0.7298** | 0.6980 | — | — |
| inkIoU（inkscape） | **0.785** | 0.763 | ≥ 0.45 | 通过 |
| inkIoU_soft | **0.788** | 0.766 | — | — |
| diffInk | 34823 | 39755 | — | — |
| 残差分解（share） | missing 13.1% / extra 16.2% / inkTone 52.1% / bgTone 3.7% / shade 15.0% | missing 11.8% / extra 19.5% / inkTone 51.8% / bgTone 3.7% / shade 13.2% | — | — |
| geometry（advisory） | overlap=0, crossings=0, labels=0/0, contrast=2.35 | 同左 | — | 非阻塞 |
| complexity | primitives=754（text=252 rect=196 line=195 polygon=53 path=48 image=10）svg=364KB | primitives=740 svg=365KB | ≤1500 / ≤800 / ≤1.5MB | 通过 |

### 1.2 Benchmark 门（`python scripts/benchmark_handdrawn.py`）

| 指标 | 本轮结果（r10） | 上轮结果（r9） | 门槛 | 判定 |
| --- | --- | --- | --- | --- |
| SSIM | **0.7379** | 0.7090 | ≥ 0.90 | 未过 |
| ssim_soft（诊断） | **0.8507** | 0.8280 | — | — |
| foreground IoU | **0.8693** | 0.8556 | ≥ 0.85 | **通过** |
| MAE | **0.0585** | 0.0637 | ≤ 0.05 | 未过 |
| structure_gate | **true** | true | text≥3 / geom≥10 / mosaic_cells≤400 | 通过 |
| mosaic_cells | **72** | 42 | ≤ 400 | 通过 |
| mosaic_suspect | **false** | false | — | 通过 |
| flat_assets | **0** | 0 | 0 | 通过 |
| provenance | hand-drawn | hand-drawn | — | 通过 |
| pixel_gate / status | **false / `pixel_gate_failed`** | false / `pixel_gate_failed` | — | 未过门 |

SVG 结构计数：`text` 252、`path` 48、`rect` 196、`polygon` 53、`line` 195、`image` 10、`g` 440（无 `ellipse`/`polyline`）。

> 未修改任何阈值、门禁或脚本；`hand_drawn_pass` 仍为 5。

## 2. 本轮改了什么（r10）

本轮不再做整块补画，而是**逐元素坐标/字体/字号/blur 校准 + 形状描边逐类校准**。用并行渲染（Inkscape）对每个文字/公式/形状元素做单变量网格搜索，以整图 meanAbs 为唯一目标，只保留实测正收益改动：

1. **左面板 `Layer-Wise Concept Tokens` 字体修正（最大单项收益之一）**：参考实测为 Calibri 11（非 Arial 10）。宏 `lora_row` 中改为 `font="Calibri" size=11.0 blur=0.4`，单区域误差 45.8 → 27.0；连同第 2 项 15.894 → 15.782（-0.112）。
2. **`ΔW` 公式字体/字号**：`{ΔW^l_{g+1}}^L_{l=1}` 由 Times 14 改为 Calibri 13（`blur=0.4`），三行合计 -0.043。
3. **逐元素位移校准（41 处）**：对 45 个主要文字/公式元素做 dx/dy ∈ {±0.5, ±1, ±1.5} 网格搜索，保留全部正收益位移（如 `Layer-Wise Concept Tokens` dy-1、`Region Text Prompt` dx+0.5、`Layer-Wise Concept Tokens`（右面板）dy-1.5、`Layer-Wise Concept Tokens`（midL 竖排）dy+1.5、`All Learned Concept Tokens` dy-1.5、`Near The Throne` dy-1、`The l-th Transformer Layer`（粗体）dy-1 等）。15.782 → **15.374（-0.408）**。
4. **逐元素字体/字号/blur 校准（23 处）**：对 26 个主要文字元素做 font × size × blur 网格搜索，保留正收益项：`LoRA` Arial Narrow 11.49 → Calibri 12.06；`Task Learner` blur 0.6 → 0.4；midL 竖排 `Layer-Wise Concept Tokens` blur 0.6 → 0.25；`Noise Map` 11.0 → 10.45；`Embeddings` 12.0 → 11.4；`Semantic`/`Relations` Arial 9.0 → 9.45 blur 0.25；`Weight` blur 0.25；`The l-th Transformer Layer`（右面板粗体）9.97 → 10.47；`Layer-Wise Regional Cross-Attention` Calibri 9.5 bold → Arial 9.03 bold；`Sitting on The Throne` 11.4 → 10.83；`Rides A Bike` Calibri 9.2 → Arial 9.66；`Text Prompt for Inference:` 9.65 → 10.13；`Text Prompt` 12.2 → 11.59 等。15.374 → **15.004（-0.370）**。
5. **左面板外层虚线框描边**：参考实测比候选浅/细，`stroke=#333333 sw=1.6` → `#5a5a5a sw=1.0 blur=0.4`（宏 `lora_row` 3 行），连同第 6 项 15.000 → **14.663（-0.337）**。
6. **左面板蓝条水平位置（最大单项形状收益）**：参考第 4 条蓝条左缘 x=207（候选 206）、第 5 条左缘 x=226.5（候选 226），改为 `x=207.5` / `x=227.0`；第 2 条宽 7.5 → 7.0。第 4 条 -0.085、第 5 条 -0.092、第 2 条 -0.003。
7. **midR 4 个 token 方块改为 5×5 棋盘格**：参考实测为 12×12 方块 + 1px 深色边框 + 2px 周期棋盘格（紫/绿/蓝/红），候选原为粗网格/斜线且填充偏浅。改为深色边框 + 12 个 1.92px 浅色格（每方块），填充色按参考采样（`#6a4a9a/#f0d8ff`、`#3a8a6a/#b8f8d8`、`#1a5a9a/#d0f0ff`、`#a02028/#ffe0d8`）。15.004 → 15.000（-0.004，区域视觉明显更接近）。
8. **左面板形状逐类描边/位置微调**：梯形 blur 0.6 → 0.5；第 1/5 条蓝条 dy-0.5；沙漏描边 `#2b2b2b` → `#3a3a3a` blur 0.5；顶部 token 方块描边 `#333` → `#444` sw 0.8–1.2 blur 0.3。14.663 → **14.618（-0.045）**。
9. **其余文字逐元素微调（26 处）**：`V* Style`/`V* Cat`/`Task g+1:`/`Task g:`/`Task g-1:`/`V* dog`/`V* Style`/`V* Cat`/`Text Prompt`/`:`/`Output`/`Text`/`Encoder`/`Γ(·)`/`Embeddings`/`V1 Dog`/`V2 Teddybear`/`V3 Cat`/`Query`/`Key`/`Value` 等按网格结果改 font/size/blur（多为 blur 0.6 → 0.4 与 ±4% 字号）。14.618 → **14.587（-0.031）**。
10. **4 条损失曲线箭头终点**：参考箭头尖比候选低 2–4px，曲线 2 终点 145 → 149、曲线 3 263 → 261、曲线 4 277 → 281。14.587 → **14.570（-0.017）**。

**实测总收益**：verify meanAbs **15.89 → 14.57（-1.32）**、ssim **0.7080 → 0.7369**、inkIoU **0.763 → 0.785**、diffInk **39755 → 34823**；Chrome meanAbs **16.86 → 15.24（-1.62）**。benchmark SSIM **0.7090 → 0.7379**、ssim_soft **0.8280 → 0.8507**、IoU **0.8556 → 0.8693**、MAE **0.0637 → 0.0585**。残差绝对值：missing 1.88→1.91、extra 3.10→2.37、inkTone 8.23→7.59、bgTone 0.59→0.53、shade 2.10→2.18。

## 3. 残余热点与原因

整体 meanAbs 14.57，残差分解：missing 13.1% + extra 16.2% + inkTone 52.1% + bgTone 3.7% + shade 15.0%。按区域（16×16 单元）误差分布很均匀：top 10 单元仅占 2.2%、top 40 占 7.9%，没有单点热点；按语义区：左面板三行 ~3.8、右面板 transformer layer 框 ~2.0、右面板 prompt 块 ~0.85、midR encoder+matrix ~0.77、左曲线 ~0.7、midR 沙漏+W ~0.6、右列宫殿 ~0.59、右梯形+蓝条 ~0.55、midL 梯形+蓝条 ~0.54。

| 来源 | 对 meanAbs 贡献 | 原因 |
| --- | --- | --- |
| text | ~4.8 | 参考是 GDI 风格锐化渲染（1px 暗核 L 0–40），候选 Inkscape/Cairo 亚像素渲染 + blur 0.25–0.4（暗核 55–104）。本轮已把主要文字元素的字体（Calibri/Arial/Arial Narrow）、字号、blur、x/y 逐项网格校准到局部最优（如 `Layer-Wise Concept Tokens` 区域误差 45.8→27.0），剩余差异是**栅格化**：参考竖笔落在整像素列，候选竖笔被亚像素劈成两列；降 blur、加 stroke、加粗、改深色均实测变差。 |
| rect / line / polygon | ~4.5 | 虚线框、边框、网格线、token 方块、蓝条、沙漏等几何位置已逐项校准到 ≤0.5px，但参考 JPEG 边缘有振铃/光晕、暗核更黑；候选 blur 0.2–0.5 的描边仍偏浅（如右列竖线参考 x=896 值 0/133，候选 47/166）。 |
| math | ~1.6 | 参考为 Cambria Math 风格（更宽、更粗），候选 Times/Calibri；`ΔW`、`Δθ`、`\hat{y}`、`\mathcal{M}` 字形/宽度差 1–3px。本轮对 15 个公式做了 font/size/blur 网格，最优解多为保持原字体或 Calibri，单项收益 ≤0.004。 |
| backgroundTone + shade | ~2.7 | 参考墨迹周围 JPEG 振铃（候选纯白处参考均值 244，其中 26% 像素落在 230–245）；候选 blur 在浅灰底上留下浅灰晕。 |
| photo | ~0.2 | 9 张 1:1 无损 `asset`，残差来自 JPEG 解码差异。 |

最差 16×16 块：`(560,240)=103`、`(576,80)=96`、`(528,240)=95`、`(576,240)=95`、`(400,80)=93`、`(544,64)=91`。集中在 midR `ΔW` 标签/箭头、midR 顶部文字/token 方块、midL 竖排文字。

**Oracle 上限（沿用 r7 实测）**：把参考像素直接拷入候选的 text+math 区域 → meanAbs 10.61；拷入 other 区域 → 9.39；拷入 photo → 19.12。即 text+math 与 other 各需再降约 30% 才能到 14。

已尝试但未采用/无收益（本轮实测）：
- 全局 text blur 0.0/0.2/0.3/0.4/0.5：meanAbs 16.27/16.38/16.33/16.07/15.89（r9 基线 15.89 时），blur 0.5–0.6 为全局最优；逐元素降 blur 只在部分元素有效（已采用）。
- `Task Learner` 改 Calibri/Segoe UI 各字号（区域误差 41.19 → ≥42.4，差）；`Task Learner` 虚线框描边加深/加粗（15.000 → ≥15.005，差）；midR 虚线框、右面板 layer 框描边加深（均差）。
- 右面板 prompt 块整体改字号 10.4–11.2、去 stroke、dy+1（区域误差 33.92 → ≥38.1，差）。
- 15 个公式改 Cambria Math/Calibri 各字号（单项收益 ≤0.004，仅 `Δθ`/`\mathcal{L}_{CCL}`/`\mathcal{M}` 等有 0.001–0.004 收益，未全部采用）。
- 交叉相关预测的 45 处文字位移（仅 8 处有 ≤0.004 收益，其余变差，未采用）。
- 左面板顶部 token 方块描边加深（#333 → #222 变差，改为 #444 略好）；蓝条描边加深（#1a2a40 单项 -0.002，收益过小未采用）；沙漏填充改色（未测，收益预计 <0.01）。
- 右列竖线/横箭头降 blur/改 sw（未及实测，时间盒到点）。

## 4. 引擎 gap 清单（缺什么 → 证据 → 建议）

1. **文字无「只加粗不加宽」的中间字重，且无 GDI 式 hinting**：参考是整像素对齐的 1px 暗核（列暗度峰值 17），候选 Cairo 亚像素渲染把竖笔劈成两列（8+9），blur 又把暗核抬到 55–104；`weight=bold` 会加宽字形，`stroke=` 同样外扩，`halo=` 同理。建议支持 `weight=500/600` 或 `embolden=`（只加粗笔画、不扩外框），以及可选 `hint=1`（整像素字形定位）。
2. **`text blur=` 是整字形高斯，无法模拟 JPEG 的「锐利暗核 + 振铃光晕」**：降 blur 加暗核但边缘变锐（与参考光晕不符），升 blur 暗核消失。建议提供 `sharpen=` 或 `ring=` 后处理。
3. **`math` 默认 Times，参考为 Cambria Math**：`\mathcal{M}`、`\hat{y}`、`ΔW`、`Δθ` 字形/宽度不同；`math font="Cambria Math"` 实测无收益，但 `\hat{}` 帽子位置与 `\mathcal` 字形仍偏；参考 `ΔW` 标签比候选宽 10–15%。
4. **`rect` 描边只能四边同宽**：宫殿图边框参考左/右/上/下覆盖不同（JPEG 振铃导致），单个 `rect` 无法逐边微调；建议支持 `sw_left/right/top/bottom` 或 `stroke_inset`。
5. **`path` 虚线相位无自动拟合**：中面板/左面板虚线框的 dash 相位与参考差 1–2px，`dashoffset` 只能手调；建议提供 `dash_fit=1` 或按参考自动拟合相位。
6. **`line` 箭头 marker 的尖端偏移**：`arrow=end` 的 marker 以 `refX=8.5` 定位，曲线终点与参考箭头尖存在 2–4px 系统偏移，需要手动把路径终点外延（本轮曲线 2/3/4 终点分别外延 4/2/4px）；建议提供 `arrow_tip=1` 让尖端落在路径终点。
7. **`asset` 照片与参考 JPEG 的软边/色差**：照片区平均差 1.3–6.1，1:1 无损 PNG 已是最优。
8. **`heatmap` Noise Map 已足够好**（区域平均差 4.7），无需 gap。

## 5. 结论

本轮从「逐元素校准」入手做了 10 组局部精修：把左面板 `Layer-Wise Concept Tokens` 从 Arial 10 修正为 Calibri 11（区域误差 45.8→27.0）；对 45 个文字/公式元素做 dx/dy 位移网格搜索（41 处正收益，-0.408）；对 26 个文字元素做 font/size/blur 网格搜索（23 处正收益，-0.370）；修正左面板外层虚线框描边（-0.157）与第 4/5 条蓝条水平位置（-0.177）；把 midR 4 个 token 方块重画为 5×5 棋盘格；微调梯形/沙漏/顶部方块描边与 4 条损失曲线箭头终点。指标：verify meanAbs **15.89 → 14.57（-1.32）**、ssim **0.7080 → 0.7369**、inkIoU **0.763 → 0.785**；Chrome meanAbs **16.86 → 15.24**；benchmark SSIM **0.7090 → 0.7379**、ssim_soft **0.8280 → 0.8507**、IoU **0.8556 → 0.8693（通过 ≥0.85）**、MAE **0.0637 → 0.0585**；`structure_gate=true`、`mosaic_cells=72`、`flat_assets=0`、complexity 通过。

但 verify meanAbs 仍未达到 ≤14 的硬门（差 0.57），benchmark 的 SSIM/MAE 也未过 pixel_gate。剩余差距主要来自**参考 JPEG 锐化后的文字暗核与候选亚像素模糊矢量之间的系统性栅格化差异**（inkTone 52.1%，绝对贡献 7.59）以及**形状/线条描边偏浅与 JPEG 振铃**（shade 15.0%）。逐元素网格搜索已把文字/公式的字体、字号、blur、位置压到局部最优，进一步下降需要引擎侧的字重/hinting 或锐化后处理支持（见 gap 清单）。未下调任何阈值或修改共享脚本；差距与 gap 清单已如实记录。
