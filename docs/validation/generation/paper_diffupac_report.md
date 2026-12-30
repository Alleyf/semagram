# paper_diffupac — 重做为顶会 Method Figure（round 14）

## 0. 交付与结论

| 项 | 结果 |
| --- | --- |
| 论文 | **DiffuPac: Contextual Mimicry in Adversarial Packets Generation via Diffusion Model**（Jasni, Manada, Watabe；NeurIPS 2024） |
| 图类 | `canvas figure=method`（Method Figure：只讲数据流与核心创新，不做实验看板） |
| 产物 | `docs/validation/generation/paper_diffupac.sema`、`paper_diffupac.svg`（1160×760，62.7 KB，纯矢量）、本报告 |
| 生成冻结提交 | `gen/paper_diffupac-r14` 分支 HEAD（提交信息 `Redo paper_diffupac as a Method Figure (round 14)`，父提交 `9772403b8` = `feat/round-13`；仅含本图 `.sema` + `.svg` + `_report.md`） |
| 最终 `verify --design --strict --geometry` | **PASS**（`ok=true`，`strict=true`，`mode=full`；`deliveryReady=false` 仅因未跑 `--open` PowerPoint 实测） |
| `detail-audit` | **PASS**：`micro=22 / types=6 / textBlocks=0 / ratio=1.00 / concrete=illustration/threeD/data/tokens/math` |
| `pptx-audit` | **PASS**：`shapes=431 equations=13 fonts=Arial/Cambria Math` |
| `style-audit` | **0 告警**（round 13/13b/13c/14 全部指标见 §1） |
| `geometry` | **PASS 且 clean=true**：`overlap=0 / crossings=0 / labels=0/0 / contrast=4.66`；advisory 全绿：`obstacles=0`、`whitespace=0.209`（coverage 0.791）、alignment 0.809/0.861、hierarchy `[25,21,19,17]` 单调、palette chromatic=8、colorblind 0/0 |
| `complexity` | **PASS**：`primitives=423`（rect 198 / text 169 / line 30 / path 19 / polygon 7），SVG 62.7 KB（上限 1500 / 800 / 1536 KB） |
| 图像密度（PIL 口径，原尺寸） | 非白 0.461、粉彩 0.361、暗部 0.019、高饱和面积 0.040、彩色像素平均饱和度 0.206 |
| 迭代轮次 | 4 轮渲染目检（r1 初稿 → r2 修热图 y 标签出界/芯片贴边/色条与图例间距 → r3 加 embedding 求和连接线 → r4 修 `t=6`/`t=T` 标签相撞与连接线间距） |
| 与 P01 的 review（提交后对比） | `meanAbs=42.28 / ssim=0.3747 / inkIoU=0.112 / inkIoU_soft=0.097 / diffInkPixels=230975`（aspectDelta 12.95%，ink-fit 拒绝配准；design 对比仅咨询） |

---

## 1. 最终审计指标

### 1.1 `style-audit`（0 告警）

| 组 | 指标 |
| --- | --- |
| round 14 Method Figure | `figureKind=method`、`codeBlocks=0`、`resultTables=0`、`lossCurves=0`、`cartoonIcons=0`、`panelArea=0.30`、`overflow=0`、`dupContent=0`、`tightSymbols=0`、`thickStrokes=0` |
| round 13 论文图风格 | `figureTitle=0`、`subtitle=0`、`venueBadge=0`、`panelShadow=0`、`panelRxUniform=0`、`iconTiles=0`、`genericLabels=0`、`textScale=1.47`、`mediaArtifacts=2` |
| round 13b | `nativeCode=0`、`pseudoMath=0`、`disclaimers=0`、`aspectRatio=1.53`、`equalPanels=0` |
| round 13c | `mathLeak=0` |
| 版式/质感 | `bands=1`、`panels=0`、`saturatedPanels=0`、`skewCards=0`、`dots=3`、`prose=0`、`blockArrows=0`、`dashed=2`、`headerBars=0`、`cardGrid=1`、`flowArrows=9`、`whiteCards=1`、`dashedZones=4`、`stepBadges=3`、`assets=0`、`customIllustrations=4`、`icons=0`、`threeD=1`、`genericIcons=0`、`placeholderTokens=0`、`shadowDensity=0`、`rxUniformity=0` |
| 像素/字体/线宽 | `pastelArea=0.34`、`satArea=0`、`whiteArea=0.65`、`medianTextPctW=1.47`（阈值 1.0）、`grayTextPct=0`、`inkStrokePct=98`、`fills=23`、`hueFamilies=4`、`saturatedHues=4`、`typeSizes=5`（4 级正文 + step_badge 内部字号）、`textColors=5`、`strokeWidths=1`（SVG 级只统计 rect/polygon/circle/path 的显式 sw=0.8）、`radii=2`（4/6）、`nearAlign=0` |

