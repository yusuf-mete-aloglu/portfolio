import "./portfolio-content.js";
import "./editorial-motion.js";
import "./smooth-scroll.js";

const hero = document.querySelector(".hero");
const canvas = hero.querySelector("canvas");
const scene = hero.querySelector(".hero-scene");
const title = hero.querySelector("h1");
const slogan = hero.querySelector(".slogan");
const context = canvas.getContext("2d");
const closing = document.querySelector(".return-chapter");
const closingScene = closing.querySelector(".return-scene");
const closingCanvas = closingScene.querySelector("canvas");
const closingContext = closingCanvas.getContext("2d");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const compact = matchMedia("(max-width: 670px)");
const content = document.querySelector(".portfolio-content");
const paper = getComputedStyle(document.documentElement).getPropertyValue("--paper").trim();
const signature = hero.querySelector(".signature");
const copy = hero.querySelector(".hero-copy");
let geometry;
let closingGeometry;
const twigSets = new Map();
let frame = 0;
let signatureStrokes;
let lastSignatureProgress = -1;
let introFrame = 0;
let introRunning = false;
const clamp = value => Math.min(1, Math.max(0, value));
const ease = value => value * value * (3 - 2 * value);
const random = (low, high) => low + Math.random() * (high - low);

function splitLetters(element, bounds, row) {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const style = getComputedStyle(element);
  const font = style.fontWeight + " " + style.fontSize + " " + style.fontFamily;
  const letters = [];
  while (walker.nextNode()) {
    const node = walker.currentNode;
    for (let index = 0; index < node.length; index++) {
      const letter = node.data[index];
      if (!letter.trim()) continue;
      range.setStart(node, index);
      range.setEnd(node, index + 1);
      const rect = range.getBoundingClientRect();
      if (!rect.width) continue;
      const x = rect.left - bounds.left + rect.width / 2;
      const distance = Math.abs(x - bounds.width / 2) / bounds.width;
      const order = letters.length;
      letters.push({
        letter, font, x, y: rect.top - bounds.top + rect.height * .51,
        side: x < bounds.width / 2 ? -1 : 1,
        delay: Math.min(.2, distance * .28 + (order % 3) * .016),
        spread: .51 + (order % 5) * .07,
        lift: row * (.025 + (order % 4) * .027),
        spin: ((order % 6) - 2.5) * .17,
        color: style.color,
      });
    }
  }
  return letters;
}

function drawScatteringLetters(letters, progress, width, height) {
  if (progress < 0 || progress >= 1) return;
  context.save();
  context.textAlign = "center";
  context.textBaseline = "middle";
  for (const piece of letters) {
    const departure = .09 + piece.delay;
    const motion = clamp((progress - departure) / (1 - departure));
    const travel = 1 - (1 - motion) ** 1.75;
    context.globalAlpha = ease(clamp(progress * 11)) * (1 - ease(clamp((motion - .34) / .66)));
    context.font = piece.font;
    context.fillStyle = piece.color;
    context.save();
    context.translate(piece.x + width * piece.side * piece.spread * travel,
      piece.y + height * piece.lift * Math.sin(travel * Math.PI * .8));
    context.rotate(piece.side * piece.spin * travel);
    context.fillText(piece.letter, 0, 0);
    context.restore();
  }
  context.restore();
}

function makeTwigs(count) {
  // Adapt the Links page's curved twigs to a single, binary-textured tumbleweed.
  return Array.from({ length: count }, (_, index) => ({
    start: random(0, Math.PI * 2),
    sweep: random(.45, 2.8),
    reach: random(.48, 1),
    bend: random(-.75, .75),
    layer: random(0, Math.PI * 2),
    weight: random(.62, 1.6),
    color: ["#976447", "#bd8659", "#daa875", "#f2c28a"][index % 4],
  }));
}

