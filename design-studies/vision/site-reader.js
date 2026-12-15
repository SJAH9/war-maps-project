/* Apply the approved presentation to direct, bookmarkable native readers. */
import {enhanceDisplay} from './display-refinements.js';
import {enhanceDestination} from './destination-refinements.js?v=3d2';
if(window.parent===window){
 if(location.pathname.includes('/war-room/')){document.documentElement.dataset.visionProfile='room';document.body.classList.add('vision-reader');}
 const registry=await fetch(new URL('routes.json',import.meta.url)).then(r=>{if(!r.ok)throw Error('Reader routes unavailable');return r.json();});
 const base=new URL('../web/',import.meta.url),route=registry.routes.find(r=>new URL(r.path,base).pathname===location.pathname);
 if(route){
  document.documentElement.dataset.visionProfile=route.profile;document.body.classList.add('vision-reader');
  const nav=document.querySelector('#primary-navigation');if(nav){nav.dataset.visionMenu='true';nav.replaceChildren();for(const group of new Set(registry.routes.map(r=>r.group))){const section=document.createElement('section'),h=document.createElement('h3');h.textContent=group;section.append(h);for(const item of registry.routes.filter(r=>r.group===group)){const a=document.createElement('a');a.href=new URL(item.path,base);a.textContent=item.label;if(item.id===route.id)a.setAttribute('aria-current','page');section.append(a);}nav.append(section);}}
  if(['network','sides'].includes(route.id))enhanceDisplay(document,route.id);
  enhanceDestination(document,route);
  const start=document.querySelector('#wm-start');if(start)start.textContent=route.profile==='article'?'Read the page':'Load Defaults';
  window.dispatchEvent(new Event('resize'));
 }
}
