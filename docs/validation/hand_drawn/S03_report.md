# S03（teaser，1185×583）语义手画复刻报告（round 6）

参考图：`benchmark/originals/S03.jpg`（1185×583，ICML 2025 teaser：M2PDE 组合多物理/多组分 PDE 模拟，四面板 + 热图堆叠 + 三角晶格 + 三叶瓣结构）。
候选：`benchmark/candidates/S03_hand.sema`（纯 `.sema` 原生图元手写，无位图、无 `image`/`asset`/`photo`/`src=`；376 行；热图堆叠用 6 个 `heatmap` 图元（1px 单元格，共 46762 个 `data-prim="heatmap"` rect），晶格用 85 个 `ellipse` 环 + 140 个 `circle` 绿点，三叶瓣用 4 个 `path` + 4 个白色 `circle`）。

## 1. 最终指标

| 检查 | 结果 |
| --- | --- |
| `verify.mjs --fast --strict` | **PASS**：`meanAbs=8.91`（≤14）、`inkIoU=0.84`（≥0.45）、`inkIoU_soft=0.831`、`diffInk=29438`；residual `missing=12% extra=15.1% inkTone=51.9% bgTone=4.4% shade=16.6%` |
| `verify` geometry 行 | `overlap=1`（advisory，仅 `--geometry` 才作为门禁）；`contrast=4.72` 通过；`crossings` advisory |
| `python scripts/benchmark_handdrawn.py` | **`pixel_gate: false`**，`status: pixel_gate_failed`（SSIM 未过） |
| benchmark 指标 | `SSIM=0.8668`（门 ≥0.90，**未过**，较上轮 0.8545 提升 +0.0123）、`foreground_iou=0.9001`（门 ≥0.85，**通过**）、`MAE=0.0320`（门 ≤0.05，**通过**）、`ssim_soft=0.9200`（诊断，**已过 0.90**） |
| 结构门 | **`structure_gate: true`**；`mosaic_cells=0`、`mosaic_suspect: false`、`flat_assets=0`；SVG 计数：`text=207, path=50, rect=46762, ellipse=170, polygon=2, polyline=0, line=0, image=0, g=40` |

**结论（如实）**：`verify --fast --strict` 通过；结构门通过；IoU 0.9001 与 MAE 0.0320 均过 benchmark 门；**SSIM 0.8668 仍低于 0.90，`pixel_gate` 未通过**。按规则未导出 `docs/validation/hand_drawn/S03.svg`。

## 2. 本轮改了什么（每项收益）

本轮只做局部精修，热图/晶格/三叶瓣保持上轮成果（晶格仅微调线宽/箭头）。所有收益为对应区域 SSIM（`candidate_fit.png` 计算）与整图 SSIM。

1. **数学公式：字号/下标比例/字重/间距重调**（L32、L59、L101、L127）
   - 左上公式：`script_scale=0.74`、size 19.9→19.2、y 223.5→224、`\|`→`||`（Times 无 U+2016，回退成单竖线；双竖线更接近参考 `‖`）、`S`→`\mathit{S}`；区域 0.6706 → **0.7340**（+0.063）。
   - 左下公式：`script_scale=0.74`、size 19.7→19.2、x 218.5→217、y 511.5→512、`z_{v_i,s}`→`z_{v_{i,s}}`（嵌套下标）、`||`、`\mathit{S}`；区域 0.6632 → **0.6958**（+0.033）。
   - 右上公式：`font="Cambria"`（有真斜体且 `∇` 正常，见 §5）、`\mathbf{\mathit{E}}` 粗斜体、`script_scale=0.74`、x 798→800.5、y 107.5→107；区域 0.5851 → **0.7001**（+0.115）。
   - 右下公式：`font="Cambria"`、`\mathit{E}`、`script_scale=0.64`、x 802.5→804、y 386.5→387；区域 0.2756 → **0.3365**（+0.061）。
2. **Learn 行：拆成 text + math + text，text 用 `blur=0.4` 拟合 JPEG 软边**（L33–L35、L102–L105）
   - 左上 `Learn ... from decoupled data`：去掉 bold（参考为常规字重），拆 3 段（text 17.6 / math 17.6 `script_scale=0.80` / text 17.6），x 22.3 / 67.2 / 144.2，y 273；区域 0.6578 → **0.8116**（+0.154）。
   - 左下 `Learn ... from smaller structure V' < V`：拆 4 段（text 17.8 / math 18.7 `script_scale=0.76` / text 17.8 / math 18.4），x 25 / 72.5 / 169 / 333，y 564；区域 0.5184 → **0.6524**（+0.134）。
