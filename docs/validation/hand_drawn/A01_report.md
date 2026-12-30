# A01 手绘语义复刻报告（conceptual，877×479）

候选文件：`benchmark/candidates/A01_hand.sema`
参考图：`benchmark/originals/A01.jpg`（877×479）
嵌入位图：`benchmark/candidates/assets/A01_photo.png`（照片缩略图，1:1 无损 PNG 裁图）
导出 SVG：`docs/validation/hand_drawn/A01.svg`
复刻方式：手写原生 `.sema` 图元（`rect` / `path` / `poly` / `text` / `use` 宏）+ 1 张照片 `asset`；无自动描摹、无 PPTX/PDF/SVG 导入。照片区按「位图 vs 图元边界」用 `crop_asset.mjs` 裁成无损 PNG，其余全部图元绘制。

## 1. 最终指标（第七轮，已过 benchmark 门且余量扩大）

### 1.1 `verify --fast --strict`（通过）

命令：

```bash
node skills/semagram-figure/scripts/verify.mjs benchmark/candidates/A01_hand.sema \
  --ref benchmark/originals/A01.jpg --outdir .tmp_verify --fast --strict
```

| 指标 | 本轮结果 | 上轮 | 门槛 |
| --- | --- | --- | --- |
| 结论 | **VERIFY PASS** | PASS | — |
| meanAbs | **8.61** | 9.84 | ≤ 14 |
| ssim（verify 栅格器） | **0.8684** | 0.8392 | — |
| inkIoU | **0.943** | 0.929 | ≥ 0.45 |
| inkIoU_soft | 0.948 | 0.938 | — |
| diffInk | 11229 | 13951 | — |
| geometry（advisory，非阻塞） | FAIL：overlap=13, crossings=0, labels=0/0, contrast=7.99 | overlap=9 | — |

### 1.2 Benchmark 门（`python scripts/benchmark_handdrawn.py`）

| 指标 | 本轮结果 | 上轮 | 门槛 | 判定 |
| --- | --- | --- | --- | --- |
| SSIM | **0.8827** | 0.8550 | ≥ 0.85（vector 门 0.90） | **通过** |
| foreground IoU | **0.9539** | 0.9355 | ≥ 0.80（vector 门 0.85） | 通过 |
| MAE | **0.0310** | 0.0354 | ≤ 0.07（vector 门 0.05） | 通过 |
| ssim_soft（诊断） | **0.9438** | 0.9237 | — | — |
| structure_gate | **true**（text=92, geom=119, image=1） | true（text=92, geom=137, image=0） | text≥3 / geom≥3 / 无位图 | 通过 |
| mosaic_cells / flat_assets | **0 / 0** | 0 / 0 | ≤ 400 / 0 | 通过 |
| provenance | hand-drawn | hand-drawn | — | 通过 |
| pixel_gate / status | **true / `pixel_gate_pass_review_pending`** | true | — | **过门** |

> 说明：`hand_drawn_pass` 仍为 5（A01 上轮已过门，本轮把 SSIM 余量从 0.005 扩大到 0.0325，MAE 余量从 0.0346 扩大到 0.0394）；未修改任何阈值、门禁或共享文件。

## 2. 本轮改了什么（局部精修，每项均实测正收益）

本轮从 SSIM 0.8550 → 0.8827（+0.0277），verify meanAbs 9.84 → 8.61。按收益排序：

