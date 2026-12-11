import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import updater from '../desktop/update.cjs';
const {runtimeFor,packagedPackage,createManifest,performUpdate,fetchSource,inspect}=updater;
const write=(p,v)=>{fs.mkdirSync(resolve(p,'..'),{recursive:true});fs.writeFileSync(p,v)};
const read=p=>fs.readFileSync(p,'utf8');
const packageFor=(version,sharp='0.35.5')=>({name:'rendoxar-gfx-studio',version,type:'module',main:'desktop/main.mjs',dependencies:{sharp},devDependencies:{electron:'45.6.2'}});
function fixture(t){
 const root=fs.mkdtempSync(join(tmpdir(),'gfx-update-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true,maxRetries:5,retryDelay:100}));
 const app=join(root,'resources','app'),pkg=packageFor('1.3.0');
 write(join(root,'RendoXar GFX Studio.exe'),'fixture');
 write(join(app,'desktop/main.mjs'),'export const revision=1;\n');write(join(app,'engine/converter.mjs'),'export const VERSION="1.3.0";\n');
 write(join(app,'node_modules/sharp/package.json'),JSON.stringify({name:'sharp',version:'0.35.5'}));write(join(app,'node_modules/sharp/native.bin'),'native bytes');
 write(join(app,'package.json'),JSON.stringify(packagedPackage(pkg),null,2));createManifest(app,runtimeFor(pkg));
 write(join(root,'01 - Originals','keep.png'),'original');write(join(root,'02 - Export','keep.webp'),'export');write(join(root,'unrelated.txt'),'keep');
 const source=(dest,version='1.3.1',sharp='0.35.5')=>{
  write(join(dest,'desktop/main.mjs'),'export const revision=2;\n');
  write(join(dest,'engine/converter.mjs'),'export const VERSION="'+version+'";\n');
  write(join(dest,'package.json'),JSON.stringify(packageFor(version,sharp),null,2));
 };
 const untouched=()=>{
  assert.equal(read(join(root,'01 - Originals','keep.png')),'original');assert.equal(read(join(root,'02 - Export','keep.webp')),'export');assert.equal(read(join(root,'unrelated.txt')),'keep');assert.equal(read(join(app,'node_modules/sharp/native.bin')),'native bytes');
 };
 const opts={fetch:source,checkClosed:()=>{},log:()=>{}};
 return {root,app,source,opts,untouched};
}
test('Portable update uses Git blobs, swaps only app, reuses native code and is repeatable',t=>{
 const f=fixture(t),gitRoot=fs.mkdtempSync(join(tmpdir(),'gfx-git-fixture-'));t.after(()=>fs.rmSync(gitRoot,{recursive:true,force:true,maxRetries:5,retryDelay:100}));
 f.source(gitRoot);
 const git=args=>{const r=spawnSync('git',args,{cwd:gitRoot,encoding:'utf8'});assert.equal(r.status,0,r.stderr)};
 git(['init','-b','main']);git(['-c','core.autocrlf=false','add','.']);git(['-c','user.name=Test','-c','user.email=test@example.invalid','commit','-m','synthetic update']);
 const opts={...f.opts,fetch:dest=>fetchSource(dest,gitRoot)};
 assert.deepEqual(performUpdate(f.root,opts),{updated:true,version:'1.3.1'});
 assert.equal(inspect(f.app).pkg.version,'1.3.1');assert.equal(read(join(f.app,'desktop/main.mjs')),'export const revision=2;\n');f.untouched();
 assert.equal(performUpdate(f.root,opts).updated,false);
 assert.equal(fs.existsSync(join(f.root,'resources','.rx-gfx-update')),false);
});
test('Failed swap restores previous program and does not touch images',t=>{
 const f=fixture(t);let calls=0;
 assert.throws(()=>performUpdate(f.root,{...f.opts,rename:(a,b)=>{if(++calls===2)throw Error('synthetic swap error');fs.renameSync(a,b)}}),/vorheriger Stand wiederhergestellt/);
 assert.equal(inspect(f.app).pkg.version,'1.3.0');f.untouched();
 assert.equal(fs.existsSync(join(f.root,'resources','.rx-gfx-update')),false);
});
test('Dependency change, modified code and active program refuse update safely',t=>{
 const f=fixture(t);
 assert.throws(()=>performUpdate(f.root,{...f.opts,fetch:dest=>f.source(dest,'1.3.1','0.36.0')}),/Vollstaendiges Programmpaket/);
 assert.equal(inspect(f.app).pkg.version,'1.3.0');f.untouched();
 assert.throws(()=>performUpdate(f.root,{...f.opts,checkClosed:()=>{throw Error('running')}}),/running/);
 write(join(f.app,'desktop/main.mjs'),'modified');
 assert.throws(()=>performUpdate(f.root,f.opts),/Installationsnachweis/);assert.equal(read(join(f.app,'desktop/main.mjs')),'modified');f.untouched();
});
