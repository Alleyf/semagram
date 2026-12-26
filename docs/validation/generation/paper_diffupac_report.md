# paper_diffupac — 按论文图风格重做 DiffuPac 主图（round 12）

## 0. 交付与结论

| 项 | 结果 |
| --- | --- |
| 论文 | **DiffuPac: Contextual Mimicry in Adversarial Packets Generation via Diffusion Model**（Jasni, Manada, Watabe；NeurIPS 2024） |
| 产物 | `docs/validation/generation/paper_diffupac.sema`、`paper_diffupac.svg`（1160×768，71 KB，纯矢量）、本报告 |
| 最终 `verify --design --strict --geometry` | **PASS**（`ok=true`，`strict=true`，`mode=full`；`deliveryReady=false` 仅因未跑 `--open` PowerPoint 实测） |
| `detail-audit` | **PASS**：`micro=24 / types=7 / textBlocks=0 / ratio=1.00 / concrete=illustration/threeD/data/tokens/math` |
| `style-audit` | **0 告警**（`headerBars=0 cardGrid=1 whiteCards=2 panels=2 flowArrows=8 dashedZones=5 stepBadges=3 hues=4/4 pastelArea=0.25 satArea=0 shadowDensity=2 rxUniformity=0 nearAlign=0 medianTextPctW=1.12 typeSizes=5 textColors=5 radii=5`） |
| `geometry` | **PASS 且 clean=true**：`overlap=0 / crossings=0 / labels=0/0 / contrast=4.66`；advisory 全绿：coverage 0.722、alignment 0.804/0.815、hierarchy 4 级单调（26/19/15/13，步长 1.368/1.267/1.154）、palette chromatic=7、colorblind 0/0 |
| `complexity` | **PASS**：`primitives=490`（text 205 / rect 199 / line 51 / path 28 / polygon 7），SVG 71 KB（上限 1500 / 800 / 1536 KB） |
| 图像密度（PIL 口径，原尺寸 / 640px） | 非白 0.524 / 0.534、粉彩 0.236 / 0.245、暗部 0.020 / 0.010、平均饱和度 0.202 / 0.174、彩色像素平均饱和度 0.477 / 0.423、高饱和面积 0.043 / 0.029 |
| 迭代轮次 | 6 轮渲染目检（r1 初稿 → r2 左列上移 + 热图加宽 + 标题/图例调整 → r3 colorbar 标题 σ → r4 热图 normal 列加浅蓝底 → r5 阴影 7→2 + 圆点 r=5→6 + z_t 恶意半段虚线框 → r6 file_stack 96→104px）；另有 2 次审计驱动修正（r2 prose 3→1、r7 尝试降饱和圆点触发 colorblind 后回退 r6） |
| 生成冻结提交 | `30cf24bb5`（r4，sema+svg；打开 P01 之前） |
| 最终提交 | 见文末（r6 收尾 + 本报告） |
| 与 P01 的 review（最终 r6） | `meanAbs=44.75 / ssim=0.3482 / inkIoU=0.129 / inkIoU_soft=0.122 / diffInkPixels=235542`（aspectDelta 13.9%，ink-fit 拒绝配准；design 对比仅咨询） |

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

- 读了 `docs/GENERATION_GAP_ANALYSIS.md`、`docs/STYLE_GUIDE.md` §0（12 条硬规则）、`docs/TOP_CONFERENCE_ANATOMY.md`、`docs/DSL_SPEC.md`、`docs/ATOM_CATALOG.md`、`skills/semagram-figure/SKILL.md`，以及 `style-audit.mjs` / `figure-audit.mjs` 的 round 12 检查实现。
- 用 `read` 目检了 4 张 `docs/gallery/*.webp`（均非 P01；生成阶段未打开 P01）：

| 图 | 类别 | 观察到的可借用技法 | 本图落地 |
| --- | --- | --- | --- |
| P03（NeurIPS 2025） | pipeline | 两个大粉彩面板 + 虚线竖分隔 + ①②③ 编号徽章 + 示例输入/输出照片 + 深色标题文字（无标题条） | 三列粉彩/浅色分区 + 虚线竖分隔 + 3 个 `step_badge` + 深色标题 |
| HD12（NeurIPS 2026） | pipeline | 顶部 3D 块 + 箭头，下方虚线机制区 + 右侧小图表/热图 + 彩色 token | 3D `slab`（12 层 BERT）+ 底部虚线分隔的数据条（热图 + 柱状图） |
| A02（NeurIPS 2024） | architecture | 不等宽列 + 大矩阵/热图锚点 + 密集小标签 + 照片 | 不等宽三列（204/480/340）+ 12×8 热图 + 6 组柱状图 + 真实 hex/token |
| F03（ICLR 2025） | framework | 3 个粉彩面板 + 编号徽章 + 虚线框 + 照片 + 箭头 | 粉彩面板 + 编号徽章 + 虚线 targeted-noising 框 + 跨面板箭头 |

