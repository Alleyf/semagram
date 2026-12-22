# Semagram DSL 速查（AI 入口版）

完整规范见仓库 `docs/DSL_SPEC.md`。本页只列常用与易错项。

## 画布与主题

```dsl
canvas w=1127 h=405 bg=#ffffff font=arial
```

- `font=arial`：英文统一 Arial（默认，Nature/Science、多数 CS 视觉会议）；`font=times`：英文统一 Times New Roman（IEEE、部分 CS 会议）。
- 中文在 SVG 中回退 `SimSun/宋体`，在 PPTX 中显式写 `<a:ea typeface="宋体"/>`。
- 主题：`--theme original|neurips|cvpr|nature|science|dark`。
- 图层：`layer=back|mid|front`（默认 `mid`）。
- 相对锚点：`x=nodeA.r+16`、`cy=nodeA.cy`、`y=nodeA.b+12`。

## 布局容器

```dsl
row x=40 y=60 gap=18 align=center
  rect id=a w=120 h=48 label="Encoder"
  rect id=b w=120 h=48 label="Fusion"
end

stack x=1024 y=239 dx=6 dy=4.5 dir=up-right front=first
  rect w=34 h=18 rx=4 fill=#4a752f stroke=#7c7b7a
  rect w=34 h=18 rx=4 fill=#4a752f stroke=#7c7b7a
  rect w=34 h=18 rx=4 fill=#4a752f stroke=#7c7b7a
end
```

`stack` 参数：

- `dir=down-right|down-left|up-right|up-left`（默认 `down-right`）只决定符号；步长取 `|dx|`、`|dy|`。
- `front=first`：第一个子元素最后绘制（最上层），适合「最前在左下、后续向右上后退」的张量堆叠；默认 `front=last` 向后兼容。
- 也可直接给负的 `dx`/`dy`。

其他容器：`col`、`grid cols=2 gapx= gapy=`。

## 常用图元

| 图元 | 关键参数 |
|---|---|
| `rect` | `x y w h rx fill stroke sw dash rot label label_size label_color font=sans\|serif` |
| `circle` / `dot` | `cx cy r fill stroke sw`（`circle` 不渲染 label） |
| `ellipse` | `cx cy rx ry` |
| `poly` | `pts="x,y x,y ..." fill stroke sw` |
| `path` | `d="M ... L ... C ..." stroke sw dash arrow=end\|both` |
| `edge a -> b` | `route=ortho\|top\|bottom curve= label= dash= halo= arrow=none` |
| `block_arrow` | `x y w h dir=right\|up\|down\|left c0= c1=` |
| `vec` | `x y n= cw= ch= dir=h\|v colors=#a,#b,#c stroke=` |
| `slab` | `x y w h tilt= dx= top= side= fill= stroke=` |
| `zone` / `banner` | 虚线容器 / 与目标等高的横幅 |
| `wave` | 见下 |
| `text` | `x y size font=sans\|serif weight=bold align=middle color= lh= underline=1`；`\n` 换行 |
| `math` | `x y size weight=bold align=middle color= expr="R_{N1}"` |
| `def` / `use` | 复用宏 |

### `wave`（任意波形）

```dsl
rect x=916 y=224 w=70 h=39 rx=8 fill=#ffffff stroke=#8c8c8c sw=1.2
wave id=sine x=916 y=224 w=70 h=39 rx=8 pad=11 cycles=3 amp_px=9 frame=0 color=#2e8b3d lw=2.2
```

- 兼容旧参数：`x y w h rx fill stroke sw color wave_sw label`。
- `frame=0`：只画曲线不画外框（外框由单独 `rect` 提供，便于精确控制圆角/描边）。
- `pad`：曲线左右内边距（px，默认 8）。
- `cycles`：曲线宽度内的周期数，可小数。
- `amp`：相对 `(h-14)` 的振幅比例；`amp_px`：绝对振幅（优先）。
- `phase`：相位（单位：周期，0.25 = 四分之一周期）。
- `t0` / `t1`：归一化起止窗口，可截取局部波形（单峰：`cycles=1 t0=0.25 t1=0.75`）。
- `steps`：采样步数（默认按周期数自适应 ≥48）。
- `lw`：曲线线宽（`wave_sw` 别名）。
- SVG 与 PPTX 导出共用 `waveGeom/wavePoints/waveFramed`，几何一致。

## 文本与公式

- `text`：默认衬线（Times New Roman）；`font=sans` → Arial。中文回退宋体。
- `math`：离线解析 `_{}`、`^{}`、`\frac`、`\sqrt`、`\sum`、`\hat`、`\Delta` 与希腊字母等。
  - SVG：矢量文本排版（Times New Roman / Cambria 风格）。
  - PPTX：**原生 OMML 公式**（`a14:m` + `m:oMathPara`，Cambria Math），可在 PowerPoint 中作为公式编辑。
  - **不要用 `text` 拼公式**；`math` 才能导出为原生公式对象。

## 自动布局与约束

- 相对锚点与 `solveConstraints` 支持 `x=node.r+16` 等表达式。
- 复杂图优先显式坐标，避免自动布局改变像素级对齐。

## CLI

```bash
node bin/semagram.mjs input.sema -o out.svg --theme neurips --lint --check
node bin/semagram.mjs input.sema -o out.pptx --font arial      # 默认 Arial / 宋体
node bin/semagram.mjs input.sema -o out.pptx --font times      # Times New Roman / 宋体
node bin/semagram.mjs input.sema --data pts.csv -o out.svg
node bin/semagram.mjs input.sema --json-ir
```

PPTX 导出对象包含 `{ bytes, shapeCount, fonts }`；CLI 会打印 `font Arial / 宋体` 或 `Times New Roman / 宋体`。

## 引擎内部要点（改引擎时看）

- `src/core/engine.js`：`parseDSL` 解析 `canvas.font`；`renderSVG` 内 `textFont(a)` 统一字体选择；`buildNativePptx` 生成完整 OOXML 包（presentation + slide + master + layout + theme + presProps/viewProps/tableStyles）。
- 改动后必须 `node scripts/build.mjs`（生成 `semagram.html` 供 CLI 加载）并跑 `npm test`。
- PPTX 文本盒使用 `wrap="none"` + 零内边距，避免 PowerPoint 中标签被折行。
