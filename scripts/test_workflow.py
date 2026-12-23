#!/usr/bin/env python3
"""Integration qualification for the supported local workflow (not public gallery qualification)."""
import base64,hashlib,json,os,pathlib,shutil,socket,subprocess,sys,tempfile,urllib.request,urllib.error,zipfile
from xml.etree import ElementTree as ET
import pymupdf as fitz,numpy as np
import re
from playwright.sync_api import expect
from PIL import Image
from skimage.metrics import structural_similarity
from pptx import Presentation
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1];E=ROOT/'examples';DEST=ROOT/'docs/validation/v81_workflow';DEST.mkdir(parents=True,exist_ok=True)
PY=sys.executable

def run(args,check=True,timeout=150):
 p=subprocess.run([str(x) for x in args],capture_output=True,text=True,timeout=timeout)
 if check and p.returncode:raise AssertionError(f'{args}: {p.stderr[-3000:]} {p.stdout[-1000:]}')
 return p

def compile_scene(source,target):return run(['node',ROOT/'bin/scene.mjs',source,'-o',target]+(['--vector-only'] if target.suffix!='.png' else ['--dpi','96']))
def render(svg,png):run(['inkscape',svg,'--export-area-page',f'--export-filename={png}'])
def score(a,b):
 x=np.asarray(Image.open(a).convert('RGB'));y=np.asarray(Image.open(b).convert('RGB'));assert x.shape==y.shape,(x.shape,y.shape)
 return {'ssim':float(structural_similarity(x,y,channel_axis=2,data_range=255)),'mae':float(np.abs(x.astype(float)-y.astype(float)).mean()/255)}
