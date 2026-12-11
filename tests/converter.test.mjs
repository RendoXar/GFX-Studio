import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {mkdtemp,mkdir,writeFile,readFile,stat,readdir,rm,symlink} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {PRESETS,slug,geometry,validateProfile,readSource,encode,convertOne,previewImage,collectInputs,prepareWorkspace} from '../engine/converter.mjs';
const p=(name,width,height,mode='crop',format='webp',extra={})=>({...PRESETS[0],name,width,height,mode,format,...extra});
async function fixture(t){
 const root=await mkdtemp(join(tmpdir(),'rx-gfx-'));t.after(()=>rm(root,{recursive:true,force:true,maxRetries:5,retryDelay:100}));
 const src=join(root,'input'),workspace=join(root,'studio');await mkdir(src);return {root,src,workspace};
}
const img=(width,height,background='#126b91',channels=3)=>sharp({create:{width,height,channels,background}}).png().toBuffer();
test('Names and geometry: Windows safe, no enlargement and exact canvas',()=>{
 assert.equal(slug('Jurassic Park 1993'),'jurassic-park-1993');assert.equal(slug('NUL'),'bild-nul');assert.equal(slug('Ä Ö Ü ß'),'ae-oe-ue-ss');
 assert.deepEqual(geometry(1920,1080,p('test',960,499,'inside')),{width:887,height:499});
 assert.deepEqual(geometry(120,60,p('test',960,499,'inside')),{width:120,height:60});
 assert.deepEqual(geometry(120,60,p('test',960,499,'pad')),{width:960,height:499});
 assert.throws(()=>geometry(120,60,p('test',960,499)),/zu klein/);
 assert.throws(()=>validateProfile(p('test',12000,12000)),/Megapixel/);
});
test('Real image formats, exact dimensions, padding, alpha and EXIF orientation',async t=>{
 const w=await fixture(t),file=join(w.src,'alpha.png');await writeFile(file,await img(1200,800,{r:30,g:70,b:130,alpha:.4},4));
 const source=await readSource(file);
 for(const format of ['webp','png','jpeg','avif']){
  const out=await encode(source,p(format,960,499,'crop',format)),m=await sharp(out.data).metadata();
  assert.equal(m.width,960);assert.equal(m.height,499);if(format!=='jpeg')assert.equal(m.hasAlpha,true);
 }
 const small=await encode(source,p('small',600,600,'inside'));assert.equal(small.width,600);assert.equal(small.height,400);
 const padded=await encode(source,p('pad',1400,900,'pad'));assert.equal(padded.width,1400);assert.equal(padded.height,900);
 const oriented=join(w.src,'rotated.jpg');
 await writeFile(oriented,await sharp({create:{width:1200,height:800,channels:3,background:'#885533'}}).jpeg().withMetadata({orientation:6}).toBuffer());
 const o=await readSource(oriented);assert.equal(o.width,800);assert.equal(o.height,1200);
 const result=await encode(o,p('portrait',400,600));assert.equal(result.width,400);assert.equal(result.height,600);
 const keep=await encode(o,p('metadata',400,600,'crop','jpeg',{keepMetadata:true}));const m=await sharp(keep.data).metadata();assert.ok(!m.orientation||m.orientation===1);
});
test('Crop focus selects distinct source regions',async t=>{
 const w=await fixture(t),f=join(w.src,'split.png');
 const red=await img(200,200,'#ff0000'),blue=await img(200,200,'#0000ff');
 await writeFile(f,await sharp({create:{width:400,height:200,channels:3,background:'#000'}}).composite([{input:red,left:0,top:0},{input:blue,left:200,top:0}]).png().toBuffer());
 const source=await readSource(f),a=await encode(source,p('left',100,100,'crop','png',{focusX:0})),b=await encode(source,p('right',100,100,'crop','png',{focusX:1}));
 const aa=await sharp(a.data).raw().toBuffer(),bb=await sharp(b.data).raw().toBuffer();assert.ok(aa[0]>240&&aa[2]<10);assert.ok(bb[2]>240&&bb[0]<10);
});
test('Batch outputs and original move are verified, collision versions never overwrite',async t=>{
 const w=await fixture(t),file=join(w.src,'Jurassic Park 1993.png'),original=await img(1920,1200);await writeFile(file,original);
 const profiles=[p('home',960,499),p('filmcover',800,1200)];
 const first=await convertOne(file,profiles,{workspace:w.workspace,move:true});
 assert.equal(first.outputs.length,2);assert.equal(first.moved,true);await assert.rejects(stat(file),{code:'ENOENT'});
 assert.deepEqual(await readFile(first.archivePath),original);assert.equal(first.outputs[0].name,'jurassic-park-1993-home-960x499.webp');
 const existing=await readFile(first.outputs[0].path);
 await writeFile(file,original);
 const second=await convertOne(file,profiles,{workspace:w.workspace,archive:true});
 assert.equal(second.name,'jurassic-park-1993-v002');assert.equal(second.moved,false);
 assert.deepEqual(await readFile(file),original);assert.deepEqual(await readFile(first.outputs[0].path),existing);
 const prev=await previewImage(file,profiles[0]);assert.equal(prev.width,960);assert.equal(prev.size,first.outputs[0].size);
 assert.match(prev.before,/^data:image\/webp;base64,/);
});
test('Failure of any variant preserves source and removes only created outputs',async t=>{
 const w=await fixture(t),f=join(w.src,'tiny.png'),original=await img(100,100);await writeFile(f,original);
 await assert.rejects(convertOne(f,[p('good',50,50),p('too-large',960,499)],{workspace:w.workspace,move:true}),/zu klein/);
 assert.deepEqual(await readFile(f),original);
 const workspace=await prepareWorkspace(w.workspace);
 assert.deepEqual(await readdir(workspace.exports),[]);assert.deepEqual(await readdir(workspace.originals),[]);
 const bad=join(w.src,'broken.png');await writeFile(bad,'bad');
 await assert.rejects(convertOne(bad,[p('good',50,50)],{workspace:w.workspace,move:true}));
 assert.equal(await readFile(bad,'utf8'),'bad');
 const safe=join(workspace.originals,'stored.png');await writeFile(safe,original);
 await assert.rejects(convertOne(safe,[p('good',50,50)],{workspace:w.workspace,move:true}),/nicht verschoben/);
 assert.deepEqual(await readFile(safe),original);
});
test('Folder scan deduplicates and optionally includes children',async t=>{
 const w=await fixture(t),f=join(w.src,'one.png'),child=join(w.src,'nested');await mkdir(child);await writeFile(f,await img(20,20));await writeFile(join(child,'two.png'),await img(20,20));
 assert.equal((await collectInputs([w.src,f])).paths.length,1);assert.equal((await collectInputs([w.src,f],{recursive:true})).paths.length,2);
});

