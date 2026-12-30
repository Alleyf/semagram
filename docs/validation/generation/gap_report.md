# 生成图 vs 顶会图 差距证据报告（round 12）

> 配套分析：`docs/GENERATION_GAP_ANALYSIS.md`。
> 样本：`docs/gallery/*.webp` 45 张顶会原图；`docs/validation/generation/*.sema` 11 张生成图（`compile.mjs` 渲染 PNG 后目检）。
> 说明：生成图结构数据来自 SVG/sema 解析；原图结构数据来自 45 张目检（误差 ±1）；像素指标来自 PIL/numpy（640px 归一化）。

## 1. 生成图逐图数据（11 张）

| 图 | 面板/卡 | 白卡 | 标题条 | 跨面板箭头 | 虚线 | asset | 插图 | 图标 | 3D | 微图 heat/curve/bars/tokens | 色相家族 | 彩色饱和度 | 粉彩面积 | 高饱和面积 | detail-audit | style-audit | 目检结论 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ablation_bars | 3 | 6 | 3 | 0 | 0 | 0 | 2 | 6 | 0 | 1/1/1/0 | 4 | 0.494 | 0.215 | 0.090 | PASS micro=15 types=7 | 0 告警 | 3 卡网格 + 标题条；无跨卡箭头 |
| agent_loop | 0（4+4 白卡） | 7 | 1 | 0 | 0 | 0 | 5 | 5 | 0 | 1/1/0/1 | 3 | 0.423 | 0.109 | 0.030 | PASS micro=16 types=7 | 0 告警 | 4+4 等大 120×144 白卡阵列 |
| architecture_transformer | 2 | 4 | 4 | 0 | 0 | 0 | 1 | 5 | 1 | 2/1/0/2 | 3 | 0.373 | 0.397 | 0.026 | PASS micro=22 types=9 | 0 告警 | 2 卡 + 4 标题条；扁平 |
| conceptual_compare | 3 | 4 | 3 | 0 | 0 | 0 | 3 | 3 | 0 | 3/3/0/3 | 3 | 0.424 | 0.386 | 0.039 | PASS micro=21 types=7 | 0 告警 | 3 个 304×512 等宽面板 |
| paper_diffupac | 5 | 16 | 6 | 0 | 1 | 0 | 2 | 6 | 2 | 1/0/1/12 | 4 | 0.418 | 0.321 | 0.055 | PASS micro=36 types=10 | 0 告警 | 2 行 6 区网格；标题条含 `#fbbf24`(S=0.86)；token 抽象 `n1..n4` |
| paper_wkm | 0（2 面板） | 14 | 2 | 0 | 0 | 0 | 5 | 8 | 0 | 0/0/1/0 | 3 | 0.598 | 0.365 | 0.101 | PASS micro=16 types=4 | 0 告警 | 2 条高饱和标题条（`#b45309` 0.95 / `#1d4ed8` 0.87）+ 14 白卡 |
| pipeline_rag | 4 | 14 | 4 | 3 | 0 | 0 | 4 | 4 | 1 | 1/0/2/2 | 3 | 0.426 | 0.318 | 0.038 | PASS micro=23 types=9 | 0 告警 | 4 个 226×512 等宽面板；有 3 条跨面板箭头（唯一较像流程的） |
| polish_generated | 0（4 卡） | 19 | 0 | 0 | 0 | 0 | 0 | 2 | 0 | 1/1/2/0 | 1 | 0.511 | 0.049 | 0.036 | PASS micro=9 types=6 | 0 告警 | 19 白卡；无插图；极简但卡片化 |
| radial_taxonomy | 4 | 21 | 3 | 0 | 2 | 0 | 2 | 9 | 1 | 0/0/1/0 | 3 | 0.565 | 0.359 | 0.080 | PASS micro=17 types=5 | 0 告警 | 4 卡 + 3 条高饱和标题条（`#6d28d9` 0.82 / `#0f766e` 0.87 / `#b45309` 0.95）；6 家族 14 叶子 |
| taxonomy_tree | 2 | 14 | 2 | 0 | 0 | 0 | 1 | 7 | 1 | 0/0/1/0 | 3 | 0.458 | 0.449 | 0.049 | PASS micro=13 types=6 | 0 告警 | 2 卡；粉彩 0.449 偏高 |
| training_pipeline_3d | 4 | 7 | 4 | 1 | 0 | 0 | 2 | 4 | 7 | 1/1/0/1 | 2 | 0.421 | 0.207 | 0.067 | PASS micro=35 types=10 | 0 告警 | 4 卡 2 行；3D 块 7 个（最多）；标题条含 `#fcd34d`(0.69) |

