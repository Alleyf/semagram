// Read horizontal advances from installed system fonts only. No font binaries are distributed.
import fs from 'node:fs';
import path from 'node:path';
const cache=new Map();
function readFace(file) {
  const buf=fs.readFileSync(file),u16=p=>buf.readUInt16BE(p),u32=p=>buf.readUInt32BE(p);
  const table={},base=buf.toString('ascii',0,4)==='ttcf'?u32(12):0;
  for(let i=0;i<u16(base+4);i++) {
    const p=base+12+i*16; table[buf.toString('ascii',p,p+4)]=u32(p+8);
  }
  if(!['head','hhea','hmtx','cmap'].every(t=>table[t]))return null;
  const units=u16(table.head+18),last=u16(table.hhea+34)-1;
  let cmap;
  for(let i=0;i<u16(table.cmap+2);i++) {
    const p=table.cmap+4+i*8,q=table.cmap+u32(p+4);
    if(u16(p)===3 && u16(p+2)===1 && u16(q)===4) cmap=q;
  }
  if(!cmap || !units || last<0) return null;
  const count=u16(cmap+6)/2,end=cmap+14,start=end+2*count+2;
  return code=>{
    if(code>65534) return null;
    let lo=0,hi=count;
    while(lo<hi){const m=(lo+hi)>>1;if(u16(end+2*m)<code) lo=m+1;else hi=m;}
    if(lo===count || code<u16(start+2*lo))return null;
    const delta=start+2*(count+lo),offset=delta+2*count,range=u16(offset);
    const raw=range?u16(offset+range+2*(code-u16(start+2*lo))):code;
    const glyph=raw?(raw+u16(delta))&65535:0;
    return glyph?u16(table.hmtx+4*Math.min(glyph,last))/units:null;
  };
}
// Installed family -> [regular, bold, italic, bold-italic] file names. Only faces present on the
// machine are read; an unknown family keeps the Arial/Times estimate instead of guessing.
const FAMILIES={
  'arial':['arial.ttf','arialbd.ttf','ariali.ttf','arialbi.ttf'],
  'arial narrow':['arialn.ttf','arialnb.ttf','arialni.ttf','arialnbi.ttf'],
  'times new roman':['times.ttf','timesbd.ttf','timesi.ttf','timesbi.ttf'],
  'calibri':['calibri.ttf','calibrib.ttf','calibrii.ttf','calibriz.ttf'],
  'cambria':['cambria.ttc','cambriab.ttf','cambriai.ttf','cambriaz.ttf'],
  'cambria math':['cambria.ttc','cambriab.ttf','cambriai.ttf','cambriaz.ttf'],
  'comic sans ms':['comic.ttf','comicbd.ttf','comici.ttf','comicz.ttf'],
  'segoe ui':['segoeui.ttf','segoeuib.ttf','segoeuii.ttf','segoeuiz.ttf'],
  'georgia':['georgia.ttf','georgiab.ttf','georgiai.ttf','georgiaz.ttf'],
  'consolas':['consola.ttf','consolab.ttf','consolai.ttf','consolaz.ttf'],
  'verdana':['verdana.ttf','verdanab.ttf','verdanai.ttf','verdanaz.ttf'],
  'tahoma':['tahoma.ttf','tahomabd.ttf','tahoma.ttf','tahomabd.ttf'],
  'trebuchet ms':['trebuc.ttf','trebucbd.ttf','trebucit.ttf','trebucbi.ttf'],
  'courier new':['cour.ttf','courbd.ttf','couri.ttf','courbi.ttf'],
  'palatino linotype':['pala.ttf','palab.ttf','palai.ttf','palabi.ttf'],
  'candara':['candara.ttf','candarab.ttf','candarai.ttf','candaraz.ttf'],
  'corbel':['corbel.ttf','corbelb.ttf','corbeli.ttf','corbelz.ttf'],
  'constantia':['constan.ttf','constanb.ttf','constani.ttf','constanz.ttf'],
  'simsun':['simsun.ttc','simsun.ttc','simsun.ttc','simsun.ttc'],
  'microsoft yahei':['msyh.ttc','msyhbd.ttc','msyh.ttc','msyhbd.ttc'],
};
export function systemWidth(text,font,fallback) {
  const size=Number(font.match(/([\d.]+)px/)?.[1])||12;
  const sans=/Arial|Helvetica|sans-serif/i.test(font),bold=/bold|[6-9]00/.test(font),italic=/italic/.test(font);
  const family=sans?'Arial':'Times New Roman';
  const fam=String(font).replace(/^[\s\S]*?\d+px\s*/,'').split(',')[0].replace(/["']/g,'').trim().toLowerCase();
  const table=FAMILIES[fam];
  const face=table?table[(bold?1:0)+(italic?2:0)]:((sans?'arial':'times')+(bold?(italic?'bi':'bd'):italic?'i':'')+'.ttf');
  if(!cache.has(face)) {
    const files=process.platform==='win32'?[path.join(process.env.SystemRoot||'C:/Windows','Fonts',face)]:process.platform==='darwin'?[`/System/Library/Fonts/Supplemental/${family}${bold?' Bold':''}${italic?' Italic':''}.ttf`]:[];
    let metric=null;
    for(const file of files) if(fs.existsSync(file)) {try {metric=readFace(file);} catch {} if(metric)break;}
    cache.set(face,metric);
  }
  const fn=cache.get(face);
  let width=0;
  for(const c of String(text)){
    const cp=c.codePointAt(0);
    let em=fn?.(cp);
    if(em==null && process.platform==='win32' && cp>=0x3000 && cp<=0xffff){
      if(!cache.has('simsun.ttc')){
        try{cache.set('simsun.ttc',readFace(path.join(process.env.SystemRoot||'C:/Windows','Fonts','simsun.ttc')));}
        catch{cache.set('simsun.ttc',null);}
      }
      em=cache.get('simsun.ttc')?.(cp);
    }
    width+=em==null?fallback(c,font):em*size;
  }
  return width;
}
export const metricStatus=()=>Object.fromEntries([...cache].map(([name,fn])=>[name,fn?'hmtx':'estimated']));
