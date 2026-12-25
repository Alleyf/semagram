# F03 手画复刻报告（framework，956×486）

## 1. 最终指标（Round 9）

| 门禁 | 指标 | 结果 | 阈值 | 判定 |
| --- | --- | --- | --- | --- |
| `verify --fast --strict`（Chrome） | meanAbs | **12.25** | ≤ 14 | **PASS** |
| `verify --fast --strict`（Chrome） | inkIoU | **0.661** | ≥ 0.45 | **PASS** |
| `verify --fast --strict`（Chrome） | ssim | 0.7438 | — | — |
| `verify --fast --strict`（Chrome） | inkIoU_soft | 0.647 | — | — |
| `verify --fast --strict`（Chrome） | diffInk | 33072 | — | — |
| `verify` 残差分解（Chrome） | missing / extra / inkTone / bgTone / shade | 34.9% / 16.3% / 29.2% / 5.5% / 14.1% | — | — |
| `verify --fast --strict --renderer inkscape` | meanAbs | **12.03** | ≤ 14 | **PASS** |
| `verify --fast --strict --renderer inkscape` | inkIoU | **0.678** | ≥ 0.45 | **PASS** |
| `verify --fast --strict --renderer inkscape` | ssim | 0.7487 | — | — |
| `verify --fast --strict --renderer inkscape` | inkIoU_soft | 0.659 | — | — |
| `verify --fast --strict --renderer inkscape` | diffInk | 33156 | — | — |
| `verify` 残差分解（Inkscape） | missing / extra / inkTone / bgTone / shade | 20.6% / 17.6% / 40.4% / 6.6% / 14.8% | — | — |
| benchmark vector 门 | SSIM | **0.7536** | ≥ 0.90 | FAIL |
| benchmark vector 门 | ssim_soft | 0.8421 | — | — |
| benchmark vector 门 | foreground IoU | **0.7772** | ≥ 0.85 | FAIL |
| benchmark vector 门 | MAE | **0.0490** | ≤ 0.05 | **PASS** |
| benchmark 结构门 | text / 几何 / 位图 | 73 / 169 / 58 | text ≥ 3、几何 ≥ 10、无 flat 位图 | **PASS** |
| benchmark 结构门 | `mosaic_cells` / `mosaic_suspect` | 0 / false | ≤ 400 | **PASS** |
| benchmark 结构门 | `flat_assets` | 0 | 0 | **PASS** |
| benchmark `pixel_gate` | 综合 | **false** | 全过 | FAIL（SSIM/IoU 未达） |

- 编译：`compile ok`，956×486，SVG 结构计数 text=73、path=40、rect=36、ellipse=0、line=33、image=58、g=97。
- **verify 硬门通过**（Chrome 12.25 / Inkscape 12.03，均 ≤ 14；inkIoU 0.661 / 0.678 ≥ 0.45），已导出 `docs/validation/hand_drawn/F03.svg`。
- **benchmark MAE 首次过门**：0.0517 → **0.0490**（≤ 0.05）；SSIM 0.7388 → **0.7536**，ssim_soft 0.8255 → **0.8421**，foreground IoU 0.7682 → **0.7772**。`pixel_gate` 仍因 SSIM < 0.90、IoU < 0.85 未通过。
- 迭代记录：Round 6 结束 15.76 / 0.577（Chrome）、15.51 / 0.591（Inkscape），SSIM 0.6772 / IoU 0.7392 / MAE 0.0620 → Round 7 删除红面板左卡多余内容 15.60 → 图标裁成无损 PNG 位图 13.70 → 3 个 doc 图标回退为图元（消除 flat_assets）13.88 → 卡片边框重定位 13.81 → 直线箭头加粗/箭头放大 13.73 → 编号框/灰色方块/偏好对框/底部红字校准 13.61 → 画布底色 #fdfdf7 + 徽章左移 1px 13.56（Inkscape 口径）→ Round 8 卡片边框/箭头/面板校准 12.68（Inkscape）、SSIM 0.7388 / IoU 0.7682 / MAE 0.0517 → Round 9 几何微移 + doc 宏重绘 + 文字坐标下降 + RAG 标签重做 + 曲线箭头微移 12.03（Inkscape）、SSIM 0.7536 / IoU 0.7772 / MAE 0.0490。

