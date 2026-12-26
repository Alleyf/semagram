# paper_diffupac — 按论文图风格重做 DiffuPac 主图（round 13）

## 0. 交付与结论

| 项 | 结果 |
| --- | --- |
| 论文 | **DiffuPac: Contextual Mimicry in Adversarial Packets Generation via Diffusion Model**（Jasni, Manada, Watabe；NeurIPS 2024） |
| 产物 | `docs/validation/generation/paper_diffupac.sema`、`paper_diffupac.svg`（1160×760，67 KB，纯矢量）、本报告 |
| 最终 `verify --design --strict --geometry` | **PASS**（`ok=true`，`strict=true`，`mode=full`；`deliveryReady=false` 仅因未跑 `--open` PowerPoint 实测） |
| `detail-audit` | **PASS**：`micro=24 / types=7 / textBlocks=0 / ratio=1.00 / concrete=illustration/threeD/data/tokens/math` |
| `style-audit` | **0 告警**（`figureTitle=0 subtitle=0 venueBadge=0 panelShadow=0 panelRxUniform=0 iconTiles=0 genericLabels=0 textScale=1.64 mediaArtifacts=5 nativeCode=0 pseudoMath=0 disclaimers=0 aspectRatio=1.53 equalPanels=0`；`headerBars=0 cardGrid=1 whiteCards=1 panels=0 flowArrows=3 dashedZones=5 stepBadges=3 pastelArea=0.16 satArea=0 hues=4/4 typeSizes=5 textColors=5 strokeWidths=3 radii=4 nearAlign=0 medianTextPctW=1.47 inkStrokePct=98`） |
| `geometry` | **PASS 且 clean=true**：`overlap=0 / crossings=0 / labels=0/0 / contrast=4.65`；advisory 全绿：`obstacles=0`、coverage 0.848、alignment 0.763/0.786、hierarchy 4 级单调（25/21/19/17，步长 1.19/1.105/1.118）、palette chromatic=7、colorblind 0/0 |
| `complexity` | **PASS**：`primitives=479`（rect 205 / text 191 / line 47 / path 29 / polygon 7），SVG 67 KB（上限 1500 / 800 / 1536 KB） |
| 图像密度（PIL 口径，原尺寸） | 非白 0.540、粉彩 0.412、暗部 0.027、平均饱和度 0.193、彩色像素平均饱和度 0.456、高饱和面积 0.044 |
| 迭代轮次 | 4 轮渲染目检（r1 初稿 → r2 标题 25→21、修 `\sum_t` 为 `\sum_{t}`、修标签/热图/右列重叠 → r3 面板 `#f8fbff`→`#f0f7ff` → r4 打开 P01 后 BERT 21→25px + 2 条淡网络线） |
| 生成冻结提交 | `b8e97a0e7`（r3，sema+svg；打开 P01 之前） |
| 最终提交 | 见文末（r4 收尾 + 本报告） |
| 与 P01 的 review（最终 r4） | `meanAbs=44.93 / ssim=0.3547 / inkIoU=0.135 / inkIoU_soft=0.118 / diffInkPixels=232279`（aspectDelta 12.95%，ink-fit 拒绝配准；design 对比仅咨询） |

---

## 1. 论文方法摘要（读到的要点）

- **问题**：现有对抗包生成方法（Traffic Manipulator = GAN+PSO、TANTRA = LSTM、RL 等）假设攻击者能访问 NIDS 分类器/特征提取器；DiffuPac 在**对 NIDS 零先验知识**（classifier-free）下生成能逃逸检测的对抗包。
- **三阶段**（§3）：
  1. **Pcap Preprocessing**（§3.1）：pcap 按 IP/端口/协议切成 session（双向流）→ 再切成单向流 src-to-dst / dst-to-src；每字节转 hex，用 WordPiece 分词（token 0–65535，词表 65536），加 `[CLS] [SEP] [PAD] [MASK]`；每条流只取前 3 个包（每 session 6 个包）。
  2. **Pre-training**（§3.2）：输入 = Token + Position + Segment 三种 embedding 相加（各 768 维）；BERT 12 层 / 12 头 / 768 维 / 最大长度 512。两个预训练任务：**MUM**（Masked Unidirectional Flow Model，15% mask，80/10/10 替换策略，NLL）与 **SSP**（Same Sequence-origin Prediction，判断包对是否同向连续，二分类 BCE）；`L = L_MUM + L_SSP`。
  3. **Fine-tuning with Diffusion Model**（§3.3）：用预训练 BERT 嵌入 normal `S_ben` 与 malicious `S_mal`，按相似度阈值 τ=0.9（FAISS）找上下文对齐的配对，拼成 `S_benmal`，`z_0 = EMB(S_benmal)`；**Targeted noising**：`z_t = x_t ⊕ y_t`，前向 `q(z_t|z_{t-1})` 只对 malicious 部分加噪，normal 部分保持干净；**Reverse**：BERT 作为去噪引擎，`p_θ(z_{t-1}|z_t)`，优化 `L_VLB`，classifier-free guidance；**Model dictionary** 区分 mutable（TCP flags、TTL、window size）与 immutable（5-tuple、payload）字段。
- **实验**（§4）：Kitsune + CICIDS-2017；6 类攻击 × 6 个分类器（KitNET/DT/IF/MLP/SVM/LR）× 2 个特征提取器（AfterImage/CICFlowMeter）；指标 MER = 1 − N_adv/N_mal。DiffuPac 总体平均高 **6.69 pp**；Table 2(a) Botnet/CICFlowMeter 的 MER：KitNET 37.24/50.69/46.48、DT 35.88/49.62/60.98、IF 39.78/42.93/49.71、MLP 41.05/53.87/63.05、SVM 88.79/91.95/64.49、LR 24.72/30.52/42.08（GAN&PSO / TANTRA / Ours）。

