import {app,BrowserWindow,dialog,ipcMain,shell,session} from 'electron';
import {resolve,dirname,join,basename,isAbsolute} from 'node:path';
import {fileURLToPath} from 'node:url';
import {readFile,writeFile,mkdir,rename} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import './i18n.js';
import {PRESETS,LIMITS,VERSION,validateProfile,collectInputs,prepareWorkspace,convertOne,previewImage} from '../engine/converter.mjs';

const here=dirname(fileURLToPath(import.meta.url));
const root=app.isPackaged?dirname(process.execPath):resolve(here,'..');
const settingsPath=()=>join(app.getPath('userData'),'settings.json');
let win=null,settings={workspace:root,move:false,recursive:false,profiles:[],selectedProfiles:[],archive:false,language:'en'},busy=false,previewBusy=false,cancel=false;
const inputs=new Map();
const t=value=>GFX_I18N.translate(value,settings.language);
async function loadSettings(){
 settings.language=GFX_I18N.normalize(app.getLocale());
 try{
  const s=JSON.parse(await readFile(settingsPath(),'utf8'));
  if(typeof s.workspace==='string'&&isAbsolute(s.workspace))settings.workspace=s.workspace;
  if(s.language==='de'||s.language==='en')settings.language=s.language;
  settings.move=s.move===true;settings.archive=s.archive===true;settings.recursive=s.recursive===true;
  if(Array.isArray(s.profiles))settings.profiles=s.profiles.slice(0,100).map(validateProfile);
  if(Array.isArray(s.selectedProfiles))settings.selectedProfiles=s.selectedProfiles.slice(0,LIMITS.profiles).map(validateProfile);
 }catch{}
}
async function saveSettings(){
 const path=settingsPath(),tmp=path+'.'+randomUUID()+'.tmp';
 await mkdir(dirname(path),{recursive:true});await writeFile(tmp,JSON.stringify(settings,null,2)+'\n',{flag:'wx'});await rename(tmp,path);
}
function register(name,fn){
 ipcMain.handle('gfx:'+name,async(event,...args)=>{
  if(!win||event.sender!==win.webContents||event.senderFrame!==win.webContents.mainFrame)throw Error('Ungültiger Aufruf.');
  return await fn(...args);
 });
}
const idle=()=>{if(busy)throw Error('Konvertierung läuft bereits.')};
async function add(paths){
 idle();if(!Array.isArray(paths)||paths.length>LIMITS.batch)throw Error('Zu viele Eingabepfade.');
 const result=await collectInputs(paths,{recursive:settings.recursive,exclude:[join(settings.workspace,'01 - Originals'),join(settings.workspace,'02 - Export')]});
 const known=new Set([...inputs.values()].map(x=>x.path));
 for(const path of result.paths){
  if(inputs.size>=LIMITS.batch)break;
  if(!known.has(path)){const id=randomUUID();inputs.set(id,{id,path,name:basename(path)});known.add(path)}
 }
 return {items:[...inputs.values()],errors:result.errors,limitReached:result.limitReached||inputs.size>=LIMITS.batch};
}
register('state',()=>({version:VERSION,settings,presets:PRESETS,limits:LIMITS,items:[...inputs.values()]}));
register('choose',async kind=>{
 idle();
 const props=kind==='folder'?['openDirectory']:['openFile','multiSelections'];
 const result=await dialog.showOpenDialog(win,{properties:props,...(kind==='folder'?{}:{filters:[{name:t('Bilddateien'),extensions:['png','jpg','jpeg','webp','avif','tif','tiff','gif']}]})});
 return result.canceled?{items:[...inputs.values()],errors:[]}:add(result.filePaths);
});
register('drop',add);
register('remove',id=>{idle();inputs.delete(id);return [...inputs.values()]});
register('clear',()=>{idle();inputs.clear();return []});
register('workspace',async()=>{
 idle();const r=await dialog.showOpenDialog(win,{properties:['openDirectory','createDirectory']});
 if(!r.canceled){await prepareWorkspace(r.filePaths[0]);settings.workspace=r.filePaths[0];await saveSettings()}
 return settings.workspace;
});
register('settings',async patch=>{
 idle();
 if(patch.language==='de'||patch.language==='en')settings.language=patch.language;
 for(const key of ['move','archive','recursive'])if(typeof patch[key]==='boolean')settings[key]=patch[key];
 if(Array.isArray(patch.profiles))settings.profiles=patch.profiles.slice(0,100).map(validateProfile);
 if(Array.isArray(patch.selectedProfiles))settings.selectedProfiles=patch.selectedProfiles.slice(0,LIMITS.profiles).map(validateProfile);
 await saveSettings();return settings;
});
register('preview',async(id,p)=>{
 idle();if(previewBusy)throw Error('Vorschau wird bereits berechnet.');
 const item=inputs.get(id);if(!item)throw Error('Bild nicht mehr ausgewählt.');
 previewBusy=true;try{return await previewImage(item.path,validateProfile(p))}finally{previewBusy=false}
});
register('open',async type=>{
 const w=await prepareWorkspace(settings.workspace);
 const result=await shell.openPath(type==='originals'?w.originals:w.exports);
 if(result)throw Error(result);return true;
});
register('cancel',()=>{cancel=true;return true});
register('run',async config=>{
 idle();if(previewBusy)throw Error('Bitte laufende Vorschau abschließen.');
 if(!inputs.size)throw Error('Keine Bilder ausgewählt.');
 if(!Array.isArray(config.profiles)||!config.profiles.length||config.profiles.length>LIMITS.profiles)throw Error('1–20 Profile auswählen.');
 const profiles=config.profiles.map(validateProfile);
 const move=config.move===true,archive=config.archive===true;
 if(move){
  const confirm=await dialog.showMessageBox(win,{type:'warning',buttons:[t('Abbrechen'),t('Originale nach Prüfung verschieben')],defaultId:0,cancelId:0,title:t('Originaldateien verschieben?'),message:inputs.size+' '+t('ausgewählte Originale werden nach erfolgreicher Ausgabe bytegenau archiviert.'),detail:t('Erst nach Prüfung aller Ausgaben und der Archivkopie wird die jeweilige Quelldatei am bisherigen Ort entfernt. Bei Fehler bleibt sie erhalten.')});
  if(confirm.response!==1)return {results:[],errors:[],cancelled:true};
 }
 busy=true;cancel=false;const results=[],errors=[],items=[...inputs.values()];
 try{
  await prepareWorkspace(settings.workspace);
  for(let i=0;i<items.length;i++){
   if(cancel)break;
   const item=items[i];
   win.webContents.send('gfx:progress',{done:i,total:items.length,name:item.name});
   try{
    const custom=config.overrides?.[item.id]??{};
    const perImage=profiles.map(p=>validateProfile({...p,...(custom[p.name]??{}),name:p.name,width:p.width,height:p.height,format:p.format,mode:p.mode,quality:p.quality,lossless:p.lossless,keepMetadata:p.keepMetadata,upscale:p.upscale,background:p.background}));
    const result=await convertOne(item.path,perImage,{workspace:settings.workspace,move,archive,name:config.names?.[item.id]});
    results.push({...result,id:item.id});inputs.delete(item.id);
   }catch(e){errors.push({id:item.id,name:item.name,error:e.message})}
   win.webContents.send('gfx:progress',{done:i+1,total:items.length,name:item.name,success:results.length,failed:errors.length});
  }
  return {results,errors,cancelled:cancel,items:[...inputs.values()]};
 }finally{busy=false;cancel=false}
});

function createWindow(){
 win=new BrowserWindow({width:1480,height:940,minWidth:980,minHeight:660,backgroundColor:'#09111b',title:'RENDOXAR // GFX STUDIO',autoHideMenuBar:true,webPreferences:{preload:join(here,'preload.cjs'),contextIsolation:true,sandbox:true,nodeIntegration:false,webSecurity:true}});
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
 win.webContents.on('will-navigate',e=>e.preventDefault());
 win.on('close',e=>{if(busy){e.preventDefault();cancel=true;win.webContents.send('gfx:progress',{closing:true})}});
 win.on('closed',()=>{win=null});
 win.loadFile(join(here,'index.html'));
}
if(!app.requestSingleInstanceLock())app.quit();
else{
 app.on('second-instance',()=>{if(win){if(win.isMinimized())win.restore();win.focus()}});
 app.whenReady().then(async()=>{
  session.defaultSession.setPermissionRequestHandler((_wc,_permission,callback)=>callback(false));
  session.defaultSession.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*','ws://*/*','wss://*/*']},(_details,callback)=>callback({cancel:true}));
  await loadSettings();createWindow();
 });
 app.on('window-all-closed',()=>app.quit());
}
