#!/usr/bin/env python3
"""Generates genuinely redesigned viewpoints (② Mechanism Deep-Dive & ③ Publication Ultra)
for TransFIR, AdaTKG, INSPIRE, and zrLLM using Semagram v7.7 primitives & RSI atoms."""
from pathlib import Path

ex = Path("examples")

# ==================== GROUP 1: TransFIR (ICLR 2026) ====================
# View ②: Mechanism Deep-Dive — VQ Codebook + Transformer In-Context Flow
(ex / "transfir_mech.sema").write_text("""# TransFIR — View ②: Mechanism Deep-Dive (VQ Tokenization + IC Transformer)
canvas w=1160 h=380 bg=#ffffff

text x=580 y=28 size=16 weight=bold font=sans align=middle color=#0f172a text="TransFIR (ICLR 2026) — Mechanism Redesign: VQ Codebook & In-Context Transformer"
text x=580 y=46 size=10 font=sans align=middle color=#64748b text="Redesigned layout zooming into discrete quantization, temporal weighting ω_e, and attention scoring"

# Left: Discrete Entity Tokenization
zone x=24 y=66 w=292 h=274 rx=12 fill=#eff6ff stroke=#2563eb dash=5,4 label="[1] Query & History Subgraph" label_color=#1e3a8a label_size=11
hop_graph id=tf_hg cx=170 cy=196 rings=2 r_step=42 node_r=8 counts="5,8" center_label="e_q" colors="#fda4af,#bfdbfe,#fde68a" ring_labels="1-hop,2-hop" edge_labels="r1,r2,r3,r4,r5"
text x=170 y=322 size=9.2 font=sans align=middle color=#1e3a8a text="Temporal neighborhood sampled at t_q"

# Middle-Left: VQ Codebook Module (expanded!)
module id=tf_vq x=344 y=66 w=264 h=126 kind=vq fill=#f0f9ff stroke=#0284c7 label="Vector-Quantized Codebook"
rsi_atom name=tensor_cube x=364 y=214 w=56 h=48 color=#0284c7
rsi_atom name=attn_heatmap x=446 y=206 w=64 h=64 color=#2563eb
vec_col id=tf_vc x=558 y=208 n=4 r=5.5 gap=13 fill=#60a5fa stroke=#1e3a8a label="ω_e·c" label_size=9.5
text x=476 y=296 size=9.5 font=serif align=middle color=#0c4a6e text="z_e(t) = ω_e · c_{π(e),t}   (dynamic codebook slot)"
rect x=344 y=310 w=264 h=30 rx=6 fill=#e0f2fe stroke=#0284c7 sw=1.1 label="Codebook Sharing Across Emerging Entities" label_size=9.5 font=sans weight=bold

# Middle-Right: Transformer IC Encoder Module (expanded!)
module id=tf_ic x=636 y=66 w=282 h=168 kind=bert fill=#f5f3ff stroke=#7c3aed label="In-Context Transformer"
op id=tf_add cx=777 cy=274 r=13 fill=#ede9fe stroke=#7c3aed sw=1.5 sym="⊕" size=14
text x=777 y=300 size=9.2 font=serif align=middle color=#5b21b6 text="h_e ⊕ ω_e·c_{π(e),t}  →  x_e"
wave x=654 y=258 w=62 h=32 rx=8 fill=#ffffff stroke=#7c3aed color=#7c3aed cycles=2.5 label="Δt Pos" label_size=8.5
rect x=832 y=258 w=82 h=32 rx=6 fill=#ede9fe stroke=#7c3aed sw=1.1 label="Multi-Head\nSelf-Attn" label_size=8.8 font=sans

# Right: Link Prediction Head
zone x=946 y=66 w=190 h=274 rx=12 fill=#f0fdf4 stroke=#16a34a dash=0 label="[3] Scoring Head" label_color=#14532d label_size=11
rect id=tf_dec x=964 y=108 w=154 h=58 rx=8 fill=#bbf7d0 stroke=#15803d sw=1.4 label="Entity-Relation\nLink Decoder" label_size=10.5 font=sans weight=bold
bars x=968 y=194 w=146 h=74 values="0.14,0.176,0.09,0.111" colors="#94a3b8,#16a34a,#94a3b8,#16a34a"
text x=1041 y=282 size=9 font=sans align=middle color=#14532d weight=bold text="ICEWS14 (.176) · ICEWS18 (.111)"
text x=1041 y=318 size=8.8 font=sans align=middle color=#15803d text="Zero-shot emerging baseline"

edge tf_hg -> tf_vq route=ortho elbow=0.5 color=#0284c7 sw=1.5
edge tf_vq -> tf_ic route=ortho elbow=0.5 color=#7c3aed sw=1.5
edge tf_ic -> tf_dec route=ortho elbow=0.5 color=#15803d sw=1.5
""", encoding="utf-8")