---

## 2. Retriever：文档与同类顶会原图

- 读了 `docs/GENERATION_GAP_ANALYSIS_R13.md`、`docs/STYLE_GUIDE.md` §0（round 13 修订版 19 条硬规则）、`docs/TOP_CONFERENCE_ANATOMY.md`、`docs/DSL_SPEC.md`、`docs/ATOM_CATALOG.md`、`skills/semagram-figure/SKILL.md`，以及 `style-audit.mjs` / `geometry.mjs` 的 round 13 检查实现。
- 用 `read` 目检了 6 张 `docs/gallery/*.webp`（均非 P01；生成阶段未打开 P01）：

| 图 | 类别 | 观察到的可借用技法 | 本图落地 |
| --- | --- | --- | --- |
| P03（NeurIPS 2025） | pipeline | 两个大粉彩面板 + 虚线竖分隔 + ①②③ 编号徽章 + 示例输入/输出照片 + 深色标题文字（无标题条） | 三列平涂面板 + 虚线竖分隔 + 3 个 `step_badge` + 深色标题 |
| HD12（NeurIPS 2026） | pipeline | 顶部 3D 块 + 箭头，下方虚线机制区 + 右侧小图表/热图 + 彩色 token | 3D `slab`（12 层 BERT）+ 底部虚线分隔的数据条（热图 + 表格 + 柱状图） |
| A02（NeurIPS 2024） | architecture | 不等宽列 + 大矩阵/热图锚点 + 密集小标签 + 照片 | 不等宽三列（212/500/336）+ 12×8 热图 + 6 组柱状图 + 真实 hex/token |
| F03（ICLR 2025） | framework | 3 个粉彩面板 + 编号徽章 + 虚线框 + 照片 + 箭头 | 平涂面板 + 编号徽章 + 虚线 targeted-noising 框 + 跨面板箭头 |
| HD06（NeurIPS 2026） | framework | 无图内标题、面板标题 + 真实截图/表格/代码块、大字号、流程式版式 | 无图内标题/副标题/venue 徽章；真实 `table` + `pcap_stack` + `packet_dots` + `heatmap` + `grouped_bars` |
| HD15（ACL 2026） | pipeline | 真实图表/表格作为主锚点、虚线分组、深色标题、白底留白 | 底部真实 Table 2(a) 表格 + 分组柱状图 + 热图作为真实产物锚点 |

---

## 3. Planner：结构规划（10 行）

1. **画布与网格**：1160×760（宽高比 1.53，落在 1.3–2.3）；`bg=#ffffff font=arial rect_rx=0 snap=4`；外边距 24，列间距 32，底部数据条与主区间距 16。
2. **三列不等宽 + 底部数据条**：左列 `Pcap Preprocessing`（x=24..236，w=212，18.3%W，平涂浅蓝 `#eaf4ff`）；中列 `Pre-training`（x=268..768，w=500，43.1%W，近白浅蓝 `#f0f7ff`）；右列 `Fine-tuning with Diffusion Model`（x=800..1136，w=336，29.0%W，近白浅蓝 `#f0f7ff`）；底部数据条（x=24..1136，y=516..740，w=1112，h=224，白底）。列间两条虚线竖分隔（x=252、x=784），底部两条虚线竖分隔（x=444、x=724）。
3. **主锚点（≥10%W × 18%H）**：中列 BERT 大框 476×328（41.0%W × 43.2%H），内部 5 条淡色水平网络线 + 2 条 fan-out 线、Token/Position/Segment embedding 行、3D `slab`（12 层）、Hidden 行（`h[CLS]…h[SEP]`）、MUM/SSP 两个黄色头。
4. **次锚点（≥6%W）**：左列 `pcap_stack` 100px（8.6%W）、中列 `slab` 200×60（17.2%W）、底部 12×8 热图 288×152（24.8%W × 20.0%H）、真实 Table 2(a) 表格 252×154（21.7%W）、6 组×3 序列柱状图 380×140（32.8%W × 18.4%H）。
5. **主流程方向与跨面板箭头**：左→中→右→底部数据条。跨面板箭头 3 条：左→中（x=236→268，y=300）、中→右（x=768→800，y=300）、右→底部（x=968，y=500→516，红色）；另有列内纵向箭头（左列 3 条、中列 4 条、右列 4 条 + forward/reverse 2 条）。
6. **虚线分隔**：2 条列间竖虚线 + 2 条底部竖虚线 + 1 个 z_t 恶意半段虚线框（`dash="3,3"`），共 5 处。
7. **编号步骤**：3 个 `illustration kind=step_badge`（1 蓝 `#1d4ed8`、2 绿 `#047857`、3 琥珀 `#b45309`，r=10，size=24），放在阶段标题左侧。
8. **真实产物（≥2 类，实际 5 类）**：`pcap_stack`（pcap 文件堆）、`packet_dots`（包序列圆点阵）、`heatmap`（12×8 targeted-noising 热图）、`table`（真实 Table 2(a) 分类器 × Evasion Rate）、`grouped_bars`（真实 Table 2(a) 6 分类器 MER）；另有真实 hex `5056/C05A/7508/A814`、WordPiece `[CLS]/5056/C05A/[SEP]`、`h[CLS]…h[SEP]`、`S_ben/S_mal/S_benmal`、`z_0/z_{t-1}/z_t/z_T`、`q/p_θ/L_VLB`。
9. **色系（≤3 + 1 警示色）**：蓝（预处理 / BERT / Gaussian noise）、绿（normal / Position embedding / 预训练徽章）、琥珀（扩散 / MUM/SSP / forward / 热图高值）、红（malicious / 逃逸 / 警示）；中性墨 `#111827/#1e293b/#475569`。4 个色相家族（3 主色 + 1 警示红），色盲安全 0 冲突。
10. **字号 4 级（按 %W）**：25（BERT 主锚点，2.16%W）/ 21（面板标题与子标题，1.81%W）/ 19（正文、公式、token 标签，1.64%W）/ 17（注释、芯片、表格、热图/柱状图标签，1.47%W）；步长 1.19 / 1.105 / 1.118；中位 1.64%W（`textScale`）≥1.4%W，SVG 中位 1.47%W ≥1.4%W。`step_badge` 内部字号 11.5 不计入几何层级（在 illustration 组内）。

