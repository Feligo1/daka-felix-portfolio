import {supabase} from './supabase-client.js';
const palettes={"midnight":["#0E1A2B","#192A3D","#F5F5F1","#C2CFD9","#66D9BE"],"forest":["#101F1B","#1B332B","#F3F6F0","#A9C3B5","#8CE0B8"],"graphite":["#15171D","#232731","#F7F7F9","#B9C0CD","#B4C7FF"],"ivory":["#F5F3EE","#FFFFFF","#202C36","#52616D","#186A69"]};
const valid=(v)=>Object.hasOwn(palettes,v)?v:'midnight';
function apply(preset){
 const p=valid(preset), [bg,surface,ink,muted,accent]=palettes[p];
 const root=document.documentElement;
 root.dataset.portfolioTheme=p;
 const vars={'--pt-bg':bg,'--pt-surface':surface,'--pt-ink':ink,'--pt-muted':muted,'--pt-accent':accent,'--ui-bg':bg,'--ui-bg-alt':surface,'--ui-paper':surface,'--ui-text':ink,'--ui-secondary':muted,'--ui-tertiary':muted,'--ui-teal':accent,'--ui-gold':accent,'--ui-focus':accent,'--ui-border':muted,'--ui-line':surface,'--finish-bg':bg,'--finish-surface':surface,'--finish-text':ink,'--finish-muted':muted,'--finish-gold':accent,'--finish-teal':accent};
 for(const [k,v] of Object.entries(vars))root.style.setProperty(k,v);
 root.style.colorScheme=p==='ivory'?'light':'dark';
}
const form=document.getElementById('portfolio-appearance-form');
const status=document.getElementById('portfolio-appearance-status');
let original={portfolio_theme:'midnight',portfolio_app_theme:'shared'};
try { apply(localStorage.getItem('portfolioTheme')||'midnight'); } catch { apply('midnight'); }
async function load(){
 const {data,error}=await supabase.from('site_settings').select('setting_key,setting_value').in('setting_key',['portfolio_theme','portfolio_app_theme']);
 if(error){if(status)status.textContent='Could not load appearance: '+error.message;return;}
 const map=Object.fromEntries((data||[]).map(x=>[x.setting_key,x.setting_value]));
 original={portfolio_theme:valid(map.portfolio_theme),portfolio_app_theme:map.portfolio_app_theme==='shared'||Object.hasOwn(palettes,map.portfolio_app_theme)?map.portfolio_app_theme:'shared'};
 apply(original.portfolio_theme);try{localStorage.setItem('portfolioTheme',original.portfolio_theme)}catch{}
 if(form){form.elements.portfolio_theme.value=original.portfolio_theme;form.elements.portfolio_app_theme.value=original.portfolio_app_theme;preview();status.textContent='Saved appearance loaded.'}
}
function preview(){
 if(!form)return;
 const web=form.elements.portfolio_theme.value, app=form.elements.portfolio_app_theme.value;
 for(const [id,p] of [['theme-web-preview',web],['theme-app-preview',app==='shared'?web:app]]){
 const node=document.getElementById(id),[bg,surface,ink,muted,accent]=palettes[valid(p)];
 node.style.cssText='background:'+bg+';color:'+ink+';padding:18px;border-radius:10px;border:1px solid '+muted;
 node.querySelector('strong').style.color=accent;
 }
}
if(form){
 form.addEventListener('change',preview);
 form.addEventListener('reset',()=>{setTimeout(()=>{form.elements.portfolio_theme.value=original.portfolio_theme;form.elements.portfolio_app_theme.value=original.portfolio_app_theme;preview()},0)});
 form.addEventListener('submit',async e=>{
 e.preventDefault();const button=form.querySelector('[type=submit]');button.disabled=true;status.textContent='Saving appearance…';
 try{
 const {data:{session}}=await supabase.auth.getSession();if(!session)throw new Error('Sign in as administrator first.');
 const rows=['portfolio_theme','portfolio_app_theme'].map(setting_key=>({setting_key,setting_value:form.elements[setting_key].value}));
 for(const row of rows){
 const {data,error}=await supabase.from('site_settings').update({setting_value:row.setting_value}).eq('setting_key',row.setting_key).select('setting_key');if(error)throw error;
 if(!data?.length){const {error:e}=await supabase.from('site_settings').insert(row);if(e)throw e;}
 }
 await load();status.textContent='Appearance saved. The app updates on reopening or refreshing.';
 }catch(e){status.textContent='Save failed: '+e.message;}finally{button.disabled=false}
 });
 document.querySelectorAll('[data-tab="settings"]').forEach(b=>b.addEventListener('click',load));
}
load();
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!form)load()});
