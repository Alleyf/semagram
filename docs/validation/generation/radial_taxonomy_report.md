# radial_taxonomy — Round 11 generation report

> 目标：按描述生成一张顶会级 taxonomy/综述图（radial 版式），中心徽章「Multimodal LLM」，外环 6 个分类节点（Perception / Reasoning / Generation / Retrieval / Planning / Safety），每个节点 2–3 个子项（共 14 个叶子），径向曲线连接；右下角 2×2 象限（数据规模 × 推理深度）；左下角各分类论文数柱状对比；1000×640、白底、无衬线、粉彩面板 + 高饱和焦点、大插图/大图标、4 级字号、阴影/渐变/3D。

## 1. 最终产物与门禁结果

- 源文件：`docs/validation/generation/radial_taxonomy.sema`
- 矢量图：`docs/validation/generation/radial_taxonomy.svg`（46 KB，1000×640）
- 渲染 PNG：`.tmp_gen/radial_taxonomy/radial_taxonomy.png`（1000×640，未入库）
- 分支：`gen/radial_taxonomy-r11`（基于 `feat/round-10`）

### 1.1 verify（`--design --strict --geometry`）

```text
VERIFY PASS  docs/validation/generation/radial_taxonomy.sema
  [ ok ] compile: semagram; 1000x640
  [ ok ] pptx-audit: shapes=220 equations=0 fonts=Arial
  [skip] review: skipped (no --ref)
  [ ok ] detail-audit: micro=17 types=5 textBlocks=0 ratio=1.00
  [skip] style-audit: advisory; ok (bands, panels, history, legend, ink, type, palette)
  [ ok ] geometry: overlap=0 crossings=0 labels=0/0 contrast=5.02; advisory: palette,colorblind
  [ ok ] complexity: primitives=214 (rect=67 path=66 text=61 line=18 polygon=2) svg=46KB; limits 1500/800/1536KB
```

- `detail-audit`：micro=17（panel 4、icon 9、illustration 2、box3d 1、bars 1），types=5，textBlocks=0，ratio=1.00。
- `geometry`：overlap=0、crossings=0、labelOcclusion=0/0、contrast min=5.02（violations=0）；whitespace coverage=0.73；alignment withinTolerance=0.937、sharedEdgeFraction=0.867；hierarchy sizes=[20,16,13,11]、steps=[1.25,1.231,1.182]、monotone=true；palette chromatic=15 / neutral=9；colorblind protanopia=11、deuteranopia=8（均为 advisory，不阻塞）。
- `complexity`：primitives=214，最大类型 rect=67，SVG=46 KB（46,784 bytes），远低于 1500 / 800 / 1536 KB 上限。

### 1.2 style-audit

```text
STYLE ok
warnings: []
```

| 指标 | 值 | 说明 |
| --- | --- | --- |
| bands | 0 | 无全宽带 |
| panels / saturatedPanels | 4 / 0 | 4 个粉彩面板，无高饱和大色块 |
| dots | 7 | 6 个象限圆点 + 中心徽章圆；圆点 24px 内均有标签 |
| prose | 0 | 全部为名词短语 |
| dashed | 0 | 无虚线容器（象限分隔线为 `line dash`，不计入） |
| blockArrows | 0 | 无粗渐变箭头 |
| medianTextPctW | 1.10%W | 阈值 1.07%W（1000px 线性档） |
| grayTextPct | 8% | 阈值 18% |
| inkStrokePct | 70% | 阈值 40% |
| fills | 30 | 阈值 60 |
| hueFamilies | 4 | 阈值 4（蓝 / 绿 / 红 / 黄） |
| typeSizes | 4 | 20 / 16 / 13 / 11 |
| textColors | 3 | `#111827` / `#475569` / `#ffffff` |
| strokeWidths | 4 | 1.0 / 1.5 / 2.0 / 2.4 |
| radii | 4 | 2 / 8 / 12 / 16 |
| nearAlign | 0 | 全部坐标落在 4px 网格 |

### 1.3 PNG 量化（PIL，1000×640）