---

## 4. Stylist / Visualizer：关键实现

- **无图内标题/副标题/venue 徽章**：图内只有 3 个阶段标题（`Pcap Preprocessing` / `Pre-training` / `Fine-tuning with Diffusion Model`，均 ≤18 字符/行）与面板内子标题；无论文标题、无副标题、无会议/年份徽章、无右上角元信息。
- **面板平涂**：4 个 `panel style=paper`（平涂、无描边、直角、无阴影）：左 `#eaf4ff`、中/右 `#f0f7ff`（近白浅蓝）、底部 `#ffffff`。`panelShadow=0`、`panelRxUniform=0`、`shadowDensity=0`；无卡片 UI 味。
- **白卡纪律**：白卡仅 1 张——BERT 大框（模型对象，`rect rx=8 fill=#ffffff stroke=#1e293b sw=1.6`）；`whiteCards=1`、`cardGrid=1`。MUM/SSP 两个黄色头为 `rect rx=6 fill=#fde9b8`（面积 <3% 画布，不计入面板）。
- **手绘/3D/真实产物**：`illustration kind=pcap_stack` 100px（pcap 文件堆，8.6%W）；`illustration kind=packet_dots` 48px（包序列圆点阵）；3 个 `step_badge`；`slab`（12 层 BERT，200×60，6 阶蓝渐变，`tilt=0.22`）；12×8 热图（`colors="#eaf4ff,#bfdbfe,#fde9b8,#fb7185,#be123c"`，colorbar σ 0–1）；真实 `table`（KitNET/DT/IF/MLP/SVM/LR × TANTRA/DiffuPac，Table 2(a) 数值）；`grouped_bars`（GAN+PSO / TANTRA / DiffuPac × 6 分类器，真实 Table 2(a) 数值）；`dot_row` 6 行（r=6，绿/红/蓝）；`chip_row` 10 行（真实 hex / WordPiece / embedding / hidden / MUM / SSP）。
- **BERT 内部**：`BERT` 25px 主锚点文字；`12 layers · 12 heads` + `math d = 768`；Token/Position/Segment 三行 `chip_row`（`[CLS],5056,C05A,7508,A814,[SEP]` / `0..5` / `A,A,A,B,B,B`）+ `op` 加号；5 条淡蓝水平线（`#dbeafe sw=1.0`）+ 2 条 fan-out 淡线（`#93c5fd sw=1.0`）；`slab` 右侧 `12-layer Transformer / multi-head attention / 12 heads · 768-d`；Hidden 行 `h[CLS],h5056,hC05A,h7508,hA814,h[SEP]`；两个黄色头 `MUM`（`15% mask`、`Masked flow model`、`[CLS]/[MASK]/C05A`）与 `SSP`（`pair BCE`、`Same-origin pair`、`src→dst/dst→src`）。
- **右列扩散链**：`math L_{VLB} = \sum_{t} \| z_0 - f_\theta(z_t, t) \|^2` 置顶（`\sum_{t}` 正确渲染为 ∑ 下标 t，修复了 round 12 的 `\sum_t` 字面泄漏）；`normal`（4 绿点）+ `S_ben`、`malicious`（4 红点）+ `S_mal`、`packet_dots` 小图标、`cos ≥ 0.9` 徽章、`FAISS`、`concat` → `S_benmal`（4 绿 + 4 红）+ `z_0` → `z_{t-1}`（4 绿 + 红/蓝交替）→ `z_t`（4 绿 + 蓝/红，恶意半段琥珀虚线框）→ `z_T`（4 绿 + 4 蓝）；前向琥珀箭头 `forward` + `q(z_t|z_{t-1})`，反向蓝箭头 `reverse` + `p_θ(z_{t-1}|z_t)`；输出 `adversarial packet` + `evades NIDS`。
- **底部数据条**：左 `Targeted Noising` + 图例（normal / malicious / noise）+ 12×8 热图（xlabels `50,C0,75,A8,1F,9B,7D,A1,3C,8E,4F,2B`，ylabels `t=0..t=6,T`，colorbar `σ` 0/0.5/1）；中 `Evasion Rate (%)` + 真实 `table`（Classifier / TANTRA / DiffuPac）；右 `Evasion Rate` + `Botnet · CICFlowMeter` + `grouped_bars`（GAN+PSO / TANTRA / DiffuPac × KitNET/DT/IF/MLP/SVM/LR，ymax=100，grid=1，legend=1）。
- **公式（`math`，11 条）**：`d = 768`、`L_{VLB} = \sum_{t} \| z_0 - f_\theta(z_t, t) \|^2`、`S_{ben}`、`S_{mal}`、`S_{benmal}`、`z_0`、`z_{t-1}`、`z_t`、`z_T`、`q(z_t \mid z_{t-1})`、`p_\theta(z_{t-1} \mid z_t)`。全部用 `math` 原子，无 `text` 伪 LaTeX（`pseudoMath=0`）。
- **线宽/圆角/阴影**：显式线宽 3 级（1.0 淡网络线/表格细线 / 1.2 芯片·徽章·虚线·MUM/SSP / 1.6 BERT 框 / 2.2 列内箭头 / 2.4 跨面板与 forward/reverse 箭头；style-audit `strokeWidths=3` 只统计 rect/polygon/circle/path 的显式 `sw`）；圆角 3 级（4 虚线框/表格、6 芯片/徽章/MUM/SSP、8 BERT 框；`radii=4` 含内部 2.2）；阴影 0 处（`shadowDensity=0`），完全平涂。
- **配色与图例**：蓝 `#1d4ed8`/`#3b82f6`、绿 `#059669`、琥珀 `#b45309`、红 `#be123c`、中性墨 `#111827/#1e293b/#475569`；`hueFamilies=4`、`saturatedHues=4`、`palette chromatic=7`、`colorblind 0/0`；图例覆盖 normal/malicious/noise（底部圆点 + 文字）、GAN+PSO/TANTRA/DiffuPac（柱状图 legend）、σ（热图 colorbar）、forward/reverse（箭头 + 彩色公式）。

