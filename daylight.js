import { printSky } from "./horizon.js";

const figure = document.querySelector(".daylight");
const paper = figure.querySelector("canvas");
const slider = figure.querySelector("input");
let frame = 0;

function update() {
  if (frame) return;
  frame = requestAnimationFrame(() => {
    frame = 0;
    printSky(paper, slider.valueAsNumber / 100);
  });
}

function move(event) {
  const box = paper.getBoundingClientRect();
  slider.value = ((event.clientX - box.left) / box.width - .12) / .76 * 100;
  update();
}

if (paper.getContext("2d")) {
  figure.hidden = false;
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      update();
    }, { rootMargin: "400px" });
    observer.observe(figure);
  } else update();
  slider.addEventListener("input", update);
  paper.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    paper.setPointerCapture(event.pointerId);
    move(event);
  });
  paper.addEventListener("pointermove", event => {
    if (paper.hasPointerCapture(event.pointerId)) move(event);
  });

  figure.querySelector("button").addEventListener("click", () => {
    const print = document.createElement("canvas");
    print.width = 2400;
    print.height = 1800;
    const ctx = print.getContext("2d");
    ctx.scale(2.5, 2.5);
    printSky(print, slider.valueAsNumber / 100, paper.width, paper.height);
    const link = document.createElement("a");
    link.download = "horizon-" + slider.value + ".png";
    print.toBlob(blob => {
      if (!blob) return;
      link.href = URL.createObjectURL(blob);
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    });
  });
}
