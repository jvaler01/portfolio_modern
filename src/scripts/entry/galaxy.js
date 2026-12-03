import { carriers, DURATION, gas, inks, population, TAU } from "./population.js";
import { entrySpirals } from "../transit/spiral.js";

const ease = (n) => {
  n = Math.max(0, Math.min(1, n));
  return n * n * (3 - 2 * n);
};
const frac = (n) => n - Math.floor(n);

function sprite(size, paint) {
  const b = document.createElement("canvas");
  b.width = b.height = size;
  const k = b.getContext("2d");
  if (k) paint(k, size / 2);
  return b;
}
function cloud(rgb) {
  return sprite(72, (k, m) => {
    const g = k.createRadialGradient(m, m, 0, m, m, m);
    g.addColorStop(0, "rgba(" + rgb + ",.76)");
    g.addColorStop(0.24, "rgba(" + rgb + ",.51)");
    g.addColorStop(0.59, "rgba(" + rgb + ",.16)");
    g.addColorStop(1, "rgba(" + rgb + ",0)");
    k.fillStyle = g;
    k.fillRect(0, 0, 72, 72);
  });
}
// A star is a hot point inside its own colored bloom, not a hard square.
function spark(hex) {
  return sprite(24, (k, m) => {
    const g = k.createRadialGradient(m, m, 0, m, m, m);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.12, hex);
    g.addColorStop(0.32, hex + "55");
    g.addColorStop(1, hex + "00");
    k.fillStyle = g;
    k.fillRect(0, 0, 24, 24);
  });
}
function dark() {
  return sprite(72, (k, m) => {
    const g = k.createRadialGradient(m, m, 0, m, m, m);
    g.addColorStop(0, "rgba(4,7,14,.9)");
    g.addColorStop(0.45, "rgba(4,7,14,.45)");
    g.addColorStop(1, "rgba(4,7,14,0)");
    k.fillStyle = g;
    k.fillRect(0, 0, 72, 72);
  });
}

// One inclined disk shared by every layer. `spin` is the exit's spin-up; loose grains keep their identity while forming.
function model(state) {
  const xy = { x: 0, y: 0, depth: 0 };
  function place(x, y) {
    xy.x = state.cx + x * 0.953 + y * 0.302;
    xy.y = state.cy - x * 0.302 + y * 0.953;
    return xy;
  }
  function project(arm, u, v, z, j, phase, spin = state.spin ?? 0) {
    const { R, time } = state;
    const f = ease((state.formed - 0.62 * u - 0.13 * (1 + j * 0.5)) / (DURATION - 0.85)),
      loose = 1 - f;
    const winding =
      0.16 +
      4.82 * Math.pow(u, 0.82) +
      0.13 * Math.sin(u * 8.4 + arm * 1.7) +
      0.09 * Math.sin(u * 17 + arm * 2.7);
    const a =
      (arm * TAU) / 3 -
      0.54 +
      winding * (1 - 0.79 * loose) +
      spin * (0.5 + 1.25 * (1 - u)) +
      v * (0.76 + 0.25 * u) +
      loose * j * (0.87 + 0.28 * u) +
      time * 0.026 +
      0.025 * Math.sin(u * 12 + time * 0.27 + phase);
    const r =
      R * (1 - 0.14 * spin) *
      (0.097 +
        1.04 * u +
        0.014 * Math.sin(10 * u + arm * 3.1) +
        loose * (0.18 + 0.17 * j + 0.12 * u));
    xy.depth = Math.sin(a);
    return place(r * Math.cos(a), 0.58 * r * Math.sin(a) + R * (z + loose * j * 0.17));
  }
  function core(p, spin = state.spin ?? 0) {
    const { R, time } = state,
      a = p.a + time * (0.05 + 0.012 / (p.r + 0.04)) + spin * 1.9,
      r = R * p.r * (0.55 + 0.45 * ease(state.formed / DURATION)) * (1 - 0.2 * spin);
    xy.depth = Math.sin(a);
    return place(r * Math.cos(a), 0.62 * r * Math.sin(a) + R * p.lift * 0.4);
  }
  return { project, core, xy };
}

