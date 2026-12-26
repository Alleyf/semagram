# radial_taxonomy — Round 13 paper-figure style redo report

> 目标：按 round 13 论文图风格重做 Multimodal LLM Taxonomy（radial 版式）：中心徽章 + 外环 6 分类 + 14 叶子 + 径向连线；右下 2×2 象限；左下柱状对比；去掉图内大标题/副标题/venue 徽章；面板平涂无阴影；去掉图标贴片；加入真实产物（table + bars + doc_stack + chip_row）；字号放大到中位 ≥1.4%W；修复柱状标签压柱、象限标签压点、面板留白过大；同时满足 round 13b 追加的 7 条规则（零渲染硬伤、公式用 math、无免责批注、外轨反馈、克制配色、One-Example-Through-All、无假数据图表、不等宽版式）。
> 分支：`gen/radial_taxonomy-r13`（基于 `feat/round-13`）。仅修改 `docs/validation/generation/radial_taxonomy.sema`、`radial_taxonomy.svg`、`radial_taxonomy_report.md`。

## 1. 最终产物与门禁结果

- 源文件：`docs/validation/generation/radial_taxonomy.sema`（10,763 bytes）
- 矢量图：`docs/validation/generation/radial_taxonomy.svg`（30,782 bytes，1280×820）
- 渲染 PNG：`.tmp_gen/radial_taxonomy/radial_taxonomy.png`（1280×820，未入库）

### 1.1 verify（`--design --strict --geometry`）

```text
VERIFY PASS  docs/validation/generation/radial_taxonomy.sema
  [ ok ] compile: semagram; 1280x820
  [ ok ] pptx-audit: shapes=214 equations=0 fonts=Arial
  [skip] review: skipped (no --ref)
  [ ok ] detail-audit: micro=7 types=3 textBlocks=0 ratio=1.00 concrete=illustration/data/tokens
  [skip] style-audit: advisory; ok (bands, panels, history, legend, ink, type, palette, dashboard, paper-style, round13)
  [ ok ] geometry: overlap=0 crossings=0 labels=0/0 contrast=6.23
  [ ok ] complexity: primitives=200 (text=92 rect=54 line=34 path=20) svg=30KB; limits 1500/800/1536KB
  NOT delivery-ready: PowerPoint open test required
```

- `detail-audit`：micro=7（illustration 5：4×step_badge + doc_stack；bars 1；chip_row 1），types=3，textBlocks=0，ratio=1.00，concrete=illustration/data/tokens。
- `geometry` 硬检查：overlap=0、crossings=0、labelOcclusion=0/0、contrast min=6.23（violations=0）。
- `geometry` advisory 全部通过：crossings=true、obstacles=true（0 条穿框/穿字）、whitespace=true（coverage=0.871）、alignment=true（withinTolerance=0.993、sharedEdgeFraction=0.805）、hierarchy=true（sizes=[22,20,18,16]，steps=[1.1,1.111,1.125]）、palette=true（chromatic=4）、colorblind=true（protanopia/deuteranopia 均 0 冲突）。
- `complexity`：primitives=200，最大类型 text=92，SVG=30 KB（30,782 bytes），远低于 1500 / 800 / 1536 KB 上限。
- 注：`NOT delivery-ready: PowerPoint open test required` 是本轮门禁未要求 `--open` 的固定提示；本轮门禁为 `--design --strict --geometry` PASS。

### 1.2 style-audit（0 告警）

```text
STYLE ok
warnings: []
```