---

## 5. Critic：生成阶段迭代记录

| 轮次 | 改动 | 审计/目检结果 |
| --- | --- | --- |
| r1（初稿） | 按 Planner 写出三列 + 底部数据条（1160×760）；平涂 `panel style=paper`；无图内标题/副标题/venue 徽章；`pcap_stack` + `packet_dots` + `heatmap` + `table` + `grouped_bars` | `verify --design --strict --geometry` **PASS**；`style-audit` 仅 1 告警 `textColors=6`；目检：① 左列标题 25px 与 ② 徽章相碰；② `vocab 65,536` 被 WordPiece 芯片压住；③ `Segment` 标签贴芯片；④ `L_VLB` 的 `\sum_t` 渲染成字面 `\sum_t`；⑤ 右列 `malicious` 标签压第一个红点、`FAISS` 与 `S_benmal` 上下重叠；⑥ 热图 112px 高导致 8 个 y 标签重叠；⑦ `evades NIDS` 红字使文字色到 6 种 |
| r2 | 标题 25→21px；`\sum_t`→`\sum_{t}`；`vocab 65,536` 改为 `WordPiece` 右侧 `65,536`；Token/Position/Segment 芯片 x=372→380、w=52→50；Hidden 芯片 x=372→380、w=58→56；右列 normal/malicious 圆点 x=880→896、`S_ben/S_mal` x=944→956；`FAISS/concat` y=220→212；`S_benmal` y=236→240；`z_{t-1}/z_t/z_T` 下移 4px；`evades NIDS` 改墨色 `#111827`；热图 y=568→560、h=112→152；底部图例 malicious/noise 右移 | `style-audit` **0 告警**（`textColors=5`、`typeSizes=4`、`textScale=1.64`、`medianTextPctW=1.47`）；`verify` **PASS**；geometry clean=true、`obstacles=0`；目检：标题不再相碰、热图 y 标签可读、右列无重叠、公式正确渲染 |
| r3 | 中/右面板 `#f8fbff`→`#f0f7ff`（更明显的浅蓝平涂，仍为近白、`pastelArea=0.16` 不变） | `style-audit` **0 告警**；`verify` **PASS**；目检：三列浅蓝更统一，BERT 白框对比更清楚；**冻结提交 `b8e97a0e7`**（打开 P01 之前） |
| r4（打开 P01 对比后的收尾） | 参考 P01 的强 BERT 中心：`BERT` 21→25px；BERT 框内新增 2 条淡色水平网络线（y=284、292），并把 embedding→slab 箭头移到淡线之后绘制 | `style-audit` **0 告警**（`typeSizes=5`、`textScale=1.64`、`medianTextPctW=1.47`）；`verify` **PASS**；geometry clean=true、`obstacles=0`、hierarchy 4 级单调（25/21/19/17）；目检：BERT 锚点更突出、网络线更密但不压字 |

审计拦截项：r1 的 `textColors=6`（`evades NIDS` 红字 + `forward` 琥珀 + `reverse` 蓝 + 正文墨 + 次文字 + step_badge 白字）→ r2 把 `evades NIDS` 改墨色，降到 5 种；r1 的 `\sum_t` 字面泄漏是 round 12 遗留的渲染硬伤（`math` 不检查 `pseudoMath`），r2 改为 `\sum_{t}` 后正确渲染为 ∑ 下标 t。

---

## 6. round 13 硬规则自检表（最终 r4）