汇总（11 张）：
- 白卡：11/11 有，合计 126 张，均值 11.5（4–21）。
- 标题条：10/11 有，合计 32 条，均值 2.9；其中 9 条 S≥0.6、11 条 S≥0.5。
- 跨面板箭头：9/11 为 0；合计 4 条（pipeline_rag 3、training_pipeline_3d 1），均值 0.36。
- 虚线：9/11 为 0；合计 4 条（diffupac 1、radial 2、其余 0），均值 0.36。
- `asset`：0/11；`illustration`：27 个（11 种通用 kind）；`icon`：59 个（23 种通用 kind）；`box3d`+`slab`：13 个。
- 审计：11/11 `detail-audit` PASS，11/11 `style-audit` 0 告警。

## 2. 原图汇总（45 张，目检）

| 指标 | 计数 | 说明 |
| --- | --- | --- |
| 有彩色标题条 | 9/45（20%） | P01、A01、F03、T03、HD04、HD06、HD18、HD27、HD29；其中高饱和白字仅 HD06/HD18/HD27（3/45）。 |
| 有 ≥3 张白卡 | 约 3/45（7%） | HD29（8 张）、HD06（约 4 张）、HD08（约 4 张）；另有 A02 约 2 张；均值 <0.5。 |
| 白卡 + 标题条网格 | 1/45 | HD29 的 2×4 网格；其余多列图（HD18/HD26/HD27/HD11/HD12/HD13/HD14/HD04/HD08 等）是粉彩面板 + 流程内容，不是白卡网格。 |
| 跨面板流程箭头 | 约 38/45 有 ≥2 条；均值 ~3.5 | P01、F01、A01、A02、A03、F03、P02、P03、C02、S02、S03、HD01–HD14、HD18–HD20、HD23、HD25、HD27–HD30 等；T02/HD18/HD29 等少数为 0–1 条。 |
| 虚线分隔/分组框 | 约 30/45（67%） | P01 列间虚线、HD01/HD02/HD03/HD04/HD06/HD07/HD08/HD09/HD10/HD11/HD12/HD13/HD14/HD15/HD18/HD19/HD20/HD23/HD25/HD26/HD27/HD28/HD29/HD30、A02、A03、F03、P02、P03、S03、T03 等。 |
| 照片/渲染/截图 | 26/45（58%） | A02、C02、HD01、HD02、HD03、HD04、HD06、HD07、HD08、HD09、HD10、HD11、HD12、HD14、HD15、HD18、HD19、HD20、HD21、HD22、HD23、HD25、HD27、HD29、HD30、S02。 |
| 手绘/定制插图 | 约 15/45 | F01 机器人、P01 pcap 堆、HD06 烧瓶/书、HD11 图标、HD27 分子、HD28 树、HD30 机器人、HD19 机械臂、HD25 世界、HD10/HD14 点云、HD05 堆叠块、HD16 梯形… |
| 3D 块/等距元素 | 约 10/45 | HD05、HD10、HD12、HD14、HD16、HD25、HD27 等。 |
| 编号步骤徽章 | 约 7/45 | HD06、HD11、HD20、HD27、HD28、P03 等。 |
| 色相家族 | 均值 2.09 / 中位 2.0 | 60% 的图只有 1–2 个色系。 |
| 彩色像素平均饱和度 | 0.396 / 中位 0.383 | 高饱和只给数据点/插图/照片。 |
| 粉彩面积 | 0.180 / 中位 0.136 | 粉彩是「底」，不是「满屏面板」。 |
| 高饱和面积 | 0.058 / 中位 0.025 | 少数 teaser（HD21/HD22/T02）更高。 |
| Colorfulness | 38.6 / 中位 33.8 | 生成图 43.9 / 43.4。 |
| 白色面积 | 0.536 / 中位 0.584 | 原图留白更多。 |

