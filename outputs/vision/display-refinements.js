/* Local presentation adapters. Move original live controls; never recreate graph or dot data. */
export function enhanceDisplay(doc,id){
 if(doc.body.dataset.visionDisplay)return;
 const $=s=>doc.querySelector(s),el=(tag,cls)=>{const n=doc.createElement(tag);if(cls)n.className=cls;return n;};
 if(id==='network'){
  const workspace=$('.network-workspace'),stage=$('.network-stage'),inspector=$('.network-inspector'),register=$('.war-register');
  if(!workspace||!stage||!inspector||!register)throw Error('Native Conflict Network layout contract changed');
  const rail=el('aside','vision-network-rail'),tabs=el('div','vision-network-tabs');tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Conflict details');
  const choose=(panel)=>{for(const [key,node]of [['inspector',inspector],['register',register]]){node.hidden=key!==panel;node.setAttribute('role','tabpanel');tabs.querySelector(`[data-panel="${key}"]`).setAttribute('aria-selected',String(key===panel));}};
  for(const[key,label,node]of [['inspector','Inspector',inspector],['register','War Register',register]]){const b=el('button');b.type='button';b.textContent=label;b.dataset.panel=key;b.setAttribute('role','tab');b.id='vision-'+key+'-tab';if(!node.id)node.id='vision-'+key+'-panel';b.setAttribute('aria-controls',node.id);node.setAttribute('aria-labelledby',b.id);b.onclick=()=>choose(key);tabs.append(b);}
  tabs.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const buttons=[...tabs.children],index=e.key==='Home'?0:e.key==='End'?1:(buttons.indexOf(doc.activeElement)+1)%2;buttons[index].click();buttons[index].focus();});
  rail.append(tabs,inspector,register);workspace.append(rail);choose('inspector');
  const bar=el('div','vision-display-actions vision-network-actions');bar.setAttribute('aria-label','Network display actions');
  for(const selector of ['#network-war-select','#network-fit','#network-3d-nav-title']){const button=$(selector);if(button)bar.append(button);}
  const toggle=el('button');toggle.type='button';toggle.textContent='Focus network';toggle.setAttribute('aria-expanded','true');toggle.setAttribute('aria-controls','vision-network-details');rail.id='vision-network-details';toggle.onclick=()=>{const closed=workspace.classList.toggle('vision-focus-network');toggle.textContent=closed?'Show details':'Focus network';toggle.setAttribute('aria-expanded',String(!closed));doc.defaultView.dispatchEvent(new doc.defaultView.Event('resize'));};bar.append(toggle);workspace.before(bar);
  $('#network-canvas')?.addEventListener('click',e=>{if(!e.target.closest('button'))choose('inspector');});
 }else if(id==='sides'){
  const stage=$('#stage'),main=$('main.sides-main'),share=$('.sides-share-actions');if(!stage||!main||!share)throw Error('Native Conflict Sides layout contract changed');
  const bar=el('div','vision-display-actions vision-sides-actions');bar.setAttribute('aria-label','Infographic display actions');
  for(const selector of ['#year','#zoom']){const control=$(selector),label=control?.closest('label');if(label)bar.append(label);}
  const overview=$('#overview'),download=$('#download-svg');if(overview)bar.append(overview);if(download)share.prepend(download);bar.append(share);stage.before(bar);
  const fit=()=>stage.dataset.visionFit=String($('#zoom').value==='1');$('#zoom').addEventListener('change',fit);const fitObserver=new doc.defaultView.MutationObserver(fit);fitObserver.observe($('#dots'),{attributes:true,attributeFilter:['viewBox','width','height'],childList:true});doc.defaultView.addEventListener('pagehide',()=>fitObserver.disconnect(),{once:true});fit();
  const sections=[...main.children].filter(n=>n.tagName==='SECTION');if(sections.length){const details=el('details','vision-sides-evidence'),summary=el('summary');summary.textContent='Counts, accessible table and source notes';details.id='vision-sides-evidence';details.append(summary,...sections);main.append(details);}
 }
 else return;
 const css=doc.createElement('link');css.rel='stylesheet';css.href=new URL('display-refinements.css?v=2',import.meta.url).href;css.dataset.visionDisplay='';css.onload=()=>{doc.defaultView?.dispatchEvent(new doc.defaultView.Event('resize'));if(id==='network'){let touched=false,tries=0;doc.defaultView.addEventListener('pagehide',()=>touched=true,{once:true});const canvas=$('#network-canvas');canvas.addEventListener('pointerdown',()=>touched=true,{once:true});const ready=()=>{if(!doc.defaultView||touched||tries++>30)return;if(canvas.querySelector('canvas,svg'))doc.defaultView.setTimeout(()=>{if(!touched)$('#network-fit')?.click();},600);else doc.defaultView.setTimeout(ready,250);};ready();}};doc.head.append(css);doc.body.dataset.visionDisplay=id;doc.defaultView.dispatchEvent(new doc.defaultView.Event('resize'));
}
