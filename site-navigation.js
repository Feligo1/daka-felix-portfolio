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
 .site-header .logo .official-brand-mark,.site-footer-summary .official-footer-brand{
   display:inline-block!important;width:clamp(76px,10vw,108px);height:auto;aspect-ratio:140/29;
   flex-shrink:0;margin:0!important;padding:0!important;border:0!important;box-shadow:none!important;
   background:var(--pt-ink,var(--finish-text,#f5f5f1))!important;
   mask:url("__FELIGO_SIGNATURE__") center/contain no-repeat;
 }
 .site-header .logo .brand-name[hidden]{display:none!important}
 .site-footer-summary .official-footer-brand{width:108px;max-width:100%}
 .site-footer-summary .portfolio-footer-identity{
   display:flex;align-items:center;gap:clamp(12px,3vw,24px);min-width:0
 }
 .portfolio-footer-identity > a{flex:0 1 108px;min-width:70px;line-height:0}
 .portfolio-footer-name{min-width:0;overflow-wrap:anywhere}
 .portfolio-footer-name p{margin:4px 0 0!important}
 @media(max-width:370px){
   .portfolio-footer-identity > a{flex-basis:76px}
 }
 [data-feligo-brand]{display:none!important}
 .official-product-credit{display:inline-flex;align-items:center;gap:7px;font-size:.8rem;color:inherit;margin-top:12px}
 .official-product-credit img{width:22px;height:22px;object-fit:contain}
 `;
 style.textContent=style.textContent.replace("__FELIGO_SIGNATURE__",new URL("feligo-brand/portfolio-signature.svg?v=2",document.baseURI).href);
 document.head.append(style);
 const logo=document.querySelector('.site-header .logo');
 if(logo&&!logo.querySelector('.official-brand-mark')){
 const mark=document.createElement('span');mark.className='official-brand-mark';mark.setAttribute('aria-hidden','true');
 logo.prepend(mark);
 }
 const name=logo?.querySelector('.brand-name');
 if(name)name.hidden=true;
 if(logo)logo.setAttribute('aria-label','FELIGO Portfolio home');

 const footer=document.querySelector('.site-footer-summary');
 const footerName=footer?.querySelector('strong');
 if(footer&&footerName&&!footer.querySelector('.portfolio-footer-identity')){
   const identity=document.createElement('div');
   identity.className='portfolio-footer-identity';
   const copy=document.createElement('div');
   copy.className='portfolio-footer-name';
   const mark=document.createElement('span');
   mark.className='official-footer-brand';
   mark.setAttribute('role','img');
   mark.setAttribute('aria-label','FELIGO');
   const description=footer.querySelector('p');
   footer.prepend(identity);
   copy.append(footerName);
   if(description)copy.append(description);
   identity.append(mark,copy);
 }
 const update=()=>{document.querySelectorAll('link[data-managed-favicon]').forEach(l=>l.remove());};
 new MutationObserver(update).observe(document.head,{childList:true});update();
})();

/* Brand links point to the developer portfolio. */
(() => {
 const destination='https://dakafelix.pages.dev/';
 for(const node of document.querySelectorAll('.official-footer-brand,.official-product-credit')){
 if(node.closest('a'))continue;
 const link=document.createElement('a');link.href=destination;link.title='Visit Felix Daka’s portfolio';link.style.cssText='display:inline-block;color:inherit;text-decoration:none;max-width:100%';
 node.before(link);link.append(node);
 }
 for(const logo of document.querySelectorAll('.site-header a.logo'))logo.href=destination;
})();

/* Keep navigation available to keyboard users and while a menu is open. */
(() => {
  const header = document.querySelector('#mainHeader');
  if (!header) return;

  const style = document.createElement('style');
  style.textContent = `
    #mainHeader { transition-property: translate; transition-duration: 180ms; transition-timing-function: ease-out; }
    #mainHeader[data-scroll-hidden] { translate: 0 calc(-100% - 16px); pointer-events: none; }
    @media (prefers-reduced-motion: reduce) {
      #mainHeader { transition-duration: 0s; }
    }
  `;
  document.head.append(style);

  const scrollTop = () => Math.max(0, window.scrollY);
  const reveal = () => header.removeAttribute('data-scroll-hidden');
  let previous = scrollTop();
  let distance = 0;
  let scheduled = false;

  const update = () => {
    scheduled = false;
    const position = scrollTop();
    const delta = position - previous;
    previous = position;

    if (position <= 12 || header.matches(':focus-within') || header.querySelector('[aria-expanded="true"], #menuContent.show')) {
      reveal();
      distance = 0;
      return;
    }
    if (!delta) return;

    distance = Math.sign(delta) === Math.sign(distance) ? distance + delta : delta;
    if (distance <= -8) reveal();
    if (distance >= 12 && position > header.offsetHeight) {
      header.setAttribute('data-scroll-hidden', '');
    }
  };

  header.addEventListener('focusin', reveal);
  window.addEventListener('pageshow', () => {
    previous = scrollTop();
    distance = 0;
    reveal();
  });
  window.addEventListener('scroll', () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(update);
  }, { passive: true });
})();
