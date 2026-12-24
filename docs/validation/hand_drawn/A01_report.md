# A01 手绘语义复刻报告（conceptual，877×479）

候选文件：`benchmark/candidates/A01_hand.sema`
参考图：`benchmark/originals/A01.jpg`（877×479）
复刻方式：全部手写原生 `.sema` 图元（`rect` / `ellipse` / `path` / `poly` / `text` / `use` 宏），无位图、无 `image`/`asset`/`src=`、无自动描摹或 PPTX/PDF/SVG 导入。

## 1. 最终指标

### 1.1 `verify --fast --strict`（通过）

命令：

```bash
node skills/semagram-figure/scripts/verify.mjs benchmark/candidates/A01_hand.sema \
  --ref benchmark/originals/A01.jpg --outdir .tmp_verify --fast --strict
```

| 指标 | 结果 | 门槛 |
| --- | --- | --- |
| 结论 | **VERIFY PASS** | — |
| meanAbs | **11.55** | ≤ 14 |
| inkIoU | **0.898** | ≥ 0.45 |
| diffInk | 20160 | — |
| geometry（advisory，非阻塞） | FAIL：overlap=12, crossings=0, labels=0/0, contrast=7.99 | — |

### 1.2 Benchmark 门（`python scripts/benchmark_handdrawn.py`）

| 指标 | 结果 | 门槛 | 判定 |
| --- | --- | --- | --- |
| SSIM | **0.8099** | ≥ 0.85 | **未过** |
| foreground IoU | **0.9309** | ≥ 0.80 | 通过 |
| MAE | **0.0430** | ≤ 0.07 | 通过 |
| structure_gate | **true**（text=86, geom=130, image=0） | text≥3 / geom≥3 / 无位图 | 通过 |
| provenance | hand-drawn | — | 通过 |
| pixel_gate / status | **false / `pixel_gate_failed`** | — | 仅 SSIM 差 0.0401 |

> 说明：benchmark 汇总里 `hand_drawn_pass=0` 是整体计数（F01 的 0.937 为旧报告沿用值，本 worktree 的 F01_hand.sema 未重新评估）；A01 自身仅 SSIM 一项未达 0.85，其余像素门与结构门均通过。未修改任何阈值或脚本。

## 2. 画了什么（元素清单）

参考图是「多模态情感分析流程」概念图，候选按区域逐一复刻：

- **顶部输入卡**（x≈191–679, y≈10–106）：虚线圆角外框；三层堆叠卡（绿前 / 蓝中 / 粉后，`card3`）；灰底引用文本两行（`I have no idea how to heal` / `the hurt I’ve caused you.`）；照片缩略图（`rect`+`ellipse` 近似暗色人像与右侧亮窗）；音频波形白盒 + 蓝色填充包络（`poly`，238 个顶点，按参考逐列提取上下包络）。
- **编码器行**（y≈118–150）：BERT / Vision / Audio 三个圆角胶囊（`pill` 宏）+ 下方小标签。
- **T/V/A 特征条**（y≈150–190）：三段彩色条（蓝/橙/紫）+ 白色分隔线 + 下标标签（`sub` 宏）+ 向下箭头。
- **投影层**（y≈200–235）：三个投影胶囊 + 标签。
- **特征容器**（y≈250–295）：三层堆叠长卡（绿前 / 蓝中 / 粉后，`card3`），内部橙/紫特征条与下标标签。
- **左分支 Concat → MLP → Prediction Loss**（x≈0–230, y≈335–470）：`concat` 胶囊、`MLP` 胶囊、`ŷ` 与 `Prediction Loss` 输出框。
- **中分支 T_s 堆叠卡 → Unimodal MLP → Unimodal Prediction Loss**（x≈270–470）：绿前卡 + 5 层内嵌阶梯卡（蓝 / 橙×2 / 紫×2，白色描边）+ `T_s` 标签；`Unimodal MLP` 胶囊；`Unimodal Prediction Loss` 输出框。
- **右分支 Inter-sample contrast → NT-Xent Loss**（x≈505–862, y≈306–470）：虚线外框；左侧绿前/蓝后/粉后三层 `Intra-sample contrast` 面板（两行 `T_s/V_s/A_s`、`T_d/V_d/A_d` 小盒 + 括号 + 虚线行框）；右侧粉色 `Intra-sample contrast` 面板（同两行）；`NT-Xent Loss` 胶囊；底部 `CLoss` 输出框。
- **连接箭头**：各分支之间的竖直箭头（`path ... arrow=end`）。

