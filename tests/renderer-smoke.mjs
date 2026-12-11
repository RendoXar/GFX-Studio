// Real Electron renderer, synthetic local image and IPC only. No user files.
import {app,BrowserWindow,ipcMain} from 'electron';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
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
 const red=await sharp({create:{width:832,height:624,channels:3,background:'#ff0000'}}).png().toBuffer(),blue=await sharp({create:{width:832,height:624,channels:3,background:'#0000ff'}}).png().toBuffer();
 await writeFile(file,await sharp({create:{width:832,height:1248,channels:3,background:'#000'}}).composite([{input:red,left:0,top:0},{input:blue,left:0,top:624}]).png().toBuffer());
 const home={...PRESETS[0],name:'home',mode:'crop',upscale:true},film={...PRESETS[1],name:'filmcover',mode:'crop'};
 let last=null,request=null;
 ipcMain.handle('test:state',()=>({version:'1.4.0',settings:{language:'de',workspace:root,move:false,archive:false,recursive:false,profiles:[],selectedProfiles:[home,film]},presets:PRESETS,items:[{id:'a',path:file,name:'poster.png'},{id:'b',path:file,name:'second.png'}]}));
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
 await js("document.getElementById('run').click()");
 for(let i=0;i<100&&!request;i++)await sleep(50);
 assert.equal(request.overrides.a.home.focusY,1);assert.equal(request.profiles.length,2);
 console.log('RENDERER SMOKE PASSED: real DOM, SVG coordinates, synthetic drag, per-image/profile state, contextual fields and run payload');
}
// Do not block Electron's ESM entry evaluation on the ready event.
void run().then(async()=>{win?.destroy();await rm(root,{recursive:true,force:true});app.exit(0)}).catch(async e=>{console.error(e);win?.destroy();if(root)await rm(root,{recursive:true,force:true}).catch(()=>{});app.exit(1)});
