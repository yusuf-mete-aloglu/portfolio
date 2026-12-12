import { landscape } from "./horizon.js";
import "./daylight.js";
import "./portfolio-content.js";
import "./editorial-motion.js";
import "./smooth-scroll.js";

const hero = document.querySelector(".hero");
const canvas = hero.querySelector("canvas");
const scene = hero.querySelector(".hero-scene");
const cue = hero.querySelector(".scroll-cue");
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
        delay: distance * .035,
        spread: .55 + distance * .57,
        lift: row * (.05 + (order % 4) * .046),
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
    const travel = ease(motion);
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
  let seed = 71;
  const random = (low, high) => low + ((seed = seed * 16807 % 2147483647) / 2147483647) * (high - low);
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
    // Small forks break up the smooth arcs along the silhouette.
    if (index % 2 === 0) {
      const end = start + sweep;
      const fork = end + bend * .47;
      context.lineWidth *= .83;
      context.beginPath();
      context.moveTo(Math.cos(end)*tip, Math.sin(end)*tip);
      context.lineTo(Math.cos(fork)*tip*.81, Math.sin(fork)*tip*.81);
      context.lineTo(Math.cos(fork+.13)*tip*.96, Math.sin(fork+.13)*tip*.96);
      context.stroke();
    }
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
  context.translate(x, y + radius * .86);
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
  const ratio = Math.min(devicePixelRatio || 1, small ? 1.5 : 2, Math.sqrt(3500000 / (bounds.width * bounds.height)));
  pixels.width = Math.round(bounds.width * ratio);
  pixels.height = Math.round(bounds.height * ratio);
  paint.setTransform(ratio, 0, 0, ratio, 0, 0);
  if (!twigSets.has(small)) twigSets.set(small, makeTwigs(small ? 56 : 84));

  return {
    bounds,
    width: bounds.width,
    height: bounds.height,
    distance: Math.max(1, chapter.offsetHeight - surface.offsetHeight),
    radius: Math.min(bounds.height * .127, bounds.width * .135),
    twigs: twigSets.get(small),
  };
}

function measureScene() {
  const surface = measureSurface(hero, scene, canvas, context);
  return {
    ...surface,
    letters: [...splitLetters(title, surface.bounds, -1), ...splitLetters(slogan, surface.bounds, 1)],
  };
}

function drawLandscape(ctx, art, approach, travel, opacity = 1) {
  art.paint ??= landscape(art.width, art.height, ctx === closingContext);
  ctx.save();
  ctx.globalAlpha = opacity;
  art.paint(ctx, approach, travel);
  ctx.restore();
}

function drawTumbleweed(context, progress, art, reverse = false) {
  if (progress < 0 || progress >= 1) return;
  const { width, radius, twigs } = art;
  const travel = .58 * progress + .42 * ease(progress);
  const direction = reverse ? -1 : 1;
  const left = -radius * 1.15;
  const distance = width + radius * 2.53;
  const x = reverse ? left + distance * (1 - travel) : left + distance * travel;
  const angle = direction * distance * travel / (radius * .82);
  const hop = Math.sin(travel * Math.PI * 4) ** 2;
  const lift = (.20 + .28 * Math.sin(travel * Math.PI)) * radius;
  const size = radius * (.8 + (reverse ? 1 - travel : travel) * .2);
  const opacity = ease(clamp(travel / .14));
  const lane = art.height * .89 - size * .86;
  // Wind lifts a short wake of fine sand on each landing.
  context.save();
  context.fillStyle = "#ffe4ae";
  for (let i=1; i<=60; i++) {
    const age=(i*.618 + travel*5)%1;
    const drift=(.3 + age*(1.1 + (i%7)*.23))*size;
    context.globalAlpha=opacity*(1-age)*.65;
    context.beginPath();
    context.arc(x-direction*drift, lane+size*(.85-age*(.2+i%11*.088)), .6+i%5*.25, 0, Math.PI*2);
    context.fill();
  }
  context.restore();
  drawGroundShadow(context, x, lane, size, hop, opacity);
  drawWeed(context, x, lane - hop * lift, size, angle, twigs, opacity);
}

function paintPaper(context, width, height, opacity) {
  if (opacity <= 0) return;
  context.save();
  const fade = context.createLinearGradient(0, 0, 0, height);
  fade.addColorStop(0, "rgba(255,255,255,0)");
  fade.addColorStop(.58, "rgba(255,255,255,.38)");
  fade.addColorStop(1, paper);
  context.globalAlpha = opacity;
  context.fillStyle = fade;
  context.fillRect(0, 0, width, height);
  context.restore();
}

