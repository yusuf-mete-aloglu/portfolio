/* Both sides of the comparison advance together, including WebP delta frames. */
window.bodieMotion = (() => {
  const views = new Set();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const bird = new Image();
  bird.src = './assets/vulture.png';
  const canvas = () => Object.assign(document.createElement('canvas'),{width:960,height:540});
  const binary = canvas().getContext('2d');
  const wildlife = canvas().getContext('2d');
  let frames, index=0, busy=false, timer;
  async function load(){
    const response=await fetch('./assets/bodie-binary-motion.webp');
    const data=new DataView(await response.arrayBuffer());
    const read=i=>data.getUint32(i,true)&0xffffff;
    const list=[];
    // This asset uses lossless VP8L patches without disposal.
    for(let i=12;i+8<data.byteLength;){
      const size=data.getUint32(i+4,true);
      if(data.getUint32(i)===0x414e4d46){
        const header=new Uint8Array([82,73,70,70,0,0,0,0,87,69,66,80]);
        new DataView(header.buffer).setUint32(4,size-12,true);
        list.push({x:2*read(i+8),y:2*read(i+11),delay:read(i+20),
          blob:new Blob([header,data.buffer.slice(i+24,i+8+size)],{type:'image/webp'})});
      }
      i+=8+size+(size%2);
    }
    await bird.decode();
    return list;
  }
  function bush(ctx,x,y,r,rotation){
    ctx.save();
    ctx.translate(x,y);
    ctx.fillStyle='#32170266';
    ctx.beginPath();ctx.ellipse(0,r,1.2*r,2,0,0,7);ctx.fill();
    ctx.rotate(rotation);
    for(let i=0;i<34;i++){
      ctx.rotate(2.4);
      ctx.strokeStyle=['#49311c','#936438','#714523','#d39c59'][i%4];
      ctx.lineWidth=.85;
      const l=r*(.78+.28*Math.sin(i*4));
      ctx.beginPath();
      ctx.moveTo(-l*.6,0);ctx.quadraticCurveTo(l*.2,l,l,-l*.3);
      ctx.moveTo(l*.6,l*.1);ctx.lineTo(l*.74,l*.54);ctx.stroke();
    }
    ctx.restore();
  }
  function draw(n){
    const c=wildlife;
    c.clearRect(0,0,960,540);
    const a=n*Math.PI/36;
    c.save();
    c.translate(498+167*Math.sin(a),94+28*Math.cos(a));
    c.scale(Math.cos(a)<0?-1:1,1);
    c.rotate(-.14*Math.sin(a));
    for(let j=0;j<24;j++){
      const flex=Math.abs(j-11.5)/12*4*Math.sin(8*a);
      c.drawImage(bird,62+j*531/24,132,531/24,343,j*1.75-21,-11+flex,2.3,22);
    }
    c.restore();
    if(n) bush(c,239+6.25*n,427+.32*n-2*Math.abs(Math.sin(n*.6)),15,n*.42);
    const b=(n+36)%72;
    if(b) bush(c,689-6.25*b,392+.34*b-2*Math.abs(Math.sin(b*.7)),11,-b*.57);
  }
  function paint(view){
    view.ink.drawImage(binary.canvas,0,0);
    view.life.clearRect(0,0,960,540);
    view.life.drawImage(wildlife.canvas,0,0);
    view.original.hidden=true;
    view.life.canvas.dataset.frame=view.ink.canvas.dataset.frame=String(index);
  }
  function running(){return !document.hidden && [...views].some(v=>v.visible)}
  async function tick(){
    if(busy || !running()) return;
    busy=true;
    const start=performance.now();
    try{
      frames ??= await load();
      if(reduced.matches) index=0;
      const frame=frames[index];
      const patch=await createImageBitmap(frame.blob);
      binary.drawImage(patch,frame.x,frame.y);
      patch.close();
      draw(index);
      for(const view of views) if(view.visible) paint(view);
      index=(index+1)%frames.length;
      if(!reduced.matches && running()) timer=setTimeout(tick,Math.max(0,frame.delay-performance.now()+start));
    }catch(error){console.warn('Bodie animation unavailable',error)}
    finally{busy=false}
  }
  function restart(){clearTimeout(timer);tick()}
  document.addEventListener('visibilitychange',restart);
  reduced.addEventListener('change',restart);
  return original=>{
    const front=canvas(),back=canvas();
    front.className=original.className;
    front.style.clipPath=original.style.clipPath;
    back.className='wildlife';
    original.before(back,front);
    const view={original,life:back.getContext('2d'),ink:front.getContext('2d')};
    views.add(view);
    const observer=new IntersectionObserver(([entry])=>{view.visible=entry.isIntersecting;restart()});
    observer.observe(front);
    return {front,dispose(){observer.disconnect();views.delete(view)}};
  };
})();
