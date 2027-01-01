#!/usr/bin/env node
// Round 47/49 scene-example asset picker.
// Papers illustrate their mechanism with a concrete scene/sample (a kitchen, a robot arm, a street,
// a panorama). The vector icon library covers documents / clocks / flasks, but a scene example is a
// real photograph: it has to come from a licensed source and carry provenance. This tool keeps a
// local scene library in `assets/cache/manifest.json` (semantic=photo_sample, provider=wikimedia-commons).
//
// Round 49 adds the self-expanding loop (RSI): `ensure` answers a scene query from the local library
// when an entry covers the query's content words tightly, and otherwise searches Wikimedia Commons,
// keeps only candidates whose title covers the query, downloads them into the cache, tags them and
// records the acquisition — so the next identical query is a local hit. `stats` reports taxonomy
// coverage and the remaining gaps, `grow` fills them in one batch.
//
// Usage:
//   node bin/scenepick.mjs list [--json]
//   node bin/scenepick.mjs search --query "kitchen interior" [--k 5] [--json]
//   node bin/scenepick.mjs ensure --query "greenhouse interior" [--min-score 1] [--k 1] [--offline] [--json]
//   node bin/scenepick.mjs stats [--json]
//   node bin/scenepick.mjs grow [--taxonomy | --queries "a|b|c"] [--max 40] [--dry-run] [--json]
//   node bin/scenepick.mjs fetch --query "kitchen interior" [--k 3] [--width 500] [--tags "kitchen,indoor"] [--json]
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
const REJECT_TITLE = /(painting|drawing|engraving|woodcut|lithograph|etching|poster|stamp|coat[_ ]of[_ ]arms|logo|icon|diagram|map|chart|graph|sketch|illustration|cartoon|portrait|sculpture|manuscript|book|cover|screenshot|flag|fresco|mosaic|mural|statue|banknote|coin|seal|walters|museum|gallery|palace|castle|church|cathedral|abbey|manor|chateau|château|art project|billboard|plaque|notice|traffic[_ ]sign|road[_ ]sign|highway[_ ]sign|post[_ ]office|doors?|signs?|1[5-9]\d\d|gross[_ ]pathology|pathology|specimens?|histolog\w*|micrographs?|biops(y|ies)|autops(y|ies)|radiograph\w*|x[_ -]?rays?|tomograph\w*|ultrasound|sonograph\w*|tissue[_ ]sections?|petri[_ ]dish\w*|cell[_ ]cultures?|electrophoresis|chromatograph\w*|western[_ ]blot|blots?|h[&]e[_ ]stains?|stained[_ ]tissue|whole[_ ]mount)\b/i;
const REJECT_CATEGORY = /(paintings?|oil on canvas|oil paintings?|watercolou?rs?|drawings?|engravings?|prints|etchings?|sculptures?|artworks?|illustrations?|diagrams?|maps|posters?|manuscripts?|illuminated|pathology|histology|specimens?|micrographs?|microscopy|radiology|x-ray|medical imaging|tissue sections?|biopsy)/i;
// Round 50: a title can cover every query word and still be a different kind of picture — a
// gross pathology specimen filed under "minimally invasive surgery" is not a surgery scene.
export const isRejectedSceneTitle = (title) => REJECT_TITLE.test(String(title || ""));
export const isRejectedSceneCategory = (cat) => REJECT_CATEGORY.test(String(cat || ""));
const SCENE_SEMANTICS = new Set(["photo_sample", "teaser_sample"]);
const STOPWORDS = new Set(["interior", "exterior", "view", "photo", "photograph", "scene", "image", "picture", "shot", "with", "the", "a", "an", "of", "in", "on", "at", "and", "or", "for", "from", "high", "resolution", "quality", "file", "jpeg", "jpg", "png", "wide", "angle", "close", "up", "top", "front"]);
// Wikimedia serves thumbnails in buckets (330 / 500 / 960); 500 keeps each cache file ~60–100 KB so
// a figure with several scene photos still fits the 1536 KB SVG ceiling. Actual dimensions are read
// back from the downloaded bytes, never trusted from the API.
const DEFAULT_SCENE_WIDTH = 500;