3. **蓝框白字标签**（L19–L25、L93、L95）
   - `z_{≠i}^{assume}`：z 15.5→18.5 且 y 90→91、`assume` 15→15.5 且 x 85→84.5、`≠i` x 83→82；区域 0.7888 → **0.8407**（+0.052）。
   - `z_i^{decouple}`：z 15.5→18.5 且 y 91→92、`decouple` x 307→306.5 y 84→83.5、`i` x 307→306；区域 0.7060 → **0.7563**（+0.050）。
   - `V' < V`：Times bold 19 → Cambria bold 20、x 98.5→99、y 381→380.5；区域 0.8451 → **0.8627**（+0.018）。
   - `(z_{v_i}, z_{∂v_i})`：`script_scale=0.72`、`\partialv_i` 紧排；区域 0.6789 → **0.6967**（+0.018）。
4. **右下图例**（L111–L112）：y 355/365.5 → 354.0/365.0、`blur=0.4`→0.3；区域 0.4331 → **0.5201**（+0.087）。
5. **右上图例**（L39–L42）：虚线 y 60/75 → 62.5/76.5、x 596..628 → 596..624；`regional coupling` x 634→633.5；`interface coupling` size 12.9→13.8、x 633→632；区域 0.5488 → **0.8283**（+0.280）。
6. **右上/右下 M2PDE 框与 z 盒细线**（L45/48/51、L53–L57、L68–L70、L72–L73、L129）
   - z1 竖线 sw 2.2→1.2；z2/z3 竖线 x +0.5、sw 2→1.0；z 盒虚线箭头 sw 1.5→1.2、粉箭头 sw 2→1.5；M2PDE 虚线箭头 sw 1.5→1.0、粉箭头 sw 2→1.5、蓝箭头 `arrow_size` 4→3；右下圆角框 y 402→401；区域 zboxes 0.8361 → **0.8507**，tr_m2pde 0.7554 → **0.7570**，br_m2pde 0.6813 → **0.6898**。

## 3. 仍不匹配的区域（热点坐标 + 原因）

`verify` 残余热点：`(544,528)`、`(512,464)` → 三叶瓣（L116）；`(656,368)`、`(688,368)` → 右下公式/图例交界（L108、L127）；`(688,96)`、`(816,96)` → 右上公式（L59）。

分区域指标（参考 vs 候选，`candidate_fit.png` 计算）：

| 区域 | SSIM | 原因 |
| --- | --- | --- |
| 左上面板公式 | 0.734 | 参考为 Cambria Math 粗体数学字形；候选 Times 的 `∇` 回退字形比参考高 4px/宽 2px，`θ`/`ε` 下标仍略小 |
| 左上面板 Learn | 0.812 | 已拆分并加软边；剩余为 `≠ i` 间距（引擎空格 0.28em 偏大）与 `E_θ` 下标大小 |
| 右上面板公式 | 0.700 | Cambria 粗斜体已接近；`∇` 仍略大、`≠ i` 间距偏大 |
| 左下面板公式 | 0.696 | 同左上；`∂ v_i` 空格与 `∇` 大小 |
| 左下面板 Learn | 0.652 | 已拆分；`V′` 与 `E_θ`/`z_{∂v_i}` 下标仍偏小 |
| 右下面板公式 | 0.337 | 区域含图例框底边；公式本身 `∇` 偏大、`=` 两侧空格（参考紧排）、`z_{v_{i0}}` 嵌套下标过小 |
| 右下图例 | 0.532 | 参考为更粗的 Cambria 类字体；候选 Times 14 宽度已对齐但笔画偏细 |
| M2PDE 下框 | 0.690 | 白字标签 `{z_{v_{i,s-1}}}` 等：引擎 `{`/`}` 按全字号渲染（参考括号约 0.8 倍且更粗），嵌套下标仍偏小；外框/箭头 1px 级偏差 |
| 蓝框标签 | 0.824 / 0.839 | 已明显改善；剩余为 `z` 字形（参考 Cambria Math 斜体）与 `≠ i` 间距 |
| 热图堆叠 | 0.873 | 1px 单元格 + jet 色带量化 + JPEG 噪声（沿用上轮） |
| 三角晶格 | 0.800 | 参考环间细密网格纹理与底部半环裁切；候选纯色三角底（沿用上轮） |
| 三叶瓣 | 0.791 | 参考细密三角网格纹理与青→黄渐变；候选纯色 `path`（沿用上轮） |

**SSIM 0.90 的 oracle 证据**（沿用上轮，本轮未变）：把文本/公式行全部换成参考像素 → 0.9065；三叶瓣+晶格+热图完美 → 0.8918。本轮文本区域从 ~0.6 提到 ~0.7–0.84，整图 +0.0123；剩余差距主体仍是数学字形（Cambria Math 斜体不可用）与 `math` 无法软边。

