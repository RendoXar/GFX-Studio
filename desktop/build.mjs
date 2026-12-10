import {packager} from '@electron/packager';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const output=await packager({
 dir:root,name:'RendoXar GFX Studio',platform:'win32',arch:'x64',electronVersion:'45.6.2',
 out:resolve(root,'release'),overwrite:true,asar:false,prune:true,
 ignore:p=>p!==''&&!/^[/\\](?:engine|desktop|node_modules)(?:[/\\]|$)|^[/\\]package(?:-lock)?\.json$/.test(p)
});
console.log(output.join('\n'));
