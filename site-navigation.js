/* One accessible mobile navigation controller, shared by all public pages. */
(() => {
 const header=document.getElementById('mainHeader');
 const trigger=document.getElementById('menuBtn');
 const menu=document.getElementById('menuContent');
 if(!header||!trigger||!menu)return;
 const glyph=trigger.querySelector('.menu-glyph');
 // Older inline scripts expect a Font Awesome i element; keep compatibility without displaying a second icon.
 if(!trigger.querySelector('i')) {
   const compatIcon=document.createElement('i');
   compatIcon.className='fas fa-bars legacy-menu-icon';
   compatIcon.setAttribute('aria-hidden','true');
   compatIcon.hidden=true;
   trigger.append(compatIcon);
 }
 trigger.setAttribute('type','button');
 trigger.setAttribute('aria-controls','menuContent');
 trigger.setAttribute('aria-expanded','false');
 menu.setAttribute('role','navigation');
 menu.setAttribute('aria-label','Mobile navigation');
 const isOpen=()=>menu.classList.contains('show');
 function toggle(open,returnFocus=false){
   menu.classList.toggle('show',open);
   trigger.setAttribute('aria-expanded',String(open));
   trigger.setAttribute('aria-label',open?'Close navigation menu':'Open navigation menu');
   if(glyph)glyph.textContent=open?'×':'☰';
   const i=trigger.querySelector('i');
   i?.classList.toggle('fa-bars',!open);
   i?.classList.toggle('fa-times',open);
   if(open)menu.querySelector('a')?.focus({preventScroll:true});
   else if(returnFocus)trigger.focus({preventScroll:true});
 }
 // Capture click events so older page-level click handlers do not double-toggle the menu.
 trigger.addEventListener('click',event=>{
   event.preventDefault();event.stopImmediatePropagation();toggle(!isOpen());
 },true);
 menu.addEventListener('click',event=>{if(event.target.closest('a'))toggle(false)},true);
 document.addEventListener('click',event=>{
   if(isOpen()&&!header.contains(event.target))toggle(false);
 },true);
 document.addEventListener('keydown',event=>{
   if(event.key==='Escape'&&isOpen()){event.preventDefault();toggle(false,true)}
 },true);
 const desktop=matchMedia('(min-width:1101px)');
 desktop.addEventListener?.('change',()=>{if(desktop.matches)toggle(false)});
})();
/* Official brand: independent of remote appearance settings. */
(() => {
 const style=document.createElement('style');
 style.textContent=`
 .site-header .logo .managed-brand-icon,.site-header .logo .brand-mark:not(.official-brand-mark){display:none!important}
 .site-header .logo .official-brand-mark{display:inline-block!important;width:34px;height:34px;flex:0 0 34px;background:none!important;border:0!important;padding:0!important;margin:0 8px 0 0!important;box-shadow:none!important;overflow:hidden}
 .official-brand-mark img{width:100%;height:100%;object-fit:contain;display:block}
 [data-feligo-brand]{display:none!important}
 .site-footer-summary .official-footer-brand{display:block;width:124px;height:auto;max-width:100%;margin:0 0 12px;background:none;border:0;padding:0;mix-blend-mode:normal}
 .official-product-credit{display:inline-flex;align-items:center;gap:7px;font-size:.8rem;color:inherit;margin-top:12px}
 .official-product-credit img{width:22px;height:22px;object-fit:contain}
 `;
 document.head.append(style);
 const base=new URL('feligo-brand/',document.baseURI);
 const logo=document.querySelector('.site-header .logo');
 if(logo&&!logo.querySelector('.official-brand-mark')){
 const mark=document.createElement('span');mark.className='official-brand-mark';mark.setAttribute('aria-hidden','true');
 const img=document.createElement('img');img.src=new URL('favicon.ico',base);img.alt='';mark.append(img);logo.prepend(mark);
 }
 const footer=document.querySelector('.site-footer-summary');
 if(footer&&!footer.querySelector('.official-footer-brand')){
 const img=document.createElement('img');img.className='official-footer-brand';img.src=new URL('tech-guy.png',base);img.alt='Tech Guy';img.loading='lazy';footer.prepend(img); img.style.borderRadius='0';
 }
 if(/(?:^|\/)projects?\.html$/.test(location.pathname)&&footer){
 const credit=document.createElement('span');credit.className='official-product-credit';credit.textContent='Developed by Feligo';footer.append(credit);
 }
 const update=()=>{document.querySelectorAll('link[data-managed-favicon]').forEach(l=>l.remove());};
 new MutationObserver(update).observe(document.head,{childList:true});update();
})();

/* Brand links point to the developer portfolio. */
(() => {
 const destination='https://feligo1.github.io/daka-felix-portfolio/';
 for(const node of document.querySelectorAll('.official-footer-brand,.official-product-credit')){
 if(node.closest('a'))continue;
 const link=document.createElement('a');link.href=destination;link.title='Visit Felix Daka’s portfolio';link.style.cssText='display:inline-block;color:inherit;text-decoration:none;max-width:100%';
 node.before(link);link.append(node);
 }
 for(const logo of document.querySelectorAll('.site-header a.logo'))logo.href=destination;
})();