# View ③: Publication Ultra — Horizontal Inductive Reasoning Storyboard
(ex / "transfir_ultra.sema").write_text("""# TransFIR — View ③: Publication Ultra (Teaser + Micro-Architecture + Timeline)
canvas w=1160 h=420 bg=#ffffff

text x=580 y=26 size=16 weight=bold font=sans align=middle color=#0f172a text="TransFIR (ICLR 2026) — Publication Panorama: Problem, Inductive VQ & Results"
text x=580 y=44 size=9.8 font=sans align=middle color=#64748b text="Combines inductive emerging-entity teaser, stacked attention heads, codebook math & benchmark timeline"

# Top Band: Problem Teaser (Left) + Dual-Head Stack (Center) + Codebook & Loss (Right)
zone x=24 y=62 w=330 h=248 rx=12 fill=#fff7ed stroke=#ea580c dash=5,4 label="Problem: Emerging Entity Cold-Start" label_color=#9a3412 label_size=10.5
icon name=user x=306 y=86 size=24 color=#9a3412
bubble x=40 y=84 w=258 h=34 rx=8 fill=#ffffff stroke=#ea580c sw=1.8 tail=br tail_at=0.82 tail_size=8 label="Predict link for UNSEEN entity e*" label_size=9.8 font=sans
icon name=robot x=38 y=132 size=24 color=#334155
bubble x=72 y=130 w=234 h=38 rx=8 fill=#ffffff stroke=#dc2626 sw=1.8 tail=bl tail_at=0.14 tail_size=7 align=start label="{#dc2626:Fail:} Static ID table has no\nembedding for new entity e*." label_size=9 font=sans
icon name=cross x=316 y=138 size=18 color=#dc2626
icon name=robot x=38 y=184 size=24 color=#334155
bubble x=72 y=182 w=234 h=42 rx=8 fill=#ffffff stroke=#16a34a sw=1.8 tail=bl tail_at=0.14 tail_size=7 align=start label="{#16a34a:TransFIR:} Quantize local context\ninto shared discrete codebook C." label_size=9 font=sans
icon name=tick x=316 y=194 size=18 color=#16a34a
vec x=52 y=248 n=7 cw=36 ch=14 colors="#fed7aa,#fdba74,#fb923c,#ea580c,#fdba74,#fed7aa,#ffedd5" stroke=#9a3412
text x=178 y=282 size=9 font=serif align=middle color=#9a3412 text="Transferable discrete token sequence [c₁, c₄, c₂, ...]"

# Center: Stacked Transformer Head Cards (like image_5fa27b.jpg)
zone x=374 y=62 w=446 h=248 rx=12 fill=#f8fafc stroke=#334155 dash=0 label="In-Context Transformer (Layered Heads ×H)" label_color=#0f172a label_size=10.5
rect x=438 y=94 w=264 h=172 rx=12 fill=#fed7aa stroke=#1f2937 sw=1.1
rect x=428 y=104 w=264 h=172 rx=12 fill=#dcfce7 stroke=#1f2937 sw=1.1
rect x=418 y=114 w=264 h=172 rx=12 fill=#dbeafe stroke=#1f2937 sw=1.2
rect x=408 y=124 w=264 h=172 rx=12 fill=#ffffff stroke=#1f2937 sw=1.3
text x=446 y=110 size=9 font=sans weight=bold color=#1e3a8a text="Head 1"
text x=654 y=90 size=9 font=sans weight=bold color=#9a3412 text="Head H"
rect x=424 y=144 w=60 h=28 rx=5 fill=#e5e7eb stroke=#1f2937 sw=1.1 label="Linear\n(Wq)" label_size=8.6 font=sans weight=bold
rect x=424 y=184 w=60 h=28 rx=5 fill=#e5e7eb stroke=#1f2937 sw=1.1 label="Linear\n(Wk)" label_size=8.6 font=sans weight=bold
rect x=424 y=224 w=60 h=28 rx=5 fill=#e5e7eb stroke=#1f2937 sw=1.1 label="Linear\n(Wv)" label_size=8.6 font=sans weight=bold
rect x=506 y=140 w=146 h=118 rx=9 fill=#e0e7ff stroke=#1f2937 sw=1.2
rect x=520 y=222 w=62 h=22 rx=4 fill=#e9d5ff stroke=#1f2937 sw=1 label="MatMul" label_size=8.4 font=sans weight=bold
rect x=520 y=190 w=62 h=22 rx=4 fill=#fef08a stroke=#1f2937 sw=1 label="Scale" label_size=8.4 font=sans weight=bold
rect x=520 y=156 w=62 h=22 rx=4 fill=#bbf7d0 stroke=#1f2937 sw=1 label="Softmax" label_size=8.4 font=sans weight=bold
rsi_atom name=attn_heatmap x=590 y=160 w=54 h=54 color=#2563eb
path d="M 484 158 L 506 158" stroke=#1f2937 sw=1.1 arrow=end
path d="M 484 198 L 506 198" stroke=#1f2937 sw=1.1 arrow=end
path d="M 484 238 L 520 233" stroke=#1f2937 sw=1.1 arrow=end
path d="M 551 222 L 551 212" stroke=#1f2937 sw=1.1 arrow=end
path d="M 551 190 L 551 178" stroke=#1f2937 sw=1.1 arrow=end
rect x=726 y=184 w=74 h=40 rx=6 fill=#fef9c3 stroke=#1f2937 sw=1.2 label="Concat +\nLinear Wo" label_size=8.8 font=sans weight=bold
path d="M 672 204 Q 704 204 726 204" stroke=#1f2937 sw=1.2 arrow=end
path d="M 684 176 Q 706 176 726 204" stroke=#1f2937 sw=1.0
text x=540 y=282 size=8.4 font=serif align=middle color=#334155 text="Attn(Q,K,V) = Softmax(QKᵀ / √dₖ) V"

# Right: VQ Loss & Metrics
zone x=840 y=62 w=296 h=248 rx=12 fill=#f0fdf4 stroke=#16a34a dash=0 label="Codebook Quantization & Benchmark" label_color=#14532d label_size=10.5
rsi_atom name=layer_norm x=862 y=96 w=56 h=24 color=#15803d
rsi_atom name=loss_badge x=936 y=96 w=64 h=24 color=#dc2626
rsi_atom name=kv_cache x=1024 y=92 w=68 h=34 color=#0284c7
math x=862 y=148 size=9.6 color=#14532d expr="L = L_LP + ‖sg[z]−c‖² + β‖z−sg[c]‖²"
bars x=868 y=176 w=240 h=84 values="0.176,0.111,0.218,0.101" colors="#2563eb,#0284c7,#16a34a,#7c3aed"
text x=988 y=276 size=8.8 font=sans align=middle color=#14532d weight=bold text="Emerging MRR: ICE14 · ICE18 · 05-15 · GDELT"
text x=988 y=296 size=8.4 font=sans align=middle color=#475569 text="Zero entity-memory drift baseline"

# Bottom Timeline Bar
timeline x=48 y=336 w=1064 bar_h=12 size=9.2 desc_size=8.6 font=sans segments="1. Context Sampling|Query Neighborhood t_q|#fb923c;2. VQ Tokenization|Discrete Codebook π(e)|#60a5fa;3. IC Transformer|Layered Self-Attention|#a78bfa;4. Link Scoring|Inductive MRR Eval|#4ade80"
""", encoding="utf-8")