function renderOpening() {
  if (introRunning) return;
  if (scene.getBoundingClientRect().bottom <= 0) {
    geometry = undefined;
    return;
  }
  geometry ??= measureScene();
  const { width, height, distance, letters } = geometry;
  const progress = clamp(-hero.getBoundingClientRect().top / distance);
  if (geometry.progress === progress) return;
  geometry.progress = progress;
  const segment = (start, end) => (progress - start) / (end - start);
  const scatter = segment(.098, .32);
  const dissolve = 1 - ease(clamp(scatter * 11));

  signature.style.opacity = "0";
  copy.style.opacity = String(dissolve);
  context.clearRect(0, 0, width, height);
  const approach = .06 * ease(clamp(segment(.04,.23))) + .94 * ease(clamp(segment(.32,.96)));
  drawLandscape(context, geometry, approach, progress);
  cue.style.opacity = String(1 - ease(clamp(progress / .085)));
  drawScatteringLetters(letters, scatter, width, height);
  drawTumbleweed(context, segment(.23, .875), geometry);
  paintPaper(context, width, height, ease(clamp(segment(.88, 1))));
}

function renderClosing() {
  if (!closing.classList.contains("has-motion")) return;
  const rect = closing.getBoundingClientRect();
  if (rect.top >= innerHeight || rect.bottom <= 0) {
    closingGeometry = undefined;
    return;
  }
  closingGeometry ??= measureSurface(closing, closingScene, closingCanvas, closingContext);
  const { width, height, distance } = closingGeometry;
  const progress = clamp(-rect.top / distance);
  if (closingGeometry.progress === progress) return;
  closingGeometry.progress = progress;
  const segment = (start, end) => (progress - start) / (end - start);
  closingContext.clearRect(0, 0, width, height);
  drawLandscape(closingContext, closingGeometry, 1 - ease(clamp(segment(.045,.755))), 1-progress);
  drawTumbleweed(closingContext, segment(.21, .91), closingGeometry, true);
  paintPaper(closingContext, width, height, ease(clamp(segment(.92, 1))));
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
  const nib = document.createElementNS("http://www.w3.org/2000/svg", "circle");
  nib.setAttribute("r","2.7");
  nib.setAttribute("class","nib");
  signature.append(nib);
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
  const nib = signature.querySelector(".nib");
  nib.style.opacity = "0";
  for (const { path, start, length } of signatureStrokes) {
    const visible = clamp((progress - start) / length);
    if (visible > 0 && visible < 1) {
      const point = path.getPointAtLength(visible * path.getTotalLength());
      nib.setAttribute("cx",point.x);
      nib.setAttribute("cy",point.y);
      nib.style.opacity = "1";
    }
    path.style.opacity = visible > 0 ? "1" : "0";
    path.style.strokeDashoffset = String(1 - visible);
  }
}

function finishIntro() {
  cancelAnimationFrame(introFrame);
  introFrame = 0;
  introRunning = false;
  document.documentElement.classList.remove("signing");
  requestRender();
}

function startIntro() {
  introRunning = true;
  document.documentElement.classList.add("signing");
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
      const { width, height } = geometry;
      context.clearRect(0, 0, width, height);
      drawLandscape(context, geometry, 0, 0, blend);
      cue.style.opacity = String(blend);
    }
    if (elapsed < 6360) introFrame = requestAnimationFrame(draw);
    else finishIntro();
  }
  introFrame = requestAnimationFrame(draw);
}

function onScroll() {
  if (introRunning && scrollY > 32) finishIntro();
  requestRender();
}

function renderStill() {
  if (!context) return;
  const art = measureSurface(hero, scene, canvas, context);
  drawLandscape(context, art, 0, 0);
  cue.style.opacity = "1";
}

function updateMotion({ preservePosition = true } = {}) {
  const contentTop = content.getBoundingClientRect().top;
  const enabled = Boolean(context && !reducedMotion.matches);
  hero.classList.toggle("has-motion", enabled);
  hero.classList.toggle("has-landscape", Boolean(context));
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
    geometry = closingGeometry = undefined;
    renderStill();
  }
  if (preservePosition && contentTop <= 1) {
    window.scrollBy({ top: content.getBoundingClientRect().top - contentTop, behavior: "instant" });
  }
}

if (context) {
  const remeasure = () => {
    if (reducedMotion.matches) return renderStill();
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