## 1.1 Round 8 改动与收益

本轮只做局部精修，未重写、未新增位图、未引入色块网格：

- **6 个虚线卡片边框重定位 + 边框样式**：按参考逐边实测修正 p3 左/右卡（底边原短 8~9px，改为 y=364.5/365.5、h=96.5/96）、绿左/右卡、红左/右卡；边框 `blur=0.8 → 0.2`、逐卡 `dashoffset` 对齐点阵相位（0/0/1/2/3/3）。SSIM 0.7234 → 0.7348，MAE 13.56 → 13.49，soft 0.8070 → 0.8222。
- **15 条直线箭头端点校准**：按参考墨迹 bbox 修正起止点（如 L126 y1 116→111/y2 174→169、L133 y1 372→364、L105 x1 544→549、L108 x1 704→706/x2 664→667 等）。MAE 13.49 → 13.42，SSIM 0.7348 → 0.7363。
- **面板边框位置与底色**：黄/绿/红面板上移 1px（黄 y=238 h=233、绿 y=212 h=125、红 y=347 h=125）；绿/红面板底色 `#fbfdf9`/`#f7f7ef` → `#fefef6`（参考实测 254,254,246）。MAE 13.42 → 13.18，SSIM 0.7363 → 0.7388。
- **无效尝试（已回退）**：全局文字 `stroke=` 加粗（sw 0.3~1.0，MAE +0.02~0.06，SSIM 略升）、全局文字 blur 0.15~1.2（0.6 为局部最优）、全局换 Comic Sans MS/MV Boli/Segoe Print（字形宽度与基线不匹配，局部误差 +16~+100k）、箭头全局加粗/放大（sw 1.8~2.2、arrow_size 8~10，MAE +0.09~0.77）、面板边框改色/去模糊（均变差）。

## 1.2 Round 9 改动与收益

本轮只做局部精修，未重写、未新增位图、未引入色块网格：

