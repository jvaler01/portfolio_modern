// Parser-time: a fresh galaxy crossing hides this page's chrome before its first paint.
// The transit module validates the packet fully and takes over; this only peeks.
(() => {
  try {
    if (performance.getEntriesByType("navigation")[0]?.type !== "navigate" || !document.referrer ||
        matchMedia("(prefers-reduced-motion: reduce)").matches ||
        sessionStorage.getItem("portfolio.motion.paused") === "1") return;
    const raw = sessionStorage.getItem(document.currentScript.dataset.key);
    if (!raw || raw.length > 4000) return;
    const p = JSON.parse(raw), age = Date.now() - p.at;
    const same = (a, b) => a.origin === b.origin && a.pathname.replace(/\/$/, "") === b.pathname.replace(/\/$/, "");
    if (!same(new URL(document.referrer), new URL(p.from)) || !same(new URL(location.href), new URL(p.to)) ||
        !(age >= 0 && age <= 6000)) return;
    const root = document.documentElement;
    root.dataset.transitShape = "galaxy";
    root.dataset.transit = "hold";
    root.dataset.galaxyPrimed = "";
    // A stalled module must still leave the ordinary page.
    setTimeout(() => {
      if (!root.hasAttribute("data-galaxy-primed")) return;
      delete root.dataset.galaxyPrimed;
      delete root.dataset.transit;
      delete root.dataset.transitShape;
    }, 1400);
  } catch { /* Missing storage keeps the ordinary native page. */ }
})();
