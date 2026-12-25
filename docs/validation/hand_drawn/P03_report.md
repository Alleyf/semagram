# P03 手画复刻报告（pipeline：Track, Inpaint, Resplat）

- 参考图：`benchmark/originals/P03.jpg`（994×532，NeurIPS 2025，L4GM vs Track/Inpaint/Resplat）
- 候选：`benchmark/candidates/P03_hand.sema`（994×532，`font=arial`，`rect_rx=0`）
- 路线：`probe.mjs` 量图 + 放大裁片核对 → 手写 `.sema` 原生图元；**17 张猫图照片改为 `crop_asset.mjs` 裁出的嵌入位图 `asset`**（`benchmark/candidates/assets/P03_*.png`，相对 `src=` 自动内联）；面板/框/文字/箭头/图标/徽章/剪影全部为原生图元；无栅格描摹、无自动矢量化、无 PPTX/PDF/SVG 导入。

## 1. 最终指标

### verify --fast --strict
- 结果：**PASS**（exit 0；`[FAST: PPTX audit skipped — not delivery-ready]`）
- `meanAbs = 6.51`（门禁 ≤ 14）
- `inkIoU = 0.829`（门禁 ≥ 0.45）；`inkIoU_soft = 0.891`
- `diffInk = 22559`；残差分解：missing 7.7% / extra 2.2% / inkTone 63.2% / bgTone 7.5% / shade 19.4%
- geometry（咨询项，非 review 门禁）：`[FAIL] overlap=5 contrast=2.14`（见 §4 gap #6）
- 无 ink-fit 缩放（`fit=null`，候选与参考 ink box 对齐）

### benchmark（`python scripts/benchmark_handdrawn.py`）
| 指标 | 值 | 门禁 | 结果 |
| --- | --- | --- | --- |
| SSIM | **0.9037** | ≥ 0.90 | ✓ |
| ssim_soft（诊断，σ=1px） | 0.9493 | — | — |
| foreground IoU | **0.9855** | ≥ 0.85 | ✓ |
| MAE | **0.0230** | ≤ 0.05 | ✓ |
| structure_gate | **true** | text ≥ 3、geom ≥ 10、`mosaic_cells` ≤ 400 | ✓ |
| mosaic_cells | **4**（≤ 400） | 审计标记 | `mosaic_suspect=false` |
| **pixel_gate** | **true** | 全部满足 | ✓ |

SVG 计数：`text 33 / path 56 / rect 27 / polygon 5 / line 3 / ellipse 0 / image 17 / g 112`（geom = 108）。
已导出 `docs/validation/hand_drawn/P03.svg`（142,778 bytes）。

## 2. 本轮改造（相对上轮手画稿）

### 2.1 照片：色块网格 → 嵌入位图 `asset`
- 上轮 17 张猫图（左面板 3×4 共 12 张 + 右面板 5 张）展开为 **1162 个纯色 `rect`**（13×13/11×11/8×8 格），触发 `mosaic_cells > 400` 结构门失败。
- 本轮用 `crop_asset.mjs` 从参考图裁出 17 张 PNG（`benchmark/candidates/assets/P03_L11.png` … `P03_R5.png`），写成 17 行 `asset id=p03_* x= y= w= h= src="./assets/P03_*.png"`，位置/尺寸按参考实测（内容 bbox + 3px 边距，**宽高与 x/y 均取偶数**以避开 ffmpeg yuv420p 色度子采样导致的 1px 裁切偏移；实测裁图与参考切片 meanAbs ≈ 1.3–2.2/255）。
- 左面板 12 张：`L11..L43`（x=110..340, y=46..342）；右面板 5 张：`R1..R5`（x=418..892, y=100..154）。
- 网格 rect 从 1189 降到 27；`image=17`，`mosaic_cells=4`（仅剩 4 个 ≤8px 的装饰小 rect），`mosaic_suspect=false`。

