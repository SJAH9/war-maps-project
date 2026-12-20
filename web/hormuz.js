/* Historic damage reader: native terrain and bathymetry. */
(()=>{'use strict';
const canvas=document.getElementById('ship-map'),ctx=canvas.getContext('2d');
let land,map3d=null;
try { map3d=window.createHormuz3D?.(canvas,()=>{}); } catch(error) { console.warn('3D map unavailable; retaining geographic canvas',error); }
function project(lon,lat,z=0){const x=(lon-50.5)*.9,y=20-lat,w=canvas.clientWidth,h=canvas.clientHeight,s=Math.min(w/28,h/18);return [w/2+(x-y)*s*.72,h*.49+(x+y)*s*.36-z];}
function path(points,z=0){ctx.beginPath();points.forEach((p,i)=>{const q=project(...p,z);i?ctx.lineTo(...q):ctx.moveTo(...q);});}
function resize(c){const d=Math.min(devicePixelRatio||1,2);c.width=c.clientWidth*d;c.height=c.clientHeight*d;c.getContext('2d').setTransform(d,0,0,d,0,0);}
function draw(){if(map3d){map3d.update({land,geo:null,ships:[],selected:null,track:[]});return;}resize(canvas);const w=canvas.clientWidth,h=canvas.clientHeight;ctx.clearRect(0,0,w,h);ctx.strokeStyle='#c5a65d33';ctx.lineWidth=1;
for(let x=40;x<=61;x+=.25){path([[x,10],[x,30]]);ctx.stroke();}for(let y=10;y<=30;y+=.25){path([[40,y],[61,y]]);ctx.stroke();}
if(land)for(const f of land.features)for(const poly of f.geometry.coordinates){for(const ring of poly){path(ring,0);ctx.fillStyle='#756f4b';ctx.fill();}ctx.beginPath();for(const ring of poly){const pts=ring.map(p=>project(...p,10));pts.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();}ctx.fillStyle='#a49d6b';ctx.fill('evenodd');ctx.strokeStyle='#d3c68d';ctx.stroke();}
ctx.font='12px system-ui';ctx.fillStyle='#e6e0c8';for(const [name,lon,lat] of [['IRAN',57.7,28.4],['OMAN',57.8,23.2],['UAE',54.7,24.3],['PERSIAN GULF',53.6,27.3],['GULF OF OMAN',58.2,25.6]]){const p=project(lon,lat,16);ctx.fillText(name,...p);}
ctx.fillStyle='#bec9cf';ctx.fillText('ISOMETRIC GEOGRAPHIC REFERENCE',16,h-16);
}

const note=document.getElementById('geometry-note');
fetch('assets/hormuz-land.json').then(response=>{if(!response.ok)throw Error(response.status);return response.json();}).then(data=>{land=data;note.textContent='Reference coastline: Natural Earth 1:10m, public domain. Not a navigational chart.';draw();}).catch(()=>{note.textContent='Reference geometry unavailable.';draw();});
window.addEventListener('resize',draw);
})();
