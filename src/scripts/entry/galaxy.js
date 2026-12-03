import { OPENING_SECONDS } from "./navigation.js";
import { seeded } from "../menu/random.js";

export function createGalaxy(output, cover) {
  const c = output.getContext("2d");
  if (!c) return null;
  const tau = Math.PI * 2,
    ease = (n) => {
      n = Math.max(0, Math.min(1, n));
      return n * n * (3 - 2 * n);
    },
    frac = (n) => n - Math.floor(n);
  const rnd = seeded(903719),
    bell = () => rnd() + rnd() + rnd() - 1.5;
  const inks = ["#6687b6", "#839dd4", "#92b9e8", "#b1d5f4", "#d9e8ff", "#c2b9e5", "#eef7ff"],
    gas = ["75,115,187", "81,143,212", "111,143,204", "119,109,184", "180,205,235"];
  const duration = 2.3,
    crossing = OPENING_SECONDS;
  function cloud(rgb) {
    const b = document.createElement("canvas");
    b.width = b.height = 72;
    const k = b.getContext("2d"),
      g = k.createRadialGradient(36, 36, 0, 36, 36, 36);
    g.addColorStop(0, "rgba(" + rgb + ",.76)");
    g.addColorStop(0.24, "rgba(" + rgb + ",.51)");
    g.addColorStop(0.59, "rgba(" + rgb + ",.16)");
    g.addColorStop(1, "rgba(" + rgb + ",0)");
    k.fillStyle = g;
    k.fillRect(0, 0, 72, 72);
    return b;
  }
  const fog = gas.map(cloud),
    anchors = [0.14, 0.28, 0.34, 0.46, 0.58, 0.69, 0.79, 0.89, 0.95],
    stars = [];
  for (let i = 0; i < 6100; i++) {
    const raw = rnd(),
      u =
        i % 5
          ? Math.pow(raw, 0.81)
          : Math.max(0.015, Math.min(0.988, anchors[i % anchors.length] + 0.034 * bell()));
    const arm = i % 3,
      wing = rnd(),
      v =
        wing < 0.46
          ? bell() * 0.105
          : wing < 0.64
            ? 0.19 + bell() * 0.055
            : bell() * (wing > 0.92 ? 0.89 : 0.39),
      k = rnd();
    const ink = k > 0.957 ? 6 : wing > 0.82 ? (i % 4 ? 0 : 5) : k > 0.78 ? 4 : k > 0.42 ? 3 : i % 3;
    stars.push({
      u,
      arm,
      v,
      z: bell() * (wing > 0.79 ? 0.062 : 0.02),
      j: bell(),
      phase: tau * rnd(),
      speed: 0.003 + rnd() * 0.011,
      size: k > 0.982 ? 1.52 : k > 0.91 ? 1.15 : 0.45 + 0.51 * rnd(),
      shine: 0.33 + 0.62 * rnd(),
      halo: k > 0.971,
      ink: inks[ink],
    });
  }
  const clouds = Array.from({ length: 155 }, (_, i) => ({
    arm: i % 3,
    u: rnd(),
    v: bell() * 0.34,
    j: bell(),
    z: bell() * 0.034,
    phase: rnd() * tau,
    r: 0.08 + 0.21 * rnd(),
    ink: i % 5,
    alpha: 0.1 + 0.14 * rnd(),
  }));
  const filaments = Array.from({ length: 49 }, (_, i) => ({
    arm: i % 3,
    u: rnd(),
    v: bell() * 0.28,
    z: bell() * 0.011,
    j: bell(),
    phase: rnd() * tau,
    len: 0.065 + 0.154 * rnd(),
    speed: 0.009 + 0.016 * rnd(),
    ink: i % 8 === 0 ? 5 : i % 4 === 0 ? 4 : 2,
  }));
  const fieldStars = Array.from({ length: 165 }, () => ({
    x: rnd(),
    y: rnd(),
    z: 0.2 + 0.8 * rnd(),
    p: rnd() * tau,
  }));
  let w = 0,
    h = 0,
    ratio = 1,
    cx = 0,
    cy = 0,
    R = 1,
    compact = false,
    time = 0,
    formed = 0,
    passed = -1;
  const xy = { x: 0, y: 0 };
  // All layers use this same inclined disk. Loose grains retain their identity as the three arms wind in.
  function project(arm, u, v, z, j, phase, open) {
    const f = ease((formed - 0.62 * u - 0.13 * (1 + j * 0.5)) / (duration - 0.85)),
      loose = 1 - f;
    const winding =
      0.16 +
      4.82 * Math.pow(u, 0.82) +
      0.13 * Math.sin(u * 8.4 + arm * 1.7) +
      0.09 * Math.sin(u * 17 + arm * 2.7);
    const a =
      (arm * tau) / 3 -
      0.54 +
      winding * (1 - 0.79 * loose) +
      v * (0.76 + 0.25 * u) +
      loose * j * (0.87 + 0.28 * u) +
      time * 0.026 +
      0.025 * Math.sin(u * 12 + time * 0.27 + phase) -
      open * (0.29 + 0.48 * (1 - u));
    const r =
      R *
      (0.097 +
        1.04 * u +
        0.014 * Math.sin(10 * u + arm * 3.1) +
        loose * (0.18 + 0.17 * j + 0.12 * u) +
        open * (0.23 + 0.16 * u));
    const x = r * Math.cos(a),
      y = 0.58 * r * Math.sin(a) * (1 - 0.32 * open) + R * (z + loose * j * 0.17);
    xy.x = cx + x * 0.953 + y * 0.302;
    xy.y = cy - x * 0.302 + y * 0.953;
  }
  function stamp(im, x, y, sx, sy, alpha) {
    c.globalAlpha = Math.min(1, Math.max(0, alpha));
    c.drawImage(im, x - sx / 2, y - sy / 2, sx, sy);
  }
  function drawGalaxy() {
    if (!c || !w || !h) return;

    const open = passed < 0 ? 0 : ease(passed / crossing),
      build = ease(formed / duration);
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.globalCompositeOperation = "source-over";
    c.globalAlpha = 1;
    c.fillStyle = "#080d18";
    c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = "lighter";
    stamp(fog[0], cx, cy, w * 0.95, h * 0.93, 0.24);
    stamp(fog[3], cx + R * 0.36, cy - R * 0.18, R * 1.25, R * 0.65, 0.12);
    for (let i = 0; i < (compact ? 91 : fieldStars.length); i++) {
      const s = fieldStars[i],
        x = frac(s.x + time * (0.00032 + 0.00079 * s.z)) * w,
        y = s.y * h + 1.4 * Math.sin(s.p + time * 0.21);
      c.fillStyle = i % 9 ? "#b6ccea" : "#d6c9e6";
      c.globalAlpha = 0.13 + s.z * 0.38;
      c.fillRect(x, y, 0.5 + s.z * 0.68, 0.5 + s.z * 0.68);
    }
    for (let i = 0; i < (compact ? 99 : clouds.length); i++) {
      const p = clouds[i],
        u = frac(p.u + time * 0.0053),
        s = R * p.r * (1 + u * 0.44),
        life = ease(u / 0.06) * ease((1 - u) / 0.09);
      project(p.arm, u, p.v, p.z, p.j, p.phase, open);
      const x = xy.x,
        y = xy.y;
      project(p.arm, u + 0.009, p.v, p.z, p.j, p.phase, open);
      c.save();
      c.translate(x, y);
      c.rotate(Math.atan2(xy.y - y, xy.x - x));
      const alpha = p.alpha * life * (0.48 + 0.65 * build);
      stamp(fog[p.ink], 0, 0, s * 1.48, s * 0.68, alpha);
      stamp(fog[p.ink], s * 0.18, s * 0.06, s * 0.69, s * 0.26, alpha * 0.5);
      c.restore();
    }
    const n = compact ? 3060 : stars.length;
    for (let i = 0; i < n; i++) {
      const p = stars[i],
        u = frac(p.u + time * p.speed),
        life = ease(u / 0.035) * ease((1 - u) / 0.073);
      project(p.arm, u, p.v, p.z, p.j, p.phase, open);
      const x = xy.x,
        y = xy.y;
      if (x < 0 || x > w || y < 0 || y > h) continue;
      const a = p.shine * life * (0.83 + 0.17 * Math.sin(time * 0.49 + p.phase)),
        sz = p.size * (compact ? 0.92 : 1);
      c.fillStyle = p.ink;
      c.globalAlpha = a;
      c.fillRect(x, y, sz, sz);
      if (p.halo) {
        const b = sz * (i % 9 ? 5.4 : 10.4);
        stamp(fog[4], x + 0.5, y + 0.5, b, b * 0.92, a * (i % 9 ? 0.39 : 0.67));
      }
      if (p.halo && i % 13 === 0) {
        c.fillStyle = "#d9e8ff";
        c.globalAlpha = a * 0.44;
        c.fillRect(x - 2.7, y + 0.17, 6.3, 0.62);
        c.fillRect(x + 0.25, y - 2.1, 0.55, 5);
      }
    }
    for (let i = 0; i < (compact ? 32 : filaments.length); i++) {
      const p = filaments[i],
        head = frac(p.u + time * p.speed),
        tail = 0.035 + 0.92 * head,
        life = Math.sin(Math.PI * head);
      c.beginPath();
      for (let j = 0; j <= 16; j++) {
        const f = j / 16,
          u = tail + f * p.len * (1 - tail),
          v = p.v + 0.022 * Math.sin(u * 19 + 0.32 * time + p.phase);
        project(p.arm, u, v, p.z, p.j, p.phase, open);
        if (j) c.lineTo(xy.x, xy.y);
        else c.moveTo(xy.x, xy.y);
      }
      c.lineCap = "round";
      c.strokeStyle = inks[p.ink];
      c.lineWidth = 2.8;
      c.globalAlpha = life * 0.078;
      c.stroke();
      c.lineWidth = i % 4 ? 0.64 : 1.04;
      c.globalAlpha = life * (i % 4 ? 0.43 : 0.69);
      c.stroke();
    }
    c.globalCompositeOperation = "source-over";
    c.globalAlpha = 1;
    if (open > 0.62) {
      c.fillStyle = "rgba(13,20,39," + 0.48 * ease((open - 0.62) / 0.38) + ")";
      c.fillRect(0, 0, w, h);
    }
  }
  return {
    resize(width, height, dpr) {
      w = width;
      h = height;
      ratio = Math.min(dpr, 1.6);
      compact = w <= 520;
      cx = w * 0.5;
      cy = h * 0.49;
      R = compact ? Math.min(w * 0.555, h * 0.82) : Math.min(w * 0.48, h * 0.91);
      output.width = Math.round(w * ratio);
      output.height = Math.round(h * ratio);
    },
    draw(dt, still) {
      time += dt;
      formed = still ? duration : Math.min(duration, formed + dt);
      const opening = cover.dataset.opening;
      passed = opening === undefined ? -1 : (performance.now() - Number(opening)) / 1000;
      drawGalaxy();
    },
  };
}
