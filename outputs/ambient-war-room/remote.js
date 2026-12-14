// The Media Remote controls the shared station decoders and the temporary table view.
'use strict';
const remote=document.querySelector('#news-remote');
const mediaFrames=[...document.querySelectorAll('.news-player')];
const mediaTable=document.querySelector('#news-selector');
const channelGrid=document.querySelector('#news-channel-grid');
const mediaStatus=document.querySelector('#news-grid-status');
const audioButton=document.querySelector('#media-audio');
const volumeInput=document.querySelector('#media-volume');
const channelPickers=[...document.querySelectorAll('.wall-screen-labels select')];
const secondaryMaps=[...document.querySelectorAll('.media-map')];
const pool=window.warRoomPool;
let tiles=[],tableOpen=false,audioMuted=false;
let listening=null;
const stations=pool.channels;

function setMediaTable(open){
 if(tableOpen===open)return;
 if(open&&current!=='map')select('map');
 tableOpen=open;
 pool.setOpen(open);
 if(!open&&!pool.snapshot().screens.includes(listening))listening=null;
 mediaTable.hidden=!open;
 document.body.classList.toggle('media-table-open',open);
 document.querySelector('.news-enclosure-brand strong').textContent=open?'MAPS':'LIVE COVERAGE';
 document.querySelector('#remote-grip').setAttribute('aria-expanded',String(open));
 if(!open){
  const url=new URL(location.href);
  if(url.searchParams.get('view')==='media'){url.searchParams.delete('view');history.replaceState(null,'',url);}
 }
 for(const panel of secondaryMaps)panel.hidden=!open;
 if(open)buildTiles();
 fitTable();
 window.WarRoomReportMaps?.setOpen(open);
 syncMedia();
}

window.WarRoomMedia=Object.freeze({closeTable:()=>setMediaTable(false)});

function buildTiles(){
 if(tiles.length)return;
 tiles=stations().map(station=>{
  const button=document.createElement('button');
  const label=document.createElement('span');
  const state=document.createElement('span');
  button.className='media-channel';button.type='button';button.dataset.channel=station.id;
  button.setAttribute('aria-label','Listen to '+station.label);
  label.className='media-channel-label';label.textContent=station.label;
  state.className='media-channel-state';state.textContent='Connecting';
  button.append(label,state);
  button.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse')focusAudio(station.index);});
  button.addEventListener('click',()=>focusAudio(station.index,true));
  return {station,button,state};
 });
 channelGrid.replaceChildren(...tiles.map(tile=>tile.button));
 if(tiles.length)pool.setOpen(true);
}

function focusAudio(index,gesture=false){
 if(index===null||index===undefined)return;
 if(gesture)audioMuted=false;
 listening=index;
 syncMedia();
 if(gesture){
  const video=pool.videoForChannel(index);
  if(video?.paused&&video.currentSrc)video.play().catch(()=>{});
 }
}

