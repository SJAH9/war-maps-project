/* War Maps reader shell. Native controls are moved as nodes; renderers retain ownership. */
(() => {
'use strict';
if(window.WarMapsShell)return;
const page=location.pathname.split('/').pop()||'index.html',header=document.querySelector('.site-header'),main=document.querySelector('main');
if(!header||!main||window.parent!==window)return;
const specs={
 'index.html':['Explore War Maps','Choose a view below, or use Explore to follow a question across maps, records and print books.','#view-carousel',''],
 'map.html':['World map','Start with the loaded 2026 conflict field. Select a place or conflict; Configure changes the years and layers.','.map-workspace','.controls,.satellite-toolbar'],
 'network.html':['Conflict network','Explore the selected conflict’s participants and dated records. Select a node; Configure chooses another conflict or period.','.network-workspace','.network-controls'],
 'graph.html':['Relationships','Start with Russia, Ukraine, the US and NATO, then select an entity to inspect its sourced ties. Add your own entities in Configure.','.relationship-workspace','.relationship-find,.relationship-advanced,.relationship-entities,.relationship-path'],
 'conflict-sides.html':['Conflict Sides','One dot represents one death. Start with Russia–Ukraine in 2026; Configure selects another conflict or year.','#stage','.sides-controls'],
 'civilian-casualties.html':['Human cost','Compare recorded civilian deaths over the latest ten loaded years. Select a country to inspect its records.','.gas-workspace','.gas-controls'],
 'life-death.html':['Living conditions','Start with the world comparison. Select a country; Configure switches measures, source years and playback.','.mortality-workspace','.mortality-controls'],
 'gas-map.html':['Fuel prices','Compare the loaded gasoline and diesel observations. Select a tower for its price, unit and source date.','.gas-workspace','.gas-controls,.gas-tax-legend,#gas-refresh-note'],
 'satellites.html':['Satellite distance','Drag the globe to rotate. Use the timeline to compare two retrospective modelled orbits; this is not live telemetry.','.orbit-layout',''],
 'hormuz.html':['Hormuz shipping','Explore the saved AIS-visible ship field. Select a vessel; Configure changes the filter. Coverage and freshness are shown below.','.hormuz-workspace','.hormuz-controls'],
 'industrial-traces.html':['Industrial Traces','Choose PM1, PM2.5, PM10, CO or CO₂. Drag the native globe; open its earth menu for dates, units and source details.','#environment-frame',''],
 'fire-map.html':['Fire Map','Explore native satellite fire detections. Open the earth menu to inspect detection times and sources.','#environment-frame',''],
 'newsmedia.html':['NewsMedia','Press START in NewsBoob, then choose a broadcaster. Native scan, sound and fullscreen controls stay with the player.','.newsmedia-player',''],
 'nation.html':['Nation record','Start with the selected year, then use All time or Raw data to inspect that country’s recorded history.','.nation-tab:not([hidden])',''],
 'information.html':['Evidence guide','Choose a topic to examine sources, methods and the limits of the loaded record.','main',''],
 'publications.html':['Print editions','Download a corrected book or poster. Each PDF preserves its source boundaries and includes navigable records.','main',''],
 'install.html':['Install War Maps','Use your browser’s install action for an app window. Offline availability is described on this page.','main','']
};
const spec=specs[page]||[document.title.split('·')[0].trim(),'Read the source notes and follow the linked records to explore this topic.','main',''];
document.body.classList.add('wm-shell');document.body.dataset.wmPage=page.replace('.html','');
const scroll=document.createElement('div');scroll.id='wm-content';scroll.setAttribute('role','region');scroll.setAttribute('aria-label','War Maps content');
const keep=new Set(['SCRIPT','DIALOG']);[...document.body.children].forEach(node=>{if(node!==header&&!keep.has(node.tagName)&&!node.matches('.human-cost-page-flash,.human-cost-disclosure'))scroll.append(node);});document.body.append(scroll);
// Native configuration nodes retain IDs, event listeners and rendering state.
const config=document.createElement('dialog');config.id='wm-config';config.className='wm-panel';config.setAttribute('aria-labelledby','wm-config-title');config.innerHTML='<div class="wm-panel-head"><h2 id="wm-config-title">Configure '+spec[0]+'</h2><button type="button" data-wm-close>Close</button></div><div class="wm-panel-body"></div>';
const body=config.querySelector('.wm-panel-body'),controls=spec[3]?[...main.querySelectorAll(spec[3])]:[];
const context=main.querySelector('.view-context');if(context)controls.push(context);
const originalParent=controls[0]?.parentElement||main;originalParent.append(config);controls.forEach(node=>body.append(node));
// Sharing is a display action, so it remains available with Configure closed.
// Retain the original native button and its QR/permalink handlers unchanged.
if(page==='conflict-sides.html'&&!main.querySelector('#share-circle')){
 const actions=document.createElement('div');actions.className='sides-share-actions';
 const share=document.createElement('button');share.id='share-circle';share.type='button';share.textContent='Share';
 share.onclick=()=>{document.querySelector('#share-view')?.click();};actions.append(share);
 main.querySelector('#stage')?.before(actions);
}
// Keep native historical playback in the first viewport, above the globe.
if(page==='satellites.html'){
 const playback=main.querySelector('.orbit-controls'),globe=main.querySelector('.orbit-layout');
 if(playback&&globe)globe.before(playback);
}
let configured=false;config.addEventListener('change',()=>{configured=true;});config.querySelector('[data-wm-close]').onclick=()=>config.close();
config.addEventListener('close',()=>{resize();});
const guide=document.createElement('section');guide.id='wm-guide';guide.setAttribute('aria-label','Start this view');guide.innerHTML='<div><strong>'+spec[0]+'</strong><p>'+spec[1]+'</p></div><div class="wm-guide-actions"><button type="button" id="wm-start">Load Defaults</button><button type="button" id="wm-config-open" aria-label="Configure" title="Configure"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="m9 3-.5 2-2 1.2-2-.2L3 8.6l1.4 1.5v2.4L3 14l1.5 2.6 2-.2 2 1.2.5 2h3l.5-2 2-1.2 2 .2L18 14l-1.4-1.5v-2.4L18 8.6 16.5 6l-2 .2-2-1.2L12 3Z" transform="translate(1.5 1)"/><circle cx="12" cy="12" r="3"/></svg></button></div>';document.body.append(guide);
guide.querySelector('#wm-config-open').hidden=!controls.length;guide.querySelector('#wm-config-open').onclick=()=>{config.showModal();resize();};
function resize(){window.dispatchEvent(new Event('resize'));}
function sampleGraph(){if(document.querySelectorAll('.entity-chip').length)return;const input=document.querySelector('#graph-search');if(!input)return;for(const name of ['Ukraine','Russia','USA','NATO']){input.value=name;input.dispatchEvent(new Event('input',{bubbles:true}));const matches=[...document.querySelectorAll('[data-search-entity]')];const button=matches.find(b=>b.dataset.searchEntity==='organization:'+name.toLowerCase()||b.textContent.toLowerCase().includes(name.toLowerCase()))||matches[0];button?.click();}input.value='';input.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#graph-fit')?.click();}
function start(){if(config.open)config.close();if(!configured&&!location.search){if(page==='graph.html')sampleGraph();if(page==='conflict-sides.html')window.WarMapsSides?.open('1:13243','2026');}configured=true;scroll.scrollTop=0;const visual=main.querySelector(spec[2])||main;visual.tabIndex=-1;visual.focus({preventScroll:true});visual.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});resize();}
guide.querySelector('#wm-start').onclick=start;
const footer=document.createElement('footer');footer.id='wm-footer';footer.innerHTML='<nav aria-label="Reader navigation"><a href="index.html">Start</a><a href="information.html">Evidence</a><a href="publications.html">Print</a><button id="wm-setup-open" type="button">Setup</button><button id="wm-fullscreen" type="button">Fullscreen</button><a href="donate.html">Support the project</a></nav><div class="wm-counter"></div>';document.body.append(footer);
const clock=document.querySelector('.human-cost-clock');if(clock)footer.querySelector('.wm-counter').append(clock);
const setup=document.createElement('dialog');setup.id='wm-setup';setup.className='wm-panel';setup.setAttribute('aria-labelledby','wm-setup-title');setup.innerHTML='<div class="wm-panel-head"><h2 id="wm-setup-title">Setup</h2><button type="button" data-wm-close>Close</button></div><div class="wm-panel-body"><label class="wm-setting">Theme<select id="wm-theme"><option value="dark">Night</option><option value="light">Day</option><option value="auto">Auto · browser time</option></select></label><p>Auto uses this browser’s local clock: day from 07:00 to 19:00, night otherwise.</p><label class="wm-setting wm-check"><input id="wm-clock" type="checkbox"> Show casualty countdown</label><p>The countdown represents the source snapshot described in the memorial. Select the band to read its basis.</p><a class="wm-support" href="donate.html">Support the project</a><p>Your settings stay in this browser.</p></div>';document.body.append(setup);setup.querySelector('[data-wm-close]').onclick=()=>setup.close();
const read=(key,fallback)=>{try{return localStorage.getItem(key)||fallback;}catch{return fallback;}},save=(key,value)=>{try{localStorage.setItem(key,value);}catch{}};
let mode=read('war-maps-theme-mode','auto');if(!['dark','light','auto'].includes(mode))mode='auto';
const resolved=()=>mode==='auto'?(new Date().getHours()>=7&&new Date().getHours()<19?'light':'dark'):mode;
let relay=false;
function applyTheme(next,redraw=true){mode=next;save('war-maps-theme-mode',mode);const theme=resolved();setup.querySelector('#wm-theme').value=mode;const button=document.querySelector('#theme-toggle');if(redraw&&button){document.documentElement.dataset.theme=theme==='dark'?'light':'dark';relay=true;button.click();relay=false;}if(document.documentElement.dataset.theme!==theme)document.documentElement.dataset.theme=theme;save('war-maps-theme',theme);button?.setAttribute('aria-label','Theme: '+(mode==='auto'?'Auto':mode==='dark'?'Night':'Day')+'; change theme');window.dispatchEvent(new CustomEvent('war-maps-theme',{detail:{mode,theme}}));resize();}
document.querySelector('#theme-toggle')?.addEventListener('click',e=>{if(relay)return;e.preventDefault();e.stopImmediatePropagation();applyTheme(['dark','light','auto'][(['dark','light','auto'].indexOf(mode)+1)%3]);},true);
setup.querySelector('#wm-theme').onchange=e=>applyTheme(e.target.value);applyTheme(mode,false);
let clockVisible=read('war-maps-show-clock','true')==='true';function showClock(){if(clock)clock.hidden=!clockVisible;setup.querySelector('#wm-clock').checked=clockVisible;measure();}setup.querySelector('#wm-clock').onchange=e=>{clockVisible=e.target.checked;save('war-maps-show-clock',String(clockVisible));showClock();};
footer.querySelector('#wm-setup-open').onclick=()=>{setup.showModal();};
const full=footer.querySelector('#wm-fullscreen');full.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{full.textContent='Fullscreen unavailable';}};document.addEventListener('fullscreenchange',()=>{full.textContent=document.fullscreenElement?'Exit fullscreen':'Fullscreen';full.setAttribute('aria-pressed',String(!!document.fullscreenElement));resize();});
function measure(){document.documentElement.style.setProperty('--wm-content-top',(guide.getBoundingClientRect().bottom+6)+'px');document.documentElement.style.setProperty('--wm-footer-height',(footer.getBoundingClientRect().height+14)+'px');}
const observer=new ResizeObserver(()=>{measure();});observer.observe(header);observer.observe(guide);observer.observe(footer);showClock();measure();
setInterval(()=>{if(mode==='auto'&&document.documentElement.dataset.theme!==resolved())applyTheme('auto');},60000);
// Native overlay dialogs and memorial remain in the outer document.
[config,setup].forEach(panel=>panel.addEventListener('click',e=>{if(e.target===panel){const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close();}}));
window.WarMapsShell=Object.freeze({start,openSetup:()=>setup.showModal(),openConfiguration:()=>config.showModal(),theme:()=>({mode,resolved:resolved()})});
requestAnimationFrame(()=>{measure();resize();});
})();
