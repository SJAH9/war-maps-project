const assert=require('node:assert/strict');
const path=require('node:path'),root=path.resolve(__dirname,'..');
const {create}=require(path.join(root,'web/relationships-model.js'));
const nations=['A','B','C','Isolated'].map(country=>({country}));
const rows=[2000,2002,2002].map(year=>({year,side_a_states:['A','B'],side_b_states:['C'],conflict_id:'war'}));
const m=create({nations,conflict_years:rows,events:[],organizations:[{id:'group',name:'Group',member_count:3,members:['A','B','C'],as_of:'2026-01-01'},{id:'wef',member_count:0,members:[],entity_nations:['A']}]});
let g=m.graph(2002,1);assert.equal(g.links.find(e=>e.kind==='observed').years,2);assert.equal(g.links.filter(e=>e.kind==='opposing').length,2);assert(!g.byId.has('organization:wef'));
assert.equal(m.graph(2001,1).links.find(e=>e.kind==='observed').years,1);assert.equal(m.graph(2002,3).links.filter(e=>e.kind!=='organization').length,0);assert.equal(m.graph(2002,3).links.filter(e=>e.kind==='organization').length,3);
let v=m.view({selected:'A',connectionBudget:Infinity});assert.equal(v.nodes.length,4);assert(v.links.every(e=>e.source==='A'||e.target==='A'));assert.equal(m.view({selected:'Isolated'}).nodes.length,1);assert.equal(m.view({selected:'organization:group'}).nodes.length,4);assert.equal(m.graph(2002,1,'opposing').links.length,2);
const fs=require('fs'),vm=require('vm'),sandbox={window:{}};vm.runInNewContext(fs.readFileSync(path.join(root,'outputs/web/data.js'),'utf8'),sandbox);const actual=create(sandbox.window.WAR_MAPS_DATA),j=actual.view({selected:'Japan'});assert(j.nodes.some(n=>n.id==='organization:un'));assert.equal(actual.view({selected:'organization:un',connectionBudget:Infinity}).nodes.length,178);assert(actual.view().nodes.length<=72);
console.log('PASS exact observed years; duplicate records; opposing ties; historical filter; typed memberships; full neighborhoods; isolated nation; actual Japan/UN; overview limit.');

function degree(v){const d=new Map();v.links.forEach(e=>[e.source,e.target].forEach(id=>d.set(id,(d.get(id)||0)+1)));return d;}
const compact=actual.view(),un=actual.view({selected:'organization:un'});assert([...degree(compact).values()].every(n=>n<=4));assert([...degree(un).values()].every(n=>n<=4));assert(un.nodes.length<=40);assert(un.links.some(e=>e.source!=='organization:un'&&e.target!=='organization:un'),'preserves through-node paths');
const expanded=actual.view({selected:'organization:un',expansions:{'organization:un':4}});assert(degree(expanded).get('organization:un')>degree(un).get('organization:un'));
const hidden=[...un.all.adjacency.get('organization:un')].find(id=>!un.nodes.some(n=>n.id===id));const pin=actual.view({selected:'organization:un',pinnedNode:hidden,expansions:{[hidden]:4,'organization:un':4}});assert(pin.nodes.some(n=>n.id===hidden));assert(pin.links.some(e=>[e.source,e.target].includes(hidden)&&[e.source,e.target].includes('organization:un')));
const sourceEdges=new Set(un.all.links.map(e=>[e.kind,...[e.source,e.target].sort()].join('|')));for(const v of [compact,un,expanded,pin])assert(v.links.every(e=>sourceEdges.has([e.kind,...[e.source,e.target].sort()].join('|'))),'never fabricate shortcuts');
assert.equal(un.all.adjacency.get('organization:un').size,177);console.log('PASS per-node budgets, real multi-hop paths, targeted hub expansion, pinned hidden neighbors, full records retained.');

// Explicit entity-builder contract: no automatic nodes, even for a large organization.
assert.equal(actual.workspace().nodes.length,0);assert.equal(actual.workspace().links.length,0);
const one=actual.workspace({addedEntities:['Japan']});assert.equal(one.nodes.length,1);assert.equal(one.links.length,0);
const orgOnly=actual.workspace({addedEntities:['organization:un']});assert.equal(orgOnly.nodes.length,1);assert.equal(orgOnly.links.length,0);
const selectedIds=['Japan','United States of America','organization:un'];const canvas=actual.workspace({addedEntities:selectedIds,selected:'Japan',connectionBudget:Infinity});assert.deepEqual(canvas.nodes.map(n=>n.id),selectedIds);assert(canvas.links.some(e=>e.kind==='organization'));assert(canvas.links.every(e=>selectedIds.includes(e.source)&&selectedIds.includes(e.target)));
assert.deepEqual(actual.workspace({addedEntities:selectedIds,selected:'organization:un'}).nodes.map(n=>n.id),selectedIds);
assert.equal(actual.workspace({addedEntities:['Japan','Japan','organization:brics']}).nodes.length,2);
const filtered=actual.workspace({addedEntities:selectedIds,relationship:'opposing'});assert.equal(filtered.nodes.length,3);assert(filtered.links.every(e=>e.kind==='opposing'));
assert.equal(actual.workspace({addedEntities:['Isolated bogus name']}).nodes.length,0);
console.log('PASS explicit empty canvas, nation-only addition, organization-only addition, retained selection, no automatic neighbors, typed eligible edges, dedupe and filter-stable nodes.');
