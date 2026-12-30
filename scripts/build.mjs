#!/usr/bin/env node
// Zero-dependency single-file bundler: src/templates/shell.html + src/core/engine.js -> semagram.html
import { Script } from "node:vm";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const shell = readFileSync(join(root, "src/templates/shell.html"), "utf8");
const registry = JSON.parse(readFileSync(join(root, "registry/rsi_elements.json"), "utf8"));
const contrastCore = readFileSync(join(root, "src/core/contrast.mjs"), "utf8").replace(/^export /gm, "");
const logosCore = readFileSync(join(root, "src/core/logos.mjs"), "utf8").replace(/^export const LOGOS = /m, "").replace(/;\s*$/, "");
const engine = readFileSync(join(root, "src/core/engine.js"), "utf8")
  .replace("/* __CONTRAST__ */", () => contrastCore)
  .replace("/* __NATIVE_GEOMETRY__ */", () => readFileSync(join(root, "src/core/native-geometry.js"), "utf8"))
  .replace("/* __LOGOS__ */ {}", () => logosCore)
  .replace("/* __SEMAGRAM_REGISTRY__ */ {}", () => JSON.stringify(registry).replace(/</g, "\\u003c"))
  .replaceAll("__SEMAGRAM_VERSION__", () => pkg.version);
const marker = "/* __SEMAGRAM_ENGINE__ */";
if (!shell.includes(marker)) {
  throw new Error("Missing build marker in src/templates/shell.html");
}
const out = shell.replace(marker, () => engine);
const target = join(root, "semagram.html");
writeFileSync(target, out, "utf8");
console.log(`Built ${target} (${Buffer.byteLength(out, "utf8")} bytes)`);

const sceneCore = readFileSync(join(root, "src/core/scene.mjs"), "utf8").replace(/^export /gm, "");
const designCore = readFileSync(join(root,"src/core/design.mjs"),"utf8").replace(/^import .*\n/gm, "").replace(/^export /gm, "");
const planExample = readFileSync(join(root,"examples/relation_induction.plan.json"),"utf8").replace(/</g,"\\u003c");
const mathExample = readFileSync(join(root,"examples/math.prepared.scene.json"),"utf8").replace(/</g,"\\u003c");
const sceneExample = readFileSync(join(root, "examples/scene_research_method.scene.json"), "utf8").replace(/</g, "\\u003c");
const sceneShell = readFileSync(join(root, "src/templates/scene_shell.html"), "utf8");
let manifest={cases:[]};try{manifest=JSON.parse(readFileSync(join(root,"benchmark/manifest.json"),"utf8"));}catch(e){if(e.code!=="ENOENT")throw e;}
let originals=[];
try { originals=JSON.parse(readFileSync(join(root,'benchmark/originals/manifest.json'),'utf8')).cases; }
catch(e){if(e.code!=='ENOENT')throw e;}
const allCases=[...manifest.cases,...originals.filter(c=>c.id.startsWith('HD')).map(c=>({...c,venue:c.pattern,year:'',mode:'vector',candidate_file:`candidates/${c.id}.scene.json`}))];
const benchmarks = allCases.map(c => {
  let candidate=null;try { candidate=JSON.parse(readFileSync(join(root,"benchmark",c.candidate_file),"utf8")); } catch(e) { if(e.code!=="ENOENT") throw e; }
  const original=originals.find(x=>x.id===c.id&&x.image_sha256);
  // Current figures come from the gallery CDN; three validation figures only ever existed as
  // thumbnails on the retired host, and their bytes are pinned by sha256 in the originals manifest.
  const GALLERY_HOSTS=['https://static.topconf-paper-figure-gallery.cn/images/','https://r2.scifig.org/gallery/thumb/'];
  if(original&&!GALLERY_HOSTS.some(h=>original.image_url.startsWith(h)))throw Error('Unexpected gallery URL');
  return {id:c.id,title:c.title,venue:c.venue,year:c.year,mode:c.mode,reference_url:original?.image_url??c.reference_url,size:original?.size,candidate};
});
const sceneOut = sceneShell.replace("/* __SCENE_CORE__ */", () => contrastCore+"\n"+sceneCore+"\nconst compileDesign=(()=>{\n"+designCore+"\nreturn compileDesign;})();\n").replace("/* __PLAN_EXAMPLE__ */{}",()=>planExample).replace("/* __MATH_EXAMPLE__ */{}",()=>mathExample).replace("/* __SCENE_EXAMPLE__ */{}", () => sceneExample).replace("/* __SCENE_BENCHMARKS__ */[]", () => JSON.stringify(benchmarks).replace(/</g,"\\u003c")).replaceAll("__SEMAGRAM_VERSION__", () => pkg.version);
new Script(sceneOut.match(/<script>([\s\S]*)<\/script>/)[1], {filename:"semagram_scene.inline.js"});
writeFileSync(join(root, "semagram_scene.html"), sceneOut, "utf8");
console.log("Built semagram_scene.html");