function syncMedia(){
 if(tableOpen)buildTiles();
 const active=pool.snapshot().screens;
 const audible=!audioMuted&&(tableOpen||active.includes(listening))?listening:null;
 pool.listen(audible,Number(volumeInput.value));
 audioButton.setAttribute('aria-pressed',String(audioMuted));
 audioButton.textContent=audioMuted?'Unmute audio':'Mute audio';
 const name=stations().find(station=>station.index===audible)?.label;
 const queued=tableOpen&&window.WarRoomCaptionAuto?.snapshot().queuedFocus;
 const video=audible===null?null:pool.videoForChannel(audible);
 const audioStatus=name?'Audio · '+name+(video?.paused?' · click to play':''):audioMuted?'Audio muted':'Hover on a stream for audio';
 const status=queued?audioStatus+' · '+queued+' after orbit':audioStatus;
 if(mediaStatus.textContent!==status)mediaStatus.textContent=status;
 const feeds=new Map(pool.snapshot().feeds.map(feed=>[feed.index,feed.status]));
 function showFeed(host,state,index){
  pool.mount(index,host);
  const status=feeds.get(index)||'Connecting';
  state.hidden=status==='Live';
  if(state.textContent!==status)state.textContent=status;
 }
 mediaFrames.forEach((screen,slot)=>{
  const station=catalogFor(active[slot]);
  if(!station)return;
  channelPickers[slot].value=String(station.index);
  screen.setAttribute('aria-label','Listen to '+station.label);
  screen.setAttribute('aria-pressed',String(audible===station.index));
  if(!tableOpen)showFeed(screen,screen.querySelector('.media-channel-state'),station.index);
 });
 for(const {button,station,state} of tiles){
  button.setAttribute('aria-pressed',String(audible===station.index));
  button.toggleAttribute('data-audible',audible===station.index);
  button.toggleAttribute('data-ranked',active.includes(station.index));
  if(tableOpen)showFeed(button,state,station.index);
 }
}
function catalogFor(index){return stations().find(station=>station.index===index);}
mediaFrames.forEach((screen,slot)=>{
 screen.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse'&&!tableOpen)focusAudio(pool.snapshot().screens[slot]);});
 screen.addEventListener('click',()=>{if(!tableOpen)focusAudio(pool.snapshot().screens[slot],true);});
});
audioButton.addEventListener('click',()=>{
 if(audioMuted&&listening!==null){focusAudio(listening,true);return;}
 audioMuted=!audioMuted;syncMedia();
});
volumeInput.addEventListener('input',syncMedia);
function returnToMap(){setMediaTable(false);document.querySelector('#remote-grip').focus();}
document.querySelector('#media-table-close').addEventListener('click',returnToMap);
addEventListener('keydown',event=>{if(event.key==='Escape'&&tableOpen)returnToMap();});
for(const [slot,picker] of channelPickers.entries()){
 for(const station of stations())picker.add(new Option(station.label,station.index));
 picker.addEventListener('change',()=>{pool.tune(slot,Number(picker.value));syncMedia();});
}
syncMedia();setInterval(syncMedia,1000);

