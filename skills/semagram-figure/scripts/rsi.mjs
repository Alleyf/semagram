import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
import {parseArgs} from './_lib.mjs';

const digest = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
export function assessHoldout(training,holdout) {
  if(!training.ref || !training.hypothesis || !holdout.length)return 'insufficient-evidence';
  if(training.results?.length!==2||!training.results.every(r=>r.ok)||training.design)return 'insufficient-evidence';
  const refs=new Set([training.ref]);
  const seen=new Set(training.results.map(r=>r.hash).filter(Boolean));
  for(const sample of holdout){
    if(!sample.ref || refs.has(sample.ref) || sample.hypothesis!==training.hypothesis)return 'incomparable';
    if(sample.design||sample.results?.length!==2||sample.results.some((r,i)=>r.profile!==training.results[i].profile||(r.hash&&seen.has(r.hash))))return 'incomparable';
    for(const r of sample.results)if(r.hash)seen.add(r.hash);
    refs.add(sample.ref);
    if(!sample.results?.[0]?.ok || !sample.results?.[1]?.ok || !['review-improvement','keep-baseline'].includes(sample.results[1].decision))return 'reject-holdout';
  }
  return training.results?.[1]?.decision==='review-improvement'?'human-rule-review':'insufficient-evidence';
}
export function compare(a,b,design=false) {
  if (!a.compile?.ok || !a.pptxAudit?.valid) return 'invalid-baseline';
  if (!b.compile?.ok || !b.pptxAudit?.valid) return 'invalid-candidate';
  if (a.pptxAudit.equations !== b.pptxAudit.equations || a.pptxAudit.pictures !== b.pptxAudit.pictures) return 'inspect-editability';
  if (a.compile.profile!==b.compile.profile) return 'incomparable';
  if (design) {
    if (!b.detailAudit?.pass || b.detailAudit.skipped || !b.styleAudit || !a.styleAudit) return 'incomplete-design';
    if (b.styleAudit.warnings.length > a.styleAudit.warnings.length) return 'inspect-style';
    return 'human-design-review';
  }
  const x=a.review,y=b.review;
  if (!x || !y || x.candidateScaled || y.candidateScaled || x.ref!==y.ref || x.tiles?.length!==12 || y.tiles?.length!==12) return 'incomparable';
  if ((x.pass && !y.pass) || y.meanAbs>x.meanAbs || y.inkIoU<x.inkIoU || y.diffInkPixels>x.diffInkPixels) return 'reject-global';
  if (y.tiles.some((t,i)=>t.mean>x.tiles[i].mean || t.mismatch>x.tiles[i].mismatch)) return 'reject-local';
  if (y.meanAbs===x.meanAbs && y.inkIoU===x.inkIoU && y.diffInkPixels===x.diffInkPixels) return 'keep-baseline';
  return y.pass ? 'review-improvement' : 'iterate-below-threshold';
}

async function main(o) {
  if (o._.length<2 || !!o.ref===!!o.design) throw Error('baseline candidate... (--ref image | --design) [--outdir runs]');
  if(o.holdout && (!o.ref || !o.hypothesis || o._.length!==2 || typeof o.holdout!=='string')) throw Error('--holdout requires a JSON array of decision paths, --ref, --hypothesis and one pair');
  const root=path.resolve(o.outdir || 'runs');
  fs.mkdirSync(root,{recursive:true});
  const dir=fs.mkdtempSync(path.join(root,'round-'));
  const verify=fileURLToPath(new URL('./verify.mjs',import.meta.url));
  const ref=o.ref ? digest(o.ref) : null;
  const rows=[];
  const snapshot=input=>{
    const source=fs.readFileSync(input,'utf8');
    const assets=[...source.matchAll(/\bsrc="([^"]+)"/g)].map(m=>m[1]).filter(s=>!s.startsWith('data:')).map(s=>{
      const file=path.resolve(path.dirname(input),s);
      return {src:s,hash:fs.existsSync(file)?digest(file):null};
    });
    return {hash:digest(input),assets};
  };
  const initial=o._.map(s=>snapshot(path.resolve(s)));
  let next=0;
  async function worker() {
    while (next<o._.length) {
      const i=next++, input=path.resolve(o._[i]), out=path.join(dir,String(i));
      const hash=digest(input);
      const args=[verify,input,'--strict','--outdir',out,...(o.design?['--design']:['--ref',o.ref])];
      try { await promisify(execFile)(process.execPath,args,{timeout:120000}); }
      catch (e) { if (e.code!==1 || !fs.existsSync(path.join(out,'report.json'))) throw e; }
      if (digest(input)!==hash) throw Error('input changed during evaluation');
      const r=JSON.parse(fs.readFileSync(path.join(out,'report.json'),'utf8'));
      rows[i]={input,hash,r};
    }
  }
  await Promise.all([worker(),worker()]);
  if (o.ref && digest(o.ref)!==ref) throw Error('reference changed during evaluation');
  for (const [i,row] of rows.entries()) if (JSON.stringify(snapshot(row.input))!==JSON.stringify(initial[i])) throw Error('input or asset changed during round');
  const results=rows.map(({input,hash,r},i)=>({input,hash,assets:initial[i].assets,metrics:r.compile.metrics,profile:r.compile.profile,report:`${i}/report.json`,decision:i?compare(rows[0].r,r,o.design):'baseline',ok:r.ok,mean:r.review?.meanAbs,iou:r.review?.inkIoU,hotspots:r.review?.hotspots.slice(0,3),warnings:r.styleAudit?.warnings,failed:r.steps.filter(s=>s.ok===false)}));
  const decision={ref,design:!!o.design,hypothesis:o.hypothesis||null,baseline:rows[0].hash,release:false,results};
  if(o.holdout){
    const files=JSON.parse(fs.readFileSync(o.holdout,'utf8'));
    if(!Array.isArray(files)||!files.every(f=>typeof f==='string'))throw Error('expected array of decision paths');
    const inputs=files.map(f=>path.resolve(path.dirname(o.holdout),f));
    const samples=inputs.map(f=>JSON.parse(fs.readFileSync(f,'utf8')));
    if(!samples.every(s=>s.ref&&s.results?.every(r=>r.hash)))throw Error('holdout evidence lacks digests');
    decision.holdout={evidence:inputs.map(digest),status:assessHoldout(decision,samples)};
    console.log('holdout',decision.holdout.status);
    if(decision.holdout.status!=='human-rule-review')process.exitCode=1;
  }
  fs.writeFileSync(path.join(dir,'decision.json'),JSON.stringify(decision,null,2));
  console.log(dir,results.map(t=>[t.decision,t.ok,t.mean,t.iou]));
  if (results.some(t=>!t.ok || /^(invalid|reject|incomparable|inspect|incomplete)/.test(t.decision))) process.exitCode=1;
}
if (process.argv[1] && fileURLToPath(import.meta.url)===path.resolve(process.argv[1])) await main(parseArgs(process.argv.slice(2)));
