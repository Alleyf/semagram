#!/usr/bin/env node
// Asset Backfill layer (round 29): three routes -> assets/cache/<sha256>.<ext> + manifest.json.
//
//   photo_sample / teaser_sample  -> imagegen provider (image model, no text/labels, fixed seed, >=2x PNG)
//   data_bitmap                   -> python provider   (offline numpy/scipy/matplotlib script, 2x-3x PNG)
//   logo / icon / illustration    -> registry provider (Iconify / Simple Icons / unDraw, sanitized SVG)
//
// CI, tests and gates run offline-only: they read assets/cache/manifest.json and never fetch.
// A cache miss in offline mode is an explicit error telling you to run `backfill --online`.
//
// Usage:
//   node bin/asset-backfill.mjs plan <file.sema> [--json]
//   node bin/asset-backfill.mjs backfill <file.sema> [--online] [--out <file>] [--json]
//   node bin/asset-backfill.mjs verify [--json]
//   node bin/asset-backfill.mjs list [--json]
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export const SLOT_ROUTES = {
  photo_sample: { provider: "imagegen", semantic: "asset_thumbnail" },
  teaser_sample: { provider: "imagegen", semantic: "asset_thumbnail" },
  data_bitmap: { provider: "python", semantic: "asset_data" },
  logo: { provider: "registry", semantic: "asset_logo" },
  icon: { provider: "registry", semantic: "asset_logo" },
  illustration: { provider: "registry", semantic: "asset_logo" },
};
export const OUTPUT_SEMANTICS = new Set(["asset_thumbnail", "asset_data", "asset_logo"]);
export const DATA_KINDS = new Set(["noise_map", "spectrogram", "waveform", "point_cloud", "feature_map"]);
export const REQUIRED_FIELDS = ["id", "semantic", "provider", "query_or_prompt", "source_url", "seed", "license", "width", "height", "sha256", "is_synthetic"];
const MIME_EXT = { "image/png": "png", "image/jpeg": "jpg", "image/svg+xml": "svg" };
const EXT_MIME = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", svg: "image/svg+xml" };
const REGISTRY_LICENSE = { lucide: "ISC", tabler: "MIT", heroicons: "MIT", simpleicons: "CC0-1.0", undraw: "unDraw license" };

export const sha256Hex = (buf) => crypto.createHash("sha256").update(buf).digest("hex");

export function cachePaths(opts = {}) {
  const cacheDir = path.resolve(opts.cacheDir || process.env.SEMAGRAM_ASSET_CACHE || path.join(ROOT, "assets", "cache"));
  const manifestFile = path.resolve(opts.manifestFile || process.env.SEMAGRAM_ASSET_MANIFEST || path.join(cacheDir, "manifest.json"));
  return { cacheDir, manifestFile };
}

export function readManifest(manifestFile) {
  if (!fs.existsSync(manifestFile)) return { version: 1, entries: [] };
  const raw = JSON.parse(fs.readFileSync(manifestFile, "utf8"));
  const entries = Array.isArray(raw) ? raw : Array.isArray(raw.entries) ? raw.entries : [];
  return { version: raw.version || 1, entries };
}

export function writeManifest(manifest, manifestFile) {
  fs.mkdirSync(path.dirname(manifestFile), { recursive: true });
  const sorted = [...manifest.entries].sort((a, b) => String(a.id).localeCompare(String(b.id)));
  fs.writeFileSync(manifestFile, JSON.stringify({ version: 1, entries: sorted }, null, 1) + "\n");
}

export function parseAttrs(line) {
  const attrs = {};
  const re = /(?:^|\s)([a-zA-Z_][\w-]*)=(?:"([^"]*)"|'([^']*)'|([^\s]+))/g;
  let m;
  while ((m = re.exec(line))) attrs[m[1]] = m[2] !== undefined ? m[2] : m[3] !== undefined ? m[3] : m[4];
  return attrs;
}