// Round 49: the scene taxonomy a method figure draws from. `query` is what we send to Commons,
// `tags` are the canonical tags an entry must carry so later queries hit it locally.
export const SCENE_TAXONOMY = [
  { id: "kitchen", category: "home", query: "kitchen interior", tags: ["kitchen", "indoor", "room"] },
  { id: "living_room", category: "home", query: "living room interior", tags: ["living room", "indoor", "room"] },
  { id: "bedroom", category: "home", query: "bedroom interior", tags: ["bedroom", "indoor", "room"] },
  { id: "bathroom", category: "home", query: "bathroom interior", tags: ["bathroom", "indoor", "room"] },
  { id: "dining_room", category: "home", query: "dining room", tags: ["dining room", "indoor", "room"] },
  { id: "hallway", category: "home", query: "hallway interior", tags: ["hallway", "indoor", "corridor"] },
  { id: "lobby", category: "home", query: "hotel lobby", tags: ["lobby", "indoor", "hotel"] },
  { id: "gym", category: "home", query: "gym interior", tags: ["gym", "indoor", "fitness"] },
  { id: "office", category: "work", query: "office desk", tags: ["office", "desk", "indoor"] },
  { id: "meeting_room", category: "work", query: "meeting room", tags: ["meeting", "room", "office"] },
  { id: "classroom", category: "work", query: "classroom interior", tags: ["classroom", "indoor", "school"] },
  { id: "library", category: "work", query: "library interior", tags: ["library", "indoor", "books"] },
  { id: "cafe", category: "work", query: "cafe interior", tags: ["cafe", "indoor", "coffee"] },
  { id: "restaurant", category: "work", query: "restaurant interior", tags: ["restaurant", "indoor", "dining"] },
  { id: "hospital", category: "science", query: "hospital ward", tags: ["hospital", "ward", "medical"] },
  { id: "laboratory", category: "science", query: "laboratory bench", tags: ["laboratory", "chemistry", "indoor"] },
  { id: "microscope", category: "science", query: "microscope", tags: ["microscope", "laboratory", "science"] },
  { id: "glassware", category: "science", query: "laboratory glassware", tags: ["laboratory", "glassware", "chemistry"] },
  { id: "surgery", category: "science", query: "operating room surgery", tags: ["surgery", "hospital", "medical"] },
  { id: "pharmacy", category: "science", query: "pharmacy shelves", tags: ["pharmacy", "indoor", "medicine"] },
  { id: "server_room", category: "work", query: "server racks data center", tags: ["server", "data center", "indoor"] },
  { id: "control_room", category: "work", query: "control room", tags: ["control", "room", "industrial"] },
  { id: "warehouse", category: "industry", query: "warehouse interior", tags: ["warehouse", "indoor", "storage"] },
  { id: "factory", category: "industry", query: "factory floor production line", tags: ["factory", "industrial", "production"] },
  { id: "assembly_line", category: "industry", query: "assembly line factory", tags: ["assembly", "industrial", "production"] },
  { id: "workshop", category: "industry", query: "workshop tools", tags: ["workshop", "indoor", "tools"] },
  { id: "construction", category: "industry", query: "construction site", tags: ["construction", "site", "outdoor"] },
  { id: "garage", category: "industry", query: "garage", tags: ["garage", "indoor", "car"] },
  { id: "engine_room", category: "industry", query: "engine room machinery", tags: ["engine room", "machinery", "industrial"] },
  { id: "power_plant", category: "industry", query: "power plant cooling tower", tags: ["power", "industrial", "energy"] },
  { id: "wind_farm", category: "industry", query: "wind turbines field", tags: ["wind", "turbine", "energy"] },
  { id: "solar_farm", category: "industry", query: "solar panels", tags: ["solar", "panels", "energy"] },
  { id: "refinery", category: "industry", query: "oil refinery plant", tags: ["refinery", "industrial", "plant"] },
  { id: "forklift", category: "industry", query: "forklift", tags: ["forklift", "warehouse", "industrial"] },
  { id: "street", category: "urban", query: "street view city", tags: ["street", "outdoor", "city"] },
  { id: "city_skyline", category: "urban", query: "city skyline", tags: ["city", "skyline", "outdoor"] },
  { id: "driving_road", category: "urban", query: "driving road view", tags: ["driving", "road", "autonomous"] },
  { id: "aerial_town", category: "urban", query: "aerial view town drone", tags: ["aerial", "drone", "outdoor"] },
  { id: "highway", category: "urban", query: "highway", tags: ["highway", "traffic", "outdoor"] },
  { id: "parking_lot", category: "urban", query: "parking lot cars", tags: ["parking", "outdoor", "cars"] },
  { id: "train_station", category: "urban", query: "train station platform", tags: ["train", "station", "transport"] },
  { id: "subway", category: "urban", query: "subway station platform", tags: ["subway", "station", "transport"] },
  { id: "airport", category: "urban", query: "airport terminal interior", tags: ["airport", "terminal", "transport"] },
  { id: "harbor", category: "urban", query: "harbor boats", tags: ["harbor", "boats", "outdoor"] },
  { id: "campus", category: "urban", query: "university campus building", tags: ["campus", "outdoor", "building"] },
  { id: "street_market", category: "urban", query: "street market stalls", tags: ["market", "street", "outdoor"] },
  { id: "night_street", category: "urban", query: "city street night", tags: ["night", "city", "street"] },
  { id: "rainy_street", category: "urban", query: "rainy day street", tags: ["rain", "street", "weather"] },
  { id: "snow_street", category: "urban", query: "snowy street winter", tags: ["snow", "winter", "street"] },
  { id: "tunnel", category: "urban", query: "road tunnel", tags: ["tunnel", "road", "transport"] },
  { id: "rooftop", category: "urban", query: "rooftop view city", tags: ["rooftop", "city", "outdoor"] },
  { id: "forest", category: "nature", query: "forest path", tags: ["forest", "outdoor", "nature"] },
  { id: "volcano", category: "nature", query: "volcano eruption", tags: ["volcano", "outdoor", "nature"] },
  { id: "lake", category: "nature", query: "lake landscape", tags: ["lake", "landscape", "outdoor"] },
  { id: "mountain", category: "nature", query: "mountain landscape", tags: ["mountain", "outdoor", "nature"] },
  { id: "beach", category: "nature", query: "beach coast", tags: ["beach", "coast", "outdoor"] },
  { id: "desert", category: "nature", query: "desert dunes", tags: ["desert", "outdoor", "sand"] },
  { id: "river", category: "nature", query: "river landscape", tags: ["river", "outdoor", "nature"] },
  { id: "waterfall", category: "nature", query: "waterfall forest", tags: ["waterfall", "outdoor", "nature"] },
  { id: "garden", category: "nature", query: "botanical garden", tags: ["garden", "outdoor", "plants"] },
  { id: "greenhouse", category: "nature", query: "greenhouse interior plants", tags: ["greenhouse", "plants", "indoor"] },
  { id: "farm_field", category: "nature", query: "farm field crops", tags: ["farm", "field", "agriculture"] },
  { id: "vineyard", category: "nature", query: "vineyard rows", tags: ["vineyard", "agriculture", "outdoor"] },
  { id: "playground", category: "urban", query: "playground park", tags: ["playground", "park", "outdoor"] },
  { id: "stadium", category: "urban", query: "stadium field", tags: ["stadium", "outdoor", "sports"] },
  { id: "coral_reef", category: "nature", query: "coral reef", tags: ["coral", "reef", "underwater"] },
  { id: "glacier", category: "nature", query: "glacier", tags: ["glacier", "ice", "nature"] },
  { id: "store", category: "retail", query: "store retail interior", tags: ["store", "retail", "indoor"] },
  { id: "supermarket", category: "retail", query: "supermarket aisle", tags: ["supermarket", "indoor", "aisle"] },
  { id: "bakery", category: "retail", query: "bakery", tags: ["bakery", "indoor", "food"] },
  { id: "clothing_store", category: "retail", query: "clothing store", tags: ["clothing", "store", "indoor"] },
  { id: "robot_arm", category: "robotics", query: "robot arm manipulation", tags: ["robot", "manipulation", "tabletop"] },
  { id: "robot_cell", category: "robotics", query: "robot cell manufacturing", tags: ["robot", "manufacturing", "industrial"] },
  { id: "mobile_robot", category: "robotics", query: "mobile robot", tags: ["robot", "mobile", "indoor"] },
  { id: "humanoid", category: "robotics", query: "humanoid robot", tags: ["humanoid", "robot", "embodied"] },
  { id: "drone", category: "robotics", query: "quadcopter", tags: ["quadcopter", "drone", "flying"] },
  { id: "autonomous_car", category: "robotics", query: "self-driving car", tags: ["autonomous", "car", "self-driving", "sensor"] },
  { id: "conveyor", category: "robotics", query: "conveyor belt", tags: ["conveyor", "industrial", "belt"] },
  { id: "gripper", category: "robotics", query: "robotic hand", tags: ["gripper", "robot", "hand", "manipulation"] },
  { id: "surgical_robot", category: "robotics", query: "robotic surgery", tags: ["robotic", "surgery", "robot", "medical"] },
  { id: "warehouse_robot", category: "robotics", query: "warehouse robot", tags: ["warehouse", "robot", "logistics"] },
  { id: "pano_park", category: "panorama", query: "park panorama", tags: ["panorama", "equirectangular", "outdoor", "park"] },
  { id: "pano_room", category: "panorama", query: "equirectangular panorama", tags: ["panorama", "equirectangular", "indoor"] },
  { id: "pano_street", category: "panorama", query: "street panorama", tags: ["panorama", "street", "equirectangular"] },
  { id: "pano_kitchen", category: "panorama", query: "kitchen panorama", tags: ["panorama", "kitchen", "equirectangular"] },
  { id: "pano_forest", category: "panorama", query: "forest panorama", tags: ["panorama", "forest", "equirectangular"] },
  { id: "pano_living_room", category: "panorama", query: "living room panorama", tags: ["panorama", "living room", "equirectangular"] },
  { id: "pano_office", category: "panorama", query: "office interior panorama", tags: ["panorama", "office", "equirectangular"] },
];

