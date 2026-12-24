# A02 手绘语义复刻报告（architecture，1005×405）

候选文件：`benchmark/candidates/A02_hand.sema`
参考图：`benchmark/originals/A02.jpg`（1005×405）
复刻方式：全部手写原生 `.sema` 图元（`rect` / `poly` / `line` / `path` / `circle` / `ellipse` / `text` / `math` / `block_arrow` / `use` 宏），无位图、无 `image`/`asset`/`src=`、无自动描摹或 PPTX/PDF/SVG 导入。
未导出 `docs/validation/hand_drawn/A02.svg`（未过门，按流程不加入交付 SVG）。

## 1. 最终指标（未过门，如实记录）

### 1.1 `verify --fast --strict`

命令：

```bash
node skills/semagram-figure/scripts/verify.mjs benchmark/candidates/A02_hand.sema \
  --ref benchmark/originals/A02.jpg --outdir .tmp_verify --fast --strict
```

| 指标 | 结果 | 门槛 | 判定 |
| --- | --- | --- | --- |
| 结论 | **VERIFY FAIL** | — | 未过门 |
| meanAbs | **35.26** | ≤ 14 | 未过（差 21.26） |
| inkIoU | **0.551** | ≥ 0.45 | 通过 |
| diffInk | 78213 | — | — |
| 残差分解 | missing 25.8% / extra 17.4% / inkTone 43.9% / bgTone 6.2% / shade 6.7% | — | — |
| geometry（advisory） | overlap=0, crossings=0, labels=0/0, contrast=1.73 | — | 非阻塞 |

### 1.2 Benchmark 门（`python scripts/benchmark_handdrawn.py`）

| 指标 | 结果 | 门槛 | 判定 |
| --- | --- | --- | --- |
| SSIM | **0.3986** | ≥ 0.90 | 未过 |
| foreground IoU | **0.7523** | ≥ 0.85 | 未过 |
| MAE | **0.1353** | ≤ 0.05 | 未过 |
| structure_gate | **true**（text=249, geom=999, image=0） | text≥3 / geom≥10 / 无位图 | 通过 |
| provenance | hand-drawn | — | 通过 |
| pixel_gate / status | **false / `pixel_gate_failed`** | — | 未过门 |

> 未修改任何阈值、门禁或脚本；`hand_drawn_pass` 仍为 5。

## 2. 画了什么（元素清单 / 结构）

整体按参考图 1:1 像素坐标手写，共 249 个 `text`/`math`、999 个几何图元（rect 723、line 143、polygon 67、ellipse 34、path 32），无位图。

1. **左面板（3 个任务行 g+1 / g / g-1）**：每行由 `lora_row` 宏生成——虚线圆角框（x=126..345）、标题 `Layer-Wise Concept Tokens`、5 个彩色 token 方块、蝴蝶结形 LoRA 梯形（6 点 `poly`）、5 根浅蓝竖条（深蓝描边）、token→bar 箭头、`LoRA` 标签、3 个双梯形沙漏 + `...`、`Δθ_{g+1}`、雪花、橙色块箭头、`Task Learner` 虚线框（3 个纹理方块：斜线/圆点/棋盘、`{ŷ^l_{g+1}}^L_{l=1}`、3 个沙漏、`{ΔW^l_{g+1}}^L_{l=1}`、`Z_{g+1}`）。行外：`Text Prompt p^k_{g+1}: V* Dog`、带色边框的 92×60 缩略图（8×8 平均色块 + 狗/雪景/猫简形）、橙色块箭头、`x^k_{g+1}`、`Task g+1: V* dog` 说明、行间灰色上箭头；右侧 4 条曲线 + 2 个 `\mathcal{L}_{CCL}`。
2. **中面板（推理管线）**：外虚线框（x=377..645）、标题 `Text Prompt for Inference: V* Dog Rides A Bike`、左侧两条旋转 -90° 竖排标签、`Noise Map` 灰块（含噪声色块）、绿色倒梯形 + 5 根横条 + 5 个 token + 箭头 + 雪花、`ε_{θ'_0}(·)`、`Output` 箭头、两张 94×116 / 118×116 红框输出图（8×8 色块 + 狗/帽子/车轮简形）。右侧虚线框（x=507..636, y=23..262）：`All Learned Concept Tokens of The l-th Layer`、4 个纹理方块（紫/绿/蓝/红）+ `ŷ` 标签、`Text Encoder` + `Γ(·)` 梯形、`Embeddings` + 6 个彩色圆、`ê^l` + 3 个橙圆、`ĉ^l`、4×4 `Semantic Relations` 矩阵（按参考逐格取色）、`\mathcal{M}` / `Weight`、4 个蓝色沙漏 + `...` + `ΔW` 标签、`W^l_0 + ΔW^l → θ^l_0` 三个紫色虚线框、`The l-th Transformer Layer`。
3. **右面板（区域提示 + 交叉注意力 + 噪声估计）**：`Initial Text Prompt...`、`Region Text Prompt (Users' Conditions):`、`V1 Dog / V2 Teddybear / V3 Cat` 三行彩色提示、`Bounding Boxes` 桃色框（橙/红/绿三个框）、橙色块箭头、`Layer-Wise Concept Tokens` + 5 个 token + 绿色梯形 + 5 根竖条 + 雪花 + `ε_{θ'_0}(·)`、两条虚线到 `The l-th Transformer Layer` 桃色虚线框（x=655..888, y=205..396）：8×8 `Q^l` 网格（红/橙/绿描边块）、3 行 `K^l_u`/`V^l_u`/`f^l_u` 竖条 + `Key`/`Value` 标签 + 3 个 8×8 注意力网格（红 2×2、橙 3×3、绿 2×2 块）、`Query`、`Layer-Wise Regional Cross-Attention`；右侧 4 张 80×78 宫殿图（8×8 色块 + 窗/王座/狗/泰迪/猫简形 + 红/橙/绿框）、`E^l_2/E^l_1/E^l_3/E^l_t`、两个 `+`、`Noise Estimation`、连接线与箭头；底部被裁切的 `(a)/(b)/(c)` 说明文字。

