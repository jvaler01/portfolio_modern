import { test, expect } from "bun:test";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { createGalaxy } from "../src/scripts/entry/galaxy.js";
import { carriers, COMPACT_STARS, groups } from "../src/scripts/entry/population.js";
import { COUNT, HANDOFF_KEY, saveHandoff, consumeHandoff } from "../src/scripts/transit/handoff.js";
import { createTide } from "../src/scripts/menu/tide.js";
import { cells, cell } from "../src/scripts/menu/pixels.js";
import { shortEnd, streamline } from "../src/scripts/menu/current.js";
import { entrySpirals, menuFrames, frameTarget, isSpiralArrival, leaveGalaxy, enterSwarm, lanes, FRAGMENTS } from "../src/scripts/transit/spiral.js";

const home = "https://portfolio.test/home", entry = "https://portfolio.test/";
const hex = n => "#" + n.toString(16).padStart(6, "0");
const rgb = h => `rgb(${[1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16)).join(" ")})`;
const key = (x, y) => x.toFixed(6) + "," + y.toFixed(6);

// A 2D context that records what reaches the screen, in device-independent coordinates.
function recorder() {
  let matrix = [1, 0, 0, 1, 0, 0], path;
  const raw = {rects: [], strokes: [], fillStyle: "", globalAlpha: 1,
    setTransform(...v) { matrix = v; },
    fillRect(x, y, w, h) { raw.rects.push({x, y, w, h, fill: raw.fillStyle, alpha: raw.globalAlpha}); },
    beginPath() { path = []; },
    moveTo(x, y) { path = [[x * matrix[0] + matrix[4], y * matrix[3] + matrix[5]]]; },
    lineTo(x, y) { path.push([x * matrix[0] + matrix[4], y * matrix[3] + matrix[5]]); },
    stroke() { if (raw.strokes.at(-1) !== path) raw.strokes.push(path); },
    createLinearGradient: () => ({addColorStop() {}}), createRadialGradient: () => ({addColorStop() {}})};
  return new Proxy(raw, {get: (o, k) => k in o ? o[k] : () => {}});
}
function withGalaxy(w, h, run) {
  const original = globalThis.document;
  try {
    globalThis.document = {createElement: () => ({getContext: () => recorder()})};
    const canvas = {getContext: () => recorder()};
    const galaxy = createGalaxy(canvas);
    galaxy.resize(w, h, 1);
    galaxy.draw(2.4, false);
    run(galaxy, entrySpirals.get(canvas));
  } finally { if (original === undefined) delete globalThis.document; else globalThis.document = original; }
}
function menu(w, h) {
  const current = recorder(), sky = recorder(), rect = {left: 0, top: 0, width: w, height: h};
  const field = {dataset: {}, getBoundingClientRect: () => rect, querySelector(q) {
    return q === "[data-portrait]" ? {style: {}} : {getContext: () => q === "[data-current]" ? current : sky};
  }};
  const tide = createTide(field, 3.8);
  tide.resize(w, h, 1);
  return {field, tide, current, sky, rect};
}

test("the brightest drawn stars cross; the spun-up seam round-trips with its ink signature", () => {
  expect(carriers).toHaveLength(COUNT);
  expect(new Set(carriers).size).toBe(COUNT);
  expect(Math.max(...carriers)).toBeLessThan(COMPACT_STARS);
  withGalaxy(390, 518, (galaxy, spiral) => {
    const rect = {left: 0, top: 12, width: 390, height: 518};
    expect(spiral.carriers(1)).not.toEqual(spiral.carriers(0));
    // The crossing owns the clock: a frozen disk is sampled the same however many frames it is drawn.
    spiral.open(.5);
    const held = spiral.carriers(.5);
    galaxy.draw(.1, false); galaxy.draw(.1, false);
    expect(spiral.carriers(.5)).toEqual(held);
    spiral.open(null);
    const {seam} = leaveGalaxy(recorder(), spiral, rect, 390, 844);
    expect(seam).toHaveLength(COUNT);
    for (const g of groups) for (let i = g.first; i < g.end; i++) expect(seam[i][2]).toBe(g.ink);
    const store = new Map(), storage = {setItem: (k, v) => store.set(k, v), getItem: k => store.get(k), removeItem: k => store.delete(k)};
    expect(saveHandoff(storage, entry, home, seam, 100)).toBe(true);
    const packet = consumeHandoff(storage, entry, home, "navigate", 101);
    expect(packet).toEqual(seam);
    expect(isSpiralArrival(entry, home, "navigate", packet)).toBe(true);
    expect(isSpiralArrival(home, entry, "navigate", packet)).toBe(false);
    expect(isSpiralArrival(entry, home, "back_forward", packet)).toBe(false);
    expect(isSpiralArrival(entry, home, "navigate", packet.map(([x, y]) => [x, y, 0]))).toBe(false);
  });
});