## 3. 三组重点对照

### 3.1 `paper_diffupac` vs P01

| 维度 | P01 原图 | paper_diffupac 生成图 |
| --- | --- | --- |
| 版式 | 3 列不等宽（约 17% / 48% / 35%）一条主线；列间虚线竖分隔；顶部 3 条浅蓝标题条（深色字）。 | 2 行 6 区（上 3 面板 + 下 3 面板）；5 粉彩面板 + 1 白卡；6 条渐变标题条（含 `#fbbf24` S=0.86）；16 张白卡；0 条跨面板箭头。 |
| 内容 | 左列 pcap 文件堆 + 包头部小表 + 真实 hex `5056C05A…`；中间巨大浅蓝 BERT 框（token 椭圆、Token/Position/Segment embedding 行、隐状态、两个黄色头）；右列纵向点序列链 `z_0 → z_{t-1} → z_t → z_T` + 前向/反向箭头 + Gaussian Noise 图例。 | ① pcap 预处理（network 插图 + session 卡 + `5056/C05A` token）；② BERT 预训练（embedding 行 + slab + brain 插图 + MUM/SSP 卡）；③ 扩散微调（token 芯片 + 热图）；④ 噪声热图；⑤ Model Dictionary（mutable/immutable 卡）；⑥ Evasion Rate 柱状图。token 部分用 `n1..n4 / m1..m4`。 |
| 配色 | 白底 + 浅蓝 BERT 框 + 黄色头 + 绿/红/蓝点；1 个色系；无阴影/渐变。 | 5 个粉彩面板（蓝/绿/琥珀/琥珀/粉）+ 4 色系 + 渐变标题条 + 软阴影；粉彩 0.321、彩色饱和度 0.418。 |
| 质感 | 平涂 + 细线 + 手绘 pcap 堆 + 点阵；无阴影。 | 扁平矢量 + 圆角卡片 + 软阴影 + duotone 图标；无照片/手绘场景。 |
| 结论 | 「一篇论文一张图」：BERT 大框 + 点序列是 DiffuPac 独有视觉语言。 | 「方法总览 + 证据」：覆盖贡献点更广，但 6 区网格更仪表盘；报告自述「记忆点不如原图的 BERT 大框集中」。 |

### 3.2 `paper_wkm` vs F01

| 维度 | F01 原图 | paper_wkm 生成图 |
| --- | --- | --- |
| 版式 | 2 个粉彩面板（黄/蓝），无标题条；顶部机器人跨面板；两棵大搜索树占满面板；无白卡。 | 2 个粉彩面板 + 2 条高饱和标题条（`#b45309` 0.95、`#1d4ed8` 0.87，白字）；14 张白卡；0 条跨面板箭头（2 条箭头只是图例）。 |
| 内容 | 机器人 + 两棵搜索树（红/绿路径）+ 世界知识模型插图（书本/网络）+ 轨迹图标 + 柱状图 + 图例。 | 机器人 + 搜索树 + 柱状图 + Task/Trajectory/Action probs/Task knowledge/State knowledge 白卡；缺世界知识模型插图、轨迹图标、书本/网络。 |
| 配色 | 黄/蓝 2 个粉彩色 + 红/绿路径；1 个色系；无标题条。 | 3 个色系 + 2 条高饱和标题条；彩色饱和度 0.598（11 张最高）、高饱和 0.101（最高）。 |
| 质感 | 手绘卡通机器人 + 手绘搜索树 + 书本/网络插图；无阴影。 | 扁平矢量 + 圆角白卡 + 软阴影 + duotone 图标。 |
| 结论 | teaser 的冲击力来自「大插图 + 大搜索树 + 红绿对比」。 | 被标题条 + 白卡切成「两张仪表盘」；报告自述「未按 F01 重排构图」。 |

