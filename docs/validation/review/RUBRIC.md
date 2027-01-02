# 四维盲评标准（Round PR 评审，Round 36 修订版）

每轮 PR 必须附上 **动态挑战集**（每轮新抽 3 篇顶会论文）的盲评：评审者只看图，不知道哪张是生成图、哪张是论文原图（随机盲序 A/B），对照论文原图（Track A）或论文 Abstract+Method（Track B）按 **10 分制**打分，满分 **40**。

| 维度 | 1–3 分 | 4–6 分 | 7–8 分 | 9–10 分 |
| --- | --- | --- | --- | --- |
| **Faithfulness（忠实度）** | 核心机制/关键模块缺失或画错，数据流与因果颠倒 | 主要模块齐全但关键连接/因果有偏差，或把次要内容画成主体 | 核心机制、关键模块、数据流与因果正确，次要细节有合理省略 | 核心机制与因果完全准确，符号/模块/数据流与原论文一致，省略的次要内容不影响理解 |
| **Visual Storytelling & Topology（视觉叙事与拓扑）** | 套用通用模板（如万能三栏），看不出论文的机制结构 | 有基本流程但拓扑平庸，缺少定制化的叙事主线 | 拓扑贴合论文机制（分支汇聚 / 闭环 / 运行示例 / 双线 / 放大），有具体运行示例或视觉隐喻 | 拓扑本身就是论文机制的视觉化，读者不看正文也能顺着图讲出方法，示例/隐喻贯穿全图 |
| **Conciseness & Signal（克制与信号）** | 堆砌装饰（多余 status_badge、通用点阵、无关 3D 块、底部公式小抄），噪声盖过信号 | 有冗余装饰或把正文当公式小抄，焦点不够清晰 | 克制，焦点清晰，次要信息让位于主流程 | 每个元素都承载论文信息，零装饰噪声，信息做减法且不丢关键机制 |
| **Readability & Aesthetics（可读性与审美）** | 溢出/压盖/字号过小/对齐混乱/高饱和撞色 | 少量贴边或拥挤，配色或图标风格不统一 | 字号层级清晰、对齐整齐、配色学术、图标与位图风格统一 | 出版级质感：留白、对齐、图例一致性、描边与配色都达到顶会 camera-ready 水准 |

## 评分规则（Critic 必读）