---

## 3. Planner：结构规划（10 行）

1. **画布与网格**：1160×768（宽高比 1.51，落在 1.3–1.8）；`bg=#ffffff font=arial rect_rx=0 snap=4`；外边距 24–28，列间距 44，面板内边距 12。
2. **三列不等宽 + 底部数据条**：左列 `Pcap Preprocessing`（x=24..228，w=204，17.6%W，粉彩蓝 `#eaf4ff` 面板）；中列 `Pre-training`（x=272..752，w=480，41.4%W，浅蓝白 BERT 大框 `#f4f9ff`）；右列 `Fine-tuning with Diffusion Model`（x=796..1136，w=340，29.3%W，粉彩琥珀 `#fff6df` 面板）；底部数据条（x=24..1136，y=564..744，白卡）放 12×8 噪声热图与 Evasion Rate 分组柱状图。列间两条虚线竖分隔（x=250、x=774）。
3. **主锚点（≥10%W × 18%H）**：中列 BERT 大框 480×392（41.4%W × 51.0%H），内部淡色网络线（3 条水平淡线 + 6 条 fan-out 线）、Token/Position/Segment embedding 行、3D `slab`（12 层）、Hidden 行（`h_[CLS]…`）、MUM/SSP 两个黄色头。
4. **次锚点（≥6%W）**：左列 `file_stack` 104px（9.0%W）、中列 `slab` 200×64（17.2%W）、底部 12×8 热图 240×112（20.7%W × 14.6%H）、6 组×3 序列柱状图 548×120（47.2%W × 15.6%H）。
5. **主流程方向与跨面板箭头**：左→中→右→底部数据条。跨面板箭头 3 条：`tokens`（左→中，y=521）、`BERT`（中→右，y=306）、`MER`（右→底部，x=966）；另有列内纵向箭头（左列 3 条、中列 3 条、右列 2 条 + concat 1 条、热图 2 条）。
6. **虚线分隔**：2 条列间竖虚线 + 1 条底部热图/柱状图竖虚线 + 1 条热图 normal/malicious 竖虚线 + 1 个 z_t 恶意半段虚线框（`dash="3,3"`）。
7. **编号步骤**：3 个 `illustration kind=step_badge`（1 蓝 `#1d4ed8`、2 绿 `#047857`、3 琥珀 `#b45309`，r=10，size=24），放在阶段标题左侧。
8. **示例输入/输出（论文具体对象）**：左列 `file_stack`（pcap 文件堆）+ 真实 hex `5056/C05A/7508/A814` + WordPiece `[CLS]/5056/C05A/[SEP]`；中列真实 token 芯片 `[CLS]/5056/C05A/7508/A814/[SEP]` 与 `h_[CLS]…h_[SEP]`；右列 packet 圆点行（绿 normal / 红 malicious / 蓝 Gaussian noise）+ `z_0 → z_{t-1} → z_t → z_T` + 输出 adversarial packet；底部 12×8 噪声热图与 Table 2(a) 真实 MER 柱状图。
9. **色系（≤3 + 1 警示色）**：蓝（预处理 / BERT / Gaussian noise）、绿（normal / Position embedding / 预训练徽章）、琥珀（扩散 / MUM/SSP / forward）、红（malicious / 逃逸 / 警示）；中性墨 `#111827/#1e293b/#475569`。4 个色相家族（3 主色 + 1 警示红），色盲安全 0 冲突。
10. **字号 4 级（按 %W）**：26（图标题，2.24%W）/ 19（阶段与底部标题，1.64%W）/ 15（小节标题、公式，1.29%W）/ 13（正文、token、轴标签、图例，1.12%W）；步长 1.368 / 1.267 / 1.154，标题/正文比 2.0；中位 1.12%W ≥ 1.0%W（双栏阈值）。`step_badge` 内部字号 11.5 不计入几何层级（在 illustration 组内）。

---

## 4. Stylist / Visualizer：关键实现

