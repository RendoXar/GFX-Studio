import {packager} from '@electron/packager';
import updater from './update.cjs';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {mkdtemp,cp,rm,readFile,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),temp=await mkdtemp(join(tmpdir(),'rx-gfx-package-'));
try{
 // Never package the user's workspace, archives, or export folders.
 for(const name of ['desktop','engine'])await cp(join(root,name),join(temp,name),{recursive:true});
 const pkg=JSON.parse(await readFile(join(root,'package.json'),'utf8'));
 const runtime=updater.runtimeFor(pkg);
 await writeFile(join(temp,'package.json'),JSON.stringify(updater.packagedPackage(pkg),null,2));
 const expected=updater.createManifest(temp,runtime);
 // Copy only the installed production dependency graph (including native optional packages).
 const seen=new Set();
 async function dependency(name,optional=false){
  if(seen.has(name))return;
  const source=join(root,'node_modules',name);
  let p;try{p=JSON.parse(await readFile(join(source,'package.json'),'utf8'))}catch(e){if(optional&&e.code==='ENOENT')return;throw e}
  seen.add(name);
  await cp(source,join(temp,'node_modules',name),{recursive:true});
  for(const key of Object.keys(p.dependencies??{}))await dependency(key);
  for(const key of Object.keys(p.optionalDependencies??{}))await dependency(key,true);
 }
 await dependency('sharp');
 const output=await packager({dir:temp,name:'RendoXar GFX Studio',platform:'win32',arch:'x64',electronVersion:'45.6.2',out:resolve(root,'release'),overwrite:true,asar:false,prune:false});
 for(const dir of output){
  const installed=join(dir,'resources','app');
  // Electron Packager can reserialize package.json. Normalize it to the
  // same bytes used for a source-only update, then verify every code file.
  await writeFile(join(installed,'package.json'),JSON.stringify(updater.packagedPackage(pkg),null,2));
  const actual=updater.createManifest(installed,runtime);
  const mismatch=[...new Set([...Object.keys(expected.files),...Object.keys(actual.files)])].filter(k=>expected.files[k]!==actual.files[k]);
  if(mismatch.length)throw Error('Packaged code differs from source: '+mismatch.join(', '));
  updater.inspect(installed);
  await cp(join(root,'Update.cmd'),join(dir,'Update.cmd'));
 }
 console.log(output.join('\n'));
}finally{await rm(temp,{recursive:true,force:true})}