编译后 SVG 计数：`text=86, path=44, rect=76, ellipse=9, polygon=1, image=0, g=107`（参考 SVG 计数：text 86, path 44, rect 75, ellipse 9, polygon 1, image 0, g 106）。

## 3. 残余不匹配热点（按 SSIM 亏损排序）

整体：text 像素 SSIM=0.661，非 text 像素 SSIM=0.854。各区域 SSIM / 对总亏损的贡献：

| 区域 | 坐标 (x,y,w,h) | SSIM | 亏损贡献 |
| --- | --- | --- | --- |
| contrast | 505,306,357,95 | 0.504 | 0.0401 |
| topcard | 191,10,488,96 | 0.739 | 0.0291 |
| container | 0,250,877,45 | 0.776 | 0.0210 |
| proj | 0,200,877,35 | 0.821 | 0.0131 |
| stack | 300,335,180,60 | 0.624 | 0.0097 |
| concat | 0,335,230,45 | 0.657 | 0.0085 |
| enc | 0,118,877,32 | 0.887 | 0.0076 |
| bars | 0,150,877,40 | 0.919 | 0.0068 |
| bottom | 0,445,877,30 | 0.914 | 0.0054 |
| umlp | 270,405,220,40 | 0.768 | 0.0049 |
| ntx | 575,405,220,40 | 0.788 | 0.0044 |
| mlp | 0,405,230,40 | 0.895 | 0.0023 |

最差 20×20 非文字网格（x,y,SSIM）：

- 照片/波形：`(640,40)=0.22`、`(500,40)=0.28`、`(560,40)=0.40`、`(500,60)=0.43`、`(640,20)=0.44`、`(580,40)=0.44`。原因：参考照片是自然图像（暗色人像 + 亮窗），只能用 `rect`/`ellipse` 近似（照片区 SSIM≈0.44）；波形已按参考包络重画（SSIM 0.53→0.77），剩余为 JPEG 模糊边缘。
- 对比面板：`(700,340)=0.36`、`(820,340)=0.42`、`(760,360)=0.46`。原因：小号粗衬线下标标签（`T_s` 等）与参考字形/字重有 1px 级差异；左侧蓝后面板底部第三行（参考 y≈380–387 处被绿面板遮住一半的 `T_d/V_d/A_d` 行）未绘制；虚线行框相位与参考不同。
- 堆叠卡：`(320,360)=0.32`、`(400,360)=0.37`、`(340,360)=0.39`、`(380,360)=0.39`、`(360,360)=0.40`、`(420,360)=0.44`。原因：参考 5 层阶梯卡的白色描边与蓝盒右侧深蓝阴影带（x≈418–420）无法用单层 `rect` 精确复现；已按参考重排 5 层位置（SSIM 0.59→0.62）。
- 容器/投影：`(0,260)=0.42`、`(840,260)=0.29`（已修：容器宽度 843→846，左边界 13→11.5，右边界 856→858）；剩余为圆角与 1px 描边差异。
- T/V/A 条分隔：`(440,180)=0.44`、`(480,180)=0.47`。原因：参考分隔处有白色竖线 + 小箭头，候选为简化竖线。
- 顶部卡底边：`(180,80)=0.46`、`(180,60)=0.47`（已修：前卡 h 68→69、w 455→457，topcard SSIM 0.666→0.739）；剩余为虚线框相位与圆角。

## 4. 引擎 gap 清单（缺什么 → 具体证据 → 建议的原子或宏）

