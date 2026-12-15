/* Opening camera motion on the native geographic 3D maps. No data/time playback. */
(()=>{'use strict';
const views=[],preference=matchMedia('(prefers-reduced-motion: reduce)');
function attach(controls,container,label){
 const state={controls,label,enabled:!preference.matches,interacting:false,timer:null};views.push(state);
 const button=document.createElement('button');button.type='button';button.className='map-orbit-toggle';button.setAttribute('aria-label','Pause orbit · '+label);(container.closest('.gas-workspace,.mortality-workspace,.hormuz-workspace')||container).before(button);
 const apply=()=>{controls.autoRotate=state.enabled&&!state.interacting&&!document.hidden;controls.autoRotateSpeed=.28;button.textContent=state.enabled?'Pause orbit':'Start orbit';button.setAttribute('aria-label',button.textContent+' · '+label);button.setAttribute('aria-pressed',String(state.enabled));if(!state.enabled){const damping=controls.enableDamping;controls.enableDamping=false;controls.update();controls.enableDamping=damping;}};
 button.onclick=()=>{state.enabled=!state.enabled;clearTimeout(state.timer);apply();};
 controls.addEventListener('start',()=>{state.interacting=true;controls.autoRotate=false;clearTimeout(state.timer);});
 controls.addEventListener('end',()=>{state.interacting=false;clearTimeout(state.timer);if(state.enabled)state.timer=setTimeout(apply,6000);});
 preference.addEventListener('change',()=>{state.enabled=!preference.matches;clearTimeout(state.timer);apply();});
 document.addEventListener('visibilitychange',apply);
 let active=true;const turn=()=>{if(!active)return;if(controls.autoRotate){const angle=controls.getAzimuthalAngle();if(Number.isFinite(controls.minAzimuthAngle)&&angle<=controls.minAzimuthAngle+.025)controls.autoRotateSpeed=-Math.abs(controls.autoRotateSpeed);else if(Number.isFinite(controls.maxAzimuthAngle)&&angle>=controls.maxAzimuthAngle-.025)controls.autoRotateSpeed=Math.abs(controls.autoRotateSpeed);}requestAnimationFrame(turn);};requestAnimationFrame(turn);
 addEventListener('pagehide',()=>{active=false;clearTimeout(state.timer);controls.autoRotate=false;},{once:true});apply();
}
window.WarMapsMapMotion=Object.freeze({attach,snapshots:()=>views.map(s=>({label:s.label,enabled:s.enabled,autoRotate:s.controls.autoRotate,position:s.controls.object.position.toArray()}))});
})();
