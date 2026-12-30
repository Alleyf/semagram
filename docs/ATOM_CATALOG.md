# 原子几何元素目录（Atom Catalog）

本目录记录语义手画复刻沉淀下来的原子图元、图标原子与宏模式，以及从 6 张并行复刻（A01 / A03 / F01 / P01 / S01 / T03）
的 gap 清单里提炼出的引擎改进与待办。粒度原则见 `docs/REPLICATION_PLAYBOOK.md` 第 5 节：

- **原子 = 不可再分的基础图元**（`rect` / `circle` / `ellipse` / `line` / `poly` / `path` / `text` / `math` / `arrow` /
  `brace` / `wave` / `zone` / `banner` …）**或自包含的图标/贴图/logo**（`icon kind=…`），整体使用、不再拆。
- **不是原子**：中间复合体（「带标题和箭头的卡片」「一个面板」）——由原子经 `def/use` 宏或 group 组合，不新增图元。
- 判定顺序：能再拆成更小且仍有独立语义的图元 → 不是原子；拆开后不能作为整体复用 → 保持整体（icon/logo）；
  在 ≥2 张不同图里重复出现 → 才值得沉淀为原子或宏。

## 1. 基础图元

| 图元 | 关键属性 | 适用图型 | 实测参数（来自手画复刻） |
| --- | --- | --- | --- |
| `rect` | `x y w h rx fill stroke sw dash dashoffset label rot shadow` | 全部 | 直角框显式 `rx=0`；默认 `rx=8`、`stroke=#111827 sw=1.3`，手画时逐条覆盖；`dash="10,6"` + `dashoffset` 对齐虚线相位；`shadow="dx,dy,blur,opacity"` 可配置阴影（`shadow=1` 默认 `2,2,3,0.18`） |
| `circle` / `dot` | `cx cy r fill stroke sw alpha label dash dashoffset shadow` | 节点、图例点 | 节点环 `r=13 sw=2.6`；`alpha` 仅 `circle`/`poly` 支持；`fill=radial:c0->c1` 径向渐变；`dash`/`dashoffset` 描边虚线 |
| `ellipse` | `cx cy rx ry fill stroke sw alpha blur solid opacity dash dashoffset rot shadow` | 软色块、token 椭圆 | 软色块用 `alpha=0.45 blur=12`（径向渐变）；`fill=radial:c0->c1` 显式径向渐变；**新增 `solid=1`** 输出纯色填充（可配 `opacity`），用于 token/圆点类椭圆 |
| `line` | `x1 y1 x2 y2 stroke sw dash dashoffset arrow arrow_size` | 连线、下划线、坐标轴 | **新增**：文档早已列出但引擎缺分支；直线/箭头不再必须写 `path d="M..L.."` |
| `path` | `d fill stroke sw dash dashoffset arrow arrow_size` | 曲线、箭头、图标轮廓 | `arrow_size` 独立于 `sw`（默认 6，按 `sw` 缩放）；`dashoffset` 控制虚线相位 |
| `poly` | `pts fill stroke sw alpha` | 旋转矩形、波形包络、多边形 | 旋转矩形用 4 点 `poly`（`rect rot` 只转 label）；音频包络 238 点 `poly` |
| `brace` | `x y h w dir stroke sw` | 分组标注、区间 | 竖向 `dir=left/right`；**新增横向 `dir=up/down`**（`w` 跨度、`h` 深度），用于引脚/柱状图上方括号 |
| `wave` | `x y w h rx pad cycles amp_px t0 t1 frame color wave_sw` | 信号/波形示意 | `frame=0` 无边框；`t0/t1` 截取相位窗口；填充包络仍需 `poly` |
| `text` | `x y size font weight color align rot underline letter_spacing halo halo_width shadow text` | 全部 | **新增 `letter_spacing`（别名 `ls`）** 匹配参考字宽；**修复**：元素级 `font=` 现在优先于 canvas `font=`（canvas 只设默认字体）；`halo=<color>` 同色描边垫底提升彩色底可读性；`shadow=` 可配置阴影 |
| `math` | `x y size expr align color weight halo halo_width shadow` | 公式、符号 | 单字母默认斜体；正体粗体 token 用 `text` + 下标双 text 宏；`halo=` 光晕、`shadow=` 可配置阴影；round 11 补齐 `\kappa`/`\varphi`/`\vartheta`/`\chi`/`\zeta`/`\eta`/`\iota`/`\nu`/`\xi`/`\upsilon`/`\varrho`/`\varsigma`/`\varpi`/`\Re`/`\Im`/`\aleph`/`\triangle`/`\square`/`\diamond`/`\blacksquare`（SVG 与 OMML 均渲染为 Unicode，不留字面反斜杠） |
| `icon` | `kind x y size color accent style shadow` | 图标/logo | **新增 `accent` 第二色**（`robot` 机身/天线、`doc_search` 放大镜）；**新增 `style=line|duotone|filled`**（默认 `line` 不变；`duotone` 浅色圆角底 + 主色描边；`filled` 主色实心圆角底 + 白色字形）；`size>=40` 描边按比例加粗（`size=56` ×1.16，上限 ×1.4）；见第 2 节 |
| `illustration` | `kind x y size color accent fill shadow opacity`（或 `w h`；`network n=`、`search_tree depth= highlight=`、`quadrant labels=`、`radial n=`、`stack_cards n=`、`render_grid n=`、`waveform bars=`、`matrix n=`、`file_stack n=`、`step_badge n= text= r=`、`packet_dots n=`） | teaser/主图主视觉、彩色插图 | **31 个多色矢量插图**（24×24 坐标系，按 `size/24` 缩放，视觉描边约 2px）：`robot book network search_tree document database brain magnifier lightbulb chart gear cloud server user folder flask quadrant radial stack_cards photo_frame render_grid waveform point_cloud matrix file_stack step_badge`；SVG `<g data-prim="illustration" data-kind="…">`，PPTX 走 `shared` 片段导出原生形状；见第 2.1 节 |
| `panel` | `x y w h fill stroke sw rx title title_color title_size title_align title_style=text\|bar\|line accent bar_color bar_h accent_w pad weight shadow dash opacity` | 粉彩面板/卡片、teaser 分区 | **新增快捷原子**：粉彩圆角底 + 细描边 + 可选标题（默认 `rx=12 sw=1.2`，标题无衬线粗体）；`title_style=bar`（默认）画高饱和标题条 + 白/深色标题（仪表盘风格）；`text` 只画深色标题 + 可选 `accent=` 细强调线；`line` 顶部画 3.5px 同色系强调线 + 深色标题；SVG 与 PPTX 均导出原生圆角矩形 + 文本/形状；`rect`/`zone` 的 `fill=` 仍可直接用粉彩色 |
| `dot_row` | `x y n= r= gap= colors= active= active_color= stroke= sw= labels= label_size= label_color=` | packet/token/序列示意 | **新增**：一行 n 个可编辑 `<circle>`（`x y` 为第一个圆心，`gap=` 圆心距默认 14，`r=` 默认 5）；`active="1,3,5"` 1-based 高亮；`labels=` 在每个点下方标注；SVG 与 PPTX 共用 |
| `chip_row` | `x y items= w= h= gap= rx= colors= fill= stroke= sw= size= color= weight=` | token/字段/标签序列 | **新增**：每个芯片一个圆角矩形 + 居中文本（可编辑）；`colors=` 逐芯片循环着色，省略用 `fill=`；SVG 与 PPTX 共用 |
| `code` | `x y w= h= lines= title= size= line_numbers= fill= stroke= sw= rx= pad= color=` | 论文代码片段/伪代码 | **round 13 新增**：等宽代码块（`lines=` 用 `
` 分行），可选文件名条、行号、关键字/字符串/注释/数字着色；SVG 与 PPTX 共用 |
| `table` | `x y w= cols= rows= header= size= row_h= align= zebra= fill= header_fill= zebra_fill= stroke= sw= rx= pad=` | 实验数据表/对比表 | **round 13 新增**：表头 + 斑马行 + 行分隔线 + 对齐（`rows=` 用 `;` 分行、`|` 分列）；SVG 与 PPTX 共用 |
| `badge` | `x y w h text fill color size rx icon stroke sw pad icon_size icon_color` | OSS 徽章、状态标签、版本/许可标签 | 圆角小标签 + 居中文本 + 可选 `icon=`；`w` 省略时按文本+图标自动宽度；SVG 与 PPTX 均导出原生形状 |
| `zoom_callout` | `x y w h tx ty tw th label label_size label_color weight stroke sw rx fill src_fill dash cone` | 局部放大呼出（细节 inset）、机制细节展开 | **round 28 新增**：源框 + 目标面板 + 两条发散连线（自动配对最近的两个角）+ 可选楔形底（`cone=0` 关闭）+ 可选 `label=`（目标面板左上角带底标签）；目标底色默认取描边色 92% 浅 tint；目标面板须 ≥1.5× 源框面积、≥80×60、不与源框重叠；SVG `<g data-prim="zoom_callout">`，PPTX 走 `shared` 片段导出原生形状 |
| `status_badge` | `x y text status size h pad rx w icon icon_size gap fill color stroke sw weight` | 状态/属性微徽章（冻结/可训练/Ours/通过/失败/警告/信息） | **round 28 新增**：粉彩药丸 + 前置状态图标 + 短标签；`status=ok\|fail\|warn\|info\|frozen\|train\|ours\|new\|neutral` 决定底色/墨色/图标；`size` 吸附到 12/16/20/24/28；`h` 默认 `size+8`；文字 ≤18 字符；SVG `<g data-prim="status_badge">`，PPTX 走 `shared` 片段导出原生形状 |
| `asset`（三路回填槽位） | `id x y w h semantic=photo_sample\|teaser_sample\|data_bitmap\|logo\|icon\|illustration kind= seed= prompt= query= colors= color= genw= genh= src= fit= clip= rx= opacity= blur= shadow=` | 真实证据位图（teaser 样例、频谱/波形/点云/特征图、logo/图标） | **round 29 新增**：槽位声明不写 `src`，`node bin/asset-backfill.mjs backfill <file.sema> [--online]` 解析三路 provider（imagegen / python / registry）→ `assets/cache/<sha256>.<ext>` + `assets/cache/manifest.json`（id/semantic/provider/query_or_prompt/source_url/seed/license/width/height/sha256/is_synthetic）→ 回填 `src=`；引擎把槽位语义映射为 `data-semantic`（asset_thumbnail / asset_data / asset_logo）；`style-audit` 校验白名单 + sha256 溯源 + 合成位图标注；offline-only 缓存缺失显式报错 |
| `zone` / `banner` | `x y w h rx fill stroke dash dashoffset shadow` / `x y w h fill` | 分区底、侧边标题条 | 分区底 `rx=12`；`banner` 竖排标题 |
| `block_arrow` | `x y w h dir c0 c1 alpha stroke` | 流程箭头、渐变条 | 唯一原生渐变图元（`c0→c1`） |
| `box3d` / `slab` / `bubble` / `op` / `vec` / `vec_col` | 见 `docs/DSL_SPEC.md` | teaser、pipeline、taxonomy | 3D 里程碑块、算子徽章、向量条 |

