<div align="center">

<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/semagram_logo_dark.svg" />
    <img src="docs/assets/semagram_logo.svg" alt="Semagram · 语义成图，落笔为码" width="520" />
  </picture>
</h1>

### 图，是可以写出来的——**本地可编辑**的通用矢量绘图引擎

> *Semagram* = *sêma*（希腊语：意义、符号）+ *-gram*（图绘、书写）——**语义成图，落笔为码**。

[![Version](https://img.shields.io/badge/version-0.0.1-18181b?style=flat-square)](https://github.com/Alleyf/semagram)
[![License](https://img.shields.io/badge/license-MIT-16a34a?style=flat-square)](LICENSE)
[![Dependencies](https://img.shields.io/badge/npm_dependencies-zero-0284c7?style=flat-square)](package.json)
[![Node](https://img.shields.io/badge/node-%E2%89%A518-339933?style=flat-square)](package.json)
[![PPTX](https://img.shields.io/badge/PPTX-native_OOXML_vector-7c3aed?style=flat-square)](docs/DSL_SPEC.md)
[![Local](https://img.shields.io/badge/100%25_local-first-0f766e?style=flat-square)](docs/PRODUCTION_READINESS.md)
[![Gate](https://img.shields.io/badge/release_gate-fail--closed-d97706?style=flat-square)](docs/validation/release/report.json)

**简体中文** · [DSL 规范](docs/DSL_SPEC.md) · [Scene 规范](docs/SCENE_SPEC.md) · [设计准则](docs/DESIGN_THEORY.md) · [发布门禁](docs/PRODUCTION_READINESS.md)

</div>

---

## 📖 这是什么

**一张图不该从拖拽开始，也不该以一张改不动的位图结束。**

Semagram 把图当作可执行的语义：用 `.sema`（声明式 DSL）或 `.scene.json`（Scene JSON v1）写下对象、关系、约束与数据，引擎把它编译成同一份确定性 IR，再同源渲染为**原生可编辑**的 PPTX、SVG、PDF 与 PNG。改一行，重排一次；产物可 diff、可 review、可进版本库、可随时再生。

它不挑题材——论文主图、系统架构、流程与状态机、知识图谱、实验统计、界面原型、教学示意，凡是能想清楚的图，都应该是画得出来、也改得动的图。随包 45 张顶会主图（NeurIPS / ICML / ICLR / ACL / AAAI / CVPR）是版式参考的起点，不是边界。

- **语义层** —— `.sema` 的声明式排版（`row` / `col` / `grid` / `stack` / `dag` 容器、相对锚点、`def` / `use` 宏、34 种正交图元、原生公式）与 `.scene.json` 的类型化场景图，两条路径共用同一种确定性中间表示；`bin/mechanism.mjs` 还能把 mechanism spec 直接编译为机制微图（tokens / tensor / heatmap / bars / curve / graph / chain / merge / layers / vec / db / formula）。
- **渲染层** —— 单一矢量引擎同源导出：原生 OOXML 可编辑 PPTX（零位图降级、公式为原生 OMML 方程、位图为独立 `ppt/media` 物件）、SVG、PDF、PNG；内置六套出版主题（original / neurips / cvpr / nature / science / dark）与 Arial / Times / 宋体字体规范。
- **校验层** —— Lint、PPTX 包结构审计与像素 diff 三重证据，`detail-audit` 硬门禁拒绝文本框堆砌；`refpick.mjs` 按 brief 选同领域参考图，`ref_guide.mjs` 把参考图量成结构化设计指南（列数 / 面板框 / 色板 tone / 字号 / `specHints` / `borrow` / `avoid`）。

画布拖拽工具的问题在于**资产不可复现**；代码绘图脚本的问题在于**布局靠手算**；多 Agent 生图的问题在于**输出不可编辑**。Semagram 的答案是**确定性中间表示 + 单一矢量引擎**：源码可 diff、可 review、可进 Git，验收靠可复现的证据而非目测。

> **当前状态：工程预览版（engineering preview），尚未达到正式发布条件。** 门禁为 fail-closed，详见[质量门禁与实测数据](#-质量门禁与实测数据)。本文所有数字均取自仓库内 `docs/validation/**/report.json`，不含估算值。

---

## 🎨 自绘示例：统一按图型归类

以下全部由 Semagram 引擎自绘（源码在 `examples/`，产物在 `docs/assets/`）。这里只保留一条分类轴——**图型**（`architecture` / `framework` / `pipeline` / `conceptual` / `taxonomy` / `teaser`，外加引擎自有的 `stat` 统计图与 `mechanism` 机制微图）：标签描述图的**视觉功能**，不是论文的研究领域，定义与配色经验见[六种图型语法](#-六种图型语法)。页首标识同样自绘：一条带语义标记与控制柄的贝塞尔 `S`，源码 `examples/semagram_logo.sema`，`python scripts/gen_logo.py` 可再生浅色 / 深色两套矢量锁版。

### 引擎架构原理图

从 `.sema` / `.scene.json` 源码到可编辑 PPTX 的四层编译流水线——输入语义层、语义编码层、几何求解层、同源导出层，外加底部验证闭环带；细粒度到 token 向量、约束依赖图、Scene IR 张量与像素 diff 热力场。

<p align="center">
  <img src="docs/assets/semagram_architecture.svg" alt="Semagram 语义编译引擎架构原理图：四层编译流水线与验证闭环（由 Semagram 引擎自绘）" width="100%" />
</p>

### benchmark 复刻（按图型）

<!-- bench-gallery:start -->
本页 **45 例**（`architecture` 7 · `framework` 7 · `pipeline` 8 · `conceptual` 7 · `taxonomy` 8 · `teaser` 8），全部由 `.scene.json` 源码编译、按原图尺寸出图；其中 **34 例**通过像素门禁。左为画廊参考缩略，右为 Semagram 复刻。指标 SSIM / 前景 IoU / 归一化 MAE 与门禁结论逐项读自 [`docs/validation/originals/report.json`](docs/validation/originals/report.json)，机器可读清单见 [`docs/assets/benchmark/index.json`](docs/assets/benchmark/index.json)，图型定义与配色经验见[六种图型语法](#-六种图型语法)。
>
> **像素门禁通过不等于科学语义正确**：thresholds 仍是工程阈值，独立人工复核 0 例通过。结构门禁未过的案例（可编辑文本 / 图元数量不足，例如把整张位图当成画布）即使像素接近满分也判失败，卡片里单独标出。参考图版权归原作者与会议所有，此处仅作版式对照，不嵌入任何交付物。
>
> 本页只用 `report.json` 的 SSIM / 前景 IoU / 归一化 MAE 一套口径，重建命令 `npm run gallery:benchmark`。仓库另有 `meanAbs` 口径的 A/B 记录（`docs/validation/benchmark_ab/`），两套指标不可混读、不可相加。

#### architecture · 模型结构（7 例 · 门禁 7/7）

编码器-解码器、模块堆叠、张量形状与数据流；强调模块内部结构。

<table width="100%">
<tr>
<td width="30%" align="center" valign="middle"><a href="docs/gallery/HD05.webp"><img src="docs/gallery/HD05.webp" width="100%" alt="HD05 参考图：NaturalSpeech 3: Zero-Shot Speech Synthesis with Factorized Codec and Diffusion Models"></a><br><sub>参考 · ICML 2024 · Fig. 1</sub></td>
<td width="70%" align="center" valign="middle"><a href="docs/assets/benchmark/HD05.svg"><img src="docs/assets/benchmark/HD05.webp" width="100%" alt="HD05 复刻：NaturalSpeech 3: Zero-Shot Speech Synthesis with Factorized Codec and Diffusion Models"></a><br><sub>复刻 · ✅ 像素门禁通过 · 人工复核待定</sub></td>
</tr>
<tr><td colspan="2"><sub><b>HD05</b> NaturalSpeech 3: Zero-Shot Speech Synthesis with Factorized Codec and Diffusion Models · 纯矢量 · SSIM 0.945 / IoU 0.975 / MAE 0.019 · 168 节点 · <a href="benchmark/candidates/HD05.scene.json">源码</a> · <a href="https://proceedings.mlr.press/v235/ju24b.html">论文</a></sub></td></tr>
</table>

<table width="100%">
<tr>
<td width="25%" align="center" valign="middle"><a href="docs/gallery/HD02.webp"><img src="docs/gallery/HD02.webp" width="100%" alt="HD02 参考图：Scene-Adaptive VLA: Efficient Autonomous Driving via Dynamic Layer Routing"></a><br><sub>参考 · NeurIPS 2026 · Fig. 2</sub></td>
<td width="75%" align="center" valign="middle"><a href="docs/assets/benchmark/HD02.svg"><img src="docs/assets/benchmark/HD02.webp" width="100%" alt="HD02 复刻：Scene-Adaptive VLA: Efficient Autonomous Driving via Dynamic Layer Routing"></a><br><sub>复刻 · ✅ 像素门禁通过 · 人工复核待定</sub></td>
</tr>
<tr><td colspan="2"><sub><b>HD02</b> Scene-Adaptive VLA: Efficient Autonomous Driving via Dynamic Layer Routing · 混合（83 张位图） · SSIM 0.929 / IoU 0.819 / MAE 0.031 · 1246 节点 · <a href="benchmark/candidates/HD02.scene.json">源码</a> · <a href="https://neurips.cc/virtual/2026/poster/152870">论文</a></sub></td></tr>
</table>

<table width="100%">
<tr>
<td width="30%" align="center" valign="middle"><a href="docs/gallery/HD01.webp"><img src="docs/gallery/HD01.webp" width="100%" alt="HD01 参考图：CanViT: Toward Active-Vision Foundation Models"></a><br><sub>参考 · NeurIPS 2026 · Fig. 2</sub></td>
<td width="70%" align="center" valign="middle"><a href="docs/assets/benchmark/HD01.svg"><img src="docs/assets/benchmark/HD01.webp" width="100%" alt="HD01 复刻：CanViT: Toward Active-Vision Foundation Models"></a><br><sub>复刻 · ✅ 像素门禁通过 · 人工复核待定</sub></td>
</tr>
<tr><td colspan="2"><sub><b>HD01</b> CanViT: Toward Active-Vision Foundation Models · 混合（11 张位图） · SSIM 0.922 / IoU 0.892 / MAE 0.015 · 1384 节点 · <a href="benchmark/candidates/HD01.scene.json">源码</a> · <a href="https://neurips.cc/virtual/2026/poster/151128">论文</a></sub></td></tr>
</table>

<table width="100%">
<tr>
<td width="25%" align="center" valign="middle"><a href="docs/gallery/A03.webp"><img src="docs/gallery/A03.webp" width="100%" alt="A03 参考图：Prosody-TTS: Improving Prosody with Masked Autoencoder and Conditional Diffusion Models"></a><br><sub>参考 · ACL 2023 · Fig. 1</sub></td>
<td width="75%" align="center" valign="middle"><a href="docs/assets/benchmark/A03.svg"><img src="docs/assets/benchmark/A03.webp" width="100%" alt="A03 复刻：Prosody-TTS: Improving Prosody with Masked Autoencoder and Conditional Diffusion Models"></a><br><sub>复刻 · ✅ 像素门禁通过 · 人工复核待定</sub></td>
</tr>
<tr><td colspan="2"><sub><b>A03</b> Prosody-TTS: Improving Prosody with Masked Autoencoder and Conditional Diffusion Models · 混合（19 张位图） · SSIM 0.913 / IoU 0.974 / MAE 0.025 · 596 节点 · <a href="benchmark/candidates/A03.scene.json">源码</a> · <a href="https://aclanthology.org/2023.findings-acl.508/">论文</a></sub></td></tr>
</table>

<table width="100%">
<tr>
<td width="30%" align="center" valign="middle"><a href="docs/gallery/HD04.webp"><img src="docs/gallery/HD04.webp" width="100%" alt="HD04 参考图：FedVLMBench: Benchmarking Federated Fine-Tuning of Vision-Language Models"></a><br><sub>参考 · AAAI 2027 · Fig. 1</sub></td>
<td width="70%" align="center" valign="middle"><a href="docs/assets/benchmark/HD04.svg"><img src="docs/assets/benchmark/HD04.webp" width="100%" alt="HD04 复刻：FedVLMBench: Benchmarking Federated Fine-Tuning of Vision-Language Models"></a><br><sub>复刻 · ✅ 像素门禁通过 · 人工复核待定</sub></td>
</tr>
<tr><td colspan="2"><sub><b>HD04</b> FedVLMBench: Benchmarking Federated Fine-Tuning of Vision-Language Models · 混合（29 张位图） · SSIM 0.905 / IoU 0.969 / MAE 0.025 · 558 节点 · <a href="benchmark/candidates/HD04.scene.json">源码</a> · <a href="https://arxiv.org/abs/2506.09638">论文</a></sub></td></tr>
</table>

<table width="100%">
<tr>
<td width="30%" align="center" valign="middle"><a href="docs/gallery/HD03.webp"><img src="docs/gallery/HD03.webp" width="100%" alt="HD03 参考图：Squeezing Capacity from Multimodal Large Language Models for Subject-driven Generation"></a><br><sub>参考 · NeurIPS 2026 · Fig. 2</sub></td>
<td width="70%" align="center" valign="middle"><a href="docs/assets/benchmark/HD03.svg"><img src="docs/assets/benchmark/HD03.webp" width="100%" alt="HD03 复刻：Squeezing Capacity from Multimodal Large Language Models for Subject-driven Generation"></a><br><sub>复刻 · ✅ 像素门禁通过 · 人工复核待定</sub></td>
</tr>
<tr><td colspan="2"><sub><b>HD03</b> Squeezing Capacity from Multimodal Large Language Models for Subject-driven Generation · 混合（18 张位图） · SSIM 0.899 / IoU 0.959 / MAE 0.026 · 636 节点 · <a href="benchmark/candidates/HD03.scene.json">源码</a> · <a href="https://neurips.cc/virtual/2026/poster/155906">论文</a></sub></td></tr>
</table>

<table width="100%">
<tr>
<td width="25%" align="center" valign="middle"><a href="docs/gallery/A01.webp"><img src="docs/gallery/A01.webp" width="100%" alt="A01 参考图：ConFEDE: Contrastive Feature Decomposition for Multimodal Sentiment Analysis"></a><br><sub>参考 · ACL 2023 · Fig. 1</sub></td>
<td width="75%" align="center" valign="middle"><a href="docs/assets/benchmark/A01.svg"><img src="docs/assets/benchmark/A01.webp" width="100%" alt="A01 复刻：ConFEDE: Contrastive Feature Decomposition for Multimodal Sentiment Analysis"></a><br><sub>复刻 · ✅ 像素门禁通过 · 人工复核待定</sub></td>
</tr>
<tr><td colspan="2"><sub><b>A01</b> ConFEDE: Contrastive Feature Decomposition for Multimodal Sentiment Analysis · 混合（15 张位图） · SSIM 0.899 / IoU 0.961 / MAE 0.027 · 544 节点 · <a href="benchmark/candidates/A01.scene.json">源码</a> · <a href="https://aclanthology.org/2023.acl-long.421/">论文</a></sub></td></tr>
</table>

#### framework · 方法框架（7 例 · 门禁 2/7）

输入 → 核心方法 → 输出 的分区卡片，配图例、训练 / 推理分支与颜色编码。

<table width="100%">
<tr>
<td width="30%" align="center" valign="middle"><a href="docs/gallery/HD07.webp"><img src="docs/gallery/HD07.webp" width="100%" alt="HD07 参考图：Depth-to-RGB: Repurposing a Frozen Depth Estimator for Geometry-Guided Compositing"></a><br><sub>参考 · ICLR 2027 · Fig. 2</sub></td>
<td width="70%" align="center" valign="middle"><a href="docs/assets/benchmark/HD07.svg"><img src="docs/assets/benchmark/HD07.webp" width="100%" alt="HD07 复刻：Depth-to-RGB: Repurposing a Frozen Depth Estimator for Geometry-Guided Compositing"></a><br><sub>复刻 · ✅ 像素门禁通过 · 人工复核待定</sub></td>
</tr>
<tr><td colspan="2"><sub><b>HD07</b> Depth-to-RGB: Repurposing a Frozen Depth Estimator for Geometry-Guided Compositing · 混合（24 张位图） · SSIM 0.941 / IoU 0.964 / MAE 0.018 · 530 节点 · <a href="benchmark/candidates/HD07.scene.json">源码</a> · <a href="https://openreview.net/forum?id=C6kMhoBEeW">论文</a></sub></td></tr>
</table>

<table width="100%">
<tr>
<td width="20%" align="center" valign="middle"><a href="docs/gallery/F01.webp"><img src="docs/gallery/F01.webp" width="100%" alt="F01 参考图：Agent Planning with World Knowledge Model"></a><br><sub>参考 · NeurIPS 2024 · Fig. 1</sub></td>
<td width="80%" align="center" valign="middle"><a href="docs/assets/benchmark/F01.svg"><img src="docs/assets/benchmark/F01.webp" width="100%" alt="F01 复刻：Agent Planning with World Knowledge Model"></a><br><sub>复刻 · ✅ 像素门禁通过 · 人工复核待定</sub></td>
</tr>
<tr><td colspan="2"><sub><b>F01</b> Agent Planning with World Knowledge Model · 混合（11 张位图） · SSIM 0.937 / IoU 0.996 / MAE 0.018 · 332 节点 · <a href="benchmark/candidates/F01.scene.json">源码</a> · <a href="https://proceedings.neurips.cc/paper_files/paper/2024/hash/d032263772946dd5026e7f3cd22bce5b-Abstract-Conference.html">论文</a></sub></td></tr>
</table>

<table width="100%">
<tr>
<td width="30%" align="center" valign="middle"><a href="docs/gallery/HD06.webp"><img src="docs/gallery/HD06.webp" width="100%" alt="HD06 参考图：StrataMem: Heterogeneous Memory Abstractions for Efficient Streaming Video Reasoning"></a><br><sub>参考 · AAAI 2027 · Fig. 3</sub></td>
<td width="70%" align="center" valign="middle"><a href="docs/assets/benchmark/HD06.svg"><img src="docs/assets/benchmark/HD06.webp" width="100%" alt="HD06 复刻：StrataMem: Heterogeneous Memory Abstractions for Efficient Streaming Video Reasoning"></a><br><sub>复刻 · ✗ 结构门禁未过：可编辑文本 / 图元数量不足，没有重建出结构</sub></td>
</tr>
<tr><td colspan="2"><sub><b>HD06</b> StrataMem: Heterogeneous Memory Abstractions for Efficient Streaming Video Reasoning · 混合（29 张位图） · SSIM 0.932 / IoU 0.810 / MAE 0.024（结构门禁未过，不视作重建） · 2888 节点 · <a href="benchmark/candidates/HD06.scene.json">源码</a> · <a href="https://arxiv.org/abs/2612.18304">论文</a></sub></td></tr>
</table>

<table width="100%">
<tr>
<td width="30%" align="center" valign="middle"><a href="docs/gallery/HD10.webp"><img src="docs/gallery/HD10.webp" width="100%" alt="HD10 参考图：From Correspondence to Pose: Semantic Canonical Fields for Category-Level Object Pose Estimation"></a><br><sub>参考 · AAAI 2027 · Fig. 2</sub></td>
<td width="70%" align="center" valign="middle"><a href="docs/assets/benchmark/HD10.svg"><img src="docs/assets/benchmark/HD10.webp" width="100%" alt="HD10 复刻：From Correspondence to Pose: Semantic Canonical Fields for Category-Level Object Pose Estimation"></a><br><sub>复刻 · ✗ 结构门禁未过：可编辑文本 / 图元数量不足，没有重建出结构</sub></td>
</tr>
<tr><td colspan="2"><sub><b>HD10</b> From Correspondence to Pose: Semantic Canonical Fields for Category-Level Object Pose Estimation · 混合（13 张位图） · SSIM 0.916 / IoU 0.800 / MAE 0.023（结构门禁未过，不视作重建） · 2072 节点 · <a href="benchmark/candidates/HD10.scene.json">源码</a> · <a href="https://arxiv.org/abs/2612.14750">论文</a></sub></td></tr>
</table>

<table width="100%">
<tr>
<td width="30%" align="center" valign="middle"><a href="docs/gallery/HD08.webp"><img src="docs/gallery/HD08.webp" width="100%" alt="HD08 参考图：ClinTRACE: Benchmarking Clinical Reasoning as Evidence Accumulates"></a><br><sub>参考 · ICLR 2027 · Fig. 1</sub></td>
<td width="70%" align="center" valign="middle"><a href="docs/assets/benchmark/HD08.svg"><img src="docs/assets/benchmark/HD08.webp" width="100%" alt="HD08 复刻：ClinTRACE: Benchmarking Clinical Reasoning as Evidence Accumulates"></a><br><sub>复刻 · △ 未达像素门禁</sub></td>
</tr>
<tr><td colspan="2"><sub><b>HD08</b> ClinTRACE: Benchmarking Clinical Reasoning as Evidence Accumulates · 混合（37 张位图） · SSIM 0.846 / IoU 0.901 / MAE 0.051 · 570 节点 · <a href="benchmark/candidates/HD08.scene.json">源码</a> · <a href="https://arxiv.org/abs/2612.29148">论文</a></sub></td></tr>
</table>

<table width="100%">
<tr>
<td width="25%" align="center" valign="middle"><a href="docs/gallery/F03.webp"><img src="docs/gallery/F03.webp" width="100%" alt="F03 参考图：MMed-RAG: Versatile Multimodal RAG System for Medical Vision Language Models"></a><br><sub>参考 · ICLR 2025 · Fig. 1</sub></td>
<td width="75%" align="center" valign="middle"><a href="docs/assets/benchmark/F03.svg"><img src="docs/assets/benchmark/F03.webp" width="100%" alt="F03 复刻：MMed-RAG: Versatile Multimodal RAG System for Medical Vision Language Models"></a><br><sub>复刻 · △ 未达像素门禁</sub></td>
</tr>
<tr><td colspan="2"><sub><b>F03</b> MMed-RAG: Versatile Multimodal RAG System for Medical Vision Language Models · 混合（66 张位图） · SSIM 0.802 / IoU 0.774 / MAE 0.049 · 518 节点 · <a href="benchmark/candidates/F03.scene.json">源码</a> · <a href="https://openreview.net/forum?id=sSC7ADZhaX">论文</a></sub></td></tr>
</table>

<table width="100%">
<tr>
<td width="30%" align="center" valign="middle"><a href="docs/gallery/HD09.webp"><img src="docs/gallery/HD09.webp" width="100%" alt="HD09 参考图：When Integral Meets Decomposition: A Signal-Level Self-Supervised Feature Decompose Paradigm for Multi-Modal Image Fusion"></a><br><sub>参考 · NeurIPS 2026 · Fig. 2</sub></td>
<td width="70%" align="center" valign="middle"><a href="docs/assets/benchmark/HD09.svg"><img src="docs/assets/benchmark/HD09.webp" width="100%" alt="HD09 复刻：When Integral Meets Decomposition: A Signal-Level Self-Supervised Feature Decompose Paradigm for Multi-Modal Image Fusion"></a><br><sub>复刻 · △ 未达像素门禁</sub></td>
</tr>
<tr><td colspan="2"><sub><b>HD09</b> When Integral Meets Decomposition: A Signal-Level Self-Supervised Feature Decompose Paradigm for Multi-Modal Image Fusion · 混合（53 张位图） · SSIM 0.801 / IoU 0.588 / MAE 0.060 · 3004 节点 · <a href="benchmark/candidates/HD09.scene.json">源码</a> · <a href="https://neurips.cc/virtual/2026/poster/152371">论文</a></sub></td></tr>
</table>

#### pipeline · 多阶段流程（8 例 · 门禁 7/8）

3–5 个编号阶段横排或网格排布，阶段间箭头串联，每阶段含小示意与要点。

<table width="100%">
<tr>
<td width="30%" align="center" valign="middle"><a href="docs/gallery/HD15.webp"><img src="docs/gallery/HD15.webp" width="100%" alt="HD15 参考图：Do LVLM s Understand Charts? Analyzing and Correcting Factual Errors in Chart Captioning"></a><br><sub>参考 · ACL 2024 · Fig. 2</sub></td>
<td width="70%" align="center" valign="middle"><a href="docs/assets/benchmark/HD15.svg"><img src="docs/assets/benchmark/HD15.webp" width="100%" alt="HD15 复刻：Do LVLM s Understand Charts? Analyzing and Correcting Factual Errors in Chart Captioning"></a><br><sub>复刻 · ✅ 像素门禁通过 · 人工复核待定</sub></td>
</tr>
<tr><td colspan="2"><sub><b>HD15</b> Do LVLM s Understand Charts? Analyzing and Correcting Factual Errors in Chart Captioning · 混合（3 张位图） · SSIM 0.967 / IoU 0.807 / MAE 0.012 · 98 节点 · <a href="benchmark/candidates/HD15.scene.json">源码</a> · <a href="https://aclanthology.org/2024.findings-acl.41/">论文</a></sub></td></tr>
</table>

<table width="100%">
<tr>
<td width="30%" align="center" valign="middle"><a href="docs/gallery/HD13.webp"><img src="docs/gallery/HD13.webp" width="100%" alt="HD13 参考图：SkillFM: Generating Skills for LLM Agents via Latent Flow Matching"></a><br><sub>参考 · ICLR 2027 · Fig. 2</sub></td>
<td width="70%" align="center" valign="middle"><a href="docs/assets/benchmark/HD13.svg"><img src="docs/assets/benchmark/HD13.webp" width="100%" alt="HD13 复刻：SkillFM: Generating Skills for LLM Agents via Latent Flow Matching"></a><br><sub>复刻 · ✅ 像素门禁通过 · 人工复核待定</sub></td>
</tr>
<tr><td colspan="2"><sub><b>HD13</b> SkillFM: Generating Skills for LLM Agents via Latent Flow Matching · 混合（2 张位图） · SSIM 0.958 / IoU 0.861 / MAE 0.009 · 22 节点 · <a href="benchmark/candidates/HD13.scene.json">源码</a> · <a href="https://openreview.net/forum?id=spFrOKHwhv">论文</a></sub></td></tr>
</table>

<table width="100%">
<tr>
<td width="25%" align="center" valign="middle"><a href="docs/gallery/HD12.webp"><img src="docs/gallery/HD12.webp" width="100%" alt="HD12 参考图：Which Tokens to Merge? Diffusion Dynamics for Efficient Image Generation"></a><br><sub>参考 · NeurIPS 2026 · Fig. 4</sub></td>
<td width="75%" align="center" valign="middle"><a href="docs/assets/benchmark/HD12.svg"><img src="docs/assets/benchmark/HD12.webp" width="100%" alt="HD12 复刻：Which Tokens to Merge? Diffusion Dynamics for Efficient Image Generation"></a><br><sub>复刻 · ✅ 像素门禁通过 · 人工复核待定</sub></td>
</tr>
<tr><td colspan="2"><sub><b>HD12</b> Which Tokens to Merge? Diffusion Dynamics for Efficient Image Generation · 混合（9 张位图） · SSIM 0.938 / IoU 0.971 / MAE 0.016 · 414 节点 · <a href="benchmark/candidates/HD12.scene.json">源码</a> · <a href="https://neurips.cc/virtual/2026/poster/151199">论文</a></sub></td></tr>
</table>

<table width="100%">
<tr>
<td width="30%" align="center" valign="middle"><a href="docs/gallery/HD11.webp"><img src="docs/gallery/HD11.webp" width="100%" alt="HD11 参考图：OpenSearch-VL: An Open Recipe for Frontier Multimodal Search Agents"></a><br><sub>参考 · NeurIPS 2026 · Fig. 1</sub></td>
<td width="70%" align="center" valign="middle"><a href="docs/assets/benchmark/HD11.svg"><img src="docs/assets/benchmark/HD11.webp" width="100%" alt="HD11 复刻：OpenSearch-VL: An Open Recipe for Frontier Multimodal Search Agents"></a><br><sub>复刻 · ✅ 像素门禁通过 · 人工复核待定</sub></td>
</tr>
<tr><td colspan="2"><sub><b>HD11</b> OpenSearch-VL: An Open Recipe for Frontier Multimodal Search Agents · 混合（50 张位图） · SSIM 0.924 / IoU 0.846 / MAE 0.024 · 432 节点 · <a href="benchmark/candidates/HD11.scene.json">源码</a> · <a href="https://neurips.cc/virtual/2026/poster/152165">论文</a></sub></td></tr>
</table>

<table width="100%">
<tr>
<td width="25%" align="center" valign="middle"><a href="docs/gallery/P01.webp"><img src="docs/gallery/P01.webp" width="100%" alt="P01 参考图：DiffuPac: Contextual Mimicry in Adversarial Packets Generation via Diffusion Model"></a><br><sub>参考 · NeurIPS 2024 · Fig. 1</sub></td>
<td width="75%" align="center" valign="middle"><a href="docs/assets/benchmark/P01.svg"><img src="docs/assets/benchmark/P01.webp" width="100%" alt="P01 复刻：DiffuPac: Contextual Mimicry in Adversarial Packets Generation via Diffusion Model"></a><br><sub>复刻 · ✅ 像素门禁通过 · 人工复核待定</sub></td>
</tr>
<tr><td colspan="2"><sub><b>P01</b> DiffuPac: Contextual Mimicry in Adversarial Packets Generation via Diffusion Model · 混合（8 张位图） · SSIM 0.908 / IoU 0.931 / MAE 0.024 · 1390 节点 · <a href="benchmark/candidates/P01.scene.json">源码</a> · <a href="https://proceedings.neurips.cc/paper_files/paper/2024/hash/f1a92c4df8cd7dc1cab2613fb999d5e7-Abstract-Conference.html">论文</a></sub></td></tr>
</table>

<table width="100%">
<tr>
<td width="30%" align="center" valign="middle"><a href="docs/gallery/HD14.webp"><img src="docs/gallery/HD14.webp" width="100%" alt="HD14 参考图：Register Anything Model for Generalizable and Robust Point Cloud Registration"></a><br><sub>参考 · NeurIPS 2026 · Fig. 2</sub></td>
<td width="70%" align="center" valign="middle"><a href="docs/assets/benchmark/HD14.svg"><img src="docs/assets/benchmark/HD14.webp" width="100%" alt="HD14 复刻：Register Anything Model for Generalizable and Robust Point Cloud Registration"></a><br><sub>复刻 · ✅ 像素门禁通过 · 人工复核待定</sub></td>
</tr>
<tr><td colspan="2"><sub><b>HD14</b> Register Anything Model for Generalizable and Robust Point Cloud Registration · 混合（294 张位图） · SSIM 0.891 / IoU 0.909 / MAE 0.025 · 996 节点 · <a href="benchmark/candidates/HD14.scene.json">源码</a> · <a href="https://neurips.cc/virtual/2026/poster/149369">论文</a></sub></td></tr>
</table>

<table width="100%">
<tr>
<td width="25%" align="center" valign="middle"><a href="docs/gallery/P03.webp"><img src="docs/gallery/P03.webp" width="100%" alt="P03 参考图：Track, Inpaint, Resplat: Subject-driven 3D and 4D Generation with Progressive Texture Infilling"></a><br><sub>参考 · NeurIPS 2025 · Fig. 1</sub></td>
<td width="75%" align="center" valign="middle"><a href="docs/assets/benchmark/P03.svg"><img src="docs/assets/benchmark/P03.webp" width="100%" alt="P03 复刻：Track, Inpaint, Resplat: Subject-driven 3D and 4D Generation with Progressive Texture Infilling"></a><br><sub>复刻 · ✅ 像素门禁通过 · 人工复核待定</sub></td>
</tr>
<tr><td colspan="2"><sub><b>P03</b> Track, Inpaint, Resplat: Subject-driven 3D and 4D Generation with Progressive Texture Infilling · 混合（33 张位图） · SSIM 0.888 / IoU 0.990 / MAE 0.031 · 220 节点 · <a href="benchmark/candidates/P03.scene.json">源码</a> · <a href="https://arxiv.org/abs/2510.23605">论文</a></sub></td></tr>
</table>

<table width="100%">
<tr>
<td width="20%" align="center" valign="middle"><a href="docs/gallery/P02.webp"><img src="docs/gallery/P02.webp" width="100%" alt="P02 参考图：Assessing Y-Axis Influence: Bias in Multimodal Language Models on Chart-to-Table Translation"></a><br><sub>参考 · ACL 2026 · Fig. 1</sub></td>
<td width="80%" align="center" valign="middle"><a href="docs/assets/benchmark/P02.svg"><img src="docs/assets/benchmark/P02.webp" width="100%" alt="P02 复刻：Assessing Y-Axis Influence: Bias in Multimodal Language Models on Chart-to-Table Translation"></a><br><sub>复刻 · ✗ 结构门禁未过：可编辑文本 / 图元数量不足，没有重建出结构</sub></td>
</tr>
<tr><td colspan="2"><sub><b>P02</b> Assessing Y-Axis Influence: Bias in Multimodal Language Models on Chart-to-Table Translation · 混合（2 张位图） · SSIM 0.880 / IoU 0.904 / MAE 0.022（结构门禁未过，不视作重建） · 1648 节点 · <a href="benchmark/candidates/P02.scene.json">源码</a> · <a href="https://aclanthology.org/2026.findings-acl.1765/">论文</a></sub></td></tr>
</table>

#### conceptual · 概念与动机（7 例 · 门禁 6/7）

左右对比（baseline vs ours）或「问题—方法—效果」三段，强调直觉。

<table width="100%">
<tr>
<td width="30%" align="center" valign="middle"><a href="docs/gallery/HD16.webp"><img src="docs/gallery/HD16.webp" width="100%" alt="HD16 参考图：Uncovering the Latent Potential of Deep Intermediate Representations"></a><br><sub>参考 · ICML 2026 · Fig. 1</sub></td>
<td width="70%" align="center" valign="middle"><a href="docs/assets/benchmark/HD16.svg"><img src="docs/assets/benchmark/HD16.webp" width="100%" alt="HD16 复刻：Uncovering the Latent Potential of Deep Intermediate Representations"></a><br><sub>复刻 · ✅ 像素门禁通过 · 人工复核待定</sub></td>
</tr>
<tr><td colspan="2"><sub><b>HD16</b> Uncovering the Latent Potential of Deep Intermediate Representations · 纯矢量 · SSIM 0.982 / IoU 0.980 / MAE 0.005 · 420 节点 · <a href="benchmark/candidates/HD16.scene.json">源码</a> · <a href="https://openreview.net/forum?id=6up1qGJwYZ">论文</a></sub></td></tr>
</table>

<table width="100%">
<tr>
<td width="30%" align="center" valign="middle"><a href="docs/gallery/HD20.webp"><img src="docs/gallery/HD20.webp" width="100%" alt="HD20 参考图：Act First, Reason Later: Accelerating On-Policy Distillation for Multi-Turn Agents via Reference-Conditioned Inverse Dynamics"></a><br><sub>参考 · ICLR 2027 · Fig. 2</sub></td>
<td width="70%" align="center" valign="middle"><a href="docs/assets/benchmark/HD20.svg"><img src="docs/assets/benchmark/HD20.webp" width="100%" alt="HD20 复刻：Act First, Reason Later: Accelerating On-Policy Distillation for Multi-Turn Agents via Reference-Conditioned Inverse Dynamics"></a><br><sub>复刻 · ✅ 像素门禁通过 · 人工复核待定</sub></td>
</tr>
<tr><td colspan="2"><sub><b>HD20</b> Act First, Reason Later: Accelerating On-Policy Distillation for Multi-Turn Agents via Reference-Conditioned Inverse Dynamics · 混合（25 张位图） · SSIM 0.943 / IoU 0.922 / MAE 0.017 · 584 节点 · <a href="benchmark/candidates/HD20.scene.json">源码</a> · <a href="https://openreview.net/forum?id=LxJOQDuVgh">论文</a></sub></td></tr>
</table>

<table width="100%">
<tr>
<td width="20%" align="center" valign="middle"><a href="docs/gallery/C02.webp"><img src="docs/gallery/C02.webp" width="100%" alt="C02 参考图：DiffAug: Enhance Unsupervised Contrastive Learning with Domain-Knowledge-Free Diffusion-based Data Augmentation"></a><br><sub>参考 · ICML 2024 · Fig. 1</sub></td>
<td width="80%" align="center" valign="middle"><a href="docs/assets/benchmark/C02.svg"><img src="docs/assets/benchmark/C02.webp" width="100%" alt="C02 复刻：DiffAug: Enhance Unsupervised Contrastive Learning with Domain-Knowledge-Free Diffusion-based Data Augmentation"></a><br><sub>复刻 · ✅ 像素门禁通过 · 人工复核待定</sub></td>
</tr>
<tr><td colspan="2"><sub><b>C02</b> DiffAug: Enhance Unsupervised Contrastive Learning with Domain-Knowledge-Free Diffusion-based Data Augmentation · 混合（18 张位图） · SSIM 0.932 / IoU 0.930 / MAE 0.023 · 948 节点 · <a href="benchmark/candidates/C02.scene.json">源码</a> · <a href="https://proceedings.mlr.press/v235/zang24a.html">论文</a></sub></td></tr>
</table>

<table width="100%">
<tr>
<td width="30%" align="center" valign="middle"><a href="docs/gallery/HD17.webp"><img src="docs/gallery/HD17.webp" width="100%" alt="HD17 参考图：DuplexOmni: Real-Time Listening, Seeing, Thinking, and Speaking for Full-Duplex Interaction"></a><br><sub>参考 · ICLR 2027 · Fig. 2</sub></td>
<td width="70%" align="center" valign="middle"><a href="docs/assets/benchmark/HD17.svg"><img src="docs/assets/benchmark/HD17.webp" width="100%" alt="HD17 复刻：DuplexOmni: Real-Time Listening, Seeing, Thinking, and Speaking for Full-Duplex Interaction"></a><br><sub>复刻 · ✅ 像素门禁通过 · 人工复核待定</sub></td>
</tr>
<tr><td colspan="2"><sub><b>HD17</b> DuplexOmni: Real-Time Listening, Seeing, Thinking, and Speaking for Full-Duplex Interaction · 混合（8 张位图） · SSIM 0.886 / IoU 0.860 / MAE 0.032 · 646 节点 · <a href="benchmark/candidates/HD17.scene.json">源码</a> · <a href="https://openreview.net/forum?id=Y50NtC74B8">论文</a></sub></td></tr>
</table>

<table width="100%">
<tr>
<td width="30%" align="center" valign="middle"><a href="docs/gallery/HD19.webp"><img src="docs/gallery/HD19.webp" width="100%" alt="HD19 参考图：VLA-REPLICA: A Low-Cost, Reproducible Benchmark for Real-World Evaluation of Vision-Language-Action Models"></a><br><sub>参考 · NeurIPS 2026 · Fig. 1</sub></td>
<td width="70%" align="center" valign="middle"><a href="docs/assets/benchmark/HD19.svg"><img src="docs/assets/benchmark/HD19.webp" width="100%" alt="HD19 复刻：VLA-REPLICA: A Low-Cost, Reproducible Benchmark for Real-World Evaluation of Vision-Language-Action Models"></a><br><sub>复刻 · ✅ 像素门禁通过 · 人工复核待定</sub></td>
</tr>
<tr><td colspan="2"><sub><b>HD19</b> VLA-REPLICA: A Low-Cost, Reproducible Benchmark for Real-World Evaluation of Vision-Language-Action Models · 混合（17 张位图） · SSIM 0.874 / IoU 0.975 / MAE 0.026 · 218 节点 · <a href="benchmark/candidates/HD19.scene.json">源码</a> · <a href="https://neurips.cc/virtual/2026/poster/139765">论文</a></sub></td></tr>
</table>

<table width="100%">
<tr>
<td width="30%" align="center" valign="middle"><a href="docs/gallery/HD18.webp"><img src="docs/gallery/HD18.webp" width="100%" alt="HD18 参考图：Thinking in Pictures: A Systematic Benchmark for Reasoning-driven Image Generation"></a><br><sub>参考 · NeurIPS 2026 · Fig. 1</sub></td>
<td width="70%" align="center" valign="middle"><a href="docs/assets/benchmark/HD18.svg"><img src="docs/assets/benchmark/HD18.webp" width="100%" alt="HD18 复刻：Thinking in Pictures: A Systematic Benchmark for Reasoning-driven Image Generation"></a><br><sub>复刻 · ✅ 像素门禁通过 · 人工复核待定</sub></td>
</tr>
<tr><td colspan="2"><sub><b>HD18</b> Thinking in Pictures: A Systematic Benchmark for Reasoning-driven Image Generation · 混合（52 张位图） · SSIM 0.872 / IoU 0.916 / MAE 0.032 · 676 节点 · <a href="benchmark/candidates/HD18.scene.json">源码</a> · <a href="https://neurips.cc/virtual/2026/poster/139488">论文</a></sub></td></tr>
</table>

<table width="100%">
<tr>
<td width="20%" align="center" valign="middle"><a href="docs/gallery/C01.webp"><img src="docs/gallery/C01.webp" width="100%" alt="C01 参考图：ARM2: Adaptive Reasoning Model with Vision Understanding and Executable Code"></a><br><sub>参考 · ACL 2026 · Fig. 1</sub></td>
<td width="80%" align="center" valign="middle"><a href="docs/assets/benchmark/C01.svg"><img src="docs/assets/benchmark/C01.webp" width="100%" alt="C01 复刻：ARM2: Adaptive Reasoning Model with Vision Understanding and Executable Code"></a><br><sub>复刻 · ✗ 结构门禁未过：可编辑文本 / 图元数量不足，没有重建出结构</sub></td>
</tr>
<tr><td colspan="2"><sub><b>C01</b> ARM2: Adaptive Reasoning Model with Vision Understanding and Executable Code · 混合（1 张位图） · SSIM 1.000 / IoU 1.000 / MAE 0.000（结构门禁未过，不视作重建） · 4 节点 · <a href="benchmark/candidates/C01.scene.json">源码</a> · <a href="https://aclanthology.org/2026.findings-acl.1365/">论文</a></sub></td></tr>
</table>

#### taxonomy · 综述与分类（8 例 · 门禁 5/8）

树状或矩阵分组，节点等宽、连接线规整，层级清晰。

<table width="100%">
<tr>
<td width="30%" align="center" valign="middle"><a href="docs/gallery/HD28.webp"><img src="docs/gallery/HD28.webp" width="100%" alt="HD28 参考图：Tree-Constrained Adaptive Coverage Search for Knowledge Extraction Attacks against Retrieval-Augmented Generation"></a><br><sub>参考 · AAAI 2027 · Fig. 2</sub></td>
<td width="70%" align="center" valign="middle"><a href="docs/assets/benchmark/HD28.svg"><img src="docs/assets/benchmark/HD28.webp" width="100%" alt="HD28 复刻：Tree-Constrained Adaptive Coverage Search for Knowledge Extraction Attacks against Retrieval-Augmented Generation"></a><br><sub>复刻 · ✅ 像素门禁通过 · 人工复核待定</sub></td>
</tr>
<tr><td colspan="2"><sub><b>HD28</b> Tree-Constrained Adaptive Coverage Search for Knowledge Extraction Attacks against Retrieval-Augmented Generation · 混合（19 张位图） · SSIM 0.935 / IoU 0.805 / MAE 0.021 · 434 节点 · <a href="benchmark/candidates/HD28.scene.json">源码</a> · <a href="https://arxiv.org/abs/2612.00801">论文</a></sub></td></tr>
</table>

<table width="100%">
<tr>
<td width="30%" align="center" valign="middle"><a href="docs/gallery/T02.webp"><img src="docs/gallery/T02.webp" width="100%" alt="T02 参考图：A survey and benchmark of high-dimensional Bayesian optimization of discrete sequences"></a><br><sub>参考 · NeurIPS 2024 · Fig. 1</sub></td>
<td width="70%" align="center" valign="middle"><a href="docs/assets/benchmark/T02.svg"><img src="docs/assets/benchmark/T02.webp" width="100%" alt="T02 复刻：A survey and benchmark of high-dimensional Bayesian optimization of discrete sequences"></a><br><sub>复刻 · ✅ 像素门禁通过 · 人工复核待定</sub></td>
</tr>
<tr><td colspan="2"><sub><b>T02</b> A survey and benchmark of high-dimensional Bayesian optimization of discrete sequences · 混合（112 张位图） · SSIM 0.916 / IoU 0.986 / MAE 0.024 · 1890 节点 · <a href="benchmark/candidates/T02.scene.json">源码</a> · <a href="https://proceedings.neurips.cc/paper_files/paper/2024/hash/fe0007fcfd707673660ec0f9014bc48e-Abstract-Datasets_and_Benchmarks_Track.html">论文</a></sub></td></tr>
</table>

<table width="100%">
<tr>
<td width="30%" align="center" valign="middle"><a href="docs/gallery/HD26.webp"><img src="docs/gallery/HD26.webp" width="100%" alt="HD26 参考图：PolyMath: Evaluating Mathematical Reasoning in Multilingual Contexts"></a><br><sub>参考 · NeurIPS 2025 · Fig. 2</sub></td>
<td width="70%" align="center" valign="middle"><a href="docs/assets/benchmark/HD26.svg"><img src="docs/assets/benchmark/HD26.webp" width="100%" alt="HD26 复刻：PolyMath: Evaluating Mathematical Reasoning in Multilingual Contexts"></a><br><sub>复刻 · ✅ 像素门禁通过 · 人工复核待定</sub></td>
</tr>
<tr><td colspan="2"><sub><b>HD26</b> PolyMath: Evaluating Mathematical Reasoning in Multilingual Contexts · 混合（16 张位图） · SSIM 0.895 / IoU 0.997 / MAE 0.027 · 176 节点 · <a href="benchmark/candidates/HD26.scene.json">源码</a> · <a href="https://arxiv.org/abs/2504.18428">论文</a></sub></td></tr>
</table>

<table width="100%">
<tr>
<td width="25%" align="center" valign="middle"><a href="docs/gallery/HD29.webp"><img src="docs/gallery/HD29.webp" width="100%" alt="HD29 参考图：UniG2U-Bench: Do Unified Models Advance Multimodal Understanding?"></a><br><sub>参考 · ICLR 2027 · Fig. 3</sub></td>
<td width="75%" align="center" valign="middle"><a href="docs/assets/benchmark/HD29.svg"><img src="docs/assets/benchmark/HD29.webp" width="100%" alt="HD29 复刻：UniG2U-Bench: Do Unified Models Advance Multimodal Understanding?"></a><br><sub>复刻 · ✅ 像素门禁通过 · 人工复核待定</sub></td>
</tr>
<tr><td colspan="2"><sub><b>HD29</b> UniG2U-Bench: Do Unified Models Advance Multimodal Understanding? · 混合（16 张位图） · SSIM 0.893 / IoU 0.938 / MAE 0.032 · 430 节点 · <a href="benchmark/candidates/HD29.scene.json">源码</a> · <a href="https://openreview.net/forum?id=JtHSh9TrHJ">论文</a></sub></td></tr>
</table>

<table width="100%">
<tr>
<td width="25%" align="center" valign="middle"><a href="docs/gallery/HD30.webp"><img src="docs/gallery/HD30.webp" width="100%" alt="HD30 参考图：RobotEQ-Video: A Video-Centric Benchmark for Social Proactive Intelligence with World-State Taxonomy"></a><br><sub>参考 · ICLR 2027 · Fig. 1</sub></td>
<td width="75%" align="center" valign="middle"><a href="docs/assets/benchmark/HD30.svg"><img src="docs/assets/benchmark/HD30.webp" width="100%" alt="HD30 复刻：RobotEQ-Video: A Video-Centric Benchmark for Social Proactive Intelligence with World-State Taxonomy"></a><br><sub>复刻 · ✅ 像素门禁通过 · 人工复核待定</sub></td>
</tr>
<tr><td colspan="2"><sub><b>HD30</b> RobotEQ-Video: A Video-Centric Benchmark for Social Proactive Intelligence with World-State Taxonomy · 混合（179 张位图） · SSIM 0.855 / IoU 0.887 / MAE 0.032 · 3462 节点 · <a href="benchmark/candidates/HD30.scene.json">源码</a> · <a href="https://openreview.net/forum?id=eOJ0a5YRoZ">论文</a></sub></td></tr>
</table>

<table width="100%">
<tr>
<td width="25%" align="center" valign="middle"><a href="docs/gallery/HD27.webp"><img src="docs/gallery/HD27.webp" width="100%" alt="HD27 参考图：BioDyad: Synchronize Biomedical Discovery and Machine Learning Engineering"></a><br><sub>参考 · ICLR 2027 · Fig. 1</sub></td>
<td width="75%" align="center" valign="middle"><a href="docs/assets/benchmark/HD27.svg"><img src="docs/assets/benchmark/HD27.webp" width="100%" alt="HD27 复刻：BioDyad: Synchronize Biomedical Discovery and Machine Learning Engineering"></a><br><sub>复刻 · △ 未达像素门禁</sub></td>
</tr>
<tr><td colspan="2"><sub><b>HD27</b> BioDyad: Synchronize Biomedical Discovery and Machine Learning Engineering · 混合（29 张位图） · SSIM 0.872 / IoU 0.771 / MAE 0.037 · 916 节点 · <a href="benchmark/candidates/HD27.scene.json">源码</a> · <a href="https://openreview.net/forum?id=8UJQWVJK2w">论文</a></sub></td></tr>
</table>

<table width="100%">
<tr>
<td width="30%" align="center" valign="middle"><a href="docs/gallery/T03.webp"><img src="docs/gallery/T03.webp" width="100%" alt="T03 参考图：CRAB: Cross-environment Agent Benchmark for Multimodal Language Model Agents"></a><br><sub>参考 · ACL 2025 · Fig. 1</sub></td>
<td width="70%" align="center" valign="middle"><a href="docs/assets/benchmark/T03.svg"><img src="docs/assets/benchmark/T03.webp" width="100%" alt="T03 复刻：CRAB: Cross-environment Agent Benchmark for Multimodal Language Model Agents"></a><br><sub>复刻 · △ 未达像素门禁</sub></td>
</tr>
<tr><td colspan="2"><sub><b>T03</b> CRAB: Cross-environment Agent Benchmark for Multimodal Language Model Agents · 混合（10 张位图） · SSIM 0.481 / IoU 0.892 / MAE 0.098 · 230 节点 · <a href="benchmark/candidates/T03.scene.json">源码</a> · <a href="https://aclanthology.org/2025.findings-acl.1113/">论文</a></sub></td></tr>
</table>

<table width="100%">
<tr>

<td width="100%" align="center" valign="middle"><a href="docs/assets/benchmark/T01.svg"><img src="docs/assets/benchmark/T01.webp" width="100%" alt="T01 复刻：GraphArena: Evaluating and Exploring Large Language Models on Graph Computation"></a><br><sub>复刻 · △ 未达像素门禁</sub></td>
</tr>
<tr><td colspan="2"><sub><b>T01</b> GraphArena: Evaluating and Exploring Large Language Models on Graph Computation · 纯矢量 · SSIM 0.263 / IoU 0.919 / MAE 0.140 · 290 节点 · <a href="benchmark/candidates/T01.scene.json">源码</a> · 参考缩略未随包（锁哈希见 benchmark/reference-lock.json）</sub></td></tr>
</table>

#### teaser · 首页 teaser（8 例 · 门禁 7/8）

挑战 / 动机 + 核心思路 + 效果示例，2–3 个视觉块并置。

<table width="100%">
<tr>
<td width="20%" align="center" valign="middle"><a href="docs/gallery/S01.webp"><img src="docs/gallery/S01.webp" width="100%" alt="S01 参考图：Locate-then-edit for Multi-hop Factual Recall under Knowledge Editing"></a><br><sub>参考 · ICML 2025 · Fig. 1</sub></td>
<td width="80%" align="center" valign="middle"><a href="docs/assets/benchmark/S01.svg"><img src="docs/assets/benchmark/S01.webp" width="100%" alt="S01 复刻：Locate-then-edit for Multi-hop Factual Recall under Knowledge Editing"></a><br><sub>复刻 · ✅ 像素门禁通过 · 人工复核待定</sub></td>
</tr>
<tr><td colspan="2"><sub><b>S01</b> Locate-then-edit for Multi-hop Factual Recall under Knowledge Editing · 纯矢量 · SSIM 0.970 / IoU 0.961 / MAE 0.012 · 240 节点 · <a href="benchmark/candidates/S01.scene.json">源码</a> · <a href="https://proceedings.mlr.press/v267/zhang25aq.html">论文</a></sub></td></tr>
</table>

<table width="100%">
<tr>
<td width="25%" align="center" valign="middle"><a href="docs/gallery/S03.webp"><img src="docs/gallery/S03.webp" width="100%" alt="S03 参考图：M2PDE: Compositional Generative Multiphysics and Multi-component PDE Simulation"></a><br><sub>参考 · ICML 2025 · Fig. 1</sub></td>
<td width="75%" align="center" valign="middle"><a href="docs/assets/benchmark/S03.svg"><img src="docs/assets/benchmark/S03.webp" width="100%" alt="S03 复刻：M2PDE: Compositional Generative Multiphysics and Multi-component PDE Simulation"></a><br><sub>复刻 · ✅ 像素门禁通过 · 人工复核待定</sub></td>
</tr>
<tr><td colspan="2"><sub><b>S03</b> M2PDE: Compositional Generative Multiphysics and Multi-component PDE Simulation · 混合（8 张位图） · SSIM 0.948 / IoU 0.958 / MAE 0.016 · 702 节点 · <a href="benchmark/candidates/S03.scene.json">源码</a> · <a href="https://proceedings.mlr.press/v267/zhang25bb.html">论文</a></sub></td></tr>
</table>

<table width="100%">
<tr>
<td width="30%" align="center" valign="middle"><a href="docs/gallery/HD21.webp"><img src="docs/gallery/HD21.webp" width="100%" alt="HD21 参考图：DreamFusion: Text-to-3D using 2D Diffusion"></a><br><sub>参考 · ICLR 2023 · Fig. 1</sub></td>
<td width="70%" align="center" valign="middle"><a href="docs/assets/benchmark/HD21.svg"><img src="docs/assets/benchmark/HD21.webp" width="100%" alt="HD21 复刻：DreamFusion: Text-to-3D using 2D Diffusion"></a><br><sub>复刻 · ✅ 像素门禁通过 · 人工复核待定</sub></td>
</tr>
<tr><td colspan="2"><sub><b>HD21</b> DreamFusion: Text-to-3D using 2D Diffusion · 混合（21 张位图） · SSIM 0.934 / IoU 0.977 / MAE 0.018 · 90 节点 · <a href="benchmark/candidates/HD21.scene.json">源码</a> · <a href="https://openreview.net/forum?id=FjNys5c7VyY">论文</a></sub></td></tr>
</table>

<table width="100%">
<tr>
<td width="25%" align="center" valign="middle"><a href="docs/gallery/S02.webp"><img src="docs/gallery/S02.webp" width="100%" alt="S02 参考图：Task Me Anything"></a><br><sub>参考 · NeurIPS 2024 · Fig. 1</sub></td>
<td width="75%" align="center" valign="middle"><a href="docs/assets/benchmark/S02.svg"><img src="docs/assets/benchmark/S02.webp" width="100%" alt="S02 复刻：Task Me Anything"></a><br><sub>复刻 · ✅ 像素门禁通过 · 人工复核待定</sub></td>
</tr>
<tr><td colspan="2"><sub><b>S02</b> Task Me Anything · 混合（26 张位图） · SSIM 0.925 / IoU 0.983 / MAE 0.020 · 486 节点 · <a href="benchmark/candidates/S02.scene.json">源码</a> · <a href="https://proceedings.neurips.cc/paper_files/paper/2024/hash/237ffa9a473eff1c66d085dba7f813ba-Abstract-Datasets_and_Benchmarks_Track.html">论文</a></sub></td></tr>
</table>

<table width="100%">
<tr>
<td width="25%" align="center" valign="middle"><a href="docs/gallery/HD25.webp"><img src="docs/gallery/HD25.webp" width="100%" alt="HD25 参考图：GenEx: Generating an Explorable World"></a><br><sub>参考 · ICLR 2025 · Fig. 1</sub></td>
<td width="75%" align="center" valign="middle"><a href="docs/assets/benchmark/HD25.svg"><img src="docs/assets/benchmark/HD25.webp" width="100%" alt="HD25 复刻：GenEx: Generating an Explorable World"></a><br><sub>复刻 · ✅ 像素门禁通过 · 人工复核待定</sub></td>
</tr>
<tr><td colspan="2"><sub><b>HD25</b> GenEx: Generating an Explorable World · 混合（54 张位图） · SSIM 0.902 / IoU 0.967 / MAE 0.025 · 196 节点 · <a href="benchmark/candidates/HD25.scene.json">源码</a> · <a href="https://openreview.net/forum?id=8NlUL0Cv1L">论文</a></sub></td></tr>
</table>

<table width="100%">
<tr>
<td width="30%" align="center" valign="middle"><a href="docs/gallery/HD22.webp"><img src="docs/gallery/HD22.webp" width="100%" alt="HD22 参考图：Rethinking Direct Preference Optimization in Diffusion Models"></a><br><sub>参考 · AAAI 2026 · Fig. 3</sub></td>
<td width="70%" align="center" valign="middle"><a href="docs/assets/benchmark/HD22.svg"><img src="docs/assets/benchmark/HD22.webp" width="100%" alt="HD22 复刻：Rethinking Direct Preference Optimization in Diffusion Models"></a><br><sub>复刻 · ✅ 像素门禁通过 · 人工复核待定</sub></td>
</tr>
<tr><td colspan="2"><sub><b>HD22</b> Rethinking Direct Preference Optimization in Diffusion Models · 混合（20 张位图） · SSIM 0.894 / IoU 0.983 / MAE 0.025 · 66 节点 · <a href="benchmark/candidates/HD22.scene.json">源码</a> · <a href="https://ojs.aaai.org/index.php/AAAI/article/view/37480">论文</a></sub></td></tr>
</table>

<table width="100%">
<tr>
<td width="30%" align="center" valign="middle"><a href="docs/gallery/HD23.webp"><img src="docs/gallery/HD23.webp" width="100%" alt="HD23 参考图：Compass Control: Multi Object Orientation Control for Text-to-Image Generation"></a><br><sub>参考 · CVPR 2025 · Fig. 1</sub></td>
<td width="70%" align="center" valign="middle"><a href="docs/assets/benchmark/HD23.svg"><img src="docs/assets/benchmark/HD23.webp" width="100%" alt="HD23 复刻：Compass Control: Multi Object Orientation Control for Text-to-Image Generation"></a><br><sub>复刻 · ✅ 像素门禁通过 · 人工复核待定</sub></td>
</tr>
<tr><td colspan="2"><sub><b>HD23</b> Compass Control: Multi Object Orientation Control for Text-to-Image Generation · 混合（45 张位图） · SSIM 0.852 / IoU 0.959 / MAE 0.033 · 250 节点 · <a href="benchmark/candidates/HD23.scene.json">源码</a> · <a href="https://openaccess.thecvf.com/content/CVPR2025/html/Parihar_Compass_Control_Multi_Object_Orientation_Control_for_Text-to-Image_Generation_CVPR_2025_paper.html">论文</a></sub></td></tr>
</table>

<table width="100%">
<tr>
<td width="25%" align="center" valign="middle"><a href="docs/gallery/HD24.webp"><img src="docs/gallery/HD24.webp" width="100%" alt="HD24 参考图：Efficient Numeracy in Language Models through Single-Token Number Encodings"></a><br><sub>参考 · ICML 2026 · Fig. 1</sub></td>
<td width="75%" align="center" valign="middle"><a href="docs/assets/benchmark/HD24.svg"><img src="docs/assets/benchmark/HD24.webp" width="100%" alt="HD24 复刻：Efficient Numeracy in Language Models through Single-Token Number Encodings"></a><br><sub>复刻 · △ 未达像素门禁</sub></td>
</tr>
<tr><td colspan="2"><sub><b>HD24</b> Efficient Numeracy in Language Models through Single-Token Number Encodings · 混合（13 张位图） · SSIM 0.895 / IoU 0.736 / MAE 0.036 · 132 节点 · <a href="benchmark/candidates/HD24.scene.json">源码</a> · <a href="https://openreview.net/forum?id=Bh4Ubk80M8">论文</a></sub></td></tr>
</table>

<!-- bench-gallery:end -->

### 自绘原创示例

12 张无参考图约束的原创图，用来验证自动排版、图元组合与数据图能力；每张标注所属图型与源码。

#### architecture · 模型结构

通用深度学习模块与注意力分支。

<p align="center">
  <a href="docs/assets/showcase/transformer.svg"><img src="docs/assets/showcase/transformer.svg" width="96%" alt="Multi-Head Transformer" /></a>
</p>
<p align="center"><sub><b>Multi-Head Transformer</b> · 通用深度学习模块、标签避障与注意力分支 · <code>examples/transformer_v5.sema</code></sub></p>

#### framework · 方法框架

输入 → 核心方法 → 输出的分区卡片，可复刻画布级框架。

<p align="center">
  <a href="docs/assets/showcase/mer_tkgr.svg"><img src="docs/assets/showcase/mer_tkgr.svg" width="92%" alt="MER-TKGR" /></a>
</p>
<p align="center"><sub><b>MER-TKGR</b> · 多分区耦合架构，<code>slab</code> / <code>vec</code> / <code>math</code> 精细组合 · <code>examples/mer_tkgr.sema</code></sub></p>

<p align="center">
  <a href="docs/assets/showcase/fame.svg"><img src="docs/assets/showcase/fame.svg" width="96%" alt="四面板训练框架" /></a>
</p>
<p align="center"><sub><b>四面板训练框架</b> · path 正交路由 + 公式下标 + 虚线分区，PPTX 267 个原生形状 · <code>examples/fame_training_framework.sema</code></sub></p>

<p align="center">
  <img src="docs/assets/showcase/trustllm.webp" width="88%" alt="TrustLLM" />
</p>
<p align="center"><sub><b>TrustLLM</b> · 矢量拓扑 + 位图贴纸的混合场景精确复刻 · <code>examples/trustllm_exact_replica.sema</code></sub></p>

#### conceptual · 概念与动机

左右对比或「问题—方法—效果」三段。

<p align="center">
  <a href="docs/assets/showcase/tsne_case.svg"><img src="docs/assets/showcase/tsne_case.svg" width="96%" alt="新兴实体案例图" /></a>
</p>
<p align="center"><sub><b>新兴实体案例图</b> · 按论文截图复刻：密集散点 + A/B/C 标注 + 迁移模式虚线区 · <code>examples/tsne_case_reference_replica.sema</code></sub></p>

#### taxonomy · 综述与分类

树状或矩阵分组，节点等宽。

<p align="center">
  <a href="docs/assets/showcase/macro_tkg.svg"><img src="docs/assets/showcase/macro_tkg.svg" width="96%" alt="时序图谱快照矩阵" /></a>
</p>
<p align="center"><sub><b>时序图谱快照矩阵</b> · <code>def</code> / <code>use</code> 宏定义与批量复用 · <code>examples/macro_tkg.sema</code></sub></p>

#### stat · 统计图

<code>curve</code> / <code>bars</code> / <code>heatmap</code> / <code>radar</code> / <code>boxplot</code> 的原生矢量数据图。

<p align="center">
  <a href="docs/assets/showcase/nature_plot.svg"><img src="docs/assets/showcase/nature_plot.svg" width="92%" alt="Nature 统计组合图" /></a>
</p>
<p align="center"><sub><b>Nature 统计组合图</b> · <code>curve</code> / <code>bars</code> / <code>heatmap</code> 多子图编排 · <code>examples/nature_plot.sema</code></sub></p>

<p align="center">
  <a href="docs/assets/showcase/dag_boxplot.svg"><img src="docs/assets/showcase/dag_boxplot.svg" width="92%" alt="DAG + 箱线图" /></a>
</p>
<p align="center"><sub><b>DAG + 箱线图</b> · <code>dag</code> 自动分层布局 + <code>boxplot</code> 统计分布 · <code>examples/dag_boxplot_demo.sema</code></sub></p>

<p align="center">
  <a href="docs/assets/showcase/autolayout.svg"><img src="docs/assets/showcase/autolayout.svg" width="92%" alt="自动排版与能力雷达" /></a>
</p>
<p align="center"><sub><b>自动排版与能力雷达</b> · <code>row</code> / <code>col</code> 容器、<code>radar</code> 雷达图与工程图标 · <code>examples/autolayout_demo.sema</code></sub></p>

#### mechanism · 机制微图

<code>bin/mechanism.mjs</code> 把机制 spec 编译成微图序列（tokens / tensor / heatmap / bars / chain / layers / db …），用于只有方法、没有版式参考的场景。

<p align="center">
  <a href="docs/assets/showcase/wkm_mechanism.svg"><img src="docs/assets/showcase/wkm_mechanism.svg" width="90%" alt="PDF + 给定参考图" /></a>
</p>
<p align="center"><sub><b>PDF + 给定参考图</b> · 机制级配图（19 微图 / 10 类型，1280×552） · <code>examples/wkm_mechanism.spec.json</code></sub></p>

<p align="center">
  <a href="docs/assets/showcase/dual_memory.svg"><img src="docs/assets/showcase/dual_memory.svg" width="90%" alt="idea 无参考" /></a>
</p>
<p align="center"><sub><b>idea 无参考</b> · <code>refpick</code> 选 F01 → 机制级配图（18 微图 / 10 类型，1280×540） · <code>examples/dual_memory_agent.spec.json</code></sub></p>

<p align="center">
  <a href="docs/assets/showcase/hybrid_ultra.svg"><img src="docs/assets/showcase/hybrid_ultra.webp" width="88%" alt="矢量 + AI 贴纸混排" /></a>
</p>
<p align="center"><sub><b>矢量 + AI 贴纸混排</b> · <code>asset</code> 内联 Base64、<code>box3d</code> 三维挤出、<code>f_soft</code> 学术投影滤镜 · <code>examples/hybrid_ultra_showcase.sema</code></sub></p>

#### 其他复刻（不计入 benchmark 集）

事件抽取架构图：左为论文原图，右为纯 `.sema` 显式像素坐标手写的复刻，三层虚线分区、6 组三层向量堆叠、6×5 事件表与 top-K、DAG 论元图与 0/1 位表全部矢量，公式为原生 OMML；源码 `examples/event_extraction_arch.sema`，导出命令 `node bin/semagram.mjs examples/event_extraction_arch.sema -o event_extraction.pptx`。

<table width="100%">
<tr>
<td width="50%" align="center"><img src="docs/assets/showcase/event_extraction_original.png" width="100%" alt="事件抽取模型架构原图（GLM-3-Turbo / BERT / Attention / Classifier / CRF / top-K / DAG）" /><br><sub>参考原图 · 839×542</sub></td>
<td width="50%" align="center"><a href="docs/assets/showcase/event_extraction_replica.svg"><img src="docs/assets/showcase/event_extraction_replica.svg" width="100%" alt="事件抽取模型架构 Semagram 复刻（SVG）" /></a><br><sub>复刻 · <code>examples/event_extraction_arch.sema</code></sub></td>
</tr>
</table>

### 同一张图的三档细节

难度维度与图型正交，单独折叠：同一研究给出「原图复刻 → 机制重构 → 顶会全景」三档细节，构图、视觉隐喻与信息密度各不相同。

<details>
<summary><b>TransFIR / AdaTKG / INSPIRE / zrLLM</b> · 4 组 × 3 档（12 图）</summary>

| 组别 | ① 原图复刻 | ② 机制重构放大版 | ③ 顶会全景出版版 |
| :---: | :---: | :---: | :---: |
| **TransFIR** | <img src="docs/assets/detail-levels/transfir_original.svg" alt="TransFIR 原图复刻" width="100%" /> | <img src="docs/assets/detail-levels/transfir_mech.svg" alt="TransFIR 机制重构版" width="100%" /> | <img src="docs/assets/detail-levels/transfir_ultra.svg" alt="TransFIR 顶会全景版" width="100%" /> |
| **AdaTKG** | <img src="docs/assets/detail-levels/adatkg_original.svg" alt="AdaTKG 原图复刻" width="100%" /> | <img src="docs/assets/detail-levels/adatkg_mech.svg" alt="AdaTKG 机制重构版" width="100%" /> | <img src="docs/assets/detail-levels/adatkg_ultra.svg" alt="AdaTKG 顶会全景版" width="100%" /> |
| **INSPIRE** | <img src="docs/assets/detail-levels/inspire_original.svg" alt="INSPIRE 原图复刻" width="100%" /> | <img src="docs/assets/detail-levels/inspire_mech.svg" alt="INSPIRE 机制重构版" width="100%" /> | <img src="docs/assets/detail-levels/inspire_ultra.svg" alt="INSPIRE 顶会全景版" width="100%" /> |
| **zrLLM** | <img src="docs/assets/detail-levels/zrllm_original.svg" alt="zrLLM 原图复刻" width="100%" /> | <img src="docs/assets/detail-levels/zrllm_mech.svg" alt="zrLLM 机制重构版" width="100%" /> | <img src="docs/assets/detail-levels/zrllm_ultra.svg" alt="zrLLM 顶会全景版" width="100%" /> |

</details>

> `examples/zrllm_reference_reconstruction.scene.json`（198 节点纯矢量重建）与 `examples/wkm_agent_planning.sema`（纯文本框反例，`detail-audit` 判 FAIL）保留在仓库与验证报告里，不入画廊。



---

## 📑 目录

| 章节 | 内容 |
| :--- | :--- |
| [🎨 自绘示例：按图型](#-自绘示例统一按图型归类) | 架构原理图、benchmark 复刻、12 张原创图、三档细节 |
| [🚀 60 秒上手](#-60-秒上手) | 安装、构建、三条出图路径 |
| [🧭 三种用法](#-三种用法) | 对话驱动 / 命令行批处理 / 工作台手修 |
| [🏗️ 引擎架构](#️-引擎架构) | 双编译内核、同源导出、回归闭环 |
| [🔀 双路径能力对照](#-双路径能力对照) | Scene JSON v1 vs 旧版 DSL |
| [🖼️ 顶会参考图库](#️-顶会参考图库按会议) | 45 张参考图，按会议浏览（与复刻示例的图型轴区分） |
| [📐 六种图型语法](#-六种图型语法) | 版式骨架与配色语义 |
| [🧰 图元与能力清单](#-图元与能力清单) | 34 种 DSL 图元、11 种 Scene 节点、Lint 规则 |
| [🤖 AI 入口：semagram-figure Skill](#-ai-入口semagram-figure-skill) | 量图 / 检视 / 复核 / 审计 / 参考设计 |
| [🔧 能力矩阵](#-能力矩阵) | 功能 × 路径支持情况 |
| [📦 仓库结构](#-仓库结构) | 目录与文件职责 |
| [🧪 质量门禁与实测数据](#-质量门禁与实测数据) | fail-closed 门禁与各报告实测值 |
| [📋 变更说明](docs/CHANGELOG.md) | 逐轮改动的用法、实测数据与已知限制（外部文件） |
| [⚠️ 已知边界](#️-已知边界) | 当前**不成立**的能力 |
| [TODO · 复杂科研图绘制路线图](#figure-roadmap) | 任务 DAG、语义分层、精准复刻、原创设计与 RSI |
| [📌 引用](#-引用) | BibTeX |

---

## 🚀 60 秒上手

### 环境

| 组件 | 版本 | 必需性 |
| :--- | :--- | :--- |
| Node.js | ≥ 18 | **必需**（核心与 CLI） |
| Python | ≥ 3.10 | 完整验证必需（`.venv`） |
| Inkscape | ≥ 1.2 | PDF / PNG 导出与像素校验 |
| LibreOffice | 任意 | PPTX → PDF 跨格式校验 |
| Chrome / Chromium | 任意 | 浏览器工作台联调 |

```bash
# Windows
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements-validation.txt
```

Inkscape 可装在系统，或把便携版放到 `.venv/inkscape/bin`。可用 `PYTHON_PATH` / `INKSCAPE_PATH` / `LIBREOFFICE_PATH` / `CHROMIUM_PATH` 指定可执行文件；部分校验脚本直接调用 `inkscape`，需在 `PATH` 中。

### 构建与自检

```bash
npm run build        # 由 src/ 打包为两个单文件工作台
npm test             # 编译器 + Scene + 生产迭代 + 工作流 + 工具链回归
npm run studio       # 启动本地工作台 http://127.0.0.1:8765/
```

`npm run build` 产出两个可离线双击打开的单文件：

- `semagram.html`（约 265 KB，实测 271,248 字节）— 旧版 DSL 工作台
- `semagram_scene.html`（约 11.1 MB，内嵌基准候选资产；约占仓库 HTML 体积 91%）— Scene Studio

### 三条出图路径

```bash
# 1. Scene JSON → 原生可编辑 PPTX
node bin/scene.mjs examples/scene_research_method.scene.json -o figure.pptx

# 2. DSL → SVG，并执行出版级 Lint（--check 让告警致命，适合 CI）
node bin/semagram.mjs examples/mer_tkgr.sema -o figure.svg --theme neurips --lint --check

# 3. 外部数据绑定
node bin/semagram.mjs examples/tsne_case.sema --data my_points.csv -o tsne.svg
```

### 全部命令

| 命令 | 作用 |
| :--- | :--- |
| `npm run build` | 打包单文件工作台 |
| `npm test` | 全量回归（含 `tests/tooling_tests.mjs` 工具链自检） |
| `npm run test:tooling` | 仅跑 Skill 工具链测试 |
| `npm run test:workflow` | 本地 HTTP、浏览器、矢量导入与导出集成测试 |
| `npm run test:drawingml` | DrawingML 导入器 17 例图集验证 |
| `npm run test:scene-omml` | Scene 公式原生 OMML 导出验证 |
| `npm run verify:pptx` | 原生 OOXML PPTX 结构与零位图校验 |
| `npm run verify:formats` | 同源跨格式一致性校验 |
| `npm run audit:gallery` | 全示例 × 4 粒度画廊审计 |
| `npm run gallery:benchmark` | 渲染 19 例复刻图（SVG + WebP）并按图型重写 README 画廊块 |
| `npm run gallery:originals` | 下载并锁定公开图集原图 |
| `npm run benchmark:originals` | 按原图宽度渲染并生成像素门禁报告 |
| `npm run benchmark` | 旧版公开基准（仅供历史对照） |
| `npm run bridge` | DSL → Scene 单向迁移；亦支持 PDF 区域恢复 |
| `npm run import:pptx` | PPTX → Scene（DrawingML 对象级） |
| `npm run boolean` | 布尔路径预编译（union / intersection / difference / reverse_difference / xor） |
| `npm run studio` | 本地工作台服务（默认 8765，仅监听 127.0.0.1） |
| `npm run pack:skill` | 打包自包含 Skill 到 `dist/` |
| `npm run release:gate` | **Fail-closed 发布门禁**；退出码 2 表示仍有阻塞 |

---

## 🧭 三种用法

Semagram 是**混合形态**，不是纯 Skill，也不是 SaaS。三层职责清晰、互不越界：

| 层 | 位置 | 面向 | 职责 |
| :--- | :--- | :--- | :--- |
| **引擎内核 / CLI** | `src/core/`、`bin/*.mjs`、`scripts/` | 机器与批处理 | 源码 → SVG / PNG / PDF / PPTX / JSON IR。零 npm 依赖，可进 CI |
| **Skill（AI 入口）** | `.workbuddy/skills/semagram-figure/` | AI 助手 | 把「复刻参考图 / 画论文图」变成可执行流程：量图 → 检视源码 → 编译 → 渲染 → 参考图 diff → PPTX 审计 → 交付报告 |
| **工作台（人工入口）** | `semagram_scene.html`、`semagram.html`、`npm run studio` | 人 | 载入参考图、点图层高亮、拖拽微调、缩放旋转对照、差异分析、导出 |

### ① 对话驱动（推荐给 AI 协作）

在项目内直接说「按这张参考图做一张框架图，投 NeurIPS，导出 PPTX」并附参考图。AI 加载 `semagram-figure` Skill 后：

```text
probe.mjs 量参考图  →  inspect.mjs 定位现有源码  →  写 .scene.json / .sema
   →  verify.mjs --ref --fast --strict 快循环（跳过 PPTX，约 0.7 s/轮）
   →  按 hotspots: (x,y)→节点ID/行号 定点修（最多 2 轮）
   →  verify.mjs --ref --font arial --open --strict 交付源码 / SVG / PPTX / 报告
   →  人在工作台点图层核对与微调
```

### ② 命令行批处理

```bash
node bin/scene.mjs fig.scene.json -o fig.pptx
node bin/semagram.mjs fig.sema -o fig.svg --theme neurips --lint
```

### ③ 工作台手修

`npm run studio` 后打开 `http://127.0.0.1:8765/`：载入参考图或原图 → 在网格画布上与绘制图左右 / 上下 / 叠加对照 → 滚轮以指针为中心缩放、拖动平移 → 右侧图层树点选图层（画布显示蓝色选框与 ID）→ 拖拽或改属性 → 导出。

工作台按 Tone UI 原则组织：顶栏只保留撤销 / 重做、编译状态与「文件 / 工具 / 导出」三个菜单；左侧「场景 JSON」默认折叠；参考图与原图直接放在网格画布上并排对照；**差异分析**提供热图 / 错位（红=缺失、蓝=多出、黑=重合）/ 分屏 / 闪烁四种视图，实时显示 `meanAbs / inkIoU / 差异墨迹 / 热点格`，点击热点自动放大并选中最近图层。连接本地服务后额外开放 PDF / PPTX 导出、SVG / PDF / PPTX 导入、公式与布尔编译、视觉修正。

---

## 🏗️ 引擎架构

引擎的细粒度原理图见前文 [引擎架构原理图](#引擎架构原理图)。四个阶段，一条回归闭环：

1. **输入与创作层** — Scene JSON（主路径）、旧版 DSL（兼容路径）、外部资产导入（SVG / PDF / PPTX 的 DrawingML 对象）。导入的第三方资产保留源文件哈希与对象名，产出**可编辑 Scene** 而非位图底图。
2. **双编译内核** — Scene 编译器（`src/core/scene.mjs`）负责类型化参数化组件、仿射变换、裁剪、渐变、图案填充、兄弟节点锚点约束与 Dijkstra 正交路由；旧版 DSL 引擎（`src/core/engine.js`）负责声明式自动排版与 34 种正交图元。两者输出统一的结构化诊断（`severity / code / id / message`）。
3. **同源渲染与导出** — SVG 矢量渲染器、原生 OOXML PPTX 导出器（含完整 `slideMaster / slideLayout / theme` 包结构）、PDF / PNG 经 Inkscape 同源导出，并做跨格式像素一致性校验。
4. **工作台 · 本地服务 · 发布门禁** — Scene Studio 人工复核界面、本地 HTTP 服务（仅监听 `127.0.0.1`，同源令牌 + CSP + 并发信号量）、`semagram-figure` Skill（AI 执行流程）、`release:gate` 发布门禁。

绿色虚线是**回归闭环**：任何一步失败即阻断，不放水。

---

## 🔀 双路径能力对照

Scene JSON 是主路径，DSL 是兼容路径。两者共用同一套导出与验收规范。

| 维度 | Scene JSON v1（主） | 旧版 `.sema` DSL（兼容） |
| :--- | :--- | :--- |
| 定位 | 类型化场景描述，参数化组件与约束 | 声明式排版 DSL，宏与相对锚点 |
| 布局 | `row` / `column` / `grid` / `stack` 容器 + 兄弟节点锚点约束 | `row` / `col` / `grid` / `stack` / `dag` 容器 + `id.r+12` 式锚点 |
| 变换 | 仿射矩阵（嵌套合成、端口世界坐标计算） | 旋转、相对偏移、层叠方向 |
| 填充 | 线性 / 径向渐变、图案（hatch / grid / dots） | 纯色、渐变、透明度 |
| 连接 | 端口 + 障碍物感知 Dijkstra 正交路由 | `edge` 边界裁剪 + `halo` |
| 图元 | 11 种节点类型（`rect` / `ellipse` / `line` / `polygon` / `polyline` / `path` / `text` / `group` / `instance` / `image` / `math`） | 34 种正交图元 + `def` / `use` 宏 |
| 公式 | `math` 节点，SVG 用 outline，PPTX 原生 OMML | `math` 图元，SVG 矢量排版，PPTX 原生 OMML |
| 导入 | SVG / PDF / PPTX（DrawingML 对象级） | — |
| 增量修改 | `bin/patch.mjs` 事务补丁：`set` / `remove` / `replaceMath` / `add`（含缺失对象的新增，SHA256 前置校验） | 直接改源码 |
| 编辑器 | `semagram_scene.html` | `semagram.html` |

> **迁移方向是单向的**：`npm run bridge -- examples/adatkg_arch.sema -o scene.json --detail medium` 可把受信任的本地 DSL 编译为 Scene（保留原 DSL 与节点标识），但没有语义级反编译。旧 DSL 仅对**受信任项目**使用。

---

## 🖼️ 顶会参考图库（按会议）

这一节是**参考图库**，浏览轴是来源会议；上文[benchmark 复刻](#benchmark-复刻按图型)的浏览轴是图型，两者不是同一套分类，勿混读。

随包 **45 张**来自 NeurIPS / ICML / ICLR / ACL / AAAI / CVPR 的论文主图缩略图（`docs/gallery/`），用于**版式、配色与信息层级的参考设计**。

> **使用边界**：只做参考设计（reference-guided design）——借用参考图的版式骨架、信息层级、配色语义与图例写法，**不把参考图或其裁切件嵌入交付物**。原图版权归原作者与会议所有；如需公开复用，请自行核对原论文与第三方素材许可。完整原图（`benchmark/originals/`）仅供本地像素级复核。

### 按会议浏览

<details>
<summary><b>ICLR</b> · 11 张（2023–2027）</summary>

| 参考图 | 论文与年份 | 图型 |
| :---: | :--- | :---: |
| <img src="docs/gallery/HD21.webp" width="320" alt="DreamFusion: Text-to-3D using 2D Diffusion" /> | 2023 · [DreamFusion: Text-to-3D using 2D Diffusion](https://openreview.net/forum?id=FjNys5c7VyY) | teaser |
| <img src="docs/gallery/F03.webp" width="320" alt="MMed-RAG: Versatile Multimodal RAG System for Medical Vision Language Models" /> | 2025 · [MMed-RAG: Versatile Multimodal RAG System for Medical Vision Language Models](https://openreview.net/forum?id=s5epFPdIW6) | framework |
| <img src="docs/gallery/HD25.webp" width="320" alt="GenEx: Generating an Explorable World" /> | 2025 · [GenEx: Generating an Explorable World](https://openreview.net/forum?id=8NlUL0Cv1L) | teaser |
| <img src="docs/gallery/HD07.webp" width="320" alt="Depth-to-RGB: Repurposing a Frozen Depth Estimator for Geometry-Guided Compositing" /> | 2027 · [Depth-to-RGB: Repurposing a Frozen Depth Estimator for Geometry-Guided Compositing](https://openreview.net/forum?id=C6kMhoBEeW) | framework |
| <img src="docs/gallery/HD08.webp" width="320" alt="ClinTRACE: Benchmarking Clinical Reasoning as Evidence Accumulates" /> | 2027 · [ClinTRACE: Benchmarking Clinical Reasoning as Evidence Accumulates](https://arxiv.org/abs/2612.29148) | framework |
| <img src="docs/gallery/HD13.webp" width="320" alt="SkillFM: Generating Skills for LLM Agents via Latent Flow Matching" /> | 2027 · [SkillFM: Generating Skills for LLM Agents via Latent Flow Matching](https://openreview.net/forum?id=spFrOKHwhv) | pipeline |
| <img src="docs/gallery/HD17.webp" width="320" alt="DuplexOmni: Real-Time Listening, Seeing, Thinking, and Speaking for Full-Duplex Interaction" /> | 2027 · [DuplexOmni: Real-Time Listening, Seeing, Thinking, and Speaking for Full-Duplex Interaction](https://openreview.net/forum?id=Y50NtC74B8) | conceptual |
| <img src="docs/gallery/HD20.webp" width="320" alt="Act First, Reason Later: Accelerating On-Policy Distillation for Multi-Turn Agents via Reference-Conditioned Inverse Dynamics" /> | 2027 · [Act First, Reason Later: Accelerating On-Policy Distillation for Multi-Turn Agents via Reference-Conditioned Inverse Dynamics](https://openreview.net/forum?id=LxJOQDuVgh) | conceptual |
| <img src="docs/gallery/HD27.webp" width="320" alt="BioDyad: Synchronize Biomedical Discovery and Machine Learning Engineering" /> | 2027 · [BioDyad: Synchronize Biomedical Discovery and Machine Learning Engineering](https://openreview.net/forum?id=8UJQWVJK2w) | taxonomy |
| <img src="docs/gallery/HD29.webp" width="320" alt="UniG2U-Bench: Do Unified Models Advance Multimodal Understanding?" /> | 2027 · [UniG2U-Bench: Do Unified Models Advance Multimodal Understanding?](https://openreview.net/forum?id=JtHSh9TrHJ) | taxonomy |
| <img src="docs/gallery/HD30.webp" width="320" alt="RobotEQ-Video: A Video-Centric Benchmark for Social Proactive Intelligence with World-State Taxonomy" /> | 2027 · [RobotEQ-Video: A Video-Centric Benchmark for Social Proactive Intelligence with World-State Taxonomy](https://openreview.net/forum?id=eOJ0a5YRoZ) | taxonomy |

</details>

<details>
<summary><b>ICML</b> · 6 张（2024–2026）</summary>

| 参考图 | 论文与年份 | 图型 |
| :---: | :--- | :---: |
| <img src="docs/gallery/C02.webp" width="320" alt="DiffAug: Enhance Unsupervised Contrastive Learning with Domain-Knowledge-Free Diffusion-based Data Augmentation" /> | 2024 · [DiffAug: Enhance Unsupervised Contrastive Learning with Domain-Knowledge-Free Diffusion-based Data Augmentation](https://proceedings.mlr.press/v235/zang24a.html) | conceptual |
| <img src="docs/gallery/HD05.webp" width="320" alt="NaturalSpeech 3: Zero-Shot Speech Synthesis with Factorized Codec and Diffusion Models" /> | 2024 · [NaturalSpeech 3: Zero-Shot Speech Synthesis with Factorized Codec and Diffusion Models](https://proceedings.mlr.press/v235/ju24b.html) | architecture |
| <img src="docs/gallery/S01.webp" width="320" alt="Locate-then-edit for Multi-hop Factual Recall under Knowledge Editing" /> | 2025 · [Locate-then-edit for Multi-hop Factual Recall under Knowledge Editing](https://proceedings.mlr.press/v267/zhang25aq.html) | teaser |
| <img src="docs/gallery/S03.webp" width="320" alt="M2PDE: Compositional Generative Multiphysics and Multi-component PDE Simulation" /> | 2025 · [M2PDE: Compositional Generative Multiphysics and Multi-component PDE Simulation](https://proceedings.mlr.press/v267/zhang25bb.html) | teaser |
| <img src="docs/gallery/HD16.webp" width="320" alt="Uncovering the Latent Potential of Deep Intermediate Representations" /> | 2026 · [Uncovering the Latent Potential of Deep Intermediate Representations](https://openreview.net/forum?id=6up1qGJwYZ) | conceptual |
| <img src="docs/gallery/HD24.webp" width="320" alt="Efficient Numeracy in Language Models through Single-Token Number Encodings" /> | 2026 · [Efficient Numeracy in Language Models through Single-Token Number Encodings](https://openreview.net/forum?id=Bh4Ubk80M8) | teaser |

</details>

<details>
<summary><b>NeurIPS</b> · 16 张（2024–2026）</summary>

| 参考图 | 论文与年份 | 图型 |
| :---: | :--- | :---: |
| <img src="docs/gallery/A02.webp" width="320" alt="How to Continually Adapt Text-to-Image Diffusion Models for Flexible Customization?" /> | 2024 · [How to Continually Adapt Text-to-Image Diffusion Models for Flexible Customization?](https://proceedings.neurips.cc/paper_files/paper/2024/hash/eadb6e5ed8a02ada4affb07dfd62ab5e-Abstract-Conference.html) | architecture |
| <img src="docs/gallery/F01.webp" width="320" alt="Agent Planning with World Knowledge Model" /> | 2024 · [Agent Planning with World Knowledge Model](https://proceedings.neurips.cc/paper_files/paper/2024/hash/d032263772946dd5026e7f3cd22bce5b-Abstract-Conference.html) | framework |
| <img src="docs/gallery/P01.webp" width="320" alt="DiffuPac: Contextual Mimicry in Adversarial Packets Generation via Diffusion Model" /> | 2024 · [DiffuPac: Contextual Mimicry in Adversarial Packets Generation via Diffusion Model](https://proceedings.neurips.cc/paper_files/paper/2024/hash/f1a92c4df8cd7dc1cab2613fb999d5e7-Abstract-Conference.html) | pipeline |
| <img src="docs/gallery/S02.webp" width="320" alt="Task Me Anything" /> | 2024 · [Task Me Anything](https://proceedings.neurips.cc/paper_files/paper/2024/hash/237ffa9a473eff1c66d085dba7f813ba-Abstract-Datasets_and_Benchmarks_Track.html) | teaser |
| <img src="docs/gallery/T02.webp" width="320" alt="A survey and benchmark of high-dimensional Bayesian optimization of discrete sequences" /> | 2024 · [A survey and benchmark of high-dimensional Bayesian optimization of discrete sequences](https://proceedings.neurips.cc/paper_files/paper/2024/hash/fe0007fcfd707673660ec0f9014bc48e-Abstract-Datasets_and_Benchmarks_Track.html) | taxonomy |
| <img src="docs/gallery/HD26.webp" width="320" alt="PolyMath: Evaluating Mathematical Reasoning in Multilingual Contexts" /> | 2025 · [PolyMath: Evaluating Mathematical Reasoning in Multilingual Contexts](https://arxiv.org/abs/2504.18428) | taxonomy |
| <img src="docs/gallery/P03.webp" width="320" alt="Track, Inpaint, Resplat: Subject-driven 3D and 4D Generation with Progressive Texture Infilling" /> | 2025 · [Track, Inpaint, Resplat: Subject-driven 3D and 4D Generation with Progressive Texture Infilling](https://arxiv.org/abs/2510.23605) | pipeline |
| <img src="docs/gallery/HD01.webp" width="320" alt="CanViT: Toward Active-Vision Foundation Models" /> | 2026 · [CanViT: Toward Active-Vision Foundation Models](https://neurips.cc/virtual/2026/poster/151128) | architecture |
| <img src="docs/gallery/HD02.webp" width="320" alt="Scene-Adaptive VLA: Efficient Autonomous Driving via Dynamic Layer Routing" /> | 2026 · [Scene-Adaptive VLA: Efficient Autonomous Driving via Dynamic Layer Routing](https://neurips.cc/virtual/2026/poster/152870) | architecture |
| <img src="docs/gallery/HD03.webp" width="320" alt="Squeezing Capacity from Multimodal Large Language Models for Subject-driven Generation" /> | 2026 · [Squeezing Capacity from Multimodal Large Language Models for Subject-driven Generation](https://neurips.cc/virtual/2026/poster/155906) | architecture |
| <img src="docs/gallery/HD09.webp" width="320" alt="When Integral Meets Decomposition: A Signal-Level Self-Supervised Feature Decompose Paradigm for Multi-Modal Image Fusion" /> | 2026 · [When Integral Meets Decomposition: A Signal-Level Self-Supervised Feature Decompose Paradigm for Multi-Modal Image Fusion](https://neurips.cc/virtual/2026/poster/152371) | framework |
| <img src="docs/gallery/HD11.webp" width="320" alt="OpenSearch-VL: An Open Recipe for Frontier Multimodal Search Agents" /> | 2026 · [OpenSearch-VL: An Open Recipe for Frontier Multimodal Search Agents](https://neurips.cc/virtual/2026/poster/152165) | pipeline |
| <img src="docs/gallery/HD12.webp" width="320" alt="Which Tokens to Merge? Diffusion Dynamics for Efficient Image Generation" /> | 2026 · [Which Tokens to Merge? Diffusion Dynamics for Efficient Image Generation](https://neurips.cc/virtual/2026/poster/151199) | pipeline |
| <img src="docs/gallery/HD14.webp" width="320" alt="Register Anything Model for Generalizable and Robust Point Cloud Registration" /> | 2026 · [Register Anything Model for Generalizable and Robust Point Cloud Registration](https://neurips.cc/virtual/2026/poster/149369) | pipeline |
| <img src="docs/gallery/HD18.webp" width="320" alt="Thinking in Pictures: A Systematic Benchmark for Reasoning-driven Image Generation" /> | 2026 · [Thinking in Pictures: A Systematic Benchmark for Reasoning-driven Image Generation](https://neurips.cc/virtual/2026/poster/139488) | conceptual |
| <img src="docs/gallery/HD19.webp" width="320" alt="VLA-REPLICA: A Low-Cost, Reproducible Benchmark for Real-World Evaluation of Vision-Language-Action Models" /> | 2026 · [VLA-REPLICA: A Low-Cost, Reproducible Benchmark for Real-World Evaluation of Vision-Language-Action Models](https://neurips.cc/virtual/2026/poster/139765) | conceptual |

</details>

<details>
<summary><b>CVPR</b> · 1 张（2025–2025）</summary>

| 参考图 | 论文与年份 | 图型 |
| :---: | :--- | :---: |
| <img src="docs/gallery/HD23.webp" width="320" alt="Compass Control: Multi Object Orientation Control for Text-to-Image Generation" /> | 2025 · [Compass Control: Multi Object Orientation Control for Text-to-Image Generation](https://openaccess.thecvf.com/content/CVPR2025/html/Parihar_Compass_Control_Multi_Object_Orientation_Control_for_Text-to-Image_Generation_CVPR_2025_paper.html) | teaser |

</details>

<details>
<summary><b>ACL</b> · 6 张（2023–2026）</summary>

| 参考图 | 论文与年份 | 图型 |
| :---: | :--- | :---: |
| <img src="docs/gallery/A01.webp" width="320" alt="C on FEDE : Contrastive Feature Decomposition for Multimodal Sentiment Analysis" /> | 2023 · [C on FEDE : Contrastive Feature Decomposition for Multimodal Sentiment Analysis](https://aclanthology.org/2023.acl-long.421/) | conceptual |
| <img src="docs/gallery/A03.webp" width="320" alt="Prosody- TTS : Improving Prosody with Masked Autoencoder and Conditional Diffusion Model For Expressive Text-to-Speech" /> | 2023 · [Prosody- TTS : Improving Prosody with Masked Autoencoder and Conditional Diffusion Model For Expressive Text-to-Speech](https://aclanthology.org/2023.findings-acl.508/) | architecture |
| <img src="docs/gallery/HD15.webp" width="320" alt="Do LVLM s Understand Charts? Analyzing and Correcting Factual Errors in Chart Captioning" /> | 2024 · [Do LVLM s Understand Charts? Analyzing and Correcting Factual Errors in Chart Captioning](https://aclanthology.org/2024.findings-acl.41/) | pipeline |
| <img src="docs/gallery/T03.webp" width="320" alt="CRAB : Cross-environment Agent Benchmark for Multimodal Language Model Agents" /> | 2025 · [CRAB : Cross-environment Agent Benchmark for Multimodal Language Model Agents](https://aclanthology.org/2025.findings-acl.1113/) | taxonomy |
| <img src="docs/gallery/C01.webp" width="320" alt="ARM 2: Adaptive Reasoning Model with Vision Understanding and Executable Code" /> | 2026 · [ARM 2: Adaptive Reasoning Model with Vision Understanding and Executable Code](https://aclanthology.org/2026.findings-acl.1365/) | conceptual |
| <img src="docs/gallery/P02.webp" width="320" alt="Assessing Y -Axis Influence: Bias in Multimodal Language Models on Chart-to-Table Translation" /> | 2026 · [Assessing Y -Axis Influence: Bias in Multimodal Language Models on Chart-to-Table Translation](https://aclanthology.org/2026.findings-acl.1765/) | teaser |

</details>

<details>
<summary><b>AAAI</b> · 5 张（2026–2027）</summary>

| 参考图 | 论文与年份 | 图型 |
| :---: | :--- | :---: |
| <img src="docs/gallery/HD22.webp" width="320" alt="Rethinking Direct Preference Optimization in Diffusion Models" /> | 2026 · [Rethinking Direct Preference Optimization in Diffusion Models](https://ojs.aaai.org/index.php/AAAI/article/view/37480) | teaser |
| <img src="docs/gallery/HD04.webp" width="320" alt="FedVLMBench: Benchmarking Federated Fine-Tuning of Vision-Language Models" /> | 2027 · [FedVLMBench: Benchmarking Federated Fine-Tuning of Vision-Language Models](https://arxiv.org/abs/2506.09638) | architecture |
| <img src="docs/gallery/HD06.webp" width="320" alt="StrataMem: Heterogeneous Memory Abstractions for Efficient Streaming Video Reasoning" /> | 2027 · [StrataMem: Heterogeneous Memory Abstractions for Efficient Streaming Video Reasoning](https://arxiv.org/abs/2612.18304) | framework |
| <img src="docs/gallery/HD10.webp" width="320" alt="From Correspondence to Pose: Semantic Canonical Fields for Category-Level Object Pose Estimation" /> | 2027 · [From Correspondence to Pose: Semantic Canonical Fields for Category-Level Object Pose Estimation](https://arxiv.org/abs/2612.14750) | framework |
| <img src="docs/gallery/HD28.webp" width="320" alt="Tree-Constrained Adaptive Coverage Search for Knowledge Extraction Attacks against Retrieval-Augmented Generation" /> | 2027 · [Tree-Constrained Adaptive Coverage Search for Knowledge Extraction Attacks against Retrieval-Augmented Generation](https://arxiv.org/abs/2612.00801) | taxonomy |

</details>


---

## 📐 六种图型语法

标签描述图的**视觉功能**，不是论文领域。随包的 `references/venue-atlas.md` 给出每种图型的版式骨架与配色经验。

| 图型 | 适用内容 | 版式骨架 | 本库代表 |
| :--- | :--- | :--- | :--- |
| `framework` | 方法总览、系统框架 | 左右分栏或分区卡片：输入 → 核心方法 → 输出；配图例、训练 / 推理分支与颜色编码 | F01, F03, HD06, HD08, HD09, HD10 |
| `architecture` | 模型 / 网络结构 | 编码器-解码器、模块堆叠、张量形状与数据流；强调模块内部结构 | A02, A03, HD01–HD05 |
| `pipeline` | 多阶段流程 | 3–5 个编号阶段横向或网格排布，阶段间箭头连接，每阶段含小示意与要点 | P01, P03, HD11–HD15 |
| `conceptual` | 动机、直觉、对比 | 左右对比（baseline vs ours）或「问题-方法-效果」三段，强调直觉 | A01, C01, C02, HD16–HD20 |
| `teaser` | 论文首页 teaser | 挑战 / 动机 + 核心思路 + 效果示例，2–3 个视觉块并置 | P02, S01–S03, HD21–HD25 |
| `taxonomy` | 综述、基准、分类 | 树状 / 矩阵分组，层级清晰、节点等宽、连接线规整 | T02, T03, HD26–HD30 |

**配色经验**：主色 2–3 个（如蓝=视觉/输入、橙/黄=方法模块、绿=正确/成功、红=失败/错误、紫=记忆/反馈），同一语义全图一致；面板底色低饱和（如 `#fffed8` / `#d5ecfe`），描边深色细线，正文 Arial / 宋体。

这六类既是参考图库的标签，也是[benchmark 复刻](#benchmark-复刻按图型)与[自绘原创示例](#-自绘示例统一按图型归类)的唯一分组轴；引擎另有两类不来自会议版式的图型：`stat`（数据统计图）与 `mechanism`（机制微图）。

---

## 🧰 图元与能力清单

### DSL 图元（34 种）

| 类别 | 图元 |
| :--- | :--- |
| 容器 | `zone`（虚线分区）、`banner`（自动等高） |
| 几何 | `rect`、`circle`、`dot`、`ellipse`、`poly`、`star`、`brace` |
| 流程结构 | `edge`（自动边界裁剪 + `halo`）、`path`、`block_arrow`、`vec`（向量条）、`slab`（2.5D 张量板） |
| 科学数据 | `scatter`（支持真实 CSV / JSON 绑定）、`bars`（含误差棒）、`curve`（含误差带）、`heatmap`、`radar`、`boxplot` |
| 波形 | `wave`（`frame` / `pad` / `amp_px` / `phase` / `t0` / `t1` / `steps`，SVG 与 PPTX 共用几何） |
| 流程图元 | `module`、`hop_graph`、`vec_col`、`timeline`、`bubble`、`op` |
| 三维与素材 | `box3d`（三维挤出）、`asset`、`photo` |
| 文字公式 | `text`（多行、下划线、彩色片段、`font=sans\|serif`）、`math`（离线 LaTeX 解析） |
| 工程图标 | `icon kind=db\|gpu\|server\|lock\|clock\|database\|cpu\|gear\|shield\|scale\|graph\|brain\|…`（共 29 种矢量图标） |
| 自进化原子 | `rsi_atom`（从 `registry/rsi_catalog.json` 提取校验后持久化） |
| 复用宏 | `def name [默认值]` + 缩进体 / `use name [覆盖值]`（宏体按缩进界定，`use` 可覆盖默认属性） |

### Scene 节点

`rect` · `ellipse` · `line` · `polygon` · `polyline` · `path` · `text` · `group` · `instance` · `image` · `math`，外加顶层 `boolean` 节点。

节点支持仿射 `transform`、`clip`（矩形 / 路径）、线性与径向 `gradients`、图案 `patterns`（hatch / grid / dots）、类型化参数化 `components`、兄弟节点 `position` 锚点约束、`glyphPositions` 逐字形坐标，以及 `avoidOverlap` 顺序消解重叠。

### 出版级主题

`original`（Paper）、`neurips`、`cvpr`、`nature`、`science`、`dark` 六套配色，均为色盲友好取向。字号与配色细则见 [`docs/DESIGN_THEORY.md`](docs/DESIGN_THEORY.md)。

### 自动质检 Lint

| 检查项 | 触发条件 |
| :--- | :--- |
| `越界` | 文本或公式坐标落在画布外 |
| `字号偏小` | `size × (504 / canvas.w) < 5.0 pt`（按双栏 504 pt 折算） |
| `重复 ID` | 同一 ID 出现多次 |
| `未找到数据集` | `scatter data=` 引用了未注册的数据集 |
| `悬空连线` | `edge` 引用了不存在的端点 |
| `节点重叠` | 圆点类图元包围盒相交 |
| `标签重叠` | 文本 / 公式的估计 AABB 相交 |

---

## 🤖 AI 入口：semagram-figure Skill

项目级 Skill 位于 `.workbuddy/skills/semagram-figure/`，提供从量图到交付的完整脚本链（零 npm 依赖，Node ≥ 18）：

```bash
S=.workbuddy/skills/semagram-figure/scripts

node $S/doctor.mjs        # 逐项自检运行时并给出降级提示
node $S/probe.mjs ref.png # 量图：尺寸 / 底色 / 调色板 bbox / 连通域 / 文字行 bbox（约 2 KB，0.2 s）
node $S/paper_brief.mjs --pdf paper.pdf --out out/brief.json   # PDF / idea → 紧凑 brief（标题/摘要/方法/图型/机制：sections·equations·captions·results）
node $S/refpick.mjs --brief out/brief.json --k 3               # 未给定参考图时自动选同领域顶会参考图
node $S/ref_guide.mjs --ref ref.png --brief out/brief.json --out out/ref_guide.json  # 参考图 → 设计指南（列数/面板/tones/specHints/borrow/avoid）
node bin/mechanism.mjs fig.spec.json -o fig.sema --json       # 机制 spec → 机制微图 .sema（分发包：runtime/bin/mechanism.mjs）
node $S/figure-audit.mjs fig.sema                             # 细节审计：微图数 / 类型数 / micro 占比
node $S/inspect.mjs fig.sema [--type text,math] [--grep 词] [--id 子串] [--near x,y] [--limit 80]
node $S/compile.mjs fig.sema -o out/f.svg --png out/f.png --pptx out/f.pptx --font arial
node $S/review.mjs --ref ref.png --cand out/f.png --map fig.sema --out out/diff.png
node $S/pptx-audit.mjs out/f.pptx --font arial --open   # 结构 / 字体 / OMML + PowerPoint 实测打开
node $S/verify.mjs fig.sema --ref ref.png --outdir out/check --fast --strict   # 复刻迭代
node $S/verify.mjs fig.sema --ref ref.png --outdir out/check --fast --design --strict  # 参考设计迭代（含 detail-audit）
node $S/verify.mjs fig.sema --ref ref.png --outdir out/check --font arial --open --strict  # 复刻交付
node $S/verify.mjs fig.sema --ref ref.png --outdir out/check --font arial --design --open --strict  # 参考设计交付
```

**PDF / Idea → 机制级参考设计**（已实测，详见 `references/paper-to-figure-workflow.md` 与 `references/mechanism-spec.md`）：给定参考图时 `ref_guide.mjs` 提取版式与色板语义后按参考设计；未给定参考图时由 `refpick.mjs` 从随包 45 张顶会图库（`references/venue-catalog.json` + `references/atlas/`）中按主题与图型打分选参考。非复刻图**必须走机制 spec**（`bin/mechanism.mjs`），用机制微图表达原理而不是堆文本框；`--design` 下像素复核为咨询项（参考图不嵌入交付物），并自动执行 `detail-audit`（微图 ≥ 6、类型 ≥ 3、`micro/(micro+card) ≥ 0.4`，`--strict` 下不通过即 FAIL）。复刻仍用不加 `--design` 的硬门禁。

**硬门禁**（不满足不得交付）：

1. 编译零 error，lint 告警逐条确认；
2. `pptx-audit` 返回 `valid: true`，Windows 上最终加 `--open` 用 PowerPoint COM 实测打开；
3. 有参考图必须产出 `diff.png` / `meanAbs` / `inkIoU` / `hotspots`，热点必须回到源码修，不得靠阈值放水（复刻为硬门禁；参考设计加 `--design` 后为咨询项）；
4. 非复刻图必须过 `detail-audit`（微图 ≥ 6、类型 ≥ 3、`micro/(micro+card) ≥ 0.4`），禁止 `card` / 文字块堆砌原理说明；
5. 字体只允许 Arial / Times New Roman + 宋体；
6. 公式必须是公式（原生 OMML），**禁止用 `text` 拼公式**；
7. 人工修改回工作台，不在对话里反复贴 JSON。

### 分发

```bash
npm run pack:skill
```

生成自包含 Skill 包 `dist/semagram-figure/`（约 25.2 MB，182 文件）与 `dist/semagram-figure-skill-0.0.1.zip`（约 17.4 MB），内含 `SKILL.md`、`references/`、`scripts/` 与 `runtime/`（引擎 `bin/` 含 `mechanism.mjs`、`src/`、`scripts/`、`examples/` 含 `*.spec.json`、`registry/` JSON 目录与示例引用的素材、两个单文件工作台）。接收方解压后把 `semagram-figure/` 复制到 `~/.workbuddy/skills/semagram-figure/`（**真实目录，非链接**）即可使用；`_lib.mjs` 会优先解析 `<skill>/runtime/`，脱离源仓库仍可运行 `doctor / compile / probe / inspect / review / pptx-audit / verify / paper_brief / refpick / ref_guide / figure-audit / mechanism` 与 CLI、工作台。外部运行时（Node、Chrome/Edge、ffmpeg、Python 依赖、Inkscape/LibreOffice、PowerPoint）不可随包分发，`doctor.mjs` 逐项自检并给出降级提示。

---

## 🔧 能力矩阵

| 能力 | DSL | Scene | 本地服务 | Skill |
| :--- | :---: | :---: | :---: | :---: |
| SVG / PDF / PNG 导出 | ✅ | ✅ | ✅ | ✅ |
| 原生可编辑 PPTX（零位图） | ✅ | ✅ | ✅ | ✅ |
| 公式原生 OMML | ✅ | ✅ | ✅ | ✅ |
| 出版级 Lint | ✅ | ✅ | — | ✅ |
| 仿射变换 / 裁剪 / 渐变 | 部分 | ✅ | ✅ | ✅ |
| 参数化组件与锚点约束 | — | ✅ | ✅ | ✅ |
| 正交路由（障碍物感知） | 简易 | ✅ | ✅ | ✅ |
| SVG / PDF / PPTX 导入 | — | ✅ | ✅ | ✅ |
| 布尔路径预编译 | — | ✅ | ✅ | ✅ |
| 参考图像素 diff / 热点映射 | — | ✅ | ✅ | ✅ |
| PPTX 结构审计 + PowerPoint 实测 | ✅ | ✅ | — | ✅ |
| 人工拖拽 / 差异分析 | 工作台 | 工作台 | 工作台 | — |
| 像素门禁与人工复核记录 | — | ✅ | — | ✅ |

---

## 📦 仓库结构

```text
semagram/
├── semagram.html        # 构建产物：DSL 单文件离线工作台（零 CDN）
├── semagram_scene.html        # 构建产物：Scene Studio 单文件工作台
├── src/
│   ├── core/
│   │   ├── engine.js        # 旧 DSL 编译器：自动排版、数学解析、SVG/PPTX 渲染、Lint、API
│   │   ├── scene.mjs        # Scene 编译器：组件、约束、正交路由、结构化诊断
│   │   ├── mechanism.mjs    # 机制 spec v1 → 机制微图 .sema（tokens/tensor/heatmap/bars/curve/graph/chain/merge/layers/vec/db/formula）
│   │   ├── design.mjs       # 结构化设计计划 → Scene
│   │   └── patch.mjs        # 事务性补丁应用（SHA256 前置校验）
│   └── templates/           # 两个工作台的界面壳
├── bin/                     # CLI 入口：semagram / scene / design / patch / mechanism / compose / component / rules / layers / font-metrics
├── scripts/                 # 30 个 Python 校验与导入脚本 + 18 个 Node 脚本（含基线、编辑稳定性、留出集、画廊构建）
├── examples/                # .sema + .scene.json + 机制 spec（*.spec.json）示例源文件
├── tests/                   # 11 个回归测试文件（含 fixtures）：编译器 / Scene / 生产 / 工作流 / 工具链 / 任务清单 / 迭代 / 组件 / 规则 / 分层
├── docs/
│   ├── assets/
│   │   ├── benchmark/       # 复刻图：全尺寸 SVG + README 用 WebP + index.json
│   │   ├── showcase/        # 12 张自绘原创示例
│   │   ├── detail-levels/   # 4 组 × 3 档细节（original / mech / ultra）
│   │   └── archive/         # 不再引用的主题变体（dark / nature / neurips 等）
│   ├── gallery/             # 45 张顶会主图参考缩略图 + index.json
│   ├── validation/          # 各阶段实测报告（report.json / 日志 / 对比图）
│   ├── DSL_SPEC.md          # DSL 语法速查
│   ├── SCENE_SPEC.md        # Scene JSON v1 规范
│   ├── DESIGN_THEORY.md     # 顶会 / 顶刊排版与色盲友好配色准则
│   ├── AI_DESIGN_WORKFLOW.md# AI 辅助设计工作流与提示词
│   ├── PRODUCTION_READINESS.md  # 生产就绪审计与发布门禁清单
│   └── RELEASE_READINESS.md  # 交付与验收记录
├── benchmark/               # 公开图集基准：manifest、参考锁定、候选、评审模板
├── registry/                # RSI 原子目录与元素库
├── .workbuddy/skills/semagram-figure/  # 项目级 Skill（量图 / 检视 / 复核 / 审计 / 参考设计）
├── dist/                    # npm run pack:skill 产出的自包含 Skill 包
├── .github/workflows/ci.yml # GitHub Actions CI
├── package.json
└── LICENSE                  # MIT
```

---

## 🧪 质量门禁与实测数据

发布门禁 `npm run release:gate` 是 **fail-closed** 的：任一工程命令失败、像素门禁未过、或人工复核未完成，`release_pass` 恒为 `false`，退出码为 2。完整结果在 [`docs/validation/release/report.json`](docs/validation/release/report.json)。

逐轮改动的用法、实测数据与已知限制见 [变更说明](docs/CHANGELOG.md)；评审基线、整改顺序与复现命令见 [技术评审与整改记录](docs/TECHNICAL_REVIEW.md)。

### 门禁构成

12 项工程命令（`unit`、`legacy_gallery`、`browser_standalone`、`format_parity`、`pdf_import`、`workflow`、`public_benchmark`、`drawingml_import`、`missing_marks`、`legacy_scene_parity`、`originals`、`live_originals`）全绿只是**必要条件**，此外还需满足：

- HD 组原图全部通过像素门禁；
- 公开基准 18 例全部通过像素门禁 **且** 全部完成独立人工复核（复核结果需绑定参考图与候选图的精确 SHA256）；
- 6 项能力资格认证（原始分辨率公开参考集、DSL ↔ Scene 往返、原生 PPTX 复杂特性与 PowerPoint 实测、独立设计质量、栅格参考结构恢复、跨平台可靠性）均由独立评审人签署并绑定代码指纹。

### 实测数据

以下数字取自仓库内报告文件，非估算：

| 报告 | 范围 | 结果 |
| :--- | :--- | :--- |
| [`docs/validation/release/report.json`](docs/validation/release/report.json) | 全量发布门禁 | 10/12 工程命令通过（`legacy_scene_parity` 字标、`live_originals` 工作台文案两项未过）；`release_pass: false`，剩余 12 项阻塞全部落在像素门禁、人工复核与能力资格认证 |
| [`docs/validation/originals/report.json`](docs/validation/originals/report.json) | TopConf 图集原图 | 48 份原图已锁定（HD 30 份，6 类 × 5，`missing_legacy` 为空）；已评测 **45 例**，像素通过 **34 例**；HD 组 30 例全部评测、通过 24 例；配套 PPTX 通过 34 例；未过 11 例（F03、P02、C01、T03、T01、HD06、HD08、HD09、HD10、HD24、HD27），其中 P02 / HD06 / HD10 是源 PPTX 文本已转轮廓（0 个文本对象）、C01 是整张位图，四例均因结构门禁未过；缺候选 3 例（A02 纯图片页、F02 / C03 无源 PPTX） |
| [`docs/validation/drawingml/report.json`](docs/validation/drawingml/report.json) | DrawingML 导入 | 17 例；12 例过像素门禁待人工复核，4 例未过（P02、HD02、HD24、HD27），1 例（A02 纯图片页）按设计拒绝；HD05 与 HD16 为纯矢量并通过 |
| [`docs/validation/gallery_audit.json`](docs/validation/gallery_audit.json) | 旧 DSL 画廊审计 | 32 个示例 × 4 粒度 = 128 次渲染；48 零告警、80 有告警、**0 错误**；12 例混合渲染 |
| [`docs/validation/public_benchmark/report.json`](docs/validation/public_benchmark/report.json) | 公开主图基准 | 18 例选定；**参考图 18/18 已取回并锁哈希**；15 例有候选并编译评测，**9 例过像素门禁**（A01、A03、F01、P01、P03、C02、T02、S01、S03），6 例未过（F03、P02、C01、T01、T03、S02），3 例缺候选（A02 源 PPTX 为纯图片页、F02 / C03 无源 PPTX）；人工复核 0/18 |
| [`docs/validation/benchmark_ab/palette_pass.json`](docs/validation/benchmark_ab/palette_pass.json) | 19 例配对（配准 + 密度修正后） | 像素门禁 14/19，`meanAbs 12.47 → 11.89` |
| [`docs/validation/benchmark_ab/candidate_sourcing.json`](docs/validation/benchmark_ab/candidate_sourcing.json) | 候选来源改为导入器后 | 19 例 `meanAbs 7.22`、**18/19** 过门禁，唯一未过 `HD08 14.45`（`main` 的 #8 已把该候选修到 13.84、19/19、均值 7.18，但这两份 A/B 报告尚未重跑） |

#### 指标口径（三处数字为什么不一样）

- `release/report.json` 与 `originals/report.json` 是**发布门禁口径**：按「原图全部通过 + 人工复核完成 + 6 项能力资格签署」判定，所以 `release_pass: false`、12 项阻塞。两份报告在 2026-12-23T16:30Z 同批重跑：`originals` 45 例评测 / 34 例过像素门禁（HD 30/24），`release` 工程检查 10/12。
- `benchmark_ab/*.json` 是 `meanAbs` 口径的 A/B 快照（`palette_pass` 14/19、`candidate_sourcing` 18/19、均值 7.22），仓库里没有生成脚本，尚未随本轮重跑；它们与 `originals` 的 SSIM / IoU / MAE 口径不可混读。
- `public_benchmark/report.json` 的 18 例参考图已取回并锁哈希（`references_locked: 18`），15 例有候选、9 例过门禁；缺的 3 例里 A02 的源 PPTX 是纯图片页（导入器按设计拒绝），F02 / C03 没有源 PPTX。它的 `mode` 现在按候选实际内容判定（DrawingML 转换且含位图的按 `mixed` 阈值），与 `benchmark_originals.py` 同一规则。

### 工程约定

| 场景 | 规范 |
| :--- | :--- |
| 英文正文 | Arial（默认）；IEEE 等用 `--font times` → Times New Roman |
| 中文 | 宋体（PPTX 内写 `<a:ea typeface="宋体"/>`） |
| 公式 | Cambria Math（原生 OMML）；**禁止用 `text` 拼公式** |
| PPTX 包结构 | 必须含 `slideMaster` / `slideLayout` / `theme` / `presProps` / `viewProps` / `tableStyles`；缺失会触发 PowerPoint **13010「文档打开失败」**，已修复并有回归测试锁定 |
| PPTX 文本框 | `wrap="none"` 且零内边距，避免标签在 Office 里折行 |
| 引擎改动后 | 必须 `npm run build`（CLI 读取 `semagram.html`）并跑 `npm test` |

> **口径说明**：像素门禁通过 ≠ 科学语义正确。灰度、IoU 等指标只反映渲染相似度，公式、标注、图拓扑是否忠于原文，必须由人工复核确认。所有阻塞项在报告中逐条列出，不做包装。

---

### 栅格分层原子化：vectorize

`npm run vectorize -- input.png -o scene.json [--colors 12] [--tolerance 0.9] [--min-area 6] [--max-nodes 600]`。管线：合成白底 → **抗锯齿感知调色板**（可选平坦色板：只取拥有平坦像素的颜色，自动与中位切分比较「重建相似度×可覆盖比例」择优）→ 逐颜色连通域 → **形状识别**（实心矩形→`rect`、椭圆→`ellipse`，其余走亚像素轮廓追踪 + RDP 简化 → `path`）→ **按面积降序 z-order 叠放**。
输出元数据含 `stats`：`atoms / coverage / small_atom_ratio / max_atom_share / shapes / capped / gate`。`gate=false` 表示被节点预算截断或覆盖不足。
`npm run import:pptx -- slide.pptx --vectorize-images -o scene.json`：嵌入图片逐张矢量化，`stats.gate` 通过才替换为原子组，未通过自动回退保留原图片节点。
`npm run test:vectorize`：合成图形回归（rect/ellipse 识别、SSIM ≥0.93、覆盖率 1.0、确定性）。

## ⚠️ 已知边界

诚实列出当前**不成立**的能力，避免误用：

- **不是**自动矢量化系统。没有内置 LLM、PDF 理解、OCR 或 image-to-scene 模型；参考重建靠量图 + 人工/AI 编排。
- **不是**完整的自然语言设计系统。`docs/AI_DESIGN_WORKFLOW.md` 中的提示词是设计规范，不是已实现的自动化 agent。
- **没有**全局约束求解器、自动换行、任意组的内在尺寸推导，也没有全局连线交叉最小化与标签碰撞求解。
- **不承诺**像素门禁通过即科学正确。语义正确性必须人工复核，报告中的 `human_review` 字段如实区分。
- Scene 导入只覆盖子集：显式 RGB、矩形、线段、自由曲线、分组、单段居中文字与嵌入 PNG/JPEG。纯图片页、外链、主题样式与复杂效果会被**明确拒绝**而非静默降级。母版图形不参与导入，字体基线与虚线为近似值，连接线保留几何但不自动重连。
- 图案填充（hatch / grid / dots）与复杂渐变、蒙版、裁剪在原生 PPTX 中仍受限制。
- 公开图集原图的**再分发权需独立核实**；仓库内的图集素材供本地研究使用。
- 本引擎尚未完成完整的安全审计与模糊测试。仅导入可信文件；SVG / PDF / PPTX 导入器的拒绝路径有回归覆盖，但不构成对抗性安全认证。

---

<a id="figure-roadmap"></a>

## TODO · 复杂科研图绘制路线图

参阅 [技术评审与整改记录](docs/TECHNICAL_REVIEW.md)，其中列出评审基线、各项验收条件、回归命令和未解决风险。

> **复核基线（2026-12-23，`main` = `3effcb8`）**：下面的待办只保留在本仓库里能复现的条目，每条附现状证据。复核结论：外部评审报告的判断基本成立（复刻管线可用、无原图自由生成未达标、指标事实源存在分歧），但**两处需要更正**——① `registry/rsi_elements.json` 现有 **6** 个原子而非 8 个；② 「`innerHTML`/`document.write` 局部 XSS」未能复现：用 `<script>`、引号断开属性、`<img onerror>` 三类载荷测过，文字与属性值都被 `esc()` 转义、引号无法长出新的属性，真正需要盯的是**导入器（SVG / PDF / PPTX）与 `registry` 资产里原样注入的 `svg_template`**。

### 待办清单（P0–P2，绑定 L1 / L2 / L3）

| 编号 | 任务 | 绑定层 | 最小可行增量 | 验收（DoD） | 现状证据 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **P0-1** | 统一指标口径与事实源 | 基线 | 同一时间戳重跑 `npm run release:gate` 与 `npm run benchmark:originals`，刷新 `release` / `originals` / `candidate_sourcing` 三份报告；README 只引用最新报告；同步 `R-0001` 状态 | 三份报告同一时间戳；README 数字与报告逐项一致；`rules.json` 状态与 README 表述一致 | 2026-12-23T16:30Z 同批重跑了 `release:gate`、`benchmark:originals` 与 `public_benchmark`：`release` 工程检查 **10/12**（`legacy_scene_parity` 字标、`live_originals` 工作台文案两项未过），`release_pass` 仍为 false（12 项资质阻塞，全部要求人工复核）；`originals` 锁定 48 例、评测 **45 例**、**34 例**过像素门禁（HD 30/24）；`public_benchmark` 参考图 18/18 落盘、评测 15 例、9 例过门禁。README 与画廊数字只引用这份最新报告（由 `npm run gallery:benchmark` 生成）。**仍未闭合**：`palette_pass` / `candidate_sourcing` 是 2026-12-23 早间的 A/B 快照（18/19、HD08 14.45），仓库里没有生成脚本，需按 `benchmark_ab` 的流程人工重跑才能凑齐「三份报告同一时间戳」。`rules.json` R-0001 为 `adopted`（#12 以引擎 `a0e1fa00` 重新验证并签署）。 |
| **P0-2** | CI 补齐与仓库瘦身 | L1 | 已接入 `verify:layers`（并断言报告不过期）、`baseline check`、`test:scene-omml`、`verify:bridge`、`test:vectorize`、`edit-stability`、`pack:skill`，`release:gate` 以非阻塞 job 上报；两个单文件工作台已改为构建产物（`.gitignore` 忽略 + CI 上传 `workbench` artifact）。剩余 `benchmark:originals`、`bench:ab`、`bench:ab:office`、`test:drawingml`、`baseline freeze` 需要不可分发的原图或 Office，留在本地 | 除依赖原图/Office 的脚本外都有 CI run；工作区少 11.4 MiB，GitHub 语言占比回归真实 | 已完成：三个 job，`ci.yml` 头部注明留在本地的脚本与原因；`semagram.html` / `semagram_scene.html` 不再入库（`.git` pack 仍含历史 blob，132.8 MiB，未重写历史） |
| **P0-3** | 复刻收口：缺失原图与人工复核 | L1 | 取回 `F02` / `C03` / `T01` 原图（#15 已为三例锁定缩略图源与 `image_url`），重跑 19 例；把公开基准 18 例的参考图真正落盘（现在 `references_present: 0`） | 45/45 原图齐；`public_benchmark` 不再出现「参考图 0 份」；像素与人评数字不再互相矛盾 | 2026-12-23 已用 `npm run gallery:originals` 取回并锁定 48 例原图（`missing_legacy` 为空），`benchmark:originals` 重跑后为 45 例评测 / 34 例过像素门禁（HD 30/24）；`public_benchmark` 的 18 例参考图已落盘并锁哈希（`references_locked: 18`），用导入器补齐 6 例候选（F03、P03、C02、T02、S02、S03）后 15 例评测 / 9 例过门禁；仍缺：A02 源 PPTX 为纯图片页、F02 / C03 无源 PPTX，`human_reviewed 0/18` |
| **P1-1** | 原子弹性契约 | L2 | 给 `registry/rsi_elements.json` 的每个原子补可选 `ports` / `slots` / 最小缩放；`engine.js` 的自定义图元从整体 `scale(w/dw, h/dh)` 改为按契约排布 | 高频原子在 0.5× / 2× / 超长标签下无畸变；描边与圆角 token 违规为 0 | 现 6 个原子（`researcher_checklist`、`robots_pipeline`、`testing_robots`、`judge_robot_report`、`model_logos_strip`、`modality_icons_strip`），`engine.js` 只做整体缩放 |
| **P1-2** | 构图规划、路由与 L1 几何报告 | L1 + L2 | `design.mjs` 增加动态宽高、主/支路权重与 `panel` / `cluster` 分组；`scene.mjs` 补边标签避障与总线式布线；新增 L1 报告生成器 | 80 模块零文字溢出；交叉数降 ≥20%；支持 2 层嵌套；WCAG 对比度与留白达标 | `design.mjs` 5 类 role（input / method / output / loss / data）+ 固定 `bw=176, gx=26, gy=14`，上限 80 模块 / 160 流；`scene.mjs` 有 Dijkstra 正交路由与端口，但无标签避障、无总线合并；**尚无任何 L1 几何报告** |
| **P1-3** | PPTX 导出兼容 | L2 | 旋转线性渐变做近似或在受控条件下光栅回退；`clip-path` 提供几何裁剪 | `test:drawingml` 覆盖渐变与裁剪；硬抛 `ValueError` 的用例减半 | `export_pptx.py`（332 行）L286 直接拒绝 `clip-path` / `mask` / `filter`，L53–54 只接受全跨度轴对齐线性渐变，L25 拒绝图案填充 |
| **P2-1** | 无原图生成的审校闭环 | L3 | 固定 prompt 的 VLM 四维 rubric（叙事动线 / 主次层次 / 信息密度 / 出版规范感）+ 先在公开基准抽 5–10 例做双盲成对比较（对顶刊标杆），记录首版 Elo | 人工评审 ≥10/18；有可复跑的 Pairwise Win Rate / Elo 基线 | `release/report.json` 阻塞项含「Independent paper/Idea-only design quality and semantic fidelity not qualified」；`human_reviewed 0/18` |

### 三层指标（L1 / L2 / L3）

- **L1 · 可计算硬门禁**（每次编译、零人工、可直接阻断回归）：节点重叠数 0、连线交叉数、边标签遮挡率、留白率、网格对齐偏差、字号层级单调性、前景/背景 WCAG 对比度、主色数收敛度、色盲安全（不靠红绿单通道区分）。现状：只有墨迹代理指标（`meanAbs` / `inkIoU`）与若干 lint 警告，这组几何与排版报告尚未实现——由 P1-2 交付。
- **L2 · 生成后审校**（矢量一致性，辅助预警）：描边粗细层级、圆角半径、箭头样式与尺寸是否收敛到同一套 token；间距与留白的韵律是否均衡。NIMA / LAION Aesthetic / Q-Align 一类无参考美学模型偏向自然图像光影，对科学矢量图的严谨度区分度有限，只作异常预警，不作裁决。
- **L3 · 发布回归**（出版级高级感，里程碑用）：固定 prompt 与版本的 VLM-as-a-Judge 四维 rubric，加小样本双盲成对比较，用 **Pairwise Win Rate / Elo** 作为长期北极星，而不是单次绝对分。

以下 P0–P2 是**已完成**的历史记录（任务 DAG、并行实测、RSI 组件与规则登记），保留用于追溯；与上表编号无关。

现有 [rsi.mjs](skills/semagram-figure/scripts/rsi.mjs) 支持两个工作进程并行验证整图候选，并比较全图与 4 × 3 分区误差。[verify.mjs](skills/semagram-figure/scripts/verify.mjs) 提供 `--release` 交付检查。以下待办聚焦**同一张复杂图的并行绘制**及后续质量改进。本文的任务 DAG 描述执行依赖，与画布上的 `dag` 布局图元用途不同。

### 已完成 · 任务执行规范与质量基线（原 P0）

单轮绘制采用有向无环图（DAG）表达依赖。调度器只派发上游已通过的任务。外层状态机负责返修、回退和终止，每次返修创建新一轮，保留上一轮产物。

```mermaid
flowchart LR
  A[复刻量图或原创机制分析] --> B[冻结画布、样式与接口]
  B --> C[模块甲]
  B --> D[模块乙]
  B --> E[独立图片与组件]
  C --> F[合成与跨区布线]
  D --> F
  E --> F
  F --> G[全图与局部检查]
  F --> H[导出与可编辑性检查]
  G --> I[科学语义与缩印复核]
  H --> I
```

- [ ] **定义任务清单**。为每个节点声明 `id`、`dependsOn`、输入版本、输出路径、负责区域、端口、层序、资源预算与验收条件。启动前拒绝环、缺失依赖、重复 ID 和输出冲突。
- [ ] **固化复刻基线**。记录独立原图、原始尺寸、色板、字体度量、公式、关键端点及遮挡顺序。按原尺寸检查 `meanAbs ≤ 14`、`inkIoU ≥ 0.45`，另核对关键区域和标注。单独披露自定义阈值与未通过项。
- [ ] **按编辑动作拆层**。文字、公式、节点、边和矩阵单元用原生对象，重复结构参数化成组。只需整体替换的插画优先保留独立 SVG，照片、噪声和实验像素场保留位图。检测框、标尺、引线与标签独立覆盖，标记无法恢复的遮挡内容。
- [ ] **建立真实回归样例**。用 [land_replica](examples/land_replica/) 分离照片中的检测框与双图分隔线，复查字体和网格。验证改单个公式、移动一组、替换一张照片时其余内容保持稳定。

### 已完成 · 并行绘制与收益实测（原 P1）

- [x] **实现有界调度**。按就绪队列分派独立片段，允许本地进程或多个绘制智能体执行。限制并发、超时和重试次数，上游失败时阻断依赖分支，保留独立任务成果。`bin/compose.mjs` 已实现依赖排序、环检测、超时、重试、失败隔离与缓存。
- [x] **实现确定性合成**。共享坐标系、字体、线宽和端口，分配独立 ID 前缀及写入目录。按层序合并，由合成任务统一布线，检查接缝、错位、遮挡、图例和断连。打乱任务完成顺序后渲染结果应一致。片段资源在编译前内联，跨区连线留在合成阶段。
- [x] **支持增量返修**。按输入、样式、依赖及引擎版本计算缓存键。仅重算变化节点和受影响的下游，合成后始终重跑全图验收。缓存键含引擎指纹与依赖键。
- [x] **实测并行收益**。结论与直觉相反，已实测并写入 [技术评审](docs/TECHNICAL_REVIEW.md)：整图编译约 20 ms，worker 启动约 125 ms，Land 拆 10 片段后串行中位 65 ms，2 路 118 ms、4 路 109 ms，**并行反而慢 0.55–0.6 倍**，且输出与串行逐字节一致。分治的价值在多智能体分工与局部返修，不在墙钟时间，因此默认 `jobs=1`。

### 已完成 · 原创设计与递归自我改进（原 P2，仍有未勾选项）

- [ ] **探索模板外构图**。从科学命题、因果关系与读图顺序推导至少两种拓扑不同的候选。按机制能否准确读回、视觉层级、交叉线、信息密度、缩印可读性和原创性评审，保留取舍依据。
- [x] **积累可复用组件**。`bin/component.mjs` 从已验收图稿按 `ids` / `pptx_group` / 区域抽取原生对象组，坐标归一化并声明参数（文本 / 颜色 / `scale`）、端口与编辑边界；`test` 对 default、0.5×、2×、超长标签四类实例逐个编译、渲染 PNG、导出原生 PPTX，溢出如实记为 `overflow` 而不是静默裁切。`registry/components/` 现有 `pipeline-stage`（136×54，单 badge）与 `service-stack`（494×126，11 原子）两个组件，由 `npm test` 全量复测。规范见 [组件规范](docs/COMPONENT_SPEC.md)。
- [x] **像素门禁先对齐内容，再对齐密度**。`review.mjs` 原来按画布框把候选拟合进原图，而论文原图自带白边（A03 的墨迹从 x=43 才开始，候选从 x=4 开始），整幅内容被错位 30–40 px，测出的 37.7 里有大半是配准误差——按**墨迹包围盒**配准后同一张图是 13.9。现在拟合分两步：画布框近似等比缩放居中，再用墨迹包围盒做近似等比（宽高比偏差 >8% 直接拒绝，不硬拉）平移对齐，参数写进 `candidateFit.ink`，`--no-ink-fit` 可退回旧行为。同时 `compile.mjs --scale` 让候选按**原图像素密度**渲染：候选画布只有原图一半大时，把 2× 向量渲染和把它放大到原图比较不是一回事（A01 14.36 → 8.38）。这两条一起让 A01（10.96）与 A03（13.72）回到门禁内——那是之前被度量误判的合格复刻。
- [x] **候选来自导入器，不是手绘**。benchmark 里 19 个候选有 7 个是手绘的（A01、A03、C01、F01、S01、T01、T03）。把每份源 PPTX 用 `scripts/import_pptx.py` 重新导入并和手绘版逐例对比后，四例的导入版远好于手绘版：`F01` 26.88→**5.66**、`S01` 37.46→**7.62**、`C01` 19.18→**3.65**、`A03` 13.72→**10.95**——也就是说之前的门禁在量我的重画，不是量引擎。四例已换用导入版（`HD08`/`HD17`/`T03` 保留原候选，导入版更差）；逐例对照见 [candidate_sourcing.json](docs/validation/benchmark_ab/candidate_sourcing.json)。配准同时支持放大与裁剪（此前画框被放大时 `pad` 失败、配准被静默跳过），修正后 19 例平均 `meanAbs` **7.22**，**18/19 过门禁**，唯一未过的是 `HD08` 14.45（见下一条）。
- [x] **缺失字体的替身链**。Office 用内部字体名导出（`Aptos`、`PalatinoLTPro`、`Calisto`、`CMBX10`、`MicrosoftYaHei`），这些名字在本机常常没有，浏览器就回退到一个宽度不同的字面，字号一错、整段文字就挪位。渲染层现在给每类字面配「度量兼容替身链」（`Aptos → Calibri → Carlito`、`CMBX10 → Times New Roman → Liberation Serif` 等），并把 LaTeX 的 `CMBX/CMR/CMSS+数字` 归到 `Latin Modern Roman` 再走衬线替身。显式别名必须无条件生效、衬线链的兜底也必须是 `serif`——修正这两点后 `HD16` 4.63 → **1.55**、`HD17` 10.12 → **8.83**。`HD27` 的 15.82 → **9.90** 同样全部来自这一条，一个字都没改候选。
- [x] **配色实测提案**。`iterate.mjs --propose palette`（Scene 输入）：按填充色与描边色分组，用候选渲染的像素位置在参考图上取样，得到每组颜色应该是什么，一组颜色作为一次裁决。两条守卫：把原本有墨迹的图元改成接近白色会直接拒绝并提示「这是位置问题，交给 `--propose align`」——变白是删除内容，不是改色。取样有全局分组与按图元局部两种口径：局部口径用元素框只统计该图元实际覆盖的像素（避免「本该淡蓝的面板」被整幅真白投票淹没），文字则按框内参考墨迹取色，因此「用背景色画的标签」也能被发现。配色改色调而非结构，因此该路径不以墨迹代理指标否决，改判整图 `meanAbs` 降幅与分区平衡，但墨迹重叠掉超过 0.03 仍拒绝。修正度量后重跑：19 例配对 `meanAbs 12.47 → 11.89`，5 例改善、0 例退化（`F01` 29.11→26.88、`C01` 21.61→19.18、`S01` 40.45→37.46、`HD08` 14.71→14.31、`HD17` 13.07→10.12）。先前一版（14.36→13.88）是在旧的画布框配准下算的，已作废并留痕；同一次里把 HD13 标题改成白色「提分」的做法也被守卫挡下。逐例数据见 [palette_pass.json](docs/validation/benchmark_ab/palette_pass.json)。
- [x] **HD08 的配色修复**。`HD08` 是最后一个在门禁外的案例（14.45 / inkIoU 0.61），残差里 41% 落在两边都着色的区域，而背景类里最大一块是「原图米色、候选纯白」的 49,580 像素——不是缺结构，是五个填充值错了：转写面板里两个 chip 画成纯白、语料胶囊的填充与描边各浅两档、临床推理面板与它两行共用一个谁都不属于的蓝。五个值全部取自原图采样，几何与文字未动。`HD08` 14.45 → **13.84**，19 例平均 `meanAbs` **7.22 → 7.18**，19/19 在 `meanAbs` 门禁内（这是 `#8` 后引擎侧的即时测量，`candidate_sourcing.json` 里留存的仍是修复前那一轮 18/19 的记录；另一套 SSIM / IoU / MAE 口径见 [质量门禁](#-质量门禁与实测数据)）。同期试过的全局文字基线平移与全局描边加深／加粗均无净收益，已放弃并记录。`docs/validation/benchmark_ab/svg_ab.json` 与 `office_ab.json` 是旧画布框配准下的历史快照（14.79 / 12-19、21.92 / 2-4），不代表当前结论。
- [x] **剩余差距的分类**。`scripts/residual_decompose.mjs` 把每个候选的误差按类型拆开：缺墨（原图有、候选没画）、多墨、墨内色调、底色、细微明暗。那一轮 6 例未过门禁的构成很清楚（此后导入器候选与 HD08 修正已让 19 例全部进门槛，这条记录保留为方法示例）：`S01` 65% 是缺墨（复刻根本没画那些内容，引擎无从补），`F01` 28% 缺墨 / 42% 墨内色调，`HD27` 29% 多墨 / 20% 缺墨，`HD08` 41% 墨内色调（描边色提案无收益，差距在描边粗细与节点几何），下一批能真正降差距的工作是内容补齐与这几处结构性缺陷，而不是继续调色。
- [x] **字体族解析**。`import_pptx.py` 写的是 Office 的内部字体名 `LiberationSerif`（无空格），浏览器解析不到这个名字，回退到一个宽约 22% 的衬线体，于是「刚好塞进占位框」的标题直接溢出画布——HD13 的 `meanAbs` 10、`inkIoU` 0.28 就是这么来的。渲染层现在恢复带空格的真实族名并为每个栈补上通用兜底（`Liberation Serif, serif`），HD13 变成 `meanAbs 3.09 / inkIoU 0.73` 直接过门禁，`SimSun`、`Calibri Light` 这类名字保持原样。加上配准与密度两条，当时 19 例在门禁内 14 例（原记录 13 例），仍失败 5 例：C01、F01、HD08、HD27、S01——这一批随后由候选来源、配准与配色三项修复全部带入门禁内。
- [x] **闭合图稿迭代流程**。`skills/semagram-figure/scripts/iterate.mjs` 每轮只应用一条假设（位移 / 设属性 / 文字替换 / 新增缺失对象，或 `--propose align` 的量图提案），重渲染后由整图门禁裁决：无整图收益、墨迹重叠下降、差异墨迹增加或任一分区退化即回滚，并把原因、假设、前后 `meanAbs/inkIoU/diffInk` 写进 `report.json`。轮次/渲染预算用尽即停，输出残余热点（映射到行号/ID）与 `best.*`。受控夹具（参考图取该图自身渲染，只验证机制）：注入 10 处偏移后 `meanAbs 0.79 → 0.15`，7 条提案全部被门禁接受；真正对外的泛化证据来自 benchmark 留出集（见下方「验证跨图改进」），同时修复了 `align.mjs` 三处定位缺陷（见技术评审第六轮）。原创图仍由人工判断科学性与设计质量。
- [x] **验证跨图改进**。`bin/rules.mjs` + `registry/rules.json` 已实现版本化登记：规则以 `proposed` 入库，`validate` 在留出图稿上跑检查脚本、记录逐图前后指标与反例，`adopt` 必须由具名人工签署且证据须与当前引擎和检查脚本摘要一致（否则判为过期），`rollback` 只退役不删除。首个规则 R-0001（位移提案的坐标换算与整图门禁）的留出材料是 **benchmark 候选图对 `benchmark/originals` 原图**（`F01` 33.30→33.29、`S01` 39.10→38.68，`HD05`/`HD16` 的提案被门禁全数拒绝），2/4 改善、0 退化；原图由 `npm run gallery:originals` 取回并记录 SHA256，不入库。由 Alleyf 于 2026-12-23 签署采纳，证据绑定当轮引擎摘要与检查脚本摘要，变任意一项即需重新验证；`src/core/scene.mjs` 的审计改动后摘要变为 `a0e1fa00`，已重跑 `validate`（2/4 改善、0 退化）并由 Alleyf 重新签署；更早两版（自身渲染、缩略图）证据均已撤回并留痕。

---

## 📌 引用

如果 Semagram 对你的论文或工程项目有帮助，欢迎引用：

```bibtex
@software{semagram,
  title   = {Semagram: Local-First Editable Vector Engine for Scientific and Engineering Diagrams},
  version = {0.0.1},
  license = {MIT}
}
```

---

## 🙏 致谢

Semagram 的参考图集与版式研究，离不开公开的顶会论文与开源社区。

- 参考图集 `docs/gallery/`（45 张 NeurIPS / ICML / ICLR / ACL / AAAI / CVPR 主图）与「视觉模式」的组织方式，借鉴并致敬 [topconf-paper-figure-gallery](https://github.com/qwdwqfwq/topconf-paper-figure-gallery) —— 一个持续收集顶会论文主图的开源项目；参考图仅用于版式、配色与信息层级的参考设计，版权归原作者与会议所有。
- 复刻案例中的 TransFIR、AdaTKG、INSPIRE、zrLLM、MER-TKGR 等图均来自公开论文，复刻仅为演示引擎的语义表达能力，不声明对原图的任何权利。
- 全部运行时依赖为零；本仓库的字体、排版与导出规范参考了出版业与 OOXML 公开标准。

## 📄 许可与版权

- **代码与文档**：基于 [MIT License](LICENSE) 开源，可自由用于学术论文、开源文档与商业项目。
- **参考图**（`docs/gallery/`、`benchmark/originals/`）：版权归原作者与会议所有，仅作版式、配色与信息层级的参考设计，**不得嵌入交付物**。ICLR / ICML(PMLR) / NeurIPS / CVPR(CVF) / ACL 正式出版论文多为 CC BY 4.0；AAAI 论文为 fair-use 学术参考。公开复用前请自行核对原论文与第三方素材许可。

---

## 🤝 参与贡献

```bash
git clone <your-repo-url>
cd semagram
npm run build && npm test
```

修改引擎后请务必执行 `npm run build`（CLI 读取构建产物）并跑通 `npm test`。新增 `.sema` 或 `.scene.json` 示例请确保编译零 error、lint 告警逐条确认。贡献新的复刻示例、图型模板或 RSI 原子，欢迎提交 PR。
