"""Compare at gallery original width. Keep historical 480px scores separate."""
import json,collections
from benchmark import BASE,ROOT,load,sha,evaluate

def main():
    src=BASE/'originals/manifest.json';gallery=json.loads(src.read_bytes());m=load();hist={x['id']:x for x in m['cases']};out=ROOT/'docs/validation/originals';out.mkdir(exist_ok=True,parents=True);rows=[];seen=set()
    for item in gallery['cases']:
        cid=item['id'];width,height=item['size'];hd=cid.startswith('HD')
        if cid in seen or item['gallery_id'] in seen or not 480<=width<=4096 or width*height>20000000:raise ValueError('Invalid gallery identity or size')
        seen.update((cid,item['gallery_id']))
        if not hd and hist[cid]['reference_url'].split('/')[-1][:-5]!=item['gallery_id']:raise ValueError('Gallery ID mismatch')
        candmode='vector'
        case=dict(hist.get(cid,dict(id=cid,split='hd',category=item['pattern'],mode=candmode,candidate_file='candidates/'+cid+'.scene.json')))
        case.update(reference_file='originals/'+item.get('image_file',cid+'.jpg'),render_width=width,render_height=height)
        candidate=BASE/'candidates'/(cid+'.scene.json');origin={}
        if candidate.is_file():
            meta=json.loads(candidate.read_bytes()).get('metadata',{})
            if meta.get('source')=='DrawingML' and int(meta.get('counts',{}).get('image',0))>0:
                candmode='mixed';case['mode']='mixed'
            if meta.get('source')=='DrawingML':
                if not item.get('pptx_sha256') or meta.get('sha256')!=item['pptx_sha256']:raise ValueError('PPTX source lock mismatch: '+cid)
                origin=dict(method='paired_pptx_conversion',pptx_sha256=meta['sha256'],page=meta['page'])
        result=evaluate(case,m,{cid:{'sha256':item.get('image_sha256')}},out);result.update(origin);result.update(source_size=item['size'],source_sha256=item.get('image_sha256'),gallery_id=item['gallery_id']);rows.append(result)
    hd=[x for x in rows if x['split']=='hd'];dist=collections.Counter(x['category'] for x in hd)
    reviews=BASE/'originals/reviews.json';decisions=json.loads(reviews.read_bytes()) if reviews.is_file() else {}
    reviewed=0
    for row in rows:
        v=decisions.get(row['id'],{});candidate=BASE/'candidates'/(row['id']+'.scene.json')
        if row['pixel_gate'] is True and v.get('reference_sha256')==row['source_sha256'] and v.get('candidate_sha256')==sha(candidate.read_bytes()) and isinstance(v.get('reviewer'),str) and v['reviewer'].strip() and v.get('reviewed_at') and all(v.get(k) is True for k in ('scientific_semantics_correct','labels_and_formula_correct','editable_structure_verified','no_reference_raster_shortcut','reference_source_and_license_verified','publication_visual_quality')):
            reviewed+=1;row['human_review']='passed'
    report=dict(reviewed=reviewed,scope='Native gallery resolution, original aspect ratio, no registration. HD uses vector criteria. Independent review required.',manifest_sha256=sha(src.read_bytes()),selected=len(rows),locked=sum(r['reference_locked'] for r in rows),hd_count=len(hd),hd_distribution=dict(dist),missing_legacy=gallery['missing_legacy'],evaluated=sum(r['pixel_gate'] is not None for r in rows),pixel_pass=sum(r['pixel_gate'] is True for r in rows),release_pass=None,cases=rows)
    report['hd_evaluated']=sum(r['pixel_gate'] is not None for r in hd)
    report['hd_pixel_pass']=sum(r['pixel_gate'] is True for r in hd)
    report['paired_pptx_pass']=sum(r.get('method')=='paired_pptx_conversion' and r['pixel_gate'] is True for r in rows)
    report['release_pass']=bool(report.get('hd_evaluated',0)>0 and report.get('hd_pixel_pass',0)==report.get('hd_evaluated',0))
    (out/'report.json').write_text(json.dumps(report,indent=2),encoding='utf8')
    print({k:v for k,v in report.items() if k!='cases'})
    return 0 if report['locked']==len(rows) and len(hd)>=30 and len(dist)>=6 and min(dist.values())>=5 and all(min(x['source_size'])>=500 and x['source_size'][0]>=1400 for x in hd) and not any(x.get('error') for x in rows) else 2
if __name__=='__main__':raise SystemExit(main())