export function classifySlot(attrs, fallbackId) {
  const semantic = String(attrs.semantic || "");
  const route = SLOT_ROUTES[semantic];
  if (!route) {
    if (OUTPUT_SEMANTICS.has(semantic)) {
      throw new Error(`asset slot semantic="${semantic}" is an output semantic; declare a route semantic (${Object.keys(SLOT_ROUTES).join(" / ")})`);
    }
    throw new Error(`unknown asset slot semantic "${semantic}" (expected ${Object.keys(SLOT_ROUTES).join(" / ")})`);
  }
  const id = String(attrs.id || attrs.name || fallbackId || `${semantic}_slot`);
  const display = { w: Number(attrs.w || 120), h: Number(attrs.h || 90) };
  const seed = attrs.seed !== undefined && attrs.seed !== "" ? Number(attrs.seed) : 0;
  const slot = { id, semantic, provider: route.provider, outputSemantic: route.semantic, display, seed };
  if (route.provider === "python") {
    const kind = String(attrs.kind || "noise_map");
    if (!DATA_KINDS.has(kind)) throw new Error(`data_bitmap kind "${kind}" is not supported (expected ${[...DATA_KINDS].join(" / ")})`);
    slot.kind = kind;
    slot.colors = attrs.colors || "#0f172a,#1d4ed8,#93c5fd,#f8fafc";
    slot.query = `python:${kind}`;
    slot.prompt = `python:${kind} seed=${seed}`;
  } else if (route.provider === "imagegen") {
    slot.prompt = String(attrs.prompt || attrs.query || "");
    if (!slot.prompt) throw new Error(`asset slot id="${id}" (semantic=${semantic}) needs prompt="..." for the imagegen provider`);
    slot.query = slot.prompt;
  } else {
    slot.query = String(attrs.query || attrs.name || "");
    if (!slot.query) throw new Error(`asset slot id="${id}" (semantic=${semantic}) needs query="iconify:lucide:database" / "simpleicons:pytorch" / "undraw:slug"`);
  }
  if (attrs.genw) slot.genw = Number(attrs.genw);
  if (attrs.genh) slot.genh = Number(attrs.genh);
  if (attrs.color) slot.color = String(attrs.color);
  if (attrs.license) slot.license = String(attrs.license);
  if (attrs.src) slot.src = String(attrs.src);
  return slot;
}

export function planAssets(semaPath) {
  const lines = fs.readFileSync(semaPath, "utf8").split(/\r?\n/);
  const slots = [];
  lines.forEach((line, lineIndex) => {
    const t = line.trim();
    if (!/^asset(\s|$)/.test(t)) return;
    const attrs = parseAttrs(t);
    if (!attrs.semantic) return;
    if (!SLOT_ROUTES[attrs.semantic] && attrs.src) return;
    slots.push({ lineIndex, ...classifySlot(attrs, `slot_${slots.length + 1}`) });
  });
  return slots;
}

export function naturalSizeOfBuffer(buf, mime) {
  if (mime === "image/png") {
    if (buf.length < 24) return null;
    return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20), vector: false };
  }
  if (mime === "image/jpeg") {
    let i = 2;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) { i++; continue; }
      const mk = buf[i + 1];
      if (mk >= 0xc0 && mk <= 0xcf && mk !== 0xc4 && mk !== 0xc8 && mk !== 0xcc) return { w: buf.readUInt16BE(i + 7), h: buf.readUInt16BE(i + 5), vector: false };
      i += 2 + buf.readUInt16BE(i + 2);
    }
    return null;
  }
  if (mime === "image/svg+xml") {
    const s = buf.toString("utf8");
    const vb = /viewBox\s*=\s*"([^"]+)"/i.exec(s);
    if (vb) {
      const p = vb[1].trim().split(/[\s,]+/).map(Number);
      if (p.length === 4 && p.every(Number.isFinite)) return { w: p[2], h: p[3], vector: true };
    }
    const wm = /\bwidth\s*=\s*"([\d.]+)/i.exec(s), hm = /\bheight\s*=\s*"([\d.]+)/i.exec(s);
    if (wm && hm) return { w: Number(wm[1]), h: Number(hm[1]), vector: true };
    return null;
  }
  return null;
}