function prime(points, mode = "navigate", {paused = false, reduced = false} = {}) {
  const boot = readFileSync(new URL("../src/scripts/transit/prime-menu.js", import.meta.url), "utf8");
  const bytes = JSON.stringify({from: entry, to: home, at: Date.now(), points});
  const ctx = recorder(), canvas = {getContext: () => ctx}, dataset = {};
  let expire;
  const root = {dataset, hasAttribute: () => "spiralPreview" in dataset};
  const doc = {documentElement: root, referrer: entry, querySelector: () => canvas, currentScript: {dataset: {
    key: HANDOFF_KEY, ends: JSON.stringify(groups.map(g => [g.end, g.ink]))}}};
  const stored = new Map([[HANDOFF_KEY, bytes]]);
  runInNewContext(boot, {document: doc, performance: {getEntriesByType: () => [{type: mode}]}, location: {href: home},
    sessionStorage: {getItem: k => k === HANDOFF_KEY ? stored.get(k) : paused ? "1" : null},
    matchMedia: () => ({matches: reduced}), innerWidth: 1200, innerHeight: 640, devicePixelRatio: 1,
    URL, setTimeout: fn => { expire = fn; }});
  return {ctx, dataset, expire, canvas, stored};
}

test("the entry's last frame, the parser-time paint and the arrival's first frame are the same stars", () => {
  withGalaxy(1200, 640, (_, spiral) => {
    const {field, rect} = menu(1200, 640);
    const out = recorder(), crossing = leaveGalaxy(out, spiral, rect, 1200, 640);
    crossing.draw(1);
    const last = out.rects.splice(0);
    expect(last).toHaveLength(COUNT);
    expect(new Set(last.map(r => r.fill))).toEqual(new Set(groups.map(g => g.color)));
    const boot = prime(crossing.seam);
    expect(boot.ctx.rects).toEqual(last);
    expect(boot.stored.has(HANDOFF_KEY)).toBe(true);
    enterSwarm(out, crossing.seam, field, 1200, 640)(0);
    expect(out.rects).toEqual(last);
  });
});

test("the parser-time paint expires on its own and never runs for reload, history, reduced motion or pause", () => {
  withGalaxy(390, 518, (_, spiral) => {
    const {seam} = leaveGalaxy(recorder(), spiral, {left: 0, top: 0, width: 390, height: 518}, 390, 844);
    const preview = prime(seam);
    expect("spiralPreview" in preview.dataset).toBe(true);
    preview.expire();
    expect("spiralPreview" in preview.dataset).toBe(false);
    expect(preview.canvas.width).toBe(1);
    for (const mode of ["back_forward", "reload"]) expect(prime(seam, mode).ctx.rects).toHaveLength(0);
    expect(prime(seam, "navigate", {reduced: true}).ctx.rects).toHaveLength(0);
    expect(prime(seam, "navigate", {paused: true}).ctx.rects).toHaveLength(0);
  });
});