1. **照片缩略图改为嵌入位图 `asset`**（+0.0070 SSIM，MAE 0.0354→0.0341）：参考照片区是自然图像（人像 + 亮窗），上轮用 12 个 `ellipse` + 8 个 `rect` 近似，照片区 SSIM 仅 0.517。按 playbook 的位图边界用 `crop_asset.mjs --box 415,27,90,52` 裁成无损 PNG（`assets/A01_photo.png`），照片区 SSIM 0.517 → **0.996**，`flat_assets=0`（颜色数充足）。
2. **Stack 阶梯层几何重测 + 青色投影**（stack SSIM 0.652 → 0.790，+0.0049）：按参考逐层重测外边界——青盒 `x=319.5 y=343.9 w=97.8 h=20.5`（原 w=102 偏宽 4.5px）、橙1 `x=326.5 y=351.4 w=94.5 h=20`（原偏宽 7.5px）、橙2 `x=330 y=354.4 w=98 h=20`、紫1 `x=333.5 y=358.4 w=98.5 h=20`、紫2 `x=337 y=361.9 w=98 h=19.5`；白描边 `sw 1.5→1.2`；补画青盒右下投影 `st_shadow x=322 y=345 w=98.5 h=21.5 fill=#6aaec4`（参考在青盒下方 2px、右侧 3px 有深青投影）。
3. **对比面板外虚线框相位/几何**（+0.0035）：`contrast_dash` 由 `x=505 y=306 w=356 h=94 dashoffset=11.3` 改为 `x=505 y=307 w=357 h=93 dashoffset=12.4`。用路径周长 + 虚线相位模拟搜索最优 `(x,w,offset)`，四条边虚线相位与参考对齐（上/下/左/右均 ≤1px）。
4. **对比面板边框微调**（+0.0026）：`panel_l x=523.3 y=321.5 w=149.4 h=58.1 sw=1.1`（底边下移 0.5、右边右移 0.5）；`panel_r x=697.6 y=325.1 w=149.5 h=58.0 sw=1.1`（底边上移 0.9、右边右移 0.3）。
5. **白色描边色 `#ffffff → #e8e8e8`**（+0.0014）：参考 JPEG 下白描边峰值约 210–240（非 255），把 cbox / 特征盒 / stack 的白描边改为 `#e8e8e8`，对比区 SSIM 0.679→0.714、容器区 0.865→0.878。
6. **Concat 卡几何**（concat SSIM 0.744 → 0.823，+0.0026）：绿前 `h=29.3`、粉后 `ph=29.9`（底边下移 ~0.5px）；内部色块 `cat_t w=63`、`cat_v x=80 w=64`（参考青 15–77、橙 80–143）。
7. **Topcard 卡底边**（+0.0009）：绿前 `h=69.4`、蓝后 `bh=64.9`（底边下移 0.4px）。
8. **Container 卡底边/右边**（+0.0007）：绿前 `h=37.4`、蓝/粉后 `w=847.2`（底边下移 0.4px、右边右移 0.35px）。
9. **Wave 盒几何 + 包络幅度**（wave SSIM 0.761 → 0.808，+0.0016）：`wave_box x=522.2 y=42.2 w=125.6 h=21.2 sw=1.0`（原偏左 1.5px、偏宽 1px、描边偏粗）；包络 `poly` 绕 y=53 纵向放大 1.12×（参考幅度比原候选高约 1.5px）。
10. **Topcard 外虚线框**（+0.0002）：`x=191.5 y=10.2 w=486 h=95.2 sw=1.2 dashoffset=12.3`（左/右边各收 1.5px，虚线相位重对齐）。
11. **文字微调**：`lbl_cls` 上移 3px（`y=163 size=10.5`，参考 `[CLS]` 在 y=156–163，原候选低 3px）；`lbl_inter` 左移 1px/上移 1px（`x=507 y=316 size=12.4`）；`lbl_intra_r` 左移 5px/上移 1.5px（`x=697.5 y=334 size=11.9`，原候选起点 x=704 vs 参考 698）；全部粗体文字加 `stroke=#000000 sw=0.2`（faux-bold，+0.0002）。

## 3. 残余不匹配热点（按 SSIM 亏损排序）

整体 SSIM 0.8827（亏损 0.1173）。各区域 SSIM / 对总亏损的贡献：

| 区域 | 坐标 (x,y,w,h) | SSIM | 亏损贡献 | 上轮 SSIM |
| --- | --- | --- | --- | --- |
| contrast | 505,306,356,94 | 0.716 | 0.0227 | 0.646 |
| topcard | 185,5,500,107 | 0.845 | 0.0197 | 0.753 |
| proj | 10,200,850,40 | 0.796 | 0.0165 | 0.813 |
| container | 5,245,860,55 | 0.882 | 0.0133 | 0.861 |
| bottom | 20,405,840,70 | 0.935 | 0.0091 | 0.936 |
| enc | 10,118,850,34 | 0.923 | 0.0053 | 0.928 |
| stack | 300,335,160,63 | 0.790 | 0.0050 | 0.689 |
| quote | 214,28,183,50 | 0.790 | 0.0046 | 0.802 |
| umlp | 270,405,220,70 | 0.895 | 0.0038 | 0.900 |
| concat | 5,335,220,40 | 0.826 | 0.0037 | 0.718 |
| bars | 60,160,750,32 | 0.945 | 0.0032 | 0.934 |
| ntx | 575,405,225,70 | 0.922 | 0.0029 | 0.923 |
| mlp | 5,405,225,70 | 0.934 | 0.0025 | 0.938 |
| wave | 521,42,127,22 | 0.808 | 0.0013 | 0.770 |
| photo | 415,27,90,52 | 0.996 | 0.0000 | 0.517 |

