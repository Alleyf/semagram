import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
import {parseArgs} from './_lib.mjs';

const digest = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
export function compare(a,b,design=false) {
  if (!a.compile?.ok || !a.pptxAudit?.valid) return 'invalid-baseline';
  if (!b.compile?.ok || !b.pptxAudit?.valid) return 'invalid-candidate';
  if (a.pptxAudit.equations !== b.pptxAudit.equations || a.pptxAudit.pictures !== b.pptxAudit.pictures) return 'inspect-editability';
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
  const root=path.resolve(o.outdir || 'runs');
  fs.mkdirSync(root,{recursive:true});
  const dir=fs.mkdtempSync(path.join(root,'round-'));
  const verify=fileURLToPath(new URL('./verify.mjs',import.meta.url));
  const ref=o.ref ? digest(o.ref) : null;
  const rows=[];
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
  const results=rows.map(({input,hash,r},i)=>({input,hash,report:`${i}/report.json`,decision:i?compare(rows[0].r,r,o.design):'baseline',ok:r.ok,mean:r.review?.meanAbs,iou:r.review?.inkIoU,hotspots:r.review?.hotspots.slice(0,3),warnings:r.styleAudit?.warnings,failed:r.steps.filter(s=>s.ok===false)}));
  fs.writeFileSync(path.join(dir,'decision.json'),JSON.stringify({ref,design:!!o.design,release:false,results},null,2));
  console.log(dir,results.map(t=>[t.decision,t.ok,t.mean,t.iou]));
  if (results.some(t=>!t.ok || /^(invalid|reject|incomparable|inspect|incomplete)/.test(t.decision))) process.exitCode=1;
}
if (process.argv[1] && fileURLToPath(import.meta.url)===path.resolve(process.argv[1])) await main(parseArgs(process.argv.slice(2)));
