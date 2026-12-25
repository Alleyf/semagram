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

| 指标 | 本轮结果（r6） | 上轮结果（r5） | 门槛 | 判定 |
| --- | --- | --- | --- | --- |
| 结论 | **VERIFY FAIL** | VERIFY FAIL | — | 未过门 |
| meanAbs | **20.1** | 24.02 | ≤ 14 | 未过（差 6.1） |
| inkIoU | **0.718** | 0.687 | ≥ 0.45 | 通过 |
| inkIoU_soft | **0.725** | 0.688 | — | — |
| diffInk | 44993 | 52517 | — | — |
| 残差分解（share） | missing 29.9% / extra 16.6% / inkTone 35.9% / bgTone 8.2% / shade 9.4% | missing 25.6% / extra 21.3% / inkTone 37.4% / bgTone 8.6% / shade 7.2% | — | — |
| 残差分解（abs） | missing 6.01 / extra 3.34 / inkTone 7.22 / bgTone 1.65 / shade 1.89 | missing 6.15 / extra 5.11 / inkTone 8.97 / bgTone 2.05 / shade 1.73 | — | — |
| geometry（advisory） | overlap=0, crossings=0, labels=0/0, contrast=2.35 | overlap=0, crossings=0, labels=0/0 | — | 非阻塞 |

### 1.2 Benchmark 门（`python scripts/benchmark_handdrawn.py`）

| 指标 | 本轮结果（r6） | 上轮结果（r5） | 门槛 | 判定 |
| --- | --- | --- | --- | --- |
| SSIM | **0.6356** | 0.5884 | ≥ 0.90 | 未过 |
| ssim_soft（诊断） | **0.7485** | 0.7076 | — | — |
| foreground IoU | **0.8215** | 0.8045 | ≥ 0.85 | 未过（差 0.028） |
| MAE | **0.0768** | 0.0927 | ≤ 0.05 | 未过 |
| structure_gate | **true** | true | text≥3 / geom≥10 / mosaic_cells≤400 | 通过 |
| mosaic_cells | **30** | 8 | ≤ 400 | 通过 |
| mosaic_suspect | **false** | false | — | 通过 |
| flat_assets | **0** | 0 | 0 | 通过 |
| provenance | hand-drawn | hand-drawn | — | 通过 |
| pixel_gate / status | **false / `pixel_gate_failed`** | false / `pixel_gate_failed` | — | 未过门 |

SVG 结构计数：`text` 240、`path` 47、`rect` 1178、`polygon` 53、`line` 205、`image` 9、`g` 286（无 `ellipse`/`polyline`）。

> 未修改任何阈值、门禁或脚本；`hand_drawn_pass` 仍为 5。

## 2. 本轮改了什么（r6）

1. **文字全局改 Calibri regular（约 0.95 倍字号）**，替代上一轮的 Arial Narrow Bold；实测 Calibri regular 在 meanAbs 与 SSIM 上均优于 Arial Narrow Bold（参考图文字为 Calibri 风格）。保留 Arial Narrow 的行：底部行标签 `Task g+1: V* dog` / `Task g: V* Style` / `Task g-1: V* Cat`（Arial Narrow Bold 10，按参考重定 x/y，修掉 `V* dog` 与 `Task g+1:` 重叠）、`Region Text Prompt` 三行（Arial Narrow Bold 11.7）、midR 标题行（Arial Narrow regular 11/10）、midL 竖排标签（去 bold）、rtl 底部标题（Calibri bold 10）。
2. **逐元素 `blur=` 柔化**（非 canvas 全局模糊）：`text blur=0.6`、`math blur=0.4`、`shape blur=0.4`，逐项实测 meanAbs 与 SSIM 均有正收益，用于逼近参考 JPEG 的软边/抗锯齿。
3. **左面板**：Task Learner 框 `fill=#f2f2f2`；bars 几何/描边/箭头重定；左 trapezoid 左缘改 130、浅描边；token 颜色按参考重采样（r1/r2/r3/mid/right）；LoRA 上下沙漏加高加宽、TL 图标加密。
4. **中面板**：midL 梯形改平腰 8 点、bars 垂直位置修正、竖排标签去 bold；midR 梯形缩窄为 (553,81)-(589,81)-(584,103)-(559,103) 黑描边；midR 虚线框/数学/加号/箭头下移；midR token 图案加密；6 个 Embeddings 圆 + 3 个橙圆位置/颜色/半径修正。
5. **右面板**：Region prompt 灰底 `rect(654,36,146,38,#f2f2f2)`；bbox 内框 `fill=none`；3 个 attention grid 重画为 8×8（y=216.5/272.5/328.5，h=50/51/51，线 `#5a5078`，色块 `#8d0f1a`/`#e3803d`/`#069f5c`）；Q grid 线对齐像素中心并调色；KV 条颜色（红 `#990d15`、橙 `#e28041`、绿 `#0aa058`）；rtl attention 箭头下移 0.5–1px 并加深。
6. **Noise Map 改为 32×32 采样 `heatmap`**（x=418 y=25 w=64 h=64，`colors="#000000,#ffffff"`，`vmin=0 vmax=255`，`blur=0.3`，按参考逐格采样灰度均值），区域平均差从 15 降到 **2.61**；仍为图元，不裁成位图。
7. 照片区平均差：左图 2.43–3.37、中图 4.66–5.37、右图 3.71–6.17（均为 1:1 无损 `asset`，残差来自 JPEG 解码差异）。

