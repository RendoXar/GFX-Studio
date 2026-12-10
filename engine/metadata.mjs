// Read-only indicators, not a forensic or C2PA signature verifier.
function exifTags(buffer){
 const tags=new Set();
 if(!Buffer.isBuffer(buffer))return tags;
 let b=buffer;
 if(b.subarray(0,6).equals(Buffer.from('Exif\0\0')))b=b.subarray(6);
 if(b.length<8)return tags;
 const order=b.toString('ascii',0,2);
 if(order!=='II'&&order!=='MM')return tags;
 const le=order==='II',u16=i=>le?b.readUInt16LE(i):b.readUInt16BE(i),u32=i=>le?b.readUInt32LE(i):b.readUInt32BE(i);
 if(u16(2)!==42)return tags;
 const offset=u32(4);
 if(offset<8||offset>b.length-2)return tags;
 const n=u16(offset);
 if(n>4096||offset+2+n*12>b.length)return tags;
 for(let i=0;i<n;i++)tags.add(u16(offset+2+i*12));
 return tags;
}
function containerHints(bytes){
 const hints={text:false,software:false,prompt:false,provenance:false};
 const keyword=key=>{
  hints.text=true;
  if(/^(software|creator tool|creatortool|generator|application)$/i.test(key))hints.software=true;
  if(/^(prompt|negative prompt|parameters|workflow|generation parameters|ai prompt)$/i.test(key))hints.prompt=true;
 };
 if(bytes.length>=8&&bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))){
  for(let i=8;i+12<=bytes.length;){
   const n=bytes.readUInt32BE(i),type=bytes.toString('ascii',i+4,i+8),start=i+8;
   if(n>bytes.length-start-4)break;
   if(['tEXt','zTXt','iTXt'].includes(type)){
    hints.text=true;
    const key=bytes.subarray(start,start+Math.min(n,80)),end=key.indexOf(0);
    if(end>=0)keyword(key.toString('latin1',0,end));
   }
   if(type==='caBX')hints.provenance=true;
   i=start+n+4;if(type==='IEND')break;
  }
 }else if(bytes.length>=2&&bytes[0]===255&&bytes[1]===216){
  for(let i=2;i+1<bytes.length;){
   if(bytes[i++]!==255)break;
   while(i<bytes.length&&bytes[i]===255)i++;
   const marker=bytes[i++];
   if(marker===0xda||marker===0xd9)break;
   if(marker===1||marker>=0xd0&&marker<=0xd7)continue;
   if(i+2>bytes.length)break;
   const n=bytes.readUInt16BE(i);
   if(n<2||n>bytes.length-i)break;
   if(marker===0xfe)hints.text=true;
   if(marker===0xeb&&n>=4&&bytes.toString('ascii',i+2,i+4)==='JP')hints.provenance=true;
   i+=n;
  }
 }else if(bytes.length>=12&&bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP'){
  for(let i=12;i+8<=bytes.length;){
   const type=bytes.toString('ascii',i,i+4),n=bytes.readUInt32LE(i+4);
   if(n>bytes.length-i-8)break;
   if(type==='JUMB')hints.provenance=true;
   i+=8+n+(n%2);
  }
 }
 return hints;
}
export function inspectMetadata(bytes,m){
 const tags=exifTags(m.exif),h=containerHints(bytes);
 const xmp=typeof m.xmpAsString==='string'?m.xmpAsString.slice(0,262144):Buffer.isBuffer(m.xmp)?m.xmp.subarray(0,262144).toString('utf8'):'';
 for(const item of Array.isArray(m.comments)?m.comments:[]){
  h.text=true;const key=typeof item?.keyword==='string'?item.keyword:'';
  if(/^(software|creator tool|creatortool|generator|application)$/i.test(key))h.software=true;
  if(/^(prompt|negative prompt|parameters|workflow|generation parameters|ai prompt)$/i.test(key))h.prompt=true;
 }
 return {
  exif:Boolean(m.exif?.length),gps:tags.has(0x8825)||/\bGPS(?:Latitude|Longitude|Altitude)\b/i.test(xmp),
  xmp:Boolean(m.xmp?.length||m.xmpAsString),iptc:Boolean(m.iptc?.length),icc:Boolean(m.icc?.length||m.hasProfile),
  text:h.text,software:h.software||tags.has(0x0131)||/\b(?:CreatorTool|Software)\b/i.test(xmp),
  prompt:h.prompt||/\b(?:NegativePrompt|GenerationParameters|AIPrompt|prompt)\b/i.test(xmp),
  provenance:h.provenance,provenanceChecked:['jpeg','png','webp'].includes(m.format)
 };
}
export const standardMetadataPresent=m=>['exif','gps','xmp','iptc','text','software','prompt'].some(k=>m[k]);