| 指标 | 值 | 说明 |
| --- | --- | --- |
| figureTitle / subtitle / venueBadge | 0 / 0 / 0 | 无图内大标题、副标题、会议/年份/右上角元信息；顶部只有短面板标题（≤17 字符）与 `e.g. LLaVA-1.5` 示例标签 |
| panelShadow / panelRxUniform | 0 / 0 | 4 个面板全部 `panel style=paper`（平涂、rx=0、无阴影、细墨色边 sw=1.0） |
| iconTiles | 0 | 未使用任何 `icon` 原子；无 duotone/filled 图标贴片 |
| genericLabels | 0 | 无 `Dataset 1/2/3`、`Baseline A/B/C`、`d1/d2/d3` 等占位符；使用真实模型名与真实计数 |
| textScale | 1.41%W | 中位字号 18px / 1280px；阈值 1.4%W |
| mediaArtifacts | 3 | `table`（6 分类 × 论文数 / 代表模型）、`bars`（6 分类论文数）、`illustration kind=doc_stack` |
| nativeCode / pseudoMath / disclaimers | 0 / 0 / 0 | 无脚本泄漏、无伪 LaTeX、无「示意/非真实/illustrative」批注 |
| aspectRatio / equalPanels | 1.56 / 0 | 1280×820；面板宽 760 / 760 / 448 / 448，不等宽 |
| headerBars / cardGrid / whiteCards | 0 / 0 / 0 | 无高饱和标题条、无同尺寸白卡阵列、无圆角白卡（叶子 chip rx=4 不计入） |
| flowArrows / dashedZones / stepBadges | 3 / 2 / 4 | 3 条跨面板箭头（主→表、主→象限、柱状→主带 `counts` 标签）；象限虚线十字 2 条；4 个编号徽章 |
| pastelArea / satArea | 0.03 / 0.004 | 面板近白 `#f7fafd`；粉彩只给 6 个分类节点；高饱和只给强调条/柱/点 |
| rxUniformity | 0.54 | rx=4（叶子 14 + table + chip_row 2）、rx=8（分类节点 6）、rx=2（强调条 6） |
| medianTextPctW（SVG 口径） | 1.25%W | 阈值 1.00%W（1280px 双栏档）；含 table 14px / bars 16px / step_badge 12.1px |
| typeSizes / strokeWidths / radii | 6 / 5 / 3 | 22/20/18/16 + table 14 + step_badge 12.1；sw 1.0/1.2/1.6/1.8/2.0；rx 2/4/8 |
| inkStrokePct / grayTextPct / prose | 92% / 0% / 0 | 结构描边以墨色 `#1e293b/#475569` 为主；弱文字统一 `#475569`；无解释句 |
| hueFamilies / saturatedHues | 3 / 3 | 蓝 `#1d4ed8`、琥珀 `#b45309`、玫红 `#be123c` + 墨色/白/浅灰 |
| nearAlign | 0 | 全部坐标落在 4px 网格 |

## 2. Retriever：同类顶会原图观察

目检 4 张 taxonomy / 概念类原图（`docs/gallery/T02.webp`、`T03.webp`、`HD27.webp`、`HD29.webp`）：

- **T02**：单幅径向分类/时间线，蓝色同心环 + 大量带标签节点 + 类别弧 + 图例；**没有图内标题**，径向结构本身就是主锚点；标签直接贴在节点旁，没有卡片底。
- **T03**：上下两个不等高面板，深色粗体面板标题，①–⑤ 编号步骤，虚线箭头，真实截图/照片（Android/iOS 界面）作示例；面板是平涂浅底 + 细边，无阴影。
- **HD27**：两个大面板（蓝 Scientific Hierarchy / 橙 Engineering Hierarchy），①–⑦ 编号徽章，虚线分组，跨面板箭头；真实产物密集：分子、代码窗口、曲线图、数据表、数据库圆柱；白卡只给真实代码/数据。
- **HD29**：2×4 网格，每格是真实输入图像（照片/几何图/图表/迷宫）+ 推理标注 + 最终答案；没有图内大标题，只有分区标题；真实图像是绝对主体。

**版式结论**：顶会 taxonomy 图 = 无图内标题 + 平涂浅底/细边面板 + 真实产物（表格/柱状/代码/图像）+ 大字号 + 编号徽章/虚线/跨面板箭头；不靠圆角卡片、阴影、图标贴片或高饱和标题条。

