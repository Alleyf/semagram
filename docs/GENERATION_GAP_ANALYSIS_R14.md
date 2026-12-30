# 生成图 vs 顶会主图 差距分析（round 14：Method Figure，不是技术海报）

round 13 重做后的 10 张生成图在配色、公式渲染、反馈回路走外轨上已经明显改善，但用户评审指出核心差距只有一句话：**它们的气质依然是「一图流技术海报 / 课程讲义」，而不是「顶会论文的方法架构图（Method Figure）」**。本文把这次评审落成可执行的规则与审计。

## 1. 四个根本原因

1. **信息分工错了（最大差距）**：顶会主图（Figure 1/2）只干一件事——把方法的数据流和核心创新讲清楚。round 13 的图几乎每张都在底部硬塞实验结果表、柱状图、Loss 曲线、超参数表，甚至 `train.py` / `attention.py` 代码块；这些内容在论文里各有去处（Table 1、Experimental Setup、Appendix），全塞进主图既占掉 35%–45% 空间，又让整张图瞬间像技术博客配图或实验看板。
2. **粗黑描边 + 卡通图标拉低学术质感**：卡通机器人、蓝皮书、风景照图标、浏览器小窗、圆柱数据库都带厚重深色描边，风格偏儿童/科普 PPT；文本框、Token 胶囊、圆点、矩阵框普遍加偏粗深色外框，显得笨重且吵。顶会图偏好无边框浅色色块或 0.5pt 极细中性灰描边。
3. **跨图套模板感太强，缺少「计算图」表达力**：全是「浅色矩形底板 + 编号圆球 + 圆角胶囊标签 + 底部灰蓝表头表格」的固定结构。顶会主图更强调张量/矩阵/向量/图结构的几何美感，并用细微投影、对齐基准线和清晰数据流线条引导视线，而不是靠大面积铺不同颜色的矩形背景板分区。
4. **自动排版溢出与细节粗糙**：多张图出现文字或组件冲出背景框边界。

## 2. 逐张缺陷（round 13 版本）

| 图 | 缺陷 |
| --- | --- |
| `paper_diffupac` | `Pcap Preprocessing` 标题冲出浅蓝面板右边界；热力图色条顶部 `σ` 与图例 `noise` 撞车；模块 ③ `malicious` 紧贴红点序列；`FAISS` 悬空无连接线 |
| `paper_wkm` | 顶部橙色卡通机器人违和且挤压 (a)/(b) 两框；右侧蓝面板里书本、点阵、立方体 `B` 之间缺数据流箭头；最右灰色虚线从底部结果表绕回右上角面板，逻辑不通；底部 `Expert path / Sampled path` 贴死画布下边缘 |
| `training_pipeline_3d` | 用风景照片图标代表 3D 医学 CT 体数据（医学/CV 顶会大忌，应放真实灰度切片或 3D 体素网格）；用圆/三角/方/菱形代表 PSNR 重建结果；Attention 矩阵画成完美对角，像占位假图 |
| `architecture_transformer` | `Input & Embedding` 标题冲出浅蓝面板右边界，标题下划线贴字太紧；`softmax(QK^T/√d_k)V` 排版偏挤；右侧 `attention.py` 代码块与配置表挤占主体视觉重心 |
| `agent_loop` | 布局最舒服、反馈回路最干净；但 `review.md` 与 `Critic` 的 `Verdict` 重复放了两次一模一样的 `revise / revise / accept`；`r_t ≥ τ ⇒ accept` 符号间缺空格 |
| `conceptual_compare` | 三个面板里的 `The cat sat on the mat it saw` Token 序列全部溢出或贴死色块边界；左下柱状图 `0` 压在横轴与 `Sliding` 标签之间 |

## 3. round 14 硬规则（已写入 `STYLE_GUIDE.md` §0 第 21–28 条）

