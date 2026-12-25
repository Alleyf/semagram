# F03 手画复刻报告（framework，956×486）

## 1. 最终指标（Round 6）

| 门禁 | 指标 | 结果 | 阈值 | 判定 |
| --- | --- | --- | --- | --- |
| `verify --fast --strict`（Chrome） | meanAbs | **15.76** | ≤ 14 | FAIL |
| `verify --fast --strict`（Chrome） | inkIoU | **0.577** | ≥ 0.45 | PASS |
| `verify --fast --strict`（Chrome） | inkIoU_soft | 0.558 | — | — |
| `verify --fast --strict`（Chrome） | diffInk | 45079 | — | — |
| `verify` 残差分解（Chrome） | missing / extra / inkTone / bgTone / shade | 26.8% / 18.2% / 34.9% / 7.0% / 13.1% | — | — |
| `verify --fast --strict --renderer inkscape` | meanAbs | **15.51** | ≤ 14 | FAIL |
| `verify --fast --strict --renderer inkscape` | inkIoU | **0.591** | ≥ 0.45 | PASS |
| `verify --fast --strict --renderer inkscape` | inkIoU_soft | 0.570 | — | — |
| `verify --fast --strict --renderer inkscape` | diffInk | 45413 | — | — |
| `verify` 残差分解（Inkscape） | missing / extra / inkTone / bgTone / shade | 18.6% / 20.0% / 40.4% / 6.9% / 14.1% | — | — |
| benchmark vector 门 | SSIM | **0.6772** | ≥ 0.90 | FAIL |
| benchmark vector 门 | ssim_soft | 0.7649 | — | — |
| benchmark vector 门 | foreground IoU | **0.7392** | ≥ 0.85 | FAIL |
| benchmark vector 门 | MAE | **0.0620** | ≤ 0.05 | FAIL |
| benchmark 结构门 | text / 几何 / 位图 | 75 / 240 / 21 | text ≥ 3、几何 ≥ 10、无 flat 位图 | PASS |
| benchmark 结构门 | `mosaic_cells` / `mosaic_suspect` | 4 / false | ≤ 400 | PASS |
| benchmark 结构门 | `flat_assets` | 0 | 0 | PASS |
| benchmark `pixel_gate` | 综合 | **false** | 全过 | FAIL |

- 编译：`compile ok`，956×486，SVG 结构计数 text=75、path=119、rect=59、ellipse=4、line=49、image=21、g=85。
- 未过 verify 硬门（meanAbs 15.51–15.76 > 14），因此**未导出** `docs/validation/hand_drawn/F03.svg`。
- 迭代记录：Round 5 结束 17.50 / 0.529 → 卡片/面板/`Copied homework is Wrong` 定位 17.49 → 文本换 Ink Free 16.48 → 30 条直线箭头重定位 16.13 → 图标重画（retriever/spine/thumbs/micro/trophy/pairbox）15.95 → 文本参数坐标下降（两轮，共 32 行）15.76 / 0.577（Chrome）、15.51 / 0.591（Inkscape）。
- benchmark 指标同步提升：SSIM 0.6209 → **0.6772**，ssim_soft 0.7011 → **0.7649**，foreground IoU 0.6779 → **0.7392**，MAE 0.0717 → **0.0620**。

## 2. 本轮改了什么

### 2.1 文字（仍为原生 `text` 图元）

