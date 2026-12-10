const {contextBridge,ipcRenderer,webUtils}=require('electron');
const invoke=(name,...args)=>ipcRenderer.invoke('gfx:'+name,...args);
contextBridge.exposeInMainWorld('gfx',{
 state:()=>invoke('state'),choose:kind=>invoke('choose',kind),drop:files=>invoke('drop',Array.from(files,f=>webUtils.getPathForFile(f)).filter(Boolean)),
 remove:id=>invoke('remove',id),clear:()=>invoke('clear'),workspace:()=>invoke('workspace'),settings:patch=>invoke('settings',patch),
 preview:(id,profile)=>invoke('preview',id,profile),run:config=>invoke('run',config),cancel:()=>invoke('cancel'),open:type=>invoke('open',type),
 onProgress:callback=>{const handler=(_event,data)=>callback(data);ipcRenderer.on('gfx:progress',handler);return()=>ipcRenderer.removeListener('gfx:progress',handler)}
});
