const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
const scenes = [...document.querySelectorAll("[data-scroll-scene]")].map(chapter => ({
  chapter,
  scene: chapter.querySelector(".hero-scene"),
}));
let smoothScroll;

function shapeWheel(input) {
  const { deltaX, deltaY, event } = input;
  if (event.type !== "wheel") return false;
  if (event.shiftKey || event.ctrlKey || event.metaKey || Math.abs(deltaX) > Math.abs(deltaY)) return false;

  const active = scenes.find(({ chapter, scene }) => {
    if (!chapter.classList.contains("has-motion")) return false;
    const area = chapter.getBoundingClientRect();
    return area.top < (deltaY > 0 ? scene.offsetHeight * .54 : 1) && area.bottom > scene.offsetHeight + 1;
  });
  if (active) {
    const sceneHeight = active.scene.offsetHeight;
    // Keep the camera near the input even if a wheel sends several events together.
    const maxStep = sceneHeight * .54;
    const maxLead = (active.chapter.offsetHeight - sceneHeight) * .205;
    const pending = smoothScroll.targetScroll - smoothScroll.animatedScroll;
    const room = Math.max(0, maxLead - pending * Math.sign(deltaY));
    input.deltaY = Math.sign(deltaY) * Math.min(Math.abs(deltaY), maxStep, room);
  }
  return true;
}

function updateSmoothScroll() {
  if (motionPreference.matches) {
    smoothScroll?.destroy();
    smoothScroll = undefined;
    return;
  }
  if (smoothScroll || typeof window.Lenis !== "function") return;
  smoothScroll = new window.Lenis({
    autoRaf: true,
    smoothWheel: true,
    syncTouch: false,
    lerp: .145,
    wheelMultiplier: .94,
    stopInertiaOnNavigate: true,
    prevent: element => element.matches("select, textarea, iframe"),
    virtualScroll: shapeWheel,
  });
}

motionPreference.addEventListener("change", updateSmoothScroll);
updateSmoothScroll();