function drawWeed(context, x, y, radius, angle, twigs, opacity = 1) {
  context.save();
  context.translate(x, y);
  const sheen = context.createRadialGradient(-radius * .3, -radius * .37, 0, 0, 0, radius * 1.22);
  sheen.addColorStop(0, "rgb(242 173 104 / 20%)");
  sheen.addColorStop(.46, "rgb(198 119 64 / 8%)");
  sheen.addColorStop(1, "rgb(198 119 64 / 0%)");
  context.globalAlpha = opacity;
  context.fillStyle = sheen;
  context.fillRect(-radius * 1.3, -radius * 1.3, radius * 2.6, radius * 2.6);

  context.rotate(angle);
  context.lineCap = "round";
  for (const [index, twig] of twigs.entries()) {
    const { start, sweep, reach, bend, color, layer, weight } = twig;
    const depth = (1 + Math.sin(layer + angle * .9)) * .5;
    const tip = radius * reach * (.77 + .23 * depth);
    context.globalAlpha = opacity * (.40 + .60 * depth);
    context.lineWidth = weight * (.7 + .65 * depth);
    context.strokeStyle = color;
    context.beginPath();
    context.moveTo(Math.cos(start) * tip, Math.sin(start) * tip);
    context.quadraticCurveTo(
      Math.cos(start + bend) * radius * bend,
      Math.sin(start + bend) * radius * bend,
      Math.cos(start + sweep) * tip,
      Math.sin(start + sweep) * tip,
    );
    context.stroke();
    if (index % 3 === 0 && depth > .37) {
      context.fillStyle = color;
      context.font = "7px monospace";
      context.fillText(index % 2 ? "1" : "0", Math.cos(start) * tip, Math.sin(start) * tip);
    }
  }
  context.restore();
}

function drawGroundShadow(context, x, y, radius, lift, opacity) {
  const reach = radius * (1.45 + lift * .24);
  context.save();
  context.globalAlpha = opacity;
  context.translate(x, y + radius * .62);
  context.scale(1, .15);
  const shade = context.createRadialGradient(0, 0, 0, 0, 0, reach);
  shade.addColorStop(0, "rgba(8, 4, 2, " + (.46 - lift * .26) + ")");
  shade.addColorStop(1, "rgba(8, 4, 2, 0)");
  context.fillStyle = shade;
  context.fillRect(-reach, -reach, reach * 2, reach * 2);
  context.restore();
}

function measureSurface(chapter, surface, pixels, paint) {
  const bounds = surface.getBoundingClientRect();
  const small = compact.matches;
  const ratio = Math.min(devicePixelRatio || 1, small ? 1.5 : 2);
  pixels.width = Math.round(bounds.width * ratio);
  pixels.height = Math.round(bounds.height * ratio);
  paint.setTransform(ratio, 0, 0, ratio, 0, 0);
  if (!twigSets.has(small)) twigSets.set(small, makeTwigs(small ? 34 : 52));

  return {
    bounds,
    width: bounds.width,
    height: bounds.height,
    distance: Math.max(1, chapter.offsetHeight - surface.offsetHeight),
    radius: Math.min(small ? 60 : 124, bounds.width * .135),
    lane: bounds.height * .635,
    twigs: twigSets.get(small),
  };
}

function measureScene() {
  const surface = measureSurface(hero, scene, canvas, context);
  const titleBounds = title.getBoundingClientRect();
  const sloganBounds = slogan.getBoundingClientRect();
  return {
    ...surface,
    sunCenter: (titleBounds.bottom + sloganBounds.top) * .5 - surface.bounds.top,
    letters: [...splitLetters(title, surface.bounds, -1), ...splitLetters(slogan, surface.bounds, 1)],
  };
}