export function sanitizeSvg(raw, opts = {}) {
  const prefix = String(opts.prefix || "a");
  let s = String(raw || "");
  s = s.replace(/<\?xml[\s\S]*?\?>/gi, "").replace(/<!DOCTYPE[\s\S]*?>/gi, "");
  s = s.replace(/<!--[\s\S]*?-->/g, "");
  s = s.replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<script\b[^>]*\/>/gi, "");
  s = s.replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, "");
  s = s.replace(/<image\b[^>]*\/?>/gi, "");
  s = s.replace(/@import[^;]+;/gi, "");
  s = s.replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "");
  s = s.replace(/(href|xlink:href)\s*=\s*("|')\s*(?:https?:|\/\/|javascript:|data:)[^"']*\2/gi, "");
  s = s.replace(/url\(\s*['"]?\s*(?:https?:|\/\/|javascript:)[^)]*\)/gi, "none");
  let vw, vh;
  const vb = /viewBox\s*=\s*"([^"]+)"/i.exec(s);
  if (vb) {
    const p = vb[1].trim().split(/[\s,]+/).map(Number);
    if (p.length === 4 && p.every(Number.isFinite)) { vw = p[2]; vh = p[3]; }
  } else {
    const wm = /\bwidth\s*=\s*"([\d.]+)(?:px)?"/i.exec(s), hm = /\bheight\s*=\s*"([\d.]+)(?:px)?"/i.exec(s);
    if (wm && hm) {
      vw = Number(wm[1]); vh = Number(hm[1]);
      s = s.replace(/<svg\b/i, `<svg viewBox="0 0 ${vw} ${vh}"`);
    }
  }
  if (vw && vh) {
    s = s.replace(/<svg\b([^>]*)>/i, (m, attrs) => {
      const a = attrs.replace(/\swidth\s*=\s*"[^"]*"/i, "").replace(/\sheight\s*=\s*"[^"]*"/i, "");
      return `<svg${a} width="${vw}" height="${vh}">`;
    });
  }
  if (!/\sxmlns\s*=/.test(s)) s = s.replace(/<svg\b/i, `<svg xmlns="http://www.w3.org/2000/svg"`);
  const ids = [...new Set([...s.matchAll(/\bid\s*=\s*"([^"]+)"/g)].map((m) => m[1]))];
  for (const id of ids) {
    const esc = id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    s = s.replace(new RegExp(`\\bid\\s*=\\s*"${esc}"`, "g"), `id="${prefix}_${id}"`);
    s = s.replace(new RegExp(`url\\(#${esc}\\)`, "g"), `url(#${prefix}_${id})`);
    s = s.replace(new RegExp(`(href\\s*=\\s*")#${esc}(")`, "g"), `$1#${prefix}_${id}$2`);
  }
  if (opts.recolor) {
    s = s.replace(/currentColor/gi, opts.recolor);
    s = s.replace(/\bfill\s*=\s*"(?!none"|url\()[^"]*"/gi, `fill="${opts.recolor}"`);
  }
  return s.trim();
}

function pythonExe(root) {
  if (process.env.SEMAGRAM_PYTHON) return process.env.SEMAGRAM_PYTHON;
  const venv = path.join(root, ".venv", "Scripts", "python.exe");
  return fs.existsSync(venv) ? venv : "python";
}

function runPythonProvider(slot, ctx) {
  const w = Math.max(16, Math.round(slot.genw || slot.display.w * 2));
  const h = Math.max(16, Math.round(slot.genh || slot.display.h * 2));
  const tmp = path.join(ctx.cacheDir, `.tmp_${slot.id}_${process.pid}.png`);
  fs.mkdirSync(ctx.cacheDir, { recursive: true });
  const args = [path.join(ctx.root, "scripts", "asset_gen.py"), "--kind", slot.kind, "--seed", String(slot.seed), "--width", String(w), "--height", String(h), "--colors", slot.colors, "--out", tmp];
  const r = spawnSync(pythonExe(ctx.root), args, { cwd: ctx.root, encoding: "utf8", timeout: 120000 });
  if (r.status !== 0 || !fs.existsSync(tmp)) {
    if (fs.existsSync(tmp)) fs.rmSync(tmp, { force: true });
    throw new Error(`python provider failed for ${slot.id}: ${String(r.stderr || r.stdout || "no output").trim().slice(0, 300)}`);
  }
  const buf = fs.readFileSync(tmp);
  fs.rmSync(tmp, { force: true });
  const nat = naturalSizeOfBuffer(buf, "image/png");
  if (!nat) throw new Error(`python provider produced an unreadable PNG for ${slot.id}`);
  return {
    buffer: buf, ext: "png", mime: "image/png", width: nat.w, height: nat.h,
    entry: {
      id: slot.id, semantic: slot.semantic, provider: "python",
      query_or_prompt: `python:${slot.kind} seed=${slot.seed} ${w}x${h}`,
      source_url: null, seed: slot.seed, license: slot.license || "generated",
      width: nat.w, height: nat.h, sha256: sha256Hex(buf), is_synthetic: true,
    },
  };
}

function imageGenPrompt(slot) {
  const base = String(slot.prompt || "").replace(/\s+/g, " ").trim();
  const suffix = "no text, no labels, clean academic figure style";
  return /no text/i.test(base) && /no labels/i.test(base) ? base : `${base}, ${suffix}`;
}

async function runImageGenProvider(slot, ctx) {
  const prompt = imageGenPrompt(slot);
  const w = Math.max(16, Math.round(slot.genw || slot.display.w * 2));
  const h = Math.max(16, Math.round(slot.genh || slot.display.h * 2));
  fs.mkdirSync(ctx.cacheDir, { recursive: true });
  const tmp = path.join(ctx.cacheDir, `.tmp_${slot.id}_${process.pid}.png`);
  const cmd = process.env.SEMAGRAM_IMAGEGEN_CMD;
  const url = process.env.SEMAGRAM_IMAGEGEN_URL;
  if (cmd) {
    const r = spawnSync(cmd, {
      shell: true, cwd: ctx.root, encoding: "utf8", timeout: 300000,
      env: {
        ...process.env,
        SEMAGRAM_IMAGEGEN_PROMPT: prompt, SEMAGRAM_IMAGEGEN_SEED: String(slot.seed),
        SEMAGRAM_IMAGEGEN_OUT: tmp, SEMAGRAM_IMAGEGEN_WIDTH: String(w), SEMAGRAM_IMAGEGEN_HEIGHT: String(h),
      },
    });
    if (r.status !== 0 || !fs.existsSync(tmp)) {
      if (fs.existsSync(tmp)) fs.rmSync(tmp, { force: true });
      throw new Error(`imagegen provider command failed for ${slot.id}: ${String(r.stderr || r.stdout || "no output").trim().slice(0, 300)}`);
    }
  } else if (url) {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", ...(process.env.SEMAGRAM_IMAGEGEN_KEY ? { authorization: `Bearer ${process.env.SEMAGRAM_IMAGEGEN_KEY}` } : {}) },
      body: JSON.stringify({ prompt, seed: slot.seed, width: w, height: h, n: 1, response_format: "b64_json" }),
    });
    if (!res.ok) throw new Error(`imagegen provider HTTP ${res.status} for ${slot.id}`);
    const data = await res.json();
    const item = (data.data && data.data[0]) || {};
    let buf;
    if (item.b64_json) buf = Buffer.from(item.b64_json, "base64");
    else if (item.url) buf = Buffer.from(await (await fetch(item.url)).arrayBuffer());
    else throw new Error(`imagegen provider returned no image for ${slot.id}`);
    fs.writeFileSync(tmp, buf);
  } else {
    throw new Error("imagegen provider not configured: set SEMAGRAM_IMAGEGEN_CMD or SEMAGRAM_IMAGEGEN_URL, or pre-seed assets/cache/manifest.json");
  }
  const buf = fs.readFileSync(tmp);
  fs.rmSync(tmp, { force: true });
  const nat = naturalSizeOfBuffer(buf, "image/png");
  if (!nat) throw new Error(`imagegen provider produced an unreadable PNG for ${slot.id}`);
  if (nat.w < slot.display.w * 2 || nat.h < slot.display.h * 2) {
    throw new Error(`imagegen output ${nat.w}x${nat.h} is below 2x the display size ${slot.display.w * 2}x${slot.display.h * 2} for ${slot.id}`);
  }
  return {
    buffer: buf, ext: "png", mime: "image/png", width: nat.w, height: nat.h,
    entry: {
      id: slot.id, semantic: slot.semantic, provider: "imagegen", query_or_prompt: prompt,
      source_url: null, seed: slot.seed, license: slot.license || "generated",
      width: nat.w, height: nat.h, sha256: sha256Hex(buf), is_synthetic: true,
    },
  };
}

function registryUrl(query) {
  const q = String(query || "").trim();
  let m;
  if ((m = /^iconify:([a-z0-9-]+):([a-z0-9-]+)$/i.exec(q))) {
    return { url: `https://api.iconify.design/${m[1]}/${m[2]}.svg`, license: REGISTRY_LICENSE[m[1].toLowerCase()] || "see source" };
  }
  if ((m = /^simpleicons:([a-z0-9-]+)$/i.exec(q))) {
    return { url: `https://cdn.jsdelivr.net/npm/simple-icons@13/icons/${m[1]}.svg`, license: REGISTRY_LICENSE.simpleicons };
  }
  if ((m = /^undraw:([a-z0-9-]+)$/i.exec(q))) {
    return { url: `https://undraw.co/api/illustrations/${m[1]}`, license: REGISTRY_LICENSE.undraw };
  }
  throw new Error(`unsupported registry query "${q}" (expected iconify:<set>:<name>, simpleicons:<slug> or undraw:<slug>)`);
}

export function rasterizeSvg(svgText, opts = {}) {
  const w = Math.max(16, Math.round(opts.width || 128));
  const h = Math.max(16, Math.round(opts.height || 128));
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "semagram-raster-"));
  const svgFile = path.join(tmpDir, "in.svg");
  const pngFile = path.join(tmpDir, "out.png");
  fs.writeFileSync(svgFile, svgText);
  const bin = process.env.SEMAGRAM_RASTERIZER || "inkscape";
  const r = spawnSync(bin, [svgFile, "--export-filename=" + pngFile, "--export-width=" + w, "--export-height=" + h], { encoding: "utf8", timeout: 120000 });
  const ok = r.status === 0 && fs.existsSync(pngFile);
  const buf = ok ? fs.readFileSync(pngFile) : null;
  fs.rmSync(tmpDir, { recursive: true, force: true });
  if (!buf) return null;
  const nat = naturalSizeOfBuffer(buf, "image/png");
  return nat ? { buffer: buf, width: nat.w, height: nat.h } : null;
}

async function runRegistryProvider(slot, ctx) {
  const { url, license } = registryUrl(slot.query);
  const res = await fetch(url, { headers: { "user-agent": "semagram-asset-backfill/1.0" } });
  if (!res.ok) throw new Error(`registry provider HTTP ${res.status} for ${slot.id} (${url})`);
  const raw = await res.text();
  const prefix = "a" + sha256Hex(Buffer.from(raw)).slice(0, 8);
  const clean = sanitizeSvg(raw, { prefix, recolor: slot.color });
  const svgBuf = Buffer.from(clean, "utf8");
  const nat = naturalSizeOfBuffer(svgBuf, "image/svg+xml");
  if (!nat) throw new Error(`registry provider produced an SVG without viewBox/width for ${slot.id}`);
  const base = {
    id: slot.id, semantic: slot.semantic, provider: "registry", query_or_prompt: slot.query,
    source_url: url, seed: null, license: slot.license || license, is_synthetic: false, source_format: "svg",
  };
  // The engine's PPTX export embeds raster media only, so a fetched vector icon is sanitized
  // first and then rasterized at >=4x its display size (or genw/genh). Without a rasterizer the
  // sanitized SVG is cached as-is (SVG output still renders it; PPTX export reports the gap).
  const scale = Math.max((slot.genw || Math.max(128, slot.display.w * 4)) / nat.w, (slot.genh || Math.max(128, slot.display.h * 4)) / nat.h);
  const rw = Math.max(16, Math.round(nat.w * scale));
  const rh = Math.max(16, Math.round(nat.h * scale));
  const raster = rasterizeSvg(clean, { width: rw, height: rh });
  if (raster) {
    return {
      buffer: raster.buffer, ext: "png", mime: "image/png", width: raster.width, height: raster.height,
      entry: { ...base, width: raster.width, height: raster.height, sha256: sha256Hex(raster.buffer), rasterized: true },
    };
  }
  return {
    buffer: svgBuf, ext: "svg", mime: "image/svg+xml", width: nat.w, height: nat.h,
    entry: { ...base, width: nat.w, height: nat.h, sha256: sha256Hex(svgBuf), rasterized: false },
  };
}

export function cacheMissMessage(id, semantic) {
  return `cache miss for id="${id}" (semantic=${semantic}); offline-only mode never fetches — run \`node bin/asset-backfill.mjs backfill <file.sema> --online\` first`;
}

function entryFile(entry, ctx) {
  if (entry.file) return path.resolve(ctx.root, entry.file);
  const ext = MIME_EXT[entry.mime] || "png";
  return path.join(ctx.cacheDir, `${entry.sha256}.${ext}`);
}

function resolveExisting(slot, entry, ctx) {
  if (!entry) return null;
  const file = entryFile(entry, ctx);
  if (!fs.existsSync(file)) return null;
  const buf = fs.readFileSync(file);
  if (sha256Hex(buf) !== entry.sha256) return null;
  return { file, buf };
}

export async function backfillSema(semaPath, opts = {}) {
  const root = path.resolve(opts.root || ROOT);
  const { cacheDir, manifestFile } = cachePaths(opts);
  const ctx = { root, cacheDir, manifestFile };
  const manifest = readManifest(manifestFile);
  const slots = planAssets(semaPath);
  const lines = fs.readFileSync(semaPath, "utf8").split(/\r?\n/);
  const misses = [];
  const resolved = [];
  let changed = false;
  for (const slot of slots) {
    let entry = manifest.entries.find((e) => e.id === slot.id);
    let hit = resolveExisting(slot, entry, ctx);
    if (!hit) {
      if (!opts.online) {
        misses.push({ id: slot.id, semantic: slot.semantic, provider: slot.provider, message: cacheMissMessage(slot.id, slot.semantic) });
        continue;
      }
      const out = slot.provider === "python" ? runPythonProvider(slot, ctx)
        : slot.provider === "imagegen" ? await runImageGenProvider(slot, ctx)
        : await runRegistryProvider(slot, ctx);
      const ext = out.ext;
      const file = path.join(cacheDir, `${out.entry.sha256}.${ext}`);
      fs.mkdirSync(cacheDir, { recursive: true });
      fs.writeFileSync(file, out.buffer);
      const rel = path.relative(root, file).split(path.sep).join("/");
      out.entry.file = rel.startsWith("..") || path.isAbsolute(rel) ? file.split(path.sep).join("/") : rel;
      out.entry.mime = out.mime;
      manifest.entries = manifest.entries.filter((e) => e.id !== slot.id);
      manifest.entries.push(out.entry);
      writeManifest(manifest, manifestFile);
      entry = out.entry;
      hit = { file, buf: out.buffer };
    }
    const rel = path.relative(root, hit.file).split(path.sep).join("/");
    const src = rel.startsWith("..") || path.isAbsolute(rel) ? hit.file.split(path.sep).join("/") : rel;
    const line = lines[slot.lineIndex];
    const patched = /\bsrc="[^"]*"/.test(line)
      ? line.replace(/\bsrc="[^"]*"/, `src="${src}"`)
      : `${line.replace(/\s+$/, "")} src="${src}"`;
    if (patched !== line) { lines[slot.lineIndex] = patched; changed = true; }
    resolved.push({ id: slot.id, semantic: slot.semantic, provider: slot.provider, outputSemantic: slot.outputSemantic, src, sha256: entry.sha256 });
  }
  const text = lines.join("\n");
  const outFile = opts.out ? path.resolve(opts.out) : semaPath;
  if (changed || opts.out) fs.writeFileSync(outFile, text);
  return { ok: misses.length === 0, outFile, changed, slots: resolved, misses };
}

