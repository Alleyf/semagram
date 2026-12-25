# A02 手绘语义复刻报告（architecture，1005×405）

候选文件：`benchmark/candidates/A02_hand.sema`
参考图：`benchmark/originals/A02.jpg`（1005×405）
复刻方式：混合（手写原生 `.sema` 图元 + 9 张照片嵌入位图 `asset`）。文字/框/箭头/矩阵/公式/热力图均为原生图元；9 张自然照片（左面板 3 张任务图、中面板 2 张输出图、右面板 4 张宫殿图）用 `crop_asset.mjs` 从参考图 1:1 裁成无损 PNG，以相对 `src=` 写入 `asset`。无自动描摹、无 PPTX/PDF/SVG 导入。
未导出 `docs/validation/hand_drawn/A02.svg`（未过门，按流程不加入交付 SVG）。

## 1. 最终指标（未过门，如实记录）

### 1.1 `verify --fast --strict`

命令：

```bash
node skills/semagram-figure/scripts/verify.mjs benchmark/candidates/A02_hand.sema \
  --ref benchmark/originals/A02.jpg --outdir .tmp_verify --fast --strict
```

| 指标 | 本轮结果 | 上轮结果 | 门槛 | 判定 |
| --- | --- | --- | --- | --- |
| 结论 | **VERIFY FAIL** | VERIFY FAIL | — | 未过门 |
| meanAbs | **24.02** | 35.26 | ≤ 14 | 未过（差 10.02） |
| inkIoU | **0.687** | 0.551 | ≥ 0.45 | 通过 |
| inkIoU_soft | **0.688** | — | — | — |
| diffInk | 52517 | 78213 | — | — |
| 残差分解（share） | missing 25.6% / extra 21.3% / inkTone 37.4% / bgTone 8.6% / shade 7.2% | missing 25.8% / extra 17.4% / inkTone 43.9% / bgTone 6.2% / shade 6.7% | — | — |
| 残差分解（abs） | missing 6.15 / extra 5.11 / inkTone 8.97 / bgTone 2.05 / shade 1.73 | — | — | — |
| geometry（advisory） | overlap=0, crossings=0, labels=0/0 | overlap=0, crossings=0, labels=0/0 | — | 非阻塞 |

### 1.2 Benchmark 门（`python scripts/benchmark_handdrawn.py`）

| 指标 | 本轮结果 | 上轮结果 | 门槛 | 判定 |
| --- | --- | --- | --- | --- |
| SSIM | **0.5884** | 0.3986 | ≥ 0.90 | 未过 |
| ssim_soft（诊断） | **0.7076** | — | — | — |
| foreground IoU | **0.8045** | 0.7523 | ≥ 0.85 | 未过（差 0.045） |
| MAE | **0.0927** | 0.1353 | ≤ 0.05 | 未过 |
| structure_gate | **true** | true | text≥3 / geom≥10 / mosaic_cells≤400 | 通过 |
| mosaic_cells | **8** | 8 | ≤ 400 | 通过 |
| mosaic_suspect | **false** | false | — | 通过 |
| flat_assets | **0** | — | 0 | 通过 |
| provenance | hand-drawn | hand-drawn | — | 通过 |
| pixel_gate / status | **false / `pixel_gate_failed`** | false / `pixel_gate_failed` | — | 未过门 |

SVG 结构计数：`text` 249、`path` 32、`rect` 387、`polygon` 53、`line` 168、`image` 9、`g` 89（无 `ellipse`/`polyline`）。

> 未修改任何阈值、门禁或脚本；`hand_drawn_pass` 仍为 5。

## 2. 本轮改了什么

1. **9 张照片改为嵌入位图 `asset`**（`benchmark/candidates/assets/A02_*.png`，`crop_asset.mjs` 1:1 无损 PNG，`format=rgb24`+`exact=1`）：
   - 左面板任务图：`A02_photo_dog.png`（11,39,89,73）、`A02_photo_style.png`（11,169,90,73）、`A02_photo_cat.png`（12,300,88,74）；
   - 中面板输出图：`A02_photo_out1.png`（394,282,114,113）、`A02_photo_out2.png`（510,282,115,113）；
   - 右面板宫殿图：`A02_photo_palace1..4.png`（916,14/111/208/306,78,78）。
   - 删除原 8×8 平均色块（576 个 `rect`）与狗/猫/雪景/王座简形；照片边框、右图红/橙/绿 bounding box 仍用 `rect` 图元重画并按参考实测校准（如右图 1 红框 919,61,20,29；右图 2 橙框 937,128,34,59；右图 3 绿框 972,256,20,28）。
   - 照片区平均差从 46 降到 4–12（左图 ~4、中图 ~6、右图 ~12），是 meanAbs 下降的最大来源。