| # | 硬规则 | 本图证据 | 判定 |
| --- | --- | --- | --- |
| 1 | 禁止图内标题/副标题/venue 徽章 | `figureTitle=0 subtitle=0 venueBadge=0`；图内只有 3 个阶段标题（每行 ≤18 字符）与面板子标题；无会议/年份/右上角元信息 | ✅ |
| 2 | 面板平涂，不要卡片 UI | 4 个 `panel style=paper`（无描边、直角、无阴影）；`panelShadow=0 panelRxUniform=0 shadowDensity=0`；BERT 框 rx=8、MUM/SSP rx=6、虚线框/表格 rx=4 | ✅ |
| 3 | 禁止图标贴片 | `iconTiles=0`、`icons=0`；用 `illustration`（pcap_stack / packet_dots / step_badge）与 `slab` | ✅ |
| 4 | 每图 ≥2 类真实产物 | `mediaArtifacts=5`：`pcap_stack`、`packet_dots`、`heatmap`、`table`、`grouped_bars`；其中 `table`/`grouped_bars` 用真实 Table 2(a) 数值 | ✅ |
| 5 | 字号放大 | `textScale=1.64%W`（中位 19px/1160）、`medianTextPctW=1.47%W`；4 级字号 25/21/19/17，步长 1.19/1.105/1.118；无 <1.4%W 的正文 | ✅ |
| 6 | 真实数据 | 真实 hex `5056/C05A/7508/A814`、WordPiece `[CLS]/5056/C05A/[SEP]`、`h[CLS]…h[SEP]`、KitNET/DT/IF/MLP/SVM/LR、Table 2(a) 数值、`Botnet · CICFlowMeter`；`genericLabels=0`、`placeholderTokens=0` | ✅ |
| 7 | 流程式版式，不是卡片网格 | 不等宽三列 212/500/336（中列 43.1%W ≥40%W）+ 底部数据条；`flowArrows=3`（左→中、中→右、右→底部）；`equalPanels=0`、`cardGrid=1` | ✅ |
| 8 | 虚线分隔分区 | `dashedZones=5`：2 条列间竖虚线 + 2 条底部竖虚线 + 1 个 z_t 恶意半段虚线框；`dashed=1`（仅虚线框，≤6） | ✅ |
| 9 | 编号步骤用圆形徽章 | `stepBadges=3`（`illustration kind=step_badge` 1/2/3，r=10，深底白字） | ✅ |
| 10 | 质感层次 | `illustration` 5 个（pcap_stack / packet_dots / 3 step_badge）+ `slab` 3D 块 + 真实 table/heatmap/bars；线宽 3 级（1.0/1.2/1.6/2.2/2.4，`strokeWidths=3` 统计口径）、圆角 3 级（4/6/8）、阴影 0（平涂）；渐变仅 slab 6 阶蓝 + 热图色带 | ✅ |
| 11 | 信息密度 | `detail-audit micro=24 / types=7`；主锚点 BERT 框 41.0%W × 43.2%H；次锚点 pcap_stack 8.6%W、slab 17.2%W、热图 24.8%W、表格 21.7%W、柱状图 32.8%W；非白像素 0.540（≥0.50） | ✅ |
| 12 | 禁止仪表盘味 | `headerBars=0`、`cardGrid=1`、`whiteCards=1`、`panels=0`（paper 面板不计入圆角面板）、`flowArrows=3`、`dashedZones=5`、`stepBadges=3`；无「每面板标题条 + 内部白卡 + 等宽网格 + 每卡一图标」组合 | ✅ |
| 13 | 零渲染硬伤 | `nativeCode=0`、`pseudoMath=0`；`L_VLB` 的 `\sum_{t}` 正确渲染为 ∑ 下标 t；无 `[native code]` / `function` 泄漏 | ✅ |
| 14 | 图内不放免责批注 | `disclaimers=0`；无「示意/非真实/illustrative/schematic/not real/placeholder」 | ✅ |
| 15 | 克制配色与视觉重心 | 4 个色相家族（蓝/绿/琥珀/红），`hueFamilies=4`、`saturatedHues=4`、`palette chromatic=7`、`colorblind 0/0`；白底 + 浅蓝面板 + 浅灰辅助线；核心 BERT 框与扩散链为视觉重心；图例覆盖 normal/malicious/noise、GAN+PSO/TANTRA/DiffuPac、σ、forward/reverse；模块边框统一墨色 `#1e293b`，不承载语义 | ✅ |
| 16 | One-Example-Through-All | 同一个 pcap 流示例贯穿：`capture.pcap` → `src→dst/dst→src` → hex `5056/C05A/7508/A814` → WordPiece `[CLS]/5056/C05A/[SEP]` → Token/Position/Segment → Hidden `h[CLS]…h[SEP]` → `S_ben/S_mal/S_benmal` → `z_0→z_{t-1}→z_t→z_T` → `adversarial packet`；前后 token/hex 一致 | ✅ |
| 17 | 不放「假数据图表」 | 底部柱状图与表格使用论文 Table 2(a) 真实数值；热图是 targeted-noising 机制图（σ 0–1 色标，x 轴为同一 hex 字节、y 轴为扩散步），不是带小数刻度的假实验曲线；无「非真实曲线」批注 | ✅ |
| 18 | 反馈回路走外轨 + 不等宽 + 宽高比 | 无跨模块反馈回路；forward/reverse 箭头在右列最外侧（x=1040/1064）垂直走线，不穿子框/文字；`geometry obstacles=0`；面板不等宽（212/500/336），中列 43.1%W；`aspectRatio=1.53`（1.3–2.3） | ✅ |
| 19 | 统一英文排版 | 图内全部规范英文 + Arial 无衬线 + Times 数学字体；线宽/圆角/图标风格统一；无中文/无衬线混用 | ✅ |

---

## 7. 与原主图 P01 的对比（生成冻结提交 `b8e97a0e7` 之后才打开 P01）

原图位置：`E:/aivec-studio/benchmark/originals/P01.jpg`（1010×576，aspect 1.75）；并排图：`.tmp_gen/paper_diffupac/side_by_side.png`（左 P01，右本图 r4）。

### 7.1 review 指标（`review.mjs --ref P01.jpg --cand <png> --json`）

| 指标 | P01 vs 旧 round 12 图（r6） | P01 vs 冻结 r3 | P01 vs 最终 r4 |
| --- | --- | --- | --- |
| meanAbs | 44.75 | 44.96 | **44.93** |
| ssim | 0.3482 | 0.3556 | **0.3547** |
| inkIoU | 0.129 | 0.135 | **0.135** |
| inkIoU_soft | 0.122 | 0.117 | **0.118** |
| diffInkPixels | 235542 | 232386 | **232279** |
| candidateFit | scale 0.75, aspectDelta 0.139 | scale 0.758, aspectDelta 0.1295 | scale 0.758, aspectDelta 0.1295 |
| ink-fit | 拒绝（16.9%） | 拒绝（14.5%） | 拒绝（14.5%） |
| residual（share） | missing 59.1% / extra 18.1% / tone 14.9% / bg 5.4% / shade 2.5% | missing 59.3% / extra 16.8% / tone 16.2% / bg 3.8% / shade 3.8% | missing 59.2% / extra 16.8% / tone 16.3% / bg 3.8% / shade 3.9% |

