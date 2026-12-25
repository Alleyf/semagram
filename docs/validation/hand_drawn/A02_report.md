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

| 指标 | 本轮结果（r8） | 上轮结果（r7） | 门槛 | 判定 |
| --- | --- | --- | --- | --- |
| 结论 | **VERIFY FAIL** | VERIFY FAIL | — | 未过门 |
| meanAbs（inkscape） | **18.81** | 19.37 | ≤ 14 | 未过（差 4.81） |
| meanAbs（默认 Chrome） | **19.94** | 20.78 | ≤ 14 | 未过（差 5.94） |
| ssim（inkscape） | **0.6621** | 0.6371 | — | — |
| ssim（Chrome） | **0.6525** | — | — | — |
| inkIoU（inkscape） | **0.733** | 0.723 | ≥ 0.45 | 通过 |
| inkIoU_soft | **0.736** | 0.725 | — | — |
| diffInk | 44969 | 46654 | — | — |
| 残差分解（share） | missing 18.6% / extra 19.3% / inkTone 42.8% / bgTone 8.4% / shade 10.8% | missing 21.1% / extra 18.6% / inkTone 41.8% / bgTone 8.1% / shade 10.5% | — | — |
| 残差分解（abs） | missing 3.50 / extra 3.64 / inkTone 8.06 / bgTone 1.59 / shade 2.03 | missing 4.09 / extra 3.61 / inkTone 8.04 / bgTone 1.51 / shade 2.48 | — | — |
| geometry（advisory） | overlap=0, crossings=0, labels=0/0, contrast=2.35 | 同左 | — | 非阻塞 |
| complexity | primitives=722（text=240 line=206 rect=166 polygon=53 path=47 image=10）svg=358KB | 同左 | ≤1500 / ≤800 / ≤1.5MB | 通过 |

### 1.2 Benchmark 门（`python scripts/benchmark_handdrawn.py`）

| 指标 | 本轮结果（r8） | 上轮结果（r7） | 门槛 | 判定 |
| --- | --- | --- | --- | --- |
| SSIM | **0.6630** | 0.6379 | ≥ 0.90 | 未过 |
| ssim_soft（诊断） | **0.7773** | 0.7576 | — | — |
| foreground IoU | **0.8319** | 0.8236 | ≥ 0.85 | 未过（差 0.018） |
| MAE | **0.0752** | 0.0774 | ≤ 0.05 | 未过 |
| structure_gate | **true** | true | text≥3 / geom≥10 / mosaic_cells≤400 | 通过 |
| mosaic_cells | **42** | 42 | ≤ 400 | 通过 |
| mosaic_suspect | **false** | false | — | 通过 |
| flat_assets | **0** | 0 | 0 | 通过 |
| provenance | hand-drawn | hand-drawn | — | 通过 |
| pixel_gate / status | **false / `pixel_gate_failed`** | false / `pixel_gate_failed` | — | 未过门 |

SVG 结构计数：`text` 240、`path` 47、`rect` 166、`polygon` 53、`line` 206、`image` 10、`g` 348（无 `ellipse`/`polyline`）。

> 未修改任何阈值、门禁或脚本；`hand_drawn_pass` 仍为 5。

## 2. 本轮改了什么（r8）

本轮按「逐元素校准」而非全局调参，先测量参考图每条边/每行字的实际像素位置与暗度，再对单个图元做局部修正。每项均单独实测，只保留正收益改动：

1. **中面板虚线外框**（最大单项收益）：参考实测上边 y≈12.5、左边 x≈378、右边 x≈645.2、下边 y≈403.5（原候选 y=10/x=377，整体偏上 3px、偏左 1.5px），描边近黑且更粗，虚线节距约 5.8px（4.2 实 / 1.6 空）。改为 `x=378 y=12.5 w=267.2 h=391 stroke=#333333 sw=1.6 dash="4.2,1.6" blur=0.3`。单独实测 meanAbs 19.374→19.225（-0.15）、SSIM 0.6371→0.6470。
2. **左面板 3 行虚线框**：参考实测中心 x≈125.9/345.1、y≈10.2/135.1，描边比候选深（参考暗核 15–67 vs 候选 144）。改为 `x=126.4 y=${oy+0.6} w=219.2 h=124.6 stroke=#333333 sw=1.6 dash="4,3" blur=0.3`。单独实测 19.374→19.333（-0.04）、SSIM +0.006。
3. **多边形描边柔化**：所有 `poly` 的 `blur=0.4 → 0.5`（实测 19.225→19.170，-0.055；SSIM/IoU 均升）。
4. **右列 4 张宫殿图边框**：参考实测为 2px 近黑线（外 100 / 内 15），候选为均匀 80。改为 `stroke=#000000 sw=1.6 blur=0.2` 并右/下移 0.2px。单独实测 19.092→18.918（-0.174）、SSIM 0.6540→0.6569。
5. **右面板 Transformer 外框**：参考实测左 x≈654.2、右 x≈888.5、上 y≈205.5、下 y≈395.7（原候选 656/888/205/396）。改为 `x=654.3 y=205.5 w=234.2 h=190.2`。单独实测 18.902→18.845（-0.057）、SSIM 0.6574→0.6606。
6. **左面板梯形描边**：`stroke=#6a6470 → #3a3a44`（参考暗核 8–67 vs 候选 45–96）。实测 18.845→18.838（-0.007）。
7. **文字逐行校准**：
   - `Bounding Boxes`：参考 70×9 @ (660,85)，候选 61×7 @ (663,88)；改 `Arial Narrow 12, x=659, y=93, blur=0.4`（区域 38.85→28.93，整图 -0.037）。
   - `The l-th Transformer Layer`（midR）：参考 115×9 @ (514,267)，候选 107×8 @ (511,265)；改 `x=513 y=275 size=11.0`（整图 -0.021）。
   - `Layer-Wise Concept Tokens`（右）：参考起点 763，候选 761；`x=760→762`（-0.010）。
   - `Noise Estimation`：参考起点 915，候选 914；`x=917→918`（-0.007）。
   - `V* dog`（左行 1）：参考起点 68，候选 71；`x=70→67`（-0.005）。