test('Links and junctions are rejected while canonical real paths work',async t=>{
 const w=await fixture(t),f=join(w.src,'one.png');await writeFile(f,await img(20,20));
 const link=join(w.root,'linked');
 await symlink(w.src,link,process.platform==='win32'?'junction':'dir');
 await assert.rejects(readSource(join(link,'one.png')),/Dateiverknüpfung/);
 assert.equal((await collectInputs([link],{recursive:true})).paths.length,0);
 await assert.rejects(prepareWorkspace(join(link,'new-studio')),/Dateiverknüpfung/);
 assert.equal((await readSource(f)).width,20);
});

test('Adaptive background preserves complete foreground at exact output dimensions',async t=>{
 const w=await fixture(t),f=join(w.src,'portrait.png');
 const top=await img(80,60,'#ff0000'),bottom=await img(80,60,'#0000ff');
 const original=await sharp({create:{width:80,height:120,channels:3,background:'#000'}}).composite([{input:top,left:0,top:0},{input:bottom,left:0,top:60}]).png().toBuffer();
 await writeFile(f,original);const source=await readSource(f);
 const profile=p('adaptive',240,120,'adaptive','png');
 const result=await encode(source,profile),decoded=await sharp(result.data).removeAlpha().raw().toBuffer({resolveWithObject:true});
 assert.equal(result.width,240);assert.equal(result.height,120);
 const pixel=(x,y)=>[...decoded.data.subarray((y*240+x)*3,(y*240+x)*3+3)];
 assert.deepEqual(pixel(120,5),[255,0,0]);assert.deepEqual(pixel(120,115),[0,0,255]);
 assert.ok(pixel(5,5)[0]>0&&pixel(5,5)[0]<230);
 assert.deepEqual(await readFile(f),original);
 const preview=await previewImage(f,profile);assert.equal(preview.width,240);assert.equal(preview.size,result.size);
 await assert.rejects(encode(source,{...profile,keepMetadata:true}),/Metadaten behalten/);
 const same=await encode(source,p('same',80,120,'adaptive','png'));assert.deepEqual(await sharp(same.data).raw().toBuffer(),await sharp(original).raw().toBuffer());
 const small=await encode(source,p('small',960,499,'adaptive','webp'));assert.equal(small.width,960);assert.equal(small.height,499);
});

test('Crop frame geometry also available for a too-small original without enabling upscaling',()=>{
 const profile=p('home',960,499,'crop','webp',{focusX:0,focusY:1});
 const g=geometry(832,1248,profile,{allowInsufficient:true});
 assert.deepEqual(g.crop,{left:0,top:815,width:832,height:433});
 assert.throws(()=>geometry(832,1248,profile),/zu klein/);
});
