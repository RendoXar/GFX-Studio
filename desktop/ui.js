'use strict';
const $=id=>document.getElementById(id);
const api=window.gfx;
let state,items=[],profiles=[],custom=[],selected=null,active=0,busy=false,previewRunning=false,previewAgain=false,timer=null,revision=0,settingsQueue=Promise.resolve(),aspectRatio=1;
let cropView=null,drag=null,language='de',lastResults=null;
const t=value=>GFX_I18N.translate(value,language);
const staticNodes=[],staticAttrs=[];
function collectStatic(){
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 while(walker.nextNode()){const n=walker.currentNode,v=n.nodeValue.trim();if(GFX_I18N.keys.includes(v))staticNodes.push([n,n.nodeValue,v]);}
 for(const el of document.querySelectorAll('[aria-label],[placeholder]'))for(const key of ['aria-label','placeholder']){const v=el.getAttribute(key);if(v&&GFX_I18N.keys.includes(v))staticAttrs.push([el,key,v]);}
}
function applyLanguage(){
 document.documentElement.lang=language;$('language').value=language;
 for(const [n,original,v] of staticNodes)if(n.isConnected)n.nodeValue=original.replace(v,()=>t(v));
 for(const [el,key,v] of staticAttrs)if(el.isConnected)el.setAttribute(key,t(v));
}

