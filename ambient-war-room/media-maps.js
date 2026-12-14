/* Regional companion maps reuse one basemap and the combined caption timeline. */
(()=>{'use strict';
const layout = [...document.querySelectorAll('[data-report-map]')].map(element=>({
 element,canvas:element.querySelector('canvas'),label:element.querySelector('span'),
 report:null,next:null,flight:null,degrees:0,lastFrame:null,dirty:true
}));
const [primary,...companions]=layout;
const geography=window.WarRoomWorldGeometry;
const center={lon:0,lat:0,zoom:1};
const sheet={width:1440,height:720};
const orbitMs=36000;
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
let running=false,lastDraw=0,timer,frameId,loading,basemap,eventLayer,palette;
let boundaries,points;
const countries=new Map();

function placeGroups(records,now){
 const groups=new Map();
 for(const {stationId,focus,text,receivedAt} of records){
  if(!focus||now-receivedAt>=30000||receivedAt>now)continue;
  const key=focus.name;
  if(!groups.has(key))groups.set(key,{stations:new Set(),focus,cues:new Set(),first:receivedAt,last:receivedAt});
  const group=groups.get(key);
  group.stations.add(stationId);
  group.cues.add(stationId+'|'+text.toLowerCase().replace(/\s+/g,' ').trim());
  group.first=Math.min(group.first,receivedAt);group.last=Math.max(group.last,receivedAt);
 }
 return [...groups.values()].filter(group=>group.cues.size>=2&&group.last-group.first>=2000)
  .sort((a,b)=>b.cues.size-a.cues.size||b.last-a.last||a.focus.name.localeCompare(b.focus.name));
}

function countryFor(report){
 const focus=report?.focus;
 return focus?.kind==='country'?countries.get(geography.normalize(focus.name)):null;
}

function camera(panel,report){
 if(!report)return center;
 const country=countryFor(report);
 if(!country)return {lon:report.focus.lon,lat:report.focus.lat,zoom:2.8};
 const {width,height}=panel.canvas;
 const {lon,lat,span,height:degrees}=country.bounds;
 const diagonal=Math.max(1,Math.hypot(span,degrees)*4);
 const fit=Math.min(width,height)*.84/diagonal;
 const overview=Math.min(width/sheet.width,height/sheet.height);
 return {lon,lat,zoom:Math.min(6,fit/overview)};
}

function showLabel(panel,offline=false){
 const report=panel.report;
 const queued=panel.next?' · '+panel.next.focus.name+' after orbit':'';
 const label=report?`${report.opening?.title||report.focus.name} · ${report.stationLabel}${queued}`:offline?'Caption Auto off':'Waiting for a caption location';
 if(panel.label.textContent!==label)panel.label.textContent=label;
}

function begin(panel,report){
 panel.flight={from:camera(panel,panel.report),to:camera(panel,report),age:0};
 panel.report=report;panel.next=null;panel.degrees=0;panel.dirty=true;
 if(reducedMotion.matches)panel.flight=null;
 showLabel(panel);
}

function applyReport(panel,report){
 if(report?.focus.name===panel.report?.focus.name){
  panel.report=report;return;
 }
 if(!report)return;
 if(!panel.report||(!panel.flight&&panel.degrees>=360))begin(panel,report);
 else panel.next=report;
}

function updateReports(){
 const auto=window.WarRoomCaptionAuto;
 const state=auto?.snapshot(),pool=window.warRoomPool;
 const catalog=new Map((pool?.channels()||[]).map(item=>[item.id,item.label]));
 const active=state?.activeReport;
 const names=active?.stations.map(id=>catalog.get(id)||id);
 if(active){
  const report={...active,stationLabel:active.opening?'Atlas through '+active.opening.through:names.join(' / ')};
  if(primary.report?.focus.name!==report.focus.name)begin(primary,report);
  else {primary.report=report;showLabel(primary);}
 }
 if(state?.mode==='auto'&&Date.now()>=state.manualUntil&&current==='map'){
  const candidates=placeGroups(auto.recentPlaces(),Date.now());
  const usedPlaces=new Set(active?[active.focus.name]:[]),usedStations=new Set(active?.stations||[]);
  const reserved=new Map();
  for(const panel of companions){
   const samePlace=candidates.find(group=>group.focus.name===panel.report?.focus.name&&!usedPlaces.has(group.focus.name));
   if(samePlace){reserved.set(panel,samePlace);usedPlaces.add(samePlace.focus.name);}
  }
  for(const panel of companions){
   const choose=group=>!usedPlaces.has(group.focus.name);
   const pick=reserved.get(panel)||candidates.find(group=>choose(group)&&[...group.stations].some(id=>!usedStations.has(id)))||candidates.find(choose);
   if(pick){
    usedPlaces.add(pick.focus.name);
    for(const id of pick.stations)usedStations.add(id);
    const stationLabel=[...pick.stations].map(id=>catalog.get(id)||id).join(' / ');
    applyReport(panel,{...pick,stationLabel});
   }else if(panel.next){
    usedPlaces.add(panel.next.focus.name);
    for(const id of panel.next.stations)usedStations.add(id);
   }
  }
 }else for(const panel of companions)panel.next=null;
 for(const panel of companions)showLabel(panel,state?.mode==='off');
}

function appendBoundary(path,feature){
 for(const polygon of geography.polygons(feature))for(const ring of polygon){
  ring.forEach(([lon,lat],index)=>path[index?'lineTo':'moveTo']((lon+180)*4,(90-lat)*4));
  path.closePath();
 }
}

function getMapLayers(){
 if(loading)return loading;
 loading=Promise.all([geography.load(),fetch('world-event-points.json').then(response=>{
  if(!response.ok)throw Error('World event points unavailable');
  return response.json();
 })]).then(([features,events])=>{
  points=events;
  boundaries=new Path2D();
  for(const [name,feature] of features){
   const path=new Path2D();
   appendBoundary(path,feature);
   boundaries.addPath(path);
   countries.set(name,{path,bounds:geography.extent(feature)});
  }
  paintLayers();
 }).catch(()=>{
  loading=null;
  for(const panel of layout)panel.label.textContent='World map unavailable';
 });
 return loading;
}

function layer(){
 const canvas=document.createElement('canvas');
 canvas.width=sheet.width;canvas.height=sheet.height;
 return canvas;
}

function paintLayers(){
 if(!boundaries)return;
 const root=getComputedStyle(document.documentElement);
 const color=key=>root.getPropertyValue(key).trim();
 palette={ocean:color('--media-map-ocean'),land:color('--media-map-land'),line:color('--line'),
  event:color('--media-map-event'),focus:color('--media-map-focus'),focusBorder:color('--media-map-focus-border')};
 basemap??=layer();eventLayer??=layer();
 const base=basemap.getContext('2d');
 base.fillStyle=palette.ocean;base.fillRect(0,0,sheet.width,sheet.height);
 base.fillStyle=palette.land;base.fill(boundaries,'evenodd');
 base.strokeStyle=palette.line;base.lineWidth=1;base.stroke(boundaries);
 const events=eventLayer.getContext('2d');
 events.clearRect(0,0,sheet.width,sheet.height);
 events.fillStyle=palette.event;events.globalAlpha=.76;
 for(const [lon,lat] of points)events.fillRect((lon+180)*4-1,(90-lat)*4-1,2,2);
 for(const panel of layout)panel.dirty=true;
}

function draw(panel,view,angle){
 const {canvas}=panel,context=canvas.getContext('2d');
 const w=canvas.width,h=canvas.height;
 const scale=Math.min(w/sheet.width,h/sheet.height)*view.zoom;
 const x=((view.lon+180)%360+360)%360*4,y=(90-view.lat)*4;
 const highlight=countryFor(panel.report);
 context.fillStyle=palette.ocean;context.fillRect(0,0,w,h);
 context.save();context.translate(w/2,h/2);context.rotate(angle);context.scale(scale,scale);
 for(const offset of [-sheet.width,0,sheet.width]){
  context.save();context.translate(offset-x,-y);
  context.drawImage(basemap,0,0);
  if(highlight){
   context.fillStyle=palette.focus;context.fill(highlight.path,'evenodd');
  }
  context.globalAlpha=.72;
  context.drawImage(eventLayer,0,0);
  context.globalAlpha=1;
  if(highlight){
   context.strokeStyle=palette.focusBorder;context.lineWidth=1.5/scale;
   context.stroke(highlight.path);
  }
  context.restore();
 }
 context.restore();
 canvas.dataset.pointCount=String(points.length);
 const name=highlight?panel.report.focus.name:'';
 if(canvas.dataset.focusCountry!==name){
  canvas.dataset.focusCountry=name;
  const text='World map with recorded event points'+(name?', highlighted country: '+name:'');
  canvas.setAttribute('aria-label',text);
 }
 panel.dirty=false;
}

function advance(panel,time){
 const elapsed=panel.lastFrame===null?0:Math.min(150,time-panel.lastFrame);
 panel.lastFrame=time;
 if(!panel.report){if(panel.dirty)draw(panel,center,0);return;}
 if(panel.flight){
  const {from,to}=panel.flight;
  const step=Math.min(1,(panel.flight.age+=elapsed)/750);
  const progress=step*step*(3-2*step);
  const longitude=(to.lon-from.lon+540)%360-180;
  draw(panel,{lon:from.lon+longitude*progress,lat:from.lat+(to.lat-from.lat)*progress,zoom:from.zoom+(to.zoom-from.zoom)*progress},0);
  if(step===1)panel.flight=null;
  return;
 }
 panel.degrees+=elapsed/orbitMs*360;
 if(panel.next&&panel.degrees>=360){begin(panel,panel.next);}
 if(!reducedMotion.matches||panel.dirty){
  draw(panel,camera(panel,panel.report),reducedMotion.matches?0:panel.degrees%360*Math.PI/180);
 }
}

function drawMaps(time){
 if(!running)return;
 frameId=requestAnimationFrame(drawMaps);
 if(document.hidden){for(const panel of layout)panel.lastFrame=null;return;}
 if(!basemap||time-lastDraw<1000/10)return;
 lastDraw=time;
 for(const panel of layout)advance(panel,time);
}

function setOpen(open){
 if(running===open)return;
 running=open;
 if(open){getMapLayers();updateReports();timer=setInterval(updateReports,1000);frameId=requestAnimationFrame(drawMaps);}
 else{
  clearInterval(timer);cancelAnimationFrame(frameId);
  for(const panel of layout)panel.lastFrame=null;
 }
}

for(const [index,report] of (window.WarRoomOpeningConflicts||[]).entries()){
 const panel=layout[index];
 if(!panel)break;
 panel.report={focus:report.focus,opening:report,stationLabel:'Atlas through '+report.through};
 showLabel(panel);
}
const resize=new ResizeObserver(entries=>{
 for(const entry of entries){
  const panel=layout.find(item=>item.element===entry.target);
  const {width,height}=entry.contentRect;
  if(!width||!height)continue;
  const scale=Math.min(1.5,640/width,330/height);
  panel.canvas.width=Math.max(1,Math.round(width*scale));panel.canvas.height=Math.max(1,Math.round(height*scale));panel.dirty=true;
 }
});
for(const panel of layout)resize.observe(panel.element);
new MutationObserver(paintLayers).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
window.WarRoomReportMaps=Object.freeze({setOpen});
setOpen(document.body.classList.contains('media-table-open'));
})();