## 2. 图标原子（`icon kind=…`）

自包含、整体复用、不再拆。原有 25 个：`lock flame cpu database brain check warn robot user cross tick gear graph
doc_search plus_badge gavel scale shield scroll bulb scissors checklist q_bubble sync hazard`（另有 `db gpu server
clock chart` 走专用分支）。未知 `kind` 不再静默回退 `cpu`：编译期 lint 报 `未知 icon kind: …（已回退为 cpu）`。

**新增 3 个**（来自 S01 / F01 / T03 的 gap 清单，均为自包含图标）：

| kind | 形状 | 来源图 | 说明 |
| --- | --- | --- | --- |
| `tools` | 锤子 + 扳手交叉 | S01（×2） | 工具/编辑类图标；`accent` 给手柄上色 |
| `search` | 放大镜 | S01（×2） | 独立放大镜；`doc_search` 保留文档+放大镜组合 |
| `pin` | 地图定位针 | F01（×5） | 位置/实体标注 |

`robot` / `doc_search` 支持 `accent` 第二色（`icon kind=robot color=#1f2937 accent=#f97316`）。

**样式（round 10）**：`icon` 新增 `style=line|duotone|filled`（默认 `line` 与旧行为一致）。`duotone` 在 24×24 图标下垫一层主色浅色圆角底（`rx=5.5`）+ 主色描边字形；`filled` 用主色实心圆角底 + 白色字形（`accent=` 显式给出时保留辅色）；`db/gpu/server/lock/clock/chart` 专用分支同样支持（round 11 起内部形状统一包进 `<g data-prim="icon" data-kind="…">`，`style-audit` 跳过其内部线宽/圆角/填充；`duotone` 在专用图标上同样输出主色浅色圆角底）。`size>=40` 时描边按 `1 + (size-40)/100` 加粗（上限 ×1.4，`size=56` → ×1.16），避免大尺寸显得单薄；`shadow=` 可配置阴影。`chart`（round 12 补齐）画坐标轴 + 三根柱，此前会静默回退 `cpu`。

### 2.1 彩色插图原子（`illustration kind=…`，round 10–11）

面向「按描述生成」路径的 teaser/主图主视觉：多色、带填充与细节，在 48–160px 下清晰有质感。统一属性：
`x y size`（或 `w h`，默认 96px）、`color=`（主色）、`accent=`（辅色）、`fill=`（浅底色）、`shadow=`（复用阴影滤镜）、`opacity=`。
每个插图在 24×24 坐标系绘制，按 `size/24` 缩放；描边宽度按 `2.0/scale` 反算并钳制到 `[0.32, 1.5]`，使渲染后的视觉线宽稳定在约 2px。
SVG 输出 `<g transform="translate(...) scale(...)" data-prim="illustration" data-kind="…">`；PPTX 加入 `shared` 集合，经原生片段路径导出为可编辑形状/自由曲线（无 approximation；`opacity=` 在 trace 标 `opacity`）。

