/* Play the combined caption timeline into the existing regional map rules. */
(()=>{'use strict';
const rules=[
 ['fires','fires',/\b(wildfires?|forest fires?|bushfires?|fire detections?|burning forests?)\b/i],
 ['industrial','co',/\b(carbon monoxide|co poisoning|incomplete combustion)\b/i],
 ['industrial','co2',/\b(carbon dioxide|co2|greenhouse gas(?:es)?)\b/i],
 ['industrial','pm10',/\bpm\s*10\b/i],['industrial','pm1',/\bpm\s*1(?![\d.])\b/i],
 ['industrial','pm2.5',/\b(pm\s*2[.,]5|particulates?|air pollution|smog|industrial emissions|refiner(?:y|ies)|steelworks|cement plants?|coal plants?)\b/i],
 ['hormuz',null,/\b(hormuz|oil tankers?|shipping|strait)\b/i],
 ['human',null,/\b(civilian deaths|casualties|humanitarian|displaced|refugees)\b/i],
 ['fuel',null,/\b(fuel prices?|gasoline|diesel prices?|petrol prices?)\b/i],
 ['living',null,/\b(life expectancy|population growth|birth rates?)\b/i],
 ['map',null,/\b(invasion|battlefield|front lines?|borders?|territory|missiles?|military)\b/i]
];
const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9.]+/g,' ').trim();
const incidentWords=/\b(bombs?|bombing|bombed|airstrikes?|missiles?|explosions?|exploded|blasts?|detonations?|detonated|fires?|wildfires?|blazes?|smoke)\b/i;
const nonIncident=/\b(cease[ -]fire|under fire|open(?:ed|ing)? fire|fire drills?|fire at will|bomb cyclones?|bomb threats?|box office bombs?|missile tests?|explosion (?:of|in) (?:interest|popularity|growth))\b/gi;
const pmLabels={'pm1':'PM1','pm2.5':'PM2.5','pm10':'PM10'};
let places=[],events=[],seen=new Map(),candidate=null,lastSwitch=0,manualUntil=0,lastSignature='',lastWorldFocus='',pending=null,queuedWorld=null,activeReport=null,mode='auto',statusRows=[];
let opening=window.WarRoomOpeningConflicts?.[0];
const aliases={usa:'United States of America','united states':'United States of America',america:'United States of America',uk:'United Kingdom',britain:'United Kingdom',russia:'Russia',palestine:'Palestine',gaza:'Palestine',turkiye:'Turkey'};
const regions=[{name:'Middle East',lon:43,lat:29},{name:'Europe',lon:18,lat:50},{name:'Africa',lon:20,lat:2},{name:'South America',lon:-60,lat:-15},{name:'Asia',lon:90,lat:30},{name:'Arctic',lon:0,lat:80}].map(region=>({...region,kind:'region'}));
const panel=document.createElement('details');panel.id='caption-monitor';panel.open=true;panel.style.cssText='position:fixed;left:12px;top:36%;z-index:65;max-width:330px;max-height:30vh;overflow:auto;background:var(--paper,#141811);color:var(--ink,#eee);border:1px solid var(--line,#69725c);padding:8px;font:12px system-ui';
panel.innerHTML='<summary>CAPTION AUTO</summary><label>Map mode <select aria-label="Caption map mode"><option value="off">Off</option><option value="suggest">Suggest</option><option value="auto" selected>Auto</option></select></label> <button type="button">Resume auto</button><p role="status"></p><div class="caption-channels"></div><details class="combined-transcript"><summary>Combined transcript</summary><p>Times follow broadcaster cues. Words share the time of their cue.</p><ol></ol></details>';
document.body.append(panel);
const output=panel.querySelector('[role=status]'),rows=panel.querySelector('.caption-channels');
const transcript=panel.querySelector('.combined-transcript');
const eventTime=new Intl.DateTimeFormat(undefined,{hour:'2-digit',minute:'2-digit',second:'2-digit'});
let renderedChannels='',renderedCue;
panel.querySelector('select').onchange=e=>{mode=e.target.value;events=[];candidate=null;pending=null;queuedWorld=null;if(mode!=='auto')hideEnvironment();render();};panel.querySelector('button').onclick=()=>{manualUntil=0;lastSignature='';mode='auto';panel.querySelector('select').value='auto';render();};
function render(){
 const status=mode==='off'?'Map auto is off. Captions are still playing.':Date.now()<manualUntil?'Auto paused for manual table use. Resume when ready.':queuedWorld?`Queued: ${queuedWorld.focus.name} · waiting for the current orbit`:candidate?`${mode==='auto'?'Auto':'Suggest'} · ${candidate.focus?.name||'No resolved place'} · ${candidate.reason}`:'Waiting for a clear match in the combined broadcaster transcript.';
 if(output.textContent!==status)output.textContent=status;
 const channels=statusRows.join('\n');
 if(channels!==renderedChannels){
  renderedChannels=channels;rows.replaceChildren(...statusRows.map(text=>{
   const row=document.createElement('p');row.textContent=text;return row;
  }));
 }
 if(!transcript.open)return;
 const latest=window.WarRoomTranscript?.recent()||[];
 if(latest.at(-1)===renderedCue)return;
 renderedCue=latest.at(-1);
 transcript.querySelector('ol').replaceChildren(...latest.slice(-10).map(cue=>{
  const item=document.createElement('li'),time=document.createElement('time');
  const date=new Date(cue.broadcastAt??cue.startAt);
  time.dateTime=date.toISOString();time.textContent=eventTime.format(date);time.title=cue.timing;
  item.append(time,` · ${cue.stationId.toUpperCase()} · ${cue.text}`);return item;
 }));
}
function incidentLayer(text){
 const literal=text.replace(nonIncident,word=>' '.repeat(word.length));
 const match=literal.match(incidentWords);
 if(!match||/\b(no|not|without|denies|hypothetical)\b/i.test(text.slice(Math.max(0,match.index-35),match.index)))return null;
 const size=text.match(/\bpm\s*(10|2[.,]5|1)(?!\d|[.,]\d)/i);
 if(size)return {layer:'pm'+size[1].replace(',','.'),priority:2,word:match[0]};
 return {layer:/\b(smoke|fires?|wildfires?|blazes?)\b/i.test(literal)?'pm2.5':'pm10',priority:1,word:match[0]};
}
function match(text){
 const n=' '+normalize(text)+' ';let focus=null;
 for(const p of places){if(n.includes(' '+p.key+' ')){focus=p;break;}}
 for(const [alias,name]of Object.entries(aliases)){
  if(!n.includes(' '+alias+' '))continue;
  if(focus?.key!==alias&&(' '+focus?.key+' ').includes(' '+alias+' '))continue;
  const place=places.find(p=>p.name===name||p.name.startsWith(name));
  if(place)focus=place;
 }
 // Ambiguous standalone names are not resolved without a geopolitical qualifier.
 if(focus&&/^(Georgia|Jordan|Congo)$/i.test(focus.name)&&!/(country|nation|republic|government|border|invasion)/i.test(text))focus=null;
 const hits=[];for(const [map,layer,re]of rules){const m=text.match(re);if(!m)continue;const prefix=text.slice(Math.max(0,m.index-35),m.index);if(/\b(no|not|without|denies|hypothetical)\b/i.test(prefix))continue;if(map==='hormuz'&&!/hormuz/i.test(text))continue;hits.push({map,layer,focus,score:4+(focus?3:0),reason:m[0]});}
 // A region mention alone selects the world map, with no invented topic.
 if(!hits.length&&focus)hits.push({map:'map',layer:null,focus,score:3,reason:focus.name});
 return hits;
}
function ingest(stationId,cue,slots,now=Date.now()){
 if(mode==='off'||typeof cue.text!=='string'||!cue.text.trim())return;
 const text=cue.text.replace(/<[^>]*>/g,'').slice(0,2000),key=[stationId,cue.start,cue.end,normalize(text)].join('|');if(seen.has(key))return;
 seen.set(key,now);events.push({stationId,slots,text,mediaStart:cue.start,mediaEnd:cue.end,language:cue.language||'unknown',receivedAt:now,hits:match(text)});
 events=events.filter(e=>now-e.receivedAt<30000).slice(-120);for(const[k,t]of seen)if(now-t>60000)seen.delete(k);
 const world=current==='map',groups=new Map();
 for(const event of events){
  // Count each cue once for its place on World map, regardless of topics.
  const place=world&&event.hits.find(hit=>hit.focus)?.focus;
  const hits=world?(place?[{map:'map',layer:null,focus:place,score:3,reason:place.name}]:[]):event.hits;
  for(const hit of hits){const id=[hit.map,hit.layer,hit.focus?.name].join('|');let row=groups.get(id);if(!row)groups.set(id,row={...hit,id,evidence:[],first:event.receivedAt});row.evidence.push({stationId:event.stationId,text:event.text,receivedAt:event.receivedAt,incident:world?incidentLayer(event.text):null});}
 }
 const ranked=[...groups.values()].map(x=>({...x,score:x.score+Math.min(3,x.evidence.length-1)})).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));candidate=ranked[0]||null;
 if(candidate){
  candidate.runnerUpScore=ranked[1]?.score??0;candidate.ready=candidate.score>=(world?4:7)&&candidate.score-candidate.runnerUpScore>=2&&candidate.evidence.length>=2&&now-candidate.first>=2000;
  const incidents=candidate.evidence.filter(item=>item.incident);
  if(incidents.length>=2&&incidents.at(-1).receivedAt-incidents[0].receivedAt>=2000){
   const strongest=incidents.reduce((best,item)=>item.incident.priority>=best.priority?item.incident:best,incidents[0].incident);
   candidate.layer=strongest.layer;candidate.reason=strongest.word;candidate.id+='|'+strongest.layer;
  }
 }
 render();
}
let environment=null;
function hideEnvironment(){if(environment){environment.hidden=true;environment.querySelector('iframe').removeAttribute('src');}}
function showEnvironment(focus,layer,reason){
 if(!layer){hideEnvironment();return;}
 if(!environment){
  environment=document.createElement('section');environment.className='room-caption-environment';environment.setAttribute('aria-label','Nullschool environmental context');
  environment.innerHTML='<header><span></span><button type="button" aria-label="Close environmental context">×</button></header><iframe title="Nullschool regional particulate map"></iframe>';
  environment.querySelector('button').onclick=hideEnvironment;
  (document.querySelector('.map-primary')||document.querySelector('.display')).append(environment);
 }
 const params=new URLSearchParams({layer,time:'current',lon:focus.lon,lat:focus.lat,scope:'regional'});
 const source='views/environment.html?'+params,frame=environment.querySelector('iframe');
 if(frame.getAttribute('src')!==source)frame.src=source;
 environment.querySelector('header span').textContent=`${focus.name} · ${pmLabels[layer]} · Caption: ${reason}`;
 environment.hidden=false;
}
function apply(c){
 const display=document.querySelector('#display');if(!display)return;
 if(current==='map'||c.map==='map'){
  if(!c.focus)return;
  if(current!=='map')select('map');
  const stations=[...new Set(c.evidence.map(cue=>cue.stationId))];
  pending={focus:c.focus,stations,layer:c.layer,reason:c.reason,expires:Date.now()+15000};
  return;
 }
 if(c.map==='industrial'||c.map==='fires'){
  const params=new URLSearchParams({layer:c.layer,time:'current'});if(c.focus){params.set('lon',c.focus.lon);params.set('lat',c.focus.lat);}display.src='views/environment.html?'+params;
  document.querySelector('#surface-label').textContent='CAPTION / '+(c.map==='fires'?'FIRE MAP':'INDUSTRIAL TRACES');document.querySelector('#boundary').textContent='Caption context: '+c.reason+' · native map sources and times remain separate.';
 }else{
  select(c.map);
  if(c.focus){pending={name:c.focus.name,expires:Date.now()+15000};}
 }
}
function tick(){
 statusRows=window.WarRoomTranscript?.status()||[];
 if(opening&&mode==='auto'&&current==='map'&&Date.now()>=manualUntil
   &&display.contentWindow?.WarRoomWorldMap?.focusPlace({...opening.focus,source:'atlas baseline'})){
  lastWorldFocus=opening.focus.name;
  activeReport={focus:opening.focus,stations:[],opening};
  opening=null;
 }
 if(mode!=='off'){
  if(candidate&&Date.now()-candidate.evidence.at(-1).receivedAt>30000)candidate=null;
  if(mode==='auto'&&current!=='nation'&&candidate?.ready&&Date.now()>=manualUntil&&lastSignature!==candidate.id){
   if(current==='map'&&candidate.focus){
    if(lastWorldFocus&&candidate.focus.name!==lastWorldFocus){queuedWorld=candidate;hideEnvironment();}
    else if(!queuedWorld)apply(candidate);
    lastSignature=candidate.id;
   }else if(Date.now()-lastSwitch>=30000){lastSwitch=Date.now();lastSignature=candidate.id;apply(candidate);}
  }
 }
 if(current!=='map'){queuedWorld=null;lastWorldFocus='';activeReport=null;if(environment&&!environment.hidden)hideEnvironment();}
 if(queuedWorld&&!pending&&Date.now()>=manualUntil&&display.contentWindow?.WarRoomWorldMap?.canTransition()){
  apply(queuedWorld);queuedWorld=null;
 }
 if(pending&&Date.now()>pending.expires)pending=null;
 if(pending)try{
  const display=document.querySelector('#display');
  if(pending.focus){
   if(current!=='map')pending=null;
   else if(display.contentWindow?.WarRoomWorldMap?.focusPlace(pending.focus)){
    lastWorldFocus=pending.focus.name;lastSwitch=Date.now();
    activeReport={focus:pending.focus,stations:pending.stations};
    if(!queuedWorld)showEnvironment(pending.focus,pending.layer,pending.reason);
    pending=null;
   }
  }else{
   const input=display.contentDocument?.querySelector('#room-place-search');
   if(input){input.value=pending.name;input.dispatchEvent(new input.ownerDocument.defaultView.Event('input',{bubbles:true}));pending=null;}
  }
 }catch{}
 render();
}
function manual(){manualUntil=Date.now()+60000;candidate=null;events=[];pending=null;queuedWorld=null;render();}
document.addEventListener('pointerdown',e=>{if(e.isTrusted&&e.target.closest('.map-primary,[data-view],#map-controls'))manual();},true);
const display=document.querySelector('#display');display.addEventListener('load',()=>{try{display.contentDocument.addEventListener('pointerdown',e=>{if(e.isTrusted)manual();},true);}catch{}});
fetch('search-places.json').then(r=>r.json()).then(data=>{places=[...data.filter(p=>p.kind==='country'),...regions].map(p=>({...p,key:normalize(p.name)})).sort((a,b)=>b.key.length-a.key.length);}).catch(()=>{statusRows=['Place index unavailable; no geographic matches.'];render();});
addEventListener('blur',()=>{if(document.activeElement===display)manual();});
window.WarRoomTranscript?.subscribe(cue=>{
 ingest(cue.stationId,{text:cue.text,start:cue.startAt,end:cue.endAt,language:cue.language},[],cue.playAt);
});
window.WarRoomCaptionAuto=Object.freeze({snapshot:()=>({mode,manualUntil,candidate,activeReport,queuedFocus:queuedWorld?.focus.name??null,channels:[...statusRows],events:events.slice(-20),lastSwitch}),
 recentPlaces:()=>events.map(event=>({stationId:event.stationId,receivedAt:event.receivedAt,text:event.text,focus:event.hits.find(hit=>hit.focus)?.focus})),match,ingest,pause:manual});
setInterval(tick,500);render();
})();
