import { MENU_END } from "./arrival.js";
import { seeded } from "./random.js";
import { cell, cells } from "./pixels.js";
import { streamline as current, shortEnd as plotX } from "./current.js";
import { frameTarget, menuFrames } from "../transit/spiral.js";

export function createTide(field, initialTime) {
  const canvas = field.querySelector("[data-current]");
  const sky = field.querySelector("[data-sky]");
  const bust = field.querySelector("[data-portrait]");
  const c = canvas.getContext("2d"),
    sc = sky.getContext("2d");
  if (!c || !sc) return null;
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
  const flecks = Array.from({ length: 470 }, () => ({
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
  menuFrames.set(field, () => w && h ? frameTarget(w, h, R, world) : null);
  const rows = [8, 0, 2, 0, 8, 0, 10, 0, 10, 0, 10, 0, 5, 15, 5, 15, 5, 15, 13, 15, 7, 15, 13];
  function paintSky() {
    if (!sc) return;
    sky.width = canvas.width;
    sky.height = canvas.height;
    sc.setTransform(dpr, 0, 0, dpr, 0, 0);
    const scale = B / 574,
      cell = (694 / 52) * scale,
      cx = w / 2,
      cy = h / 2,
      x0 = cx - 347 * scale,
      y0 = cy - 407 * scale;
    const snap = (n) => Math.round(n * dpr) / dpr;
    sc.fillStyle = "#07adf8";
    sc.fillRect(0, 0, w, h);
    sc.fillStyle = "#684a82";
    for (let j = Math.floor(-x0 / cell); j < Math.ceil((w - x0) / cell); j++) {
      const x = x0 + (j + 0.5) * cell,
        dx = x - cx,
        side = dx < 0 ? -1 : 1;
      const outside = ease((Math.abs(dx) - 347 * scale) / Math.max(R * 0.97, 1));
      const drift =
        outside * R * (side < 0 ? 0.069 : -0.091) + outside * Math.sin((dx / R) * 2.7) * R * 0.034;
      const left = snap(x0 + j * cell),
        width = snap(x0 + (j + 1) * cell) - left,
        bit = 1 << (((j % 4) + 4) % 4);
      const y = (row) => snap(y0 + row * cell + drift);
      for (let k = 0; k < rows.length; k++)
        if (rows[k] & bit) {
          const top = y(k + 16);
          sc.fillRect(left, top, width, y(k + 17) - top);
        }
      const bottom = y(39);
      sc.fillRect(left, bottom, width, h - bottom);
    }
    // Let the two original inks reach into the entire field without restoring a square image boundary.
    sc.globalCompositeOperation = "destination-in";
    function feather(gradient, stops) {
      for (const [at, alpha] of stops) gradient.addColorStop(at, "rgba(0,0,0," + alpha + ")");
      sc.fillStyle = gradient;
      sc.fillRect(0, 0, w, h);
    }
    feather(sc.createLinearGradient(0, 0, w, 0), [
      [0, 0.025],
      [0.12, 0.13],
      [0.28, 0.53],
      [0.44, 0.95],
      [0.52, 1],
      [0.63, 0.88],
      [0.77, 0.49],
      [0.91, 0.16],
      [1, 0.045],
    ]);
    feather(sc.createLinearGradient(0, 0, 0, h), [
      [0, 0.12],
      [0.2, 0.53],
      [0.37, 0.91],
      [0.53, 1],
      [0.66, 0.94],
      [0.8, 0.64],
      [0.92, 0.17],
      [1, 0],
    ]);
    sc.globalCompositeOperation = "source-over";
  }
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
      dot(x, y, s.s, "#d1dcf5", s.a * (0.78 + 0.22 * Math.sin(world * 0.45 + 7 * s.k)));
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
  function leader(b, lane, sign, col) {
    const lo = Math.max(b.from, b.to - (0.026 + 0.045 * b.bend)),
      path = [];
    for (let k = 0; k <= 7; k++) path.push(thread(mix(lo, b.to, k / 7), lane, sign, b));
    const p = path[7],
      heat = b.bend;
    segment(path, col, 3.4, 0.15 * heat);
    segment(path, col, 1.35, 0.9 * heat);
    flowDot(p[0], p[1], 2.65, col, 0.14 * heat);
    flowDot(p[0], p[1], 1.22, col, 0.92 * heat);
  }
  function frame() {
    if (t < 1.14) return;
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
    for (const sign of [-1, 1])
      for (let i = 0; i < 11; i++) {
        const lane = i / 10,
          col = sign < 0 ? (i % 3 ? skyBlue : ice) : i % 3 ? amethyst : lilac,
          b = forming ? growth(lane, sign) : null;
        if (b && b.q === 0) continue;
        const start = Math.max(0.015, b?.from ?? 0),
          end = Math.min(0.985, b?.to ?? 1);
        const steps = b ? Math.max(2, Math.ceil((56 * (end - start)) / 0.97)) : 56,
          arr = [];
        for (let j = 0; j <= steps; j++) arr.push(thread(start + (j * (end - start)) / steps, lane, sign, b));
        segment(arr, col, i % 4 ? 0.64 : 1.02, i % 4 ? 0.17 : 0.31);
        const u = fract(world * (0.034 + 0.002 * i) + i * 0.173 + (sign > 0 ? 0.51 : 0)),
          lo = Math.max(start, u - 0.2),
          hi = Math.min(end, u + 0.065);
        if (hi > lo) {
          const s = [];
          for (let j = 0; j <= 13; j++) s.push(thread(mix(lo, hi, j / 13), lane, sign, b));
          if (i % 3 === 0) segment(s, col, 3, 0.105);
          segment(s, col, i % 3 ? 0.8 : 1.16, 0.52);
        }
        if (b && (i === 1 || i === 5 || i === 9)) leader(b, lane, sign, sign < 0 ? ice : lilac);
      }
    const n = w < 430 ? 260 : flecks.length;
    for (let i = 0; i < n; i++) {
      const f = flecks[i],
        u = fract(f.u + world * f.rate),
        b = forming ? growth(f.rail, f.sign) : null;
      if (b && (b.q === 0 || u < b.from || u > b.to)) continue;
      const p = thread(u, f.rail, f.sign, b),
        q = thread(Math.max(b?.from ?? 0, u - 0.006 - f.size * 0.002), f.rail, f.sign, b);
      const drift = 0.01 * Math.sin(world * 0.78 + TAU * f.seed + u * 9);
      const col = f.sign < 0 ? (i % 5 ? skyBlue : ice) : i % 5 ? amethyst : lilac,
        alpha = f.alpha * clamp(Math.min(u, 1 - u) * 16);
      segment(
        [
          [q[0], q[1] + drift],
          [p[0], p[1] + drift],
        ],
        col,
        f.size * 0.84 + 0.28,
        alpha * 0.8,
      );
      if (i % 10 === 0) flowDot(p[0], p[1] + drift, f.size, col, alpha);
    }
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
      paintSky();
      prepareTails();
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