- **面板与标题**：左列 `panel fill=#eaf4ff stroke=#1e293b sw=1.6 rx=16`、右列 `panel fill=#fff6df stroke=#1e293b sw=1.6 rx=16`；中列 BERT 大框 `rect fill=#f4f9ff stroke=#1e293b sw=1.6 rx=14 shadow="2,3,6,0.14"`；底部数据条 `rect fill=#ffffff stroke=#1e293b sw=1.6 rx=16 shadow="2,3,6,0.14"`。所有标题均为深色文字 `#111827`（700）+ `step_badge`，**无标题条**（`headerBars=0`）。
- **白卡纪律**：白卡仅 2 张——BERT 大框（模型对象，浅蓝白 `#f4f9ff`）与底部数据条（真实数据：热图 + 柱状图）；左/右列内容直接落在粉彩面板上，无内部白卡阵列（`cardGrid=1`）。
- **手绘/3D/纹理**：`illustration kind=file_stack n=4 size=104`（pcap 文件堆，9.0%W）；`slab`（12 层 BERT，200×64，6 阶蓝渐变，`tilt=0.22`）；3 个 `step_badge`；12×8 热图（`colors="#eaf4ff,#bfdbfe,#fde0a0,#fb7185,#be123c"`）；`grouped_bars`（真实 Table 2(a) 数值）；`dot_row` 7 行（r=6，绿/红/蓝）；`chip_row` 9 行（真实 hex / WordPiece / embedding / hidden / MUM / SSP）。
- **BERT 内部**：Token/Position/Segment 三行 `chip_row`（`[CLS],5056,C05A,7508,A814,[SEP]` / `0..5` / `A,A,A,B,B,B`）+ `op` 加号 + `d = 768`；3 条淡蓝水平线（`#dbeafe sw=1.0`）+ 6 条 fan-out 淡线（`#93c5fd sw=1.0`）从 slab 底连到 Hidden 行；`slab` 右侧 `12-layer Transformer / multi-head attention / 12 heads · 768-d`；Hidden 行 `h_[CLS],h_5056,h_C05A,h_7508,h_A814,h_[SEP]`；两个黄色头 `MUM`（`15% mask`、`Masked flow model`、`[CLS]/[MASK]/C05A`）与 `SSP`（`pair BCE`、`Same-origin pair`、`src→dst/dst→src`）。
- **右列扩散链**：`min L_VLB = ∑_t || z_0 − f_θ(z_t, t) ||^2` 置顶；`normal S_ben`（4 绿点）+ `malicious S_mal`（4 红点）+ `cos ≥ 0.9` 徽章 + `FAISS` + `concat` 箭头 → `S_benmal`（4 绿 + 4 红）→ `z_{t-1}`（4 绿 + 红/蓝交替）→ `z_t`（4 绿 + 蓝/红，恶意半段加琥珀虚线框）→ `z_T`（4 绿 + 4 蓝）；前向琥珀箭头 `forward` + `q(z_t|z_{t-1})`，反向蓝箭头 `reverse` + `p_θ(z_{t-1}|z_t)`；输出 `adversarial packet`（8 绿点）+ `evades NIDS` + `classifier-free` 徽章。
- **底部数据条**：左半 `Targeted Noising` + `diffusion steps` + 图例（normal / malicious / noise）+ 12×8 热图（xlabels `50,C0,75,A8,1F,9B,7D,A1,3C,8E,4F,2B`，ylabels `t=0..t=6,T`，colorbar `σ` 0/0.5/1，normal/malicious 虚线分隔，forward/reverse 箭头 + q/p 公式）；右半 `Evasion Rate` + `Botnet · CICFlowMeter` + `+6.69 pp avg` 徽章 + `grouped_bars`（GAN+PSO / TANTRA / DiffuPac × KitNET/DT/IF/MLP/SVM/LR，ymax=100，grid=1，legend=1）。
- **公式（`math`，11 条）**：`d = 768`、`L = L_MUM + L_SSP`、`min L_VLB = ∑_t || z_0 − f_θ(z_t, t) ||^2`、`z_0`、`z_{t-1}`、`z_t`、`z_T`、`q(z_t|z_{t-1})`（右列 + 热图）、`p_θ(z_{t-1}|z_t)`（右列 + 热图）。
- **线宽/圆角/阴影**：显式线宽 5 级（1.0 淡网络线 / 1.2 芯片·徽章·虚线·MUM/SSP / 1.6 面板·BERT·数据条 / 2.2 列内箭头 / 2.4 跨面板与主流程箭头）；圆角 16（面板/数据条）/ 14（BERT 框）/ 6（芯片·徽章·MUM/SSP）/ 4（z_t 虚线框）/ 1.5（柱状图内部）；阴影仅 2 处（BERT 大框 + 底部数据条，`shadowDensity=2`）。

---

## 5. Critic：生成阶段迭代记录