## 4. 无效尝试（已丢弃）

- 全部 `math` 改 `font="Cambria Math"`：整图 0.8434（变差）；Inkscape 下 Cambria Math 无斜体面，变量全部直立（`font-style="italic"` 被忽略），且字宽比 Times 宽 ~15%。
- 全部 `math` 改 `font="Cambria"` + `weight=bold`：`∇` 在 Cambria Bold 中缺字形，回退成错误字符（`R`/`Ö`）；仅常规字重可用 `∇`。
- 左上/左下公式改 Cambria 常规或粗斜体：区域 0.69–0.72，低于 Times 0.734/0.696。
- 右上公式改 `font="Cambria Math"`：0.49–0.59（斜体缺失）。
- `math blur=0.4`：**Inkscape 下整条公式消失**（见 §5 gap #1），不可用。
- `math opacity=0.85/0.9/0.95`：区域 0.7338–0.7341（无收益）。
- 右下公式 `script_scale=0.72` + `=` 紧排：0.28–0.31（低于 0.3365）。
- 左上/左下公式 `\neqi` 紧排：0.68/0.67（宽度变化导致整行错位）。
- 蓝框标签合并成单个 `z_i^{\mathrm{decouple}}`：0.61（低于分段 0.756）。
- 右下公式/左上公式 `\nabla` 单独拆 Cambria 元素：未采用（需拆 3 段且居中失效，收益 <0.01）。
- 晶格三角底边 y 530→536：0.7896（低于 0.8014）。
- 标题/Compose 文本加 `blur=0.3/0.5`：0.89–0.95 已高，blur 无收益或变差。
- 右下图例改 Cambria/Caladea/bold：0.25–0.30（宽度不匹配）。

## 5. 引擎缺口（gap 清单）

1. **`math blur=` 在 Inkscape 下不可用（本轮新发现，严重）**
   - 证据：`math` 的模糊滤镜用 `filterUnits="userSpaceOnUse"` 且区域按页面坐标计算（`blurFilterBox(a.blur, ox, y - sz*1.1, ox + res.w, y + sz*0.5)`），但滤镜挂在 `<g transform="translate(ox, y)">` 上；Inkscape 按元素局部坐标解释该区域，导致内容落在区域外被完全裁掉（公式消失）。`text blur=` 用默认 `objectBoundingBox`（`fb_*`）正常。
   - 建议：`math` 复用 `text` 的 `objectBoundingBox` 滤镜（`x=-10% y=-10% width=120% height=120%`），或把滤镜区域改为相对局部坐标（`x=-res.w*0.1, y=-sz*1.3, width=res.w*1.2, height=sz*1.8`）。
2. **Cambria Math 无斜体面，Inkscape 忽略 `font-style="italic"`**
   - 证据：`font="Cambria Math"` 时 `\mathit{}`/变量全部直立；参考公式为 Cambria Math 斜体。`font="Cambria"` 有真斜体且常规字重含 `∇`，但 Bold 缺 `∇`（回退成错误字符），且 Cambria 常规笔画比参考细。
   - 建议：`math` 支持 `weight=bold` 时对缺字形（如 `∇`）回退到同族常规字重；或提供 `faux_bold`/`stroke=` 属性给 `math`。
3. **`math` 无 `stroke=`/`sw=`（faux-bold）**：参考数学字形比 Cambria 常规粗；`text` 已有 `stroke=`/`sw=`，`math` 没有。
4. **`math` 的 `{`/`}` 按全字号渲染**：M2PDE 标签参考括号约 0.8 倍且更粗；当前只能拆成 3 个 `math` 元素（`{`、`z_{...}`、`}`）分别定位，居中失效。
5. **`math` 空格固定 0.28em**：参考 `≠i`、`∂v_i`、`=` 两侧更紧；无法逐处调空格（只能删空格，但会改变整行宽度导致居中错位）。
6. **`\nabla` 无缩放**：Times 无 U+2207，回退字形比参考高 ~25%；Cambria 的 `∇` 接近但整行字体切换代价大。
7. **`path`/`ellipse` 无渐变/纹理填充**（沿用上轮）：三叶瓣（0.791）与晶格（0.800）的参考细密网格纹理与青→黄渐变无法用纯色复刻。
8. **`heatmap` 非整数 cell 尺寸产生接缝**（沿用上轮；当前 1px 单元格规避）。
9. **`polygon` 图元不存在**（沿用上轮；当前用 `poly` 替代）。

## 6. 复现命令

```bash
node skills/semagram-figure/scripts/verify.mjs benchmark/candidates/S03_hand.sema \
  --ref benchmark/originals/S03.jpg --outdir .tmp_verify --fast --strict
python scripts/benchmark_handdrawn.py
```