### 3.3 `radial_taxonomy` vs T02

| 维度 | T02 原图 | radial_taxonomy 生成图 |
| --- | --- | --- |
| 版式 | 单幅径向时间线：蓝色渐变同心环 + 约 100 个带标签节点 + 年份刻度 + 类别弧 + 图例；无卡片。 | 4 个卡片（Taxonomy 大卡 + Survey at a glance + Positioning map + Papers per family）；3 条高饱和标题条（`#6d28d9` 0.82、`#0f766e` 0.87、`#b45309` 0.95）；21 张白卡；0 条跨卡片箭头。 |
| 内容 | 约 100 个节点、年份刻度、类别弧、图例；信息密度极高。 | 6 家族 14 叶子；信息密度约为 T02 的 1/5–1/7。 |
| 配色 | 蓝色渐变环 + 多色节点；4 个色相家族但集中在径向图内。 | 3 个色系 + 3 条高饱和标题条；彩色饱和度 0.565。 |
| 质感 | 径向渐变 + 节点圆点 + 细线；无卡片/阴影。 | 扁平卡片 + 软阴影 + duotone 图标。 |
| 结论 | 径向图本身就是锚点。 | 径向图被装进卡片，标题条抢走焦点。 |

## 4. 审计结果（11 张生成图）

| 图 | detail-audit | style-audit | 目检是否仪表盘味 |
| --- | --- | --- | --- |
| ablation_bars | PASS micro=15 types=7 ratio=1.00 | 0 告警 | 是 |
| agent_loop | PASS micro=16 types=7 ratio=1.00 | 0 告警 | 是 |
| architecture_transformer | PASS micro=22 types=9 ratio=1.00 | 0 告警 | 是 |
| conceptual_compare | PASS micro=21 types=7 ratio=1.00 | 0 告警 | 是 |
| paper_diffupac | PASS micro=36 types=10 ratio=0.77 | 0 告警 | 是（6 区网格） |
| paper_wkm | PASS micro=16 types=4 ratio=0.94 | 0 告警 | 是（标题条 + 白卡） |
| pipeline_rag | PASS micro=23 types=9 ratio=1.00 | 0 告警 | 部分（4 等宽面板，但有 3 条跨面板箭头） |
| polish_generated | PASS micro=9 types=6 ratio=1.00 | 0 告警 | 是（19 白卡） |
| radial_taxonomy | PASS micro=17 types=5 ratio=1.00 | 0 告警 | 是（4 卡 + 标题条） |
| taxonomy_tree | PASS micro=13 types=6 ratio=1.00 | 0 告警 | 是（2 卡） |
| training_pipeline_3d | PASS micro=35 types=10 ratio=1.00 | 0 告警 | 部分（4 卡，但 3D 块最多） |

结论：现有 `detail-audit` 与 `style-audit` 无法区分「顶会论文图」与「SaaS 仪表盘」；需要新增 `dashboard-audit` 检查（见 `docs/GENERATION_GAP_ANALYSIS.md` §4）。

## 5. 复现方式

```bash
# 渲染 11 张生成图
for f in docs/validation/generation/*.sema; do
  n=$(basename "$f" .sema)
  node skills/semagram-figure/scripts/compile.mjs "$f" -o ".tmp/gap12/$n.svg" --png ".tmp/gap12/$n.png"
done
# 审计
for f in docs/validation/generation/*.sema; do
  node skills/semagram-figure/scripts/figure-audit.mjs "$f"
  node skills/semagram-figure/scripts/style-audit.mjs "$f"
done
```

像素统计口径：640px 归一化；HSV 阈值：彩色 `S>0.15,V>0.2`，粉彩 `0.08<S≤0.45,V>0.72`，高饱和 `S>0.55,V>0.35`，白 `S<0.06,V>0.92`；色相家族按 36 个 10° bin、>0.4% 占比、间隔 >20° 合并。
