# S03（teaser，1185×583）语义手画复刻报告

参考图：`benchmark/originals/S03.jpg`（1185×583，ICML 2025 teaser：M2PDE 组合多物理/多组分 PDE 模拟，四面板 + 热图堆叠 + 三角晶格 + 三叶瓣结构）。
候选：`benchmark/candidates/S03_hand.sema`（纯 `.sema` 原生图元手写，无位图、无 `image`/`asset`/`photo`/`src=`；1657 行，1486 个 `rect`）。

## 1. 最终指标

| 检查 | 结果 |
| --- | --- |
| `verify.mjs --fast --strict` | **PASS**：`meanAbs=11.73`（≤14）、`inkIoU=0.771`（≥0.45）、`diffInk=44584`；residual `missing=17.2% extra=23.5% inkTone=44.7% bgTone=3.2% shade=11.4%` |
| `verify` geometry 行 | `overlap=1`（advisory，仅 `--geometry` 才作为门禁）；`contrast=4.72` 通过；`crossings` advisory |
| `python scripts/benchmark_handdrawn.py` | **`pixel_gate: false`**，`status: pixel_gate_failed` |
| benchmark 指标 | `SSIM=0.8122`（门 ≥0.90，**未过**）、`foreground_iou=0.8474`（门 ≥0.85，**差 0.0026**）、`MAE=0.0440`（门 ≤0.05，**通过**）、`ssim_soft=0.8633`（诊断） |
| 结构门 | `structure_gate: true`；`mosaic_suspect: false`（rect=1487 ≤ 1500）；SVG 计数：`text=211, path=49, rect=1487, ellipse=0, polygon=2, polyline=0, line=0, image=0, g=33` |

**结论（如实）**：`verify --fast --strict` 通过；benchmark 像素门**未通过**（SSIM 0.8122 < 0.90，IoU 0.8474 < 0.85，MAE 0.0440 达标）。按规则未导出 `docs/validation/hand_drawn/S03.svg`。

## 2. 画了什么（元素清单 / 结构）

按参考图像素坐标显式定位（`canvas w=1185 h=583 bg=#ffffff`），全部为原生图元：

- **四个面板边框**（`rect` 细线 `stroke=#2f5597`/`#333`，按参考实测边界定位）与面板标题：
  - 左上 `Compose to predict larger structure`、右上 `Compose to predict coupled solution`、左下 `Compose to predict larger structure V`、右下 `Compose to predict coupled solution`（`text`，按参考实测字宽校准字号）。
