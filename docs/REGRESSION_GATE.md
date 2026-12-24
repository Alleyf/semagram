# 引擎回归门禁（PR 必过）

引擎每次迭代后，复刻能力是否比上一版更好，不能靠感觉，也不能只看某一张调过的图。`scripts/regression_gate.mjs` 在**同一台 runner** 上把 PR 引擎与 base 分支引擎做 A/B，覆盖复刻质量、无参考结构质量、效率与能力覆盖；硬阻断或未被补偿的退化即非零退出，配合分支保护阻止合并。落在软上限内的小幅质量/效率退化，只有在另一维度显著提升时才会被记录为 accepted tradeoff 并放行。

## 为什么是 A/B，而不是只存一份历史数字

- 像素指标受 Chrome 版本、字体、ffmpeg、Inkscape 与机器负载影响；拿今天的 PR 去比昨天在另一台机器上冻结的绝对值，会把环境漂移误判成引擎退化。
- 门禁在同一个 job 里用 `git worktree` 检出 base 分支并构建，然后让 base 与 head 两个引擎处理**同一批候选图、同一批示例、同一张参考图**，逐例比较差值。环境因素在两侧抵消，剩下的才是引擎改动。
- 同时保留一份可选的冻结基线 `docs/validation/regression/baseline.json`，用于本地 `--baseline` 复核与审计；基线守卫只允许它变好，不允许被改差。

## 指标与容差

默认容差定义在 `scripts/regression_gate.mjs` 的 `DEFAULT_TOLERANCES`，可用 `--tolerances <json>` 覆盖。硬容差决定何时产生 finding；软上限与 `tradeoff` 配置决定哪些 finding 可以被补偿。修改容差本身应当走独立 PR 评审，不应在引擎 PR 里顺手放宽。

### 1. 复刻质量（`replica`）

对 `benchmark/candidates/*.scene.json` 中每个有参考图的候选，用 base/head 两个引擎分别编译、Chrome 渲染，再与同一张参考图做内容配准后比较。参考图优先用本地的 `benchmark/originals/` 全分辨率原图；没有时回退到仓库内已提交的 `docs/gallery/<id>.webp` 缩略图（CI 默认）。两侧使用同一张参考图，参考图本身被改动会直接阻断。

| 指标 | 含义 | 默认容差（单例 / 聚合） |
| --- | --- | --- |
| `meanAbs` | 白底合成后的平均绝对像素误差（0–255） | 单例 +0.25 / 聚合 +0.05 |
| `inkIoU` | 墨迹阈值 215 下的交并比 | 单例 −0.01 / 聚合 −0.002 |
| `ssim` | 7×7 均匀窗口 SSIM（RGB 三通道平均） | 单例 −0.005 / 聚合 −0.001 |
| `mae` | 归一化平均绝对误差（`meanAbs / 255`） | 单例 +0.002 / 聚合 +0.0005 |
| `foregroundIoU` | 前景阈值 0.92 下的交并比 | 单例 −0.01 / 聚合 −0.002 |
| `diffInkPixels` | 墨迹判定不一致的像素数 | 单例 +10% 且至少 +50 px |
| `worstTileMean` | 3×4 分区里最差一区的平均误差 | 单例 +1.0 |
| `gate` | `meanAbs ≤ 14` 且 `inkIoU ≥ 0.45` | 通过数不得减少；任一例通过→失败即阻断 |

另外：缺失案例、编译/渲染失败、参考图变化、候选图被删除都会阻断。候选图本身被修改时，门禁把 **engine-only**（base 候选 + head 引擎）作为引擎结论，并把候选图改动（base 候选 vs head 候选，即 **end-to-end**）单独列在报告的 `Candidate changes` 一节：逐例给出 base→head 指标与差值，**不参与阻断**，但会在 PR 评论里显式列出，PR 描述必须说明改动理由。候选图在 head 无法编译/渲染或被删除仍会通过 engine-only 臂的 missing/failed 阻断。

### 2. 无参考结构质量（`structure`）

不依赖原图的可计算检查，覆盖引擎改动可能破坏的结构与可编辑性：

| 检查 | 阻断条件 |
| --- | --- |
| L1 几何报告（`bin/geometry.mjs --all`） | `measured / pass / clean` 减少；重叠、交叉、标签遮挡、对比度违规增加；任一建议项（对齐、字号层级、留白、配色、色盲安全）由通过变失败 |
| 图层报告（`bin/layers.mjs --all`） | `pass` 减少；新增失败案例 |
| 画廊审计（`scripts/audit_gallery.mjs`） | 编译错误或告警增加；`ok` 减少；混合渲染（嵌入位图）增加；单例 `ok→warning/error` 或 `warning→error`；总字节数增长超过 5% |
| 原生 PPTX（DSL 与 Scene） | 有效数减少；问题数增加；原生公式数减少；位图数增加；形状数减少超过 10%；单例有效性丢失 |
| 跨格式一致性（`verify_formats.py`） | 通过数减少；SSIM 下降超过 0.002；MAE 上升超过 0.002；PDF 位图对象增加；可提取文字或矢量绘制对象减少超过 5% |
| 编辑稳定性（`edit_stability.mjs`） | 总通过或结构检查由通过变失败；单条编辑通过丢失；未触及对象不再逐字节一致；差异落在预期区域内的比例下降超过 0.01；改动对象数增加超过 10% + 1 |
| 冻结复刻基线（`baseline.mjs check`） | 冻结基线检查失败（`meanAbs`、`inkIoU`、分区误差、公式/位图/边数等） |

