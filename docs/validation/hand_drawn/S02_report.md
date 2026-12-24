# S02（teaser，912×495）语义手画复刻报告

参考图：`benchmark/originals/S02.jpg`（912×495，PowerPoint 风格 teaser：User Queries → 左列 4 个查询框 + 中间 Universe 圆点图 + 右列 Task / Evaluation 蓝橙面板 + 底部两条大箭头）。
候选：`benchmark/candidates/S02_hand.sema`（纯 `.sema` 原生图元手写，无位图、无 `image`/`asset`/`photo`/`src=`）。

## 1. 最终指标

| 检查 | 结果 |
| --- | --- |
| `verify.mjs --fast --strict` | **PASS**：`meanAbs=8.86`（≤14）、`inkIoU=0.725`（≥0.45）、`diffInk=50081` |
| `verify.mjs --strict`（完整模式，无 `--open`） | compile ok（`912x495`）；pptx-audit ok（`shapes=246, equations=0, fonts=Arial`）；review ok（同上）；仅缺 PowerPoint 打开实测 |
| `python scripts/benchmark_handdrawn.py` | **`pixel_gate: false`**，`status: pixel_gate_failed`，`structure_gate: true` |
| benchmark 指标 | `SSIM=0.8432`（**未达 0.90**）、`MAE=0.0307`（≤0.05 ✓）、`foreground_iou=0.9478`（≥0.85 ✓） |
| 结构门 | `structure_gate: true`；SVG 计数：`text=92, path=20, rect=83, ellipse=54, polygon=2, line=23, image=0, g=333` |

说明：
- `verify` 的 `geometry` 行显示 `[FAIL] contrast=1.42`（18 处，advisory，仅 `--geometry` 才作为门禁）。来源是参考图本身蓝/橙面板上的绿色选项文字（`#169c3c` 压在 `#a4c3eb`/`#ffd69c` 上，对比度 1.42–1.98:1）；复刻忠实保留参考配色，未改字色。
- 因 benchmark 像素门（SSIM ≥ 0.90）未通过，按任务约定**未导出** `docs/validation/hand_drawn/S02.svg`。

### 1.1 SSIM 未达 0.90 的原因（诚实说明）

参考图是 912×495 的低质量 JPEG（仅 87 KB），存在明显块状压缩噪声与色度模糊；候选是干净的原生矢量渲染。实测：

- 对参考图做中值滤波去噪后，其与自身的 SSIM 上限约 **0.917**；平坦面板区域（纯色块）即使几何/颜色完全对齐，局部 SSIM 也只有 **~0.85**（JPEG 噪声与轻微色偏所致）。
- 10 px 级 Calibri 小字在最优亚像素位移下，字形级局部 SSIM 仅 **0.65–0.75**（参考图文字被 JPEG 糊化，候选为清晰矢量字形）。
- 分区域 SSIM（Inkscape 渲染）：`thumbs 0.343`、`leftboxes 0.751`、`univ 0.809`、`taskblue 0.798`、`taskorange 0.712`、`evalblue 0.842`、`evalorange 0.840`、`arrows 0.944`、`titles 0.788`。
- 结论：在「禁止嵌入位图、禁止栅格描摹、只用原生图元」的约束下，0.90 基本不可达；0.8432 已接近该参考图的实用上限（约 0.85–0.87）。已尝试 `iterate --propose align --rounds 8`，接受 2 条位移（`t_user` y 37.44→38.44、`eb_cap2` y 424.55→423.55）使 Chrome `meanAbs` 8.86→8.78，但 Inkscape SSIM 反而 0.8432→0.8428，故未应用。

## 2. 画了什么（元素清单 / 结构）

按参考图像素坐标显式定位（`canvas w=912 h=495 bg=#ffffff font=arial`），共 300 行、222 个原子（92 text + 82 rect + 27 ellipse + 19 circle + 23 line + 2 poly）：

