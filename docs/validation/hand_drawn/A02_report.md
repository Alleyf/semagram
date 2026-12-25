# A02 手绘语义复刻报告（architecture，1005×405）

候选文件：`benchmark/candidates/A02_hand.sema`
参考图：`benchmark/originals/A02.jpg`（1005×405）
复刻方式：混合（手写原生 `.sema` 图元 + 9 张照片嵌入位图 `asset`）。文字/框/箭头/矩阵/公式/热力图均为原生图元；9 张自然照片（左面板 3 张任务图、中面板 2 张输出图、右面板 4 张宫殿图）用 `crop_asset.mjs` 从参考图 1:1 裁成无损 PNG，以相对 `src=` 写入 `asset`。无自动描摹、无 PPTX/PDF/SVG 导入。
未导出 `docs/validation/hand_drawn/A02.svg`（未过门，按流程不加入交付 SVG）。

## 1. 最终指标（未过门，如实记录）

### 1.1 `verify --fast --strict`

命令（`--renderer inkscape` 与 benchmark 门禁栅格器一致；默认 Chrome 栅格器基线为 20.78）：

```bash
node skills/semagram-figure/scripts/verify.mjs benchmark/candidates/A02_hand.sema \
  --ref benchmark/originals/A02.jpg --outdir .tmp_verify --fast --strict --renderer inkscape
```

| 指标 | 本轮结果（r7） | 上轮结果（r6） | 门槛 | 判定 |
| --- | --- | --- | --- | --- |
| 结论 | **VERIFY FAIL** | VERIFY FAIL | — | 未过门 |
| meanAbs | **19.37** | 19.64（inkscape）/ 20.78（Chrome） | ≤ 14 | 未过（差 5.37） |
| ssim | **0.6374** | 0.6289 | — | — |
| inkIoU | **0.723** | 0.717 | ≥ 0.45 | 通过 |
| inkIoU_soft | **0.725** | 0.720 | — | — |
| diffInk | 46654 | 47575 | — | — |
| 残差分解（share） | missing 21.1% / extra 18.6% / inkTone 41.8% / bgTone 8.1% / shade 10.5% | missing 22.7% / extra 17.9% / inkTone 40.9% / bgTone 8.2% / shade 10.3% | — | — |
| 残差分解（abs，PIL 复算） | missing 4.09 / extra 3.61 / inkTone 8.04 / bgTone 1.51 / shade 2.48 | missing 4.46 / extra 3.51 / inkTone 7.98 / bgTone 1.58 / shade 2.47 | — | — |
| geometry（advisory） | overlap=0, crossings=0, labels=0/0, contrast=2.35 | 同左 | — | 非阻塞 |

### 1.2 Benchmark 门（`python scripts/benchmark_handdrawn.py`）

| 指标 | 本轮结果（r7） | 上轮结果（r6） | 门槛 | 判定 |
| --- | --- | --- | --- | --- |
| SSIM | **0.6381** | 0.6297 | ≥ 0.90 | 未过 |
| ssim_soft（诊断） | **0.7578** | 0.7460 | — | — |
| foreground IoU | **0.8236** | 0.8179 | ≥ 0.85 | 未过（差 0.026） |
| MAE | **0.0774** | 0.0784 | ≤ 0.05 | 未过 |
| structure_gate | **true** | true | text≥3 / geom≥10 / mosaic_cells≤400 | 通过 |
| mosaic_cells | **42** | 30 | ≤ 400 | 通过 |
| mosaic_suspect | **false** | false | — | 通过 |
| flat_assets | **0** | 0 | 0 | 通过 |
| provenance | hand-drawn | hand-drawn | — | 通过 |
| pixel_gate / status | **false / `pixel_gate_failed`** | false / `pixel_gate_failed` | — | 未过门 |

SVG 结构计数：`text` 240、`path` 47、`rect` 1190、`polygon` 53、`line` 206、`image` 9、`g` 348（无 `ellipse`/`polyline`）。