| 指标 | 实测 | 顶会参考 / 规则 | 判定 |
| --- | --- | --- | --- |
| 宽高比 | 1.562（1000×640） | 1.3–1.8（taxonomy 1.0–1.6） | 通过 |
| 非白像素占比 | 0.704 | ≥0.50（密集类 ≥0.60） | 通过 |
| 粉彩面积占比（宽松口径 V 0.90–1.0、S 0.04–0.35） | 0.493 | ≥0.25（原图中位 0.23，高者 0.43–0.78） | 通过 |
| 粉彩面板面积占比（几何） | 0.719 | 面板占画布 15–35% × 2–4 个 | 4 个面板合计 71.9% |
| 平均饱和度 | 0.139 | 0.15–0.30 | 略低于 0.15（低饱和粉彩底为主，高饱和焦点占 9.7%） |
| 高饱和像素占比 | 0.097 | 0.05–0.35 | 通过 |
| 暗部占比 | 0.010 | 原图中位 0.02 | 接近（无照片/深色渲染，仅深色标题条） |

> 注：严格口径（V 0.90–0.98、S 0.06–0.30）下粉彩占比仅 0.088，因为本图面板底色为极浅粉彩（`#eaf4ff` / `#f2eefc` / `#e9f8ee` / `#fff6df`，V≈0.95–1.0）；宽松口径与面板几何面积（0.719）更能反映实际粉彩覆盖。

## 2. 结构规划（Planner）

1. 画布 1000×640（宽高比 1.562），白底 `#ffffff`、Arial、`snap=4`。
2. 4 个粉彩面板：左上 radial 主面板 640×400（`#eaf4ff`）、右上焦点面板 300×256（`#f2eefc`）、左下柱状面板 300×140（`#e9f8ee`）、右下象限面板 300×284（`#fff6df`）；均 `rx=16`、`shadow="2,3,6,0.14"`。
3. 主锚点：radial 面板 64%W×62.5%H（内含 6 个分类节点 + 14 个叶子）；右上大脑插图 116px（11.6%W×18.1%H）作为主插图锚点。
4. 次锚点：象限面板 30%W×44.4%H、柱状面板 30%W×21.9%H、右上焦点面板 30%W×40%H。
5. 中心徽章：`circle r=56`（直径 112px，11.2%W×17.5%H）+ 52px 大脑插图 + 「Multimodal LLM」两行文字。
6. 外环 6 个分类节点：128×52 圆角卡片，36px `style=filled` 图标（eye / brain / image / search / checklist / shield）+ 13px 粗体标签；位置按 6 等分径向排布。
7. 叶子：14 个白色圆角 chip（104×32 或 112×32），左侧 4px 分类色条 + 11px 标签；Perception 3、Reasoning 2、Generation 2、Retrieval 3、Planning 2、Safety 2。
8. 连线：中心 → 分类节点用 6 条径向箭头线（分类色，sw=2.4）；分类节点 → 叶子用 14 条二次贝塞尔曲线/直线（分类色，sw=2.0，`arrow=end`）。
9. 右上焦点面板：116px 大脑插图 + 4 行摘要（6 families / 14 sub-areas / 4-level stack / perception → safety）+ 3D `box3d`「LLM core」+ 2 个统计 chip（138 papers / 4 levels）。
10. 左下柱状面板：`bars dir=h` 6 条分类色横条（32/28/24/21/18/15，合计 138），标题「Papers per family」+「n = 138」。
11. 右下象限面板：2×2 粉彩象限（`#e0f2fe` / `#fdeef2` / `#f1f5f9` / `#e9f8ee`），虚线十字分隔，6 个分类圆点（r=7）按数据规模 × 推理深度定位，点旁 11px 标签。
12. 字号 4 级：20（图标题）/ 16（面板标题）/ 13（节点与正文）/ 11（叶子与注释）；配色 4 色系（蓝 / 绿 / 红 / 黄）+ 高饱和焦点色（`#1d4ed8` / `#b45309` / `#be123c` / `#0f766e` / `#0369a1` / `#9f1239`）。

## 3. 自检表（对照 TOP_CONFERENCE_ANATOMY）

