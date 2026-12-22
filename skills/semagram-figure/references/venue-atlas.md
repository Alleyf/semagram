# 顶会顶刊参考图库（Venue Reference Atlas）

`venue-catalog.json` + `atlas/*.webp` 随 Skill 分发：45 张来自 NeurIPS / ICML / ICLR / ACL / AAAI / CVPR 的论文主图缩略图与元数据（标题、会议、年份、图型、主题标签、原图链接）。完整仓库另有 `benchmark/originals/<ID>.jpg` 原图用于像素级复核。

## 使用边界

- **只做参考设计（reference-guided design）**：借用参考图的版式骨架、信息层级、配色语义与图例写法，不把参考图或其裁切件嵌入交付物。
- 原图版权归原作者与会议所有；如需公开复用，请自行核对原论文与第三方素材许可。
- 参考图与原图只用于 `probe` / 目视分析 / `review --design` 咨询性对照，不进入 SVG/PPTX/PDF 导出。

## 六种图型与版式语法

| 图型 | 适用内容 | 版式骨架 | 典型参考 |
|---|---|---|---|
| `framework` | 方法总览、系统框架 | 左右分栏或分区卡片：输入 → 核心方法 → 输出；配图例、训练/推理分支与颜色编码 | F01, F03, HD06, HD08, HD09, HD10 |
| `architecture` | 模型/网络结构 | 编码器-解码器、模块堆叠、张量形状与数据流；强调模块内部结构 | A02, A03, HD01–HD05 |
| `pipeline` | 多阶段流程 | 3–5 个编号阶段横向或网格排布，阶段间箭头连接，每阶段含小示意与要点 | P01, P03, HD11–HD15 |
| `conceptual` | 动机、直觉、对比 | 左右对比（baseline vs ours）或“问题-方法-效果”三段，强调直觉 | A01, C01, C02, HD16–HD20 |
| `teaser` | 论文首页 teaser | 挑战/动机 + 核心思路 + 效果示例，2–3 个视觉块并置 | P02, S01–S03, HD21–HD25 |
| `taxonomy` | 综述、基准、分类 | 树状/矩阵分组，层级清晰、节点等宽、连接线规整 | T02, T03, HD26–HD30 |

版式与品味的硬规则（三带骨架、输入并入段内、历史图倾斜堆叠快照、反面清单）见 `references/design-taste.md`，范例为 `examples/mer_tkgr_arch.sema`。

配色经验：主色 2–3 个（如蓝=视觉/输入、橙/黄=方法模块、绿=正确/成功、红=失败/错误、紫=记忆/反馈），同一语义全图一致；面板底色低饱和（如 `#fffed8` / `#d5ecfe`），描边深色细线，正文 Arial / 宋体。

## 自动选择：`refpick.mjs`

```bash
S=.workbuddy/skills/semagram-figure/scripts
node $S/refpick.mjs --brief brief.json --k 3 --json
node $S/refpick.mjs --pdf paper.pdf --k 3
node $S/refpick.mjs --text "idea description ..." --k 3
```

打分 = 标题/关键词/摘要词项 IDF 匹配 + 图型匹配加分 + 少量年份偏好；输出 `id / venue / year / pattern / matched / reasons / preview / image / paper / pdf / designGuide`。`preview` 为随包缩略图，`image` 仅在完整仓库中存在。

## 何时补充在线检索

本地 45 张图库覆盖常见 CS 顶会主图图型；若主题明显超出图库（如临床/生物/物理专刊），在 `refpick` 给出候选后，可再用网络检索该领域近 2 年顶刊/顶会 Figure 1 或框架图作为补充，并遵循同样的“只参考版式、不嵌入原图”规则。

## 图库清单（45）

