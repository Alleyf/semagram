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

## 工作台

`npm run studio` 后访问 `http://127.0.0.1:8765/`，或直接打开 `semagram_scene.html`（离线编辑）。右侧「图层」点击某层时，画板会显示蓝色选框、半透明高亮、ID 标签与四角手柄；属性面板可改几何/样式/文字。