### 1.2 `geometry`

- `atoms=214 text=92 shapes=116 edges=0`
- `overlap=0 crossings=0 labelOcclusion=0/0`
- `whitespace=0.209`（coverage 0.791，≥0.15）
- `alignment: within 0.5px of 4px grid=0.809 sharedEdges=0.861`
- `hierarchy: sizes=[25, 21, 19, 17] monotone=true`
- `contrast: min=4.66 violations=0`
- `palette: chromatic=8 neutral=9 colorblind=0`
- `obstacles=0`（无 `edge` 原子；跨面板/反馈箭头均为手工正交线，不穿子框/文字）

---

## 2. 论文方法摘要（读到的要点）

- **问题**：现有对抗包生成方法（Traffic Manipulator = GAN+PSO、TANTRA = LSTM、RL 等）假设攻击者能访问 NIDS 分类器/特征提取器；DiffuPac 在**对 NIDS 零先验知识**（classifier-free）下生成能逃逸检测的对抗包。
- **三阶段**（§3）：
  1. **Pcap Preprocessing**（§3.1）：pcap 按 IP/端口/协议切成 session（双向流）→ 再切成单向流 src-to-dst / dst-to-src；每字节转 hex，用 WordPiece 分词（token 0–65535，词表 65536），加 `[CLS] [SEP] [PAD] [MASK]`；每条流只取前 3 个包（每 session 6 个包）。
  2. **Pre-training**（§3.2）：输入 = Token + Position + Segment 三种 embedding 相加（各 768 维）；BERT 12 层 / 12 头 / 768 维 / 最大长度 512。两个预训练任务：**MUM**（Masked Unidirectional Flow Model，15% mask，80/10/10 替换策略，NLL）与 **SSP**（Same Sequence-origin Prediction，判断包对是否同向连续，二分类 BCE）；`L = L_MUM + L_SSP`。
  3. **Fine-tuning with Diffusion Model**（§3.3）：用预训练 BERT 嵌入 normal `S_ben` 与 malicious `S_mal`，按相似度阈值 τ=0.9（FAISS）找上下文对齐的配对，拼成 `S_benmal`，`z_0 = EMB(S_benmal)`；**Targeted noising**：`z_t = x_t ⊕ y_t`，前向 `q(z_t|z_{t-1})` 只对 malicious 部分加噪，normal 部分保持干净；**Reverse**：BERT 作为去噪引擎，`p_θ(z_{t-1}|z_t)`，优化 `L_VLB`，classifier-free guidance；**Model dictionary** 区分 mutable（TCP flags、TTL、window size）与 immutable（5-tuple、payload）字段。
- **实验**（§4）：Kitsune + CICIDS-2017；6 类攻击 × 6 个分类器（KitNET/DT/IF/MLP/SVM/LR）× 2 个特征提取器（AfterImage/CICFlowMeter）；指标 MER = 1 − N_adv/N_mal。DiffuPac 总体平均高 **6.69 pp**；Table 2(a) Botnet/CICFlowMeter 的 MER 属于论文 Table 1/实验章节，**本轮主图不再放结果表/柱状图**。

---

## 3. Retriever：文档与同类顶会原图

- 读了 `docs/GENERATION_GAP_ANALYSIS_R14.md`、`docs/STYLE_GUIDE.md` §0（28 条硬规则，重点 21–28）、`docs/TOP_CONFERENCE_ANATOMY.md`、`docs/DSL_SPEC.md`、`docs/ATOM_CATALOG.md`、`skills/semagram-figure/SKILL.md`，以及 `style-audit.mjs` 的 round 14 检查实现（`codeBlocks`/`resultTables`/`lossCurves`/`cartoonIcons`/`panelArea`/`overflow`/`dupContent`/`tightSymbols`/`thickStrokes`）。
- 用 `read` 目检了 4 张 `docs/gallery/*.webp`（均非 P01；生成阶段未打开 `benchmark/originals/P01.jpg`，也未打开 `P01.webp`）：

