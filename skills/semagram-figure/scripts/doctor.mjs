#!/usr/bin/env node
// Environment diagnostics for the semagram-figure skill.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { findRoot, which, chromePath, run, parseArgs } from "./_lib.mjs";

const opts = parseArgs(process.argv.slice(2));
const checks = [];
const add = (name, ok, detail) => checks.push({ name, ok, detail });

const here = path.dirname(fileURLToPath(import.meta.url));
add("skill scripts", ["compile.mjs", "probe.mjs", "inspect.mjs", "review.mjs", "pptx-audit.mjs", "verify.mjs"].every(f => fs.existsSync(path.join(here, f))), "compile / probe / inspect / review / pptx-audit / verify");

try {
  const root = findRoot();
  const bundled = path.basename(root) === "runtime" && fs.existsSync(path.join(root, "..", "SKILL.md"));
  add("runtime root", true, `${root}${bundled ? " (bundled skill)" : " (repo)"}`);
  add("semagram CLI", fs.existsSync(path.join(root, "bin", "semagram.mjs")), "bin/semagram.mjs");
  add("scene CLI", fs.existsSync(path.join(root, "bin", "scene.mjs")), "bin/scene.mjs");
  add("engine build", fs.existsSync(path.join(root, "semagram.html")), "semagram.html (run `npm run build` if stale)");
  add("scene workbench", fs.existsSync(path.join(root, "semagram_scene.html")), "semagram_scene.html");
  add("studio server", fs.existsSync(path.join(root, "scripts", "studio_server.py")), "scripts/studio_server.py (PDF/PPTX/import/refine)");
} catch (e) {
  add("runtime root", false, e.message);
}

const major = Number(process.versions.node.split(".")[0]);
add("node >= 18", major >= 18, process.versions.node);
const chrome = chromePath();
add("Chrome/Edge (PNG render)", !!chrome, chrome || "set CHROME_PATH");
let fastRaster = false;
try { const mod = await import(new URL("../../../scripts/raster.mjs", import.meta.url).href); fastRaster = await mod.hasFastRaster(); } catch { /* skill bundle without the module */ }
add("resvg (fast PNG render)", fastRaster, fastRaster ? "@resvg/resvg-js installed" : "optional: npm install @resvg/resvg-js (falls back to Chrome)");
const ffmpeg = which("ffmpeg");
add("ffmpeg (pixel review)", !!ffmpeg, ffmpeg || "install ffmpeg or add it to PATH");
const ffprobe = which("ffprobe");
add("ffprobe (JPEG/WebP refs)", !!ffprobe, ffprobe || "optional; PNG references work without it");
const py = which("python") || which("python3");
add("python (scene PPTX/PDF)", !!py, py || "optional; needed for Scene PPTX, PDF and studio server");
if (py) {
  const deps = run(py, ["-c", "import pptx, fontTools, PIL, defusedxml; print('ok')"]);
  add("python-pptx/fontTools/Pillow", deps.status === 0, deps.status === 0 ? "ok" : "run: python -m pip install python-pptx fonttools Pillow defusedxml");
}
const isWin = process.platform === "win32";
if (isWin) {
  const fontDir = "C:/Windows/Fonts";
  const fonts = [["Arial", "arial.ttf"], ["Times New Roman", "times.ttf"], ["SimSun (宋体)", "simsun.ttc"]];
  for (const [name, file] of fonts) add("font " + name, fs.existsSync(path.join(fontDir, file)), path.join(fontDir, file));
  const reg = run("powershell", ["-NoProfile", "-NonInteractive", "-Command", "if(Test-Path 'HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\POWERPNT.EXE'){Write-Output 'yes'}else{Write-Output 'no'}"]);
  add("PowerPoint COM (--open audit)", String(reg.stdout).trim() === "yes", String(reg.stdout).trim() === "yes" ? "installed" : "not found (optional)");
} else {
  for (const f of ["Arial", "Times New Roman", "SimSun"]) {
    const r = run("sh", ["-lc", `fc-list : family | grep -i "${f}" | head -1`]);
    add("font " + f, !!(r.stdout || "").trim(), (r.stdout || "").trim() || "not found");
  }
}

if (opts.json) console.log(JSON.stringify({ checks }));
else {
  for (const c of checks) console.log(`${c.ok ? "PASS" : "WARN"}  ${c.name.padEnd(28)} ${c.detail}`);
}
const critical = checks.filter(c => !c.ok && /runtime root|node >=|Chrome|ffmpeg/.test(c.name));
process.exitCode = critical.length ? 1 : 0;
