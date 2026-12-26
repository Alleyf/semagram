# Semagram DSL 语法速查（LLM 友好版）

## 画布、图层与主题
- `canvas w=1160 h=620 bg=#ffffff font=arial`（`font=arial|times` 选择英文正文/标签字体：Arial 用于 Nature/Science 与多数 CS 视觉会议，Times New Roman 用于 IEEE 与部分 CS 会议；中文统一回退/声明为宋体；`rect_rx=0` 设定 `rect` 省略 `rx` 时的默认圆角（默认 8），`zone_rx=` 设定 `zone` 默认圆角（默认 12）；元素显式 `rx=` 始终优先；`blur=<px>` 整张画布统一柔化（包住四个图层，用于参考本身是低分辨率导出、整体偏软的图；局部柔化仍用元素级 `blur=`；`blur=0` 不输出滤镜，正 σ 保留两位小数）；`snap=<n>` 把所有几何坐标/尺寸吸附到 n 的网格（生成时用 `snap=4` 让同组盒子共边共距；`text`/`math` 的 `x`/`y` 锚点也吸附，包括由相对锚点解析出的位置；数据原子 `bars`/`grouped_bars`/`curve`/`heatmap`/`scatter`/`boxplot`/`radar`/`donut`/`pie`/`bubble`/`hop_graph` 豁免吸附以保留精确绘图区，任意元素可用 `snap=0` 退出或 `snap=1` 强制吸附））
- `layer=back|mid|front`（默认 `mid`）
- 相对锚点：`x=nodeA.r+16`、`cy=nodeA.cy`、`y=nodeA.b+12`
- 内置主题：`original`、`neurips`、`cvpr`、`nature`、`science`、`dark`

## 声明式自动排版容器
```dsl
row x=40 y=60 gap=18 align=center
  rect id=a w=120 h=48 label="Encoder"
  rect id=b w=120 h=48 label="Fusion"
end

col x=40 y=150 gap=12
  rect id=c1 w=120 h=36 label="Step 1"
  rect id=c2 w=120 h=36 label="Step 2"
end

grid x=220 y=150 cols=2 gapx=16 gapy=12
  rect id=g1 w=110 h=40 label="A"
  rect id=g2 w=110 h=40 label="B"
  rect id=g3 w=110 h=40 label="C"
  rect id=g4 w=110 h=40 label="D"
end

stack x=480 y=150 dx=10 dy=8
  rect w=90 h=60 fill=#eff6ff stroke=#3b82f6
  rect w=90 h=60 fill=#dbeafe stroke=#2563eb
  rect w=90 h=60 fill=#bfdbfe stroke=#1d4ed8
end
```

`stack` 的方向与遮挡顺序：
- `dir=down-right|down-left|up-right|up-left` 只决定 `dx`/`dy` 的符号（默认 `down-right`），`dx`/`dy` 仍给出步长绝对值；例如“最前一张在左下、后续张向右上后退”用 `dx=6 dy=4.5 dir=up-right front=first`。
- `front=first` 时第一个子元素最后绘制（位于最上层），`front=last`（默认）时最后一个子元素在最上层。
- `stack` 也接受负的 `dx`/`dy`，语义与 `dir` 等价。