| 图 | 类别 | 观察到的可借用技法 | 本图落地 |
| --- | --- | --- | --- |
| A02（NeurIPS 2024） | architecture | 白底 + 细线框 + 矩阵/注意力格 + token 行；信息密度高但不塞结果表 | 白底 + 细描边 BERT 框 + token 芯片行 + 12×8 热图 |
| HD12（NeurIPS 2026） | pipeline | 顶部扩散链 `z_t → DaTMe → z_{t-1} → … → image`；下方虚线框内角色分配/源补全；小曲线与色格；无底部实验看板 | 顶部三阶段数据流 + 底部虚线框 Targeted Noising 机制条（热图 + 公式） |
| HD13（ICLR 2027） | pipeline | 白底 + 虚线分组框 + 小色块 token 网格 + 细箭头 + 内联公式；只讲方法 | 虚线阶段分隔 + 细箭头 + 真实 token/hex 芯片 + `q`/`p_θ`/`L_VLB` |
| P03（NeurIPS 2025） | pipeline | 大示例图作锚点、编号步骤、左右对照；不把实验表塞进主图 | 三阶段编号徽章 + BERT 主锚点 + 扩散链；删掉结果表/柱状图 |

---

## 4. Planner：结构规划（10 行）

1. **画布与网格**：1160×760（宽高比 1.53，落在 1.3–1.8）；`bg=#ffffff font=arial rect_rx=0 snap=4 figure=method`；外边距 24，列间距 24，主区与底部机制条间距 16。
2. **三列不等宽 + 底部机制条**：左列 `Pcap Preprocessing`（x=24..276，w=252，21.7%W，平涂浅蓝 `#eaf4ff`）；中列 `Pre-training`（BERT 白框 x=300..788，w=488，42.1%W，白底 + 0.8px 细墨边 `rx=4`）；右列 `Fine-tuning with Diffusion Model`（x=812..1136，w=324，27.9%W，平涂浅琥珀 `#fff6df`）；底部 `zone` 虚线机制条（x=24..1136，y=552..728，w=1112，h=176，白底虚线框）。
3. **面板底色面积**：仅 2 个 `panel style=paper`（252×456 + 324×456 = 262,656 px² = 29.8% 画布，`panelArea=0.30` ≤0.35）；BERT 白框不计入面板底色；底部用虚线 `zone` 而非色块。
4. **主锚点（≥10%W × 18%H）**：中列 BERT 白框 488×456（42.1%W × 60.0%H），内部 Token/Position/Segment 三行芯片 + 求和连接线 + `+` 算子、3D `slab`（12 层 Transformer，190×56）、Hidden 行、MUM/SSP 两个琥珀头。
5. **次锚点（≥6%W）**：底部 12×8 Targeted Noising 热图 300×128（25.9%W × 16.8%H，含 σ 色条与 0/0.5/1 刻度）；右列扩散链 6 行圆点序列（`S_ben`/`S_mal`/`S_benmal`/`z_0`/`z_{t-1}`/`z_t`/`z_T`）；左列 3×8 几何字节格 + 真实 hex 芯片行。
6. **主流程方向与跨面板箭头**：左→中→右→底部机制条。跨面板箭头 3 条：左→中（x=276→300，y=300）、中→右（x=788→812，y=300）、右→底部（x=976，y=540→556）；列内纵向箭头 11 条（左列 4、中列 4、右列 3）+ 扩散 forward/reverse 2 条 + FAISS 连接折线 1 条。
7. **虚线分隔**：2 条列间竖虚线（x=288、x=800，`dash="3,3"`）+ 1 个底部机制条虚线 `zone` + 1 个 `z_t` 恶意半段虚线框（`dash="3,3"`），共 4 处（`dashedZones=4`，`dashed=2`）。
8. **编号步骤**：3 个 `illustration kind=step_badge`（1 蓝 `#1d4ed8`、2 绿 `#047857`、3 琥珀 `#b45309`，r=10，size=24），放在阶段标题左侧；阶段标题在面板外白底上（y=52/76），彻底避免标题冲出面板。
9. **真实产物（≥2 类，实际 2 类 + 真实数据）**：`heatmap`（12×8 targeted-noising 机制热图，x 轴 12 个真实 hex 字节 `50/C0/75/A8/1F/9B/7D/A1/3C/8E/4F/2B`，y 轴扩散步 `t=0/2/4/T`）、`illustration kind=packet_dots`（包序列圆点阵，绿/红/蓝）；另有真实 hex `5056/C05A/7508/A814`、WordPiece `[CLS]/5056/C05A/[SEP]`、`h[CLS]…h[SEP]`、`S_ben/S_mal/S_benmal`、`z_0/z_{t-1}/z_t/z_T`、`q/p_θ/L_VLB`。
10. **色系（≤3 + 1 警示色）与字号**：蓝（预处理 / BERT / Gaussian noise）、绿（normal / Position embedding / 预训练徽章）、琥珀（扩散 / MUM/SSP / forward / 热图高值）、红（malicious / 逃逸 / 警示）；中性墨 `#111827/#1e293b/#475569`。4 级字号 25（BERT 主锚点，2.16%W）/ 21（阶段标题，1.81%W）/ 19（模块标题、公式、主标签，1.64%W）/ 17（正文、芯片、图例、热图标签，1.47%W）；步长 1.19 / 1.105 / 1.118；中位 1.47%W（`textScale`）≥1.4%W。留白 20.9%（`geometry whitespace=0.209`）。

