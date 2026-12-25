# P03 手画复刻报告（pipeline：Track, Inpaint, Resplat）

- 参考图：`benchmark/originals/P03.jpg`（994×532，NeurIPS 2025，L4GM vs Track/Inpaint/Resplat）
- 候选：`benchmark/candidates/P03_hand.sema`（994×532，`font=arial`，`rect_rx=0`）
- 路线：`probe.mjs` 量图 + 放大裁片核对 → 手写 `.sema` 原生图元；照片区域用逐格采样的纯色 `rect` 网格（仅限 17 张猫图），文字/面板/线框/箭头/图标全部为原生图元；无位图、无导入、无描摹。

## 1. 最终指标

### verify --fast --strict
- 结果：**PASS**（exit 0；`[FAST: PPTX audit skipped — not delivery-ready]`）
- `meanAbs = 10.05`（门禁 ≤ 14）
- `inkIoU = 0.779`（门禁 ≥ 0.45）
- `diffInk = 30255`；残差分解：missing 6.3% / extra 7.8% / inkTone 59.1% / bgTone 11.1% / shade 15.7%
- geometry（咨询项，非 review 门禁）：`[FAIL] overlap=4 contrast=2.14`（见 §4 gap #7）

### benchmark（`python scripts/benchmark_handdrawn.py`）
| 指标 | 值 | 门禁 | 结果 |
| --- | --- | --- | --- |
| SSIM | **0.8034** | ≥ 0.90 | ✗ |
| ssim_soft（诊断，σ=1px） | 0.8851 | — | — |
| foreground IoU | **0.9634** | ≥ 0.85 | ✓ |
| MAE | **0.0375** | ≤ 0.05 | ✓ |
| structure_gate | **true** | text ≥ 3、geom ≥ 10、image = 0 | ✓ |
| mosaic_suspect | false（rect = 1189 ≤ 1500） | 审计标记 | — |
| **pixel_gate** | **false** | 全部满足 | ✗（仅 SSIM 未过） |

SVG 计数：`text 33 / path 48 / rect 1189 / polygon 11 / line 3 / ellipse 0 / image 0 / g 92`。
因 `pixel_gate=false`，按约定**未导出** `docs/validation/hand_drawn/P03.svg`。

## 2. 画了什么（结构清单）

- **画布/面板**：左面板 `#dcf0fa`（x=12..352）、右面板 `#fbf0c2`（x=356..984）、中间竖向虚线分隔（x=353，`sw=5 dash="14,6"`）。
- **左面板（L4GM）**：
  - `Source View` 灰块（`#d2d1d2`）、`Target Views` 蓝块（`#87c3d7`）、白色照片区（x=99..347, y=34..352）。
  - 3×4 共 12 张猫图（源视图 3 张橙色猫 + 目标视图 9 张蓝色猫），每张按 13×13 网格采样为纯色 `rect`（跳过近白格，共 881 个 rect）。
  - 底部圆角蓝框（`#94c5d7`）：黑板/教师/学士帽图标（`rect`+`circle`+`path`+`line`+`poly`）、两行问句、橙色 `- No`、悲伤表情（`circle`+`path`）。
  - 标题 `(a) L4GM`。
- **右面板（Ours）**：
  - 顶部灰框 `Solution: Progressive Texture Infilling`（regular 14.2，非 bold）。
  - 黄色大圆角框（`#fcdb6a`）：说明文字（`Can we` + 橙色 `progressively` + `infill the 3D asset ...`，按参考宽度 `scale_x` 校准）。
  - 白色内框：5 张渐进猫图（8×8/11×11 网格，共 281 个 rect）、2 个黑底白剪影框（`rect`+白色 `path`）、5 个黄色箭头（`def yarrow` 宏）、2 个相机 + 2 个画笔图标（`def cam` / `def brush` 宏）。
  - 图例条（`#ffecba`）：相机图标 + `Rotate Camera`、画笔图标 + `Infill Unseen Regions`。
  - `Challenges & Solutions` 灰框（regular 14）。
  - 3 张黄色挑战卡（x=392..688 / 689..959 / 532..808）：左上角橙色描边数字徽章（`circle`+`text`，r=17.5）、三行说明文字（`scale_x=0.93–0.96`）、Track（地图路线+定位针+文档）/ Inpaint（调色板+画笔）/ Resplat（墨迹飞溅）图标、橙色标签 `Track` / `Inpaint` / `Resplat`。
  - 标题 `(b) Ours`。