### 3. 效率（`efficiency`）

base 与 head 在**同一进程内交错测量**，取多次运行中位数，降低 CPU 频率与负载漂移：

| 指标 | 默认容差 |
| --- | --- |
| 编译耗时（DSL + Scene 全部示例） | 聚合 +15% 且至少 +2 ms；单例 +25% 且至少 +2 ms |
| 原生 PPTX 导出耗时（DSL 示例） | 聚合 +15% 且至少 +5 ms；单例 +25% 且至少 +5 ms |
| SVG 总字节数 | +5% |
| PPTX 总字节数 | +5% |
| 节点数 / 边数 | +10% |
| 编译错误 / Lint 告警 / PPTX 问题 | 不得增加 |
| PPTX 有效数 / 原生公式数 / 位图数 / 形状数 | 有效数与公式数不得减少；位图数不得增加；形状数减少不得超过 10% |

### 4. 能力覆盖（`capability`）

汇总复刻评测数、几何通过/clean 数、图层通过数、审计 ok 数、PPTX 有效数与公式数、跨格式通过数、编辑稳定性与冻结基线通过状态；任一计数减少即阻断。

## 允许的权衡（tradeoff）

门禁不是「任何指标都不能动」，而是区分**硬阻断**与**可补偿的软退化**：

- **硬阻断永远不能抵消**：结构质量、能力计数、缺失案例、编译/渲染失败、参考图变化、`gate` 通过丢失、PPTX 有效性/公式/位图/形状、格式一致性、编辑稳定性、冻结基线失败，以及超出软上限的退化。
- **软退化必须落在软上限内，并由另一维度的显著提升补偿**：
  - 质量软退化（复刻指标超过硬容差但未超过软上限）→ 编译耗时或 PPTX 导出耗时至少降低 **20%**，或 SVG/PPTX 字节至少缩小 **10%**。
  - 效率软退化（耗时/字节/节点/边超过硬容差但未超过软上限）→ 质量至少提升 `meanAbs` **0.5**（或相对 **3%**）、`inkIoU` **0.02**、`SSIM` **0.01**，或 `gate` 通过数 **+1**。
- 被接受的权衡会写入报告的 `Accepted tradeoffs` 与 PR 评论，不会静默通过；合并前仍需人工确认这是有意的取舍。
- **候选图改动不属于引擎退化**：它单独成节报告（`Candidate changes`），不参与权衡也不阻断；引擎结论只看 engine-only 臂。
- 默认启用；`--no-tradeoffs` 可切回严格模式（任何超出硬容差的退化都阻断）。`--tolerances` 可覆盖软上限与补偿阈值。

软上限（默认，超过即硬阻断）：

| 维度 | 指标 | 软上限（单例 / 聚合） |
| --- | --- | --- |
| 复刻 | `meanAbs` | 单例 +0.5 / 聚合 +0.5 或 +2%（取较大） |
| 复刻 | `inkIoU` | 单例 −0.03 / 聚合 −0.02 |
| 复刻 | `ssim` | 单例 −0.02 / 聚合 −0.01 |
| 复刻 | `mae` | 单例 +0.004 / 聚合 +0.002 |
| 复刻 | `foregroundIoU` | 单例 −0.03 / 聚合 −0.02 |
| 复刻 | `diffInkPixels` | 单例 +20% 且至少 +100 px |
| 复刻 | `worstTileMean` | 单例 +2.0 |
| 效率 | 编译耗时 | 单例 +40% 且至少 +5 ms；聚合 +30% 且至少 +5 ms |
| 效率 | PPTX 导出耗时 | 单例 +40% 且至少 +10 ms；聚合 +30% 且至少 +10 ms |
| 效率 | SVG / PPTX 字节 | +10% |
| 效率 | 节点 / 边 | +20% |

注意：`gate` 通过数减少、任一例 `gate` 通过→失败始终是硬阻断，不参与权衡；结构/能力/内容完整性也从不参与权衡。连续多次「小步权衡」会累积成明显退化，因此接受权衡的 PR 应在描述里说明理由，必要时在合并后刷新基线并复核。

## 本地使用

