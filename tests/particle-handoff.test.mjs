import { test, expect } from "bun:test";
import { COUNT } from "../src/scripts/transit/handoff.js";
import { carrierSize, liveScenes, SPLIT } from "../src/scripts/transit/crossing.js";
import { createTide } from "../src/scripts/menu/tide.js";
import { careerStages } from "../src/scripts/experience/records";
import { initialStage } from "../src/scripts/experience/stages";

const violet = new Set([0xac95ef, 0xddceff]), blue = new Set([0x76cfff, 0xcef1ff]);
// Records fills in canvas pixels, applying the current transform, with the paint state used.
function recorder() {
  let m = [1, 0, 0, 1, 0, 0];
  const raw = {fills: [], fillStyle: "", globalAlpha: 1, globalCompositeOperation: "source-over",
    setTransform(a, b, c, d, e, f) { m = [a, b, c, d, e, f]; },
    fillRect(x, y, w, h) {
      const cx = x + w / 2, cy = y + h / 2;
      raw.fills.push({x: m[0] * cx + m[2] * cy + m[4], y: m[1] * cx + m[3] * cy + m[5], size: w * m[0], fill: raw.fillStyle, alpha: raw.globalAlpha});
    },
    measureText: () => ({width: 60}),
    createLinearGradient: () => ({addColorStop() {}}), createRadialGradient: () => ({addColorStop() {}})};
  return new Proxy(raw, {get: (o, k) => k in o ? o[k] : () => {}});
}
function withDocument(run) {
  const original = globalThis.document;
  try {
    globalThis.document = {createElement: () => ({getContext: () => recorder()})};
    return run();
  } finally { if (original === undefined) delete globalThis.document; else globalThis.document = original; }
}
const hex = n => "#" + n.toString(16).padStart(6, "0");

test("the menu hands over its frame's own dust: the lower violet current first, then the upper blue one", () => withDocument(() => {
  const rect = {left: 12, top: 30, width: 1280, height: 700};
  const field = {dataset: {}, getBoundingClientRect: () => rect,
    querySelector: q => q === "[data-portrait]" ? {style: {}, dataset: {}} : {getContext: () => recorder()}};
  const tide = createTide(field, 3.8);
  tide.resize(1280, 700, 1);
  tide.draw(0.1, false);
  const points = liveScenes.get(field).carriers();
  expect(points).toHaveLength(COUNT);
  expect(points.slice(0, SPLIT).every(([, , ink]) => violet.has(ink))).toBe(true);
  expect(points.slice(SPLIT).every(([, , ink]) => blue.has(ink))).toBe(true);
  // Viewport pixels: the lower current sits below the scene's center, the upper one above it.
  const meanY = list => list.reduce((s, [, y]) => s + y, 0) / list.length;
  expect(meanY(points.slice(0, SPLIT))).toBeGreaterThan(rect.top + 350);
  expect(meanY(points.slice(SPLIT))).toBeLessThan(rect.top + 350);
  for (const [x, y] of points) {
    expect(x).toBeGreaterThanOrEqual(rect.left);
    expect(x).toBeLessThanOrEqual(rect.left + 1280);
  }
}));

async function dishWith(frame) {
  const { createDish } = await import("../src/scripts/experience/dish.js");
  const ctx = recorder();
  const canvas = {getBoundingClientRect: () => ({left: 0, top: 0, width: frame.w, height: frame.h})};
  const dish = createDish(canvas, ctx, careerStages.map(s => s.start), initialStage);
  dish.resize(800, 400, 1, frame);
  return {dish, ctx};
}

test("arriving, the dish's first frame is exactly the crossing stars, then they fly into the dish and the arc", async () => {
  await withDocument(async () => {
    // The canvas spans the viewport; the dish's own field sits 120 px in and 90 px down inside it.
    const frame = {x: -120, y: -90, w: 1100, h: 760};
    const {dish, ctx} = await dishWith(frame);
    const points = Array.from({length: COUNT}, (_, i) => [40 + (i * 37) % 1000, 60 + (i * 53) % 640,
      i < SPLIT ? (i % 5 ? 0xac95ef : 0xddceff) : (i % 3 ? 0x76cfff : 0xcef1ff)]);
    dish.arrive(points);
    dish.draw(0, false);
    // Grains that share a crossing star start hidden behind it; keep the visible fill at each position.
    const at = new Map();
    for (const f of ctx.fills) {
      const key = Math.round(f.x * 10) + ":" + Math.round(f.y * 10);
      if (!at.has(key) || f.alpha > at.get(key).alpha) at.set(key, f);
    }
    points.forEach(([x, y, ink], i) => {
      const f = at.get(Math.round(x * 10) + ":" + Math.round(y * 10));
      expect(f).toBeDefined();
      expect(f.fill).toBe(hex(ink));
      expect(f.size).toBeCloseTo(carrierSize(i), 6);
      expect(f.alpha).toBeCloseTo(i % 3 ? .8 : 1, 6);
    });
    // Three seconds later every star has left its crossing position.
    ctx.fills.length = 0;
    dish.draw(3, false);
    const left = new Set(ctx.fills.map(f => Math.round(f.x * 10) + ":" + Math.round(f.y * 10)));
    expect(points.filter(([x, y]) => left.has(Math.round(x * 10) + ":" + Math.round(y * 10))).length).toBeLessThan(COUNT * .02);
  });
});

test("leaving, the dish hands over its own grains first, then points along the beacons' arc", async () => {
  await withDocument(async () => {
    const {dish} = await dishWith({x: -120, y: -90, w: 1100, h: 760});
    dish.draw(0, true);
    const points = dish.carriers();
    expect(points).toHaveLength(COUNT);
    for (const [x, y, ink] of points) {
      expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true);
      expect(Number.isInteger(ink) && ink >= 0 && ink <= 0xffffff).toBe(true);
    }
    const dishInks = new Set([0x9b95fa, 0xd38aff, 0xf4d7ff, 0x8aaeff, 0xbde9ff]);
    expect(points.every(([, , ink]) => dishInks.has(ink))).toBe(true);
    // The arc runs left to right and down, as the beacons do.
    const arc = points.slice(SPLIT);
    expect(arc.at(-1)[0]).toBeGreaterThan(arc[0][0]);
    expect(arc.at(-1)[1]).toBeGreaterThan(arc[0][1]);
  });
});