## 3. 残余热点与原因

整体 meanAbs 35.26，按参考亮度带分解（排除 9 张照片区域）：

| 来源 | 面积占比 | 平均差 | 对 meanAbs 贡献 | 原因 |
| --- | --- | --- | --- | --- |
| 参考暗像素（<150） | 13.2% | 97.2 | **12.8** | 字体字形不匹配：参考为压缩的人文无衬线（Calibri 风格），候选只能用 `Arial Narrow`；字形轮廓（T/e/t/a）与字距不同，即使位置对齐，暗像素 IoU 仅 0.29（150 阈值，排除照片） |
| 参考浅色填充（215–245） | 31.3% | 22.5 | **7.0** | 文字/线条边缘的抗锯齿与 JPEG 光晕；填充本身（梯形/条/框）在平坦区差值为 0–5 |
| 照片区域（9 张） | 16.3% | 46.4 | **7.6** | 自然图像只能用 8×8 平均色块 + 简单几何近似；照片区 SSIM≈0.16，是 SSIM 亏损的主要来源 |
| 参考中间调（150–215） | 6.4% | 60.7 | 3.9 | 文字/网格/照片边缘过渡带 |
| 参考背景（>245） | 32.9% | 12.7 | 4.2 | 文字与线条周围的 JPEG 振铃/光晕；纯白背景本身差值为 0–4 |

最差 30×30 块（SSIM）：`(840,330)=-0.09`、`(840,300)=-0.07`（右图 4 与 `Noise Estimation` 附近）、`(570,180)=-0.01`（矩阵/`\mathcal{M}`/`Weight`）、`(930,360)=-0.01`（右图 4）、`(390,120)=0.00`（中面板绿梯形顶部/雪花）、`(30,90)=0.01`（左图 1 狗）、`(570,210)=0.02`（蓝色沙漏/`ΔW` 标签）。

已做的局部精修：
- 用 `probe.mjs` 逐区量图，修正了左面板虚线框（x=126..345）、蝴蝶结梯形（6 点）、竖条（x=142/163/184/207/227, w=8）、沙漏（双梯形带腰缝）、Task Learner 框（x=278..342, y=33..113）与数学标签位置；
- 中面板外框（x=377..645）、右虚线框（x=507..636, y=23..262）、绿梯形（y=124..241）、横条（x=427, w=45）、输出图（x=392 w=94 / x=508 w=118, y=280 h=116）；
- 右面板变换器框（x=655..888, y=205..396）、Q/注意力网格改为 8×8 并加深网格线、Q 网格彩色块改为描边、4×4 矩阵按参考逐格取色（x=551..593, y=139..181, cell 10.5）；
- 9 张照片从 4×4 升级为 8×8 平均色块（共 576 个 rect），照片区平均差从 59 降到 46；
- 虚线节距改为 `3.7,3.1`（参考实测周期 ~6.8px）；标题/说明文字按参考 bbox 校准字号与基线；
- `iterate --propose align` 12 轮（接受 5 条位移，meanAbs 35.64→35.54）。