| 规则 | 要求 | 本图实测 | 判定 |
| --- | --- | --- | --- |
| 主视觉锚点 | ≥10%W 且 ≥18%H，每图 ≥1 个 | radial 面板 64%W×62.5%H；大脑插图 11.6%W×18.1%H | 通过 |
| 次锚点 | ≥6%W，每图 ≥2 个 | 象限 30%W、柱状 30%W、焦点面板 30%W | 通过 |
| 主插图 | ≥9%W（900px ≥80px） | 大脑插图 116px（11.6%W）；中心大脑 52px | 通过 |
| 功能图标 | ≥3.5%W（900px ≥32px，1160px ≥40px） | 9 个图标全部 36px（3.6%W） | 通过 |
| 图标风格 | 统一，不混用 | 分类节点统一 `filled`；标题条统一 `line` 白色 | 通过 |
| 粉彩面板 | 2–5 个，粉彩底、rx 14–18、软阴影 | 4 个面板，rx=16，`shadow="2,3,6,0.14"` | 通过 |
| 面板标题条 | 同色系深一档，白字或深字 | 4 个面板均有深色标题条 + 白色图标/文字 + 渐变细条 | 通过 |
| 粉彩面积 | ≥0.25 | 面板面积 0.719；宽松粉彩像素 0.493 | 通过 |
| 非白密度 | ≥0.50（密集类 ≥0.60） | 0.704 | 通过 |
| 字号 4 级 | 20/16/13/11（900px 18–22 / 14–17 / 12–14 / 10.5–12） | 20 / 16 / 13 / 11（2.0 / 1.6 / 1.3 / 1.1%W） | 通过 |
| 标题/正文比 | ≥1.4 | 20/13 = 1.54 | 通过 |
| 相邻字号比 | ≥1.15 | 1.25 / 1.23 / 1.18 | 通过 |
| 中位字号 | ≥1.07%W（1000px 档） | 1.10%W | 通过 |
| 画布宽高比 | 1.3–1.8（taxonomy 1.0–1.6） | 1.562 | 通过 |
| 3D / 等距元素 | 每图 ≥1 处 | `box3d`「LLM core」120×32 depth=8 | 通过 |
| 渐变 | 2–4 处，同色系浅→深 | 3 条标题条渐变细条 + 中心径向渐变 + box3d 面 | 通过 |
| 阴影 | 面板/卡片/插图软阴影，光源左上 | 面板、节点、叶子、标题条、插图、box3d 均有阴影 | 通过 |
| 圆角 3 级 | 面板 14–18 / 卡片 10–12 / pill 6–8 | 16 / 12 / 8（另有 2px 色条） | 通过 |
| 描边 | 结构描边 `#1e293b` sw 1.5–2.0 | 面板/节点 sw=1.5，叶子/统计 chip sw=1.0，墨色占比 70% | 通过 |
| 色系 | ≤4 色系 + 1 警示色 | 4 色系（蓝 / 绿 / 红 / 黄），高饱和焦点 6 色同属 4 色系 | 通过 |
| 文字颜色 | ≤5 种 | 3 种（`#111827` / `#475569` / `#ffffff`） | 通过 |
| 线宽种类 | ≤6 | 4 种（1.0 / 1.5 / 2.0 / 2.4） | 通过 |
| 圆角种类 | ≤5 | 4 种（2 / 8 / 12 / 16） | 通过 |
| 近失对齐 | ≤12 | 0 | 通过 |
| 标签碰撞 | 0 | geometry overlap=0、labels=0/0 | 通过 |
| 对比度 | WCAG 达标 | min=5.02，violations=0 | 通过 |

## 4. 迭代记录（3 轮）