2. **Noise Map 改为 `heatmap` 图元**（16×16，`gap=0 rx=0 pad=0`，`colors="#6a6a6a,#8e8e8e"`，`vmin=112 vmax=136`，`blur=0.4`，按参考逐格采样灰度均值），不裁成位图（避免 `flat_assets`）。
3. **右面板 Transformer Layer 重画**：按参考实测重定 Q 网格（660,273,52,50，8×8）、Q 彩色描边块（红 2×3、橙 4×6、绿 2×3）、K/V 竖条（5 段带横线，x=753/790，y=225/281/338）、3 个注意力网格（8×9、8×9、8×6）与彩色块（红 2×3、橙 4×6、绿 2×3）、箭头与标签位置；网格线/填充色改为实测 `#523e68`/`#e5cdf7`。
4. **左面板 LoRA 行（`lora_row` 宏）校准**：token 方块上移 1px；蝴蝶结梯形顶点改为 (131,33)-(190,42)-(247,33)-(247,96)-(190,82)-(131,96)；5 根竖条改为 w=6、x=143/164/185/208/228 且按参考取不同高度；`LoRA` 标签移到 (199,101) 并放大；`Δθ` 移到 (235,124)；块箭头加宽到 w=25；Task Learner 框改为 (278,31,65,84)；3 个纹理方块/数学标签位置校准；删除参考中不存在的中间沙漏（参考只有左右 2 对 + `...`）。
5. **中面板校准**：5 个 token 方块下移 10px 与横条对齐（y=135/156/177/198/219），箭头改为水平；5 根横条按参考改为不同宽度（x=424/425/431/429/424，w=51/47/37/43/52，h=9）；雪花移到 (424,115)；竖排标签放大到 size=11 并移到 y=243；顶部短箭头移到 x=404。
6. **右面板顶部校准**：绿色形状由普通梯形改为蝴蝶结（763,118-825,130-881,118-881,181-825,169-763,181）；5 根竖条与 token 方块按参考重定（x=776/797/818/841/860，token x=774/795/816/837/858，y=100，12×12）；箭头改为竖直；Bounding Boxes 外框/内框按参考重定（外框 655,96,82,85；红 657,151,21,29；橙 679,121,36,59；绿 715,152,20,29）；块箭头移到 (739,142,21,14)；虚线改为 (758,181)-(662,205) 与 (805,172)-(886,205)。
7. **矩阵区校准**：4×4 矩阵改为 38×38（x=551,y=139,cell 9.5）并按参考逐格重新取色；6 个 Embeddings 圆改为 cy=122、r=6、x=536..616；3 个橙色圆改为 cy=142/158/174、r=6；4 个蓝色沙漏按参考移到 x=512/550/581/609、y=194..217；`ΔW` 标签移到 y=230；`\mathcal{M}`/`Weight`/`Semantic Relations`/`Text Encoder`/`Γ(·)` 梯形按参考校准。
8. **左面板行标签字号修正**：`Task g+1: V* dog`、`Task g: V* Style`、`Task g-1: V* Cat` 由 size=14/13 改为 size=10（参考实测宽 38/28/33px 与 Arial Narrow Bold 10 一致），并按参考重定 x/y。

## 3. 残余热点与原因

整体 meanAbs 24.02，残差分解：missing 6.15 + extra 5.11 + inkTone 8.97 + bgTone 2.05 + shade 1.73。

| 来源 | 对 meanAbs 贡献 | 原因 |
| --- | --- | --- |
| inkTone（双方都是墨但色调不同） | **8.97** | 参考为 JPEG 压缩 + 抗锯齿，文字/线条边缘有光晕；候选为清晰矢量。参考暗像素（<60）平均 38.9，候选同位置 56.7（候选偏浅约 18），说明参考笔画更粗/更黑；文字字形（Calibri 风格 vs Arial Narrow）仍不同 |
| missingInk（参考墨、候选浅） | **6.15** | 文字字形/字距差异（参考为压缩人文无衬线，候选只能用 Arial Narrow）；部分小标签（如 `Noise Map`、`Semantic Relations`）参考更宽；少量细线/箭头位置差 1–2px |
| extraInk（候选墨、参考浅） | **5.11** | 同上：候选字形轮廓与参考不重合；部分填充块/边框比参考略粗或偏移 1–2px |
| backgroundTone | 2.05 | 参考文字/线条周围的 JPEG 振铃与光晕；候选背景为纯白 |
| shade | 1.73 | 浅色填充/阴影过渡带 |