## 3. 残余热点与原因

按 32×32 块与区域分解（SSIM map，总损失 0.1934）：

| 区域 | 面积占比 | 区域 SSIM | 损失贡献 | 主要原因 |
| --- | --- | --- | --- | --- |
| 照片（17 张猫图） | 12.7% | 0.705 | 0.0375 | 纯色 rect 网格无法还原毛发/碗的连续纹理；加密网格受 1500 rect 审计线约束 |
| 文字（全部文本） | 15.3% | 0.591 | 0.0627 | 参考为 JPEG 软边 + 略窄字体（已用 `scale_x` 对齐宽度、基线误差 ≤1px）；清晰矢量字形与 JPEG 栅格化存在结构性差异 |
| 剪影（2 个黑底白猫） | 0.9% | 0.221 | 0.0067 | 参考是细白轮廓 + 局部白块，`path` 近似难以逐像素重合 |
| 图标（相机/画笔/调色板/墨迹/地图/教师） | 4.9% | 0.589 | 0.0200 | 小尺寸手绘图标（20–45px）形状细节多；已用宏/路径近似 |
| 其余（面板/框/箭头/圆徽章/图例/边线） | 66.3% | 0.900 | 0.0665 | 主要是面板与框边缘的「清晰矢量 vs JPEG 软边」过渡带；平涂区 SSIM 0.98–1.00 |

**Oracle 上限实验**：把照片、文字、剪影、图标四类区域直接替换为参考像素后，整图 SSIM 仅 **0.9343**；剩余 0.066 损失来自面板/框/边线的软硬边差异。也就是说，即使内容区完美，本图在当前清晰矢量渲染下也仅略高于 0.90；而干净矢量文字（区域 SSIM 0.59）与纯色网格照片（0.70）决定了实际可达上限约 0.80–0.83。`ssim_soft=0.885` 进一步说明差距主要是边缘软硬，而非结构错位（IoU 0.963、MAE 0.0375 均已过门）。

Top 热点（verify 映射）：
- `(800,96)` / `(800,144)`：sil2 剪影与白框边缘；
- `(592,144)`：白框底边/图例条上沿；
- `(592,320)`：card1 左上圆角与数字徽章；
- `(896,320)` / `(912,304)`：Inpaint 调色板/画笔图标。

## 4. 引擎 gap 清单

1. **参考字体比 Arial 窄 5–8%，且 `scale_x` 仅 SVG 生效**
   - 证据：右面板 `How to identify the unseen` 参考宽 154px，Arial 14 为 165.2px（需 `scale_x=0.932`）；`Solution: Progressive Texture Infilling` 参考宽 234px，Arial 14 regular 为 231.4px（说明参考是 regular 而非 bold）。
   - 建议：保留 `text scale_x=`（已足够对齐 SVG 复刻）；若后续要 PPTX 也一致，可把 `scale_x` 映射为 PPTX 的 `normAutofit`/字符间距，或在文档中明确其 SVG-only 限制。无需新增原子。
2. **`probe.mjs` 不报告字重（bold/regular）**
   - 证据：`Solution: ...` 与 `Challenges & Solutions` 在低分辨率下看似 bold，实测宽度匹配 Arial regular 14；首版按 bold 渲染导致宽度多 10%、SSIM 明显下降。
   - 建议：`probe` 的 `textLines` 增加 `weightHint`（按笔画宽度/墨量估计 regular|bold），或提供 `--text-detail` 输出。属于 QA 能力，不是图元。
