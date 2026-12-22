import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const root=fileURLToPath(new URL('../',import.meta.url));
const win=process.platform==='win32';
const env=process.env;
const first=(...paths)=>paths.find(p=>p&&fs.existsSync(p));
export const python=env.PYTHON_PATH||first(path.join(root,win?'.venv/Scripts/python.exe':'.venv/bin/python'))||(win?'python':'python3');
const pf=env.ProgramFiles||'C:/Program Files';
export const inkscape=env.INKSCAPE_PATH||(win&&first(path.join(root,'.venv/inkscape/bin/inkscape.exe'),path.join(pf,'Inkscape/bin/inkscape.exe')))||'inkscape';
env.PYTHONUTF8='1';
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [script,...args]=process.argv.slice(2);
 if(!/^[a-z_]+\.py$/.test(script))throw Error('Expected Python script basename');
 const config={...env,PYTHON_PATH:python,INKSCAPE_PATH:inkscape};
 if(win){
  const browser=first(path.join(pf,'Google/Chrome/Application/chrome.exe'),path.join(env['ProgramFiles(x86)']||pf,'Microsoft/Edge/Application/msedge.exe'));
  if(browser)config.CHROMIUM_PATH??=browser;
  if(path.isAbsolute(inkscape))config.PATH=path.dirname(inkscape)+path.delimiter+env.PATH;
  config.LIBREOFFICE_PATH??=first(path.join(pf,'LibreOffice/program/soffice.com'))||'soffice';
 }
 const proc=spawnSync(python,['-X','utf8',path.join(root,'scripts',script),...args],{stdio:'inherit',env:config});
 if(proc.error)console.error(proc.error.message);
 process.exitCode=proc.status??1;
}
