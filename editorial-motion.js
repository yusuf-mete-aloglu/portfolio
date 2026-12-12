const root = document.documentElement;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const precisionPointer = matchMedia("(hover: hover) and (pointer: fine)");
const canAnimate = () => root.dataset.motion !== "off" && !reducedMotion.matches;

function observeReveals() {
  if (!("IntersectionObserver" in window) || !Element.prototype.animate) return;
  const animations = new Set();
  const observer = new IntersectionObserver(entries => {
    let sequence = 0;
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      if (!canAnimate() || entry.boundingClientRect.top < innerHeight * .18) continue;
      const isImage = entry.target.matches(".project-cover, figure");
      const aboutTitle = entry.target.dataset.reveal === "about-title";
      const aboutCopy = entry.target.dataset.reveal === "about-copy";
      const movement = aboutTitle ? Math.round(entry.boundingClientRect.height * .56)
        : aboutCopy ? 30 : isImage ? 24 : entry.target.matches("h1, h2") ? 30 : 17;
      const motion = entry.target.animate(
        [{ opacity: aboutTitle ? .08 : isImage ? .55 : .3, transform: "translateY(" + movement + "px)" },
          { opacity: 1, transform: "translateY(0)" }],
        { duration: aboutTitle ? 1050 : aboutCopy ? 820 : isImage ? 760 : 690,
          delay: aboutCopy ? 125 : Math.min(sequence++, 3) * 55,
          easing: "cubic-bezier(.2,.75,.25,1)", fill: "backwards" },
      );
      animations.add(motion);
      const forget = () => animations.delete(motion);
      motion.addEventListener("finish", forget, { once: true });
      motion.addEventListener("cancel", forget, { once: true });
    }
  }, { threshold: .12 });

  for (const part of document.querySelectorAll("[data-reveal]")) observer.observe(part);
  document.addEventListener("portfolio:motion", () => {
    if (!canAnimate()) for (const motion of animations) motion.cancel();
  });
}

function trackProjectCover(cover) {
  let position;
  let frame = 0;
  function restoreCover() {
    cancelAnimationFrame(frame);
    frame = 0;
    cover.removeAttribute("data-tracking");
    cover.style.removeProperty("--tilt-x");
    cover.style.removeProperty("--tilt-y");
  }
  function moveCover() {
    frame = 0;
    const box = cover.getBoundingClientRect();
    const x = (position.x - box.left) / box.width - .5;
    const y = (position.y - box.top) / box.height - .5;
    cover.dataset.tracking = "";
    const bound = (n, extent, margin) => Math.max(margin, Math.min(extent - margin, n));
    cover.style.setProperty("--badge-x", bound(position.x - box.left, box.width, 62) + "px");
    cover.style.setProperty("--badge-y", bound(position.y - box.top - 32, box.height, 28) + "px");
    cover.style.setProperty("--tilt-x", Math.round(x * 16) + "px");
    cover.style.setProperty("--tilt-y", Math.round(y * 10) + "px");
  }
  cover.addEventListener("pointermove", event => {
    if (!canAnimate() || !precisionPointer.matches || event.pointerType !== "mouse") return;
    position = { x: event.clientX, y: event.clientY };
    if (!frame) frame = requestAnimationFrame(moveCover);
  }, { passive: true });
  cover.addEventListener("pointerleave", restoreCover);
  cover.addEventListener("pointercancel", restoreCover);
  document.addEventListener("portfolio:motion", restoreCover);
}

observeReveals();
for (const cover of document.querySelectorAll("[data-tilt]")) trackProjectCover(cover);
