(()=>{
  'use strict';
  const data=window.WAR_MAPS_DATA;
  const $=selector=>document.querySelector(selector);
  if(!data?.nations){$('#global-graph').innerHTML='<p class="boundary-note network-error">The global atlas relationship data is unavailable.</p>';return;}
  const esc=value=>String(value??'').replace(/[&<>'"]/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[char]));
  const profileByName=new Map(data.nations.map(profile=>[profile.country,profile]));
  const conflictById=new Map((data.conflicts||[]).map(conflict=>[conflict.id,conflict]));
  const MAX_GRAPH_NODES=72;
  const nativeRelationships=window.WarRelationships.create(data);
  const pathHistory=[];
  const state={addedEntities:[],connectionBudget:4,expansions:{},minYears:1,throughYear:nativeRelationships.end,view:'network',relationship:'combined',organizations:[],includeUngrouped:false,topology:'equilibrium',selected:'',nodes:new Map(),links:[],model:null,adjacency:new Map(),opponents:new Map(),bridges:new Map(),svgScene:null,omittedNodes:0};
  const colors={base:'#7b8051',isolated:'#4e5145',selected:'#ffd500',ally:'#8b989b',bridge:'#ff8a1f',opponent:'#8f2f27',dim:'#34372f'};
  const relationshipLabel=()=>state.relationship==='organization'?'organization membership':state.relationship==='observed'?'same-side participation':state.relationship==='opposing'?'opposing-side participation':'nation ties and organization membership';
  const linkDescription=link=>link.kind==='organization'?`${link.organizations.join(', ')} · membership snapshot ${link.asOf||'date not supplied'}`:`${link.kind==='opposing'?'Opposing sides':'Same side'} · ${link.years} recorded year${link.years===1?'':'s'} · ${link.firstYear}–${link.lastYear}`;
  const nodePriority=(a,b)=>Number(b.id===state.selected)-Number(a.id===state.selected)||b.degree-a.degree||a.label.localeCompare(b.label);
  function selectedOrganizations(){return nativeRelationships.organizations;}
  function normalizedRelations(profile,key){return (profile?.[key]||[]).filter(item=>profileByName.has(item.country));}
  function updatePageDescription(){
    const node=state.nodes.get(state.selected),count=state.nodes.size;
    $('#graph-page-title').textContent='Build a relationship graph';
    $('#graph-rule-description').textContent='Add nations, organizations and nation groups one at a time. Connections appear only between entities you have added.';
    $('#graph-path-current').textContent=node?`Inspecting ${node.label}`:`${count} entities added`;$('#graph-back').disabled=!pathHistory.length;
    $('#graph-reading').textContent=count?`${count} entities · ${state.links.length} of ${state.eligibleCount} eligible ties drawn. ${Number.isFinite(state.connectionBudget)?`Maximum ${state.connectionBudget} lines per node. `:''}Selecting a node inspects it without replacing your graph. Add connections +4 adds up to four sourced neighbors of the selected entity; it does not load the whole network.`:'Your graph is empty. Use the entity selector to add a nation, organization or nation group. No neighbors are added automatically.';
    $('#graph-expand').disabled=!node;$('#graph-collapse').disabled=!count;$('#graph-browser').disabled=!count;
    $('#global-graph').setAttribute('aria-label',count?'Relationship graph of the entities you added':'Empty relationship graph');
    $('#graph-entities').innerHTML=state.addedEntities.map(id=>`<span class="entity-chip"><button type="button" data-focus-entity="${esc(id)}">${esc(state.catalog.byId.get(id).label)}</button><button type="button" data-remove-entity="${esc(id)}" aria-label="Remove ${esc(state.catalog.byId.get(id).label)}">×</button></span>`).join('');
    $('#graph-entities').querySelectorAll('[data-focus-entity]').forEach(b=>b.onclick=()=>setSelection(b.dataset.focusEntity));
    $('#graph-entities').querySelectorAll('[data-remove-entity]').forEach(b=>b.onclick=()=>{state.addedEntities=state.addedEntities.filter(id=>id!==b.dataset.removeEntity);pathHistory.splice(0);setSelection(state.selected===b.dataset.removeEntity?'':state.selected,false);});
  }

  function seededRandom(seed){let value=0;for(const char of String(seed))value=(value*31+char.charCodeAt(0))>>>0;return ()=>{value=(value*1664525+1013904223)>>>0;return value/4294967296;};}

  function buildModel(){
    const result=nativeRelationships.workspace(state);state.fullGraph=result.all;state.catalog=result.catalog;state.eligibleCount=result.eligibleCount;state.omittedNodes=result.omitted;
    state.nodes=new Map(result.nodes.map((n,index)=>[n.id,{...n,renderRank:index}]));state.links=result.links;
    state.adjacency=new Map(result.nodes.map(n=>[n.id,new Set()]));
    state.links.forEach(e=>{state.adjacency.get(e.source)?.add(e.target);state.adjacency.get(e.target)?.add(e.source);});
    state.opponents=new Map(result.nodes.map(n=>[n.id,new Set()]));state.bridges=new Map();
    return {nodes:[...state.nodes.values()],links:state.links.map(e=>({...e}))};
  }
  function bridgePaths(){return [];}

  function connectedComponents(){
    const unseen=new Set(state.nodes.keys());let count=0,largest=0;
    while(unseen.size){count++;const queue=[unseen.values().next().value];unseen.delete(queue[0]);let size=0;while(queue.length){const id=queue.shift();size++;state.adjacency.get(id)?.forEach(next=>{if(unseen.delete(next))queue.push(next);});}largest=Math.max(largest,size);}
    return {count,largest};
  }

  const endpointId=value=>typeof value==='object'?value.id:value;
  const nodeRadius=node=>node.entityKind==='organization'?8+Math.sqrt(node.degree)*1.7:node.entityKind==='conflict'?7+Math.sqrt(node.degree)*1.55:3.5+Math.sqrt(node.degree)*1.3;
  const selectedAllies=()=>state.selected?state.adjacency.get(state.selected)||new Set():new Set();
  const selectedOpponents=()=>state.selected?state.opponents.get(state.selected)||new Set():new Set();
  const selectedBridges=()=>new Set(state.selected?bridgePaths(state.selected).flatMap(path=>path.mutual):[]);

  function palette(name){return getComputedStyle(document.documentElement).getPropertyValue(name).trim();}
  function nodeColor(node){return node.id===state.selected?palette('--amber'):node.entityKind==='organization'?palette('--orange'):palette('--olive');}
  function linkColor(link){return palette(link.kind==='organization'?'--orange':link.kind==='opposing'?'--side-b':'--side-a');}
  function setSelection(id,remember=true){
    if(!state.addedEntities.includes(id))id='';
    if(remember&&id!==state.selected)pathHistory.push(state.selected);
    state.expansions={};state.selected=id;const url=new URL(location.href);if(id)url.searchParams.set('node',id);else url.searchParams.delete('node');url.searchParams.delete('entities');state.addedEntities.forEach(entity=>url.searchParams.append('entities',entity));history.replaceState(null,'',url);render();
  }

  function listBlock(title,items,empty){
    return `<section class="global-relation-list"><h3>${esc(title)}</h3>${items.length?items.map(item=>`<button type="button" data-graph-nation="${esc(item.country)}"><span>${esc(item.country)}</span><small>${esc(item.note)}</small></button>`).join(''):`<p>${esc(empty)}</p>`}</section>`;
  }

  function renderInspector(){
    const node=state.nodes.get(state.selected),metrics=$('#graph-node-metrics'),detail=$('#graph-node-detail');
    $('#graph-node-type').textContent=node?.entityKind==='nation'?'Nation view':node?'Organization view':'Your graph';$('#graph-node-title').textContent=node?.label||(state.nodes.size?'Your added entities':'Add your first entity');
    if(!node){
      metrics.innerHTML=`<div><span>Entities added</span><strong>${state.nodes.size}</strong></div><div><span>Drawn connections</span><strong>${state.links.length}</strong></div>`;
      detail.innerHTML='<p class="relationship-source">Start with a blank canvas. Add a nation, organization or group in the selector. Select a node to inspect its source records. Adding an organization adds its node only, not all its members.</p>';
    }else{
      const adjacent=[...(state.catalog.adjacency.get(node.id)||[])],orgs=adjacent.filter(id=>id.startsWith('organization:'));
      metrics.innerHTML=`<div><span>Corpus nation ties</span><strong>${adjacent.length-orgs.length}</strong></div><div><span>Organizations</span><strong>${orgs.length}</strong></div>`;
      const links=state.fullGraph.links.filter(e=>e.source===node.id||e.target===node.id),same=links.filter(e=>e.kind==='observed').length,opposing=links.filter(e=>e.kind==='opposing').length;
      detail.innerHTML=node.entityKind==='organization'?`<p class="relationship-source">${esc(node.organization.note||'Sourced international organization membership.')}<br>Snapshot: ${esc(node.organization.as_of||'date unspecified')}<br>Source: ${esc(node.organization.source_id)}. ${node.organization.unloaded_members?.length||0} roster entries are outside the loaded nation index.</p><a class="global-nation-link" href="sources.html">Inspect source register</a>`:`<a class="global-nation-link" href="nation.html?country=${encodeURIComponent(node.id)}">Open nation record ↗</a><p class="relationship-source">${same} same-side ties · ${opposing} opposing-side ties. A pair can have both in different records. Counts below are unique neighboring nations, not a sum of edge categories.</p>${listBlock('Organization memberships',orgs.map(id=>({country:id,note:state.catalog.byId.get(id).label})),'No organization membership is recorded for this nation in the selected evidence.')}<p class="relationship-source">Add an organization to compare its memberships with the nations on your canvas. A missing tie means no record in this corpus, not proof of no real-world connection.</p><a class="global-nation-link" href="sources.html">Sources and coverage ↗</a>`;
    }
    detail.querySelectorAll('[data-graph-nation]').forEach(b=>{if(b.dataset.graphNation.startsWith('organization:'))b.querySelector('span')?.replaceChildren(document.createTextNode(state.catalog.byId.get(b.dataset.graphNation)?.label||b.textContent));b.onclick=()=>addEntity(b.dataset.graphNation);});
  }
  function focusNation(id){setSelection(id);}
  function addEntity(id){if(!state.catalog.byId.has(id))return;const present=state.addedEntities.includes(id);if(!present)state.addedEntities.push(id);setSelection(id);$('#graph-add-status').textContent=present?'Already in your graph.':`Added ${state.catalog.byId.get(id).label}.`;}
  function expandNode(id){if(!state.addedEntities.includes(id))return;const incident=state.fullGraph.links.filter(e=>e.source===id||e.target===id).sort((a,b)=>Number(b.kind==='organization')-Number(a.kind==='organization')||b.years-a.years||a.source.localeCompare(b.source)||a.target.localeCompare(b.target));let count=0;for(const e of incident){const next=e.source===id?e.target:e.source;if(state.addedEntities.includes(next))continue;state.addedEntities.push(next);if(++count===4)break;}setSelection(id,false);$('#graph-add-status').textContent=count?`Added ${count} connected entities.`:'All recorded neighbors are already added under these filters.';}
  function renderSummary(){
    $('#global-graph-summary').innerHTML=`<div><span>Visible nodes</span><strong>${state.nodes.size}</strong></div><div><span>Drawn ties</span><strong>${state.links.length}</strong></div><div><span>Conflict evidence</span><strong>1946–${state.throughYear}</strong></div><div><span>Membership dates</span><strong>Source-specific snapshots</strong></div>`;
  }
  function renderRegister(){
    const selected=state.nodes.get(state.selected),ids=selected?[...(state.fullGraph.adjacency.get(selected.id)||[])]:state.addedEntities;
    const nodes=ids.map(id=>state.catalog.byId.get(id)).filter(Boolean).sort((a,b)=>a.entityKind.localeCompare(b.entityKind)||a.label.localeCompare(b.label));
    $('#relationship-register-title').textContent=selected?`${selected.label} · ${nodes.length} direct connections`:`${nodes.length} entities in your graph`;
    $('#relationship-register-list').innerHTML=nodes.map(n=>{const links=selected?state.fullGraph.links.filter(e=>(e.source===selected.id&&e.target===n.id)||(e.target===selected.id&&e.source===n.id)):[];const drawn=state.links.some(e=>(e.source===selected?.id&&e.target===n.id)||(e.target===selected?.id&&e.source===n.id));return `<div class="relationship-entry"><button type="button" data-register-node="${esc(n.id)}"><small>${esc(n.entityKind)}${state.addedEntities.includes(n.id)?(drawn?' · connected on canvas':' · added'):' · not added'}</small><strong>${esc(n.label)}</strong><span>${links.length?links.map(linkDescription).map(esc).join('<br>'):`${n.degree} unique recorded connections across the full selected corpus`}</span></button><button type="button" class="relationship-expand" data-expand-node="${esc(n.id)}" aria-label="Expand connections at ${esc(n.label)}">${state.addedEntities.includes(n.id)?'Inspect entity':'Add to graph'}</button></div>`;}).join('')||'<p class="boundary-note">No recorded ties under these filters. Try all recorded ties and memberships.</p>';
    $('#relationship-register-list').querySelectorAll('[data-expand-node]').forEach(b=>b.onclick=()=>addEntity(b.dataset.expandNode));
    $('#relationship-register-list').querySelectorAll('[data-register-node]').forEach(b=>b.onclick=()=>addEntity(b.dataset.registerNode));
  }

  function forceLayout(model,spread=1){
    const nodes=model.nodes,byId=new Map(nodes.map(node=>[node.id,node])),random=seededRandom(`${state.topology}|${nodes.map(node=>node.id).join('|')}`),centerId=state.selected&&byId.has(state.selected)?state.selected:'',ordered=[...nodes].sort((a,b)=>b.degree-a.degree||a.label.localeCompare(b.label)),allies=selectedAllies(),opponents=selectedOpponents(),firstYear=new Map(nodes.map(node=>[node.id,2025]));
    model.links.forEach(link=>{if(Number.isFinite(link.firstYear)){firstYear.set(link.source,Math.min(firstYear.get(link.source),link.firstYear));firstYear.set(link.target,Math.min(firstYear.get(link.target),link.firstYear));}});
    const place=(node,index,total)=>{
      if(node.id===centerId)return {x:600,y:390,z:0};const angle=index*2.3999632297,unit=(index+.5)/Math.max(1,total),sphereY=1-2*unit,sphereRadius=Math.sqrt(Math.max(0,1-sphereY*sphereY)),radius=245+Math.min(125,Math.sqrt(total)*8);
      if(state.topology==='coalitions'){const group=node.entityKind==='organization'?0:allies.has(node.id)?1:opponents.has(node.id)?2:3,groupAngle=group*Math.PI/2;return {x:600+Math.cos(groupAngle)*220+Math.cos(angle)*75,y:390+Math.sin(angle)*95,z:Math.sin(groupAngle)*220+Math.sin(angle*1.7)*75};}
      if(state.topology==='barabasi'){const rank=ordered.indexOf(node),rad=62+Math.sqrt(rank+1)*38;return {x:600+Math.cos(angle)*rad,y:390+(node.degree-Math.sqrt(node.degree))*8-90,z:Math.sin(angle)*rad};}
      if(state.topology==='erdos-renyi')return {x:600+(random()-.5)*780,y:390+(random()-.5)*560,z:(random()-.5)*620};
      if(state.topology==='watts-strogatz'){const ringAngle=index/Math.max(1,total)*Math.PI*2,rad=285+(index%3-1)*18;return {x:600+Math.cos(ringAngle)*rad,y:390+(index%5-2)*28,z:Math.sin(ringAngle)*rad};}
      if(state.topology==='radial'){const rank=ordered.indexOf(node),ring=1+Math.floor(Math.sqrt(rank)/3),members=ring*8,slot=rank%members,ringAngle=slot/members*Math.PI*2;return {x:600+Math.cos(ringAngle)*ring*88,y:390+(slot%3-1)*22,z:Math.sin(ringAngle)*ring*88};}
      if(state.topology==='lattice'){const side=Math.ceil(Math.cbrt(total)),x=index%side,y=Math.floor(index/side)%side,z=Math.floor(index/(side*side));return {x:600+(x-(side-1)/2)*82,y:390+(y-(side-1)/2)*82,z:(z-(side-1)/2)*82};}
      if(state.topology==='prisoner'){const side=opponents.has(node.id)?1:allies.has(node.id)?-1:index%2?1:-1;return {x:600+side*(170+random()*100),y:390+Math.sin(angle)*210,z:side*95+Math.cos(angle)*125};}
      if(state.topology==='third-party'){const ranked=ordered.indexOf(node),rad=65+ranked*7;return {x:600+Math.cos(angle)*rad,y:390+(node.degree-Math.sqrt(node.degree))*8-95,z:Math.sin(angle)*rad};}
      if(state.topology==='pirates'){const rank=ordered.indexOf(node),level=Math.floor(Math.sqrt(rank));return {x:600+Math.cos(angle)*(65+level*32),y:210+level*54,z:Math.sin(angle)*(65+level*32)};}
      if(state.topology==='temporal'){const year=firstYear.get(node),progress=(year-1946)/(2025-1946);return {x:160+progress*880,y:390+Math.sin(angle)*190,z:Math.cos(angle)*210};}
      return {x:600+Math.cos(angle)*sphereRadius*radius,y:390+sphereY*radius*.72,z:Math.sin(angle)*sphereRadius*radius*spread};
    };
    ordered.forEach((node,index)=>{const point=place(node,index,ordered.length);node.x=point.x;node.y=point.y;node.z=point.z;node.homeX=point.x;node.homeY=point.y;node.homeZ=point.z;node.vx=node.vy=node.vz=0;node.topLabel=index<Math.min(16,nodes.length)||node.id===centerId;});
    for(let step=0;step<170;step++){
      const cooling=1-step/170;
      for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){
        const a=nodes[i],b=nodes[j],dx=a.x-b.x||.01,dy=a.y-b.y||.01,dz=a.z-b.z||.01,d=Math.max(1,Math.hypot(dx,dy,dz)),minimum=nodeRadius(a)+nodeRadius(b)+14,f=(7200/(Math.max(12,d)**2)+(d<minimum?(minimum-d)*.16:0))*cooling,fx=dx/d*f,fy=dy/d*f,fz=dz/d*f;a.vx+=fx;a.vy+=fy;a.vz+=fz;b.vx-=fx;b.vy-=fy;b.vz-=fz;
      }
      model.links.forEach(link=>{const a=byId.get(link.source),b=byId.get(link.target),dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,d=Math.max(8,Math.hypot(dx,dy,dz)),desired=(link.kind==='organization'?95:link.kind==='conflict'?118:145)+Math.min(80,link.years*2),f=(d-desired)*.012*cooling,fx=dx/d*f,fy=dy/d*f,fz=dz/d*f;a.vx+=fx;a.vy+=fy;a.vz+=fz;b.vx-=fx;b.vy-=fy;b.vz-=fz;});
      nodes.forEach(node=>{const anchor=node.id===centerId ? .16 : state.topology==='equilibrium' ? .025 : .085;node.vx+=(node.homeX-node.x)*anchor;node.vy+=(node.homeY-node.y)*anchor;node.vz+=(node.homeZ-node.z)*anchor;node.vx*=.82;node.vy*=.82;node.vz*=.82;node.x+=node.vx;node.y+=node.vy;node.z+=node.vz;});
    }
    const max=Math.max(1,...nodes.map(node=>Math.hypot(node.x-600,(node.y-390)*1.1,node.z*.45)));nodes.forEach(node=>{node.x=600+(node.x-600)*Math.min(1,520/max);node.y=390+(node.y-390)*Math.min(1,330/max);node.z*=Math.min(1,520/max);});
    return byId;
  }

  function connectionDepths(start,maxDepth=3){
    const depths=new Map([[start,0]]),queue=[start];while(queue.length){const current=queue.shift(),depth=depths.get(current);if(depth>=maxDepth)continue;(state.adjacency.get(current)||[]).forEach(next=>{if(depths.has(next))return;depths.set(next,depth+1);queue.push(next);});}depths.delete(start);return depths;
  }

  function renderSVG(model){
    const container=$('#global-graph'),ns='http://www.w3.org/2000/svg',byId=forceLayout(model);container.innerHTML='';
    const svg=document.createElementNS(ns,'svg');svg.classList.add('global-graph-svg');svg.setAttribute('viewBox','0 0 1200 780');svg.setAttribute('role','group');svg.setAttribute('aria-describedby','graph-reading');svg.setAttribute('aria-label',`Interactive force-directed ${relationshipLabel()} graph`);
    const viewport=document.createElementNS(ns,'g'),edgeLayer=document.createElementNS(ns,'g'),nodeLayer=document.createElementNS(ns,'g');viewport.append(edgeLayer,nodeLayer);svg.append(viewport);container.append(svg);
    const incident=new Map(model.nodes.map(node=>[node.id,[]]));
    const edgeElements=model.links.map(link=>{const line=document.createElementNS(ns,'line'),source=byId.get(link.source),target=byId.get(link.target);line.setAttribute('x1',source.x);line.setAttribute('y1',source.y);line.setAttribute('x2',target.x);line.setAttribute('y2',target.y);line.setAttribute('stroke-width',link.kind==='organization'?2.2:link.kind==='conflict'?1.7:.85+Math.log2(1+link.years)*.3);const title=document.createElementNS(ns,'title');title.textContent=`${state.nodes.get(link.source).label} ↔ ${state.nodes.get(link.target).label}: ${linkDescription(link)}`;line.append(title);edgeLayer.append(line);const item={link,line};incident.get(link.source).push(item);incident.get(link.target).push(item);return item;});
    const nodeElements=new Map();
    model.nodes.forEach(node=>{const group=document.createElementNS(ns,'g'),title=document.createElementNS(ns,'title'),label=document.createElementNS(ns,'text'),radius=nodeRadius(node),ellipse=document.createElementNS(ns,'ellipse');group.classList.add('global-graph-node');group.setAttribute('tabindex','0');group.setAttribute('role','button');group.setAttribute('aria-label',`Explore ${node.label}`);group.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();focusNation(node.id);}});group.dataset.nodeId=node.id;group.dataset.nodeKind=node.entityKind||'nation';group.setAttribute('transform',`translate(${node.x} ${node.y})`);title.textContent=`${node.label} · ${node.entityKind||'nation'} · ${node.degree} displayed connections`;ellipse.setAttribute('rx',node.entityKind==='conflict'?radius:radius*1.25);ellipse.setAttribute('ry',node.entityKind==='conflict'?radius:radius*.78);if(node.entityKind==='organization')ellipse.setAttribute('stroke-dasharray','3 2');group.append(ellipse);const shapes=[ellipse];group.append(title);label.textContent=node.label;label.setAttribute('y',-(radius+5));label.hidden=!node.topLabel;group.append(label);nodeLayer.append(group);nodeElements.set(node.id,{group,shapes,label,node});});
    const scene={svg,viewport,byId,edgeElements,nodeElements,zoom:.92,panX:0,panY:0,yaw:-.18,pitch:.1,drag:null,moved:false,suppressClick:false,animation:null,momentumFrame:null};
    scene.transform=()=>viewport.setAttribute('transform',`translate(${scene.panX} ${scene.panY}) scale(${scene.zoom})`);
    scene.project=node=>{const x=node.x-600,y=node.y-390,z=node.z||0,cy=Math.cos(scene.yaw),sy=Math.sin(scene.yaw),cp=Math.cos(scene.pitch),sp=Math.sin(scene.pitch),x1=x*cy+z*sy,z1=-x*sy+z*cy,y1=y*cp-z1*sp,z2=y*sp+z1*cp,perspective=900/(900+z2);return {x:600+x1*perspective,y:390+y1*perspective,z:z2,scale:Math.max(.62,Math.min(1.45,perspective))};};
    scene.draw=()=>{const projected=new Map(model.nodes.map(node=>[node.id,scene.project(node)]));edgeElements.forEach(({link,line})=>{const source=projected.get(link.source),target=projected.get(link.target);line.setAttribute('x1',source.x);line.setAttribute('y1',source.y);line.setAttribute('x2',target.x);line.setAttribute('y2',target.y);});[...model.nodes].sort((a,b)=>a.renderRank-b.renderRank||projected.get(a.id).z-projected.get(b.id).z).forEach(node=>{const point=projected.get(node.id),parts=nodeElements.get(node.id);parts.group.setAttribute('transform',`translate(${point.x} ${point.y}) scale(${point.scale})`);nodeLayer.append(parts.group);});};
    scene.update=()=>{scene.draw();const allies=selectedAllies(),opponents=selectedOpponents(),bridges=selectedBridges();edgeElements.forEach(({link,line})=>{const color=linkColor(link);line.setAttribute('stroke',color);line.setAttribute('opacity',state.selected?'.7':'.3');line.setAttribute('stroke-dasharray',link.kind==='opposing'?'7 4':link.kind==='organization'?'2 3':'none');});nodeElements.forEach(({group,shapes,label,node},id)=>{const color=nodeColor(node),active=true;shapes.forEach((shape,index)=>{shape.setAttribute('fill',index===0?color:(node.entityKind==='organization'?color:index===1?'#555b3d':'#a49a55'));shape.setAttribute('stroke',palette('--ink'));shape.setAttribute('stroke-width',id===state.selected?'2.5':'.8');});group.setAttribute('opacity',active?'1':'.14');label.style.display=model.nodes.length<=40||node.topLabel||node.entityKind==='organization'?'':'none';});};
    scene.focus=id=>{const node=byId.get(id);if(!node)return;const projected=scene.project(node);scene.zoom=1.35;scene.panX=600-projected.x*scene.zoom;scene.panY=390-projected.y*scene.zoom;scene.transform();};
    scene.fit=()=>{scene.zoom=.92;scene.panX=0;scene.panY=0;scene.yaw=0;scene.pitch=0;scene.transform();scene.draw();};
    scene.optimize=()=>{cancelAnimationFrame(scene.animation);const starts=new Map(model.nodes.map(node=>[node.id,{x:node.x,y:node.y,z:node.z}]));const targetModel={nodes:model.nodes.map(node=>({...node})),links:model.links};const targetById=forceLayout(targetModel,1.25),started=performance.now();scene.zoom=.86;scene.panX=0;scene.panY=0;const tick=timestamp=>{const progress=matchMedia('(prefers-reduced-motion: reduce)').matches?1:Math.min(1,(timestamp-started)/1000),eased=1-Math.pow(1-progress,3);model.nodes.forEach(node=>{const from=starts.get(node.id),to=targetById.get(node.id);node.x=from.x+(to.x-from.x)*eased;node.y=from.y+(to.y-from.y)*eased;node.z=from.z+(to.z-from.z)*eased;});scene.transform();scene.draw();if(progress<1)scene.animation=requestAnimationFrame(tick);else scene.update();};scene.animation=requestAnimationFrame(tick);};
    scene.startMomentum=(node,vx,vy)=>{cancelAnimationFrame(scene.momentumFrame);let speed=Math.hypot(vx,vy);const depths=connectionDepths(node.id);const tick=()=>{if(speed<.15)return;node.x+=vx;node.y+=vy;depths.forEach((depth,id)=>{const other=byId.get(id),factor=[0,.22,.07,.018][depth]||0;if(other){other.x+=vx*factor;other.y+=vy*factor;}});vx*=.9;vy*=.9;speed=Math.hypot(vx,vy);scene.draw();scene.momentumFrame=requestAnimationFrame(tick);};scene.momentumFrame=requestAnimationFrame(tick);};
    const point=event=>{const value=svg.createSVGPoint();value.x=event.clientX;value.y=event.clientY;return value.matrixTransform(viewport.getScreenCTM().inverse());};
    svg.addEventListener('pointerdown',event=>{cancelAnimationFrame(scene.animation);const group=event.target.closest?.('[data-node-id]'),node=group?byId.get(group.dataset.nodeId):null;scene.drag={node,x:event.clientX,y:event.clientY,vx:0,vy:0,mode:!node?'rotate':'node'};scene.moved=false;svg.setPointerCapture(event.pointerId);});
    svg.addEventListener('pointermove',event=>{if(!scene.drag)return;const dx=event.clientX-scene.drag.x,dy=event.clientY-scene.drag.y;if(Math.abs(dx)+Math.abs(dy)>2)scene.moved=true;if(scene.drag.mode==='node'){const mx=dx/scene.zoom,my=dy/scene.zoom;scene.drag.node.x+=mx;scene.drag.node.y+=my;connectionDepths(scene.drag.node.id).forEach((depth,id)=>{const other=byId.get(id),factor=[0,.34,.12,.035][depth]||0;if(other){other.x+=mx*factor;other.y+=my*factor;}});scene.drag.vx=mx;scene.drag.vy=my;}else{scene.yaw+=dx*.007;scene.pitch=Math.max(-1.15,Math.min(1.15,scene.pitch+dy*.006));}scene.drag.x=event.clientX;scene.drag.y=event.clientY;scene.draw();});
    svg.addEventListener('pointerup',event=>{if(!scene.drag)return;const drag=scene.drag,id=drag.node?.id,moved=scene.moved;scene.drag=null;scene.suppressClick=moved;svg.releasePointerCapture(event.pointerId);if(drag.node&&moved&&!matchMedia('(prefers-reduced-motion: reduce)').matches)scene.startMomentum(drag.node,drag.vx,drag.vy);if(!moved){if(id)focusNation(id);}});
    svg.addEventListener('click',event=>{if(scene.suppressClick){scene.suppressClick=false;return;}});
    svg.addEventListener('wheel',event=>{event.preventDefault();scene.zoom=Math.max(.55,Math.min(3,scene.zoom*Math.exp(-event.deltaY*.001)));scene.transform();},{passive:false});
    state.svgScene=scene;scene.update();scene.fit();
  }

  function renderMatrix(model){
    const container=$('#global-graph'),nodes=[...model.nodes].filter(node=>node.degree).sort((a,b)=>b.degree-a.degree||a.label.localeCompare(b.label)).slice(0,80),byPair=new Map(model.links.map(link=>[[link.source,link.target].sort().join('\u0000'),link])),heading=selectedOrganizations().length?'Node':'State';
    container.innerHTML=`<div class="global-graph-matrix"><table><thead><tr><th>${heading}</th>${nodes.map(node=>`<th title="${esc(node.label)}">${esc(node.label.slice(0,3))}</th>`).join('')}</tr></thead><tbody>${nodes.map(row=>`<tr><th>${esc(row.label)}</th>${nodes.map(column=>{const link=byPair.get([row.id,column.id].sort().join('\u0000')),selected=state.selected&&(row.id===state.selected||column.id===state.selected),strength=link?(link.kind==='organization'?1:link.kind==='synthetic'?.7:Math.min(1,link.years/30)):0;return `<td class="${selected?'is-selected':''}" ${link?`data-years="${link.years}" style="--cell-strength:${strength}" data-source="${esc(row.id)}" data-target="${esc(column.id)}" title="${esc(row.label)} · ${esc(column.label)} · ${esc(linkDescription(link))}`:''}></td>`;}).join('')}</tr>`).join('')}</tbody></table></div>`;
    container.querySelectorAll('[data-source]').forEach(cell=>cell.addEventListener('click',()=>focusNation(cell.dataset.source)));
  }

  function renderTimeline(model){
    const container=$('#global-graph'),links=[...model.links].filter(link=>Number.isFinite(link.firstYear)).sort((a,b)=>b.years-a.years||a.firstYear-b.firstYear).slice(0,70),left=250,right=30,top=30,row=24,width=1150,height=top+links.length*row+45,x=year=>left+(year-1946)/(2025-1946)*(width-left-right);
    if(!links.length){container.innerHTML='<p class="boundary-note">This relationship selection has no historical interval. Choose the Network or Adjacency matrix view.</p>';return;}
    container.innerHTML=`<div class="global-graph-timeline"><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Timeline of recorded nation ties"><line class="axis" x1="${left}" x2="${width-right}" y1="${top-10}" y2="${top-10}"></line><text x="${left}" y="${top-17}">1946</text><text x="${width-right-30}" y="${top-17}">2025</text>${links.map((link,index)=>{const selected=state.selected&&(link.source===state.selected||link.target===state.selected);return `<g data-source="${esc(link.source)}" data-target="${esc(link.target)}"><text x="${left-10}" y="${top+index*row+9}" text-anchor="end">${esc(link.source)} · ${esc(link.target)}</text><rect class="bar ${selected?'selected':''}" x="${x(link.firstYear)}" y="${top+index*row}" width="${Math.max(3,x(link.lastYear)-x(link.firstYear))}" height="14" rx="3"><title>${esc(link.source)} · ${esc(link.target)} · ${esc(linkDescription(link))}</title></rect></g>`;}).join('')}</svg></div>`;
    container.querySelectorAll('[data-source]').forEach(item=>item.addEventListener('click',()=>focusNation(item.dataset.source)));
  }

  function renderCurrentView(model){
    state.svgScene=null;
    if(!model.nodes.length){$('#global-graph').innerHTML='<div class="relationship-empty"><h2>Your graph starts here</h2><p>Add an entity above. Then add another to reveal any sourced connections between them.</p></div>';return;}if(state.view==='matrix')renderMatrix(model);else if(state.view==='timeline')renderTimeline(model);else renderSVG(model);
  }

  function render(){
    const model=buildModel();state.model=model;updatePageDescription();renderCurrentView(model);renderInspector();renderRegister();renderSummary();
  }

  function graphDataGraphML(){
    const model=state.model;if(!model)return '';
    const key=(id,target,name,type)=>`<key id="${id}" for="${target}" attr.name="${name}" attr.type="${type}"/>`;
    const value=(id,v)=>v===undefined||v===null||v===''?'':`<data key="${id}">${esc(v)}</data>`;
    const lines=['<?xml version="1.0" encoding="UTF-8"?>','<graphml xmlns="http://graphml.graphdrawing.org/xmlns">',key('label','node','label','string'),key('kind','node','kind','string'),key('degree','node','degree','int'),key('relation','edge','relation','string'),'<graph id="global-relationship-graph" edgedefault="undirected">',value('label',`War Maps · ${relationshipLabel()}`),value('kind',`${model.nodes.length} nodes · ${model.links.length} edges`)];
    model.nodes.forEach((node,index)=>lines.push(`<node id="n${index}">`,value('label',node.label),value('kind',node.entityKind||'nation'),value('degree',node.degree),'</node>'));
    const ids=new Map(model.nodes.map((node,index)=>[node.id,`n${index}`]));model.links.forEach((link,index)=>lines.push(`<edge id="e${index}" source="${ids.get(link.source)}" target="${ids.get(link.target)}">`,value('relation',linkDescription(link)),'</edge>'));lines.push('</graph>','</graphml>');return `${lines.join('\n')}\n`;
  }

  function viewGraphData(){
    const text=graphDataGraphML(),filename='war-maps-global-graph.graphml',url=URL.createObjectURL(new Blob([text],{type:'application/xml;charset=utf-8'})),viewer=window.open('','_blank');
    if(!viewer){const link=document.createElement('a');link.href=url;link.download=filename;link.click();return;}
    viewer.document.write(`<title>Global network data</title><style>body{margin:0;background:#0b0e0c;color:#e7dfbd;font:14px monospace}header{padding:14px;border-bottom:1px solid #555}pre{padding:18px;white-space:pre-wrap}a{color:#ff8a1f}</style><header><strong>${filename}</strong> · <a id="download">Download GraphML</a></header><pre id="graphml"></pre>`);viewer.document.close();viewer.document.getElementById('download').href=url;viewer.document.getElementById('download').download=filename;viewer.document.getElementById('graphml').textContent=text;viewer.opener=null;
  }

  function entityKind(n){if(n.entityKind==='nation')return 'nation';return ['intergovernmental_forum','supranational_union'].includes(n.organization.entity_kind)?'group':'organization';}
  function searchMatches(){const needle=$('#graph-search').value.trim().toLowerCase(),type=$('#graph-entity-type').value,aliases={usa:'United States of America',us:'United States of America',uk:'United Kingdom',un:'organization:un',nato:'organization:nato',eu:'organization:eu',brics:'organization:brics',asean:'organization:asean'};return [...state.catalog.byId.values()].filter(n=>(type==='all'||entityKind(n)===type)&&(n.label.toLowerCase().includes(needle)||n.id===aliases[needle]||n.id.toLowerCase()===needle)).sort((a,b)=>Number(b.id===aliases[needle])-Number(a.id===aliases[needle])||a.label.localeCompare(b.label));}
  function clearSearch(){$('#graph-search-results').innerHTML='';}
  function showMatches(){const matches=searchMatches();$('#graph-search-results').innerHTML=matches.slice(0,8).map(n=>`<button type="button" data-search-entity="${esc(n.id)}">${state.addedEntities.includes(n.id)?'✓ Added':'＋ Add'} ${esc(n.label)} <small>· ${entityKind(n)}</small></button>`).join('')+(matches.length>8?'<small>Keep typing to narrow the results.</small>':matches.length?'':'<p>No matching entity in this source corpus.</p>');$('#graph-search-results').querySelectorAll('[data-search-entity]').forEach(b=>b.onclick=()=>{addEntity(b.dataset.searchEntity);showMatches();});}
  $('#graph-search').addEventListener('input',showMatches);$('#graph-entity-type').onchange=showMatches;
  $('#graph-search-form').onsubmit=event=>{event.preventDefault();const matches=searchMatches(),needle=$('#graph-search').value.trim().toLowerCase(),exact=matches.find(n=>n.label.toLowerCase()===needle||n.id.split(':').pop().toLowerCase()===needle);if(exact||matches.length===1){addEntity((exact||matches[0]).id);showMatches();}else showMatches();};
  $('#graph-budget').onchange=e=>{state.connectionBudget=e.target.value==='all'?Infinity:Number(e.target.value);state.expansions={};render();};
  $('#graph-expand').onclick=()=>expandNode(state.selected);
  $('#graph-collapse').onclick=()=>{state.addedEntities=state.selected?[state.selected]:[];pathHistory.splice(0);setSelection(state.selected,false);};
  $('#graph-back').onclick=()=>{if(pathHistory.length)setSelection(pathHistory.pop(),false);clearSearch();};
  $('#graph-min-years').addEventListener('change',event=>{state.minYears=Number(event.target.value);render();});
  $('#graph-view').addEventListener('change',event=>{state.view=event.target.value;render();});
  $('#graph-relationship').addEventListener('change',event=>{state.relationship=event.target.value;if(state.selected.startsWith('organization:')&&!['combined','organization'].includes(state.relationship))setSelection('');else render();});
  $('#graph-topology').addEventListener('change',event=>{state.topology=event.target.value;const selected=state.selected;render();if(selected)state.svgScene?.focus(selected);});
  $('#graph-through-year').addEventListener('input',event=>{$('#graph-year-value').textContent=event.target.value;state.throughYear=Number(event.target.value);render();});
  $('#graph-reset').addEventListener('click',()=>{state.relationship='combined';$('#graph-relationship').value='combined';state.view='network';$('#graph-view').value='network';state.addedEntities=[];pathHistory.splice(0);setSelection('',false);$('#graph-add-status').textContent='Graph cleared.';$('#graph-search').value='';clearSearch();state.svgScene?.fit();});
  $('#graph-optimize').addEventListener('click',()=>state.svgScene?.optimize());
  $('#graph-browser').addEventListener('click',()=>{const url=new URL('network-3d.html',location.href),hub=[...state.nodes.values()].sort(nodePriority)[0]?.id||'',selected=state.selected||hub,node=selected.startsWith('organization:')||selected.startsWith('conflict:')?selected:`nation:${selected}`;url.searchParams.set('source','graph');url.searchParams.set('node',node);url.searchParams.set('topology',state.topology);url.searchParams.set('through',String(state.throughYear));url.searchParams.set('minYears',String(state.minYears));url.searchParams.set('relationship',state.relationship);if(state.organizations.length)url.searchParams.set('organizations',state.organizations.join(','));if(state.includeUngrouped)url.searchParams.set('includeUngrouped','1');location.href=url;});
  $('#graph-data').addEventListener('click',viewGraphData);
  $('#graph-help').addEventListener('click',()=>$('#graph-help-dialog').showModal());
  $('#graph-fit').addEventListener('click',()=>state.svgScene?.fit());
  document.addEventListener('keydown',event=>{if(event.key.toLowerCase()!=='o'||event.metaKey||event.ctrlKey||event.altKey||/^(INPUT|SELECT|TEXTAREA)$/.test(event.target.tagName)||event.target.isContentEditable)return;event.preventDefault();state.svgScene?.optimize();});
  $('#theme-toggle').addEventListener('click',()=>{const theme=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=theme;try{localStorage.setItem('war-maps-theme',theme);}catch(error){}render();});
  const params=new URLSearchParams(location.search),initialNode=params.get('node')||'',initialNation=initialNode.startsWith('nation:')?initialNode.slice(7):initialNode;
  const known=nativeRelationships.graph().byId;state.addedEntities=[...new Set(params.getAll('entities').filter(id=>known.has(id)))];
  if(known.has(initialNation)){if(!state.addedEntities.includes(initialNation))state.addedEntities.push(initialNation);state.selected=initialNation;}
  $('#graph-through-year').max=nativeRelationships.end;$('#graph-through-year').value=state.throughYear;$('#graph-year-value').textContent=state.throughYear;
  render();
})();