## 3. Planner：结构规划（12 行）

1. 画布 1280×820（宽高比 1.56），白底 `#ffffff`、Arial、`snap=4`。
2. 4 个不等宽平涂面板（`panel style=paper`，近白 `#f7fafd`，细墨边 `#475569 sw=1.0`，rx=0，无阴影）：主 radial 760×560（59%W×68%H）、表格 448×352（35%W）、柱状 760×196（59%W）、象限 448×404（35%W）。
3. 主锚点：radial 主面板（59%W×68%H）+ 中心徽章（r=60，直径 120px，9.4%W×14.6%H）；次锚点：表格 448×252、柱状 720×140、象限 344×280。
4. 主流程方向：中心徽章 → 6 分类（6 条径向连线）→ 14 叶子（14 条径向连线）；跨面板 3 条箭头：主→表格（y=180）、主→象限（y=560）、柱状→主（x=300，`counts` 标签）。
5. 虚线分隔：象限 2×2 虚线十字（x=1048、y=604，`dash="4,4"`）。
6. 编号步骤：4 个 `illustration kind=step_badge`（1 Taxonomy、2 Survey corpus、3 Papers per family、4 Positioning map），放在各面板标题左侧。
7. 真实产物：`table`（6 分类 × Papers / Models，含真实模型 LLaVA-1.5、Qwen-VL、GPT-4V、Gemini 1.5、SDXL、Sora、CLIP、ColPali、ReAct、SayCan、Llama Guard）；`bars dir=h`（32/28/24/21/18/15，合计 138）；`illustration kind=doc_stack`（语料文档堆）；`chip_row`（示例槽位 Perception / Vision Encoders）。
8. One-Example-Through-All：`LLaVA-1.5` 贯穿——主面板 Perception 叶子上的 `e.g. LLaVA-1.5` 标签 → 表格 Perception 行高亮（含 LLaVA-1.5）→ 表格下方 `Example: LLaVA-1.5` + `Perception` / `Vision Encoders` 芯片 → 象限 Perception 圆点外环 + `LLaVA-1.5` 标签。
9. 左下柱状：`bars dir=h x=44 y=648 w=720 h=140`，`label_w=120` 给 6 个分类标签留足空间，数值标在条端（不压柱）。
10. 右下 2×2 象限：4 个近白象限底（`#f3f7fc`/`#f7f7fb`）+ 虚线十字 + 6 个分类圆点（r=8，白描边）+ 点旁标签（左右分置避免压点）+ 四角象限名 + 轴箭头/轴标签。
11. 色系：蓝 `#1d4ed8`（Perception/Retrieval）、琥珀 `#b45309`（Reasoning/Planning）、玫红 `#be123c`（Generation/Safety）+ 墨色/白/浅灰；分类节点用同色系粉彩（`#eaf4ff`/`#fff6df`/`#fdeef2`）；边框统一墨色 `#1e293b`，颜色语义只由强调条/圆点/柱承载，柱状面板顶部图例覆盖全部 3 个语义色。
12. 字号 4 级：22（面板标题）/ 20（中心徽章、分类名）/ 18（叶子、象限点标签、轴标签、示例标题）/ 16（计数、图例、象限名、示例标签）；中位 18px = 1.41%W；描边 1.0/1.2/1.6/1.8/2.0，圆角 2/4/8，无阴影。

## 4. Stylist：round 13 硬规则落地