## 3. 残余热点与原因

整体 meanAbs 20.1，残差分解：missing 6.01 + extra 3.34 + inkTone 7.22 + bgTone 1.65 + shade 1.89。

| 来源 | 对 meanAbs 贡献 | 原因 |
| --- | --- | --- |
| inkTone（双方都是墨但色调不同） | **7.22** | 参考为 JPEG 压缩 + 抗锯齿，文字/线条边缘有光晕；候选为清晰矢量（已用逐元素 blur 部分缓解）。文字字形（Calibri vs 参考 Calibri 渲染）与字重仍不同 |
| missingInk（参考墨、候选浅） | **6.01** | 文字字形/字距差异；部分小标签参考更宽/更粗；少量细线/箭头位置差 1–2px |
| extraInk（候选墨、参考浅） | **3.34** | 候选字形轮廓与参考不重合；部分填充块/边框比参考略粗或偏移 1–2px |
| backgroundTone | 1.65 | 参考文字/线条周围的 JPEG 振铃与光晕；候选背景为纯白 |
| shade | 1.89 | 浅色填充/阴影过渡带 |

最差 16×16 块（平均绝对差）：`(944,192)=74.8`、`(608,48)=74.7`、`(944,96)=70.5`、`(896,240)=69.3`、`(560,176)=61.3`、`(112,64)=61.1`、`(576,176)=60.9`、`(592,144)=58.2`、`(736,32)=57.0`、`(112,192)=57.0`、`(96,64)=56.9`、`(816,80)=56.7`、`(896,144)=56.4`、`(384,176)=56.2`、`(336,208)=56.1`、`(384,224)=56.1`、`(896,48)=55.8`、`(384,160)=55.6`、`(752,32)=55.6`、`(384,144)=55.4`。
- `(944,192)`/`(944,96)`/`(896,240)`/`(896,144)`/`(896,48)`：右面板说明文字（`Region Text Prompt` 三行、`All Learned Concept Tokens...`、`Bounding Boxes` 等），参考为 Calibri 风格且字号/字距与候选不同；
- `(608,48)`/`(560,176)`/`(576,176)`/`(592,144)`/`(736,32)`/`(752,32)`：midR 标题行、`ΔW^l`/`\mathcal{M}`/`Weight` 数学标签与 token 图案，数学字体（Times）与参考（Cambria Math）字形不同；
- `(112,64)`/`(112,192)`/`(96,64)`：左面板 `Task g+1: V* dog` 等行标签与 LoRA 行文字；
- `(384,176)`/`(336,208)`/`(384,224)`/`(384,160)`/`(384,144)`：midL 竖排标签与横条文字。