const names=Object.create(null),overrides=Object.create(null);
const clone=p=>({...p});
const slug=value=>{const s=String(value??'').toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,80).replace(/-+$/,'')||'bild';return /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(s)?'bild-'+s:s};
const fmt=n=>!Number.isFinite(n)?'–':n>=1048576?(n/1048576).toFixed(2)+' MiB':n>=1024?(n/1024).toFixed(1)+' KiB':n+' B';
const message=(text,bad=false)=>{$('message').textContent=t(text);$('message').className=bad?'bad-text':''};
const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e};
function save(patch){
 settingsQueue=settingsQueue.catch(()=>{}).then(()=>api.settings(patch)).catch(e=>message(e.message,true));
 return settingsQueue;
}
function saveProfiles(){return save({selectedProfiles:profiles.map(clone)})}
function focusFor(p){return selected&&overrides[selected]?.[slug(p.name)]||{focusX:p.focusX??.5,focusY:p.focusY??.5}}
function showCanvas(id,src,text){const canvas=$(id);canvas.replaceChildren();if(src){const img=node('img');img.src=src;img.alt=t(id==='before'?'Originalvorschau':'Ausgabevorschau');canvas.append(img)}else canvas.append(node('span',t(text)))}
// SVG coordinates are the actual auto-oriented source pixels, not the
// letterboxed canvas coordinates. The backend supplies the crop dimensions.
const svgNode=(tag,attrs={})=>{const el=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));return el};
function clearCrop(){
 drag=null;cropView=null;$('before').querySelector('.crop-overlay')?.remove();$('crop-tools').hidden=true;
}
function paintCrop(){
 const v=cropView,p=profiles[active];if(!v||!p)return;
 const f=focusFor(p),x=Math.round((v.sw-v.cw)*f.focusX),y=Math.round((v.sh-v.ch)*f.focusY);
 v.x=x;v.y=y;
 v.mask.setAttribute('d','M0 0H'+v.sw+'V'+v.sh+'H0Z M'+x+' '+y+'h'+v.cw+'v'+v.ch+'h-'+v.cw+'Z');
 v.frame.setAttribute('x',x);v.frame.setAttribute('y',y);
 $('crop-caption').textContent=t('Ausschnitt')+' '+v.cw+' × '+v.ch+' px → '+p.width+' × '+p.height+' px';
}
function setCrop(x,y){
 const v=cropView,p=profiles[active];if(!v||!p||busy||selected!==v.id||slug(p.name)!==v.profile)return;
 const clamp=n=>Math.min(1,Math.max(0,n)),prior=focusFor(p);
 overrides[selected]??=Object.create(null);
 overrides[selected][slug(p.name)]={focusX:v.sw>v.cw?clamp(x/(v.sw-v.cw)):prior.focusX,focusY:v.sh>v.ch?clamp(y/(v.sh-v.ch)):prior.focusY};
 paintCrop();schedule(true);
}
function showCrop(result,id,p){
 clearCrop();const g=result.geometry?.crop;if(!g||p.mode!=='crop')return;
 const sw=result.sourceWidth,sh=result.sourceHeight;
 const svg=svgNode('svg',{class:'crop-overlay',viewBox:'0 0 '+sw+' '+sh,preserveAspectRatio:'xMidYMid meet',tabindex:'0',role:'group','aria-label':t('Bildausschnitt verschieben, auch mit Pfeiltasten')});
 const mask=svgNode('path',{'fill-rule':'evenodd',class:'crop-mask'}),frame=svgNode('rect',{width:g.width,height:g.height,class:'crop-frame','vector-effect':'non-scaling-stroke'});
 svg.append(svgNode('rect',{width:sw,height:sh,fill:'transparent','pointer-events':'all'}),mask,frame);$('before').append(svg);
 cropView={id,profile:slug(p.name),sw,sh,cw:g.width,ch:g.height,svg,mask,frame};
 $('crop-tools').hidden=false;paintCrop();
 const point=ev=>{const m=svg.getScreenCTM();return m?new DOMPoint(ev.clientX,ev.clientY).matrixTransform(m.inverse()):null};
 svg.addEventListener('pointerdown',ev=>{
  if(busy||ev.button!==0||!cropView)return;const pt=point(ev);if(!pt||pt.x<0||pt.y<0||pt.x>sw||pt.y>sh)return;
  ev.preventDefault();svg.focus({preventScroll:true});const v=cropView;
  const inside=pt.x>=v.x&&pt.x<=v.x+v.cw&&pt.y>=v.y&&pt.y<=v.y+v.ch;
  drag={id:ev.pointerId,dx:inside?pt.x-v.x:v.cw/2,dy:inside?pt.y-v.y:v.ch/2};
  svg.setPointerCapture(ev.pointerId);setCrop(pt.x-drag.dx,pt.y-drag.dy);
 });
 svg.addEventListener('pointermove',ev=>{if(drag?.id!==ev.pointerId)return;const pt=point(ev);if(pt)setCrop(pt.x-drag.dx,pt.y-drag.dy)});
 const finish=ev=>{if(drag?.id===ev.pointerId){drag=null;if(svg.hasPointerCapture(ev.pointerId))svg.releasePointerCapture(ev.pointerId);schedule(true)}};
 svg.addEventListener('pointerup',finish);svg.addEventListener('pointercancel',finish);svg.addEventListener('lostpointercapture',finish);
 svg.addEventListener('keydown',ev=>{const v=cropView;if(!v||busy)return;const steps={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};const step=steps[ev.key];if(!step)return;ev.preventDefault();const n=ev.shiftKey?10:1;setCrop(v.x+step[0]*n,v.y+step[1]*n)});
}
function renderMetadata(before,after){
 const root=$('metadata-report');root.replaceChildren();
 if(!before){root.append(node('p',t('Noch kein Bild geprüft.'),'muted'));$('metadata-summary').textContent=t('Bild auswählen');return}
 const rows=[['exif','EXIF'],['gps','GPS-Hinweis'],['xmp','XMP'],['iptc','IPTC'],['text','Text / Kommentare'],['software','Software-Hinweis'],['prompt','Prompt / Parameter'],['icc','ICC-Farbprofil'],['provenance','Herkunftscontainer (Hinweis)']];
 const table=node('table');const head=node('tr');for(const v of ['Typ','Original','Ausgabe'])head.append(node('th',t(v)));table.append(head);
 for(const [key,label] of rows){
  const row=node('tr');row.append(node('td',t(label)));
  for(const value of [before,after]){
   const known=value&&(key!=='provenance'||value.provenanceChecked);
   const found=known&&value[key];
   row.append(node('td',t(!known?'Nicht geprüft':found?'Erkannt':'Nicht erkannt'),found?'metadata-found':'muted'));
  }
  table.append(row);
 }
 root.append(table);
 const fields=rows.filter(([k])=>k!=='icc'&&k!=='provenance');
 const from=fields.filter(([k])=>before[k]).length,to=after?fields.filter(([k])=>after[k]).length:null;
 $('metadata-summary').textContent=(to===null?from:from+' → '+to)+' '+t('erkannte Felder');
}
function resetPreview(text='Bereit'){
 clearCrop();renderMetadata(null,null);$('preview-state').textContent=t(text);showCanvas('before',null,'Bild auswählen');showCanvas('after',null,'Profil auswählen');
 for(const id of ['before-meta','after-meta'])$(id).textContent='';
 for(const id of ['original-size','output-size','saving'])$(id).textContent='–';
}
function schedule(keepCrop=false){
 if(!keepCrop)clearCrop();revision++;previewAgain=true;clearTimeout(timer);if(!keepCrop)renderMetadata(null,null);
 updateButtons();if(busy)return;
 timer=setTimeout(()=>void refreshPreview(),180);
}
async function refreshPreview(){
 if(busy||previewRunning)return;
 previewAgain=false;
 const p=profiles[active],id=selected,rev=revision;
 if(!p||!id){resetPreview();updateButtons();return}
 if(!Number.isInteger(p.width)||!Number.isInteger(p.height)||p.width<1||p.height<1){resetPreview('Pixelgröße eingeben');updateButtons();return}
 previewRunning=true;updateButtons();$('preview-state').textContent=t('Berechne echte Ausgabe …');
 try{
  const result=await api.preview(id,{...p,...focusFor(p)});
  if(rev!==revision||busy)return;
  if(!drag&&(!cropView||cropView.id!==id||cropView.profile!==slug(p.name)||cropView.sw!==result.sourceWidth||cropView.sh!==result.sourceHeight)){showCanvas('before',result.before);showCrop(result,id,p)}
  showCanvas('after',result.after,result.error||'Keine Ausgabe');renderMetadata(result.sourceMetadata,result.outputMetadata);
  $('before-meta').textContent=result.sourceWidth+' × '+result.sourceHeight+' px';
  $('original-size').textContent=fmt(result.sourceSize);$('output-size').textContent=fmt(result.size);
  if(result.error){$('after-meta').textContent='';$('saving').textContent='–';$('preview-state').textContent=t('Ausgabe prüfen');message(result.error,true);return}
  $('after-meta').textContent=result.width+' × '+result.height+' px';
  const saving=(1-result.size/result.sourceSize)*100;
  $('saving').textContent=(saving>0?'−':saving<0?'+':'')+Math.abs(saving).toFixed(1)+' %';$('saving').className=saving<0?'bad-text':'good-text';
  $('preview-state').textContent=t('Kodierte Ausgabe · Vorschau verkleinert');
 }catch(e){if(rev===revision&&!busy){resetPreview(e.message.replace(/^Error invoking remote method '[^']+': Error: /,''));message(e.message,true)}}
 finally{previewRunning=false;if(previewAgain&&!busy)void refreshPreview();updateButtons()}
}
function updateButtons(){
 $('run').disabled=busy||!items.length||!profiles.length||previewRunning||previewAgain;
 $('cancel').disabled=!busy;
}
function showItems(){
 $('count').textContent=items.length+' '+t('Bilder');$('sources').replaceChildren();
 if(!items.some(x=>x.id===selected))selected=items[0]?.id??null;
 for(const item of items){
  const row=node('div',undefined,'entry'+(item.id===selected?' active':''));
  const b=node('button',names[item.id]||item.name);b.title=item.path;b.disabled=busy;b.onclick=()=>{selected=item.id;showItems();showEditor();schedule()};
  const x=node('button','×','remove');x.title=t('Aus Liste entfernen');x.disabled=busy;x.onclick=async()=>act(async()=>{items=await api.remove(item.id);delete names[item.id];delete overrides[item.id];showItems();showEditor();schedule()});
  row.append(b,x);$('sources').append(row);
 }
 const item=items.find(x=>x.id===selected);$('motif').value=selected?names[selected]||'':'';$('motif').placeholder=item?.name.replace(/\.[^.]+$/,'')||t('Wird aus Dateiname erzeugt');$('motif').disabled=busy||!selected;updateButtons();
}
function showPresets(){
 const select=$('presets'),old=select.value;select.replaceChildren();
 [...state.presets,...custom].forEach((p,i)=>{const o=node('option',(i<state.presets.length?t(p.name):p.name)+' · '+p.width+' × '+p.height);o.value=String(i);select.append(o)});
 if([...select.options].some(o=>o.value===old))select.value=old;
}
function showProfiles(){
 $('profiles').replaceChildren();$('profile-count').textContent=profiles.length;
 profiles.forEach((p,i)=>{
  const row=node('div',undefined,'entry'+(i===active?' active':'')),b=node('button',p.name);
  b.append(node('small',p.width+' × '+p.height+' · '+p.format.toUpperCase()+(p.format==='png'?'':p.lossless&&['webp','avif'].includes(p.format)?' · Lossless':' · Q'+p.quality)));b.disabled=busy;
  b.onclick=()=>{active=i;showProfiles();showEditor();schedule()};
  const x=node('button','×','remove');x.disabled=busy;x.title=t('Ausgabeprofil entfernen');x.onclick=()=>{for(const row of Object.values(overrides))delete row[slug(p.name)];profiles.splice(i,1);active=Math.max(0,Math.min(active,profiles.length-1));showProfiles();showEditor();void saveProfiles();schedule()};
  row.append(b,x);$('profiles').append(row);
 });updateButtons();
}
const profileFields=['profile-name','width','height','mode','format','background','quality','lossless','keepMetadata','upscale','aspect'];
function showContext(p){
 const lossless=['webp','avif'].includes(p.format),quality=p.format!=='png'&&!(lossless&&p.lossless);
 $('quality-field').hidden=!quality;$('lossless-field').hidden=!lossless;
 $('background-field').hidden=!(p.mode==='pad'||p.mode==='adaptive'||p.format==='jpeg');
 $('crop-note').hidden=p.mode!=='crop';$('adaptive-note').hidden=p.mode!=='adaptive';
 $('quality').disabled=busy||!quality;$('lossless').disabled=busy||!lossless;
 $('quality-value').textContent=p.quality+'/100';
 $('advanced-summary').textContent=t(p.keepMetadata?'Metadaten an':'Metadaten aus')+' · Upscaling '+t(p.upscale?'an':'aus');
}
function showEditor(){
 const p=profiles[active];$('editor').hidden=!p;if(!p)return;
 $('profile-name').value=p.name;$('width').value=p.width;$('height').value=p.height;
 for(const k of ['mode','format','background','quality'])$(k).value=p[k];
 for(const k of ['lossless','keepMetadata','upscale'])$(k).checked=!!p[k];
 showContext(p);
 aspectRatio=p.width/p.height;
}
function updateProfile(key){
 const p=profiles[active];if(!p||busy)return;
 if(key==='profile-name'){
  const old=slug(p.name),next=slug($(key).value);if(profiles.some(x=>x!==p&&slug(x.name)===next)){$(key).value=p.name;message('Profilnamen müssen eindeutig sein.',true);return}p.name=next;$(key).value=p.name;
  for(const row of Object.values(overrides))if(row[old]){row[p.name]=row[old];if(old!==p.name)delete row[old]}
 }else if(key==='width'||key==='height'){
  const val=Number($(key).value);if(!Number.isSafeInteger(val)||val<1||val>12000){$(key).value=p[key];message('Pixelgröße: 1–12000.',true);return}
  p[key]=val;if($('aspect').checked){
   const other=key==='width'?'height':'width',n=key==='width'?val/aspectRatio:val*aspectRatio;
   p[other]=Math.max(1,Math.min(12000,Math.round(n)));$(other).value=p[other];
  }else aspectRatio=p.width/p.height;
 }else if(['lossless','keepMetadata','upscale'].includes(key))p[key]=$(key).checked;
 else p[key]=key==='quality'?Number($(key).value):$(key).value;
 showContext(p);
 showProfiles();void saveProfiles();schedule();
}
async function act(fn){try{await fn()}catch(e){message(e.message,true)}}
function applyItems(result){
 items=result.items;showItems();showEditor();schedule();
 message(items.length+' '+t('Bilder ausgewählt.')+(result.limitReached?' '+t('Limit erreicht.'):'')+(result.errors?.length?' '+result.errors.length+' '+t('Pfade übersprungen:')+' '+t(result.errors[0].error):''));
}
function setBusy(value){
 busy=value;clearCrop();
 for(const id of ['language','files','folder','recursive','clear','workspace-pick','open-originals','open-export','presets','add-profile','save-profile','move','archive',...profileFields])$(id).disabled=value;
 showItems();showProfiles();showEditor();updateButtons();
}
function renderResults(r){
 lastResults=r;
 const root=$('results');root.replaceChildren();
 for(const x of r.results){
  const result=node('div',undefined,'result');result.append(node('strong',x.name));
  for(const out of x.outputs){result.append(node('small',out.name+' · '+fmt(out.size)));if(out.metadata)result.append(node('small',out.metadataRemaining?t('Metadaten erkannt')+t(out.metadataRequested?' (Beibehalten gewählt)':' – Ausgabe prüfen'):t('Keine üblichen Metadaten erkannt'),out.metadataRemaining&&!out.metadataRequested?'bad-text':'muted'));}
  if(x.archivePath)result.append(node('small',t(x.moved?'Original verschoben und geprüft':'Originalkopie geprüft')));
  if(x.warning)result.append(node('small',t(x.warning),'bad-text'));
  root.append(result);
 }
 for(const x of r.errors){const result=node('div',undefined,'result bad');result.append(node('strong',x.name),node('small',t(x.error)));root.append(result)}
 if(!r.results.length&&!r.errors.length)root.append(node('p',t('Kein Auftrag ausgeführt.'),'muted'));
 const total=r.results.flatMap(x=>x.outputs).length;$('result-count').textContent=r.results.length+' '+t('Bilder')+' · '+total+' '+t('Ausgaben')+' · '+r.errors.length+' '+t('Fehler');
}
async function run(){
 if(busy)return;
 if(new Set(profiles.map(p=>slug(p.name))).size!==profiles.length){message('Profilnamen müssen eindeutig sein.',true);return}
 if(previewRunning||previewAgain){message('Vorschau wird noch berechnet.');return}
 clearTimeout(timer);revision++;previewAgain=false;await settingsQueue;
 setBusy(true);$('progress').max=items.length;$('progress').value=0;
 try{
  const r=await api.run({profiles:profiles.map(clone),names,overrides,move:$('move').checked,archive:$('archive').checked});
  renderResults(r);if(r.items)items=r.items;
  for(const x of r.results){delete names[x.id];delete overrides[x.id]}
  message(t(r.cancelled?'Abgebrochen. ':'Abgeschlossen. ')+r.results.length+' '+t('erfolgreich')+' · '+r.errors.length+' '+t('Fehler.'),r.errors.length>0);
 }catch(e){message(e.message,true)}finally{setBusy(false);schedule()}
}
async function init(){
 collectStatic();state=await api.state();language=state.settings.language==='en'?'en':'de';applyLanguage();items=state.items;custom=state.settings.profiles||[];profiles=(state.settings.selectedProfiles?.length?state.settings.selectedProfiles:[state.presets[0]]).map(clone);
 $('language').onchange=()=>{if(busy)return;language=$('language').value==='en'?'en':'de';applyLanguage();showPresets();showItems();showProfiles();showEditor();if(lastResults)renderResults(lastResults);message('Bereit.');void save({language});schedule();};
 $('version').textContent='V'+state.version;$('workspace').textContent=state.settings.workspace;
 for(const k of ['move','archive','recursive']){$(k).checked=state.settings[k];$(k).onchange=()=>void save({[k]:$(k).checked})}
 $('files').onclick=()=>act(async()=>{await settingsQueue;applyItems(await api.choose('files'))});
 $('folder').onclick=()=>act(async()=>{await settingsQueue;applyItems(await api.choose('folder'))});
 $('clear').onclick=()=>act(async()=>{items=await api.clear();for(const k of Object.keys(names))delete names[k];for(const k of Object.keys(overrides))delete overrides[k];showItems();schedule()});
 $('workspace-pick').onclick=()=>act(async()=>{await settingsQueue;$('workspace').textContent=await api.workspace()});
 $('open-originals').onclick=()=>act(()=>api.open('originals'));$('open-export').onclick=()=>act(()=>api.open('export'));
 $('drop').onclick=()=>$('files').click();$('drop').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('files').click()}};
 document.addEventListener('dragover',e=>e.preventDefault());document.addEventListener('drop',e=>e.preventDefault());
 $('drop').ondragover=e=>{e.preventDefault();if(!busy)$('drop').classList.add('active')};$('drop').ondragleave=()=>$('drop').classList.remove('active');
 $('drop').ondrop=e=>{e.preventDefault();$('drop').classList.remove('active');if(!busy){const promise=api.drop(Array.from(e.dataTransfer.files));void act(async()=>applyItems(await promise))}};
 $('motif').oninput=()=>{if(selected)names[selected]=$('motif').value};$('motif').onchange=showItems;
 $('add-profile').onclick=()=>{if(profiles.length>=20){message('Maximal 20 Ausgabeprofile.',true);return}const p=clone([...state.presets,...custom][Number($('presets').value)]);let name=p.name,i=2;while(profiles.some(x=>slug(x.name)===slug(name)))name=p.name+'-'+i++;p.name=name;profiles.push(p);active=profiles.length-1;showProfiles();showEditor();void saveProfiles();schedule()};
 $('save-profile').onclick=()=>{const p=profiles[active];if(!p)return;custom=custom.filter(x=>slug(x.name)!==slug(p.name));custom.push(clone(p));void save({profiles:custom});showPresets();message('Eigene Vorlage gespeichert.')};
 for(const k of profileFields.filter(k=>k!=='aspect'))$(k).addEventListener(k==='quality'?'input':'change',()=>updateProfile(k));
 $('crop-center').onclick=()=>{if(cropView)setCrop((cropView.sw-cropView.cw)/2,(cropView.sh-cropView.ch)/2)};
 $('aspect').onchange=()=>{const p=profiles[active];if(p)aspectRatio=p.width/p.height};
 $('run').onclick=()=>void run();$('cancel').onclick=()=>void api.cancel();
 api.onProgress(p=>{if(p.closing){message('Auftrag wird nach dem aktuellen Bild beendet.');return}$('progress').max=p.total;$('progress').value=p.done;message(p.done+' / '+p.total+' · '+p.name)});
 showPresets();showItems();showProfiles();showEditor();schedule();
}
void init().catch(e=>message(e.message,true));
