'use strict';
// Portable code-only update. No application data is opened or modified.
const fs=require('node:fs'),path=require('node:path');
const {spawnSync}=require('node:child_process'),{createHash}=require('node:crypto');
const REMOTE='https://github.com/RendoXar/Python-Umwandler.git';
const NAME='rendoxar-gfx-studio',EXE='RendoXar GFX Studio.exe',MANIFEST='update-runtime.json';
const sha=(b,algorithm='sha256')=>createHash(algorithm).update(b).digest('hex');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const exists=p=>{try{fs.lstatSync(p);return true}catch(e){if(e.code==='ENOENT')return false;throw e}};
function regular(p,dir=false){
 const s=fs.lstatSync(p);
 if(s.isSymbolicLink()||!(dir?s.isDirectory():s.isFile()))throw Error('Unsicherer Pfad: '+p);
}
function noLinks(p){for(let a=path.resolve(p);;){regular(a,true);const parent=path.dirname(a);if(parent===a)break;a=parent}}
function walk(root,rel=''){
 const dir=path.join(root,rel);regular(dir,true);
 const out=[];
 for(const n of fs.readdirSync(dir).sort()){
  const r=rel?rel+'/'+n:n,p=path.join(root,r),s=fs.lstatSync(p);
  if(s.isSymbolicLink())throw Error('Verknuepfung im Programmpaket: '+r);
  if(s.isDirectory())out.push(...walk(root,r));
  else if(s.isFile())out.push(r);
  else throw Error('Unbekannter Dateityp: '+r);
 }
 return out;
}
function runtimeFor(pkg){
 if(pkg.name!==NAME||!pkg.devDependencies?.electron||!pkg.dependencies?.sharp)throw Error('Ungueltige Paketdefinition.');
 return {electron:pkg.devDependencies.electron,dependencies:Object.fromEntries(Object.entries(pkg.dependencies).sort(([a],[b])=>a.localeCompare(b)))};
}
function packagedPackage(pkg){
 const result={...pkg};delete result.devDependencies;delete result.overrides;delete result.scripts;result.productName='RendoXar GFX Studio';return result;
}
function same(a,b){return JSON.stringify(a)===JSON.stringify(b)}
function codeFiles(root){
 const files=['package.json',...walk(root,'desktop'),...walk(root,'engine')].sort();
 return Object.fromEntries(files.map(r=>{
  regular(path.join(root,r));
  return [r,sha(fs.readFileSync(path.join(root,r)))];
 }));
}
function createManifest(root,runtime){
 const manifest={schema:1,runtime,files:codeFiles(root)};
 fs.writeFileSync(path.join(root,MANIFEST),JSON.stringify(manifest,null,2)+'\n');return manifest;
}
function inspect(root){
 regular(root,true);
 const allowed=new Set(['desktop','engine','node_modules','package.json',MANIFEST]);
 if(fs.readdirSync(root).some(n=>!allowed.has(n)))throw Error('Unbekannte Dateien im Anwendungsordner. Kein automatischer Austausch.');
 regular(path.join(root,MANIFEST));const manifest=read(path.join(root,MANIFEST));
 if(manifest.schema!==1||!manifest.runtime||!same(codeFiles(root),manifest.files))throw Error('Programmdateien stimmen nicht mit dem Installationsnachweis ueberein.');
 const pkg=read(path.join(root,'package.json'));
 if(pkg.name!==NAME||!same(Object.fromEntries(Object.entries(pkg.dependencies??{}).sort(([a],[b])=>a.localeCompare(b))),manifest.runtime.dependencies))throw Error('Installierte Paketdefinition ungueltig.');
 regular(path.join(root,'node_modules'),true);
 // No symlinks/junctions in the copied native dependency graph.
 walk(root,'node_modules');
 const sharp=read(path.join(root,'node_modules/sharp/package.json'));
 if(sharp.version!==manifest.runtime.dependencies.sharp)throw Error('Native Bibliothek stimmt nicht mit dem Paket ueberein.');
 return {manifest,pkg};
}
function run(command,args,cwd){
 const r=spawnSync(command,args,{cwd,encoding:'utf8',windowsHide:true,maxBuffer:8*1024*1024,timeout:120000});
 if(r.error||r.status!==0)throw Error(command+': '+(r.error?.message||r.stderr||r.stdout||'fehlgeschlagen').trim());
 return r.stdout;
}
function assertClosed(){
 if(process.platform!=='win32')throw Error('Portables Update ist fuer Windows vorgesehen.');
 const output=run(path.join(process.env.SystemRoot||'C:\\Windows','System32','tasklist.exe'),['/FO','CSV','/NH']);
 if(output.split(/\r?\n/).some(l=>l.toLowerCase().startsWith('"'+EXE.toLowerCase()+'"')))throw Error('GFX Studio zuerst vollstaendig schliessen.');
}
function fetchSource(dest,remote=REMOTE){
 run('git',['clone','--depth','1','--no-tags','--single-branch','--branch','main','--config','core.autocrlf=false','--',remote,dest]);
 const entries=run('git',['ls-tree','-r','-z','HEAD','--','desktop','engine','package.json'],dest).split('\0').filter(Boolean),files=[];
 for(const entry of entries){
  const m=/^100(?:644|755) blob ([a-f0-9]{40})\t((?:desktop|engine)\/[a-zA-Z0-9_./-]+|package\.json)$/.exec(entry);
  if(!m||m[2].split('/').some(s=>s==='.'||s==='..'||!s))throw Error('Unbekannter Git-Dateieintrag.');
  const file=path.join(dest,m[2]);regular(file);const bytes=fs.readFileSync(file);
  if(sha(Buffer.concat([Buffer.from('blob '+bytes.length+'\0'),bytes]),'sha1')!==m[1])throw Error('Git-Pruefsumme ungueltig: '+m[2]);
  files.push(m[2]);
 }
 if(!same(files.sort(),Object.keys(codeFiles(dest)).sort()))throw Error('Git-Dateiliste unvollstaendig.');
}
function semver(v){
 if(typeof v!=='string'||!/^\d+\.\d+\.\d+$/.test(v))throw Error('Unbekanntes Versionsformat.');
 return v.split('.').map(Number);
}
function older(a,b){const x=semver(a),y=semver(b);for(let i=0;i<3;i++){if(x[i]!==y[i])return x[i]<y[i]}return false}
function performUpdate(root,{fetch=fetchSource,checkClosed=assertClosed,rename=fs.renameSync,log=console.log}={}){
 if(Number(process.versions.node.split('.')[0])<22)throw Error('Node.js 22 oder neuer erforderlich.');
 root=path.resolve(root);noLinks(root);regular(path.join(root,EXE));
 const resources=path.join(root,'resources');regular(resources,true);
 const app=path.join(resources,'app'),work=path.join(resources,'.rx-gfx-update'),source=path.join(work,'source'),next=path.join(work,'next'),previous=path.join(work,'previous');
 checkClosed();const before=inspect(app);
 if(exists(work))throw Error('Frueherer Updateordner vorhanden: '+work+'; nichts wird geloescht.');
 fs.mkdirSync(work);let preserve=false;
 try{
  log('Installiert: '+before.pkg.version+' | Lade GitHub main ...');
  fetch(source);const pkg=read(path.join(source,'package.json')),runtime=runtimeFor(pkg);
  if(!same(runtime,before.manifest.runtime))throw Error('Electron oder native Abhaengigkeiten geaendert. Vollstaendiges Programmpaket erforderlich.');
  if(older(pkg.version,before.pkg.version))throw Error('Downgrade wird nicht automatisch installiert.');
  fs.mkdirSync(next);
  for(const name of ['desktop','engine'])fs.cpSync(path.join(source,name),path.join(next,name),{recursive:true,errorOnExist:true,force:false});
  fs.writeFileSync(path.join(next,'package.json'),JSON.stringify(packagedPackage(pkg),null,2));
  const manifest=createManifest(next,runtime);
  if(same(manifest.files,before.manifest.files)){log('Bereits aktuell.');return {updated:false,version:pkg.version}}
  for(const file of Object.keys(manifest.files))if(/\.(?:mjs|cjs|js)$/.test(file))run(process.execPath,['--check',path.join(next,file)]);
  // Reuse the installed native graph; no npm and no Electron download.
  fs.cpSync(path.join(app,'node_modules'),path.join(next,'node_modules'),{recursive:true,errorOnExist:true,force:false});
  inspect(next);checkClosed();
  if(!same(inspect(app).manifest,before.manifest))throw Error('Installation wurde zwischenzeitlich geaendert.');
  rename(app,previous);preserve=true;
  try{
   rename(next,app);
   if(!same(inspect(app).manifest,manifest))throw Error('Installationspruefung fehlgeschlagen.');
  }catch(e){
   try{
    if(exists(app))rename(app,path.join(work,'rejected'));
    rename(previous,app);preserve=false;
   }catch(rollback){throw Error('Rueckholung fehlgeschlagen. Vorherige Installation bleibt unter '+previous+': '+rollback.message)}
   throw Error('Update abgebrochen, vorheriger Stand wiederhergestellt: '+e.message);
  }
  preserve=false;log('Update erfolgreich: '+pkg.version);return {updated:true,version:pkg.version};
 }finally{
  if(!preserve){try{fs.rmSync(work,{recursive:true,force:true,maxRetries:3,retryDelay:100})}catch(e){log('Temporaeren Updateordner manuell pruefen: '+work+' ('+e.message+')')}}
 }
}
module.exports={runtimeFor,packagedPackage,createManifest,performUpdate,fetchSource,inspect};
if(require.main===module){
 try{performUpdate(process.argv[2]||'')}catch(e){console.error('RENDOXAR: '+e.message);process.exitCode=1}
}
