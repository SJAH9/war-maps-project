/* Shared browser preferences. Auto resolves from local time, 07:00–19:00. */
(()=>{'use strict';
const read=()=>{try{return localStorage.getItem('war-maps-theme-mode')||'auto';}catch{return 'auto';}};
let mode=read();if(!['auto','dark','light'].includes(mode))mode='auto';
function apply(next=mode){mode=next;const hour=new Date().getHours(),theme=mode==='auto'?(hour>=7&&hour<19?'light':'dark'):mode;
 document.documentElement.dataset.theme=theme;try{localStorage.setItem('war-maps-theme-mode',mode);localStorage.setItem('war-maps-theme',theme);}catch{}
 const control=document.querySelector('#vision-theme');if(control)control.value=mode;
 // Readers own redraw through their original theme control.
 const native=document.querySelector('#wm-theme');if(native&&native.value!==mode){native.value=mode;native.dispatchEvent(new Event('change',{bubbles:true}));}
 window.dispatchEvent(new CustomEvent('war-maps-theme',{detail:{mode,theme}}));
}
apply();setInterval(()=>{const next=read();if(next!==mode||mode==='auto')apply(next);},60000);
addEventListener('storage',e=>{if(e.key==='war-maps-theme-mode')apply(read());});
addEventListener('DOMContentLoaded',()=>{
 const button=document.querySelector('#vision-setup');if(!button)return;
 const panel=document.createElement('dialog');panel.id='vision-settings';panel.innerHTML='<div class="menu-head"><h2>Setup</h2><button type="button" aria-label="Close Setup">×</button></div><label for="vision-theme">Theme</label><select id="vision-theme"><option value="auto">Auto · browser time</option><option value="light">Day</option><option value="dark">Night</option></select><p>Auto uses your local clock: day from 07:00 to 19:00, night otherwise.</p><a href="?tool=support">Support the project ↗</a>';
 document.body.append(panel);panel.querySelector('#vision-theme').value=mode;panel.querySelector('select').onchange=e=>apply(e.target.value);panel.querySelector('button').onclick=()=>panel.close();button.onclick=()=>panel.showModal();
});
window.WarMapsTheme=Object.freeze({mode:()=>mode,apply});
})();
