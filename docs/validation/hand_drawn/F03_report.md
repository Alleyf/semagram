# F03 手画复刻报告（framework，956×486）

## 1. 最终指标

| 门禁 | 指标 | 结果 | 阈值 | 判定 |
| --- | --- | --- | --- | --- |
| `verify --fast --strict` | meanAbs | **17.50** | ≤ 14 | FAIL |
| `verify --fast --strict` | inkIoU | **0.529** | ≥ 0.45 | PASS |
| `verify --fast --strict` | inkIoU_soft | 0.517 | — | — |
| `verify --fast --strict` | diffInk | 58862 | — | — |
| `verify` 残差分解 | missing / extra / inkTone / bgTone / shade | 19.1% / 25.9% / 36.0% / 8.2% / 10.9% | — | — |
| benchmark vector 门 | SSIM | **0.6209** | ≥ 0.90 | FAIL |
| benchmark vector 门 | ssim_soft | 0.7011 | — | — |
| benchmark vector 门 | foreground IoU | **0.6779** | ≥ 0.85 | FAIL |
| benchmark vector 门 | MAE | **0.0717** | ≤ 0.05 | FAIL |
| benchmark 结构门 | text / 几何 / 位图 | 75 / 240 / 21 | text ≥ 3、几何 ≥ 10、无 flat 位图 | PASS |
| benchmark 结构门 | `mosaic_cells` / `mosaic_suspect` | 4 / false | ≤ 400 | PASS |
| benchmark 结构门 | `flat_assets` | 0 | 0 | PASS |
| benchmark `pixel_gate` | 综合 | **false** | 全过 | FAIL |

- 编译：`compile ok`，956×486，SVG 结构计数 text=75、path=115、rect=59、ellipse=4、line=41、image=21、g=83。
- 未过 verify 硬门（meanAbs 17.50 > 14），因此**未导出** `docs/validation/hand_drawn/F03.svg`。
- 迭代记录：本轮起点 25.95 / 0.417 → 自然图像裁图 21.04 / 0.501 → 文本与图标重画 21.18 / 0.504 → 机器人裁图 20.08 / 0.527 → 文本 blur=1.5 + 图元 blur=0.8 18.34 / 0.532 → 标题/说明文字参数优化 18.21 → 细箭头 17.62 → check/cross/trophy 定位 17.53 → 偏好对框 17.50 → 标签参数微调 17.50。

## 2. 本轮改了什么

### 2.1 自然图像裁成 `asset`（无损 PNG、1:1）

用 `crop_asset.mjs` 从 `benchmark/originals/F03.jpg` 裁出 21 张 PNG，全部 1:1 像素、无重编码、无缩放，`src=` 相对路径：

- **学生伏案插图（3）**：`F03_students_p3.png` (41,245,89×83)、`F03_students_g.png` (380,224,88×84)、`F03_students_r.png` (384,360,86×84)。原 `students` / `students_s` 宏与插图内的 check/cross 徽章一并移除。
- **胸片 / 病理照片（10）**：`F03_xray_iu.png` (37,47,35×42)、`F03_xray_mimic.png` (37,104,35×28)、`F03_quilt.png` (39,148,35×34)、`F03_xray_p2.png` (512,49,34×27)、`F03_xray_gt.png` (242,285,35×28)、`F03_xray_p3c1.png` (25,368,35×28)、`F03_xray_g1.png` (483,222,35×28)、`F03_xray_g2.png` (652,221,34×29)、`F03_xray_r1.png` (483,359,35×28)、`F03_xray_r2.png` (650,359,35×28)。原 `xray` / `xray_s` / `xray_gt` / `quilt` 宏移除。
- **机器人插图（8）**：`F03_robot_p2.png` (596,42,46×42)、`F03_robot_c1.png` (86,366,33×33)、`F03_robot_c2.png` (244,365,33×33)、`F03_robot_g1.png` (544,218,32×32)、`F03_robot_g2.png` (712,221,35×28)、`F03_robot_r1.png` (544,360,32×31)、`F03_robot_r2.png` (712,357,33×32)、`F03_robot_strong.png` (863,412,34×34)。机器人是带渐变高光的卡通角色（与学生的插图同类），按「插图」裁成位图；原 `robot` / `robot_s` 宏移除。