# ==================== GROUP 2: AdaTKG (arXiv:2605.07121) ====================
# View ②: Mechanism Deep-Dive — Memory Update Loop & Cold-Start Gate
(ex / "adatkg_mech.sema").write_text("""# AdaTKG — View ②: Mechanism Deep-Dive (EMA Memory & Adaptive Zero-Mask Gate)
canvas w=1160 h=380 bg=#ffffff

text x=580 y=28 size=16 weight=bold font=sans align=middle color=#0f172a text="AdaTKG (arXiv:2605.07121) — Mechanism Redesign: Memory Loop & Zero-Mask Gate"
text x=580 y=46 size=10 font=sans align=middle color=#64748b text="Expands per-entity EMA dynamics, stop_grad detachment, and cold-start parity gate with TransFIR"

# 4 semantic-zoom modules connected cleanly
module id=ad_b x=24 y=72 w=254 h=190 kind=bert fill=#eff6ff stroke=#2563eb label="Frozen VQ Backbone"
module id=ad_vq x=306 y=72 w=222 h=190 kind=vq fill=#f0f9ff stroke=#0284c7 label="VQ Codebook C"
module id=ad_ema x=556 y=72 w=282 h=190 kind=ema fill=#fffbeb stroke=#d97706 label="Per-Entity EMA Memory"
module id=ad_g x=866 y=72 w=270 h=190 kind=gate fill=#f0fdf4 stroke=#16a34a label="Adaptive Gate Fusion" formula="g_e = σ(W_g [h_e ∥ m_e]) · 1[m_e ≠ 0]"

edge ad_b -> ad_vq color=#2563eb sw=1.5
edge ad_vq -> ad_ema color=#0284c7 sw=1.5
edge ad_ema -> ad_g color=#d97706 sw=1.5
edge ad_b -> ad_g curve=-76 color=#1d4ed8 sw=1.3 label="h_e"

# Bottom quantitative gain comparison strip
zone x=24 y=282 w=1112 h=76 rx=10 fill=#f8fafc stroke=#cbd5e1 dash=0
text x=46 y=306 size=11 weight=bold font=sans color=#0f172a text="Emerging MRR vs. TransFIR"
rect x=46 y=320 w=224 h=26 rx=6 fill=#dbeafe stroke=#2563eb sw=1 label="ICEWS14: .1763 → .2011 (+14.1%)" label_size=9.5 font=sans weight=bold label_color=#1e3a8a
rect x=292 y=320 w=224 h=26 rx=6 fill=#dcfce7 stroke=#16a34a sw=1 label="ICEWS18: .1114 → .1379 (+23.8%)" label_size=9.5 font=sans weight=bold label_color=#14532d
rect x=538 y=320 w=246 h=26 rx=6 fill=#fef3c7 stroke=#d97706 sw=1 label="ICEWS05-15: .2177 → .2270 (+4.3%)" label_size=9.5 font=sans weight=bold label_color=#92400e
rect x=806 y=320 w=210 h=26 rx=6 fill=#f3e8ff stroke=#7c3aed sw=1 label="GDELT: .1013 → .1051 (+3.8%)" label_size=9.5 font=sans weight=bold label_color=#5b21b6
icon name=clock x=1066 y=308 size=26 color=#d97706
""", encoding="utf-8")

