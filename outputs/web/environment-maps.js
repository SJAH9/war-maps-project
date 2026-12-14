/* Native Nullschool views: one iframe, no tile/data proxy or hidden preload. */
(()=>{
'use strict';
const $=id=>document.getElementById(id),group=document.body.dataset.environmentGroup;
if(!group)return;
fetch('environment-map-catalog.json').then(r=>{if(!r.ok)throw Error('Source registry unavailable');return r.json();}).then(catalog=>{
 const choices=catalog.layers.filter(x=>x.group===group),params=new URLSearchParams(location.search);
 let selected=choices.find(x=>x.id===params.get('layer'))||choices.find(x=>x.id==='pm2.5')||choices[0],time=params.get('time')==='current'?'current':group==='fire'&&params.get('time')!=='reference'?'current':'reference';
 function url(){return time==='current'?selected.current_url:selected.reference_url;}
 function loadMap(target){
  // Nullschool initializes its model from the URL on page load. Changing only
  // the fragment on an existing frame can leave the previous layer running.
  const frame=$('environment-frame');
  const fresh=frame.cloneNode(false);
  fresh.src=target;
  frame.replaceWith(fresh);
 }
 function show(){
  const target=url();
  if($('environment-frame').getAttribute('src')!==target)loadMap(target);
  $('environment-frame').title=selected.label+' — native Nullschool earth map';$('environment-open').href=target;
  $('environment-layer-description').textContent=selected.description;
  $('environment-requested').textContent=time==='current'?'Latest available provider time; inspect the native Date and Source readouts.':'Requested: 12 December 2026, 08:25 UTC. Native model times may differ; inspect Date in the earth menu.';
  $('environment-sources').replaceChildren();for(const key of selected.sources){const source=catalog.sources[key],a=document.createElement('a');a.href=source.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=source.label;$('environment-sources').append(a,document.createTextNode(' · '));}
  for(const button of $('environment-layers').querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.dataset.layer===selected.id));
  $('environment-time').value=time;
  const own=new URL(location.href);own.searchParams.set('layer',selected.id);own.searchParams.set('time',time);history.replaceState(null,'',own);
 }
 for(const item of choices){const button=document.createElement('button');button.type='button';button.dataset.layer=item.id;button.textContent=item.label;button.onclick=()=>{if(selected.id===item.id)return;selected=item;show();};$('environment-layers').append(button);}
 $('environment-time').onchange=event=>{time=event.target.value;show();};
 $('environment-reload').onclick=()=>loadMap(url());
 window.WarMapsEnvironment=Object.freeze({catalog,current:()=>({layer:selected.id,time,url:url()})});show();
}).catch(error=>{$('environment-requested').textContent=error.message+'. The native map and direct source link remain available.';});
})();