---

## 5. Stylist / Visualizer：关键实现

- **删掉实验看板**：无 `table`（Evasion Rate 结果表）、无 `grouped_bars`（Evasion Rate 柱状图）、无 `curve`、无 `code`/`code_window`；`codeBlocks=0 resultTables=0 lossCurves=0`。结果属于论文 Table 1，主图只保留方法数据流与核心机制。
- **去卡通化**：删掉 `pcap_stack`/`doc_stack`；左列改用 3×8 几何字节格（24 个 16×14 小 `rect`，白/浅蓝交替，0.8px 细墨边）+ 真实 hex 芯片行；保留 `step_badge` 与 `packet_dots`（均不在 `CARTOON_KINDS`）；`cartoonIcons=0`。
- **极细描边**：结构描边统一 `#1e293b sw=0.8`（同色系深色，≈0.6pt）；虚线分隔/`zone` 用 `#94a3b8 sw=0.8`；箭头 `sw=1.2`（≤1.2，`thickStrokes=0`）；无粗黑描边大面积使用；`inkStrokePct=98`。
- **计算图表达力**：BERT 框内 Token/Position/Segment 三行芯片 → 右侧竖线 + 3 条短横线汇入 `+` 算子（表达 embedding 相加）→ 3D `slab`（6 阶蓝渐变，12 层 Transformer）→ Hidden 行 → MUM/SSP 头；右列 6 行圆点序列（4 绿 normal / 4 红 malicious / 4 绿+4 红 `S_benmal` / 4 绿+红蓝混合 `z_{t-1}` / 4 绿+蓝红 `z_t`（恶意半段琥珀虚线框）/ 4 绿+4 蓝 `z_T`）；底部 12×8 热图（前 4 列 normal 字节保持低 σ，后 8 列 malicious 字节随扩散步 t 从 0.20 升到 0.97）。
- **零溢出**：阶段标题移到面板外白底（y=52/76）；面板内所有文字/公式/芯片距面板边 ≥12px；热图 y 标签右对齐到 x=70（距 `zone` 左边界 24 有 17.5px）；`overflow=0`。
- **不重复内容**：`src → dst,dst → src` 只在左列 `Session split` 出现一次；SSP 头改用 `5056,7508` 包对芯片；`dupContent=0`。
- **符号间距**：`Byte → hex`、`FAISS · cos ≥ 0.9` 关系符号两侧留空格；公式 `q(z_t \mid z_{t-1})`、`p_\theta(z_{t-1} \mid z_t)`、`L_{VLB} = \sum_{t} \| z_0 - f_\theta(z_t, t) \|^2` 全部用 `math` 原子；`tightSymbols=0`、`pseudoMath=0`、`mathLeak=0`。
- **修掉 round 13 逐张缺陷**：
  - `Pcap Preprocessing` 标题冲出面板 → 阶段标题移到面板外白底，面板内不再放标题。
  - 热图色条顶部 `σ` 与图例 `noise` 撞车 → 热图右移（x=76，w=300），色条在 x=384..392，`σ` 在 x=388 y=572；图例整体移到 x=452..720（`normal`/`malicious`/`noise`），与 `σ`/刻度无重叠。
  - `malicious` 紧贴红点序列 → 标签 x=828（宽 85.7px，结束 913.7），红点首点圆心 x=936（左缘 930），留 16px 间距。
  - `FAISS` 悬空无连接线 → 加 `FAISS · cos ≥ 0.9` 节点（`rect x=860 y=180 w=168 h=28 rx=6`），从 `S_ben`/`S_mal` 右侧引出正交折线 `M1044 124 L1052 124 L1052 196 L1032 196`（箭头指入节点右缘），节点底部箭头指向 `S_benmal`。
  - `src→dst,dst→src` chip_row 重复 → 只保留左列一处，SSP 改用 `5056,7508`。