# View ③: Publication Ultra — Chronological Replay + Dual-Path Gate + Benchmark Bars
(ex / "adatkg_ultra.sema").write_text("""# AdaTKG — View ③: Publication Ultra (Chronological Replay + Gradient Detach + MRR Lift)
canvas w=1160 h=420 bg=#ffffff

text x=580 y=26 size=16 weight=bold font=sans align=middle color=#0f172a text="AdaTKG (KDD'26 GMLLM) — Publication Panorama: Chronological Memory & Gate Parity"
text x=580 y=44 size=9.8 font=sans align=middle color=#64748b text="Full chronological replay loop, shared scalar α=σ(ρ), stop_grad path, zero-mask parity & multi-dataset lift"

# Left: Chronological Replay Timeline & Memory Evolution
zone x=24 y=62 w=392 h=250 rx=12 fill=#fffbeb stroke=#d97706 dash=5,4 label="Chronological Replay & Per-Entity State" label_color=#92400e label_size=10.5
rect id=ar_t0 x=44 y=96 w=76 h=40 rx=7 fill=#fef3c7 stroke=#d97706 sw=1.2 label="Epoch Start\nm_e^(0) = 0" label_size=8.8 font=sans weight=bold
rect id=ar_t1 x=142 y=96 w=76 h=40 rx=7 fill=#fde68a stroke=#b45309 sw=1.2 label="t = τ₁\nUpdate m_e" label_size=8.8 font=sans weight=bold
rect id=ar_t2 x=240 y=96 w=76 h=40 rx=7 fill=#fcd34d stroke=#92400e sw=1.2 label="t = τ₂\nUpdate m_e" label_size=8.8 font=sans weight=bold
rect id=ar_tq x=334 y=96 w=64 h=40 rx=7 fill=#f59e0b stroke=#78350f sw=1.2 label="Query\nt_q" label_size=8.8 font=sans weight=bold label_color=#ffffff
edge ar_t0 -> ar_t1 color=#b45309 sw=1.2
edge ar_t1 -> ar_t2 color=#b45309 sw=1.2
edge ar_t2 -> ar_tq color=#92400e sw=1.2
rect x=66 y=160 w=142 h=32 rx=6 fill=#fef2f2 stroke=#dc2626 dash=3,2 sw=1.1 label="stop_grad(m_e^(τ-1))" label_size=9 font=sans weight=bold label_color=#dc2626
op id=ar_a cx=286 cy=176 rx=48 ry=16 fill=#ffffff stroke=#b45309 sw=1.4 sym="α = σ(ρ)" size=10.5
math x=52 y=224 size=10.2 color=#92400e expr="m_e^{(τ)} = α · m_e^{(τ-1)} + (1−α) · x_e^{(τ)}"
vec x=58 y=252 n=10 cw=32 ch=14 colors="#fef3c7,#fde68a,#fcd34d,#fbbf24,#f59e0b,#d97706,#b45309,#fde68a,#fcd34d,#fbbf24" stroke=#92400e
text x=220 y=292 size=8.8 font=sans align=middle color=#92400e text="No look-ahead leakage across time splits"

# Center: Dual-Path Adaptive Gate & ConvTransE Decoder
zone x=436 y=62 w=392 h=250 rx=12 fill=#f0fdf4 stroke=#16a34a dash=0 label="Adaptive Zero-Mask Gate & ConvTransE" label_color=#14532d label_size=10.5
vec_col id=au_h x=474 y=104 n=5 r=5.5 gap=14 fill=#93c5fd stroke=#1e3a8a label="h_e" label_size=9.5
vec_col id=au_m x=524 y=104 n=5 r=5.5 gap=14 fill=#fcd34d stroke=#92400e label="m_e" label_size=9.5
rect id=au_cat x=562 y=118 w=66 h=46 rx=6 fill=#dcfce7 stroke=#15803d sw=1.2 label="[h_e ∥ m_e]\nLinear W_g" label_size=8.6 font=sans weight=bold
op id=au_sig cx=664 cy=141 r=14 fill=#ffffff stroke=#15803d sw=1.5 sym="σ" size=13
op id=au_mul cx=716 cy=141 r=14 fill=#bbf7d0 stroke=#15803d sw=1.5 sym="⊙" size=14
rect id=au_dec x=748 y=108 w=66 h=66 rx=8 fill=#15803d stroke=#14532d sw=1.3 label="Conv\nTransE\nScore" label_color=#ffffff label_size=9.2 font=sans weight=bold
edge au_cat -> au_sig color=#15803d sw=1.2
edge au_sig -> au_mul color=#15803d sw=1.2
edge au_mul -> au_dec color=#15803d sw=1.2
rsi_atom name=kv_cache x=468 y=220 w=68 h=34 color=#0284c7
rsi_atom name=gnn_agg x=562 y=214 w=58 h=44 color=#16a34a
rect x=646 y=216 w=164 h=42 rx=7 fill=#ffffff stroke=#15803d dash=4,2 sw=1.1 label="Cold-Start Parity:\nm_e=0 ⇒ g_e=0 (TransFIR)" label_size=8.6 font=sans weight=bold label_color=#14532d
text x=632 y=292 size=8.8 font=serif align=middle color=#14532d text="z_e = h_e + g_e ⊙ m_e  (graceful degradation)"

# Right: Quantitative MRR Bars
zone x=848 y=62 w=288 h=250 rx=12 fill=#f8fafc stroke=#334155 dash=0 label="Emerging MRR Comparison" label_color=#0f172a label_size=10.5
bars x=872 y=96 w=240 h=124 values="0.176,0.201,0.111,0.138,0.218,0.227,0.101,0.105" colors="#94a3b8,#16a34a,#94a3b8,#16a34a,#94a3b8,#16a34a,#94a3b8,#16a34a"
text x=992 y=236 size=8.4 font=sans align=middle color=#334155 text="ICE14 | ICE18 | ICE05-15 | GDELT"
text x=992 y=256 size=8.6 font=sans align=middle color=#15803d weight=bold text="Gray: TransFIR   ·   Green: AdaTKG"
rect x=878 y=268 w=228 h=28 rx=6 fill=#dcfce7 stroke=#16a34a sw=1 label="Peak Gain: +23.8% on ICEWS18" label_size=9.2 font=sans weight=bold label_color=#14532d

# Bottom Timeline
timeline x=48 y=336 w=1064 bar_h=12 size=9.2 desc_size=8.6 font=sans segments="Frozen Backbone|BERT + VQ Codebook|#60a5fa;Per-Entity Memory|Shared Scalar EMA α|#fbbf24;Zero-Mask Gate|Safe Cold-Start|#4ade80;ConvTransE|Emerging Link MRR|#a78bfa"
""", encoding="utf-8")

