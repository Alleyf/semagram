# paper_diffupac — 只读论文文字生成 DiffuPac 主图并与原主图对比（round 11）

## 0. 交付与结论

| 项 | 结果 |
| --- | --- |
| 论文 | **DiffuPac: Contextual Mimicry in Adversarial Packets Generation via Diffusion Model**（Jasni, Manada, Watabe；NeurIPS 2024；[proceedings](https://proceedings.neurips.cc/paper_files/paper/2024/hash/f1a92c4df8cd7dc1cab2613fb999d5e7-Abstract-Conference.html)） |
| 输入 | 仅论文文字：摘要、Introduction、§3 Method（3.1–3.3）、§4 Experiments（Table 2/3 数值）、Appendix A.1–A.2；**生成阶段未打开** `benchmark/originals/P01.jpg`、`docs/gallery/P01.webp`、`benchmark/candidates/P01_hand.sema`、`docs/validation/hand_drawn/P01*`、`docs/validation/generation/*` 中任何 P01 相关文件，也未搜索该论文图片 |
| 产物 | `docs/validation/generation/paper_diffupac.sema`、`paper_diffupac.svg`（1160×720，83.7 KB，纯矢量）、本报告 |
| 最终 `verify --design --strict --geometry` | **PASS**（`ok=true`，`strict=true`，`mode=full`；`deliveryReady=false` 仅因未跑 `--open` PowerPoint 实测） |
| `detail-audit` | **PASS**：`micro=36 / types=10 / textBlocks=11 / ratio=0.77` |
| `style-audit` | **0 告警**（`bands=0 panels=5 saturatedPanels=0 prose=1 dots=2 medianTextPctW=1.03 grayTextPct=0 inkStrokePct=100 fills=25 hueFamilies=4 typeSizes=6 textColors=5 strokeWidths=3 radii=4 nearAlign=0`） |
| `geometry` | **PASS 且 clean=true**：`overlap=0 / crossings=0 / labels=0/0 / contrast=5.02`（119 项检查）；advisory 全绿：coverage 0.823、alignment 0.879/0.841、hierarchy 4 级单调（26/17/14/12，步长 1.529/1.214/1.167）、palette chromatic=8、colorblind 0 |
| `complexity` | **PASS**：`primitives=549`（rect 255 / text 218 / line 37 / path 30 / polygon 9），SVG 83.7 KB（上限 1500 / 800 / 1536 KB） |
| 图像密度（PIL） | 非白 0.714、粉彩 0.463、暗部 0.032、平均饱和度 0.22 |
| 迭代轮次 | 3 轮渲染目检（r1 初稿 → r2 修 Panel 3 公式位置 + 热图加宽 → r3 热图加 normal/malicious 虚线分隔）；另有 2 次审计驱动修正（色系 5→4、圆角 8→4） |
| 与原主图 P01 的 review（生成提交后才看原图） | `meanAbs=48.89 / ssim=0.2681 / inkIoU=0.226 / inkIoU_soft=0.19 / diffInkPixels=228290`（candidateScaled=true，aspectDelta 8.1%，ink-fit 拒绝配准；design 对比仅咨询） |
| 提交 | 生成冻结提交 `00a29a7ad`（sema+svg，看原图之前）；本报告随后提交 |

---

## 1. 论文方法摘要（读到的要点）

- **问题**：ML/DL 驱动的 NIDS 很强，但现有对抗包生成方法（Traffic Manipulator = GAN+PSO、TANTRA = LSTM、RL 等）都假设攻击者能访问 NIDS 分类器/特征提取器（surrogate/white-box），不现实。DiffuPac 在**对 NIDS 零先验知识**（classifier-free）下生成能逃逸检测的对抗包。
- **三阶段**（§3，Figure 1 caption 文字）：
  1. **pcap pre-processing**（§3.1）：pcap 按 IP/端口/协议切成 session（双向流）→ 再切成单向流 src-to-dst / dst-to-src；每字节转 hex，用 WordPiece 分词（token 0–65535，词表 65536），加 `[CLS] [SEP] [PAD] [MASK]`；每条流只取前 3 个包（每 session 6 个包）。
  2. **Pre-training**（§3.2）：输入 = Token + Position + Segment 三种 embedding 相加（各 768 维）；BERT 12 层 / 12 头 / 768 维 / 最大长度 512。两个预训练任务：**MUM**（Masked Unidirectional Flow Model，15% mask，80/10/10 替换策略，NLL）与 **SSP**（Same Sequence-origin Prediction，判断包对是否同向连续，二分类 BCE）；`L = L_MUM + L_SSP`。
  3. **Fine-tuning with Diffusion Models**（§3.3）：
     - **Contextual concatenation**：用预训练 BERT 嵌入 normal `S_ben` 与 malicious `S_mal`，按相似度阈值 τ=0.9（FAISS）找上下文对齐的配对，拼成 `S_benmal`，`z_0 = EMB(S_benmal)`。
     - **Targeted noising**：`z_t = x_t ⊕ y_t`（x_t 属 S_ben、y_t 属 S_mal），前向 `q(z_t|z_{t-1})` 只对 malicious 部分加噪，normal 部分保持干净。
     - **Reverse with normal guidance**：BERT 作为去噪引擎（fine-tune），把拼接序列当整体去噪，`p_θ(z_{t-1}|z_t)`，优化 `L_VLB`（重建 z_0，强调 malicious 融入 normal 模式）；classifier-free guidance。
     - **Model dictionary**：区分 **mutable** 字段（TCP flags、TTL、window size）与 **immutable** 字段（5-tuple、payload），训练后把修改过的 mutable 字段与保留的 immutable 字段重组，保证包的功能完整性。
- **实验**（§4）：Kitsune + CICIDS-2017；6 类攻击 × 6 个分类器（KitNET/DT/IF/MLP/SVM/LR）× 2 个特征提取器（AfterImage/CICFlowMeter）；指标 MER = 1 − N_adv/N_mal。DiffuPac 平均比 Traffic Manipulator 高 9.12 pp、比 TANTRA 高 4.26 pp、总体平均高 **6.69 pp**；Table 2(a) Botnet/CICFlowMeter 的 MER：KitNET 37.24/50.69/46.48、DT 35.88/49.62/60.98、IF 39.78/42.93/49.71、MLP 41.05/53.87/63.05、SVM 88.79/91.95/64.49、LR 24.72/30.52/42.08（GAN&PSO / TANTRA / Ours）。

---

## 2. Retriever：文档与同类顶会原图

- 读了 `docs/TOP_CONFERENCE_ANATOMY.md`、`docs/STYLE_GUIDE.md`、`docs/DSL_SPEC.md`、`docs/ATOM_CATALOG.md`、`skills/semagram-figure/SKILL.md`、`references/design-taste.md`、`references/mechanism-spec.md`、`references/paper-to-figure-workflow.md`，以及 round 10 的 `training_pipeline_3d.sema` / `_report.md` 作为通过门禁的写法样例。
- 用 `read` 目检了 5 张 `docs/gallery/*.webp`（均非 P01）：

| 图 | 类别 | 观察到的可借用技法 | 本图落地 |
| --- | --- | --- | --- |
| F01（WKM, NeurIPS 2024） | framework/teaser | 双粉彩面板、大插图（机器人/搜索树）、红/绿路径、图例 | 5 个粉彩面板 + 白卡图表；大插图 `network`/`brain` 108px；语义色图例 |
| HD08（ICLR 2027） | framework | 4 列粉彩面板 + 白卡 + 大图标（≥40px）+ 每列一个机制微图 | 每面板标题条 + 44px duotone 图标 + 面板内机制微图 |
| HD12（ICLR 2025） | pipeline | 顶部大 3D 块 + 下方虚线机制区 + 右侧大曲线图 | 3D `slab`（12 层 BERT）+ `box3d`（BERT 去噪器）+ 大热图/大柱图 |
| A02（NeurIPS 2024） | architecture | 粉彩分区、密集小标签、大矩阵/热图锚点 | 12×8 噪声热图（主锚点）+ 6 组柱状图（次锚点） |
| P03（NeurIPS 2024） | pipeline | 阶段标题条、粗箭头、示例输入/输出、底部图例 | 渐变标题条 + 粗数据流箭头 + token 序列示例 + 底部图例 |

---

## 3. Planner：结构规划（10 行）

1. **画布与网格**：1160×720（宽高比 1.61，落在 1.3–1.8）；`bg=#ffffff font=arial rect_rx=0 snap=4`；外边距 24，面板间距 12–16，面板内边距 12。
2. **两行六区**：上排 3 个粉彩面板对应论文三阶段——① 蓝 `#eff6ff`（x=24..308）pcap 预处理、② 绿 `#e9f8ee`（x=324..656）BERT 预训练、③ 琥珀 `#fff6df`（x=672..1136）扩散微调；下排 3 区——④ 琥珀 `#fff6df`（x=24..464）跨扩散步的 targeted noising 热图、⑤ 粉 `#fdeef2`（x=480..780）Model Dictionary、⑥ 白卡（x=796..1136）Evasion Rate 柱状图。粉彩面板共 5 个（≤5），白卡不计入面板。
3. **主锚点（≥10%W × 18%H）**：④ 的 12×8 噪声热图 216×136 网格（18.6%W × 18.9%H，含标签 216×154 = 21.4%H）；⑥ 的 6 组×3 序列柱状图 316×156（27.2%W × 21.7%H）。
4. **次锚点（≥6%W）**：② 的 3D `slab` 120×84（10.3%W × 11.7%H）、③ 的 `box3d` BERT 96×40（8.3%W）、① 的 `network` 插图 108px（9.3%W）、② 的 `brain` 插图 108px（9.3%W）、③ 的 8-token 拼接序列 172×24（14.8%W）。
5. **信息流**：上排左→右 ①→②→③（阶段编号 ①②③ + 面板间 12px 间距）；① 内自上而下「pcap → session → 单向流 → hex → WordPiece」；② 内「embedding 相加 → 12 层编码器 → MUM/SSP 双头 → 损失」；③ 内自上而下「S_ben + S_mal → 拼接 S_benmal → 前向 targeted noising → BERT 反向去噪 → adversarial packet → guidance/classifier-free + L_VLB」；④ 内热图纵向 t=0→T 为前向（右侧向下箭头），T→0 为反向（向上箭头）；⑤ 内 mutable/immutable 两卡 → 重组包；⑥ 柱状图横轴 6 个分类器、纵轴 MER %。
6. **机制微图**：`heatmap`×1、`grouped_bars`×1、`tokens`×12、`slab`×1、`box3d`×1、`illustration`×2、`icon`×6、`op`×1、`math`×6、`badge`×4、`dot`×2、`panel`×5 → `micro=36 / types=10`。
7. **字号 4 级（按 %W）**：26（图标题，2.24%W）/ 17（面板标题，1.47%W）/ 14（正文、卡片标题、公式，1.21%W）/ 12（注释、token、轴标签、图例，1.03%W）；步长 1.529 / 1.214 / 1.167，标题/正文比 1.86；中位 1.03%W ≥ 1.0%W（双栏阈值）。
8. **配色角色（4 色系 + 中性墨）**：蓝 `#1d4ed8`/`#dbeafe` = normal 包 / 预处理 / 输入；绿 `#059669`/`#dcfce7` = BERT 预训练；琥珀 `#b45309`/`#fde0a0` = 扩散 / malicious 包 / 微调；玫瑰 `#be123c`/`#fecdd3` = 噪声 / 对抗 / 焦点与结果；墨色 `#111827/#334155/#475569/#1e293b`。显式彩色 8 个（`#dbeafe #fde0a0 #fecdd3 #1d4ed8 #059669 #b45309 #be123c #fbbf24`），色盲安全 0 冲突。
9. **质感**：5 个粉彩 `panel`（rx=16、`shadow="2,3,6,0.14"`、墨色描边 sw=1.4）+ 6 条渐变标题条（rx=10、`shadow="1,2,4,0.12"`）+ 白卡（rx=10，图表卡 rx=16）+ 2 个大插图（`shadow="2,3,6,0.14"`）+ 1 个 `slab` + 1 个 `box3d` + 6 个 44px duotone 图标（3.8%W）。
10. **密度目标**：nonwhite ≥0.50、pastel ≥0.25；实测 nonwhite 0.714、pastel 0.463、平均饱和度 0.22。

---

## 4. Stylist / Visualizer：关键实现

- **面板与标题条**：`panel fill=#eff6ff/#e9f8ee/#fff6df/#fff6df/#fdeef2 stroke=#1e293b sw=1.4 rx=16 shadow="2,3,6,0.14"`；标题条 `rect rx=10 fill=c0->c1 shadow="1,2,4,0.12"`（蓝 `#dbeafe->#bfdbfe`、绿 `#bbf7d0->#86efac`、琥珀 `#fde0a0->#fbbf24`、粉 `#fecdd3->#fda4af`）；图标 `icon style=duotone size=44`（`folder` 蓝、`brain` 绿、`sync` 琥珀、`flame` 琥珀、`shield` 玫瑰、`chart` 玫瑰），44px = 3.8%W。
- **大插图**：`illustration kind=network size=108 n=8`（蓝/绿，9.3%W）与 `illustration kind=brain size=108`（绿，9.3%W），均带阴影。
- **3D**：`slab`（12 层 BERT 编码器，120×84，6 片绿色渐变，`tilt=0.24`）+ `box3d`（BERT 去噪器，96×40，depth=8，琥珀 `fill=#fde0a0 top=#fde0a0 side=#fbbf24`）。
- **主锚点热图**：`heatmap cols=12 rows=8`（216×154，cell 18×17，`gap=1.5 rx=0`，`colors="#f8fafc,#bfdbfe,#fde0a0,#fb7185,#be123c"`，`xlabels=n1..n6,m1..m6`，`ylabels=t=0..t=6,T`，`colorbar=1 colorbar_title="noise" colorbar_ticks="0,0.5,1"`，`label_size=12`）；数值按「normal 列恒定 0.05–0.11、malicious 列从 t=0 的 ~0.06 升到 T 的 ~0.96」构造，直观表达 targeted noising；normal/malicious 两半之间加一条 `dash="3,3"` 墨色分隔线。
- **次锚点柱状图**：`grouped_bars`（316×156，`series="GAN+PSO:...:#64748b;TANTRA:...:#f59e0b;DiffuPac:...:#be123c"`，`groups="KitNET,DT,IF,MLP,SVM,LR"`，`ymax=100 yticks="0,25,50,75,100" grid=1 legend=1 label_size=12`），数据取自 Table 2(a) Botnet/CICFlowMeter 的 MER（6 个分类器全列，DiffuPac 在 DT/IF/MLP/LR 更高、在 KitNET/SVM 更低，如实呈现）；标题条内 badge `+6.69 pp avg`（论文总体平均提升）。
- **tokens**：① 的 hex token 行 `5056,C05A,7508,A814` 与 `[CLS],5056,C05A,[SEP]`；② 的 Token/Position/Segment 三行（`t1..t5` / `p1..p5` / `s1,s1,s2,s2,s2`）+ `op sym="+"` + `768-d`；② 的 MUM `t1,[MASK],t3`；③ 的 `S_ben`（蓝）、`S_mal`（玫瑰）、`S_benmal`（4 蓝 + 4 玫瑰）、前向 `z_t`（4 蓝 + 4 玫瑰 `ε`）、反向 `ẑ_0`（8 蓝 = 已模仿成 normal）。
- **公式（`math`，6 条）**：`d = 768`、`L = L_{MUM} + L_{SSP}`、`q(z_t \mid z_{t-1})`、`z_t = x_t \oplus y_t`（两处）、`\min L_{VLB} = \sum_{t} \| z_0 - f_\theta(z_t, t) \|^2`。
- **圆角/线宽**：作者圆角 3 级（面板与图表卡 16 / 卡片与标题条 10 / pill·token·badge 6）；显式线宽 4 个（1.2 细线·pill·token / 1.4 面板·卡片·badge / 2.2 数据流箭头 / 2.4 热图旁前向/反向箭头）。

---

## 5. Critic：生成阶段迭代记录

| 轮次 | 改动 | 审计/目检结果 |
| --- | --- | --- |
| r1（初稿） | 按 Planner 写出 6 区 .sema（1160×720） | `verify --design --strict --geometry` **PASS**；`style-audit` 2 告警：`hues=5`（`#fde68a` 落在 yellow 家族，与 orange 家族分开）、`radii=8`（badge rx=8、热图 rx=2、lock 图标内部 rx=2 泄漏）；目检：Panel 3 的 `q(z_t\|z_{t-1})` 与标题「Forward: targeted noising」贴在一起；热图 12 列 xlabels 偏挤 |
| r1 审计修正 | `#fde68a`→`#fde0a0`（hue 41，orange 家族，CVD 安全）；badge rx=8→6；热图 rx=2→0；`lock`→`shield`（去掉泄漏的 rx=2，语义也更贴「完整性保护」）；「MER (%) · higher = better」→「higher = best」（prose 2→1） | `style-audit` **0 告警**（hueFamilies=4、radii=4）；geometry clean=true |
| r2 | Panel 3 把 `q(z_t\|z_{t-1})` 移到标题行最右（x=1124 align=end），箭头区留空；热图加宽 204→216（cell 17→18，xlabels 间距更松），colorbar/箭头/标签整体右移 4px | 目检：标题与公式不再相碰；热图标签可读；`verify` PASS、style-audit 0 告警 |
| r3 | 热图 normal/malicious 两半之间加 `line dash="3,3"` 墨色分隔线（x=180） | 目检：两半语义一眼可分；`verify` PASS、style-audit 0 告警、geometry clean=true |

最终指标（`verify --design --strict --geometry`）：见 §0 表。`report.json` 中 `detail-audit micro=36 types=10 textBlocks=11 ratio=0.77`；`geometry` 119 项对比度检查最小 5.02；`complexity primitives=549`、SVG 83.7 KB。

---

## 6. 与原主图 P01.jpg 的对比（生成提交 `00a29a7ad` 之后才打开原图）

原图位置：`E:/aivec-studio/benchmark/originals/P01.jpg`（1010×576，aspect 1.75，`benchmark/originals/` 在本 worktree 只有 `manifest.json`，按 manifest 的 `image_file` 从主工作区复制到 `.tmp_gen/paper_diffupac/P01.jpg` 后对比）。

### 6.1 review 指标（`review.mjs --ref P01.jpg --cand paper_diffupac.png --json`）

| 指标 | 值 | 说明 |
| --- | --- | --- |
| meanAbs | **48.89** | 候选按画布框缩到 0.8（1160×720→928×576）后逐像素平均绝对差 |
| ssim | **0.2681** | 7×7 均匀窗 SSIM（与 benchmark 门禁同定义） |
| inkIoU | **0.226** | 墨迹 IoU（`inkIoU_soft=0.19`） |
| diffInkPixels | 228290 | 差异墨迹像素 |
| candidateFit | `scale=0.8, dx=41, dy=0`，`aspectDelta=0.0812` | 宽高比差 8.1% > 8%，**ink-fit 拒绝墨迹配准**（`ink.skipped`），指标只能作结构差异参考 |
| residual 分解 | missingInk 38.7% / extraInk 23.9% / toneInInk 27.5% / backgroundTone 7.8% / shade 2.2% | 原图的大 BERT 框与点序列行在本图没有同位对应（缺墨）；本图下排三区是原图没有的（多墨）；配色体系不同（墨内色调） |

### 6.2 像素密度与画布（PIL）

| 指标 | P01 原图 | 本图 paper_diffupac | 对比 |
| --- | --- | --- | --- |
| 尺寸 / 宽高比 | 1010×576 / 1.75 | 1160×720 / 1.61 | 本图略高，均在 1.3–1.8 |
| 非白像素占比 | 0.449 | **0.714** | 本图更满（粉彩面板 + 白卡图表） |
| 粉彩浅色占比（V>0.85, 0.05<S<0.35） | 0.206 | **0.463** | 本图粉彩面积约为原图 2.2× |
| 暗部占比（V<0.35） | 0.031 | 0.032 | 接近（墨色描边/文字） |
| 平均饱和度（非白像素） | 0.278 | 0.220 | 原图点序列/黄色头更饱和；本图低饱和底更多 |

### 6.3 目检各维度对比（并排图：`.tmp_gen/paper_diffupac/side_by_side.png`）

| 维度 | P01 原图 | 本图 paper_diffupac | 谁更好 / 为什么 |
| --- | --- | --- | --- |
| **结构** | 3 列流水线：左窄列 Pcap Preprocessing（pcap 文件堆 → Session → 双向流拆分 → hex → Tokenization，纵向箭头）；中间大 Pre-training（浅蓝 BERT 大框，内含 token 椭圆、Token/Position/Segment embedding 行、隐状态椭圆、顶部两个黄色头）；右列 Fine-tuning（normal/malicious 点阵 → 配对 → 拼接 → z_0 → z_{t-1} → z_t → z_T 纵向链 + 前向/反向箭头）。三列用虚线竖线分隔，顶部三条蓝色标题条。 | 2 行 6 区：上排 3 个粉彩面板对应三阶段（① 预处理 ② 预训练 ③ 微调，左→右）；下排 3 区补充机制与结果（④ 噪声热图 ⑤ Model Dictionary ⑥ Evasion Rate 柱状图）。 | **原图结构更「一篇论文一张图」**：三列一条主线，BERT 大框是绝对中心，右列点序列纵向链一眼看懂 z_0→z_T。**本图结构更「方法总览 + 证据」**：上排保留三阶段主线，下排补上原图没有的 model dictionary、噪声热图与定量结果；但 6 区网格比原图的三列更「仪表盘」，主线不如原图集中。 |
| **信息量** | BERT 内部细节深：`[CLS]/[SEP]/[MASK]/[PAD]` 特殊 token、Token/Position/Segment 三行 embedding（E_1..E_N）、隐状态 h_[CLS]..h_[PAD]、两个预训练头、两段式流（Src-to-dst / Dst-to-src 虚线分组）；左列有真实感的 pcap 文件堆与两张包头部小表（IP/端口/协议）；右列有 z_0、z_{t-1}、z_t、z_T 四个状态、`q(z_t\|z_{t-1})`、`p_θ(z_{t-1}\|z_t)`、Targeted Noising 虚线框、Gaussian Noise 图例。**没有**：model dictionary（mutable/immutable）、classifier-free guidance、L_VLB、12 层/768 维、cos≥0.9 配对阈值、逃逸率结果。 | 覆盖论文文字里的更多贡献点：model dictionary（mutable: TCP flags/TTL/Window size vs immutable: 5-tuple/Payload + 重组包）、classifier-free、`L_VLB`、cos ≥ 0.9 配对、12 layers·12 heads、d=768、15% mask、first 3 packets/flow、vocab 65,536、+6.69 pp avg、6 分类器 MER 柱状图、跨扩散步噪声热图。**没有**：z_{t-1} 中间态、Gaussian Noise 图例、包头部小表、E_i/h_i 行、`[PAD]`。 | **原图在 BERT 机制与包字段上更深**（embedding 行、隐状态、特殊 token、真实包表）；**本图在论文贡献覆盖面上更广**（model dictionary、classifier-free、L_VLB、配对阈值、定量结果都是原图没有的）。信息量各有侧重：原图「纵向深」，本图「横向广」。 |
| **排版** | 1010×576；三列不等宽（左 ~17%W、中 ~48%W、右 ~35%W）；顶部标题条 + 虚线分隔；字号偏小（约 8–10px@1010 ≈ 0.8–1.0%W），BERT 框内 h_i 椭圆很淡；左列留白较多；整体对齐手工感强。 | 1160×720；6 个等距面板 + 标题条 + 4 级字号（26/17/14/12 = 2.24/1.47/1.21/1.03%W），中位 1.03%W；4px 网格（within 0.879、nearAlign 0）；无重叠/遮挡。 | **本图排版更规范、字号更大、层级更清楚**（面板标题条、图例、轴标签、colorbar 齐全）；**原图排版更紧凑、焦点更集中**（一个大 BERT 框压住画面，三列分隔线让阶段边界清楚）。本图 6 区在缩到 50% 时注释会偏小。 |
| **配色** | 白底 + 浅蓝 BERT 框 + 黄色预训练头 + 绿/红/蓝点（normal/malicious/noise）+ 灰色 Session 胶囊；低饱和、平涂、无阴影/渐变；粉彩只有 BERT 框一块。 | 5 个粉彩面板（蓝/绿/琥珀/琥珀/粉）+ 白卡图表 + 墨色描边 + 渐变标题条 + 软阴影；4 色系 + 8 个显式彩色，色盲安全；粉彩 0.463、平均饱和度 0.22。 | **原图配色更克制、语义直接**（绿=normal、红=malicious、蓝=noise，点序列一眼可读）；**本图配色更「2024–25 顶会」**（粉彩底 + 高饱和焦点 + 阴影/渐变 + 色盲安全），但面板底色多、视觉噪音比原图高。 |
| **可读性** | 点序列链（绿点→红点→红蓝混合→蓝点）非常直观，Targeted Noising 虚线框 + 图例清楚；但 BERT 框内 h_i 椭圆与左列小字在缩印时难读，`[MASK]`/`[PAD]` 等 token 很小。 | 字号更大、对比度 ≥5.02；热图把「normal 列恒定、malicious 列随 t 变红」一眼画出；柱状图给出定量结论；但 token 用抽象的 `n1..n4 / m1..m4`（原图用真实 hex token `5056/C05A`），且 6 区需要更多视线移动。 | **原图在「扩散过程」这一核心机制上更直观**（点序列 + 颜色混合 + 虚线框）；**本图在文字可读性、定量证据、图例/坐标完整性上更好**。 |
| **审美** | 经典 NeurIPS 平涂风：大 BERT 框 + 点序列 + 黄色头，手绘/定制感强，像作者为这篇论文专门画的机制图；左列略空、整体偏「工程示意」。 | 现代顶会 teaser 风：粉彩面板 + 白卡 + 软阴影 + 渐变标题条 + 3D slab/box3d + 多色插图 + duotone 图标；更精致、更像「成品主图」，但 6 区网格略模板化。 | **原图更有「为这篇论文定制」的辨识度**（BERT 大框 + 点序列是 DiffuPac 独有的视觉语言）；**本图更精致、规范、信息完整**，但记忆点不如原图的 BERT 大框集中。 |

### 6.4 「只看文字描述」丢失了哪些原图才有的信息

1. **原图的视觉隐喻与构图**：三列不等宽 + 虚线分隔、中间巨大的浅蓝 BERT 框（含 token 椭圆、embedding 行、隐状态椭圆）、右列纵向点序列链（z_0 → z_{t-1} → z_t → z_T）——这些是作者为 Figure 1 设计的插画语言，论文文字只给了三阶段名称与机制，无法唯一还原。
2. **BERT 内部的可视化细节**：`[CLS]/[SEP]/[MASK]/[PAD]` 椭圆、Token/Position/Segment 三行 embedding 的 `E_1..E_N` 下标、隐状态 `h_[CLS]..h_[PAD]`、Src-to-dst / Dst-to-src 虚线分组——文字里提到了三种 embedding 与特殊 token，但没有说要把它们画成逐 token 的椭圆/行。
3. **真实包字段示例**：左列 pcap 文件堆里的 IP/端口/协议文本、两张包头部小表、hex 字符串 `5056C05A75085...`——文字里只说了「按 IP/端口/协议切 session、字节转 hex、WordPiece」，具体示例文本是原图自带的。
4. **扩散过程的点序列表示**：用绿/红/蓝圆点表示 normal/malicious/noise、用半红半蓝点表示加噪中间态、用虚线框标 Targeted Noising、用 `z_0/z_{t-1}/z_t/z_T` 四个状态 + 前向/反向箭头 + Gaussian Noise 图例——文字给了 `z_t = x_t ⊕ y_t` 与 `q/p_θ`，但点序列这种表示法是原图的视觉选择（本图改用 token 芯片 + 噪声热图表达同一机制）。
5. **原图的配色与比例**：浅蓝 BERT 框、黄色头、绿/红/蓝点、1010×576（1.75:1）——文字里没有这些；本图按 `STYLE_GUIDE.md` 选了粉彩面板 + 4 色系 + 1160×720（1.61:1）。
6. **没有丢失的方法事实**：model dictionary（mutable/immutable）、classifier-free guidance、L_VLB、cos≥0.9 配对、12 层/768 维、15% mask、first 3 packets/flow、vocab 65,536、+6.69 pp 与 Table 2/3 数值都在论文文字里，本图已覆盖（原图反而没有画 model dictionary 与结果）。

### 6.5 差距原因

- **任务口径不同**：本轮要求「只读文字 + 按 STYLE_GUIDE 生成顶会级主图」，不是复刻原图；原图是作者按 Figure 1 设计的定制机制图（BERT 大框 + 点序列），文字描述无法唯一确定其构图，因此像素指标（meanAbs 48.89 / inkIoU 0.226）天然偏低，且 aspectDelta 8.1% 使 ink-fit 拒绝配准，指标只能作结构差异参考。
- **信息取舍不同**：原图把画布面积几乎全给了 BERT 内部与扩散点序列（纵向深）；本图把下排 40% 面积给了噪声热图、model dictionary 与逃逸率柱状图（横向广），因此 BERT 内部细节（E_i/h_i/特殊 token 椭圆/包头部表）被压缩成 embedding 行 + slab + 两个头卡片。
- **风格代际不同**：原图是平涂 + 细线 + 小字的经典 NeurIPS 风；本图按 round 10 的 `STYLE_GUIDE.md` 走粉彩面板 + 阴影/渐变 + 3D + 大图标，密度（非白 0.714 vs 0.449）与粉彩（0.463 vs 0.206）都显著更高。
- **可改进方向（若允许参考引导迭代，不属于本轮纯文字口径）**：把 ③ 的扩散过程改成纵向点序列链（z_0 → z_{t-1} → z_t → z_T，绿/红/蓝点 + 半红半蓝中间态），把 ② 的 BERT 框放大并补 E_i/h_i 行与 `[CLS]/[SEP]/[MASK]/[PAD]`，把 token 换成真实 hex 示例（`5056/C05A/7508`），把 ① 的 session 卡换成两张包头部小表；同时保留本图的 model dictionary、热图与结果图。

---

## 7. 引擎与流程 gap 清单（按对出图的影响排序）

1. **`style-audit` 的 `radii` 统计泄漏内部圆角**：`icon`（duotone 底 rx=5.5、`lock` 内部 rx=2）与 `grouped_bars`（柱 rx=1.5、图例色块 rx=2.5）的内部圆角被计入 `radii`，作者只用了 3 级圆角（16/10/6）却报 `radii=6–8`。本轮把 `lock` 换成 `shield`、badge rx 8→6、热图 rx 2→0 才压到 0 告警。建议 `style-audit` 像 `strokeWidths` 一样跳过 `icon`/`grouped_bars` 等复合原子的内部 rx。
2. **`style-audit` 的 hue 家族在 45° 处把视觉相同的琥珀色拆成两个家族**：`#fde68a`（hue 48）算 yellow，`#fbbf24`（43）/`#f59e0b`（38）/`#b45309`（28）算 orange，导致「浅琥珀 pill + 深琥珀图标」被判 `hues=5`。本轮改用 `#fde0a0`（hue 41）才回到 4 色系。建议把 yellow/orange 合并为 amber 家族，或把边界放到 55°。
3. **`geometry` 的 `palette.chromatic ≤ 8` 对「粉彩底 + 4 色系」偏紧**：`#dbeafe`、`#fde0a0`、`#fecdd3` 这类浅色填充与 4 个深色强调色、图标色、插图色都计入 chromatic，本图刚好 8 个（`#dbeafe #fde0a0 #fecdd3 #1d4ed8 #059669 #b45309 #be123c #fbbf24`）；再多一个浅色阶就会 advisory 失败。建议把高亮度浅色（lum>0.7）排除或上限提到 10。
4. **`heatmap` 的 `xlabels` 在 12 列 × 18px 下偏挤**：`n6` 与 `m1` 相邻几乎连在一起；没有列分组标签/分隔线选项。本轮用一条 `line dash="3,3"` 手画分隔线绕过。建议 `heatmap` 支持 `xgroups="S_ben,S_mal"`（在列上方画分组标签/分隔线）或 `xlabel_rotate=`。
5. **`tokens` 不支持分组/括号/分隔**：拼接序列 `[S_ben | S_mal]`、加噪后的 `ε` 芯片只能靠 `colors=` 逐项上色，无法在中间画竖线或括号；`[MASK]` 这类 6 字符 token 需要把芯片加宽到 42px 才不溢出。建议 `tokens` 增加 `sep_after="4"`（分组竖线/间距）与按文本自动加宽。
6. **`grouped_bars` 的图例画在绘图区右上角、组标签 `+0.5px`、数值标签 `-0.5px`**：6 组 × 3 序列时数值标签放不下（只能关掉 `value_labels`），组标签 `KitNET` 在 45px 槽宽里几乎贴边；`label_size+0.5` 还会引入 12.5px 的第 5 个字号（`typeSizes=6`）。建议支持 `legend_pos=bottom|outside`、`label_rotate=`、并统一用 `label_size`。
7. **`review.mjs` 的 ink-fit 在宽高比差 >8% 时直接跳过**：本图 1.61:1 vs 原图 1.75:1（aspectDelta 8.1%）刚好越过阈值，`meanAbs/inkIoU` 只能按画布缩放计算，无法做墨迹配准；对「按描述生成」的对比，建议放宽到 12% 或提供 `--fit=canvas|ink` 显式选项。
8. **`benchmark/originals/` 在 worktree 中只有 `manifest.json`**：原图需从主工作区（`E:/aivec-studio/benchmark/originals/P01.jpg`）或按 `image_url` 下载；建议提供 `fetch_originals.mjs` 或在对比流程里自动回退到主工作区/`docs/gallery/<ID>.webp`。
9. **`box3d` 的顶面/侧面颜色需要手写 `top=`/`side=`**，且 `label` 只能居中；`slab` 的 `colors=` 是内部渐变（不计入 palette），但 `box3d` 的 `fill/top/side` 会计入 chromatic（本图 `#fbbf24` 因此占掉 1 个名额）。建议 `box3d` 支持 `colors=` 内部渐变或提供 `preset=amber|blue|green`。
10. **`illustration` 没有「pcap 文件堆 / 数据包 / 表格」类插图**：原图的 pcap 文件堆与包头部小表只能用手搭（本图用 `network`/`brain` + 卡片/胶囊替代）。建议补 `packet`/`file_stack`/`table` 插图或 `table` 原子（小 key-value 表）。
11. **`math` 的 `\oplus`、`\|`、`\min`、`\sum`、`\theta`、`\mid` 均正常**；`\text{}` 未在本图使用。无新增 math gap。
12. **`style-audit` 的 `prose` 阈值 24 字符偏严**：`MER (%) · higher = better`（25 字符）就被计入 prose；本图把副标题保留为唯一 prose（1 ≤ 2），其余注释都压到 ≤24 字符。建议对「轴说明/图例说明」类短句放宽或允许 `note=1` 标记。

---

## 8. 结论

- 只读论文文字（摘要 + §3 Method + §4 数值 + Appendix A）生成 1160×720 六区主图：上排三阶段（pcap 预处理 / BERT 预训练 / 扩散微调），下排三区（跨扩散步 targeted noising 热图 / Model Dictionary / Evasion Rate 柱状图）；`verify --design --strict --geometry` **PASS**，`style-audit` **0 告警**，`geometry` **clean=true**，`detail-audit` micro=36/types=10/ratio=0.77，`complexity` 549 图元 / 83.7 KB。
- 与原主图 P01 的对比：review `meanAbs=48.89 / ssim=0.2681 / inkIoU=0.226`（aspectDelta 8.1%，ink-fit 拒绝配准，仅咨询）；密度本图更高（非白 0.714 vs 0.449、粉彩 0.463 vs 0.206），原图更平涂克制（平均饱和度 0.278 vs 0.220）。
- 目检结论：**原图在「单一 BERT 大框锚点、扩散点序列的直观性、BERT 内部与包字段的深度、三列主线集中度」上更好**；**本图在「论文贡献覆盖广度（model dictionary / classifier-free / L_VLB / 配对阈值 / 定量结果）、字号与排版规范、色盲安全、粉彩与质感」上更好**。差距主要来自文字描述无法还原原图的定制构图（BERT 大框 + 点序列 + 包头部表），以及本轮按 `STYLE_GUIDE.md` 选择了 6 区「方法总览 + 证据」版式而非三列复刻。
- 引擎/流程 gap 见 §7（最优先：`style-audit` radii 泄漏内部圆角、hue 家族 45° 拆琥珀、`palette.chromatic ≤ 8` 偏紧、`heatmap` 列分组标签、`tokens` 分组分隔、`grouped_bars` 图例/标签位置、`review` ink-fit 8% 阈值、originals 在 worktree 缺失）。