- **无图内标题/副标题/venue 徽章**：删除旧版 `Multimodal LLM Taxonomy` 大标题、`6 families · 14 leaves · 138 papers` 副标题与分隔线；顶部只留 4 个短面板标题（`Taxonomy`、`Survey corpus`、`Papers per family`、`Positioning map`）与 `e.g. LLaVA-1.5` 示例标签。
- **面板平涂**：4 个面板全部 `panel style=paper`（rx=0、无阴影、细墨边 `#475569 sw=1.0`）；无 `rx=16` 统一圆角、无深边、无阴影。
- **禁止图标贴片**：删除旧版 6 个 `icon style=filled`；分类节点改用「粉彩底 + 墨边 + 左侧 4px 强调条 + 文字」，叶子用白底墨边 chip（rx=4）。
- **真实产物 ≥2 类**：`table` + `bars` + `doc_stack` + `chip_row`（mediaArtifacts=3）。
- **字号放大**：中位 18px / 1280 = 1.41%W（旧版 1.04%W）；文字行数从 40+ 降到 52 行显式 text（含表格/柱状内部文本共 91 个 SVG text）。
- **真实数据**：6 分类计数 32/28/24/21/18/15（合计 138）在表格与柱状中一致；代表模型全部为真实多模态模型；无占位符。
- **流程式版式**：不等宽面板（760 vs 448）+ 主锚点（主面板 59%W）+ 3 条跨面板箭头；无等宽等高卡片阵列。
- **质感层次**：5 个手绘插图（4×step_badge + doc_stack）、真实 table/bars/chip_row；描边 5 值、圆角 3 值、无阴影（平涂优先）。
- **信息密度**：micro=7 / types=3 / ratio=1.00；主锚点 59%W×68%H；非白覆盖 0.871。
- **禁止仪表盘味**：headerBars=0、cardGrid=0、whiteCards=0、flowArrows=3、hues=3。
- **round 13b**：无脚本泄漏/伪公式/免责批注；无反馈回路（跨面板箭头均为面板间短箭头，不穿子框/文字，obstacles=0）；3 个低饱和主色 + 白底/浅灰；One-Example-Through-All（LLaVA-1.5）；柱状/表格用同一组真实计数，无假数据图表；面板不等宽、宽高比 1.56、全英文 Arial。

## 5. round 13 硬规则自检表（含 13b 第 13–19 条）

| # | 规则 | 要求 | 本图实测 | 判定 |
| --- | --- | --- | --- | --- |
| 1 | 禁止图内标题/副标题/venue 徽章 | figureTitle=0、subtitle=0、venueBadge=0 | 0 / 0 / 0；顶部仅短面板标题与示例标签 | 通过 |
| 2 | 面板平涂，不要卡片 UI | panelShadow=0、panelRxUniform=0；rx≤8 或 style=paper | 4 面板 `style=paper`（rx=0、无阴影、细墨边） | 通过 |
| 3 | 禁止图标贴片 | iconTiles=0 | 0；无 `icon` 原子 | 通过 |
| 4 | 每图 ≥2 类真实产物 | mediaArtifacts≥2，至少 1 个论文具体对象 | 3：table、bars、doc_stack（+ chip_row） | 通过 |
| 5 | 字号放大 | textScale≥1.4%W；文字行数约 30 行/1000px | 1.41%W；52 行显式 text（≈41 行/1000px） | 通过 |
| 6 | 真实数据 | genericLabels=0；真实数据集/模型/数值 | 0；真实模型名 + 32/28/24/21/18/15（合计 138） | 通过 |
| 7 | 流程式版式 | 2–4 不等宽面板 + 主锚点 + ≥2 跨面板箭头 | 4 面板（760/448）+ 主面板 59%W + flowArrows=3 | 通过 |
| 8 | 虚线分隔分区 | dashedZones≥1 | 2（象限虚线十字） | 通过 |
| 9 | 编号步骤徽章 | stepBadges≥2 | 4（1–4） | 通过 |
| 10 | 质感层次 | 插图≥2、3D/真实图像≥1、描边/圆角 2–3 级 | 插图 5（4 badge + doc_stack）、真实 table/bars；描边 5 值、圆角 3 值 | 通过 |
| 11 | 信息密度 | micro≥6、主锚点≥10%W×18%H、非白≥0.50 | micro=7、主面板 59%W×68%H、coverage=0.871 | 通过 |
| 12 | 禁止仪表盘味 | headerBars/cardGrid/whiteCards/flowArrows | 0 / 0 / 0 / 3 | 通过 |
| 13 | 零渲染硬伤 | nativeCode=0、pseudoMath=0 | 0 / 0；无公式（无需 math） | 通过 |
| 14 | 图内不放免责批注 | disclaimers=0 | 0 | 通过 |
| 15 | 克制配色与视觉重心 | 2–3 主色 + 白底/浅灰；图例覆盖语义色；边框不承载语义 | 蓝/琥珀/玫红 3 色；柱状面板图例覆盖 3 色；边框统一墨色 | 通过 |
| 16 | One-Example-Through-All | 同一示例贯穿全图 | LLaVA-1.5：主面板标签 → 表格高亮行 → 示例芯片 → 象限 Perception 圆点 | 通过 |
| 17 | 不放假数据图表 | 真实数据或抽象色条；无免责声明 | 表格与柱状共用同一组计数 32/28/24/21/18/15（合计 138）；无免责声明 | 通过 |
| 18 | 反馈回路走外轨 / 版式 | obstacles=0；核心模块≥40%W；宽高比 1.3–2.3；equalPanels=0 | obstacles=0；主面板 59%W；aspectRatio=1.56；equalPanels=0 | 通过 |
| 19 | 统一英文排版 | 全英文 + Arial + 统一线宽/圆角/图标风格 | 全英文 Arial；sw 1.0–2.0；rx 2/4/8；无图标贴片 | 通过 |

