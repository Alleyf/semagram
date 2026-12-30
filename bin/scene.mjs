#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import {python,inkscape} from '../scripts/runtime.mjs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {compileScene} from '../src/core/scene.mjs';
// Every format starts from the same validated scene/SVG. No silent fallback.
const usage='Usage: node bin/scene.mjs input.scene.json -o output.{svg,pdf,png,pptx} [--vector-only] [--check] [--dpi 300] [--node-budget N] [--fast-raster]';
let dir,stage;
try {
 const args=process.argv.slice(2);if(args.includes('--help')){console.log(usage);process.exit(0);}
 const input=args.shift();let output,vectorOnly=false,check=false,dpi=300,nodeBudget=undefined,fastRaster=false;
 while(args.length){const a=args.shift();if(a==='-o'){if(output)throw Error('Duplicate -o');output=args.shift();}else if(a==='--vector-only')vectorOnly=true;else if(a==='--check')check=true;else if(a==='--dpi'){dpi=Number(args.shift());if(!Number.isInteger(dpi)||dpi<72||dpi>1200)throw Error('DPI must be an integer from 72 to 1200');}else if(a==='--node-budget'){nodeBudget=Number(args.shift());}else if(a==='--fast-raster'){fastRaster=true;}else if(a==='--fast-raster'){fastRaster=true;}else throw Error('Unknown option: '+a);}
 if(!input||!output)throw Error(usage);const ext=path.extname(output).toLowerCase();if(!['.svg','.pdf','.png','.pptx'].includes(ext))throw Error('Unsupported format '+ext);
 if(vectorOnly&&ext==='.png')throw Error('--vector-only requires a vector output format');
 if(path.resolve(input)===path.resolve(output))throw Error('Input and output must differ');
 if(!fs.statSync(input).isFile()||fs.statSync(input).size>32_000_000)throw Error('Input must be a regular file of at most 32 MB');
 const scene=JSON.parse(fs.readFileSync(input,'utf8')),r=compileScene(scene,{vectorOnly,nodeBudget});
 console.error(JSON.stringify({counts:r.counts,diagnostics:r.diagnostics,format:ext.slice(1)},null,2));
 if(r.diagnostics.some(d=>d.severity==='error'||check))throw Error('Export rejected by diagnostics');
 if(ext==='.png'&&((scene.canvas?.width??1000)*(scene.canvas?.height??600)*(dpi/96)**2>40_000_000))throw Error('Raster export exceeds 40 megapixels');
 stage=fs.mkdtempSync(path.join(path.dirname(path.resolve(output)),'.semagram-export-'));const target=path.join(stage,'output'+ext);
 if(ext==='.svg')fs.writeFileSync(target,r.svg);
 else {
  dir=fs.mkdtempSync(path.join(os.tmpdir(),'semagram-'));const svg=path.join(dir,'input.svg');fs.writeFileSync(svg,r.svg);
  if(ext==='.png'&&fastRaster){
   // Opt-in native rasteriser: faster than starting an inspector, but its edge coverage differs
   // from the PDF exporter's, so the default stays on the same renderer for both formats.
   const {rasterPng}=await import('../scripts/raster.mjs');
   const m0=/<svg[^>]*\swidth="([\d.]+)"[^>]*\sheight="([\d.]+)"/.exec(r.svg);const dim=[Number(m0?.[1])||1000,Number(m0?.[2])||600];
   const k=dpi/96,fast=await rasterPng(r.svg,{width:Math.round(dim[0]*k),height:Math.round(dim[1]*k),supersample:k>1.2?1:2});
   if(fast){fs.writeFileSync(target,fast);fs.renameSync(target,output);process.exit(0);}
  }
  const command=ext==='.pptx'?python:inkscape;const exporterArgs=ext==='.pptx'?[fileURLToPath(new URL('../scripts/export_pptx.py',import.meta.url)),svg,'-o',target]:[svg,'--export-area-page',`--export-filename=${target}`,...(ext==='.png'?[`--export-dpi=${dpi}`]:[])];const result=spawnSync(command,exporterArgs,{encoding:'utf8',timeout:120000,maxBuffer:2_000_000});
  if(result.error||result.status!==0||!fs.existsSync(target))throw Error('Format export failed: '+(result.error?.message||result.stderr||result.status));
  const header=Buffer.alloc(8),fd=fs.openSync(target,'r');try{fs.readSync(fd,header,0,8,0);}finally{fs.closeSync(fd);}if(ext==='.pdf'?!header.toString().startsWith('%PDF-'):ext==='.pptx'?!header.subarray(0,4).equals(Buffer.from([80,75,3,4])):!header.equals(Buffer.from([137,80,78,71,13,10,26,10])))throw Error('Invalid exporter output');
 }
 fs.renameSync(target,output);
}catch(e){console.error(e.message);process.exitCode=1;}finally{if(dir)fs.rmSync(dir,{recursive:true,force:true});if(stage)fs.rmSync(stage,{recursive:true,force:true});}