1. **Faithfulness 只考核核心机制/关键模块/数据流与因果是否正确**，不惩罚合理省略次要损失、超参或衍生公式；但把次要公式与主流程断开、平铺在底部当「方法小抄」的，在 **Conciseness & Signal** 与 **Visual Storytelling & Topology** 扣分。
2. **忽略矢量/栅格清晰度差异**：原图可能是 300 DPI 位图、生成图是矢量，清晰度差异不计入分数；只评结构、信息与设计。
3. **Critic 必须明确指出两张图（生成图与原图）各自最致命的 2 处视觉/结构缺陷**（具体到元素/位置/原因），不能只写「整体不错」。
4. **避免机械打平**：同一维度两张图分数相同必须给出理由；禁止所有维度都给 8.50 这类偷懒打分；分数用 0.25 步长。
5. **反模板**：若生成图命中「1/2/3 顶栏三栏 + 水平虚线分割 + 底部杂项堆砌」模板，或出现装饰性 1..n 点阵、通用黄色 3D stack、`✓ single GPU` / `💡 trainable` / `✓ 15 tasks` 这类宣传胶囊、底部孤立公式小抄，**Visual Storytelling & Topology 与 Conciseness & Signal 均不得高于 6.0**。
6. 盲评输出必须包含：每张图的四维分数、总分（满分 40）、每张图 2 处最致命缺陷、「生成图相对原图的净胜/净负维度」一句话总结，以及逐对的 `contentDiff`（生成图 vs 原图的内容差异清单，Round 36 起必填）。
7. **证据忠实度（Round 31）**：图里的数值、示例与模块必须来自论文正文（或显式声明为示意）。自造无来源数值、用示意矩阵替代论文的关键机制（如用 Elo 矩阵替代 pairwise rankings）、漏画论文 Method 的核心模块/具体示例，按缺失程度在 **Faithfulness** 扣分；同一面板堆 ≥4 个未解释的全大写缩写，在 **Conciseness & Signal** 与 **Readability & Aesthetics** 扣分。
8. **模板化布局（Round 32）**：即使没有命中「3 同排面板 + 全宽水平虚线 + 底部 ≥3 类杂项」的精确模板，以下两种结构同样按反模板封顶（**Visual Storytelling & Topology 与 Conciseness & Signal 均不得高于 6.0**）：① **顶栏 1..n 编号卡片 + 无连线结果/数据集面板**（`figure=method` 里的 `bars`/`grouped_bars`/`table`/`heatmap`/`curve` 面板与主流程没有任何连线/箭头相连，如 pass@1 结果柱状图、X2I 数据集柱状图）；② **断连行**（图被分成 ≥2 行互不相连的面板，行与行之间没有任何连线/箭头，如「4 张编号顶栏卡片 + 3 张底栏卡片」）。迭代/闭环方法（MCTS*、RL 自训练、agent 遍历）被画成 1→2→3→4 单向线性流程且与训练面板断开，同样在 V 维重扣。示意数值若图内无克制标注（如 `e.g.`）且非论文真实数值，按规则 7 在 Faithfulness 扣分；图内标注了 `e.g.` 或来自论文正文的不扣。
9. **公式过载（Round 33）**：方法图应靠**模块组合、连接（残差/跳连/回边/门控路径）与层级嵌套（外层块包含内层块、zoom_callout 展开）**表达机制，公式只保留 1–2 条核心公式并挂在对应模块内（标杆：Gated DeltaNet Figure 1 原图 0 公式，全是嵌套模块 + 残差连接 + zoom callout）。同一列竖排 ≥4 条公式（公式墙），或公式数 > 连线数（line/path/zoom_callout），则 **Conciseness & Signal 不得高于 6.0**，Visual Storytelling & Topology 扣分（把正文当公式小抄）；反之，用嵌套模块 + 连接把机制讲清楚的图在 V 维加分。
10. **分型风格（Round 34）**：模块组合 + 嵌套 + 连接是 **architecture / pipeline** 类主图的风格，不是万能模板——不同图类型按顶会惯例分别处理（用户 2026-12-29 反馈：「也不是一股脑全改成这种风格，该用这种风格采用，不同类型对应的不同，以顶会不同类型为准」）。评审时先判图类型（`# figure-type:`）：`architecture` 看嵌套模块 + 残差/跳连/回边 + zoom 是否讲清层级；`pipeline` 看阶段划分与阶段间数据流；`data` 看对齐子图网格 + 真实数值；`comparison` 看同行/同列对齐的比较容器与同一坐标尺度；`running-example` 看同一示例是否贯穿多阶段；`concept` 看视觉隐喻是否承载机制。**把 architecture 风格硬套到 data/comparison/concept 图（嵌套模块 + zoom_callout 堆在数据图/对比图上）按类型错配在 V 维扣分**；反之，data/comparison/concept 图没有嵌套模块/公式墙不扣分（规则 9 的公式过载只对 architecture/pipeline 生效）。
11. **模型模块内部架构 + 面板级连通（Round 35）**：神经网络模型块（Transformer / Encoder / Decoder / Latent Transformer / LLM / Actor / Critic / Planner / Memory / Retriever 等）必须画出内部子模块架构（self-attention / cross-attention / MLP / 位置编码 / 残差 / 卷积 stem 等嵌套子块或结构图元），**只画成一个文字标签框（空心模型块）在 Faithfulness 与 Visual Storytelling 扣分**（用户 2026-12-29 反馈：「把生成图中神经网络模型的内部模块架构图画出来而不是单纯一个文本块」）。**悬浮/断连面板**（顶层面板与主流程没有任何连线/箭头）与**底栏复述顶栏**（底栏面板基本是顶栏卡片的重复清单）在 Conciseness & Signal 与 Visual Storytelling 扣分；**无标签矩阵**（3×3/4×4 矩阵插图没有行/列标签）按装饰噪声在 Conciseness 扣分。

12. **参考图遵循（Round 36）**：生成新图必须走「给定内容 → 自动检索同类型顶会参考图 → 按参考图骨架生成」的链路（用户 2026-12-29 08:48 UTC 反馈：「复刻原图然后学习原图的风格、排版、样式、组件、组合等等，当前直接生成的还是太丑了，而且要有参考能力比如给定要生成的内容，自动检索相似类型顶会参考图，然后严格按照参考图生成」）。评审时看头部 `# reference: <atlas id> — <理由>` 与 `referenceFit`：声明的参考图必须真的被照做（栏数、面板几何、宽高比、色系、字号），**声明了参考图却仍按自己的模板排版的（referenceFit=0），在 Visual Storytelling & Topology 与 Readability & Aesthetics 扣分**；没有声明参考图（且不是 `legacy` 历史图）的生成图按流程缺失处理。参考图只学版式/配色/字号/组件组合，不复制其文字、图标与数据；把参考图的版式直接套到机制不匹配的图上（例如把 2 栏架构骨架套到数据图）按类型错配在 V 维扣分。
13. **内容差异（`contentDiff`，Round 36 起每轮必填）**：Critic 必须逐对写出「生成图 vs 原图」的内容差异（哪些模块/标签/数值/示例/连线只出现在一边，或表述不同），只看内容不看风格；只出现在原图且属于 Method 核心机制的内容，按缺失程度在 Faithfulness 扣分。