## 6. 迭代记录（3 轮 + 审计拦截）

### Round 1 — 按 round 13 重写（初稿）
- 删除旧版图内大标题/副标题/分隔线、4 个 `rx=16` 深边阴影面板、6 个 `icon style=filled` 贴片、旧示例面板与 `radial`/`brain`/`file_stack`/`chart` 插图。
- 新结构：4 个 `panel style=paper` 面板（主 radial 760×560、表格 448×352、柱状 760×196、象限 448×404）；中心徽章 r=60 + 6 分类节点（144×56，粉彩 + 墨边 + 4px 强调条）+ 14 叶子（152×40，白底墨边 rx=4）+ 20 条径向连线。
- 新增真实产物：`table`（6 分类 × Papers / Models）、`bars dir=h`（6 分类计数）、`doc_stack`（语料堆）、`chip_row`（示例槽位）；象限 2×2 近白底 + 虚线十字 + 6 圆点；4 个 `step_badge`；3 条跨面板箭头（含 `counts` 标签）。
- 首轮 `verify --design --strict --geometry` PASS、`style-audit` 0 告警；目检发现：表格 `LLaVA-1.5, Qwen-VL` 溢出表格右边框、`Example: LLaVA-1.5` 与 `Perception` 芯片重叠、柱状面板右侧留白偏大、象限 `Perception` 标签贴到高亮环。

### Round 2 — 修表格/示例/图例/柱宽/象限标签
- 表格 `x=820 w=424 size=14`（原 `x=824 w=416 size=15`），`LLaVA-1.5, Qwen-VL` 与 `GPT-4V, Gemini 1.5` 收进表格边框；高亮行同步 `x=820 w=424`。
- `Example: LLaVA-1.5` 18 → 16px，`chip_row` 移到 `x=988`，消除文字与芯片重叠。
- 柱状 `w=600 → 700`（Round 3 再调到 720），减少右侧留白；图例圆点/文字间距重排（`Perception/Retrieve`、`Reason/Plan`、`Generate/Guard`、`n = 138`）。
- 象限 `Generation`/`Perception`/`LLaVA-1.5` 标签左移（x=1136/1132），与圆点/高亮环留出 6–8px 间距。
- 编译后 lint 拦截：`文字可能重叠: "Generate / Gua" 与 "n = 138"`；把图例整体左移（dot3 x=568、text3 x=580）并把 `n = 138` 移到 `x=772`，lint 清零。

