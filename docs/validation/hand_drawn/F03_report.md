# F03 手画复刻报告（framework，956×486）

## 1. 最终指标

| 门禁 | 指标 | 结果 | 阈值 | 判定 |
| --- | --- | --- | --- | --- |
| `verify --fast --strict` | meanAbs | **25.99** | ≤ 14 | FAIL |
| `verify --fast --strict` | inkIoU | **0.415** | ≥ 0.45 | FAIL |
| `verify --fast --strict` | diffInk | 69148 | — | — |
| `verify` 残差分解 | missing / extra / inkTone / bgTone / shade | 33.6% / 28.6% / 26.0% / 2.9% / 8.9% | — | — |
| benchmark vector 门 | SSIM | **0.5375** | ≥ 0.90 | FAIL |
| benchmark vector 门 | foreground IoU | **0.6496** | ≥ 0.85 | FAIL |
| benchmark vector 门 | MAE | **0.0993** | ≤ 0.05 | FAIL |
| benchmark 结构门 | text / 几何 / 位图 | 75 / 431 / 0 | text ≥ 3、几何 ≥ 10、无位图 | PASS |
| benchmark `pixel_gate` | 综合 | **false** | 全过 | FAIL |

- 编译：`compile ok`，956×486，SVG 结构计数 text=75、path=138、rect=156、ellipse=76、circle=137、line=61、image=0。
- 未过门，因此**未导出** `docs/validation/hand_drawn/F03.svg`。
- 迭代记录：初稿 meanAbs 30.81 / inkIoU 0.304 → 字体与布局校准 26.39 / 0.395 → 图标/学生/气泡加密 26.52 / 0.408 → 文本 `blur=0.4` 26.28 / 0.410 → `iterate --propose align` 6 轮（6/6 接受）25.99 / 0.415。

## 2. 画了什么

全部为 `.sema` 原生图元手写（无位图、无导入），坐标由 `probe.mjs` + 局部放大裁切量得：

- **三个顶层面板**：左上蓝色 `#e2f3ff`（Domain-Aware Retrieval Mechanism）、中上绿色 `#ecf8ec`（Adaptive Retrieved Context Selection）、右侧偏好流水线（Constructed Preference Pairs → Preference Data → Preference Fine-Tuning → Stronger Med-LVLM）。
- **三个底部虚线面板**：左下黄色虚线（RAG-Based Preference Fine-Tuning，标题在虚线框上方）、中下绿色虚线（Cannot Solve Problems by Self）、右下红色虚线（Avoid Interference from Incorrect Homework）。
- **可复用宏**（`def/use`）：`xray` / `xray_s` / `xray_gt`（胸片缩略图）、`quilt`（病理缩略图）、`robot` / `robot_s`（Med-LVLM 机器人）、`retriever` / `retriever_r`（放大镜检索器）、`check` / `cross` / `angry` / `angry_s` / `trophy` / `doc` / `pencil` / `spine` / `micro` / `question` / `thumbs` / `db` / `cycle` / `muscle`、`students` / `students_s`（两个学生伏案插图）。
- **文字**：标题与四句大号说明用 `font="Comic Sans MS"`（与参考图的圆体字形和字宽吻合，如标题 1 参考宽 235 px、渲染宽 231 px）；面板内标签、卡片标签、气泡文字用 Arial；全部文本加 `blur=0.4` 匹配 JPEG 软边。
- **六张迷你卡片**：Original/Unrelated Image → Med-LVLM → check/cross，含 RAG 检索器与回环箭头、奖杯/愤怒表情，按参考逐张定位（含卡片 5/6 的 RAG 变体）。

## 3. 残余热点与原因

`verify` 残余热点集中在插图与文字笔画：

- `(448,240)`、`(416,240)`、`(64,256)`：三处学生伏案插图。参考是带阴影/描边的卡通位图（前景占比 53%–68%），手画用圆/矩形/路径近似，前景占比仅 41%，形状与明暗无法逐像素重合。
- `(528,272)`、`(528,160)`、`(336,160)`：迷你卡片 RAG 放大镜、面板 2 文档堆、面板 1 检索器图标，参考图标有渐变与高光，手画为纯色几何。
- 文字区域：参考使用等宽感圆体（Comic Sans 风格但字距更均匀），本机仅有 Comic Sans MS；字形与笔画粗细差异使文字区 ink IoU 仅 0.2–0.4，是 `inkTone`（26%）与 `missing/extra` 的主要来源。
- 参考图整体 `inkRatio=0.549`（密集彩色插图），背景为 `#fdfdf7` 而画布要求 `#ffffff`（`bgTone` 2.9% 的一部分）。

## 4. 引擎 gap 清单

1. **等宽圆体字体缺失**：参考标题/说明文字是等宽感圆体（Comic Sans 字形 + 均匀字距），本机只有比例字宽 `Comic Sans MS`，导致文字宽度与字形无法同时对齐。
   - 证据：标题 1 参考宽 235 px、Comic Sans 14 宽 233 px 但逐字位置偏移，文字区 ink IoU 0.25。
   - 建议：不新增图元；在文档中记录「复刻圆体参考图优先 `font="Comic Sans MS"` + 可选 `letter_spacing` 校准」，或允许 `text` 指定 `font-stretch`/等宽变体回退列表。
2. **插图类位图无法用有限图元精确复刻**：学生、机器人、胸片、图标等带渐变/阴影的卡通插图，手画近似后前景 IoU 仅 0.45–0.60。
   - 证据：三处学生区 `refFg=0.53–0.68` vs `candFg=0.41`；六张卡片 IoU 0.47–0.59。
   - 建议：符合原子粒度原则的自包含图标可沉淀为 `icon kind=…`（如 `student_desk`、`xray`、`trophy`、`angry_face`、`magnifier`），但需在 ≥2 张图重复出现再入库；本图仅作为候选记录，不新增图元。
3. **`rect`/`path` 无内阴影/高光**：参考图标与卡片有柔和渐变与高光，当前只有 `rect fill=c0->c1` 线性渐变与 `blur`。
   - 证据：机器人机身、奖杯、数据库图标的高光无法表达。
   - 建议：保持现状（非阻塞）；如需可给 `ellipse`/`rect` 增加径向渐变填充。
4. **`iterate --propose align` 对宏内文本收益有限**：宏内文本坐标是 `${x}` 占位符，`shift` 只能改宏默认值或 `use` 参数，6 轮仅降 0.29 meanAbs。
   - 证据：`iterate` 报告 44 条 align 提案、6/6 接受、26.28 → 25.99。
   - 建议：与 ATOM_CATALOG 已知缺口 #5 一致，可让 `iterate` 对 `use` 行生成参数级 shift 提案。

## 5. 结论

F03 是密集彩色插图型 framework 图，手画复刻在结构、文字内容、配色与布局上已与参考一致（结构门通过：text 75、几何 431、无位图），但像素门与 benchmark vector 门（SSIM 0.5375 / IoU 0.6496 / MAE 0.0993）均未达到阈值；主要差距来自参考图的卡通插图细节与圆体字形，而非布局或内容缺失。按诚实原则如实记录，未下调任何阈值、未嵌入位图。