### 2.2 语义结构精修（保持原生矢量）
- **颜色**：全部 `#111111` 文本/图标/路径改为纯黑 `#000000`（参考暗部实测 min 0–6，候选原为 17）；`sil1_box` `#090909`→`#000000`。
- **剪影**（sil1/sil2）：按参考逐像素量测重画——黑框改为 `x=574 y=80 w=47 h=46` / `x=784 y=80 w=46 h=46`；sil1 改为细白描边（sw 0.35–0.45）+ 碗弧线 + 小白色爪垫；sil2 改为按参考轮廓的猫身多边形 + 爪 + 碗。
- **图标**：Track（定位针改空心环、文档/标签/三行线/上下路线按实测重画，路线 2 从 y=351 修正到 y=340）、Inpaint（调色板轮廓 + 4 个空心孔 + 画笔，去掉过大的遮罩线）、Resplat（不规则墨团 + 10 条粗细不一的臂/墨滴）、Teacher（黑板 y=410 h=36、人物/教鞭/学士帽按实测）、相机 ×3（轨道椭圆中心/半径与机身位置修正，偏移 cam2 +217,+1.5、leg_cam +40,+31.5）、画笔 ×3（改为橙色粗笔杆 + 深色笔尖，偏移 brush2 +208,+1、leg_brush +98,+32）。
- **边线/框**：分隔虚线 `dash="14,6"` + 默认圆头导致 18px 实线/2px 空隙；改为 `linecap=butt dash="14,5" sw=4.6`（参考 14/5，周期 19）；面板/白框/黄框/图例条/卡片/徽章/`sol_box`/`chal_box` 边界按参考实测微调（如 `white_box` 415.8,75.3,525.7,137；`yellow_box` 373.5,34.5,588,187.5 并加 `stroke=#f7d668 sw=1` 细边，同时使 ink box 与参考一致）；数字徽章圆 r 17.5→18.5、圆心按参考修正。
- **文字**：全局 `letter_spacing=0.07`（`sol_text` 0.09）；对 30+ 行文本做 4 轮逐行 `x/y/scale_x` 亚像素对齐（基于渲染图与参考的局部 SSIM 优化），`(a) L4GM` / `(b) Ours` 等基线误差 ≤1px。

## 3. 残余热点与原因

SSIM 损失分解（总损失 0.0948，SSIM 0.9037）：

| 区域 | 面积占比 | 区域平均损失 | 损失贡献 | 主要原因 |
| --- | --- | --- | --- | --- |
| 文字（全部文本） | 27.0% | 0.1535 | 43.7% | 参考为 JPEG 软边 + 略窄字形；候选 Arial 清晰矢量已逐行对齐（bbox 误差 ≤1px、墨量/均值接近），剩余为字形栅格化与 JPEG 振铃差异 |
| 图标（Track/Inpaint/Resplat/Teacher） | 2.2% | 0.3501 | 8.1% | 小尺寸手绘图标（20–45px）细节多；Inpaint 调色板/画笔、Resplat 墨团仍为近似 |
| 剪影（2 个黑底白猫） | 0.8% | 0.2289 | 2.0% | 参考为细白轮廓 + 局部白块，`path` 近似难以逐像素重合 |
| 照片（17 张猫图） | 28.2% | 0.0598 | 17.8% | 照片本身为参考裁图（仅 ffmpeg 解码/PNG 重编码差异）；该区域还包含箭头/相机/画笔/图例条等 |
| 其余（面板/框/卡片/箭头/徽章/边线） | 44.2% | 0.0726 | 33.9% | 主要是面板与框边缘的「清晰矢量 vs JPEG 软边」过渡带；平涂区 SSIM 0.98–1.00 |

Top 热点（16×16 块）：`(912,336)`/`(912,320)`/`(896,320)` Inpaint 图标；`(752,416)` Resplat 图标；`(176,496)` `(a) L4GM` 标题；`(704,144)` cam2；`(784,304)`/`(704,432)`/`(704,448)` 卡片文字；`(816,320)` Inpaint 图标。

**Oracle 上限**：把文字/图标/剪影区域直接替换为参考像素后整图 SSIM 为 **0.9523**（文字 oracle 0.9409、图标+剪影 oracle 0.9090）。当前 0.9037 已超过门禁，剩余差距主要来自清晰矢量文字/图标与 JPEG 参考的栅格化差异，而非结构错位（IoU 0.9855、MAE 0.0230）。

## 4. 引擎 gap 清单

1. **`crop_asset.mjs` 在 yuv420p JPEG 上对奇数 x/y/w/h 产生 1px 色度偏移/裁切**
   - 证据：`--box 111,47,66,65` 实际输出 66×64（高度被向下取偶），且奇数 x/y 时裁图与参考切片 meanAbs 达 10–15/255；改为偶数 x/y/w/h 后降到 1.3–2.2/255。
   - 建议：`crop_asset.mjs` 内部把 `x,y,w,h` 规整为偶数（或先转 `format=rgb24` 再 crop），并在输出中提示实际尺寸；无需新增原子。
