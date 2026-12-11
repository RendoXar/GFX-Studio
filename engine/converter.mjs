import sharp from 'sharp';
import {createHash} from 'node:crypto';
import {readFile,open,mkdir,lstat,realpath,readdir,unlink,rmdir} from 'node:fs/promises';
import {resolve,dirname,basename,extname,relative,isAbsolute,join,sep} from 'node:path';

import {inspectMetadata,standardMetadataPresent} from './metadata.mjs';

export const VERSION='1.3.0';
export const LIMITS=Object.freeze({bytes:64*1024*1024,pixels:80000000,edge:12000,batch:1000,profiles:20});
const extensions=new Set(['.jpg','.jpeg','.png','.webp','.avif','.tif','.tiff','.gif']);
const formats=new Set(['jpeg','png','webp','avif']);
const modes=new Set(['inside','crop','pad','adaptive']);
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const bounded=(n,min,max,label)=>{if(!Number.isSafeInteger(n)||n<min||n>max)throw Error(label+' ungültig.');return n};
const clamp=n=>Math.min(1,Math.max(0,Number(n)));
const same=(a,b)=>process.platform==='win32'?a.toLowerCase()===b.toLowerCase():a===b;
const within=(root,path)=>{const r=relative(root,path);return !r||(!r.startsWith('..'+sep)&&r!=='..'&&!isAbsolute(r))};
const exists=async path=>{try{await lstat(path);return true}catch(e){if(e.code==='ENOENT')return false;throw e}};
export function slug(value){
 const s=String(value??'').toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,80).replace(/-+$/,'')||'bild';
 return /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(s)?'bild-'+s:s;
}
const preset=(name,width,height,mode='inside',quality=90)=>({name,width,height,mode,quality,format:'webp',lossless:false,keepMetadata:false,upscale:false,focusX:.5,focusY:.5,background:'#111820'});
export const PRESETS=[
 preset('Home',960,499,'adaptive'),preset('Filmcover',800,1200,'crop',88),preset('Musikcover',800,800,'crop',88),
 preset('News',1280,720,'crop'),preset('Artikel',1280,1280),preset('Galerie',2560,2560,'inside',86),
 preset('Hardware',720,360,'crop'),preset('Peripherie',720,440,'crop'),
 preset('Ultrawide',3440,1440,'crop'),preset('Full HD',1920,1080,'crop'),preset('4K',3840,2160,'crop')
];
export function validateProfile(p){
 if(!p||typeof p!=='object')throw Error('Profil fehlt.');
 const width=bounded(p.width,1,LIMITS.edge,'Breite'),height=bounded(p.height,1,LIMITS.edge,'Höhe');
 if(width*height>LIMITS.pixels)throw Error('Ausgabe überschreitet 80 Megapixel.');
 if(!formats.has(p.format)||!modes.has(p.mode))throw Error('Ausgabeformat oder Größenmodus ungültig.');
 const quality=bounded(p.quality,1,100,'Qualität');
 const background=typeof p.background==='string'&&/^#[0-9a-f]{6}$/i.test(p.background)?p.background:'#111820';
 const focusX=Number.isFinite(p.focusX)?clamp(p.focusX):.5,focusY=Number.isFinite(p.focusY)?clamp(p.focusY):.5;
 return {name:slug(p.name),width,height,quality,format:p.format,mode:p.mode,background,focusX,focusY,lossless:p.lossless===true,keepMetadata:p.keepMetadata===true,upscale:p.upscale===true};
}
// Windows short paths can differ from realpath without involving a link.
// Check actual ancestor entries instead of comparing their spelling.
async function assertNoLinks(path,allowMissing=false){
 let current=resolve(path);
 for(;;){
  try{const s=await lstat(current);if(s.isSymbolicLink())throw Error('Dateiverknüpfung nicht erlaubt: '+basename(current))}
  catch(e){if(!allowMissing||e.code!=='ENOENT')throw e}
  const parent=dirname(current);if(parent===current)break;current=parent;
 }
}
async function ordinaryFile(path){
 await assertNoLinks(path);
 const s=await lstat(path);
 if(!s.isFile()||s.isSymbolicLink())throw Error('Keine reguläre Bilddatei: '+basename(path));
 if(s.size<1||s.size>LIMITS.bytes)throw Error('Datei leer oder größer als 64 MiB.');
 return s;
}
export async function collectInputs(paths,{recursive=false,exclude=[]}={}){
 const out=[],seen=new Set(),visited=new Set(),errors=[];
 async function visit(path,depth=0){
  if(out.length>=LIMITS.batch)return;
  try{
   if(typeof path!=='string'||!isAbsolute(path))throw Error('Absoluter Pfad erwartet.');
   const s=await lstat(path);
   if(s.isSymbolicLink())throw Error('Verknüpfung übersprungen.');
   await assertNoLinks(path);
   const actual=await realpath(path);
   if(s.isDirectory()){
    if(depth>32||visited.has(actual))return;visited.add(actual);
    for(const entry of (await readdir(actual,{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name))){
     if(out.length>=LIMITS.batch)break;
     if(entry.isSymbolicLink()||entry.name.startsWith('.'))continue;
     if(entry.isDirectory()&&(!recursive||exclude.some(p=>same(p,join(actual,entry.name)))))continue;
     await visit(join(actual,entry.name),depth+1);
    }
   }else if(s.isFile()&&extensions.has(extname(path).toLowerCase())){
    const key=process.platform==='win32'?actual.toLowerCase():actual;
    if(!seen.has(key)){await ordinaryFile(actual);seen.add(key);out.push(actual)}
   }
  }catch(e){if(errors.length<100)errors.push({name:basename(String(path)),error:e.message})}
 }
 for(const p of paths)await visit(p);
 return {paths:out,errors,limitReached:out.length>=LIMITS.batch};
}
export async function readSource(path){
 await ordinaryFile(path);path=await realpath(path);
 const before=await ordinaryFile(path),bytes=await readFile(path);
 if(bytes.length!==before.size||bytes.length>LIMITS.bytes)throw Error('Datei wurde während des Lesens verändert.');
 const after=await ordinaryFile(path);
 if(before.size!==after.size||before.mtimeMs!==after.mtimeMs||before.ino!==after.ino)throw Error('Datei wurde während des Lesens verändert.');
 const m=await sharp(bytes,{limitInputPixels:LIMITS.pixels,failOn:'warning'}).metadata();
 if(!['jpeg','png','webp','heif','tiff','gif'].includes(m.format)||!m.width||!m.height||(m.pages??1)!==1)throw Error('Nur unterstützte statische Einzelbilder sind erlaubt.');
 const width=m.autoOrient?.width??([5,6,7,8].includes(m.orientation)?m.height:m.width),height=m.autoOrient?.height??([5,6,7,8].includes(m.orientation)?m.width:m.height);
 if(width*height>LIMITS.pixels)throw Error('Original überschreitet 80 Megapixel.');
 return {path,bytes,meta:m,width,height,size:bytes.length,digest:hash(bytes)};
}
export function geometry(width,height,profile,{allowInsufficient=false}={}){
 const p=validateProfile(profile),scale=Math.min(p.width/width,p.height/height,p.upscale?Infinity:1);
 if(p.mode==='inside')return {width:Math.max(1,Math.round(width*scale)),height:Math.max(1,Math.round(height*scale))};
 if(p.mode==='pad'||p.mode==='adaptive')return {width:p.width,height:p.height};
 const ratio=p.width/p.height;
 const cw=Math.min(width,Math.max(1,Math.round(height*ratio))),ch=Math.min(height,Math.max(1,Math.round(width/ratio)));
 if(!allowInsufficient&&!p.upscale&&(cw<p.width||ch<p.height))throw Error('Für diesen exakten Zuschnitt ist das Original zu klein. Hochskalierung erlauben oder kleinere Größe wählen.');
 return {width:p.width,height:p.height,crop:{left:Math.round((width-cw)*p.focusX),top:Math.round((height-ch)*p.focusY),width:cw,height:ch}};
}
export async function encode(source,profile){
 const p=validateProfile(profile),g=geometry(source.width,source.height,p);
 let pipeline=sharp(source.bytes,{limitInputPixels:LIMITS.pixels,failOn:'warning'}).autoOrient();
 if(p.mode==='crop'){
  pipeline=pipeline.extract(g.crop).resize(g.width,g.height,{fit:'cover',position:'centre'});
 }else if(p.mode==='adaptive'){
  // Keep the entire sharp foreground. The soft decorative background may
  // be enlarged independently; it never creates detail in the original.
  const scale=Math.min(p.width/source.width,p.height/source.height,p.upscale?Infinity:1);
  const w=Math.min(p.width,Math.max(1,Math.round(source.width*scale))),h=Math.min(p.height,Math.max(1,Math.round(source.height*scale)));
  if(w===p.width&&h===p.height){
   pipeline=pipeline.resize(w,h,{fit:'inside',withoutEnlargement:!p.upscale});
  }else{
   // Use a bounded low-resolution background to keep CPU/memory overhead low.
   const bgScale=Math.min(1,640/Math.max(p.width,p.height));
   const bw=Math.max(1,Math.round(p.width*bgScale)),bh=Math.max(1,Math.round(p.height*bgScale));
   const soft=await pipeline.clone().resize(bw,bh,{fit:'cover',position:'centre'}).flatten({background:p.background})
    .blur(Math.max(.3,Math.min(18,Math.min(bw,bh)*.035))).modulate({brightness:.48,saturation:.78}).png().toBuffer();
   const fg=await pipeline.clone().resize(w,h,{fit:'inside',withoutEnlargement:!p.upscale}).png().toBuffer({resolveWithObject:true});
   const bg=await sharp(soft,{limitInputPixels:LIMITS.pixels}).resize(p.width,p.height,{fit:'fill'}).png().toBuffer();
   pipeline=sharp(bg,{limitInputPixels:LIMITS.pixels,failOn:'warning'}).composite([{input:fg.data,left:Math.floor((p.width-fg.info.width)/2),top:Math.floor((p.height-fg.info.height)/2)}]);
   // The synthetic canvas does not carry the source metadata. Do not silently
   // claim that it can preserve it; the original archive remains untouched.
   if(p.keepMetadata)throw Error('Adaptiver Hintergrund benötigt deaktivierte Option „Metadaten behalten“.');
  }
 }else if(p.mode==='pad'){
  // Contain uses the requested canvas; when upscaling is off, calculate
  // the smaller inner box first and extend without inventing image pixels.
  const scale=Math.min(p.width/source.width,p.height/source.height,p.upscale?Infinity:1);
  const w=Math.max(1,Math.round(source.width*scale)),h=Math.max(1,Math.round(source.height*scale));
  const left=Math.floor((p.width-w)/2),top=Math.floor((p.height-h)/2);
  pipeline=pipeline.resize(w,h,{fit:'fill'}).extend({left,right:p.width-w-left,top,bottom:p.height-h-top,background:p.background});
 }else pipeline=pipeline.resize({width:p.width,height:p.height,fit:'inside',withoutEnlargement:!p.upscale});
 if(p.keepMetadata)pipeline=pipeline.keepMetadata().withMetadata({orientation:1});
 if(p.format==='jpeg')pipeline=pipeline.flatten({background:p.background}).jpeg({quality:p.quality,mozjpeg:true});
 else if(p.format==='png')pipeline=pipeline.png({compressionLevel:9});
 else if(p.format==='avif')pipeline=pipeline.avif({quality:p.quality,lossless:p.lossless,effort:4});
 else pipeline=pipeline.webp({quality:p.quality,lossless:p.lossless,alphaQuality:100,effort:4});
 const {data,info}=await pipeline.toBuffer({resolveWithObject:true});
 if(!data.length||info.width!==g.width||info.height!==g.height)throw Error('Ausgabeabmessungen stimmen nicht mit der Vorschau überein.');
 const m=await sharp(data,{limitInputPixels:LIMITS.pixels,failOn:'warning'}).metadata();
 const targetFormat=p.format==='avif'?'heif':p.format;
 if(m.format!==targetFormat||m.width!==info.width||m.height!==info.height||(m.pages??1)!==1)throw Error('Ausgabedatei konnte nicht verifiziert werden.');
 // Force decoding, not merely a header check.
 await sharp(data,{limitInputPixels:LIMITS.pixels,failOn:'warning'}).resize({width:64,height:64,fit:'inside',withoutEnlargement:true}).raw().toBuffer();
 const metadata=inspectMetadata(data,m);
 return {data,width:info.width,height:info.height,size:data.length,format:p.format,digest:hash(data),metadata};
}
export const outputName=(name,profile,result)=>slug(name)+'-'+slug(profile.name)+'-'+result.width+'x'+result.height+'.'+(result.format==='jpeg'?'jpg':result.format);
async function checkedDir(path){
 await assertNoLinks(path,true);await mkdir(path,{recursive:true});await assertNoLinks(path);
 const s=await lstat(path);
 if(!s.isDirectory()||s.isSymbolicLink())throw Error('Unsicheres Zielverzeichnis: '+path);
 return await realpath(path);
}
export async function prepareWorkspace(path){
 if(typeof path!=='string'||!isAbsolute(path))throw Error('Gültigen Arbeitsordner auswählen.');
 const root=await checkedDir(resolve(path));
 return {root,originals:await checkedDir(join(root,'01 - Originals')),exports:await checkedDir(join(root,'02 - Export'))};
}
async function reserve(workspace,name,archive){
 for(let i=1;i<=9999;i++){
  const group=slug(name)+(i===1?'':'-v'+String(i).padStart(3,'0')),out=join(workspace.exports,group),orig=join(workspace.originals,group);
  if(await exists(out)||await exists(orig))continue;
  try{await mkdir(out)}catch(e){if(e.code==='EEXIST')continue;throw e}
  if(!archive)return {group,out,orig:null};
  try{await mkdir(orig);return {group,out,orig}}catch(e){await rmdir(out).catch(()=>{});if(e.code!=='EEXIST')throw e}
 }
 throw Error('Zu viele gleichnamige Motivordner.');
}
async function verifyFile(path,digest){
 await assertNoLinks(path);const s=await lstat(path);
 if(!s.isFile()||s.isSymbolicLink()||hash(await readFile(path))!==digest)throw Error('Dateiprüfung fehlgeschlagen: '+basename(path));
}
async function writeExclusive(path,data,digest,created){
 const fd=await open(path,'wx');
 created.push(path);
 try{await fd.writeFile(data);await fd.sync()}finally{await fd.close()}
 await verifyFile(path,digest);
}
export async function convertOne(path,profiles,options){
 if(!Array.isArray(profiles)||!profiles.length||profiles.length>LIMITS.profiles)throw Error('1–20 Ausgabeprofile auswählen.');
 const ps=profiles.map(validateProfile);
 if(new Set(ps.map(p=>p.name)).size!==ps.length)throw Error('Profilnamen müssen eindeutig sein.');
 const source=await readSource(path),workspace=await prepareWorkspace(options.workspace);path=source.path;
 const name=slug(options.name||basename(path,extname(path)));
 const move=options.move===true,archive=move||options.archive===true;
 if(move&&(within(workspace.originals,path)||within(workspace.exports,path)))throw Error('Originale und Exporte innerhalb der Sammlung werden nicht verschoben.');
 const target=await reserve(workspace,name,archive),created=[],outputs=[];
 let archivePath=null,committed=false,warning='';
 try{
  // Write into an exclusively reserved group. Never replace an existing file.
  for(const p of ps){
   const result=await encode(source,p),dest=join(target.out,outputName(target.group,p,result));
   await writeExclusive(dest,result.data,result.digest,created);
   outputs.push({path:dest,name:basename(dest),width:result.width,height:result.height,size:result.size,digest:result.digest,metadata:result.metadata,metadataRequested:p.keepMetadata,metadataRemaining:standardMetadataPresent(result.metadata)});
  }
  if(archive){
   archivePath=join(target.orig,target.group+'-original'+extname(path).toLowerCase());
   await writeExclusive(archivePath,source.bytes,source.digest,created);
  }
  // Outputs and archived bytes are now verified. If moving fails, keep both.
  committed=true;
  let moved=false;
  if(move){
   try{
    await ordinaryFile(path);await verifyFile(path,source.digest);
    await verifyFile(archivePath,source.digest);
    for(const out of outputs)await verifyFile(out.path,out.digest);
    await unlink(path);moved=true;
   }catch(e){warning='Original nicht verschoben; geprüfte Kopie und Ausgaben bleiben erhalten: '+e.message}
  }
  return {name:target.group,source:path,sourceSize:source.size,sourceWidth:source.width,sourceHeight:source.height,archivePath,moved,warning,outputs};
 }catch(e){
  if(!committed){for(const f of created.reverse())await unlink(f).catch(()=>{});await rmdir(target.out).catch(()=>{});if(target.orig)await rmdir(target.orig).catch(()=>{})}
  throw e;
 }
}
export async function previewImage(path,profile){
 const source=await readSource(path);
 const thumb=async bytes=>'data:image/webp;base64,'+(await sharp(bytes,{limitInputPixels:LIMITS.pixels,failOn:'warning'}).autoOrient().resize({width:900,height:700,fit:'inside',withoutEnlargement:true}).webp({quality:82}).toBuffer()).toString('base64');
 const before=await thumb(source.bytes),base={before,sourceWidth:source.width,sourceHeight:source.height,sourceSize:source.size,sourceMetadata:inspectMetadata(source.bytes,source.meta),geometry:geometry(source.width,source.height,profile,{allowInsufficient:true})};
 try{
  const result=await encode(source,profile);
  return {...base,after:await thumb(result.data),width:result.width,height:result.height,size:result.size,outputMetadata:result.metadata,geometry:geometry(source.width,source.height,profile)};
 }catch(e){return {...base,error:e.message}}
}