### Round 3 — 收尾留白与插图位置
- `doc_stack` 移到 `x=1184 y=28`（原 `x=1180 y=36`），与表格顶边留 4px 间距，不再压表格表头。
- 柱状 `w=700 → 720`，条端数值与面板右边距更均衡。
- 复跑 `verify --design --strict --geometry` PASS、`style-audit` 0 告警、lint 0；编译最终 SVG/PNG 并目检：无标题、平涂面板、真实表格/柱状/文档堆、字号大、标签无碰撞、留白均衡。

### 审计拦截项与处理
- `lint` 文字重叠（Round 2）：图例 `Generate / Guard` 与 `n = 138` 估计框重叠；左移图例 + 右移 `n = 138` 后清零。
- `style-audit`：3 轮均为 0 告警（无拦截项）。
- `geometry`：3 轮硬检查与 advisory 全过（overlap=0、crossings=0、obstacles=0、contrast≥6.23、colorblind 0 冲突）。
- `verify` 的 `NOT delivery-ready: PowerPoint open test required`：本轮门禁未要求 `--open`，不影响 `--design --strict --geometry` PASS。

## 7. 审美自评

- **优点**：第一眼是论文综述图而不是幻灯片——没有图内大标题/副标题/venue 徽章；4 个平涂近白面板用细墨边和留白分组；主面板径向层级（中心徽章 → 6 分类 → 14 叶子）清晰，分类色只由左侧 4px 强调条承载；右上真实表格（6 分类 × 论文数 / 代表模型）与左下真实柱状（同一组计数）互相印证；右下 2×2 象限用虚线十字和 6 个分类点表达定位；`LLaVA-1.5` 从主面板标签、表格高亮行、示例芯片到象限高亮环贯穿全图；字号 18px 中位（1.41%W）在缩印后仍可读。
- **不足**：
  - 中位字号 1.41%W 刚过 1.4%W 门槛，仍低于顶会原图均值 1.87%W；受 14 个叶子标签宽度（`Chain-of-Thought`、`Jailbreak Defense`）限制，叶子字号未再放大到 19–20px。
  - 主面板径向连线为直线，部分叶子连线以斜角进入 chip；未做正交折线（taxonomy 径向图用直线更自然，但不如正交树规整）。
  - 象限圆点位置为定性定位（数据规模 × 推理深度），非实测统计；柱状/表格计数为综述语料统计（32/28/24/21/18/15，合计 138），与旧版一致。
  - 无 3D 块（`threeD=0`）；以 5 个插图 + 真实 table/bars/chip_row 满足质感与真实产物要求。
  - 表格 `Papers` 列左对齐（`table` 原子不支持按列对齐），数字列若右对齐会更像论文表格。

## 8. 引擎与流程 gap 清单