> 未修改任何阈值、门禁或脚本；`hand_drawn_pass` 仍为 5。

## 2. 本轮改了什么（r7）

1. **左面板（宏 `lora_row` + 3 行实例）**：
   - `Layer-Wise Concept Tokens`：Calibri 9.97 → **Arial 10.0**（参考实测宽 135px，候选原 108px；Arial 10.0 约 130px）。
   - `Task Learner`：Calibri 9.5 → **Arial 10.0**（参考宽 56px，候选原 45px）。
   - `Text Prompt`：Calibri 10.92 → **Calibri 12.2**（参考宽 57px，候选原 51px）。
   - `...` 省略号：size 9.5 → **14**、y 上移 3px、x 167/209.5（参考点宽 15px、高 2px，候选原 5px×0px）。
   - 照片→梯形 `block_arrow`：x=115 w=15 → **x=103 w=23**（参考箭头 x=103..126）。
   - 公式：`x^k` size 10.5 → 11.5 且 x=103→101；`Δθ` size 12 → 12.8；`Z` size 12 → 13 且 x=300→298。
2. **中面板**：
   - `of The l-th Layer`：Arial Narrow 10 → **11.9**（参考宽 69px，候选原 58px）。
   - `Text` / `Encoder`：重定位到 x=532/y=91（size 12）与 x=531/y=103（size 10.5）；参考 `Text` 在 x=524..540、`Encoder` 在 x=515..547/y=96..102，候选原偏右 14px、偏下 3px。
   - `Noise Map`：Arial Narrow 11 → **Calibri 13.3**，x=429 y=105（参考宽 57px，候选原 42px）。
   - `Embeddings` 10→10.8（x=573）、`Semantic`/`Relations` 10→10.8（x=593）、`Weight` 9.51→10.6（x=578）、`The l-th Transformer Layer`（midR）9.97→10.2。
   - midR 4 个 token 方块：y=51→**49**、14×14→**13×13**，图案加密（紫/绿斜线、蓝/红 3×3 点阵），边框加深（参考方块 y=49..61）。
   - `ε_{θ'_0}(·)`（midL）size 14 → 15。
3. **右面板**：
   - `Query`/`Key`/`Value`：Arial Narrow 10 → **Calibri 10**（参考宽 25/15/22px 与 Calibri 10 一致），x 微调（Query 672、Key 747、Value 783）。
   - `Output`：Arial Narrow 11 → 11.8。
   - `Region Text Prompt (Users' Conditions):` blur 0.6 → 0.4。
   - **Calibri 且 size ≥ 11 的文字**（`Initial Text Prompt...`、`V1/V2/V3`、`Sitting/Near The Throne`、右面板 `Layer-Wise Concept Tokens`）：blur 0.6 → **0.4** + 同色 `stroke=` **sw=0.2**（faux-bold）。单行实测 `Initial Text Prompt` 区域差 33.3→25.5，整图 20.00→19.93、SSIM 0.6297→0.6313。
4. **实测收益**：verify meanAbs **19.64 → 19.37**（-0.27）、ssim **0.6289 → 0.6374**、inkIoU **0.717 → 0.723**、diffInk **47575 → 46654**；benchmark SSIM **0.6297 → 0.6381**、ssim_soft **0.7460 → 0.7578**、IoU **0.8179 → 0.8236**、MAE **0.0784 → 0.0774**。分区 meanAbs：左 22.69→22.24、中 20.68→20.47、右 18.47→18.28、右列 11.75→11.75。

## 3. 残余热点与原因

整体 meanAbs 19.37（PIL 复算 19.73），残差分解：missing 4.09 + extra 3.61 + inkTone 8.04 + bgTone 1.51 + shade 2.48。
分类贡献：**text+math 8.85 / other（形状/线/网格）10.11 / photo 0.78**；**89% 的残差落在参考墨迹 2px 邻域内**，属于墨迹边缘/色调差异而非背景。

