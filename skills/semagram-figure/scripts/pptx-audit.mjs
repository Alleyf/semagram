#!/usr/bin/env node
// Audit a PPTX package: OOXML structure, fonts, native equations (OMML), and optional PowerPoint open test.
// Usage: node pptx-audit.mjs out.pptx [--font Arial|"Times New Roman"] [--expect-math N] [--open] [--json]
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { run, parseArgs } from "./_lib.mjs";

export function readZip(file) {
  const buf = fs.readFileSync(file);
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error("Not a ZIP/PPTX package");
  const count = buf.readUInt16LE(eocd + 10), cdOff = buf.readUInt32LE(eocd + 16);
  const files = new Map();
  let p = cdOff;
  for (let k = 0; k < count; k++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error("Corrupt ZIP central directory");
    const method = buf.readUInt16LE(p + 10), csize = buf.readUInt32LE(p + 20);
    const nlen = buf.readUInt16LE(p + 28), elen = buf.readUInt16LE(p + 30), clen = buf.readUInt16LE(p + 32);
    const lho = buf.readUInt32LE(p + 42);
    const name = buf.subarray(p + 46, p + 46 + nlen).toString("utf8");
    const lnlen = buf.readUInt16LE(lho + 26), lelen = buf.readUInt16LE(lho + 28);
    const start = lho + 30 + lnlen + lelen;
    const comp = buf.subarray(start, start + csize);
    files.set(name, method === 0 ? Buffer.from(comp) : zlib.inflateRawSync(comp));
    p += 46 + nlen + elen + clen;
  }
  return files;
}

