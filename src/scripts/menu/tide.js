import { MENU_END } from "./arrival.js";
import { seeded } from "./random.js";
import { cell, cells } from "./pixels.js";
import { streamline as current, shortEnd as plotX } from "./current.js";
import { cloud, spark } from "../entry/galaxy.js";

export function createTide(field, initialTime) {
  const canvas = field.querySelector("[data-current]");
  const bust = field.querySelector("[data-portrait]");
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
  const CORE = 0.8,
    skyBlue = "#76cfff",
    amethyst = "#ac95ef",
    feathers = new Map();
  function projection() {
    c.setTransform(R * dpr, 0, 0, R * dpr, (w * dpr) / 2, (h * dpr) / 2);
  }
  function prepareTails() {
    if (!c || !w) return;
    projection();
    const edge = plotX(Math.min(1.6, (w * 0.49) / R)),
      falloff = (1 - CORE / edge) * 0.5;
    for (const color of [skyBlue, ice, amethyst, lilac]) {
      const tint = c.createLinearGradient(-edge, 0, edge, 0);
      for (const [u, a] of [
        [0, "00"],
        [falloff * 0.36, "52"],
        [falloff * 0.72, "c9"],
        [falloff, "ff"],
        [1 - falloff, "ff"],
        [1 - falloff * 0.72, "c9"],
        [1 - falloff * 0.36, "52"],
        [1, "00"],
      ])
        tint.addColorStop(u, color + a);
      feathers.set(color, tint);
    }
  }
  function dye(color, a, b) {
    return Math.max(Math.abs(a), Math.abs(b)) <= CORE ? color : feathers.get(color);
  }
  function segment(ps, color, width, alpha) {
    if (ps.length < 2 || alpha <= 0) return;
    c.beginPath();
    c.moveTo(plotX(ps[0][0]), ps[0][1]);
    for (let i = 1; i < ps.length; i++) c.lineTo(plotX(ps[i][0]), ps[i][1]);
    c.strokeStyle = dye(color, ps[0][0], ps[ps.length - 1][0]);
    c.lineWidth = width / R;
    c.globalAlpha = clamp(alpha);
    c.stroke();
  }
  function flowDot(x, y, r, color, a) {
    dot(plotX(x), y, r, dye(color, x, x), a);
  }
  function dot(x, y, r, color, a) {
    if (a <= 0) return;
    c.fillStyle = color;
    c.globalAlpha = clamp(a);
    c.beginPath();
    c.arc(x, y, r / R, 0, TAU);
    c.fill();
  }
  function square(x, y, size, color, alpha) {
    if (alpha <= 0) return;
    c.fillStyle = color;
    c.globalAlpha = clamp(alpha);
    c.fillRect(x - size / 2, y - size / 2, size, size);
  }
  function stars() {
    const hx = w / (2 * R),
      hy = h / (2 * R);
    for (const s of points) {
      const x = (fract(s.x + world * (0.0011 + 0.0018 * s.k)) - 0.5) * hx * 2,
        y = (s.y - 0.5) * hy * 2 + 0.024 * Math.sin(world * 0.22 + s.k * 8);
      if (Math.abs(x) < 0.4 && Math.abs(y) < 0.46) continue;
      dot(x, y, s.s, s.k > 0.89 ? "#d6c9e6" : "#b6ccea", s.a * (0.78 + 0.22 * Math.sin(world * 0.45 + 7 * s.k)));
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
        return [x + r * Math.cos(a), y + r * 0.78 * Math.sin(a)];
      };
      const p = orbit(age),
        tail = orbit(Math.max(0, age - 0.095)),
        heat = Math.sin(Math.PI * age),
        col = i % 2 ? ice : lilac;
      segment([tail, p], col, 0.84, 0.6 * heat);
      flowDot(p[0], p[1], 0.76 + (i % 3) * 0.18, col, 0.85 * heat);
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
  function thread(u, lane, sign, b) {
    const p = streamline(u, lane, sign);
    if (!b) return p;
    const pinch = (1 - b.open) * Math.exp(-(((u - KNOT) / 0.17) ** 2)),
      near = clamp(1 - Math.abs(b.to - u) / 0.15);
    const curl = 0.034 + 0.048 * Math.sin((u - b.to) * 24 + b.q * 4.1 + lane * 6.4 + sign);
    p[1] = mix(p[1], knotY, pinch) + sign * curl * b.bend * near * near;
    return p;
  }
  // The frame speaks the galaxy's language: gas, star dust and comets riding the current, never ruled lines.
  let gas, sparks;
  function lights() {
    gas ??= { [-1]: cloud("118,207,255"), [1]: cloud("172,149,239") };
    sparks ??= new Map([skyBlue, ice, amethyst, lilac].map((col) => [col, spark(col)]));
  }
  const ends = (u) => clamp(Math.min(u, 1 - u) * 7);
  function stamp(im, x, y, size, alpha) {
    if (alpha <= 0) return;
    c.globalAlpha = clamp(alpha);
    c.drawImage(im, plotX(x) - size / 2, y - size / 2, size, size);
  }
  // A tapered wake that brightens toward its head, then the head itself as a spark.
  function comet(lo, hi, lane, sign, b, col, width, alpha) {
    if (hi <= lo || alpha <= 0) return;
    c.strokeStyle = col;
    let prev = thread(lo, lane, sign, b);
    for (let j = 1; j <= 10; j++) {
      const f = j / 10,
        p = thread(mix(lo, hi, f), lane, sign, b);
      c.globalAlpha = clamp(alpha * 0.62 * f * f);
      c.lineWidth = ((0.25 + 0.9 * f) * width) / R;
      c.beginPath();
      c.moveTo(plotX(prev[0]), prev[1]);
      c.lineTo(plotX(p[0]), p[1]);
      c.stroke();
      prev = p;
    }
    stamp(sparks.get(col), prev[0], prev[1], (6 * width) / R, alpha * 0.85);
  }
  function frame() {
    if (t < 1.14) return;
    lights();
    c.lineJoin = "round";
    c.lineCap = "round";
    const forming = t < BORDER_DONE;
    if (forming) {
      const top = streamline(KNOT, 0.5, -1),
        bottom = streamline(KNOT, 0.5, 1);
      knotY = (top[1] + bottom[1]) / 2;
      if (t < 1.96) gather(top[0], knotY);
      if (t < 1.49) return;
    }
    c.globalCompositeOperation = "lighter";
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
            size = 0.19 + 0.1 * Math.sin(k * 2.3 + lane * 5);
          c.save();
          c.translate(plotX(p[0]), p[1]);
          c.rotate(Math.atan2(q[1] - p[1], plotX(q[0]) - plotX(p[0])));
          c.globalAlpha = 0.13 * ends(u) * (b ? b.open : 1);
          c.drawImage(gas[sign], -size, -size * 0.18, size * 2, size * 0.36);
          c.restore();
        }
      }
    // Dust: the current is made of stars, a few of them blooming like the galaxy's brightest.
    const n = w < 430 ? 640 : flecks.length;
    for (let i = 0; i < n; i++) {
      const f = flecks[i],
        u = fract(f.u + world * f.rate),
        b = forming ? growth(f.rail, f.sign) : null;
      if (b && (b.q === 0 || u < b.from || u > b.to)) continue;
      const p = thread(u, f.rail, f.sign, b),
        y = p[1] + 0.01 * Math.sin(world * 0.78 + TAU * f.seed + u * 9) + (f.seed - 0.5) * 0.026;
      const col = f.sign < 0 ? (i % 5 ? skyBlue : ice) : i % 5 ? amethyst : lilac,
        alpha = 1.25 * f.alpha * ends(u) * (0.75 + 0.25 * Math.sin(world * 0.9 + f.seed * 40));
      if (f.size > 1.08) stamp(sparks.get(col), p[0], y, (f.size * 4.4) / R, alpha);
      else {
        const s = (f.size * 1.3) / R;
        c.fillStyle = col;
        c.globalAlpha = clamp(alpha);
        c.fillRect(plotX(p[0]) - s / 2, y - s / 2, s, s);
      }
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
    c.globalCompositeOperation = "source-over";
  }
  function assembly() {
    if (t >= HANDOFF) return;
    // The final positions AND colors are sampled from the actual logical pixels, not a generic face mask.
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
      square(x, y, cell * (q > 0.91 ? 1.015 : 0.73 + 0.23 * a), color, Math.min(1, q * 5));
    }
  }
  return {
    resize(width, height, pixelRatio) {
      if (!width || !height) return;
      w = width;
      h = height;
      dpr = Math.min(pixelRatio, 1.5);
      R = Math.min(w * 0.435, h * 0.448);
      B = R * 0.755;
      bust.style.height = B + "px";
      bust.style.width = (B * 480) / 574 + "px";
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      prepareTails();
      // Create and upload the frame's sprites now, not on the frame's first appearance mid-intro:
      // an invisible one-pixel draw is enough, and the next draw clears it.
      lights();
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalAlpha = 0.004;
      for (const im of [gas[-1], gas[1], ...sparks.values()]) c.drawImage(im, 0, 0, 1, 1);
      c.globalAlpha = 1;
    },
    draw(dt, settled) {
      if (!w || !h) return;
      t = settled ? MENU_END : Math.min(MENU_END, t + dt);
      world += dt;
      const formation = t < HANDOFF ? "assembling" : "assembled";
      if (field.dataset.formation !== formation) field.dataset.formation = formation;

      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, w, h);
      projection();
      c.globalCompositeOperation = "source-over";
      stars();
      assembly();
      frame();
      c.globalAlpha = 1;
    },
  };
}
