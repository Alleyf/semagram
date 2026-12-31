#!/usr/bin/env node
// Round 47 scene-example asset picker.
// Papers illustrate their mechanism with a concrete scene/sample (a kitchen, a robot arm, a street,
// a panorama). The vector icon library covers documents / clocks / flasks, but a scene example is a
// real photograph: it has to come from a licensed source and carry provenance. This tool keeps a
// local scene library in `assets/cache/manifest.json` (semantic=photo_sample, provider=wikimedia-commons)
// and can search Wikimedia Commons for a semantically matching, freely licensed photo, download it
// into the cache and record its attribution.
//
// Usage:
//   node bin/scenepick.mjs list [--json]
//   node bin/scenepick.mjs search --query "kitchen interior" [--k 5] [--json]
//   node bin/scenepick.mjs fetch --query "kitchen interior" [--k 3] [--width 1000] [--tags "kitchen,indoor"] [--json]
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { cachePaths, readManifest, writeManifest } from "./asset-backfill.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, "..");
const UA = "SemagramSceneBot/0.1 (https://github.com/Alleyf/semagram; figure tooling)";
const ALLOWED_LICENSE = /^(cc0|public domain|pd|cc[ -]by(-sa)?[ -]?\d(\.\d)?|cc[ -]by(-sa)?)$/i;
const REJECT_LICENSE = /\b(nc|nd|non-?commercial|no-?deriv)\b/i;
const REJECT_TITLE = /(painting|drawing|engraving|woodcut|lithograph|etching|poster|stamp|coat[_ ]of[_ ]arms|logo|icon|diagram|map|chart|graph|sketch|illustration|cartoon|portrait|sculpture|manuscript|book|cover|screenshot|flag|fresco|mosaic|mural|statue|banknote|coin|seal|walters|museum|gallery|palace|castle|church|cathedral|abbey|manor|chateau|château|art project|1[5-9]\d\d)\b/i;
const SCENE_SEMANTICS = new Set(["photo_sample", "teaser_sample"]);

export function sceneEntries(manifest) {
  return manifest.entries.filter((e) => SCENE_SEMANTICS.has(e.semantic) || e.provider === "wikimedia-commons");
}

const tokens = (s) => String(s || "").toLowerCase().split(/[^a-z0-9]+/).filter((t) => t.length >= 2);

export function scoreScene(entry, query) {
  const q = tokens(query);
  if (!q.length) return 0;
  const hay = new Set([...tokens(entry.title), ...tokens(entry.id), ...(entry.tags || []).flatMap(tokens), ...tokens(entry.query_or_prompt)]);
  let hit = 0;
  for (const t of q) if (hay.has(t)) hit++;
  return hit / q.length;
}

export function searchScenes(manifest, query, k = 5) {
  return sceneEntries(manifest)
    .map((e) => ({ ...e, score: Number(scoreScene(e, query).toFixed(3)) }))
    .filter((e) => e.score > 0)
    .sort((a, b) => b.score - a.score || String(a.id).localeCompare(String(b.id)))
    .slice(0, k);
}