21. **主图只讲方法与创新，不做实验看板**：method / architecture / pipeline / framework / conceptual / teaser 类主图禁止 `code` / `code_window` 代码块、`table` 结果表/超参表、`curve` 损失曲线；这些内容属于 Table 1 / Experimental Setup / Appendix。数据类图（ablation / taxonomy）以数据为内容，用 `canvas figure=data` 显式声明豁免 `resultTables`/`lossCurves`。`style-audit`：`codeBlocks` 任何图都必须为 0；`resultTables`、`lossCurves` 在 method 类必须为 0。
22. **去卡通化**：禁止机器人、书本、风景照、浏览器小窗、圆柱数据库这类具象卡通插画；改用极简线条图标（`icon style=line`）、几何节点、张量立方体（`box3d`/`slab`）或真实数据缩略图（`asset`/`heatmap`/`render_grid`）。`style-audit`：`cartoonIcons` 必须为 0。
23. **极细描边**：结构描边 0.5–0.75pt（≈0.7–1.0px），浅灰 `#cbd5e1`/`#94a3b8` 或同色系深色；禁止粗黑描边大面积使用（`stroke-width > 1.2` 的占比 ≤ 20%）；文字/胶囊/矩阵框优先无边框浅色填充。`style-audit`：`thickStrokes`（>1.2px 占比）。
24. **计算图表达力，不靠大色块分区**：用张量/矩阵/向量/图结构的几何（3D 立方体、矩阵格、向量条、节点-边图、注意力连线）表达机制；面板底色面积 ≤ 35% 画布（`style-audit` `panelArea`），优先白底 + 留白 + 对齐基准线 + 清晰数据流箭头；留 15%–20% 呼吸留白（`geometry` `whitespace` ≥ 0.15）。
25. **零溢出**：文字/组件不得冲出所在面板或画布边界（`style-audit` `overflow` 必须为 0）；标题与下划线留 4–6px 间距；面板内边距 ≥ 12px。
26. **不重复内容**：同一组标签/结论不在两个面板重复出现（`style-audit` `dupContent` 必须为 0）。
27. **符号间距**：公式/文本里的关系符号（`≥ ≤ ⇒ → = +`）两侧留空格；写 `r_t \geq \tau \Rightarrow accept` 而不是 `r_t\geq\tau\Rightarrow accept`（`style-audit` `tightSymbols` 必须为 0）。
28. **真实数据缩略图**：医学/CV 图用真实灰度切片（`asset`）或 3D 体素网格（`box3d`/`slab`/`render_grid`），不用风景照图标；重建结果用真实灰度图或体素网格，不用几何形状占位；注意力矩阵不要画成完美对角（用合理的非对角权重）。

## 4. 改造清单

### P0（引擎 + 审计）——已完成
- `style-audit` 新增 round 14 检查：`codeBlocks`、`resultTables`、`lossCurves`、`cartoonIcons`、`panelArea`、`overflow`、`dupContent`、`tightSymbols`；`canvas figure=data` 豁免数据类图。
- 引擎 `canvas figure=method|data` 属性解析。
- `tests/tooling_tests.mjs` 覆盖上述全部检查（含 `figure=data` 豁免）。

### P1（重做 10 张生成图）
- 删掉所有 `*.py` 代码块、结果表、超参数表、Loss 曲线（`ablation_bars` 用 `figure=data` 保留数据内容）；腾出的空间放大核心计算模块（注意力权重连线、特征融合、状态更新路径）+ 15%–20% 留白。
- 去掉机器人/书本/风景照/浏览器小窗/圆柱数据库插画；改用极简线条图标、几何节点、张量立方体、真实灰度切片/体素网格。
- 描边统一 0.5–0.75pt 浅灰/同色系深色或去掉外框；面板底色面积 ≤ 35%；消除全部溢出与重复内容；修掉逐张缺陷（见 §2）。
- 逐张 `verify --design --strict --geometry` PASS + `style-audit` 0 告警（round 13/13b/13c/14 全部指标为 0/达标）。

### P2（流程）
- Planner 先看 3–5 张同图型顶会 Method Figure，抄「信息分工」（只讲数据流 + 核心创新）与「几何表达」（张量/矩阵/节点-边图），不抄「底部塞表格」。
- Critic 逐条对照 round 14 规则并渲染 PNG 目检溢出/贴边/重复。
