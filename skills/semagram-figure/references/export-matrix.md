# 导出格式与依赖矩阵

| 输出 | 入口 | 依赖 | 字体 | 公式 | 审计 |
|---|---|---|---|---|---|
| SVG | `bin/semagram.mjs` / `bin/scene.mjs` | Node（DSL）/ Node（Scene） | Arial 或 Times New Roman + SimSun/宋体回退 | `math` 为矢量排版文本 | `--lint`、`review.mjs` |
| PNG | `compile.mjs --png`（Chrome headless） | Chrome/Edge | 同 SVG | 同 SVG | `review.mjs` |
| PPTX（DSL） | `bin/semagram.mjs -o x.pptx` | 零依赖（引擎内建 OOXML） | 英文 Arial 或 Times New Roman；中文宋体；公式 Cambria Math | **原生 OMML**（`a14:m`） | `pptx-audit.mjs --open` |
| PPTX（Scene） | `bin/scene.mjs -o x.pptx` | Python + python-pptx + fontTools + PIL（`scripts/export_pptx.py`） | 由 SVG `font-family` 决定（默认 Arial） | **原生 OMML**（`a14:m`，`export_pptx.py` 识别 `data-math` 生成） | `pptx-audit.mjs --expect-math N --open` |
| PDF | `bin/scene.mjs -o x.pdf` | Inkscape | 同 SVG | 同 SVG | 人工 |

## 字体规则

- **Nature / Science 等综合顶刊、多数 CS 视觉会议**：英文 Arial（默认）。
- **IEEE、部分 CS 会议**：英文 Times New Roman（`--font times` 或 `canvas ... font=times`）。
- **中文**：宋体（`宋体` / `SimSun`）。
- 不得使用 Calibri / Georgia / 系统默认无衬线替代。

## PPTX 结构要求（DSL 导出）

必须包含：

- `[Content_Types].xml`、`_rels/.rels`
- `ppt/presentation.xml` + rels（引用 slideMaster、slide、presProps、viewProps、theme、tableStyles）
- `ppt/slides/slide1.xml` + rels（指向 slideLayout）
- `ppt/slideMasters/slideMaster1.xml` + rels
- `ppt/slideLayouts/slideLayout1.xml` + rels
- `ppt/theme/theme1.xml`
- `ppt/presProps.xml`、`ppt/viewProps.xml`、`ppt/tableStyles.xml`

缺失 master/layout/theme 时，PowerPoint/WPS 会报「文档打开失败」/ 13010。

## 公式要求

- DSL 与 Scene 的 `math` 都必须导出为 `<a14:m><m:oMathPara><m:oMath>...</m:oMath></m:oMathPara></a14:m>`，运行属性为 `Cambria Math`。
- 幻灯片需声明 `xmlns:a14` 与 `xmlns:m`（DSL 在根节点声明，Scene 由 OMML 节点自带命名空间）。
- 不得把公式降级为普通 `<a:t>` 文本或矢量字形轮廓。

## 文本盒

- `wrap="none"` + 四边零内边距，防止 PowerPoint 把标签折成两行。
- 每个 `<a:rPr>` 都包含 `<a:latin>`、`<a:ea>`、`<a:cs>`，审计脚本会统计缺失数量。
