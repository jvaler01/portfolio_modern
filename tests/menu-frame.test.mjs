import { test, expect } from "bun:test";
import { createTide } from "../src/scripts/menu/tide.js";

// Records strokes (as point lists) and sprite stamps reaching the frame canvas.
function recorder() {
  let path;
  const raw = {strokes: [], stamps: 0, rects: 0,
    beginPath() { path = []; }, moveTo(x, y) { path = [[x, y]]; }, lineTo(x, y) { path.push([x, y]); },
    stroke() { raw.strokes.push(path); }, drawImage() { raw.stamps++; }, fillRect() { raw.rects++; },
    createLinearGradient: () => ({addColorStop() {}}), createRadialGradient: () => ({addColorStop() {}})};
  return new Proxy(raw, {get: (o, k) => k in o ? o[k] : () => {}});
}

test("the settled menu frame is gas, star dust and comet streaks, never long ruled lines", () => {
  const original = globalThis.document;
  try {
    globalThis.document = {createElement: () => ({getContext: () => recorder()})};
    const current = recorder(), sky = recorder();
    const field = {dataset: {}, getBoundingClientRect: () => ({left: 0, top: 0, width: 1280, height: 640}),
      querySelector: q => q === "[data-portrait]" ? {style: {}} : {getContext: () => q === "[data-current]" ? current : sky}};
    const tide = createTide(field, 3.8);
    tide.resize(1280, 640, 1);
    tide.draw(0.05, false);
    expect(current.strokes.length).toBeGreaterThan(0);
    // Every stroke is one tapered step of a comet wake, not a lane-long polyline.
    expect(Math.max(...current.strokes.map(p => p.length))).toBe(2);
    expect(current.stamps).toBeGreaterThan(40);
    expect(current.rects).toBeGreaterThan(500);
  } finally { if (original === undefined) delete globalThis.document; else globalThis.document = original; }
});