8. **实测总收益**：verify meanAbs **19.37 → 18.81**（-0.56）、ssim **0.6371 → 0.6621**、inkIoU **0.723 → 0.733**、diffInk **46654 → 44969**；Chrome meanAbs **20.78 → 19.94**（-0.84）。benchmark SSIM **0.6379 → 0.6630**、ssim_soft **0.7576 → 0.7773**、IoU **0.8236 → 0.8319**、MAE **0.0774 → 0.0752**。分区 meanAbs：左 22.20→21.97、中 19.58→18.91、右 18.71→18.28、右列 10.05→8.25。

## 3. 残余热点与原因

整体 meanAbs 18.81，残差分解：missing 3.50 + extra 3.64 + inkTone 8.06 + bgTone 1.59 + shade 2.03。按图元类型归因（仅墨迹像素）：text 34% / rect 24.5% / math 13.2% / line 9.9% / polygon 9.4% / path 2.7% / circle 0.9%。

| 来源 | 对 meanAbs 贡献 | 原因 |
| --- | --- | --- |
| text | ~6.0 | 参考是 GDI 风格锐化渲染（1px 暗核 L 0–40），候选 Inkscape/Cairo 亚像素渲染 + blur 0.6（暗核 55–104）。逐行测量显示字宽/位置大多已对齐（如 `Task Learner` 各字母位置一致），差异在**栅格化**：参考竖笔落在整像素列（列暗度峰值 17），候选竖笔被亚像素劈成两列（8+9）。降 blur 会同时放大字形错位（实测 blur 0.3/0.4/0.5 均比 0.6 差），加 stroke 会加宽字形（实测均差）。 |
| rect / line / polygon | ~7.7 | 虚线框、边框、网格线、token 方块、蓝条等几何位置已逐项校准到 ≤0.5px，但参考 JPEG 边缘有振铃/光晕、暗核更黑；候选 blur 0.4–0.5 的描边仍偏浅（如蓝条左缘参考 62 vs 候选 80、右缘 131/142 vs 148/150）。 |
| math | ~2.3 | 参考为 Cambria Math 风格，候选 Times New Roman；`{ŷ^l_{g+1}}^L_{l=1}`、`{ΔW^l_{g+1}}^L_{l=1}`、`Δθ_{g+1}` 字形/上下标位置差 1–2px。 |
| backgroundTone + shade | 3.62 | 参考墨迹周围 JPEG 振铃（候选纯白 255 处参考均值 242，其中 17.6% 像素落在 240–245）；候选 blur 在纯白背景上留下浅灰晕。 |
| photo | 0.78 | 9 张 1:1 无损 `asset`，残差来自 JPEG 解码差异。 |

最差 16×16 块：`(944,192)=74.7`、`(896,240)=71.7`、`(944,96)=70.4`、`(800,16)=67.0`、`(560,176)=66.2`、`(608,48)=63.4`、`(704,32)=60.5`、`(896,144)=60.2`、`(752,32)=59.2`、`(576,176)=58.9`。集中在右面板说明文字（`Region Text Prompt`、`All Learned...`、`Bounding Boxes` 等）、midR token 方块/`\hat{y}`、midR `\mathcal{M}`/`Weight`/`ΔW^l`、midL 竖排标签与 token 方块。

**Oracle 上限（沿用 r7 实测）**：把参考像素直接拷入候选的 text+math 区域 → meanAbs 10.61；拷入 other 区域 → 9.39；拷入 photo → 19.12。即 text+math 与 other 各需再降约 30% 才能到 14。