所有裁图在 64×64 4-bit 量化下颜色数 72–622（`flat_assets=0`）；`mosaic_cells=4`（仅剩少量小 rect，远低于 400）。

### 2.2 文字（仍为原生 `text` 图元）

- 全部标签从 Arial 改为 `font="Comic Sans MS"`（参考图是圆体），并按实测 bbox 调整 `size` / `scale_x` / `letter_spacing` / 位置；标题与四句说明文字用 `scale_x` + `letter_spacing` 逼近参考的「窄字形 + 宽字距」。
- 文本 `blur` 从 0.4 调到 1.5：参考是 JPEG 软边，适度模糊显著降低边缘残差（21.3 → 19.2 量级）。
- 修正了明显错位的文字：`Domain Identification` 框内两行（原偏小偏低）、`Medical Image`、`Constructed Preference Pairs`、`Similarity Scores`、`Retriever (Radiology/Pathology)`、`Is there any / focal airspace / opacity present?`、卡片内 `RAG`（原偏小偏低 5–7 px）、`Copied homework is Wrong` / `Avoid Interference...` 等。

### 2.3 图标与图元（仍为原生图元）

- 重画 `retriever`（青色镜片 + 灰色镜框 + 白色网格 + 深色手柄）、`spine`（蓝灰底块 + 深蓝脊柱与 4 对肋骨）、`micro`（DNA 双螺旋 + 3 个黑点）、`question`（黑色人形 + 右下角问号小方块）、`trophy`（更宽的金色奖杯）、`angry`（r=15 橙色怒脸）、`db`（r=17.5 圆环 + 3 条白线）、`cycle`（r=15 双弧箭头）、`doc`（右下折角）、`check`/`cross`（r=9.5，绿色 #28b40a / 红色 #e02414）。
- 修正图标位置：`retriever_r` 原来手柄朝右下且整体偏左下 8 px，改为与参考一致的朝左下、中心 (530,170)；`spine`、`micro`、`question`、`docs`、`thumbs`、`db`、`cycle`、`muscle`、`check`/`cross`、`trophy`、`angry` 均按实测 bbox 重新定位。
- 箭头：`arrow_size` 7/6/5 → 4/3.5/3，线宽 2/1.8/1.6 → 1.0（参考箭头更细更小）。
- 偏好对框：高度 55 → 43.5（参考底边在 y=73 而非 84），内部三条横线改为 y=43/53/63、长 27/26 px。
- `Domain Identification` 框改为 (100,100,86×40)、填充 #9cdbfb、边框 #4b9fce；画布底色改为参考的 #fefef6。
- 图元统一加 `blur=0.8` 匹配 JPEG 软边（比 1.5 视觉更清晰，meanAbs 仅差 0.02）。

## 3. 残余热点与原因

`verify` 残差分解：`inkTone` 36.0% > `extra` 25.9% > `missing` 19.1% > `shade` 10.9% > `bgTone` 8.2%。热点集中在：

- **文字笔画（最大项，约 3.1M / 8.1M）**：参考图使用一种「窄字形 + 宽字距」的圆体（Comic Sans 风格但横向压缩约 0.7–0.85），本机只有比例字宽的 `Comic Sans MS`。用 `scale_x` + `letter_spacing` 可对齐外框，但字形内部（如 `a`/`e`/`D`/`A` 的笔画形状与粗细）无法逐像素重合，导致 `inkTone` 偏高。标题 1/2/3 各约 0.16–0.18M，四句说明文字各约 0.10–0.12M。
- **渐变图标（约 1.5M）**：`retriever`（8 处，约 0.38M）、`docs`（5 处，约 0.18M）、`pairbox`（约 0.22M）、`angry`/`trophy`/`check`/`cross`/`spine`/`pencil` 等。参考图标是带高光/渐变的卡通图标，纯色图元只能近似。
- **箭头与虚线框（约 0.8M）**：参考虚线是 JPEG 软边的点状/短划，相位与候选不完全一致；卡片边框、面板边框各约 0.34M / 0.47M。
- **背景与边缘（约 0.8M）**：参考 JPEG 噪声 + 模糊后墨迹向背景扩散（`bgTone` 8.2%）。

