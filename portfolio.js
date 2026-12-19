(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const html = document.documentElement;
  const viewer = $('#viewer'),
    screen = $('.screen'),
    controls = $('.controls'),
    palette = $('#palette');
  const dev = $('.dev'),
    header = $('header');
  const choose = (tr, en) => (html.lang === 'en' ? en : tr);
  const icon = (id) => '<svg class="ico" aria-hidden="true"><use href="#i-' + id + '"/></svg>';
  let toastId;
  function toast(message) {
    $('#toast').textContent = message;
    clearTimeout(toastId);
    toastId = setTimeout(() => ($('#toast').textContent = ''), 2400);
  }
  function pressed(button) {
    const next = button.getAttribute('aria-pressed') !== 'true';
    button.setAttribute('aria-pressed', next);
    return next;
  }
  function menu(show) {
    header.classList.toggle('open', show);
    $('.menu-toggle').setAttribute('aria-expanded', show);
    if (show) $('nav a').focus({ preventScroll: true });
  }
  $('.menu-toggle').onclick = () => menu(!header.classList.contains('open'));
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.menu-toggle')) menu(false);
  });
  document.addEventListener('focusin', (e) => {
    if (!header.contains(e.target)) menu(false);
  });

  const translated = $$('[data-en]').map((element) => ({ element, tr: element.textContent }));
  const labels = $$('[data-label]').map((element) => ({ element, tr: element.getAttribute('aria-label') }));
  function language(lang) {
    html.lang = lang;
    document.title = 'Yusuf Mete Aloğlu — ' + choose('Portfolyo', 'Portfolio');
    for (const { element, tr } of translated) element.textContent = choose(tr, element.dataset.en);
    for (const { element, tr } of labels)
      element.setAttribute('aria-label', choose(tr, element.dataset.label));
    $$('.lang button').forEach((button) => button.setAttribute('aria-pressed', button.lang === lang));
    dev.title = dev.getAttribute('aria-label') + ' · Ctrl + K';
    dimensions();

    try {
      localStorage.setItem('yma-language-choice', lang);
    } catch {}
    window.ScrollTrigger?.refresh();
  }
  for (const button of $$('.lang button')) button.onclick = () => language(button.lang);

  let lang;
  try {
    lang = localStorage.getItem('yma-language-choice');
  } catch {}
  language(lang === 'tr' ? 'tr' : 'en');
  const calScript = document.createElement('script');
  calScript.src = 'https://app.cal.com/embed/embed.js';
  // Queue the inline commands until Cal replaces its bootstrap function.
  window.Cal = function () { window.Cal.q.push(arguments); };
  window.Cal.q = [];
  window.Cal.ns = {};
  window.Cal.loaded = true;
  {
    Cal('init', { origin: 'https://cal.com' });
    Cal('inline', {
      elementOrSelector: '#booking',
      calLink: 'yusuf-mete-aloglu-wzncqm/30-dakika',
      config: { 'ui.color-scheme': 'light', theme: 'light', layout: 'month_view' },
    });
    Cal('ui', { colorScheme: 'light', theme: 'light', hideEventTypeDetails: false, layout: 'month_view' });
  };
  document.head.append(calScript);

  function dimensions() {
    if (!document.body.classList.contains('debug')) return;
    for (const node of $$('[data-node]'))
      node.dataset.info = node.dataset.node + ' · ' + node.offsetWidth + ' × ' + node.offsetHeight;
  }
  dev.onclick = () => {
    const on = pressed(dev);
    document.body.classList.toggle('debug', on);
    dimensions();
    toast(
      on
        ? choose('Geliştirici modu açık · Ctrl + K', 'Developer mode on · Ctrl + K')
        : choose('Geliştirici modu kapalı', 'Developer mode off'),
    );
  };
  window.addEventListener('resize', dimensions);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && header.classList.contains('open')) {
      menu(false);
      $('.menu-toggle').focus();
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (palette.open) return palette.close();
      if (viewer.open) return;
      menu(false);
      const jump = $('.jump');
      jump.replaceChildren();
      for (const link of $$('nav a')) {
        const a = link.cloneNode(true);
        a.insertAdjacentHTML('beforeend', icon('go'));
        a.onclick = () => palette.close();
        jump.append(a);
      }
      const button = document.createElement('button');
      button.textContent = dev.getAttribute('aria-label');
      button.insertAdjacentHTML('beforeend', icon('code'));
      button.onclick = () => {
        palette.close();
        dev.click();
      };
      jump.append(button);
      palette.showModal();
      $('a', jump).focus();
    }
  });
  for (const dialog of [viewer, palette]) {
    $('[data-close]', dialog).onclick = () => dismiss(dialog);
    dialog.addEventListener('click', (e) => {
      const box = dialog.getBoundingClientRect();
      if (
        e.target === dialog &&
        (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
      )
        dismiss(dialog);
    });
  }

  function sign(svg, duration = 1600) {
    const paths = $$('#signature-traces path').map((p) => p.cloneNode(false));
    svg.replaceChildren(...paths);
    if (reduced.matches) return;
    const sum = paths.reduce((n, p) => n + p.getTotalLength(), 0);
    let delay = 0;
    for (const p of paths) {
      const time = (duration * p.getTotalLength()) / sum;
      p.style.strokeDasharray = '1';
      p.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: time, delay, fill: 'both' });
      delay += time;
    }
  }
  const heading=$('#title');
  for(const row of $$('span',heading)){
    const text=row.firstChild;
    text.replaceWith(...Array.from(text.textContent,char=>{
      if(char===' ') return document.createTextNode(' ');
      const letter=document.createElement('i');
      letter.textContent=char;
      return letter;
    }));
  }
  const letters=$$('i',heading);
  const stage=$('.stage');
  function rest(){
    heading.style.translate='';
    for(const letter of letters)letter.style.translate=letter.style.rotate='';
  }
  stage.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||reduced.matches||$('.motion-toggle').getAttribute('aria-pressed')==='true')return;
    const bounds=letters.map(letter=>letter.getBoundingClientRect());
    heading.style.translate=(.5-e.clientX/innerWidth)*7+'px '+(.5-e.clientY/innerHeight)*5+'px';
    bounds.forEach((r,i)=>{
      const dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2;
      const weight=Math.exp(-(dx*dx+dy*dy)/11000);
      letters[i].style.translate='0 '+(-5*weight)+'px';
      letters[i].style.rotate=(dx*.03*weight)+'deg';
    });
  });
  stage.addEventListener('pointerleave',rest);
  reduced.addEventListener('change',rest);
  $('.motion-toggle').addEventListener('click',rest);
  const farewell=$('.farewell');
  const signing=new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting) return;
    sign(farewell,1250);

  },{threshold:.5});
  signing.observe(farewell);
  // Use the real signature endpoint, section edges and title baselines.
  // A single path keeps ink continuous even when the layout reflows.
  const thread = $('.thread'),
    ink = $('path', thread);
  let drawingFrame = 0;
  function trace() {
    drawingFrame = 0;
    const total = Number(ink.dataset.length);
    const runway = $('#top').offsetHeight - $('.hero').offsetHeight;
    const y = window.scrollY - runway;
    if (!total) return;
    const heights = thread.clientHeight - innerHeight - runway;
    const pos = Math.max(0, Math.min(1, y / Math.max(1, heights)));
    const progress = pos < 0.27 ? pos * 1.34 : 0.3618 + ((pos - 0.27) * 0.6382) / 0.73;
    ink.style.strokeDashoffset = total * (1 - progress);
  }
  function threadGeometry() {
    const rect = (n) => $(n).getBoundingClientRect();
    const top = rect('main').top;
    const height = rect('main').height;
    const width = rect('main').width;
    const left = rect('header').left;
    const small = width < 801;
    const anchor = new DOMPoint(348, 77).matrixTransform($('.art .signature').getScreenCTM());
    anchor.y += $('#top').offsetHeight - $('.hero').offsetHeight - (rect('.hero').top - top);
    const project = rect('#projects').top - top;
    // Layout offsets exclude the temporary GSAP entrance transform.
    const title = $('#work-title');
    const baseline = rect('#projects .wrap').top - top + title.offsetTop + title.offsetHeight + 12;
    const experiments = rect('#playground').top - top;
    const about = rect('#about').top - top;
    const contact = rect('#contact').top - top;

    const x = left * 0.46,
      r = width - x,
      end = rect('.links-link').top - top + $('.links-link').offsetHeight/2;
    const tip=width/2+$('.links-link').offsetWidth/2;
    const loop=Math.min(36,(r-tip)*.21);
    const lead = small
      ? [
          'C',
          anchor.x - 12,
          anchor.y - top + 12,
          r,
          anchor.y - top + 8,
          r,
          anchor.y - top + 55,
          'L',
          r,
          baseline - 63,
          'C',
          r,
          baseline + 45,
          x,
          baseline - 8,
          x,
          baseline + 30,
        ]
      : [
          'C',
          anchor.x - 60,
          anchor.y - top + 20,
          width * 0.65,
          project - 70,
          width * 0.81,
          project,
          'C',
          width * 0.97,
          project + 90,
          width * 0.48,
          baseline - 140,
          width * 0.55,
          baseline - 80,
          'S',
          width * 0.8,
          baseline - 196,
          width * 0.53,
          baseline - 26,
          'C',
          width * 0.4,
          baseline + 23,
          x,
          baseline - 13,
          x,
          baseline + 40,
        ];
    const path = [
      'M',
      anchor.x,
      anchor.y - top,
      ...lead,
      'S',
      left * 0.27,
      experiments - 90,
      x,
      experiments - 54,
      'C',
      left * 0.56,
      experiments + 40,
      r,
      experiments - 60,
      r,
      experiments + 44,
      'S',
      width - left * 0.33,
      about - 90,
      r,
      about - 40,
      'C',
      r,
      about + 48,
      x,
      about - 52,
      x,
      about + 45,
      'S',
      left * 0.12,
      contact - 85,
      x,
      contact - 39,
      'C',
      x,
      contact + 42,
      r,
      contact - 43,
      r,
      contact + 54,
      'C', r+left*.2,contact+175,r-left*.24,end-180,r,end-95,
      'C', r+8,end-30,tip+loop*3,end-4,tip+loop*1.6,end,
      'C', tip+loop*.6,end+6,tip+loop*.75,end-23,tip+loop*1.42,end-13,
      'C', tip+loop*2,end-2,tip+loop*.75,end+3,tip,end,
    ];
    thread.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
    ink.setAttribute('d', path.join(' '));
    const total = ink.getTotalLength();
    ink.dataset.length = total;
    ink.style.strokeDasharray = total;
    trace();
  }
  new ResizeObserver(threadGeometry).observe($('main'));
  document.fonts.ready.then(threadGeometry);
  window.addEventListener(
    'scroll',
    () => {
      if (!drawingFrame && !reduced.matches) drawingFrame = requestAnimationFrame(trace);
    },
    { passive: true },
  );
  if (window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
      for (const title of $$('.section h2')) {
        gsap.from(title, {
          clipPath: 'inset(0% 0% 100% 0%)',
          rotation: 2,
          y: 45,
          transformOrigin: 'left bottom',
          duration: 1.03,
          ease: 'power4.out',
          clearProps: 'clipPath,transform',
          scrollTrigger: { trigger: title, start: 'top 98%', once: true },
        });
      }
      const passage = (trigger, start = 'top 96%', end = 'top 48%') =>
        ({ trigger, start, end, scrub: 0.45 });
      gsap.from('.bio p', {
        y:70, opacity:0, stagger:.19, rotationX:-55, transformPerspective:800,
        scrollTrigger:passage('.bio','top 92%','top 40%'),
      });
      gsap.from('#contact h2 span', {
        xPercent:i=>i?28:-28, stagger:.1, ease:'power2.out',
        scrollTrigger:passage('#contact','top 95%','top 46%'),
      });
      const stamp = $('.type-art .signature');
      stamp.replaceChildren(...$$('#signature-traces path').map(path => path.cloneNode(false)));
      const pen = gsap.timeline({scrollTrigger: passage('.type-art', 'top 85%', 'top 32%')});
      for (const path of stamp.children) {
        pen.fromTo(path, {strokeDasharray: 1, strokeDashoffset: 1},
          {strokeDashoffset: 0, duration: path.getTotalLength(), ease: 'none'});
      }
      for (const el of $$('.bio figure')) {
        gsap.from(el, {
          y: 32,
          opacity: 0.25,
          duration: 0.65,
          ease: 'power2.out',
          clearProps: 'opacity,transform',
          scrollTrigger: { trigger: el, start: 'top 98%', once: true },
        });
      }
    });
  }
  for (const a of $$('.round.dev')) {
    a.addEventListener('pointermove', (e) => {
      if (reduced.matches || e.pointerType !== 'mouse') return;
      const r = a.getBoundingClientRect();
      a.style.translate =
        (e.clientX - r.left - r.width / 2) * 0.1 + 'px ' + (e.clientY - r.top - r.height / 2) * 0.16 + 'px';
    });
    a.addEventListener('pointerleave', () => (a.style.translate = ''));
  }
  for (const item of $$('.work-grid article')) {
    const cover = $('button', item);
    $('h3', item).onclick = () => cover.click();
  }
  const marks=$('.marks');
  const copy=marks.cloneNode(true);
  copy.setAttribute('aria-hidden','true');
  marks.after(copy,copy.cloneNode(true));
  const liveNodes=new Set();
  function resumeVisible(){
    document.body.classList.toggle('resting',document.hidden||viewer.open);
    liveNodes.forEach(node=>node.classList.add('in-frame'));
  }
  const watch=new IntersectionObserver(entries=>{
    for(const entry of entries){
      const node=entry.target;
      if(entry.isIntersecting) liveNodes.add(node); else liveNodes.delete(node);
      node.classList.toggle('in-frame',entry.isIntersecting);
    }
  });
  $$('.brand-band,.type-art,.crossing,.scan-scene').forEach(node=>watch.observe(node));
  document.addEventListener('visibilitychange',resumeVisible);
  window.addEventListener('pageshow',resumeVisible);
  if(window.gsap && window.ScrollTrigger){
    gsap.matchMedia().add('(prefers-reduced-motion:no-preference)',()=>{
      const band=$('.brand-band'),run=$('.brand-run'),bridge=$('.bridge');
      const panel=$('.bridge-panel');
      const light=document.createElement('div');
      light.className='light-panel';
      light.setAttribute('aria-hidden','true');
      const line=$('#craft-heading').cloneNode(true);
      line.removeAttribute('id');
      light.append(line);
      panel.append(light);
      const mirror=new MutationObserver(()=>{line.innerHTML=$('#craft-heading').innerHTML});
      mirror.observe($('#craft-heading'),{subtree:true,childList:true});
      // Read live bounds so switching languages cannot leave stale scroll offsets.
      const active=new Set();
      let frame=0,shown=null,previous=0;
      const clamp=value=>Math.min(1,Math.max(0,value));
      function paint(now){
        frame=0;
        if(active.has(bridge)){
          const box=bridge.getBoundingClientRect();
          const t=clamp(-box.top/Math.max(1,box.height-innerHeight));
          const dt=Math.min(60,now-previous);
          previous=now;
          shown=shown===null||Math.abs(t-shown)<.0005?t:t-(t-shown)*Math.exp(-dt/110);
          if(t!==shown)schedule();
          const ease=shown*shown*(3-2*shown);
          panel.style.setProperty('--rise',130*ease-15+'%');
          panel.style.setProperty('--lift',(1-ease)*12+'px');
          panel.style.setProperty('--scale',.96+.04*Math.sin(ease*Math.PI)+'');
        }
        if(active.has(band)){
          const box=band.getBoundingClientRect();
          const t=clamp((innerHeight-box.top)/(innerHeight+box.height));
          run.style.transform='translate3d('+((t-1)*100/3)+'%,0,0)';
        }
      }
      function schedule(){if(active.size&&!frame)frame=requestAnimationFrame(paint)}
      const visible=new IntersectionObserver(entries=>{
        entries.forEach(entry=>entry.isIntersecting?active.add(entry.target):active.delete(entry.target));
        schedule();
      },{rootMargin:'200px'});
      visible.observe(band);visible.observe(bridge);
      window.addEventListener('scroll',schedule,{passive:true});
      window.addEventListener('resize',schedule);
      return ()=>{
        cancelAnimationFrame(frame);
        window.removeEventListener('scroll',schedule);
        window.removeEventListener('resize',schedule);
        visible.disconnect();mirror.disconnect();light.remove();run.style.transform='';
      };
    });
  }
  // Desktop scrolling drives the same native scroller used by touch and keyboard.
  const journey=$('.journey'), rail=$('.rail'), frame=$('.rail-frame');
  const desktop=matchMedia('(min-width:801px) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
  let tracking=false, travel=0, pending=0;
  let railTime=0, position=0;
  function syncRail(now=performance.now()){
    pending=0;
    if(tracking){
      const target=Math.min(travel,Math.max(0,-journey.getBoundingClientRect().top));
      const dt=Math.min(60,now-railTime);
      railTime=now;
      position=Math.abs(target-position)<.35?target:target-Math.sign(target-position)*Math.min(220,Math.abs(target-position))*Math.exp(-dt/135);
      rail.scrollLeft=position;
      if(position!==target) requestRail();
    }
    const slide=Math.min(1,Math.max(0,rail.scrollLeft/Math.max(1,travel)));
    // On touch screens continue the fade even if the visitor skips the last swipe.
    const exit=tracking||reduced.matches?0:Math.max(0,Math.min(1,
      (innerHeight-journey.getBoundingClientRect().bottom)/(innerHeight*.65)));
    const progress=slide+(1-slide)*exit;
    const stops=[[232,216,189],[244,182,121],[175,92,52],[67,43,32],[35,25,20]];
    const n=progress*(stops.length-1),i=Math.min(stops.length-2,Math.floor(n));
    const t=(1-Math.cos((n-i)*Math.PI))/2;
    const rgb=stops[i].map((x,j)=>Math.round(x+(stops[i+1][j]-x)*t));
    journey.style.backgroundColor='rgb('+rgb.join(',')+')';
    journey.style.color=progress<.444?'#241409':'#fff7e8';
    if(!reduced.matches){
      const middle=rail.clientWidth/2;
      for(const card of rail.children){
        const d=Math.min(1,Math.abs(card.offsetLeft+card.offsetWidth/2-rail.scrollLeft-middle)/middle);
        card.style.setProperty('--distance',String(d*d));
      }
    }
  }
  let railVisible=false;
  new IntersectionObserver(([entry])=>{
    railVisible=entry.isIntersecting;
    requestRail();
  },{rootMargin:'160px'}).observe(journey);
  function requestRail(){
    if(railVisible && !pending) pending=requestAnimationFrame(syncRail);
  }
  rail.addEventListener('scroll',()=>{if(!tracking) syncRail()},{passive:true});
  function measureRail(){
    travel=rail.scrollWidth-rail.clientWidth;
    tracking=!reduced.matches && desktop.matches && travel>0 && frame.scrollHeight<=innerHeight+1;
    journey.style.setProperty('--travel',travel+'px');
    journey.classList.toggle('tracking',tracking);
    if(!tracking)syncRail();
    requestRail();
  }
  new ResizeObserver(measureRail).observe(rail);
  desktop.addEventListener('change',measureRail);
  window.addEventListener('resize',measureRail);
  window.addEventListener('scroll',requestRail,{passive:true});
  function moveRail(direction){
    const step=rail.children[1].offsetLeft-rail.children[0].offsetLeft;
    const target=Math.max(0,Math.min(travel,rail.scrollLeft+direction*step));
    const behavior=reduced.matches?'instant':'smooth';
    if(tracking) window.scrollTo({top:scrollY+journey.getBoundingClientRect().top+target,behavior});
    else rail.scrollTo({left:target,behavior});
  }

  rail.onkeydown=e=>{
    if(!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;
    e.preventDefault();
    moveRail({ArrowLeft:-1,ArrowRight:1,Home:-4,End:4}[e.key]);
  };
  measureRail();

  const collection = {
    karga: [
      'Karga UAV',
      'Farklı liselerden öğrencilerin oluşturduğu Karga İHA için iki dilli tanıtım sitesi. Ziyaretçiler ekibin ne üzerinde çalıştığını öğrenip takımla görüşme planlayabiliyor.',
      'A bilingual website for Karga İHA, a team of students from several high schools. Visitors can explore the team’s work and book a meeting.',
    ],
    folio: [
      'Yusuf Mete Aloğlu',
      'Web çalışmalarımı ve etkileşim deneylerimi aynı sayfada göstermek için bu kişisel portfolyoyu tasarladım.',
      'I designed this personal portfolio to bring my web projects and interactive experiments together on one page.',
    ],
    binary: [
      'Binary World',
      'Bodie kasabasını rakamlara dönüştürmek için sürgüyü kaydır.',
      'Move the slider to turn the town of Bodie into digits.',
    ],
    ink: [
      'Signature',
      'İmza, kalemin hareketini izleyen yedi ayrı SVG eğrisinden oluşuyor.',
      'The signature is drawn with seven separate SVG paths that follow the movement of a pen.',
    ],
    gravity: [
      'Physics',
      'Çalı, tekerlek ve paraları sürükleyip fırlat. Boşlukla seç, yön tuşlarıyla hareket ettir.',
      'Fling tumbleweeds, wheels and coins. Press Space to select and use the arrow keys to move.',
    ],
  };
  function action(title, handler, symbol = 'restart') {
    const button = document.createElement('button');
    button.className = 'pill';
    button.textContent = title;
    button.insertAdjacentHTML('beforeend', icon(symbol));
    button.onclick = handler;
    controls.append(button);
  }
  function slider(label, onchange) {
    const input = document.createElement('input');
    input.type = 'range';
    input.value = 50;
    input.setAttribute('aria-label', label);
    input.oninput = () => onchange(input.valueAsNumber);
    controls.append(input);
    return input;
  }
  function binary() {
    screen.innerHTML='<div class="scan-scene in-frame"><img src="./assets/bodie.png" alt="Bodie"><img class="scan-code" alt=""><div class="scan-edge" aria-hidden="true"><span>‹ ›</span></div></div>';
    const scene=screen.firstChild;
    const input=slider(choose('Görselleri karşılaştır','Compare images'),value=>scene.style.setProperty('--split',value+'%'));
    scene.append(input);
    cleanup=window.prepareBodie(scene);
  }
  function signature() {
    screen.innerHTML = '<svg class="sign-demo" viewBox="0 0 360 148" aria-hidden="true"></svg>';
    const svg = $('svg', screen);
    const progress=slider(choose('İmza çizimi','Signature progress'),n=>{
      stop();
      let remaining=total*n/100;
      lines.forEach((line,i)=>{
        line.style.strokeDashoffset=1-Math.min(1,Math.max(0,remaining/lengths[i]));
        remaining-=lengths[i];
      });
    });
    const lines=$$('#signature-traces path').map(path=>path.cloneNode(false));
    svg.replaceChildren(...lines);
    const lengths=lines.map(line=>line.getTotalLength()),total=lengths.reduce((x,y)=>x+y);
    lines.forEach(line=>line.style.strokeDasharray='1');
    let frame=0;
    const stop=()=>cancelAnimationFrame(frame);
    function replay(){
      stop();
      const start=performance.now();
      function draw(now){
        progress.value=Math.min(100,(now-start)/31);
        progress.oninput();
        if(progress.valueAsNumber<100)frame=requestAnimationFrame(draw);
      }
      frame=requestAnimationFrame(draw);
    }
    progress.step='0.1';
    progress.value=100;
    if(!reduced.matches){
      action(choose('Tekrar çiz','Draw again'),replay);
      replay();
    }
    cleanup=stop;
  }

  // Fixed steps keep collision response consistent across different refresh rates.
  function gravity(canvas) {
    const ctx = canvas.getContext('2d');
    const sprites=['brush','wheel','coin'].map(kind=>{
      const sprite=document.createElement('canvas');
      sprite.width=sprite.height=192;
      const c=sprite.getContext('2d');
      c.translate(96,96);
      function ring(r,width,color){
        c.strokeStyle=color;c.lineWidth=width;
        c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();
      }
      if(kind==='brush'){
        for(let i=0;i<76;i++){
          c.rotate(2.4);
          c.lineWidth=1+i%4;
          c.strokeStyle=['#b27937','#eec788','#885429'][i%3];
          const end=66+22*Math.sin(i*7);
          c.beginPath();c.moveTo(-32,0);c.quadraticCurveTo(14,54,end,-12);
          c.moveTo(end*.55,17);c.lineTo(end*.81,34);c.lineTo(end*.65,36);
          c.moveTo(end*.73,8);c.lineTo(end,-30);c.stroke();
        }
      }else if(kind==='wheel'){
        for(let i=0;i<12;i++){
          c.rotate(Math.PI/6);c.fillStyle='#bc7c44';c.fillRect(0,-4,80,8);
          c.fillStyle='#efc58e';c.fillRect(0,-4,80,2);
        }
        ring(80,16,'#92572b');ring(89,6,'#bcb6a3');ring(72,3,'#f0c27e');
        ring(14,14,'#64371f');ring(13,6,'#e9c396');
      }else{
        const g=c.createLinearGradient(-70,-70,60,75);
        g.addColorStop(0,'#985122');g.addColorStop(.48,'#ffe69f');g.addColorStop(1,'#be7429');
        c.fillStyle=g;c.beginPath();c.arc(0,0,90,0,7);c.fill();
        ring(87,5,'#fbe0a3');ring(74,3,'#8a461f');
        c.setLineDash([3,6]);ring(80,4,'#704124');
        c.fillStyle='#75401e';c.font='bold 92px Georgia';c.textAlign='center';c.fillText('★',0,31);
      }
      return sprite;
    });
    let active=0,pointer=null,stamp=0;
    canvas.tabIndex=0;
    canvas.setAttribute('aria-label',choose('Nesne seçmek için boşluk, fırlatmak için yön tuşları','Space selects an object, arrow keys throw it'));
    const balls = [];
    let w,
      h,
      held,
      last = 0,
      frame = 0,
      acc = 0,
      paused = reduced.matches;
    function add(x, y) {
      if (balls.length >= 28) balls.shift();
      const r = Math.min(h, w) * (0.055 + Math.random() * 0.065);
      balls.push({ x, y, r, vx: Math.random() * 200 - 100, vy: -70, angle:0, sprite:sprites[balls.length%3] });
    }
    function step(dt) {
      for (const b of balls) {
        if (b === held) continue;
        b.vx *= Math.exp(-dt*(b.y>=h-b.r-.5?1.45:.13));
        b.angle += b.vx*dt/b.r;
        b.vy += 950 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
      }
      for (let i = 0; i < balls.length; i++) {
        const a = balls[i];
        for (let j = 0; j < i; j++) {
          const b = balls[j],
            dx = b.x - a.x,
            dy = b.y - a.y;
          const distance = Math.hypot(dx, dy) || 0.001;
          if (distance >= a.r + b.r) continue;
          const nx = dx===0&&dy===0?1:dx / distance,
            ny = dy / distance,
            pen = a.r + b.r - distance;
          const wa = a === held ? 0 : 1 / (a.r * a.r),
            wb = b === held ? 0 : 1 / (b.r * b.r);
          const ratio = wa / (wa + wb);
          a.x -= nx * pen * ratio;
          a.y -= ny * pen * ratio;
          b.x += nx * pen * (1 - ratio);
          b.y += ny * pen * (1 - ratio);
          const impulse = Math.min(0, (b.vx - a.vx) * nx + (b.vy - a.vy) * ny) * 1.76;
          a.vx += nx * impulse * ratio;
          a.vy += ny * impulse * ratio;
          b.vx -= nx * impulse * (1 - ratio);
          b.vy -= ny * impulse * (1 - ratio);
        }
      }
      for (const b of balls) {
        if (b.x < b.r || b.x > w - b.r) {
          b.x = Math.max(b.r, Math.min(w - b.r, b.x));
          b.vx *= -0.83;
        }
        if (b.y < b.r || b.y > h - b.r) {
          b.y = Math.max(b.r, Math.min(h - b.r, b.y));
          b.vy = Math.abs(b.vy) < 14 ? 0 : b.vy * -0.78;
          b.vx *= 0.98;
        }
      }
    }
    function paint() {
      ctx.clearRect(0, 0, w, h);
      for (const b of balls) {
        ctx.save();
        ctx.translate(b.x,b.y);
        ctx.rotate(b.angle);
        ctx.drawImage(b.sprite,-b.r,-b.r,b.r*2,b.r*2);
        if(canvas.matches(':focus-visible') && b===balls[active]){
          ctx.beginPath();ctx.arc(0,0,b.r+3,0,7);
          ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();
        }
        ctx.restore();
      }
    }
    function run(t) {
      if (paused) return;
      acc += Math.min((t - last) * 0.001, 0.04);
      last = t;
      while (acc >= 1 / 120) {
        step(1 / 120);
        acc -= 1 / 120;
      }
      paint();
      frame = requestAnimationFrame(run);
    }
    function reset() {
      active=0;acc=0;pointer=null;balls.length = 0;
      held = null;
      for (let i = 0; i < 8; i++) add((((i % 4) + 0.5) * w) / 4, (i < 4 ? 0.22 : 0.52) * h);
      paint();
    }
    const observer = new ResizeObserver(() => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      if (!w || !h) return;
      canvas.width = w * 2;
      canvas.height = h * 2;
      ctx.scale(2, 2);
      reset();
    });
    observer.observe(canvas);
    canvas.onfocus=canvas.onblur=paint;
    canvas.onkeydown=e=>{
      if(!balls.length)return;
      if(e.key===' ') active=(active+1)%balls.length;
      else if(e.key.startsWith('Arrow')){
        const b=balls[active],dx=+(e.key==='ArrowRight')-(e.key==='ArrowLeft');
        const dy=+(e.key==='ArrowDown')-(e.key==='ArrowUp');
        if(paused){
          b.x=Math.max(b.r,Math.min(w-b.r,b.x+dx*16));
          b.y=Math.max(b.r,Math.min(h-b.r,b.y+dy*16));
        }else{b.vx=dx*420;b.vy=dy*480-120}
      }else return;
      e.preventDefault();paint();
    };
    canvas.onpointerdown=e=>{
      if(pointer!==null)return;
      pointer=e.pointerId;stamp=e.timeStamp;
      canvas.setPointerCapture(pointer);
      held=balls.findLast(b=>Math.hypot(b.x-e.offsetX,b.y-e.offsetY)<=b.r);
      if(!held){add(e.offsetX,e.offsetY);held=balls.at(-1)}
      active=balls.indexOf(held);
      held.vx=held.vy=0;
      if(paused)paint();
    };
    canvas.onpointermove=e=>{
      if(!held||pointer!==e.pointerId)return;
      const rate=1000/Math.max(8,e.timeStamp-stamp);
      stamp=e.timeStamp;
      const x=Math.max(held.r,Math.min(w-held.r,e.offsetX));
      const y=Math.max(held.r,Math.min(h-held.r,e.offsetY));
      held.vx=Math.max(-950,Math.min(950,(x-held.x)*rate));
      held.vy=Math.max(-950,Math.min(950,(y-held.y)*rate));
      held.angle+=(x-held.x)/held.r;
      held.x=x;held.y=y;
      if(paused)paint();
    };
    canvas.onlostpointercapture=e=>{
      if(e.pointerId!==pointer)return;
      if(held && e.timeStamp-stamp>75) held.vx=held.vy=0;
      pointer=null;held=null;
    };
    const toggler = document.createElement('button');
    toggler.className = 'pill';
    const label = () =>
      (toggler.textContent = paused ? choose('Oynat', 'Play') : choose('Duraklat', 'Pause'));
    label();
    controls.append(toggler);
    toggler.onclick = () => {
      paused = !paused;
      cancelAnimationFrame(frame);
      if (!paused) {
        last = performance.now();
        frame = requestAnimationFrame(run);
      }
      label();
    };
    action(choose('Sıfırla', 'Reset'), reset);
    action(
      choose('Nesne ekle', 'Add object'),
      () => {
        add(w * (0.15 + 0.7 * Math.random()), h * 0.16);
        if (paused) paint();
      },
      'next',
    );
    const visibility=new IntersectionObserver(([entry])=>{
      cancelAnimationFrame(frame);
      if(entry.isIntersecting&&!paused){
        last=performance.now();
        frame=requestAnimationFrame(run);
      }
    });
    visibility.observe(canvas);
    return () => {
      visibility.disconnect();
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }
  // Each reader owns its listeners and animation cleanup.
  let cleanup;
  function projectDetails(name) {
    const folio=name==='folio';
    const rows=[
      [choose(folio?'Katkılarım':'Takımdaki görevim',folio?'My contributions':'My role on the team'),
        folio?choose('Arayüz tasarımı, 3B modelleme ve etkileşim geliştirme','Interface design, 3D modelling and interaction development'):choose('Yazılım Başkanı','Head of Software')],
      [choose(folio?'Süreç':'Site akışı',folio?'Process':'Site flow'),folio?
        choose('Şapkayı eğrilerle modelledim, Three.js ile aydınlattım ve imzanın devamını kaydırmaya bağladım.','I modelled the hat with curves, lit it in Three.js and tied the signature line to scrolling.'):
        choose('Takımı tanı → Çalışmaları incele → Görüşme planla.','Meet the team → Explore their work → Book a meeting.')],
      [choose('Teknolojiler','Technologies'),folio?'HTML, CSS, JavaScript, Three.js, GSAP':'HTML, CSS, JavaScript']
    ];
    for(const [key,value] of rows){
      const row=document.createElement('div');
      row.append(document.createElement('dt'),document.createElement('dd'));
      row.firstChild.textContent=key;
      row.lastChild.textContent=value;
      $('.credits').append(row);
    }
    link(choose('Canlı site','Live site'),folio?'https://yusuf-mete-aloglu.github.io/yusuf-mete-aloglu/':'https://yusuf-mete-aloglu.github.io/karga-iha/?intro=1&v=cal-heading');
    link(choose('Kaynak kod','Source code'),'https://github.com/yusuf-mete-aloglu/'+(folio?'yusuf-mete-aloglu':'karga-iha'));
  }
  function link(label,url){
      const a=document.createElement('a');
      a.className='pill';a.target='_blank';a.rel='noopener noreferrer';a.href=url;
      a.textContent=label;a.insertAdjacentHTML('beforeend',icon('up')); controls.append(a);
    }
  // A hash route works on a static host and keeps the index alive beneath the reader.
  const paths={karga:'works/karga',folio:'works/portfolio',binary:'playground/binary-world',ink:'playground/signature',gravity:'playground/physics'};
  const trigger=name=>$('[data-show="'+name+'"]');
  const back=$('[data-close]',viewer);
  const end=$('.reader-end');
  const locale=$('body > .lang').cloneNode(true);
  $('.dialog-head',viewer).append(locale);
  $$('button',locale).forEach(button=>button.onclick=()=>{
    const offset=viewer.scrollTop;
    language(button.lang);
    show(viewer.dataset.page);
    viewer.scrollTop=offset;
    button.focus({preventScroll:true});
  });
  function resetReader(){
    cleanup?.();cleanup=null;
    screen.replaceChildren();controls.replaceChildren();end.replaceChildren();
  }
  function show(name){
    resetReader();
    const work=paths[name].startsWith('works/');
    viewer.dataset.page=name;
    viewer.classList.toggle('case-study',work);
    viewer.classList.toggle('karga-view',name==='karga');
    $('.karga-story').hidden=name!=='karga';
    const [title,tr,en]=collection[name];
    $('#viewer-name').textContent=title;
    document.title=title+' — Yusuf Mete Aloğlu';
    $('.caption').textContent=choose(tr,en);
    $('.credits').replaceChildren();
    const label=work?choose('Seçili İşlere dön','Back to Selected Works'):choose('Playground’a dön','Back to Playground');
    back.textContent='←  '+label;
    back.setAttribute('aria-label',label);
    if(!viewer.open)viewer.showModal();
    document.body.classList.add('resting');
    viewer.scrollTop=0;
    back.focus({preventScroll:true});
    if(work){
      projectDetails(name);
      if(name==='folio'){
        const img=new Image();
        img.src='./assets/portfolio-preview.webp?v=72';
        img.alt=choose('Portfolyo açılışı','Portfolio opening');
        screen.append(img);
      }
      const leave=document.createElement('button');
      leave.textContent='← '+label;leave.onclick=()=>dismiss(viewer);
      const contact=document.createElement('a');
      contact.href='#contact';contact.textContent=choose('İletişime geç','Get in Touch')+' ↗';
      end.append(leave,contact);
    }else{
      if(name==='binary')binary();
      if(name==='ink')signature();
      if(name==='gravity'){
        const canvas=document.createElement('canvas');
        screen.append(canvas);cleanup=gravity(canvas);
      }
      link(choose('Kodu gör','View code'),name==='binary'?'./bodie.js':'./portfolio.js');
    }
  }
  function closeReader(){
    if(!viewer.open)return;
    viewer.close();
    resetReader();
    document.title='Yusuf Mete Aloğlu — '+choose('Portfolyo','Portfolio');
    resumeVisible();
  }
  let changing=false,queuedBack=false;
  async function transition(kind,commit,returning=false){
    if(changing)return;
    if(reduced.matches){commit();return}
    changing=true;
    const veil=document.createElement('div');
    const work=kind==='karga'||kind==='folio';
    const experiment=kind==='ink'||kind==='gravity'||kind==='binary';
    veil.className='passage '+(work?'work-pass':kind);
    if(work){
      const mark=$('.crest,.folio-mark',trigger(kind)).cloneNode(true);
      veil.append(mark);
      veil.dataset.work=kind;
    }
    veil.setAttribute('aria-hidden','true');
    if(kind==='ink')veil.innerHTML='<svg viewBox="0 0 360 148"><use href="#signature-traces"/></svg>';
    if(kind==='binary')for(let i=0;i<36;i++){
      const bit=document.createElement('i');
      bit.textContent=String(i%2);veil.append(bit);
      bit.animate([{transform:'translateY('+(i%5-2)*50+'px)'},{transform:'translateY(0)'},{transform:'translateY('+(2-i%5)*50+'px)'}],{duration:980,direction:returning?'reverse':'normal'});
    }
    const mount=()=>{
      const root=viewer.open?viewer:document.body;
      if(veil.parentNode && veil.moveBefore)root.moveBefore(veil,null);
      else root.append(veil);
    };
    const a=returning?'inset(0 0 100% 0)':'inset(100% 0 0 0)';
    const b=returning?'inset(100% 0 0 0)':'inset(0 0 100% 0)';
    const wipe=(from,to,duration)=>veil.animate([{clipPath:from},{clipPath:to}],{duration,easing:'cubic-bezier(.65,0,.22,1)',fill:'forwards'}).finished;
    try{
      mount();
      await wipe(a,'inset(0%)',work?340:experiment?390:210);
      if(work||experiment)await new Promise(resolve=>setTimeout(resolve,work?90:150));
      commit();mount();
      await wipe('inset(0%)',b,work?380:experiment?440:260);
    }finally{
      veil.remove();
      changing=false;
      if(queuedBack && viewer.open)dismiss(viewer);
      queuedBack=false;
    }
  }
  const current=()=>Object.keys(paths).find(key=>paths[key]===location.hash.slice(1));
  history.scrollRestoration='manual';
  function savePosition(){
    history.replaceState({...history.state,y:window.scrollY},'');
  }
  function go(id,replace=false){
    if(changing)return;
    const target=document.getElementById(id);
    if(!target)return;
    if(!viewer.open)savePosition();
    transition(viewer.open?viewer.dataset.page:'section-wipe',()=>{
      closeReader();
      history[replace?'replaceState':'pushState']({},'','#'+id);
      target.scrollIntoView({behavior:'instant'});
      target.tabIndex=-1;
      target.focus({preventScroll:true});
      savePosition();
    },viewer.open);
  }
  function dismiss(dialog){
    if(dialog!==viewer)return dialog.close();
    if(changing){
      if(viewer.open)queuedBack=true;
      return;
    }
    if(history.state?.reader)history.back();
    else go(viewer.classList.contains('case-study')?'projects':'playground',true);
  }
  viewer.addEventListener('cancel',e=>{e.preventDefault();dismiss(viewer)});
  $$('[data-show]').forEach(el=>el.onclick=e=>{
    const name=el.dataset.show;
    if(changing)return;
    savePosition();
    transition(name,()=>{
      history.pushState({reader:true,y:scrollY},'','#'+paths[name]);
      show(name);
    });
  });
  document.addEventListener('click',e=>{
    const link=e.target.closest('a[href^="#"]');
    if(!link||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    const id=link.hash.slice(1);
    if(!document.getElementById(id))return;
    e.preventDefault();
    if(palette.open)palette.close();
    go(id);
  });
  function restore(){
    const name=current();
    const old=viewer.open?viewer.dataset.page:null;
    const y=history.state?.y;
    if(name){
      if(Number.isFinite(y))scrollTo({top:y,behavior:'instant'});
      show(name);
    }else{
      closeReader();
      if(Number.isFinite(y))scrollTo({top:y,behavior:'instant'});
      else document.getElementById(location.hash.slice(1)||'top')?.scrollIntoView({behavior:'instant'});
      if(old)trigger(old).focus({preventScroll:true});
    }
  }
  window.addEventListener('popstate',()=>{
    if(changing){restore();return}
    transition(current()||viewer.dataset.page||'section-wipe',restore,viewer.open);
  });
  document.addEventListener('DOMContentLoaded',()=>{if(location.hash)restore()});
})();
