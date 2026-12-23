# 可复用组件规范 · Component v1

组件是**从已验收图稿里抽出来的原生对象组**，不是位图、也不是整图另存。它带参数、端口与编辑边界，并且入库前必须过自己的极端用例。实现：`bin/component.mjs`。

```bash
# 从样例抽出组件（ids / 某个 pptx_group / 一个区域三选一）
node bin/component.mjs extract examples/autolayout_demo.sema --name pipeline-stage \
  --select ids=al_enc \
  --param label=al_enc:"Semantic + Mem" --param fill=al_enc:#dcfce7 \
  --port in=0,27 --port out=136,27

node bin/component.mjs test registry/components/pipeline-stage.json   # 极端尺寸 / 长标签 / PNG + PPTX
node bin/component.mjs list
```

## 1. 文件结构

| 字段 | 含义 |
| :--- | :--- |
| `kind` | `semagram-component/1` |
| `name` | 组件名，文件名即其 kebab-case |
| `provenance` | 来源文件与 SHA256、抽取选择、引擎指纹——组件可追溯到某次验收 |
| `bounds` | 组件包围盒；组件坐标已归一化到 `(0,0)` |
| `params` | 命名参数：`kind: text/color/number`、目标 `id` 与 `attr`、`default`、文本参数的 `maxWidth` |
| `ports` | 命名端口，落在包围盒内的连接点（`{x,y}`） |
| `editBoundary` | 每个原子的 `id` / 类型 / 属性数——说明组内哪些对象仍可独立编辑 |
| `source` | 归一化后的 DSL 原子行，坐标一律显式 |

## 2. 抽取规则

- 选择方式：`--select ids=a,b`、`--select group=NAME`（按 `pptx_group`）、`--select bbox=x,y,w,h`。
- 几何：读取**编译后**的图元坐标，因此 `row` / `col` / 宏展开的原子也能正确抽取；随后把包围盒左上角平移到 `(0,0)`。
- 不可归一化的几何会被拒绝：含圆弧命令（`a` / `A`）的 `path` 目前直接报错，而不是静默画错。
- 参数：`--param label=<id>:<默认值>`、`--param fill=<id>:<#rrggbb>`；`scale` 参数始终存在（0.5–2），只缩放几何、**不缩放字号**，这样极端尺寸不会掩盖文字溢出。
- 端口：`--port name=x,y`；不声明时给一个右侧中点 `edge`。

## 3. 入库测试（`test`）

每个组件必须通过四类实例：

| 实例 | 检查 |
| :--- | :--- |
| `default` | 编译零 error、几何在画布内、PNG 与画布同尺寸、原生 PPTX 有形状且无 issue |
| `min-scale` / `max-scale` | 同上；文字溢出按 `maxWidth × scale` 计算并如实报告 |
| `long-label` | 把文本参数拉到 ≥3 倍宽度，验证不会被静默裁切，而是记为 `overflow` |

`test` 的退出码为 1 表示组件不可入库（编译失败、越界、导出失败）。文本溢出只报告不失败——它是给使用者的边界提示，是否接受由交付方判断。

```bash
npm run test:component        # 抽取 → 参数/端口 → 三档尺寸 → 长标签 → PNG/PPTX，并复测 registry 全部组件
```

## 4. 边界

- 组件以 DSL 片段形式保存，**不**携带 Scene 的仿射变换；旋转、裁剪与渐变需在原图里直接使用 Scene 节点。
- 抽取只保证几何与样式复现，不判断该组件的科学语义是否可复用。
- `registry/components/` 里的组件由 `npm test` 逐个复测；改动引擎后若某组件失败，先修组件或修引擎，不要放宽检查。