1. **无填充音频包络图元** → 参考波形是逐列上下包络的填充形状；`wave` 只画正弦曲线，无法填充 → 用 `poly` 238 点手工拼出包络（可行但冗长）→ 建议增加 `envelope`/`wavefill` 原子（输入上下包络点或振幅序列，自动闭合填充）。
2. **无位图/照片占位或人像图标** → 参考照片区是自然图像，候选只能用 `rect`/`ellipse` 近似，照片区 SSIM≈0.44，是 topcard 亏损的主要来源 → 建议提供 `photo`/`placeholder` 原子（带 `label` 或简单人像剪影），或在规则中明确允许低分辨率占位图。
3. **`dash` 无相位/偏移控制** → 参考顶部虚线框、对比外框、行虚线框的虚线相位与候选 `dash="10,6"` 不一致，导致边框行 SSIM 仅 0.4–0.6 → 建议 `dash="on,off,offset"` 或 `dashoffset` 属性；否则只能拆成多条 `path` 硬拼。
4. **宏参数插值不支持参数间算术** → `card3` 中后层卡坐标只能写成 `${bx}`/`${by}` 等显式参数（`${x+4}` 不支持），调用处必须重复写 `bx/by/bw/bh/px/py/pw/ph` → 建议宏插值支持 `name ± number` 或简单表达式。
5. **`rect` 默认 `rx=8 stroke=#111827 sw=1.3`** → 每个直角无描边矩形都必须显式写 `rx=0 stroke=none`，否则出现意外圆角/描边 → 建议默认 `rx=0 stroke=none`，或提供 `plainrect` 简写。
6. **Times New Roman 无更重字重/描边** → 参考文字比 `weight=bold` 更粗、更模糊（JPEG 栅格化），候选文字 SSIM=0.661；`text` 无 `stroke`/`weight>700` → 建议支持 `weight=800/900` 或 `stroke` 参数。
7. **无下标图元** → 参考 `T_s`/`V_s`/`A_s` 等为真下标；`math` 会变斜体，与参考粗正体不符 → 用 `sub` 宏（两个 `text`）手工排下标 → 建议 `text` 支持 `sub=`/`sup=` 或 `script` 原子。
8. **`text` 无字距/下划线偏移控制** → 参考标签宽度与候选差 ~4%（如 `Intra-sample contrast` 参考 107.5px vs 候选 111.7px），无法用 `letter-spacing` 微调 → 建议 `text` 增加 `tracking`/`ls` 参数。
9. **`wave` 只画正弦曲线** → 无法表达音频波形包络（见 1）→ 建议扩展 `wave` 支持 `fill=1` 与振幅序列。
10. **无软边/模糊图元** → 参考是 JPEG 压缩图，边缘有 1–2px 模糊；候选矢量边缘锐利，SSIM 窗口对 1px 偏移敏感（这也是 0.81 与 0.85 差距的一部分）→ 建议提供 `blur`/`soften` 或允许 `opacity` 过渡，或在 benchmark 中说明 SSIM 对锐利矢量的系统性偏差。

## 5. 用到的图元与宏

- **原生图元**：`canvas`、`rect`、`ellipse`、`path`（含 `arrow=end`）、`poly`、`text`、`use`。
- **宏（`def` / `use`）**：
  - `card3`：三层堆叠卡（粉后 / 蓝中 / 彩色前），用于 `topcard`、`container`、`stack`。
  - `pill`：圆角胶囊 + 居中粗衬线标签（`stroke=none`），用于 BERT/Vision/Audio、MLP、Unimodal MLP、NT-Xent Loss、concat 等。
  - `sub`：主字母 + 下沉下标（粗正体衬线），用于 `T_s`/`V_s`/`A_s`/`T_d`/`V_d`/`A_d` 及容器内标签。
  - `cbox`：白描边小色块 + 下标标签，用于对比面板内的 6 个小盒（左右面板各 2 行 × 3 个）。
- **颜色**：绿 `#9cba63`、蓝 `#4aacc6`、橙 `#f59d55`、紫 `#aa99bc`、粉 `#dc928a`、灰 `#d8d8d8`、深灰/黑 `#1f1f1f`/`#000000`、白 `#ffffff`。
- **字体**：`canvas font=times`（Times New Roman Bold），与参考粗衬线字形一致。

## 6. 结论

- `verify --fast --strict` **通过**（meanAbs 11.55 ≤ 14，inkIoU 0.898 ≥ 0.45）。
- Benchmark 像素门 **仅 SSIM 未过**：0.8099 < 0.85（差 0.0401）；IoU 0.9309、MAE 0.0430、结构门（text 86 / geom 130 / image 0）均通过。
- 主要差距来自：对比面板小号下标文字与虚线相位（亏损 0.040）、顶部卡照片/波形/虚线（0.029）、容器与投影层 1px 级描边/圆角（0.034）、堆叠卡 5 层描边（0.010），以及锐利矢量 vs JPEG 模糊参考的系统性 SSIM 偏差。
- 未修改任何阈值、脚本或共享文件；仅新增 `benchmark/candidates/A01_hand.sema` 与本报告。