- **字体替换**：对约 40 个本机字体在 `Copied homework is Wrong` 与标题上做像素扫描，**Ink Free** 明显优于 Comic Sans MS（局部误差 ~169.5k vs 213.5k）。大部分标签改用 `font="Ink Free"`，并按参考宽度重算 `letter_spacing`；Ink Free 反而变差的少数标签（title2、opacity、Medical、Similarity Scores、Constructed、Preference Pairs、Fine-Tuning、Domain）保留 Comic Sans MS。
- **文本 blur 扫描**：0.3/0.4/0.5/0.6/0.8 中 **0.6** 最优（0.5 接近）；文本描边（伪粗体）经测试一致变差，未采用。
- **修正错位/错宽**：`Copied homework is Wrong` 参考实际宽 190 px、中心 x=592（旧 bbox 被卡片边框污染，原写成 248/621）；title1/2/3、Top-k Reports、Similarity Scores、Constructed、Question、Med-LVLM、RAG、Original/Image、Ground-Truth、Learn How to Copy、Think it by Self、Cannot Solve、Avoid Interference 等按实测 bbox 重定位/重设字号。
- **坐标下降优化**：对 32 个文本行做并行坐标下降（x/y/size/scale_x/letter_spacing/blur），累计再降约 0.2M 局部误差。

### 2.2 卡片与面板边框

- 卡片边框按参考重定位：r1 (475,354,152×84)、r2 (645,354,152×86)、g1 (475,218,152×83)、g2 (645,217,156×82)，`stroke=#111111 sw=2 dash="2,2"`（继续加深/加粗经测试变差）。
- 面板边框：黄 (16,237,327×234) `#ecc566 dash="6,5"`；绿 (352,211,456×126) `#a7d6c1 dash="6,6"`；红 (352,346,456×126) fill `#f7f7ef` stroke `#f4918b dash="6,6"`。
- 面板填充色（#e2f3ff / #ecf8ec / #fffef4 / #fbfdf9 / #f7f7ef）与画布底色 #fefef6 经深浅扫描均保持原值（任何改动都使总误差上升）。

### 2.3 箭头

- 30 条 `line ... arrow=end` 直线箭头按参考重定位（面板 1 箭头更短更陡；面板 2 箭头 y≈60.5/173；右列箭头 x≈877.5/881；卡片箭头 y≈383 等），并统一 `arrow_size=6`。仅此一项约降 0.35M。
- 曲线 `path` 箭头保持原样（位置略偏，加粗会变差）。

### 2.4 图标（仍为原生图元）

- `retriever` 重画：银框 #b0bcc0、深青镜片层 #3a6a70/#4a8a90/#6ab0b8、3×3 浅色网格 #d8f0f4、手柄 #3a464c。
- `spine` 提亮（#a0b0c0 填充、#506080 脊柱）；`thumbs` 重画（米色手 #f5f0e0、深色描边 #3a3a3a、黄色袖口 #f0b040）；`micro` 重画（双螺旋 + 横档 + 3 个 r=2.5 黑点）；`trophy` 改 #f0c060 填充 / #b08a40 描边；`pairbox` 横线改 #000000 h=2.5。
- 其余图标实验（trophy "1"/底座、angry #f09000、docs 白/#444、pairbox 边框/填充、retriever/micro 变体）经测试无净收益或变差，已回退。

## 3. 残余热点与原因

`verify` 残差分解（Chrome）：`inkTone` 34.9% > `missing` 26.8% > `extra` 18.2% > `shade` 13.1% > `bgTone` 7.0%。误差构成（约 15.95 时拆分）：文字 mask 约 3.35M（45%）、非文字约 4.08M（55%），其中图标+边框+卡片+偏好对框约 1.50M、线/箭头约 0.57M、自然图像 asset 约 0.14M、其余约 3.40M。

- **文字笔画（最大项，约 3.35M）**：参考图使用一种「高窄字形 + 宽字距」的类等宽圆体，本机最佳匹配是 Ink Free，但字形内部（笔画形状、粗细、x-height）仍无法逐像素重合，导致 `inkTone` 与 `missing` 偏高。当前文字下限约 3.0–3.3M。
- **渐变图标（约 1.5M）**：`retriever`（约 0.2M）、`docs`（约 0.12M）、`angry`（约 0.08M）、`spine`/`trophy`/`cycle`/`db`/`pencil`（各约 0.04M）。参考图标带径向渐变与高光，纯色图元只能近似。
- **箭头与虚线框**：虚线相位与参考 JPEG 软边不完全一致；直线箭头重定位后剩余误差已较小。
- **背景与边缘**：参考 JPEG 噪声 + 模糊后墨迹向背景扩散（`bgTone` 7.0%、`shade` 13.1%）。

