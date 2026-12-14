const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('design-studies/vision/theme.js','utf8');
function run(hour,stored={},blocked=false){let currentHour=hour,interval;const data=new Map(Object.entries(stored)),html={dataset:{}};const sandbox={document:{documentElement:html,querySelector:()=>null},localStorage:{getItem:k=>{if(blocked)throw Error('blocked');return data.get(k)||null;},setItem:(k,v)=>{if(blocked)throw Error('blocked');data.set(k,v);}},Date:class{getHours(){return currentHour;}},CustomEvent:class{},Event:class{},setInterval:f=>interval=f,addEventListener:()=>{}};sandbox.window={dispatchEvent:()=>{}};vm.runInNewContext(source,sandbox);return {html,data,api:sandbox.window.WarMapsTheme,tick:h=>{currentHour=h;interval();}};}
for(const [hour,expected]of [[0,'dark'],[6,'dark'],[7,'light'],[18,'light'],[19,'dark'],[23,'dark']]){const t=run(hour);assert.equal(t.api.mode(),'auto');assert.equal(t.html.dataset.theme,expected);}
const automatic=run(18);automatic.tick(19);assert.equal(automatic.html.dataset.theme,'dark');automatic.tick(7);assert.equal(automatic.html.dataset.theme,'light');
assert.equal(run(12,{'war-maps-theme-mode':'dark'}).html.dataset.theme,'dark');
assert.equal(run(23,{'war-maps-theme-mode':'light'}).html.dataset.theme,'light');
assert.equal(run(12,{},true).html.dataset.theme,'light');
assert.equal(run(23,{'war-maps-theme-mode':'invalid'}).api.mode(),'auto');
console.log('Vision theme: Auto boundaries, rollover, explicit preferences and blocked storage passed.');
