// Shared helpers for the semagram-figure skill scripts (zero npm dependencies).
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export function findRoot(start = path.dirname(fileURLToPath(import.meta.url))) {
  // Distribution mode: a packed skill vendors the engine under <skill>/runtime.
  const bundled = path.resolve(start, "..", "runtime");
  if (
    fs.existsSync(path.join(bundled, "bin", "semagram.mjs")) &&
    fs.existsSync(path.join(bundled, "package.json")) &&
    fs.existsSync(path.join(bundled, "semagram.html"))
  ) return bundled;
  // Repo mode: walk up to the Semagram repository root.
  let d = path.resolve(start);
  for (let i = 0; i < 8; i++) {
    if (fs.existsSync(path.join(d, "bin", "semagram.mjs")) && fs.existsSync(path.join(d, "package.json"))) return d;
    const parent = path.dirname(d);
    if (parent === d) break;
    d = parent;
  }
  throw new Error("Semagram runtime not found (expected <skill>/runtime/bin/semagram.mjs or a repo ancestor with bin/semagram.mjs + package.json)");
}

export function run(cmd, args, opts = {}) {
  const res = spawnSync(cmd, args, {
    encoding: opts.encoding === null ? null : "utf8",
    maxBuffer: opts.maxBuffer || 256 * 1024 * 1024,
    timeout: opts.timeout || 180000,
    cwd: opts.cwd,
    env: opts.env || process.env,
    windowsHide: true,
  });
  return { status: res.status, stdout: res.stdout || "", stderr: res.stderr || "", error: res.error };
}

export function which(cmd) {
  const isWin = process.platform === "win32";
  const r = run(isWin ? "where" : "which", [cmd]);
  if (r.status !== 0) return null;
  const line = String(r.stdout).split(/\r?\n/).map(s => s.trim()).find(Boolean);
  return line || null;
}

export function chromePath() {
  const cands = [
    process.env.CHROME_PATH,
    process.env.PUPPETEER_EXECUTABLE_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ].filter(Boolean);
  for (const c of cands) if (fs.existsSync(c)) return c;
  return which("google-chrome") || which("chromium") || which("chrome") || null;
}

export function parseArgs(argv, spec = {}) {
  const opts = { _: [] };
  for (const k of Object.keys(spec)) opts[k] = spec[k];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith("--")) opts[key] = true;
      else { opts[key] = next; i++; }
    } else if (/^-[A-Za-z]$/.test(a)) {
      const key = a.slice(1);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith("-")) opts[key] = true;
      else { opts[key] = next; i++; }
    } else opts._.push(a);
  }
  return opts;
}

export function readPngSize(file) {
  const buf = fs.readFileSync(file);
  if (buf.length < 24 || buf.readUInt32BE(0) !== 0x89504e47) throw new Error(`Not a PNG: ${file}`);
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
}

export function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

export function tempDir(prefix = "semagram-") {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

// Image helpers shared by probe.mjs / review.mjs (ffmpeg + ffprobe, zero npm deps).
export function imageSize(file, ffmpeg) {
  const buf = fs.readFileSync(file);
  if (buf.length >= 24 && buf.readUInt32BE(0) === 0x89504e47) {
    return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  }
  const probe = ffmpeg && /ffmpeg(\.exe)?$/i.test(ffmpeg)
    ? ffmpeg.replace(/ffmpeg(\.exe)?$/i, (_, ext) => "ffprobe" + (ext || ""))
    : which("ffprobe");
  const bin = probe && fs.existsSync(probe) ? probe : which("ffprobe");
  if (!bin) throw new Error("ffprobe not found (only PNG references can be sized without it): " + file);
  const r = run(bin, ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0:s=x", file]);
  const m = /^(\d+)x(\d+)/m.exec(String(r.stdout || "").trim());
  if (r.status !== 0 || !m) throw new Error("Cannot read image size: " + file);
  return { w: Number(m[1]), h: Number(m[2]) };
}

export function rawRgba(ffmpeg, file, W, H, scale) {
  const args = ["-v", "error", "-i", file];
  if (scale) args.push("-vf", `scale=${W}:${H}:flags=lanczos`);
  args.push("-f", "rawvideo", "-pix_fmt", "rgba", "pipe:1");
  const r = run(ffmpeg, args, { encoding: null, maxBuffer: W * H * 4 + 1024 * 1024 });
  if (r.status !== 0) throw new Error("ffmpeg failed on " + file + ": " + String(r.stderr || "").slice(0, 300));
  const buf = Buffer.isBuffer(r.stdout) ? r.stdout : Buffer.from(r.stdout || "");
  if (buf.length < W * H * 4) throw new Error(`Unexpected raw size for ${file}: ${buf.length} < ${W * H * 4}`);
  return buf;
}