export function sceneEntries(manifest) {
  // Round 57: a synthetic render (is_synthetic) is a provenance-tracked bitmap, not a scene-library
  // photograph — it has no source url or license and must never be offered as a scene candidate.
  return manifest.entries.filter((e) => (SCENE_SEMANTICS.has(e.semantic) || e.provider === "wikimedia-commons") && e.is_synthetic !== true);
}

const tokens = (s) => String(s || "").toLowerCase().split(/[^a-z0-9]+/).filter((t) => t.length >= 2);

export function contentTokens(query) {
  const all = tokens(query);
  const kept = all.filter((t) => !STOPWORDS.has(t));
  return kept.length ? kept : all;
}

const stems = (s) => tokens(s).map((t) => (t.length > 4 && /ies$/.test(t) ? t.slice(0, -3) + "y" : t.length > 3 && /s$/.test(t) && !/ss$/.test(t) ? t.slice(0, -1) : t));
// Exact stem equality: prefix matching let "robotic hand" be satisfied by "robot arm handles", so a
// taxonomy slot only counts as covered when the entry actually names the thing.
const tokenHit = (want, have) => have.some((h) => h === want);

// Round 49: semantic fit of an entry against a query — the share of the query's content words that
// appear in the entry's tags, title or id. `fit.coverage === 1` means the entry names everything the
// query asked for (a tight match); anything less is only a loose neighbour.
export function semanticFit(entry, query) {
  const want = stems(contentTokens(query).join(" "));
  if (!want.length) return { coverage: 0, matched: [], missing: [] };
  const tagToks = stems((entry.tags || []).join(" "));
  const titleToks = [...stems(entry.title || ""), ...stems(entry.id || "")];
  const have = [...tagToks, ...titleToks];
  const matched = [], missing = [];
  for (const w of want) (tokenHit(w, have) ? matched : missing).push(w);
  return {
    coverage: Number((matched.length / want.length).toFixed(3)),
    tagHit: want.some((w) => tokenHit(w, tagToks)),
    matched,
    missing,
  };
}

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
    .map((e) => ({ ...e, score: Number(scoreScene(e, query).toFixed(3)), fit: semanticFit(e, query) }))
    .filter((e) => e.score > 0)
    .sort((a, b) => b.fit.coverage - a.fit.coverage || b.score - a.score || String(a.id).localeCompare(String(b.id)))
    .slice(0, k);
}