| kind | 画面 | 可配参数 | 默认主色/辅色 |
| --- | --- | --- | --- |
| `robot` | 橙色机身、天线、眼睛、耳朵、手臂、轮子 | — | `#f97316` / `#38bdf8` |
| `book` | 蓝色封面、书页、书签、封面徽章 | — | `#2563eb` / `#f59e0b` |
| `network` | 彩色节点 + 连线（分层排布） | `n=` 节点数 3–12（默认 6） | `#6366f1` / `#f59e0b` |
| `search_tree` | 根节点 + 分支 + 叶子 | `depth=` 1–3（默认 2）、`highlight=left|right` 高亮路径 | `#0ea5e9` / `#f97316` |
| `document` | 纸张、折角、文本行、勾选徽章 | — | `#3b82f6` / `#f59e0b` |
| `database` | 圆柱 + 分层 + 指示灯 | — | `#0d9488` / `#f59e0b` |
| `brain` | 双色脑半球 + 脑回 + 分区点 | — | `#ec4899` / `#8b5cf6` |
| `magnifier` | 放大镜 + 镜片高光 + 星芒 | — | `#2563eb` / `#f59e0b` |
| `lightbulb` | 灯泡 + 光芒 + 灯座 | — | `#f59e0b` / `#fde047` |
| `chart` | 卡片内柱状图 + 折线趋势 | — | `#10b981` / `#f97316` |
| `gear` | 主齿轮 + 辅齿轮 | — | `#64748b` / `#f59e0b` |
| `cloud` | 云 + 服务器 | — | `#38bdf8` / `#6366f1` |
| `server` | 三层机架 + 指示灯 | — | `#475569` / `#22c55e` |
| `user` | 人物头像卡片 | — | `#6366f1` / `#f59e0b` |
| `folder` | 文件夹 + 纸张 + 标签 | — | `#f59e0b` / `#3b82f6` |
| `flask` | 烧瓶 + 液体 + 气泡 | — | `#8b5cf6` / `#22c55e` |
| `quadrant` | 2×2 象限图：四象限粉彩底 + 中心徽章/圆点 | `labels="A,B,C,D"` 四象限标签（默认无字） | `#6366f1` / `#f59e0b` |
| `radial` | 径向分类图：中心圆 + 外环节点 + 连线 | `n=` 4–10（默认 6） | `#0ea5e9` / `#f97316` |
| `stack_cards` | 3D 倾斜堆叠卡片（浅→深同色系） | `n=` 2–5（默认 3） | `#6366f1` / `#f59e0b` |
| `photo_frame` | 白边相框 + 内阴影 + 天空/太阳/山形剪影/水面 | — | `#38bdf8` / `#f59e0b` |
| `render_grid` | 渲染小图网格：每格双色渐变底 + 简单几何体 | `n=` 2–3（默认 2，即 2×2/3×3） | `#6366f1` / `#f97316` |
| `waveform` | 音频/信号波形：对称包络竖条 | `bars=` 6–40（默认 18） | `#0ea5e9` / `#8b5cf6` |
| `point_cloud` | 3D 点云：坐标轴 + 深度大小/颜色变化的散点 | — | `#6366f1` / `#f43f5e` |
| `matrix` | 矩阵网格：n×n 彩色格子 + 行列刻度 | `n=` 3–6（默认 4） | `#0d9488` / `#f59e0b` |
| `file_stack` | 3–4 张错位叠放的文档/pcap 文件：折角 + 文本行 + 强调色徽章 | `n=` 3–4（默认 3） | `#3b82f6` / `#f59e0b` |
| `step_badge` | 编号圆形徽章：主色圆 + 内环 + 居中编号（深底白字/浅底深字） | `n=` 默认 1 或 `text="1"`、`r=` 5–11（默认 9.2） | `#2563eb` / `#f59e0b` |

示例：`illustration kind=robot x=40 y=30 size=96 shadow=1`、`illustration kind=network x=200 y=30 size=96 n=9`、`illustration kind=search_tree x=360 y=30 size=96 depth=3 highlight=left`、`illustration kind=quadrant x=40 y=30 size=96 labels="Q1,Q2,Q3,Q4"`、`illustration kind=radial x=200 y=30 size=96 n=8`、`illustration kind=waveform x=360 y=30 size=96 bars=24`。

### 2.2 粉彩面板（`panel`，round 10；`title_style` round 12）

`panel x=20 y=20 w=220 h=120 fill=#eff6ff stroke=#bfdbfe rx=14 title="Module" title_color=#1e3a8a shadow=1`
等价于「粉彩圆角底 + 细描边 + 可选标题」的快捷组合；需要更复杂内容时仍可直接用 `rect`/`zone` 的 `fill=` 粉彩色（如 `#eff6ff`/`#fef3c7`/`#fce7f3`/`#f0fdf4`/`#ede9fe`）加子元素。

**论文图标题样式（round 12）**：`title_style=text|bar|line`（默认 `bar`）。
- `bar`：面板顶部画高饱和标题条（`bar_color=` 或 `accent=` 或由 `fill` 派生的同色系饱和色，高 `bar_h=` 默认 `1.9×title_size`）+ 白/深色标题文字；仪表盘风格，`style-audit` 的 `headerBars` 会统计。
- `text`：只画深色标题文字（`#1e293b`）+ 可选 `accent=` 细强调线（标题下方 2px 下划线，宽 `accent_w=` 默认标题宽）。
- `line`：面板顶部画 3.5px 同色系强调线（`accent=` 或由 `stroke`/`fill` 派生）+ 深色标题文字。
- 论文图生成默认用 `text`/`line`，避免「仪表盘标题条」；SVG 与 PPTX 均导出原生形状/文本。

示例：`panel x=24 y=64 w=300 h=160 fill=#eaf4ff stroke=#1e293b sw=1.5 rx=16 title="Input" title_style=text accent=#1d4ed8`、`panel x=560 y=64 w=320 h=160 fill=#e9f8ee stroke=#1e293b sw=1.5 rx=16 title="Output" title_style=line`。

## 3. 宏模式（`def/use`，不进图元层）

复合结构一律用宏沉淀；`def` 宏体按缩进结束，**现在也兼容显式 `end` 行**（与 `docs/DSL_SPEC.md` 一致）。

| 宏 | 来源 | 组合 | 说明 |
| --- | --- | --- | --- |
| `card3` | A01 | 3 层 `rect` | 堆叠卡片（后层偏移） |
| `pill` | A01 | `rect rx=13` + `text` | 圆角胶囊标签 |
| `sub` / `cbox` | A01 | 2×`text` | 下标标签（`T_s`、`V_s`） |
| `lock` | A03 | `rect` + `path` | 锁图标 |
| `robot` | F01 / T03 | ~25 图元 | 橙色机器人（内置 `robot` 图标配色不同） |
| `ring` / `leaf` | F01 | `circle` / `path` | 图节点环、叶节点 |
| `tok` / `ftok` / `gdot` / `rdot` / `gcirc` / `rcirc` / `bcirc` / `bcircd` / `ztdot` / `ebox` | P01 | `circle`/`rect`/`path`/`text` | token 圆点、半红半蓝 `ztdot`、嵌入框 |
| `tools` / `magnifier` | S01 | `path`/`circle`/`line` | 工具与放大镜（引擎图标补齐后可改用 `icon`） |
| `ubuntu` / `android` | T03 | `circle`/`path` | 数据集 logo 近似 |