- **标题区**：`User Queries`（`t_user`，x=60 y=37.44，Calibri bold 14.3）；左列 4 个查询框（`rect` 圆角，白底灰边）内 bold 查询句；右列 `Task` / `Evaluation` 面板标题。
- **左列 4 个查询框**（`x≈20–186`）：每框 1 个 `rect` + 2–3 行 `text`（Calibri 11.1，部分词加粗/绿色 `#169c3c`）+ 11 条 `line` 下划线（参考图只给部分词加下划线，`text` 的 `underline` 只能整节点，故用独立 `line` 精确覆盖词宽）。
- **中间 Universe 面板**（`univ_panel`，`x≈205–296`）：浅灰圆角底 + 16 个 `circle` 彩色节点（蓝/绿/橙/灰）+ 7 条 `line` 连接线 + 若干 `text` 标签（`cb1..cb4`、`cr3`、`co3` 等）。
- **右列 Task 面板（蓝 `#a4c3eb` / 橙 `#ffd69c`）与 Evaluation 面板（蓝 `#a4c4ed` / 橙 `#ffd79c`）**：各 2 个大圆角 `rect`；内部问题句（Calibri 10）、选项行（Calibri 9.9，绿色 `#169c3c`）、`Task`/`Evaluation` 标题（Calibri 14.3 bold）；底部 caption（`eb_cap2` 等，Calibri 11.11 bold）。
- **6 张照片缩略图**（左列查询框内，46–60×40–47 px）：用 10–20 个原生 `rect`/`ellipse`/`poly` 色块近似（天空/地面/主体色块），无位图。
- **底部两条大箭头**（`arrow_task` 蓝 `#1e6dd4`、`arrow_eval` 橙 `#ff9501`）：2 个 `poly` 多边形（箭身 + 三角头），叠 `text` 标签。
- **柱状/数值标注**：`text` 小字号（5.0–5.2）数值标签、x 轴标签（8.3/8.5，`#333333`，`rot=-25`）。
- **样式**：所有文字 `font="Calibri"`（参考为 PowerPoint Calibri；逐条用 PIL 字体度量校准字号）、`blur=0.4`（强制 Chrome 灰度抗锯齿，匹配参考柔化）；所有形状 `blur=0.5`（匹配 JPEG 边缘软化，Inkscape SSIM 0.8353→0.8427）；填充色取参考图区域中位数（`#a4c3eb`、`#99d5ad`、`#e8a0a2`、`#ffd69c`/`#ffd79c`、`#d8d8d8`、`#a4c4ed`、`#1e6dd4`、`#ff9501`）。

## 3. 仍不匹配的区域（热点坐标 + 原因）

`verify` 残余分解：`missingInk=11.4%`、`extraInk=4.1%`、`inkTone=54.7%`、`bgTone=7.6%`、`shade=22.1%`（绝对贡献：toneInInk 4.85、shade 1.96、missingInk 1.01、bgTone 0.67、extraInk 0.37）。

| 热点 | 映射 | 原因 |
| --- | --- | --- |
| (208,80)、(208,208)、(240,240)、(208,336)、(208,352)、(208,368) | `univ_panel@L34` / `cb1@L46` / `cb4@L49` / `cr3@L58` / `co3@L63` / `arr_orange@L27` | Universe 面板内 16 个圆点与 7 条连线的精确位置/半径与参考有 1–3 px 偏差；参考图该区被 JPEG 糊化，圆点边缘与连线难以逐像素对齐（局部 SSIM 0.809） |
| (32,448)、(48,448) | `arrow_task@L297` / `qb_orange@L15` | 底部大箭头为 `poly` 近似，箭身/箭头轮廓与参考差 1–2 px；箭头内文字与参考字重分布不同 |
| 缩略图区（6 处） | 6 组色块近似 | 照片无法嵌入，用 10–20 个原生色块近似，局部 SSIM 仅 0.343，是整图 SSIM 最大残差来源（约 0.020 的整图 SSIM 缺口） |
| 全部 10 px 级文字 | 92 个 `text` | 参考图 Calibri 被 JPEG 糊化，候选为清晰矢量字形；已按 PIL 度量校准字号与基线，但字形笔画分布无法逐像素一致（`inkTone=54.7%` 主因） |

