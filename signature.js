// Trace the two sides of a flexible nib. Downstrokes carry more ink than upstrokes.
function sample(trace) {
  const length = trace.getTotalLength();
  const count = Math.ceil(length * 1.45);
  const width = Number(trace.getAttribute("stroke-width"));
  const flourish = trace.hasAttribute("data-flourish");
  const points = Array.from({length: count + 1}, (_, i) => trace.getPointAtLength(i * length / count));
  const left = [], right = [];
  for (let i = 0; i <= count; i++) {
    const a = points[Math.max(0, i - 2)];
    const b = points[Math.min(count, i + 2)];
    const dx = b.x - a.x, dy = b.y - a.y;
    const speed = Math.hypot(dx, dy) || 1;
    const pressure = Math.max(0, (dy - dx * .25) / speed);
    const taper = flourish ? Math.min(1, (count - i) / 155) : 1;
    const radius = width * (flourish ? .34 + .32 * Math.sin(Math.PI * i / count) : .19 + pressure * .63) * taper;
    const x = -dy / speed * radius, y = dx / speed * radius;
    const p = points[i];
    left.push((p.x + x).toFixed(2) + "," + (p.y + y).toFixed(2));
    right.push((p.x - x).toFixed(2) + "," + (p.y - y).toFixed(2));
  }
  return { points, left, right, count, duration: length * (flourish ? .48 : 1) };
}

export function createPen(svg) {
  const element = tag => document.createElementNS("http://www.w3.org/2000/svg", tag);
  const ink = svg.querySelector(".signature-ink");
  const nib = element("circle");
  nib.setAttribute("r", "2.3");
  nib.setAttribute("class", "nib");
  svg.append(nib);
  let total = 0;
  const strokes = Array.from(svg.querySelectorAll("#signature-traces path"), trace => {
    const data = sample(trace);
    const path = element("path");
    if (trace.hasAttribute("data-flourish")) path.classList.add("flourish");
    ink.append(path);
    total += Number(trace.dataset.lift || 0) * .8;
    const start = total;
    total += data.duration;
    return { ...data, start, path, last: -1 };
  });

  return progress => {
    nib.style.opacity = "0";
    for (const stroke of strokes) {
      const { start, duration, count, points, left, right, path } = stroke;
      const t = Math.max(0, Math.min(1, (progress * total - start) / duration));
      const i = Math.round(count * (t - .035 * Math.sin(2 * Math.PI * t)));
      if (i > 0 && i < count) {
        nib.setAttribute("cx", points[i].x);
        nib.setAttribute("cy", points[i].y);
        nib.style.opacity = "1";
      }
      if (i === stroke.last) continue;
      stroke.last = i;
      if (!i) path.removeAttribute("d");
      else path.setAttribute("d", "M" + left.slice(0,i+1).join(" ") + " " + right.slice(0,i+1).reverse().join(" ") + "Z");
    }
  };
}