## 图元总览
- 容器：`zone`（默认虚线框，支持 `dash=`、`dashoffset=`、`shadow=`）、`panel`（粉彩卡片：`x y w h fill stroke sw rx title title_color title_size title_align=left|center title_style=text|bar|line accent bar_color bar_h accent_w pad weight shadow dash opacity`，默认 `rx=12 sw=1.2`，标题用无衬线粗体；`title_style=bar`（默认）在面板顶部画高饱和标题条 + 白/深色标题（仪表盘风格，`style-audit` 计入 `headerBars`）；`text` 只画深色标题文字 + 可选 `accent=` 细强调线（下划线，宽 `accent_w=` 默认标题宽）；`line` 在面板顶部画 3.5px 同色系强调线（`accent=` 或由 `fill`/`stroke` 派生）+ 深色标题文字；论文图生成默认用 `text`/`line`；SVG 与 PPTX 均导出圆角矩形 + 原生文本/形状）、`banner`（`target=id` 自动等高）
- 几何：`rect`（`label="..."`、`\n` 换行、`rot`、`font=sans|serif`、`dash=`、`dashoffset=`、`blur=`（像素 σ；`blur=0` 不输出滤镜，正 σ 保留两位小数）、`shadow=`；`fill=c0->c1` 线性渐变，`dir=right|down|left|up` 默认 `right`，SVG 与 PPTX 均导出原生渐变）、`circle`（`dash=`/`dashoffset=` 描边虚线、`shadow=`、`fill=radial:c0->c1` 径向渐变）、`dot`、`ellipse`（默认径向渐变软色块；`fill=radial:c0->c1` 显式径向渐变；`solid=1` 输出纯色填充，可配 `opacity=`；`rot=` 绕中心旋转，`dash=`/`dashoffset=` 描边虚线；`shadow=`；`blur=` 为像素 σ，整只椭圆（填充+描边）包进一个 `userSpaceOnUse` 高斯滤镜）、`poly`（`role=bars` 声明为柱状图微图，计入 `detail-audit`）、`star`、`brace`（竖向 `dir=left|right`，横向 `dir=up|down` 用 `w=` 跨度、`h=` 深度）、`line`（`x1 y1 x2 y2 stroke sw dash dashoffset arrow arrow_size arrow_width arrow_units linecap blur`；`arrow_units=px` 让 `arrow_size` 变成绝对像素、不随 `sw` 缩放；`arrow_color=` 让箭头颜色独立于描边色（灰杆黑头）；**虚线配 `linecap=round` 会吃掉小间隙**，细虚线用 `linecap=butt`）
- `ellipse`：`fill=none` 只描边（不生成径向渐变）；`fill=radial:c0->c1` 显式径向渐变（SVG `<radialGradient>`，PPTX `<a:gradFill><a:path path="circle">`）；`solid=1` 纯色填充；`rot=` 绕中心旋转；`opacity=` 填充透明度。
- 阴影与径向渐变：`shadow="dx,dy,blur,opacity"`（如 `shadow="4,6,8,0.25"`），`shadow=1` 使用默认 `2,2,3,0.18`，`shadow=0` 关闭；支持 `rect`/`zone`/`panel`/`circle`/`ellipse`/`text`/`math`/`icon`/`illustration`（以及 `poly`/`asset`/`box3d`）。SVG 输出带足够留白的 `userSpaceOnUse` 滤镜（`feGaussianBlur`+`feOffset`+`feFlood`+`feComposite`+`feMerge`，Inkscape 兼容）；PPTX 输出原生 `<a:outerShdw>`（`blurRad`/`dist`/`dir`/`alpha`）。`circle`/`ellipse` 的径向渐变语法为 `fill=radial:c0->c1`（与线性渐变 `fill=c0->c1` 一致）。
- 流程与结构：`edge a -> b`（自动边界裁剪，`halo=1`、`label="..."`、`dash=`）、`path d="..."`（`arrow=end|both`、`arrow_size=` 独立于 `sw`、`arrow_width=` 箭头宽窄、`arrow_units=px`、`arrow_color=` 箭头颜色独立于描边色、`linecap=round|butt|square`、`dashoffset=`、`blur=`；`label="..."` 在路径中点自动放小标签，默认白底 halo，`label_bg=<color>` 改圆角底 pill、`label_stroke=`/`label_sw=`/`label_rx=`、`label_color=`/`label_size=`/`label_weight=`、`label_pos=auto|above|below|left|right`、`label_offset=` 默认 10、`label_halo_width=` 默认 3）、`line`（同上 `label=` 便捷标签：水平线默认在箭头上方、竖线默认在右侧，避免手写标签坐标）、`block_arrow`、`vec`（`dir=h|v`、`n=`、`cw=`/`ch=`）、`slab`（闭合 2.5D 张量板，`tilt` 自动钳制到 `[0, 0.55]`）
- 科学数据：`scatter`（支持 `data=dataset_name` 或真实 CSV/JSON 导入）、`bars`、`grouped_bars`、`curve`、`heatmap`（`values="v0,v1,…"` 内联数值，行优先，`;`/`,`/空白分隔，可配 `vmin`/`vmax` 归一化；`cols`/`rows` 最小 1，支持单行/单列；`gap=` 格间隙默认 1、`rx=` 格圆角默认 2、`pad=` 底部标签预留默认 18、`colors="#fff,#f7fbff,#08306b"` 自定义色带（线性插值，优先于 `palette=`）、`label_size=`、`blur=<px>` 对单元格整体做高斯柔化（用于拟合 JPEG/缩略图参考的软边）；密集网格（`cols*rows > 256` 且 `gap=0 rx=0`）自动栅格化为一张 `<image data-prim="heatmap">`（数值仍在源码里，SVG 体积与图元数大幅下降，PPTX 导出为一张图片），稀疏网格保留逐格 `rect`）、`radar`、`donut`/`pie`（`cx cy r ri values colors`，`ri=0` 即饼图；`start=` 起始角默认 -90、`gap=` 扇区间隙角度、`stroke=`/`sw=` 扇区描边、`labels="a,b,c"` 或 `pct=1` 百分比标签、`label_out=1` 标签外置、`center=` 中心文字；SVG 与 PPTX 共用）；`bars` 支持 `dir=h` 横向条与 `label_size=`/`label_color=`/`label_w=`（横向条左侧类别标签槽宽，默认 46；x 轴类别标签与数值标签统一用 `label_size=`）；`grouped_bars`（分组柱状图/多序列柱状图：`x y w h`、`series="D1:78.4,75.2,76.8;D2:70.1,72.3,74.5"`（`名称:v1,v2,...`，`;` 分隔序列，可选第三段 `:颜色`）、`groups="Ours,Baseline A,Baseline B"`（x 轴分组标签）、`err=`（误差棒：`D1:1.2,0.8;D2:...` 按序列名，或 `1.2,0.8;0.6,0.5` 按序列，或扁平逗号列表按序列展开，单值则应用到所有柱）、`colors="#0f766e,#1d4ed8,#b45309"`（按序列）、`value_labels=1`（柱顶数值，默认关）、`ylabel=`（旋转 -90，放在 y 刻度标签左侧，自动预留左侧空间）、`ymax=`（默认自动取最大柱+误差的 1.12 倍）、`grid=1`（水平网格线）、`legend=1`（序列图例）、`label_size=`/`label_color=`/`yticks=`（刻度、组标签、数值、图例与 ylabel 全部从 `label_size=` 派生，不再出现 `±0.5` 的额外字号）；共享坐标轴，每根柱输出 `<rect data-prim="bars">`，SVG 与 PPTX 共用）；`curve` 支持 `label_size=`/`label_color=`/`yticks=`（显式刻度值如 `"0,0.5,1"`，或刻度个数如 `3`）/`ylabel=`（旋转 -90 的 y 轴标题，放在 y 刻度标签左侧并自动预留空间，不与刻度重叠）/`xlabel=`/`marker=1|0`（数据点圆点，默认 1）/`marker_size=`/`marker_r=`（圆点半径，优先于 `marker_size=`）/`marker_stroke=`（圆点描边色，默认 `#fff`，`none` 关闭）/`line_sw=`（折线宽，默认 2.2）/`axes=0|1`（默认 1，`0` 不画坐标轴）/`legend=1`（多序列图例）/`series="Ours:1.0,0.7,0.5:#0f766e;Baseline A:0.9,0.6,0.4:#1d4ed8"`（多序列，`名称:v1,v2,...[:颜色]`，`;` 分隔；`ymin=`/`ymax=` 显式纵轴范围，多序列默认按数据范围留白、不再强制从 0 起算；单序列 `values=` 行为不变）；`heatmap` 支持 `xlabels=`/`ylabels=`/`colorbar=1`/`label_size=`/`label_color=`/`label_pad=`（轴标签与网格的间距，默认 4；`pad=0` 且有 `xlabels` 时自动为标签预留底部空间，标签不再溢出热图/画布）/`cell_labels=1`（格内数值，密集栅格化模式下仍逐格输出 `<text>`；数值去掉多余小数尾零，`0.0` 渲染为 `0`）/`cell_label_size=`（默认按格尺寸自适应）/`cell_label_color=auto|#hex`（`auto` 按格底色亮度选深/浅墨色）/`colorbar_title=`（色条标题，放在 colorbar 上方且不与顶部刻度重叠；贴近画布顶部时自动右移并把顶部刻度下移）/`colorbar_ticks=`（刻度个数如 `3` 或显式列表 `"0,2.5,5"`，默认最小/最大两档）/`colorbar_w=`（色条宽，默认 8）；`tokens`（`items="[CLS],the,cat,[SEP]"` 一行 token 芯片：`w=`/`h=`/`gap=`/`rx=`/`colors=`（循环）/`item_colors="#a,#b,#c"`（逐芯片颜色，按位置取色）/`fill=`/`stroke=`/`sw=`/`size=`/`color=`）；`badge`（通用 OSS 徽章：`x y w h text fill color size rx icon stroke sw pad icon_size icon_color`，`w` 省略时按文本+图标自动宽度，`icon=` 取通用图标集，SVG 与 PPTX 均导出原生形状）
- 波形：`wave`（`x y w h rx fill stroke sw color wave_sw label`；通用波形参数：`frame=0` 只画曲线不画外框、`pad` 曲线左右内边距、`cycles` 周期数（可小数）、`amp` 相对 `(h-14)` 的振幅比例、`amp_px` 绝对振幅（像素，优先于 `amp`）、`phase` 相位（单位：周期）、`t0`/`t1` 归一化起止窗口（用于截取局部波形，如单峰 `cycles=1 t0=0.25 t1=0.75`）、`steps` 采样步数、`lw` 为 `wave_sw` 别名、`area=1` 在曲线与基线之间填充包络（`area_fill=` 填充色，默认曲线色；`area_opacity=` 默认 0.18；`area_base=` 绝对基线 y，默认波形中心线）；SVG 与 PPTX 导出共用同一套几何）
- 工程图标：`icon kind=db|gpu|server|lock|clock` 等；`accent=` 给支持双色的图标（`robot`、`doc_search`、`tools`）上第二色；`style=line|duotone|filled`（默认 `line` 保持原样；`duotone` 在 24×24 图标下垫一层主色浅色圆角底 + 主色描边字形；`filled` 用主色实心圆角底 + 白色字形；`db/gpu/server/lock/clock` 同样支持）；`size>=40` 时描边按比例加粗（`size=56` 约 ×1.16，上限 ×1.4），避免大尺寸显得单薄；`shadow=` 可配置阴影；通用图标集（24×24 描边风格）：`lock flame cpu database brain check warn robot user cross tick gear graph doc_search plus_badge gavel scale shield scroll bulb scissors checklist q_bubble sync tools search pin hazard cloud recycle trophy question pencil thumbs_up thumbs_down docs microscope angry heart star snowflake hourglass eye target flag key link bell calendar folder download upload chat mail lightning wifi battery video music image`
- 序列与芯片：`dot_row x y n= r= gap= colors="#a,#b,#c" active="1,3,5" active_color= stroke= sw= labels="a,b,c" label_size= label_color=`（圆点序列，用于 packet/token/序列示意：`x y` 为第一个圆点圆心，`gap=` 为相邻圆心距默认 14，`r=` 默认 5，`n=` 默认 5；`active=` 为 1-based 索引列表，命中点用 `active_color=` 默认 `#1d4ed8`；`labels=` 在每个点下方居中标注；输出 n 个可编辑 `<circle>`，SVG 与 PPTX 共用）；`chip_row x y items="a,b,c" w= h= gap= rx= colors="#a,#b,#c" fill= stroke= sw= size= color= weight=`（彩色芯片行，用于 token/字段/标签序列：`x y` 为第一个芯片左上角，`w=` 默认 44、`h=` 默认 22、`gap=` 默认 6、`rx=` 默认 6；`colors=` 逐芯片循环着色，省略时用 `fill=` 默认 `#e0f2fe`；每个芯片一个圆角矩形 + 居中文本，SVG 与 PPTX 共用）
- 真实产物：`code x y w= h= lines="..."`（等宽代码块：`lines=` 用 `
` 分行，`title=` 可选文件名条，`size=` 默认 11，`line_numbers=0` 关闭行号，`fill=` 默认 `#f8fafc`，`stroke=` 默认 `#cbd5e1`，`rx=` 默认 6；关键字/字符串/注释/数字自动着色，SVG 与 PPTX 共用）；`table x y w= cols="A,B,C" rows="a|b|c;d|e|f"`（数据表：`cols=` 表头、`rows=` 用 `;` 分行、`|` 分列，`header=0` 关闭表头，`size=` 默认 11，`row_h=` 默认 `size*2`，`align=left|center|right`，`zebra=0` 关闭斑马行，`fill=`/`header_fill=`/`zebra_fill=`/`stroke=`/`rx=`；SVG 与 PPTX 共用）；`panel style=paper`（平涂浅底、无描边、直角、无阴影，论文图默认面板写法；仍可用 `stroke=`/`rx=`/`shadow=` 覆盖）
- 彩色插图：`illustration kind=… x y size=96 color= accent= fill= shadow= opacity=`（也可用 `w=`/`h=` 指定宽高，默认 96px；`color=` 主色、`accent=` 辅色、`fill=` 浅底色，省略时用各插图自带的协调配色；`shadow=` 复用阴影滤镜；`opacity=` 整体透明度）。31 个多色矢量插图（24×24 坐标系，按 `size/24` 缩放，描边视觉宽度保持在约 2px）：`robot`（橙色机身/天线/眼睛/轮子）、`book`（蓝色封面/书页/书签）、`network`（彩色节点 + 连线，`n=` 节点数 3–12，默认 6）、`search_tree`（根/分支/叶子，`depth=` 1–3 默认 2，`highlight=left|right` 高亮路径）、`document`（纸张/折角/文本行/勾选徽章）、`database`（圆柱 + 分层 + 指示灯）、`brain`（双色脑半球 + 脑回）、`magnifier`（放大镜 + 高亮星芒）、`lightbulb`（灯泡 + 光芒 + 灯座）、`chart`（卡片内柱状 + 折线）、`gear`（主齿轮 + 辅齿轮）、`cloud`（云 + 服务器）、`server`（三层机架 + 指示灯）、`user`（人物头像卡片）、`folder`（文件夹 + 纸张 + 标签）、`flask`（烧瓶 + 液体 + 气泡）、`quadrant`（2×2 象限图：四象限粉彩底 + 中心徽章，`labels="A,B,C,D"` 可选四象限标签，默认无字）、`radial`（径向分类图：中心圆 + 外环节点 + 连线，`n=` 4–10 默认 6）、`stack_cards`（3D 倾斜堆叠卡片，浅→深同色系，`n=` 2–5 默认 3）、`photo_frame`（白边相框 + 内阴影 + 天空/太阳/山形剪影/水面，表示示例照片）、`render_grid`（渲染小图网格：每格双色渐变底 + 简单几何体，`n=` 2–3 默认 2，即 2×2/3×3）、`waveform`（音频/信号波形：对称包络竖条，`bars=` 6–40 默认 18）、`point_cloud`（3D 点云：坐标轴 + 深度大小/颜色变化的散点）、`matrix`（矩阵网格：n×n 彩色格子 + 行列刻度，`n=` 3–6 默认 4）、`file_stack`（3–4 张错位叠放的文档/pcap 文件：折角 + 文本行 + 强调色徽章，`n=` 3–4 默认 3）、`step_badge`（编号圆形徽章：`n=` 默认 1 或 `text="1"`，`r=` 半径 5–11 默认 9.2，`color=` 主色，深色底白字/浅色底深字）、`molecule`（六元环 + 侧链原子/键）、`code_window`（代码窗口：标题栏 + 三圆点 + 代码行）、`doc_stack`（3 张错位叠放文档）、`pcap_stack`（4 张错位叠放 pcap 文件 + 标签条）、`packet_dots`（包序列圆点阵，`n=` 4–12 默认 8，绿/红/蓝三色）。SVG 输出 `<g data-prim="illustration" data-kind="…">`，PPTX 走 `shared` 片段路径导出为原生形状/自由曲线（无 approximation；`opacity=` 在 trace 标 `opacity` approximation）
- 文本与公式：`text`（`\n` 多行、`underline=1`、`{#hex:彩色}`、`font=sans|serif` 或任意字面字体族名如 `font="Comic Sans MS"`（元素级 `font=` 优先于 canvas `font=`）、`letter_spacing=`/`ls=` 字距、`italic=1` 斜体、`\$` 转义字面美元符（`$...$` 为斜体富文本、`{#hex:文字}` 为着色富文本、`{u:文字}` 为局部下划线、`{b:文字}` 为局部加粗）、`blur=` 软边、`stroke=`/`sw=` 同色描边加粗（faux-bold，`paint-order="stroke"` 描边在填充之下，用于参考字比任何已装字重更粗时）、`halo=<color>`/`halo_width=` 文字光晕（同色描边垫底的双层文本，提升小字在彩色底上的可读性；PPTX 导出为原生文字描边 `<a:ln>`）、`shadow=` 可配置阴影、`scale_x=` 水平压缩字形（如 0.82 匹配窄体参考字体，绕锚点 x 缩放并与 `rot=` 组合；SVG 专用，PPTX 不写））、`math`（`blur=`/`opacity=`/`stroke=`+`sw=`（同色描边加粗，与 `text` 一致）、`halo=<color>`/`halo_width=` 光晕、`shadow=` 可配置阴影；PPTX 中 `halo` 记为 approximation，其余与其它图元一致；`\log`/`\exp`/`\sin`/`\max`/`\argmax`/`\softmax` 等函数名渲染为正体；`script_scale=`（默认 0.64）/`script_drop=`（0.24）/`script_raise=`（0.42）控制上下标比例与偏移；数学模式里的 `-` 渲染为减号 `−`（`\text{}`/`\mathrm{}` 内仍是连字符）；离线解析 `\frac`、`\sqrt`、`\sum`、`\hat`/`\bar`/`\tilde`/`\vec`（重音一律画成居中笔画，不用字体重音符号）、`\left`/`\right`（含 `\left.`/`\right.` 空定界符）、`\mathcal`/`\mathbb`/`\mathrm`/`\mathbf`/`\mathit`/`\text`、希腊字母（含 `\kappa`/`\varphi`/`\vartheta`/`\chi`/`\zeta`/`\eta`/`\iota`/`\nu`/`\xi`/`\upsilon`/`\varrho`/`\varsigma`/`\varpi`、`\circ`/`\angle`、`\top`/`\mid`/`\perp`/`\propto`/`\sim`/`\equiv`/`\ll`/`\gg`/`\star`/`\dagger`/`\ell`/`\hbar`/`\emptyset`/`\subset`/`\supset`/`\notin`/`\wedge`/`\vee`/`\neg`/`\Rightarrow`/`\Leftarrow`/`\Leftrightarrow`/`\leftrightarrow`/`\rightarrow`/`\leftarrow`/`\mapsto`/`\uparrow`/`\downarrow`/`\vdots`/`\ddots`/`\prime`/`\degree`/`\bullet`/`\otimes`/`\int`/`\oint`/`\leq`/`\geq`/`\ne`、`\Re`/`\Im`/`\aleph`/`\triangle`/`\square`/`\diamond`/`\blacksquare`、转义花括号 `\{`/`\}` 与 `\Gamma`/`\Theta`/`\Lambda`/`\Xi`/`\Pi`/`\Upsilon`/`\Psi` 等大写）、嵌套 `_{}`/`^{}`；`font=sans|serif|math` 或字面字体族名切换 SVG 字形（默认 Times 数学字体，PPTX 走 OMML 自带数学字体）；SVG 为矢量排版，PPTX 导出为原生 OMML 公式，禁止用 `text` 拼公式）
- 照片/插图：`asset`（`x y w h src="相对路径或 data URI"`，`fit=cover|meet|stretch`（stretch 不保持宽高比，用于裁图尺寸与元素尺寸不一致时精确贴合）、`clip=round|circle`、`rx=`、`shadow=1`、`opacity=`、`blur=`（像素 σ）；CLI/verify 会把相对 `src` 内联为 data URI，SVG 输出 `<image>`，PPTX 导出为嵌入图片；裁参考图用 `node skills/semagram-figure/scripts/crop_asset.mjs --ref <ref> --box x,y,w,h --out <path>` 生成 asset 行）；纯矢量彩色插图用上面的 `illustration` 原子（无需外部图片，SVG 与 PPTX 均可编辑）
- 复用宏：`def name ... end` / `use name x=... y=...`（宏体按缩进结束，显式 `end` 行可选；宏与 `row/col/grid/stack/dag` 展开后，元素的 `line` 仍指向源文件行，`inspect`/`align`/`iterate` 可直接定位；宏展开的元素还带 `macro={name,useLine,bodyLine}`，`align`/`iterate --propose align` 对宏实例改的是 `use` 行的 `x=`/`y=`（宏体用 `${x}`/`${y}` 时），不会误改共享的宏体行；宏体占位符 `\${name}` 支持算术：`\${x+cw*2}`、`\${(w-gap)/2}`、`\${y-h/2}`）

