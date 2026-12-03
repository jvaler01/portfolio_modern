import { COUNT, isSceneEdge, route } from "./handoff.js";
import { shortEnd, streamline } from "../menu/current.js";

// Only live renderers own these poses. Nothing is sampled from the face or the background.
export const entrySpirals = new WeakMap(), menuFrames = new WeakMap();
export const SETTLE_MS = 760;
const clamp = n => Math.max(0, Math.min(1, n));
const smooth = n => n * n * (3 - 2 * n);
export const rails = Array.from({length: 22}, (_, i) => {
  const sign = i < 11 ? -1 : 1, index = i % 11, lane = index / 10;
  // Two arms form the banks; the third divides its dust between them.
  const arm = index % 3 === 1 ? 2 : sign < 0 ? 0 : 1;
  const ink = sign < 0 ? (index % 3 ? 0x76cfff : 0xcef1ff) : (index % 3 ? 0xac95ef : 0xddceff);
  return {arm, lane, sign, ink, color: "#" + ink.toString(16), index,
    first: Math.floor(i * COUNT / 22), end: Math.floor((i + 1) * COUNT / 22)};
});

export function sampleArms(project, box, vw, vh, opening) {
  const points = new Array(COUNT);
  for (const {first, end, arm, lane, sign, ink} of rails) {
    for (let i = first; i < end; i++) {
      const t = (i - first) / (end - first - 1), u = .035 + t * .93;
      const v = (lane - .5) * .32 + (arm === 2 ? sign * .055 : 0);
      const p = project(arm, u, v, v * .035, v * .36, arm + lane, opening);
      // The exact same rounded mid-flight model is drawn before and after the document switch.
      points[i] = [Math.round(clamp((box.left + p.x) / vw) * 1e5) / 1e5,
        Math.round(clamp((box.top + p.y) / vh) * 1e5) / 1e5, ink];
    }
  }
  return points;
}

export function isSpiralArrival(from, to, type, points) {
  return type === "navigate" && isSceneEdge(from, to) && route(from) === "/" &&
    points?.length === COUNT && rails.every(r => points[r.first][2] === r.ink && points[r.end - 1][2] === r.ink);
}

export function frameTarget(w, h, radius, world) {
  const extent = Math.min(1.6, w * .49 / radius);
  return (u, lane, sign) => {
    const [x,y] = streamline(u, lane, sign, extent, world);
    return [w / 2 + radius * shortEnd(x), h / 2 + radius * y];
  };
}

// The tips lead so each arm opens like a ribbon rather than translating as a rigid hoop.
export function peel(progress, radial) {
  const delay = .16 * (1 - radial);
  return smooth(clamp((progress - delay) / (1 - delay)));
}

function paint(ctx, positions, w, h, strength) {
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.lineJoin = ctx.lineCap = "round";
  for (const {first, end, color, index} of rails) {
    ctx.strokeStyle = ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = first; i < end; i++) {
      const [x,y] = positions[i];
      if (i === first) ctx.moveTo(x * w, y * h);
      else ctx.lineTo(x * w, y * h);
    }
    if (index % 3 === 0) {
      ctx.lineWidth = 3.6;
      ctx.globalAlpha = strength * .09;
      ctx.stroke();
    }
    ctx.lineWidth = index % 4 ? .70 : 1.12;
    ctx.globalAlpha = strength * (index % 4 ? .27 : .56);
    ctx.stroke();
    for (let i = first + index % 2; i < end; i += 2) {
      const [x,y] = positions[i], size = i % 9 ? 1 : 1.8;
      ctx.globalAlpha = strength * (i % 5 ? .52 : .9);
      ctx.fillRect(x * w - size / 2, y * h - size / 2, size, size);
    }
  }
  ctx.restore();
}

export function leaveSpiral(ctx, source, box, w, h) {
  const sample = open => sampleArms(source.project, box, w, h, open);
  const seam = sample(1);
  return {seam, draw(p) {
    // All the original stars, clouds and fine filaments follow this very same projection.
    const open = p * p * (2 - p);
    source.open(open);
    paint(ctx, p === 1 ? seam : sample(open), w, h, smooth(p));
  }};
}

export function enterFrame(ctx, seam, field, w, h) {
  const positions = seam.map(([x,y]) => [x,y]);
  const reverse = rails.map(r => seam[r.end - 1][0] < seam[r.first][0]);
  return progress => {
    const target = menuFrames.get(field)?.();
    if (target && progress > 0) {
      const box = field.getBoundingClientRect();
      rails.forEach(({first, end, lane, sign}, s) => {
        for (let i = first; i < end; i++) {
          const radial = (i - first) / (end - first - 1);
          const u = .015 + .97 * (reverse[s] ? 1 - radial : radial);
          const [x,y] = target(u, lane, sign), [sx,sy] = seam[i];
          const dx = box.left + x - sx * w, dy = box.top + y - sy * h;
          const t = peel(progress, radial), bend = Math.sin(Math.PI * t) * (1 - t) * .15;
          positions[i][0] = sx + (dx * t + dy * bend) / w;
          positions[i][1] = sy + (dy * t - dx * bend) / h;
        }
      });
    }
    paint(ctx, positions, w, h, 1 - smooth(clamp((progress - .76) / .24)));
  };
}
