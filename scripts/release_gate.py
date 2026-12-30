#!/usr/bin/env python3
"""Fail-closed release qualification. A successful engineering smoke test is not a production release."""
import argparse,datetime,hashlib,json,pathlib,subprocess,sys,shutil
ROOT=pathlib.Path(__file__).resolve().parents[1];D=ROOT/'docs/validation/release';M=ROOT/'benchmark/manifest.json';VERSION=json.loads((ROOT/'package.json').read_text())['version']
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def read(p):return json.loads(p.read_text())
def run(name,args,timeout):
 print('RUN',name,flush=True)
 try:
  proc=subprocess.run([str(x) for x in args],cwd=ROOT,capture_output=True,text=True,timeout=timeout);(D/(name+'.log')).write_text(proc.stdout+'\n'+proc.stderr);return {'name':name,'exit_code':proc.returncode,'pass':proc.returncode==0,'log':name+'.log'}
 except Exception as e:return {'name':name,'pass':False,'error':str(e)}
def main():
 if not __debug__:raise SystemExit('Optimized Python disables test assertions; release gate aborted')
 p=argparse.ArgumentParser();p.add_argument('--fetch',action='store_true',help='Try downloading frozen gallery thumbnails; never silently trust other bytes');a=p.parse_args();D.mkdir(parents=True,exist_ok=True)
 checks=[run('unit',[shutil.which('npm.cmd' if sys.platform=='win32' else 'npm') or 'npm','test'],120),run('legacy_gallery',['node','scripts/audit_gallery.mjs',D/'legacy_gallery'],300),run('browser_standalone',[sys.executable,'scripts/browser_smoke.py'],90),run('format_parity',[sys.executable,'scripts/verify_formats.py','--out',D/'format_parity'],180),run('pdf_import',[sys.executable,'scripts/test_pdf_import.py'],180),run('workflow',[sys.executable,'scripts/test_workflow.py'],240),run('benchmark_gate',[sys.executable,'scripts/test_benchmark_gate.py'],60),run('rewrite_skeleton',[sys.executable,'scripts/test_rewrite_skeleton.py'],120)]
 bench=run('public_benchmark',[sys.executable,'scripts/benchmark.py','--out',D/'public_benchmark']+(['--fetch'] if a.fetch else []),600)
 checks.append(bench);blockers=[]
 checks.append(run('drawingml_import',[sys.executable,'scripts/test_drawingml.py'],300))
 checks.append(run('missing_marks',[sys.executable,'scripts/diagnose_figures.py',ROOT/'docs/validation/drawingml'],120))
 bridge=run('legacy_scene_parity',[sys.executable,'scripts/verify_bridge.py'],900);checks.append(bridge)
 original=run('originals',[sys.executable,'scripts/benchmark_originals.py'],900);checks.append(original)
 high=read(ROOT/'docs/validation/originals/report.json') if original['pass'] else {}
 if high.get('hd_count',0)<30 or high.get('hd_pixel_pass',0)!=high.get('hd_evaluated',-1):blockers.append('All evaluated HD originals must pass the pixel gate; selected: '+str(high.get('selected',0))+', evaluated: '+str(high.get('hd_evaluated',0))+', passed: '+str(high.get('hd_pixel_pass',0)))
 if high.get('missing_legacy'):blockers.append('Original files missing for '+', '.join(high['missing_legacy']))
 if not all(c['pass'] for c in checks):blockers.append('One or more engineering/regression commands failed')
 w=ROOT/'docs/validation/v81_workflow/report.json';live=read(w).get('cases',{}).get('local_workbench',{}).get('live_browser') if w.exists() and next(x for x in checks if x['name']=='workflow')['pass'] else None
 if live!='passed':blockers.append('Live Chromium browser-to-local-service workflow not qualified: '+str(live))
 m=read(M)
 if high.get('hd_count',0)<30:blockers.append('Need at least 30 independently locked HD cases')
 checks.append(run('live_originals',[sys.executable,'scripts/test_originals.py'],120))
 if not checks[-1]['pass']:blockers.append('Local gallery original loading failed')
 if high.get('hd_count') and high.get('reviewed',0)!=high.get('selected'):blockers.append('Original-resolution scientific and visual reviews pending')
 bp=D/'public_benchmark/report.json';b=read(bp) if bp.exists() and bench['pass'] else {};rows={r['id']:r for r in b.get('cases',[])}
 reviewed=0;reviews_file=ROOT/'benchmark/reviews.json';review_docs=read(reviews_file) if reviews_file.exists() else {};reviews=review_docs.get('cases',{}) if review_docs.get('manifest_sha256')==sha(M) else {};review_errors={}
 for c in m['cases']:
  cid=c['id'];r=rows.get(cid,{});review=reviews.get(cid,{});ref=ROOT/'benchmark'/c['reference_file'];cand=ROOT/'benchmark'/c['candidate_file']
  if r.get('pixel_gate') is not True:review_errors[cid]='Independent reference pixel gate not passed';continue
  if not ref.exists() or not cand.exists() or review.get('reference_sha256')!=sha(ref) or review.get('candidate_sha256')!=sha(cand):review_errors[cid]='Human review not bound to exact reference and candidate';continue
  required=['scientific_semantics_correct','labels_and_formula_correct','editable_structure_verified','no_reference_raster_shortcut','reference_source_and_license_verified','publication_visual_quality']
  if not isinstance(review.get('reviewer'),str) or not review['reviewer'].strip() or not review.get('reviewed_at') or not all(review.get(k) is True for k in required):review_errors[cid]='Independent reviewer criteria incomplete';continue
  reviewed+=1
 if b.get('references_locked',0)!=len(m['cases']):blockers.append(f"Public reference files locked: {b.get('references_locked',0)}/{len(m['cases'])}")
 if b.get('pixel_pass',0)!=len(m['cases']):blockers.append(f"Public pixel gate passed: {b.get('pixel_pass',0)}/{len(m['cases'])}")
 if reviewed!=len(m['cases']):blockers.append(f'Independent human reviews completed: {reviewed}/{len(m["cases"])}')
 # Capability gates require independent qualification beyond a few synthetic fixtures.
 # A reviewer signs these only after inspecting independently held-out cases and real product platforms.
 qual=ROOT/'benchmark/qualification.json';q=read(qual) if qual.exists() else {};capability_requirements={'full_resolution_public_reference_set':'Full-resolution original-paper reference qualification','unified_legacy_scene_roundtrip':'Legacy DSL and Scene IR migration qualification','native_pptx_complex_features':'Complex native PPTX feature coverage and Microsoft PowerPoint verification','free_design_holdout':'Independent paper/Idea-only design quality and semantic fidelity','raster_reference_structure_recovery':'Raster reference reconstruction capability','cross_platform_local_app':'Cross-platform local app reliability and security review'}
 # Bind manual attestations to exact code and manifest, invalidating them on any change.
 h=hashlib.sha256()
 for folder in ['src','bin','scripts','tests','examples','registry','benchmark/candidates']:
  for f in sorted((ROOT/folder).rglob('*')):
   if f.is_file() and '__pycache__' not in f.parts and f.suffix not in ('.pyc',):h.update(str(f.relative_to(ROOT)).encode()+b'\0'+f.read_bytes()+b'\0')
 for f in [ROOT/'package.json',ROOT/'requirements-validation.txt',M]+[p for p in [ROOT/'benchmark/originals/manifest.json',ROOT/'benchmark/reference-lock.json'] if p.is_file()]:h.update(str(f.relative_to(ROOT)).encode()+b'\0'+f.read_bytes()+b'\0')
 fingerprint=h.hexdigest();valid=q.get('source_sha256')==fingerprint and q.get('manifest_sha256')==sha(M)
 for k,label in capability_requirements.items():
  r=q.get('capabilities',{}).get(k,{}) if valid else {}
  if not(r.get('passed') is True and isinstance(r.get('reviewer'),str) and r['reviewer'].strip() and isinstance(r.get('evidence'),str) and r['evidence'].strip()):blockers.append(label+' not qualified')
 result={'version':VERSION,'timestamp_utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'source_sha256':fingerprint,'manifest_sha256':sha(M),'engineering_checks':checks,'engineering_commands_passed':sum(c['pass'] for c in checks),'engineering_commands_total':len(checks),'live_browser_status':live,'public':{'selected':len(m['cases']),'references_locked':b.get('references_locked',0),'candidates_compiled':b.get('compiled',0),'pixel_evaluated':b.get('pixel_evaluated',0),'pixel_pass':b.get('pixel_pass',0),'human_reviewed':reviewed,'case_blockers':review_errors},'qualification_capabilities':capability_requirements,'blockers':blockers,'release_pass':not blockers}
 result['originals']={k:v for k,v in high.items() if k!='cases'}
 (D/'report.json').write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n');print(json.dumps(result,indent=2,ensure_ascii=False));return 0 if result['release_pass'] else 2
if __name__=='__main__':raise SystemExit(main())