| 轮次 | 改动 | 审计/目检结果 |
| --- | --- | --- |
| r1（初稿） | 按 Planner 写出三列 + 底部数据条（1160×768） | `verify --design --strict --geometry` **PASS**；`style-audit` **0 告警**；目检：热图 12 列 xlabels 偏挤、左列 WordPiece 芯片贴底、`d = 768` 与 Token 行右端相碰、副标题 `over steps` 偏短 |
| r2 | 左列内容整体上移 4px；热图加宽 216→240（cell 18→20px），colorbar/箭头/公式右移；副标题改 `diffusion steps`、图例右移；`d = 768` 移入 BERT 框右上（Token/Position/Segment 芯片 52→50）；`multi-head self-attention`→`multi-head attention` | 首次出现 `prose=3`（副标题 + `multi-head self-attention` + `WordPiece · 65,536 · d = 768`）→ 拆回 `WordPiece · 65,536` + `math d = 768`，`prose=1`；`style-audit` 0 告警 |
| r3 | colorbar 标题 `noise`→`σ`（避免与图例 `noise` 重复） | 目检：热图上方更干净；`style-audit` 0 告警 |
| r4 | 热图色带首色 `#f8fafc`→`#eaf4ff`（normal 列有浅蓝底，与恶意列对比更清楚） | 目检：normal/malicious 两半一眼可分；`style-audit` 0 告警；**冻结提交 `30cf24bb5`** |
| r5（打开 P01 对比后的收尾） | 阴影 7→2（去掉左/右面板、MUM/SSP、file_stack 的阴影，只留 BERT 框 + 底部数据条）；`dot_row` r=5→6；z_t 恶意半段加琥珀虚线框（`rect fill=none dash="3,3"`） | 目检：圆点更接近 P01 的大圆点；虚线框强化 Targeted Noising；`style-audit` 0 告警（`shadowDensity=2`、`dashedZones=5`、`radii=5`）；`verify` PASS |
| r6（最终） | `file_stack` 96→104px（9.0%W，满足插图 ≥9%W） | 目检：文件堆更醒目，标签不碰；`verify` PASS、`style-audit` 0 告警、geometry clean=true |
| r7（尝试后回退） | 圆点降饱和（`#059669→#10b981`、`#be123c→#e11d48`、`#3b82f6→#60a5fa`）以压 `satColored` | `satColored` 仅 0.423→0.420（640px），但 `geometry` 出现 `colorblind` advisory（红/绿在色盲模拟下冲突）→ **回退到 r6** |

最终指标（r6）：见 §0 表。`report.json` 中 `detail-audit micro=24 types=7 textBlocks=0 ratio=1.00`；`geometry` 对比度最小 4.66；`complexity primitives=490`、SVG 71 KB。

---

## 6. 12 条硬规则自检表（最终 r6）

| # | 硬规则 | 本图证据 | 判定 |
| --- | --- | --- | --- |
| 1 | 禁止高饱和标题条 | `headerBars=0`；所有标题为深色 `#111827`（700）+ `step_badge`，无彩色/渐变标题条 | ✅ |
| 2 | 粉彩面板 + 深色标题文字 | 2 个粉彩面板（左蓝 `#eaf4ff`、右琥珀 `#fff6df`，rx=16，sw=1.6）+ 1 个浅蓝白 BERT 大框 + 1 个白色数据条；白卡 2 张（BERT 模型对象 + 真实数据条），`whiteCards=2`、`cardGrid=1` | ✅ |
| 3 | ≤3 色系 + 1 警示色 | `hueFamilies=4`（蓝/绿/琥珀 + 警示红）、`saturatedHues=4`；高饱和面积 `satArea=0`（网格近似）/ 像素高饱和 0.043（原尺寸）；平均饱和度 0.202（原尺寸）/ 0.174（640px）；粉彩面积 0.236（原尺寸）/ 0.245（640px）；彩色像素平均饱和度 0.477（原尺寸）/ 0.423（640px，略高于 0.42 目标） | ✅（satColored 略高，见 §9） |
| 4 | 流程式布局，不是卡片网格 | 跨面板箭头 3 条（`tokens`、`BERT`、`MER`）；`flowArrows=8`（含 BERT 框/数据条内箭头）；面板不等宽 204/480/340；`cardGrid=1` | ✅ |
| 5 | 虚线分隔分区 | `dashedZones=5`：2 条列间竖虚线 + 1 条底部竖虚线 + 1 条热图 normal/malicious 竖虚线 + 1 个 z_t 恶意半段虚线框 | ✅ |
| 6 | 编号步骤用圆形徽章 | `stepBadges=3`（`illustration kind=step_badge` 1/2/3，r=10，深底白字） | ✅ |
| 7 | 每图 ≥1 个示例输入/输出 | `file_stack`（pcap 文件堆）、真实 hex `5056/C05A/7508/A814`、WordPiece `[CLS]/5056/C05A/[SEP]`、packet 圆点行、12×8 热图、Table 2(a) 柱状图 | ✅ |
| 8 | 每图 ≥1 个手绘插图或 3D 块 | `file_stack` 104px（9.0%W）+ `slab` 200×64（12 层 BERT，3D 蓝渐变）+ 3 个 `step_badge` | ✅ |
| 9 | 论文原术语与真实数据 | MUM / SSP / `z_t` / `L_VLB` / WordPiece / pcap / session / `[CLS]`/`[SEP]`/`[MASK]` / `5056`/`C05A`/`7508`/`A814` / KitNET·DT·IF·MLP·SVM·LR / Table 2(a) 数值 / `+6.69 pp avg`；`placeholderTokens=0`；公式用 `math` | ✅ |
| 10 | 质感层次 | 线宽 5 级（1.0/1.2/1.6/2.2/2.4）；圆角 16/14/6（+ 内部 4/1.5）；阴影仅 2 处（BERT 框 + 数据条，`shadowDensity=2`）；3D slab 渐变 + 热图色带 + 淡网络线 + 虚线框 | ✅ |
| 11 | 信息密度 | `micro=24 / types=7`（≥6 / ≥3）；主锚点 BERT 框 41.4%W × 51.0%H；次锚点 file_stack 9.0%W、slab 17.2%W、热图 20.7%W、柱状图 47.2%W；非白 0.524（≥0.50） | ✅ |
| 12 | 禁止仪表盘味 | `headerBars=0`、`cardGrid=1`、`whiteCards=2`、`panels=2`、`icons=0`、`flowArrows=8`、`dashedZones=5`、`stepBadges=3`；无「每面板标题条 + 内部白卡 + 等宽网格 + 每卡一图标」组合 | ✅ |