function drawSun(context, width, height, { presence, approach, centerY }) {
  if (presence <= 0) return;
  const startRadius = Math.min(width, height) * .112;
  const coverRadius = Math.hypot(width, height) * .56;
  const radius = startRadius * (coverRadius / startRadius) ** approach;
  const x = width * .5;
  const y = centerY + (height * .5 - centerY) * approach;
  const horizon = centerY + (height * 1.06 - centerY) * ease(clamp(approach / .82));

  // A soft, low glow first separates the sun from the dark horizon.
  context.save();
  context.translate(x, centerY);
  context.scale(1, .24);
  const hazeRadius = Math.max(radius * 2.6, width * .38);
  const haze = context.createRadialGradient(0, 0, 0, 0, 0, hazeRadius);
  haze.addColorStop(0, "rgba(255, 163, 91, .32)");
  haze.addColorStop(.37, "rgba(198, 92, 45, .16)");
  haze.addColorStop(1, "rgba(198, 92, 45, 0)");
  context.globalAlpha = presence * (1 - approach * .65);
  context.fillStyle = haze;
  context.fillRect(-hazeRadius, -hazeRadius, hazeRadius * 2, hazeRadius * 2);
  context.restore();

  context.save();
  context.globalAlpha = presence;
  const bloomSize = radius * (1.95 - approach * .53);
  const bloom = context.createRadialGradient(x, y, radius * .58, x, y, bloomSize);
  bloom.addColorStop(0, "rgba(255, 181, 101, .55)");
  bloom.addColorStop(.4, "rgba(246, 128, 68, .19)");
  bloom.addColorStop(1, "rgba(218, 96, 55, 0)");
  context.fillStyle = bloom;
  context.fillRect(x - bloomSize, y - bloomSize, bloomSize * 2, bloomSize * 2);

  context.beginPath();
  context.rect(0, 0, width, horizon);
  context.clip();

  const light = context.createLinearGradient(x, y - radius, x, y + radius);
  light.addColorStop(0, "#fff8df");
  light.addColorStop(.56, "#ffe0a1");
  light.addColorStop(1, "#f4a569");
  context.fillStyle = light;
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawTumbleweed(context, progress, art, reverse = false) {
  if (progress < 0 || progress >= 1) return;
  const { width, radius, lane, twigs } = art;
  const travel = ease(progress);
  const direction = reverse ? -1 : 1;
  const left = -radius * 1.15;
  const distance = width + radius * 2.53;
  const x = reverse ? left + distance * (1 - travel) : left + distance * travel;
  const angle = direction * distance * travel / (radius * .71);
  const hop = Math.sin(travel * Math.PI * 4) ** 2;
  const lift = (.20 + .28 * Math.sin(travel * Math.PI)) * radius;
  const size = radius * (.68 + (reverse ? 1 - travel : travel) * .32);
  const opacity = ease(clamp(travel / .14));
  drawGroundShadow(context, x, lane, size, hop, opacity);
  drawWeed(context, x, lane - hop * lift, size, angle, twigs, opacity);
}

function paintPaper(context, width, height, opacity) {
  if (opacity <= 0) return;
  context.save();
  context.globalAlpha = opacity;
  context.fillStyle = paper;
  context.fillRect(0, 0, width, height);
  context.restore();
}

function renderOpening() {
  if (introRunning || scene.getBoundingClientRect().bottom <= 0) return;
  geometry ??= measureScene();
  const { width, height, distance, letters, sunCenter } = geometry;
  const progress = clamp(-hero.getBoundingClientRect().top / distance);
  const segment = (start, end) => (progress - start) / (end - start);
  const scatter = segment(.098, .32);
  const dissolve = 1 - ease(clamp(scatter * 11));

  signature.style.opacity = "0";
  copy.style.opacity = String(dissolve);
  context.clearRect(0, 0, width, height);
  drawSun(context, width, height, {
    centerY: sunCenter,
    presence: .66 + .34 * ease(clamp(progress / .17)),
    approach: .055 * ease(clamp(segment(.04, .21))) + .945 * ease(clamp(segment(.31, .955))),
  });
  drawScatteringLetters(letters, scatter, width, height);
  drawTumbleweed(context, segment(.23, .875), geometry);
  paintPaper(context, width, height, ease(clamp(segment(.94, 1))));
}

function renderClosing() {
  if (!closing.classList.contains("has-motion")) return;
  const rect = closing.getBoundingClientRect();
  if (rect.top >= innerHeight || rect.bottom <= 0) return;
  closingGeometry ??= measureSurface(closing, closingScene, closingCanvas, closingContext);
  const { width, height, distance } = closingGeometry;
  const progress = clamp(-rect.top / distance);
  const segment = (start, end) => (progress - start) / (end - start);
  closingContext.clearRect(0, 0, width, height);
  drawSun(closingContext, width, height, {
    centerY: height * .62,
    presence: 1 - ease(clamp(segment(.86, .99))),
    approach: 1 - ease(clamp(segment(.045, .755))),
  });
  drawTumbleweed(closingContext, segment(.21, .91), closingGeometry, true);
  paintPaper(closingContext, width, height, ease(clamp(segment(.91, 1))));
}

function requestRender() {
  if (frame || !hero.classList.contains("has-motion")) return;
  frame = requestAnimationFrame(() => {
    frame = 0;
    renderOpening();
    renderClosing();
  });
}

function prepareSignature() {
  if (signatureStrokes) return;
  const paths = Array.from(signature.querySelectorAll("#signature-traces path"), trace => trace.cloneNode());
  signature.querySelector(".signature-ink").append(...paths);
  let total = 0;
  signatureStrokes = paths.map(path => {
    total += Number(path.dataset.lift || 0) * .22;
    const start = total;
    const length = Math.max(16, path.getTotalLength());
    total += length;
    return { path, start, length };
  });
  for (const stroke of signatureStrokes) {
    stroke.start /= total;
    stroke.length /= total;
  }
}

function renderSignature(progress) {
  if (progress === lastSignatureProgress) return;
  lastSignatureProgress = progress;
  for (const { path, start, length } of signatureStrokes) {
    const visible = clamp((progress - start) / length);
    path.style.opacity = visible > 0 ? "1" : "0";
    path.style.strokeDashoffset = String(1 - visible);
  }
}

function finishIntro() {
  cancelAnimationFrame(introFrame);
  introFrame = 0;
  introRunning = false;
  requestRender();
}

function startIntro() {
  introRunning = true;
  let began;
  function draw(now) {
    began ??= now;
    const elapsed = now - began;
    renderSignature(clamp((elapsed - 320) / 4950));
    const blend = ease(clamp((elapsed - 5520) / 840));
    signature.style.opacity = String(1 - blend);
    copy.style.opacity = String(blend);
    if (blend > 0) {
      geometry ??= measureScene();
      const { width, height, sunCenter } = geometry;
      context.clearRect(0, 0, width, height);
      drawSun(context, width, height, { centerY: sunCenter, presence: blend * .66, approach: 0 });
    }
    if (elapsed < 6360) introFrame = requestAnimationFrame(draw);
    else finishIntro();
  }
  introFrame = requestAnimationFrame(draw);
}

function onScroll() {
  if (introRunning && scrollY > innerHeight * .45) finishIntro();
  requestRender();
}

function updateMotion({ preservePosition = true } = {}) {
  const contentTop = content.getBoundingClientRect().top;
  const enabled = Boolean(context && !reducedMotion.matches);
  hero.classList.toggle("has-motion", enabled);
  closing.classList.toggle("has-motion", enabled && Boolean(closingContext));
  document.documentElement.dataset.motion = enabled ? "on" : "off";
  document.dispatchEvent(new Event("portfolio:motion"));
  if (enabled) {
    prepareSignature();
    geometry = undefined;
    closingGeometry = undefined;
    requestRender();
  } else {
    finishIntro();
    cancelAnimationFrame(frame);
    frame = 0;
    for (const element of [signature, copy]) element.style.removeProperty("opacity");
    context?.clearRect(0, 0, canvas.width, canvas.height);
  }
  if (preservePosition && contentTop <= 1) {
    window.scrollBy({ top: content.getBoundingClientRect().top - contentTop, behavior: "instant" });
  }
}

if (context) {
  const remeasure = () => {
    geometry = undefined;
    closingGeometry = undefined;
    requestRender();
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", remeasure);
  document.fonts.ready.then(remeasure);
  document.addEventListener("portfolio:language", remeasure);

}

reducedMotion.addEventListener("change", () => updateMotion());
updateMotion({ preservePosition: false });
if (hero.classList.contains("has-motion") && !location.hash && scrollY < 12) startIntro();
document.documentElement.classList.remove("intro-pending");
