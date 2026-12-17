// The lettering and the WebGL knot share a camera and a scroll position.
window.createOpening = function (point) {
  const track = document.querySelector('#top');
  const hero = track.querySelector('.hero');
  const layer = track.querySelector('.overture');
  const canvas = layer.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const mark = layer.querySelector('svg');
  const button = track.querySelector('.sculpture');
  const metal = button.querySelector('canvas');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const strokes = Array.from(document.querySelectorAll('#signature-traces path'), path => {
    const line = path.cloneNode();
    line.style.strokeDasharray = '1';
    mark.append(line);
    return {line, size:line.getTotalLength()};
  });
  const total = strokes.reduce((a,b)=>a+b.size,0);
  const clamp = x => Math.max(0,Math.min(1,x));
  function ease(a,b,t) {
    const x = clamp((t-a)/(b-a));
    return x*x*(3-2*x);
  }
  let w,h,dx,dy,side,run=0, particles=[], previous=-1;
  const raster = document.createElement('canvas');
  const brush = raster.getContext('2d',{willReadFrequently:true});
  function measure(){
    track.classList.toggle('cinematic',!reduced.matches);
    run = track.offsetHeight-hero.offsetHeight;
    previous=-1;
    if(!run){
      button.inert=false;
      metal.style.translate='';
      metal.style.scale='';
      return;
    }
    w=hero.clientWidth;
    h=Math.min(hero.clientHeight,innerHeight);
    const box=button.getBoundingClientRect(), base=hero.getBoundingClientRect();
    side=box.width;
    dx=w/2-(box.left-base.left+side/2);
    dy=h/2-(box.top-base.top+side*.48);
    const dpr=Math.min(2,devicePixelRatio);
    canvas.width=w*dpr;
    canvas.height=h*dpr;
    canvas.style.height=h+'px';
    ctx.setTransform(dpr,0,0,dpr,0,0);
    raster.width=w;
    raster.height=h;
    const size=Math.floor(Math.min(w*.177,h*.29));
    brush.font='700 '+size+'px Tight, Arial';
    brush.textAlign='center';
    brush.textBaseline='middle';
    brush.fillStyle='#fff9ef';
    brush.fillText('Yusuf Mete',w/2,h/2-size*.44,w*.91);
    brush.fillText('Aloğlu',w/2,h/2+size*.46);
    const pixels=brush.getImageData(0,0,w,h).data;
    particles=[];
    let seed=751;
    const rand=()=> (seed=seed*16807%2147483647)/2147483647;
    const step=Math.max(2,Math.round(size/52));
    for(let y=0;y<h;y+=step) for(let x=0;x<w;x+=step){
      if(pixels[(y*w+x)*4+3]<90) continue;
      const angle=rand()*Math.PI*2;
      const speed=(.25+rand()*.65)*Math.min(w,h);
      const t=rand()*Math.PI*2;
      particles.push({x,y, vx:speed*Math.sin(angle),vy:speed*Math.cos(angle),
        delay:rand()*.09+.055*x/w, ink:rand()<.26, r:step*(.32+rand()*.85),
        knot:point(t,rand()), offset:rand()-.5});
    }
  }
  new ResizeObserver(measure).observe(hero);
  reduced.addEventListener('change',measure);
  document.fonts.ready.then(measure);
  measure();
  const start=performance.now();
  function draw(p,dt,paused){
    if(!run) return;
    // Follow native scroll with a short, frame-rate independent coast.
    // Cap the lag on fast flicks so the scene keeps up with the sticky section.
    const target=clamp(scrollY/run);
    const gap=target-previous;
    const snap=paused || previous<0 || scrollY>run+innerHeight*.12;
    const lag=Math.sign(gap)*Math.min(.11,Math.abs(gap))*Math.exp(-dt/.115);
    const t=snap || Math.abs(lag)*run<.35 ? target : target-lag;
    const arrival=clamp((performance.now()-start)/1450);
    if(t===1 && previous===1) return;
    if(t===previous && t<.335 && arrival===1 && mark.dataset.ready) return {visible:false};
    if(arrival===1) mark.dataset.ready='yes';
    const reveal=ease(.82,1,t);
    const fade=ease(.52,.705,t);
    const away=ease(.68,1,t);
    // Overscan keeps the square canvas edges out of the shot during the dolly.
    const coverage=(Math.max(w+2*Math.abs(dx)*away,h+2*Math.abs(dy)*away)+12)/side;
    const scale=1+(Math.max(1.86,coverage)-1)*(1-ease(.55,1,away));
    p.screenScale=scale;
    p.lens=(1+.38*(1-away))/scale;
    p.distance=8.25+6.05*away;
    p.az+=.48*(1-away);
    p.ax+=.42*(1-away);
    p.ay-=2.7*(1-away);
    metal.style.translate=dx*(1-away)+'px '+dy*(1-away)+'px';
    metal.style.scale=scale;
    track.style.setProperty('--metal',fade);
    track.style.setProperty('--reveal',reveal);
    button.inert=t<.96;
    track.classList.toggle('immersive',t>.32 && t<.92);
    layer.hidden=t===1;
    if(t===1) track.classList.add('landed');
    else track.classList.remove('landed');
    previous=t;
    ctx.clearRect(0,0,w,h);
    mark.style.opacity=1-ease(.16,.32,t);
    mark.style.scale=1+ease(.1,.33,t)*.6;
    let length=total*Math.max(.08+.72*ease(0,1,arrival),ease(0,.17,t));
    for(const {line,size} of strokes){
      line.style.strokeDashoffset=1-clamp(length/size);
      length-=size;
    }
    const name=ease(.17,.31,t);
    if(name>0 && t<.49){
      ctx.globalAlpha=name*(1-ease(.335,.45,t));
      ctx.drawImage(raster,0,0);
    }
    if(t>.335 && t<.72){
      const {sin,cos}=Math;
      const ca=cos(p.az),sa=sin(p.az),cb=cos(p.ay),sb=sin(p.ay),cc=cos(p.ax),sc=sin(p.ax);
      ctx.globalAlpha=ease(.335,.41,t)*(1-ease(.57,.72,t));
      for(const a of particles){
        const k=ease(.34+a.delay,.565+a.delay,t);
        const burst=4*k*(1-k);
        const [x,y,z]=a.knot;
        const u=x*ca-y*sa, v=x*sa+y*ca;
        const depth=z*cb-u*sb;
        const f=side*scale*p.lens*p.zoom/(.592*(p.distance-p.zoom*(depth*cc+v*sc)));
        const tx=w/2+(u*cb+z*sb+a.offset)*f;
        const ty=h/2-(v*cc-depth*sc+a.offset)*f;
        const px=a.x+(tx-a.x)*k+(a.vx*.46+w*.15)*burst;
        const py=a.y+(ty-a.y)*k+a.vy*.28*burst;
        ctx.fillStyle=a.ink?'#ca8852':'#e4bf89';
        const radius=a.r*(1-.48*burst);
        ctx.fillRect(px,py,radius*(1+burst),radius);
      }
    }
    ctx.globalAlpha=1;
    return {visible:fade>0};
  }
  return {draw,length:()=>run};
};