## 4. 本轮引擎改进（阶段 3）

| 改进 | 类型 | 证据（gap 来源） | 测试 |
| --- | --- | --- | --- |
| `line` 图元（含 `arrow`/`arrow_size`/`dash`/`dashoffset`） | 基础图元补缺 | S01 #2、T03 #6 | `tests/run_tests.mjs` §13 |
| `arrow_size` 独立控制箭头大小 | `path`/`line` 属性 | F01 #1、P01 #7、T03 #4、S01 #2 | §13 |
| `dashoffset` 虚线相位 | `rect`/`path`/`line`/`zone` 属性 | A01 #3、T03 #9 | §13 |
| `letter_spacing`（`ls`）字距 | `text` 属性 | S01 #7、A01 #8、A03 #4 | §13 |
| 元素级 `font=` 优先于 canvas `font=` | 渲染修复 | P01 #1、A03 #1 | §12 / §13 |
| `ellipse solid=1` 纯色填充 | `ellipse` 属性 | P01 #2 | §13 |
| `brace dir=up/down` 横向括号 | `brace` 扩展 | F01 #7 | §13 |
| `icon accent` 第二色 + `tools`/`search`/`pin` | 图标原子 | S01 #5、F01 #5/#6 | §13 |
| `def/use` 兼容显式 `end` | 解析器修复 | S01 #8、A03 #5 | §13 |
| `line` 进入 PPTX 原生导出（`shared` 片段路径） | 导出补齐 | — | §13 `exportNativePptx` |
| `rect fill=c0->c1 dir=right|down|left|up` 线性渐变（SVG + PPTX `gradFill`） | `rect` 属性 | S01 #1、T03 #1、P01 #3、A03 #3 | `tests/run_tests.mjs` §14 |
| `heatmap values="v0,v1,…"` 内联数值（可配 `vmin`/`vmax` 归一化） | `heatmap` 属性 | A03 #3 | §14 |
| 宏/布局展开后行号仍指向源文件行（`def` 体行、`use` 行、`row/col/grid/stack/dag` 子行） | 解析器修复 | F01 #3、P01 #8 | §14 |
| `font="<字体族>"` 字面字体透传（如 `Comic Sans MS`、`Segoe Print`），关键词仍映射 Arial/Times | `text` 字体属性 | T01 #1（手写圆体参考图） | §15 |
| `ellipse rot=` 绕中心旋转（SVG + PPTX `xfrm rot`）；`ellipse solid=1` 同步 PPTX 纯色填充 | `ellipse` 属性 | T01 #2（旋转红虚线椭圆） | §16 |
| `arrow_width=` 箭头宽窄（与 `arrow_size` 正交） | `path`/`line` 属性 | T03 #1（参考箭头更宽） | §16 |
| `linecap=round|butt|square` 线帽 | `path`/`line` 属性 | T03 #2 | §16 |
| `blur=<px>` 软边（SVG `feGaussianBlur`，`text`/`rect`/`circle`/`poly`/`path`/`line`） | 通用属性 | P01/T01/A01/A03/T03（JPEG 软边参考） | §16 |
| `math` 支持 `\mathcal`/`\mathbb`/`\mathrm`/`\mathbf`/`\text`（含上下标） | `math` 语法 | A03 #2 | §16 |
| 质检：`review`/`verify`/`iterate` 输出残差分解 `missingInk/extraInk/toneInInk/backgroundTone/shade`；`iterate --propose add` 对缺失内容提出补画提案；`residual_decompose.mjs` 支持 `.sema` | QA 能力 | 全部 gap 清单 | `tests/iterate_tests.mjs` |
| `math font=sans|serif|math|<族名>` 切换 SVG 数学字形（PPTX 走 OMML 自带数学字体） | `math` 属性 | P01 #2、A02 #3 | §17 |
| `wave area=1 area_fill= area_opacity= area_base=` 曲线包络填充（SVG + PPTX） | `wave` 属性 | A01 #1/#9 | §17 |
| `heatmap cols/rows` 下限放宽到 1（支持单行/单列） | `heatmap` 修复 | 单行热力图 | §17 |
| `text scale_x=` 水平压缩字形（绕锚点缩放，与 `rot=` 组合；SVG 专用） | `text` 属性 | A02 #1（参考为窄体无衬线） | §18 |
| `math` 大写希腊字母 `\Gamma \Theta \Lambda \Xi \Pi \Upsilon \Psi` | `math` 语法 | A02 #4 | §18 |
| `text italic=1` 斜体；`\$` 转义字面美元符（不再被 `$...$` 富文本吞掉） | `text` 属性/富文本 | C01 #1 | §19 |
| `math \circ`、`\angle` 符号 | `math` 语法 | C01 #2 | §19 |
| `donut`/`pie` 图表原子（`values colors ri start gap labels pct label_out center`，SVG + PPTX） | 基础图元补缺 | C01 #4（3×5 段环形图） | §19 |
| canvas `rect_rx=`/`zone_rx=` 默认圆角（元素显式 `rx=` 仍优先） | canvas 属性 | A01 #5、A03 #6、F01 #2、T03 #5、P01 #5 | §20 |
| benchmark 诊断字段 `ssim_soft`（双图 σ=1px 模糊后的 SSIM，仅诊断、不参与门禁） | QA 能力 | P01/P02/S02/T01/T02 的「锐利矢量 vs JPEG」差距量化 | `scripts/benchmark.py` |
| `crop_asset.mjs` 裁参考图照片区域并输出 `asset` 行（相对 `src=`，CLI/verify 自动内联 data URI） | 工具/流程 | HD01/C02/S02/P03/S03/C03/F02 的色块网格 | `tests/run_tests.mjs` §25 |
| benchmark 结构门：允许 `<image>`（照片嵌入位图），`mosaic_cells`（≤8px 纯色 rect）> 400 判 `mosaic_suspect` 并失败 | QA 门禁 | 色块糊图捷径 | `scripts/benchmark.py` |
| `text stroke=`/`sw=` 同色描边加粗（faux-bold，`paint-order="stroke"`） | `text` 属性 | P02（参考字核比 bold 更粗）、A01 #5 | §29 |
| `ellipse blur=` 改为像素 σ 且整只椭圆（填充+描边）共用滤镜（旧实现把 `blur=0.3` 量化成 σ 5.5） | 渲染修复 | T01（描边椭圆无法柔边）、F02（`blur=0.3` 被放大） | §29 |
| `arrow_units=px` 让 `arrow_size` 为绝对像素、不随 `sw` 缩放 | `line`/`path` 属性 | C01 #3、P02 | §29 |
| `math` 重音 `\hat`/`\bar`/`\tilde`/`\vec` 画成居中笔画（不再用字体重音符号）；`\left.`/`\right.` 空定界符 | `math` 语法 | A02 #3、P01 | §28 |
| 宏展开元素带 `macro={name,useLine,bodyLine}`；`align`/`iterate --propose align` 对宏实例改 `use` 行 `x=`/`y=`，不再误改共享宏体行；`--align-types` 可纳入几何图元 | QA 能力 | F01 #3、C02 | `tests/run_tests.mjs` §28 |
| `review` ink-fit 的 ink box 只统计与相邻墨迹相连的像素（4 邻域），单个 JPEG 噪声像素不再触发整图缩放 | QA 修复 | P03 #2 | `skills/semagram-figure/scripts/review.mjs` |
| `math` `blur=`/`opacity=`、`script_scale=`/`script_drop=`/`script_raise=`；数学模式 `-` → 减号 `−` | `math` 属性/语法 | S03（下标 0.64 vs 参考 0.72、math 无 blur）、P01（`-` 渲染成短连字符） | §30 |
| `asset` `opacity=`/`blur=` | `asset` 属性 | A02（asset 无 blur/opacity） | §30 |
| 通用图标集 +32 个（`cloud recycle trophy question pencil thumbs_up thumbs_down docs microscope angry heart star snowflake hourglass eye target flag key link bell calendar folder download upload chat mail lightning wifi battery video music image`） | 图标原子沉淀 | F02（cloud/recycle）、F03（trophy/question/pencil/thumbs/docs/microscope/angry）、A02（snowflake/hourglass） | §30 |
| `bin/font-metrics.mjs` 按字面字体族读取本机 TTF 的 `hmtx` 真实字宽（Calibri/Cambria/Comic Sans MS/Segoe UI/Georgia/Consolas 等 20 族），`math font=` 与 `text` 度量不再一律按 Times 估算 | 度量修复 | S03（`math font=` 只改字形不改度量）、F03（Comic Sans 宽度） | `bin/font-metrics.mjs` |
| canvas `blur=<px>` 整张画布统一柔化；`arrow_color=` 箭头颜色独立于描边色 | canvas / `line`/`path` 属性 | P01 #4（无画布级 blur）、P01（灰杆黑头需拆两元素） | §31 |
| `bars dir=h` 横向条、`bars`/`curve` `label_size=`/`label_color=`、`heatmap xlabels/ylabels/colorbar=1` | 图表原子补缺 | 生成路径（pipeline_rag / conceptual_compare 的 gap 清单：图表内部字号写死、缺横向条、热图无行列标签与色条） | §32 |
| `math` 符号补齐 40+（`\top \mid \perp \propto \sim \equiv \ll \gg \star \dagger \ell \hbar \emptyset \subset \supset \notin \wedge \vee \neg \Rightarrow \Leftarrow \Leftrightarrow \leftrightarrow \rightarrow \leftarrow \mapsto \uparrow \downarrow \vdots \ddots \prime \degree \bullet \otimes \int \oint \leq \geq \ne`） | `math` 语法 | 生成路径（`\top`/`\mid` 缺失） | §32 |
| `geometry` 的 `isChromatic` 排除近黑墨色（`#1e293b`/`#334155` 不再计入 chromatic 与色盲检查） | QA 修复 | 生成路径（深墨描边被计入彩色，palette advisory 误报） | `tests/geometry_tests.mjs` |
| `loadEngine` 在缺 `semagram.html` 时自动构建一次（新 worktree 首次编译不再报错） | 工具修复 | 生成路径（新 worktree 首次 verify 需先 `npm run build`） | `bin/semagram.mjs` |
| `tokens` 原子（一行 token 芯片：`items`/`w`/`h`/`gap`/`rx`/`colors`/`fill`/`stroke`/`sw`/`size`/`color`） | 基础图元补缺 | 生成路径（缺 `tokens` 微图）；P01/A02/S03/C02/F03 的 token 行 | §33 |
| `math stroke=`/`sw=` 同色描边加粗；`\log`/`\exp`/`\sin`/`\max`/`\argmax`/`\softmax` 等函数名渲染为正体（不再残留反斜杠） | `math` 属性/语法 | P01（math 无 faux-bold）、S03（数学字重）、A02 | §33 |
| canvas `snap=<n>` 几何吸附到网格 | canvas 属性 | 生成路径（缺 4px 网格吸附） | §33 |
| `review`/`verify` 直接报告 `ssim`（与 benchmark 门禁同定义：7×7 均匀窗、reflect 填充、K1=0.01/K2=0.03、RGB 平均、样本协方差） | QA 能力 | 复刻/生成时无需跑 benchmark 即可看门禁指标（`--renderer inkscape` 与门禁栅格器一致） | `tests/tooling_tests.mjs` §9 |
| `dashoffset` 补齐 `circle`（并支持 `dash=`）；`rect`/`zone`/`ellipse`/`circle` 统一输出 `stroke-dashoffset`，PPTX 无对应属性时在 trace 标 `dashoffset` approximation | 基础图元属性 | 第七轮 T01（12 个圆角框需 96 个图元模拟虚线相位） | §36 |
| 可配置阴影 `shadow="dx,dy,blur,opacity"`（`shadow=1` 默认 `2,2,3,0.18`），支持 `rect`/`zone`/`circle`/`ellipse`/`text`/`math`（及 `poly`/`asset`/`box3d`）；SVG 用 `userSpaceOnUse` 的 `feGaussianBlur`+`feOffset`+`feFlood`+`feComposite`+`feMerge`，PPTX 用原生 `<a:outerShdw>` | 通用属性 | 第七轮 T02（101 个 pill 用 101 个 blur rect 模拟阴影） | §36 |
| 径向渐变 `fill=radial:c0->c1`（`circle`/`ellipse`）；SVG `<radialGradient>`，PPTX `<a:gradFill><a:path path="circle">` | 渐变属性 | 第七轮复刻报告 | §36 |
| 文字光晕 `halo=<color>`/`halo_width=`（`text`/`math`）；SVG 双层文本（同色描边垫底，Inkscape 兼容），PPTX `text` 用原生 `<a:ln>` 文字描边、`math` 标 `halo` approximation | 文本/公式属性 | 第七轮复刻报告（小字在彩色底上的可读性） | §36 |
| 通用 `badge` 原子（圆角标签 + 文本 + 可选 `icon=`，`x y w h text fill color size rx icon stroke sw pad icon_size icon_color`），加入 PPTX `shared` 集合 | 基础图元补缺 | 第七轮 T02（OSS badge 原子） | §36 |
| `grouped_bars` 分组柱状图原子（`series="D1:78.4,75.2;D2:..."`、`groups=`、`err=` 误差棒、`colors=`、`value_labels=1`、`ylabel=`、`ymax=`、`grid=1`、`legend=1`；共享坐标轴，每根柱 `<rect data-prim="bars">`，SVG + PPTX 共用） | 基础图元补缺 | 第八轮「按描述生成」报告（多序列柱状图缺失） | §39 |
| `curve` 多序列 + 可配样式（`series="Ours:1.0,0.7,0.5:#0f766e;Baseline A:..."`、`ymin=`/`ymax=`、`marker_r=`、`line_sw=`、`marker_stroke=`、`axes=0|1`、`legend=1`；单序列 `values=` 行为不变） | 图表原子扩展 | 第八轮「按描述生成」报告（多曲线对比/纵轴不从 0 起） | §39 |
| `heatmap` 格内数值与色条选项（`cell_labels=1`、`cell_label_size=`、`cell_label_color=auto|#hex`、`colorbar_title=`、`colorbar_ticks=`、`colorbar_w=`；密集栅格化模式仍逐格输出 `<text>`） | 图表原子扩展 | 第八轮「按描述生成」报告（热图缺格内数值/色条标题） | §39 |
| canvas `snap=<n>` 豁免数据原子（`bars`/`grouped_bars`/`curve`/`heatmap`/`scatter`/`boxplot`/`radar`/`donut`/`pie`/`bubble`/`hop_graph`），任意元素可用 `snap=0` 退出或 `snap=1` 强制吸附；容器/文字仍吸附 | 解析器修复 | 第八轮「按描述生成」报告（snap 破坏图表绘图区） | §39 |
| `blur=0` 不再输出 0.1px 高斯滤镜；`blurFilter`/`blurFilterBox` 的 `stdDeviation` 保留两位小数（`blur=0.1` 与 `0.2` 在 SVG 中可区分） | 渲染修复 | 第八轮「按描述生成」报告（blur 下限与小 σ 量化） | §39 |
| `illustration` 彩色插图原子（16 个 kind：`robot book network search_tree document database brain magnifier lightbulb chart gear cloud server user folder flask`；`x y size/w h color accent fill shadow opacity`；`network n=`、`search_tree depth= highlight=`；SVG `data-prim="illustration"`，PPTX `shared` 原生导出） | 基础图元补缺 | 第十轮「按描述生成」报告（生成图 logo/图标/贴图太小、整体质感差，缺顶会 teaser 主视觉） | §40 |
| `icon style=line|duotone|filled` + `size>=40` 描边按比例加粗（`size=56` ×1.16，上限 ×1.4）；`shadow=` 支持 | 图标原子增强 | 第十轮「按描述生成」报告（大尺寸图标单薄、缺填充样式） | §40 |
| `panel` 粉彩面板快捷原子（`x y w h fill stroke sw rx title title_color title_size title_align pad weight shadow dash opacity`；SVG + PPTX 原生圆角矩形 + 文本） | 基础图元补缺 | 第十轮「按描述生成」报告（teaser 粉彩面板/卡片） | §40 |
| `style-audit` 跳过 `illustration` 内部线宽与 `translate(...) scale(...)` 组；`figure-audit` 的 `RICH_DSL` 纳入 `illustration`/`panel`；`geometry`/`_elements` 识别 `illustration`/`panel` 包围盒 | QA 适配 | 第十轮插图原子接入 | `tests/tooling_tests.mjs` |
| `illustration` 新增 8 个 kind：`quadrant`（`labels=`）、`radial`（`n=` 4–10）、`stack_cards`（`n=` 2–5）、`photo_frame`、`render_grid`（`n=` 2–3）、`waveform`（`bars=` 6–40）、`point_cloud`、`matrix`（`n=` 3–6）；全部 24×24 扁平矢量、SVG `data-prim="illustration"`、PPTX `shared` 原生导出无 approximation | 基础图元补缺 | 第十一轮「按描述生成」报告（顶会 teaser/主图大尺寸彩色矢量锚点） | §42 |
| `geometry` overlap 循环局部 `round` 遮蔽外层取整函数，`area`/`fraction` 输出 `false` → 重命名局部判断为 `isRound`，诊断字段恢复数值 | QA 修复 | 第十轮 paper_wkm 报告 gap #2 | `tests/geometry_tests.mjs` |
| `math` 补齐 `\kappa`/`\varphi`/`\vartheta`/`\chi`/`\zeta`/`\eta`/`\iota`/`\nu`/`\xi`/`\upsilon`/`\varrho`/`\varsigma`/`\varpi`/`\Re`/`\Im`/`\aleph`/`\triangle`/`\square`/`\diamond`/`\blacksquare`（SVG + OMML） | `math` 语法 | 第十轮 paper_wkm 报告 gap #3（`\kappa` 渲染成字面量） | `tests/run_tests.mjs` |
| `curve ylabel=` 旋转 -90 并自动预留左侧空间，放在 y 刻度标签左侧不重叠；`grouped_bars` 内部字号全部从 `label_size=` 派生（不再 `±0.5`）；`bars` x 轴标签复用 `label_size=`；`heatmap colorbar_title=` 放到色条上方并避让顶部刻度（贴顶时右移 + 顶部刻度下移）；格内数值去掉多余小数尾零（`0.0` → `0`）；`tokens item_colors=` 逐芯片颜色 | 图表原子修复 | 第十轮 paper_wkm / pipeline_rag 报告 gap #4/#5/#6/#7 | `tests/run_tests.mjs`、`tests/geometry_tests.mjs` |
| `geometry` 的 `palette.chromatic` 排除 `text`/`math` 文字色与粉彩填充（lum ≥ 0.86 且 chroma ≤ 0.36）；`contrast` 解析渐变填充（`fill=c0->c1` 取中间色）；`rot=-90` 的 `text` 用锚点而非未旋转估算框参与对比度/对齐 | QA 修复 | 第十轮 paper_wkm / pipeline_rag 报告 gap #7、#8 | `tests/geometry_tests.mjs` |
| `icon` 专用分支 `db/gpu/server/lock/clock` 内部形状包进 `<g data-prim="icon">`，`style-audit` 跳过其内部线宽/圆角/填充；`style=duotone` 在 5 个专用图标上输出浅色底 | 图标原子修复 | 第十轮 pipeline_rag 报告 gap #1 | `tests/run_tests.mjs`、`tests/tooling_tests.mjs` |
| `panel title_style=text\|bar\|line`（`accent=`/`bar_color=`/`bar_h=`/`accent_w=`；`text` 深色标题 + 可选细强调线，`line` 顶部 3.5px 同色系强调线 + 深色标题，`bar` 高饱和标题条；SVG + PPTX） | 基础图元扩展 | 第十二轮用户反馈（生成图像仪表盘卡片网格，缺论文图标题样式） | `tests/run_tests.mjs` §46 |
| `dot_row` 圆点序列原子（`n r gap colors active active_color stroke sw labels label_size label_color`；n 个可编辑 `<circle>`，1-based `active=` 高亮，`labels=` 下方标注；SVG + PPTX `shared`） | 基础图元补缺 | 第十二轮（packet/token/序列示意） | `tests/run_tests.mjs` §46 |
| `chip_row` 彩色芯片行原子（`items w h gap rx colors fill stroke sw size color weight`；每芯片圆角矩形 + 居中文本；SVG + PPTX `shared`） | 基础图元补缺 | 第十二轮（token/字段/标签序列） | `tests/run_tests.mjs` §46 |
| `illustration` 新增 `file_stack`（`n=` 3–4 错位叠放文档/pcap + 折角 + 文本行 + 徽章）与 `step_badge`（`n=`/`text=`、`r=`、`color=` 编号圆形徽章），共 26 个 kind | 基础图元补缺 | 第十二轮（论文图主视觉/步骤编号） | `tests/run_tests.mjs` §46 |
| `code` 等宽代码块原子（`lines=`/`title=`/`size=`/`line_numbers=`；关键字/字符串/注释/数字着色）与 `table` 数据表原子（`cols=`/`rows=`/`header=`/`zebra=`/`align=`），SVG + PPTX `shared` | 基础图元补缺 | 第十三轮（顶会图真实产物：代码/表格） | `tests/run_tests.mjs` §48 |
| `panel style=paper`（平涂浅底、无描边、直角、无阴影） | 面板原子 | 第十三轮（去掉卡片 UI 味） | `tests/run_tests.mjs` §48 |
| `illustration` 新增 `molecule`、`code_window`、`doc_stack`、`pcap_stack`、`packet_dots`，共 31 个 kind | 基础图元补缺 | 第十三轮（论文具体对象） | `tests/run_tests.mjs` §48 |
| `line`/`path` `label="..."` 便捷标签（中点自动放置，默认白底 halo；`label_bg=` 圆角底 pill、`label_stroke=`/`label_sw=`/`label_rx=`、`label_color=`/`label_size=`/`label_weight=`、`label_pos=auto\|above\|below\|left\|right`、`label_offset=`、`label_halo_width=`；SVG + PPTX） | 流程原子扩展 | 第十二轮（避免手写标签坐标） | `tests/run_tests.mjs` §46 |
| `style-audit` 仪表盘味检查（advisory）：`headerBars`（`panel title_style=bar` 或宽 ≥ 面板宽 80% 且高 ≤ 40px 的高饱和 `rect` > 2）、`cardGrid`（同 w/h、`rx ≥ 6` 圆角白卡 ≥ 5）、`hues`（高饱和色相家族 > 4）、`flowArrows`（跨面板/跨阶段箭头 < 2）；近白文字不再计入 `grayText` | QA 能力 | 第十二轮用户反馈（仪表盘卡片网格） | `tests/tooling_tests.mjs` §8 |