export function slotFor(query) {
  const q = new Set(stems(contentTokens(query).join(" ")));
  let best = null, bestOverlap = 0;
  for (const slot of SCENE_TAXONOMY) {
    const s = new Set(stems(contentTokens(slot.query).join(" ")));
    let overlap = 0;
    for (const t of q) if ([...s].some((x) => tokenHit(t, [x]))) overlap++;
    if (overlap > bestOverlap) { best = slot; bestOverlap = overlap; }
  }
  return best;
}

export function tagsForQuery(query) {
  const slot = slotFor(query);
  const base = slot && slot.tags ? slot.tags : [];
  const own = contentTokens(query);
  return [...new Set([...own, ...base].map((t) => String(t).toLowerCase().trim()).filter(Boolean))];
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
    const body = await res.text();
    if (/too many requests|too-busy/i.test(body.slice(0, 200))) { await sleep(4000 * (i + 1)); continue; }
    if (!res.ok) throw new Error(`commons HTTP ${res.status}`);
    let data;
    try { data = JSON.parse(body); } catch { await sleep(3000 * (i + 1)); continue; }
    if (data && data.error && /too-busy/i.test(String(data.error.code || ""))) { await sleep(600 * (i + 1)); continue; }
    if (data && data.error) throw new Error(`commons error: ${data.error.code || "unknown"}`);
    return data;
  }
  throw new Error("commons search is busy; try again in a minute");
}