## CLI 与 PPTX 校验
```bash
node bin/semagram.mjs input.sema -o out.svg --theme neurips --lint --check
node bin/semagram.mjs input.sema -o out.pptx --theme original --font arial   # 或 --font times；中文宋体
node bin/semagram.mjs input.sema --data pts.csv -o out.svg
node bin/semagram.mjs input.sema --json-ir
node bin/scene.mjs input.scene.json -o out.pptx   # Scene 路径：math 同样导出为原生 OMML 公式
python3 scripts/verify_pptx.py out.pptx
node .workbuddy/skills/semagram-figure/scripts/pptx-audit.mjs out.pptx --font arial --open   # 结构/字体/OMML + PowerPoint 实测打开
node .workbuddy/skills/semagram-figure/scripts/verify.mjs input.sema --ref ref.png --outdir out/check --strict  # 编译→渲染→审计→复核
node .workbuddy/skills/semagram-figure/scripts/iterate.mjs input.sema --design --write  # 无参考图：按 lint/style-audit/geometry 告警自动精修（网格、字号/线宽/圆角、文字越界、对比度）
```

## 质检工具口径
- `style-audit.mjs`：只传 `.sema` 时自动编译临时 SVG 再跑 SVG 级检查（`grayText`/`strokeWidths`/`typeSizes`/`nearAlign` 等）；`#475569` 弱文字与近白文字不计入灰字；中位字号阈值按画布宽度分档（单栏 760–900px ≥1.15%W，双栏 1100–1400px ≥1.0%W，900–1100px 线性过渡）；`dots` 图例词含 `subject|candidate|query|known|emerging|legend|dataset|method|baseline|ours|model`，或圆点 24px 内存在 `text`；`stroke-width` 统计跳过 `stroke="none"` 与 `curve`/`vec`/`bars`/`heatmap`/`boxplot`/`radar`/`hop_graph`/`vec_col`/`slab`/`module`/`illustration`/`icon` 等原子内部线宽（`tokens` 的 `sw=` 仍计入）；`icon`/`illustration` 的 `translate(...) scale(...)` 组与 `db/gpu/server/lock/clock` 专用图标的 `<g data-prim="icon">` 组整体跳过（内部线宽、圆角、填充不计入图级统计）。**仪表盘味检查（advisory，不阻断）**：`headerBars`（`panel title_style=bar` 或宽 ≥ 面板宽 80% 且高 ≤ 40px 的高饱和 `rect`）> 2 告警；`cardGrid`（同 w/h、`rx ≥ 6` 的圆角白卡 ≥ 5 个）告警；`hues`（高饱和色相家族 > 4，或总色系家族 > 4）告警；`flowArrows`（跨面板/跨阶段箭头 < 2）告警。
- `bin/geometry.mjs`：`circle`/`dot`/`ellipse`/`op`/`star`/`radar`/`hop_graph` 用锚点 `cx/cy`、`text`/`math` 用锚点 `x/y` 参与 `alignment` 统计（不再用估算框边）；`rot=-90` 等旋转 `text` 的对比度按锚点判定其背景形状，不用未旋转的估算框；渐变填充（`fill=c0->c1`、`fill=radial:c0->c1`）按中间色参与对比度；`palette` 的 `chromatic` 不计入 `text`/`math` 的文字色与粉彩填充（lum ≥ 0.86 且 chroma ≤ 0.36）；`tokens` 按 `items` 展开为每个芯片的 `rect` + 居中 `text`（与渲染同公式 `x + i*(w+gap)`，支持 `item_colors=`），overlap/contrast/alignment 覆盖每个 token。
- `figure-audit.mjs`（`detail-audit`）：`bars`/`heatmap`/`curve`/`scatter`/`boxplot`/`radar` 以及 `poly role=bars` 计入微图；纯数据图（数据图元 ≥3、文本框 ≤1 且数据图元占微图一半以上）阈值降为 `micro ≥ 3 / types ≥ 2`，文本框堆砌图仍按 `micro ≥ 6 / types ≥ 3 / ratio ≥ 0.4` 拒绝。

## 插件 API（`window.Semagram`）
- `Semagram.parse(dsl)` / `Semagram.compile(dsl, opts)` / `Semagram.lint(dsl)`
- `Semagram.exportNativePptx(dsl, theme)`
- `Semagram.registerData(name, [[x, y, cls], ...])`
- `Semagram.registerPrimitive(name, (attrs, theme) => svgString)`
- `Semagram.registerTheme(name, palette)`
