# 顶会级矢量图风格指南（Stylist）

本指南是「按描述生成」路径的 Stylist 产物：把通过 `verify --design --strict --geometry` 与 `style-audit` 的生成图（`docs/validation/generation/*.sema`）里稳定有效的选择，沉淀成可直接套用的 token 与版式规则。参考 PaperBanana 的 Retriever → Planner → Stylist → Visualizer → Critic 闭环：先检索相似参考图，再规划结构，按本指南定风格，用 DSL 出图，最后用审计工具当 Critic 迭代。

## 1. 画布与网格

- 单栏图宽 760–900，双栏图宽 1100–1400；高度按内容 240–520，不留大片空白。
- 画布统一 `bg=#ffffff font=arial snap=4`；几何坐标落在 4px 网格上（`snap=4` 自动吸附，文字锚点手动对齐到 4px）。
- 外边距 ≥ 16px；面板间距 16–24px；面板内边距 12–16px。

## 2. 字号层级（最多 4 级）

| 角色 | 字号 | 字重 | 颜色 |
| --- | --- | --- | --- |
| 图标题 | 15–16 | 700 | `#111827` |
| 面板标题 / 阶段名 | 11.5–12.5 | 700 | `#111827` |
| 节点标签 / 正文 | 10–10.5 | 400–600 | `#111827` |
| 注释 / 轴标签 / 图例 | 9–9.5 | 400 | `#475569` |

| 画布宽度 | 中位字号下限 | 建议正文 | 建议标题 |
| --- | --- | --- | --- |
| 单栏 760–900 | 1.15%W（约 9–10.5px） | 10–10.5 | 15–16 |
| 双栏 1100–1400 | 1.0%W（约 11–14px） | 11–12 | 16–18 |

- 中位字号阈值按画布宽度分档：单栏 760–900px ≥ 1.15%W；双栏 1100–1400px ≥ 1.0%W（900–1100px 线性过渡）。
- 字号种类 ≤ 4（`style-audit` 上限 6）；相邻级别比值 ≥ 1.15。
- 公式用 `math`，字号与同级正文一致；`math` 内部上下标字号不计入层级。
- 标签用名词短语，不写完整句子（`style-audit` 的 `prose` 检查）。

## 3. 颜色

- 墨色：主文字 `#111827`，次文字 `#334155`，弱文字 `#475569`（`style-audit` 不计入灰字统计）；次要注释/占位可用 `#64748b`（计入灰字，占比 ≤18%）；描边 `#1e293b`（`sw=1.2`）或 `#cbd5e1`（`sw=1.0`，分隔线/虚线）。
- 强调色（低饱和，最多 3 个主色 + 1 个警示色）：
  - 青 `#0f766e`（主流程 / 正例），浅底 `#ccfbf1`
  - 蓝 `#1d4ed8`（输入 / 查询），浅底 `#dbeafe`
  - 琥珀 `#b45309`（残差 / 反馈 / 注意），浅底 `#fef3c7`
  - 玫红 `#be123c`（错误 / 损失），浅底 `#fee2e2`
- 中性底：面板 `#f8fafc`，卡片 `#ffffff`，弱填充 `#eef2ff`。
- 彩色圆点/色块必须配一行图例（`style-audit` 的 `dots` 检查：图例词含 subject/candidate/query/known/emerging/legend/dataset/method/baseline/ours/model，或圆点 24px 内放标签）；色盲安全：任意两个语义色在 protanopia/deuteranopia 下 ΔE ≥ 10（`geometry` 的 colorblind 检查）。

## 4. 形状与线条

- 圆角种类 ≤ 3：token/pill `rx=4`，卡片 `rx=6`，面板 `rx=8`；`canvas rect_rx=0` 时显式写 `rx`。
- 线宽种类 ≤ 3：`1.0`（分隔/虚线）、`1.2`（节点描边）、`1.6–1.8`（主流程箭头）。`style-audit` 只统计作者显式 `sw=`；`curve`/`vec`/`bars`/`heatmap` 等原子内部线宽不计入，`stroke="none"` 的元素跳过。
- 箭头统一 `arrow=end arrow_size=5 arrow_units=px`；主流程用 `line`/`path`，反馈回路用 `path` 曲线或折线。
- 大面积圆角色块面板易显模板味（`style-audit` 的 `panels` 检查）：优先细线容器 + 留白分组，面板底色用 `#f8fafc` 或 `fill=none`。
- 虚线只用于真正的分组边界（`dash="3,3"`），不要给每个容器都加虚线（`dashed` 检查）。

## 5. 版式模式

- **流水线**：左→右 3–5 个阶段，阶段间 16–24px 箭头；每阶段上方阶段名，下方一个机制微图（`tokens`/`heatmap`/`curve`/`bars`/`vec`/`tensor`/`graph`）。
- **堆叠块**：下→上（输入在底，输出在顶），左侧残差旁路，右侧放训练曲线或损失公式。
- **对比面板**：2–3 个等宽面板，顶部标题 + 一行副标题，面板内用同一套微图与同一坐标尺度。
- **分类树**：根在左/上，2–3 层，同级节点等距，连线用正交折线或 `edge`。
- 每张图至少 2 个机制微图（`heatmap`/`curve`/`bars`/`tokens`/`vec`/`tensor`/`graph`/`icon`），不要用纯文本框堆砌（`figure-audit` 的 `micro` 检查）。

## 6. 复杂度预算（`verify` 的 `complexity` 门）

- 图元总数 ≤ 1500，单一类型 ≤ 800，SVG ≤ 1.5MB。
- 密集热力图（`cols*rows > 256` 且 `gap=0 rx=0`）由引擎自动栅格化为一张 `<image>`；稀疏热力图保留逐格 `rect`。
- 照片/插图/纹理/logo 用 `asset`（1:1 无损 PNG）；热力图/矩阵/图表必须用图元。

## 7. Critic 清单（出图后逐项跑）

1. `node skills/semagram-figure/scripts/verify.mjs <sema> --design --strict --geometry --outdir .tmp/<name>`：detail-audit、geometry、complexity 全过。
2. `node skills/semagram-figure/scripts/style-audit.mjs <sema>`：0 告警（只传 `.sema` 时自动编译临时 SVG 跑 SVG 级检查：字号/线宽/圆角种类、近失对齐、灰字、prose、panels、dashed、dots 图例）。
3. 渲染 PNG 用 `read` 直接看图：对齐、间距、层级、标签碰撞、留白、箭头方向，至少 3 轮。
4. 记录每轮改动与审计拦截项，写进 `_report.md` 的 gap 清单。
