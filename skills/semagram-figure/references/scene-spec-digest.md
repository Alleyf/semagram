# Scene JSON 最小可用子集

完整规范见 `docs/SCENE_SPEC.md`。Scene 是声明式 JSON，编译入口 `bin/scene.mjs`。

## 根结构

```json
{
  "version": 1,
  "canvas": {"width": 1000, "height": 600, "background": "#ffffff"},
  "components": {},
  "gradients": [],
  "nodes": [],
  "edges": []
}
```

坐标是父容器局部坐标系中的 CSS 像素；`x/y` 为平移量。具名节点 ID 在同一命名空间内唯一；组内节点用 `panel.encoder` 形式引用。

## 节点类型

| type | 字段 |
|---|---|
| `rect` | `x,y,width,height,radius` |
| `ellipse` | `x,y,width,height`（外接矩形） |
| `line` | `x,y,x2,y2` |
| `polygon` / `polyline` | `x,y,points:[[x,y],...]` |
| `path` | `x,y,d`（SVG path 子集） |
| `text` | `x,y,text`（基线原点，`\n` 换行） |
| `group` | `x,y,width,height,children`，可选 `layout` |
| `instance` | `component,x,y,width,height`，可选 `params`/`layout` |
| `image` | `x,y,width,height,href`（仅内嵌 PNG/JPEG/WebP；vector-only 模式禁止） |
| `math` | `expression,fontSize`，必须带由 `scripts/prepare_math.py` 生成的 `outline` |

`style`：`fill`、`stroke`、`strokeWidth`、`opacity`、`fillOpacity`、`strokeOpacity`、`dash`（数值数组）、`fontSize`、`fontFamily`、`fontWeight`、`fontStyle`、`align`、`lineHeight`、`letterSpacing`。组样式向后代继承。

## 组与布局

```json
{"type":"group","id":"panel","x":20,"y":20,"width":250,"height":110,
 "layout":{"direction":"row","gap":12,"padding":8,"align":"center"},
 "children":[
   {"type":"rect","id":"a","width":90,"height":60,"style":{"fill":"#e0f2fe","stroke":"#6482a6"}},
   {"type":"rect","id":"b","width":100,"height":50,"style":{"fill":"#dcfce7","stroke":"#6482a6"}}
 ]}
```

- `direction`: `row|column|grid|stack`；`grid` 用整数 `columns`；`stack` 用 `dx,dy`。
- 布局子节点必须声明宽高；其 `x/y` 由布局生成。
- `transform:[a,b,c,d,e,f]` 在节点平移之后应用；奇异矩阵被拒绝。

## 连接线

```json
{"id":"e1","from":{"node":"panel.a","port":"right"},"to":{"node":"panel.b","port":"left"},
 "style":{"stroke":"#475569","strokeWidth":1.5},"clearance":8,"arrow":true}
```

- 端口：`left|right|top|bottom|center`；自定义 `ports:{"out":[1,0.3]}`（归一化）。
- 自动路由基于正交可见性网格 + Dijkstra；需要固定几何时用 `route:"straight"` 或 `points:[[x,y],...]`。
- 总线式布线：`route:"bus"` + 同组共享的 `bus:"<id>"`，组内连线共用一条主干（左右端口走竖干、上下端口走横干），各自只画分支；主干或分支被障碍挡住、或端口朝向不一致时自动退回独立正交路由。
- 边标签默认落在最长段中点；压到文字、别的标签或实心形状时沿自身路径滑到第一个空位，且不会落在共享主干上。`labelPosition`（0–1）按路径长度比例固定标签位置。
- `arrow`: `false | true | "both"`。

## 文本、字体与公式

- `text` 默认 `fontFamily: "Arial, sans-serif"`；中文由系统回退宋体。需要 IEEE 风格时显式设 `"fontFamily": "Times New Roman, SimSun, serif"`。
- `math` 节点：`{"type":"math","id":"m1","x":40,"y":80,"expression":"R_{N1}","fontSize":16,"outline":{...}}`。`outline` 由 `scripts/prepare_math.py` 生成（字形轮廓），用于 SVG 精确渲染；SVG 中带 `data-math="1"` / `aria-label` / `data-size`，PPTX 经 `scripts/export_pptx.py` 转为原生 OMML（Cambria Math，可编辑公式）。

## 编译与诊断

```bash
node bin/scene.mjs input.scene.json -o out.svg --vector-only --check
```

- 编译器返回 `{svg, diagnostics, counts}`；诊断项 `{severity, code, id, message}`。
- `--check` 把 warning 也视为失败。
- 限制：画布 ≤20000px、展开节点 ≤10000、深度 ≤32、边 ≤5000。

## 设计计划（Design plan）

```json
{"version":1,"title":"…","modules":[{"id":"enc","label":"Encoder","role":"method","detail":"…","panel":"Front end","cluster":"Sensing"}],
 "flows":[{"from":"query","to":"enc","kind":"data","weight":"main"}]}
```

- `role`：`input | method | output | loss | data`；数据流必须无环（训练/反馈边用 `kind:"training" | "feedback"` 显式标注），且至少一个 input 与一个 output，output 必须从 input 可达。
- 列宽按层内最长标签/说明在 140–200px 间取值（4px 网格，受 10000px 画布预算约束），模块高度随换行变化；`bin/design.mjs plan.json -o scene.json` 生成可编辑 Scene。
- 主/支路：最长输入→输出链自动为主路（流描边 2 / 分支 1.25，模块描边 1.5 / 1）；`flow.weight` 可给 `"main"` / `"branch"` 或 0.5–4 的数值。
- `panel` / `cluster`：生成两层嵌套背景容器（标题 + 圆角框，画在模块之前）；成员在版面上必须连续，cluster 只能属于一个 panel 且落在其 panel 内，标题放不下或容器重叠直接报错。
- 同一对层之间 ≥3 条前向流自动走总线（`route:"bus"`）。

## 工作台

`npm run studio` 后访问 `http://127.0.0.1:8765/`，或直接打开 `semagram_scene.html`（离线编辑）。右侧「图层」点击某层时，画板会显示蓝色选框、半透明高亮、ID 标签与四角手柄；属性面板可改几何/样式/文字。
