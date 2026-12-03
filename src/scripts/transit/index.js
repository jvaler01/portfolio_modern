import { isMotionPaused } from "../motion.ts";
import { bindNavigation, EXIT_MS } from "../entry/navigation.js";
import { arrivalPoints, bridge, discardHandoff, isSceneEdge, route, saveDeparture, saveHandoff } from "./handoff.js";
import { sampleScene, coldScene } from "./sample.js";

const ENTER_MS = 440;
function glow(ink, dest, t) {
  const channel = (shift, light) => {
    const a = (ink >> shift) & 255, b = (dest >> shift) & 255;
    return Math.round((a+(b-a)*t)*.78 + light*.22);
  };
  return `rgb(${channel(16, 174)} ${channel(8, 205)} ${channel(0, 252)})`;
}
export function installTransit() {
  const field = document.querySelector("[data-transit-field]");
  const canvas = document.querySelector("[data-transit-layer]");
  const ctx = canvas?.getContext("2d");
  if (!ctx || !field) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const root = document.documentElement, path = route(location.href);
  const still = () => isMotionPaused() || reduced.matches;
  let frame = 0, deadline, draw, width, height, wrotePacket = false, departureTarget;
  let inkFree = [];
  function measureInkFree() {
    if (!root.dataset.transit) return;
    const sx = width / innerWidth, sy = height / innerHeight, gap = 4;
    inkFree = Array.from(document.querySelectorAll("button, a[href]:not([data-portrait]), h1, h2, .section-head > span"))
      .map(node => node.getBoundingClientRect())
      .filter(r => r.width && r.height && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight)
      .map(r => [(r.left-gap)*sx, (r.top-gap)*sy, (r.width+2*gap)*sx, (r.height+2*gap)*sy]);
  }
  window.addEventListener("resize", measureInkFree);


  function reset(keepPacket = false) {
    if (wrotePacket && !keepPacket) discardHandoff();
    wrotePacket = false;
    cancelAnimationFrame(frame);
    clearTimeout(deadline);
    draw = null;
    delete root.dataset.transit;
    // Release the viewport-sized backing store, including on BFCache restore.
    if (canvas.width > 1) canvas.width = canvas.height = 1;
  }
  function size() {
    width = innerWidth; height = innerHeight;
    if (width <= 0 || height <= 0) return false;
    const dpr = Math.min(devicePixelRatio || 1, 1.5, 2300/width, 1800/height);
    canvas.width = Math.max(1, Math.round(width*dpr));
    canvas.height = Math.max(1, Math.round(height*dpr));
    ctx.setTransform(canvas.width/width, 0, 0, canvas.height/height, 0, 0);
    return true;
  }
  function sample() {
    try { return sampleScene(field, path, width, height) || coldScene(path, field.getBoundingClientRect(), width, height); }
    catch { return coldScene(path, field.getBoundingClientRect(), width, height); }
  }
  function animate(from, to, phase) {
    const incoming = phase === "in", span = incoming ? ENTER_MS : EXIT_MS;
    const start = performance.now(), direction = (path === "/home") === incoming ? -1 : 1;
    const unit = Math.min(width, height);
    const grains = from.map(([x, y, ink], i) => {
      const [tx, ty, dest] = to ? to[i] : from[i];
      return {x:x*width, y:y*height, dx:(tx-x)*width, dy:(ty-y)*height, ink, dest, startInk:glow(ink, ink, 0),
        arc: direction * (.021 + .029 * Math.sin(i*1.77)) * unit, size: 1.4 + (i % 7)*.23};
    });
    draw = p => {
      const t = p*p*(3-2*p), curve = Math.sin(t*Math.PI);
      ctx.clearRect(0, 0, width, height);
      ctx.globalAlpha = incoming ? Math.min(1, (1-p)*3.2) : 1;
      for (const g of grains) {
        ctx.fillStyle = g.ink === g.dest ? g.startInk : glow(g.ink, g.dest, t);
        const x = g.x + g.dx*t + g.arc*.47*curve, y = g.y + g.dy*t - g.arc*curve;
        ctx.fillRect(x-g.size/2, y-g.size/2, g.size, g.size);
      }
      for (const rect of inkFree) ctx.clearRect(...rect);
    };
    root.dataset.transit = phase;
    measureInkFree();
    draw(0);
    function tick(now) {
      const p = Math.min(1, Math.max(0, (now-start)/span));
      draw(p);
      if (p < 1) frame = requestAnimationFrame(tick);
      else if (incoming) reset();
    }
    if (incoming) {
      // The seam is already painted. Other synchronous scene mounts can now settle before sampling.
      frame = requestAnimationFrame(now => {
        measureInkFree();
        sample().forEach(([x, y, ink], i) => {
          const g = grains[i];
          g.dx = x*width - g.x; g.dy = y*height - g.y; g.dest = ink;
        });
        tick(now);
      });
      deadline = setTimeout(reset, span+75);
    } else frame = requestAnimationFrame(tick);
  }

  // Observe, never intercept, the browser's own Back/Forward operation.
  window.navigation?.addEventListener("navigate", event => {
    if (event.destination.sameDocument) return;
    departureTarget = event.navigationType === "traverse" ? event.destination.url : false;
    event.signal?.addEventListener("abort", () => { departureTarget = undefined; }, {once: true});
  });
  window.addEventListener("pagehide", () => {
    try {
      if (still() || departureTarget === false || (wrotePacket && !departureTarget) ||
          (departureTarget && !isSceneEdge(location.href, departureTarget))) return;
      const w = innerWidth, h = innerHeight;
      const source = w > 0 && h > 0 && sampleScene(field, path, w, h);
      if (source) saveDeparture(sessionStorage, location.href, departureTarget || null, source);
    } catch { /* No readable art or storage: keep native restoration. */ }
    finally { departureTarget = undefined; }
  });
  const interrupt = bindNavigation(document, {
    still,
    start(href) {
      reset();
      if (!size()) return false;
      const source = sample(), leaf = path === "/home" ? route(href) : path;
      const mid = bridge(source, leaf, width, height);
      try {
        if (!saveHandoff(sessionStorage, location.href, href, mid)) { reset(); return false; }
      } catch { reset(); return false; }
      wrotePacket = true;
      animate(source, mid, "out");
      return true;
    },
    finish() { cancelAnimationFrame(frame); draw?.(1); },
    reset,
  });
  const stop = () => { if (still()) interrupt(); };
  reduced.addEventListener("change", stop);
  document.addEventListener("portfolio:motionchange", stop);

  function arrive(points) {
    if (points && !still() && !document.hidden && size()) animate(points, null, "in");
  }
  arrive(arrivalPoints());
  window.addEventListener("pageshow", event => {
    if (!event.persisted) return;
    // BFCache restores the old module and its original navigation timing entry.
    if (!document.hidden) arrive(arrivalPoints(true));
    else frame = requestAnimationFrame(() => arrive(arrivalPoints(true)));
  });
}