> 说明：本图宽高比 1.53 vs P01 1.75（底部数据条使画面更高），aspectDelta 12.95% > 8%，ink-fit 拒绝墨迹配准，像素指标只能作结构差异参考。与 round 12 的 r6 相比，`ssim`（0.3547 vs 0.3482）、`inkIoU`（0.135 vs 0.129）、`diffInkPixels`（232279 vs 235542）略好，`meanAbs`（44.93 vs 44.75）基本持平；`inkIoU_soft`（0.118 vs 0.122）略低。像素指标不是本轮目标，round 13 的目标是风格/质感/真实产物/字号。

### 7.2 像素密度（PIL 口径）

| 指标 | P01 原图 | 本图 r4 | 旧 round 12 图（r6） |
| --- | --- | --- | --- |
| 尺寸 / 宽高比 | 1010×576 / 1.75 | 1160×760 / 1.53 | 1160×768 / 1.51 |
| 非白像素占比 | 0.465 | **0.540** | 0.524 |
| 粉彩浅色占比（V>0.85, 0.05<S<0.35） | 0.206 | **0.412** | 0.236 |
| 暗部占比（V<0.35） | 0.031 | 0.027 | 0.020 |
| 平均饱和度（非白像素） | 0.269 | **0.193** | 0.202 |
| 彩色像素平均饱和度（S>0.15, V>0.2） | 0.362 | 0.456 | 0.477 |
| 高饱和面积（S>0.55, V>0.35） | 0.061 | **0.044** | 0.043 |

本图非白密度（0.540）高于 P01（0.465），平均饱和度（0.193）低于 P01（0.269），高饱和面积（0.044）低于 P01（0.061），整体更克制；粉彩浅色占比（0.412）高于 P01（0.206），因为三列平涂浅蓝面板 + 热图浅色格；style-audit 的 `pastelArea=0.16` 仍远低于 0.45 上限。

### 7.3 目检各维度对比（并排图 `.tmp_gen/paper_diffupac/side_by_side.png`）

| 维度 | P01 原图 | 本图 r4 | 谁更好 / 为什么 |
| --- | --- | --- | --- |
| **结构** | 三列流水线（左 17% / 中 48% / 右 35%），顶部浅蓝标题条，列间虚线竖分隔；中间巨大浅蓝 BERT 框（密集淡网络线 + 大号 `BERT` + 上下两排 token 椭圆），embedding 行在 BERT 框下方虚线框内；右列纵向点序列链 `z_0 → z_{t-1} → z_t → z_T` + 前向/反向箭头 + Targeted Noising 虚线框；无底部数据条。 | 三列不等宽（18.3% / 43.1% / 29.0%）+ 底部数据条；深色标题 + 3 个编号徽章 + 2 条虚线竖分隔；中列 BERT 大框（embedding 行在上、3D slab、Hidden 行、MUM/SSP 黄色头在下）；右列点序列链 + 前向/反向箭头 + z_t 恶意半段虚线框 + L_VLB + cos≥0.9/FAISS；底部 12×8 热图 + 真实 Table 2(a) 表格 + Evasion Rate 柱状图。 | **P01 更「一篇论文一张图」**：三列一条主线、BERT 大框是绝对中心、点序列链一眼看懂；**本图信息更全**（按任务要求补了热图、表格、柱状图、L_VLB、cos≥0.9），但底部数据条让主线不如 P01 集中，BERT 框的「大号 BERT」视觉中心不如 P01 强。 |
| **信息量** | BERT 内部深：上下两排 token 椭圆（`h_[CLS]…h_[PAD]`）、密集淡网络线、大号 `BERT`、Token/Position/Segment embedding 行（`E_[CLS]…`、`E_1…E_N`、`E_S/E_D`）与 Src-to-dst / Dst-to-src 括号；左列有 pcap 文件堆、Session 胶囊、两张包头部小表（IP/端口/协议）、hex 字符串 `5056C05A75085…`、Tokenization 芯片；右列有 normal/malicious 点阵、Contextually relevant pairing、Packet Seq. Concatenation、`S_ben`/`S_mal`、`z_0/z_{t-1}/z_t/z_T`、`q(z_t\|z_{t-1})`、`p_θ(z_{t-1}\|z_t)`、Targeted Noising 虚线框、Forward/Reverse Process、Gaussian Noise 图例。**没有**：热图、逃逸率柱状图、表格、L_VLB、cos≥0.9、12 层/768 维、`+6.69 pp`。 | 覆盖论文文字里的更多贡献点：pcap_stack、session split、hex `5056/C05A/7508/A814`、WordPiece `[CLS]/5056/C05A/[SEP]`、Token/Position/Segment 行、3D 12 层 slab、`h[CLS]…h[SEP]`、MUM/SSP 黄色头（15% mask / pair BCE）、`d = 768`、`L_VLB`、`cos ≥ 0.9`、FAISS、`z_0/z_{t-1}/z_t/z_T`、`q`/`p_θ`、Targeted Noising 虚线框、12×8 热图、真实 Table 2(a) 表格、Table 2(a) 6 分类器 MER 柱状图。**没有**：包头部小表（IP/端口/协议）、hex 长字符串、`[PAD]`、密集 BERT 网络线、大号 `BERT` 文字（本图 25px，P01 更大）、Gaussian Noise 图例（图例在底部数据条）。 | **P01 在 BERT 内部与包字段上更深**（token 椭圆、embedding 行、包头部表、hex 长串）；**本图在论文贡献覆盖面上更广**（热图、表格、柱状图、L_VLB、cos≥0.9、3D slab、编号徽章）。 |
| **排版** | 1010×576；三列不等宽；标题条 + 虚线分隔；字号偏小（约 8–10px@1010 ≈ 0.8–1.0%W），BERT 框内 `h_i` 椭圆很淡；左列留白较多；手工感强。 | 1160×760；三列 + 底部数据条；4 级字号（25/21/19/17 = 2.16/1.81/1.64/1.47%W），中位 1.64%W；4px 网格（within 0.763、nearAlign 0）；无重叠/遮挡；对比度 ≥4.65。 | **本图排版更规范、字号更大、层级更清楚**；**P01 更紧凑、焦点更集中**（一个大 BERT 框压住画面）。本图底部数据条让画面更高（1.53 vs 1.75），缩到 50% 时热图 xlabels 仍可读。 |
| **配色** | 白底 + 浅蓝 BERT 框 + 黄色 SSP/MUM 框 + 绿/红/蓝大圆点 + 灰色 Session 胶囊；低饱和、平涂、无阴影/渐变；粉彩只有 BERT 框一块（0.206）。 | 白底 + 3 个平涂浅蓝面板（左 `#eaf4ff`、中/右 `#f0f7ff`）+ 白色 BERT 框 + 黄色 MUM/SSP 框 + 绿/红/蓝圆点 + 琥珀/蓝箭头 + 热图/表格/柱状图；蓝/绿/琥珀/红 4 色系；平均饱和度 0.193；阴影 0；3D slab 蓝渐变 + 热图色带；色盲安全 0 冲突。 | **P01 更克制、语义直接**（绿=normal、红=malicious、蓝=noise）；**本图更「2024–25 顶会」**（平涂浅蓝面板 + 深色标题 + 编号徽章 + 3D + 热图/表格/柱状图），平均饱和度更低（0.193 vs 0.269），高饱和面积更低（0.044 vs 0.061）；彩色像素平均饱和度略高（0.456 vs 0.362），因为高饱和集中在圆点/柱状图/热图等数据标记上。 |
| **可读性** | 大圆点 + 大号 `BERT` 非常直观；但包头部小表、hex 长串、`h_i` 椭圆与 `[MASK]`/`[PAD]` 在缩印时难读。 | 字号更大、对比度 ≥4.65、无重叠；圆点 r=6 清晰；热图 12 列 2 字符 hex 标签在 100% 可读；BERT 框内元素多但分区清楚（embedding 行 / slab / Hidden / MUM·SSP）；表格 17px 可读。 | **P01 在「扩散过程」与「BERT 中心」上更直观**；**本图在文字可读性、定量证据、图例/坐标完整性上更好**。 |
| **审美** | 经典 NeurIPS 平涂风：大 BERT 框 + 大圆点 + 黄色头，手绘/定制感强，像作者为这篇论文专门画的机制图；但缺定量结果与现代质感。 | 现代顶会论文图风：平涂浅蓝面板 + 深色标题 + 编号徽章 + 虚线分隔 + 3D slab + 真实表格/热图/柱状图 + 真实数据；更精致、信息更全，但手绘感不如 P01，BERT 框的视觉中心不如 P01 集中。 | **P01 更有「为这篇论文定制」的辨识度**（BERT 大框 + 大圆点 + 黄色头）；**本图更精致、规范、信息完整**，且按任务要求补上了热图、表格与逃逸率柱状图。 |

