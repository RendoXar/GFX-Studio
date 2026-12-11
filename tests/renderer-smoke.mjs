// Real Electron renderer, synthetic local image and IPC only. No user files.
import {app,BrowserWindow,ipcMain} from 'electron';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import sharp from 'sharp';
import {PRESETS,previewImage,geometry,validateProfile} from '../engine/converter.mjs';
let root,win;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function run(){
 await app.whenReady();
 root=await mkdtemp(join(tmpdir(),'gfx-renderer-'));
 const file=join(root,'poster.png');
 await writeFile(file,await sharp(Buffer.from("<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"832\" height=\"1248\" viewBox=\"0 0 832 1248\"><defs><linearGradient id=\"sky\" x2=\"0\" y2=\"1\"><stop stop-color=\"#08172c\"/><stop offset=\"1\" stop-color=\"#497c88\"/></linearGradient><linearGradient id=\"land\" x2=\"0\" y2=\"1\"><stop stop-color=\"#2b5b69\"/><stop offset=\"1\" stop-color=\"#08121d\"/></linearGradient><radialGradient id=\"glow\"><stop stop-color=\"#c1ede5\" stop-opacity=\".85\"/><stop offset=\"1\" stop-color=\"#c1ede5\" stop-opacity=\"0\"/></radialGradient></defs><rect width=\"832\" height=\"1248\" fill=\"url(#sky)\"/><circle cx=\"595\" cy=\"320\" r=\"290\" fill=\"url(#glow)\"/><circle cx=\"595\" cy=\"320\" r=\"118\" fill=\"#bdded6\" opacity=\".8\"/><path d=\"M0 680L210 310 310 495 450 260 590 500 690 400 832 620V1248H0Z\" fill=\"#244558\"/><path d=\"M0 760L230 465 335 620 510 430 660 600 832 510V1248H0Z\" fill=\"#326675\"/><path d=\"M0 870L170 650 320 790 475 590 620 770 832 625V1248H0Z\" fill=\"url(#land)\"/><path d=\"M0 1010Q230 870 430 1000T832 985V1248H0Z\" fill=\"#091724\"/><path d=\"M280 1248L390 1015 475 1015 580 1248Z\" fill=\"#183640\" opacity=\".8\"/><path d=\"M330 1248L420 1040 440 1040 500 1248Z\" fill=\"#487c84\" opacity=\".5\"/><g fill=\"#e1f3eb\" opacity=\".65\"><circle cx=\"94\" cy=\"92\" r=\"2\"/><circle cx=\"250\" cy=\"143\" r=\"3\"/><circle cx=\"712\" cy=\"86\" r=\"2\"/><circle cx=\"375\" cy=\"73\" r=\"1.5\"/><circle cx=\"755\" cy=\"245\" r=\"2\"/></g><text x=\"416\" y=\"1065\" fill=\"#b9e8e7\" text-anchor=\"middle\" font-family=\"sans-serif\" font-size=\"46\" font-weight=\"bold\" letter-spacing=\"9\">NORTHBOUND</text><text x=\"416\" y=\"1120\" fill=\"#8cafb5\" text-anchor=\"middle\" font-family=\"sans-serif\" font-size=\"19\" letter-spacing=\"5\">ORIGINAL DEMO ARTWORK</text></svg>")).png().toBuffer());
 const home={...PRESETS[0],name:'home',mode:'crop',upscale:true},film={...PRESETS[1],name:'filmcover',mode:'crop'};
 let last=null,request=null;
 ipcMain.handle('test:state',()=>({version:'1.4.0',settings:{language:'de',workspace:'C:\\GFX Studio Demo',move:false,archive:false,recursive:false,profiles:[],selectedProfiles:[home,film]},presets:PRESETS,items:[{id:'a',path:file,name:'northbound.png'},{id:'b',path:file,name:'second-image.png'}]}));
 ipcMain.handle('test:preview',async(_e,id,p)=>{last={id,p};return previewImage(file,p)});
 ipcMain.handle('test:run',(_e,c)=>{request=c;return {results:[],errors:[],items:[]}});
 win=new BrowserWindow({width:1480,height:940,show:false,webPreferences:{preload:resolve(import.meta.dirname,'renderer-preload.cjs'),contextIsolation:true,sandbox:true,nodeIntegration:false}});
 const js=s=>win.webContents.executeJavaScript(s);
 await win.loadFile(resolve(import.meta.dirname,'../desktop/index.html'));
 async function waitFor(s){for(let i=0;i<100;i++){if(await js(s))return;await sleep(100)}throw Error('Timed out: '+s)}
 await waitFor("document.querySelector('.crop-frame') && !document.getElementById('run').disabled");
 await js("document.getElementById('language').value='en';document.getElementById('language').dispatchEvent(new Event('change'))");
 await waitFor("document.documentElement.lang==='en' && document.getElementById('run').textContent==='START CONVERSION' && !document.getElementById('run').disabled");
 assert.equal(await js("document.querySelector('#mode option[value=crop]').textContent"),'Exact crop');
 await js("document.getElementById('language').value='de';document.getElementById('language').dispatchEvent(new Event('change'))");
 await waitFor("document.documentElement.lang==='de' && document.getElementById('run').textContent==='KONVERTIERUNG STARTEN' && !document.getElementById('run').disabled");
 assert.equal(await js("document.querySelectorAll('input[type=range]').length"),1);
 const first=await js("Number(document.querySelector('.crop-frame').getAttribute('y'))");assert.equal(first,408);
 // Dispatch pointer events in the real SVG coordinate system; emulate pointer capture
 // only because these events are synthetic rather than OS mouse events.
 await js("(()=>{const s=document.querySelector('.crop-overlay');s.setPointerCapture=()=>{};s.hasPointerCapture=()=>false;const m=s.getScreenCTM();const emit=(type,x,y)=>{const p=new DOMPoint(x,y).matrixTransform(m);s.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:1,button:0,clientX:p.x,clientY:p.y}))};emit('pointerdown',416,624);emit('pointermove',416,1248);emit('pointerup',416,1248)})()");
 await waitFor("Number(document.querySelector('.crop-frame').getAttribute('y'))===816 && !document.getElementById('run').disabled");
 assert.equal(last.p.focusY,1);assert.equal(geometry(832,1248,validateProfile(last.p)).crop.top,816);
 // Check independent crop positions for the second source and film profile.
 await js("document.querySelectorAll('#sources .entry>button:first-child')[1].click()");
 await waitFor("Number(document.querySelector('.crop-frame')?.getAttribute('y'))===408 && !document.getElementById('run').disabled");
 await js("document.querySelectorAll('#sources .entry>button:first-child')[0].click()");
 await waitFor("Number(document.querySelector('.crop-frame')?.getAttribute('y'))===816 && !document.getElementById('run').disabled");
 await js("document.querySelectorAll('#profiles .entry>button:first-child')[1].click()");
 await waitFor("Number(document.querySelector('.crop-frame')?.getAttribute('height'))===1248 && !document.getElementById('run').disabled");
 await js("document.getElementById('format').value='png';document.getElementById('format').dispatchEvent(new Event('change'))");
 assert.equal(await js("document.getElementById('quality-field').hidden && document.getElementById('lossless-field').hidden && document.getElementById('background-field').hidden"),true);
 await js("document.getElementById('mode').value='inside';document.getElementById('mode').dispatchEvent(new Event('change'))");
 await waitFor("!document.querySelector('.crop-overlay') && !document.getElementById('run').disabled");
 await js("document.querySelectorAll('#profiles .entry>button:first-child')[0].click()");
 await waitFor("Number(document.querySelector('.crop-frame')?.getAttribute('y'))===816 && !document.getElementById('run').disabled");
 // Capture the actual renderer in English with a synthetic workspace and artwork.
 if(process.env.RX_DOC_SCREENSHOT){
  await js("document.getElementById('language').value='en';document.getElementById('language').dispatchEvent(new Event('change'))");
  await waitFor("document.documentElement.lang==='en' && Number(document.querySelector('.crop-frame')?.getAttribute('y'))===816 && !document.getElementById('run').disabled");
  await sleep(350);
  const shot=await win.webContents.capturePage();
  assert.ok(!shot.isEmpty(),'Screenshot is empty');
  const bytes=await sharp(shot.toPNG()).resize({width:1480,withoutEnlargement:true}).webp({quality:86}).toBuffer();
  const stats=await sharp(bytes).stats();assert.ok(stats.channels.some(c=>c.stdev>10),'Screenshot is blank');
  await mkdir(resolve(process.env.RX_DOC_SCREENSHOT,'..'),{recursive:true});await writeFile(process.env.RX_DOC_SCREENSHOT,bytes);
  // Transfer optimized screenshot through the build log to the repo commit.
  const encoded=bytes.toString('base64');for(let i=0;i<encoded.length;i+=1000)console.log('RX_DOC_IMAGE:'+encoded.slice(i,i+1000));
 }
 await js("document.getElementById('run').click()");
 for(let i=0;i<100&&!request;i++)await sleep(50);
 assert.equal(request.overrides.a.home.focusY,1);assert.equal(request.profiles.length,2);
 console.log('RENDERER SMOKE PASSED: DE/EN switch, real DOM, SVG coordinates, synthetic drag, per-image/profile state, contextual fields and run payload');
}
// Do not block Electron's ESM entry evaluation on the ready event.
void run().then(async()=>{win?.destroy();await rm(root,{recursive:true,force:true});app.exit(0)}).catch(async e=>{console.error(e);win?.destroy();if(root)await rm(root,{recursive:true,force:true}).catch(()=>{});app.exit(1)});
