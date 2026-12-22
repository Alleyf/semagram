"""Flag missing dark marks on uniform regions; no registration and no source edits."""
import argparse,json,pathlib
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd

def detect(reference,render):
    if reference.size!=render.size:raise ValueError('Equal image dimensions required')
    if reference.width*reference.height>5000000:raise ValueError('Maximum 5 MP')
    a,b=[np.asarray(x.convert('L'),dtype=np.int16) for x in (reference,render)]
    # Exclude edge shifts by requiring a dark deficit even against the darkest nearby rendered pixel.
    diff=nd.minimum_filter(b,5)-a;mask=diff>65
    labels,_=nd.label(nd.maximum_filter(mask,5));regions=[]
    for i,(y,x) in enumerate(nd.find_objects(labels),1):
        active=(labels[y,x]==i)&mask[y,x];count=int(active.sum())
        if count<6:continue
        regions.append(dict(box=[x.start,y.start,x.stop,y.stop],pixels=count,contrast=float(diff[y,x][active].mean())))
    return sorted(regions,key=lambda r:-r['pixels'])

def main():
    p=argparse.ArgumentParser();p.add_argument('folder',type=pathlib.Path);a=p.parse_args();rows=[]
    for path in sorted(a.folder.glob('*/candidate_fit.png')):
        with Image.open(path.parent/'reference.png') as ref,Image.open(path) as candidate:
            regions=detect(ref,candidate);out=candidate.convert('RGB');draw=ImageDraw.Draw(out)
            for r in regions[:50]:
                x,y,x1,y1=r['box'];draw.rectangle((x,y,x1-1,y1-1),outline='#ec006a',width=2)
            out.save(path.parent/'missing_marks.png');rows.append(dict(id=path.parent.name,regions=regions))
            print(path.parent.name,len(regions),regions[:2])
    if not rows:raise ValueError('No comparison images')
    (a.folder/'missing_marks.json').write_text(json.dumps(dict(scope='Suspected dark omissions in original image coordinates, right/bottom exclusive. Requires human verification.',cases=rows),indent=2),encoding='utf8')
if __name__=='__main__':main()
