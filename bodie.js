// The profile WebP uses lossless delta frames. Advance both views with one clock.
(() => {
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const url='./assets/bodie-binary-motion.webp';
  let frames;
  async function readFrames(){
    const buffer=await (await fetch(url)).arrayBuffer();
    const data=new DataView(buffer), list=[];
    const u24=i=>data.getUint16(i,true)+data.getUint8(i+2)*65536;
    for(let i=12;i+8<=buffer.byteLength;){
      const len=data.getUint32(i+4,true);
      if(data.getUint32(i)===0x414e4d46){
        const header=new DataView(new ArrayBuffer(12));
        header.setUint32(0,0x52494646);
        header.setUint32(4,len-12,true);
        header.setUint32(8,0x57454250);
        const blob=new Blob([header.buffer,buffer.slice(i+24,i+8+len)],{type:'image/webp'});
        list.push({blob,x:2*u24(i+8),y:2*u24(i+11),delay:u24(i+20)});
      }
      i+=8+len+(len&1);
    }
    if(!list.length)throw Error('Missing Bodie animation');
    return list;
  }
  window.prepareBodie=scene=>{
    const original=scene.querySelector('.scan-code');
    const canvas=document.createElement('canvas');
    canvas.className='scan-code';
    canvas.width=960;canvas.height=540;
    canvas.setAttribute('aria-hidden','true');
    original.replaceWith(canvas);
    const ctx=canvas.getContext('2d');
    window.populateBodie(scene);
    const items=scene.querySelectorAll('.wander');
    let index=0,visible=false,disposed=false,timer=0,busy=false,failed=false;
    const active=()=>visible&&!disposed&&!failed&&!document.hidden&&
      (scene.closest('dialog')?.open||!document.querySelector('dialog[open]'));
    function align(n){
      const a=n*Math.PI/36,b=(n+36)%72;
      const points=[[498+167*Math.sin(a),94+28*Math.cos(a),48,0],
        [239+6.25*n,427+.32*n-2*Math.abs(Math.sin(n*.6)),33,n*.42],
        [689-6.25*b,392+.34*b-2*Math.abs(Math.sin(b*.7)),25,-b*.57]];
      const w=scene.clientWidth,h=scene.clientHeight,k=Math.max(w/960,h/540);
      items.forEach((el,i)=>{
        const [x,y,size,angle]=points[i];
        el.style.left=(w/2+(x-480)*k)+'px';
        el.style.top=(h/2+(y-270)*k)+'px';
        el.style.width=size*k+'px';
        el.style.transform='translate(-50%,-50%) rotate('+angle+'rad)'+(!i&&Math.cos(a)<0?' scaleX(-1)':'');
        el.style.visibility=(i===1&&!n||i===2&&!b)?'hidden':'';
      });
      canvas.dataset.frame=n;
    }
    async function tick(){
      clearTimeout(timer);
      if(!active()||busy)return;
      busy=true;
      const start=performance.now();
      try{
        const list=await (frames??=readFrames());
        if(reduced.matches)index=0;
        const f=list[index],bitmap=await createImageBitmap(f.blob);
        if(disposed){bitmap.close();return}
        ctx.drawImage(bitmap,f.x,f.y);
        bitmap.close();
        align(index);
        index=(index+1)%list.length;
        if(active()&&!reduced.matches)timer=setTimeout(tick,Math.max(12,f.delay-performance.now()+start));
      }catch(error){
        failed=true;
        original.src=url;canvas.replaceWith(original);
        console.warn('Binary motion fallback',error);
      }finally{busy=false}
    }
    const resize=new ResizeObserver(()=>align(Number(canvas.dataset.frame)||0));
    resize.observe(scene);
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;tick()});
    observer.observe(scene);
    reduced.addEventListener('change',tick);
    document.addEventListener('visibilitychange',tick);
    document.addEventListener('close',tick,true);
    return ()=>{
      disposed=true;clearTimeout(timer);resize.disconnect();observer.disconnect();
      reduced.removeEventListener('change',tick);
      document.removeEventListener('visibilitychange',tick);
      document.removeEventListener('close',tick,true);
    };
  };
})();
