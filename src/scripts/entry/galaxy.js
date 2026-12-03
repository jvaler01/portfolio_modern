import { COMPACT_STARS, DURATION, gas, inks, population, TAU } from "./population.js";
import { liveGalaxies } from "../transit/crossing.js";

const clamp = (n) => Math.max(0, Math.min(1, n));
const ease = (n) => {
  n = clamp(n);
  return n * n * (3 - 2 * n);
};
const frac = (n) => n - Math.floor(n);
// Exact at both ends, so a pose of 0 or 1 is exactly that page's look.
const mix = (a, b, k) => a * (1 - k) + b * k;

function sprite(size, paint) {
  const b = document.createElement("canvas");
  b.width = b.height = size;
  const k = b.getContext("2d");
  if (k) paint(k, size / 2);
  return b;
}
export function cloud(rgb) {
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
export function spark(hex) {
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

// Pose 0 is the cover: an inclined, bright disk. Pose 1 is the menu's ground: the same disk face-on, dim and calm.
const COVER = { lean: 0.58, bulge: 0.62, thick: 1, light: 1, gas: 1, glow: 1, wash: 0.24, dust: 1, comets: 1, sky: 1, depth: 1, keep: 1 },
  MENU = { lean: 0.93, bulge: 0.95, thick: 0.45, light: 0.44, gas: 0.5, glow: 0.34, wash: 0.15, dust: 0.7, comets: 0.25, sky: 0.8, depth: 0.2, keep: 0.5 };
export function poseOf(pose) {
  const k = clamp(pose), look = {};
  for (const key in COVER) look[key] = mix(COVER[key], MENU[key], k);
  return look;
}
// Where each page rests its disk inside its own field.
export const frames = {
  entry: (w, h, compact) => ({ cx: w * 0.5, cy: h * 0.49, R: compact ? Math.min(w * 0.555, h * 0.82) : Math.min(w * 0.48, h * 0.91) }),
  menu: (w, h, compact) => ({ cx: w * 0.5, cy: h * 0.5, R: compact ? Math.min(w * 0.6, h * 0.56) : Math.min(w * 0.5, h * 0.95) }),
};

// One disk shared by every layer; `state.look` tilts it between the two poses.
function model(state) {
  const xy = { x: 0, y: 0, depth: 0 };
  function place(x, y) {
    xy.x = state.cx + x * 0.953 + y * 0.302;
    xy.y = state.cy - x * 0.302 + y * 0.953;
    return xy;
  }
  function project(arm, u, v, z, j, phase) {
    const { R, time, look } = state;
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
      v * (0.76 + 0.25 * u) +
      loose * j * (0.87 + 0.28 * u) +
      time * 0.026 +
      0.025 * Math.sin(u * 12 + time * 0.27 + phase);
    const r =
      R *
      (0.097 +
        1.04 * u +
        0.014 * Math.sin(10 * u + arm * 3.1) +
        loose * (0.18 + 0.17 * j + 0.12 * u));
    xy.depth = Math.sin(a);
    return place(r * Math.cos(a), look.lean * r * Math.sin(a) + R * look.thick * (z + loose * j * 0.17));
  }
  function core(p) {
    const { R, time, look } = state,
      a = p.a + time * (0.05 + 0.012 / (p.r + 0.04)),
      r = R * p.r * (0.55 + 0.45 * ease(state.formed / DURATION));
    xy.depth = Math.sin(a);
    return place(r * Math.cos(a), look.bulge * r * Math.sin(a) + R * look.thick * p.lift * 0.4);
  }
  return { project, core, xy };
}

// Stars past the kept share fade out over this many indices, so thinning the disk never pops.
const FEATHER = 400;
const FRAME_KEYS = ["x", "y", "w", "h", "cx", "cy", "R"];

// `rest` is this page's own pose. An `arrival` starts from the previous document's pose, clock and frame.
export function createGalaxy(output, { frame = frames.entry, rest = 0, assembled = false, arrival = null } = {}) {
  const c = output.getContext("2d");
  if (!c) return null;
  const { stars, clouds, filaments, fieldStars, lanes, bulge } = population();
  const fog = gas.map(cloud),
    sparks = inks.map(spark),
    shade = dark();
  // x, y, w, h is the field the sky spans and cx, cy, R the disk; an arrival blends them in from the old document.
  const state = {
    x: 0, y: 0, w: 0, h: 0, cx: 0, cy: 0, R: 1,
    time: arrival ? arrival.time : 0,
    formed: arrival ? arrival.formed : assembled ? DURATION : 0,
    pose: arrival ? arrival.pose : rest,
    blend: arrival ? 0 : 1,
    frozen: false,
    look: poseOf(rest),
  };
  const { project, core, xy } = model(state);
  let anchor = arrival?.anchor ?? null,
    own = null,
    w = 0,
    h = 0,
    ratio = 1,
    compact = false;
  function place() {
    state.look = poseOf(state.pose);
    for (const key of FRAME_KEYS) state[key] = anchor ? mix(anchor[key], own[key], state.blend) : own[key];
  }
  // The transit steers the pose; the clock stops while a crossing is captured.
  liveGalaxies.set(output, {
    get time() {
      return state.time;
    },
    get formed() {
      return state.formed;
    },
    frame() {
      if (!own) return null;
      place();
      return Object.fromEntries(FRAME_KEYS.map((key) => [key, state[key]]));
    },
    hold() {
      state.frozen = true;
    },
    steer(pose, blend = 1) {
      state.pose = pose;
      state.blend = blend;
    },
    settle() {
      state.pose = rest;
      state.blend = 1;
      state.frozen = false;
      anchor = null;
      drawGalaxy();
    },
  });
  function stamp(im, x, y, sx, sy, alpha) {
    c.globalAlpha = Math.min(1, Math.max(0, alpha));
    c.drawImage(im, x - sx / 2, y - sy / 2, sx, sy);
  }
  function drawGalaxy() {
    if (!w || !h) return;
    place();
    const { R, cx, cy, time, look } = state,
      build = ease(state.formed / DURATION);
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.globalCompositeOperation = "source-over";
    c.globalAlpha = 1;
    c.fillStyle = "#080d18";
    c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = "lighter";
    stamp(fog[0], cx, cy, state.w * 0.95, state.h * 0.93, look.wash);
    stamp(fog[3], cx + R * 0.36, cy - R * 0.18, R * 1.25, R * 0.65, 0.12 * look.gas);
    for (let i = 0; i < (compact ? 91 : fieldStars.length); i++) {
      const s = fieldStars[i],
        x = state.x + frac(s.x + time * (0.00032 + 0.00079 * s.z)) * state.w,
        y = state.y + s.y * state.h + 1.4 * Math.sin(s.p + time * 0.21);
      c.fillStyle = i % 9 ? "#b6ccea" : "#d6c9e6";
      c.globalAlpha = look.sky * (0.13 + s.z * 0.38) * (0.7 + 0.3 * Math.sin(time * 0.8 + s.p * 3));
      c.fillRect(x, y, 0.5 + s.z * 0.68, 0.5 + s.z * 0.68);
    }
    // The core glows behind the gate, then behind the portrait: the visitor always enters at its light.
    const squash = look.lean / COVER.lean;
    c.save();
    c.translate(cx, cy);
    c.rotate(-0.31);
    stamp(fog[2], 0, 0, R * 1.05, R * 0.56 * squash, 0.4 * build * look.glow);
    stamp(fog[4], 0, 0, R * 0.7, R * 0.36 * squash, 0.6 * build * look.glow);
    stamp(fog[4], 0, 0, R * 0.42, R * 0.2 * squash, 0.75 * build * look.glow);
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
      const alpha = p.alpha * life * (0.48 + 0.65 * build) * look.gas;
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
      stamp(shade, 0, 0, s * 2.1, s * 0.62, p.alpha * life * build * look.dust);
      c.restore();
    }
    c.globalCompositeOperation = "lighter";
    for (let i = 0; i < (compact ? 430 : bulge.length); i++) {
      const p = bulge[i];
      core(p);
      const a = p.shine * build * look.glow * (0.8 + 0.2 * Math.sin(time * 0.6 + p.phase)) * (0.82 + 0.18 * xy.depth);
      c.fillStyle = inks[p.ink];
      c.globalAlpha = a;
      c.fillRect(xy.x, xy.y, p.size, p.size);
    }
    // The menu keeps a thinner disk: stars past the kept share fade out by index, an even veil.
    const n = compact ? COMPACT_STARS : stars.length,
      limit = look.keep * (n + FEATHER),
      kept = Math.min(n, Math.ceil(limit));
    for (let i = 0; i < kept; i++) {
      const p = stars[i],
        u = frac(p.u + time * p.speed),
        life = ease(u / 0.035) * ease((1 - u) / 0.073);
      project(p.arm, u, p.v, p.z, p.j, p.phase);
      const x = xy.x,
        y = xy.y;
      if (x < 0 || x > w || y < 0 || y > h) continue;
      // The near half of the inclined disk reads slightly larger and brighter; face-on, the halves even out.
      const near = 1 + 0.16 * look.depth * (xy.depth - 1),
        a = p.shine * life * near * look.light * clamp((limit - i) / FEATHER) *
          (0.8 + 0.2 * Math.sin(time * 0.49 + p.phase)),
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
        life = Math.sin(Math.PI * head) * look.comets,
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
      own = { x: 0, y: 0, w, h, ...frame(w, h, compact) };
      output.width = Math.round(w * ratio);
      output.height = Math.round(h * ratio);
    },
    draw(dt, still) {
      if (!state.frozen) {
        state.time += dt;
        state.formed = still ? DURATION : Math.min(DURATION, state.formed + dt);
      }
      drawGalaxy();
    },
  };
}