14. **逐项缺陷清单（Round 42 起每对必答，写在 contentDiff 之后）**：Critic 必须对**生成图**逐条回答下面 5 个二选一问题（是/否 + 具体元素与位置），任一为「是」即在对应维度扣分并写进最致命缺陷：
   - **重复绘制**：同一模块/阶段是否被画了两遍（例如控制器拆成两块、风险门/校验器在上下两个面板重复出现）？→ Faithfulness 与 Conciseness 扣分。
   - **状态/变量悬空**：方法里的关键状态、隐变量、记忆/历史缓冲（如 `D_t`、`R_t`、`H_k`、belief `b_t`）是否只出现在文字标签里而没有显式连线把它接进数据流？→ Faithfulness 与 Visual Storytelling 扣分。
   - **图例与图元不一致**：图例/色块/图标说明的颜色、形状、箭头方向是否与图里实际使用的图元一致（例如图例说 Working memory 是绿色，图里却是灰色；图例箭头是虚线，图里是实线）？→ Readability & Aesthetics 与 Conciseness 扣分。
   - **边框/圆角压字**：文字是否压在面板圆角、虚线边框或连线上（哪怕只压 1–3px，在印刷尺寸下就是脏边）？→ Readability & Aesthetics 扣分。
   - **闭环/反馈是否闭合**：论文的反馈、迭代、跨块传递（chunk hand-off、回边、自训练回路）是否真的画成闭合回路，而不是只写一句「feedback」？→ Visual Storytelling & Topology 扣分。

