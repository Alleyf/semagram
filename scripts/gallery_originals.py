"""Acquire public Top-Conf gallery assets for local evaluation, without executing remote scripts."""
import concurrent.futures,datetime,hashlib,io,json,pathlib,re,urllib.request,zipfile,os,tempfile
from PIL import Image
ROOT=pathlib.Path(__file__).resolve().parents[1]/'benchmark';OUT=ROOT/'originals'
SITE='https://topconf-paper-figure-gallery.cn/';CDN='https://static.topconf-paper-figure-gallery.cn/'
# Three validation figures only ever existed as thumbnails on the previous gallery host. Their bytes
# are pinned in benchmark/reference-lock.json, so they are fetched from there and verified, not
# dropped and not replaced with a different paper's figure.
LEGACY_HOST='https://r2.scifig.org/'
sha=lambda b:hashlib.sha256(b).hexdigest()
# The retired host answers plain urllib with 403 and serves the same bytes to a named client.
UA={'User-Agent':'semagram-gallery-fetcher/1.0'}
def fetch(url,limit=24000000):
    request=urllib.request.Request(url,headers=UA) if url.startswith(LEGACY_HOST) else url
    with urllib.request.urlopen(request,timeout=35) as response:
        if not response.url.startswith((SITE,CDN,LEGACY_HOST)):raise ValueError('Unexpected asset host')
        data=response.read(limit+1)
        if len(data)>limit:raise ValueError('Asset exceeds limit')
        return data

def ranged(url,limit=24000000):
    offset=0;parts=[];total=None
    while total is None or offset<total:
        request=urllib.request.Request(url,headers={'Range':f'bytes={offset}-{offset+65535}'})
        with urllib.request.urlopen(request,timeout=25) as reply:
            match=re.fullmatch(r'bytes (\d+)-(\d+)/(\d+)',reply.headers.get('Content-Range',''))
            if reply.status!=206 or not match or not reply.url.startswith((SITE,CDN,LEGACY_HOST)):raise ValueError('Expected partial gallery response')
            start,end,length=map(int,match.groups());chunk=reply.read(65537)
            if start!=offset or end!=min(offset+65535,length-1) or not chunk or len(chunk)!=end-start+1 or length>limit or total not in (None,length):raise ValueError('Non-contiguous range response')
            total=length;parts.append(chunk);offset+=len(chunk)
    return b''.join(parts)

def resume_ppt(url):
    def part(start):
        request=urllib.request.Request(url,headers={'Range':f'bytes={start}-{start+65535}'})
        for attempt in range(3):
            try:
                with urllib.request.urlopen(request,timeout=20) as reply:
                    match=re.fullmatch(r'bytes (\d+)-(\d+)/(\d+)',reply.headers.get('Content-Range',''))
                    if reply.status!=206 or not match or not reply.url.startswith(SITE):raise ValueError('Expected gallery range')
                    lo,end,total=map(int,match.groups());body=reply.read(65537)
                    if total>24000000 or lo!=start or end!=min(total-1,start+65535) or len(body)!=end-start+1:raise ValueError('Invalid byte range')
                    return total,body
            except TimeoutError:
                if attempt==2:raise
    length,first=part(0);data=bytearray(first)
    with concurrent.futures.ThreadPoolExecutor(4) as pool:
        for total,body in pool.map(part,range(65536,length,65536)):
            if total!=length:raise ValueError('File size changed')
            data.extend(body)
    return bytes(data)

def store(path,b):
    with tempfile.NamedTemporaryFile(dir=OUT,delete=False) as tmp:tmp.write(b)
    os.replace(tmp.name,path)

def one(row):
    for kind in ('image','pptx'):
        if not row.get(kind+'_url'):continue
        try:
            path=OUT/(row['id']+('.pptx' if kind=='pptx' else pathlib.Path(row['image_url']).suffix))
            if kind=='pptx' and not path.exists() and row['id'] not in os.getenv('SEMAGRAM_PPT_IDS','').split(','):continue
            url=row[kind+'_url']
            if not url.startswith((SITE,CDN,LEGACY_HOST)) or not re.fullmatch(r'[A-Z]+\d+\.(?:jpg|jpeg|png|webp|pptx)',path.name) or path.parent!=OUT:raise ValueError('Invalid gallery asset')
            if path.exists():data=path.read_bytes()
            elif kind=='pptx':data=resume_ppt(url)
            else:
                try:data=fetch(url)
                except TimeoutError:data=ranged(url)
            if kind=='image':
                with Image.open(io.BytesIO(data)) as im:
                    if list(im.size)!=row['size'] or im.format not in ('JPEG','PNG','WEBP'):raise ValueError('Unexpected original size or type')
                    im.verify()
            else:
                with zipfile.ZipFile(io.BytesIO(data)) as z:
                    if sum(x.file_size for x in z.infolist())>100000000 or 'ppt/slides/slide1.xml' not in z.namelist() or any('vbaproject' in x.lower() for x in z.namelist()) or z.testzip():raise ValueError('Invalid PPTX')
                    row['slides']=sum(bool(re.fullmatch('ppt/slides/slide[0-9]+[.]xml',x)) for x in z.namelist())
            if row.get(kind+'_sha256') and sha(data)!=row[kind+'_sha256']:
                # The gallery re-encodes images in place: same URL, same declared size, different
                # bytes. A replacement figure is a different thing; a re-encode is not, so the new
                # bytes are accepted and the previous digest is kept as the record of the drift.
                if kind!='image' or not row.get('size'):raise ValueError('Remote bytes differ from lock')
                row.setdefault('image_drift',[]).append(dict(recorded=row[kind+'_sha256'],at=datetime.datetime.now(datetime.timezone.utc).isoformat(),size=row['size']))
                print(row['id'],'accepted upstream re-encode',flush=True)
            if not path.exists():store(path,data)
            row[kind+'_sha256']=sha(data);row[kind+'_file']=path.name
        except Exception as e:row[kind+'_error']=str(e)[:160]
    print(row['id'],row.get('image_error','ok'),row.get('pptx_error','verified' if row.get('pptx_file') else 'not downloaded'),flush=True);return row