export function createGalaxy(output, assembled = false) {
  const c = output.getContext("2d");
  if (!c) return null;
  const { stars, clouds, filaments, fieldStars, lanes, bulge } = population();
  const fog = gas.map(cloud),
    sparks = inks.map(spark),
    shade = dark();
  const state = { R: 1, cx: 0, cy: 0, time: 0, formed: assembled ? DURATION : 0, spin: null };
  const { project, core, xy } = model(state);
  let w = 0,
    h = 0,
    ratio = 1,
    compact = false;
  entrySpirals.set(output, {
    project,
    open(value) {
      state.spin = value;
    },
    // Field-space positions of the stars that cross into the next document.
    carriers(spin) {
      return carriers.map((index) => {
        const p = stars[index];
        project(p.arm, frac(p.u + state.time * p.speed), p.v, p.z, p.j, p.phase, spin);
        return [xy.x, xy.y];
      });
    },
  });
  function stamp(im, x, y, sx, sy, alpha) {
    c.globalAlpha = Math.min(1, Math.max(0, alpha));
    c.drawImage(im, x - sx / 2, y - sy / 2, sx, sy);
  }
  function drawGalaxy() {
    if (!w || !h) return;
    const { R, cx, cy, time } = state,
      build = ease(state.formed / DURATION);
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
      c.globalAlpha = (0.13 + s.z * 0.38) * (0.7 + 0.3 * Math.sin(time * 0.8 + s.p * 3));
      c.fillRect(x, y, 0.5 + s.z * 0.68, 0.5 + s.z * 0.68);
    }
    // The core glows behind the gate: the brightest light in the frame is where the visitor enters.
    c.save();
    c.translate(cx, cy);
    c.rotate(-0.31);
    stamp(fog[2], 0, 0, R * 1.05, R * 0.56, 0.4 * build);
    stamp(fog[4], 0, 0, R * 0.7, R * 0.36, 0.6 * build);
    stamp(fog[4], 0, 0, R * 0.42, R * 0.2, 0.75 * build);
    c.restore();
    for (let i = 0; i < (compact ? 99 : clouds.length); i++) {
      const p = clouds[i],
        u = frac(p.u + time * 0.0053),
        s = R * p.r * (1 + u * 0.44),
        life = ease(u / 0.06) * ease((1 - u) / 0.09);
      project(p.arm, u, p.v, p.z, p.j, p.phase);
      const x = xy.x,
        y = xy.y;
      project(p.arm, u + 0.009, p.v, p.z, p.j, p.phase);
      c.save();
      c.translate(x, y);
      c.rotate(Math.atan2(xy.y - y, xy.x - x));
      const alpha = p.alpha * life * (0.48 + 0.65 * build);
      stamp(fog[p.ink], 0, 0, s * 1.48, s * 0.68, alpha);
      stamp(fog[p.ink], s * 0.18, s * 0.06, s * 0.69, s * 0.26, alpha * 0.5);
      c.restore();
    }
    // Dust lanes absorb light, so they are painted over the gas and under the stars.
    c.globalCompositeOperation = "source-over";
    for (let i = 0; i < (compact ? 48 : lanes.length); i++) {
      const p = lanes[i],
        u = frac(p.u + time * 0.0053),
        s = R * p.r * (1 + u * 0.6),
        life = ease(u / 0.08) * ease((1 - u) / 0.12);
      project(p.arm, u, p.v, p.z, p.j, p.phase);
      const x = xy.x,
        y = xy.y;
      project(p.arm, u + 0.012, p.v, p.z, p.j, p.phase);
      c.save();
      c.translate(x, y);
      c.rotate(Math.atan2(xy.y - y, xy.x - x));
      stamp(shade, 0, 0, s * 2.1, s * 0.62, p.alpha * life * build);
      c.restore();
    }
    c.globalCompositeOperation = "lighter";
    for (let i = 0; i < (compact ? 430 : bulge.length); i++) {
      const p = bulge[i];
      core(p);
      const a = p.shine * build * (0.8 + 0.2 * Math.sin(time * 0.6 + p.phase)) * (0.82 + 0.18 * xy.depth);
      c.fillStyle = inks[p.ink];
      c.globalAlpha = a;
      c.fillRect(xy.x, xy.y, p.size, p.size);
    }
    const n = compact ? 3060 : stars.length;
    for (let i = 0; i < n; i++) {
      const p = stars[i],
        u = frac(p.u + time * p.speed),
        life = ease(u / 0.035) * ease((1 - u) / 0.073);
      project(p.arm, u, p.v, p.z, p.j, p.phase);
      const x = xy.x,
        y = xy.y;
      if (x < 0 || x > w || y < 0 || y > h) continue;
      // The near half of the inclined disk reads slightly larger and brighter than the far half.
      const near = 0.84 + 0.16 * xy.depth,
        a = p.shine * life * near * (0.8 + 0.2 * Math.sin(time * 0.49 + p.phase)),
        sz = p.size * (compact ? 0.92 : 1) * near;
      if (p.size > 1.1) {
        stamp(sparks[p.ink], x, y, sz * (p.halo ? 7.2 : 4.6), sz * (p.halo ? 7.2 : 4.6), a);
      } else {
        c.fillStyle = inks[p.ink];
        c.globalAlpha = a;
        c.fillRect(x, y, sz, sz);
      }
      if (p.halo && i % 13 === 0) {
        const flare = a * (0.3 + 0.2 * Math.sin(time * 1.3 + p.phase));
        c.fillStyle = "#d9e8ff";
        c.globalAlpha = flare;
        c.fillRect(x - 3.4, y - 0.25, 6.8, 0.5);
        c.fillRect(x - 0.25, y - 2.6, 0.5, 5.2);
      }
    }
    // Streaks are comets: a bright head that thins into its own wake along the arm.
    c.lineCap = "round";
    for (let i = 0; i < (compact ? 24 : filaments.length); i++) {
      const p = filaments[i],
        head = frac(p.u + time * p.speed),
        tail = 0.035 + 0.92 * head,
        life = Math.sin(Math.PI * head),
        steps = 10;
      let px = 0,
        py = 0;
      c.strokeStyle = inks[p.ink];
      for (let j = 0; j <= steps; j++) {
        const f = j / steps,
          u = tail + f * p.len * 0.75 * (1 - tail),
          v = p.v + 0.022 * Math.sin(u * 19 + 0.32 * time + p.phase);
        project(p.arm, u, v, p.z, p.j, p.phase);
        if (j) {
          c.globalAlpha = life * 0.62 * f * f;
          c.lineWidth = 0.25 + 0.85 * f;
          c.beginPath();
          c.moveTo(px, py);
          c.lineTo(xy.x, xy.y);
          c.stroke();
        }
        px = xy.x;
        py = xy.y;
      }
      stamp(sparks[p.ink], px, py, 6, 6, life * 0.8);
    }
    c.globalCompositeOperation = "source-over";
    c.globalAlpha = 1;
  }
  return {
    resize(width, height, dpr) {
      w = width;
      h = height;
      ratio = Math.min(dpr, 1.6);
      compact = w <= 520;
      state.cx = w * 0.5;
      state.cy = h * 0.49;
      state.R = compact ? Math.min(w * 0.555, h * 0.82) : Math.min(w * 0.48, h * 0.91);
      output.width = Math.round(w * ratio);
      output.height = Math.round(h * ratio);
    },
    draw(dt, still) {
      if (state.spin === null) {
        state.time += dt;
        state.formed = still ? DURATION : Math.min(DURATION, state.formed + dt);
      }
      drawGalaxy();
    },
  };
}