15. **媒体图元选型与比例（Round 43 起每对必答，写在逐项缺陷清单之后；Round 44 加第 ④ 问）**：Critic 必须对**生成图**逐条回答：① 原图里的文档 / 对话 / 烧瓶 / 齿轮 / 时钟 / 机器人 / 停止标志等具体对象，生成图是画出来了还是缺？缺的逐一点名（引擎没有的字形要报「资源库缺口」，不要只说「不够丰富」）；② 独立媒体图元的比例对不对——原图约 1.8–2.3× 相邻标签字号（引擎门禁 `mediaScale ≥1.6`、`mediaGlyphs ≥4`），生成图如果把它们画成 1.0× 行内小图标（或反过来把行内小图标放大成 1.8×）要扣分并写出实测比值；③ 有没有为凑媒体图元数量而塞无出处的装饰图标 / 位图（有则重扣）；④ 生成图里有没有媒体图元被后绘的不透明卡片整块盖住（最终渲染里根本看不见，对应 `occludedMedia`）？有则按缺失处理，在 Faithfulness 扣分并计入最致命缺陷。
16. **模块间连线的质感与连接（Round 45 起每对必答）**：Critic 必须对**生成图**逐条回答：① 模块间箭头的线宽与箭头头部够不够——顶会原图在 1240 宽画布上约 2–3px 粗、头部 12–15px 长（≈5× 线宽），生成图若是 1.2px 细线 + 5–6px 针状小箭头要扣分（Readability & Aesthetics）；② 直角拐弯有没有圆角/是否 miter 尖角、虚线回边与实线是否区分清楚；③ 连线颜色是否有语义（按源模块上色，或至少主链/回边/数据流三色可辨），全图单一灰线要扣分；④ 每条箭头是否落在目标模块的边框上（±6px）或接在另一条连线上，有没有悬空、指错模块、或穿过卡片/文字。任一为「是」的问题写进最致命缺陷。
17. **图标/插图压字（Round 45 起每对必答）**：生成图里有没有 `icon` / `illustration` 的包围盒与文字重叠（描边字形压在正文首字、公式下标穿出盒底、图标骑在卡片边框上）？有则写出位置与实测重叠像素数（对应 `iconTextOverlap`），计入 Readability & Aesthetics 并写进最致命缺陷；原图没有同类压字时不要机械打平。
18. **叙事骨架（Round 46 起每对必答）**：Critic 必须对**生成图**逐条回答：① 方法的机制是「时间上的并发/等待/提前执行」时，生成图有没有用泳道时间轴（两条以上并行轨道 + 时间相位）把「谁和谁重叠、省了多少时间」画出来？只画成卡片堆叠要扣分（Visual Storytelling & Topology）；② 生成图声明/暗示了闭环或迭代（loop、for t=1..T、反馈、回写）时，有没有一条从后段回到上游模块的长程回边真正闭合它？只在两个相邻模块之间画小回箭头不算闭环；③ 方法主图里有没有一排 ≥3 个「大数字 + 小说明」的 KPI 芯片或结果看板（对应 `kpiChips`）？有则按「宣传胶囊/重复表达」扣 Conciseness & Signal；④ 论文的关键结果证据（真实数值的散点图/配对箭头/带坐标轴的对比）在生成图里是保留了还是被压成了单个柱状图/几个数字？丢掉的逐一点名。
19. **场景示例位图（Round 47 起每对必答）**：Critic 必须对**生成图**逐条回答：① 论文方法里的具体场景样本（房间、街景、全景、机器人操作台、视频帧、输入照片）画出来了吗？是真实照片/位图，还是用 `render_grid`/色块矩阵/同一个占位图标反复充数？后者按「占位图重复」扣 Visual Storytelling 与 Readability；② 场景示例位图的大小够不够——原图的场景样本通常占画布 2–6%、单张 ≥160px 宽，生成图若把它们缩成 50px 小缩略图要扣分并写出实测尺寸；③ 场景位图有没有署名（CC BY / CC BY-SA 需写作者或 license）与描边框；④ 有没有为凑数塞与论文无关的装饰照片？有则重扣。
20. **图元与示例图的语义相关性（Round 48 起每对必答）**：Critic 必须对**生成图**逐个点名：① 每个 `icon` / `illustration` 和它旁边（或所在卡片）的文字是否说的是同一件事——`flask` 配 "Gaussian noise"、`flask` 配 "temporal prior"、`gear` 配一个具体网络模块、`molecule` 配 "KV cache" 这类「图形与标签错配」按装饰性图元扣 Visual Storytelling 与 Faithfulness，并写出该图元的 kind 与相邻标签原文；② 场景示例照片（kitchen / living room / office / street / park / panorama…）旁边的文字有没有说出场景，或者图内有没有一行场景说明（caption / `Scenes:` 行）——照片与文字对不上（例如厨房照片旁边只写 "masked color"、街景照片只写 "Agent A"）要扣分并写出照片内容与旁边文字；③ 角色徽章（snowflake 冻结 / flame 可训练 / lightning 少步 / hourglass 时延 / warn 告警 / merge 合并 / refresh 迭代）有没有在图例或标签里出现对应的词，整张图都没有「冻结/可训练/少步」之类说明却挂了一排徽章要扣 Conciseness & Signal；④ 原图这里是化学烧瓶 / 数据库 / 机器人 / 相机吗？生成图如果换成了不相干的图形，按「图元选错」计入最致命缺陷。对应门禁指标 `iconSemantic` / `sceneSemantic`（都必须为 0）。
21. **场景素材取材与语义贴合（Round 49 起每对必答）**：Critic 必须对**生成图**逐条回答：① 图里每张场景照片是不是论文真正要举的例子（厨房 / 病房 / 仓库 / 公路 / 温室 / 机器人操作台 / 全景客厅…）？拿一张「差不多」的近邻照片顶替（例如论文是雨天街景却放了室内照片、论文是仓库机器人却放了办公桌）要扣 Visual Storytelling 与 Faithfulness，并写出照片内容与论文场景的差别；② 照片旁的场景名 / 场景行与照片内容是否一致（`sceneSemantic` 应为 0，Round 48 规则 20）；③ 论文场景在素材库里没有对应条目时，生成流程是否走了在线检索 + 沉淀（`scenepick ensure` / `grow`，条目带 `acquired_by/acquired_for`），而不是硬凑；④ 照片的出处（Wikimedia Commons 作者 / license / 描边框）是否齐全。任一为「否」写进逐项缺陷清单。
22. **图元是否真的贴在它标注的标签旁（Round 50 起每对必答）**：对**生成图**逐条回答：① 每个 `icon` 与它**紧挨着**（同一行 / 同一卡片标题旁 56px 内）的文字说的是不是同一件事——把图标挂在卡片角落、靠 200px 外另一条文字里的词「借语义」的，按装饰图元扣 Conciseness 与 Visual Storytelling，并写出图元 kind、图元坐标与它最近的标签原文；② 有没有 `ref=` 到很远的标签（几百 px）来借词表的图标？有则点名；③ 场景照片若是标本 / 病理切片 / 显微图这类「标题命中查询词但不是场景」的素材，按取材错位扣 Visual Storytelling 与 Faithfulness（规则 21 的第 ③ 问同时适用）。
23. **图标字形可读性与隐喻词命中（Round 51 起每对必答）**：对**生成图**逐条回答：① 逐个 `icon` 写出「第一眼把它读成了什么图形」——把 `merge`（合流）读成 DNA 双螺旋 / 嫩芽 / X-Y 字形、把 `sliders` 读成通用设置图标、把 `lightning` 读成模型/草稿器的，按「字形歧义 / 装饰图元」扣 Conciseness 与 Readability 并写出图元 kind 与相邻标签原文；② 图标的语义是不是只靠一个近义/同域隐喻词对上标签（`fused`→merge、`schedule`→sliders、`drafter`→lightning、`stale`/`frame`→hourglass、`cache`→copy）——写出该 kind 与它借到的那个词；③ 带 `ref=` 的图标有没有靠图例或 `# evidence` 头部里的词（而不是紧邻标签本身）来「证明」语义匹配；④ 图标字形尺寸是否可辨（≥24px 时轮廓清楚、不与其他图元混淆）。对应门禁指标 `iconSemantic` / `iconAnchorGap`（都必须为 0）。
24. **该配插图的地方是否配了插图（Round 52 起每对必答）**：对**生成图**逐条回答：① 论文里有具体对象（缓存 / 记忆库 / 文档堆 / 音频 / 矩阵 / 图与树 / 机器人 / 渲染帧 / 点云 / 结果柱）的地方，生成图画的是论文定制插图（`illustration` / `asset` / `logo`）还是只有通用图标或纯色块？该配插图却只有通用图标的地方逐一点名；② 插图是否贴着它所标注的标签（≤56px、1.8–2.3× 标签字号），有没有为了过语义门禁把插图删掉、或把插图塞在卡片角落当装饰；③ 插图的语义与它所标注的标签是否一致（`stack_cards` 配 KV cache / memory bank、`waveform` 配 audio、`matrix` 配 attention grid…）。对应门禁指标 `paperGlyphs`（非 legacy 方法图 ≥1）与 `iconSemantic`。
25. **图元语义是否靠借词对上标签（Round 53 起每对必答）**：对**生成图**逐条回答：① 逐个 `icon` / `illustration` 写出它紧邻标签的原文，并判断两者是不是「字面同一件事」——有没有靠同域 / 上位 / 近义词对上（`flask`↔"Physics Simulator"、`gear`↔"Shared Flow"、`database`↔"Guided Retrieval"、`magnifier`↔"Query anchors"、`waveform`↔"Frozen expert"、`matrix`↔"Gated delta rule"）？写出图元 kind、相邻标签原文与它借到的那个词；② 有没有把一个通用隐喻图形当整块机制画面的占位（例如用风景 `render_grid` 色块顶替真实渲染帧 / 掩码 / 噪声 / 曲线）？有则点名位置并说明它顶替了什么；③ 每个 `icon` / `illustration` 的尺寸与风格是否与图内其它图元同一族（emoji 风 `robot` / `gear` 与线描图标混用要扣 Readability）；④ 论文里有具体对象（场景照片、点云、缓存、文档堆）的地方是否配了真实位图 / 论文定制插图，而不是占位色块。对应门禁指标 `iconSemantic` / `iconAnchorGap` / `paperGlyphs`（词表已删借词，同域近义词不再命中）。
26. **连线端点是否落框（Round 54 起每对必答）**：对**生成图**逐条回答：① 每条带箭头头部的连线，两端各落在什么上——模块边框、标签、还是另一条连线？把停在空白、停在面板边框外、停在离目标模块 8–48px 处的箭头逐一点名，写出实测像素与它指向的模块；② 有没有「无连线悬空卡」（卡里写着机制，但既无入边也无出边）、有没有「分支后没有汇合节点」（Write back / Keep original 这类分支没有汇到同一个输出框）；③ 门禁 `qa_gate` 的 `arrowGap` 是否为 0（只查带箭头的线；总线 / 汇流线要自己按同一口径核对）。对应门禁指标 `arrowGap`。
27. **面板外框是否被当成落点（Round 55 起每对必答）**：对**生成图**逐条回答：① 每条箭头的两端各落在什么上——模块级实体（卡片 / 图元 / 位图 / 标签 / 另一条连线），还是面板 / zone 的外框？把只落在面板边框上的「面板↔面板短桩」逐一点名，写出实测像素与它距最近模块的距离；② 面板内每个声明模块是否有入边或出边（列出零入边零出边的模块）；③ 有没有从空白出发、或终点悬空的箭头；④ 门禁 `qa_gate` 的 `arrowGap` 是否为 0（`details.arrowGap[].via` 为 `frame` 表示端点只落在容器外框上）。对应门禁指标 `arrowGap`。
28. **有没有装饰 / 占位图元（Round 56 起每对必答）**：对**生成图**逐条回答：① 每个 `icon` / `illustration` 画的是哪个具体对象、它贴着哪条标签？把挂在面板标题旁的图标（含借标题词表的 `ref=<标题 id>`）逐一点名；② 有没有用一维纯色 `vec` 色条 / 纯色块顶替 color / depth / mask / render / frame / image 这类渲染画面（写出条数与位置，渲染图要用 asset 场景位图、heatmap 或带数据的图元）；③ 有没有无标签的装饰性像素格、emoji 图标、角落角标；④ 门禁 `style-audit` 的 `placeholderGlyphs`（`titleIcons` + `placeholderStrips`）是否为 0。对应门禁指标 `placeholderGlyphs`。
29. **声明的数据流是否真的画出来（Round 57 起每对必答）**：对**生成图**逐条回答：① 图头部有没有 `# flow:` 声明？没有声明时，直接按论文 Method 列出「必须存在的模块间边」（每条写成 `A -> B`）并逐条核对图上是否由带箭头的连线承载；② 每条声明边 / 必需边的尾端落在哪个元素、头端落在哪个元素（卡片 / 图元 / 标签 / 容器外框），把「模块画了但没有入边或出边」的零边模块、以及「头尾落在分支容器底边而不是目标模块」的接线逐一点名；③ 有没有把基线 / 动机 / 结果面板接进方法模块的错误跨栏箭头，有没有缺失的状态更新回边（如 Commit → PSM）；④ 门禁 `qa_gate` 的 `flowMissing` 是否为 0（`details.flowMissing[].why` 为 `no wire runs from A to B` 或 `no label for "…"`）。对应门禁指标 `flowMissing`。
30. **声明模块是否进入数据流、模块卡是否接线、结果看板有没有接成方法下游（Round 58 起每对必答）**：对**生成图**逐条回答：① `# evidence: modules=` 里每个模块是否都出现在 `# flow:` 的任一端点，或它的标签 / 卡片 / 面板标题上有连线端点？把「声明了但没进流、也没接线」的模块逐一点名（`qa_gate` 的 `flowUncovered`）；② 有没有 ≥20px 标题的模块级卡片既没连线、标题也不在 `# flow:` 与 `# evidence: modules=` 里（`flowOrphan`）？③ 有没有箭头头部落在 `bars` / `heatmap` / `curve` 或承载它们的结果卡片上，且该图元上方 caption 或卡片标题读起来是结果 / 指标（`results?` / `benchmarks?` / `metrics?` / `evaluation` / `eval` / `accuracy` / `misuse` / `success rate` / `win rate` / `performance` / `findings?` / `leaderboard` / `%`）——即把结果看板接成方法下游的错边（`flowLeak`）？④ 门禁 `qa_gate` 的 `flowUncovered` / `flowOrphan` / `flowLeak` 是否全为 0（`details` 里分别给出 `{module, why}` / `{card, box}` / `{head, glyph, caption}`）。对应门禁指标 `flowUncovered` / `flowOrphan` / `flowLeak`。

