import { test, expect } from "bun:test";
import { COUNT } from "../src/scripts/transit/handoff.js";
import { carrierSize, liveScenes, SPLIT } from "../src/scripts/transit/crossing.js";
import { createTide } from "../src/scripts/menu/tide.js";
import { cells } from "../src/scripts/menu/pixels.js";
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
// Installs a fake document for the whole run, including asynchronous ones.
function withDocument(run) {
  const original = globalThis.document;
  const restore = () => { if (original === undefined) delete globalThis.document; else globalThis.document = original; };
  globalThis.document = {createElement: () => ({getContext: () => recorder()})};
  try {
    const result = run();
    if (result?.then) return result.finally(restore);
    restore();
    return result;
  } catch (error) { restore(); throw error; }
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

test("toward About the menu hands over its portrait and its wake: half its pixels, then half of each current", () => withDocument(() => {
  const rect = {left: 12, top: 30, width: 1280, height: 700};
  const field = {dataset: {}, getBoundingClientRect: () => rect,
    querySelector: q => q === "[data-portrait]" ? {style: {}, dataset: {}} : {getContext: () => recorder()}};
  const tide = createTide(field, 3.8);
  tide.resize(1280, 700, 1);
  tide.draw(0.1, true);
  const scene = liveScenes.get(field), points = scene.carriers("/about"), dust = scene.carriers();
  expect(points).toHaveLength(COUNT);
  const portrait = points.slice(0, SPLIT), wake = points.slice(SPLIT), half = (COUNT - SPLIT) / 2;
  expect(portrait.every(([, , ink]) => ink === 0xb7e5ff || ink === 0xc7abf2)).toBe(true);
  // The frame's radius: the portrait's cells are laid out in its units around the scene's center.
  const R = Math.min(1280 * 0.435, 700 * 0.448);
  const pixels = cells.map(({x, y}) => [rect.left + 640 + R * x, rect.top + 350 + R * y]);
  for (const [x, y] of portrait) expect(pixels.some(([px, py]) => Math.abs(px - x) < .5 && Math.abs(py - y) < .5)).toBe(true);
  // One star per pixel, spread over the whole portrait rather than one corner of it.
  expect(new Set(portrait.map(([x, y]) => x + "," + y)).size).toBe(SPLIT);
  expect(Math.max(...portrait.map(([, y]) => y)) - Math.min(...portrait.map(([, y]) => y))).toBeGreaterThan(R * .6);
  // The wake is the frame's own dust, as drawn now: the start of the lower violet current, then of the upper blue one.
  expect(wake.slice(0, half)).toEqual(dust.slice(0, half));
  expect(wake.slice(half)).toEqual(dust.slice(SPLIT, SPLIT + half));
  // Every other destination still receives the frame's dust.
  expect(scene.carriers("/experience")).toEqual(dust);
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

async function chipWith(frame) {
  const { readFileSync } = await import("node:fs");
  const { createChip } = await import("../src/scripts/technologies/chip.js");
  const { families } = await import("../src/utils/data/technologiesData.ts");
  const masks = new Uint8Array(readFileSync(new URL("../public/images/scenes/technologies/marks.bin", import.meta.url)));
  const ctx = recorder();
  const canvas = {getBoundingClientRect: () => ({left: 0, top: 0, width: frame.w, height: frame.h})};
  const chip = createChip(canvas, ctx, families, masks);
  chip.resize(900, 420, 1, frame);
  return {chip, ctx};
}
function withImageData(run) {
  const original = globalThis.ImageData;
  globalThis.ImageData = class { constructor(data, w, h) { Object.assign(this, {data, width: w, height: h}); } };
  return Promise.resolve(run()).finally(() => { if (original === undefined) delete globalThis.ImageData; else globalThis.ImageData = original; });
}

test("arriving, the chip's first frame is exactly the crossing stars, then they fly into its rings and tracks", async () => {
  await withDocument(() => withImageData(async () => {
    const frame = {x: -80, y: -110, w: 1100, h: 760};
    const {chip, ctx} = await chipWith(frame);
    const points = Array.from({length: COUNT}, (_, i) => [30 + (i * 41) % 1020, 50 + (i * 29) % 660,
      i < SPLIT ? (i % 5 ? 0xac95ef : 0xddceff) : (i % 3 ? 0x76cfff : 0xcef1ff)]);
    chip.arrive(points);
    ctx.fills.length = 0;
    chip.draw(0, false);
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
    ctx.fills.length = 0;
    chip.draw(3, false);
    const left = new Set(ctx.fills.map(f => Math.round(f.x * 10) + ":" + Math.round(f.y * 10)));
    expect(points.filter(([x, y]) => left.has(Math.round(x * 10) + ":" + Math.round(y * 10))).length).toBeLessThan(COUNT * .02);
  }));
});

test("leaving, the chip hands over its body rings first, then its circuit tracks", async () => {
  await withDocument(() => withImageData(async () => {
    const {chip} = await chipWith({x: -80, y: -110, w: 1100, h: 760});
    chip.draw(0, true);
    const points = chip.carriers();
    expect(points).toHaveLength(COUNT);
    for (const [x, y, ink] of points) {
      expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true);
      expect(Number.isInteger(ink) && ink >= 0 && ink <= 0xffffff).toBe(true);
    }
    const body = new Set([0x76a2ff, 0xb8eeff]), tracks = new Set([0x76a2ff, 0xa3caff, 0x8d9af4, 0xb8eeff]);
    expect(points.slice(0, SPLIT).every(([, , ink]) => body.has(ink))).toBe(true);
    expect(points.slice(SPLIT).every(([, , ink]) => tracks.has(ink))).toBe(true);
  }));
});

test("arriving at About, the first half of the stars releases the portrait and the rest become its wake, handed back", async () => {
  const original = globalThis.document;
  // Offscreen atlases report every pixel as opaque, so the portrait has a tile in every cell.
  const offscreen = () => new Proxy(recorder(), {get: (o, k) => k === "getImageData"
    ? (x, y, w, h) => ({data: new Uint8ClampedArray(w * h * 4).fill(255)}) : o[k]});
  globalThis.document = {createElement: () => ({width: 0, height: 0, getContext: () => offscreen()})};
  try {
    const { createPortrait } = await import("../src/scripts/about/portrait.js");
    const { portraits } = await import("../src/scripts/portraits/index.js");
    const ctx = recorder(), canvas = {width: 0, height: 0, getBoundingClientRect: () => ({left: 0, top: 0})};
    const portrait = createPortrait(canvas, ctx, {naturalWidth: 694, naturalHeight: 694}, portraits[0]);
    portrait.resize(800, 400, 1, {x: -100, y: -80, w: 1200, h: 800});
    const half = (COUNT - SPLIT) / 2;
    const points = Array.from({length: COUNT}, (_, i) => [200 + (i * 37) % 800, 100 + (i * 23) % 500,
      i < SPLIT ? 0xb7e5ff : i < SPLIT + half ? 0xac95ef : 0x76cfff]);
    portrait.arrive(points);
    ctx.fills.length = 0;
    portrait.draw(0, false);
    // At the seam the wake is exactly the crossing stars, drawn as every page draws them.
    const seam = portrait.carriers();
    expect(seam).toHaveLength(COUNT);
    seam.slice(SPLIT).forEach(([x, y, ink], j) => {
      const [px, py, pink] = points[SPLIT + j];
      expect(x).toBeCloseTo(px, 6);
      expect(y).toBeCloseTo(py, 6);
      expect(ink).toBe(pink);
      expect(ctx.fills.some(f => Math.abs(f.x - px) < 1e-6 && Math.abs(f.y - py) < 1e-6 && f.fill === hex(pink) &&
        Math.abs(f.size - carrierSize(SPLIT + j)) < 1e-6)).toBe(true);
    });
    for (let i = 0; i < 40; i++) portrait.draw(0.1, false);
    const settled = portrait.carriers();
    expect(settled.slice(0, SPLIT).every(([, , ink]) => ink === 0xb7e5ff || ink === 0xc7abf2)).toBe(true);
    // The wake keeps its inks and flows on either side of the portrait: the violet current right, the blue one left.
    const violet = settled.slice(SPLIT, SPLIT + half), blue = settled.slice(SPLIT + half);
    violet.forEach(([, , ink], j) => expect(ink).toBe(points[SPLIT + j][2]));
    blue.forEach(([, , ink], j) => expect(ink).toBe(points[SPLIT + half + j][2]));
    const center = 100 + 800 * .68, meanX = list => list.reduce((s, [x]) => s + x, 0) / list.length;
    expect(meanX(violet)).toBeGreaterThan(center);
    expect(meanX(blue)).toBeLessThan(center);
  } finally {
    if (original === undefined) delete globalThis.document; else globalThis.document = original;
  }
});