### Round 1 — 初稿
- 建立 4 面板布局：radial 640×400、焦点 300×256、柱状 300×140、象限 300×284。
- 中心徽章 r=48 + 40px 大脑；6 个分类节点 128×52（36px filled 图标）；14 个叶子 chip（104/112×32）；6 条中心径向箭头 + 14 条曲线/直线箭头。
- 右上 116px 大脑插图 + 3D `box3d` + 2 个统计 chip；左下 `bars dir=h` 6 条；右下 2×2 象限 + 6 个 r=6 圆点。
- 首轮 `verify --design --strict --geometry` 即 PASS，`style-audit` 0 告警；目检发现：
  - 中心徽章偏小（r=48、大脑 40px），与巨大 radial 面板比例不够；
  - 左右分类节点与中心徽章间距仅 5px，视觉偏挤；
  - 右上统计 chip「6 families / 14 areas」与上方文字重复；
  - 柱状面板标题图标 `icon kind=chart` 实际渲染成 CPU/齿轮（引擎回退），不是图表图标；
  - 象限圆点 r=6 略小。

### Round 2 — 放大中心与重排左右翼
- 中心徽章 r=48 → r=56，大脑插图 40 → 52px，文字下移到 y=288/304。
- 左右分类节点外移：左 x=160 → 148，右 x=392 → 404；中心徽章与节点间距 5px → 8px。
- 左右叶子外移：左 x=44 → 32，右 x=536；左右叶子与节点间距 4px，面板左右留白 12px。
- 同步重算 6 条中心箭头端点与 14 条曲线/直线端点，保持箭头落在节点/叶子边缘。
- 右上统计 chip 改为「138 papers」「4 levels」，消除与上方摘要的重复。
- 柱状面板标题图标 `icon kind=chart` → `icon kind=scale`（平衡秤，语义为对比），避免未知图标静默回退到 `cpu`。
- 柱状图高度 72 → 76，条更饱满；象限圆点 r=6 → r=7。
- 复跑 verify PASS、style-audit 0 告警；目检确认中心更突出、左右翼不再拥挤。

### Round 3 — 标题去重与收尾
- 右上焦点面板标题「Multimodal LLM」→「Survey at a glance」，避免与图标题、中心徽章三处重复「Multimodal LLM」。
- 复跑 verify PASS、style-audit 0 告警；编译最终 `radial_taxonomy.svg` 并目检 PNG。
- 最终图：中心徽章、6 分类节点、14 叶子、2×2 象限、柱状对比、大插图、3D 块、渐变/阴影全部到位，无标签碰撞。

## 5. 审计拦截项与处理

- **无阻塞拦截**：`verify --design --strict --geometry` 最终 PASS；`style-audit` 0 告警。
- **geometry advisory（不阻塞）**：
  - `palette`：chromatic=15 > 8。6 个语义分类色 + 4 个粉彩面板 + 3D/渐变面天然超过 8；作为 advisory 保留，未为过审计而合并语义色。
  - `colorblind`：protanopia=11、deuteranopia=8。分类色中蓝/绿/红/琥珀在色盲模拟下有接近对；已用图标形状、文字标签、象限位置三重编码，不单靠颜色区分。未改阈值。
- **style-audit 预防性调整**：
  - 初稿计划用 `#334155` 作次要文字，但 `grayText` 只豁免 `#475569`，会把灰字占比推高；统一改为 `#475569`，最终 grayText=8%。
  - 白色文字若放在渐变标题条上，geometry 对渐变 fill 解析为 null，会按面板底色算对比度而误判；因此标题条用同色系深色**实色**（`#1d4ed8` / `#6d28d9` / `#0f766e` / `#b45309`），渐变放在无文字的 4px 细条上。
  - 所有坐标/尺寸/文字锚点对齐 4px 网格，`nearAlign=0`。

## 6. 审美自评

- **优点**：radial 主面板占比大（64%W×62.5%H），中心徽章 + 6 分类 + 14 叶子层级清晰；36px 实心图标与 116px 大脑插图形成强视觉锚点；4 个粉彩面板 + 深色标题条 + 渐变细条 + 软阴影，质感接近顶会综述图；左下柱状与右下象限作为两个信息密度高的次锚点，版面平衡；所有文字对比度 ≥5.02，无碰撞。
- **不足**：
  - 平均饱和度 0.139 略低于 0.15 目标，整体偏清淡；若需要更强 teaser 冲击力，可把分类节点底色再加深一档或增加高饱和数据条。
  - radial 面板四角仍有粉彩留白（非白色），但属于径向版式的自然留白。
  - 叶子标签 11px（1.1%W）在 1000px 画布上可读，但缩到单栏印刷尺寸时偏小；受 4 级字号与相邻比 ≥1.15 约束，未再放大。
  - 象限圆点位置为示意性定位（数据规模/推理深度为定性坐标），非实测统计值。

