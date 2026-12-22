#!/usr/bin/env node
// Build a self-contained, distributable semagram-figure skill:
//   dist/semagram-figure/            (copy this folder to <skills>/semagram-figure)
//   dist/semagram-figure-skill-<v>.zip
// The packed skill vendors the Semagram engine under runtime/, so its scripts and
// CLIs work outside the source repository.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const skillSrc = path.join(root, "skills", "semagram-figure");
const distRoot = path.join(root, "dist");
const out = path.join(distRoot, "semagram-figure");
const runtime = path.join(out, "runtime");
const skip = (src) => !src.includes("__pycache__") && !src.endsWith(".pyc");

const required = [
  path.join(skillSrc, "SKILL.md"),
  path.join(root, "semagram.html"),
  path.join(root, "semagram_scene.html"),
  path.join(root, "bin", "semagram.mjs"),
  path.join(root, "bin", "scene.mjs"),
  path.join(root, "bin", "mechanism.mjs"),
];
const missing = required.filter((f) => !fs.existsSync(f));
if (missing.length) {
  console.error("Missing files:\n" + missing.map((f) => "  - " + f).join("\n"));
  console.error("Run `npm run build` first.");
  process.exit(1);
}

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(runtime, { recursive: true });

// 1) Skill layer: SKILL.md + references + scripts.
for (const name of ["SKILL.md", "references", "scripts"]) {
  fs.cpSync(path.join(skillSrc, name), path.join(out, name), { recursive: true, filter: skip });
}

// 2) Vendored engine/runtime layer.
for (const name of ["bin", "src", "scripts", "examples"]) {
  fs.cpSync(path.join(root, name), path.join(runtime, name), { recursive: true, filter: skip });
}
// registry: keep the JSON catalogs + only the image assets referenced by bundled examples.
// Unreferenced authoring images are skipped; dropping referenced assets would make those
// examples compile silently without their images, so referenced files must ship.
fs.mkdirSync(path.join(runtime, "registry"), { recursive: true });
for (const name of ["rsi_elements.json", "rsi_catalog.json"]) {
  fs.cpSync(path.join(root, "registry", name), path.join(runtime, "registry", name));
}
const assetRefs = new Set();
const scanRefs = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) scanRefs(p);
    else if (/\.(semagram|json|html|mjs|js)$/i.test(e.name)) {
      const txt = fs.readFileSync(p, "utf8");
      for (const m of txt.matchAll(/registry\/assets(?:_opt)?\/[A-Za-z0-9._-]+\.(?:png|jpe?g|webp|svg)/g)) assetRefs.add(m[0]);
    }
  }
};
for (const name of ["examples", "src"]) scanRefs(path.join(root, name));
let shippedAssets = 0;
for (const rel of assetRefs) {
  const src = path.join(root, rel);
  if (!fs.existsSync(src)) { console.warn("Referenced registry asset missing: " + rel); continue; }
  const dst = path.join(runtime, rel);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.cpSync(src, dst);
  shippedAssets++;
}
for (const name of [
  "package.json",
  "LICENSE",
  "README.md",
  "requirements-validation.txt",
  "semagram.html",
  "semagram_scene.html",
]) {
  fs.cpSync(path.join(root, name), path.join(runtime, name));
}