| 来源 | 对 meanAbs 贡献 | 原因 |
| --- | --- | --- |
| text+math | **8.85** | 参考文字是 JPEG 锐化后的 Calibri 风格，暗核接近纯黑（min 0–40），候选 Calibri regular + blur 0.4–0.6 的暗核只有 55–104；字形/字距仍有 1px 级差异。加粗（stroke/bold）会同时加宽字形，在字形未完全重合时反而增加 extraInk |
| other（形状/线/网格） | **10.11** | 参考 JPEG 边缘有振铃/光晕，候选矢量 + blur 0.4 的描边偏浅（如 midL 梯形描边暗部 107 vs 参考 68、网格线 100 vs 65）；midL token 方块/箭头、midR token 方块、Q/attention 网格、梯形与横条位置/粗细差 0.5–1px |
| photo | 0.78 | 9 张 1:1 无损 `asset`，残差来自 JPEG 解码差异（左 2.4–3.4、中 4.7–5.4、右 3.8–6.1） |
| backgroundTone + shade | 3.99 | 参考文字/线条周围 JPEG 振铃与光晕；候选 blur 在纯白背景上留下浅灰晕（ref>250 处候选 248.5） |

最差 16×16 块（平均绝对差）：`(944,192)=74.8`、`(896,240)=71.7`、`(944,96)=70.5`、`(800,16)=67.0`、`(560,176)=66.2`、`(608,48)=63.3`、`(704,32)=60.5`、`(896,144)=60.2`、`(576,176)=59.3`、`(752,32)=59.2`。
- `(944,192)`/`(896,240)`/`(944,96)`/`(896,144)`：右面板说明文字（`Region Text Prompt`、`All Learned...`、`Bounding Boxes` 等），参考更黑更锐；
- `(608,48)`/`(512,48)`/`(576,48)`：midR 4 个 token 方块图案与 `\hat{y}` 数学标签；
- `(560,176)`/`(576,176)`/`(592,144)`/`(528,144)`：midR `\mathcal{M}`/`Weight`/`ΔW^l` 与语义关系矩阵；
- `(384,128..224)`/`(336,208)`/`(352,272)`：midL 竖排标签、token 方块/箭头、梯形与横条；
- `(800,16)`/`(704,32)`/`(752,32)`/`(816,80)`：右面板 `Initial Text Prompt`、`Layer-Wise Concept Tokens` 与绿色梯形。

**Oracle 上限**：把参考像素直接拷入候选的 text+math 区域 → meanAbs 10.61；拷入 other 区域 → 9.39；拷入 photo → 19.12。即 text+math 与 other 各需再降约 30% 才能到 14，当前字形/边缘差异下难以达到。

已尝试但未采用/无收益（本轮实测）：
- 全局 text `stroke` sw=0.15–0.4、全局 Calibri `weight=bold`：meanAbs 20.3–20.9（变差），虽 SSIM 可到 0.631；
- 全局 text blur 0.3/0.4：meanAbs 20.2–20.5（变差）；仅大字号 Calibri 降到 0.4 有正收益；
- 全局 shape `sw` ×1.2/×1.4、描边色 ×0.85/×0.7：meanAbs 20.1–21.2（变差；sw×1.2 可把 SSIM 提到 0.632）；
- shape blur 0.5：meanAbs 19.97 但 SSIM 0.6263（变差）；0.6/0.8 更差；
- Q/attention 网格改深色 `#41365a` + 填充 `#d9c9e6`：meanAbs 19.94→19.85（回退后更好），放弃；
- midL token 方块改 13×13/深描边、箭头 sw 1.5/arrow_size 5：中面板 20.68→20.79，回退；
- 左面板宏 token 方块改 13×13：19.75→19.73（回退更好），回退；
- 左面板 `Layer-Wise Concept Tokens` 改 Calibri 12.4：19.78 vs Arial 10.0 的 19.73，保留 Arial；
- `Text Prompt` 改 Arial 10.5：与 Calibri 12.2 持平（19.81），保留 Calibri；
- Arial Narrow 全局 blur 0.3/0.4/0.5：19.83–20.03（基本持平）；
- 右面板 `V1/V2/V3` 加深颜色：20.00（无收益）；
- `The l-th Transformer Layer`（右）/`Layer-Wise Regional Cross-Attention`/`Noise Estimation`/`Bounding Boxes` blur 0.4：均持平；
- `iterate.mjs --propose align`：32 条提案仅接受 1 条（-0.01）。