已尝试但未采用/无收益（本轮实测）：
- 全局/单行 text 降 blur（0/0.2/0.3/0.4/0.5）：均比 blur 0.6 差（如 `Task Learner` 区域 32.7→35.9/39.4/41.5）；
- text `weight=bold`（Arial/Calibri/Arial Narrow，blur 0–0.5）：均差（`Layer-Wise Concept Tokens` 44.2→47.6–59.0；`Bounding Boxes` 38.9→52.7–70.2）；
- text 同色 `stroke` sw=0.2/0.3 配 blur 0.3–0.6：均差（`Task Learner` 32.7→33.7–42.9）；
- 按类型降 blur：rect 0.2/0.3（19.225→19.362/19.338）、line 0.2（→19.239）、path 0.2（→19.229）、circle 0.2（→19.231）、poly 0.2/0.3（→19.284/19.278）均差；仅 poly 0.5 正收益；
- 右面板虚线框（507,23）几何+加深：18.902→18.918（差）；中/右绿色梯形加深描边：18.845→18.865/18.866（差）；左梯形加粗 sw=1.1：18.916（差）；
- `of The l-th Layer` 11.9→12.6：19.092→19.116（差）；`Region Text Prompt` 11.7→11.2：18.838→18.901（差）；左 `Text Prompt` 12.2→12.8：18.844（差）；`V* Style`/`V* Cat` 放大到 12.4：18.822/18.823（略差）；左任务标签 `V* dog`/`V* Cat` 左移：18.845（差）；
- 右面板 6 行区域提示文字 11.4→10.5：仅 -0.003（`Sitting on The Throne` 单行区域 38.2→32.5，但整图收益极小，未保留）；
- 全局子像素平移 ±0.25/±0.5px：均差（0 偏移最优，说明整体已对齐）。

## 4. 引擎 gap 清单（缺什么 → 证据 → 建议）

1. **文字无「只加粗不加宽」的中间字重，且无 GDI 式 hinting**：参考是整像素对齐的 1px 暗核（列暗度峰值 17），候选 Cairo 亚像素渲染把竖笔劈成两列（8+9），blur 0.6 又把暗核抬到 55–104；`weight=bold` 会加宽字形（`Layer-Wise Concept Tokens` 宽 123→132，参考 136 但位置错位），`stroke=` 同样外扩。建议支持 `weight=500/600` 或 `embolden=`（只加粗笔画、不扩外框），以及可选 `hint=1`（整像素字形定位）。
2. **`text blur=` 是整字形高斯，无法模拟 JPEG 的「锐利暗核 + 振铃光晕」**：降 blur 加暗核但边缘变锐（与参考光晕不符），升 blur 暗核消失。建议提供 `sharpen=` 或 `halo=` 后处理。
3. **`inspect.mjs` 宽度估算把 `size` 当 pt 乘 1.25，而 SVG 按 px 渲染**：`Layer-Wise Concept Tokens` 9.97 估算 137.1px，实际渲染 108px（PIL 实测 Calibri 9.97=110px）。建议按 px 计算或与引擎共用 `font-metrics`。
4. **`math` 默认 Times，参考为 Cambria Math**：`\mathcal{M}`、`\hat{y}`、`ΔW` 字形/宽度不同；`math font="Cambria Math"` 实测无收益，但 `\hat{}` 帽子位置与 `\mathcal` 字形仍偏。
5. **`asset` 照片与参考 JPEG 的软边/色差**：照片区平均差 2.4–6.1，1:1 无损 PNG 已是最优。
6. **`heatmap` Noise Map 已足够好**（区域平均差 2.7），无需 gap。

## 5. 结论

本轮按逐元素实测做了 8 组局部精修：中面板虚线外框几何/描边/虚线节距、左面板 3 行虚线框、多边形描边柔化、右列宫殿图边框、右面板 Transformer 外框、左梯形描边，以及 5 行文字的尺寸/位置。指标继续改善：verify meanAbs **19.37 → 18.81**（-0.56）、ssim **0.6371 → 0.6621**、inkIoU **0.723 → 0.733**；Chrome meanAbs **20.78 → 19.94**；benchmark SSIM **0.6379 → 0.6630**、ssim_soft **0.7576 → 0.7773**、IoU **0.8236 → 0.8319**、MAE **0.0774 → 0.0752**；`structure_gate=true`、`mosaic_cells=42`、`flat_assets=0`、complexity 通过。

但 verify meanAbs 仍未达到 ≤14 的硬门（差 4.81），benchmark 的 SSIM/IoU/MAE 也未过 pixel_gate。Oracle 实验表明即使 text+math 或 other 任一区域完全用参考像素替换，整图也只能到 10.6/9.4；当前差距主要来自**参考 JPEG 锐化后的文字暗核与候选亚像素模糊矢量之间的系统性栅格化差异**（inkTone 8.06 + missing/extra 7.14）以及**形状/线条描边偏浅**。未下调任何阈值或修改共享脚本；差距与 gap 清单已如实记录。