// Candidate title must cover the query's content words (at least half of them, and never zero) so a
// search for "greenhouse interior" cannot sediment a random indoor photo.
export function titleCoverage(title, query) {
  const want = stems(contentTokens(query).join(" "));
  if (!want.length) return 0;
  const have = stems(title);
  return want.filter((w) => tokenHit(w, have)).length / want.length;
}

export async function fetchCommonsScenes(query, opts = {}) {
  const k = Math.max(1, Number(opts.k || 3));
  const width = Math.max(400, Number(opts.width || DEFAULT_SCENE_WIDTH));
  const minTitleFit = opts.minTitleFit !== undefined ? Number(opts.minTitleFit) : 1;
  let titles = [];
  if (opts.titles && opts.titles.length) {
    titles = opts.titles.filter((t) => !isRejectedSceneTitle(t));
  } else {
    const seen = new Set();
    for (const q of [`${query} filemime:image/jpeg incategory:"Quality images"`, `${query} filemime:image/jpeg`]) {
      let search;
      try { search = await commonsJson({ action: "query", list: "search", srsearch: q, srnamespace: "6", srlimit: String(Math.min(40, k * 6)) }); } catch { continue; }
      for (const s of search.query?.search || []) {
        if (isRejectedSceneTitle(s.title)) continue;
        if (titleCoverage(s.title.replace(/^File:/, ""), query) < minTitleFit) continue;
        seen.add(s.title);
        if (seen.size >= k * 3) break;
      }
      if (seen.size >= k) break;
      await sleep(1200);
    }
    titles = [...seen].sort((a, b) => titleCoverage(b.replace(/^File:/, ""), query) - titleCoverage(a.replace(/^File:/, ""), query));
  }
  if (!titles.length) return [];
  const info = await commonsJson({ action: "query", titles: titles.join("|"), prop: "imageinfo|categories", cllimit: "max", iiprop: "url|extmetadata|size|mime", iiurlwidth: String(width) });
  const pages = Object.values(info.query?.pages || {});
  const out = [];
  for (const p of pages) {
    const ii = (p.imageinfo || [])[0];
    if (!ii) continue;
    const em = ii.extmetadata || {};
    // A photograph of a painting or drawing carries a painterly category even when its title looks
    // like a scene ("Paris Street; Rainy Day"): drop anything filed under artworks.
    const cats = (p.categories || []).map((c) => String(c.title || ""));
    if (cats.some((c) => isRejectedSceneCategory(c))) continue;
    const lic = String(em.LicenseShortName?.value || "").trim();
    if (!lic || !ALLOWED_LICENSE.test(lic) || REJECT_LICENSE.test(lic)) continue;
    if (!/^image\/jpeg$/.test(String(ii.mime || ""))) continue;
    if ((ii.width || 0) < 800 || (ii.height || 0) < 500) continue;
    const title = p.title.replace(/^File:/, "");
    const fit = titleCoverage(title, query);
    if (fit < minTitleFit) continue;
    out.push({
      title: p.title,
      thumburl: ii.thumburl || ii.url,
      page_url: ii.descriptionurl || `https://commons.wikimedia.org/wiki/${encodeURIComponent(p.title)}`,
      license: lic,
      author: String(em.Artist?.value || "").replace(/<[^>]+>/g, "").trim(),
      width: ii.thumbwidth || ii.width,
      height: ii.thumbheight || ii.height,
      titleFit: Number(fit.toFixed(3)),
    });
    if (out.length >= k) break;
  }
  return out.sort((a, b) => b.titleFit - a.titleFit);
}

function naturalSize(buf) {
  if (buf.length > 24 && buf[0] === 0x89 && buf[1] === 0x50) return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20), ext: "png" };
  let i = 2;
  while (i + 9 < buf.length) {
    if (buf[i] !== 0xff) { i++; continue; }
    const mk = buf[i + 1];
    if (mk >= 0xc0 && mk <= 0xcf && mk !== 0xc4 && mk !== 0xc8 && mk !== 0xcc) return { w: buf.readUInt16BE(i + 7), h: buf.readUInt16BE(i + 5), ext: "jpg" };
    i += 2 + buf.readUInt16BE(i + 2);
  }
  return null;
}