test("every arriving grain lands on a portrait pixel in its color or on a live thread, on desktop and mobile", () => {
  for (const [w, h] of [[1200, 640], [390, 590]]) withGalaxy(w, h, (_, spiral) => {
    const {field, tide, current, rect} = menu(w, h);
    const out = recorder(), arrive = enterSwarm(out, leaveGalaxy(recorder(), spiral, rect, w, h).seam, field, w, h);
    arrive(.3);
    tide.draw(.01, false);
    out.rects.length = out.strokes.length = 0;
    arrive(.86);
    const R = Math.min(w * .435, h * .448), pixel = R * cell * 1.015;
    const portrait = out.rects.filter(r => Math.abs(r.w - pixel) < 1e-9), dust = out.rects.filter(r => Math.abs(r.w - 1.4) < 1e-9);
    expect(out.rects).toHaveLength(COUNT * FRAGMENTS);
    expect(portrait.length + dust.length).toBe(COUNT * FRAGMENTS);
    const colors = new Map(cells.map(c => [key(w / 2 + R * c.x, h / 2 + R * c.y), rgb(c.color)]));
    const landed = new Set();
    for (const r of portrait) {
      const at = key(r.x + r.w / 2, r.y + r.h / 2);
      expect(r.fill).toBe(colors.get(at));
      landed.add(at);
    }
    expect(landed.size).toBe(cells.length);
    // Dust sits on one of the 22 threads the live scene is drawing at this instant.
    const {frame} = menuFrames.get(field)();
    const threads = lanes.map(l => Array.from({length: 1201}, (_, j) => frame(.015 + .97 * j / 1200, l.lane, l.sign)));
    for (const r of dust) {
      const x = r.x + r.w / 2, y = r.y + r.h / 2;
      const near = Math.min(...threads.map(t => Math.min(...t.map(([px, py]) => Math.hypot(px - x, py - y)))));
      expect(near).toBeLessThan(1);
    }
    // The woven threads are exactly the live ones, end to end.
    const live = current.strokes.filter(p => p.length === 57);
    expect(out.strokes).toHaveLength(22);
    expect(live).toHaveLength(22);
    out.strokes.forEach((p, i) => {
      for (const [a, b] of [[p[0], live[i][0]], [p.at(-1), live[i].at(-1)]]) expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeLessThan(1e-8);
    });
  });
});

test("mid-flight, every landed portrait pixel is painted above the grains still travelling", () => {
  withGalaxy(1200, 640, (_, spiral) => {
    const {field, rect} = menu(1200, 640);
    const out = recorder(), arrive = enterSwarm(out, leaveGalaxy(recorder(), spiral, rect, 1200, 640).seam, field, 1200, 640);
    const R = Math.min(1200 * .435, 640 * .448), pixel = R * cell * 1.015;
    const at = new Map(cells.map(c => [key(600 + R * c.x, 320 + R * c.y), rgb(c.color)]));
    const isLanded = r => Math.abs(r.w - pixel) < 1e-9 && at.get(key(r.x + r.w / 2, r.y + r.h / 2)) === r.fill;
    // Top rows have landed by now; the shoulders are still on their way.
    arrive(.78);
    const order = out.rects.map(isLanded), first = order.indexOf(true);
    expect(first).toBeGreaterThan(0);
    expect(order.filter(Boolean).length).toBeGreaterThan(100);
    expect(order.slice(first).every(Boolean)).toBe(true);
  });
});

test("frame targets follow the live current; the menu ground starts from the entry's night with no halftone", () => {
  const w = 390, h = 518, world = 4.37, R = Math.min(w * .435, h * .448);
  const target = frameTarget(w, h, R, world);
  expect(lanes).toHaveLength(22);
  for (const lane of lanes) {
    for (const u of [.015, .5, .985]) {
      const [x, y] = streamline(u, lane.lane, lane.sign, Math.min(1.6, w * .49 / R), world);
      expect(target(u, lane.lane, lane.sign)).toEqual([w / 2 + R * shortEnd(x), h / 2 + R * y]);
    }
    expect(Math.sign(target(.5, lane.lane, lane.sign)[1] - h / 2)).toBe(lane.sign);
  }
  withGalaxy(w, h, () => {
    const {sky} = menu(w, h);
    expect(sky.rects[0]).toMatchObject({x: 0, y: 0, w, h, fill: "#080d18", alpha: 1});
    const fills = new Set(sky.rects.map(r => r.fill));
    for (const halftone of ["#07adf8", "#684a82"]) expect(fills.has(halftone)).toBe(false);
  });
});

test("group inks are real galaxy inks and hex-encode the way the parser-time script reads them", () => {
  for (const g of groups) expect(hex(g.ink)).toBe(g.color);
});
