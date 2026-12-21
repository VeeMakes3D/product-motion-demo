/* Chapter navigation and lightweight examples from the Blender session.
   All interactions stay within this frame. Media loads on demand. */
'use strict';
(() => {
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const nav=$('.contents');
const top=$('#studio');
const links=$$('.contents a');
const chapters=links.map(a=>$(a.hash));
let pending=0,active=-1;
function updateNavigation(){
  pending=0;
  const stuck=top.getBoundingClientRect().bottom<=1;
  nav.classList.toggle('stuck',stuck);
  let index=0;
  if(stuck){
    const y=nav.offsetHeight+Math.min(98,window.innerHeight*.18);
    for(let i=1;i<chapters.length;i++){
      if(chapters[i].getBoundingClientRect().top<=y)index=i;
    }
    if(window.scrollY+window.innerHeight>=document.documentElement.scrollHeight-2)index=links.length-1;
  }
  if(active===index)return;
  active=index;
  links.forEach((a,i)=>{
    if(i===index&&i>0)a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  });
}
function onMove(){if(!pending)pending=requestAnimationFrame(updateNavigation)}
window.addEventListener('scroll',onMove,{passive:true});
window.addEventListener('resize',onMove);
window.addEventListener('pageshow',onMove);
updateNavigation();
$$('.contents a,.end-mark a').forEach(a=>a.addEventListener('click',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
  e.preventDefault();
  const target=$(a.hash);
  const offset=target===top?0:Math.ceil(target.getBoundingClientRect().top+scrollY-nav.offsetHeight);
  const smooth=!reduced.matches&&Math.abs(scrollY-offset)<innerHeight*2;
  target.setAttribute('tabindex','-1');
  target.focus({preventScroll:true});
  window.scrollTo({top:offset,behavior:smooth?'smooth':'instant'});
}));

// Give the presets the full width of the frame, including on small phones.
window.PMReels=function(initial,setIcon){
  const choices=$$('.film-grid figure'),strip=$('#reelSelect'),film=$('#reelFilm');
  const error=$('#reelError'),subtitle=$('#reelNote');
  const rail=$('#reelTime'),play=$('#reelPlay'),rate=$('#reelRate'),clock=$('#reelClock');
  let current=initial,serial=0,tick=0,speed=1;
  film.controls=false;
  function status(){
    const moving=!film.paused&&!film.ended;
    setIcon(play,moving?'pause':'play',16);
    play.setAttribute('aria-label',moving?'Pause clip':film.ended?'Replay clip':'Play clip');
    cancelAnimationFrame(tick);
    if(moving)update();
  }
  function update(){
    if(Number.isFinite(film.duration)){
      const frame=Math.min(Math.round(film.currentTime*30),+rail.max);
      rail.value=frame;
      rail.style.setProperty('--progress',100*frame/Number(rail.max)+'%');
      const text=film.currentTime.toFixed(1)+' / '+film.duration.toFixed(1)+' s';
      if(clock.textContent!==text){
        clock.textContent=text;
        rail.setAttribute('aria-valuetext',film.currentTime.toFixed(1)+' of '+film.duration.toFixed(1)+' seconds');
      }
    }
    cancelAnimationFrame(tick);
    if(!film.paused&&!film.ended)tick=requestAnimationFrame(update);
  }
  function start(){
    if(film.ended)film.currentTime=0;
    film.playbackRate=speed;
    const id=serial;
    film.play().catch(e=>{if(id===serial&&!['AbortError','NotAllowedError'].includes(e.name))error.hidden=false});
  }
  function toggle(){
    if(film.error){select(current);return}
    if(film.paused)start();else film.pause();
  }
  film.onloadedmetadata=()=>{
    rail.max=Math.max(1,Math.round(film.duration*30)-1);
    rail.disabled=false;
    update();
  };
  film.onplaying=status;film.onpause=status;film.onseeked=update;film.onended=()=>{status();update()};
  play.onclick=film.onclick=toggle;
  rail.oninput=()=>{
    if(!Number.isFinite(film.duration))return;
    film.pause();film.currentTime=+rail.value/30;update();
  };
  rate.onclick=()=>{
    speed=speed===1 ? .5 : 1;
    film.playbackRate=speed;rate.textContent=speed+'×';
    rate.title=speed===1?'Play at half speed':'Play at normal speed';
    rate.setAttribute('aria-label',rate.title);
  };
  const buttons=choices.map((fig,i)=>{
    const b=document.createElement('button');
    b.textContent=fig.querySelector('h3').textContent;
    b.onclick=()=>select(i);
    strip.append(b);return b;
  });
  function select(i){
    const id=++serial;
    film.pause();
    rail.value=0;rail.disabled=true;rail.style.setProperty('--progress','0%');
    rail.removeAttribute('aria-valuetext');clock.textContent='';
    current=(i+choices.length)%choices.length;
    const card=choices[current];
    const path='assets/story/'+card.querySelector('[data-clip]').dataset.clip;
    const title=buttons[current].textContent;
    $('#context').textContent='Direction presets  /  '+(current+1)+' of '+choices.length;
    $('#modalTitle').textContent=title;
    subtitle.textContent=card.querySelector('p').textContent;
    film.setAttribute('aria-label',title+' preset. '+subtitle.textContent);
    buttons.forEach((b,n)=>b.setAttribute('aria-pressed',String(current===n)));
    error.hidden=true;
    error.querySelector('a').href=path+'.mp4';
    film.poster=path+'.webp';film.muted=true;
    film.onerror=()=>{if(id===serial)error.hidden=false};
    film.src=path+'.mp4';
    start();
  }
  $('#prevReel').onclick=()=>select(current-1);
  $('#nextReel').onclick=()=>select(current+1);
  $('#retryReel').onclick=()=>select(current);
  select(initial);
  return {
    key(e){
      if(e.target===rail){
        if(e.code==='Space'){e.preventDefault();toggle()}
        return;
      }
      if(!['ArrowRight','ArrowLeft'].includes(e.key))return;
      e.preventDefault();select(current+(e.key==='ArrowRight'?1:-1));
      if(e.target.closest('#reelSelect'))buttons[current].focus({preventScroll:true});
    },
    close(){
      ++serial;cancelAnimationFrame(tick);
      film.onerror=film.onplaying=film.onpause=film.onseeked=film.onended=film.onloadedmetadata=null;
      film.pause();film.removeAttribute('src');film.load();
    }
  };
};
// Inline Blender footage is silent. Only play it while its control is in view.
const media=[];
function quiet(except=null){
  for(const clip of media)if(clip!==except&&!clip.paused)clip.pause();
}
const viewer='IntersectionObserver' in window?new IntersectionObserver(entries=>{
  for(const item of entries)if(!item.isIntersecting)item.target.querySelector('video').pause();
}):null;
for(const box of $$('.screen-take .clip')){
  const clip=box.querySelector('video'),button=box.querySelector('button');
  const bar=box.querySelector('.clip-meter'),fail=box.querySelector('.clip-error');
  const name=button.dataset.label,url='assets/story/'+box.dataset.clip+'.mp4';
  let increment=0;
  function status(playing){
    box.classList.toggle('playing',playing);
    button.setAttribute('aria-label',(playing?'Pause ':clip.ended?'Replay ':'Play ')+name);
    cancelAnimationFrame(increment);
    if(playing)progress();
  }
  function progress(){
    bar.style.transform='scaleX('+((clip.currentTime/clip.duration)||0)+')';
    if(!clip.paused&&!clip.ended)increment=requestAnimationFrame(progress);
  }
  function problem(){
    status(false);clip.hidden=true;fail.hidden=false;
    bar.style.transform='scaleX(0)';
    button.setAttribute('aria-label','Retry '+name);
  }
  function start(){
    quiet(clip);
    const b=box.getBoundingClientRect(),barHeight=nav.offsetHeight;
    if(b.bottom>innerHeight-6||b.top<barHeight){
      const y=b.top+scrollY-barHeight-Math.max(6,(innerHeight-barHeight-b.height)/2);
      window.scrollTo({top:Math.round(y),behavior:reduced.matches?'instant':'smooth'});
    }
    clip.muted=true;
    if(!clip.hasAttribute('src')||clip.error)clip.src=url;
    if(clip.ended)clip.currentTime=0;
    fail.hidden=true;
    clip.play().catch(error=>{if(error.name!=='AbortError')problem()});
  }
  button.addEventListener('click',()=>clip.paused?start():clip.pause());
  clip.addEventListener('playing',()=>{
    if(document.hidden||$('#modal').open){clip.pause();return}
    quiet(clip);clip.hidden=false;status(true);
  });
  clip.addEventListener('pause',()=>status(false));
  clip.addEventListener('ended',()=>{
    status(false);clip.hidden=true;
    bar.style.transform='scaleX(0)';
  });
  clip.addEventListener('error',problem);
  media.push(clip);
  viewer?.observe(box);
}
document.addEventListener('studio-open',()=>quiet());
document.addEventListener('visibilitychange',()=>{if(document.hidden)quiet()});
window.addEventListener('pagehide',()=>quiet());

const root='assets/story/';
const scene=$('#detailImage'),target=$('.spring-target'),label=$('#detailNote');
const boardAlt=scene.alt,boardNote=label.textContent;
function setDetail(key){
  const spring=key==='spring';
  scene.src=root+key+'.webp';
  scene.alt=spring?'Close-up of the copper-coloured return spring, filmed with Film selection.':boardAlt;
  if(document.activeElement===target&&spring)$('[data-detail="spring"]').focus({preventScroll:true});
  target.hidden=spring;
  label.textContent=spring?'03  /  Return spring':boardNote;
  for(const b of $$('[data-detail]'))b.setAttribute('aria-pressed',String(b.dataset.detail===key));
}
target.onclick=()=>setDetail('spring');
for(const b of $$('[data-detail]'))b.onclick=()=>setDetail(b.dataset.detail);

// A few views of one offline review. The public site never includes the meshes.
const reviews=$$('[data-review]'),captures=$$('#reviewShots img');
for(const button of reviews)button.addEventListener('click',()=>{
  const i=Number(button.dataset.review);
  captures.forEach((pic,index)=>{pic.hidden=index!==i});
  reviews.forEach((other,index)=>other.setAttribute('aria-pressed',String(index===i)));
});

// Each combination has its own render. Do not crop the widescreen result to fit.
const rolls={wide:'−66°',tall:'−18°',square:'−43°',poster:'−34°'};
const looks={model:'Model on Slate',studio:'Studio on Slate',print:'Print on Mist',carbon:'Carbon on Sand',signal:'Signal on Ink'};
const sizes={wide:'16:9 widescreen',tall:'9:16 vertical',square:'1:1 square',poster:'4:5 portrait'};
const source=$('#lookImage'),caption=$('#lookLabel'),note=$('#lookError');
const choices=$$('.swatches button,.formats button');
let finish='model',ratio='wide',generation=0;
async function preview(){
  const id=++generation,name=looks[finish]+' · '+sizes[ratio];
  note.hidden=true;
  for(const b of choices)b.setAttribute('aria-pressed',String(b.dataset.finish===finish||b.dataset.ratio===ratio));
  const test=new Image();
  source.parentElement.setAttribute('aria-busy','true');
  try{
    await new Promise((resolve,reject)=>{
      test.onload=resolve;test.onerror=reject;
      test.src=root+'finish-'+finish+'-'+ratio+'.webp';
    });
    if(id!==generation)return;
    if(source.src!==test.src||!source.naturalWidth)source.src=test.src;
    source.alt='Pulse 01 exploded view. '+name+'.';
    caption.textContent=name+' · '+rolls[ratio];
  }catch{
    if(id!==generation)return;
    note.hidden=false;
    caption.textContent='Could not load '+name+'.';
  }finally{
    if(id===generation)source.parentElement.removeAttribute('aria-busy');
  }
}
for(const b of choices)b.onclick=()=>{
  if(b.getAttribute('aria-pressed')==='true'&&note.hidden)return;
  if(b.dataset.finish)finish=b.dataset.finish;
  if(b.dataset.ratio)ratio=b.dataset.ratio;
  preview();
};
$('#reloadLook').onclick=preview;
})();