## 5. 已知缺口（按优先级，待后续迭代）

1. **`rect` 默认 `rx=8`/默认描边**（A01 #5、A03 #6、F01 #2、T03 #5、P01 #5）：已提供 canvas `rect_rx=0` 统一关闭，
   但默认值仍保持 8（改默认会影响既有示例）。
2. **`rect rot` 只旋转 label**（S01 #6）：旋转矩形用 `poly`。
3. **照片/自然图像**：按用户决定，照片**保留为嵌入位图**（`asset` + `crop_asset.mjs` 裁图），不再用纯色网格近似；
   结构门已允许 `<image>` 并拒绝色块网格（`mosaic_cells > 400`）。
4. ~~**宏内元素的 `shift` 与算术插值**（A02 #5）~~ → 占位符算术 `${x+cw*2}` 已支持；宏实例的 `align`/`shift` 现在改 `use` 行的 `x=`/`y=`（宏体用 `${x}`/`${y}` 时）。
5. **`blur`、`scale_x` 与字面字体只作用于 SVG**：PPTX 导出仍按 `--font arial|times` 声明字体、不写软边/压缩
   （审计只认 Arial/Times/宋体/Cambria Math）。
6. **无 group/canvas 级 `blur` 与 group opacity**（P01 #1/#4）：逐元素 `blur=` 在形状上会降低 SSIM，
   低对比 mesh/细线纹理缺少「整组降对比」原语。