已尝试但未采用/无收益：
- 全局 `Calibri Bold`：meanAbs 变差，放弃；
- `text stroke` 加粗：无正收益，放弃；
- canvas 全局 `blur`：指令禁止靠全局模糊凑分，未采用；
- `math` 改 Cambria Math：无效果；
- `shape blur` 0.3/0.5、`text blur` 0.4/0.5：均不如 0.4/0.6；
- `Bounding Boxes` 改 Calibri 12.5、rtop V2/V3 回退：无正收益；
- `iterate.mjs --propose align --align-types text,math`：仅接受 Query dy=-1，其余无收益；
- 16×16 Noise Map（blur 0.4/0.7）：meanAbs 19.58/19.57 与 32×32 版本（19.58）持平，最终保留 32×32（SSIM 0.6356 最高）。

## 4. 引擎 gap 清单（缺什么 → 证据 → 建议）

1. **文字无水平压缩/拉伸与字重细调**：参考文字是横向压缩的人文无衬线（Calibri 风格），候选只能用 `Arial Narrow` 或 `Calibri`；`scale_x=` 可用但需要逐条重算字号/字距。建议：`text` 支持 `font_stretch=condensed` 或内置 Calibri/Carlito 度量匹配；或提供 `weight=600` 等中间字重。
2. **`math` 字体固定 Times New Roman**：参考公式为 Cambria Math，`\mathcal{M}`、`\hat{y}`、`ΔW`、`ε_{θ'_0}` 字形与宽度均不同；`\hat{}` 帽子位置仍偏左上。建议：`math` 支持 `font="Cambria Math"` 或 `scale=`；修正帽子居中。
3. **`\Gamma` 等大写希腊字母未进 `normalizeMathSymbols`**：本轮仍用 Unicode `Γ` 规避；`\Lambda/\Theta/\Pi/\Psi/\Xi/\Upsilon` 等同样缺失。建议补齐映射。
4. **`heatmap` 无逐格自定义颜色**：Noise Map 为灰度噪声，`heatmap` 只能给色带 + 数值，无法逐格指定 RGB；本轮用 32×32 采样 + 灰度色带近似（区域平均差 2.61）。建议：`heatmap` 支持 `cell_colors="c00,c01,..."` 或 `palette=gray`。
5. **`rect` 默认 `rx=8 stroke=#111827 sw=1.3`**：本图大量 `rect` 需显式写 `rx=0 stroke=none`。建议默认改为 `rx=0 stroke=none`。
6. **无裁剪/遮罩**：照片上的彩色 bounding box 与简形无法裁剪到照片区域，只能手工保证不越界。建议支持 `clip=rect` 或 group 级裁剪。
7. **`asset` 不支持 `opacity`/`blur`**：照片与参考的 JPEG 软边无法柔化；本轮照片区平均差 2.4–6.2 已足够小，但若参考分辨率更低则会有差距。建议 `asset` 支持 `blur=`/`opacity=`。
8. **`line`/`path` 箭头形状**：参考箭头为实心三角，候选箭头偏小；建议 `arrow_style=triangle|stealth` 或独立 `arrow_head` 尺寸。

## 5. 结论

本轮把文字全局改为 Calibri regular（约 0.95 倍字号）并对 text/math/shape 逐元素加 `blur=`（实测正收益），同时精修了左/中/右三面板的几何、颜色、箭头与 token 图案，并把 Noise Map 升级为 32×32 采样 `heatmap`。指标继续改善：verify meanAbs **24.02 → 20.1**、inkIoU **0.687 → 0.718**；benchmark SSIM **0.5884 → 0.6356**、ssim_soft **0.7076 → 0.7485**、IoU **0.8045 → 0.8215**、MAE **0.0927 → 0.0768**；`structure_gate=true`、`mosaic_cells=30`、`flat_assets=0`。

但 verify meanAbs 仍未达到 ≤14 的硬门（差 6.1），benchmark 的 SSIM/IoU/MAE 也未过 pixel_gate。剩余差距主要来自**文字字形与字重差异**（参考为 Calibri 风格压缩无衬线，候选只能用系统 Calibri/Arial Narrow；贡献 inkTone 7.22 + missing/extra 中约 6–8）、**数学字体差异**（Times vs Cambria Math）以及 **JPEG 光晕/抗锯齿**（bgTone 1.65 + shade 1.89）。未下调任何阈值或修改共享脚本；差距与 gap 清单已如实记录。
