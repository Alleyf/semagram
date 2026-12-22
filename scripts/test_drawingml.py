"""Gallery import regressions; diagnostics do not replace frozen vector benchmark candidates."""
import json,subprocess,sys,tempfile,shutil
from benchmark import ROOT,BASE,sha,load,evaluate
from import_pptx import convert

def main():
    gallery=BASE/'originals';items={x['id']:x for x in json.loads((gallery/'manifest.json').read_bytes())['cases']}
    out=ROOT/'docs/validation/drawingml';out.mkdir(parents=True,exist_ok=True);rows=[]
    expected={'A01':(108,15),'A03':(94,19),'F01':(24,11),'P01':(111,8),'P02':(0,2),'A02':None}
    expected.update({'HD02':(73,83),'HD05':(26,0),'HD08':(135,37),'HD12':(5,9),'HD13':(5,2),'HD15':(22,3),'HD16':(32,0),'HD17':(111,8),'HD24':(33,13),'HD27':(141,29),'HD28':(42,19)})
    with tempfile.TemporaryDirectory(dir=BASE) as tmp:
        for cid,counts in expected.items():
            item=items[cid];file=gallery/(cid+'.pptx');assert sha(file.read_bytes())==item['pptx_sha256']
            target=BASE/tmp/(cid+'.scene.json');target.write_bytes(b'unchanged')
            proc=subprocess.run([sys.executable,ROOT/'scripts/import_pptx.py',file,'-o',target],capture_output=True,timeout=90)
            if counts is None:
                assert proc.returncode and b'Picture-only' in proc.stderr and target.read_bytes()==b'unchanged'
                rows.append(dict(id=cid,status='picture_only_rejected'));continue
            assert proc.returncode==0,proc.stderr[-500:]
            meta=json.loads(proc.stdout);n=meta['counts'];assert (n.get('text',0),n.get('image',0))==counts
            if cid=='A03':assert n['group']==4
            if not counts[1]:assert target.read_bytes()==(BASE/'candidates'/target.name).read_bytes()
            case=dict(id=cid,split='import',mode='mixed' if counts[1] else 'vector',category=item['pattern'],reference_file='originals/'+item['image_file'],candidate_file=target.relative_to(BASE).as_posix(),render_width=item['size'][0])
            r=evaluate(case,load(),{cid:{'sha256':item['image_sha256']}},out);assert 'metrics' in r,r.get('error',r['status'])
            if cid in ('HD05','HD16'):assert r['pixel_gate'] is True
            if cid=='A01':
                from diagnose_figures import detect,Image
                with Image.open(out/cid/'reference.png') as a,Image.open(out/cid/'candidate_fit.png') as b:
                    assert not detect(a,a)
                    assert any(x<=41<x2 and y<=457<y2 for x,y,x2,y2 in [v['box'] for v in detect(a,b)])
            shutil.copyfile(target,out/cid/target.name);r['metadata']=meta;r['reference_sha256']=item['image_sha256'];rows.append(r);print(cid,r['metrics'],flush=True)
        try:convert(gallery/'A01.pptx',0)
        except ValueError as exc:assert 'Page out of range' in str(exc)
        else:raise AssertionError('Invalid page accepted')
    (out/'report.json').write_text(json.dumps(dict(scope='DrawingML import, mixed diagnostic only. Not independent vector replication.',cases=rows),indent=2),encoding='utf8')
if __name__=='__main__':main()
