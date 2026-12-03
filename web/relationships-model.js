/* Native War Maps records in, typed relationship graph out. No inferred alliances. */
(function(root){'use strict';
function create(data){
 const nations=new Map(data.nations.map(p=>[p.country,p]));
 const organizations=(data.organizations||[]).filter(o=>o.member_count>0);
 const end=Math.max(2025,...(data.conflict_years||[]).map(r=>Number(r.year)),...(data.events||[]).map(r=>Number(String(r.date_start).slice(0,4))||0));
 const cache=new Map();
 function graph(through=end,minYears=1,evidence='combined'){
  const key=[through,minYears,evidence].join('|');if(cache.has(key))return cache.get(key);
  const pairs=new Map();
  function add(a,b,kind,year,conflict){if(a===b||!nations.has(a)||!nations.has(b)||year>through)return;const ids=[a,b].sort(),key=[kind,...ids].join('\0');let edge=pairs.get(key);if(!edge){edge={source:ids[0],target:ids[1],kind,yearSet:new Set(),conflictIds:new Set()};pairs.set(key,edge);}edge.yearSet.add(year);if(conflict)edge.conflictIds.add(conflict);}
  function row(r,year){const a=[...new Set(r.side_a_states||[])],b=[...new Set(r.side_b_states||[])];for(const side of [a,b])for(let i=0;i<side.length;i++)for(let j=i+1;j<side.length;j++)add(side[i],side[j],'observed',year,r.conflict_id);for(const x of a)for(const y of b)add(x,y,'opposing',year,r.conflict_id);}
  (data.conflict_years||[]).forEach(r=>row(r,Number(r.year)));
  (data.events||[]).filter(r=>r.conflict_id).forEach(r=>row(r,Number(String(r.date_start).slice(0,4))));
  let links=[...pairs.values()].filter(e=>e.yearSet.size>=minYears).map(e=>({...e,years:e.yearSet.size,firstYear:Math.min(...e.yearSet),lastYear:Math.max(...e.yearSet),conflictIds:[...e.conflictIds],yearSet:undefined}));
  if(evidence==='organization')links=[];else if(evidence==='observed')links=links.filter(e=>e.kind==='observed');else if(evidence==='opposing')links=links.filter(e=>e.kind==='opposing');
  const nodes=[...nations.values()].map(profile=>({id:profile.country,label:profile.country,profile,entityKind:'nation',degree:0,weightedDegree:0}));
  if(['combined','organization'].includes(evidence))organizations.forEach(o=>{const id='organization:'+o.id;nodes.push({id,label:o.name,organization:o,entityKind:'organization',degree:0,weightedDegree:0});o.members.filter(n=>nations.has(n)).forEach(n=>links.push({source:id,target:n,kind:'organization',years:0,organizations:[o.name],asOf:o.as_of,sourceId:o.source_id}));});
  const byId=new Map(nodes.map(n=>[n.id,n]));const adjacency=new Map(nodes.map(n=>[n.id,new Set()]));links.forEach(e=>{for(const [a,b] of [[e.source,e.target],[e.target,e.source]]){adjacency.get(a).add(b);byId.get(a).weightedDegree+=e.years;}});nodes.forEach(n=>n.degree=adjacency.get(n.id).size);
  const result={nodes,links,byId,adjacency};cache.set(key,result);return result;
 }
 function view(options={}){
  const all=graph(options.throughYear??end,options.minYears||1,options.relationship||'combined'),selected=all.byId.get(options.selected),budget=Number(options.connectionBudget??4),limit=options.limit||40;
  const rank=(a,b)=>b.degree-a.degree||a.label.localeCompare(b.label);
  if(!Number.isFinite(budget)){
   const ids=new Set(selected?[selected.id,...all.adjacency.get(selected.id)]:all.nodes.filter(n=>n.degree).sort(rank).slice(0,72).map(n=>n.id));
   const nodes=all.nodes.filter(n=>ids.has(n.id)),links=all.links.filter(e=>ids.has(e.source)&&ids.has(e.target)&&(!selected||e.source===selected.id||e.target===selected.id));
   return {nodes:nodes.map(n=>({...n})),links:links.map(e=>({...e})),all,omitted:all.nodes.filter(n=>n.degree).length-nodes.length,directTotal:selected?all.adjacency.get(selected.id).size:0};
  }
  const expansion=options.expansions||{},cap=id=>Math.max(1,budget)+(Number(expansion[id])||0),incident=new Map(all.nodes.map(n=>[n.id,[]]));
  all.links.forEach(e=>{incident.get(e.source).push(e);incident.get(e.target).push(e);});
  const other=(e,id)=>e.source===id?e.target:e.source;
  // Prefer explicit memberships, then repeated observed years, then structural reach.
  incident.forEach((edges,id)=>edges.sort((a,b)=>Number(b.kind==='organization')-Number(a.kind==='organization')||b.years-a.years||rank(all.byId.get(other(a,id)),all.byId.get(other(b,id)))||a.kind.localeCompare(b.kind)));
  const roots=selected?[selected]:all.nodes.filter(n=>n.entityKind==='organization').sort(rank);
  if(!roots.length)roots.push(...all.nodes.filter(n=>n.degree).sort(rank).slice(0,5));
  const ids=new Set(roots.map(n=>n.id)),degree=new Map(),links=[],used=new Set(),queue=roots.map(n=>[n.id,0]);
  function accept(edge){const key=[edge.kind,...[edge.source,edge.target].sort()].join('\0');if(used.has(key))return false;if((degree.get(edge.source)||0)>=cap(edge.source)||(degree.get(edge.target)||0)>=cap(edge.target))return false;used.add(key);links.push(edge);for(const id of [edge.source,edge.target])degree.set(id,(degree.get(id)||0)+1);return true;}
  const pin=all.byId.get(options.pinnedNode);
  if(pin&&expansion[pin.id]){
   if(selected){const edge=(incident.get(selected.id)||[]).find(e=>other(e,selected.id)===pin.id);if(edge&&accept(edge)){ids.add(pin.id);queue.unshift([pin.id,1]);}}
   else{ids.add(pin.id);queue.unshift([pin.id,0]);}
  }
  while(queue.length){const [id,depth]=queue.shift();if(depth>=2&&!expansion[id])continue;
   for(const edge of incident.get(id)||[]){const next=other(edge,id);if(!ids.has(next)&&ids.size>=limit+Math.min(32,Object.values(expansion).reduce((a,b)=>a+Number(b),0)))continue;
    if(accept(edge)&&!ids.has(next)){ids.add(next);queue.push([next,depth+1]);}
   }
  }
  // Real cross-links keep branches connected; no synthetic shortcut replaces a hidden tie.
  all.links.filter(e=>ids.has(e.source)&&ids.has(e.target)).sort((a,b)=>b.years-a.years||a.source.localeCompare(b.source)||a.target.localeCompare(b.target)).forEach(accept);
  const nodes=all.nodes.filter(n=>ids.has(n.id));return {nodes:nodes.map(n=>({...n})),links:links.map(e=>({...e})),all,omitted:Math.max(0,all.nodes.filter(n=>n.degree).length-nodes.length),directTotal:selected?all.adjacency.get(selected.id).size:0};
 }
 function workspace(options={}){
  const catalog=graph(options.throughYear??end,options.minYears||1,'combined'),all=graph(options.throughYear??end,options.minYears||1,options.relationship||'combined');
  const ids=new Set((options.addedEntities||[]).filter(id=>catalog.byId.has(id)));
  const eligible=all.links.filter(e=>ids.has(e.source)&&ids.has(e.target)).sort((a,b)=>b.years-a.years||a.kind.localeCompare(b.kind)||a.source.localeCompare(b.source)||a.target.localeCompare(b.target));
  const budget=options.connectionBudget??4,degree=new Map(),links=[];
  for(const edge of eligible){if((degree.get(edge.source)||0)>=budget||(degree.get(edge.target)||0)>=budget)continue;links.push({...edge});for(const id of [edge.source,edge.target])degree.set(id,(degree.get(id)||0)+1);}
  return {nodes:[...ids].map(id=>({...catalog.byId.get(id)})),links,all,catalog,omitted:eligible.length-links.length,eligibleCount:eligible.length};
 }
 return {graph,view,workspace,end,nations,organizations};
}
if(typeof module==='object'&&module.exports)module.exports={create};else root.WarRelationships={create};
})(typeof window==='undefined'?globalThis:window);