---

## 7. 与原主图 P01 的对比（生成冻结提交 `30cf24bb5` 之后才打开 P01）

原图位置：`E:/aivec-studio/benchmark/originals/P01.jpg`（1010×576，aspect 1.75）；并排图：`.tmp_gen/paper_diffupac/side_by_side.png`（左 P01，右本图 r6）。

### 7.1 review 指标（`review.mjs --ref P01.jpg --cand <png> --json`）

| 指标 | P01 vs 旧 round 11 图 | P01 vs 冻结 r4 | P01 vs 最终 r6 |
| --- | --- | --- | --- |
| meanAbs | 48.89 | 44.48 | **44.75** |
| ssim | 0.2681 | 0.3483 | **0.3482** |
| inkIoU | 0.226 | 0.129 | 0.129 |
| inkIoU_soft | 0.19 | 0.122 | 0.122 |
| diffInkPixels | 228290 | 234657 | 235542 |
| candidateFit | scale 0.8, aspectDelta 0.081 | scale 0.75, aspectDelta 0.139 | scale 0.75, aspectDelta 0.139 |
| ink-fit | 拒绝（8.1% > 8%） | 拒绝（16.9%） | 拒绝（16.9%） |
| residual（share） | missing 38.7% / extra 23.9% / tone 27.5% / bg 7.8% / shade 2.2% | missing 59.3% / extra 17.5% / tone 15.0% / bg 5.5% / shade 2.6% | missing 59.1% / extra 18.1% / tone 14.9% / bg 5.4% / shade 2.5% |

> 说明：本图宽高比 1.51 vs P01 1.75（底部数据条使画面更高），aspectDelta 13.9% > 8%，ink-fit 拒绝墨迹配准，像素指标只能作结构差异参考。`meanAbs`/`ssim` 比旧 round 11 图更好（44.75 vs 48.89、0.348 vs 0.268），`inkIoU` 更低（0.129 vs 0.226）——旧图 6 区网格与 P01 的三列在墨迹分布上更接近，但那是「仪表盘式」的接近；本图按任务要求增加了底部热图/柱状图并重排了 BERT 内部，墨迹分布差异更大。

### 7.2 像素密度（PIL 口径）

| 指标 | P01 原图（原尺寸 / 640px） | 本图 r6（原尺寸 / 640px） | 旧 round 11 图 |
| --- | --- | --- | --- |
| 尺寸 / 宽高比 | 1010×576 / 1.75 | 1160×768 / 1.51 | 1160×720 / 1.61 |
| 非白像素占比 | 0.452 / 0.483 | **0.524 / 0.534** | 0.714 |
| 粉彩浅色占比（V>0.85, 0.05<S<0.35） | 0.205 / 0.209 | **0.236 / 0.245** | 0.463 |
| 暗部占比（V<0.35） | 0.031 / 0.012 | 0.020 / 0.010 | 0.032 |
| 平均饱和度（非白像素） | 0.278 / 0.255 | 0.202 / 0.174 | 0.220 |
| 彩色像素平均饱和度（S>0.15, V>0.2） | 0.365 / 0.363 | 0.477 / 0.423 | — |
| 高饱和面积（S>0.55, V>0.35） | 0.060 / 0.063 | 0.043 / 0.029 | — |

本图的非白密度、粉彩面积与 P01 接近（0.524 vs 0.452、0.236 vs 0.205），比旧 round 11 图（0.714 / 0.463）明显更克制；平均饱和度更低（0.202 vs 0.278）；彩色像素平均饱和度略高（0.423 vs 0.363，640px），因为高饱和集中在圆点/柱状图/slab 等数据标记上。

### 7.3 目检各维度对比（并排图 `.tmp_gen/paper_diffupac/side_by_side.png`）

