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
  const sound = $('.sound'),
    dev = $('.dev'),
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
    updateSound();
    try {
      localStorage.setItem('yma-language-choice', lang);
    } catch {}
    window.ScrollTrigger?.refresh();
  }
  for (const button of $$('.lang button')) button.onclick = () => language(button.lang);

  let audio, wind;
  function breeze(){
    const noise=audio.createBuffer(1,audio.sampleRate*5,audio.sampleRate);
    const samples=noise.getChannelData(0);
    for(let i=0;i<samples.length;i++)samples[i]=(Math.random()*2-1)*(.56+.32*Math.sin(i/samples.length*4*Math.PI));
    const source=audio.createBufferSource(),filter=audio.createBiquadFilter();
    source.buffer=noise;source.loop=true;filter.type='lowpass';filter.frequency.value=540;
    wind=audio.createGain();wind.gain.value=0;
    source.connect(filter).connect(wind).connect(audio.destination);source.start();
  }
  function updateSound() {
    const on = sound.getAttribute('aria-pressed') === 'true';
    $('span', sound).textContent = on ? choose('Ses açık', 'Sound on') : choose('Ses kapalı', 'Sound off');
  }
  function chime(hz = 520, volume = 0.032) {
    if (!audio || sound.getAttribute('aria-pressed') !== 'true') return;
    const t = audio.currentTime,
      oscillator = audio.createOscillator(),
      gain = audio.createGain();
    const harmonics = audio.createPeriodicWave(new Float32Array(6),new Float32Array([0,1,.48,.21,.12,.05]));
    oscillator.setPeriodicWave(harmonics);
    oscillator.frequency.value = hz;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.12);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start();
    oscillator.stop(t + 1.15);
  }
  sound.onclick = async () => {
    try {
      audio ??= new AudioContext();
      if (pressed(sound)) {
        await audio.resume();
        if(!wind)breeze();
        wind.gain.setTargetAtTime(.09,audio.currentTime,.24);
        [146.83,220,293.66,369.99].forEach((note,i)=>setTimeout(()=>chime(note,.05),i*83));
      }
    } catch {
      sound.setAttribute('aria-pressed', false);
      toast(choose('Ses kullanılamıyor', 'Audio is unavailable'));
    }
    if(wind && sound.getAttribute('aria-pressed')!=='true')wind.gain.setTargetAtTime(0,audio.currentTime,.05);
    updateSound();
  };
  document.addEventListener('click', (e) => {
    if (e.target.closest('a,button') && !sound.contains(e.target)) chime(440);
  });
  $$('nav a,.experiments button,.work').forEach(
    (el, i) =>
      (el.onpointerenter = (e) => {
        if (e.pointerType === 'mouse') chime([330, 392, 440, 494, 523][i % 5], 0.016);
      }),
  );
  let lang;
  try {
    lang = localStorage.getItem('yma-language-choice');
  } catch {}
  language(lang === 'tr' ? 'tr' : 'en');
  const booking = $('#booking');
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
  calScript.onerror = () => {
    booking.textContent = choose('Takvim yüklenemedi. E-postayla ulaşabilirsin.', 'Calendar unavailable. Please email me below.');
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
      if (viewer.open) viewer.close();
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
    $('[data-close]', dialog).onclick = () => dialog.close();
    dialog.addEventListener('click', (e) => {
      const box = dialog.getBoundingClientRect();
      if (
        e.target === dialog &&
        (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
      )
        dialog.close();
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
      gsap.to('.sun', {
        rotation: 225,
        scrollTrigger: { trigger: '#top', start: 'top top', end: 'bottom top', scrub: true },
      });
      gsap.to('.type-wheel', {
        rotationX: 380,
        rotationZ: 12,
        ease: 'none',
        scrollTrigger: { trigger: '.type-art', start: 'top bottom', end: 'bottom top', scrub: 0.45 },
      });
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
      // Each print swings through its resting angle and catches a second gust on exit.
      for (const [i,card] of $$('.work-grid article').entries()){
        const side=i?1:-1;
        const flight=card.flight=gsap.timeline({paused:true});
        flight.fromTo(card,{
          transformPerspective:1350,rotationY:-side*24,rotationX:17,
          xPercent:()=>innerWidth>800?-side*42:side*22,
          rotationZ:-side*17,yPercent:10,scale:.78,
        },{
          rotationY:side*4,rotationX:0,xPercent:0,rotationZ:-side*4.6,
          yPercent:i?2:-2,scale:.955,duration:.36,ease:'power2.out',
        }).to(card,{
          rotationZ:-side*2.6,yPercent:i?-3:3,rotationY:-side*3,
          duration:.34,ease:'sine.inOut',
        }).to(card,{
          rotationZ:-side*13,rotationY:side*14,xPercent:side*12,
          yPercent:-9,scale:.86,duration:.3,ease:'power2.in',
        });
      }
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
    cover.addEventListener('pointermove', (e) => {
      if (reduced.matches || e.pointerType !== 'mouse') return;
      const r = cover.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5,
        y = (e.clientY - r.top) / r.height - 0.5;
      cover.style.transform = 'perspective(900px) rotateY(' + x * 9 + 'deg) rotateX(' + -y * 9 + 'deg)';
    });
    cover.onpointerleave = () => (cover.style.transform = '');
  }
  const collection = {
    karga: [
      'Karga İHA',
      'Karga İHA öğrenci takımının web sitesi. Takımı, projelerini ve etkinlik takvimini tek yerde bulabilirsin.',
      'A website for the Karga İHA student team, bringing together the team, their projects and their events.',
    ],
    folio: [
      'Yusuf Mete Aloğlu',
      'Ana ekrandaki üç boyutlu formu matematiksel eğrilerle oluşturdum. Three.js ile ışığı ve yüzeyi, GSAP ile sayfa geçişlerini tasarladım.',
      'I built the three-dimensional form from mathematical curves. Three.js renders the surface and reflections, and GSAP drives the transitions.',
    ],
    binary: [
      'Binary World',
      'Bodie kasabasını rakamlara dönüştürmek için sürgüyü kaydır.',
      'Move the slider to turn the town of Bodie into digits.',
    ],
    particles: [
      'Solar Drift',
      'Yörüngeleri bükmek için yıldızların üzerinde gez veya parmağını sürükle.',
      'Move your pointer or drag a finger through the stars to bend their orbits.',
    ],
    ink: [
      'Signature',
      'İmza, kalemin hareketini izleyen yedi ayrı SVG eğrisinden oluşuyor.',
      'The signature is drawn with seven separate SVG paths that follow the movement of a pen.',
    ],
    gravity: [
      'Physics',
      'Topları sürükleyip fırlat. Boş bir yere dokunarak yeni bir top ekleyebilirsin.',
      'Drag and throw the balls. Tap an empty spot to add another ball.',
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
    screen.innerHTML =
      '<img src="./assets/bodie.png" alt="Bodie"><img class="reveal" src="./assets/bodie-binary-motion.webp" alt="Bodie 0101">';
    const top = $('.reveal', screen);
    const motion = window.bodieMotion(top);
    cleanup = motion.dispose;
    slider(choose('Görselleri karşılaştır', 'Compare images'), n => {
      top.style.clipPath = motion.front.style.clipPath = 'inset(0 ' + (100 - n) + '% 0 0)';
    });
  }
  function signature() {
    screen.innerHTML = '<svg class="sign-demo" viewBox="0 0 360 148" aria-hidden="true"></svg>';
    const svg = $('svg', screen);
    sign(svg, 3100);
    if (reduced.matches) {
      const paths = $$('path', svg);
      const input = slider(choose('Çizim', 'Drawing'), (n) =>
        paths.forEach((p, i) => (p.style.opacity = i < (paths.length * n) / 100 ? 1 : 0)),
      );
      input.value = 100;
    } else action(choose('Tekrar çiz', 'Draw again'), () => sign(svg, 3100));
  }

  // Fixed steps keep collision response consistent across different refresh rates.
  function gravity(canvas) {
    const ctx = canvas.getContext('2d');
    const colors = ['#ff632e', '#efeada', '#8076ff', '#fcaf45'];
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
      balls.push({ x, y, r, vx: Math.random() * 200 - 100, vy: -70, color: colors[balls.length % 4] });
    }
    function step(dt) {
      for (const b of balls) {
        if (b === held) continue;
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
          const nx = dx / distance,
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
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fillStyle = b.color;
        ctx.fill();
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
      balls.length = 0;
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
    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture(e.pointerId);
      held = balls.find((b) => Math.hypot(b.x - e.offsetX, b.y - e.offsetY) <= b.r);
      if (!held) add(e.offsetX, e.offsetY);
      if (paused) paint();
    };
    canvas.onpointermove = (e) => {
      if (!held) return;
      held.vx = Math.max(-950, Math.min(950, (e.offsetX - held.x) * 40));
      held.vy = Math.max(-950, Math.min(950, (e.offsetY - held.y) * 40));
      held.x = e.offsetX;
      held.y = e.offsetY;
      if (paused) paint();
    };
    canvas.onlostpointercapture = () => (held = null);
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
      choose('Top ekle', 'Add a ball'),
      () => {
        add(w * (0.15 + 0.7 * Math.random()), h * 0.16);
        if (paused) paint();
      },
      'next',
    );
    frame = requestAnimationFrame(run);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }
  // Smooth orbital motion with a local attractor and persistent additive trails.
  function solar(canvas) {
    const ctx = canvas.getContext('2d');
    let w,
      h,
      frame = 0,
      last = 0,
      paused = reduced.matches,
      particles = [],
      focus;
    const count = innerWidth < 780 ? 490 : 950;
    const spin = (amount) => {
      for (const p of particles) p.a += amount * p.speed;
    };
    function reset() {
      particles = Array.from({ length: count }, (_, i) => ({
        a: Math.random() * Math.PI * 2,
        r: (0.35 + Math.random() ** 2 * 0.62) * Math.min(w * 0.48, h * 0.85),
        tilt: (Math.random() - 0.5) * 0.24,
        speed: 0.55 + Math.random() * 1.75,
        x: 0,
        y: 0,
        color: ['#f9b152', '#ff5f19', '#f7f3e3', '#ff3911'][i % 4],
      }));
      ctx.fillStyle = '#0c0909';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 15; i++) {
        spin(0.012);
        paint(i === 0);
      }
    }
    function paint(initial = false) {
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(10,7,6,.125)';
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      for (const p of particles) {
        const u = Math.cos(p.a) * p.r,
          v = Math.sin(p.a) * p.r * (0.39 + p.tilt);
        let x = w / 2 + u * 0.96 + v * 0.27,
          y = h / 2 - u * 0.27 + v * 0.96;
        if (focus) {
          const dx = focus.x - x,
            dy = focus.y - y,
            force = Math.exp(-(dx * dx + dy * dy) / 14000);
          x += force * (dx * 0.8 + dy * 0.6);
          y += force * (dy * 0.8 - dx * 0.6);
        }
        ctx.beginPath();
        ctx.moveTo(initial ? x : p.x, initial ? y : p.y);
        ctx.lineTo(x, y);
        ctx.lineWidth = Math.abs(p.speed) * 0.57;
        ctx.strokeStyle = p.color;
        ctx.stroke();
        p.x = x;
        p.y = y;
      }
    }
    function tick(t) {
      if (paused) return;
      spin(Math.min(0.034, (t - last) * 0.001));
      last = t;
      paint();
      frame = requestAnimationFrame(tick);
    }
    const watch = new ResizeObserver(() => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      if (!w || !h) return;
      canvas.width = 2 * w;
      canvas.height = 2 * h;
      ctx.scale(2, 2);
      reset();
    });
    watch.observe(canvas);
    canvas.onpointermove = (e) => {
      focus = { x: e.offsetX, y: e.offsetY };
      if (paused) {
        paint(true);
        spin(0.015);
        paint();
      }
    };
    canvas.onpointerleave = () => (focus = null);
    const play = document.createElement('button');
    play.className = 'pill';
    const label = () => (play.textContent = paused ? choose('Oynat', 'Play') : choose('Duraklat', 'Pause'));
    play.onclick = () => {
      paused = !paused;
      label();
      cancelAnimationFrame(frame);
      if (!paused) tick(performance.now());
    };
    label();
    controls.append(play);
    action(
      choose('Yön değiştir', 'Reverse'),
      () => {
        particles.forEach((p) => (p.speed = -p.speed));
      },
      'restart',
    );
    if (!paused) frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
    };
  }

  let cleanup;
  function show(name, origin) {
    const [title, tr, en] = collection[name];
    $('#viewer-name').textContent = title;
    $('.caption').textContent = choose(tr, en);
    screen.replaceChildren();
    controls.replaceChildren();
    viewer.showModal();
    if (!reduced.matches) {
      const r = origin.getBoundingClientRect();
      viewer.animate(
        [
          {
            opacity: 0.15,
            transform: 'translateY(' + (r.top + r.height / 2 - innerHeight / 2) * 0.32 + 'px) scale(.82)',
          },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 340, easing: 'cubic-bezier(.16,1,.3,1)' },
      );
    }
    if (name === 'binary') binary();
    else if (name === 'ink') signature();
    else if (name === 'gravity' || name === 'particles') {
      const canvas = document.createElement('canvas');
      screen.append(canvas);
      cleanup = name === 'gravity' ? gravity(canvas) : solar(canvas);
    } else {
      const cover = document.createElement('div');
      cover.className = origin.className;
      cover.innerHTML = origin.innerHTML;
      screen.append(cover);
      const next = name === 'karga' ? 'folio' : 'karga';
      action(
        choose('Diğer proje', 'Other project'),
        () => {
          viewer.close();
          show(next, $('[data-show="' + next + '"]'));
        },
        'next',
      );
      if (name === 'karga') {
        const external = document.createElement('a');
        external.className = 'pill';
        external.href = 'https://kargaiha.com/';
        external.target = '_blank';
        external.rel = 'noopener noreferrer';
        external.textContent = choose('Siteye git', 'Visit site');
        external.insertAdjacentHTML('beforeend', icon('up'));
        controls.prepend(external);
      }
      if (name === 'folio')
        action(
          choose('Açılışa dön', 'Back to top'),
          () => {
            viewer.close();
            location.hash = 'top';
          },
          'up',
        );
    }
  }
  viewer.addEventListener('close', () => {
    if (viewer.open) return;
    cleanup?.();
    cleanup = null;
    screen.replaceChildren();
    controls.replaceChildren();
  });
  $$('[data-show]').forEach((el) => (el.onclick = () => show(el.dataset.show, el)));
})();