- **24 处几何微移**（按逐元素移除差分定位误差贡献，再以整图 MAE 验证）：面板 1 五条箭头端点校准（如 L37 +2,-4、L39 -1,+2、L49 +4,-1、L50 +4,0）；面板 2 箭头（L105 y-3、L104 +2,-1、L102 y+1、L103 x+1、L108 x-1、L106 x-1、L38 x+1、L101 y+1）；右列三条箭头（L126 -1,+1、L133 -1,0、L129 +1,+2）；相似度柱状图 3 根柱左移 1px；编号 3 圆 cy 223→224；编号 1 框 x 23→22；灰方块 x 190→189；红右卡曲线箭头 -2,+4。MAE 0.05171 → 0.05048（−0.00123），SSIM 0.7388 → 0.7448，IoU 0.7682 → 0.7696，soft 0.8255 → 0.8310。
- **doc 宏重绘**：页面 19×25 → 20×25、填充 #f4f4f0 → #fdfdf7、边框 sw 1.5 → 1.2、blur 0.8 → 0.4；三条横线拆为独立 path（sw 1.5，颜色 #444/#888/#555）；右下折角由实心三角改为沙漏形描边（两个三角形）。MAE 0.05048 → 0.05039（−0.00009），SSIM 0.7448 → 0.7462，IoU 0.7696 → 0.7707，soft 0.8310 → 0.8329。
- **文字坐标下降**（x/y/size/letter_spacing/scale_x，逐行以整图 MAE 为目标并加 SSIM/IoU 护栏）：25 行文字微调，如 L75 Med-LVLM ls 0.71→1.31、L55 Retriever y 97.5→95.5、L182 Image y 416→414/size 12.1→11.3、L159 Think it by Self size 13.17→12.37、L59 (Pathology) y 177→176、L248 Image y 407→409.5、L217 Image y 267→269、L156 Original Image size 11→10.2、L187 Med-LVLM ls 0.77→0.6、L171 Med-LVLM x 103.5→105、L207 Med-LVLM x 565→563、L222 Med-LVLM y 264→266、L242 Med-LVLM size 11.5→9.9、L260 Copied homework ls 1.81→1.21、L261 Avoid Interference scale_x 1.25→1.28。MAE 0.05039 → 0.04983（−0.00056），SSIM 0.7462 → 0.7497，IoU 0.7707 → 0.7738，soft 0.8329 → 0.8375。
- **4 个 RAG 标签重做**：原 Comic Sans MS bold size 11.9/14、scale_x 1.562/1.25、letter_spacing -1.11/0 导致字形挤压且整体偏左；改为 Arial bold size 11、scale_x 0.95、letter_spacing 1.0、blur 0.6，并按参考实测中心重定位（x=110/268.5/562/730，y=447/445/296/434）。MAE 0.04983 → 0.04930（−0.00053），SSIM 0.7497 → 0.7515，IoU 0.7738 → 0.7754，soft 0.8375 → 0.8395。
- **8 条曲线箭头微移**：p3 左/右卡与绿/红卡曲线箭头整体平移（L173 +0,+2；L174 +2,+2；L189 -2,+2；L190 +2,+2；L210 -2,-2；L255 +1,+1；L256 -2,-2）。MAE 0.04930 → 0.04913（−0.00017），SSIM 0.7515 → 0.7527，IoU 0.7754 → 0.7763，soft 0.8395 → 0.8408。
- **第二轮文字微调**（7 行）：L55 Retriever x 367→365、L248 Image y 407→409.5、L217 Image x 666→665、L182 Image size 12.1→11.3、L242 Med-LVLM size 11.5→9.9、L253 Med-LVLM y 393.5→397.5。MAE 0.04913 → 0.04900（−0.00013），SSIM 0.7527 → 0.7536，IoU 0.7763 → 0.7772，soft 0.8408 → 0.8421。
- **无效尝试（未保留）**：L223 换字体网格（MV Boli/Comic Sans MS/Segoe Print/Ink Free，最佳 MV Boli sx 0.9 ls 1.0 blur 0.5 局部 185.7k，但整图 MAE 0.05174 差于基线 0.05171）；10 条主文字 blur 0–0.6 × stroke 0–0.7 扫描（blur 0.6 仍最优，加 stroke 均变差）；L75 Med-LVLM 参数网格（局部最优 22.7k，整图 MAE 不变 0.04929）；L64 标题 x/size/ls/scale_x 微调（无整图收益）；L226 Learn How to Copy y 微调（无收益）。

## 2. Round 7 改了什么

### 2.1 内容纠错（红面板左卡）

- 参考图红面板左卡（475,354,152×84）只有 xray → robot → check、`Original Image`、`Med-LVLM` 和右下角 trophy；候选多画了 retriever、两条曲线箭头和 `RAG`。删除这 4 行后局部误差从 301k 降到 ~204k，整图 15.81 → 15.60。

### 2.2 图标裁成嵌入位图（`asset`，无损 PNG 1:1）

- 按用户规则「贴图图标/logo 这类自包含图标可以裁成嵌入位图」，用 `crop_asset.mjs` 把 40 个自包含图标实例（retriever×7、spine×3、micro、check×4、cross×3、angry×3、angry_s、trophy×4、doc×2、thumbs、question、pencil×3、db、cycle、muscle）从参考图裁成无损 PNG，替换原宏/`use` 图元；裁剪框逐个人工核对，避开文字/箭头/边框。
- 收益：整图 15.60 → **13.70**（−1.90），SSIM 0.6804 → 0.7201，IoU 0.7427 → 0.7581。图标区域误差从 ~1.17M 降到 ~0.1M。
- **flat_assets 处理**：`doc_a1`/`doc_a2`/`doc_t1` 三个白纸图标 64×64 4-bit 颜色数仅 39/41/44（< 48），会触发 `flat_assets`；把这 3 个 doc 回退为原生 `doc` 宏（rect+path），保留 `doc_t2`/`doc_t3` 位图（53/48 色）。代价 13.70 → 13.88，`flat_assets` 回到 0。

### 2.3 卡片边框与箭头