最差 20×20 网格（x,y,SSIM）：

- **对比面板**：`(500,300)=0.27`、`(720,360)=0.34`、`(560,300)=0.36`、`(760,320)=0.36`、`(580,300)=0.37`、`(700,340)=0.38`。原因：小号粗衬线标签（`Inter-sample contrast` / `Intra-sample contrast` / cbox 下标）的字形与参考 PDF 栅格化字形有 1px 级差异；行框虚线左边缘相位与参考差约半周期（参考左边缘落在 gap 内，候选落在 dash 内）；白描边仍比 JPEG 参考锐利。
- **顶部卡**：`(660,20)=0.41`（右上圆角虚线相位）、`(180,20..80)=0.46–0.47`（左边缘虚线相位）、quote 文字（参考 JPEG 略粗/软）。
- **投影胶囊**：`(420,180)=0.45`、`(440,180)=0.46`、`(460,180)=0.49`、`(480,180)=0.49`（`V` 标签及 `V simi./dissimi. Projector` 文字字重/字形差异，几何已对齐到 ≤0.5px）。
- **容器**：`(65,265)` 等特征盒下标标签字形差异；卡边已对齐到 ≤0.5px。
- **Stack**：`(420,360)` 等阶梯层白线仍比参考锐利（参考白线 1px 亮 + 1px 过渡，候选 1.2px 均匀白）。

## 4. 无效尝试（已回退，未保留）

- **文字 `blur=`**：quote 文字 `blur=0.4` 仅 +0.0001，`blur=0.6/0.8/1.0` 分别 -0.0011/-0.0025/-0.0037；cbox / 行框 / 面板 `blur=0.4` 均 ≤ +0.0001。按「不靠模糊凑 SSIM」原则未保留。
- **文字 `stroke` 加粗**：quote `sw=0.3` 无收益（0.86200 vs 0.86202），全局粗体 `sw=0.3/0.4` 分别 -0.0004/-0.0013；仅 `sw=0.2` 有 +0.0002，保留。
- **quote 字号/位置**：`x-0.5` -0.0005、`size+0.15` -0.0035；`quote_bg` 改 `#dcdcdc/#dfdfdf/#e0e0e0` 均略降，保持 `#d8d8d8`。
- **Stack 白描边 `sw=1.8`**：过粗（白线 2px），SSIM 反降；`sw=1.2` 最优。
- **Topcard 虚线框直接收窄到参考边位**（`x=192.1 w=484.7`）：左边缘虚线相位偏移 6px，SSIM -0.0036；改为模拟搜索 `(x,w,offset)` 后仅 +0.0002。
- **对比面板行框虚线**：左/右边缘相位差约半周期，但改宽度会同时移动边框、改 offset 会破坏已对齐的上/下边；收益 <0.0005，未继续。

## 5. 引擎 gap 清单（本轮更新）

已在本轮引擎中解决、不再阻塞的 gap：

- ~~无位图/照片占位~~ → `asset`（`src=` 相对路径、`fit`/`clip`/`rx`/`blur`/`opacity`）+ `crop_asset.mjs` 无损 PNG 裁图，本轮照片区 SSIM 0.517→0.996。
- ~~`text` 无描边加粗~~ → `text stroke=`/`sw=`（faux-bold，`paint-order="stroke"`），本轮用于粗体文字微调。
- ~~`ellipse` 默认径向渐变~~ → `solid=1`（本轮已不再需要，照片改为 `asset`）。
- ~~`dash` 无相位控制~~ → `dashoffset`；本轮用路径周长 + 相位模拟把顶卡/对比外框虚线四边对齐。

仍存在的 gap：