2. **`verify` 的 ink-fit 对 JPEG 参考的 1px 噪声敏感**
   - 证据：参考黄框右缘 `(960,60)` 因 JPEG 噪声 lum=214.4（阈值 215），使 ref ink box 宽 938；候选清晰黄框 lum=216.0，ink box 宽 928 → `sx=1.0108` 触发整图横向拉伸，verify 从 meanAbs 6.5 恶化到 14.02。给 `yellow_box` 加 1px 细边 `#f7d668` 后 ink box 对齐、`fit=null`。
   - 建议：`refitOnInk` 对 ink box 做 1–2px 腐蚀/去噪（或按 99.5 分位而非单像素极值），避免单个 JPEG 噪声像素触发整图缩放；或在 `--strict` 下把 `aspectDelta < 0.015` 的缩放改为 advisory。
3. **`line` 默认 `linecap=round` 与虚线叠加会改变 dash 占空比**
   - 证据：`dash="14,6" sw=5` 渲染为 18px 实线/2px 空隙（圆头向两端各延伸 2.5px），参考为 14/5 butt 端。
   - 建议：文档明确 `line` 默认 `linecap=round` 且虚线会受其影响；或让 `dash` 存在时默认 `butt`（需评估回归）。
4. **`text` 缺少逐行亚像素对齐/宽度校准辅助**
   - 证据：本轮 4 轮逐行 `x/y/scale_x/letter_spacing` 优化把 SSIM 从 0.852 推到 0.904（+0.052），其中 `letter_spacing=0.07` 全局 +0.008、逐行 shift/scale +0.02。
   - 建议：`iterate --propose align` 增加「按行 bbox/局部 SSIM 估计 dx/dy/scale_x」的提案（当前 align 只做整图位移），可显著减少手工轮次。
5. **`text` 无字重/字体度量提示**
   - 证据：参考字体宽度与 Arial 有 ~1–2% 差异（`letter_spacing=0.07` 才对齐），`probe` 不报告字重/字距。
   - 建议：`probe` 的 `textLines` 增加 `letterSpacingHint` / `weightHint`；属于 QA 能力。
6. **`verify --strict` 的 geometry 咨询项对参考图本身的低对比/有意重叠误报**
   - 证据：`[FAIL] geometry: overlap=5 contrast=2.14`（数字徽章有意压在卡片左上角；橙色标签 `#a05a00` 在黄色 `#fddc6b` 上为参考原样）。
   - 建议：给元素增加 `overlap_ok=1` / `contrast_ok=1`，或在复刻模式下把 geometry 降级为 advisory（当前 exit 0 行为已一致，仅输出更清晰）。
7. **小图标无内置 `icon kind`**
   - 证据：相机 ×3、画笔 ×3、调色板、墨迹、地图路线、教师/黑板均用局部宏/路径组合；本轮已按参考重画，但 Inpaint/Resplat 仍有 0.35–0.40 区域损失。
   - 建议：按粒度原则（≥2 张图重复才沉淀），`camera`（带旋转轨道）与 `brush` 可考虑加入 `icon kind=camera|brush`；其余保持局部宏。
8. **SSIM 门禁对「JPEG 参考 + 清晰矢量」的结构性折损**
   - 证据：oracle（文字/图标/剪影全替换为参考像素）SSIM 0.9523；当前 0.9037，`ssim_soft=0.9493`；文字区损失占 43.7%。
   - 建议：**不调整阈值**；继续用 `ssim_soft` 与 oracle 上限作为诊断字段。

## 5. 结论

- `verify --fast --strict`：**通过**（meanAbs 6.51、inkIoU 0.829、inkIoU_soft 0.891）。
- benchmark：**通过 pixel_gate**（SSIM 0.9037 ≥ 0.90、IoU 0.9855 ≥ 0.85、MAE 0.0230 ≤ 0.05），`structure_gate=true`（text 33 / geom 108 / image 17），`mosaic_cells=4`、`mosaic_suspect=false`。
- 已导出 `docs/validation/hand_drawn/P03.svg`；未伪造指标、未下调阈值。