# ==================== GROUP 3: INSPIRE (arXiv:2611.34708) ====================
# View ②: Mechanism Deep-Dive — Two-Stage Availability Masking & Adapter
(ex / "inspire_mech.sema").write_text("""# INSPIRE — View ②: Mechanism Deep-Dive (Catalog Masking & Individual-Evidence Adapter)
canvas w=1160 h=380 bg=#ffffff

text x=580 y=28 size=16 weight=bold font=sans align=middle color=#0f172a text="INSPIRE (arXiv:2611.34708) — Mechanism Redesign: Two-Stage Masking & Adapter"
text x=580 y=46 size=10 font=sans align=middle color=#64748b text="Source: Franklin AI research summary · Coordinated query/catalog masking + frozen-stage-1 adapter"

# Stage 1: Availability-Aware Shared Predictor
zone x=24 y=70 w=520 h=266 rx=12 fill=#eff6ff stroke=#2563eb dash=5,4 label="Stage 1 · Availability-Aware Shared Predictor" label_color=#1e3a8a label_size=11
rect id=im_cat x=48 y=110 w=146 h=66 rx=8 fill=#dbeafe stroke=#2563eb sw=1.3 label="Known Candidate\nCatalog" label_size=10 font=sans weight=bold
rect id=im_msk x=224 y=110 w=146 h=66 rx=8 fill=#fef3c7 stroke=#d97706 sw=1.3 label="Coordinated Mask\n(Query + Catalog)" label_size=10 font=sans weight=bold
rect id=im_shd x=398 y=110 w=126 h=66 rx=8 fill=#bfdbfe stroke=#1d4ed8 sw=1.3 label="Shared Patterns\n+ Event Memory" label_size=9.5 font=sans weight=bold
edge im_cat -> im_msk color=#2563eb sw=1.4
edge im_msk -> im_shd color=#d97706 sw=1.4
rsi_atom name=attn_heatmap x=74 y=206 w=64 h=64 color=#2563eb
wave x=180 y=218 w=90 h=40 rx=8 fill=#ffffff stroke=#2563eb color=#2563eb cycles=2.5 label="Burst Activity" label_size=8.6
rsi_atom name=moe_router x=316 y=212 w=76 h=46 color=#7c3aed
text x=284 y=312 size=9 font=sans align=middle color=#1e3a8a text="Handles sparse & bursty availability shifts"

# Stage 2: Frozen Stage-1 + Lightweight Individual-Evidence Adapter
zone x=578 y=70 w=558 h=266 rx=12 fill=#f0fdf4 stroke=#16a34a dash=0 label="Stage 2 · Individual-Evidence Adapter (Stage 1 Frozen)" label_color=#14532d label_size=11
icon name=lock x=596 y=114 size=20 color=#15803d
rect id=im_frz x=626 y=104 w=138 h=54 rx=7 fill=#e2e8f0 stroke=#475569 sw=1.2 label="Frozen Stage-1\nPredictor" label_size=9.8 font=sans weight=bold
rsi_atom name=lora_adapter x=646 y=184 w=84 h=48 color=#ea580c
rect id=im_pri x=802 y=104 w=150 h=54 rx=7 fill=#dcfce7 stroke=#16a34a sw=1.3 label="Text Semantic Priors\n+ Long-Range Stats" label_size=9.5 font=sans weight=bold
op id=im_add cx=996 y=156 r=14 fill=#bbf7d0 stroke=#15803d sw=1.5 sym="⊕" size=15
rect id=im_sup x=1028 y=126 w=90 h=60 rx=7 fill=#15803d stroke=#14532d sw=1.3 label="Balanced\nQuery/Ans\nLoss" label_color=#ffffff label_size=9 font=sans weight=bold
edge im_frz -> im_add route=ortho elbow=0.5 color=#475569 sw=1.3
edge im_pri -> im_add route=ortho elbow=0.5 color=#16a34a sw=1.3
edge im_add -> im_sup color=#15803d sw=1.4

# Gain bars
bars x=804 y=198 w=292 h=86 values="16.7,88.8,8.3,32.6" colors="#60a5fa,#2563eb,#4ade80,#16a34a"
text x=950 y=298 size=8.8 font=sans align=middle color=#14532d weight=bold text="vs Base (+16.7%..88.8%) · Adapter (+8.3%..32.6%)"
text x=688 y=252 size=8.6 font=sans align=middle color=#c2410c text="Lightweight adapter"
""", encoding="utf-8")