7. **`text` 下划线只能整节点**（S02 #3）：局部下划线需手工 `line`。
8. ~~**`arrow_size` 随 strokeWidth 缩放**（C01 #3）~~ → 已支持 `arrow_units=px`（默认仍按 `sw` 缩放，兼容既有图）。
9. **无裁剪/遮罩**（A02 #6）：超出容器的图形只能手工裁坐标。
10. **Times 无 semibold/medium 字重**（P01 #3）：`weight=500/600` 渲染为 regular，`bold` 过重。
11. **`verify` 的 inkIoU 用硬阈值（L<215）**（S02 #4）：加 `blur` 后 meanAbs 改善但 inkIoU 下降，
    可考虑补一个软掩膜诊断字段（不参与门禁）。
12. **无逐边 dash 相位自动拟合**（T01）：`dashoffset` 只能手调。
13. **无 OpenFlights/DBpedia/DBLP/PubChem 等 logo 原子**（T01）：按粒度原则，出现 ≥2 张图再沉淀。
14. ~~**`math` 的 `\hat` 帽子偏移**（A02 #3）~~ → 重音改为居中笔画（`\hat`/`\bar`/`\tilde`/`\vec`），宽度随基字符自适应。

## 可编辑图元样式（style tokens，Round 18 / Round 20 / Round 22）

