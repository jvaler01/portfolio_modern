import { bindNavigation, EXIT_MS } from "../entry/navigation.js";
import { arrivalPoints, arrivalSource, bridge, COUNT, discardHandoff, isGalaxyCrossing, route, saveGalaxy, saveHandoff } from "./handoff.js";
import { bindHistory } from "./history.js";
import { sampleScene, coldScene } from "./sample.js";
import { ARRIVE_SPAN, arrivalBlend, arrivalPose, EXIT_SPAN, exitPose, galaxyArrival, liveGalaxies, POSES,
  carrierAlpha, carrierSize, declineTransition, inkColor, liveScenes, paintCarriers, revealArrival, seal } from "./crossing.js";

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
  const still = () => reduced.matches;
  let frame = 0, deadline, draw, width, height, crossing = false, wrotePacket = false;
  // The page's one live galaxy, looked up lazily: the page script may register it after this module runs.
  const sky = () => document.querySelector("canvas[data-galaxy]");
  const galaxy = () => liveGalaxies.get(sky());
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
    traversal.cancel();
    if (wrotePacket && !keepPacket) discardHandoff();
    wrotePacket = false;
    cancelAnimationFrame(frame);
    clearTimeout(deadline);
    draw = null;
    // A committed galaxy crossing keeps its last frame for the next document; a BFCache restore settles it.
    if (keepPacket && crossing) return;
    if (crossing) galaxy()?.settle();
    crossing = false;
    delete root.dataset.galaxyPrimed;
    delete root.dataset.transitStars;
    delete root.dataset.transitShape;
    delete root.dataset.transitTo;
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
  function play(phase, span, paint, ready) {
    root.dataset.transit = phase;
    measureInkFree();
    clock(phase, span, p => {
      paint(p);
      for (const rect of inkFree) ctx.clearRect(...rect);
    }, () => { measureInkFree(); ready?.(); });
  }
  function clock(phase, span, paint, ready) {
    const incoming = phase === "in";
    // The clock starts on the first painted frame and advances at most 50 ms per frame,
    // so a busy main thread delays the motion instead of skipping it.
    let elapsed = 0, previous;
    root.dataset.transit = phase;
    draw = paint;
    draw(0);
    function tick(now) {
      elapsed += previous === undefined ? 0 : Math.min(50, Math.max(0, now - previous));
      previous = now;
      const p = Math.min(1, elapsed/span);
      draw(p);
      if (p < 1) frame = requestAnimationFrame(tick);
      else if (incoming) reset();
    }
    if (incoming) {
      frame = requestAnimationFrame(now => { ready?.(); tick(now); });
      // Cleanup still lands if frames stop entirely; slow frames get room to finish.
      deadline = setTimeout(reset, span*2+300);
    } else frame = requestAnimationFrame(tick);
  }
  function animate(from, to, phase) {
    const incoming = phase === "in", direction = (path === "/home") === incoming ? -1 : 1;
    const unit = Math.min(width, height);
    const grains = from.map(([x, y, ink], i) => {
      const [tx, ty, dest] = to ? to[i] : from[i];
      return {x:x*width, y:y*height, dx:(tx-x)*width, dy:(ty-y)*height, ink, dest, startInk:glow(ink, ink, 0),
        arc: direction * (.021 + .029 * Math.sin(i*1.77)) * unit, size: 1.4 + (i % 7)*.23};
    });
    play(phase, incoming ? ENTER_MS : EXIT_MS, p => {
      const t = p*p*(3-2*p), curve = Math.sin(t*Math.PI);
      ctx.clearRect(0, 0, width, height);
      ctx.globalAlpha = incoming ? Math.min(1, (1-p)*3.2) : 1;
      for (const g of grains) {
        ctx.fillStyle = g.ink === g.dest ? g.startInk : glow(g.ink, g.dest, t);
        const x = g.x + g.dx*t + g.arc*.47*curve, y = g.y + g.dy*t - g.arc*curve;
        ctx.fillRect(x-g.size/2, y-g.size/2, g.size, g.size);
      }
    }, () => {
      // The seam is already painted. Other synchronous scene mounts can now settle before sampling.
      sample().forEach(([x, y, ink], i) => {
        const g = grains[i];
        g.dx = x*width - g.x; g.dy = y*height - g.y; g.dest = ink;
      });
    });
  }
  // The galaxy stops its clock and leans part-way toward the next page's pose while the chrome recedes into its core.
  function leave(href) {
    const live = galaxy(), now = live?.frame(), vw = innerWidth, vh = innerHeight;
    if (!now || vw <= 0 || vh <= 0) return false;
    const from = POSES[path], to = POSES[route(href)];
    crossing = true;
    live.hold();
    const packet = {pose: exitPose(from, to, 1), time: live.time, formed: live.formed,
      frame: seal(now, sky().getBoundingClientRect(), vw, vh)};
    try {
      if (!saveGalaxy(sessionStorage, location.href, href, packet)) { reset(); return false; }
    } catch { reset(); return false; }
    wrotePacket = true;
    root.dataset.transitShape = "galaxy";
    root.dataset.transitTo = route(href);
    const stars = lift(href, vw, vh);
    if (stars) root.dataset.transitStars = "";
    clock("out", EXIT_SPAN, p => {
      live.steer(exitPose(from, to, p));
      if (!stars) return;
      // The scene's own stars come loose while its chrome recedes; at the seam they are fully lit.
      ctx.clearRect(0, 0, width, height);
      paintCarriers(ctx, stars.map(([x, y, ink]) => [x * width, y * height, ink]), Math.min(1, p / .35));
    });
    return EXIT_SPAN;
  }
  // Between the menu and a section the scenes' own stars cross too, as the particle packet.
  function lift(href, vw, vh) {
    if (path === "/" || route(href) === "/") return null;
    // The scene may hand over different stars depending on where they are going.
    const points = liveScenes.get(field)?.carriers?.(route(href));
    if (points?.length !== COUNT || !size()) return null;
    const unit = (n) => Math.round(Math.max(0, Math.min(1, n)) * 1e5) / 1e5;
    const stars = points.map(([x, y, ink]) => [unit(x / vw), unit(y / vh), ink]);
    try { return saveHandoff(sessionStorage, location.href, href, stars) ? stars : null; } catch { return null; }
  }
  // Back on the menu, a section's stars fly into the live frame's dust, each to the star it left from.
  function landOnFrame(points) {
    const from = points.map(([x, y, ink]) => [x * width, y * height, ink]), source = arrivalSource();
    return p => {
      // Each star lands where it would have left from toward the page it came from.
      const to = liveScenes.get(field)?.carriers?.(source);
      ctx.clearRect(0, 0, width, height);
      if (!to) return;
      from.forEach(([x, y, ink], i) => {
        const q = Math.max(0, Math.min(1, (p - .12 * ((i * 7) % 11) / 11) / .72)), e = 1 - (1 - q) ** 3;
        const [tx, ty] = to[i], s = carrierSize(i), bow = Math.sin(Math.PI * e) * .06 * Math.min(width, height);
        ctx.fillStyle = inkColor(ink);
        ctx.globalAlpha = carrierAlpha(i) * (1 - Math.max(0, (q - .7) / .3) ** 2);
        ctx.fillRect(x + (tx - x) * e - s / 2, y + (ty - y) * e - bow - s / 2, s, s);
      });
      ctx.globalAlpha = 1;
    };
  }
  // The arriving page starts from exactly that pose, clock and frame, then finishes the pose in its own frame.
  function arriveGalaxy(packet) {
    const to = POSES[path];
    crossing = true;
    root.dataset.transitShape = "galaxy";
    let shown = false;
    const stars = path === "/home" ? arrivalPoints() : null;
    const land = stars && size() ? landOnFrame(stars) : null;
    if (land) root.dataset.transitStars = "";
    clock("in", ARRIVE_SPAN, p => {
      const live = galaxy();
      if (!live) return;
      live.steer(arrivalPose(packet.pose, to, p), arrivalBlend(p));
      land?.(p);
      // The live disk exists and already draws the seam, so the held old frame can go.
      if (!shown) { shown = true; revealArrival(); }
    });
  }

  const traversal = bindHistory(window, {
    still, arrive, crossing: () => wrotePacket,
    snapshot: () => innerWidth > 0 && innerHeight > 0 && sampleScene(field, path, innerWidth, innerHeight),
  });
  const interrupt = bindNavigation(document, {
    still,
    start(href) {
      reset();
      // Without a live galaxy to steer, the cover and the menu fall back to the shared orbit.
      const span = isGalaxyCrossing(location.href, href) && leave(href);
      if (span) return span;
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
  // Only the galaxy crossing keeps the browser's frame hold; every other navigation between the two pages is native.
  window.addEventListener("pageswap", event => {
    // The arriving page may still decline the hold (reduced motion); the crossing never depends on it.
    event.viewTransition?.ready.catch(() => {});
    if (!crossing || root.dataset.transit !== "out") declineTransition(event.viewTransition);
  });
  window.addEventListener("pagereveal", event => {
    event.viewTransition?.ready.then(() => { if (!crossing || galaxy()) revealArrival(); }, () => {});
  });

  function arrive(points) {
    if (!points || still() || document.hidden || !size()) return;
    animate(points, null, "in");
  }
  function restore(persisted = false) {
    const packet = !persisted && galaxyArrival();
    delete root.dataset.galaxyPrimed;
    if (packet) { arriveGalaxy(packet); return; }
    // The parser-time hold had nothing to hand over, and neither has any view transition.
    if (root.dataset.transit === "hold") reset();
    revealArrival();
    const points = arrivalPoints(persisted);
    if (points) arrive(points);
    else traversal.retry(persisted ? "back_forward" : performance.getEntriesByType("navigation")[0]?.type);
  }
  restore();
  window.addEventListener("pageshow", event => {
    if (!event.persisted) return;
    // BFCache restores the old module and its original navigation timing entry.
    if (!document.hidden) restore(true);
    else frame = requestAnimationFrame(() => restore(true));
  });
}
