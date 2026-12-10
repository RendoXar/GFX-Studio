import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {inspectMetadata,standardMetadataPresent} from '../engine/metadata.mjs';
import {PRESETS,readSource,encode,previewImage,convertOne} from '../engine/converter.mjs';
const profile={...PRESETS[0],name:'privacy',width:320,height:240,mode:'inside'};
test('Metadata indicators: bounded EXIF tags, GPS and software; invalid offsets safe',()=>{
 const b=Buffer.alloc(38);b.write('II');b.writeUInt16LE(42,2);b.writeUInt32LE(8,4);b.writeUInt16LE(2,8);b.writeUInt16LE(0x8825,10);b.writeUInt16LE(0x0131,22);
 const m=inspectMetadata(Buffer.alloc(0),{format:'tiff',exif:b});
 assert.equal(m.exif,true);assert.equal(m.gps,true);assert.equal(m.software,true);assert.equal(m.provenanceChecked,false);
 b.writeUInt32LE(0xffffffff,4);assert.equal(inspectMetadata(Buffer.alloc(0),{exif:b}).gps,false);
});
test('Container hints detect PNG text keys and possible origin container without exposing values',()=>{
 function chunk(type,data){const header=Buffer.alloc(8);header.writeUInt32BE(data.length);header.write(type,4);return Buffer.concat([header,data,Buffer.alloc(4)])}
 const bytes=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('tEXt',Buffer.from('prompt\0private text')),chunk('iTXt',Buffer.from('Software\0tool')),chunk('caBX',Buffer.from('synthetic marker')),chunk('IEND',Buffer.alloc(0))]);
 const m=inspectMetadata(bytes,{format:'png'});
 assert.equal(m.text,true);assert.equal(m.prompt,true);assert.equal(m.software,true);assert.equal(m.provenance,true);assert.equal(m.provenanceChecked,true);
 assert.ok(!JSON.stringify(m).includes('private text'));
 assert.doesNotThrow(()=>inspectMetadata(bytes.subarray(0,20),{format:'png'}));
});
test('Real encoded output and archived original: ordinary metadata removal and retained metadata',async t=>{
 const root=await mkdtemp(join(tmpdir(),'gfx-meta-'));t.after(()=>rm(root,{recursive:true,force:true,maxRetries:5,retryDelay:100}));
 const file=join(root,'source.jpg');
 const original=await sharp({create:{width:640,height:480,channels:3,background:'#174159'}}).withExif({IFD0:{Software:'Synthetic test tool',Artist:'Test author'}}).jpeg().toBuffer();
 await writeFile(file,original);
 const source=await readSource(file);const before=inspectMetadata(source.bytes,source.meta);
 assert.equal(before.exif,true);assert.equal(before.software,true);
 for(const format of ['webp','jpeg','png','avif']){
  const r=await encode(source,{...profile,format});
  assert.equal(r.metadata.exif,false);assert.equal(standardMetadataPresent(r.metadata),false,format);
  assert.deepEqual(r.metadata,inspectMetadata(r.data,await sharp(r.data).metadata()));
 }
 const kept=await encode(source,{...profile,format:'jpeg',keepMetadata:true});
 assert.equal(kept.metadata.exif,true);
 const preview=await previewImage(file,profile);assert.equal(preview.sourceMetadata.exif,true);assert.equal(preview.outputMetadata.exif,false);
 const result=await convertOne(file,[profile],{workspace:join(root,'work'),archive:true});
 assert.equal(result.outputs[0].metadataRemaining,false);assert.equal(result.outputs[0].metadataRequested,false);
 assert.deepEqual(await readFile(result.archivePath),original);assert.deepEqual(await readFile(file),original);
});
