/* Separate local presentation. All data and renderers stay in their native modules. */
const visionAssets=new URL('.',document.currentScript.src);
(async()=>{'use strict';
const registry=await fetch(new URL('routes.json',visionAssets)).then(r=>{if(!r.ok)throw Error('Atlas routes unavailable');return r.json();});
const groups=[...new Set(registry.routes.map(r=>r.group))].map(group=>[group,registry.routes.filter(r=>r.group===group).map(r=>[r.id,r.label,r.path])]);
const tools=new Map(groups.flatMap(([,rows])=>rows.map(([id,label,path])=>[id,{id,label,path}]))),menu=document.querySelector('#explore-menu'),viewer=document.querySelector('#viewer'),frame=document.querySelector('#native-view'),loading=document.querySelector('#viewer-loading');
let scroll=0,opener=null,active=null;
for(const [title,items]of groups){const section=document.createElement('section');section.className='tool-group';const heading=document.createElement('h3');heading.textContent=title;section.append(heading);for(const[id,label]of items){const a=document.createElement('a');a.href='?tool='+id;a.dataset.tool=id;a.textContent=label;section.append(a);}document.querySelector('#tool-list').append(section);}
function openExplore(){opener=document.activeElement;for(const a of menu.querySelectorAll('[data-tool]')){if(a.dataset.tool===active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}menu.showModal();}
document.querySelector('#explore-open').onclick=openExplore;document.querySelector('#viewer-explore').onclick=openExplore;document.querySelector('#explore-close').onclick=()=>menu.close();menu.addEventListener('click',e=>{if(e.target===menu&&e.clientY<menu.getBoundingClientRect().top)menu.close();});menu.addEventListener('close',()=>opener?.focus());
function show(id,url){const tool=tools.get(id);if(!tool)return;menu.close();if(viewer.hidden)scroll=window.scrollY;active=id;viewer.classList.add('no-native-explore');viewer.style.removeProperty('--vision-return-bottom');viewer.hidden=false;document.body.classList.add('viewing');frame.title=tool.label+' — War Maps';loading.hidden=false;loading.textContent='Opening '+tool.label.toLowerCase()+'…';const target=url||new URL('../web/'+tool.path,location.href).href;frame.dataset.nativeUrl=target;frame.contentWindow.location.replace(target);document.title=tool.label+' · War Maps';document.querySelector('#viewer-close').focus();}
function hide(){active=null;viewer.hidden=true;delete frame.dataset.nativeUrl;frame.contentWindow.location.replace('about:blank');document.body.classList.remove('viewing');document.title='War Maps · Conflict and Competition';window.scrollTo(0,scroll);opener?.focus();}
function navigate(id,url){const own=new URL(location.href);own.searchParams.set('tool',id);if(url)own.searchParams.set('view',new URL(url).pathname.split('/').pop()+new URL(url).search+new URL(url).hash);else own.searchParams.delete('view');history.pushState({tool:id},'',own);show(id,url);}
document.addEventListener('click',event=>{const a=event.target.closest('a[data-tool]');if(!a||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||event.button!==0)return;event.preventDefault();opener=a;navigate(a.dataset.tool);});
document.querySelector('#viewer-close').onclick=()=>{const url=new URL(location.href);url.searchParams.delete('tool');url.searchParams.delete('view');history.pushState({},'',url);hide();};
// Adapt the original reader shell's host admission only; its native handlers remain.
const shellSource=fetch('../web/ui-shell.js').then(r=>{if(!r.ok)throw Error('Reader shell unavailable');return r.text();});
const hooked=new WeakSet();
function trustedRoute(url){const base=new URL('../web/',location.href);return registry.routes.find(r=>new URL('../web/'+r.path,location.href).pathname===url.pathname);}
function sourceURL(doc){try{return new URL(doc.location.href);}catch{return null;}}
function addSkin(doc,profile){
 if(doc.querySelector('link[data-vision-reader]'))return;
 doc.documentElement.dataset.visionProfile=profile;doc.body.classList.add('vision-reader');
 const link=doc.createElement('link');link.rel='stylesheet';link.dataset.visionReader='';link.href=new URL('reader.css?v=1',visionAssets).href;doc.head.append(link);
}
function editionURL(id,nativeURL){const u=new URL('./',location.href);u.searchParams.set('tool',id);if(nativeURL){const n=new URL(nativeURL);u.searchParams.set('view',n.pathname.split('/').pop()+n.search+n.hash);}return u;}
function fullMenu(doc){
 const nav=doc.querySelector('#primary-navigation');if(!nav||nav.dataset.visionMenu)return;nav.dataset.visionMenu='true';nav.replaceChildren();
 for(const[group,items]of groups){const section=doc.createElement('section'),title=doc.createElement('h3');title.textContent=group;section.append(title);for(const[id,label,path]of items){const a=doc.createElement('a');a.href=editionURL(id).href;a.dataset.visionTool=id;a.textContent=label;if(id===active)a.setAttribute('aria-current','page');section.append(a);}nav.append(section);}
}
function routeLinks(doc){
 doc.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(!a||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0||a.hasAttribute('download'))return;let url;try{url=new URL(a.href,doc.baseURI);}catch{return;}if(url.origin!==location.origin)return;if(a.dataset.visionTool&&tools.has(a.dataset.visionTool)){e.preventDefault();navigate(a.dataset.visionTool);return;}const base=new URL('../web/',location.href);if(url.pathname===base.pathname||url.pathname===base.pathname+'index.html'){e.preventDefault();document.querySelector('#viewer-close').click();return;}
 const route=trustedRoute(url);if(!route)return;if(url.pathname===doc.location.pathname&&url.hash)return;e.preventDefault();navigate(route.id,url.href);},true);
}
async function adapt(doc){
 if(!doc?.body||hooked.has(doc))return;hooked.add(doc);const url=sourceURL(doc);if(!url||url.origin!==location.origin)return;
 // Native NewsBoob keeps its branded player, caption producer and decoder controls.
 if(url.pathname.includes('/newsmedia-player/')||url.pathname.endsWith('/views/newsboob.html'))return;
 const route=trustedRoute(url),room=url.pathname.includes('/war-room/');
 if(!route&&!room)return;
 if(route&&route.profile!=='room'&&doc.querySelector('.site-header')&&doc.querySelector('main')&&!doc.defaultView.WarMapsShell){
  try{const source=await shellSource;if(!doc.defaultView)return;const seam='if(!header||!main||window.parent!==window)return;';if(source.split(seam).length!==2)throw Error('Native reader shell contract changed');const script=doc.createElement('script');script.textContent=source.replace(seam,'if(!header||!main)return;');doc.head.append(script);}catch(error){loading.hidden=false;loading.textContent=error.message;return;}
 }
 if(room||route.profile!=='room')addSkin(doc,room?'room':route.profile);fullMenu(doc);routeLinks(doc);
 if(route&&route.id!=='room'){const nativeOpen=doc.defaultView.open;doc.defaultView.open=function(value,...args){let target=value;try{if(value){const u=new URL(value,doc.baseURI),r=trustedRoute(u);if(u.origin===location.origin&&r?.id==='network-3d')target=editionURL(r.id,u.href).href;}}catch{}return nativeOpen.call(this,target,...args);};}
 if(route&&['network','sides'].includes(route.id)){const display=await import('./display-refinements.js?v=2');if(doc.defaultView)display.enhanceDisplay(doc,route.id);}
 if(route){const destination=await import('./destination-refinements.js?v=3d2');if(doc.defaultView)destination.enhanceDestination(doc,route);}
 const configure=doc.querySelector('#wm-config-open');
 if(configure){configure.setAttribute('aria-label','Configure');configure.title='Configure';configure.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m9 3-.5 2a8 8 0 0 0-2 1.2L4.5 6 3 8.6l1.4 1.5a8 8 0 0 0 0 2.4L3 14l1.5 2.6 2-.2a8 8 0 0 0 2 1.2l.5 2h3l.5-2a8 8 0 0 0 2-1.2l2 .2L18 14l-1.4-1.5a8 8 0 0 0 0-2.4L18 8.6 16.5 6l-2 .2a8 8 0 0 0-2-1.2L12 3Z" transform="translate(1.5 1)"/><circle cx="12" cy="12" r="3"/></svg>';}
 const defaults=doc.querySelector('#wm-start');if(defaults&&defaults.textContent.trim()==='Skip configuration')defaults.textContent='Load Defaults';
 if(route?.profile==='article'){const start=doc.querySelector('#wm-start');if(start)start.textContent='Read the page';}
 const footer=doc.querySelector('#wm-footer');if(footer){const fit=()=>{if(doc===frame.contentDocument)viewer.style.setProperty('--vision-return-bottom',(footer.getBoundingClientRect().height+22)+'px');};const sizing=new doc.defaultView.ResizeObserver(fit);sizing.observe(footer);fit();doc.defaultView.addEventListener('pagehide',()=>sizing.disconnect(),{once:true});}
 const watch=f=>{if(f.dataset.visionHook)return;f.dataset.visionHook='true';const load=()=>{try{adapt(f.contentDocument);}catch{/* Provider content retains its native rendering. */}};f.addEventListener('load',load);load();};
 doc.querySelectorAll('iframe').forEach(watch);
 const observer=new doc.defaultView.MutationObserver(records=>{for(const record of records)for(const node of record.addedNodes)if(node.nodeType===1){if(node.matches('iframe'))watch(node);node.querySelectorAll?.('iframe').forEach(watch);}});observer.observe(doc.body,{childList:true,subtree:true});doc.defaultView.addEventListener('pagehide',()=>observer.disconnect(),{once:true});
 doc.defaultView.dispatchEvent(new doc.defaultView.Event('resize'));
}
frame.addEventListener('load',async()=>{if(!active)return;loading.hidden=true;let doc;try{doc=frame.contentDocument;}catch{return;}if(!doc)return;
 const url=sourceURL(doc),route=url&&trustedRoute(url);if(route&&route.id!==active){active=route.id;frame.dataset.nativeUrl=url.href;const own=new URL(location.href);own.searchParams.set('tool',active);own.searchParams.set('view',url.pathname.split('/').pop()+url.search+url.hash);history.replaceState({tool:active},'',own);document.title=route.label+' · War Maps';}
 await adapt(doc);viewer.classList.toggle('no-native-explore',!doc.querySelector('#primary-navigation[data-vision-menu]'));
 doc.defaultView?.addEventListener('beforeunload',()=>{loading.hidden=false;});
});
function restore(){const params=new URLSearchParams(location.search),id=params.get('tool');if(!tools.has(id)){hide();return;}const relative=params.get('view');let url;if(relative&&/^[a-z0-9-]+\.html(?:\?[^#]*)?(?:#.*)?$/.test(relative)&&[...tools.values()].some(t=>t.path.split('?')[0]===relative.split(/[?#]/)[0]))url=new URL('../web/'+relative,location.href).href;show(id,url);}
addEventListener('popstate',restore);if(new URLSearchParams(location.search).has('tool'))restore();
if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&'IntersectionObserver'in window){document.documentElement.classList.add('js-motion');const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add('visible');observer.unobserve(entry.target);}},{threshold:.1});document.querySelectorAll('.reveal').forEach(e=>observer.observe(e));}
window.WarMapsVisionStudy=Object.freeze({routes:registry.routes,tools:[...tools.keys()],current:()=>active});
})().catch(error=>{console.error(error);const p=document.createElement('p');p.role='alert';p.textContent=error.message;document.body.prepend(p);});
