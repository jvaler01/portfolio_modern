import { COUNT, isSceneEdge, route } from "./handoff.js";
import { groups } from "../entry/population.js";
import { cells, cell } from "../menu/pixels.js";
import { shortEnd, streamline } from "../menu/current.js";

// Only live renderers own these poses. Nothing is sampled from the face or the background.
export const entrySpirals = new WeakMap(), menuFrames = new WeakMap();
export { groups };
export const SETTLE_MS = 1150;
// Each crossing star splits into this many grains on arrival: enough for every portrait pixel and the frame.
export const FRAGMENTS = 3;
const TAU = Math.PI * 2, SPAN = .58, SWIRL = .8, SPIN = 1.2;
const clamp = n => Math.max(0, Math.min(1, n));
const smooth = n => n * n * (3 - 2 * n);
const round = n => Math.round(clamp(n) * 1e5) / 1e5;
const rgb = hex => [1, 3, 5].map(k => parseInt(hex.slice(k, k + 2), 16));
const inkAt = groups.flatMap(g => Array(g.end - g.first).fill(g.ink));
const colorAt = groups.flatMap(g => Array(g.end - g.first).fill(g.color));
// The frame's 22 threads, colored exactly as the live tide paints them.
export const lanes = [-1, 1].flatMap(sign => Array.from({length: 11}, (_, i) => ({sign, lane: i / 10, index: i,
  color: sign < 0 ? (i % 3 ? "#76cfff" : "#cef1ff") : (i % 3 ? "#ac95ef" : "#ddceff")})));

export function isSpiralArrival(from, to, type, points) {
  return type === "navigate" && isSceneEdge(from, to) && route(from) === "/" &&
    points?.length === COUNT && groups.every(g => points[g.first][2] === g.ink && points[g.end - 1][2] === g.ink);
}

export function frameTarget(w, h, radius, world) {
  const extent = Math.min(1.6, w * .49 / radius);
  return (u, lane, sign) => {
    const [x,y] = streamline(u, lane, sign, extent, world);
    return [w / 2 + radius * shortEnd(x), h / 2 + radius * y];
  };
}

// The crossing pose. prime-menu.js repeats these few lines before modules load; tests hold them equal.
export function paintSwarm(ctx, points, w, h, strength) {
  ctx.clearRect(0, 0, w, h);
  for (const {first, end, color} of groups) {
    ctx.fillStyle = color;
    for (let i = first; i < end; i++) {
      const [x, y] = points[i], s = i % 5 ? 1.6 : 2.6;
      ctx.globalAlpha = strength * (i % 3 ? .8 : 1);
      ctx.fillRect(x * w - s / 2, y * h - s / 2, s, s);
    }
  }
  ctx.globalAlpha = 1;
}

// The galaxy spins up; its brightest stars are lifted onto the overlay as the rest of the disk dims.
export function leaveGalaxy(ctx, source, box, w, h) {
  const read = spin => source.carriers(spin).map(([x, y], i) => [round((box.left + x) / w), round((box.top + y) / h), inkAt[i]]);
  const seam = read(1);
  return {seam, draw(p) {
    const spin = p * p;
    source.open(spin);
    paintSwarm(ctx, p === 1 ? seam : read(spin), w, h, smooth(clamp(p / .4)));
  }};
}

// Inner stars condense into the portrait pixels; outer stars lay the frame threads. Pairing is by angle so the swarm swirls instead of crossing itself.
function plan(seam, live, box, w, h) {
  const cx = box.left + live.w / 2, cy = box.top + live.h / 2;
  const stars = seam.map(([x, y], i) => ({i, x: x * w, y: y * h}));
  for (const s of stars) { s.r = Math.hypot(s.x - cx, s.y - cy); s.a = Math.atan2(s.y - cy, s.x - cx); }
  stars.sort((a, b) => a.r - b.r || a.i - b.i);
  const byAngle = list => list.sort((a, b) => a.a - b.a || a.i - b.i);
  const split = list => byAngle(list).flatMap(s => Array.from({length: FRAGMENTS}, (_, k) => ({
    sx: s.x, sy: s.y, sr: s.r, sa: s.a, k, size: s.i % 5 ? 1.6 : 2.6, alpha: s.i % 3 ? .8 : 1, from: rgb(colorAt[s.i]),
  })));
  const inner = Math.ceil(cells.length / FRAGMENTS);
  const core = split(stars.slice(0, inner)), rim = split(stars.slice(inner));
  const pixels = cells.map((c, n) => ({c, a: Math.atan2(c.y, c.x), n})).sort((a, b) => a.a - b.a || a.n - b.n);
  core.forEach((f, n) => {
    const {c} = pixels[n % pixels.length];
    // Top rows settle first, like the menu's own assembly.
    const to = rgb(c.color), light = .2 + .8 * Math.sqrt((.2126 * to[0] + .7152 * to[1] + .0722 * to[2]) / 255);
    Object.assign(f, {kind: 0, cell: c, to, light, delay: .05 + .2 * clamp((c.y + .4) / .9)});
  });
  const per = Math.ceil(rim.length / lanes.length);
  const slots = rim.map((_, n) => {
    // A seeded jitter keeps the landing dust from reading as a printed grid.
    const lane = lanes[n % lanes.length], jitter = .7 * (Math.sin(n * 12.9898) * 43758.5453 % 1);
    const u = .03 + .94 * clamp((Math.floor(n / lanes.length) + .5 + jitter) / per);
    const [x, y] = live.frame(u, lane.lane, lane.sign);
    return {lane, u, a: Math.atan2(y - live.h / 2, x - live.w / 2), n};
  }).sort((a, b) => a.a - b.a || a.n - b.n);
  rim.forEach((f, n) => {
    const slot = slots[n];
    // The tips of each thread lead, so the frame opens outward from the portrait.
    Object.assign(f, {kind: 1, slot, to: rgb(slot.lane.color), delay: .04 + .16 * (1 - 2 * Math.abs(slot.u - .5))});
  });
  return core.concat(rim);
}

