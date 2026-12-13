import {supabase} from './supabase-client.js';
const $=id=>document.getElementById(id);
const el=(tag,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n};
const slug=new URLSearchParams(location.search).get('slug');
const root=$('media');
const dialog=$('viewer');
const holder=$('viewer-body');
const addLink=(name,url,cls)=>{try{const u=new URL(url);if(u.protocol!=='https:')return;const a=el('a',name,cls);a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';$('links').append(a)}catch{}};
function embedUrl(link){try{const u=new URL(link);return u.protocol==='https:'&&u.hostname==='www.youtube.com'&&/^\/embed\/[A-Za-z0-9_-]{11}$/.test(u.pathname)?u.origin+u.pathname:null}catch{return null}}
function renderCaseStudy(raw) {
 const container=$('details');
 container.replaceChildren();
 const sections=String(raw||'').split(/\n\s*\n/).map(x=>x.trim()).filter(Boolean);
 let list=null;
 for(const section of sections){
  if(section.startsWith('## ')){
   list=null;
   const h=el('h3',section.slice(3),'project-chapter-title');
   container.append(h);
  }else{
   const lines=section.split('\n').map(x=>x.trim()).filter(Boolean);
   for(const line of lines){
    if(line.startsWith('• ')||line.startsWith('- ')){
     if(!list){list=el('ul','','project-chapter-list');container.append(list)}
     list.append(el('li',line.slice(2)));
    }else{
     list=null;
     container.append(el('p',line,'project-chapter-paragraph'));
    }
   }
  }
 }
 if(!sections.length)container.append(el('p','The detailed case study will be added soon.'));
}
function renderScreenshotGallery(entries) {
 const section=el('section','','screenshot-gallery');
 const heading=el('h3','Product interface');
 const stage=el('button','','screenshot-stage');
 stage.type='button';
 const image=el('img');
 image.decoding='async';
 const caption=el('p','','screenshot-caption');
 caption.setAttribute('aria-live','polite');
 const choices=el('div','','screenshot-choices');
 let selected=0;
 const thumbnails=entries.map((item,index)=>{
  const choice=el('button',item.caption||item.alt_text||'Screenshot '+(index+1));
  choice.type='button';
  const preview=el('img');
  preview.src=item.media_url;
  preview.alt='';
  preview.loading='lazy';
  choice.prepend(preview);
  choice.addEventListener('click',()=>select(index));
  choices.append(choice);
  return choice;
 });

 function select(index) {
  selected=index;
  const item=entries[index];
  image.src=item.media_url;
  image.alt=item.alt_text||item.caption||'Project screenshot';
  caption.textContent=item.caption||image.alt;
  stage.setAttribute('aria-label','Enlarge '+caption.textContent);
  thumbnails.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
 }

 stage.append(image);
 stage.addEventListener('click',()=>{
  const full=el('img');
  full.src=entries[selected].media_url;
  full.alt=image.alt;
  holder.replaceChildren(full,el('p',caption.textContent));
  dialog.showModal();
 });
 section.append(heading,stage,caption);
 if(entries.length>1)section.append(choices);
 select(0);
 return section;
}

function renderMedia(media){
 root.replaceChildren();
 if(!media.length){root.append(el('p','Screenshots and video demonstrations will be published as they become available.','story-empty'));return}
 const isDiagram=item=>/\/(?:10_system_architecture|11_use_case_diagram|12_database_erd|13_data_flow_diagram|14_incremental_development)\.png(?:\?|$)/i.test(item.media_url||'');
 const screenshots=media.filter(item=>item.media_type==='image'&&!isDiagram(item));
 if(screenshots.length)root.append(renderScreenshotGallery(screenshots));
 const sets=[
   {title:'Product videos',entries:media.filter(item=>item.media_type!=='image')},
   {title:'Architecture & design',desc:'Technical diagrams from the capstone report.',entries:media.filter(isDiagram)}
 ].filter(group=>group.entries.length);
 for(const group of sets){
  const section=el('section','','project-media-group');
  const heading=el('div','','project-media-group-header');
  heading.append(el('h3',group.title));
  if(group.desc)heading.append(el('p',group.desc));
  section.append(heading);
  const grid=el('div','','project-media-grid');
  group.entries.forEach((item,i)=>{
   const article=el('article','','project-media-item');
   const caption=el('p',item.caption||'Project demonstration','media-caption');
   if(item.media_type==='image'){
    const button=el('button','','project-image-button');button.type='button';
    const image=el('img');image.src=item.media_url;image.alt=item.alt_text||item.caption||'Project screenshot';image.loading='lazy';image.decoding='async';
    button.append(image);button.setAttribute('aria-label','Open '+(item.caption||'project image'));
    button.addEventListener('click',()=>{
      const full=el('img');full.src=item.media_url;full.alt=image.alt;
      holder.replaceChildren(full,el('p',item.caption||''));dialog.showModal();
    });article.append(button,caption);
   }else if(item.media_type==='video'){
    const video=el('video');video.controls=true;video.preload='metadata';video.playsInline=true;video.src=item.media_url;
    video.setAttribute('aria-label',item.caption||'Project demonstration video');article.append(video,caption);
   }else if(item.media_type==='external_video'){
    const url=embedUrl(item.media_url);if(!url)return;
    const iframe=el('iframe');iframe.src=url;iframe.title=item.caption||'Project demonstration video';iframe.loading='lazy';
    iframe.setAttribute('allow','accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture');iframe.allowFullscreen=true;
    article.append(iframe,caption);
   }else return;
   grid.append(article);
  });
  section.append(grid);root.append(section);
 }
}
async function load(){
 if(!slug){$('title').textContent='Select a project';return}
 const {data:p,error}=await supabase.from('portfolio_projects').select('*').eq('slug',slug).eq('is_published',true).maybeSingle();
 if(error||!p){$('title').textContent='Project unavailable';$('summary').textContent='This project may be unpublished or the link may have changed.';return}
 document.title=p.title+' | Felix Daka';$('title').textContent=p.title;$('summary').textContent=p.summary||'';
 renderCaseStudy(p.description);
 $('tags').replaceChildren();(p.technologies||[]).forEach(t=>$('tags').append(el('span',t,'pill')));
 if(p.cover_url){const img=$('cover');img.src=p.cover_url;img.alt=p.cover_alt||p.title;img.hidden=false}
 if(p.github_url)addLink('GitHub repository',p.github_url,'button secondary');
 if(p.demo_url)addLink('Live demonstration',p.demo_url,'button');
 const {data:media,error:mediaError}=await supabase.from('portfolio_project_media')
 .select('media_type,media_url,caption,alt_text,sort_order').eq('project_id',p.id).order('sort_order');
 if(mediaError){root.replaceChildren(el('p','Media could not load right now.','story-empty'));return}
 // The cover is also the first media screenshot on many projects; avoid displaying it twice.
 if(p.cover_url && (media||[]).some(item=>item.media_url===p.cover_url))$('cover').hidden=true;
 renderMedia(media||[]);
}
$('close').addEventListener('click',()=>dialog.close());dialog.addEventListener('close',()=>holder.replaceChildren());
load().catch(error=>{console.error(error);$('title').textContent='Unable to load project'});
