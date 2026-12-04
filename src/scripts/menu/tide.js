import { MENU_END } from "./arrival.js";
import { seeded } from "./random.js";
import { cell, cells, useCells } from "./pixels.js";
import { chosenPortrait } from "../portraits/index.js";
import { streamline as current, shortEnd as plotX } from "./current.js";
import { cloud, spark } from "../entry/galaxy.js";
import { liveScenes, SPLIT } from "../transit/crossing.js";
import { COUNT } from "../transit/handoff.js";

export function createTide(field, initialTime) {
  const canvas = field.querySelector("[data-current]");
  const bust = field.querySelector("[data-portrait]");
  const art = bust?.querySelector?.("[data-portrait-art]") ?? null;
  const c = canvas.getContext("2d");
  if (!c) return null;
  const BORDER_DONE = 3.65,
    HANDOFF = 2.55,
    TAU = 2 * Math.PI;
  const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n)),
    mix = (a, b, k) => a + (b - a) * k,
    fract = (n) => n - Math.floor(n);
  const ease = (n) => {
    n = clamp(n);
    return n * n * (3 - 2 * n);
  };
  const ice = "#cef1ff",
    lilac = "#ddceff";
  const nightSeed = seeded(9012),
    points = Array.from({ length: 132 }, () => ({
      x: nightSeed(),
      y: nightSeed(),
      s: 0.45 + 0.75 * nightSeed(),
      a: 0.11 + 0.3 * nightSeed(),
      k: nightSeed(),
    }));
  const flecks = Array.from({ length: 1500 }, () => ({
    u: nightSeed(),
    rail: nightSeed(),
    sign: nightSeed() < 0.5 ? -1 : 1,
    rate: 0.035 + nightSeed() * 0.048,
    alpha: 0.31 + 0.58 * nightSeed(),
    size: 0.45 + 0.77 * nightSeed(),
    seed: nightSeed(),
  }));
  let w = 0,
    h = 0,
    R = 1,
    B = 1,
    dpr = 1,
    t = initialTime,
    world = t;
  const streamline = (u, lane, sign) => current(u, lane, sign, Math.min(1.6, (w * 0.49) / R), world);
  const skyBlue = "#76cfff",
    amethyst = "#ac95ef";
  // Everything is drawn in screen pixels with the same few operations the cover's galaxy already runs
  // (additive squares, sprites and round-capped single strokes; opaque squares): the browser has prepared
  // those drawing paths on the cover, so the menu's first frames do not stall compiling new ones.
  const sx = (x) => w / 2 + R * plotX(x),
    sy = (y) => h / 2 + R * y;
  function square(x, y, size, color, alpha) {
    if (alpha <= 0) return;
    c.fillStyle = color;
    c.globalAlpha = clamp(alpha);
    c.fillRect(x - size / 2, y - size / 2, size, size);
  }
  function stamp(im, x, y, size, alpha) {
    if (alpha <= 0) return;
    c.globalAlpha = clamp(alpha);
    c.drawImage(im, x - size / 2, y - size / 2, size, size);
  }
  function line(x0, y0, x1, y1, color, width, alpha) {
    if (alpha <= 0) return;
    c.strokeStyle = color;
    c.globalAlpha = clamp(alpha);
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(x0, y0);
    c.lineTo(x1, y1);
    c.stroke();
  }
  function stars() {
    for (const s of points) {
      const x = fract(s.x + world * (0.0011 + 0.0018 * s.k)) * w,
        y = s.y * h + 0.024 * R * Math.sin(world * 0.22 + s.k * 8);
      if (Math.abs(x - w / 2) < 0.4 * R && Math.abs(y - h / 2) < 0.46 * R) continue;
      const size = 1.6 * s.s;
      square(x, y, size, s.k > 0.89 ? "#d6c9e6" : "#b6ccea", s.a * (0.78 + 0.22 * Math.sin(world * 0.45 + 7 * s.k)));
    }
  }
  const KNOT = 0.18;
  let knotY = 0;
  function gather(x, y) {
    for (let i = 0; i < 11; i++) {
      const age = clamp((t - 1.14 - (i % 5) * 0.045) / 0.63);
      if (age <= 0 || age >= 1) continue;
      const orbit = (q) => {
        const r = (1 - ease(q)) * (0.085 + 0.035 * (i % 4)),
          a = i * 2.4 + 1.9 * ease(q);
        return [sx(x + r * Math.cos(a)), sy(y + r * 0.78 * Math.sin(a))];
      };
      const p = orbit(age),
        tail = orbit(Math.max(0, age - 0.095)),
        heat = Math.sin(Math.PI * age),
        col = i % 2 ? ice : lilac;
      line(tail[0], tail[1], p[0], p[1], col, 0.84, 0.6 * heat);
      stamp(sparks.get(col), p[0], p[1], 4 * (0.76 + (i % 3) * 0.18), 0.85 * heat);
    }
  }
  function growth(lane, sign) {
    const offset = 0.5 + 0.5 * Math.sin(7.4 * lane + (sign < 0 ? 0.3 : 2.1));
    const age = t - (1.49 + 0.15 * lane + 0.11 * offset + (sign > 0 ? 0.145 : 0));
    const q = clamp(age / (1.5 + 0.24 * (1 - lane) + 0.16 * offset));
    return q === 1
      ? null
      : {
          q,
          from: KNOT * (1 - ease(age / 0.81)),
          to: mix(KNOT, 1, ease(q)),
          open: ease(age / 0.69),
          bend: Math.sin(Math.PI * q),
        };
  }
  // The threads leave a common knot, curl at the advancing tip, then settle onto the unmodified current.
  // Returns screen pixels.
  function thread(u, lane, sign, b) {
    const p = streamline(u, lane, sign);
    if (b) {
      const pinch = (1 - b.open) * Math.exp(-(((u - KNOT) / 0.17) ** 2)),
        near = clamp(1 - Math.abs(b.to - u) / 0.15);
      const curl = 0.034 + 0.048 * Math.sin((u - b.to) * 24 + b.q * 4.1 + lane * 6.4 + sign);
      p[1] = mix(p[1], knotY, pinch) + sign * curl * b.bend * near * near;
    }
    p[0] = sx(p[0]);
    p[1] = sy(p[1]);
    return p;
  }
  // The frame speaks the galaxy's language: gas, star dust and comets riding the current, never ruled lines.
  let gas, sparks;
  function lights() {
    gas ??= { [-1]: cloud("118,207,255"), [1]: cloud("172,149,239") };
    sparks ??= new Map([skyBlue, ice, amethyst, lilac].map((col) => [col, spark(col)]));
  }
  const ends = (u) => clamp(Math.min(u, 1 - u) * 7);
  // A tapered wake that brightens toward its head, then the head itself as a spark.
  function comet(lo, hi, lane, sign, b, col, width, alpha) {
    if (hi <= lo || alpha <= 0) return;
    let prev = thread(lo, lane, sign, b);
    for (let j = 1; j <= 10; j++) {
      const f = j / 10,
        p = thread(mix(lo, hi, f), lane, sign, b);
      line(prev[0], prev[1], p[0], p[1], col, (0.25 + 0.9 * f) * width, alpha * 0.62 * f * f);
      prev = p;
    }
    stamp(sparks.get(col), prev[0], prev[1], 6 * width, alpha * 0.85);
  }
  function frame() {
    if (t < 1.14) return;
    lights();
    c.lineCap = "round";
    c.globalCompositeOperation = "lighter";
    const forming = t < BORDER_DONE;
    if (forming) {
      const top = streamline(KNOT, 0.5, -1),
        bottom = streamline(KNOT, 0.5, 1);
      knotY = (top[1] + bottom[1]) / 2;
      if (t < 1.96) gather(top[0], knotY);
      if (t < 1.49) return;
    }
    // Gas: soft light along the middle of each current, slowly flowing outward.
    for (const sign of [-1, 1])
      for (const lane of [0.2, 0.5, 0.8]) {
        const b = forming ? growth(lane, sign) : null;
        if (b && b.q === 0) continue;
        for (let k = 0; k < 14; k++) {
          const u = fract(k / 14 + lane * 0.31 + world * 0.006);
          if (b && (u < b.from || u > b.to)) continue;
          const p = thread(u, lane, sign, b),
            q = thread(Math.min(1, u + 0.01), lane, sign, b),
            size = R * (0.19 + 0.1 * Math.sin(k * 2.3 + lane * 5)),
            angle = Math.atan2(q[1] - p[1], q[0] - p[0]),
            cos = Math.cos(angle) * dpr,
            sin = Math.sin(angle) * dpr;
          c.setTransform(cos, sin, -sin, cos, p[0] * dpr, p[1] * dpr);
          c.globalAlpha = clamp(0.13 * ends(u) * (b ? b.open : 1));
          c.drawImage(gas[sign], -size, -size * 0.18, size * 2, size * 0.36);
        }
      }
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Dust: the current is made of stars, a few of them blooming like the galaxy's brightest.
    const n = w < 430 ? 640 : flecks.length;
    for (let i = 0; i < n; i++) {
      const f = flecks[i],
        u = fract(f.u + world * f.rate),
        b = forming ? growth(f.rail, f.sign) : null;
      if (b && (b.q === 0 || u < b.from || u > b.to)) continue;
      const p = thread(u, f.rail, f.sign, b),
        y = p[1] + R * (0.01 * Math.sin(world * 0.78 + TAU * f.seed + u * 9) + (f.seed - 0.5) * 0.026);
      const col = f.sign < 0 ? (i % 5 ? skyBlue : ice) : i % 5 ? amethyst : lilac,
        alpha = 1.25 * f.alpha * ends(u) * (0.75 + 0.25 * Math.sin(world * 0.9 + f.seed * 40));
      if (f.size > 1.08) stamp(sparks.get(col), p[0], y, f.size * 4.4, alpha);
      else square(p[0], y, f.size * 1.3, col, alpha);
    }
    // Comets: one per lane, the same tapered streaks that cross the entry galaxy.
    for (const sign of [-1, 1])
      for (let i = 0; i < 11; i++) {
        const lane = i / 10,
          col = sign < 0 ? (i % 3 ? skyBlue : ice) : i % 3 ? amethyst : lilac,
          b = forming ? growth(lane, sign) : null;
        if (b && b.q === 0) continue;
        const start = Math.max(0.015, b?.from ?? 0),
          end = Math.min(0.985, b?.to ?? 1),
          head = fract(world * (0.034 + 0.002 * i) + i * 0.173 + (sign > 0 ? 0.51 : 0));
        comet(Math.max(start, head - 0.16), Math.min(end, head), lane, sign, b, col, i % 3 ? 0.9 : 1.2, ends(head) * (i % 3 ? 0.7 : 1));
        // While the frame grows, three lanes are led by a brighter comet at the advancing tip.
        if (b && (i === 1 || i === 5 || i === 9))
          comet(Math.max(b.from, b.to - 0.09), b.to, lane, sign, b, sign < 0 ? ice : lilac, 1.5, b.bend);
      }
  }
  function assembly() {
    if (t >= HANDOFF) return;
    // The final positions AND colors are sampled from the actual logical pixels, not a generic face mask.
    c.globalCompositeOperation = "source-over";
    for (const p of cells) {
      const q = clamp((t - p.start) / p.span);
      if (q <= 0) continue;
      const a = ease(q),
        x = p.x + Math.round(((p.ox - p.x) * (1 - ease(q / 0.88))) / cell) * cell;
      const y =
        p.y +
        Math.round(((p.oy - p.y) * (1 - ease((q - 0.18) / 0.82)) - 0.078 * Math.sin(q * Math.PI)) / cell) *
          cell;
      const color = q > 0.76 ? p.color : p.seed > 0.54 ? ice : lilac;
      square(w / 2 + R * x, h / 2 + R * y, R * cell * (q > 0.91 ? 1.015 : 0.73 + 0.23 * a), color, Math.min(1, q * 5));
    }
  }
  // The settled portrait lives on its own small canvas: the chosen portrait's art, resized on the CPU in high quality
  // so it keeps all its detail, and copied 1:1 onto whole device pixels. Showing it is a compositor change and copying
  // a bitmap is a draw the cover already runs; the SVG (a scaled image the cover never draws) stays as the fallback and
  // is never rasterized on a first visit when this succeeds.
  let portrait = chosenPortrait(),
    artImage = null,
    artJob = 0;
  // The classic portrait's lilac shoulder light, stepped along its path in additive squares.
  function rimLight(g, scale) {
    const rim = portrait.rim;
    if (!rim) return;
    const { x: left, y: top } = portrait.box,
      [first, middle, last] = rim.stops,
      dot = 4 * scale;
    g.globalCompositeOperation = "lighter";
    for (let n = 1; n < rim.path.length; n++) {
      const [x0, y0] = rim.path[n - 1],
        [x1, y1] = rim.path[n],
        steps = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 2));
      for (let k = 0; k < steps; k++) {
        const x = mix(x0, x1, k / steps),
          y = mix(y0, y1, k / steps),
          along = clamp((x - rim.path[0][0]) / (left + portrait.box.w - rim.path[0][0])),
          [a, ca, pa] = along < middle[0] ? first : middle,
          [b, cb, pb] = along < middle[0] ? middle : last,
          f = (along - a) / (b - a);
        g.fillStyle = `rgb(${ca.map((v, i) => Math.round(mix(v, cb[i], f))).join(" ")})`;
        g.globalAlpha = mix(pa, pb, f) * 0.5;
        g.fillRect((x - left) * scale - dot / 2, (y - top) * scale - dot / 2, dot, dot);
      }
    }
    g.globalCompositeOperation = "source-over";
    g.globalAlpha = 1;
  }
  async function paintPortrait() {
    const g = art?.getContext?.("2d");
    if (!g || typeof createImageBitmap !== "function" || typeof Image !== "function") return;
    const box = portrait.box,
      job = ++artJob,
      unit = B / box.h,
      scale = unit * dpr,
      width = Math.round(((B * box.w) / box.h) * dpr),
      height = Math.round(B * dpr);
    try {
      if (!artImage) {
        artImage = new Image();
        artImage.src = portrait.art;
      }
      await artImage.decode();
      const full = Math.round(694 * scale),
        bitmap = await createImageBitmap(artImage, { resizeWidth: full, resizeHeight: full, resizeQuality: "high" });
      if (job !== artJob) return bitmap.close?.();
      art.width = width;
      art.height = height;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, width, height);
      g.globalCompositeOperation = "source-over";
      g.globalAlpha = 1;
      g.drawImage(bitmap, -Math.round(box.x * scale), -Math.round(box.y * scale));
      bitmap.close?.();
      rimLight(g, scale);
      bust.dataset.art = "";
    } catch {
      // Without the bitmap path the SVG simply stays in charge.
    }
  }
  // The crossing stars are the frame's own dust, as it is drawn now: the lower current first, then the upper one.
  const crossing = (() => {
    const lower = [], upper = [];
    flecks.forEach((f, i) => (f.sign > 0 ? lower : upper).push(i));
    return lower.slice(0, SPLIT).concat(upper.slice(0, COUNT - SPLIT));
  })();
  // Toward About the portrait itself travels with its wake: the first SPLIT stars are its pixels, one per pixel spread
  // over the whole portrait, in About's tints; the rest are the frame's dust, half from each current.
  const PORTRAIT_INKS = [0xb7e5ff, 0xc7abf2];
  const starsOf = (list) => Array.from({ length: SPLIT }, (_, i) => list[Math.floor(((i + 0.5) * list.length) / SPLIT)]);
  let portraitStars = starsOf(cells);
  // The bust's size, and the fallback SVG's picture, follow the portrait in use.
  function fitBust() {
    bust.style.height = B + "px";
    bust.style.width = (B * portrait.box.w) / portrait.box.h + "px";
    const svg = bust.querySelector?.("svg"),
      { x, y, w: bw, h: bh } = portrait.box;
    svg?.setAttribute("viewBox", `${x} ${y} ${bw} ${bh}`);
    svg?.querySelector("image")?.setAttribute("href", portrait.art);
  }
  // Another portrait chosen in About while this page waited in the back-forward cache: show that one on return.
  globalThis.addEventListener?.("pageshow", () => {
    const next = chosenPortrait();
    if (next.id === portrait.id) return;
    portrait = next;
    artImage = null;
    portraitStars = starsOf(useCells(next));
    if (w) {
      fitBust();
      paintPortrait();
    }
  });
  const half = (COUNT - SPLIT) / 2,
    wake = crossing.slice(0, half).concat(crossing.slice(SPLIT, SPLIT + half));
  function dust(i, box) {
    const f = flecks[i],
      u = fract(f.u + world * f.rate),
      p = thread(u, f.rail, f.sign, null),
      y = p[1] + R * (0.01 * Math.sin(world * 0.78 + TAU * f.seed + u * 9) + (f.seed - 0.5) * 0.026),
      ink = f.sign < 0 ? (i % 5 ? skyBlue : ice) : i % 5 ? amethyst : lilac;
    return [box.left + p[0], box.top + y, parseInt(ink.slice(1), 16)];
  }
  liveScenes.set(field, {
    carriers(toward) {
      const box = field.getBoundingClientRect();
      if (toward !== "/about") return crossing.map((i) => dust(i, box));
      const pixels = portraitStars.map((p) => [box.left + w / 2 + R * p.x, box.top + h / 2 + R * p.y, PORTRAIT_INKS[p.seed > 0.54 ? 0 : 1]]);
      return pixels.concat(wake.map((i) => dust(i, box)));
    },
  });
  return {
    resize(width, height, pixelRatio) {
      if (!width || !height) return;
      w = width;
      h = height;
      dpr = Math.min(pixelRatio, 1.5);
      R = Math.min(w * 0.435, h * 0.448);
      B = R * 0.755;
      fitBust();
      paintPortrait();
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      // Build the frame's sprites with the canvas, not on the frame's first appearance mid-intro.
      lights();
    },
    draw(dt, settled) {
      if (!w || !h) return;
      t = settled ? MENU_END : Math.min(MENU_END, t + dt);
      world += dt;
      const formation = t < HANDOFF ? "assembling" : "assembled";
      if (field.dataset.formation !== formation) field.dataset.formation = formation;

      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, w, h);
      c.globalCompositeOperation = "lighter";
      stars();
      assembly();
      frame();
      c.globalCompositeOperation = "source-over";
      c.globalAlpha = 1;
    },
  };
}
