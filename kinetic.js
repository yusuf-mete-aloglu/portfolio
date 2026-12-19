(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const button = document.querySelector('.sculpture');
  const canvas = button.querySelector('canvas');
  const pause = document.querySelector('.motion-toggle');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  let mode = 0,
    previous = 0,
    change = 1,
    time = 0,
    scroll = 0;
  let pointerX = 0,
    pointerY = 0,
    rx = 0,
    ry = 0,
    displayScroll = 0;
  let paused = reduced.matches,
    visible = false,
    last = 0,
    frame = 0,
    render,
    start;
  let drag = null, moved = false, yaw = 0, pitch = 0, spin = 0, scan = 0;
  const dev = document.querySelector('.dev');
  const sequence = window.createOpening?.(point);
  const smooth = (t) => t * t * (3 - 2 * t);
  function point(a,u=1) {
    const s=Math.sin(a), c=Math.cos(a);
    return [s*(1.53+2.02*u-.34*u**4*s*s),
      -.65+.11*u+u**3*(.93*s**4-.39*c**5)+.05*u*Math.sin(3*a),c*(1.79+1.95*u)];
  }
  function pose(){
    return {zoom:1.03, ax:pitch+.32+rx*.26+.05*Math.cos(time*.65)+displayScroll*.42,
      ay:yaw-.52+ry*.54+.18*Math.sin(time*.58)+displayScroll*1.4,
      az:-.14+.05*Math.sin(time*.76)-displayScroll*.45};
  }
  function hat(T,gl){
    const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
    const scene=new T.Scene(), group=new T.Group(), camera=new T.PerspectiveCamera(33,1,.1,60);
    scene.add(group,new T.HemisphereLight(0xffeddb,0x91482b,1.1));
    function lamp(color,power,x,y,z){
      const light=new T.DirectionalLight(color,power);
      light.position.set(x,y,z); scene.add(light);return light;
    }
    const key=lamp(0xfff2e2,3.15,-4,6,4);
    const rim=lamp(0xffbc77,4.55,3,2,-4);
    lamp(0xffedd5,1.35,-3,-1,-4);

    // Poly Haven Brown Leather, CC0. Keep grain scale consistent around the brim.
    const loader=new T.TextureLoader();
    function hideMap(channel,repeat){
      const tex=loader.load('./assets/leather-'+channel+'.jpg',request);
      tex.wrapS=tex.wrapT=T.RepeatWrapping;
      tex.repeat.set(repeat,1);
      tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
      return tex;
    }
    const hide={
      map:hideMap('Diffuse',4),normalMap:hideMap('nor_gl',4),
      roughnessMap:hideMap('Rough',4),normalScale:new T.Vector2(.54,.54),
      roughness:.89,side:T.DoubleSide
    };
    hide.map.colorSpace=T.SRGBColorSpace;
    const leather=new T.MeshStandardMaterial({...hide,vertexColors:true});
    const band=new T.MeshStandardMaterial({...hide,color:0xb29179,roughness:.78});
    const brass=new T.MeshStandardMaterial({color:0xbf8e55,metalness:.58,roughness:.38});
    const thread=new T.MeshBasicMaterial({color:0x98704b});
    const net=new T.LineBasicMaterial({color:0xeac396,transparent:true,opacity:0});
    const wires=new T.Group();group.add(wires);
    function mesh(g,m){
      const obj=new T.Mesh(g,m);group.add(obj);return obj;
    }
    function surface(fn,rows,mat,shade){
      const xyz=[],uv=[],colors=[],faces=[],lines=[];
      const N=160;
      for(let j=0;j<=rows;j++)for(let i=0;i<=N;i++){
        const u=j/rows,a=i*TAU/N,k=j*(N+1)+i;
        const pos=fn(a,u);
        xyz.push(...pos);
        if(mat===leather && i%2===0 && j%2===0) sequence?.surface.push(pos);
        if(fn===capSurface){
          // Project across the top rather than pinching the grain into a pole.
          uv.push(.5+pos[0]/10,.5+pos[2]/2.5);
        }else uv.push(i/N,u);
        const light=shade(a,u);
        colors.push(light,light,light);
        if(i<N&&j<rows)faces.push(k,k+1,k+N+1,k+1,k+N+2,k+N+1);
        if(i<N&&j%4===0)lines.push(k,k+1);
        if(j<rows&&i%5===0)lines.push(k,k+N+1);
      }
      const g=new T.BufferGeometry();
      for(const [key,arr,n] of [['position',xyz,3],['uv',uv,2],['color',colors,3]])g.setAttribute(key,new T.Float32BufferAttribute(arr,n));
      g.setIndex(faces);g.computeVertexNormals(); mesh(g,mat);
      const grid=new T.BufferGeometry();grid.setAttribute('position',g.attributes.position);grid.setIndex(lines);
      wires.add(new T.LineSegments(grid,net));
    }
    // Crown: a rolled shoulder around a recessed cattleman's crease.
    function crown(a,u){
      const s=Math.sin(a),c=Math.cos(a),t=Math.min(1,u/.72);
      const cap=Math.max(0,(u-.72)/.28),q=cap*Math.PI/2;
      const pinch=.22*Math.exp(-((c-.68)**2)/.035)*t*t;
      const roll=.014*Math.sin(5*a+2*t)+.012*Math.sin(11*a+3*t)+.008*Math.sin(17*a-t);
      const radius=(1-.16*t-pinch+roll*t+.025*Math.sin(23*t+3*a)*Math.exp(-((t-.26)**2)*35))*Math.cos(q);
      const x=1.53*s*radius,z=1.79*c*radius;
      const dip=.49*Math.exp(-x*x*3.3)*Math.sin(q)**1.6;
      return [x,-.69+2.03*t+.29*Math.sin(q)-dip-.13*t*z+.042*Math.sin(3*a+.4)*t*Math.cos(q)+.05*t*s*s*Math.cos(q)**2,z];
    }
    const strap=(a,u)=>{const [x,y,z]=crown(a,.024+.125*u);return [x*1.025,y,z*1.025]};
    surface(point,56,leather,(a,u)=>.19+.77*(1-Math.exp(-u*5))+.43*u**19-.25*Math.exp(-((u-.25)**2)*5)*Math.max(0,Math.sin(a)));
    const crownShade=(a,u)=>.22+.72*Math.sqrt(u)-.26*Math.exp(-((u-.149)**2)*850)+.05*Math.sin(7*a+u)*(1-u)+.32*Math.exp(-((u-.78)**2)*150)-.38*Math.max(0,(u-.87)/.13);
    function capSurface(a,u){return crown(a,.72+.28*u)}
    surface((a,u)=>crown(a,.72*u),72,leather,(a,u)=>crownShade(a,.72*u));
    surface(capSurface,36,leather,(a,u)=>crownShade(a,.72+.28*u));
    surface(strap,16,band,()=>1);
    function trim(fn,r,material){
      const path=new T.CatmullRomCurve3(Array.from({length:128},(_,i)=>new T.Vector3(...fn(i*TAU/128))),true);
      mesh(new T.TubeGeometry(path,240,r,8,true),material);
    }
    trim(a=>point(a,1),.036,band);
    for(const u of [0,1])trim(a=>strap(a,u),.019,band);
    const stitches=[];
    for(const fn of [a=>{const p=point(a,.954);p[1]+=.014;return p},...[.13,.87].map(u=>a=>{const [x,y,z]=strap(a,u);return [x*1.006,y,z*1.006]})]){
      for(let i=0;i<152;i++)stitches.push(...fn(i*TAU/152),...fn((i+.59)*TAU/152));
    }
    const seam=new T.BufferGeometry();seam.setAttribute('position',new T.Float32BufferAttribute(stitches,3));
    group.add(new T.LineSegments(seam,new T.LineBasicMaterial({color:thread.color})));
    const stud=new T.SphereGeometry(.052,16,10);
    for(let i=0;i<20;i++){
      const a=i*TAU/20, pin=mesh(stud,brass);
      pin.position.set(...strap(a,.5));
      if(i%5===2){
        pin.scale.setScalar(1.7);
        const ring=mesh(new T.TorusGeometry(.135,.022,8,32),brass);
        ring.position.copy(pin.position).multiplyScalar(1.015);ring.rotation.y=a;
      }
    }
    const colors=[new T.Color(1.05,1.03,1.21),new T.Color(.72,1.2,2.4),new T.Color(5.2,8,14)];
    const tint=colors[0].clone(), from=tint.clone();
    let lastMode=mode;
    return p=>{
      if(lastMode!==mode){from.copy(tint);lastMode=mode}
      key.position.set(-4+ry*1.5,6-rx,4);
      rim.position.set(3-ry,2.5+rx,-4);
      rim.intensity=3.8+.36*ry;
      // Render at the enlarged display size, including paused close-ups.
      const level=Math.ceil((p.screenScale||1)*2)/2;
      const side=Math.min(innerWidth<801?920:1440,Math.ceil(canvas.clientWidth*level*Math.min(2,Math.max(devicePixelRatio,1.55))));
      if(side && canvas.width!==side) renderer.setSize(side,side,false);
      renderer.setViewport(0,0,canvas.width,canvas.height);
      camera.position.z=p.distance||14.3;
      camera.zoom=p.lens||1;camera.updateProjectionMatrix();
      group.rotation.set(p.ax,p.ay,p.az);group.scale.setScalar(p.zoom);
      tint.copy(from).lerp(colors[mode],smooth(change));
      leather.color.copy(tint).multiplyScalar(1-.89*scan);
      wires.visible=scan>.01;net.opacity=scan*.85;wires.scale.setScalar(1.007);
      renderer.render(scene,camera);
    };
  }
  function wire(){
    const ctx=canvas.getContext('2d');
    return p=>{
      const s=canvas.width/800;
      ctx.setTransform(s,0,0,s,400*s,400*s);ctx.clearRect(-400,-400,800,800);
      ctx.rotate(p.az);
      ctx.fillStyle=['#ad6337','#62473a','#d7a574'][mode];ctx.strokeStyle='#efc189';ctx.lineWidth=4;
      ctx.beginPath();ctx.ellipse(0,66,322,85+p.ax*34,0,0,TAU);ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.moveTo(-163,62);ctx.bezierCurveTo(-138,-204,-170,-196,0,-166);
      ctx.bezierCurveTo(158,-193,121,-192,165,62);ctx.quadraticCurveTo(0,125,-163,62);ctx.fill();ctx.stroke();
      ctx.strokeStyle='#482517';ctx.lineWidth=38;ctx.beginPath();ctx.moveTo(-157,31);ctx.quadraticCurveTo(0,91,157,31);ctx.stroke();
    };
  }

  function request() {
    if (!frame && visible && render && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function tick(stamp) {
    frame = 0;
    if (!visible || document.hidden || document.querySelector('dialog[open]')) return;
    const dt = Math.min(0.05, (stamp - last) / 1000);
    if (!paused && dt < 1 / (68)) {
      request();
      return;
    }
    last = stamp;
    if (!paused) {
      time += dt;
      change = Math.min(1, change + dt / 1.12);

      rx += (pointerY - rx) * (1 - Math.exp(-dt * 6));
      ry += (pointerX - ry) * (1 - Math.exp(-dt * 6));
      displayScroll += (scroll - displayScroll) * (1 - Math.exp(-dt * 8));
    }
    const target = dev.getAttribute('aria-pressed') === 'true' || (drag && moved) ? 1 : 0;
    scan += (target - scan) * (paused ? 1 : 1 - Math.exp(-dt * 7));
    if (!paused && !drag) {
      yaw += spin * dt;
      spin *= Math.exp(-dt * 4);
    }
    const opening = 0;
    const p = pose();
    const shot = sequence?.draw(p,dt,paused);
    if ((!shot || shot.visible) && scroll < .88) render(p, opening);
    button.style.setProperty('--ring-angle', time * 15 + displayScroll * 155 + 'deg');
    if (!paused && !shot?.idle) request();
  }
  function label() {
    const en = document.documentElement.lang === 'en';
    const instruction = paused
      ? en
        ? 'Resume motion'
        : 'Hareketi başlat'
      : en
        ? 'Pause motion'
        : 'Hareketi duraklat';
    pause.setAttribute('aria-label', instruction);
    pause.setAttribute('aria-pressed', String(paused));
    pause.title = instruction;
  }
  function toggle(next) {
    paused = next;
    label();
    if (paused) {
      change = 1;
    }
    start = -5000;
    request();
  }
  pause.onclick = () => toggle(!paused);
  new MutationObserver(label).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['lang'],
  });
  reduced.addEventListener('change', () => toggle(reduced.matches));
  new MutationObserver(() => request()).observe(dev, {attributes:true, attributeFilter:['aria-pressed']});
  button.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    moved = false;
    spin = 0;
    drag = {id:e.pointerId, x:e.clientX, y:e.clientY, stamp:e.timeStamp};
    button.setPointerCapture(e.pointerId);
  };
  button.onlostpointercapture = e => {
    if (drag?.id !== e.pointerId) return;
    if (paused || e.timeStamp - drag.stamp > 90) spin = 0;
    drag = null;
    button.classList.remove('turning');
    request();
  };
  button.onclick = e => {
    if (moved && e.detail) return;
    previous = mode;
    mode = (mode + 1) % 3;
    change = paused ? 1 : 0;
    if (paused) previous = mode;
    pause.querySelector('.scene-number').textContent = '0' + (mode + 1) + ' / 03';
    request();
  };
  button.addEventListener('pointermove', (event) => {
    if (drag && event.pointerId === drag.id) {
      const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
      if (!moved && Math.hypot(dx, dy) < 6) return;
      moved = true;
      button.classList.add('turning');
      const unit = TAU / button.clientWidth;
      yaw += dx * unit;
      pitch += dy * unit;
      spin = Math.max(-9, Math.min(9, dx * unit * 1000 / Math.max(8, event.timeStamp - drag.stamp)));
      drag.x = event.clientX;
      drag.y = event.clientY;
      drag.stamp = event.timeStamp;
      request();
      return;
    }
    if (paused) return;
    const rect = button.getBoundingClientRect();
    pointerX = (2 * (event.clientX - rect.left)) / rect.width - 1;
    pointerY = (2 * (event.clientY - rect.top)) / rect.height - 1;
  });
  button.onpointerleave = () => (pointerX = pointerY = 0);
  const onScroll = () => {
    const runway = sequence?.length() || 0;
    scroll = Math.min(1, Math.max(0, (scrollY - runway) / innerHeight));
    request();
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  document.addEventListener('visibilitychange', request);
  document.addEventListener('close',request,true);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    request();
  }).observe(button);
  function resize() {
    const size = Math.min(
      innerWidth < 801 ? 840 : 1350,
      Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 1.8)),
    );
    if (size && canvas.width !== size) {
      canvas.width = canvas.height = size;
      request();
    }
  }
  new ResizeObserver(resize).observe(button);
  async function setup() {
    resize();
    const T = location.protocol === 'file:' ? null : await import('./vendor/three.min.js').catch(() => null);
    const gl = T && canvas.getContext('webgl2', { alpha: true, antialias: true });
    render = gl ? hat(T, gl) : wire();
    sequence?.connect(request);
    start = performance.now();
    label();
    request();
  }
  setup();
})();