最差 30×30 块（SSIM/误差）：`(570,180)=89.6`、`(750,30)=73.9`、`(720,30)=73.2`、`(570,30)=68.2`、`(690,30)=67.3`、`(540,180)=65.9`、`(570,210)=64.8`、`(540,30)=63.5`、`(600,180)=58.3`、`(570,90)=57.3`。
- `(570,180)`/`(540,180)`/`(600,180)`：矩阵下方 `\mathcal{M}`/`Weight`/`ΔW` 标签与沙漏，数学字体（Times）与参考（Cambria Math）字形不同，且 `\mathcal{M}` 位置/大小有 1–2px 差；
- `(750,30)`/`(720,30)`/`(690,30)`：右面板 `Region Text Prompt` 三行彩色提示文字，参考为 Calibri 风格且字号/字距与候选不同；
- `(570,30)`/`(540,30)`：右虚线框顶部 `All Learned Concept Tokens of The l-th Layer` 与 4 个纹理方块，文字宽度/位置差；
- `(570,90)`：`Text Encoder`/`Γ(·)` 梯形与 `Embeddings`，位置差 1–2px。

已尝试但未采用：
- 全局改 `font="Calibri"`（同字号）：meanAbs 41.06（Calibri 更宽，文字溢出重叠），放弃；
- 全局去掉 `weight=bold`：meanAbs 40.74（Chrome 下 Arial Narrow 常规字重回退为更宽字形），放弃。

## 4. 引擎 gap 清单（缺什么 → 证据 → 建议）

1. **文字无水平压缩/拉伸与字重细调**：参考文字是横向压缩的人文无衬线（Calibri 风格），候选只能用 `Arial Narrow` Bold；`scale_x=` 可用但需要逐条重算字号/字距，且 `weight=bold` 去掉后 Chrome 对 `Arial Narrow` 常规字重的回退反而更宽（meanAbs 25.5→40.7）。建议：`text` 支持 `font_stretch=condensed` 或内置 Calibri/Carlito 度量匹配；或提供 `weight=600` 等中间字重。
2. **`math` 字体固定 Times New Roman**：参考公式为 Cambria Math，`\mathcal{M}`、`\hat{y}`、`ΔW`、`ε_{θ'_0}` 字形与宽度均不同；`\hat{}` 帽子位置仍偏左上。建议：`math` 支持 `font="Cambria Math"` 或 `scale=`；修正帽子居中。
3. **`\Gamma` 等大写希腊字母未进 `normalizeMathSymbols`**：本轮仍用 Unicode `Γ` 规避；`\Lambda/\Theta/\Pi/\Psi/\Xi/\Upsilon` 等同样缺失。建议补齐映射。
4. **`heatmap` 无逐格自定义颜色**：Noise Map 为灰度噪声，`heatmap` 只能给色带 + 数值，无法逐格指定 RGB；本轮用 16×16 采样 + 灰度色带近似（区域平均差 15）。建议：`heatmap` 支持 `cell_colors="c00,c01,..."` 或 `palette=gray`。
5. **`rect` 默认 `rx=8 stroke=#111827 sw=1.3`**：本图大量 `rect` 需显式写 `rx=0 stroke=none`。建议默认改为 `rx=0 stroke=none`。
6. **无裁剪/遮罩**：照片上的彩色 bounding box 与简形无法裁剪到照片区域，只能手工保证不越界。建议支持 `clip=rect` 或 group 级裁剪。
7. **`asset` 不支持 `opacity`/`blur`**：照片与参考的 JPEG 软边无法柔化；本轮照片区平均差 4–12 已足够小，但若参考分辨率更低则会有差距。建议 `asset` 支持 `blur=`/`opacity=`。
8. **`line`/`path` 箭头形状**：参考箭头为实心三角，候选箭头偏小；建议 `arrow_style=triangle|stealth` 或独立 `arrow_head` 尺寸。

## 5. 结论

本轮把 9 张照片从 8×8 色块改为 1:1 无损 `asset`，把 Noise Map 改为 `heatmap` 图元，并按参考实测重画了 Transformer Layer、LoRA 行、中面板梯形/横条/token、右面板顶部蝴蝶结与矩阵区。指标显著改善：verify meanAbs **35.26 → 24.02**、inkIoU **0.551 → 0.687**；benchmark SSIM **0.3986 → 0.5884**、ssim_soft **0.7076**、IoU **0.7523 → 0.8045**、MAE **0.1353 → 0.0927**；`structure_gate=true`、`mosaic_cells=8`、`flat_assets=0`。

但 verify meanAbs 仍未达到 ≤14 的硬门（差 10.02），benchmark 的 SSIM/IoU/MAE 也未过 pixel_gate。剩余差距主要来自**文字字形与字重差异**（参考为 Calibri 风格压缩无衬线，候选只能用 Arial Narrow Bold；贡献 inkTone 8.97 + missing/extra 中约 6–8）、**数学字体差异**（Times vs Cambria Math）以及 **JPEG 光晕/抗锯齿**（bgTone 2.05 + shade 1.73）。未下调任何阈值或修改共享脚本；差距与 gap 清单已如实记录。