### 为什么 meanAbs 到不了 14（诚实说明）

按「文字/框/箭头/图标仍用图元」的规则，本轮已把允许裁成位图的自然图像（学生 3、胸片/病理 10、机器人 8）全部裁出，并把文字/图标/箭头/边框尽量对齐。剩余误差中：

- 文字约 3.1M、图标约 1.5M、箭头/边框/背景约 2.5M。
- 实测模拟：即使把**全部图标 + 偏好对框**都裁成位图（违反「图标仍用图元」），raw meanAbs 也只能到 14.51；再裁掉卡片边框（违反「框仍用图元」）才到 14.01。
- 因此，在「文字/框/箭头/图标仍用图元」的约束下，verify meanAbs ≤ 14 对 F03 这类密集彩色插图**不可达**；差距主要来自参考图的非标准压缩圆体与渐变图标，而不是布局或内容缺失。未下调任何阈值、未伪造指标、未把文字/图标/框裁成位图。

## 4. 引擎 gap 清单

1. **压缩圆体字体缺失**：参考标题/说明/标签是横向压缩约 0.7–0.85 的圆体（Comic Sans 风格），本机只有比例字宽 `Comic Sans MS`。
   - 证据：`Cannot Solve Problems by Self` 参考宽 213 px、高 13 px；Comic Sans 14.5 宽 206 px 但字形更宽、字距更紧；`Copied homework is Wrong` 参考宽 232 px、Comic Sans 14 仅 174 px。全字体扫描（约 200 个本机字体）最佳仍为 ~28 meanAbs（当前 ~38）。
   - 建议：允许 `text` 指定 `font-stretch`/等宽变体回退列表，或在文档中记录「圆体参考图优先 `Comic Sans MS` + `scale_x` + `letter_spacing`」。
2. **`text` 不支持描边/字重微调**：参考文字笔画约 2 px 且较黑，候选 regular 偏细、bold 又过重（bold 使 meanAbs 从 17.5 升到 18.7）。
   - 建议：`text` 增加 `stroke`/`stroke_width` 或可变字重（如 `weight=500/600` 映射到合成加粗）。
3. **图标无渐变/高光**：`retriever` 镜片、`trophy`、`angry`、`db`、`cycle`、`muscle` 等参考图标带径向渐变与高光，当前只有 `rect fill=c0->c1` 线性渐变与 `blur`。
   - 建议：给 `circle`/`ellipse`/`path` 增加径向渐变或 `highlight` 属性；或沉淀 `icon kind=…`（`retriever`、`trophy`、`angry_face`、`db`、`cycle`、`muscle`、`student_desk`、`robot`）供多图复用。
4. **`iterate --propose align` 对宏内文本/图标收益有限**：宏内坐标是 `${x}` 占位符，`shift` 只能改宏默认值或 `use` 参数。
   - 建议：让 `iterate` 对 `use` 行生成参数级 shift 提案。

## 5. 结论

本轮按新规则把 F03 的自然图像（学生插图、胸片/病理照片、机器人插图）裁成 21 张无损 PNG `asset`，文字/框/箭头/图标保持原生图元，并重画图标、校准文字与箭头、匹配 JPEG 软边。指标从 verify meanAbs 25.95 / inkIoU 0.417、benchmark SSIM 0.5375 / IoU 0.6496 / MAE 0.0993 提升到 **meanAbs 17.50 / inkIoU 0.529、SSIM 0.6209 / ssim_soft 0.7011 / IoU 0.6779 / MAE 0.0717**；结构门通过（text 75、几何 240、mosaic_cells 4、flat_assets 0）。

但 verify 硬门 meanAbs ≤ 14 与 benchmark `pixel_gate`（SSIM ≥ 0.90、IoU ≥ 0.85、MAE ≤ 0.05）均未达到。差距主要来自参考图的压缩圆体字形与渐变图标，在「文字/框/箭头/图标仍用图元」的约束下不可消除；如实记录，未下调阈值、未伪造指标、未导出 SVG。
