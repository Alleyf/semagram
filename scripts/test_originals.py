"""Live localhost test for the locked gallery and reference overlay."""
import json,os,pathlib,socket,subprocess,sys,shutil
from playwright.sync_api import sync_playwright,expect
root=pathlib.Path(__file__).resolve().parents[1]
items=json.loads((root/'benchmark/originals/manifest.json').read_bytes())['cases']
with socket.socket() as sock:
    sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
server=subprocess.Popen([sys.executable,root/'scripts/studio_server.py','--port',str(port)],stdout=subprocess.PIPE,text=True)
try:
    assert 'Semagram local studio' in server.stdout.readline()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or shutil.which('chromium'),headless=True)
        page=browser.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.goto(f'http://127.0.0.1:{port}/',wait_until='networkidle')
        for cid in ['A01','HD01','HD30']:
            row=next(x for x in items if x['id']==cid);page.locator('#benchmark').select_option(cid)
            expect(page.locator('#referenceInfo')).to_be_visible()
            expect(page.locator('#referenceInfo')).to_contain_text('原图')
            page.get_by_role('button',name='载入原图').click();expect(page.locator('#status')).to_contain_text(cid)
            im=page.locator('#refImg');expect(im).to_have_count(1);assert im.evaluate('async e=>{await e.decode();return [e.naturalWidth,e.naturalHeight]}')==row['size']
            print('PASS',cid,row['size'])
        page.locator('#benchmark').select_option('F02')
        expect(page.locator('#referenceInfo')).to_contain_text('仅缩略图')
        assert not errors,errors
        sample=root/'benchmark/originals/A01.pptx'
        if sample.is_file():
            page.on('dialog',lambda dialog:dialog.accept('1'))
            page.locator('#vectorFile').set_input_files(str(sample))
            expect(page.locator('#artboard svg text')).to_have_count(108,timeout=30000)
            expect(page.locator('#artboard svg image')).to_have_count(15)
            assert not errors,errors
            print('PASS A01 editable PPTX')
        browser.close()
finally:
    server.terminate();server.wait(timeout=10)
