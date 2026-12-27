'use strict';
const $=(q,scope=document)=>scope.querySelector(q);
const $$=(q,scope=document)=>[...scope.querySelectorAll(q)];
const icon=k=>'<svg aria-hidden="true" class="i"><use href="#i-'+k+'"></use></svg>';
$$('[data-icon]').forEach(i=>i.outerHTML=icon(i.dataset.icon));
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const menu=$('.menu'),nav=$('#nav');
function navigation(open){
 nav.classList.toggle('open',open);
 menu.setAttribute('aria-expanded',String(open));
 menu.setAttribute('aria-label',open?'Close navigation':'Open navigation');
}
menu.onclick=()=>navigation(!nav.classList.contains('open'));
document.addEventListener('click',e=>{if(!menu.contains(e.target))navigation(false)});
const videos=$$('video[data-clip]'), near=new Set, held=new Set;
const popup=$('#dialog'),stage=$('#viewer'),source=$('#source');
const range=$('#divider'),timeline=$('#scrub'),rate=$('#rate');
let sceneIndex=0,posterFrame=true;
const scenes=[
 // Media key, count, poster frame, loop in, width, height, normalized crop center.
 ['pitcher',81,51,46,600,600,.60,.78],
 ['desk',150,94,0,540,450,.54,.59],
 ['box',117,9,0,540,450,.55,.665],
 ['spatula',150,102,0,540,450,.50,.5],
 ['capsule',746,534,0,540,450,.47,.55]
];
const robots=[
 ['drive','Mobile dual arm · Programmed','The robot starts with the cup in hand. After an added 1.24 m drive, the gripper lifts the pitcher and tilts it 73° from vertical. We raise the path by 35 mm to clear the rim and test alignment without liquid.'],
 ['mouse','Panda · Programmed','The gripper starts open, approaches the mouse and closes. The recovered path guides a 457 mm transfer. The gripper still holds the mouse at the end.'],
 ['bottle','Allegro · Programmed','The four-finger hand starts with the capped bottle in its grasp. A virtual wrist tilts it over the bowl, bringing the cap closer to the center.'],
 ['policies','Panda and Allegro · Learned policies','Two policies learned from variations of a recovered spatula path. The Panda arm and the Allegro hand on a virtual wrist start with the handle already in their grasp. Only contact supports the can.']
];
function selected(els,i){els.forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)))}
function updateBtn(v){
 const b=$('[data-controls="'+v.id+'"]');
 if(!b)return;
 b.innerHTML=icon(v.ended?'replay':v.paused?'play':'pause');
 b.setAttribute('aria-label',(v.ended?'Replay ':v.paused?'Play ':'Pause ')+({source:'scene',robot:'simulation',hero:'preview',edit:'edit'})[v.id]);
}
function load(v){
 if(!v.hasAttribute('src'))v.src='media/'+v.dataset.clip+'.mp4';
 v.defaultMuted=v.muted=true;
 v.defaultPlaybackRate=v.playbackRate=Number(v.dataset.rate||1);
}
let dwell=0;
function resumeScene(){
 if(source.ended)source.currentTime=(scenes[sceneIndex][3]+.01)/30;
}
function play(v,manual=false){
 if(v===source&&autoHold&&!manual)return;
 if(v===source&&dwell){
  if(!manual)return;
  clearTimeout(dwell);dwell=0;
 }
 if(manual)held.delete(v);
 if(document.hidden||popup.open||(!manual&&(motion.matches||held.has(v)||!near.has(v))))return;
 load(v);
 if(v===source && posterFrame){
  source.preload='auto';
  posterFrame=false;
  source.currentTime=(sceneIndex===0?51:sceneIndex===4?475:0)/30;
 }
 if(v===source)resumeScene();
 v.play().catch(()=>updateBtn(v));
}
function pause(v){if(v===source){clearTimeout(dwell);dwell=0}held.add(v);v.pause()}
function visibility(){
 if(autoHold&&near.has(source)&&!document.hidden&&!popup.open)prime();
 videos.forEach(v=>{if(!near.has(v)||document.hidden||popup.open)v.pause();else play(v)});
}
let autoHold=!motion.matches;
const watcher=new IntersectionObserver(entries=>{
 for(const e of entries){
  const v=e.target===stage?source:e.target;
  if(e.isIntersecting&&e.intersectionRatio>=(v===source ? .48 : .23)){near.add(v);if(v===source&&autoHold&&!interacted)prime();else play(v)}
  else{near.delete(v);v.pause()}
 }
},{threshold:[0,.23,.48]});
videos.forEach(v=>{
 for(const evt of ['pause','play','ended'])v.addEventListener(evt,()=>updateBtn(v));
 v.addEventListener('loadedmetadata',()=>v.playbackRate=Number(v.dataset.rate||1));
 $('[data-controls="'+v.id+'"]').onclick=()=>v.paused?play(v,true):pause(v);
});
document.addEventListener('visibilitychange',visibility);
motion.addEventListener('change',()=>{autoHold=false;if(motion.matches){videos.forEach(v=>v.pause());if(!interacted)divide(49)}else visibility()});
const glass=$('.mirror'),ctx=$('#wipe').getContext('2d',{alpha:false});
const ambiance=$('#aura').getContext('2d',{alpha:false});
const pane=ctx.canvas,copy=$('#replica').getContext('2d',{alpha:false}),ec=$('#lens').getContext('2d',{alpha:false});
let still=new Image,requested=null,mirrorAnim=null,interacted=false,ready=false,firstReveal=false;
let crop=null,drawn=false;
function refract(){
 if(!drawn)return;
 const x=+range.value*pane.width/100,span=Math.min(17,Math.max(8,pane.width*.022));
 if(x<span||x>pane.width-span)return;
 ec.drawImage(pane,x-span,0,span,pane.height,0,0,8,360);
 ec.drawImage(copy.canvas,x,0,span,pane.height,8,0,8,360);
}
function paint(el){
 if(!crop||!el||(el===source&&source.readyState<2)||(el===still&&!still.naturalWidth))return;
 const [sx,sy,sw,sh,w]=crop;
 ctx.drawImage(el,sx,sy,sw,sh,0,0,sw,sh);
 copy.drawImage(el,sx+w,sy,sw,sh,0,0,sw,sh);
 if(!drawn||el===still){
  ambiance.drawImage(pane,0,0,5,5);ambiance.drawImage(copy.canvas,5,0,5,5);
 }
 drawn=true;
 refract();
 if(el===source&&source.currentTime>=1.69&&!firstReveal&&!interacted&&!motion.matches&&!ready){
  ready=true;requestAnimationFrame(()=>requestAnimationFrame(reveal));
 }
}
function repaint(){paint(!posterFrame&&source.readyState>=2&&!source.seeking?source:still)}
function size(){
 const r=glass.getBoundingClientRect();
 if(!r.width||!r.height)return;
 const s=scenes[sceneIndex],w=s[4],h=s[5],ratio=r.width/r.height;
 const focus=sceneIndex===0&&ratio<1.4;
 const sw=focus?Math.min(438,Math.round(h*ratio)):Math.min(w,Math.round(h*ratio)),sh=Math.min(h,Math.round(sw/ratio));
 const sx=focus?w-sw:Math.min(w-sw,Math.max(0,Math.round(w*s[6]-sw/2)));
 const sy=Math.min(h-sh,Math.max(0,Math.round(h*s[7]-sh/2)));
 crop=[sx,sy,sw,sh,w];
 pane.width=copy.canvas.width=sw;pane.height=copy.canvas.height=sh;drawn=false;
 repaint();
}
new ResizeObserver(size).observe(glass);
function prime(){
 if(source.hasAttribute('src')){
  if(source.readyState>=2&&!source.seeking)paint(source);
  return;
 }
 source.preload='auto';load(source);source.currentTime=51.03/30;
}
function releaseAuto(){if(autoHold){autoHold=false;play(source)}}
function divide(x){
 range.value=x;
 glass.style.setProperty('--edgepos',x+'%');
 range.setAttribute('aria-valuetext',Math.round(x)+' percent video');
 $('.mirror .left').hidden=x<(pane.width<510?24:15);
 $('.mirror .right').hidden=x>(pane.width<510?62:76);
 refract();
}
function takeOver(){
 if(autoHold&&!motion.matches)requestAnimationFrame(releaseAuto);
 interacted=true;
 if(mirrorAnim!==null){cancelAnimationFrame(mirrorAnim);mirrorAnim=null}
}
function reveal(){
 if(firstReveal||interacted)return;
 if(motion.matches||document.hidden||popup.open||!near.has(source)){ready=false;divide(49);return}
 firstReveal=true;
 let prev=0,elapsed=0;
 const curve=u=>(1-Math.cos(Math.PI*u))/2;
 function sweep(t){
  if(interacted)return;
  if(motion.matches||!near.has(source)||document.hidden||popup.open){divide(49);mirrorAnim=null;return}
  if(prev)elapsed+=Math.max(0,Math.min(55,t-prev));
  prev=t;
  if(elapsed>300&&autoHold){autoHold=false;play(source)}
  const u=Math.min(1,elapsed/1760);
  divide(u<.62?96-78*curve(u/.62):18+31*curve((u-.62)/.38));
  mirrorAnim=u<1?requestAnimationFrame(sweep):null;
 }
 mirrorAnim=requestAnimationFrame(sweep);
}
range.oninput=()=>{takeOver();divide(+range.value)};
range.ondblclick=()=>divide(50);
range.onkeydown=e=>{
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
  e.preventDefault();divide(Math.min(100,Math.max(0,+range.value+(e.key==='ArrowRight'?2:-2))));
 }
};
for (const evt of ['pointerdown','keydown','focusin'])stage.addEventListener(evt,takeOver,true);
source.onended=()=>{
 if(held.has(source)||motion.matches)return;
 // Hold at the final observed pose instead of creating a reverse motion.
 clearTimeout(dwell);
 dwell=setTimeout(()=>{dwell=0;play(source)},sceneIndex===0?2600:1250);
};
function showTime(frame){
 const total=scenes[sceneIndex][1];frame=Math.max(0,Math.min(frame,total-1));
 $('#time').textContent=(frame/30).toFixed(1)+' / '+(total/30).toFixed(1)+' s';
 timeline.value=frame;timeline.style.setProperty('--portion',frame/(total-1)*100+'%');
 timeline.setAttribute('aria-valuetext',(frame/30).toFixed(2)+' seconds');
}
function present(t){
 if(posterFrame||source.seeking||source.readyState<2)return;
 paint(source);if(requested===null)showTime(Math.floor(t*30+.002));
}
if('requestVideoFrameCallback' in source){
 const render=(now,meta)=>{present(meta.mediaTime);source.requestVideoFrameCallback(render)};
 source.requestVideoFrameCallback(render);
}else{
 const render=()=>{if(!source.paused){present(source.currentTime);requestAnimationFrame(render)}};
 source.addEventListener('play',render);
}
source.addEventListener('loadeddata',()=>present(source.currentTime));
source.addEventListener('seeked',()=>{if(sceneIndex===0&&autoHold&&!interacted&&source.currentTime>=1.69)posterFrame=false;requested=null;present(source.currentTime)});
function seek(frame){
 posterFrame=false;requested=frame;showTime(frame);source.preload='auto';load(source);
 source.currentTime=(frame+.08)/30;
}
timeline.addEventListener('input',()=>{pause(source);seek(Number(timeline.value))});
timeline.addEventListener('pointerdown',()=>pause(source));
rate.onchange=()=>{source.dataset.rate=rate.value;source.playbackRate=Number(rate.value)};
const sceneBtns=$$('#scenes button');
function changeScene(i,initial=false){
 if(!initial&&i===sceneIndex)return;
 if(!initial)takeOver();
 clearTimeout(dwell);dwell=0;sceneIndex=i;drawn=false;
 const [key,count,start]=scenes[i];
 selected(sceneBtns,i);requested=null;
 $('#scenes').style.setProperty('--which',i);
 if(!initial){source.pause();source.removeAttribute('src');source.preload='none';source.load();held.delete(source)}
 source.dataset.clip=key;posterFrame=true;source.dataset.rate=rate.value;
 timeline.max=count-1;showTime(start);
 const target=new Image;still=target;
 target.onload=()=>{if(target===still)size()};target.src='media/'+key+'.jpg';
 if(!initial){
  size();
  if(!motion.matches&&near.has(source))play(source);
 }
}
sceneBtns.forEach((b,i)=>b.onclick=()=>changeScene(i));
changeScene(0,true);size();divide(motion.matches?49:96);
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!popup.open&&nav.classList.contains('open')){navigation(false);menu.focus()}
});
function open(title,elem){
 $('#dialogTitle').textContent=title;
 $('#content').replaceChildren(elem);
 popup.showModal();popup.scrollTop=0;visibility();
}
popup.querySelector('.quit').onclick=()=>popup.close();
popup.addEventListener('click',e=>{if(e.target!==popup)return;const b=popup.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)popup.close()});
popup.addEventListener('close',()=>{const v=$('video',popup);if(v){v.pause();v.removeAttribute('src');v.load()}$('#content').replaceChildren();visibility()});
function film(){
 const box=document.createElement('div');
 box.className='cinema';
 box.innerHTML='<div class="port"><video muted playsinline aria-label="ActMirror research film"></video></div><div class="spoken"><span></span><p></p></div><div class="transport"><button class="toggle" aria-label="Play film">'+icon('play')+'</button><input type="range" class="pos" min="0" max="44" step="0.0333333333" value="0" aria-label="Seek through the film"><output>0:00 / 0:44</output><button class="grow" aria-label="Expand film">'+icon('open')+'</button></div>';
 const layout=document.createElement('div');
 layout.className='plate';
 layout.innerHTML='<b><img src="media/mark.svg" alt="">ActMirror</b><div><strong></strong><em></em><small></small></div><p></p>';
 $('strong',layout).textContent=$('.subtitle').textContent;
 $('em',layout).textContent=$$('.authors a').map(a=>a.textContent).join(' · ');
 $('small',layout).textContent=$('.school').textContent;
 $('p',layout).textContent=filmCues.at(-1)[2];
 const face=document.createElement('div');
 face.className='screen';
 face.append($('.port',box),$('.spoken',box),layout);
 box.prepend(face);
 const v=$('video',box),bar=$('.pos',box),t=$('.toggle',box),grow=$('.grow',box);
 const stamp=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
 let cue=-1,resume=false;
 function update(time){
  const frame=Math.min(1319,Math.floor(time*30+.002));
  let n=0;
  while(n<filmCues.length-1&&filmCues[n+1][0]<=frame)n++;
  if(n!==cue){
   cue=n;
   box.classList.toggle('titleCard',frame<filmCues[1][0]);
   box.classList.toggle('creditsEnd',frame>=filmCues.at(-1)[0]);box.classList.toggle('openingFilm',frame>=filmCues[1][0]&&frame<filmCues[2][0]);$('.spoken span',box).textContent=filmCues[n][1];
   $('.spoken p',box).textContent=filmCues[n][2];
  }
  bar.value=time;
  bar.style.setProperty('--portion',(100*time/bar.max)+'%');
  const at=v.ended?'0:44':stamp(time);
  bar.setAttribute('aria-valuetext',at);
  $('output',box).textContent=at+' / 0:44';
 }
 const toggle=()=>v.paused?v.play().catch(()=>{}):v.pause();
 t.onclick=v.onclick=toggle;
 face.onclick=e=>{if(e.target!==v&&layout.offsetHeight)toggle()};
 ['play','pause','ended'].forEach(k=>v.addEventListener(k,()=>{
   t.innerHTML=icon(v.paused?'play':'pause');
   t.setAttribute('aria-label',v.ended?'Replay film':v.paused?'Play film':'Pause film');
 }));
 for(const k of ['timeupdate','seeked','pause','loadeddata','ended'])v.addEventListener(k,()=>update(v.currentTime));
 if(v.requestVideoFrameCallback){
  const render=(now,meta)=>{
   if(!v.isConnected)return;
   if(!v.paused&&!v.seeking)update(meta.mediaTime);
   v.requestVideoFrameCallback(render);
  };
  v.requestVideoFrameCallback(render);
 }
 function seek(time){
  v.currentTime=Math.max(0,Math.min(Number(bar.max)-.001,time));update(v.currentTime);
 }
 bar.onpointerdown=()=>{resume=!v.paused;v.pause()};
 bar.oninput=()=>seek(+bar.value);
 const release=()=>{if(resume)v.play().catch(()=>{});resume=false};
 bar.onchange=release;bar.onpointerup=release;bar.onpointercancel=release;
 box.onkeydown=e=>{
  if(e.target===bar)return;
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();seek(v.currentTime+(e.key==='ArrowLeft'?-5:5))}
  if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();toggle()}
 };
 grow.onclick=async()=>{
  try{
   if(document.fullscreenElement){await document.exitFullscreen();return}
   if(box.requestFullscreen){await box.requestFullscreen();return}
  }catch{}
  popup.classList.toggle('theater');
  grow.setAttribute('aria-label',popup.classList.contains('theater')?'Restore film size':'Expand film');
 };
 box.onfullscreenchange=()=>grow.setAttribute('aria-label',document.fullscreenElement?'Exit full screen':'Expand film');
 popup.classList.add('film');
 popup.addEventListener('close',()=>popup.classList.remove('film','theater'),{once:true});
 v.src='media/film.mp4';v.muted=true;update(0);
 open('ActMirror · From video to robot simulation',box);t.focus({preventScroll:true});
 v.play().catch(()=>{});
}
$$('[data-film]').forEach(b=>b.onclick=film);
const botBtns=$$('.robotlist button'),rob=$('#robot');
function setRobot(i,initial=false){
 const [key,title,desc]=robots[i];
 selected(botBtns,i);
 if(!initial){rob.pause();rob.removeAttribute('src');rob.poster='media/'+key+'.jpg';rob.load();held.delete(rob)}
 rob.dataset.clip=key;
 $('#robotTitle').textContent=title;$('#robotText').textContent=desc;
 $('#robotPanel').classList.toggle('policy',key==='policies');
 if(!initial)play(rob);
}
botBtns.forEach((b,i)=>b.onclick=()=>setRobot(i));
setRobot(0,true);
for(const v of videos)watcher.observe(v===source?stage:v);
const stepBtns=$$('.decisions button');
function chooseStep(i){
 stepBtns.forEach((b,k)=>{
  b.setAttribute('aria-expanded',String(k===i));
  $('#text'+k).hidden=k!==i;
  $('#panel'+k).hidden=k!==i;
 });
 const edit=$('#edit');
 if(i!==0)edit.pause();
 else if(edit.hasAttribute('src')){
  edit.currentTime=0;
  held.delete(edit);
  if(!motion.matches)play(edit,true);
 }
}
stepBtns.forEach((b,i)=>b.onclick=()=>chooseStep(i));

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