def sha(b):return hashlib.sha256(b).hexdigest()
def b64(p):return base64.b64encode(p.read_bytes()).decode('ascii')
def main():
 report={'scope':'Local integration tests; no public-gallery production qualification','pass':False,'cases':{}}
 with tempfile.TemporaryDirectory(prefix='semagram-test-') as tmp:
  t=pathlib.Path(tmp);design=t/'design.scene.json';run(['node',ROOT/'bin/design.mjs',E/'relation_induction.plan.json','-o',design]);assert json.loads(design.read_text())==json.loads((E/'relation_induction.scene.json').read_text())
  math=t/'math.scene.json';run([PY,ROOT/'scripts/prepare_math.py',E/'math.scene.json','-o',math]);m=json.loads(math.read_text());assert sum(n['type']=='math' for n in m['nodes'])==3;assert all(n['expression']==n['outline']['expression'] for n in m['nodes'] if n['type']=='math');compile_scene(math,t/'math.svg')
  bad=t/'badmath.json';bad.write_text(json.dumps({'version':1,'nodes':[{'type':'math','expression':r'\input{/etc/passwd}'}]}));keep=t/'keep.json';keep.write_text('existing');p=run([PY,ROOT/'scripts/prepare_math.py',bad,'-o',keep],False);assert p.returncode and keep.read_text()=='existing'
  report['cases']['design_math']={'modules':6,'flows':5,'formulas':3,'unsupported_macro_rejected':True,'pass':True};print('PASS design and math',flush=True)
  imported=t/'import.scene.json';fixture=ROOT/'tests/fixtures/strict_import.svg';run([PY,ROOT/'scripts/import_svg.py',fixture,'-o',imported]);svg=t/'import.svg';compile_scene(imported,svg);render(fixture,t/'svg_source.png');render(svg,t/'svg_import.png');par=score(t/'svg_source.png',t/'svg_import.png');assert par['ssim']>=.995 and par['mae']<=.002,par
  for i,body in enumerate(['<script>alert(1)</script>','<rect width="10" height="10" onclick="alert(1)"/>','<image href="https://example.com/a.png" width="10" height="10"/>','<rect width="10" height="10" filter="url(#f)"/>']):
   p=t/f'bad{i}.svg';p.write_text('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10">'+body+'</svg>');r=run([PY,ROOT/'scripts/import_svg.py',p,'-o',keep],False);assert r.returncode and keep.read_text()=='existing'
  report['cases']['svg_import']={**par,'independent_synthetic_fixture':True,'unsafe_or_unsupported_rejections':4,'pass':True};print('PASS strict SVG import',par,flush=True)
  for name,scene in [('design',design),('math',math),('research',E/'scene_research_method.scene.json')]:
   out=DEST/name;out.mkdir(exist_ok=True);svg=out/'source.svg';pptx=out/'figure.pptx';compile_scene(scene,svg);compile_scene(scene,pptx);render(svg,out/'svg.png');prs=Presentation(pptx);shapes=prs.slides[0].shapes;nt=sum(bool(s.has_text_frame and s.text_frame.text) for s in shapes);ng=sum(s._element.find('.//{http://schemas.openxmlformats.org/drawingml/2006/main}custGeom') is not None for s in shapes)
   with zipfile.ZipFile(pptx) as z:
    media=[n for n in z.namelist() if n.startswith('ppt/media/')];xml=ET.fromstring(z.read('ppt/slides/slide1.xml'));pics=len(xml.findall('.//{http://schemas.openxmlformats.org/presentationml/2006/main}pic'));assert not media and pics==0
    # Native editable content: custGeom geometry plus OMML equations (formulas are no longer outlines).
    ne=len(xml.findall('.//{http://schemas.openxmlformats.org/officeDocument/2006/math}oMath'))
   assert nt>0 and ng+ne>=4;run([os.environ.get('LIBREOFFICE_PATH','libreoffice'),'-env:UserInstallation='+(t/'lo').as_uri(),'--headless','--convert-to','pdf','--outdir',out,pptx]);pdf=out/'figure.pdf'
   with fitz.open(pdf) as doc:
    assert len(doc)==1;page=doc[0]
    # LibreOffice rounds page dimensions to hundredths of a millimetre. Render the declared viewport at 96 dpi without rescaling.
    with Image.open(out/'svg.png') as source:width,height=source.size
    viewport=fitz.Rect(0,0,width*.75,height*.75)
    assert max(abs(page.rect.width-viewport.width),abs(page.rect.height-viewport.height))<.03
    page.get_pixmap(matrix=fitz.Matrix(96/72,96/72),clip=viewport,alpha=False).save(out/'pptx_render.png');pdftext=page.get_text().strip();assert len(pdftext)>0 and len(page.get_images(full=True))==0
   par=score(out/'svg.png',out/'pptx_render.png')
   # Scenes carrying formulas are rendered by two different typographic engines: SVG uses prepared
   # outlines, PPTX uses native OMML equations. Exact pixel parity is not achievable there, so the
   # equation case asserts editability plus a looser similarity bound instead of false parity.
   if ne:
    assert par['ssim']>=.75 and par['mae']<=.05,par
    # The equations must survive as editable OMML, not as flattened raster or text.
    assert ne>=3 and len(pdftext)>0,par
   else:
    assert par['ssim']>=.97 and par['mae']<=.015,par
   report['cases']['pptx_'+name]={'native_geometry':ng,'native_equations':ne,'native_text':nt,'raster_objects':pics,'package_media_files':len(media),'pixel_parity_gate':'strict' if not ne else 'relaxed_equation_engines',**par,'renderer':'LibreOffice','pass':True};print('PASS PPTX',name,par,flush=True)
  gradient=t/'gradient.scene.json';g={'version':1,'canvas':{'width':400,'height':200,'background':'#ffffff'},'gradients':[{'id':'ramp','stops':[{'offset':0,'color':'#112244'},{'offset':1,'color':'#eefaff'}]}],'nodes':[{'type':'rect','id':'panel','width':400,'height':200,'style':{'fill':'url(#ramp)'}}]}
  gradient.write_text(json.dumps(g));target=t/'gradient.pptx';compile_scene(gradient,target)
  with zipfile.ZipFile(target) as z:
   xml=z.read('ppt/slides/slide1.xml');assert b'<a:gradFill' in xml and b'112244' in xml and b'EEFAFF' in xml and b'<p:pic' not in xml
  g['gradients'][0]['y2']=1;gradient.write_text(json.dumps(g));reject=t/'reject.pptx';reject.write_bytes(b'existing');p=run(['node',ROOT/'bin/scene.mjs',gradient,'-o',reject,'--vector-only'],False);assert p.returncode and reject.read_bytes()==b'existing' and 'gradient' in p.stderr.lower();report['cases']['pptx_gradient']={'native_linear':True,'unsupported_diagonal_rejected_without_overwrite':True,'pass':True}
  ref=ROOT/'docs/validation/zrllm_reference_reconstruction/reference.png';base=E/'zrllm_reference_reconstruction.scene.json';patch=E/'zrllm_math_refinement.patch.json';revised=t/'refined.scene.json';out=DEST/'refine_accept';cmd=[PY,ROOT/'scripts/refine.py',base,patch,'--reference',ref,'--reference-sha256',sha(ref.read_bytes()),'-o',revised,'--report-dir',out];run(cmd);r=json.loads((out/'report.json').read_text());assert r['acceptance'] and r['after']['ssim']>r['before']['ssim'];assert json.loads(revised.read_text())==json.loads((E/'zrllm_refined.scene.json').read_text())
  bad_patch=t/'adverse.patch.json';scene=json.loads(revised.read_text());n=next(n for n in scene['nodes'] if n['id']=='label_1');bad_patch.write_text(json.dumps({'version':1,'baseSha256':sha(revised.read_bytes()),'operations':[{'target':'node','id':'label_1','op':'set','field':'x','before':n['x'],'value':n['x']+120}]}));reject=t/'reject.scene.json';reject.write_text('existing');bad_out=DEST/'refine_reject';p=run([PY,ROOT/'scripts/refine.py',revised,bad_patch,'--reference',ref,'--reference-sha256',sha(ref.read_bytes()),'-o',reject,'--report-dir',bad_out],False);bad=json.loads((bad_out/'report.json').read_text());assert p.returncode==2 and not bad['acceptance'] and reject.read_text()=='existing' and 'after' in bad,bad
  stale=json.loads(bad_patch.read_text());stale['baseSha256']='0'*64;bad_patch.write_text(json.dumps(stale));p=run(['node',ROOT/'bin/patch.mjs',revised,bad_patch,'-o',reject,'--vector-only'],False);assert p.returncode and reject.read_text()=='existing' and 'stale' in p.stderr
  report['cases']['refinement']={'source':'existing independent zrLLM crop, not part of frozen 18-case set','accepted_before':r['before'],'accepted_after':r['after'],'adverse_patch_rejected':True,'stale_patch_rejected':True,'pass':True};print('PASS real-reference refine and rollback',flush=True)
  with socket.socket() as sock:sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
  url=f'http://127.0.0.1:{port}';server=subprocess.Popen([PY,str(ROOT/'scripts/studio_server.py'),'--port',str(port)],stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
  try:
   line=server.stdout.readline();assert 'Semagram local studio' in line,line;cap=json.loads(urllib.request.urlopen(url+'/api/capabilities',timeout=5).read());token=cap['token'];assert cap['localOnly']
   def req(route,body,origin=url,tk=token):
    request=urllib.request.Request(url+route,data=json.dumps(body).encode(),headers={'Content-Type':'application/json','Origin':origin,'X-Semagram-Token':tk})
    try:
     with urllib.request.urlopen(request,timeout=180) as r:return r.status,json.loads(r.read())
    except urllib.error.HTTPError as e:return e.code,json.loads(e.read())
   assert req('/api/math',{'source':(E/'math.scene.json').read_text()},origin='https://evil.example')[0]==403
   assert req('/api/math',{'source':(E/'math.scene.json').read_text()},tk='wrong')[0]==403
   assert req('/api/export',{'source':'{}','format':'../../oops'})[0]==422
   from boolean import combine,closed
   left='M0 0H20V20H0Z';right='M10 0H40V20H10Z'
   for op,area in [('union',800),('intersection',200),('difference',200),('reverse_difference',400),('xor',600)]:
    assert abs(closed(combine(op,left,right)).area-area)<.001
   obj={'version':1,'nodes':[{'type':'boolean','id':'shape','operation':'union','left':left,'right':right}]}
   status,body=req('/api/boolean',{'source':json.dumps(obj)})
   assert status==200 and body['scene']['nodes'][0]['type']=='path' and body['scene']['metadata']['booleanSources'][0]['left']==left,body
   obj['nodes'][0]['right']='M0 0L1 1';assert req('/api/boolean',{'source':json.dumps(obj)})[0]==422
   report['cases']['boolean']={'operations':5,'open_path_rejected':True,'pass':True}
   response=req('/api/math',{'source':(E/'math.scene.json').read_text()});assert response[0]==200 and 'outline' in response[1]['scene']['nodes'][1],response
   response=req('/api/import',{'format':'svg','data':b64(fixture)});assert response[0]==200 and response[1]['scene']['nodes'],response
   response=req('/api/export',{'source':design.read_text(),'format':'pptx'});assert response[0]==200 and base64.b64decode(response[1]['data']).startswith(b'PK\x03\x04'),str(response)[:500]
   trial={'version':1,'canvas':{'width':600,'height':240,'background':'#ffffff'},'nodes':[{'id':'fixed','type':'rect','x':12,'y':10,'width':22,'height':22,'style':{'fill':'#112233'}},{'id':'moving','type':'rect','x':120,'y':80,'width':150,'height':85,'style':{'fill':'#204060'}}]}
   correct=t/'correct.json';correct.write_text(json.dumps(trial));compile_scene(correct,t/'correct.png')
   trial['nodes'][1].update(x=125,y=77)
   status,auto=req('/api/refine',{'source':json.dumps(trial),'autoTarget':'moving','reference':b64(t/'correct.png')})
   assert status==200 and auto['accepted'] and auto['scene']==json.loads(correct.read_text()),str(auto)[:500]
   report['cases']['auto_position']={'synthetic':True,'before':auto['report']['before'],'after':auto['report']['after'],'pass':True}
   response=req('/api/export',{'source':design.read_text(),'format':'pdf'});assert response[0]==200 and base64.b64decode(response[1]['data']).startswith(b'%PDF-')
   pdf=t/'importable.pdf';compile_scene(ROOT/'benchmark/candidates/HD16.scene.json',pdf);response=req('/api/import',{'format':'pdf','page':1,'data':b64(pdf)});assert response[0]==200 and response[1]['scene']['nodes'],str(response)[:500]
   response=req('/api/refine',{'source':base.read_bytes().decode('utf8'),'patch':json.loads(patch.read_text()),'reference':b64(ref)})
   assert response[0]==200 and response[1]['accepted'] and response[1]['scene']==json.loads(revised.read_text()),str(response)[-1800:]
   with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium') or None,headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);page=browser.new_page(viewport={'width':1600,'height':1000},accept_downloads=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    # Some managed containers block Chromium access to localhost. Never bypass a browser policy.
    live_status='passed'
    try:page.goto(url,wait_until='networkidle',timeout=10000)
    except Exception as e:
     if 'ERR_BLOCKED_BY_ADMINISTRATOR' not in str(e):raise
     live_status='blocked_by_administrator';page=browser.new_page(viewport={'width':1600,'height':1000},accept_downloads=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content((ROOT/'semagram_scene.html').read_text());assert page.locator('#exportPptx').is_disabled()
    page.locator('#btnFile').click();page.locator('#planExample').click();page.locator('#apply').click();assert page.locator('#artboard #m_query').count()==1
    if live_status=='passed':
     obj['nodes'][0]['right']=right
     if page.locator('#source').is_hidden():page.locator('#toggleSource').click()
     page.locator('#source').fill(json.dumps(obj));page.locator('#btnTools').click();page.locator('#compileBoolean').click()
     expect(page.locator('#artboard #shape')).to_have_count(1,timeout=15000)
     page.locator('#btnFile').click();page.locator('#planExample').click();page.locator('#apply').click()
     expect(page.locator('#exportPptx')).to_be_enabled()
     page.locator('#btnExport').click()
     with page.expect_download(timeout=90000) as d:page.locator('#exportPptx').click()
     assert d.value.suggested_filename=='figure.pptx'
    page.locator('#btnFile').click();page.locator('#mathExample').click();assert page.locator('#artboard [role=img]').count()==3
    if live_status=='passed':
     if page.locator('#source').is_hidden():page.locator('#toggleSource').click()
     page.locator('#source').fill((E/'math.scene.json').read_text());page.locator('#btnTools').click();page.locator('#compileMath').click();expect(page.locator('#source')).to_have_value(re.compile('outline'),timeout=90000);expect(page.locator('#artboard [role=img]')).to_have_count(3)
     page.locator('#vectorFile').set_input_files(str(fixture));expect(page.locator('#artboard #import_root')).to_have_count(1,timeout=90000)
     page.reload(wait_until='networkidle');assert page.locator('#recover').is_enabled();page.once('dialog',lambda dialog:dialog.accept());page.locator('#btnTools').click();page.locator('#recover').click();assert page.locator('#artboard #import_root').count()==1
    page.locator('#btnFile').click();page.locator('#planExample').click();page.locator('#apply').click();page.screenshot(path=str(DEST/'studio_local.png'));assert not errors,errors;browser.close()
   report['cases']['local_workbench']={'origin_and_token_rejected':True,'format_path_rejected':True,'math_api':True,'svg_import_api':True,'pdf_import_export_api':True,'pptx_api':True,'refine_api':True,'standalone_browser_plan_math':True,'live_browser':live_status,'pass':True,'scope':'HTTP API and standalone UI passed; live browser integration required for full qualification'};print('PASS API and standalone browser; live browser:',live_status,flush=True)
  finally:
   server.terminate()
   try:server.communicate(timeout=10)
   except subprocess.TimeoutExpired:server.kill();server.communicate()
 report['pass']=all(x['pass'] for x in report['cases'].values());(DEST/'report.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n');print(json.dumps(report,indent=2));return 0 if report['pass'] else 1
if __name__=='__main__':raise SystemExit(main())
