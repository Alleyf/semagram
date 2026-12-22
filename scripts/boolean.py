"""Compile two local closed SVG paths to a normal editable Scene path."""
import argparse,json,math,os,pathlib,subprocess,tempfile
import pathops
from fontTools.svgLib.path import parse_path
from fontTools.pens.recordingPen import RecordingPen
from fontTools.pens.svgPathPen import SVGPathPen

ROOT=pathlib.Path(__file__).resolve().parents[1]

def closed(d):
    if not isinstance(d,str) or not 1<=len(d)<=32000:raise ValueError('Invalid path length')
    recording=RecordingPen();parse_path(d,recording)
    if not recording.value or len(recording.value)>1024:raise ValueError('Path complexity limit')
    for op,points in recording.value:
        if op=='endPath':raise ValueError('Open path rejected')
        if any(not math.isfinite(v) or abs(v)>100000 for pair in points for v in pair):raise ValueError('Coordinate limit')
    path=pathops.Path();recording.replay(path.getPen(allow_open_paths=False));return path

def combine(operation,left,right):
    mode=pathops.PathOp[operation.upper()]
    result=pathops.op(closed(left),closed(right),mode)
    if not result.area:raise ValueError('Empty boolean result')
    pen=SVGPathPen(None,ntos=lambda x:format(x,'.8f').rstrip('0').rstrip('.') or '0')
    result.draw(pen);return pen.getCommands()

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('input',type=pathlib.Path);p.add_argument('-o','--output',type=pathlib.Path,required=True);a=p.parse_args()
    if a.input.resolve()==a.output.resolve() or a.input.stat().st_size>16000000:raise ValueError('Unsafe output or input size')
    scene=json.loads(a.input.read_bytes());records=[]
    for node in scene['nodes']:
        if node.get('type')!='boolean':continue
        if not node.get('id') or 'd' in node or len(records)>=32:raise ValueError('Expected 1-32 named boolean nodes without d')
        source={k:node.pop(k) for k in ('operation','left','right')}
        node.update(type='path',d=combine(**source));records.append({'id':node['id'],**source})
    if not records:raise ValueError('No top-level boolean nodes')
    meta=scene.setdefault('metadata',{})
    if 'booleanSources' in meta:raise ValueError('Existing boolean sources would be lost')
    meta['booleanSources']=records
    with tempfile.TemporaryDirectory(dir=a.output.parent) as directory:
        temp=pathlib.Path(directory);candidate=temp/'scene.json';candidate.write_text(json.dumps(scene,ensure_ascii=False,indent=2),encoding='utf8')
        subprocess.run(['node',ROOT/'bin/scene.mjs',candidate,'-o',temp/'check.svg','--vector-only'],check=True,timeout=30)
        os.replace(candidate,a.output)
if __name__=='__main__':main()