- **左上/左下公式**（`math`）：`θ ← θ + ∇_θ ‖ε_s − ε_θ(z_{i,s}, S, z_{≠i}^{assume})‖` 与 `θ ← θ + ∇_θ ‖ε_s − ε_θ(z_{v_i,s}, S, z_{∂v_i})‖`，位置/字号按参考 bbox 校准（候选 bbox 76–373 vs 参考 76–372）。
- **右上/右下公式**（`math`）：`∇_{z_i} E(z_1, ..., z_n) = ∇_{z_i} E_θ(z_i|z_{≠i})` 与 `∇_{z_{v_i}} E(z_{v_i}, z_{∂z_{v_i}}, z_{v_{i0}}) = ∇_{z_{v_i}} E_θ(z_{v_i}|z_{∂z_{v_i}})`。
- **M2PDE 模块 ×2**（右上小框 + 右下大框）：外框圆角 `rect`（`#d9e3f6` 填充、`#2f5597` 描边）、内部 4 个蓝色小框（`#4472c4`）+ 中心 `ε_θ` 框 + 白色数学标签（`{z_{v_{i,s-1}}}` 等）+ 蓝色箭头 `path`（`arrow=end`）+ 下方 `M2PDE` 文字。
- **热图堆叠**（右上，`x≈940–1160, y≈60–260`）：参考为栅格热图（5 层 h1–h5 的伪彩热图 + 色条）。按路线允许的「照片/栅格区域逐格采样纯色 rect 网格」近似：h1/h2 用 6 px 网格、h3/h4/h5 用 5 px 网格，颜色逐格取自参考图；共约 1100 个 `rect`（占 rect 总数的大部分）。无位图嵌入。
- **三角晶格**（右下，`x≈923–1150, y≈372–541`）：青绿三角底 `path`（`#a8d0c8`）+ 8 行 1..8 个白色圆环（`circle r=8.5 sw=4.2 stroke=#3a1a7a`）+ 行间绿色圆点（`circle r=5.0 fill=#5aaf96`）。
- **三叶瓣结构**（左下，`x≈465–690, y≈350–555`）：3 个青色叶瓣 `path`（`#4cbab2`）+ 1 个黄色叶瓣 `path`（`#c2c238`）+ 4 个白色圆孔（`circle r=31.5`）+ 数学标签 `z_{∂v_1}`、`z_{∂v_2}`、`z_{∂v_3}`、`z_v`。
- **图例框 ×2**（`rect` 细线 `stroke=#c49a6c`）：左上 `individual component`（黄 `#e6e600`）/ `surrounding components`（青 `#00e5e5`）色块 + 文字；右下同结构（`x=601 y=341 w=169.5 h=38.5`）。
- **蓝色/青色流程框与箭头**：左下 `V' < V`、`(z_{v_i}, z_{∂v_i})` 蓝框（`#4472c4`）、`Numerical solver` 灰条 + 三角、青色公式框（`#a8e9e3`）、连接箭头 `path`；底部 `Learn E_θ(z_{v_i}|z_{∂v_i}) from smaller structure V' < V` 公式。

## 3. 仍不匹配的区域（热点坐标 + 原因）

`verify` 残余热点：`(576,496)`、`(560,496)` → 三叶瓣（L1556/L9）；`(1088,480)`、`(1120,528)`、`(1104,496)`、`(992,416)` → 三角晶格（L1591/L1612/L9）。

分区域指标（参考 vs 候选，`candidate_fit.png` 计算）：

| 区域 | SSIM | MAE | 原因 |
| --- | --- | --- | --- |
| 左上面板 | 0.854 | 8.0 | 文字/公式字形栅格化差异（crisp 矢量 vs JPEG 软边）；`∇` 字形偏高 |
| 右上面板 | 0.842 | 8.7 | 同上 + 热图堆叠（0.759 / 13.2） |
| 左下面板 | 0.833 | 9.9 | 三叶瓣（0.679 / 18.3）+ 公式 `∇` 偏大 |
| 右下面板 | 0.733 | 18.1 | 三角晶格（0.677 / 28.6）+ M2PDE 下框（0.618 / 17.2） |
| 热图堆叠 | 0.759 | 13.2 | 参考是连续伪彩栅格 + JPEG 噪声，候选是 5–6 px 纯色网格，高频纹理无法逐像素一致 |
| 三角晶格 | 0.677 | 28.6 | 参考是紫/绿双色细环 + 网格纹理（purple 10.2%、green 5.4%、white 70.7%），候选为纯色圆环 + 青绿底 + 绿点（purple 24%、green 2.5%），颜色占比与纹理频率不匹配 |
| 三叶瓣 | 0.679 | 18.3 | 参考叶瓣是青→黄渐变 + 细密网格纹理，候选为纯色 `path` 近似；轮廓有 2–4 px 偏差 |
| M2PDE 上框 | 0.739 | 13.0 | 内部小框/箭头/文字位置基本对齐，差异来自字形与 JPEG 软边 |
| M2PDE 下框 | 0.618 | 17.2 | 内部 4 个小框 + 中心 `ε_θ` 框 + 箭头已按实测坐标对齐（外框 746–899 vs 参考 747–897），残差来自白色数学标签字形（`{z_{v_{i,s-1}}}` 等嵌套下标）与参考 JPEG 模糊 |

