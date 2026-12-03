(() => {
  try {
    if (performance.getEntriesByType("navigation")[0]?.type !== "navigate" ||
        matchMedia("(prefers-reduced-motion: reduce)").matches ||
        sessionStorage.getItem("portfolio.motion.paused") === "1") return;
    const { key, ends: encoded } = document.currentScript.dataset;
    const raw = sessionStorage.getItem(key);
    if (!raw || raw.length > 48000 || !document.referrer) return;
    const ends = JSON.parse(encoded), count = ends[ends.length - 1][0];
    const p = JSON.parse(raw), from = new URL(document.referrer), to = new URL(location.href);
    const age = Date.now() - p.at;
    if (from.origin !== to.origin || from.pathname !== "/" || from.search || from.hash ||
        p.from !== from.href || p.to.replace(/\/$/, "") !== to.href.replace(/\/$/, "") ||
        !Number.isFinite(age) || age < 0 || age > 6000 || p.points?.length !== count) return;
    let first = 0;
    for (const [end, ink] of ends) {
      for (let i = first; i < end; i++) {
        const [x,y,color] = p.points[i];
        if (color !== ink || !Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x > 1 || y < 0 || y > 1) return;
      }
      first = end;
    }
    const canvas = document.querySelector("[data-transit-layer]"), c = canvas?.getContext("2d");
    if (!c) return;
    const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, 1.5, 2300/w, 1800/h);
    canvas.width = Math.round(w*d); canvas.height = Math.round(h*d);
    c.setTransform(canvas.width/w, 0, 0, canvas.height/h, 0, 0);
    // Same crossing pose as paintSwarm() in spiral.js: one square per star, painted from the packet.
    first = 0;
    for (const [end, ink] of ends) {
      c.fillStyle = "#" + ink.toString(16).padStart(6, "0");
      for (let i = first; i < end; i++) {
        const [x,y] = p.points[i], s = i % 5 ? 1.6 : 2.6;
        c.globalAlpha = i % 3 ? .8 : 1;
        c.fillRect(x*w - s/2, y*h - s/2, s, s);
      }
      first = end;
    }
    c.globalAlpha = 1;
    document.documentElement.dataset.spiralPreview = "";
    // A stalled module must still leave a fully usable static menu.
    setTimeout(() => {
      if (!document.documentElement.hasAttribute("data-spiral-preview")) return;
      delete document.documentElement.dataset.spiralPreview;
      canvas.width = canvas.height = 1;
    }, 1400);
  } catch { /* Missing storage or canvas keeps the ordinary native page. */ }
})();
