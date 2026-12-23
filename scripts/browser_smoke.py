from playwright.sync_api import sync_playwright
from pathlib import Path
import json, os, shutil
root=Path(__file__).resolve().parent.parent
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or shutil.which('chromium') or None,headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':1536,'height':900},accept_downloads=True)
 # A benchmark candidate that carries raster images asks before switching the viewer to mixed
 # mode; the smoke run wants that load to happen, so accept every dialog it raises.
 page.on('dialog',lambda d:d.accept())
 errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
 page.set_content((root/'semagram_scene.html').read_text());page.locator('#artboard svg').wait_for()
 assert page.locator('#stats').inner_text().startswith('78'), page.locator('#status').inner_text()
 assert page.locator('main.src-collapsed').count()==1 and not page.locator('#source').is_visible()
 page.locator('#tree button').first.click();page.wait_for_timeout(100)
 vp=page.locator('#viewport').bounding_box();page.mouse.move(vp['x']+vp['width']/2,vp['y']+vp['height']/2);page.mouse.wheel(0,-400);page.wait_for_timeout(120)
 assert page.locator('#zoomVal').inner_text()!='100%' and 'scale(' in page.locator('#canvas').get_attribute('style')
 align=page.evaluate("""()=>{const el=document.querySelector('#artboard svg [data-selected]'),b=document.querySelector('.sel-box');if(!el||!b)return 999;const a=el.getBoundingClientRect(),c=b.getBoundingClientRect();return Math.max(Math.abs(a.left-c.left),Math.abs(a.top-c.top),Math.abs(a.right-c.right),Math.abs(a.bottom-c.bottom))}""")
 assert align<=1.0, f'selection box drifted by {align}px at zoom'
 page.locator('#zoomFit').click();assert page.locator('#zoomVal').inner_text()=='100%' and 'scale(1)' in page.locator('#canvas').get_attribute('style')
 page.locator('#validate').click();print('geometry:',page.locator('#status').inner_text())
 page.locator('#insert').click();assert page.locator('#selection').inner_text()=='shape_1';assert page.locator('#artboard #shape_1').count()==1
 page.locator('#undo').click();assert page.locator('#artboard #shape_1').count()==0
 page.locator('#redo').click();assert page.locator('#artboard #shape_1').count()==1
 page.locator('#btnExport').click()
 with page.expect_download() as d:page.locator('#export').click()
 assert d.value.suggested_filename=='figure.svg'
 page.locator('#btnFile').click();page.locator('#new').click();page.screenshot(path=str(root/'docs/validation/semagram_scene.png'))
 page.locator('#toggleSource').click();assert page.locator('#source').is_visible();assert page.locator('main.src-collapsed').count()==0
 page.locator('#source').fill('{');page.locator('#apply').click();assert page.locator('#status').get_attribute('class')=='bad';assert page.locator('#artboard svg').count()==1
 page.locator('#collapseSource').click();assert not page.locator('#source').is_visible();assert page.locator('main.src-collapsed').count()==1
 page.locator('#btnFile').click();page.locator('#new').click();page.locator('#btnRef').click();page.locator('#referenceFile').set_input_files(str(root/'docs/assets/zrllm_paper_ref.png'));assert page.locator('#refFrame').is_visible();assert page.locator('#refImg').get_attribute('src').startswith('blob:');assert page.locator('#artboard > img').count()==0;assert page.locator('#compare.layout-stack').count()==1 or page.locator('#compare.layout-side').count()==1
 assert page.locator('#refTools').is_visible() and page.locator('#refZoomVal').inner_text()=='100%'
 page.locator('#refZoomIn').click();page.locator('#refRotR').click();tf=page.locator('#refImg').evaluate('(e)=>e.style.transform');assert 'rotate(90deg)' in tf and 'scale(' in tf and '90°' in page.locator('#refZoomVal').inner_text()
 page.locator('#refReset').click();assert page.locator('#refZoomVal').inner_text()=='100%' and page.locator('#refImg').evaluate('(e)=>e.style.transform')=='translate(0px, 0px) rotate(0deg) scale(1)'
 page.locator('#layoutSwitch button[data-layout="side"]').click();assert page.locator('#compare.layout-side').count()==1
 page.locator('#layoutSwitch button[data-layout="stack"]').click();assert page.locator('#compare.layout-stack').count()==1
 page.locator('#btnRef').click();page.locator('#refMode').select_option('diff');page.wait_for_timeout(600)
 assert page.locator('#refFrame').is_hidden();assert page.locator('#diffPanel').is_visible()
 metrics=page.locator('#diffMetrics').inner_text();assert 'meanAbs' in metrics and 'inkIoU' in metrics and '—' not in metrics,metrics
 assert page.locator('#diffHot button').count()>0
 pix=page.evaluate("""()=>{const c=document.querySelector('#diffCanvas');const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let r=0,y=0;for(let i=0;i<d.length;i+=4){if(d[i]>200&&d[i+1]<120&&d[i+2]<120)r++;else if(d[i]>200&&d[i+1]>160&&d[i+2]<140)y++;}return {r,y}}""");assert pix['r']>0 and pix['y']>0,pix
 page.locator('#diffSub button[data-sub="overlay"]').click();page.wait_for_timeout(500)
 pix=page.evaluate("""()=>{const c=document.querySelector('#diffCanvas');const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let r=0,b=0,k=0;for(let i=0;i<d.length;i+=4){if(d[i]>180&&d[i+1]<90&&d[i+2]<110)r++;else if(d[i+2]>180&&d[i]<90)b++;else if(d[i]<60&&d[i+1]<60&&d[i+2]<60)k++;}return {r,b,k}}""");assert pix['r']>0 and pix['b']>0 and pix['k']>0,pix
 page.locator('#diffSub button[data-sub="split"]').click();page.wait_for_timeout(500)
 assert page.locator('#splitDivider').is_visible() and 'inset' in page.locator('#refOverlay').evaluate('(e)=>e.style.clipPath')
 page.locator('#diffSub button[data-sub="blink"]').click();page.wait_for_timeout(100);assert page.locator('#diffPanel').is_visible()
 page.locator('#diffSub button[data-sub="heatmap"]').click();page.wait_for_timeout(500)
 page.locator('#diffHot button').first.click();page.wait_for_timeout(600);assert page.locator('#zoomVal').inner_text()!='100%' and page.locator('#selection').inner_text()!='未选择图层'
 page.locator('#zoomFit').click()
 page.locator('#btnRef').click()
 page.locator('#clearRef').click();assert page.locator('#refFrame').is_hidden();assert page.locator('#artboard > img').count()==0;assert page.locator('#artboard > canvas').count()==0;assert page.locator('#layoutSwitch').is_hidden();assert page.locator('#refTools').is_hidden();assert page.locator('#diffPanel').is_hidden()
 page.locator('#benchmark').select_option('F01');assert page.locator('#loadBenchmark').is_enabled();assert page.locator('#referenceInfo').is_visible();assert page.locator('#loadOriginal').is_visible();page.locator('#loadBenchmark').click();assert page.locator('#stats').inner_text().startswith('332')
 page.locator('#benchmark').select_option('A02');assert page.locator('#loadBenchmark').is_disabled()
 page.locator('#btnFile').click();page.locator('#new').click();page.locator('#primitive').select_option('ellipse');page.locator('#insert').click();assert page.locator('#artboard #shape_2 ellipse').count()==1
 page.locator('#btnExport').click()
 with page.expect_download() as d:page.locator('#exportPng').click()
 assert d.value.suggested_filename=='figure.png'
 page.locator('#btnFile').click();page.locator('#new').click()
 page.set_content((root/'semagram.html').read_text());page.locator('#viewport svg').wait_for();res=page.evaluate("Semagram.compile('rsi_atom name=attn_heatmap x=10 y=10 w=32 h=32').missingAtoms");assert res==[]
 page.evaluate("""() => { const e=document.getElementById('dslInput');e.value='canvas w=300 h=180\\nrect id=test x=30 y=40 w=50 h=20';e.dispatchEvent(new Event('input')); }""")
 page.locator('#viewport [data-source-line] rect').first.dispatch_event('dblclick')
 assert page.locator('#dslInput').evaluate('(e)=>e.value.slice(e.selectionStart,e.selectionEnd)').startswith('rect id=test')
 page.evaluate(r"""() => {const e=document.getElementById('dslInput');e.value='canvas w=300 h=180\nrect id=fixed locked=1 x=30 y=40 w=50 h=20\nrect id=ghost hidden=1 x=80 y=60 w=20 h=20\nedge fixed -> ghost';e.dispatchEvent(new Event('input'));}""")
 fixed=page.locator('#viewport [data-id=fixed] rect').first
 fixed.wait_for()
 assert page.locator('#viewport [data-id=ghost],#layer_edges path').count()==0
 fixed.dispatch_event('pointerdown',{'clientX':20,'clientY':20})
 page.mouse.move(100,90);page.mouse.up()
 assert 'locked=1 x=30 y=40' in page.locator('#dslInput').input_value()
 assert not errors,errors
 print('PASS Chromium: scene open, geometry, insertion, undo/redo, export, invalid-source recovery, reference overlay + pixel diff (heatmap/overlay/split/blink/hotspot), public benchmark selection, ellipse insert, PNG export, legacy registry')
 b.close()