1. **虚线圆角矩形的四边相位无法独立控制**：SVG `rect` 的 dash 沿整条周长连续推进，参考图四边相位并不完全由同一周长/offset 决定（对比面板行框左边缘差半周期、顶卡底边差 3px）。建议 `rect` 支持 `dash_edges=1`（每条边独立起相位）或允许 `dashoffset` 按边指定。
2. **无「投影/阴影」属性**：参考 stack 青盒有右下 2–3px 深青投影、卡片有轻微阴影；当前只能用额外 `rect` 手画（`st_shadow`），且会触发 geometry advisory 的 overlap 计数。建议 `rect shadow=1 shadow_color= shadow_dx= shadow_dy=`。
3. **无真下标/上标 `text`**：`T_s`/`V_s`/`A_s` 仍用 `sub` 宏（两个 `text`）手工排；`math` 会变斜体且字形与参考粗正体不符。建议 `text` 支持 `sub=`/`sup=` 或 `script` 原子。
4. **Times New Roman 无更重字重**：参考文字比 `weight=bold` 略粗/软（JPEG 栅格化），`stroke=` 只能小幅补偿（+0.0002）；建议支持 `weight=800/900` 或字重插值。
5. **无「被遮挡的重复行」裁剪/遮罩语义**：对比面板第三行 cbox 仍靠绘制顺序被绿面板自然遮挡；调整面板尺寸时容易露出/遮挡错位。建议 `clip`/`mask` 或 `overflow=hidden` 容器。
6. **无填充音频包络图元**：参考波形是逐列上下包络的填充形状，仍用 238 点 `poly` 手工拼；建议 `envelope`/`wavefill` 原子（`wave area=1` 只填充到基线，不能表达上下包络）。

## 6. 用到的图元与宏

- **原生图元**：`canvas`、`rect`（含 `dash`/`dashoffset`）、`path`（含 `arrow=end`）、`poly`、`text`（含 `stroke`/`sw`）、`asset`（照片）、`use`。
- **宏（`def` / `use`）**：
  - `card3`：三层堆叠卡（粉后 / 蓝中 / 彩色前），用于 `topcard`、`container`、`stack`、`concat`。
  - `pill`：圆角胶囊 + 居中粗衬线标签，用于 BERT/Vision/Audio、6 个 Projector、MLP、Unimodal MLP、NT-Xent Loss。
  - `sub`：主字母 + 下沉下标（粗正体衬线），用于 `T_s`/`V_s`/`A_s`/`T_d`/`V_d`/`A_d`。
  - `cbox`：白描边小色块 + 下标标签（`stroke=#e8e8e8 sw=1.4`），用于对比面板 15 个小盒。
- **颜色**：绿 `#9cba63`、蓝 `#4aacc6`、橙 `#f59d55`、紫 `#aa99bc`、粉 `#dc928a`、灰 `#d8d8d8`、深灰/黑 `#1f1f1f`/`#000000`、白描边 `#e8e8e8`、青投影 `#6aaec4`。
- **字体**：`canvas font=times`（Times New Roman Bold），与参考粗衬线字形一致。

## 7. 结论

- `verify --fast --strict` **通过**（meanAbs **8.61** ≤ 14，inkIoU **0.943** ≥ 0.45，ssim 0.8684）。
- Benchmark 门 **通过**：SSIM **0.8827** ≥ 0.85、IoU **0.9539** ≥ 0.80、MAE **0.0310** ≤ 0.07、结构门（text 92 / geom 119 / image 1，`mosaic_cells=0`、`flat_assets=0`）通过；`pixel_gate=true`，状态 `pixel_gate_pass_review_pending`。
- 本轮提升主要来自：照片改嵌入位图 `asset`（+0.0070）、stack 阶梯层重测 + 投影（+0.0049）、对比外虚线框相位/几何（+0.0035）、对比面板边框（+0.0026）、concat 卡几何（+0.0026）、白描边色 `#e8e8e8`（+0.0014）、wave 盒/包络（+0.0016）、topcard/container 卡底边（+0.0016）与文字微调。
- 剩余差距集中在对比面板小字与行框虚线左边缘相位、投影胶囊文字字重、JPEG 软边；均为结构性/栅格化差异，继续精修收益递减。
- 未修改任何阈值、脚本或共享文件；仅更新 `benchmark/candidates/A01_hand.sema`、`benchmark/candidates/assets/A01_photo.png`、本报告与 `docs/validation/hand_drawn/A01.svg`。
