#!/usr/bin/env python3
"""Local-only integrated Studio. Fixed endpoints, bounded temporary workspaces.
Not a remote/multi-user server. Use only on a trusted local machine.
"""
import argparse, base64, hashlib, json, os, pathlib, secrets, subprocess, sys, tempfile, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit
ROOT=pathlib.Path(__file__).resolve().parents[1]; VERSION=json.loads((ROOT/'package.json').read_text())['version']; NODE=os.environ.get('SEMAGRAM_NODE_BINARY','node'); PY=sys.executable
MAX_BODY=40_000_000; MAX_RESULT=40_000_000; TOKEN=secrets.token_urlsafe(32); SLOTS=threading.BoundedSemaphore(2)

def run(args,timeout=120):
    proc=subprocess.run([str(x) for x in args],capture_output=True,text=True,timeout=timeout)
    if proc.returncode:raise ValueError((proc.stderr+'\n'+proc.stdout)[-5000:])
    return proc

def write_scene(p,source):
    if not isinstance(source,str) or len(source)>16_000_000:raise ValueError('Scene source size limit')
    b=source.encode('utf8')
    if len(b)>32_000_000:raise ValueError('Scene source size limit')
    json.loads(source);p.write_bytes(b)

def decode(s,limit):
    if not isinstance(s,str) or len(s)>4*((limit+2)//3):raise ValueError('Upload size limit')
    b=base64.b64decode(s,validate=True)
    if not b or len(b)>limit:raise ValueError('Upload size limit')
    return b

def call_api(route,req):
    if not isinstance(req,dict):raise ValueError('Expected JSON object')
    with tempfile.TemporaryDirectory(prefix='semagram-') as tmp:
        d=pathlib.Path(tmp);src=d/'source.scene.json';out=d/'out.scene.json';checked=d/'checked.svg'
        if route=='/api/original':
            base=ROOT/'benchmark/originals';manifest=base/'manifest.json'
            if not manifest.exists():raise ValueError('Original images are not bundled in this distribution; use the reference thumbnail or the full repository')
            items=json.loads(manifest.read_bytes())['cases']
            item=next((x for x in items if x['id']==req.get('id') and x.get('image_file')),None)
            if not item:raise ValueError('No locked original for this ID')
            file=(base/item['image_file']).resolve();file.relative_to(base.resolve())
            if not file.exists():raise ValueError('Original image file is not bundled in this distribution')
            if file.stat().st_size>15000000:raise ValueError('Reference too large')
            data=file.read_bytes()
            if hashlib.sha256(data).hexdigest()!=item['image_sha256']:raise ValueError('Reference hash mismatch')
            return {'data':base64.b64encode(data).decode('ascii'),'name':file.name,'size':item['size']}
        if route=='/api/boolean':
            write_scene(src,req['source']);run([PY,ROOT/'scripts/boolean.py',src,'-o',out],timeout=45)
            return {'scene':json.loads(out.read_bytes())}
        if route=='/api/math':
            write_scene(src,req['source']);run([PY,ROOT/'scripts/prepare_math.py',src,'-o',out]);run([NODE,ROOT/'bin/scene.mjs',out,'-o',checked]);return {'scene':json.loads(out.read_text())}
        if route=='/api/design':
            write_scene(src,req['source']);run([NODE,ROOT/'bin/design.mjs',src,'-o',out]);return {'scene':json.loads(out.read_text())}
        if route=='/api/import':
            fmt=req.get('format');
            # A raster has no structure to import: it is measured and rewritten as semantic
            # primitives (scripts/rewrite_skeleton.py), never traced into anonymous paths.
            if fmt not in ('svg','pdf','pptx'):raise ValueError('Unsupported import format; measure a raster with rewrite_skeleton.py and rewrite it semantically')
            f=d/('source.'+fmt);f.write_bytes(decode(req['data'],20_000_000));cmd=[PY,ROOT/'scripts'/('import_'+fmt+'.py'),f,'-o',out]
            if fmt=='pptx':
                page=req.get('page',1)
                if type(page)!=int or not 1<=page<=10000:raise ValueError('Invalid slide number')
                cmd+=['--page',str(page)]
            if fmt=='pdf':
                if req.get('mixedRegion') is True:
                    if not req.get('crop'):raise ValueError('Mixed PDF import requires an explicit crop')
                    cmd=[PY,ROOT/'scripts/scene_bridge.py',f,'-o',out]
                page=req.get('page',1)
                if type(page)!=int or not 1<=page<=10000:raise ValueError('Invalid page number')
                cmd+=['--page',str(page)]
                crop=req.get('crop')
                if crop is not None:
                    if not isinstance(crop,list) or len(crop)!=4 or any(type(x) not in (int,float) or not -1e6<=x<=1e6 for x in crop):raise ValueError('Invalid PDF crop')
                    cmd+=['--crop',*map(str,crop)]
            result=run(cmd);return {'scene':json.loads(out.read_text()),'import_report':result.stdout[-4000:]}
        if route=='/api/export':
            fmt=req.get('format')
            if fmt not in ('svg','pdf','png','pptx'):raise ValueError('Unsupported output format')
            write_scene(src,req['source']);target=d/('figure.'+fmt);cmd=[NODE,ROOT/'bin/scene.mjs',src,'-o',target]
            if req.get('vectorOnly',True) and fmt!='png':cmd+=['--vector-only']
            if fmt=='png':
                dpi=req.get('dpi',300)
                if type(dpi)!=int or not 72<=dpi<=600:raise ValueError('Invalid DPI')
                cmd+=['--dpi',str(dpi)]
            result=run(cmd,150);data=target.read_bytes()
            if len(data)>MAX_RESULT:raise ValueError('Export size limit')
            return {'name':target.name,'data':base64.b64encode(data).decode('ascii'),'diagnostics':json.loads(result.stderr)}
        if route=='/api/refine':
            write_scene(src,req['source']);patch=d/'patch.json';target=req.get('autoTarget')
            if target is not None and (not isinstance(target,str) or not target or len(target)>128 or 'patch' in req):raise ValueError('Invalid auto target')
            data={} if target is not None else req['patch']
            if not isinstance(data,dict):raise ValueError('Invalid patch')
            body=json.dumps(data,ensure_ascii=False)
            if len(body)>4_000_000:raise ValueError('Patch size limit')
            patch.write_text(body,encoding='utf8');ref=d/'reference.image';ref.write_bytes(decode(req['reference'],15_000_000));digest=hashlib.sha256(ref.read_bytes()).hexdigest();report_dir=d/'report';cmd=[PY,ROOT/'scripts/refine.py',src,patch,'--reference',ref,'--reference-sha256',digest,'-o',out,'--report-dir',report_dir]
            if target is not None:
                cmd.remove(patch);cmd.append('--auto-target='+target)
            if req.get('allowMixed') is True:cmd+=['--allow-mixed']
            p=subprocess.run([str(x) for x in cmd],capture_output=True,text=True,timeout=180);report=report_dir/'report.json'
            if not report.exists():raise ValueError((p.stderr+'\n'+p.stdout)[-3000:])
            r=json.loads(report.read_text());return {'accepted':r['acceptance'],'scene':json.loads(out.read_text()) if r['acceptance'] and out.exists() else None,'report':r}
        raise ValueError('Unknown API')

class Handler(BaseHTTPRequestHandler):
    protocol_version='HTTP/1.0'
    server_version='Semagram-Local/'+VERSION
    def setup(self):super().setup();self.connection.settimeout(25)
    def allowed_host(self):return self.headers.get('Host') in {f'127.0.0.1:{self.server.server_port}',f'localhost:{self.server.server_port}'}
    def send_data(self,status,body,ctype):
        self.send_response(status);self.send_header('Content-Type',ctype);self.send_header('Content-Length',str(len(body)));self.send_header('Cache-Control','no-store');self.send_header('X-Content-Type-Options','nosniff');self.send_header('Referrer-Policy','no-referrer');self.send_header('X-Frame-Options','DENY');self.send_header('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://r2.scifig.org https://static.topconf-paper-figure-gallery.cn; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");self.end_headers();self.wfile.write(body)
    def send_json(self,status,data):self.send_data(status,json.dumps(data,ensure_ascii=False).encode('utf8'),'application/json; charset=utf-8')
    def do_GET(self):
        if not self.allowed_host():self.send_json(403,{'error':'Host rejected'});return
        route=urlsplit(self.path).path
        if route=='/api/capabilities':self.send_json(200,{'version':VERSION,'token':TOKEN,'localOnly':True,'originals':(ROOT/'benchmark/originals/manifest.json').exists(),'formats':['svg','pdf','png','pptx'],'imports':['svg','pdf','pptx'],'refine':True,'boolean':True,'autoPosition':True});return
        files={'/':'semagram_scene.html','/semagram_scene.html':'semagram_scene.html','/semagram.html':'semagram.html','/benchmark/index.html':'benchmark/index.html'}
        if route not in files or not (ROOT/files[route]).exists():self.send_json(404,{'error':'Not found'});return
        self.send_data(200,(ROOT/files[route]).read_bytes(),'text/html; charset=utf-8')
    def do_POST(self):
        route=urlsplit(self.path).path
        origins={f'http://127.0.0.1:{self.server.server_port}',f'http://localhost:{self.server.server_port}'}
        if not self.allowed_host() or self.headers.get('Origin') not in origins or not secrets.compare_digest(self.headers.get('X-Semagram-Token',''),TOKEN):self.send_json(403,{'error':'Local same-origin token required'});return
        if self.headers.get('Transfer-Encoding') or self.headers.get('Content-Type','').split(';')[0]!='application/json':self.send_json(415,{'error':'JSON with explicit length required'});return
        try:n=int(self.headers.get('Content-Length','0'))
        except ValueError:n=0
        if not 0<n<=MAX_BODY:self.send_json(413,{'error':'Request size limit'});return
        if not SLOTS.acquire(blocking=False):self.send_json(429,{'error':'Local worker limit; retry manually'});return
        try:
            body=self.rfile.read(n)
            if len(body)!=n:raise ValueError('Truncated request')
            req=json.loads(body);self.send_json(200,call_api(route,req))
        except (ValueError,KeyError,TypeError,subprocess.TimeoutExpired,UnicodeError) as e:self.send_json(422,{'error':str(e)[:5000]})
        except Exception as e:self.send_json(500,{'error':'Local backend failed: '+str(e)[:1000]})
        finally:SLOTS.release()

def main():
    p=argparse.ArgumentParser();p.add_argument('--port',type=int,default=8765);a=p.parse_args()
    if not 1024<=a.port<=65535:raise SystemExit('Use port 1024–65535')
    if not (ROOT/'semagram_scene.html').exists():raise SystemExit('Run npm run build first')
    server=ThreadingHTTPServer(('127.0.0.1',a.port),Handler);server.daemon_threads=True;print(f'Semagram local studio: http://127.0.0.1:{a.port}/',flush=True)
    try:server.serve_forever()
    except KeyboardInterrupt:pass
    finally:server.server_close()
if __name__=='__main__':main()