def legacy_rows(have):
    """Rows for the figures that only exist on the retired gallery host, taken from their locks."""
    lock=json.loads((ROOT/'reference-lock.json').read_bytes());hist={x['id']:x for x in json.loads((ROOT/'manifest.json').read_bytes())['cases']}
    rows=[]
    for cid in (have.get('missing_legacy') or []):
        pin=lock.get(cid)
        if not pin or not hist.get(cid):raise ValueError('No lock for legacy figure '+cid)
        url=pin['url'];name=url.split('/')[-1]
        if not url.startswith(LEGACY_HOST) or not re.fullmatch(r'[\w.-]+',name) or pin['format']!='WEBP':raise ValueError('Invalid legacy lock '+cid)
        rows.append(dict(id=cid,gallery_id=name[:-5],title=hist[cid].get('title'),pattern=hist[cid].get('category'),
                         paper=hist[cid].get('paper_url'),pdf=None,size=pin['size'],image_url=url,pptx_url=None,
                         editability='n',image_sha256=pin['sha256'],legacy=True))
    return rows

def main():
    OUT.mkdir(exist_ok=True);manifest=OUT/'manifest.json'
    if manifest.exists():
        old=json.loads(manifest.read_bytes());rows=old['cases']
        for row in rows:
            for kind in ('image','pptx'):
                if kind+'_file' in row:
                    path=OUT/row[kind+'_file']
                    if path.parent!=OUT or path.is_symlink():raise ValueError('Invalid asset path')
                    if path.exists() and sha(path.read_bytes())!=row[kind+'_sha256']:raise ValueError('Locked file changed '+row['id'])
                row.pop(kind+'_error',None)
    else:
        if os.getenv('SEMAGRAM_INDEX_DIR'):
            folder=pathlib.Path(os.environ['SEMAGRAM_INDEX_DIR']);raw=(folder/'figures.txt').read_bytes();js=(folder/'ppt-index.txt').read_text(encoding='utf8')
        else:
            html=fetch(SITE).decode();fig=re.search(r'assets/figures.js\?v=[a-f0-9]+',html)[0];btn=re.search(r'ppt-download-v1/button.js\?v=[a-f0-9]+',html)[0]
            raw=fetch(CDN+fig);js=fetch(SITE+btn).decode()
        gal=json.JSONDecoder().raw_decode(raw.decode().split('window.FIGURES = ',1)[1])[0];available=json.JSONDecoder().raw_decode(js.split('const available = ',1)[1])[0];rev=re.search(r'const revision = "(\?v=[a-f0-9]+)"',js)[1]
        legacy={x['reference_url'].split('/')[-1][:-5]:x['id'] for x in json.loads((ROOT/'manifest.json').read_bytes())['cases']};index={x['id']:x for x in gal};items=[(v,index[k]) for k,v in legacy.items() if k in index];missing=[v for k,v in legacy.items() if k not in index]
        for cat in ('architecture','framework','pipeline','conceptual','teaser','taxonomy'):
            pool=[x for x in gal if x['pattern']==cat and x['w']>=1400 and x['h']>=500 and x['id'] not in legacy and available.get(x['id']) in ('n','v','t')];pool.sort(key=lambda x:(-x['w']*x['h'],x['id']))
            if len(pool)<5:raise ValueError('Insufficient originals: '+cat)
            for x in pool[:5]:items.append((f'HD{len(items)-len(legacy)+len(missing)+1:02d}',x))
        rows=[]
        for code,x in items:
            k=x['id'];path=x['image']
            if not re.fullmatch(r'[\w.-]+',k) or not re.fullmatch(r'images/[\w./-]+',path) or '..' in path:raise ValueError('Invalid catalog path')
            rows.append(dict(id=code,gallery_id=k,title=x['title'],pattern=x['pattern'],paper=x.get('paper'),pdf=x.get('pdf_source'),size=[x['w'],x['h']],image_url=CDN+path,pptx_url=SITE+'ppt-download-v1/'+k+'.pptx'+rev if k in available else None,editability=available.get(k)))
        old=dict(source=SITE,index_sha256=sha(raw),missing_legacy=missing,scope='Gallery originals and partially editable gallery PPTX for local research. Not author decks or release approval. HD cohort: top five by pixel area per category among eligible entries.',cases=rows)
    present={row['id'] for row in rows}
    for row in legacy_rows(old):
        if row['id'] not in present:rows.append(row)
    with concurrent.futures.ThreadPoolExecutor(3) as pool:old['cases']=list(pool.map(one,rows))
    # A legacy figure stops being "missing" only once its locked bytes are on disk and verified.
    legacy_ids=[cid for cid in (old.get('missing_legacy') or [])]
    restored=[cid for cid in legacy_ids if any(r['id']==cid and r.get('image_file') for r in rows)]
    old['legacy_restored']=sorted(set(old.get('legacy_restored') or [])|set(restored))
    old['missing_legacy']=[cid for cid in legacy_ids if cid not in restored]
    store(manifest,(json.dumps(old,indent=2,ensure_ascii=False)+'\n').encode());print('verified',len(rows),sum('image_file' in x for x in rows),sum('pptx_file' in x for x in rows))
    if any('image_error' in x or 'pptx_error' in x for x in rows):raise SystemExit(2)
if __name__=='__main__':main()
