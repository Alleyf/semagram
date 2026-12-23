# 任务清单规范 · Task Manifest v2

一份复杂图由多个可独立编译的片段组成。任务清单把「谁画哪一块、画完写到哪里、按什么标准验收」写成可校验的声明，让调度器在**开始绘制之前**就能拒绝一份无法执行的计划，而不是等到合成阶段才发现区域越界、输出互相覆盖或验收门槛被放宽。

实现：`bin/compose.mjs`（`version: 2` 的 plan 文件）。参考实例：`examples/land_replica/plan.json`（10 个片段，由 `examples/land_replica/build_plan.py` 生成）。

## 1. 字段

| 字段 | 级别 | 含义与约束 |
| :--- | :--- | :--- |
| `version` | 计划 | 固定为 `2`；缺省按旧版计划处理，只做依赖与重复 ID 检查 |
| `canvas` | 计划 | `canvas w=… h=…`，片段不得自带 `canvas` |
| `output` | 计划 | 合成结果路径；与任何片段的 `outputs` 冲突即拒绝 |
| `assetDirs` | 计划 | 素材根目录，**相对 plan 文件解析**，跨机器可移植 |
| `edges` | 计划 | 跨片段连线，端点写成 `taskId` 或 `taskId.portName`，未声明的任务或端口即拒绝 |
| `id` | 任务 | `^[a-z][a-z0-9_]*$`，全局唯一 |
| `dependsOn` | 任务 | 上游任务 ID；缺失依赖与环在排序阶段即拒绝 |
| `inputs` | 任务 | `[{ path, sha256 }]`，记录输入版本；`sha256` 必须是 64 位十六进制 |
| `outputs` | 任务 | 该任务独占的产物路径列表，**一条路径只能有一个所有者** |
| `region` | 任务 | `[x, y, w, h]`，毫秒级画布单位；必须落在画布内，且**包含该片段的实测几何** |
| `ports` | 任务 | `[{ name, x, y }]`，端口名在任务内唯一并落在本任务区域内；无端口写 `[]` |
| `layer` | 任务 | 合成层序，整数 `0..99` |
| `budget` | 任务 | `{ rounds ≤ 8, timeoutMs 1000..600000, retries 0..3 }` |
| `accept` | 任务 | `{ maxMean ≤ 14, minIoU ≥ 0.45 }`；只允许比默认更严，不得放宽 |

## 2. 区域是实测出来的，不是手填的

`region` 用片段实际渲染几何标定，并裁剪到画布内：

```bash
python examples/land_replica/build_plan.py          # 生成清单并自动标定区域
node bin/compose.mjs examples/land_replica/plan.json --regions            # 只打印实测区域
node bin/compose.mjs examples/land_replica/plan.json --regions --update   # 回写区域
```

之后每次 `compose` 都会重新测量几何并与声明区域比对：片段增长出区域即报错

```text
left_prompts: geometry 20,22,1015.2,622 escapes declared region 0,0,100,50
```

因此区域声明不会在生成器改动后悄悄过期。重叠区域不阻止执行，只汇总成一条提示（交错面板本来就会重叠），提示「编辑共享区域前先确认归属」。

## 3. 校验命令

```bash
node bin/compose.mjs plan.json --check             # 校验并打印 problems / warnings / regions
node bin/compose.mjs plan.json out.sema [jobs]     # 校验通过后合成（jobs=1 进程内编译）
node tests/plan_tests.mjs                          # 回归：接受 land 清单，拒绝 14 种不可执行计划
```

拒绝示例（均来自 `tests/plan_tests.mjs`）：

| 变异 | 报错 |
| :--- | :--- |
| 区域写小 | `geometry … escapes declared region …` |
| 两个任务写同一路径 | `output output/compose/left_prompts.svg already owned by left_prompts` |
| 输出撞 `plan.output` | `output … already owned by plan.output` |
| 缺 `ports` 字段 | `ports must be an array (declare none as [])` |
| 端口在区域外 | `left_prompts.out: port outside declared region` |
| 放宽验收 | `accept.maxMean must be <= 14` / `accept.minIoU must be >= 0.45` |
| 预算越界 | `budget.rounds must be 1..8` |
| 层序非整数 | `layer must be an integer 0..99` |
| 边引用未声明端口 | `edge left_prompts.out -> right_tail: left_prompts has no port out` |
| 环 / 缺失依赖 / 重复 ID | `cycle at …` / `missing dependency` / `duplicate task …` |

## 4. 已验证的事实与边界

- Land 清单（10 片段，4 类输入素材带摘要）通过校验；`jobs=1` 合成结果与单文件 `land_replica.sema` 的 SVG **逐字节相同**（970 个源对象，0 错误），`jobs=2` 与 `jobs=1` 亦逐字节相同。
- 区域标定依赖 composer 的宽度估算（`estimateTextWidth`）；字体不在本机时区域会偏保守，不会偏小到掩盖问题。
- `outputs` 是调度器预留的产物槽位，当前 `compose.mjs` 在内存中合成、不落盘；落盘由使用方决定。
- 清单只描述**执行可行性**，不证明图意正确；像素与语义复核见 [TECHNICAL_REVIEW.md](TECHNICAL_REVIEW.md)。
