(() => {
  const story = document.querySelector('.scan-story');
  const scene = story.querySelector('.scan-scene');
  const slider = scene.querySelector('input');

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  const clamp=n=>Math.max(0,Math.min(1,n));
  function ramp(a,b,p){
    const t=clamp((p-a)/(b-a));
    return t*t*(3-2*t);
  }
  let manual=false,frame=0,position=null,last=0,visible=false;
  function split(value){
    slider.value=Math.round(value);
    scene.style.setProperty('--split',value+'%');
  }
  function display(p){
    if(!manual)split(reduced.matches?50:100-100*ramp(.06,.97,p));
  }
  function follow(now){
    frame=0;
    if(!visible||manual||reduced.matches||document.hidden||document.querySelector('dialog[open]')) return;
    const rect=story.getBoundingClientRect();
    const inset=parseFloat(getComputedStyle(scene.parentElement).top);
    const target=clamp((inset-rect.top)/Math.max(1,rect.height-scene.parentElement.offsetHeight));
    const dt=Math.min(80,now-last);last=now;
    if(position===null) position=target;
    const gap=target-position;
    position+=gap*(1-Math.exp(-dt*(.013+.024*Math.abs(gap))));
    if(Math.abs(gap)<.0006) position=target;
    else frame=requestAnimationFrame(follow);
    display(position);
  }
  function update(){if(visible&&!frame) frame=requestAnimationFrame(follow)}
  let loaded=false;
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if(!visible)return;
    if(!loaded){
      loaded=true;
      window.prepareBodie(scene);
    }
    update();
  },{rootMargin:'80px'}).observe(story);
  document.addEventListener('visibilitychange',update);
  document.addEventListener('close',update,true);
  window.addEventListener('resize',update);
  slider.oninput=()=>{manual=true;display(position||0);split(slider.valueAsNumber)};
  window.addEventListener('scroll',()=>{
    if(!scene.matches(':active')&&!reduced.matches){manual=false;update()}
  },{passive:true});
  function motion(){manual=false;if(reduced.matches)display(0);else update()}
  reduced.addEventListener('change',motion);
  motion();
})();