// The menu sits inside what the galaxy leaves behind: its gas, dust lanes and a thin veil of its stars.
export function paintNebula(c, w, h) {
  if (!w || !h) return;
  const { stars, clouds, lanes } = population();
  const fog = gas.map(cloud),
    shade = dark();
  const R = Math.min(w * 0.5, h * 0.95);
  const state = { R, cx: w * 0.5, cy: h * 0.5, time: 0, formed: DURATION, spin: 0 };
  const { project, xy } = model(state);
  function stamp(im, x, y, sx, sy, alpha) {
    c.globalAlpha = Math.min(1, Math.max(0, alpha));
    c.drawImage(im, x - sx / 2, y - sy / 2, sx, sy);
  }
  c.globalCompositeOperation = "source-over";
  c.globalAlpha = 1;
  c.fillStyle = "#080d18";
  c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = "lighter";
  stamp(fog[0], w / 2, h / 2, w * 0.95, h * 0.93, 0.13);
  for (const p of clouds) {
    const life = ease(p.u / 0.06) * ease((1 - p.u) / 0.09),
      s = R * p.r * (1 + p.u * 0.44);
    project(p.arm, p.u, p.v, p.z, p.j, p.phase);
    const x = xy.x,
      y = xy.y;
    project(p.arm, p.u + 0.009, p.v, p.z, p.j, p.phase);
    c.save();
    c.translate(x, y);
    c.rotate(Math.atan2(xy.y - y, xy.x - x));
    stamp(fog[p.ink], 0, 0, s * 1.48, s * 0.68, p.alpha * life * 0.36);
    c.restore();
  }
  c.globalCompositeOperation = "source-over";
  for (const p of lanes) {
    project(p.arm, p.u, p.v, p.z, p.j, p.phase);
    stamp(shade, xy.x, xy.y, R * p.r * 2, R * p.r * 0.8, p.alpha * 0.6);
  }
  c.globalCompositeOperation = "lighter";
  for (let i = 0; i < stars.length; i += 3) {
    const p = stars[i];
    project(p.arm, p.u, p.v, p.z, p.j, p.phase);
    c.fillStyle = inks[p.ink];
    c.globalAlpha = p.shine * 0.3 * ease(p.u / 0.035) * ease((1 - p.u) / 0.073);
    c.fillRect(xy.x, xy.y, p.size * 0.85, p.size * 0.85);
  }
  c.globalCompositeOperation = "source-over";
  c.globalAlpha = 1;
}