- **公式（`math`，13 条）**：`d = 768`、`S_{ben}`、`S_{mal}`、`S_{benmal}`、`z_0`、`z_{t-1}`、`z_t`、`z_T`、`q(z_t \mid z_{t-1})`、`p_\theta(z_{t-1} \mid z_t)`、`L_{VLB} = \sum_{t} \| z_0 - f_\theta(z_t, t) \|^2`（底部机制条与右列各一处 `q`/`p_θ`，共 13 条 `math` 原子，PPTX `equations=13`）。
- **线宽/圆角/阴影**：显式线宽 2 级（0.8 结构/虚线、1.2 箭头）；圆角 2 级（4 BERT 框/虚线框/`zone`、6 芯片/MUM/SSP/FAISS 节点）；阴影 0 处（完全平涂）；无渐变标题条；仅 `slab` 6 阶蓝渐变与热图色带。
- **配色与图例**：蓝 `#1d4ed8`/`#3b82f6`、绿 `#059669`/`#047857`、琥珀 `#b45309`、红 `#be123c`/`#fb7185`、中性墨 `#111827/#1e293b/#475569`；`hueFamilies=4`、`saturatedHues=4`、`palette chromatic=8`、`colorblind 0/0`；图例覆盖 normal/malicious/noise（底部圆点 + 文字）、σ（热图 colorbar）、forward/reverse（箭头 + 彩色公式）。

---

## 6. Critic：生成阶段迭代记录（4 轮）

