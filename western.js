(() => {
  if(!window.gsap || !window.ScrollTrigger) return;
  const crossings=[...document.querySelectorAll('.crossing')];
  function tumbleweed(index){
    const el=document.createElement('canvas');
    const wrap=document.createElement('div');wrap.className='brush';wrap.append(el);
    el.width=el.height=320;
    const c=el.getContext('2d');
    let seed=341+index;
    const random=()=> (seed=seed*16807%2147483647)/2147483647;
    c.translate(160,160);
    function branch(length,depth){
      c.beginPath();c.moveTo(0,0);
      c.lineWidth=1.6+depth*1.15;
      c.quadraticCurveTo(length*.44,random()*14-7,length,0);
      c.stroke();
      if(depth<2 && random()<.54){
        c.fillStyle=random()<.48?'#bb7a37':'#805126';
        c.beginPath();c.ellipse(length,0,4+random()*5,1+random()*2,random()-.5,0,Math.PI*2);c.fill();
      }
      c.translate(length,0);
      if(depth)for(const side of [-1,1]){
        c.save();c.rotate(side*(.1+.8*random()));
        branch(length*(.53+random()*.28),depth-1);c.restore();
      }
    }
    for(let i=0;i<48;i++){
      c.save();c.rotate(i*2.4);c.translate(random()*36-14,random()*42-21);
      c.strokeStyle=['#40210e','#74431f','#9a602b','#ba844d','#51311a'][i%5];
      branch(22+random()*26,4);c.restore();
    }
    return wrap;
  }
  crossings.forEach(crossing=>{
    for(let i=0;i<13;i++) crossing.querySelector('.shutters').append(document.createElement('i'));
    for(let i=0;i<3;i++) crossing.querySelector('.panorama').append(tumbleweed(i));
  });
  const dust=document.createElement('canvas');
  dust.className='dust';
  dust.setAttribute('aria-hidden','true');
  const ctx=dust.getContext('2d');
  const seeds=Array.from({length:140},()=>[Math.random(),Math.random(),Math.random()]);
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)',()=>{
    document.body.append(dust);
    const journeys=crossings.map((crossing,index)=>{
      crossing.classList.add('active');
      const direction=index?-1:1;
      const hawk=crossing.querySelector('.hawk');
      const tl=gsap.timeline({paused:true});
      tl.fromTo(crossing.querySelector('.panorama'),{clipPath:'inset(42% 21% 42% 21% round 50%)'},
        {clipPath:'inset(0% 0% 0% 0% round 0%)',ease:'power2.inOut',duration:.4},0)
        .fromTo(crossing.querySelector('.landscape'),{scale:index?1.55:1.03},{scale:index?1.03:1.55,ease:'power2.inOut',duration:1},0)
        .fromTo(hawk,{x:index?'104vw':'-25vw',rotation:-10*direction,scaleX:-direction*.75,scaleY:.75},
          {x:index?'-25vw':'104vw',rotation:9*direction,scaleX:-direction*1.24,scaleY:1.24,ease:'none',duration:.64},.19)
        .fromTo(hawk,{y:'9vh'},{y:'-4vh',duration:.34,ease:'sine.inOut'},.19)
        .to(hawk,{y:'3vh',duration:.3,ease:'sine.inOut'},.53)
        .fromTo(crossing.querySelectorAll('.shutters i'),{scaleY:0},{scaleY:1.005,stagger:{amount:.14,from:'center'},duration:.23,ease:'power2.inOut'},.63);
      crossing.querySelectorAll('.brush').forEach((el,i)=>{
        const duration=.44+i*.025, offset=.26+i*.035;
        tl.fromTo(el,{x:index?'105vw':'-23vw',rotation:0},
          {x:index?'-23vw':'105vw',duration,ease:'none'},offset);
        const bush=el.firstChild;
        tl.fromTo(bush,{rotation:0},{rotation:direction*[1380,2010,1080][i],duration,ease:'none'},offset);
        tl.fromTo(bush,{yPercent:0},{yPercent:-3-i*1.2,ease:'sine.out',duration:duration/12,repeat:11,yoyo:true},offset);
        tl.fromTo(el,{opacity:0},{opacity:1,duration:.08},offset)
          .to(el,{opacity:0,duration:.09},offset+duration-.09);
      });
      return tl;
    });
    const cards=[...document.querySelectorAll('.work-grid article')];
    const grid=document.querySelector('.work-grid');
    function sync(dt){
      const blend=1-Math.exp(-dt*8.5);
      const h=innerHeight;
      const seek=(tl,target)=>{
        const p=Math.max(0,Math.min(1,target));
        tl.progress(Math.abs(p-tl.progress())<.0002?p:tl.progress()+(p-tl.progress())*blend);
      };
      journeys.forEach((tl,i)=>{
        const box=crossings[i].getBoundingClientRect();
        seek(tl,(h-box.top)/box.height);
      });
      const top=grid.getBoundingClientRect().top;
      cards.forEach(card=>{
        if(card.flight)seek(card.flight,(h*1.05-top-card.offsetTop)/(h*1.17+card.offsetHeight));
      });
    }
    let frame=0, last=0, clock=0, x=0, y=0;
    const pause=document.querySelector('.motion-toggle');
    const resize=()=>{dust.width=innerWidth;dust.height=innerHeight};
    const move=e=>{x=e.clientX;y=e.clientY};
    resize();
    window.addEventListener('resize',resize);
    window.addEventListener('pointermove',move);
    function drift(now){
      frame=requestAnimationFrame(drift);
      
      
      const dt=Math.min(.05,(now-last)/1000);last=now;sync(dt);
      const w=dust.width,h=dust.height;
      ctx.clearRect(0,0,w,h);
      const returning=scrollY>crossings[1].offsetTop-h;
      const crossing=crossings[+returning], tl=journeys[+returning];
      if(scrollY<crossing.offsetTop-h || scrollY>crossing.offsetTop+crossing.offsetHeight || pause.getAttribute('aria-pressed')==='true')return;
      clock+=dt;
      const gust=Math.sin(tl.progress()*Math.PI);
      ctx.fillStyle='#f7c385';
      for(const [u,v,z] of seeds){
        const px=((u+clock*(.009+.017*z)+(returning?1-tl.progress():tl.progress())*.55)%1)*w;
        const py=v*h+Math.sin(clock+u*60)*18;
        const force=Math.max(0,1-Math.hypot(px-x,py-y)/150);
        ctx.globalAlpha=(.12+.36*z)*(.7+gust*.8);
        ctx.fillRect(px+force*25,py-force*30,(1+z)*(1+gust*4),.6+z);
      }
    }
    frame=requestAnimationFrame(drift);
    ScrollTrigger.refresh();
    return ()=>{
      cancelAnimationFrame(frame);dust.remove();crossings.forEach(c=>c.classList.remove('active'));
      window.removeEventListener('resize',resize);window.removeEventListener('pointermove',move);
    };
  });
})();