const slugOf = (title) => String(title).replace(/^File:/, "").replace(/\.[a-z0-9]+$/i, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 48) || "scene";

export async function ingestCommons(query, opts = {}) {
  const { cacheDir, manifestFile } = cachePaths(opts);
  const manifest = readManifest(manifestFile);
  const tags = opts.tags ? String(opts.tags).split(/[,\s]+/).map((s) => s.trim().toLowerCase()).filter(Boolean) : tagsForQuery(query);
  const fetchOpts = { ...opts, width: opts.width || DEFAULT_SCENE_WIDTH };
  const found = typeof opts.fetchCommons === "function" ? await opts.fetchCommons(query, fetchOpts) : await fetchCommonsScenes(query, fetchOpts);
  const added = [];
  for (const c of found) {
    const res = await fetch(c.thumburl, { headers: { "User-Agent": UA } });
    if (!res.ok) continue;
    const buf = Buffer.from(await res.arrayBuffer());
    const nat = naturalSize(buf);
    if (!nat || nat.w < 64 || nat.h < 64) continue;
    const sha = crypto.createHash("sha256").update(buf).digest("hex");
    const existing = manifest.entries.find((e) => e.sha256 === sha);
    if (existing) { added.push({ ...existing, reused: true, credit: creditLine(existing) }); continue; }
    const ext = nat.ext;
    const file = path.join(cacheDir, `${sha}.${ext}`);
    fs.mkdirSync(cacheDir, { recursive: true });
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
      width: nat.w,
      height: nat.h,
      sha256: sha,
      is_synthetic: false,
      mime: ext === "png" ? "image/png" : "image/jpeg",
      source_format: ext,
    };
    if (opts.acquiredBy) {
      entry.acquired_by = opts.acquiredBy;
      entry.acquired_for = query;
      entry.acquired_at = opts.acquiredAt || new Date().toISOString().slice(0, 10);
    }
    manifest.entries.push(entry);
    added.push({ ...entry, credit: creditLine(entry) });
  }
  writeManifest(manifest, manifestFile);
  return added;
}

const logFile = (cacheDir) => path.join(cacheDir, "scenepick_log.jsonl");

function appendLog(cacheDir, record) {
  try {
    fs.mkdirSync(cacheDir, { recursive: true });
    fs.appendFileSync(logFile(cacheDir), JSON.stringify({ ts: new Date().toISOString(), ...record }) + "\n");
  } catch { /* logging must never break the picker */ }
}

const withFile = (entry) => ({ ...entry, file: `assets/cache/${entry.sha256}.${entry.source_format || "jpg"}`, credit: creditLine(entry) });

// Round 49 RSI entry point: answer from the local library when an entry tightly covers the query,
// otherwise search Commons, keep only title-covering candidates, sediment them and return the new
// entry. Every call is logged to `scenepick_log.jsonl` (hit / fetched / miss).
export async function ensureScene(query, opts = {}) {
  const { cacheDir, manifestFile } = cachePaths(opts);
  const minScore = opts.minScore !== undefined ? Number(opts.minScore) : 1;
  const manifest = readManifest(manifestFile);
  const local = sceneEntries(manifest)
    .map((e) => ({ e, fit: semanticFit(e, query) }))
    .filter((x) => x.fit.coverage >= minScore && x.fit.coverage > 0 && x.fit.tagHit)
    .sort((a, b) => b.fit.coverage - a.fit.coverage || String(a.e.id).localeCompare(String(b.e.id)));
  if (local.length) {
    const best = local[0];
    appendLog(cacheDir, { query, action: "hit", id: best.e.id, coverage: best.fit.coverage });
    return { source: "library", query, entry: withFile(best.e), fit: best.fit, gap: false };
  }
  if (opts.offline) {
    appendLog(cacheDir, { query, action: "miss", reason: "offline" });
    return { source: "none", query, entry: null, fit: null, gap: true, reason: "no local scene covers the query and --offline was set", suggestion: `node bin/scenepick.mjs fetch --query "${query}" --k 2` };
  }
  let added = [];
  try {
    added = await ingestCommons(query, {
      k: opts.k || 1,
      width: opts.width || DEFAULT_SCENE_WIDTH,
      cacheDir,
      manifestFile,
      acquiredBy: opts.acquiredBy || "scenepick-ensure",
      acquiredFor: query,
      acquiredAt: opts.acquiredAt,
      fetchCommons: opts.fetchCommons,
      minTitleFit: opts.minTitleFit !== undefined ? opts.minTitleFit : 1,
    });
  } catch (e) {
    appendLog(cacheDir, { query, action: "miss", reason: String(e.message || e) });
    return { source: "none", query, entry: null, fit: null, gap: true, reason: `online search failed: ${String(e.message || e)}` };
  }
  const fresh = added.filter((a) => !a.reused);
  if (!added.length) {
    appendLog(cacheDir, { query, action: "miss", reason: "no freely licensed candidate" });
    return { source: "none", query, entry: null, fit: null, gap: true, reason: "no freely licensed candidate covered the query" };
  }
  const chosen = added[0];
  appendLog(cacheDir, { query, action: fresh.length ? "fetched" : "reused", id: chosen.id, added: added.map((a) => a.id) });
  return { source: fresh.length ? "fetched" : "library", query, entry: withFile(chosen), fit: semanticFit(chosen, query), gap: false, added: added.map((a) => withFile(a)) };
}