### 7.4 对比后的收尾（r4）与协议说明

- **协议**：r1–r3 生成阶段未打开 `benchmark/originals/P01.jpg` 或 `docs/gallery/P01.webp`；r3 冻结提交 `b8e97a0e7` 后才打开 P01 做对比。
- **对比后收尾**：打开 P01 后做了 1 轮小幅风格收尾——r4（`BERT` 21→25px、BERT 框内新增 2 条淡色水平网络线、箭头移到淡线之后绘制），受 P01「大号 BERT + 密集网络线」启发。因此本报告同时给出冻结 r3 与最终 r4 的 review 指标（§7.1），最终交付为 r4。
- **未做的**：没有把 P01 的包头部小表、hex 长串、密集 BERT 网络线、大号 `BERT` 文字（P01 更大）搬进本图（避免复刻原图；且左列空间已被 pcap_stack/session/hex/WordPiece 占满）。

---

## 8. 审美自评

- **优点**：三列不等宽 + 虚线竖分隔 + 3 个编号徽章，一眼是「三阶段流水线」而不是卡片网格；左列 pcap_stack + 真实 hex/WordPiece 芯片、中列 BERT 大框（embedding 行 + 3D slab + Hidden + 黄色 MUM/SSP）、右列圆点链（绿/红/蓝 + 前向/反向箭头 + q/p/L_VLB + 虚线框）、底部热图 + 真实 Table 2(a) 表格 + 柱状图——每列都有「这篇论文独有」的视觉语言；平涂浅蓝面板、无阴影、无图内标题/副标题/venue 徽章、无图标贴片；字号 4 级、中位 1.64%W（SVG 中位 1.47%W），50% 缩印可读；`style-audit` 0 告警、`geometry` clean=true、`obstacles=0`。
- **不足**：① BERT 框的视觉中心不如 P01 的「大号 BERT + 密集网络线」强，3D slab 抢了一部分注意力；② 底部数据条让画面更高（1.53 vs 1.75），与 P01 的宽高比差 12.95%；③ 左列没有 P01 的包头部小表与 hex 长串，包字段的「真实感」略弱；④ 彩色像素平均饱和度 0.456（P01 0.362），略高于 round 12 的 0.423，因为热图/柱状图数据色更集中；⑤ 热图 12 列 2 字符标签在 50% 缩印时偏小；⑥ 右列 `forward`/`reverse` 标签用琥珀/蓝、`evades NIDS` 用墨色（为控制文字颜色 ≤5 种），语义上略不对称；⑦ 粉彩像素占比 0.412 高于 P01 0.206（三列浅蓝面板 + 热图浅色格），但 style-audit `pastelArea=0.16` 仍远低于 0.45。
- **总评**：从「幻灯片/仪表盘」转为「顶会论文机制图」的目标基本达成——`figureTitle=0 subtitle=0 venueBadge=0 panelShadow=0 panelRxUniform=0 iconTiles=0 genericLabels=0 textScale=1.64 mediaArtifacts=5 nativeCode=0 pseudoMath=0 disclaimers=0 aspectRatio=1.53 equalPanels=0`；与 P01 并排看，结构、密度、配色已接近，信息覆盖更广（热图/表格/柱状图/L_VLB/cos≥0.9），但「手绘定制感」和「BERT 中心」仍不如 P01。

