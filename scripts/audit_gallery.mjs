// Compile every external example at all detail levels; fail on actual compile errors.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url))), out=process.argv[2]||path.join(root,'docs','validation','gallery');
fs.mkdirSync(out,{recursive:true});
const files=fs.readdirSync(path.join(root,'examples')).filter(n=>n.endsWith('.sema')).sort(), rows=[];
for(const file of files){
 for(const detail of ['low','medium','high','ultra']){
  const target=path.join(out,`${file.replace(/\.sema$/,'')}.${detail}.svg`);
  const run=spawnSync(process.execPath,[path.join(root,'bin/semagram.mjs'),path.join(root,'examples',file),'--detail',detail,'--lint','-o',target],{encoding:'utf8',maxBuffer:16*1024*1024,timeout:20000});
  const svg=run.status===0&&run.stdout.includes(`Wrote ${target} (`)&&fs.existsSync(target)?fs.readFileSync(target,'utf8'):'';
  const errors=run.status!==0||!svg||/\b(?:NaN|Infinity|undefined)\b/.test(svg);
  const images=(svg.match(/<image\b/g)||[]).length;
  const warnings=run.stderr||'';
  rows.push({file,detail,status:errors?'error':warnings?'warning':'ok',images,bytes:Buffer.byteLength(svg),diagnostics:(run.error?.message||'')+warnings});
 }
}
const summary={examples:files.length,renders:rows.length,ok:rows.filter(r=>r.status==='ok').length,warnings:rows.filter(r=>r.status==='warning').length,errors:rows.filter(r=>r.status==='error').length,hybridRenders:rows.filter(r=>r.images>0).length};
fs.writeFileSync(path.join(out,'audit.json'),JSON.stringify({summary,rows},null,2));console.log(summary);if(summary.errors)process.exitCode=1;
