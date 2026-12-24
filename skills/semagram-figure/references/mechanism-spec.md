# 机制级配图 Spec（Mechanism Spec v1）

面向「PDF 论文 / idea → 为内容生成配图（非复刻）」的生成层：把**机制拆解**写成结构化 JSON，由 `bin/mechanism.mjs` 编译为可编辑 `.sema` DSL，再由引擎导出 SVG / PNG / 原生 PPTX / PDF。它解决的核心问题：非复刻生成容易退化为「文本框 + 箭头」；Spec 强制用**机制微图**（token 轨迹、张量、热图、概率条、曲线、状态图、操作链、融合门控、记忆库、向量、公式）表达原理，而不是用文字块描述原理。

## 1. 何时用

| 任务 | 路径 |
|---|---|
| 给定 PDF + 给定参考图 → 为 PDF 生成机制配图 | `paper_brief` → `ref_guide` → 写 **mechanism spec** → `mechanism.mjs` → `verify --design` |
| 给定 PDF / idea，无参考图 | `paper_brief` → `refpick` → 写 **mechanism spec** → `mechanism.mjs` → `verify --design` |
| 逐像素复刻参考图 | 不走本流程，见 `replication-workflow.md`（Scene JSON / 手写 DSL） |
| 只需一张简单流程/架构示意 | 可直接手写 `.sema`，但仍受 `--design` 细节审计约束 |

## 2. 流程（分支 A：PDF + 给定参考图）

```bash
S=.workbuddy/skills/semagram-figure/scripts
node $S/paper_brief.mjs --pdf paper.pdf --out out/brief.json      # 标题/摘要/方法节选/贡献/章节/公式/caption/results
node $S/ref_guide.mjs --ref ref.png --brief out/brief.json --out out/guide.json   # 版式骨架/面板数/色板/语义色/密度
# 写 out/figure.spec.json（内容来自 brief.mechanism，版式/配色参考 guide.specHints + guide.borrow）
node ../../bin/mechanism.mjs out/figure.spec.json -o examples/fig.sema
node $S/verify.mjs examples/fig.sema --ref ref.png --outdir out/check --fast --design --strict   # 迭代
node $S/verify.mjs examples/fig.sema --ref ref.png --outdir out/deliver --font arial --design --open --strict  # 交付
```

分支 B（无参考图）：`paper_brief` → `refpick --brief out/brief.json --k 3` 选同领域顶会参考 → 读其 `preview` 与 `designGuide` → 同样写 spec → `verify --design`（无 `--ref` 时跳过像素对照）。

## 3. Spec 顶层

```json
{
  "version": 1,
  "title": "World Knowledge Model — Mechanism Panorama",
  "subtitle": "一句话概括机制链",
  "canvas": { "width": 1280 },
  "panels": [ { "id": "synth", "badge": "①", "title": "...", "subtitle": "...", "tone": "blue", "flex": 1.12, "blocks": [ ... ] } ],
  "links": [ { "from": "synth", "to": "train", "label": "κ, B", "y": 0.42, "ty": 0.42 } ],
  "legend": [ { "color": "#16a34a", "label": "expert / chosen" } ],
  "footer": "来源与设计说明"
}
```

- 画布宽度 `canvas.width`（默认 1200，640–2400）；高度按内容自动计算。面板横向排布，宽度按 `flex` 比例分配，高度自动取最高面板；`panelHeight` 可统一指定。
- `tone`：`blue | yellow | green | purple | rose | orange | cyan | slate`；可用 `fill/line/deep/tint/mid` 覆盖颜色（对齐参考图取色）。八个 tone 的描边色在红绿色盲（protanopia / deuteranopia）下两两 ΔE ≥ 15，自定义 `line` 时请保持同样的可分性。
- 面板 `badge` 默认序号；`links` 在面板间画正交箭头（标签带白底胶囊）；`legend` 在底部居中，自动换行。
- 面板内 `blocks` 纵向堆叠；`{"type":"row","blocks":[...],"weights":[1,1],"gap":8}` 可并排。
- 每个 block 支持 `title`（块标题）、`note`（脚注）、`tone`（覆盖面板色）。

## 4. 机制微图（blocks）