| 轮次 | 改动 | 审计/目检结果 |
| --- | --- | --- |
| r1（初稿） | 按 Planner 重写 1160×760：删 `table`/`grouped_bars`/`pcap_stack`/`doc_stack`；三列 + 底部虚线机制条；阶段标题移到面板外；几何字节格 + 真实 hex；BERT 白框 + 3 行 embedding + 求和 `+` + `slab` + Hidden + MUM/SSP；右列扩散链 + FAISS 连接折线 + forward/reverse；底部 12×8 热图 + σ 色条 + 图例 + `L_VLB`/`q`/`p_θ` | `verify --design --strict --geometry` **PASS**；`style-audit` **0 告警**（`panelArea=0.30`、`overflow=0`、`dupContent=0`、`tightSymbols=0`、`thickStrokes=0`、`cartoonIcons=0`、`codeBlocks=0`、`resultTables=0`、`lossCurves=0`）；目检发现：① 热图 y 标签 `t=0` 左缘 x≈21.5 冲出 `zone` 左边界（x=24）；② `packet_dots` 与 FAISS 连接折线过近；③ `slab` 4 色循环导致底部又变浅；④ `h[SEP]` 在 w=56 芯片里贴边；⑤ 左列 `[CLS]`/`[SEP]` 在 w=44 芯片里贴边 |
| r2 | 热图 x=56→76、w=312→300（y 标签右缘 70，距 `zone` 左边界 17.5px）；图例 x=448/540/660→452/544/664；`packet_dots` size 48→56、y=104→100；FAISS 折线 x=1060→1052；`slab` 改 6 阶蓝渐变（`#eaf4ff,#dbeafe,#bfdbfe,#93c5fd,#3b82f6,#1d4ed8`）；Hidden 芯片 x=404→396、w=56→58；左列 hex/WordPiece 芯片 w=44→50；`65,536` x=236→256 | `style-audit` **0 告警**；`verify` **PASS**；目检：热图 y 标签回到 `zone` 内、芯片文字不再贴边、`slab` 渐变连续；发现 `t=6` 与 `t=T` 两行相邻标签相撞（行高 13.6px < 17px 字号） |
| r3 | 在 BERT embedding 三行右侧加求和连接线（竖线 x=744 + 3 条短横线 + `+` 移到 cx=756），表达 Token+Position+Segment 相加；热图 y 标签改 `t=0,,t=2,,t=4,,t=6,t=T` | `style-audit` **0 告警**；`verify` **PASS**；目检：`t=6` 与 `t=T` 仍相撞（相邻两行）；连接线距芯片右缘仅 10px 偏挤 |
| r4（最终） | 热图 y 标签改 `t=0,,t=2,,t=4,,,t=T`（跳过第 5、6 行，`t=T` 与 `t=4` 间隔 3 行 = 41px）；求和连接线 x=744→748、`+` cx=756→760（距芯片 14px、距 BERT 框右缘 16px） | `style-audit` **0 告警**；`verify --design --strict --geometry` **PASS**；geometry clean=true、`obstacles=0`、`whitespace=0.209`；目检：热图标签 `t=0/t=2/t=4/t=T` 间距均匀、`σ` 与图例无碰撞、连接线清晰、无溢出/贴边/重复；**冻结提交（`gen/paper_diffupac-r14` HEAD）** |

审计拦截项：本轮 `style-audit` 从 r1 起即 **0 告警**，没有审计拦截项；问题均由 Critic 渲染 PNG 目检发现（热图 y 标签出界、`t=6`/`t=T` 相撞、芯片文字贴边、`slab` 渐变循环、连接线偏挤）。这说明 round 14 审计对 `zone` 内热图标签溢出、`chip_row` 文字贴边、热图相邻 y 标签相撞仍无检查（见 §8 gap）。

---

## 7. round 14 硬规则自检表（最终 r4）

| # | 硬规则 | 本图证据 | 判定 |
| --- | --- | --- | --- |
| 1 | 主图只讲方法与创新，不做实验看板 | `figureKind=method`；`codeBlocks=0 resultTables=0 lossCurves=0`；无 `table`/`grouped_bars`/`curve`/`code`；结果表/柱状图已删，空间给 BERT 主锚点、扩散链与 12×8 热图 | ✅ |
| 2 | 去卡通化 | `cartoonIcons=0`；无 `pcap_stack`/`doc_stack`/`robot`/`book`/`photo_frame`/`database` 等；用几何字节格（24 个小 `rect`）、`slab` 张量块、`heatmap`、`packet_dots`、`step_badge` | ✅ |
| 3 | 极细描边 | 结构描边 `#1e293b sw=0.8`（≈0.6pt），虚线 `#94a3b8 sw=0.8`，箭头 `sw=1.2`；`thickStrokes=0`（≤0.2）；无粗黑描边大面积使用 | ✅ |
| 4 | 计算图表达力，不靠大色块分区 | 2 个平涂面板 29.8% 画布（`panelArea=0.30` ≤0.35）；白底 + 虚线分隔 + 对齐基准线 + 数据流箭头；张量 `slab`、矩阵/热图、向量芯片行、圆点序列、求和连接线 | ✅ |
| 5 | 零溢出 | `overflow=0`；阶段标题在面板外；面板内边距 ≥12px；底部 `zone` 距画布下边缘 32px；标题与下划线（无下划线）无贴字 | ✅ |
| 6 | 不重复内容 | `dupContent=0`；`src → dst,dst → src` 只在左列出现一次；SSP 用 `5056,7508` | ✅ |
| 7 | 符号间距 | `tightSymbols=0`；`Byte → hex`、`FAISS · cos ≥ 0.9` 两侧留空格；公式全部 `math` 原子 | ✅ |
| 8 | 真实数据缩略图 | 12×8 热图用真实 hex 字节标签与扩散步；`packet_dots` 绿/红/蓝；真实 hex `5056/C05A/7508/A814`、`[CLS]/5056/C05A/[SEP]`、`h[CLS]…h[SEP]`；无风景照/占位几何形状 | ✅ |
| 9 | round 13/13b/13c 规则 | `figureTitle=0 subtitle=0 venueBadge=0 panelShadow=0 panelRxUniform=0 iconTiles=0 genericLabels=0 textScale=1.47 mediaArtifacts=2 nativeCode=0 pseudoMath=0 disclaimers=0 aspectRatio=1.53 equalPanels=0 mathLeak=0`；`geometry obstacles=0`；One-Example-Through-All（同一 pcap 流 `capture.pcap → src → dst/dst → src → 5056/C05A/7508/A814 → [CLS]/5056/C05A/[SEP] → h[CLS]…h[SEP] → S_ben/S_mal/S_benmal → z_0→z_{t-1}→z_t→z_T → adversarial packet`）；规范英文 + Arial + Times 数学字体 | ✅ |
| 10 | 留白 | `geometry whitespace=0.209`（≥0.15）；`pastelArea=0.34`（≤0.45）；`satArea=0`（≤0.10） | ✅ |