// Palettes dock as title bars on the table front; open positions belong to the user.
const mapRemote=document.querySelector('#map-remote'),warsRemote=document.querySelector('#wars-remote');
const warsGrip=document.querySelector('#wars-grip'),warsButtons=document.querySelector('#wars-buttons');
const paletteDock=document.querySelector('#palette-dock');
// Keep table-front tools inside the map palette alongside its native controls.
const tableTools=document.querySelector('.masthead .tools');if(tableTools)mapRemote.insertBefore(tableTools,document.querySelector('#map-controls'));
const panels=[mapRemote,warsRemote,remote],palettePositions=new WeakMap();let paletteZ=10,warsSignature='';
function placePalette(panel,x,y){
 const viewport=roomViewport();
 x=Math.max(0,Math.min(viewport.width-panel.offsetWidth,x));
 y=Math.max(0,Math.min(viewport.height-Math.min(panel.offsetHeight,36),y));
 panel.style.left=x+'px';panel.style.top=y+'px';palettePositions.set(panel,{x,y});
}
function dockPalette(panel){
 panel.dataset.position='docked';panel.classList.remove('dragging');
 paletteDock.append(panel);
 panels.filter(p=>p.parentElement===paletteDock).forEach(p=>paletteDock.append(p));
 const grip=panel.firstElementChild;grip.setAttribute('aria-expanded','false');grip.setAttribute('aria-label','Open '+grip.textContent.trim());
 panel.title='Tap the title to open this palette';
}
function openPalette(panel){
 if(panel.dataset.position==='floating'){panel.style.zIndex=++paletteZ;return;}
 const tab=roomRect(panel);panel.dataset.position='floating';document.body.append(panel);panel.style.zIndex=++paletteZ;
 const position=palettePositions.get(panel)||{x:tab.left,y:tab.top-panel.offsetHeight-12};placePalette(panel,position.x,position.y);
 const grip=panel.firstElementChild;grip.setAttribute('aria-expanded','true');grip.setAttribute('aria-label','Dock '+grip.textContent.trim()+' on the table front');
 panel.title='Drag the palette; tap its title to dock';
}
function enablePalette(panel){
 const grip=panel.firstElementChild;let drag=null,suppressUntil=0;
 grip.addEventListener('click',event=>{if(performance.now()<suppressUntil){event.preventDefault();return;}panel.dataset.position==='docked'?openPalette(panel):dockPalette(panel);});
 panel.addEventListener('pointerdown',event=>{
  if(event.button!==0||!event.isPrimary||panel.dataset.position!=='floating')return;
  panel.style.zIndex=++paletteZ;
  if(event.target!==grip&&event.target.closest('button,input,select,textarea,label,a,.control-console'))return;
  const r=roomRect(panel);drag={id:event.pointerId,startX:event.clientX,startY:event.clientY,x:r.left,y:r.top,moved:false,capture:event.target};drag.capture.setPointerCapture(event.pointerId);
 });
 panel.addEventListener('pointermove',event=>{
  if(!drag||event.pointerId!==drag.id)return;
  const dx=(event.clientX-drag.startX)/roomScale(),dy=(event.clientY-drag.startY)/roomScale();if(!drag.moved&&Math.hypot(dx,dy)<5)return;
  drag.moved=true;panel.classList.add('dragging');event.preventDefault();placePalette(panel,drag.x+dx,drag.y+dy);
 });
 const finish=event=>{if(!drag||event.pointerId!==drag.id)return;if(drag.moved)suppressUntil=performance.now()+400;if(drag.capture.hasPointerCapture(event.pointerId))drag.capture.releasePointerCapture(event.pointerId);drag=null;panel.classList.remove('dragging');};
 panel.addEventListener('pointerup',finish);panel.addEventListener('pointercancel',finish);
 dockPalette(panel);
}
panels.filter(panel=>panel!==remote).forEach(enablePalette);
remote.dataset.position='docked';
paletteDock.append(remote);
document.querySelector('#remote-grip').addEventListener('click',()=>setMediaTable(!tableOpen));
addEventListener('resize',()=>panels.forEach(panel=>{if(panel.dataset.position==='floating'){const pos=palettePositions.get(panel);placePalette(panel,pos.x,pos.y);}}));
function syncWars(){
 const win=frame.contentWindow,api=win?.warRoomConflicts;
 warsRemote.hidden=false;warsGrip.disabled=false;if(!api){if(warsSignature!=='unavailable'){warsSignature='unavailable';const note=document.createElement('p');note.textContent='Choose World map to list conflicts.';warsButtons.replaceChildren(note);}return;}
 const rows=api.top(),signature=JSON.stringify(rows);warsGrip.disabled=false;if(signature===warsSignature)return;warsSignature=signature;
 warsButtons.replaceChildren(...rows.map((row,index)=>{
  const button=document.createElement('button');button.type='button';button.dataset.conflict=row.id;button.textContent=row.country;
  button.title=`${row.title} · ${index+1}. ${row.events.toLocaleString('en-US')} recorded events · ${row.start}–${row.end} · observed through ${row.through}. Loaded UCDP event observations; incomplete coverage.`;
  button.addEventListener('click',()=>{const selected=api.open(row.id);if(!selected)return;
   warsButtons.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
   const search=win.document.querySelector('#room-place-search');if(search&&selected.country){search.value=selected.country;search.dispatchEvent(new win.Event('input',{bubbles:true}));search.dispatchEvent(new win.KeyboardEvent('keydown',{key:'Enter',bubbles:true}));}
  });return button;
 }));
}
frame.addEventListener('load',()=>{warsSignature='';syncWars();});setInterval(syncWars,500);syncWars();
if(new URLSearchParams(location.search).get('view')==='media')setMediaTable(true);