function powerPointOpen(file, render) {
  if (process.platform !== "win32") return { skipped: true, reason: "Windows only" };
  const esc = file.replace(/'/g, "''");
  const exportPng = render ? `$p.Slides.Item(1).Export('${render.file.replace(/'/g,"''")}','PNG',${Number(render.w)},${Number(render.h)});` : '';
  const ps = `$ErrorActionPreference='Stop';$p=$null;try{$app=New-Object -ComObject PowerPoint.Application;$p=$app.Presentations.Open('${esc}',$true,$false,$false);$n=$p.Slides.Count;${exportPng}Write-Output ('OK:'+$n)}catch{Write-Output ('FAIL:'+$_.Exception.Message)}finally{if($p){$p.Close()};if($app){[void][Runtime.InteropServices.Marshal]::ReleaseComObject($app)}}`;
  const r = run("powershell", ["-NoProfile", "-NonInteractive", "-Command", ps], { timeout: 90000 });
  const out = String(r.stdout || "").trim();
  if (out.startsWith("OK:")) return { opened: true, slides: Number(out.slice(3)) };
  return { opened: false, error: out || String(r.stderr || "").trim() || "PowerPoint COM open failed" };
}

export function auditPptx(opts) {
  const file = path.resolve(opts.file || opts._[0] || "");
  if (!opts.file && !opts._[0]) throw new Error("PPTX path required");
  if (!fs.existsSync(file)) throw new Error("PPTX not found: " + file);
  const files = readZip(file);
  const required = [
    "[Content_Types].xml", "_rels/.rels", "ppt/presentation.xml", "ppt/_rels/presentation.xml.rels",
    "ppt/slides/slide1.xml", "ppt/slides/_rels/slide1.xml.rels",
    "ppt/slideMasters/slideMaster1.xml", "ppt/slideMasters/_rels/slideMaster1.xml.rels",
    "ppt/slideLayouts/slideLayout1.xml", "ppt/slideLayouts/_rels/slideLayout1.xml.rels",
    "ppt/theme/theme1.xml",
  ];
  const missing = required.filter(n => !files.has(n));
  const slide = files.get("ppt/slides/slide1.xml")?.toString("utf8") || "";
  const theme = files.get("ppt/theme/theme1.xml")?.toString("utf8") || "";
  const ct = files.get("[Content_Types].xml")?.toString("utf8") || "";
  const ids = [...slide.matchAll(/<p:cNvPr id="(\d+)"/g)].map(m => m[1]);
  const dupIds = [...new Set(ids.filter((v, i) => ids.indexOf(v) !== i))];
  const equations = (slide.match(/<a14:m[\s>]/g) || []).length;
  const latin = [...new Set([...slide.matchAll(/<a:latin typeface="([^"]+)"/g)].map(m => m[1]))];
  const eastAsia = [...new Set([...slide.matchAll(/<a:ea typeface="([^"]+)"/g)].map(m => m[1]))];
  const themeLatin = [...new Set([...theme.matchAll(/<a:latin typeface="([^"]+)"/g)].map(m => m[1]))];
  const themeEa = [...new Set([...theme.matchAll(/<a:ea typeface="([^"]+)"/g)].map(m => m[1]))];
  let textRuns = 0, textRunsMissingFont = 0;
  for (const m of slide.matchAll(/<a:rPr\b[^>]*>([\s\S]*?)<\/a:rPr>/g)) {
    textRuns++;
    if (!/<a:latin typeface=/.test(m[1]) || !/<a:ea typeface=/.test(m[1])) textRunsMissingFont++;
  }
  const expectedRaw = opts.font || "";
  const expected = /^times|serif/i.test(expectedRaw) ? "Times New Roman" : /^arial|sans/i.test(expectedRaw) ? "Arial" : expectedRaw;
  const nonMathLatin = latin.filter(f => f !== "Cambria Math");
  const problems = [];
  if (opts.trace) {
    const actual = new Set(ids.map(Number));
    const expected = new Set();
    for (const row of opts.trace) {
      if (!row.shapeIds.length) problems.push(`L${row.line} ${row.type}: no native output`);
      for (const id of row.shapeIds) {
        if (!actual.has(id) || expected.has(id)) problems.push(`L${row.line} ${row.type}: missing or reused shape ${id}`);
        expected.add(id);
      }
    }
    for (const id of actual) if (id!==1 && !expected.has(id)) problems.push(`unmapped shape ${id}`);
  }
  if (missing.length) problems.push("missing package parts: " + missing.join(", "));
  if (dupIds.length) problems.push("duplicate shape ids: " + dupIds.slice(0, 5).join(", "));
  if (textRunsMissingFont) problems.push(`${textRunsMissingFont}/${textRuns} text runs lack <a:latin>/<a:ea> font declarations`);
  if (expected && nonMathLatin.some(f => f !== expected)) problems.push(`unexpected latin font(s): ${nonMathLatin.join(", ")} (expected ${expected})`);
  if (expected && themeLatin.length && themeLatin.some(f => f !== expected)) problems.push(`theme latin font mismatch: ${themeLatin.join(", ")}`);
  if (!eastAsia.includes("宋体") && textRuns > 0) problems.push("East Asian font 宋体 not declared on text runs");
  if (!ct.includes("/ppt/slideMasters/slideMaster1.xml") || !ct.includes("/ppt/theme/theme1.xml")) problems.push("[Content_Types].xml lacks master/theme overrides");
  if (opts["expect-math"] !== undefined && equations !== Number(opts["expect-math"])) problems.push(`expected ${opts["expect-math"]} OMML equations, found ${equations}`);
  let pptOpen = null;
  if (opts.open) {
    pptOpen = powerPointOpen(file,opts.render);
    if (pptOpen.opened === false) problems.push("PowerPoint could not open file: " + pptOpen.error);
  }
  const valid = problems.length === 0;
  return {
    file, size: fs.statSync(file).size, parts: files.size, missing,
    shapes: ids.length, pictures: (slide.match(/<p:pic\b/g) || []).length, equations, duplicateShapeIds: dupIds,
    fonts: { latin, eastAsia, themeLatin, themeEa, expected: expected || null },
    textRuns, textRunsMissingFont,
    powerpointOpen: pptOpen, problems, valid,
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const opts = parseArgs(process.argv.slice(2));
  try {
    const rep = auditPptx(opts);
    if (opts.json) console.log(JSON.stringify(rep));
    else {
      console.log(`${rep.valid ? "PASS" : "FAIL"} ${rep.file} shapes=${rep.shapes} equations=${rep.equations} fonts=${rep.fonts.latin.join("/") || "-"} ea=${rep.fonts.eastAsia.join("/") || "-"}`);
      if (rep.powerpointOpen?.opened) console.log(`PowerPoint open: OK (${rep.powerpointOpen.slides} slide)`);
      if (rep.problems.length) console.log("problems:\n" + rep.problems.map(p => "  - " + p).join("\n"));
    }
    process.exitCode = rep.valid ? 0 : 1;
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