export function verifyManifest(opts = {}) {
  const root = path.resolve(opts.root || ROOT);
  const { cacheDir, manifestFile } = cachePaths(opts);
  const ctx = { root, cacheDir, manifestFile };
  const manifest = readManifest(manifestFile);
  const errors = [];
  for (const entry of manifest.entries) {
    for (const field of REQUIRED_FIELDS) {
      if (!Object.prototype.hasOwnProperty.call(entry, field)) errors.push(`${entry.id || "?"}: missing field "${field}"`);
    }
    const file = entryFile(entry, ctx);
    if (!fs.existsSync(file)) { errors.push(`${entry.id}: cache file missing (${path.relative(root, file)})`); continue; }
    const buf = fs.readFileSync(file);
    const sha = sha256Hex(buf);
    if (sha !== entry.sha256) errors.push(`${entry.id}: sha256 mismatch (manifest ${String(entry.sha256).slice(0, 12)}…, file ${sha.slice(0, 12)}…)`);
    const mime = entry.mime || EXT_MIME[path.extname(file).slice(1).toLowerCase()] || "image/png";
    const nat = naturalSizeOfBuffer(buf, mime);
    if (!nat) errors.push(`${entry.id}: unreadable image (${mime})`);
    else if (nat.w !== entry.width || nat.h !== entry.height) errors.push(`${entry.id}: dimensions ${nat.w}x${nat.h} != manifest ${entry.width}x${entry.height}`);
  }
  return { ok: errors.length === 0, count: manifest.entries.length, errors, manifestFile };
}

