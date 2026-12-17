// One particle index follows four targets as the experiment list scrolls.
(() => {
  const lab = document.querySelector('.lab');
  const canvas = lab.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const rows = [...lab.querySelectorAll('button')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const strokes = [...document.querySelectorAll('#signature-traces path')];
  const lengths = strokes.map(path => path.getTotalLength());
  const total = lengths.reduce((a,b)=>a+b);
  const tau = Math.PI*2;
  const {sin,cos,sqrt} = Math;
  const count = 3200;
  let seed = 413;
  const random = () => (seed=seed*16807%2147483647)/2147483647;
  const points = Array.from({length:count},(_,i)=>{
    let d = total*i/count, j = 0;
    while (j<lengths.length-1 && d>lengths[j]) d-=lengths[j++];
    const pen = strokes[j].getPointAtLength(d);
    const a = random()*tau, z = random()*2-1, r = sqrt(1-z*z);
    const b = i%3;
    return {a,z,r,b, u:random(), v:random(), x:(pen.x-178)*2.52, y:(pen.y-74)*2.52};
  });
  let visible=false, frame=0, last=0, phase=0, current=0, active=-1, hover=null;
  function wake(){
    if(!frame && visible && !reduce.matches && !document.hidden) frame=requestAnimationFrame(draw);
  }
  function mode(){
    lab.classList.toggle('live',!reduce.matches);
    wake();
  }
  rows.forEach((row,i)=>{
    row.onpointerenter=e=>{if(e.pointerType==='mouse') hover=i};
    row.onpointerleave=()=>hover=null;
    row.onfocus=()=>hover=i;
    row.onblur=()=>hover=null;
  });
  window.addEventListener('scroll',()=>hover=null,{passive:true});
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting; wake()}).observe(lab);
  document.addEventListener('visibilitychange',wake);
  reduce.addEventListener('change',mode);
  mode();
  function draw(now){
    frame=0;
    if(!visible || document.hidden || reduce.matches) return;
    wake();
    if(now-last<24) return;
    const dt=Math.min(.06,(now-last)/1000);
    last=now;
    phase+=dt;
    const first=rows[0].getBoundingClientRect();
    const center=innerHeight*(innerWidth <= 800 ? .57 : .5);
    const progress=Math.max(0,Math.min(3,(center-first.top)/first.height-.5));
    // Let the illustration settle while its row occupies the reading area.
    const base=Math.floor(progress);
    const target=hover ?? (base+Math.max(0,Math.min(1,(progress-base-.32)/.36)));
    current+=(target-current)*(1-Math.exp(-dt*9));
    if(active!==Math.round(current)){
      active=Math.round(current);
      rows.forEach((row,i)=>row.classList.toggle('active',active===i));
    }
    const size=Math.min(1200,Math.round(Math.min(canvas.clientWidth,canvas.clientHeight)*devicePixelRatio));
    if(!size)return;
    if(canvas.width!==size) canvas.width=canvas.height=size;
    ctx.setTransform(size/1000,0,0,size/1000,size/2,size/2);
    ctx.clearRect(-500,-500,1000,1000);
    ctx.font='17px monospace';
    const t=phase;
    const centers=[[185*cos(t),190*sin(t*.8),168],[-225,220*sin(t+2),115],[240,-240*cos(t*.93),86]];
    const mix = n=>{const x=Math.max(0,Math.min(1,current-n));return x*x*(3-2*x)};
    const l=mix(0), m=mix(1), n=mix(2), burst=sin(current*Math.PI)**2;
    for(let i=0;i<count;i++){
      const {a,z,r,b,u,v,x,y}=points[i];
      const angle=a+t*.43;
      const depth=r*sin(angle);
      let X=370*r*cos(angle), Y=370*z;
      if(l>0){
        const radius=157+290*u*u;
        const theta=a+t*1.6*(1.4-u);
        const px=radius*cos(theta), py=radius*sin(theta)*.48+z*(9+u*55);
        X+=l*(px*.92+py*.39-X);
        Y+=l*(py*.92-px*.39-Y);
      }
      if(m>0){
        X+=m*(x+y*.2+z*5-X);
        Y+=m*(y-x*.2+sin(t*2+x*.012)*6+v*7-Y);
      }
      if(n>0){
        const [cx,cy,R]=centers[b];
        X+=n*(cx+R*r*cos(angle)-X);
        Y+=n*(cy+R*z-Y);
      }
      X+=burst*70*cos(a+t);
      Y+=burst*70*sin(a+t);
      const bright=u<.31 || (n>.5 && b===0);
      ctx.fillStyle=bright?'#ff6023':'#fff1d7';
      ctx.globalAlpha=Math.min(1,.55+depth*.4+m*(1-n)*.4);
      if(l<.5 && i%5===0) ctx.fillText(i%2?'1':'0',X,Y);
      else {
        const width=1.8+v*3.8;
        ctx.fillRect(X,Y,width,width);
      }
    }
  }
})();