# View ③: Publication Ultra — Role-Balanced Supervision + Zero/Bursty/Tail Regimes
(ex / "inspire_ultra.sema").write_text("""# INSPIRE — View ③: Publication Ultra (Regime Analysis + Balanced Supervision + MRR Gains)
canvas w=1160 h=420 bg=#ffffff

text x=580 y=26 size=16 weight=bold font=sans align=middle color=#0f172a text="INSPIRE (arXiv:2611.34708) — Publication Panorama: Emerging Regimes & Dual-Stage Adapter"
text x=580 y=44 size=9.8 font=sans align=middle color=#64748b text="Source: Franklin AI summary · Unifies zero-shot, bursty cluster & sparse tail regimes with role-balanced supervision"

# Left: Three Emerging Regimes
zone x=24 y=62 w=312 h=250 rx=12 fill=#fff7ed stroke=#ea580c dash=5,4 label="Three Emerging Regimes" label_color=#9a3412 label_size=10.5
rect x=44 y=96 w=272 h=54 rx=7 fill=#ffffff stroke=#ea580c sw=1.2 label="Zero-Shot Entities\nNo prior interaction events" label_size=9.5 font=sans weight=bold
rect x=44 y=166 w=272 h=54 rx=7 fill=#ffedd5 stroke=#ea580c sw=1.2 label="Bursty Cluster Arrivals\nSudden high-frequency spikes" label_size=9.5 font=sans weight=bold
rect x=44 y=236 w=272 h=54 rx=7 fill=#fed7aa stroke=#c2410c sw=1.2 label="Sparse Long-Tail Entities\nVery few historic observations" label_size=9.5 font=sans weight=bold

# Center: Expanded Adapter Micro-Architecture
zone x=356 y=62 w=486 h=250 rx=12 fill=#f8fafc stroke=#2563eb dash=0 label="Frozen Stage-1 + Individual-Evidence Adapter" label_color=#1e3a8a label_size=10.5
module id=iu_m1 x=376 y=92 w=210 h=130 kind=ema fill=#eff6ff stroke=#2563eb label="Stage-1 Event Memory"
module id=iu_m2 x=612 y=92 w=210 h=130 kind=gate fill=#f0fdf4 stroke=#16a34a label="Evidence Adapter" formula="z = s₁(frozen) + Δ(text, stats)"
edge iu_m1 -> iu_m2 color=#2563eb sw=1.4
rect x=392 y=244 w=194 h=44 rx=7 fill=#fef3c7 stroke=#d97706 sw=1.2 label="Query-New Supervision\n(Support Role)" label_size=9 font=sans weight=bold
rect x=612 y=244 w=194 h=44 rx=7 fill=#dbeafe stroke=#2563eb sw=1.2 label="Answer-New Supervision\n(Endpoint Role)" label_size=9 font=sans weight=bold

# Right: Relative Emerging MRR Gains
zone x=862 y=62 w=274 h=250 rx=12 fill=#f0fdf4 stroke=#16a34a dash=0 label="Relative Emerging MRR Gain" label_color=#14532d label_size=10.5
bars x=886 y=102 w=226 h=124 values="16.73,88.83,8.28,32.63" colors="#60a5fa,#1d4ed8,#4ade80,#15803d"
text x=999 y=244 size=8.6 font=sans align=middle color=#14532d weight=bold text="vs Strongest Base: +16.73% – +88.83%"
text x=999 y=264 size=8.6 font=sans align=middle color=#15803d weight=bold text="Adapter Lift: +8.28% – +32.63%"
rsi_atom name=loss_badge x=967 y=276 w=64 h=24 color=#dc2626

timeline x=48 y=336 w=1064 bar_h=12 size=9.2 desc_size=8.6 font=sans segments="Catalog Masking|Query + Candidate Sides|#fb923c;Stage 1 Training|Shared Patterns + Memory|#60a5fa;Freeze Stage 1|Lock Base Predictor|#94a3b8;Stage 2 Adapter|Text Priors + Long Stats|#4ade80"
""", encoding="utf-8")