## 自动化门禁（`scripts/qa_gate.mjs`）

| 检查 | 含义 | 门禁 |
| --- | --- | --- |
| `overflow` | 文字/公式冲出所在面板或画布 | 0（Dev 目标；Holdout 不退化） |
| `textOverlap` | 两个文字/公式框重叠 | 0（Dev 目标；Holdout 不退化） |
| `textLineCross` | 连线穿过文字框（有 halo/底色/芯片底的不算） | 0（Dev 目标；Holdout 不退化） |
| `arrowThroughNode` | 连线穿过非端点实心形状（沿边框走的线不算） | 0（Dev 目标；Holdout 不退化） |
| `codeResidue` | `[native code]`、`function(`、字面反斜杠、伪 LaTeX、免责批注 | 0 |
| `elementCount` | 可编辑矢量元素数 ≤1500、单一类型 ≤800、SVG ≤1.5MB | 通过 |

基线冻结在 `docs/validation/qa_gate/baseline.json`（`node scripts/qa_gate.mjs --set dev --freeze` / `--set holdout --freeze`）。每轮 PR 必须对比基线：Dev 改善、Holdout 不退化。

## 风格与反模板门禁（`skills/semagram-figure/scripts/style-audit.mjs`，Round 30）

| 检查 | 含义 | 门禁 |
| --- | --- | --- |
| `topologyPlan` | 生成图头部必须有 `# topology: <原型> — <理由 ≥12 字>`（原型：`dual-line-dataflow` / `branch-converge` / `running-example` / `closed-loop` / `zoom-multiscale`；数据图 `subplot-grid`） | 0 |
| `topologyFit` | 声明的拓扑原型必须在布局里可见（双线轨道 / 分支汇聚 / 贯穿示例 / 回边 / zoom_callout / 数据子图网格） | 0 |
| `templateThreeCol` | 「万能三栏」模板：3 个同排面板 + 顶栏 1/2/3 徽章 + 面板下方全宽水平虚线 + 底部 ≥3 类无连线杂项 | 0 |
| `decorativeDotRow` | 装饰性点阵：`labels=1..n` 编号点阵，或无标签且悬浮在面板外、无连线引用的 `dot_row` | 0 |
| `genericSlab` | 通用黄色 3D stack：默认琥珀色 `slab` 悬浮在面板外且无连线 | 0 |
| `genericBadge` | 宣传/资源胶囊：`single GPU`、`15 tasks`、`trainable`、`end-to-end`、`zero-shot`、`extensible …`、`sandboxed …`、`hardware-aligned` 等 | 0 |
| `orphanFormula` | 底部平铺 ≥3 条孤立公式（面板下方、不在任何容器内、无连线/箭头关联） | 0 |
| `evidencePlan` | 生成图头部必须有 `# evidence: modules=a\|b\|c; examples=x\|y; numbers=…; illustrative=…; abbr=ABBR=全称`（≥3 个关键模块 + ≥1 项示例/数值；`~` 前缀表示有意省略） | 0 |
| `evidenceCoverage` | 声明的模块/示例/数值必须真的出现在图中（归一化子串匹配） | 0 |
| `numberProvenance` | 图中有数值数据图元（bars/grouped_bars/table/heatmap/curve）时必须声明 `numbers=`（论文数值）或 `illustrative=`（示意值） | 0 |
| `illustrativeUnlabeled` | 声明的示意内容必须点名并出现在图中（元数据层标注，图内不加免责文字） | 0 |
| `abbrUnexplained` | 同一容器（面板/放大目标）内 ≥4 个、或全图 ≥8 个未展开的全大写缩写（标准缩写表与 `abbr=` 声明+全称在图中除外） | 0 |
| `unwiredDataPanel` | `figure=method` 生成图：含数据图元（bars/grouped_bars/table/heatmap/curve）的面板/分区与主流程没有任何连线/箭头相连（悬浮结果看板） | 0 |
| `disconnectedRows` | `figure=method` 生成图：≥2 行面板（同 y ±8、等高 ±15%、每行 ≥2 个）之间没有任何连线/箭头（顶栏卡片 + 底栏卡片拼盘） | 0 |
| `formulaWall` | `figure=method` 生成图且图类型为 `architecture`/`pipeline`（或未声明类型）：同一列竖排 ≥4 条 `math`（同 x ±24px、相邻 y 间距 ≤44px）——公式墙 | 0 |
| `formulaOverload` | `figure=method` 生成图且图类型为 `architecture`/`pipeline`（或未声明类型）：`math` > 6 条且公式数 > 连线数（`line` + `path` + `zoom_callout`） | 0 |
| `figureTypePlan` | 生成图头部必须有 `# figure-type: <类型>`（`architecture` / `pipeline` / `data` / `comparison` / `running-example` / `concept`） | 0 |
| `figureTypeFit` | 声明的图类型必须在布局里可见：architecture ≥1 嵌套容器 + ≥2 连接；pipeline ≥3 容器 + ≥2 连接；data ≥2 数据图元或 ≥2 `(a) ` 子图标签；comparison ≥2 容器同行 y±8 或同列 x±8；running-example 同一示例值跨 ≥18%H；concept ≥1 视觉隐喻产物 + 文本 | 1 |
| `styleTypeMismatch` | `data`/`comparison`/`concept` 图被套上 ≥2 个嵌套容器 + `zoom_callout`（架构图风格硬套到非架构图） | 0 |
| `hollowModule` | 模型块容器（面积 ≥1.2% 画布，标题匹配 Transformer/Encoder/Decoder/Latent Transformer/LLM/Actor/Critic/Planner/Memory/Retriever 等）内部既无嵌套子模块容器（≥0.3% 画布）也无结构图元（illustration/box3d/slab/tokens/chip_row/matrix/heatmap/vec/graph/op/circle/dot_row/bars/curve/table/code/wave）——模型块只画成文字块 | 0 |
| `floatingPanel` | 顶层容器（≥2% 画布）没有任何 `line`/`path`/`zoom_callout` 连线触及——悬浮面板 | 0 |
| `unlabeledMatrix` | `illustration kind=matrix` 且 size ≥ 80，但左侧或下方 24px 内没有行/列标签文字 | 0 |
| `referencePlan` | 生成图头部必须有 `# reference: <atlas id> — <理由 ≥8 字>`（id 在 `venue-skeletons.json` 的 45 张顶会图骨架里）；早于 Round 36 的历史图用 `# reference: legacy — …` 显式退出 | 1（或 legacy） |
| `referenceFit` | 声明的参考图必须真的被照做：栏数 ±1、面板数 ±2、面板归一化几何 IoU ≥0.35、宽高比 ±0.4（或等于 clamp 到 [1.3,1.8] 的参考宽高比）、≥1 色系重合、中位字号 ±0.5%W | 1 |
| `mediaGlyphs` / `mediaScale` / `occludedMedia` | 媒体图元密度、比例与可见性（Round 43/44）：非 legacy 图 `mediaGlyphs ≥4`（全部 `icon` + 非 `step_badge` 插图 + `asset`/`logo`）、`mediaScale ≥1.6`（媒体尺寸中位数 / 标签字号中位数；原图实测 1.8–2.3×，全部 `ref=` 继承字号时 `mediaScale = 0` 也告警）、`occludedMedia` = 0（媒体图元不得被后绘的不透明卡片整块盖住） | 0 |
| `bitmapWhitelist` / `bitmapUnprovenanced` / `bitmapSemanticMismatch` / `bitmapSyntheticUnlabeled` | 位图白名单与溯源（Round 29） | 0 |

