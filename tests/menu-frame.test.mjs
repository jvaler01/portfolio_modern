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

test("the settled portrait is the original pixel art copied 1:1 onto its own canvas, with the shoulder light", async () => {
  const saved = ["document", "Image", "createImageBitmap"].map(k => [k, globalThis[k]]);
  try {
    globalThis.document = {createElement: () => ({getContext: () => recorder()})};
    const resized = [];
    globalThis.Image = class { decode() { return Promise.resolve(); } };
    globalThis.createImageBitmap = async (image, options) => { resized.push(options); return {close() {}}; };
    const raw = {fills: [], images: [], fillStyle: "", globalAlpha: 1, globalCompositeOperation: "source-over",
      setTransform() {}, clearRect() {},
      drawImage(bitmap, x, y, ...rest) { raw.images.push([x, y, rest.length, raw.globalCompositeOperation, raw.globalAlpha]); },
      fillRect(x, y, w, h) { raw.fills.push({mode: raw.globalCompositeOperation}); }};
    const ctx = new Proxy(raw, {get: (o, k) => k in o ? o[k] : () => {}});
    const loaded = [];
    globalThis.Image = class { set src(url) { loaded.push(url); } decode() { return Promise.resolve(); } };
    const canvas = {getContext: () => ctx, width: 0, height: 0, dataset: {src: "/images/profile/portrait-cutout.png"}};
    const bust = {style: {}, dataset: {}, querySelector: q => q === "[data-portrait-art]" ? canvas : null};
    const field = {dataset: {}, getBoundingClientRect: () => ({left: 0, top: 0, width: 1280, height: 640}),
      querySelector: q => q === "[data-portrait]" ? bust : {getContext: () => recorder()}};
    const tide = createTide(field, 3.8);
    tide.resize(1280, 640, 1.25);
    await new Promise(r => setTimeout(r, 5));
    const R = Math.min(1280 * .435, 640 * .448), B = R * .755, scale = B / 574 * 1.25;
    expect("art" in bust.dataset).toBe(true);
    // The pre-cut silhouette, never the framed source the SVG has to clip.
    expect(loaded).toEqual(["/images/profile/portrait-cutout.png"]);
    expect([canvas.width, canvas.height]).toEqual([Math.round(B * 480 / 574 * 1.25), Math.round(B * 1.25)]);
    // Resized on the CPU with nearest-neighbour sampling, then copied unscaled onto whole device pixels.
    expect(resized).toEqual([{resizeWidth: Math.round(694 * scale), resizeHeight: Math.round(694 * scale), resizeQuality: "pixelated"}]);
    expect(raw.images).toEqual([[-Math.round(107 * scale), -Math.round(120 * scale), 0, "source-over", 1]]);
    // The lilac shoulder light is additive, like the cover's light.
    expect(raw.fills.filter(f => f.mode === "lighter").length).toBeGreaterThan(10);
  } finally {
    for (const [k, v] of saved) { if (v === undefined) delete globalThis[k]; else globalThis[k] = v; }
  }
});

test("without bitmap support the portrait keeps its SVG", () => {
  const saved = ["document", "createImageBitmap"].map(k => [k, globalThis[k]]);
  try {
    globalThis.document = {createElement: () => ({getContext: () => recorder()})};
    delete globalThis.createImageBitmap;
    const canvas = {getContext: () => recorder(), width: 0, height: 0, dataset: {src: "/a.png"}};
    const bust = {style: {}, dataset: {}, querySelector: q => q === "[data-portrait-art]" ? canvas : null};
    const field = {dataset: {}, getBoundingClientRect: () => ({left: 0, top: 0, width: 800, height: 600}),
      querySelector: q => q === "[data-portrait]" ? bust : {getContext: () => recorder()}};
    createTide(field, 3.8).resize(800, 600, 1);
    expect("art" in bust.dataset).toBe(false);
  } finally {
    for (const [k, v] of saved) { if (v === undefined) delete globalThis[k]; else globalThis[k] = v; }
  }
});
