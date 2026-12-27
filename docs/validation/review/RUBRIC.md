# 四维盲评标准（Round PR 评审）

每轮 PR 必须附上 **Dev set 前/后** 与 **Holdout set 回归** 的四维盲评。评审者对「前/后」版本盲（只看图，不知道哪张是改后），对照原图（Track A）或论文方法描述（Track B）按 1–5 分打分。

| 维度 | 1 分 | 3 分 | 5 分 |
| --- | --- | --- | --- |
| **Faithfulness（忠实度）** | 结构/内容与原图或方法明显不符，缺关键模块 | 主要模块齐全，细节有偏差 | 模块、数据流、关键符号与原图/方法一致，细节准确 |
| **Conciseness（克制）** | 把代码块、结果表、超参表、Loss 曲线塞进主图，像实验看板 | 有少量非方法内容（如一张小表） | 只讲数据流与核心创新，信息做减法，留白充分 |
| **Readability（可读性）** | 文字/公式溢出容器、压线压盖、字号过小、对齐混乱 | 少量贴边或拥挤，整体可读 | 零溢出、零压盖、字号层级清晰、对齐基准线整齐 |
| **Aesthetics（审美）** | 高饱和撞色、粗黑描边、卡通图标、模板味 | 配色克制但描边/图标不够统一 | 低饱和学术配色、极细描边、无卡通违和图标、计算图几何有质感 |

## 自动化门禁（`scripts/qa_gate.mjs`）

| 检查 | 含义 | 门禁 |
| --- | --- | --- |
| `overflow` | 文字/公式冲出所在面板或画布 | 0（Dev 目标；Holdout 不退化） |
| `textOverlap` | 两个文字/公式框重叠 | 0（Dev 目标；Holdout 不退化） |
| `textLineCross` | 连线穿过文字框（有 halo/底色/芯片底的不算） | 0（Dev 目标；Holdout 不退化） |
| `arrowThroughNode` | 连线穿过非端点实心形状（沿边框走的线不算） | 0（Dev 目标；Holdout 不退化） |
| `codeResidue` | `[native code]`、`function(`、字面反斜杠、伪 LaTeX、免责批注 | 0 |
| `elementCount` | 可编辑矢量元素数 ≤1500、单一类型 ≤800、SVG ≤1.5MB | 通过 |

基线冻结在 `docs/validation/qa_gate/baseline.json`（`node scripts/qa_gate.mjs --set dev --freeze` / `--set holdout --freeze`）。每轮 PR 必须对比基线：Dev 改善、Holdout 不退化。

## 基准集划分（`docs/validation/benchmark_split.json`）

- **Dev set（复刻 11 张）**：C01、C02、A02、A03、F01、F02、P01、S01、S02、T01、T02 —— 用于诊断、迭代与修复。
- **Holdout set（复刻 8 张）**：A01、C03、HD01、F03、P03、P02、S03、T03 —— 严禁针对调优，只在每轮 PR 合并前回归验证。
- **生成 Dev（7 张）**：paper_diffupac、training_pipeline_3d、architecture_transformer、conceptual_compare、radial_taxonomy、taxonomy_tree、ablation_bars。
- **生成 Holdout（3 张）**：paper_wkm、agent_loop、pipeline_rag。

两组按图型分层（conceptual / architecture / framework / pipeline / teaser / taxonomy）。