export function taxonomyStatus(manifest) {
  const entries = sceneEntries(manifest);
  const slots = SCENE_TAXONOMY.map((slot) => {
    const hits = entries
      .map((e) => ({ e, fit: semanticFit(e, slot.query) }))
      .filter((x) => x.fit.coverage >= 1 && x.fit.tagHit)
      .sort((a, b) => String(a.e.id).localeCompare(String(b.e.id)));
    return { id: slot.id, category: slot.category, query: slot.query, tags: slot.tags, covered: hits.length > 0, entries: hits.map((x) => x.e.id) };
  });
  const byCategory = {};
  for (const s of slots) {
    byCategory[s.category] = byCategory[s.category] || { slots: 0, covered: 0 };
    byCategory[s.category].slots++;
    if (s.covered) byCategory[s.category].covered++;
  }
  const gaps = slots.filter((s) => !s.covered).map((s) => ({ id: s.id, category: s.category, query: s.query, tags: s.tags }));
  return {
    total: entries.length,
    slots: slots.length,
    covered: slots.filter((s) => s.covered).length,
    coverage: Number((slots.filter((s) => s.covered).length / Math.max(1, slots.length)).toFixed(3)),
    byCategory,
    gaps,
  };
}

export async function growScenes(opts = {}) {
  const { cacheDir, manifestFile } = cachePaths(opts);
  const max = Math.max(1, Number(opts.max || 40));
  let queries = [];
  if (opts.queries && opts.queries.length) queries = opts.queries;
  else queries = taxonomyStatus(readManifest(manifestFile)).gaps.map((g) => g.query);
  queries = queries.slice(0, max);
  const results = [];
  for (const q of queries) {
    if (opts.dryRun) { results.push({ query: q, source: "dry-run", entry: null }); continue; }
    const r = await ensureScene(q, { ...opts, acquiredBy: opts.acquiredBy || "scenepick-grow" });
    results.push({ query: q, source: r.source, entry: r.entry ? { id: r.entry.id, file: r.entry.file, title: r.entry.title, license: r.entry.license, credit: r.entry.credit } : null, reason: r.reason });
    if (r.source === "none") await sleep(1500);
    else if (r.source === "fetched") await sleep(Number(opts.delay !== undefined ? opts.delay : 1200));
  }
  return { cacheDir, manifestFile, attempted: results.length, fetched: results.filter((r) => r.source === "fetched").length, hit: results.filter((r) => r.source === "library").length, missed: results.filter((r) => r.source === "none").length, results };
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
      const rows = sceneEntries(manifest).map((e) => ({ id: e.id, file: `${path.relative(ROOT, cacheDir).replace(/\\/g, "/")}/${e.sha256}.${e.source_format || "jpg"}`, sha256: e.sha256, title: e.title, tags: e.tags || [], license: e.license, author: e.author, source_url: e.source_url, width: e.width, height: e.height, acquired_by: e.acquired_by, credit: creditLine(e) }));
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
      else if (!hits.length) console.log(`No local scene matches "${q}". Run: node bin/scenepick.mjs ensure --query "${q}"`);
      else for (const h of hits) console.log(`${h.score.toFixed(2)}  fit ${h.fit.coverage}  ${h.id}  ${h.width}x${h.height}  ${h.license}\n    ${h.title}\n    file: assets/cache/${h.sha256}.${h.source_format || "jpg"}\n    credit: ${creditLine(h)}`);
    } else if (cmd === "ensure") {
      const q = String(args.query || "");
      if (!q) throw new Error("ensure needs --query \"...\"");
      const r = await ensureScene(q, { minScore: args["min-score"], k: Number(args.k || 2), width: Number(args.width || DEFAULT_SCENE_WIDTH), offline: !!args.offline, cacheDir, manifestFile });
      if (json) console.log(JSON.stringify(r, null, 2));
      else if (r.entry) console.log(`${r.source === "library" ? "library" : "fetched"}  ${r.entry.id}  fit ${r.fit.coverage}  ${r.entry.width}x${r.entry.height}  ${r.entry.license}\n    ${r.entry.title}\n    file: ${r.entry.file}\n    credit: ${r.entry.credit}`);
      else console.log(`no scene for "${q}": ${r.reason}${r.suggestion ? `\n    run: ${r.suggestion}` : ""}`);
      if (!r.entry) process.exitCode = 2;
    } else if (cmd === "stats") {
      const st = taxonomyStatus(readManifest(manifestFile));
      if (json) console.log(JSON.stringify(st, null, 2));
      else {
        console.log(`Scene library: ${st.total} photos · taxonomy coverage ${st.covered}/${st.slots} (${Math.round(st.coverage * 100)}%)`);
        for (const [cat, v] of Object.entries(st.byCategory)) console.log(`  ${cat.padEnd(10)} ${v.covered}/${v.slots}`);
        if (st.gaps.length) {
          console.log(`\nGaps (${st.gaps.length}):`);
          for (const g of st.gaps) console.log(`  - ${g.id}: ${g.query}`);
          console.log(`\nFill them with: node bin/scenepick.mjs grow --taxonomy --max ${st.gaps.length}`);
        } else console.log("\nNo taxonomy gaps.");
      }
    } else if (cmd === "grow") {
      const queries = args.queries ? String(args.queries).split("|").map((s) => s.trim()).filter(Boolean) : null;
      const r = await growScenes({ queries, max: Number(args.max || 40), dryRun: !!args["dry-run"], offline: !!args.offline, cacheDir, manifestFile, delay: args.delay !== undefined ? Number(args.delay) : undefined });
      if (json) console.log(JSON.stringify(r, null, 2));
      else {
        console.log(`grow: attempted ${r.attempted}, fetched ${r.fetched}, local hits ${r.hit}, missed ${r.missed}`);
        for (const x of r.results) console.log(`  ${x.source.padEnd(8)} ${x.query}${x.entry ? ` -> ${x.entry.id}` : x.reason ? ` (${x.reason})` : ""}`);
      }
    } else if (cmd === "fetch") {
      const q = String(args.query || "");
      if (!q && !args.titles) throw new Error("fetch needs --query \"...\" or --titles \"File:A.jpg|File:B.jpg\"");
      const titleList = args.titles ? String(args.titles).split("|").map((t) => t.trim()).filter(Boolean) : null;
      const added = await ingestCommons(q || (titleList ? titleList.join(" ") : ""), { k: Number(args.k || 3), width: Number(args.width || DEFAULT_SCENE_WIDTH), tags: args.tags, titles: titleList, cacheDir, manifestFile, acquiredBy: "scenepick-fetch" });
      if (json) console.log(JSON.stringify({ query: q, added }, null, 2));
      else if (!added.length) console.log(`No freely licensed photo found for "${q}"`);
      else for (const a of added) console.log(`${a.reused ? "reused" : "added"}  ${a.id}  ${a.width}x${a.height}  ${a.license}\n    ${a.title}\n    file: assets/cache/${a.sha256}.${a.source_format || "jpg"}\n    credit: ${a.credit}`);
    } else {
      console.error("usage: node bin/scenepick.mjs list [--json] | search --query \"...\" [--k 5] [--json] | ensure --query \"...\" [--min-score 1] [--offline] [--json] | stats [--json] | grow [--taxonomy | --queries \"a|b\"] [--max 40] [--dry-run] [--json] | fetch --query \"...\" [--k 3] [--width 500] [--tags \"a,b\"] [--json]");
      process.exitCode = 1;
    }
  } catch (e) {
    console.error(String(e.message || e));
    process.exitCode = 1;
  }
}
