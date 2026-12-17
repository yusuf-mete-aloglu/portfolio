(() => {
  const story = document.querySelector('.scan-story');
  const scene = story.querySelector('.scan-scene');
  const slider = scene.querySelector('input');
  const code = scene.querySelector('.scan-code');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  window.bodieMotion(code);
  function split(value){
    slider.value = Math.round(value);
    scene.style.setProperty('--split',value+'%');
  }
  let manual = false, frame=0, position=50;
  function follow(){
    frame=0;
    if(manual || reduced.matches) return;
    const rect=story.getBoundingClientRect();
    const progress=Math.max(0, Math.min(1,(innerHeight*.24-rect.top)/(rect.height-innerHeight*.63)));
    const target=90-80*progress*progress*(3-2*progress);
    position+=(target-position)*.14;
    if(Math.abs(target-position)<.05) position=target;
    else frame=requestAnimationFrame(follow);
    split(position);
  }
  function update(){
    if(!frame) frame=requestAnimationFrame(follow);
  }
  window.addEventListener('resize',update);
  slider.oninput = () => {
    manual = true;
    position=slider.valueAsNumber;
    split(position);
  };
  window.addEventListener('scroll',()=>{
    if(!scene.matches(':active')) {manual=false; update();}
  },{passive:true});
  function motion(){

    if(reduced.matches) {split(50)}
    else {update();}
  }
  reduced.addEventListener('change',motion);
  motion();
  if(!window.gsap || !window.ScrollTrigger) return;
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)',()=>{

    gsap.fromTo(scene,{rotation:4,scale:.86,y:32},{
      rotation:0,scale:1,y:0,ease:'back.out(1.6)',
      scrollTrigger:{trigger:story,start:'top 97%',end:'top 18%',scrub:.45}
    });
  });
})();