## 基准集划分（`docs/validation/benchmark_split.json`）

- **Dev set（复刻 11 张）**：C01、C02、A02、A03、F01、F02、P01、S01、S02、T01、T02 —— 用于诊断、迭代与修复。
- **Holdout set（复刻 8 张）**：A01、C03、HD01、F03、P03、P02、S03、T03 —— 严禁针对调优，只在每轮 PR 合并前回归验证。
- **生成 Dev（7 张）**：paper_diffupac、training_pipeline_3d、architecture_transformer、conceptual_compare、radial_taxonomy、taxonomy_tree、ablation_bars。
- **生成 Holdout（3 张）**：paper_wkm、agent_loop、pipeline_rag。

两组按图型分层（conceptual / architecture / framework / pipeline / teaser / taxonomy）。

## 动态挑战集（每轮新抽 3 篇）

- 领域轮换：NLP/LLM 核心机制、LLM 对齐与推理、扩散与生成、Agent 与工具/多智能体、CV/音频/具身、RL/系统/理论。
- 独立筛题角色 4 条硬门槛：≥200 DPI 清晰度、排版质量、≥2 阶段且含 ≥1 高阶元素、方法主图属性；原图封存，生成角色只看 Abstract+Method。
- 盲生成角色写 `.sema` 前必须用 `node bin/topology-plan.mjs list` 选定拓扑原型，并在头部写 `# topology: <原型> — <理由>`；`node bin/topology-plan.mjs check <file.sema>` 必须通过。
- 盲生成角色写 `.sema` 前必须先从 Abstract+Method 提取证据清单并在头部写 `# evidence: modules=…; examples=…; numbers=…; illustrative=…; abbr=…`；`node bin/topology-plan.mjs evidence <file.sema>` 必须通过。
- 布局连通性（Round 32）：`figure=method` 生成图不得出现无连线结果面板（`unwiredDataPanel`）与断连行（`disconnectedRows`）；结果/数据集面板必须用箭头接入主流程，或改用论文方法内的真实数据（如把结果数值挂到对应模块上）。
- 模块组合优先（Round 33）：`figure=method` 生成图不得出现公式墙（`formulaWall`）与公式过载（`formulaOverload`）；用嵌套模块（外层 block 包含内层子模块）+ 连接（残差/跳连/回边/门控路径）+ `zoom_callout` 展开表达机制，公式只保留 1–2 条核心公式并挂在对应模块内。
- 分型风格（Round 34）：盲生成角色写 `.sema` 前必须先判图类型并在头部写 `# figure-type: <类型>`（`architecture` / `pipeline` / `data` / `comparison` / `running-example` / `concept`），再按该类型的顶会惯例出图——`architecture`/`pipeline` 才用嵌套模块 + 残差/跳连/回边 + `zoom_callout`（公式 ≤2 条挂模块内）；`data` 用对齐子图网格 + 真实数值；`comparison` 用同行/同列对齐的比较容器；`running-example` 用同一示例贯穿多阶段；`concept` 用视觉隐喻 + 文本；不得把模块组合 + 嵌套当万能模板套到所有图类型。`style-audit`：`figureTypePlan` = 0、`figureTypeFit` = 1、`styleTypeMismatch` = 0。
- 参考图驱动（Round 36）：盲生成角色写 `.sema` 前必须先检索同类型顶会参考图并按其骨架起稿——`node bin/refpick.mjs --text "<Abstract+Method 摘要>" --pattern <pattern>` 找参考，再用 `node bin/refgen.mjs --content content.json --type <类型> --out fig.sema` 生成骨架，在头部保留 `# reference: <atlas id> — <为何该参考图贴合本内容>`；随后只填充/细化内容，不得改动面板矩形几何（`referenceFit` 的 IoU 依赖它）。`style-audit`：`referencePlan` = 1、`referenceFit` = 1。
- 模型模块内部架构（Round 35）：盲生成角色必须把神经网络模型块（Transformer / Encoder / Decoder / Latent Transformer / LLM / Actor / Critic 等）画出内部子模块架构（self-attention / cross-attention / MLP / 位置编码 / 残差 / 卷积 stem 等嵌套子块或结构图元），不得只画一个文字标签框；每个顶层面板（≥2% 画布）都要有连线/箭头接入数据流，底栏面板不得复述顶栏卡片内容；`illustration kind=matrix` 且 size ≥ 80 时必须给出行/列标签。`style-audit`：`hollowModule` = 0、`floatingPanel` = 0、`unlabeledMatrix` = 0。
