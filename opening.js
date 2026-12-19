// Write the autograph once. Scrolling controls the dissolve, never the pen.
window.createOpening = function(point){
  const track=document.querySelector('#top'), hero=track.querySelector('.hero');
  const mark=hero.querySelector('.overture svg'), art=hero.querySelector('.sculpture');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const paths=Array.from(document.querySelectorAll('#signature-traces path'),p=>p.cloneNode());
  mark.replaceChildren(...paths);
  const lengths=paths.map(p=>p.getTotalLength()), total=lengths.reduce((a,b)=>a+b);
  let delay=0;
  if(!reduced.matches) paths.forEach((path,i)=>{
    const duration=2150*lengths[i]/total;
    path.style.strokeDasharray='1';
    path.animate([{strokeDashoffset:1},{strokeDashoffset:0}],{
      duration, delay, fill:'both', easing:i===0?'ease-in':i===paths.length-1?'ease-out':'linear'
    });
    delay+=duration+12;
  });
  const surface=[],canvas=hero.querySelector('.formation'),ctx=canvas.getContext('2d');
  const metal=art.querySelector('canvas'), source=document.createElement('canvas');
  const brush=source.getContext('2d',{willReadFrequently:true});
  let run=0,last=-1,frame=0,w,h,dx,dy,side,samples=[],wake=()=>{};
  const clamp=x=>Math.min(1,Math.max(0,x));
  function ease(a,b,t){
    const x=clamp((t-a)/(b-a));
    return x*x*(3-2*x);
  }
  // Rasterise only on layout or language changes, never in the scroll loop.
  function sample(){
    if(!run)return;
    w=hero.clientWidth;h=hero.clientHeight;
    const box=art.getBoundingClientRect(),base=hero.getBoundingClientRect();
    side=box.width;
    dx=w/2-(box.left-base.left+side/2);
    dy=h/2-(box.top-base.top+box.height/2);
    const dpr=Math.min(devicePixelRatio,1.6);
    canvas.width=w*dpr;canvas.height=h*dpr;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    source.width=w;source.height=h;
    const size=Math.min(w*.165,h*.185,210);
    brush.textAlign='center';brush.textBaseline='middle';
    brush.fillStyle='#f9edd9';
    brush.font='460 '+size+'px Frontier,Georgia';
    brush.fillText('Yusuf Mete',w/2,h*.47-size*.5,w*.9);
    brush.fillText('Aloğlu',w/2,h*.47+size*.49,w*.91);
    brush.font='450 '+Math.min(26,Math.max(16,w*.018))+'px Tight,sans-serif';
    brush.fillStyle='#edb682';
    brush.fillText(hero.querySelector('.slogan').textContent,w/2,h*.47+size*1.36,w*.89);
    const pixels=brush.getImageData(0,0,w,h).data;
    let seed=107;
    const rand=()=> (seed=seed*16807%2147483647)/2147483647;
    samples=[];
    const step=Math.max(2,Math.round(size/43));
    for(let y=0;y<h;y+=step)for(let x=0;x<w;x+=step){
      if(pixels[(y*w+x)*4+3]<80)continue;
      const angle=rand()*Math.PI*2,r=Math.min(w,h)*(.07+.38*rand());
      samples.push({x,y,u:Math.cos(angle)*r,v:Math.sin(angle)*r,
        delay:rand()*.1+x/w*.05, radius:step*(.38+rand()*.55),index:rand()});
    }
    wake();
  }
  let stamp=0;
  function update(now=performance.now()){

    frame=0;
    const target=run?clamp(scrollY/run):1;
    const dt=Math.min(50,Math.max(1,now-stamp));
    stamp=now;
    const gap=target-last;
    const t=last<0||target<.04||Math.abs(gap)<.00035||scrollY>run+24?target:
      target-Math.sign(gap)*Math.min(.085,Math.abs(gap))*Math.exp(-dt/112);
    if(last===t)return;
    if(t!==target)frame=requestAnimationFrame(update);
    wake();
    last=t;
    const slide=ease(.72,.99,t);
    track.style.setProperty('--ink-out',ease(.035,.185,t));
    track.style.setProperty('--reveal',ease(.78,.99,t));
    track.style.setProperty('--metal',ease(.615,.735,t));
    track.classList.toggle('landed',t>=.999);
    document.body.classList.toggle('at-start',t<.78);
    art.inert=t<.9;
    metal.style.translate=run?(dx*(1-slide))+'px '+(dy*(1-slide))+'px':'';
  }
  function measure(){
    track.classList.toggle('cinematic',!reduced.matches);
    run=reduced.matches?0:track.offsetHeight-hero.offsetHeight;
    last=-1;
    sample();update();wake();
  }
  new ResizeObserver(measure).observe(hero);
  new MutationObserver(sample).observe(hero.querySelector('.slogan'),{childList:true});
  document.fonts.ready.then(measure);
  reduced.addEventListener('change',measure);
  window.addEventListener('scroll',()=>{if(!frame)frame=requestAnimationFrame(update)},{passive:true});
  measure();
  return {surface,connect(fn){wake=fn},length:()=>run,draw(p){
    const t=run?last:1;
    const drift=1-ease(.67,1,t);
    p.ay-=drift*.54;p.ax+=drift*.1;p.distance=14.3+1.05*drift;
    if(!run)return {visible:true};
    if(t<.75 || !canvas.hidden)ctx.clearRect(0,0,w,h);
    canvas.hidden=t>=.75;
    if(t>.09&&t<.385){
      ctx.globalAlpha=ease(.09,.205,t)*(1-ease(.302,.385,t));
      ctx.drawImage(source,0,0,w,h);
    }
    if(t>.30&&t<.75){
      ctx.globalAlpha=ease(.30,.365,t)*(1-ease(.62,.75,t));
      const {sin,cos}=Math,ca=cos(p.az),sa=sin(p.az),cb=cos(p.ay),sb=sin(p.ay),cc=cos(p.ax),sc=sin(p.ax);
      const focal=side*p.zoom/(2*Math.tan(33*Math.PI/360));
      for(const dot of samples){
        const k=ease(.326+dot.delay,.53+dot.delay,t),burst=4*k*(1-k);
        const [x,y,z]=surface[Math.floor(dot.index*surface.length)]||point(dot.index*6.28,dot.delay*6);
        const u=x*ca-y*sa,v=x*sa+y*ca,d=z*cb-u*sb;
        const f=focal/(p.distance-p.zoom*(d*cc+v*sc));
        const tx=w/2+(u*cb+z*sb)*f,ty=h/2-(v*cc-d*sc)*f;
        const r=dot.radius*(1-.32*k);
        ctx.fillStyle=dot.index<.34?'#ca8044':'#f8e3c5';
        ctx.fillRect(dot.x+(tx-dot.x)*k+dot.u*burst,dot.y+(ty-dot.y)*k+dot.v*burst,r,r);
      }
    }
    ctx.globalAlpha=1;
    return {visible:t>.615,idle:t<.30};
  }};
};