整体残差以**高频纹理/渐变区域**（热图、晶格、三叶瓣）和**数学公式字形**为主：参考图是 JPEG 压缩的栅格图，文字/公式边缘有 1–2 px 软边与色度噪声；候选是 crisp 矢量，`ssim_soft=0.8633` 明显高于 `ssim=0.8122`，说明结构基本对齐，差距主要是锐度/纹理与 JPEG 噪声，而非布局错位。

## 4. 引擎缺口（gap 清单）

1. **没有网格/纹理/渐变填充图元（晶格、三叶瓣、热图）**
   - 证据：`rect`/`path`/`circle` 的 `fill` 只支持纯色（`resolveColor`），无渐变、无图案/纹理填充。参考图的三角晶格是紫/绿双色细环 + 网格纹理，三叶瓣是青→黄渐变 + 细密网格，热图是连续伪彩栅格；候选只能用纯色 `path`/`circle` 近似（晶格/叶瓣局部 SSIM 仅 0.68），热图只能用 5–6 px 纯色 `rect` 网格（约 1100 个 rect，占 rect 总数 74%）。
   - 建议：给 `path`/`rect` 增加线性/径向渐变填充属性（如 `fill=#4cbab2->#c2c238 dir=down`），或新增原子 `gradient_fill`/`mesh` 图元；热图类栅格区域可提供 `heatgrid x y w h cols rows data=...` 原子（逐格采样纯色，避免手写上千个 `rect`）。

2. **`math` 的 `\nabla` 字形偏高、嵌套下标/上标偏小**
   - 证据：参考公式 `∇` 宽约 10 px、高约 14 px（Cambria Math），候选渲染的 `∇` 宽 17 px、高约 20 px；`z_{v_i}`、`z_{∂z_{v_i}}` 等嵌套下标在候选中明显小于参考（如右下公式参考 bbox 602–932 × 365–396，候选 660–934 × 365–393，宽度少约 56 px、高度少 3 px）。`\mathrm{...}` 与 `\{`/`\}` 也有渲染差异（`\{`/`\}` 在 SVG 中输出字面反斜杠，见 `layoutMathToken`）。
   - 建议：`math` 支持按符号覆盖字号/缩放（如 `\nabla` 用 0.75× 字号），或改用与参考一致的数学字体度量；修复 `\{`/`\}` 转义。

3. **`text` 的 `scale_x` 仅 SVG 生效、`rect` 默认 `rx`/`stroke` 行为**
   - 证据：为匹配参考字宽，候选对部分 `text` 使用 `scale_x` 微调，但该属性只在 SVG 输出生效，PPTX 导出会丢失；`rect` 未显式给 `rx`/`stroke` 时默认带圆角/描边，候选全部显式写 `rx=0 stroke=none` 规避。
   - 建议：把 `scale_x` 纳入 PPTX 文本度量（或提供 `text width=` 自动缩放），并让 `rect` 默认 `rx=0 stroke=none` 与文档一致。

4. **`polygon` 图元不存在**
   - 证据：`L1591: unknown primitive polygon`；三角底只能用 `path d="M..L..L..Z"` 写。
   - 建议：补 `polygon points="x,y ..."` 原子（或修正文档）。

5. **`arrow_size` 与 `line` 图元缺失**
   - 证据：箭头头部尺寸由 `sw` 固定（`markerWidth=6`），无法独立匹配参考箭头；`line` 在文档中列出但引擎无分支，直线/箭头只能用 `path`。
   - 建议：补 `line x1 y1 x2 y2 stroke sw arrow=end|both arrow_size=` 原子。

## 5. 复现命令

```bash
node skills/semagram-figure/scripts/verify.mjs benchmark/candidates/S03_hand.sema \
  --ref benchmark/originals/S03.jpg --outdir .tmp_verify --fast --strict
python scripts/benchmark_handdrawn.py
```
