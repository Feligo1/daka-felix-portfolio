import {supabase} from './supabase-client.js';
const root=document.querySelector('#photo-studio');
const defaults={profile_image_url:'',about_image_url:'',portfolio_icon_image:''};
const labels={profile_image_url:'Profile photograph',about_image_url:'Biography photograph',portfolio_icon_image:'App branding image'};
root.innerHTML=`<div class="v2-form"><label>Photo<select id="ps-target">${Object.entries(labels).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')}</select></label><label>Upload or replace<input id="ps-file" type="file" accept="image/jpeg,image/png,image/webp"></label><label class="full">Existing image URL<input id="ps-url" type="url" placeholder="HTTPS image URL"></label><div class="full" style="display:flex;gap:20px;flex-wrap:wrap;align-items:start"><div><p>Crop preview — drag to reposition</p><canvas id="ps-canvas" width="640" height="640" style="width:min(100%,300px);height:auto;touch-action:none;background:#17283a;border-radius:12px;cursor:grab"></canvas></div><div><p>Profile / icon mask preview</p><canvas id="ps-mask" width="640" height="640" style="width:145px;height:145px;border-radius:50%;background:#17283a"></canvas></div></div><label>Fit<select id="ps-fit"><option value="cover">Fill frame (crop)</option><option value="contain">Fit entire photo</option></select></label><label>Crop ratio<select id="ps-ratio"><option value="1">Square 1:1</option><option value="0.8">Portrait 4:5</option><option value="1.5">Landscape 3:2</option></select></label><label>Zoom<input id="ps-zoom" type="range" min="1" max="4" step=".02" value="1"></label><label>Horizontal position<input id="ps-x" type="range" min="-100" max="100" value="0"></label><label>Vertical position<input id="ps-y" type="range" min="-100" max="100" value="0"></label><label>Rotation<input id="ps-rotation" type="range" min="-180" max="180" step="1" value="0"></label><div class="full"><button type="button" id="ps-flip">Flip horizontally</button> <button type="button" id="ps-reset">Reset crop</button> <button type="button" id="ps-load">Load URL</button></div><div class="full"><button type="button" id="ps-save">Save cropped photo</button> <button type="button" id="ps-original">Restore original</button> <button type="button" id="ps-delete">Remove photo</button></div><p id="ps-status" class="full" role="status"></p></div>`;
const $=id=>document.getElementById('ps-'+id);
let image=null, source='', original='', flip=false, generation=0, busy=false, settings={};
const key=()=>$('target').value;
const say=t=>$('status').textContent=t;
const controls=['fit','ratio','zoom','x','y','rotation'];
function reset(){for(const [k,v] of Object.entries({fit:'cover',ratio:'1',zoom:1,x:0,y:0,rotation:0}))$(k).value=v;flip=false;draw()}
function draw(){
 const c=$('canvas'),ratio=Number($('ratio').value);c.width=960;c.height=Math.round(960/ratio);
 const ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);
 if(image){
 const w=c.width,h=c.height,r=Number($('rotation').value)*Math.PI/180;
 const iw=image.naturalWidth,ih=image.naturalHeight;
 const rw=Math.abs(iw*Math.cos(r))+Math.abs(ih*Math.sin(r)),rh=Math.abs(iw*Math.sin(r))+Math.abs(ih*Math.cos(r));
 const fit=$('fit').value==='cover'?Math.max(w/rw,h/rh):Math.min(w/rw,h/rh);
 const scale=fit*Number($('zoom').value);
 ctx.save();ctx.translate(w/2+Number($('x').value)/100*w/2,h/2+Number($('y').value)/100*h/2);ctx.rotate(r);ctx.scale(flip?-scale:scale,scale);ctx.drawImage(image,-iw/2,-ih/2);ctx.restore();
 }
 const mask=$('mask'),m=mask.getContext('2d');m.clearRect(0,0,640,640);const z=Math.min(c.width,c.height);m.drawImage(c,(c.width-z)/2,(c.height-z)/2,z,z,0,0,640,640);
}
async function loadImage(url){const seq=++generation;image=null;source='';draw();if(!url)return;const i=new Image();i.crossOrigin='anonymous';i.src=url;try{await i.decode();if(seq!==generation)return;image=i;source=url;draw()}catch{if(seq===generation)say('Image could not be loaded. Upload a local copy if its server blocks editing.');}}
async function read(){const {data,error}=await supabase.from('site_settings').select('setting_key,setting_value');if(error)throw error;settings=Object.fromEntries(data.map(r=>[r.setting_key,r.setting_value]));}
async function select(){await read();const k=key();original=settings[k+'_original']||settings[k]||'';$('url').value=original;reset();await loadImage(original);say(settings[k]?'Current photo loaded.':'No custom photo saved. Upload an image.');}
async function write(k,v){const {error}=await supabase.from('site_settings').upsert({setting_key:k,setting_value:v},{onConflict:'setting_key'});if(error)throw error}
async function upload(blob){const path='photo-studio/'+crypto.randomUUID()+'.'+(blob.type==='image/png'?'png':blob.type==='image/webp'?'webp':'jpg');const {error}=await supabase.storage.from('portfolio-images').upload(path,blob,{contentType:blob.type,upsert:false});if(error)throw error;return supabase.storage.from('portfolio-images').getPublicUrl(path).data.publicUrl}
async function guarded(action){if(busy)return;busy=true;root.querySelectorAll('button,select,input').forEach(e=>e.disabled=true);try{const {data:{session}}=await supabase.auth.getSession();if(!session)throw Error('Sign in first.');await action()}catch(e){say(e.message)}finally{busy=false;root.querySelectorAll('button,select,input').forEach(e=>e.disabled=false)}}
$('target').onchange=()=>select().catch(e=>say(e.message));
$('file').onchange=async()=>{const f=$('file').files[0];if(!f)return;if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>10*1024*1024){say('Choose PNG, JPEG or WebP up to 10 MB.');return}reset();const u=URL.createObjectURL(f);await loadImage(u);$('url').value='';};
$('load').onclick=()=>{try{const u=new URL($('url').value);if(u.protocol!=='https:')throw Error();reset();loadImage(u.href)}catch{say('Enter a valid HTTPS URL.')}};
for(const k of controls)$(k).oninput=draw;
$('flip').onclick=()=>{flip=!flip;draw()};$('reset').onclick=reset;
let drag=null;const c=$('canvas');c.onpointerdown=e=>{drag=[e.clientX,e.clientY,Number($('x').value),Number($('y').value)];c.setPointerCapture(e.pointerId)};c.onpointermove=e=>{if(!drag)return;$('x').value=Math.max(-100,Math.min(100,drag[2]+(e.clientX-drag[0])*200/c.clientWidth));$('y').value=Math.max(-100,Math.min(100,drag[3]+(e.clientY-drag[1])*200/c.clientHeight));draw()};c.onpointerup=c.onpointercancel=()=>drag=null;
$('save').onclick=()=>guarded(async()=>{if(!image)throw Error('Load a photo first.');const k=key();let raw=source;if(source.startsWith('blob:')){const f=await(await fetch(source)).blob();raw=await upload(f)}const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));if(!blob)throw Error('Could not crop this image.');const edited=await upload(blob);await write(k+'_original',raw);await write(k,edited);original=raw;say('Saved. Reopen or refresh the app and website to see the crop.');});
$('original').onclick=()=>guarded(async()=>{if(!original)throw Error('No original photo available.');await write(key(),original);reset();await loadImage(original);say('Original restored.');});
$('delete').onclick=()=>{if(!confirm('Remove the custom photo and use the default?'))return;guarded(async()=>{await write(key(),'');await write(key()+'_original','');original='';$('url').value='';await loadImage('');say('Custom photo removed. Original storage files retained for safety.');})};
document.querySelectorAll('[data-tab="settings"]').forEach(b=>b.addEventListener('click',()=>select().catch(e=>say(e.message))));select().catch(e=>say(e.message));