| ID | 会议/年份 | 图型 | 标题 |
|---|---|---|---|
| A01 | ACL 2023 | conceptual | C on FEDE : Contrastive Feature Decomposition for Multimodal Sentiment Analysi |
| A02 | NeurIPS 2024 | architecture | How to Continually Adapt Text-to-Image Diffusion Models for Flexible Customiza |
| A03 | ACL 2023 | architecture | Prosody- TTS : Improving Prosody with Masked Autoencoder and Conditional Diffu |
| F01 | NeurIPS 2024 | framework | Agent Planning with World Knowledge Model |
| F03 | ICLR 2025 | framework | MMed-RAG: Versatile Multimodal RAG System for Medical Vision Language Models |
| P01 | NeurIPS 2024 | pipeline | DiffuPac: Contextual Mimicry in Adversarial Packets Generation via Diffusion M |
| P02 | ACL 2026 | teaser | Assessing Y -Axis Influence: Bias in Multimodal Language Models on Chart-to-Ta |
| P03 | NeurIPS 2025 | pipeline | Track, Inpaint, Resplat: Subject-driven 3D and 4D Generation with Progressive  |
| C01 | ACL 2026 | conceptual | ARM 2: Adaptive Reasoning Model with Vision Understanding and Executable Code |
| C02 | ICML 2024 | conceptual | DiffAug: Enhance Unsupervised Contrastive Learning with Domain-Knowledge-Free  |
| T02 | NeurIPS 2024 | taxonomy | A survey and benchmark of high-dimensional Bayesian optimization of discrete s |
| T03 | ACL 2025 | taxonomy | CRAB : Cross-environment Agent Benchmark for Multimodal Language Model Agents |
| S01 | ICML 2025 | teaser | Locate-then-edit for Multi-hop Factual Recall under Knowledge Editing |
| S02 | NeurIPS 2024 | teaser | Task Me Anything |
| S03 | ICML 2025 | teaser | M2PDE: Compositional Generative Multiphysics and Multi-component PDE Simulatio |
| HD01 | NeurIPS 2026 | architecture | CanViT: Toward Active-Vision Foundation Models |
| HD02 | NeurIPS 2026 | architecture | Scene-Adaptive VLA: Efficient Autonomous Driving via Dynamic Layer Routing |
| HD03 | NeurIPS 2026 | architecture | Squeezing Capacity from Multimodal Large Language Models for Subject-driven Ge |
| HD04 | AAAI 2027 | architecture | FedVLMBench: Benchmarking Federated Fine-Tuning of Vision-Language Models |
| HD05 | ICML 2024 | architecture | NaturalSpeech 3: Zero-Shot Speech Synthesis with Factorized Codec and Diffusio |
| HD06 | AAAI 2027 | framework | StrataMem: Heterogeneous Memory Abstractions for Efficient Streaming Video Rea |
| HD07 | ICLR 2027 | framework | Depth-to-RGB: Repurposing a Frozen Depth Estimator for Geometry-Guided Composi |
| HD08 | ICLR 2027 | framework | ClinTRACE: Benchmarking Clinical Reasoning as Evidence Accumulates |
| HD09 | NeurIPS 2026 | framework | When Integral Meets Decomposition: A Signal-Level Self-Supervised Feature Deco |
| HD10 | AAAI 2027 | framework | From Correspondence to Pose: Semantic Canonical Fields for Category-Level Obje |
| HD11 | NeurIPS 2026 | pipeline | OpenSearch-VL: An Open Recipe for Frontier Multimodal Search Agents |
| HD12 | NeurIPS 2026 | pipeline | Which Tokens to Merge? Diffusion Dynamics for Efficient Image Generation |
| HD13 | ICLR 2027 | pipeline | SkillFM: Generating Skills for LLM Agents via Latent Flow Matching |
| HD14 | NeurIPS 2026 | pipeline | Register Anything Model for Generalizable and Robust Point Cloud Registration |
| HD15 | ACL 2024 | pipeline | Do LVLM s Understand Charts? Analyzing and Correcting Factual Errors in Chart  |
| HD16 | ICML 2026 | conceptual | Uncovering the Latent Potential of Deep Intermediate Representations |
| HD17 | ICLR 2027 | conceptual | DuplexOmni: Real-Time Listening, Seeing, Thinking, and Speaking for Full-Duple |
| HD18 | NeurIPS 2026 | conceptual | Thinking in Pictures: A Systematic Benchmark for Reasoning-driven Image Genera |
| HD19 | NeurIPS 2026 | conceptual | VLA-REPLICA: A Low-Cost, Reproducible Benchmark for Real-World Evaluation of V |
| HD20 | ICLR 2027 | conceptual | Act First, Reason Later: Accelerating On-Policy Distillation for Multi-Turn Ag |
| HD21 | ICLR 2023 | teaser | DreamFusion: Text-to-3D using 2D Diffusion |
| HD22 | AAAI 2026 | teaser | Rethinking Direct Preference Optimization in Diffusion Models |
| HD23 | CVPR 2025 | teaser | Compass Control: Multi Object Orientation Control for Text-to-Image Generation |
| HD24 | ICML 2026 | teaser | Efficient Numeracy in Language Models through Single-Token Number Encodings |
| HD25 | ICLR 2025 | teaser | GenEx: Generating an Explorable World |
| HD26 | NeurIPS 2025 | taxonomy | PolyMath: Evaluating Mathematical Reasoning in Multilingual Contexts |
| HD27 | ICLR 2027 | taxonomy | BioDyad: Synchronize Biomedical Discovery and Machine Learning Engineering |
| HD28 | AAAI 2027 | taxonomy | Tree-Constrained Adaptive Coverage Search for Knowledge Extraction Attacks aga |
| HD29 | ICLR 2027 | taxonomy | UniG2U-Bench: Do Unified Models Advance Multimodal Understanding? |
| HD30 | ICLR 2027 | taxonomy | RobotEQ-Video: A Video-Centric Benchmark for Social Proactive Intelligence wit |
