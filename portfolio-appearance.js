import {supabase} from './supabase-client.js';
const palettes={"midnight":["#0E1A2B","#192A3D","#F5F5F1","#C2CFD9","#66D9BE"],"forest":["#101F1B","#1B332B","#F3F6F0","#A9C3B5","#8CE0B8"],"graphite":["#242424","#2E2E2E","#F5F5F5","#C8C8C8","#C4CFFF"],"ivory":["#F5F3EE","#FFFFFF","#202C36","#52616D","#186A69"]};
const valid=(v)=>Object.hasOwn(palettes,v)?v:'graphite';
function apply(preset){
 const p=valid(preset), [bg,surface,ink,muted,accent]=palettes[p];
 const root=document.documentElement;
 const chrome=document.querySelector('meta[name="theme-color"]');
 if(chrome)chrome.content=bg;
 root.dataset.portfolioTheme=p;
 const vars={'--pt-bg':bg,'--pt-surface':surface,'--pt-ink':ink,'--pt-muted':muted,'--pt-accent':accent,'--ui-bg':bg,'--ui-bg-alt':surface,'--ui-paper':surface,'--ui-text':ink,'--ui-secondary':muted,'--ui-tertiary':muted,'--ui-teal':accent,'--ui-gold':accent,'--ui-focus':accent,'--ui-border':muted,'--ui-line':surface,'--finish-bg':bg,'--finish-surface':surface,'--finish-text':ink,'--finish-muted':muted,'--finish-gold':accent,'--finish-teal':accent};
 for(const [k,v] of Object.entries(vars))root.style.setProperty(k,v);
 root.style.colorScheme=p==='ivory'?'light':'dark';
}
const form=document.getElementById('portfolio-appearance-form');
const status=document.getElementById('portfolio-appearance-status');
const iconDefaults={portfolio_icon_style:'rounded',portfolio_icon_size:'72',portfolio_icon_image:'',portfolio_home_icon:'default'};
const keys=['portfolio_theme','portfolio_app_theme',...Object.keys(iconDefaults)];
let original={portfolio_theme:'graphite',portfolio_app_theme:'shared',...iconDefaults};
function renderIcon(node,settings){
 const size=Math.max(44,Math.min(110,Number(settings.portfolio_icon_size)||72));
 const shape=settings.portfolio_icon_style;
 node.replaceChildren();node.style.cssText='display:inline-grid;place-items:center;overflow:hidden;background:var(--pt-surface);color:var(--pt-accent);font-weight:800;width:'+size+'px;height:'+size+'px;border-radius:'+(shape==='circle'?'50%':shape==='square'?'0':'22%');
 let url;try{url=new URL(settings.portfolio_icon_image)}catch{}
 if(url?.protocol==='https:'){const img=document.createElement('img');img.src=url.href;img.alt='Portfolio icon';img.style.cssText='width:100%;height:100%;object-fit:contain';img.onerror=()=>{node.textContent='FD'};node.append(img)}else node.textContent='FD';
}
function applyBrand(settings){
 const logo=document.querySelector('#mainHeader .logo,.site-header .logo');
 if(logo&&settings.portfolio_icon_image){let mark=logo.querySelector('.managed-brand-icon');if(!mark){mark=document.createElement('span');mark.className='managed-brand-icon';logo.prepend(mark)}renderIcon(mark,settings);mark.style.width='36px';mark.style.height='36px';mark.style.marginRight='8px'}
 if(settings.portfolio_icon_image){try{const url=new URL(settings.portfolio_icon_image);if(url.protocol==='https:'){let link=document.querySelector('link[data-managed-favicon]');if(!link){link=document.createElement('link');link.rel='icon';link.dataset.managedFavicon='1';document.head.append(link)}link.href=url.href}}catch{}}
}
try { apply(localStorage.getItem('portfolioTheme')||'graphite'); } catch { apply('graphite'); }
async function load(){
 const {data,error}=await supabase.from('site_settings').select('setting_key,setting_value').in('setting_key',keys);
 if(error){if(status)status.textContent='Could not load appearance: '+error.message;return;}
 const map=Object.fromEntries((data||[]).map(x=>[x.setting_key,x.setting_value]));
 original={portfolio_theme:valid(map.portfolio_theme),portfolio_app_theme:map.portfolio_app_theme==='shared'||Object.hasOwn(palettes,map.portfolio_app_theme)?map.portfolio_app_theme:'shared'};
 for(const [key,value] of Object.entries(iconDefaults))original[key]=map[key]??value; applyBrand(original); apply(original.portfolio_theme);try{localStorage.setItem('portfolioTheme',original.portfolio_theme)}catch{}
 if(form){form.elements.portfolio_theme.value=original.portfolio_theme;form.elements.portfolio_app_theme.value=original.portfolio_app_theme;for(const key of Object.keys(iconDefaults))form.elements[key].value=original[key];preview();status.textContent='Saved appearance loaded.'}
}
function preview(){
 if(!form)return;
 renderIcon(document.getElementById('portfolio-icon-preview'),Object.fromEntries(Object.keys(iconDefaults).map(k=>[k,form.elements[k].value])));
 const web=form.elements.portfolio_theme.value, app=form.elements.portfolio_app_theme.value;
 for(const [id,p] of [['theme-web-preview',web],['theme-app-preview',app==='shared'?web:app]]){
 const node=document.getElementById(id),[bg,surface,ink,muted,accent]=palettes[valid(p)];
 node.style.cssText='background:'+bg+';color:'+ink+';padding:18px;border-radius:10px;border:1px solid '+muted;
 node.querySelector('strong').style.color=accent;
 }
}
if(form){
 form.addEventListener('change',preview);form.addEventListener('input',preview);
 form.addEventListener('reset',()=>{setTimeout(()=>{form.elements.portfolio_theme.value=original.portfolio_theme;form.elements.portfolio_app_theme.value=original.portfolio_app_theme;preview()},0)});
 form.addEventListener('submit',async e=>{
 e.preventDefault();const button=form.querySelector('[type=submit]');button.disabled=true;status.textContent='Saving appearance…';
 try{
 const {data:{session}}=await supabase.auth.getSession();if(!session)throw new Error('Sign in as administrator first.');
 const file=document.getElementById('portfolio-icon-upload').files[0];
 if(file){
 if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>5*1024*1024)throw Error('Use PNG, JPEG or WebP up to 5 MB.');
 const path='app-icons/'+crypto.randomUUID()+'.'+file.type.split('/')[1];
 const {error}=await supabase.storage.from('portfolio-images').upload(path,file,{contentType:file.type,upsert:false});if(error)throw error;
 form.elements.portfolio_icon_image.value=supabase.storage.from('portfolio-images').getPublicUrl(path).data.publicUrl;
 }
 const rows=keys.map(setting_key=>({setting_key,setting_value:form.elements[setting_key].value}));
 for(const row of rows){
 const {data,error}=await supabase.from('site_settings').update({setting_value:row.setting_value}).eq('setting_key',row.setting_key).select('setting_key');if(error)throw error;
 if(!data?.length){const {error:e}=await supabase.from('site_settings').insert(row);if(e)throw e;}
 }
 document.getElementById('portfolio-icon-upload').value='';await load();status.textContent='Appearance saved. The app updates on reopening or refreshing.';
 }catch(e){status.textContent='Save failed: '+e.message;}finally{button.disabled=false}
 });
 document.querySelectorAll('[data-tab="settings"]').forEach(b=>b.addEventListener('click',load));
}
load();
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!form)load()});