export function creditLine(entry) {
  const author = String(entry.author || "").replace(/\s+/g, " ").trim() || "Wikimedia Commons";
  const lic = String(entry.license || "").trim() || "CC";
  return `${author} / ${lic} (Wikimedia Commons)`;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function commonsJson(params, tries = 4) {
  const url = "https://commons.wikimedia.org/w/api.php?" + new URLSearchParams({ format: "json", ...params }).toString();
  for (let i = 0; i < tries; i++) {
    const res = await fetch(url, { headers: { "User-Agent": UA, "Accept": "application/json" } });
    if (res.status === 429) { await sleep(4000 * (i + 1)); continue; }
    if (!res.ok) throw new Error(`commons HTTP ${res.status}`);
    const data = await res.json();
    if (data && data.error && /too-busy/i.test(String(data.error.code || ""))) { await sleep(600 * (i + 1)); continue; }
    if (data && data.error) throw new Error(`commons error: ${data.error.code || "unknown"}`);
    return data;
  }
  throw new Error("commons search is busy; try again in a minute");
}

export async function fetchCommonsScenes(query, opts = {}) {
  const k = Math.max(1, Number(opts.k || 3));
  const width = Math.max(400, Number(opts.width || 1000));
  let titles = [];
  if (opts.titles && opts.titles.length) {
    titles = opts.titles.filter((t) => !REJECT_TITLE.test(t));
  } else {
    const seen = new Set();
    for (const q of [`${query} filemime:image/jpeg incategory:"Quality images"`, `${query} filemime:image/jpeg`]) {
      let search;
      try { search = await commonsJson({ action: "query", list: "search", srsearch: q, srnamespace: "6", srlimit: String(Math.min(40, k * 6)) }); } catch { continue; }
      for (const s of search.query?.search || []) {
        if (!REJECT_TITLE.test(s.title)) seen.add(s.title);
        if (seen.size >= k * 3) break;
      }
      if (seen.size >= k) break;
      await sleep(1200);
    }
    titles = [...seen];
  }
  if (!titles.length) return [];
  const info = await commonsJson({ action: "query", titles: titles.join("|"), prop: "imageinfo", iiprop: "url|extmetadata|size|mime", iiurlwidth: String(width) });
  const pages = Object.values(info.query?.pages || {});
  const out = [];
  for (const p of pages) {
    const ii = (p.imageinfo || [])[0];
    if (!ii) continue;
    const em = ii.extmetadata || {};
    const lic = String(em.LicenseShortName?.value || "").trim();
    if (!lic || !ALLOWED_LICENSE.test(lic) || REJECT_LICENSE.test(lic)) continue;
    if (!/^image\/(jpeg|png)$/.test(String(ii.mime || ""))) continue;
    if ((ii.width || 0) < 800 || (ii.height || 0) < 500) continue;
    out.push({
      title: p.title,
      thumburl: ii.thumburl || ii.url,
      page_url: ii.descriptionurl || `https://commons.wikimedia.org/wiki/${encodeURIComponent(p.title)}`,
      license: lic,
      author: String(em.Artist?.value || "").replace(/<[^>]+>/g, "").trim(),
      width: ii.thumbwidth || ii.width,
      height: ii.thumbheight || ii.height,
    });
    if (out.length >= k) break;
  }
  return out;
}

const slugOf = (title) => String(title).replace(/^File:/, "").replace(/\.[a-z0-9]+$/i, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 48) || "scene";

export async function ingestCommons(query, opts = {}) {
  const { cacheDir, manifestFile } = cachePaths(opts);
  const manifest = readManifest(manifestFile);
  const tags = String(opts.tags || query).split(/[,\s]+/).map((s) => s.trim().toLowerCase()).filter(Boolean);
  const found = await fetchCommonsScenes(query, opts);
  const added = [];
  for (const c of found) {
    const res = await fetch(c.thumburl, { headers: { "User-Agent": UA } });
    if (!res.ok) continue;
    const buf = Buffer.from(await res.arrayBuffer());
    const sha = crypto.createHash("sha256").update(buf).digest("hex");
    const existing = manifest.entries.find((e) => e.sha256 === sha);
    if (existing) { added.push({ ...existing, reused: true, credit: creditLine(existing) }); continue; }
    const ext = /png/i.test(c.thumburl) ? "png" : "jpg";
    const file = path.join(cacheDir, `${sha}.${ext}`);
    fs.writeFileSync(file, buf);
    let baseId = `scene_${slugOf(c.title)}`;
    let id = baseId;
    for (let n = 2; manifest.entries.some((e) => e.id === id); n++) id = `${baseId}_${n}`;
    const entry = {
      id,
      semantic: "photo_sample",
      provider: "wikimedia-commons",
      query_or_prompt: `commons:${query} -> ${c.title}`,
      source_url: c.page_url,
      file_url: c.thumburl,
      seed: null,
      license: c.license,
      author: c.author,
      title: c.title.replace(/^File:/, ""),
      tags,
      width: c.width,
      height: c.height,
      sha256: sha,
      is_synthetic: false,
      mime: ext === "png" ? "image/png" : "image/jpeg",
      source_format: ext,
    };
    manifest.entries.push(entry);
    added.push({ ...entry, credit: creditLine(entry) });
  }
  writeManifest(manifest, manifestFile);
  return added;
}

function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith("--")) out[key] = true;
      else { out[key] = next; i++; }
    } else out._.push(a);
  }
  return out;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const args = parseArgs(process.argv.slice(2));
  const cmd = args._[0];
  const { cacheDir, manifestFile } = cachePaths({ cacheDir: args["cache-dir"], manifestFile: args.manifest });
  const json = !!args.json;
  try {
    if (cmd === "list") {
      const manifest = readManifest(manifestFile);
      const rows = sceneEntries(manifest).map((e) => ({ id: e.id, file: `${path.relative(ROOT, cacheDir).replace(/\\/g, "/")}/${e.sha256}.${e.source_format || "jpg"}`, sha256: e.sha256, title: e.title, tags: e.tags || [], license: e.license, author: e.author, source_url: e.source_url, width: e.width, height: e.height, credit: creditLine(e) }));
      if (json) console.log(JSON.stringify({ count: rows.length, scenes: rows }, null, 2));
      else {
        console.log(`Scene library: ${rows.length} entries (${path.relative(ROOT, manifestFile)})\n`);
        for (const r of rows) console.log(`- ${r.id}  ${r.width}x${r.height}  ${r.license}\n    title: ${r.title}\n    tags:  ${(r.tags || []).join(", ")}\n    file:  ${r.file}\n    credit: ${r.credit}`);
      }
    } else if (cmd === "search") {
      const q = String(args.query || "");
      if (!q) throw new Error("search needs --query \"...\"");
      const manifest = readManifest(manifestFile);
      const hits = searchScenes(manifest, q, Number(args.k || 5));
      if (json) console.log(JSON.stringify({ query: q, hits: hits.map((h) => ({ ...h, file: `assets/cache/${h.sha256}.${h.source_format || "jpg"}`, credit: creditLine(h) })) }, null, 2));
      else if (!hits.length) console.log(`No local scene matches "${q}". Run: node bin/scenepick.mjs fetch --query "${q}" --k 3`);
      else for (const h of hits) console.log(`${h.score.toFixed(2)}  ${h.id}  ${h.width}x${h.height}  ${h.license}\n    ${h.title}\n    file: assets/cache/${h.sha256}.${h.source_format || "jpg"}\n    credit: ${creditLine(h)}`);
    } else if (cmd === "fetch") {
      const q = String(args.query || "");
      if (!q && !args.titles) throw new Error("fetch needs --query \"...\" or --titles \"File:A.jpg|File:B.jpg\"");
      const titleList = args.titles ? String(args.titles).split("|").map((t) => t.trim()).filter(Boolean) : null;
      const added = await ingestCommons(q || (titleList ? titleList.join(" ") : ""), { k: Number(args.k || 3), width: Number(args.width || 1000), tags: args.tags || q, titles: titleList, cacheDir, manifestFile });
      if (json) console.log(JSON.stringify({ query: q, added }, null, 2));
      else if (!added.length) console.log(`No freely licensed photo found for "${q}"`);
      else for (const a of added) console.log(`${a.reused ? "reused" : "added"}  ${a.id}  ${a.width}x${a.height}  ${a.license}\n    ${a.title}\n    file: assets/cache/${a.sha256}.${a.source_format || "jpg"}\n    credit: ${a.credit}`);
    } else {
      console.error("usage: node bin/scenepick.mjs list [--json] | search --query \"...\" [--k 5] [--json] | fetch --query \"...\" [--k 3] [--width 1000] [--tags \"a,b\"] [--json]");
      process.exitCode = 1;
    }
  } catch (e) {
    console.error(String(e.message || e));
    process.exitCode = 1;
  }
}