export function enterSwarm(ctx, seam, field, w, h) {
  let grains = null;
  return progress => {
    const live = menuFrames.get(field)?.();
    if (!live || progress <= 0) { paintSwarm(ctx, seam, w, h, 1); return; }
    const box = field.getBoundingClientRect();
    grains ??= plan(seam, live, box, w, h);
    const cx = box.left + live.w / 2, cy = box.top + live.h / 2, pixel = live.R * cell;
    const fade = 1 - smooth(clamp((progress - .86) / .14));
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    // The threads materialize under the landing dust, then the live scene takes over.
    const weave = smooth(clamp((progress - .55) / .3)) * fade;
    if (weave > 0) {
      ctx.lineJoin = ctx.lineCap = "round";
      for (const {sign, lane, index, color} of lanes) {
        ctx.beginPath();
        for (let j = 0; j <= 56; j++) {
          const [x, y] = live.frame(.015 + .97 * j / 56, lane, sign);
          if (j) ctx.lineTo(box.left + x, box.top + y); else ctx.moveTo(box.left + x, box.top + y);
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = index % 4 ? .64 : 1.02;
        ctx.globalAlpha = weave * (index % 4 ? .17 : .31);
        ctx.stroke();
      }
    }
    // Grains in flight pass under the pixels that have already landed, so the face only ever gets clearer.
    for (const pass of [false, true]) for (const g of grains) {
      const q = clamp((progress - g.delay) / SPAN), e = 1 - (1 - q) ** 3;
      if ((g.kind === 0 && q === 1) !== pass) continue;
      let tx, ty, size;
      if (g.kind === 0) {
        tx = cx + live.R * g.cell.x; ty = cy + live.R * g.cell.y; size = pixel * 1.015;
      } else {
        const [x, y] = live.frame(g.slot.u, g.slot.lane.lane, g.slot.lane.sign);
        tx = box.left + x; ty = box.top + y; size = 1.4;
      }
      // Polar travel around the scene center keeps the galaxy's rotation alive until each grain lands.
      const tr = Math.hypot(tx - cx, ty - cy);
      let turn = Math.atan2(ty - cy, tx - cx) - g.sa;
      turn = turn - TAU * Math.round(turn / TAU) + SWIRL;
      const held = SPIN * Math.min(progress, g.delay), a = g.sa + held * (1 - e) + turn * e, r = g.sr + (tr - g.sr) * e;
      let x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
      // The last stretch clicks into the portrait's pixel grid, exactly as the menu's own pixels do.
      if (g.kind === 0 && q > .8) {
        x = tx + Math.round((x - tx) / pixel) * pixel;
        y = ty + Math.round((y - ty) / pixel) * pixel;
      }
      if (q === 1) { x = tx; y = ty; }
      // Grains bound for dark pixels fade to faint starlight in flight, then darken as they land: never a bright slab turning black.
      const tint = smooth(clamp((q - (g.kind === 0 ? .7 : .5)) / (g.kind === 0 ? .3 : .4)));
      const grow = smooth(clamp((q - .45) / .55)), faint = g.kind === 0 ? 1 - (1 - g.light) * smooth(clamp(q / .5)) * (1 - tint) : 1;
      const s = g.size + (size - g.size) * grow;
      // Eight cached tint steps per grain: parsing a fresh colour string 1,860 times a frame is the overlay's real cost.
      const step = Math.round(tint * 8), styles = g.styles ??= [];
      ctx.fillStyle = styles[step] ??= `rgb(${g.from.map((v, k) => Math.round(v + (g.to[k] - v) * step / 8)).join(" ")})`;
      const settled = g.kind === 0 ? 1 : .85;
      ctx.globalAlpha = fade * faint * (g.alpha + (settled - g.alpha) * tint) * (g.k ? smooth(clamp(progress / .08)) : 1);
      ctx.fillRect(x - s / 2, y - s / 2, s, s);
    }
    ctx.restore();
  };
}