| 维度 | P01 原图 | 本图 r6 | 谁更好 / 为什么 |
| --- | --- | --- | --- |
| **结构** | 三列流水线（左 17% / 中 48% / 右 35%），顶部 3 条浅蓝标题条，列间虚线竖分隔；中间巨大浅蓝 BERT 框（密集淡网络线 + 大号 `BERT` + 上下两排 token 椭圆），embedding 行在 BERT 框下方虚线框内；右列纵向点序列链 `z_0 → z_{t-1} → z_t → z_T` + 前向/反向箭头 + Targeted Noising 虚线框；无底部数据条。 | 三列不等宽（17.6% / 41.4% / 29.3%）+ 底部数据条；深色标题 + 3 个编号徽章 + 2 条虚线竖分隔；中列 BERT 大框（embedding 行在上、3D slab、Hidden 行、MUM/SSP 黄色头在下）；右列点序列链 + 前向/反向箭头 + z_t 恶意半段虚线框 + L_VLB + classifier-free；底部 12×8 热图 + Evasion Rate 柱状图。 | **P01 更「一篇论文一张图」**：三列一条主线、BERT 大框是绝对中心、点序列链一眼看懂；**本图信息更全**（按任务要求补了热图、柱状图、L_VLB、classifier-free、3D slab），但底部数据条让主线不如 P01 集中，BERT 框的「大号 BERT」视觉中心不如 P01 强。 |
| **信息量** | BERT 内部深：上下两排 token 椭圆（`h_[CLS]…h_[PAD]`）、密集淡网络线、大号 `BERT`、Token/Position/Segment embedding 行（`E_[CLS]…`、`E_1…E_N`、`E_S/E_D`）与 Src-to-dst / Dst-to-src 括号；左列有 pcap 文件堆、Session 胶囊、两张包头部小表（IP/端口/协议）、hex 字符串 `5056C05A75085…`、Tokenization 芯片；右列有 normal/malicious 点阵、Contextually relevant pairing、Packet Seq. Concatenation、`S_ben`/`S_mal`、`z_0/z_{t-1}/z_t/z_T`、`q(z_t\|z_{t-1})`、`p_θ(z_{t-1}\|z_t)`、Targeted Noising 虚线框、Forward/Reverse Process、Gaussian Noise 图例。**没有**：热图、逃逸率柱状图、L_VLB、classifier-free、12 层/768 维、cos≥0.9、`+6.69 pp`。 | 覆盖论文文字里的更多贡献点：file_stack、session split、hex `5056/C05A/7508/A814`、WordPiece `[CLS]/5056/C05A/[SEP]`、Token/Position/Segment 行、3D 12 层 slab、`h_[CLS]…h_[SEP]`、MUM/SSP 黄色头（15% mask / pair BCE）、`L = L_MUM + L_SSP`、`d = 768`、`L_VLB`、`cos ≥ 0.9`、FAISS、classifier-free、`z_0/z_{t-1}/z_t/z_T`、`q`/`p_θ`、Targeted Noising 虚线框、12×8 热图、Table 2(a) 6 分类器 MER 柱状图、`+6.69 pp avg`。**没有**：包头部小表（IP/端口/协议）、hex 长字符串、`[PAD]`、密集 BERT 网络线、大号 `BERT` 文字、Gaussian Noise 图例（图例在底部数据条）。 | **P01 在 BERT 内部与包字段上更深**（token 椭圆、embedding 行、包头部表、hex 长串）；**本图在论文贡献覆盖面上更广**（热图、柱状图、L_VLB、classifier-free、3D slab、编号徽章）。 |
| **排版** | 1010×576；三列不等宽；标题条 + 虚线分隔；字号偏小（约 8–10px@1010 ≈ 0.8–1.0%W），BERT 框内 `h_i` 椭圆很淡；左列留白较多；手工感强。 | 1160×768；三列 + 底部数据条；4 级字号（26/19/15/13 = 2.24/1.64/1.29/1.12%W），中位 1.12%W；4px 网格（within 0.804、nearAlign 0）；无重叠/遮挡；对比度 ≥4.66。 | **本图排版更规范、字号更大、层级更清楚**；**P01 更紧凑、焦点更集中**（一个大 BERT 框压住画面）。本图底部数据条让画面更高（1.51 vs 1.75），缩到 50% 时热图 xlabels 偏小但可读。 |
| **配色** | 白底 + 浅蓝 BERT 框 + 黄色 SSP/MUM 框 + 绿/红/蓝大圆点 + 灰色 Session 胶囊；低饱和、平涂、无阴影/渐变；粉彩只有 BERT 框一块（0.205）。 | 白底 + 2 个粉彩面板（蓝/琥珀）+ 浅蓝白 BERT 框 + 白色数据条；蓝/绿/琥珀/红 4 色系；粉彩 0.236；平均饱和度 0.202；阴影仅 2 处；3D slab 蓝渐变 + 热图色带；色盲安全 0 冲突。 | **P01 更克制、语义直接**（绿=normal、红=malicious、蓝=noise）；**本图更「2024–25 顶会」**（粉彩面板 + 深色标题 + 编号徽章 + 3D + 热图/柱状图），粉彩面积与 P01 接近，平均饱和度更低；彩色像素平均饱和度略高（0.423 vs 0.363）。 |
| **可读性** | 大圆点 + 大号 `BERT` 非常直观；但包头部小表、hex 长串、`h_i` 椭圆与 `[MASK]`/`[PAD]` 在缩印时难读。 | 字号更大、对比度 ≥4.66、无重叠；圆点 r=6 清晰；热图 12 列 2 字符 hex 标签在 100% 可读、50% 偏小；BERT 框内元素多但分区清楚（embedding 行 / slab / Hidden / MUM·SSP）。 | **P01 在「扩散过程」与「BERT 中心」上更直观**；**本图在文字可读性、定量证据、图例/坐标完整性上更好**。 |
| **审美** | 经典 NeurIPS 平涂风：大 BERT 框 + 大圆点 + 黄色头，手绘/定制感强，像作者为这篇论文专门画的机制图；但缺定量结果与现代质感。 | 现代顶会论文图风：粉彩面板 + 深色标题 + 编号徽章 + 虚线分隔 + 3D slab + 热图 + 柱状图 + 真实数据；更精致、信息更全，但手绘感不如 P01，BERT 框的视觉中心不如 P01 集中。 | **P01 更有「为这篇论文定制」的辨识度**（BERT 大框 + 大圆点 + 黄色头）；**本图更精致、规范、信息完整**，且按任务要求补上了热图与逃逸率柱状图。 |

