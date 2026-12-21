/* Guided interactions from the 5.3.1 screen capture. Only the highlighted targets are active. */
'use strict';
window.PMGuide=function({$, $$, icon, show, dismiss, click, say, reduced,loadImage},start){
  const box=$('#capture'),title=$('#modalTitle'),text=$('#lessonNote'),forward=$('#advance');
  const root='assets/blender/';
  const lessons=[
    {name:'Build',title:'Start with separate meshes.',cue:'Select the meshes in Object Mode. Open Product Motion in the 3D Viewport sidebar, then press <b>Build animation</b>.',
      after:'The ten parts now have keyframes, a camera and lights in a separate scene. The source model stays in place.',
      src:['ready','built'],label:['Build animation','Show original selection'],link:331,hot:[30,871,539,81],crop:[852,184]},
    {name:'Layout',title:'Change the shot.',cue:'In <b>Shot</b>, choose Stack, Atlas or Arc. Each layout uses the same ten objects.',
      src:['built','layers','atlas','arc'],link:689,crop:[100,384]},
    {name:'Spacing',title:'Give the layers room.',cue:'Drag <b>Separation</b> on the Stack layout. The camera adjusts as the distance between the layers changes.',
      src:['layers'],link:758},
    {name:'Labels',title:'Name the parts.',cue:'With Atlas selected, open <b>Look</b> and turn on <b>Part labels</b> to identify the components.',
      after:'The parts board now includes numbered names. Toggle Part labels again to hide them.',
      src:['plain','labels'],label:['Show part labels','Hide part labels'],link:954,hot:[29,483,187,60],crop:[324,248]},
    {name:'Detail',title:'Film a single part.',cue:'In <b>Parts</b>, pick the audio board in the viewport. Press <b>Film selection</b> to add a close-up.',
      after:'The generated camera moves in on the audio board. Choose a different part for another shot.',
      src:['chosen','filmed'],label:['Film selection','Return to the board'],link:1047,hot:[320,715,249,54],crop:[584,210]},
    {name:'Keys',title:'Make the timing yours.',cue:'Delay the orange dial in Blender’s Dope Sheet. Watch it move at frame 45 while the other parts stay put. Save a copy before editing. Rebuilding replaces the keys.',link:1300}
  ];
  let step=0,state=0,alive=true,slide=0;
  const snapshot=(tag,alt,cls='')=>'<img class="'+cls+'" src="'+root+tag+'.webp" alt="'+alt+'" draggable="false">';
  const buttons=lessons.map((row,i)=>{
    const b=document.createElement('button');b.textContent=row.name;b.setAttribute('aria-label','Step '+(i+1)+', '+row.name);
    b.onclick=()=>jump(i);$('#steps').append(b);return b
  });
  function action(x,y,w,h,label,handler){
    const b=document.createElement('button');
    b.className='hot';b.setAttribute('aria-label',label);b.title=label;
    b.style.cssText='left:'+100*x/598+'%;top:'+100*y/1036+'%;width:'+100*w/598+'%;height:'+100*h/1036+'%';
    b.onclick=handler;$('.panel-crop',box).append(b);
  }
  function describe(){
    const item=lessons[step];
    title.innerHTML=item.title.slice(0,-1)+'<span>.</span>';
    text.innerHTML=state&&item.after?item.after:item.cue;
    $('#advance span').textContent=step===lessons.length-1?'Back to shot':'Next step';
  }
  function result(){
    const tag=lessons[step].src[state];
    const alt={ready:'Pulse 01 with ten meshes selected',built:'Spread in the generated Blender scene',layers:'Stack in the camera view',atlas:'Parts in their own cells',arc:'Arc in the camera view',plain:'Atlas without labels',labels:'The ten parts in Atlas with numbered labels',chosen:'Audio PCB selected in the parts board',filmed:'Close-up of the selected circuit board',keys:'The original opening keyframes',edited:'The dial’s opening keyframes shifted 12 frames later'}[tag];
    return snapshot(tag,alt,'capture-result');
  }
  function change(n){
    const item=lessons[step];
    const tag=item.src[n];
    state=n;click();describe();
    const view=$('.camera',box);
    view.innerHTML=result();
    if(!reduced.matches&&view.animate)view.animate([{opacity:.42},{opacity:1}],{duration:185});
    {
      const panel=$('.panel-crop>img',box);
      if(step===1||step===3||step===4)panel.src=root+tag+'-panel.webp';
      if(step===1)$$('.hot',box).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===state)));
      else{
        const b=$('.hot',box);b.title=item.label[state];b.setAttribute('aria-label',b.title);
        b.setAttribute('aria-pressed',String(!!state));
      }
      const label=$('.snap-caption',box);
      label.textContent=step===1?['Spread','Stack','Atlas','Arc'][state]:state?item.label[state]:'Try the highlighted button';
      if(step!==1)label.setAttribute('aria-label',item.label[state]);
    }
    say($('.capture-result',box).alt);
  }
  function spacing(){
    box.dataset.kind='distance';
    box.innerHTML='<div class="camera spacing-camera">'+snapshot('distance00','Stack with adjustable separation','capture-result')+'</div><div class="slider-demo"><div class="slider-mount">'+snapshot('distance00-slider','Separation control in Blender')+'<input type="range" min="0" max="18" value="0" step="1" aria-label="Separation in the Blender recording"></div><span class="snap-caption">'+icon('drag',21)+' Drag the slider</span></div>';
    const input=$('input',box);
    let last=0;
    const images=[];
    const key=i=>'distance'+String(i*2).padStart(2,'0');
    for(let i=1;i<=18;i++){
      for(const suffix of ['','-slider']){
        const img=new Image();img.src=root+key(i)+suffix+'.webp';images.push(img);
      }
    }
    input.oninput=()=>{
      const value=input.valueAsNumber,k=key(value);
      $('.spacing-camera img',box).src=root+k+'.webp';
      $('.slider-mount img',box).src=root+k+'-slider.webp';
      input.setAttribute('aria-valuetext','Position '+(value+1)+' of 19 in the Blender capture');
      if(value!==last&&(value===0||value===18))click();
      last=value;slide=value;
    };
    input.value=slide;input.oninput();
  }
  function timing(){
    box.innerHTML='<div class="camera timing-frame">'+snapshot('keys-before','Pulse at frame 45 with the original timing','capture-result')+
      '<span>Frame 45</span></div><div class="time-edit"><div class="dope">'+snapshot('keys','Dial opening keys in Blender’s Dope Sheet')+
      '</div><label class="time-label" for="delay">Dial delay<output id="offset" for="delay">0 frames</output></label>'+
      '<input type="range" id="delay" class="detail-range" min="0" max="12" value="0" aria-label="Dial delay in frames">'+
      '<button type="button" class="secondary dope-toggle"><span>Shift keys +12 frames</span></button></div>';
    const dial=$('.timing-frame img',box),sheet=$('.dope img',box),delay=$('#delay',box),offset=$('#offset',box),button=$('.dope-toggle',box);
    const photo=i=>'keys-'+(i===0?'before':i===12?'after':i);
    const timeline=i=>i===0?'keys':i===12?'edited':'sheet-'+i;
    const src=tag=>root+tag+'.webp';
    // Keep the real frame-45 renders in lockstep with the recorded key positions.
    const pair=i=>[photo(i),timeline(i)].map(tag=>{const image=new Image();image.src=src(tag);return image});
    const images=Array.from({length:13},(_,i)=>pair(i));
    function setDelay(i){
      delay.value=i;
      const [a,b]=images[i];
      const amount=i+' frame'+(i===1?'':'s');
      dial.src=a.src;sheet.src=b.src;
      dial.alt='Pulse at frame 45, dial delayed by '+amount;
      sheet.alt='Blender Dope Sheet with the dial’s opening keys shifted by '+amount;
      delay.setAttribute('aria-valuetext',amount);
      delay.style.setProperty('--progress',i*100/12+'%');
      offset.textContent=(i?'+':'')+amount;
      $('span',button).textContent=i?'Reset timing':'Shift keys +12 frames';
    }
    delay.oninput=()=>{setDelay(delay.valueAsNumber);if(delay.value==='12'||delay.value==='0')click()};
    button.onclick=()=>{setDelay(delay.valueAsNumber?0:12);click();say(dial.alt)};
  }
  function jump(i){
    if(!alive)return;
    step=i;state=0;
    const item=lessons[i];
    buttons.forEach((b,n)=>b.setAttribute('aria-current',String(n===i)));
    describe();
    box.dataset.kind=item.name.toLowerCase();
    if(i===2)spacing();
    else if(i===5)timing();
    else{
      const cut=item.crop;
      box.innerHTML='<div class="camera">'+result()+'</div><div class="controls-shot"><div class="crop-box"><div class="panel-crop">'+snapshot(item.src[0]+'-panel','Product Motion controls in Blender')+'</div></div><span class="snap-caption"></span></div>';
      const crop=$('.crop-box',box),panel=$('.panel-crop',box);
      crop.style.setProperty('--slice',cut[1]);panel.style.setProperty('--offset',cut[0]);
      if(i===1){
        const names=['Spread','Stack','Atlas','Arc'];
        [[29,192],[212,192],[395,192],[395,381]].forEach(([x,y],j)=>action(x,y,175,86,names[j],()=>change(j)));
        $$('.hot',box).forEach((b,j)=>b.setAttribute('aria-pressed',String(j===0)));
        $('.snap-caption',box).textContent='Choose a highlighted layout';
      }else{
        action(...item.hot,item.label[0],()=>change(1-state));
        const label=document.createElement('button');
        label.className='snap-caption';label.textContent='Try the highlighted button';
        label.setAttribute('aria-label',item.label[0]);
        label.onclick=()=>change(1-state);
        $('.snap-caption',box).replaceWith(label);
      }
    }
    $('#context').textContent='Blender capture  /  '+(i+1)+' of '+lessons.length;
    if(!reduced.matches&&box.animate)box.animate([{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:200,easing:'ease-out'});
  }
  $('#chapter').onclick=()=>show('movie',lessons[step].link);
  forward.onclick=()=>{click();if(step===lessons.length-1)dismiss();else jump(step+1)};
  jump(start||0);
  return {key(e){if(e.target.tagName==='INPUT')return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();const next=(step+(e.key==='ArrowLeft'?-1:1)+lessons.length)%lessons.length;
      jump(next);buttons[next].focus({preventScroll:true});
    }
  },close(){alive=false}};
};