const installDoc = `# Semagram Figure Skill（自包含分发包）

版本 ${pkg.version}。本目录把「Skill 说明 + 脚本 + 引擎内核 + 工作台」打在一起，脱离源仓库即可使用。

## 安装

1. 解压得到 \`semagram-figure/\` 目录。
2. 复制到技能目录之一（必须是真实目录，不要用目录链接）：
   - 用户级：\`~/.workbuddy/skills/semagram-figure/\`（Windows：\`C:\\Users\\<你>\\.workbuddy\\skills\\semagram-figure\\\`）
   - 项目级：\`<项目>/.workbuddy/skills/semagram-figure/\`
3. 自检：

\`\`\`bash
node ~/.workbuddy/skills/semagram-figure/scripts/doctor.mjs
\`\`\`

## 目录

- \`SKILL.md\` / \`references/\`：给 AI 的操作手册与规范（含 \`venue-catalog.json\` 与 \`atlas/\` 45 张顶会参考缩略图）。
- \`scripts/\`：\`doctor / compile / probe / inspect / review / pptx-audit / verify / paper_brief / refpick / ref_guide / figure-audit\`。
- \`runtime/\`：随包携带的 Semagram 内核（\`bin/\`（含机制编译器 \`mechanism.mjs\`）、\`src/\`、\`scripts/\`、\`examples/\`、\`registry/\`）与单文件工作台（\`semagram.html\`、\`semagram_scene.html\`）。

## 用法

\`\`\`bash
SKILL=~/.workbuddy/skills/semagram-figure
# 迭代快循环（不导出 PPTX / 不开 PowerPoint，约 0.7 s）
node $SKILL/scripts/verify.mjs my.sema --ref ref.png --outdir out/check --fast --strict
# 最终全流程：编译 → PNG → 参考图复核 → PPTX 审计（--open 实测打开）
node $SKILL/scripts/verify.mjs my.sema --ref ref.png --outdir out/check --font arial --open
# 量参考图 / 检视源码（不整份读取大文件）
node $SKILL/scripts/probe.mjs ref.png
node $SKILL/scripts/inspect.mjs my.sema --type text,math --grep 关键词
# PDF / idea -> 机制级参考设计：提 brief -> 参考图设计指南（或自动选顶会参考图）-> 写机制 spec -> 编译 -> --design 复核（含 detail-audit）
node $SKILL/scripts/paper_brief.mjs --pdf paper.pdf --out out/brief.json
node $SKILL/scripts/refpick.mjs --brief out/brief.json --k 3
node $SKILL/scripts/ref_guide.mjs --ref ref.png --brief out/brief.json --out out/ref_guide.json
node $SKILL/runtime/bin/mechanism.mjs fig.spec.json -o fig.sema --json
node $SKILL/scripts/figure-audit.mjs fig.sema
node $SKILL/scripts/verify.mjs my.sema --ref ref.png --outdir out/check --font arial --design --open --strict
# 直接调随包 CLI
node $SKILL/runtime/bin/semagram.mjs my.sema -o my.pptx --font arial
node $SKILL/runtime/bin/scene.mjs my.scene.json -o my.pptx
# 工作台（离线：双击 runtime/semagram_scene.html；本地完整服务：）
cd $SKILL/runtime && npm run studio
\`\`\`

## 外部运行时（无法随 Skill 分发，需本机具备）

| 能力 | 需要 | 缺失时 |
|---|---|---|
| 编译、SVG、DSL 原生 PPTX、PPTX 审计（结构） | Node.js ≥ 18 | 不可用 |
| PNG 渲染 / 像素复核 / 视觉审计 | Chrome 或 Edge；ffmpeg | 跳过 PNG 与复核 |
| Scene JSON → 原生 OMML PPTX | Python ≥ 3.10 + python-pptx / fonttools / Pillow / defusedxml | Scene PPTX 不可用（DSL PPTX 仍可用） |
| PDF 文本提取（\`paper_brief.mjs --pdf\`） | \`pdftotext\`（poppler）或 Python PyMuPDF / pypdf 任一 | 用 \`--file paper.txt\` / \`--text\` 直接给文本；\`refpick\` 图库选择离线可用 |
| PDF 导出/导入、公式预编译、视觉微调、本地工作台 | \`runtime/requirements-validation.txt\` + Inkscape / LibreOffice（可选） | 对应菜单项禁用 |
| PowerPoint 实测打开（\`--open\`） | Windows + PowerPoint COM | 仅做结构审计 |

完整功能 = 本目录 + 上表运行时；\`doctor.mjs\` 会逐项报告 PASS/WARN。
基准原图（\`benchmark/originals\`，约 23 MB）不随包分发：工作台离线仍可查看内置案例与草案，本地服务下「载入原图」按钮会自动隐藏/降级为缩略图；需要哈希核验原图时使用完整仓库。
\`\`\`bash
# 补齐 Python 依赖（Scene PPTX/PDF、本地工作台）
python -m pip install -r runtime/requirements-validation.txt
\`\`\`
`;

fs.writeFileSync(path.join(out, "INSTALL.md"), installDoc, "utf8");

function walk(dir) {
  let files = 0, bytes = 0;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { const r = walk(p); files += r.files; bytes += r.bytes; }
    else { files++; bytes += fs.statSync(p).size; }
  }
  return { files, bytes };
}
const stats = walk(out);
const manifest = {
  name: "semagram-figure",
  version: pkg.version,
  format: "self-contained-skill",
  builtAt: new Date().toISOString(),
  runtime: "runtime/",
  files: stats.files,
  bytes: stats.bytes,
  entrypoints: {
    doctor: "scripts/doctor.mjs",
    compile: "scripts/compile.mjs",
    probe: "scripts/probe.mjs",
    inspect: "scripts/inspect.mjs",
    review: "scripts/review.mjs",
    paperBrief: "scripts/paper_brief.mjs",
    refpick: "scripts/refpick.mjs",
    refGuide: "scripts/ref_guide.mjs",
    figureAudit: "scripts/figure-audit.mjs",
    mechanism: "runtime/bin/mechanism.mjs",
    pptxAudit: "scripts/pptx-audit.mjs",
    verify: "scripts/verify.mjs",
    dslCli: "runtime/bin/semagram.mjs",
    sceneCli: "runtime/bin/scene.mjs",
    sceneWorkbench: "runtime/semagram_scene.html",
    dslWorkbench: "runtime/semagram.html",
  },
};
fs.writeFileSync(path.join(out, "skill-manifest.json"), JSON.stringify(manifest, null, 2) + "\n", "utf8");

let zipPath = null;
if (!process.argv.includes("--no-zip")) {
  zipPath = path.join(distRoot, `semagram-figure-skill-${pkg.version}.zip`);
  fs.rmSync(zipPath, { force: true });
  const r = process.platform === "win32"
    ? spawnSync("powershell", ["-NoProfile", "-NonInteractive", "-Command", `Compress-Archive -LiteralPath '${out}' -DestinationPath '${zipPath}' -Force`], { encoding: "utf8" })
    : spawnSync("zip", ["-rq", zipPath, "semagram-figure"], { cwd: distRoot, encoding: "utf8" });
  if (r.status !== 0 || !fs.existsSync(zipPath)) {
    console.warn("ZIP skipped: " + String(r.stderr || r.error?.message || "archive command failed").trim());
    zipPath = null;
  }
}

const mb = (n) => (n / 1024 / 1024).toFixed(2) + " MB";
console.log(`Packed ${out} (${stats.files} files, ${mb(stats.bytes)})`);
if (zipPath) console.log(`ZIP    ${zipPath} (${mb(fs.statSync(zipPath).size)})`);
console.log("Install: copy the folder to ~/.workbuddy/skills/semagram-figure (or <project>/.workbuddy/skills/)");
console.log("Verify : node ~/.workbuddy/skills/semagram-figure/scripts/doctor.mjs");