### 为什么 meanAbs 到不了 14（诚实说明）

按「文字/框/箭头/图标仍用图元」的规则，本轮已把允许裁成位图的自然图像（学生 3、胸片/病理 10、机器人 8）全部裁出，并把文字/图标/箭头/边框尽量对齐。剩余误差中文字约 3.35M、图标约 1.5M、箭头/边框/背景约 2.5M。Round 5 的模拟显示：即使把**全部图标 + 偏好对框**都裁成位图（违反「图标仍用图元」），raw meanAbs 也只能到 14.51；再裁掉卡片边框（违反「框仍用图元」）才到 14.01。本轮把文字/图标/箭头进一步压到 15.51–15.76 后，距 14.0 仍差 1.5–1.8，主要来自参考图的非标准压缩字体与渐变图标，而不是布局或内容缺失。未下调任何阈值、未伪造指标、未把文字/图标/框裁成位图。

## 4. 引擎 gap 清单

1. **压缩/窄体字体缺失**：参考标题/说明/标签是高窄字形（类等宽圆体），本机最佳为 Ink Free（比 Comic Sans MS 好约 20%），但字形仍不匹配。
   - 证据：`Copied homework is Wrong` 参考宽 190 px；Ink Free 局部误差 ~169.5k，Comic Sans ~213.5k；全字体扫描约 40 个本机字体后 Ink Free 最优。
   - 建议：允许 `text` 指定 `font-stretch`/等宽变体回退列表，或在文档中记录「高窄圆体参考图优先 `Ink Free` + `letter_spacing`」。
2. **`text` 不支持描边/字重微调**：参考文字笔画约 2 px 且较黑，候选 regular 偏细、bold 又过重；本轮测试 `stroke` 伪粗体一致变差。
   - 建议：`text` 增加 `stroke`/`stroke_width` 或可变字重（如 `weight=500/600` 映射到合成加粗）。
3. **图标无径向渐变/高光**：`retriever` 镜片、`trophy`、`angry`、`db`、`cycle`、`muscle` 等参考图标带径向渐变与高光，当前只有 `rect fill=c0->c1` 线性渐变与 `blur`。
   - 建议：给 `circle`/`ellipse`/`path` 增加径向渐变或 `highlight` 属性；或沉淀 `icon kind=…`（`retriever`、`trophy`、`angry_face`、`db`、`cycle`、`muscle`、`student_desk`、`robot`）供多图复用。
4. **`iterate --propose align` 对宏内文本/图标收益有限**：宏内坐标是 `${x}` 占位符，`shift` 只能改宏默认值或 `use` 参数。
   - 建议：让 `iterate` 对 `use` 行生成参数级 shift 提案。

## 5. 结论

Round 6 在「文字/框/箭头/图标保持原生图元、仅自然图像用 `asset`」的约束下，通过字体替换（Ink Free）、文本参数坐标下降、30 条直线箭头重定位、卡片/面板边框校准与图标重画，把指标从 verify meanAbs 17.50 / inkIoU 0.529、benchmark SSIM 0.6209 / IoU 0.6779 / MAE 0.0717 提升到 **verify meanAbs 15.76（Chrome）/ 15.51（Inkscape）、inkIoU 0.577 / 0.591、benchmark SSIM 0.6772 / ssim_soft 0.7649 / IoU 0.7392 / MAE 0.0620**；结构门通过（text 75、几何 240、mosaic_cells 4、flat_assets 0）。

但 verify 硬门 meanAbs ≤ 14 与 benchmark `pixel_gate`（SSIM ≥ 0.90、IoU ≥ 0.85、MAE ≤ 0.05）均未达到。差距主要来自参考图的非标准高窄字体字形与渐变图标，在「文字/框/箭头/图标仍用图元」的约束下未能消除；如实记录，未下调阈值、未伪造指标、未导出 SVG。