## 7. 引擎与流程 gap 清单

| # | 类型 | 现象 | 影响 | 建议 |
| --- | --- | --- | --- | --- |
| 1 | 引擎 | `icon kind=chart` 不在 `ICONS` 映射中，静默回退到 `ICONS.cpu`（渲染成 CPU/齿轮） | 作者以为用了图表图标，实际是 CPU；无任何告警 | 在 `ICONS` 补 `chart`（柱状/折线图标），或对未知 `kind` 输出 lint 告警 |
| 2 | 引擎/审计 | `panel` 不支持渐变标题条；渐变 `rect` 的 fill 在 geometry 中解析为 null，白字会被按面板底色算对比度而误判 | 白字渐变标题条无法通过 contrast 硬门禁，只能拆成「实色标题条 + 无字渐变细条」 | geometry 解析渐变首/末色或按最深色算对比度；`panel` 增加 `title_fill=c0->c1` / `title_icon=` |
| 3 | 引擎 | `bars` 不支持 `value_labels=1`（`grouped_bars` 支持） | 各分类论文数只能靠条长比较，无法直接标数值 | 给 `bars` 增加 `value_labels=1` / `value_size=` / `value_color=` |
| 4 | 审计 | `style-audit` 的 `grayText` 只豁免 `#475569`，`#334155` 被计为灰字 | 次要文字被迫统一到 `#475569`，层级表达受限 | 豁免 `#334155`（STYLE_GUIDE 次文字 token）或按对比度而非色度判定 |
| 5 | 审计 | `geometry` 的 `palette`（≤8 chromatic）与 `colorblind` 对 6 分类语义色 + 粉彩面板天然超标 | 6 类 taxonomy 图必然触发 advisory，只能人工解释 | 允许按语义类别数放宽（如 6 类 + 粉彩），或把粉彩/渐变面排除出 chromatic 统计 |
| 6 | 审计 | `style-audit` 未检查图标尺寸、锚点面积、粉彩占比；`verify --design` 也不自动跑 PIL 量化 | 图标 ≥3.5%W、锚点 ≥10%W×18%H、粉彩 ≥0.25 只能人工量 | 增加 `icon-size` / `anchor-area` / `pastel-ratio` 审计项（TOP_CONFERENCE §6 P0 已列） |
| 7 | 引擎 | `illustration` 面积 >2% 画布时被 geometry 视为 node；若大插图跨面板边缘会误报 overlap | 本图大脑插图在面板内（containment）未触发，但跨面板大插图有风险 | 将 `illustration` 标记为装饰/图片层，不参与 node overlap，或按 `obstacle=0` 语义处理 |
| 8 | 流程 | 无参考图时 `verify --design` 的 review 跳过，缺少与顶会原图的并排量化 | 只能靠人工目检 + 临时 PIL 统计 | 把 PIL 量化（nonwhite/pastel/anchor/icon/aspect）纳入 `verify --design` 报告 |

## 8. 结论

- 门禁：`verify --design --strict --geometry` PASS；`style-audit` 0 告警；`detail-audit` 17 微图 / 5 类型 / ratio 1.00；geometry 硬检查全过（overlap=0、labels=0/0、contrast min=5.02）；complexity 214 图元 / 46 KB。
- 自检：主锚点 64%W×62.5%H + 116px 插图；9 个 36px 图标；4 个粉彩面板（面积 71.9%）；4 级字号 20/16/13/11；宽高比 1.562；阴影/渐变/3D 齐全。
- 未改动 `src/`、`bin/`、`skills/`、`scripts/`、`tests/` 或其它 `docs/` 文件；仅新增 `docs/validation/generation/radial_taxonomy.sema`、`radial_taxonomy.svg`、`radial_taxonomy_report.md`。
