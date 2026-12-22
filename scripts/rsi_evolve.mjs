#!/usr/bin/env node
// Semagram RSI (Recursive Self-Improvement) Element Discovery & Evolution Loop
// Detects missing primitives -> queries top-conf gallery catalog -> validates -> persists into registry/rsi_elements.json
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const catalogPath = path.join(root, "registry", "rsi_catalog.json");
const regPath = path.join(root, "registry", "rsi_elements.json");

export function loadJSON(p, fallback) {
  try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return fallback; }
}

export function evolveAtom(name, note = "auto-harvest") {
  const catalog = loadJSON(catalogPath, { atoms: {} });
  const reg = loadJSON(regPath, { version: "1.0.0", installed: {}, history: [] });
  if (reg.installed[name]) {
    return { status: "already_installed", name, atom: reg.installed[name] };
  }
  const spec = catalog.atoms[name];
  if (!spec) {
    return { status: "not_in_catalog", name, suggestion: Object.keys(catalog.atoms) };
  }
  reg.installed[name] = {
    ...spec,
    evolved_at: new Date().toISOString(),
    note,
  };
  reg.history.push({ ts: new Date().toISOString(), action: "install_atom", name, category: spec.category, note });
  fs.writeFileSync(regPath, JSON.stringify(reg, null, 2) + "\n", "utf8");
  return { status: "evolved", name, totalInstalled: Object.keys(reg.installed).length };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args[0] === "list") {
    const cat = loadJSON(catalogPath, { atoms: {} });
    const reg = loadJSON(regPath, { installed: {} });
    console.log("Catalog atoms:", Object.keys(cat.atoms).join(", "));
    console.log("Installed RSI atoms:", Object.keys(reg.installed).join(", ") || "(none)");
  } else if (args[0] === "harvest" && args[1]) {
    for (const nm of args.slice(1)) {
      console.log(JSON.stringify(evolveAtom(nm, "cli-harvest")));
    }
  } else if (args[0] === "harvest-all") {
    const cat = loadJSON(catalogPath, { atoms: {} });
    for (const nm of Object.keys(cat.atoms)) {
      console.log(JSON.stringify(evolveAtom(nm, "batch-evolution")));
    }
  } else {
    console.log("Usage: node scripts/rsi_evolve.mjs [list | harvest <atom...> | harvest-all]");
  }
}
