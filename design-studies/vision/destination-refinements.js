/* Per-destination presentation adapters; native controls, producers and renderers retain ownership. */
const plans={
 map:{workspace:'.map-workspace',stage:'.map-stage',actions:['#reset'],name:'World map'},
 relationships:{workspace:'.relationship-workspace',stage:'.global-graph-stage',actions:['#graph-fit','#graph-data'],name:'Relationships'},
 human:{workspace:'.gas-workspace',stage:'.gas-stage',actions:['#civ-play','#civ-reset','#civ-back'],name:'Human cost'},
 living:{workspace:'.mortality-workspace',stage:'.mortality-stage',actions:['#mortality-reset'],name:'Living conditions'},
 fuel:{workspace:'.gas-workspace',stage:'.gas-stage',actions:['#gas-reset','#gas-back'],name:'Fuel prices'},
 shipping:{workspace:'.hormuz-workspace',stage:'.hormuz-stage',actions:[],name:'Hormuz shipping'},
 satellites:{workspace:'.orbit-layout',stage:'.orbit-stage',actions:['#orbit-fit','#orbit-reset'],name:'Satellite distance'}
};
export function enhanceDestination(doc,route){
 if(doc.body.dataset.visionDestination)return;
 const $=s=>doc.querySelector(s),el=(tag,cls)=>{const n=doc.createElement(tag);if(cls)n.className=cls;return n;},main=$('main'),plan=plans[route.id];
 if(plan){
  const workspace=$(plan.workspace),stage=$(plan.stage);if(!workspace||!stage)throw Error('Native '+plan.name+' display contract changed');
  workspace.classList.add('vision-route-workspace');stage.classList.add('vision-route-stage');
  const bar=el('div','vision-route-actions');bar.setAttribute('aria-label',plan.name+' quick controls');
  for(const selector of plan.actions){const node=$(selector);if(node)bar.append(node);}
  if(route.id==='relationships'){
   const finder=$('.relationship-find');if(finder){const details=el('details','vision-entity-builder'),summary=el('summary');summary.textContent='Add nations, organizations or groups';details.append(summary,finder);bar.prepend(details);}
   // Keep the existing selected-entity chips and their handlers visible.
   const chips=$('#graph-entities');if(chips)workspace.before(chips);
  }
  if(workspace.querySelector(':scope > aside')){const toggle=el('button');toggle.type='button';toggle.textContent='Focus display';toggle.setAttribute('aria-expanded','true');workspace.id||='vision-route-workspace';toggle.setAttribute('aria-controls',workspace.id);toggle.onclick=()=>{const focus=workspace.classList.toggle('vision-focus-display');toggle.textContent=focus?'Show details':'Focus display';toggle.setAttribute('aria-expanded',String(!focus));doc.defaultView.dispatchEvent(new doc.defaultView.Event('resize'));};bar.append(toggle);}
  if(bar.childElementCount)workspace.before(bar);
 }
 if(route.profile==='article'||route.id==='support'){
  const content=$('.information-content')||main;
  if(content){
   const headings=[...content.querySelectorAll('h2')].filter(h=>!h.closest('dialog'));
   if(headings.length>1){const contents=el('details','vision-page-contents'),summary=el('summary'),nav=el('nav');summary.textContent='On this page';nav.setAttribute('aria-label','Sections on this page');headings.forEach((h,index)=>{if(!h.id)h.id='vision-section-'+index;const a=el('a');a.href='#'+h.id;a.textContent=h.textContent;a.onclick=e=>{e.preventDefault();h.scrollIntoView({behavior:doc.defaultView.matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth',block:'start'});h.tabIndex=-1;h.focus({preventScroll:true});};nav.append(a);});contents.append(summary,nav);content.before(contents);}
  }
 }
 if(route.id==='network-3d'){
  const controls=$('.navigator-controls'),hud=$('.navigator-hud');
  if(controls&&hud){const config=el('details','vision-navigator-config'),summary=el('summary');summary.setAttribute('aria-label','Configure 3D browser');summary.title='Configure 3D browser';summary.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7"><path d="m9 3-.5 2-2 1.2-2-.2L3 8.6l1.4 1.5v2.4L3 14l1.5 2.6 2-.2 2 1.2.5 2h3l.5-2 2-1.2 2 .2L18 14l-1.4-1.5v-2.4L18 8.6 16.5 6l-2 .2-2-1.2L12 3Z" transform="translate(1.5 1)"/><circle cx="12" cy="12" r="3"/></svg>';config.append(summary,controls);doc.body.append(config);}
  for(const node of doc.body.children)if(node.tagName==='DIV'&&node.hasAttribute('style')&&node.querySelector('a[href="donate.html"]'))node.classList.add('vision-navigator-support');
 }
 if(route.id==='nation'){
  const tabs=$('.tab-bar');if(tabs)tabs.classList.add('vision-record-tabs');
  for(const panel of doc.querySelectorAll('.nation-tab'))panel.classList.add('vision-record-panel');
 }
 if(['industrial','fires'].includes(route.id)){
  $('#environment-frame')?.classList.add('vision-environment-frame');
  $('.environment-controls')?.classList.add('vision-environment-toolbar');
 }
 if(route.id==='news'){
  $('.newsmedia-player')?.classList.add('vision-media-surface');
  // Keep the embedded NewsBoob player and all of its branded controls unchanged.
  $('.newsmedia-boundaries')?.classList.add('vision-media-evidence');
 }
 if(route.id==='room'){
  // Its own Vision IVM chooser is already native to this edition. No geometry,
  // assignments, room framing, stream ownership or remote behavior is replaced.
  doc.body.dataset.visionDestination='room';return;
 }
 if(main){for(const selector of ['.gas-method','.hormuz-history','.orbit-method','.mortality-method','.sources-section','.method-section'])for(const section of main.querySelectorAll(selector))section.classList.add('vision-route-evidence');}
 const css=el('link');css.rel='stylesheet';css.href=new URL('destination-refinements.css?v=3d2',import.meta.url).href;css.dataset.visionDestination='';css.onload=()=>doc.defaultView?.dispatchEvent(new doc.defaultView.Event('resize'));doc.head.append(css);doc.body.dataset.visionDestination=route.id;
 const url=new URL(doc.location.href);if(url.hash){let target;try{target=doc.getElementById(decodeURIComponent(url.hash.slice(1)));}catch{}if(target)doc.defaultView.requestAnimationFrame(()=>target.scrollIntoView({block:'start'}));}
}