export function listManifest(opts = {}) {
  const { manifestFile } = cachePaths(opts);
  return readManifest(manifestFile).entries;
}

async function main() {
  const argv = process.argv.slice(2);
  const cmd = argv[0];
  const flags = {};
  const pos = [];
  for (let i = 1; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--online") flags.online = true;
    else if (a === "--json") flags.json = true;
    else if (a === "--out") flags.out = argv[++i];
    else if (a === "--cache-dir") flags.cacheDir = argv[++i];
    else if (a === "--manifest") flags.manifestFile = argv[++i];
    else pos.push(a);
  }
  if (!cmd || cmd === "help" || cmd === "--help") {
    console.log("Usage: asset-backfill <plan|backfill|verify|list> [file.sema] [--online] [--out file] [--json] [--cache-dir dir] [--manifest file]");
    process.exit(cmd ? 0 : 1);
  }
  if (cmd === "plan") {
    if (!pos[0]) { console.error("plan needs a .sema file"); process.exit(1); }
    const slots = planAssets(pos[0]);
    if (flags.json) console.log(JSON.stringify(slots, null, 2));
    else for (const s of slots) console.log(`${s.id}\t${s.semantic}\t-> ${s.provider} (${s.outputSemantic})\t${s.kind || s.query || s.prompt}`);
    process.exit(0);
  }
  if (cmd === "backfill") {
    if (!pos[0]) { console.error("backfill needs a .sema file"); process.exit(1); }
    const res = await backfillSema(pos[0], { online: !!flags.online, out: flags.out, cacheDir: flags.cacheDir, manifestFile: flags.manifestFile });
    if (flags.json) console.log(JSON.stringify(res, null, 2));
    else {
      for (const s of res.slots) console.log(`ok ${s.id} -> ${s.src}`);
      for (const m of res.misses) console.error(`MISS ${m.message}`);
    }
    process.exit(res.ok ? 0 : 1);
  }
  if (cmd === "verify") {
    const res = verifyManifest({ cacheDir: flags.cacheDir, manifestFile: flags.manifestFile });
    if (flags.json) console.log(JSON.stringify(res, null, 2));
    else {
      console.log(`manifest: ${res.count} assets, ${res.ok ? "ok" : `${res.errors.length} error(s)`}`);
      for (const e of res.errors) console.error(`ERROR ${e}`);
    }
    process.exit(res.ok ? 0 : 1);
  }
  if (cmd === "list") {
    const entries = listManifest({ cacheDir: flags.cacheDir, manifestFile: flags.manifestFile });
    if (flags.json) console.log(JSON.stringify(entries, null, 2));
    else for (const e of entries) console.log(`${e.id}\t${e.semantic}\t${e.provider}\t${e.width}x${e.height}\t${e.is_synthetic ? "synthetic" : "retrieved"}\t${e.sha256.slice(0, 12)}`);
    process.exit(0);
  }
  console.error(`unknown command "${cmd}"`);
  process.exit(1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(String(e && e.message || e)); process.exit(1); });
}