## 4. 引擎 gap 清单（缺什么 → 证据 → 建议）

1. **文字无水平压缩/拉伸**：参考图文字是横向压缩的人文无衬线（Calibri 风格，标题 `Text Prompt for Inference:` 宽 113px、高 10px；`Arial Narrow` 同高宽 117px 但字形不同；`Calibri 12.2` 宽 217px 但字形过高且与相邻段重叠）。证据：标题区 meanAbs 62（Arial Narrow）vs 59（Calibri 12.2，且重叠），文字区 SSIM≈0.24。建议：`text` 增加 `scale_x=`（SVG `transform="scale(sx,1)"` 或 `textLength`）或 `font_stretch=condensed`，让任意已声明字体可匹配压缩参考；或在字体规范中明确允许 `Arial Narrow` 作为 Arial 的压缩变体（本轮已使用，未使用 Calibri）。
2. **照片/自然图像无原生近似原子**：9 张照片占 16.3% 面积，本轮用 8×8 平均色块（576 个 `rect`）+ 简形近似，照片区 meanAbs≈46、SSIM≈0.16。建议：新增 `mosaic x y w h cols= rows= colors="c00,c01,..."` 原子（本质是原生 rect 网格，可编辑、非位图），把 64 行色块压缩为 1 行；或在 benchmark 中说明照片占比高的图不适用 vector 门。
3. **`math` 字体固定 Times New Roman，且 `\hat` 位置偏移**：参考 `{ŷ^l_{g+1}}^L_{l=1}` 宽 66px、高 16px；候选同高下宽 42px（Times 比 Cambria Math 窄），且 `\hat{y}` 的帽子渲染成左上角独立小字符。建议：`math` 支持 `font="Cambria Math"` 或 `scale=`；修正 `\hat{}` 帽子居中于基字符上方。
4. **`\Gamma` 等大写希腊字母未进 `normalizeMathSymbols`**：`\Gamma` 会渲染成字面 `\Gamma`（本轮改用 Unicode `Γ` 规避）；`\Lambda/\Theta/\Pi/\Psi/\Xi/\Upsilon/\zeta/\eta/\xi/\nu/\kappa/\chi` 同样缺失。建议：补齐常用希腊字母映射。
5. **宏插值不支持算术表达式**：`${x+cw*2}` 不支持（仅 `${name}` 与 `${name±number}`），导致 8×8 照片色块与网格线只能逐行展开。建议：`${}` 支持简单四则运算，或新增 `repeat`/`grid` 容器。
6. **`rect` 默认 `rx=8 stroke=#111827 sw=1.3`**：本图 723 个 rect 几乎全部显式写 `rx=0 stroke=none`。建议：默认改为 `rx=0 stroke=none`，或提供 `plainrect` 简写。
7. **无裁剪/遮罩**：照片简形与网格色块无法裁剪到矩形/圆角区域，只能手工保证不越界。建议：支持 `clip=rect` 或 group 级裁剪。
8. **`text` 无更重字重/描边**：参考文字在 JPEG 下略粗且带光晕，候选暗像素偏少（排除照片：参考 53.6k vs 候选 45.9k，阈值 150）。建议：支持 `weight=800/900` 或 `stroke` 参数。
9. **`line`/`path` 箭头形状**：`arrow_size` 可用，但参考箭头为实心三角，候选箭头偏小；建议提供 `arrow_style=triangle|stealth` 或独立 `arrow_head` 尺寸。

## 5. 结论

A02 已完成可编译、结构完整的语义手画复刻（249 个文字/公式、999 个几何图元、无位图，structure_gate 通过），`inkIoU=0.551` 通过 verify 的 IoU 门槛；但 `meanAbs=35.26`（门槛 14）与 benchmark 的 `SSIM=0.3986 / IoU=0.7523 / MAE=0.1353` 均未过门。主要差距来自**参考图压缩字体与可用字体的字形差异**（贡献约 12.8 meanAbs）和**9 张自然照片无法用原生图元复现**（贡献约 7.6 meanAbs，且是 SSIM 亏损主因），其余为 JPEG 光晕/抗锯齿边缘。未下调任何阈值或修改共享脚本；差距与 gap 清单已如实记录。