### 7.4 对比后的收尾（r5/r6）与协议说明

- **协议**：r1–r4 生成阶段未打开 `benchmark/originals/P01.jpg` 或 `docs/gallery/P01.webp`；r4 冻结提交 `30cf24bb5` 后才打开 P01 做对比。
- **对比后收尾**：打开 P01 后做了 2 轮小幅风格收尾——r5（阴影 7→2、圆点 r=5→6、z_t 恶意半段加虚线框）与 r6（file_stack 96→104px）。这些改动受 P01 对比启发（大圆点、Targeted Noising 虚线框、更少的阴影），因此本报告同时给出冻结 r4 与最终 r6 的 review 指标（§7.1），最终交付为 r6。
- **未做的**：没有把 P01 的包头部小表、hex 长串、密集 BERT 网络线、大号 `BERT` 文字搬进本图（避免复刻原图；且左列空间已被 file_stack/session/hex/WordPiece 占满）。

---

## 8. 审美自评

- **优点**：三列不等宽 + 虚线竖分隔 + 3 个编号徽章，一眼是「三阶段流水线」而不是卡片网格；左列 file_stack + 真实 hex/WordPiece 芯片、中列 BERT 大框（embedding 行 + 3D slab + Hidden + 黄色 MUM/SSP）、右列圆点链（绿/红/蓝 + 前向/反向箭头 + q/p/L_VLB + 虚线框）、底部热图 + 真实 MER 柱状图——每列都有「这篇论文独有」的视觉语言；粉彩面积 0.236、平均饱和度 0.202、阴影 2 处、无标题条，整体克制、接近 P01 的密度；字号 4 级、中位 1.12%W，50% 缩印可读。
- **不足**：① BERT 框的视觉中心不如 P01 的「大号 BERT + 密集网络线」强，3D slab 抢了一部分注意力；② 底部数据条让画面更高（1.51 vs 1.75），与 P01 的宽高比差 13.9%；③ 左列没有 P01 的包头部小表与 hex 长串，包字段的「真实感」略弱；④ 彩色像素平均饱和度 0.423（640px）略高于 0.42 目标；⑤ 热图 12 列 2 字符标签在 50% 缩印时偏小；⑥ 右列 `forward` 标签用琥珀色、`reverse` 用黑色（为控制文字颜色 ≤5 种），语义上略不对称。
- **总评**：从「SaaS 仪表盘」转为「论文机制图」的目标基本达成——`headerBars=0`、`cardGrid=1`、`whiteCards=2`、`panels=2`、`flowArrows=8`（3 条跨面板）、`dashedZones=5`、`stepBadges=3`、`hues=4`、`pastelArea=0.25`、`shadowDensity=2`；与 P01 并排看，结构、密度、配色已接近，信息覆盖更广，但「手绘定制感」和「BERT 中心」仍不如 P01。

---

## 9. 引擎与流程 gap 清单

### 9.1 引擎 gap