---

## 8. 与 P01 的对比（生成冻结提交之后才打开 P01）

原图位置：`E:/aivec-studio/benchmark/originals/P01.jpg`（1010×576，aspect 1.75）。生成阶段未打开 P01.jpg / P01.webp；提交后才打开对比。

### 8.1 结构对照

| 维度 | P01 原图 | 本图 r4 |
| --- | --- | --- |
| 信息分工 | 三列：Pcap Preprocessing → Pre-training → Fine-tuning；无结果表/柱状图/代码块 | 同三列 + 底部 Targeted Noising 机制条；同样无结果表/柱状图/代码块 |
| 左列 | pcap 文件堆插画 → Session → Src-to-dst/Dst-to-src → Hex → Tokenization | 几何 3×8 字节格 → Session split → `src → dst`/`dst → src` → Byte → hex（真实 hex 芯片）→ WordPiece（`[CLS]/5056/C05A/[SEP]`） |
| 中列 | BERT 大框：底部 Token/Position/Segment embedding → 向上进 BERT → 顶部 Hidden → 顶部 SSP/MUM 头 | BERT 白框：顶部 Token/Position/Segment embedding + 求和连接线 → 向下进 `slab`（12 层 Transformer）→ Hidden → 底部 MUM/SSP 头 |
| 右列 | Normal/Malicious 包序列 → 上下文配对 → 拼接 → `S_ben`/`S_mal` → `z_0 → z_{t-1} → z_t → z_T`；`q(z_t|z_{t-1})`、`p_θ(z_{t-1}|z_t)`；forward/reverse；Gaussian Noise 图例 | 同扩散链 + `FAISS · cos ≥ 0.9` 检索节点（带连接折线）+ 12×8 Targeted Noising 热图（σ 色条 + normal/malicious/noise 图例）+ `L_VLB` 公式 |
| 风格 | 蓝/黄/绿粉彩标题条 + 深色粗描边 + 卡通 pcap 文件堆 + 浅蓝 BERT 大底 | 白底 + 2 个平涂面板（30%）+ 0.8px 细描边 + 无卡通插画 + 无标题条/阴影；阶段标题在面板外 |

### 8.2 review 指标（`review.mjs --ref P01.jpg --cand r4.png --json`）

| 指标 | P01 vs round 13 图（r4） | P01 vs 本图 r4 |
| --- | --- | --- |
| meanAbs | 44.93 | **42.28** |
| ssim | 0.3547 | **0.3747** |
| inkIoU | 0.135 | 0.112 |
| inkIoU_soft | 0.118 | 0.097 |
| diffInkPixels | 232279 | **230975** |
| candidateFit | scale 0.758, aspectDelta 0.1295 | scale 0.758, aspectDelta 0.1295 |
| ink-fit | 拒绝（14.5%） | 拒绝（13.3%） |
| residual（share） | missing 59.2% / extra 16.8% / tone 16.3% / bg 3.8% / shade 3.9% | missing 64.1% / extra 12.6% / tone 14.7% / bg 5.9% / shade 2.7% |