基础图元的默认风格不再硬编码在渲染分支里，而是统一走 `STYLE_TOKENS` 表；文档可用 `style key=value ...` 覆盖，或用 `style profile=topconf|legacy` 切换档位（`canvas figure=method|data` 的生成图默认 `topconf`，复刻画布保持 legacy）。审计与量化见 `docs/PRIMITIVE_STYLE_AUDIT.md`。

| token | legacy 默认 | topconf | 说明 |
| --- | --- | --- | --- |
| `rect.fill` / `rect.stroke` / `rect.sw` / `rect.rx` | `bg` / `ink` / 1.3 / 8 | `bg` / `#cbd5e1` / 0.9 / 6 | 矩形默认填充/描边/线宽/圆角（canvas `rect_rx=` 仍优先） |
| `circle.fill` / `circle.stroke` / `circle.sw` | `bg` / `ink` / 1.5 | `bg` / `#94a3b8` / 1.0 | 圆默认 |
| `dot.fill` / `dot.stroke` / `dot.sw` | `known` / `ink` / 1.35 | `#2563eb` / `#ffffff` / 1.0 | 圆点默认 |
| `ellipse.fill` / `ellipse.sw` | `query` / 0.8 | `#7c3aed` / 0.8 | 椭圆默认 |
| `line.stroke` / `line.sw` | `ink` / 1.4 | `#334155` / 1.4 | 直线默认 |
| `path.stroke` / `path.sw` | `ink` / 1.4 | `#334155` / 1.4 | 路径默认 |
| `edge.color` / `edge.sw` | `ink` / 1.35 | `#334155` / 1.4 | `edge a -> b` 默认 |
| `arrow.size` | 6 | 6 | 箭头 marker 默认尺寸 |
| `text.font` / `text.size` / `text.color` | `math`（Times）/ 12.5 / `ink` | `sans`（Arial）/ 12.5 / `ink` | 文本默认字体/字号/颜色（canvas `font=` 仍优先） |
| `math.color` | `ink` | `ink` | 公式默认颜色 |
| `panel.fill` / `panel.stroke` / `panel.sw` / `panel.rx` / `panel.title_style` | `#f8fafc` / `#cbd5e1` / 1.2 / 12 / `bar` | `#f8fafc` / `none` / 0 / 10 / `text` | 面板默认（`style=paper` 仍优先） |
| `zone.fill` / `zone.stroke` / `zone.sw` / `zone.rx` | `bg` / `muted` / 1.4 / 12 | `bg` / `#cbd5e1` / 1.0 / 8 | 分区框默认 |
| `poly.fill` / `poly.stroke` / `poly.sw` | `bg` / `ink` / 1.3 | `bg` / `#334155` / 1.2 | 多边形默认 |
| 主题色 `ink` / `muted` / `known` / `emerging` / `query` / `clsGreen` / `repBrown` / `genBlue` / `accent` | `THEMES.original` | `#111827` / `#475569` / `#2563eb` / `#f59e0b` / `#7c3aed` / `#0f766e` / `#d97706` / `#1d4ed8` / `#2563eb` | 覆盖主题色 token |
| `bars.stroke` / `bars.sw` / `bars.axis` / `bars.axis_sw` / `bars.rx` | `ink` / 0.6 / `ink` / 1.2 / 2 | `none` / 0 / `#94a3b8` / 1.0 / 2 | 柱状图柱描边（`none` = 平涂无描边）、坐标轴色/线宽、柱圆角 |
| `grouped_bars.stroke` / `grouped_bars.sw` / `grouped_bars.axis` / `grouped_bars.axis_sw` / `grouped_bars.grid` / `grouped_bars.rx` | `ink` / 0.5 / `ink` / 1.2 / `#e2e8f0` / 1.5 | `none` / 0 / `#94a3b8` / 1.0 / `#e2e8f0` / 1.5 | 分组柱状图柱描边、坐标轴、网格线、柱圆角 |
| `curve.axis` / `curve.axis_sw` / `curve.marker_stroke` / `curve.marker_sw` | `ink` / 1.2 / `#ffffff` / 0.9 | `#94a3b8` / 1.0 / `#ffffff` / 0.9 | 折线图坐标轴色/线宽、数据点描边色/线宽 |
| `vec.stroke` / `vec.sw` | `ink` / 0.95 | `#94a3b8` / 0.8 | 向量条单元描边 |
| `slab.stroke` / `slab.sw` | `ink` / 0.75 | `#94a3b8` / 0.8 | 2.5D 张量条描边 |
| `box3d.stroke` / `box3d.sw` | `#1f2937` / 1.3 | `#94a3b8` / 0.9 | 3D 立方体描边 |
| `chip_row.stroke` / `chip_row.sw` / `chip_row.rx` | `#1e293b` / 1.2 / 6 | `#cbd5e1` / 0.8 / 6 | 芯片行描边/圆角 |
| `dot_row.stroke` / `dot_row.sw` | `#1e293b` / 1.2 | `#ffffff` / 1.0 | 圆点行描边 |
| `tokens.stroke` / `tokens.sw` | `ink` / 1.2 | `#cbd5e1` / 0.8 | token 芯片行描边 |
| `table.fill` / `table.stroke` / `table.sw` / `table.header_fill` / `table.zebra` / `table.rx` | `#ffffff` / `#cbd5e1` / 1 / `#e2e8f0` / `#f8fafc` / 4 | `#ffffff` / `#e2e8f0` / 1 / `#f1f5f9` / `#f8fafc` / 4 | 表格底色/网格/表头/斑马行/圆角 |
| `code.fill` / `code.stroke` / `code.sw` / `code.title_fill` / `code.rx` | `#f8fafc` / `#cbd5e1` / 1 / `#e2e8f0` / 6 | `#f8fafc` / `#e2e8f0` / 1 / `#f1f5f9` / 6 | 代码块底色/描边/标题条/圆角 |
| `wave.fill` / `wave.stroke` / `wave.sw` | `#f8fafc` / `#64748b` / 1.3 | `#f8fafc` / `#cbd5e1` / 1.0 | 波形框底色/描边 |
| `heatmap.cell_rx` / `heatmap.gap` | 2 / 1 | 2 / 1 | 热图格圆角/格间隙 |
| `badge.fill` | `#e2e8f0` | `#f1f5f9` | 徽章底色 |
| `bars.label_color` / `bars.value_color` / `bars.label_size` | `muted` / `ink` / 9.5 | `muted` / `ink` / 10.5 | 柱状图类别标签色、数值标签色、标签字号 |
| `grouped_bars.label_color` / `grouped_bars.value_color` / `grouped_bars.label_size` | `muted` / `ink` / 9.5 | `muted` / `ink` / 10.5 | 分组柱状图刻度/组标签色、数值色、字号 |
| `curve.label_color` / `curve.label_size` | `muted` / 9.5 | `muted` / 10.5 | 折线图刻度/轴标签色与字号 |
| `heatmap.label_color` / `heatmap.cell_ink` / `heatmap.cell_ink_light` / `heatmap.label_size` | `muted` / `#111827` / `#ffffff` / 9.5 | `muted` / `ink` / `#ffffff` / 10.5 | 热图轴标签色、格内数值深/浅墨色、字号 |
| `table.color` / `table.header_color` / `table.size` | `#111827` / `#111827` / 11 | `ink` / `ink` / 11 | 表格正文/表头色与字号 |
| `code.color` / `code.title_color` / `code.lineno_color` / `code.comment_color` / `code.string_color` / `code.number_color` / `code.keyword_color` / `code.size` | `#1e293b` / `#334155` / `#94a3b8` / `#64748b` / `#0f766e` / `#b45309` / `#1d4ed8` / 11 | `ink` / `muted` / `#94a3b8` / `#64748b` / `#0f766e` / `#b45309` / `#1d4ed8` / 11 | 代码块正文/标题/行号/语法着色与字号 |
| `vec.label_color` / `vec.top_color` / `vec.label_size` / `vec.top_size` | `#111827` / `ink` / 11.5 / 10.5 | `ink` / `ink` / 12 / 11 | 向量条标签色/上标色/字号 |
| `slab.label_color` / `slab.label_size` / `slab.side_label_size` | `#111827` / 8.5 / 9.5 | `ink` / 9.5 / 10.5 | 2.5D 张量条标签色/端帽字号/侧面字号 |
| `box3d.label_color` / `box3d.label_size` | `#0f172a` / 11.5 | `ink` / 12 | 3D 立方体标签色/字号 |
| `wave.label_color` / `wave.label_size` | `ink` / 10 | `ink` / 10.5 | 波形标签色/字号 |
| `dot_row.label_color` / `dot_row.label_size` | `#475569` / 10.5 | `muted` / 10.5 | 圆点行标签色/字号 |
| `badge.color` / `badge.size` | `ink` / 10.5 | `ink` / 11 | 徽章文字色/字号 |
| `chip_row.size` / `chip_row.color` | 11 / `#111827` | 11.5 / `ink` | 芯片文字字号/颜色 |
| `tokens.size` / `tokens.color` | 10.5 / `ink` | 11 / `ink` | token 芯片文字字号/颜色 |

**可编辑 SVG**：`rect`/`circle`/`dot`/`ellipse`/`line`/`path`/`text`/`panel`/`zone`/`edge`/`poly`/`box3d` 输出 `data-prim="<type>"`（与 `math`/`icon`/`illustration`/`bars`/`curve`/`heatmap` 一致），带 `id=` 的图元外层仍是 `<g id="node_<id>" data-id="<id>">`，可在 Inkscape/Illustrator/脚本里按类型或 id 选中、改样式。
