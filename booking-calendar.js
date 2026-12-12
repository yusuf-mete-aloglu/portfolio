const mount = document.querySelector("[data-booking-path]");
const origin = "https://app.cal.com";
const namespace = "portfolioMeeting";

function loadCalendar() {
  if (!mount.dataset.bookingPath || window.Cal) return;

  // Queue the official embed commands until Cal.com's script is ready.
  const cal = (...args) => cal.q.push(args);
  const meeting = (...args) => meeting.q.push(args);
  meeting.q = [["init", namespace, { origin }]];
  cal.q = [["initNamespace", namespace]];
  cal.ns = { [namespace]: meeting };
  cal.loaded = true;
  window.Cal = cal;

  const script = document.createElement("script");
  script.src = origin + "/embed/embed.js";
  script.async = true;
  const labelFrame = new MutationObserver(() => {
    const frame = mount.querySelector("iframe");
    if (!frame) return;
    const label = () => {
      frame.title = document.documentElement.lang === "tr" ? "Cal.com görüşme takvimi" : "Cal.com booking calendar";
    };
    label();
    document.addEventListener("portfolio:language", label);
    mount.hidden = false;
    labelFrame.disconnect();
  });
  labelFrame.observe(mount, { childList: true, subtree: true });
  script.addEventListener("error", () => labelFrame.disconnect(), { once: true });
  meeting("inline", {
    elementOrSelector: "#booking-calendar",
    calLink: mount.dataset.bookingPath,
    config: { layout: "month_view", theme: "light" },
  });
  meeting("ui", {
    hideEventTypeDetails: false,
    styles: { body: { background: "#fff" } },
    theme: "light",
    layout: "month_view",
  });
  document.head.append(script);
}

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect();
    loadCalendar();
  }, { rootMargin: "480px" });
  observer.observe(document.querySelector("#contact"));
} else {
  loadCalendar();
}