# ==================== GROUP 4: zrLLM (NAACL 2024) ====================
# View ②: Mechanism Deep-Dive — 3-Stage Vertical Flowchart (like image_5f8395.jpg)
(ex / "zrllm_mech.sema").write_text("""# zrLLM — View ②: Mechanism Deep-Dive (3-Stage Vertical LLM + RHL + Score Coupling)
canvas w=1160 h=390 bg=#ffffff

text x=580 y=26 size=16 weight=bold font=sans align=middle color=#0f172a text="zrLLM (NAACL 2024) — Mechanism Redesign: 3-Stage Vertical Flow"
text x=580 y=44 size=10 font=sans align=middle color=#64748b text="Clean vertical column design inspired by multi-stage zero-shot LLM-TKG pipelines"

# Stage 1 Column (Blue tint)
zone x=24 y=62 w=348 h=304 rx=12 fill=#eff6ff stroke=#2563eb dash=5,4 label="Stage 1 · LLM-Guided Relation Generation" label_color=#1e3a8a label_size=10.5
rect id=z1_a x=78 y=94 w=240 h=34 rx=7 fill=#dbeafe stroke=#1e3a8a sw=1.2 label="Relation Texts (incl. Zero-Shot)" label_size=9.5 font=sans weight=bold
rect id=z1_b x=78 y=144 w=240 h=34 rx=7 fill=#fef3c7 stroke=#b45309 sw=1.2 label="GPT-3.5 → Enriched Descriptions (ERD)" label_size=9.2 font=sans weight=bold
rect id=z1_c x=78 y=194 w=240 h=34 rx=7 fill=#dcfce7 stroke=#15803d sw=1.2 label="Frozen T5-11B Encoder  H̄_r ∈ ℝ^{L×d}" label_size=9.2 font=sans weight=bold
rect id=z1_d x=78 y=244 w=240 h=34 rx=7 fill=#dbeafe stroke=#1e3a8a sw=1.2 label="MLP Alignment + Contextualization GRU" label_size=9.2 font=sans weight=bold
rect id=z1_e x=78 y=296 w=240 h=36 rx=7 fill=#bfdbfe stroke=#1e3a8a sw=1.4 label="Aligned Relation Embedding  h̄_r" label_size=9.5 font=sans weight=bold
edge z1_a -> z1_b color=#1e3a8a sw=1.2
edge z1_b -> z1_c color=#1e3a8a sw=1.2
edge z1_c -> z1_d color=#1e3a8a sw=1.2
edge z1_d -> z1_e color=#1e3a8a sw=1.2

# Stage 2 Column (Peach tint)
zone x=406 y=62 w=352 h=304 rx=12 fill=#fff7ed stroke=#ea580c dash=5,4 label="Stage 2 · Relation History Learner (RHL)" label_color=#9a3412 label_size=10.5
rect id=z2_a x=456 y=96 w=252 h=36 rx=7 fill=#ffedd5 stroke=#c2410c sw=1.2 label="Bridging Historical Relations  R^0..R^{t-1}" label_size=9.2 font=sans weight=bold
rect id=z2_b x=456 y=154 w=252 h=38 rx=7 fill=#fed7aa stroke=#c2410c sw=1.2 label="History Encoding GRU (GRU_RHL)" label_size=9.5 font=sans weight=bold
rect id=z2_c x=456 y=214 w=252 h=38 rx=7 fill=#ffedd5 stroke=#c2410c sw=1.2 label="History Prediction Net (HPN → h̃_hist)" label_size=9.2 font=sans weight=bold
rect id=z2_d x=456 y=294 w=252 h=38 rx=7 fill=#fdba74 stroke=#9a3412 sw=1.4 label="Historical Pattern  h_pat" label_size=9.8 font=sans weight=bold
edge z2_a -> z2_b color=#c2410c sw=1.2
edge z2_b -> z2_c color=#c2410c sw=1.2
edge z2_c -> z2_d color=#c2410c sw=1.2
# Red cross-stage connector (like image_5f8395.jpg)
edge z1_e -> z2_b route=ortho elbow=0.45 color=#dc2626 sw=2.1 label="h̄_r"

# Stage 3 Column (Green tint)
zone x=792 y=62 w=344 h=304 rx=12 fill=#f0fdf4 stroke=#16a34a dash=5,4 label="Stage 3 · Score Function Coupling" label_color=#14532d label_size=10.5
rect id=z3_base x=830 y=96 w=268 h=38 rx=7 fill=#fce7f3 stroke=#db2777 sw=1.2 label="Base TKGF (CyGNet / RE-GCN / CENET)" label_size=9.2 font=sans weight=bold
rect id=z3_phi1 x=830 y=158 w=122 h=38 rx=7 fill=#ffffff stroke=#334155 sw=1.2 label="Backbone Score\nφ'" label_size=9 font=sans weight=bold
rect id=z3_phi2 x=976 y=158 w=122 h=38 rx=7 fill=#dcfce7 stroke=#15803d sw=1.2 label="RHL TuckER\nScore φ" label_size=9 font=sans weight=bold
op id=z3_l cx=891 cy=228 r=14 fill=#ffffff stroke=#15803d sw=1.4 sym="1" size=12
op id=z3_1l cx=1037 cy=228 r=14 fill=#ffffff stroke=#15803d sw=1.4 sym="γ" size=13
op id=z3_sum cx=964 cy=272 r=15 fill=#bbf7d0 stroke=#15803d sw=1.6 sym="⊕" size=15
rect id=z3_out x=840 y=306 w=248 h=36 rx=7 fill=#15803d stroke=#14532d sw=1.3 label="L_total = L_TKGF + L_hist + η L_RHL" label_color=#ffffff label_size=9.5 font=sans weight=bold
edge z3_base -> z3_phi1 color=#475569 sw=1.2
edge z2_d -> z3_phi2 route=ortho elbow=0.5 color=#15803d sw=1.3
edge z3_phi1 -> z3_l color=#475569 sw=1.2
edge z3_phi2 -> z3_1l color=#15803d sw=1.2
edge z3_l -> z3_sum route=ortho elbow=0.5 color=#15803d sw=1.2
edge z3_1l -> z3_sum route=ortho elbow=0.5 color=#15803d sw=1.2
edge z3_sum -> z3_out color=#15803d sw=1.3
""", encoding="utf-8")

