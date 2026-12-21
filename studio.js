/* Product Motion — standalone, offline-capable player. Built to be framed. */
'use strict';
(() => {
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const clamp = (x,a=0,b=1) => Math.max(a,Math.min(b,x));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const save = navigator.connection?.saveData;
const shots = window.MOTION_SHOTS;
const hits = window.MOTION_HITS = Object.create(null);
const products = {
  pulse:{name:'Pulse 01',noun:'audio dial',hero:4,roll:1,kind:'a'},
  optic:{name:'Optic 35',noun:'camera lens',hero:5,roll:-1,kind:'a'},
  switch:{name:'Key switch',noun:'mechanical key switch',hero:3,roll:1,kind:'a'}
};
const shapes = {
  stack:['Stack','Separate the layers along one axis.'],
  spread:['Spread','Make space around the focus part.'],
  arc:['Arc','Fan the parts into a semicircle.'],
  atlas:['Atlas','Give each part its own cell.'],
  orbit:['Orbit ring','Arrange parts around a focal point.'],
  wings:['Wings','Open into two staggered columns.'],
  decks:['Decks','Lift groups together in layers.'],
  burst:['Burst','Move parts out from the centre.'],
  reveal:['Reveal','Move covers away from a chosen part.']
};
const glyphs={
  play:'<path fill="currentColor" stroke="none" d="M5 4.2C5 2.7 6.4 2 7.6 2.7l13.1 7.8a1.75 1.75 0 0 1 0 3L7.6 21.3C6.4 22 5 21.3 5 19.8Z"/>',
  pause:'<g fill="currentColor" stroke="none"><rect x="5" y="4" width="5" height="16" rx="1.5"/><rect x="14" y="4" width="5" height="16" rx="1.5"/></g>',
  cube:'<path d="M3 7 12 2l9 5v10l-9 5-9-5ZM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.4" stroke-width="2.1"/>',
  x:'<path d="M5 5 19 19M5 19 19 5"/>',
  focus:'<path d="M3 9V5q0-2 2-2h4m6 0h4q2 0 2 2v4M3 15v4q0 2 2 2h4m6 0h4q2 0 2-2v-4"/><circle cx="12" cy="12" r="4"/>',
  muted:'<path d="m11 4-6 5H2v6h3l6 5zM16 9l6 6m-6 0 6-6"/>',
  sound:'<path d="m11 4-6 5H2v6h3l6 5zM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  plus:'<path d="M5 12h14M12 5v14" stroke-width="2.4"/>',
  prev:'<path d="m15 5-7 7 7 7"/>',
  next:'<path d="m9 5 7 7-7 7"/>',
  check:'<path d="m4 12 5 5L20 6" stroke-width="2.5"/>',
  grid:'<g fill="currentColor" stroke="none">'+Array.from({length:9},(_,i)=>'<rect x="'+(2+i%3*7.5)+'" y="'+(2+Math.floor(i/3)*7.5)+'" width="5" height="5" rx="1"/>').join('')+'</g>',
  drag:'<path d="m6 6-5 6 5 6M18 6l5 6-5 6M1 12h22"/>',
  zoom:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5M7 10.5h7m-3.5-3.5v7"/>',
  rewind:'<path d="m3 4 0 6 6 0M3.5 10a9 9 0 1 1 .5 6"/>'
};
const sizes={play:14,info:16,focus:17,cube:18,drag:19,grid:15,plus:14,zoom:17,x:22,check:16};
const icon = (name,sz=sizes[name]||19) => '<svg aria-hidden="true" width="'+sz+'" height="'+sz+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round">'+glyphs[name]+'</svg>';
function setIcon(el,name,sz){el.dataset.icon=name;el.innerHTML=icon(name,sz)}
function paintIcons(root){$$('[data-icon]',root).forEach(el=>setIcon(el,el.dataset.icon))}
const dots = (pts,r=2) => pts.map(([x,y,k=1])=>'<circle fill="currentColor" stroke="none" cx="'+x+'" cy="'+y+'" r="'+(r*k)+'"/>').join('');
const diagrams = {
  stack:'<path d="m3 8 13-5 13 5-13 5z" fill="currentColor" stroke-width="1"/><path d="m3 14 13 5 13-5M3 20l13 5 13-5"/>',
  spread:dots([[16,14,1.32],[4,12,.9],[23,4,.95],[27,18,.93],[10,23,.92],[12,5,.64]],2.65),
  arc:'<path d="M4 18 16 24 8 9m8 15V5m0 19 8-15m-8 15 12-6" opacity=".65" stroke-width="1.5"/>'+dots([[4,18],[8,9],[16,5],[24,9],[28,18]],2.5),
  atlas:[4,18,4,18].map((x,i)=>'<rect x="'+x+'" y="'+(i<2?3:15)+'" width="10" height="9" rx="2.2" fill="currentColor" opacity="'+(i==2?.57:1)+'" stroke="none"/>').join(''),
  orbit:dots(Array.from({length:8},(_,i)=>[16+11*Math.cos(i*Math.PI/4),14+11*Math.sin(i*Math.PI/4)]).concat([[16,14,1.65]]),2.05),
  wings:'<path d="M4 5h9m6 3h9M4 13h9m6 3h9M4 21h9m6 3h9" stroke-width="4"/>',
  decks:'<path d="m4 9 24-5M4 17l24-5M4 25l24-5"/>'+dots([[9,8],[22,13.3],[14,23]],2.6),
  burst:'<path d="m16 10 1-7m3 9 7-4m-7 9 6 4m-12-3-3 7m1-12L5 9" stroke-width="1.65"/>'+dots([[16,14,1.45],[17,3],[27,8],[26,21],[11,25],[5,9]],2.16),
  reveal:'<path d="M9 4H4v20h5m14 0h5V4h-5"/><circle cx="16" cy="14" r="6"/>'+dots([[16,14]],1.9)
};
function glyph(q){return '<svg width="32" height="28" viewBox="0 0 32 28" stroke-width="2.15" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor" aria-hidden="true">'+diagrams[q]+'</svg>'}
paintIcons(document);
const live=$('#live'), monitor=$('#monitor'), canvas=$('#frame'), ctx=canvas.getContext('2d'), glint=$('#glint'), pen=glint.getContext('2d');
const pin=$('#pin'), mark=$('#focusMark'), hoverName=$('#partHint'), firstShot=$('#poster');
const slider=$('#position'), play=$('#play'), speed=$('#speed'), sound=$('#sound'), modal=$('#modal');
const pending=$('#pending'), retry=$('#resourceError');
const pathContext=document.createElement('canvas').getContext('2d');
const range=53;
let current=null, geometry=null, requested='', running=false, pendingTimer=0, generation=0, inView=true;
let pos=range, dir=-1, rate=1, pausedUntil=0, last=0, clockID=0, intent='loop', mapped=-1;
let gesture=null, pointing=-1, isQuiet=true, audio=null, onDeck=null;
const say = text => {live.textContent=text};
const playSpeed=[1,1.5,2,.5];
const asset=(model,layout)=>'assets/'+model+'/'+layout+'/';
for(const q of Object.keys(shapes)){
  const b=document.createElement('button');
  b.dataset.layout=q;b.type='button';
  b.innerHTML=glyph(q)+'<span>'+shapes[q][0]+'</span>';
  b.title=shapes[q][1];
  b.addEventListener('click',()=>switchTo(onDeck?.model||current.model,q));
  $('#layoutStrip').append(b);
}
function ui(model,layout){
  const chosen=products[model],n=shots[model].parts.length;
  const first=Object.keys(shapes).slice(0,4);
  const visible=[...first,first.includes(layout)?'orbit':layout];
  $$('[data-layout]').forEach(b=>{
    b.setAttribute('aria-pressed',String(b.dataset.layout===layout));
    b.dataset.narrow=visible.includes(b.dataset.layout)?'show':'hide';
  });
  $$('[data-model]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.model===model)));
  $('#layoutNote').textContent=shapes[layout][1];
  $('#partCount').textContent=n;
  $('#parts').setAttribute('aria-label','Browse close-ups of all '+n+' parts');
  canvas.setAttribute('aria-label',chosen.name+' · '+n+' parts in the '+shapes[layout][0]+' layout. Drag horizontally or use the assembly slider. Choose Close-ups to inspect parts.');
  $('#stage').dataset.shot=model+'-'+layout;
}
function tone(f=700,vol=.032,duration=.045){
  if(isQuiet||!audio||audio.state!=='running')return;
  const now=audio.currentTime, source=audio.createOscillator(), gain=audio.createGain();
  source.type='sine';source.frequency.setValueAtTime(f,now);
  source.frequency.exponentialRampToValueAtTime(f*.56,now+duration);
  gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(vol,now+.002);
  gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
  source.connect(gain).connect(audio.destination);source.start(now);source.stop(now+duration+.01);
}
function click(){tone(920,.045,.038);tone(225,.045,.068)}
sound.hidden=!(window.AudioContext||window.webkitAudioContext);
sound.onclick=async()=>{
  try{
    if(!audio)audio=new (window.AudioContext||window.webkitAudioContext)();
    if(audio.state==='suspended')await audio.resume();
    isQuiet=!isQuiet;
    setIcon(sound,isQuiet?'muted':'sound');
    sound.setAttribute('aria-pressed',String(!isQuiet));
    sound.title=isQuiet?'Turn on interface sounds':'Turn off interface sounds';
    click();
  }catch{isQuiet=true;sound.hidden=true;say('Interface audio is unavailable.')}
};
function loadImage(path,priority='auto'){
  return new Promise((resolve,reject)=>{
    const img=new Image();
    img.decoding='async';img.fetchPriority=priority;
    img.onload=async()=>{try{await img.decode()}catch{}resolve(img)};
    img.onerror=()=>reject(Error('Unavailable media'));
    img.src=path;
  });
}
function setPending(wait,immediate=false){
  clearTimeout(pendingTimer);pendingTimer=0;
  if(!wait){pending.hidden=true;return}
  if(immediate)pending.hidden=false;
  else pendingTimer=setTimeout(()=>{pending.hidden=false},350);
}
function regions(q){
  const apply=()=>{
    if(!hits[q.key]||q.disposed)return;
    q.map=hits[q.key].map(o=>o?{x:o[0],y:o[1],path:new Path2D(o[2])}:null);
    if(q===current)paintMark();
  };
  if(hits[q.key]){apply();return}
  const script=document.createElement('script');
  script.src=q.base+'hit.js';script.async=true;
  script.onload=()=>{apply();script.remove()};
  script.onerror=()=>script.remove();
  document.head.append(script);
}
const hasShot=()=>current&&!current.disposed;
function shot(model,layout){
  const data=shots[model].shots[layout];
  const q={model,layout,key:model+'/'+layout,base:asset(model,layout),data,poster:null,map:null,sheets:[],ready:0,broken:false,disposed:false,loading:false,mode:monitor.clientWidth<=520||save?'m':'l'};
  regions(q);
  return q;
}
function dispose(q){
  if(!q)return;
  q.disposed=true;q.sheets=[];q.poster=null;q.map=null;
}
async function prepare(q,urgent=false){
  if(!q||q.disposed||q.loading||q.ready===6||q.broken||(!urgent&&(!inView||document.hidden||modal.open||save)))return;
  q.loading=true;
  // Load broad coverage first. Each new sheet fills the gaps between previous poses.
  const order=[0,3,1,4,2,5].filter(i=>!q.sheets[i]);
  if(Number.isInteger(q.priority)&&order.includes(q.priority)){
    order.splice(order.indexOf(q.priority),1);order.unshift(q.priority);
  }
  async function worker(){
    while(order.length&&!q.disposed&&!q.broken&&(urgent||(inView&&!document.hidden&&!modal.open))){
      const k=order.shift();
      let image;
      try{image=await loadImage(q.base+q.mode+k+'.webp',urgent?'high':'low')}
      catch{
        if(!q.disposed)q.broken=true;
        break;
      }
      if(q.disposed)return;
      q.sheets[k]=image;q.ready++;
      if(q===current){
        if(!onDeck&&q.ready>=(running?3:1))setPending(false);
        if(pos<range&&mapped!==pos)draw();
      }
    }
  }
  await Promise.all([worker(),worker()]);
  q.loading=false;
  if(q===current&&q.broken&&!q.disposed){
    stop();setPending(false);retry.hidden=false;
    say('The motion could not load. Select Retry.');
  }
}
function fit(){
  if(!hasShot())return;
  const w=monitor.clientWidth,h=monitor.clientHeight;
  if(!w||!h)return;
  const dpr=Math.min(2.5,Math.max(1,window.devicePixelRatio||1),2400/w);
  for(const el of [canvas,glint]){
    el.width=Math.round(w*dpr);el.height=Math.round(h*dpr);
  }
  const q=current,edge=q.data.edge;
  const balance=clamp((1.84-w/h)/1.04);
  let degrees=0;
  // A fixed camera roll for a tall viewing window. The fit is measured over the whole shot.
  if(q.layout==='stack')degrees=products[q.model].roll*balance*47;
  if(q.layout==='reveal')degrees=balance*33;
  const angle=degrees*Math.PI/180, cos=Math.cos(angle),sin=Math.sin(angle);
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
  for(let i=0;i<edge.length;i+=2){
    const u=edge[i]*.128,v=edge[i+1]*.072,x=cos*u-sin*v,y=sin*u+cos*v;
    x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);
  }
  const insetX=w*(w<500?.045:.055),insetY=Math.min(12,h*.038);
  const fitBox=(l,t,r,b)=>{
    const z=Math.min((w-2*insetX)/(r-l),(h-2*insetY)/(b-t));
    return [z,(w-(r+l)*z)/2,(h-(b+t)*z)/2];
  };
  const start=fitBox(x0,y0,x1,y1);
  let end=start;
  if(q.layout==='stack'){
    const xx=[],yy=[];
    for(const [l,t,r,b] of q.data.boxes){
      for(const x of [l,r])for(const y of [t,b]){
        xx.push(cos*x*.128-sin*y*.072);yy.push(sin*x*.128+cos*y*.072);
      }
    }
    end=fitBox(Math.min(...xx),Math.min(...yy),Math.max(...xx),Math.max(...yy));
  }
  geometry={w,h,dpr,cos,sin,
    // One eased camera move between two fixed compositions. No per-frame recentering.
    place(n){
      const t=clamp((n/range-.38)/.58),a=t*t*(3-2*t)*(1-.4*balance);
      [this.scale,this.dx,this.dy]=start.map((v,j)=>v+(end[j]-v)*a);
    },
    forward(x,y){return [this.dx+(cos*x-sin*y)*this.scale,this.dy+(sin*x+cos*y)*this.scale]},
    inverse(x,y){return [((x-this.dx)*cos+(y-this.dy)*sin)/this.scale,((y-this.dy)*cos-(x-this.dx)*sin)/this.scale]}};
  unpoint();draw();
}
function readyCanvas(c){
  const {dpr,cos,sin,scale,dx,dy}=geometry;
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,c.canvas.width,c.canvas.height);
  c.setTransform(dpr*scale*cos,dpr*scale*sin,-dpr*scale*sin,dpr*scale*cos,dx*dpr,dy*dpr);
}
function draw(){
  if(!geometry||!hasShot())return;
  const q=current;
  let i=pos;
  if(i!==range&&!q.sheets[i%6]){
    let best=range,value=range-i;
    for(let k=0;k<q.sheets.length;k++)if(q.sheets[k]){
      const sample=clamp(Math.round((i-k)/6),0,8)*6+k;
      if(Math.abs(sample-i)<value){value=Math.abs(sample-i);best=sample}
    }
    i=best;
  }
  const frame=i===range?q.poster:q.sheets[i%6];
  if(!frame||frame.naturalWidth===0)return;
  geometry.place(i);
  readyCanvas(ctx);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  if(i===range)ctx.drawImage(frame,0,0,1280,720);
  else{
    const n=Math.floor(i/6),tw=frame.naturalWidth/3,th=frame.naturalHeight/3;
    ctx.drawImage(frame,n%3*tw,Math.floor(n/3)*th,tw,th,0,0,1280,720);
  }
  mapped=i;
  canvas.hidden=false;firstShot.hidden=true;
  if(pos===range&&!running&&!gesture)paintMark();else mark.hidden=true;
}
function paintMark(){
  if(!geometry||!hasShot())return;
  const {layout,model,map}=current;
  const idx=products[model].hero, target=map?.[idx];
  if(onDeck||running||gesture||pos!==range||pointing>=0||!target||layout!=='stack'){
    mark.hidden=true;return;
  }
  const {w,h}=geometry;
  if(h<170||w<258){mark.hidden=true;return}
  const [x,y]=geometry.forward(target.x,target.y);
  const isPhone=w<520;
  $('#pinName').textContent=shots[model].parts[idx];
  pin.setAttribute('aria-label','See '+shots[model].parts[idx]+' close-up');
  mark.hidden=false;
  const tw=pin.offsetWidth,th=pin.offsetHeight;
  let top=clamp(y-h*.38-th/2,8,h-th-8);
  let left=clamp(x+w*.056,12,w-tw-12);
  if(model==='optic'&&!isPhone){
    left=clamp(x-tw-w*.078,15,w-tw-16);top=clamp(y-h*.32-th/2,10,h-th-10);
  }else if(isPhone){
    left=w-tw-16;top=clamp(h*.1,10,h-th-12);
    if(model==='optic'){left=15;top=clamp(h*.13,12,h-th-12)}
  }
  const endX=left+tw*.5, endY=top+th/2;
  pin.style.left=left+'px';pin.style.top=top+'px';
  const joint=Math.round(x+(endX-x)*.58);
  $('svg path',mark).setAttribute('d','M'+x+' '+y+'L'+joint+' '+endY+'H'+endX);
  const dot=$('svg circle',mark);dot.setAttribute('cx',x);dot.setAttribute('cy',y);
}
function pointAt(x,y,wide=false){
  if(pos!==range||running||!current?.map||!geometry)return -1;
  const [a,b]=geometry.inverse(x,y);
  for(let i=0;i<current.map.length;i++){
    const obj=current.map[i];
    if(obj&&pathContext.isPointInPath(obj.path,a,b,'evenodd'))return i;
  }
  // A second, slightly wider pass lets fingers catch narrow rings and tiny screws.
  if(wide){
    for(const radius of [5,12]){
      pathContext.lineWidth=(radius*2)/geometry.scale;pathContext.lineJoin='round';
      let found=-1,dist=Infinity;
      for(let i=0;i<current.map.length;i++){
        const obj=current.map[i];
        if(!obj||!pathContext.isPointInStroke(obj.path,a,b))continue;
        const d=(a-obj.x)**2+(b-obj.y)**2;
        if(d<dist){dist=d;found=i}
      }
      if(found>=0)return found;
    }
  }
  return -1;
}
function unpoint(){
  pointing=-1;hoverName.hidden=true;glint.hidden=true;monitor.classList.remove('can-pick');
}
function hover(x,y){
  if(gesture||running||modal.open||onDeck)return;
  const i=pointAt(x,y);
  if(i===-1){
    if(pointing!==-1){unpoint();paintMark()}
    return;
  }
  if(pointing!==i){
    pointing=i;mark.hidden=true;glint.hidden=false;readyCanvas(pen);
    pen.lineWidth=1.5/geometry.scale;
    pen.lineJoin='round';pen.strokeStyle='#baffed';pen.fillStyle='#99ffe51c';
    pen.shadowBlur=9;pen.shadowColor='#52fdd5b0';
    pen.stroke(current.map[i].path);pen.fill(current.map[i].path,'evenodd');
    hoverName.textContent=shots[current.model].parts[i];
    hoverName.hidden=false;
    monitor.classList.add('can-pick');tone(1050+i*65,.018,.036);
  }
  const pad=hoverName.offsetWidth*.5+9;
  hoverName.style.left=clamp(x,pad,geometry.w-pad)+'px';
  hoverName.style.top=(y>63?y-15:y+51)+'px';
}

function position(n,manual=false){
  n=clamp(Math.round(n),0,range);
  if(manual&&n!==pos){
    if(!n||n===range)click();
    else if(Math.floor(pos/5)!==Math.floor(n/5))tone(595+n*8,.025,.03);
  }
  if(n===pos&&mapped===n)return;
  pos=n;
  slider.value=n;
  $('.rail').style.setProperty('--head',100*n/range+'%');
  const label=n===range?'Exploded':!n?'Assembled':Math.round(n*100/range)+'% through the shot';
  slider.setAttribute('aria-valuetext',label);
  $('#dragHint span:last-child').textContent= n===range?'Drag to assemble':n===0?'Drag to take apart':'Drag to scrub';
  unpoint();
  draw();
}
function statePlayback(v){
  const label=v?'Pause animation':'Play animation';
  setIcon(play,v?'pause':'play',21);play.title=label;play.setAttribute('aria-label',label);
}
function stop(){
  cancelAnimationFrame(clockID);
  if(running){running=false;statePlayback(false)}
  last=0;pausedUntil=0;
  if(!onDeck)setPending(false);
  paintMark();
}
function spin(now){
  if(!running)return;
  if(!hasShot()||modal.open||document.hidden||!inView){stop();return}
  if(current.broken){stop();retry.hidden=false;return}
  if(current.ready<3){
    if(current.ready<1&&pending.hidden&&!pendingTimer)setPending(true);
    last=0;clockID=requestAnimationFrame(spin);return;
  }
  if(!last)last=now;
  if(now<pausedUntil){last=now;clockID=requestAnimationFrame(spin);return}
  const dt=Math.min(84,now-last);
  last=now;
  const duration=intent==='switch'?1400:intent==='edge'?720:2150;
  playhead=clamp(playhead+dt*dir*range*rate/duration,0,range);
  position(playhead);
  if((dir<0&&playhead===0)||(dir>0&&playhead===range)){
    dir*=-1;
    click();
    if(intent!=='loop'){stop();return}
    pausedUntil=now+(playhead?.92:.5)*1000/Math.min(1.6,rate);
  }
  clockID=requestAnimationFrame(spin);
}
let playhead=range;
function start(behaviour='loop',direction=0){
  if(modal.open||!hasShot())return;
  if(current.broken){retry.hidden=false;return}
  stop();unpoint();mark.hidden=true;
  dir=direction||(pos===range?-1:pos===0?1:dir);
  playhead=pos;running=true;intent=behaviour;last=0;pausedUntil=0;
  statePlayback(true);
  if(current.ready<3){setPending(true);prepare(current,true)}
  clockID=requestAnimationFrame(spin);
}
function edge(target){
  cancelTransfer();stop();click();
  if(target===pos)return;
  if(reduced.matches){position(target);prepare(current,true);return}
  start('edge',target?1:-1);
}
play.onclick=()=>{cancelTransfer();click();if(running)stop();else start()};
speed.onclick=()=>{
  rate=playSpeed[(playSpeed.indexOf(rate)+1)%playSpeed.length];
  speed.textContent=rate+'×';speed.setAttribute('aria-label','Playback speed, '+rate+' times. Press to change.');
  say('Playback speed '+rate+' times.');click();
};
$('#together').onclick=()=>edge(0);
$('#apart').onclick=()=>edge(range);
slider.addEventListener('pointerdown',()=>{cancelTransfer();stop();prepare(current,true)});
slider.addEventListener('input',()=>{
  cancelTransfer();stop();dir=slider.valueAsNumber>pos?1:-1;
  position(slider.valueAsNumber,true);
  if(!current.ready)setPending(true);
  prepare(current,true);
});
slider.addEventListener('keydown',e=>{if(e.code==='Space'){e.preventDefault();play.click()}});
monitor.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||e.target.closest('button'))return;
  cancelTransfer();
  const wasPlaying=running;
  stop();prepare(current,true);
  gesture={id:e.pointerId,x:e.clientX,y:e.clientY,p:pos,moved:false,wasPlaying};
  monitor.setPointerCapture(e.pointerId);
});
function local(e){const r=monitor.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
monitor.addEventListener('pointermove',e=>{
  if(!gesture){
    if(e.pointerType==='mouse'&&!e.target.closest('button'))hover(...local(e));
    return;
  }
  if(gesture.id!==e.pointerId||!geometry)return;
  const dx=e.clientX-gesture.x;
  if(!gesture.moved&&Math.abs(dx)<5)return;
  if(!gesture.moved){
    monitor.classList.add('holding');unpoint();mark.hidden=true;gesture.moved=true;
  }
  const val=clamp(Math.round(gesture.p+dx*range/(geometry.w*.64)),0,range);
  if(val!==pos)dir=val>pos?1:-1;
  position(val,true);
  if(!current.ready)setPending(true);
});
monitor.addEventListener('pointerleave',()=>{if(!gesture){unpoint();paintMark()}});
function release(e){
  if(!gesture||e.pointerId!==gesture.id)return;
  const g=gesture;
  gesture=null;monitor.classList.remove('holding');
  if(monitor.hasPointerCapture(e.pointerId))monitor.releasePointerCapture(e.pointerId);
  if(e.type==='pointerup'&&!g.moved&&Math.abs(e.clientY-g.y)<10){
    const i=pointAt(...local(e),true);
    if(!g.wasPlaying&&i>=0)show('parts',i);
    else if(!g.wasPlaying&&pos<range)edge(range);
  }
  paintMark();
}
['pointerup','pointercancel','lostpointercapture'].forEach(name=>monitor.addEventListener(name,release));
function cancelTransfer(){
  if(!onDeck)return;
  generation++;dispose(onDeck);transfer(null);requested='';setPending(false);
}
function transfer(q){
  onDeck=q;
  $('#stage').setAttribute('aria-busy',String(!!q));
  for(const b of $$('[data-layout],[data-model]')){
    const next=q&&(b.dataset.model===q.model||b.dataset.layout===q.layout);
    b.classList.toggle('loading',!!next&&b.getAttribute('aria-pressed')!=='true');
  }
}
function preload(q){if(!save&&!reduced.matches&&q===current&&inView&&!document.hidden&&!modal.open)prepare(q)}
async function switchTo(model,layout,seek=null){
  if(!shots[model]?.shots[layout])return;
  cancelTransfer();stop();unpoint();click();retry.hidden=true;
  const keep=Number.isInteger(seek);
  if(current.model===model&&current.layout===layout&&!current.broken){
    if(keep){position(seek);prepare(current,true)}
    else if(reduced.matches)position(range);
    else if(pos===range)edge(0);else edge(range);
    return;
  }
  const token=++generation;
  const q=shot(model,layout);
  transfer(q);requested=q.key;
  mark.hidden=true;setPending(true);
  const began=performance.now();
  const canMove=!keep&&!reduced.matches&&!save;
  const motionFrame=keep&&seek!==range;
  if(motionFrame)q.priority=seek%6;
  const still=loadImage(q.base+'open.webp','high');
  if(canMove||motionFrame)prepare(q,true);
  try{q.poster=await still}
  catch{
    if(token!==generation)return;
    q.disposed=true;transfer(null);setPending(false);
    retry.hidden=false;paintMark();return;
  }
  if(token!==generation)return;
  // Wait briefly for broad coverage. On a slower connection show the still immediately.
  if(motionFrame&&!q.broken&&!q.sheets[q.priority]){
    await new Promise(resolve=>{
      const next=()=>{if(q.disposed||q.sheets[q.priority]||q.broken||performance.now()-began>1800)resolve();else requestAnimationFrame(next)};
      next();
    });
  }else if(canMove&&!q.broken&&performance.now()-began<500){
    await new Promise(resolve=>{
      const next=()=>{if(q.disposed||q.ready>=3||q.broken||performance.now()-began>540)resolve();else requestAnimationFrame(next)};
      next();
    });
  }
  if(token!==generation)return;
  const animate=canMove&&!q.broken&&q.ready>=3&&!modal.open&&inView;
  const old=current;
  current=q;transfer(null);requested='';setPending(false);
  mapped=-1;
  ui(model,layout);fit();
  position(keep?seek:animate?0:range);
  if(motionFrame&&!q.ready&&!q.broken)setPending(true);
  dispose(old);
  if(q.broken){retry.hidden=false}
  if(canMove&&canvas.animate)canvas.animate([{opacity:.4},{opacity:1}],{duration:240,easing:'ease-out'});
  if(animate)start('switch',1);else preload(q);
  say(products[model].name+' in '+shapes[layout][0]+'. '+shapes[layout][1]);
}
$('#retry').onclick=()=>{
  retry.hidden=true;
  if(requested){
    const [model,layout]=requested.split('/');switchTo(model,layout);return;
  }
  current.broken=false;current.loading=false;
  if(!current.poster?.naturalWidth){current.broken=true;switchTo(current.model,current.layout);return}
  setPending(true);prepare(current,true);
};
$$('[data-model]').forEach(b=>b.onclick=()=>switchTo(b.dataset.model,onDeck?.layout||current.layout));
$('#about').onclick=()=>show('about');
$('#guide').onclick=()=>show('guide');
$('#demo').onclick=()=>show('movie',0);
$('#parts').onclick=()=>show('parts',products[current.model].hero);
pin.onclick=()=>show('parts',products[current.model].hero);
$('#allLayouts').onclick=()=>show('compare');
$$('[data-present]').forEach(b=>b.onclick=()=>{
  b.focus({preventScroll:true});
  show(b.dataset.present,Number(b.dataset.step||0));
});

let closeLayer=()=>{},shown='',lastControl=null,keyboard=null;
function dismiss(){
  if(!modal.open)return;
  closeLayer();closeLayer=()=>{};keyboard=null;
  modal.close();
  document.documentElement.classList.remove('reading-panel');
  $('#sheetBody').replaceChildren();
  modal.removeAttribute('data-view');
  if(lastControl?.isConnected)lastControl.focus({preventScroll:true});
  lastControl=null;shown='';paintMark();preload(current);
}
$('#close').onclick=dismiss;
modal.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
function show(which,arg){
  cancelTransfer();stop();unpoint();click();
  if(!modal.open)lastControl=document.activeElement;
  closeLayer();closeLayer=()=>{};keyboard=null;
  shown=which;
  const model=current.model;
  modal.dataset.view=which;
  $('#context').textContent=({
    parts:products[model].name+'  /  Close-ups',compare:products[model].name+'  /  Layouts',
    guide:'Inside Blender  /  Pulse 01',movie:'Product Motion  /  Demo',about:'Features & compatibility',reel:'Direction presets'
  })[which];
  const content=$('#sheetBody');content.replaceChildren($('#'+which+'View').content.cloneNode(true));
  paintIcons(content);
  if(!modal.open){
    document.dispatchEvent(new Event('studio-open'));
    document.documentElement.classList.add('reading-panel');
    modal.showModal();
  }
  $('#close').focus({preventScroll:true});content.scrollTop=0;
  if(which==='compare'){
    compareView(model);
  }else if(which==='parts')partsView(model,arg);
  else if(which==='movie')movieView(arg);
  else if(which==='reel'){
    const reels=window.PMReels(arg,setIcon);
    closeLayer=reels.close;keyboard=reels.key;
  }
  else if(which==='guide'){
    const guide=window.PMGuide({$, $$, icon, show, dismiss, click, say, reduced,loadImage},arg);
    closeLayer=guide.close;keyboard=guide.key;
  }else if(which==='about'){
    $$('[data-go]',content).forEach(b=>b.onclick=()=>show(b.dataset.go,0));
    $$('details',content).forEach(panel=>panel.addEventListener('toggle',()=>{
      if(panel.open)$$('details',content).forEach(other=>{if(other!==panel)other.open=false});
    }));
  }
}
function compareView(model){
  const rail=$('#groupTime'),toggle=$('#playGroup'),tools=$('.sync-tools'),grid=$('#compareGrid');
  let live=true,playing=false,used=false,decoding=false,failed=false,raf=0,lastTick=0,head=26,direction=-1,hold=0,shown=-1;
  const tiles=Object.entries(shapes).map(([key,[name,explanation]])=>{
    const b=document.createElement('button'),base=asset(model,key);
    b.setAttribute('aria-pressed',String(current.layout===key));b.title=explanation;
    b.innerHTML='<img alt="" src="'+base+'small.webp"><canvas hidden aria-hidden="true" width="288" height="162"></canvas><span>'+name+'</span>';
    b.onclick=()=>{
      const seek=used&&!failed?Math.round(rail.valueAsNumber*range/26):null;
      const returnToStage=!!lastControl?.closest('.product-info');
      dismiss();
      if(returnToStage){
        window.scrollTo(0,0);
        $('#allLayouts').focus({preventScroll:true});
      }
      if(current.layout!==key||seek!==null)switchTo(model,key,seek);
      else if(returnToStage)edge(range);
    };
    grid.append(b);
    const el=$('canvas',b);
    return {img:$('img',b),el,ctx:el.getContext('2d'),base};
  });
  let strips=null;
  function drawGroup(){
    const n=Math.round(head);
    if(shown===n)return;
    rail.value=String(n);
    rail.setAttribute('aria-valuetext',n===26?'Exploded':n===0?'Assembled':Math.round(n*100/26)+'% open');
    rail.style.setProperty('--progress',100*n/26+'%');
    if(!strips)return;
    shown=n;
    tiles.forEach(({img,el,ctx},i)=>{
      img.hidden=n!==26;el.hidden=n===26;
      if(n!==26){
        ctx.clearRect(0,0,288,162);
        ctx.drawImage(strips[i],(n%9)*288,Math.floor(n/9)*162,288,162,0,0,288,162);
      }
    });
  }
  async function prepareGroup(){
    if(strips||decoding||failed)return;
    decoding=true;tools.setAttribute('aria-busy','true');
    try{
      const pics=await Promise.all(tiles.map(({base})=>loadImage(base+'sync.webp','low')));
      if(!live)return;
      strips=pics;drawGroup();
    }catch{
      if(!live)return;
      failed=true;pause();tools.hidden=true;
      $('#compareHelp').textContent='Choose a layout to view its animation.';
    }finally{decoding=false;tools.setAttribute('aria-busy','false')}
  }
  function pause(){
    playing=false;cancelAnimationFrame(raf);lastTick=0;hold=0;
    setIcon(toggle,'play',16);toggle.title='Play all nine layouts';toggle.setAttribute('aria-label',toggle.title);
  }
  function step(now){
    if(!live||!playing)return;
    if(document.hidden){pause();return}
    if(strips&&now>=hold){
      head=clamp(head+direction*Math.min(72,now-(lastTick||now))*26/1610,0,26);
      if((head===0&&direction<0)||(head===26&&direction>0)){
        direction*=-1;hold=now+530;click();
      }
      drawGroup();
    }
    lastTick=now;raf=requestAnimationFrame(step);
  }
  toggle.onclick=()=>{
    click();
    if(playing){pause();return}
    prepareGroup();playing=true;used=true;
    direction=head>=26?-1:head<=0?1:direction;
    setIcon(toggle,'pause',16);toggle.title='Pause all nine layouts';toggle.setAttribute('aria-label',toggle.title);
    raf=requestAnimationFrame(step);
  };
  rail.onpointerdown=()=>{pause();prepareGroup()};
  rail.oninput=()=>{
    pause();used=true;prepareGroup();
    const value=rail.valueAsNumber;
    direction=value>head?1:-1;head=value;drawGroup();
  };
  drawGroup();if(!save&&!reduced.matches)prepareGroup();
  function visibilityChange(){if(document.hidden)pause()}
  document.addEventListener('visibilitychange',visibilityChange);
  closeLayer=()=>{live=false;pause();strips=null;document.removeEventListener('visibilitychange',visibilityChange)};
}
function partsView(model,idx){
  const names=shots[model].parts;
  const count=names.length,src='assets/'+model+'/parts/';
  const image=$('#macro'),box=$('#magnify'),glass=$('#glass'),zoom=$('#zoom');
  // The first glance should land on a material detail even for parts with a clear bore.
  const spots={
    pulse:[[.56,.41],[.46,.12],[.23,.76],[.52,.33],[.26,.42],[.22,.85],[.46,.87],[.46,.14],[.49,.58],[.53,.35]],
    optic:[[.81,.48],[.28,.78],[.46,.46],[.50,.87],[.45,.84],[.28,.38],[.45,.84]],
    switch:[[.47,.41],[.46,.36],[.40,.33],[.50,.76],[.20,.38],[.34,.48]]
  }[model];
  let selected=-1,enlarged=false,contact=null;
  const buttons=names.map((name,i)=>{
    const b=document.createElement('button');
    b.title=name;b.setAttribute('aria-label',name);
    b.innerHTML='<img src="'+src+i+'-s.webp" alt="">';
    b.onclick=()=>select(i);
    $('#lineup').append(b);
    return b;
  });
  $('#lineup').style.setProperty('--n',count);
  function view(x,y){
    if(!image.naturalWidth||!enlarged)return;
    const area=box.getBoundingClientRect(),r=image.getBoundingClientRect();
    const [u,v]=spots[selected]||[.5,.5];
    const cx=x!=null?clamp(x,r.left,r.right):r.left+r.width*u;
    const cy=y!=null?clamp(y,r.top,r.bottom):r.top+r.height*v;
    glass.hidden=false;
    const size=glass.offsetWidth,k=2.45;
    const left=clamp(cx-area.left-size/2,1,area.width-size-1);
    const top=clamp(cy-area.top-size/2,0,area.height-size);
    glass.style.left=left+'px';glass.style.top=top+'px';
    glass.style.backgroundSize=r.width*k+'px '+r.height*k+'px';
    glass.style.backgroundPosition=(cx-area.left-left-(cx-r.left)*k)+'px '+(cy-area.top-top-(cy-r.top)*k)+'px';
  }
  function toggle(flag){
    enlarged=flag;zoom.setAttribute('aria-pressed',String(flag));box.classList.toggle('active',flag);
    if(flag)image.getAnimations?.().forEach(a=>a.finish());
    if(flag)view();else glass.hidden=true;
  }
  image.onload=()=>{if(enlarged)view()};
  function select(i){
    i=(i+count)%count;
    const was=selected;
    selected=i;toggle(false);
    const name=names[i];
    $('#modalTitle').textContent=name;
    $('#partIndex').textContent=String(i+1).padStart(2,'0')+' / '+String(count).padStart(2,'0');
    image.alt=products[model].name+' · '+name+' detail made with Film selection';
    image.src=src+i+'.webp';glass.style.backgroundImage='url("'+image.src+'")';
    buttons.forEach((b,n)=>b.setAttribute('aria-pressed',String(i===n)));
    say(name+', part '+(i+1)+' of '+count);
    if(was>=0)click();
    if(!reduced.matches&&image.animate)image.animate([{opacity:0,transform:'scale(.94)'},{opacity:1,transform:'none'}],{duration:260,easing:'cubic-bezier(.2,.6,.24,1)'});
  }
  $('#previousPart').onclick=()=>select(selected-1);$('#nextPart').onclick=()=>select(selected+1);
  zoom.onclick=()=>{toggle(!enlarged);click()};
  box.addEventListener('pointerdown',e=>{
    if(e.target.closest('button')||!e.isPrimary||e.button!==0)return;
    contact={x:e.clientX,y:e.clientY,id:e.pointerId};
    box.setPointerCapture(e.pointerId);if(enlarged)view(e.clientX,e.clientY);
  });
  box.addEventListener('pointermove',e=>{
    if(enlarged&&!e.target.closest('button'))view(e.clientX,e.clientY);
  });
  box.addEventListener('pointercancel',()=>{contact=null});
  box.addEventListener('pointerup',e=>{
    if(contact?.id!==e.pointerId)return;
    const dx=e.clientX-contact.x,dy=e.clientY-contact.y;
    if(!enlarged&&Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)){select(selected+(dx>0?-1:1))}
    else if(Math.hypot(dx,dy)<8){toggle(!enlarged);if(enlarged)view(e.clientX,e.clientY)}
    contact=null;
  });
  keyboard=e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();select(selected+(e.key==='ArrowRight'?1:-1));
      if(e.target.closest?.('#lineup'))buttons[selected].focus({preventScroll:true});
    }
  };
  const size=new ResizeObserver(()=>{if(enlarged)view()});size.observe(box);
  closeLayer=()=>size.disconnect();
  select(idx);
}
function movieView(at=0){
  const film=$('#film');
  const portrait=modal.clientWidth<529&&modal.clientHeight>modal.clientWidth*1.35;
  modal.classList.toggle('tall',portrait);
  const root='assets/demo'+(portrait?'-tall':'');
  const transcript=$('#transcript'),reading=$('#reading'),fallback=$('.media-fallback');
  const chapters=[[0,'Start'],[331,'Build'],[692,'Layouts'],[957,'Labels'],[1047,'Close-up'],[1298,'Keyframes'],[1470,'Models']];
  let unavailable=false;
  transcript.hidden=false;
  function read(open){
    if(open)film.pause();
    transcript.setAttribute('aria-expanded',String(open));
    transcript.textContent=open?'Back to video':'Transcript';
    reading.hidden=!open;
    $('.projection').hidden=open;
    $('#chapters').hidden=open||unavailable;
    fallback.hidden=open||!unavailable;
    $('#sheetBody').scrollTop=0;
    transcript.focus({preventScroll:true});
  }
  transcript.onclick=()=>read(reading.hidden);
  const btns=chapters.map(([frame,name])=>{
    const b=document.createElement('button');
    const seconds=Math.round(frame/30);
    b.textContent=name;b.title='0:'+String(seconds).padStart(2,'0')+' · '+name;
    b.onclick=()=>jump(frame);
    const seek=document.createElement('button');
    seek.textContent=b.title.slice(0,4);seek.setAttribute('aria-label','Play '+b.title);
    seek.onclick=()=>{read(false);jump(frame);film.focus({preventScroll:true})};
    $$('li',reading)[$('#chapters').childElementCount].prepend(seek);
    $('#chapters').append(b);return b;
  });
  let alive=true,nextFrame=at;
  function update(){
    const i=chapters.filter(([f])=>film.currentTime*30+.1>=f).length-1;
    btns.forEach((b,n)=>b.setAttribute('aria-current',String(n===i)));
  }
  const attempt=()=>{
    const p=film.play();
    if(p)p.catch(e=>{if(alive&&e.name==='NotAllowedError')$('#filmNotice').hidden=false});
  };
  function jump(n){
    nextFrame=n;
    if(film.readyState>=1)film.currentTime=n/30;
    attempt();
  }
  film.onloadedmetadata=()=>{if(nextFrame)film.currentTime=nextFrame/30;update()};
  film.ontimeupdate=update;
  film.onplaying=()=>{$('#filmNotice').hidden=true};
  film.onerror=()=>{if(alive){
    unavailable=true;fallback.hidden=!reading.hidden;$('#chapters').hidden=true;
    $('#reading .deck').textContent='The text of the narrated walkthrough.';
    $$('#reading button').forEach(b=>b.disabled=true);
  }};
  $('#openTranscript').onclick=()=>read(true);
  film.poster=root+'.webp';film.src=root+'.mp4';
  attempt();
  closeLayer=()=>{
    transcript.hidden=true;transcript.setAttribute('aria-expanded','false');transcript.textContent='Transcript';transcript.onclick=null;
    alive=false;film.onplaying=film.onerror=film.onloadedmetadata=film.ontimeupdate=null;
    film.pause();film.removeAttribute('src');film.load();modal.classList.remove('tall');
  };
}
document.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented)return;
  if(modal.open){if(keyboard)keyboard(e);return}
  if(e.target===document.body ? (!inView||window.scrollY>20) : !e.target.closest?.('#studio'))return;
  if(e.target instanceof HTMLInputElement)return;
  if(e.code==='Space'&&!e.target.closest?.('button')){e.preventDefault();play.click()}
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    const group=e.target.closest?.('#models,#layoutStrip');
    const d=e.key==='ArrowLeft'?-1:1;
    if(group){
      e.preventDefault();
      const list=$$('button',group).filter(b=>b.offsetWidth);
      const next=list[(list.indexOf(e.target)+d+list.length)%list.length];
      next.focus();next.click();
    }else if(e.target===play||e.target===document.body){
      e.preventDefault();cancelTransfer();stop();prepare(current,true);position(pos+d*(e.shiftKey?5:1),true);
    }
  }
});
function visibility(){
  if(document.hidden||!inView){
    stop();if(document.hidden){$('#film')?.pause();$('#reelFilm')?.pause()}
  }else preload(current);
}
document.addEventListener('visibilitychange',visibility);
if('IntersectionObserver'in window)new IntersectionObserver(entries=>{
  inView=entries.some(x=>x.isIntersecting);visibility();
},{threshold:0}).observe($('#studio'));
window.addEventListener('pagehide',()=>{stop();$('#film')?.pause();$('#reelFilm')?.pause()});
reduced.addEventListener('change',()=>{if(reduced.matches)stop()});
current=shot('pulse','stack');current.poster=firstShot;ui('pulse','stack');
const before=current;
function startUp(){
  if(current!==before||!firstShot.naturalWidth)return;
  fit();
  requestAnimationFrame(()=>preload(before));
}
firstShot.onerror=()=>{if(before===current){before.broken=true;retry.hidden=false}};
if(firstShot.complete){
  if(firstShot.naturalWidth)startUp();else firstShot.onerror();
}else firstShot.addEventListener('load',startUp,{once:true});
const watcher=new ResizeObserver(()=>{if(current?.poster?.naturalWidth)fit()});
watcher.observe(monitor);
if(document.fonts)document.fonts.ready.then(paintMark);
})();
