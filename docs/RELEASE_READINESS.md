# Semagram 8.0 Engineering Preview — 交付与验收

## 结论

这是面向生产级的迭代版本，不是已经达到生产级验收的正式版。保留 v7.9 旧 DSL 工作台和全部旧案例；新功能优先落在 Scene Engine。所有结果均为当前构建实际运行结果，公开主图参考素材下载受 DNS 限制，尚未完成独立视觉验收。

## 已完成

- 通用场景图：仿射矩阵（嵌套变换、端口在世界坐标系计算）、矩形/路径裁剪、线性/径向渐变、组透明度、独立填充/描边透明度、描边连接/端帽/虚线偏移。
- 带类型检查的参数化组件；局部兄弟节点锚点约束，支持前向引用、顺序独立和循环依赖拒绝。不是完整全局约束求解器。
- SVG path 语法及弧参数检查，输入/输出/节点/边/路径/路由预算，禁止外部图像、SVG data URL 和原型污染键；嵌入栅格图像检查 MIME 签名。尚未进行完整安全审计、模糊测试、恶意 PDF 沙箱测试；仅导入可信文件。
- 同源 SVG/PDF/PNG CLI；PDF 和 PNG 使用 Inkscape，失败保留原输出，禁止把未支持的 PPTX 静默转换。浏览器可导出 SVG、PNG（3x，不等同于 CLI 指定 DPI），可编辑基本几何、仿射矩阵、颜色、路径、层级顺序；嵌套拖动用父坐标系；历史记录设限。
- PDF 路径、色彩、描边、文字与逐字形坐标提取子集，按 PDF 绘制顺序恢复；不自动恢复科学语义或原组件拓扑。严格模式拒绝已检测到的图片、复杂剪裁/透明度组、着色、复杂文字；显式 --draft 可输出不完整草案。字体使用本机字体，无字体文件再分发。
- 浏览器公开主图清单选择、三张可编辑草案、外部参考链接、叠加/差异混合模式、编译后 DOM 几何边界检查。

## 实测结果（2026-12-22）

| 测试 | 结果 |
|---|---|
| npm test | PASS：旧 DSL + 新 scene + 生产迭代断言 |
| Chromium smoke | PASS：新增图元、撤销重做、导出 SVG/PNG、错误恢复、参考叠加/差异、公开样本选择、旧注册表 |
| 旧画廊审计 | 32 个案例 × 4 细节级别，128 次编译，48 无警告、80 有警告、0 错误，12 混合渲染 |
| 同源 PDF/PNG | 2/2 通过；PDF 无嵌入栅格图像，包含矢量路径和可提取文字 |
| PDF 反向导入 | 自制 F01 候选 PDF → Scene → SVG，SSIM 0.99867078，MAE 0.00375017；140 路径、17 文本；复杂渐变/剪裁测试明确拒绝 |
| 公开基准 | 18 项链接已选；3 候选场景编译渲染成功；0 独立参考文件下载、0 锁定、0 像素评估、0 视觉通过、0 人工审核 |

注意：同源跨格式和自制 PDF 往返的 SSIM 不等于论文原主图复刻相似度。候选草案 T01 的标志/小字/图拓扑是近似表达，不应作为原图或正式科学结果；F01、S01 也不是精准复刻。

## 启动、构建与复现

桌面浏览器打开 `npm run build` 生成的 `semagram_scene.html` 即可使用工作台（工作台本身不需联网或 Node；文件不入库，克隆后先构建）。公开基准的参考链接打开外部网页，参考图需本地手工载入。`semagram.html` 为旧版 DSL 工作台。

```bash
# Node.js >= 18；PDF/PNG CLI 要求 Inkscape 已进入 PATH；Windows 可设置 INKSCAPE_PATH
npm test
npm run audit:gallery -- ./gallery-audit
python -m pip install -r requirements-validation.txt
# 若未安装 Chromium: python -m playwright install chromium
python scripts/browser_smoke.py
node bin/scene.mjs examples/scene_research_method.scene.json -o figure.svg --vector-only --check
node bin/scene.mjs examples/scene_research_method.scene.json -o figure.pdf --vector-only
node bin/scene.mjs examples/scene_research_method.scene.json -o figure.png --dpi 300
python scripts/import_pdf.py figure.pdf --page 1 --crop 10 10 400 200 -o recovered.scene.json
# 示例含复杂渐变，严格导入将拒绝；以下为已测试的简单矢量源
python scripts/import_pdf.py docs/validation/pdf_import/source.pdf --page 1 -o recovered.scene.json
python scripts/verify_formats.py
python scripts/test_pdf_import.py
# 默认本地评估，不网络下载，缺失项保留状态
python scripts/benchmark.py
# 有网络时按画廊原缩略图 URL 下载并记录 SHA256
python scripts/benchmark.py --fetch --split dev
python scripts/benchmark.py --fetch --split validation
python scripts/benchmark.py --fetch --split reserved
python scripts/benchmark.py --require-all
```

`--require-all` 是像素门禁而非发布批准，所有当前未评测案例会令其非零退出；即使未来像素门禁全通过，仍需人工审核科学语义、局部编辑与素材授权。

## 下一轮优先级和发布门禁

P0 未清：旧 DSL→统一 Scene IR；掩膜、图案、复杂矢量布尔几何；通用约束与边碰撞；LaTeX 数学公式和字体度量/嵌入；真正同源且可编辑 PPTX（不能用全图截图充数）；恶意输入隔离/全面 fuzz、多 OS/浏览器和性能压力；测试集原始高分辨率参考锁定。必须先解决公开基准的参考数据下载/审核。

P1：PDF/SVG 复杂导入、PNG 结构识别、组件语义恢复；从论文或 idea 生成 Scientific Plan/Scene 的 AI planner；独立语义检查和局部视觉优化闭环；完整路径节点/控制柄编辑、吸附、对齐、组件资产管理。

P2：扩展为 30–60 张独立参考（加入 CVPR/AAAI 和图表混排，原始许可逐篇核实），独立保留集，不根据保留集逐图写专用代码；盲测自由设计任务（固定纸面描述，检查信息图语义、图元结构、人工工时）；多分辨率像素保真度和专家审核校准。

正式发布必须满足：P0 核心功能验证完毕；全部独立参考可复现、原始许可已审核；预定像素阈值经专家校准；无未解释的科学语义错误；纯矢量任务无栅格嵌入；SVG/PDF/PPTX 结构与可编辑性均有独立验证；持续回归和跨平台安全测试通过。目前明确不满足这些发布条件。