# View ③: Publication Ultra — Dual-Panel Training vs Inference (like image_5f8436.png)
(ex / "zrllm_ultra.sema").write_text("""# zrLLM — View ③: Publication Ultra (Dual-Panel Training & Inference Flow)
canvas w=1160 h=420 bg=#ffffff

text x=580 y=26 size=16 weight=bold font=sans align=middle color=#0f172a text="zrLLM (NAACL 2024) — Publication Panorama: Training & Inference Dual Pipeline"
text x=580 y=44 size=9.8 font=sans align=middle color=#64748b text="Mirrors official dual-panel architecture with MSE/BCE/TKGF losses, HPN, RHL-GRU & TuckER score fusion"

# Left Panel: Training Fact (s, r, o, t)
zone x=24 y=62 w=628 h=278 rx=12 fill=#f8fafc stroke=#334155 dash=0 label="Training Pipeline · Fact (s, r, o, t)" label_color=#0f172a label_size=10.5
rect id=zt_agg x=42 y=98 w=116 h=34 rx=6 fill=#dbeafe stroke=#2563eb sw=1.2 label="Rel Aggregator" label_size=9.2 font=sans weight=bold
rect id=zt_g1 x=42 y=156 w=116 h=34 rx=6 fill=#bfdbfe stroke=#1d4ed8 sw=1.2 label="History GRU₀" label_size=9.2 font=sans weight=bold
rect id=zt_g2 x=42 y=214 w=116 h=34 rx=6 fill=#bfdbfe stroke=#1d4ed8 sw=1.2 label="History GRU_{t-1}" label_size=9 font=sans weight=bold
rect id=zt_mse x=86 y=274 w=88 h=28 rx=6 fill=#e2e8f0 stroke=#475569 sw=1.2 label="MSE (L_hist)" label_size=8.8 font=sans weight=bold

rect id=zt_hpn x=190 y=150 w=120 h=38 rx=6 fill=#dbeafe stroke=#2563eb sw=1.2 label="History Pred Net\n(HPN)" label_size=8.8 font=sans weight=bold
rect id=zt_hgru x=190 y=210 w=120 h=36 rx=6 fill=#93c5fd stroke=#1d4ed8 sw=1.2 label="History GRU" label_size=9 font=sans weight=bold
rect id=zt_rhl x=204 y=274 w=146 h=28 rx=6 fill=#dbeafe stroke=#1d4ed8 sw=1.2 label="RHL Score → BCE (L_RHL)" label_size=8.4 font=sans weight=bold

rect id=zt_gpt x=362 y=94 w=132 h=32 rx=6 fill=#fef3c7 stroke=#d97706 sw=1.2 label="GPT-3.5 (ERD)" label_size=9.5 font=sans weight=bold
rect id=zt_t5 x=362 y=146 w=132 h=32 rx=6 fill=#dcfce7 stroke=#16a34a sw=1.2 label="T5-11B Encoder" label_size=9.5 font=sans weight=bold
rect id=zt_tkg x=438 y=206 w=148 h=34 rx=6 fill=#fce7f3 stroke=#db2777 sw=1.2 label="TKGF Model (φ')" label_size=9.2 font=sans weight=bold
op id=zt_mul cx=438 cy=274 r=11 fill=#ffffff stroke=#1f2937 sw=1.3 sym="⊗" size=13
op id=zt_add cx=512 cy=274 r=11 fill=#ffffff stroke=#1f2937 sw=1.3 sym="⊕" size=13
rect id=zt_loss x=546 y=260 w=86 h=32 rx=6 fill=#e2e8f0 stroke=#475569 sw=1.2 label="L_TKGF" label_size=9.2 font=sans weight=bold

edge zt_agg -> zt_g1 color=#1d4ed8 sw=1.1
edge zt_g1 -> zt_g2 color=#1d4ed8 sw=1.1
edge zt_g2 -> zt_mse route=ortho elbow=0.5 color=#475569 sw=1.1
edge zt_gpt -> zt_t5 color=#16a34a sw=1.2
edge zt_t5 -> zt_hpn route=ortho elbow=0.5 color=#1d4ed8 sw=1.1
edge zt_t5 -> zt_tkg route=ortho elbow=0.5 color=#db2777 sw=1.1
edge zt_hpn -> zt_mse route=ortho elbow=0.4 color=#475569 dash=3,2 sw=1.1
edge zt_hpn -> zt_hgru color=#1d4ed8 sw=1.1
edge zt_hgru -> zt_rhl color=#1d4ed8 sw=1.1
edge zt_rhl -> zt_mul color=#1f2937 sw=1.1
edge zt_mul -> zt_add color=#1f2937 sw=1.1
edge zt_tkg -> zt_add route=ortho elbow=0.5 color=#db2777 sw=1.1
edge zt_add -> zt_loss color=#1f2937 sw=1.1

# Right Panel: Inference Query (s_q, r_q, ?, t_q)
zone x=676 y=62 w=460 h=278 rx=12 fill=#f8fafc stroke=#334155 dash=0 label="Inference Pipeline · Query (s_q, r_q, ?, t_q)" label_color=#0f172a label_size=10.5
rect id=zi_gpt x=840 y=94 w=132 h=32 rx=6 fill=#fef3c7 stroke=#d97706 sw=1.2 label="GPT-3.5 (ERD)" label_size=9.5 font=sans weight=bold
rect id=zi_t5 x=840 y=146 w=132 h=32 rx=6 fill=#dcfce7 stroke=#16a34a sw=1.2 label="T5-11B Encoder" label_size=9.5 font=sans weight=bold
rect id=zi_hpn x=698 y=198 w=134 h=36 rx=6 fill=#dbeafe stroke=#2563eb sw=1.2 label="HPN → h̃_hist" label_size=9.2 font=sans weight=bold
rect id=zi_gru x=698 y=256 w=134 h=36 rx=6 fill=#93c5fd stroke=#1d4ed8 sw=1.2 label="History GRU → h_pat" label_size=8.8 font=sans weight=bold
rect id=zi_tkg x=964 y=198 w=146 h=36 rx=6 fill=#fce7f3 stroke=#db2777 sw=1.2 label="TKGF Model (φ')" label_size=9.2 font=sans weight=bold
rect id=zi_rhl x=854 y=256 w=128 h=36 rx=6 fill=#dbeafe stroke=#1d4ed8 sw=1.2 label="RHL TuckER (φ)" label_size=9 font=sans weight=bold
op id=zi_mul cx=1016 cy=274 r=11 fill=#ffffff stroke=#1f2937 sw=1.3 sym="⊗" size=13
op id=zi_add cx=1076 cy=274 r=11 fill=#ffffff stroke=#1f2937 sw=1.3 sym="⊕" size=13

edge zi_gpt -> zi_t5 color=#16a34a sw=1.2
edge zi_t5 -> zi_hpn route=ortho elbow=0.5 color=#1d4ed8 sw=1.1
edge zi_t5 -> zi_tkg route=ortho elbow=0.5 color=#db2777 sw=1.1
edge zi_hpn -> zi_gru color=#1d4ed8 sw=1.1
edge zi_gru -> zi_rhl color=#1d4ed8 sw=1.1
edge zi_rhl -> zi_mul color=#1f2937 sw=1.1
edge zi_mul -> zi_add color=#1f2937 sw=1.1
edge zi_tkg -> zi_add route=ortho elbow=0.5 color=#db2777 sw=1.1

# Bottom Zero-Shot Benchmarks Bar
timeline x=48 y=354 w=1064 bar_h=12 size=9.2 desc_size=8.6 font=sans segments="ACLED-zero|Zero-Shot Events|#fb923c;ICEWS21-zero|Emerging Relations|#60a5fa;ICEWS22-zero|Temporal Generalization|#4ade80;Total Loss|L_TKGF + L_hist + η L_RHL|#a78bfa"
""", encoding="utf-8")

print("Generated 8 genuinely redesigned .sema files!")