> 说明：本图宽高比 1.53 vs P01 1.75（底部机制条使画面更高），aspectDelta 12.95% > 8%，ink-fit 拒绝墨迹配准，像素指标只能作结构差异参考。与 round 13 相比，`meanAbs`（42.28 vs 44.93）、`ssim`（0.3747 vs 0.3547）、`diffInkPixels`（230975 vs 232279）略好，`inkIoU`/`inkIoU_soft` 略低（因删掉底部结果表/柱状图、改为白底机制条，墨迹分布更稀疏）；本轮目标是 Method Figure 气质与 round 14 硬规则，不是像素复刻。

---

## 9. 引擎与流程 gap 清单

1. **热图 y 标签无自动抽稀**：`heatmap` 对 `ylabels` 逐行绘制；8 行 × 128px 高（行高 13.6px）配 17px 字号时，相邻行标签必相撞。本轮用空标签 `t=0,,t=2,,t=4,,,t=T` 手动跳过行；建议引擎支持 `ylabel_step=` 或按行高自动抽稀。
2. **热图 colorbar 标题固定在上方**：`colorbar_title` 只要 `y - hlsz - 3 >= 2` 就画在色条上方，无法放到右侧/内部；图例必须手工避让（本轮图例移到 x=452 才与 `σ` 错开）。建议支持 `colorbar_title_pos=top|right`。
3. **`chip_row` 无自适应宽度/溢出提示**：固定 `w=` 下 `[CLS]`（17px）需要 ≥50px、`h[SEP]` 需要 ≥58px，否则文字贴边；本轮手工把左列芯片 w 44→50、Hidden 芯片 w 56→58。建议按文本测量自动加宽或 lint 提示。
4. **`overflow` 检查不覆盖 `zone`/`rect` 容器与数据原子标签**：只检查中心落在 `panel` 内的 `text/math/illustration/icon/circle/dot`；热图 y 标签冲出 `zone` 左边界、`chip_row` 文字贴边、热图相邻标签相撞均不会被审计拦截（本轮靠 PNG 目检发现）。建议把 `zone` 纳入容器、把 heatmap 标签与 chip_row 文本纳入溢出/碰撞检查。
5. **`panelArea` 只统计 `panel` 行**：大面积浅色 `rect` 可绕过 35% 限制；建议同时统计面积 ≥3% 画布的浅色 `rect`。
6. **`thickStrokes`/`strokeWidths` 的 SVG 级统计不含 `line`**：`line` 的 `sw` 不计入 `thickStrokes`（只统计 rect/polygon/circle/path）；本轮所有线宽 ≤1.2 所以无影响，但粗箭头线可能漏检。
7. **`math` 宽度估算偏保守**：`overflow` 用 `plain.length * size * 0.56` 估算公式宽度，`L_VLB` 在 19px 下估算 383px，放进 324px 右列会判溢出，因此移到 1088px 宽的底部机制条；建议用实际渲染宽度或更贴近的估算。
8. **`mediaArtifacts` 对 method 图偏严**：`heatmap` 只算 1 类，必须再放一个 `mediaKinds` 插图（本轮放 `packet_dots`）；`slab`/`box3d` 不计入 `mediaArtifacts`。建议把 3D 张量块计入真实产物，或允许 `heatmap` + `slab` 组合。
9. **共享 worktree 的分支冲突（流程 gap）**：本轮多个 round 14 subagent 共用同一个 checkout 并互相切换分支，导致我的提交最初落在 `gen/taxonomy_tree-r14`、taxonomy_tree 的提交落在 `gen/paper_diffupac-r14`。已用 `git commit-tree` + `git update-ref` 把本图提交整理为 `gen/paper_diffupac-r14` 上的单个提交（父提交 `9772403b8`，仅含 `paper_diffupac.sema/.svg/_report.md`）并指向 `gen/paper_diffupac-r14`，同时把 `gen/taxonomy_tree-r14` 恢复到 `a19b0d22e`。建议每个 subagent 用独立 `git worktree add`，避免共享 checkout 的 HEAD/index 互相覆盖。
10. **`step_badge` 内部字号计入 `typeSizes`**：4 级正文（25/21/19/17）+ step_badge 内部字号使 `typeSizes=5`；不影响阈值（≤7），但统计口径可排除 illustration 内部文本。