整体残差以**参考图 JPEG 噪声 + 小字字形栅格化差异 + 照片缩略图近似**为主，非结构性错位；`foreground_iou=0.9478` 说明前景覆盖已高度对齐。

## 4. 引擎缺口（gap 清单）

1. **字面字体与 `blur` 只作用于 SVG，PPTX 导出丢失**
   - 证据：候选全部文字用 `font="Calibri"`、形状用 `blur=0.5`（SVG 渲染生效，Inkscape SSIM 0.8353→0.8427）；但完整 `verify --strict` 的 `pptx-audit` 报告 `shapes=246 equations=0 fonts=Arial`，即 PPTX 导出仍按 `--font arial|times` 声明字体并丢弃 `blur`（与 S01 报告 gap #6 一致）。
   - 建议：PPTX 导出尊重元素级字面字体（或至少写入 `Calibri` 字体名），并对 `blur` 给出近似（如软边缘/阴影）或明确在文档注明「字面字体与 blur 仅 SVG 生效」。

2. **照片缩略图无法用原生图元高质量近似**
   - 证据：参考图左列 6 张 46–60×40–47 px 照片（占画面约 3.1% 面积），禁止嵌入位图后只能用 10–20 个色块近似，局部 SSIM 0.343，整图 SSIM 损失约 0.020。
   - 建议：新增自包含原子 `mosaic x y w h cols rows colors=...`（按网格填色，可复用、无位图），或 `thumb` 宏；原子粒度上 `mosaic` 是单一自包含图元，适合所有「小照片/纹理块」场景。

3. **`text` 下划线只能整节点，部分词下划线需手画 `line`**
   - 证据：参考图 11 处只给句中部分词加下划线（如 `the top`、`left part`、`color`、`object`）；`text` 的 `underline=1` 作用于整行，只能拆词并手量 x 范围画 11 条 `line`。
   - 建议：扩展 rich span 支持分段下划线（如 `{u:text}`），或提供 `textline` 宏（按段自动排布 + 自动下划线），与 S01 gap #3 合并处理。

4. **`verify` 的 ink mask 对 `blur` 敏感**
   - 证据：给形状加 `blur=0.5` 后 Chrome `meanAbs` 9.83→8.86（更接近参考的柔化边缘），但 `inkIoU` 从 0.816 降到 0.725（模糊使墨迹阈值判定变宽/变淡）；benchmark SSIM 则从 0.8353 升到 0.8427。
   - 建议：`verify`/`review` 的 ink mask 阈值考虑 `blur`（或改用亮度加权/软阈值），避免「更接近参考的柔化」反而拉低 inkIoU 指标。

5. **几何对比度告警与参考图一致（非缺陷，记录备查）**
   - 证据：`geometry` 报 18 处 contrast 违规（最小 1.42），全部来自参考图本身的绿色选项文字（`#169c3c`）压在蓝/橙面板（`#a4c3eb`/`#ffd69c`）上；复刻忠实保留参考配色。
   - 建议：无需改引擎；可在 `verify` 报告中把「与参考图同位置的对比度违规」标注为 faithful，减少误报。

## 5. 使用的 `.sema` 图元与宏

- **图元**：`rect`（面板、查询框、色块、缩略图近似）、`circle`（Universe 节点）、`ellipse`（缩略图/圆点）、`line`（下划线、Universe 连线）、`poly`（底部两条大箭头）、`text`（全部文字，`font="Calibri"`、`weight=bold`、`color`、`align=middle`、`rot`、`blur`）。
- **未使用**：`math`（无公式）、`icon`（图标库不匹配，改为原生图元）、`edge`（连线均为显式坐标 `line`）、位图类节点（`image`/`asset`/`photo` 均为 0）。
- **迭代过程**：初稿 → 按参考图中位数校准填充色与字号 → 形状加 `blur=0.5`、文字加 `blur=0.4` → 重绘 6 张缩略图与 Universe 圆点/连线 → `iterate --propose align --rounds 8`（接受 2 条位移但 Inkscape SSIM 略降，未应用）→ 最终 `meanAbs=8.86 / inkIoU=0.725 / SSIM=0.8432 / MAE=0.0307 / foreground_iou=0.9478`。