```bash
# 与 base 分支对比（默认 origin/main；自动创建临时 worktree 并构建 base）
npm run regression:gate -- --base origin/main

# 与上一个提交对比
npm run regression:gate -- --base HEAD~1

# 严格模式：关闭 tradeoff，任何超出硬容差的退化都阻断
npm run regression:gate:strict -- --base origin/main

# 只跑复刻质量，限定案例，快速定位
npm run regression:gate -- --base origin/main --modules replica --cases A01,HD05

# 有全分辨率原图时优先用原图（先 npm run gallery:originals）
npm run regression:gate -- --base origin/main --refs originals

# 冻结当前引擎的基线（写入 docs/validation/regression/baseline.json）
npm run regression:freeze

# 用冻结基线复核当前工作区（不创建 base worktree）
npm run regression:gate -- --baseline docs/validation/regression/baseline.json

# 只跑门禁自身的比较逻辑与 CLI 冒烟
npm run test:regression
```

输出在 `output/regression-gate/report.json` 与 `report.md`；`--json` 可把完整 JSON 打到标准输出。退出码：`0` 通过（可能带 accepted tradeoffs），`1` 有硬阻断或未被补偿的退化，`2` 工具链/构建/基线解析错误（fail-closed）。

## CI 与分支保护

`.github/workflows/ci.yml` 新增 `regression-gate` job，在每次 `pull_request` 与 `push` 到 `main` 时运行：

1. 安装 ffmpeg、Inkscape、字体与 `requirements-validation.txt` 的 Python 依赖；
2. 校验工具链（Chrome、ffmpeg、Inkscape、PyMuPDF、scikit-image、python-pptx、fontTools）；
3. `npm test`；
4. 检出 base 分支（PR 为 `origin/<base_ref>`，push 为 `HEAD~1`）；
5. 运行 `node scripts/regression_gate.mjs --base <base> --head . --out output/regression-gate`；
6. 上传报告 artifact、写入 job summary，并在 PR 上创建/更新一条带指标表的评论。

**必须把 `regression-gate` 设为 `main` 的必需状态检查**，否则门禁失败也只是红叉，仍可合并。仓库当前没有分支保护，可用下面的命令配置（需要仓库 admin 权限）：

```bash
gh api --method PUT repos/Alleyf/semagram/branches/main/protection \
  --input - <<'JSON'
{
  "required_status_checks": {
    "strict": true,
    "contexts": ["test", "regression-gate"]
  },
  "enforce_admins": false,
  "required_pull_request_reviews": null,
  "restrictions": null,
  "allow_force_pushes": false,
  "allow_deletions": false
}
JSON
```

- `strict: true`：PR 必须与最新 `main` 同步后才能合并，避免「在旧 base 上通过、合并后才发现退化」。
- `enforce_admins: false`：保留管理员紧急绕过能力；如果希望管理员也不能绕过，改为 `true`。
- 如果只想先观察、不立即阻断，可先只把 `test` 设为必需，等 `regression-gate` 在几个 PR 上稳定后再加入 `contexts`。

## 基线更新规则

- `docs/validation/regression/baseline.json` 是审计与本地 `--baseline` 复核用的冻结快照，不是 CI 的判定依据（CI 用 base 分支引擎做 A/B）。
- 基线守卫只在 **PR 修改了基线文件** 时生效：要求 `engineDigest` 与 PR 构建一致；环境指纹一致时，新基线不得比 base 基线差；删除基线直接阻断。基线守卫复用同一套 tradeoff 规则：软上限内且由另一维度显著提升补偿的权衡会记录在 `Accepted tradeoffs`，其余退化仍阻断。
- 如果 PR 只改引擎、不改基线，守卫不会因为基线「过期」而阻断；A/B 门禁已经给出了相对 base 的结论。合并后可以按需运行 `npm run regression:freeze` 刷新基线。
- 基线里的环境指纹包含平台、Node、Chrome、ffmpeg、Inkscape、Python 版本；跨环境刷新基线时跳过绝对值比较并给出 warning，A/B 门禁仍是权威。

## 已知限制

- CI 默认用 `docs/gallery/*.webp`（520 px 缩略图）做参考，绝对 `meanAbs` 与全分辨率原图不同；A/B 两侧使用同一张参考图，因此**差值**仍然有效。需要全分辨率结论时在本地 `npm run gallery:originals` 后用 `--refs originals`。
- 复刻像素指标只反映渲染相似度，不证明科学语义、公式或图拓扑正确；人工复核仍是发布门禁的一部分。
- PowerPoint 实际渲染对比（`npm run bench:ab:office`）需要 Windows + PowerPoint，仍在本地运行；CI 的 PPTX 检查覆盖包结构、原生公式 / 位图 / 形状与有效性，不覆盖 Office 渲染像素。
- 耗时指标是同一 runner 上的相对比较，已用交错测量、中位数与绝对下限抑制噪声；极端负载下仍可能触发容差，重跑即可确认。
- 门禁不替代 `npm test`、`release:gate` 与人工审核；它只回答「这次引擎改动有没有让已有能力变差」。