| type | 用途 | 关键字段 |
|---|---|---|
| `tokens` | 轨迹 / 序列 / 上下文 / 步骤条 | `items`（字符串或 `{text,tone,fill,stroke}`）、`separator:"→"`、`fs`、`ch`、`gap` |
| `tensor` | 状态/特征张量、嵌入堆叠（2.5D 切片 + 网格） | `slices`、`rows`、`cols`、`w`、`h`、`math:"H ∈ ℝ^{T×d}"`、`shape`、`mathSize` |
| `heatmap` | 相似度 / 注意力 / 检索 / 记忆命中矩阵 | `rows`、`cols`、`values` 或 `pattern:"diag|gradient|blocks|wave"`、`rowLabels`、`colLabels`、`colors`、`highlight:[[r,c]]`、`scale`、`showValues` |
| `bars` | 动作概率 / 指标对比（分组柱状） | `categories`、`series:[{name,color,values}]`、`max`、`highlight`、`valueLabels`、`h` |
| `curve` | 训练曲线 / 成功率 / 随步数变化 | `series:[{name,color,values,area}]`、`xLabels`、`yMax`、`marker:{series,index,label}`、`smooth` |
| `graph` | 规划树 / 状态图 / 流程节点（自动布局） | `nodes:[{id,label,tone,x?,y?}]`、`edges:[[a,b,"label"]]` 或 `{from,to,label}`、`layout:"tree|chain|ring"`、`root`、`h` |
| `chain` | 操作/阶段链（提示 → 模型 → 知识） | `items:[{label,sub,tone,icon}]`、`gap`、`h` |
| `merge` | 两路融合门控（`γ p_agent ⊕ (1−γ) p_know → argmax`） | `inputs:[{label,sub,tone}]`、`op`、`weights`、`out:{label,sub,tone}` |
| `layers` | 适配器/层堆叠（Dual LoRA、冻结骨干） | `items:[{label,sub,tone,tag}]`、`h`、`gap` |
| `vec` | 向量 / 嵌入条（横/竖） | `n`、`dir:"h|v"`、`cell`、`colors`、`labels`、`caption` |
| `db` | 记忆库 / 知识库条目 | `items:[string]`、`tone`（数据库圆柱 + 条目条） |
| `formula` | 原生 OMML 公式（禁止用 text 拼公式） | `expr`（多字符下标务必写 `_{...}`，如 `π_{θ}`、`L_{know}`）、`size`、`align` |
| `card` | 少量文字说明卡（**受审计限制**） | `title`、`text`、`bullets`、`badge`、`tone` |
| `divider` | 面板内分节虚线 | `label`、`align` |
| `spacer` | 间距 | `h` |

## 5. 机制级设计规则（硬要求）

1. **每个面板至少 2 个不同微图**，全图 ≥ 6 个微图、≥ 3 种微图类型；`card` 占比 ≤ 40%（`figure-audit` 硬门禁，`--design --strict` 不通过即失败）。
2. **内容来自论文/idea 的机制，不是版式填充**：先读 `brief.mechanism.sections / equations / contributions / results`，把方法拆成「输入 → 变换 → 表示 → 训练目标 → 推理决策 → 反馈」；每个环节选最合适的微图表达。
3. **参考图只借设计语言**：面板数与色调（`guide.layout.columns` / `guide.tones`）、语义色（绿=正确/成功、红=失败、紫=状态/记忆、橙=训练/方法）、图例写法、标题层级；**不得复制参考图文字/图标/插画，不得嵌入参考图**。
4. **公式用 `formula`**：多字符下标用花括号；避免 SVG 数学不支持的 LaTeX 命令（用 Unicode 符号，如 `∈ ℝ × ∼ ← ⊕ ∪`）。
5. **颜色语义全图一致**：同一含义同一色；面板底色低饱和（参考图取色），描边深色细线。字号由生成器统一落到 6 档阶梯（16 / 11 / 9.5 / 8.2 / 7 / 6），坐标与间距吸附 4px 网格，≥4 个同形同色矩形自动打 `pptx_group`；`npm run geometry -- <src>` 的 `hierarchy` / `alignment` / `palette` / `colorblind` 建议项应全绿。
6. **显式机制细节**：张量标注形状、热图标出 query/key、概率条标出被检索/加权的动作、图中标出失败分支（✗）与成功终点（✓）、公式标出训练/推理阶段。
7. 需要更细的纹理/图标时可手改生成的 `.sema`（加 `icon`、`rsi_atom`、`box3d`、`wave` 等），但保留 `# mechanism-stats` 行或重新从 spec 生成。

## 6. 细节审计（`figure-audit.mjs`）

```bash
node $S/figure-audit.mjs examples/wkm_mechanism.sema     # 读 # mechanism-stats（生成器写入）
node $S/figure-audit.mjs examples/wkm_mechanism.spec.json # 直接审计 spec
node $S/figure-audit.mjs hand_written.sema --json        # 手写 DSL：按图元类型计数
```

- 通过条件：微图数 ≥ 6、微图类型 ≥ 3、`micro / (micro + card) ≥ 0.4`。
- `verify.mjs --design` 自动执行（步骤名 `detail-audit`）；`--strict` 下失败即 `VERIFY FAIL`；`--no-detail` 可关闭（不推荐）。
- 输出示例：`DETAIL PASS [spec-stats] micro=19 types=10 textBlocks=0 ratio=1.00`。

## 7. 已实测样例

- `examples/wkm_mechanism.spec.json` → `examples/wkm_mechanism.sema`：PDF（NeurIPS 2024 WKM）+ 给定参考 `benchmark/originals/F01.jpg`；3 面板 1280×552，19 个微图 / 10 种类型（tokens 5、formula 4、bars 2、chain 2、tensor、db、heatmap、layers、graph、merge）。
- `examples/dual_memory_agent.spec.json` → `examples/dual_memory_agent.sema`：idea 无参考 → `refpick` 选 F01；3 面板 1280×540，18 个微图 / 10 种类型。
- 两者 `verify --design --open --strict` 均 PASS（PPTX 原生 OMML 公式 5 / 4 个，PowerPoint 实测打开）。