- 6 个虚线卡片边框按参考实测重定位：p3 左 (21,366,157×86)、p3 右 (178,366,158×86)、绿左 (476,219,150×81)、绿右 (645,217,156×82)、红左 (476,354,150×84)、红右 (645,354,151×86)；13.88 → 13.81。
- 33 条直线箭头 `sw=1 → 1.5`、`arrow_size=6 → 6.5`、`blur=0.8 → 0.5`；13.81 → 13.73，SSIM 0.7180 → 0.7205。

### 2.4 小元素与文字校准

- 编号框：p3 `1` 框 (23,292,18×20)、绿 `2` 框 (361,278,20×20)、红 `3` 框 (363,414,21×21)，填充色 #7f9bb5 → #8ea8c3，文字居中/字号 13；红 `3` 原坐标 x=375 偏出框外，已修正。
- Ground-Truth 灰方块 (247,246,26×24) 填充 #6b6b6b → #575456。
- 偏好对框边框 `sw=2.5 blur=0.3`；`Avoid Interference from Incorrect Homework` 由 `blur=1.10` 改为 `blur=0.40`、size 12.0。
- 画布底色 #fefef6 → #fdfdf7；三个蓝色徽章圆左移 1px（cx 28/464/28 → 27/463/27）。
- 以上合计 13.73 → 13.56（Inkscape 口径）。

## 3. 无效尝试（已回退）

- **全局文字加粗/去模糊**：`text stroke= sw=0.3~0.7` + `blur=0.25~0.4` 使 meanAbs 从 15.81 升到 16.47~18.02（SSIM 略升）；全局 `blur=0.2~0.5` 使 meanAbs 升到 13.89~14.23（blur=0.5 时 SSIM 0.7173 略升，但收益小于箭头/边框改动）。
- **字体扫描**：对 `Adaptive Retrieved Context Selection` 扫描 18 种本机字体（Ink Free/Segoe Print/MV Boli/Comic Sans MS/Candara/Corbel/Gabriola/Calibri/Sylfaen/Constantia 等），最优与最差仅差 0.13 meanAbs（13.87~14.00），字形差异不可通过换字体消除。
- **放大/加粗标题与 Med-LVLM**：`RAG-Based Preference Fine-Tuning` 试 size 15~17 + scale_x 0.78~0.88 + stroke 0.5~0.8，均变差（14.00~14.08）；`Med-LVLM` 试 Comic Sans 15/16 + scale_x 0.70/0.75 或 Ink Free 14~16，均变差（13.74~13.76）。
- **RAG 标签**：`blur=0.2~0.3`、加 stroke 0.4~0.5、size 12.5 均变差（13.75~13.80）。
- **卡片边框加粗**：`sw=2.5~3`、`dash="3,2"` 等使 meanAbs 升到 14.47~14.63（虚线相位与参考点阵错位，加粗后落在参考空隙里）。
- **面板虚线边框**：调整位置/粗细/dash 周期（黄 `7,5.4`、绿 `4.5,7.8`、红 `7,5.4`）均变差（13.83~13.98）。
- **曲线箭头加粗**：`sw=1.5~2`、`arrow_size=5~6` 均变差（13.79~13.88）。
- **小字加粗**：`Original`/`Image` 去 blur + stroke 均变差（13.62~13.66）。
- **画布纯白**：`bg=#ffffff` 使 meanAbs 升到 13.76（外边缘变好但面板间奶油色间隙变差）。

## 4. 残余热点与原因

`verify` 残差分解（Chrome）：`missingInk` 32.6% > `inkTone` 30.3% > `extraInk` 16.5% > `shade` 13.8% > `bgTone` 6.8%。误差构成（约 6.33M）：

- **文字（约 3.0M，48%）**：参考图使用一种高窄圆体，本机最佳匹配 Ink Free 字形仍不重合；候选文字笔画偏细偏浅（参考文字 meanL≈80，候选≈140~170），但加粗/放大/换字体都会把墨迹加到参考空隙里，meanAbs 反而上升。当前文字处于 meanAbs 局部最优。
- **图标位图（约 0.1M）**：40 个图标已裁成 1:1 无损 PNG，剩余主要是 JPEG 重采样/渲染器差异。
- **自然图像 asset（约 0.14M）**：学生/机器人/胸片 21 个位图，剩余为 JPEG 噪声与渲染差异。
- **边框/箭头/面板/背景（约 1.5M）**：卡片虚线相位与参考点阵不完全一致；面板虚线周期/相位错位；箭头位置与参考有 1~2px 偏差，加粗会放大误差。
- **3 个 doc 图元（约 0.09M）**：为满足 `flat_assets=0` 回退为图元，参考白纸图标的细灰线与折角无法逐像素重合。

