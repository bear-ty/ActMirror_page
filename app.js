'use strict';
const $=(s,root=document)=>root.querySelector(s);
const all=(s,root=document)=>Array.from(root.querySelectorAll(s));
const icon=name=>'<svg class="i" aria-hidden="true"><use href="#i-'+name+'"></use></svg>';
all('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon));
const mediaReduce=matchMedia('(prefers-reduced-motion: reduce)');
const nav=$('#nav'),menu=$('.menu');
function toggleNav(open){
 nav.classList.toggle('open',open);
 menu.setAttribute('aria-expanded',String(open));
 menu.setAttribute('aria-label',open?'Close navigation':'Open navigation');
}
menu.onclick=()=>toggleNav(!nav.classList.contains('open'));
document.addEventListener('click',e=>{if(!menu.contains(e.target))toggleNav(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggleNav(false)});
function select(items,index){items.forEach((n,j)=>n.setAttribute('aria-pressed',String(j===index)))}
for(const node of all('.link,.frame,.glassbutton,.robotlist button')){
 node.addEventListener('pointermove',e=>{
  if(mediaReduce.matches||e.pointerType==='touch')return;
  const r=node.getBoundingClientRect();
  node.style.setProperty('--mx',((e.clientX-r.left)/r.width*100).toFixed(1)+'%');
  node.style.setProperty('--my',((e.clientY-r.top)/r.height*100).toFixed(1)+'%');
 });
}
const robotCases=[
 ['drive','Mobile dual arm · Programmed','The robot starts with the cup in hand. It drives 1.24 m to the table, lifts the pitcher and tilts it 73° from vertical. To clear the cup rim we raised the path by 35 mm. During the final tilt, the spout projects within 22 mm of the center of the opening.'],
 ['tumbler','One vessel, two videos','A person lifts a tumbler by its rim. In another video, the same tumbler holds pens. We pair its shape from the desk scene with the lift trajectory to train a Panda arm to grasp the sides. At test time, one silhouette, the camera angle and a goal guide the lift.'],
 ['mouse','Panda · Programmed','The gripper starts open, approaches the mouse and closes. The recovered path guides a 457 mm transfer. The gripper still holds the mouse at the end.'],
 ['bottle','Allegro · Programmed','The four-finger hand starts with the capped bottle in its grasp. A virtual wrist tilts it over the bowl, bringing the cap closer to the center.'],
 ['policies','Panda and Allegro · Learned policies','Two policies learned from variations of a recovered spatula path. The Panda arm and the Allegro hand on a virtual wrist start with the handle already in their grasp. Only contact supports the can.']
];
const film=$('#movie'),trigger=$('#start-film');
const stage=$('.viewer'),v=$('#src'),slider=$('#split'),timeline=$('#scrub'),speed=$('#rate'),run=$('[data-play]'),tabs=all('.gallery button');
const original=$('#original'),left=original.getContext('2d',{alpha:false});
const recon=$('#recon'),right=recon.getContext('2d',{alpha:false});
const prism=$('#prism'),edge=prism.getContext('2d',{alpha:false});
const line=$('#line'),mirror=line.getContext('2d',{alpha:false}),chrome=$('#chrome').getContext('2d',{alpha:false});
// Both views are in one video. The compositor samples them on the same decoded frame.
// All clips and all repeats start at time zero. Posters never set the media clock.
const clips=[
 {key:'pitcher',w:600,h:600,y:.77},
 {key:'desk',w:540,h:450,y:.59},
 {key:'box',w:540,h:450,y:.665},
 {key:'spatula',w:540,h:450,y:.50},
 {key:'capsule',w:540,h:450,y:.55}
];
let clip=clips[0],crop,poster=null,drawn=false,visible=false,stopped=mediaReduce.matches;
let dragging=false,request=null,job=null,interacted=false,welcomed=false,seq=0;
function fit(){
 if(!stage.clientWidth||!stage.clientHeight){crop=null;drawn=false;return}
 const ratio=stage.clientWidth/stage.clientHeight;
 const {w,h,y}=clip;
 const sw=Math.min(w,Math.round(h*ratio)),sh=Math.min(h,Math.round(sw/ratio));
 const sy=Math.min(h-sh,Math.max(0,Math.round(h*y-sh/2)));
 crop=[Math.round((w-sw)/2),sy,sw,sh];
 for(const box of [original,recon]){box.width=sw;box.height=sh}
 prism.width=sw+28;prism.height=sh+28;drawn=false;paint();
}
// Each glass surface refracts the two halves of the same decoded frame.
// Narrow strips approximate a rounded lens without CPU pixel reads or a GPU context.
function optics(){
 if(!drawn||!original.width||!original.height||!recon.width||!recon.height)return;
 const w=original.width,h=original.height,x=Math.round(+slider.value*.01*w);
 const pad=14;
 // Reflected edges reach under the curved corners. Zoom changes with distance to the glass edge.
 edge.save();edge.translate(pad,pad);
 edge.drawImage(original,-pad,-pad,w+pad*2,h+pad*2);
 edge.drawImage(recon,x,0,Math.max(1,w-x),h,x,-pad,Math.max(1,w-x)+pad,h+pad*2);
 for(const [surface,offset,len] of [[original,0,x],[recon,x,w-x]]){
  if(!len)continue;
  edge.save();edge.scale(1,-1);
  for(const [dy,dh,sy,sh] of [[0,4,0,2],[4,6,2,7],[10,4,9,14]]){
   edge.drawImage(surface,offset,sy,len,sh,offset,dy,len,dh);
   edge.drawImage(surface,offset,h-sy-sh,len,sh,offset,-h-dy-dh,len,dh)
  }
  edge.restore()
 }
 edge.save();edge.scale(-1,1);
 for(const [dx,dw,sx,sw] of [[0,4,0,2],[4,6,2,7],[10,4,9,14]]){
  edge.drawImage(x===0?recon:original,sx,0,sw,h,dx,-pad,dw,h+pad*2);
  edge.drawImage(x===w?original:recon,w-sx-sw,0,sw,h,-w-dx-dw,-pad,dw,h+pad*2)
 }
 edge.restore();edge.restore();
 const bound=(p,len)=>Math.max(0,Math.min(w-len,p));
 // A cylinder refracts the nearest strip from each side, reversing the image at the rim.
 for(const [t,n,sample,len] of [[0,7,0,2],[7,4,2,3],[11,3,5,6],[14,2,11,7]]){
  mirror.drawImage(original,bound(x+sample,len),0,len,h,16+t,0,n,360);
  mirror.drawImage(recon,bound(x-sample-len,len),0,len,h,16-t-n,0,n,360);
 }
 // Clear central lens with a stronger bend around the perimeter.
 const radius=Math.max(12,w*.045);
 chrome.save();chrome.translate(72,72);
 for(const [r,z] of [[73,1.6],[67,1.11],[62,.90],[56,.79],[48,.74]]){
  const a=radius*z;
  chrome.beginPath();chrome.arc(0,0,r,0,Math.PI*2);chrome.clip();
  chrome.drawImage(original,bound(x-a,a),h/2-a,a,a*2,-72,-72,72,144);
  chrome.drawImage(recon,bound(x,a),h/2-a,a,a*2,0,-72,72,144)
 }
 chrome.restore()
}
function showTime(){
 if(dragging)return;
 const t=v.currentTime||0,d=Number.isFinite(v.duration)?v.duration:5;
 timeline.max=d;timeline.value=t;
 timeline.style.setProperty('--v',100*t/d+'%');
 $('#elapsed').value=t.toFixed(1)+' / '+d.toFixed(1)+' s';
 timeline.setAttribute('aria-valuetext',t.toFixed(2)+' of '+d.toFixed(2)+' seconds');
}
function paint(){
 const el=v.readyState>=2&&!v.seeking?v:!drawn&&poster?.naturalWidth?poster:null;
 if(!crop||!el)return;
 const [x,y,w,h]=crop;
 left.drawImage(el,x,y,w,h,0,0,w,h);right.drawImage(el,x+clip.w,y,w,h,0,0,w,h);
 drawn=true;optics();showTime();
}
function divide(n){
 slider.value=n;stage.style.setProperty('--split',n+'%');
 const x=stage.clientWidth*n/100;
 $('.l',stage).hidden=x<(stage.clientWidth<450?83:122);$('.r',stage).hidden=stage.clientWidth-x<(stage.clientWidth<450?129:177);
 slider.setAttribute('aria-valuetext',Math.round(n)+' percent recorded video');
 optics()
}
function cancel(){
 if(request!==null){
  if(v.cancelVideoFrameCallback)v.cancelVideoFrameCallback(request);else cancelAnimationFrame(request);
  request=null
 }
}
function tick(){
 if(request!==null||!visible||v.paused)return;
 const callback=()=>{request=null;if(!v.paused&&visible){paint();tick()}};
 request=v.requestVideoFrameCallback?v.requestVideoFrameCallback(callback):requestAnimationFrame(callback)
}
function status(){
 run.innerHTML=icon(v.paused?'play':'pause');run.setAttribute('aria-label',v.paused?'Play scene':'Pause scene');
 if(v.paused){cancel();paint()}else tick()
}
// On a cold load let the initial type and glass layers settle on the real first frame.
// This applies only if the viewer appears immediately. Seeking and manual play always win.
let cold=performance.now()<1200;
if(cold)setTimeout(()=>{cold=false;sync()},Math.max(0,1200-performance.now()));
function sync(){
 if(cold&&!interacted&&visible)return;
 if(visible&&!document.hidden&&!stopped&&!dragging&&film.paused){
  v.playbackRate=+speed.value;
  if(v.paused)v.play().catch(()=>status());else tick()
 }else {v.pause();cancel()}
}
function choose(i){
 const n=++seq;
 cancel();v.pause();drawn=false;clip=clips[i];
 $('#clip-error').hidden=true;
 select(tabs,i);v.removeAttribute('src');v.load();
 poster=new Image();poster.onload=()=>{if(n===seq&&!drawn)paint()};
 poster.src='media/'+clip.key+'.jpg';
 v.loop=true;v.muted=true;v.defaultPlaybackRate=+speed.value;
 v.src='media/'+clip.key+'.mp4';
 v.onloadedmetadata=()=>{if(n===seq){v.playbackRate=+speed.value;showTime()}};
 v.onloadeddata=()=>{if(n===seq){paint();sync()}};
 v.onerror=()=>{if(n===seq&&v.hasAttribute('src'))$('#clip-error').hidden=false};
 v.load();fit();divide(i===0?53:50);showTime();sync()
}
v.onplay=v.onpause=status;v.onseeked=paint;
v.onended=()=>{v.currentTime=0;sync()};
v.ontimeupdate=showTime;
function interrupt(){
 interacted=true;if(job!==null){cancelAnimationFrame(job);job=null}
}
slider.oninput=()=>{interrupt();divide(+slider.value)};
slider.onpointerdown=interrupt;
run.onclick=()=>{cold=false;stopped=!v.paused;sync()};
speed.onchange=()=>{v.defaultPlaybackRate=v.playbackRate=+speed.value};
timeline.onpointerdown=()=>{cold=false;dragging=true;sync()};
timeline.oninput=()=>{
 if(!Number.isFinite(v.duration))return;
 const to=Math.min(+timeline.value,v.duration-1/60);
 timeline.style.setProperty('--v',100*to/v.duration+'%');
 v.currentTime=Math.max(0,to);
 $('#elapsed').value=to.toFixed(1)+' / '+v.duration.toFixed(1)+' s'
};
timeline.onchange=timeline.onpointerup=timeline.onpointercancel=timeline.onlostpointercapture=()=>{dragging=false;sync()};
tabs.forEach((b,i)=>b.onclick=()=>{interrupt();stopped=mediaReduce.matches;const bounds=stage.getBoundingClientRect();if(bounds.bottom<Math.min(260,bounds.height*.62)||bounds.top>innerHeight*.66)stage.scrollIntoView({block:'center'});choose(i)});
function welcome(){
 if(welcomed||interacted||mediaReduce.matches||!visible)return;
 welcomed=true;
 const start=performance.now();
 function move(t){
  if(interacted||!visible||mediaReduce.matches){job=null;return}
  const k=Math.min(1,(t-start)/2400);
  divide(53+19*Math.sin(Math.PI*k*2)*Math.sin(k*Math.PI));
  if(k<1)job=requestAnimationFrame(move)
 }
 job=requestAnimationFrame(move)
}
new ResizeObserver(()=>{fit();divide(+slider.value)}).observe(stage);
choose(0);
new IntersectionObserver(([e])=>{visible=e.intersectionRatio>.24;sync();if(visible)welcome()},{threshold:[0,.25,.55]}).observe(stage);

// Local demonstrations play only when visible. A deliberate pause survives scrolling.
const samples=all('video[data-media]'),near=new Set(),held=new Set(),requested=new Set();
function useMedia(el){
 if(!el.hasAttribute('src'))el.src='media/'+el.dataset.media+'.mp4';
 el.muted=true;el.defaultPlaybackRate=.5;el.playbackRate=.5
}
function reconcile(){
 sync();
 samples.forEach(el=>{
  if(document.hidden||!near.has(el)||held.has(el)||!film.paused||mediaReduce.matches&&!requested.has(el))el.pause();
  else{useMedia(el);if(el.paused)el.play().catch(()=>{})}
 })
}
const auto=new IntersectionObserver(events=>{
 for(const e of events)if(e.intersectionRatio>=.3)near.add(e.target);else near.delete(e.target);
 reconcile()
},{threshold:[0,.3,.65]});
for(const el of samples){
 const btn=$('[data-controls="'+el.id+'"]');
 el.onplay=el.onpause=()=>{
  btn.setAttribute('aria-label',(el.paused?'Play':'Pause')+(el.id==='edit'?' scene edit':' robot demonstration'));
  btn.innerHTML=icon(el.paused?'play':'pause')
 };
 el.onloadedmetadata=()=>{el.playbackRate=.5};
 btn.onclick=()=>{
  if(el.paused){useMedia(el);held.delete(el);requested.add(el);el.play().catch(()=>{})}
  else{held.add(el);requested.delete(el);el.pause()}
 };
 auto.observe(el)
}
function showRobot(n){
 const [k,title,text]=robotCases[n],r=$('#robot');
 select(all('.robotlist button'),n);
 $('#robotTitle').textContent=title;$('#robotText').textContent=text;
 $('#robotPanel').dataset.view=k;
 $('#liftResult').hidden=k!=='tumbler';
 r.setAttribute('aria-label',title+'. '+text);
 if(r.dataset.media===k)return;
 r.pause();held.delete(r);requested.delete(r);
 r.dataset.media=k;r.poster='media/'+k+'.jpg';r.defaultPlaybackRate=.5;r.src='media/'+k+'.mp4';r.load();
 reconcile()
}
const robotButtons=all('.robotlist button');
robotButtons.forEach((b,i)=>b.onclick=()=>showRobot(i));
const liftIndex=robotButtons.indexOf($('#tumbler-lift'));
showRobot(location.hash==='#tumbler-lift'?liftIndex:0);
addEventListener('hashchange',()=>{if(location.hash==='#tumbler-lift')showRobot(liftIndex)});
const steps=all('.decisions button');
steps.forEach((b,i)=>b.onclick=()=>{
 steps.forEach((btn,k)=>{btn.setAttribute('aria-expanded',String(k===i));$('#text'+k).hidden=$('#panel'+k).hidden=k!==i});
 const edit=$('#edit');
 if(i===0){if(edit.readyState)edit.currentTime=0;held.delete(edit)}
 else edit.pause()
});
const cinema=$('.cinema');
const start=()=>{film.controls=true;film.play().catch(()=>{trigger.hidden=false})};
film.controls=false;
trigger.onclick=start;$('#watch').onclick=start;
film.onplay=()=>{trigger.hidden=true;film.controls=true;reconcile()};
film.onpause=reconcile;
film.onended=()=>{film.controls=false;film.load();trigger.hidden=false;trigger.innerHTML=icon('replay')+'Replay film';reconcile()};
new IntersectionObserver(([e])=>{if(e.intersectionRatio<.16&&!film.paused)film.pause()},{threshold:[0,.16]}).observe(cinema);
document.addEventListener('visibilitychange',()=>{if(document.hidden)film.pause();reconcile()});
mediaReduce.addEventListener('change',()=>{stopped=mediaReduce.matches;requested.clear();reconcile()});
const copyBib=document.getElementById('copybib');
let resetBib;
copyBib.onclick=async()=>{
 const entry=document.getElementById('bibentry');
 clearTimeout(resetBib);
 try {
  await navigator.clipboard.writeText(entry.textContent);
  copyBib.textContent='Copied';
 } catch {
  const sel=window.getSelection(),r=document.createRange();
  r.selectNodeContents(entry);
  sel.removeAllRanges();
  sel.addRange(r);
  copyBib.textContent='Text selected';
 }
 resetBib=setTimeout(()=>copyBib.textContent='Copy BibTeX',2300);
};