1. **`panel` 标题不支持内联编号徽章/偏移**：`title_style=text|line` 的标题固定在 `x+pad`，无法在标题左侧放 `step_badge`；本图改为手写标题 + `step_badge`。建议 `panel` 增加 `title_badge=` 或 `title_x=`。
2. **`step_badge` 字号不可控**：字号由 `r*1.15` 派生（r=10 → 11.5），会进入 SVG 字号统计；本图靠正文 13px 保持 5 级字号（13/11.5=1.13 ≥1.1）。建议增加 `text_size=`。
3. **`dot_row` 不支持半填充/双色圆点**：P01 的 `z_{t-1}`/`z_t` 用半红半蓝圆点表示加噪中间态；本图用 `colors=` 交替近似。建议 `dot_row` 支持 `split=` 或逐点 `fills=`。
4. **`heatmap` 密集列标签**：12 列 2 字符标签在 18px cell 下偏挤，本图加宽到 240px（20px cell）解决；建议 `label_rotate=` 或 `label_every=`。
5. **`line`/`path` 的 `label=` 只支持中点左右/上下**：两条平行箭头（forward/reverse）的标签会相撞，本图改用独立 `text`；建议 `label_t=`（沿箭头位置）或 `label_pos=top|bottom`。
6. **`rect fill=none` 的 `rx` 计入 `radii`**：z_t 虚线框 `rx=4` 使 `radii` 从 4 升到 5（上限 5）；建议虚线框用 `zone` 或 `radii` 检查跳过 `fill=none` 的框。
7. **`grouped_bars` 图例位置固定**：图例固定在绘图区右上；3 序列可放下，但建议 `legend_pos=`。
8. **`illustration kind=file_stack` 无标签**：本图在下方手写 `capture.pcap`；建议 `label=`。
9. **缺 `table`/`code` 原子**：P01 的包头部小表（IP/端口/协议）与 hex 长串没有对应原子；本图用 `chip_row` 近似。建议 `table`/`code` 或 `packet_table` 原子。
10. **`chip_row` 无逐芯片宽度**：`[CLS]` 与 `5056` 等宽；建议 `widths=` 或 `auto=1`。

### 9.2 流程/审计 gap

1. **「只读文字」与「版式契约」的口径**：本轮父代理已在任务里给出 P01 的三列版式、BERT 大框、点序列、热图/柱状图要求，因此生成阶段虽未打开 P01，但并非纯文字生成；报告已如实说明。
2. **对比后收尾的协议**：本轮在打开 P01 后做了 r5/r6 小幅收尾；若要保持严格「冻结版 = 交付版」，应在打开 P01 前完成所有风格收尾，或明确允许「对比后收尾」并同时报告两版指标（本报告采用后者）。
3. **`style-audit` 的 `satArea` 只看 `rect/panel/zone` 填充**：`dot_row`/`chip_row`/`illustration`/`grouped_bars` 的高饱和色不计入，导致 `satArea=0`，而像素级 `satColored=0.423`（640px）略高于 0.42 目标；建议增加像素级 `satColored` 检查或把 `dot_row`/`chip_row` 计入。
4. **`flowArrows` 把非面板容器内的箭头也算作跨面板箭头**：本图 `flowArrows=8`，真实跨面板箭头只有 3 条（`tokens`/`BERT`/`MER`），其余 5 条在 BERT 框与底部数据条内；建议区分「跨面板」与「容器内」。
5. **`panels` 与白卡的边界**：BERT 大框用 `#f4f9ff`（近白）被计为白卡而非粉彩面板，因此 `panels=2`、`whiteCards=2`；视觉上它是浅蓝大框。建议 `style-audit` 输出 `pastelPanels` 与 `lightCards` 的明细，便于报告解释。
6. **`verify --design --strict --geometry` 的 `deliveryReady=false`**：仅因未跑 `--open` PowerPoint 实测（与 round 11 相同）；本轮按任务要求只跑 `--design --strict --geometry`，未做 PowerPoint 实测。
7. **review 的 ink-fit 拒绝**：本图 aspect 1.51 vs P01 1.75（aspectDelta 13.9% > 8%），ink-fit 拒绝配准，像素指标只能作结构差异参考；若要与 P01 做像素级对比，需要把底部数据条移到右侧或去掉（但任务要求底部或右侧放热图 + 柱状图，本图选择底部）。

---

## 10. 复现命令

```bash
node skills/semagram-figure/scripts/compile.mjs docs/validation/generation/paper_diffupac.sema \
  -o docs/validation/generation/paper_diffupac.svg --png .tmp_gen/paper_diffupac/final.png
node skills/semagram-figure/scripts/verify.mjs docs/validation/generation/paper_diffupac.sema \
  --design --strict --geometry --outdir .tmp_gen/paper_diffupac
node skills/semagram-figure/scripts/style-audit.mjs docs/validation/generation/paper_diffupac.sema --json
node skills/semagram-figure/scripts/review.mjs --ref .tmp_gen/paper_diffupac/P01.jpg \
  --cand .tmp_gen/paper_diffupac/final.png --json
```

---

## 11. 提交记录

- 生成冻结提交：`30cf24bb5` — `Redo paper_diffupac in paper-figure style (round 12)`（r4，sema+svg；打开 P01 之前）。
- 最终提交：见 `git log --oneline -2`（r6 收尾 + 本报告）。
