# 设计品味手册（Design Taste）

本文件把「顶会主图该长什么样」的反复评审结论固化成可执行的规则。它不是可选建议：`verify --design` 会跑 `style-audit.mjs`（咨询性）对照本文的硬性条目，`detail-audit` 会拦文本框堆砌。

来源：MER-TKGR 主图四轮返工（被否理由依次为「AI 味太重」「排版稀疏/密度低」「没有参考顶会图」「历史图不该单独一行」）+ `TransFIR Fig.3` 拆解。范例实现见 `examples/mer_tkgr_arch.sema`（1160×636）。

## 1. 一条底线

主图是「论文的一页」，不是 dashboard。判据：缩到 ICLR 单栏 `\columnwidth`（396pt）仍能一眼读出分段结构、数据流与关键公式；每个像素都在讲机制，没有装饰性留白。

## 2. 骨架：三条横带（TransFIR Fig.3 的做法）

| 要素 | 规格 |
|---|---|
| 段容器 | `zone x=54 w=1092 h≈172–228 rx=14 fill=#ffffff dash="7,4" sw=1.5`，描边取段主色 |
| 段标 | `banner target=zone side=left w=34 label="Anchoring|Memory|Retrieval" fill=段主色` |
| 子标题 | 段顶 +24px 基线，`text size=14.5 weight=700` 粗体衬线；模块多的段分 3–4 个子标题 |
| 模块 | 在其子标题正下方，横向流水线；模块下 12–12.5px `#475569` 小字 |
| 公式 | 段底两行（y = 段底 −28 / −6），`math size=12.5 align=start`，多条公式可并排分段 |
| 段间 | 只有一条跨段箭头（可肘形），只画真正共享的量（如 ① 的 `ẑ` → ② 的 `σ`） |
| 输入 | **并入相关段**，不单独占一行 |

**关键判断**：输入（历史图、序列、快照）是「某个段的输入」，不是「第 0 段」。TransFIR 把 TKG 历史快照放在中间行左侧、`Representation` 段在它右边，同一行同一条带。多起一条全宽带会立刻变成目录式排版（`style-audit` 会在 `bands > 3` 时告警）。

## 3. 历史图（TKG）的标准画法

放在「记忆/表示」段左侧，占段宽 17–20%，高度 58–68px：

```
# 4 张倾斜平行四边形卡，pitch=44，w=46，h=58，skew=9
poly pts="x,y+h  x+9,y  x+9+46,y  x+46,y+h"  fill=#ffffff stroke=#ffffff sw=4.5   # 白 halo：制造叠放白缝
poly pts="x,y+h  x+9,y  x+9+46,y  x+46,y+h"  fill=#fcfdff stroke=#64748b sw=1.1   # 卡体
# 卡内 3 节点 + 2–3 条边（r=4.6–5.6，边两端按半径裁切）
# subject 蓝 #dbeafe/#1d4ed8；普通实体 #f1f5f9/#64748b；候选 o 青 #ccfbf1/#0f766e
# 新写入的边 #b45309 sw=1.4；旧边 #64748b sw=1；query 卡：红虚线边 + 白底红虚线 "?" 节点
math "G_{t−3}" ... "G_t"  y=卡底+16  size=12  align=middle
# 一行图例：dot + "subject s" / dot + "candidate o" / 虚箭 + "query"
block_arrow x=卡右+12 w=26 h=32 dir=right c0=#fdeccd c1=#e0a44e stroke=#a86a12
```

要点：
- 卡必须**互相叠压**（白 halo 出白缝），不是一排并列小框；否则读成表格。
- 时间语义靠卡序 + `G_t` 下标，不靠颜色堆叠；新边用琥珀粗线即可，不必加 "new" 文字。
- 图例只解释颜色，不写句子；机制解释交给段底公式与模块下小字。

## 4. 原子图元配方（本图实测）

| 用途 | 图元 | 参数要点 |
|---|---|---|
| 段容器 / 段标 | `zone` + `banner` | 见 §2 |
| 粗流程箭头 | `block_arrow` | `c0/c1` 同色系渐变，`stroke` 深一档 |
| 竖排模块 | `rect rot=-90 label sub` | Encoder / MLP(enc) / Decoder(shared) |
| 向量 | `vec dir=h|v colors=` | 5–8 格，`cw` 10–18 |
| 槽位条 / 热图 / 低秩矩阵 | `rect` 网格 | `rx=0`，`stroke=#ffffff sw=0.4–0.6`，逐格填色 |
| 运算符 | `op sym="+"|"σ"|"Σ"` | `r=13–16`，白底 + 段主色描边 |
| 池化 / 解码器 | `poly` 梯形 | 4 点，浅底 `#f8fafc` |
| 残差 / 跨段 | `path` + `dot` 结点 | `arrow=end`，结点 `r=2.2` |
| 公式 | `math` | `align=start|middle|end`，`\hat{}`/`_{}`/`^{}`/`\sum_{j}` |
| 行内说明 | `text font=sans` | 12–12.5px，`#475569`/`#64748b` |

注意：`text` 不解析下标，`K_e(t)`、`z^{gi}` 一律用 `math`；`circle`/`dot` 不支持 `dash`，虚线圆用 `rect rx=r`；`icon` 的 lock 用 `cx/cy`、flame 用 `x/y`，平移坐标时要按有无 `cy=` 分支。

## 5. 反面清单（出现即被否）

1. 圆角卡片矩阵、大色块面板、渐变底、阴影 —— 模板味（`style-audit` 检 `panels`）。
2. 每段「彩色徽章 + 居中大标题 + 大片留白」—— 稀疏。
3. 把输入/历史另起一条全宽带 —— 结构松散。
4. 图例堆叠成大块、emoji 图标、装饰性分隔线。
5. 用 `card`/带字 `rect` 堆砌原理说明 —— `detail-audit` 直接 FAIL。

## 6. 颜色语义（全图一致）

蓝 `#1d4ed8`=文本/锚点；琥珀 `#b45309`=记忆/时间；青 `#0f766e`=检索/候选；红 `#be123c`=query/冷分支/掩码；灰 `#64748b`=中性/旧事实。同一语义跨段不换色。

## 7. 自检

1. `compile.mjs` lint：1160 宽画布字号 ≥ 12（12×504/1160≈5.2pt）。
2. 文本越界/同基线重叠：按 SVG `<text>` 实际坐标 + `estimateTextWidth` 复算（+4% 余量）。
3. `verify --design --strict`：`detail-audit` PASS、`pptx-audit` 的 `equations` 数与图内 `math` 数一致、`style-audit` 无告警。
4. 缩到 50% 目视：三段是否仍清楚、历史卡是否读成「堆叠快照」、有无孤立空白。

## 8. 参考

- `examples/mer_tkgr_arch.sema` —— 本文规则的范例实现（三带 + 中段左侧 TKG 历史卡 + 跨段肘形箭头）。
- `TransFIR Fig.3` —— 三行（Classification / TKG+Representation / Generalization），历史卡在中间行左侧、行左竖排 `TKG`，卡下 `G_0…G_q` 与 `Known/Emerging/Query` 图例。
