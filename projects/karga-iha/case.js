import "../../portfolio-content.js";
import "../../editorial-motion.js";

const buttons = document.querySelector(".variant-switch");
const stage = document.querySelector(".emblem-stage");
const systemMotion = matchMedia("(prefers-reduced-motion: reduce)");

function updateMotion() {
  document.documentElement.dataset.motion = systemMotion.matches ? "off" : "on";
  document.dispatchEvent(new Event("portfolio:motion"));
}

buttons.hidden = false;
buttons.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;
  stage.dataset.variant = button.value;
  for (const choice of buttons.querySelectorAll("button")) {
    choice.setAttribute("aria-pressed", String(choice === button));
  }
});
systemMotion.addEventListener("change", updateMotion);
updateMotion();