3. **相机/画笔/调色板/墨迹/地图路线/教师等小图标无内置 `icon kind`**
   - 证据：P03 使用相机 ×3（序列 2 + 图例 1）、画笔 ×3、调色板 ×1、墨迹 ×1、地图路线 ×1、教师/黑板 ×1；目前用 `def cam` / `def brush` 宏与 `path` 组合。
   - 建议：按粒度原则（≥2 张图重复才沉淀），`camera`（带旋转轨道）与 `brush` 在 pipeline/teaser 图中常见，可考虑加入 `icon kind=camera|brush`；`palette`/`splat`/`map_route`/`teacher` 目前仅本图出现，保持局部宏即可。
4. **黑底白剪影（mask thumbnail）无专用图元**
   - 证据：sil1/sil2 为 48×49 黑框内白色猫轮廓 + 白块，区域 SSIM 仅 0.22–0.25；用 `rect` + 白色 `path` 近似。
   - 建议：不新增原子（一次性内容）；若后续多图出现「mask/剪影缩略图」，可考虑 `icon kind=mask` 或 `silhouette` 宏。
5. **照片区域缺少紧凑的网格写法**
   - 证据：17 张猫图展开为 1162 行 `rect`（总 rect 1189，接近 1500 审计线）；手写/维护成本高，且无法在不触发 `mosaic_suspect` 的前提下继续加密。
   - 建议：不引入 `mosaic`/`thumb` 位图后门（手册已明确排除）；可考虑在宏层提供 `def photogrid` 之类的展开宏（仍是纯色 `rect`，不新增原子），或允许 `rect` 网格用紧凑内联色表书写，降低源码体积。
6. **`verify --strict` 的 geometry 检查对「参考图本身的低对比/有意重叠」误报**
   - 证据：`[FAIL] geometry: overlap=4 contrast=2.14`。4 处 overlap 是数字徽章 `circle` 有意压在卡片左上角；contrast=2.14 是参考图本身的橙色标签 `#a05a00` 在黄色 `#fddc6b` 上（参考图即如此）。
   - 建议：给元素增加 `overlap_ok=1` / `contrast_ok=1`（或 `geometry_ignore=overlap,contrast`）属性，让严格复刻在保持参考忠实度的同时不被咨询项拦截；或在 `verify` 中把复刻模式的 geometry 降级为 advisory（与当前 exit 0 行为一致，但输出更清晰）。
7. **SSIM 门禁对「JPEG 参考 + 清晰矢量」的结构性折损（本图未过的主因）**
   - 证据：oracle（内容区全替换为参考）SSIM 0.9343；实际 0.8034，`ssim_soft=0.8851`；文字区 SSIM 0.591、照片区 0.705。IoU 0.963、MAE 0.0375、结构门均通过。
   - 建议：**不调整阈值**；继续用 `ssim_soft` 与 oracle 上限作为诊断字段（手册已记录 P01/P02/S02 同类现象）。若未来要区分「结构对齐」与「边缘软硬」，可考虑在 benchmark 报告中并列展示 `ssim_soft` 与 oracle 上限，但门禁仍以原始 SSIM 为准。

## 5. 结论

- `verify --fast --strict`：**通过**（meanAbs 10.05、inkIoU 0.779）。
- benchmark：**未过 pixel_gate**，仅 SSIM 0.8034 < 0.90；IoU 0.9634、MAE 0.0375、结构门（text 33 / geom 1251 / image 0）均通过，`mosaic_suspect=false`。
- 差距原因已量化：主要是 JPEG 参考与清晰矢量在文字/照片/小图标上的边缘软硬差异（oracle 上限 0.934，内容区损失 0.127），不是结构错位；未伪造指标、未下调阈值。