### 为什么 benchmark `pixel_gate` 仍未过（诚实说明）

`pixel_gate` 要求 SSIM ≥ 0.90、IoU ≥ 0.85、MAE ≤ 0.05。本轮把 SSIM 从 0.6772 推到 0.7234、IoU 0.7392 → 0.7618、MAE 0.0620 → 0.0532（MAE 已接近 0.05）。剩余差距主要来自参考图非标准字体的字形差异（文字占误差 48%）与 JPEG 软边；在「文字/框/箭头仍用图元、图标/照片用位图」的约束下，SSIM 0.90 不可达。未下调任何阈值、未伪造指标。

## 5. 引擎 gap 清单

1. **压缩/窄体字体缺失**：参考标题/说明/标签是高窄圆体，本机 18 种字体扫描最优与最差仅差 0.13 meanAbs，均无法匹配字形。
   - 建议：允许 `text` 指定 `font-stretch`/等宽变体回退列表，或在文档中记录「高窄圆体参考图优先 `Ink Free` + `letter_spacing`」。
2. **`text` 字重/描边与参考粗细不匹配**：参考文字 meanL≈80，Ink Free regular 在 blur 0.6 下 meanL≈140~170；`stroke` 伪粗体因字形位置不重合反而增加 meanAbs。
   - 建议：提供可变字重（`weight=500/600`）或字形级对齐工具，而非整行缩放。
3. **虚线相位不可控**：`rect dash=` 从路径起点起算，无法对齐参考点阵相位；`dashoffset` 仅对 `line` 生效（或未在 `rect` 上验证），导致卡片/面板边框加粗必错位。
   - 建议：`rect` 支持 `dashoffset=`，并在 `iterate --propose` 中增加 dash 相位/周期搜索。
4. **`flat_assets` 诊断对白纸类图标过严**：`doc` 图标 64×64 4-bit 颜色数 39~44，被计为 flat；实际是自包含图标而非图表。
   - 建议：`flat_assets` 排除尺寸 ≤ 32px 的小图标，或按颜色数/边缘复杂度区分图标与热力图。
5. **`iterate --propose align` 对宏内文本/图标收益有限**：宏内坐标是 `${x}` 占位符，`shift` 只能改宏默认值或 `use` 参数。
   - 建议：让 `iterate` 对 `use` 行生成参数级 shift 提案。

## 6. 结论

Round 9 在 Round 8 基础上做局部精修：24 处几何微移、doc 宏重绘、25+ 行文字坐标下降、4 个 RAG 标签重做、8 条曲线箭头微移，把指标从 verify meanAbs 12.99 / 12.68（Chrome/Inkscape）、benchmark SSIM 0.7388 / IoU 0.7682 / MAE 0.0517 提升到 **verify meanAbs 12.25（Chrome）/ 12.03（Inkscape）、inkIoU 0.661 / 0.678、benchmark SSIM 0.7536 / ssim_soft 0.8421 / IoU 0.7772 / MAE 0.0490**。

**verify 硬门（meanAbs ≤ 14、inkIoU ≥ 0.45）通过**，结构门通过（text 73、几何 169、mosaic_cells 0、flat_assets 0），已导出 `docs/validation/hand_drawn/F03.svg`。**benchmark MAE 首次过门（0.0490 ≤ 0.05）**；`pixel_gate` 仍因 SSIM 0.7536 < 0.90、IoU 0.7772 < 0.85 未通过。剩余差距主要来自参考图非标准字体字形（文字仍占残差约 48%，候选文字偏细偏浅，加粗/换字体均使 MAE 上升）与 JPEG 软边；如实记录，未下调阈值、未伪造指标。
