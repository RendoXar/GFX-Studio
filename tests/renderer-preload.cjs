const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('gfx',{
 state:()=>ipcRenderer.invoke('test:state'),settings:()=>Promise.resolve({}),
 preview:(id,p)=>ipcRenderer.invoke('test:preview',id,p),onProgress:()=>{},
 run:c=>ipcRenderer.invoke('test:run',c)
});
