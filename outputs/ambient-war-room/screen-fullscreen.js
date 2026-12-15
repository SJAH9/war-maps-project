/* Fullscreen the existing live surface; retain the video decoder and map document. */
(()=>{'use strict';
const surfaces=[];
function add(target,label){
 const button=document.createElement('button');button.type='button';button.className='surface-fullscreen';button.setAttribute('aria-label','Fullscreen '+label);button.setAttribute('aria-pressed','false');button.title='Fullscreen '+label;button.textContent='⛶';target.append(button);
 const active=()=>document.fullscreenElement===target||document.webkitFullscreenElement===target;
 button.addEventListener('click',async event=>{event.preventDefault();event.stopPropagation();try{
  if(active()){if(document.exitFullscreen)await document.exitFullscreen();else document.webkitExitFullscreen?.();}
  else if(target.requestFullscreen)await target.requestFullscreen();
  else if(target.webkitRequestFullscreen)target.webkitRequestFullscreen();
  else {const video=target.querySelector('video');if(video?.webkitEnterFullscreen)video.webkitEnterFullscreen();else throw Error('Fullscreen is unavailable in this browser');}
 }catch(error){button.title=error.message;button.setAttribute('aria-label','Fullscreen '+label+' unavailable');}});
 const sync=()=>{const full=active();button.textContent=full?'↙':'⛶';button.setAttribute('aria-pressed',String(full));button.setAttribute('aria-label',(full?'Exit fullscreen ':'Fullscreen ')+label);button.title=(full?'Exit fullscreen ':'Fullscreen ')+label;requestAnimationFrame(()=>{for(const frame of target.querySelectorAll('iframe')){try{frame.contentWindow.dispatchEvent(new Event('resize'));}catch{}}window.dispatchEvent(new Event('resize'));});};
 document.addEventListener('fullscreenchange',sync);document.addEventListener('webkitfullscreenchange',sync);surfaces.push({target,button,label});
}
[...document.querySelectorAll('.news-wall > .news-player')].forEach((screen,index)=>{const wrapper=document.createElement('div');wrapper.className='news-screen';screen.before(wrapper);wrapper.append(screen);add(wrapper,'screen '+(index+1));});
const map=document.querySelector('.map-primary');if(map)add(map,'map');
})();