---

## 9. 引擎与流程 gap 清单

### 9.1 引擎 gap

1. **`math` 的 `\sum_t` 不带花括号时 SVG 渲染为字面 `\sum_t`**：OMML 解析支持 `\sum`，但 SVG 布局只识别 `\sum_{`；round 12 的 `L_VLB` 因此有字面泄漏，`pseudoMath` 不检查 `math` 表达式，审计未拦截。建议 SVG 布局支持 `\sum_t` 简写，或在 `style-audit` 增加 `math` 渲染后文本的 `\` 字面泄漏检查。
2. **`panel style=paper` 的 `rx=0` 不计入 `panels`/`whiteCards`**：`style-audit` 的 `panels` 检查要求 `rx>=6`，paper 面板全部不计入，导致 `panels=0`；`flowArrows` 仍按 `panelLines` 计算，所以跨面板箭头正常。建议 `panels` 统计把 `style=paper` 面板也计入（或单独输出 `paperPanels`），便于报告解释。
3. **`heatmap` 的 y 标签密度**：8 行 × 17px 标签需要 ≥19px/行（本图 h=152），否则标签重叠；建议 `heatmap` 支持 `label_every=` 或自动稀疏 y 标签。
4. **`table` 的列宽固定等分**：`Classifier` 列与数值列等宽（84px），17px 下刚好；建议 `col_widths=` 或按内容自适应。
5. **`grouped_bars` 图例位置固定**：图例固定在绘图区右上；380px 宽、6 组时图例占顶部空间，建议 `legend_pos=` 或 `legend_outside=1`。
6. **`packet_dots` 颜色固定**（`#16a34a/#dc2626/#2563eb`），不跟随 `colors=`；与全图 `#059669/#be123c/#3b82f6` 略有差异（在 illustration 组内，审计不计入）。建议支持 `colors=`。
7. **`step_badge` 内部白字计入 `textColors`**：3 个徽章的 `#ffffff` 文字使 `textColors` 多 1 种；本图通过把 `evades NIDS` 改墨色压到 5 种。建议 `style-audit` 的 `textColors` 跳过 illustration 组内文字（与 `typeSizes` 的跳过逻辑一致）。
8. **`pcap_stack` 无标签参数**：本图在下方手写 `capture.pcap`；建议 `label=`。

### 9.2 流程/审计 gap

1. **「只读文字」与「版式契约」的口径**：本轮父代理已在任务里给出 P01 的三列版式、BERT 大框、点序列、热图/柱状图/表格要求，因此生成阶段虽未打开 P01，但并非纯文字生成；报告已如实说明。
2. **对比后收尾的协议**：本轮在打开 P01 后做了 r4 小幅收尾（BERT 25px + 2 条淡网络线）；若要保持严格「冻结版 = 交付版」，应在打开 P01 前完成所有风格收尾，或明确允许「对比后收尾」并同时报告两版指标（本报告采用后者）。
3. **`style-audit` 的 `pastelArea` 只看 `rect/panel/zone` 填充**：本图 `pastelArea=0.16`，但 PIL 像素粉彩占比 0.412（含热图浅色格与抗锯齿边缘）；建议增加像素级 `pastelPixels` 或把 `heatmap` 计入。
4. **`style-audit` 的 `textScale` 只看 `text` 行**：本图 `textScale=1.64%W`（中位 19px），但 SVG 级 `medianTextPctW=1.47%W`（含 chip_row/table/heatmap/bars 的 17px 文字）；两个口径都 ≥1.4%W，但报告需同时列出。
5. **`style-audit` 的 `strokeWidths=3` 与作者显式线宽 5 级不一致**：`strokeWidths` 只统计 rect/polygon/circle/path 的显式 `sw`，不统计 `line`（淡网络线 1.0、虚线 1.2、表格内部 0.7）；报告已说明。
6. **`geometry` 的 `obstacles` 只检查 `#layer_edges` 的箭头路径**：非箭头淡网络线/表格内部线不参与 obstacles；本图淡网络线在 BERT 框内、不压字，但审计无法自动保证。
7. **`git commit` 后自动 `gc` 报 loose object corrupt**（仓库既有对象 `106e15d13c4c84c04ec8666bfda7d1d04dda383b`），不影响本次提交；未 push。

---

## 10. 复现命令

```bash
node skills/semagram-figure/scripts/compile.mjs docs/validation/generation/paper_diffupac.sema \
  -o docs/validation/generation/paper_diffupac.svg --png .tmp_gen/paper_diffupac/r4.png
node skills/semagram-figure/scripts/verify.mjs docs/validation/generation/paper_diffupac.sema \
  --design --strict --geometry --outdir .tmp_gen/paper_diffupac
node skills/semagram-figure/scripts/style-audit.mjs docs/validation/generation/paper_diffupac.sema --json
node skills/semagram-figure/scripts/review.mjs --ref .tmp_gen/paper_diffupac/P01.jpg \
  --cand .tmp_gen/paper_diffupac/r4.png --out .tmp_gen/paper_diffupac/diff.png --json
```

---

## 11. 提交记录

- 生成冻结提交：`b8e97a0e7` — `Redo paper_diffupac in paper-figure style (round 13)`（r3，sema+svg；打开 P01 之前）。
- 最终提交：见 `git log --oneline -2`（r4 收尾 + 本报告）。
- 未 push、未开 PR。