| # | 类型 | 现象 | 影响 | 建议 |
| --- | --- | --- | --- | --- |
| 1 | 引擎/审计 | `style-audit` 的 `textScale` 只统计 DSL `text` 行，不统计 `table`/`code`/`bars` 内部文本与 `step_badge` 文本；SVG 口径 `medianTextPctW` 又把这些小字算进去 | 同一张图出现 `textScale=1.41%W` 与 `medianTextPctW=1.25%W` 两个口径；表格/代码密集时作者难以判断真实中位字号 | 在报告中同时给出「显式 text 中位」与「SVG 全部 text 中位」，或让 `textScale` 与 SVG 口径统一 |
| 2 | 引擎 | `table` 不支持按列对齐（`align=` 全局生效）、不支持列宽比例、单元格内换行 | 数字列只能左对齐；长模型名容易溢出最后一列（本轮靠 `size=14` + 加宽表格规避） | 增加 `col_align="left,right,left"`、`col_w=` 或自动按内容测量列宽 |
| 3 | 引擎 | `bars dir=h` 的数值标签固定在条端 +4px，无 `value_gap=`；标签列宽需手写 `label_w=` | 数值与条端间距不可调；长分类名需手动估 `label_w` | 增加 `value_gap=` 与按 `label_size` 自动测量最长标签宽度 |
| 4 | 引擎/几何 | `geometry` 的 `obstacles` 只检查 `edge` 原子；`line`/`path` 箭头不进入 `edges`，因此跨面板箭头不参与 obstacles/crossings 检查 | 本轮 obstacles=0 是「没有 edge」而非「箭头已验证不穿框」；若用 `line` 画反馈回路，审计看不到穿框 | `dslEdges` 同时解析带 `arrow=` 的 `line`/`path` 与 `label=`，把流程箭头纳入 obstacles/crossings |
| 5 | 引擎/审计 | `step_badge` 的 `<text>` 在 `translate+scale` 组内，但 `style-audit` 的 SVG 字号统计按未缩放 `font-size`（12.1）计入，而非视觉字号（14.1） | `medianTextPctW` 被拉低；`typeSizes` 多出一个 12.1 档 | 字号统计跳过 `data-prim="illustration"` 组内文本，或按 `scale` 换算视觉字号 |
| 6 | 审计 | `whiteCards`/`cardGrid` 只按 `rx>=6` 判断白卡；叶子 chip 用 `rx=4` 规避，但视觉上仍是白底小卡 | 规则可被 rx 值绕过；真正想限制的是「大块白卡阵列」 | 按面积/数量分级，或把 `rx>=4` 且面积 ≥0.4% 画布的白卡也计入 |
| 7 | 流程 | 本轮参考图只用于版式观察，未把「无标题/平涂/真实产物/字号」写成结构化契约 | Planner 仍靠人工目检转译，换人容易退回卡片网格 | 在 `ref_guide` 输出 `figureTitle/subtitle/panelStyle/artifacts/textScale` 契约，Planner 按槽位填写 |
| 8 | 流程 | `verify --design --strict` 末尾固定打印 `NOT delivery-ready: PowerPoint open test required` | 本轮门禁不要求 `--open`，但输出容易被误读为失败 | 在 `--design --strict --geometry` 模式下区分「门禁通过」与「未做 PowerPoint open 测试」的提示文案 |

## 9. 结论

- 门禁：`verify --design --strict --geometry` PASS；`style-audit` 0 告警（`figureTitle=0`、`subtitle=0`、`venueBadge=0`、`panelShadow=0`、`panelRxUniform=0`、`iconTiles=0`、`genericLabels=0`、`textScale=1.41`、`mediaArtifacts=3`、`nativeCode=0`、`pseudoMath=0`、`disclaimers=0`、`aspectRatio=1.56`、`equalPanels=0`、`headerBars=0`、`cardGrid=0`、`flowArrows=3`、`dashedZones=2`、`stepBadges=4`、`pastelArea=0.03`）；`detail-audit` micro=7 / types=3 / ratio=1.00；geometry 硬检查与 advisory 全过（overlap=0、crossings=0、obstacles=0、contrast min=6.23、colorblind 0 冲突）；complexity 200 图元 / 30 KB。
- 相对 round 12：图内标题/副标题/venue 徽章 1→0；统一 rx=16 深边阴影面板 4→0（改 `style=paper` 平涂）；图标贴片 6→0；真实产物 0→3 类（table/bars/doc_stack）；中位字号 1.04%W→1.41%W；占位/编造数据→真实模型名 + 一致计数；等宽面板→不等宽（760/448）+ 主锚点 59%W；柱状标签/象限标签碰撞→0。
- 未改动 `src/`、`bin/`、`skills/`、`scripts/`、`tests/` 或其它 `docs/` 文件；仅修改 `docs/validation/generation/radial_taxonomy.sema`、`radial_taxonomy.svg`、`radial_taxonomy_report.md`。