## 4. 引擎 gap 清单（缺什么 → 证据 → 建议）

1. **`inspect.mjs` 宽度估算把 `size` 当 pt 乘 1.25，而 SVG 按 px 渲染**：`Layer-Wise Concept Tokens` 9.97 估算 137.1px，实际渲染 108px（PIL 实测 Calibri 9.97=110px）。导致 inspect/iterate 的宽度/对齐判断偏差 25%。建议按 px 计算或与引擎共用 `font-metrics`。
2. **文字无「只加粗不加宽」的中间字重**：参考是 JPEG 锐化后的 Calibri（暗核 0–40），候选 regular 暗核 55–104；`stroke=` 会同时外扩字形，在字形未完全重合时增加 extraInk（全局 stroke 均变差）。建议支持 `weight=500/600` 或 `embolden=`（只加粗笔画、不扩外框）。
3. **`text blur=` 是整字形高斯，无法模拟 JPEG 的「锐利暗核 + 振铃光晕」**：降 blur 会加暗核但边缘变锐（与参考光晕不符），升 blur 则暗核消失。建议提供 `sharpen=` 或 `halo=` 之类的后处理，或允许 `blur` 与 `stroke` 独立控制边缘。
4. **`math` 默认 Times，参考为 Cambria Math**：`\mathcal{M}`、`\hat{y}`、`ΔW` 字形/宽度不同；本轮 `math font="Cambria Math"` 在 r6 实测无收益，但 `\hat{}` 帽子位置与 `\mathcal` 字形仍偏。
5. **`asset` 照片与参考 JPEG 的软边/色差**：照片区平均差 2.4–6.1（中面板输出图 4.7–5.4 最高），1:1 无损 PNG 已是最优；若参考本身是低质量 JPEG，无法进一步逼近。
6. **`heatmap` Noise Map 已足够好**（区域平均差 2.7），无需 gap。

## 5. 结论

本轮按实测把左/中/右三面板的文字字号/字体/位置、公式字号、midR token 方块图案与位置、左面板箭头与省略号做了局部精修，并对大字号 Calibri 文字采用「blur 0.4 + 同色 stroke sw=0.2」组合（单行实测正收益）。指标继续改善：verify meanAbs **19.64 → 19.37**（-0.27）、ssim **0.6289 → 0.6374**、inkIoU **0.717 → 0.723**；benchmark SSIM **0.6297 → 0.6381**、ssim_soft **0.7460 → 0.7578**、IoU **0.8179 → 0.8236**、MAE **0.0784 → 0.0774**；`structure_gate=true`、`mosaic_cells=42`、`flat_assets=0`。

但 verify meanAbs 仍未达到 ≤14 的硬门（差 5.37），benchmark 的 SSIM/IoU/MAE 也未过 pixel_gate。Oracle 实验表明即使 text+math 或 other 任一区域完全用参考像素替换，整图也只能到 10.6/9.4，当前差距主要来自**参考 JPEG 锐化后的文字暗核与候选模糊矢量之间的系统性色调/边缘差异**（inkTone 8.04 + missing/extra 7.70）以及**形状/线条描边偏浅**（other 10.11）。未下调任何阈值或修改共享脚本；差距与 gap 清单已如实记录。
